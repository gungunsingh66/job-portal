import mongoose from "mongoose";
import { ApiError } from "./ApiError.js";

/**
 * Validate a MongoDB ObjectId parameter and reject malformed IDs with HTTP 400.
 */
export const assertValidObjectId = (id, message = "Invalid ID") => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, message);
  }
};

/**
 * Ensure the authenticated user is the recruiter who owns the job.
 */
export const assertJobOwner = (
  job,
  userId,
  message = "You are not authorized to access this job",
) => {
  if (job.recruiter.toString() !== userId.toString()) {
    throw new ApiError(403, message);
  }
};
