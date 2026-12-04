"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const quickLinks = [
  { label: "Home", href: "/dashboard" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Shops", href: "/shops" },
  { label: "Services", href: "/services" },
  { label: "Orders", href: "/orders" },
  { label: "Account", href: "/profile" },
];

const supportLinks = [
  { label: "Help and support", href: "/help" },
  { label: "Terms of service", href: "/terms" },
  { label: "Privacy policy", href: "/privacy" },
];

const accountLinks = [
  { label: "Sign in", href: "/login" },
  { label: "Create an account", href: "/signup" },
  { label: "Dashboard", href: "/dashboard" },
];

export default function Footer() {
  const pathname = usePathname();

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return null;
  }

  const year = "2026";

  return (
    <footer className="border-t border-border bg-surface/90 px-4 py-8 backdrop-blur-xl sm:px-6 sm:py-10">
      <div className="mx-auto max-w-6xl">
        {/* Brand and links */}
        <div className="grid grid-cols-2 gap-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="text-xl font-bold text-brand">
              PicknPay
            </Link>

            <p className="mt-3 max-w-xs text-sm leading-6 text-muted">
              Shop from nearby merchants, get everyday essentials, and find
              local service providers.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="text-sm font-bold text-ink">Quick links</h3>

            <ul className="mt-3 space-y-2">
              {quickLinks.map((link) => (
                <li key={link.href + link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted transition-colors hover:text-brand"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="text-sm font-bold text-ink">Support</h3>

            <ul className="mt-3 space-y-2">
              {supportLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted transition-colors hover:text-brand"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account and contact */}
          <div>
            <h3 className="text-sm font-bold text-ink">Your account</h3>

            <ul className="mt-3 space-y-2">
              {accountLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted transition-colors hover:text-brand"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <h3 className="mt-5 text-sm font-bold text-ink">Need help?</h3>

            <p className="mt-2 text-sm text-muted">
              Email: support@picknpay.co.ke
              <br />
              Telephone: +254 727 555 076
            </p>
          </div>
        </div>

        {/* Small print */}
        <div className="mt-8 flex flex-col gap-3 border-t border-border pt-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} PicknPay. All rights reserved.</p>

          <div className="flex flex-wrap gap-4">
            <Link href="/privacy" className="hover:text-brand">
              Privacy policy
            </Link>

            <Link href="/terms" className="hover:text-brand">
              Terms of service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
