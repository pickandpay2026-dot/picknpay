export default function Avatar({ name, size = "md", className = "" }) {
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-14 w-14 text-base",
  };

  const initials = (name || "PN")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div
      className={`flex items-center justify-center rounded-full bg-gradient-to-br from-brand to-aqua font-bold text-slate-950 ${sizes[size]} ${className}`}
      aria-label={name || "Customer profile"}
      title={name || "Customer profile"}
    >
      {initials}
    </div>
  );
}
