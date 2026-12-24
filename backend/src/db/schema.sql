CREATE TABLE IF NOT EXISTS tenants (
  id   TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS jobs (
  id              INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id       TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  department      TEXT NOT NULL,
  required_skills TEXT[] NOT NULL DEFAULT '{}'
);
CREATE UNIQUE INDEX IF NOT EXISTS jobs_unique ON jobs (tenant_id, lower(title), lower(department));

CREATE TABLE IF NOT EXISTS candidates (
  id               INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id        TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  job_id           INTEGER NOT NULL REFERENCES jobs(id),
  name             TEXT NOT NULL,
  email            TEXT NOT NULL,
  phone            TEXT NOT NULL DEFAULT '',
  stage            TEXT NOT NULL DEFAULT 'APPLIED' CHECK (stage IN
    ('APPLIED','SCREENING','TECHNICAL_INTERVIEW','CULTURE_FIT','OFFER_EXTENDED','HIRED','REJECTED')),
  rejected_from    TEXT,
  resume_score     INTEGER CHECK (resume_score BETWEEN 0 AND 100),
  skills           TEXT[] NOT NULL DEFAULT '{}',
  experience_years INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
  expected_salary  INTEGER CHECK (expected_salary >= 0),
  applied_date     DATE NOT NULL DEFAULT CURRENT_DATE,
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- One application per person per job
CREATE UNIQUE INDEX IF NOT EXISTS candidates_unique ON candidates (job_id, lower(email));
CREATE INDEX IF NOT EXISTS candidates_tenant_stage ON candidates (tenant_id, stage);

CREATE TABLE IF NOT EXISTS stage_history (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  from_stage   TEXT,
  to_stage     TEXT NOT NULL,
  changed_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS interviews (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  round        TEXT NOT NULL CHECK (round IN ('TECHNICAL_INTERVIEW','CULTURE_FIT')),
  scheduled_at TIMESTAMPTZ NOT NULL,
  panel        TEXT NOT NULL DEFAULT '',
  status       TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED','CANCELLED')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS onboarding_tasks (
  id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  category     TEXT NOT NULL,
  owner        TEXT NOT NULL CHECK (owner IN ('IT','Security','People Ops','Manager','Employee')),
  completed    BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS onboarding_tasks_candidate ON onboarding_tasks (candidate_id);
