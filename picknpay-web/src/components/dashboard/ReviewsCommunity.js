import { ArrowRight, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";

export default function ReviewsCommunity({ reviews = [], communityHighlights = [] }) {
  return (
    <section className="glass-panel mt-6 rounded-[26px] p-4 text-ink sm:p-5 lg:p-6">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-[22px] border border-white/10 bg-white/[0.035] p-4 backdrop-blur-md sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-aqua">
                Reviews
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
                Trusted by customers
              </h2>
            </div>
            <div className="rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1.5 text-xs font-semibold text-ink">
              {reviews.length}+ ratings
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {reviews.map((review) => (
              <article key={review.id} className="rounded-[18px] border border-white/10 bg-white/[0.035] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink">{review.customer}</p>
                    <p className="text-xs text-muted">{review.item}</p>
                  </div>
                  <div className="flex items-center gap-1 text-iridescent-pink">
                    {Array.from({ length: review.rating }).map((_, index) => (
                      <Star key={`${review.id}-star-${index}`} className="h-4 w-4 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-ink/80">“{review.summary}”</p>
              </article>
            ))}
          </div>
        </div>

        <div className="rounded-[22px] border border-brand/20 bg-brand/[0.06] p-4 backdrop-blur-md sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-opal-lavender">
                Community
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
                PicknPay community
              </h2>
            </div>
            <ShieldCheck className="h-6 w-6 text-aqua" aria-hidden="true" />
          </div>

          <div className="mt-5 rounded-[18px] border border-white/10 bg-white/[0.035] p-4">
            <p className="text-sm leading-7 text-ink/80">
              Join a neighborhood-first marketplace where customers discover trusted merchants,
              connect with local service experts and save on repeat essentials.
            </p>

            <ul className="mt-4 space-y-3">
              {communityHighlights.map((highlight) => (
                <li key={highlight} className="flex items-center gap-3 text-sm text-ink/90">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-aqua/10 text-aqua">
                    ✓
                  </span>
                  {highlight}
                </li>
              ))}
            </ul>
          </div>

          <Link
            href="/marketplace"
            className="mt-5 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/15 px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-brand/25"
          >
            Explore the community
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
