"use client";

import { useEffect, useState } from "react";
import styles from "./news.module.css";

/**
 * Real live-news coverage for a claim (separate from the reviewed verdict).
 * Calls GET /api/news/live, which searches a public news feed server-side.
 * Items are clearly labelled as not reviewed and never change the score.
 */

interface LiveItem {
  title: string;
  link: string;
  source: string;
  publishedAt?: string;
}

type LiveState =
  | { status: "loading" }
  | { status: "ok"; items: LiveItem[]; note: string; query: string }
  | { status: "unavailable"; note: string }
  | { status: "error"; message: string };

function formatDate(value?: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function LiveCoverage({ claim }: { claim: string }) {
  const [state, setState] = useState<LiveState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });
    fetch(`/api/news/live?claim=${encodeURIComponent(claim)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) {
          setState({
            status: "error",
            message: body?.error?.message ?? "Live search failed. Try again.",
          });
          return;
        }
        if (body.status === "ok") {
          setState({ status: "ok", items: body.items ?? [], note: body.note ?? "", query: body.query ?? "" });
        } else {
          setState({ status: "unavailable", note: body.note ?? "Live search unavailable." });
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setState({ status: "error", message: "Live search failed. Check your connection and try again." });
      });
    return () => controller.abort();
  }, [claim, attempt]);

  const retry = () => setAttempt((n) => n + 1);

  return (
    <section className={styles.liveSection} aria-label="Live news coverage" aria-live="polite">
      <div className={styles.liveHead}>
        <h3 style={{ margin: 0 }}>Live news coverage</h3>
        <span className={styles.liveBadge}>Real search · not reviewed</span>
      </div>

      {state.status === "loading" && (
        <div className={styles.liveLoading} role="status">
          <span className={styles.liveSpinner} aria-hidden="true" />
          Searching live news for this claim…
        </div>
      )}

      {state.status === "ok" && (
        <>
          {state.items.length === 0 ? (
            <p className={styles.meta}>No live news coverage found for this claim.</p>
          ) : (
            <ul className={styles.liveList}>
              {state.items.map((item) => (
                <li key={item.link} className={styles.liveItem}>
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noreferrer noopener nofollow"
                    className={styles.liveLink}
                  >
                    {item.title}
                  </a>
                  <span className={styles.liveMeta}>
                    {item.source || "News source"}
                    {formatDate(item.publishedAt) ? ` · ${formatDate(item.publishedAt)}` : ""}
                    {" · "}
                    <span className={styles.liveUnreviewed}>not reviewed by Detectify</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {state.note && <p className={styles.meta}>{state.note}</p>}
        </>
      )}

      {state.status === "unavailable" && (
        <>
          <p className={styles.meta}>{state.note}</p>
          <button type="button" className={styles.liveRetry} onClick={retry}>
            Try live search again
          </button>
        </>
      )}

      {state.status === "error" && (
        <>
          <p className={styles.fieldError} role="alert">
            {state.message}
          </p>
          <button type="button" className={styles.liveRetry} onClick={retry}>
            Try again
          </button>
        </>
      )}
    </section>
  );
}
