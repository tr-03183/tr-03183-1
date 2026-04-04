// To parse this data:
//
//   import { Convert, ControlsOscalCatalog } from "./file";
//
//   const controlsOscalCatalog = Convert.toControlsOscalCatalog(json);
//
// These functions will throw an error if the JSON doesn't
// match the expected interface, even if the JSON is valid.

export interface ControlsOscalCatalog {
    schema?: string;
    catalog: Catalog;
}

/**
 * A structured, organized collection of control information.
 */
export interface Catalog {
    backMatter?: BackMatter;
    controls?:   Control[];
    groups?:     ControlGroup[];
    metadata:    DocumentMetadata;
    params?:     Parameter[];
    /**
     * Provides a globally unique means to identify a given catalog instance.
     */
    uuid: string;
}

/**
 * A collection of resources that may be referenced from within the OSCAL document instance.
 */
export interface BackMatter {
    resources?: Resource[];
}

/**
 * A resource associated with content in the containing document instance. A resource may be
 * directly included in the document using base64 encoding or may point to one or more
 * equivalent internet resources.
 */
export interface Resource {
    /**
     * A resource encoded using the Base64 alphabet defined by RFC 2045.
     */
    base64?: Base64;
    /**
     * An optional citation consisting of end note text using structured markup.
     */
    citation?: Citation;
    /**
     * An optional short summary of the resource used to indicate the purpose of the resource.
     */
    description?: string;
    documentIDS?: DocumentIdentifier[];
    props?:       Property[];
    remarks?:     string;
    rlinks?:      ResourceLink[];
    /**
     * An optional name given to the resource, which may be used by a tool for display and
     * navigation.
     */
    title?: string;
    /**
     * A unique identifier for a resource.
     */
    uuid: string;
}

/**
 * A resource encoded using the Base64 alphabet defined by RFC 2045.
 */
export interface Base64 {
    /**
     * Name of the file before it was encoded as Base64 to be embedded in a resource. This is
     * the name that will be assigned to the file when the file is decoded.
     */
    filename?: string;
    /**
     * A label that indicates the nature of a resource, as a data serialization or format.
     */
    mediaType?: string;
    value:      string;
}

/**
 * An optional citation consisting of end note text using structured markup.
 */
export interface Citation {
    links?: Link[];
    props?: Property[];
    /**
     * A line of citation text.
     */
    text: string;
}

/**
 * A reference to a local or remote resource, that has a specific relation to the containing
 * object.
 */
export interface Link {
    /**
     * A resolvable URL reference to a resource.
     */
    href: string;
    /**
     * A label that indicates the nature of a resource, as a data serialization or format.
     */
    mediaType?: string;
    /**
     * Describes the type of relationship provided by the link's hypertext reference. This can
     * be an indicator of the link's purpose.
     */
    rel?: string;
    /**
     * In case where the href points to a back-matter/resource, this value will indicate the URI
     * fragment to append to any rlink associated with the resource. This value MUST be URI
     * encoded.
     */
    resourceFragment?: string;
    /**
     * A textual label to associate with the link, which may be used for presentation in a tool.
     */
    text?: string;
}

/**
 * An attribute, characteristic, or quality of the containing object expressed as a
 * namespace qualified name/value pair.
 */
export interface Property {
    /**
     * A textual label that provides a sub-type or characterization of the property's name.
     */
    class?: string;
    /**
     * An identifier for relating distinct sets of properties.
     */
    group?: string;
    /**
     * A textual label, within a namespace, that identifies a specific attribute,
     * characteristic, or quality of the property's containing object.
     */
    name: string;
    /**
     * A namespace qualifying the property's name. This allows different organizations to
     * associate distinct semantics with the same name.
     */
    ns?:      string;
    remarks?: string;
    /**
     * A unique identifier for a property.
     */
    uuid?: string;
    /**
     * Indicates the value of the attribute, characteristic, or quality.
     */
    value: string;
}

/**
 * A document identifier qualified by an identifier scheme.
 */
