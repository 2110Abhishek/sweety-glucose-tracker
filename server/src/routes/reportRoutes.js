const express = require("express");
const reportController = require("../controllers/reportController");
const authMiddleware = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateRequest");
const { reportQuerySchema } = require("../validators/readingValidator");

const router = express.Router();

router.use(authMiddleware);

router.get(
  "/",
  validateRequest(reportQuerySchema, "query"),
  reportController.getReports
);

module.exports = router;

