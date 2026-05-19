"use client";

import dynamic from "next/dynamic";

const OrganizePdfClient = dynamic(() => import("./OrganizePdfClient"), { ssr: false });

export default OrganizePdfClient;
