const { sendError } = require("../utils/response");

function validateRequest(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message,
      }));
      return sendError(res, {
        statusCode: 400,
        message: errors[0]?.message || "Validation failed.",
        errors,
      });
    }
    req[source] = result.data;
    return next();
  };
}

module.exports = validateRequest;

