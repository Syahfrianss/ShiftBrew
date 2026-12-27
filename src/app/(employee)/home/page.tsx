import { requireRole } from "@/lib/auth";
import {
  listEmployeeShiftsForWeek,
  getEmployeeTimezone,
  type EmployeeShift,
} from "@/features/shifts/queries";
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

  const shifts = await listEmployeeShiftsForWeek(user.id, weekStart, weekEnd);
  const activeShifts = shifts.filter((s) => !s.cancelled_at);
  const todayShifts = activeShifts.filter((s) => s.work_date === today);
  const upcomingShifts = activeShifts.filter((s) => s.work_date !== today);

  const groups = groupByDate(upcomingShifts, timezone);

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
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
          <ul className="space-y-2">
            {todayShifts.map((shift) => (
              <li key={shift.id}>
                <ShiftCard shift={shift} timezone={timezone} />
              </li>
            ))}
          </ul>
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
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.date} className="space-y-2">
                <h3 className="text-sm font-medium text-foreground">
                  {group.dateLabel}
                </h3>
                <ul className="space-y-2">
                  {group.shifts.map((shift) => (
                    <li key={shift.id}>
                      <ShiftCard shift={shift} timezone={timezone} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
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
