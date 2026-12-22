"use client";

import {
  useRef,
  useState,
  useEffect,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { LinkCheckForm } from "./LinkCheckForm";
import { AppCheckForm } from "./AppCheckForm";
import { NewsVerificationForm } from "./news/NewsVerificationForm";
import { SessionSummary } from "./SessionDashboard";

import styles from "./HomeDashboard.module.css";

interface ScannerTabsProps {
  donationForm: ReactNode;
  socialForm: ReactNode;
}

const TABS = [
  {
    id: "link",
    label: "Link",
    description:
      "Inspect suspicious website links before opening them.",
  },
  {
    id: "donation",
    label: "Donation",
    description:
      "Check donation appeals for suspicious patterns and reused stories.",
  },
  {
    id: "news",
    label: "News",
    description:
      "Compare news claims with previously reviewed references.",
  },
  {
    id: "social",
    label: "Social",
    description:
      "Identify suspicious social media profiles and messages.",
  },
  {
    id: "app",
    label: "App",
    description:
      "Check application details and potential installation risks.",
  },
  {
    id: "history",
    label: "History",
    description:
      "Review the checks you completed in this session.",
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function ScannerTabs({
  donationForm,
  socialForm,
}: ScannerTabsProps) {
  const [activeTab, setActiveTab] =
    useState<TabId>("link");

  const tabRefs = useRef<
    (HTMLButtonElement | null)[]
  >([]);
// Start Scanning — automatic Link tab selection
useEffect(() => {
  const startButton = document.querySelector(
    'a[href="#smart-scanner"]'
  );

  let frameId = 0;

  function handleStartScan() {
    setActiveTab("link");

    cancelAnimationFrame(frameId);

    frameId = requestAnimationFrame(() => {
      const scanner = document.getElementById(
        "smart-scanner"
      );

      const linkInput = document.getElementById(
        "link-url"
      );

      scanner?.scrollIntoView({
        behavior: "auto",
        block: "start",
      });

      linkInput?.focus({
        preventScroll: true,
      });
    });
  }

  startButton?.addEventListener(
    "click",
    handleStartScan
  );

  return () => {
    cancelAnimationFrame(frameId);

    startButton?.removeEventListener(
      "click",
      handleStartScan
    );
  };
}, []);

// Deep link: #scan-history opens the History tab (e.g. from the
// "Session Overview" card) without a separate page section.
useEffect(() => {
  function applyHash() {
    if (window.location.hash !== "#scan-history") return;
    setActiveTab("history");
    document.getElementById("smart-scanner")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  applyHash();
  window.addEventListener("hashchange", applyHash);
  return () => window.removeEventListener("hashchange", applyHash);
}, []);
  // Keyboard navigation
  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) {
    let nextIndex = index;

    switch (event.key) {
      case "ArrowRight":
        nextIndex = (index + 1) % TABS.length;
        break;

      case "ArrowLeft":
        nextIndex =
          (index - 1 + TABS.length) % TABS.length;
        break;

      case "Home":
        nextIndex = 0;
        break;

      case "End":
        nextIndex = TABS.length - 1;
        break;

      default:
        return;
    }

    event.preventDefault();

    setActiveTab(TABS[nextIndex].id);

    tabRefs.current[nextIndex]?.focus();
  }

  // Connect each tab to its corresponding form
  function renderForm(tab: TabId) {
    switch (tab) {
      case "link":
        return <LinkCheckForm />;

      case "donation":
        return donationForm;

      case "news":
        return <NewsVerificationForm />;

      case "social":
        return socialForm;

      case "app":
        return <AppCheckForm />;

      case "history":
        return <SessionSummary />;
    }
  }

  return (
    <section
      id="smart-scanner"
      className={styles.scannerSection}
      aria-labelledby="scanner-heading"
    >
      {/* Section heading */}

      <div className={styles.sectionHeader}>
        <h2
          id="scanner-heading"
          className={styles.sectionTitle}
        >
          Smart Scanner
        </h2>

        <p className={styles.sectionDescription}>
          Choose a category and check for potential
          fraud indicators before taking action.
        </p>
      </div>

      {/* Scanner container */}

      <div className={styles.scannerCard}>

        {/* Interactive tabs */}

        <div
          className={styles.tabs}
          role="tablist"
          aria-label="Select a detection category"
        >
          {TABS.map((tab, index) => (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`scanner-tab-${tab.id}`}
              aria-selected={activeTab === tab.id}
              aria-controls={`scanner-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              className={
                activeTab === tab.id
                  ? styles.activeTab
                  : styles.tab
              }
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) =>
                handleKeyDown(event, index)
              }
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scanner form panels */}

        {TABS.map((tab) => (
          <div
            key={tab.id}
            role="tabpanel"
            id={`scanner-panel-${tab.id}`}
            aria-labelledby={`scanner-tab-${tab.id}`}
            hidden={activeTab !== tab.id}
            className={styles.scannerContent}
          >
            <p className={styles.sectionDescription}>
              {tab.description}
            </p>

            <div style={{ marginTop: "20px" }}>
              {renderForm(tab.id)}
            </div>
          </div>
        ))}

      </div>
    </section>
  );
}
