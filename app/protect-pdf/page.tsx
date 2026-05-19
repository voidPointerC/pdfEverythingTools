import type { Metadata } from "next";
import ProtectPdfLoader from "./ProtectPdfLoader";

export const metadata: Metadata = {
  title: "Unlock PDF — Remove PDF Password Free Online",
  description:
    "Remove a password from a PDF you own. Enter the current password and download an unlocked copy. 100% browser-based — nothing uploaded.",
};

export default function ProtectPdfPage() {
  return <ProtectPdfLoader />;
}
