import * as z from "zod";

export const timezoneOptions = [
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
] as const;

export type TimezoneOption = (typeof timezoneOptions)[number];

export const outletFormSchema = z.object({
  id: z.string().uuid().optional(),
  name: z
    .string()
    .trim()
    .min(1, "Nama outlet wajib diisi.")
    .max(100, "Nama outlet maksimal 100 karakter."),
  address: z
    .string()
    .trim()
    .max(255, "Alamat maksimal 255 karakter.")
    .optional(),
  latitude: z.coerce
    .number({ message: "Latitude wajib diisi." })
    .min(-90, "Latitude minimal -90.")
    .max(90, "Latitude maksimal 90."),
  longitude: z.coerce
    .number({ message: "Longitude wajib diisi." })
    .min(-180, "Longitude minimal -180.")
    .max(180, "Longitude maksimal 180."),
  radius_m: z.coerce
    .number({ message: "Radius wajib diisi." })
    .int("Radius harus bilangan bulat.")
    .min(1, "Radius minimal 1 meter.")
    .max(100000, "Radius maksimal 100.000 meter."),
  timezone: z.enum(timezoneOptions, { message: "Zona waktu tidak valid." }),
  late_tolerance_min: z.coerce
    .number({ message: "Toleransi wajib diisi." })
    .int("Toleransi harus bilangan bulat.")
    .min(0, "Toleransi minimal 0 menit.")
    .max(120, "Toleransi maksimal 120 menit."),
  accuracy_threshold_m: z.coerce
    .number({ message: "Batas akurasi wajib diisi." })
    .int("Batas akurasi harus bilangan bulat.")
    .min(1, "Batas akurasi minimal 1 meter.")
    .max(50000, "Batas akurasi maksimal 50.000 meter."),
});

export type OutletFormValues = z.infer<typeof outletFormSchema>;

export type OutletFieldErrors = {
  name?: string[];
  address?: string[];
  latitude?: string[];
  longitude?: string[];
  radius_m?: string[];
  timezone?: string[];
  late_tolerance_min?: string[];
  accuracy_threshold_m?: string[];
};

export type OutletFormState = {
  ok?: boolean;
  errors?: OutletFieldErrors;
  message?: string;
};
