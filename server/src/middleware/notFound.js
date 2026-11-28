const { sendError } = require("../utils/response");

function notFound(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

module.exports = notFound;

