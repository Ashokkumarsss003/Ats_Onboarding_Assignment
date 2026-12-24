import { createDefaultTasks } from '../onboarding.js';
import { scoreResume } from '../scoring.js';

const TENANTS = [
  ['tenant-acme', 'Acme Enterprise Inc.'],
  ['tenant-vertex', 'Vertex Global Solutions'],
  ['tenant-techpulse', 'TechPulse APAC Systems'],
];

const JOBS = [
  ['Senior Full-Stack Engineer', 'Engineering', ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'AWS']],
  ['Staff AI/ML Engineer', 'Engineering', ['Python', 'PyTorch', 'LLM Fine-Tuning', 'Vector DB']],
  ['Lead Product Designer', 'Product', ['Figma', 'Design Systems', 'User Research', 'Prototyping']],
  ['HR Operations Lead', 'Human Resources', ['Workday', 'Payroll', 'Compliance', 'Employee Engagement']],
];

// [job index, name, email, phone, stage, score, skills, years, salary, applied, notes, interview]
const CANDIDATES = [
  [0, 'Michael Vance', 'michael.vance@example.com', '+1 (555) 987-6543', 'APPLIED', 92,
    ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker'], 7, 160000, '2026-07-20',
    'Strong open source contributions. Recommended by Alex Chen.'],
  [0, 'Sophia Martinez', 'sophia.m@example.com', '+1 (555) 876-5432', 'SCREENING', 88,
    ['React', 'Next.js', 'GraphQL', 'Tailwind', 'AWS'], 5, 145000, '2026-07-18',
    'Recruiter screen scheduled for tomorrow.'],
  [1, 'Dr. Rahul Patel', 'r.patel@ai-labs.org', '+1 (555) 765-4321', 'TECHNICAL_INTERVIEW', 96,
    ['PyTorch', 'Gemini API', 'LLM Fine-Tuning', 'Vector DB', 'Python'], 9, 195000, '2026-07-15',
    'Passed coding round with 100% score on system design.', '2026-07-24T14:00:00-04:00'],
  [2, 'Jessica Taylor', 'jessica.design@studio.co', '+1 (555) 654-3210', 'CULTURE_FIT', 91,
    ['Figma', 'Design Systems', 'User Research', 'Prototyping'], 8, 155000, '2026-07-12',
    'Portfolio review was exceptional. Executive panel step.', '2026-07-23T16:30:00-04:00'],
  [0, "Liam O'Connor", 'liam.oc@devhub.io', '+1 (555) 543-2109', 'OFFER_EXTENDED', 94,
    ['TypeScript', 'Kubernetes', 'Go', 'Distributed Systems'], 6, 165000, '2026-07-08',
    'Offer package sent ($165k base + $20k signing bonus + stock options).'],
  [3, 'Amara Washington', 'amara.w@hrpro.net', '+1 (555) 432-1098', 'HIRED', 90,
    ['Workday', 'Payroll', 'Compliance', 'Employee Engagement'], 6, 125000, '2026-06-28',
    'Accepted offer! Start date set for August 1, 2026.'],
];

/** Inserts the sample data from the original frontend. Does nothing if data already exists. */
export async function seed(db) {
  const existing = await db.query('SELECT 1 FROM tenants LIMIT 1');
  if (existing.rowCount) return;

  for (const tenant of TENANTS) {
    await db.query('INSERT INTO tenants (id, name) VALUES ($1, $2)', tenant);
  }

  const jobs = [];
  for (const [title, department, skills] of JOBS) {
    const { rows } = await db.query(
      `INSERT INTO jobs (tenant_id, title, department, required_skills)
       VALUES ('tenant-acme', $1, $2, $3) RETURNING id`,
      [title, department, skills],
    );
    jobs.push({ id: rows[0].id, skills });
  }

  for (const [jobIndex, name, email, phone, stage, score, skills, years, salary, applied, notes, interview] of CANDIDATES) {
    const job = jobs[jobIndex];
    const { rows } = await db.query(
      `INSERT INTO candidates (tenant_id, job_id, name, email, phone, stage, resume_score,
         skills, experience_years, expected_salary, applied_date, notes)
       VALUES ('tenant-acme',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
      [job.id, name, email, phone, stage, score ?? scoreResume(skills, job.skills, years),
        skills, years, salary, applied, notes],
    );
    const id = rows[0].id;
    await db.query('INSERT INTO stage_history (candidate_id, to_stage) VALUES ($1, $2)', [id, stage]);

    if (interview) {
      await db.query(
        'INSERT INTO interviews (candidate_id, round, scheduled_at) VALUES ($1, $2, $3)',
        [id, stage, interview],
      );
    }
    if (stage === 'HIRED') {
      await createDefaultTasks(db, id);
      await db.query(
        `UPDATE onboarding_tasks SET completed = TRUE, completed_at = now()
         WHERE candidate_id = $1 AND owner IN ('IT', 'Security', 'People Ops')`,
        [id],
      );
    }
  }
}
