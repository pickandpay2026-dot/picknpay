"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";
import { formatCents } from "@/lib/money";

export default function MerchantOrdersPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedLoading, setSelectedLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    authApi.merchantOrders(token, { signal: controller.signal, search })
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
  }, [search, token]);

  async function updateStatus(item, status) {
    setError("");
    setFeedback("");
    try {
      await authApi.updateMerchantOrderItem(token, item.id, status);
      setFeedback("Order item updated.");
      const response = await authApi.merchantOrders(token, { search });
      setOrders(response.data || []);
      if (selectedOrder?.id) {
        const detail = await authApi.merchantOrder(token, selectedOrder.id);
        setSelectedOrder({ ...detail.data, items: detail.items || [] });
      }
    } catch (requestError) {
      setError(requestError.data?.message || "Order item could not be updated.");
    }
  }

  async function openOrder(orderId) {
    if (selectedOrder?.id === orderId) {
      setSelectedOrder(null);
      return;
    }
    setSelectedLoading(true);
    setError("");
    try {
      const response = await authApi.merchantOrder(token, orderId);
      setSelectedOrder({ ...response.data, items: response.items || [] });
    } catch (requestError) {
      setError(requestError.data?.message || "Order details could not be loaded.");
    } finally {
      setSelectedLoading(false);
    }
  }

  function submitSearch(event) {
    event.preventDefault();
    setSearch(searchInput.trim().replace(/^#/, ""));
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Merchant workspace</p>
        <h1 className="mt-2 text-2xl font-bold">Orders</h1>
      </header>
      <form onSubmit={submitSearch} className="flex flex-wrap gap-2 rounded-2xl border border-border bg-surface p-4">
        <label className="sr-only" htmlFor="merchant-order-search">Search by parent order or merchant order ID</label>
        <input id="merchant-order-search" type="search" inputMode="numeric" pattern="#?[0-9]*" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Parent or merchant order ID" className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface-raised px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus" />
        <button type="submit" className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white focus-visible:ring-2 focus-visible:ring-focus">Search</button>
        {search && <button type="button" onClick={() => { setSearchInput(""); setSearch(""); }} className="min-h-11 rounded-xl border border-border px-4 text-sm font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus">Clear</button>}
      </form>
      {feedback && <p role="status" className="rounded-xl border border-success/25 bg-success/10 p-3 text-sm text-success">{feedback}</p>}
      {error && <p role="alert" className="rounded-xl border border-danger/30 bg-surface p-3 text-sm text-danger">{error}</p>}
      {loading ? (
        <p className="text-sm text-muted">Loading orders...</p>
      ) : orders.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-sm text-muted">{search ? "No merchant orders match that ID." : "No orders for this merchant."}</p>
      ) : (
        <section className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="rounded-2xl border border-border bg-surface p-4">
              <p className="font-semibold">Merchant order #{order.id} · Parent order #{order.order_id} · <span className="capitalize text-muted">{order.status === "completed" ? "Ready for delivery" : order.status}</span></p>
              <p className="mt-2 text-xs text-muted">
                Payment: <span className="capitalize text-ink">{order.latest_payment?.status || "not started"}</span>
              </p>
              <button type="button" onClick={() => openOrder(order.id)} className="mt-3 min-h-11 rounded-lg border border-border px-4 text-sm font-semibold text-ink hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-focus">
                {selectedOrder?.id === order.id ? "Hide details" : "View details"}
              </button>
              {selectedOrder?.id === order.id && (
                <section className="mt-3 rounded-xl border border-border bg-surface-raised p-4 text-sm" aria-label={`Delivery details for order ${order.id}`}>
                  <p className="font-semibold text-ink">Merchant order #{selectedOrder.id} · Parent order #{selectedOrder.order_id}</p>
                  <p className="text-xs uppercase tracking-[0.16em] text-muted">Delivery</p>
                  {selectedLoading ? (
                    <p className="mt-2 text-muted">Loading details...</p>
                  ) : (
                    <>
                      {selectedOrder.delivery_name && <p className="mt-2 font-semibold">{selectedOrder.delivery_name}</p>}
                      {selectedOrder.delivery_phone && <p className="text-muted">{selectedOrder.delivery_phone}</p>}
                      {(selectedOrder.delivery_address || selectedOrder.delivery_city) && (
                        <p className="text-muted">{selectedOrder.delivery_address}{selectedOrder.delivery_address && selectedOrder.delivery_city ? ", " : ""}{selectedOrder.delivery_city}</p>
                      )}
                      {selectedOrder.delivery_notes && <p className="mt-2 text-muted">Note: {selectedOrder.delivery_notes}</p>}
                      {selectedOrder.delivery && <p className="mt-2 font-medium text-ink">Delivery: <span className="capitalize">{selectedOrder.delivery.status.replaceAll("_", " ")}</span>{selectedOrder.delivery.rider ? ` · Rider ${selectedOrder.delivery.rider.name}` : ""}</p>}
                    </>
                  )}
                </section>
              )}
              <div className="mt-3 space-y-2">
                {order.items.map((item) => (
                  <div key={item.id} className="flex flex-col gap-3 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold">{item.product_name}</p>
                      <p className="text-xs text-muted">{item.quantity} × {formatCents(item.unit_price_cents)} · {item.status}</p>
                    </div>
                    {item.status === "pending" && (
                      <button type="button" onClick={() => updateStatus(item, "confirmed")} className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">Confirm</button>
                    )}
                    {item.status === "confirmed" && (
                      <div className="flex gap-2">
                        <button type="button" onClick={() => updateStatus(item, "completed")} className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">Complete</button>
                        <button type="button" onClick={() => updateStatus(item, "cancelled")} className="min-h-11 rounded-lg border border-danger/40 px-4 text-sm font-semibold text-danger hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-focus">Cancel</button>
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
