const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');

process.env.NODE_ENV = 'test';
delete process.env.OPENAI_API_KEY;
const { createApp } = require('../app');
const app = createApp();

test('GET /api/health returns ok', async () => {
  const res = await request(app).get('/api/health').expect(200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.service, 'task-app');
});

test('GET /api/tasks without auth returns 401', async () => {
  await request(app).get('/api/tasks').expect(401);
});

test('Google sign-in requires a verified identity', async () => {
  await request(app).post('/api/auth/google').send({}).expect(400);
});

test('query parsing sanitizes and validates a read-only Express 5 query', async () => {
  const { sanitizeRequest, validateRequest } = require('../middleware/validate');
  const { taskSchemas } = require('../validation/schemas');
  const req = { get query() { return { q: '  project  ', ignored: 'drop' }; } };
  const next = (err) => assert.ifError(err);
  sanitizeRequest(req, {}, next);
  validateRequest({ query: taskSchemas.list })(req, {}, next);
  assert.deepEqual(req.query, { q: 'project' });
});

test('AI requests accept task metadata and assistant context', () => {
  const { aiSchemas } = require('../validation/schemas');
  const item = { title: 'Prepare demo', done: false };
  assert.deepEqual(aiSchemas.prioritize.parse({ tasks: [item] }).tasks, [item]);
  assert.deepEqual(aiSchemas.assistant.parse({ prompt: 'Help me plan', context: item }).context, item);
});
