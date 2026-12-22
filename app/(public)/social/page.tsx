"use client";

import { useState, type FormEvent } from "react";
import { Field, FormActions, FormError } from "../../../components/FormBits";
import { ResultCard } from "../../../components/ResultCard";
import { useCheck } from "../../../components/useCheck";
import { SAMPLES } from "../../../lib/data/samples";

const PLATFORMS = ["facebook", "instagram", "x", "youtube", "tiktok", "other"] as const;

export default function SocialPage() {
  const [handle, setHandle] = useState("");
  const [platform, setPlatform] = useState<string>("facebook");
  const [claimedOrganization, setClaimedOrganization] = useState("");
  const [message, setMessage] = useState("");
  const { result, errorMessage, fieldErrors, loading, submit, clear } = useCheck();

  const reset = () => { setHandle(""); setClaimedOrganization(""); setMessage(""); setPlatform("facebook"); clear(); };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit({
      kind: "social",
      handle,
      platform,
      ...(claimedOrganization.trim() ? { claimedOrganization: claimedOrganization.trim() } : {}),
      message,
    });
  };

  return (
    <main className="container social-check">
      <h1>Social media trust</h1>
      <p className="lede">
        Assess one specific interaction. Popularity, language, photo or a
        verification badge never determine trustworthiness here. Please remove
        personal data from the message before pasting it.
      </p>
      <p className="hint" role="note">
        Personal-data reminder: remove OTP values, phone numbers, account numbers,
        and other identifying details before pasting a message.
      </p>
      <form onSubmit={onSubmit} noValidate>
        <div className="card">
          <Field label="Platform" htmlFor="platform" error={fieldErrors.platform}>
            <select id="platform" value={platform} onChange={(e) => setPlatform(e.target.value)}>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </Field>
          <Field label="Public handle or profile URL" htmlFor="handle" error={fieldErrors.handle}>
            <input id="handle" type="text" value={handle} onChange={(e) => setHandle(e.target.value)} required />
          </Field>
          <Field label="Claimed organisation (optional)" htmlFor="org" hint="Compared only with the reviewed directory entry for this organisation on this platform." error={fieldErrors.claimedOrganization}>
            <input id="org" type="text" value={claimedOrganization} onChange={(e) => setClaimedOrganization(e.target.value)} />
          </Field>
          <Field label="Message" htmlFor="message" hint="10–2,000 characters. A safety warning like “Never share your OTP” does not trigger the code-request signal." error={fieldErrors.message}>
            <textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} required />
          </Field>
          <FormActions
            loading={loading}
            submitLabel="Check this message"
            onSample={() => {
              setHandle(SAMPLES.social.handle);
              setPlatform(SAMPLES.social.platform);
              setClaimedOrganization(SAMPLES.social.claimedOrganization);
              setMessage(SAMPLES.social.message);
            }}
            onClear={reset}
          />
        </div>
      </form>
      <FormError message={errorMessage} />
      {result && <ResultCard result={result} />}
    </main>
  );
}
