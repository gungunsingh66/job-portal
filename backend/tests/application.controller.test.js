import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";

const {
  mockUserFindById,
  mockJobFindById,
  mockApplicationExists,
  mockApplicationCreate,
  mockApplicationFind,
  mockApplicationFindById,
} = vi.hoisted(() => ({
  mockUserFindById: vi.fn(),
  mockJobFindById: vi.fn(),
  mockApplicationExists: vi.fn(),
  mockApplicationCreate: vi.fn(),
  mockApplicationFind: vi.fn(),
  mockApplicationFindById: vi.fn(),
}));

vi.mock("../models/user.model.js", () => ({
  default: {
    findById: mockUserFindById,
  },
}));

vi.mock("../models/job.model.js", () => ({
  default: {
    findById: mockJobFindById,
  },
}));

vi.mock("../models/application.model.js", () => ({
  default: {
    exists: mockApplicationExists,
    create: mockApplicationCreate,
    find: mockApplicationFind,
    findById: mockApplicationFindById,
  },
}));

import {
  applyForJob,
  checkApplicationStatus,
  getJobApplicants,
  getMyApplications,
  updateApplicationStatus,
} from "../controllers/application.controller.js";

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
};

const mockSelectLean = (mockFn, value) => {
  const lean = vi.fn().mockResolvedValue(value);
  const select = vi.fn(() => ({ lean }));
  mockFn.mockReturnValueOnce({ select });
  return { select, lean };
};

describe("application.controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("applyForJob rejects duplicate applications using Application.exists", async () => {
    const jobId = new mongoose.Types.ObjectId().toString();
    mockSelectLean(mockUserFindById, {
      _id: "u1",
      resume: { url: "https://cdn/cv.pdf" },
    });
    mockSelectLean(mockJobFindById, {
      _id: jobId,
      recruiter: "r1",
    });
    mockApplicationExists.mockResolvedValueOnce({ _id: "existing-app" });

    const res = createMockRes();
    const next = vi.fn();

    await applyForJob(
      { params: { id: jobId }, user: { _id: "u1" }, body: { coverLetter: "Hi" } },
      res,
      next,
    );

    expect(mockApplicationExists).toHaveBeenCalledWith({
      applicant: "u1",
      job: jobId,
    });
    expect(mockApplicationCreate).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0].statusCode).toBe(409);
    expect(next.mock.calls[0][0].message).toBe(
      "You have already applied for this job",
    );
  });

  it("applyForJob creates application when user has resume and has not applied", async () => {
    const jobId = new mongoose.Types.ObjectId().toString();
    mockSelectLean(mockUserFindById, {
      _id: "u1",
      resume: { url: "https://cdn/cv.pdf" },
    });
    mockSelectLean(mockJobFindById, {
      _id: jobId,
      recruiter: "r1",
    });
    mockApplicationExists.mockResolvedValueOnce(null);
    const createdApp = {
      _id: "app-1",
      applicant: "u1",
      job: jobId,
      resume: "https://cdn/cv.pdf",
      coverLetter: "Excited to join",
    };
    mockApplicationCreate.mockResolvedValueOnce(createdApp);

    const res = createMockRes();
    const next = vi.fn();

    await applyForJob(
      {
        params: { id: jobId },
        user: { _id: "u1" },
        body: { coverLetter: "Excited to join" },
      },
      res,
      next,
    );

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(201);
    expect(res.body.data).toEqual(createdApp);
  });

  it("checkApplicationStatus uses Application.exists and returns applied boolean", async () => {
    const jobId = new mongoose.Types.ObjectId().toString();
    mockApplicationExists
      .mockResolvedValueOnce({ _id: "app-1" })
      .mockResolvedValueOnce(null);

    const resTrue = createMockRes();
    await checkApplicationStatus(
      { params: { id: jobId }, user: { _id: "u1" } },
      resTrue,
      vi.fn(),
    );
    expect(resTrue.statusCode).toBe(200);
    expect(resTrue.body.data).toEqual({ applied: true });

    const resFalse = createMockRes();
    await checkApplicationStatus(
      { params: { id: jobId }, user: { _id: "u1" } },
      resFalse,
      vi.fn(),
    );
    expect(resFalse.body.data).toEqual({ applied: false });
  });

  it("getMyApplications and getJobApplicants use lean() and enforce recruiter ownership", async () => {
    const apps = [{ _id: "app-1" }];
    const leanMy = vi.fn().mockResolvedValue(apps);
    mockApplicationFind.mockReturnValueOnce({
      populate: () => ({ sort: () => ({ lean: leanMy }) }),
    });

    const myRes = createMockRes();
    await getMyApplications({ user: { _id: "u1" } }, myRes, vi.fn());
    expect(leanMy).toHaveBeenCalledTimes(1);
    expect(myRes.statusCode).toBe(200);
    expect(myRes.body.data).toEqual(apps);

    const jobId = new mongoose.Types.ObjectId().toString();
    mockSelectLean(mockJobFindById, { _id: jobId, recruiter: "r-owner" });
    const nextForbidden = vi.fn();
    await getJobApplicants(
      { params: { id: jobId }, user: { _id: "r-other" } },
      createMockRes(),
      nextForbidden,
    );
    expect(nextForbidden.mock.calls[0][0].statusCode).toBe(403);

    mockSelectLean(mockJobFindById, { _id: jobId, recruiter: "r-owner" });
    const leanApplicants = vi.fn().mockResolvedValue(apps);
    mockApplicationFind.mockReturnValueOnce({
      populate: () => ({ sort: () => ({ lean: leanApplicants }) }),
    });
    const ownerRes = createMockRes();
    await getJobApplicants(
      { params: { id: jobId }, user: { _id: "r-owner" } },
      ownerRes,
      vi.fn(),
    );
    expect(leanApplicants).toHaveBeenCalledTimes(1);
    expect(ownerRes.statusCode).toBe(200);
    expect(ownerRes.body.data).toEqual(apps);
  });

  it("updateApplicationStatus verifies recruiter ownership via lean select and updates status", async () => {
    const appId = new mongoose.Types.ObjectId().toString();
    const jobId = new mongoose.Types.ObjectId().toString();
    const appDoc = {
      _id: appId,
      job: jobId,
      status: "Pending",
      save: vi.fn().mockResolvedValue(true),
      populate: vi.fn().mockResolvedValue(true),
    };
    mockApplicationFindById.mockResolvedValueOnce(appDoc);
    mockSelectLean(mockJobFindById, { _id: jobId, recruiter: "r-owner" });

    const res = createMockRes();
    const next = vi.fn();
    await updateApplicationStatus(
      {
        params: { applicationId: appId },
        user: { _id: "r-owner" },
        body: { status: "Accepted" },
      },
      res,
      next,
    );

    expect(next).not.toHaveBeenCalled();
    expect(appDoc.status).toBe("Accepted");
    expect(appDoc.save).toHaveBeenCalledTimes(1);
    expect(appDoc.populate).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBe(200);
  });
});
