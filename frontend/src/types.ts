export type UserRole = 
  | 'SUPER_ADMIN' 
  | 'TENANT_ADMIN' 
  | 'HR_MANAGER' 
  | 'DEPT_MANAGER' 
  | 'EMPLOYEE' 
  | 'RECRUITER' 
  | 'FINANCE_ADMIN';

export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACTOR' | 'INTERN';
export type EmployeeStatus = 'ACTIVE' | 'ONBOARDING' | 'OFFBOARDING' | 'ON_LEAVE' | 'TERMINATED';

export interface Tenant {
  id: string;
  name: string;
  code: string;
  domain: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'INR' | 'SGD';
  timezone: string;
  logo?: string;
  employeeCount: number;
}

export interface Employee {
  id: string;
  tenantId: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string;
  role: UserRole;
  designation: string;
  department: string;
  employeeIdCode: string;
  employmentType: EmploymentType;
  status: EmployeeStatus;
  hireDate: string;
  salary: number;
  currency: string;
  phone: string;
  mfaEnabled: boolean;
  location: string;
  managerName?: string;
}

export type CandidateStage = 
  | 'APPLIED' 
  | 'SCREENING' 
  | 'TECHNICAL_INTERVIEW' 
  | 'CULTURE_FIT' 
  | 'OFFER_EXTENDED' 
  | 'HIRED' 
  | 'REJECTED';

export interface Candidate {
  id: string;
  tenantId: string;
  jobId: string;
  jobTitle: string;
  department: string;
  name: string;
  email: string;
  phone: string;
  stage: CandidateStage;
  resumeScore: number | null;
  allowedMoves: CandidateStage[];
  skills: string[];
  experienceYears: number;
  expectedSalary: number | null;
  appliedDate: string;
  interviewDate: string | null;
  notes: string | null;
}

export interface NewCandidate {
  tenantId: string;
  name: string;
  email: string;
  phone: string;
  jobTitle: string;
  department: string;
  skills: string[];
  experienceYears: number;
  expectedSalary: number | null;
}

export type TaskOwner = 'IT' | 'Security' | 'People Ops' | 'Manager' | 'Employee';

export interface Progress {
  total: number;
  completed: number;
  percentage: number;
}

export interface Hire {
  id: string;
  name: string;
  jobTitle: string;
  progress: Progress;
}

export interface OnboardingTask {
  id: string;
  candidateId: string;
  title: string;
  category: string;
  owner: TaskOwner;
  completed: boolean;
  completedAt: string | null;
}

export interface OnboardingChecklist {
  candidate: { id: string; name: string; jobTitle: string };
  progress: Progress;
  tasks: OnboardingTask[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'LEAVE' | 'PAYROLL' | 'EXPENSE' | 'COMPLIANCE' | 'SYSTEM' | 'PERFORMANCE';
  read: boolean;
}

export type ModuleTab = 
  | 'ess'
  | 'core-hr'
  | 'ats'
  | 'onboarding'
  | 'attendance'
  | 'leave'
  | 'holidays'
  | 'payroll'
  | 'compliance'
  | 'policies'
  | 'performance'
  | 'lms'
  | 'expenses'
  | 'engagement'
  | 'analytics'
  | 'architecture';



