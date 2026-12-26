"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import * as z from "zod";
import type { Database, UserRole } from "@/types/database";

export type LoginState = {
  errors?: { email?: string[]; password?: string[] };
  message?: string;
};

const loginSchema = z.object({
  email: z.email("Email tidak valid.").trim(),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

async function loginClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabasePublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY harus diisi.",
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Penyegaran sesi ditangani proxy.ts.
        }
      },
    },
  });
}

export async function login(
  _state: LoginState | undefined,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const supabase = await loginClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { message: "Email atau kata sandi salah." };
  }

  const { data: claimsData } = await supabase.auth.getClaims();
  const sub = claimsData?.claims.sub;

  if (!sub) {
    await supabase.auth.signOut();
    return { message: "Sesi tidak valid, coba lagi." };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", sub)
    .maybeSingle();

  if (profileError || !profile || !profile.is_active) {
    await supabase.auth.signOut();
    return { message: "Akun kamu tidak aktif. Hubungi manajer." };
  }

  const homeByRole: Record<UserRole, string> = {
    manager: "/dashboard",
    employee: "/home",
  };
  redirect(homeByRole[profile.role]);
}

export async function logout(): Promise<void> {
  const supabase = await loginClient();
  await supabase.auth.signOut();
  redirect("/login");
}
