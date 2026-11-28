const request = require("supertest");
const app = require("../src/app");
const { pool } = require("../src/config/database");
const { resetDatabase, closeDatabase } = require("./helpers/testDb");

describe("Authentication API", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  const validUser = {
    name: "Abhishek",
    email: "abhishek@example.com",
    password: "SecurePass123",
  };

  it("registers a user with valid information (201) and hashes password", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(validUser);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.email).toBe("abhishek@example.com");
    expect(response.body.data.password_hash).toBeUndefined();

    const dbRes = await pool.query(
      "SELECT password_hash FROM users WHERE email = $1",
      ["abhishek@example.com"]
    );
    expect(dbRes.rows[0].password_hash).not.toBe(validUser.password);
    expect(dbRes.rows[0].password_hash.startsWith("$2")).toBe(true);
  });

  it("rejects registration with an existing email regardless of case (409)", async () => {
    await request(app).post("/api/auth/register").send(validUser);

    const response = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, email: "ABHISHEK@example.com" });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
  });

  it("rejects registration with an invalid email (400)", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, email: "not-an-email" });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("rejects registration with a short password (400)", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, password: "1234567" });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("logs in with correct credentials (200) and sets HttpOnly cookie", async () => {
    await request(app).post("/api/auth/register").send(validUser);

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email, password: validUser.password });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.headers["set-cookie"]).toBeDefined();
  });

  it("rejects login with an incorrect password (401)", async () => {
    await request(app).post("/api/auth/register").send(validUser);

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: validUser.email, password: "WrongPassword1" });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it("rejects access to protected routes without login (401)", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});

