export default function Button({
  children,
  className = "",
  variant = "primary",
  type = "button",
  ...props
}) {
  const variants = {
    primary:
      "bg-brand text-white hover:opacity-90 focus-visible:outline-brand",
    secondary:
      "border border-brand/40 bg-transparent text-brand hover:bg-brand/10 focus-visible:outline-brand",
    ghost:
      "bg-surface text-ink hover:bg-white/5 focus-visible:outline-white",
  };

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-full px-4 py-2.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
