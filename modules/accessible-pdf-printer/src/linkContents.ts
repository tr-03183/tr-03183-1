import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFObject,
  PDFPage,
  PDFRawStream,
  PDFRef,
  PDFString,
  decodePDFRawStream,
} from "pdf-lib";
import { Token, tokenize } from "@/contentStreamTokenizer.js";

const NAME = {
  StructTreeRoot: PDFName.of("StructTreeRoot"),
  K: PDFName.of("K"),
  S: PDFName.of("S"),
  Type: PDFName.of("Type"),
  MCR: PDFName.of("MCR"),
  OBJR: PDFName.of("OBJR"),
  Obj: PDFName.of("Obj"),
  Pg: PDFName.of("Pg"),
  MCID: PDFName.of("MCID"),
  Link: PDFName.of("Link"),
  Contents: PDFName.of("Contents"),
  Font: PDFName.of("Font"),
  ToUnicode: PDFName.of("ToUnicode"),
  Filter: PDFName.of("Filter"),
  FlateDecode: PDFName.of("FlateDecode"),
  Annots: PDFName.of("Annots"),
  Subtype: PDFName.of("Subtype"),
  Rect: PDFName.of("Rect"),
};

// [a, b, c, d, e, f] representing the 3x3 matrix:
//   | a b 0 |
//   | c d 0 |
//   | e f 1 |
type Matrix = [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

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

function hexToUtf16Chars(hex: string): string {
  let out = "";
  for (let i = 0; i + 4 <= hex.length; i += 4) {
    out += String.fromCharCode(parseInt(hex.slice(i, i + 4), 16));
  }
  return out;
}

// Parses a font's embedded /ToUnicode CMap stream (the standard `beginbfchar`/
// `beginbfrange` text format) into a code -> Unicode string lookup, so the
// glyph codes Chrome's CID-keyed fonts use in `Tj`/`TJ` operands can be
// turned back into the real characters they represent.
function parseToUnicodeCMap(text: string): Map<number, string> {
  const map = new Map<number, string>();

  for (const block of text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const pair of block[1]!.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
      map.set(parseInt(pair[1]!, 16), hexToUtf16Chars(pair[2]!));
    }
  }

  for (const block of text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const entry of block[1]!.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(\[[\s\S]*?\]|<[0-9A-Fa-f]+>)/g)) {
      const lo = parseInt(entry[1]!, 16);
      const hi = parseInt(entry[2]!, 16);
      const dst = entry[3]!;
      if (dst.startsWith("[")) {
        const items = [...dst.matchAll(/<([0-9A-Fa-f]+)>/g)].map((m) => m[1]!);
        for (let i = 0; i <= hi - lo && i < items.length; i++) map.set(lo + i, hexToUtf16Chars(items[i]!));
      } else {
        const dstHex = dst.slice(1, -1);
        const base = parseInt(dstHex, 16);
        for (let i = 0; i <= hi - lo; i++) {
          map.set(lo + i, hexToUtf16Chars((base + i).toString(16).padStart(dstHex.length, "0")));
        }
      }
    }
  }

  return map;
}

// Decodes a PDF literal string `(...)`'s escape sequences into raw bytes -
// needed because Tj/TJ operands for these CID-keyed fonts are almost always
// hex strings, but a literal string is legal PDF too and shouldn't silently
// lose its text if Chrome ever emits one.
function decodeLiteralStringBytes(bytes: Uint8Array, start: number, end: number): number[] {
  const out: number[] = [];
  let i = start + 1;
  const stop = end - 1;
  while (i < stop) {
    const c = bytes[i]!;
    if (c === 0x5c /* backslash */) {
      const next = bytes[i + 1];
      if (next === 0x6e) { out.push(0x0a); i += 2; }
      else if (next === 0x72) { out.push(0x0d); i += 2; }
      else if (next === 0x74) { out.push(0x09); i += 2; }
      else if (next === 0x62) { out.push(0x08); i += 2; }
      else if (next === 0x66) { out.push(0x0c); i += 2; }
      else if (next === 0x28) { out.push(0x28); i += 2; }
      else if (next === 0x29) { out.push(0x29); i += 2; }
      else if (next === 0x5c) { out.push(0x5c); i += 2; }
      else if (next === 0x0a) { i += 2; }
      else if (next === 0x0d) { i += bytes[i + 2] === 0x0a ? 3 : 2; }
      else if (next !== undefined && next >= 0x30 && next <= 0x37) {
        let j = i + 1;
        let val = 0;
        let count = 0;
        while (count < 3 && bytes[j] !== undefined && bytes[j]! >= 0x30 && bytes[j]! <= 0x37) {
          val = val * 8 + (bytes[j]! - 0x30);
          j++;
          count++;
        }
        out.push(val & 0xff);
        i = j;
      } else {
        if (next !== undefined) out.push(next);
        i += 2;
      }
      continue;
    }
    out.push(c);
    i++;
  }
  return out;
}

