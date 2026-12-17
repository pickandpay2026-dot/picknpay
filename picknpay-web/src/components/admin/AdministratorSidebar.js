"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingBag,
  Store,
  Users,
  Wrench,
  Star,
  Settings,
  X,
  Bike,
  CreditCard,
} from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

const navigation = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/business?tab=merchants", label: "Merchants", icon: Store },
  { href: "/admin/business?tab=providers", label: "Providers", icon: Wrench },
  { href: "/admin/business?tab=shops", label: "Shops", icon: ShoppingBag },
  { href: "/admin/business?tab=products", label: "Products", icon: Package },
  { href: "/admin/business?tab=services", label: "Services", icon: Wrench },
  { href: "/admin/riders", label: "Riders", icon: Bike },
  { href: "/admin/deliveries", label: "Deliveries", icon: Package },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/bookings", label: "Service bookings", icon: Wrench },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdministratorSidebar({
  collapsed,
  mobileOpen,
  onMobileClose,
  onToggle,
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const businessTab = searchParams.get("tab");
  const router = useRouter();
  const { user, logout } = useAuth();

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  const renderSidebar = (isCollapsed) => (
    <aside
      className={`relative flex h-full flex-col border-r border-border bg-surface ${
        isCollapsed ? "w-[84px]" : "w-[248px]"
      }`}
    >
      <div className="flex h-16 items-center border-b border-border px-4">
        <Link
          href="/admin/dashboard"
          onClick={onMobileClose}
          className="flex min-w-0 items-center gap-3"
          aria-label="PicknPay administrator overview"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand/30 bg-brand/15 text-sm font-extrabold text-brand">
            P
          </span>
          {!isCollapsed && (
            <span className="truncate text-[15px] font-bold tracking-tight text-ink">
              PicknPay <span className="text-brand">Admin</span>
            </span>
          )}
        </Link>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Administrator">
        {navigation.map((item) => {
          const Icon = item.icon;
          const itemPath = item.href.split("?")[0];
          const itemTab = item.href.split("?tab=")[1];
          const active = itemPath === "/admin/business"
            ? pathname === itemPath && (itemTab === (businessTab || "merchants"))
            : pathname === itemPath || pathname.startsWith(`${itemPath}/`);
          const implemented =
            item.href === "/admin/dashboard" ||
            item.href === "/admin/customers" ||
            item.href === "/admin/riders" ||
            item.href === "/admin/deliveries" ||
            item.href === "/admin/payments" ||
            item.href === "/admin/bookings" ||
            item.href.startsWith("/admin/business");

          const content = (
            <>
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${
                  active
                    ? "bg-brand/18 text-aqua"
                    : "text-muted group-hover:text-ink"
                }`}
              >
                <Icon size={18} aria-hidden="true" />
              </span>
              {!isCollapsed && (
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
              )}
              {!implemented && !isCollapsed && (
                <span className="text-[9px] font-bold uppercase tracking-widest text-subtle">
                  Unavailable
                </span>
              )}
              {active && (
                <span className="absolute -left-3 h-5 w-0.5 rounded-r-full bg-aqua" aria-hidden="true" />
              )}
            </>
          );

          if (!implemented) {
            return (
              <span
                key={item.href}
                title={`${item.label} management is not available`}
                aria-disabled="true"
                className={`group relative flex h-12 items-center gap-3 rounded-xl px-2 text-sm text-subtle opacity-70 ${
                  isCollapsed ? "justify-center" : ""
                }`}
              >
                {content}
              </span>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onMobileClose}
              aria-current={active ? "page" : undefined}
                className={`group relative flex h-12 items-center gap-3 rounded-xl px-2 text-sm focus-visible:ring-2 focus-visible:ring-focus ${
                active
                    ? "bg-brand/10 font-semibold text-ink"
                    : "text-muted hover:bg-surface-raised hover:text-ink"
              } ${isCollapsed ? "justify-center" : ""}`}
            >
              {content}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <div className={`flex items-center gap-3 ${isCollapsed ? "justify-center" : ""}`}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-brand/20 bg-brand/10 text-sm font-bold text-brand">
            {user?.name?.charAt(0)?.toUpperCase() || "A"}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{user?.name || "Administrator"}</p>
              <p className="truncate text-xs text-muted">Administrator</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-focus"
          >
            <LogOut size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggle}
        aria-label={isCollapsed ? "Expand administrator navigation" : "Collapse administrator navigation"}
        className="absolute -right-3 top-[72px] hidden h-8 w-8 items-center justify-center rounded-full border border-border bg-surface-raised text-muted hover:text-ink focus-visible:ring-2 focus-visible:ring-focus lg:flex"
      >
        {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
    </aside>
  );

  return (
    <>
      <div className="fixed inset-y-0 left-0 z-40 hidden lg:block">
        {renderSidebar(collapsed)}
      </div>

      <div
        className={`fixed inset-0 z-[70] lg:hidden ${
          mobileOpen ? "visible" : "invisible"
        }`}
        aria-hidden={!mobileOpen}
      >
        <button
          type="button"
          aria-label="Close administrator navigation"
          onClick={onMobileClose}
          className={`absolute inset-0 bg-black/65 ${mobileOpen ? "opacity-100" : "opacity-0"}`}
        />
        <div
          className={`absolute inset-y-0 left-0 ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <button
            type="button"
            onClick={onMobileClose}
            aria-label="Close administrator navigation"
            className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-raised text-ink"
          >
            <X size={16} />
          </button>
          {renderSidebar(false)}
        </div>
      </div>
    </>
  );
}
