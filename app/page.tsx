import type { Metadata } from "next";
import Card from "@/components/Card";
import PrivacyBadge from "@/components/PrivacyBadge";
import {
  Combine,
  Scissors,
  Minimize2,
  LayoutGrid,
  Image,
  Lock,
  ShieldCheck,
  Zap,
  Gift,
} from "lucide-react";

export const metadata: Metadata = {
  title: "PDF Tools — Free Browser-Based PDF Utilities",
  description:
    "Merge, split, compress, organize, convert, and protect PDFs — entirely in your browser. No uploads, no accounts, 100% private.",
};

const S = { size: 22, strokeWidth: 1.75 } as const;

const tools = [
  {
    href: "/merge-pdf",
    title: "Merge PDF",
    icon: <Combine {...S} aria-hidden="true" />,
    description: "Combine multiple PDF files into one document in your chosen order.",
  },
  {
    href: "/split-pdf",
    title: "Split PDF",
    icon: <Scissors {...S} aria-hidden="true" />,
    description: "Extract pages or split a PDF into multiple files by page range.",
  },
  {
    href: "/compress-pdf",
    title: "Compress PDF",
    icon: <Minimize2 {...S} aria-hidden="true" />,
    description: "Reduce PDF file size by optimizing images and stripping metadata.",
  },
  {
    href: "/organize-pdf",
    title: "Organize PDF",
    icon: <LayoutGrid {...S} aria-hidden="true" />,
    description: "Reorder, rotate, or delete pages — then export the rearranged PDF.",
  },
  {
    href: "/pdf-to-jpg",
    title: "PDF to JPG",
    icon: <Image {...S} aria-hidden="true" />,
    description: "Convert each PDF page to a high-quality JPG or PNG image.",
  },
  {
    href: "/protect-pdf",
    title: "Protect PDF",
    icon: <Lock {...S} aria-hidden="true" />,
    description: "Add a password to secure your PDF, or remove an existing one.",
  },
];

const trust = [
  {
    Icon: ShieldCheck,
    title: "100% Private",
    body: "Files are processed locally using WebAssembly. Nothing is ever sent to a server.",
  },
  {
    Icon: Zap,
    title: "Instant Processing",
    body: "No uploads, no queue — PDF processing starts the moment you select your files.",
  },
  {
    Icon: Gift,
    title: "Always Free",
    body: "No subscriptions, no watermarks, no size limits hidden behind a paywall.",
  },
];

export default function HomePage() {
  return (
    <>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden border-b" style={{ borderColor: "var(--border)" }}>
        {/* Multi-layer gradient background */}
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
          style={{
            background: `
              radial-gradient(ellipse 100% 80% at 20% -20%, rgba(5,150,105,0.18) 0%, transparent 60%),
              radial-gradient(ellipse 80% 60% at 80% 120%, rgba(8,145,178,0.15) 0%, transparent 55%),
              radial-gradient(ellipse 60% 50% at 50% 50%, rgba(139,92,246,0.06) 0%, transparent 70%)
            `,
          }}
        />

        {/* Floating decorative blobs */}
        <div
          className="gradient-fill animate-float pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full opacity-20"
          aria-hidden="true"
          style={{ filter: "blur(48px)", animationDelay: "0s" }}
        />
        <div
          className="gradient-fill animate-float pointer-events-none absolute -bottom-8 left-1/4 h-48 w-48 rounded-full opacity-15"
          aria-hidden="true"
          style={{ filter: "blur(40px)", animationDelay: "2s" }}
        />

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
          <div className="max-w-2xl">
            <div className="animate-fade-up">
              <PrivacyBadge />
            </div>

            <h1
              className="animate-fade-up animate-delay-100 mt-6 text-5xl font-extrabold leading-tight tracking-tight sm:text-6xl lg:text-7xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              <span style={{ color: "var(--text)" }}>PDF tools that</span>
              <br />
              <span className="gradient-text">respect you.</span>
            </h1>

            <p
              className="animate-fade-up animate-delay-200 mt-5 text-lg leading-relaxed"
              style={{ color: "var(--text-muted)" }}
            >
              Six powerful PDF utilities, running entirely in your browser. Your files never leave your device — no uploads, no accounts, no tracking.
            </p>

            <div className="animate-fade-up animate-delay-300 mt-8 flex flex-wrap gap-3">
              <a
                href="/merge-pdf"
                className="btn-gradient inline-flex h-12 items-center gap-2 rounded-[var(--radius-full)] px-6 text-sm font-semibold"
              >
                Get started free
              </a>
              <a
                href="#tools"
                className="inline-flex h-12 items-center gap-2 rounded-[var(--radius-full)] border px-6 text-sm font-semibold transition-all duration-150 hover:border-[var(--accent)] hover:text-[var(--accent)]"
                style={{ borderColor: "var(--border-strong)", color: "var(--text)", backgroundColor: "var(--bg-elevated)" }}
              >
                Browse tools
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Tool grid ── */}
      <section
        id="tools"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mb-10">
          <p
            className="mb-2 text-xs font-bold uppercase tracking-widest"
            style={{ color: "var(--accent)" }}
          >
            All tools
          </p>
          <h2
            className="text-2xl font-extrabold tracking-tight"
            style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
          >
            Everything you need for PDFs
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool, i) => (
            <Card
              key={tool.href}
              href={tool.href}
              icon={tool.icon}
              title={tool.title}
              description={tool.description}
              delay={i * 70}
            />
          ))}
        </div>
      </section>

      {/* ── Trust strip ── */}
      <section
        className="gradient-soft-fill border-y"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-3">
            {trust.map(({ Icon, title, body }) => (
              <div key={title} className="flex gap-4">
                <div
                  className="gradient-fill flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[var(--radius)]"
                  style={{ color: "#fff" }}
                >
                  <Icon size={18} strokeWidth={2} aria-hidden="true" />
                </div>
                <div>
                  <h3
                    className="mb-1 text-sm font-bold"
                    style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
                  >
                    {title}
                  </h3>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                    {body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
