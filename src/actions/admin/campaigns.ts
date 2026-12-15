"use server";

/**
 * Campaign writes.
 *
 * ## The rule this file exists to enforce
 *
 * A campaign is the one record here whose consequences cannot be undone. So:
 * nothing in this file sends to a customer. Create, edit, delete, and a
 * **rehearsal to the administrator's own address** — that is the whole surface
 * in Stage 1, and dispatch arrives as its own file with its own review.
 *
 * ## The voucher is checked twice, and neither check is here
 *
 * `campaigns."discountCode"` is a foreign key into `discounts`, so a code that
 * does not exist is refused by the database rather than by a validation somebody
 * has to remember to write. Whether the code is *usable* is
 * `resolve_discount()`'s question, asked at checkout by the customer holding it.
 * What this file adds is a courtesy: a campaign naming an inactive code is
 * refused at save, because a letter promising a code the checkout will refuse is
 * worse than no letter.
 *
 * ## Trust model
 *
 * `requireAdmin()` first, as in every sibling. The form may name content; it may
 * never name a status, a sent time, or an audience — those are dispatch's own
 * record of what it did, and a form that could set them could claim a campaign
 * had been sent when it had not.
 *
 * ## Logging
 *
 * A campaign id and the actor. Never a subject, never an address.
 */

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { requireAdmin } from "@/src/lib/admin/auth";
import { listPeople } from "@/src/services/admin/people";
import { dispatchCampaign } from "@/src/services/admin/campaign-dispatch";
import { sendCampaignTest } from "@/src/lib/email/send-campaign-mail";
import { getSupabaseAdmin } from "@/src/lib/supabase";
import type { AdminActionResult } from "@/src/schemas/admin";
import {
  campaignAudienceSchema,
  campaignExclusionSchema,
  campaignIdSchema,
  campaignRecipientsSchema,
  createCampaignSchema,
  scheduleCampaignSchema,
  updateCampaignSchema,
} from "@/src/schemas/campaigns";
import {
  CAMPAIGN_COLUMNS,
  campaignStatusSchema,
  toCampaign,
} from "@/src/schemas/db/campaigns";
import { audienceBreakdown } from "@/src/services/admin/campaigns";
import { isEditable } from "@/src/types/campaign";

import { UNCONFIGURED, fieldErrorsFrom, type PostgresErrorLike } from "./shared";

const CAMPAIGNS_PATH = "/admin/campaigns";

/** A foreign-key complaint about the code, said in words an editor can act on. */
function failure(error: PostgresErrorLike): AdminActionResult {
  if (error.code === "23503" && error.message.includes("discountCode")) {
    return {
      ok: false,
      message: "That discount code does not exist.",
      fieldErrors: { discountCode: "No such code." },
    };
  }

  return { ok: false, message: "That campaign could not be saved." };
}

/**
 * Refuse a code the checkout would refuse.
 *
 * Read, not resolved: `resolve_discount()` needs a bag, and there is none here.
 * What can be answered without one is whether the campaign is switched on and in
 * date, which is the case that actually happens — a code typed from last
 * season's campaign.
 */
async function unusableCodeReason(
  supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  code: string | null,
): Promise<string | null> {
  if (!code) return null;

  const { data, error } = await supabase
    .from("discounts")
    .select("isActive, startsAt, endsAt")
    .eq("code", code)
    .maybeSingle();

  // A read failure is not a verdict. The foreign key still guarantees the code
  // exists, and refusing a save over a transient error would be worse.
  if (error || !data) return null;

  if (data.isActive === false) return "That code is switched off.";

  const now = Date.now();
  if (data.endsAt && Date.parse(String(data.endsAt)) <= now) {
    return "That code has expired.";
  }
  if (data.startsAt && Date.parse(String(data.startsAt)) > now) {
    return "That code has not started yet.";
  }

  return null;
}

