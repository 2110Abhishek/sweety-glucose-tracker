const reportService = require("../services/reportService");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/response");

const getReports = asyncHandler(async (req, res) => {
  const reports = await reportService.getReports({
    userId: req.user.id,
    date: req.query.date,
  });

  return sendSuccess(res, {
    statusCode: 200,
    data: reports,
  });
});

module.exports = {
  getReports,
};

