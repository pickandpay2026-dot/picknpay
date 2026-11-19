export default function Badge({ children, className = "", tone = "default" }) {
  const tones = {
    default: "border border-brand/25 bg-brand/10 text-brand",
    success: "border border-emerald-400/20 bg-emerald-500/10 text-emerald-300",
    warning: "border border-amber-400/20 bg-amber-500/10 text-amber-300",
    muted: "border border-border bg-surface text-muted",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
