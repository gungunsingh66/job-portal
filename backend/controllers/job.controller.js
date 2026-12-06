import Job from "../models/job.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertJobOwner, assertValidObjectId } from "../utils/authorization.js";

const LOCATIONS_CACHE_TTL_MS = 60 * 1000;

let locationsCache = {
  values: null,
  expiresAt: 0,
};
let pendingLocationsPromise = null;

export const invalidateLocationsCache = () => {
  locationsCache = {
    values: null,
    expiresAt: 0,
  };
  pendingLocationsPromise = null;
};

const getAvailableLocations = async () => {
  const now = Date.now();
  if (locationsCache.values && now < locationsCache.expiresAt) {
    return locationsCache.values;
  }

  if (!pendingLocationsPromise) {
    pendingLocationsPromise = Job.distinct("location")
      .then((rawLocations) => {
        const seenLocations = new Set();
        const normalized = [];

        for (const loc of rawLocations || []) {
          if (typeof loc !== "string") continue;
          const trimmed = loc.trim();
          if (!trimmed) continue;
          const key = trimmed.toLowerCase();
          if (!seenLocations.has(key)) {
            seenLocations.add(key);
            normalized.push(trimmed);
          }
        }

        normalized.sort((a, b) => a.localeCompare(b));

        locationsCache = {
          values: normalized,
          expiresAt: Date.now() + LOCATIONS_CACHE_TTL_MS,
        };

        return normalized;
      })
      .finally(() => {
        pendingLocationsPromise = null;
      });
  }

  return pendingLocationsPromise;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");


const normalizeRequirements = (requirements) => {
  if (Array.isArray(requirements)) {
    return requirements.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof requirements === "string") {
    return requirements
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const createJob = asyncHandler(async (req, res) => {
  const {
    title,
    company,
    location,
    salary,
    jobType,
    experienceLevel,
    description,
    requirements,
  } = req.body;

  if (
    [title, company, location, jobType, experienceLevel, description].some(
      (field) => typeof field !== "string" || field.trim() === "",
    ) ||
    salary === undefined ||
    salary === null ||
    salary === ""
  ) {
    throw new ApiError(400, "All fields are required");
  }

  const parsedSalary = Number(salary);
  if (!Number.isFinite(parsedSalary) || parsedSalary < 0) {
    throw new ApiError(400, "Salary must be a non-negative number");
  }

  const cleanedRequirements = normalizeRequirements(requirements);
  if (cleanedRequirements.length === 0) {
    throw new ApiError(400, "At least one requirement is required");
  }

  const job = await Job.create({
    title: title.trim(),
    company: company.trim(),
    location: location.trim(),
    salary: parsedSalary,
    jobType,
    experienceLevel,
    description: description.trim(),
    requirements: cleanedRequirements,
    recruiter: req.user._id,
  });

  if (!job) {
    throw new ApiError(500, "Failed to create job");
  }

  invalidateLocationsCache();

  return res
    .status(201)
    .json(new ApiResponse(201, job, "Job created successfully"));
});

const getAllJobs = asyncHandler(async (req, res) => {

    const {
        keyword,
        location,
        jobType,
        experienceLevel,
        page = 1,
        limit = 10,
    } = req.query;

    const query = {};

    if (typeof keyword === "string" && keyword.trim()) {
        const safeKeyword = escapeRegex(keyword.trim().slice(0, 100));
        query.$or = [
            {
                title: {
                    $regex: safeKeyword,
                    $options: "i",
                },
            },
            {
                company: {
                    $regex: safeKeyword,
                    $options: "i",
                },
            },
        ];
    }

    if (typeof location === "string" && location.trim()) {
        const safeLocation = escapeRegex(location.trim().slice(0, 100));
        query.location = {
            $regex: safeLocation,
            $options: "i",
        };
    }

    if (typeof jobType === "string" && jobType.trim()) {
        query.jobType = jobType.trim();
    }

    if (typeof experienceLevel === "string" && experienceLevel.trim()) {
        query.experienceLevel = experienceLevel.trim();
    }

    const parsedPage = Number.parseInt(page, 10);
    const parsedLimit = Number.parseInt(limit, 10);
    const pageNumber = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limitNumber =
        Number.isFinite(parsedLimit) && parsedLimit > 0
            ? Math.min(parsedLimit, 50)
            : 10;

    const skip = (pageNumber - 1) * limitNumber;

    const [jobs, totalJobs, availableLocations] = await Promise.all([
        Job.find(query)
            .populate("recruiter", "name")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNumber)
            .lean(),
        Job.countDocuments(query),
        getAvailableLocations(),
    ]);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                jobs,
                currentPage: pageNumber,
                totalPages: Math.ceil(totalJobs / limitNumber),
                totalJobs,
                availableLocations: [...availableLocations],
            },
            "Jobs fetched successfully"
        )
    );
});

