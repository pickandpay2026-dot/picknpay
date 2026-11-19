export default function Modal({ isOpen, onClose, title, children, className = "" }) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4">
      <div className={`glass-panel w-full max-w-lg rounded-2xl p-5 ${className}`}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-2.5 py-1 text-xs text-muted"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
