// To parse this data:
//
//   import { Convert, Controls110 } from "./file";
//
//   const controls110 = Convert.toControls110(json);
//
// These functions will throw an error if the JSON doesn't
// match the expected interface, even if the JSON is valid.

export interface Controls110 {
    catalog?:      Catalog;
    controlGroup?: ControlGroup;
    schemaVersion: SchemaVersion;
}

export interface Catalog {
    backmatter?: { [key: string]: any };
    creator:     string;
    groups?:     ControlGroup[];
    groupsRef?:  string[];
    id:          string;
    mapping?:    { [key: string]: any };
    title:       string;
    uuid:        string;
    version:     string;
}

export interface ControlGroup {
    controls?:    Control[];
    description?: string;
    general?:     string;
    id:           string;
    remarks?:     string;
    subgroups?:   ControlSubgroup[];
    title?:       string;
}

export interface Control {
    assessmentGuidance?:     string;
    documentation?:          string;
    enhancements?:           string[];
    general?:                string;
    id:                      string;
    implementationGuidance?: string;
    input?:                  string;
    mapping?:                Mapping[];
    output?:                 string;
    remarks?:                string;
    risk?:                   Risk;
    statements:              string[];
    title?:                  string;
    type?:                   Type;
}

export interface Mapping {
    description:   string;
    relationship:  Relationship;
    targetCatalog: string;
    targetControl: string;
}

export enum Relationship {
    SubsetOf = "subset-of",
    SupersetOf = "superset-of",
}

export interface Risk {
    assets?:      string[];
    environment?: Environment;
    scenario:     string;
}

export interface Environment {
    accessRestrictions?:    AccessRestriction[];
    interfaceRestrictions?: InterfaceRestriction[];
    userCapabilities?:      UserCapability[];
}

export enum AccessRestriction {
    Internal = "Internal",
    Local = "Local",
    Movable = "Movable",
    NonRestricted = "Non-Restricted",
    PublicRestricted = "Public Restricted",
}

export enum InterfaceRestriction {
    DedicatedKnownNetwork = "Dedicated Known Network",
    KnownNetwork = "Known Network",
    Local = "Local",
    Network = "Network",
    Remote = "Remote",
}

export enum UserCapability {
    Instructed = "Instructed",
    Layman = "Layman",
    Skilled = "Skilled",
}

export enum Type {
    Activity = "Activity",
    Control = "Control",
    Mechanism = "Mechanism",
}

export interface ControlSubgroup {
    controls:     Control[];
    description?: string;
    general?:     string;
    id:           string;
    remarks?:     string;
    title?:       string;
}

export enum SchemaVersion {
    The110 = "1.1.0",
}

// Converts JSON strings to/from your types
// and asserts the results of JSON.parse at runtime
export class Convert {
    public static toControls110(json: string): Controls110 {
        return cast(JSON.parse(json), r("Controls110"));
    }

    public static controls110ToJson(value: Controls110): string {
        return JSON.stringify(uncast(value, r("Controls110")), null, 2);
    }
}

function invalidValue(typ: any, val: any, key: any, parent: any = ''): never {
    const prettyTyp = prettyTypeName(typ);
    const parentText = parent ? ` on ${parent}` : '';
    const keyText = key ? ` for key "${key}"` : '';
    throw Error(`Invalid value${keyText}${parentText}. Expected ${prettyTyp} but got ${JSON.stringify(val)}`);
}

function prettyTypeName(typ: any): string {
    if (Array.isArray(typ)) {
        if (typ.length === 2 && typ[0] === undefined) {
            return `an optional ${prettyTypeName(typ[1])}`;
        } else {
            return `one of [${typ.map(a => { return prettyTypeName(a); }).join(", ")}]`;
        }
    } else if (typeof typ === "object" && typ.literal !== undefined) {
        return typ.literal;
    } else {
        return typeof typ;
    }
}

function jsonToJSProps(typ: any): any {
    if (typ.jsonToJS === undefined) {
        const map: any = {};
        typ.props.forEach((p: any) => map[p.json] = { key: p.js, typ: p.typ });
        typ.jsonToJS = map;
    }
    return typ.jsonToJS;
}

