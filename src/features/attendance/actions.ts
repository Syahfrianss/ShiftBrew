"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  attendanceActionSchema,
  type AttendanceSubmitState,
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
