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

function localInputToIso(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export default function ServiceProviderBookingsPage() {
  const { token } = useAuth();
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [slotForm, setSlotForm] = useState({ starts_at: "", ends_at: "" });
  const [bookingNotes, setBookingNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const load = useCallback(async (signal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [dashboardResponse, bookingResponse, slotResponse] = await Promise.all([
        authApi.serviceProviderDashboard(token, { signal }),
        authApi.serviceProviderBookings(token, {}, { signal }),
        authApi.serviceProviderSlots(token, {}, { signal }),
      ]);
      const listingRecords = dashboardResponse.data?.services || [];
      setServices(listingRecords);
      setBookings(bookingResponse.data || []);
      setSlots(slotResponse.data || []);
      setSelectedServiceId((current) => current || String(listingRecords.find((service) => service.status === "approved" && service.is_available)?.id || ""));
    } catch (requestError) {
      if (!signal?.aborted) setError(requestError.data?.message || "Availability and bookings could not be loaded.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => load(controller.signal));
    return () => controller.abort();
  }, [load]);

  async function addSlot(event) {
    event.preventDefault();
    const startsAt = localInputToIso(slotForm.starts_at);
    const endsAt = localInputToIso(slotForm.ends_at);
    if (!startsAt || !endsAt) {
      setError("Enter a valid start and end time.");
      return;
    }
    setSaving("new-slot");
    setError("");
    setFeedback("");
    try {
      const response = await authApi.createServiceProviderSlot(token, Number(selectedServiceId), { starts_at: startsAt, ends_at: endsAt });
      setFeedback(response.message || "Appointment slot added.");
      setSlotForm({ starts_at: "", ends_at: "" });
      await load(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "The appointment slot could not be added.");
    } finally {
      setSaving("");
    }
  }

  async function updateSlot(slot) {
    const status = slot.status === "available" ? "unavailable" : "available";
    setSaving(`slot-${slot.id}`);
    setError("");
    setFeedback("");
    try {
      const response = await authApi.updateServiceProviderSlot(token, slot.id, status);
      setFeedback(response.message || "Availability updated.");
      await load(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "Availability could not be updated.");
    } finally {
      setSaving("");
    }
  }

  async function updateBooking(booking, status) {
    const notes = bookingNotes[booking.id] || "";
    if (["rejected", "cancelled", "no_show"].includes(status) && !notes.trim()) {
      setError("Add a note before declining, cancelling, or marking an appointment as a no-show.");
      return;
    }
    setSaving(`booking-${booking.id}`);
    setError("");
    setFeedback("");
    try {
      const response = await authApi.updateServiceProviderBooking(token, booking.id, { status, notes: notes.trim() || null });
      setFeedback(response.message || "Appointment updated.");
      await load(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "Appointment status could not be updated.");
    } finally {
      setSaving("");
    }
  }

  const bookableServices = services.filter((service) => service.status === "approved" && service.is_available && service.price_cents != null && service.duration_minutes != null);
  const inputClass = "min-h-11 w-full rounded-xl border border-border bg-surface-raised px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus";

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Service-provider workspace</p>
        <h1 className="mt-2 text-2xl font-bold text-ink">Availability and appointments</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">Publish exact future slots for approved services. Customer requests reserve a slot until you confirm, decline, or the customer cancels.</p>
      </header>

      {feedback && <p role="status" className="rounded-xl border border-success/25 bg-success/10 p-4 text-sm text-success">{feedback}</p>}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger">
          <p>{error}</p>
          <button type="button" onClick={() => load(new AbortController().signal)} className="min-h-10 rounded-lg border border-border px-3 font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus">Try again</button>
        </div>
      )}

      {loading ? <p role="status" className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">Loading provider bookings...</p> : (
        <>
          <section className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <form onSubmit={addSlot} className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
              <div>
                <h2 className="font-semibold text-ink">Add an appointment slot</h2>
                <p className="mt-1 text-xs leading-5 text-muted">The slot must exactly match the selected service duration and cannot overlap another slot.</p>
              </div>
              <label className="grid gap-1 text-sm font-medium text-ink" htmlFor="slot-service">Service</label>
              <select id="slot-service" required value={selectedServiceId} onChange={(event) => setSelectedServiceId(event.target.value)} className={inputClass}>
                <option value="">Choose a service</option>
                {bookableServices.map((service) => <option key={service.id} value={service.id}>{service.name} · {service.duration_minutes} min</option>)}
              </select>
              {!bookableServices.length && <p className="text-sm text-muted">Add an approved service with a price and duration before publishing slots.</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-medium text-ink" htmlFor="slot-start">Start time<input id="slot-start" required type="datetime-local" value={slotForm.starts_at} onChange={(event) => setSlotForm((current) => ({ ...current, starts_at: event.target.value }))} className={inputClass} /></label>
                <label className="grid gap-1 text-sm font-medium text-ink" htmlFor="slot-end">End time<input id="slot-end" required type="datetime-local" value={slotForm.ends_at} onChange={(event) => setSlotForm((current) => ({ ...current, ends_at: event.target.value }))} className={inputClass} /></label>
              </div>
              <button type="submit" disabled={!selectedServiceId || saving === "new-slot"} className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-focus">{saving === "new-slot" ? "Saving slot..." : "Publish slot"}</button>
            </form>

            <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5" aria-label="Upcoming appointment slots">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-semibold text-ink">Upcoming slots</h2>
                <span className="text-xs text-muted">{slots.length} slot(s)</span>
              </div>
              {slots.length === 0 ? <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted">No future slots have been created.</p> : (
                <ul className="divide-y divide-border">
                  {slots.map((slot) => (
                    <li key={slot.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div>
                        <p className="font-medium text-ink">{slot.service?.name || "Service"}</p>
                        <p className="mt-1 text-sm text-muted">{formatAppointmentTime(slot.starts_at)} – {formatAppointmentTime(slot.ends_at)}</p>
                        <p className="mt-1 text-xs capitalize text-muted">{String(slot.status).replaceAll("_", " ")}</p>
                      </div>
                      {["available", "unavailable"].includes(slot.status) && <button type="button" disabled={saving === `slot-${slot.id}`} onClick={() => updateSlot(slot)} className="min-h-10 rounded-lg border border-border px-3 text-sm font-semibold text-ink disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-focus">{slot.status === "available" ? "Block slot" : "Make available"}</button>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </section>

          <section className="space-y-3" aria-label="Appointment requests">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div><h2 className="text-lg font-semibold text-ink">Booking requests and appointments</h2><p className="mt-1 text-sm text-muted">{bookings.length} recent record(s)</p></div>
            </div>
            {bookings.length === 0 ? <p className="rounded-2xl border border-dashed border-border bg-surface p-6 text-sm text-muted">No customers have requested a time yet.</p> : bookings.map((booking) => (
              <article key={booking.id} className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-ink">{booking.service_name}</h3><span className="rounded-full border border-brand/25 px-2.5 py-1 text-xs capitalize text-brand">{String(booking.status).replaceAll("_", " ")}</span></div>
                    <p className="mt-1 text-sm text-muted">Customer: {booking.customer?.name || "Customer"}{booking.customer?.email ? ` · ${booking.customer.email}` : ""}</p>
                  </div>
                  <p className="text-sm font-semibold text-ink">{formatCents(booking.price_cents)}</p>
                </div>
                <p className="text-sm text-muted">{formatAppointmentTime(booking.slot?.starts_at)} – {formatAppointmentTime(booking.slot?.ends_at)}</p>
                {booking.customer_notes && <p className="rounded-xl bg-surface-raised p-3 text-sm text-muted">Customer note: {booking.customer_notes}</p>}
                {booking.provider_notes && <p className="text-sm text-muted">Latest note: {booking.provider_notes}</p>}
                {booking.status_histories?.length > 0 && <details className="border-t border-border pt-3 text-sm text-muted"><summary className="cursor-pointer font-semibold text-ink">Status history</summary><ol className="mt-3 space-y-2">{booking.status_histories.map((history) => <li key={history.id}>{String(history.to_status).replaceAll("_", " ")} · {new Date(history.created_at).toLocaleString("en-KE", { timeZone: "Africa/Nairobi" })}{history.notes ? ` · ${history.notes}` : ""}</li>)}</ol></details>}
                {["pending", "confirmed"].includes(booking.status) && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <label className="grid gap-1 text-xs font-semibold text-muted" htmlFor={`booking-note-${booking.id}`}>Provider note for this update<textarea id={`booking-note-${booking.id}`} maxLength={1000} rows={2} value={bookingNotes[booking.id] || ""} onChange={(event) => setBookingNotes((current) => ({ ...current, [booking.id]: event.target.value }))} className="rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm font-normal text-ink focus-visible:ring-2 focus-visible:ring-focus" /></label>
                    <div className="flex flex-wrap gap-2">
                      {booking.status === "pending" ? <>
                        <button type="button" disabled={saving === `booking-${booking.id}`} onClick={() => updateBooking(booking, "confirmed")} className="min-h-10 rounded-lg bg-success px-3 text-sm font-semibold text-white disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-focus">Confirm appointment</button>
                        <button type="button" disabled={saving === `booking-${booking.id}`} onClick={() => updateBooking(booking, "rejected")} className="min-h-10 rounded-lg border border-danger/35 px-3 text-sm font-semibold text-danger disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-focus">Decline request</button>
                      </> : <>
                        <button type="button" disabled={saving === `booking-${booking.id}`} onClick={() => updateBooking(booking, "completed")} className="min-h-10 rounded-lg bg-success px-3 text-sm font-semibold text-white disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-focus">Mark completed</button>
                        <button type="button" disabled={saving === `booking-${booking.id}`} onClick={() => updateBooking(booking, "no_show")} className="min-h-10 rounded-lg border border-warning/35 px-3 text-sm font-semibold text-warning disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-focus">Mark no-show</button>
                        <button type="button" disabled={saving === `booking-${booking.id}`} onClick={() => updateBooking(booking, "cancelled")} className="min-h-10 rounded-lg border border-danger/35 px-3 text-sm font-semibold text-danger disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-focus">Cancel appointment</button>
                      </>}
                    </div>
                  </div>
                )}
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
