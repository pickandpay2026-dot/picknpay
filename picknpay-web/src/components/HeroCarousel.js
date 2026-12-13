"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Plus, Star } from "lucide-react";

const landingSlides = [
  {
    id: "local-shops",
    label: "Shop local",
    title: "Good finds, close to home",
    description: "Browse fresh food and everyday essentials from nearby shops.",
    items: [
      { name: "Fresh groceries", image: "/images/grocery-pnp.jpg", detail: "Everyday essentials", href: "/shops" },
      { name: "Market produce", image: "/images/fresh-food-pnp.jpg", detail: "Fresh from local shops", href: "/shops" },
      { name: "Home essentials", image: "/images/household-cleaning.jpg", detail: "Useful things for home", href: "/shops" },
    ],
  },
  {
    id: "delivery-options",
    label: "Delivery or pickup",
    title: "Get your order your way",
    description: "Choose delivery or pickup from the options each shop provides.",
    items: [
      { name: "Local delivery", image: "/images/local-delivery-pnp.jpg", detail: "From shops nearby", href: "/marketplace" },
      { name: "Home delivery", image: "/images/grocery-drop-pnp.jpg", detail: "To your doorstep", href: "/marketplace" },
      { name: "Store pickup", image: "/images/pickup-pnp.jpg", detail: "Collect when ready", href: "/marketplace" },
    ],
  },
  {
    id: "local-services",
    label: "Local services",
    title: "Find a hand when you need one",
    description: "Connect with local people offering practical services for home and everyday life.",
    items: [
      { name: "Home cleaning", image: "/images/cleaner-pnp.jpg", detail: "Help around the house", href: "/services" },
      { name: "Plumbing", image: "/images/plumbing-pnp.jpg", detail: "Repairs and maintenance", href: "/services" },
      { name: "Barbers & salons", image: "/images/barber-pnp.jpg", detail: "Personal care nearby", href: "/services" },
    ],
  },
];

