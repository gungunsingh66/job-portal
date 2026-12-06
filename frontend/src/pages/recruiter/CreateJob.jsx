import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import JobForm from "../../components/JobForm";
import { createJob } from "../../services/job.service.js";

function CreateJob() {
  const navigate = useNavigate();

  const handleCreateJob = async (payload) => {
    try {
      const response = await createJob(payload);

      toast.success(response.message);

      navigate("/recruiter/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create job");
    }
  };

  return <JobForm mode="create" onSubmit={handleCreateJob} />;
}

export default CreateJob;
