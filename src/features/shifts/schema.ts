import * as z from "zod";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const shiftFormSchema = z
  .object({
    id: z.string().uuid().optional(),
    employee_id: z.string().uuid("Karyawan wajib dipilih."),
    outlet_id: z.string().uuid("Outlet wajib dipilih."),
    date: z
      .string()
      .trim()
      .min(1, "Tanggal wajib diisi.")
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
    start_time: z
      .string()
      .trim()
      .min(1, "Jam mulai wajib diisi.")
      .regex(timeRegex, "Jam mulai tidak valid."),
    end_time: z
      .string()
      .trim()
      .min(1, "Jam selesai wajib diisi.")
      .regex(timeRegex, "Jam selesai tidak valid."),
    note: z
      .string()
      .trim()
      .max(255, "Catatan maksimal 255 karakter.")
      .optional(),
  })
  .refine((data) => data.start_time !== data.end_time, {
    path: ["end_time"],
    message: "Jam selesai tidak boleh sama dengan jam mulai.",
  });

export type ShiftFormValues = z.infer<typeof shiftFormSchema>;

export type ShiftFieldErrors = {
  employee_id?: string[];
  outlet_id?: string[];
  date?: string[];
  start_time?: string[];
  end_time?: string[];
  note?: string[];
};

export type ShiftFormState = {
  ok?: boolean;
  errors?: ShiftFieldErrors;
  message?: string;
};

export type CancelShiftState = {
  ok?: boolean;
  message?: string;
};

export const cancelShiftSchema = z.object({
  id: z.string().uuid(),
});
