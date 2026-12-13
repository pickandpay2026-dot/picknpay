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
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-aqua">Merchant</p>
        <h1 className="mt-2 text-2xl font-bold">Merchant dashboard</h1>
      </header>
      {feedback && <p role="status" className="rounded-xl border border-aqua/20 bg-aqua/10 px-4 py-3 text-sm text-aqua">{feedback}</p>}
      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => {
              const controller = new AbortController();
              loadDashboard(controller.signal);
            }}
            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-ink"
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-muted">Loading merchant data...</p>
      ) : error ? (
        <p className="rounded-2xl border border-border p-6 text-sm text-muted">Merchant data is unavailable.</p>
      ) : data ? (
        <>
          <section className="grid gap-3 sm:grid-cols-3">
            {[
              ["Account", data.profile.status],
              ["Shops", data.shops.length],
              ["Products", data.shops.reduce((total, shop) => total + (shop.products_count || 0), 0)],
            ].map(([label, value]) => (
              <article key={label} className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
                <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
                <p className="mt-2 text-2xl font-bold capitalize">{value}</p>
              </article>
            ))}
          </section>

          {data.profile.status === "approved" && (
            <form onSubmit={createShop} className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4 sm:flex-row">
              <label className="flex-1">
                <span className="sr-only">Shop name</span>
                <input value={shopName} onChange={(event) => setShopName(event.target.value)} required maxLength={255} placeholder="New shop name" className="h-10 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm" />
              </label>
              <button type="submit" className="h-10 rounded-xl border border-brand/30 bg-brand/15 px-4 text-sm font-semibold text-brand">Create draft shop</button>
            </form>
          )}

          <section className="overflow-hidden rounded-2xl border border-white/[0.08]">
            {data.shops.length === 0 ? (
              <p className="p-6 text-sm text-muted">No shops created yet.</p>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {data.shops.map((shop) => (
                  <article key={shop.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <Link href={`/merchant/shops/${shop.id}`} className="font-semibold hover:text-aqua">{shop.name}</Link>
                      <p className="text-xs text-muted capitalize">{shop.status}</p>
                      {shop.rejection_reason && <p className="mt-1 text-xs text-rose-300">Reason: {shop.rejection_reason}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/merchant/shops/${shop.id}`} className="inline-flex h-9 items-center rounded-lg border border-white/10 px-3 text-xs font-semibold">Manage shop</Link>
                      {data.profile.status === "approved" && ["draft", "rejected"].includes(shop.status) && (
                        <button type="button" onClick={() => submitShop(shop.id)} className="h-9 rounded-lg border border-aqua/20 bg-aqua/10 px-3 text-xs font-semibold text-aqua">Submit for approval</button>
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
