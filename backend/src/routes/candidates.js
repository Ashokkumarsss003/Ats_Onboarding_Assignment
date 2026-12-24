import { Router } from 'express';
import { z } from 'zod';
import { pool, withTransaction } from '../db/pool.js';
import { HttpError, idSchema, parse, text } from '../http.js';
import { createDefaultTasks } from '../onboarding.js';
import { scoreResume } from '../scoring.js';
import { STAGES, allowedMoves } from '../stages.js';

export const candidatesRouter = Router();

const SELECT = `
  SELECT c.*, j.title AS job_title, j.department,
    (SELECT i.scheduled_at FROM interviews i
      WHERE i.candidate_id = c.id AND i.status = 'SCHEDULED' AND i.round = c.stage
      ORDER BY i.id DESC LIMIT 1) AS interview_date
  FROM candidates c JOIN jobs j ON j.id = c.job_id`;

const toCandidate = (r) => ({
  id: String(r.id),
  tenantId: r.tenant_id,
  jobId: String(r.job_id),
  jobTitle: r.job_title,
  department: r.department,
  name: r.name,
  email: r.email,
  phone: r.phone,
  stage: r.stage,
  allowedMoves: allowedMoves(r.stage, r.rejected_from),
  resumeScore: r.resume_score,
  skills: r.skills,
  experienceYears: r.experience_years,
  expectedSalary: r.expected_salary,
  appliedDate: r.applied_date,
  interviewDate: r.interview_date?.toISOString() ?? null,
  notes: r.notes,
});

const toInterview = (r) => ({
  id: String(r.id),
  round: r.round,
  scheduledAt: r.scheduled_at.toISOString(),
  panel: r.panel,
  status: r.status,
});

async function findCandidate(db, id) {
  const { rows } = await db.query(`${SELECT} WHERE c.id = $1`, [id]);
  if (!rows.length) throw new HttpError(404, 'Candidate not found');
  return toCandidate(rows[0]);
}

/** Locks the row so two recruiters cannot move the same candidate at once. */
async function lockCandidate(db, id) {
  const { rows } = await db.query('SELECT * FROM candidates WHERE id = $1 FOR UPDATE', [id]);
  if (!rows.length) throw new HttpError(404, 'Candidate not found');
  return rows[0];
}

async function changeStage(db, candidate, to) {
  await db.query('UPDATE candidates SET stage = $2, rejected_from = $3 WHERE id = $1', [
    candidate.id,
    to,
    to === 'REJECTED' ? candidate.stage : null,
  ]);
  await db.query(
    'INSERT INTO stage_history (candidate_id, from_stage, to_stage) VALUES ($1,$2,$3)',
    [candidate.id, candidate.stage, to],
  );
  if (to === 'HIRED') await createDefaultTasks(db, candidate.id);
}

const listQuery = z.object({
  tenantId: text(),
  search: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  stage: z.enum(STAGES).optional(),
});

candidatesRouter.get('/', async (req, res) => {
  const { tenantId, search, department, stage } = parse(listQuery, req.query);
  const params = [tenantId];
  const where = ['c.tenant_id = $1'];
  const add = (value) => `$${params.push(value)}`;

  if (department) where.push(`j.department = ${add(department)}`);
  if (stage) where.push(`c.stage = ${add(stage)}`);
  if (search) {
    // Escape LIKE wildcards so "%" or "_" are searched literally.
    const p = add(`%${search.replace(/[\\%_]/g, '\\$&')}%`);
    where.push(`(c.name ILIKE ${p} OR j.title ILIKE ${p}
      OR EXISTS (SELECT 1 FROM unnest(c.skills) s WHERE s ILIKE ${p}))`);
  }

  const { rows } = await pool.query(
    `${SELECT} WHERE ${where.join(' AND ')} ORDER BY c.created_at DESC, c.id DESC`,
    params,
  );
  res.json(rows.map(toCandidate));
});

const newCandidate = z.object({
  tenantId: text(),
  name: text(120),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  jobTitle: text(120),
  department: text(100),
  phone: z.string().trim().max(40).default(''),
  skills: z.array(text(60)).max(30).default([]),
  experienceYears: z.number().int().min(0).max(60).default(0),
  expectedSalary: z.number().int().min(0).max(2000000000).nullish(),
  notes: z.string().trim().max(2000).nullish(),
});

