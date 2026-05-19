"use client";

import { useState, useCallback, useRef } from "react";
import * as pdfjs from "pdfjs-dist";
import { PDFDocument, degrees } from "pdf-lib";
import { saveAs } from "file-saver";
import {
  GripVertical,
  RotateCw,
  Trash2,
  FileText,
  AlertCircle,
  CheckCircle2,
  LayoutGrid,
} from "lucide-react";
import DropZone from "@/components/DropZone";
import Button from "@/components/Button";
import PrivacyBadge from "@/components/PrivacyBadge";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

interface PageEntry {
  id: string;
  sourceIndex: number;
  rotation: number;
  thumbnail: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function renderThumbnail(pdfPage: pdfjs.PDFPageProxy, rotation: number): Promise<string> {
  const viewport = pdfPage.getViewport({ scale: 0.25, rotation });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await pdfPage.render({ canvas, viewport }).promise;
  return canvas.toDataURL("image/jpeg", 0.7);
}

export default function OrganizePdfClient() {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageEntry[]>([]);
  const [loadingThumbnails, setLoadingThumbnails] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const dragItem = useRef<number | null>(null);
  const dragOver = useRef<number | null>(null);
  /* Keep the loaded pdfjs doc alive so we can re-render thumbnails after rotate */
  const pdfjsDocRef = useRef<pdfjs.PDFDocumentProxy | null>(null);

  const onFileSelected = useCallback(async (files: File[]) => {
    setError(null);
    setSuccess(null);
    setPages([]);
    const f = files[0];
    if (!f) return;

    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setError("Please upload a valid PDF file.");
      return;
    }

    setLoadingThumbnails(true);
    try {
      const bytes = await f.arrayBuffer();
      /* Keep a separate copy for pdfjs (it detaches the buffer it receives) */
      const pdfjsDoc = await pdfjs.getDocument({ data: bytes.slice(0) }).promise;
      pdfjsDocRef.current = pdfjsDoc;

      const entries: PageEntry[] = [];
      for (let i = 1; i <= pdfjsDoc.numPages; i++) {
        const page = await pdfjsDoc.getPage(i);
        const thumbnail = await renderThumbnail(page, 0);
        entries.push({ id: `${i}-${Math.random()}`, sourceIndex: i - 1, rotation: 0, thumbnail });
      }
      setFile(f);
      setPages(entries);
    } catch {
      setError("Could not read this file. It may be corrupt or password-protected.");
    } finally {
      setLoadingThumbnails(false);
    }
  }, []);

