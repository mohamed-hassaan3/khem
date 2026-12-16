import { AdminBackLink } from "@/src/components/admin/AdminTable";

/** The Content pages' back link — now the shared sticky AdminBackLink. */
export default function ContentBackLink({ href, label }: { href: string; label: string }) {
  return <AdminBackLink href={href}>{label}</AdminBackLink>;
}
