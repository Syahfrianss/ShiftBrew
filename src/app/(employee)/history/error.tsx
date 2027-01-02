"use client";

import { Button } from "@/components/ui/button";

export default function HistoryError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Riwayat Absensi
        </h1>
      </div>
      <div
        role="alert"
        className="space-y-4 rounded-lg border border-destructive/30 bg-destructive/5 p-6"
      >
        <p className="text-sm font-medium text-destructive">
          Gagal memuat riwayat kamu.
        </p>
        <p className="text-sm text-muted-foreground">
          Terjadi kesalahan saat memuat data. Silakan coba lagi.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={reset}>
          Coba lagi
        </Button>
      </div>
    </div>
  );
}
