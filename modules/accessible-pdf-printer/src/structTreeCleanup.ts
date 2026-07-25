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
  NonStruct: PDFName.of("NonStruct"),
  Document: PDFName.of("Document"),
  Sect: PDFName.of("Sect"),
  // Same interned name as NAME.P above (PDFName.of pools by string), used
  // here for its other meaning: the standard "Paragraph" structure type.
  Paragraph: PDFName.of("P"),
  Alt: PDFName.of("Alt"),
  ActualText: PDFName.of("ActualText"),
  E: PDFName.of("E"),
  Pg: PDFName.of("Pg"),
  MCID: PDFName.of("MCID"),
  Filter: PDFName.of("Filter"),
  FlateDecode: PDFName.of("FlateDecode"),
  Contents: PDFName.of("Contents"),
};

// Attributes that carry accessibility-relevant information. A /NonStruct
// element carrying any of these is a deliberate annotation, not a stray
// wrapper, so it is left in place rather than flattened away.
const PROTECTED_ATTRIBUTES = [NAME.Alt, NAME.ActualText, NAME.E];

// A pending rewrite of a page's content stream: the literal tag operand of
// `/OldTag <</MCID n>> BDC` no longer matches any structure element (its
// owner was flattened away), so it needs to become the new owner's tag.
interface TagRewrite {
  mcid: number;
  newTag: PDFName;
}

/**
 * Chrome's tagged-PDF export wraps a lot of markup in generic `/S
 * /NonStruct` structure elements, for two very different reasons that look
 * identical in the tag tree: layout-only `<div>`/`<span>` containers
 * Paged.js introduces for pagination (no semantic meaning at all), and
 * AsciiDoc's own `<div class="sect1">`/`sect2`/... section containers
 * (genuine document structure - Chrome just has no ARIA role to map them
 * to). This walks the structure tree top-down and handles every
 * non-protected `/NonStruct` element:
 *  - a `/NonStruct` that's a *direct* child of the top-level `/Document` is
 *    always one of AsciiDoc's own section wrappers (nothing else lives at
 *    that level), so it's kept and retyped to `/Sect` instead of being
 *    dropped - leaving it out was exactly why every paragraph, heading and
 *    table ended up flattened straight onto `/Document` (PAC: "P structure
 *    elements used as root element" - a `/P` has no business being a
 *    top-level sibling of `/Document`'s other children);
 *  - otherwise, if any of its direct children is itself a structure element
 *    (/NonStruct or a real tag, e.g. a heading), it's a pagination grouping
 *    wrapper, so it's dropped and its children are promoted onto its
 *    parent - this also avoids nesting that child inside a synthesized
 *    Paragraph below;
 *  - otherwise every direct child is real content with no structure
 *    element of its own, so it's more useful kept as a real tag than
 *    deleted - it's turned into a Paragraph in place.
 * Either way, this keeps in sync:
 *  - the `/ParentTree` (the reverse map content uses to look up its owning
 *    structure element),
 *  - the `/Pg` a promoted content item would have inherited from the
 *    element that's being removed,
 *  - and the literal marked-content tag written into the page's content
 *    stream (`/NonStruct <</MCID n>> BDC`), which otherwise keeps naming a
 *    structure type that no longer owns that content.
 */
