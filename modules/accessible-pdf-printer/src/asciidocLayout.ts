import type { Page } from "puppeteer";

export interface TableOfContentsOptions {
  /** Selector for the table-of-contents element to relocate. Default `"#toc"` (Asciidoctor's default id). */
  tocSelector?: string;
  /** Selector for the element the table of contents is moved into. Default `".toc-page"`. */
  containerSelector?: string;
  /** Selector for the table-of-contents title, replaced with an `<h2>` holding the same content. Default `"#toctitle"` (Asciidoctor's default id). */
  titleSelector?: string;
}

/**
 * Moves the table of contents into its own page/container and turns its
 * title element into a real `<h2>` (Asciidoctor renders it as something
 * else by default, which print.css doesn't style as a heading).
 */
export async function moveTableOfContents(page: Page, options: TableOfContentsOptions = {}): Promise<void> {
  const { tocSelector = "#toc", containerSelector = ".toc-page", titleSelector = "#toctitle" } = options;

  await page.evaluate(
    (tocSelector, containerSelector, titleSelector) => {
      const toc = document.querySelector(tocSelector);
      if (toc !== null) {
        document.querySelector(containerSelector)?.appendChild(toc);
      }

      const toctitle = document.querySelector(titleSelector);
      if (toctitle !== null) {
        const h2 = document.createElement("h2");
        toctitle.childNodes.forEach((e) => h2.appendChild(e));
        toctitle.replaceWith(h2);
      }
    },
    tocSelector,
    containerSelector,
    titleSelector,
  );
}

export interface AdmonitionBlockOptions {
  /** Selector for each admonition block. Default `".admonitionblock"` (Asciidoctor's default class). */
  blockSelector?: string;
  /** Selector, relative to a block's `<table>`, for the icon cell. Default `"td.icon"`. */
  iconCellSelector?: string;
  /** Selector, relative to a block's `<table>`, for the content cell. Default `"td.content"`. */
  contentCellSelector?: string;
  /** Class name given to the replacement wrapper `<div>`. Default `"admonitionwrapper"`. */
  wrapperClassName?: string;
}

/**
 * Replaces each admonition block's two-column `<table>` layout (Asciidoctor's
 * default) with a pair of `icon`/`content` `<div>`s, so it can be styled with
 * flexbox instead - print.css is the only stylesheet active during PDF
 * generation, so the table layout Asciidoctor's own CSS would otherwise
 * provide has to be replaced with something laid out here.
 */
export async function convertAdmonitionBlocksToFlexLayout(page: Page, options: AdmonitionBlockOptions = {}): Promise<void> {
  const {
    blockSelector = ".admonitionblock",
    iconCellSelector = "td.icon",
    contentCellSelector = "td.content",
    wrapperClassName = "admonitionwrapper",
  } = options;

  await page.evaluate(
    (blockSelector, iconCellSelector, contentCellSelector, wrapperClassName) => {
      document.querySelectorAll(blockSelector).forEach((block) => {
        const table = block.querySelector("table");
        if (table === null) return;

        const iconCell = table.querySelector(iconCellSelector);
        const contentCell = table.querySelector(contentCellSelector);

        const iconDiv = document.createElement("div");
        iconDiv.className = "icon";
        while (iconCell?.firstChild) iconDiv.appendChild(iconCell.firstChild);

        const contentDiv = document.createElement("div");
        contentDiv.className = "content";
        while (contentCell?.firstChild) contentDiv.appendChild(contentCell.firstChild);

        const tableDiv = document.createElement("div");
        tableDiv.setAttribute("class", wrapperClassName);
        tableDiv.appendChild(iconDiv);
        tableDiv.appendChild(contentDiv);

        table.replaceWith(tableDiv);
      });
    },
    blockSelector,
    iconCellSelector,
    contentCellSelector,
    wrapperClassName,
  );
}


export async function fixSplitAdmonitionBlocks(page: Page): Promise<void> {

  const blockSelector = ".admonitionwrapper";


  await page.evaluate(
    (blockSelector) => {

      document.querySelectorAll(blockSelector).forEach((block) => {

        const admonition = block.querySelector("blockSelector");
        if (admonition === null) return;

        if (admonition.childElementCount < 2) {
          const icon = document.createElement("div");
          icon.setAttribute("class", "icon");
          admonition.prepend(icon);

        }


      });
    },
    blockSelector
  );
}


export interface HeadingNumberingOptions {
  /** Selector for headings whose leading number gets its own `.heading-number` span. Default `"h2, h3, h4, h5, h6"`. */
  headingSelector?: string;
  /** Selector for table-of-contents entries, which get the same number/caption split plus `.toc-padding`/`.toc-ref` spans for leader-dot padding. Default `".toc-page a"`. */
  tocLinkSelector?: string;
  /** Source of a `RegExp` matching a heading's text as up to 5 dot-separated numbering groups followed by the caption, e.g. `"1.2.3. Title"` or `"A: Title"`. Defaults to that shape. */
  pattern?: string;
}

