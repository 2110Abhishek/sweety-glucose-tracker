const request = require("supertest");
const app = require("../src/app");
const {
  resetDatabase,
  closeDatabase,
  registerAndGetCookie,
} = require("./helpers/testDb");

async function addReading(cookie, payload) {
  const res = await request(app)
    .post("/api/readings")
    .set("Cookie", cookie)
    .send(payload);
  expect(res.status).toBe(201);
}

describe("Reports API", () => {
  let authCookie;

  beforeEach(async () => {
    await resetDatabase();
    const { cookies } = await registerAndGetCookie({
      name: "Report User",
      email: "reports@example.com",
      password: "Password123",
    });
    authCookie = cookies;
  });

  afterAll(async () => {
    await closeDatabase();
  });

  it("returns daily statistics with 4 readings and average rounded to one decimal", async () => {
    await addReading(authCookie, {
      reading_date: "2026-10-15",
      time_slot: "AFTER_DINNER",
      value: 165,
    });
    await addReading(authCookie, {
      reading_date: "2026-10-15",
      time_slot: "MORNING_FASTING",
      value: 95,
    });
    await addReading(authCookie, {
      reading_date: "2026-10-15",
      time_slot: "AFTER_LUNCH",
      value: 130,
    });
    await addReading(authCookie, {
      reading_date: "2026-10-15",
      time_slot: "AFTER_BREAKFAST",
      value: 120,
    });

    const response = await request(app)
      .get("/api/reports?date=2026-10-15")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.daily).toMatchObject({
      start_date: "2026-10-15",
      end_date: "2026-10-15",
      highest: 165,
      lowest: 95,
      average: 127.5,
      count: 4,
    });

    const slotsOrder = response.body.data.daily.readings.map(
      (r) => r.time_slot
    );
    expect(slotsOrder).toEqual([
      "MORNING_FASTING",
      "AFTER_BREAKFAST",
      "AFTER_LUNCH",
      "AFTER_DINNER",
    ]);
  });

  it("returns null statistics and count 0 when no readings exist", async () => {
    const response = await request(app)
      .get("/api/reports?date=2026-10-15")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.daily).toMatchObject({
      highest: null,
      lowest: null,
      average: null,
      count: 0,
      readings: [],
    });
    expect(response.body.data.month_to_date).toMatchObject({
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    });
    expect(response.body.data.previous_month).toMatchObject({
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    });
  });

  it("calculates month-to-date and previous-month ranges accurately and isolates users", async () => {
    // October readings inside and outside MTD range
    await addReading(authCookie, {
      reading_date: "2026-10-01",
      time_slot: "MORNING_FASTING",
      value: 90,
    });
    await addReading(authCookie, {
      reading_date: "2026-10-15",
      time_slot: "AFTER_LUNCH",
      value: 150,
    });
    await addReading(authCookie, {
      reading_date: "2026-10-20",
      time_slot: "MORNING_FASTING",
      value: 200,
    });

    // September readings for previous-month report
    await addReading(authCookie, {
      reading_date: "2026-09-01",
      time_slot: "MORNING_FASTING",
      value: 85,
    });
    await addReading(authCookie, {
      reading_date: "2026-09-30",
      time_slot: "AFTER_DINNER",
      value: 170,
    });
    await addReading(authCookie, {
      reading_date: "2026-09-15",
      time_slot: "AFTER_LUNCH",
      value: 112,
    });

    // Another user's readings must not be included
    const { cookies: otherCookie } = await registerAndGetCookie({
      name: "Other User",
      email: "other-reports@example.com",
      password: "Password123",
    });
    await addReading(otherCookie, {
      reading_date: "2026-10-15",
      time_slot: "MORNING_FASTING",
      value: 500,
    });

    const response = await request(app)
      .get("/api/reports?date=2026-10-15")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.month_to_date).toEqual({
      start_date: "2026-10-01",
      end_date: "2026-10-15",
      highest: 150,
      lowest: 90,
      average: 120,
      count: 2,
    });
    expect(response.body.data.previous_month).toEqual({
      start_date: "2026-09-01",
      end_date: "2026-09-30",
      highest: 170,
      lowest: 85,
      average: 122.3,
      count: 3,
    });
  });

  it("handles previous month crossing January into December of the previous year", async () => {
    await addReading(authCookie, {
      reading_date: "2025-12-01",
      time_slot: "MORNING_FASTING",
      value: 98,
    });
    await addReading(authCookie, {
      reading_date: "2025-12-31",
      time_slot: "AFTER_DINNER",
      value: 143,
    });

    const response = await request(app)
      .get("/api/reports?date=2026-01-10")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.previous_month).toEqual({
      start_date: "2025-12-01",
      end_date: "2025-12-31",
      highest: 143,
      lowest: 98,
      average: 120.5,
      count: 2,
    });
  });
});

