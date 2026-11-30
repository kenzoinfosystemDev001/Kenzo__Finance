import sharp from 'sharp';
import type * as PdfJs from 'pdfjs-dist/legacy/build/pdf.mjs';

/** Pages read from one upload. More pages than this are skipped, and the review says so. */
export const PDF_MAX_PAGES = 5;

/** A page with at least this much selectable text is read from the text layer, not OCR. */
const TEXT_LAYER_MIN_CHARS = 30;

/** Scans narrower than this are enlarged before OCR. */
const MIN_OCR_WIDTH = 2000;

/** How long to wait for pdf.js to decode one embedded image before giving up on it. */
const IMAGE_TIMEOUT_MS = 15_000;

/** pdf.js is an ES module, so it is loaded at runtime (the backend compiles to CommonJS). */
const loadPdfJs = new Function('specifier', 'return import(specifier)') as (
  specifier: string,
) => Promise<typeof PdfJs>;

export class PdfReadError extends Error {}

export interface PdfPage {
  /** 1-based page number in the original file. */
  pageNumber: number;
  /** Selectable text on the page, empty when the page is only an image. */
  text: string;
  /**
   * The scanned image on the page as PNG, present only when the page has no
   * usable text layer. Null when the page has neither text nor an image we can read.
   */
  png: Buffer | null;
}

export interface PdfReadResult {
  totalPages: number;
  pages: PdfPage[];
}

/**
 * Reads the first pages of a PDF. Pages with a text layer give their text.
 * Scanned pages give the scanned image itself, taken from the file, so the OCR
 * provider reads the original scan rather than a re-rendered copy.
 *
 * Throws PdfReadError for files that are damaged or password protected.
 */
export async function readPdfPages(buffer: Buffer): Promise<PdfReadResult> {
  const pdfjs = await loadPdfJs('pdfjs-dist/legacy/build/pdf.mjs');

  let doc: PdfJs.PDFDocumentProxy;
  try {
    doc = await pdfjs.getDocument({
      data: new Uint8Array(buffer),
      disableFontFace: true,
      verbosity: 0,
    }).promise;
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') {
      throw new PdfReadError('This PDF is password protected. Remove the password and upload it again.');
    }
    throw new PdfReadError('The PDF could not be read. The file may be damaged.');
  }

  try {
    const totalPages = doc.numPages;
    if (totalPages === 0) throw new PdfReadError('The PDF has no pages.');

    const pages: PdfPage[] = [];
    const count = Math.min(totalPages, PDF_MAX_PAGES);
    for (let pageNumber = 1; pageNumber <= count; pageNumber += 1) {
      const page = await doc.getPage(pageNumber);
      try {
        const content = await page.getTextContent();
        // Keep the line breaks: the parsers read labelled lines (e.g. "GSTIN: ...").
        const text = content.items
          .map((item) => ('str' in item ? `${item.str}${item.hasEOL ? '\n' : ' '}` : ''))
          .join('')
          .split('\n')
          .map((line) => line.replace(/\s+/g, ' ').trim())
          .filter((line) => line.length > 0)
          .join('\n');

        if (text.length >= TEXT_LAYER_MIN_CHARS) {
          pages.push({ pageNumber, text, png: null });
        } else {
          pages.push({ pageNumber, text, png: await extractScanImage(page, pdfjs) });
        }
      } finally {
        page.cleanup();
      }
    }
    return { totalPages, pages };
  } finally {
    await doc.destroy();
  }
}

/**
 * Returns the page's largest embedded image as PNG, or null when the page has
 * no image pdf.js can decode. The pixels come straight from the file, so
 * nothing is drawn onto a canvas (drawing scans onto a canvas crashes the
 * native canvas library in this setup).
 */
async function extractScanImage(page: PdfJs.PDFPageProxy, pdfjs: typeof PdfJs): Promise<Buffer | null> {
  const operations = await page.getOperatorList();
  const names = new Set<string>();
  operations.fnArray.forEach((fn, index) => {
    // JPEG scans use the same operation as other images.
    if (fn === pdfjs.OPS.paintImageXObject) {
      names.add(String(operations.argsArray[index][0]));
    }
  });

  let best: { png: Buffer; area: number } | null = null;
  for (const name of names) {
    const image = await loadImageObject(page, name);
    if (!image || !image.data || !image.width || !image.height) continue;

    const channels = image.data.length / (image.width * image.height);
    // Only the layouts pdf.js uses for plain pixel data: grey, RGB and RGBA.
    if (![1, 3, 4].includes(channels)) continue;

    // Small scans are enlarged so the text has enough pixels to read, and the
    // PNG is tagged 300 DPI (the image carries no resolution of its own).
    const upscale = image.width < MIN_OCR_WIDTH ? Math.ceil(MIN_OCR_WIDTH / image.width) : 1;
    let pipeline = sharp(Buffer.from(image.data.buffer, image.data.byteOffset, image.data.length), {
      raw: { width: image.width, height: image.height, channels: channels as 1 | 3 | 4 },
    });
    if (upscale > 1) {
      pipeline = pipeline.resize({ width: image.width * upscale, kernel: 'lanczos3' });
    }
    const png = await pipeline.withMetadata({ density: 300 }).png().toBuffer();

    const area = image.width * image.height;
    if (!best || area > best.area) best = { png, area };
  }
  return best ? best.png : null;
}

interface DecodedImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

/** Waits for pdf.js to decode one image object; resolves null instead of hanging. */
function loadImageObject(page: PdfJs.PDFPageProxy, name: string): Promise<DecodedImage | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), IMAGE_TIMEOUT_MS);
    page.objs.get(name, (image: unknown) => {
      clearTimeout(timer);
      resolve((image as DecodedImage | null) ?? null);
    });
  });
}
