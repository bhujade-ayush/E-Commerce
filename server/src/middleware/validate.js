import { HttpError } from '../lib/httpError.js';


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