export async function createCampaign(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = createCampaignSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const unusable = await unusableCodeReason(supabase, parsed.data.discountCode);
  if (unusable) {
    return { ok: false, message: unusable, fieldErrors: { discountCode: unusable } };
  }

  const { data, error } = await supabase
    .from("campaigns")
    // The status is not in `parsed.data` and cannot be: a new campaign is a
    // draft, and the column's default says so.
    // A new campaign starts addressed to everyone who has bought or signed up —
    // the usual audience for a launch, an offer or a new boutique (Stage 7).
    // The Desk narrows it on the campaign's page before sending.
    .insert({ ...parsed.data, toSubscribers: true, toCustomers: true, createdBy: actor.id })
    .select("id")
    .maybeSingle();

  if (error) {
    console.error(`[admin] createCampaign rejected (${actor.email}): ${error.message}`);
    return failure(error as PostgresErrorLike);
  }

  if (!data) return { ok: false, message: "The campaign could not be created." };

  console.info(`[admin] campaign ${String(data.id)} created by ${actor.email}`);
  revalidatePath(CAMPAIGNS_PATH);

  return { ok: true, slug: String(data.id), message: "Campaign saved." };
}

export async function updateCampaign(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = updateCampaignSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Some fields need attention.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const unusable = await unusableCodeReason(supabase, parsed.data.discountCode);
  if (unusable) {
    return { ok: false, message: unusable, fieldErrors: { discountCode: unusable } };
  }

  const { id, ...fields } = parsed.data;

  const { data, error } = await supabase
    .from("campaigns")
    .update({ ...fields, updatedAt: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    /*
     * The database refuses to edit a campaign that has begun sending — see the
     * `campaign_edit_guard` trigger. Its message is written for a person and is
     * passed straight through.
     */
    console.error(`[admin] updateCampaign rejected (${actor.email}): ${error.message}`);

    if (error.message.includes("cannot be edited")) {
      return { ok: false, message: "That campaign has been sent and can no longer be edited." };
    }

    return failure(error as PostgresErrorLike);
  }

  if (!data) return { ok: false, message: "That campaign no longer exists." };

  console.info(`[admin] campaign ${id} updated by ${actor.email}`);
  revalidatePath(CAMPAIGNS_PATH);
  revalidatePath(`${CAMPAIGNS_PATH}/${id}`);

  return { ok: true, slug: id, message: "Campaign saved." };
}

/**
 * Delete a campaign that never went out.
 *
 * A sent one is history and stays: `campaign_sends` records who it reached, and
 * deleting the campaign would cascade those rows away and leave the house unable
 * to answer what it sent to whom.
 */
export async function deleteCampaign(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = campaignIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Unknown campaign." };

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { data: existing } = await supabase
    .from("campaigns")
    .select("status")
    .eq("id", parsed.data.id)
    .maybeSingle();

  // Parsed rather than cast: an unrecognised status must not be treated as
  // editable just because TypeScript was told to look away.
  const status = campaignStatusSchema.safeParse(existing?.status);

  if (status.success && !isEditable(status.data)) {
    return {
      ok: false,
      message: "A campaign that has been sent is a record and cannot be deleted.",
    };
  }

  const { error } = await supabase
    .from("campaigns")
    .delete()
    .eq("id", parsed.data.id);

  if (error) {
    console.error(`[admin] deleteCampaign rejected (${actor.email}): ${error.message}`);
    return { ok: false, message: "That campaign could not be deleted." };
  }

  console.info(`[admin] campaign ${parsed.data.id} deleted by ${actor.email}`);
  revalidatePath(CAMPAIGNS_PATH);

  return { ok: true, slug: parsed.data.id, message: "Campaign deleted." };
}

/**
 * Send the letter to the administrator, and to nobody else.
 *
 * The address is the one `requireAdmin()` verified — never a field on the form.
 * That is the whole of the safety here: there is no parameter this action could
 * be given that would make it write to a customer.
 */
export async function sendCampaignTestEmail(
  input: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = campaignIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Unknown campaign." };

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { data, error } = await supabase
    .from("campaigns")
    .select(CAMPAIGN_COLUMNS)
    .eq("id", parsed.data.id)
    .maybeSingle();

  const campaign = error ? null : toCampaign(data);
  if (!campaign) return { ok: false, message: "That campaign no longer exists." };

  /*
   * The administrator's own unsubscribe token when they are on the list, so the
   * rehearsal's link is a working one. Otherwise a placeholder, which lands on
   * the "that link is not valid" page — the letter is still composed by exactly
   * the code that will compose the real ones.
   */
  const { data: subscriber } = await supabase
    .from("NewsletterSubscriber")
    .select("unsubscribeToken")
    .eq("email", actor.email.toLowerCase())
    .maybeSingle();

  const token =
    typeof subscriber?.unsubscribeToken === "string"
      ? subscriber.unsubscribeToken
      : "test-token-not-a-subscriber";

  const sent = await sendCampaignTest(campaign, actor.email, token);

  if (!sent) {
    return { ok: false, message: "The test could not be sent. Check the mail settings." };
  }

  console.info(`[admin] campaign ${campaign.id} test sent by ${actor.email}`);

  return { ok: true, slug: campaign.id, message: "Test sent to your own address." };
}

/**
 * Put a campaign in the queue for a moment in the future.
 *
 * The desk's reading arrives as Cairo wall-clock time and
 * `scheduleCampaignSchema` converts it to the UTC instant stored here — on the
 * server, with `src/lib/shop-time.ts`, so the device's own zone never matters
 * (prompts/cairo-time-zone.md).
 *
 * The moment is honoured as closely as whatever triggers
 * `src/app/api/cron/send-campaigns/route.ts` allows — a cadence the deployment
 * sets, not this action. What this action owes the desk is that the instant
 * stored is the instant they chose, and that a campaign which would reach
 * nobody never gets queued at all.
 *
 * ## The audience is checked here, exactly as it is for "send now"
 *
 * Without this, the two doors into dispatch disagreed: `sendCampaignNow()`
 * refused an empty audience, and scheduling waved it through to a cron run that
 * claimed nothing, marked the campaign SENDING and then SENT — a campaign
 * recorded as delivered that reached no one, discovered days later. The count
 * comes from `campaign_audience()`, the same function the screen displays and
 * the claim inserts from, so the three can never describe different audiences.
 */
export async function scheduleCampaign(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = scheduleCampaignSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      // The schedule field shows only this line, so say which rule refused it.
      message: parsed.error.issues[0]?.message ?? "That schedule could not be set.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const audience = await audienceBreakdown(parsed.data.id);
  if (audience.total === 0) {
    return {
      ok: false,
      message:
        "That campaign would reach nobody. Choose an audience, or add an address to send to.",
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  /*
   * Only from DRAFT. A campaign already sending cannot be rescheduled — the
   * letters are going out — and one already sent is history.
   */
  const { data, error } = await supabase
    .from("campaigns")
    .update({
      status: "SCHEDULED",
      scheduledAt: parsed.data.scheduledAt,
      updatedAt: new Date().toISOString(),
    })
    .eq("id", parsed.data.id)
    .in("status", ["DRAFT", "SCHEDULED"])
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error(`[admin] scheduleCampaign rejected (${actor.email})`);
    return { ok: false, message: "Only a draft can be scheduled." };
  }

  console.info(`[admin] campaign ${parsed.data.id} scheduled by ${actor.email}`);
  revalidatePath(CAMPAIGNS_PATH);
  revalidatePath(`${CAMPAIGNS_PATH}/${parsed.data.id}`);

  return { ok: true, slug: parsed.data.id, message: "Campaign scheduled." };
}

/**
 * Withdraw a schedule before it runs.
 *
 * Back to DRAFT rather than to CANCELLED: nothing has gone out, so this is an
 * edit, not an ending. CANCELLED is reserved for a campaign deliberately
 * abandoned, which the desk does by deleting a draft.
 */
export async function unscheduleCampaign(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = campaignIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Unknown campaign." };

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { data, error } = await supabase
    .from("campaigns")
    .update({
      status: "DRAFT",
      scheduledAt: null,
      updatedAt: new Date().toISOString(),
    })
    .eq("id", parsed.data.id)
    .eq("status", "SCHEDULED")
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, message: "That campaign is no longer scheduled." };
  }

  console.info(`[admin] campaign ${parsed.data.id} unscheduled by ${actor.email}`);
  revalidatePath(CAMPAIGNS_PATH);
  revalidatePath(`${CAMPAIGNS_PATH}/${parsed.data.id}`);

  return { ok: true, slug: parsed.data.id, message: "Schedule withdrawn." };
}

