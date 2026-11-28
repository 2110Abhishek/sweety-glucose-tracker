const request = require("supertest");
const app = require("../../src/app");
const { pool } = require("../../src/config/database");

async function resetDatabase() {
  await pool.query("TRUNCATE TABLE readings, users RESTART IDENTITY CASCADE");
}

async function closeDatabase() {
  await pool.end();
}

async function registerAndGetCookie(userData) {
  const response = await request(app).post("/api/auth/register").send(userData);
  const cookies = response.headers["set-cookie"] || [];
  return { response, cookies };
}

module.exports = {
  resetDatabase,
  closeDatabase,
  registerAndGetCookie,
};

