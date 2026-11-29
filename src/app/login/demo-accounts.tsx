import { Building2, Store } from "lucide-react";
import { connection } from "next/server";

import { demoLogin, isDemoMode } from "@/lib/auth/actions";
import { customerRepository } from "@/modules/customers/repository";
import { userRepository } from "@/modules/users/repository";

/** One-tap sign-in buttons for demos. Hidden when DEMO_MODE=false. */
export async function DemoAccounts() {
  await connection(); // reflect current users and DEMO_MODE, not build-time values
  if (!(await isDemoMode())) return null;
  const [users, customers] = await Promise.all([
    userRepository.findMany({ where: { active: true } }),
    customerRepository.findMany(),
  ]);
  const customerName = new Map(customers.map((c) => [c.id, c.name]));

  return (
    <div className="mt-8">
      <div className="mb-3 flex items-center gap-3 text-xs font-medium tracking-wide text-muted uppercase">
        <span className="h-px flex-1 bg-border" />
        Demo – sign in as
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="grid gap-2">
        {users.map((u) => {
          const Icon = u.role === "client" ? Building2 : Store;
          return (
            <form key={u.id} action={demoLogin.bind(null, u.id)}>
              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5 text-left hover:border-brand/50 hover:bg-brand-soft/40"
              >
                <Icon className="size-5 shrink-0 text-brand" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {u.role === "client" ? "Customer" : "Owner"}
                  </span>
                  <span className="block truncate text-xs text-muted">
                    {u.role === "client" ? customerName.get(u.customerId ?? "") : "Management side"}
                  </span>
                </span>
              </button>
            </form>
          );
        })}
      </div>
    </div>
  );
}
