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
import { tokenize } from "@/contentStreamTokenizer.js";

const NAME = {
  Filter: PDFName.of("Filter"),
  FlateDecode: PDFName.of("FlateDecode"),
  Contents: PDFName.of("Contents"),
  StructTreeRoot: PDFName.of("StructTreeRoot"),
  ParentTree: PDFName.of("ParentTree"),
  Nums: PDFName.of("Nums"),
  Kids: PDFName.of("Kids"),
  K: PDFName.of("K"),
  Type: PDFName.of("Type"),
  MCR: PDFName.of("MCR"),
  OBJR: PDFName.of("OBJR"),
  MCID: PDFName.of("MCID"),
  Pg: PDFName.of("Pg"),
  StructParents: PDFName.of("StructParents"),
};

const MC_BEGIN_OPS = new Set(["BMC", "BDC"]);
const MC_END_OP = "EMC";

interface ImageRegion {
  operandStart: number; // start of the tag-name operand preceding BDC
  bdcEnd: number; // end of the BDC keyword itself
  mcid: number;
}

// Finds every marked-content region on this page whose properties mention
// an /MCID and which draws an image XObject (a `Do` call) somewhere inside
// it - i.e. real, structure-tree-linked image content, as opposed to the
// untagged decorative paths/text `pathArtifacts.ts` handles.
function findImageMCIDRegions(bytes: Uint8Array): ImageRegion[] {
  const tokens = tokenize(bytes);
  const regions: ImageRegion[] = [];
  const stack: { operandStart: number; bdcEnd: number; mcid: number | null; sawDo: boolean }[] = [];
  let lastOperatorEnd = 0;

  for (const tok of tokens) {
    if (!tok.isOperator) continue;
    const text = tok.text;

    if (text === "BI") break; // inline image - stop rather than risk misreading its data

    if (MC_BEGIN_OPS.has(text)) {
      const operandSpan = Buffer.from(bytes.slice(lastOperatorEnd, tok.start)).toString("latin1");
      const match = operandSpan.match(/\/MCID\s+(\d+)/);
      stack.push({
        operandStart: lastOperatorEnd,
        bdcEnd: tok.end,
        mcid: match ? parseInt(match[1]!, 10) : null,
        sawDo: false,
      });
      lastOperatorEnd = tok.end;
      continue;
    }
    if (text === MC_END_OP) {
      const top = stack.pop();
      if (top !== undefined && top.mcid !== null && top.sawDo) {
        regions.push({ operandStart: top.operandStart, bdcEnd: top.bdcEnd, mcid: top.mcid });
      }
      lastOperatorEnd = tok.end;
      continue;
    }
    if (text === "Do" && stack.length > 0) {
      stack[stack.length - 1]!.sawDo = true;
    }
    lastOperatorEnd = tok.end;
  }

  return regions;
}

function rewriteImageRegionsAsArtifacts(bytes: Uint8Array, regions: ImageRegion[]): Uint8Array {
  const sorted = [...regions].sort((a, b) => a.operandStart - b.operandStart);
  const parts: Buffer[] = [];
  let cursor = 0;
  for (const region of sorted) {
    parts.push(Buffer.from(bytes.slice(cursor, region.operandStart)));
    parts.push(Buffer.from("/Artifact <</Type /Background>> BDC", "latin1"));
    cursor = region.bdcEnd;
  }
  parts.push(Buffer.from(bytes.slice(cursor)));
  return new Uint8Array(Buffer.concat(parts));
}

