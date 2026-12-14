export default function Button({
  children,
  className = "",
  variant = "primary",
  type = "button",
  ...props
}) {
  const variants = {
    primary:
      "bg-brand text-white hover:bg-brand-hover focus-visible:outline-focus",
    secondary:
      "border border-brand/40 bg-transparent text-brand hover:bg-brand/10 focus-visible:outline-focus",
    ghost:
      "border border-border bg-surface text-ink hover:bg-surface-raised focus-visible:outline-focus",
  };

  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
