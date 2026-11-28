const request = require("supertest");
const app = require("../src/app");
const { getTodayInTimezone } = require("../src/utils/dateUtils");
const {
  resetDatabase,
  closeDatabase,
  registerAndGetCookie,
} = require("./helpers/testDb");

function getFutureDateString() {
  const today = getTodayInTimezone();
  const [y, m, d] = today.split("-").map(Number);
  const tomorrow = new Date(Date.UTC(y, m - 1, d + 1));
  return tomorrow.toISOString().slice(0, 10);
}

describe("Glucose Readings API", () => {
  let authCookie;

  beforeEach(async () => {
    await resetDatabase();
    const { cookies } = await registerAndGetCookie({
      name: "Test User",
      email: "reader@example.com",
      password: "Password123",
    });
    authCookie = cookies;
  });

  afterAll(async () => {
    await closeDatabase();
  });

  it("adds a valid reading (201)", async () => {
    const response = await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 95,
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.value).toBe(95);
    expect(response.body.data.reading_date).toBe("2026-10-15");
  });

  it("rejects empty glucose value (400)", async () => {
    const response = await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: "",
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("rejects glucose values below 40 (400)", async () => {
    const response = await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 30,
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("rejects glucose values above 600 (400)", async () => {
    const response = await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 650,
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("rejects decimal glucose values (400)", async () => {
    const response = await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 120.5,
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("rejects duplicate time slots on the same date (409)", async () => {
    const payload = {
      reading_date: "2026-10-15",
      time_slot: "AFTER_LUNCH",
      value: 145,
    };

    await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send(payload);

    const response = await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send(payload);

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      "You already have an After lunch reading for this date."
    );
  });

  it("prevents adding a fifth reading on the same date (409)", async () => {
    const slots = [
      "MORNING_FASTING",
      "AFTER_BREAKFAST",
      "AFTER_LUNCH",
      "AFTER_DINNER",
    ];
    for (const slot of slots) {
      const res = await request(app)
        .post("/api/readings")
        .set("Cookie", authCookie)
        .send({ reading_date: "2026-10-15", time_slot: slot, value: 110 });
      expect(res.status).toBe(201);
    }

    const fifth = await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 115,
      });

    expect(fifth.status).toBe(409);
    expect(fifth.body.message).toBe("You can add only 4 readings per day.");
  });

  it("rejects future-dated readings (400)", async () => {
    const response = await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send({
        reading_date: getFutureDateString(),
        time_slot: "MORNING_FASTING",
        value: 100,
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("edits an existing reading (200) and enforces slot uniqueness on edit (409)", async () => {
    const first = await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 95,
      });

    await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "AFTER_LUNCH",
        value: 145,
      });

    const readingId = first.body.data.id;

    // Updating the same reading with a new value succeeds
    const validUpdate = await request(app)
      .put(`/api/readings/${readingId}`)
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 102,
      });
    expect(validUpdate.status).toBe(200);
    expect(validUpdate.body.data.value).toBe(102);

    // Changing to an already occupied slot fails with 409
    const conflictingUpdate = await request(app)
      .put(`/api/readings/${readingId}`)
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "AFTER_LUNCH",
        value: 102,
      });
    expect(conflictingUpdate.status).toBe(409);
  });

  it("deletes an existing reading (200)", async () => {
    const created = await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 95,
      });

    const deleted = await request(app)
      .delete(`/api/readings/${created.body.data.id}`)
      .set("Cookie", authCookie);

    expect(deleted.status).toBe(200);
    expect(deleted.body.success).toBe(true);
  });

  it("returns 404 when accessing, editing, or deleting another user's reading", async () => {
    const created = await request(app)
      .post("/api/readings")
      .set("Cookie", authCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 95,
      });

    const { cookies: otherCookie } = await registerAndGetCookie({
      name: "Other User",
      email: "other@example.com",
      password: "Password123",
    });

    const id = created.body.data.id;

    const getRes = await request(app)
      .get(`/api/readings/${id}`)
      .set("Cookie", otherCookie);
    expect(getRes.status).toBe(404);

    const putRes = await request(app)
      .put(`/api/readings/${id}`)
      .set("Cookie", otherCookie)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 110,
      });
    expect(putRes.status).toBe(404);

    const delRes = await request(app)
      .delete(`/api/readings/${id}`)
      .set("Cookie", otherCookie);
    expect(delRes.status).toBe(404);
  });
});

