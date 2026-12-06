import User from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken";
import cloudinary from "../config/cloudinary.js";
import Application from "../models/application.model.js";
import {
  getAccessTokenCookieOptions,
  getClearCookieOptions,
  getRefreshTokenCookieOptions,
} from "../utils/cookieOptions.js";

const sanitizeUser = (userDoc) => {
  if (!userDoc) return null;
  const raw =
    typeof userDoc.toObject === "function" ? userDoc.toObject() : { ...userDoc };
  delete raw.password;
  delete raw.refreshToken;
  return raw;
};

// Generate Access & Refresh Tokens
const generateAccessAndRefreshTokens = async (userOrId) => {
  try {
    const user =
      typeof userOrId === "object" &&
      userOrId !== null &&
      typeof userOrId.generateAccessToken === "function"
        ? userOrId
        : await User.findById(userOrId);

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const accessToken = user.generateAccessToken();
    const refreshToken = user.generateRefreshToken();

    user.refreshToken = refreshToken;

    await user.save({
      validateBeforeSave: false,
    });

    return { accessToken, refreshToken };
  } catch (error) {
    console.error("Generate Token Error:", error.message);
    throw error;
  }
};

// Register User
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  // Check existing user (project only _id and lean in query options)
  const existingUser = await User.findOne({ email }, "_id", { lean: true });

  if (existingUser) {
    throw new ApiError(409, "User already exists");
  }

  // Create user
  const user = await User.create({
    name,
    email,
    password,
    role,
  });

  if (!user) {
    throw new ApiError(500, "Failed to register user");
  }

  const createdUser = sanitizeUser(user);

  // Response (explicit login required after registration)
  return res.status(201).json(
    new ApiResponse(
      201,
      {
        user: createdUser,
      },
      "User registered successfully",
    ),
  );
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isPasswordValid = await user.isPasswordCorrect(password);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password");
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(
    user,
  );

  const loggedInUser = sanitizeUser(user);

  return res
    .status(200)
    .cookie("accessToken", accessToken, getAccessTokenCookieOptions())
    .cookie("refreshToken", refreshToken, getRefreshTokenCookieOptions())
    .json(
      new ApiResponse(
        200,
        {
          user: loggedInUser,
        },
        "User logged in successfully",
      ),
    );
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(new ApiResponse(200, req.user, "Current user fetched successfully"));
});

const getAuthSession = asyncHandler(async (req, res) => {
  const accessToken =
    req.cookies?.accessToken ||
    req.header("Authorization")?.replace("Bearer ", "");
  const incomingRefreshToken = req.cookies?.refreshToken;

  if (!accessToken && !incomingRefreshToken) {
    return res.status(200).json(
      new ApiResponse(
        200,
        { authenticated: false, user: null },
        "No active session",
      ),
    );
  }

  if (accessToken) {
    try {
      const decodedAccess = jwt.verify(
        accessToken,
        process.env.ACCESS_TOKEN_SECRET,
      );
      const user = await User.findById(decodedAccess._id).select(
        "-password -refreshToken",
      );

      if (user) {
        return res.status(200).json(
          new ApiResponse(
            200,
            { authenticated: true, user },
            "Session active",
          ),
        );
      }
    } catch {
      // Access token expired or invalid; fall through to refresh token check.
    }
  }

  if (incomingRefreshToken) {
    try {
      const decodedRefresh = jwt.verify(
        incomingRefreshToken,
        process.env.REFRESH_TOKEN_SECRET,
      );
      const user = await User.findById(decodedRefresh._id);

      if (user && user.refreshToken === incomingRefreshToken) {
        const { accessToken: newAccessToken, refreshToken: newRefreshToken } =
          await generateAccessAndRefreshTokens(user);
        const safeUser = sanitizeUser(user);

        if (safeUser) {
          return res
            .status(200)
            .cookie("accessToken", newAccessToken, getAccessTokenCookieOptions())
            .cookie(
              "refreshToken",
              newRefreshToken,
              getRefreshTokenCookieOptions(),
            )
            .json(
              new ApiResponse(
                200,
                { authenticated: true, user: safeUser },
                "Session refreshed successfully",
              ),
            );
        }
      }
    } catch {
      // Refresh token expired or invalid; clear stale cookies below.
    }
  }

  const clearOptions = getClearCookieOptions();

  return res
    .status(200)
    .clearCookie("accessToken", clearOptions)
    .clearCookie("refreshToken", clearOptions)
    .json(
      new ApiResponse(
        200,
        { authenticated: false, user: null },
        "No active session",
      ),
    );
});

const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $unset: {
        refreshToken: 1,
      },
    },
    {
      new: true,
    },
  );

  const clearOptions = getClearCookieOptions();

  return res
    .status(200)
    .clearCookie("accessToken", clearOptions)
    .clearCookie("refreshToken", clearOptions)
    .json(new ApiResponse(200, {}, "User logged out successfully"));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken =
    req.cookies?.refreshToken || req.body?.refreshToken;

  if (!incomingRefreshToken) {
    throw new ApiError(401, "Refresh token is required");
  }

  let decodedToken;

  try {
    decodedToken = jwt.verify(
      incomingRefreshToken,
      process.env.REFRESH_TOKEN_SECRET,
    );
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const user = await User.findById(decodedToken._id);

  if (!user) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  if (incomingRefreshToken !== user.refreshToken) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(
    user,
  );

  return res
    .status(200)
    .cookie("accessToken", accessToken, getAccessTokenCookieOptions())
    .cookie("refreshToken", refreshToken, getRefreshTokenCookieOptions())
    .json(
      new ApiResponse(
        200,
        {
          user: null,
        },
        "Access token refreshed successfully",
      ),
    );
});

/**
 * Delete a user's Cloudinary resume only if no submitted application references it.
 */
const deleteUnusedCloudinaryResume = async (userId, resume) => {
  if (!resume?.publicId) {
    return;
  }

  const applicationUsingResume = await Application.findOne({
    applicant: userId,
    resume: resume.url,
  });

  if (!applicationUsingResume) {
    await cloudinary.uploader.destroy(resume.publicId, {
      resource_type: "image",
    });
  }
};

const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Resume file is required");
  }

  const user = await User.findById(req.user._id);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.resume) {
    await deleteUnusedCloudinaryResume(user._id, user.resume);
  }

  // Upload new resume
  const uploadResult = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "job-portal/resumes",
        resource_type: "image",
      },

      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      },
    );

    stream.end(req.file.buffer);
  });

  // Save new resume information
  user.resume = {
    url: uploadResult.secure_url,
    publicId: uploadResult.public_id,
  };

  await user.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        resume: user.resume,
      },
      "Resume uploaded successfully",
    ),
  );
});

const removeResume = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (!user.resume) {
    throw new ApiError(404, "No resume found");
  }

  await deleteUnusedCloudinaryResume(user._id, user.resume);

  // Remove resume from user's profile
  user.resume = undefined;

  await user.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        resume: null,
      },
      "Resume removed successfully",
    ),
  );
});

export {
  registerUser,
  loginUser,
  getCurrentUser,
  getAuthSession,
  logoutUser,
  refreshAccessToken,
  uploadResume,
  removeResume,
};
