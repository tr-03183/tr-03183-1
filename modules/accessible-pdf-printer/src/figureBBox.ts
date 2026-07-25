import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFObject, PDFRawStream, PDFRef, decodePDFRawStream } from "pdf-lib";
import { tokenize } from "@/contentStreamTokenizer.js";

const NAME = {
  Contents: PDFName.of("Contents"),
  StructTreeRoot: PDFName.of("StructTreeRoot"),
  K: PDFName.of("K"),
  S: PDFName.of("S"),
  Type: PDFName.of("Type"),
  MCR: PDFName.of("MCR"),
  OBJR: PDFName.of("OBJR"),
  MCID: PDFName.of("MCID"),
  Pg: PDFName.of("Pg"),
  Figure: PDFName.of("Figure"),
  A: PDFName.of("A"),
  O: PDFName.of("O"),
  Layout: PDFName.of("Layout"),
  BBox: PDFName.of("BBox"),
};

const MC_BEGIN_OPS = new Set(["BMC", "BDC"]);
const MC_END_OP = "EMC";

// [a, b, c, d, e, f] representing the 3x3 matrix:
//   | a b 0 |
//   | c d 0 |
//   | e f 1 |
type Matrix = [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

// CTM_new = m1 * m2 (row-vector convention: applying the result to a point
// is the same as applying m1 first, then m2).
function multiply(m1: Matrix, m2: Matrix): Matrix {
  const [a1, b1, c1, d1, e1, f1] = m1;
  const [a2, b2, c2, d2, e2, f2] = m2;
  return [
    a1 * a2 + b1 * c2,
    a1 * b2 + b1 * d2,
    c1 * a2 + d1 * c2,
    c1 * b2 + d1 * d2,
    e1 * a2 + f1 * c2 + e2,
    e1 * b2 + f1 * d2 + f2,
  ];
}

function apply(m: Matrix, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

type BBox = [number, number, number, number]; // [llx, lly, urx, ury]

function mergeInto(target: BBox, other: BBox): void {
  target[0] = Math.min(target[0], other[0]);
  target[1] = Math.min(target[1], other[1]);
  target[2] = Math.max(target[2], other[2]);
  target[3] = Math.max(target[3], other[3]);
}

// Walks a page's content stream tracking the CTM (via q/Q/cm) and the
// current marked-content MCID nesting, and for every `Do` (XObject
// invocation) found directly inside some MCID, records the bounding box of
// the unit square it occupies (true for /Image XObjects by definition, and
// the only kind this pipeline ever emits) transformed into the page's
// default user space by the active CTM. Multiple `Do` calls under the same
// MCID (unlikely here, but not assumed impossible) get merged.
function computeDoBBoxesByMCID(bytes: Uint8Array): Map<number, BBox> {
  const tokens = tokenize(bytes);
  const result = new Map<number, BBox>();

  let ctm: Matrix = IDENTITY;
  const ctmStack: Matrix[] = [];
  const mcidStack: (number | null)[] = [];
  let lastOperatorEnd = 0;

  for (const tok of tokens) {
    if (!tok.isOperator) continue;
    const text = tok.text;

    if (text === "q") {
      ctmStack.push(ctm);
      lastOperatorEnd = tok.end;
      continue;
    }
    if (text === "Q") {
      ctm = ctmStack.pop() ?? IDENTITY;
      lastOperatorEnd = tok.end;
      continue;
    }
    if (text === "cm") {
      const operandText = Buffer.from(bytes.slice(lastOperatorEnd, tok.start)).toString("latin1").trim();
      const nums = operandText.length > 0 ? operandText.split(/\s+/).map(Number) : [];
      if (nums.length >= 6 && nums.every((n) => Number.isFinite(n))) {
        const m: Matrix = [nums[0]!, nums[1]!, nums[2]!, nums[3]!, nums[4]!, nums[5]!];
        ctm = multiply(m, ctm);
      }
      lastOperatorEnd = tok.end;
      continue;
    }
    if (MC_BEGIN_OPS.has(text)) {
      const operandSpan = Buffer.from(bytes.slice(lastOperatorEnd, tok.start)).toString("latin1");
      const match = operandSpan.match(/\/MCID\s+(\d+)/);
      mcidStack.push(match ? parseInt(match[1]!, 10) : null);
      lastOperatorEnd = tok.end;
      continue;
    }
    if (text === MC_END_OP) {
      mcidStack.pop();
      lastOperatorEnd = tok.end;
      continue;
    }
    if (text === "Do") {
      const currentMcid = mcidStack.length > 0 ? mcidStack[mcidStack.length - 1] : undefined;
      if (currentMcid !== null && currentMcid !== undefined) {
        const corners = [apply(ctm, 0, 0), apply(ctm, 1, 0), apply(ctm, 1, 1), apply(ctm, 0, 1)];
        const xs = corners.map((c) => c[0]);
        const ys = corners.map((c) => c[1]);
        const bbox: BBox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
        const existing = result.get(currentMcid);
        if (existing === undefined) result.set(currentMcid, bbox);
        else mergeInto(existing, bbox);
      }
      lastOperatorEnd = tok.end;
      continue;
    }

    lastOperatorEnd = tok.end;
  }

  return result;
}

interface FigureTarget {
  dict: PDFDict;
  pageRef: PDFRef;
  mcid: number;
}

/**
 * PDF/UA recommends (and PAC checks for) a `/BBox` layout attribute on
 * `/Figure` elements, so assistive tech can tell where on the page a figure
 * sits without having to render it. Every figure in this pipeline is a
 * single embedded image drawn via one `Do` call, so the bounding box is
 * exactly the unit square that call occupies, transformed by whatever CTM
 * was active at that point - this computes that from each figure's own
 * page content stream and attaches it as `/A <</O /Layout /BBox [...]>>`.
 */
export async function addFigureBoundingBoxes(pdfBytes: Uint8Array): Promise<Uint8Array> {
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

  const targets: FigureTarget[] = [];
  const seen = new Set<string>();

  function walk(kEntry: PDFObject | undefined, inheritedPg: PDFObject | undefined): void {
    for (const kid of expandK(kEntry)) {
      if (!(kid instanceof PDFRef)) continue;
      const key = `${kid.objectNumber} ${kid.generationNumber}`;
      if (seen.has(key)) continue;
      const dict = context.lookupMaybe(kid, PDFDict);
      if (dict === undefined || isContentItem(dict)) continue;
      seen.add(key);
      const ownPg = dict.get(NAME.Pg) ?? inheritedPg;

      if (dict.get(NAME.S) === NAME.Figure && !dict.has(NAME.A)) {
        for (const gk of expandK(dict.get(NAME.K))) {
          const gd = gk instanceof PDFRef ? context.lookupMaybe(gk, PDFDict) : gk instanceof PDFDict ? gk : undefined;
          if (gd === undefined || !isContentItem(gd)) continue;
          const mcidObj = gd.get(NAME.MCID);
          const pg = gd.get(NAME.Pg) ?? ownPg;
          if (mcidObj instanceof PDFNumber && pg instanceof PDFRef) {
            targets.push({ dict, pageRef: pg, mcid: mcidObj.asNumber() });
          }
        }
      }

      walk(dict.get(NAME.K), ownPg);
    }
  }
  walk(structTreeRoot.get(NAME.K), undefined);

  if (targets.length === 0) return pdfBytes;

  const byPage = new Map<string, { pageRef: PDFRef; targets: FigureTarget[] }>();
  for (const target of targets) {
    const key = `${target.pageRef.objectNumber} ${target.pageRef.generationNumber}`;
    let entry = byPage.get(key);
    if (entry === undefined) {
      entry = { pageRef: target.pageRef, targets: [] };
      byPage.set(key, entry);
    }
    entry.targets.push(target);
  }

  for (const { pageRef, targets: pageTargets } of byPage.values()) {
    const pageDict = context.lookupMaybe(pageRef, PDFDict);
    if (pageDict === undefined) continue;

    const contents = pageDict.get(NAME.Contents);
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

    const bboxesByMcid = new Map<number, BBox>();
    for (const rawStream of streams) {
      let decoded: Uint8Array;
      try {
        decoded = decodePDFRawStream(rawStream).decode();
      } catch {
        continue;
      }
      for (const [mcid, bbox] of computeDoBBoxesByMCID(decoded)) {
        const existing = bboxesByMcid.get(mcid);
        if (existing === undefined) bboxesByMcid.set(mcid, bbox);
        else mergeInto(existing, bbox);
      }
    }

    for (const target of pageTargets) {
      const bbox = bboxesByMcid.get(target.mcid);
      if (bbox === undefined) continue;

      const bboxArray = context.obj(bbox.map((n) => Math.round(n * 1000) / 1000)) as PDFArray;
      const attrDict = PDFDict.withContext(context);
      attrDict.set(NAME.O, NAME.Layout);
      attrDict.set(NAME.BBox, bboxArray);
      target.dict.set(NAME.A, attrDict);
    }
  }

  return pdfDoc.save();
}
