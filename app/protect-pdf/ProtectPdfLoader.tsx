"use client";

import dynamic from "next/dynamic";

const ProtectPdfClient = dynamic(() => import("./ProtectPdfClient"), { ssr: false });

export default ProtectPdfClient;
