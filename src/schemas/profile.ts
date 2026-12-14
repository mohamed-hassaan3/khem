/**
 * The customer's phone number, as Account → Profile accepts it.
 * (prompts/admin-newest-search-phone-auth-loading.md)
 *
 * The house uses it for one thing — arranging a delivery — so the rule is
 * what a courier needs to dial, not a national numbering plan: an optional
 * leading `+`, then digits with the separators people actually type (spaces,
 * hyphens, dots, brackets), and between 7 and 15 digits (E.164's maximum).
 * The 40-character ceiling is the column's own check (`0024_customers.sql`).
 *
 * An empty value is allowed and means "remove my number".
 */

import { z } from "zod";

export const PHONE_MAX_LENGTH = 40;

const PHONE_SHAPE = /^\+?[\d\s().-]+$/;

/** Whitespace collapsed to single spaces, ends trimmed. */
export function normalisePhone(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** True for a number this form would accept (empty is not one). */
export function isValidPhone(value: string): boolean {
  const phone = normalisePhone(value);
  if (phone.length === 0 || phone.length > PHONE_MAX_LENGTH) return false;
  if (!PHONE_SHAPE.test(phone)) return false;
  const digits = phone.replace(/\D/g, "").length;
  return digits >= 7 && digits <= 15;
}

export const profilePhoneSchema = z.object({
  phone: z
    .string()
    .max(PHONE_MAX_LENGTH * 2)
    .transform(normalisePhone)
    .refine((phone) => phone.length === 0 || isValidPhone(phone), "invalid"),
});

export type ProfilePhoneInput = z.input<typeof profilePhoneSchema>;
