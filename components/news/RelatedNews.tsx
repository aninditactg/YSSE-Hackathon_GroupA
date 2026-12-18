import type { RelatedEntry } from "../../lib/contracts/schemas";
import styles from "./news.module.css";

/** Up to three related reviewed records (module spec §9). Only reviewed
 *  evidence URLs are rendered as links; submitted URLs are never shown. */
export function RelatedNews({ entries }: { entries: RelatedEntry[] }) {
  if (entries.length === 0) {
    return (
      <section aria-label="Related news">
        <h3>Related reviewed news</h3>
        <p className={styles.meta}>
          No related reviewed records were found for this claim.
        </p>
      </section>
    );
  }
  return (
    <section aria-label="Related news">
      <h3>Related reviewed news</h3>
      {entries.map((entry, i) => (
        <article key={i} className={styles.relatedCard}>
          <p style={{ margin: "0 0 6px" }}>
            <strong>{entry.publisher}</strong>
            {entry.publicationDate ? ` · ${entry.publicationDate}` : ""}{" "}
            {entry.finding && <span className={styles.findingChip}>{entry.finding}</span>}
          </p>
          <p style={{ margin: "0 0 6px" }}>
            <em>“{entry.reviewedWording}”</em>
          </p>
          {entry.explanation && (
            <p style={{ margin: "0 0 6px" }}>{entry.explanation}</p>
          )}
          {entry.note && <p className={styles.meta}>{entry.note}</p>}
          {entry.evidenceUrl && (
            <p style={{ margin: 0 }}>
              <a href={entry.evidenceUrl} target="_blank" rel="noreferrer noopener">
                Open reviewed source
              </a>
            </p>
          )}
        </article>
      ))}
    </section>
  );
}
