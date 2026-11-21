"use strict";
const vscode = require("vscode");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const YAML = require("yaml");
const Ajv = require("ajv");
const Ajv2020 = require("ajv/dist/2020.js");
const addFormats = require("ajv-formats");
const { applyOp } = require("./media/ops.js");

const VIEW_TYPE = "schemaEditor.visual";

/** Open editors, by document uri, so commands can reach the editor they were invoked from. */
const sessions = new Map();

// ---------------------------------------------------------------- schema lookup

function globToRegExp(glob) {
    let re = "";
    for (let i = 0; i < glob.length; i++) {
        const c = glob[i];
        if (c === "*") {
            if (glob[i + 1] === "*") {
                i++;
                if (glob[i + 1] === "/") { i++; re += "(?:.*/)?"; } else re += ".*";
            } else re += "[^/]*";
        } else if (c === "?") re += "[^/]";
        else re += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
    return new RegExp("^" + re + "$");
}

function readSchemaFile(file) {
    const text = fs.readFileSync(file, "utf8");
    return /\.ya?ml$/i.test(file) ? YAML.parse(text) : JSON.parse(text);
}

function buildValidator(schema) {
    const draft2020 = !schema.$schema || /2020-12|2019-09/.test(schema.$schema);
    const ajv = new (draft2020 ? Ajv2020 : Ajv)({ allErrors: true, strict: false });
    addFormats(ajv);
    return ajv.compile(schema);
}

/** Converts an Ajv error into { path: [...segments], message }. */
function toProblem(err) {
    const segments = err.instancePath.split("/").slice(1).map(s => s.replace(/~1/g, "/").replace(/~0/g, "~"));
    if (err.keyword === "required") segments.push(err.params.missingProperty);
    if (err.keyword === "additionalProperties") segments.push(err.params.additionalProperty);
    return { path: segments, message: err.message };
}

// ---------------------------------------------------------------- text <-> data

function isJsonDocument(document) {
    return /\.json$/i.test(document.fileName) || document.languageId === "json" || document.languageId === "jsonc";
}

function parseText(text, json) {
    if (text.trim() === "") return { data: {} };
    try {
        if (json) return { data: JSON.parse(text) };
        const doc = YAML.parseDocument(text);
        if (doc.errors.length) return { error: doc.errors[0].message };
        return { data: doc.toJS() ?? {} };
    } catch (e) {
        return { error: e.message };
    }
}

function applyJsonOps(text, ops) {
    let data = text.trim() === "" ? {} : JSON.parse(text);
    for (const op of ops) data = applyOp(data, op);
    const indent = /^[ \t]+(?=\S)/m.exec(text)?.[0] ?? "  ";
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    let out = JSON.stringify(data, null, indent).replace(/\n/g, eol);
    if (text === "" || /\n$/.test(text)) out += eol;
    return out;
}

/** Applies the ops to the YAML document model, which keeps comments, anchors and block styles. */
function applyYamlOps(text, ops) {
    const doc = YAML.parseDocument(text);
    if (doc.errors.length) throw new Error(doc.errors[0].message);
    if (doc.contents === null) doc.contents = doc.createNode({});
    for (const op of ops) {
        const p = op.path || [];
        switch (op.op) {
            case "set": {
                if (p.length === 0) { doc.contents = doc.createNode(op.value); break; }
                const existing = doc.getIn(p, true);
                if (YAML.isScalar(existing) && (op.value === null || typeof op.value !== "object")) {
                    existing.value = op.value;
                    if (typeof op.value === "string" && op.value.includes("\n") && !String(existing.type).startsWith("BLOCK")) {
                        existing.type = "BLOCK_LITERAL";
                    }
                } else {
                    doc.setIn(p, doc.createNode(op.value));
                }
                break;
            }
            case "delete":
                doc.deleteIn(p);
                break;
            case "insert": {
                const seq = doc.getIn(p, true);
                if (YAML.isSeq(seq)) seq.items.splice(op.index, 0, doc.createNode(op.value));
                else doc.setIn(p, doc.createNode([op.value]));
                break;
            }
            case "remove": {
                const seq = doc.getIn(p, true);
                if (YAML.isSeq(seq)) seq.items.splice(op.index, 1);
                break;
            }
            case "move": {
                const seq = doc.getIn(p, true);
                if (YAML.isSeq(seq)) {
                    const [item] = seq.items.splice(op.from, 1);
                    seq.items.splice(op.to, 0, item);
                }
                break;
            }
        }
    }
    // keep the file's wrapping style: files with long lines are not re-wrapped at 80 columns
    const lineWidth = text.split(/\r?\n/).some(line => line.length > 100) ? 0 : 80;
    return doc.toString({ lineWidth });
}

// ---------------------------------------------------------------- one editor

class Session {
    constructor(context, document, panel) {
        this.context = context;
        this.document = document;
        this.panel = panel;
        this.json = isJsonDocument(document);
        this.schemaPath = undefined;
        this.validator = undefined;
        this.selfText = undefined;
        this.queue = Promise.resolve();
        this.disposables = [];
        this.validateTimer = undefined;
    }

    get storageKey() { return "schema:" + this.document.uri.toString(); }
    post(message) { this.panel.webview.postMessage(message); }

    async start() {
        const webview = this.panel.webview;
        webview.options = { enableScripts: true, localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, "media")] };
        webview.html = this.html();
        sessions.set(this.document.uri.toString(), this);

        this.disposables.push(
            webview.onDidReceiveMessage(m => this.onMessage(m)),
            vscode.workspace.onDidChangeTextDocument(e => {
                if (e.document.uri.toString() === this.document.uri.toString() && e.contentChanges.length > 0) this.onDocumentChanged();
            }),
            this.panel.onDidDispose(() => this.dispose())
        );
    }

    dispose() {
        sessions.delete(this.document.uri.toString());
        this.schemaWatcher?.dispose();
        clearTimeout(this.validateTimer);
        this.disposables.forEach(d => d.dispose());
    }

    html() {
        const webview = this.panel.webview;
        const media = file => webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, "media", file));
        const nonce = crypto.randomBytes(16).toString("base64");
        return `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="${media("editor.css")}">
<title>TR-03183 Control Editor</title></head>
<body><div id="app"></div>
<script nonce="${nonce}" src="${media("ops.js")}"></script>
<script nonce="${nonce}" src="${media("editor.js")}"></script>
</body></html>`;
    }

    // -------- schema

    resolveSchemaPath() {
        const exists = p => p && fs.existsSync(p) && fs.statSync(p).isFile();
        const fsPath = this.document.uri.fsPath;
        const folder = vscode.workspace.getWorkspaceFolder(this.document.uri);

        const stored = this.context.workspaceState.get(this.storageKey);
        if (exists(stored)) return stored;

        const configured = vscode.workspace.getConfiguration("schemaEditor").get("schemas") || {};
        const root = folder?.uri.fsPath ?? path.dirname(fsPath);
        const relative = path.relative(root, fsPath).replace(/\\/g, "/");
        for (const [glob, target] of Object.entries(configured)) {
            if (globToRegExp(glob).test(relative)) {
                const file = path.resolve(root, target.replace("${workspaceFolder}", root));
                if (exists(file)) return file;
            }
        }

        const text = this.document.getText();
        const reference = this.json
            ? (() => { try { return JSON.parse(text).$schema; } catch { return undefined; } })()
            : /^#\s*yaml-language-server:\s*\$schema=(\S+)/m.exec(text)?.[1];
        if (typeof reference === "string" && !/^[a-z][a-z0-9+.-]*:\/\//i.test(reference)) {
            const file = path.resolve(path.dirname(fsPath), reference);
            if (exists(file)) return file;
        }
        return undefined;
    }

    async pickSchema() {
        const folder = vscode.workspace.getWorkspaceFolder(this.document.uri);
        const items = [{ label: "$(folder-opened) Browse…", browse: true }];
        const found = await vscode.workspace.findFiles("**/*.json", "**/{node_modules,dist,out}/**", 300);
        for (const uri of found) {
            try {
                const head = fs.readFileSync(uri.fsPath, "utf8").slice(0, 4096);
                if (/"\$schema"\s*:\s*"https?:\/\/json-schema\.org/.test(head)) {
                    items.push({ label: path.basename(uri.fsPath), description: vscode.workspace.asRelativePath(uri), file: uri.fsPath });
                }
            } catch { /* unreadable file, skip */ }
        }
        const choice = await vscode.window.showQuickPick(items, { title: "Select the JSON Schema for " + path.basename(this.document.fileName), placeHolder: "Schema file" });
        if (!choice) return false;
        let file = choice.file;
        if (choice.browse) {
            const picked = await vscode.window.showOpenDialog({ canSelectMany: false, defaultUri: folder?.uri, filters: { "Schema": ["json", "yml", "yaml"] } });
            if (!picked) return false;
            file = picked[0].fsPath;
        }
        await this.context.workspaceState.update(this.storageKey, file);
        return true;
    }

    loadSchema() {
        this.schemaWatcher?.dispose();
        this.validator = undefined;
        this.schemaPath = this.resolveSchemaPath();
        if (!this.schemaPath) return undefined;

        let schema;
        try {
            schema = readSchemaFile(this.schemaPath);
        } catch (e) {
            this.post({ type: "notice", level: "error", text: `Schema could not be read: ${e.message}` });
            return undefined;
        }
        try {
            this.validator = buildValidator(schema);
        } catch (e) {
            this.post({ type: "notice", level: "warning", text: `Validation is disabled, the schema could not be compiled: ${e.message}` });
        }
        const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(path.dirname(this.schemaPath), path.basename(this.schemaPath)));
        watcher.onDidChange(() => this.init(false));
        this.schemaWatcher = watcher;
        return schema;
    }

    async init(promptForSchema = true) {
        let schema = this.loadSchema();
        if (!schema && promptForSchema && await this.pickSchema()) schema = this.loadSchema();
        if (!schema) {
            this.post({ type: "noschema" });
            return;
        }
        const { data, error } = parseText(this.document.getText(), this.json);
        this.post({
            type: "init",
            schema,
            schemaName: path.basename(this.schemaPath),
            fileName: path.basename(this.document.fileName),
            format: this.json ? "json" : "yaml",
            data: error ? null : data,
            error
        });
        this.validate();
    }

    // -------- document <-> webview

    onMessage(message) {
        switch (message.type) {
            case "ready": this.init(); break;
            case "selectSchema": this.pickSchema().then(ok => ok && this.init(false)); break;
            case "openText": vscode.commands.executeCommand("vscode.openWith", this.document.uri, "default"); break;
            case "ops": this.applyOps(message.ops); break;
        }
    }

    applyOps(ops) {
        this.queue = this.queue.then(async () => {
            const text = this.document.getText();
            let out;
            try {
                out = this.json ? applyJsonOps(text, ops) : applyYamlOps(text, ops);
            } catch (e) {
                this.post({ type: "notice", level: "error", text: `The change was not applied: ${e.message}` });
                return;
            }
            if (out === text) return;
            this.selfText = out;
            const edit = new vscode.WorkspaceEdit();
            edit.replace(this.document.uri, new vscode.Range(this.document.positionAt(0), this.document.positionAt(text.length)), out);
            await vscode.workspace.applyEdit(edit);
        });
    }

    onDocumentChanged() {
        const text = this.document.getText();
        if (text === this.selfText) {
            // our own edit: the webview already shows it, only the validation changes
            this.scheduleValidation();
            return;
        }
        const { data, error } = parseText(text, this.json);
        this.post({ type: "data", data: error ? null : data, error });
        this.scheduleValidation();
    }

    scheduleValidation() {
        clearTimeout(this.validateTimer);
        this.validateTimer = setTimeout(() => this.validate(), 150);
    }

    validate() {
        if (!this.validator) return;
        const { data, error } = parseText(this.document.getText(), this.json);
        if (error) return;
        this.validator(data);
        const seen = new Set();
        const problems = [];
        for (const err of this.validator.errors ?? []) {
            const problem = toProblem(err);
            const key = problem.path.join("\u0001") + "\u0002" + problem.message;
            if (!seen.has(key)) { seen.add(key); problems.push(problem); }
        }
        this.post({ type: "errors", errors: problems });
    }
}

