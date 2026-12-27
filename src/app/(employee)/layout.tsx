import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { EmployeeNav } from "@/components/employee-nav";

export const instant = false;

export default async function EmployeeLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("employee");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-background px-4 py-3">
        <span className="font-heading text-sm font-bold tracking-tight text-espresso">
          ShiftBrew
        </span>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <span className="text-sm text-muted-foreground">{user.fullName}</span>
          <LogoutButton />
        </div>
      </header>
      <main className="flex-1 px-4 py-6 pb-28">
        <div className="glass mx-auto w-full max-w-md p-4 sm:p-5">
          {children}
        </div>
      </main>
      <EmployeeNav />
    </div>
  );
}