export interface DocumentIdentifier {
    identifier: string;
    /**
     * Qualifies the kind of document identifier using a URI. If the scheme is not provided the
     * value of the element will be interpreted as a string of characters.
     */
    scheme?: string;
}

/**
 * A URL-based pointer to an external resource with an optional hash for verification and
 * change detection.
 */
export interface ResourceLink {
    hashes?: Hash[];
    /**
     * A resolvable URL pointing to the referenced resource.
     */
    href: string;
    /**
     * A label that indicates the nature of a resource, as a data serialization or format.
     */
    mediaType?: string;
}

/**
 * A representation of a cryptographic digest generated over a resource using a specified
 * hash algorithm.
 */
export interface Hash {
    /**
     * The digest method by which a hash is derived.
     */
    algorithm: string;
    value:     string;
}

/**
 * A structured object representing a requirement or guideline, which when implemented will
 * reduce an aspect of risk related to an information system and its information.
 */
export interface Control {
    /**
     * A textual label that provides a sub-type or characterization of the control.
     */
    class?:    string;
    controls?: Control[];
    /**
     * Identifies a control such that it can be referenced in the defining catalog and other
     * OSCAL instances (e.g., profiles).
     */
    id:      string;
    links?:  Link[];
    params?: Parameter[];
    parts?:  Part[];
    props?:  Property[];
    /**
     * A name given to the control, which may be used by a tool for display and navigation.
     */
    title: string;
}

/**
 * Parameters provide a mechanism for the dynamic assignment of value(s) in a control.
 */
export interface Parameter {
    /**
     * A textual label that provides a characterization of the type, purpose, use or scope of
     * the parameter.
     */
    class?:       string;
    constraints?: Constraint[];
    /**
     * (deprecated) Another parameter invoking this one. This construct has been deprecated and
     * should not be used.
     */
    dependsOn?:  string;
    guidelines?: Guideline[];
    /**
     * A unique identifier for the parameter.
     */
    id: string;
    /**
     * A short, placeholder name for the parameter, which can be used as a substitute for a
     * value if no value is assigned.
     */
    label?:   string;
    links?:   Link[];
    props?:   Property[];
    remarks?: string;
    select?:  Selection;
    /**
     * Describes the purpose and use of a parameter.
     */
    usage?:  string;
    values?: string[];
}

/**
 * A formal or informal expression of a constraint or test.
 */
export interface Constraint {
    /**
     * A textual summary of the constraint to be applied.
     */
    description?: string;
    tests?:       ConstraintTest[];
}

/**
 * A test expression which is expected to be evaluated by a tool.
 */
export interface ConstraintTest {
    /**
     * A formal (executable) expression of a constraint.
     */
    expression: string;
    remarks?:   string;
}

/**
 * A prose statement that provides a recommendation for the use of a parameter.
 */
export interface Guideline {
    /**
     * Prose permits multiple paragraphs, lists, tables etc.
     */
    prose: string;
}

/**
 * Presenting a choice among alternatives.
 */
export interface Selection {
    choice?: string[];
    /**
     * Describes the number of selections that must occur. Without this setting, only one value
     * should be assumed to be permitted.
     */
    howMany?: ParameterCardinality;
}

