import { requireRole } from "@/lib/auth";
import {
  listOutletsWithTimezone,
  listActiveEmployees,
  listShiftsForOutletWeek,
  type ShiftWithEmployee,
  type OutletOption,
  type EmployeeOption,
} from "@/features/shifts/queries";
import {
  startOfWeekInTz,
  endOfWeekInTz,
  formatWeekRange,
  toIsoInTz,
  formatDateLabel,
} from "@/lib/time";
import { ScheduleClient } from "./schedule-client";

export const instant = false;

type SearchParams = { outlet?: string; week?: string };

function parseWeekReference(value: string | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireRole("manager");
  const params = await searchParams;

  const outlets = await listOutletsWithTimezone();
  if (outlets.length === 0) {
    return (
      <ScheduleClient
        outlets={[]}
        selectedOutletId=""
        timezone="Asia/Jakarta"
        weekReference={toIsoInTz(new Date(), "Asia/Jakarta")}
        weekStart=""
        weekEnd=""
        weekLabel=""
        groups={[]}
        employees={[]}
      />
    );
  }

  const selectedOutletId =
    outlets.find((o) => o.id === params.outlet)?.id ?? outlets[0].id;
  const selectedOutlet = outlets.find((o) => o.id === selectedOutletId)!;
  const timezone = selectedOutlet.timezone;

  const weekReferenceDate = parseWeekReference(params.week, new Date());
  const monday = startOfWeekInTz(weekReferenceDate, timezone);
  const sunday = endOfWeekInTz(weekReferenceDate, timezone);
  const weekStart = toIsoInTz(monday, timezone);
  const weekEnd = toIsoInTz(sunday, timezone);
  const weekLabel = formatWeekRange(weekReferenceDate, timezone);
  const weekReference = toIsoInTz(weekReferenceDate, timezone);

  const [shifts, employees] = await Promise.all([
    listShiftsForOutletWeek(selectedOutletId, weekStart, weekEnd),
    listActiveEmployees(),
  ]);

  const groups = groupShiftsByDate(shifts, timezone);

  return (
    <ScheduleClient
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      timezone={timezone}
      weekReference={weekReference}
      weekStart={weekStart}
      weekEnd={weekEnd}
      weekLabel={weekLabel}
      groups={groups}
      employees={employees}
    />
  );
}

export type ShiftGroup = {
  date: string;
  dateLabel: string;
  shifts: ShiftWithEmployee[];
};

function groupShiftsByDate(
  shifts: ShiftWithEmployee[],
  timezone: string,
): ShiftGroup[] {
  const byDate = new Map<string, ShiftWithEmployee[]>();
  for (const shift of shifts) {
    const list = byDate.get(shift.work_date) ?? [];
    list.push(shift);
    byDate.set(shift.work_date, list);
  }
  const sortedDates = Array.from(byDate.keys()).sort();
  return sortedDates.map((date) => ({
    date,
    dateLabel: formatDateLabel(date, timezone),
    shifts: byDate.get(date)!,
  }));
}

export type { OutletOption, EmployeeOption };
