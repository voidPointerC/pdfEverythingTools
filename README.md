# PDF Tools

A fast, privacy-first PDF utility suite that runs entirely in the browser. No uploads, no servers — your files never leave your device.

## Tools

- **Merge PDF** — Combine multiple PDFs into one
- **Split PDF** — Extract pages or split by range
- **Compress PDF** — Reduce file size with quality presets
- **Organize PDF** — Reorder, rotate, and delete pages
- **PDF to JPG** — Convert pages to JPG or PNG images
- **Protect PDF** — Lock with a password or unlock an encrypted PDF

## Stack

- [Next.js](https://nextjs.org) — React framework (static export)
- [pdf-lib](https://pdf-lib.js.org) — PDF manipulation
- [pdfjs-dist](https://github.com/mozilla/pdf.js) — PDF rendering
- [Tailwind CSS](https://tailwindcss.com) — Styling

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Build

```bash
npm run build
```

Static output is generated in the `out/` directory, ready to deploy to any static host.
