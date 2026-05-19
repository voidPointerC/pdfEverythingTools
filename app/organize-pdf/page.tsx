import type { Metadata } from "next";
import OrganizePdfLoader from "./OrganizePdfLoader";

export const metadata: Metadata = {
  title: "Organize PDF — Reorder, Rotate & Delete Pages Online Free",
  description:
    "Drag to reorder pages, rotate them, or delete unwanted pages — then export your reorganized PDF. 100% browser-based, nothing uploaded.",
};

export default function OrganizePdfPage() {
  return <OrganizePdfLoader />;
}
