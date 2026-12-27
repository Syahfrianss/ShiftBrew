import { formatDurationLabel, formatDateTimeInTz, formatTimeInTz } from "@/lib/time";
import type { AttendanceCorrectionEntry } from "@/features/attendance/queries";

export function CorrectionHistory({
  corrections,
  timezone,
}: {
  corrections: AttendanceCorrectionEntry[];
  timezone: string;
}) {
  if (corrections.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Belum ada riwayat koreksi untuk shift ini.
      </p>
    );
  }

  return (
    <ol className="space-y-3">
      {corrections.map((correction) => (
        <li
          key={correction.id}
          className="rounded-md border border-border bg-background p-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-foreground">
              {correction.changed_by_name}
            </p>
            <p className="font-mono text-xs text-muted-foreground">
              {formatDateTimeInTz(correction.created_at, timezone)}
            </p>
          </div>
          <p className="mt-1 text-sm text-foreground">
            <span className="text-muted-foreground">Alasan: </span>
            {correction.reason}
          </p>
          <dl className="mt-2 space-y-1 text-xs text-muted-foreground">
            <div>
              <dt className="inline">Sebelum: </dt>
              <dd className="inline font-mono text-foreground">
                {describeClockRange(
                  correction.old_clock_in_at,
                  correction.old_clock_out_at,
                  timezone,
                )}
              </dd>
              {correction.old_late_minutes !== null &&
                correction.old_late_minutes > 0 && (
                  <span className="ml-1 text-destructive">
                    (telat {correction.old_late_minutes} mnt)
                  </span>
                )}
            </div>
            <div>
              <dt className="inline">Sesudah: </dt>
              <dd className="inline font-mono text-foreground">
                {describeClockRange(
                  correction.new_clock_in_at,
                  correction.new_clock_out_at,
                  timezone,
                )}
              </dd>
              {correction.new_late_minutes > 0 && (
                <span className="ml-1 text-destructive">
                  (telat {correction.new_late_minutes} mnt)
                </span>
              )}
            </div>
          </dl>
        </li>
      ))}
    </ol>
  );
}

function describeClockRange(
  clockIn: string | null,
  clockOut: string | null,
  timezone: string,
): string {
  if (!clockIn) return "tidak ada absen";
  const inLabel = formatTimeInTz(clockIn, timezone);
  if (!clockOut) return `${inLabel} - belum pulang`;
  const outLabel = formatTimeInTz(clockOut, timezone);
  const minutes =
    (new Date(clockOut).getTime() - new Date(clockIn).getTime()) / 60000;
  return `${inLabel} - ${outLabel} (${formatDurationLabel(Math.round(minutes))})`;
}
