import { Router } from 'express';
import { z } from 'zod';

import type { Container } from '../../config/container.js';
import { authenticate, validate } from '../../middleware/index.js';
import { ServiceUnavailableError } from '../../utils/api-error.js';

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
  imageUrl: z.string().url().max(2048),
});

const saveSpecsSchema = z.object({
  specs: bodySpecsSchema,
  occasion: z.string().trim().max(120).optional(),
});

const closetItemSchema = z.object({
  title: z.string().trim().min(1).max(120),
  category: z.enum(['upper_body', 'lower_body', 'dresses']).default('upper_body'),
  imageUrl: z.string().min(8).max(2000000),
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

  const json = (await response.json().catch(() => null)) as
    | { success?: boolean; data?: T; detail?: string }
    | null;

  if (!response.ok || !json?.data) {
    throw new ServiceUnavailableError(json?.detail || 'AI studio request failed');
  }

  return json.data;
}

export function createStudioRoutes(c: Container): Router {
  const router = Router();
  const auth = authenticate(c.tokenService);

  router.post(
    '/body-scan',
    auth,
    validate({ body: bodyScanSchema }),
    async (req, res, next) => {
      try {
        const { imageBase64, heightCm, poseLandmarks } = req.body as z.infer<
          typeof bodyScanSchema
        >;
        const data = await forwardToAiStudio(c, '/body-scan', {
          image_base64: imageBase64,
          height_cm: heightCm ?? null,
          pose_landmarks: poseLandmarks ?? null,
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
          const meta = row.items as { category?: string } | null;
          return {
            id: row.id,
            title: row.title,
            category: (meta?.category ?? 'upper_body') as 'upper_body' | 'lower_body' | 'dresses',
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

  return router;
}
