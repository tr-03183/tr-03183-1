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
  P: PDFName.of("P"),
  Type: PDFName.of("Type"),
  MCR: PDFName.of("MCR"),
  OBJR: PDFName.of("OBJR"),
  Table: PDFName.of("Table"),
  TR: PDFName.of("TR"),
  TD: PDFName.of("TD"),
  TH: PDFName.of("TH"),
  Caption: PDFName.of("Caption"),
  Pg: PDFName.of("Pg"),
  MCID: PDFName.of("MCID"),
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
 * Chrome's tagged-PDF export gets two things wrong about every `/Table` it
 * emits here:
 *  - The table's own CSS border/grid lines (drawn as raw `re f` rectangles)
 *    are wrapped in `/Table <</MCID n>> BDC` directly inside the Table's own
 *    `/K`, as if they were a row - real content attached straight to the
 *    Table with no `/TR` in between (PAC: "Invalid use of a TR structure
 *    element"). They're purely decorative, so this drops them from the tag
 *    tree entirely and re-marks them as `/Artifact <</Type /Layout>>`,
 *    exactly like `markListLabelsAsArtifacts` does for list bullets.
 *  - Two distinct things produce a `/TR` with fewer cells than the table's
 *    real column count, and they have to be told apart by *position*, not
 *    cell count, since either can end up at exactly one surviving cell:
 *      - When a table is too tall for one page, Paged.js splits it into a
 *        separate `<table>` per page (each tagged as its own `/Table`),
 *        tearing a row that straddles the break into two `<tr>`s - one per
 *        page. Both keep a `<td>` for every column, but whichever side of
 *        the break a given column's content doesn't fall on renders as a
 *        completely empty `<td>` (no text node at all), which Chrome tags
 *        as nothing rather than an empty `/TD`. This kind of short row is
 *        therefore always either the table's very last `/TR` (missing its
 *        trailing columns, whose content continues on the next page) or
 *        its first data `/TR` right after the header (missing its leading
 *        columns, whose content was exhausted on the previous page) -
 *        never a row in the middle. It's a real row and stays one: padded
 *        back out to the full column count with content-free placeholder
 *        `/TD`s (at the end for the former, at the start for the latter).
 *      - When an AsciiDoc table title (`.Title` above a `[cols=...]`
 *        table) sits right after a preceding table with nothing else in
 *        between, Chrome sometimes tags the two as a single `/Table`,
 *        with the title ending up as a `/TR` holding exactly one
 *        `/TD`/`/TH` - again short, but this one can only ever appear
 *        *away* from either boundary position above (a split fragment's
 *        short row is exhaustively one of those two spots; anything short
 *        elsewhere cannot be one). Since the text itself is real content
 *        (not decoration) and not a table row at all, this retypes it as
 *        `/Caption` and unwraps its lone cell (a `/Caption` can hold a
 *        `/P` directly; a `/TD` cannot legally sit outside a `/TR`), then
 *        moves it to the front of the Table's children - every other,
 *        never-broken table in this document keeps its `/Caption` first,
 *        and a `/Caption` sitting after a `/TR` is its own "invalid use"
 *        finding.
 *    Any other cell-count mismatch (2+ but short, away from either
 *    boundary) is a genuinely different shape and is left untouched
 *    rather than guessed at.
 */
