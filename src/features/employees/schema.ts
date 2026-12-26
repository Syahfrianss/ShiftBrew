import * as z from "zod";
import type { EmploymentType } from "@/types/database";

export const employmentTypeOptions: { value: EmploymentType; label: string }[] = [
  { value: "full_time", label: "Penuh waktu" },
  { value: "part_time", label: "Paruh waktu" },
];

export const createEmployeeSchema = z.object({
  email: z.email("Email tidak valid.").trim().toLowerCase(),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(72, "Kata sandi maksimal 72 karakter."),
  full_name: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(100, "Nama maksimal 100 karakter."),
  outlet_id: z.string().uuid("Outlet tidak valid.").optional(),
  employment_type: z.enum(["full_time", "part_time"]).optional(),
  position: z
    .string()
    .trim()
    .max(100, "Jabatan maksimal 100 karakter.")
    .optional(),
});

export type CreateEmployeeValues = z.infer<typeof createEmployeeSchema>;

export type CreateEmployeeFieldErrors = {
  email?: string[];
  password?: string[];
  full_name?: string[];
  outlet_id?: string[];
  employment_type?: string[];
  position?: string[];
};

export type CreateEmployeeFormState = {
  ok?: boolean;
  errors?: CreateEmployeeFieldErrors;
  message?: string;
};

export const updateEmployeeSchema = z.object({
  id: z.string().uuid(),
  full_name: z
    .string()
    .trim()
    .min(1, "Nama wajib diisi.")
    .max(100, "Nama maksimal 100 karakter."),
  outlet_id: z.string().uuid("Outlet tidak valid.").nullable(),
  employment_type: z.enum(["full_time", "part_time"]).nullable(),
  position: z
    .string()
    .trim()
    .max(100, "Jabatan maksimal 100 karakter.")
    .nullable(),
});

export type UpdateEmployeeValues = z.infer<typeof updateEmployeeSchema>;

export type UpdateEmployeeFieldErrors = {
  full_name?: string[];
  outlet_id?: string[];
  employment_type?: string[];
  position?: string[];
};

export type UpdateEmployeeFormState = {
  ok?: boolean;
  errors?: UpdateEmployeeFieldErrors;
  message?: string;
};

export const setEmployeeActiveSchema = z.object({
  id: z.string().uuid(),
  is_active: z.boolean(),
});
