import GiveCodeForm from "@/src/components/admin/GiveCodeForm";
import { AdminBackLink, AdminPageHeader } from "@/src/components/admin/AdminTable";
import { requireAdmin } from "@/src/lib/admin/auth";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { listDiscounts } from "@/src/services/admin/discounts";
import { getPerson, listPeople, readPeopleFilter } from "@/src/services/admin/people";
import { GIVE_CODE_MAX } from "@/src/schemas/discounts";

/**
 * Give a code — to one person (`?person=<id>`) or to the people a People
 * filter shows (`?filter=…&q=…`), up to fifty at a time.
 *
 * (prompts/admin-people-and-benefits.md, Stage 4, mockup C.) The page only
 * gathers the addresses and the private codes; `GiveCodeForm` and
 * `giveDiscountCode` do the rest, and every address is validated again there.
 */

export const dynamic = "force-dynamic";

const FILTER_LABEL: Record<string, string> = {
  "": "Everyone",
  customers: "Customers",
  registered: "Registered",
  guest: "Guests",
  newsletter: "On newsletter",
  newsletter_only: "Newsletter only",
  codes: "Holds a code",
  no_order: "Account, no order",
};

function readParam(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return typeof raw === "string" ? raw : "";
}

export default async function GiveCodePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const activeLocale = isLocale(locale) ? locale : "en";

  const personId = readParam(query.person);
  const filter = readPeopleFilter(readParam(query.filter));
  const term = readParam(query.q).trim().slice(0, 100);

  const [discounts, person, group] = await Promise.all([
    listDiscounts(),
    personId ? getPerson(personId) : Promise.resolve(null),
    personId ? Promise.resolve(null) : listPeople({ filter, search: term, limit: GIVE_CODE_MAX + 1 }),
  ]);

  const codes = discounts
    .filter((discount) => discount.requiresGrant && discount.isActive)
    .map((discount) => ({
      code: discount.code,
      label: `${discount.code} · ${discount.kind === "PERCENTAGE" ? `${discount.value}%` : `EGP ${(discount.value / 100).toLocaleString("en-US")}`} off`,
    }));

  const emails = person
    ? person.email ? [person.email] : []
    : (group?.people ?? []).flatMap((row) => (row.email ? [row.email] : [])).slice(0, GIVE_CODE_MAX);
  const overflow = !person && (group?.total ?? 0) > GIVE_CODE_MAX;

  const peoplePath = localizePath(activeLocale, "/admin/customers");
  const back = person
    ? `${peoplePath}/${encodeURIComponent(person.id)}`
    : `${peoplePath}${filter || term ? `?${new URLSearchParams({ ...(filter ? { filter } : {}), ...(term ? { q: term } : {}) }).toString()}` : ""}`;

  const who = person
    ? person.name ?? person.email ?? "this person"
    : `${FILTER_LABEL[filter] ?? "Everyone"}${term ? ` matching “${term}”` : ""}`;

  return (
    <>
      <AdminBackLink href={back}>{person ? "Back to the person" : "Back to People"}</AdminBackLink>
      <AdminPageHeader
        title="Give a code"
        description={
          person
            ? `A private code for ${who}. They can use it at checkout with their email address, and see it in their account if they have one.`
            : `A private code for ${emails.length} ${emails.length === 1 ? "person" : "people"} from ${who}. Edit the list before giving if someone should not receive it.`
        }
      />

      {overflow ? (
        <p className="mb-5 rounded-lg border border-warning/40 bg-warning/5 px-4 py-3 text-[13px] text-ground">
          {group?.total} people match. The first {GIVE_CODE_MAX} are listed; narrow the filter or search to reach the rest.
        </p>
      ) : null}

      {emails.length === 0 ? (
        <p className="rounded-lg border border-dashed border-ground-border px-5 py-8 text-center text-[13px] text-ground-muted">
          Nobody here has an email address to give a code to.
        </p>
      ) : (
        <div className="max-w-2xl">
          <GiveCodeForm
            codes={codes}
            initialEmails={emails.join("\n")}
            previewPath={localizePath(activeLocale, "/admin/customers/give/preview")}
            lockedPeople
          />
        </div>
      )}
    </>
  );
}
