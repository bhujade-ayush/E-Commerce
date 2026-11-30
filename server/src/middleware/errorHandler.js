import { HttpError } from '../lib/httpError.js';

export function apiNotFound(req, res) {
  res.status(404).json({ error: `No API route for ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...err.details });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body isn’t valid JSON.' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The request is too large.' });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: 'That already exists.' });
  }
  if (err?.name === 'CastError') {
    return res.status(404).json({ error: 'Not found.' });
  }

  console.error(`✗ ${req.method} ${req.originalUrl}`, err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
}