function decodeStringToken(bytes: Uint8Array, tok: Token, font: Map<number, string> | undefined): string {
  if (font === undefined) return "";
  const opening = bytes[tok.start];
  if (opening === 0x3c /* < hex string */) {
    const hex = Buffer.from(bytes.slice(tok.start + 1, tok.end - 1))
      .toString("latin1")
      .replace(/[^0-9A-Fa-f]/g, "");
    let out = "";
    for (let i = 0; i + 4 <= hex.length; i += 4) {
      out += font.get(parseInt(hex.slice(i, i + 4), 16)) ?? "";
    }
    return out;
  }
  if (opening === 0x28 /* ( literal string */) {
    const raw = decodeLiteralStringBytes(bytes, tok.start, tok.end);
    let out = "";
    for (let i = 0; i + 2 <= raw.length; i += 2) {
      out += font.get((raw[i]! << 8) | raw[i + 1]!) ?? "";
    }
    return out;
  }
  return "";
}

// Replays just enough of a marked-content region's operators - `Tf` to track
// which font is active, `Tj`/`TJ` (or any bare string operand, since nothing
// else in a leaf text run's content is a string) to pull out its glyph codes
// - to reconstruct the Unicode text it renders.
function decodeTextInRegion(bytes: Uint8Array, fontMaps: Map<string, Map<number, string>>): string {
  const tokens = tokenize(bytes);
  let currentFont: Map<number, string> | undefined;
  let result = "";

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;

    if (tok.isOperator && tok.text === "Tf") {
      const nameTok = tokens[i - 2];
      if (nameTok !== undefined && bytes[nameTok.start] === 0x2f) {
        const raw = Buffer.from(bytes.slice(nameTok.start, nameTok.end)).toString("latin1");
        currentFont = fontMaps.get(raw);
      }
      continue;
    }

    if (!tok.isOperator && tok.text === "" && (bytes[tok.start] === 0x3c || bytes[tok.start] === 0x28)) {
      result += decodeStringToken(bytes, tok, currentFont);
    }
  }

  return result;
}

type Rect = [number, number, number, number]; // [llx, lly, urx, ury]

// A handful of Link annotations have no `/Link` structure element pointing
// back at them at all (Chrome never tagged them - seen here for bare-URL
// citations), so there's no MCID to look up. Falls back to replaying the
// page's content stream well enough to track where each `Tj`/`TJ` actually
// lands (via `q`/`Q`/`cm` for the CTM and `BT`/`Tm`/`Td`/`TD` for the text
// matrix - the same CTM-tracking approach `figureBBox.ts` uses for images),
// and collects the text of every glyph run whose origin falls inside the
// annotation's own `/Rect`. Good enough for a short, single-line link; not
// a general text-extraction engine.
function extractTextInRect(bytes: Uint8Array, fontMaps: Map<string, Map<number, string>>, rect: Rect): string {
  const [rllx, rlly, rurx, rury] = rect;
  const tokens = tokenize(bytes);

  let ctm: Matrix = IDENTITY;
  const ctmStack: Matrix[] = [];
  let tm: Matrix = IDENTITY;
  let currentFont: Map<number, string> | undefined;
  let lastOperatorEnd = 0;
  let lastOpIdx = -1;
  let result = "";

  const numsBetween = (start: number, end: number): number[] => {
    const s = Buffer.from(bytes.slice(start, end)).toString("latin1").trim();
    return s.length === 0 ? [] : s.split(/\s+/).map(Number);
  };

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;
    if (!tok.isOperator) continue;
    const text = tok.text;

    if (text === "q") {
      ctmStack.push(ctm);
    } else if (text === "Q") {
      ctm = ctmStack.pop() ?? IDENTITY;
    } else if (text === "cm") {
      const nums = numsBetween(lastOperatorEnd, tok.start);
      if (nums.length >= 6 && nums.every(Number.isFinite)) ctm = multiply(nums.slice(0, 6) as Matrix, ctm);
    } else if (text === "BT") {
      tm = IDENTITY;
    } else if (text === "Tm") {
      const nums = numsBetween(lastOperatorEnd, tok.start);
      if (nums.length >= 6 && nums.every(Number.isFinite)) tm = nums.slice(0, 6) as Matrix;
    } else if (text === "Td" || text === "TD") {
      const nums = numsBetween(lastOperatorEnd, tok.start);
      if (nums.length >= 2 && nums.every(Number.isFinite)) tm = multiply([1, 0, 0, 1, nums[0]!, nums[1]!], tm);
    } else if (text === "Tf") {
      const nameTok = tokens[i - 2];
      if (nameTok !== undefined && bytes[nameTok.start] === 0x2f) {
        const raw = Buffer.from(bytes.slice(nameTok.start, nameTok.end)).toString("latin1");
        currentFont = fontMaps.get(raw);
      }
    } else if (text === "Tj" || text === "TJ") {
      const [px, py] = apply(multiply(tm, ctm), 0, 0);
      if (px >= rllx - 2 && px <= rurx + 2 && py >= rlly - 2 && py <= rury + 2) {
        for (let j = lastOpIdx + 1; j < i; j++) {
          const opTok = tokens[j]!;
          if (opTok.text === "" && (bytes[opTok.start] === 0x3c || bytes[opTok.start] === 0x28)) {
            result += decodeStringToken(bytes, opTok, currentFont);
          }
        }
      }
    }

    lastOperatorEnd = tok.end;
    lastOpIdx = i;
  }

  return result;
}

