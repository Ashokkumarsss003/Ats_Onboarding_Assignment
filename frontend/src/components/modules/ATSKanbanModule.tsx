import React, { useCallback, useEffect, useRef, useState } from 'react';
import { 
  Briefcase, 
  Search, 
  Plus, 
  Filter, 
  Star, 
  Calendar, 
  Mail, 
  Phone, 
  FileText, 
  ChevronRight, 
  ChevronLeft, 
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  UserPlus
} from 'lucide-react';
import { Candidate, CandidateStage } from '../../types';
import { api } from '../../api';

interface ATSKanbanProps {
  tenantId: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

const DEPARTMENTS = ['Engineering', 'Product', 'Human Resources', 'Finance'];
const INTERVIEW_STAGES: CandidateStage[] = ['SCREENING', 'TECHNICAL_INTERVIEW', 'CULTURE_FIT'];

/** Value for a datetime-local input: tomorrow at 10:00 local time. */
const tomorrowMorning = () => {
  const d = new Date(Date.now() + 86_400_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T10:00`;
};

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const KANBAN_STAGES: { stage: CandidateStage; label: string; color: string }[] = [
  { stage: 'APPLIED', label: 'Applied', color: 'border-slate-300 bg-slate-50 dark:bg-slate-800/40' },
  { stage: 'SCREENING', label: 'Screening', color: 'border-blue-300 bg-blue-50/50 dark:bg-blue-950/20' },
  { stage: 'TECHNICAL_INTERVIEW', label: 'Tech Interview', color: 'border-indigo-300 bg-indigo-50/50 dark:bg-indigo-950/20' },
  { stage: 'CULTURE_FIT', label: 'Culture Fit', color: 'border-amber-300 bg-amber-50/50 dark:bg-amber-950/20' },
  { stage: 'OFFER_EXTENDED', label: 'Offer Extended', color: 'border-purple-300 bg-purple-50/50 dark:bg-purple-950/20' },
  { stage: 'HIRED', label: 'Hired', color: 'border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20' },
  { stage: 'REJECTED', label: 'Rejected', color: 'border-rose-300 bg-rose-50/50 dark:bg-rose-950/20' }
];

export const ATSKanbanModule: React.FC<ATSKanbanProps> = ({
  tenantId,
  searchQuery,
  onSearchChange
}) => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [interviewDate, setInterviewDate] = useState(tomorrowMorning);
  const [panel, setPanel] = useState('Alex Chen (Tech Lead), Elena Rostova (CTO)');

  // Form for new candidate
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newJobTitle, setNewJobTitle] = useState('Senior Full-Stack Engineer');
  const [newDept, setNewDept] = useState('Engineering');
  const [newSkills, setNewSkills] = useState('React, TypeScript, Node.js');
  const [newExperience, setNewExperience] = useState('');
  const [newSalary, setNewSalary] = useState('');

  // Only the latest request may update the board, so slow responses cannot overwrite newer ones.
  const latestRequest = useRef(0);
  const filters = useRef({ search: searchQuery, department: selectedDepartment });
  filters.current = { search: searchQuery, department: selectedDepartment };

  const loadCandidates = useCallback(async () => {
    const requestId = ++latestRequest.current;
    const { search, department } = filters.current;
    try {
      const data = await api.listCandidates({
        tenantId,
        search: search.trim(),
        department: department === 'ALL' ? '' : department
      });
      if (requestId === latestRequest.current) setCandidates(data);
    } catch (err) {
      if (requestId === latestRequest.current) setError((err as Error).message);
    }
  }, [tenantId]);

  useEffect(() => {
    const timer = setTimeout(loadCandidates, 250);
    return () => clearTimeout(timer);
  }, [loadCandidates, searchQuery, selectedDepartment]);

  /** Runs a change on the server, then reloads the board from the database. */
  const save = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await loadCandidates();
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const moveCandidate = (id: string, stage: CandidateStage) => save(() => api.moveCandidate(id, stage));

  const handleCreateCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    const saved = await save(() =>
      api.addCandidate({
        tenantId,
        name: newName,
        email: newEmail,
        phone: newPhone,
        jobTitle: newJobTitle,
        department: newDept,
        skills: newSkills.split(',').map(s => s.trim()).filter(Boolean),
        experienceYears: Number(newExperience) || 0,
        expectedSalary: newSalary ? Number(newSalary) : null
      })
    );
    if (!saved) return;

    setNewName('');
    setNewEmail('');
    setNewPhone('');
    setNewExperience('');
    setNewSalary('');
    setShowAddModal(false);
  };

  const handleSchedule = async () => {
    if (!selectedCandidate || !interviewDate) return;
    const saved = await save(() =>
      api.scheduleInterview(selectedCandidate.id, new Date(interviewDate).toISOString(), panel)
    );
    if (saved) {
      setShowScheduleModal(false);
      setSelectedCandidate(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Recruitment & ATS Kanban Pipeline</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-300">
              {candidates.length} Candidates
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Drag-and-stage progression, AI resume scoring, interview scheduling, and offer management.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Department Filter */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none font-medium cursor-pointer"
            >
              <option value="ALL">All Departments</option>
              <option value="Engineering">Engineering</option>
              <option value="Product">Product</option>
              <option value="Human Resources">Human Resources</option>
              <option value="Finance">Finance</option>
            </select>
          </div>

          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search candidate or skill..."
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>

          {/* Add Candidate Button */}
          <button
            onClick={() => { setError(''); setShowAddModal(true); }}
            className="flex items-center gap-2 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-md shadow-blue-600/20 transition-all"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Candidate
          </button>
        </div>
      </div>

      {error && !showAddModal && !showScheduleModal && (
        <div role="alert" className="flex items-center justify-between p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold">
          <span>{error}</span>
          <button onClick={() => setError('')}>✕</button>
        </div>
      )}

      {/* Kanban Board Container */}
      <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
        {KANBAN_STAGES.map(({ stage, label, color }) => {
          const stageCandidates = candidates.filter(c => c.stage === stage);

          return (
            <div
              key={stage}
              className={`flex flex-col rounded-2xl border p-3 w-[260px] shrink-0 bg-slate-50/50 dark:bg-slate-900/40 ${color}`}
            >
              {/* Stage Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/60 dark:border-slate-800 mb-3">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                  {label}
                </span>
                <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-700 dark:text-slate-300">
                  {stageCandidates.length}
                </span>
              </div>

              {/* Candidates List */}
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px] pr-1">
                {stageCandidates.length === 0 ? (
                  <div className="text-center py-8 text-[11px] text-slate-400 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl">
                    No candidates
                  </div>
                ) : (
                  stageCandidates.map(c => {
                    const position = KANBAN_STAGES.findIndex(k => k.stage === c.stage);
                    const previousStage = c.stage === 'REJECTED'
                      ? c.allowedMoves[0]
                      : c.allowedMoves.find(m => m === KANBAN_STAGES[position - 1]?.stage);
                    const nextStage = c.stage === 'HIRED' || c.stage === 'REJECTED'
                      ? undefined
                      : c.allowedMoves.find(m => m === KANBAN_STAGES[position + 1]?.stage);
                    return (
                    <div
                      key={c.id}
                      className="bg-white dark:bg-slate-800 rounded-xl p-3.5 shadow-sm border border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 transition-all space-y-2.5"
                    >
                      {/* Name & AI Match Score */}
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          <div className="font-bold text-xs text-slate-900 dark:text-slate-100 hover:text-blue-600 cursor-pointer" onClick={() => setSelectedCandidate(c)}>
                            {c.name}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                            {c.jobTitle}
                          </div>
                        </div>

                        {/* Resume AI Score */}
                        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-[10px] font-bold text-amber-700 dark:text-amber-300" title="Resume Match Score">
                          <Sparkles className="w-2.5 h-2.5 text-amber-500" />
                          <span>{c.resumeScore === null ? '—' : `${c.resumeScore}%`}</span>
                        </div>
                      </div>

                      {/* Skills Tags */}
                      <div className="flex flex-wrap gap-1">
                        {c.skills.slice(0, 3).map((skill, idx) => (
                          <span
                            key={idx}
                            className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-[9px] font-medium text-slate-600 dark:text-slate-300"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>

                      {/* Interview or Applied info */}
                      {c.interviewDate && (
                        <div className="flex items-center gap-1 text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold bg-indigo-50 dark:bg-indigo-950/50 p-1.5 rounded-lg">
                          <Calendar className="w-3 h-3" />
                          <span>{formatDateTime(c.interviewDate)}</span>
                        </div>
                      )}

                      {/* Stage Movement Controls */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700/80 text-[10px]">
                        <button
                          onClick={() => moveCandidate(c.id, previousStage!)}
                          disabled={busy || !previousStage}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30"
                          title={c.stage === 'REJECTED' ? 'Reopen' : 'Move Back'}
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => setSelectedCandidate(c)}
                          className="text-blue-600 dark:text-blue-400 font-bold hover:underline"
                        >
                          View Details
                        </button>

                        <button
                          onClick={() => moveCandidate(c.id, nextStage!)}
                          disabled={busy || !nextStage}
                          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30"
                          title="Advance Stage"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Candidate Detail Modal */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{selectedCandidate.name}</h3>
                <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold">{selectedCandidate.jobTitle} • {selectedCandidate.department}</p>
              </div>
              <button
                onClick={() => setSelectedCandidate(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            </div>

            {/* AI Resume Scoring Box */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-200 dark:border-amber-900/50 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-amber-500 text-white font-black text-lg flex items-center justify-center shadow-md">
                {selectedCandidate.resumeScore === null ? '—' : `${selectedCandidate.resumeScore}%`}
              </div>
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Resume Match Score
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  Based on required skills and experience. Skills: {selectedCandidate.skills.join(', ') || 'none listed'} ({selectedCandidate.experienceYears} yrs).
                </p>
              </div>
            </div>

            {/* Candidate Info Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg">
                <span className="text-slate-400 font-medium">Email</span>
                <p className="font-semibold text-slate-800 dark:text-slate-200">{selectedCandidate.email}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg">
                <span className="text-slate-400 font-medium">Phone</span>
                <p className="font-semibold text-slate-800 dark:text-slate-200">{selectedCandidate.phone || '—'}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg">
                <span className="text-slate-400 font-medium">Expected Salary</span>
                <p className="font-semibold text-slate-800 dark:text-slate-200">{selectedCandidate.expectedSalary === null ? '—' : `$${selectedCandidate.expectedSalary.toLocaleString()}/yr`}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-2.5 rounded-lg">
                <span className="text-slate-400 font-medium">Current Stage</span>
                <p className="font-bold text-blue-600 dark:text-blue-400">{selectedCandidate.stage.replace(/_/g, ' ')}</p>
              </div>
            </div>

            {/* Notes */}
            {selectedCandidate.notes && (
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800/60 text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300">Recruiter Notes:</span>
                <p className="text-slate-600 dark:text-slate-400 mt-0.5">{selectedCandidate.notes}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={async () => {
                  if (await moveCandidate(selectedCandidate.id, 'REJECTED')) setSelectedCandidate(null);
                }}
                disabled={busy || selectedCandidate.stage === 'REJECTED'}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 disabled:opacity-40"
              >
                Reject Candidate
              </button>
              <button
                onClick={() => {
                  setError('');
                  setShowScheduleModal(true);
                }}
                disabled={!INTERVIEW_STAGES.includes(selectedCandidate.stage)}
                title={INTERVIEW_STAGES.includes(selectedCandidate.stage) ? undefined : 'Available from Screening to Culture Fit'}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40"
              >
                Schedule Interview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {showScheduleModal && selectedCandidate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              Schedule Interview for {selectedCandidate.name}
            </h3>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Date & Time</label>
              <input
                type="datetime-local"
                value={interviewDate}
                onChange={(e) => setInterviewDate(e.target.value)}
                className="w-full mt-1 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Interviewer Panel</label>
              <input
                type="text"
                value={panel}
                onChange={(e) => setPanel(e.target.value)}
                className="w-full mt-1 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200"
              />
            </div>

            {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}

            <div className="flex items-center justify-end gap-2 pt-3">
              <button
                onClick={() => setShowScheduleModal(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleSchedule}
                disabled={busy}
                className="px-4 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-md disabled:opacity-40"
              >
                Confirm Interview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Candidate Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCreateCandidate} className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-blue-600" />
              Add Candidate to Pipeline
            </h3>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Full Name</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Jordan Smith"
                required
                className="w-full mt-1 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Email Address</label>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="jordan@example.com"
                required
                className="w-full mt-1 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Target Role</label>
              <input
                type="text"
                value={newJobTitle}
                onChange={(e) => setNewJobTitle(e.target.value)}
                className="w-full mt-1 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Department</label>
                <select value={newDept} onChange={(e) => setNewDept(e.target.value)} className="w-full mt-1 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200">
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Phone</label>
                <input type="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} className="w-full mt-1 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Experience (years)</label>
                <input type="number" min="0" max="60" step="1" value={newExperience} onChange={(e) => setNewExperience(e.target.value)} className="w-full mt-1 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Expected Salary (per year)</label>
                <input type="number" min="0" step="1" value={newSalary} onChange={(e) => setNewSalary(e.target.value)} className="w-full mt-1 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200" />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Skills (Comma Separated)</label>
              <input
                type="text"
                value={newSkills}
                onChange={(e) => setNewSkills(e.target.value)}
                className="w-full mt-1 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200"
              />
            </div>

            {error && <p role="alert" className="text-xs font-semibold text-rose-600">{error}</p>}

            <div className="flex items-center justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-md"
              >
                Create Candidate
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
