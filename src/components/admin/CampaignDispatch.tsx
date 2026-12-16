"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import {
  scheduleCampaign,
  sendCampaignNow,
  setCampaignAudience,
  setCampaignRecipients,
  unscheduleCampaign,
} from "@/src/actions/admin/campaigns";
import {
  AdminButton,
  AdminInput,
  AdminNotice,
  AdminResultNotice,
  AdminSelect,
  AdminStringList,
} from "@/src/components/admin/fields";
import AdminLink from "@/src/components/admin/AdminLink";
import LocalTimestamp from "@/src/components/admin/LocalTimestamp";
import PeoplePicker from "@/src/components/admin/PeoplePicker";
import {
  dispatchCadencePhrase,
  fromDateTimeLocalValue,
  scheduleProximity,
  toDateTimeLocalValue,
} from "@/src/lib/campaign-schedule";
import { usePublicPathname } from "@/src/hooks/use-public-pathname";
import { localizePath, stripLocale } from "@/src/lib/i18n/config";
import { SHOP_ZONE_LABEL } from "@/src/lib/shop-time";
import { useAdminToast } from "@/src/providers/admin-toast-provider";
import type { AdminActionResult } from "@/src/schemas/admin";
import type { CampaignWithProgress } from "@/src/types/campaign";

/**
 * Sending, and the only irreversible control in this dashboard.
 *
 * ## Why "Send now" asks twice
 *
 * Everywhere else here, a mis-click is an edit somebody undoes. This one puts a
 * letter in thousands of inboxes and cannot be taken back — so the button arms
 * itself first, and the armed state states the number it is about to write to.
 * A confirmation that says "are you sure?" teaches nothing; one that says "this
 * sends to 412 addresses" is a fact somebody can check against what they meant.
 *
 * The server is not relying on any of this. `dispatchCampaign()` claims the
 * audience under a row lock, so a double press claims nothing the second time
 * and sends nothing. The arming is for the person, not for the system.
 *
 * ## Two ways to choose who, and they do not overlap
 *
 * **Audience** draws from the house's stored lists: the Inner Circle in this
 * campaign's language, and — only if selected — customers who ticked the
 * marketing box. **Named addresses** are the ones somebody types here, and they
 * are added to whatever the audience selects rather than replacing it, which is
 * why a campaign meant only for a handful of addresses has both switches off.
 *
 * ## Every number on this screen comes from the database
 *
 * The breakdown is `campaign_audience_breakdown()`, counting the very rows the
 * claim will insert. Nothing here adds up an audience in the browser — the sum
 * of the three sources is *not* the total, because an address that is both a
 * subscriber and a consenting customer receives one letter, and only the
 * database knows which addresses those are.
 *
 * That is also why the send button refuses while there is an unsaved change to
 * the selection: the figure on screen would describe the audience as it was
 * before the edit, and a confirmation showing a number that is no longer true is
 * worse than no confirmation at all.
 *
 * ## Scheduling is in Cairo time, on every device
 *
 * The field is a `datetime-local`, which is a wall-clock reading with no zone
 * attached; the column behind it is a UTC instant. Every crossing between those
 * two goes through `src/lib/campaign-schedule.ts` and none happens here.
 *
 * The reading is Cairo's clock, not the device's (prompts/cairo-time-zone.md):
 * the field sends the wall-clock value as typed and the server converts it, so
 * a laptop still set to Berlin schedules the same moment as a phone in Cairo.
 * Because the zone is fixed, the server render and the browser agree and the
 * field can be derived during render. The stored moment is echoed back beneath
 * the field with "Cairo" named, so it can be checked against the wall clock.
 *
 * What the hint does *not* say is how often the dispatch runs. That is the
 * deployment's business — a platform cron now, a server cron on another host
 * later — and a control that quoted one host's timetable would be wrong the
 * morning it moved.
 */
