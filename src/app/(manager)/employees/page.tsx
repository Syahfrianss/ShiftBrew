import { requireRole } from "@/lib/auth";
import {
  listEmployeesWithMeta,
  listOutletsForSelect,
} from "@/features/employees/queries";
import { EmployeesClient } from "./employees-client";

export const instant = false;

export default async function EmployeesPage() {
  await requireRole("manager");
  const [employees, outlets] = await Promise.all([
    listEmployeesWithMeta(),
    listOutletsForSelect(),
  ]);

  return <EmployeesClient initialEmployees={employees} outlets={outlets} />;
}
