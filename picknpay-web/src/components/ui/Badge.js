export default function Badge({ children, className = "", tone = "default" }) {
  const tones = {
    default: "border border-brand/25 bg-brand/10 text-brand",
    success: "border border-success/25 bg-success/10 text-success",
    warning: "border border-warning/25 bg-warning/10 text-warning",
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
