import { requireRole } from "@/lib/auth";
import {
  listAttendanceForManager,
  listCorrectionsForShifts,
  type AttendanceCorrectionEntry,
  type ManagerAttendanceItem,
} from "@/features/attendance/queries";
import {
  listActiveEmployees,
  listOutletsWithTimezone,
  type EmployeeOption,
  type OutletOption,
} from "@/features/shifts/queries";
import {
  endOfMonthInTz,
  shiftDurationMinutes,
  startOfMonthInTz,
  toIsoInTz,
} from "@/lib/time";
import { AttendanceClient } from "./attendance-client";

export const instant = false;

type SearchParams = {
  start?: string;
  end?: string;
  outlet?: string;
  employee?: string;
};

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function resolveDate(value: string | undefined, fallback: string): string {
  if (!value || !DATE_REGEX.test(value)) return fallback;
  return value;
}

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireRole("manager");
  const params = await searchParams;
  const now = new Date();

  const [outlets, employees] = await Promise.all([
    listOutletsWithTimezone(),
    listActiveEmployees(),
  ]);

  const tz = outlets[0]?.timezone ?? "Asia/Jakarta";
  const defaultStart = toIsoInTz(startOfMonthInTz(now, tz), tz);
  const defaultEnd = toIsoInTz(endOfMonthInTz(now, tz), tz);

  const startDate = resolveDate(params.start, defaultStart);
  const endDate = resolveDate(params.end, defaultEnd);
  const selectedOutletId = outlets.find((o) => o.id === params.outlet)?.id ?? "";
  const selectedEmployeeId = employees.find((e) => e.id === params.employee)?.id ?? "";

  const items = await listAttendanceForManager({
    startDate,
    endDate,
    outletId: selectedOutletId || undefined,
    employeeId: selectedEmployeeId || undefined,
  });

  const shiftIds = items.map((i) => i.shift_id);
  const corrections = await listCorrectionsForShifts(shiftIds);
  const correctionsByShift: Record<string, AttendanceCorrectionEntry[]> = {};
  for (const correction of corrections) {
    const list = correctionsByShift[correction.shift_id] ?? [];
    list.push(correction);
    correctionsByShift[correction.shift_id] = list;
  }

  const totalMinutes = items.reduce((sum, item) => {
    if (item.clock_in_at && item.clock_out_at) {
      return (
        sum +
        shiftDurationMinutes(
          new Date(item.clock_in_at),
          new Date(item.clock_out_at),
        )
      );
    }
    return sum;
  }, 0);

  return (
    <AttendanceClient
      outlets={outlets}
      employees={employees}
      selectedOutletId={selectedOutletId}
      selectedEmployeeId={selectedEmployeeId}
      startDate={startDate}
      endDate={endDate}
      items={items}
      correctionsByShift={correctionsByShift}
      totalMinutes={totalMinutes}
    />
  );
}

export type { ManagerAttendanceItem, AttendanceCorrectionEntry, EmployeeOption, OutletOption };
