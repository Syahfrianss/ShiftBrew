"use client";

import { useMemo, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Download, History, Pencil } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Counter } from "@/components/motion/counter";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  attendanceStatusLabel,
  computeAttendanceStatus,
  type AttendanceRef,
  type AttendanceStatus,
  type ShiftWindow,
} from "@/lib/attendance-status";
import {
  formatDateLabel,
  formatDurationLabel,
  formatTimeInTz,
  shiftDurationMinutes,
} from "@/lib/time";
import { CorrectionForm } from "./correction-form";
import { CorrectionHistory } from "./correction-history";
import type {
  AttendanceCorrectionEntry,
  ManagerAttendanceItem,
} from "@/features/attendance/queries";
import type { EmployeeOption, OutletOption } from "@/features/shifts/queries";
import { cn } from "cn";

type Props = {
  outlets: OutletOption[];
  employees: EmployeeOption[];
  selectedOutletId: string;
  selectedEmployeeId: string;
  startDate: string;
  endDate: string;
  items: ManagerAttendanceItem[];
  correctionsByShift: Record<string, AttendanceCorrectionEntry[]>;
  totalMinutes: number;
};

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

type RowView = {
  item: ManagerAttendanceItem;
  status: AttendanceStatus;
  statusLabel: string;
  isLate: boolean;
  lateMinutes: number;
  workMinutes: number | null;
  correctionCount: number;
};

