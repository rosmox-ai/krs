"use client";

import { ClipboardList, Home, Plus, Tags, Wallet } from "lucide-react";

import { TabBarLink, TopNavLink, type NavItem } from "@/components/layout/nav-link";

const items: NavItem[] = [
  { href: "/portal", label: "Home", icon: Home, exact: true },
  { href: "/portal/new", label: "New order", icon: Plus },
  { href: "/portal/orders", label: "My orders", icon: ClipboardList },
  { href: "/portal/prices", label: "Prices", icon: Tags },
  { href: "/portal/account", label: "Account", icon: Wallet },
];

export function PortalTopNav() {
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
      {items.map((item) => (
        <TopNavLink key={item.href} item={item} />
      ))}
    </nav>
  );
}

export function PortalTabBar() {
  return (
    <nav
      aria-label="Main"
      className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface/95 backdrop-blur md:hidden"
    >
      {items.map((item) => (
        <TabBarLink key={item.href} item={item} />
      ))}
    </nav>
  );
}
