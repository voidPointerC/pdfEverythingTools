"use client";

import { useState, useCallback } from "react";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import {
  Scissors,
  FileText,
  AlertCircle,
  CheckCircle2,
  Rows3,
  SplitSquareVertical,
} from "lucide-react";
import DropZone from "@/components/DropZone";
import Button from "@/components/Button";
import PrivacyBadge from "@/components/PrivacyBadge";

type Mode = "ranges" | "every";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/* Parse "1-3, 4, 6-8" → [[0,1,2],[3],[5,6,7]] (0-indexed) */
function parseRanges(input: string, total: number): number[][] {
  const parts = input
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length === 0) throw new Error("Enter at least one page range.");

  return parts.map((part) => {
    if (part.includes("-")) {
      const [a, b] = part.split("-").map((s) => parseInt(s.trim(), 10));
      if (isNaN(a) || isNaN(b)) throw new Error(`"${part}" is not a valid range.`);
      if (a < 1 || b < 1 || a > total || b > total)
        throw new Error(`Range "${part}" is outside the document (${total} pages).`);
      if (a > b) throw new Error(`Range "${part}": start must be ≤ end.`);
      return Array.from({ length: b - a + 1 }, (_, i) => a - 1 + i);
    } else {
      const n = parseInt(part, 10);
      if (isNaN(n)) throw new Error(`"${part}" is not a valid page number.`);
      if (n < 1 || n > total)
        throw new Error(`Page ${n} doesn't exist (document has ${total} pages).`);
      return [n - 1];
    }
  });
}

