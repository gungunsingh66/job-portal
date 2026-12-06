import { describe, it, expect } from "vitest";
import {
  getAccessTokenCookieOptions,
  getClearCookieOptions,
  getRefreshTokenCookieOptions,
  isValidDuration,
  parseDurationToMs,
} from "../utils/cookieOptions.js";

describe("cookieOptions", () => {
  it("validates and parses JWT expiry strings into milliseconds accurately", () => {
    expect(isValidDuration("15min")).toBe(true);
    expect(isValidDuration("7d")).toBe(true);
    expect(isValidDuration("0d")).toBe(false);
    expect(isValidDuration("invalid")).toBe(false);

    expect(parseDurationToMs("15min", 0)).toBe(15 * 60 * 1000);
    expect(parseDurationToMs("15m", 0)).toBe(15 * 60 * 1000);
    expect(parseDurationToMs("7d", 0)).toBe(7 * 24 * 60 * 60 * 1000);
    expect(parseDurationToMs("2h", 0)).toBe(2 * 60 * 60 * 1000);
    expect(parseDurationToMs("60", 0)).toBe(60 * 1000);
  });

  it("configures development cookies securely with lax sameSite", () => {
    const env = {
      NODE_ENV: "development",
      ACCESS_TOKEN_EXPIRY: "15min",
      REFRESH_TOKEN_EXPIRY: "7d",
    };

    expect(getAccessTokenCookieOptions(env)).toEqual({
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
      maxAge: 15 * 60 * 1000,
    });

    expect(getRefreshTokenCookieOptions(env)).toEqual({
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    expect(getClearCookieOptions(env)).toEqual({
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
    });
  });

  it("configures production cookies with secure:true, sameSite:none, path:'/', and maxAge", () => {
    const env = {
      NODE_ENV: "production",
      ACCESS_TOKEN_EXPIRY: "15m",
      REFRESH_TOKEN_EXPIRY: "7d",
    };

    expect(getAccessTokenCookieOptions(env)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
      maxAge: 15 * 60 * 1000,
    });

    expect(getRefreshTokenCookieOptions(env)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    expect(getClearCookieOptions(env)).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
    });
  });

  it("throws instead of falling back on invalid expiry in production", () => {
    expect(() =>
      getAccessTokenCookieOptions({
        NODE_ENV: "production",
        ACCESS_TOKEN_EXPIRY: "bad-expiry",
      }),
    ).toThrow(/Invalid ACCESS_TOKEN_EXPIRY/);

    expect(() =>
      getRefreshTokenCookieOptions({
        NODE_ENV: "production",
        REFRESH_TOKEN_EXPIRY: "0d",
      }),
    ).toThrow(/Invalid REFRESH_TOKEN_EXPIRY/);
  });
});
