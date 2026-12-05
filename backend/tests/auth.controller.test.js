import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockFindById, mockJwtVerify } = vi.hoisted(() => ({
  mockFindById: vi.fn(),
  mockJwtVerify: vi.fn(),
}));

vi.mock("../models/user.model.js", () => ({
  default: {
    findById: mockFindById,
  },
}));

vi.mock("jsonwebtoken", () => ({
  default: {
    verify: mockJwtVerify,
  },
}));

vi.mock("../config/cloudinary.js", () => ({
  default: {},
}));

vi.mock("../models/application.model.js", () => ({
  default: {},
}));

import { getAuthSession } from "../controllers/auth.controller.js";

const createMockRes = () => {
  const cookies = {};
  const clearedCookies = [];
  const res = {
    statusCode: 200,
    body: null,
    cookies,
    clearedCookies,
    status(code) {
      this.statusCode = code;
      return this;
    },
    cookie(name, value) {
      cookies[name] = value;
      return this;
    },
    clearCookie(name) {
      clearedCookies.push(name);
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

describe("auth.controller getAuthSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ACCESS_TOKEN_SECRET = "access-secret";
    process.env.REFRESH_TOKEN_SECRET = "refresh-secret";
  });

  it("returns 200 authenticated:false immediately when no tokens exist", async () => {
    const req = {
      cookies: {},
      header: () => undefined,
    };
    const res = createMockRes();
    const next = vi.fn();

    await getAuthSession(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(mockJwtVerify).not.toHaveBeenCalled();
    expect(mockFindById).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toEqual({ authenticated: false, user: null });
  });

  it("returns active user when accessToken is valid", async () => {
    const fakeUser = { _id: "u1", name: "Alice", role: "jobseeker" };
    mockJwtVerify.mockReturnValue({ _id: "u1" });
    mockFindById.mockReturnValue({
      select: vi.fn().mockResolvedValue(fakeUser),
    });

    const req = {
      cookies: { accessToken: "valid-access" },
      header: () => undefined,
    };
    const res = createMockRes();
    const next = vi.fn();

    await getAuthSession(req, res, next);

    expect(res.statusCode).toBe(200);
    expect(res.body.data).toEqual({ authenticated: true, user: fakeUser });
  });

  it("refreshes session in one call when accessToken is expired and refreshToken matches", async () => {
    const userDoc = {
      _id: "u1",
      refreshToken: "valid-refresh",
      generateAccessToken: vi.fn(() => "new-access"),
      generateRefreshToken: vi.fn(() => "new-refresh"),
      save: vi.fn().mockResolvedValue(true),
    };
    const safeUser = { _id: "u1", name: "Alice", role: "jobseeker" };

    mockJwtVerify
      .mockImplementationOnce(() => {
        throw new Error("jwt expired");
      })
      .mockReturnValueOnce({ _id: "u1" });

    mockFindById
      .mockResolvedValueOnce(userDoc) // inside refresh check
      .mockResolvedValueOnce(userDoc) // inside generateAccessAndRefreshTokens
      .mockReturnValueOnce({
        select: vi.fn().mockResolvedValue(safeUser),
      });

    const req = {
      cookies: {
        accessToken: "expired-access",
        refreshToken: "valid-refresh",
      },
      header: () => undefined,
    };
    const res = createMockRes();
    const next = vi.fn();

    await getAuthSession(req, res, next);

    expect(res.statusCode).toBe(200);
    expect(res.cookies.accessToken).toBe("new-access");
    expect(res.cookies.refreshToken).toBe("new-refresh");
    expect(res.body.data).toEqual({ authenticated: true, user: safeUser });
  });

  it("clears stale cookies and returns authenticated:false when tokens are invalid", async () => {
    mockJwtVerify.mockImplementation(() => {
      throw new Error("invalid");
    });

    const req = {
      cookies: {
        accessToken: "bad-access",
        refreshToken: "bad-refresh",
      },
      header: () => undefined,
    };
    const res = createMockRes();
    const next = vi.fn();

    await getAuthSession(req, res, next);

    expect(res.statusCode).toBe(200);
    expect(res.clearedCookies).toEqual(["accessToken", "refreshToken"]);
    expect(res.body.data).toEqual({ authenticated: false, user: null });
  });
});
