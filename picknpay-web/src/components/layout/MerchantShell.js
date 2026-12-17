"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { ThemeToggle } from "@/lib/ThemeContext";
import AccessDenied from "@/components/layout/AccessDenied";

export default function MerchantShell({ children }) {
  const router = useRouter();
  const { isAuthenticated, isMerchant, isLoading, logout } = useAuth();

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) return <main className="flex min-h-[70vh] items-center justify-center text-muted">Checking merchant access...</main>;
  if (!isAuthenticated) return null;
  if (!isMerchant) {
    return <AccessDenied requiredRole="merchant" />;
  }

  return (
    <div className="min-h-screen bg-pearl text-ink">
      <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-4 border-b border-border bg-surface px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link href="/merchant/dashboard" className="text-sm font-bold text-ink">Merchant workspace</Link>
          <nav aria-label="Merchant" className="flex items-center gap-1">
            <Link href="/merchant/dashboard" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted hover:bg-surface-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-focus">Overview</Link>
            <Link href="/merchant/orders" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted hover:bg-surface-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-focus">Orders</Link>
            <Link href="/merchant/payments" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-muted hover:bg-surface-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-focus">Payments</Link>
          </nav>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <button type="button" onClick={handleLogout} className="min-h-11 rounded-lg border border-border px-3 text-sm font-semibold text-muted hover:bg-surface-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-focus">Logout</button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1400px] px-4 pb-12 pt-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
