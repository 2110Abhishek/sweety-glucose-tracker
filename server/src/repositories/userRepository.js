const db = require("../config/database");

async function findByEmail(email) {
  const { rows } = await db.query(
    `SELECT id, name, email, role, password_hash, created_at
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [email]
  );
  return rows[0] || null;
}

async function findById(id) {
  const { rows } = await db.query(
    `SELECT id, name, email, role, created_at
     FROM users
     WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

async function createUser({ name, email, passwordHash, role = "PATIENT" }) {
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at`,
    [name, email, passwordHash, role]
  );
  return rows[0];
}

module.exports = {
  findByEmail,
  findById,
  createUser,
};
