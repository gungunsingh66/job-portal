import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";

import {
  applyForJob,
  checkApplicationStatus,
} from "../services/application.service.js";
import { getJobById } from "../services/job.service.js";
import Loader from "../components/Loader";

function JobDetails() {
  const { id } = useParams();
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSlowLoad, setIsSlowLoad] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const [hasApplied, setHasApplied] = useState(false);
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
    if (!isAuthenticated || user?.role !== "jobseeker") {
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
  }, [id, isAuthenticated, user?.role]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-10">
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
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-lg p-8 text-center"
        >
          <p className="text-red-700 font-medium mb-4">
            {error || "Job not found."}
          </p>
          <button
            type="button"
            onClick={() => setRetryCount((prev) => prev + 1)}
            className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const handleApply = async () => {
    if (!isAuthenticated) {
      toast.error("Please login to apply");
      return;
    }

    if (user?.role !== "jobseeker") {
      toast.error("Only job seekers can apply for jobs");
      return;
    }

    try {
      const response = await applyForJob(id, coverLetter);

      toast.success(response.message);
      setHasApplied(true);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to apply");
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <div className="bg-white rounded-xl shadow-lg p-8">
        <h1 className="text-4xl font-bold text-gray-900">{job.title}</h1>

        <p className="text-xl text-gray-600 mt-2">{job.company}</p>

        <div className="flex flex-wrap gap-3 mt-6">
          <span className="bg-blue-100 text-blue-700 px-4 py-1 rounded-full">
            📍 {job.location}
          </span>

          <span className="bg-green-100 text-green-700 px-4 py-1 rounded-full">
            💼 {job.jobType}
          </span>

          <span className="bg-yellow-100 text-yellow-700 px-4 py-1 rounded-full">
            ⭐ {job.experienceLevel}
          </span>

          <span className="bg-purple-100 text-purple-700 px-4 py-1 rounded-full">
            💰 ₹{job.salary?.toLocaleString()}
          </span>
        </div>

        <hr className="my-8" />

        <h2 className="text-2xl font-semibold mb-3">Job Description</h2>

        <p className="text-gray-700 leading-7">{job.description}</p>

        <hr className="my-8" />

        <h2 className="text-2xl font-semibold mb-4">Skills Required</h2>

        <div className="flex flex-wrap gap-3">
          {job.requirements?.map((skill, index) => (
            <span key={index} className="bg-gray-100 px-4 py-2 rounded-lg">
              {skill}
            </span>
          ))}
        </div>

        <hr className="my-8" />

        <h2 className="text-2xl font-semibold mb-4">Recruiter</h2>

        <p className="font-medium">{job.recruiter?.name}</p>

        <p className="text-gray-600">{job.recruiter?.email}</p>

        {!hasApplied && (
          <div className="mt-8">
            <label className="block font-semibold mb-2">Cover Letter</label>

            <textarea
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Write a short cover letter..."
              rows="6"
              className="w-full border rounded-lg p-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}

        <button
          onClick={handleApply}
          disabled={hasApplied}
          className={`mt-8 w-full py-3 rounded-lg font-semibold transition ${
            hasApplied
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-700 text-white"
          }`}
        >
          {hasApplied ? "Already Applied" : "Apply Now"}
        </button>
      </div>
    </div>
  );
}

export default JobDetails;
