import { PDFDocument } from "pdf-lib";

export interface DocumentMetadata {
  title?: string | undefined;
  author?: string | undefined;
}

/**
 * Sets the PDF's `/Info` `Title`/`Author` entries. Setting the title also
 * flips `ViewerPreferences/DisplayDocTitle` to `true` (PDF/UA requires a
 * reader to show the document's title rather than its filename in the
 * window title bar).
 */
export async function setDocumentMetadata(pdfBytes: Uint8Array, metadata: DocumentMetadata): Promise<Uint8Array> {
  if (metadata.title === undefined && metadata.author === undefined) return pdfBytes;

  const pdfDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });

  if (metadata.title !== undefined) pdfDoc.setTitle(metadata.title, { showInWindowTitleBar: true });
  if (metadata.author !== undefined) pdfDoc.setAuthor(metadata.author);

  return pdfDoc.save();
}
