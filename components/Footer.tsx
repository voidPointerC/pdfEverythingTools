import Link from "next/link";
import { FileText } from "lucide-react";

const tools = [
  { href: "/merge-pdf",    label: "Merge PDF"    },
  { href: "/split-pdf",    label: "Split PDF"    },
  { href: "/compress-pdf", label: "Compress PDF" },
  { href: "/organize-pdf", label: "Organize PDF" },
  { href: "/pdf-to-jpg",   label: "PDF to JPG"   },
  { href: "/protect-pdf",  label: "Protect PDF"  },
];

export default function Footer() {
  return (
    <footer
      className="mt-auto border-t"
      style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-elevated)" }}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          {/* Brand */}
          <div className="flex-shrink-0">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-sm font-bold"
              style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
            >
              <span
                className="gradient-fill flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)]"
                aria-hidden="true"
              >
                <FileText size={16} color="#fff" strokeWidth={2} />
              </span>
              PDF Tools
            </Link>
            <p className="mt-2 max-w-xs text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
              Free, private PDF utilities. All processing happens in your browser — no uploads, no tracking.
            </p>
          </div>

          {/* Links */}
          <nav aria-label="Tool links">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              Tools
            </p>
            <ul className="grid grid-cols-2 gap-x-8 gap-y-2">
              {tools.map((tool) => (
                <li key={tool.href}>
                  <Link
                    href={tool.href}
                    className="text-xs transition-colors duration-150 hover:text-[var(--accent)]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {tool.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div
          className="mt-8 border-t pt-6 text-xs"
          style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
        >
          © {new Date().getFullYear()} PDF Tools — No files ever leave your browser.
        </div>
      </div>
    </footer>
  );
}
