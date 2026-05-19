import type { Metadata } from "next";
import CompressPdfLoader from "./CompressPdfLoader";

export const metadata: Metadata = {
  title: "Compress PDF — Reduce PDF File Size Online Free",
  description:
    "Reduce your PDF file size by optimizing embedded images. Choose Screen, Balanced, or High Quality. 100% browser-based — nothing is uploaded.",
};

export default function CompressPdfPage() {
  return <CompressPdfLoader />;
}