const DEFAULT_HEADING_NUMBER_PATTERN =
  "^([\\dA-Z]+)" + "\\.?(\\d*)" + "\\.?(\\d*)" + "\\.?(\\d*)" + "\\.?(\\d*)" + "[\\.:]\\s+(.*)$";

/**
 * Splits the leading "1.2.3." / "A:" numbering AsciiDoc renders inline on
 * every heading (and, identically, on every table-of-contents entry) into
 * its own `.heading-number` span, leaving the rest of the text in a
 * `.heading-caption` span. Table-of-contents entries additionally get a
 * `.toc-padding` span (the leader dots between caption and page number are
 * filled in after pagination, once their rendered width is known) and a
 * `.toc-ref` span carrying the entry's target as a `ref` attribute (for a
 * CSS `target-counter()` page-number lookup).
 */
export async function numberHeadingsAndTocEntries(page: Page, options: HeadingNumberingOptions = {}): Promise<void> {
  const {
    headingSelector = "h2, h3, h4, h5, h6",
    tocLinkSelector = ".toc-page a",
    pattern = DEFAULT_HEADING_NUMBER_PATTERN,
  } = options;

  await page.evaluate(
    (headingSelector, tocLinkSelector, pattern) => {
      const regExHeading = new RegExp(pattern);

      function refactorHeading(e: Element) {
        const matches = e.textContent?.match(regExHeading);
        const headingNumbering: string[] = [];
        matches?.forEach((m, idx) => {
          if (idx > 0 && idx < matches.length - 1 && m !== undefined && m.length > 0) {
            headingNumbering.push(m);
          }
        });

        if (matches != undefined) {
          const number = document.createElement("span");
          const caption = document.createElement("span");

          number.textContent = `${headingNumbering.join(".")} `;
          number.className = "heading-number";
          caption.textContent = `${matches[matches.length - 1]}`;
          caption.className = "heading-caption";

          e.textContent = "";
          e.appendChild(number);
          e.appendChild(caption);
        }
      }

      document.querySelectorAll(headingSelector).forEach((e) => refactorHeading(e));

      document.querySelectorAll(tocLinkSelector).forEach((e) => {
        refactorHeading(e);

        const padding = document.createElement("span");
        padding.className = "toc-padding";
        e.appendChild(padding);

        const pageRef = document.createElement("span");
        pageRef.className = "toc-ref";
        pageRef.setAttribute("ref", e.getAttribute("href") || "");
        e.appendChild(pageRef);
      });
    },
    headingSelector,
    tocLinkSelector,
    pattern,
  );
}

export interface TocLeaderDotsOptions {
  /** Selector for the table-of-contents page/container, used to measure a single "." glyph's rendered width. Default `".toc-page"`. */
  tocPageSelector?: string;
  /** Selector for the padding spans (see `numberHeadingsAndTocEntries`) to fill with leader dots. Default `".toc-page a .toc-padding"`. */
  paddingSelector?: string;
}

/**
 * Fills each table-of-contents entry's `.toc-padding` span (see
 * `numberHeadingsAndTocEntries`) with however many "." leader characters fit
 * the space Paged.js's post-pagination layout actually gave it. Has to run
 * after pagination, since it depends on rendered box sizes.
 */
export async function padTocLeaderDots(page: Page, options: TocLeaderDotsOptions = {}): Promise<void> {
  const { tocPageSelector = ".toc-page", paddingSelector = ".toc-page a .toc-padding" } = options;

  await page.evaluate(
    (tocPageSelector, paddingSelector) => {
      const tocPage = document.querySelector(tocPageSelector);
      if (tocPage != undefined) {
        const dot = document.createElement("a");
        dot.textContent = ".";
        tocPage.appendChild(dot);
        const dotWidth = dot.getBoundingClientRect().width;
        dot.remove();

        document.querySelectorAll(paddingSelector).forEach((e) => {
          const numDots = e.getBoundingClientRect().width / dotWidth;
          e.textContent = ".".repeat(numDots);
        });
      }
    },
    tocPageSelector,
    paddingSelector,
  );
}

export interface AsciidocPageOptions {
  toc?: TableOfContentsOptions;
  admonitionBlocks?: AdmonitionBlockOptions;
  headingNumbering?: HeadingNumberingOptions;
}

/**
 * Runs the full set of Asciidoctor-flavored DOM prep this module provides -
 * table-of-contents relocation, admonition-block layout conversion, and
 * heading/ToC-entry numbering - in the order they need to happen. Meant to
 * be passed directly as `printAccessiblePdfOptions.beforePagination`.
 */
export async function prepareAsciidocPage(page: Page, options: AsciidocPageOptions = {}): Promise<void> {
  await moveTableOfContents(page, options.toc);
  await convertAdmonitionBlocksToFlexLayout(page, options.admonitionBlocks);
  await numberHeadingsAndTocEntries(page, options.headingNumbering);
}

export async function postprocessAsciidocPage(page: Page): Promise<void> {
  await padTocLeaderDots(page)
  await fixSplitAdmonitionBlocks(page)
}
