import zlib from "node:zlib";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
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
  Alt: PDFName.of("Alt"),
  ActualText: PDFName.of("ActualText"),
  E: PDFName.of("E"),
  Pg: PDFName.of("Pg"),
  MCID: PDFName.of("MCID"),
  Filter: PDFName.of("Filter"),
  FlateDecode: PDFName.of("FlateDecode"),
  Contents: PDFName.of("Contents"),
};

// A /P is a block-level container; nested directly inside a heading, a
// link, another /P, or a bold run (still tagged /Strong at this point in
// the pipeline - renameStrongToSpan runs after this step), it's
// structurally wrong, even though Chrome emits it constantly - all four are
// meant to hold only inline content. These are the parent roles whose
// direct /P child gets flattened away.
const UNWRAP_UNDER = new Set(["H1", "H2", "H3", "H4", "H5", "H6", "Link", "P", "Strong"].map((s) => PDFName.of(s)));

const PROTECTED_ATTRIBUTES = [NAME.Alt, NAME.ActualText, NAME.E];

interface TagRewrite {
  mcid: number;
  newTag: PDFName;
}

/**
 * Chrome often wraps a heading's, a link's, a bold run's, or an ordinary
 * paragraph's text in a nested `/P`, even though all four are meant to
 * directly contain inline content - a `/P` inside an `/H2`, `/Link`,
 * `/Strong`, or another `/P` is a block-inside-inline structural error
 * (PAC: "possible inappropriate use of a P structure element" - a `/P`
 * whose only job is wrapping another `/P` doesn't look like a real
 * paragraph; seen for a paragraph that's entirely bold, where the whole
 * thing sits inside the `/Strong`). This flattens every such nested `/P`
 * (promoting its own children onto the surviving ancestor directly, and
 * continuing through however many levels deep the same pattern repeats -
 * seen here chained 4-5 deep for ordinary body text), while keeping in sync
 * the same things the NonStruct cleanup does: `/ParentTree`, inherited
 * `/Pg`, and the literal marked-content tag in the page's content stream
 * (which otherwise keeps naming the removed `/P` instead of the ancestor
 * that now owns it).
 */
