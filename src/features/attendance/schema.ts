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
