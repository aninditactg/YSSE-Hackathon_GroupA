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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-mark.png" alt="" width="38" height="38" />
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

      
    </header>
  );
}
