import "server-only";

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  listAttendanceForManager,
  type ManagerAttendanceItem,
} from "@/features/attendance/queries";
import { buildAttendanceCsv } from "@/lib/csv";
import {
  attendanceStatusLabel,
  computeAttendanceStatus,
  type AttendanceRef,
  type ShiftWindow,
} from "@/lib/attendance-status";
import {
  endOfMonthInTz,
  formatDateTimeInTz,
  formatDurationLabel,
  shiftDurationMinutes,
  startOfMonthInTz,
  toIsoInTz,
} from "@/lib/time";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FALLBACK_TZ = "Asia/Jakarta";

function resolveDate(value: string | null, fallback: string): string {
  if (!value || !DATE_REGEX.test(value)) return fallback;
  return value;
}

function resolveUuid(value: string | null): string | undefined {
  if (!value) return undefined;
  return UUID_REGEX.test(value) ? value : undefined;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "manager") {
    return new NextResponse("Akses ditolak.", { status: 403 });
  }

  const url = new URL(request.url);
  const now = new Date();
  const fallbackStart = toIsoInTz(startOfMonthInTz(now, FALLBACK_TZ), FALLBACK_TZ);
  const fallbackEnd = toIsoInTz(endOfMonthInTz(now, FALLBACK_TZ), FALLBACK_TZ);

  const startDate = resolveDate(url.searchParams.get("start"), fallbackStart);
  const endDate = resolveDate(url.searchParams.get("end"), fallbackEnd);
  const outletId = resolveUuid(url.searchParams.get("outlet"));
  const employeeId = resolveUuid(url.searchParams.get("employee"));

  let items: ManagerAttendanceItem[];
  try {
    items = await listAttendanceForManager({
      startDate,
      endDate,
      outletId,
      employeeId,
    });
  } catch {
    return new NextResponse("Gagal memuat data absensi.", { status: 500 });
  }

  const headers = [
    "Tanggal",
    "Outlet",
    "Karyawan",
    "Jam mulai shift",
    "Jam selesai shift",
    "Jam masuk",
    "Jam pulang",
    "Status",
    "Telat (menit)",
    "Durasi kerja",
    "Catatan",
  ];

  const rows = items.map((item) => buildCsvRow(item, now));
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

  const totalRow = [
    "Total jam kerja periode ini",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    formatDurationLabel(totalMinutes),
    "",
  ];

  const csv = buildAttendanceCsv({ headers, rows, totalRow });
  const filename = `absensi-${startDate}-${endDate}.csv`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

function buildCsvRow(item: ManagerAttendanceItem, now: Date): string[] {
  const tz = item.outlet_timezone;
  const window: ShiftWindow = {
    startsAt: new Date(item.starts_at),
    endsAt: new Date(item.ends_at),
  };
  const attendance: AttendanceRef | null = item.clock_in_at
    ? {
        clockInAt: new Date(item.clock_in_at),
        clockOutAt: item.clock_out_at ? new Date(item.clock_out_at) : null,
        lateMinutes: item.late_minutes,
      }
    : null;
  const result = computeAttendanceStatus(window, attendance, now);
  const workMinutes =
    item.clock_in_at && item.clock_out_at
      ? shiftDurationMinutes(
          new Date(item.clock_in_at),
          new Date(item.clock_out_at),
        )
      : null;

  return [
    item.work_date,
    item.outlet_name,
    item.employee_name,
    formatDateTimeInTz(item.starts_at, tz),
    formatDateTimeInTz(item.ends_at, tz),
    item.clock_in_at ? formatDateTimeInTz(item.clock_in_at, tz) : "",
    item.clock_out_at ? formatDateTimeInTz(item.clock_out_at, tz) : "",
    attendanceStatusLabel(result.status),
    String(item.late_minutes),
    workMinutes !== null ? formatDurationLabel(workMinutes) : "",
    item.note ?? "",
  ];
}
