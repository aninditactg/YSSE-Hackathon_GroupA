import Link from "next/link";
import { FIXTURE_COUNTS } from "../../lib/data/fixtures";
import { SessionSummary } from "../../components/SessionDashboard";

const CHECKS = [
  {
    href: "/donation",
    title: "Donation check",
    text: "Compare an appeal story and payment number with previously reviewed campaigns before you send money.",
  },
  {
    href: "/news",
    title: "News check",
    text: "Paste one headline or claim and see whether a reviewed source addressed the exact same statement.",
  },
  {
    href: "/social",
    title: "Social media trust",
    text: "Inspect a profile handle and one specific message — never followers, photos or badges.",
  },
  {
    href: "/risk-zone",
    title: "Risk Zone: links & apps",
    text: "Inspect a link's real host name, or compare an app's publisher with the official listing. Nothing is opened or installed.",
  },
  {
    href: "/learn",
    title: "Conscious Panel",
    text: "Short lessons for every check, plus five practice scenarios with explanations.",
  },
];

export default function HomePage() {
  return (
    <main className="container">
      <h1>Check before you act</h1>
      <p className="lede">
        Detectify helps you inspect the evidence behind a donation appeal, a news
        claim, a social post, a link or an app — before sending money or
        forwarding it. Every result shows what triggered concern, what remains
        unknown, and one useful next step. You make the final decision.
      </p>

      <div className="check-grid">
        {CHECKS.map((c) => (
          <Link key={c.href} href={c.href} className="check-card">
            <strong>{c.title}</strong>
            <p>{c.text}</p>
            <span className="meta">Open check →</span>
          </Link>
        ))}
      </div>

      <SessionSummary />

      <section className="card" aria-label="Sample result">
        <h2 style={{ marginTop: 0 }}>Sample result (fictional)</h2>
        <p>
          An appeal reuses a previously reviewed story under a different name, and
          its payment number appears under two unrelated beneficiaries:{" "}
          <strong>D1 (30) + D2 (20) = 50 — Elevated.</strong> No other person’s
          name or full payment number is shown. Try it yourself on the{" "}
          <Link href="/donation">donation page</Link> with “Use sample data”.
        </p>
      </section>

      <section aria-label="Reference data scope">
        <h2>Scope of the reference data</h2>
        <p className="meta">
          Small curated fictional dataset for the demo. Size and date are visible
          to judges, as required by the specification.
        </p>
        <table className="scope-table">
          <thead>
            <tr>
              <th>Collection</th>
              <th>Records</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Reviewed campaigns (donation)</td><td>{FIXTURE_COUNTS.campaigns}</td></tr>
            <tr><td>Reviewed news references</td><td>{FIXTURE_COUNTS.newsReferences}</td></tr>
            <tr><td>Social directory entries</td><td>{FIXTURE_COUNTS.socialDirectory}</td></tr>
            <tr><td>Link warning hosts</td><td>{FIXTURE_COUNTS.linkWarnings}</td></tr>
            <tr><td>Known app listings</td><td>{FIXTURE_COUNTS.knownApps}</td></tr>
            <tr><td>Reference date</td><td>{FIXTURE_COUNTS.referenceDate}</td></tr>
          </tbody>
        </table>
      </section>
    </main>
  );
}
