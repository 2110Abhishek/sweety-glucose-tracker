const readingRepository = require("../repositories/readingRepository");
const { isFutureDate, isValidDateString } = require("../utils/dateUtils");
const { formatDuplicateSlotMessage } = require("../utils/slots");
const { AppError } = require("../utils/errors");

function assertNotFutureDate(dateStr) {
  if (isFutureDate(dateStr)) {
    throw new AppError(400, "Reading date cannot be in the future.", [
      {
        field: "reading_date",
        message: "Reading date cannot be in the future.",
      },
    ]);
  }
}

async function createReading({ userId, readingDate, timeSlot, value }) {
  assertNotFutureDate(readingDate);

  try {
    return await readingRepository.createReading({
      userId,
      readingDate,
      timeSlot,
      value,
    });
  } catch (error) {
    if (error.code === "23505") {
      throw new AppError(409, formatDuplicateSlotMessage(timeSlot), [
        {
          field: "time_slot",
          message: formatDuplicateSlotMessage(timeSlot),
        },
      ]);
    }
    throw error;
  }
}

async function listReadings(userId, dateFilter) {
  if (dateFilter !== undefined) {
    if (!isValidDateString(dateFilter)) {
      throw new AppError(400, "Please select a valid date.", [
        { field: "date", message: "Please select a valid date." },
      ]);
    }
  }
  return readingRepository.findAllByUserId(userId, dateFilter);
}

async function getReadingById(id, userId) {
  const reading = await readingRepository.findByIdAndUserId(id, userId);
  if (!reading) {
    throw new AppError(404, "Reading not found.");
  }
  return reading;
}

async function updateReading({ id, userId, readingDate, timeSlot, value }) {
  assertNotFutureDate(readingDate);

  const existing = await readingRepository.findByIdAndUserId(id, userId);
  if (!existing) {
    throw new AppError(404, "Reading not found.");
  }

  try {
    const updated = await readingRepository.updateReading({
      id,
      userId,
      readingDate,
      timeSlot,
      value,
    });
    if (!updated) {
      throw new AppError(404, "Reading not found.");
    }
    return updated;
  } catch (error) {
    if (error.code === "23505") {
      throw new AppError(409, formatDuplicateSlotMessage(timeSlot), [
        {
          field: "time_slot",
          message: formatDuplicateSlotMessage(timeSlot),
        },
      ]);
    }
    throw error;
  }
}

async function deleteReading(id, userId) {
  const deleted = await readingRepository.deleteReading(id, userId);
  if (!deleted) {
    throw new AppError(404, "Reading not found.");
  }
  return deleted;
}

module.exports = {
  createReading,
  listReadings,
  getReadingById,
  updateReading,
  deleteReading,
};

