const bcrypt = require("bcrypt");
const env = require("../../src/config/env");
const { pool } = require("../../src/config/database");

const DEMO_USER = {
  name: "Sweety Demo",
  email: "demo@sweety.com",
  password: process.env.DEMO_USER_PASSWORD || "Sweety@123",
  role: "PATIENT",
};

const DEMO_DOCTOR = {
  name: "Dr. Sweety Care",
  email: "doctor@sweety.com",
  password: process.env.DEMO_DOCTOR_PASSWORD || "Sweety@123",
  role: "DOCTOR",
};

const SAMPLE_READINGS = [
  { reading_date: "2026-10-15", time_slot: "MORNING_FASTING", value: 95 },
  { reading_date: "2026-10-15", time_slot: "AFTER_BREAKFAST", value: 120 },
  { reading_date: "2026-10-15", time_slot: "AFTER_LUNCH", value: 160 },
  { reading_date: "2026-10-15", time_slot: "AFTER_DINNER", value: 165 },
  { reading_date: "2026-10-14", time_slot: "MORNING_FASTING", value: 100 },
  { reading_date: "2026-10-14", time_slot: "AFTER_BREAKFAST", value: 130 },
  { reading_date: "2026-10-10", time_slot: "MORNING_FASTING", value: 110 },
  { reading_date: "2026-09-30", time_slot: "MORNING_FASTING", value: 105 },
  { reading_date: "2026-09-25", time_slot: "AFTER_LUNCH", value: 145 },
];

async function upsertUser(client, userSpec) {
  const normalizedEmail = userSpec.email.trim().toLowerCase();
  const existing = await client.query(
    "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
    [normalizedEmail]
  );

  if (existing.rows.length > 0) {
    console.log(`User already exists: ${normalizedEmail}`);
    return existing.rows[0].id;
  }

  const passwordHash = await bcrypt.hash(userSpec.password, env.bcryptRounds);
  const inserted = await client.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [userSpec.name, normalizedEmail, passwordHash, userSpec.role]
  );
  console.log(`Created ${userSpec.role.toLowerCase()} user: ${normalizedEmail}`);
  return inserted.rows[0].id;
}

async function seed() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const patientId = await upsertUser(client, DEMO_USER);
    const doctorId = await upsertUser(client, DEMO_DOCTOR);

    await client.query(
      `INSERT INTO doctor_patients (doctor_id, patient_id)
       VALUES ($1, $2)
       ON CONFLICT (doctor_id, patient_id) DO NOTHING`,
      [doctorId, patientId]
    );

    let insertedCount = 0;
    for (const reading of SAMPLE_READINGS) {
      const res = await client.query(
        `INSERT INTO readings (user_id, reading_date, time_slot, value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING
         RETURNING id`,
        [patientId, reading.reading_date, reading.time_slot, reading.value]
      );
      if (res.rowCount > 0) {
        insertedCount += 1;
      }
    }

    await client.query("COMMIT");
    console.log(
      `Seed completed. Inserted ${insertedCount} new sample reading(s).`
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
