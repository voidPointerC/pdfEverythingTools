import type { Metadata } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Analytics } from "@vercel/analytics/next";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
});

const ibmPlex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PDF Tools — Free Browser-Based PDF Utilities",
    template: "%s | PDF Tools",
  },
  description:
    "Free online PDF tools that run entirely in your browser. Merge, split, compress, organize, convert, and protect PDFs — no uploads, no servers, 100% private.",
  robots: { index: true, follow: true },
};

/* ── No-flash theme script ── */
const themeScript = `
(function(){try{
  var t=localStorage.getItem('theme');
  var d=document.documentElement;
  if(t==='dark'||(t===null&&window.matchMedia('(prefers-color-scheme: dark)').matches)){
    d.setAttribute('data-theme','dark');
  }else{
    d.setAttribute('data-theme','light');
  }
}catch(e){}})();
`.trim();

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${bricolage.variable} ${ibmPlex.variable}`}
    >
      <head>
        {/* Runs before first paint — prevents flash of wrong theme */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
