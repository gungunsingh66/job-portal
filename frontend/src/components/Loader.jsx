function Loader({ message = "Loading..." }) {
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
