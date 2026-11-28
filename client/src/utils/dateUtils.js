const APP_TIMEZONE = "Asia/Kolkata";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function getTodayDateString() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") {
    return "";
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day || month < 1 || month > 12) {
    return dateStr;
  }
  return `${day} ${MONTH_NAMES[month - 1]} ${year}`;
}

export function formatDateRange(startStr, endStr) {
  if (!startStr || !endStr) {
    return "";
  }
  return `${formatDisplayDate(startStr)} – ${formatDisplayDate(endStr)}`;
}

