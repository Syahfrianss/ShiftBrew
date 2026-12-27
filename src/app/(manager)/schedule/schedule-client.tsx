"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import { addDays, format, parse } from "date-fns";
import { CalendarDays, ChevronLeft, ChevronRight, Pencil, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/stagger";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  formatDurationLabel,
  formatTimeInTz,
  shiftDurationMinutes,
} from "@/lib/time";
import { cancelShift } from "@/features/shifts/actions";
import { ShiftForm } from "./shift-form";
import type {
  OutletOption,
  EmployeeOption,
  ShiftGroup,
} from "./page";
import type { ShiftWithEmployee } from "@/features/shifts/queries";
import { cn } from "cn";

type Props = {
  outlets: OutletOption[];
  selectedOutletId: string;
  timezone: string;
  weekReference: string;
  weekStart: string;
  weekEnd: string;
  weekLabel: string;
  groups: ShiftGroup[];
  employees: EmployeeOption[];
};

type DialogState =
  | { mode: "add"; date: string; key: number }
  | { mode: "edit"; shift: ShiftWithEmployee; key: number }
  | null;

type CancelState = { shift: ShiftWithEmployee; key: number } | null;

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

export function ScheduleClient({
  outlets,
  selectedOutletId,
  timezone,
  weekReference,
  weekStart,
  weekLabel,
  groups,
  employees,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [cancelDialog, setCancelDialog] = useState<CancelState>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const keyRef = useRef(0);

  function nextKey() {
    keyRef.current += 1;
    return keyRef.current;
  }

  function buildHref(outlet: string, week: string) {
    const params = new URLSearchParams();
    if (outlet) params.set("outlet", outlet);
    if (week) params.set("week", week);
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  function shiftWeek(deltaDays: number) {
    const ref = parse(weekReference, "yyyy-MM-dd", new Date());
    const next = addDays(ref, deltaDays);
    const nextStr = format(next, "yyyy-MM-dd");
    router.push(buildHref(selectedOutletId, nextStr));
  }

  function changeOutlet(outletId: string) {
    router.push(buildHref(outletId, weekReference));
  }

  function goThisWeek() {
    router.push(buildHref(selectedOutletId, ""));
  }

  function openAdd(date: string) {
    setDialog({ mode: "add", date, key: nextKey() });
  }

  function openEdit(shift: ShiftWithEmployee) {
    setDialog({ mode: "edit", shift, key: nextKey() });
  }

  function openCancel(shift: ShiftWithEmployee) {
    setCancelError(null);
    setCancelDialog({ shift, key: nextKey() });
  }

  if (outlets.length === 0) {
    return (
      <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Jadwal Shift
        </h1>
        <p className="text-sm text-muted-foreground">
          Susun jadwal shift mingguan per outlet.
        </p>
      </div>
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
        <CalendarDays
          aria-hidden="true"
          className="mx-auto mb-3 size-7 text-muted-foreground"
        />
        <p className="text-sm font-medium text-foreground">
          Belum ada outlet
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Buat outlet dahulu di halaman Outlet sebelum menyusun jadwal shift.
        </p>
      </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Jadwal Shift
        </h1>
        <p className="text-sm text-muted-foreground">
          Susun jadwal shift mingguan per outlet. Shift bentrok dan durasi lebih
          dari 16 jam akan ditolak.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-2">
          <label
            htmlFor="schedule-outlet"
            className="text-sm font-medium text-foreground"
          >
            Outlet
          </label>
          <select
            id="schedule-outlet"
            name="outlet"
            value={selectedOutletId}
            onChange={(e) => changeOutlet(e.target.value)}
            className={cn(selectClass, "min-w-48")}
          >
            {outlets.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <span className="block text-sm font-medium text-foreground">Minggu</span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Minggu sebelumnya"
              onClick={() => shiftWeek(-7)}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <span
              className="min-w-44 text-center text-sm font-medium text-foreground"
              aria-live="polite"
            >
              {weekLabel}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Minggu berikutnya"
              onClick={() => shiftWeek(7)}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={goThisWeek}
            >
              Minggu ini
            </Button>
          </div>
        </div>
      </div>

      {employees.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Belum ada karyawan aktif
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tambah karyawan dahulu di halaman Karyawan sebelum membuat shift.
          </p>
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Belum ada shift minggu ini
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Pilih tanggal pada salah satu hari di bawah untuk menambah shift.
          </p>
          <DayChips weekStart={weekStart} onAdd={openAdd} />
        </div>
      ) : (
        <StaggerContainer className="space-y-5">
          {groups.map((group) => (
            <StaggerItem key={group.date} className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-foreground">
                  {group.dateLabel}
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => openAdd(group.date)}
                >
                  <Plus aria-hidden="true" />
                  Tambah shift
                </Button>
              </div>
              <StaggerContainer className="space-y-2">
                {group.shifts.map((shift) => (
                  <StaggerItem
                    key={shift.id}
                    className={cn(
                      "rounded-xl border border-border bg-card p-4",
                      shift.cancelled_at && "opacity-60",
                    )}
                  >
                    <ShiftRow
                      shift={shift}
                      timezone={timezone}
                      onEdit={() => openEdit(shift)}
                      onCancel={() => openCancel(shift)}
                    />
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog?.mode === "edit" ? "Ubah shift" : "Tambah shift"}
            </DialogTitle>
            <DialogDescription>
              {dialog?.mode === "edit"
                ? "Perbarui jam atau karyawan shift ini."
                : "Isi karyawan, tanggal, dan jam shift. Jam selesai lebih kecil dari jam mulai berarti shift berakhir keesokan hari."}
            </DialogDescription>
          </DialogHeader>
          {dialog?.mode === "add" && (
            <ShiftForm
              key={dialog.key}
              outlets={outlets}
              selectedOutletId={selectedOutletId}
              employees={employees}
              defaultDate={dialog.date}
              timezone={timezone}
              onClose={() => setDialog(null)}
            />
          )}
          {dialog?.mode === "edit" && (
            <ShiftForm
              key={dialog.key}
              outlets={outlets}
              selectedOutletId={selectedOutletId}
              employees={employees}
              shift={dialog.shift}
              timezone={timezone}
              onClose={() => setDialog(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={cancelDialog !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCancelDialog(null);
            setCancelError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Batalkan shift?</DialogTitle>
            <DialogDescription>
              {cancelDialog
                ? `Shift ${formatTimeInTz(cancelDialog.shift.starts_at, timezone)} - ${formatTimeInTz(cancelDialog.shift.ends_at, timezone)} untuk ${cancelDialog.shift.employee_name} akan dibatalkan. Tindakan ini tidak bisa dibatalkan.`
                : "Shift yang dipilih akan dibatalkan."}
            </DialogDescription>
          </DialogHeader>
          {cancelError && (
            <p role="alert" className="text-sm text-destructive">
              {cancelError}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setCancelDialog(null);
                setCancelError(null);
              }}
            >
              Batal
            </Button>
            <CancelConfirmButton
              shiftId={cancelDialog?.shift.id ?? ""}
              onDone={(message) => {
                if (message) {
                  setCancelError(message);
                } else {
                  setCancelDialog(null);
                  setCancelError(null);
                }
              }}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DayChips({
  weekStart,
  onAdd,
}: {
  weekStart: string;
  onAdd: (date: string) => void;
}) {
  const ref = parse(weekStart, "yyyy-MM-dd", new Date());
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(ref, i);
    return format(d, "yyyy-MM-dd");
  });
  return (
    <div className="mt-4 flex flex-wrap justify-center gap-2">
      {days.map((d) => (
        <Button
          key={d}
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onAdd(d)}
        >
          <Plus aria-hidden="true" />
          {format(parse(d, "yyyy-MM-dd", new Date()), "EEE, dd MMM")}
        </Button>
      ))}
    </div>
  );
}

function ShiftRow({
  shift,
  timezone,
  onEdit,
  onCancel,
}: {
  shift: ShiftWithEmployee;
  timezone: string;
  onEdit: () => void;
  onCancel: () => void;
}) {
  const duration = shiftDurationMinutes(
    new Date(shift.starts_at),
    new Date(shift.ends_at),
  );
  const startLabel = formatTimeInTz(shift.starts_at, timezone);
  const endLabel = formatTimeInTz(shift.ends_at, timezone);
  const disabled = shift.has_attendance || Boolean(shift.cancelled_at);

  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold text-foreground">
            {shift.employee_name}
          </h3>
          {shift.cancelled_at && (
            <Badge variant="neutral">Dibatalkan</Badge>
          )}
          {shift.has_attendance && (
            <Badge variant="success">Sudah absen</Badge>
          )}
        </div>
        <p className="font-mono text-sm text-foreground">
          {startLabel} - {endLabel}
        </p>
        <p className="text-xs text-muted-foreground">
          {formatDurationLabel(duration)}
        </p>
        {shift.note && (
          <p className="text-sm text-muted-foreground">{shift.note}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onEdit}
          disabled={disabled}
          aria-label={`Ubah shift ${shift.employee_name}`}
        >
          <Pencil aria-hidden="true" />
          Ubah
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={onCancel}
          disabled={disabled}
          aria-label={`Batalkan shift ${shift.employee_name}`}
        >
          <X aria-hidden="true" />
          Batalkan
        </Button>
      </div>
    </div>
  );
}

function CancelConfirmButton({
  shiftId,
  onDone,
}: {
  shiftId: string;
  onDone: (message: string | null) => void;
}) {
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await cancelShift(shiftId);
      if (result.ok) {
        onDone(null);
      } else {
        onDone(result.message ?? "Gagal membatalkan shift. Coba lagi.");
      }
    });
  }

  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      disabled={pending || !shiftId}
      onClick={handleConfirm}
    >
      {pending ? "Memproses..." : "Ya, batalkan"}
    </Button>
  );
}
