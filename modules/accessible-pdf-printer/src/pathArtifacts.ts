import zlib from "node:zlib";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFObject, PDFRawStream, PDFRef, decodePDFRawStream } from "pdf-lib";
import { tokenize } from "@/contentStreamTokenizer.js";

// Path construction operators - build up the current path without painting it.
const PATH_CONSTRUCTION_OPS = new Set(["m", "l", "c", "v", "y", "h", "re"]);
// Path painting operators - end the current path, with or without visible ink
// (e.g. `n` is a no-op paint, commonly used to just establish a clip region).
const PATH_PAINT_OPS = new Set(["S", "s", "f", "F", "f*", "B", "B*", "b", "b*", "n"]);
// Clipping-mode operators: legal between a path's construction ops and its
// paint op, without ending the path object.
const CLIP_OPS = new Set(["W", "W*"]);
const MC_BEGIN_OPS = new Set(["BMC", "BDC"]);
const MC_END_OP = "EMC";

const NAME = {
  Filter: PDFName.of("Filter"),
  FlateDecode: PDFName.of("FlateDecode"),
  Contents: PDFName.of("Contents"),
};

// Finds every path-construction-then-paint sequence, every bare `Do`
// (XObject/image invocation), and every `BT...ET` text object, that isn't
// already inside any marked-content region (tagged or artifact) and wraps
// it in `/Artifact BDC ... EMC` - paths as `/Type /Layout` (PAC's "Path
// object not tagged" finding: decorative vector graphics like CSS
// borders/rules that Chrome paints without any marked-content wrapper),
// images as `/Type /Background` (PAC's "Image object not tagged" finding:
// e.g. a CSS background-image with no accessible name for Chrome to tag),
// text as `/Type /Pagination` (real content that ended up excluded from
// the tag tree via aria-hidden - e.g. the running header/footer - but
// which Chrome doesn't automatically mark as an artifact just because it's
// untagged). Content that IS already inside some BDC/BMC (real tag or
// existing artifact) is left untouched. Returns `undefined` if nothing
// needed changing, or if the stream contains an inline image (`BI`/`ID`/
// `EI`) - this tokenizer doesn't understand the raw binary image data in
// between, so it bails out rather than risk misreading it as operators.
// Tag names (the operator's own name operand, e.g. "/TD") for which a path
// drawn *directly* inside that tag's own marked-content region - alongside
// its real text, rather than outside any marked content - still counts as
// decorative and gets wrapped as a nested artifact. Chrome draws a table
// cell's CSS border, or an inline element's (e.g. a `<span>`'s) CSS border,
// inside that element's own BDC/EMC region instead of leaving it unwrapped
// the way it does for most other decorative paths (PAC's "Path object not
// tagged" finding still fires for it, since being lumped in with the
// element's real content isn't the same as being explicitly marked
// non-content). `reorderArtifacts.ts` later pulls these nested artifacts
// back out to the top of the stream, same as top-level ones.
const CELL_TAG_NAMES = new Set(["/TD", "/TH", "/Span"]);

