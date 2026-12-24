# ATS and Onboarding

A Talent Acquisition system: a candidate pipeline with interview scheduling, and an onboarding checklist for new hires.

- **Backend:** Node.js, Express 5, PostgreSQL (`pg`, plain SQL), Zod validation
- **Frontend:** React, TypeScript, Vite, Tailwind CSS

```
backend/
  src/
    server.js, app.js      Entry point, middleware, error handling
    routes/                candidates.js, onboarding.js
    stages.js              Pipeline movement rules
    onboarding.js          Default checklist and progress
    scoring.js             Resume match score
    db/                    schema.sql, setup.js, seed.js, pool.js
  tests/api.test.js        API tests
frontend/                  The provided screens, connected to the API
docker-compose.yml         Optional PostgreSQL container
```

## Setup

**Requirements:** Node.js 22.9 or newer, and PostgreSQL (tested on 16) or Docker.

### 1. Database

With Docker:

```
docker compose up -d
```

Or use a local PostgreSQL install and set its credentials in `backend/.env` (next step).

### 2. Backend

```
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run db:setup            # creates the database and tables, loads sample data
npm run dev                 # http://localhost:4000
```

`npm run db:reset` deletes all data and loads the sample data again.

| Variable       | Purpose                              | Default                  |
| -------------- | ------------------------------------ | ------------------------ |
| `DATABASE_URL` | PostgreSQL connection string         | required                 |
| `PORT`         | API port                             | `4000`                   |
| `CORS_ORIGIN`  | Allowed browser origin               | `http://localhost:5173`  |

### 3. Frontend

In a second terminal:

```
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

### Tests

```
cd backend
npm test
```

The tests use a separate database named `<your database>_test`, which they create and wipe.

## Business rules

**Stages:** `APPLIED → SCREENING → TECHNICAL_INTERVIEW → CULTURE_FIT → OFFER_EXTENDED → HIRED`, plus `REJECTED`.

- A candidate moves one step forward or back at a time.
- Rejection is possible from any stage. A rejected candidate can only be reopened at the stage they were rejected from.
- Interviews can be scheduled from Screening to Culture Fit, and must be in the future. Scheduling from Screening moves the candidate to Technical Interview. Scheduling again for the same round cancels the earlier booking.
- Every stage change is recorded in `stage_history`.
- Moving a candidate to `HIRED` creates a five-task onboarding checklist, once only.
- The same email cannot apply twice for the same job.

**Resume score:** a rule-based match, not an AI model. Up to 90 points for the share of the job's required skills, plus 1 point per year of experience (maximum 10). Jobs without required skills (those created by adding a candidate with a new title) get no score. Sample candidates keep the scores from the original mock data.

## API

Base URL: `http://localhost:4000/api`. Requests and responses are JSON.

Errors use this shape, with status `400` (invalid input), `404` (not found), `409` (not allowed in the current state) or `500`:

```json
{ "error": "Validation failed", "details": [{ "field": "email", "message": "Invalid email address" }] }
```

| Method | Path | Description |
| ------ | ---- | ----------- |
| GET    | `/health` | Checks the API and database |
| GET    | `/candidates` | List, search and filter candidates |
| POST   | `/candidates` | Add a candidate |
| GET    | `/candidates/:id` | Candidate with interviews and stage history |
| PATCH  | `/candidates/:id/stage` | Move to another stage |
| POST   | `/candidates/:id/interviews` | Schedule or reschedule an interview |
| GET    | `/onboarding` | New hires with progress |
| GET    | `/onboarding/:candidateId` | One hire's checklist |
| POST   | `/onboarding/:candidateId/tasks` | Create a task |
| PATCH  | `/tasks/:id` | Complete, reassign or edit a task |
| DELETE | `/tasks/:id` | Delete a task |

Sample tenant IDs: `tenant-acme` (has data), `tenant-vertex`, `tenant-techpulse`.

### GET /candidates

