import Link from "next/link";

interface SiteFooterProps {
  referenceDate: string | null;
}

const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#smart-scanner", label: "Smart Scanner" },
  { href: "/#scan-history", label: "Scan History" },
  { href: "/#how-it-works", label: "How It Works" },
];

const DETECTION_TOOLS = [
  { href: "/donation", label: "Donation Check" },
  { href: "/news", label: "News Verification" },
  { href: "/social", label: "Social Media Trust" },
  { href: "/risk-zone", label: "Risk Zone" },
];

const RESOURCES = [
  { href: "/learn", label: "Conscious Panel" },
  { href: "/history", label: "Saved History" },
  { href: "/reports", label: "Reports" },
  { href: "/admin", label: "Admin Portal" },
];

export function SiteFooter({
  referenceDate,
}: SiteFooterProps) {
  const currentYear = new Date().getUTCFullYear();

  return (
    <footer className="detectify-footer">
      <div className="footer-container">

        {/* Footer main section */}

        <div className="footer-grid">

          {/* Brand information */}

          <div className="footer-brand-section">

            <Link
              href="/"
              className="footer-brand"
              aria-label="Detectify home"
            >
              <span className="footer-logo">

                <svg
                  width="30"
                  height="30"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>

              </span>

              <span className="footer-brand-name">
                Detect<span>ify</span>
              </span>
            </Link>

            <p className="footer-description">
              Helping people in Bangladesh identify
              potential fraud, understand warning
              signals and make informed digital
              decisions.
            </p>

            <div className="footer-version">
              Version 1.0
            </div>

          </div>

          {/* Quick navigation */}

          <nav
            className="footer-column"
            aria-label="Footer quick links"
          >
            <h2>Quick Links</h2>

            <ul>
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Detection tools */}

          <nav
            className="footer-column"
            aria-label="Detection tools"
          >
            <h2>Detection Tools</h2>

            <ul>
              {DETECTION_TOOLS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Resources */}

          <nav
            className="footer-column"
            aria-label="Additional resources"
          >
            <h2>Resources</h2>

            <ul>
              {RESOURCES.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

        </div>

        {/* Reference data information */}

        <div className="footer-information">

          <div className="footer-reference">

            <span className="footer-reference-icon">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <ellipse
                  cx="12"
                  cy="5"
                  rx="9"
                  ry="3"
                />

                <path d="M3 5v14c0 4 18 4 18 0V5" />

                <path d="M3 12c0 4 18 4 18 0" />
              </svg>
            </span>

            <span>
              Latest Reference Date{" "}
              <strong>
                {referenceDate ?? "Unavailable"}
              </strong>
            </span>

          </div>

          <div className="footer-rule">
            Rule Set v1
          </div>

        </div>

        {/* Safety disclaimer */}

        <div className="footer-disclaimer">

          <strong>Important Notice</strong>

          <p>
            Detectify provides risk indicators based
            on available evidence. Results do not
            establish fraud or guarantee safety.
            Always verify important information
            through independent and trusted sources.
          </p>

        </div>

        {/* Copyright */}

        <div className="footer-bottom">

          <p>
            © {currentYear} Detectify. All rights
            reserved.
          </p>

          <p>
            Developed by{" "}
            <strong>Team A</strong>
            {" "}for YSSE Hackathon.
          </p>

        </div>

      </div>
    </footer>
  );
}
