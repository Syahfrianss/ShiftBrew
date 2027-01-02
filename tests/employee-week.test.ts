import { describe, expect, it } from "vitest";
import { listWeekShiftsForDisplay } from "@/lib/employee-week";
import type { EmployeeShift } from "@/features/shifts/queries";

function makeShift(overrides: Partial<EmployeeShift> = {}): EmployeeShift {
  return {
    id: "shift-1",
    work_date: "2026-12-27",
    starts_at: "2026-12-27T01:00:00.000Z",
    ends_at: "2026-12-27T09:00:00.000Z",
    outlet_name: "Outlet A",
    outlet_timezone: "Asia/Jakarta",
    note: null,
    cancelled_at: null,
    ...overrides,
  };
}

describe("listWeekShiftsForDisplay", () => {
  it("memuat shift hari ini (bukan mengecualikannya)", () => {
    const today = "2026-12-27";
    const shifts = [makeShift({ id: "today-1", work_date: today })];
    const result = listWeekShiftsForDisplay(shifts);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("today-1");
  });

  it("memuat semua shift Senin-Minggu termasuk hari ini", () => {
    const shifts = [
      makeShift({ id: "mon", work_date: "2026-12-21" }),
      makeShift({ id: "tue", work_date: "2026-12-22" }),
      makeShift({ id: "today", work_date: "2026-12-27" }),
    ];
    const result = listWeekShiftsForDisplay(shifts);
    expect(result.map((s) => s.id)).toEqual(["mon", "tue", "today"]);
  });

  it("membuang shift yang dibatalkan", () => {
    const shifts = [
      makeShift({ id: "active", cancelled_at: null }),
      makeShift({ id: "cancelled", cancelled_at: "2026-12-27T00:00:00.000Z" }),
    ];
    const result = listWeekShiftsForDisplay(shifts);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("active");
  });

  it("mengembalikan array kosong saat tidak ada shift", () => {
    expect(listWeekShiftsForDisplay([])).toEqual([]);
  });
});
