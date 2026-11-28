import { useCallback, useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import ConfirmDialog from "../components/ConfirmDialog";
import DateSelector from "../components/DateSelector";
import EmptyState from "../components/EmptyState";
import ErrorMessage from "../components/ErrorMessage";
import ReadingForm from "../components/ReadingForm";
import ReadingTable from "../components/ReadingTable";
import {
  createReading,
  deleteReading,
  getReadings,
  updateReading,
} from "../services/readingService";
import { formatDisplayDate } from "../utils/dateUtils";
import { extractApiError, getSlotLabel } from "../utils/formatters";

const PAGE_LIMIT = 20;

export default function ReadingsPage() {
  const [readings, setReadings] = useState([]);
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [deletingReading, setDeletingReading] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadReadings = useCallback(async (filterDate, currentPage) => {
    setLoading(true);
    setErrorMessage("");
    try {
      const res = await getReadings({
        date: filterDate || undefined,
        page: currentPage,
        limit: PAGE_LIMIT,
      });
      setReadings(res.data || []);
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      setErrorMessage(
        extractApiError(err, "Unable to load readings.").message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReadings(dateFilter, page);
  }, [dateFilter, page, loadReadings]);

  function handleDateFilterChange(val) {
    setDateFilter(val);
    setPage(1);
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
    await loadReadings(dateFilter, page);
  }

  async function handleConfirmDelete() {
    if (!deletingReading) return;
    setIsDeleting(true);
    setErrorMessage("");
    try {
      await deleteReading(deletingReading.id);
      setDeletingReading(null);
      setSuccessMessage("Reading deleted successfully.");
      await loadReadings(dateFilter, page);
    } catch (err) {
      setErrorMessage(
        extractApiError(err, "Unable to delete reading.").message
      );
      setDeletingReading(null);
    } finally {
      setIsDeleting(false);
    }
  }

  const totalEntries = pagination.total ?? readings.length;

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Glucose Readings</h1>
          <p className="page-subtitle">
            View, filter, edit, and manage your recorded glucose history.
          </p>
        </div>

        <div className="page-actions">
          <DateSelector
            id="readings-filter-date"
            label="Filter by date"
            value={dateFilter}
            onChange={handleDateFilterChange}
          />
          {dateFilter && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => handleDateFilterChange("")}
            >
              Show all
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingReading(null);
              setFormModalOpen(true);
            }}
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

      <section className="section-card">
        <div className="section-header">
          <h2 className="section-title">
            {dateFilter
              ? `Readings for ${formatDisplayDate(dateFilter)}`
              : "All readings"}
          </h2>
          <span className="section-meta">
            {totalEntries} {totalEntries === 1 ? "entry" : "entries"}
          </span>
        </div>

        {loading ? (
          <div className="loading-state">Loading readings...</div>
        ) : readings.length === 0 ? (
          <EmptyState
            title="No readings found"
            message={
              dateFilter
                ? "No readings found for this date. Add your first glucose reading to get started."
                : "You have not recorded any glucose readings yet."
            }
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setEditingReading(null);
                  setFormModalOpen(true);
                }}
              >
                Add reading
              </button>
            }
          />
        ) : (
          <>
            <ReadingTable
              readings={readings}
              showDate
              onEdit={(reading) => {
                setEditingReading(reading);
                setFormModalOpen(true);
              }}
              onDelete={setDeletingReading}
            />
            {pagination.totalPages > 1 && (
              <div className="pagination-bar">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span className="section-meta">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {formModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="readings-modal-title"
        >
          <div className="modal-card">
            <h2
              id="readings-modal-title"
              className="section-title"
              style={{ marginBottom: "16px" }}
            >
              {editingReading ? "Edit glucose reading" : "Add glucose reading"}
            </h2>
            <ReadingForm
              initialReading={editingReading}
              defaultDate={dateFilter || undefined}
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
