import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";

export default function Welcome() {
  return (
    <section className="glass-panel rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name="Customer Name" size="lg" />
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-muted">Welcome back</p>
            <h1 className="mt-1 text-2xl font-bold text-ink">Customer Name</h1>
          </div>
        </div>

        <Badge tone="success">Healthy budget</Badge>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-black/20 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Spend this week</p>
          <p className="mt-2 text-2xl font-bold text-ink">KES 4,260</p>
        </div>
        <div className="rounded-xl border border-border bg-black/20 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Open orders</p>
          <p className="mt-2 text-2xl font-bold text-ink">03</p>
        </div>
        <div className="rounded-xl border border-border bg-black/20 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Saved</p>
          <p className="mt-2 text-2xl font-bold text-ink">KES 1,200</p>
        </div>
      </div>
    </section>
  );
}
