import { describe, expect, it } from "vitest";
import {
  accumulateDashboardBucket,
  belongsToDashboardToday,
  emptyDashboardBuckets,
  computeAttendanceStatus,
  type AttendanceRef,
  type AttendanceResult,
  type DashboardShiftInput,
  type ShiftWindow,
} from "@/lib/attendance-status";

const TODAY = "2026-12-27";
const YESTERDAY = "2026-12-26";
const TWO_DAYS_AGO = "2026-12-25";
const TOMORROW = "2026-12-28";

const MS_PER_HOUR = 60 * 60 * 1000;

function shiftWindow(startIso: string, endIso: string): ShiftWindow {
  return { startsAt: new Date(startIso), endsAt: new Date(endIso) };
}

function attendance(
  clockInIso: string,
  clockOutIso: string | null,
  lateMinutes = 0,
): AttendanceRef {
  return {
    clockInAt: new Date(clockInIso),
    clockOutAt: clockOutIso ? new Date(clockOutIso) : null,
    lateMinutes,
  };
}

const NOW = new Date("2026-12-27T03:00:00.000Z");

describe("belongsToDashboardToday", () => {
  it("shift hari ini yang sudah mulai tampil", () => {
    const input: DashboardShiftInput = {
      workDate: TODAY,
      shift: shiftWindow("2026-12-27T01:00:00.000Z", "2026-12-27T09:00:00.000Z"),
      attendance: null,
    };
    expect(belongsToDashboardToday(input, NOW, TODAY, YESTERDAY)).toBe(true);
  });

  it("shift hari ini yang belum mulai tidak tampil (terjadwal)", () => {
    const input: DashboardShiftInput = {
      workDate: TODAY,
      shift: shiftWindow("2026-12-27T10:00:00.000Z", "2026-12-27T18:00:00.000Z"),
      attendance: null,
    };
    expect(belongsToDashboardToday(input, NOW, TODAY, YESTERDAY)).toBe(false);
  });

  it("shift kemarin tanpa absensi tidak tampil", () => {
    const input: DashboardShiftInput = {
      workDate: YESTERDAY,
      shift: shiftWindow("2026-12-26T01:00:00.000Z", "2026-12-26T09:00:00.000Z"),
      attendance: null,
    };
    expect(belongsToDashboardToday(input, NOW, TODAY, YESTERDAY)).toBe(false);
  });

  it("shift malam kemarin yang masih bekerja tampil", () => {
    const input: DashboardShiftInput = {
      workDate: YESTERDAY,
      shift: shiftWindow("2026-12-26T14:00:00.000Z", "2026-12-27T05:00:00.000Z"),
      attendance: attendance("2026-12-26T14:05:00.000Z", null),
    };
    expect(belongsToDashboardToday(input, NOW, TODAY, YESTERDAY)).toBe(true);
  });

  it("shift kemarin yang sudah absen pulang tidak tampil", () => {
    const input: DashboardShiftInput = {
      workDate: YESTERDAY,
      shift: shiftWindow("2026-12-26T14:00:00.000Z", "2026-12-26T22:00:00.000Z"),
      attendance: attendance("2026-12-26T14:05:00.000Z", "2026-12-26T22:10:00.000Z"),
    };
    expect(belongsToDashboardToday(input, NOW, TODAY, YESTERDAY)).toBe(false);
  });

  it("shift dua hari lalu yang belum absen pulang tidak tampil", () => {
    const input: DashboardShiftInput = {
      workDate: TWO_DAYS_AGO,
      shift: shiftWindow("2026-12-25T14:00:00.000Z", "2026-12-26T05:00:00.000Z"),
      attendance: attendance("2026-12-25T14:05:00.000Z", null),
    };
    expect(belongsToDashboardToday(input, NOW, TODAY, YESTERDAY)).toBe(false);
  });

  it("shift besok tidak tampil", () => {
    const input: DashboardShiftInput = {
      workDate: TOMORROW,
      shift: shiftWindow("2026-12-28T01:00:00.000Z", "2026-12-28T09:00:00.000Z"),
      attendance: null,
    };
    expect(belongsToDashboardToday(input, NOW, TODAY, YESTERDAY)).toBe(false);
  });

  it("tepat di batas mulai shift hari ini tampil", () => {
    const input: DashboardShiftInput = {
      workDate: TODAY,
      shift: shiftWindow("2026-12-27T03:00:00.000Z", "2026-12-27T11:00:00.000Z"),
      attendance: null,
    };
    expect(belongsToDashboardToday(input, NOW, TODAY, YESTERDAY)).toBe(true);
  });
});

describe("accumulateDashboardBucket", () => {
  function resultOf(
    window: ShiftWindow,
    att: AttendanceRef | null,
    now: Date,
  ): AttendanceResult {
    return computeAttendanceStatus(window, att, now);
  }

  it("menghitung lima kategori dengan aman dari nol", () => {
    const buckets = emptyDashboardBuckets();
    const window = shiftWindow("2026-12-27T01:00:00.000Z", "2026-12-27T09:00:00.000Z");

    accumulateDashboardBucket(
      buckets,
      resultOf(window, null, new Date("2026-12-27T03:00:00.000Z")),
    );
    accumulateDashboardBucket(
      buckets,
      resultOf(
        window,
        attendance("2026-12-27T01:00:00.000Z", null),
        new Date("2026-12-27T03:00:00.000Z"),
      ),
    );
    accumulateDashboardBucket(
      buckets,
      resultOf(
        window,
        attendance("2026-12-27T01:05:00.000Z", "2026-12-27T09:00:00.000Z", 5),
        new Date("2026-12-27T10:00:00.000Z"),
      ),
    );
    accumulateDashboardBucket(
      buckets,
      resultOf(window, null, new Date("2026-12-27T10:00:00.000Z")),
    );

    expect(buckets).toEqual({
      pending: 1,
      working: 1,
      late: 1,
      done: 1,
      absent: 1,
    });
  });

  it("lupa absen pulang masuk ke sedang bekerja", () => {
    const buckets = emptyDashboardBuckets();
    const window = shiftWindow("2026-12-27T01:00:00.000Z", "2026-12-27T09:00:00.000Z");
    const now = new Date(
      Date.parse("2026-12-27T09:00:00.000Z") + 7 * MS_PER_HOUR,
    );
    accumulateDashboardBucket(
      buckets,
      resultOf(window, attendance("2026-12-27T01:00:00.000Z", null), now),
    );
    expect(buckets.working).toBe(1);
    expect(buckets.done).toBe(0);
  });

  it("terlambat dihitung terpisah dari status", () => {
    const buckets = emptyDashboardBuckets();
    const window = shiftWindow("2026-12-27T01:00:00.000Z", "2026-12-27T09:00:00.000Z");
    accumulateDashboardBucket(
      buckets,
      resultOf(
        window,
        attendance("2026-12-27T01:20:00.000Z", null, 20),
        new Date("2026-12-27T03:00:00.000Z"),
      ),
    );
    expect(buckets.working).toBe(1);
    expect(buckets.late).toBe(1);
  });
});
