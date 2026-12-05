import { Link } from "react-router-dom";

function JobCard({ job }) {
  return (
    <article className="bg-white shadow-md rounded-lg p-5 sm:p-6 border flex flex-col justify-between h-full min-w-0">
      <div>
        <h2 className="text-lg sm:text-xl font-bold break-words">{job.title}</h2>

        <p className="text-gray-700 mt-2 break-words">
          <strong>Company:</strong> {job.company}
        </p>

        <p className="text-gray-700 break-words">
          <strong>Location:</strong> {job.location}
        </p>

        <p className="text-gray-700 break-words">
          <strong>Salary:</strong> ₹{job.salary?.toLocaleString()}
        </p>
      </div>

      <div className="mt-4">
        <Link
          to={`/jobs/${job._id}`}
          aria-label={`View details for ${job.title} at ${job.company}`}
          className="inline-block w-full sm:w-auto text-center bg-blue-600 text-white px-4 py-2.5 sm:py-2 rounded hover:bg-blue-700 transition"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}

export default JobCard;
