
import { AdminPageHeader, AdminBackLink } from "@/src/components/admin/AdminTable";
import ExpenseForm from "@/src/components/admin/ExpenseForm";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { listExpenseCategories } from "@/src/services/admin/finance";
import { requireAdmin } from "@/src/lib/admin/auth";

/**
 * A new expense — or, if it repeats, the rule behind it.
 *
 * The date the desk types is the cost's date for a one-time expense and the
 * *first occurrence* for a recurring one; the form relabels the field so that
 * is never ambiguous.
 */
export const dynamic = "force-dynamic";

export default async function NewExpensePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const { locale } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  const categories = await listExpenseCategories();

  return (
    <>
      <AdminBackLink href={localizePath(activeLocale, "/admin/finance/expenses")}>All expenses</AdminBackLink>

      <AdminPageHeader
        title="Record an expense"
        description="An operating cost — what it takes to run the house. What the goods themselves cost is set on each product and reported by Sales & Profit; the two are never added together before gross profit."
      />

      <ExpenseForm expense={null} categories={categories} locale={activeLocale} />
    </>
  );
}
