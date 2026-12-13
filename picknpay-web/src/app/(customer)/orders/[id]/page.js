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
  const [cancelling, setCancelling] = useState(false);
  const [phone, setPhone] = useState("");
  const [paying, setPaying] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    authApi.customerOrder(token, id, { signal: controller.signal })
      .then((response) => {
        setOrder(response.data);
        if (response.data.delivery_phone) {
          setPhone(response.data.delivery_phone);
        }
      })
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

  async function initiatePayment() {
    setPaying(true);
    setError("");
    try {
      const response = await authApi.initiateOrderPayment(token, id, { phone });
      setOrder((current) => ({
        ...current,
        payments: [response.data, ...(current.payments || [])],
      }));
    } catch (requestError) {
      setError(requestError.data?.message || "Payment could not be initiated.");
    } finally {
      setPaying(false);
    }
  }

  async function reconcilePayment(payment) {
    setReconciling(true);
    setError("");
    try {
      const response = await authApi.reconcilePayment(token, payment.id);
      setOrder((current) => ({
        ...current,
        payments: (current.payments || []).map((item) => item.id === payment.id ? response.data : item),
      }));
    } catch (requestError) {
      setError(requestError.data?.message || "Payment could not be reconciled.");
    } finally {
      setReconciling(false);
    }
  }

  async function cancelOrder() {
    if (typeof window !== "undefined" && !window.confirm("Cancel this order and restore its available stock?")) {
      return;
    }
    setCancelling(true);
    setError("");
    try {
      const response = await authApi.cancelCustomerOrder(token, id);
      setOrder(response.data);
    } catch (requestError) {
      setError(requestError.data?.message || "The order could not be cancelled.");
    } finally {
      setCancelling(false);
    }
  }

  if (loading) return <p className="p-6 text-sm text-muted">Loading order...</p>;
  if (!order) return <p role={error ? "alert" : undefined} className="rounded-xl border border-rose-400/20 p-4 text-sm text-rose-300">{error || "Order not found."}</p>;

  const payment = (order.payments || []).find((item) => item.status === "successful")
    || (order.payments || []).find((item) => item.status === "processing")
    || (order.payments || []).find((item) => item.status === "pending")
    || (order.payments || []).find((item) => item.status)
    || null;
  const paymentInFlight = payment && ["pending", "processing"].includes(payment.status);
  const paymentBlocksCancellation = paymentInFlight || payment?.status === "successful";

  return (
    <div className="space-y-6 pb-20">
      <div className="glass-panel rounded-3xl p-5">
        {error && <p role="alert" className="mb-4 rounded-xl border border-rose-400/20 p-4 text-sm text-rose-300">{error}</p>}
        <p className="text-xs uppercase tracking-[0.2em] text-muted">Order details</p>
        <h1 className="mt-2 text-3xl font-bold text-ink">Order #{order.id}</h1>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-black/20 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Status</p>
            <p className="mt-2 text-xl font-bold capitalize text-ink">{order.status === "completed" ? "Ready for delivery" : order.status.replaceAll("_", " ")}</p>
          </div>

          <section className="rounded-2xl border border-border bg-black/20 p-4" aria-label="Delivery tracking">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Delivery tracking</p>
            {!order.delivery ? <p className="mt-2 text-sm text-muted">{order.status === "completed" ? "Ready for collection. Rider assignment is pending." : "Delivery tracking appears when the order is ready."}</p> : <>
              <p className="mt-2 text-lg font-bold capitalize text-aqua">{({ assigned: "Rider assigned", accepted: "Rider accepted", rejected: "Assignment declined", picked_up: "Order collected", out_for_delivery: "Out for delivery", delivered: "Delivered", failed: "Delivery unsuccessful", cancelled: "Delivery cancelled" })[order.delivery.status] || order.delivery.status.replaceAll("_", " ")}</p>
              {order.delivery.rider && <p className="mt-1 text-sm text-muted">{order.delivery.rider.name} · {order.delivery.rider.vehicle_type}</p>}
              {order.delivery.reason && <p className="mt-1 text-sm text-muted">{order.delivery.reason}</p>}
              {order.delivery.history?.length > 0 && <ol className="mt-3 space-y-2 border-l border-aqua/20 pl-3 text-xs text-muted">{order.delivery.history.map((event, index) => <li key={event.id || `${event.status}-${event.created_at}-${index}`} className="capitalize">{event.status.replaceAll("_", " ")} · {new Date(event.created_at).toLocaleString()}</li>)}</ol>}
            </>}
          </section>

          {(order.delivery_name || order.delivery_address) && (
            <section className="mt-6 rounded-2xl border border-border bg-surface/70 p-4" aria-label="Delivery details">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Delivery</p>
              {order.delivery_name && <p className="mt-2 font-semibold text-ink">{order.delivery_name}</p>}
              {order.delivery_phone && <p className="mt-1 text-sm text-muted">{order.delivery_phone}</p>}
              {(order.delivery_address || order.delivery_city) && (
                <p className="mt-1 text-sm text-muted">{order.delivery_address}{order.delivery_address && order.delivery_city ? ", " : ""}{order.delivery_city}</p>
              )}
              {order.delivery_notes && <p className="mt-2 text-sm text-muted">Note: {order.delivery_notes}</p>}
            </section>
          )}

          {(() => {
            const canPay = ["pending", "confirmed"].includes(order.status) && payment?.status !== "processing" && payment?.status !== "pending" && payment?.status !== "successful";

            return (
              <section className="mt-6 rounded-2xl border border-border bg-surface/70 p-4" aria-label="Payment">
                <p className="text-xs uppercase tracking-[0.16em] text-muted">M-PESA payment</p>
                <p className="mt-2 text-sm text-muted">Amount due: <span className="font-semibold text-ink">KSh {(order.total_cents / 100).toFixed(2)}</span></p>
                {payment ? (
                  <div className="mt-3">
                    <p className="text-lg font-bold capitalize text-ink">{payment.status === "timed_out" ? "Pending reconciliation" : payment.status}</p>
                    {payment.mpesa_receipt_number && <p className="mt-1 text-sm text-muted">Receipt: {payment.mpesa_receipt_number}</p>}
                    {payment.result_description && <p className="mt-1 text-sm text-muted">{payment.result_description}</p>}
                    {(payment.status === "processing" || payment.status === "pending") && (
                      payment.reconciliation_available ? (
                        <button type="button" disabled={reconciling} onClick={() => reconcilePayment(payment)} className="mt-3 rounded-full border border-brand/30 px-4 py-2 text-sm font-semibold text-brand disabled:opacity-50">
                          {reconciling ? "Checking..." : "Check payment status"}
                        </button>
                      ) : (
                        <p role="status" className="mt-3 text-sm text-amber-700 dark:text-amber-300">The provider has not returned a payment reference. Do not retry this payment; contact support to confirm its status.</p>
                      )
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-muted">No verified payment is recorded for this order.</p>
                )}
                {canPay && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                    <label>
                      <span className="mb-1 block text-xs text-muted">M-PESA phone</span>
                      <input value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={32} className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-ink" />
                    </label>
                    <button type="button" disabled={paying} onClick={initiatePayment} className="self-end rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                      {paying ? "Initiating..." : "Pay with M-PESA"}
                    </button>
                  </div>
                )}
              </section>
            );
          })()}

          {["pending", "confirmed"].includes(order.status) && (
            <div className="mt-6">
              <button type="button" disabled={cancelling || paymentBlocksCancellation} onClick={cancelOrder} className="rounded-full border border-rose-400/30 px-4 py-2 text-sm font-semibold text-rose-300 disabled:opacity-50">
                {cancelling ? "Cancelling..." : paymentBlocksCancellation ? "Cancellation unavailable" : "Cancel order"}
              </button>
              {paymentBlocksCancellation && <p className="mt-2 text-xs text-muted">An active or successful payment must be resolved before this order can be cancelled.</p>}
            </div>
          )}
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
