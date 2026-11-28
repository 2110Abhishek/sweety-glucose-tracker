const readingRepository = require("../repositories/readingRepository");
const cacheService = require("./cacheService");
const { isFutureDate } = require("../utils/dateUtils");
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

  const existingCount = await readingRepository.countByUserAndDate(
    userId,
    readingDate
  );
  if (existingCount >= 4) {
    throw new AppError(409, "You can add only 4 readings per day.");
  }

  try {
    const created = await readingRepository.createReading({
      userId,
      readingDate,
      timeSlot,
      value,
    });
    await cacheService.invalidateUserReports(userId);
    return created;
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

async function listReadings(userId, { date, page, limit } = {}) {
  return readingRepository.findAllByUserId(userId, {
    dateFilter: date,
    page,
    limit,
  });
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

  if (readingDate !== existing.reading_date) {
    const targetCount = await readingRepository.countByUserAndDate(
      userId,
      readingDate
    );
    if (targetCount >= 4) {
      throw new AppError(409, "You can add only 4 readings per day.");
    }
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
    await cacheService.invalidateUserReports(userId);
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
  await cacheService.invalidateUserReports(userId);
  return deleted;
}

module.exports = {
  createReading,
  listReadings,
  getReadingById,
  updateReading,
  deleteReading,
};
