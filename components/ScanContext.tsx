"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface ScanContextType {
  isScanning: boolean;
  startScan: () => void;
  stopScan: () => void;
}

const ScanContext = createContext<ScanContextType | null>(
  null
);

interface ScanProviderProps {
  children: ReactNode;
}

export function ScanProvider({
  children,
}: ScanProviderProps) {
  const [activeScans, setActiveScans] = useState(0);

  // Start scanning animation
  const startScan = useCallback(() => {
    setActiveScans((previous) => previous + 1);
  }, []);

  // Stop scanning animation
  const stopScan = useCallback(() => {
    setActiveScans((previous) =>
      Math.max(0, previous - 1)
    );
  }, []);

  // Share scanning status across components
  const value = useMemo(
    () => ({
      isScanning: activeScans > 0,
      startScan,
      stopScan,
    }),
    [activeScans, startScan, stopScan]
  );

  return (
    <ScanContext.Provider value={value}>
      {children}
    </ScanContext.Provider>
  );
}

// Custom hook for accessing scanning status
export function useScan() {
  const context = useContext(ScanContext);

  if (!context) {
    throw new Error(
      "useScan must be used within ScanProvider"
    );
  }

  return context;
}
