import { formatDisplayDate } from "../utils/dateUtils";
import { formatGlucoseValue, getSlotLabel } from "../utils/formatters";
import ReadingCard from "./ReadingCard";

export default function ReadingTable({
  readings,
  showDate = true,
  onEdit,
  onDelete,
}) {
  const showActions = Boolean(onEdit || onDelete);

  return (
    <>
      <div className="table-wrapper desktop-table">
        <table className="reading-table">
          <thead>
            <tr>
              {showDate && <th>Date</th>}
              <th>Time slot</th>
              <th>Value</th>
              {showActions && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {readings.map((reading) => (
              <tr key={reading.id || `${reading.reading_date}-${reading.time_slot}`}>
                {showDate && <td>{formatDisplayDate(reading.reading_date)}</td>}
                <td>
                  <span className="slot-badge">
                    {getSlotLabel(reading.time_slot)}
                  </span>
                </td>
                <td>
                  <strong>{formatGlucoseValue(reading.value)}</strong>
                </td>
                {showActions && (
                  <td>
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
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mobile-cards">
        {readings.map((reading) => (
          <ReadingCard
            key={reading.id || `${reading.reading_date}-${reading.time_slot}`}
            reading={reading}
            showDate={showDate}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    </>
  );
}