export default function SplitPdfClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [mode, setMode] = useState<Mode>("ranges");
  const [rangeInput, setRangeInput] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const onFileSelected = useCallback(async (files: File[]) => {
    setError(null);
    setSuccess(null);
    setRangeInput("");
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

  const handleSplit = async () => {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      const sourceBytes = await file.arrayBuffer();
      const sourceDoc = await PDFDocument.load(sourceBytes);
      const total = sourceDoc.getPageCount();

      /* Build segments (arrays of 0-indexed page numbers) */
      let segments: number[][];
      if (mode === "every") {
        segments = Array.from({ length: total }, (_, i) => [i]);
      } else {
        segments = parseRanges(rangeInput, total);
      }

      /* Build one PDF per segment */
      const pdfs: { name: string; bytes: Uint8Array }[] = [];
      for (let i = 0; i < segments.length; i++) {
        const out = await PDFDocument.create();
        const pages = await out.copyPages(sourceDoc, segments[i]);
        pages.forEach((p) => out.addPage(p));
        const bytes = await out.save();
        const label =
          segments[i].length === 1
            ? `page-${segments[i][0] + 1}`
            : `pages-${segments[i][0] + 1}-${segments[i][segments[i].length - 1] + 1}`;
        pdfs.push({ name: `${label}.pdf`, bytes });
      }

      if (pdfs.length === 1) {
        /* Single output → direct PDF download */
        saveAs(new Blob([pdfs[0].bytes.buffer as ArrayBuffer], { type: "application/pdf" }), pdfs[0].name);
        setSuccess(`Downloaded ${pdfs[0].name}`);
      } else {
        /* Multiple outputs → ZIP */
        const zip = new JSZip();
        pdfs.forEach(({ name, bytes }) => zip.file(name, bytes));
        const zipBlob = await zip.generateAsync({ type: "blob" });
        saveAs(zipBlob, "split-pdf.zip");
        setSuccess(`Downloaded split-pdf.zip with ${pdfs.length} files`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  const canSplit =
    !!file &&
    !processing &&
    (mode === "every" || rangeInput.trim().length > 0);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      {/* Page header */}
      <div className="mb-8 animate-fade-up">
        <PrivacyBadge />
        <h1
          className="mt-5 text-4xl font-extrabold tracking-tight"
          style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
        >
          Split <span className="gradient-text">PDF</span>
        </h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>
          Extract pages or break a PDF into multiple files by page range.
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

      {/* Mode + options — only when file is loaded */}
      {file && (
        <div className="mt-6 space-y-4 animate-fade-up">
          {/* Mode tabs */}
          <div
            className="flex rounded-[var(--radius)] border p-1 gap-1"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-subtle)" }}
            role="group"
            aria-label="Split method"
          >
            {(
              [
                { id: "ranges" as Mode, Icon: Rows3,             label: "By page range"       },
                { id: "every"  as Mode, Icon: SplitSquareVertical, label: "Every page separately" },
              ] as const
            ).map(({ id, Icon, label }) => (
              <button
                key={id}
                onClick={() => { setMode(id); setError(null); }}
                className={`flex flex-1 items-center justify-center gap-2 rounded-[calc(var(--radius)-2px)] px-3 py-2 text-sm font-semibold transition-all duration-150${mode === id ? " gradient-fill" : ""}`}
                style={
                  mode === id
                    ? { color: "#fff", boxShadow: "var(--shadow-sm)" }
                    : { background: "transparent", color: "var(--text-muted)" }
                }
                aria-pressed={mode === id}
              >
                <Icon size={15} strokeWidth={2} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          {/* Range input */}
          {mode === "ranges" && (
            <div>
              <label
                htmlFor="ranges"
                className="mb-1.5 block text-xs font-semibold"
                style={{ color: "var(--text)" }}
              >
                Page ranges
              </label>
              <input
                id="ranges"
                type="text"
                value={rangeInput}
                onChange={(e) => { setRangeInput(e.target.value); setError(null); }}
                placeholder={`e.g. 1-3, 4-8, 9  (document has ${pageCount} pages)`}
                className="w-full rounded-[var(--radius)] border px-4 py-2.5 text-sm outline-none transition-all duration-150"
                style={{
                  borderColor: error ? "var(--danger)" : "var(--border)",
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--text)",
                }}
                onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = "var(--accent)"; }}
                onBlur={(e) => { (e.target as HTMLInputElement).style.borderColor = error ? "var(--danger)" : "var(--border)"; }}
                aria-describedby="ranges-hint"
              />
              <p id="ranges-hint" className="mt-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
                Separate multiple segments with commas. Each segment becomes its own PDF.
              </p>
            </div>
          )}

          {mode === "every" && (
            <div
              className="gradient-soft-fill flex items-center gap-3 rounded-[var(--radius)] border px-4 py-3 text-sm"
              style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
            >
              <SplitSquareVertical size={16} style={{ color: "var(--accent)", flexShrink: 0 }} aria-hidden="true" />
              Each of the {pageCount} pages will become a separate PDF file, bundled in a ZIP.
            </div>
          )}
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
            background: "color-mix(in srgb, var(--success) 8%, var(--bg-elevated))",
            color: "var(--success)",
          }}
        >
          <CheckCircle2 size={16} strokeWidth={2} style={{ flexShrink: 0 }} aria-hidden="true" />
          {success}
        </div>
      )}

      {/* Split button */}
      <div className="mt-6 animate-fade-up animate-delay-200">
        <Button
          variant="primary"
          size="lg"
          loading={processing}
          disabled={!canSplit}
          onClick={handleSplit}
          className="w-full sm:w-auto"
        >
          <Scissors size={17} strokeWidth={2} aria-hidden="true" />
          {processing ? "Splitting…" : "Split PDF"}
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
            onClick={() => { setFile(null); setPageCount(0); setError(null); setSuccess(null); setRangeInput(""); }}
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
          How to split a PDF
        </h2>
        <ol className="space-y-3 text-sm" style={{ color: "var(--text-muted)" }}>
          {[
            { n: 1, text: "Drop your PDF into the upload zone above." },
            { n: 2, text: "Choose a split method: enter page ranges, or split every page into its own file." },
            { n: 3, text: 'For page ranges, type them like "1-3, 4-8, 9" — each comma-separated segment becomes a separate PDF.' },
            { n: 4, text: "Click Split PDF. If you get more than one file, they download together in a ZIP." },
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
          All processing runs in your browser — nothing is ever uploaded to a server.
        </div>
        <p className="mt-4 text-xs" style={{ color: "var(--text-muted)" }}>
          <strong style={{ color: "var(--text)" }}>Tip:</strong> Pages can overlap between ranges —
          e.g. "1-5, 3-7" is valid and each segment is saved independently.
        </p>
      </section>
    </div>
  );
}
