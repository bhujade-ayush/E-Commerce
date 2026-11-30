import { HttpError } from '../lib/httpError.js';

/**
 * Checks req.body against a zod schema before the route runs.
 * On failure, replies 400 with one message per field, e.g.
 *   { error: 'Please check the highlighted fields.', fields: { email: 'Enter a valid email.' } }
 * On success, replaces req.body with the cleaned data (trimmed, lower-cased, defaults filled in).
 */
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const fields = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || 'form';
      fields[key] ??= issue.message;
    }
    return next(new HttpError(400, 'Please check the highlighted fields.', { fields }));
  }
  req.body = result.data;
  next();
};
