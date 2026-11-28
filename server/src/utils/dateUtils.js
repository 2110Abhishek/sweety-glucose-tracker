const env = require("../config/env");

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function pad2(num) {
  return String(num).padStart(2, "0");
}

function parseDateParts(dateStr) {
  if (typeof dateStr !== "string" || !DATE_REGEX.test(dateStr)) {
    return null;
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() + 1 !== month ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function isValidDateString(dateStr) {
  return parseDateParts(dateStr) !== null;
}

function getTodayInTimezone(timezone = env.appTimezone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function isFutureDate(dateStr, timezone = env.appTimezone) {
  return dateStr > getTodayInTimezone(timezone);
}

function getMonthToDateRange(dateStr) {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  return {
    start_date: `${parts.year}-${pad2(parts.month)}-01`,
    end_date: dateStr,
  };
}

function getPreviousMonthRange(dateStr) {
  const parts = parseDateParts(dateStr);
  if (!parts) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const prevYear = parts.month === 1 ? parts.year - 1 : parts.year;
  const prevMonth = parts.month === 1 ? 12 : parts.month - 1;
  const lastDay = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  return {
    start_date: `${prevYear}-${pad2(prevMonth)}-01`,
    end_date: `${prevYear}-${pad2(prevMonth)}-${pad2(lastDay)}`,
  };
}

module.exports = {
  isValidDateString,
  parseDateParts,
  getTodayInTimezone,
  isFutureDate,
  getMonthToDateRange,
  getPreviousMonthRange,
};

