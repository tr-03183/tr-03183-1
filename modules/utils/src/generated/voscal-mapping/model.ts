// To parse this data:
//
//   import { Convert, ControlsOscalMapping } from "./file";
//
//   const controlsOscalMapping = Convert.toControlsOscalMapping(json);
//
// These functions will throw an error if the JSON doesn't
// match the expected interface, even if the JSON is valid.

export interface ControlsOscalMapping {
    schema?:           string;
    mappingCollection: MappingCollection;
}

/**
 * A collection of relationship-based control and/or control statement mappings.
 */
export interface MappingCollection {
    backMatter?: BackMatter;
    mappings:    ControlMapping[] | ControlMapping;
    metadata:    DocumentMetadata;
    provenance:  MappingProvenance;
    /**
     * A globally unique identifier with cross-instance scope for this catalog instance. This
     * UUID should be changed when this document is revised.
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
 * A mapping between two target resources.
 */
export interface ControlMapping {
    confidenceScore?:    ConfidenceScore;
    coverage?:           Coverage;
    links?:              Link[];
    mappingDescription?: string;
    maps:                MappingEntry[];
    /**
     * The method used for relating controls within the mapping. The supported methods are
     * aligned with the NIST Interagency Report (IR) 8477, Section 4.3 Set Theory Relationship
     * Mapping.
     */
    matchingRationale?: Matching;
    /**
     * The method used to complete the overall mapping.
     */
    method?:           Method;
    props?:            Property[];
    remarks?:          string;
    sourceGapSummary?: GapSummary;
    sourceResource:    MappedResourceReference;
    /**
     * The current status of this mapping document.
     */
    status?:           Status;
    targetGapSummary?: GapSummary;
    targetResource:    MappedResourceReference;
    /**
     * A machine-oriented, globally unique identifier with cross-instance scope that can be used
     * to reference this mapping definition elsewhere in this or other OSCAL instances. The
     * locally defined UUID of the mapping can be used to reference the data item locally or
     * globally (e.g., in an imported OSCAL instance). This UUID should be assigned per-subject,
     * which means it should be consistently used to identify the same mapping across revisions
     * of the document.
     */
    uuid: string;
}

/**
 * This records either a string category or a decimal value from 0-1 representing a
 * percentage. Both of these values describe an estimation of the author's confidence that
 * this mapping is correct and accurate.
 */
export interface ConfidenceScore {
    category?:   string;
    percentage?: number;
}

/**
 * A decimal value from 0-1, representing the percentage coverage of the targets by the
 * sources.
 */
export interface Coverage {
    /**
     * The method used to determine the coverage value.
     */
    generationMethod?: string;
    targetCoverage:    number;
}

/**
 * A relationship-based mapping between a source and target set consisting of members (i.e.,
 * controls, control statements) from the respective source and target.
 */
export interface MappingEntry {
    confidenceScore?: ConfidenceScore;
    coverage?:        Coverage;
    links?:           Link[];
    /**
     * The method used for relating controls within the mapping. The supported methods are
     * aligned with the NIST Interagency Report (IR) 8477, Section 4.3 Set Theory Relationship
     * Mapping.
     */
    matchingRationale?: Matching;
    /**
     * A namespace qualifying the relationship's value. This allows different organizations to
     * associate distinct semantics for relationships with the same name.
     */
    ns?:         string;
    props?:      Property[];
    qualifiers?: RelationshipQualifier[];
    /**
     * The relationship type for the mapping entry, which describes the relationship between the
     * effective requirements of the specified source and target sets in the context of the
     * matching-rationale method globaly defined in the provenance unless overwritten locally in
     * the map. The relationship type and the matching-rationale must be used together. However,
     * more than one matching-rationale method may apply to a source and target pair.
     */
    relationship: string;
    remarks?:     string;
    sources:      MappingEntryItemSourceOrTarget[];
    targets:      MappingEntryItemSourceOrTarget[];
    /**
     * The unique identifier for the mapping entry.
     */
    uuid: string;
}

/**
 * The method used for relating controls within the mapping. The supported methods are
 * aligned with the NIST Interagency Report (IR) 8477, Section 4.3 Set Theory Relationship
 * Mapping.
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
 * A reference to an identified subject that is of the specified type .
 *
 * A glob expression matching the IDs of one or more controls to be selected.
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
 * The method used to determine the coverage value.
 *
 * Indicates the type of phone number.
 */
export enum Matching {
    Functional = "functional",
    Semantic = "semantic",
    Syntactic = "syntactic",
}

/**
 * Describes requirements, incompatibilities and gaps that are identified between a target
 * and source in a mapping item.
 */
export interface RelationshipQualifier {
    /**
     * The category expresses the resolvable nature of the predicate.
     */
    category: Category;
    /**
     * Details that outline what requirements must be met, or cannot be met. If the qualifier
     * identifies a gap, this should idenfity the gap, and any incompatibilities.
     */
    description: string;
    /**
     * The predicate describes how the qualifer applies to the subject.
     */
    predicate: Predicate;
    remarks?:  string;
    /**
     * The focus of the qualifier.
     */
    subject: Subject;
}

/**
 * The category expresses the resolvable nature of the predicate.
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
 * A reference to an identified subject that is of the specified type .
 *
 * A glob expression matching the IDs of one or more controls to be selected.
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
 * The method used to determine the coverage value.
 *
 * Indicates the type of phone number.
 */
export enum Category {
    Addressable = "addressable",
    Blocked = "blocked",
    Restricted = "restricted",
}

/**
 * The predicate describes how the qualifer applies to the subject.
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
 * A reference to an identified subject that is of the specified type .
 *
 * A glob expression matching the IDs of one or more controls to be selected.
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
 * The method used to determine the coverage value.
 *
 * Indicates the type of phone number.
 */
export enum Predicate {
    HasIncompatibility = "has-incompatibility",
    HasRequirement = "has-requirement",
}

/**
 * The focus of the qualifier.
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
 * A reference to an identified subject that is of the specified type .
 *
 * A glob expression matching the IDs of one or more controls to be selected.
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
 * The method used to determine the coverage value.
 *
 * Indicates the type of phone number.
 */
export enum Subject {
    Both = "both",
    Source = "source",
    Target = "target",
}

/**
 * A specific edge within a source or target that is the subject of a mapping.
 */
export interface MappingEntryItemSourceOrTarget {
    /**
     * A reference to an identified subject that is of the specified type .
     */
    idRef:    string;
    links?:   Link[];
    props?:   Property[];
    remarks?: string;
    /**
     * The semantic type of the subject.
     */
    type: SubjectType;
}

/**
 * The semantic type of the subject.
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
 * The relationship type for the mapping entry, which describes the relationship between the
 * effective requirements of the specified source and target sets in the context of the
 * matching-rationale method globaly defined in the provenance unless overwritten locally in
 * the map. The relationship type and the matching-rationale must be used together. However,
 * more than one matching-rationale method may apply to a source and target pair.
 *
 * Selecting a control by its ID given as a literal.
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
 * The semantic type of the resource.
 *
 * Indicates the type of address.
 */
export enum SubjectType {
    Control = "control",
    Statement = "statement",
}

/**
 * The method used to complete the overall mapping.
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
 * A reference to an identified subject that is of the specified type .
 *
 * A glob expression matching the IDs of one or more controls to be selected.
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
 * The method used to determine the coverage value.
 *
 * Indicates the type of phone number.
 */
export enum Method {
    Automation = "automation",
    Human = "human",
    Hybrid = "hybrid",
}

/**
 * A by-id collection of all controls that were not mapped at all in this
 * mapping-collection. If a control is partially mapped, the parts of the control are not
 * mappable, the gap and discrepancies should be documented in the relationship-gal.
 */
export interface GapSummary {
    unmappedControls: SelectControl[];
    /**
     * A machine-oriented, globally unique identifier with cross-instance scope that can be used
     * to reference this mapping gap summary elsewhere in this or other OSCAL instances. The
     * locally defined UUID of the SSP can be used to reference the data item locally or
     * globally (e.g., in an imported OSCAL instance).This UUID should be assigned per-subject,
     * which means it should be consistently used to identify the same subject across revisions
     * of the document.
     */
    uuid: string;
}

/**
 * Select a control or controls from an imported control set.
 */
export interface SelectControl {
    matching?: MatchControlsByPattern[];
    /**
     * When a control is included, whether its child (dependent) controls are also included.
     */
    withChildControls?: IncludeContainedControlsWithControl;
    withIDS?:           string[];
}

/**
 * Selecting a set of controls by matching their IDs with a wildcard pattern.
 */
export interface MatchControlsByPattern {
    /**
     * A glob expression matching the IDs of one or more controls to be selected.
     */
    pattern?: string;
    remarks?: string;
}

/**
 * When a control is included, whether its child (dependent) controls are also included.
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
 * The relationship type for the mapping entry, which describes the relationship between the
 * effective requirements of the specified source and target sets in the context of the
 * matching-rationale method globaly defined in the provenance unless overwritten locally in
 * the map. The relationship type and the matching-rationale must be used together. However,
 * more than one matching-rationale method may apply to a source and target pair.
 *
 * Selecting a control by its ID given as a literal.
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
 * The semantic type of the resource.
 *
 * Indicates the type of address.
 */
export enum IncludeContainedControlsWithControl {
    No = "no",
    Yes = "yes",
}

/**
 * A reference to a resource that is either the source or the target of a mapping.
 */
export interface MappedResourceReference {
    /**
     * A resolvable URL reference to the base catalog or profile that this profile is tailoring.
     */
    href:   string;
    links?: Link[];
    /**
     * An optional namespace qualifying the resource's type.
     */
    ns?:      string;
    props?:   Property[];
    remarks?: string;
    /**
     * The semantic type of the resource.
     */
    type: string;
}

/**
 * The current status of this mapping document.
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
 * A reference to an identified subject that is of the specified type .
 *
 * A glob expression matching the IDs of one or more controls to be selected.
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
 * The method used to determine the coverage value.
 *
 * Indicates the type of phone number.
 */
export enum Status {
    Complete = "complete",
    Deprecated = "deprecated",
    Draft = "draft",
    NotComplete = "not-complete",
    Superseded = "superseded",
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
    type?: PartyType;
    /**
     * A unique identifier for the party.
     */
    uuid?:          string;
    locationUuids?: string[];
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
 * A reference to an identified subject that is of the specified type .
 *
 * A glob expression matching the IDs of one or more controls to be selected.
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
 * The method used to determine the coverage value.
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

/**
 * Describes requirements, incompatibilities and gaps that are identified between a target
 * and source in a mapping item.
 */
export interface MappingProvenance {
    confidenceScore?:   ConfidenceScore;
    coverage?:          Coverage;
    links?:             Link[];
    mappingDescription: string;
    /**
     * The method used for relating controls within the mapping. The supported methods are
     * aligned with the NIST Interagency Report (IR) 8477, Section 4.3 Set Theory Relationship
     * Mapping.
     */
    matchingRationale: Matching;
    /**
     * The method used to complete the overall mapping.
     */
    method:              Method;
    props?:              Property[];
    remarks?:            string;
    responsibleParties?: ResponsibleParty[];
    /**
     * The current status of this mapping document.
     */
    status: Status;
}

// Converts JSON strings to/from your types
// and asserts the results of JSON.parse at runtime
export class Convert {
    public static toControlsOscalMapping(json: string): ControlsOscalMapping {
        return cast(JSON.parse(json), r("ControlsOscalMapping"));
    }

