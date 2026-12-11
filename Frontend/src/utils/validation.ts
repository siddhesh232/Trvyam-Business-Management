import { z } from 'zod';
import { appConstants } from '../constants/appConstants';
import { strings } from '../constants/strings';
import { isValidDobText } from './dateOfBirth';
import { parseApiDate, toApiDate } from './dateUtils';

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

export const isRealDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && toApiDate(parseApiDate(value)) === value;

/** Form values are strings (what the user typed); they are converted to numbers only when building the request. */
export const expenseSchema = z.object({
  expenseDate: z.string().trim().refine(isRealDate, v.date),
  name: z.string().trim().min(1, v.required).max(200, v.nameMax),
  quantity: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,3})?$/, v.quantity)
    .refine(value => Number(value) > 0, v.quantity),
  unitPrice: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, v.money),
  inputGstAmount: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, v.money),
});
export type ExpenseFormValues = z.infer<typeof expenseSchema>;

/** Strings as typed; converted to numbers in `productForm.ts`. The server (FluentValidation) stays the authority. */
export const productSchema = z.object({
  name: z.string().trim().min(1, v.required).max(150, v.max150),
  sku: z.string().trim().min(1, v.required).max(50, v.sku),
  category: z.string().trim().max(80, v.max80),
  description: z.string().trim().max(1000, v.max1000),
  sellingPrice: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, v.money),
  purchasePrice: z.string().trim().regex(/^\d+(\.\d{1,2})?$/, v.money),
  gstRate: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, v.gstRate)
    .refine(value => Number(value) <= 100, v.gstRate),
  hsnCode: z.string().trim().refine(value => value === '' || /^[0-9]{4,8}$/.test(value), v.hsn),
  unit: z.string().trim().min(1, v.required).max(20, v.max20),
  stockQuantity: z.string().trim().refine(value => value === '' || /^\d+(\.\d{1,3})?$/.test(value), v.stock),
});
export type ProductFormValues = z.infer<typeof productSchema>;

const mobileDigits = (value: string) => value.replace(/\D/g, '');

/** Create needs username + password; edit does not (the Admin changes passwords through a separate screen). Server stays the authority. */
export const memberSchema = (mode: 'create' | 'edit') =>
  z
    .object({
      name: z.string().trim().min(1, v.required).max(120, v.nameMax120),
      username: z.string().trim(),
      mobile: z
        .string()
        .trim()
        .refine(value => mobileDigits(value).length >= 10 && mobileDigits(value).length <= 15, v.mobile),
      email: z.string().trim(),
      password: z.string(),
    })
    .superRefine((value, ctx) => {
      if (value.email && !z.string().email().safeParse(value.email).success) {
        ctx.addIssue({ code: 'custom', path: ['email'], message: v.email });
      }
      if (mode === 'create') {
        if (!/^[A-Za-z0-9._-]{3,60}$/.test(value.username)) {
          ctx.addIssue({ code: 'custom', path: ['username'], message: v.username });
        }
        const password = passwordSchema.safeParse(value.password);
        if (!password.success) {
          ctx.addIssue({ code: 'custom', path: ['password'], message: password.error.issues[0].message });
        }
      }
    });
export type MemberFormValues = z.infer<ReturnType<typeof memberSchema>>;

/** The Admin's own profile: name, mobile and email are required (the server needs an email here); the photo link is optional and must be https. */
export const profileSchema = z.object({
  name: z.string().trim().min(1, v.required).max(120, v.nameMax120),
  mobile: z
    .string()
    .trim()
    .refine(value => mobileDigits(value).length >= 10 && mobileDigits(value).length <= 15, v.mobile),
  email: z.string().trim().min(1, v.required).max(254, v.email).email(v.email),
  avatarUrl: z
    .string()
    .trim()
    .refine(value => value === '' || /^https:\/\/\S+$/i.test(value), v.httpsUrl),
});
export type ProfileFormValues = z.infer<typeof profileSchema>;

export const setMemberPasswordSchema = z
  .object({ newPassword: passwordSchema, confirmPassword: z.string().min(1, v.required) })
  .refine(values => values.newPassword === values.confirmPassword, { path: ['confirmPassword'], message: v.passwordMatch });
export type SetMemberPasswordFormValues = z.infer<typeof setMemberPasswordSchema>;

const GSTIN_FORMAT = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Shape-only checks; the server also validates the GSTIN check digit and uniqueness and stays the authority. */
export const businessSchema = z.object({
  name: z.string().trim().min(1, v.required).max(150, v.max150),
  category: z.string().trim().max(80, v.max80),
  description: z.string().trim().max(1000, v.max1000),
  gstNumber: z
    .string()
    .trim()
    .refine(value => value === '' || GSTIN_FORMAT.test(value.toUpperCase()), v.gstin),
  stateCode: z.string().trim().regex(/^([0-9]{2})?$/, v.stateCode),
  addressLine: z.string().trim().max(400, v.max400),
  phone: z.string().trim().max(20, v.phone),
  email: z.string().trim().max(200, v.max150).refine(value => value === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value), v.emailFormat),
});
export type BusinessFormValues = z.infer<typeof businessSchema>;

/**
 * Add (mobile + optional name; the server needs the name only for a brand-new mobile) and edit (name required, mobile fixed)
 * share one schema. GSTIN is shape-checked only; the server validates the check digit and stays the authority.
 */
export const customerSchema = (mode: 'add' | 'edit') =>
  z
    .object({
      mobile: z.string().trim(),
      name: z.string().trim().max(150, v.max150),
      address: z.string().trim().max(400, v.max400),
      gstin: z.string().trim().refine(value => value === '' || GSTIN_FORMAT.test(value.toUpperCase()), v.gstin),
      stateCode: z.string().trim().regex(/^([0-9]{2})?$/, v.stateCode),
      dateOfBirth: z.string().trim().refine(value => isValidDobText(value), v.dob),
    })
    .superRefine((value, ctx) => {
      if (mode === 'add' && (mobileDigits(value.mobile).length < 10 || mobileDigits(value.mobile).length > 15)) {
        ctx.addIssue({ code: 'custom', path: ['mobile'], message: v.mobile });
      }
      if (mode === 'edit' && value.name === '') {
        ctx.addIssue({ code: 'custom', path: ['name'], message: v.required });
      }
    });
export type CustomerFormValues = z.infer<ReturnType<typeof customerSchema>>;
