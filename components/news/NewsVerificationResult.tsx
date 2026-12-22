"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import type { CheckResult } from "../../lib/contracts/schemas";
import styles from "./news.module.css";
import { ScoreGauge } from "../ScoreGauge";
import { RelatedNews } from "./RelatedNews";
import { SourceComparison } from "./SourceComparison";
import { LiveCoverage } from "./LiveCoverage";

const STATUS_CLASS: Record<string, string> = {
  supported: styles.statusSupported,
  contradicted: styles.statusContradicted,
  mixed: styles.statusMixed,
  unverified: styles.statusUnverified,
  "conflicting-sources": styles.statusConflicting,
};

/**
 * Verification result presentation (module spec §3/§9): verdict banner,
 * risk explanation, signal breakdown, recommended action, source
 * comparison, related news and the Conscious Panel lesson link.
 * Focus moves to the heading; the form stays for corrections (UX-01).
 */
export function NewsVerificationResult({
  result,
  submittedClaim,
}: {
  result: CheckResult;
  submittedClaim: string;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [result]);

  const status = result.verificationStatus ?? "unverified";
  const bannerClass = STATUS_CLASS[status] ?? styles.statusUnverified;
  const riskExplanation =
    typeof result.details?.riskExplanation === "string"
      ? result.details.riskExplanation
      : undefined;

  return (
    <section className={styles.panel} aria-label="Verification result">
      <div className={`${styles.verdictBanner} ${bannerClass}`}>
        <h2 ref={headingRef} tabIndex={-1} style={{ marginTop: 0 }}>
          {result.verdict ?? result.bandLabel}
        </h2>
        <ScoreGauge score={result.score} band={result.band} bandLabel={result.bandLabel} />
        <p className={styles.meta} style={{ marginTop: 8 }}>
          Coverage: {result.coverage} · Rule set {result.ruleVersion} · Reviewed
          reference date {result.referenceDate}
        </p>
        {riskExplanation && <p style={{ marginBottom: 0 }}>{riskExplanation}</p>}
      </div>

      {result.evidenceDims && result.evidenceDims.length > 0 && (
        <section aria-label="Trust signals">
          <h3 style={{ marginBottom: 4 }}>Trust signals</h3>
          <p className={styles.meta} style={{ marginTop: 0 }}>
            Several dimensions are compared, not one verdict. These are qualifiers
            from reviewed records — not probabilities.
          </p>
          <div className={styles.dimsRow}>
            {result.evidenceDims.map((dim) => (
              <span
                key={dim.label}
                className={`${styles.dimChip} ${
                  dim.status === "match"
                    ? styles.dimMatch
                    : dim.status === "mismatch"
                      ? styles.dimMismatch
                      : styles.dimUnknown
                }`}
                title={dim.detail}
              >
                <span className={styles.dimDot} aria-hidden="true" />
                {dim.label}
                <span className="sr-only">: {dim.detail}</span>
              </span>
            ))}
          </div>
          <ul className={styles.diffList}>
            {result.evidenceDims.map((dim) => (
              <li key={`${dim.label}-detail`}>
                <strong>{dim.label}:</strong> {dim.detail}
              </li>
            ))}
          </ul>
        </section>
      )}

      {result.signals.length > 0 ? (
        <ul className={styles.signalList}>
          {result.signals.map((s) => (
            <li key={s.id}>
              <strong>
                {s.id} (+{s.points})
              </strong>{" "}
              — {s.reason}
              <span className="signalBar" aria-hidden="true">
                <span
                  className="signalBarFill"
                  style={{ width: `${Math.min(100, s.points)}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          No risk signal was applied. A missing or conflicting verdict is shown
          without a numeric score — never guess from similar wording alone.
        </p>
      )}

      <div className={styles.actionBox}>
        <strong>Recommended action:</strong> {result.action}
      </div>

      <SourceComparison submittedClaim={submittedClaim} entries={result.related ?? []} />
      <RelatedNews entries={result.related ?? []} />

      <LiveCoverage key={submittedClaim} claim={submittedClaim} />

      <p>
        <Link className={styles.lessonLink} href={`/learn#${result.lesson}`}>
          Practice this in the Conscious Panel
        </Link>
      </p>
      <p className={styles.meta}>
        Scores summarise warning signs in the information you provided; they are
        not probabilities and not proof of truth or falsity. Data source:{" "}
        {result.source === "fixtures"
          ? "built-in fictional demo records"
          : "MongoDB reviewed records"}
        .
      </p>
    </section>
  );
}
