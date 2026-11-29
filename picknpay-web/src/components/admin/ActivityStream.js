import { Radio } from "lucide-react";

export default function ActivityStream() {
  return (
    <section className="rounded-[20px] border border-white/[0.09] bg-[#191923]/88 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Live signal</p>
          <h2 className="mt-1 text-lg font-bold text-ink">Marketplace activity</h2>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.03] text-subtle">
          <Radio size={15} aria-hidden="true" />
        </span>
      </div>

      <div className="mt-5 rounded-[16px] border border-dashed border-white/[0.10] px-4 py-8 text-center">
        <p className="text-sm font-semibold text-ink">No live activity available</p>
        <p className="mt-2 text-xs leading-5 text-muted">
          A registration, order, or marketplace event endpoint is required before
          activity can be shown here.
        </p>
      </div>
    </section>
  );
}
