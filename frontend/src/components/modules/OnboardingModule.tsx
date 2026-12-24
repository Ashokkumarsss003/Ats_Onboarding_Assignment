import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { api } from '../../api';
import { Hire, OnboardingChecklist, TaskOwner } from '../../types';

const OWNERS: TaskOwner[] = ['IT', 'Security', 'People Ops', 'Manager', 'Employee'];
const CATEGORIES = ['IT Hardware', 'Security & Access', 'Legal & HR', 'Compliance', 'Team Intro'];

const card = 'bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm';
const field = 'p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200';

export const OnboardingModule: React.FC<{ tenantId: string }> = ({ tenantId }) => {
  const [hires, setHires] = useState<Hire[] | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const [checklist, setChecklist] = useState<OnboardingChecklist | null>(null);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [owner, setOwner] = useState<TaskOwner>('IT');
  const [busy, setBusy] = useState(false);
  const latestRequest = useRef(0);

  useEffect(() => {
    api.listHires(tenantId)
      .then(data => {
        setHires(data);
        setSelectedId(data[0]?.id ?? '');
      })
      .catch(err => setError(err.message));
  }, [tenantId]);

  const loadChecklist = useCallback(async (id: string) => {
    const requestId = ++latestRequest.current;
    try {
      const data = await api.getChecklist(id);
      if (requestId === latestRequest.current) setChecklist(data);
    } catch (err) {
      if (requestId === latestRequest.current) setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    setChecklist(null);
    if (selectedId) loadChecklist(selectedId);
  }, [selectedId, loadChecklist]);

  const save = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await loadChecklist(selectedId);
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await save(() => api.addTask(selectedId, { title, category, owner }))) setTitle('');
  };

  const progress = checklist?.progress ?? { total: 0, completed: 0, percentage: 0 };

  return (
    <div className="space-y-6">
      <div className={`${card} p-5 flex flex-col md:flex-row md:items-center justify-between gap-4`}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Onboarding & Asset Provisioning</h2>
            {checklist && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-300">
                {progress.percentage}% Completed
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            IT assets, system access, documents, training and manager introductions for new hires.
          </p>
        </div>
        {hires && hires.length > 0 && (
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-2">
            New hire
            <select value={selectedId} onChange={e => { setError(''); setSelectedId(e.target.value); }} className={field}>
              {hires.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </label>
        )}
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold">{error}</div>
      )}

      {hires?.length === 0 && (
        <div className={`${card} p-8 text-center text-xs text-slate-400`}>
          No hired candidates yet. Move a candidate to Hired to start onboarding.
        </div>
      )}

      {checklist && (
        <>
          <div className={`${card} p-5 space-y-2`}>
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
              <span>New Hire Journey: {checklist.candidate.name} ({checklist.candidate.jobTitle})</span>
              <span className="text-blue-600">{progress.completed} of {progress.total} tasks resolved</span>
            </div>
            <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500" style={{ width: `${progress.percentage}%` }} />
            </div>
          </div>

          <div className={`${card} p-6 space-y-4`}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Provisioning Workflows</h3>

            <form onSubmit={handleAddTask} className="flex flex-wrap gap-2">
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="New task title" aria-label="Task title" required maxLength={200} className={`${field} flex-1 min-w-[200px]`} />
              <select value={category} onChange={e => setCategory(e.target.value)} aria-label="Category" className={field}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
              <select value={owner} onChange={e => setOwner(e.target.value as TaskOwner)} aria-label="Owner" className={field}>
                {OWNERS.map(o => <option key={o}>{o}</option>)}
              </select>
              <button type="submit" disabled={busy} className="px-4 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-40">Add Task</button>
            </form>

            <div className="space-y-2">
              {checklist.tasks.length === 0 && <p className="text-xs text-slate-400">No tasks yet.</p>}
              {checklist.tasks.map(t => (
                <div
                  key={t.id}
                  className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 transition-all ${
                    t.completed
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60 opacity-80'
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  }`}
                >
                  <label className="flex items-center gap-3 cursor-pointer flex-1 min-w-[220px]">
                    <input
                      type="checkbox"
                      checked={t.completed}
                      disabled={busy}
                      onChange={() => save(() => api.updateTask(t.id, { completed: !t.completed }))}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <div>
                      <div className={`text-xs font-bold ${t.completed ? 'line-through text-slate-400' : 'text-slate-800 dark:text-slate-100'}`}>{t.title}</div>
                      <div className="text-[10px] text-slate-400 font-medium">Category: {t.category}</div>
                    </div>
                  </label>

                  <div className="flex items-center gap-2">
                    <select
                      value={t.owner}
                      disabled={busy}
                      aria-label={`Owner of ${t.title}`}
                      onChange={e => save(() => api.updateTask(t.id, { owner: e.target.value as TaskOwner }))}
                      className={field}
                    >
                      {OWNERS.map(o => <option key={o}>{o}</option>)}
                    </select>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${t.completed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {t.completed ? 'Done' : 'Pending'}
                    </span>
                    <button onClick={() => save(() => api.deleteTask(t.id))} disabled={busy} title="Delete task" className="p-1 text-slate-400 hover:text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
