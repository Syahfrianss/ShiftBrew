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

export type DashboardAttendanceItem = {
  shift_id: string;
  work_date: string;
  starts_at: string;
  ends_at: string;
  note: string | null;
  outlet_id: string;
  outlet_name: string;
  outlet_timezone: string;
  employee_id: string;
  employee_name: string;
  attendance: {
    clock_in_at: string;
    clock_out_at: string | null;
    late_minutes: number;
  } | null;
};

type DashboardShiftRow = {
  id: string;
  work_date: string;
  starts_at: string;
  ends_at: string;
  note: string | null;
  cancelled_at: string | null;
  outlet_id: string;
  employee_id: string;
};

const MS_PER_HOUR = 60 * 60 * 1000;

export async function getDashboardAttendance(): Promise<DashboardAttendanceItem[]> {
  const supabase = await createClient();
  const now = new Date();
  const from = new Date(now.getTime() - 48 * MS_PER_HOUR);
  const to = new Date(now.getTime() + 24 * MS_PER_HOUR);

  const { data: shifts, error } = await supabase
    .from("shifts")
    .select(
      "id, work_date, starts_at, ends_at, note, cancelled_at, outlet_id, employee_id",
    )
    .gte("starts_at", from.toISOString())
    .lte("starts_at", to.toISOString())
    .is("cancelled_at", null)
    .order("starts_at", { ascending: true });

  if (error || !shifts) {
    throw new Error("Gagal memuat dashboard. Coba lagi.");
  }
  if (shifts.length === 0) return [];

  return enrichDashboardShifts(shifts as DashboardShiftRow[]);
}

async function enrichDashboardShifts(
  shifts: DashboardShiftRow[],
): Promise<DashboardAttendanceItem[]> {
  const supabase = await createClient();
  const outletIds = Array.from(new Set(shifts.map((s) => s.outlet_id)));
  const employeeIds = Array.from(new Set(shifts.map((s) => s.employee_id)));
  const shiftIds = shifts.map((s) => s.id);
  const [{ data: outlets }, { data: employees }, { data: attendances }] =
    await Promise.all([
      supabase.from("outlets").select("id, name, timezone").in("id", outletIds),
      supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", employeeIds),
      supabase
        .from("attendances")
        .select("shift_id, clock_in_at, clock_out_at, late_minutes")
        .in("shift_id", shiftIds),
    ]);

  const outletMap = new Map<string, OutletRow>();
  for (const o of (outlets ?? []) as OutletRow[]) {
    outletMap.set(o.id, o);
  }
  const employeeMap = new Map<string, string>();
  for (const e of (employees ?? []) as { id: string; full_name: string }[]) {
    employeeMap.set(e.id, e.full_name);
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
      note: shift.note,
      outlet_id: shift.outlet_id,
      outlet_name: outlet?.name ?? "Outlet tidak dikenal",
      outlet_timezone: outlet?.timezone ?? "Asia/Jakarta",
      employee_id: shift.employee_id,
      employee_name: employeeMap.get(shift.employee_id) ?? "Karyawan tidak dikenal",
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

export type ManagerAttendanceItem = {
  shift_id: string;
  work_date: string;
  starts_at: string;
  ends_at: string;
  outlet_id: string;
  outlet_name: string;
  outlet_timezone: string;
  employee_id: string;
  employee_name: string;
  clock_in_at: string | null;
  clock_out_at: string | null;
  late_minutes: number;
  note: string | null;
  is_manual: boolean;
};

type ManagerShiftRow = {
  id: string;
  work_date: string;
  starts_at: string;
  ends_at: string;
  note: string | null;
  cancelled_at: string | null;
  outlet_id: string;
  employee_id: string;
};

type ManagerAttendanceRow = {
  shift_id: string;
  clock_in_at: string;
  clock_out_at: string | null;
  late_minutes: number;
  is_manual: boolean;
};

export type ListAttendanceFilters = {
  startDate: string;
  endDate: string;
  outletId?: string;
  employeeId?: string;
};

export async function listAttendanceForManager(
  filters: ListAttendanceFilters,
): Promise<ManagerAttendanceItem[]> {
  const supabase = await createClient();
  let query = supabase
    .from("shifts")
    .select(
      "id, work_date, starts_at, ends_at, note, cancelled_at, outlet_id, employee_id",
    )
    .gte("work_date", filters.startDate)
    .lte("work_date", filters.endDate)
    .is("cancelled_at", null)
    .order("starts_at", { ascending: true });

  if (filters.outletId) {
    query = query.eq("outlet_id", filters.outletId);
  }
  if (filters.employeeId) {
    query = query.eq("employee_id", filters.employeeId);
  }

  const { data: shifts, error } = await query;

  if (error || !shifts) {
    throw new Error("Gagal memuat daftar absensi. Coba lagi.");
  }
  if (shifts.length === 0) return [];

  return enrichManagerAttendance(shifts as ManagerShiftRow[]);
}

async function enrichManagerAttendance(
  shifts: ManagerShiftRow[],
): Promise<ManagerAttendanceItem[]> {
  const supabase = await createClient();
  const outletIds = Array.from(new Set(shifts.map((s) => s.outlet_id)));
  const employeeIds = Array.from(new Set(shifts.map((s) => s.employee_id)));
  const shiftIds = shifts.map((s) => s.id);
  const [{ data: outlets }, { data: employees }, { data: attendances }] =
    await Promise.all([
      supabase.from("outlets").select("id, name, timezone").in("id", outletIds),
      supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", employeeIds),
      supabase
        .from("attendances")
        .select("shift_id, clock_in_at, clock_out_at, late_minutes, is_manual")
        .in("shift_id", shiftIds),
    ]);

  const outletMap = new Map<string, OutletRow>();
  for (const o of (outlets ?? []) as OutletRow[]) {
    outletMap.set(o.id, o);
  }
  const employeeMap = new Map<string, string>();
  for (const e of (employees ?? []) as { id: string; full_name: string }[]) {
    employeeMap.set(e.id, e.full_name);
  }
  const attendanceMap = new Map<string, ManagerAttendanceRow>();
  for (const a of (attendances ?? []) as ManagerAttendanceRow[]) {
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
      outlet_id: shift.outlet_id,
      outlet_name: outlet?.name ?? "Outlet tidak dikenal",
      outlet_timezone: outlet?.timezone ?? "Asia/Jakarta",
      employee_id: shift.employee_id,
      employee_name: employeeMap.get(shift.employee_id) ?? "Karyawan tidak dikenal",
      clock_in_at: attendance?.clock_in_at ?? null,
      clock_out_at: attendance?.clock_out_at ?? null,
      late_minutes: attendance?.late_minutes ?? 0,
      note: shift.note,
      is_manual: attendance?.is_manual ?? false,
    };
  });
}

