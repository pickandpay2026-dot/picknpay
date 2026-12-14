"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

const availabilityOptions = [
  { value: "offline", label: "Offline" },
  { value: "available", label: "Available" },
  { value: "busy", label: "Busy" },
];

export default function RiderDashboardPage() {
  const { token } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadDashboard = useCallback(async (signal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [response, deliveryResponse] = await Promise.all([
        authApi.riderDashboard(token, { signal }),
        authApi.riderDeliveries(token, { signal }),
      ]);
      setDashboard(response.data);
      setDeliveries(deliveryResponse.data || []);
    } catch (requestError) {
      if (!signal?.aborted) {
        setError(requestError.data?.message || "Rider dashboard could not be loaded.");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => loadDashboard(controller.signal));
    return () => controller.abort();
  }, [loadDashboard]);

  async function changeAvailability(availability) {
    setError("");
    setFeedback("");
    try {
      const response = await authApi.updateRiderAvailability(token, availability);
      setDashboard(response.data);
      setFeedback("Availability updated.");
    } catch (requestError) {
      setError(requestError.data?.message || "Availability could not be updated.");
    }
  }

  async function updateDelivery(delivery, status) {
    const reason = ["rejected", "failed"].includes(status) ? window.prompt("Please provide a reason:") : "";
    if (["rejected", "failed"].includes(status) && !reason?.trim()) return;
    setError("");
    try {
      await authApi.updateRiderDelivery(token, delivery.id, status, reason);
      setFeedback(`Delivery marked ${status.replaceAll("_", " ")}.`);
      const controller = new AbortController();
      await loadDashboard(controller.signal);
    } catch (requestError) {
      setError(requestError.data?.message || "Delivery status could not be updated.");
    }
  }

  if (loading) {
    return <p role="status" className="rounded-2xl border border-border bg-surface p-6 text-base text-muted">Loading rider dashboard...</p>;
  }

  if (error) {
    return (
      <section role="alert" className="space-y-4 rounded-2xl border border-danger/30 bg-surface p-5">
        <p className="text-base font-medium text-danger">{error}</p>
        <button
          type="button"
          onClick={() => {
            const controller = new AbortController();
            loadDashboard(controller.signal);
          }}
          className="min-h-12 rounded-xl border border-border px-5 text-base font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus"
        >
          Try again
        </button>
      </section>
    );
  }

  const application = dashboard?.application;

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Rider workspace</p>
        <h1 className="mt-1 text-3xl font-bold">Deliveries</h1>
      </header>

      {feedback && <p role="status" className="rounded-xl border border-success/25 bg-success/10 px-4 py-3 text-base font-medium text-success">{feedback}</p>}

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-xs uppercase tracking-wider text-muted">Application status</p>
          <p className="mt-2 text-2xl font-bold capitalize text-ink">{application?.status || "Unavailable"}</p>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted">Applicant</dt><dd className="mt-1 font-semibold text-ink">{application?.full_name || "-"}</dd></div>
            <div><dt className="text-muted">Vehicle</dt><dd className="mt-1 font-semibold capitalize text-ink">{application?.vehicle_type || "-"}</dd></div>
            <div><dt className="text-muted">Phone</dt><dd className="mt-1 font-semibold text-ink">{application?.phone || "-"}</dd></div>
          </dl>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-xs uppercase tracking-wider text-muted">Availability</p>
          <p className="mt-2 text-2xl font-bold capitalize text-ink">{dashboard?.availability || "Unavailable"}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {availabilityOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={dashboard?.availability === option.value}
                onClick={() => changeAvailability(option.value)}
                className={`min-h-12 rounded-xl border px-4 text-base font-semibold focus-visible:ring-2 focus-visible:ring-focus ${
                  dashboard?.availability === option.value
                    ? "border-brand bg-brand text-white"
                    : "border-border bg-surface text-ink hover:bg-surface-raised"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </article>
      </section>
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><p className="text-xs font-semibold uppercase tracking-wider text-muted">Current work</p><h2 className="mt-1 text-xl font-bold text-ink">Assigned deliveries</h2></div>
          <p className="text-sm text-muted">{deliveries.length} {deliveries.length === 1 ? "delivery" : "deliveries"}</p>
        </div>
        {deliveries.length === 0 ? <p className="rounded-2xl border border-border bg-surface p-5 text-base text-muted">No deliveries in your assignment history.</p> : deliveries.map((delivery) => (
          <article key={delivery.id} className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-lg font-bold text-ink">Order #{delivery.order?.id} · {delivery.order?.delivery_name || "Customer"}</p>
                <p className="mt-2 break-words text-base font-medium text-ink">{delivery.order?.delivery_phone || "Phone unavailable"}</p>
                <p className="mt-1 text-sm text-muted">{delivery.order?.delivery_address}{delivery.order?.delivery_address && delivery.order?.delivery_city ? ", " : ""}{delivery.order?.delivery_city}</p>
                <p className="mt-2 text-sm text-muted">{delivery.order?.items?.map((item) => `${item.quantity} × ${item.product_name}`).join(", ")}</p>
              </div>
              <span className="inline-flex min-h-10 w-fit items-center rounded-full border border-brand/30 bg-brand/10 px-4 text-sm font-bold capitalize text-brand">{delivery.status.replaceAll("_", " ")}</span>
            </div>
            {delivery.reason && <p className="rounded-xl border border-danger/30 bg-surface-raised p-3 text-sm font-medium text-danger">Reason: {delivery.reason}</p>}
            {(delivery.status === "assigned" || ["accepted", "picked_up", "out_for_delivery"].includes(delivery.status)) && (
              <div className="grid gap-2 border-t border-border pt-4 sm:flex sm:flex-wrap">
                {delivery.status === "assigned" && <button type="button" onClick={() => updateDelivery(delivery, "accepted")} className="min-h-14 rounded-xl bg-brand px-5 text-base font-bold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">Accept delivery</button>}
                {delivery.status === "accepted" && <button type="button" onClick={() => updateDelivery(delivery, "picked_up")} className="min-h-14 rounded-xl bg-brand px-5 text-base font-bold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">Confirm collection</button>}
                {delivery.status === "picked_up" && <button type="button" onClick={() => updateDelivery(delivery, "out_for_delivery")} className="min-h-14 rounded-xl bg-brand px-5 text-base font-bold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">Start delivery</button>}
                {delivery.status === "out_for_delivery" && <button type="button" onClick={() => updateDelivery(delivery, "delivered")} className="min-h-14 rounded-xl bg-brand px-5 text-base font-bold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">Mark delivered</button>}
                {delivery.status === "assigned" && <button type="button" onClick={() => updateDelivery(delivery, "rejected")} className="min-h-14 rounded-xl border border-danger/40 px-5 text-base font-semibold text-danger hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-focus">Reject</button>}
                {["accepted", "picked_up", "out_for_delivery"].includes(delivery.status) && <button type="button" onClick={() => updateDelivery(delivery, "failed")} className="min-h-14 rounded-xl border border-danger/40 px-5 text-base font-semibold text-danger hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-focus">Report failed attempt</button>}
              </div>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
