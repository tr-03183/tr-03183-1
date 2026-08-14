import zlib from "node:zlib";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFObject, PDFRawStream, PDFRef, decodePDFRawStream } from "pdf-lib";
import { tokenize } from "@/contentStreamTokenizer.js";

const NAME = {
  Filter: PDFName.of("Filter"),
  FlateDecode: PDFName.of("FlateDecode"),
  Contents: PDFName.of("Contents"),
};

// [a, b, c, d, e, f]:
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

const FILL_OPS = new Set(["rg", "g", "k", "sc", "scn"]);
const STROKE_OPS = new Set(["RG", "G", "K", "SC", "SCN"]);

// Tag names whose *direct* `/Artifact` children (see pathArtifacts.ts's
// `CELL_TAG_NAMES`, which wraps a cell's/inline element's own decorative
// path in a nested artifact right where it's drawn) get relocated out to
// the top level here too, same as artifacts that were already top-level.
const RELOCATABLE_ARTIFACT_PARENT_TAGS = new Set(["/TD", "/TH", "/Span"]);

// The graphics state we snapshot at the point an artifact begins, and
// replay explicitly when relocating it - everything a self-contained,
// state-neutral artifact's appearance could depend on that isn't visible
// in its own token span.
interface GState {
  ctm: Matrix;
  csFill?: string;
  csStroke?: string;
  fill?: string;
  stroke?: string;
  lineWidth?: string;
  gs?: string;
}

function cloneState(s: GState): GState {
  return { ...s };
}

interface ArtifactSpan {
  start: number; // right after the previous operator - where this artifact's own tag-name operand begins
  end: number; // right after the matching EMC
  entryState: GState;
}

// Finds every `/Artifact` region that's either top-level (not nested inside
// any other marked content) or a direct child of a `/TD`, `/TH`, or `/Span`
// tag (see `RELOCATABLE_ARTIFACT_PARENT_TAGS`), whose own token span
// contains no state-changing operator (q, Q, cm, color/colorspace/
// line-width/ExtGState setters) - i.e. one that's a "pure" self-contained
// draw whose appearance depends only on the graphics state already active
// when it starts, not on anything it sets itself. Only these are safe to
// relocate without a full interpreter that could also *restore* state for
// whatever used to follow them.
function findRelocatableArtifacts(bytes: Uint8Array): ArtifactSpan[] {
  const tokens = tokenize(bytes);
  const spans: ArtifactSpan[] = [];

  let state: GState = { ctm: IDENTITY };
  const stateStack: GState[] = [];
  let mcDepth = 0;
  // Tag name (e.g. "/TD", "/Artifact") of each currently-open BDC/BMC
  // region, innermost last - used only to detect the cell/span case below.
  const mcTagStack: (string | undefined)[] = [];
  let lastOperatorEnd = 0;

  let candidate: { start: number; entryState: GState; unsafe: boolean; parentDepth: number } | null = null;
  const markUnsafe = () => {
    if (candidate !== null) candidate.unsafe = true;
  };

  for (const tok of tokens) {
    if (!tok.isOperator) continue;
    const text = tok.text;

    if (text === "BI") break; // inline image - stop rather than risk misreading its data

    if (text === "q") {
      stateStack.push(cloneState(state));
      markUnsafe();
      lastOperatorEnd = tok.end;
      continue;
    }
    if (text === "Q") {
      state = stateStack.pop() ?? { ctm: IDENTITY };
      markUnsafe();
      lastOperatorEnd = tok.end;
      continue;
    }
    if (text === "cm") {
      const operandText = Buffer.from(bytes.slice(lastOperatorEnd, tok.start)).toString("latin1").trim();
      const nums = operandText.length > 0 ? operandText.split(/\s+/).map(Number) : [];
      if (nums.length >= 6 && nums.every((n) => Number.isFinite(n))) {
        const m: Matrix = [nums[0]!, nums[1]!, nums[2]!, nums[3]!, nums[4]!, nums[5]!];
        state.ctm = multiply(m, state.ctm);
      }
      markUnsafe();
      lastOperatorEnd = tok.end;
      continue;
    }
    if (text === "cs" || text === "CS" || FILL_OPS.has(text) || STROKE_OPS.has(text) || text === "w" || text === "gs") {
      const raw = Buffer.from(bytes.slice(lastOperatorEnd, tok.end)).toString("latin1").trim();
      if (text === "cs") state.csFill = raw;
      else if (text === "CS") state.csStroke = raw;
      else if (FILL_OPS.has(text)) state.fill = raw;
      else if (STROKE_OPS.has(text)) state.stroke = raw;
      else if (text === "w") state.lineWidth = raw;
      else if (text === "gs") state.gs = raw;
      markUnsafe();
      lastOperatorEnd = tok.end;
      continue;
    }

    if (text === "BDC" || text === "BMC") {
      const operandSpan = Buffer.from(bytes.slice(lastOperatorEnd, tok.start)).toString("latin1");
      const isArtifact = /^\s*\/Artifact\b/.test(operandSpan);
      const parentTag = mcTagStack[mcTagStack.length - 1];
      const eligibleParentDepth =
        mcDepth === 0 || (mcDepth === 1 && parentTag !== undefined && RELOCATABLE_ARTIFACT_PARENT_TAGS.has(parentTag));
      if (eligibleParentDepth && isArtifact && candidate === null) {
        candidate = { start: lastOperatorEnd, entryState: cloneState(state), unsafe: false, parentDepth: mcDepth };
      }
      const tagNameMatch = operandSpan.match(/^\s*(\/[^\s/<>()[\]{}]+)/);
      mcTagStack.push(tagNameMatch?.[1]);
      mcDepth++;
      lastOperatorEnd = tok.end;
      continue;
    }
    if (text === "EMC") {
      mcDepth = Math.max(0, mcDepth - 1);
      mcTagStack.pop();
      if (candidate !== null && mcDepth === candidate.parentDepth) {
        if (!candidate.unsafe) {
          spans.push({ start: candidate.start, end: tok.end, entryState: candidate.entryState });
        }
        candidate = null;
      }
      lastOperatorEnd = tok.end;
      continue;
    }

    lastOperatorEnd = tok.end;
  }

  return spans;
}

