"use client";

import { useState, type FormEvent } from "react";

import {
  Field,
  FormActions,
  FormError,
} from "./FormBits";

import { ResultCard } from "./ResultCard";
import { useCheck } from "./useCheck";
import { VoiceButton } from "./input/VoiceButton";
import { ImageTextCapture } from "./input/ImageTextCapture";
import toolStyles from "./input/inputTools.module.css";
import { SAMPLES } from "../lib/data/samples";

export default function DonationCheckForm() {
  const [story, setStory] = useState("");
  const [alias, setAlias] = useState("");
  const [paymentNumber, setPaymentNumber] = useState("");
  const [campaignRef, setCampaignRef] = useState("");
  const [organization, setOrganization] = useState("");

  const {
    result,
    errorMessage,
    fieldErrors,
    loading,
    submit,
    clear,
  } = useCheck();

  // Clear all input fields
  function reset() {
    setStory("");
    setAlias("");
    setPaymentNumber("");
    setCampaignRef("");
    setOrganization("");

    clear();
  }

  // Load fictional sample data
  function loadSample() {
    setStory(SAMPLES.donation.story);
    setAlias(SAMPLES.donation.beneficiaryAlias);
    setPaymentNumber(SAMPLES.donation.paymentNumber);
    setCampaignRef("");
    setOrganization("");

    clear();
  }

  // Submit donation information
  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    void submit({
      kind: "donation",

      story: story.trim(),

      beneficiaryAlias: alias.trim(),

      ...(paymentNumber.trim()
        ? {
            paymentNumber: paymentNumber.trim(),
          }
        : {}),

      ...(campaignRef.trim()
        ? {
            campaignRef: campaignRef.trim(),
          }
        : {}),

      ...(organization.trim()
        ? {
            organization: organization.trim(),
          }
        : {}),
    });
  }

  return (
    <div>
      <form onSubmit={handleSubmit} noValidate>

        <Field
          label="Appeal story"
          htmlFor="dashboard-story"
          hint="Enter the donation appeal using 20–3,000 characters."
          error={fieldErrors.story}
        >
          <textarea
            id="dashboard-story"
            value={story}
            onChange={(event) =>
              setStory(event.target.value)
            }
            placeholder="Paste the donation appeal here..."
            rows={5}
            required
          />
          <div className={toolStyles.toolRow}>
            <VoiceButton
              onText={(t) => setStory((prev) => (prev ? `${prev} ${t}` : t))}
              label="Speak the appeal"
            />
            <ImageTextCapture
              onText={(t) => setStory((prev) => (prev ? `${prev}\n${t}` : t))}
              label="Read from image / PDF"
            />
          </div>
        </Field>

        <Field
          label="Beneficiary name or alias"
          htmlFor="dashboard-alias"
          error={fieldErrors.beneficiaryAlias}
        >
          <input
            id="dashboard-alias"
            type="text"
            value={alias}
            onChange={(event) =>
              setAlias(event.target.value)
            }
            placeholder="Enter beneficiary name"
            required
          />
        </Field>

        <Field
          label="Mobile payment number (optional)"
          htmlFor="dashboard-payment"
          hint="Enter a Bangladeshi mobile payment number."
          error={fieldErrors.paymentNumber}
        >
          <input
            id="dashboard-payment"
            type="text"
            inputMode="tel"
            value={paymentNumber}
            onChange={(event) =>
              setPaymentNumber(event.target.value)
            }
            placeholder="01XXXXXXXXX"
          />
        </Field>

        <Field
          label="Campaign reference (optional)"
          htmlFor="dashboard-campaign"
          error={fieldErrors.campaignRef}
        >
          <input
            id="dashboard-campaign"
            type="text"
            value={campaignRef}
            onChange={(event) =>
              setCampaignRef(event.target.value)
            }
            placeholder="Enter campaign reference"
          />
        </Field>

        <Field
          label="Organisation name (optional)"
          htmlFor="dashboard-organization"
          error={fieldErrors.organization}
        >
          <input
            id="dashboard-organization"
            type="text"
            value={organization}
            onChange={(event) =>
              setOrganization(event.target.value)
            }
            placeholder="Enter organisation name"
          />
        </Field>

        <FormActions
          loading={loading}
          submitLabel="Check Donation"
          onSample={loadSample}
          onClear={reset}
        />

      </form>

      {/* Validation and server errors */}

      <FormError message={errorMessage} />

      {/* Donation analysis result */}

      {result && <ResultCard result={result} />}
    </div>
  );
}
