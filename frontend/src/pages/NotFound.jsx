import { Link } from "react-router-dom";
import { useDocumentMeta } from "../hooks/useDocumentMeta";

function NotFound() {
  useDocumentMeta({
    title: "Page Not Found | Job Portal",
    description: "The page you are looking for does not exist.",
    robots: "noindex, nofollow",
  });
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12 text-center">
      <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
        404 Page Not Found
      </h1>
      <p className="text-gray-600 mb-6">
        The page you are looking for does not exist.
      </p>
      <Link
        to="/"
        className="w-full sm:w-auto bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 transition font-medium"
      >
        Back to Home
      </Link>
    </main>
  );
}

export default NotFound;
