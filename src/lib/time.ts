import { addDays, addMonths, differenceInMinutes, endOfMonth, format, parse, startOfMonth } from "date-fns";
import { id as idLocale } from "date-fns/locale/id";
import { tz } from "@date-fns/tz";

export const MAX_SHIFT_HOURS = 16;
export const MAX_SHIFT_MINUTES = MAX_SHIFT_HOURS * 60;

const TIMEZONE_FALLBACK = "Asia/Jakarta";

export type ShiftInstants = {
  startsAt: Date;
  endsAt: Date;
};

export type BuildShiftResult =
  | ShiftInstants
  | { error: "equal" };

function tzFor(timezone: string) {
  return tz(timezone || TIMEZONE_FALLBACK);
}

function parseInTz(
  dateString: string,
  formatString: string,
  timezone: string,
): Date {
  const parsed = parse(dateString, formatString, new Date(), {
    in: tzFor(timezone),
  });
  return new Date(parsed.getTime());
}

export function combineDateTime(
  date: string,
  time: string,
  timezone: string,
): Date {
  return parseInTz(`${date} ${time}`, "yyyy-MM-dd HH:mm", timezone);
}

export function buildShiftInstants(
  date: string,
  startTime: string,
  endTime: string,
  timezone: string,
): BuildShiftResult {
  if (startTime === endTime) {
    return { error: "equal" };
  }

  const startsAt = combineDateTime(date, startTime, timezone);
  const endDate = endTime < startTime ? addDays(startsAt, 1) : startsAt;
  const endsTimeOnEndDate = format(endDate, "yyyy-MM-dd", { in: tzFor(timezone) });
  const endsAt = combineDateTime(endsTimeOnEndDate, endTime, timezone);

  return { startsAt, endsAt };
}

export function shiftDurationMinutes(startsAt: Date, endsAt: Date): number {
  return differenceInMinutes(endsAt, startsAt);
}

export function isShiftTooLong(startsAt: Date, endsAt: Date): boolean {
  return shiftDurationMinutes(startsAt, endsAt) > MAX_SHIFT_MINUTES;
}

export function formatTimeInTz(instant: string | Date, timezone: string): string {
  return format(new Date(instant), "HH.mm", { in: tzFor(timezone), locale: idLocale });
}

export function formatShortDateInTz(
  instant: string | Date,
  timezone: string,
): string {
  return format(new Date(instant), "EEEE, dd MMM", {
    in: tzFor(timezone),
    locale: idLocale,
  });
}

export function formatDateLabel(
  dateString: string,
  timezone: string,
): string {
  const parsed = parseInTz(dateString, "yyyy-MM-dd", timezone);
  return format(parsed, "EEEE, dd MMM", {
    in: tzFor(timezone),
    locale: idLocale,
  });
}

export function formatLongDateInTz(
  instant: string | Date,
  timezone: string,
): string {
  return format(new Date(instant), "EEEE, dd MMMM yyyy", {
    in: tzFor(timezone),
    locale: idLocale,
  });
}

export function formatDateTimeInTz(
  instant: string | Date,
  timezone: string,
): string {
  return format(new Date(instant), "dd MMM yyyy, HH.mm", {
    in: tzFor(timezone),
    locale: idLocale,
  });
}

export function toIsoInTz(instant: string | Date, timezone: string): string {
  const parsed = new Date(instant);
  const rebuilt = parseInTz(
    format(parsed, "yyyy-MM-dd", { in: tzFor(timezone) }),
    "yyyy-MM-dd",
    timezone,
  );
  return format(rebuilt, "yyyy-MM-dd");
}

export function toTimeInputInTz(
  instant: string | Date,
  timezone: string,
): string {
  return format(new Date(instant), "HH:mm", { in: tzFor(timezone) });
}

export function startOfWeekInTz(reference: string | Date, timezone: string): Date {
  const tzDate = new Date(reference);
  const isoDay = Number(format(tzDate, "i", { in: tzFor(timezone) }));
  const monday = addDays(tzDate, -(isoDay - 1));
  const mondayStr = format(monday, "yyyy-MM-dd", { in: tzFor(timezone) });
  return parseInTz(mondayStr, "yyyy-MM-dd", timezone);
}

