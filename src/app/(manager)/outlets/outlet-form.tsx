"use client";

import { useEffect } from "react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UseLocationButton } from "@/components/use-location-button";
import { saveOutlet } from "@/features/outlets/actions";
import {
  timezoneOptions,
  type OutletFormState,
} from "@/features/outlets/schema";
import type { OutletRow } from "@/features/outlets/queries";
import { cn } from "cn";

type Props = {
  defaultOutlet?: OutletRow;
  onClose: () => void;
};

const fieldClass =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="text-sm text-destructive">
      {children}
    </p>
  );
}

export function OutletForm({ defaultOutlet, onClose }: Props) {
  const [state, action, pending] = useActionState<OutletFormState | undefined, FormData>(
    saveOutlet,
    undefined,
  );

  useEffect(() => {
    if (state?.ok) {
      onClose();
    }
  }, [state, onClose]);

  return (
    <form action={action} className="space-y-4" noValidate>
      {defaultOutlet && (
        <input type="hidden" name="id" value={defaultOutlet.id} />
      )}

      <div className="space-y-2">
        <Label htmlFor="outlet-name">Nama outlet</Label>
        <Input
          id="outlet-name"
          name="name"
          type="text"
          required
          defaultValue={defaultOutlet?.name}
          autoComplete="off"
          aria-invalid={Boolean(state?.errors?.name)}
          aria-describedby={state?.errors?.name ? "outlet-name-error" : undefined}
          disabled={pending}
          className="h-9"
        />
        {state?.errors?.name && (
          <FieldError>{state.errors.name[0]}</FieldError>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="outlet-address">Alamat</Label>
        <Input
          id="outlet-address"
          name="address"
          type="text"
          defaultValue={defaultOutlet?.address ?? ""}
          autoComplete="off"
          aria-describedby="outlet-address-help"
          disabled={pending}
          className="h-9"
        />
        <p id="outlet-address-help" className="text-xs text-muted-foreground">
          Opsional.
        </p>
        {state?.errors?.address && (
          <FieldError>{state.errors.address[0]}</FieldError>
        )}
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-medium text-foreground">
          Koordinat
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="outlet-latitude">Latitude</Label>
            <Input
              id="outlet-latitude"
              name="latitude"
              type="number"
              step="any"
              inputMode="decimal"
              required
              defaultValue={defaultOutlet?.latitude}
              aria-invalid={Boolean(state?.errors?.latitude)}
              aria-describedby={
                state?.errors?.latitude ? "outlet-latitude-error" : undefined
              }
              disabled={pending}
              className="h-9"
            />
            {state?.errors?.latitude && (
              <FieldError>{state.errors.latitude[0]}</FieldError>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="outlet-longitude">Longitude</Label>
            <Input
              id="outlet-longitude"
              name="longitude"
              type="number"
              step="any"
              inputMode="decimal"
              required
              defaultValue={defaultOutlet?.longitude}
              aria-invalid={Boolean(state?.errors?.longitude)}
              aria-describedby={
                state?.errors?.longitude ? "outlet-longitude-error" : undefined
              }
              disabled={pending}
              className="h-9"
            />
            {state?.errors?.longitude && (
              <FieldError>{state.errors.longitude[0]}</FieldError>
            )}
          </div>
        </div>
        <UseLocationButton
          latitudeInputId="outlet-latitude"
          longitudeInputId="outlet-longitude"
          disabled={pending}
        />
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="outlet-radius">Radius (meter)</Label>
          <Input
            id="outlet-radius"
            name="radius_m"
            type="number"
            step="1"
            min={1}
            inputMode="numeric"
            required
            defaultValue={defaultOutlet?.radius_m ?? 100}
            aria-invalid={Boolean(state?.errors?.radius_m)}
            disabled={pending}
            className="h-9"
          />
          {state?.errors?.radius_m && (
            <FieldError>{state.errors.radius_m[0]}</FieldError>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="outlet-tolerance">Toleransi terlambat (menit)</Label>
          <Input
            id="outlet-tolerance"
            name="late_tolerance_min"
            type="number"
            step="1"
            min={0}
            inputMode="numeric"
            required
            defaultValue={defaultOutlet?.late_tolerance_min ?? 10}
            aria-invalid={Boolean(state?.errors?.late_tolerance_min)}
            disabled={pending}
            className="h-9"
          />
          {state?.errors?.late_tolerance_min && (
            <FieldError>{state.errors.late_tolerance_min[0]}</FieldError>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="outlet-accuracy">Batas akurasi GPS (meter)</Label>
        <Input
          id="outlet-accuracy"
          name="accuracy_threshold_m"
          type="number"
          step="1"
          min={1}
          inputMode="numeric"
          required
          defaultValue={defaultOutlet?.accuracy_threshold_m ?? 150}
          aria-invalid={Boolean(state?.errors?.accuracy_threshold_m)}
          aria-describedby="outlet-accuracy-help"
          disabled={pending}
          className="h-9"
        />
        <p id="outlet-accuracy-help" className="text-xs text-muted-foreground">
          Batas maksimal akurasi GPS yang diterima. Lebih besar berarti lebih
          longan, tapi makin rawan dititip absen. Default 150 m sesuai standar.
        </p>
        {state?.errors?.accuracy_threshold_m && (
          <FieldError>{state.errors.accuracy_threshold_m[0]}</FieldError>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="outlet-timezone">Zona waktu</Label>
        <select
          id="outlet-timezone"
          name="timezone"
          required
          defaultValue={defaultOutlet?.timezone ?? timezoneOptions[0]}
          disabled={pending}
          aria-invalid={Boolean(state?.errors?.timezone)}
          className={cn(fieldClass)}
        >
          {timezoneOptions.map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
        {state?.errors?.timezone && (
          <FieldError>{state.errors.timezone[0]}</FieldError>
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
            : defaultOutlet
              ? "Simpan perubahan"
              : "Tambah outlet"}
        </Button>
      </div>
    </form>
  );
}
