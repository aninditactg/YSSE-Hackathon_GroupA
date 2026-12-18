"use client";

import type { ReactNode } from "react";

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {hint && <p className="hint">{hint}</p>}
      {children}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function FormActions({
  loading,
  onSample,
  onClear,
  submitLabel,
}: {
  loading: boolean;
  onSample: () => void;
  onClear: () => void;
  submitLabel: string;
}) {
  return (
    <div className="actions">
      <button type="submit" className="btn-primary" disabled={loading}>
        {loading ? "Checking…" : submitLabel}
      </button>
      <button type="button" className="btn-secondary" onClick={onSample}>
        Use sample data
      </button>
      <button type="button" className="btn-secondary" onClick={onClear}>
        Clear
      </button>
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="form-error" role="alert">
      {message}
    </p>
  );
}
