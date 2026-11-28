const readingRepository = require("../repositories/readingRepository");
const {
  isFutureDate,
  getMonthToDateRange,
  getPreviousMonthRange,
} = require("../utils/dateUtils");
const { AppError } = require("../utils/errors");

async function getReports({ userId, date }) {
  if (isFutureDate(date)) {
    throw new AppError(400, "Report date cannot be in the future.", [
      { field: "date", message: "Report date cannot be in the future." },
    ]);
  }

  const mtdRange = getMonthToDateRange(date);
  const prevMonthRange = getPreviousMonthRange(date);

  const [dailyStats, dailyReadings, mtdStats, prevMonthStats] =
    await Promise.all([
      readingRepository.getAggregateStats({
        userId,
        startDate: date,
        endDate: date,
      }),
      readingRepository.getDailyReadings({ userId, date }),
      readingRepository.getAggregateStats({
        userId,
        startDate: mtdRange.start_date,
        endDate: mtdRange.end_date,
      }),
      readingRepository.getAggregateStats({
        userId,
        startDate: prevMonthRange.start_date,
        endDate: prevMonthRange.end_date,
      }),
    ]);

  return {
    selected_date: date,
    daily: {
      start_date: date,
      end_date: date,
      ...dailyStats,
      readings: dailyReadings,
    },
    month_to_date: {
      ...mtdRange,
      ...mtdStats,
    },
    previous_month: {
      ...prevMonthRange,
      ...prevMonthStats,
    },
  };
}

module.exports = {
  getReports,
};

