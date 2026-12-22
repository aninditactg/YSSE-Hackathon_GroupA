import { NewsVerificationForm } from "../../../components/news/NewsVerificationForm";
import { NewsFactCard } from "../../../components/news/NewsFactCard";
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
            <NewsFactCard />
          </div>
        </div>
      </div>
      <NewsVerificationForm />
    </main>
  );
}