// Removes every content-item entry (MCR/OBJR, matching this page and one of
// `mcids`) from wherever it sits in the structure tree's /K arrays, and
// clears the corresponding /ParentTree slot(s). Unlike the NonStruct
// flattening in structTreeCleanup.ts, nothing is promoted in its place -
// this content no longer belongs to the logical structure at all.
function removeContentItemsFromStructTree(
  context: PDFDocument["context"],
  structTreeRoot: PDFDict,
  pageRef: PDFRef,
  mcids: Set<number>,
): void {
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

  function isTargetContentItem(obj: PDFObject): boolean {
    const dict = obj instanceof PDFRef ? context.lookupMaybe(obj, PDFDict) : obj instanceof PDFDict ? obj : undefined;
    if (dict === undefined || !isContentItem(dict)) return false;
    const mcidObj = dict.get(NAME.MCID);
    if (!(mcidObj instanceof PDFNumber)) return false;
    const pg = dict.get(NAME.Pg);
    if (pg !== undefined && pg !== pageRef) return false;
    return mcids.has(mcidObj.asNumber());
  }

  // Processes one structure element's /K in place, dropping any matching
  // content items, and recursing into nested structure elements.
  function process(dict: PDFDict): void {
    const kids = expandK(dict.get(NAME.K));
    const kept: PDFObject[] = [];
    for (const kid of kids) {
      if (isTargetContentItem(kid)) continue; // drop it
      if (kid instanceof PDFRef) {
        const kidDict = context.lookupMaybe(kid, PDFDict);
        if (kidDict !== undefined && !isContentItem(kidDict)) process(kidDict);
      }
      kept.push(kid);
    }
    const newK = packK(kept);
    if (newK === undefined) dict.delete(NAME.K);
    else dict.set(NAME.K, newK);
  }

  process(structTreeRoot);

  // Clear the ParentTree slot(s) for this page's StructParents array.
  const pageDict = context.lookupMaybe(pageRef, PDFDict);
  const spIndex = pageDict?.get(NAME.StructParents);
  if (!(spIndex instanceof PDFNumber)) return;

  const parentTreeRef = structTreeRoot.get(NAME.ParentTree);
  const parentTree = parentTreeRef !== undefined ? context.lookupMaybe(parentTreeRef, PDFDict) : undefined;
  if (parentTree === undefined) return;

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

  const pageArray = findArrayForKey(parentTree, spIndex.asNumber());
  if (pageArray === undefined) return;
  for (const mcid of mcids) {
    if (mcid < pageArray.size()) pageArray.set(mcid, PDFNull);
  }
}

/**
 * The cover page's background image is a CSS `background-image`, not an
 * `<img>` with alt text - Chrome still tags the region it draws it in
 * (as a bare content item, directly under the top-level /Document element
 * with no /Figure wrapper, since there's no accessible name for one). That
 * makes it "real content" in the tag tree with nothing meaningful to say
 * about it, which is exactly what the Artifact mechanism exists for: this
 * removes it from the structure tree/ParentTree and re-marks its
 * content-stream region as `/Artifact <</Type /Background>>`.
 */
export async function markCoverImageAsArtifact(pdfBytes: Uint8Array, pageIndex = 0): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const context = pdfDoc.context;

  const structTreeRootRef = pdfDoc.catalog.get(NAME.StructTreeRoot);
  if (!(structTreeRootRef instanceof PDFRef)) return pdfBytes;
  const structTreeRoot = context.lookup(structTreeRootRef, PDFDict);

  const page = pdfDoc.getPages()[pageIndex];
  if (page === undefined) return pdfBytes;
  const pageRef = context.getObjectRef(page.node);
  if (pageRef === undefined) return pdfBytes;

  const contents = page.node.Contents();
  const streams: PDFRawStream[] = [];
  const addStream = (obj: PDFObject | undefined) => {
    const raw = obj instanceof PDFRef ? context.lookup(obj) : obj;
    if (raw instanceof PDFRawStream) streams.push(raw);
  };
  if (contents instanceof PDFArray) {
    for (let i = 0; i < contents.size(); i++) addStream(contents.get(i));
  } else {
    addStream(contents);
  }

  const allMcids = new Set<number>();

  for (const rawStream of streams) {
    const filter = rawStream.dict.get(NAME.Filter);
    const isPlainFlate = filter === undefined || filter === NAME.FlateDecode;
    if (!isPlainFlate) continue;

    let decoded: Uint8Array;
    try {
      decoded = decodePDFRawStream(rawStream).decode();
    } catch {
      continue;
    }

    const regions = findImageMCIDRegions(decoded);
    if (regions.length === 0) continue;

    regions.forEach((r) => allMcids.add(r.mcid));
    const modified = rewriteImageRegionsAsArtifacts(decoded, regions);

    const streamRef = context.getObjectRef(rawStream);
    if (streamRef === undefined) continue;

    const encoded = filter === NAME.FlateDecode ? zlib.deflateSync(modified) : modified;
    context.assign(streamRef, PDFRawStream.of(rawStream.dict, encoded));
  }

  if (allMcids.size > 0) {
    removeContentItemsFromStructTree(context, structTreeRoot, pageRef, allMcids);
  }

  return pdfDoc.save();
}
