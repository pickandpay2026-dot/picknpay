"use client";

import { use, useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Skeleton from "@/components/ui/Skeleton";

function formatCents(cents) {
  return `KSh ${(Number(cents || 0) / 100).toLocaleString("en-KE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function readableStatus(value) {
  return String(value || "unknown").replaceAll("_", " ");
}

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
    if (!token) return undefined;
    const controller = new AbortController();
    authApi.customerOrder(token, id, { signal: controller.signal })
      .then((response) => {
        setOrder(response.data);
        if (response.data.delivery_phone) setPhone(response.data.delivery_phone);
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(requestError.data?.message || "Order could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, id]);

  async function initiatePayment() {
    setPaying(true);
    setError("");
    try {
      const response = await authApi.initiateOrderPayment(token, id, { phone });
      setOrder((current) => ({ ...current, payments: [response.data, ...(current.payments || [])] }));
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
    if (typeof window !== "undefined" && !window.confirm("Cancel this order and restore its available stock?")) return;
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

  if (loading) {
    return (
      <div className="shopping-page grid gap-4 pb-20 lg:grid-cols-[minmax(0,1fr)_360px]" role="status" aria-label="Loading order">
        <Skeleton className="h-72" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="shopping-page rounded-2xl border border-danger/30 bg-surface p-5" role="alert">
        <h1 className="text-xl font-bold text-ink">Order unavailable</h1>
        <p className="mt-2 text-sm text-danger">{error || "Order not found."}</p>
      </div>
    );
  }

  const payments = order.payments || [];
  const payment = payments.find((item) => item.status === "successful")
    || payments.find((item) => item.status === "processing")
    || payments.find((item) => item.status === "pending")
    || payments.find((item) => item.status)
    || null;
  const paymentInFlight = payment && ["pending", "processing"].includes(payment.status);
  const paymentBlocksCancellation = paymentInFlight || payment?.status === "successful";
  const canPay = ["pending", "confirmed"].includes(order.status)
    && !["processing", "pending", "successful"].includes(payment?.status);
  const deliveryStatus = ({
    assigned: "Rider assigned",
    accepted: "Rider accepted",
    rejected: "Assignment declined",
    picked_up: "Order collected",
    out_for_delivery: "Out for delivery",
    delivered: "Delivered",
    failed: "Delivery unsuccessful",
    cancelled: "Delivery cancelled",
  })[order.delivery?.status] || readableStatus(order.delivery?.status);

  return (
    <div className="shopping-page space-y-5 pb-20">
      <header className="shopping-surface rounded-2xl border p-5 shadow-sm sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Order details</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-bold text-ink">Order #{order.id}</h1>
          <Badge>{order.status === "completed" ? "Ready for delivery" : readableStatus(order.status)}</Badge>
        </div>
        <p className="mt-2 text-sm text-muted">Placed {new Date(order.created_at).toLocaleDateString("en-KE")}</p>
      </header>

      {error && <p role="alert" className="rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger">{error}</p>}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <section className="shopping-surface rounded-2xl border p-5 shadow-sm" aria-label="Ordered items">
            <h2 className="text-lg font-bold text-ink">Items</h2>
            {order.items?.length ? (
              <ul className="mt-3 divide-y divide-border">
                {order.items.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-1 last:pb-1">
                    <div>
                      <p className="font-semibold text-ink">{item.product_name}</p>
                      <p className="mt-1 text-sm text-muted">Quantity: {item.quantity}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-ink">{formatCents(item.line_total_cents)}</p>
                      <p className="mt-1 text-xs capitalize text-muted">{readableStatus(item.status)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm text-muted">No item details are available.</p>}
          </section>

          <section className="shopping-surface rounded-2xl border p-5 shadow-sm" aria-label="Delivery tracking">
            <h2 className="text-lg font-bold text-ink">Delivery tracking</h2>
            {!order.delivery ? (
              <p className="mt-2 text-sm text-muted">{order.status === "completed" ? "Ready for collection. Rider assignment is pending." : "Tracking appears when the order is ready."}</p>
            ) : (
              <>
                <p className="mt-2 font-semibold capitalize text-ink">{deliveryStatus}</p>
                {order.delivery.rider && <p className="mt-1 text-sm text-muted">{order.delivery.rider.name} · {order.delivery.rider.vehicle_type}</p>}
                {order.delivery.reason && <p className="mt-1 text-sm text-muted">{order.delivery.reason}</p>}
                {order.delivery.history?.length > 0 && (
                  <ol className="mt-4 space-y-3 border-l-2 border-brand/20 pl-4 text-sm text-muted">
                    {order.delivery.history.map((event, index) => (
                      <li key={event.id || `${event.status}-${event.created_at}-${index}`} className="capitalize">
                        {readableStatus(event.status)} · {new Date(event.created_at).toLocaleString("en-KE")}
                      </li>
                    ))}
                  </ol>
                )}
              </>
            )}
          </section>

          {(order.delivery_name || order.delivery_address) && (
            <section className="shopping-surface rounded-2xl border p-5 shadow-sm" aria-label="Delivery details">
              <h2 className="text-lg font-bold text-ink">Delivery details</h2>
              {order.delivery_name && <p className="mt-2 font-medium text-ink">{order.delivery_name}</p>}
              {order.delivery_phone && <p className="mt-1 text-sm text-muted">{order.delivery_phone}</p>}
              {(order.delivery_address || order.delivery_city) && (
                <p className="mt-1 text-sm text-muted">{order.delivery_address}{order.delivery_address && order.delivery_city ? ", " : ""}{order.delivery_city}</p>
              )}
              {order.delivery_notes && <p className="mt-2 text-sm text-muted">Note: {order.delivery_notes}</p>}
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-40">
          <section className="shopping-surface rounded-2xl border p-5 shadow-sm" aria-label="Payment">
            <h2 className="text-lg font-bold text-ink">M-PESA payment</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Subtotal</dt><dd className="font-semibold text-ink">{formatCents(order.subtotal_cents ?? order.total_cents)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Delivery fee</dt><dd className="text-right text-muted">Not included</dd></div>
              <div className="flex justify-between gap-3 border-t border-border pt-3 text-base"><dt className="font-semibold text-ink">Amount due</dt><dd className="font-bold text-ink">{formatCents(order.total_cents)}</dd></div>
            </dl>
            <p className="mt-3 text-xs leading-5 text-muted">The current order total does not include a delivery fee.</p>

            {payment ? (
              <div className="mt-4 rounded-xl bg-surface-raised p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Payment status</p>
                <p className="mt-1 text-lg font-bold capitalize text-ink">{payment.status === "timed_out" ? "Pending reconciliation" : readableStatus(payment.status)}</p>
                {payment.mpesa_receipt_number && <p className="mt-2 text-sm text-muted">Receipt: {payment.mpesa_receipt_number}</p>}
                {payment.result_description && <p className="mt-2 text-sm text-muted">{payment.result_description}</p>}
                {paymentInFlight && (
                  payment.reconciliation_available ? (
                    <Button type="button" variant="secondary" disabled={reconciling} onClick={() => reconcilePayment(payment)} className="mt-3 w-full">
                      {reconciling ? "Checking status..." : "Check payment status"}
                    </Button>
                  ) : (
                    <p role="status" className="mt-3 rounded-lg border border-warning/30 p-3 text-sm text-warning">The provider has not returned a payment reference. Do not retry this payment; contact support to confirm its status.</p>
                  )
                )}
              </div>
            ) : <p className="mt-3 text-sm text-muted">No verified payment is recorded for this order.</p>}

            {canPay && (
              <div className="mt-4 space-y-3">
                <label className="block text-sm font-medium text-ink" htmlFor="mpesa-phone">M-PESA phone</label>
                <input id="mpesa-phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={32} className="min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-ink outline-none focus-visible:ring-2 focus-visible:ring-focus" />
                <Button type="button" disabled={paying || !phone.trim()} onClick={initiatePayment} className="w-full">
                  {paying ? "Starting payment..." : "Pay with M-PESA"}
                </Button>
              </div>
            )}
          </section>

          {["pending", "confirmed"].includes(order.status) && (
            <section className="shopping-surface rounded-2xl border p-5 shadow-sm">
              <Button type="button" variant="secondary" disabled={cancelling || paymentBlocksCancellation} onClick={cancelOrder} className="w-full text-danger">
                {cancelling ? "Cancelling..." : paymentBlocksCancellation ? "Cancellation unavailable" : "Cancel order"}
              </Button>
              {paymentBlocksCancellation && <p className="mt-2 text-xs leading-5 text-muted">An active or successful payment must be resolved before this order can be cancelled.</p>}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
