import puppeteer, { Page } from "puppeteer";
import { writeFile } from "node:fs/promises";
import { removeNonStructTags } from "@/structTreeCleanup.js";
import { markUntaggedContentAsArtifacts } from "@/pathArtifacts.js";
import { markCoverImageAsArtifact } from "@/coverArtifact.js";
import { addFigureBoundingBoxes } from "@/figureBBox.js";
import { renameStrongToSpan } from "@/tagRename.js";
import { retagTableOfContents } from "@/tocTags.js";
import { unwrapNestedParagraphs } from "@/unwrapNestedParagraphs.js";
import { reorderArtifactsToTop } from "@/reorderArtifacts.js";
import { markListLabelsAsArtifacts } from "@/listLabelArtifacts.js";
import { fixTableStructure } from "@/tableStructureFix.js";
import { fillLinkContents } from "@/linkContents.js";
import { setDocumentMetadata } from "@/documentMetadata.js";
import { prepareAsciidocPage, postprocessAsciidocPage } from "@/asciidocLayout.js";

export interface PrintAccessiblePdfOptions {
  /** Passed to `puppeteer.launch()`. Defaults to `{ headless: true }`. */
  launchOptions?: Parameters<typeof puppeteer.launch>[0];
  /** If launching with `launchOptions` fails, retried once with these instead (e.g. an explicit `executablePath` on distros where Puppeteer can't auto-detect Chrome). */
  fallbackLaunchOptions?: Parameters<typeof puppeteer.launch>[0];
  /** Passed to `page.goto()`. Defaults to `{ waitUntil: "networkidle2" }`. */
  gotoOptions?: Parameters<Page["goto"]>[1];
  /** Stylesheets applied (via `page.addStyleTag`) after every existing `<link>` in `<head>` is stripped, so pagination is governed only by these. */
  stylesheetUrls?: string[];
  /** URL of `tslib.js`, added as a `<script>` before the Paged.js polyfill. */
  tslibUrl?: string;
  /** URL of the Paged.js polyfill (`paged.polyfill.js`), added as a `<script>` before pagination runs. */
  pagedPolyfillUrl?: string;
  /** Passed to `page.pdf()`. Defaults to `{ preferCSSPageSize: true, outline: true, tagged: true }`. */
  pdfOptions?: Parameters<Page["pdf"]>[0];
  /** Runs after stylesheets are cleared but before they (and the Paged.js polyfill) are injected and pagination runs - the place for document-specific DOM prep (e.g. moving a table of contents into place, rewriting heading text). */
  beforePagination?: (page: Page) => void | Promise<void>;
  /** Runs after Paged.js has finished paginating, before this module's own post-pagination fixes and the final `page.pdf()` call - the place for anything that depends on the paginated layout (e.g. measuring rendered box sizes). */
  afterPagination?: (page: Page) => void | Promise<void>;
  /** If set, the fully paginated page's `outerHTML` is written to this path right before `page.pdf()` runs - useful for debugging layout issues without a headed browser. */
  debugHtmlOutputPath?: string;
}

const DEFAULT_PDF_OPTIONS: Parameters<Page["pdf"]>[0] = {
  preferCSSPageSize: true,
  outline: true,
  tagged: true,
};

// When a table's caption doesn't fit on the same page as its header and
// rows, Paged.js can strand it alone in a table fragment holding only the
// <caption> (and an empty <colgroup>) - visually invisible, since there's
// nothing else in that fragment to give it a box. CSS break-avoidance hints
// (`break-after`/`break-before: avoid` on caption/colgroup/thead) are
// unreliable here: whether Paged.js honors them depends on the surrounding
// page's exact fill state, so a rule that fixes one table can silently stop
// covering another as unrelated content shifts pagination. Fix it
// deterministically instead, after Paged.js has already decided where
// everything landed: find every such caption-only fragment and move its
// caption into the very next <table> in document order - which, in Paged.js's
// per-page-cloned DOM, is that same table's own continuation holding the
// real header and rows.
async function mergeOrphanedTableCaptions(page: Page): Promise<void> {
  await page.evaluate(() => {
    const tables = Array.from(document.querySelectorAll("table"));
    tables.forEach((table, i) => {
      const caption = table.querySelector(":scope > caption");
      if (caption === null) return;
      const hasRows = table.querySelector(":scope > thead, :scope > tbody") !== null;
      if (hasRows) return;

      const next = tables[i + 1];
      if (next !== undefined) {
        next.insertBefore(caption, next.firstChild);
      }
      table.remove();
    });
  });
}

