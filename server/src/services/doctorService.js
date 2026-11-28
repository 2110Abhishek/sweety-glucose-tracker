const doctorRepository = require("../repositories/doctorRepository");
const userRepository = require("../repositories/userRepository");
const reportService = require("./reportService");
const { AppError } = require("../utils/errors");

async function listAssignedPatients(doctorId) {
  return doctorRepository.findAssignedPatients(doctorId);
}

async function assignPatientByEmail({ doctorId, patientEmail }) {
  const patient = await userRepository.findByEmail(patientEmail);
  if (!patient) {
    throw new AppError(404, "No patient account found with this email.", [
      { field: "email", message: "No patient account found with this email." },
    ]);
  }

  if (patient.role !== "PATIENT") {
    throw new AppError(400, "Only patient accounts can be assigned to a doctor.", [
      {
        field: "email",
        message: "Only patient accounts can be assigned to a doctor.",
      },
    ]);
  }

  const created = await doctorRepository.assignPatient({
    doctorId,
    patientId: patient.id,
  });
  if (!created) {
    throw new AppError(409, "This patient is already assigned to you.", [
      { field: "email", message: "This patient is already assigned to you." },
    ]);
  }

  return {
    id: patient.id,
    name: patient.name,
    email: patient.email,
    assigned_at: created.assigned_at,
  };
}

async function unassignPatient({ doctorId, patientId }) {
  const removed = await doctorRepository.unassignPatient({
    doctorId,
    patientId,
  });
  if (!removed) {
    throw new AppError(404, "Assigned patient not found.");
  }
  return removed;
}

async function getPatientReports({ doctorId, patientId, date }) {
  const assigned = await doctorRepository.isPatientAssigned({
    doctorId,
    patientId,
  });
  if (!assigned) {
    throw new AppError(
      403,
      "You are not authorized to view reports for this patient."
    );
  }

  const patient = await userRepository.findById(patientId);
  if (!patient) {
    throw new AppError(404, "Patient not found.");
  }

  const reports = await reportService.getReports({
    userId: patientId,
    date,
  });

  return {
    patient: {
      id: patient.id,
      name: patient.name,
      email: patient.email,
    },
    ...reports,
  };
}

module.exports = {
  listAssignedPatients,
  assignPatientByEmail,
  unassignPatient,
  getPatientReports,
};

