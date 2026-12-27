"use client";

import { useEffect } from "react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { correctAttendance } from "@/features/attendance/actions";
import { toIsoInTz, toTimeInputInTz } from "@/lib/time";
import type { CorrectionFormState } from "@/features/attendance/schema";
import type { ManagerAttendanceItem } from "@/features/attendance/queries";

const textareaClass =
  "w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 min-h-20 resize-y";

function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="text-sm text-destructive">
      {children}
    </p>
  );
}

export function CorrectionForm({
  item,
  onClose,
}: {
  item: ManagerAttendanceItem;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState<CorrectionFormState | undefined, FormData>(
    correctAttendance,
    undefined,
  );

  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);

  const tz = item.outlet_timezone;
  const clockInRef = item.clock_in_at
    ? new Date(item.clock_in_at)
    : new Date(item.starts_at);
  const clockOutRef = item.clock_out_at
    ? new Date(item.clock_out_at)
    : new Date(item.ends_at);
  const defaultInDate = toIsoInTz(clockInRef, tz);
  const defaultInTime = toTimeInputInTz(clockInRef, tz);
  const defaultOutDate = toIsoInTz(clockOutRef, tz);
  const defaultOutTime = toTimeInputInTz(clockOutRef, tz);

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="shift_id" value={item.shift_id} />

      <p className="text-sm text-muted-foreground">
        Koreksi absensi untuk {item.employee_name} di {item.outlet_name}.
        Waktu dihitung sesuai zona waktu outlet ({tz}).
      </p>

      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-medium text-foreground">
          Absen masuk
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="corr-in-date">Tanggal</Label>
            <Input
              id="corr-in-date"
              name="in_date"
              type="date"
              required
              defaultValue={defaultInDate}
              disabled={pending}
              aria-invalid={Boolean(state?.errors?.in_date)}
              className="h-9"
            />
            {state?.errors?.in_date && (
              <FieldError>{state.errors.in_date[0]}</FieldError>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="corr-in-time">Jam</Label>
            <Input
              id="corr-in-time"
              name="in_time"
              type="time"
              required
              defaultValue={defaultInTime}
              disabled={pending}
              aria-invalid={Boolean(state?.errors?.in_time)}
              className="h-9"
            />
            {state?.errors?.in_time && (
              <FieldError>{state.errors.in_time[0]}</FieldError>
            )}
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-medium text-foreground">
          Absen pulang
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="corr-out-date">Tanggal</Label>
            <Input
              id="corr-out-date"
              name="out_date"
              type="date"
              required
              defaultValue={defaultOutDate}
              disabled={pending}
              aria-invalid={Boolean(state?.errors?.out_date)}
              className="h-9"
            />
            {state?.errors?.out_date && (
              <FieldError>{state.errors.out_date[0]}</FieldError>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="corr-out-time">Jam</Label>
            <Input
              id="corr-out-time"
              name="out_time"
              type="time"
              required
              defaultValue={defaultOutTime}
              disabled={pending}
              aria-invalid={Boolean(state?.errors?.out_time)}
              className="h-9"
            />
            {state?.errors?.out_time && (
              <FieldError>{state.errors.out_time[0]}</FieldError>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Jam pulang boleh diisi tanggal besok untuk shift yang lewat tengah
          malam.
        </p>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="corr-reason">Alasan koreksi</Label>
        <textarea
          id="corr-reason"
          name="reason"
          required
          defaultValue=""
          disabled={pending}
          aria-invalid={Boolean(state?.errors?.reason)}
          className={textareaClass}
          placeholder="Contoh: karyawan lupa absen pulang, jam masuk tercatat salah karena sinyal lemah."
        />
        {state?.errors?.reason && (
          <FieldError>{state.errors.reason[0]}</FieldError>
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
          {pending ? "Menyimpan..." : "Simpan koreksi"}
        </Button>
      </div>
    </form>
  );
}
