import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";
import { EmployeeNav } from "@/components/employee-nav";

export const instant = false;

export default async function EmployeeLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("employee");

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <span className="text-sm font-semibold text-espresso">ShiftBrew</span>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{user.fullName}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-md px-4 py-6 pb-24">{children}</main>
      <EmployeeNav />
    </div>
  );
}
