"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLink({ href, children, className = "", onClick }) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      onClick={onClick}
      className={`w-full rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        isActive
          ? "bg-brand/15 text-brand"
          : "text-muted hover:bg-white/5 hover:text-ink"
      } ${className}`}
    >
      {children}
    </Link>
  );
}