/**
 * Describes the number of selections that must occur. Without this setting, only one value
 * should be assumed to be permitted.
 *
 * Name of the file before it was encoded as Base64 to be embedded in a resource. This is
 * the name that will be assigned to the file when the file is decoded.
 *
 * A non-colonized name as defined by XML Schema Part 2: Datatypes Second Edition.
 * https://www.w3.org/TR/xmlschema11-2/#NCName.
 *
 * A textual label that provides a sub-type or characterization of the property's name.
 *
 * An identifier for relating distinct sets of properties.
 *
 * A textual label, within a namespace, that identifies a specific attribute,
 * characteristic, or quality of the property's containing object.
 *
 * A textual label that provides a sub-type or characterization of the control.
 *
 * Identifies a control such that it can be referenced in the defining catalog and other
 * OSCAL instances (e.g., profiles).
 *
 * A textual label that provides a characterization of the type, purpose, use or scope of
 * the parameter.
 *
 * (deprecated) Another parameter invoking this one. This construct has been deprecated and
 * should not be used.
 *
 * A unique identifier for the parameter.
 *
 * An optional textual providing a sub-type or characterization of the part's name, or a
 * category to which the part belongs.
 *
 * A unique identifier for the part.
 *
 * A textual label that uniquely identifies the part's semantic type, which exists in a
 * value space qualified by the ns.
 *
 * A textual label that provides a sub-type or characterization of the group.
 *
 * Identifies the group for the purpose of cross-linking within the defining instance or
 * from other instances that reference the catalog.
 *
 * A reference to a role performed by a party.
 *
 * The type of action documented by the assembly, such as an approval.
 *
 * A unique identifier for the role.
 *
 * Describes the type of relationship provided by the link's hypertext reference. This can
 * be an indicator of the link's purpose.
 *
 * Indicates the type of address.
 */
export enum ParameterCardinality {
    One = "one",
    OneOrMore = "one-or-more",
}

/**
 * An annotated, markup-based textual element of a control's or catalog group's definition,
 * or a child of another part.
 */
export interface Part {
    /**
     * An optional textual providing a sub-type or characterization of the part's name, or a
     * category to which the part belongs.
     */
    class?: string;
    /**
     * A unique identifier for the part.
     */
    id?:    string;
    links?: Link[];
    /**
     * A textual label that uniquely identifies the part's semantic type, which exists in a
     * value space qualified by the ns.
     */
    name: string;
    /**
     * An optional namespace qualifying the part's name. This allows different organizations to
     * associate distinct semantics with the same name.
     */
    ns?:    string;
    parts?: Part[];
    props?: Property[];
    /**
     * Permits multiple paragraphs, lists, tables etc.
     */
    prose?: string;
    /**
     * An optional name given to the part, which may be used by a tool for display and
     * navigation.
     */
    title?: string;
}

/**
 * A group of controls, or of groups of controls.
 */
export interface ControlGroup {
    /**
     * A textual label that provides a sub-type or characterization of the group.
     */
    class?:    string;
    controls?: Control[];
    groups?:   ControlGroup[];
    /**
     * Identifies the group for the purpose of cross-linking within the defining instance or
     * from other instances that reference the catalog.
     */
    id?:     string;
    links?:  Link[];
    params?: Parameter[];
    parts?:  Part[];
    props?:  Property[];
    /**
     * A name given to the group, which may be used by a tool for display and navigation.
     */
    title: string;
}

/**
 * Provides information about the containing document, and defines concepts that are shared
 * across the document.
 */
export interface DocumentMetadata {
    actions?:            Action[];
    documentIDS?:        DocumentIdentifier[];
    lastModified:        Date;
    links?:              Link[];
    locations?:          Location[];
    oscalVersion:        string;
    parties?:            Party[];
    props?:              Property[];
    published?:          Date;
    remarks?:            string;
    responsibleParties?: ResponsibleParty[];
    revisions?:          RevisionHistoryEntry[];
    roles?:              Role[];
    /**
     * A name given to the document, which may be used by a tool for display and navigation.
     */
    title:   string;
    version: string;
}

/**
 * An action applied by a role within a given party to the content.
 */
export interface Action {
    /**
     * The date and time when the action occurred.
     */
    date?:               Date;
    links?:              Link[];
    props?:              Property[];
    remarks?:            string;
    responsibleParties?: ResponsibleParty[];
    /**
     * Specifies the action type system used.
     */
    system: string;
    /**
     * The type of action documented by the assembly, such as an approval.
     */
    type: string;
    /**
     * A unique identifier that can be used to reference this defined action elsewhere in an
     * OSCAL document. A UUID should be consistently used for a given location across revisions
     * of the document.
     */
    uuid: string;
}

