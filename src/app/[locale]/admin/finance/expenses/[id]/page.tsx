import { notFound } from "next/navigation";

import { AdminPageHeader, AdminBackLink } from "@/src/components/admin/AdminTable";
import ExpenseForm from "@/src/components/admin/ExpenseForm";
import { dayLabel } from "@/src/lib/admin/finance";
import { isLocale, localizePath } from "@/src/lib/i18n/config";
import { getExpense, listExpenseCategories } from "@/src/services/admin/finance";
import { requireAdmin } from "@/src/lib/admin/auth";

/**
 * One expense.
 *
 * A row a rule generated can be corrected here — a typo is a typo — but it
 * cannot be detached from its rule or turned into one, and the form says so.
 * That decision belongs on the rule's own screen, where the consequence for
 * every other period is visible.
 */
export const dynamic = "force-dynamic";

export default async function EditExpensePage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  // The layout's gate does not cover a page on client navigation — see requireAdmin().
  await requireAdmin();

  const { locale, id } = await params;
  const activeLocale = isLocale(locale) ? locale : "en";

  const [expense, categories] = await Promise.all([
    getExpense(id),
    listExpenseCategories(),
  ]);

  if (!expense) notFound();

  return (
    <>
      <AdminBackLink href={localizePath(activeLocale, "/admin/finance/expenses")}>All expenses</AdminBackLink>

      <AdminPageHeader
        title={expense.name}
        description={`Recorded against ${dayLabel(expense.incurredOn)}, under ${expense.categoryName}.${
          expense.isRecurring ? " Written by a recurring expense." : ""
        }`}
      />

      <ExpenseForm expense={expense} categories={categories} locale={activeLocale} />
    </>
  );
}
