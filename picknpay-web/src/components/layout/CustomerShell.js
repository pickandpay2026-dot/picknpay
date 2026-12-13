"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import Header from "@/components/layout/Header";
import AccessDenied from "@/components/layout/AccessDenied";

export default function CustomerShell({ children }) {
  const router = useRouter();
  const { isAuthenticated, isCustomer, isLoading } = useAuth();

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
        Checking your session...
      </main>
    );
  }

  if (!isAuthenticated) return null;
  if (!isCustomer) {
    return <AccessDenied requiredRole="customer" />;
  }

  return (
    <div className="min-h-screen bg-pearl text-ink">
      <Header />
      <main className="mx-auto w-full max-w-[1600px] px-3 py-5 sm:px-5 lg:px-8">
        {children}
      </main>
    </div>
  );
}
