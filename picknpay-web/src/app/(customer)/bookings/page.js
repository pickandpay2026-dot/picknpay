"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { authApi } from "@/lib/api";
import { useAuth } from "@/lib/AuthContext";
import { formatCents } from "@/lib/money";

function formatAppointmentTime(value) {
  return value ? new Intl.DateTimeFormat("en-KE", {
    timeZone: "Africa/Nairobi",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value)) : "Time unavailable";
}

function canCancel(booking) {
  if (booking.status === "pending") return true;
  return booking.status === "confirmed"
    && new Date(booking.slot?.starts_at).getTime() - Date.now() >= 24 * 60 * 60 * 1000;
}

export default function CustomerBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const load = useCallback(async (signal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await authApi.serviceBookings(token, { page }, { signal });
      setBookings(response.data || []);
      setMeta(response.meta || { current_page: 1, last_page: 1, total: 0 });
    } catch (requestError) {
      if (!signal?.aborted) setError(requestError.data?.message || "Appointment history could not be loaded.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => load(controller.signal));
    return () => controller.abort();
  }, [load]);

  async function cancelBooking(booking) {
    if (!window.confirm("Cancel this appointment request?")) return;
    setSavingId(booking.id);
    setError("");
    setFeedback("");
    try {
      const response = await authApi.cancelServiceBooking(token, booking.id);
      setFeedback(response.message || "Appointment cancelled.");
      await load(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "This appointment could not be cancelled.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <header className="shopping-surface rounded-2xl border p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Customer account</p>
        <h1 className="mt-2 text-2xl font-bold text-ink">Appointments</h1>
        <p className="mt-2 text-sm leading-6 text-muted">Requests remain pending until the provider confirms them. Confirmed appointments can be cancelled up to 24 hours before their start time.</p>
      </header>

      {feedback && <p role="status" className="rounded-xl border border-success/25 bg-success/10 p-4 text-sm text-success">{feedback}</p>}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger">
          <p>{error}</p>
          <button type="button" onClick={() => load(new AbortController().signal)} className="min-h-10 rounded-lg border border-border px-3 font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus">Try again</button>
        </div>
      )}

      {loading ? (
        <p role="status" className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">Loading appointments...</p>
      ) : bookings.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <h2 className="font-semibold text-ink">No appointments yet</h2>
          <p className="mt-2 text-sm text-muted">Browse available services and request a provider time slot.</p>
          <Link href="/services" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white">Browse services</Link>
        </section>
      ) : (
        <section className="space-y-3" aria-label="Appointment history">
          {bookings.map((booking) => (
            <article key={booking.id} className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-ink">{booking.service_name}</h2>
                    <span className="rounded-full border border-brand/25 px-2.5 py-1 text-xs capitalize text-brand">{String(booking.status).replaceAll("_", " ")}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">Provider: {booking.provider?.display_name || "Service provider"}</p>
                </div>
                <p className="font-semibold text-ink">{formatCents(booking.price_cents)}</p>
              </div>
              <p className="text-sm text-muted">{formatAppointmentTime(booking.slot?.starts_at)} – {formatAppointmentTime(booking.slot?.ends_at)} · {booking.duration_minutes} minutes</p>
              {booking.customer_notes && <p className="rounded-xl bg-surface-raised p-3 text-sm text-muted">Your note: {booking.customer_notes}</p>}
              {booking.provider_notes && <p className="rounded-xl border border-border p-3 text-sm text-muted">Provider note: {booking.provider_notes}</p>}
              {booking.status === "pending" && <p role="status" className="text-sm text-warning">Waiting for the provider to confirm this request.</p>}
              <div className="flex flex-wrap gap-2">
                <Link href={`/services/${booking.service_id}`} className="inline-flex min-h-10 items-center rounded-lg border border-border px-3 text-sm font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus">View service</Link>
                {canCancel(booking) && <button type="button" disabled={savingId === booking.id} onClick={() => cancelBooking(booking)} className="min-h-10 rounded-lg border border-danger/35 px-3 text-sm font-semibold text-danger disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-focus">{savingId === booking.id ? "Cancelling..." : "Cancel appointment"}</button>}
              </div>
              {booking.status_histories?.length > 0 && (
                <details className="border-t border-border pt-3 text-sm text-muted">
                  <summary className="cursor-pointer font-semibold text-ink">Status history</summary>
                  <ol className="mt-3 space-y-2">
                    {booking.status_histories.map((history) => <li key={history.id}>{String(history.to_status).replaceAll("_", " ")} · {new Date(history.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" })}{history.notes ? ` · ${history.notes}` : ""}</li>)}
                  </ol>
                </details>
              )}
            </article>
          ))}
          <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
            <button type="button" disabled={loading || page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="min-h-10 rounded-lg border border-border px-3 text-sm font-semibold text-ink disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-focus">Previous</button>
            <span className="text-xs text-muted">Page {meta.current_page} / {meta.last_page} · {meta.total} appointments</span>
            <button type="button" disabled={loading || page >= meta.last_page} onClick={() => setPage((current) => current + 1)} className="min-h-10 rounded-lg border border-border px-3 text-sm font-semibold text-ink disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-focus">Next</button>
          </div>
        </section>
      )}
    </div>
  );
}
