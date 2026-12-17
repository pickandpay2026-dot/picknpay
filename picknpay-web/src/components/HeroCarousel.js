"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";

export default function HeroCarousel({ slides = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const totalSlides = slides.length;
  const safeIndex = Math.min(activeIndex, Math.max(totalSlides - 1, 0));

  const showNext = useCallback(() => {
    setActiveIndex((current) => (current + 1) % totalSlides);
  }, [totalSlides]);

  const showPrevious = useCallback(() => {
    setActiveIndex((current) => (current - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = (event) => setReducedMotion(event.matches);

    setReducedMotion(preference.matches);
    preference.addEventListener("change", updatePreference);

    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (totalSlides < 2 || isPaused || reducedMotion) return undefined;

    const timer = window.setInterval(showNext, 7000);
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion, showNext, totalSlides]);

  if (!totalSlides) return null;

  const activeSlide = slides[safeIndex];

  return (
    <section
      aria-label="Current PicknPay listings"
      aria-roledescription="carousel"
      className="relative overflow-hidden rounded-[28px] border border-border bg-shopping-canvas p-4 shadow-[0_20px_55px_rgba(30,20,55,0.09)] sm:p-6"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsPaused(false);
        }
      }}
    >
      <div className="absolute -right-14 -top-16 h-52 w-52 rounded-full bg-brand/[0.08] blur-3xl" aria-hidden="true" />
      <div className="absolute -bottom-24 left-1/4 h-48 w-48 rounded-full bg-aqua/[0.12] blur-3xl" aria-hidden="true" />

      <div className="relative">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="inline-flex rounded-full border border-brand/15 bg-brand/[0.07] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brand">
              {activeSlide.label}
            </span>
            <h2 className="mt-3 max-w-lg text-xl font-bold leading-tight tracking-tight text-shopping-ink sm:text-2xl">
              {activeSlide.title}
            </h2>
            <p className="mt-1.5 max-w-xl text-xs leading-5 shopping-muted sm:text-sm sm:leading-6">
              {activeSlide.description}
            </p>
          </div>

          {totalSlides > 1 && (
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={showPrevious}
                aria-label="Previous listings"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-shopping-surface text-shopping-ink transition hover:border-brand/40 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <ArrowLeft size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={showNext}
                aria-label="Next listings"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-shopping-surface text-shopping-ink transition hover:border-brand/40 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <div
          key={activeSlide.id}
          className="grid gap-3 sm:gap-4"
          style={{ gridTemplateColumns: `repeat(${Math.min(activeSlide.items.length, 3)}, minmax(0, 1fr))` }}
          aria-live="off"
        >
          {activeSlide.items.slice(0, 3).map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="group relative flex min-h-48 min-w-0 flex-col justify-end overflow-hidden rounded-2xl border border-border bg-shopping-surface p-3 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:min-h-64 sm:p-4"
            >
              {item.image ? (
                <Image
                  src={item.image}
                  alt=""
                  fill
                  unoptimized
                  sizes="(max-width: 639px) 36vw, (max-width: 1023px) 35vw, 22vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-brand via-[#34234e] to-aqua/80 text-6xl font-black uppercase tracking-tight text-white/20 sm:text-8xl" aria-hidden="true">
                  {item.name.slice(0, 1)}
                </span>
              )}
              {item.image && (
                <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" aria-hidden="true" />
              )}

              <span className="relative min-w-0">
                {item.category && (
                  <span className="block truncate text-[9px] font-bold uppercase tracking-[0.14em] text-white/75 sm:text-[10px]">
                    {item.category}
                  </span>
                )}
                <span className="mt-1 block line-clamp-2 text-sm font-bold leading-5 text-white sm:text-base">
                  {item.name}
                </span>
                {item.detail && (
                  <span className="mt-1 block truncate text-[10px] text-white/75 sm:text-xs">
                    {item.detail}
                  </span>
                )}
                {item.price && (
                  <span className="mt-2 block text-xs font-bold text-white sm:text-sm">
                    {item.price}
                  </span>
                )}
              </span>

              <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-shopping-ink transition group-hover:bg-white group-hover:text-brand sm:right-4 sm:top-4">
                <ArrowUpRight size={16} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <Link href={activeSlide.href} className="inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline sm:text-sm">
            Browse {activeSlide.label.toLowerCase()} <ArrowRight size={14} aria-hidden="true" />
          </Link>
          {totalSlides > 1 && (
            <div className="flex items-center gap-2" aria-label="Listing categories">
              {slides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Show ${slide.label}`}
                  aria-current={safeIndex === index ? "true" : undefined}
                  className={`h-2 rounded-full transition-all ${safeIndex === index ? "w-7 bg-brand" : "w-2 bg-shopping-ink/20 hover:bg-shopping-ink/40"}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {activeSlide.title}, category {safeIndex + 1} of {totalSlides}.
      </p>
    </section>
  );
}
