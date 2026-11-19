import OrderList from "@/components/orders/OrderList";
import orders from "@/lib/mock/orders";

export default function OrdersPage() {
  return (
    <div className="space-y-6 pb-20">
      <div className="rounded-2xl border border-border bg-surface/80 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Recent activity</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Orders</h1>
      </div>

      <OrderList orders={orders} />
    </div>
  );
}
