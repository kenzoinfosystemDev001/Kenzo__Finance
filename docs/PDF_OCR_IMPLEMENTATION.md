# PDF OCR Implementation

Branch: `updates`
Status: **Implemented and tested with real generated PDFs.** Not yet tested with real business documents, and not yet deployed.

## What it does

Vendor OCR now accepts PDFs with every configured provider (`stub`, `tesseract`, `google-vision`). Each PDF is read page by page:

- **Pages with a text layer** (selectable text): the text is read directly, with line breaks kept. No OCR is needed.
- **Scanned pages** (images only): the scanned image is taken from the file and sent to the provider. The original pixels are used, not a re-render.
- **Small scans** are enlarged to at least 2000 px wide before OCR, and tagged 300 DPI.
- **Page limit:** the first 5 pages are read. The review note says how many pages were skipped.
- **Merge:** each field takes its value from the first page that has one. The reviewer can change any value before saving.

## Files

- `backend/src/ocr/pdf-pages.ts`: reads PDF pages (text or scan image). Uses `pdfjs-dist` 5 and `sharp`.
- `backend/src/ocr/pdf-ocr.provider.ts`: wraps any provider so it accepts PDFs, and merges page results.
- `backend/src/ocr/ocr.module.ts`: every provider is wrapped with `PdfAwareOcrProvider`.
- `backend/src/ocr/pdf-ocr.provider.spec.ts`: Jest tests for routing and merging (the PDF reader is mocked).
- `backend/scripts/verify-pdf-ocr.ts`: real-file checks (see below).
- `backend/package.json`: adds `pdfjs-dist` and `@napi-rs/canvas`.
- `package-lock.json`: lockfile for the packages above.

`@napi-rs/canvas` is installed but not used by the PDF reader. Drawing scans onto a canvas crashed the process in this environment, so scanned images are read from the file instead. The package is still a dependency; remove it if it is not needed elsewhere.

## Verification

Run from `backend`:

```
npx ts-node --transpile-only scripts/verify-pdf-ocr.ts
```

Results on the generated samples:

| Check | Result |
|---|---|
| Text PDF: one page, read from the text layer | PASS |
| Text PDF: GSTIN in the text | PASS |
| Scanned PDF: image taken from the file (2480×1240) | PASS |
| 7-page PDF: only the first 5 pages read | PASS |
| Damaged file: rejected with a clear error | PASS |
| Stub provider, text PDF: fills the GSTIN | PASS |
| Tesseract, scanned PDF: fills the business name (1.5 s) | PASS |
| Tesseract, scanned PDF: fills the email | PASS |
| Tesseract, scanned PDF: GSTIN | Not read (see limits) |

Jest: 35 suites, 348 tests pass (`npx jest` in `backend`).

## Known limits

- **Character errors in identifiers.** Tesseract misread `27AAPFU0939F1ZV` as `27AAPFUQ939F12V` on the sample scan. The GSTIN check digit then fails and the value is left empty. Values are not guessed or corrected silently, so they must be entered by hand in this case.
- **Only the first embedded image per page is considered if the page has several images** (the largest is used). Most scans are one image per page.
- **Pages with vector-drawn text and no image** are not read. Scanned documents normally contain an image.
- **Accuracy on real documents** (skewed, low-quality, handwritten, stamps) is not measured. Test with real samples before relying on it.
- **Page limit** is 5. Longer documents need the remaining pages entered by hand.
- **Node version:** `pdfjs-dist` 5 is built for Node 20 and 22. The project's `.nvmrc` is 20, which matches.

## Deployment notes

- Render installs the new packages from the lockfile during the normal build. No system tools are needed.
- `sharp` is already used by the backend, so no new native dependency is introduced by the PDF reader.
- Test a PDF on the Render deployment after deploying, since this machine is not the production environment.
- Memory: PDF processing is per page, and large scans are enlarged to about 2000 px, not larger. Watch the Render memory graph while testing with 5-page scans.
