import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import { getMyJobs, deleteJob } from "../../services/job.service.js";
import Loader from "../../components/Loader";
import { useDocumentMeta } from "../../hooks/useDocumentMeta";

function RecruiterDashboard() {
  useDocumentMeta({
    title: "Recruiter Dashboard | Job Portal",
    description: "Manage your posted jobs and review applicants.",
    robots: "noindex, nofollow",
  });
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const response = await getMyJobs();

      setJobs(response.data ?? []);
    } catch {
      toast.error("Failed to load your posted jobs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleDelete = async (id) => {
    if (deletingId) return;

    try {
      setDeletingId(id);
      const response = await deleteJob(id);

      toast.success(response.message);

      setJobs((prevJobs) => prevJobs.filter((job) => job._id !== id));
      setConfirmDeleteId(null);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete job");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold">Recruiter Dashboard</h1>

        <Link
          to="/recruiter/create-job"
          className="w-full sm:w-auto text-center bg-blue-600 text-white px-5 py-2.5 sm:py-2 rounded-lg hover:bg-blue-700 transition"
        >
          + Post New Job
        </Link>
      </div>

      {loading ? (
        <Loader message="Loading your jobs..." />
      ) : (
        <div className="space-y-4">
          {jobs.length === 0 ? (
            <div className="bg-gray-100 rounded-lg p-6 sm:p-10 text-center">
              <h2 className="text-xl font-semibold">No Jobs Posted Yet</h2>

              <p className="text-gray-600 mt-2">
                Click "Post New Job" to create your first job.
              </p>
            </div>
          ) : (
            jobs.map((job) => {
              const isConfirming = confirmDeleteId === job._id;
              const isDeleting = deletingId === job._id;

              return (
                <article
                  key={job._id}
                  className="bg-white shadow rounded-lg p-4 sm:p-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4"
                >
                  <div className="min-w-0 break-words">
                    <h2 className="text-lg sm:text-xl font-semibold">
                      {job.title}
                    </h2>

                    <p className="text-gray-700">{job.company}</p>

                    <p className="text-gray-600">{job.location}</p>
                  </div>

                  <div className="flex flex-wrap gap-2 sm:gap-3 shrink-0 items-center">
                    <Link
                      to={`/recruiter/edit-job/${job._id}`}
                      aria-label={`Edit ${job.title}`}
                      className="flex-1 sm:flex-none text-center bg-yellow-500 text-gray-950 font-medium px-4 py-2 rounded hover:bg-yellow-400 transition"
                    >
                      Edit
                    </Link>

                    {!isConfirming ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(job._id)}
                        disabled={Boolean(deletingId)}
                        aria-label={`Delete ${job.title}`}
                        className="flex-1 sm:flex-none text-center bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50 transition"
                      >
                        Delete
                      </button>
                    ) : (
                      <div
                        role="alert"
                        className="w-full sm:w-auto flex flex-wrap items-center gap-2 bg-red-50 border border-red-200 rounded-lg p-2"
                      >
                        <span className="text-sm text-red-700 font-medium">
                          Delete "{job.title}"?
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(job._id)}
                          disabled={isDeleting}
                          className="bg-red-600 text-white text-sm px-3 py-1.5 rounded hover:bg-red-700 disabled:opacity-50 transition"
                        >
                          {isDeleting ? "Deleting..." : "Confirm Delete"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={isDeleting}
                          className="border border-gray-300 bg-white text-gray-800 text-sm px-3 py-1.5 rounded hover:bg-gray-100 disabled:opacity-50 transition"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    <Link
                      to={`/recruiter/jobs/${job._id}/applicants`}
                      aria-label={`View applicants for ${job.title}`}
                      className="w-full sm:w-auto text-center bg-green-700 text-white px-4 py-2 rounded hover:bg-green-800 transition"
                    >
                      View Applicants
                    </Link>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default RecruiterDashboard;
