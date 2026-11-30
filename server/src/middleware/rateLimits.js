import rateLimit from 'express-rate-limit';

const options = (limit, windowMinutes, message) => ({
  windowMs: windowMinutes * 60 * 1000,
  limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: message },
});

export const authLimiter = rateLimit(options(20, 15, 'Too many attempts. Please wait a few minutes and try again.'));

export const assistantLimiter = rateLimit(options(30, 10, 'You\'re sending messages too quickly. Please wait a moment.'));
