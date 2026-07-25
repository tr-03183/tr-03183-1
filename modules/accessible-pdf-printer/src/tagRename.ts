import { PDFArray, PDFDict, PDFDocument, PDFName, PDFObject, PDFRef } from "pdf-lib";

const NAME = {
  StructTreeRoot: PDFName.of("StructTreeRoot"),
  K: PDFName.of("K"),
  S: PDFName.of("S"),
  Type: PDFName.of("Type"),
  MCR: PDFName.of("MCR"),
  OBJR: PDFName.of("OBJR"),
};

const STRONG = PDFName.of("Strong");
const SPAN = PDFName.of("Span");

/**
 * Chrome tags HTML `<strong>` as `/Strong`, a structure type PDF 2.0 added
 * but PDF/UA-1 (which predates it, being based on PDF 1.7) doesn't
 * recognize - and there's no `/RoleMap` entry here to fall back on, so
 * validators flag it as a non-standard/unmapped tag. `/Span` (PDF/UA-1's
 * generic inline container) is the safe equivalent, so this renames every
 * `/Strong` element to `/Span` in place - nothing is removed or
 * reparented, only relabeled.
 */
export async function renameStrongToSpan(pdfBytes: Uint8Array): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const context = pdfDoc.context;

  const structTreeRootRef = pdfDoc.catalog.get(NAME.StructTreeRoot);
  if (!(structTreeRootRef instanceof PDFRef)) return pdfBytes;
  const structTreeRoot = context.lookup(structTreeRootRef, PDFDict);

  function isContentItem(dict: PDFDict): boolean {
    const t = dict.get(NAME.Type);
    return t === NAME.MCR || t === NAME.OBJR;
  }

  function expandK(kEntry: PDFObject | undefined): PDFObject[] {
    if (kEntry === undefined) return [];
    if (kEntry instanceof PDFArray) {
      const entries: PDFObject[] = [];
      for (let i = 0; i < kEntry.size(); i++) entries.push(kEntry.get(i));
      return entries;
    }
    return [kEntry];
  }

  const seen = new Set<string>();
  let renamed = 0;

  function walk(kEntry: PDFObject | undefined): void {
    for (const kid of expandK(kEntry)) {
      if (!(kid instanceof PDFRef)) continue;
      const key = `${kid.objectNumber} ${kid.generationNumber}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const dict = context.lookupMaybe(kid, PDFDict);
      if (dict === undefined || isContentItem(dict)) continue;
      if (dict.get(NAME.S) === STRONG) {
        dict.set(NAME.S, SPAN);
        renamed++;
      }
      walk(dict.get(NAME.K));
    }
  }
  walk(structTreeRoot.get(NAME.K));

  if (renamed === 0) return pdfBytes;
  return pdfDoc.save();
}
