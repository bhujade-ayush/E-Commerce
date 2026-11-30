import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export const COOKIE_NAME = 'sf_token';
const REMEMBER_DAYS = 30;

/**
 * Signs the user in by putting a token in an httpOnly cookie.
 * httpOnly: JavaScript in the page can't read it, so an XSS bug can't steal it.
 * sameSite=lax: the browser won't send it on cross-site form posts (CSRF protection).
 * secure (production): only sent over HTTPS.
 * remember=false: a "session cookie" that disappears when the browser closes.
 */
export function setAuthCookie(res, userId, remember = true) {
  const token = jwt.sign({ sub: userId.toString() }, config.jwtSecret, { expiresIn: `${REMEMBER_DAYS}d` });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    path: '/',
    ...(remember && { maxAge: REMEMBER_DAYS * 24 * 60 * 60 * 1000 }),
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: 'lax', secure: config.isProduction, path: '/' });
}

/** Returns the user id from a valid token, or null if it's missing, expired or tampered with. */
export function userIdFromToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, config.jwtSecret).sub;
  } catch {
    return null;
  }
}
