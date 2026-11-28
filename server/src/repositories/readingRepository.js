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

async function findAllByUserId(userId, dateFilter) {
  if (dateFilter) {
    const { rows } = await db.query(
      `SELECT id, reading_date, time_slot, value, created_at, updated_at
       FROM readings
       WHERE user_id = $1 AND reading_date = $2
       ORDER BY ${SLOT_ORDER_SQL}`,
      [userId, dateFilter]
    );
    return rows;
  }

  const { rows } = await db.query(
    `SELECT id, reading_date, time_slot, value, created_at, updated_at
     FROM readings
     WHERE user_id = $1
     ORDER BY reading_date DESC, ${SLOT_ORDER_SQL}`,
    [userId]
  );
  return rows;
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

module.exports = {
  createReading,
  findAllByUserId,
  findByIdAndUserId,
  updateReading,
  deleteReading,
  getAggregateStats,
  getDailyReadings,
};

