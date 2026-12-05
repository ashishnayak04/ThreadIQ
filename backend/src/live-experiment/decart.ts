import { randomBytes, randomUUID } from 'node:crypto';
import type { Server } from 'node:http';

import type { PrismaClient } from '@prisma/client';
import { WebSocket, WebSocketServer } from 'ws';
import { z } from 'zod';

import type { Env } from '../config/env.js';
import { validateImageBuffer } from '../utils/image-validation.js';

export const PROTOCOL = 'threadiq-live';
export const PATH = '/api/v1/live-experiment/stream';
const MODEL = 'lucy-vton-3.6';
const START_TIMEOUT_MS = 12_000;
const IMAGE_LIMIT = 2 * 1024 * 1024;
const MESSAGE_LIMIT = 2_900_000;
const PROMPT =
  "Replace only the person's current top with the pictured garment. Keep their face, hair, hands, body movement and background unchanged.";
const request = z.discriminatedUnion('type', [
  z.object({ type: z.literal('offer'), sdp: z.string().startsWith('v=0').max(32_000) }),
  z.object({
    type: z.literal('ice-candidate'),
    candidate: z
      .object({
        candidate: z.string().max(2200),
        sdpMid: z.string().max(100).nullable().optional(),
        sdpMLineIndex: z.number().int().min(0).max(2).nullable().optional(),
        usernameFragment: z.string().max(256).nullable().optional(),
      })
      .nullable(),
  }),
  z.object({
    type: z.literal('garment'),
    image: z
      .string()
      .max(Math.ceil(IMAGE_LIMIT / 3) * 4)
      .regex(/^[A-Za-z0-9+/]+={0,2}$/),
  }),
  z.object({ type: z.literal('end') }),
]);

export function trialClientMessage(raw: string) {
  const message = request.parse(JSON.parse(raw));
  if (message.type === 'garment') {
    const image = Buffer.from(message.image, 'base64');
    validateImageBuffer(image, { maxBytes: IMAGE_LIMIT });
    return {
      type: 'set_image',
      image_data: image.toString('base64'),
      prompt: PROMPT,
      enhance_prompt: false,
    };
  }
  // Only video is supported by this experiment. Reject offers containing other media.
  if (message.type === 'offer') {
    const media = message.sdp.split(/\r?\n/).filter((line) => line.startsWith('m='));
    if (media.length !== 1 || !media[0]?.startsWith('m=video '))
      throw new Error('A video-only offer is required');
  }
  return message;
}

type Ticket = { userId: string; origin: string; expires: number; seconds: number };

export class DecartTrials {
  private readonly tickets = new Map<string, Ticket>();
  private readonly stops = new Set<() => void>();

  constructor(
    private readonly env: Env,
    private readonly db: PrismaClient,
  ) {}

  config(userId: string, origin?: string) {
    const enabled = Boolean(
      this.env.DECART_TRIAL_ENABLED === 'true' &&
      this.env.DECART_API_KEY &&
      this.env.DECART_TRIAL_RUN_ID &&
      this.env.DECART_TRIAL_USER_IDS.includes(userId) &&
      (!origin || this.env.CORS_ORIGINS.includes(origin)) &&
      this.env.DECART_TRIAL_BUDGET_MICRO_USD >= this.env.DECART_TRIAL_RATE_MICRO_USD * 10,
    );
    return {
      enabled,
      maxSeconds: Math.min(
        this.env.DECART_TRIAL_MAX_SECONDS,
        Math.floor(this.env.DECART_TRIAL_BUDGET_MICRO_USD / this.env.DECART_TRIAL_RATE_MICRO_USD),
      ),
      rateMicros: this.env.DECART_TRIAL_RATE_MICRO_USD,
      model: MODEL,
    };
  }

  issue(userId: string, origin: string, seconds: number) {
    const config = this.config(userId, origin);
    if (!origin || !config.enabled || seconds < 10 || seconds > config.maxSeconds) return null;
    for (const [key, ticket] of this.tickets) {
      if (ticket.userId === userId || ticket.expires <= Date.now()) this.tickets.delete(key);
    }
    const ticket = randomBytes(24).toString('base64url');
    this.tickets.set(ticket, { userId, origin, seconds, expires: Date.now() + 30_000 });
    return { ticket, seconds };
  }

  consume(value: string, origin: string) {
    const ticket = this.tickets.get(value);
    if (!ticket || ticket.origin !== origin || ticket.expires <= Date.now()) return null;
    this.tickets.delete(value);
    return ticket;
  }

