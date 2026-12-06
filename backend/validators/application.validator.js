import { z } from "zod";

export const applyForJobSchema = z.object({
  coverLetter: z
    .string()
    .trim()
    .max(5000, "Cover letter cannot exceed 5000 characters")
    .optional()
    .default(""),
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum(["Pending", "Reviewed", "Accepted", "Rejected"], {
    error: "Invalid application status",
  }),
});
