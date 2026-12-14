import Link from "next/link";
import { ArrowUpRight, LayoutDashboard, Store, Users } from "lucide-react";

export default function QuickActions() {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Control links</p>
      <h2 className="mt-1 text-lg font-bold text-ink">Quick actions</h2>

      <div className="mt-5 space-y-2">
        <Link
          href="/admin/dashboard"
          className="group flex min-h-14 items-center gap-3 rounded-xl border border-border bg-surface-raised px-3 py-3 text-sm text-ink hover:border-brand/40 hover:bg-brand/5 focus-visible:ring-2 focus-visible:ring-focus"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/12 text-brand">
            <LayoutDashboard size={17} aria-hidden="true" />
          </span>
          <span className="flex-1 font-semibold">Command overview</span>
          <ArrowUpRight size={15} className="text-muted group-hover:text-brand" aria-hidden="true" />
        </Link>

        <Link
          href="/admin/business"
          className="group flex min-h-14 items-center gap-3 rounded-xl border border-border bg-surface-raised px-3 py-3 text-sm text-ink hover:border-brand/40 hover:bg-brand/5 focus-visible:ring-2 focus-visible:ring-focus"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-aqua/10 text-aqua">
            <Store size={17} aria-hidden="true" />
          </span>
          <span className="flex-1 font-semibold">Business oversight</span>
          <ArrowUpRight size={15} className="text-muted group-hover:text-brand" aria-hidden="true" />
        </Link>
        <Link
          href="/admin/customers"
          className="group flex min-h-14 items-center gap-3 rounded-xl border border-border bg-surface-raised px-3 py-3 text-sm text-ink hover:border-brand/40 hover:bg-brand/5 focus-visible:ring-2 focus-visible:ring-focus"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/12 text-brand">
            <Users size={17} aria-hidden="true" />
          </span>
          <span className="flex-1 font-semibold">Customer management</span>
          <ArrowUpRight size={15} className="text-muted group-hover:text-brand" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
