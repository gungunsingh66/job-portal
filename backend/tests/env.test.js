import { describe, it, expect } from "vitest";
import { validateEnv } from "../config/env.js";

const validBaseEnv = {
  NODE_ENV: "development",
  PORT: "5000",
  MONGODB_URI: "mongodb+srv://cluster.example.net/jobPortal",
  FRONTEND_URL: "http://localhost:5173",
  ACCESS_TOKEN_SECRET: "dev-access-secret",
  ACCESS_TOKEN_EXPIRY: "15min",
  REFRESH_TOKEN_SECRET: "dev-refresh-secret",
  REFRESH_TOKEN_EXPIRY: "7d",
};

describe("env validation", () => {
  it("accepts valid development environment without Cloudinary vars", () => {
    const parsed = validateEnv(validBaseEnv);
    expect(parsed.PORT).toBe(5000);
    expect(parsed.NODE_ENV).toBe("development");
  });

  it("accepts valid JWT duration formats and rejects malformed expiry strings", () => {
    for (const expiry of ["15m", "15min", "7d", "2h", "60", "30s"]) {
      const parsed = validateEnv({
        ...validBaseEnv,
        ACCESS_TOKEN_EXPIRY: expiry,
        REFRESH_TOKEN_EXPIRY: expiry,
      });
      expect(parsed.ACCESS_TOKEN_EXPIRY).toBe(expiry);
    }

    for (const badExpiry of ["15x", "15minutes_bad", "abc", "0m", "-5d", "0", ""]) {
      expect(() =>
        validateEnv({ ...validBaseEnv, ACCESS_TOKEN_EXPIRY: badExpiry }),
      ).toThrow(/ACCESS_TOKEN_EXPIRY/);

      expect(() =>
        validateEnv({ ...validBaseEnv, REFRESH_TOKEN_EXPIRY: badExpiry }),
      ).toThrow(/REFRESH_TOKEN_EXPIRY/);
    }
  });

  it("rejects missing JWT secrets or invalid FRONTEND_URL", () => {
    expect(() =>
      validateEnv({ ...validBaseEnv, ACCESS_TOKEN_SECRET: "" }),
    ).toThrow(/ACCESS_TOKEN_SECRET/);

    expect(() =>
      validateEnv({ ...validBaseEnv, REFRESH_TOKEN_SECRET: "" }),
    ).toThrow(/REFRESH_TOKEN_SECRET/);

    expect(() =>
      validateEnv({ ...validBaseEnv, FRONTEND_URL: "not-a-url" }),
    ).toThrow(/FRONTEND_URL/);
  });

  it("requires project and team slugs when ALLOW_VERCEL_PREVIEWS is true", () => {
    expect(() =>
      validateEnv({
        ...validBaseEnv,
        ALLOW_VERCEL_PREVIEWS: "true",
        VERCEL_PROJECT_SLUG: "job-portal",
      }),
    ).toThrow(/VERCEL_TEAM_SLUG/);

    expect(() =>
      validateEnv({
        ...validBaseEnv,
        ALLOW_VERCEL_PREVIEWS: "true",
        VERCEL_TEAM_SLUG: "my-team",
      }),
    ).toThrow(/VERCEL_PROJECT_SLUG/);

    const validPreviewEnv = validateEnv({
      ...validBaseEnv,
      ALLOW_VERCEL_PREVIEWS: "true",
      VERCEL_PROJECT_SLUG: "job-portal",
      VERCEL_TEAM_SLUG: "my-team",
    });
    expect(validPreviewEnv.VERCEL_TEAM_SLUG).toBe("my-team");
  });

  it("requires Cloudinary credentials in production", () => {
    expect(() =>
      validateEnv({ ...validBaseEnv, NODE_ENV: "production" }),
    ).toThrow(/CLOUDINARY_CLOUD_NAME/);

    const validProd = validateEnv({
      ...validBaseEnv,
      NODE_ENV: "production",
      CLOUDINARY_CLOUD_NAME: "cloud",
      CLOUDINARY_API_KEY: "key",
      CLOUDINARY_API_SECRET: "secret",
    });
    expect(validProd.NODE_ENV).toBe("production");
  });
});
