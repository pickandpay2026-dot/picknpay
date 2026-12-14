import Image from "next/image";
import Link from "next/link";

export default function MasonryCard({
  imageSrc,
  title,
  subtitle,
  href = "#",
  size = "medium",
  imageAlt,
}) {
  const sizeClasses = {
    small: "sm:h-16",
    medium: "sm:h-20",
    large: "sm:h-24",
    tall: "sm:h-28",
  };

  const heightClass = sizeClasses[size] || sizeClasses.medium;

  return (
    <Link
      href={href}
      aria-label={`${title}${subtitle ? `: ${subtitle}` : ""}`}
      className={`group relative isolate block h-36 w-full overflow-hidden rounded-md border border-border bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${heightClass}`}
    >
      {/* Card image */}
      <Image
        src={imageSrc}
        alt={imageAlt || title || ""}
        fill
        sizes="(max-width: 768px) 100vw, 33vw"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-200 motion-reduce:transition-none group-hover:scale-105 group-hover:opacity-60"
      />

      {/* Darken the photo enough for white text. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
      />

      {/* Photo label */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col gap-0.5 p-2">
        {subtitle && (
          <span className="truncate text-[9px] font-medium uppercase tracking-wide text-opal-lavender">
            {subtitle}
          </span>
        )}

        {title && (
          <h3 className="line-clamp-2 text-xs font-bold leading-tight text-white">
            {title}
          </h3>
        )}

        <span className="hidden items-center gap-1 text-[10px] font-medium text-white/90 sm:group-hover:inline-flex sm:group-focus-visible:inline-flex">
          Explore ↗
        </span>
      </div>

      {/* Subtle hover outline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-md border border-white/0 transition-colors group-hover:border-white/60 group-focus-visible:border-white/80"
      />
    </Link>
  );
}
