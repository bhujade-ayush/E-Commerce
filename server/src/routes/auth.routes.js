import { Router } from 'express';
import { signup, login, me, logout } from '../controllers/auth.controller.js';
import { optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { signupSchema, loginSchema } from '../lib/schemas.js';

const router = Router();

router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);
router.get('/me', optionalAuth, me); // 200 with user: null when signed out (no red 401 in the console)
router.post('/logout', logout);

export default router;
