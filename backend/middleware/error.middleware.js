export const createErrorHandler =
  (env = process.env) =>
  (err, req, res, _next) => {
    let statusCode = err.statusCode || err.status || 500;
    let message = err.message || "Internal Server Error";
    let errors = err.errors || [];

    if (err.name === "MulterError") {
      statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      message =
        err.code === "LIMIT_FILE_SIZE"
          ? "File size exceeds 5MB limit"
          : err.message;
    } else if (err.name === "CastError") {
      statusCode = 400;
      message = "Invalid resource ID";
    } else if (err.name === "ValidationError") {
      statusCode = 400;
      message = "Validation failed";
      errors = Object.values(err.errors || {}).map((e) => ({
        field: e.path,
        message: e.message,
      }));
    } else if (err.code === 11000) {
      statusCode = 409;
      message = "Duplicate resource already exists";
    } else if (statusCode >= 500 && env?.NODE_ENV === "production") {
      message = "Internal Server Error";
      errors = [];
    }

    return res.status(statusCode).json({
      success: false,
      message,
      errors,
      data: null,
    });
  };

const errorHandler = createErrorHandler(process.env);

export { errorHandler };
