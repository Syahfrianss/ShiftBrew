"use client";

import { useRef, useState } from "react";
import { Check, LogIn, LogOut, MapPin } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { formatTimeInTz } from "@/lib/time";
import {
  getCurrentPosition,
  describeGeoError,
  type GeoError,
} from "@/lib/geolocation";
import { submitAttendance } from "@/features/attendance/actions";
import type { AttendanceStatus } from "@/lib/attendance-status";

type Phase = "idle" | "locating" | "submitting";

type Props = {
  shiftId: string;
  outletName: string;
  startsAt: string;
  endsAt: string;
  outletTimezone: string;
  note: string | null;
  status: AttendanceStatus;
  statusLabel: string;
  isLate: boolean;
  lateMinutes: number;
  canClockIn: boolean;
  canClockOut: boolean;
  clockInAt: string | null;
  clockOutAt: string | null;
};

export function AttendanceCard({
  outletName,
  startsAt,
  endsAt,
  outletTimezone,
  note,
  status,
  statusLabel,
  isLate,
  lateMinutes,
  canClockIn,
  canClockOut,
  clockInAt,
  clockOutAt,
}: Props) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [successAction, setSuccessAction] = useState<"in" | "out" | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const lockRef = useRef(false);
  const reduceMotion = useReducedMotion();

  const busy = phase !== "idle";
  const busyLabel = phase === "locating" ? "Mendeteksi lokasi..." : "Menyimpan...";

  async function runAttendance(action: "in" | "out") {
    if (lockRef.current) return;
    lockRef.current = true;
    setPhase("locating");
    setMessage(null);
    setSuccessAction(null);

    let reading;
    try {
      reading = await getCurrentPosition();
    } catch (geoError) {
      setMessage(describeGeoError(geoError as GeoError));
      setPhase("idle");
      lockRef.current = false;
      return;
    }

    setPhase("submitting");
    const result = await submitAttendance({
      action,
      latitude: reading.latitude,
      longitude: reading.longitude,
      accuracy: reading.accuracyM,
    });
    if (result.ok) {
      setSuccessAction(action);
      setMessage(null);
    } else {
      setMessage(result.message ?? "Gagal menyimpan absensi.");
    }
    setPhase("idle");
    lockRef.current = false;
  }

  function handleClockIn() {
    void runAttendance("in");
  }

  function handleConfirmClockOut() {
    setConfirmOpen(false);
    void runAttendance("out");
  }

  return (
    <article className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-base font-semibold text-foreground">
            {outletName}
          </h3>
          <p className="font-mono text-sm text-foreground">
            {formatTimeInTz(startsAt, outletTimezone)} -{" "}
            {formatTimeInTz(endsAt, outletTimezone)}
          </p>
        </div>
        <StatusBadge status={status} statusLabel={statusLabel} />
      </div>

      {note && <p className="text-sm text-muted-foreground">{note}</p>}

      {(clockInAt || clockOutAt) && (
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {clockInAt && (
            <div className="flex items-center gap-1">
              <dt className="text-muted-foreground">Masuk</dt>
              <dd className="font-mono text-foreground">
                {formatTimeInTz(clockInAt, outletTimezone)}
              </dd>
              {isLate && (
                <Badge variant="late" className="ml-1">
                  Telat {lateMinutes} mnt
                </Badge>
              )}
            </div>
          )}
          {clockOutAt && (
            <div className="flex items-center gap-1">
              <dt className="text-muted-foreground">Pulang</dt>
              <dd className="font-mono text-foreground">
                {formatTimeInTz(clockOutAt, outletTimezone)}
              </dd>
            </div>
          )}
        </dl>
      )}

      {successAction && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-success/15 px-3 py-2 text-sm font-medium text-foreground"
        >
          <span className="relative inline-flex">
            {!reduceMotion && (
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.6, opacity: 0.5 }}
                animate={{ scale: 1.8, opacity: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="absolute inset-0 rounded-full bg-success"
              />
            )}
            <motion.span
              initial={reduceMotion ? false : { scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="relative inline-flex"
            >
              <Check aria-hidden="true" className="size-4" />
            </motion.span>
          </span>
          {successAction === "in"
            ? "Absen masuk tersimpan."
            : "Absen pulang tersimpan."}
        </div>
      )}

      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}

      {(canClockIn || canClockOut) && (
        <div className="space-y-2">
          {canClockIn && (
            <Button
              type="button"
              className="h-14 w-full text-base"
              onClick={handleClockIn}
              disabled={busy}
              aria-busy={busy}
            >
              <LogIn aria-hidden="true" />
              {busy ? busyLabel : "Absen Masuk"}
            </Button>
          )}
          {canClockOut && (
            <Button
              type="button"
              className="h-14 w-full text-base"
              onClick={() => setConfirmOpen(true)}
              disabled={busy}
              aria-busy={busy}
            >
              <LogOut aria-hidden="true" />
              {busy ? busyLabel : "Absen Pulang"}
            </Button>
          )}
          <p className="flex items-start gap-1 text-xs text-muted-foreground">
            <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span>
              Lokasi hanya diambil saat kamu absen. Yang disimpan hanya jarak
              dan akurasi, bukan koordinat.
            </span>
          </p>
        </div>
      )}

      {status === "forgot_clockout" && (
        <p className="text-sm text-muted-foreground">
          Jendela absen pulang sudah tutup. Hubungi manajer untuk mengoreksi.
        </p>
      )}

      {status === "absent" && (
        <p className="text-sm text-muted-foreground">
          Kamu tidak absen untuk shift ini. Hubungi manajer jika perlu koreksi.
        </p>
      )}

      {status === "scheduled" && !canClockIn && (
        <p className="text-sm text-muted-foreground">
          Absen masuk dibuka 60 menit sebelum shift mulai.
        </p>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Absen pulang sekarang?</DialogTitle>
            <DialogDescription>
              Pastikan kamu sudah selesai bertugas. Absen pulang tidak bisa
              dibatalkan sendiri.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmOpen(false)}
              disabled={busy}
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmClockOut}
              disabled={busy}
              aria-busy={busy}
            >
              {busy ? busyLabel : "Ya, absen pulang"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </article>
  );
}

function StatusBadge({
  status,
  statusLabel,
}: {
  status: AttendanceStatus;
  statusLabel: string;
}) {
  if (status === "done" || status === "working") {
    return <Badge variant="success">{statusLabel}</Badge>;
  }
  if (status === "absent" || status === "forgot_clockout") {
    return <Badge variant="warning">{statusLabel}</Badge>;
  }
  return <Badge variant="neutral">{statusLabel}</Badge>;
}