function jsToJSONProps(typ: any): any {
    if (typ.jsToJSON === undefined) {
        const map: any = {};
        typ.props.forEach((p: any) => map[p.js] = { key: p.json, typ: p.typ });
        typ.jsToJSON = map;
    }
    return typ.jsToJSON;
}

function transform(val: any, typ: any, getProps: any, key: any = '', parent: any = ''): any {
    function transformPrimitive(typ: string, val: any): any {
        if (typeof typ === typeof val) return val;
        return invalidValue(typ, val, key, parent);
    }

    function transformUnion(typs: any[], val: any): any {
        // val must validate against one typ in typs
        const l = typs.length;
        for (let i = 0; i < l; i++) {
            const typ = typs[i];
            try {
                return transform(val, typ, getProps);
            } catch (_) {}
        }
        return invalidValue(typs, val, key, parent);
    }

    function transformEnum(cases: string[], val: any): any {
        if (cases.indexOf(val) !== -1) return val;
        return invalidValue(cases.map(a => { return l(a); }), val, key, parent);
    }

    function transformArray(typ: any, val: any): any {
        // val must be an array with no invalid elements
        if (!Array.isArray(val)) return invalidValue(l("array"), val, key, parent);
        return val.map(el => transform(el, typ, getProps));
    }

    function transformDate(val: any): any {
        if (val === null) {
            return null;
        }
        const d = new Date(val);
        if (isNaN(d.valueOf())) {
            return invalidValue(l("Date"), val, key, parent);
        }
        return d;
    }

    function transformObject(props: { [k: string]: any }, additional: any, val: any): any {
        if (val === null || typeof val !== "object" || Array.isArray(val)) {
            return invalidValue(l(ref || "object"), val, key, parent);
        }
        const result: any = {};
        Object.getOwnPropertyNames(props).forEach(key => {
            const prop = props[key];
            const v = Object.prototype.hasOwnProperty.call(val, key) ? val[key] : undefined;
            result[prop.key] = transform(v, prop.typ, getProps, key, ref);
        });
        Object.getOwnPropertyNames(val).forEach(key => {
            if (!Object.prototype.hasOwnProperty.call(props, key)) {
                result[key] = transform(val[key], additional, getProps, key, ref);
            }
        });
        return result;
    }

    if (typ === "any") return val;
    if (typ === null) {
        if (val === null) return val;
        return invalidValue(typ, val, key, parent);
    }
    if (typ === false) return invalidValue(typ, val, key, parent);
    let ref: any = undefined;
    while (typeof typ === "object" && typ.ref !== undefined) {
        ref = typ.ref;
        typ = typeMap[typ.ref];
    }
    if (Array.isArray(typ)) return transformEnum(typ, val);
    if (typeof typ === "object") {
        return typ.hasOwnProperty("unionMembers") ? transformUnion(typ.unionMembers, val)
            : typ.hasOwnProperty("arrayItems")    ? transformArray(typ.arrayItems, val)
            : typ.hasOwnProperty("props")         ? transformObject(getProps(typ), typ.additional, val)
            : invalidValue(typ, val, key, parent);
    }
    // Numbers can be parsed by Date but shouldn't be.
    if (typ === Date && typeof val !== "number") return transformDate(val);
    return transformPrimitive(typ, val);
}

function cast<T>(val: any, typ: any): T {
    return transform(val, typ, jsonToJSProps);
}

function uncast<T>(val: T, typ: any): any {
    return transform(val, typ, jsToJSONProps);
}

function l(typ: any) {
    return { literal: typ };
}

function a(typ: any) {
    return { arrayItems: typ };
}

function u(...typs: any[]) {
    return { unionMembers: typs };
}

function o(props: any[], additional: any) {
    return { props, additional };
}

function m(additional: any) {
    return { props: [], additional };
}

function r(name: string) {
    return { ref: name };
}

