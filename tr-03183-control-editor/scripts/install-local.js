// Installs the .vsix built by "npm run package" (dist/) into VS Code.
const { execFileSync } = require("node:child_process");
const path = require("node:path");
const { name, version } = require("../package.json");

const file = path.join(__dirname, "..", "dist", `${name}-${version}.vsix`);
execFileSync("code", ["--install-extension", file, "--force"], { stdio: "inherit", shell: process.platform === "win32" });