candidatesRouter.post('/', async (req, res) => {
  const input = parse(newCandidate, req.body);
  const candidate = await withTransaction(async (db) => {
    const tenant = await db.query('SELECT 1 FROM tenants WHERE id = $1', [input.tenantId]);
    if (!tenant.rowCount) throw new HttpError(404, 'Tenant not found');

    // Reuse the job if it exists, otherwise create it.
    const job = (
      await db.query(
        `INSERT INTO jobs (tenant_id, title, department) VALUES ($1,$2,$3)
         ON CONFLICT (tenant_id, lower(title), lower(department))
         DO UPDATE SET title = jobs.title
         RETURNING id, required_skills`,
        [input.tenantId, input.jobTitle, input.department],
      )
    ).rows[0];

    const { rows } = await db.query(
      `INSERT INTO candidates (tenant_id, job_id, name, email, phone, skills,
         experience_years, expected_salary, notes, resume_score)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (job_id, lower(email)) DO NOTHING
       RETURNING id`,
      [input.tenantId, job.id, input.name, input.email, input.phone, input.skills,
        input.experienceYears, input.expectedSalary ?? null, input.notes ?? null,
        scoreResume(input.skills, job.required_skills, input.experienceYears)],
    );
    if (!rows.length) throw new HttpError(409, 'This email has already applied for this job');
    await db.query(
      "INSERT INTO stage_history (candidate_id, to_stage) VALUES ($1, 'APPLIED')",
      [rows[0].id],
    );
    return findCandidate(db, rows[0].id);
  });
  res.status(201).json(candidate);
});

candidatesRouter.get('/:id', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  const candidate = await findCandidate(pool, id);
  const interviews = await pool.query(
    'SELECT * FROM interviews WHERE candidate_id = $1 ORDER BY id DESC',
    [id],
  );
  const history = await pool.query(
    'SELECT from_stage, to_stage, changed_at FROM stage_history WHERE candidate_id = $1 ORDER BY id',
    [id],
  );
  res.json({
    ...candidate,
    interviews: interviews.rows.map(toInterview),
    stageHistory: history.rows.map((h) => ({
      from: h.from_stage,
      to: h.to_stage,
      changedAt: h.changed_at.toISOString(),
    })),
  });
});

candidatesRouter.patch('/:id/stage', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  const { stage } = parse(z.object({ stage: z.enum(STAGES) }), req.body);
  const candidate = await withTransaction(async (db) => {
    const current = await lockCandidate(db, id);
    if (current.stage !== stage) {
      if (!allowedMoves(current.stage, current.rejected_from).includes(stage)) {
        throw new HttpError(409, `Cannot move a candidate from ${current.stage} to ${stage}`);
      }
      await changeStage(db, current, stage);
    }
    return findCandidate(db, id);
  });
  res.json(candidate);
});

const newInterview = z.object({
  scheduledAt: z.iso
    .datetime({ offset: true })
    .refine((v) => new Date(v) > new Date(), 'Must be in the future'),
  panel: z.string().trim().max(500).default(''),
});

candidatesRouter.post('/:id/interviews', async (req, res) => {
  const id = parse(idSchema, req.params.id);
  const { scheduledAt, panel } = parse(newInterview, req.body);
  const result = await withTransaction(async (db) => {
    const current = await lockCandidate(db, id);
    if (!['SCREENING', 'TECHNICAL_INTERVIEW', 'CULTURE_FIT'].includes(current.stage)) {
      throw new HttpError(409, `Interviews cannot be scheduled in the ${current.stage} stage`);
    }
    // Scheduling from Screening advances the candidate to the technical round.
    const round = current.stage === 'SCREENING' ? 'TECHNICAL_INTERVIEW' : current.stage;
    if (round !== current.stage) await changeStage(db, current, round);

    // Rescheduling replaces the earlier booking for the same round.
    await db.query(
      "UPDATE interviews SET status = 'CANCELLED' WHERE candidate_id = $1 AND round = $2",
      [id, round],
    );
    const { rows } = await db.query(
      `INSERT INTO interviews (candidate_id, round, scheduled_at, panel)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [id, round, scheduledAt, panel],
    );
    return { interview: toInterview(rows[0]), candidate: await findCandidate(db, id) };
  });
  res.status(201).json(result);
});
