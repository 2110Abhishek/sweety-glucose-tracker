const express = require("express");
const readingController = require("../controllers/readingController");
const authMiddleware = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateRequest");
const {
  readingBodySchema,
  uuidParamSchema,
  listReadingsQuerySchema,
} = require("../validators/readingValidator");

const router = express.Router();

router.use(authMiddleware);

router.post("/", validateRequest(readingBodySchema), readingController.createReading);
router.get(
  "/",
  validateRequest(listReadingsQuerySchema, "query"),
  readingController.listReadings
);
router.get(
  "/:id",
  validateRequest(uuidParamSchema, "params"),
  readingController.getReadingById
);
router.put(
  "/:id",
  validateRequest(uuidParamSchema, "params"),
  validateRequest(readingBodySchema),
  readingController.updateReading
);
router.delete(
  "/:id",
  validateRequest(uuidParamSchema, "params"),
  readingController.deleteReading
);

module.exports = router;

