import "server-only";

import type { Database } from "@/types/database";
import { createClient } from "@/lib/supabase/server";

export type ShiftRow = Database["public"]["Tables"]["shifts"]["Row"];
export type AttendanceRow = Database["public"]["Tables"]["attendances"]["Row"];

export type OutletOption = {
  id: string;
  name: string;
  timezone: string;
};

export type EmployeeOption = {
  id: string;
  full_name: string;
  outlet_name: string | null;
};

export type ShiftWithEmployee = ShiftRow & {
  employee_name: string;
  has_attendance: boolean;
};

export type ShiftForEdit = ShiftRow & {
  outlet_timezone: string;
  employee_name: string;
  has_attendance: boolean;
};

export type EmployeeShift = {
  id: string;
  work_date: string;
  starts_at: string;
  ends_at: string;
  outlet_name: string;
  outlet_timezone: string;
  note: string | null;
  cancelled_at: string | null;
};

export async function listOutletsWithTimezone(): Promise<OutletOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("outlets")
    .select("id, name, timezone")
    .order("name", { ascending: true });

  if (error || !data) {
    throw new Error("Gagal memuat daftar outlet. Coba lagi.");
  }

  return data;
}

export async function listActiveEmployees(): Promise<EmployeeOption[]> {
  const supabase = await createClient();
  const [{ data: profiles, error: profilesError }, { data: outlets }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, outlet_id, is_active")
        .eq("is_active", true)
        .order("full_name", { ascending: true }),
      supabase.from("outlets").select("id, name"),
    ]);

  if (profilesError || !profiles) {
    throw new Error("Gagal memuat daftar karyawan. Coba lagi.");
  }

  const outletMap = new Map<string, string>();
  for (const o of outlets ?? []) {
    outletMap.set(o.id, o.name);
  }

  return profiles.map((p) => ({
    id: p.id,
    full_name: p.full_name,
    outlet_name: p.outlet_id ? (outletMap.get(p.outlet_id) ?? null) : null,
  }));
}

export async function listShiftsForOutletWeek(
  outletId: string,
  weekStart: string,
  weekEnd: string,
): Promise<ShiftWithEmployee[]> {
  const supabase = await createClient();
  const [{ data: shifts, error: shiftsError }, { data: profiles }] =
    await Promise.all([
      supabase
        .from("shifts")
        .select("*")
        .eq("outlet_id", outletId)
        .gte("work_date", weekStart)
        .lte("work_date", weekEnd)
        .order("starts_at", { ascending: true }),
      supabase.from("profiles").select("id, full_name"),
    ]);

  if (shiftsError || !shifts) {
    throw new Error("Gagal memuat jadwal shift. Coba lagi.");
  }

  if (shifts.length === 0) {
    return [];
  }

  const nameMap = new Map<string, string>();
  for (const p of profiles ?? []) {
    nameMap.set(p.id, p.full_name);
  }

  const shiftIds = shifts.map((s) => s.id);
  const { data: attendances } = await supabase
    .from("attendances")
    .select("shift_id")
    .in("shift_id", shiftIds);

  const attendanceSet = new Set<string>();
  for (const a of attendances ?? []) {
    attendanceSet.add(a.shift_id);
  }

  return shifts.map((shift) => ({
    ...shift,
    employee_name: nameMap.get(shift.employee_id) ?? "Karyawan tidak dikenal",
    has_attendance: attendanceSet.has(shift.id),
  }));
}

export async function getShiftForEdit(
  shiftId: string,
): Promise<ShiftForEdit | null> {
  const supabase = await createClient();
  const { data: shift, error } = await supabase
    .from("shifts")
    .select("*")
    .eq("id", shiftId)
    .maybeSingle();

  if (error || !shift) {
    return null;
  }

  const [{ data: outlet }, { data: profile }, { data: attendance }] =
    await Promise.all([
      supabase
        .from("outlets")
        .select("timezone")
        .eq("id", shift.outlet_id)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("full_name")
        .eq("id", shift.employee_id)
        .maybeSingle(),
      supabase
        .from("attendances")
        .select("shift_id")
        .eq("shift_id", shift.id)
        .maybeSingle(),
    ]);

  return {
    ...shift,
    outlet_timezone: outlet?.timezone ?? "Asia/Jakarta",
    employee_name: profile?.full_name ?? "Karyawan tidak dikenal",
    has_attendance: Boolean(attendance),
  };
}

export async function listEmployeeShiftsForWeek(
  employeeId: string,
  weekStart: string,
  weekEnd: string,
): Promise<EmployeeShift[]> {
  const supabase = await createClient();
  const { data: shifts, error } = await supabase
    .from("shifts")
    .select(
      "id, work_date, starts_at, ends_at, note, cancelled_at, outlet_id",
    )
    .eq("employee_id", employeeId)
    .gte("work_date", weekStart)
    .lte("work_date", weekEnd)
    .order("starts_at", { ascending: true });

  if (error || !shifts) {
    throw new Error("Gagal memuat jadwal kamu. Coba lagi.");
  }

  if (shifts.length === 0) {
    return [];
  }

  const outletIds = Array.from(new Set(shifts.map((s) => s.outlet_id)));
  const { data: outlets } = await supabase
    .from("outlets")
    .select("id, name, timezone")
    .in("id", outletIds);

  const outletMap = new Map<string, { name: string; timezone: string }>();
  for (const o of outlets ?? []) {
    outletMap.set(o.id, { name: o.name, timezone: o.timezone });
  }

  return shifts.map((shift) => {
    const outlet = outletMap.get(shift.outlet_id);
    return {
      id: shift.id,
      work_date: shift.work_date,
      starts_at: shift.starts_at,
      ends_at: shift.ends_at,
      outlet_name: outlet?.name ?? "Outlet tidak dikenal",
      outlet_timezone: outlet?.timezone ?? "Asia/Jakarta",
      note: shift.note,
      cancelled_at: shift.cancelled_at,
    };
  });
}

export async function getEmployeeTimezone(
  employeeId: string,
): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("outlet_id")
    .eq("id", employeeId)
    .maybeSingle();

  if (!data?.outlet_id) {
    return "Asia/Jakarta";
  }

  const { data: outlet } = await supabase
    .from("outlets")
    .select("timezone")
    .eq("id", data.outlet_id)
    .maybeSingle();

  return outlet?.timezone ?? "Asia/Jakarta";
}