export async function fixTableStructure(pdfBytes: Uint8Array): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const context = pdfDoc.context;

  const structTreeRootRef = pdfDoc.catalog.get(NAME.StructTreeRoot);
  if (!(structTreeRootRef instanceof PDFRef)) return pdfBytes;
  const structTreeRoot = context.lookup(structTreeRootRef, PDFDict);

  const refKey = (ref: PDFRef) => `${ref.objectNumber} ${ref.generationNumber}`;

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

  function resolveStructDict(kid: PDFObject): PDFDict | undefined {
    if (kid instanceof PDFRef) return context.lookupMaybe(kid, PDFDict);
    if (kid instanceof PDFDict) return kid;
    return undefined;
  }

  function cellsOf(trDict: PDFDict): PDFObject[] {
    return expandK(trDict.get(NAME.K)).filter((k) => {
      const d = resolveStructDict(k);
      return d !== undefined && !isContentItem(d);
    });
  }

  function isHeaderRow(trDict: PDFDict): boolean {
    const cells = cellsOf(trDict);
    return cells.length > 0 && cells.every((k) => resolveStructDict(k)?.get(NAME.S) === NAME.TH);
  }

  function modeOf(counts: number[]): number {
    const freq = new Map<number, number>();
    for (const c of counts) freq.set(c, (freq.get(c) ?? 0) + 1);
    let best = counts[0]!;
    let bestFreq = 0;
    for (const [c, f] of freq) {
      if (f > bestFreq) {
        best = c;
        bestFreq = f;
      }
    }
    return best;
  }

  // `tableKids` is the already-cleaned (artifact-dropped) list of a
  // /Table's direct children. Finds the table's true column count from its
  // header row(s) (always complete - the header is cloned whole onto every
  // split fragment) or, lacking a header, the most common data row width,
  // then fixes up every row that falls short of it:
  //  - a short row at the very start (right after the header) or the very
  //    end of the table is a split-row fragment (see module doc) - padded
  //    back out to the full column count with content-free placeholder
  //    `/TD`s, never touched as a possible caption (a genuine split
  //    fragment can just as easily land at exactly one real cell as a
  //    merged-in title can - position, not cell count, is what tells them
  //    apart: a split fragment is always first-or-last, a merged title
  //    never is);
  //  - a short row anywhere else in the middle, with exactly one real
  //    cell, cannot be a split fragment (those only ever occur at the
  //    boundary) - it's a merged-in table title (see module doc), retyped
  //    to `/Caption` with its lone cell unwrapped;
  //  - anything else (a middle row with 2+ but not the full count) is a
  //    genuinely different shape and is left untouched rather than guessed at.
  function fixShortRows(tableKids: PDFObject[], inheritedPg: PDFObject | undefined): void {
    const trEntries = tableKids
      .map((k) => ({ k, d: resolveStructDict(k) }))
      .filter((e): e is { k: PDFObject; d: PDFDict } => e.d !== undefined && e.d.get(NAME.S) === NAME.TR);
    if (trEntries.length === 0) return;

    let headerRunLength = 0;
    while (headerRunLength < trEntries.length && isHeaderRow(trEntries[headerRunLength]!.d)) headerRunLength++;

    const headerCounts = trEntries.slice(0, headerRunLength).map((e) => cellsOf(e.d).length);
    const dataCounts = trEntries
      .slice(headerRunLength)
      .map((e) => cellsOf(e.d).length)
      .filter((c) => c > 0);
    const fullCount = headerCounts.length > 0 ? Math.max(...headerCounts) : dataCounts.length > 0 ? modeOf(dataCounts) : 0;
    if (fullCount === 0) return;

    trEntries.forEach((entry, i) => {
      const cells = cellsOf(entry.d);
      if (cells.length === 0 || cells.length >= fullCount) return;
      if (!(entry.k instanceof PDFRef)) return;

      const isFirstDataRow = i === headerRunLength;
      const isLastRow = i === trEntries.length - 1;

      if (isFirstDataRow || isLastRow) {
        const missing = fullCount - cells.length;
        const rowPg = entry.d.get(NAME.Pg) ?? inheritedPg;
        const placeholders: PDFObject[] = [];
        for (let n = 0; n < missing; n++) {
          const td = PDFDict.withContext(context);
          td.set(NAME.S, NAME.TD);
          td.set(NAME.P, entry.k);
          if (rowPg !== undefined) td.set(NAME.Pg, rowPg);
          placeholders.push(td);
        }

        const existing = expandK(entry.d.get(NAME.K));
        const newEntries = isFirstDataRow ? [...placeholders, ...existing] : [...existing, ...placeholders];
        entry.d.set(NAME.K, packK(newEntries)!);
        padded = true;
        return;
      }

      if (cells.length !== 1) return;
      const cellKid = cells[0]!;
      const cellDict = resolveStructDict(cellKid);
      if (!(cellKid instanceof PDFRef) || cellDict === undefined) return;

      entry.d.set(NAME.S, NAME.Caption);
      reparented.set(refKey(cellKid), entry.k);
      removedRefs.push(cellKid);
      entry.d.set(NAME.K, packK(expandK(cellDict.get(NAME.K))) ?? context.obj([]));
    });
  }

  // Content items dropped as decorative border artifacts.
  const artifactized: ContentItemRef[] = [];
  // Cell refs removed by unwrapping a stray one-cell /TR into /Caption,
  // mapped to the /Caption (the same /TR ref, just retyped) that now owns
  // its former children directly.
  const reparented = new Map<string, PDFRef>();
  const removedRefs: PDFRef[] = [];
  let padded = false;
  let reordered = false;

  function process(dict: PDFDict, inheritedPg: PDFObject | undefined): void {
    const isTable = dict.get(NAME.S) === NAME.Table;
    const kept: PDFObject[] = [];

    for (const kid of expandK(dict.get(NAME.K))) {
      if (kid instanceof PDFNumber) {
        const pg = inheritedPg;
        if (isTable && pg instanceof PDFRef) {
          artifactized.push({ pageRef: pg, mcid: kid.asNumber() });
          continue;
        }
        kept.push(kid);
        continue;
      }

      const kidDict = resolveStructDict(kid);
      if (kidDict === undefined) {
        kept.push(kid);
        continue;
      }

      if (isContentItem(kidDict)) {
        if (isTable) {
          const mcidObj = kidDict.get(NAME.MCID);
          const pg = kidDict.get(NAME.Pg) ?? inheritedPg;
          if (mcidObj instanceof PDFNumber && pg instanceof PDFRef) {
            artifactized.push({ pageRef: pg, mcid: mcidObj.asNumber() });
            continue;
          }
        }
        kept.push(kid);
        continue;
      }

      const ownPg = kidDict.get(NAME.Pg) ?? inheritedPg;

      process(kidDict, ownPg);
      kept.push(kid);
    }

    if (isTable) fixShortRows(kept, inheritedPg);

    // A retyped-in-place Caption (see above) stays wherever its stray /TR
    // happened to sit - typically right after the first header row, since
    // that's where the merged-in title landed. Every naturally-correct
    // table in this document has its /Caption first, before any /TR; move
    // it there too so retyped tables match that same expected shape.
    if (isTable) {
      const isCaption = (k: PDFObject) => resolveStructDict(k)?.get(NAME.S) === NAME.Caption;
      const captions = kept.filter(isCaption);
      if (captions.length > 0 && !captions.every((_, i) => isCaption(kept[i]!))) {
        const rest = kept.filter((k) => !isCaption(k));
        kept.length = 0;
        kept.push(...captions, ...rest);
        reordered = true;
      }
    }

    const newK = packK(kept);
    if (newK === undefined) dict.delete(NAME.K);
    else dict.set(NAME.K, newK);
  }

  process(structTreeRoot, undefined);

  if (reparented.size === 0 && artifactized.length === 0 && !padded && !reordered) return pdfBytes;

  if (reparented.size > 0) {
    remapParentTree(context, structTreeRoot, reparented, refKey);
    removedRefs.forEach((ref) => context.delete(ref));
  }

  if (artifactized.length > 0) {
    clearParentTreeEntries(context, structTreeRoot, artifactized);
    rewriteContentStreamTags(pdfDoc, artifactized);
  }

  return pdfDoc.save();
}

