import "server-only";

import { cache } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import type { Database, UserRole } from "@/types/database";

export type AuthUser = {
  id: string;
  fullName: string;
  role: UserRole;
};

async function createAuthClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY harus diisi. Salin dari .env.example ke .env.local lalu isi dengan nilai project Supabase kamu.",
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {
        // Penyegaran sesi ditangani proxy.ts.
      },
    },
  });
}

async function readProfile(sub: string): Promise<AuthUser | null> {
  const supabase = await createAuthClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, is_active")
    .eq("id", sub)
    .maybeSingle();

  if (error || !data || !data.is_active) {
    return null;
  }

  return { id: data.id, fullName: data.full_name, role: data.role };
}

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  // Hentikan prerender: getClaims() memverifikasi JWT yang memakai Date.now()
  // di library Supabase, yang dilarang saat prerendering Cache Components.
  await connection();

  const supabase = await createAuthClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims.sub) {
    return null;
  }

  return readProfile(data.claims.sub);
});

export async function signOutFromServer(): Promise<void> {
  const supabase = await createAuthClient();
  await supabase.auth.signOut();
}

export async function requireRole(role: UserRole): Promise<AuthUser> {
  const user = await getCurrentUser();

  if (!user) {
    await signOutFromServer();
    redirect("/login?error=akun-tidak-aktif");
  }

  if (user.role !== role) {
    redirect(role === "manager" ? "/home" : "/dashboard");
  }

  return user;
}
