import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { HttpError } from '../lib/httpError.js';
import { setAuthCookie, clearAuthCookie } from '../lib/authCookie.js';

const SALT_ROUNDS = 12; 

const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', SALT_ROUNDS);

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

export async function login(req, res) {
  const { email, password, remember } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !ok) throw new HttpError(401, 'Incorrect email or password.');

  setAuthCookie(res, user._id, remember);
  res.json({ user });
}

export function me(req, res) {
  res.json({ user: req.user ?? null });
}

export function logout(req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}
