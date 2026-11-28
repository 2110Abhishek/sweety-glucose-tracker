import { formatDisplayDate } from "../utils/dateUtils";
import EmptyState from "./EmptyState";

export default function MonthlyLineChart({ data = [] }) {
  if (!data || data.length === 0) {
    return (
      <EmptyState message="No readings available to plot for this month-to-date period." />
    );
  }

  const width = 760;
  const height = 260;
  const pad = { top: 24, right: 24, bottom: 40, left: 48 };
  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;

  const averages = data.map((d) => Number(d.average));
  const rawMin = Math.min(...averages);
  const rawMax = Math.max(...averages);
  const minY = Math.max(40, Math.floor((rawMin - 20) / 10) * 10);
  const maxY = Math.min(600, Math.ceil((rawMax + 20) / 10) * 10);
  const ySpan = Math.max(20, maxY - minY);

  const getX = (index) => {
    if (data.length === 1) {
      return pad.left + plotWidth / 2;
    }
    return pad.left + (index / (data.length - 1)) * plotWidth;
  };

  const getY = (val) =>
    pad.top + plotHeight - ((val - minY) / ySpan) * plotHeight;

  const points = data.map((item, index) => ({
    ...item,
    x: getX(index),
    y: getY(Number(item.average)),
  }));

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");
  const yTicks = [minY, Math.round(minY + ySpan / 2), maxY];

  return (
    <div className="chart-container">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="line-chart-svg"
        role="img"
        aria-label="Month-to-date daily average glucose line chart"
      >
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={pad.left}
                y1={y}
                x2={width - pad.right}
                y2={y}
                stroke="#e5e7eb"
                strokeDasharray="4 4"
              />
              <text
                x={pad.left - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#6b7280"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#2e8b57"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polylinePoints}
          />
        )}

        {points.map((point) => {
          const shortDate = point.reading_date.slice(5);
          return (
            <g key={point.reading_date}>
              <circle
                cx={point.x}
                cy={point.y}
                r="5"
                fill="#2e8b57"
                stroke="#ffffff"
                strokeWidth="2"
              >
                <title>
                  {`${formatDisplayDate(point.reading_date)}: Avg ${
                    point.average
                  } mg/dl (Low ${point.lowest} – High ${point.highest}, ${
                    point.count
                  } reading${point.count === 1 ? "" : "s"})`}
                </title>
              </circle>
              <text
                x={point.x}
                y={height - 14}
                textAnchor="middle"
                fontSize="11"
                fill="#6b7280"
              >
                {shortDate}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

