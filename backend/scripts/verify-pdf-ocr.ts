/**
 * Real-file check for PDF OCR. Builds sample PDFs (text layer, scanned, long),
 * reads them through the PDF reader and the OCR provider chain, and prints
 * PASS/FAIL for each check. Run from the backend folder:
 *
 *   npx ts-node --transpile-only scripts/verify-pdf-ocr.ts
 *
 * This runs outside Jest on purpose: the native canvas library crashes when
 * loaded inside Jest's sandbox.
 */
import sharp from 'sharp';
import { readPdfPages, PDF_MAX_PAGES, PdfReadError } from '../src/ocr/pdf-pages';
import { PdfAwareOcrProvider, PDF_MIME_TYPE } from '../src/ocr/pdf-ocr.provider';
import { StubOcrProvider } from '../src/ocr/providers/stub-ocr.provider';
import { TesseractOcrProvider } from '../src/ocr/providers/tesseract-ocr.provider';
import type { OcrExtractionResult } from '../src/ocr/ocr-provider.interface';

// pdfkit is CommonJS and has no typings in use here.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const PDFDocument = require('pdfkit');

const SAMPLE_GSTIN = '27AAPFU0939F1ZV';
const SAMPLE_EMAIL = 'sales@acme.example';

function buildPdf(pageCount: number, drawPage: (doc: any, index: number) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    for (let index = 0; index < pageCount; index += 1) {
      if (index > 0) doc.addPage();
      drawPage(doc, index);
    }
    doc.end();
  });
}

function textPdf(pageCount = 1): Promise<Buffer> {
  return buildPdf(pageCount, (doc) => {
    doc.fontSize(18);
    doc.text('Acme Components Pvt Ltd');
    doc.text(`GSTIN: ${SAMPLE_GSTIN}`);
    doc.text(`Email: ${SAMPLE_EMAIL}`);
    doc.text('Phone: +91 98765 43210');
    doc.text('Invoice No: INV-2026-0456');
  });
}

async function scannedPdf(): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1240" height="620"><rect width="100%" height="100%" fill="white"/>
    <text x="40" y="110" font-family="Arial" font-size="56" font-weight="bold">Acme Components Pvt Ltd</text>
    <text x="40" y="200" font-family="Arial" font-size="40">GSTIN: ${SAMPLE_GSTIN}</text>
    <text x="40" y="270" font-family="Arial" font-size="40">Email: ${SAMPLE_EMAIL}</text>
    <text x="40" y="340" font-family="Arial" font-size="40">Phone: +91 98765 43210</text></svg>`;
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return buildPdf(1, (doc) => doc.image(png, 40, 60, { width: 515 }));
}

let failures = 0;
function check(name: string, passed: boolean, detail = '') {
  if (!passed) failures += 1;
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}

function gstinFound(result: OcrExtractionResult): boolean {
  return result.draft.gstin.value === SAMPLE_GSTIN;
}

async function main() {
  // 1. Reading pages.
  const textResult = await readPdfPages(await textPdf());
  check('text PDF: one page read', textResult.totalPages === 1 && textResult.pages.length === 1);
  check('text PDF: taken from text layer, not rendered', textResult.pages[0].png === null);
  check('text PDF: GSTIN in text', textResult.pages[0].text.includes(SAMPLE_GSTIN));

  const scanResult = await readPdfPages(await scannedPdf());
  const scanPage = scanResult.pages[0];
  check('scanned PDF: page rendered to PNG', scanPage.png !== null && scanPage.text === '');
  const meta = scanPage.png ? await sharp(scanPage.png).metadata() : null;
  // The sample scan is embedded at 1240 px wide; small scans are enlarged, so the output is at least that.
  check('scanned PDF: original scan pixels used', !!meta && (meta.width ?? 0) >= 1240, `${meta?.width}x${meta?.height}`);

  const longResult = await readPdfPages(await textPdf(PDF_MAX_PAGES + 2));
  check(
    `long PDF: only first ${PDF_MAX_PAGES} pages read`,
    longResult.totalPages === PDF_MAX_PAGES + 2 && longResult.pages.length === PDF_MAX_PAGES,
    `${longResult.pages.length} of ${longResult.totalPages}`,
  );

  let rejected = false;
  try {
    await readPdfPages(Buffer.from('not a pdf'));
  } catch (error) {
    rejected = error instanceof PdfReadError;
  }
  check('damaged file: rejected with a clear error', rejected);

  // 2. Through the provider chain.
  const stub = new PdfAwareOcrProvider(new StubOcrProvider());
  const stubText = await stub.extractVendor({ buffer: await textPdf(), mimeType: PDF_MIME_TYPE, originalFilename: 'text.pdf' });
  check('stub provider: text PDF fills the GSTIN', gstinFound(stubText));

  const tesseract = new TesseractOcrProvider();
  const started = Date.now();
  try {
    const wrapped = await new PdfAwareOcrProvider(tesseract).extractVendor({
      buffer: await scannedPdf(),
      mimeType: PDF_MIME_TYPE,
      originalFilename: 'scan.pdf',
    });
    const elapsed = Date.now() - started;
    check(
      'tesseract provider: scanned PDF fills the business name',
      wrapped.draft.businessName.value === 'Acme Components Pvt Ltd',
      `${wrapped.draft.businessName.value ?? 'no value'}, ${elapsed} ms`,
    );
    check('tesseract provider: scanned PDF fills the email', wrapped.draft.email.value === SAMPLE_EMAIL, `${wrapped.draft.email.value ?? 'no value'}`);
    // Known limit: Tesseract can misread characters in an identifier (e.g. 0 as Q), so the
    // GSTIN check digit fails. It is reported as information, not as a pass.
    console.log(`INFO  GSTIN read from scan: ${wrapped.draft.gstin.value ?? 'not read (needs manual entry)'}`);
    console.log(`      note: ${wrapped.note ?? '-'}`);
  } finally {
    await tesseract.onModuleDestroy();
  }

  console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error('Verification crashed:', error);
  process.exit(1);
});
