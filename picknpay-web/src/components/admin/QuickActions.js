import Link from "next/link";
import { ArrowUpRight, LayoutDashboard } from "lucide-react";

export default function QuickActions() {
  return (
    <section className="rounded-[20px] border border-white/[0.09] bg-[#191923]/88 p-5">
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Control links</p>
      <h2 className="mt-1 text-lg font-bold text-ink">Quick actions</h2>

      <div className="mt-5 space-y-2">
        <Link
          href="/admin/dashboard"
          className="group flex items-center gap-3 rounded-[14px] border border-white/[0.08] bg-white/[0.025] px-3 py-3 text-sm text-ink transition hover:border-brand/30 hover:bg-brand/[0.06]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/12 text-brand">
            <LayoutDashboard size={17} aria-hidden="true" />
          </span>
          <span className="flex-1 font-semibold">Command overview</span>
          <ArrowUpRight size={15} className="text-muted transition group-hover:text-aqua" aria-hidden="true" />
        </Link>

        <div
          className="flex items-center gap-3 rounded-[14px] border border-dashed border-white/[0.08] px-3 py-3 text-sm text-subtle"
          aria-disabled="true"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.03]">
            <ArrowUpRight size={17} aria-hidden="true" />
          </span>
          <span className="flex-1">Management actions</span>
          <span className="text-[9px] font-bold uppercase tracking-widest">Coming soon</span>
        </div>
      </div>
    </section>
  );
}
