"use client";

import { useEffect, useRef, useState } from "react";

/**
 * First-visit user guide: a short welcome overlay shown once (tracked in
 * localStorage). Explains the 3-step flow in under 20 seconds; closable
 * via button, backdrop click or Escape.
 */

const STORAGE_KEY = "detectify-guide-seen-v1";

const STEPS = [
  {
    title: "Choose a check",
    text: "Donation, news, social, link or app — pick what you want to verify.",
  },
  {
    title: "Paste and scan",
    text: "Add the appeal, claim, message, link or app details. No sign-up needed.",
  },
  {
    title: "Read the evidence",
    text: "See what triggered concern, what is still unknown, and one safe next step.",
  },
];

export function UserGuide() {
  const [open, setOpen] = useState(false);
  const startRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let seen: string | null = null;
    try {
      seen = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      seen = null;
    }
    if (!seen) {
      const timer = window.setTimeout(() => setOpen(true), 500);
      return () => window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (open) startRef.current?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // storage unavailable — guide will simply show again next visit
    }
  };

  if (!open) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") close();
  };

  return (
    <div
      className="guideBackdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onKeyDown={onKeyDown}
    >
      <div
        className="guideCard"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="guideLogo" src="/logo-mark.png" alt="" width="54" height="54" />
        <h2 id="guide-title" className="guideTitle">
          Welcome to Detectify
        </h2>
        <p className="guideIntro">
          A decision aid for checking donation appeals, news claims,
          social messages, links and apps before you act.
        </p>

        <ol className="guideSteps">
          {STEPS.map((step, i) => (
            <li key={step.title} className="guideStep">
              <span className="guideStepNumber" aria-hidden="true">
                {i + 1}
              </span>
              <span>
                <strong>{step.title}</strong>
                <span className="guideStepText">{step.text}</span>
              </span>
            </li>
          ))}
        </ol>

        <div className="guideActions">
          <button
            ref={startRef}
            type="button"
            className="guideStart"
            onClick={close}
          >
            Start checking
          </button>
          <button type="button" className="guideSkip" onClick={close}>
            Skip
          </button>
        </div>
        <p className="guideNote">
          Demo data is fictional. Results show warning signals — not proof
          of fraud or safety.
        </p>
      </div>
    </div>
  );
}
