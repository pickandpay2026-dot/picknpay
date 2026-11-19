
import Link from "next/link";
import HeroCarousel from "./HeroCarousel";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      {/* Soft color around the edges; keep it behind the content. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-opal-lavender/20 blur-3xl" />

        <div className="absolute -left-20 top-64 h-64 w-64 rounded-full bg-aqua/15 blur-3xl" />

        <div className="absolute bottom-0 right-1/4 h-56 w-56 rounded-full bg-iridescent-pink/10 blur-3xl" />
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:py-20">

        {/* Main message */}
        <div className="space-y-6 text-center lg:text-left">

          {/* Small market label */}
          <span
            className="pnp-enter pnp-enter-left inline-flex rounded-full border border-brand/25 bg-surface/80 px-4 py-2 text-xs font-semibold tracking-wide text-opal-lavender backdrop-blur-md sm:text-sm"
            style={{ animationDelay: "0ms" }}
          >
            Your neighborhood marketplace
          </span>

          {/* The repeated lines make the main value easy to scan. */}
          <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-6xl">

            <span
              className="pnp-enter pnp-enter-left block"
              style={{ animationDelay: "150ms" }}
            >
              Your needs.
            </span>

            <span
              className="pnp-enter pnp-enter-right block"
              style={{ animationDelay: "300ms" }}
            >
              Your budget.
            </span>

            <span
              className="pnp-enter pnp-enter-left block"
              style={{ animationDelay: "450ms" }}
            >
              Your delivery.
            </span>

            <span
              className="pnp-enter pnp-enter-right block text-brand"
              style={{ animationDelay: "600ms" }}
            >
              Your local options.
            </span>
          </h1>

          {/* Marketplace summary */}
          <p
            className="pnp-enter pnp-enter-up mx-auto max-w-xl text-sm leading-7 text-muted sm:text-base lg:mx-0"
            style={{ animationDelay: "800ms" }}
          >
            Shop nearby, find service providers you can reach, and choose
            delivery or pickup where available. Running a business? Join
            PicknPay and get in front of local customers.
          </p>

          {/* Primary paths */}
          <div className="flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">

            <Link
              href="/shops"
              className="pnp-enter pnp-enter-left neon-button inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-7 py-3 font-semibold text-white transition-colors hover:bg-[#b195ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-aqua"
              style={{ animationDelay: "1000ms" }}
            >
              Explore Shops
              <span aria-hidden="true" className="ml-2">
                →
              </span>
            </Link>

            <Link
              href="/services"
              className="pnp-enter pnp-enter-right inline-flex min-h-12 items-center justify-center rounded-full border border-brand/40 bg-surface/80 px-7 py-3 font-semibold text-ink backdrop-blur-md transition-colors hover:border-aqua hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-aqua"
              style={{ animationDelay: "1150ms" }}
            >
              Find Local Services
              <span aria-hidden="true" className="ml-2">
                →
              </span>
            </Link>
          </div>

          {/* Short promise below the calls to action */}
          <p
            className="pnp-enter pnp-enter-up text-xs font-medium tracking-wide text-subtle sm:text-sm"
            style={{ animationDelay: "1300ms" }}
          >
            Discover local businesses. Shop smarter. Get it delivered.
          </p>
        </div>

        {/* Marketplace carousel */}
        <div className="min-w-0">
          <HeroCarousel />
        </div>
      </div>
    </section>
  );
}