export function AttendanceClient({
  outlets,
  employees,
  selectedOutletId,
  selectedEmployeeId,
  startDate,
  endDate,
  items,
  correctionsByShift,
  totalMinutes,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [correctionItem, setCorrectionItem] = useState<ManagerAttendanceItem | null>(null);
  const [historyItem, setHistoryItem] = useState<ManagerAttendanceItem | null>(null);
  const [correctionKey, setCorrectionKey] = useState(0);

  const now = useMemo(() => new Date(), []);
  const rows = useMemo(
    () => items.map((item) => buildRow(item, now, correctionsByShift)),
    [items, now, correctionsByShift],
  );

  function buildHref(next: {
    start: string;
    end: string;
    outlet: string;
    employee: string;
  }) {
    const params = new URLSearchParams();
    params.set("start", next.start);
    params.set("end", next.end);
    if (next.outlet) params.set("outlet", next.outlet);
    if (next.employee) params.set("employee", next.employee);
    return `${pathname}?${params.toString()}`;
  }

  function changeStart(value: string) {
    router.push(
      buildHref({
        start: value,
        end: endDate,
        outlet: selectedOutletId,
        employee: selectedEmployeeId,
      }),
    );
  }

  function changeEnd(value: string) {
    router.push(
      buildHref({
        start: startDate,
        end: value,
        outlet: selectedOutletId,
        employee: selectedEmployeeId,
      }),
    );
  }

  function changeOutlet(value: string) {
    router.push(
      buildHref({
        start: startDate,
        end: endDate,
        outlet: value,
        employee: selectedEmployeeId,
      }),
    );
  }

  function changeEmployee(value: string) {
    router.push(
      buildHref({
        start: startDate,
        end: endDate,
        outlet: selectedOutletId,
        employee: value,
      }),
    );
  }

  function exportHref() {
    return buildHref({
      start: startDate,
      end: endDate,
      outlet: selectedOutletId,
      employee: selectedEmployeeId,
    }).replace(pathname, "/attendance/export");
  }

  function openCorrection(item: ManagerAttendanceItem) {
    setCorrectionKey((k) => k + 1);
    setCorrectionItem(item);
  }

  function openHistory(item: ManagerAttendanceItem) {
    setHistoryItem(item);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Absensi
        </h1>
        <p className="text-sm text-muted-foreground">
          Pantau absensi karyawan, koreksi jika perlu, dan ekspor rekap ke CSV.
        </p>
      </div>

      <div className="space-y-4 rounded-lg border border-border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <label htmlFor="att-start" className="text-sm font-medium text-foreground">
              Dari tanggal
            </label>
            <input
              id="att-start"
              type="date"
              value={startDate}
              onChange={(e) => changeStart(e.target.value)}
              className={cn(selectClass)}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="att-end" className="text-sm font-medium text-foreground">
              Sampai tanggal
            </label>
            <input
              id="att-end"
              type="date"
              value={endDate}
              onChange={(e) => changeEnd(e.target.value)}
              className={cn(selectClass)}
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="att-outlet" className="text-sm font-medium text-foreground">
              Outlet
            </label>
            <select
              id="att-outlet"
              value={selectedOutletId}
              onChange={(e) => changeOutlet(e.target.value)}
              className={cn(selectClass)}
            >
              <option value="">Semua outlet</option>
              {outlets.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="att-employee" className="text-sm font-medium text-foreground">
              Karyawan
            </label>
            <select
              id="att-employee"
              value={selectedEmployeeId}
              onChange={(e) => changeEmployee(e.target.value)}
              className={cn(selectClass)}
            >
              <option value="">Semua karyawan</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.full_name}
                  {e.outlet_name ? ` (${e.outlet_name})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-foreground">
            <span className="text-muted-foreground">Total jam kerja periode ini: </span>
            <span className="font-heading font-bold text-espresso">
              <Counter
                value={totalMinutes}
                format={(n) => formatDurationLabel(Math.round(n))}
              />
            </span>
            <span className="ml-2 text-muted-foreground">
              ({rows.length} shift)
            </span>
          </p>
          <a
            href={exportHref()}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <Download aria-hidden="true" />
            Ekspor CSV
          </a>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Tidak ada shift pada periode ini.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Ubah filter tanggal, outlet, atau karyawan di atas untuk melihat
            data absensi.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                <th scope="col" className="px-3 py-2 font-medium">Tanggal</th>
                <th scope="col" className="px-3 py-2 font-medium">Outlet</th>
                <th scope="col" className="px-3 py-2 font-medium">Karyawan</th>
                <th scope="col" className="px-3 py-2 font-medium">Shift</th>
                <th scope="col" className="px-3 py-2 font-medium">Masuk</th>
                <th scope="col" className="px-3 py-2 font-medium">Pulang</th>
                <th scope="col" className="px-3 py-2 font-medium">Status</th>
                <th scope="col" className="px-3 py-2 font-medium">Telat</th>
                <th scope="col" className="px-3 py-2 font-medium">Durasi</th>
                <th scope="col" className="px-3 py-2 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <AttendanceTableRow
                  key={row.item.shift_id}
                  row={row}
                  onCorrect={() => openCorrection(row.item)}
                  onHistory={() => openHistory(row.item)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={correctionItem !== null}
        onOpenChange={(open) => {
          if (!open) setCorrectionItem(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Koreksi absensi</DialogTitle>
            <DialogDescription>
              Ubah jam masuk dan pulang. Alasan wajib diisi dan tercatat di
              riwayat koreksi.
            </DialogDescription>
          </DialogHeader>
          {correctionItem && (
            <CorrectionForm
              key={`${correctionItem.shift_id}-${correctionKey}`}
              item={correctionItem}
              onClose={() => setCorrectionItem(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={historyItem !== null}
        onOpenChange={(open) => {
          if (!open) setHistoryItem(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Riwayat koreksi</DialogTitle>
            <DialogDescription>
              {historyItem
                ? `${historyItem.employee_name} - ${historyItem.outlet_name}`
                : "Daftar koreksi untuk shift ini."}
            </DialogDescription>
          </DialogHeader>
          {historyItem && (
            <CorrectionHistory
              corrections={correctionsByShift[historyItem.shift_id] ?? []}
              timezone={historyItem.outlet_timezone}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function buildRow(
  item: ManagerAttendanceItem,
  now: Date,
  correctionsByShift: Record<string, AttendanceCorrectionEntry[]>,
): RowView {
  const window: ShiftWindow = {
    startsAt: new Date(item.starts_at),
    endsAt: new Date(item.ends_at),
  };
  const attendance: AttendanceRef | null = item.clock_in_at
    ? {
        clockInAt: new Date(item.clock_in_at),
        clockOutAt: item.clock_out_at ? new Date(item.clock_out_at) : null,
        lateMinutes: item.late_minutes,
      }
    : null;
  const result = computeAttendanceStatus(window, attendance, now);
  const workMinutes =
    item.clock_in_at && item.clock_out_at
      ? shiftDurationMinutes(
          new Date(item.clock_in_at),
          new Date(item.clock_out_at),
        )
      : null;
  return {
    item,
    status: result.status,
    statusLabel: attendanceStatusLabel(result.status),
    isLate: result.isLate,
    lateMinutes: result.lateMinutes,
    workMinutes,
    correctionCount: correctionsByShift[item.shift_id]?.length ?? 0,
  };
}

function AttendanceTableRow({
  row,
  onCorrect,
  onHistory,
}: {
  row: RowView;
  onCorrect: () => void;
  onHistory: () => void;
}) {
  const { item, status, statusLabel, isLate, lateMinutes, workMinutes, correctionCount } = row;
  const tz = item.outlet_timezone;
  return (
    <tr className="border-b border-border last:border-b-0">
      <td className="px-3 py-2 align-top text-muted-foreground">
        {formatDateLabel(item.work_date, tz)}
      </td>
      <td className="px-3 py-2 align-top text-foreground">{item.outlet_name}</td>
      <td className="px-3 py-2 align-top text-foreground">{item.employee_name}</td>
      <td className="px-3 py-2 align-top font-mono text-foreground">
        {formatTimeInTz(item.starts_at, tz)} - {formatTimeInTz(item.ends_at, tz)}
      </td>
      <td className="px-3 py-2 align-top font-mono text-foreground">
        {item.clock_in_at ? formatTimeInTz(item.clock_in_at, tz) : "-"}
      </td>
      <td className="px-3 py-2 align-top font-mono text-foreground">
        {item.clock_out_at ? formatTimeInTz(item.clock_out_at, tz) : "-"}
      </td>
      <td className="px-3 py-2 align-top">
        <StatusBadge status={status} label={statusLabel} />
      </td>
      <td className="px-3 py-2 align-top text-foreground">
        {isLate ? `${lateMinutes} mnt` : "-"}
      </td>
      <td className="px-3 py-2 align-top text-foreground">
        {workMinutes !== null ? formatDurationLabel(workMinutes) : "-"}
      </td>
      <td className="px-3 py-2 align-top">
        <div className="flex justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={onCorrect}
            aria-label={`Koreksi absensi ${item.employee_name}`}
          >
            <Pencil aria-hidden="true" />
            Koreksi
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onHistory}
            aria-label={`Riwayat koreksi ${item.employee_name}`}
          >
            <History aria-hidden="true" />
            Riwayat
            {correctionCount > 0 && (
              <Badge variant="neutral" className="ml-0.5">
                {correctionCount}
              </Badge>
            )}
          </Button>
        </div>
      </td>
    </tr>
  );
}

function StatusBadge({
  status,
  label,
}: {
  status: AttendanceStatus;
  label: string;
}) {
  if (status === "done" || status === "working") {
    return <Badge variant="success">{label}</Badge>;
  }
  if (status === "absent" || status === "forgot_clockout") {
    return <Badge variant="warning">{label}</Badge>;
  }
  return <Badge variant="neutral">{label}</Badge>;
}
