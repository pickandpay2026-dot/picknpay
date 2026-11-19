import { notFound } from "next/navigation";
import { formatDate, formatPrice } from "@/lib/format";
import orders from "@/lib/mock/orders";

export default function OrderDetailPage({ params }) {
  const order = orders.find((item) => item.id === params.id);

  if (!order) {
    notFound();
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="glass-panel rounded-3xl p-5">
        <p className="text-xs uppercase tracking-[0.2em] text-muted">Order details</p>
        <h1 className="mt-2 text-3xl font-bold text-ink">{order.id}</h1>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-black/20 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Status</p>
            <p className="mt-2 text-xl font-bold text-ink">{order.status}</p>
          </div>
          <div className="rounded-2xl border border-border bg-black/20 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Placed</p>
            <p className="mt-2 text-xl font-bold text-ink">{formatDate(order.createdAt)}</p>
          </div>
          <div className="rounded-2xl border border-border bg-black/20 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Total</p>
            <p className="mt-2 text-xl font-bold text-brand">{formatPrice(order.total)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
