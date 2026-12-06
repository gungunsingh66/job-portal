import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { register as registerUser } from "../services/auth.service.js";
import { emailValidation, passwordValidation } from "../utils/validation.js";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

function Register() {
  useDocumentMeta({
    title: "Create Account | Job Portal",
    description: "Create a Job Seeker or Recruiter account on Job Portal.",
    robots: "noindex, follow",
  });
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      role: "jobseeker",
    },
  });

  const onSubmit = async (data) => {
    try {
      const response = await registerUser(data);

      toast.success(response.message);

      navigate("/login");
    } catch (error) {
      toast.error(
        error.response?.data?.errors?.[0]?.message ||
          error.response?.data?.message ||
          "Registration Failed",
      );
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center bg-gray-100 px-4 py-8">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="w-full max-w-lg bg-white rounded-xl shadow-lg p-6 sm:p-8"
      >
        <h1 className="text-2xl sm:text-3xl font-bold text-center mb-6 sm:mb-8 text-blue-600">
          Create Account
        </h1>

        <div className="mb-5">
          <label htmlFor="name" className="block mb-2 font-medium">
            Full Name
          </label>

          <input
            type="text"
            id="name"
            placeholder="Enter your full name"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "register-name-error" : undefined}
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 sm:py-2 outline-transparent focus:ring-2 focus:ring-blue-600"
            {...register("name", {
              required: "Name is required",
            })}
          />

          {errors.name && (
            <p
              id="register-name-error"
              role="alert"
              className="text-red-600 text-sm mt-1"
            >
              {errors.name.message}
            </p>
          )}
        </div>

        <div className="mb-5">
          <label htmlFor="email" className="block mb-2 font-medium">
            Email
          </label>

          <input
            type="email"
            id="email"
            placeholder="Enter your email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={
              errors.email ? "register-email-error" : undefined
            }
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 sm:py-2 outline-transparent focus:ring-2 focus:ring-blue-600"
            {...register("email", emailValidation)}
          />

          {errors.email && (
            <p
              id="register-email-error"
              role="alert"
              className="text-red-600 text-sm mt-1"
            >
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="mb-5">
          <label htmlFor="password" className="block mb-2 font-medium">
            Password
          </label>

          <input
            type="password"
            id="password"
            placeholder="Enter password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? "register-password-error" : undefined
            }
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 sm:py-2 outline-transparent focus:ring-2 focus:ring-blue-600"
            {...register("password", passwordValidation)}
          />

          {errors.password && (
            <p
              id="register-password-error"
              role="alert"
              className="text-red-600 text-sm mt-1"
            >
              {errors.password.message}
            </p>
          )}
        </div>

        <fieldset className="mb-6">
          <legend className="block mb-2 font-medium">Register As</legend>

          <div className="flex flex-wrap gap-4 sm:gap-6">
            <label className="flex items-center gap-2 py-1 cursor-pointer">
              <input
                type="radio"
                value="jobseeker"
                {...register("role", {
                  required: "Please select a role",
                  validate: (value) =>
                    value === "jobseeker" ||
                    value === "recruiter" ||
                    "Role must be either jobseeker or recruiter",
                })}
              />
              Job Seeker
            </label>

            <label className="flex items-center gap-2 py-1 cursor-pointer">
              <input
                type="radio"
                value="recruiter"
                {...register("role", {
                  required: "Please select a role",
                  validate: (value) =>
                    value === "jobseeker" ||
                    value === "recruiter" ||
                    "Role must be either jobseeker or recruiter",
                })}
              />
              Recruiter
            </label>
          </div>

          {errors.role && (
            <p
              id="register-role-error"
              role="alert"
              className="text-red-600 text-sm mt-1"
            >
              {errors.role.message}
            </p>
          )}
        </fieldset>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-blue-600 text-white font-semibold py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
        >
          {isSubmitting ? "Registering..." : "Register"}
        </button>
      </form>
    </div>
  );
}

export default Register;
