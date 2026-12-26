import "server-only";

import type { Database } from "@/types/database";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export type EmployeeRow = ProfileRow;

export type EmployeeWithMeta = ProfileRow & {
  email: string | null;
  outlet_name: string | null;
};

export async function listOutletsForSelect(): Promise<
  { id: string; name: string }[]
> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("outlets")
    .select("id, name")
    .order("name", { ascending: true });

  if (error) {
    throw new Error("Gagal memuat daftar outlet. Coba lagi.");
  }

  return data;
}

export async function listEmployeesWithMeta(): Promise<EmployeeWithMeta[]> {
  const supabase = await createClient();

  const [{ data: profiles, error: profilesError }, { data: outlets }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: true }),
      supabase.from("outlets").select("id, name"),
    ]);

  if (profilesError || !profiles) {
    throw new Error("Gagal memuat daftar karyawan. Coba lagi.");
  }

  const outletMap = new Map<string, string>();
  for (const o of outlets ?? []) {
    outletMap.set(o.id, o.name);
  }

  const authUsers = await fetchAllAuthUsers();
  const emailMap = new Map<string, string>();
  for (const u of authUsers) {
    if (u.email) emailMap.set(u.id, u.email);
  }

  return profiles.map((profile) => ({
    ...profile,
    email: emailMap.get(profile.id) ?? null,
    outlet_name: profile.outlet_id ? (outletMap.get(profile.outlet_id) ?? null) : null,
  }));
}

type AuthUser = { id: string; email?: string };

async function fetchAllAuthUsers(): Promise<AuthUser[]> {
  const users: AuthUser[] = [];
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error || !data) {
      throw new Error("Gagal memuat data akun. Coba lagi.");
    }

    for (const u of data.users) {
      users.push({ id: u.id, email: u.email });
    }

    if (data.nextPage === null || data.users.length === 0) {
      break;
    }
    page = data.nextPage;
  }

  return users;
}
