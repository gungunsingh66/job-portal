import { describe, it, expect, vi, beforeEach } from "vitest";
import { PassThrough } from "node:stream";
import http from "node:http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

const {
  mockUserFindById,
  mockUserFindOne,
  mockJobFindById,
  mockJobFind,
  mockJobCount,
  mockJobDistinct,
} = vi.hoisted(() => ({
  mockUserFindById: vi.fn(),
  mockUserFindOne: vi.fn(),
  mockJobFindById: vi.fn(),
  mockJobFind: vi.fn(),
  mockJobCount: vi.fn(),
  mockJobDistinct: vi.fn(),
}));

vi.mock("../models/user.model.js", () => ({
  default: {
    findById: mockUserFindById,
    findOne: mockUserFindOne,
  },
}));

vi.mock("../models/job.model.js", () => ({
  default: {
    findById: mockJobFindById,
    find: mockJobFind,
    countDocuments: mockJobCount,
    distinct: mockJobDistinct,
  },
}));

vi.mock("../models/application.model.js", () => ({
  default: {
    findOne: vi.fn(),
    find: vi.fn(),
    findById: vi.fn(),
  },
}));

vi.mock("../config/cloudinary.js", () => ({
  default: { uploader: { upload_stream: vi.fn(), destroy: vi.fn() } },
}));

import { createApp } from "../app.js";

const invokeApp = (
  app,
  { method = "GET", url = "/", headers = {}, body = null, rawBuffer = null } = {},
) =>
  new Promise((resolve, reject) => {
    const socket = new PassThrough();
    socket.remoteAddress = "127.0.0.1";

    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
    );

    let payloadBuffer = rawBuffer;
    if (!payloadBuffer && body !== null) {
      payloadBuffer = Buffer.from(JSON.stringify(body));
      if (!req.headers["content-type"]) {
        req.headers["content-type"] = "application/json";
      }
    }
    if (payloadBuffer && !req.headers["content-length"]) {
      req.headers["content-length"] = String(payloadBuffer.length);
    }

    const res = new http.ServerResponse(req);
    const chunks = [];

    res.write = (chunk) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      return true;
    };

    res.end = (chunk) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      res.finished = true;
      const text = Buffer.concat(chunks).toString("utf8");
      let parsedBody = text;
      try {
        parsedBody = text ? JSON.parse(text) : null;
      } catch {
        // Non-JSON response
      }

      resolve({
        status: res.statusCode,
        headers: res.getHeaders(),
        body: parsedBody,
      });
    };

    app(req, res, (err) => {
      if (err) reject(err);
    });

    if (payloadBuffer) {
      req.push(payloadBuffer);
    }
    req.push(null);
  });

const testEnv = {
  NODE_ENV: "test",
  FRONTEND_URL: "https://job-portal-self-beta.vercel.app",
  CORS_ALLOWED_ORIGINS: "http://localhost:5173",
  ALLOW_VERCEL_PREVIEWS: "true",
  VERCEL_PROJECT_SLUG: "job-portal",
  VERCEL_TEAM_SLUG: "verifiedteam",
  ACCESS_TOKEN_SECRET: "test-access-secret",
  REFRESH_TOKEN_SECRET: "test-refresh-secret",
};

