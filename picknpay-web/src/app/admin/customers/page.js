"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Users, UserCheck, UserX, CalendarDays, RotateCcw } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

const statusStyles = {
  active: "border-aqua/20 bg-aqua/10 text-aqua",
  suspended: "border-rose-400/20 bg-rose-400/10 text-rose-300",
};

export default function CustomerManagementPage() {
  const router = useRouter();
  const { token, logout } = useAuth();
  const [statistics, setStatistics] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadCustomers = useCallback(async (controller) => {
    if (!token) return;
    setLoading(true);
    setError("");

    try {
      const [statsResponse, customersResponse] = await Promise.all([
        authApi.adminCustomerStatistics(token, { signal: controller.signal }),
        authApi.adminCustomers(token, {
          search,
          status,
          page,
          per_page: 15,
          sort: "created_at",
          direction: "desc",
        }, { signal: controller.signal }),
      ]);
      setStatistics(statsResponse.data);
      setCustomers(customersResponse.data);
      setMeta(customersResponse.meta);
    } catch (requestError) {
      if (controller.signal.aborted) return;
      if (requestError.status === 401) {
        await logout();
        router.replace("/login");
        return;
      }
      setError(requestError.status ? "Customer data could not be loaded." : "The API is unavailable.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [token, search, status, page, logout, router]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => loadCustomers(controller));
    return () => controller.abort();
  }, [loadCustomers]);

  async function changeStatus(customer, nextStatus) {
    const confirmed = window.confirm(
      nextStatus === "suspended"
        ? `Suspend ${customer.name}? This can be reversed.`
        : `Restore ${customer.name}'s customer account?`,
    );
    if (!confirmed) return;

    setUpdatingId(customer.id);
    setFeedback("");
    setError("");
    try {
      const response = await authApi.updateAdminCustomerStatus(token, customer.id, nextStatus);
      setFeedback(response.message);
      const controller = new AbortController();
      await loadCustomers(controller);
    } catch (requestError) {
      setError(requestError.data?.message || "The account status could not be changed.");
    } finally {
      setUpdatingId(null);
    }
  }

  const cards = [
    { label: "Total customers", value: statistics?.total, icon: Users },
    { label: "Active", value: statistics?.active, icon: UserCheck },
    { label: "Suspended", value: statistics?.suspended, icon: UserX },
    { label: "New in 30 days", value: statistics?.recent, icon: CalendarDays },
  ];

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-aqua/80">Administration</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Customer management</h1>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Customer overview">
        {cards.map(({ label, value, icon: Icon }) => (
          <article key={label} className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
              <Icon size={17} className="text-aqua" />
            </div>
            <p className="mt-3 text-3xl font-bold text-ink">{loading && value == null ? "..." : value ?? "0"}</p>
          </article>
        ))}
      </section>

      {feedback && <p role="status" className="rounded-xl border border-aqua/20 bg-aqua/10 px-4 py-3 text-sm text-aqua">{feedback}</p>}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              const controller = new AbortController();
              loadCustomers(controller);
            }}
            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-ink"
          >
            Try again
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#171720]/70">
        <div className="flex flex-col gap-3 border-b border-white/[0.08] p-4 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Search customers</span>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={search}
              onChange={(event) => { setPage(1); setSearch(event.target.value); }}
              placeholder="Search name or email"
              className="h-10 w-full rounded-xl border border-white/10 bg-black/20 pl-9 pr-3 text-sm text-ink outline-none placeholder:text-subtle focus:border-brand/50"
            />
          </label>
          <select
            value={status}
            onChange={(event) => { setPage(1); setStatus(event.target.value); }}
            aria-label="Filter by account status"
            className="h-10 rounded-xl border border-white/10 bg-[#1d1d27] px-3 text-sm text-ink"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="border-b border-white/[0.08] text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {loading ? (
                <tr><td colSpan="4" className="px-4 py-12 text-center text-sm text-muted">Loading customers...</td></tr>
              ) : error ? (
                <tr><td colSpan="4" className="px-4 py-12 text-center text-sm text-muted">Customer data is unavailable.</td></tr>
              ) : customers.length === 0 ? (
                <tr><td colSpan="4" className="px-4 py-12 text-center text-sm text-muted">No customers match this view.</td></tr>
              ) : customers.map((customer) => (
                <tr key={customer.id} className="text-sm transition hover:bg-white/[0.025]">
                  <td className="px-4 py-4">
                    <p className="font-semibold text-ink">{customer.name}</p>
                    <p className="mt-0.5 text-xs text-muted">{customer.email}</p>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyles[customer.account_status] || statusStyles.active}`}>
                      {customer.account_status === "suspended" ? "Suspended" : "Active"}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-muted">{new Date(customer.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-4 text-right">
                    {customer.account_status === "suspended" ? (
                      <button
                        type="button"
                        disabled={updatingId === customer.id}
                        onClick={() => changeStatus(customer, "active")}
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-aqua/20 bg-aqua/10 px-3 text-xs font-semibold text-aqua disabled:opacity-50"
                      >
                        <RotateCcw size={14} /> Restore
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={updatingId === customer.id}
                        onClick={() => changeStatus(customer, "suspended")}
                        className="h-9 rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 text-xs font-semibold text-rose-300 disabled:opacity-50"
                      >
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {meta && meta.last_page > 1 && (
          <div className="flex items-center justify-between border-t border-white/[0.08] px-4 py-3 text-sm">
            <p className="text-muted">Page {meta.current_page} of {meta.last_page}</p>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="h-9 rounded-lg border border-white/10 px-3 text-ink disabled:opacity-40">Previous</button>
              <button type="button" disabled={page >= meta.last_page} onClick={() => setPage((value) => value + 1)} className="h-9 rounded-lg border border-white/10 px-3 text-ink disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
