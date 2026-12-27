import { requireRole } from "@/lib/auth";
import { getDashboardAttendance } from "@/features/attendance/queries";
import { listOutletsWithTimezone } from "@/features/shifts/queries";
import {
  accumulateDashboardBucket,
  attendanceStatusLabel,
  belongsToDashboardToday,
  computeAttendanceStatus,
  emptyDashboardBuckets,
  type AttendanceRef,
  type AttendanceStatus,
  type DashboardBuckets,
  type ShiftWindow,
} from "@/lib/attendance-status";
import { todayInTz, yesterdayInTz } from "@/lib/time";
import { DashboardClient } from "./dashboard-client";

export const instant = false;

type SearchParams = { outlet?: string };

export type DashboardShiftView = {
  shift_id: string;
  employee_name: string;
  starts_at: string;
  ends_at: string;
  status: AttendanceStatus;
  statusLabel: string;
  isLate: boolean;
  lateMinutes: number;
  clockInAt: string | null;
  clockOutAt: string | null;
  fromYesterday: boolean;
};

export type DashboardOutletGroup = {
  outlet_id: string;
  outlet_name: string;
  outlet_timezone: string;
  buckets: DashboardBuckets;
  shifts: DashboardShiftView[];
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireRole("manager");
  const params = await searchParams;
  const now = new Date();

  const [items, outlets] = await Promise.all([
    getDashboardAttendance(),
    listOutletsWithTimezone(),
  ]);

  const selectedOutletId =
    outlets.find((o) => o.id === params.outlet)?.id ?? "";

  const qualifying = items.filter((item) => {
    const window: ShiftWindow = {
      startsAt: new Date(item.starts_at),
      endsAt: new Date(item.ends_at),
    };
    const attendance: AttendanceRef | null = item.attendance
      ? {
          clockInAt: new Date(item.attendance.clock_in_at),
          clockOutAt: item.attendance.clock_out_at
            ? new Date(item.attendance.clock_out_at)
            : null,
          lateMinutes: item.attendance.late_minutes,
        }
      : null;
    const today = todayInTz(item.outlet_timezone, now);
    const yesterday = yesterdayInTz(item.outlet_timezone, now);
    return belongsToDashboardToday(
      {
        workDate: item.work_date,
        shift: window,
        attendance,
      },
      now,
      today,
      yesterday,
    );
  });

  const visible = selectedOutletId
    ? qualifying.filter((i) => i.outlet_id === selectedOutletId)
    : qualifying;

  const groups = groupByOutlet(visible, now);

  if (selectedOutletId) {
    const outlet = outlets.find((o) => o.id === selectedOutletId);
    if (outlet && !groups.some((g) => g.outlet_id === outlet.id)) {
      groups.push({
        outlet_id: outlet.id,
        outlet_name: outlet.name,
        outlet_timezone: outlet.timezone,
        buckets: emptyDashboardBuckets(),
        shifts: [],
      });
    }
  }

  return (
    <DashboardClient
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      groups={groups}
    />
  );
}

function groupByOutlet(
  items: Awaited<ReturnType<typeof getDashboardAttendance>>,
  now: Date,
): DashboardOutletGroup[] {
  const byOutlet = new Map<string, DashboardOutletGroup>();
  for (const item of items) {
    const today = todayInTz(item.outlet_timezone, now);
    const fromYesterday = item.work_date !== today;

    const window: ShiftWindow = {
      startsAt: new Date(item.starts_at),
      endsAt: new Date(item.ends_at),
    };
    const attendance: AttendanceRef | null = item.attendance
      ? {
          clockInAt: new Date(item.attendance.clock_in_at),
          clockOutAt: item.attendance.clock_out_at
            ? new Date(item.attendance.clock_out_at)
            : null,
          lateMinutes: item.attendance.late_minutes,
        }
      : null;
    const result = computeAttendanceStatus(window, attendance, now);

    let group = byOutlet.get(item.outlet_id);
    if (!group) {
      group = {
        outlet_id: item.outlet_id,
        outlet_name: item.outlet_name,
        outlet_timezone: item.outlet_timezone,
        buckets: emptyDashboardBuckets(),
        shifts: [],
      };
      byOutlet.set(item.outlet_id, group);
    }

    accumulateDashboardBucket(group.buckets, result);
    group.shifts.push({
      shift_id: item.shift_id,
      employee_name: item.employee_name,
      starts_at: item.starts_at,
      ends_at: item.ends_at,
      status: result.status,
      statusLabel: attendanceStatusLabel(result.status),
      isLate: result.isLate,
      lateMinutes: result.lateMinutes,
      clockInAt: item.attendance?.clock_in_at ?? null,
      clockOutAt: item.attendance?.clock_out_at ?? null,
      fromYesterday,
    });
  }

  return Array.from(byOutlet.values()).sort((a, b) =>
    a.outlet_name.localeCompare(b.outlet_name),
  );
}
