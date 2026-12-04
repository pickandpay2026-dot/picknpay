"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

export default function MerchantOrdersPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    authApi.merchantOrders(token, { signal: controller.signal })
      .then((response) => setOrders(response.data || []))
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(requestError.data?.message || "Orders could not be loaded.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  async function updateStatus(item, status) {
    setError("");
    setFeedback("");
    try {
      await authApi.updateMerchantOrderItem(token, item.id, status);
      setFeedback("Order item updated.");
      const response = await authApi.merchantOrders(token);
      setOrders(response.data || []);
    } catch (requestError) {
      setError(requestError.data?.message || "Order item could not be updated.");
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-aqua">Merchant</p>
        <h1 className="mt-2 text-2xl font-bold">Orders</h1>
      </header>
      {feedback && <p role="status" className="rounded-xl border border-aqua/20 bg-aqua/10 p-3 text-sm text-aqua">{feedback}</p>}
      {error && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-300">{error}</p>}
      {loading ? (
        <p className="text-sm text-muted">Loading orders...</p>
      ) : orders.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-muted">No orders for this merchant.</p>
      ) : (
        <section className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <p className="font-semibold">Order #{order.id} · <span className="capitalize text-muted">{order.status}</span></p>
              <div className="mt-3 space-y-2">
                {order.items.map((item) => (
                  <div key={item.id} className="flex flex-col gap-3 rounded-xl border border-white/[0.06] p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold">{item.product_name}</p>
                      <p className="text-xs text-muted">{item.quantity} × KSh {(item.unit_price_cents / 100).toFixed(2)} · {item.status}</p>
                    </div>
                    {item.status === "pending" && (
                      <button type="button" onClick={() => updateStatus(item, "confirmed")} className="rounded-lg border border-aqua/20 bg-aqua/10 px-3 py-2 text-xs text-aqua">Confirm</button>
                    )}
                    {item.status === "confirmed" && (
                      <div className="flex gap-2">
                        <button type="button" onClick={() => updateStatus(item, "completed")} className="rounded-lg border border-aqua/20 bg-aqua/10 px-3 py-2 text-xs text-aqua">Complete</button>
                        <button type="button" onClick={() => updateStatus(item, "cancelled")} className="rounded-lg border border-rose-400/20 px-3 py-2 text-xs text-rose-300">Cancel</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
