// api/index.js — Vercel Serverless Entry Point
// This file is the ONLY entry point that Vercel invokes.
// It exports the Express app as default — no app.listen() in production.
// Mongoose connection is established here and reused across warm invocations.

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import { env } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';

// Routes
import healthRouter from '../src/routes/health.js';
import authRouter from '../src/routes/auth.js';
import gatewayRouter from '../src/routes/gateway.js';
import approvalsRouter from '../src/routes/approvals.js';
import auditRouter from '../src/routes/audit.js';
import adminRouter from '../src/routes/admin.js';

// Middleware
import { globalLimiter } from '../src/middleware/rateLimiter.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

// ── Establish DB connection (singleton, reused on warm lambdas) ──────────────
connectDB().catch((err) => {
  console.error('Startup DB connection failed:', err.message);
});

// ── App setup ────────────────────────────────────────────────────────────────
const app = express();

// Security headers
app.use(helmet());

// CORS — only allow requests from the configured frontend URL
app.use(
  cors({
    origin: env.FRONTEND_URL,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// Body parsing — strict 100kb limit to prevent payload attacks
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

// Global rate limiter
app.use(globalLimiter);

// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/health',    healthRouter);
app.use('/api/auth',      authRouter);
app.use('/api/gateway',   gatewayRouter);
app.use('/api/approvals', approvalsRouter);
app.use('/api/audit',     auditRouter);
app.use('/api/admin',     adminRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// Global error handler (must be last)
app.use(errorHandler);

// ── Local development server ─────────────────────────────────────────────────
if (env.NODE_ENV !== 'production') {
  const PORT = parseInt(env.PORT, 10) || 5000;
  app.listen(PORT, () => {
    console.log(`\n🛡️  AgentShield Backend running at http://localhost:${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/api/health`);
    console.log(`   Environment: ${env.NODE_ENV}\n`);
  });
}

// ── Vercel requires a default export ────────────────────────────────────────
export default app;
