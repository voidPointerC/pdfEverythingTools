"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Combine,
  Scissors,
  Minimize2,
  LayoutGrid,
  Image,
  Lock,
  ChevronDown,
  Sun,
  Moon,
  FileText,
} from "lucide-react";

const tools = [
  { href: "/merge-pdf",    label: "Merge PDF",    icon: Combine    },
  { href: "/split-pdf",    label: "Split PDF",    icon: Scissors   },
  { href: "/compress-pdf", label: "Compress PDF", icon: Minimize2  },
  { href: "/organize-pdf", label: "Organize PDF", icon: LayoutGrid },
  { href: "/pdf-to-jpg",   label: "PDF to JPG",   icon: Image      },
  { href: "/protect-pdf",  label: "Protect PDF",  icon: Lock       },
];

export default function Header() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme") as "light" | "dark";
    setTheme(current ?? "light");
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  };

  return (
    <header
      className="sticky top-0 z-50 border-b"
      style={{
        backgroundColor: "var(--bg-elevated)",
        borderColor: "var(--border)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
      }}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 text-sm font-bold transition-opacity hover:opacity-80"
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

        <div className="flex items-center gap-2">
          {/* Tools dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              onClick={() => setDropdownOpen((o) => !o)}
              aria-expanded={dropdownOpen}
              aria-haspopup="true"
              aria-label="Browse tools"
              className="flex items-center gap-1.5 rounded-[var(--radius-full)] border px-3.5 py-1.5 text-xs font-semibold transition-all duration-150"
              style={{
                borderColor: dropdownOpen ? "var(--accent)" : "var(--border)",
                color: dropdownOpen ? "var(--accent)" : "var(--text-muted)",
                background: dropdownOpen ? "var(--gradient-soft)" : "transparent",
              }}
            >
              All Tools
              <ChevronDown
                size={12}
                strokeWidth={2.5}
                className={`transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                aria-label="PDF tools"
                className="absolute right-0 top-full mt-2 min-w-52 rounded-[var(--radius-lg)] border py-2"
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  borderColor: "var(--border)",
                  boxShadow: "var(--shadow-lg)",
                }}
              >
                {tools.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <Link
                      key={tool.href}
                      href={tool.href}
                      role="menuitem"
                      onClick={() => setDropdownOpen(false)}
                      className="group flex items-center gap-3 px-4 py-2.5 text-sm transition-all duration-100"
                      style={{ color: "var(--text)" }}
                      onMouseEnter={(e) => {
                        const row = e.currentTarget as HTMLElement;
                        row.style.background = "color-mix(in srgb, var(--accent) 9%, transparent)";
                        row.style.color = "var(--accent)";
                        const bubble = row.querySelector<HTMLElement>("span");
                        if (bubble) {
                          const dark = document.documentElement.getAttribute("data-theme") === "dark";
                          bubble.style.background = dark
                            ? "linear-gradient(135deg, #34d399 0%, #22d3ee 100%)"
                            : "linear-gradient(135deg, #059669 0%, #0891b2 100%)";
                          bubble.style.color = "#fff";
                        }
                      }}
                      onMouseLeave={(e) => {
                        const row = e.currentTarget as HTMLElement;
                        row.style.background = "transparent";
                        row.style.color = "var(--text)";
                        const bubble = row.querySelector<HTMLElement>("span");
                        if (bubble) {
                          bubble.style.background = "var(--gradient-soft)";
                          bubble.style.color = "var(--accent)";
                        }
                      }}
                    >
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] transition-all duration-100"
                        style={{
                          background: "var(--gradient-soft)",
                          color: "var(--accent)",
                        }}
                      >
                        <Icon size={13} strokeWidth={2} aria-hidden="true" />
                      </span>
                      {tool.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-full)] border transition-all duration-150"
            style={{
              borderColor: "var(--border)",
              color: "var(--text-muted)",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "var(--gradient-soft)";
              (e.currentTarget as HTMLButtonElement).style.color = "var(--accent)";
              (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--accent)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "transparent";
              (e.currentTarget as HTMLButtonElement).style.color = "var(--text-muted)";
              (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border)";
            }}
          >
            {theme === "light"
              ? <Moon size={15} strokeWidth={2} aria-hidden="true" />
              : <Sun  size={15} strokeWidth={2} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