    public static controlsOscalMappingToJson(value: ControlsOscalMapping): string {
        return JSON.stringify(uncast(value, r("ControlsOscalMapping")), null, 2);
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
    "ControlsOscalMapping": o([
        { json: "$schema", js: "schema", typ: u(undefined, "") },
        { json: "mapping-collection", js: "mappingCollection", typ: r("MappingCollection") },
    ], false),
    "MappingCollection": o([
        { json: "back-matter", js: "backMatter", typ: u(undefined, r("BackMatter")) },
        { json: "mappings", js: "mappings", typ: u(a(r("ControlMapping")), r("ControlMapping")) },
        { json: "metadata", js: "metadata", typ: r("DocumentMetadata") },
        { json: "provenance", js: "provenance", typ: r("MappingProvenance") },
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
    "ControlMapping": o([
        { json: "confidence-score", js: "confidenceScore", typ: u(undefined, r("ConfidenceScore")) },
        { json: "coverage", js: "coverage", typ: u(undefined, r("Coverage")) },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "mapping-description", js: "mappingDescription", typ: u(undefined, "") },
        { json: "maps", js: "maps", typ: a(r("MappingEntry")) },
        { json: "matching-rationale", js: "matchingRationale", typ: u(undefined, r("Matching")) },
        { json: "method", js: "method", typ: u(undefined, r("Method")) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "source-gap-summary", js: "sourceGapSummary", typ: u(undefined, r("GapSummary")) },
        { json: "source-resource", js: "sourceResource", typ: r("MappedResourceReference") },
        { json: "status", js: "status", typ: u(undefined, r("Status")) },
        { json: "target-gap-summary", js: "targetGapSummary", typ: u(undefined, r("GapSummary")) },
        { json: "target-resource", js: "targetResource", typ: r("MappedResourceReference") },
        { json: "uuid", js: "uuid", typ: "" },
    ], false),
    "ConfidenceScore": o([
        { json: "category", js: "category", typ: u(undefined, "") },
        { json: "percentage", js: "percentage", typ: u(undefined, 3.14) },
    ], false),
    "Coverage": o([
        { json: "generation-method", js: "generationMethod", typ: u(undefined, "") },
        { json: "target-coverage", js: "targetCoverage", typ: 3.14 },
    ], false),
    "MappingEntry": o([
        { json: "confidence-score", js: "confidenceScore", typ: u(undefined, r("ConfidenceScore")) },
        { json: "coverage", js: "coverage", typ: u(undefined, r("Coverage")) },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "matching-rationale", js: "matchingRationale", typ: u(undefined, r("Matching")) },
        { json: "ns", js: "ns", typ: u(undefined, "") },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "qualifiers", js: "qualifiers", typ: u(undefined, a(r("RelationshipQualifier"))) },
        { json: "relationship", js: "relationship", typ: "" },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "sources", js: "sources", typ: a(r("MappingEntryItemSourceOrTarget")) },
        { json: "targets", js: "targets", typ: a(r("MappingEntryItemSourceOrTarget")) },
        { json: "uuid", js: "uuid", typ: "" },
    ], false),
    "RelationshipQualifier": o([
        { json: "category", js: "category", typ: r("Category") },
        { json: "description", js: "description", typ: "" },
        { json: "predicate", js: "predicate", typ: r("Predicate") },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "subject", js: "subject", typ: r("Subject") },
    ], false),
    "MappingEntryItemSourceOrTarget": o([
        { json: "id-ref", js: "idRef", typ: "" },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "type", js: "type", typ: r("SubjectType") },
    ], false),
    "GapSummary": o([
        { json: "unmapped-controls", js: "unmappedControls", typ: a(r("SelectControl")) },
        { json: "uuid", js: "uuid", typ: "" },
    ], false),
    "SelectControl": o([
        { json: "matching", js: "matching", typ: u(undefined, a(r("MatchControlsByPattern"))) },
        { json: "with-child-controls", js: "withChildControls", typ: u(undefined, r("IncludeContainedControlsWithControl")) },
        { json: "with-ids", js: "withIDS", typ: u(undefined, a("")) },
    ], false),
    "MatchControlsByPattern": o([
        { json: "pattern", js: "pattern", typ: u(undefined, "") },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
    ], false),
    "MappedResourceReference": o([
        { json: "href", js: "href", typ: "" },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "ns", js: "ns", typ: u(undefined, "") },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "type", js: "type", typ: "" },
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
        { json: "member-of-organizations", js: "memberOfOrganizations", typ: u(undefined, a("")) },
        { json: "name", js: "name", typ: u(undefined, "") },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "short-name", js: "shortName", typ: u(undefined, "") },
        { json: "telephone-numbers", js: "telephoneNumbers", typ: u(undefined, a(r("TelephoneNumber"))) },
        { json: "type", js: "type", typ: u(undefined, r("PartyType")) },
        { json: "uuid", js: "uuid", typ: u(undefined, "") },
        { json: "location-uuids", js: "locationUuids", typ: u(undefined, a("")) },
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
    "MappingProvenance": o([
        { json: "confidence-score", js: "confidenceScore", typ: u(undefined, r("ConfidenceScore")) },
        { json: "coverage", js: "coverage", typ: u(undefined, r("Coverage")) },
        { json: "links", js: "links", typ: u(undefined, a(r("Link"))) },
        { json: "mapping-description", js: "mappingDescription", typ: "" },
        { json: "matching-rationale", js: "matchingRationale", typ: r("Matching") },
        { json: "method", js: "method", typ: r("Method") },
        { json: "props", js: "props", typ: u(undefined, a(r("Property"))) },
        { json: "remarks", js: "remarks", typ: u(undefined, "") },
        { json: "responsible-parties", js: "responsibleParties", typ: u(undefined, a(r("ResponsibleParty"))) },
        { json: "status", js: "status", typ: r("Status") },
    ], false),
    "Matching": [
        "functional",
        "semantic",
        "syntactic",
    ],
    "Category": [
        "addressable",
        "blocked",
        "restricted",
    ],
    "Predicate": [
        "has-incompatibility",
        "has-requirement",
    ],
    "Subject": [
        "both",
        "source",
        "target",
    ],
    "SubjectType": [
        "control",
        "statement",
    ],
    "Method": [
        "automation",
        "human",
        "hybrid",
    ],
    "IncludeContainedControlsWithControl": [
        "no",
        "yes",
    ],
    "Status": [
        "complete",
        "deprecated",
        "draft",
        "not-complete",
        "superseded",
    ],
    "PartyType": [
        "organization",
        "person",
    ],
};
