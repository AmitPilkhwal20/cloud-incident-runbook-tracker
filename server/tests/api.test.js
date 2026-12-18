import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { Runbook } from '../src/models/Runbook.js';
import { Incident } from '../src/models/Incident.js';

let mongoServer;
const app = createApp();

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

beforeEach(async () => {
  await Incident.deleteMany({});
  await Runbook.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Health endpoint', () => {
  it('returns ok status and connected database state', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database.state).toBe('connected');
  });
});

describe('Runbooks API', () => {
  it('creates, lists, updates, and deletes a runbook', async () => {
    const createRes = await request(app)
      .post('/api/runbooks')
      .send({
        title: 'Redis Cache Eviction Spike',
        service: 'session-store',
        category: 'Database',
        summary: 'Mitigate sudden Redis eviction rate increase',
        steps: ['Check INFO memory', 'Scale cluster shard memory'],
        tags: ['Redis', 'Cache', 'redis'],
        owner: 'Platform SRE',
      });

    expect(createRes.status).toBe(201);
    const runbookId = createRes.body.data._id;
    expect(createRes.body.data.tags).toEqual(['redis', 'cache']);

    const listRes = await request(app).get('/api/runbooks?q=redis');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    const patchRes = await request(app)
      .patch(`/api/runbooks/${runbookId}`)
      .send({ owner: 'Core Infra' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.owner).toBe('Core Infra');

    const delRes = await request(app).delete(`/api/runbooks/${runbookId}`);
    expect(delRes.status).toBe(200);

    const getRes = await request(app).get(`/api/runbooks/${runbookId}`);
    expect(getRes.status).toBe(404);
  });

  it('rejects runbook creation without steps and handles invalid ObjectId', async () => {
    const badCreate = await request(app).post('/api/runbooks').send({
      title: 'Incomplete Runbook',
      service: 'api-gateway',
      summary: 'Missing steps',
      steps: [],
      owner: 'SRE',
    });
    expect(badCreate.status).toBe(400);
    expect(badCreate.body.error.code).toBe('VALIDATION_ERROR');

    const badId = await request(app).get('/api/runbooks/not-a-valid-id');
    expect(badId.status).toBe(400);
    expect(badId.body.error.code).toBe('INVALID_ID');
  });
});

describe('Incidents API', () => {
  it('supports incident creation with linked runbook, status transitions, timeline notes, stats, and cleanup', async () => {
    const runbookRes = await request(app).post('/api/runbooks').send({
      title: 'API Gateway 502 Recovery',
      service: 'api-gateway',
      category: 'Networking',
      summary: 'Recover upstream timeouts',
      steps: ['Inspect ingress logs', 'Drain unhealthy targets'],
      owner: 'NetOps',
    });
    const runbookId = runbookRes.body.data._id;

    const createRes = await request(app).post('/api/incidents').send({
      title: '502 Bad Gateway burst in ap-south-1',
      service: 'api-gateway',
      severity: 'SEV1',
      summary: 'Clients seeing 502 errors on login route',
      assignee: 'Amit',
      runbook: runbookId,
    });

    expect(createRes.status).toBe(201);
    const incidentId = createRes.body.data._id;
    expect(createRes.body.data.status).toBe('OPEN');
    expect(createRes.body.data.runbook.title).toBe('API Gateway 502 Recovery');
    expect(createRes.body.data.timeline).toHaveLength(2);

    // Transition to INVESTIGATING and escalate/de-escalate severity
    const investigatingRes = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .send({ status: 'INVESTIGATING', severity: 'SEV2' });
    expect(investigatingRes.status).toBe(200);
    expect(investigatingRes.body.data.resolvedAt).toBeNull();
    expect(investigatingRes.body.data.severity).toBe('SEV2');

    const noteRes = await request(app)
      .post(`/api/incidents/${incidentId}/timeline`)
      .send({ message: 'Drained two unhealthy targets in ASG', author: 'Amit' });
    expect(noteRes.status).toBe(201);
    expect(noteRes.body.data.timeline).toHaveLength(5);

    const resolveRes = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .send({
        status: 'RESOLVED',
        rootCause: 'Stale target health check cache',
        resolutionNotes: 'Recycled target group instances',
      });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.resolvedAt).not.toBeNull();

    // Check aggregated stats
    const statsRes = await request(app).get('/api/incidents/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.total).toBe(1);
    expect(statsRes.body.data.resolved).toBe(1);
    expect(statsRes.body.data.active).toBe(0);

    // Deleting linked runbook should cleanly unlink the incident
    await request(app).delete(`/api/runbooks/${runbookId}`);
    const afterDeleteRes = await request(app).get(`/api/incidents/${incidentId}`);
    expect(afterDeleteRes.status).toBe(200);
    expect(afterDeleteRes.body.data.runbook).toBeNull();
  });

  it('returns 404 when referencing a non-existent runbook and 400 for invalid severity', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();
    const missingRunbookRes = await request(app).post('/api/incidents').send({
      title: 'Missing runbook test',
      service: 'orders',
      severity: 'SEV2',
      summary: 'Testing missing runbook ref',
      runbook: fakeId,
    });
    expect(missingRunbookRes.status).toBe(404);
    expect(missingRunbookRes.body.error.code).toBe('RUNBOOK_NOT_FOUND');

    const badSeverityRes = await request(app).post('/api/incidents').send({
      title: 'Invalid severity test',
      service: 'orders',
      severity: 'SEV99',
      summary: 'Should fail validation',
    });
    expect(badSeverityRes.status).toBe(400);
    expect(badSeverityRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 400 for malformed JSON and 413 for payloads exceeding 1MB', async () => {
    const malformedRes = await request(app)
      .post('/api/incidents')
      .set('Content-Type', 'application/json')
      .send('{"title": "broken"');
    expect(malformedRes.status).toBe(400);
    expect(malformedRes.body.error.code).toBe('INVALID_JSON');

    const oversizedSummary = 'x'.repeat(1024 * 1024 + 256);
    const largeRes = await request(app).post('/api/incidents').send({
      title: 'Oversized payload test',
      service: 'orders',
      summary: oversizedSummary,
    });
    expect(largeRes.status).toBe(413);
    expect(largeRes.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
