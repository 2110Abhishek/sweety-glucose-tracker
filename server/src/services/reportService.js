const readingRepository = require("../repositories/readingRepository");
const cacheService = require("./cacheService");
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

  const cached = await cacheService.getCachedReport(userId, date);
  if (cached) {
    return cached;
  }

  const mtdRange = getMonthToDateRange(date);
  const prevMonthRange = getPreviousMonthRange(date);

  const [
    dailyStats,
    dailyReadings,
    mtdStats,
    monthlyTrend,
    prevMonthStats,
  ] = await Promise.all([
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
    readingRepository.getMonthDailySeries({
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

  const report = {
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
    monthly_trend: monthlyTrend,
  };

  await cacheService.setCachedReport(userId, date, report);
  return report;
}

module.exports = {
  getReports,
};
