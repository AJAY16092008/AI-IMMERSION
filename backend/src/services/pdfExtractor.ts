import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export interface ExtractedPdfResult {
  pageCount: number;
  text: string;
  preview: string;
}

export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<ExtractedPdfResult> {
  const uint8 = new Uint8Array(buffer);
  const loadingTask = getDocument({
    data: uint8,
    useWorkerFetch: false,
    isEvalSupported: false,
    useSystemFonts: true,
    verbosity: 0,
  });

  const pdfDoc = await loadingTask.promise;
  const pageCount = pdfDoc.numPages;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    const joined = strings.join(' ').replace(/\s+/g, ' ').trim();
    if (joined) {
      pageTexts.push(`[Page ${pageNum}]\n${joined}`);
    }
  }

  await pdfDoc.destroy();

  const fullText = pageTexts.join('\n\n').trim();
  const preview = fullText.slice(0, 800);

  return {
    pageCount,
    text: fullText,
    preview,
  };
}
