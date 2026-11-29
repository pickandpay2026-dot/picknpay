import { Database, Link2Off } from "lucide-react";

export default function MarketplaceMetrics() {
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

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.35fr_1fr_1fr]">
        <article className="relative overflow-hidden rounded-[20px] border border-white/[0.09] bg-[#1d1d29]/85 p-5 md:min-h-[150px]">
          <div className="absolute right-0 top-0 h-24 w-24 rounded-full bg-brand/[0.07] blur-2xl" />
          <Database size={20} className="text-brand" aria-hidden="true" />
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-muted">
            Data source
          </p>
          <p className="mt-2 text-lg font-bold text-ink">Integration pending</p>
        </article>

        <article className="rounded-[20px] border border-white/[0.09] bg-[#191923]/90 p-5">
          <Link2Off size={18} className="text-subtle" aria-hidden="true" />
          <p className="mt-5 text-xs text-muted">Marketplace totals</p>
          <p className="mt-2 text-sm font-semibold text-ink">Endpoint unavailable</p>
        </article>

        <article className="rounded-[20px] border border-white/[0.09] bg-[#191923]/90 p-5">
          <Link2Off size={18} className="text-subtle" aria-hidden="true" />
          <p className="mt-5 text-xs text-muted">Activity analytics</p>
          <p className="mt-2 text-sm font-semibold text-ink">Endpoint unavailable</p>
        </article>
      </div>
    </section>
  );
}
