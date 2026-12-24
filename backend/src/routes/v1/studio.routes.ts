import { Router } from 'express';
import { z } from 'zod';

import type { Container } from '../../config/container.js';
import { authenticate, validate } from '../../middleware/index.js';
import { ServiceUnavailableError, ValidationError } from '../../utils/api-error.js';

const poseLandmarksSchema = z.object({
  shoulder_width_norm: z.number().gt(0).lte(1),
  hip_width_norm: z.number().gt(0).lte(1),
  torso_height_norm: z.number().gt(0).lte(1),
  leg_height_norm: z.number().min(0).lte(1).default(0),
  has_full_body: z.boolean().default(false),
});

const bodyScanSchema = z.object({
  imageBase64: z.string().min(32),
  heightCm: z.number().int().min(120).max(230).optional(),
  poseLandmarks: poseLandmarksSchema.optional(),
});

const bodySpecsSchema = z.object({
  body_build: z.enum(['slim', 'athletic', 'regular', 'broad']),
  estimated_size: z.enum(['XS', 'S', 'M', 'L', 'XL']),
  shoulder_ratio: z.number().min(0.5).max(2.5),
  shoulder_width_label: z.enum(['narrow', 'balanced', 'broad']),
  height_profile: z.enum(['petite', 'average', 'tall']),
  height_cm: z.number().int().min(120).max(230).nullable().optional(),
  estimated_shoulder_cm: z.number().min(30).max(70).nullable().optional(),
  estimated_chest_cm: z.number().min(65).max(150).nullable().optional(),
  skin_tone: z.enum(['fair', 'light-medium', 'medium', 'tan', 'deep']),
  hair_color: z.enum(['black', 'dark-brown', 'brown', 'blonde', 'auburn', 'gray']),
  hair_style: z.enum(['short', 'medium', 'long']),
  confidence: z.number().min(0).max(1),
  framing: z.enum(['full-body', 'upper-body', 'portrait']),
  notes: z.array(z.string()).default([]),
});

const suggestOutfitsSchema = z.object({
  specs: bodySpecsSchema,
  occasion: z.string().trim().min(2).max(120),
  weather: z.string().trim().max(60).optional(),
  stylePreference: z.string().trim().max(120).optional(),
});

const garmentCutoutSchema = z.object({
  imageUrl: z.string().min(8).max(2000000),
});

const stylePlansSchema = z.object({
  occasion: z.enum(['everyday', 'office', 'evening', 'formal', 'outdoor']),
  weather: z.enum(['hot', 'mild', 'cold', 'rain']).default('mild'),
  outside: z.boolean().default(false),
  style: z.enum(['minimal', 'classic', 'relaxed', 'expressive']).optional(),
  fit: z.enum(['relaxed', 'regular', 'tailored']).optional(),
  color: z
    .enum(['black', 'white', 'gray', 'navy', 'blue', 'earth', 'green', 'red', 'warm', 'purple'])
    .optional(),
  budget: z.enum(['reuse', 'value', 'flexible']).default('value'),
  silhouette: z.enum(['either', 'separates', 'dress']).default('either'),
});

const saveSpecsSchema = z.object({
  specs: bodySpecsSchema,
  occasion: z.string().trim().max(120).optional(),
});

const closetCategory = z.enum(['upper_body', 'lower_body', 'dresses']).default('upper_body');
const closetItemSchema = z.object({
  title: z.string().trim().min(1).max(120),
  category: closetCategory,
  imageUrl: z.string().min(8).max(2000000),
});

function readClosetCategory(items: unknown) {
  const value = (items as { category?: unknown } | null)?.category;
  const parsed = closetCategory.safeParse(value);
  return parsed.success ? parsed.data : 'upper_body';
}

const extractGarmentSchema = z.object({
  url: z.string().url().max(2048),
});

