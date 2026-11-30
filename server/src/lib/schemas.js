// Request body rules, checked by the `validate` middleware before a route runs.
// They match the rules shown on the frontend forms.
import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid email, like name@example.com.');

// Accepts "98765 43210", "+91 9876543210" or "9876543210" and stores "9876543210".
const indianMobile = z
  .string()
  .transform((s) => s.replace(/\D/g, ''))
  .transform((d) => (d.length === 12 && d.startsWith('91') ? d.slice(2) : d))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number.'));

const password = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .max(72, 'Use at most 72 characters.') // bcrypt only uses the first 72 bytes
  .regex(/[a-z]/i, 'Include at least one letter.')
  .regex(/\d/, 'Include at least one number.');

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(80),
  email,
  phone: z.union([z.literal(''), indianMobile]).optional().transform((v) => v || undefined),
  password,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.'),
  remember: z.boolean().optional().default(true),
});

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variant: z.string().trim().max(60).optional().default('Standard'),
        qty: z.number().int().min(1).max(10),
      }),
    )
    .min(1, 'Your cart is empty.')
    .max(50),
  shipping: z.enum(['standard', 'express']),
  payment: z.enum(['upi', 'card', 'net', 'cod']),
  promoCode: z.string().trim().toUpperCase().max(20).optional(),
  contact: z.object({ email, phone: indianMobile }),
  address: z.object({
    name: z.string().trim().min(1, 'Enter the full name.').max(80),
    line1: z.string().trim().min(1, 'Enter the address.').max(200),
    city: z.string().trim().min(1, 'Enter the city.').max(80),
    state: z.string().trim().min(1, 'Choose a state.').max(80),
    pin: z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit PIN code.'),
  }),
});

export const assistantSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().trim().min(1).max(2000),
      }),
    )
    .min(1)
    .max(30)
    .refine((m) => m[m.length - 1].role === 'user', 'The last message must be from the shopper.'),
});
