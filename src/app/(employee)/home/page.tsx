import { requireRole } from "@/lib/auth";
import {
  listEmployeeShiftsForWeek,
  getEmployeeTimezone,
  type EmployeeShift,
} from "@/features/shifts/queries";
import {
  getTodayShiftsWithAttendance,
  type TodayShiftWithAttendance,
} from "@/features/attendance/queries";
import {
  computeAttendanceStatus,
  canClockInNow,
  canClockOutNow,
  attendanceStatusLabel,
  type AttendanceRef,
  type ShiftWindow,
} from "@/lib/attendance-status";
import {
  endOfWeekInTz,
  formatDateLabel,
  formatDurationLabel,
  formatLongDateInTz,
  formatTimeInTz,
  formatWeekRange,
  shiftDurationMinutes,
  startOfWeekInTz,
  todayInTz,
  toIsoInTz,
} from "@/lib/time";
import { AttendanceCard } from "./attendance-card";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/stagger";
import { listWeekShiftsForDisplay } from "@/lib/employee-week";

export const instant = false;

export default async function HomePage() {
  const user = await requireRole("employee");
  const timezone = await getEmployeeTimezone(user.id);
  const now = new Date();

  const today = todayInTz(timezone, now);
  const monday = startOfWeekInTz(now, timezone);
  const sunday = endOfWeekInTz(now, timezone);
  const weekStart = toIsoInTz(monday, timezone);
  const weekEnd = toIsoInTz(sunday, timezone);
  const weekLabel = formatWeekRange(now, timezone);

  const [todayShiftsRaw, weekShifts] = await Promise.all([
    getTodayShiftsWithAttendance(user.id, today),
    listEmployeeShiftsForWeek(user.id, weekStart, weekEnd),
  ]);

  const todayShifts = todayShiftsRaw
    .filter((s) => !s.cancelled_at)
    .map((shift) => buildTodayShift(shift, now));

  const upcomingShifts = listWeekShiftsForDisplay(weekShifts);

  const groups = groupByDate(upcomingShifts, timezone);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Beranda
        </h1>
        <p className="text-sm text-muted-foreground">
          Halo, {user.fullName}. Ini jadwal shift kamu.
        </p>
      </div>

      <section className="space-y-3">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold text-foreground">
            Shift hari ini
          </h2>
          <p className="text-xs text-muted-foreground">
            {formatLongDateInTz(now, timezone)}
          </p>
        </div>
        {todayShifts.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card p-6 text-center">
            <p className="text-sm font-medium text-foreground">
              Kamu tidak ada shift hari ini.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Nikmati hari santai atau cek jadwal minggu ini di bawah.
            </p>
          </div>
        ) : (
          <StaggerContainer className="space-y-3">
            {todayShifts.map((shift) => (
              <StaggerItem key={shift.id}>
                <AttendanceCard
                  shiftId={shift.id}
                  outletName={shift.outlet_name}
                  startsAt={shift.starts_at}
                  endsAt={shift.ends_at}
                  outletTimezone={shift.outlet_timezone}
                  note={shift.note}
                  status={shift.status}
                  statusLabel={shift.statusLabel}
                  isLate={shift.isLate}
                  lateMinutes={shift.lateMinutes}
                  canClockIn={shift.canClockIn}
                  canClockOut={shift.canClockOut}
                  clockInAt={shift.clockInAt}
                  clockOutAt={shift.clockOutAt}
                />
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">
            Jadwal minggu ini
          </h2>
          <span className="text-xs text-muted-foreground">{weekLabel}</span>
        </div>
        {groups.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card p-6 text-center">
            <p className="text-sm font-medium text-foreground">
              Belum ada shift minggu ini.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Manajer belum menambahkan shift untuk kamu.
            </p>
          </div>
        ) : (
          <StaggerContainer className="space-y-4">
            {groups.map((group) => (
              <StaggerItem key={group.date} className="space-y-2">
                <h3 className="text-sm font-medium text-foreground">
                  {group.dateLabel}
                </h3>
                <StaggerContainer className="space-y-2">
                  {group.shifts.map((shift) => (
                    <StaggerItem key={shift.id}>
                      <ShiftCard shift={shift} timezone={timezone} />
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}
      </section>
    </div>
  );
}

type TodayShiftView = {
  id: string;
  starts_at: string;
  ends_at: string;
  outlet_name: string;
  outlet_timezone: string;
  note: string | null;
  status: ReturnType<typeof computeAttendanceStatus>["status"];
  statusLabel: string;
  isLate: boolean;
  lateMinutes: number;
  canClockIn: boolean;
  canClockOut: boolean;
  clockInAt: string | null;
  clockOutAt: string | null;
};

function buildTodayShift(
  shift: TodayShiftWithAttendance,
  now: Date,
): TodayShiftView {
  const window: ShiftWindow = {
    startsAt: new Date(shift.starts_at),
    endsAt: new Date(shift.ends_at),
  };
  const attendance: AttendanceRef | null = shift.attendance
    ? {
        clockInAt: new Date(shift.attendance.clock_in_at),
        clockOutAt: shift.attendance.clock_out_at
          ? new Date(shift.attendance.clock_out_at)
          : null,
        lateMinutes: shift.attendance.late_minutes,
      }
    : null;

  const result = computeAttendanceStatus(window, attendance, now);

  return {
    id: shift.id,
    starts_at: shift.starts_at,
    ends_at: shift.ends_at,
    outlet_name: shift.outlet_name,
    outlet_timezone: shift.outlet_timezone,
    note: shift.note,
    status: result.status,
    statusLabel: attendanceStatusLabel(result.status),
    isLate: result.isLate,
    lateMinutes: result.lateMinutes,
    canClockIn: canClockInNow(window, attendance, now),
    canClockOut: canClockOutNow(window, attendance, now),
    clockInAt: shift.attendance?.clock_in_at ?? null,
    clockOutAt: shift.attendance?.clock_out_at ?? null,
  };
}

type ShiftGroup = {
  date: string;
  dateLabel: string;
  shifts: EmployeeShift[];
};

function groupByDate(
  shifts: EmployeeShift[],
  timezone: string,
): ShiftGroup[] {
  const byDate = new Map<string, EmployeeShift[]>();
  for (const shift of shifts) {
    const list = byDate.get(shift.work_date) ?? [];
    list.push(shift);
    byDate.set(shift.work_date, list);
  }
  return Array.from(byDate.keys())
    .sort()
    .map((date) => ({
      date,
      dateLabel: formatDateLabel(date, timezone),
      shifts: byDate.get(date)!,
    }));
}

function ShiftCard({
  shift,
  timezone,
}: {
  shift: EmployeeShift;
  timezone: string;
}) {
  const duration = shiftDurationMinutes(
    new Date(shift.starts_at),
    new Date(shift.ends_at),
  );
  return (
    <article className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-base font-semibold text-foreground">
            {shift.outlet_name}
          </h3>
          <p className="font-mono text-sm text-foreground">
            {formatTimeInTz(shift.starts_at, timezone)} -{" "}
            {formatTimeInTz(shift.ends_at, timezone)}
          </p>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {formatDurationLabel(duration)}
      </p>
      {shift.note && (
        <p className="mt-1 text-sm text-muted-foreground">{shift.note}</p>
      )}
    </article>
  );
}
