"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, LogOut, Menu, UserRound, X } from "lucide-react";
import Sidebar from "@/components/layout/Sidebar";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { ThemeToggle } from "@/lib/ThemeContext";

export default function Header() {
  const router = useRouter();
  const { logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const drawerRef = useRef(null);
  const wasOpen = useRef(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  useEffect(() => {
    if (!menuOpen) {
      if (wasOpen.current) {
        menuButtonRef.current?.focus();
      }
      wasOpen.current = false;
      return undefined;
    }

    wasOpen.current = true;
    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        closeMenu();
        return;
      }

      if (event.key !== "Tab" || !drawerRef.current) return;

      const focusable = drawerRef.current.querySelectorAll(
        'a[href], button:not([disabled])',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface/90 backdrop-blur-xl shadow-[0_8px_24px_rgba(0,0,0,0.10)]">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-3 py-3 sm:px-5 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            ref={menuButtonRef}
            type="button"
            aria-label="Open navigation menu"
            aria-expanded={menuOpen}
            aria-controls="customer-navigation-drawer"
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-ink transition hover:border-brand/40 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Menu size={19} aria-hidden="true" />
          </button>

          <Link href="/" className="text-lg font-bold tracking-tight text-ink sm:text-xl">
            Pick<span className="text-brand">n</span>Pay
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/notifications"
            aria-label="Notifications"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-muted transition hover:bg-white/[0.08] hover:text-ink"
          >
            <Bell size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Alerts</span>
          </Link>
          <Link
            href="/profile"
            aria-label="Profile"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-muted transition hover:bg-white/[0.08] hover:text-ink"
          >
            <UserRound size={16} aria-hidden="true" />
            <span className="hidden sm:inline">Profile</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            className="inline-flex h-10 items-center rounded-xl border border-white/10 bg-white/[0.03] px-3 text-sm text-muted transition hover:bg-white/[0.08] hover:text-ink"
          >
            <LogOut size={16} aria-hidden="true" className="sm:hidden" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
      <div
        className={`fixed inset-0 z-[60] h-dvh w-full ${
          menuOpen ? "visible" : "invisible"
        }`}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeMenu}
          className={`absolute inset-0 bg-black/55 backdrop-blur-[2px] transition-opacity duration-300 ${
            menuOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          ref={drawerRef}
          id="customer-navigation-drawer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-navigation-title"
          className={`glass-panel absolute inset-y-0 left-0 flex h-dvh w-[min(88vw,360px)] flex-col border-y-0 border-l-0 rounded-none p-4 shadow-2xl transition-transform duration-300 ${
            menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="mb-2 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
                PicknPay
              </p>
              <h2
                id="customer-navigation-title"
                className="mt-1 text-lg font-semibold text-ink"
              >
                Your menu
              </h2>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeMenu}
              aria-label="Close navigation menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-ink transition hover:bg-white/[0.09]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <Sidebar onNavigate={closeMenu} />
        </aside>
      </div>
    </header>
  );
}
