const { AppError } = require("../utils/errors");
const { sendError } = require("../utils/response");

function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors,
    });
  }

  // Handle malformed JSON bodies cleanly
  if (err.type === "entity.parse.failed") {
    return sendError(res, {
      statusCode: 400,
      message: "Invalid JSON payload.",
    });
  }

  // Avoid leaking internal database or stack details in API responses
  if (process.env.NODE_ENV !== "test") {
    console.error("Unhandled error:", err);
  }

  return sendError(res, {
    statusCode: 500,
    message: "An unexpected internal server error occurred.",
  });
}

module.exports = errorHandler;

