import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import ConfirmDialog from "../components/ConfirmDialog";
import DateSelector from "../components/DateSelector";
import EmptyState from "../components/EmptyState";
import ErrorMessage from "../components/ErrorMessage";
import ReadingForm from "../components/ReadingForm";
import ReadingTable from "../components/ReadingTable";
import StatCard from "../components/StatCard";
import { useAuth } from "../hooks/useAuth";
import {
  createReading,
  deleteReading,
  updateReading,
} from "../services/readingService";
import { getReports } from "../services/reportService";
import { formatDisplayDate, getTodayDateString } from "../utils/dateUtils";
import { extractApiError, getSlotLabel } from "../utils/formatters";

export default function DashboardPage() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(getTodayDateString);
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [deletingReading, setDeletingReading] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadDashboard = useCallback(async (date) => {
    setLoading(true);
    setErrorMessage("");
    try {
      const res = await getReports(date);
      setReportData(res.data);
    } catch (err) {
      setErrorMessage(
        extractApiError(err, "Unable to load daily summary.").message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedDate) {
      loadDashboard(selectedDate);
    }
  }, [selectedDate, loadDashboard]);

  function openAddModal() {
    setEditingReading(null);
    setFormModalOpen(true);
  }

  function openEditModal(reading) {
    setEditingReading(reading);
    setFormModalOpen(true);
  }

  async function handleSaveReading(payload) {
    if (editingReading) {
      await updateReading(editingReading.id, payload);
      setSuccessMessage("Reading updated successfully.");
    } else {
      await createReading(payload);
      setSuccessMessage("Reading saved successfully.");
    }
    setFormModalOpen(false);
    setEditingReading(null);
    await loadDashboard(selectedDate);
  }

  async function handleConfirmDelete() {
    if (!deletingReading) return;
    setIsDeleting(true);
    setErrorMessage("");
    try {
      await deleteReading(deletingReading.id);
      setDeletingReading(null);
      setSuccessMessage("Reading deleted successfully.");
      await loadDashboard(selectedDate);
    } catch (err) {
      setErrorMessage(
        extractApiError(err, "Unable to delete reading.").message
      );
      setDeletingReading(null);
    } finally {
      setIsDeleting(false);
    }
  }

  const daily = reportData?.daily;

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.name}</h1>
          <p className="page-subtitle">
            Daily overview for {formatDisplayDate(selectedDate)}
          </p>
        </div>

        <div className="page-actions">
          <DateSelector
            id="dashboard-date"
            value={selectedDate}
            onChange={(val) => {
              if (val) setSelectedDate(val);
            }}
          />
          <Link to="/reports" className="btn btn-secondary">
            View reports
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={openAddModal}
          >
            Add reading
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="alert alert-success" role="status">
          {successMessage}
        </div>
      )}
      <ErrorMessage message={errorMessage} />

      {loading ? (
        <div className="section-card">
          <div className="loading-state">Loading daily statistics...</div>
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard label="Highest" value={daily?.highest ?? null} />
            <StatCard label="Lowest" value={daily?.lowest ?? null} />
            <StatCard label="Average" value={daily?.average ?? null} />
            <StatCard
              label="Readings"
              value={daily ? `${daily.count} of 4` : "0 of 4"}
              unit=""
            />
          </div>

          <section className="section-card">
            <div className="section-header">
              <h2 className="section-title">Daily readings</h2>
              <span className="section-meta">
                {formatDisplayDate(selectedDate)}
              </span>
            </div>

            {!daily || daily.readings.length === 0 ? (
              <EmptyState
                message="No readings found for this date. Add your first glucose reading to get started."
                action={
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={openAddModal}
                  >
                    Add reading
                  </button>
                }
              />
            ) : (
              <ReadingTable
                readings={daily.readings}
                showDate={false}
                onEdit={openEditModal}
                onDelete={setDeletingReading}
              />
            )}
          </section>
        </>
      )}

      <div className="disclaimer-banner">
        Note: Sweety is a personal record-keeping application. Recorded values
        and calculated statistics are for tracking only and do not represent a
        medical diagnosis or treatment advice.
      </div>

      {formModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reading-modal-title"
        >
          <div className="modal-card">
            <h2
              id="reading-modal-title"
              className="section-title"
              style={{ marginBottom: "16px" }}
            >
              {editingReading ? "Edit glucose reading" : "Add glucose reading"}
            </h2>
            <ReadingForm
              initialReading={editingReading}
              defaultDate={selectedDate}
              onSubmit={handleSaveReading}
              onCancel={() => {
                setFormModalOpen(false);
                setEditingReading(null);
              }}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deletingReading)}
        title="Delete reading"
        message={
          deletingReading
            ? `Are you sure you want to delete the ${getSlotLabel(
                deletingReading.time_slot
              )} reading (${deletingReading.value} mg/dl) for ${formatDisplayDate(
                deletingReading.reading_date
              )}?`
            : ""
        }
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingReading(null)}
      />
    </AppLayout>
  );
}

