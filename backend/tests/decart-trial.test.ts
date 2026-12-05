import type { PrismaClient } from '@prisma/client';
import { describe, expect, it } from 'vitest';

import type { Env } from '../src/config/env.js';
import { DecartTrials, trialClientMessage } from '../src/live-experiment/decart.js';

const origin = 'https://trial.example';
const flags = {
  CORS_ORIGINS: [origin],
  DECART_TRIAL_ENABLED: 'true',
  DECART_TRIAL_RUN_ID: 'local-test',
  DECART_TRIAL_USER_IDS: ['tester'],
  DECART_TRIAL_MAX_SECONDS: 20,
  DECART_TRIAL_RATE_MICRO_USD: 20_000,
  DECART_TRIAL_BUDGET_MICRO_USD: 400_000,
  DECART_API_KEY: 'not-a-provider-key',
} as Env;
const db = {} as PrismaClient;

describe('managed try-on guardrails', () => {
  it('denies disabled, unbudgeted, out-of-origin and unauthorized trials', () => {
    const trials = new DecartTrials(flags, db);
    expect(trials.issue('other', origin, 20)).toBeNull();
    expect(trials.issue('tester', 'https://other.example', 20)).toBeNull();
    expect(trials.issue('tester', origin, 21)).toBeNull();
    expect(
      new DecartTrials({ ...flags, DECART_TRIAL_BUDGET_MICRO_USD: 0 }, db).issue(
        'tester',
        origin,
        20,
      ),
    ).toBeNull();
    expect(
      new DecartTrials({ ...flags, DECART_TRIAL_ENABLED: 'false' }, db).issue('tester', origin, 20),
    ).toBeNull();
  });

  it('binds tickets to the browser origin and consumes each exactly once', () => {
    const trials = new DecartTrials(flags, db);
    const ticket = trials.issue('tester', origin, 20)!.ticket;
    expect(trials.consume(ticket, 'https://other.example')).toBeNull();
    expect(trials.consume(ticket, origin)).toMatchObject({ userId: 'tester', seconds: 20 });
    expect(trials.consume(ticket, origin)).toBeNull();
  });

  it('rejects audio, unexpected message types and non-image garment payloads', () => {
    const video = 'v=0\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\n';
    expect(trialClientMessage(JSON.stringify({ type: 'offer', sdp: video }))).toMatchObject({
      type: 'offer',
    });
    expect(() =>
      trialClientMessage(
        JSON.stringify({ type: 'offer', sdp: video + 'm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n' }),
      ),
    ).toThrow(/video-only/);
    expect(() =>
      trialClientMessage(JSON.stringify({ type: 'set_prompt', prompt: 'outside trial' })),
    ).toThrow();
    expect(() =>
      trialClientMessage(JSON.stringify({ type: 'garment', image: 'dGV4dA==' })),
    ).toThrow();
  });
});
