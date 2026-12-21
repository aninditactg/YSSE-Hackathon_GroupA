"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

export default function DashboardRetry() {
  const router = useRouter();

  const [isPending, startTransition] = useTransition();

  // Retry loading dashboard statistics
  function handleRetry() {
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <section
      role="alert"
      aria-labelledby="dashboard-error-title"
      aria-busy={isPending}
      style={{
        backgroundColor: "#fff7ed",
        border: "1px solid #fdba74",
        borderRadius: "18px",
        padding: "28px",
        marginTop: "30px",
        textAlign: "center",
      }}
    >
      <h2
        id="dashboard-error-title"
        style={{
          color: "#9a3412",
          fontSize: "22px",
          fontWeight: 700,
          margin: "0 0 12px",
        }}
      >
        Dashboard Statistics Unavailable
      </h2>

      <p
        style={{
          color: "#7c2d12",
          fontSize: "15px",
          lineHeight: 1.7,
          marginBottom: "20px",
        }}
      >
        We could not retrieve the latest reference
        statistics. Please check your connection
        and try again.
      </p>

      <button
        type="button"
        onClick={handleRetry}
        disabled={isPending}
        style={{
          backgroundColor: "#006d6d",
          color: "#ffffff",
          border: "none",
          borderRadius: "10px",
          padding: "13px 26px",
          minHeight: "46px",
          fontSize: "15px",
          fontWeight: 600,
          cursor: isPending
            ? "not-allowed"
            : "pointer",
          opacity: isPending ? 0.7 : 1,
        }}
      >
        {isPending ? "Retrying..." : "Try Again"}
      </button>
    </section>
  );
}
