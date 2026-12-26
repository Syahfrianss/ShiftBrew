"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login, type LoginState } from "@/app/actions/auth";

const pendingMessage = "Sedang masuk...";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState | undefined, FormData>(
    login,
    undefined,
  );

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-cream px-6 py-12">
      <div className="w-full max-w-sm">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-espresso">
            ShiftBrew
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Masuk untuk mengelola shift dan absensi.
          </p>
        </header>

        <form action={action} className="space-y-5" noValidate>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              aria-invalid={Boolean(state?.errors?.email)}
              aria-describedby={state?.errors?.email ? "email-error" : undefined}
              disabled={pending}
            />
            {state?.errors?.email && (
              <p id="email-error" role="alert" className="text-sm text-destructive">
                {state.errors.email[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Kata sandi</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={Boolean(state?.errors?.password)}
              aria-describedby={state?.errors?.password ? "password-error" : undefined}
              disabled={pending}
            />
            {state?.errors?.password && (
              <p id="password-error" role="alert" className="text-sm text-destructive">
                {state.errors.password[0]}
              </p>
            )}
          </div>

          {state?.message && (
            <p role="alert" className="text-sm text-destructive">
              {state.message}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? pendingMessage : "Masuk"}
          </Button>
        </form>
      </div>
    </main>
  );
}