/**
 * A reference to a set of persons and/or organizations that have responsibility for
 * performing the referenced role in the context of the containing object.
 */
export interface ResponsibleParty {
    links?:     Link[];
    partyUuids: string[];
    props?:     Property[];
    remarks?:   string;
    /**
     * A reference to a role performed by a party.
     */
    roleID: string;
}

/**
 * A physical point of presence, which may be associated with people, organizations, or
 * other concepts within the current or linked OSCAL document.
 */
export interface Location {
    address?:          Address;
    emailAddresses?:   string[];
    links?:            Link[];
    props?:            Property[];
    remarks?:          string;
    telephoneNumbers?: TelephoneNumber[];
    /**
     * A name given to the location, which may be used by a tool for display and navigation.
     */
    title?: string;
    urls?:  string[];
    /**
     * A unique ID for the location, for reference.
     */
    uuid: string;
}

/**
 * A postal address for the location.
 */
export interface Address {
    addrLines?: string[];
    /**
     * City, town or geographical region for the mailing address.
     */
    city?: string;
    /**
     * The ISO 3166-1 alpha-2 country code for the mailing address.
     */
    country?: string;
    /**
     * Postal or ZIP code for mailing address.
     */
    postalCode?: string;
    /**
     * State, province or analogous geographical region for a mailing address.
     */
    state?: string;
    /**
     * Indicates the type of address.
     */
    type?: string;
}

/**
 * A telephone service number as defined by ITU-T E.164.
 */
export interface TelephoneNumber {
    number: string;
    /**
     * Indicates the type of phone number.
     */
    type?: string;
}

/**
 * An organization or person, which may be associated with roles or other concepts within
 * the current or linked OSCAL document.
 */
export interface Party {
    addresses?:             Address[];
    emailAddresses?:        string[];
    externalIDS?:           PartyExternalIdentifier[];
    links?:                 Link[];
    locationUuids?:         string[];
    memberOfOrganizations?: string[];
    /**
     * The full name of the party. This is typically the legal name associated with the party.
     */
    name?:    string;
    props?:   Property[];
    remarks?: string;
    /**
     * A short common name, abbreviation, or acronym for the party.
     */
    shortName?:        string;
    telephoneNumbers?: TelephoneNumber[];
    /**
     * A category describing the kind of party the object describes.
     */
    type: PartyType;
    /**
     * A unique identifier for the party.
     */
    uuid: string;
}

/**
 * An identifier for a person or organization using a designated scheme. e.g. an Open
 * Researcher and Contributor ID (ORCID).
 */
export interface PartyExternalIdentifier {
    id: string;
    /**
     * Indicates the type of external identifier.
     */
    scheme: string;
}

/**
 * A category describing the kind of party the object describes.
 *
 * A label that indicates the nature of a resource, as a data serialization or format.
 *
 * A non-empty string with leading and trailing whitespace disallowed. Whitespace is: U+9,
 * U+10, U+32 or [
 * ]+
 *
 * In case where the href points to a back-matter/resource, this value will indicate the URI
 * fragment to append to any rlink associated with the resource. This value MUST be URI
 * encoded.
 *
 * Indicates the value of the attribute, characteristic, or quality.
 *
 * A formal (executable) expression of a constraint.
 *
 * A parameter value or set of values.
 *
 * A single line of an address.
 *
 * City, town or geographical region for the mailing address.
 *
 * The ISO 3166-1 alpha-2 country code for the mailing address.
 *
 * Postal or ZIP code for mailing address.
 *
 * State, province or analogous geographical region for a mailing address.
 *
 * The OSCAL model version the document was authored against and will conform to as valid.
 *
 * The full name of the party. This is typically the legal name associated with the party.
 *
 * A short common name, abbreviation, or acronym for the party.
 *
 * Used to distinguish a specific revision of an OSCAL document from other previous and
 * future versions.
 *
 * A short common name, abbreviation, or acronym for the role.
 *
 * The digest method by which a hash is derived.
 *
 * Indicates the type of phone number.
 */
