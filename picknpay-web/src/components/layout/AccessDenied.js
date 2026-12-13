"use client";

import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";

export default function AccessDenied({
  requiredRole = "this account",
  dashboardHref,
  dashboardLabel,
}) {
  const { isAdministrator, isMerchant, isServiceProvider, isDeliveryRider } = useAuth();
  const resolvedHref = dashboardHref || (
    isAdministrator ? "/admin/dashboard"
      : isMerchant ? "/merchant/dashboard"
        : isServiceProvider ? "/service-provider/dashboard"
          : isDeliveryRider ? "/rider/dashboard"
            : "/dashboard"
  );
  const resolvedLabel = dashboardLabel || (
    isAdministrator ? "administrator dashboard"
      : isMerchant ? "merchant dashboard"
        : isServiceProvider ? "service-provider dashboard"
          : isDeliveryRider ? "rider dashboard"
            : "dashboard"
  );

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4">
      <section className="glass-panel w-full max-w-lg rounded-3xl p-6 text-center sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-rose-300">Access denied</p>
        <h1 className="mt-3 text-2xl font-bold text-ink">This page is not available for your account</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          Sign in with {requiredRole} access or return to an area available to your current role.
        </p>
        <Link
          href={resolvedHref}
          className="mt-6 inline-flex rounded-xl border border-brand/30 bg-brand/15 px-4 py-3 text-sm font-semibold text-brand"
        >
          Go to {resolvedLabel}
        </Link>
      </section>
    </main>
  );
}