export type AttendanceCorrectionEntry = {
  id: string;
  shift_id: string;
  changed_by_name: string;
  reason: string;
  created_at: string;
  old_clock_in_at: string | null;
  old_clock_out_at: string | null;
  old_late_minutes: number | null;
  new_clock_in_at: string;
  new_clock_out_at: string | null;
  new_late_minutes: number;
};

export async function listCorrectionsForShifts(
  shiftIds: string[],
): Promise<AttendanceCorrectionEntry[]> {
  if (shiftIds.length === 0) return [];
  const supabase = await createClient();
  const { data: attendances, error: attError } = await supabase
    .from("attendances")
    .select("id, shift_id")
    .in("shift_id", shiftIds);

  if (attError || !attendances) {
    throw new Error("Gagal memuat riwayat koreksi. Coba lagi.");
  }
  if (attendances.length === 0) return [];

  const attendanceIdToShiftId = new Map<string, string>();
  for (const a of attendances as { id: string; shift_id: string }[]) {
    attendanceIdToShiftId.set(a.id, a.shift_id);
  }
  const attendanceIds = Array.from(attendanceIdToShiftId.keys());

  const { data: corrections, error: corrError } = await supabase
    .from("attendance_corrections")
    .select(
      "id, attendance_id, changed_by, old_data, new_data, reason, created_at",
    )
    .in("attendance_id", attendanceIds)
    .order("created_at", { ascending: false });

  if (corrError || !corrections) {
    throw new Error("Gagal memuat riwayat koreksi. Coba lagi.");
  }
  if (corrections.length === 0) return [];

  const changedByIds = Array.from(
    new Set(corrections.map((c) => (c as { changed_by: string }).changed_by)),
  );
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name")
    .in("id", changedByIds);

  const nameMap = new Map<string, string>();
  for (const p of (profiles ?? []) as { id: string; full_name: string }[]) {
    nameMap.set(p.id, p.full_name);
  }

  return (corrections as Array<{
    id: string;
    attendance_id: string;
    changed_by: string;
    old_data: Record<string, unknown> | null;
    new_data: Record<string, unknown>;
    reason: string;
    created_at: string;
  }>).map((correction) => {
    const shiftId = attendanceIdToShiftId.get(correction.attendance_id) ?? "";
    const oldData = readCorrectionData(correction.old_data);
    const newData = readCorrectionData(correction.new_data);
    return {
      id: correction.id,
      shift_id: shiftId,
      changed_by_name: nameMap.get(correction.changed_by) ?? "Manajer tidak dikenal",
      reason: correction.reason,
      created_at: correction.created_at,
      old_clock_in_at: oldData.clock_in_at,
      old_clock_out_at: oldData.clock_out_at,
      old_late_minutes: oldData.late_minutes,
      new_clock_in_at: newData.clock_in_at ?? "",
      new_clock_out_at: newData.clock_out_at,
      new_late_minutes: newData.late_minutes ?? 0,
    };
  });
}

function readCorrectionData(data: unknown): {
  clock_in_at: string | null;
  clock_out_at: string | null;
  late_minutes: number | null;
} {
  if (!data || typeof data !== "object") {
    return { clock_in_at: null, clock_out_at: null, late_minutes: null };
  }
  const obj = data as Record<string, unknown>;
  return {
    clock_in_at: typeof obj.clock_in_at === "string" ? obj.clock_in_at : null,
    clock_out_at:
      obj.clock_out_at === null
        ? null
        : typeof obj.clock_out_at === "string"
          ? obj.clock_out_at
          : null,
    late_minutes:
      typeof obj.late_minutes === "number" ? obj.late_minutes : null,
  };
}
