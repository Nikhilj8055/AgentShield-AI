// src/config/db.js
// Singleton Mongoose connection — safe for Vercel serverless.
// Warm Lambda invocations reuse the existing TCP connection to Atlas.

import mongoose from 'mongoose';
import { env } from './env.js';

let connectionPromise = null;

export async function connectDB() {
  // Already connected or connecting — reuse
  if (mongoose.connection.readyState >= 1) return;
  if (connectionPromise) return connectionPromise;

  connectionPromise = mongoose
    .connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    })
    .then(() => {
      console.log('✅ MongoDB connected');
    })
    .catch((err) => {
      console.error('❌ MongoDB connection failed:', err.message);
      connectionPromise = null; // allow retry on next invocation
      throw err;
    });

  return connectionPromise;
}

export function getDBStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] ?? 'unknown';
}
