import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import activityRouter from './routes/activity.js';
import standupRouter from './routes/standup.js';
import historyRouter from './routes/history.js';
import { getIntegrationConfig } from './lib/config.js';

const app = express();
const PORT = process.env.PORT || 3001;

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin(origin, cb) {
      // Allow same-origin / curl (no origin) and any explicitly allowed origin.
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`Origin ${origin} not allowed by CORS`));
    },
  })
);
app.use(express.json());

// Lightweight health + integration status (used by the frontend on load).
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', integrations: getIntegrationConfig() });
});

app.use('/api/activity', activityRouter);
app.use('/api/standup', standupRouter);
app.use('/api/history', historyRouter);

// 404 fallback for unknown API routes.
app.use((req, res) => {
  res.status(404).json({ error: `Not found: ${req.method} ${req.path}` });
});

// Centralised error handler — keeps route handlers thin.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[error]', err);
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
});

app.listen(PORT, () => {
  const cfg = getIntegrationConfig();
  console.log(`Standup Bot backend listening on http://localhost:${PORT}`);
  console.log(
    `Integrations — github: ${cfg.github}, linear: ${cfg.linear}, jira: ${cfg.jira}`
  );
});

export default app;