  private async reserve(id: string, seconds: number) {
    const runId = this.env.DECART_TRIAL_RUN_ID;
    const reservedMicros = seconds * this.env.DECART_TRIAL_RATE_MICRO_USD;
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1::int AS locked FROM pg_advisory_xact_lock(760115, hashtext(${runId}))`;
      const entries = tx.decartTrialReservation;
      const now = new Date();
      const active = await entries.count({
        where: { runId, endedAt: null, activeUntil: { gt: now } },
      });
      const spent =
        (await entries.aggregate({ where: { runId }, _sum: { reservedMicros: true } }))._sum
          .reservedMicros ?? 0;
      if (active || spent + reservedMicros > this.env.DECART_TRIAL_BUDGET_MICRO_USD) return false;
      await entries.create({
        data: {
          id,
          runId,
          reservedMicros,
          activeUntil: new Date(now.getTime() + START_TIMEOUT_MS + seconds * 1000 + 30_000),
        },
      });
      return true;
    });
  }

  private async token(seconds: number) {
    const response = await fetch('https://api.decart.ai/v1/client/tokens', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
      headers: { 'x-api-key': this.env.DECART_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        expiresIn: 25,
        allowedModels: [MODEL],
        constraints: { realtime: { maxSessionDuration: seconds } },
      }),
    });
    if (!response.ok) throw new Error('Provider authorization unavailable');
    return z.object({ apiKey: z.string().min(1) }).parse(await response.json()).apiKey;
  }

  private async connect(client: WebSocket, ticket: Ticket) {
    const id = randomUUID();
    let upstream: WebSocket | undefined;
    let reserved = false;
    let closed = false;
    let providerSeconds: number | undefined;
    let timeLimit: NodeJS.Timeout | undefined;
    const startLimit = setTimeout(() => stop('Provider setup timed out'), START_TIMEOUT_MS);
    const send = (event: object) => {
      if (client.readyState === WebSocket.OPEN && client.bufferedAmount <= MESSAGE_LIMIT)
        client.send(JSON.stringify(event));
    };
    const finishLedger = () => {
      if (reserved)
        void this.db.decartTrialReservation
          .update({ where: { id }, data: { endedAt: new Date(), providerSeconds } })
          .catch(() => undefined);
    };
    const stop = (message = 'Session ended') => {
      if (closed) return;
      closed = true;
      clearTimeout(startLimit);
      clearTimeout(timeLimit);
      this.stops.delete(stop);
      send({ type: 'ended', message, providerSeconds: providerSeconds ?? null });
      upstream?.terminate();
      client.close(1000, 'Session ended');
      finishLedger();
    };
    this.stops.add(stop);
    client.once('close', () => stop());
    client.once('error', () => stop());

    try {
      reserved = await this.reserve(id, ticket.seconds);
      if (closed) {
        finishLedger();
        return;
      }
      if (!reserved) {
        stop('Trial budget or session limit reached');
        return;
      }
      const key = await this.token(ticket.seconds);
      if (closed) return;
      const endpoint = new URL('wss://api.decart.ai/v1/stream');
      endpoint.searchParams.set('api_key', key);
      endpoint.searchParams.set('model', MODEL);
      upstream = new WebSocket(endpoint, { maxPayload: MESSAGE_LIMIT, handshakeTimeout: 5000 });
      const provider = upstream;
      let offered = false;
      let garmentAt = 0;
      let requests = 0;
      provider.once('open', () => {
        clearTimeout(startLimit);
        timeLimit = setTimeout(() => stop('Trial duration reached'), ticket.seconds * 1000);
        send({ type: 'ready', seconds: ticket.seconds });
      });
      provider.once('error', () => stop('Provider connection unavailable'));
      provider.once('close', () => stop());
      provider.on('message', (raw) => {
        try {
          const data = JSON.parse(raw.toString()) as {
            type?: string;
            seconds?: number;
            success?: boolean;
          };
          if (data.type === 'generation_tick' || data.type === 'generation_ended') {
            if (
              typeof data.seconds === 'number' &&
              Number.isFinite(data.seconds) &&
              data.seconds >= 0
            )
              providerSeconds = Math.max(providerSeconds ?? 0, data.seconds);
            if (data.type === 'generation_ended') stop();
            else send({ type: 'usage', seconds: providerSeconds });
          } else if (data.type === 'error') stop('Provider reported a session error');
          else if (data.type === 'set_image_ack')
            send({ type: data.type, success: data.success === true });
          else if (
            ['answer', 'ice-candidate', 'ice-restart', 'generation_started'].includes(
              data.type ?? '',
            )
          )
            send(data);
        } catch {
          stop('Invalid provider response');
        }
      });
      client.on('message', (raw, binary) => {
        try {
          const message = trialClientMessage(raw.toString());
          if (message.type === 'end') {
            stop();
            return;
          }
          if (
            binary ||
            ++requests > 250 ||
            provider.readyState !== WebSocket.OPEN ||
            provider.bufferedAmount > MESSAGE_LIMIT
          )
            throw new Error('Unavailable');
          if (message.type === 'offer') {
            if (!garmentAt) throw new Error('Select a garment first');
            offered = true;
          }
          if (message.type === 'set_image') {
            const now = Date.now();
            if (now - garmentAt < 1000) {
              send({ type: 'set_image_ack', success: false });
              return;
            }
            garmentAt = now;
          }
          if (message.type !== 'ice-candidate' || offered) provider.send(JSON.stringify(message));
        } catch {
          stop('Invalid trial signal');
        }
      });
    } catch {
      stop('Trial setup unavailable');
    }
  }

  attach(server: Server) {
    if (this.env.DECART_TRIAL_ENABLED !== 'true') return;
    const sockets = new WebSocketServer({
      noServer: true,
      maxPayload: MESSAGE_LIMIT,
      handleProtocols: () => PROTOCOL,
    });
    server.on('upgrade', (incoming, socket, head) => {
      if (incoming.url !== PATH) {
        socket.destroy();
        return;
      }
      const origin = incoming.headers.origin ?? '';
      const protocols = String(incoming.headers['sec-websocket-protocol'] ?? '')
        .split(',')
        .map((value) => value.trim());
      const value = protocols.find((protocol) => protocol.startsWith('ticket.'))?.slice(7);
      const ticket = protocols.includes(PROTOCOL) && value ? this.consume(value, origin) : null;
      if (!ticket) {
        socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
        return;
      }
      sockets.handleUpgrade(incoming, socket, head, (client) => {
        void this.connect(client, ticket);
      });
    });
  }

  close() {
    this.stops.forEach((stop) => stop());
    this.tickets.clear();
  }
}
