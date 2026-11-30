import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { HttpError } from '../lib/httpError.js';
import { setAuthCookie, clearAuthCookie } from '../lib/authCookie.js';

const SALT_ROUNDS = 12; // higher = slower to crack, but slower to sign in; 12 is a common choice

// Used when the email doesn't exist, so a wrong email takes as long as a wrong
// password. Otherwise attackers could tell which emails have accounts by timing.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', SALT_ROUNDS);

/** POST /api/auth/signup  { name, email, phone?, password } */
export async function signup(req, res) {
  const { name, email, phone, password } = req.body;

  if (await User.exists({ email })) {
    throw new HttpError(409, 'An account with this email already exists.', {
      fields: { email: 'This email is already registered. Try signing in instead.' },
    });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, phone, passwordHash });

  setAuthCookie(res, user._id, true);
  res.status(201).json({ user });
}

/** POST /api/auth/login  { email, password, remember? } */
export async function login(req, res) {
  const { email, password, remember } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  // Same message for "no such email" and "wrong password", so the reply
  // doesn't reveal which emails are registered.
  if (!user || !ok) throw new HttpError(401, 'Incorrect email or password.');

  setAuthCookie(res, user._id, remember);
  res.json({ user });
}

/** GET /api/auth/me → { user } or { user: null }. Used when the site loads. */
export function me(req, res) {
  res.json({ user: req.user ?? null });
}

/** POST /api/auth/logout */
export function logout(req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}
