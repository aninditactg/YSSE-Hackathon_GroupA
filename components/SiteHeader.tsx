"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", en: "Home", bn: "হোম" },
  { href: "/donation", en: "Donation", bn: "ডোনেশন" },
  { href: "/news", en: "News", bn: "সংবাদ" },
  { href: "/social", en: "Social", bn: "সোশ্যাল" },
  { href: "/risk-zone", en: "Risk Zone", bn: "রিস্ক জোন" },
  { href: "/learn", en: "Learn", bn: "শিখুন" },
];

type Lang = "en" | "bn";
type Theme = "dark" | "light";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const [theme, setTheme] = useState<Theme>("dark");

  const pathname = usePathname();

  const menuButton = useRef<HTMLButtonElement>(null);

  // Restore saved language/theme preferences.
  useEffect(() => {
    const savedLang = window.localStorage.getItem("detectify-lang");
    if (savedLang === "bn" || savedLang === "en") {
      setLang(savedLang);
      document.documentElement.lang = savedLang === "bn" ? "bn" : "en";
    }
    const savedTheme = window.localStorage.getItem("detectify-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
  }, []);

  // Close mobile menu after navigation
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const toggleLang = () => {
    const next: Lang = lang === "en" ? "bn" : "en";
    setLang(next);
    document.documentElement.lang = next;
    window.localStorage.setItem("detectify-lang", next);
  };

  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem("detectify-theme", next);
  };

  const themeButton = (
    <button
      type="button"
      className="icon-toggle"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to night mode"}
      title={theme === "dark" ? "Light mode" : "Night mode"}
    >
      {theme === "dark" ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      )}
    </button>
  );

  const langButton = (
    <button
      type="button"
      className="icon-toggle lang-toggle"
      onClick={toggleLang}
      aria-label={lang === "en" ? "Switch to Bangla" : "Switch to English"}
      title={lang === "en" ? "বাংলা" : "English"}
    >
      {lang === "en" ? "বাংলা" : "EN"}
    </button>
  );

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
              {lang === "bn" ? "প্রতারণা শনাক্তকরণ সহায়ক" : "Fraud & anomaly decision aid"}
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
                {lang === "bn" ? link.bn : link.en}
              </Link>
            );
          })}

          {/* Scan Now — mobile menu item (desktop button is on the right) */}

          <Link
            href="/#smart-scanner"
            className="nav-item scan-now-mobile"
            onClick={() => setOpen(false)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M13 2 4.5 13.5H11L9.5 22 19 9.5h-6.5L13 2z" />
            </svg>

            {lang === "bn" ? "এখন স্ক্যান করুন" : "Scan Now"}
          </Link>

          <div className="mobile-toggles">
            {langButton}
            {themeButton}
          </div>
        </nav>

        {/* Language, theme and Scan Now — right side on desktop */}

        <div className="nav-actions">
          {langButton}
          {themeButton}
          <Link
            href="/#smart-scanner"
            className="scan-now-link"
            onClick={() => setOpen(false)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M13 2 4.5 13.5H11L9.5 22 19 9.5h-6.5L13 2z" />
            </svg>

            {lang === "bn" ? "এখন স্ক্যান করুন" : "Scan Now"}
          </Link>
        </div>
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
          background: var(
            --header-bg,
            linear-gradient(110deg, #071b32, #10364e)
          );
          border-bottom: 1px solid var(--nav-border);
          box-shadow: 0 4px 24px rgba(7, 27, 50, 0.12);
        }

        .nav-container {
          width: min(1180px, 92%);
          margin: 0 auto;
          min-height: 82px;
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          gap: 24px;
        }

        .nav-container :global(.detectify-brand) {
          justify-self: start;
        }

        .navigation {
          justify-self: center;
          justify-content: center;
        }

        .nav-actions {
          justify-self: end;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .icon-toggle {
          appearance: none;
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          border-radius: 999px;
          border: 1px solid var(--toggle-border, rgba(131, 221, 255, 0.35));
          background: var(--toggle-bg, rgba(131, 221, 255, 0.1));
          color: var(--toggle-text, var(--nav-accent));
          box-shadow: var(--toggle-shadow, none);
          font: inherit;
          cursor: pointer;
          transition:
            background 0.2s ease,
            border-color 0.2s ease,
            transform 0.15s ease;
        }

        .icon-toggle:hover {
          background: var(--toggle-hover, rgba(131, 221, 255, 0.22));
          transform: translateY(-1px);
        }

        .icon-toggle:active {
          transform: scale(0.96);
        }

        .lang-toggle {
          width: auto;
          min-width: 70px;
          padding: 0 16px;
          font-size: 13.5px;
          font-weight: 700;
          letter-spacing: 0.02em;
          line-height: 1;
        }

        .mobile-toggles {
          display: none;
          gap: 10px;
          margin-top: 10px;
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

        :global(.scan-now-link) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 44px;
          padding: 11px 20px;
          color: #071b32;
          background: var(--nav-accent);
          border: 1px solid var(--nav-accent);
          border-radius: 11px;
          font-size: 14px;
          font-weight: 700;
          text-decoration: none;
          white-space: nowrap;
          transition:
            background 0.25s ease,
            transform 0.15s ease;
        }

        :global(.scan-now-link:hover) {
          background: #ffffff;
          transform: translateY(-1px);
        }

        .navigation :global(.scan-now-mobile) {
          display: none;
          color: #071b32;
          background: var(--nav-accent);
          font-weight: 700;
          gap: 8px;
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
            display: flex;
            flex-wrap: wrap;
            gap: 0;
          }

          .nav-actions {
            display: none;
          }

          .mobile-toggle {
            display: flex;
            margin-left: auto;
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

          .navigation :global(.scan-now-mobile) {
            display: inline-flex;
            margin: 8px 0 0;
            padding: 14px 18px;
          }

          .mobile-toggles {
            display: flex;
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
          :global(.scan-now-link),
          .icon-toggle {
            transition: none;
          }
        }
      `}</style>
    </header>
  );
}
