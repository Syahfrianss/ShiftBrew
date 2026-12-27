"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  buildShiftInstants,
  isShiftTooLong,
} from "@/lib/time";
import {
  shiftFormSchema,
  cancelShiftSchema,
  type ShiftFormState,
  type CancelShiftState,
} from "./schema";
import { getShiftForEdit } from "./queries";

async function requireActiveManager(): Promise<boolean> {
  const user = await getCurrentUser();
  return Boolean(user && user.role === "manager");
}

async function getOutletTimezone(
  outletId: string,
): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("outlets")
    .select("timezone")
    .eq("id", outletId)
    .maybeSingle();
  return data?.timezone ?? "Asia/Jakarta";
}

export async function saveShift(
  _state: ShiftFormState | undefined,
  formData: FormData,
): Promise<ShiftFormState> {
  if (!(await requireActiveManager())) {
    return { message: "Akses ditolak. Halaman ini hanya untuk manajer aktif." };
  }

  const parsed = shiftFormSchema.safeParse({
    id: formData.get("id") || undefined,
    employee_id: formData.get("employee_id"),
    outlet_id: formData.get("outlet_id"),
    date: formData.get("date"),
    start_time: formData.get("start_time"),
    end_time: formData.get("end_time"),
    note: formData.get("note") || undefined,
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      errors: {
        employee_id: flat.employee_id,
        outlet_id: flat.outlet_id,
        date: flat.date,
        start_time: flat.start_time,
        end_time: flat.end_time,
        note: flat.note,
      },
    };
  }

  const timezone = await getOutletTimezone(parsed.data.outlet_id);
  const instants = buildShiftInstants(
    parsed.data.date,
    parsed.data.start_time,
    parsed.data.end_time,
    timezone,
  );

  if ("error" in instants) {
    return {
      errors: {
        end_time: ["Jam selesai tidak boleh sama dengan jam mulai."],
      },
    };
  }

  if (isShiftTooLong(instants.startsAt, instants.endsAt)) {
    return {
      message: "Durasi shift tidak boleh lebih dari 16 jam.",
    };
  }

  const supabase = await createClient();
  const manager = await getCurrentUser();

  if (parsed.data.id) {
    const existing = await getShiftForEdit(parsed.data.id);
    if (!existing) {
      return { message: "Shift tidak ditemukan." };
    }
    if (existing.has_attendance) {
      return {
        message:
          "Shift ini sudah punya absensi, tidak bisa diubah jamnya.",
      };
    }

    const { error } = await supabase
      .from("shifts")
      .update({
        employee_id: parsed.data.employee_id,
        outlet_id: parsed.data.outlet_id,
        starts_at: instants.startsAt.toISOString(),
        ends_at: instants.endsAt.toISOString(),
        note: parsed.data.note ?? null,
      })
      .eq("id", parsed.data.id);

    if (error) {
      return { message: describeShiftError(error) };
    }
  } else {
    const { error } = await supabase.from("shifts").insert({
      employee_id: parsed.data.employee_id,
      outlet_id: parsed.data.outlet_id,
      starts_at: instants.startsAt.toISOString(),
      ends_at: instants.endsAt.toISOString(),
      note: parsed.data.note ?? null,
      created_by: manager?.id ?? null,
    });

    if (error) {
      return { message: describeShiftError(error) };
    }
  }

  revalidatePath("/schedule");
  revalidatePath("/home");
  return { ok: true };
}

export async function cancelShift(
  id: string,
): Promise<CancelShiftState> {
  if (!(await requireActiveManager())) {
    return { message: "Akses ditolak. Halaman ini hanya untuk manajer aktif." };
  }

  const parsed = cancelShiftSchema.safeParse({ id });
  if (!parsed.success) {
    return { message: "Permintaan tidak valid." };
  }

  const existing = await getShiftForEdit(parsed.data.id);
  if (!existing) {
    return { message: "Shift tidak ditemukan." };
  }
  if (existing.has_attendance) {
    return {
      message: "Shift ini sudah punya absensi, tidak bisa dibatalkan.",
    };
  }
  if (existing.cancelled_at) {
    return { message: "Shift ini sudah dibatalkan." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("shifts")
    .update({ cancelled_at: new Date().toISOString() })
    .eq("id", parsed.data.id);

  if (error) {
    return { message: "Gagal membatalkan shift. Coba lagi." };
  }

  revalidatePath("/schedule");
  revalidatePath("/home");
  return { ok: true };
}

function describeShiftError(error: {
  code?: string;
  message?: string;
}): string {
  const code = error.code ?? "";
  if (code === "23P01") {
    return "Shift bentrok dengan jadwal karyawan yang sudah ada.";
  }
  if (code === "23514") {
    return "Data shift tidak valid. Periksa jam mulai, jam selesai, dan durasi.";
  }
  return "Gagal menyimpan shift. Coba lagi.";
}
