// src/middleware/errorHandler.js
// Centralised error handler — always the last middleware registered.

export function errorHandler(err, req, res, next) {
  // Don't swallow errors if headers already sent
  if (res.headersSent) return next(err);

  const isDev = process.env.NODE_ENV === 'development';

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'field';
    return res.status(409).json({ error: `${field} already exists` });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({ error: 'Validation failed', details });
  }

  // JWT errors (shouldn't reach here if auth middleware catches them, but just in case)
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'Invalid token' });
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Token expired' });
  }

  // Generic server error
  const statusCode = err.statusCode ?? err.status ?? 500;
  console.error(`[${new Date().toISOString()}] ${err.name ?? 'Error'}: ${err.message}`);
  if (isDev) console.error(err.stack);

  res.status(statusCode).json({
    error: statusCode === 500 ? 'Internal server error' : err.message,
    ...(isDev && { stack: err.stack }),
  });
}

// Convenience: create typed HTTP errors
export function createError(message, statusCode = 500) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}
