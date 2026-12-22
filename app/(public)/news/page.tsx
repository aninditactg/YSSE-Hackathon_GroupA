import { NewsVerificationForm } from "../../../components/news/NewsVerificationForm";
import styles from "../../../components/news/news.module.css";

/** M2 — Fake News Detection & Claim Verification (owner: Md Rabbi Miah). */
export default function NewsPage() {
  return (
    <main className="container">
      <div className={styles.banner}>
        <div className={styles.bannerInner}>
          <div className={styles.bannerLeft}>
            <span className={styles.bannerBadge}>
              <span className={styles.bannerBadgeDot} aria-hidden="true" />
              CLAIM VERIFICATION
            </span>
            <h1 className={styles.bannerTitle}>News check</h1>
            <p className={styles.bannerText}>
              Paste one headline or claim and see whether a reviewed source
              addressed the exact same statement. Similar wording alone cannot
              establish truth — unknown claims stay Unverified, never “fake”.
            </p>
            <ul className={styles.bannerPoints} aria-label="How news checks work">
              <li>Exact match with date, place &amp; subject</li>
              <li>English · বাংলা · Banglish</li>
              <li>Reviewed sources only</li>
            </ul>
          </div>

          <div className={styles.bannerVisual} aria-hidden="true">
            <div className={styles.factCard}>
              <div className={styles.factCardTop}>
                <span className={styles.factStamp}>FACT CHECK</span>
                <span className={styles.factStatus}>Reviewed</span>
              </div>
              <p className={styles.factHeadline}>
                “Campus North is closed on 8 July.”
              </p>
              <div className={styles.factRows}>
                <span className={styles.factRow}>
                  <i className={styles.factDot} style={{ background: "#2e90fa" }} />
                  University notice, 8 July
                </span>
                <span className={styles.factRow}>
                  <i className={styles.factDot} style={{ background: "#bba86e" }} />
                  Same date and location
                </span>
                <span className={styles.factRow}>
                  <i className={styles.factDot} style={{ background: "#e58b8b" }} />
                  Wording compared exactly
                </span>
              </div>
              <div className={styles.factVerdict}>
                Supported
                <span className={styles.factVerdictScore}>0 points</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <NewsVerificationForm />
    </main>
  );
}
