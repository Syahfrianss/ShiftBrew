"use client";

import { useRef, useState, useTransition } from "react";
import { Pencil, UserPlus } from "lucide-react";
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
  EmployeeCreateForm,
  EmployeeEditForm,
} from "./employee-form";
import { setEmployeeActive } from "@/features/employees/actions";
import { employmentTypeOptions } from "@/features/employees/schema";
import type { EmployeeWithMeta } from "@/features/employees/queries";

type OutletOption = { id: string; name: string };

type Props = {
  initialEmployees: EmployeeWithMeta[];
  outlets: OutletOption[];
};

type DialogState =
  | { mode: "add"; key: number }
  | { mode: "edit"; employee: EmployeeWithMeta; key: number }
  | null;

export function EmployeesClient({ initialEmployees, outlets }: Props) {
  const [dialog, setDialog] = useState<DialogState>(null);
  const keyRef = useRef(0);

  const openAdd = () => setDialog({ mode: "add", key: keyRef.current += 1 });
  const openEdit = (employee: EmployeeWithMeta) =>
    setDialog({ mode: "edit", employee, key: keyRef.current += 1 });
  const close = () => setDialog(null);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Karyawan
          </h1>
          <p className="text-sm text-muted-foreground">
            Buat akun karyawan, ubah data, atau nonaktifkan.
          </p>
        </div>
        <Button type="button" size="sm" onClick={openAdd}>
          <UserPlus aria-hidden="true" />
          Tambah karyawan
        </Button>
      </div>

      {initialEmployees.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
          <UserPlus
            aria-hidden="true"
            className="mx-auto mb-3 size-7 text-muted-foreground"
          />
          <p className="text-sm font-medium text-foreground">
            Belum ada karyawan
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tambah karyawan pertama untuk mulai membuat jadwal shift.
          </p>
          <Button type="button" size="sm" className="mt-4" onClick={openAdd}>
            Tambah karyawan
          </Button>
        </div>
      ) : (
        <StaggerContainer className="space-y-3">
          {initialEmployees.map((employee) => (
            <StaggerItem key={employee.id}>
              <EmployeeRow
                employee={employee}
                onEdit={() => openEdit(employee)}
              />
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog?.mode === "edit" ? "Ubah karyawan" : "Tambah karyawan"}
            </DialogTitle>
            <DialogDescription>
              {dialog?.mode === "edit"
                ? "Perbarui data karyawan. Email tidak bisa diubah."
                : "Buat akun karyawan baru. Karyawan bisa login setelah akun dibuat."}
            </DialogDescription>
          </DialogHeader>
          {dialog?.mode === "add" && (
            <EmployeeCreateForm key={dialog.key} outlets={outlets} onClose={close} />
          )}
          {dialog?.mode === "edit" && (
            <EmployeeEditForm
              key={dialog.key}
              employee={dialog.employee}
              outlets={outlets}
              onClose={close}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EmployeeRow({
  employee,
  onEdit,
}: {
  employee: EmployeeWithMeta;
  onEdit: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [toggleError, setToggleError] = useState<string | null>(null);

  function handleToggle() {
    setToggleError(null);
    startTransition(async () => {
      const result = await setEmployeeActive(employee.id, !employee.is_active);
      if (!result.ok && result.message) {
        setToggleError(result.message);
      }
    });
  }

  const employmentLabel =
    employee.employment_type
      ? employmentTypeOptions.find((o) => o.value === employee.employment_type)
          ?.label
      : null;

  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-foreground">
              {employee.full_name}
            </h2>
            {employee.is_active ? (
              <Badge variant="success">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-success"
                />
                Aktif
              </Badge>
            ) : (
              <Badge variant="neutral">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-muted-foreground"
                />
                Nonaktif
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{employee.email ?? "-"}</p>
          <p className="text-sm text-muted-foreground">
            {employee.outlet_name ?? "Tanpa outlet"}
            {employmentLabel ? ` · ${employmentLabel}` : ""}
            {employee.position ? ` · ${employee.position}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onEdit}
            disabled={pending}
          >
            <Pencil aria-hidden="true" />
            Ubah
          </Button>
          <Button
            type="button"
            variant={employee.is_active ? "destructive" : "secondary"}
            size="sm"
            onClick={handleToggle}
            disabled={pending}
          >
            {pending
              ? "Memproses..."
              : employee.is_active
                ? "Nonaktifkan"
                : "Aktifkan kembali"}
          </Button>
        </div>
      </div>
      {toggleError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {toggleError}
        </p>
      )}
    </article>
  );
}
