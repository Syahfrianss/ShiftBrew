import "server-only";

import type { Database } from "@/types/database";
import { createClient } from "@/lib/supabase/server";

export type OutletRow = Database["public"]["Tables"]["outlets"]["Row"];

export async function listOutlets(): Promise<OutletRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("outlets")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error("Gagal memuat daftar outlet. Coba lagi.");
  }

  return data;
}