function wrapUntaggedContent(bytes: Uint8Array): Uint8Array | undefined {
  const tokens = tokenize(bytes);

  let mcDepth = 0;
  // Tag name (e.g. "/TD", "/Artifact") of each currently-open BDC/BMC
  // region, innermost last - used only to detect the table-cell case below.
  const mcTagStack: (string | undefined)[] = [];
  let pendingPathStart: number | null = null;
  // True from an untagged BT through its matching ET, regardless of any
  // *real* tag nested in between (e.g. a ligature's `/Span
  // <</ActualText>>`) - unlike `untaggedRunStart` below, this never gets
  // reset just because a nested tag came and went.
  let insideTextObject = false;
  // Start of the current untagged run inside the text object, if any.
  // Nested real tags split one text object into multiple untagged runs
  // (wrapped separately) around them, rather than losing the wrap entirely.
  let untaggedRunStart: number | null = null;
  // End of the most recently seen operator - i.e. where the *next*
  // operator's own operand run begins. A construction operator's numeric
  // operands precede its keyword in the byte stream, so this (not the
  // keyword's own start) is where a wrap needs to begin to keep them
  // together with it.
  let lastOperatorEnd = 0;
  const insertions: { at: number; text: string }[] = [];

  const directlyInsideCell = () => {
    const innermost = mcTagStack[mcTagStack.length - 1];
    return innermost !== undefined && CELL_TAG_NAMES.has(innermost);
  };

  for (const tok of tokens) {
    if (!tok.isOperator) continue;
    const text = tok.text;

    if (text === "BI") {
      // Inline image - this tokenizer can't safely walk its binary data.
      return undefined;
    }

    if (MC_BEGIN_OPS.has(text)) {
      const operandSpan = Buffer.from(bytes.slice(lastOperatorEnd, tok.start)).toString("latin1");
      if (mcDepth === 0) {
        pendingPathStart = null;
        if (untaggedRunStart !== null) {
          // BDC's properties operand (a name referencing Resources/Properties,
          // an inline dict, or nothing at all for BMC) precedes it here. If it
          // doesn't mention /MCID, this tag has no link to the structure tree
          // at all (e.g. a ligature's `/Span <</ActualText (fi)>>`) - it isn't
          // reachable from ParentTree either way, so there's no real content
          // here to protect; let it be absorbed into the surrounding artifact
          // wrap instead of carving the wrap around it.
          if (operandSpan.includes("MCID")) {
            // Genuinely linked to the structure tree - close out the
            // untagged run so far; it must stay out of this wrap.
            insertions.push({ at: untaggedRunStart, text: "/Artifact <</Type /Pagination>> BDC\n" });
            insertions.push({ at: lastOperatorEnd, text: "\nEMC" });
            untaggedRunStart = null;
          }
        }
      }
      // A path mid-construction can't legally straddle a marked-content
      // boundary - abandon it rather than risk wrapping across one.
      pendingPathStart = null;
      const tagNameMatch = operandSpan.match(/^\s*(\/[^\s/<>()[\]{}]+)/);
      mcTagStack.push(tagNameMatch?.[1]);
      mcDepth++;
      lastOperatorEnd = tok.end;
      continue;
    }
    if (text === MC_END_OP) {
      mcDepth = Math.max(0, mcDepth - 1);
      mcTagStack.pop();
      pendingPathStart = null;
      if (mcDepth === 0 && insideTextObject && untaggedRunStart === null) {
        // Back out of a real (structure-tree-linked) nested tag, still
        // inside the outer untagged text object - start a fresh untagged
        // run for whatever follows. If `untaggedRunStart` is still set,
        // we absorbed the nested tag instead of splitting around it, so
        // the existing run just continues uninterrupted.
        untaggedRunStart = tok.end;
      }
      lastOperatorEnd = tok.end;
      continue;
    }

    const insideCell = mcDepth > 0 && directlyInsideCell();

    if (mcDepth > 0 && !insideCell) {
      // Inside marked content (tagged or artifact, possibly a real tag
      // nested in an otherwise-untagged text object) - not our concern.
      lastOperatorEnd = tok.end;
      continue;
    }

    if (mcDepth === 0) {
      if (text === "BT") {
        insideTextObject = true;
        untaggedRunStart = lastOperatorEnd;
        lastOperatorEnd = tok.end;
        continue;
      }
      if (text === "ET") {
        if (untaggedRunStart !== null) {
          insertions.push({ at: untaggedRunStart, text: "/Artifact <</Type /Pagination>> BDC\n" });
          insertions.push({ at: tok.end, text: "\nEMC" });
        }
        insideTextObject = false;
        untaggedRunStart = null;
        lastOperatorEnd = tok.end;
        continue;
      }
      if (insideTextObject) {
        // Anything between an untagged BT and its ET (text positioning,
        // font selection, show operators, ...) travels with it as-is.
        lastOperatorEnd = tok.end;
        continue;
      }

      if (text === "Do") {
        // An XObject invocation (almost always an image here) with no
        // marked-content wrapper at all - e.g. a CSS background-image Chrome
        // never tags, since there's no accessible name to give it (PAC's
        // "Image object not tagged" finding). Wrap just this operator and
        // its own name operand. `pendingPathStart` shouldn't be active here
        // (Do doesn't belong inside a path's construction sequence), but
        // reset it defensively rather than let a stray paint operator later
        // treat it as still part of an abandoned path.
        insertions.push({ at: lastOperatorEnd, text: "/Artifact <</Type /Background>> BDC\n" });
        insertions.push({ at: tok.end, text: "\nEMC" });
        pendingPathStart = null;
        lastOperatorEnd = tok.end;
        continue;
      }
    }

    // Path construction/paint is handled both at the top level and directly
    // inside a /TD or /TH cell's own marked-content region (see
    // `CELL_TAG_NAMES` above); everything else inside a cell (its real text,
    // font/color state, ...) falls through to the catch-all below untouched.

    if (PATH_CONSTRUCTION_OPS.has(text)) {
      if (pendingPathStart === null) pendingPathStart = lastOperatorEnd;
      lastOperatorEnd = tok.end;
      continue;
    }

    if (CLIP_OPS.has(text)) {
      // Legal between construction and paint; doesn't end the path object.
      lastOperatorEnd = tok.end;
      continue;
    }

    if (PATH_PAINT_OPS.has(text)) {
      if (pendingPathStart !== null) {
        insertions.push({ at: pendingPathStart, text: "/Artifact <</Type /Layout>> BDC\n" });
        insertions.push({ at: tok.end, text: "\nEMC" });
      }
      pendingPathStart = null;
      lastOperatorEnd = tok.end;
      continue;
    }

    // Anything else appearing mid-path is unexpected for what Chrome/Skia
    // actually emits - abandon this one path rather than guess.
    pendingPathStart = null;
    lastOperatorEnd = tok.end;
  }

  if (insertions.length === 0) return undefined;

  insertions.sort((a, b) => a.at - b.at);
  const parts: Buffer[] = [];
  let cursor = 0;
  for (const ins of insertions) {
    parts.push(Buffer.from(bytes.slice(cursor, ins.at)));
    parts.push(Buffer.from(ins.text, "latin1"));
    cursor = ins.at;
  }
  parts.push(Buffer.from(bytes.slice(cursor)));
  return new Uint8Array(Buffer.concat(parts));
}

