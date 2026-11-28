import api from "./api";

export async function getAssignedPatients() {
  const response = await api.get("/doctor/patients");
  return response.data;
}

export async function assignPatient(email) {
  const response = await api.post("/doctor/patients", { email });
  return response.data;
}

export async function unassignPatient(patientId) {
  const response = await api.delete(`/doctor/patients/${patientId}`);
  return response.data;
}

export async function getPatientReports(patientId, date) {
  const response = await api.get(`/doctor/patients/${patientId}/reports`, {
    params: { date },
  });
  return response.data;
}