/** The audience, as the four choices a marketer actually makes (Stage 7). */
const AUDIENCE_CHOICES = [
  {
    key: "everyone",
    subscribers: true,
    customers: true,
    title: "Everyone who bought or signed up",
    text: "The newsletter list, every customer and every account holder. For a new perfume, an offer or a new boutique.",
  },
  {
    key: "newsletter",
    subscribers: true,
    customers: false,
    title: "Newsletter list only",
    text: "People who joined the newsletter themselves — the warmest audience, for editorial letters and stories.",
  },
  {
    key: "customers",
    subscribers: false,
    customers: true,
    title: "Customers and account holders only",
    text: "Everyone who has ordered or opened an account, on the newsletter or not.",
  },
  {
    key: "named",
    subscribers: false,
    customers: false,
    title: "Only the people I name below",
    text: "No list — just the addresses you add by hand.",
  },
] as const;

const GROUP_OPTIONS = [
  { value: "", label: "No — everyone the choice above reaches" },
  { value: "customers", label: "Customers (have ordered)" },
  { value: "guest", label: "Guests (ordered without an account)" },
  { value: "registered", label: "Account holders" },
  { value: "no_order", label: "Account, no order yet" },
  { value: "newsletter_only", label: "Newsletter only (no account, no order)" },
  { value: "codes", label: "Holding a private code" },
] as const;

