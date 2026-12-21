import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { SessionDashboardProvider } from "../components/SessionDashboard";
import { ScanProvider } from "../components/ScanContext";
import { getDashboardSummary } from "../lib/server/dashboard";
import "./globals.css";

export const metadata: Metadata = {
  title: "Detectify — Check Before You Act",
  description:
    "Check suspicious donation appeals, news claims, social profiles, links and applications before taking action.",
};

async function DashboardFooter() {
  await connection();

  const summary = await getDashboardSummary().catch(() => null);

  return (
    <SiteFooter
      referenceDate={summary?.referenceDate ?? null}
    />
  );
}

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const demoMode = process.env.DEMO_MODE !== "false";

  return (
    <html lang="en">
      <body>
        <SessionDashboardProvider>
          <ScanProvider>
            <SiteHeader />

            {demoMode && (
              <p className="demo-banner" role="note">
                <strong>Demo mode:</strong> All records are fictional.
                Scores indicate potential warning signals and do not
                establish fraud or safety.
              </p>
            )}

            {children}

            <Suspense fallback={<SiteFooter referenceDate={null} />}>
              <DashboardFooter />
            </Suspense>
          </ScanProvider>
        </SessionDashboardProvider>
      </body>
    </html>
  );
}
