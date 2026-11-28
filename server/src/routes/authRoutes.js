const express = require("express");
const rateLimit = require("express-rate-limit");
const env = require("../config/env");
const authController = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateRequest");
const { registerSchema, loginSchema } = require("../validators/authValidator");

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
    errors: [],
  },
});

router.post(
  "/register",
  authLimiter,
  validateRequest(registerSchema),
  authController.register
);
router.post(
  "/login",
  authLimiter,
  validateRequest(loginSchema),
  authController.login
);
router.post("/logout", authController.logout);
router.get("/me", authMiddleware, authController.getMe);

module.exports = router;

