const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const isTest = process.env.NODE_ENV === "test";

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProduction: process.env.NODE_ENV === "production",
  isTest,
  port: Number(process.env.PORT) || 5000,
  databaseUrl: isTest
    ? process.env.TEST_DATABASE_URL ||
      "postgresql://postgres:password@localhost:5432/sweety_test_db"
    : process.env.DATABASE_URL ||
      "postgresql://postgres:password@localhost:5432/sweety_db",
  redisUrl: isTest ? process.env.TEST_REDIS_URL || "" : process.env.REDIS_URL || "",
  enableBackgroundJobs:
    !isTest && process.env.ENABLE_BACKGROUND_JOBS !== "false",
  jwtSecret:
    process.env.JWT_SECRET ||
    (isTest ? "test_jwt_secret_key_for_sweety_suite_only" : ""),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS) || (isTest ? 4 : 12),
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  appTimezone: process.env.APP_TIMEZONE || "Asia/Kolkata",
  cookieName: "sweety_token",
};

if (!env.jwtSecret) {
  throw new Error(
    "JWT_SECRET environment variable must be set. Copy server/.env.example to server/.env and set a strong JWT_SECRET."
  );
}

module.exports = env;
