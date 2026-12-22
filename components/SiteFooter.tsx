import Link from "next/link";

const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#smart-scanner", label: "Smart Scanner" },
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

export function SiteFooter() {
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
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-mark.png" alt="" width="38" height="38" />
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
