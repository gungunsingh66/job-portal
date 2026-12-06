import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";

import { uploadResume, removeResume } from "../../services/auth.service.js";
import { loginSuccess } from "../../features/auth/authSlice.js";
import { useDocumentMeta } from "../../hooks/useDocumentMeta";

function Profile() {
  useDocumentMeta({
    title: "My Profile | Job Portal",
    description: "Manage your profile and uploaded resume.",
    robots: "noindex, nofollow",
  });
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [removing, setRemoving] = useState(false);

  const handleFileChange = (event) => {
    const file = event.target.files[0];

    if (!file) return;

    if (file.type !== "application/pdf") {
      toast.error("Only PDF files are allowed");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Resume must be less than 5MB");
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a resume first");
      return;
    }

    try {
      setUploading(true);

      const response = await uploadResume(selectedFile);

      dispatch(
        loginSuccess({
          ...user,
          resume: response.data.resume,
        }),
      );

      setSelectedFile(null);

      toast.success("Resume uploaded successfully");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to upload resume");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveResume = async () => {
    try {
      setRemoving(true);
      const response = await removeResume();

      dispatch(
        loginSuccess({
          ...user,
          resume: null,
        }),
      );

      setConfirmingRemove(false);
      toast.success(response.message);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to remove resume");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-bold mb-6">My Profile</h1>

      {/* Personal Information */}
      <section
        aria-labelledby="personal-info-heading"
        className="border rounded-lg p-4 sm:p-6 mb-6"
      >
        <h2 id="personal-info-heading" className="text-xl font-semibold mb-4">
          Personal Information
        </h2>

        <p className="break-words">
          <span className="font-medium">Name:</span> {user?.name}
        </p>

        <p className="mt-2 break-all">
          <span className="font-medium">Email:</span> {user?.email}
        </p>

        <p className="mt-2">
          <span className="font-medium">Role:</span> {user?.role}
        </p>
      </section>

      {/* Resume */}
      <section
        aria-labelledby="resume-heading"
        className="border rounded-lg p-4 sm:p-6"
      >
        <h2 id="resume-heading" className="text-xl font-semibold mb-4">
          Resume
        </h2>

        {user?.resume ? (
          <div className="mb-5">
            <p className="text-gray-600 mb-3">Your current resume:</p>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={user.resume.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline py-1"
              >
                View Current Resume
                <span className="sr-only"> (opens in a new tab)</span>
              </a>

              {!confirmingRemove ? (
                <button
                  type="button"
                  onClick={() => setConfirmingRemove(true)}
                  className="w-full sm:w-auto text-red-600 border border-red-300 px-4 py-2 rounded-lg hover:bg-red-50 transition"
                >
                  Remove Resume
                </button>
              ) : (
                <div
                  role="alert"
                  className="w-full sm:w-auto flex flex-wrap items-center gap-2 bg-red-50 border border-red-200 rounded-lg p-3"
                >
                  <span className="text-sm text-red-700 font-medium">
                    Remove your resume?
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveResume}
                    disabled={removing}
                    className="bg-red-600 text-white text-sm px-3 py-1.5 rounded hover:bg-red-700 disabled:opacity-50 transition"
                  >
                    {removing ? "Removing..." : "Confirm Remove"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingRemove(false)}
                    disabled={removing}
                    className="border border-gray-300 bg-white text-gray-800 text-sm px-3 py-1.5 rounded hover:bg-gray-100 transition"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-gray-600 mb-5">No resume uploaded yet.</p>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
          <label
            htmlFor="resume-upload"
            className="inline-block w-full sm:w-auto text-center cursor-pointer rounded-lg focus-within:ring-2 focus-within:ring-blue-600"
          >
            <span className="inline-block w-full sm:w-auto bg-gray-100 border border-gray-300 px-4 py-2.5 sm:py-2 rounded-lg hover:bg-gray-200 transition">
              Choose Resume
            </span>

            <input
              id="resume-upload"
              type="file"
              accept=".pdf,application/pdf"
              aria-describedby="resume-upload-help"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={handleUpload}
            disabled={uploading || !selectedFile}
            className="w-full sm:w-auto bg-blue-600 text-white px-5 py-2.5 sm:py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {uploading
              ? "Uploading..."
              : user?.resume
                ? "Replace Resume"
                : "Upload Resume"}
          </button>
        </div>

        <p id="resume-upload-help" className="text-sm text-gray-600 mt-2">
          PDF files only, up to 5MB.
        </p>

        {selectedFile && (
          <p className="text-gray-700 mt-3 break-all">
            Selected: {selectedFile.name}
          </p>
        )}
      </section>
    </div>
  );
}

export default Profile;
