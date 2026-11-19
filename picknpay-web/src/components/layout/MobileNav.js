import Link from "next/link";

const links = [
  { href: "/dashboard", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/services", label: "Services" },
  { href: "/orders", label: "Orders" },
  { href: "/profile", label: "Profile" },
];

export default function MobileNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#14141c]/90 p-2 backdrop-blur-xl md:hidden">
      <div className="mx-auto grid max-w-xl grid-cols-5 gap-2 text-center">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-xl px-2 py-2 text-[11px] text-muted transition hover:bg-white/5 hover:text-ink"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
