const db = require("../config/database");

const SLOT_ORDER_SQL = `
  CASE time_slot
    WHEN 'MORNING_FASTING' THEN 1
    WHEN 'AFTER_BREAKFAST' THEN 2
    WHEN 'AFTER_LUNCH' THEN 3
    WHEN 'AFTER_DINNER' THEN 4
  END
`;

async function createReading({ userId, readingDate, timeSlot, value }) {
  const { rows } = await db.query(
    `INSERT INTO readings (user_id, reading_date, time_slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING id, reading_date, time_slot, value, created_at, updated_at`,
    [userId, readingDate, timeSlot, value]
  );
  return rows[0];
}

async function countByUserAndDate(userId, readingDate) {
  const { rows } = await db.query(
    `SELECT COUNT(*)::INTEGER AS count
     FROM readings
     WHERE user_id = $1 AND reading_date = $2`,
    [userId, readingDate]
  );
  return Number(rows[0]?.count || 0);
}

async function findAllByUserId(userId, { dateFilter, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  const whereClause = dateFilter
    ? "WHERE user_id = $1 AND reading_date = $2"
    : "WHERE user_id = $1";
  const countParams = dateFilter ? [userId, dateFilter] : [userId];

  const countResult = await db.query(
    `SELECT COUNT(*)::INTEGER AS total
     FROM readings
     ${whereClause}`,
    countParams
  );
  const total = Number(countResult.rows[0]?.total || 0);

  const dataParams = dateFilter
    ? [userId, dateFilter, limit, offset]
    : [userId, limit, offset];
  const limitPlaceholder = dateFilter ? "$3" : "$2";
  const offsetPlaceholder = dateFilter ? "$4" : "$3";

  const { rows } = await db.query(
    `SELECT id, reading_date, time_slot, value, created_at, updated_at
     FROM readings
     ${whereClause}
     ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}
     LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}`,
    dataParams
  );

  return {
    readings: rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function findByIdAndUserId(id, userId) {
  const { rows } = await db.query(
    `SELECT id, reading_date, time_slot, value, created_at, updated_at
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return rows[0] || null;
}

async function updateReading({ id, userId, readingDate, timeSlot, value }) {
  const { rows } = await db.query(
    `UPDATE readings
     SET reading_date = $1, time_slot = $2, value = $3
     WHERE id = $4 AND user_id = $5
     RETURNING id, reading_date, time_slot, value, created_at, updated_at`,
    [readingDate, timeSlot, value, id, userId]
  );
  return rows[0] || null;
}

async function deleteReading(id, userId) {
  const { rows } = await db.query(
    `DELETE FROM readings
     WHERE id = $1 AND user_id = $2
     RETURNING id`,
    [id, userId]
  );
  return rows[0] || null;
}

async function getAggregateStats({ userId, startDate, endDate }) {
  const { rows } = await db.query(
    `SELECT
       MAX(value)::INTEGER AS highest,
       MIN(value)::INTEGER AS lowest,
       ROUND(AVG(value)::NUMERIC, 1) AS average,
       COUNT(*)::INTEGER AS count
     FROM readings
     WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3`,
    [userId, startDate, endDate]
  );

  const row = rows[0];
  const count = Number(row?.count || 0);
  if (count === 0) {
    return {
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    };
  }

  return {
    highest: Number(row.highest),
    lowest: Number(row.lowest),
    average: Number(row.average),
    count,
  };
}

async function getDailyReadings({ userId, date }) {
  const { rows } = await db.query(
    `SELECT id, reading_date, time_slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY ${SLOT_ORDER_SQL}`,
    [userId, date]
  );
  return rows;
}

async function getMonthDailySeries({ userId, startDate, endDate }) {
  const { rows } = await db.query(
    `SELECT
       reading_date,
       ROUND(AVG(value)::NUMERIC, 1) AS average,
       MAX(value)::INTEGER AS highest,
       MIN(value)::INTEGER AS lowest,
       COUNT(*)::INTEGER AS count
     FROM readings
     WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3
     GROUP BY reading_date
     ORDER BY reading_date ASC`,
    [userId, startDate, endDate]
  );

  return rows.map((row) => ({
    reading_date: row.reading_date,
    average: Number(row.average),
    highest: Number(row.highest),
    lowest: Number(row.lowest),
    count: Number(row.count),
  }));
}

module.exports = {
  createReading,
  countByUserAndDate,
  findAllByUserId,
  findByIdAndUserId,
  updateReading,
  deleteReading,
  getAggregateStats,
  getDailyReadings,
  getMonthDailySeries,
};
