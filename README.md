# Kakemiru Legal Documents

Static GitHub Pages site for Kakemiru legal documents.

The application sources are authoritative:

- Japanese: `kakemiru_app/packages/shared/src/constants/legal-documents.ts`
- English: `kakemiru_app/packages/shared/src/constants/legal-documents.en.ts`

## Update

With `kakemiru_app` checked out next to this repository:

```bash
npm run sync
npm run build
npm run verify
```

`data/legal-documents.json` is generated from the TypeScript application sources. The
HTML files are generated from that data and contain the full document text without
requiring JavaScript.
