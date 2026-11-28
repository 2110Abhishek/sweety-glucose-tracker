import { useState } from "react";
import { getTodayDateString } from "../utils/dateUtils";
import { TIME_SLOT_OPTIONS, extractApiError } from "../utils/formatters";
import ErrorMessage from "./ErrorMessage";

export default function ReadingForm({
  initialReading = null,
  defaultDate,
  onSubmit,
  onCancel,
}) {
  const today = getTodayDateString();
  const isEdit = Boolean(initialReading);

  const [readingDate, setReadingDate] = useState(
    initialReading?.reading_date || defaultDate || today
  );
  const [timeSlot, setTimeSlot] = useState(initialReading?.time_slot || "");
  const [value, setValue] = useState(
    initialReading?.value !== undefined ? String(initialReading.value) : ""
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function validateClient() {
    const errors = {};
    const trimmedDate = readingDate.trim();
    if (!trimmedDate) {
      errors.reading_date = "Please select a date.";
    } else if (trimmedDate > today) {
      errors.reading_date = "Reading date cannot be in the future.";
    }

    if (!timeSlot) {
      errors.time_slot = "Please select a valid time slot.";
    }

    const trimmedValue = value.trim();
    if (!trimmedValue) {
      errors.value = "Please enter a glucose value.";
    } else if (!/^-?\d+$/.test(trimmedValue)) {
      errors.value = "Please enter a valid whole number.";
    } else {
      const numeric = Number(trimmedValue);
      if (numeric < 40 || numeric > 600) {
        errors.value = "Glucose value must be between 40 and 600 mg/dl.";
      }
    }

    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    const errors = validateClient();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      await onSubmit({
        reading_date: readingDate.trim(),
        time_slot: timeSlot,
        value: Number(value.trim()),
      });
    } catch (err) {
      const parsed = extractApiError(err, "Unable to save glucose reading.");
      setFormError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form-stack" onSubmit={handleSubmit} noValidate>
      <ErrorMessage message={formError} />

      <div className="form-group">
        <label className="form-label" htmlFor="reading-date">
          Date
        </label>
        <input
          id="reading-date"
          type="date"
          max={today}
          className={`form-control ${fieldErrors.reading_date ? "has-error" : ""}`}
          value={readingDate}
          onChange={(e) => setReadingDate(e.target.value)}
        />
        {fieldErrors.reading_date && (
          <span className="field-error">{fieldErrors.reading_date}</span>
        )}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="reading-slot">
          Time slot
        </label>
        <select
          id="reading-slot"
          className={`form-control ${fieldErrors.time_slot ? "has-error" : ""}`}
          value={timeSlot}
          onChange={(e) => setTimeSlot(e.target.value)}
        >
          <option value="">Select a time slot</option>
          {TIME_SLOT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {fieldErrors.time_slot && (
          <span className="field-error">{fieldErrors.time_slot}</span>
        )}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="reading-value">
          Glucose value
        </label>
        <div className="input-with-unit">
          <input
            id="reading-value"
            type="text"
            inputMode="numeric"
            placeholder="e.g. 120"
            className={`form-control ${fieldErrors.value ? "has-error" : ""}`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <span className="input-unit">mg/dl</span>
        </div>
        {fieldErrors.value && (
          <span className="field-error">{fieldErrors.value}</span>
        )}
      </div>

      <div className="form-actions">
        {onCancel && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? "Saving..." : isEdit ? "Update reading" : "Save reading"}
        </button>
      </div>
    </form>
  );
}

