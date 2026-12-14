"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { ThemeToggle } from "@/lib/ThemeContext";
import CartButton from "@/components/layout/CartButton";
import MarketplaceSearch from "@/components/layout/MarketplaceSearch";

const navigation = [
  { label: "Marketplace", href: "/marketplace" },
  { label: "Shops", href: "/shops" },
  { label: "Products", href: "/products" },
  { label: "Services", href: "/services" },
  { label: "Delivery", href: "/delivery" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const {
    isAuthenticated,
    isAdministrator,
    isDeliveryRider,
    isMerchant,
    isServiceProvider,
    logout,
  } = useAuth();

  const dashboardHref = isAdministrator
    ? "/admin/dashboard"
    : isDeliveryRider
      ? "/rider/dashboard"
      : isMerchant
        ? "/merchant/dashboard"
        : isServiceProvider
          ? "/service-provider/dashboard"
          : "/dashboard";
  const dashboardLabel = isAdministrator
    ? "Command"
    : isDeliveryRider
      ? "Rider workspace"
      : isMerchant
        ? "Merchant workspace"
        : isServiceProvider
          ? "Provider workspace"
          : "Dashboard";

  const isActive = (href) =>
    pathname === href || pathname.startsWith(`${href}/`);

  async function handleLogout() {
    await logout();
    setMenuOpen(false);
  }

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-surface/90 shadow-[0_8px_32px_rgba(0,0,0,0.12)] backdrop-blur-2xl">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex min-h-16 items-center justify-between gap-3 py-2">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2"
            onClick={() => setMenuOpen(false)}
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-[#c5a8ff] via-[#9b75ff] to-[#75f0ed] text-sm font-extrabold text-[#191923] shadow-[0_0_22px_rgba(155,117,255,0.25)] transition-transform duration-300 group-hover:rotate-6">
              P
            </span>
            <span className="text-lg font-bold tracking-tight text-ink sm:text-xl">
              Pick<span className="text-brand">n</span>Pay
            </span>
          </Link>

          <div className="hidden items-center gap-5 xl:flex">
            {navigation.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative py-2 text-sm font-medium transition-colors ${
                    active ? "text-brand" : "text-ink/75 hover:text-ink"
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute -bottom-0.5 left-0 h-0.5 rounded-full bg-gradient-to-r from-brand to-aqua transition-all duration-300 ${
                      active ? "w-full" : "w-0"
                    }`}
                  />
                </Link>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <CartButton />
            <ThemeToggle />

            <div className="hidden items-center gap-2 md:flex">
              {isAuthenticated ? (
                <>
                  <Link
                    href={dashboardHref}
                    className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold text-ink transition-colors hover:border-brand/50 hover:bg-surface-raised"
                  >
                    {dashboardLabel}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold text-ink transition-colors hover:border-brand/50 hover:bg-surface-raised"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
                  >
                    Get started
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-ink transition-colors hover:border-brand/40 hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus xl:hidden"
            >
              <span className="sr-only">
                {menuOpen ? "Close menu" : "Open menu"}
              </span>
              <span className="flex w-5 flex-col gap-1.5" aria-hidden="true">
                <span className={`h-0.5 w-full rounded-full bg-current transition-transform duration-200 ${menuOpen ? "translate-y-2 rotate-45" : ""}`} />
                <span className={`h-0.5 w-full rounded-full bg-current transition-opacity duration-200 ${menuOpen ? "opacity-0" : "opacity-100"}`} />
                <span className={`h-0.5 w-full rounded-full bg-current transition-transform duration-200 ${menuOpen ? "-translate-y-2 -rotate-45" : ""}`} />
              </span>
            </button>
          </div>
        </div>

        <div className="w-full pb-3">
          <MarketplaceSearch className="w-full" />
        </div>
      </div>

      <div
        id="mobile-navigation"
        className={`grid transition-[grid-template-rows,opacity] duration-300 xl:hidden ${
          menuOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        <div className="overflow-hidden">
          <div className="border-t border-border bg-surface px-4 py-4">
            <div className="mx-auto flex max-w-7xl flex-col gap-1">
              {navigation.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-medium transition-colors ${
                      active ? "bg-brand/10 text-brand" : "text-ink hover:bg-surface-raised"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-4">
                {isAuthenticated ? (
                  <>
                    <Link
                      href={dashboardHref}
                      onClick={() => setMenuOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-center text-sm font-semibold text-ink"
                    >
                      {dashboardLabel}
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 text-center text-sm font-semibold text-white"
                    >
                      Log out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-center text-sm font-semibold text-ink"
                    >
                      Sign in
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMenuOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 text-center text-sm font-semibold text-white"
                    >
                      Get started
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
