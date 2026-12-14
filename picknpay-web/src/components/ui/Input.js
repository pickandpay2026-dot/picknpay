export default function Input({ label, error, className = "", ...props }) {
  const inputClassName = `min-h-11 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/75 focus:border-brand focus:ring-2 focus:ring-brand/20 ${className}`;

  return (
    <label className="block w-full text-sm text-ink">
      {label ? <span className="mb-2 block font-medium">{label}</span> : null}
      <input className={inputClassName} {...props} />
      {error ? <span className="mt-1 block text-xs text-danger">{error}</span> : null}
    </label>
  );
}
