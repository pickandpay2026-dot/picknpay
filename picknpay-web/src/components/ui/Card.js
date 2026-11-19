export default function Card({ children, className = "", as: Component = "article" }) {
  return (
    <Component
      className={`glass-panel rounded-2xl border border-white/10 p-4 sm:p-5 ${className}`}
    >
      {children}
    </Component>
  );
}
