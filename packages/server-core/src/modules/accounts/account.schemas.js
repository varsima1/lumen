/** Request fields shared by customer and staff sign-in. */
import { z } from 'zod';
import { MIN_PASSWORD_LENGTH } from './password.js';

export const emailField = z.email('invalid_email').max(254);
export const newPasswordField = z
  .string({ error: 'required' })
  .min(MIN_PASSWORD_LENGTH, 'password_too_short')
  .max(200, 'too_long');
