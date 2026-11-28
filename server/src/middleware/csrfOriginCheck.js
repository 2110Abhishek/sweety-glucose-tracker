const env = require("../config/env");
const { sendError } = require("../utils/response");

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function csrfOriginCheck(req, res, next) {
  if (!MUTATING_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get("origin");
  if (origin && origin !== env.clientUrl) {
    return sendError(res, {
      statusCode: 403,
      message: "Cross-origin state-changing request blocked.",
    });
  }

  return next();
}

module.exports = csrfOriginCheck;

