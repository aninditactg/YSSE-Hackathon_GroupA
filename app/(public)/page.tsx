import Link from "next/link";
import styles from "../../components/HomeDashboard.module.css";
import ScannerTabs from "../../components/ScannerTabs";
import DonationCheckForm from "../../components/DonationCheckForm";
import SocialCheckForm from "../../components/SocialCheckForm";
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

export default function HomePage() {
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
                  { label: "No sign-up needed", hint: "Every check works as a guest." },
                  {
                    label: "Evidence with every result",
                    hint: "Signals, coverage and skipped checks are always listed.",
                  },
                  {
                    label: "Reviewed records",
                    hint: "Matched against a dated, curated reference library.",
                  },
                ].map((item) => (
                  <li key={item.label} className={styles.heroTrustItem} title={item.hint}>
                    <span className={styles.heroTrustIcon} aria-hidden="true">
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    </span>
                    {item.label}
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
                  Explore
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
                View summary
              </span>
            </a>
          </div>
        </section>

        {/* Sample result */}

        <section className={styles.exampleSection} aria-label="Example of a risk assessment">
          <div className={styles.exampleCard}>
            <div className={styles.exampleHead}>
              <div>
                <p className={styles.exampleEyebrow}>Sample result</p>
                <h2 className={styles.exampleTitle}>Example of a risk assessment</h2>
              </div>
              <span className={styles.exampleChip}>Fictional data</span>
            </div>

            <p className={styles.exampleLead}>
              A donation campaign reuses a previously reviewed story and shares
              a payment number with unrelated beneficiaries.
            </p>

            <div className={styles.exampleBody}>
              <div
                className={styles.exampleGauge}
                role="img"
                aria-label="Risk score 50 out of 100, Elevated band"
              >
                <div className={styles.exampleGaugeRing} data-score="50">
                  <span className={styles.exampleGaugeValue}>50</span>
                  <span className={styles.exampleGaugeUnit}>/ 100</span>
                </div>
                <span className={styles.exampleBandPill}>Elevated</span>
              </div>

              <div className={styles.exampleSignals}>
                <div className={styles.exampleSignalRow}>
                  <span className={styles.exampleSignalCode}>D1</span>
                  <span className={styles.exampleSignalText}>
                    Payment number shared by unrelated beneficiaries
                  </span>
                  <span className={styles.exampleSignalPoints}>+30</span>
                  <span className={styles.exampleSignalTrack} aria-hidden="true">
                    <span className={styles.exampleSignalFillD1} />
                  </span>
                </div>

                <div className={styles.exampleSignalRow}>
                  <span className={styles.exampleSignalCode}>D2</span>
                  <span className={styles.exampleSignalText}>
                    Story reused under a different name
                  </span>
                  <span className={styles.exampleSignalPoints}>+20</span>
                  <span className={styles.exampleSignalTrack} aria-hidden="true">
                    <span className={styles.exampleSignalFillD2} />
                  </span>
                </div>

                <div className={styles.exampleTotalRow}>
                  <span>Total risk score</span>
                  <strong>50</strong>
                </div>
              </div>
            </div>

            <p className={styles.exampleNote}>
              This score highlights warning signals only. Independent
              verification is recommended before acting.
            </p>

            <Link href="/donation" className={styles.exampleCta}>
              Try the donation example
            </Link>
          </div>
        </section>

        {/* How it works — kept last on the page */}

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

      </div>
    </main>
  );
}
