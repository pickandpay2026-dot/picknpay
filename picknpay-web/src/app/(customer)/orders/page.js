"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

export default function OrdersPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async (controller) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await authApi.customerOrders(token, { signal: controller.signal });
      setOrders(response.data || []);
    } catch (requestError) {
      if (!controller.signal.aborted) setError(requestError.data?.message || "Orders could not be loaded.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => loadOrders(controller));
    return () => controller.abort();
  }, [loadOrders]);

  return (
    <div className="space-y-6 pb-20">
      <div className="rounded-2xl border border-border bg-surface/80 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Recent activity</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Orders</h1>
      </div>

      {loading ? (
        <p className="rounded-2xl border border-border p-6 text-sm text-muted">Loading orders...</p>
      ) : error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-400/20 p-6">
          <p className="text-sm text-rose-300">{error}</p>
          <button
            type="button"
            onClick={() => {
              const controller = new AbortController();
              loadOrders(controller);
            }}
            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-ink"
          >
            Try again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted">No orders yet.</p>
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => (
            <article key={order.id} className="glass-panel rounded-2xl p-4">
              <p className="text-xs uppercase tracking-wider text-muted">Order #{order.id}</p>
              <p className="mt-2 text-lg font-semibold capitalize">{order.status}</p>
              <p className="mt-2 text-xl font-bold text-brand">KSh {(order.total_cents / 100).toFixed(2)}</p>
              <Link href={`/orders/${order.id}`} className="mt-4 inline-flex rounded-full border border-brand/30 px-3 py-2 text-xs font-semibold text-brand">View details</Link>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
