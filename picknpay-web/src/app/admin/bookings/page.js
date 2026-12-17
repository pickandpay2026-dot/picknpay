"use client";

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

export default function AdminBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (signal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await authApi.adminServiceBookings(token, {
        ...(status === "all" ? {} : { status }),
        page,
      }, { signal });
      setBookings(response.data || []);
      setMeta(response.meta || { current_page: 1, last_page: 1, total: 0 });
    } catch (requestError) {
      if (!signal?.aborted) setError(requestError.data?.message || "Service bookings could not be loaded.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, status, token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => load(controller.signal));
    return () => controller.abort();
  }, [load]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Administration</p>
        <h1 className="mt-2 text-2xl font-bold text-ink">Service bookings</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">Review appointment requests, provider decisions, customer cancellations, and the recorded status history.</p>
      </header>

      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger"><p>{error}</p><button type="button" onClick={() => load(new AbortController().signal)} className="min-h-10 rounded-lg border border-border px-3 font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus">Retry</button></div>}

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-semibold text-ink">Appointment records</h2><p className="mt-1 text-sm text-muted">{meta.total} record(s) · page {meta.current_page} of {meta.last_page}</p></div>
          <label className="grid gap-1 text-xs font-semibold text-muted">Status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="min-h-11 rounded-lg border border-border bg-surface-raised px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus"><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="rejected">Rejected</option><option value="cancelled">Cancelled</option><option value="completed">Completed</option><option value="no_show">No-show</option><option value="all">All</option></select></label>
        </div>

        {loading ? <p role="status" className="rounded-xl bg-surface-raised p-5 text-sm text-muted">Loading service bookings...</p> : bookings.length === 0 ? <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted">No bookings match this status.</p> : (
          <div className="space-y-3">
            {bookings.map((booking) => (
              <article key={booking.id} className="space-y-3 rounded-xl border border-border bg-surface-raised p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-ink">{booking.service_name}</h3><span className="rounded-full border border-brand/25 px-2.5 py-1 text-xs capitalize text-brand">{String(booking.status).replaceAll("_", " ")}</span></div>
                    <p className="mt-1 text-sm text-muted">Order #{booking.id} · Provider: {booking.provider?.display_name || "Unknown"} ({booking.provider?.user?.email || ""})</p>
                    <p className="mt-1 text-sm text-muted">Customer: {booking.customer?.name || "Unknown"} · {booking.customer?.email || ""}</p>
                  </div>
                  <p className="text-sm font-semibold text-ink">{formatCents(booking.price_cents)}</p>
                </div>
                <p className="text-sm text-muted">{formatAppointmentTime(booking.slot?.starts_at)} – {formatAppointmentTime(booking.slot?.ends_at)} · {booking.duration_minutes} minutes</p>
                {booking.customer_notes && <p className="rounded-lg bg-surface p-3 text-sm text-muted">Customer note: {booking.customer_notes}</p>}
                {booking.provider_notes && <p className="rounded-lg bg-surface p-3 text-sm text-muted">Provider note: {booking.provider_notes}</p>}
                {booking.status_histories?.length > 0 && <details className="border-t border-border pt-3 text-sm text-muted"><summary className="cursor-pointer font-semibold text-ink">Audit history</summary><ol className="mt-3 space-y-2">{booking.status_histories.map((history) => <li key={history.id}>{String(history.from_status || "created").replaceAll("_", " ")} → {String(history.to_status).replaceAll("_", " ")} · {history.actor?.name || "User"} · {new Date(history.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" })}{history.notes ? ` · ${history.notes}` : ""}</li>)}</ol></details>}
              </article>
            ))}
            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
              <button type="button" disabled={loading || page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="min-h-10 rounded-lg border border-border px-3 text-sm font-semibold text-ink disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-focus">Previous</button>
              <span className="text-xs text-muted">Page {meta.current_page} / {meta.last_page}</span>
              <button type="button" disabled={loading || page >= meta.last_page} onClick={() => setPage((current) => current + 1)} className="min-h-10 rounded-lg border border-border px-3 text-sm font-semibold text-ink disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-focus">Next</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
