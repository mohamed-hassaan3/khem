/**
 * What a Paymob transaction means, as pure functions — no I/O, no server-only
 * imports — so the rules that decide "paid" are unit-tested directly
 * (`scripts/paymob-outcome.test.ts`). Used by `settle.ts`.
 */

/** The shape these rules read (a subset of `PaymobTransaction`). */
export interface TransactionFlags {
  success: boolean;
  pending: boolean;
  is_refunded?: boolean;
  is_voided?: boolean;
  is_refund?: boolean;
  is_void?: boolean;
  has_parent_transaction?: boolean;
  error_occured?: boolean;
}

/** The one currency an order settles in. Display currencies never reach Paymob. */
export const SETTLEMENT_CURRENCY = "EGP";

export type TransactionOutcome = "paid" | "pending" | "failed" | "refunded" | "voided";

export function classifyTransaction(tx: TransactionFlags): TransactionOutcome {
  if (tx.is_refunded || tx.is_refund) return "refunded";
  if (tx.is_voided || tx.is_void) return "voided";
  if (tx.pending) return "pending";
  // A child transaction (refund/void/capture of a parent) never pays an order.
  if (tx.success && !tx.has_parent_transaction && !tx.error_occured) return "paid";
  return "failed";
}

/**
 * Our order id from the reference we gave Paymob: `<order uuid>.<attempt>`.
 * `null` for anything that is not one of ours.
 */
export function orderIdFromReference(reference: string | null | undefined): string | null {
  if (!reference) return null;
  const [id] = reference.split(".");
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id ?? "") ? id : null;
}

