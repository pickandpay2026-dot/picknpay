"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import Header from "@/components/layout/Header";

export default function CustomerShell({ children }) {
  const router = useRouter();
  const { isAuthenticated, isCustomer, isAdministrator, isMerchant, isServiceProvider, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (!isCustomer) {
      if (isAdministrator) router.replace("/admin/dashboard");
      else if (isMerchant) router.replace("/merchant/dashboard");
      else if (isServiceProvider) router.replace("/service-provider/dashboard");
      else router.replace("/login");
    }
  }, [isAuthenticated, isCustomer, isAdministrator, isMerchant, isServiceProvider, isLoading, router]);

  if (isLoading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center text-sm text-muted">
        Checking your session...
      </main>
    );
  }

  if (!isAuthenticated || !isCustomer) return null;

  return (
    <div className="min-h-screen bg-pearl text-ink">
      <Header />
      <main className="mx-auto w-full max-w-[1600px] px-3 py-5 sm:px-5 lg:px-8">
        {children}
      </main>
    </div>
  );
}
