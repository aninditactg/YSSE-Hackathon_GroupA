"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const isSocial = result.kind === "social";

  useEffect(() => {
    headingRef.current?.focus();
  }, [result]);

  const socialDetailKeys = new Set([
    "enteredHandle",
    "expectedHandle",
    "platform",
    "claimedOrganization",
    "claimedOrganizationSource",
    "directoryOrganization",
    "directoryOrganizationSource",
    "identity",
    "ambiguousExcerpts",
    "containsLink",
    "links",
  ]);
  const detailEntries = Object.entries(result.details ?? {}).filter(
    ([key, v]) =>
      v !== undefined &&
      v !== "" &&
      v !== false &&
      (!isSocial || !socialDetailKeys.has(key)),
  );
  const enteredHandle = result.details?.enteredHandle;
  const expectedHandle = result.details?.expectedHandle;
  const identity = result.details?.identity;
  const ambiguousExcerpts = result.details?.ambiguousExcerpts;
  const links = result.details?.links;

  return (
    <section
      className={`card result-card${isSocial ? " result-social" : ""}`}
      aria-label="Check result"
    >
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
          <span
            className="score-badge"
            aria-label={isSocial ? "Insufficient evidence: no numeric score" : "No numeric score"}
          >
            —
          </span>
        ) : (
          <span className="score-badge">{result.score}</span>
        )}
        <strong className="band-label">
          {isSocial && result.score === null ? "Insufficient evidence" : result.bandLabel}
        </strong>
        <span className="meta">
          Coverage: {isSocial
            ? result.coverage === "partial" ? "Partial" : "Full"
            : result.coverage} · Rule set {result.ruleVersion} · Compared
          against reviewed records dated {result.referenceDate}
        </span>
      </div>

      {isSocial && (
        <div className="social-result-details">
          <h3>Identity comparison</h3>
          <dl className="identity-grid">
            <div>
              <dt>Entered handle</dt>
              <dd>{typeof enteredHandle === "string" ? enteredHandle : "Not provided"}</dd>
            </div>
            <div>
              <dt>Expected handle</dt>
              <dd>
                {typeof expectedHandle === "string"
                  ? expectedHandle
                  : "No reviewed directory match"}
              </dd>
            </div>
          </dl>

          <h3>From you vs. from the reviewed directory</h3>
          <dl className="provenance-grid">
            <div>
              <dt>From you</dt>
              <dd>
                Handle, platform, organisation and message are visitor-provided.
              </dd>
            </div>
            <div>
              <dt>From the reviewed directory</dt>
              <dd>
                {typeof expectedHandle === "string"
                  ? "Organisation and expected handle came from a reviewed directory entry."
                  : "No organisation/platform directory match was available."}
              </dd>
            </div>
          </dl>

          {typeof identity === "string" && (
            <p
              className={typeof expectedHandle === "string" ? "meta" : "identity-unverified"}
              role="status"
            >
              <strong>
                {typeof expectedHandle === "string" ? "Identity: " : "Identity not verified"}
              </strong>
              {typeof expectedHandle === "string" ? identity : " — directory match not found"}
            </p>
          )}
          {typeof expectedHandle !== "string" && (
            <p className="meta">
              Message checks still ran. A missing directory match is not a signal of mismatch.
            </p>
          )}
        </div>
      )}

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
              {s.evidence && (
                isSocial
                  ? <mark className="evidence-mark">{s.evidence}</mark>
                  : <span className="evidence">{s.evidence}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>No warning signals were triggered by the evidence that could be checked.</p>
      )}

      {isSocial && Array.isArray(ambiguousExcerpts) && ambiguousExcerpts.length > 0 && (
        <div className="ambiguous-box">
          <strong>For review — no points awarded</strong>
          {ambiguousExcerpts.map((excerpt, index) => (
            <mark className="evidence-mark" key={`${excerpt}-${index}`}>
              {excerpt}
            </mark>
          ))}
        </div>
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

      {isSocial
        ? result.details?.containsLink === true && (
            <div className="link-offer">
              <strong>Link detected — separate check offered</strong>
              {Array.isArray(links) && links.length > 0 && (
                <ul className="inert-link-list" aria-label="Detected links">
                  {links.map((link, index) => (
                    <li key={`${link}-${index}`}><code>{link}</code></li>
                  ))}
                </ul>
              )}
              <p className="hint">
                The address will not be opened or fetched. Continue only if you choose.
              </p>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => router.push("/risk-zone")}
              >
                Check this link in Risk Zone
              </button>
            </div>
          )
        : result.details?.containsLink === true && (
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
