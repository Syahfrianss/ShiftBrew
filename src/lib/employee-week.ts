import type { EmployeeShift } from "@/features/shifts/queries";

export function listWeekShiftsForDisplay(shifts: EmployeeShift[]): EmployeeShift[] {
  return shifts.filter((shift) => !shift.cancelled_at);
}
