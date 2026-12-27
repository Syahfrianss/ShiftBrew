"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { combineDateTime } from "@/lib/time";
import {
  attendanceActionSchema,
  correctionFormSchema,
  type AttendanceSubmitState,
  type CorrectionFormState,
} from "./schema";

export async function submitAttendance(
  input: unknown,
): Promise<AttendanceSubmitState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "employee") {
    return { message: "Akses ditolak. Halaman ini hanya untuk karyawan aktif." };
  }

  const parsed = attendanceActionSchema.safeParse(input);
  if (!parsed.success) {
    return { message: "Data absensi tidak valid. Coba lagi." };
  }

  const { action, latitude, longitude, accuracy } = parsed.data;

  const { data, error } = await supabaseAdmin.rpc("record_attendance", {
    p_employee: user.id,
    p_action: action,
    p_lat: latitude,
    p_lng: longitude,
    p_accuracy: accuracy,
  });

  if (error) {
    return { message: describeAttendanceError(error) };
  }
  if (!data) {
    return { message: "Gagal menyimpan absensi. Coba lagi." };
  }

  revalidatePath("/home");
  revalidatePath("/history");
  return { ok: true };
}

export async function correctAttendance(
  _state: CorrectionFormState | undefined,
  formData: FormData,
): Promise<CorrectionFormState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "manager") {
    return { message: "Akses ditolak. Halaman ini hanya untuk manajer aktif." };
  }

  const parsed = correctionFormSchema.safeParse({
    shift_id: formData.get("shift_id"),
    in_date: formData.get("in_date"),
    in_time: formData.get("in_time"),
    out_date: formData.get("out_date"),
    out_time: formData.get("out_time"),
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      errors: {
        in_date: flat.in_date,
        in_time: flat.in_time,
        out_date: flat.out_date,
        out_time: flat.out_time,
        reason: flat.reason,
      },
    };
  }

  const supabase = await createClient();
  const { data: shift } = await supabase
    .from("shifts")
    .select("id, outlet_id, cancelled_at")
    .eq("id", parsed.data.shift_id)
    .maybeSingle();

  if (!shift || shift.cancelled_at) {
    return { message: "Shift tidak ditemukan atau sudah dibatalkan." };
  }

  const { data: outlet } = await supabase
    .from("outlets")
    .select("timezone")
    .eq("id", shift.outlet_id)
    .maybeSingle();
  const timezone = outlet?.timezone ?? "Asia/Jakarta";

  const clockIn = combineDateTime(
    parsed.data.in_date,
    parsed.data.in_time,
    timezone,
  );
  const clockOut = combineDateTime(
    parsed.data.out_date,
    parsed.data.out_time,
    timezone,
  );

  if (clockOut.getTime() <= clockIn.getTime()) {
    return {
      errors: { out_time: ["Jam pulang harus setelah jam masuk."] },
    };
  }

  const { error } = await supabaseAdmin.rpc("correct_attendance", {
    p_manager: user.id,
    p_shift: parsed.data.shift_id,
    p_in: clockIn.toISOString(),
    p_out: clockOut.toISOString(),
    p_reason: parsed.data.reason,
  });

  if (error) {
    return { message: describeCorrectionError(error) };
  }

  revalidatePath("/attendance");
  revalidatePath("/dashboard");
  return { ok: true };
}

function describeAttendanceError(error: {
  message?: string;
  code?: string;
}): string {
  const message = error.message ?? "";
  if (message.includes("EMPLOYEE_INACTIVE")) {
    return "Akun karyawan tidak aktif. Hubungi manajer.";
  }
  if (message.includes("LOCATION_REQUIRED")) {
    return "Lokasi tidak terdeteksi. Aktifkan GPS lalu coba lagi.";
  }
  if (message.includes("LOW_ACCURACY")) {
    return "Sinyal GPS terlalu lemah. Pindah ke tempat terbuka lalu coba lagi.";
  }
  if (message.includes("NO_ACTIVE_SHIFT")) {
    return "Tidak ada shift yang bisa diabsen masuk. Kamu mungkin sudah absen atau shift belum dibuka.";
  }
  if (message.includes("NO_OPEN_ATTENDANCE")) {
    return "Kamu belum absen masuk atau sudah absen pulang.";
  }
  if (message.includes("OUT_OF_RADIUS")) {
    return "Kamu masih di luar area outlet.";
  }
  if (message.includes("INVALID_ACTION")) {
    return "Jenis absensi tidak valid.";
  }
  return "Gagal menyimpan absensi. Coba lagi.";
}

function describeCorrectionError(error: {
  message?: string;
  code?: string;
}): string {
  const message = error.message ?? "";
  if (message.includes("FORBIDDEN")) {
    return "Akses ditolak. Halaman ini hanya untuk manajer aktif.";
  }
  if (message.includes("SHIFT_NOT_FOUND")) {
    return "Shift tidak ditemukan atau sudah dibatalkan.";
  }
  if (message.includes("REASON_REQUIRED")) {
    return "Alasan wajib diisi.";
  }
  return "Gagal menyimpan koreksi. Coba lagi.";
}

