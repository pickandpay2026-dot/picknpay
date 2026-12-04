import { Database, Link2Off, Users, ShieldCheck } from "lucide-react";

export default function MarketplaceMetrics({ summary, loading, error }) {
  return (
    <section aria-labelledby="marketplace-intelligence-title">
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
            Marketplace intelligence
          </p>
          <h2 id="marketplace-intelligence-title" className="mt-1 text-lg font-bold text-ink">
            Operational metrics
          </h2>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <article key={item} className="min-h-[150px] animate-pulse rounded-[20px] border border-white/[0.09] bg-white/[0.035]" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-[20px] border border-red-400/20 bg-red-500/[0.06] p-5 text-sm text-red-200">
          {error}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.35fr_1fr_1fr]">
          <article className="relative overflow-hidden rounded-[20px] border border-white/[0.09] bg-[#1d1d29]/85 p-5 md:min-h-[150px]">
            <div className="absolute right-0 top-0 h-24 w-24 rounded-full bg-brand/[0.07] blur-2xl" />
            <Users size={20} className="text-brand" aria-hidden="true" />
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Registered customers</p>
            <p className="mt-2 text-3xl font-bold text-ink">{summary?.totals?.customers ?? 0}</p>
          </article>

          <article className="rounded-[20px] border border-white/[0.09] bg-[#191923]/90 p-5">
            <ShieldCheck size={18} className="text-mint" aria-hidden="true" />
            <p className="mt-5 text-xs text-muted">Administrators</p>
            <p className="mt-2 text-3xl font-bold text-ink">{summary?.totals?.administrators ?? 0}</p>
          </article>

          <article className="rounded-[20px] border border-white/[0.09] bg-[#191923]/90 p-5">
            <Database size={18} className="text-aqua" aria-hidden="true" />
            <p className="mt-5 text-xs text-muted">New accounts in {summary?.registrations?.days ?? 30} days</p>
            <p className="mt-2 text-3xl font-bold text-ink">
              {(summary?.registrations?.customers ?? 0) + (summary?.registrations?.administrators ?? 0)}
            </p>
          </article>
        </div>
      )}

      {!loading && !error && (
        <div className="mt-3 flex items-start gap-2 rounded-[14px] border border-dashed border-white/[0.08] px-4 py-3 text-xs text-muted">
          <Link2Off size={15} className="mt-0.5 shrink-0 text-subtle" aria-hidden="true" />
          <span>
            Order, review, and order-status metrics are not available yet. Business records are managed in Business Oversight.
          </span>
        </div>
      )}
    </section>
  );
}
