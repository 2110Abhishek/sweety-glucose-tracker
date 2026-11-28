const env = require("./config/env");
const app = require("./app");
const { pool } = require("./config/database");
const { closeRedis } = require("./config/redis");
const {
  startReminderWorker,
  stopReminderWorker,
} = require("./jobs/reminderJob");

const server = app.listen(env.port, async () => {
  console.log(`Sweety API server running on http://localhost:${env.port}`);
  try {
    await pool.query("SELECT 1");
    console.log("Connected to PostgreSQL.");
  } catch (err) {
    console.warn(
      `Warning: Unable to connect to PostgreSQL (${err.code || err.message}). Ensure PostgreSQL is running and DATABASE_URL in server/.env is configured.`
    );
  }

  await startReminderWorker();
});

async function shutdown(signal) {
  console.log(`Received ${signal}, closing server...`);
  await stopReminderWorker();
  await closeRedis();
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