export async function unwrapNestedParagraphs(pdfBytes: Uint8Array): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const context = pdfDoc.context;

  const structTreeRootRef = pdfDoc.catalog.get(NAME.StructTreeRoot);
  if (!(structTreeRootRef instanceof PDFRef)) return pdfBytes;
  const structTreeRoot = context.lookup(structTreeRootRef, PDFDict);

  const refKey = (ref: PDFRef) => `${ref.objectNumber} ${ref.generationNumber}`;

  const reparented = new Map<string, PDFRef>();
  const removedRefs: PDFRef[] = [];
  const tagRewrites = new Map<string, { pageRef: PDFRef; rewrites: TagRewrite[] }>();

  function isContentItem(dict: PDFDict): boolean {
    const type = dict.get(NAME.Type);
    return type === NAME.MCR || type === NAME.OBJR;
  }

  function hasProtectedAttributes(dict: PDFDict): boolean {
    return PROTECTED_ATTRIBUTES.some((name) => dict.has(name));
  }

  function tagNameOf(ref: PDFRef): PDFName | undefined {
    if (ref === structTreeRootRef) return undefined;
    const dict = context.lookupMaybe(ref, PDFDict);
    const s = dict?.get(NAME.S);
    return s instanceof PDFName ? s : undefined;
  }

  function recordTagRewrite(pageObj: PDFObject | undefined, mcid: number, newTag: PDFName | undefined): void {
    if (!(pageObj instanceof PDFRef) || newTag === undefined) return;
    const key = refKey(pageObj);
    let entry = tagRewrites.get(key);
    if (entry === undefined) {
      entry = { pageRef: pageObj, rewrites: [] };
      tagRewrites.set(key, entry);
    }
    entry.rewrites.push({ mcid, newTag });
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

  function packK(entries: PDFObject[]): PDFObject {
    if (entries.length === 1) return entries[0]!;
    const arr = context.obj([]) as PDFArray;
    entries.forEach((e) => arr.push(e));
    return arr;
  }

  // `unwrapParent` is set to `ownerRef` (and non-null) exactly while
  // processing the /K of a /P that's being flattened because it sat
  // directly under a heading/link; it's what drives both the /P-vs-not
  // decision below and, together with `rewriteOwnerRef`, the
  // content-stream tag fix for anything promoted out of it.
  function processKids(
    kEntry: PDFObject | undefined,
    ownerRef: PDFRef,
    inheritedPg: PDFObject | undefined,
    rewriteOwnerRef: PDFRef | undefined,
    parentIsHeadingOrLink: boolean,
  ): PDFObject[] {
    const result: PDFObject[] = [];

    for (const kid of expandK(kEntry)) {
      if (kid instanceof PDFNumber) {
        if (rewriteOwnerRef !== undefined) {
          recordTagRewrite(inheritedPg, kid.asNumber(), tagNameOf(rewriteOwnerRef));
        }
        result.push(kid);
        continue;
      }

      // Content items (MCR/OBJR) are sometimes stored inline in /K rather
      // than as an indirect reference - resolve either shape before
      // checking, so the tag-rewrite tracking below isn't silently
      // skipped for the inline case.
      let dict: PDFDict | undefined;
      if (kid instanceof PDFRef) {
        dict = context.lookupMaybe(kid, PDFDict);
        if (dict === undefined) continue; // dangling ref, drop
      } else if (kid instanceof PDFDict) {
        dict = kid;
      }

      if (dict === undefined) {
        result.push(kid);
        continue;
      }

      if (isContentItem(dict)) {
        const ownPg = dict.get(NAME.Pg);
        if (inheritedPg !== undefined && ownPg === undefined) {
          dict.set(NAME.Pg, inheritedPg);
        }
        if (rewriteOwnerRef !== undefined && dict.get(NAME.Type) === NAME.MCR) {
          const mcid = dict.get(NAME.MCID);
          if (mcid instanceof PDFNumber) {
            recordTagRewrite(ownPg ?? inheritedPg, mcid.asNumber(), tagNameOf(rewriteOwnerRef));
          }
        }
        result.push(kid);
        continue;
      }

      // From here on `dict` is a structure element. Inline (non-ref) ones
      // can't be usefully flattened or re-parented - there's no ref for
      // /P to point at, nor for /ParentTree to reference - so just leave
      // them as-is rather than risk mangling data we can't safely track.
      if (!(kid instanceof PDFRef)) {
        result.push(kid);
        continue;
      }

      const isUnwrappableP = parentIsHeadingOrLink && dict.get(NAME.S) === NAME.P && !hasProtectedAttributes(dict);

      if (isUnwrappableP) {
        reparented.set(refKey(kid), ownerRef);
        removedRefs.push(kid);
        const effectivePg = dict.get(NAME.Pg) ?? inheritedPg;
        // `ownerRef` doesn't change across a chain of flattened /P's, so
        // its role membership in `UNWRAP_UNDER` - `parentIsHeadingOrLink` -
        // doesn't either; passing it through unchanged (rather than
        // resetting to `false`) is what lets a P-in-P-in-P chain collapse
        // all the way down in one pass, instead of leaving one level behind.
        result.push(...processKids(dict.get(NAME.K), ownerRef, effectivePg, ownerRef, parentIsHeadingOrLink));
        continue;
      }

      if (inheritedPg !== undefined && !dict.has(NAME.Pg)) {
        dict.set(NAME.Pg, inheritedPg);
      }
      const isHeadingOrLink = UNWRAP_UNDER.has(dict.get(NAME.S) as PDFName);
      dict.set(
        NAME.K,
        packK(processKids(dict.get(NAME.K), kid, dict.get(NAME.Pg), undefined, isHeadingOrLink)),
      );
      dict.set(NAME.P, ownerRef);
      result.push(kid);
    }

    return result;
  }

  structTreeRoot.set(
    NAME.K,
    packK(processKids(structTreeRoot.get(NAME.K), structTreeRootRef, undefined, undefined, false)),
  );

  if (reparented.size > 0) {
    remapParentTree(context, structTreeRoot, reparented, refKey);
    removedRefs.forEach((ref) => context.delete(ref));
  }

  if (tagRewrites.size > 0) {
    rewriteContentStreamTags(pdfDoc, tagRewrites);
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
    if (value instanceof PDFRef) {
      return reparented.get(refKey(value)) ?? value;
    }
    return value;
  };

  // Each /Nums value is either a single struct-elem ref directly (the
  // OBJR/StructParent case) or a per-page array of owners indexed by MCID
  // - and that array itself is typically stored *indirectly* (a ref to an
  // array object), not inline. Resolving one level to check for an array
  // is what tells them apart; the actual struct-elem refs needing remap
  // live one level deeper for the array case, not at the ref itself.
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

function rewriteContentStreamTags(
  pdfDoc: PDFDocument,
  tagRewrites: Map<string, { pageRef: PDFRef; rewrites: TagRewrite[] }>,
): void {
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

  for (const { pageRef, rewrites } of tagRewrites.values()) {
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
      for (const { mcid, newTag } of rewrites) {
        const pattern = new RegExp(`/[^\\s/<>()\\[\\]{}]+(\\s*<<\\s*/MCID\\s+${mcid}\\s*>>\\s*BDC)`);
        if (pattern.test(text)) {
          text = text.replace(pattern, `/${newTag.decodeText()}$1`);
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