/**
 * Choose which stored audiences a campaign speaks to.
 *
 * Two booleans and an optional People group (0108), and none of them is who:
 * **membership is not decided here.** The group only narrows the two lists.
 * The Customers audience is every `customer_directory` row with an address, and
 * the suppression list is subtracted from every source — both in
 * `campaign_audience()`, where no form can reach them. What this action chooses
 * is which of those already-filtered sets to draw from.
 *
 * Consent for that audience is the soft opt-in one 0055 settled on: somebody who
 * has bought from the house may be written to about the house, and the
 * unsubscribe link on every letter is what carries a refusal.
 * `"marketingOptIn"` is still recorded and still shown on the customers screens;
 * it is no longer a condition of sending.
 *
 * Editable campaigns only. A campaign that is sending or sent has already
 * claimed its audience, and changing the selection afterwards would describe an
 * audience that is not the one that received it.
 */
export async function setCampaignAudience(
  input: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = campaignAudienceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "That audience could not be saved.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { data, error } = await supabase
    .from("campaigns")
    .update({
      toSubscribers: parsed.data.toSubscribers,
      toCustomers: parsed.data.toCustomers,
      audienceGroup: parsed.data.audienceGroup,
      updatedAt: new Date().toISOString(),
    })
    .eq("id", parsed.data.id)
    .in("status", ["DRAFT", "SCHEDULED"])
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error(`[admin] setCampaignAudience rejected (${actor.email})`);
    return {
      ok: false,
      message: "Only a campaign that has not been sent can change its audience.",
    };
  }

  console.info(
    `[admin] campaign ${parsed.data.id} audience set by ${actor.email}`,
  );
  revalidatePath(`${CAMPAIGNS_PATH}/${parsed.data.id}`);

  return { ok: true, slug: parsed.data.id, message: "Audience saved." };
}

