import { Candidate, CandidateStage, Hire, NewCandidate, OnboardingChecklist, OnboardingTask, TaskOwner } from './types';

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const details = data?.details?.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`).join(', ');
    throw new Error(details || data?.error || 'Cannot reach the server. Is the backend running?');
  }
  return data as T;
}

export const api = {
  listCandidates: (filters: { tenantId: string; search?: string; department?: string }) => {
    const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][]);
    return request<Candidate[]>(`/candidates?${query}`);
  },
  addCandidate: (candidate: NewCandidate) => request<Candidate>('/candidates', 'POST', candidate),
  moveCandidate: (id: string, stage: CandidateStage) => request<Candidate>(`/candidates/${id}/stage`, 'PATCH', { stage }),
  scheduleInterview: (id: string, scheduledAt: string, panel: string) =>
    request(`/candidates/${id}/interviews`, 'POST', { scheduledAt, panel }),

  listHires: (tenantId: string) => request<Hire[]>(`/onboarding?tenantId=${encodeURIComponent(tenantId)}`),
  getChecklist: (candidateId: string) => request<OnboardingChecklist>(`/onboarding/${candidateId}`),
  addTask: (candidateId: string, task: { title: string; category: string; owner: TaskOwner }) =>
    request<OnboardingTask>(`/onboarding/${candidateId}/tasks`, 'POST', task),
  updateTask: (id: string, changes: Partial<Pick<OnboardingTask, 'completed' | 'owner'>>) =>
    request<OnboardingTask>(`/tasks/${id}`, 'PATCH', changes),
  deleteTask: (id: string) => request<void>(`/tasks/${id}`, 'DELETE'),
};
