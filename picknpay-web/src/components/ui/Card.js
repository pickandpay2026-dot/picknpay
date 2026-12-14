export default function Card({ children, className = "", as: Component = "article" }) {
  return (
    <Component
      className={`rounded-2xl border border-border bg-surface p-4 text-ink shadow-sm sm:p-5 ${className}`}
    >
      {children}
    </Component>
  );
}