/**
 * Replace the hand-typed addresses for a campaign.
 *
 * Delete-then-insert inside one request rather than a diff: the list is at most
 * a couple of hundred rows, it belongs to one campaign, and a diff would be
 * three code paths where this is one. The delete is scoped to the campaign id,
 * which is checked to be editable first.
 *
 * ## Logging
 *
 * A count. **Never the addresses** — they are exactly the kind of value this
 * file's header forbids putting in a log.
 */
export async function setCampaignRecipients(
  input: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = campaignRecipientsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Those addresses could not be saved.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { data: campaign, error: readError } = await supabase
    .from("campaigns")
    .select("status")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (readError || !campaign) {
    return { ok: false, message: "That campaign no longer exists." };
  }

  const status = campaignStatusSchema.safeParse(campaign.status);
  if (!status.success || !isEditable(status.data)) {
    return {
      ok: false,
      message: "A campaign that has been sent is a record and cannot be changed.",
    };
  }

  const { error: clearError } = await supabase
    .from("campaign_recipients")
    .delete()
    .eq("campaignId", parsed.data.id);

  if (clearError) {
    console.error(
      `[admin] setCampaignRecipients clear failed (${actor.email}): ${clearError.message}`,
    );
    return { ok: false, message: "Those addresses could not be saved." };
  }

  if (parsed.data.emails.length > 0) {
    const { error: insertError } = await supabase
      .from("campaign_recipients")
      .insert(
        parsed.data.emails.map((email) => ({
          campaignId: parsed.data.id,
          email,
        })),
      );

    if (insertError) {
      console.error(
        `[admin] setCampaignRecipients insert failed (${actor.email}): ${insertError.message}`,
      );
      return { ok: false, message: "Those addresses could not be saved." };
    }
  }

  console.info(
    `[admin] campaign ${parsed.data.id}: ${parsed.data.emails.length} named recipient(s) set by ${actor.email}`,
  );
  revalidatePath(`${CAMPAIGNS_PATH}/${parsed.data.id}`);

  return {
    ok: true,
    slug: parsed.data.id,
    message:
      parsed.data.emails.length === 0
        ? "Named addresses cleared."
        : `${parsed.data.emails.length} named address${
            parsed.data.emails.length === 1 ? "" : "es"
          } saved.`,
  };
}

/**
 * Send it now.
 *
 * **The irreversible one.** Everything protecting it is in
 * `dispatchCampaign()` and the SQL beneath: the audience is claimed under a row
 * lock before a single letter is composed, so a second press — or a cron run
 * arriving mid-send — claims nothing and sends nothing.
 *
 * The action reports what actually left rather than what was asked for, because
 * a run is bounded and a large list finishes across several.
 */
