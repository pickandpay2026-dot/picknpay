"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

export default function MerchantDashboardPage() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [shopName, setShopName] = useState("");

  const loadDashboard = useCallback(async (signal) => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const response = await authApi.merchantDashboard(token, { signal });
      setData(response.data);
    } catch (requestError) {
      if (signal.aborted) return;
      setError(requestError.data?.message || "Merchant dashboard could not be loaded.");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    window.queueMicrotask(() => loadDashboard(controller.signal));
    return () => controller.abort();
  }, [loadDashboard]);

  async function createShop(event) {
    event.preventDefault();
    setError("");
    setFeedback("");
    try {
      await authApi.createMerchantShop(token, { name: shopName });
      setShopName("");
      setFeedback("Shop created as a draft.");
      await loadDashboard(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "The shop could not be created.");
    }
  }

  async function submitShop(shopId) {
    setError("");
    setFeedback("");
    try {
      await authApi.submitMerchantShop(token, shopId);
      setFeedback("Shop submitted for approval.");
      await loadDashboard(new AbortController().signal);
    } catch (requestError) {
      setError(requestError.data?.message || "The shop could not be submitted.");
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">Merchant account</p>
        <h1 className="mt-2 text-2xl font-bold">Merchant dashboard</h1>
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

      {loading ? (
        <p className="text-sm text-muted">Loading merchant data...</p>
      ) : error ? (
        <p className="rounded-2xl border border-border bg-surface p-6 text-sm text-muted">Merchant data is unavailable.</p>
      ) : data ? (
        <>
          <section className="grid gap-3 sm:grid-cols-3">
            {[
              ["Account", data.profile.status],
              ["Shops", data.shops.length],
              ["Products", data.shops.reduce((total, shop) => total + (shop.products_count || 0), 0)],
            ].map(([label, value]) => (
              <article key={label} className="rounded-2xl border border-border bg-surface p-4">
                <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
                <p className="mt-2 text-2xl font-bold capitalize">{value}</p>
              </article>
            ))}
          </section>

          {data.profile.status === "approved" && (
            <form onSubmit={createShop} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 sm:flex-row">
              <label className="flex-1">
                <span className="sr-only">Shop name</span>
                <input value={shopName} onChange={(event) => setShopName(event.target.value)} required maxLength={255} placeholder="New shop name" className="min-h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:ring-2 focus-visible:ring-focus" />
              </label>
              <button type="submit" className="min-h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">Create draft shop</button>
            </form>
          )}

          <section className="overflow-hidden rounded-2xl border border-border bg-surface">
            {data.shops.length === 0 ? (
              <p className="p-6 text-sm text-muted">No shops created yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {data.shops.map((shop) => (
                  <article key={shop.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <Link href={`/merchant/shops/${shop.id}`} className="font-semibold text-ink hover:text-brand focus-visible:ring-2 focus-visible:ring-focus">{shop.name}</Link>
                      <p className="text-xs text-muted capitalize">{shop.status}</p>
                      {shop.rejection_reason && <p className="mt-1 text-xs text-danger">Reason: {shop.rejection_reason}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/merchant/shops/${shop.id}`} className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold text-ink focus-visible:ring-2 focus-visible:ring-focus">Manage shop</Link>
                      {data.profile.status === "approved" && ["draft", "rejected"].includes(shop.status) && (
                        <button type="button" onClick={() => submitShop(shop.id)} className="min-h-11 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover focus-visible:ring-2 focus-visible:ring-focus">Submit for approval</button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
