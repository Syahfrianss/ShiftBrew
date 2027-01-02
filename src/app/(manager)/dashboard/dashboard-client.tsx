"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Counter } from "@/components/motion/counter";
import {
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/stagger";
import { formatTimeInTz } from "@/lib/time";
import type { AttendanceStatus } from "@/lib/attendance-status";
import { cn } from "cn";
import type { DashboardOutletGroup } from "./page";
import type { OutletOption } from "@/features/shifts/queries";

type Props = {
  outlets: OutletOption[];
  selectedOutletId: string;
  groups: DashboardOutletGroup[];
};

type Connection = "live" | "connecting";

const REFRESH_DEBOUNCE_MS = 800;
const DRIFT_INTERVAL_MS = 5 * 60 * 1000;

export function DashboardClient({ outlets, selectedOutletId, groups }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [connection, setConnection] = useState<Connection>("connecting");
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const driftTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const supabase = createClient();

    function scheduleRefresh() {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      refreshTimer.current = setTimeout(() => {
        router.refresh();
      }, REFRESH_DEBOUNCE_MS);
    }

    const channel = supabase
      .channel("dashboard-attendances")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "attendances" },
        () => scheduleRefresh(),
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setConnection("live");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setConnection("connecting");
        }
      });

    driftTimer.current = setInterval(() => {
      if (document.visibilityState === "visible") {
        scheduleRefresh();
      }
    }, DRIFT_INTERVAL_MS);

    return () => {
      supabase.removeChannel(channel);
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
      if (driftTimer.current) clearInterval(driftTimer.current);
    };
  }, [router]);

  function changeOutlet(outletId: string) {
    const params = new URLSearchParams();
    if (outletId) params.set("outlet", outletId);
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  const outletItems: Record<string, string> = {
    "": "Semua outlet",
    ...Object.fromEntries(outlets.map((o) => [o.id, o.name])),
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Ringkasan kehadiran yang sedang berlangsung hari ini.
          </p>
        </div>
        <span
          aria-live="polite"
          className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs font-medium text-foreground"
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 rounded-full",
              connection === "live" ? "bg-success" : "bg-muted-foreground",
            )}
          />
          {connection === "live" ? "Langsung" : "Menghubungkan"}
        </span>
      </div>

      {outlets.length > 0 && (
        <div className="space-y-2.5">
          <label htmlFor="dashboard-outlet" className="text-sm font-medium text-foreground">
            Outlet
          </label>
          <Select
            value={selectedOutletId}
            onValueChange={(value) => changeOutlet(value ?? "")}
            items={outletItems}
          >
            <SelectTrigger
              id="dashboard-outlet"
              className="w-full max-w-xs data-[size=default]:h-9"
              aria-label="Outlet"
            >
              <SelectValue placeholder="Semua outlet" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Semua outlet</SelectItem>
              {outlets.map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {outlets.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm font-medium text-foreground">Belum ada outlet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Buat outlet dahulu di halaman Outlet sebelum memantau kehadiran.
          </p>
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Belum ada shift aktif hari ini.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Shift yang sedang berjalan atau shift malam kemarin yang belum
            selesai akan tampil otomatis di sini.
          </p>
        </div>
      ) : (
        <StaggerContainer className="space-y-5">
          {groups.map((group) => (
            <StaggerItem key={group.outlet_id}>
              <OutletGroupCard group={group} />
            </StaggerItem>
          ))}
        </StaggerContainer>
      )}
    </div>
  );
}

function OutletGroupCard({ group }: { group: DashboardOutletGroup }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-foreground">
          {group.outlet_name}
        </h2>
        <span className="text-xs text-muted-foreground">
          {group.shifts.length} shift hari ini
        </span>
      </div>

      <div
        className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
        aria-label="Ringkasan kehadiran"
      >
        <BucketTile label="Belum datang" value={group.buckets.pending} />
        <BucketTile label="Sedang bekerja" value={group.buckets.working} />
        <BucketTile label="Terlambat" value={group.buckets.late} />
        <BucketTile label="Selesai" value={group.buckets.done} />
        <BucketTile label="Tidak hadir" value={group.buckets.absent} />
      </div>

      {group.shifts.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Belum ada shift aktif di outlet ini.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {group.shifts.map((shift) => (
            <li
              key={shift.shift_id}
              className="rounded-lg border border-border bg-background p-3"
            >
              <ShiftRow shift={shift} timezone={group.outlet_timezone} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function BucketTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-muted px-3 py-2">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-heading text-xl font-bold text-foreground">
        <Counter value={value} format="number" />
      </p>
    </div>
  );
}

function ShiftRow({
  shift,
  timezone,
}: {
  shift: DashboardOutletGroup["shifts"][number];
  timezone: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">
            {shift.employee_name}
          </h3>
          <StatusBadge status={shift.status} label={shift.statusLabel} />
          {shift.isLate && (
            <Badge variant="late">Telat {shift.lateMinutes} mnt</Badge>
          )}
          {shift.fromYesterday && (
            <Badge variant="neutral">Dari kemarin</Badge>
          )}
        </div>
        <p className="font-mono text-xs text-foreground">
          {formatTimeInTz(shift.starts_at, timezone)} -{" "}
          {formatTimeInTz(shift.ends_at, timezone)}
        </p>
        {(shift.clockInAt || shift.clockOutAt) && (
          <dl className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            {shift.clockInAt && (
              <div>
                <dt className="inline">Masuk </dt>
                <dd className="inline font-mono text-foreground">
                  {formatTimeInTz(shift.clockInAt, timezone)}
                </dd>
              </div>
            )}
            {shift.clockOutAt && (
              <div>
                <dt className="inline">Pulang </dt>
                <dd className="inline font-mono text-foreground">
                  {formatTimeInTz(shift.clockOutAt, timezone)}
                </dd>
              </div>
            )}
          </dl>
        )}
      </div>
    </div>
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
    return (
      <Badge variant="success">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
        {label}
      </Badge>
    );
  }
  if (status === "absent" || status === "forgot_clockout") {
    return (
      <Badge variant="warning">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
        {label}
      </Badge>
    );
  }
  return (
    <Badge variant="neutral">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-muted-foreground" />
      {label}
    </Badge>
  );
}
