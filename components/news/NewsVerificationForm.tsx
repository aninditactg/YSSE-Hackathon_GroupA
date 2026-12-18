"use client";

import { useRef, useState, type FormEvent } from "react";
import { NEWS_SAMPLES } from "../../lib/data/newsReferences";
import { useCheck } from "../useCheck";
import styles from "./news.module.css";
import { NewsLoadingState } from "./NewsLoadingState";
import { NewsVerificationResult } from "./NewsVerificationResult";

const MIN_LENGTH = 10;
const MAX_LENGTH = 2000;

/**
 * M2 news verification form (module spec §3): claim textarea with character
 * counter, optional source URL + publication date, Verify / Clear /
 * Try an Example, and the initial, loading, invalid-input, retry and
 * result states. Submits to the shared POST /api/checks dispatcher.
 */
export function NewsVerificationForm() {
  const [claim, setClaim] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [publicationDate, setPublicationDate] = useState("");
  const [submittedClaim, setSubmittedClaim] = useState("");
  const sampleIndex = useRef(0);
  const { result, errorMessage, fieldErrors, loading, submit, clear } = useCheck();

  const doSubmit = () => {
    setSubmittedClaim(claim);
    void submit({
      kind: "news",
      claim,
      ...(publicationDate ? { publicationDate } : {}),
      ...(sourceUrl.trim() ? { sourceUrl: sourceUrl.trim() } : {}),
    });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    doSubmit();
  };

  const reset = () => {
    setClaim("");
    setSourceUrl("");
    setPublicationDate("");
    setSubmittedClaim("");
    clear();
  };

  const loadExample = () => {
    const sample = NEWS_SAMPLES[sampleIndex.current % NEWS_SAMPLES.length];
    sampleIndex.current += 1;
    setClaim(sample.claim);
    setPublicationDate(sample.publicationDate ?? "");
    setSourceUrl("");
  };

  const tooShort = claim.trim().length > 0 && claim.trim().length < MIN_LENGTH;

  return (
    <div className={styles.shell}>
      <form onSubmit={onSubmit} noValidate>
        <div className={styles.panel}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="news-claim">
              News headline or claim
            </label>
            <p className={styles.hint}>
              Paste one headline or claim (10–2,000 characters) in English,
              Bangla or Banglish. Numbers, dates and negations matter — keep
              them exactly as published.
            </p>
            <textarea
              id="news-claim"
              className={styles.textarea}
              value={claim}
              onChange={(e) => setClaim(e.target.value)}
              required
              aria-describedby="news-claim-counter"
            />
            <p
              id="news-claim-counter"
              className={`${styles.counter} ${tooShort ? styles.counterWarn : ""}`}
            >
              {claim.length} / {MAX_LENGTH} characters
              {tooShort ? ` — enter at least ${MIN_LENGTH}` : ""}
            </p>
            {fieldErrors.claim && (
              <p className={styles.fieldError} role="alert">
                {fieldErrors.claim}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="news-source-url">
              News source URL (optional)
            </label>
            <p className={styles.hint}>
              The URL is validated but never fetched or opened by Detectify.
            </p>
            <input
              id="news-source-url"
              className={styles.input}
              type="text"
              inputMode="url"
              autoComplete="off"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
            />
            {fieldErrors.sourceUrl && (
              <p className={styles.fieldError} role="alert">
                {fieldErrors.sourceUrl}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="news-date">
              Publication date (optional)
            </label>
            <p className={styles.hint}>
              A verdict requires a compatible date. If the reviewed item is
              about a different date, the result stays Unverified.
            </p>
            <input
              id="news-date"
              className={styles.dateInput}
              type="date"
              value={publicationDate}
              onChange={(e) => setPublicationDate(e.target.value)}
            />
            {fieldErrors.publicationDate && (
              <p className={styles.fieldError} role="alert">
                {fieldErrors.publicationDate}
              </p>
            )}
          </div>

          <div className={styles.actions}>
            <button type="submit" className={styles.btnPrimary} disabled={loading}>
              {loading ? "Verifying…" : "Verify News"}
            </button>
            <button type="button" className={styles.btnSecondary} onClick={loadExample}>
              Try an Example
            </button>
            <button type="button" className={styles.btnSecondary} onClick={reset}>
              Clear Input
            </button>
          </div>

          {loading && <NewsLoadingState />}

          {!loading && errorMessage && (
            <div className={styles.errorBox} role="alert">
              <p style={{ marginTop: 0 }}>{errorMessage}</p>
              <button type="button" className={styles.btnSecondary} onClick={doSubmit}>
                Try again
              </button>
            </div>
          )}
        </div>
      </form>

      {result && (
        <NewsVerificationResult result={result} submittedClaim={submittedClaim} />
      )}
    </div>
  );
}
