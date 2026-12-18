"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import type { CheckResult } from "../lib/contracts/schemas";

/**
 * Shared result view (UX-01, RSK-01/02): score or explicit "no score",
 * every signal contribution, coverage/skipped checks, rule version,
 * reference date, one next action and the mapped lesson.
 * Focus moves to the heading; the form stays available for corrections.
 * User-submitted links are rendered as inert text — only reviewed-source
 * links (evidenceUrl) are clickable.
 */
export function ResultCard({ result }: { result: CheckResult }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, [result]);

  const detailEntries = Object.entries(result.details ?? {}).filter(
    ([, v]) => v !== undefined && v !== "" && v !== false,
  );

  return (
    <section className="card result-card" aria-label="Check result">
      <h2 ref={headingRef} tabIndex={-1}>
        Result: {result.bandLabel}
        {result.verdict ? ` — ${result.verdict}` : ""}
      </h2>

      {result.prominentWarning && (
        <p className="prominent-warning" role="alert">
          {result.prominentWarning}
        </p>
      )}

      <div className="result-score">
        {result.score === null ? (
          <span className="score-badge" aria-label="No numeric score">
            —
          </span>
        ) : (
          <span className="score-badge">{result.score}</span>
        )}
        <strong className="band-label">{result.bandLabel}</strong>
        <span className="meta">
          Coverage: {result.coverage} · Rule set {result.ruleVersion} · Compared
          against reviewed records dated {result.referenceDate}
        </span>
      </div>

      <div className="action-box">
        <strong>Next step:</strong> {result.action}
      </div>

      {result.signals.length > 0 ? (
        <ul className="signal-list">
          {result.signals.map((s) => (
            <li key={s.id}>
              <strong>
                {s.id} (+{s.points})
              </strong>{" "}
              — {s.reason}
              {s.evidence && <span className="evidence">{s.evidence}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p>No warning signals were triggered by the evidence that could be checked.</p>
      )}

      {result.skipped.length > 0 && (
        <p className="skipped">
          Checks not run: {result.skipped.join(", ")}. Unavailable data never adds
          points.
        </p>
      )}

      {result.related && result.related.length > 0 && (
        <>
          <h3>Reviewed sources</h3>
          <ul className="related-list">
            {result.related.map((r, i) => (
              <li key={i}>
                <strong>{r.publisher}</strong>
                {r.publicationDate ? ` · ${r.publicationDate}` : ""} —{" "}
                <em>“{r.reviewedWording}”</em>
                {r.note && <span className="evidence">{r.note}</span>}
                {r.evidenceUrl && (
                  <span className="evidence">
                    <a href={r.evidenceUrl} target="_blank" rel="noreferrer noopener">
                      Open reviewed source
                    </a>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {detailEntries.length > 0 && (
        <details className="result-details">
          <summary>Evidence details (redacted)</summary>
          <dl>
            {detailEntries.map(([key, value]) => (
              <div key={key} style={{ display: "contents" }}>
                <dt>{key}</dt>
                <dd style={{ margin: 0 }}>
                  {Array.isArray(value) ? value.join(", ") : String(value)}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      {result.details?.containsLink === true && (
        <p>
          This message contains a link.{" "}
          <Link href="/risk-zone">Check it separately in the Risk Zone</Link> — it
          will never be opened automatically.
        </p>
      )}

      <p>
        <Link href={`/learn#${result.lesson}`}>Practice this in the Conscious Panel</Link>
      </p>
      <p className="meta">
        This score summarises warning signs found in the information you provided;
        it is a heuristic, not proof of fraud or safety. Data source:{" "}
        {result.source === "fixtures" ? "built-in fictional demo records" : "MongoDB reviewed records"}.
      </p>
    </section>
  );
}
