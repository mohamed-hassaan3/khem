/**
 * A row of `"EmailDeliveryIssue"` (supabase/sql/0105_email_delivery_issues.sql)
 * as the admin reads it. Parsed, never asserted: a row that does not parse is
 * dropped, so a schema drift hides a badge rather than breaking the page.
 */

import { z } from "zod";

export const deliveryIssueRowSchema = z.object({
  email: z.string(),
  kind: z.enum(["bounced", "suppressed", "complained", "failed"]),
  reason: z.string().nullable(),
  subject: z.string().nullable(),
  lastEventAt: z.string(),
});

export type DeliveryIssue = z.infer<typeof deliveryIssueRowSchema>;