export enum PartyType {
    Organization = "organization",
    Person = "person",
}

/**
 * An entry in a sequential list of revisions to the containing document, expected to be in
 * reverse chronological order (i.e. latest first).
 */
export interface RevisionHistoryEntry {
    lastModified?: Date;
    links?:        Link[];
    oscalVersion?: string;
    props?:        Property[];
    published?:    Date;
    remarks?:      string;
    /**
     * A name given to the document revision, which may be used by a tool for display and
     * navigation.
     */
    title?:  string;
    version: string;
}

/**
 * Defines a function, which might be assigned to a party in a specific situation.
 */
export interface Role {
    /**
     * A summary of the role's purpose and associated responsibilities.
     */
    description?: string;
    /**
     * A unique identifier for the role.
     */
    id:       string;
    links?:   Link[];
    props?:   Property[];
    remarks?: string;
    /**
     * A short common name, abbreviation, or acronym for the role.
     */
    shortName?: string;
    /**
     * A name given to the role, which may be used by a tool for display and navigation.
     */
    title: string;
}

// Converts JSON strings to/from your types
// and asserts the results of JSON.parse at runtime
export class Convert {
    public static toControlsOscalCatalog(json: string): ControlsOscalCatalog {
        return cast(JSON.parse(json), r("ControlsOscalCatalog"));
    }