| Query | Required | Description |
| ----- | -------- | ----------- |
| `tenantId` | yes | Organisation |
| `search` | no | Matches name, job title or skill, case-insensitive |
| `department` | no | Exact department name |
| `stage` | no | One of the stage values |

```
GET /api/candidates?tenantId=tenant-acme&search=react&department=Engineering
```

Returns `200` and an array:

```json
[{
  "id": "1",
  "tenantId": "tenant-acme",
  "jobId": "1",
  "jobTitle": "Senior Full-Stack Engineer",
  "department": "Engineering",
  "name": "Michael Vance",
  "email": "michael.vance@example.com",
  "phone": "+1 (555) 987-6543",
  "stage": "APPLIED",
  "allowedMoves": ["SCREENING", "REJECTED"],
  "resumeScore": 92,
  "skills": ["TypeScript", "React", "Node.js", "PostgreSQL", "Docker"],
  "experienceYears": 7,
  "expectedSalary": 160000,
  "appliedDate": "2026-07-20",
  "interviewDate": null,
  "notes": "Strong open source contributions. Recommended by Alex Chen."
}]
```

### POST /candidates

`tenantId`, `name`, `email`, `jobTitle` and `department` are required. The job is created if it does not exist.

```json
{
  "tenantId": "tenant-acme",
  "name": "Priya Nair",
  "email": "priya@example.com",
  "jobTitle": "Senior Full-Stack Engineer",
  "department": "Engineering",
  "phone": "+91 98765 43210",
  "skills": ["React", "Node.js"],
  "experienceYears": 4,
  "expectedSalary": 90000,
  "notes": "Referral"
}
```

Returns `201` and the candidate. `409` if this email already applied for the job.

### GET /candidates/:id

Returns the candidate plus:

```json
{
  "interviews": [{ "id": "1", "round": "TECHNICAL_INTERVIEW", "scheduledAt": "2026-12-28T04:30:00.000Z", "panel": "Alex Chen", "status": "SCHEDULED" }],
  "stageHistory": [{ "from": null, "to": "APPLIED", "changedAt": "2026-12-23T06:00:00.000Z" }]
}
```

### PATCH /candidates/:id/stage

```json
{ "stage": "SCREENING" }
```

Returns `200` and the candidate, or `409` if the move is not allowed.

### POST /candidates/:id/interviews

`scheduledAt` is an ISO 8601 date-time with `Z` or an offset. `panel` is optional.

```json
{ "scheduledAt": "2030-01-15T10:00:00+05:30", "panel": "Alex Chen, Elena Rostova" }
```

Returns `201` with `{ "interview": {...}, "candidate": {...} }`.

### GET /onboarding?tenantId=tenant-acme

```json
[{ "id": "6", "name": "Amara Washington", "jobTitle": "HR Operations Lead",
   "progress": { "total": 5, "completed": 3, "percentage": 60 } }]
```

### GET /onboarding/:candidateId

Returns `409` if the candidate is not hired.

```json
{
  "candidate": { "id": "6", "name": "Amara Washington", "jobTitle": "HR Operations Lead" },
  "progress": { "total": 5, "completed": 3, "percentage": 60 },
  "tasks": [{ "id": "1", "candidateId": "6", "title": "Issue a corporate laptop", "category": "IT Hardware",
              "owner": "IT", "completed": true, "completedAt": "2026-12-23T06:00:00.000Z" }]
}
```

### POST /onboarding/:candidateId/tasks

All fields are required. `owner` is `IT`, `Security`, `People Ops`, `Manager` or `Employee`.

```json
{ "title": "Order ID card", "category": "Facilities", "owner": "People Ops" }
```

Returns `201` and the task.

### PATCH /tasks/:id

Send any of `title`, `category`, `owner`, `completed`.

```json
{ "completed": true }
```

Returns `200` and the task.

### DELETE /tasks/:id

Returns `204`.

## Limitations

- There is no authentication or role-based access. The role switcher and security badge in the header are display only, and anyone who can reach the API can use it.
- Scheduling an interview saves it but does not send a calendar invite or email.
- Notifications in the header are still sample data.
# Ats_Onboarding_Assignment