/**
 * PAC: "Content entry on annotation exists, but is only comprised of
 * whitespaces" - a Link annotation's `/Contents` (the alternate description
 * a screen reader falls back to) is present but empty, or missing outright.
 * The real accessible name for a link already lives in the structure tree -
 * a `/Link` element's children are the `/MCR`s for its visible text plus one
 * `/OBJR` pointing back at this very annotation - so this walks every
 * `/Link`, decodes the actual rendered text of its `/MCR` children (via each
 * page's font `/ToUnicode` CMaps, since the glyph codes in `Tj`/`TJ` aren't
 * readable on their own), and writes that text into the annotation's
 * `/Contents` whenever it's currently missing or blank. Links that already
 * carry a real, non-blank `/Contents` are left untouched.
 *
 * A few Link annotations (bare-URL citations, seen in this document) have no
 * `/Link` structure element at all, so there's no MCID-based text to find
 * this way. For any annotation still without `/Contents` after the pass
 * above, a second pass falls back to `extractTextInRect` - replaying the
 * page's content stream to find whatever text actually renders inside the
 * annotation's own `/Rect`.
 */
export async function fillLinkContents(pdfBytes: Uint8Array): Promise<Uint8Array> {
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

  function resolveDict(kid: PDFObject): PDFDict | undefined {
    if (kid instanceof PDFRef) return context.lookupMaybe(kid, PDFDict);
    if (kid instanceof PDFDict) return kid;
    return undefined;
  }

  const pagesByObjNum = new Map<number, PDFPage>();
  for (const page of pdfDoc.getPages()) pagesByObjNum.set(page.ref.objectNumber, page);

  const pageTextCache = new Map<number, string>();
  const pageFontMapCache = new Map<number, Map<string, Map<number, string>>>();

  function getPageText(objNum: number): string {
    const cached = pageTextCache.get(objNum);
    if (cached !== undefined) return cached;

    const page = pagesByObjNum.get(objNum);
    let text = "";
    if (page !== undefined) {
      const contents = page.node.Contents();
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
      const parts: string[] = [];
      for (const raw of streams) {
        try {
          parts.push(Buffer.from(decodePDFRawStream(raw).decode()).toString("latin1"));
        } catch {
          // skip streams we can't decode
        }
      }
      text = parts.join("\n");
    }

    pageTextCache.set(objNum, text);
    return text;
  }

  function getFontMaps(objNum: number): Map<string, Map<number, string>> {
    const cached = pageFontMapCache.get(objNum);
    if (cached !== undefined) return cached;

    const result = new Map<string, Map<number, string>>();
    const page = pagesByObjNum.get(objNum);
    const fontDict = page?.node.Resources()?.lookupMaybe(NAME.Font, PDFDict);
    if (fontDict !== undefined) {
      for (const key of fontDict.keys()) {
        const fRef = fontDict.get(key);
        const fDict = fRef instanceof PDFRef ? context.lookupMaybe(fRef, PDFDict) : fRef instanceof PDFDict ? fRef : undefined;
        if (fDict === undefined) continue;
        const tuRef = fDict.get(NAME.ToUnicode);
        const tuStream = tuRef instanceof PDFRef ? context.lookup(tuRef) : tuRef;
        if (!(tuStream instanceof PDFRawStream)) continue;
        try {
          const decoded = Buffer.from(decodePDFRawStream(tuStream).decode()).toString("latin1");
          result.set(key.asString(), parseToUnicodeCMap(decoded));
        } catch {
          // skip fonts whose ToUnicode stream can't be decoded
        }
      }
    }

    pageFontMapCache.set(objNum, result);
    return result;
  }

  function extractMcidText(pageRef: PDFRef, mcid: number): string {
    const text = getPageText(pageRef.objectNumber);
    const pattern = new RegExp(`/[^\\s/<>()\\[\\]{}]+\\s*<<[^>]*/MCID\\s+${mcid}\\b[^>]*>>\\s*BDC`);
    const m = pattern.exec(text);
    if (m === null) return "";
    const regionStart = m.index + m[0].length;
    const emcIdx = text.indexOf("EMC", regionStart);
    if (emcIdx === -1) return "";
    const regionBytes = Buffer.from(text.slice(regionStart, emcIdx), "latin1");
    return decodeTextInRegion(regionBytes, getFontMaps(pageRef.objectNumber));
  }

  const updates: { annotRef: PDFRef; text: string }[] = [];

  function walk(kEntry: PDFObject | undefined, inheritedPg: PDFObject | undefined): void {
    for (const kid of expandK(kEntry)) {
      const dict = resolveDict(kid);
      if (dict === undefined) continue;
      if (isContentItem(dict)) continue;
      const ownPg = dict.get(NAME.Pg) ?? inheritedPg;

      if (dict.get(NAME.S) === NAME.Link) {
        let text = "";
        // Usually exactly one annotation per `/Link`, but a link whose
        // clickable area is split across a line break can have two -
        // both get the same text, rather than letting the second
        // silently overwrite the first.
        const annotRefs: PDFRef[] = [];
        for (const linkKid of expandK(dict.get(NAME.K))) {
          const linkKidDict = resolveDict(linkKid);
          if (linkKidDict === undefined || !isContentItem(linkKidDict)) continue;
          const type = linkKidDict.get(NAME.Type);
          if (type === NAME.MCR) {
            const mcidObj = linkKidDict.get(NAME.MCID);
            const pg = linkKidDict.get(NAME.Pg) ?? ownPg;
            if (mcidObj instanceof PDFNumber && pg instanceof PDFRef) {
              text += extractMcidText(pg, mcidObj.asNumber());
            }
          } else if (type === NAME.OBJR) {
            const obj = linkKidDict.get(NAME.Obj);
            if (obj instanceof PDFRef) annotRefs.push(obj);
          }
        }
        const trimmed = text.trim().replace(/\s+/g, " ");
        if (trimmed.length > 0) {
          for (const annotRef of annotRefs) updates.push({ annotRef, text: trimmed });
        }
      }

      walk(dict.get(NAME.K), ownPg);
    }
  }
  walk(structTreeRoot.get(NAME.K), undefined);

  let changed = false;

  const hasRealContents = (annotDict: PDFDict): boolean => {
    const existing = annotDict.get(NAME.Contents);
    const existingText = existing instanceof PDFString || existing instanceof PDFHexString ? existing.decodeText() : undefined;
    return existingText !== undefined && existingText.trim().length > 0;
  };

  for (const { annotRef, text } of updates) {
    const annotDict = context.lookupMaybe(annotRef, PDFDict);
    if (annotDict === undefined || hasRealContents(annotDict)) continue;
    annotDict.set(NAME.Contents, PDFHexString.fromText(text));
    changed = true;
  }

  // Second pass: any Link annotation with no `/Link` structure element at
  // all (so the loop above never even considered it) falls back to reading
  // whatever text renders inside its own `/Rect`.
  for (const page of pdfDoc.getPages()) {
    const annots = page.node.Annots();
    if (annots === undefined) continue;

    let pageText: string | undefined;
    for (let i = 0; i < annots.size(); i++) {
      const annotRef = annots.get(i);
      const annotDict = annotRef instanceof PDFRef ? context.lookupMaybe(annotRef, PDFDict) : undefined;
      if (annotDict === undefined || annotDict.get(NAME.Subtype) !== NAME.Link || hasRealContents(annotDict)) continue;

      const rectArray = annotDict.lookupMaybe(NAME.Rect, PDFArray);
      if (rectArray === undefined || rectArray.size() < 4) continue;
      const rect = [0, 1, 2, 3].map((i2) => {
        const n = rectArray.lookupMaybe(i2, PDFNumber);
        return n?.asNumber() ?? 0;
      }) as Rect;

      if (pageText === undefined) pageText = getPageText(page.ref.objectNumber);
      const found = extractTextInRect(Buffer.from(pageText, "latin1"), getFontMaps(page.ref.objectNumber), rect);
      const trimmed = found.trim().replace(/\s+/g, " ");
      if (trimmed.length === 0) continue;

      annotDict.set(NAME.Contents, PDFHexString.fromText(trimmed));
      changed = true;
    }
  }

  if (!changed) return pdfBytes;
  return pdfDoc.save();
}
