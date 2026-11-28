const doctorService = require("../services/doctorService");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/response");

const listPatients = asyncHandler(async (req, res) => {
  const patients = await doctorService.listAssignedPatients(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    data: patients,
  });
});

const assignPatient = asyncHandler(async (req, res) => {
  const patient = await doctorService.assignPatientByEmail({
    doctorId: req.user.id,
    patientEmail: req.body.email,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: "Patient assigned successfully.",
    data: patient,
  });
});

const unassignPatient = asyncHandler(async (req, res) => {
  await doctorService.unassignPatient({
    doctorId: req.user.id,
    patientId: req.params.patientId,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: "Patient unassigned successfully.",
  });
});

const getPatientReports = asyncHandler(async (req, res) => {
  const data = await doctorService.getPatientReports({
    doctorId: req.user.id,
    patientId: req.params.patientId,
    date: req.query.date,
  });
  return sendSuccess(res, {
    statusCode: 200,
    data,
  });
});

module.exports = {
  listPatients,
  assignPatient,
  unassignPatient,
  getPatientReports,
};

