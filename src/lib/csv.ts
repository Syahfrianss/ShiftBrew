const CSV_BOM = "\uFEFF";
const CSV_LINE_END = "\r\n";
const DANGEROUS_PREFIXES = new Set(["=", "+", "-", "@"]);

export function sanitizeCsvCell(value: string): string {
  if (value.length === 0) return value;
  if (DANGEROUS_PREFIXES.has(value[0])) {
    return `'${value}`;
  }
  return value;
}

export function escapeCsvField(value: string): string {
  if (value === "") return "";
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function buildCsvLine(fields: string[]): string {
  return fields.map((field) => escapeCsvField(sanitizeCsvCell(field))).join(",");
}

export type BuildAttendanceCsvOptions = {
  headers: string[];
  rows: string[][];
  totalRow?: string[];
};

export function buildAttendanceCsv(options: BuildAttendanceCsvOptions): string {
  const { headers, rows, totalRow } = options;
  const lines: string[] = [buildCsvLine(headers)];
  for (const row of rows) {
    lines.push(buildCsvLine(row));
  }
  if (totalRow) {
    lines.push(buildCsvLine(totalRow));
  }
  return `${CSV_BOM}${lines.join(CSV_LINE_END)}${CSV_LINE_END}`;
}
