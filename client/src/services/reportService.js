import api from "./api";

export async function getReports(date) {
  const response = await api.get("/reports", { params: { date } });
  return response.data;
}

