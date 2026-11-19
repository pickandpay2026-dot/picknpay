const messages = [
  "Shop from local businesses",
  "Discover trusted service providers",
  "Choose delivery or pickup",
  "Find options that fit your budget",
];

export default function MarketplaceTicker() {
  return (
    <section
      aria-label="PicknPay marketplace highlights"
      className="ticker-glass relative overflow-hidden border-b border-white/[0.06]"
    >
      {/* Soft edge color */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand/[0.08] via-transparent to-aqua/[0.06]"
      />

      {/* Fade the moving text at both ends */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#191923] to-transparent sm:w-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#191923] to-transparent sm:w-20"
      />

      <div className="relative flex w-max animate-ticker motion-reduce:animate-none">
        {[0, 1].map((group) => (
          <div
            key={group}
            aria-hidden={group === 1}
            className="flex shrink-0 items-center gap-7 px-4 py-3 sm:gap-10 sm:px-6"
          >
            {messages.map((message) => (
              <span
                key={message}
                className="flex shrink-0 items-center gap-3 whitespace-nowrap text-xs font-medium tracking-wide text-ink/75 sm:text-sm"
              >
                <span
                  aria-hidden="true"
                  className="text-aqua drop-shadow-[0_0_7px_rgba(117,240,237,0.45)]"
                >
                  ✦
                </span>

                {message}
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}