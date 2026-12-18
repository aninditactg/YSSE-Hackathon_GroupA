import { NewsVerificationForm } from "../../../components/news/NewsVerificationForm";

/** M2 — Fake News Detection & Claim Verification (owner: Rabbi). */
export default function NewsPage() {
  return (
    <main className="container">
      <h1>News check</h1>
      <p className="lede">
        Paste one headline or claim and see whether a reviewed source addressed
        the exact same statement. Similar wording alone cannot establish truth —
        a verdict requires an exact match with a compatible date, place and
        subject. Unknown claims stay Unverified, never “fake”.
      </p>
      <NewsVerificationForm />
    </main>
  );
}
