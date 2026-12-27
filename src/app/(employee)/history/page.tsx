import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getEmployeeTimezone } from "@/features/shifts/queries";
import { listAttendanceHistory } from "@/features/attendance/queries";
import {
  computeAttendanceStatus,
  attendanceStatusLabel,
  type AttendanceRef,
  type ShiftWindow,
} from "@/lib/attendance-status";
import {
  addMonthsToMonthKey,
  formatDateLabel,
  formatDurationLabel,
  formatMonthLabel,
  formatTimeInTz,
  isValidMonthKey,
  monthRangeIso,
  shiftDurationMinutes,
  toMonthKey,
} from "@/lib/time";
import { Badge } from "@/components/ui/badge";
import { Counter } from "@/components/motion/counter";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/stagger";

export const instant = false;

type SearchParams = { month?: string };

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireRole("employee");
  const timezone = await getEmployeeTimezone(user.id);
  const now = new Date();

  const params = await searchParams;
  const monthKey =
    params.month && isValidMonthKey(params.month)
      ? params.month
      : toMonthKey(now, timezone);

  const { start, end } = monthRangeIso(monthKey, timezone);
  const entries = await listAttendanceHistory(user.id, start, end);

  const rows = entries.map((entry) => buildHistoryRow(entry, now));
  const totalMinutes = rows
    .filter((r) => r.workMinutes !== null)
    .reduce((sum, r) => sum + (r.workMinutes ?? 0), 0);

  const prevMonth = addMonthsToMonthKey(monthKey, -1);
  const nextMonth = addMonthsToMonthKey(monthKey, 1);
  const monthLabel = formatMonthLabel(`${monthKey}-01`, timezone);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Riwayat Absensi
        </h1>
        <p className="text-sm text-muted-foreground">
          Rekap kehadiran dan jam kerja kamu per bulan.
        </p>
      </div>

      <nav
        className="flex items-center justify-between gap-2"
        aria-label="Navigasi bulan"
      >
        <Link
          href={`/history?month=${prevMonth}`}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-foreground hover:bg-muted"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          Bulan sebelumnya
        </Link>
        <span className="text-sm font-medium text-foreground">{monthLabel}</span>
        <Link
          href={`/history?month=${nextMonth}`}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-foreground hover:bg-muted"
        >
          Bulan berikutnya
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </nav>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Clock aria-hidden="true" className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-medium text-foreground">
            Total jam kerja bulan ini
          </h2>
        </div>
        <p className="mt-1 font-heading text-2xl font-bold text-espresso sm:text-3xl">
          <Counter
            value={totalMinutes}
            format={(n) => formatDurationLabel(Math.round(n))}
          />
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">Daftar shift</h2>
        {rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card p-6 text-center">
            <p className="text-sm font-medium text-foreground">
              Belum ada shift bulan ini.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Manajer belum menambahkan jadwal untuk bulan ini.
            </p>
          </div>
        ) : (
          <StaggerContainer className="space-y-2">
            {rows.map((row) => (
              <StaggerItem key={row.shift_id}>
                <HistoryRow row={row} timezone={timezone} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}
      </section>
    </div>
  );
}

type HistoryRowView = {
  shift_id: string;
  dateLabel: string;
  starts_at: string;
  ends_at: string;
  outlet_name: string;
  cancelled: boolean;
  status: ReturnType<typeof computeAttendanceStatus>["status"];
  statusLabel: string;
  isLate: boolean;
  lateMinutes: number;
  clockInAt: string | null;
  clockOutAt: string | null;
  workMinutes: number | null;
};

function buildHistoryRow(
  entry: Awaited<ReturnType<typeof listAttendanceHistory>>[number],
  now: Date,
): HistoryRowView {
  if (entry.cancelled_at) {
    return {
      shift_id: entry.shift_id,
      dateLabel: formatDateLabel(entry.work_date, entry.outlet_timezone),
      starts_at: entry.starts_at,
      ends_at: entry.ends_at,
      outlet_name: entry.outlet_name,
      cancelled: true,
      status: "absent",
      statusLabel: "Dibatalkan",
      isLate: false,
      lateMinutes: 0,
      clockInAt: entry.clock_in_at,
      clockOutAt: entry.clock_out_at,
      workMinutes: null,
    };
  }

  const window: ShiftWindow = {
    startsAt: new Date(entry.starts_at),
    endsAt: new Date(entry.ends_at),
  };
  const attendance: AttendanceRef | null = entry.clock_in_at
    ? {
        clockInAt: new Date(entry.clock_in_at),
        clockOutAt: entry.clock_out_at ? new Date(entry.clock_out_at) : null,
        lateMinutes: entry.late_minutes,
      }
    : null;

  const result = computeAttendanceStatus(window, attendance, now);
  const workMinutes =
    entry.clock_in_at && entry.clock_out_at
      ? shiftDurationMinutes(
          new Date(entry.clock_in_at),
          new Date(entry.clock_out_at),
        )
      : null;

  return {
    shift_id: entry.shift_id,
    dateLabel: formatDateLabel(entry.work_date, entry.outlet_timezone),
    starts_at: entry.starts_at,
    ends_at: entry.ends_at,
    outlet_name: entry.outlet_name,
    cancelled: false,
    status: result.status,
    statusLabel: attendanceStatusLabel(result.status),
    isLate: result.isLate,
    lateMinutes: result.lateMinutes,
    clockInAt: entry.clock_in_at,
    clockOutAt: entry.clock_out_at,
    workMinutes,
  };
}

function HistoryRow({
  row,
  timezone,
}: {
  row: HistoryRowView;
  timezone: string;
}) {
  return (
    <article className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-xs text-muted-foreground">{row.dateLabel}</p>
          <h3 className="text-base font-semibold text-foreground">
            {row.outlet_name}
          </h3>
          <p className="font-mono text-sm text-foreground">
            {formatTimeInTz(row.starts_at, timezone)} -{" "}
            {formatTimeInTz(row.ends_at, timezone)}
          </p>
        </div>
        {row.cancelled ? (
          <Badge variant="neutral">{row.statusLabel}</Badge>
        ) : row.status === "done" || row.status === "working" ? (
          <Badge variant="success">{row.statusLabel}</Badge>
        ) : row.status === "absent" || row.status === "forgot_clockout" ? (
          <Badge variant="warning">{row.statusLabel}</Badge>
        ) : (
          <Badge variant="neutral">{row.statusLabel}</Badge>
        )}
      </div>

      {!row.cancelled && (row.clockInAt || row.clockOutAt) && (
        <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {row.clockInAt && (
            <div className="flex items-center gap-1">
              <dt className="text-muted-foreground">Masuk</dt>
              <dd className="font-mono text-foreground">
                {formatTimeInTz(row.clockInAt, timezone)}
              </dd>
              {row.isLate && (
                <Badge variant="late" className="ml-1">
                  Telat {row.lateMinutes} mnt
                </Badge>
              )}
            </div>
          )}
          {row.clockOutAt && (
            <div className="flex items-center gap-1">
              <dt className="text-muted-foreground">Pulang</dt>
              <dd className="font-mono text-foreground">
                {formatTimeInTz(row.clockOutAt, timezone)}
              </dd>
            </div>
          )}
          {row.workMinutes !== null && (
            <div className="flex items-center gap-1">
              <dt className="text-muted-foreground">Durasi</dt>
              <dd className="text-foreground">
                {formatDurationLabel(row.workMinutes)}
              </dd>
            </div>
          )}
        </dl>
      )}
    </article>
  );
}
