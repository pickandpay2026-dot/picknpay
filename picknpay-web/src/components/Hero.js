import Link from "next/link";
import HeroCarousel from "./HeroCarousel";

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-opal-lavender/20 blur-3xl" />
        <div className="absolute -left-20 top-64 h-64 w-64 rounded-full bg-aqua/15 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-56 w-56 rounded-full bg-iridescent-pink/10 blur-3xl" />
      </div>

      <div className="mx-auto grid w-full min-w-0 max-w-7xl grid-cols-1 items-center gap-6 px-4 py-8 sm:gap-10 sm:px-6 sm:py-12 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:py-16">
        <div className="w-full min-w-0 space-y-5 text-center lg:text-left">
          <span className="inline-flex max-w-full whitespace-normal rounded-full border border-brand/25 bg-surface/80 px-4 py-2 text-center text-xs font-semibold tracking-wide text-opal-lavender sm:text-sm">
            Your neighborhood marketplace
          </span>

          <h1 className="mx-auto max-w-xl text-3xl font-extrabold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:mx-0 lg:text-6xl">
            <span className="block">Your local</span>
            <span className="block text-brand">marketplace.</span>
          </h1>

          <p className="mx-auto w-full min-w-0 max-w-full text-sm leading-7 text-muted sm:max-w-xl sm:text-base lg:mx-0">
            Browse local shops, products and services. Choose delivery or pickup where available.
          </p>

          <div className="flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
            <Link
              href="/shops"
              className="hero-primary-action inline-flex min-h-12 w-full min-w-0 max-w-full items-center justify-center rounded-full px-5 py-3 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-aqua sm:w-auto sm:px-7"
            >
              Explore Shops
              <span aria-hidden="true" className="ml-2">→</span>
            </Link>

            <Link
              href="/services"
              className="inline-flex min-h-12 w-full min-w-0 max-w-full items-center justify-center rounded-full border border-brand/40 bg-surface/80 px-5 py-3 font-semibold text-ink backdrop-blur-md transition-colors hover:border-aqua hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-aqua sm:w-auto sm:px-7"
            >
              Find Local Services
              <span aria-hidden="true" className="ml-2">→</span>
            </Link>
          </div>
        </div>

        <div className="min-w-0">
          <HeroCarousel />
        </div>
      </div>
    </section>
  );
}
