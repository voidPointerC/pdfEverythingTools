"use client";

import { UploadCloud } from "lucide-react";
import { useCallback, useRef, useState } from "react";

interface DropZoneProps {
  accept: string;
  multiple?: boolean;
  onFilesSelected: (files: File[]) => void;
  label?: string;
  sublabel?: string;
  disabled?: boolean;
}

export default function DropZone({
  accept,
  multiple = false,
  onFilesSelected,
  label,
  sublabel,
  disabled = false,
}: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const arr = Array.from(files);
      onFilesSelected(multiple ? arr : [arr[0]]);
    },
    [multiple, onFilesSelected]
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (disabled) return;
      handleFiles(e.dataTransfer.files);
    },
    [disabled, handleFiles]
  );

  const onClick = useCallback(() => {
    if (!disabled) inputRef.current?.click();
  }, [disabled]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!disabled) inputRef.current?.click();
      }
    },
    [disabled]
  );

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={label ?? `Drop ${multiple ? "files" : "a file"} here or click to browse`}
      aria-disabled={disabled}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className="relative flex flex-col items-center justify-center gap-4 p-12 text-center select-none transition-all duration-200"
      style={{
        border: `2px dashed ${isDragging ? "var(--accent)" : "var(--border-strong)"}`,
        background: isDragging ? "var(--gradient-soft)" : "var(--bg-subtle)",
        borderRadius: "var(--radius-lg)",
        cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.6 : 1,
        boxShadow: isDragging ? "var(--shadow-accent)" : "none",
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => handleFiles(e.target.files)}
      />

      {/* Icon with gradient background bubble */}
      <div
        className="flex h-16 w-16 items-center justify-center rounded-[var(--radius-lg)] transition-all duration-200"
        style={{
          background: isDragging ? "var(--gradient)" : "var(--gradient-soft)",
          color: isDragging ? "#fff" : "var(--accent)",
          boxShadow: isDragging ? "var(--shadow-accent)" : "none",
        }}
      >
        <UploadCloud size={28} strokeWidth={1.75} aria-hidden="true" />
      </div>

      <div>
        <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>
          {isDragging ? "Release to upload" : (label ?? `Drop ${multiple ? "PDFs" : "a PDF"} here`)}
        </p>
        <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
          {sublabel ?? (
            <>
              or{" "}
              <span className="font-semibold" style={{ color: "var(--accent)" }}>
                browse files
              </span>{" "}
              from your device
            </>
          )}
        </p>
      </div>
    </div>
  );
}
