"use client";

import { useEffect } from "react";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createEmployee, updateEmployee } from "@/features/employees/actions";
import {
  employmentTypeOptions,
  type CreateEmployeeFormState,
  type UpdateEmployeeFormState,
} from "@/features/employees/schema";
import type { EmployeeWithMeta } from "@/features/employees/queries";
import { cn } from "cn";

type OutletOption = { id: string; name: string };

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

function FieldError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="text-sm text-destructive">
      {children}
    </p>
  );
}

function OutletSelect({
  outlets,
  defaultValue,
  disabled,
}: {
  outlets: OutletOption[];
  defaultValue?: string;
  disabled?: boolean;
}) {
  return (
    <select
      id="employee-outlet"
      name="outlet_id"
      defaultValue={defaultValue ?? ""}
      disabled={disabled}
      className={cn(selectClass)}
    >
      <option value="">Tanpa outlet</option>
      {outlets.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  );
}

function EmploymentTypeSelect({
  defaultValue,
  disabled,
}: {
  defaultValue?: string;
  disabled?: boolean;
}) {
  return (
    <select
      id="employee-employment-type"
      name="employment_type"
      defaultValue={defaultValue ?? ""}
      disabled={disabled}
      className={cn(selectClass)}
    >
      <option value="">Tidak ditentukan</option>
      {employmentTypeOptions.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

export function EmployeeCreateForm({
  outlets,
  onClose,
}: {
  outlets: OutletOption[];
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState<
    CreateEmployeeFormState | undefined,
    FormData
  >(createEmployee, undefined);

  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);

  return (
    <form action={action} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="employee-email">Email</Label>
        <Input
          id="employee-email"
          name="email"
          type="email"
          autoComplete="off"
          inputMode="email"
          required
          aria-invalid={Boolean(state?.errors?.email)}
          disabled={pending}
          className="h-9"
        />
        {state?.errors?.email && (
          <FieldError>{state.errors.email[0]}</FieldError>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="employee-password">Kata sandi awal</Label>
        <Input
          id="employee-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-describedby="employee-password-help"
          aria-invalid={Boolean(state?.errors?.password)}
          disabled={pending}
          className="h-9"
        />
        <p id="employee-password-help" className="text-xs text-muted-foreground">
          Minimal 8 karakter. Karyawan bisa mengubahnya setelah login.
        </p>
        {state?.errors?.password && (
          <FieldError>{state.errors.password[0]}</FieldError>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="employee-name">Nama lengkap</Label>
        <Input
          id="employee-name"
          name="full_name"
          type="text"
          autoComplete="off"
          required
          aria-invalid={Boolean(state?.errors?.full_name)}
          disabled={pending}
          className="h-9"
        />
        {state?.errors?.full_name && (
          <FieldError>{state.errors.full_name[0]}</FieldError>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="employee-outlet">Outlet</Label>
          <OutletSelect outlets={outlets} disabled={pending} />
          {state?.errors?.outlet_id && (
            <FieldError>{state.errors.outlet_id[0]}</FieldError>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="employee-employment-type">Jenis pekerjaan</Label>
          <EmploymentTypeSelect disabled={pending} />
          {state?.errors?.employment_type && (
            <FieldError>{state.errors.employment_type[0]}</FieldError>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="employee-position">Jabatan</Label>
        <Input
          id="employee-position"
          name="position"
          type="text"
          autoComplete="off"
          aria-describedby="employee-position-help"
          aria-invalid={Boolean(state?.errors?.position)}
          disabled={pending}
          className="h-9"
        />
        <p id="employee-position-help" className="text-xs text-muted-foreground">
          Opsional.
        </p>
        {state?.errors?.position && (
          <FieldError>{state.errors.position[0]}</FieldError>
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
          {pending ? "Menyimpan..." : "Tambah karyawan"}
        </Button>
      </div>
    </form>
  );
}

export function EmployeeEditForm({
  employee,
  outlets,
  onClose,
}: {
  employee: EmployeeWithMeta;
  outlets: OutletOption[];
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState<
    UpdateEmployeeFormState | undefined,
    FormData
  >(updateEmployee, undefined);

  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="id" value={employee.id} />

      <div className="space-y-2">
        <Label htmlFor="employee-edit-email">Email</Label>
        <Input
          id="employee-edit-email"
          type="email"
          value={employee.email ?? ""}
          readOnly
          disabled
          className="h-9"
        />
        <p className="text-xs text-muted-foreground">
          Email tidak bisa diubah setelah akun dibuat.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="employee-edit-name">Nama lengkap</Label>
        <Input
          id="employee-edit-name"
          name="full_name"
          type="text"
          autoComplete="off"
          required
          defaultValue={employee.full_name}
          aria-invalid={Boolean(state?.errors?.full_name)}
          disabled={pending}
          className="h-9"
        />
        {state?.errors?.full_name && (
          <FieldError>{state.errors.full_name[0]}</FieldError>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="employee-outlet">Outlet</Label>
          <OutletSelect
            outlets={outlets}
            defaultValue={employee.outlet_id ?? ""}
            disabled={pending}
          />
          {state?.errors?.outlet_id && (
            <FieldError>{state.errors.outlet_id[0]}</FieldError>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="employee-employment-type">Jenis pekerjaan</Label>
          <EmploymentTypeSelect
            defaultValue={employee.employment_type ?? ""}
            disabled={pending}
          />
          {state?.errors?.employment_type && (
            <FieldError>{state.errors.employment_type[0]}</FieldError>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="employee-edit-position">Jabatan</Label>
        <Input
          id="employee-edit-position"
          name="position"
          type="text"
          autoComplete="off"
          defaultValue={employee.position ?? ""}
          aria-invalid={Boolean(state?.errors?.position)}
          disabled={pending}
          className="h-9"
        />
        {state?.errors?.position && (
          <FieldError>{state.errors.position[0]}</FieldError>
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
          {pending ? "Menyimpan..." : "Simpan perubahan"}
        </Button>
      </div>
    </form>
  );
}
