import { useCallback, useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import DateSelector from "../components/DateSelector";
import EmptyState from "../components/EmptyState";
import ErrorMessage from "../components/ErrorMessage";
import MonthlyLineChart from "../components/MonthlyLineChart";
import ReadingTable from "../components/ReadingTable";
import StatCard from "../components/StatCard";
import { useAuth } from "../hooks/useAuth";
import {
  assignPatient,
  getAssignedPatients,
  getPatientReports,
  unassignPatient,
} from "../services/doctorService";
import {
  formatDateRange,
  formatDisplayDate,
  getTodayDateString,
} from "../utils/dateUtils";
import { extractApiError } from "../utils/formatters";

export default function DoctorPage() {
  const { user } = useAuth();
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [selectedDate, setSelectedDate] = useState(getTodayDateString);
  const [patientEmail, setPatientEmail] = useState("");
  const [reports, setReports] = useState(null);

  const [loadingPatients, setLoadingPatients] = useState(true);
  const [loadingReports, setLoadingReports] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadPatients = useCallback(async () => {
    setLoadingPatients(true);
    try {
      const res = await getAssignedPatients();
      const list = res.data || [];
      setPatients(list);
      if (list.length > 0 && !selectedPatientId) {
        setSelectedPatientId(list[0].id);
      }
    } catch (err) {
      setErrorMessage(
        extractApiError(err, "Unable to load assigned patients.").message
      );
    } finally {
      setLoadingPatients(false);
    }
  }, [selectedPatientId]);

  useEffect(() => {
    if (user?.role === "DOCTOR") {
      loadPatients();
    } else {
      setLoadingPatients(false);
    }
  }, [user, loadPatients]);

  useEffect(() => {
    if (!selectedPatientId || !selectedDate) {
      setReports(null);
      return;
    }

    let active = true;
    async function loadPatientReport() {
      setLoadingReports(true);
      setErrorMessage("");
      try {
        const res = await getPatientReports(selectedPatientId, selectedDate);
        if (active) {
          setReports(res.data);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(
            extractApiError(err, "Unable to load patient report.").message
          );
        }
      } finally {
        if (active) {
          setLoadingReports(false);
        }
      }
    }
    loadPatientReport();
    return () => {
      active = false;
    };
  }, [selectedPatientId, selectedDate]);

  async function handleAssign(e) {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    if (!patientEmail.trim()) {
      setErrorMessage("Please enter a patient email.");
      return;
    }

    setAssigning(true);
    try {
      const res = await assignPatient(patientEmail.trim());
      setPatientEmail("");
      setSuccessMessage(`Assigned patient ${res.data.name}.`);
      const updated = await getAssignedPatients();
      setPatients(updated.data || []);
      setSelectedPatientId(res.data.id);
    } catch (err) {
      setErrorMessage(
        extractApiError(err, "Unable to assign patient.").message
      );
    } finally {
      setAssigning(false);
    }
  }

  async function handleUnassign(patientId) {
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await unassignPatient(patientId);
      setSuccessMessage("Patient unassigned.");
      const updated = await getAssignedPatients();
      const list = updated.data || [];
      setPatients(list);
      if (selectedPatientId === patientId) {
        setSelectedPatientId(list[0]?.id || "");
      }
    } catch (err) {
      setErrorMessage(
        extractApiError(err, "Unable to unassign patient.").message
      );
    }
  }

  if (user?.role !== "DOCTOR") {
    return (
      <AppLayout>
        <section className="section-card">
          <EmptyState
            title="Doctor Portal"
            message="This area is available only to doctor accounts."
          />
        </section>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Portal</h1>
          <p className="page-subtitle">
            View glucose reports for patients assigned to your care.
          </p>
        </div>

        <div className="page-actions">
          <DateSelector
            id="doctor-report-date"
            label="Report reference date"
            value={selectedDate}
            onChange={(val) => {
              if (val) setSelectedDate(val);
            }}
          />
        </div>
      </div>

      {successMessage && (
        <div className="alert alert-success" role="status">
          {successMessage}
        </div>
      )}
      <ErrorMessage message={errorMessage} />

      <section className="section-card">
        <div className="section-header">
          <h2 className="section-title">Assigned patients</h2>
          <form className="inline-assign-form" onSubmit={handleAssign}>
            <input
              type="email"
              className="form-control"
              placeholder="Patient email (e.g. demo@sweety.com)"
              value={patientEmail}
              onChange={(e) => setPatientEmail(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={assigning}
            >
              {assigning ? "Assigning..." : "Assign patient"}
            </button>
          </form>
        </div>

        {loadingPatients ? (
          <div className="loading-state">Loading assigned patients...</div>
        ) : patients.length === 0 ? (
          <EmptyState message="No patients assigned yet. Enter a patient's email above to assign them." />
        ) : (
          <div className="patient-pill-list">
            {patients.map((patient) => (
              <div
                key={patient.id}
                className={`patient-pill-item ${
                  selectedPatientId === patient.id ? "active" : ""
                }`}
              >
                <button
                  type="button"
                  className="patient-select-btn"
                  onClick={() => setSelectedPatientId(patient.id)}
                >
                  <strong>{patient.name}</strong>
                  <span>{patient.email}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleUnassign(patient.id)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {selectedPatientId && (
        loadingReports ? (
          <div className="section-card">
            <div className="loading-state">Loading patient reports...</div>
          </div>
        ) : (
          reports && (
            <>
              <section className="section-card">
                <div className="section-header">
                  <h2 className="section-title">
                    {reports.patient?.name} — Daily report
                  </h2>
                  <span className="section-meta">
                    {formatDisplayDate(reports.selected_date)}
                  </span>
                </div>

                {reports.daily.count === 0 ? (
                  <EmptyState message="No readings found for this date." />
                ) : (
                  <>
                    <div className="stats-grid">
                      <StatCard label="Highest" value={reports.daily.highest} subtle />
                      <StatCard label="Lowest" value={reports.daily.lowest} subtle />
                      <StatCard label="Average" value={reports.daily.average} subtle />
                      <StatCard
                        label="Readings"
                        value={`${reports.daily.count} of 4`}
                        unit=""
                        subtle
                      />
                    </div>
                    <ReadingTable readings={reports.daily.readings} showDate={false} />
                  </>
                )}
              </section>

              <div className="reports-grid">
                <section className="section-card" style={{ marginBottom: 0 }}>
                  <div className="section-header">
                    <h2 className="section-title">Month-to-date</h2>
                    <span className="section-meta">
                      {formatDateRange(
                        reports.month_to_date.start_date,
                        reports.month_to_date.end_date
                      )}
                    </span>
                  </div>
                  {reports.month_to_date.count === 0 ? (
                    <EmptyState message="No readings available for this period." />
                  ) : (
                    <div className="report-stats-compact">
                      <StatCard label="Highest" value={reports.month_to_date.highest} subtle />
                      <StatCard label="Lowest" value={reports.month_to_date.lowest} subtle />
                      <StatCard label="Average" value={reports.month_to_date.average} subtle />
                      <StatCard label="Readings" value={reports.month_to_date.count} unit="" subtle />
                    </div>
                  )}
                </section>

                <section className="section-card" style={{ marginBottom: 0 }}>
                  <div className="section-header">
                    <h2 className="section-title">Previous month</h2>
                    <span className="section-meta">
                      {formatDateRange(
                        reports.previous_month.start_date,
                        reports.previous_month.end_date
                      )}
                    </span>
                  </div>
                  {reports.previous_month.count === 0 ? (
                    <EmptyState message="No readings available for this period." />
                  ) : (
                    <div className="report-stats-compact">
                      <StatCard label="Highest" value={reports.previous_month.highest} subtle />
                      <StatCard label="Lowest" value={reports.previous_month.lowest} subtle />
                      <StatCard label="Average" value={reports.previous_month.average} subtle />
                      <StatCard label="Readings" value={reports.previous_month.count} unit="" subtle />
                    </div>
                  )}
                </section>
              </div>

              <section className="section-card">
                <div className="section-header">
                  <h2 className="section-title">Month-to-date glucose trend</h2>
                  <span className="section-meta">Daily average (mg/dl)</span>
                </div>
                <MonthlyLineChart data={reports.monthly_trend || []} />
              </section>
            </>
          )
        )
      )}
    </AppLayout>
  );
}

