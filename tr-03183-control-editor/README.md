# TR-03183 Control Editor

A VS Code extension that edits JSON and YAML files in a form generated from a JSON Schema.

- **Form from the schema** – objects, arrays (add, remove, duplicate, reorder), enums, booleans, numbers, UUIDs (with generator), `$ref`, `allOf`, `oneOf`/`anyOf` variants. Required properties are marked, optional ones are added from an *Add property* list.
- **Validation** – Ajv validates the file while you edit. Problems are marked at the field and listed in the toolbar; click one to jump to it.
- **Edits the file, not a copy** – every change is a text edit of the open document, so undo/redo, save and source control work as usual. Changes made in the text editor appear in the form immediately.
- **YAML keeps its comments** – YAML files are edited through the `yaml` document model, so comments, anchors and block scalars are preserved. Untouched JSON is re-indented with the indentation the file already uses.

## Use

1. Open a `.json`, `.yml` or `.yaml` file, then use the *Open in TR-03183 Control Editor* button in the editor title (or *Open With… → TR-03183 Control Editor*).
2. The schema is found in this order:
   1. the schema chosen earlier with **Schema…** (remembered per file in the workspace),
   2. the `schemaEditor.schemas` setting,
   3. the file itself: `$schema` in JSON, or `# yaml-language-server: $schema=<relative path>` in YAML,
   4. otherwise you are asked to pick one.

```jsonc
// .vscode/settings.json
"schemaEditor.schemas": {
    "controls/yml/*.yml": "modules/utils/src/schema/tr03183_controls_v1.1.2.json"
}
```

## Run from source

```sh
cd tr-03183-control-editor
npm install
code --extensionDevelopmentPath=.
```

Build with `npm run build` (bundles into `out/`), package with `npm run package` (`dist/*.vsix`) and install with `npm run install-local`.

## Limits

- Only local schema files; `$ref`s must point into the same schema (`#/$defs/...`).
- `if`/`then`/`else`, `patternProperties` and `not` are validated but not used to shape the form.
- When YAML is edited, VS Code's `yaml` library re-serialises the nodes it touches; the file is re-wrapped at 80 columns, or not at all if it already has lines over 100 characters, so a first edit can still reformat some text (the content is unchanged).
