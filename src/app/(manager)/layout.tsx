import type { ReactNode } from "react";
import { requireRole } from "@/lib/auth";
import { ManagerShell } from "@/components/manager-shell";

export const instant = false;

export default async function ManagerLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("manager");

  return <ManagerShell fullName={user.fullName}>{children}</ManagerShell>;
}