describe("Backend security integration", () => {
  let app;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ACCESS_TOKEN_SECRET = testEnv.ACCESS_TOKEN_SECRET;
    process.env.REFRESH_TOKEN_SECRET = testEnv.REFRESH_TOKEN_SECRET;
    app = createApp(testEnv);
  });

  it("applies Helmet security headers and removes X-Powered-By", async () => {
    const res = await invokeApp(app, { url: "/api/v1/auth/session" });
    expect(res.status).toBe(200);
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("enforces strict CORS allowlist and team-scoped Vercel preview rules", async () => {
    const prodRes = await invokeApp(app, {
      url: "/api/v1/auth/session",
      headers: { Origin: "https://job-portal-self-beta.vercel.app" },
    });
    expect(prodRes.status).toBe(200);
    expect(prodRes.headers["access-control-allow-origin"]).toBe(
      "https://job-portal-self-beta.vercel.app",
    );
    expect(prodRes.headers["access-control-allow-credentials"]).toBe("true");

    const localRes = await invokeApp(app, {
      url: "/api/v1/auth/session",
      headers: { Origin: "http://localhost:5173" },
    });
    expect(localRes.status).toBe(200);
    expect(localRes.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173",
    );

    const trustedPreview = await invokeApp(app, {
      url: "/api/v1/auth/session",
      headers: { Origin: "https://job-portal-git-fix-verifiedteam.vercel.app" },
    });
    expect(trustedPreview.status).toBe(200);
    expect(trustedPreview.headers["access-control-allow-origin"]).toBe(
      "https://job-portal-git-fix-verifiedteam.vercel.app",
    );

    const otherTeamPreview = await invokeApp(app, {
      url: "/api/v1/auth/session",
      headers: { Origin: "https://job-portal-git-fix-otherteam.vercel.app" },
    });
    expect(otherTeamPreview.status).toBe(403);
    expect(otherTeamPreview.headers["access-control-allow-origin"]).toBeUndefined();

    const evilRes = await invokeApp(app, {
      url: "/api/v1/auth/session",
      headers: { Origin: "https://evil-app.vercel.app" },
    });
    expect(evilRes.status).toBe(403);
    expect(evilRes.headers["access-control-allow-origin"]).toBeUndefined();

    const preflightRes = await invokeApp(app, {
      method: "OPTIONS",
      url: "/api/v1/auth/login",
      headers: {
        Origin: "https://job-portal-self-beta.vercel.app",
        "Access-Control-Request-Method": "POST",
      },
    });
    expect(preflightRes.status).toBe(204);
    expect(preflightRes.headers["access-control-allow-origin"]).toBe(
      "https://job-portal-self-beta.vercel.app",
    );

    // Preview origins must be rejected when ALLOW_VERCEL_PREVIEWS is false
    const noPreviewApp = createApp({
      ...testEnv,
      ALLOW_VERCEL_PREVIEWS: "false",
    });
    const blockedPreview = await invokeApp(noPreviewApp, {
      url: "/api/v1/auth/session",
      headers: { Origin: "https://job-portal-git-fix-verifiedteam.vercel.app" },
    });
    expect(blockedPreview.status).toBe(403);
    expect(blockedPreview.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("enforces login, register, refresh-token, and upload-resume rate limits", async () => {
    mockUserFindOne.mockResolvedValue(null);

    for (let i = 0; i < 10; i++) {
      const res = await invokeApp(app, {
        method: "POST",
        url: "/api/v1/auth/login",
        headers: { "X-Forwarded-For": "198.51.100.77" },
        body: { email: "user@example.com", password: "wrongpassword" },
      });
      expect(res.status).toBe(401);
    }
    const loginBlocked = await invokeApp(app, {
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { "X-Forwarded-For": "198.51.100.77" },
      body: { email: "user@example.com", password: "wrongpassword" },
    });
    expect(loginBlocked.status).toBe(429);

    mockUserFindOne.mockResolvedValue({ _id: "existing" });
    for (let i = 0; i < 5; i++) {
      const res = await invokeApp(app, {
        method: "POST",
        url: "/api/v1/auth/register",
        headers: { "X-Forwarded-For": "198.51.100.66" },
        body: {
          name: "Alice",
          email: "alice@example.com",
          password: "secret",
          role: "jobseeker",
        },
      });
      expect(res.status).toBe(409);
    }
    const registerBlocked = await invokeApp(app, {
      method: "POST",
      url: "/api/v1/auth/register",
      headers: { "X-Forwarded-For": "198.51.100.66" },
      body: {
        name: "Alice",
        email: "alice@example.com",
        password: "secret",
        role: "jobseeker",
      },
    });
    expect(registerBlocked.status).toBe(429);

    for (let i = 0; i < 30; i++) {
      const res = await invokeApp(app, {
        method: "POST",
        url: "/api/v1/auth/refresh-token",
        headers: { "X-Forwarded-For": "198.51.100.55" },
      });
      expect(res.status).toBe(401);
    }
    const refreshBlocked = await invokeApp(app, {
      method: "POST",
      url: "/api/v1/auth/refresh-token",
      headers: { "X-Forwarded-For": "198.51.100.55" },
    });
    expect(refreshBlocked.status).toBe(429);
    expect(refreshBlocked.body.message).toMatch(/Too many token refresh/i);

    const token = jwt.sign(
      { _id: "u1", role: "jobseeker" },
      testEnv.ACCESS_TOKEN_SECRET,
    );
    for (let i = 0; i < 10; i++) {
      mockUserFindById.mockReturnValueOnce({
        select: vi.fn().mockResolvedValue({ _id: "u1", role: "jobseeker" }),
      });
      const res = await invokeApp(app, {
        method: "POST",
        url: "/api/v1/auth/upload-resume",
        headers: {
          "X-Forwarded-For": "198.51.100.44",
          Cookie: `accessToken=${token}`,
        },
      });
      expect(res.status).toBe(400);
    }
    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "u1", role: "jobseeker" }),
    });
    const uploadBlocked = await invokeApp(app, {
      method: "POST",
      url: "/api/v1/auth/upload-resume",
      headers: {
        "X-Forwarded-For": "198.51.100.44",
        Cookie: `accessToken=${token}`,
      },
    });
    expect(uploadBlocked.status).toBe(429);
    expect(uploadBlocked.body.message).toMatch(/Too many resume upload/i);
  });

  it("enforces job update/delete authorization and jobseeker status role guard", async () => {
    const jobseekerToken = jwt.sign(
      { _id: "u1", role: "jobseeker" },
      testEnv.ACCESS_TOKEN_SECRET,
    );
    const otherRecruiterToken = jwt.sign(
      { _id: "r-other", role: "recruiter" },
      testEnv.ACCESS_TOKEN_SECRET,
    );
    const ownerRecruiterToken = jwt.sign(
      { _id: "r-owner", role: "recruiter" },
      testEnv.ACCESS_TOKEN_SECRET,
    );
    const validJobId = new mongoose.Types.ObjectId().toString();

    // Jobseeker cannot update or delete a job (403)
    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "u1", role: "jobseeker" }),
    });
    const updateAsSeeker = await invokeApp(app, {
      method: "PUT",
      url: `/api/v1/jobs/${validJobId}`,
      headers: { Cookie: `accessToken=${jobseekerToken}` },
      body: { title: "Updated Title" },
    });
    expect(updateAsSeeker.status).toBe(403);

    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "u1", role: "jobseeker" }),
    });
    const deleteAsSeeker = await invokeApp(app, {
      method: "DELETE",
      url: `/api/v1/jobs/${validJobId}`,
      headers: { Cookie: `accessToken=${jobseekerToken}` },
    });
    expect(deleteAsSeeker.status).toBe(403);

    // Non-owner recruiter receives 403 on update
    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "r-other", role: "recruiter" }),
    });
    mockJobFindById.mockResolvedValueOnce({
      _id: validJobId,
      recruiter: "r-owner",
    });
    const updateAsOtherRecruiter = await invokeApp(app, {
      method: "PUT",
      url: `/api/v1/jobs/${validJobId}`,
      headers: { Cookie: `accessToken=${otherRecruiterToken}` },
      body: { title: "Hijacked Title" },
    });
    expect(updateAsOtherRecruiter.status).toBe(403);

    // Owning recruiter can update their job
    const saveMock = vi.fn().mockResolvedValue({
      _id: validJobId,
      recruiter: "r-owner",
      title: "Updated React Engineer",
    });
    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "r-owner", role: "recruiter" }),
    });
    mockJobFindById.mockResolvedValueOnce({
      _id: validJobId,
      recruiter: "r-owner",
      title: "React Engineer",
      company: "Acme",
      location: "Delhi",
      salary: 900000,
      jobType: "Full-time",
      experienceLevel: "Junior",
      description: "Build UI",
      requirements: ["React"],
      save: saveMock,
    });
    const updateAsOwner = await invokeApp(app, {
      method: "PUT",
      url: `/api/v1/jobs/${validJobId}`,
      headers: { Cookie: `accessToken=${ownerRecruiterToken}` },
      body: { title: "Updated React Engineer" },
    });
    expect(updateAsOwner.status).toBe(200);
    expect(saveMock).toHaveBeenCalledTimes(1);

    // Recruiter cannot query jobseeker application status route
    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "r-owner", role: "recruiter" }),
    });
    const statusAsRecruiter = await invokeApp(app, {
      method: "GET",
      url: `/api/v1/applications/${validJobId}/status`,
      headers: { Cookie: `accessToken=${ownerRecruiterToken}` },
    });
    expect(statusAsRecruiter.status).toBe(403);
  });

  it("enforces 16kb JSON payload limit with 413 and no stack trace", async () => {
    const oversizedPayload = {
      email: "user@example.com",
      password: "a".repeat(20 * 1024),
    };

    const res = await invokeApp(app, {
      method: "POST",
      url: "/api/v1/auth/login",
      headers: { "X-Forwarded-For": "198.51.100.33" },
      body: oversizedPayload,
    });

    expect(res.status).toBe(413);
    expect(res.body.success).toBe(false);
    expect(res.body.stack).toBeUndefined();
  });

  it("validates job and application bodies via Zod middleware", async () => {
    const recruiterToken = jwt.sign(
      { _id: "r1", role: "recruiter" },
      testEnv.ACCESS_TOKEN_SECRET,
    );
    const jobseekerToken = jwt.sign(
      { _id: "u1", role: "jobseeker" },
      testEnv.ACCESS_TOKEN_SECRET,
    );
    const validId = new mongoose.Types.ObjectId().toString();

    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "r1", role: "recruiter" }),
    });
    const badCreateJob = await invokeApp(app, {
      method: "POST",
      url: "/api/v1/jobs/create",
      headers: { Cookie: `accessToken=${recruiterToken}` },
      body: { title: "A", salary: -5 },
    });
    expect(badCreateJob.status).toBe(400);
    expect(badCreateJob.body.message).toBe("Validation failed");

    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "r1", role: "recruiter" }),
    });
    const badUpdateJob = await invokeApp(app, {
      method: "PUT",
      url: `/api/v1/jobs/${validId}`,
      headers: { Cookie: `accessToken=${recruiterToken}` },
      body: { salary: -100 },
    });
    expect(badUpdateJob.status).toBe(400);
    expect(badUpdateJob.body.message).toBe("Validation failed");

    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "u1", role: "jobseeker" }),
    });
    const badApply = await invokeApp(app, {
      method: "POST",
      url: `/api/v1/applications/${validId}/apply`,
      headers: { Cookie: `accessToken=${jobseekerToken}` },
      body: { coverLetter: "x".repeat(5001) },
    });
    expect(badApply.status).toBe(400);
    expect(badApply.body.message).toBe("Validation failed");

    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "r1", role: "recruiter" }),
    });
    const badStatus = await invokeApp(app, {
      method: "PATCH",
      url: `/api/v1/applications/${validId}/status`,
      headers: { Cookie: `accessToken=${recruiterToken}` },
      body: { status: "Hired" },
    });
    expect(badStatus.status).toBe(400);
    expect(badStatus.body.message).toBe("Validation failed");
  });

  it("returns 400 on invalid MongoDB ObjectIds instead of 500", async () => {
    const recruiterToken = jwt.sign(
      { _id: "r1", role: "recruiter" },
      testEnv.ACCESS_TOKEN_SECRET,
    );

    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "r1", role: "recruiter" }),
    });
    const res = await invokeApp(app, {
      method: "DELETE",
      url: "/api/v1/jobs/not-an-object-id",
      headers: { Cookie: `accessToken=${recruiterToken}` },
    });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid job ID");
  });

  it("normalizes Multer invalid file type and oversized file errors", async () => {
    const token = jwt.sign(
      { _id: "u1", role: "jobseeker" },
      testEnv.ACCESS_TOKEN_SECRET,
    );
    const boundary = "----TestBoundary7MA4YWxkTrZu0gW";

    const buildMultipart = (filename, contentType, contentBuffer) => {
      const head = Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="resume"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`,
      );
      const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
      return Buffer.concat([head, contentBuffer, tail]);
    };

    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "u1", role: "jobseeker" }),
    });
    const badType = await invokeApp(app, {
      method: "POST",
      url: "/api/v1/auth/upload-resume",
      headers: {
        "X-Forwarded-For": "198.51.100.88",
        Cookie: `accessToken=${token}`,
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
      },
      rawBuffer: buildMultipart("notes.txt", "text/plain", Buffer.from("hello")),
    });
    expect(badType.status).toBe(400);
    expect(badType.body.message).toBe("Only PDF files are allowed");

    mockUserFindById.mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({ _id: "u1", role: "jobseeker" }),
    });
    const oversized = await invokeApp(app, {
      method: "POST",
      url: "/api/v1/auth/upload-resume",
      headers: {
        "X-Forwarded-For": "198.51.100.88",
        Cookie: `accessToken=${token}`,
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
      },
      rawBuffer: buildMultipart(
        "big.pdf",
        "application/pdf",
        Buffer.alloc(5 * 1024 * 1024 + 100),
      ),
    });
    expect(oversized.status).toBe(413);
    expect(oversized.body.message).toBe("File size exceeds 5MB limit");
  });

  it("uses injected app env in errorHandler to sanitize prod 500s and preserve dev diagnostics", async () => {
    const validId = new mongoose.Types.ObjectId().toString();

    const prodApp = createApp({ ...testEnv, NODE_ENV: "production" });
    mockJobFindById.mockReturnValueOnce({
      populate: () => ({
        lean: () => Promise.reject(new Error("mongodb internal connection leak")),
      }),
    });
    const prod500 = await invokeApp(prodApp, { url: `/api/v1/jobs/${validId}` });
    expect(prod500.status).toBe(500);
    expect(prod500.body.message).toBe("Internal Server Error");
    expect(prod500.body.stack).toBeUndefined();

    const devApp = createApp({ ...testEnv, NODE_ENV: "development" });
    mockJobFindById.mockReturnValueOnce({
      populate: () => ({
        lean: () => Promise.reject(new Error("detailed dev db failure")),
      }),
    });
    const dev500 = await invokeApp(devApp, { url: `/api/v1/jobs/${validId}` });
    expect(dev500.status).toBe(500);
    expect(dev500.body.message).toBe("detailed dev db failure");
    expect(dev500.body.stack).toBeUndefined();

    const castErr = new Error("Cast to ObjectId failed");
    castErr.name = "CastError";
    mockJobFindById.mockReturnValueOnce({
      populate: () => ({ lean: () => Promise.reject(castErr) }),
    });
    const castRes = await invokeApp(prodApp, { url: `/api/v1/jobs/${validId}` });
    expect(castRes.status).toBe(400);
    expect(castRes.body.message).toBe("Invalid resource ID");

    const dupErr = new Error("E11000 duplicate key");
    dupErr.code = 11000;
    mockJobFindById.mockReturnValueOnce({
      populate: () => ({ lean: () => Promise.reject(dupErr) }),
    });
    const dupRes = await invokeApp(prodApp, { url: `/api/v1/jobs/${validId}` });
    expect(dupRes.status).toBe(409);
  });

  it("omits recruiter email in public job populate calls", async () => {
    const leanMock = vi.fn().mockResolvedValue([]);
    const limitMock = vi.fn(() => ({ lean: leanMock }));
    const skipMock = vi.fn(() => ({ limit: limitMock }));
    const sortMock = vi.fn(() => ({ skip: skipMock }));
    const populateMock = vi.fn(() => ({ sort: sortMock }));
    mockJobFind.mockReturnValue({ populate: populateMock });
    mockJobCount.mockResolvedValue(0);
    mockJobDistinct.mockResolvedValue([]);

    const res = await invokeApp(app, { url: "/api/v1/jobs" });
    expect(res.status).toBe(200);
    expect(populateMock).toHaveBeenCalledWith("recruiter", "name");
  });
});
