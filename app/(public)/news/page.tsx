import { NewsVerificationForm } from "../../../components/news/NewsVerificationForm";
import styles from "../../../components/news/news.module.css";

/** M2 — Fake News Detection & Claim Verification (owner: Md Rabbi Miah). */
export default function NewsPage() {
  return (
    <main className="container">
      <div className={styles.banner}>
        <span className={styles.bannerBadge}>CLAIM VERIFICATION</span>
        <h1 className={styles.bannerTitle}>News check</h1>
        <p className={styles.bannerText}>
          Paste one headline or claim and see whether a reviewed source addressed
          the exact same statement. Similar wording alone cannot establish truth —
          a verdict requires an exact match with a compatible date, place and
          subject. Unknown claims stay Unverified, never “fake”.
        </p>
      </div>
      <NewsVerificationForm />
    </main>
  );
}
