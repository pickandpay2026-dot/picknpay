import Link from "next/link";
import { ArrowRight, Store } from "lucide-react";

export default function FinalCTA() {
  return (
    <section
      aria-labelledby="final-cta-title"
      className="relative mx-auto my-10 max-w-7xl overflow-hidden rounded-[30px] border border-brand/10 bg-shopping-surface px-5 py-8 shadow-[0_18px_55px_rgba(35,24,55,0.08)] sm:my-14 sm:px-8 sm:py-10 lg:px-12"
    >
      <div aria-hidden="true" className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-brand/10 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-aqua/10 blur-3xl" />

      <div className="relative z-10 flex flex-col items-start justify-between gap-7 md:flex-row md:items-center">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-brand sm:text-xs">
            <Store size={14} aria-hidden="true" />
            Built around local businesses
          </span>

          <h2 id="final-cta-title" className="mt-4 text-2xl font-extrabold tracking-tight text-shopping-ink sm:text-3xl lg:text-4xl">
            Your next local find is closer than you think.
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-7 shopping-muted sm:text-base">
            Discover products, book a local service, or bring your business to
            the PicknPay marketplace.
          </p>
        </div>

        <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
          <Link href="/marketplace" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-shopping-brand px-5 text-sm font-bold text-white transition hover:bg-shopping-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            Explore PicknPay <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link href="/register" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-shopping-surface px-5 text-sm font-bold text-shopping-ink transition hover:border-brand/35 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
            Join as a partner
          </Link>
        </div>
      </div>
    </section>
  );
}
