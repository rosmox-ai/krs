import { LogOut } from "lucide-react";

import { logout } from "@/lib/auth/actions";
import { getSessionUser } from "@/lib/auth/session";

/** Signed-in user's name with a sign-out button. Render inside <Suspense>. */
export async function UserMenu({ compact = false }: { compact?: boolean }) {
  const user = await getSessionUser();
  if (!user) return null;
  return (
    <form action={logout} className="flex min-w-0 items-center gap-2">
      {!compact ? (
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-sm font-semibold text-foreground">
            {user.name.charAt(0)}
          </div>
          <span className="truncate text-sm font-medium">{user.name}</span>
        </div>
      ) : null}
      <button
        type="submit"
        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface-muted hover:text-foreground"
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut className="size-[18px]" />
      </button>
    </form>
  );
}
