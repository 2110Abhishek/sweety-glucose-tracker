const env = require("./config/env");
const app = require("./app");
const { pool } = require("./config/database");

const server = app.listen(env.port, () => {
  console.log(`Sweety API server running on http://localhost:${env.port}`);
});

async function shutdown(signal) {
  console.log(`Received ${signal}, closing server...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

