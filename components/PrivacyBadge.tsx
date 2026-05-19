import { ShieldCheck } from "lucide-react";

export default function PrivacyBadge() {
  return (
    <div
      className="inline-flex items-center overflow-hidden rounded-full text-xs font-semibold"
      style={{ boxShadow: "var(--shadow)" }}
    >
      {/* Left: gradient fill */}
      <div className="gradient-fill flex items-center gap-1.5 px-3 py-1.5" style={{ color: "#fff" }}>
        <ShieldCheck size={12} strokeWidth={2.5} aria-hidden="true" />
        <span>Private</span>
      </div>

      {/* Divider */}
      <div style={{ width: 1, alignSelf: "stretch", background: "rgba(255,255,255,0.3)" }} aria-hidden="true" />

      {/* Right: soft background */}
      <div
        className="gradient-soft-fill px-3 py-1.5"
        style={{ color: "var(--accent)" }}
      >
        Files never leave your device
      </div>
    </div>
  );
}
