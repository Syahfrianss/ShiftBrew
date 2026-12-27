import { describe, expect, it } from "vitest";
import {
  attendanceStatusLabel,
  canClockInNow,
  canClockOutNow,
  computeAttendanceStatus,
  isLateStatus,
  CLOCK_IN_WINDOW_MINUTES,
  CLOCK_OUT_GRACE_HOURS,
  type AttendanceRef,
  type ShiftWindow,
} from "@/lib/attendance-status";

const SHIFT_START = new Date("2026-12-27T01:00:00.000Z");
const SHIFT_END = new Date("2026-12-27T09:00:00.000Z");
const SHIFT: ShiftWindow = { startsAt: SHIFT_START, endsAt: SHIFT_END };

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_MINUTE = 60 * 1000;

function onTimeAttendance(clockOutAt: Date | null = null): AttendanceRef {
  return {
    clockInAt: SHIFT_START,
    clockOutAt,
    lateMinutes: 0,
  };
}

function lateAttendance(lateMinutes: number, clockOutAt: Date | null = null): AttendanceRef {
  return {
    clockInAt: new Date(SHIFT_START.getTime() + lateMinutes * MS_PER_MINUTE),
    clockOutAt,
    lateMinutes,
  };
}

describe("computeAttendanceStatus (tanpa absensi)", () => {
  it("Terjadwal saat shift belum mulai", () => {
    const now = new Date(SHIFT_START.getTime() - 10 * MS_PER_MINUTE);
    const result = computeAttendanceStatus(SHIFT, null, now);
    expect(result.status).toBe("scheduled");
    expect(result.isLate).toBe(false);
  });

  it("Belum datang saat shift sedang berjalan", () => {
    const now = new Date(SHIFT_START.getTime() + 30 * MS_PER_MINUTE);
    const result = computeAttendanceStatus(SHIFT, null, now);
    expect(result.status).toBe("pending");
  });

  it("Tidak hadir saat shift sudah selesai tanpa absensi", () => {
    const now = new Date(SHIFT_END.getTime() + 10 * MS_PER_MINUTE);
    const result = computeAttendanceStatus(SHIFT, null, now);
    expect(result.status).toBe("absent");
  });

  it("batas tepat di awal shift masuknya Terjadwal ke Belum datang", () => {
    expect(computeAttendanceStatus(SHIFT, null, SHIFT_START).status).toBe(
      "pending",
    );
  });

  it("batas tepat di akhir shift masuknya Belum datang ke Tidak hadir", () => {
    expect(computeAttendanceStatus(SHIFT, null, SHIFT_END).status).toBe(
      "absent",
    );
  });
});

describe("computeAttendanceStatus (dengan absensi)", () => {
  it("Sedang bekerja saat sudah masuk dan belum pulang dalam jendela shift", () => {
    const now = new Date(SHIFT_START.getTime() + 2 * MS_PER_HOUR);
    const result = computeAttendanceStatus(SHIFT, onTimeAttendance(), now);
    expect(result.status).toBe("working");
    expect(result.isLate).toBe(false);
  });

  it("Sedang bekerja masih berlaku sampai 6 jam setelah akhir shift", () => {
    const now = new Date(
      SHIFT_END.getTime() + CLOCK_OUT_GRACE_HOURS * MS_PER_HOUR,
    );
    const result = computeAttendanceStatus(SHIFT, onTimeAttendance(), now);
    expect(result.status).toBe("working");
  });

  it("Lupa absen pulang setelah lewat 6 jam dari akhir shift", () => {
    const now = new Date(
      SHIFT_END.getTime() + (CLOCK_OUT_GRACE_HOURS * MS_PER_HOUR + MS_PER_MINUTE),
    );
    const result = computeAttendanceStatus(SHIFT, onTimeAttendance(), now);
    expect(result.status).toBe("forgot_clockout");
  });

  it("Selesai saat sudah masuk dan pulang", () => {
    const now = new Date(SHIFT_END.getTime() + 30 * MS_PER_MINUTE);
    const result = computeAttendanceStatus(
      SHIFT,
      onTimeAttendance(SHIFT_END),
      now,
    );
    expect(result.status).toBe("done");
    expect(result.isLate).toBe(false);
  });

  it("penanda terlambat ikut pada status Sedang bekerja", () => {
    const now = new Date(SHIFT_START.getTime() + MS_PER_HOUR);
    const result = computeAttendanceStatus(SHIFT, lateAttendance(15), now);
    expect(result.status).toBe("working");
    expect(result.isLate).toBe(true);
    expect(result.lateMinutes).toBe(15);
  });

  it("penanda terlambat ikut pada status Selesai", () => {
    const now = new Date(SHIFT_END.getTime() + MS_PER_HOUR);
    const result = computeAttendanceStatus(
      SHIFT,
      lateAttendance(15, SHIFT_END),
      now,
    );
    expect(result.status).toBe("done");
    expect(result.isLate).toBe(true);
  });

  it("terlambat 0 menit tidak dianggap telat", () => {
    expect(isLateStatus(0)).toBe(false);
    expect(isLateStatus(1)).toBe(true);
  });
});

