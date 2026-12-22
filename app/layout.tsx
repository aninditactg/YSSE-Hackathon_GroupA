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
