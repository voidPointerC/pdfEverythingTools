"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface CardProps {
  href: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  delay?: number;
}

export default function Card({ href, icon, title, description, delay = 0 }: CardProps) {
  return (
    <Link
      href={href}
      className="card-gradient-hover group block rounded-[var(--radius-lg)] border p-6 animate-fade-up"
      style={{
        backgroundColor: "var(--bg-elevated)",
        borderColor: "var(--border)",
        boxShadow: "var(--shadow-sm)",
        animationDelay: `${delay}ms`,
      }}
    >
      {/* Icon bubble */}
      <div
        className="card-icon mb-5 flex h-12 w-12 items-center justify-center rounded-[var(--radius)] transition-all duration-200 group-hover:scale-110"
        style={{
          background: "var(--gradient-soft)",
          color: "var(--accent)",
        }}
      >
        {icon}
      </div>

      <h2
        className="mb-2 text-base font-bold tracking-tight"
        style={{ color: "var(--text)", fontFamily: "var(--font-display)" }}
      >
        {title}
      </h2>
      <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
        {description}
      </p>

      <div
        className="mt-5 flex items-center gap-1.5 text-xs font-semibold transition-all duration-150 group-hover:gap-2.5"
        style={{ color: "var(--accent)" }}
      >
        Open tool
        <ArrowRight size={12} strokeWidth={2.5} aria-hidden="true" />
      </div>
    </Link>
  );
}
