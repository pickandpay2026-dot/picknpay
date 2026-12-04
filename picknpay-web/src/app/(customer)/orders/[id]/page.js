"use client";

import { use, useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

export default function OrderDetailPage({ params }) {
  const { id } = use(params);
  const { token } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    authApi.customerOrder(token, id, { signal: controller.signal })
      .then((response) => setOrder(response.data))
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.data?.message || "Order could not be loaded.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [token, id]);

  if (loading) return <p className="p-6 text-sm text-muted">Loading order...</p>;
  if (error) return <p role="alert" className="rounded-xl border border-rose-400/20 p-4 text-sm text-rose-300">{error}</p>;
  if (!order) return <p className="p-6 text-sm text-muted">Order not found.</p>;

  return (
    <div className="space-y-6 pb-20">
      <div className="glass-panel rounded-3xl p-5">
        <p className="text-xs uppercase tracking-[0.2em] text-muted">Order details</p>
        <h1 className="mt-2 text-3xl font-bold text-ink">Order #{order.id}</h1>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-black/20 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Status</p>
            <p className="mt-2 text-xl font-bold text-ink">{order.status}</p>
          </div>
          <div className="rounded-2xl border border-border bg-black/20 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Placed</p>
            <p className="mt-2 text-xl font-bold text-ink">{new Date(order.created_at).toLocaleDateString()}</p>
          </div>
          <div className="rounded-2xl border border-border bg-black/20 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Total</p>
            <p className="mt-2 text-xl font-bold text-brand">KSh {(order.total_cents / 100).toFixed(2)}</p>
          </div>
        </div>

        {order.items?.length > 0 && (
          <section className="mt-6 space-y-3" aria-label="Ordered items">
            {order.items.map((item) => (
              <article key={item.id} className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-black/20 p-4">
                <div>
                  <p className="font-semibold text-ink">{item.product_name}</p>
                  <p className="mt-1 text-sm text-muted">Quantity: {item.quantity}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-brand">KSh {(item.line_total_cents / 100).toFixed(2)}</p>
                  <p className="mt-1 text-xs capitalize text-muted">{item.status}</p>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
