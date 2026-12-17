"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

export default function AdminDeliveriesPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [riders, setRiders] = useState([]);
  const [selection, setSelection] = useState({});
  const [filter, setFilter] = useState("active");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const refresh = useCallback(async (signal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [orderResult, deliveryResult, riderResult] = await Promise.all([
        authApi.adminEligibleDeliveryOrders(token, { signal }),
        authApi.adminDeliveries(token, filter === "all" ? {} : { status: filter }, { signal }),
        authApi.adminAvailableRiders(token, { signal }),
      ]);
      setOrders(orderResult.data || []);
      setDeliveries(deliveryResult.data || []);
      setRiders(riderResult.data || []);
      setSelection((current) => {
        const next = { ...current };
        (orderResult.data || []).forEach((order) => {
          if (!Object.prototype.hasOwnProperty.call(next, order.id)) {
            const preferred = (riderResult.data || []).find((rider) => rider.id === order.preferred_rider?.id);
            next[order.id] = preferred ? String(preferred.id) : "";
          }
        });
        return next;
      });
    } catch (requestError) {
      if (!signal?.aborted) setError(requestError.data?.message || "Delivery operations could not be loaded.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [filter, token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => refresh(controller.signal));
    return () => controller.abort();
  }, [refresh]);

  async function runAction(action, message) {
    setError("");
    setFeedback("");
    try {
      await action();
      setFeedback(message);
      await refresh();
    } catch (requestError) {
      setError(requestError.data?.message || "The delivery action could not be completed.");
    }
  }

  return (
    <div className="space-y-6">
      <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Administration</p><h1 className="mt-2 text-2xl font-bold">Delivery operations</h1></header>
      {feedback && <p role="status" className="rounded-xl border border-success/25 bg-success/10 p-3 text-sm text-success">{feedback}</p>}
      {error && <p role="alert" className="rounded-xl border border-danger/30 bg-surface p-3 text-sm text-danger">{error}</p>}
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">Orders ready for delivery</h2>
        {loading ? <p role="status" className="text-sm text-muted">Loading eligible orders...</p> : orders.length === 0 ? <p className="text-sm text-muted">No eligible orders awaiting assignment.</p> : orders.map((order) => (
          <article key={order.id} className="flex flex-col gap-3 rounded-xl border border-border bg-surface-raised p-3 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-semibold">Order #{order.id} · {order.customer?.name}</p><p className="text-sm text-muted">{order.delivery_address}, {order.delivery_city} · Payment successful · {order.items?.length || 0} item(s)</p>{order.preferred_rider && <p className="mt-1 text-xs text-brand">Customer preference: {order.preferred_rider.full_name} · rechecked at assignment</p>}</div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <select aria-label={`Rider for order ${order.id}`} value={selection[order.id] ?? ""} onChange={(event) => setSelection((old) => ({ ...old, [order.id]: event.target.value }))} className="min-h-11 rounded-lg border border-border bg-surface px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus">
                <option value="">Choose available rider</option>{riders.map((rider) => <option key={rider.id} value={rider.id}>{rider.full_name} · {rider.vehicle_type}</option>)}
              </select>
              <button type="button" disabled={!selection[order.id]} onClick={() => runAction(() => authApi.assignDelivery(token, order.id, Number(selection[order.id])), `Rider assigned to order #${order.id}.`)} className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-focus">Assign</button>
            </div>
          </article>
        ))}
      </section>
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Delivery tracking</h2><label className="text-sm text-muted">Filter <select value={filter} onChange={(event) => setFilter(event.target.value)} className="ml-2 min-h-11 rounded-lg border border-border bg-surface-raised px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus"><option value="active">Active</option><option value="all">All</option><option value="delivered">Delivered</option><option value="failed">Failed</option><option value="cancelled">Cancelled</option></select></label></div>
        {loading ? <p role="status" className="text-sm text-muted">Loading deliveries...</p> : deliveries.length === 0 ? <p className="text-sm text-muted">No deliveries match this filter.</p> : deliveries.map((delivery) => (
          <article key={delivery.id} className="space-y-3 rounded-xl border border-border bg-surface-raised p-3">
            <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">Order #{delivery.order?.id} · {delivery.order?.delivery_name}</p><p className="text-sm text-muted">{delivery.order?.delivery_address}, {delivery.order?.delivery_city} · Rider: {delivery.rider?.full_name || "Unassigned"}</p></div><span className="rounded-full border border-aqua/20 px-3 py-1 text-xs capitalize text-aqua">{delivery.status.replaceAll("_", " ")}</span></div>
            {delivery.reason && <p className="text-sm text-rose-300">Reason: {delivery.reason}</p>}
            <ol aria-label={`History for delivery ${delivery.id}`} className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">{delivery.history?.map((entry) => <li key={entry.id} className="capitalize">{entry.to_status.replaceAll("_", " ")} · {entry.actor || "System"}</li>)}</ol>
            {!["picked_up", "out_for_delivery", "delivered"].includes(delivery.status) && <div className="flex flex-wrap gap-2"><select aria-label={`Replacement rider for order ${delivery.order?.id}`} value={selection[`d${delivery.id}`] || ""} onChange={(event) => setSelection((old) => ({ ...old, [`d${delivery.id}`]: event.target.value }))} className="rounded-lg border border-white/10 bg-[#15151d] px-3 py-2 text-sm"><option value="">Choose rider to reassign</option>{riders.map((rider) => <option key={rider.id} value={rider.id}>{rider.full_name}</option>)}</select><button type="button" disabled={!selection[`d${delivery.id}`]} onClick={() => runAction(() => authApi.reassignDelivery(token, delivery.id, { rider_id: Number(selection[`d${delivery.id}`]), reason: "Administrator reassignment" }), `Delivery #${delivery.id} reassigned.`)} className="rounded-lg border border-brand/30 px-3 py-2 text-sm text-brand disabled:opacity-40">Reassign</button>{["assigned", "accepted"].includes(delivery.status) && <button type="button" onClick={() => runAction(() => authApi.cancelDelivery(token, delivery.id, { reason: "Cancelled by administrator" }), `Delivery #${delivery.id} cancelled.`)} className="rounded-lg border border-rose-400/20 px-3 py-2 text-sm text-rose-300">Cancel</button>}</div>}
          </article>
        ))}
      </section>
    </div>
  );
}
