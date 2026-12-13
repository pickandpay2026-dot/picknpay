"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";

const navigation = [
  { label: "Shops", href: "/shops" },
  { label: "Services", href: "/services" },
  { label: "Delivery", href: "/delivery" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const { isAuthenticated, isAdministrator, isDeliveryRider, logout } = useAuth();
  const dashboardHref = isAdministrator
    ? "/admin/dashboard"
    : isDeliveryRider
      ? "/rider/dashboard"
      : "/dashboard";
  const dashboardLabel = isAdministrator
    ? "Command"
    : isDeliveryRider
      ? "Rider"
      : "Dashboard";

  const isActive = (href) =>
    pathname === href || pathname.startsWith(`${href}/`);

  async function handleLogout() {
    await logout();
    setMenuOpen(false);
  }

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-surface/85 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.12)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Wordmark */}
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

        {/* Main links */}
        <div className="hidden items-center gap-8 md:flex">
          {navigation.map((item) => {
            const active = isActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative py-2 text-sm font-medium transition-colors duration-200 ${
                  active
                    ? "text-brand"
                    : "text-ink/75 hover:text-ink"
                }`}
              >
                {item.label}

                <span
                  className={`absolute -bottom-0.5 left-0 h-0.5 rounded-full bg-gradient-to-r from-brand to-[#75f0ed] transition-all duration-300 ${
                    active ? "w-full" : "w-0"
                  }`}
                />
              </Link>
            );
          })}
        </div>

        {/* Account links */}
        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <>
              <Link
                href={dashboardHref}
                className="rounded-full border border-white/15 px-5 py-2 text-sm font-semibold text-ink transition-all duration-200 hover:border-brand/60 hover:bg-white/5"
              >
                {dashboardLabel}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full bg-gradient-to-r from-brand to-[#8060dc] px-5 py-2 text-sm font-semibold text-white shadow-[0_0_20px_rgba(155,117,255,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_28px_rgba(155,117,255,0.35)]"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-full border border-white/15 px-5 py-2 text-sm font-semibold text-ink transition-all duration-200 hover:border-brand/60 hover:bg-white/5"
              >
                Sign in
              </Link>

              <Link
                href="/register"
                className="rounded-full bg-gradient-to-r from-brand to-[#8060dc] px-5 py-2 text-sm font-semibold text-white shadow-[0_0_20px_rgba(155,117,255,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_0_28px_rgba(155,117,255,0.35)]"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        {/* Menu control */}
        <button
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-ink transition-colors hover:border-brand/40 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand md:hidden"
        >
          <span className="sr-only">
            {menuOpen ? "Close menu" : "Open menu"}
          </span>

          <span className="flex w-5 flex-col gap-1.5">
            <span
              className={`h-0.5 w-full rounded-full bg-current transition-transform duration-200 ${
                menuOpen ? "translate-y-2 rotate-45" : ""
              }`}
            />
            <span
              className={`h-0.5 w-full rounded-full bg-current transition-opacity duration-200 ${
                menuOpen ? "opacity-0" : "opacity-100"
              }`}
            />
            <span
              className={`h-0.5 w-full rounded-full bg-current transition-transform duration-200 ${
                menuOpen ? "-translate-y-2 -rotate-45" : ""
              }`}
            />
          </span>
        </button>
      </div>

      {/* Mobile menu */}
      <div
        id="mobile-navigation"
        className={`grid transition-[grid-template-rows,opacity] duration-300 md:hidden ${
          menuOpen
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0"
        }`}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        <div className="overflow-hidden">
          <div className="border-t border-white/10 bg-[#191923]/95 px-4 py-4">
            <div className="mx-auto flex max-w-7xl flex-col gap-1">
              {navigation.map((item) => {
                const active = isActive(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      active
                        ? "bg-brand/15 text-brand"
                        : "text-ink/80 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
                {isAuthenticated ? (
                  <>
                    <Link
                      href={dashboardHref}
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl border border-white/15 px-4 py-3 text-center text-sm font-semibold text-ink transition-colors hover:bg-white/5"
                    >
                      {dashboardLabel}
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="rounded-xl bg-gradient-to-r from-brand to-[#8060dc] px-4 py-3 text-center text-sm font-semibold text-white transition-opacity hover:opacity-90"
                    >
                      Logout
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl border border-white/15 px-4 py-3 text-center text-sm font-semibold text-ink transition-colors hover:bg-white/5"
                    >
                      Sign in
                    </Link>

                    <Link
                      href="/register"
                      onClick={() => setMenuOpen(false)}
                      className="rounded-xl bg-gradient-to-r from-brand to-[#8060dc] px-4 py-3 text-center text-sm font-semibold text-white transition-opacity hover:opacity-90"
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
