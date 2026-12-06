import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";

import Loader from "./Loader";

const JOB_TYPES = ["Full-time", "Part-time", "Internship", "Contract"];
const EXPERIENCE_LEVELS = ["Fresher", "Junior", "Mid-Level", "Senior"];

const TEXT_FIELDS = [
  {
    name: "title",
    label: "Job Title",
    type: "text",
    placeholder: "Enter Job Title",
    idSuffix: "job-title",
    errorSuffix: "title-error",
    rules: {
      required: "Job title is required",
      validate: (value) =>
        String(value || "").trim() !== "" || "Job title cannot be empty",
    },
  },
  {
    name: "company",
    label: "Company",
    type: "text",
    placeholder: "Google",
    idSuffix: "job-company",
    errorSuffix: "company-error",
    rules: {
      required: "Company name is required",
      validate: (value) =>
        String(value || "").trim() !== "" || "Company name cannot be empty",
    },
  },
  {
    name: "location",
    label: "Location",
    type: "text",
    placeholder: "Bangalore",
    idSuffix: "job-location",
    errorSuffix: "location-error",
    rules: {
      required: "Location is required",
      validate: (value) =>
        String(value || "").trim() !== "" || "Location cannot be empty",
    },
  },
  {
    name: "salary",
    label: "Salary",
    type: "number",
    min: "0",
    placeholder: "1200000",
    idSuffix: "job-salary",
    errorSuffix: "salary-error",
    rules: {
      required: "Salary is required",
      valueAsNumber: true,
      validate: (value) =>
        (Number.isFinite(value) && value >= 0) ||
        "Salary must be a non-negative number",
    },
  },
];

const SELECT_FIELDS = [
  {
    name: "jobType",
    label: "Job Type",
    emptyLabel: "Select Job Type",
    options: JOB_TYPES,
    idSuffix: "job-type",
    errorSuffix: "jobtype-error",
    rules: { required: "Job Type is required" },
  },
  {
    name: "experienceLevel",
    label: "Experience Level",
    emptyLabel: "Select Experience",
    options: EXPERIENCE_LEVELS,
    idSuffix: "job-experience",
    errorSuffix: "experience-error",
    rules: { required: "Experience Level is required" },
  },
];

const normalizeInitialValues = (values) => {
  if (!values) return undefined;

  return {
    ...values,
    requirements: Array.isArray(values.requirements)
      ? values.requirements.join(", ")
      : (values.requirements ?? ""),
  };
};

