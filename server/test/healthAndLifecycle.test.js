import { describe, it, expect } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';

describe('Health Checks & Database Lifecycle Guarding', () => {
  it('GET /health returns 200 ok (liveness)', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('ATITHI Visitor Management System');
  });

  it('GET /api/health/live returns 200 alive', async () => {
    const res = await request(app).get('/api/health/live');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('alive');
  });

  it('GET /api/health/ready returns 200 ready when database is connected', async () => {
    expect(mongoose.connection.readyState).toBe(1);
    const res = await request(app).get('/api/health/ready');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ready');
    expect(res.body.checks.database.connected).toBe(true);
    expect(res.body.checks.database.readyState).toBe(1);
  });

  it('GET /api/csrf-token generates CSRF token without requiring database connectivity', async () => {
    const res = await request(app).get('/api/csrf-token');
    expect(res.status).toBe(200);
    expect(res.body.csrfToken).toBeDefined();
  });

  it('rejects database operations immediately with 503 when disconnected instead of buffering', async () => {
    const currentUri = mongoose.connection.client?.s?.url;
    // Temporarily disconnect
    await mongoose.disconnect();
    expect(mongoose.connection.readyState).toBe(0);

    // Readiness should report 503 not_ready
    const readyRes = await request(app).get('/api/health/ready');
    expect(readyRes.status).toBe(503);
    expect(readyRes.body.status).toBe('not_ready');
    expect(readyRes.body.checks.database.connected).toBe(false);

    // CSRF token should still succeed
    const csrfRes = await request(app).get('/api/csrf-token');
    expect(csrfRes.status).toBe(200);
    const csrfToken = csrfRes.body.csrfToken;
    const cookie = csrfRes.headers['set-cookie']?.[0]?.split(';')[0];

    // Auth login should reject immediately with 503 without buffering for 10 seconds
    const start = Date.now();
    const loginRes = await request(app)
      .post('/api/auth/login')
      .set('x-csrf-token', csrfToken)
      .set('Cookie', cookie)
      .send({ username: 'admin', password: 'password123' });
    const duration = Date.now() - start;

    expect(duration).toBeLessThan(1000); // Must be immediate, not 10,000ms
    expect(loginRes.status).toBe(503);
    expect(loginRes.body.success).toBe(false);
    expect(loginRes.body.error).toContain('Database connection is unavailable');

    // Reconnect to leave environment clean
    if (currentUri) {
      await mongoose.connect(currentUri, { dbName: 'atithi_test' });
    }
  });
});
