import Link from "next/link";

export default function WelcomeAnnouncement() {
  return (
    <div className="relative overflow-hidden border-b border-border bg-surface/95 px-4 py-2 backdrop-blur-xl">
      {/* Quiet accent behind the message */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand/15 via-transparent to-aqua/10" />

      <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs sm:text-sm">
        <span className="font-semibold tracking-wide text-ink">
          Welcome to <span className="text-brand">PicknPay</span>
        </span>

        <span className="hidden h-1 w-1 rounded-full bg-aqua sm:block" />

        <span className="text-muted">
          Your neighborhood, one marketplace.
        </span>

        <Link
          href="/shops"
          className="font-semibold text-aqua transition-colors hover:text-brand focus-visible:rounded-sm"
        >
          Explore <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
