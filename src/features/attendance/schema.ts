import * as z from "zod";

export const attendanceActionSchema = z.object({
  action: z.enum(["in", "out"]),
  latitude: z.number().finite(),
  longitude: z.number().finite(),
  accuracy: z.number().finite().nonnegative(),
});

export type AttendanceActionInput = z.infer<typeof attendanceActionSchema>;

export type AttendanceSubmitState = {
  ok?: boolean;
  message?: string;
};

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const correctionFormSchema = z.object({
  shift_id: z.string().uuid("Shift tidak valid."),
  in_date: z
    .string()
    .trim()
    .min(1, "Tanggal masuk wajib diisi.")
    .regex(dateRegex, "Tanggal masuk tidak valid."),
  in_time: z
    .string()
    .trim()
    .min(1, "Jam masuk wajib diisi.")
    .regex(timeRegex, "Jam masuk tidak valid."),
  out_date: z
    .string()
    .trim()
    .min(1, "Tanggal pulang wajib diisi.")
    .regex(dateRegex, "Tanggal pulang tidak valid."),
  out_time: z
    .string()
    .trim()
    .min(1, "Jam pulang wajib diisi.")
    .regex(timeRegex, "Jam pulang tidak valid."),
  reason: z
    .string()
    .trim()
    .min(1, "Alasan wajib diisi.")
    .max(500, "Alasan maksimal 500 karakter."),
});

export type CorrectionFormValues = z.infer<typeof correctionFormSchema>;

export type CorrectionFieldErrors = {
  in_date?: string[];
  in_time?: string[];
  out_date?: string[];
  out_time?: string[];
  reason?: string[];
};

export type CorrectionFormState = {
  ok?: boolean;
  errors?: CorrectionFieldErrors;
  message?: string;
};

