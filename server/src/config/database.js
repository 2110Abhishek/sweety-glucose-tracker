const { Pool, types } = require("pg");
const env = require("./env");

// Keep PostgreSQL DATE (OID 1082) as calendar date strings ('YYYY-MM-DD')
// to prevent JavaScript UTC conversion from shifting dates across timezones.
types.setTypeParser(1082, (value) => value);

const pool = new Pool({
  connectionString: env.databaseUrl,
});

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
};

