"use client";

import dynamic from "next/dynamic";

const CompressPdfClient = dynamic(() => import("./CompressPdfClient"), { ssr: false });

export default CompressPdfClient;
