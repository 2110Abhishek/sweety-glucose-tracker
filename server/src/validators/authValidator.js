const { z } = require("zod");

const registerSchema = z
  .object({
    name: z
      .string({ required_error: "Name is required." })
      .trim()
      .min(1, "Name is required.")
      .max(100, "Name cannot exceed 100 characters."),
    email: z
      .string({ required_error: "Email is required." })
      .trim()
      .min(1, "Email is required.")
      .max(255, "Email cannot exceed 255 characters.")
      .email("Please enter a valid email address.")
      .transform((val) => val.toLowerCase()),
    password: z
      .string({ required_error: "Password is required." })
      .min(8, "Password must be at least 8 characters long.")
      .max(128, "Password cannot exceed 128 characters."),
    confirmPassword: z.string().optional(),
    role: z.enum(["PATIENT", "DOCTOR"]).optional().default("PATIENT"),
  })
  .refine(
    (data) =>
      data.confirmPassword === undefined ||
      data.password === data.confirmPassword,
    {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    }
  );

const loginSchema = z.object({
  email: z
    .string({ required_error: "Email is required." })
    .trim()
    .min(1, "Email is required.")
    .email("Please enter a valid email address.")
    .transform((val) => val.toLowerCase()),
  password: z
    .string({ required_error: "Password is required." })
    .min(1, "Password is required."),
});

module.exports = {
  registerSchema,
  loginSchema,
};

