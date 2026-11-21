// Bundles extension.js and its dependencies (ajv, ajv-formats, yaml) into out/extension.js.
// Only "vscode" stays external, it is provided by the host.
const esbuild = require("esbuild");
const path = require("node:path");

const root = path.join(__dirname, "..");
const watch = process.argv.includes("--watch");

const options = {
    entryPoints: [path.join(root, "extension.js")],
    outfile: path.join(root, "out", "extension.js"),
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node18",
    external: ["vscode"],
    minify: !watch,
    sourcemap: watch,
    logLevel: "info"
};

(watch ? esbuild.context(options).then(ctx => ctx.watch()) : esbuild.build(options))
    .catch(() => process.exit(1));
