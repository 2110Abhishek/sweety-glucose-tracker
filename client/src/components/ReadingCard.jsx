import { formatDisplayDate } from "../utils/dateUtils";
import { formatGlucoseValue, getSlotLabel } from "../utils/formatters";

export default function ReadingCard({ reading, showDate = true, onEdit, onDelete }) {
  return (
    <div className="reading-card">
      <div className="reading-card-top">
        <span className="slot-badge">{getSlotLabel(reading.time_slot)}</span>
        <span className="reading-card-value">
          {formatGlucoseValue(reading.value)}
        </span>
      </div>
      {showDate && (
        <div className="reading-card-date">
          {formatDisplayDate(reading.reading_date)}
        </div>
      )}
      {(onEdit || onDelete) && (
        <div className="table-actions">
          {onEdit && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onEdit(reading)}
            >
              Edit
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDelete(reading)}
            >
              Delete
            </button>
          )}
        </div>
      )}
    </div>
  );
}

