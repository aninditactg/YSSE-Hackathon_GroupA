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
  return (
    <html lang="en">
      <body>
        <SessionDashboardProvider>
          <ScanProvider>
            <SiteHeader />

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