const typeMap: any = {
    "Controls110": o([
        { json: "catalog", js: "catalog", typ: u(undefined, r("Catalog")) },
        { json: "controlGroup", js: "controlGroup", typ: u(undefined, r("ControlGroup")) },
        { json: "schemaVersion", js: "schemaVersion", typ: r("SchemaVersion") },
    ], false),
    "Catalog": o([
        { json: "backmatter", js: "backmatter", typ: u(undefined, m("any")) },
        { json: "creator", js: "creator", typ: "" },
        { json: "groups", js: "groups", typ: u(undefined, a(r("ControlGroup"))) },
        { json: "groupsRef", js: "groupsRef", typ: u(undefined, a("")) },
        { json: "id", js: "id", typ: "" },
        { json: "mapping", js: "mapping", typ: u(undefined, m("any")) },
        { json: "title", js: "title", typ: "" },
        { json: "uuid", js: "uuid", typ: "" },
        { json: "version", js: "version", typ: "" },
    ], false),
    "ControlGroup": o([
        { json: "controls", js: "controls", typ: u(undefined, a(r("Control"))) },
        { json: "description", js: "description", typ: u(undefined, "") },
        { json: "general", js: "general", typ: u(undefined, "") },
        { json: "id", js: "id", typ: "" },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "subgroups", js: "subgroups", typ: u(undefined, a(r("ControlSubgroup"))) },
        { json: "title", js: "title", typ: u(undefined, "") },
    ], false),
    "Control": o([
        { json: "assessmentGuidance", js: "assessmentGuidance", typ: u(undefined, "") },
        { json: "documentation", js: "documentation", typ: u(undefined, "") },
        { json: "enhancements", js: "enhancements", typ: u(undefined, a("")) },
        { json: "general", js: "general", typ: u(undefined, "") },
        { json: "id", js: "id", typ: "" },
        { json: "implementationGuidance", js: "implementationGuidance", typ: u(undefined, "") },
        { json: "input", js: "input", typ: u(undefined, "") },
        { json: "mapping", js: "mapping", typ: u(undefined, a(r("Mapping"))) },
        { json: "output", js: "output", typ: u(undefined, "") },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "risk", js: "risk", typ: u(undefined, r("Risk")) },
        { json: "statements", js: "statements", typ: a("") },
        { json: "title", js: "title", typ: u(undefined, "") },
        { json: "type", js: "type", typ: u(undefined, r("Type")) },
    ], false),
    "Mapping": o([
        { json: "description", js: "description", typ: "" },
        { json: "relationship", js: "relationship", typ: r("Relationship") },
        { json: "targetCatalog", js: "targetCatalog", typ: "" },
        { json: "targetControl", js: "targetControl", typ: "" },
    ], false),
    "Risk": o([
        { json: "assets", js: "assets", typ: u(undefined, a("")) },
        { json: "environment", js: "environment", typ: u(undefined, r("Environment")) },
        { json: "scenario", js: "scenario", typ: "" },
    ], false),
    "Environment": o([
        { json: "accessRestrictions", js: "accessRestrictions", typ: u(undefined, a(r("AccessRestriction"))) },
        { json: "interfaceRestrictions", js: "interfaceRestrictions", typ: u(undefined, a(r("InterfaceRestriction"))) },
        { json: "userCapabilities", js: "userCapabilities", typ: u(undefined, a(r("UserCapability"))) },
    ], false),
    "ControlSubgroup": o([
        { json: "controls", js: "controls", typ: a(r("Control")) },
        { json: "description", js: "description", typ: u(undefined, "") },
        { json: "general", js: "general", typ: u(undefined, "") },
        { json: "id", js: "id", typ: "" },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "title", js: "title", typ: u(undefined, "") },
    ], false),
    "Relationship": [
        "subset-of",
        "superset-of",
    ],
    "AccessRestriction": [
        "Internal",
        "Local",
        "Movable",
        "Non-Restricted",
        "Public Restricted",
    ],
    "InterfaceRestriction": [
        "Dedicated Known Network",
        "Known Network",
        "Local",
        "Network",
        "Remote",
    ],
    "UserCapability": [
        "Instructed",
        "Layman",
        "Skilled",
    ],
    "Type": [
        "Activity",
        "Control",
        "Mechanism",
    ],
    "SchemaVersion": [
        "1.1.0",
    ],
};
