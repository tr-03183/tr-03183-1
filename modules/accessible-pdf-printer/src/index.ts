export { printAccessiblePdf } from "@/printAccessiblePdf.js";
export type { PrintAccessiblePdfOptions } from "@/printAccessiblePdf.js";
export type { Page } from "puppeteer";
export {
  moveTableOfContents,
  convertAdmonitionBlocksToFlexLayout,
  numberHeadingsAndTocEntries,
  padTocLeaderDots,
  prepareAsciidocPage,
  fixSplitAdmonitionBlocks,
} from "@/asciidocLayout.js";
export type {
  TableOfContentsOptions,
  AdmonitionBlockOptions,
  HeadingNumberingOptions,
  TocLeaderDotsOptions,
  AsciidocPageOptions,
} from "@/asciidocLayout.js";
export { removeNonStructTags } from "@/structTreeCleanup.js";
export { markUntaggedContentAsArtifacts } from "@/pathArtifacts.js";
export { markCoverImageAsArtifact } from "@/coverArtifact.js";
export { addFigureBoundingBoxes } from "@/figureBBox.js";
export { renameStrongToSpan } from "@/tagRename.js";
export { retagTableOfContents } from "@/tocTags.js";
export { unwrapNestedParagraphs } from "@/unwrapNestedParagraphs.js";
export { reorderArtifactsToTop } from "@/reorderArtifacts.js";
export { markListLabelsAsArtifacts } from "@/listLabelArtifacts.js";
export { fixTableStructure } from "@/tableStructureFix.js";
export { fillLinkContents } from "@/linkContents.js";
export { setDocumentMetadata } from "@/documentMetadata.js";
export type { DocumentMetadata } from "@/documentMetadata.js";
