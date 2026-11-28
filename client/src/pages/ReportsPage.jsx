import { useCallback, useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import DateSelector from "../components/DateSelector";
import EmptyState from "../components/EmptyState";
import ErrorMessage from "../components/ErrorMessage";
import MonthlyLineChart from "../components/MonthlyLineChart";
import ReadingTable from "../components/ReadingTable";
import StatCard from "../components/StatCard";
import { getReports } from "../services/reportService";
import {
  formatDateRange,
  formatDisplayDate,
  getTodayDateString,
} from "../utils/dateUtils";
import { extractApiError } from "../utils/formatters";

function PeriodSummaryCard({ title, period }) {
  return (
    <section className="section-card" style={{ marginBottom: 0 }}>
      <div className="section-header">
        <h2 className="section-title">{title}</h2>
        {period && (
          <span className="section-meta">
            {formatDateRange(period.start_date, period.end_date)}
          </span>
        )}
      </div>

      {!period || period.count === 0 ? (
        <EmptyState message="No readings available for this period." />
      ) : (
        <div className="report-stats-compact">
          <StatCard label="Highest" value={period.highest} subtle />
          <StatCard label="Lowest" value={period.lowest} subtle />
          <StatCard label="Average" value={period.average} subtle />
          <StatCard label="Readings" value={period.count} unit="" subtle />
        </div>
      )}
    </section>
  );
}

export default function ReportsPage() {
  const [selectedDate, setSelectedDate] = useState(getTodayDateString);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const loadReports = useCallback(async (date) => {
    setLoading(true);
    setErrorMessage("");
    try {
      const res = await getReports(date);
      setReports(res.data);
    } catch (err) {
      setErrorMessage(
        extractApiError(err, "Unable to load glucose reports.").message
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedDate) {
      loadReports(selectedDate);
    }
  }, [selectedDate, loadReports]);

  const daily = reports?.daily;

  return (
    <AppLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Glucose Reports</h1>
          <p className="page-subtitle">
            Daily, month-to-date, and previous-month summaries calculated from
            your log.
          </p>
        </div>

        <div className="page-actions">
          <DateSelector
            id="reports-date"
            label="Report reference date"
            value={selectedDate}
            onChange={(val) => {
              if (val) setSelectedDate(val);
            }}
          />
        </div>
      </div>

      <ErrorMessage message={errorMessage} />

      {loading ? (
        <div className="section-card">
          <div className="loading-state">Calculating reports...</div>
        </div>
      ) : (
        <>
          <section className="section-card">
            <div className="section-header">
              <h2 className="section-title">Daily report</h2>
              <span className="section-meta">
                {formatDisplayDate(reports?.selected_date || selectedDate)}
              </span>
            </div>

            {!daily || daily.count === 0 ? (
              <EmptyState message="No readings found for this date. Add your first glucose reading to get started." />
            ) : (
              <>
                <div className="stats-grid">
                  <StatCard label="Highest" value={daily.highest} subtle />
                  <StatCard label="Lowest" value={daily.lowest} subtle />
                  <StatCard label="Average" value={daily.average} subtle />
                  <StatCard
                    label="Readings"
                    value={`${daily.count} of 4`}
                    unit=""
                    subtle
                  />
                </div>
                <ReadingTable readings={daily.readings} showDate={false} />
              </>
            )}
          </section>

          <div className="reports-grid">
            <PeriodSummaryCard
              title="Month-to-date report"
              period={reports?.month_to_date}
            />
            <PeriodSummaryCard
              title="Previous-month report"
              period={reports?.previous_month}
            />
          </div>

          <section className="section-card">
            <div className="section-header">
              <h2 className="section-title">Month-to-date glucose trend</h2>
              <span className="section-meta">
                Daily average (mg/dl)
              </span>
            </div>
            <MonthlyLineChart data={reports?.monthly_trend || []} />
          </section>
        </>
      )}

      <div className="disclaimer-banner">
        Note: Averages are rounded to one decimal place. These statistics are
        for personal record keeping only and do not constitute medical advice or
        a diagnosis.
      </div>
    </AppLayout>
  );
}

