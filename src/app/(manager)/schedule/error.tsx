"use client";

import { Button } from "@/components/ui/button";

export default function ScheduleError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Jadwal Shift
        </h1>
      </div>
      <div
        role="alert"
        className="space-y-4 rounded-lg border border-destructive/30 bg-destructive/5 p-6"
      >
        <p className="text-sm font-medium text-destructive">
          Gagal memuat jadwal shift.
        </p>
        <p className="text-sm text-muted-foreground">
          Periksa koneksi internet kamu lalu coba lagi.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={reset}>
          Coba lagi
        </Button>
      </div>
    </div>
  );
}
