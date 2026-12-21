"use client";

import { useCallback, useState } from "react";
import type { CheckResult } from "../lib/contracts/schemas";
import { useSessionDashboard } from "./SessionDashboard";
import { useScan } from "./ScanContext";

/** Shared submit/error/result state for all five check forms (UX-01). */
export function useCheck() {
  const { record } = useSessionDashboard();
  const { startScan, stopScan } = useScan();
  const [result, setResult] = useState<CheckResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const submit = useCallback(
    async (payload: unknown) => {
      setLoading(true);
      startScan();
      setErrorMessage(null);
      setFieldErrors({});
      try {
        const res = await fetch("/api/checks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const body = await res.json();
        if (!res.ok) {
          setResult(null);
          const message =
            body?.error?.message ?? "Verification unavailable. Try again.";
          setErrorMessage(
            res.status === 503 ? "Verification unavailable. Try again." : message,
          );
          if (Array.isArray(body?.error?.fields)) {
            const map: Record<string, string> = {};
            for (const f of body.error.fields) map[f.path] = f.message;
            setFieldErrors(map);
          }
          return;
        }
        setResult(body as CheckResult);
        record(body as CheckResult);
      } catch {
        setResult(null);
        setErrorMessage("Verification unavailable. Try again.");
      } finally {
  setLoading(false);
  stopScan();
}
    },
   [record, startScan, stopScan],
  );

  const clear = useCallback(() => {
    setResult(null);
    setErrorMessage(null);
    setFieldErrors({});
  }, []);

  return { result, errorMessage, fieldErrors, loading, submit, clear };
}
