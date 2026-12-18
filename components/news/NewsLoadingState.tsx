import styles from "./news.module.css";

/** Loading state while verification runs (module spec §3 states). */
export function NewsLoadingState() {
  return (
    <div className={styles.loadingBox} role="status" aria-live="polite" aria-busy="true">
      <span className={styles.spinner} aria-hidden="true" />
      <div style={{ flex: 1 }}>
        <p style={{ margin: "0 0 4px" }}>Checking reviewed references…</p>
        <div className={styles.skeleton} style={{ width: "72%" }} />
        <div className={styles.skeleton} style={{ width: "48%" }} />
      </div>
    </div>
  );
}
