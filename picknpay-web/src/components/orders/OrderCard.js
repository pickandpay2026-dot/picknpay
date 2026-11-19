import Link from "next/link";
import Badge from "@/components/ui/Badge";
import { formatDate, formatPrice } from "@/lib/format";

export default function OrderCard({ order }) {
  const tone =
    order.status === "Delivered"
      ? "success"
      : order.status === "Preparing"
        ? "warning"
        : "default";

  return (
    <article className="glass-panel rounded-2xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Order #{order.id}</p>
          <h3 className="mt-1 text-lg font-semibold text-ink">{order.itemCount} items</h3>
        </div>
        <Badge tone={tone}>{order.status}</Badge>
      </div>

      <p className="mt-4 text-sm text-muted">Placed {formatDate(order.createdAt)}</p>
      <p className="mt-2 text-xl font-bold text-brand">{formatPrice(order.total)}</p>

      <Link
        href={`/orders/${order.id}`}
        className="mt-4 inline-flex rounded-full border border-brand/30 px-3 py-2 text-xs font-semibold text-brand"
      >
        View details
      </Link>
    </article>
  );
}
