import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { SessionDashboardProvider } from "../components/SessionDashboard";
import { ScanProvider } from "../components/ScanContext";
import { UserGuide } from "../components/UserGuide";
import "./globals.css";

export const metadata: Metadata = {
  title: "Detectify",
  description:
    "Check suspicious donation appeals, news claims, social profiles, links and applications before taking action.",
  icons: {
    icon: "/logo-mark.png",
    shortcut: "/logo-mark.png",
    apple: "/logo-mark.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {/* Decorative 2D ambient background (CSS only; no 3D/Three.js). */}
        <div className="ambient-bg" aria-hidden="true">
          <span className="ambient-grid" />
          <span className="ambient-blob ambient-blob-1" />
          <span className="ambient-blob ambient-blob-2" />
          <span className="ambient-blob ambient-blob-3" />
          <span className="ambient-float ambient-float-1" />
          <span className="ambient-float ambient-float-2" />
          <span className="ambient-float ambient-float-3" />
          <span className="ambient-float ambient-float-4" />
        </div>
        <SessionDashboardProvider>
          <ScanProvider>
            <SiteHeader />
            <UserGuide />

            {children}

            <SiteFooter />
          </ScanProvider>
        </SessionDashboardProvider>
      </body>
    </html>
  );
}
