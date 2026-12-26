import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";
import { ManagerNav } from "@/components/manager-nav";

export const instant = false;

export default async function ManagerLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("manager");

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="text-sm font-semibold text-espresso">ShiftBrew</span>
            <ManagerNav />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{user.fullName}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
