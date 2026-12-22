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

const PLATFORMS = [
  "facebook",
  "instagram",
  "x",
  "youtube",
  "tiktok",
  "other",
] as const;

export default function SocialCheckForm() {
  const [handle, setHandle] = useState("");

  const [platform, setPlatform] =
    useState<string>("facebook");

  const [claimedOrganization, setClaimedOrganization] =
    useState("");

  const [message, setMessage] = useState("");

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
    setHandle("");
    setPlatform("facebook");
    setClaimedOrganization("");
    setMessage("");

    clear();
  }

  // Load fictional sample data
  function loadSample() {
    setHandle(SAMPLES.social.handle);
    setPlatform(SAMPLES.social.platform);

    setClaimedOrganization(
      SAMPLES.social.claimedOrganization
    );

    setMessage(SAMPLES.social.message);

    clear();
  }

  // Submit social media information
  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    void submit({
      kind: "social",

      handle: handle.trim(),

      platform,

      message: message.trim(),

      ...(claimedOrganization.trim()
        ? {
            claimedOrganization:
              claimedOrganization.trim(),
          }
        : {}),
    });
  }

  return (
    <div>
      <form onSubmit={handleSubmit} noValidate>

        <Field
          label="Social media platform"
          htmlFor="dashboard-platform"
          error={fieldErrors.platform}
        >
          <select
            id="dashboard-platform"
            value={platform}
            onChange={(event) =>
              setPlatform(event.target.value)
            }
          >
            {PLATFORMS.map((item) => (
              <option key={item} value={item}>
                {item === "x"
                  ? "X (Twitter)"
                  : item.charAt(0).toUpperCase() +
                    item.slice(1)}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Public handle or profile URL"
          htmlFor="dashboard-handle"
          hint="Enter the public username or profile link."
          error={fieldErrors.handle}
        >
          <input
            id="dashboard-handle"
            type="text"
            value={handle}
            onChange={(event) =>
              setHandle(event.target.value)
            }
            placeholder="@username or profile URL"
            required
          />
        </Field>

        <Field
          label="Claimed organisation (optional)"
          htmlFor="dashboard-org"
          hint="Enter the organisation the profile claims to represent."
          error={fieldErrors.claimedOrganization}
        >
          <input
            id="dashboard-org"
            type="text"
            value={claimedOrganization}
            onChange={(event) =>
              setClaimedOrganization(event.target.value)
            }
            placeholder="Enter organisation name"
          />
        </Field>

        <Field
          label="Suspicious message"
          htmlFor="dashboard-message"
          hint="Enter 10–2,000 characters. Remove private information before submitting."
          error={fieldErrors.message}
        >
          <textarea
            id="dashboard-message"
            value={message}
            onChange={(event) =>
              setMessage(event.target.value)
            }
            placeholder="Paste the suspicious message here..."
            rows={5}
            required
          />
          <div className={toolStyles.toolRow}>
            <VoiceButton
              onText={(t) => setMessage((prev) => (prev ? `${prev} ${t}` : t))}
              label="Speak the message"
            />
            <ImageTextCapture
              onText={(t) => setMessage((prev) => (prev ? `${prev}\n${t}` : t))}
              label="Read from image / PDF"
            />
          </div>
        </Field>

        <FormActions
          loading={loading}
          submitLabel="Check Social Profile"
          onSample={loadSample}
          onClear={reset}
        />

      </form>

      {/* Display validation errors */}

      <FormError message={errorMessage} />

      {/* Display analysis result */}

      {result && <ResultCard result={result} />}
    </div>
  );
}