function remapParentTree(
  context: PDFDocument["context"],
  structTreeRoot: PDFDict,
  reparented: Map<string, PDFRef>,
  refKey: (ref: PDFRef) => string,
): void {
  const parentTreeRef = structTreeRoot.get(NAME.ParentTree);
  if (parentTreeRef === undefined) return;
  const parentTree = context.lookupMaybe(parentTreeRef, PDFDict);
  if (parentTree === undefined) return;

  const remapSingleRef = (value: PDFObject): PDFObject => {
    if (value instanceof PDFRef) return reparented.get(refKey(value)) ?? value;
    return value;
  };

  const remapNumsValue = (numsArray: PDFArray, index: number): void => {
    const raw = numsArray.get(index);
    const resolved = raw instanceof PDFRef ? context.lookup(raw) : raw;
    const asArray = resolved instanceof PDFArray ? resolved : undefined;
    if (asArray !== undefined) {
      for (let i = 0; i < asArray.size(); i++) {
        asArray.set(i, remapSingleRef(asArray.get(i)));
      }
      return;
    }
    numsArray.set(index, remapSingleRef(raw));
  };

  const walk = (nodeDict: PDFDict): void => {
    const kids = nodeDict.lookupMaybe(NAME.Kids, PDFArray);
    if (kids !== undefined) {
      for (let i = 0; i < kids.size(); i++) {
        const kidDict = context.lookupMaybe(kids.get(i), PDFDict);
        if (kidDict !== undefined) walk(kidDict);
      }
      return;
    }

    const nums = nodeDict.lookupMaybe(NAME.Nums, PDFArray);
    if (nums === undefined) return;
    for (let i = 1; i < nums.size(); i += 2) {
      remapNumsValue(nums, i);
    }
  };

  walk(parentTree);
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
