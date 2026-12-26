"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  setEmployeeActiveSchema,
  type CreateEmployeeFormState,
  type UpdateEmployeeFormState,
} from "./schema";

async function requireActiveManager() {
  const user = await getCurrentUser();
  return Boolean(user && user.role === "manager");
}

export async function createEmployee(
  _state: CreateEmployeeFormState | undefined,
  formData: FormData,
): Promise<CreateEmployeeFormState> {
  if (!(await requireActiveManager())) {
    return { message: "Akses ditolak. Halaman ini hanya untuk manajer aktif." };
  }

  const parsed = createEmployeeSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    full_name: formData.get("full_name"),
    outlet_id: formData.get("outlet_id") || undefined,
    employment_type: formData.get("employment_type") || undefined,
    position: formData.get("position") || undefined,
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      errors: {
        email: flat.email,
        password: flat.password,
        full_name: flat.full_name,
        outlet_id: flat.outlet_id,
        employment_type: flat.employment_type,
        position: flat.position,
      },
    };
  }

  const { data: authData, error: authError } =
    await supabaseAdmin.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
    });

  if (authError || !authData.user) {
    return {
      message: describeAuthError(authError),
    };
  }

  const userId = authData.user.id;
  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .insert({
      id: userId,
      full_name: parsed.data.full_name,
      role: "employee",
      outlet_id: parsed.data.outlet_id ?? null,
      employment_type: parsed.data.employment_type ?? null,
      position: parsed.data.position ?? null,
    });

  if (profileError) {
    await supabaseAdmin.auth.admin.deleteUser(userId);
    return {
      message: "Gagal membuat profil karyawan. Akun dibatalkan. Coba lagi.",
    };
  }

  revalidatePath("/employees");
  return { ok: true };
}

export async function updateEmployee(
  _state: UpdateEmployeeFormState | undefined,
  formData: FormData,
): Promise<UpdateEmployeeFormState> {
  if (!(await requireActiveManager())) {
    return { message: "Akses ditolak. Halaman ini hanya untuk manajer aktif." };
  }

  const parsed = updateEmployeeSchema.safeParse({
    id: formData.get("id"),
    full_name: formData.get("full_name"),
    outlet_id: formData.get("outlet_id") || null,
    employment_type: formData.get("employment_type") || null,
    position: formData.get("position") || null,
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      errors: {
        full_name: flat.full_name,
        outlet_id: flat.outlet_id,
        employment_type: flat.employment_type,
        position: flat.position,
      },
    };
  }

  const { error } = await supabaseAdmin
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      outlet_id: parsed.data.outlet_id,
      employment_type: parsed.data.employment_type,
      position: parsed.data.position,
    })
    .eq("id", parsed.data.id);

  if (error) {
    return { message: "Gagal menyimpan perubahan karyawan. Coba lagi." };
  }

  revalidatePath("/employees");
  return { ok: true };
}

export async function setEmployeeActive(
  id: string,
  isActive: boolean,
): Promise<{ ok: boolean; message?: string }> {
  if (!(await requireActiveManager())) {
    return { ok: false, message: "Akses ditolak." };
  }

  const parsed = setEmployeeActiveSchema.safeParse({ id, is_active: isActive });
  if (!parsed.success) {
    return { ok: false, message: "Permintaan tidak valid." };
  }

  const { error } = await supabaseAdmin
    .from("profiles")
    .update({ is_active: parsed.data.is_active })
    .eq("id", parsed.data.id);

  if (error) {
    return {
      ok: false,
      message: isActive
        ? "Gagal mengaktifkan karyawan. Coba lagi."
        : "Gagal menonaktifkan karyawan. Coba lagi.",
    };
  }

  revalidatePath("/employees");
  return { ok: true };
}

function describeAuthError(error: unknown): string {
  const message =
    typeof error === "object" && error && "message" in error
      ? String((error as { message: unknown }).message)
      : "";
  if (message.toLowerCase().includes("already been registered")) {
    return "Email sudah terdaftar. Gunakan email lain.";
  }
  if (message.toLowerCase().includes("password")) {
    return "Kata sandi tidak memenuhi syarat keamanan.";
  }
  return "Gagal membuat akun. Coba lagi.";
}
