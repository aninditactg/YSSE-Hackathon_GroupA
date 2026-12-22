"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./inputTools.module.css";

/**
 * Camera / image / PDF to text for verification inputs.
 * - Camera: getUserMedia (rear camera preferred), capture one frame.
 * - Upload: image (PNG/JPG/WebP) or PDF, max 5 MB.
 * - Preview + scan overlay make it obvious that the file was taken in.
 * - OCR: Tesseract.js runs locally in the browser (lazy-loaded, no API key).
 *   Images are pre-processed (upscale, grayscale, contrast) for better reads.
 * - PDF: text layer is extracted first; scanned pages are rendered and OCR'd.
 * The extracted text goes back into the form so the user can correct it.
 */

type OcrLang = "eng" | "ben" | "eng+ben";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function ImageTextCapture({
  onText,
  label = "Read from image / PDF",
}: {
  onText: (text: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<OcrLang>("eng");
  const [cameraActive, setCameraActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  const setPreview = (url: string | null) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = url;
    setPreviewUrl(url);
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  const close = () => {
    stopCamera();
    setPreview(null);
    setFileInfo(null);
    setError(null);
    setBusy(false);
    setProgress(0);
    setStage("");
    setOpen(false);
  };

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    [],
  );

  const openCamera = async () => {
    setError(null);
    setPreview(null);
    setFileInfo(null);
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
        "Camera is unavailable or permission was denied. You can upload an image or PDF instead.",
      );
    }
  };

  /** Upscale + grayscale + contrast stretch: markedly better OCR on photos. */
  const preprocessImage = async (source: Blob | HTMLCanvasElement): Promise<Blob> => {
    const bitmap =
      source instanceof HTMLCanvasElement
        ? null
        : await createImageBitmap(source);
    const srcWidth = bitmap ? bitmap.width : (source as HTMLCanvasElement).width;
    const srcHeight = bitmap ? bitmap.height : (source as HTMLCanvasElement).height;
    const scale = Math.max(1, Math.min(2.5, 1400 / Math.max(1, srcWidth)));

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(srcWidth * scale);
    canvas.height = Math.round(srcHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (bitmap) {
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
    } else {
      ctx.drawImage(source as HTMLCanvasElement, 0, 0, canvas.width, canvas.height);
    }

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = img.data;
    let min = 255;
    let max = 0;
    const gray = new Float32Array(data.length / 4);
    for (let i = 0, g = 0; i < data.length; i += 4, g++) {
      const value = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      gray[g] = value;
      if (value < min) min = value;
      if (value > max) max = value;
    }
    const range = Math.max(1, max - min);
    for (let i = 0, g = 0; i < data.length; i += 4, g++) {
      const stretched = ((gray[g] - min) / range) * 255;
      data[i] = data[i + 1] = data[i + 2] = stretched;
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);

    return new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Encode failed"))),
        "image/png",
      ),
    );
  };

  const recognize = async (blob: Blob): Promise<string> => {
    setStage("Scanning text…");
    setProgress(0);
    const { createWorker } = await import("tesseract.js");
    const worker = await createWorker(lang, 1, {
      logger: (m: { progress?: number }) => {
        if (typeof m.progress === "number") setProgress(m.progress);
      },
    });
    try {
      await worker.setParameters({ preserve_interword_spaces: "1" });
      const {
        data: { text },
      } = await worker.recognize(blob);
      return text.replace(/[ \t]+\n/g, "\n").trim();
    } finally {
      await worker.terminate();
    }
  };

  const runOcr = async (blob: Blob) => {
    const text = await recognize(blob);
    if (text.length < 3) {
      setError("No readable text was found. Try a sharper photo or a text-based PDF.");
      return;
    }
    onText(text);
    close();
  };

  const readPdf = async (file: File) => {
    setStage("Reading PDF…");
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();

    const data = new Uint8Array(await file.arrayBuffer());
    const loadingTask = pdfjs.getDocument({ data });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);

    // Preview: render page 1 so it is clear the file was taken in.
    const viewport = page.getViewport({ scale: 1.4 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    setPreview(canvas.toDataURL("image/png"));

    // Prefer the PDF text layer; fall back to OCR for scanned pages.
    const textContent = await page.getTextContent();
    const layerText = textContent.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    void loadingTask.destroy();

    if (layerText.length >= 20) {
      setStage("Extracted text from PDF");
      setProgress(1);
      onText(layerText);
      close();
      return;
    }
    const pageBlob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Encode failed"))),
        "image/png",
      ),
    );
    const processed = await preprocessImage(pageBlob);
    await runOcr(processed);
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    stopCamera();

    if (file.size > MAX_FILE_BYTES) {
      setFileInfo({ name: file.name, size: file.size });
      setError("File is too large. Maximum size is 5 MB.");
      return;
    }
    const isImage = file.type.startsWith("image/");
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isImage && !isPdf) {
      setError("Please choose an image (PNG, JPG, WebP) or a PDF.");
      return;
    }

    setFileInfo({ name: file.name, size: file.size });
    setPreview(isImage ? URL.createObjectURL(file) : null);
    setBusy(true);
    setProgress(0);
    try {
      if (isPdf) {
        await readPdf(file);
      } else {
        setStage("Preparing image…");
        const processed = await preprocessImage(file);
        await runOcr(processed);
      }
    } catch {
      setError(
        "This file could not be read. Try a clearer image or a text-based PDF, or type the text instead.",
      );
    } finally {
      setBusy(false);
      setStage("");
    }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    stopCamera();
    setPreview(canvas.toDataURL("image/png"));
    setFileInfo({ name: "Camera photo", size: 0 });
    setBusy(true);
    setProgress(0);
    void (async () => {
      try {
        const processed = await preprocessImage(canvas);
        await runOcr(processed);
      } catch {
        setError("The photo could not be read. Try again with more light.");
      } finally {
        setBusy(false);
        setStage("");
      }
    })();
  };

  const fileSizeLabel = fileInfo && fileInfo.size > 0
    ? `${(fileInfo.size / 1024).toFixed(0)} KB`
    : null;

  return (
    <>
      <button type="button" className={styles.toolBtn} onClick={() => setOpen(true)}>
        <CameraIcon />
        {label}
      </button>

      {open && (
        <div
          className={styles.overlay}
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) close();
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && !busy) close();
          }}
        >
          <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="capture-title">
            <div className={styles.modalHead}>
              <h2 id="capture-title" className={styles.modalTitle}>
                Read text from an image or PDF
              </h2>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={close}
                aria-label="Close"
                disabled={busy}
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
              <span>Max 5 MB · PDF first page · files stay in your browser.</span>
            </div>

            <div className={styles.videoWrap}>
              {previewUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt="File preview" className={styles.preview} />
                  {busy && (
                    <span className={styles.scanOverlay} aria-hidden="true">
                      <span className={styles.scanLine} />
                    </span>
                  )}
                  <span className={styles.fileBadge}>
                    {fileInfo?.name}
                    {fileSizeLabel ? ` · ${fileSizeLabel}` : ""}
                  </span>
                </>
              ) : cameraActive ? (
                <video ref={videoRef} className={styles.video} muted playsInline />
              ) : (
                <p className={styles.videoPlaceholder}>
                  Take a photo of the post, screenshot or notice, or upload an image / PDF.
                </p>
              )}
            </div>

            {busy && (
              <div className={styles.progressRow} role="status">
                {stage || "Working…"}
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
                <button type="button" className={styles.primaryAction} onClick={captureFrame} disabled={busy}>
                  Capture &amp; read text
                </button>
              ) : (
                <button type="button" className={styles.primaryAction} onClick={openCamera} disabled={busy}>
                  Use camera
                </button>
              )}
              <button
                type="button"
                className={styles.secondaryAction}
                onClick={() => fileInputRef.current?.click()}
                disabled={busy}
              >
                Upload image / PDF
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf,.pdf"
                className={styles.hiddenInput}
                onChange={(e) => {
                  void handleFile(e.target.files?.[0]);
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
