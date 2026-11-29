import { z } from 'zod';
import { appConstants } from '../constants/appConstants';
import { strings } from '../constants/strings';

const v = strings.validation;

/** Mirrors the server policy: >= 10 characters, at least one letter and one digit. The server remains the authority. */
export const passwordSchema = z
  .string()
  .min(appConstants.passwordMinLength, v.passwordMin)
  .regex(/[A-Za-z]/, v.passwordLetter)
  .regex(/[0-9]/, v.passwordDigit);

export const loginSchema = z.object({
  username: z.string().trim().min(1, v.required),
  password: z.string().min(1, v.required),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(1, v.required),
});
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    identifier: z.string().trim().min(1, v.required),
    temporaryPassword: z.string().trim().min(1, v.required),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, v.required),
  })
  .refine(values => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: v.passwordMatch,
  });
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, v.required),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, v.required),
  })
  .refine(values => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: v.passwordMatch,
  })
  .refine(values => values.newPassword !== values.currentPassword, {
    path: ['newPassword'],
    message: v.passwordDifferent,
  });
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
