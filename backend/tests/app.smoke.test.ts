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
