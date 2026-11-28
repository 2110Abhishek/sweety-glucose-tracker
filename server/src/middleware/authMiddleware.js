const env = require("../config/env");
const { verifyToken } = require("../utils/jwt");
const { sendError } = require("../utils/response");

function authMiddleware(req, res, next) {
  const token = req.cookies?.[env.cookieName];
  if (!token) {
    return sendError(res, {
      statusCode: 401,
      message: "Authentication required.",
    });
  }

  try {
    const decoded = verifyToken(token);
    if (!decoded || !decoded.id) {
      return sendError(res, {
        statusCode: 401,
        message: "Invalid or expired session. Please log in again.",
      });
    }
    req.user = { id: decoded.id };
    return next();
  } catch {
    return sendError(res, {
      statusCode: 401,
      message: "Invalid or expired session. Please log in again.",
    });
  }
}

module.exports = authMiddleware;

