function Loader({ message = "Loading...", variant = "spinner" }) {
  if (variant === "skeleton") {
    return (
      <div>
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-center gap-3 mb-6 text-center"
        >
          <div
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent shrink-0"
          />
          <p className="text-sm sm:text-base text-gray-600">{message}</p>
        </div>

        <div
          aria-hidden="true"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className="bg-white shadow-md rounded-lg p-5 sm:p-6 border animate-pulse"
            >
              <div className="h-6 bg-gray-200 rounded w-3/4 mb-4" />
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-2/5 mb-2" />
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-5" />
              <div className="h-10 bg-gray-200 rounded w-full sm:w-32" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center py-12 text-center"
    >
      <div
        aria-hidden="true"
        className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"
      />
      <p className="mt-4 text-gray-600">{message}</p>
    </div>
  );
}

export default Loader;
