import { Suspense } from "react";

import { BrandMark } from "@/components/layout/brand-mark";
import { UserMenu } from "@/components/layout/user-menu";
import { getBusinessProfile } from "@/modules/business/queries";

import { PortalTabBar, PortalTopNav } from "./_components/portal-nav";

export default async function PortalLayout({ children }: LayoutProps<"/portal">) {
  const business = await getBusinessProfile();

  return (
    <div className="min-h-dvh">
      <header className="no-print sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16">
          <BrandMark name={business.name} tagline={business.tagline} />
          <PortalTopNav />
          <Suspense fallback={<div className="size-9" />}>
            <UserMenu compact />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl px-4 pt-5 pb-28 sm:px-6 md:pt-8 md:pb-10">
        {children}
      </main>
      <PortalTabBar />
    </div>
  );
}
