export default function SearchBar({
  placeholder = "Search",
  value,
  defaultValue,
  onChange,
  name = "search",
  className = "",
  ...inputProps
}) {
  return (
    <label className={`block ${className}`}>
      <span className="sr-only">{placeholder}</span>
      <input
        type="search"
        name={name}
        {...(value === undefined ? { defaultValue } : { value })}
        onChange={onChange}
        placeholder={placeholder}
        className="min-h-11 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/80 focus:border-brand focus:ring-2 focus:ring-brand/20"
        {...inputProps}
      />
    </label>
  );
}
