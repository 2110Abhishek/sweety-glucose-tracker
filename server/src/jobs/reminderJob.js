const { Queue, Worker } = require("bullmq");
const IORedis = require("ioredis");
const db = require("../config/database");
const env = require("../config/env");
const { getTodayInTimezone } = require("../utils/dateUtils");

const REMINDER_QUEUE_NAME = "daily-glucose-reminders";

let queueInstance = null;
let workerInstance = null;
let bullConnection = null;

async function findUsersNeedingReminder(date = getTodayInTimezone()) {
  const { rows } = await db.query(
    `SELECT
       u.id,
       u.name,
       u.email,
       COUNT(r.id)::INTEGER AS reading_count
     FROM users u
     LEFT JOIN readings r
       ON r.user_id = u.id AND r.reading_date = $1
     WHERE u.role = 'PATIENT'
     GROUP BY u.id, u.name, u.email
     HAVING COUNT(r.id) < 4
     ORDER BY u.email ASC`,
    [date]
  );
  return rows;
}

async function processDailyReminders(date = getTodayInTimezone()) {
  const users = await findUsersNeedingReminder(date);
  for (const user of users) {
    console.log(
      `[ReminderJob] ${date}: ${user.email} has ${user.reading_count}/4 readings recorded.`
    );
  }
  return {
    date,
    remindedCount: users.length,
    users,
  };
}

async function startReminderWorker() {
  if (!env.redisUrl || !env.enableBackgroundJobs) {
    return false;
  }

  try {
    bullConnection = new IORedis(env.redisUrl, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
    });
    await bullConnection.connect();

    queueInstance = new Queue(REMINDER_QUEUE_NAME, {
      connection: bullConnection,
    });

    workerInstance = new Worker(
      REMINDER_QUEUE_NAME,
      async (job) => {
        const targetDate = job?.data?.date || getTodayInTimezone();
        return processDailyReminders(targetDate);
      },
      { connection: bullConnection }
    );

    workerInstance.on("error", (err) => {
      console.warn("BullMQ worker error:", err.message);
    });

    await queueInstance.upsertJobScheduler(
      "daily-reminder-schedule",
      { pattern: "0 20 * * *", tz: env.appTimezone },
      { name: "check-missing-readings", data: {} }
    );

    console.log("BullMQ daily reminder worker started.");
    return true;
  } catch (err) {
    console.warn(
      `BullMQ background jobs skipped (${err.code || err.message}).`
    );
    await stopReminderWorker();
    return false;
  }
}

async function stopReminderWorker() {
  if (workerInstance) {
    await workerInstance.close().catch(() => {});
    workerInstance = null;
  }
  if (queueInstance) {
    await queueInstance.close().catch(() => {});
    queueInstance = null;
  }
  if (bullConnection) {
    await bullConnection.quit().catch(() => bullConnection.disconnect());
    bullConnection = null;
  }
}

module.exports = {
  REMINDER_QUEUE_NAME,
  findUsersNeedingReminder,
  processDailyReminders,
  startReminderWorker,
  stopReminderWorker,
};