export function endOfWeekInTz(reference: string | Date, timezone: string): Date {
  const monday = startOfWeekInTz(reference, timezone);
  const sunday = addDays(monday, 6);
  const sundayStr = format(sunday, "yyyy-MM-dd", { in: tzFor(timezone) });
  const end = parseInTz(`${sundayStr} 23:59`, "yyyy-MM-dd HH:mm", timezone);
  return end;
}

export function formatWeekRange(
  reference: string | Date,
  timezone: string,
): string {
  const monday = startOfWeekInTz(reference, timezone);
  const sunday = addDays(monday, 6);
  const sameMonth =
    format(monday, "MM", { in: tzFor(timezone) }) ===
    format(sunday, "MM", { in: tzFor(timezone) });
  const sameYear =
    format(monday, "yyyy", { in: tzFor(timezone) }) ===
    format(sunday, "yyyy", { in: tzFor(timezone) });

  if (sameMonth && sameYear) {
    return `${format(monday, "dd", { in: tzFor(timezone), locale: idLocale })} - ${format(sunday, "dd MMMM yyyy", { in: tzFor(timezone), locale: idLocale })}`;
  }
  return `${format(monday, "dd MMM", { in: tzFor(timezone), locale: idLocale })} - ${format(sunday, "dd MMM yyyy", { in: tzFor(timezone), locale: idLocale })}`;
}

export function todayInTz(timezone: string, reference: Date = new Date()): string {
  return format(reference, "yyyy-MM-dd", { in: tzFor(timezone) });
}

export function yesterdayInTz(timezone: string, reference: Date = new Date()): string {
  const today = todayInTz(timezone, reference);
  const parsed = parseInTz(today, "yyyy-MM-dd", timezone);
  const yesterday = addDays(parsed, -1);
  return format(yesterday, "yyyy-MM-dd", { in: tzFor(timezone) });
}

export function formatDurationLabel(totalMinutes: number): string {
  if (totalMinutes <= 0) return "0 menit";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} menit`;
  if (minutes === 0) return `${hours} jam`;
  return `${hours} jam ${minutes} menit`;
}

export function startOfMonthInTz(reference: string | Date, timezone: string): Date {
  return startOfMonth(new Date(reference), { in: tzFor(timezone) });
}

export function endOfMonthInTz(reference: string | Date, timezone: string): Date {
  return endOfMonth(new Date(reference), { in: tzFor(timezone) });
}

export function formatMonthLabel(reference: string | Date, timezone: string): string {
  return format(new Date(reference), "MMMM yyyy", {
    in: tzFor(timezone),
    locale: idLocale,
  });
}

export function toMonthKey(reference: string | Date, timezone: string): string {
  return format(new Date(reference), "yyyy-MM", { in: tzFor(timezone) });
}

const MONTH_KEY_REGEX = /^\d{4}-\d{2}$/;

export function isValidMonthKey(value: string): boolean {
  if (!MONTH_KEY_REGEX.test(value)) return false;
  const [, month] = value.split("-").map(Number);
  return month >= 1 && month <= 12;
}

export function addMonthsToMonthKey(monthKey: string, amount: number): string {
  const [year, month] = monthKey.split("-").map(Number);
  const base = new Date(year, month - 1, 1);
  const shifted = addMonths(base, amount);
  return format(shifted, "yyyy-MM");
}

export function monthKeyToStartDate(monthKey: string, timezone: string): Date {
  return parseInTz(`${monthKey}-01`, "yyyy-MM-dd", timezone);
}

export function monthRangeIso(monthKey: string, timezone: string): { start: string; end: string } {
  const start = monthKeyToStartDate(monthKey, timezone);
  const end = endOfMonthInTz(start, timezone);
  return { start: toIsoInTz(start, timezone), end: toIsoInTz(end, timezone) };
}