const weeklyPlanSchema = z.object({
  specs: bodySpecsSchema,
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

const createShareSchema = z.object({
  title: z.string().trim().min(1).max(140),
  afterUrl: z.string().min(8).max(2000000),
  beforeUrl: z.string().max(2000000).optional(),
  occasion: z.string().trim().max(120).optional(),
});

const voteShareSchema = z.object({
  vote: z.enum(['wear', 'skip']),
});

async function forwardToAiStudio<T>(
  c: Container,
  path: string,
  payload: Record<string, unknown>,
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (c.env.AI_API_KEY) {
    headers.Authorization = `Bearer ${c.env.AI_API_KEY}`;
  }

  let response: Response;
  try {
    response = await fetch(`${c.env.AI_SERVICE_URL}/api/v1/ai/studio${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(c.env.AI_TIMEOUT_MS),
    });
  } catch {
    throw new ServiceUnavailableError('AI studio service is unreachable');
  }

  const json = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: T;
    detail?: string;
  } | null;

  if (!response.ok || !json?.data) {
    if (response.status === 422) {
      throw new ValidationError(
        typeof json?.detail === 'string' ? json.detail : 'Please check the image and try again',
      );
    }
    throw new ServiceUnavailableError(json?.detail || 'AI studio request failed');
  }

  return json.data;
}

export function createStudioRoutes(c: Container): Router {
  const router = Router();
  const auth = authenticate(c.tokenService);

  router.post('/body-scan', auth, validate({ body: bodyScanSchema }), async (req, res, next) => {
    try {
      const { imageBase64, heightCm, poseLandmarks } = req.body as z.infer<typeof bodyScanSchema>;
      const data = await forwardToAiStudio(c, '/body-scan', {
        image_base64: imageBase64,
        height_cm: heightCm ?? null,
        pose_landmarks: poseLandmarks ?? null,
      });
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/style-plans',
    auth,
    validate({ body: stylePlansSchema }),
    async (req, res, next) => {
      try {
        const rows = await c.prisma.savedLook.findMany({
          where: { userId: req.user!.id, source: 'MANUAL', imageUrl: { not: null } },
          orderBy: { createdAt: 'desc' },
          take: 24,
          select: { id: true, title: true, items: true },
        });
        const data = await forwardToAiStudio(c, '/style-plans', {
          ...(req.body as z.infer<typeof stylePlansSchema>),
          wardrobe: rows.map((row) => ({
            id: row.id,
            title: row.title,
            category: readClosetCategory(row.items),
          })),
        });
        res.status(200).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/suggest-outfits',
    auth,
    validate({ body: suggestOutfitsSchema }),
    async (req, res, next) => {
      try {
        const { specs, occasion, weather, stylePreference } = req.body as z.infer<
          typeof suggestOutfitsSchema
        >;
        const data = await forwardToAiStudio(c, '/suggest-outfits', {
          specs,
          occasion,
          weather,
          style_preference: stylePreference,
        });
        res.status(200).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/garment-cutout',
    auth,
    validate({ body: garmentCutoutSchema }),
    async (req, res, next) => {
      try {
        const { imageUrl } = req.body as z.infer<typeof garmentCutoutSchema>;
        const data = await forwardToAiStudio(c, '/garment-cutout', {
          image_url: imageUrl,
        });
        res.status(200).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  router.get('/specs', auth, async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const profile = await c.prisma.styleProfile.findUnique({ where: { userId } });
      let specs: z.infer<typeof bodySpecsSchema> | null = null;
      if (profile?.bodyType) {
        try {
          const parsed = bodySpecsSchema.safeParse(JSON.parse(profile.bodyType));
          if (parsed.success) specs = parsed.data;
        } catch {
          specs = null;
        }
      }
      res.status(200).json({
        success: true,
        data: {
          specs,
          heightCm: profile?.heightCm ?? null,
          lastOccasion: profile?.occasionPreferences?.[0] ?? null,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.put('/specs', auth, validate({ body: saveSpecsSchema }), async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const { specs, occasion } = req.body as z.infer<typeof saveSpecsSchema>;
      const serialized = JSON.stringify(specs);
      const occasions = occasion ? [occasion] : [];

      await c.prisma.styleProfile.upsert({
        where: { userId },
        update: {
          bodyType: serialized,
          heightCm: specs.height_cm ?? undefined,
          ...(occasions.length > 0 ? { occasionPreferences: occasions } : {}),
        },
        create: {
          userId,
          gender: 'PREFER_NOT_TO_SAY',
          ageGroup: 'AGE_25_34',
          preferredStyles: [],
          favoriteColors: [],
          budget: 'MEDIUM',
          occasionPreferences: occasions,
          bodyType: serialized,
          heightCm: specs.height_cm ?? null,
        },
      });

      res.status(200).json({ success: true, data: { specs } });
    } catch (err) {
      next(err);
    }
  });

  router.get('/closet', auth, async (req, res, next) => {
    try {
      const rows = await c.prisma.savedLook.findMany({
        where: { userId: req.user!.id, source: 'MANUAL' },
        orderBy: { createdAt: 'desc' },
        take: 24,
      });
      const items = rows
        .map((row) => {
          if (!row.imageUrl) return null;
          return {
            id: row.id,
            title: row.title,
            category: readClosetCategory(row.items),
            imageUrl: row.imageUrl,
            createdAt: row.createdAt.toISOString(),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
      res.status(200).json({ success: true, data: { items } });
    } catch (err) {
      next(err);
    }
  });

  router.post('/closet', auth, validate({ body: closetItemSchema }), async (req, res, next) => {
    try {
      const { title, category, imageUrl } = req.body as z.infer<typeof closetItemSchema>;
      const created = await c.prisma.savedLook.create({
        data: {
          userId: req.user!.id,
          title,
          source: 'MANUAL',
          imageUrl,
          items: { category },
        },
      });
      res.status(201).json({
        success: true,
        data: {
          item: {
            id: created.id,
            title,
            category,
            imageUrl,
            createdAt: created.createdAt.toISOString(),
          },
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/closet/:id', auth, async (req, res, next) => {
    try {
      const id = String(req.params.id);
      await c.prisma.savedLook.deleteMany({
        where: { id, userId: req.user!.id, source: 'MANUAL' },
      });
      res.status(200).json({ success: true, data: { deleted: true } });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/extract-garment',
    (_req, res, next) => {
      if (c.env.GARMENT_URL_IMPORT_ENABLED) {
        next();
        return;
      }
      res.status(404).json({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Garment URL import is disabled. Upload an image instead.',
        },
      });
    },
    auth,
    validate({ body: extractGarmentSchema }),
    async (req, res, next) => {
      try {
        const { url } = req.body as z.infer<typeof extractGarmentSchema>;
        const data = await forwardToAiStudio(c, '/extract-garment', { url });
        res.status(200).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post(
    '/weekly-plan',
    auth,
    validate({ body: weeklyPlanSchema }),
    async (req, res, next) => {
      try {
        const { specs, latitude, longitude } = req.body as z.infer<typeof weeklyPlanSchema>;
        const data = await forwardToAiStudio(c, '/weekly-plan', {
          specs,
          ...(latitude !== undefined ? { latitude } : {}),
          ...(longitude !== undefined ? { longitude } : {}),
        });
        res.status(200).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    },
  );

  router.post('/share', auth, validate({ body: createShareSchema }), async (req, res, next) => {
    try {
      const { title, afterUrl, beforeUrl, occasion } = req.body as z.infer<
        typeof createShareSchema
      >;
      const created = await c.prisma.savedLook.create({
        data: {
          userId: req.user!.id,
          title,
          occasion: occasion ?? null,
          source: 'TRY_ON',
          imageUrl: afterUrl,
          items: { sharePublic: true, beforeUrl: beforeUrl ?? null },
          note: JSON.stringify({ wear: 0, skip: 0 }),
        },
      });
      res.status(201).json({ success: true, data: { shareId: created.id } });
    } catch (err) {
      next(err);
    }
  });

  router.get('/share/:id', async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const row = await c.prisma.savedLook.findUnique({ where: { id } });
      const meta = row?.items as { sharePublic?: boolean; beforeUrl?: string | null } | null;
      if (!row || !row.imageUrl || !meta?.sharePublic) {
        res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Shared look not found' },
        });
        return;
      }
      let votes = { wear: 0, skip: 0 };
      if (row.note) {
        try {
          const parsed = JSON.parse(row.note) as { wear?: number; skip?: number };
          votes = { wear: parsed.wear ?? 0, skip: parsed.skip ?? 0 };
        } catch {
          votes = { wear: 0, skip: 0 };
        }
      }
      res.status(200).json({
        success: true,
        data: {
          id: row.id,
          title: row.title,
          occasion: row.occasion,
          afterUrl: row.imageUrl,
          beforeUrl: meta.beforeUrl ?? null,
          votes,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/share/:id/vote', validate({ body: voteShareSchema }), async (req, res, next) => {
    try {
      const id = String(req.params.id);
      const { vote } = req.body as z.infer<typeof voteShareSchema>;
      const row = await c.prisma.savedLook.findUnique({ where: { id } });
      const meta = row?.items as { sharePublic?: boolean } | null;
      if (!row || !meta?.sharePublic) {
        res.status(404).json({
          success: false,
          error: { code: 'NOT_FOUND', message: 'Shared look not found' },
        });
        return;
      }
      let votes = { wear: 0, skip: 0 };
      if (row.note) {
        try {
          const parsed = JSON.parse(row.note) as { wear?: number; skip?: number };
          votes = { wear: parsed.wear ?? 0, skip: parsed.skip ?? 0 };
        } catch {
          votes = { wear: 0, skip: 0 };
        }
      }
      votes = {
        wear: votes.wear + (vote === 'wear' ? 1 : 0),
        skip: votes.skip + (vote === 'skip' ? 1 : 0),
      };
      await c.prisma.savedLook.update({
        where: { id },
        data: { note: JSON.stringify(votes) },
      });
      res.status(200).json({ success: true, data: { votes } });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
