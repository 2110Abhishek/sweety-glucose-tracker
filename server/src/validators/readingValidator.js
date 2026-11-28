const { z } = require("zod");
const { TIME_SLOTS } = require("../utils/slots");
const { isValidDateString } = require("../utils/dateUtils");

const readingDateSchema = z
  .any()
  .superRefine((val, ctx) => {
    if (val === undefined || val === null || String(val).trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please select a date.",
      });
      return;
    }
    if (typeof val !== "string" || !isValidDateString(val.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please select a valid date.",
      });
    }
  })
  .transform((val) => String(val).trim());

const timeSlotSchema = z.any().superRefine((val, ctx) => {
  if (typeof val !== "string" || !TIME_SLOTS.includes(val)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Please select a valid time slot.",
    });
  }
});

const glucoseValueSchema = z
  .any()
  .superRefine((val, ctx) => {
    if (
      val === undefined ||
      val === null ||
      (typeof val === "string" && val.trim() === "")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a glucose value.",
      });
      return;
    }

    if (typeof val === "boolean" || Array.isArray(val) || typeof val === "object") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a valid whole number.",
      });
      return;
    }

    const parsed = typeof val === "number" ? val : Number(String(val).trim());
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a valid whole number.",
      });
      return;
    }

    if (parsed < 40 || parsed > 600) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Glucose value must be between 40 and 600 mg/dl.",
      });
    }
  })
  .transform((val) => (typeof val === "number" ? val : Number(String(val).trim())));

const readingBodySchema = z.object({
  reading_date: readingDateSchema,
  time_slot: timeSlotSchema,
  value: glucoseValueSchema,
});

const uuidParamSchema = z.object({
  id: z.string().uuid("Invalid reading ID format."),
});

const reportQuerySchema = z.object({
  date: readingDateSchema,
});

const listReadingsQuerySchema = z.object({
  date: z
    .string()
    .trim()
    .refine((val) => isValidDateString(val), "Please select a valid date.")
    .optional(),
  page: z.coerce
    .number()
    .int("Page must be a whole number.")
    .min(1, "Page must be at least 1.")
    .default(1),
  limit: z.coerce
    .number()
    .int("Limit must be a whole number.")
    .min(1, "Limit must be at least 1.")
    .max(100, "Limit cannot exceed 100.")
    .default(20),
});

module.exports = {
  readingBodySchema,
  uuidParamSchema,
  reportQuerySchema,
  listReadingsQuerySchema,
};