// ---------------------------------------------------------------- activation

function activeUri(arg) {
    if (arg instanceof vscode.Uri) return arg;
    const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
    if (input && input.uri) return input.uri;
    return vscode.window.activeTextEditor?.document.uri;
}

function activate(context) {
    context.subscriptions.push(
        vscode.window.registerCustomEditorProvider(VIEW_TYPE, {
            async resolveCustomTextEditor(document, panel) {
                await new Session(context, document, panel).start();
            }
        }, { webviewOptions: { retainContextWhenHidden: true }, supportsMultipleEditorsPerDocument: false }),

        vscode.commands.registerCommand("schemaEditor.open", arg => {
            const uri = activeUri(arg);
            if (uri) vscode.commands.executeCommand("vscode.openWith", uri, VIEW_TYPE);
        }),
        vscode.commands.registerCommand("schemaEditor.openAsText", arg => {
            const uri = activeUri(arg);
            if (uri) vscode.commands.executeCommand("vscode.openWith", uri, "default");
        }),
        vscode.commands.registerCommand("schemaEditor.selectSchema", async arg => {
            const uri = activeUri(arg);
            const session = uri && sessions.get(uri.toString());
            if (!session) {
                vscode.window.showInformationMessage("Open the file in the TR-03183 Control Editor first.");
                return;
            }
            if (await session.pickSchema()) session.init(false);
        })
    );
}

function deactivate() { }

module.exports = { activate, deactivate, _test: { applyYamlOps, applyJsonOps, buildValidator, parseText, toProblem, globToRegExp } };
