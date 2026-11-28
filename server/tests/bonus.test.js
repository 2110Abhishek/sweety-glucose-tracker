const request = require("supertest");
const app = require("../src/app");
const cacheService = require("../src/services/cacheService");
const { processDailyReminders } = require("../src/jobs/reminderJob");
const {
  resetDatabase,
  closeDatabase,
  registerAndGetCookie,
} = require("./helpers/testDb");

describe("Bonus Features: Pagination, Cache, Reminders, and Doctor Role", () => {
  beforeEach(async () => {
    await resetDatabase();
    cacheService._setClientProviderForTesting(null);
  });

  afterAll(async () => {
    cacheService._setClientProviderForTesting(null);
    await closeDatabase();
  });

  it("paginates GET /api/readings and returns monthly_trend in reports", async () => {
    const { cookies } = await registerAndGetCookie({
      name: "Paginated User",
      email: "paged@example.com",
      password: "Password123",
    });

    const dates = ["2026-10-10", "2026-10-11", "2026-10-12"];
    for (const date of dates) {
      await request(app)
        .post("/api/readings")
        .set("Cookie", cookies)
        .send({ reading_date: date, time_slot: "MORNING_FASTING", value: 105 });
    }

    const page1 = await request(app)
      .get("/api/readings?page=1&limit=2")
      .set("Cookie", cookies);

    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
    });

    const page2 = await request(app)
      .get("/api/readings?page=2&limit=2")
      .set("Cookie", cookies);
    expect(page2.status).toBe(200);
    expect(page2.body.data).toHaveLength(1);

    const reports = await request(app)
      .get("/api/reports?date=2026-10-12")
      .set("Cookie", cookies);
    expect(reports.status).toBe(200);
    expect(reports.body.data.monthly_trend).toHaveLength(3);
  });

  it("caches reports in Redis and invalidates on reading changes", async () => {
    const store = new Map();
    const mockRedis = {
      get: jest.fn(async (key) => store.get(key) || null),
      set: jest.fn(async (key, val) => {
        store.set(key, val);
        return "OK";
      }),
      keys: jest.fn(async (pattern) => {
        const prefix = pattern.replace("*", "");
        return Array.from(store.keys()).filter((k) => k.startsWith(prefix));
      }),
      del: jest.fn(async (...keys) => {
        let count = 0;
        for (const k of keys) {
          if (store.delete(k)) count += 1;
        }
        return count;
      }),
    };
    cacheService._setClientProviderForTesting(async () => mockRedis);

    const { cookies } = await registerAndGetCookie({
      name: "Cached User",
      email: "cache@example.com",
      password: "Password123",
    });

    await request(app)
      .post("/api/readings")
      .set("Cookie", cookies)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 95,
      });

    // First report fetch writes cache
    const firstReport = await request(app)
      .get("/api/reports?date=2026-10-15")
      .set("Cookie", cookies);
    expect(firstReport.status).toBe(200);
    expect(firstReport.body.data.daily.count).toBe(1);
    expect(mockRedis.set).toHaveBeenCalledTimes(1);

    // Second report fetch reads from cache
    const secondReport = await request(app)
      .get("/api/reports?date=2026-10-15")
      .set("Cookie", cookies);
    expect(secondReport.status).toBe(200);
    expect(mockRedis.get).toHaveBeenCalledTimes(2);
    expect(mockRedis.set).toHaveBeenCalledTimes(1);

    // Adding a reading invalidates cached reports
    await request(app)
      .post("/api/readings")
      .set("Cookie", cookies)
      .send({
        reading_date: "2026-10-15",
        time_slot: "AFTER_LUNCH",
        value: 145,
      });
    expect(mockRedis.del).toHaveBeenCalled();

    const updatedReport = await request(app)
      .get("/api/reports?date=2026-10-15")
      .set("Cookie", cookies);
    expect(updatedReport.body.data.daily.count).toBe(2);
  });

  it("identifies patients with fewer than 4 readings in daily reminder job", async () => {
    const { cookies: fullUserCookies } = await registerAndGetCookie({
      name: "Full Day User",
      email: "full@example.com",
      password: "Password123",
    });
    await registerAndGetCookie({
      name: "Partial User",
      email: "partial@example.com",
      password: "Password123",
    });

    for (const slot of [
      "MORNING_FASTING",
      "AFTER_BREAKFAST",
      "AFTER_LUNCH",
      "AFTER_DINNER",
    ]) {
      await request(app)
        .post("/api/readings")
        .set("Cookie", fullUserCookies)
        .send({ reading_date: "2026-10-15", time_slot: slot, value: 110 });
    }

    const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    const summary = await processDailyReminders("2026-10-15");
    logSpy.mockRestore();

    expect(summary.remindedCount).toBe(1);
    expect(summary.users[0].email).toBe("partial@example.com");
    expect(summary.users[0].reading_count).toBe(0);
  });

  it("allows doctors to view assigned patient reports and blocks unassigned access", async () => {
    const { response: patientRes, cookies: patientCookies } =
      await registerAndGetCookie({
        name: "Patient One",
        email: "patient1@example.com",
        password: "Password123",
      });
    const { response: otherPatientRes } = await registerAndGetCookie({
      name: "Patient Two",
      email: "patient2@example.com",
      password: "Password123",
    });
    const { cookies: doctorCookies } = await registerAndGetCookie({
      name: "Dr. Care",
      email: "dr@example.com",
      password: "Password123",
      role: "DOCTOR",
    });

    await request(app)
      .post("/api/readings")
      .set("Cookie", patientCookies)
      .send({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 98,
      });

    // Patient cannot access doctor routes
    const patientAttempt = await request(app)
      .get("/api/doctor/patients")
      .set("Cookie", patientCookies);
    expect(patientAttempt.status).toBe(403);

    // Doctor assigns Patient One
    const assignRes = await request(app)
      .post("/api/doctor/patients")
      .set("Cookie", doctorCookies)
      .send({ email: "patient1@example.com" });
    expect(assignRes.status).toBe(201);

    // Doctor views assigned patient's report
    const assignedReport = await request(app)
      .get(`/api/doctor/patients/${patientRes.body.data.id}/reports?date=2026-10-15`)
      .set("Cookie", doctorCookies);
    expect(assignedReport.status).toBe(200);
    expect(assignedReport.body.data.daily.highest).toBe(98);

    // Doctor cannot view unassigned patient's report
    const unassignedReport = await request(app)
      .get(`/api/doctor/patients/${otherPatientRes.body.data.id}/reports?date=2026-10-15`)
      .set("Cookie", doctorCookies);
    expect(unassignedReport.status).toBe(403);
  });
});

