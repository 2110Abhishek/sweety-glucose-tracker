const {
  isValidDateString,
  getMonthToDateRange,
  getPreviousMonthRange,
} = require("../src/utils/dateUtils");
const {
  readingBodySchema,
  reportQuerySchema,
} = require("../src/validators/readingValidator");
const { registerSchema } = require("../src/validators/authValidator");

describe("Date Utilities", () => {
  test("validates YYYY-MM-DD calendar dates strictly", () => {
    expect(isValidDateString("2026-10-15")).toBe(true);
    expect(isValidDateString("2024-02-29")).toBe(true); // Leap year
    expect(isValidDateString("2025-02-29")).toBe(false); // Non-leap year
    expect(isValidDateString("2026-04-31")).toBe(false); // April has 30 days
    expect(isValidDateString("15-10-2026")).toBe(false);
  });

  test("calculates month-to-date boundaries", () => {
    expect(getMonthToDateRange("2026-10-15")).toEqual({
      start_date: "2026-10-01",
      end_date: "2026-10-15",
    });
  });

  test("calculates previous-month boundaries including February, leap years, and January wrap", () => {
    expect(getPreviousMonthRange("2026-10-15")).toEqual({
      start_date: "2026-09-01",
      end_date: "2026-09-30",
    });
    expect(getPreviousMonthRange("2024-03-10")).toEqual({
      start_date: "2024-02-01",
      end_date: "2024-02-29",
    });
    expect(getPreviousMonthRange("2025-03-10")).toEqual({
      start_date: "2025-02-01",
      end_date: "2025-02-28",
    });
    expect(getPreviousMonthRange("2026-01-05")).toEqual({
      start_date: "2025-12-01",
      end_date: "2025-12-31",
    });
  });
});

describe("Request Validators", () => {
  test("rejects short password and mismatched confirmPassword", () => {
    const shortPwd = registerSchema.safeParse({
      name: "Abhishek",
      email: "abhishek@example.com",
      password: "short",
    });
    expect(shortPwd.success).toBe(false);

    const mismatch = registerSchema.safeParse({
      name: "Abhishek",
      email: "abhishek@example.com",
      password: "SecurePassword1",
      confirmPassword: "DifferentPassword1",
    });
    expect(mismatch.success).toBe(false);
  });

  test("enforces reading value bounds and whole-number rules", () => {
    expect(
      readingBodySchema.safeParse({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 39,
      }).success
    ).toBe(false);

    expect(
      readingBodySchema.safeParse({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 601,
      }).success
    ).toBe(false);

    expect(
      readingBodySchema.safeParse({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 120.5,
      }).success
    ).toBe(false);

    expect(
      readingBodySchema.safeParse({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: "",
      }).success
    ).toBe(false);

    expect(
      readingBodySchema.safeParse({
        reading_date: "2026-10-15",
        time_slot: "MORNING_FASTING",
        value: 95,
      }).success
    ).toBe(true);
  });

  test("requires valid date in report query", () => {
    expect(reportQuerySchema.safeParse({}).success).toBe(false);
    expect(reportQuerySchema.safeParse({ date: "2026-10-15" }).success).toBe(
      true
    );
  });
});

