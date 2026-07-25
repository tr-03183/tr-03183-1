// asciidoctor@4's package.json "exports" map omits a "types" condition for
// its main entry point (only "./cli" has one), so resolving it through
// "exports" - as "moduleResolution": "bundler" does - can't find its
// (perfectly real) declaration file. Re-declaring the module here, backed
// by a relative filesystem path (which bypasses package "exports"
// encapsulation entirely, unlike a tsconfig "paths" override, which
// tsc-alias silently stops rewriting *any* alias over once it sees a
// non-wildcard entry), works around it without waiting on upstream.
declare module "asciidoctor" {
  export { Document, PreprocessorReader, IncludeProcessorDslInterface } from "../node_modules/asciidoctor/types/index.js";
}
