"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";
import { centsToKshInput, parseKshToCents } from "@/lib/money";

const emptyForm = { name: "", description: "", category: "", price: "", duration_minutes: "", is_available: true };

export default function ServiceProviderDashboardPage() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadDashboard = useCallback(async (signal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await authApi.serviceProviderDashboard(token, { signal });
      setData(response.data);
    } catch (requestError) {
      if (signal.aborted) return;
      setError(requestError.data?.message || "Service-provider dashboard could not be loaded.");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => loadDashboard(controller.signal));
    return () => controller.abort();
  }, [loadDashboard]);

  function editService(service) {
    setEditing(service);
    setForm({
      name: service.name || "",
      description: service.description || "",
      category: service.category || "",
      price: service.price_cents == null ? "" : centsToKshInput(service.price_cents),
      duration_minutes: service.duration_minutes == null ? "" : String(service.duration_minutes),
      is_available: Boolean(service.is_available),
    });
  }

  async function saveService(event) {
    event.preventDefault();
    setError("");
    setFeedback("");
    const priceCents = form.price === "" ? null : parseKshToCents(form.price);
    if (form.price !== "" && priceCents === null) {
      setError("Enter a service price using up to two decimal places.");
      return;
    }

    setSaving(true);
    const payload = {
      ...form,
      price_cents: priceCents,
      duration_minutes: form.duration_minutes === "" ? null : Number(form.duration_minutes),
    };
    delete payload.price;

    try {
      if (editing) {
        await authApi.updateServiceProviderListing(token, editing.id, payload);
        setFeedback("Service updated. Changes to approved details require administrator review.");
      } else {
        await authApi.createServiceProviderListing(token, payload);
        setFeedback("Service created as a draft.");
      }
      setForm(emptyForm);
      setEditing(null);
      await loadDashboard(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "The service could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function runAction(action, service) {
    setError("");
    setFeedback("");
    try {
      if (action === "submit") {
        await authApi.submitServiceProviderListing(token, service.id);
        setFeedback("Service submitted for approval.");
      } else if (action === "delete") {
        if (!window.confirm(`Delete draft service "${service.name}"?`)) return;
        await authApi.deleteServiceProviderListing(token, service.id);
        setFeedback("Service deleted.");
      } else {
        await authApi.updateServiceProviderAvailability(token, service.id, !service.is_available);
        setFeedback(service.is_available ? "Service marked unavailable." : "Service marked available.");
      }
      await loadDashboard(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "The service action could not be completed.");
    }
  }

  const services = data?.services || [];
  const inputClass = "min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus";
  const textareaClass = "w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus";

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Service provider account</p>
        <h1 className="mt-2 text-2xl font-bold">Service dashboard</h1>
      </header>
      {feedback && <p role="status" className="rounded-xl border border-success/25 bg-success/10 px-4 py-3 text-sm text-success">{feedback}</p>}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger">
          <p className="flex-1">{error}</p>
          <button
            type="button"
            onClick={() => {
              const controller = new AbortController();
              loadDashboard(controller.signal);
            }}
            className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus"
          >
            Try again
          </button>
        </div>
      )}

      {loading ? <p role="status" className="text-sm text-muted">Loading provider data…</p> : error ? (
        <p className="rounded-2xl border border-border p-6 text-sm text-muted">Service-provider data is unavailable.</p>
      ) : data ? (
        <>
          <section className="grid gap-3 sm:grid-cols-2">
            <article className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs uppercase tracking-wider text-muted">Account</p>
              <p className="mt-2 text-2xl font-bold capitalize">{data.profile.status}</p>
              {data.profile.rejection_reason && <p className="mt-2 text-xs text-danger">Reason: {data.profile.rejection_reason}</p>}
            </article>
            <article className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-xs uppercase tracking-wider text-muted">Services</p>
              <p className="mt-2 text-2xl font-bold">{services.length}</p>
            </article>
          </section>

          {data.profile.status === "approved" && (
            <form onSubmit={saveService} className="space-y-3 rounded-2xl border border-border bg-surface p-4">
              <h2 className="font-semibold">{editing ? "Edit service" : "Create a service draft"}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs text-muted">Name<input required maxLength={255} className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
                <label className="space-y-1 text-xs text-muted">Category<input maxLength={100} className={inputClass} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} /></label>
                <label className="space-y-1 text-xs text-muted">Price (KES)<input type="number" min="0" step="0.01" className={inputClass} value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></label>
                <label className="space-y-1 text-xs text-muted">Duration (minutes)<input type="number" min="1" max="10080" className={inputClass} value={form.duration_minutes} onChange={(event) => setForm({ ...form, duration_minutes: event.target.value })} /></label>
              </div>
              <label className="block space-y-1 text-xs text-muted">Description<textarea maxLength={2000} rows={3} className={textareaClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
              <label className="flex items-center gap-2 text-sm text-muted"><input type="checkbox" checked={form.is_available} onChange={(event) => setForm({ ...form, is_available: event.target.checked })} />Available to customers</label>
              {data.profile.status === "approved" && <div className="flex flex-wrap gap-2">
                <button disabled={saving} className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-focus">{saving ? "Saving..." : editing ? "Save changes" : "Create draft service"}</button>
                {editing && <button type="button" onClick={() => { setEditing(null); setForm(emptyForm); }} className="min-h-11 rounded-xl border border-border px-4 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus">Cancel</button>}
              </div>}
            </form>
          )}

          <section className="overflow-hidden rounded-2xl border border-border bg-surface">
            {services.length === 0 ? <p className="p-6 text-sm text-muted">No services created yet.</p> : (
              <div className="divide-y divide-border">
                {services.map((service) => (
                  <article key={service.id} className="space-y-2 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{service.name}</p>
                        <p className="text-xs capitalize text-muted">{service.status} · {service.is_available ? "available" : "unavailable"}</p>
                        {service.rejection_reason && <p className="mt-1 text-xs text-danger">Reason: {service.rejection_reason}</p>}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {["draft", "rejected"].includes(service.status) && <button type="button" onClick={() => editService(service)} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Edit</button>}
                        {service.status === "approved" && <button type="button" onClick={() => editService(service)} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Edit (review required)</button>}
                        {["draft", "rejected"].includes(service.status) && <button type="button" onClick={() => runAction("submit", service)} className="rounded-lg border border-aqua/20 bg-aqua/10 px-3 py-2 text-xs text-aqua">Submit</button>}
                        {["draft", "rejected"].includes(service.status) && <button type="button" onClick={() => runAction("delete", service)} className="rounded-lg border border-rose-400/20 px-3 py-2 text-xs text-rose-300">Delete</button>}
                        {service.status === "approved" && <button type="button" onClick={() => runAction("availability", service)} className="rounded-lg border border-white/10 px-3 py-2 text-xs">{service.is_available ? "Mark unavailable" : "Mark available"}</button>}
                      </div>
                    </div>
                    {service.description && <p className="text-sm text-muted">{service.description}</p>}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : <p className="text-sm text-muted">Provider profile is unavailable.</p>}
    </div>
  );
}
