"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/donation", label: "Donation" },
  { href: "/news", label: "News" },
  { href: "/social", label: "Social" },
  { href: "/risk-zone", label: "Risk Zone" },
  { href: "/learn", label: "Learn" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  const pathname = usePathname();

  const menuButton = useRef<HTMLButtonElement>(null);

  // Close mobile menu after navigation
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header
      className="detectify-header"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          menuButton.current?.focus();
        }
      }}
    >
      <div className="nav-container">

        {/* Brand and logo */}

        <Link
          href="/"
          className="detectify-brand"
          onClick={() => setOpen(false)}
        >
          <span className="logo-box">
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

          <span className="brand-content">
            <span className="brand-name">
              Detect<span className="brand-accent">ify</span>
            </span>

            <span className="brand-description">
              Fraud &amp; anomaly decision aid
            </span>
          </span>
        </Link>

        {/* Mobile menu button */}

        <button
          ref={menuButton}
          type="button"
          className="mobile-toggle"
          aria-expanded={open}
          aria-controls="main-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {open ? (
              <>
                <path d="M6 6L18 18" />
                <path d="M18 6L6 18" />
              </>
            ) : (
              <>
                <path d="M3 6H21" />
                <path d="M3 12H21" />
                <path d="M3 18H21" />
              </>
            )}
          </svg>
        </button>

        {/* Navigation links */}

        <nav
          id="main-nav"
          className={`navigation ${open ? "menu-open" : ""}`}
          aria-label="Main navigation"
        >
          {LINKS.map((link) => {
            const active = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-item ${
                  active ? "active-link" : ""
                }`}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            );
          })}

          {/* Scan history shortcut */}

          <Link
            href="/#scan-history"
            className="history-link"
            onClick={() => setOpen(false)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 12a9 9 0 1 1 3 6.7" />
              <path d="M3 4v8h8" />
              <path d="M12 7v5l4 2" />
            </svg>

            Scan History
          </Link>
        </nav>
      </div>

      {/* Navbar styling */}

      <style jsx>{`
        .detectify-header {
          --nav-accent: #83ddff;
          --nav-text: #dceaf8;
          --nav-border: rgba(255, 255, 255, 0.12);

          position: sticky;
          top: 0;
          z-index: 1000;
          width: 100%;
          background: linear-gradient(
            110deg,
            #071b32,
            #10364e
          );
          border-bottom: 1px solid var(--nav-border);
          box-shadow: 0 4px 24px rgba(7, 27, 50, 0.12);
        }

        .nav-container {
          width: min(1180px, 92%);
          margin: 0 auto;
          min-height: 82px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
        }

        .nav-container :global(.detectify-brand) {
          display: flex;
          align-items: center;
          gap: 13px;
          text-decoration: none;
          color: white;
          flex-shrink: 0;
        }

        .logo-box {
          display: grid;
          place-items: center;
          width: 46px;
          height: 46px;
          border-radius: 14px;
          background: linear-gradient(
            145deg,
            #a4e7ff,
            #58c7ef
          );
          color: #071b32;
          box-shadow: 0 4px 20px rgba(83, 197, 255, 0.2);
        }

        .brand-content {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .brand-name {
          font-size: 26px;
          font-weight: 800;
          line-height: 1.1;
          letter-spacing: -1px;
          color: #ffffff;
        }

        .brand-accent {
          color: var(--nav-accent);
        }

        .brand-description {
          font-size: 11px;
          line-height: 1.4;
          color: #b7cde0;
        }

        .navigation {
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .navigation :global(.nav-item) {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 44px;
          padding: 10px 14px;
          color: var(--nav-text);
          font-size: 15px;
          font-weight: 500;
          white-space: nowrap;
          text-decoration: none;
          border-radius: 10px;
          transition:
            color 0.25s ease,
            background 0.25s ease;
        }

        .navigation :global(.nav-item:hover) {
          color: var(--nav-accent);
          background: rgba(131, 221, 255, 0.09);
        }

        .navigation :global(.active-link) {
          color: var(--nav-accent);
          background: rgba(131, 221, 255, 0.12);
          font-weight: 700;
        }

        .navigation :global(.active-link)::after {
          content: "";
          position: absolute;
          bottom: 3px;
          left: 25%;
          width: 50%;
          height: 2px;
          border-radius: 10px;
          background: var(--nav-accent);
        }

        .navigation :global(.history-link) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-left: 12px;
          min-height: 44px;
          padding: 11px 18px;
          color: var(--nav-accent);
          background: rgba(131, 221, 255, 0.08);
          border: 1px solid rgba(131, 221, 255, 0.35);
          border-radius: 11px;
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
          white-space: nowrap;
          transition:
            background 0.25s ease,
            color 0.25s ease;
        }

        .navigation :global(.history-link:hover) {
          background: var(--nav-accent);
          color: #071b32;
        }

        .mobile-toggle {
          display: none;
          align-items: center;
          justify-content: center;
          width: 46px;
          height: 46px;
          padding: 0;
          color: #ffffff;
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid var(--nav-border);
          border-radius: 12px;
          cursor: pointer;
        }

        .mobile-toggle:hover {
          background: rgba(131, 221, 255, 0.15);
        }

        .nav-container :global(a:focus-visible),
        .mobile-toggle:focus-visible {
          outline: 3px solid var(--nav-accent);
          outline-offset: 4px;
        }

        /* Tablet and mobile */

        @media (max-width: 1050px) {
          .nav-container {
            min-height: 74px;
            flex-wrap: wrap;
            gap: 0;
          }

          .mobile-toggle {
            display: flex;
          }

          .navigation {
            display: none;
            width: 100%;
            flex-direction: column;
            align-items: stretch;
            gap: 6px;
            padding: 16px 0 22px;
            max-height: calc(100dvh - 74px);
            overflow-y: auto;
            border-top: 1px solid var(--nav-border);
          }

          .navigation.menu-open {
            display: flex;
          }

          .navigation :global(.nav-item) {
            justify-content: flex-start;
            padding: 14px 16px;
            font-size: 16px;
          }

          .navigation :global(.active-link)::after {
            left: 0;
            top: 20%;
            width: 3px;
            height: 60%;
          }

          .navigation :global(.history-link) {
            margin: 8px 0 0;
            padding: 14px 18px;
          }
        }

        @media (max-width: 480px) {
          .nav-container {
            min-height: 68px;
          }

          .logo-box {
            width: 40px;
            height: 40px;
            border-radius: 12px;
          }

          .brand-name {
            font-size: 23px;
          }

          .brand-description {
            font-size: 10px;
          }

          .mobile-toggle {
            width: 44px;
            height: 44px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .navigation :global(.nav-item),
          .navigation :global(.history-link) {
            transition: none;
          }
        }
      `}</style>
    </header>
  );
}
