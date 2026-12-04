"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { ThemeToggle } from "@/lib/ThemeContext";

export default function ServiceProviderShell({ children }) {
  const router = useRouter();
  const { isAuthenticated, isServiceProvider, isAdministrator, isMerchant, isLoading, logout } = useAuth();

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
    if (!isServiceProvider) {
      if (isAdministrator) router.replace("/admin/dashboard");
      else if (isMerchant) router.replace("/merchant/dashboard");
      else router.replace("/dashboard");
    }
  }, [isAuthenticated, isServiceProvider, isAdministrator, isMerchant, isLoading, router]);

  if (isLoading) return <main className="flex min-h-[70vh] items-center justify-center text-muted">Checking provider access...</main>;
  if (!isAuthenticated || !isServiceProvider) return null;

  return (
    <div className="min-h-screen bg-pearl text-ink">
      <header className="flex items-center justify-between border-b border-border bg-surface/90 px-4 py-4 backdrop-blur-xl sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-aqua">Service provider command</p>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button type="button" onClick={handleLogout} className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-muted hover:text-ink">Logout</button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1400px] px-4 pb-12 pt-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
