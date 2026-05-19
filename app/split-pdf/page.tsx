import type { Metadata } from "next";
import SplitPdfClient from "./SplitPdfClient";

export const metadata: Metadata = {
  title: "Split PDF — Extract Pages Online Free",
  description:
    "Split a PDF into multiple files by page range or extract every page separately. 100% browser-based — nothing is uploaded.",
};

export default function SplitPdfPage() {
  return <SplitPdfClient />;
}
