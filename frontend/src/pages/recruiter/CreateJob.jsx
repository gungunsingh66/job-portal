import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { createJob } from "../../services/job.service.js";

function CreateJob() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const navigate = useNavigate();

  const onSubmit = async (data) => {
    try {
      const payload = {
        ...data,
        requirements: data.requirements
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };

      const response = await createJob(payload);

      toast.success(response.message);

      navigate("/recruiter/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create job");
    }
  };

  return (
    <div className="px-4 py-6 sm:px-6 sm:py-10">
      <div className="max-w-3xl mx-auto bg-white shadow-lg rounded-lg p-5 sm:p-8">
        <h1 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8">
          Create Job
        </h1>

        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-5">
            <label htmlFor="job-title" className="block mb-2 font-medium">
              Job Title
            </label>

            <input
              id="job-title"
              type="text"
              placeholder="Enter Job Title"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "create-title-error" : undefined}
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              {...register("title", {
                required: "Job title is required",
                validate: (value) =>
                  value.trim() !== "" || "Job title cannot be empty",
              })}
            />

            {errors.title && (
              <p
                id="create-title-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label htmlFor="job-company" className="block mb-2 font-medium">
              Company
            </label>

            <input
              id="job-company"
              type="text"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="Google"
              aria-invalid={Boolean(errors.company)}
              aria-describedby={
                errors.company ? "create-company-error" : undefined
              }
              {...register("company", {
                required: "Company name is required",
                validate: (value) =>
                  value.trim() !== "" || "Company name cannot be empty",
              })}
            />

            {errors.company && (
              <p
                id="create-company-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.company.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label htmlFor="job-location" className="block mb-2 font-medium">
              Location
            </label>

            <input
              id="job-location"
              type="text"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="Bangalore"
              aria-invalid={Boolean(errors.location)}
              aria-describedby={
                errors.location ? "create-location-error" : undefined
              }
              {...register("location", {
                required: "Location is required",
                validate: (value) =>
                  value.trim() !== "" || "Location cannot be empty",
              })}
            />

            {errors.location && (
              <p
                id="create-location-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.location.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label htmlFor="job-salary" className="block mb-2 font-medium">
              Salary
            </label>

            <input
              id="job-salary"
              type="number"
              min="0"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="1200000"
              aria-invalid={Boolean(errors.salary)}
              aria-describedby={
                errors.salary ? "create-salary-error" : undefined
              }
              {...register("salary", {
                required: "Salary is required",
                valueAsNumber: true,
                validate: (value) =>
                  (Number.isFinite(value) && value >= 0) ||
                  "Salary must be a non-negative number",
              })}
            />

            {errors.salary && (
              <p
                id="create-salary-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.salary.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label htmlFor="job-type" className="block mb-2 font-medium">
              Job Type
            </label>

            <select
              id="job-type"
              className="w-full min-w-0 border rounded-lg p-3 bg-white text-sm sm:text-base"
              aria-invalid={Boolean(errors.jobType)}
              aria-describedby={
                errors.jobType ? "create-jobtype-error" : undefined
              }
              {...register("jobType", {
                required: "Job Type is required",
              })}
            >
              <option value="">Select Job Type</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
            </select>

            {errors.jobType && (
              <p
                id="create-jobtype-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.jobType.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label htmlFor="job-experience" className="block mb-2 font-medium">
              Experience Level
            </label>

            <select
              id="job-experience"
              className="w-full min-w-0 border rounded-lg p-3 bg-white text-sm sm:text-base"
              aria-invalid={Boolean(errors.experienceLevel)}
              aria-describedby={
                errors.experienceLevel ? "create-experience-error" : undefined
              }
              {...register("experienceLevel", {
                required: "Experience Level is required",
              })}
            >
              <option value="">Select Experience</option>
              <option value="Fresher">Fresher</option>
              <option value="Junior">Junior</option>
              <option value="Mid-Level">Mid-Level</option>
              <option value="Senior">Senior</option>
            </select>

            {errors.experienceLevel && (
              <p
                id="create-experience-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.experienceLevel.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label
              htmlFor="job-description"
              className="block mb-2 font-medium"
            >
              Description
            </label>

            <textarea
              id="job-description"
              rows="5"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="Write Job Description..."
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? "create-description-error" : undefined
              }
              {...register("description", {
                required: "Description is required",
                validate: (value) =>
                  value.trim() !== "" || "Description cannot be empty",
              })}
            />

            {errors.description && (
              <p
                id="create-description-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="mb-6">
            <label
              htmlFor="job-requirements"
              className="block mb-2 font-medium"
            >
              Requirements
            </label>

            <textarea
              id="job-requirements"
              rows="4"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="React, Node.js, Express.js, MongoDB"
              aria-invalid={Boolean(errors.requirements)}
              aria-describedby={
                errors.requirements ? "create-requirements-error" : undefined
              }
              {...register("requirements", {
                required: "Requirements are required",
                validate: (value) => {
                  const items = String(value || "")
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean);
                  return (
                    items.length > 0 || "Please enter at least one requirement"
                  );
                },
              })}
            />

            {errors.requirements && (
              <p
                id="create-requirements-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.requirements.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {isSubmitting ? "Creating Job..." : "Create Job"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CreateJob;