export async function sendCampaignNow(input: unknown): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = campaignIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Unknown campaign." };

  /*
   * An empty audience is refused here rather than discovered by the dispatch.
   * `begin_campaign_dispatch()` would claim nothing, mark the campaign SENDING
   * and then SENT — a campaign that reached nobody, recorded as delivered. The
   * count comes from the same function the confirmation showed.
   */
  const audience = await audienceBreakdown(parsed.data.id);
  if (audience.total === 0) {
    return {
      ok: false,
      message:
        "That campaign would reach nobody. Choose an audience, or add an address to send to.",
    };
  }

  const result = await dispatchCampaign(parsed.data.id);

  if (result.reason) {
    return { ok: false, message: result.reason };
  }

  console.info(
    `[admin] campaign ${parsed.data.id} sent by ${actor.email} — ${result.sent} letter(s)`,
  );

  revalidatePath(CAMPAIGNS_PATH);
  revalidatePath(`${CAMPAIGNS_PATH}/${parsed.data.id}`);

  const tail = result.finished
    ? ""
    : " The rest follow on the next run.";
  const failed = result.failed > 0 ? ` ${result.failed} refused.` : "";

  return {
    ok: true,
    slug: parsed.data.id,
    message: `${result.sent} letter${result.sent === 1 ? "" : "s"} sent.${failed}${tail}`,
  };
}

/**
 * Leave addresses out of a campaign before it is sent, or bring them back.
 *
 * Writes `campaign_exclusions` (0081), which `campaign_audience()` subtracts —
 * so the count on this screen, the preview list and the letters the send
 * claims all change together. Refused for a campaign that is no longer a draft
 * or scheduled, here and again by the table's trigger.
 */
export async function setCampaignExclusion(
  input: unknown,
): Promise<AdminActionResult> {
  const actor = await requireAdmin();

  const parsed = campaignExclusionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "That change could not be saved.",
      fieldErrors: fieldErrorsFrom(parsed.error),
    };
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return UNCONFIGURED;

  const { data: campaign, error: readError } = await supabase
    .from("campaigns")
    .select("status")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (readError || !campaign) {
    return { ok: false, message: "That campaign no longer exists." };
  }

  const status = campaignStatusSchema.safeParse(campaign.status);
  if (!status.success || !isEditable(status.data)) {
    return {
      ok: false,
      message: "A campaign that has been sent is a record and cannot be changed.",
    };
  }

  const emails = [...new Set(parsed.data.emails)];
  const { error } = parsed.data.excluded
    ? await supabase.from("campaign_exclusions").upsert(
        emails.map((email) => ({ campaignId: parsed.data.id, email })),
        { onConflict: "campaignId,email", ignoreDuplicates: true },
      )
    : await supabase
        .from("campaign_exclusions")
        .delete()
        .eq("campaignId", parsed.data.id)
        .in("email", emails);

  if (error) {
    console.error(
      `[admin] setCampaignExclusion failed (${actor.email}): ${error.message}`,
    );
    return { ok: false, message: "That change could not be saved." };
  }

  console.info(
    `[admin] campaign ${parsed.data.id}: ${emails.length} address(es) ${
      parsed.data.excluded ? "left out" : "brought back"
    } by ${actor.email}`,
  );
  revalidatePath(`${CAMPAIGNS_PATH}/${parsed.data.id}`);

  const count = emails.length === 1 ? "1 address" : `${emails.length} addresses`;
  return {
    ok: true,
    slug: parsed.data.id,
    message: parsed.data.excluded ? `${count} left out.` : `${count} brought back.`,
  };
}

/**
 * Find people to name on a campaign — the search box above "Named addresses"
 * (Stage 7, prompts/admin-people-and-benefits.md). Read only: it returns at
 * most eight people with an email address; adding one still goes through
 * `setCampaignRecipients` and its own checks.
 */
export async function searchPeopleForCampaign(
  term: unknown,
): Promise<{ name: string | null; email: string; onNewsletter: boolean; hasAccount: boolean }[]> {
  await requireAdmin();

  const parsed = z.string().trim().min(2).max(100).safeParse(term);
  if (!parsed.success) return [];

  const { people } = await listPeople({ search: parsed.data, limit: 8 });
  return people.flatMap((person) =>
    person.email
      ? [{ name: person.name, email: person.email, onNewsletter: person.onNewsletter, hasAccount: person.hasAccount }]
      : [],
  );
}
