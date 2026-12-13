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
    return <p role="status" className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">Loading rider dashboard...</p>;
  }

  if (error) {
    return (
      <section role="alert" className="space-y-4 rounded-2xl border border-rose-400/20 bg-rose-400/10 p-6">
        <p className="text-sm text-rose-300">{error}</p>
        <button
          type="button"
          onClick={() => {
            const controller = new AbortController();
            loadDashboard(controller.signal);
          }}
          className="rounded-xl border border-border px-4 py-2 text-sm font-semibold text-ink"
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
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-aqua">Rider workspace</p>
        <h1 className="mt-2 text-2xl font-bold">Delivery dashboard</h1>
      </header>

      {feedback && <p role="status" className="rounded-xl border border-aqua/20 bg-aqua/10 px-4 py-3 text-sm text-aqua">{feedback}</p>}

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5">
          <p className="text-xs uppercase tracking-wider text-muted">Application status</p>
          <p className="mt-2 text-2xl font-bold capitalize text-aqua">{application?.status}</p>
          <dl className="mt-4 space-y-2 text-sm">
            <div><dt className="text-muted">Applicant</dt><dd className="mt-1 font-semibold">{application?.full_name}</dd></div>
            <div><dt className="text-muted">Vehicle</dt><dd className="mt-1 font-semibold capitalize">{application?.vehicle_type}</dd></div>
            <div><dt className="text-muted">Phone</dt><dd className="mt-1 font-semibold">{application?.phone}</dd></div>
          </dl>
        </article>

        <article className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5">
          <p className="text-xs uppercase tracking-wider text-muted">Availability</p>
          <p className="mt-2 text-2xl font-bold capitalize">{dashboard?.availability}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {availabilityOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => changeAvailability(option.value)}
                className={`h-10 rounded-xl border px-3 text-sm font-semibold ${
                  dashboard?.availability === option.value
                    ? "border-brand/40 bg-brand/15 text-brand"
                    : "border-white/10 text-muted"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </article>
      </section>
      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
        <h2 className="text-lg font-semibold">Assigned deliveries</h2>
        {deliveries.length === 0 ? <p className="text-sm text-muted">No deliveries in your assignment history.</p> : deliveries.map((delivery) => (
          <article key={delivery.id} className="space-y-3 rounded-xl border border-white/[0.08] p-4">
            <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">Order #{delivery.order?.id} · {delivery.order?.delivery_name}</p><p className="text-sm text-muted">{delivery.order?.delivery_phone} · {delivery.order?.delivery_address}, {delivery.order?.delivery_city}</p><p className="text-xs text-muted">{delivery.order?.items?.map((item) => `${item.quantity} × ${item.product_name}`).join(", ")}</p></div><span className="rounded-full border border-aqua/20 px-3 py-1 text-xs capitalize text-aqua">{delivery.status.replaceAll("_", " ")}</span></div>
            {delivery.reason && <p className="text-sm text-rose-300">Reason: {delivery.reason}</p>}
            <div className="flex flex-wrap gap-2">
              {delivery.status === "assigned" && <><button type="button" onClick={() => updateDelivery(delivery, "accepted")} className="rounded-lg border border-aqua/20 px-3 py-2 text-xs text-aqua">Accept</button><button type="button" onClick={() => updateDelivery(delivery, "rejected")} className="rounded-lg border border-rose-400/20 px-3 py-2 text-xs text-rose-300">Reject</button></>}
              {delivery.status === "accepted" && <button type="button" onClick={() => updateDelivery(delivery, "picked_up")} className="rounded-lg border border-aqua/20 px-3 py-2 text-xs text-aqua">Confirm collection</button>}
              {delivery.status === "picked_up" && <button type="button" onClick={() => updateDelivery(delivery, "out_for_delivery")} className="rounded-lg border border-aqua/20 px-3 py-2 text-xs text-aqua">Start delivery</button>}
              {["accepted", "picked_up", "out_for_delivery"].includes(delivery.status) && <button type="button" onClick={() => updateDelivery(delivery, "failed")} className="rounded-lg border border-rose-400/20 px-3 py-2 text-xs text-rose-300">Report failed attempt</button>}
              {delivery.status === "out_for_delivery" && <button type="button" onClick={() => updateDelivery(delivery, "delivered")} className="rounded-lg border border-brand/30 bg-brand/15 px-3 py-2 text-xs text-brand">Mark delivered</button>}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
