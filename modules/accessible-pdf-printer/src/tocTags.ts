import { PDFArray, PDFDict, PDFDocument, PDFName, PDFObject, PDFRef } from "pdf-lib";

const NAME = {
  StructTreeRoot: PDFName.of("StructTreeRoot"),
  K: PDFName.of("K"),
  S: PDFName.of("S"),
  Type: PDFName.of("Type"),
  MCR: PDFName.of("MCR"),
  OBJR: PDFName.of("OBJR"),
  L: PDFName.of("L"),
  LI: PDFName.of("LI"),
  LBody: PDFName.of("LBody"),
  Link: PDFName.of("Link"),
  Obj: PDFName.of("Obj"),
  Dest: PDFName.of("Dest"),
  A: PDFName.of("A"),
  GoTo: PDFName.of("GoTo"),
  TOC: PDFName.of("TOC"),
  TOCI: PDFName.of("TOCI"),
  NonStruct: PDFName.of("NonStruct"),
};

/**
 * Chrome tags the table of contents like any other list (`/L` > `/LI` >
 * `/LBody`). This retags it as a real TOC: `/TOC` > `/TOCI`. `/LBody` is not
 * allowed inside `/TOCI`, so it becomes `/NonStruct` (a pure grouping
 * element that may hold the entry's link and any nested `/TOC`).
 *
 * The TOC is recognised as an outermost `/L` in which every item's body
 * contains a `/Link` (a list consisting solely of links to other places in
 * the document; external URI links, as in the bibliography, disqualify it); ordinary lists in the body text don't satisfy that.
 */
export async function retagTableOfContents(pdfBytes: Uint8Array): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const context = pdfDoc.context;

  const structTreeRootRef = pdfDoc.catalog.get(NAME.StructTreeRoot);
  if (!(structTreeRootRef instanceof PDFRef)) return pdfBytes;
  const structTreeRoot = context.lookup(structTreeRootRef, PDFDict);

  const kids = (dict: PDFDict): PDFDict[] => {
    const k = dict.get(NAME.K);
    const entries: PDFObject[] = [];
    if (k instanceof PDFArray) for (let i = 0; i < k.size(); i++) entries.push(k.get(i));
    else if (k !== undefined) entries.push(k);
    const out: PDFDict[] = [];
    for (const e of entries) {
      const d = e instanceof PDFRef ? context.lookupMaybe(e, PDFDict) : e instanceof PDFDict ? e : undefined;
      if (d === undefined) continue;
      const t = d.get(NAME.Type);
      if (t === NAME.MCR || t === NAME.OBJR) continue;
      out.push(d);
    }
    return out;
  };

  // Every /Link under `dict`, as the dict of its link annotation (if any).
  const links = (dict: PDFDict): (PDFDict | undefined)[] =>
    kids(dict).flatMap((d) => (d.get(NAME.S) === NAME.Link ? [annotationOf(d)] : links(d)));

  const annotationOf = (link: PDFDict): PDFDict | undefined => {
    const k = link.get(NAME.K);
    const entries: PDFObject[] = k instanceof PDFArray ? Array.from({ length: k.size() }, (_, i) => k.get(i)) : k ? [k] : [];
    for (const e of entries) {
      const d = e instanceof PDFRef ? context.lookupMaybe(e, PDFDict) : e instanceof PDFDict ? e : undefined;
      if (d?.get(NAME.Type) === NAME.OBJR) return context.lookupMaybe(d.get(NAME.Obj), PDFDict);
    }
    return undefined;
  };

  // Internal = jumps to a place in this document (/Dest or a /GoTo action).
  const isInternal = (annot: PDFDict | undefined): boolean =>
    annot !== undefined && (annot.has(NAME.Dest) || annot.lookupMaybe(NAME.A, PDFDict)?.get(NAME.S) === NAME.GoTo);

  const containsLink = (dict: PDFDict): boolean => links(dict).length > 0;

  const isTocList = (list: PDFDict): boolean => {
    const items = kids(list).filter((d) => d.get(NAME.S) === NAME.LI);
    // Only links within the document: a list of external (URI) links, like
    // the bibliography, is not a table of contents.
    return items.length > 0 && items.every((li) => containsLink(li) && links(li).every(isInternal));
  };

  const retag = (list: PDFDict): void => {
    list.set(NAME.S, NAME.TOC);
    for (const item of kids(list)) {
      if (item.get(NAME.S) !== NAME.LI) continue;
      item.set(NAME.S, NAME.TOCI);
      for (const body of kids(item)) {
        if (body.get(NAME.S) === NAME.LBody) body.set(NAME.S, NAME.NonStruct);
        retagNested(body);
      }
    }
  };

  const retagNested = (dict: PDFDict): void => {
    for (const d of kids(dict)) {
      if (d.get(NAME.S) === NAME.L) retag(d);
      else retagNested(d);
    }
  };

  const tocs: { ref: PDFRef; dict: PDFDict; parent: PDFDict }[] = [];
  const walk = (dict: PDFDict): void => {
    const k = dict.get(NAME.K);
    const entries: PDFObject[] = k instanceof PDFArray ? Array.from({ length: k.size() }, (_, i) => k.get(i)) : k ? [k] : [];
    for (const e of entries) {
      const d = e instanceof PDFRef ? context.lookupMaybe(e, PDFDict) : undefined;
      if (d === undefined) continue;
      const t = d.get(NAME.Type);
      if (t === NAME.MCR || t === NAME.OBJR) continue;
      if (d.get(NAME.S) === NAME.L) {
        if (isTocList(d)) {
          retag(d);
          tocs.push({ ref: e as PDFRef, dict: d, parent: dict });
        }
        continue; // never descend into other (non-TOC) lists
      }
      walk(d);
    }
  };
  walk(structTreeRoot);

  // A page break splits the list in two (or more) `/L` elements; merge them
  // all into the first so the document has a single /TOC.
  const [first, ...rest] = tocs;
  if (first === undefined) return pdfBytes;
  const entriesOf = (dict: PDFDict): PDFObject[] => {
    const k = dict.get(NAME.K);
    if (k instanceof PDFArray) return Array.from({ length: k.size() }, (_, i) => k.get(i));
    return k === undefined ? [] : [k];
  };
  const pack = (entries: PDFObject[]): PDFObject => {
    if (entries.length === 1) return entries[0]!;
    const arr = context.obj([]) as PDFArray;
    entries.forEach((e) => arr.push(e));
    return arr;
  };
  for (const toc of rest) {
    // Content items directly in the list can't be re-owned safely (the
    // ParentTree points at the list); leave such a fragment alone.
    const hasContent = entriesOf(toc.dict).some((e) => !(e instanceof PDFRef) || context.lookupMaybe(e, PDFDict)?.get(NAME.S) === undefined);
    if (hasContent) continue;
    const moved = entriesOf(toc.dict);
    for (const m of moved) if (m instanceof PDFRef) context.lookup(m, PDFDict).set(PDFName.of("P"), first.ref);
    first.dict.set(NAME.K, pack([...entriesOf(first.dict), ...moved]));
    const siblings = entriesOf(toc.parent).filter((e) => e !== toc.ref);
    toc.parent.set(NAME.K, pack(siblings));
    context.delete(toc.ref);
  }

  return pdfDoc.save();
}
