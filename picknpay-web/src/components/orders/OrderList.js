import OrderCard from "@/components/orders/OrderCard";

export default function OrderList({ orders = [] }) {
  if (!orders.length) {
    return <p className="text-sm text-muted">No orders yet.</p>;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} />
      ))}
    </div>
  );
}
