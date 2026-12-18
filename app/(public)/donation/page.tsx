"use client";

import { useState, type FormEvent } from "react";
import { Field, FormActions, FormError } from "../../../components/FormBits";
import { ResultCard } from "../../../components/ResultCard";
import { useCheck } from "../../../components/useCheck";
import { SAMPLES } from "../../../lib/data/samples";

export default function DonationPage() {
  const [story, setStory] = useState("");
  const [alias, setAlias] = useState("");
  const [paymentNumber, setPaymentNumber] = useState("");
  const [campaignRef, setCampaignRef] = useState("");
  const [organization, setOrganization] = useState("");
  const { result, errorMessage, fieldErrors, loading, submit, clear } = useCheck();

  const reset = () => {
    setStory(""); setAlias(""); setPaymentNumber(""); setCampaignRef(""); setOrganization("");
    clear();
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submit({
      kind: "donation",
      story,
      beneficiaryAlias: alias,
      ...(paymentNumber.trim() ? { paymentNumber: paymentNumber.trim() } : {}),
      ...(campaignRef.trim() ? { campaignRef: campaignRef.trim() } : {}),
      ...(organization.trim() ? { organization: organization.trim() } : {}),
    });
  };

  return (
    <main className="container">
      <h1>Donation check</h1>
      <p className="lede">
        Before sending money, compare the story, beneficiary and payment
        destination with previously reviewed campaign records. Remove personal
        data you do not need to share.
      </p>
      <form onSubmit={onSubmit} noValidate>
        <div className="card">
          <Field label="Appeal story" htmlFor="story" hint="20–3,000 characters. Paste the appeal text." error={fieldErrors.story}>
            <textarea id="story" value={story} onChange={(e) => setStory(e.target.value)} required />
          </Field>
          <Field label="Beneficiary name or alias" htmlFor="alias" error={fieldErrors.beneficiaryAlias}>
            <input id="alias" type="text" value={alias} onChange={(e) => setAlias(e.target.value)} required />
          </Field>
          <Field
            label="Mobile payment number (optional)"
            htmlFor="payment"
            hint="Bangladeshi number, e.g. 01712345678 or +8801712345678. It is compared as a keyed digest and never stored raw."
            error={fieldErrors.paymentNumber}
          >
            <input id="payment" type="text" inputMode="tel" value={paymentNumber} onChange={(e) => setPaymentNumber(e.target.value)} />
          </Field>
          <Field label="Campaign reference (optional)" htmlFor="campaignRef" error={fieldErrors.campaignRef}>
            <input id="campaignRef" type="text" value={campaignRef} onChange={(e) => setCampaignRef(e.target.value)} />
          </Field>
          <Field label="Organisation name (optional)" htmlFor="organization" error={fieldErrors.organization}>
            <input id="organization" type="text" value={organization} onChange={(e) => setOrganization(e.target.value)} />
          </Field>
          <FormActions
            loading={loading}
            submitLabel="Check this appeal"
            onSample={() => {
              setStory(SAMPLES.donation.story);
              setAlias(SAMPLES.donation.beneficiaryAlias);
              setPaymentNumber(SAMPLES.donation.paymentNumber);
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
