import { describe, expect, it } from "vitest";
import {
  buildAttendanceCsv,
  escapeCsvField,
  sanitizeCsvCell,
} from "@/lib/csv";

describe("sanitizeCsvCell (amankan rumus)", () => {
  it("memberi prefiks tanda kutip pada sel yang diawali =", () => {
    expect(sanitizeCsvCell("=cmd|/c calc")).toBe("'=cmd|/c calc");
  });

  it("memberi prefiks tanda kutip pada sel yang diawali +", () => {
    expect(sanitizeCsvCell("+1+1")).toBe("'+1+1");
  });

  it("memberi prefiks tanda kutip pada sel yang diawali -", () => {
    expect(sanitizeCsvCell("-2+3")).toBe("'-2+3");
  });

  it("memberi prefiks tanda kutip pada sel yang diawali @", () => {
    expect(sanitizeCsvCell("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("tidak mengubah sel biasa", () => {
    expect(sanitizeCsvCell("08.00")).toBe("08.00");
    expect(sanitizeCsvCell("2026-12-27")).toBe("2026-12-27");
    expect(sanitizeCsvCell("Budi")).toBe("Budi");
  });

  it("tidak mengubah sel kosong", () => {
    expect(sanitizeCsvCell("")).toBe("");
  });

  it("tidak memberi prefiks jika karakter berbahaya bukan di awal", () => {
    expect(sanitizeCsvCell("a=b")).toBe("a=b");
    expect(sanitizeCsvCell("Rp -5.000")).toBe("Rp -5.000");
  });
});

describe("escapeCsvField (escaping koma, kutip, newline)", () => {
  it("membungkus sel yang mengandung koma", () => {
    expect(escapeCsvField("a,b")).toBe('"a,b"');
  });

  it("menggandakan kutip ganda di dalam sel", () => {
    expect(escapeCsvField('a"b')).toBe('"a""b"');
  });

  it("membungkus sel yang mengandung newline", () => {
    expect(escapeCsvField("a\nb")).toBe('"a\nb"');
  });

  it("tidak membungkus sel biasa", () => {
    expect(escapeCsvField("plain")).toBe("plain");
  });

  it("menampilkan sel kosong apa adanya", () => {
    expect(escapeCsvField("")).toBe("");
  });
});

describe("buildAttendanceCsv", () => {
  it("menghasilkan BOM, header, baris, baris total, dan CRLF", () => {
    const csv = buildAttendanceCsv({
      headers: ["A", "B"],
      rows: [
        ["1", "2"],
        ["3", "4"],
      ],
      totalRow: ["Total", "6"],
    });
    expect(csv).toBe("\uFEFFA,B\r\n1,2\r\n3,4\r\nTotal,6\r\n");
  });

  it("menyaneitasi dan meng-escape setiap sel", () => {
    const csv = buildAttendanceCsv({
      headers: ["H1", "H2"],
      rows: [["=evil", "x,y"]],
    });
    expect(csv).toBe("\uFEFFH1,H2\r\n'=evil,\"x,y\"\r\n");
  });

  it("bekerja tanpa baris total", () => {
    const csv = buildAttendanceCsv({
      headers: ["H"],
      rows: [["a"]],
    });
    expect(csv).toBe("\uFEFFH\r\na\r\n");
  });

  it("bekerja tanpa baris data", () => {
    const csv = buildAttendanceCsv({
      headers: ["H1", "H2"],
      rows: [],
      totalRow: ["Total", "0 menit"],
    });
    expect(csv).toBe("\uFEFFH1,H2\r\nTotal,0 menit\r\n");
  });
});
