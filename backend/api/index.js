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

// Trust Vercel's reverse proxy so express-rate-limit and req.ip work accurately
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// CORS — allow configured FRONTEND_URL(s), Vercel deployment URL, and same-origin requests
const allowedOrigins = new Set(
  env.FRONTEND_URL.split(',').map((u) => u.trim()).filter(Boolean)
);
if (process.env.VERCEL_URL) {
  allowedOrigins.add(`https://${process.env.VERCEL_URL}`);
}

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / server-to-server requests (no Origin header) or allowlisted origins
      if (!origin || allowedOrigins.has(origin) || allowedOrigins.has('*')) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy: origin '${origin}' is not allowed`));
    },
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

// Ensure MongoDB connection is ready on cold starts before handling API routes
app.use(async (req, res, next) => {
  if (req.path === '/api/health') return next();
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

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
