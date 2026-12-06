import { z } from "zod";

const jobTypes = ["Full-time", "Part-time", "Internship", "Contract"];
const experienceLevels = ["Fresher", "Junior", "Mid-Level", "Senior"];

const requirementsSchema = z
  .union([
    z.array(z.string().trim()).transform((arr) => arr.filter(Boolean)),
    z
      .string()
      .transform((str) =>
        str
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      ),
  ])
  .refine((items) => items.length > 0, {
    message: "At least one requirement is required",
  });

export const createJobSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Job title must be at least 2 characters")
    .max(120, "Job title cannot exceed 120 characters"),
  company: z
    .string()
    .trim()
    .min(1, "Company name is required")
    .max(120, "Company name cannot exceed 120 characters"),
  location: z
    .string()
    .trim()
    .min(1, "Location is required")
    .max(120, "Location cannot exceed 120 characters"),
  salary: z.coerce
    .number({ error: "Salary must be a valid number" })
    .refine((val) => Number.isFinite(val) && val >= 0, {
      message: "Salary must be a non-negative number",
    }),
  jobType: z.enum(jobTypes, {
    error: "Invalid job type",
  }),
  experienceLevel: z.enum(experienceLevels, {
    error: "Invalid experience level",
  }),
  description: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(10000, "Description is too long"),
  requirements: requirementsSchema,
});

export const updateJobSchema = createJobSchema.partial();
