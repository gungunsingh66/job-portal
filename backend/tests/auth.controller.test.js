import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  mockFindById,
  mockFindOne,
  mockCreate,
  mockJwtVerify,
  mockApplicationFindOne,
  mockCloudinaryDestroy,
  mockCloudinaryUploadStream,
} = vi.hoisted(() => ({
  mockFindById: vi.fn(),
  mockFindOne: vi.fn(),
  mockCreate: vi.fn(),
  mockJwtVerify: vi.fn(),
  mockApplicationFindOne: vi.fn(),
  mockCloudinaryDestroy: vi.fn(),
  mockCloudinaryUploadStream: vi.fn(),
}));

vi.mock("../models/user.model.js", () => ({
  default: {
    findById: mockFindById,
    findOne: mockFindOne,
    create: mockCreate,
  },
}));

vi.mock("jsonwebtoken", () => ({
  default: {
    verify: mockJwtVerify,
  },
}));

vi.mock("../config/cloudinary.js", () => ({
  default: {
    uploader: {
      destroy: mockCloudinaryDestroy,
      upload_stream: mockCloudinaryUploadStream,
    },
  },
}));

vi.mock("../models/application.model.js", () => ({
  default: {
    findOne: mockApplicationFindOne,
  },
}));

import {
  getAuthSession,
  loginUser,
  refreshAccessToken,
  registerUser,
  removeResume,
  uploadResume,
} from "../controllers/auth.controller.js";

