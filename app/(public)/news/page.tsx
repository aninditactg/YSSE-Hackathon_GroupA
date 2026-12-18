"use client";

import { useState, type FormEvent } from "react";
import { Field, FormActions, FormError } from "../../../components/FormBits";
import { ResultCard } from "../../../components/ResultCard";
import { useCheck } from "../../../components/useCheck";
import { SAMPLES } from "../../../lib/data/samples";

export default function NewsPage() {
  const [claim, setClaim] = useState("");
  const [publicationDate, setPublicationDate] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const { result, errorMessage, fieldErrors, loading, submit, clear } = useCheck();

  const reset = () => { setClaim(""); setPublicationDate(""); setSourceUrl(""); clear(); };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit({
      kind: "news",
      claim,
      ...(publicationDate ? { publicationDate } : {}),
      ...(sourceUrl.trim() ? { sourceUrl: sourceUrl.trim() } : {}),
    });
  };

  return (
    <main className="container">
      <h1>News check</h1>
      <p className="lede">
        Paste one headline or claim (10–2,000 characters) and see whether a
        reviewed source addressed the same statement. Similar wording alone
        cannot establish truth — exact date, place and subject must match.
      </p>
      <form onSubmit={onSubmit} noValidate>
        <div className="card">
          <Field label="Claim" htmlFor="claim" hint="Enter one claim at a time, exactly as published." error={fieldErrors.claim}>
            <textarea id="claim" value={claim} onChange={(e) => setClaim(e.target.value)} required />
          </Field>
          <Field label="Publication date (optional)" htmlFor="date" hint="If the reviewed item is about a different date, no verdict is given." error={fieldErrors.publicationDate}>
            <input id="date" type="date" value={publicationDate} onChange={(e) => setPublicationDate(e.target.value)} />
          </Field>
          <Field label="Source URL (optional)" htmlFor="sourceUrl" error={fieldErrors.sourceUrl}>
            <input id="sourceUrl" type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} />
          </Field>
          <FormActions
            loading={loading}
            submitLabel="Check this claim"
            onSample={() => { setClaim(SAMPLES.news.claim); setPublicationDate(""); }}
            onClear={reset}
          />
        </div>
      </form>
      <FormError message={errorMessage} />
      {result && <ResultCard result={result} />}
    </main>
  );
}
