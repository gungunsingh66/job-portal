import { describe, it, expect, vi, beforeEach } from "vitest";
import mongoose from "mongoose";

const { mockJobFind, mockJobCountDocuments, mockJobFindById, mockJobDistinct, mockJobCreate } =
  vi.hoisted(() => ({
    mockJobFind: vi.fn(),
    mockJobCountDocuments: vi.fn(),
    mockJobFindById: vi.fn(),
    mockJobDistinct: vi.fn(),
    mockJobCreate: vi.fn(),
  }));

vi.mock("../models/job.model.js", () => ({
  default: {
    find: mockJobFind,
    countDocuments: mockJobCountDocuments,
    findById: mockJobFindById,
    distinct: mockJobDistinct,
    create: mockJobCreate,
  },
}));

import {
  createJob,
  getAllJobs,
  getJobById,
  updateJob,
} from "../controllers/job.controller.js";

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

describe("job.controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockJobDistinct.mockResolvedValue([]);
  });

  it("fetches public jobs without authentication and returns sorted deduplicated availableLocations", async () => {
    const fakeJobs = [
      { _id: "job1", title: "React Dev", experienceLevel: "Mid-Level" },
    ];
    const leanMock = vi.fn().mockResolvedValue(fakeJobs);
    const limitMock = vi.fn(() => ({ lean: leanMock }));
    const skipMock = vi.fn(() => ({ limit: limitMock }));
    const sortMock = vi.fn(() => ({ skip: skipMock }));
    const populateMock = vi.fn(() => ({ sort: sortMock }));
    mockJobFind.mockReturnValue({ populate: populateMock });
    mockJobCountDocuments.mockResolvedValue(1);
    mockJobDistinct.mockResolvedValue([
      "Hyderabad",
      " bangalore ",
      "Bangalore",
      "",
      "Pune",
    ]);

    const req = {
      query: {
        jobType: "Full-time",
        experienceLevel: "Mid-Level",
        page: "1",
        limit: "10",
      },
    };
    const res = createMockRes();
    const next = vi.fn();

    await getAllJobs(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(mockJobFind).toHaveBeenCalledWith({
      jobType: "Full-time",
      experienceLevel: "Mid-Level",
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toEqual({
      jobs: fakeJobs,
      currentPage: 1,
      totalPages: 1,
      totalJobs: 1,
      availableLocations: ["bangalore", "Hyderabad", "Pune"],
    });
  });

  it("escapes regex metacharacters in keyword and location", async () => {
    const leanMock = vi.fn().mockResolvedValue([]);
    mockJobFind.mockReturnValue({
      populate: () => ({
        sort: () => ({
          skip: () => ({
            limit: () => ({ lean: leanMock }),
          }),
        }),
      }),
    });
    mockJobCountDocuments.mockResolvedValue(0);

    const req = {
      query: {
        keyword: "C++ (Backend) [Node.js]",
        location: "New.York*",
      },
    };
    const res = createMockRes();
    const next = vi.fn();

    await getAllJobs(req, res, next);

    expect(mockJobFind).toHaveBeenCalledWith({
      $or: [
        {
          title: {
            $regex: "C\\+\\+ \\(Backend\\) \\[Node\\.js\\]",
            $options: "i",
          },
        },
        {
          company: {
            $regex: "C\\+\\+ \\(Backend\\) \\[Node\\.js\\]",
            $options: "i",
          },
        },
      ],
      location: { $regex: "New\\.York\\*", $options: "i" },
    });
  });

  it("ignores non-string query objects and clamps page and limit", async () => {
    const leanMock = vi.fn().mockResolvedValue([]);
    const limitMock = vi.fn(() => ({ lean: leanMock }));
    const skipMock = vi.fn(() => ({ limit: limitMock }));
    mockJobFind.mockReturnValue({
      populate: () => ({
        sort: () => ({ skip: skipMock }),
      }),
    });
    mockJobCountDocuments.mockResolvedValue(0);

    const req = {
      query: {
        keyword: { $ne: "" },
        location: { $gt: "" },
        jobType: { $ne: "Full-time" },
        experienceLevel: { $ne: "Senior" },
        page: "-5",
        limit: "500",
      },
    };
    const res = createMockRes();
    const next = vi.fn();

    await getAllJobs(req, res, next);

    expect(mockJobFind).toHaveBeenCalledWith({});
    expect(skipMock).toHaveBeenCalledWith(0);
    expect(limitMock).toHaveBeenCalledWith(50);
    expect(res.body.data.currentPage).toBe(1);
  });

  it("returns 400 error via next for invalid job ID in getJobById", async () => {
    const req = { params: { id: "not-a-valid-id" } };
    const res = createMockRes();
    const next = vi.fn();

    await getJobById(req, res, next);

    expect(mockJobFindById).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledTimes(1);
    const error = next.mock.calls[0][0];
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe("Invalid job ID");
  });

  it("fetches job by valid ID without authentication", async () => {
    const validId = new mongoose.Types.ObjectId().toString();
    const fakeJob = { _id: validId, title: "Backend Engineer" };
    const leanMock = vi.fn().mockResolvedValue(fakeJob);
    mockJobFindById.mockReturnValue({
      populate: () => ({ lean: leanMock }),
    });

    const req = { params: { id: validId } };
    const res = createMockRes();
    const next = vi.fn();

    await getJobById(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(200);
    expect(res.body.data).toEqual(fakeJob);
  });

  it("rejects negative salary and whitespace-only requirements in createJob", async () => {
    const next = vi.fn();
    const res = createMockRes();

    await createJob(
      {
        user: { _id: "r1" },
        body: {
          title: "Dev",
          company: "Acme",
          location: "Delhi",
          salary: -100,
          jobType: "Full-time",
          experienceLevel: "Junior",
          description: "Build apps",
          requirements: ["React"],
        },
      },
      res,
      next,
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0].statusCode).toBe(400);
    expect(next.mock.calls[0][0].message).toBe(
      "Salary must be a non-negative number",
    );

    next.mockClear();
    await createJob(
      {
        user: { _id: "r1" },
        body: {
          title: "Dev",
          company: "Acme",
          location: "Delhi",
          salary: 500000,
          jobType: "Full-time",
          experienceLevel: "Junior",
          description: "Build apps",
          requirements: ["   ", "  "],
        },
      },
      res,
      next,
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0].statusCode).toBe(400);
    expect(next.mock.calls[0][0].message).toBe(
      "At least one requirement is required",
    );
    expect(mockJobCreate).not.toHaveBeenCalled();
  });

  it("rejects negative salary in updateJob", async () => {
    const validId = new mongoose.Types.ObjectId().toString();
    const fakeJob = {
      _id: validId,
      recruiter: "r1",
      title: "Dev",
      company: "Acme",
      location: "Delhi",
      salary: 500000,
      jobType: "Full-time",
      experienceLevel: "Junior",
      description: "Build",
      requirements: ["React"],
      save: vi.fn(),
    };
    mockJobFindById.mockResolvedValueOnce(fakeJob);

    const next = vi.fn();
    const res = createMockRes();

    await updateJob(
      {
        params: { id: validId },
        user: { _id: "r1" },
        body: { salary: -1 },
      },
      res,
      next,
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0].statusCode).toBe(400);
    expect(next.mock.calls[0][0].message).toBe(
      "Salary must be a non-negative number",
    );
    expect(fakeJob.save).not.toHaveBeenCalled();
  });
});
