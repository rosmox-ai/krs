"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ComponentType } from "react";

import { cn } from "@/lib/utils";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Only highlight on an exact match (for section home pages). */
  exact?: boolean;
};

type ViewProps = { item: NavItem; active: boolean };

/**
 * The current path is only known at request time, so each link renders
 * un-highlighted in the prerendered shell and highlights once it streams in.
 */
function withActiveState(View: ComponentType<ViewProps>) {
  function Active({ item }: { item: NavItem }) {
    const pathname = usePathname();
    const active = item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`);
    return <View item={item} active={active} />;
  }
  return function NavLink({ item }: { item: NavItem }) {
    return (
      <Suspense fallback={<View item={item} active={false} />}>
        <Active item={item} />
      </Suspense>
    );
  };
}

function SidebarView({ item, active }: ViewProps) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
        active
          ? "bg-brand-soft text-brand-strong"
          : "text-muted hover:bg-surface-muted hover:text-foreground",
      )}
    >
      <Icon className="size-[18px] shrink-0" />
      {item.label}
    </Link>
  );
}

function TabBarView({ item, active }: ViewProps) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium",
        active ? "text-brand" : "text-muted",
      )}
    >
      <Icon className="size-[22px]" strokeWidth={active ? 2.25 : 1.75} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function TopNavView({ item, active }: ViewProps) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-lg px-3 py-2 text-sm font-medium",
        active ? "bg-brand-soft text-brand-strong" : "text-muted hover:text-foreground",
      )}
    >
      {item.label}
    </Link>
  );
}

export const SidebarLink = withActiveState(SidebarView);
export const TabBarLink = withActiveState(TabBarView);
export const TopNavLink = withActiveState(TopNavView);
