const express = require("express");
const doctorController = require("../controllers/doctorController");
const authMiddleware = require("../middleware/authMiddleware");
const requireRole = require("../middleware/requireRole");
const validateRequest = require("../middleware/validateRequest");
const {
  assignPatientSchema,
  patientIdParamSchema,
} = require("../validators/doctorValidator");
const { reportQuerySchema } = require("../validators/readingValidator");

const router = express.Router();

router.use(authMiddleware);
router.use(requireRole("DOCTOR"));

router.get("/patients", doctorController.listPatients);
router.post(
  "/patients",
  validateRequest(assignPatientSchema),
  doctorController.assignPatient
);
router.delete(
  "/patients/:patientId",
  validateRequest(patientIdParamSchema, "params"),
  doctorController.unassignPatient
);
router.get(
  "/patients/:patientId/reports",
  validateRequest(patientIdParamSchema, "params"),
  validateRequest(reportQuerySchema, "query"),
  doctorController.getPatientReports
);

module.exports = router;

