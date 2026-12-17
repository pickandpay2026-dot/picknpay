"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import Header from "@/components/layout/Header";
import AccessDenied from "@/components/layout/AccessDenied";

export default function CustomerShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isCustomer, isLoading } = useAuth();
  const publicCatalogPath = ["/marketplace", "/products", "/shops", "/services"]
    .some((path) => pathname === path || pathname.startsWith(`${path}/`));

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated && !publicCatalogPath) {
      router.replace("/login");
      return;
    }

  }, [isAuthenticated, isLoading, pathname, publicCatalogPath, router]);

  if (isLoading) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center text-sm text-muted">
        Checking your session...
      </main>
    );
  }

  if (!isAuthenticated && !publicCatalogPath) return null;
  if (isAuthenticated && !isCustomer && !publicCatalogPath) {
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
