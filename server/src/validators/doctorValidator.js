const { z } = require("zod");

const assignPatientSchema = z.object({
  email: z
    .string({ required_error: "Patient email is required." })
    .trim()
    .min(1, "Patient email is required.")
    .email("Please enter a valid patient email address.")
    .transform((val) => val.toLowerCase()),
});

const patientIdParamSchema = z.object({
  patientId: z.string().uuid("Invalid patient ID format."),
});

module.exports = {
  assignPatientSchema,
  patientIdParamSchema,
};

