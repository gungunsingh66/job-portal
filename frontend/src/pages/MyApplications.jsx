import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getMyApplications } from "../services/application.service.js";
import Loader from "../components/Loader";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

function MyApplications() {
  useDocumentMeta({
    title: "My Applications | Job Portal",
    description: "View the status of jobs you have applied to.",
    robots: "noindex, nofollow",
  });
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const response = await getMyApplications();

      setApplications(response.data ?? []);
    } catch {
      toast.error("Failed to load applications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8">
        My Applications
      </h1>

      {loading ? (
        <Loader message="Loading your applications..." />
      ) : applications.length === 0 ? (
        <div className="bg-white shadow rounded-lg p-6 sm:p-8 text-center">
          <p className="text-gray-600">You haven't applied to any jobs yet.</p>
        </div>
      ) : (
        applications.map((application) => (
          <article
            key={application._id}
            className="bg-white shadow rounded-xl p-4 sm:p-6 mb-5 sm:mb-6"
          >
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
              <div className="min-w-0 break-words">
                <h2 className="text-xl sm:text-2xl font-bold">
                  {application.job?.title || "Job unavailable"}
                </h2>

                <p className="text-gray-600 mt-1">
                  {application.job?.company || "N/A"}
                </p>

                <p className="text-gray-600">
                  <span aria-hidden="true">📍 </span>
                  {application.job?.location || "N/A"}
                </p>
              </div>

              <span
                className={`self-start shrink-0 px-3.5 py-1.5 rounded-full text-sm font-semibold ${
                  application.status === "Pending"
                    ? "bg-yellow-500 text-gray-950"
                    : application.status === "Accepted"
                      ? "bg-green-700 text-white"
                      : "bg-red-600 text-white"
                }`}
              >
                {application.status}
              </span>
            </div>

            <hr className="my-4 sm:my-5" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-gray-600">Salary</p>

                <p className="font-semibold">
                  {application.job?.salary !== undefined
                    ? `₹${application.job.salary.toLocaleString()}`
                    : "N/A"}
                </p>
              </div>

              <div>
                <p className="text-gray-600">Job Type</p>

                <p className="font-semibold">
                  {application.job?.jobType || "N/A"}
                </p>
              </div>

              <div className="min-w-0 break-words">
                <p className="text-gray-600">Recruiter</p>

                <p className="font-semibold">
                  {application.job?.recruiter?.name || "N/A"}
                </p>
              </div>

              <div>
                <p className="text-gray-600">Applied On</p>

                <p className="font-semibold">
                  {new Date(application.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </article>
        ))
      )}
    </div>
  );
}

export default MyApplications;
