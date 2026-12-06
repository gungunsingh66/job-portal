import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import {
  getJobApplicants,
  updateApplicationStatus,
} from "../../services/application.service.js";
import Loader from "../../components/Loader";
import { useDocumentMeta } from "../../hooks/useDocumentMeta";

function JobApplicants() {
  useDocumentMeta({
    title: "Job Applicants | Job Portal",
    description: "Review candidates who applied to your job posting.",
    robots: "noindex, nofollow",
  });
  const { id } = useParams();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    const fetchApplicants = async () => {
      try {
        setLoading(true);
        const response = await getJobApplicants(id);

        if (isActive) {
          setApplications(response.data ?? []);
        }
      } catch {
        if (isActive) {
          toast.error("Failed to load applicants");
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    fetchApplicants();

    return () => {
      isActive = false;
    };
  }, [id]);

  const handleStatusUpdate = async (applicationId, status) => {
    try {
      const response = await updateApplicationStatus(applicationId, status);

      toast.success(response.message);

      setApplications((prevApplications) =>
        prevApplications.map((application) => {
          if (application._id === applicationId) {
            return {
              ...application,
              status,
            };
          }

          return application;
        }),
      );
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status");
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8">
        Job Applicants
      </h1>

      {loading ? (
        <Loader message="Loading applicants..." />
      ) : applications.length === 0 ? (
        <div className="bg-white shadow rounded-lg p-6 text-center text-gray-600">
          No applicants yet.
        </div>
      ) : (
        applications.map((application) => {
          const applicantName = application.applicant?.name || "applicant";

          return (
            <article
              key={application._id}
              className="bg-white shadow rounded-lg p-4 sm:p-6 mb-5"
            >
              <h2 className="text-lg sm:text-xl font-semibold break-words">
                {application.applicant?.name}
              </h2>

              <p className="text-gray-600 break-all">
                {application.applicant?.email}
              </p>

              <p className="text-gray-600 text-sm mt-2">
                Applied on{" "}
                {new Date(application.createdAt).toLocaleDateString()}
              </p>

              {application.resume && (
                <a
                  href={application.resume}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View resume for ${applicantName} (opens in a new tab)`}
                  className="inline-block mt-4 text-blue-600 underline py-1"
                >
                  View Resume
                </a>
              )}

              {application.coverLetter && (
                <div className="mt-4">
                  <p className="font-semibold">Cover Letter</p>

                  <p className="text-gray-700 mt-1 whitespace-pre-line break-words">
                    {application.coverLetter}
                  </p>
                </div>
              )}

              <p className="mt-4 flex flex-wrap items-center gap-2">
                <span className="font-semibold">Status:</span>

                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    application.status === "Pending"
                      ? "bg-yellow-500 text-gray-950"
                      : application.status === "Accepted"
                        ? "bg-green-700 text-white"
                        : "bg-red-600 text-white"
                  }`}
                >
                  {application.status}
                </span>
              </p>

              {application.status === "Pending" && (
                <div className="flex flex-wrap gap-3 mt-4">
                  <button
                    type="button"
                    onClick={() =>
                      handleStatusUpdate(application._id, "Accepted")
                    }
                    aria-label={`Accept ${applicantName}`}
                    className="flex-1 sm:flex-none bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded transition"
                  >
                    Accept
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleStatusUpdate(application._id, "Rejected")
                    }
                    aria-label={`Reject ${applicantName}`}
                    className="flex-1 sm:flex-none bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition"
                  >
                    Reject
                  </button>
                </div>
              )}
            </article>
          );
        })
      )}
    </div>
  );
}

export default JobApplicants;