/**
 * Three kinds of real content in these PDFs end up with no marked-content
 * wrapper at all - neither a real tag nor an Artifact:
 *  - Chrome's tagged-PDF export only tags text; the vector-graphics paths
 *    it draws for CSS borders/rules (the underline under running headers,
 *    table borders, the admonition side-rule, the ToC's dotted leaders,
 *    ...) are painted directly with no wrapper (PAC's "Path object not
 *    tagged" finding, once per such path).
 *  - Likewise, an image drawn from a CSS `background-image` (no `<img>`,
 *    so no accessible name to tag it with) is painted with a bare `Do`
 *    and no wrapper either (PAC's "Image object not tagged" finding).
 *  - Content hidden from the tag tree via `aria-hidden` (the running
 *    header/footer) is excluded from the structure tree as intended, but
 *    Chrome doesn't automatically promote it to an Artifact just because
 *    it's untagged - it's simply left unmarked.
 * This wraps every one of them in `/Artifact BDC ... EMC` (paths as
 * `/Type /Layout`, images as `/Type /Background`, text as
 * `/Type /Pagination`) so they're explicitly marked as non-content,
 * without touching anything already inside some real tag or existing
 * artifact - except for one case: a table cell's own CSS border is drawn
 * *inside* its `/TD`/`/TH` region alongside its real text, rather than
 * outside any marked content, so it still needs a nested `/Artifact` wrap
 * even though it's technically "inside a real tag" (see `CELL_TAG_NAMES`).
 */
export async function markUntaggedContentAsArtifacts(pdfBytes: Uint8Array): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const context = pdfDoc.context;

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

  for (const page of pdfDoc.getPages()) {
    for (const rawStream of collectStreams(page.node.Contents())) {
      const filter = rawStream.dict.get(NAME.Filter);
      const isPlainFlate = filter === undefined || filter === NAME.FlateDecode;
      if (!isPlainFlate) continue;

      let decoded: Uint8Array;
      try {
        decoded = decodePDFRawStream(rawStream).decode();
      } catch {
        continue;
      }

      const modified = wrapUntaggedContent(decoded);
      if (modified === undefined) continue;

      const streamRef = context.getObjectRef(rawStream);
      if (streamRef === undefined) continue;

      const encoded = filter === NAME.FlateDecode ? zlib.deflateSync(modified) : modified;
      context.assign(streamRef, PDFRawStream.of(rawStream.dict, encoded));
    }
  }

  return pdfDoc.save();
}
