import { Router } from 'express';
import { createOrder, listOrders, getOrder } from '../controllers/order.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema } from '../lib/schemas.js';

const router = Router();

router.use(requireAuth); // every order route needs a signed-in shopper

router.post('/', validate(createOrderSchema), createOrder);
router.get('/', listOrders);
router.get('/:id', getOrder);

export default router;
