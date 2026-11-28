function sendSuccess(res, { statusCode = 200, message, data, pagination } = {}) {
  const payload = { success: true };
  if (message !== undefined) {
    payload.message = message;
  }
  if (data !== undefined) {
    payload.data = data;
  }
  if (pagination !== undefined) {
    payload.pagination = pagination;
  }
  return res.status(statusCode).json(payload);
}

function sendError(res, { statusCode = 500, message, errors = [] } = {}) {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}

module.exports = {
  sendSuccess,
  sendError,
};
