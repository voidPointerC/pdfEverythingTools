import type { Metadata } from "next";
import MergePdfClient from "./MergePdfClient";

export const metadata: Metadata = {
  title: "Merge PDF — Combine PDFs Online Free",
  description:
    "Merge multiple PDF files into one document in your chosen order. Runs entirely in your browser — files never leave your device.",
};

export default function MergePdfPage() {
  return <MergePdfClient />;
}