export default function HeroCarousel({ slides = landingSlides }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [touchStart, setTouchStart] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });
  const totalSlides = slides.length;

  const showNext = useCallback(() => {
    setActiveIndex((current) => (current + 1) % totalSlides);
  }, [totalSlides]);

  const showPrevious = useCallback(() => {
    setActiveIndex((current) => (current - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = (event) => setReducedMotion(event.matches);

    preference.addEventListener("change", updatePreference);

    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (totalSlides < 2 || isPaused || reducedMotion) return undefined;

    const timer = window.setInterval(showNext, 6500);
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion, showNext, totalSlides]);

  if (!totalSlides) return null;

  const invalidSlide = slides.find(
    (slide) => !Array.isArray(slide.items) || slide.items.length !== 3,
  );

  if (invalidSlide) {
    console.error("HeroCarousel: Every slide must contain exactly 3 items.");
    return null;
  }

  const activeSlide = slides[activeIndex];
  const title = activeSlide.heading || activeSlide.title || "Featured picks";

  function handleTouchStart(event) {
    setTouchStart(event.touches[0].clientX);
  }

  function handleTouchEnd(event) {
    if (touchStart === null) return;

    const distance = touchStart - event.changedTouches[0].clientX;
    if (distance > 50) showNext();
    if (distance < -50) showPrevious();
    setTouchStart(null);
  }

  return (
    <section
      aria-label="Explore the PicknPay marketplace"
      aria-roledescription="carousel"
      className="w-full min-w-0 py-4 sm:py-6"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsPaused(false);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative overflow-hidden rounded-[26px] border border-white/10 bg-white/[0.035] p-3 shadow-[0_20px_48px_rgba(0,0,0,0.2)] backdrop-blur-xl sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(197,168,255,0.12),transparent_42%),radial-gradient(circle_at_bottom_left,rgba(117,240,237,0.08),transparent_38%)]"
        />

        <div className="relative">
          <div className="mb-4 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-opal-lavender">
                <Star size={12} fill="currentColor" aria-hidden="true" />
                {activeSlide.label || "PicknPay"}
              </span>
              <h2 className="text-base font-bold leading-tight tracking-tight text-ink sm:text-2xl">
                {title}
              </h2>
              {activeSlide.description && (
                <p className="mt-1.5 line-clamp-2 max-w-xl text-xs leading-5 text-muted sm:text-sm sm:leading-6">
                  {activeSlide.description}
                </p>
              )}
            </div>

            <div className="flex shrink-0 gap-2 self-end pt-1 sm:self-auto">
              <button
                type="button"
                onClick={showPrevious}
                aria-label="Previous slide"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-ink transition hover:border-brand/40 hover:bg-white/[0.09] sm:h-10 sm:w-10"
              >
                <ArrowLeft size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={showNext}
                aria-label="Next slide"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-ink transition hover:border-brand/40 hover:bg-white/[0.09] sm:h-10 sm:w-10"
              >
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            key={activeSlide.id || activeIndex}
            className="carousel-slide-enter grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-0 sm:gap-3"
            aria-live="off"
          >
            {activeSlide.items.map((item, index) => (
              <Fragment key={item.id || `${item.name}-${item.href || "marketplace"}-${index}`}>
                <Link
                  href={item.href || activeSlide.href || "/marketplace"}
                  aria-label={`${item.name}${item.detail ? `: ${item.detail}` : ""}`}
                  className="group relative h-[138px] min-w-0 overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] shadow-md transition duration-300 hover:-translate-y-0.5 hover:border-white/25 hover:shadow-lg sm:h-[230px] sm:rounded-2xl lg:h-[250px]"
                >
                  <Image
                    src={item.image}
                    alt=""
                    fill
                    loading="eager"
                    sizes="(max-width: 640px) 28vw, (max-width: 1024px) 24vw, 18vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#101016]/95 via-[#101016]/25 to-transparent" />
                  {item.badge && (
                    <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] truncate rounded-full border border-white/15 bg-black/25 px-2 py-1 text-[8px] font-medium uppercase tracking-wide text-white/85 backdrop-blur-md sm:left-3 sm:top-3 sm:text-[9px]">
                      {item.badge}
                    </span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 p-1.5 sm:p-3">
                    <p className="hidden truncate text-[9px] font-medium text-opal-lavender sm:block sm:text-[10px]">
                      {item.merchant || item.detail || activeSlide.label || "Nearby"}
                    </p>
                    <h3 className="line-clamp-2 text-[9px] font-semibold leading-3 tracking-tight text-white sm:mt-1 sm:text-sm sm:leading-5 sm:tracking-normal">
                      {item.name}
                    </h3>
                    {item.price && (
                      <p className="mt-1 hidden text-xs font-medium text-white/80 sm:block">
                        {item.price}
                      </p>
                    )}
                    <span className="mt-2 hidden items-center gap-1 text-[9px] font-semibold text-white/80 transition group-hover:text-white sm:inline-flex sm:text-[10px]">
                      {item.cta || "Explore"}
                      <ArrowRight size={11} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
                {index < 2 && (
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-5 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-opal-lavender shadow-sm backdrop-blur-md sm:h-8 sm:w-8"
                  >
                    <Plus size={13} strokeWidth={2.25} />
                  </span>
                )}
              </Fragment>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3 sm:mt-5">
            <p className="text-[10px] font-medium tabular-nums text-muted">
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(totalSlides).padStart(2, "0")}
            </p>
            <div className="flex items-center gap-2">
              {slides.map((slide, index) => (
                <button
                  key={slide.id || index}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Show ${slide.heading || slide.title || `slide ${index + 1}`}`}
                  aria-current={activeIndex === index ? "true" : undefined}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    activeIndex === index
                      ? "w-7 bg-brand"
                      : "w-2 bg-white/25 hover:bg-white/50"
                  }`}
                />
              ))}
            </div>
            <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
              Discover
            </span>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        Slide {activeIndex + 1} of {totalSlides}: {title}
      </p>
    </section>
  );
}
