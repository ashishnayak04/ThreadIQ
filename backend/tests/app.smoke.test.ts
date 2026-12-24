import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { createApp } from '../src/app.js';
import { createContainer } from '../src/config/container.js';

describe('App smoke', () => {
  it('GET /health responds ok without a database connection', async () => {
    const container = createContainer();
    const app = createApp(container);

    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.timestamp).toBeTypeOf('string');
  });

  it('advertises disabled optional features and does not route their requests', async () => {
    const container = createContainer();
    const app = createApp({
      ...container,
      env: { ...container.env, TRY_ON_ENABLED: false, GARMENT_URL_IMPORT_ENABLED: false },
    });

    const features = await request(app).get('/api/v1/features');
    expect(features.status).toBe(200);
    expect(features.headers['cache-control']).toBe('no-store');
    expect(features.body.data).toEqual({ photoTryOn: false, garmentUrlImport: false });
    expect((await request(app).get('/api/v1/try-on/quota')).status).toBe(404);
    expect((await request(app).post('/api/v1/studio/extract-garment').send({})).status).toBe(404);
  });

  it('returns a standardized 404 for unknown routes', async () => {
    const container = createContainer();
    const app = createApp(container);

    const res = await request(app).get('/definitely/not/a/route');

    expect(res.status).toBe(404);
    expect(res.body).toEqual(
      expect.objectContaining({
        success: false,
        error: expect.objectContaining({ code: 'NOT_FOUND' }),
      }),
    );
  });
});
