import NavLink from "@/components/layout/NavLink";

const navItems = [
  [
    { href: "/cart", label: "Cart" },
    { href: "/dashboard", label: "Overview" },
    { href: "/marketplace", label: "Marketplace" },
    { href: "/products", label: "Products" },
    { href: "/shops", label: "Shops" },
    { href: "/services", label: "Services" },
    { href: "/bookings", label: "Appointments" },
  ],
  [
    { href: "/budget", label: "Budget" },
    { href: "/orders", label: "Orders" },
    { href: "/rider-application", label: "Rider application" },
    { href: "/business-applications", label: "Business applications" },
    { href: "/notifications", label: "Notifications" },
    { href: "/profile", label: "Profile" },
    { href: "/settings", label: "Settings" },
  ],
];

export default function Sidebar({ onNavigate }) {
  return (
    <div className="w-full flex-1 overflow-y-auto py-3">
      <div className="mb-5 flex items-center gap-3 overflow-hidden px-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/15 text-sm font-bold text-brand">
          PN
        </div>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Customer</p>
          <p className="truncate text-sm font-semibold text-ink">Browse PicknPay</p>
        </div>
      </div>

      {navItems.map((group, groupIndex) => (
        <nav key={groupIndex} aria-label={groupIndex === 0 ? "Marketplace" : "Your account"} className="mb-5 space-y-1.5">
          {group.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left"
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      ))}
    </div>
  );
}
