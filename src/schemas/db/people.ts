import { z } from "zod";

import type { PeopleCounts, Person } from "@/src/types/people";

import { parseList } from "./catalog";

/**
 * Rows from `people_directory` / `people_summary()` (0107), parsed at the
 * boundary like every other database read in this repository. A row that does
 * not parse is dropped by `parseList`, never cast.
 */

const count = z.coerce.number().default(0);

const personRowSchema = z.object({
  id: z.string(),
  clerkId: z.string().nullable().default(null),
  email: z.string().nullable().default(null),
  name: z.string().nullable().default(null),
  phone: z.string().nullable().default(null),
  hasAccount: z.boolean().default(false),
  orderCount: count,
  paidInCents: count,
  awaitingInCents: count,
  lastOrderAt: z.string().nullable().default(null),
  joinedAt: z.string().nullable().default(null),
  locale: z.string().default("en"),
  accountOptIn: z.boolean().default(false),
  accountOptInAt: z.string().nullable().default(null),
  newsletterStatus: z.string().nullable().default(null),
  newsletterSource: z.string().nullable().default(null),
  newsletterAt: z.string().nullable().default(null),
  onNewsletter: z.boolean().default(false),
  codesHeld: count,
  lastActivityAt: z.string().nullable().default(null),
  lastActivityKind: z
    .enum(["ORDER", "ACCOUNT", "NEWSLETTER", "CODE"])
    .nullable()
    .default(null)
    .catch(null),
});

const personPageRowSchema = personRowSchema.extend({ totalCount: count });

export function toPerson(row: unknown): Person | null {
  const parsed = personRowSchema.safeParse(row);
  return parsed.success ? parsed.data : null;
}

export function toPersonWithTotal(row: unknown): { person: Person; total: number } | null {
  const parsed = personPageRowSchema.safeParse(row);
  if (!parsed.success) return null;
  const { totalCount, ...person } = parsed.data;
  return { person, total: totalCount };
}

const countsSchema = z.object({
  everyone: count,
  customers: count,
  registered: count,
  guest: count,
  newsletter: count,
  newsletter_only: count,
  codes: count,
  no_order: count,
});

export function toPeopleCounts(row: unknown): PeopleCounts | null {
  const parsed = countsSchema.safeParse(row);
  return parsed.success ? parsed.data : null;
}

const personCodeRowSchema = z.object({
  id: z.string(),
  issuedAt: z.string(),
  expiresAt: z.string().nullable().default(null),
  usedAt: z.string().nullable().default(null),
  discounts: z.object({ code: z.string() }).nullable().default(null),
  Order: z.object({ orderNumber: z.string() }).nullable().default(null),
});

export function toPersonCode(row: unknown) {
  const parsed = personCodeRowSchema.safeParse(row);
  if (!parsed.success || !parsed.data.discounts) return null;
  const { discounts, Order, ...rest } = parsed.data;
  return { ...rest, code: discounts.code, usedOrderNumber: Order?.orderNumber ?? null };
}

export { parseList };