function JobFormFields({
  isEdit,
  heading,
  submitLabel,
  submittingLabel,
  normalizedValues,
  onSubmit,
  submitting,
}) {
  const errorPrefix = isEdit ? "edit" : "create";
  const inputPrefix = isEdit ? "edit-" : "";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: normalizedValues,
    values: normalizedValues,
  });

  const handleFormSubmit = async (data) => {
    const payload = {
      ...data,
      requirements: String(data.requirements || "")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    };

    await onSubmit(payload);
  };

  const isBusy = isSubmitting || submitting;

  return (
    <div className="px-4 py-6 sm:px-6 sm:py-10">
      <div className="max-w-3xl mx-auto bg-white shadow-lg rounded-lg p-5 sm:p-8">
        <h1 className="text-2xl sm:text-3xl font-bold mb-6 sm:mb-8">
          {heading}
        </h1>

        <form noValidate onSubmit={handleSubmit(handleFormSubmit)}>
          {TEXT_FIELDS.map((field) => {
            const inputId = `${inputPrefix}${field.idSuffix}`;
            const errorId = `${errorPrefix}-${field.errorSuffix}`;
            const fieldError = errors[field.name];

            return (
              <div key={field.name} className="mb-5">
                <label htmlFor={inputId} className="block mb-2 font-medium">
                  {field.label}
                </label>

                <input
                  id={inputId}
                  type={field.type}
                  min={field.min}
                  placeholder={field.placeholder}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? errorId : undefined}
                  className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
                  {...register(field.name, field.rules)}
                />

                {fieldError && (
                  <p
                    id={errorId}
                    role="alert"
                    className="text-red-600 text-sm mt-1"
                  >
                    {fieldError.message}
                  </p>
                )}
              </div>
            );
          })}

          {SELECT_FIELDS.map((field) => {
            const inputId = `${inputPrefix}${field.idSuffix}`;
            const errorId = `${errorPrefix}-${field.errorSuffix}`;
            const fieldError = errors[field.name];

            return (
              <div key={field.name} className="mb-5">
                <label htmlFor={inputId} className="block mb-2 font-medium">
                  {field.label}
                </label>

                <select
                  id={inputId}
                  className="w-full min-w-0 border rounded-lg p-3 bg-white text-sm sm:text-base"
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={fieldError ? errorId : undefined}
                  {...register(field.name, field.rules)}
                >
                  <option value="">{field.emptyLabel}</option>
                  {field.options.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>

                {fieldError && (
                  <p
                    id={errorId}
                    role="alert"
                    className="text-red-600 text-sm mt-1"
                  >
                    {fieldError.message}
                  </p>
                )}
              </div>
            );
          })}

          <div className="mb-5">
            <label
              htmlFor={`${inputPrefix}job-description`}
              className="block mb-2 font-medium"
            >
              Description
            </label>

            <textarea
              id={`${inputPrefix}job-description`}
              rows="5"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="Write Job Description..."
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description
                  ? `${errorPrefix}-description-error`
                  : undefined
              }
              {...register("description", {
                required: "Description is required",
                validate: (value) =>
                  String(value || "").trim() !== "" ||
                  "Description cannot be empty",
              })}
            />

            {errors.description && (
              <p
                id={`${errorPrefix}-description-error`}
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="mb-6">
            <label
              htmlFor={`${inputPrefix}job-requirements`}
              className="block mb-2 font-medium"
            >
              Requirements
            </label>

            <textarea
              id={`${inputPrefix}job-requirements`}
              rows="4"
              className="w-full min-w-0 border rounded-lg p-3 text-sm sm:text-base"
              placeholder="React, Node.js, Express.js, MongoDB"
              aria-invalid={Boolean(errors.requirements)}
              aria-describedby={
                errors.requirements
                  ? `${errorPrefix}-requirements-error`
                  : undefined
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
                id={`${errorPrefix}-requirements-error`}
                role="alert"
                className="text-red-600 text-sm mt-1"
              >
                {errors.requirements.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isBusy}
            className="w-full bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {isBusy ? submittingLabel : submitLabel}
          </button>
        </form>
      </div>
    </div>
  );
}

/**
 * Reusable create/edit job form shared by recruiter job management pages.
 */
function JobForm({
  mode = "create",
  heading,
  submitLabel,
  submittingLabel,
  initialValues = null,
  onSubmit,
  loading = false,
  loadingMessage = "Loading job details...",
  loadError = null,
  onRetry,
  submitting = false,
}) {
  const isEdit = mode === "edit";
  const resolvedHeading = heading ?? (isEdit ? "Edit Job" : "Create Job");
  const resolvedSubmitLabel =
    submitLabel ?? (isEdit ? "Update Job" : "Create Job");
  const resolvedSubmittingLabel =
    submittingLabel ?? (isEdit ? "Updating Job..." : "Creating Job...");

  if (loading) {
    return (
      <div className="px-4 py-6 sm:px-6 sm:py-10">
        <div className="max-w-3xl mx-auto bg-white shadow-lg rounded-lg p-5 sm:p-8">
          <Loader message={loadingMessage} />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="px-4 py-6 sm:px-6 sm:py-10">
        <div
          role="alert"
          className="max-w-3xl mx-auto bg-red-50 border border-red-200 rounded-lg p-6 sm:p-8 text-center"
        >
          <p className="text-red-700 font-medium mb-4">{loadError}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 transition"
              >
                Retry
              </button>
            )}
            <Link
              to="/recruiter/dashboard"
              className="border border-gray-300 bg-white text-gray-800 px-5 py-2 rounded-lg hover:bg-gray-100 transition"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <JobFormFields
      isEdit={isEdit}
      heading={resolvedHeading}
      submitLabel={resolvedSubmitLabel}
      submittingLabel={resolvedSubmittingLabel}
      normalizedValues={normalizeInitialValues(initialValues)}
      onSubmit={onSubmit}
      submitting={submitting}
    />
  );
}

export default JobForm;
