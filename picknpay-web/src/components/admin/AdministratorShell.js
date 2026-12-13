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
    <div className="relative min-h-screen overflow-x-hidden bg-pearl text-ink">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-32 top-24 h-72 w-72 rounded-full bg-brand/10 blur-[110px]" />
        <div className="absolute right-[-8rem] top-[-6rem] h-[28rem] w-[28rem] rounded-full bg-aqua/[0.07] blur-[140px]" />
        <div className="absolute bottom-[-10rem] left-[35%] h-[24rem] w-[24rem] rounded-full bg-iridescent-pink/[0.05] blur-[130px]" />
      </div>

      <AdministratorSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        onToggle={() => setCollapsed((value) => !value)}
      />

      <div
        className={`relative min-h-screen transition-[margin] duration-300 ${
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

        <main className="mx-auto w-full max-w-[1500px] px-4 pb-12 pt-5 sm:px-6 lg:px-8 lg:pt-7">
          {children}
        </main>
      </div>
    </div>
  );
}
