"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type {
  CheckKind,
  CheckResult,
} from "../lib/contracts/schemas";

import styles from "./HomeDashboard.module.css";

/**
 * M5 — Guest Dashboard
 * UX-02: Session-only scan history.
 * No raw submitted information is retained in history.
 */

export interface SessionStats {
  total: number;
  byKind: Partial<Record<CheckKind, number>>;
  byBand: Record<string, number>;
  inconclusive: number;
}

interface ScanHistoryItem {
  kind: CheckKind;
  score: number | null;
  bandLabel: string;
}

interface DashboardContextType {
  stats: SessionStats;
  history: ScanHistoryItem[];
  record: (result: CheckResult) => void;
  clearHistory: () => void;
}

const emptyStats = (): SessionStats => ({
  total: 0,
  byKind: {},
  byBand: {},
  inconclusive: 0,
});

const DashboardContext = createContext<DashboardContextType>({
  stats: emptyStats(),
  history: [],
  record: () => {},
  clearHistory: () => {},
});

// Calculate dashboard statistics
export function calculateSessionStats(
  history: ScanHistoryItem[]
): SessionStats {
  const stats = emptyStats();

  for (const item of history) {
    stats.total++;

    stats.byKind[item.kind] =
      (stats.byKind[item.kind] ?? 0) + 1;

    if (item.score === null) {
      stats.inconclusive++;
    } else {
      stats.byBand[item.bandLabel] =
        (stats.byBand[item.bandLabel] ?? 0) + 1;
    }
  }

  return stats;
}

// Dashboard provider
export function SessionDashboardProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [history, setHistory] = useState<
    ScanHistoryItem[]
  >([]);

  // Store only safe result information
  const record = useCallback((result: CheckResult) => {
    const newItem: ScanHistoryItem = {
      kind: result.kind,
      score: result.score,
      bandLabel:
        result.score === null
          ? "Insufficient evidence"
          : result.bandLabel,
    };

    setHistory((previous) => [
      newItem,
      ...previous,
    ]);
  }, []);

  // Clear all guest history
  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const stats = useMemo(
    () => calculateSessionStats(history),
    [history]
  );

  const value = useMemo(
    () => ({
      stats,
      history,
      record,
      clearHistory,
    }),
    [stats, history, record, clearHistory]
  );

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
}

// Access dashboard data
export function useSessionDashboard() {
  return useContext(DashboardContext);
}

// Convert category names into readable labels
function formatCategory(kind: CheckKind) {
  switch (kind) {
    case "donation":
      return "Donation Check";

    case "news":
      return "News Verification";

    case "social":
      return "Social Media Trust";

    case "link":
      return "Link Scanner";

    case "app":
      return "App Scanner";

    default:
      return "Unknown Check";
  }
}

// Risk indicator colours
function getRiskStyle(score: number | null) {
  if (score === null) {
    return {
      backgroundColor: "#edf2f7",
      color: "#475569",
    };
  }

  if (score >= 70) {
    return {
      backgroundColor: "#fee2e2",
      color: "#991b1b",
    };
  }

  if (score >= 50) {
    return {
      backgroundColor: "#ffedd5",
      color: "#9a3412",
    };
  }

  if (score >= 20) {
    return {
      backgroundColor: "#fef3c7",
      color: "#854d0e",
    };
  }

  return {
    backgroundColor: "#dcfce7",
    color: "#166534",
  };
}

// Dashboard interface
export function SessionSummary() {
  const {
    stats,
    history,
    clearHistory,
  } = useSessionDashboard();

  const highRisk = history.filter(
    (item) =>
      item.score !== null &&
      item.score >= 70
  ).length;

  const elevatedRisk = history.filter(
    (item) =>
      item.score !== null &&
      item.score >= 50 &&
      item.score < 70
  ).length;

  const summaryCards = [
    {
      label: "Total Scans",
      value: stats.total,
    },
    {
      label: "High Risk",
      value: highRisk,
    },
    {
      label: "Elevated Risk",
      value: elevatedRisk,
    },
    {
      label: "Inconclusive",
      value: stats.inconclusive,
    },
  ];

  return (
    <section aria-labelledby="history-title">

      {/* Header */}

      <div className={styles.historyHeader}>
        <div>
          <h2
            id="history-title"
            className={styles.sectionTitle}
          >
            Scan History
          </h2>

          <p className={styles.sectionDescription}>
            Review your checks from the current session.
          </p>
        </div>

        <button
          type="button"
          className={styles.clearButton}
          onClick={clearHistory}
          disabled={history.length === 0}
          style={{
            opacity: history.length === 0 ? 0.55 : 1,
            cursor:
              history.length === 0
                ? "not-allowed"
                : "pointer",
          }}
        >
          Clear History
        </button>
      </div>

      {/* Dashboard statistics */}

      <div
        className={styles.statsGrid}
        aria-live="polite"
      >
        {summaryCards.map((item) => (
          <div
            key={item.label}
            className={styles.statCard}
          >
            <span className={styles.statValue}>
              {item.value}
            </span>

            <span className={styles.statLabel}>
              {item.label}
            </span>
          </div>
        ))}
      </div>

      {/* Individual scan history */}

      {history.length === 0 ? (
        <div
          className={styles.emptyHistory}
          role="status"
        >
          <h3>No scans yet</h3>

          <p>
            Your completed checks will appear here.
          </p>
        </div>
      ) : (
        <div style={{ marginTop: "28px" }}>

          <h3>Recent Activity</h3>

          <ol
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
            }}
          >
            {history.map((item, index) => (
              <li
                key={history.length - index}
                className={styles.historyItem}
              >
                <div>
                  <strong>
                    {formatCategory(item.kind)}
                  </strong>

                  <p
                    className="meta"
                    style={{ margin: "6px 0 0" }}
                  >
                    Scan #{history.length - index}
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "14px",
                  }}
                >
                  <strong>
                    {item.score === null
                      ? "No score"
                      : `${item.score}/100`}
                  </strong>

                  <span
                    style={{
                      ...getRiskStyle(item.score),
                      padding: "7px 14px",
                      borderRadius: "30px",
                      fontSize: "13px",
                      fontWeight: 700,
                    }}
                  >
                    {item.bandLabel}
                  </span>
                </div>
              </li>
            ))}
          </ol>

          {/* Category summary */}

          <div style={{ marginTop: "24px" }}>
            <h3>Checks by Category</h3>

            <p className="meta">
              {Object.entries(stats.byKind)
                .map(
                  ([kind, count]) =>
                    `${formatCategory(kind as CheckKind)}: ${count}`
                )
                .join(" · ")}
            </p>
          </div>

          {/* Risk distribution */}

          <div style={{ marginTop: "20px" }}>
            <h3>Risk Distribution</h3>

            <p className="meta">
              {Object.entries(stats.byBand)
                .map(
                  ([band, count]) =>
                    `${band}: ${count}`
                )
                .join(" · ") || "No scored results"}
            </p>
          </div>

        </div>
      )}

      {/* Privacy notice */}

      <div
        style={{
          padding: "16px",
          marginTop: "24px",
          borderRadius: "12px",
          backgroundColor: "#edf7ff",
          color: "#254b68",
          fontSize: "14px",
          lineHeight: 1.7,
        }}
      >
        <strong>Privacy notice</strong>

        <p style={{ margin: "5px 0 0" }}>
          Guest history is stored temporarily in memory.
          Refreshing this page or clearing your history
          removes these records. Submitted messages,
          payment numbers and URLs are excluded from
          this history.
        </p>
      </div>

    </section>
  );
}