export default function CampaignDispatch({
  campaign,
  audienceList,
}: {
  campaign: CampaignWithProgress;
  /**
   * The per-address list (`CampaignAudienceList`), placed between choosing the
   * audience and sending — the order the desk works in.
   */
  audienceList?: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePublicPathname();
  const { toast } = useAdminToast();

  const [armed, setArmed] = useState(false);
  /*
   * What the desk has typed, or null while the field is still showing the
   * stored moment. Not seeded from the prop, so that after an action clears
   * it the field reads the refreshed row rather than a stale copy.
   */
  const [edited, setEdited] = useState<string | null>(null);
  const [toSubscribers, setToSubscribers] = useState(campaign.toSubscribers);
  const [toCustomers, setToCustomers] = useState(campaign.toCustomers);
  const [audienceGroup, setAudienceGroup] = useState(campaign.audienceGroup ?? "");
  const [emails, setEmails] = useState<string[]>(campaign.recipients);
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  /*
   * The stored instant, on Cairo's clock — and whatever they have typed
   * since, which wins until an action clears it. Derived rather than held, so
   * the field can never drift from the row: after a schedule is set or
   * withdrawn, `run()` drops the edit and this reads the refreshed prop again.
   */
  const when =
    edited ??
    (campaign.scheduledAt ? toDateTimeLocalValue(campaign.scheduledAt) : "");

  const outstanding = campaign.claimed - campaign.delivered;
  const sending = campaign.status === "SENDING";
  const finished = campaign.status === "SENT";
  const { audience } = campaign;

  /** Rows the editor left blank are a spare row, not an address. */
  const typed = useMemo(
    () => emails.map((email) => email.trim()).filter((email) => email !== ""),
    [emails],
  );

  const audienceChanged =
    toSubscribers !== campaign.toSubscribers ||
    toCustomers !== campaign.toCustomers ||
    audienceGroup !== (campaign.audienceGroup ?? "");

  const recipientsChanged =
    typed.length !== campaign.recipients.length ||
    typed.some((email, index) => email.toLowerCase() !== campaign.recipients[index]);

  const unsaved = audienceChanged || recipientsChanged;

  /** Nobody selected. The same condition that refuses a send refuses a queue. */
  const reachesNobody = audience.total === 0;

  /*
   * How the chosen moment sits against the floor. The server refuses the first
   * two whatever this says — this is so the desk finds out before pressing the
   * button rather than after.
   */
  const proximity = scheduleProximity(when);
  /*
   * A reading that names no real moment: the hour Cairo skips when summer time
   * begins (or a value the browser let through malformed). Refused here and on
   * the server alike.
   */
  const notARealTime = when !== "" && fromDateTimeLocalValue(when) === null;
  const unreachable =
    proximity === "past" || proximity === "too-soon" || notARealTime;

  function run(action: () => Promise<AdminActionResult>) {
    startTransition(async () => {
      const outcome = await action();
      setArmed(false);

      if (outcome.ok) {
        toast(outcome.message);
        // The row is the truth again; the field goes back to reading it. On a
        // refusal the typed moment stays put, next to the reason it was refused.
        setEdited(null);
      }

      setResult(outcome.ok ? null : outcome);

      router.refresh();
    });
  }

  if (finished) {
    return (
      <section className="border border-gold/20 bg-gold/5 px-6 py-5">
        <p className="font-heading text-[11px] uppercase tracking-[0.2em] text-ground-accent">
          Sent
        </p>
        <p className="mt-2 text-[12px] text-ground-muted">
          {campaign.delivered} of {campaign.claimed} letters were accepted by the
          mail provider.
        </p>
      </section>
    );
  }

  const listName = campaign.locale === "ar" ? "Arabic" : "English";

  return (
    <div className="space-y-6">
      {sending ? null : (
        <>
          <section className="space-y-4 border border-ground-border bg-stone/60 px-6 py-6">
            <div>
              <p className="font-heading text-[11px] uppercase tracking-[0.2em] text-ground-accent">
                Who receives it
              </p>
              <p className="mt-2 text-[12px] leading-relaxed text-ground-muted">
                Each person receives one letter, however many lists they are on. Anybody who unsubscribed or whose
                address bounced is left out automatically &mdash; including addresses named below.
              </p>
            </div>

            {/*
              Audience as plain choices (Stage 7, prompts/admin-people-and-benefits.md).
              The two stored booleans are unchanged underneath; each choice is a
              pair of them, so nothing about who may be written to has moved.
            */}
            <div className="space-y-2" role="radiogroup" aria-label="Who receives it">
              {AUDIENCE_CHOICES.map((choice) => {
                const on = toSubscribers === choice.subscribers && toCustomers === choice.customers;
                return (
                  <label
                    key={choice.key}
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 transition-colors duration-300 ${
                      on ? "border-gold/60 bg-gold/5" : "border-ground-border bg-ground-bg/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="audience-choice"
                      checked={on}
                      onChange={() => {
                        setToSubscribers(choice.subscribers);
                        setToCustomers(choice.customers);
                      }}
                      className="mt-1 accent-[var(--color-gold)]"
                    />
                    <span>
                      <span className="block text-[13px] text-ground">
                        {choice.title}
                        {choice.key === "everyone" ? (
                          <span className="ms-2 rounded-full border border-gold/40 px-2 py-0.5 text-[10px] text-ground-accent">Recommended</span>
                        ) : null}
                      </span>
                      <span className="block text-[12px] text-ground-muted">{choice.text}</span>
                    </span>
                  </label>
                );
              })}
            </div>

            {toSubscribers || toCustomers ? (
              <AdminSelect
                id="audienceGroup"
                label="Narrow to a group (optional)"
                value={audienceGroup}
                onChange={setAudienceGroup}
                options={[...GROUP_OPTIONS]}
                hint="Only narrows the choice above — it never adds anyone. For example: Guests for a “come back” offer, Account, no order for a first-purchase nudge."
              />
            ) : null}

            <div className="rounded-lg border border-ground-border bg-ground-bg/50 px-4 py-3 text-[13px] text-ground">
              {audienceChanged ? (
                <span className="text-ground-muted">Save to see how many people this reaches.</span>
              ) : (
                <>
                  Reaches <strong className="font-medium">{audience.total}</strong>{" "}
                  {audience.total === 1 ? "person" : "people"} reading {listName}
                  <span className="text-ground-muted">
                    {" "}
                    ({audience.subscribers} on the newsletter, {audience.customers} customers or account holders
                    {audience.specific > 0 ? `, ${audience.specific} named` : ""}).
                  </span>
                </>
              )}
              <span className="mt-1 block text-[12px] text-ground-muted">
                This letter is in {listName}, so it goes to {listName} readers only. To reach everyone, send the{" "}
                {campaign.locale === "ar" ? "English" : "Arabic"} version as its own campaign.
              </span>
            </div>

            {audienceChanged ? (
              <AdminButton
                variant="ghost"
                disabled={isPending}
                onClick={() =>
                  run(() =>
                    setCampaignAudience({
                      id: campaign.id,
                      toSubscribers,
                      toCustomers,
                      audienceGroup: toSubscribers || toCustomers ? audienceGroup : "",
                    }),
                  )
                }
              >
                {isPending ? "Saving" : "Save audience"}
              </AdminButton>
            ) : null}
          </section>

          <section className="space-y-4 border border-ground-border bg-stone/60 px-6 py-6">
            <div>
              <p className="font-heading text-[11px] uppercase tracking-[0.2em] text-ground-accent">
                Named people
              </p>
              <p className="mt-2 text-[12px] leading-relaxed text-ground-muted">
                People to include by name. They are added on top of the
                choice above and are not narrowed by its group — for a letter
                meant only for them, choose &ldquo;Only the people I name below&rdquo;.
              </p>
              {/*
                A typed address receives a marketing letter, not an account.
                Inviting somebody to become a customer is the Invitations
                screen's job (a personal letter with an account link), so the
                desk is pointed there rather than using a campaign for it.
              */}
              <p className="mt-2 rounded-lg border border-gold/30 bg-gold/5 px-3 py-2 text-[12px] leading-relaxed text-ground">
                To invite someone to open an account, use{" "}
                <AdminLink
                  href={localizePath(stripLocale(pathname).locale, "/admin/customers/invitations")}
                  className="text-ground-accent underline-offset-2 hover:underline"
                >
                  People → Invitations
                </AdminLink>{" "}
                instead. A campaign sends a marketing letter, so only add people
                who expect to hear from the house.
              </p>
            </div>

            <PeoplePicker
              added={typed.map((email) => email.toLowerCase())}
              onAdd={(email) =>
                setEmails((current) => {
                  const kept = current.filter((value) => value.trim() !== "");
                  return kept.some((value) => value.trim().toLowerCase() === email.toLowerCase()) ? kept : [...kept, email];
                })
              }
            />
            <AdminStringList
              label="Email address"
              values={emails}
              onChange={setEmails}
              addLabel="Add another email"
              placeholder="name@example.com"
              error={result && !result.ok ? result.fieldErrors?.emails : undefined}
              hint="Each address receives one letter. An address that is already a subscriber or a customer is still written to only once."
            />

            {recipientsChanged ? (
              <AdminButton
                variant="ghost"
                disabled={isPending}
                onClick={() =>
                  run(() =>
                    setCampaignRecipients({ id: campaign.id, emails: typed }),
                  )
                }
              >
                {isPending
                  ? "Saving"
                  : typed.length === 0
                    ? "Clear addresses"
                    : `Save ${typed.length} address${typed.length === 1 ? "" : "es"}`}
              </AdminButton>
            ) : null}
          </section>
        </>
      )}

      {audienceList}

      <section className="space-y-5 border border-ground-border bg-stone/60 px-6 py-6">
        <div>
          <p className="font-heading text-[11px] uppercase tracking-[0.2em] text-ground-accent">
            Sending
          </p>
          <p className="mt-2 text-[12px] leading-relaxed text-ground-muted">
            {sending
              ? `Under way — ${campaign.delivered} of ${campaign.claimed} sent, ${outstanding} to go. The next run continues automatically.`
              : `This will write to ${audience.total} ${
                  audience.total === 1 ? "address" : "addresses"
                }. It cannot be undone.`}
          </p>
        </div>

        <AdminResultNotice result={result?.ok === false ? result : null} />

        {!sending && unsaved ? (
          <AdminNotice tone="error">
            Save the change above before sending — the figures here describe the
            audience as it was saved.
          </AdminNotice>
        ) : null}

        {/*
          The confirmation. It states where the audience came from and, on its
          own line, the number of letters — which is smaller than the sum
          whenever somebody is on two of the lists.
        */}
        {armed && !sending ? (
          <div className="space-y-2 border border-gold/30 bg-gold/5 px-5 py-4">
            <p className="font-heading text-[10px] uppercase tracking-[0.2em] text-ground-muted">
              {campaign.name}
            </p>

            <dl className="space-y-1 text-[12px] text-ground-muted">
              {audience.subscribers > 0 ? (
                <div className="flex justify-between gap-4">
                  <dt>Subscribers</dt>
                  <dd className="tabular-nums">{audience.subscribers}</dd>
                </div>
              ) : null}
              {audience.customers > 0 ? (
                <div className="flex justify-between gap-4">
                  <dt>Customers</dt>
                  <dd className="tabular-nums">{audience.customers}</dd>
                </div>
              ) : null}
              {audience.specific > 0 ? (
                <div className="flex justify-between gap-4">
                  <dt>Named addresses</dt>
                  <dd className="tabular-nums">{audience.specific}</dd>
                </div>
              ) : null}

              <div className="flex justify-between gap-4 border-t border-gold/20 pt-2 font-heading text-[11px] uppercase tracking-[0.2em] text-ground-accent">
                <dt>Total unique recipients</dt>
                <dd className="tabular-nums">{audience.total}</dd>
              </div>
            </dl>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          {armed ? (
            <>
              <AdminButton
                variant="danger"
                disabled={isPending}
                onClick={() => run(() => sendCampaignNow({ id: campaign.id }))}
              >
                {isPending ? "Sending" : `Confirm — send to ${audience.total}`}
              </AdminButton>

              <AdminButton
                variant="ghost"
                disabled={isPending}
                onClick={() => setArmed(false)}
              >
                Cancel
              </AdminButton>
            </>
          ) : (
            <AdminButton
              disabled={isPending || unsaved || (!sending && audience.total === 0)}
              onClick={() => (sending ? run(() => sendCampaignNow({ id: campaign.id })) : setArmed(true))}
            >
              {sending ? "Continue Sending" : "Send Campaign"}
            </AdminButton>
          )}
        </div>

        {sending ? null : (
          <div className="space-y-3 border-t border-ground-border pt-5">
            <AdminInput
              id="scheduledAt"
              label={`Or schedule it (${SHOP_ZONE_LABEL} time)`}
              type="datetime-local"
              value={when}
              onChange={setEdited}
              hint={`Enter the time in ${SHOP_ZONE_LABEL} (Africa/Cairo, summer time included), whatever timezone this device is set to. The dispatch runs ${dispatchCadencePhrase()}, so the campaign goes out on the first run at or after the moment you choose.`}
            />

            {/*
              * What was actually stored, said back. A schedule the desk cannot
              * see is a schedule they cannot check, and this line is the one
              * that would have made the timezone bug obvious on the first day.
              */}
            {campaign.status === "SCHEDULED" && campaign.scheduledAt ? (
              <p className="text-[12px] text-ground-accent-soft">
                Scheduled for{" "}
                <LocalTimestamp iso={campaign.scheduledAt} className="tabular-nums" />
              </p>
            ) : null}

            {notARealTime ? (
              <AdminNotice tone="error">
                That time does not exist in Cairo — the clocks skip it when summer
                time begins. Choose a time after the change.
              </AdminNotice>
            ) : null}

            {proximity === "past" ? (
              <AdminNotice tone="error">
                That moment has already passed. Choose a later one, or send it now.
              </AdminNotice>
            ) : null}

            {proximity === "too-soon" ? (
              <AdminNotice tone="error">
                That is too close to now to be relied on. Choose a moment at least
                five minutes ahead, or send it now.
              </AdminNotice>
            ) : null}

            {proximity === "soon" ? (
              <AdminNotice tone="warning">
                That is close to now. The dispatch runs {dispatchCadencePhrase()},
                so a campaign this near may go out a few minutes after the moment
                you chose — press Send Campaign if it has to go immediately.
              </AdminNotice>
            ) : null}

            {reachesNobody ? (
              <AdminNotice tone="error">
                This campaign would reach nobody. Choose an audience, or add an
                address above, before scheduling it.
              </AdminNotice>
            ) : null}

            <div className="flex flex-wrap gap-3">
              <AdminButton
                variant="ghost"
                disabled={
                  isPending || when === "" || unsaved || unreachable || reachesNobody
                }
                onClick={() => {
                  if (fromDateTimeLocalValue(when) === null) return;

                  // The Cairo reading as typed; the server converts it.
                  run(() =>
                    scheduleCampaign({ id: campaign.id, scheduledLocal: when }),
                  );
                }}
              >
                Schedule
              </AdminButton>

              {campaign.status === "SCHEDULED" ? (
                <AdminButton
                  variant="ghost"
                  disabled={isPending}
                  onClick={() => run(() => unscheduleCampaign({ id: campaign.id }))}
                >
                  Withdraw Schedule
                </AdminButton>
              ) : null}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
