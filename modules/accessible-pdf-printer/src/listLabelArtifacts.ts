import zlib from "node:zlib";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNull,
  PDFNumber,
  PDFObject,
  PDFRawStream,
  PDFRef,
  decodePDFRawStream,
} from "pdf-lib";

const NAME = {
  StructTreeRoot: PDFName.of("StructTreeRoot"),
  ParentTree: PDFName.of("ParentTree"),
  Nums: PDFName.of("Nums"),
  Kids: PDFName.of("Kids"),
  K: PDFName.of("K"),
  S: PDFName.of("S"),
  Type: PDFName.of("Type"),
  MCR: PDFName.of("MCR"),
  OBJR: PDFName.of("OBJR"),
  MCID: PDFName.of("MCID"),
  Pg: PDFName.of("Pg"),
  Lbl: PDFName.of("Lbl"),
  Contents: PDFName.of("Contents"),
  Filter: PDFName.of("Filter"),
  FlateDecode: PDFName.of("FlateDecode"),
  StructParents: PDFName.of("StructParents"),
};

interface ContentItemRef {
  pageRef: PDFRef;
  mcid: number;
}

/**
 * List markers (`/Lbl` - the bullet or number in front of a list item) are
 * purely presentational here: they're drawn as raw vector shapes or text
 * runs with no semantic content of their own, and a list's structure
 * (`/L`/`/LI`, with `/LBody` holding the actual text) already conveys
 * "this is a list item" without needing the marker glyph itself to be
 * real tagged content. This removes every `/Lbl` element from the
 * structure tree wholesale (nothing is promoted in its place - its
 * content isn't meant to survive as reading-order text) and re-marks its
 * content-stream region as `/Artifact <</Type /Layout>>`, dropping the
 * `/MCID` since artifacts don't participate in `/ParentTree`.
 */
export async function markListLabelsAsArtifacts(pdfBytes: Uint8Array): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const context = pdfDoc.context;

  const structTreeRootRef = pdfDoc.catalog.get(NAME.StructTreeRoot);
  if (!(structTreeRootRef instanceof PDFRef)) return pdfBytes;
  const structTreeRoot = context.lookup(structTreeRootRef, PDFDict);

  function isContentItem(dict: PDFDict): boolean {
    const type = dict.get(NAME.Type);
    return type === NAME.MCR || type === NAME.OBJR;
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

  function packK(entries: PDFObject[]): PDFObject | undefined {
    if (entries.length === 0) return undefined;
    if (entries.length === 1) return entries[0]!;
    const arr = context.obj([]) as PDFArray;
    entries.forEach((e) => arr.push(e));
    return arr;
  }

  const removed: ContentItemRef[] = [];

  function collectContentItems(dict: PDFDict, inheritedPg: PDFObject | undefined): void {
    for (const kid of expandK(dict.get(NAME.K))) {
      let kidDict: PDFDict | undefined;
      if (kid instanceof PDFDict) kidDict = kid;
      else if (kid instanceof PDFRef) kidDict = context.lookupMaybe(kid, PDFDict);
      if (kidDict === undefined) continue;

      if (isContentItem(kidDict)) {
        const mcidObj = kidDict.get(NAME.MCID);
        const pg = kidDict.get(NAME.Pg) ?? inheritedPg;
        if (mcidObj instanceof PDFNumber && pg instanceof PDFRef) {
          removed.push({ pageRef: pg, mcid: mcidObj.asNumber() });
        }
        continue;
      }
      collectContentItems(kidDict, kidDict.get(NAME.Pg) ?? inheritedPg);
    }
  }

  function process(dict: PDFDict, inheritedPg: PDFObject | undefined): void {
    const kept: PDFObject[] = [];
    for (const kid of expandK(dict.get(NAME.K))) {
      if (!(kid instanceof PDFRef)) {
        kept.push(kid);
        continue;
      }
      const kidDict = context.lookupMaybe(kid, PDFDict);
      if (kidDict === undefined) continue; // dangling ref, drop
      if (isContentItem(kidDict)) {
        kept.push(kid);
        continue;
      }

      const ownPg = kidDict.get(NAME.Pg) ?? inheritedPg;
      if (kidDict.get(NAME.S) === NAME.Lbl) {
        collectContentItems(kidDict, ownPg);
        continue; // drop the whole /Lbl - nothing promoted in its place
      }

      process(kidDict, ownPg);
      kept.push(kid);
    }
    const newK = packK(kept);
    if (newK === undefined) dict.delete(NAME.K);
    else dict.set(NAME.K, newK);
  }

  process(structTreeRoot, undefined);

  if (removed.length === 0) return pdfBytes;

  clearParentTreeEntries(context, structTreeRoot, removed);
  rewriteContentStreamTags(pdfDoc, removed);

  return pdfDoc.save();
}

