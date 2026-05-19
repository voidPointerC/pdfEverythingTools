"use client";

import { useState, useCallback } from "react";
import * as pdfjs from "pdfjs-dist";
import { PDFDocument } from "pdf-lib";
import { saveAs } from "file-saver";
import {
  Minimize2,
  FileText,
  AlertCircle,
  CheckCircle2,
  Monitor,
  Gauge,
  Sparkles,
} from "lucide-react";
import DropZone from "@/components/DropZone";
import Button from "@/components/Button";
import PrivacyBadge from "@/components/PrivacyBadge";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

type Preset = "screen" | "balanced" | "high";

interface PresetConfig {
  label: string;
  description: string;
  scale: number;
  quality: number;
  icon: React.ReactNode;
}

const PRESETS: Record<Preset, PresetConfig> = {
  screen: {
    label: "Screen",
    description: "Smallest size · best for web",
    scale: 0.75,
    quality: 0.6,
    icon: <Monitor size={15} strokeWidth={2} aria-hidden="true" />,
  },
  balanced: {
    label: "Balanced",
    description: "Good quality · moderate size",
    scale: 1.2,
    quality: 0.75,
    icon: <Gauge size={15} strokeWidth={2} aria-hidden="true" />,
  },
  high: {
    label: "High Quality",
    description: "Best quality · larger file",
    scale: 1.8,
    quality: 0.88,
    icon: <Sparkles size={15} strokeWidth={2} aria-hidden="true" />,
  },
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function CompressPdfClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [preset, setPreset] = useState<Preset>("balanced");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ originalBytes: number; compressedBytes: number; name: string } | null>(null);

  const onFileSelected = useCallback(async (files: File[]) => {
    setError(null);
    setResult(null);
    const f = files[0];
    if (!f) return;

    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setError("Please upload a valid PDF file.");
      return;
    }

    try {
      const bytes = await f.arrayBuffer();
      const doc = await PDFDocument.load(bytes);
      setPageCount(doc.getPageCount());
      setFile(f);
    } catch {
      setError("Could not read this file. It may be corrupt or password-protected.");
    }
  }, []);

  const handleCompress = async () => {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);
    setProgress(0);

    try {
      const sourceBytes = await file.arrayBuffer();
      const originalByteCount = sourceBytes.byteLength;
      const config = PRESETS[preset];

      /* pdfjs transfers the ArrayBuffer to its worker (detaching it), so pass a copy */
      const loadingTask = pdfjs.getDocument({ data: sourceBytes.slice(0) });
      const pdfDoc = await loadingTask.promise;
      const total = pdfDoc.numPages;

      /* Build output pdf-lib document */
      const outDoc = await PDFDocument.create();

      for (let pageNum = 1; pageNum <= total; pageNum++) {
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: config.scale });

        /* Render page to canvas */
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);

        await page.render({ canvas, viewport }).promise;

        /* Export canvas as JPEG */
        const jpegDataUrl = canvas.toDataURL("image/jpeg", config.quality);
        const base64 = jpegDataUrl.split(",")[1];
        const jpegBytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

        /* Embed into pdf-lib */
        const jpegImage = await outDoc.embedJpg(jpegBytes);
        const outPage = outDoc.addPage([viewport.width, viewport.height]);
        outPage.drawImage(jpegImage, {
          x: 0,
          y: 0,
          width: viewport.width,
          height: viewport.height,
        });

        setProgress(Math.round((pageNum / total) * 100));
      }

      const compressed = await outDoc.save();
      const compressedByteCount = compressed.byteLength;

      /* Fall back to original if compression made it larger */
      const usedCompressed = compressedByteCount < originalByteCount;
      const outputBytes = usedCompressed ? compressed : new Uint8Array(sourceBytes);
      const finalBytes = usedCompressed ? compressedByteCount : originalByteCount;

      const baseName = file.name.replace(/\.pdf$/i, "");
      const outputName = `${baseName}-compressed.pdf`;

      saveAs(
        new Blob([outputBytes.buffer as ArrayBuffer], { type: "application/pdf" }),
        outputName
      );

      setResult({ originalBytes: originalByteCount, compressedBytes: finalBytes, name: outputName });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Compression failed. Please try again.");
    } finally {
      setProcessing(false);
      setProgress(0);
    }
  };

  const reduction = result
    ? Math.round((1 - result.compressedBytes / result.originalBytes) * 100)
    : 0;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      {/* Page header */}
      <div className="mb-8 animate-fade-up">
        <PrivacyBadge />
        <h1
          className="mt-5 text-4xl font-extrabold tracking-tight"
          style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
        >
          Compress <span className="gradient-text">PDF</span>
        </h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>
          Reduce file size by re-encoding images at your chosen quality level.
        </p>
      </div>

      {/* Drop zone */}
      <div className="animate-fade-up animate-delay-100">
        <DropZone
          accept="application/pdf,.pdf"
          multiple={false}
          onFilesSelected={onFileSelected}
          label={file ? file.name : "Drop a PDF here"}
          sublabel={
            file
              ? `${pageCount} page${pageCount !== 1 ? "s" : ""} · ${formatBytes(file.size)} · click to replace`
              : undefined
          }
        />
      </div>

      {/* Quality presets */}
      {file && (
        <div className="mt-6 space-y-4 animate-fade-up">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Quality preset
          </p>
          <div className="grid grid-cols-3 gap-3">
            {(Object.entries(PRESETS) as [Preset, PresetConfig][]).map(([id, cfg]) => (
              <button
                key={id}
                onClick={() => setPreset(id)}
                className="flex flex-col items-center gap-2 rounded-[var(--radius)] border px-3 py-4 text-xs font-semibold transition-all duration-150"
                style={
                  preset === id
                    ? {
                        borderColor: "var(--accent)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--accent)",
                        boxShadow: "0 0 0 2px var(--accent)",
                      }
                    : {
                        borderColor: "var(--border)",
                        backgroundColor: "var(--bg-elevated)",
                        color: "var(--text-muted)",
                      }
                }
                aria-pressed={preset === id}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${preset === id ? "gradient-fill" : "gradient-soft-fill"}`}
                  style={{ color: preset === id ? "#fff" : "var(--accent)" }}
                >
                  {cfg.icon}
                </span>
                <span style={{ color: "var(--text)" }}>{cfg.label}</span>
                <span className="text-center leading-snug" style={{ color: "var(--text-muted)", fontSize: "0.65rem" }}>
                  {cfg.description}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Progress bar */}
      {processing && (
        <div className="mt-6 animate-fade-up">
          <div className="mb-1.5 flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
            <span>Compressing… page by page</span>
            <span>{progress}%</span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: "var(--bg-subtle)" }}
          >
            <div
              className="gradient-fill h-full rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          className="mt-4 flex items-start gap-3 rounded-[var(--radius)] border px-4 py-3 text-sm animate-fade-up"
          role="alert"
          style={{
            borderColor: "color-mix(in srgb, var(--danger) 40%, var(--border))",
            background: "color-mix(in srgb, var(--danger) 8%, var(--bg-elevated))",
            color: "var(--danger)",
          }}
        >
          <AlertCircle size={16} strokeWidth={2} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
          {error}
        </div>
      )}

      {/* Result card */}
      {result && (
        <div
          className="mt-4 rounded-[var(--radius)] border px-5 py-4 animate-fade-up"
          role="status"
          style={{
            borderColor: "color-mix(in srgb, var(--success) 40%, var(--border))",
            background: "color-mix(in srgb, var(--success) 6%, var(--bg-elevated))",
          }}
        >
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2 size={16} strokeWidth={2} style={{ color: "var(--success)", flexShrink: 0 }} aria-hidden="true" />
            <span className="text-sm font-semibold" style={{ color: "var(--success)" }}>
              {result.name} downloaded
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Original</p>
              <p className="text-sm font-bold" style={{ color: "var(--text)" }}>{formatBytes(result.originalBytes)}</p>
            </div>
            <div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Compressed</p>
              <p className="text-sm font-bold" style={{ color: "var(--text)" }}>{formatBytes(result.compressedBytes)}</p>
            </div>
            <div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Reduction</p>
              <p
                className="text-sm font-bold"
                style={{ color: reduction > 0 ? "var(--success)" : "var(--text-muted)" }}
              >
                {reduction > 0 ? `−${reduction}%` : "No change"}
              </p>
            </div>
          </div>
          {reduction <= 0 && (
            <p className="mt-3 text-xs" style={{ color: "var(--text-muted)" }}>
              The original was already optimally compressed — original file was kept.
            </p>
          )}
        </div>
      )}

      {/* Compress button */}
      <div className="mt-6 animate-fade-up animate-delay-200">
        <Button
          variant="primary"
          size="lg"
          loading={processing}
          disabled={!file || processing}
          onClick={handleCompress}
          className="w-full sm:w-auto"
        >
          <Minimize2 size={17} strokeWidth={2} aria-hidden="true" />
          {processing ? "Compressing…" : "Compress PDF"}
        </Button>
        {!file && (
          <p className="mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
            Upload a PDF above to get started.
          </p>
        )}
      </div>

      {/* File info chip */}
      {file && (
        <div
          className="mt-4 flex items-center gap-3 rounded-[var(--radius)] border px-4 py-2.5 text-sm animate-fade-up"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-elevated)" }}
        >
          <div
            className="gradient-soft-fill flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
            style={{ color: "var(--accent)" }}
          >
            <FileText size={15} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" style={{ color: "var(--text)" }}>{file.name}</p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {pageCount} pages · {formatBytes(file.size)}
            </p>
          </div>
          <button
            onClick={() => { setFile(null); setPageCount(0); setError(null); setResult(null); }}
            className="rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-semibold transition-all duration-150"
            style={{
              color: "var(--danger)",
              background: "color-mix(in srgb, var(--danger) 10%, transparent)",
              border: "1px solid color-mix(in srgb, var(--danger) 25%, transparent)",
            }}
            aria-label="Remove file"
          >
            Remove
          </button>
        </div>
      )}

      {/* Explainer */}
      <section
        className="mt-12 rounded-[var(--radius-lg)] border p-6"
        style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-elevated)" }}
      >
        <h2
          className="mb-4 text-base font-bold"
          style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
        >
          How to compress a PDF
        </h2>
        <ol className="space-y-3 text-sm" style={{ color: "var(--text-muted)" }}>
          {[
            { n: 1, text: "Drop your PDF into the upload zone above." },
            { n: 2, text: "Pick a quality preset — Screen for the smallest file, High Quality for the sharpest output, or Balanced for a good middle ground." },
            { n: 3, text: "Click Compress PDF. Each page is re-rendered at the chosen quality and bundled into a new PDF." },
            { n: 4, text: "The before and after file sizes are shown so you can judge whether to re-compress at a different setting." },
          ].map(({ n, text }) => (
            <li key={n} className="flex gap-3">
              <span
                className="gradient-fill flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold"
                style={{ color: "#fff" }}
              >
                {n}
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
        <div
          className="gradient-soft-fill mt-5 rounded-[var(--radius)] border-l-4 px-4 py-3 text-sm"
          style={{ borderColor: "var(--accent)", color: "var(--text-muted)" }}
        >
          <strong style={{ color: "var(--text)" }}>Your files stay private.</strong>{" "}
          All processing runs in your browser — your PDF is never uploaded to any server.
        </div>
        <p className="mt-4 text-xs" style={{ color: "var(--text-muted)" }}>
          <strong style={{ color: "var(--text)" }}>Tip:</strong> Compression works best on PDFs with many photos or large images.
          Text-heavy PDFs may not shrink much.
        </p>
      </section>
    </div>
  );
}
