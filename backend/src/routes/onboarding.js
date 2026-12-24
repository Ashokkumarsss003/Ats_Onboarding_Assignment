import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { HttpError, idSchema, parse, text } from '../http.js';
import { OWNERS, progressOf } from '../onboarding.js';

export const onboardingRouter = Router();
export const tasksRouter = Router();

const toTask = (r) => ({
  id: String(r.id),
  candidateId: String(r.candidate_id),
  title: r.title,
  category: r.category,
  owner: r.owner,
  completed: r.completed,
  completedAt: r.completed_at?.toISOString() ?? null,
});

async function requireHire(candidateId) {
  const { rows } = await pool.query(
    `SELECT c.id, c.name, c.stage, j.title AS job_title
     FROM candidates c JOIN jobs j ON j.id = c.job_id WHERE c.id = $1`,
    [candidateId],
  );
  if (!rows.length) throw new HttpError(404, 'Candidate not found');
  if (rows[0].stage !== 'HIRED') throw new HttpError(409, 'Onboarding is only for hired candidates');
  return { id: String(rows[0].id), name: rows[0].name, jobTitle: rows[0].job_title };
}

/** All new hires of a tenant with their progress. */
onboardingRouter.get('/', async (req, res) => {
  const { tenantId } = parse(z.object({ tenantId: text() }), req.query);
  const { rows } = await pool.query(
    `SELECT c.id, c.name, j.title AS job_title,
       count(t.id)::int AS total,
       count(t.id) FILTER (WHERE t.completed)::int AS completed
     FROM candidates c
     JOIN jobs j ON j.id = c.job_id
     LEFT JOIN onboarding_tasks t ON t.candidate_id = c.id
     WHERE c.tenant_id = $1 AND c.stage = 'HIRED'
     GROUP BY c.id, j.title
     ORDER BY c.name`,
    [tenantId],
  );
  res.json(
    rows.map((r) => ({
      id: String(r.id),
      name: r.name,
      jobTitle: r.job_title,
      progress: progressOf(r.total, r.completed),
    })),
  );
});

onboardingRouter.get('/:candidateId', async (req, res) => {
  const id = parse(idSchema, req.params.candidateId);
  const candidate = await requireHire(id);
  const { rows } = await pool.query(
    'SELECT * FROM onboarding_tasks WHERE candidate_id = $1 ORDER BY id',
    [id],
  );
  res.json({
    candidate,
    progress: progressOf(rows.length, rows.filter((t) => t.completed).length),
    tasks: rows.map(toTask),
  });
});

const taskFields = {
  title: text(200),
  category: text(60),
  owner: z.enum(OWNERS),
};

onboardingRouter.post('/:candidateId/tasks', async (req, res) => {
  const id = parse(idSchema, req.params.candidateId);
  const { title, category, owner } = parse(z.object(taskFields), req.body);
  await requireHire(id);
  const { rows } = await pool.query(
    `INSERT INTO onboarding_tasks (candidate_id, title, category, owner)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [id, title, category, owner],
  );
  res.status(201).json(toTask(rows[0]));
});

const taskUpdate = z
  .object({ ...taskFields, completed: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

tasksRouter.patch('/:id', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  const { title, category, owner, completed } = parse(taskUpdate, req.body);
  const { rows } = await pool.query(
    `UPDATE onboarding_tasks SET
       title = COALESCE($2, title),
       category = COALESCE($3, category),
       owner = COALESCE($4, owner),
       completed = COALESCE($5, completed),
       completed_at = CASE
         WHEN $5::boolean IS NULL THEN completed_at
         WHEN $5 THEN COALESCE(completed_at, now())
       END
     WHERE id = $1 RETURNING *`,
    [id, title ?? null, category ?? null, owner ?? null, completed ?? null],
  );
  if (!rows.length) throw new HttpError(404, 'Task not found');
  res.json(toTask(rows[0]));
});

tasksRouter.delete('/:id', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  const { rowCount } = await pool.query('DELETE FROM onboarding_tasks WHERE id = $1', [id]);
  if (!rowCount) throw new HttpError(404, 'Task not found');
  res.status(204).end();
});