describe("attendanceStatusLabel", () => {
  it("menerjemahkan tiap status ke bahasa Indonesia", () => {
    expect(attendanceStatusLabel("scheduled")).toBe("Terjadwal");
    expect(attendanceStatusLabel("pending")).toBe("Belum datang");
    expect(attendanceStatusLabel("absent")).toBe("Tidak hadir");
    expect(attendanceStatusLabel("working")).toBe("Sedang bekerja");
    expect(attendanceStatusLabel("done")).toBe("Selesai");
    expect(attendanceStatusLabel("forgot_clockout")).toBe(
      "Lupa absen pulang",
    );
  });
});

describe("canClockInNow (jendela absen masuk)", () => {
  it("dibuka 60 menit sebelum shift mulai", () => {
    const now = new Date(SHIFT_START.getTime() - 30 * MS_PER_MINUTE);
    expect(canClockInNow(SHIFT, null, now)).toBe(true);
  });

  it("tepat 60 menit sebelum mulai masih bisa", () => {
    const now = new Date(SHIFT_START.getTime() - CLOCK_IN_WINDOW_MINUTES * MS_PER_MINUTE);
    expect(canClockInNow(SHIFT, null, now)).toBe(true);
  });

  it("lebih awal dari 60 menit ditolak", () => {
    const now = new Date(
      SHIFT_START.getTime() - (CLOCK_IN_WINDOW_MINUTES + 1) * MS_PER_MINUTE,
    );
    expect(canClockInNow(SHIFT, null, now)).toBe(false);
  });

  it("setelah shift selesai ditolak", () => {
    const now = new Date(SHIFT_END.getTime() + MS_PER_MINUTE);
    expect(canClockInNow(SHIFT, null, now)).toBe(false);
  });

  it("ditolak jika sudah ada absensi (cegah absen dobel)", () => {
    const now = new Date(SHIFT_START.getTime() + MS_PER_HOUR);
    expect(canClockInNow(SHIFT, onTimeAttendance(), now)).toBe(false);
  });
});

describe("canClockOutNow (jendela absen pulang)", () => {
  it("bisa selama belum pulang dan dalam 6 jam setelah akhir shift", () => {
    const now = new Date(SHIFT_END.getTime() + 2 * MS_PER_HOUR);
    expect(canClockOutNow(SHIFT, onTimeAttendance(), now)).toBe(true);
  });

  it("masih bisa tepat di batas 6 jam setelah akhir shift", () => {
    const now = new Date(SHIFT_END.getTime() + CLOCK_OUT_GRACE_HOURS * MS_PER_HOUR);
    expect(canClockOutNow(SHIFT, onTimeAttendance(), now)).toBe(true);
  });

  it("ditolak setelah lewat 6 jam dari akhir shift", () => {
    const now = new Date(
      SHIFT_END.getTime() + (CLOCK_OUT_GRACE_HOURS * MS_PER_HOUR + MS_PER_MINUTE),
    );
    expect(canClockOutNow(SHIFT, onTimeAttendance(), now)).toBe(false);
  });

  it("ditolak jika sudah absen pulang", () => {
    const now = new Date(SHIFT_END.getTime() + MS_PER_MINUTE);
    expect(canClockOutNow(SHIFT, onTimeAttendance(SHIFT_END), now)).toBe(false);
  });

  it("ditolak jika belum absen masuk", () => {
    const now = new Date(SHIFT_START.getTime() + MS_PER_HOUR);
    expect(canClockOutNow(SHIFT, null, now)).toBe(false);
  });
});