  /* Rotate a page and re-render its thumbnail */
  const rotatePage = useCallback(async (id: string) => {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, rotation: (p.rotation + 90) % 360 } : p))
    );
    /* Re-render the thumbnail at the new rotation */
    if (!pdfjsDocRef.current) return;
    setPages((prev) => {
      const entry = prev.find((p) => p.id === id);
      if (!entry) return prev;
      const newRot = (entry.rotation + 90) % 360;
      pdfjsDocRef.current!.getPage(entry.sourceIndex + 1).then((page) => {
        renderThumbnail(page, newRot).then((thumbnail) => {
          setPages((cur) =>
            cur.map((p) => (p.id === id ? { ...p, thumbnail, rotation: newRot } : p))
          );
        });
      });
      return prev;
    });
  }, []);

  const deletePage = useCallback((id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id));
    setSuccess(null);
  }, []);

  /* Drag-to-reorder */
  const onDragStart = (i: number) => { dragItem.current = i; };
  const onDragEnter = (i: number) => { dragOver.current = i; };
  const onDragEnd = () => {
    if (dragItem.current === null || dragOver.current === null) return;
    if (dragItem.current === dragOver.current) { dragItem.current = dragOver.current = null; return; }
    const reordered = [...pages];
    const [moved] = reordered.splice(dragItem.current, 1);
    reordered.splice(dragOver.current, 0, moved);
    setPages(reordered);
    dragItem.current = dragOver.current = null;
  };

  const handleExport = async () => {
    if (!file || pages.length === 0) return;
    setProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      const sourceBytes = await file.arrayBuffer();
      const sourceDoc = await PDFDocument.load(sourceBytes);
      const outDoc = await PDFDocument.create();

      for (const entry of pages) {
        const [copied] = await outDoc.copyPages(sourceDoc, [entry.sourceIndex]);
        if (entry.rotation !== 0) {
          const existing = copied.getRotation().angle;
          copied.setRotation(degrees((existing + entry.rotation) % 360));
        }
        outDoc.addPage(copied);
      }

      const pdfBytes = await outDoc.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      saveAs(new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" }), `${baseName}-organized.pdf`);
      setSuccess(`Downloaded ${baseName}-organized.pdf (${pages.length} pages)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  const canExport = pages.length > 0 && !processing && !loadingThumbnails;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      {/* Page header */}
      <div className="mb-8 animate-fade-up">
        <PrivacyBadge />
        <h1
          className="mt-5 text-4xl font-extrabold tracking-tight"
          style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
        >
          Organize <span className="gradient-text">PDF</span>
        </h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>
          Drag pages to reorder, rotate them, or delete the ones you don't need.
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
              ? `${pages.length} page${pages.length !== 1 ? "s" : ""} · ${formatBytes(file.size)} · click to replace`
              : undefined
          }
          disabled={loadingThumbnails}
        />
      </div>

      {/* Loading thumbnails */}
      {loadingThumbnails && (
        <div className="mt-6 flex items-center gap-3 text-sm animate-fade-up" style={{ color: "var(--text-muted)" }}>
          <div
            className="h-4 w-4 animate-spin rounded-full border-2"
            style={{ borderColor: "var(--border-strong)", borderTopColor: "var(--accent)" }}
            aria-hidden="true"
          />
          Rendering page thumbnails…
        </div>
      )}

      {/* Thumbnail grid */}
      {pages.length > 0 && !loadingThumbnails && (
        <div className="mt-6 animate-fade-up">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              {pages.length} page{pages.length !== 1 ? "s" : ""} · drag to reorder
            </p>
            <button
              onClick={() => { setPages([]); setFile(null); setSuccess(null); setError(null); }}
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

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {pages.map((entry, i) => (
              <div
                key={entry.id}
                draggable
                onDragStart={() => onDragStart(i)}
                onDragEnter={() => onDragEnter(i)}
                onDragEnd={onDragEnd}
                onDragOver={(e) => e.preventDefault()}
                className="group relative flex flex-col overflow-hidden rounded-[var(--radius)] border transition-all duration-150"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border)",
                  boxShadow: "var(--shadow-sm)",
                  cursor: "grab",
                }}
              >
                {/* Drag handle + page number row */}
                <div
                  className="flex items-center justify-between px-2 py-1.5 text-xs"
                  style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--border)" }}
                >
                  <GripVertical size={12} strokeWidth={2} aria-hidden="true" />
                  <span className="font-semibold">{i + 1}</span>
                  <span style={{ width: 12 }} />
                </div>

                {/* Thumbnail */}
                <div className="flex items-center justify-center bg-white p-1" style={{ minHeight: 100 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={entry.thumbnail}
                    alt={`Page ${i + 1}`}
                    className="h-auto w-full object-contain"
                    style={{ display: "block" }}
                  />
                </div>

                {/* Controls */}
                <div
                  className="flex items-center justify-between px-2 py-1.5"
                  style={{ borderTop: "1px solid var(--border)" }}
                >
                  <button
                    onClick={() => rotatePage(entry.id)}
                    aria-label={`Rotate page ${i + 1}`}
                    title="Rotate 90°"
                    className="flex h-6 w-6 items-center justify-center rounded transition-all duration-150"
                    style={{ color: "var(--text-muted)" }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = "var(--accent)"; (e.currentTarget as HTMLButtonElement).style.background = "var(--bg-subtle)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = "var(--text-muted)"; (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
                  >
                    <RotateCw size={13} strokeWidth={2.5} aria-hidden="true" />
                  </button>

                  {entry.rotation > 0 && (
                    <span className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                      {entry.rotation}°
                    </span>
                  )}

                  <button
                    onClick={() => deletePage(entry.id)}
                    aria-label={`Delete page ${i + 1}`}
                    title="Delete page"
                    className="flex h-6 w-6 items-center justify-center rounded transition-all duration-150"
                    style={{ color: "var(--danger)", background: "color-mix(in srgb, var(--danger) 10%, transparent)" }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "color-mix(in srgb, var(--danger) 18%, transparent)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "color-mix(in srgb, var(--danger) 10%, transparent)"; }}
                  >
                    <Trash2 size={13} strokeWidth={2.5} aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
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

      {/* Export button */}
      <div className="mt-6 animate-fade-up animate-delay-200">
        <Button
          variant="primary"
          size="lg"
          loading={processing}
          disabled={!canExport}
          onClick={handleExport}
          className="w-full sm:w-auto"
        >
          <LayoutGrid size={17} strokeWidth={2} aria-hidden="true" />
          {processing ? "Exporting…" : `Export PDF${pages.length > 0 ? ` (${pages.length} pages)` : ""}`}
        </Button>
        {!file && (
          <p className="mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
            Upload a PDF above to get started.
          </p>
        )}
        {file && pages.length === 0 && !loadingThumbnails && (
          <p className="mt-2 text-xs" style={{ color: "var(--text-muted)" }}>
            All pages deleted — add at least one page or upload a new file.
          </p>
        )}
      </div>

      {/* File info */}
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
              {pages.length} of {pages.length} pages · {formatBytes(file.size)}
            </p>
          </div>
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
          How to organize a PDF
        </h2>
        <ol className="space-y-3 text-sm" style={{ color: "var(--text-muted)" }}>
          {[
            { n: 1, text: "Drop your PDF into the upload zone — thumbnails of every page will appear." },
            { n: 2, text: "Drag page cards to reorder them. The number in the corner shows the new position." },
            { n: 3, text: "Click the rotate button (↻) to rotate a page by 90° clockwise. Click again to keep rotating." },
            { n: 4, text: "Click the delete button (🗑) to remove any page you don't want." },
            { n: 5, text: "Click Export PDF when you're happy with the arrangement — the reorganized file downloads instantly." },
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
          All processing runs in your browser — your PDF is never sent to any server.
        </div>
      </section>
    </div>
  );
}
