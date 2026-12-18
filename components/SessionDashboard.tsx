"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { CheckKind, CheckResult } from "../lib/contracts/schemas";

/** Guest dashboard (UX-02): current-session counts held in memory only. */

export interface SessionStats {
  total: number;
  byKind: Partial<Record<CheckKind, number>>;
  byBand: Record<string, number>;
  inconclusive: number;
}

const emptyStats = (): SessionStats => ({
  total: 0,
  byKind: {},
  byBand: {},
  inconclusive: 0,
});

const DashboardContext = createContext<{
  stats: SessionStats;
  record: (result: CheckResult) => void;
}>({ stats: emptyStats(), record: () => {} });

export function SessionDashboardProvider({ children }: { children: ReactNode }) {
  const [stats, setStats] = useState<SessionStats>(emptyStats);
  const record = useCallback((result: CheckResult) => {
    setStats((prev) => {
      const next: SessionStats = {
        total: prev.total + 1,
        byKind: { ...prev.byKind, [result.kind]: (prev.byKind[result.kind] ?? 0) + 1 },
        byBand: { ...prev.byBand },
        inconclusive: prev.inconclusive,
      };
      if (result.score === null) {
        next.inconclusive++;
      } else {
        next.byBand[result.bandLabel] = (next.byBand[result.bandLabel] ?? 0) + 1;
      }
      return next;
    });
  }, []);
  return (
    <DashboardContext.Provider value={{ stats, record }}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useSessionDashboard() {
  return useContext(DashboardContext);
}

export function SessionSummary() {
  const { stats } = useSessionDashboard();
  const kindRows = Object.entries(stats.byKind);
  const bandRows = Object.entries(stats.byBand);
  return (
    <section className="card" aria-label="Your checks this session">
      <h2 style={{ marginTop: 0 }}>Your checks this session (guest dashboard)</h2>
      {stats.total === 0 ? (
        <p className="meta">
          No checks yet in this visit. Completed checks will be counted here — in
          memory only, nothing is saved or uploaded for guests.
        </p>
      ) : (
        <>
          <p>
            <strong>{stats.total}</strong> check(s) this session.
          </p>
          {kindRows.length > 0 && (
            <p className="meta">
              By type: {kindRows.map(([k, v]) => `${k}: ${v}`).join(" · ")}
            </p>
          )}
          {bandRows.length > 0 && (
            <p className="meta">
              Risk bands: {bandRows.map(([k, v]) => `${k}: ${v}`).join(" · ")}
            </p>
          )}
          <p className="meta">
            Inconclusive (no score): {stats.inconclusive} — shown separately, never
            counted in risk-band totals.
          </p>
        </>
      )}
    </section>
  );
}
