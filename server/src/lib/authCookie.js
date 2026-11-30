import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export const COOKIE_NAME = 'sf_token';
const REMEMBER_DAYS = 30;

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

export function userIdFromToken(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, config.jwtSecret).sub;
  } catch {
    return null;
  }
}
