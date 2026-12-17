"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";
import { formatCents } from "@/lib/money";

export default function OrdersPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = useCallback(async (controller) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await authApi.customerOrders(token, { signal: controller.signal, search });
      setOrders(response.data || []);
    } catch (requestError) {
      if (!controller.signal.aborted) setError(requestError.data?.message || "Orders could not be loaded.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [search, token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => loadOrders(controller));
    return () => controller.abort();
  }, [loadOrders]);

  function submitSearch(event) {
    event.preventDefault();
    setSearch(searchInput.trim().replace(/^#/, ""));
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="rounded-2xl border border-border bg-surface/80 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-muted">Recent activity</p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Orders</h1>
      </div>

      <form onSubmit={submitSearch} className="flex flex-wrap gap-2 rounded-2xl border border-border bg-surface/80 p-4">
        <label className="sr-only" htmlFor="order-search">Search by parent order or merchant order ID</label>
        <input id="order-search" type="search" inputMode="numeric" pattern="#?[0-9]*" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Parent or merchant order ID" className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" />
        <button type="submit" className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">Search</button>
        {search && <button type="button" onClick={() => { setSearchInput(""); setSearch(""); }} className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">Clear</button>}
      </form>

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
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted">{search ? "No orders match that ID." : "No orders yet."}</p>
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => (
            <article key={order.id} className="glass-panel rounded-2xl p-4">
              <p className="text-xs uppercase tracking-wider text-muted">Parent order #{order.id}</p>
              {order.merchant_orders?.length > 0 && <p className="mt-1 text-xs text-muted">Merchant orders: {order.merchant_orders.map((merchantOrder) => `#${merchantOrder.id}`).join(", ")}</p>}
              <p className="mt-2 text-lg font-semibold capitalize">{order.status}</p>
              <p className="mt-2 text-xl font-bold text-brand">{formatCents(order.total_cents)}</p>
              <Link href={`/orders/${order.id}`} className="mt-4 inline-flex rounded-full border border-brand/30 px-3 py-2 text-xs font-semibold text-brand">View details</Link>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