const getJobById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    assertValidObjectId(id, "Invalid job ID");

    const job = await Job.findById(id)
        .populate("recruiter", "name")
        .lean();

    if (!job) {
        throw new ApiError(404, "Job not found");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            job,
            "Job fetched successfully"
        )
    );
});

const updateJob = asyncHandler(async (req, res) => {
    const { id } = req.params;

    assertValidObjectId(id, "Invalid job ID");

    const {
        title,
        company,
        location,
        salary,
        jobType,
        experienceLevel,
        description,
        requirements,
    } = req.body;

    // Find the job
    const job = await Job.findById(id);

    if (!job) {
        throw new ApiError(404, "Job not found");
    }

    assertJobOwner(job, req.user._id, "You are not authorized to update this job");

    if (salary !== undefined) {
        const parsedSalary = Number(salary);
        if (!Number.isFinite(parsedSalary) || parsedSalary < 0) {
            throw new ApiError(400, "Salary must be a non-negative number");
        }
        job.salary = parsedSalary;
    }

    if (requirements !== undefined) {
        const cleanedRequirements = normalizeRequirements(requirements);
        if (cleanedRequirements.length === 0) {
            throw new ApiError(400, "At least one requirement is required");
        }
        job.requirements = cleanedRequirements;
    }

    // Update only provided fields
    job.title = typeof title === "string" && title.trim() ? title.trim() : job.title;
    job.company = typeof company === "string" && company.trim() ? company.trim() : job.company;
    job.location = typeof location === "string" && location.trim() ? location.trim() : job.location;
    job.jobType = jobType || job.jobType;
    job.experienceLevel = experienceLevel || job.experienceLevel;
    job.description = typeof description === "string" && description.trim() ? description.trim() : job.description;

    const updatedJob = await job.save();
    invalidateLocationsCache();

    return res.status(200).json(
        new ApiResponse(
            200,
            updatedJob,
            "Job updated successfully"
        )
    );
});

const deleteJob = asyncHandler(async (req, res) => {
    const { id } = req.params;

    assertValidObjectId(id, "Invalid job ID");

    // Find Job
    const job = await Job.findById(id);

    if (!job) {
        throw new ApiError(404, "Job not found");
    }

    assertJobOwner(job, req.user._id, "You are not authorized to delete this job");

    // Delete Job
    await job.deleteOne();
    invalidateLocationsCache();

    return res.status(200).json(
        new ApiResponse(
            200,
            {},
            "Job deleted successfully"
        )
    );
});

const getMyJobs = asyncHandler(async (req, res) => {

    const jobs = await Job.find({
        recruiter: req.user._id,
    })
        .sort({ createdAt: -1 })
        .lean();

    return res.status(200).json(
        new ApiResponse(
            200,
            jobs,
            "Recruiter jobs fetched successfully"
        )
    );

});


export { createJob, getAllJobs, getJobById, updateJob, deleteJob, getMyJobs };
