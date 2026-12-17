"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

const emptyForm = {
  type: "paybill",
  label: "",
  destination_number: "",
  account_reference: "",
};

function readableStatus(value) {
  return String(value || "unknown").replaceAll("_", " ");
}

export default function MerchantPaymentsPage() {
  const { token } = useAuth();
  const [destinations, setDestinations] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [suspendingId, setSuspendingId] = useState(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadDestinations = useCallback(async (signal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await authApi.merchantPaymentDestinations(token, { signal });
      setDestinations(response.data || []);
    } catch (requestError) {
      if (!signal?.aborted) {
        setError(requestError.data?.message || "Payment destinations could not be loaded.");
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => loadDestinations(controller.signal));
    return () => controller.abort();
  }, [loadDestinations]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function submitDestination(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setFeedback("");
    const payload = {
      type: form.type,
      label: form.label.trim(),
      destination_number: form.destination_number.trim(),
      ...(form.type === "paybill" && form.account_reference.trim()
        ? { account_reference: form.account_reference.trim() }
        : {}),
    };

    try {
      const response = await authApi.createMerchantPaymentDestination(token, payload);
      setFeedback(response.message || "Destination submitted for administrator verification.");
      setForm(emptyForm);
      await loadDestinations();
    } catch (requestError) {
      setError(requestError.data?.message || "Payment destination could not be submitted.");
    } finally {
      setSaving(false);
    }
  }

  async function suspendDestination(destination) {
    if (!window.confirm(`Suspend ${destination.label}? Existing payment instructions already issued to customers will remain unchanged.`)) return;
    setSuspendingId(destination.id);
    setError("");
    setFeedback("");
    try {
      const response = await authApi.suspendMerchantPaymentDestination(token, destination.id);
      setFeedback(response.message || "Payment destination suspended.");
      await loadDestinations();
    } catch (requestError) {
      setError(requestError.data?.message || "Payment destination could not be suspended.");
    } finally {
      setSuspendingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Merchant workspace</p>
        <h1 className="mt-2 text-2xl font-bold text-ink">Payment destinations</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Add the PayBill or Till your customers use for merchant orders. A destination cannot be used for checkout until an administrator verifies it.
        </p>
      </header>

      {feedback && <p role="status" className="rounded-xl border border-success/25 bg-success/10 p-4 text-sm text-success">{feedback}</p>}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger">
          <p>{error}</p>
          <button type="button" onClick={() => loadDestinations()} className="min-h-10 rounded-lg border border-border px-3 font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus">Retry</button>
        </div>
      )}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-ink">Submit a destination</h2>
        <form onSubmit={submitDestination} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="grid gap-2 text-sm font-medium text-ink">
            Destination type
            <select value={form.type} onChange={(event) => updateField("type", event.target.value)} className="min-h-11 rounded-xl border border-border bg-surface-raised px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus">
              <option value="paybill">PayBill</option>
              <option value="till">Buy Goods / Till</option>
            </select>
          </label>
          <label className="grid gap-2 text-sm font-medium text-ink">
            Display label
            <input required maxLength={80} value={form.label} onChange={(event) => updateField("label", event.target.value)} placeholder="Main business PayBill" className="min-h-11 rounded-xl border border-border bg-surface-raised px-3 text-ink placeholder:text-subtle focus-visible:ring-2 focus-visible:ring-focus" />
          </label>
          <label className="grid gap-2 text-sm font-medium text-ink">
            {form.type === "paybill" ? "Business number" : "Till number"}
            <input required inputMode="numeric" minLength={5} maxLength={12} pattern="[0-9]{5,12}" value={form.destination_number} onChange={(event) => updateField("destination_number", event.target.value)} className="min-h-11 rounded-xl border border-border bg-surface-raised px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
          </label>
          {form.type === "paybill" && (
            <label className="grid gap-2 text-sm font-medium text-ink">
              Account reference (optional)
              <input maxLength={64} value={form.account_reference} onChange={(event) => updateField("account_reference", event.target.value)} className="min-h-11 rounded-xl border border-border bg-surface-raised px-3 text-ink focus-visible:ring-2 focus-visible:ring-focus" />
            </label>
          )}
          <div className="sm:col-span-2">
            <button type="submit" disabled={saving} className="min-h-11 rounded-xl bg-brand px-5 text-sm font-semibold text-white hover:bg-brand-hover disabled:cursor-wait disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-focus">
              {saving ? "Submitting..." : "Submit for verification"}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-ink">Your destinations</h2>
          <p className="mt-1 text-sm text-muted">To change a verified destination, submit the replacement for review, then suspend the old one.</p>
        </div>
        {loading ? (
          <p role="status" className="rounded-xl bg-surface-raised p-4 text-sm text-muted">Loading payment destinations...</p>
        ) : destinations.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">No payment destinations have been submitted.</p>
        ) : destinations.map((destination) => (
          <article key={destination.id} className="flex flex-col gap-3 rounded-xl border border-border bg-surface-raised p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-ink">{destination.label}</h3>
                <span className="rounded-full border border-brand/25 px-2.5 py-1 text-xs capitalize text-brand">{readableStatus(destination.status)}</span>
              </div>
              <p className="mt-1 text-sm capitalize text-muted">{destination.type} · {destination.destination_number}</p>
              {destination.type === "paybill" && destination.account_reference && <p className="mt-1 text-sm text-muted">Account reference: {destination.account_reference}</p>}
              {destination.verified_at && <p className="mt-1 text-xs text-muted">Verified {new Date(destination.verified_at).toLocaleDateString("en-KE")}</p>}
              {destination.rejection_reason && <p className="mt-2 text-sm text-danger">Review note: {destination.rejection_reason}</p>}
            </div>
            {destination.status === "verified" && (
              <button type="button" disabled={suspendingId === destination.id} onClick={() => suspendDestination(destination)} className="min-h-10 shrink-0 rounded-lg border border-danger/35 px-3 text-sm font-semibold text-danger hover:bg-danger/5 disabled:opacity-60 focus-visible:ring-2 focus-visible:ring-focus">
                {suspendingId === destination.id ? "Suspending..." : "Suspend"}
              </button>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
