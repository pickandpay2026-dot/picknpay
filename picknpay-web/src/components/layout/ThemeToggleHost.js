"use client";

import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/lib/ThemeContext";

const customerRoutes = [
  "/dashboard",
  "/cart",
  "/marketplace",
  "/products",
  "/shops",
  "/services",
  "/orders",
  "/budget",
  "/business-applications",
  "/settings",
  "/rider-application",
  "/notifications",
  "/profile",
];

const roleRoutes = ["/merchant", "/service-provider", "/rider", "/admin"];

function routeMatches(pathname, route) {
  return pathname === route || pathname.startsWith(`${route}/`);
}

export default function ThemeToggleHost() {
  const pathname = usePathname() || "/";
  const hasInlineToggle = pathname === "/"
    || customerRoutes.some((route) => routeMatches(pathname, route))
    || roleRoutes.some((route) => routeMatches(pathname, route));

  if (hasInlineToggle) return null;

  return (
    <ThemeToggle className="fixed bottom-4 right-4 z-[80] shadow-lg md:bottom-5 md:right-5" />
  );
}
