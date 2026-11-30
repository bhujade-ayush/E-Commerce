import { Router } from 'express';
import { chat } from '../controllers/assistant.controller.js';
import { optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { assistantSchema } from '../lib/schemas.js';

const router = Router();

// Anyone can chat; if they're signed in, the assistant can also look up their orders.
router.post('/', optionalAuth, validate(assistantSchema), chat);

export default router;
