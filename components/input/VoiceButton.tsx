"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./inputTools.module.css";

/**
 * Voice dictation into any text field via the browser's Web Speech API
 * (no API key). Works in Chromium-based browsers; Bangla recognition
 * depends on the browser/OS. Unsupported browsers see a disabled button.
 */

interface SpeechAlternative {
  transcript: string;
}

interface SpeechResult {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechAlternative;
}

interface SpeechResultList {
  length: number;
  [index: number]: SpeechResult;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: SpeechResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type RecognitionCtor = new () => SpeechRecognitionLike;

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function VoiceButton({
  onText,
  lang,
  label = "Speak",
}: {
  onText: (text: string) => void;
  /** Defaults to the current site language (Bangla toggle -> bn-BD). */
  lang?: string;
  label?: string;
}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setSupported(getRecognitionCtor() !== null);
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const start = () => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    setMessage(null);
    const recognition = new Ctor();
    const siteLang =
      typeof document !== "undefined" && document.documentElement.lang === "bn"
        ? "bn-BD"
        : "en-US";
    recognition.lang = lang ?? siteLang;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      let finalText = "";
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript + " ";
      }
      if (finalText.trim()) onText(finalText.trim());
    };
    recognition.onerror = (event) => {
      setMessage(
        event.error === "not-allowed"
          ? "Microphone permission was denied."
          : event.error === "language-not-supported"
            ? "This browser does not support speech recognition for the selected language."
            : "Voice input could not start. You can type instead.",
      );
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setMessage("Voice input could not start. You can type instead.");
    }
  };

  if (!supported) {
    return (
      <button
        type="button"
        className={styles.toolBtn}
        disabled
        title="Voice input is not supported in this browser"
      >
        <MicIcon />
        {label}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        className={`${styles.toolBtn} ${listening ? styles.listening : ""}`}
        onClick={start}
        aria-pressed={listening}
      >
        {listening ? <span className={styles.micDot} aria-hidden="true" /> : <MicIcon />}
        {listening ? "Listening…" : label}
      </button>
      {message && <p className={styles.toolHint}>{message}</p>}
    </>
  );
}

function MicIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <path d="M12 19v3" />
    </svg>
  );
}
