import rateLimit from 'express-rate-limit';

const options = (limit, windowMinutes, message) => ({
  windowMs: windowMinutes * 60 * 1000,
  limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: message },
});

/** Slows down password guessing: 20 sign-in / sign-up attempts per 15 minutes per IP. */
export const authLimiter = rateLimit(options(20, 15, 'Too many attempts. Please wait a few minutes and try again.'));

/** Keeps AI costs in check: 30 assistant messages per 10 minutes per IP. */
export const assistantLimiter = rateLimit(options(30, 10, 'You’re sending messages too quickly. Please wait a moment.'));
