import { emptyVendorDraft, type OcrExtractionResult, type OcrInput, type OcrProvider } from './ocr-provider.interface';
import { mergePageResults, PdfAwareOcrProvider, PDF_MIME_TYPE } from './pdf-ocr.provider';
import { readPdfPages } from './pdf-pages';

// The PDF reader loads native libraries, so it is replaced here. Real-file
// checks run in scripts/verify-pdf-ocr.ts instead.
jest.mock('./pdf-pages', () => ({
  PDF_MAX_PAGES: 5,
  readPdfPages: jest.fn(),
}));

const readPdfPagesMock = readPdfPages as jest.MockedFunction<typeof readPdfPages>;

/** A provider that records what it was asked to read and returns a fixed draft. */
function recordingProvider(): OcrProvider & { calls: OcrInput[] } {
  const calls: OcrInput[] = [];
  return {
    name: 'recording',
    calls,
    async extractVendor(input: OcrInput): Promise<OcrExtractionResult> {
      calls.push(input);
      const draft = emptyVendorDraft();
      draft.gstin = { value: '27AAPFU0939F1ZV', confidence: 0.9 };
      return { draft, raw: { seen: input.mimeType }, overallConfidence: 0.9, text: 'page text' };
    },
  };
}

describe('PdfAwareOcrProvider', () => {
  beforeEach(() => {
    readPdfPagesMock.mockReset();
  });

  it('sends a text-layer page as text and a scanned page as a PNG image', async () => {
    readPdfPagesMock.mockResolvedValue({
      totalPages: 2,
      pages: [
        { pageNumber: 1, text: 'GSTIN: 27AAPFU0939F1ZV', png: null },
        { pageNumber: 2, text: '', png: Buffer.from('png-bytes') },
      ],
    });
    const inner = recordingProvider();

    await new PdfAwareOcrProvider(inner).extractVendor({
      buffer: Buffer.from('pdf'),
      mimeType: PDF_MIME_TYPE,
      originalFilename: 'vendor.pdf',
    });

    expect(inner.calls.map((call) => call.mimeType)).toEqual(['text/plain', 'image/png']);
    expect(inner.calls[0].buffer.toString('utf8')).toBe('GSTIN: 27AAPFU0939F1ZV');
    expect(inner.calls[1].buffer.toString()).toBe('png-bytes');
  });

  it('passes images and text files to the wrapped provider unchanged', async () => {
    const inner = recordingProvider();
    const buffer = Buffer.from('plain text');

    await new PdfAwareOcrProvider(inner).extractVendor({ buffer, mimeType: 'text/plain', originalFilename: 'note.txt' });

    expect(readPdfPagesMock).not.toHaveBeenCalled();
    expect(inner.calls).toEqual([{ buffer, mimeType: 'text/plain', originalFilename: 'note.txt' }]);
  });

  it('keeps the wrapped provider name', () => {
    expect(new PdfAwareOcrProvider(recordingProvider()).name).toBe('recording');
  });
});

describe('mergePageResults', () => {
  it('takes each field from the first page that has it and notes truncated documents', () => {
    const first = emptyVendorDraft();
    first.businessName = { value: 'Acme Components', confidence: 0.8 };
    const second = emptyVendorDraft();
    second.businessName = { value: 'Other name', confidence: 0.6 };
    second.email = { value: 'sales@acme.example', confidence: 0.7 };

    const merged = mergePageResults(
      [
        { draft: first, raw: 1, overallConfidence: 0.8 },
        { draft: second, raw: 2, overallConfidence: 0.6 },
      ],
      { totalPages: 7, readPages: 2 },
    );

    expect(merged.draft.businessName.value).toBe('Acme Components');
    expect(merged.draft.email.value).toBe('sales@acme.example');
    expect(merged.overallConfidence).toBeCloseTo(0.7);
    expect(merged.note).toContain('Only the first 2 of 7 pages were read');
    expect(merged.raw).toEqual({ pages: [1, 2] });
  });
});
