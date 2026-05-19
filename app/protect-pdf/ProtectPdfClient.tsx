"use client";

import { useState, useCallback } from "react";
import * as pdfjs from "pdfjs-dist";
/* @cantoo/pdf-lib is a fork of pdf-lib with encryption support */
import { PDFDocument } from "@cantoo/pdf-lib";
import { saveAs } from "file-saver";
import {
  Lock,
  LockOpen,
  Eye,
  EyeOff,
  FileText,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import DropZone from "@/components/DropZone";
import Button from "@/components/Button";
import PrivacyBadge from "@/components/PrivacyBadge";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

type Mode = "lock" | "unlock";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ProtectPdfClient() {
  const [mode, setMode] = useState<Mode>("lock");
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const onFileSelected = useCallback(async (files: File[]) => {
    setError(null);
    setSuccess(null);
    setPassword("");
    setConfirmPassword("");
    const f = files[0];
    if (!f) return;

    if (f.type !== "application/pdf" && !f.name.toLowerCase().endsWith(".pdf")) {
      setError("Please upload a valid PDF file.");
      return;
    }

    try {
      const bytes = await f.arrayBuffer();
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setPageCount(doc.getPageCount());
      setFile(f);
    } catch {
      setError("Could not read this file. It may be corrupt.");
    }
  }, []);

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setSuccess(null);
    setPassword("");
    setConfirmPassword("");
  };

  /* ── Lock: load PDF, call encrypt(), save ── */
  const handleLock = async () => {
    if (!file) return;
    if (!password) { setError("Enter a password to protect the PDF."); return; }
    if (password !== confirmPassword) { setError("Passwords don't match — check and try again."); return; }
    if (password.length < 4) { setError("Password must be at least 4 characters."); return; }

    setProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      const sourceBytes = await file.arrayBuffer();
      const doc = await PDFDocument.load(sourceBytes);
      /* AES-128 encryption (PDF 1.6+) — userPassword = open password, ownerPassword = permissions password */
      doc.encrypt({ userPassword: password, ownerPassword: password });
      const pdfBytes = await doc.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      saveAs(new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" }), `${baseName}-protected.pdf`);
      setSuccess(`${baseName}-protected.pdf downloaded — password protected.`);
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Encryption failed. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  /* ── Unlock: render each page via pdfjs (with password) and rebuild as a new PDF ── */
  const handleUnlock = async () => {
    if (!file || !password) return;
    setProcessing(true);
    setError(null);
    setSuccess(null);
    setProgress(0);

    try {
      const bytes = await file.arrayBuffer();

      let pdfjsDoc: pdfjs.PDFDocumentProxy;
      try {
        pdfjsDoc = await pdfjs.getDocument({ data: bytes.slice(0), password }).promise;
      } catch (err: unknown) {
        const name = (err as { name?: string }).name ?? "";
        const msg  = err instanceof Error ? err.message : "";
        if (name === "PasswordException" || msg.toLowerCase().includes("password")) {
          setError("Incorrect password — could not decrypt the PDF.");
        } else {
          setError("Could not open this file. Make sure it is a password-protected PDF.");
        }
        return;
      }

      const total = pdfjsDoc.numPages;
      const outDoc = await PDFDocument.create();

      for (let i = 1; i <= total; i++) {
        const page = await pdfjsDoc.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement("canvas");
        canvas.width  = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({ canvas, viewport }).promise;

        const jpegBytes = await new Promise<Uint8Array>((resolve, reject) => {
          canvas.toBlob(
            (b) => {
              if (!b) { reject(new Error("Canvas export failed")); return; }
              b.arrayBuffer().then((ab) => resolve(new Uint8Array(ab)));
            },
            "image/jpeg",
            0.92
          );
        });

        const img = await outDoc.embedJpg(jpegBytes);
        const outPage = outDoc.addPage([viewport.width, viewport.height]);
        outPage.drawImage(img, { x: 0, y: 0, width: viewport.width, height: viewport.height });
        setProgress(Math.round((i / total) * 100));
      }

      const pdfBytes = await outDoc.save();
      const baseName = file.name.replace(/\.pdf$/i, "");
      saveAs(new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" }), `${baseName}-unlocked.pdf`);
      setSuccess(`${baseName}-unlocked.pdf downloaded — password removed.`);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unlock failed. Please try again.");
    } finally {
      setProcessing(false);
      setProgress(0);
    }
  };

  const handleProcess = () => (mode === "lock" ? handleLock() : handleUnlock());

  const canProcess =
    !!file &&
    !processing &&
    password.length > 0 &&
    (mode === "unlock" || confirmPassword.length > 0);

  const passwordsMatch = mode === "lock" ? password === confirmPassword : true;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      {/* Page header */}
      <div className="mb-8 animate-fade-up">
        <PrivacyBadge />
        <h1
          className="mt-5 text-4xl font-extrabold tracking-tight"
          style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
        >
          Protect <span className="gradient-text">PDF</span>
        </h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>
          Add a password to your PDF, or remove one you already know.
        </p>
      </div>

      {/* Mode tabs */}
      <div className="mb-6 animate-fade-up">
        <div
          className="flex rounded-[var(--radius)] border p-1 gap-1"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-subtle)" }}
          role="group"
          aria-label="Protection mode"
        >
          {([
            { id: "lock"   as Mode, Icon: Lock,     label: "Lock PDF"   },
            { id: "unlock" as Mode, Icon: LockOpen, label: "Unlock PDF" },
          ] as const).map(({ id, Icon, label }) => (
            <button
              key={id}
              onClick={() => switchMode(id)}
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
      </div>

      {/* Drop zone */}
      <div className="animate-fade-up animate-delay-100">
        <DropZone
          accept="application/pdf,.pdf"
          multiple={false}
          onFilesSelected={onFileSelected}
          label={file ? file.name : (mode === "lock" ? "Drop a PDF here to protect" : "Drop a password-protected PDF here")}
          sublabel={
            file
              ? `${pageCount} page${pageCount !== 1 ? "s" : ""} · ${formatBytes(file.size)} · click to replace`
              : (mode === "lock" ? "Supports any PDF — we'll add AES-128 password encryption" : "Upload the encrypted PDF you want to unlock")
          }
        />
      </div>

      {/* Password fields */}
      {file && (
        <div className="mt-6 space-y-4 animate-fade-up">
          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-semibold" style={{ color: "var(--text)" }}>
              {mode === "lock" ? "New password" : "Current password"}
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null); }}
                onKeyDown={(e) => { if (e.key === "Enter" && canProcess && passwordsMatch) handleProcess(); }}
                placeholder={mode === "lock" ? "Enter a strong password" : "Enter the PDF's current password"}
                className="w-full rounded-[var(--radius)] border px-4 py-2.5 pr-10 text-sm outline-none transition-all duration-150"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-elevated)", color: "var(--text)" }}
                onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = "var(--accent)"; }}
                onBlur={(e) => { (e.target as HTMLInputElement).style.borderColor = "var(--border)"; }}
                autoComplete={mode === "lock" ? "new-password" : "current-password"}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword
                  ? <EyeOff size={15} strokeWidth={2} aria-hidden="true" />
                  : <Eye    size={15} strokeWidth={2} aria-hidden="true" />}
              </button>
            </div>
          </div>

          {mode === "lock" && (
            <div>
              <label htmlFor="confirm" className="mb-1.5 block text-xs font-semibold" style={{ color: "var(--text)" }}>
                Confirm password
              </label>
              <input
                id="confirm"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); setError(null); }}
                onKeyDown={(e) => { if (e.key === "Enter" && canProcess && passwordsMatch) handleProcess(); }}
                placeholder="Re-enter the password"
                className="w-full rounded-[var(--radius)] border px-4 py-2.5 text-sm outline-none transition-all duration-150"
                style={{
                  borderColor: confirmPassword && !passwordsMatch ? "var(--danger)" : "var(--border)",
                  backgroundColor: "var(--bg-elevated)",
                  color: "var(--text)",
                }}
                onFocus={(e) => { (e.target as HTMLInputElement).style.borderColor = "var(--accent)"; }}
                onBlur={(e) => {
                  (e.target as HTMLInputElement).style.borderColor =
                    confirmPassword && !passwordsMatch ? "var(--danger)" : "var(--border)";
                }}
                autoComplete="new-password"
              />
              {confirmPassword && !passwordsMatch && (
                <p className="mt-1.5 text-xs" style={{ color: "var(--danger)" }}>Passwords don't match</p>
              )}
            </div>
          )}

          {mode === "lock" && (
            <div
              className="gradient-soft-fill flex items-start gap-3 rounded-[var(--radius)] border px-4 py-3 text-sm"
              style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
            >
              <Lock size={14} strokeWidth={2} style={{ color: "var(--accent)", flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <span>The password will be required to open this PDF in any viewer. Store it safely — it cannot be recovered if lost.</span>
            </div>
          )}
        </div>
      )}

      {/* Progress (unlock only) */}
      {processing && mode === "unlock" && (
        <div className="mt-6 animate-fade-up">
          <div className="mb-1.5 flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
            <span>Removing password…</span>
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

      {/* Action button */}
      <div className="mt-6 animate-fade-up animate-delay-200">
        <Button
          variant="primary"
          size="lg"
          loading={processing}
          disabled={!canProcess || !passwordsMatch}
          onClick={handleProcess}
          className="w-full sm:w-auto"
        >
          {mode === "lock"
            ? <Lock     size={17} strokeWidth={2} aria-hidden="true" />
            : <LockOpen size={17} strokeWidth={2} aria-hidden="true" />}
          {processing
            ? (mode === "lock" ? "Locking…"    : "Unlocking…")
            : (mode === "lock" ? "Lock PDF"    : "Unlock PDF")}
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
            onClick={() => { setFile(null); setPageCount(0); setPassword(""); setConfirmPassword(""); setError(null); setSuccess(null); }}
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
          How to lock or unlock a PDF
        </h2>
        <div className="space-y-6">
          <div>
            <h3 className="mb-2 text-sm font-bold" style={{ color: "var(--text)" }}>Adding a password</h3>
            <ol className="space-y-2 text-sm" style={{ color: "var(--text-muted)" }}>
              {[
                "Upload the PDF you want to protect.",
                "Make sure Lock PDF is selected, then enter and confirm your password.",
                "Click Lock PDF — AES-128 encryption is applied and the protected file downloads.",
              ].map((text, i) => (
                <li key={i} className="flex gap-3">
                  <span className="gradient-fill flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold" style={{ color: "#fff" }}>
                    {i + 1}
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="mb-2 text-sm font-bold" style={{ color: "var(--text)" }}>Removing a password</h3>
            <ol className="space-y-2 text-sm" style={{ color: "var(--text-muted)" }}>
              {[
                "Upload the password-protected PDF.",
                "Switch to Unlock PDF and enter the current password.",
                "Click Unlock PDF — the tool decrypts and rebuilds the file; the unlocked copy downloads.",
              ].map((text, i) => (
                <li key={i} className="flex gap-3">
                  <span className="gradient-fill flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold" style={{ color: "#fff" }}>
                    {i + 1}
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div
          className="gradient-soft-fill mt-5 rounded-[var(--radius)] border-l-4 px-4 py-3 text-sm"
          style={{ borderColor: "var(--accent)", color: "var(--text-muted)" }}
        >
          <strong style={{ color: "var(--text)" }}>Your files stay private.</strong>{" "}
          Encryption and decryption happen entirely in your browser — your PDF and password are never sent to a server.
        </div>
        <p className="mt-4 text-xs" style={{ color: "var(--text-muted)" }}>
          <strong style={{ color: "var(--text)" }}>Tip:</strong> If you've forgotten the password, this tool cannot recover it — there is no way to bypass a lost PDF password.
        </p>
      </section>
    </div>
  );
}
