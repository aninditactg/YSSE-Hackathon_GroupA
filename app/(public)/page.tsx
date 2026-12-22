import Link from "next/link";
import { getDashboardSummary } from "../../lib/server/dashboard";
import { SessionSummary } from "../../components/SessionDashboard";
import styles from "../../components/HomeDashboard.module.css";
import ScannerTabs from "../../components/ScannerTabs";
import DonationCheckForm from "../../components/DonationCheckForm";
import SocialCheckForm from "../../components/SocialCheckForm";
import DashboardRetry from "../../components/DashboardRetry";
import { ScanAnimation } from "../../components/ScanAnimation";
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

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const dashboardData = await getDashboardSummary()
  .catch(() => null);

const databaseError = dashboardData === null;

const FIXTURE_COUNTS = dashboardData ?? {
  campaigns: "N/A",
  newsReferences: "N/A",
  socialDirectory: "N/A",
  linkWarnings: "N/A",
  knownApps: "N/A",
  referenceDate: "Unavailable",
  dataSource: "unavailable",
};
  const statistics = [
    {
      label: "Reviewed campaigns",
      value: FIXTURE_COUNTS.campaigns,
    },
    {
      label: "News references",
      value: FIXTURE_COUNTS.newsReferences,
    },
    {
      label: "Social profiles",
      value: FIXTURE_COUNTS.socialDirectory,
    },
    {
      label: "Known applications",
      value: FIXTURE_COUNTS.knownApps,
    },
  ];

  const steps = [
    {
      number: "01",
      title: "Choose a check",
      description:
        "Select a donation appeal, news claim, social profile, link or application.",
    },
    {
      number: "02",
      title: "Inspect the evidence",
      description:
        "Detectify compares your information with reviewed records and identifies warning signals.",
    },
    {
      number: "03",
      title: "Make an informed decision",
      description:
        "Review the findings and verify important details independently before taking action.",
    },
  ];

  return (
    <main className={styles.dashboard}>
      {/* Hero section */}

      <section className={styles.hero}>
        <div className={styles.container}>
          <div className={styles.heroContent}>

            {/* Left content */}

            <div className={styles.heroLeft}>
              <h1 className={styles.heroTitle}>
                Check before
                <span className={styles.highlight}>
                  you act.
                </span>
              </h1>

              <p className={styles.heroDescription}>
                Verify a donation appeal, news claim, social
                message, link or app against reviewed records —
                see the evidence, what is still unknown, and
                one safe next step. No sign-up needed.
              </p>

              <div className={styles.heroActions}>
                <Link
                  href="#smart-scanner"
                  className={styles.primaryButton}
                >
                  Start a check
                </Link>

                <a
                  href="#how-it-works"
                  className={styles.secondaryButton}
                >
                  How it works
                </a>
              </div>

              <ul className={styles.heroTrusts} aria-label="Why check with Detectify">
                {[
                  "No sign-up needed",
                  "Evidence shown with every result",
                  "Compared with reviewed records",
                ].map((item) => (
                  <li key={item} className={styles.heroTrustItem}>
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Animated scanning preview */}

            <div className={styles.heroRight}>
              <ScanAnimation />
            </div>
          </div>
        </div>
      </section>

      <div className={styles.container}>

        {/* Dashboard statistics */}
{databaseError && <DashboardRetry />}
        <section
          className={styles.statsSection}
          aria-label="Demo reference statistics"
        >
          <div className={styles.statsGrid}>
            {statistics.map((item) => (
              <article
                key={item.label}
                className={styles.statCard}
              >
                <span className={styles.statValue}>
                  {item.value}
                </span>

                <span className={styles.statLabel}>
                  {item.label}
                </span>
              </article>
            ))}
          </div>
        </section>
{/* Interactive Smart Scanner */}

<ScannerTabs
  donationForm={<DonationCheckForm />}
  socialForm={<SocialCheckForm />}
/>
        {/* Detection services */}

        <section
          className={styles.featuresSection}
          id="scanner"
        >
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              What would you like to check?
            </h2>

            <p className={styles.sectionDescription}>
              Choose a tool to explore potential warning
              signals and supporting evidence.
            </p>
          </div>

          <div className={styles.featureGrid}>
            {CHECKS.map((item, index) => (
              <Link
                key={item.href}
                href={item.href}
                className={styles.featureCard}
              >
                <div
                  className={styles.featureIcon}
                  aria-hidden="true"
                >
                  {String(index + 1).padStart(2, "0")}
                </div>

                <h3 className={styles.featureTitle}>
                  {item.title}
                </h3>

                <p className={styles.featureDescription}>
                  {item.text}
                </p>

                <span className={styles.featureLink}>
                  Explore →
                </span>
              </Link>
            ))}

            <a
              href="#scan-history"
              className={styles.featureCard}
            >
              <div
                className={styles.featureIcon}
                aria-hidden="true"
              >
                06
              </div>

              <h3 className={styles.featureTitle}>
                Session Overview
              </h3>

              <p className={styles.featureDescription}>
                View your completed checks and risk
                distribution during your current visit.
              </p>

              <span className={styles.featureLink}>
                View summary →
              </span>
            </a>
          </div>
        </section>

        {/* Guest dashboard */}

        <section
          className={styles.historySection}
          id="scan-history"
          aria-label="Guest session summary"
        >
          <div className={styles.historyCard}>
            <SessionSummary />
          </div>
        </section>

        {/* How it works */}

        <section
          className={styles.howItWorks}
          id="how-it-works"
        >
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              How it works
            </h2>

            <p className={styles.sectionDescription}>
              Three simple steps to make more informed
              digital decisions.
            </p>
          </div>

          <div className={styles.stepsGrid}>
            {steps.map((step) => (
              <article
                key={step.number}
                className={styles.stepCard}
              >
                <div className={styles.stepNumber}>
                  {step.number}
                </div>

                <h3>{step.title}</h3>

                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Sample result */}

        <section className={styles.historySection}>
          <div className={styles.historyCard}>
            <h2 className={styles.sectionTitle}>
              Example of a risk assessment
            </h2>

            <p className={styles.sectionDescription}>
              A fictional donation campaign reuses a
              previously reviewed story and shares a payment
              number with unrelated beneficiaries.
            </p>

            <p>
              <strong>
                D1 (30) + D2 (20) = 50 — Elevated
              </strong>
            </p>

            <p className={styles.sectionDescription}>
              This score highlights warning signals.
              Independent verification is recommended.
            </p>

            <p>
              <Link
                href="/donation"
                className={styles.featureLink}
              >
                Try the donation example →
              </Link>
            </p>
          </div>
        </section>

        {/* Reference data */}

        <section className={styles.historySection}>
          <div className={styles.historyCard}>
            <h2 className={styles.sectionTitle}>
              Reference data overview
            </h2>

            <p className={styles.sectionDescription}>
              This demonstration uses a curated fictional
              dataset for educational purposes.
            </p>

            <div style={{ overflowX: "auto" }}>
              <table className="scope-table">
                <thead>
                  <tr>
                    <th scope="col">Collection</th>
                    <th scope="col">Records</th>
                  </tr>
                </thead>

                <tbody>
                  <tr>
                    <td>Reviewed campaigns</td>
                    <td>{FIXTURE_COUNTS.campaigns}</td>
                  </tr>

                  <tr>
                    <td>News references</td>
                    <td>{FIXTURE_COUNTS.newsReferences}</td>
                  </tr>

                  <tr>
                    <td>Social directory entries</td>
                    <td>{FIXTURE_COUNTS.socialDirectory}</td>
                  </tr>

                  <tr>
                    <td>Link warning hosts</td>
                    <td>{FIXTURE_COUNTS.linkWarnings}</td>
                  </tr>

                  <tr>
                    <td>Known applications</td>
                    <td>{FIXTURE_COUNTS.knownApps}</td>
                  </tr>

                  <tr>
                    <td>Reference date</td>
                    <td>{FIXTURE_COUNTS.referenceDate}</td>
                  </tr>
                  <tr>
  <td>Data Source</td>
  <td>
    {databaseError
  ? "Unavailable"
  : FIXTURE_COUNTS.dataSource === "mongodb"
    ? "MongoDB Atlas"
    : "Demo Fixtures"}
  </td>
</tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

      </div>
    </main>
  );
}
