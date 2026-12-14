"use client";

import { useAuth } from "@/lib/AuthContext";

export default function DashboardHero() {
  const { user } = useAuth();

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand">Operations overview</p>
          <h2 className="mt-1 text-2xl font-bold text-ink">Administrator dashboard</h2>
          <p className="mt-2 text-sm text-muted">Welcome back, {user?.name || "Administrator"}</p>
        </div>
        <span className="inline-flex min-h-9 items-center rounded-full border border-success/25 bg-success/10 px-3 text-xs font-semibold text-success">Session active</span>
      </div>
      <p className="mt-4 max-w-3xl text-sm leading-6 text-muted">
        Customer registration metrics and business oversight are available. Order and review reporting are not connected.
      </p>
    </section>
  );
}
