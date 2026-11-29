"use client";

import {
  BarChart3,
  Building2,
  Carrot,
  ClipboardList,
  LayoutDashboard,
  Menu,
  ReceiptText,
  Settings,
  Sheet,
  Tags,
  Wallet,
} from "lucide-react";

import { SidebarLink, TabBarLink, type NavItem } from "@/components/layout/nav-link";

export const adminNavGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Daily work",
    items: [
      { href: "/admin", label: "Today", icon: LayoutDashboard, exact: true },
      { href: "/admin/orders", label: "Orders", icon: ClipboardList },
      { href: "/admin/order-sheet", label: "Order sheet", icon: Sheet },
      { href: "/admin/invoices", label: "Invoices", icon: ReceiptText },
      { href: "/admin/payments", label: "Payments", icon: Wallet },
    ],
  },
  {
    label: "Setup",
    items: [
      { href: "/admin/items", label: "Items", icon: Carrot },
      { href: "/admin/customers", label: "Customers", icon: Building2 },
      { href: "/admin/price-lists", label: "Price lists", icon: Tags },
    ],
  },
  {
    label: "Insights",
    items: [
      { href: "/admin/reports", label: "Reports", icon: BarChart3 },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

const tabItems: NavItem[] = [
  { href: "/admin", label: "Today", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/order-sheet", label: "Sheet", icon: Sheet },
  { href: "/admin/invoices", label: "Invoices", icon: ReceiptText },
  { href: "/admin/more", label: "More", icon: Menu },
];

export function AdminSidebarNav() {
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main">
      {adminNavGroups.map((group) => (
        <div key={group.label}>
          <div className="px-3 pb-1.5 text-xs font-medium tracking-wide text-muted/80 uppercase">
            {group.label}
          </div>
          <div className="space-y-0.5">
            {group.items.map((item) => (
              <SidebarLink key={item.href} item={item} />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function AdminTabBar() {
  return (
    <nav
      aria-label="Main"
      className="no-print pb-safe fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-surface/95 backdrop-blur lg:hidden"
    >
      {tabItems.map((item) => (
        <TabBarLink key={item.href} item={item} />
      ))}
    </nav>
  );
}

export function AdminMoreLinks() {
  return (
    <div className="space-y-5">
      {adminNavGroups.map((group) => (
        <section key={group.label}>
          <h2 className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
            {group.label}
          </h2>
          <div className="space-y-1 rounded-lg border border-border bg-surface p-2">
            {group.items.map((item) => (
              <SidebarLink key={item.href} item={item} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