function buildReorderedStream(bytes: Uint8Array, spans: ArtifactSpan[]): Uint8Array | undefined {
  if (spans.length === 0) return undefined;
  const sorted = [...spans].sort((a, b) => a.start - b.start);

  const relocated: Buffer[] = [];
  for (const span of sorted) {
    const lines: string[] = [];
    const [a, b, c, d, e, f] = span.entryState.ctm;
    lines.push(`${a} ${b} ${c} ${d} ${e} ${f} cm`);
    if (span.entryState.csStroke !== undefined) lines.push(span.entryState.csStroke);
    if (span.entryState.csFill !== undefined) lines.push(span.entryState.csFill);
    if (span.entryState.stroke !== undefined) lines.push(span.entryState.stroke);
    if (span.entryState.fill !== undefined) lines.push(span.entryState.fill);
    if (span.entryState.lineWidth !== undefined) lines.push(span.entryState.lineWidth);
    if (span.entryState.gs !== undefined) lines.push(span.entryState.gs);

    relocated.push(Buffer.from(`q\n${lines.join("\n")}\n`, "latin1"));
    relocated.push(Buffer.from(bytes.slice(span.start, span.end)));
    relocated.push(Buffer.from("\nQ\n", "latin1"));
  }

  const remaining: Buffer[] = [];
  let cursor = 0;
  for (const span of sorted) {
    remaining.push(Buffer.from(bytes.slice(cursor, span.start)));
    cursor = span.end;
  }
  remaining.push(Buffer.from(bytes.slice(cursor)));

  return new Uint8Array(Buffer.concat([...relocated, ...remaining]));
}

/**
 * Moves every self-contained `/Artifact` region in a page's content stream
 * to the very front, ahead of all real (tagged) content - each wrapped in
 * its own `q ... Q` with the graphics state (CTM, color, line width,
 * ExtGState) it depended on at its original position explicitly replayed,
 * so its appearance is unchanged even though where it sits in the stream
 * is not. This includes artifacts nested directly inside a `/TD`, `/TH`, or
 * `/Span` tag (see pathArtifacts.ts) - those get pulled out of the
 * enclosing tag's own region entirely, not just reordered within it.
 * Regions that set any graphics state themselves (so relocating them could
 * change what state something *else* inherits) are left where they are
 * rather than risk it.
 */
export async function reorderArtifactsToTop(pdfBytes: Uint8Array): Promise<Uint8Array> {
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

      const spans = findRelocatableArtifacts(decoded);
      const modified = buildReorderedStream(decoded, spans);
      if (modified === undefined) continue;

      const streamRef = context.getObjectRef(rawStream);
      if (streamRef === undefined) continue;

      const encoded = filter === NAME.FlateDecode ? zlib.deflateSync(modified) : modified;
      context.assign(streamRef, PDFRawStream.of(rawStream.dict, encoded));
    }
  }

  return pdfDoc.save();
}
