const readingService = require("../services/readingService");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/response");

const createReading = asyncHandler(async (req, res) => {
  const { reading_date, time_slot, value } = req.body;
  const reading = await readingService.createReading({
    userId: req.user.id,
    readingDate: reading_date,
    timeSlot: time_slot,
    value,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: "Reading created successfully.",
    data: reading,
  });
});

const listReadings = asyncHandler(async (req, res) => {
  const { date, page, limit } = req.query;
  const result = await readingService.listReadings(req.user.id, {
    date,
    page,
    limit,
  });
  return sendSuccess(res, {
    statusCode: 200,
    data: result.readings,
    pagination: result.pagination,
  });
});

const getReadingById = asyncHandler(async (req, res) => {
  const reading = await readingService.getReadingById(req.params.id, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    data: reading,
  });
});

const updateReading = asyncHandler(async (req, res) => {
  const { reading_date, time_slot, value } = req.body;
  const reading = await readingService.updateReading({
    id: req.params.id,
    userId: req.user.id,
    readingDate: reading_date,
    timeSlot: time_slot,
    value,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: "Reading updated successfully.",
    data: reading,
  });
});

const deleteReading = asyncHandler(async (req, res) => {
  await readingService.deleteReading(req.params.id, req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Reading deleted successfully.",
  });
});

module.exports = {
  createReading,
  listReadings,
  getReadingById,
  updateReading,
  deleteReading,
};

