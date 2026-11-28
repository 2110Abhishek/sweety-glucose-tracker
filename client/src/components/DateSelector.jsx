import { getTodayDateString } from "../utils/dateUtils";

export default function DateSelector({
  id = "selected-date",
  label = "Selected date",
  value,
  onChange,
  max = getTodayDateString(),
}) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="date"
        className="form-control"
        value={value}
        max={max}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

