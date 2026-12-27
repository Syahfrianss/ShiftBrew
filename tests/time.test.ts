import { describe, expect, it } from "vitest";
import {
  buildShiftInstants,
  combineDateTime,
  endOfWeekInTz,
  formatTimeInTz,
  formatWeekRange,
  isShiftTooLong,
  shiftDurationMinutes,
  startOfWeekInTz,
  todayInTz,
  MAX_SHIFT_MINUTES,
} from "@/lib/time";

const JAKARTA = "Asia/Jakarta";
const MAKASSAR = "Asia/Makassar";

describe("combineDateTime (konversi zona waktu)", () => {
  it("menghasilkan UTC yang benar untuk waktu lokal Jakarta (UTC+7)", () => {
    const instant = combineDateTime("2026-12-27", "08:00", JAKARTA);
    expect(instant.toISOString()).toBe("2026-12-27T01:00:00.000Z");
  });

  it("menghasilkan UTC yang berbeda untuk zona Makassar (UTC+8) dengan jam lokal sama", () => {
    const jakarta = combineDateTime("2026-12-27", "08:00", JAKARTA);
    const makassar = combineDateTime("2026-12-27", "08:00", MAKASSAR);
    expect(jakarta.toISOString()).toBe("2026-12-27T01:00:00.000Z");
    expect(makassar.toISOString()).toBe("2026-12-27T00:00:00.000Z");
    expect(makassar.getTime() - jakarta.getTime()).toBe(-60 * 60 * 1000);
  });

  it("menangani pergantian hari di zona waktu outlet, bukan UTC", () => {
    const instant = combineDateTime("2026-12-27", "23:30", JAKARTA);
    expect(instant.toISOString()).toBe("2026-12-27T16:30:00.000Z");
  });
});

describe("buildShiftInstants (shift lewat tengah malam)", () => {
  it("shift 18.00 - 01.00 berakhir keesokan hari", () => {
    const result = buildShiftInstants("2026-12-27", "18:00", "01:00", JAKARTA);
    expect("error" in result).toBe(false);
    if ("error" in result) return;
    expect(result.startsAt.toISOString()).toBe("2026-12-27T11:00:00.000Z");
    expect(result.endsAt.toISOString()).toBe("2026-12-27T18:00:00.000Z");
  });

  it("shift 08.00 - 16.00 berakhir di hari yang sama", () => {
    const result = buildShiftInstants("2026-12-27", "08:00", "16:00", JAKARTA);
    expect("error" in result).toBe(false);
    if ("error" in result) return;
    expect(result.startsAt.toISOString()).toBe("2026-12-27T01:00:00.000Z");
    expect(result.endsAt.toISOString()).toBe("2026-12-27T09:00:00.000Z");
  });

  it("jam selesai sama dengan jam mulai ditolak", () => {
    const result = buildShiftInstants("2026-12-27", "08:00", "08:00", JAKARTA);
    expect("error" in result).toBe(true);
    expect(result).toEqual({ error: "equal" });
  });

  it("shift lewat tengah malam dengan zona Makassar", () => {
    const result = buildShiftInstants("2026-12-27", "22:00", "06:00", MAKASSAR);
    expect("error" in result).toBe(false);
    if ("error" in result) return;
    expect(result.startsAt.toISOString()).toBe("2026-12-27T14:00:00.000Z");
    expect(result.endsAt.toISOString()).toBe("2026-12-27T22:00:00.000Z");
  });
});

describe("validasi durasi shift", () => {
  it("durasi 16 jam tepat diperbolehkan", () => {
    const result = buildShiftInstants("2026-12-27", "08:00", "00:00", JAKARTA);
    expect("error" in result).toBe(false);
    if ("error" in result) return;
    expect(shiftDurationMinutes(result.startsAt, result.endsAt)).toBe(
      MAX_SHIFT_MINUTES,
    );
    expect(isShiftTooLong(result.startsAt, result.endsAt)).toBe(false);
  });

  it("durasi lebih dari 16 jam ditolak", () => {
    const result = buildShiftInstants("2026-12-27", "07:00", "00:00", JAKARTA);
    expect("error" in result).toBe(false);
    if ("error" in result) return;
    expect(shiftDurationMinutes(result.startsAt, result.endsAt)).toBe(17 * 60);
    expect(isShiftTooLong(result.startsAt, result.endsAt)).toBe(true);
  });
});

describe("formatTimeInTz (tampilan per zona)", () => {
  it("menampilkan jam sesuai zona Jakarta", () => {
    const instant = "2026-12-27T01:00:00.000Z";
    expect(formatTimeInTz(instant, JAKARTA)).toBe("08.00");
  });

  it("menampilkan jam sesuai zona Makassar", () => {
    const instant = "2026-12-27T01:00:00.000Z";
    expect(formatTimeInTz(instant, MAKASSAR)).toBe("09.00");
  });
});

describe("startOfWeekInTz / endOfWeekInTz", () => {
  it("mengembalikan Senin sebagai awal minggu di Jakarta", () => {
    const wednesday = "2026-12-30T03:00:00.000Z";
    const monday = startOfWeekInTz(wednesday, JAKARTA);
    expect(monday.toISOString()).toBe("2026-12-27T17:00:00.000Z");
  });

  it("akhir minggu adalah Ahad 23:59 di zona outlet", () => {
    const wednesday = "2026-12-30T03:00:00.000Z";
    const sunday = endOfWeekInTz(wednesday, JAKARTA);
    expect(sunday.toISOString()).toBe("2027-01-03T16:59:00.000Z");
  });
});

describe("formatWeekRange", () => {
  it("menghasilkan rentang dalam bahasa Indonesia untuk minggu di satu bulan", () => {
    const wednesday = "2026-01-14T03:00:00.000Z";
    expect(formatWeekRange(wednesday, JAKARTA)).toBe("12 - 18 Januari 2026");
  });

  it("menghasilkan rentang antar bulan dan antar tahun", () => {
    const wednesday = "2026-12-30T03:00:00.000Z";
    expect(formatWeekRange(wednesday, JAKARTA)).toBe("28 Des - 03 Jan 2027");
  });
});

describe("todayInTz", () => {
  it("mengembalikan tanggal hari ini di zona outlet", () => {
    const fixed = new Date("2026-12-27T20:00:00.000Z");
    expect(todayInTz(JAKARTA, fixed)).toBe("2026-12-28");
    expect(todayInTz(MAKASSAR, fixed)).toBe("2026-12-28");
  });

  it("menangani batas pergantian hari antara UTC dan zona outlet", () => {
    const earlyUtc = new Date("2026-12-27T16:30:00.000Z");
    expect(todayInTz(JAKARTA, earlyUtc)).toBe("2026-12-27");
    const lateUtc = new Date("2026-12-27T17:30:00.000Z");
    expect(todayInTz(JAKARTA, lateUtc)).toBe("2026-12-28");
  });
});