// When a table is too tall for one page, Paged.js splits it into a separate
// <table> per page (marked with a shared `data-ref` and `data-split-
// original="true"` on the first fragment), but only clones the `<thead>`
// onto the first fragment - later fragments start straight into `<tbody>`
// with no header, and their cells lose the first fragment's computed column
// widths (since each fragment lays out independently). This clones the
// original `<thead>` onto every other fragment sharing the same `data-ref`,
// and pins every `<td>`'s width to what the first fragment's row measured,
// so columns still line up across the split.
async function cloneSplitTableHeaders(page: Page): Promise<void> {
  await page.evaluate(() => {
    const tables = document.querySelectorAll('table[data-split-original="true"]');
    tables.forEach((table) => {
      const dataRef = table.getAttribute("data-ref");
      const splitTables = document.querySelectorAll(`table[data-ref="${dataRef}"]`);

      const thead = table.querySelector("thead");
      const cols: number[] = [];
      const firstRow = table.querySelector("tr");
      firstRow?.querySelectorAll("th,td").forEach((cell) => {
        cols.push(cell.getBoundingClientRect().width);
      });

      splitTables.forEach((splitTable) => {
        if (splitTable === table) return;

        if (thead !== null) {
          splitTable.insertBefore(thead.cloneNode(true), splitTable.querySelector("tbody"));
        }

        splitTable.querySelectorAll("tr").forEach((tr) => {
          tr.querySelectorAll("td").forEach((td, idx) => {
            (td as HTMLElement).style.width = cols[idx] + "px";
          });
        });
      });
    });
  });
}

/**
 * Renders the HTML document at `url` to a tagged, PDF/UA-leaning PDF: loads
 * it in headless Chrome, paginates it with Paged.js, prints it via Chrome's
 * own tagged-PDF export, and then repairs the accessibility-tree bugs that
 * export and the Paged.js polyfill are known to introduce (orphaned table
 * captions, split-table headers, decorative borders/list markers left
 * untagged, redundant nested paragraphs, missing link accessible names, and
 * more - see the individual fix modules for details on each).
 *
 * `beforePagination`/`afterPagination` are the hooks for whatever DOM prep
 * a specific document needs (heading formatting, table-of-contents
 * handling, ...) that doesn't belong in a generic pagination pipeline.
 */
export async function printAccessiblePdf(url: string, options: PrintAccessiblePdfOptions = {}): Promise<Uint8Array> {
  const {
    launchOptions = { headless: true },
    fallbackLaunchOptions,
    gotoOptions = { waitUntil: "networkidle2" },
    stylesheetUrls = [],
    tslibUrl,
    pagedPolyfillUrl,
    pdfOptions = DEFAULT_PDF_OPTIONS,
    beforePagination = prepareAsciidocPage,
    afterPagination = postprocessAsciidocPage,
    debugHtmlOutputPath,
  } = options;

  let browser;
  try {
    browser = await puppeteer.launch(launchOptions);
  } catch (e) {
    if (fallbackLaunchOptions === undefined) throw e;
    browser = await puppeteer.launch(fallbackLaunchOptions);
  }

  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);

    await page.goto(url, gotoOptions);

    await page.evaluate(() => {
      // Deactivate automatic preview - triggered explicitly below instead.
      (window as unknown as { PagedConfig: unknown }).PagedConfig = { auto: false };
      document.querySelectorAll("head link").forEach((e) => e.remove());
    });

    if (beforePagination !== undefined) await beforePagination(page);

    for (const stylesheetUrl of stylesheetUrls) {
      await page.addStyleTag({ url: stylesheetUrl });
    }
    if (tslibUrl !== undefined) await page.addScriptTag({ url: tslibUrl });
    if (pagedPolyfillUrl !== undefined) await page.addScriptTag({ url: pagedPolyfillUrl });

    await page.evaluate(() => {
      const previewer = new (window as unknown as { Paged: { Previewer: new () => { preview(): Promise<unknown> } } }).Paged.Previewer();
      return previewer.preview();
    });

    if (afterPagination !== undefined) await afterPagination(page);

    await mergeOrphanedTableCaptions(page);
    await cloneSplitTableHeaders(page);

    if (debugHtmlOutputPath !== undefined) {
      await writeFile(debugHtmlOutputPath, await page.content());
    }

    const documentMetadata = await page.evaluate(() => ({
      title: document.title || undefined,
      author: document.querySelector('meta[name="author"]')?.getAttribute("content") ?? undefined,
    }));

    let data: Uint8Array = await page.pdf(pdfOptions);

    data = await setDocumentMetadata(data, documentMetadata);
    data = await removeNonStructTags(data);
    data = await unwrapNestedParagraphs(data);
    data = await fixTableStructure(data);
    data = await markListLabelsAsArtifacts(data);
    data = await retagTableOfContents(data);
    data = await markCoverImageAsArtifact(data);
    data = await renameStrongToSpan(data);
    data = await addFigureBoundingBoxes(data);
    data = await markUntaggedContentAsArtifacts(data);
    data = await reorderArtifactsToTop(data);
    data = await fillLinkContents(data);

    return data;
  } finally {
    await browser.close();
  }
}
