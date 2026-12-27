"use client";

import { useEffect } from "react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveShift } from "@/features/shifts/actions";
import { toTimeInputInTz } from "@/lib/time";
import type { ShiftFormState } from "@/features/shifts/schema";
import type {
  OutletOption,
  EmployeeOption,
} from "./page";
import type { ShiftWithEmployee } from "@/features/shifts/queries";
import { cn } from "cn";

type Props = {
  outlets: OutletOption[];
  selectedOutletId: string;
  employees: EmployeeOption[];
  timezone: string;
  defaultDate?: string;
  shift?: ShiftWithEmployee;
  onClose: () => void;
};

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="text-sm text-destructive">
      {children}
    </p>
  );
}

export function ShiftForm({
  outlets,
  selectedOutletId,
  employees,
  timezone,
  defaultDate,
  shift,
  onClose,
}: Props) {
  const [state, action, pending] = useActionState<ShiftFormState | undefined, FormData>(
    saveShift,
    undefined,
  );

  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);

  const isEdit = Boolean(shift);
  const defaultOutlet = shift?.outlet_id ?? selectedOutletId;
  const defaultEmployee = shift?.employee_id ?? "";
  const defaultDateValue =
    shift?.work_date ?? defaultDate ?? "";
  const defaultStartTime = shift
    ? toTimeInputInTz(shift.starts_at, timezone)
    : "08:00";
  const defaultEndTime = shift
    ? toTimeInputInTz(shift.ends_at, timezone)
    : "16:00";

  return (
    <form action={action} className="space-y-4" noValidate>
      {shift && <input type="hidden" name="id" value={shift.id} />}

      <div className="space-y-2">
        <Label htmlFor="shift-outlet">Outlet</Label>
        <select
          id="shift-outlet"
          name="outlet_id"
          defaultValue={defaultOutlet}
          disabled={pending}
          className={cn(selectClass)}
          required
        >
          {outlets.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        {state?.errors?.outlet_id && (
          <FieldError>{state.errors.outlet_id[0]}</FieldError>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="shift-employee">Karyawan</Label>
        <select
          id="shift-employee"
          name="employee_id"
          defaultValue={defaultEmployee}
          disabled={pending}
          className={cn(selectClass)}
          required
        >
          <option value="">Pilih karyawan</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.full_name}
              {e.outlet_name ? ` (${e.outlet_name})` : ""}
            </option>
          ))}
        </select>
        {state?.errors?.employee_id && (
          <FieldError>{state.errors.employee_id[0]}</FieldError>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="shift-date">Tanggal mulai</Label>
        <Input
          id="shift-date"
          name="date"
          type="date"
          required
          defaultValue={defaultDateValue}
          disabled={pending}
          aria-invalid={Boolean(state?.errors?.date)}
          className="h-9"
        />
        <p className="text-xs text-muted-foreground">
          Tanggal kerja mengikuti tanggal mulai di zona waktu outlet.
        </p>
        {state?.errors?.date && (
          <FieldError>{state.errors.date[0]}</FieldError>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="shift-start">Jam mulai</Label>
          <Input
            id="shift-start"
            name="start_time"
            type="time"
            required
            defaultValue={defaultStartTime}
            disabled={pending}
            aria-invalid={Boolean(state?.errors?.start_time)}
            className="h-9"
          />
          {state?.errors?.start_time && (
            <FieldError>{state.errors.start_time[0]}</FieldError>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="shift-end">Jam selesai</Label>
          <Input
            id="shift-end"
            name="end_time"
            type="time"
            required
            defaultValue={defaultEndTime}
            disabled={pending}
            aria-invalid={Boolean(state?.errors?.end_time)}
            className="h-9"
          />
          {state?.errors?.end_time && (
            <FieldError>{state.errors.end_time[0]}</FieldError>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="shift-note">Catatan</Label>
        <Input
          id="shift-note"
          name="note"
          type="text"
          defaultValue={shift?.note ?? ""}
          disabled={pending}
          aria-describedby="shift-note-help"
          className="h-9"
        />
        <p id="shift-note-help" className="text-xs text-muted-foreground">
          Opsional.
        </p>
        {state?.errors?.note && (
          <FieldError>{state.errors.note[0]}</FieldError>
        )}
      </div>

      {state?.message && <FieldError>{state.message}</FieldError>}

      <div className="flex justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClose}
          disabled={pending}
        >
          Batal
        </Button>
        <Button type="submit" size="sm" disabled={pending}>
          {pending
            ? "Menyimpan..."
            : isEdit
              ? "Simpan perubahan"
              : "Tambah shift"}
        </Button>
      </div>
    </form>
  );
}
