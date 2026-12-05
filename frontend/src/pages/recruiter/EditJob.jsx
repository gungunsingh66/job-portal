import { useParams, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";

import { getJobById, updateJob } from "../../services/job.service.js";

function EditJob() {
  const { id } = useParams();

  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  useEffect(() => {
    let isActive = true;

    const fetchJob = async () => {
      try {
        const response = await getJobById(id);

        if (!isActive) return;

        reset({
          ...response.data,
          requirements: (response.data.requirements || []).join(", "),
        });
      } catch {
        if (isActive) {
          toast.error("Failed to load job details");
        }
      }
    };

    fetchJob();

    return () => {
      isActive = false;
    };
  }, [id, reset]);

  const onSubmit = async (data) => {
    try {
      data.requirements = data.requirements
        .split(",")
        .map((item) => item.trim());

      const response = await updateJob(id, data);

      toast.success(response.message);

      navigate("/recruiter/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update job");
    }
  };

  return (
    <div className="px-4 py-6 sm:px-6 sm:py-10">
      <div className="max-w-3xl mx-auto bg-white shadow-lg rounded-lg p-5 sm:p-8">
        <h1 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8">
          Edit Job
        </h1>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-5">
            <label htmlFor="edit-job-title" className="block mb-2 font-medium">
              Job Title
            </label>

            <input
              id="edit-job-title"
              type="text"
              placeholder="Enter Job Title"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? "edit-title-error" : undefined}
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              {...register("title", {
                required: "Job title is required",
              })}
            />

            {errors.title && (
              <p
                id="edit-title-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label
              htmlFor="edit-job-company"
              className="block mb-2 font-medium"
            >
              Company
            </label>

            <input
              id="edit-job-company"
              type="text"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="Google"
              aria-invalid={Boolean(errors.company)}
              aria-describedby={
                errors.company ? "edit-company-error" : undefined
              }
              {...register("company", {
                required: "Company name is required",
              })}
            />

            {errors.company && (
              <p
                id="edit-company-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.company.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label
              htmlFor="edit-job-location"
              className="block mb-2 font-medium"
            >
              Location
            </label>

            <input
              id="edit-job-location"
              type="text"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="Bangalore"
              aria-invalid={Boolean(errors.location)}
              aria-describedby={
                errors.location ? "edit-location-error" : undefined
              }
              {...register("location", {
                required: "Location is required",
              })}
            />

            {errors.location && (
              <p
                id="edit-location-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.location.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label
              htmlFor="edit-job-salary"
              className="block mb-2 font-medium"
            >
              Salary
            </label>

            <input
              id="edit-job-salary"
              type="number"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="1200000"
              aria-invalid={Boolean(errors.salary)}
              aria-describedby={errors.salary ? "edit-salary-error" : undefined}
              {...register("salary", {
                required: "Salary is required",
              })}
            />

            {errors.salary && (
              <p
                id="edit-salary-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.salary.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label htmlFor="edit-job-type" className="block mb-2 font-medium">
              Job Type
            </label>

            <select
              id="edit-job-type"
              className="w-full min-w-0 border rounded-lg p-3 bg-white text-sm sm:text-base"
              aria-invalid={Boolean(errors.jobType)}
              aria-describedby={
                errors.jobType ? "edit-jobtype-error" : undefined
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
                id="edit-jobtype-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.jobType.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label
              htmlFor="edit-job-experience"
              className="block mb-2 font-medium"
            >
              Experience Level
            </label>

            <select
              id="edit-job-experience"
              className="w-full min-w-0 border rounded-lg p-3 bg-white text-sm sm:text-base"
              aria-invalid={Boolean(errors.experienceLevel)}
              aria-describedby={
                errors.experienceLevel ? "edit-experience-error" : undefined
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
                id="edit-experience-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.experienceLevel.message}
              </p>
            )}
          </div>

          <div className="mb-5">
            <label
              htmlFor="edit-job-description"
              className="block mb-2 font-medium"
            >
              Description
            </label>

            <textarea
              id="edit-job-description"
              rows="5"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="Write Job Description..."
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? "edit-description-error" : undefined
              }
              {...register("description", {
                required: "Description is required",
              })}
            />

            {errors.description && (
              <p
                id="edit-description-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="mb-6">
            <label
              htmlFor="edit-job-requirements"
              className="block mb-2 font-medium"
            >
              Requirements
            </label>

            <textarea
              id="edit-job-requirements"
              rows="4"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="React, Node.js, Express.js, MongoDB"
              aria-invalid={Boolean(errors.requirements)}
              aria-describedby={
                errors.requirements ? "edit-requirements-error" : undefined
              }
              {...register("requirements", {
                required: "Requirements are required",
              })}
            />

            {errors.requirements && (
              <p
                id="edit-requirements-error"
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.requirements.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 transition"
          >
            Update Job
          </button>
        </form>
      </div>
    </div>
  );
}

export default EditJob;
