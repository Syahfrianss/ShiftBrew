export type AttendanceStatus =
  | "scheduled"
  | "pending"
  | "absent"
  | "working"
  | "done"
  | "forgot_clockout";

export type AttendanceRef = {
  clockInAt: Date;
  clockOutAt: Date | null;
  lateMinutes: number;
};

export type ShiftWindow = {
  startsAt: Date;
  endsAt: Date;
};

export type AttendanceResult = {
  status: AttendanceStatus;
  isLate: boolean;
  lateMinutes: number;
};

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_MINUTE = 60 * 1000;
export const CLOCK_IN_WINDOW_MINUTES = 60;
export const CLOCK_OUT_GRACE_HOURS = 6;

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  scheduled: "Terjadwal",
  pending: "Belum datang",
  absent: "Tidak hadir",
  working: "Sedang bekerja",
  done: "Selesai",
  forgot_clockout: "Lupa absen pulang",
};

export function attendanceStatusLabel(status: AttendanceStatus): string {
  return STATUS_LABELS[status];
}

export function isLateStatus(lateMinutes: number): boolean {
  return lateMinutes > 0;
}

export function computeAttendanceStatus(
  shift: ShiftWindow,
  attendance: AttendanceRef | null,
  now: Date,
): AttendanceResult {
  if (!attendance) {
    if (now.getTime() < shift.startsAt.getTime()) {
      return { status: "scheduled", isLate: false, lateMinutes: 0 };
    }
    if (now.getTime() < shift.endsAt.getTime()) {
      return { status: "pending", isLate: false, lateMinutes: 0 };
    }
    return { status: "absent", isLate: false, lateMinutes: 0 };
  }

  const lateMinutes = attendance.lateMinutes;
  const isLate = isLateStatus(lateMinutes);

  if (attendance.clockOutAt === null) {
    const graceEnd =
      shift.endsAt.getTime() + CLOCK_OUT_GRACE_HOURS * MS_PER_HOUR;
    if (now.getTime() > graceEnd) {
      return { status: "forgot_clockout", isLate, lateMinutes };
    }
    return { status: "working", isLate, lateMinutes };
  }

  return { status: "done", isLate, lateMinutes };
}

export function canClockInNow(
  shift: ShiftWindow,
  attendance: AttendanceRef | null,
  now: Date,
): boolean {
  if (attendance) return false;
  const openAt =
    shift.startsAt.getTime() - CLOCK_IN_WINDOW_MINUTES * MS_PER_MINUTE;
  return now.getTime() >= openAt && now.getTime() < shift.endsAt.getTime();
}

export function canClockOutNow(
  shift: ShiftWindow,
  attendance: AttendanceRef | null,
  now: Date,
): boolean {
  if (!attendance || attendance.clockOutAt !== null) return false;
  const closeAt =
    shift.endsAt.getTime() + CLOCK_OUT_GRACE_HOURS * MS_PER_HOUR;
  return now.getTime() <= closeAt;
}