const createMockRes = () => {
  const cookies = {};
  const cookieOptionsLog = {};
  const clearedCookies = [];
  const res = {
    statusCode: 200,
    body: null,
    cookies,
    cookieOptionsLog,
    clearedCookies,
    status(code) {
      this.statusCode = code;
      return this;
    },
    cookie(name, value, options) {
      cookies[name] = value;
      cookieOptionsLog[name] = options;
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

describe("auth.controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ACCESS_TOKEN_SECRET = "access-secret";
    process.env.REFRESH_TOKEN_SECRET = "refresh-secret";
    process.env.ACCESS_TOKEN_EXPIRY = "15min";
    process.env.REFRESH_TOKEN_EXPIRY = "7d";
  });

  it("getAuthSession returns 200 authenticated:false immediately when no tokens exist", async () => {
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

  it("getAuthSession returns active user when accessToken is valid", async () => {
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

  it("getAuthSession refreshes session in one call when accessToken is expired and refreshToken matches", async () => {
    const userDoc = {
      _id: "u1",
      name: "Alice",
      role: "jobseeker",
      password: "hashed-password",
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

    mockFindById.mockResolvedValueOnce(userDoc);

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

    expect(mockFindById).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBe(200);
    expect(res.cookies.accessToken).toBe("new-access");
    expect(res.cookies.refreshToken).toBe("new-refresh");
    expect(res.body.data.authenticated).toBe(true);
    expect(res.body.data.user).toMatchObject(safeUser);
    expect(res.body.data.user).not.toHaveProperty("password");
    expect(res.body.data.user).not.toHaveProperty("refreshToken");
  });

  it("getAuthSession clears stale cookies when tokens are invalid", async () => {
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

  it("registerUser creates user without issuing auth cookies or extra findById round-trip", async () => {
    mockFindOne.mockResolvedValueOnce(null);
    mockCreate.mockResolvedValueOnce({
      _id: "u-new",
      name: "Alice",
      email: "alice@example.com",
      role: "jobseeker",
      password: "hashed-password",
      refreshToken: undefined,
    });
    const createdUser = {
      _id: "u-new",
      name: "Alice",
      email: "alice@example.com",
      role: "jobseeker",
    };

    const req = {
      body: {
        name: "Alice",
        email: "alice@example.com",
        password: "secret",
        role: "jobseeker",
      },
    };
    const res = createMockRes();
    const next = vi.fn();

    await registerUser(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(mockFindById).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(201);
    expect(res.cookies).toEqual({});
    expect(res.body.data).toEqual({ user: createdUser });
  });

  it("loginUser authenticates and strips sensitive fields without extra findById queries", async () => {
    const userDoc = {
      _id: "u1",
      name: "Alice",
      email: "alice@example.com",
      role: "jobseeker",
      password: "hashed-password",
      refreshToken: "old-refresh",
      isPasswordCorrect: vi.fn().mockResolvedValue(true),
      generateAccessToken: vi.fn(() => "access-1"),
      generateRefreshToken: vi.fn(() => "refresh-1"),
      save: vi.fn().mockResolvedValue(true),
      toObject() {
        return {
          _id: this._id,
          name: this.name,
          email: this.email,
          role: this.role,
          password: this.password,
          refreshToken: this.refreshToken,
        };
      },
    };
    mockFindOne.mockResolvedValueOnce(userDoc);

    const res = createMockRes();
    const next = vi.fn();

    await loginUser(
      { body: { email: "alice@example.com", password: "secret" } },
      res,
      next,
    );

    expect(next).not.toHaveBeenCalled();
    expect(mockFindById).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(200);
    expect(res.cookies).toEqual({
      accessToken: "access-1",
      refreshToken: "refresh-1",
    });
    expect(res.body.data.user).toEqual({
      _id: "u1",
      name: "Alice",
      email: "alice@example.com",
      role: "jobseeker",
    });
  });

  it("refreshAccessToken rotates tokens using a single User.findById query", async () => {
    const userDoc = {
      _id: "u1",
      refreshToken: "valid-refresh",
      generateAccessToken: vi.fn(() => "rotated-access"),
      generateRefreshToken: vi.fn(() => "rotated-refresh"),
      save: vi.fn().mockResolvedValue(true),
    };
    mockJwtVerify.mockReturnValueOnce({ _id: "u1" });
    mockFindById.mockResolvedValueOnce(userDoc);

    const res = createMockRes();
    const next = vi.fn();

    await refreshAccessToken(
      { cookies: { refreshToken: "valid-refresh" } },
      res,
      next,
    );

    expect(next).not.toHaveBeenCalled();
    expect(mockFindById).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBe(200);
    expect(res.cookies).toEqual({
      accessToken: "rotated-access",
      refreshToken: "rotated-refresh",
    });
  });

  it("loginUser returns identical 401 generic error for unknown email and wrong password", async () => {
    mockFindOne.mockResolvedValueOnce(null);
    const nextUnknown = vi.fn();
    await loginUser(
      { body: { email: "nobody@example.com", password: "secret" } },
      createMockRes(),
      nextUnknown,
    );

    mockFindOne.mockResolvedValueOnce({
      _id: "u1",
      isPasswordCorrect: vi.fn().mockResolvedValue(false),
    });
    const nextWrongPass = vi.fn();
    await loginUser(
      { body: { email: "user@example.com", password: "wrong" } },
      createMockRes(),
      nextWrongPass,
    );

    expect(nextUnknown.mock.calls[0][0].statusCode).toBe(401);
    expect(nextWrongPass.mock.calls[0][0].statusCode).toBe(401);
    expect(nextUnknown.mock.calls[0][0].message).toBe(
      "Invalid email or password",
    );
    expect(nextWrongPass.mock.calls[0][0].message).toBe(
      "Invalid email or password",
    );
  });

  it("refreshAccessToken returns 401 when req.body is undefined and no cookie exists", async () => {
    const req = { cookies: undefined, body: undefined };
    const res = createMockRes();
    const next = vi.fn();

    await refreshAccessToken(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0].statusCode).toBe(401);
    expect(next.mock.calls[0][0].message).toBe("Refresh token is required");
  });

  it("removeResume keeps Cloudinary file if referenced by an application and deletes if unused", async () => {
    const userDocUsed = {
      _id: "u1",
      resume: { url: "https://cdn/cv-used.pdf", publicId: "resumes/cv-used" },
      save: vi.fn().mockResolvedValue(true),
    };
    mockFindById.mockResolvedValueOnce(userDocUsed);
    mockApplicationFindOne.mockResolvedValueOnce({ _id: "app1" });

    const resUsed = createMockRes();
    await removeResume({ user: { _id: "u1" } }, resUsed, vi.fn());

    expect(mockCloudinaryDestroy).not.toHaveBeenCalled();
    expect(userDocUsed.resume).toBeUndefined();
    expect(resUsed.statusCode).toBe(200);

    const userDocUnused = {
      _id: "u1",
      resume: { url: "https://cdn/cv-free.pdf", publicId: "resumes/cv-free" },
      save: vi.fn().mockResolvedValue(true),
    };
    mockFindById.mockResolvedValueOnce(userDocUnused);
    mockApplicationFindOne.mockResolvedValueOnce(null);
    mockCloudinaryDestroy.mockResolvedValueOnce({ result: "ok" });

    const resFree = createMockRes();
    await removeResume({ user: { _id: "u1" } }, resFree, vi.fn());

    expect(mockCloudinaryDestroy).toHaveBeenCalledWith("resumes/cv-free", {
      resource_type: "image",
    });
    expect(resFree.statusCode).toBe(200);
  });

  it("uploadResume cleans up previous unused Cloudinary resume before saving the new one", async () => {
    const userDoc = {
      _id: "u1",
      resume: { url: "https://cdn/old.pdf", publicId: "resumes/old" },
      save: vi.fn().mockResolvedValue(true),
    };
    mockFindById.mockResolvedValueOnce(userDoc);
    mockApplicationFindOne.mockResolvedValueOnce(null);
    mockCloudinaryDestroy.mockResolvedValueOnce({ result: "ok" });
    mockCloudinaryUploadStream.mockImplementationOnce((_opts, cb) => ({
      end: () =>
        cb(null, {
          secure_url: "https://cdn/new.pdf",
          public_id: "resumes/new",
        }),
    }));

    const res = createMockRes();
    const next = vi.fn();
    await uploadResume(
      { user: { _id: "u1" }, file: { buffer: Buffer.from("%PDF-1.4") } },
      res,
      next,
    );

    expect(next).not.toHaveBeenCalled();
    expect(mockCloudinaryDestroy).toHaveBeenCalledWith("resumes/old", {
      resource_type: "image",
    });
    expect(userDoc.resume).toEqual({
      url: "https://cdn/new.pdf",
      publicId: "resumes/new",
    });
    expect(res.statusCode).toBe(200);
  });
});
