import type { Metadata } from "next";
import PdfToJpgLoader from "./PdfToJpgLoader";

export const metadata: Metadata = {
  title: "PDF to JPG — Convert PDF Pages to Images Free Online",
  description:
    "Convert every page of a PDF to a high-quality JPG or PNG image. Choose Standard, High, or Ultra resolution. 100% browser-based — nothing uploaded.",
};

export default function PdfToJpgPage() {
  return <PdfToJpgLoader />;
}
