"use client";

import { useState } from "react";
import { AppCheckForm } from "../../../components/AppCheckForm";
import { LinkCheckForm } from "../../../components/LinkCheckForm";

export default function RiskZonePage() {
  const [tab, setTab] = useState<"link" | "app">("link");
  return (
    <main className="container">
      <h1>Risk Zone</h1>
      <p className="lede">
        Both tabs inspect only the information you provide. Detectify never
        visits a submitted link, expands a redirect, or installs a file.
      </p>
      <div className="tabs" role="tablist" aria-label="Risk Zone checks">
        <button
          type="button"
          role="tab"
          id="tab-link"
          aria-selected={tab === "link"}
          aria-controls="panel-link"
          className="tab-btn"
          onClick={() => setTab("link")}
        >
          Link
        </button>
        <button
          type="button"
          role="tab"
          id="tab-app"
          aria-selected={tab === "app"}
          aria-controls="panel-app"
          className="tab-btn"
          onClick={() => setTab("app")}
        >
          App
        </button>
      </div>
      {tab === "link" ? (
        <div className="tab-panel" role="tabpanel" id="panel-link" aria-labelledby="tab-link">
          <LinkCheckForm />
        </div>
      ) : (
        <div className="tab-panel" role="tabpanel" id="panel-app" aria-labelledby="tab-app">
          <AppCheckForm />
        </div>
      )}
    </main>
  );
}
