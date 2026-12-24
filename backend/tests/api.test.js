import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import request from 'supertest';

// The tests wipe their database, so they always use a separate "<name>_test" one.
const url = new URL(process.env.DATABASE_URL);
url.pathname = `${url.pathname.replace(/_test$/, '')}_test`;
process.env.DATABASE_URL = url.toString();

const { app } = await import('../src/app.js');
const { pool } = await import('../src/db/pool.js');
const { setupDatabase } = await import('../src/db/setup.js');

const api = request(app);
const tenantId = 'tenant-acme';
const future = () => new Date(Date.now() + 86_400_000).toISOString();

before(() => setupDatabase({ reset: true }));
after(() => pool.end());

const list = async (query = {}) =>
  (await api.get('/api/candidates').query({ tenantId, ...query }).expect(200)).body;

const create = (body = {}) =>
  api.post('/api/candidates').send({
    tenantId,
    name: 'Jordan Smith',
    email: 'jordan@example.com',
    jobTitle: 'Senior Full-Stack Engineer',
    department: 'Engineering',
    skills: ['React', 'Node.js'],
    experienceYears: 4,
    ...body,
  });

const move = (id, stage) => api.patch(`/api/candidates/${id}/stage`).send({ stage });

test('search and filters', async () => {
  assert.equal((await list()).length, 6);
  assert.equal((await list({ search: 'pytorch' }))[0].name, 'Dr. Rahul Patel');
  assert.equal((await list({ department: 'Product' })).length, 1);
  assert.equal((await list({ stage: 'HIRED' })).length, 1);
  assert.equal((await list({ search: '%' })).length, 0); // wildcards are literal
  assert.equal((await api.get('/api/candidates').query({ tenantId: 'tenant-vertex' })).body.length, 0);
});

test('add a candidate, score it and reject duplicates', async () => {
  const { body } = await create().expect(201);
  assert.equal(body.stage, 'APPLIED');
  assert.equal(body.resumeScore, 40); // 2 of 5 skills = 36, plus 4 years
  await create({ email: 'JORDAN@example.com' }).expect(409);
  await create({ email: 'not-an-email' }).expect(400);
});

test('stage rules, rejection and reopening', async () => {
  const { id } = (await create({ email: 'stages@example.com' })).body;
  await move(id, 'HIRED').expect(409);
  await move(id, 'SCREENING').expect(200);
  const rejected = await move(id, 'REJECTED').expect(200);
  assert.deepEqual(rejected.body.allowedMoves, ['SCREENING']);
  await move(id, 'HIRED').expect(409);
  await move(id, 'SCREENING').expect(200);
  const detail = await api.get(`/api/candidates/${id}`).expect(200);
  assert.equal(detail.body.stageHistory.length, 4);
});

test('scheduling and rescheduling interviews', async () => {
  const { id } = (await create({ email: 'interview@example.com' })).body;
  const book = (body) => api.post(`/api/candidates/${id}/interviews`).send(body);
  await book({ scheduledAt: future() }).expect(409); // still in Applied
  await move(id, 'SCREENING');
  await book({ scheduledAt: '2020-01-01T10:00:00Z' }).expect(400);
  const first = await book({ scheduledAt: future(), panel: 'Alex' }).expect(201);
  assert.equal(first.body.candidate.stage, 'TECHNICAL_INTERVIEW');
  assert.ok(first.body.candidate.interviewDate);
  await book({ scheduledAt: future() }).expect(201);
  const { interviews } = (await api.get(`/api/candidates/${id}`)).body;
  assert.deepEqual(interviews.map((i) => i.status), ['SCHEDULED', 'CANCELLED']);
});

test('hiring creates a checklist and tasks track progress', async () => {
  const liam = (await list({ search: 'Liam' }))[0];
  await api.get(`/api/onboarding/${liam.id}`).expect(409);
  await move(liam.id, 'HIRED').expect(200);

  let checklist = (await api.get(`/api/onboarding/${liam.id}`).expect(200)).body;
  assert.deepEqual(checklist.progress, { total: 5, completed: 0, percentage: 0 });

  const taskUrl = `/api/tasks/${checklist.tasks[0].id}`;
  const done = await api.patch(taskUrl).send({ completed: true }).expect(200);
  assert.ok(done.body.completedAt);
  const renamed = await api.patch(taskUrl).send({ owner: 'Manager' }).expect(200);
  assert.equal(renamed.body.completed, true);

  await api
    .post(`/api/onboarding/${liam.id}/tasks`)
    .send({ title: 'Order ID card', category: 'Facilities', owner: 'People Ops' })
    .expect(201);
  checklist = (await api.get(`/api/onboarding/${liam.id}`)).body;
  assert.deepEqual(checklist.progress, { total: 6, completed: 1, percentage: 17 });

  // Moving back and hiring again must not duplicate the checklist.
  await move(liam.id, 'OFFER_EXTENDED');
  await move(liam.id, 'HIRED');
  assert.equal((await api.get(`/api/onboarding/${liam.id}`)).body.tasks.length, 6);

  await api.delete(taskUrl).expect(204);
  await api.delete(taskUrl).expect(404);
  assert.equal((await api.get('/api/onboarding').query({ tenantId })).body.length, 2);
});

test('bad input gives a clear error', async () => {
  await api.get('/api/candidates').expect(400);
  await api.get('/api/candidates/abc').expect(400);
  await api.get('/api/candidates/99999').expect(404);
  await api.post('/api/candidates').type('json').send('{bad').expect(400);
});
