"use client";

import type { CheckResult } from "../../lib/contracts/schemas";
import styles from "./risk-zone.module.css";

/**
 * M4 result extras (LNK-02/LNK-04, APP-04). The user's own URL is rendered
 * only as inert text — never as a clickable link. The store link, when shown,
 * comes from the reviewed directory rather than from user input.
 */
export function RiskZoneDetails({ result }: { result: CheckResult }) {
  const d = result.details ?? {};

  if (result.kind === "link") {
    return (
      <section className={styles.panel} aria-label="Inspected destination">
        <h3>What we inspected</h3>
        <dl className={styles.rows}>
          <dt>Link (text only)</dt>
          <dd>
            <code className={styles.inert}>
              {String(d.safeDisplayUrl ?? d.hostname ?? "")}
            </code>
          </dd>
          <dt>Actual host</dt>
          <dd>{String(d.hostname ?? "")}</dd>
          <dt>Readable domain</dt>
          <dd>{String(d.registrableDomain ?? "")}</dd>
          <dt>ASCII host</dt>
          <dd>{String(d.asciiHostname ?? "")}</dd>
          <dt>Transport</dt>
          <dd>{String(d.transport ?? "")}</dd>
        </dl>
        {d.unresolvedDestination === true && (
          <p className={styles.note}>
            The final destination behind this short link is unresolved. Nothing
            was opened or redirected.
          </p>
        )}
        {d.verdictNote && <p className={styles.note}>{String(d.verdictNote)}</p>}
        <p className={styles.note}>{String(d.note ?? "")}</p>
      </section>
    );
  }

  if (result.kind === "app") {
    const unknowns = Array.isArray(d.unverified) ? d.unverified : [];
    return (
      <section className={styles.panel} aria-label="What remains unknown">
        <h3>What remains unknown</h3>
        {unknowns.length > 0 && (
          <ul className={styles.unknowns}>
            {unknowns.map((item) => (
              <li key={String(item)}>{String(item)}</li>
            ))}
          </ul>
        )}
        {d.officialStoreUrl && (
          <p className={styles.note}>
            Reviewed listing:{" "}
            <a
              className={styles.storeLink}
              href={String(d.officialStoreUrl)}
              target="_blank"
              rel="noreferrer noopener"
            >
              Open the official store listing
            </a>
            . This link comes from the reviewed directory, not from what you entered.
          </p>
        )}
        {d.permissionsReported && (
          <p className={styles.note}>
            Permissions shown below are user-reported, not verified:{" "}
            {String(d.permissionsReported)}.
          </p>
        )}
      </section>
    );
  }

  return null;
}
