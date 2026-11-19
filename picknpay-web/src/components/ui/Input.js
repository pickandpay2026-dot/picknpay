export default function Input({ label, error, className = "", ...props }) {
  const inputClassName = `w-full rounded-xl border border-border bg-black/20 px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/75 focus:border-aqua focus:ring-2 focus:ring-aqua/20 ${className}`;

  return (
    <label className="block w-full text-sm text-ink">
      {label ? <span className="mb-2 block font-medium">{label}</span> : null}
      <input className={inputClassName} {...props} />
      {error ? <span className="mt-1 block text-xs text-red-300">{error}</span> : null}
    </label>
  );
}
