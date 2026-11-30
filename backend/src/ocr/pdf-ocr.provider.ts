import {
  emptyVendorDraft,
  type ExtractedField,
  type OcrExtractionResult,
  type OcrInput,
  type OcrProvider,
  type VendorOcrDraft,
} from './ocr-provider.interface';
import { PDF_MAX_PAGES, readPdfPages } from './pdf-pages';

export const PDF_MIME_TYPE = 'application/pdf';

/**
 * Makes any configured OCR provider accept PDFs. Each page is sent to the
 * wrapped provider: a page with selectable text is passed as text, a scanned
 * page is passed as a PNG image. The page results are merged into one draft.
 *
 * Images and text files go straight to the wrapped provider unchanged.
 */
export class PdfAwareOcrProvider implements OcrProvider {
  constructor(private readonly inner: OcrProvider) {}

  get name(): string {
    return this.inner.name;
  }

  async extractVendor(input: OcrInput): Promise<OcrExtractionResult> {
    if (input.mimeType !== PDF_MIME_TYPE) {
      return this.inner.extractVendor(input);
    }

    const { totalPages, pages } = await readPdfPages(input.buffer);
    const results: OcrExtractionResult[] = [];

    for (const page of pages) {
      const pageName = `${input.originalFilename} (page ${page.pageNumber})`;
      if (page.png) {
        results.push(
          await this.inner.extractVendor({ buffer: page.png, mimeType: 'image/png', originalFilename: `${pageName}.png` }),
        );
      } else {
        results.push(
          await this.inner.extractVendor({
            buffer: Buffer.from(page.text, 'utf8'),
            mimeType: 'text/plain',
            originalFilename: `${pageName}.txt`,
          }),
        );
      }
    }

    return mergePageResults(results, { totalPages, readPages: pages.length });
  }
}

/**
 * Combines page results. Each field takes the first page that has a value for
 * it, so the first page's details win over later pages. The reviewer can still
 * change any value before saving.
 */
export function mergePageResults(
  results: OcrExtractionResult[],
  pageCounts: { totalPages: number; readPages: number },
): OcrExtractionResult {
  const draft = emptyVendorDraft();
  for (const key of Object.keys(draft) as (keyof VendorOcrDraft)[]) {
    const found = results.map((result) => result.draft[key]).find((field) => field.value !== null);
    if (found) draft[key] = { ...found } as ExtractedField;
  }

  const confidences = results
    .map((result) => result.overallConfidence)
    .filter((value): value is number => value !== null);
  const overallConfidence =
    confidences.length > 0 ? confidences.reduce((sum, value) => sum + value, 0) / confidences.length : null;

  const notes = [...new Set(results.map((result) => result.note).filter((note): note is string => Boolean(note)))];
  if (pageCounts.totalPages > pageCounts.readPages) {
    notes.unshift(
      `Only the first ${pageCounts.readPages} of ${pageCounts.totalPages} pages were read (limit ${PDF_MAX_PAGES}). Enter any details from the other pages by hand.`,
    );
  }

  const text = results
    .map((result) => result.text ?? '')
    .filter((value) => value.length > 0)
    .join('\n');

  return {
    draft,
    raw: { pages: results.map((result) => result.raw) },
    overallConfidence,
    note: notes.length > 0 ? notes.join(' ') : undefined,
    text: text.length > 0 ? text : undefined,
  };
}
