"use client";

import { useRef, useState } from "react";
import { MapPin, Pencil } from "lucide-react";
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
import { OutletForm } from "./outlet-form";
import type { OutletRow } from "@/features/outlets/queries";

type Props = {
  initialOutlets: OutletRow[];
};

type DialogState =
  | { mode: "add"; key: number }
  | { mode: "edit"; outlet: OutletRow; key: number }
  | null;

export function OutletsClient({ initialOutlets }: Props) {
  const [dialog, setDialog] = useState<DialogState>(null);
  const keyRef = useRef(0);

  const openAdd = () =>
    setDialog({ mode: "add", key: keyRef.current += 1 });
  const openEdit = (outlet: OutletRow) =>
    setDialog({ mode: "edit", outlet, key: keyRef.current += 1 });
  const close = () => setDialog(null);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Outlet
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola lokasi, radius, dan aturan toleransi outlet.
          </p>
        </div>
        <Button type="button" size="sm" onClick={openAdd}>
          Tambah outlet
        </Button>
      </div>

      {initialOutlets.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
          <MapPin
            aria-hidden="true"
            className="mx-auto mb-3 size-7 text-muted-foreground"
          />
          <p className="text-sm font-medium text-foreground">
            Belum ada outlet
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tambah outlet pertama untuk mulai membuat jadwal shift.
          </p>
          <Button
            type="button"
            size="sm"
            className="mt-4"
            onClick={openAdd}
          >
            Tambah outlet
          </Button>
        </div>
      ) : (
        <StaggerContainer className="space-y-3">
          {initialOutlets.map((outlet) => (
            <StaggerItem
              key={outlet.id}
              className="rounded-xl border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-foreground">
                    {outlet.name}
                  </h2>
                  {outlet.address && (
                    <p className="text-sm text-muted-foreground">
                      {outlet.address}
                    </p>
                  )}
                  <p className="font-mono text-xs text-muted-foreground">
                    {outlet.latitude.toFixed(6)},{" "}
                    {outlet.longitude.toFixed(6)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(outlet)}
                >
                  <Pencil aria-hidden="true" />
                  Ubah
                </Button>
              </div>
              <dl className="mt-3 flex flex-wrap gap-2">
                <Badge variant="neutral">Radius {outlet.radius_m} m</Badge>
                <Badge variant="neutral">
                  Toleransi {outlet.late_tolerance_min} mnt
                </Badge>
                <Badge variant="neutral">
                  Akurasi maks. {outlet.accuracy_threshold_m} m
                </Badge>
                <Badge variant="neutral">{outlet.timezone}</Badge>
              </dl>
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}

      <Dialog open={dialog !== null} onOpenChange={(open) => { if (!open) close(); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog?.mode === "edit" ? "Ubah outlet" : "Tambah outlet"}
            </DialogTitle>
            <DialogDescription>
              {dialog?.mode === "edit"
                ? "Perbarui lokasi dan aturan outlet ini."
                : "Isi data outlet baru. Kamu bisa memakai lokasi perangkat untuk mengisi koordinat."}
            </DialogDescription>
          </DialogHeader>
          {dialog && (
            <OutletForm
              key={dialog.key}
              defaultOutlet={dialog.mode === "edit" ? dialog.outlet : undefined}
              onClose={close}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
