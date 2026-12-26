import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";

export const instant = false;

export default async function ManagerLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("manager");

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <span className="text-sm font-semibold text-espresso">ShiftBrew</span>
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
