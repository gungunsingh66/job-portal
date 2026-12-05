import mongoose from "mongoose";
import Job from "../models/job.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");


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
      (field) => !field || field.trim() === "",
    ) ||
    salary === undefined
  ) {
    throw new ApiError(400, "All fields are required");
  }

  const job = await Job.create({
    title,
    company,
    location,
    salary,
    jobType,
    experienceLevel,
    description,
    requirements,
    recruiter: req.user._id,
  });

  if (!job) {
    throw new ApiError(500, "Failed to create job");
  }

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

    const [jobs, totalJobs] = await Promise.all([
        Job.find(query)
            .populate("recruiter", "name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNumber)
            .lean(),
        Job.countDocuments(query),
    ]);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                jobs,
                currentPage: pageNumber,
                totalPages: Math.ceil(totalJobs / limitNumber),
                totalJobs,
            },
            "Jobs fetched successfully"
        )
    );
});

const getJobById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        throw new ApiError(400, "Invalid job ID");
    }

    const job = await Job.findById(id)
        .populate("recruiter", "name email")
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

    // Only the recruiter who created the job can update it
    if (job.recruiter.toString() !== req.user._id.toString()) {
        throw new ApiError(
            403,
            "You are not authorized to update this job"
        );
    }

    // Update only provided fields
    job.title = title || job.title;
    job.company = company || job.company;
    job.location = location || job.location;
    job.salary = salary ?? job.salary;
    job.jobType = jobType || job.jobType;
    job.experienceLevel = experienceLevel || job.experienceLevel;
    job.description = description || job.description;
    job.requirements = requirements || job.requirements;

    const updatedJob = await job.save();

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

    // Find Job
    const job = await Job.findById(id);

    if (!job) {
        throw new ApiError(404, "Job not found");
    }

    // Ownership Check
    if (job.recruiter.toString() !== req.user._id.toString()) {
        throw new ApiError(
            403,
            "You are not authorized to delete this job"
        );
    }

    // Delete Job
    await job.deleteOne();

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
    }).sort({ createdAt: -1 });

    return res.status(200).json(
        new ApiResponse(
            200,
            jobs,
            "Recruiter jobs fetched successfully"
        )
    );

});


export { createJob, getAllJobs, getJobById, updateJob, deleteJob, getMyJobs };
