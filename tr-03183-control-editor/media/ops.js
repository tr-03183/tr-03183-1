/*
 * Edit operations on plain JSON values. Shared by the webview (its local model) and the
 * extension host (JSON files), so both always apply an edit in exactly the same way.
 *
 *   { op: "set",    path, value }        set / replace the value at path
 *   { op: "delete", path }               delete the property / array element at path
 *   { op: "insert", path, index, value } insert into the array at path
 *   { op: "remove", path, index }        remove from the array at path
 *   { op: "move",   path, from, to }     move inside the array at path
 */
(function (root, factory) {
    if (typeof module === "object" && module.exports) module.exports = factory();
    else root.SchemaOps = factory();
})(typeof self !== "undefined" ? self : this, function () {

    function getIn(obj, path) {
        for (const key of path) {
            if (obj === null || obj === undefined) return undefined;
            obj = obj[key];
        }
        return obj;
    }

    /** Walks to the parent of path, creating missing containers on the way. */
    function ensureParent(root, path) {
        let node = root;
        for (let i = 0; i < path.length - 1; i++) {
            const key = path[i];
            if (node[key] === null || typeof node[key] !== "object") {
                node[key] = typeof path[i + 1] === "number" ? [] : {};
            }
            node = node[key];
        }
        return node;
    }

    function ensureArray(root, path) {
        let arr = getIn(root, path);
        if (!Array.isArray(arr)) {
            ensureParent(root, [...path, "_"])[path[path.length - 1]] = arr = [];
        }
        return arr;
    }

    function applyOp(root, op) {
        const path = op.path || [];
        if (root === null || typeof root !== "object") root = {};
        switch (op.op) {
            case "set":
                if (path.length === 0) return op.value;
                ensureParent(root, path)[path[path.length - 1]] = op.value;
                break;
            case "delete": {
                const parent = getIn(root, path.slice(0, -1));
                const key = path[path.length - 1];
                if (Array.isArray(parent)) parent.splice(key, 1);
                else if (parent) delete parent[key];
                break;
            }
            case "insert":
                if (path.length === 0) break;
                ensureArray(root, path).splice(op.index, 0, op.value);
                break;
            case "remove":
                ensureArray(root, path).splice(op.index, 1);
                break;
            case "move": {
                const arr = ensureArray(root, path);
                const [item] = arr.splice(op.from, 1);
                arr.splice(op.to, 0, item);
                break;
            }
        }
        return root;
    }

    return { applyOp, getIn };
});
