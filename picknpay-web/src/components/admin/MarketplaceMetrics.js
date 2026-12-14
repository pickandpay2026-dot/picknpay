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
            <article key={item} className="min-h-[120px] rounded-2xl border border-border bg-surface-raised" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-danger/30 bg-surface p-5 text-sm text-danger">
          {error}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <article className="rounded-2xl border border-border bg-surface p-4">
            <Users size={18} className="text-brand" aria-hidden="true" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Registered customers</p>
            <p className="mt-1 text-3xl font-bold text-ink">{summary?.totals?.customers ?? 0}</p>
          </article>

          <article className="rounded-2xl border border-border bg-surface p-4">
            <ShieldCheck size={18} className="text-success" aria-hidden="true" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Administrators</p>
            <p className="mt-1 text-3xl font-bold text-ink">{summary?.totals?.administrators ?? 0}</p>
          </article>

          <article className="rounded-2xl border border-border bg-surface p-4">
            <Database size={18} className="text-brand" aria-hidden="true" />
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted">New accounts in {summary?.registrations?.days ?? 30} days</p>
            <p className="mt-1 text-3xl font-bold text-ink">
              {(summary?.registrations?.customers ?? 0) + (summary?.registrations?.administrators ?? 0)}
            </p>
          </article>
        </div>
      )}

      {!loading && !error && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-dashed border-border px-4 py-3 text-xs text-muted">
          <Link2Off size={15} className="mt-0.5 shrink-0 text-subtle" aria-hidden="true" />
          <span>
            Order, review, and order-status metrics are not available yet. Business records are managed in Business Oversight.
          </span>
        </div>
      )}
    </section>
  );
}
