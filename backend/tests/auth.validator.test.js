import { describe, it, expect } from "vitest";
import { loginSchema, registerSchema } from "../validators/auth.validator.js";

describe("auth.validator schemas", () => {
  it("reports consistent 6-character minimum error message on register and login", () => {
    const regResult = registerSchema.safeParse({
      name: "Alice",
      email: "alice@example.com",
      password: "123",
      role: "jobseeker",
    });

    expect(regResult.success).toBe(false);
    expect(regResult.error.issues[0].message).toBe(
      "Password must be at least 6 characters",
    );

    const loginResult = loginSchema.safeParse({
      email: "alice@example.com",
      password: "123",
    });

    expect(loginResult.success).toBe(false);
    expect(loginResult.error.issues[0].message).toBe(
      "Password must be at least 6 characters",
    );
  });

  it("accepts 6-character passwords and valid roles", () => {
    const regResult = registerSchema.safeParse({
      name: "Alice",
      email: "alice@example.com",
      password: "secret",
      role: "recruiter",
    });

    expect(regResult.success).toBe(true);
  });
});
