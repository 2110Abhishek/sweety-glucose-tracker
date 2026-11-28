const userRepository = require("../repositories/userRepository");
const { sendError } = require("../utils/response");

function requireRole(...allowedRoles) {
  return async (req, res, next) => {
    try {
      const user = await userRepository.findById(req.user?.id);
      if (!user) {
        return sendError(res, {
          statusCode: 401,
          message: "Invalid or expired session. Please log in again.",
        });
      }

      if (!allowedRoles.includes(user.role)) {
        return sendError(res, {
          statusCode: 403,
          message: "You do not have permission to access this resource.",
        });
      }

      req.user.role = user.role;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

module.exports = requireRole;

