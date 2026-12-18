import type { RelatedEntry } from "../../lib/contracts/schemas";
import styles from "./news.module.css";

/** Side-by-side comparison of the submitted claim with each reviewed
 *  reference, highlighting date/location/number/context differences (§9). */
export function SourceComparison({
  submittedClaim,
  entries,
}: {
  submittedClaim: string;
  entries: RelatedEntry[];
}) {
  if (entries.length === 0) return null;
  return (
    <section aria-label="Source comparison">
      <h3>Source comparison</h3>
      {entries.map((entry, i) => (
        <div key={i} style={{ marginBottom: 14 }}>
          <div className={styles.compareGrid}>
            <div className={styles.compareCol}>
              <strong>Your claim</strong>
              <p style={{ marginBottom: 0 }}>“{submittedClaim}”</p>
            </div>
            <div className={styles.compareCol}>
              <strong>Reviewed record — {entry.publisher}</strong>
              <p style={{ marginBottom: 0 }}>“{entry.reviewedWording}”</p>
            </div>
          </div>
          {entry.differences && entry.differences.length > 0 ? (
            <ul className={styles.diffList}>
              {entry.differences.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          ) : (
            <p className={styles.meta}>No date, location or number differences detected.</p>
          )}
        </div>
      ))}
    </section>
  );
}
