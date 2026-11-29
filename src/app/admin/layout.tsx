import { Suspense } from "react";

import { BrandMark } from "@/components/layout/brand-mark";
import { UserMenu } from "@/components/layout/user-menu";
import { getBusinessProfile } from "@/modules/business/queries";

import { AdminSidebarNav, AdminTabBar } from "./_components/admin-nav";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const business = await getBusinessProfile();

  return (
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center border-b border-border px-5">
          <BrandMark name={business.name} tagline="Management" />
        </div>
        <AdminSidebarNav />
        <div className="border-t border-border p-3">
          <Suspense fallback={<div className="h-9" />}>
            <UserMenu />
          </Suspense>
        </div>
      </aside>

      <div className="lg:pl-64 print:pl-0">
        {/* Mobile header */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur lg:hidden">
          <BrandMark name={business.name} />
          <Suspense fallback={<div className="size-9" />}>
            <UserMenu compact />
          </Suspense>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-10 print:max-w-none print:p-0">
          {children}
        </main>
      </div>

      <AdminTabBar />
    </div>
  );
}
