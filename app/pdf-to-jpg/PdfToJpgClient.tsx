"use client";

import { useState, useCallback } from "react";
import * as pdfjs from "pdfjs-dist";
import { saveAs } from "file-saver";
import JSZip from "jszip";
import {
  Image,
  FileText,
  AlertCircle,
  CheckCircle2,
  Download,
} from "lucide-react";
import DropZone from "@/components/DropZone";
import Button from "@/components/Button";
import PrivacyBadge from "@/components/PrivacyBadge";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

type Format = "jpg" | "png";
type Quality = "standard" | "high" | "ultra";

const QUALITY_CONFIG: Record<Quality, { label: string; scale: number; jpegQuality: number; description: string }> = {
  standard: { label: "Standard",     scale: 1.0, jpegQuality: 0.85, description: "96 DPI — web & email" },
  high:     { label: "High",         scale: 1.5, jpegQuality: 0.92, description: "144 DPI — presentations" },
  ultra:    { label: "Ultra",        scale: 2.0, jpegQuality: 0.96, description: "192 DPI — print-ready" },
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PdfToJpgClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [format, setFormat] = useState<Format>("jpg");
  const [quality, setQuality] = useState<Quality>("high");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const onFileSelected = useCallback(async (files: File[]) => {
    setError(null);
    setSuccess(null);
    setPreviewUrl(null);
    const f = files[0];
    if (!f) return;

    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setError("Please upload a valid PDF file.");
      return;
    }

    try {
      const bytes = await f.arrayBuffer();
      const pdfDoc = await pdfjs.getDocument({ data: bytes.slice(0) }).promise;
      setPageCount(pdfDoc.numPages);
      setFile(f);

      /* Render page 1 as preview thumbnail */
      const page = await pdfDoc.getPage(1);
      const viewport = page.getViewport({ scale: 0.5 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      setPreviewUrl(canvas.toDataURL("image/jpeg", 0.8));
    } catch {
      setError("Could not read this file. It may be corrupt or password-protected.");
    }
  }, []);

  const handleConvert = async () => {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setSuccess(null);
    setProgress(0);

    try {
      const bytes = await file.arrayBuffer();
      const pdfDoc = await pdfjs.getDocument({ data: bytes.slice(0) }).promise;
      const total = pdfDoc.numPages;
      const config = QUALITY_CONFIG[quality];
      const mimeType = format === "jpg" ? "image/jpeg" : "image/png";
      const ext = format;

      const images: { name: string; blob: Blob }[] = [];

      for (let i = 1; i <= total; i++) {
        const page = await pdfDoc.getPage(i);
        const viewport = page.getViewport({ scale: config.scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({ canvas, viewport }).promise;

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("Canvas export failed"))),
            mimeType,
            format === "jpg" ? config.jpegQuality : undefined
          );
        });

        const baseName = file.name.replace(/\.pdf$/i, "");
        images.push({ name: `${baseName}-page-${i}.${ext}`, blob });
        setProgress(Math.round((i / total) * 100));
      }

      if (images.length === 1) {
        saveAs(images[0].blob, images[0].name);
        setSuccess(`Downloaded ${images[0].name}`);
      } else {
        const zip = new JSZip();
        images.forEach(({ name, blob }) => zip.file(name, blob));
        const zipBlob = await zip.generateAsync({ type: "blob" });
        const baseName = file.name.replace(/\.pdf$/i, "");
        saveAs(zipBlob, `${baseName}-images.zip`);
        setSuccess(`Downloaded ${images.length} images as ZIP`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Conversion failed. Please try again.");
    } finally {
      setProcessing(false);
      setProgress(0);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      {/* Page header */}
      <div className="mb-8 animate-fade-up">
        <PrivacyBadge />
        <h1
          className="mt-5 text-4xl font-extrabold tracking-tight"
          style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
        >
          PDF to <span className="gradient-text">JPG</span>
        </h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>
          Convert every page to a high-quality image. Download individually or as a ZIP.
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

      {/* Options */}
      {file && (
        <div className="mt-6 space-y-5 animate-fade-up">
          {/* First page preview */}
          {previewUrl && (
            <div
              className="overflow-hidden rounded-[var(--radius)] border"
              style={{ borderColor: "var(--border)" }}
            >
              <div className="px-3 py-2 text-xs font-semibold" style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--border)", backgroundColor: "var(--bg-subtle)" }}>
                Page 1 preview
              </div>
              <div className="flex items-center justify-center bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="PDF page 1 preview" className="max-h-48 w-auto object-contain" />
              </div>
            </div>
          )}

          {/* Format toggle */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              Output format
            </p>
            <div
              className="inline-flex rounded-[var(--radius)] border p-1 gap-1"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-subtle)" }}
              role="group"
              aria-label="Output format"
            >
              {(["jpg", "png"] as Format[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`rounded-[calc(var(--radius)-2px)] px-4 py-1.5 text-sm font-semibold transition-all duration-150${format === f ? " gradient-fill" : ""}`}
                  style={format === f ? { color: "#fff" } : { background: "transparent", color: "var(--text-muted)" }}
                  aria-pressed={format === f}
                >
                  {f.toUpperCase()}
                </button>
              ))}
            </div>
            {format === "png" && (
              <p className="mt-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
                PNG is lossless — larger files, pixel-perfect quality.
              </p>
            )}
          </div>

          {/* Quality selector (only for JPG) */}
          {format === "jpg" && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                Image quality
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(Object.entries(QUALITY_CONFIG) as [Quality, typeof QUALITY_CONFIG[Quality]][]).map(([id, cfg]) => (
                  <button
                    key={id}
                    onClick={() => setQuality(id)}
                    className="flex flex-col gap-0.5 rounded-[var(--radius)] border px-3 py-2.5 text-left text-xs font-semibold transition-all duration-150"
                    style={
                      quality === id
                        ? { borderColor: "var(--accent)", backgroundColor: "var(--bg-elevated)", color: "var(--accent)", boxShadow: "0 0 0 2px var(--accent)" }
                        : { borderColor: "var(--border)", backgroundColor: "var(--bg-elevated)", color: "var(--text-muted)" }
                    }
                    aria-pressed={quality === id}
                  >
                    <span style={{ color: "var(--text)" }}>{cfg.label}</span>
                    <span style={{ fontWeight: 400, fontSize: "0.65rem" }}>{cfg.description}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Progress */}
      {processing && (
        <div className="mt-6 animate-fade-up">
          <div className="mb-1.5 flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
            <span>Converting pages…</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--bg-subtle)" }}>
            <div className="gradient-fill h-full rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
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

      {/* Success */}
      {success && (
        <div
          className="mt-4 flex items-center gap-3 rounded-[var(--radius)] border px-4 py-3 text-sm animate-fade-up"
          role="status"
          style={{
            borderColor: "color-mix(in srgb, var(--success) 40%, var(--border))",
            background: "color-mix(in srgb, var(--success) 6%, var(--bg-elevated))",
            color: "var(--success)",
          }}
        >
          <CheckCircle2 size={16} strokeWidth={2} style={{ flexShrink: 0 }} aria-hidden="true" />
          {success}
        </div>
      )}

      {/* Convert button */}
      <div className="mt-6 animate-fade-up animate-delay-200">
        <Button
          variant="primary"
          size="lg"
          loading={processing}
          disabled={!file || processing}
          onClick={handleConvert}
          className="w-full sm:w-auto"
        >
          <Download size={17} strokeWidth={2} aria-hidden="true" />
          {processing ? "Converting…" : `Convert to ${format.toUpperCase()}`}
        </Button>
        {!file && (
          <p className="mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
            Upload a PDF above to get started.
          </p>
        )}
      </div>

      {/* File chip */}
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
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>{pageCount} pages · {formatBytes(file.size)}</p>
          </div>
          <button
            onClick={() => { setFile(null); setPageCount(0); setPreviewUrl(null); setError(null); setSuccess(null); }}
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
          How to convert PDF to images
        </h2>
        <ol className="space-y-3 text-sm" style={{ color: "var(--text-muted)" }}>
          {[
            { n: 1, text: "Drop your PDF into the upload zone — a preview of the first page appears." },
            { n: 2, text: "Choose JPG for smaller files or PNG for lossless quality. For JPG, pick a resolution: Standard for web, High for presentations, Ultra for print." },
            { n: 3, text: "Click Convert. Each page is rendered to a separate image file." },
            { n: 4, text: "A single-page PDF downloads directly. Multi-page PDFs are bundled in a ZIP." },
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
          All rendering happens locally in your browser — your PDF never leaves your device.
        </div>
        <p className="mt-4 text-xs" style={{ color: "var(--text-muted)" }}>
          <strong style={{ color: "var(--text)" }}>Tip:</strong> Use Ultra quality for PDFs with fine text or diagrams you plan to print.
        </p>
      </section>
    </div>
  );
}
