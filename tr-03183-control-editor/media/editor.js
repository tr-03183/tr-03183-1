/* Webview: renders a form for the JSON Schema and edits the document model. */
(function () {
    "use strict";
    const vscode = acquireVsCodeApi();
    const { applyOp, getIn } = SchemaOps;

    let schema = {};
    let model = {};
    let meta = { schemaName: "", fileName: "", format: "json" };
    let problems = [];
    let banner = null;
    let problemsOpen = false;
    const saved = vscode.getState() || {};
    const openState = saved.open || {};
    const app = document.getElementById("app");

    // ------------------------------------------------------------ helpers

    function h(tag, attrs, ...kids) {
        const el = document.createElement(tag);
        for (const [key, value] of Object.entries(attrs || {})) {
            if (value === null || value === undefined || value === false) continue;
            if (key === "class") el.className = value;
            else if (key.startsWith("on")) el.addEventListener(key.slice(2), value);
            else el.setAttribute(key, value === true ? "" : value);
        }
        for (const kid of kids.flat()) {
            if (kid === null || kid === undefined || kid === false) continue;
            el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
        }
        return el;
    }

    const pk = path => JSON.stringify(path.map(String));
    /** pk() escaped for use inside a single-quoted attribute selector. */
    const attr = path => pk(path).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
    const button = (label, title, onclick, cls) => h("button", { type: "button", class: "btn " + (cls || ""), title, onclick }, label);
    const saveState = () => vscode.setState({ open: openState });
    const isObject = v => v !== null && typeof v === "object" && !Array.isArray(v);

    // ------------------------------------------------------------ schema handling

    function resolveRef(ref) {
        if (!ref.startsWith("#")) return {};
        let node = schema;
        for (const part of ref.slice(1).split("/").filter(Boolean)) {
            node = node && node[decodeURIComponent(part).replace(/~1/g, "/").replace(/~0/g, "~")];
        }
        return node || {};
    }

    function deref(s) {
        for (let i = 0; s && s.$ref && i < 30; i++) {
            const { $ref, ...rest } = s;
            s = { ...resolveRef($ref), ...rest };
        }
        return s !== null && typeof s === "object" ? s : {};
    }

    function merge(a, b) {
        return { ...a, ...b, properties: { ...a.properties, ...b.properties }, required: [...(a.required || []), ...(b.required || [])] };
    }

    function flatten(s) {
        s = deref(s);
        if (!s.allOf) return s;
        const { allOf, ...base } = s;
        return allOf.reduce((acc, sub) => merge(acc, flatten(sub)), base);
    }

    const isTyped = s => s.type || s.properties || s.enum || s.const !== undefined || s.items;

    function typeOfValue(v) {
        if (v === null) return "null";
        if (Array.isArray(v)) return "array";
        if (typeof v === "number") return Number.isInteger(v) ? "integer" : "number";
        return typeof v;
    }

    function typesOf(s) {
        return [].concat(s.type || (s.properties ? "object" : s.items ? "array" : []));
    }

    function matches(s, value) {
        if (s.const !== undefined) return JSON.stringify(s.const) === JSON.stringify(value);
        if (s.enum) return s.enum.some(e => JSON.stringify(e) === JSON.stringify(value));
        const types = typesOf(s);
        if (!types.length) return true;
        const t = typeOfValue(value);
        return types.includes(t) || (t === "integer" && types.includes("number"));
    }

    /** Resolves $ref / allOf and picks the oneOf / anyOf branch that fits the value. */
    function effective(s, value) {
        s = flatten(s);
        const alternatives = s.oneOf || s.anyOf;
        if (!alternatives) return s;
        const variants = alternatives.map(flatten);
        if (!variants.some(isTyped)) return s; // branches that only add "required" constraints
        let index = value === undefined ? 0 : variants.findIndex(v => matches(v, value));
        if (index < 0) index = 0;
        const { oneOf, anyOf, ...base } = s;
        return { ...merge(base, variants[index]), __variants: variants, __variant: index };
    }

    function kindOf(s, value) {
        if (s.const !== undefined) return "const";
        if (s.enum) return "enum";
        const types = typesOf(s).filter(t => t !== "null");
        let type = types[0];
        if (types.length > 1 && value !== undefined) type = types.find(t => t === typeOfValue(value) || (t === "number" && typeOfValue(value) === "integer")) || type;
        if (!type) type = value !== undefined && value !== null ? typeOfValue(value) : "string";
        return type === "integer" ? "number" : type;
    }

    const labelOf = (key, s) => s.title || String(key);

    function defaultFor(sch, withRequired = true) {
        const s = effective(sch);
        if (s.const !== undefined) return s.const;
        if (s.default !== undefined) return JSON.parse(JSON.stringify(s.default));
        if (s.enum) return s.enum[0];
        switch (kindOf(s)) {
            case "object": {
                const out = {};
                if (withRequired) {
                    for (const key of s.required || []) if (s.properties && s.properties[key]) out[key] = defaultFor(s.properties[key]);
                }
                return out;
            }
            case "array": return [];
            case "boolean": return false;
            case "number": return s.minimum !== undefined ? s.minimum : 0;
            default: return s.format === "uuid" ? crypto.randomUUID() : "";
        }
    }

    // ------------------------------------------------------------ editing

    let pending = [];
    let flushTimer;

    function flush() {
        clearTimeout(flushTimer);
        if (pending.length) {
            vscode.postMessage({ type: "ops", ops: pending });
            pending = [];
        }
    }

    /** Edits that do not change the structure, e.g. typing: coalesced, the form is left as it is. */
    function edit(path, value) {
        const op = { op: "set", path, value };
        model = applyOp(model, op);
        const last = pending[pending.length - 1];
        if (last && last.op === "set" && pk(last.path) === pk(path)) pending[pending.length - 1] = op;
        else pending.push(op);
        clearTimeout(flushTimer);
        flushTimer = setTimeout(flush, 250);
        refreshItemLabels(path);
    }

    /** Edits that change the structure: applied right away, the form is rebuilt. */
    function change(op) {
        model = applyOp(model, op);
        pending.push(op);
        flush();
        rerender();
    }

    function refreshItemLabels(path) {
        for (let i = 1; i <= path.length; i++) {
            const prefix = path.slice(0, i);
            if (typeof prefix[i - 1] !== "number") continue;
            const label = app.querySelector(`[data-item='${attr(prefix)}'] > summary .lbl`);
            if (label) label.textContent = itemLabel(getIn(model, prefix), prefix[i - 1]);
        }
    }

    function itemLabel(item, index) {
        if (isObject(item)) {
            const parts = ["id", "name", "title"].filter(k => typeof item[k] === "string" && item[k]).map(k => item[k]);
            if (parts.length) return `${index + 1}. ${parts.join(" – ")}`;
        } else if (typeof item === "string" && item) {
            return `${index + 1}. ${item}`;
        }
        return `Item ${index + 1}`;
    }

    // ------------------------------------------------------------ controls

    function scalarControl(s, kind, value, path, required) {
        if (kind === "const") return h("span", { class: "const" }, JSON.stringify(s.const));

        if (kind === "enum") {
            const select = h("select", { onchange: () => {
                const chosen = s.enum.find(e => String(e) === select.value);
                if (chosen === undefined) change({ op: "delete", path }); else edit(path, chosen);
            } });
            if (!required || value === undefined) select.append(h("option", { value: "" }, ""));
            for (const e of s.enum) select.append(h("option", { value: String(e), selected: e === value }, String(e)));
            return select;
        }

        if (kind === "boolean") {
            return h("input", { type: "checkbox", checked: value === true, onchange: ev => edit(path, ev.target.checked) });
        }

        if (kind === "number") {
            return h("input", { type: "number", value: value ?? "", min: s.minimum, max: s.maximum, step: s.multipleOf || (s.type === "integer" ? 1 : "any"),
                oninput: ev => {
                    if (ev.target.value === "") change({ op: "delete", path });
                    else edit(path, Number(ev.target.value));
                } });
        }

        // strings
        const text = typeof value === "string" ? value : value === undefined || value === null ? "" : String(value);
        const longText = s.format === undefined && !s.maxLength || s.maxLength > 120;
        const input = longText
            ? h("textarea", { rows: 1, spellcheck: "false", oninput: ev => { grow(ev.target); edit(path, ev.target.value); } })
            : h("input", { type: "text", spellcheck: "false", maxlength: s.maxLength, oninput: ev => edit(path, ev.target.value) });
        input.value = text;
        if (longText) requestAnimationFrame(() => grow(input));
        if (s.format === "uuid") {
            return h("div", { class: "with-action" }, input,
                button("New", "Generate a new UUID", () => { const id = crypto.randomUUID(); input.value = id; edit(path, id); }));
        }
        return input;
    }

    function grow(textarea) {
        textarea.style.height = "auto";
        textarea.style.height = textarea.scrollHeight + 2 + "px";
    }

    // ------------------------------------------------------------ fields

    /** Label + control for one property (or array item) of any type. */
    function field(key, sch, value, path, opts = {}) {
        const s = effective(sch, value);
        const kind = kindOf(s, value);
        const complex = kind === "object" || kind === "array";
        const label = opts.label || labelOf(key, s);
        const removeBtn = opts.onRemove && button("×", "Remove", opts.onRemove, "danger");
        const variantSelect = s.__variants && s.__variants.length > 1 && h("select", { class: "variant", title: "Type of this value", onchange: ev => {
            const chosen = s.__variants[Number(ev.target.value)];
            change({ op: "set", path, value: defaultFor(chosen) });
        } }, s.__variants.map((v, i) => h("option", { value: i, selected: i === s.__variant }, v.title || typesOf(v).join(" | ") || "Variant " + (i + 1))));
        const help = s.description ? h("span", { class: "help", title: s.description }, "?") : null;

        if (!complex) {
            return h("div", { class: "row", "data-path": pk(path) },
                h("label", { class: "lbl" + (opts.required ? " req" : "") }, label, help),
                h("div", { class: "ctl" }, variantSelect, scalarControl(s, kind, value, path, opts.required)),
                h("div", { class: "acts" }, opts.actions, removeBtn));
        }

        const key2 = pk(path);
        const open = key2 in openState ? openState[key2] : path.length <= 2;
        const body = kind === "object" ? objectBody(s, value, path) : arrayBody(s, value, path);
        const details = h("details", { class: "node", "data-path": key2, "data-item": opts.isItem ? key2 : null, open },
            h("summary", {},
                h("span", { class: "lbl" + (opts.required ? " req" : "") }, label),
                help, variantSelect,
                h("span", { class: "acts" }, opts.actions, removeBtn)),
            h("div", { class: "body" }, body));
        details.addEventListener("toggle", () => { openState[key2] = details.open; saveState(); });
        return details;
    }

    function objectBody(s, value, path) {
        const props = s.properties || {};
        const required = new Set(s.required || []);
        const current = isObject(value) ? value : {};
        const box = h("div", { class: "obj" });
        if (s.description && path.length) box.append(h("p", { class: "desc" }, s.description));

        for (const key of Object.keys(props)) {
            if (key in current || required.has(key)) {
                const isRequired = required.has(key);
                box.append(field(key, props[key], current[key], [...path, key], {
                    required: isRequired,
                    onRemove: !isRequired && (() => change({ op: "delete", path: [...path, key] }))
                }));
            }
        }

        const extra = s.additionalProperties;
        for (const key of Object.keys(current)) {
            if (key in props) continue;
            if (isObject(extra)) {
                box.append(field(key, extra, current[key], [...path, key], { onRemove: () => change({ op: "delete", path: [...path, key] }) }));
            } else {
                box.append(rawField(key, current[key], [...path, key]));
            }
        }

        const missing = Object.keys(props).filter(k => !(k in current) && !required.has(k));
        const footer = h("div", { class: "add-row" });
        if (missing.length) {
            const select = h("select", { class: "add", onchange: ev => {
                const key = ev.target.value;
                if (key) change({ op: "set", path: [...path, key], value: defaultFor(props[key]) });
            } }, h("option", { value: "" }, "+ Add property…"),
                missing.map(k => h("option", { value: k, title: effective(props[k]).description || "" }, labelOf(k, effective(props[k])))));
            footer.append(select);
        }
        if (isObject(extra) || extra === true) footer.append(newKeyInput(path, isObject(extra) ? extra : {}));
        if (footer.childNodes.length) box.append(footer);
        return box;
    }

    function newKeyInput(path, sch) {
        const input = h("input", { type: "text", class: "newkey", placeholder: "new key ⏎", spellcheck: "false", onkeydown: ev => {
            if (ev.key !== "Enter" || !input.value.trim()) return;
            change({ op: "set", path: [...path, input.value.trim()], value: defaultFor(sch) });
        } });
        return input;
    }

    /** A property the schema does not describe: edited as raw JSON. */
    function rawField(key, value, path) {
        const area = h("textarea", { rows: 2, spellcheck: "false", oninput: ev => {
            try {
                const parsed = JSON.parse(ev.target.value);
                ev.target.classList.remove("invalid");
                edit(path, parsed);
            } catch { ev.target.classList.add("invalid"); }
            grow(ev.target);
        } });
        area.value = JSON.stringify(value, null, 2);
        requestAnimationFrame(() => grow(area));
        return h("div", { class: "row raw", "data-path": pk(path) },
            h("label", { class: "lbl", title: "Not described by the schema" }, key, h("span", { class: "tag" }, "extra")),
            h("div", { class: "ctl" }, area),
            h("div", { class: "acts" }, button("×", "Remove", () => change({ op: "delete", path }), "danger")));
    }

    function arrayBody(s, value, path) {
        const items = Array.isArray(value) ? value : [];
        const itemSchema = s.items || {};
        const itemEff = effective(itemSchema);
        const box = h("div", { class: "arr" });
        if (s.description && path.length) box.append(h("p", { class: "desc" }, s.description));

        if (itemEff.enum && !itemEff.enum.some(e => e !== null && typeof e === "object")) {
            const group = h("div", { class: "checks" }, itemEff.enum.map(option => h("label", { class: "check" },
                h("input", { type: "checkbox", checked: items.includes(option), onchange: ev => {
                    const next = itemEff.enum.filter(e => (e === option ? ev.target.checked : items.includes(e)));
                    change({ op: "set", path, value: next });
                } }), String(option))));
            box.append(group);
            return box;
        }

        items.forEach((item, index) => {
            const itemPath = [...path, index];
            const actions = [
                index > 0 && button("↑", "Move up", () => change({ op: "move", path, from: index, to: index - 1 })),
                index < items.length - 1 && button("↓", "Move down", () => change({ op: "move", path, from: index, to: index + 1 })),
                button("⧉", "Duplicate", () => change({ op: "insert", path, index: index + 1, value: JSON.parse(JSON.stringify(item)) }))
            ];
            box.append(field(index, itemSchema, item, itemPath, {
                label: itemLabel(item, index),
                isItem: true,
                actions,
                onRemove: () => change({ op: "remove", path, index })
            }));
        });

        const noun = itemEff.title || "item";
        box.append(h("div", { class: "add-row" }, button(`+ Add ${noun}`, "Add an entry", () => change({ op: "insert", path, index: items.length, value: defaultFor(itemSchema) }))));
        return box;
    }

    // ------------------------------------------------------------ page

    function rerender() {
        const scroll = window.scrollY;
        render();
        window.scrollTo(0, scroll);
    }

    function render() {
        app.textContent = "";

        const toolbar = h("header", { class: "toolbar" },
            h("div", { class: "heading" }, h("strong", {}, meta.fileName), h("span", { class: "dim" }, `${meta.format.toUpperCase()} · schema ${meta.schemaName}`)),
            h("div", { class: "tools" },
                h("button", { type: "button", class: "btn problems" + (problems.length ? " bad" : " ok"), onclick: () => { problemsOpen = !problemsOpen; render(); } },
                    problems.length ? `${problems.length} problem${problems.length > 1 ? "s" : ""}` : "Valid"),
                button("Expand all", "Open every section", () => toggleAll(true)),
                button("Collapse all", "Close every section", () => toggleAll(false)),
                button("Schema…", "Choose a different schema", () => vscode.postMessage({ type: "selectSchema" })),
                button("Text", "Open as text", () => vscode.postMessage({ type: "openText" }))));
        app.append(toolbar);

        if (banner) app.append(h("div", { class: "banner " + banner.level }, banner.text));
        if (problemsOpen && problems.length) app.append(problemList());

        if (model === null) {
            app.append(h("div", { class: "banner error" }, "The file cannot be parsed. Fix it in the text editor."));
            return;
        }

        const rootSchema = effective(schema, model);
        const form = h("main", { class: "form" });
        form.append(rootSchema.title ? h("h1", {}, rootSchema.title) : null);
        form.append(kindOf(rootSchema, model) === "object" ? objectBody(rootSchema, model, []) : field("value", schema, model, []));
        app.append(form);
        showProblems();
    }

    function toggleAll(open) {
        app.querySelectorAll("details").forEach(d => { d.open = open; openState[d.dataset.path] = open; });
        saveState();
    }

    function problemList() {
        return h("ul", { class: "problem-list" }, problems.slice(0, 200).map(p =>
            h("li", { onclick: () => reveal(p.path) }, h("span", { class: "where" }, "/" + p.path.join("/")), " ", p.message)));
    }

    function findElement(path) {
        for (let n = path.length; n >= 0; n--) {
            const el = app.querySelector(`[data-path='${attr(path.slice(0, n))}']`);
            if (el) return el;
        }
        return null;
    }

    function reveal(path) {
        const el = findElement(path);
        if (!el) return;
        for (let p = el; p; p = p.parentElement) {
            if (p.tagName === "DETAILS") { p.open = true; openState[p.dataset.path] = true; }
        }
        el.scrollIntoView({ block: "center" });
        el.classList.add("flash");
        setTimeout(() => el.classList.remove("flash"), 1200);
    }

    function showProblems() {
        app.querySelectorAll(".errmsg").forEach(e => e.remove());
        app.querySelectorAll(".has-error").forEach(e => e.classList.remove("has-error"));
        for (const problem of problems) {
            const el = findElement(problem.path);
            if (!el) continue;
            el.classList.add("has-error");
            const message = h("div", { class: "errmsg" }, problem.message);
            if (el.tagName === "DETAILS") el.querySelector(":scope > .body").prepend(message);
            else el.querySelector(".ctl").append(message);
        }
        const badge = app.querySelector(".btn.problems");
        if (badge) {
            badge.textContent = problems.length ? `${problems.length} problem${problems.length > 1 ? "s" : ""}` : "Valid";
            badge.className = "btn problems " + (problems.length ? "bad" : "ok");
        }
    }

    // ------------------------------------------------------------ messages

    window.addEventListener("message", ({ data: message }) => {
        switch (message.type) {
            case "init":
                schema = message.schema;
                meta = message;
                model = message.data;
                banner = message.error ? { level: "error", text: message.error } : null;
                problems = [];
                render();
                break;
            case "data": // the file was changed outside of the form
                model = message.data;
                banner = message.error ? { level: "error", text: message.error } : null;
                rerender();
                break;
            case "errors":
                problems = message.errors;
                if (problemsOpen) rerender(); else showProblems();
                break;
            case "notice":
                banner = { level: message.level, text: message.text };
                rerender();
                break;
            case "noschema":
                app.textContent = "";
                app.append(h("div", { class: "empty" },
                    h("h2", {}, "No schema selected"),
                    h("p", {}, "Choose the JSON Schema that describes this file to get a form."),
                    button("Select schema…", "", () => vscode.postMessage({ type: "selectSchema" }), "primary"),
                    button("Open as text", "", () => vscode.postMessage({ type: "openText" }))));
                break;
        }
    });

    window.addEventListener("blur", flush);
    vscode.postMessage({ type: "ready" });
})();
