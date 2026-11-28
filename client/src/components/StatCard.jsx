export default function StatCard({ label, value, unit = "mg/dl", subtle = false }) {
  const displayValue = value === null || value === undefined ? "—" : value;
  const showUnit = value !== null && value !== undefined && Boolean(unit);

  return (
    <div className={`stat-card ${subtle ? "subtle" : ""}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value-row">
        <span className="stat-value">{displayValue}</span>
        {showUnit && <span className="stat-unit">{unit}</span>}
      </div>
    </div>
  );
}

