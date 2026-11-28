const db = require("../config/database");

async function findAssignedPatients(doctorId) {
  const { rows } = await db.query(
    `SELECT u.id, u.name, u.email, dp.assigned_at
     FROM doctor_patients dp
     JOIN users u ON u.id = dp.patient_id
     WHERE dp.doctor_id = $1
     ORDER BY u.name ASC`,
    [doctorId]
  );
  return rows;
}

async function assignPatient({ doctorId, patientId }) {
  const { rows } = await db.query(
    `INSERT INTO doctor_patients (doctor_id, patient_id)
     VALUES ($1, $2)
     ON CONFLICT (doctor_id, patient_id) DO NOTHING
     RETURNING doctor_id, patient_id, assigned_at`,
    [doctorId, patientId]
  );
  return rows[0] || null;
}

async function unassignPatient({ doctorId, patientId }) {
  const { rows } = await db.query(
    `DELETE FROM doctor_patients
     WHERE doctor_id = $1 AND patient_id = $2
     RETURNING patient_id`,
    [doctorId, patientId]
  );
  return rows[0] || null;
}

async function isPatientAssigned({ doctorId, patientId }) {
  const { rows } = await db.query(
    `SELECT 1
     FROM doctor_patients
     WHERE doctor_id = $1 AND patient_id = $2`,
    [doctorId, patientId]
  );
  return rows.length > 0;
}

module.exports = {
  findAssignedPatients,
  assignPatient,
  unassignPatient,
  isPatientAssigned,
};

