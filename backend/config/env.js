import { z } from "zod";
import { isValidDuration } from "../utils/cookieOptions.js";

const durationSchema = (name) =>
  z
    .string()
    .trim()
    .min(1, `${name} is required`)
    .refine((value) => isValidDuration(value), {
      message: `${name} must be a valid positive duration (e.g. 15m, 15min, 7d, 3600)`,
    });

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().positive().default(5000),
    MONGODB_URI: z.string().trim().min(1, "MONGODB_URI is required"),
    FRONTEND_URL: z
      .string()
      .trim()
      .url("FRONTEND_URL must be a valid URL"),
    CORS_ALLOWED_ORIGINS: z.string().optional().default(""),
    ALLOW_VERCEL_PREVIEWS: z
      .enum(["true", "false"])
      .optional()
      .default("false"),
    VERCEL_PROJECT_SLUG: z.string().trim().optional().default(""),
    VERCEL_TEAM_SLUG: z.string().trim().optional().default(""),
    ACCESS_TOKEN_SECRET: z
      .string()
      .trim()
      .min(1, "ACCESS_TOKEN_SECRET is required"),
    ACCESS_TOKEN_EXPIRY: durationSchema("ACCESS_TOKEN_EXPIRY"),
    REFRESH_TOKEN_SECRET: z
      .string()
      .trim()
      .min(1, "REFRESH_TOKEN_SECRET is required"),
    REFRESH_TOKEN_EXPIRY: durationSchema("REFRESH_TOKEN_EXPIRY"),
    CLOUDINARY_CLOUD_NAME: z.string().trim().optional().default(""),
    CLOUDINARY_API_KEY: z.string().trim().optional().default(""),
    CLOUDINARY_API_SECRET: z.string().trim().optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.ALLOW_VERCEL_PREVIEWS === "true") {
      if (!data.VERCEL_PROJECT_SLUG) {
        ctx.addIssue({
          code: "custom",
          path: ["VERCEL_PROJECT_SLUG"],
          message:
            "VERCEL_PROJECT_SLUG is required when ALLOW_VERCEL_PREVIEWS is true",
        });
      }
      if (!data.VERCEL_TEAM_SLUG) {
        ctx.addIssue({
          code: "custom",
          path: ["VERCEL_TEAM_SLUG"],
          message:
            "VERCEL_TEAM_SLUG is required when ALLOW_VERCEL_PREVIEWS is true",
        });
      }
    }

    if (data.NODE_ENV === "production") {
      if (!data.CLOUDINARY_CLOUD_NAME) {
        ctx.addIssue({
          code: "custom",
          path: ["CLOUDINARY_CLOUD_NAME"],
          message: "CLOUDINARY_CLOUD_NAME is required in production",
        });
      }
      if (!data.CLOUDINARY_API_KEY) {
        ctx.addIssue({
          code: "custom",
          path: ["CLOUDINARY_API_KEY"],
          message: "CLOUDINARY_API_KEY is required in production",
        });
      }
      if (!data.CLOUDINARY_API_SECRET) {
        ctx.addIssue({
          code: "custom",
          path: ["CLOUDINARY_API_SECRET"],
          message: "CLOUDINARY_API_SECRET is required in production",
        });
      }
    }
  });

export const validateEnv = (envSource = process.env) => {
  const result = envSchema.safeParse(envSource);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  return result.data;
};
