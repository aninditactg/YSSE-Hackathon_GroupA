"use client";

import { useScan } from "./ScanContext";
import styles from "./HomeDashboard.module.css";

export default function ScanStatus() {
  const { isScanning } = useScan();

  return (
    <div
      className={styles.scanStatus}
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <span
        className={styles.badgeDot}
        aria-hidden="true"
        style={{
          backgroundColor: isScanning
            ? "#83ddff"
            : "#67e8b2",

          boxShadow: isScanning
            ? "0 0 14px rgba(131, 221, 255, 0.9)"
            : "0 0 12px rgba(103, 232, 178, 0.7)",
        }}
      />

      <span>
        {isScanning ? "Scanning..." : "Ready to scan"}
      </span>
    </div>
  );
}
