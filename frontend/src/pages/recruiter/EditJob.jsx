import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import JobForm from "../../components/JobForm";
import { getJobById, updateJob } from "../../services/job.service.js";
import { useDocumentMeta } from "../../hooks/useDocumentMeta";

function EditJob() {
  useDocumentMeta({
    title: "Edit Job | Job Portal",
    description: "Update an existing job posting on Job Portal.",
    robots: "noindex, nofollow",
  });
  const { id } = useParams();
  const navigate = useNavigate();

  const [initialValues, setInitialValues] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchJob = async () => {
      try {
        setLoading(true);
        setLoadError(null);

        const response = await getJobById(id, { signal: controller.signal });

        if (controller.signal.aborted) return;

        setInitialValues(response.data ?? null);
      } catch (err) {
        if (
          err?.name === "CanceledError" ||
          err?.code === "ERR_CANCELED" ||
          controller.signal.aborted
        ) {
          return;
        }
        setLoadError(
          err?.response?.data?.message || "Failed to load job details.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchJob();

    return () => {
      controller.abort();
    };
  }, [id, retryCount]);

  const handleUpdateJob = async (payload) => {
    try {
      const response = await updateJob(id, payload);

      toast.success(response.message);

      navigate("/recruiter/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update job");
    }
  };

  return (
    <JobForm
      mode="edit"
      initialValues={initialValues}
      loading={loading}
      loadError={loadError}
      onRetry={() => setRetryCount((prev) => prev + 1)}
      onSubmit={handleUpdateJob}
    />
  );
}

export default EditJob;
