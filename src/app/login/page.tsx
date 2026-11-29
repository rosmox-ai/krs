import { Leaf } from "lucide-react";
import { Suspense } from "react";

import { getBusinessProfile } from "@/modules/business/queries";

import { DemoAccounts } from "./demo-accounts";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const business = await getBusinessProfile();

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-brand p-12 text-brand-foreground lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="absolute -top-24 -right-24 size-96 rounded-full bg-white/10"
        />
        <div
          aria-hidden
          className="absolute -bottom-32 -left-20 size-[28rem] rounded-full bg-accent/30"
        />
        <div className="relative flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-full bg-white text-brand">
            <Leaf className="size-6" />
          </div>
          <div>
            <div className="text-lg font-semibold">{business.name}</div>
            <div className="text-sm text-white/80">{business.tagline}</div>
          </div>
        </div>
        <div className="relative max-w-md">
          <h2 className="text-3xl leading-tight font-semibold">
            Fresh orders, simple billing.
          </h2>
          <p className="mt-3 text-white/85">
            Customers place orders for each location. Orders, packing sheets and invoices are
            ready in one place.
          </p>
        </div>
        <div className="relative text-sm text-white/70">{business.address}</div>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex size-11 items-center justify-center rounded-full bg-brand text-brand-foreground">
              <Leaf className="size-6" />
            </div>
            <div>
              <div className="text-lg font-semibold">{business.name}</div>
              <div className="text-sm text-muted">{business.tagline}</div>
            </div>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1 mb-6 text-sm text-muted">Use your phone number and PIN.</p>
          <LoginForm />
          <Suspense fallback={null}>
            <DemoAccounts />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
