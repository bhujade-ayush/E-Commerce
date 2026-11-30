import { User } from '../models/User.js';
import { COOKIE_NAME, userIdFromToken } from '../lib/authCookie.js';
import { HttpError } from '../lib/httpError.js';

async function userFromRequest(req) {
  const id = userIdFromToken(req.cookies?.[COOKIE_NAME]);
  return id ? User.findById(id) : null;
}

export async function requireAuth(req, res, next) {
  const user = await userFromRequest(req);
  if (!user) throw new HttpError(401, 'Please sign in to continue.');
  req.user = user;
  next();
}

export async function optionalAuth(req, res, next) {
  req.user = await userFromRequest(req);
  next();
}
