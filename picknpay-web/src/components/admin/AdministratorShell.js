"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import AdministratorSidebar from "@/components/admin/AdministratorSidebar";
import AdministratorHeader from "@/components/admin/AdministratorHeader";
import AccessDenied from "@/components/layout/AccessDenied";

export default function AdministratorShell({ children }) {
  const router = useRouter();
  const { isAuthenticated, isAdministrator, isLoading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center text-sm text-muted">
        Verifying administrator access...
      </main>
    );
  }

  if (!isAuthenticated) return null;
  if (!isAdministrator) {
    return <AccessDenied requiredRole="administrator" dashboardLabel="Dashboard" />;
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-pearl text-ink">
      <AdministratorSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        onToggle={() => setCollapsed((value) => !value)}
      />

      <div
        className={`relative min-h-screen ${
          collapsed ? "lg:ml-[84px]" : "lg:ml-[248px]"
        }`}
      >
        <div className="sticky top-0 z-30 flex h-16 items-center border-b border-border bg-surface/85 px-4 backdrop-blur-xl lg:hidden">
          <button
            type="button"
            aria-label="Open administrator navigation"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-ink"
          >
            <Menu size={19} aria-hidden="true" />
          </button>
          <p className="ml-3 text-sm font-semibold">PicknPay Command</p>
        </div>

        <AdministratorHeader />

        <main className="mx-auto w-full max-w-[1500px] px-3 pb-12 pt-4 sm:px-6 lg:px-8 lg:pt-6">
          {children}
        </main>
      </div>
    </div>
  );
}
