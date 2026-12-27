import "server-only";

import { createClient } from "@/lib/supabase/server";

export type TodayShiftWithAttendance = {
  id: string;
  starts_at: string;
  ends_at: string;
  outlet_name: string;
  outlet_timezone: string;
  note: string | null;
  cancelled_at: string | null;
  attendance: {
    clock_in_at: string;
    clock_out_at: string | null;
    late_minutes: number;
  } | null;
};

export type AttendanceHistoryEntry = {
  shift_id: string;
  work_date: string;
  starts_at: string;
  ends_at: string;
  outlet_name: string;
  outlet_timezone: string;
  cancelled_at: string | null;
  clock_in_at: string | null;
  clock_out_at: string | null;
  late_minutes: number;
};

type ShiftRow = {
  id: string;
  starts_at: string;
  ends_at: string;
  note: string | null;
  cancelled_at: string | null;
  outlet_id: string;
  work_date: string;
};

type AttendanceRow = {
  shift_id: string;
  clock_in_at: string;
  clock_out_at: string | null;
  late_minutes: number;
};

type OutletRow = { id: string; name: string; timezone: string };

export async function getTodayShiftsWithAttendance(
  employeeId: string,
  today: string,
): Promise<TodayShiftWithAttendance[]> {
  const supabase = await createClient();
  const { data: shifts, error } = await supabase
    .from("shifts")
    .select(
      "id, starts_at, ends_at, note, cancelled_at, outlet_id, work_date",
    )
    .eq("employee_id", employeeId)
    .eq("work_date", today)
    .order("starts_at", { ascending: true });

  if (error || !shifts) {
    throw new Error("Gagal memuat jadwal kamu. Coba lagi.");
  }
  if (shifts.length === 0) return [];

  return enrichShiftsWithAttendance(shifts as ShiftRow[]);
}

export async function listAttendanceHistory(
  employeeId: string,
  monthStart: string,
  monthEnd: string,
): Promise<AttendanceHistoryEntry[]> {
  const supabase = await createClient();
  const { data: shifts, error } = await supabase
    .from("shifts")
    .select(
      "id, work_date, starts_at, ends_at, cancelled_at, outlet_id",
    )
    .eq("employee_id", employeeId)
    .gte("work_date", monthStart)
    .lte("work_date", monthEnd)
    .order("starts_at", { ascending: true });

  if (error || !shifts) {
    throw new Error("Gagal memuat riwayat kamu. Coba lagi.");
  }
  if (shifts.length === 0) return [];

  const outletIds = Array.from(new Set(shifts.map((s) => s.outlet_id)));
  const shiftIds = shifts.map((s) => s.id);
  const [{ data: outlets }, { data: attendances }] = await Promise.all([
    supabase.from("outlets").select("id, name, timezone").in("id", outletIds),
    supabase
      .from("attendances")
      .select("shift_id, clock_in_at, clock_out_at, late_minutes")
      .in("shift_id", shiftIds),
  ]);

  const outletMap = new Map<string, OutletRow>();
  for (const o of (outlets ?? []) as OutletRow[]) {
    outletMap.set(o.id, o);
  }
  const attendanceMap = new Map<string, AttendanceRow>();
  for (const a of (attendances ?? []) as AttendanceRow[]) {
    attendanceMap.set(a.shift_id, a);
  }

  return shifts.map((shift) => {
    const outlet = outletMap.get(shift.outlet_id);
    const attendance = attendanceMap.get(shift.id);
    return {
      shift_id: shift.id,
      work_date: shift.work_date,
      starts_at: shift.starts_at,
      ends_at: shift.ends_at,
      outlet_name: outlet?.name ?? "Outlet tidak dikenal",
      outlet_timezone: outlet?.timezone ?? "Asia/Jakarta",
      cancelled_at: shift.cancelled_at,
      clock_in_at: attendance?.clock_in_at ?? null,
      clock_out_at: attendance?.clock_out_at ?? null,
      late_minutes: attendance?.late_minutes ?? 0,
    };
  });
}

async function enrichShiftsWithAttendance(
  shifts: ShiftRow[],
): Promise<TodayShiftWithAttendance[]> {
  const supabase = await createClient();
  const outletIds = Array.from(new Set(shifts.map((s) => s.outlet_id)));
  const shiftIds = shifts.map((s) => s.id);
  const [{ data: outlets }, { data: attendances }] = await Promise.all([
    supabase.from("outlets").select("id, name, timezone").in("id", outletIds),
    supabase
      .from("attendances")
      .select("shift_id, clock_in_at, clock_out_at, late_minutes")
      .in("shift_id", shiftIds),
  ]);

  const outletMap = new Map<string, OutletRow>();
  for (const o of (outlets ?? []) as OutletRow[]) {
    outletMap.set(o.id, o);
  }
  const attendanceMap = new Map<string, AttendanceRow>();
  for (const a of (attendances ?? []) as AttendanceRow[]) {
    attendanceMap.set(a.shift_id, a);
  }

  return shifts.map((shift) => {
    const outlet = outletMap.get(shift.outlet_id);
    const attendance = attendanceMap.get(shift.id);
    return {
      id: shift.id,
      starts_at: shift.starts_at,
      ends_at: shift.ends_at,
      outlet_name: outlet?.name ?? "Outlet tidak dikenal",
      outlet_timezone: outlet?.timezone ?? "Asia/Jakarta",
      note: shift.note,
      cancelled_at: shift.cancelled_at,
      attendance: attendance
        ? {
            clock_in_at: attendance.clock_in_at,
            clock_out_at: attendance.clock_out_at,
            late_minutes: attendance.late_minutes,
          }
        : null,
    };
  });
}