export async function removeNonStructTags(pdfBytes: Uint8Array): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const context = pdfDoc.context;

  const structTreeRootRef = pdfDoc.catalog.get(NAME.StructTreeRoot);
  if (!(structTreeRootRef instanceof PDFRef)) {
    // No tag tree (or a non-conforming inline one) - nothing to clean up.
    return pdfBytes;
  }
  const structTreeRoot = context.lookup(structTreeRootRef, PDFDict);

  const refKey = (ref: PDFRef) => `${ref.objectNumber} ${ref.generationNumber}`;

  // Maps the key of a removed /NonStruct element to the ref of the
  // ancestor that now directly owns its former content-item children.
  // Built top-down, so values are always refs of *surviving* elements.
  const reparented = new Map<string, PDFRef>();
  const removedRefs: PDFRef[] = [];

  // Pending content-stream tag fixes, grouped by the page ref they belong to.
  const tagRewrites = new Map<string, { pageRef: PDFRef; rewrites: TagRewrite[] }>();

  function isContentItem(dict: PDFDict): boolean {
    const type = dict.get(NAME.Type);
    return type === NAME.MCR || type === NAME.OBJR;
  }

  function hasProtectedAttributes(dict: PDFDict): boolean {
    return PROTECTED_ATTRIBUTES.some((name) => dict.has(name));
  }

  // True if any direct child of `dict` is itself a structure element
  // (/NonStruct or any real tag - e.g. a heading, span, figure). Converting
  // such a wrapper to a Paragraph would nest that child structurally inside
  // a <P>, which is wrong regardless of what the child's own tag is (most
  // visibly for headings). Only a wrapper directly around real content
  // (content items only, no nested structure elements) is safe to convert.
  function hasStructElemChild(dict: PDFDict): boolean {
    return expandK(dict.get(NAME.K)).some((kid) => {
      if (!(kid instanceof PDFRef)) return false;
      const kidDict = context.lookupMaybe(kid, PDFDict);
      return kidDict !== undefined && !isContentItem(kidDict);
    });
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

  // Processes the /K entries of a structure element (or the struct tree
  // root) identified by `ownerRef`, reparenting kids as needed. Returns
  // the flattened list of entries that should become the new /K.
  //
  // `inheritedPg` carries the /Pg of the nearest *removed* ancestor (if
  // any) down to content items that used to rely on inheriting it - a bare
  // MCID or a /Pg-less MCR only resolves to a page by walking up its
  // structure-element ancestry, and deleting an ancestor that supplied
  // that /Pg would otherwise strand it (PAC: "Pg entry of structure
  // element with MCID not set").
  //
  // `rewriteOwnerRef` is set to the surviving ancestor's ref exactly while
  // we're re-emitting the /K list of an element that got removed; its own
  // content items were tagged in the page's content stream to match the
  // removed element's (now-gone) /S, and need to be rewritten to match
  // `rewriteOwnerRef`'s /S instead. It's `undefined` while processing a
  // surviving element's own kids, since those already carry the right tag.
  function processKids(
    kEntry: PDFObject | undefined,
    ownerRef: PDFRef,
    inheritedPg: PDFObject | undefined,
    rewriteOwnerRef: PDFRef | undefined,
    retypeNonStructAsSect = false,
  ): PDFObject[] {
    const result: PDFObject[] = [];

    for (const kid of expandK(kEntry)) {
      if (kid instanceof PDFNumber) {
        if (rewriteOwnerRef !== undefined) {
          recordTagRewrite(inheritedPg, kid.asNumber(), tagNameOf(rewriteOwnerRef));
        }
        if (inheritedPg === undefined) {
          // Nothing to bridge: still resolves via the (unbroken) chain
          // of surviving ancestors, same as before this pass.
          result.push(kid);
          continue;
        }
        // Make the previously-implicit page association explicit, since
        // the ancestor it would have inherited it from is being removed.
        const mcr = PDFDict.withContext(context);
        mcr.set(NAME.Type, NAME.MCR);
        mcr.set(NAME.Pg, inheritedPg);
        mcr.set(NAME.MCID, kid);
        result.push(mcr);
        continue;
      }

      // Content items (MCR/OBJR) are sometimes stored inline in /K rather
      // than as an indirect reference - resolve either shape before
      // checking, so the /Pg and tag-rewrite handling below isn't
      // silently skipped for the inline case.
      let dict: PDFDict | undefined;
      if (kid instanceof PDFRef) {
        dict = context.lookupMaybe(kid, PDFDict);
        if (dict === undefined) {
          // Already a dangling reference - drop it instead of propagating it.
          continue;
        }
      } else if (kid instanceof PDFDict) {
        dict = kid;
      }

      if (dict === undefined) {
        result.push(kid);
        continue;
      }

      if (isContentItem(dict)) {
        // MCR/OBJR leaf: now owned directly by `ownerRef`. Only fill in
        // /Pg if it didn't already specify its own.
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

      const isNonStruct = dict.get(NAME.S) === NAME.NonStruct;
      let convertedToParagraph = false;
      let retypedToSect = false;

      if (isNonStruct && !hasProtectedAttributes(dict) && retypeNonStructAsSect) {
        // A direct child of /Document: nothing else lives at that level, so
        // this can only be one of AsciiDoc's own section wrappers, not
        // pagination cruft - keep it (as /Sect) rather than dropping it and
        // flattening its whole section onto /Document.
        dict.set(NAME.S, NAME.Sect);
        retypedToSect = true;
      } else if (isNonStruct && !hasProtectedAttributes(dict)) {
        if (hasStructElemChild(dict)) {
          // Wraps another structure element (NonStruct or a real tag):
          // drop this level rather than nest that child inside a new <P>.
          // Its own kids are promoted onto `ownerRef`, and any /ParentTree
          // entry pointing at `kid` must follow them there. Its own /Pg
          // (if set) takes precedence over whatever was passed down to
          // it, matching normal nearest-ancestor inheritance.
          reparented.set(refKey(kid), ownerRef);
          removedRefs.push(kid);
          const effectivePg = dict.get(NAME.Pg) ?? inheritedPg;
          result.push(...processKids(dict.get(NAME.K), ownerRef, effectivePg, ownerRef));
          continue;
        }

        // A /NonStruct wrapper directly around real content (no nested
        // /NonStruct of its own) is more useful kept as a real tag than
        // deleted outright - promote it to a Paragraph instead.
        dict.set(NAME.S, NAME.Paragraph);
        convertedToParagraph = true;
      }

      // Survives (it was never /NonStruct, or it just became a Paragraph or
      // a Sect above): make sure it doesn't lose the page association it
      // used to inherit from an ancestor that's about to be removed, then
      // recurse using itself as the owner of its own kids - retyping
      // *its* direct NonStruct children to /Sect in turn only if it's
      // /Document itself (so a whole 3-4 level chain of pagination
      // wrappers immediately inside one section still collapses onto that
      // section's own new /Sect, rather than each becoming its own /Sect).
      // A just-converted element's direct content-item children were
      // tagged in the content stream to match the old /NonStruct name, so
      // those still need rewriting to the new tag; an already-correct
      // element's children don't, so that bridge only fires for the former.
      if (inheritedPg !== undefined && !dict.has(NAME.Pg)) {
        dict.set(NAME.Pg, inheritedPg);
      }
      const rewriteForOwnChildren = convertedToParagraph || retypedToSect ? kid : undefined;
      const retypeChildrenAsSect = dict.get(NAME.S) === NAME.Document;
      dict.set(
        NAME.K,
        packK(processKids(dict.get(NAME.K), kid, dict.get(NAME.Pg), rewriteForOwnChildren, retypeChildrenAsSect)),
      );
      dict.set(NAME.P, ownerRef);
      result.push(kid);
    }

    return result;
  }

  structTreeRoot.set(
    NAME.K,
    packK(processKids(structTreeRoot.get(NAME.K), structTreeRootRef, undefined, undefined)),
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

  // Walks a PDF number tree (used here for /ParentTree), rewriting every
  // ref found in its /Nums leaves via `remapNumsValue`.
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

// Rewrites the literal `/OldTag <</MCID n>> BDC` marked-content operators in
// each affected page's content stream so the tag matches the structure
// element that now actually owns that content, per the fixes computed in
// `tagRewrites`. Only plain, single-filter FlateDecode (or unfiltered)
// content streams are touched; anything else is left alone rather than
// risk mishandling an encoding this doesn't understand.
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
        const pattern = new RegExp(
          `/[^\\s/<>()\\[\\]{}]+(\\s*<<\\s*/MCID\\s+${mcid}\\s*>>\\s*BDC)`,
        );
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
