export default function Dropdown({ label, children, className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-2 text-sm text-ink"
      >
        {label}
      </button>
      <div className="absolute right-0 z-10 mt-2 min-w-40 rounded-xl border border-border bg-surface/90 p-2 shadow-xl">
        {children}
      </div>
    </div>
  );
}
