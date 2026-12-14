"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

export default function AdminRidersPage() {
  const { token } = useAuth();
  const [riders, setRiders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [filters, setFilters] = useState({ status: "", search: "", page: 1 });
  const [searchDraft, setSearchDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadRiders = useCallback(async (signal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await authApi.adminRiders(token, {
        per_page: 25,
        page: filters.page,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.search ? { search: filters.search } : {}),
      }, { signal });
      setRiders(response.data || []);
      setMeta(response.meta || null);
    } catch (requestError) {
      if (!signal.aborted) {
        setError(requestError.data?.message || "Rider applications could not be loaded.");
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [filters, token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => loadRiders(controller.signal));
    return () => controller.abort();
  }, [loadRiders]);

  async function takeAction(rider, action) {
    let reason = "";
    if (action === "reject") {
      reason = window.prompt("Reason for rejection:");
      if (!reason?.trim()) return;
    } else if (!window.confirm(`Change this rider application to ${action}?`)) {
      return;
    }

    setError("");
    setFeedback("");
    try {
      await authApi.adminRiderAction(token, rider.id, action, reason ? { reason } : {});
      setFeedback(`Rider status changed to ${action}.`);
      const controller = new AbortController();
      await loadRiders(controller.signal);
    } catch (requestError) {
      setError(requestError.data?.message || "The rider status change could not be completed.");
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Administration</p>
        <h1 className="mt-2 text-2xl font-bold">Rider management</h1>
      </header>

      {feedback && <p role="status" className="rounded-xl border border-success/25 bg-success/10 px-4 py-3 text-sm text-success">{feedback}</p>}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-surface p-4 text-sm text-danger">
          <p className="flex-1">{error}</p>
          <button
            type="button"
            onClick={() => {
              const controller = new AbortController();
              loadRiders(controller.signal);
            }}
            className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus"
          >
            Try again
          </button>
        </div>
      )}

      <form
        className="grid gap-3 rounded-2xl border border-border bg-surface p-3 sm:grid-cols-[1fr_0.7fr_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          setFilters((current) => ({ ...current, search: searchDraft.trim(), page: 1 }));
        }}
      >
        <input
          value={searchDraft}
          onChange={(event) => setSearchDraft(event.target.value)}
          placeholder="Search rider name, email or phone"
          className="min-h-11 rounded-xl border border-border bg-surface-raised px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus"
          aria-label="Search rider applications"
        />
        <select
          value={filters.status}
          onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value, page: 1 }))}
          className="min-h-11 rounded-xl border border-border bg-surface-raised px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus"
          aria-label="Filter rider applications by status"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
        <button type="submit" className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">Search</button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-border bg-surface">
        {loading ? (
          <p className="p-6 text-sm text-muted">Loading rider applications...</p>
        ) : error ? (
          <p className="p-6 text-sm text-muted">Rider application data is unavailable.</p>
        ) : riders.length === 0 ? (
          <p className="p-6 text-sm text-muted">No rider applications found.</p>
        ) : (
          <div className="divide-y divide-border">
            {riders.map((rider) => (
              <article key={rider.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold">{rider.full_name}</p>
                  <p className="mt-1 text-xs capitalize text-muted">{rider.status} · {rider.availability}</p>
                  <p className="mt-1 text-xs text-muted">{rider.vehicle_type} · {rider.phone}</p>
                  {rider.user && <p className="mt-1 text-xs text-muted">{rider.user.name} · {rider.user.email}</p>}
                  {rider.rejection_reason && <p className="mt-2 text-xs text-danger">Reason: {rider.rejection_reason}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {rider.status === "pending" && (
                    <>
                      <button type="button" onClick={() => takeAction(rider, "approve")} className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">Approve</button>
                      <button type="button" onClick={() => takeAction(rider, "reject")} className="min-h-11 rounded-lg border border-danger/40 px-4 text-sm font-semibold text-danger hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-focus">Reject</button>
                    </>
                  )}
                  {rider.status === "approved" && (
                    <button type="button" onClick={() => takeAction(rider, "suspend")} className="min-h-11 rounded-lg border border-danger/40 px-4 text-sm font-semibold text-danger hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-focus">Suspend</button>
                  )}
                  {rider.status === "suspended" && (
                    <button type="button" onClick={() => takeAction(rider, "restore")} className="min-h-11 rounded-lg border border-border px-4 text-sm font-semibold text-ink hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-focus">Restore</button>
                  )}
                  {rider.status === "rejected" && (
                    <button type="button" onClick={() => takeAction(rider, "approve")} className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">Approve</button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between text-sm text-muted">
          <button type="button" disabled={meta.current_page <= 1} onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))} className="min-h-11 rounded-lg border border-border px-4 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-focus">Previous</button>
          <span>Page {meta.current_page} of {meta.last_page}</span>
          <button type="button" disabled={meta.current_page >= meta.last_page} onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))} className="min-h-11 rounded-lg border border-border px-4 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-focus">Next</button>
        </div>
      )}
    </div>
  );
}
