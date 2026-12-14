"use client";

import { Bell, CalendarDays } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { ThemeToggle } from "@/lib/ThemeContext";

export default function AdministratorHeader() {
  const { user } = useAuth();
  const dateLabel = new Intl.DateTimeFormat("en-KE", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  }).format(new Date());

  return (
    <header className="flex min-h-20 items-center justify-between gap-4 border-b border-border bg-surface px-4 py-4 sm:px-6 lg:px-8">
      <div className="min-w-0">
        <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
          PicknPay operations
        </p>
        <h1 className="truncate text-xl font-bold text-ink sm:text-2xl">
          Administrator Command
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <div className="hidden min-h-10 items-center gap-2 rounded-xl border border-border bg-surface-raised px-3 text-xs text-muted md:flex">
          <CalendarDays size={15} aria-hidden="true" />
          <span>{dateLabel}</span>
        </div>
        <button
          type="button"
          aria-label="Notifications are not connected"
          title="Notifications are not connected"
          disabled
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-raised text-muted opacity-70"
        >
          <Bell size={17} aria-hidden="true" />
        </button>
        <div
          className="flex h-10 items-center gap-2 rounded-xl border border-border bg-surface-raised px-2"
          aria-label={`Signed in as ${user?.name || "administrator"}`}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand/15 text-xs font-bold text-brand">
            {user?.name?.charAt(0)?.toUpperCase() || "A"}
          </span>
          <span className="hidden max-w-32 truncate text-xs font-semibold text-ink sm:block">
            {user?.name || "Administrator"}
          </span>
        </div>
      </div>
    </header>
  );
}
