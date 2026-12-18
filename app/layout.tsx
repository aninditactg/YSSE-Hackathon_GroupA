import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { SiteHeader } from "../components/SiteHeader";
import { SessionDashboardProvider } from "../components/SessionDashboard";
import { REFERENCE_DATE_LABEL } from "../lib/data/fixtures";
import "./globals.css";

export const metadata: Metadata = {
  title: "Detectify — check before you act",
  description:
    "A decision aid for people in Bangladesh who want to check a donation appeal, a news claim, a social post, a link or an app before acting.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const demoMode = process.env.DEMO_MODE !== "false";
  return (
    <html lang="en">
      <body>
        <SessionDashboardProvider>
          <SiteHeader />
          {demoMode && (
            <p className="demo-banner" role="note">
              <strong>Demo mode:</strong> all records are fictional. Reviewed
              reference data dated {REFERENCE_DATE_LABEL}. Scores are warning
              signals, not proof of fraud or safety.
            </p>
          )}
          {children}
          <footer className="site-footer">
            Detectify v1.0 · Rule set v1 · Reference date {REFERENCE_DATE_LABEL}
            <br />
            <Link href="/history">History (P1)</Link>
            <Link href="/reports">Reports (P1)</Link>
            <Link href="/admin">Admin (P1)</Link>
          </footer>
        </SessionDashboardProvider>
      </body>
    </html>
  );
}
