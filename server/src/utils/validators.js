import { z } from 'zod';

export const emailSchema = z.string().email();
export const nameSchema = z.string().min(20).max(60);
export const addressSchema = z.string().max(400);
export const passwordSchema = z.string()
  .min(8).max(16)
  .regex(/[A-Z]/, 'Must include at least one uppercase letter')
  .regex(/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/, 'Must include at least one special character');

export const ratingSchema = z.number().int().min(1).max(5);