function clearParentTreeEntries(
  context: PDFDocument["context"],
  structTreeRoot: PDFDict,
  removed: ContentItemRef[],
): void {
  const parentTreeRef = structTreeRoot.get(NAME.ParentTree);
  const parentTree = parentTreeRef !== undefined ? context.lookupMaybe(parentTreeRef, PDFDict) : undefined;
  if (parentTree === undefined) return;

  const byPage = new Map<string, { pageRef: PDFRef; mcids: Set<number> }>();
  for (const { pageRef, mcid } of removed) {
    const key = `${pageRef.objectNumber} ${pageRef.generationNumber}`;
    let entry = byPage.get(key);
    if (entry === undefined) {
      entry = { pageRef, mcids: new Set() };
      byPage.set(key, entry);
    }
    entry.mcids.add(mcid);
  }

  const findArrayForKey = (nodeDict: PDFDict, key: number): PDFArray | undefined => {
    const kids = nodeDict.lookupMaybe(NAME.Kids, PDFArray);
    if (kids !== undefined) {
      for (let i = 0; i < kids.size(); i++) {
        const kidDict = context.lookupMaybe(kids.get(i), PDFDict);
        if (kidDict === undefined) continue;
        const found = findArrayForKey(kidDict, key);
        if (found !== undefined) return found;
      }
      return undefined;
    }
    const nums = nodeDict.lookupMaybe(NAME.Nums, PDFArray);
    if (nums === undefined) return undefined;
    for (let i = 0; i < nums.size(); i += 2) {
      const k = nums.get(i);
      if (k instanceof PDFNumber && k.asNumber() === key) {
        return context.lookupMaybe(nums.get(i + 1), PDFArray);
      }
    }
    return undefined;
  };

  for (const { pageRef, mcids } of byPage.values()) {
    const pageDict = context.lookupMaybe(pageRef, PDFDict);
    const spIndex = pageDict?.get(NAME.StructParents);
    if (!(spIndex instanceof PDFNumber)) continue;

    const pageArray = findArrayForKey(parentTree, spIndex.asNumber());
    if (pageArray === undefined) continue;
    for (const mcid of mcids) {
      if (mcid < pageArray.size()) pageArray.set(mcid, PDFNull);
    }
  }
}

function rewriteContentStreamTags(pdfDoc: PDFDocument, removed: ContentItemRef[]): void {
  const context = pdfDoc.context;

  const byPage = new Map<string, { pageRef: PDFRef; mcids: number[] }>();
  for (const { pageRef, mcid } of removed) {
    const key = `${pageRef.objectNumber} ${pageRef.generationNumber}`;
    let entry = byPage.get(key);
    if (entry === undefined) {
      entry = { pageRef, mcids: [] };
      byPage.set(key, entry);
    }
    entry.mcids.push(mcid);
  }

  const collectStreams = (contents: PDFObject | undefined): PDFRawStream[] => {
    const streams: PDFRawStream[] = [];
    const add = (obj: PDFObject | undefined) => {
      const raw = obj instanceof PDFRef ? context.lookup(obj) : obj;
      if (raw instanceof PDFRawStream) streams.push(raw);
    };
    if (contents instanceof PDFArray) {
      for (let i = 0; i < contents.size(); i++) add(contents.get(i));
    } else {
      add(contents);
    }
    return streams;
  };

  for (const { pageRef, mcids } of byPage.values()) {
    const pageDict = context.lookupMaybe(pageRef, PDFDict);
    if (pageDict === undefined) continue;

    for (const rawStream of collectStreams(pageDict.get(NAME.Contents))) {
      const filter = rawStream.dict.get(NAME.Filter);
      const isPlainFlate = filter === undefined || filter === NAME.FlateDecode;
      if (!isPlainFlate) continue;

      let text: string;
      try {
        text = Buffer.from(decodePDFRawStream(rawStream).decode()).toString("latin1");
      } catch {
        continue;
      }

      let changed = false;
      for (const mcid of mcids) {
        const pattern = new RegExp(`/[^\\s/<>()\\[\\]{}]+\\s*<<\\s*/MCID\\s+${mcid}\\s*>>\\s*BDC`);
        if (pattern.test(text)) {
          text = text.replace(pattern, "/Artifact <</Type /Layout>> BDC");
          changed = true;
        }
      }

      if (!changed) continue;

      const streamRef = context.getObjectRef(rawStream);
      if (streamRef === undefined) continue;

      const newBytes = Buffer.from(text, "latin1");
      const encoded = filter === NAME.FlateDecode ? zlib.deflateSync(newBytes) : newBytes;
      context.assign(streamRef, PDFRawStream.of(rawStream.dict, encoded));
    }
  }
}
