// Builds dist/<name>-<version>.vsix (cross-platform, no shell syntax in package.json).
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { name, version } = require("../package.json");

const root = path.join(__dirname, "..");
const out = path.join(root, "dist", `${name}-${version}.vsix`);
fs.mkdirSync(path.dirname(out), { recursive: true });
const vsce = path.join(root, "node_modules", "@vscode", "vsce", "vsce");
execFileSync(process.execPath, [vsce, "package", "--allow-missing-repository", "--no-dependencies", "--out", out], { cwd: root, stdio: "inherit" });