    public static controlsOscalCatalogToJson(value: ControlsOscalCatalog): string {
        return JSON.stringify(uncast(value, r("ControlsOscalCatalog")), null, 2);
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
    "ControlsOscalCatalog": o([
        { json: "$schema", js: "schema", typ: u(undefined, "") },
        { json: "catalog", js: "catalog", typ: r("Catalog") },
    ], false),
    "Catalog": o([
        { json: "back-matter", js: "backMatter", typ: u(undefined, r("BackMatter")) },
        { json: "controls", js: "controls", typ: u(undefined, a(r("Control"))) },
        { json: "groups", js: "groups", typ: u(undefined, a(r("ControlGroup"))) },
        { json: "metadata", js: "metadata", typ: r("DocumentMetadata") },
        { json: "params", js: "params", typ: u(undefined, a(r("Parameter"))) },
        { json: "uuid", js: "uuid", typ: "" },
    ], false),
    "BackMatter": o([
        { json: "resources", js: "resources", typ: u(undefined, a(r("Resource"))) },
    ], false),
    "Resource": o([
        { json: "base64", js: "base64", typ: u(undefined, r("Base64")) },
        { json: "citation", js: "citation", typ: u(undefined, r("Citation")) },
        { json: "description", js: "description", typ: u(undefined, "") },
        { json: "document-ids", js: "documentIDS", typ: u(undefined, a(r("DocumentIdentifier"))) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "rlinks", js: "rlinks", typ: u(undefined, a(r("ResourceLink"))) },
        { json: "title", js: "title", typ: u(undefined, "") },
        { json: "uuid", js: "uuid", typ: "" },
    ], false),
    "Base64": o([
        { json: "filename", js: "filename", typ: u(undefined, "") },
        { json: "media-type", js: "mediaType", typ: u(undefined, "") },
        { json: "value", js: "value", typ: "" },
    ], false),
    "Citation": o([
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "text", js: "text", typ: "" },
    ], false),
    "Link": o([
        { json: "href", js: "href", typ: "" },
        { json: "media-type", js: "mediaType", typ: u(undefined, "") },
        { json: "rel", js: "rel", typ: u(undefined, "") },
        { json: "resource-fragment", js: "resourceFragment", typ: u(undefined, "") },
        { json: "text", js: "text", typ: u(undefined, "") },
    ], false),
    "Property": o([
        { json: "class", js: "class", typ: u(undefined, "") },
        { json: "group", js: "group", typ: u(undefined, "") },
        { json: "name", js: "name", typ: "" },
        { json: "ns", js: "ns", typ: u(undefined, "") },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "uuid", js: "uuid", typ: u(undefined, "") },
        { json: "value", js: "value", typ: "" },
    ], false),
    "DocumentIdentifier": o([
        { json: "identifier", js: "identifier", typ: "" },
        { json: "scheme", js: "scheme", typ: u(undefined, "") },
    ], false),
    "ResourceLink": o([
        { json: "hashes", js: "hashes", typ: u(undefined, a(r("Hash"))) },
        { json: "href", js: "href", typ: "" },
        { json: "media-type", js: "mediaType", typ: u(undefined, "") },
    ], false),
    "Hash": o([
        { json: "algorithm", js: "algorithm", typ: "" },
        { json: "value", js: "value", typ: "" },
    ], false),
    "Control": o([
        { json: "class", js: "class", typ: u(undefined, "") },
        { json: "controls", js: "controls", typ: u(undefined, a(r("Control"))) },
        { json: "id", js: "id", typ: "" },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "params", js: "params", typ: u(undefined, a(r("Parameter"))) },
        { json: "parts", js: "parts", typ: u(undefined, a(r("Part"))) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "title", js: "title", typ: "" },
    ], false),
    "Parameter": o([
        { json: "class", js: "class", typ: u(undefined, "") },
        { json: "constraints", js: "constraints", typ: u(undefined, a(r("Constraint"))) },
        { json: "depends-on", js: "dependsOn", typ: u(undefined, "") },
        { json: "guidelines", js: "guidelines", typ: u(undefined, a(r("Guideline"))) },
        { json: "id", js: "id", typ: "" },
        { json: "label", js: "label", typ: u(undefined, "") },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "select", js: "select", typ: u(undefined, r("Selection")) },
        { json: "usage", js: "usage", typ: u(undefined, "") },
        { json: "values", js: "values", typ: u(undefined, a("")) },
    ], false),
    "Constraint": o([
        { json: "description", js: "description", typ: u(undefined, "") },
        { json: "tests", js: "tests", typ: u(undefined, a(r("ConstraintTest"))) },
    ], false),
    "ConstraintTest": o([
        { json: "expression", js: "expression", typ: "" },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
    ], false),
    "Guideline": o([
        { json: "prose", js: "prose", typ: "" },
    ], false),
    "Selection": o([
        { json: "choice", js: "choice", typ: u(undefined, a("")) },
        { json: "how-many", js: "howMany", typ: u(undefined, r("ParameterCardinality")) },
    ], false),
    "Part": o([
        { json: "class", js: "class", typ: u(undefined, "") },
        { json: "id", js: "id", typ: u(undefined, "") },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "name", js: "name", typ: "" },
        { json: "ns", js: "ns", typ: u(undefined, "") },
        { json: "parts", js: "parts", typ: u(undefined, a(r("Part"))) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "prose", js: "prose", typ: u(undefined, "") },
        { json: "title", js: "title", typ: u(undefined, "") },
    ], false),
    "ControlGroup": o([
        { json: "class", js: "class", typ: u(undefined, "") },
        { json: "controls", js: "controls", typ: u(undefined, a(r("Control"))) },
        { json: "groups", js: "groups", typ: u(undefined, a(r("ControlGroup"))) },
        { json: "id", js: "id", typ: u(undefined, "") },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "params", js: "params", typ: u(undefined, a(r("Parameter"))) },
        { json: "parts", js: "parts", typ: u(undefined, a(r("Part"))) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "title", js: "title", typ: "" },
    ], false),
    "DocumentMetadata": o([
        { json: "actions", js: "actions", typ: u(undefined, a(r("Action"))) },
        { json: "document-ids", js: "documentIDS", typ: u(undefined, a(r("DocumentIdentifier"))) },
        { json: "last-modified", js: "lastModified", typ: Date },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "locations", js: "locations", typ: u(undefined, a(r("Location"))) },
        { json: "oscal-version", js: "oscalVersion", typ: "" },
        { json: "parties", js: "parties", typ: u(undefined, a(r("Party"))) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "published", js: "published", typ: u(undefined, Date) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "responsible-parties", js: "responsibleParties", typ: u(undefined, a(r("ResponsibleParty"))) },
        { json: "revisions", js: "revisions", typ: u(undefined, a(r("RevisionHistoryEntry"))) },
        { json: "roles", js: "roles", typ: u(undefined, a(r("Role"))) },
        { json: "title", js: "title", typ: "" },
        { json: "version", js: "version", typ: "" },
    ], false),
    "Action": o([
        { json: "date", js: "date", typ: u(undefined, Date) },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "responsible-parties", js: "responsibleParties", typ: u(undefined, a(r("ResponsibleParty"))) },
        { json: "system", js: "system", typ: "" },
        { json: "type", js: "type", typ: "" },
        { json: "uuid", js: "uuid", typ: "" },
    ], false),
    "ResponsibleParty": o([
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "party-uuids", js: "partyUuids", typ: a("") },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "role-id", js: "roleID", typ: "" },
    ], false),
    "Location": o([
        { json: "address", js: "address", typ: u(undefined, r("Address")) },
        { json: "email-addresses", js: "emailAddresses", typ: u(undefined, a("")) },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "telephone-numbers", js: "telephoneNumbers", typ: u(undefined, a(r("TelephoneNumber"))) },
        { json: "title", js: "title", typ: u(undefined, "") },
        { json: "urls", js: "urls", typ: u(undefined, a("")) },
        { json: "uuid", js: "uuid", typ: "" },
    ], false),
    "Address": o([
        { json: "addr-lines", js: "addrLines", typ: u(undefined, a("")) },
        { json: "city", js: "city", typ: u(undefined, "") },
        { json: "country", js: "country", typ: u(undefined, "") },
        { json: "postal-code", js: "postalCode", typ: u(undefined, "") },
        { json: "state", js: "state", typ: u(undefined, "") },
        { json: "type", js: "type", typ: u(undefined, "") },
    ], false),
    "TelephoneNumber": o([
        { json: "number", js: "number", typ: "" },
        { json: "type", js: "type", typ: u(undefined, "") },
    ], false),
    "Party": o([
        { json: "addresses", js: "addresses", typ: u(undefined, a(r("Address"))) },
        { json: "email-addresses", js: "emailAddresses", typ: u(undefined, a("")) },
        { json: "external-ids", js: "externalIDS", typ: u(undefined, a(r("PartyExternalIdentifier"))) },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "location-uuids", js: "locationUuids", typ: u(undefined, a("")) },
        { json: "member-of-organizations", js: "memberOfOrganizations", typ: u(undefined, a("")) },
        { json: "name", js: "name", typ: u(undefined, "") },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "short-name", js: "shortName", typ: u(undefined, "") },
        { json: "telephone-numbers", js: "telephoneNumbers", typ: u(undefined, a(r("TelephoneNumber"))) },
        { json: "type", js: "type", typ: r("PartyType") },
        { json: "uuid", js: "uuid", typ: "" },
    ], false),
    "PartyExternalIdentifier": o([
        { json: "id", js: "id", typ: "" },
        { json: "scheme", js: "scheme", typ: "" },
    ], false),
    "RevisionHistoryEntry": o([
        { json: "last-modified", js: "lastModified", typ: u(undefined, Date) },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "oscal-version", js: "oscalVersion", typ: u(undefined, "") },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "published", js: "published", typ: u(undefined, Date) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "title", js: "title", typ: u(undefined, "") },
        { json: "version", js: "version", typ: "" },
    ], false),
    "Role": o([
        { json: "description", js: "description", typ: u(undefined, "") },
        { json: "id", js: "id", typ: "" },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "short-name", js: "shortName", typ: u(undefined, "") },
        { json: "title", js: "title", typ: "" },
    ], false),
    "ParameterCardinality": [
        "one",
        "one-or-more",
    ],
    "PartyType": [
        "organization",
        "person",
    ],
};
