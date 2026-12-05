import { useEffect, useRef, useState } from "react";
import { getAllJobs } from "../services/job.service.js";
import JobCard from "../components/JobCard";
import Loader from "../components/Loader";

function Home() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSlowLoad, setIsSlowLoad] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");

  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState("");
  const [experience, setExperience] = useState("");

  const requestIdRef = useRef(0);

  useEffect(() => {
    if (keyword === debouncedKeyword) {
      return;
    }

    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword);
    }, 500);

    return () => {
      clearTimeout(timer);
    };
  }, [keyword, debouncedKeyword]);

  useEffect(() => {
    const controller = new AbortController();
    const currentRequestId = ++requestIdRef.current;

    const loadJobs = async () => {
      setLoading(true);
      setError(null);
      setIsSlowLoad(false);

      const slowTimer = setTimeout(() => {
        if (
          !controller.signal.aborted &&
          currentRequestId === requestIdRef.current
        ) {
          setIsSlowLoad(true);
        }
      }, 4000);

      try {
        const response = await getAllJobs(
          debouncedKeyword,
          location,
          jobType,
          experience,
          { signal: controller.signal },
        );

        if (
          controller.signal.aborted ||
          currentRequestId !== requestIdRef.current
        ) {
          return;
        }

        setJobs(response?.data?.jobs ?? []);
      } catch (err) {
        if (
          err?.name === "CanceledError" ||
          err?.code === "ERR_CANCELED" ||
          controller.signal.aborted ||
          currentRequestId !== requestIdRef.current
        ) {
          return;
        }

        setError(
          err?.response?.data?.message ||
            "Unable to load jobs right now. Please try again.",
        );
      } finally {
        clearTimeout(slowTimer);
        if (
          !controller.signal.aborted &&
          currentRequestId === requestIdRef.current
        ) {
          setLoading(false);
          setIsSlowLoad(false);
        }
      }
    };

    loadJobs();

    return () => {
      controller.abort();
    };
  }, [debouncedKeyword, location, jobType, experience, retryCount]);

  const hasActiveFilters = Boolean(
    keyword || debouncedKeyword || location || jobType || experience,
  );

  const handleResetFilters = () => {
    setKeyword("");
    setDebouncedKeyword("");
    setLocation("");
    setJobType("");
    setExperience("");
  };

  const handleRetry = () => {
    setRetryCount((prev) => prev + 1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6">
      <section aria-label="Search and filter jobs">
        <div className="mb-6 sm:mb-8">
          <label htmlFor="job-search" className="sr-only">
            Search jobs by title or company
          </label>
          <input
            id="job-search"
            type="text"
            placeholder="Search by job title or company..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full border rounded-lg px-4 py-3 text-sm sm:text-base"
          />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:flex-wrap gap-3 sm:gap-4 mb-8">
          {/* Location */}
          <div>
            <label htmlFor="filter-location" className="sr-only">
              Filter by location
            </label>
            <select
              id="filter-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full lg:w-auto border rounded-lg px-3 sm:px-4 py-2.5 bg-white text-sm sm:text-base"
            >
              <option value="">All Locations</option>
              <option value="Bangalore">Bangalore</option>
              <option value="Delhi">Delhi</option>
              <option value="Mumbai">Mumbai</option>
            </select>
          </div>

          {/* Job Type */}
          <div>
            <label htmlFor="filter-job-type" className="sr-only">
              Filter by job type
            </label>
            <select
              id="filter-job-type"
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              className="w-full lg:w-auto border rounded-lg px-3 sm:px-4 py-2.5 bg-white text-sm sm:text-base"
            >
              <option value="">All Job Types</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
            </select>
          </div>

          {/* Experience */}
          <div>
            <label htmlFor="filter-experience" className="sr-only">
              Filter by experience level
            </label>
            <select
              id="filter-experience"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              className="w-full lg:w-auto border rounded-lg px-3 sm:px-4 py-2.5 bg-white text-sm sm:text-base"
            >
              <option value="">All Experience</option>
              <option value="Fresher">Fresher</option>
              <option value="Junior">Junior</option>
              <option value="Mid-Level">Mid-Level</option>
              <option value="Senior">Senior</option>
            </select>
          </div>
        </div>
      </section>

      <section aria-labelledby="latest-jobs-heading">
        <h1
          id="latest-jobs-heading"
          className="text-2xl sm:text-3xl font-bold mb-4 sm:mb-6"
        >
          Latest Jobs
        </h1>

        {loading ? (
          <Loader
            variant="skeleton"
            message={
              isSlowLoad
                ? "Server is waking up, please wait..."
                : "Loading jobs..."
            }
          />
        ) : error ? (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-lg p-6 sm:p-8 text-center"
          >
            <p className="text-red-700 font-medium mb-4">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="w-full sm:w-auto bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition"
            >
              Retry
            </button>
          </div>
        ) : jobs.length === 0 ? (
          <div className="bg-gray-50 border rounded-lg p-6 sm:p-8 text-center">
            <p className="text-gray-700 font-medium">No jobs found.</p>
            <p className="text-gray-600 mt-1">
              {hasActiveFilters
                ? "Try adjusting your search or filter criteria."
                : "Check back later for new job postings."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 w-full sm:w-auto bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 transition"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((job) => (
              <JobCard key={job._id} job={job} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Home;
