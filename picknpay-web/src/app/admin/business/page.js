"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

const tabs = [
  { key: "merchants", label: "Merchants", resource: "merchants" },
  { key: "providers", label: "Service Providers", resource: "service-providers" },
  { key: "shops", label: "Shops", resource: "shops" },
  { key: "products", label: "Products", resource: "products" },
  { key: "services", label: "Services", resource: "services" },
];

export default function AdminBusinessPage() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab");
  const { token } = useAuth();
  const [tab, setTab] = useState(tabs.some((item) => item.key === initialTab) ? initialTab : "merchants");
  const [overview, setOverview] = useState(null);
  const [records, setRecords] = useState([]);
  const [meta, setMeta] = useState(null);
  const [filters, setFilters] = useState({ status: "", search: "", category: "", page: 1 });
  const [searchDraft, setSearchDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const activeTab = useMemo(() => tabs.find((item) => item.key === tab) || tabs[0], [tab]);
  const statusOptions = ["merchants", "providers"].includes(tab)
    ? ["pending", "approved", "rejected", "suspended"]
    : ["draft", "pending", "approved", "rejected", "suspended"];

  const loadData = useCallback(async (signal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const overviewResponse = await authApi.adminBusinessOverview(token, { signal });
      setOverview(overviewResponse.data);
      const requestFilters = {
        per_page: 25,
        page: filters.page,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.search ? { search: filters.search } : {}),
        ...(filters.category && ["shops", "products", "services"].includes(tab)
          ? { category: filters.category }
          : {}),
      };

      let response;
      if (tab === "merchants") response = await authApi.adminMerchants(token, requestFilters, { signal });
      if (tab === "providers") response = await authApi.adminServiceProviders(token, requestFilters, { signal });
      if (tab === "shops") response = await authApi.adminShops(token, requestFilters, { signal });
      if (tab === "products") response = await authApi.adminProducts(token, requestFilters, { signal });
      if (tab === "services") response = await authApi.adminServices(token, requestFilters, { signal });

      setRecords(response?.data || []);
      setMeta(response?.meta || null);
    } catch (requestError) {
      if (signal.aborted) return;
      setError(requestError.data?.message || "Business data could not be loaded.");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [filters, token, tab]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => loadData(controller.signal));
    return () => controller.abort();
  }, [loadData]);

  async function takeAction(record, action) {
    let reason = "";
    if (action === "reject") {
      reason = window.prompt("Reason for rejection:");
      if (!reason?.trim()) return;
    } else if (!window.confirm(`Change this ${activeTab.label.toLowerCase()} status to ${action}?`)) {
      return;
    }

    setError("");
    setFeedback("");
    try {
      await authApi.adminBusinessAction(token, activeTab.resource, record.id, action, reason ? { reason } : {});
      setFeedback(`Status changed to ${action}.`);
      const controller = new AbortController();
      await loadData(controller.signal);
    } catch (requestError) {
      setError(requestError.data?.message || "The status change could not be completed.");
    }
  }

  function recordName(record) {
    return record.business_name || record.display_name || record.name || `Record ${record.id}`;
  }

  function ownership(record) {
    if (tab === "merchants" || tab === "providers") {
      return [record.user?.name, record.user?.email].filter(Boolean).join(" · ");
    }
    if (tab === "shops") {
      return [record.merchant?.business_name, record.merchant?.user?.email].filter(Boolean).join(" · ");
    }
    if (tab === "products") {
      return [record.shop?.name, record.shop?.merchant?.business_name, record.shop?.merchant?.user?.email]
        .filter(Boolean).join(" · ");
    }
    return [record.provider?.display_name, record.provider?.user?.email].filter(Boolean).join(" · ");
  }

  function changeTab(nextTab) {
    setTab(nextTab);
    setFilters({ status: "", search: "", category: "", page: 1 });
    setSearchDraft("");
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-aqua">Administration</p>
        <h1 className="mt-2 text-2xl font-bold">Business oversight</h1>
      </header>

      {overview && (
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[
            ["Merchants", overview.merchants.total],
            ["Providers", overview.service_providers.total],
            ["Shops", overview.shops.total],
            ["Products", overview.products.total],
            ["Services", overview.services.total],
          ].map(([label, value]) => (
            <article key={label} className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
              <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
              <p className="mt-2 text-2xl font-bold">{value}</p>
            </article>
          ))}
        </section>
      )}

      {feedback && <p role="status" className="rounded-xl border border-aqua/20 bg-aqua/10 px-4 py-3 text-sm text-aqua">{feedback}</p>}
      {error && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">{error}</p>}

      <nav className="flex gap-2 overflow-x-auto rounded-2xl border border-white/[0.08] bg-white/[0.025] p-2" aria-label="Business oversight sections">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => changeTab(item.key)}
            className={`h-9 shrink-0 rounded-xl px-3 text-xs font-semibold ${tab === item.key ? "bg-brand/15 text-brand" : "text-muted"}`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <form
        className="grid gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3 sm:grid-cols-[1fr_0.7fr_0.7fr_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          setFilters((current) => ({ ...current, search: searchDraft.trim(), page: 1 }));
        }}
      >
        <input
          value={searchDraft}
          onChange={(event) => setSearchDraft(event.target.value)}
          placeholder="Search name or owner"
          className="h-10 rounded-xl border border-white/10 bg-black/20 px-3 text-sm"
          aria-label="Search business records"
        />
        <select
          value={filters.status}
          onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value, page: 1 }))}
          className="h-10 rounded-xl border border-white/10 bg-[#15151d] px-3 text-sm"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
        {["shops", "products", "services"].includes(tab) ? (
          <input
            value={filters.category}
            onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value, page: 1 }))}
            placeholder="Category"
            className="h-10 rounded-xl border border-white/10 bg-black/20 px-3 text-sm"
            aria-label="Filter by category"
          />
        ) : <span />}
        <button type="submit" className="h-10 rounded-xl border border-brand/30 bg-brand/15 px-4 text-sm font-semibold text-brand">
          Search
        </button>
      </form>

      <section className="overflow-hidden rounded-2xl border border-white/[0.08]">
        {loading ? (
          <p className="p-6 text-sm text-muted">Loading records...</p>
        ) : records.length === 0 ? (
          <p className="p-6 text-sm text-muted">No records in this section.</p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {records.map((record) => (
              <article key={record.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold">{recordName(record)}</p>
                  <p className="mt-1 text-xs capitalize text-muted">{record.status}</p>
                  {record.category && <p className="mt-1 text-xs text-muted">Category: {record.category}</p>}
                  {record.is_available !== undefined && (
                    <p className="mt-1 text-xs text-muted">
                      {record.is_available ? "Available" : "Unavailable"}
                      {record.stock !== undefined ? ` · ${record.stock} in stock` : ""}
                    </p>
                  )}
                  {ownership(record) && <p className="mt-1 text-xs text-muted">{ownership(record)}</p>}
                  {record.rejection_reason && <p className="mt-2 text-xs text-rose-300">Reason: {record.rejection_reason}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {record.status === "pending" && (
                    <>
                      <button type="button" onClick={() => takeAction(record, "approve")} className="h-9 rounded-lg border border-aqua/20 bg-aqua/10 px-3 text-xs font-semibold text-aqua">Approve</button>
                      <button type="button" onClick={() => takeAction(record, "reject")} className="h-9 rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 text-xs font-semibold text-rose-300">Reject</button>
                    </>
                  )}
                  {record.status === "approved" && (
                    <button type="button" onClick={() => takeAction(record, "suspend")} className="h-9 rounded-lg border border-rose-400/20 bg-rose-400/10 px-3 text-xs font-semibold text-rose-300">Suspend</button>
                  )}
                  {record.status === "suspended" && (
                    <button type="button" onClick={() => takeAction(record, "restore")} className="h-9 rounded-lg border border-aqua/20 bg-aqua/10 px-3 text-xs font-semibold text-aqua">Restore</button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between text-sm text-muted">
          <button
            type="button"
            disabled={meta.current_page <= 1}
            onClick={() => setFilters((current) => ({ ...current, page: current.page - 1 }))}
            className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40"
          >Previous</button>
          <span>Page {meta.current_page} of {meta.last_page}</span>
          <button
            type="button"
            disabled={meta.current_page >= meta.last_page}
            onClick={() => setFilters((current) => ({ ...current, page: current.page + 1 }))}
            className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40"
          >Next</button>
        </div>
      )}
    </div>
  );
}
