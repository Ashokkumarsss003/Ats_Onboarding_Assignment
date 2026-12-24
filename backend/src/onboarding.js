export const OWNERS = ['IT', 'Security', 'People Ops', 'Manager', 'Employee'];

const DEFAULT_TASKS = [
  ['Issue a corporate laptop', 'IT Hardware', 'IT'],
  ['Provision single sign-on and system access', 'Security & Access', 'Security'],
  ['Sign employee NDA and data privacy agreement', 'Legal & HR', 'People Ops'],
  ['Complete mandatory anti-harassment and security awareness training', 'Compliance', 'Employee'],
  ['First 1-on-1 with the manager', 'Team Intro', 'Manager'],
];

/** Gives a new hire the standard checklist, unless they already have tasks. */
export async function createDefaultTasks(db, candidateId) {
  const existing = await db.query(
    'SELECT 1 FROM onboarding_tasks WHERE candidate_id = $1 LIMIT 1',
    [candidateId],
  );
  if (existing.rowCount) return;
  for (const [title, category, owner] of DEFAULT_TASKS) {
    await db.query(
      'INSERT INTO onboarding_tasks (candidate_id, title, category, owner) VALUES ($1,$2,$3,$4)',
      [candidateId, title, category, owner],
    );
  }
}

export function progressOf(total, completed) {
  return { total, completed, percentage: total ? Math.round((completed / total) * 100) : 0 };
}
