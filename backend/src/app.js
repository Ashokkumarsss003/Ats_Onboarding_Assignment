import cors from 'cors';
import express from 'express';
import { pool } from './db/pool.js';
import { HttpError } from './http.js';
import { candidatesRouter } from './routes/candidates.js';
import { onboardingRouter, tasksRouter } from './routes/onboarding.js';

export const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});
app.use('/api/candidates', candidatesRouter);
app.use('/api/onboarding', onboardingRouter);
app.use('/api/tasks', tasksRouter);

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

app.use((err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});
