"use client";

import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { authApi } from "@/lib/api";

export default function BusinessApplicationsPage() {
  const { token } = useAuth();
  const [type, setType] = useState("merchant");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [displayName, setDisplayName] = useState("");

  async function submitApplication(event) {
    event.preventDefault();
    setError("");
    setFeedback("");
    try {
      if (type === "merchant") {
        await authApi.submitMerchantApplication(token, { business_name: businessName });
        setFeedback("Merchant application submitted.");
      } else {
        await authApi.submitServiceProviderApplication(token, { display_name: displayName });
        setFeedback("Service-provider application submitted.");
      }
    } catch (requestError) {
      setError(requestError.data?.message || "Application could not be submitted.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-20">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-aqua">Business access</p>
        <h1 className="mt-2 text-3xl font-bold">Apply to join the marketplace</h1>
        <p className="mt-2 text-sm text-muted">Applications require administrator review before a role is granted.</p>
      </header>

      {feedback && <p role="status" className="rounded-xl border border-aqua/20 bg-aqua/10 px-4 py-3 text-sm text-aqua">{feedback}</p>}
      {error && <p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">{error}</p>}

      <form onSubmit={submitApplication} className="space-y-4 rounded-2xl border border-white/[0.08] bg-white/[0.035] p-5">
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">Application type</legend>
          <div className="flex gap-2">
            {[
              ["merchant", "Merchant"],
              ["provider", "Service Provider"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setType(value)}
                className={`h-10 rounded-xl border px-3 text-sm ${type === value ? "border-brand/40 bg-brand/15 text-brand" : "border-white/10 text-muted"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        {type === "merchant" ? (
          <label className="block">
            <span className="mb-2 block text-sm font-semibold">Business name</span>
            <input value={businessName} onChange={(event) => setBusinessName(event.target.value)} required maxLength={255} className="h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm" />
          </label>
        ) : (
          <label className="block">
            <span className="mb-2 block text-sm font-semibold">Provider display name</span>
            <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} required maxLength={255} className="h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 text-sm" />
          </label>
        )}

        <button type="submit" className="h-11 rounded-xl border border-brand/30 bg-brand/15 px-4 text-sm font-semibold text-brand">Submit application</button>
      </form>
    </div>
  );
}
