"use client";

import { useState, useCallback, useRef } from "react";
import { PDFDocument } from "pdf-lib";
import { saveAs } from "file-saver";
import {
  GripVertical,
  X,
  FileText,
  AlertCircle,
  CheckCircle2,
  Combine,
  ArrowDown,
} from "lucide-react";
import DropZone from "@/components/DropZone";
import Button from "@/components/Button";
import PrivacyBadge from "@/components/PrivacyBadge";

interface FileEntry {
  id: string;
  file: File;
  error?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MergePdfClient() {
  const [entries, setEntries] = useState<FileEntry[]>([]);
  const [processing, setProcessing] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const dragItem = useRef<number | null>(null);
  const dragOver = useRef<number | null>(null);

  const onFilesSelected = useCallback((files: File[]) => {
    setGlobalError(null);
    setSuccess(false);
    const newEntries: FileEntry[] = files.map((f) => ({
      id: `${f.name}-${f.size}-${Math.random()}`,
      file: f,
      error: f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")
        ? "Not a valid PDF file"
        : undefined,
    }));
    setEntries((prev) => [...prev, ...newEntries]);
  }, []);

  const removeEntry = useCallback((id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setSuccess(false);
  }, []);

  /* ── Drag-to-reorder ── */
  const onDragStart = (index: number) => { dragItem.current = index; };
  const onDragEnter = (index: number) => { dragOver.current = index; };
  const onDragEnd   = () => {
    if (dragItem.current === null || dragOver.current === null) return;
    if (dragItem.current === dragOver.current) { dragItem.current = dragOver.current = null; return; }
    const reordered = [...entries];
    const [moved] = reordered.splice(dragItem.current, 1);
    reordered.splice(dragOver.current, 0, moved);
    setEntries(reordered);
    dragItem.current = dragOver.current = null;
  };

  /* ── Merge logic ── */
  const handleMerge = async () => {
    const valid = entries.filter((e) => !e.error);
    if (valid.length < 2) return;

    setProcessing(true);
    setGlobalError(null);
    setSuccess(false);

    try {
      const merged = await PDFDocument.create();

      for (const entry of valid) {
        let bytes: ArrayBuffer;
        try {
          bytes = await entry.file.arrayBuffer();
        } catch {
          throw new Error(`Could not read "${entry.file.name}".`);
        }

        let doc: PDFDocument;
        try {
          doc = await PDFDocument.load(bytes, { ignoreEncryption: false });
        } catch {
          // Mark this file as corrupt and report
          setEntries((prev) =>
            prev.map((e) =>
              e.id === entry.id ? { ...e, error: "Corrupt or encrypted PDF — skipped" } : e
            )
          );
          continue;
        }

        const pages = await merged.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => merged.addPage(p));
      }

      if (merged.getPageCount() === 0) {
        throw new Error("No valid pages to merge. Check the files above.");
      }

      const pdfBytes = await merged.save();
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      saveAs(blob, "merged.pdf");
      setSuccess(true);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : "Something went wrong during merging.");
    } finally {
      setProcessing(false);
    }
  };

  const validCount = entries.filter((e) => !e.error).length;
  const canMerge = validCount >= 2 && !processing;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      {/* Page header */}
      <div className="mb-8 animate-fade-up">
        <PrivacyBadge />
        <h1
          className="mt-5 text-4xl font-extrabold tracking-tight"
          style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
        >
          Merge <span className="gradient-text">PDF</span>
        </h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>
          Combine multiple PDFs into one. Drag to reorder before merging.
        </p>
      </div>

      {/* Drop zone */}
      <div className="animate-fade-up animate-delay-100">
        <DropZone
          accept="application/pdf,.pdf"
          multiple
          onFilesSelected={onFilesSelected}
          label="Drop PDFs here"
          sublabel="Add as many PDFs as you need — then reorder them below"
        />
      </div>

      {/* File list */}
      {entries.length > 0 && (
        <div className="mt-6 animate-fade-up">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              {entries.length} file{entries.length !== 1 ? "s" : ""} · drag to reorder
            </p>
            <button
              onClick={() => { setEntries([]); setSuccess(false); setGlobalError(null); }}
              className="rounded-[var(--radius-sm)] px-2.5 py-1 text-xs font-semibold transition-all duration-150"
              style={{
                color: "var(--danger)",
                background: "color-mix(in srgb, var(--danger) 10%, transparent)",
                border: "1px solid color-mix(in srgb, var(--danger) 25%, transparent)",
              }}
            >
              Clear all
            </button>
          </div>

          <ul className="space-y-2">
            {entries.map((entry, i) => (
              <li
                key={entry.id}
                draggable
                onDragStart={() => onDragStart(i)}
                onDragEnter={() => onDragEnter(i)}
                onDragEnd={onDragEnd}
                onDragOver={(e) => e.preventDefault()}
                className="group flex items-center gap-3 rounded-[var(--radius)] border px-4 py-3 transition-all duration-150"
                style={{
                  backgroundColor: entry.error ? "color-mix(in srgb, var(--danger) 6%, var(--bg-elevated))" : "var(--bg-elevated)",
                  borderColor: entry.error ? "color-mix(in srgb, var(--danger) 40%, var(--border))" : "var(--border)",
                  boxShadow: "var(--shadow-sm)",
                  cursor: "grab",
                }}
              >
                {/* Drag handle */}
                <GripVertical
                  size={16}
                  strokeWidth={2}
                  aria-hidden="true"
                  style={{ color: "var(--text-muted)", flexShrink: 0 }}
                />

                {/* File icon */}
                <div
                  className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
                  style={{
                    background: entry.error ? "color-mix(in srgb, var(--danger) 15%, transparent)" : "var(--gradient-soft)",
                    color: entry.error ? "var(--danger)" : "var(--accent)",
                  }}
                >
                  <FileText size={16} strokeWidth={1.75} aria-hidden="true" />
                </div>

                {/* File info */}
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate text-sm font-medium"
                    style={{ color: entry.error ? "var(--danger)" : "var(--text)" }}
                  >
                    {entry.file.name}
                  </p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {entry.error ? entry.error : formatBytes(entry.file.size)}
                  </p>
                </div>

                {/* Error icon */}
                {entry.error && (
                  <AlertCircle size={16} strokeWidth={2} aria-hidden="true" style={{ color: "var(--danger)", flexShrink: 0 }} />
                )}

                {/* Remove */}
                <button
                  onClick={() => removeEntry(entry.id)}
                  aria-label={`Remove ${entry.file.name}`}
                  className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-[var(--radius-sm)] transition-all duration-150"
                  style={{ color: "var(--danger)", background: "color-mix(in srgb, var(--danger) 10%, transparent)" }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "color-mix(in srgb, var(--danger) 18%, transparent)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "color-mix(in srgb, var(--danger) 10%, transparent)"; }}
                >
                  <X size={14} strokeWidth={2.5} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Merge order hint */}
      {validCount >= 2 && (
        <div
          className="gradient-soft-fill mt-4 flex items-center gap-2 rounded-[var(--radius)] border px-4 py-3 text-xs animate-fade-up"
          style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
        >
          <ArrowDown size={14} strokeWidth={2} style={{ color: "var(--accent)", flexShrink: 0 }} aria-hidden="true" />
          Pages will be merged top-to-bottom in the order shown above.
        </div>
      )}

      {/* Error banner */}
      {globalError && (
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
          {globalError}
        </div>
      )}

      {/* Success banner */}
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
          merged.pdf downloaded successfully!
        </div>
      )}

      {/* Merge button */}
      <div className="mt-6 animate-fade-up animate-delay-200">
        <Button
          variant="primary"
          size="lg"
          loading={processing}
          disabled={!canMerge}
          onClick={handleMerge}
          className="w-full sm:w-auto"
          aria-label={`Merge ${validCount} PDFs`}
        >
          <Combine size={17} strokeWidth={2} aria-hidden="true" />
          {processing ? "Merging…" : `Merge ${validCount >= 2 ? validCount : ""} PDFs`}
        </Button>
        {validCount < 2 && entries.length > 0 && (
          <p className="mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
            Add at least 2 valid PDFs to merge.
          </p>
        )}
        {entries.length === 0 && (
          <p className="mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
            Drop some PDFs above to get started.
          </p>
        )}
      </div>

      {/* Explainer */}
      <section
        className="mt-12 rounded-[var(--radius-lg)] border p-6"
        style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-elevated)" }}
      >
        <h2
          className="mb-4 text-base font-bold"
          style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
        >
          How to merge PDFs
        </h2>
        <ol className="space-y-3 text-sm" style={{ color: "var(--text-muted)" }}>
          {[
            { n: 1, text: "Drop two or more PDF files into the upload zone above — or click it to browse your device." },
            { n: 2, text: "Drag the file cards up or down to set the page order you want in the final document." },
            { n: 3, text: "Click Merge PDFs. The combined file downloads to your device instantly." },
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
          Everything runs inside your browser — no file is ever sent to a server. This makes it safe for contracts, medical records, or any sensitive document.
        </div>
        <p className="mt-4 text-xs" style={{ color: "var(--text-muted)" }}>
          <strong style={{ color: "var(--text)" }}>Tip:</strong> If a PDF is password-protected, remove the password first using the{" "}
          <a href="/protect-pdf" style={{ color: "var(--accent)" }}>Protect PDF</a> tool.
        </p>
      </section>
    </div>
  );
}
