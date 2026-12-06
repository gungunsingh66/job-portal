import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";

import {
  applyForJob,
  checkApplicationStatus,
} from "../services/application.service.js";
import { getJobById } from "../services/job.service.js";
import Loader from "../components/Loader";
import {
  buildJobPostingJsonLd,
  useDocumentMeta,
} from "../hooks/useDocumentMeta";

function JobDetails() {
  const { id } = useParams();
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const userRole = useSelector((state) => state.auth.user?.role);

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSlowLoad, setIsSlowLoad] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const [hasApplied, setHasApplied] = useState(false);
  const [applying, setApplying] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchJob = async () => {
      setLoading(true);
      setError(null);
      setIsSlowLoad(false);

      const slowTimer = setTimeout(() => {
        if (!controller.signal.aborted) {
          setIsSlowLoad(true);
        }
      }, 4000);

      try {
        const response = await getJobById(id, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setJob(response?.data ?? null);
        }
      } catch (err) {
        if (
          err?.name === "CanceledError" ||
          err?.code === "ERR_CANCELED" ||
          controller.signal.aborted
        ) {
          return;
        }
        setError(
          err?.response?.data?.message || "Failed to load job details.",
        );
      } finally {
        clearTimeout(slowTimer);
        if (!controller.signal.aborted) {
          setLoading(false);
          setIsSlowLoad(false);
        }
      }
    };

    fetchJob();

    return () => {
      controller.abort();
    };
  }, [id, retryCount]);

  useEffect(() => {
    if (!isAuthenticated || userRole !== "jobseeker") {
      setHasApplied(false);
      return;
    }

    let isActive = true;

    const checkStatus = async () => {
      try {
        const response = await checkApplicationStatus(id);
        if (isActive) {
          setHasApplied(Boolean(response?.data?.applied));
        }
      } catch {
        // Ignore non-critical application status check failures
      }
    };

    checkStatus();

    return () => {
      isActive = false;
    };
  }, [id, isAuthenticated, userRole]);

  const isValidPublicJob =
    !loading &&
    !error &&
    Boolean(job) &&
    job.isClosed !== true &&
    job.expired !== true &&
    String(job.status || "").toLowerCase() !== "closed";

  const jobDescriptionSnippet = job?.description
    ? `${job.title} at ${job.company}${job.location ? ` (${job.location})` : ""} — ${job.description.slice(0, 140)}`
    : undefined;

  useDocumentMeta({
    title: loading
      ? "Loading Job | Job Portal"
      : isValidPublicJob
        ? `${job.title} at ${job.company} | Job Portal`
        : "Job Not Found | Job Portal",
    description: isValidPublicJob
      ? jobDescriptionSnippet
      : "The requested job posting could not be loaded.",
    robots: loading
      ? "noindex, follow"
      : isValidPublicJob
        ? "index, follow"
        : "noindex, nofollow",
    canonicalPath: isValidPublicJob ? `/jobs/${job._id || id}` : null,
    ogType: isValidPublicJob ? "article" : "website",
    jsonLd: isValidPublicJob ? buildJobPostingJsonLd(job, id) : null,
  });

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6 sm:py-10">
        <Loader
          message={
            isSlowLoad
              ? "Server is waking up, please wait..."
              : "Loading job details..."
          }
        />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6 sm:py-10">
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg p-6 sm:p-8 text-center"
        >
          <p className="text-red-700 font-medium mb-4">
            {error || "Job not found."}
          </p>
          <button
            type="button"
            onClick={() => setRetryCount((prev) => prev + 1)}
            className="w-full sm:w-auto bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const handleApply = async () => {
    if (!isAuthenticated || userRole !== "jobseeker" || applying) {
      return;
    }

    try {
      setApplying(true);
      const response = await applyForJob(id, coverLetter);

      toast.success(response.message);
      setHasApplied(true);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to apply");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6 sm:py-10">
      <div className="bg-white rounded-xl shadow-lg p-5 sm:p-8">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 break-words">
          {job.title}
        </h1>

        <p className="text-lg sm:text-xl text-gray-600 mt-2 break-words">
          {job.company}
        </p>

        <div className="flex flex-wrap gap-2.5 sm:gap-3 mt-5 sm:mt-6">
          <span className="bg-blue-100 text-blue-700 px-3 sm:px-4 py-1 rounded-full text-sm sm:text-base">
            <span aria-hidden="true">📍 </span>
            {job.location}
          </span>

          <span className="bg-green-100 text-green-700 px-3 sm:px-4 py-1 rounded-full text-sm sm:text-base">
            <span aria-hidden="true">💼 </span>
            {job.jobType}
          </span>

          <span className="bg-yellow-100 text-yellow-800 px-3 sm:px-4 py-1 rounded-full text-sm sm:text-base">
            <span aria-hidden="true">⭐ </span>
            {job.experienceLevel}
          </span>

          <span className="bg-purple-100 text-purple-700 px-3 sm:px-4 py-1 rounded-full text-sm sm:text-base">
            <span aria-hidden="true">💰 </span>₹{job.salary?.toLocaleString()}
          </span>
        </div>

        <hr className="my-6 sm:my-8" />

        <h2 className="text-xl sm:text-2xl font-semibold mb-3">
          Job Description
        </h2>

        <p className="text-gray-700 leading-7 whitespace-pre-line break-words">
          {job.description}
        </p>

        <hr className="my-6 sm:my-8" />

        <h2 className="text-xl sm:text-2xl font-semibold mb-4">
          Skills Required
        </h2>

        <ul className="flex flex-wrap gap-2.5 sm:gap-3">
          {job.requirements?.map((skill, index) => (
            <li
              key={index}
              className="bg-gray-100 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-sm sm:text-base break-words"
            >
              {skill}
            </li>
          ))}
        </ul>

        <hr className="my-6 sm:my-8" />

        <h2 className="text-xl sm:text-2xl font-semibold mb-4">Recruiter</h2>

        <p className="font-medium break-words">
          {job.recruiter?.name || "Recruiter"}
        </p>

        {!isAuthenticated ? (
          <div className="mt-6 sm:mt-8 bg-blue-50 border border-blue-200 rounded-lg p-5 sm:p-6">
            <p className="text-gray-800 font-medium mb-4">
              Sign in as a job seeker to apply for this position.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/login"
                className="w-full sm:w-auto text-center bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition font-semibold"
              >
                Login to Apply
              </Link>
              <Link
                to="/register"
                className="w-full sm:w-auto text-center border border-blue-600 text-blue-700 bg-white px-5 py-2.5 rounded-lg hover:bg-blue-50 transition font-semibold"
              >
                Create Account
              </Link>
            </div>
          </div>
        ) : userRole === "jobseeker" ? (
          <>
            {!hasApplied && (
              <div className="mt-6 sm:mt-8">
                <label
                  htmlFor="cover-letter"
                  className="block font-semibold mb-2"
                >
                  Cover Letter
                </label>

                <textarea
                  id="cover-letter"
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Write a short cover letter..."
                  rows="6"
                  className="w-full border rounded-lg p-3 sm:p-4 text-sm sm:text-base outline-transparent focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleApply}
              disabled={hasApplied || applying}
              className={`mt-6 sm:mt-8 w-full py-3 rounded-lg font-semibold transition ${
                hasApplied
                  ? "bg-gray-200 text-gray-800 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
              }`}
            >
              {hasApplied
                ? "Already Applied"
                : applying
                  ? "Applying..."
                  : "Apply Now"}
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

export default JobDetails;
