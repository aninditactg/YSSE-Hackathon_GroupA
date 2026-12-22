"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { NEWS_SAMPLES } from "../../lib/data/newsReferences";
import { useCheck } from "../useCheck";
import { VoiceButton } from "../input/VoiceButton";
import { ImageTextCapture } from "../input/ImageTextCapture";
import toolStyles from "../input/inputTools.module.css";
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

  const loadSample = (sample: (typeof NEWS_SAMPLES)[number]) => {
    setClaim(sample.claim);
    setPublicationDate(sample.publicationDate ?? "");
    setSourceUrl("");
    setSubmittedClaim("");
    clear();
  };

  const loadExample = () => {
    const sample = NEWS_SAMPLES[sampleIndex.current % NEWS_SAMPLES.length];
    sampleIndex.current += 1;
    loadSample(sample);
  };

  const tooShort = claim.trim().length > 0 && claim.trim().length < MIN_LENGTH;

  /** Live language hint from the claim text (Bangla script / Banglish / English). */
  const detectedLang = useMemo(() => {
    const text = claim.trim();
    if (!text) return null;
    if (/[\u0980-\u09FF]/.test(text)) return "Bangla";
    const words = text.toLowerCase().split(/[^a-z]+/).filter(Boolean);
    const banglishMarkers = [
      "er", "theke", "hobe", "koro", "kori", "ache", "nei", "taka",
      "kalke", "paben", "click", "din", "jan", "na", "hobe",
    ];
    return words.some((w) => banglishMarkers.includes(w)) ? "Banglish" : "English";
  }, [claim]);

  const counterPct = Math.min(100, (claim.length / MAX_LENGTH) * 100);
  const counterFillClass =
    claim.length > MAX_LENGTH * 0.95
      ? styles.counterFillOver
      : claim.length > MAX_LENGTH * 0.8
        ? styles.counterFillNear
        : "";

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
            <div className={styles.chipRow} aria-label="Sample claims">
              <span className={styles.chipLabel}>Try a sample:</span>
              {NEWS_SAMPLES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  className={styles.sampleChip}
                  onClick={() => loadSample(sample)}
                >
                  {sample.label}
                </button>
              ))}
            </div>
            <textarea
              id="news-claim"
              className={styles.textarea}
              value={claim}
              onChange={(e) => setClaim(e.target.value)}
              required
              aria-describedby="news-claim-counter"
              placeholder="Paste a headline or claim here…"
            />
            <div className={toolStyles.toolRow}>
              <VoiceButton
                onText={(t) => setClaim((prev) => (prev ? `${prev} ${t}` : t))}
                label="Speak the claim"
              />
              <ImageTextCapture
                onText={(t) => setClaim((prev) => (prev ? `${prev}\n${t}` : t))}
                label="Read from image / PDF"
              />
            </div>
            <div className={styles.counterRow}>
              <div className={styles.counterTrack} aria-hidden="true">
                <div
                  className={`${styles.counterFill} ${counterFillClass}`}
                  style={{ width: `${counterPct}%` }}
                />
              </div>
              {detectedLang && (
                <span className={styles.langBadge}>Detected: {detectedLang}</span>
              )}
              <p
                id="news-claim-counter"
                className={`${styles.counter} ${tooShort ? styles.counterWarn : ""}`}
              >
                {claim.length} / {MAX_LENGTH} characters
                {tooShort ? ` — enter at least ${MIN_LENGTH}` : ""}
              </p>
            </div>
            {fieldErrors.claim && (
              <p className={styles.fieldError} role="alert">
                {fieldErrors.claim}
              </p>
            )}
          </div>

          <div className={styles.twoCol}>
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

          <div className={styles.legendRow} aria-label="Possible verification results">
            {(
              [
                ["Supported", "#027a48"],
                ["Contradicted", "#b42318"],
                ["Mixed", "#b54708"],
                ["Unverified", "#806455"],
                ["Conflicting sources", "#175cd3"],
              ] as const
            ).map(([label, color]) => (
              <span key={label} className={styles.legendItem}>
                <span
                  className={styles.legendDot}
                  style={{ background: color }}
                  aria-hidden="true"
                />
                {label}
              </span>
            ))}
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
