"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { outletFormSchema, type OutletFormState } from "./schema";

export async function saveOutlet(
  _state: OutletFormState | undefined,
  formData: FormData,
): Promise<OutletFormState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "manager") {
    return { message: "Akses ditolak. Halaman ini hanya untuk manajer aktif." };
  }

  const parsed = outletFormSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    address: formData.get("address") || undefined,
    latitude: formData.get("latitude"),
    longitude: formData.get("longitude"),
    radius_m: formData.get("radius_m"),
    timezone: formData.get("timezone"),
    late_tolerance_min: formData.get("late_tolerance_min"),
    accuracy_threshold_m: formData.get("accuracy_threshold_m"),
  });

  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return {
      errors: {
        name: flat.name,
        address: flat.address,
        latitude: flat.latitude,
        longitude: flat.longitude,
        radius_m: flat.radius_m,
        timezone: flat.timezone,
        late_tolerance_min: flat.late_tolerance_min,
        accuracy_threshold_m: flat.accuracy_threshold_m,
      },
    };
  }

  const supabase = await createClient();
  const payload = {
    name: parsed.data.name,
    address: parsed.data.address ?? null,
    latitude: parsed.data.latitude,
    longitude: parsed.data.longitude,
    radius_m: parsed.data.radius_m,
    timezone: parsed.data.timezone,
    late_tolerance_min: parsed.data.late_tolerance_min,
    accuracy_threshold_m: parsed.data.accuracy_threshold_m,
  };

  if (parsed.data.id) {
    const { error } = await supabase
      .from("outlets")
      .update(payload)
      .eq("id", parsed.data.id);
    if (error) {
      return { message: "Gagal menyimpan perubahan outlet. Coba lagi." };
    }
  } else {
    const { error } = await supabase.from("outlets").insert(payload);
    if (error) {
      return { message: "Gagal menambah outlet. Coba lagi." };
    }
  }

  revalidatePath("/outlets");
  revalidatePath("/employees");
  return { ok: true };
}
