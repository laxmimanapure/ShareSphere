import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        message: err.message,
        ...(err.fields ? { fields: err.fields } : {}),
      },
    });
  }

  if (err instanceof ZodError) {
    const fields = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || 'body';
      if (!fields[key]) fields[key] = issue.message;
    }
    return res.status(400).json({
      error: {
        message: 'Validation failed. Please check the highlighted fields.',
        fields,
      },
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      error: {
        message: `A record with that ${field} already exists.`,
        fields: { [field]: `Already in use` },
      },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: {
        message: 'Invalid identifier format.',
      },
    });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({
    error: {
      message: 'Something went wrong on the server. Please try again.',
    },
  });
}
