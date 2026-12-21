"use client";

import { useState, type FormEvent } from "react";
import { Field, FormActions, FormError } from "./FormBits";
import { ResultCard } from "./ResultCard";
import { RiskZoneDetails } from "./risk-zone/RiskZoneDetails";
import { useCheck } from "./useCheck";
import { SAMPLES } from "../lib/data/samples";

export function LinkCheckForm() {
  const [url, setUrl] = useState("");
  const { result, errorMessage, fieldErrors, loading, submit, clear } = useCheck();

  const reset = () => { setUrl(""); clear(); };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit({ kind: "link", url: url.trim() });
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <p className="hint">
        Paste a full http(s) link. The server never visits it, expands redirects,
        or opens it — your link is only parsed as text. Try the listed-host
        sample, an unknown short link like https://bit.ly/example, or a lookalike
        like https://bkashh.example.
      </p>
      <Field label="Link to check" htmlFor="link-url" error={fieldErrors.url}>
        <input
          id="link-url"
          type="text"
          inputMode="url"
          autoComplete="off"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
        />
      </Field>
      <FormActions
        loading={loading}
        submitLabel="Check this link"
        onSample={() => setUrl(SAMPLES.link.url)}
        onClear={reset}
      />
      <FormError message={errorMessage} />
      {result && (
        <>
          <ResultCard result={result} />
          <RiskZoneDetails result={result} />
        </>
      )}
    </form>
  );
}
