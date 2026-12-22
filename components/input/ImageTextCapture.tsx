"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./inputTools.module.css";

/**
 * Camera / image-to-text for verification inputs.
 * - Camera: getUserMedia (rear camera preferred), capture one frame.
 * - Upload: pick a screenshot or photo instead.
 * - OCR: Tesseract.js runs locally in the browser (lazy-loaded, free, no API
 *   key). English is bundled data-wise; Bangla uses the "ben" language data.
 *   Gemini Vision (GEMINI_API_KEY) would give better accuracy for Bangla and
 *   handwriting, but is not required for this local OCR path.
 * The extracted text goes back into the form so the user can correct it.
 */

type OcrLang = "eng" | "ben" | "eng+ben";

export function ImageTextCapture({
  onText,
  label = "Scan from image",
}: {
  onText: (text: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<OcrLang>("eng");
  const [cameraActive, setCameraActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  const close = () => {
    stopCamera();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setError(null);
    setBusy(false);
    setProgress(0);
    setOpen(false);
  };

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  const openCamera = async () => {
    setError(null);
    setPreviewUrl(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setError(
        "Camera is unavailable or permission was denied. You can upload an image instead.",
      );
    }
  };

  const runOcr = async (blob: Blob) => {
    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(lang, 1, {
        logger: (m: { progress?: number }) => {
          if (typeof m.progress === "number") setProgress(m.progress);
        },
      });
      const {
        data: { text },
      } = await worker.recognize(blob);
      await worker.terminate();
      const cleaned = text.replace(/\s+\n/g, "\n").trim();
      if (cleaned.length < 3) {
        setError("No readable text was found in that image. Try a clearer photo.");
      } else {
        onText(cleaned);
        close();
      }
    } catch {
      setError("Text could not be read from this image. Please try again or type it.");
    } finally {
      setBusy(false);
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) return;
      stopCamera();
      setPreviewUrl(URL.createObjectURL(blob));
      void runOcr(blob);
    }, "image/png");
  };

  const onFileChosen = (file: File | undefined) => {
    if (!file) return;
    stopCamera();
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (PNG, JPG or WebP).");
      return;
    }
    setPreviewUrl(URL.createObjectURL(file));
    void runOcr(file);
  };

  return (
    <>
      <button
        type="button"
        className={styles.toolBtn}
        onClick={() => setOpen(true)}
      >
        <CameraIcon />
        {label}
      </button>

      {open && (
        <div
          className={styles.overlay}
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="capture-title"
          >
            <div className={styles.modalHead}>
              <h2 id="capture-title" className={styles.modalTitle}>
                Read text from an image
              </h2>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={close}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className={styles.langRow}>
              <label htmlFor="ocr-lang">Text language</label>
              <select
                id="ocr-lang"
                className={styles.langSelect}
                value={lang}
                onChange={(e) => setLang(e.target.value as OcrLang)}
                disabled={busy}
              >
                <option value="eng">English</option>
                <option value="ben">বাংলা</option>
                <option value="eng+ben">English + বাংলা</option>
              </select>
              <span>OCR runs locally in your browser — the image is never uploaded.</span>
            </div>

            <div className={styles.videoWrap}>
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewUrl} alt="Captured image preview" className={styles.preview} />
              ) : cameraActive ? (
                <video ref={videoRef} className={styles.video} muted playsInline />
              ) : (
                <p className={styles.videoPlaceholder}>
                  Take a photo of the post, screenshot or notice, or upload an image.
                </p>
              )}
            </div>

            {busy && (
              <div className={styles.progressRow} role="status">
                Reading text…
                <span className={styles.progressTrack}>
                  <span
                    className={styles.progressFill}
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </span>
                {Math.round(progress * 100)}%
              </div>
            )}

            {error && <p className={styles.errorText}>{error}</p>}

            <div className={styles.modalActions}>
              {cameraActive ? (
                <button
                  type="button"
                  className={styles.primaryAction}
                  onClick={captureFrame}
                  disabled={busy}
                >
                  Capture &amp; read text
                </button>
              ) : (
                <button
                  type="button"
                  className={styles.primaryAction}
                  onClick={openCamera}
                  disabled={busy}
                >
                  Use camera
                </button>
              )}
              <button
                type="button"
                className={styles.secondaryAction}
                onClick={() => fileInputRef.current?.click()}
                disabled={busy}
              >
                Upload image
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className={styles.hiddenInput}
                onChange={(e) => {
                  onFileChosen(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function CameraIcon() {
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
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}
