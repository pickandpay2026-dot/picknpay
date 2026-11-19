export default function SearchBar({ placeholder = "Search", value, onChange, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="sr-only">{placeholder}</span>
      <input
        type="search"
        value={value || ""}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full rounded-xl border border-border bg-black/20 px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted/80 focus:border-aqua focus:ring-2 focus:ring-aqua/20"
      />
    </label>
  );
}
