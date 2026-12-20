import { ControlGroup, formatXlsxSheet } from "./controlgroup.model.js";
import { Registry, linkResource, removeUnusedBackMatter } from "./registry.model.js";
import { Convert as ConvertOscalCatalog, OscalCatalog, BackMatter } from "@generated/model/oscal-catalog/model_1.2.1.js";
import { OscalMapping, ControlMapping, Convert as ConvertMapping, SubjectType, Matching, Method, Status } from "@generated/model/oscal-mapping/model_1.2.1.js";
import { Tr03183Controls, Catalog as Tr03183Catalog, MappingCollection as Tr03183MappingCollection, RiskProfile as Tr03183Profile } from "@generated/model/tr03183-controls/model_1.1.0.js";
import { Convert as ConvertOscalProfile, OscalProfile, Profile } from "@generated/model/oscal-profile/model_1.2.1.js";
import { load as loadYAML } from 'js-yaml';
import { type WorkBook } from 'xlsx-js-style';
import xlsx from 'xlsx-js-style';

import * as fs from "node:fs";
import * as path from "node:path";
import { } from 'js-yaml';
import { randomUUID } from "node:crypto";
import { Control, XLSX_ORDER as CONTROLS_XLSX_ORDER, Mapping } from "./control.model.js";

const { utils } = xlsx;

const XLSX_SHEET_METADATA = "Metadata";
const XLSX_SHEET_CONTROLS = "Controls";

enum CATALOG_XLSX_COL {
    ID = "ID",
    TITLE = "Title",
    VERSION = "Version",
    CREATOR = "Creator"
}

const CATALOG_XLSX_ORDER = [CATALOG_XLSX_COL.ID, CATALOG_XLSX_COL.TITLE, CATALOG_XLSX_COL.VERSION, CATALOG_XLSX_COL.CREATOR];

const CONTROLS_XLSX_COL_GROUP = "Group";


const OSCAL_VERSION = "1.2.1";


const NS_UUID = "https://www.ietf.org/rfc/rfc9562";
export class Catalog {

    creator!: string;
    title!: string;
    uuid!: string;
    id!: string;
    package?: string;
    version!: string;
    groups: ControlGroup[] = [];
    backmatter: BackMatter = { resources: [] };
    mapping?: Tr03183MappingCollection;
    profiles?: Tr03183Profile[];

    private activeProfile?: Tr03183Profile;

    get profile(): Tr03183Profile | undefined {
        return this.activeProfile ?? this.profiles?.find(profile => profile.filter === undefined);
    }

    filteredProfiles(): Tr03183Profile[] {
        return (this.profiles ?? []).filter(profile => profile.filter !== undefined);
    }

    filterByProfile(profile: Tr03183Profile): Catalog {
        const result: Catalog = Object.assign(Object.create(Object.getPrototypeOf(this)), this);
        result.activeProfile = profile;
        result.groups = this.groups
            .map(group => group.filterByProfile(profile.filter?.profile ?? ""))
            .filter((group): group is ControlGroup => group !== undefined);
        return result;
    }


    allControls(): Control[] {
        return this.groups.flatMap(group => group.allControls());
    }

    hasProfiles(): boolean {
        return (this.profiles?.length ?? 0) > 0 && this.hasOscalProfile();
    }


    idAsUrl(protocol: string = "https"): string {

        let id = this.package ? this.package + "." + this.id.trim() : this.id.trim();
        let segments = this.id.split(".").filter(segment => segment.length > 0);

        if (segments.length === 0) {
            throw new Error(`Invalid package name: "${this.id}"`);
        }

        if (segments.length === 1) {
            return `${protocol}://${segments[0]}`;
        }

        let path = segments.pop();
        let host = segments.reverse().join(".");

        return `${protocol}://${host}/${path}`;
    }



    hasOscalProfile(): boolean {

        let controls: Control[] = [];

        this.groups?.flatMap(e => e.controls).forEach(e => { if (e != undefined) { controls.push(e) } });
        this.groups?.flatMap(e => e.subgroups).flatMap(e => e?.controls).forEach(e => {
            if (e !== undefined) { controls.push(e) }
        });

        return controls.some(control => control.hasOscalProfile());
    }

    toProfileJson(): string {
        return removeUnusedBackMatter(ConvertOscalProfile.oscalProfileToJson(this.toProfile()));

    }

    toProfile(): OscalProfile {

        let controls: Control[] = [];

        this.groups?.flatMap(e => e.controls).forEach(e => { if (e != undefined) { controls.push(e) } });
        this.groups?.flatMap(e => e.subgroups).flatMap(e => e?.controls).forEach(e => {
            if (e !== undefined) { controls.push(e) }
        });





        let result: OscalProfile = {
            profile: {
                uuid: randomUUID(),

                metadata: {
                    title: `${this.profile?.metadata.title}`,
                    documentIDS: [
                        { "identifier": this.profile?.uuid || "undefined", "scheme": NS_UUID }
                    ],
                    roles: this.profile?.metadata.roles || [{ "id": "author", "title": this.creator }],
                    lastModified: new Date(),
                    oscalVersion: OSCAL_VERSION,
                    version: `${this.version}`
                },
                imports: [
                    {
                        href: `#${this.uuid}`,
                        includeControls: [
                            { withIDS: controls.flatMap(e => e.id) }
                        ]
                    }
                ]
            }

        };
        return result;
    }
    getStatistics(): Map<String, Number | undefined> {
        let results = new Map<String, Number | undefined>();
        this.groups.forEach(g => {
            if (g.subgroups == undefined) {
                results.set(g.id, g.controls?.length)
            } else {
                g.subgroups.forEach(sg => results.set(g.id + "_" + sg.id, sg.controls?.length));
            }


        });

        return results;
    }

    /** UUIDs of all catalogs the controls of this catalog are mapped to. */
    mappingTargets(): string[] {
        const targets = new Set<string>();
        this.groups.flatMap(e => [...(e.controls ?? []), ...(e.subgroups ?? []).flatMap(s => s.controls ?? [])])
            .forEach(control => control.mappings?.forEach(mapping => targets.add(mapping.targetCatalog)));
        return Array.from(targets);
    }

    toOSCALMapping(mappingPath: string, registry: Registry): string {
        if (this.mapping == undefined) {
            throw new Error("Mapping undefined");
        }


        let controls = this.groups.flatMap(e => e.controls);
        this.groups.flatMap(e => e.subgroups)?.flatMap(e => e?.controls).filter(e => e !== undefined).forEach(e => controls.push(e));


        let oscalMappings: Map<String, ControlMapping> = new Map();




        controls.forEach(control => {
            control?.mappings?.forEach(mapping => {
                const targetCatalog = mapping.targetCatalog;
                let oscalMapping = oscalMappings.get(targetCatalog);
                if (oscalMapping == undefined) {

                    oscalMapping = {
                        uuid: randomUUID(),
                        sourceResource: { href: "#" + this.uuid, type: "catalog" },
                        targetResource: { href: "#" + targetCatalog, type: "catalog" },
                        maps: []
                    }

                    oscalMappings.set(targetCatalog, oscalMapping)
                }

                oscalMapping.maps.push(
                    {
                        uuid: randomUUID(),
                        relationship: mapping.relationship,
                        sources: [{ idRef: control.id, type: SubjectType.Control }],
                        targets: [{ idRef: mapping.targetControl, type: SubjectType.Control }]
                    }
                )

            }
            )

        });

        const existing: any[] = this.backmatter?.resources ?? [];
        const resource = (uuid: string, fallback: any) => linkResource(registry, mappingPath, existing.find(e => e.uuid === uuid) ?? fallback);
        const resources: any[] = [
            resource(this.uuid, { uuid: this.uuid, title: this.title }),
            ...Array.from(oscalMappings.keys()).map(targetCatalog => resource(targetCatalog as string, { uuid: targetCatalog }))
        ];

        let result: OscalMapping = {
            schema: "http://csrc.nist.gov/ns/oscal/1.2.1/oscal-mapping-schema.json",
            mappingCollection: {
                uuid: randomUUID(),
                metadata: {
                    lastModified: new Date(),
                    oscalVersion: OSCAL_VERSION,
                    version: this.version,
                    title: this.mapping.metadata.title,
                    documentIDS: [
                        { "identifier": this.mapping.uuid, "scheme": NS_UUID }
                    ]
                },
                provenance: {
                    mappingDescription: this.mapping.provenance.mappingDescription,
                    matchingRationale: this.mapping.provenance.matchingRationale as unknown as Matching,
                    method: this.mapping.provenance.method as unknown as Method,
                    status: this.mapping.provenance.status as unknown as Status
                },
                mappings: Array.from(oscalMappings.values()),
                backMatter: { resources }
            }
        };

        return removeUnusedBackMatter(ConvertMapping.oscalMappingToJson(result));
    }


    toExcel(): WorkBook {

        let xlsx: WorkBook = utils.book_new();

        let metadata: any = {};
        metadata[CATALOG_XLSX_COL.ID] = this.id;
        metadata[CATALOG_XLSX_COL.TITLE] = this.title;
        metadata[CATALOG_XLSX_COL.VERSION] = this.version;
        metadata[CATALOG_XLSX_COL.CREATOR] = this.creator;

        let metadataSheet = utils.json_to_sheet([metadata], { header: CATALOG_XLSX_ORDER });
        formatXlsxSheet(metadataSheet);
        utils.book_append_sheet(xlsx, metadataSheet, XLSX_SHEET_METADATA);

        let rows: any[] = [];
        this.groups.forEach(group => {
            if (group.subgroups !== undefined) {
                group.subgroups.forEach(subgroup => {
                    subgroup.controls?.forEach(control => {
                        let row: any = { [CONTROLS_XLSX_COL_GROUP]: `${group.id} / ${subgroup.id}` };
                        Object.assign(row, control.toExcel());
                        rows.push(row);
                    });
                });
            } else {
                group.controls?.forEach(control => {
                    let row: any = { [CONTROLS_XLSX_COL_GROUP]: group.id };
                    Object.assign(row, control.toExcel());
                    rows.push(row);
                });
            }
        });

        let controlsSheet = utils.json_to_sheet(rows, { header: [CONTROLS_XLSX_COL_GROUP, ...CONTROLS_XLSX_ORDER] });
        formatXlsxSheet(controlsSheet);
        utils.book_append_sheet(xlsx, controlsSheet, XLSX_SHEET_CONTROLS);

        return xlsx;
    }


    static fromV1(catalog: Tr03183Catalog, baseDir: string = ""): Catalog {
        let result: Catalog = new Catalog();
        result.uuid = catalog.uuid;
        result.id = catalog.id;
        if (catalog.package !== undefined) {
            result.package = catalog.package;
        }
        result.version = catalog.version;
        result.title = catalog.title;
        if (catalog.backmatter !== undefined) {
            result.backmatter = catalog.backmatter as BackMatter;
        }
        result.creator = catalog.creator;

        if (catalog.groups !== undefined && catalog.groups.length > 0) {
            result.groups = catalog.groups.map(e => ControlGroup.fromModelV1(e))
        } else if (catalog.groupsRef !== undefined) {
            result.groups = catalog.groupsRef.map((e: string) => {
                let ref = path.resolve(baseDir, e);
                let yaml: any = loadYAML(fs.readFileSync(ref, { encoding: "utf-8" }));
                return ControlGroup.fromModelV1(yaml.controlGroup);
            });
        }
        if (catalog.mapping !== undefined) {
            result.mapping = catalog.mapping;
        }
        if (catalog.profiles !== undefined) {
            result.profiles = catalog.profiles;
        }


        return result;

    }


    static fromOSCAL(oscal: any): Catalog {

        let catalog: Catalog = new Catalog();

        catalog.uuid = oscal.catalog.uuid;
        catalog.title = oscal.catalog.metadata.title;
        catalog.version = oscal.catalog.metadata.version;
        // convert the hyphenated OSCAL keys (e.g. "media-type") of the back-matter to the model's property names
        const backMatter = ConvertOscalCatalog.toOscalCatalog(JSON.stringify(oscal)).catalog.backMatter;
        if (backMatter !== undefined) {
            catalog.backmatter = backMatter;
        }
        catalog.creator = oscal.catalog.metadata.roles.find((role: any) => role.id == "author").title;

        catalog.groups = oscal.catalog.groups.map((oscalGroup: any) => { return ControlGroup.fromOSCAL(oscalGroup) })

        return catalog;


    }

    toOSCALCatalog(catalogPath: string, registry: Registry, resolve: boolean = false): any {
        let uuid = this.uuid;
        if (resolve) {
            uuid = this.profile?.uuid ?? this.uuid;
        }

        let oscal: OscalCatalog = {
            schema: "http://csrc.nist.gov/ns/oscal/1.2.1/oscal-catalog-schema.json",
            catalog: {
                uuid: randomUUID(),
                metadata: {
                    title: (resolve ? "Resolved Catalog: " + this.profile?.metadata.title : undefined) ?? this.title,
                    lastModified: new Date(),
                    version: this.version,
                    oscalVersion: OSCAL_VERSION,
                    roles: [{ "id": "author", "title": this.creator }],
                    documentIDS: [
                        { "identifier": uuid, "scheme": NS_UUID }
                    ]
                },
                backMatter: { resources: (this.backmatter?.resources ?? []).map(resource => linkResource(registry, catalogPath, resource)) }

            },

        }


        oscal.catalog.groups = this.groups.flatMap(group => group.toOSCAL(resolve));

        return removeUnusedBackMatter(ConvertOscalCatalog.oscalCatalogToJson(oscal));

    }




    /**
     * @param baseCatalogHref link to the base catalog, if the profile is not to look it up in the registry
     * (profiles that select a subset of the controls, they come with their own copy of the base catalog)
     */
    toOSCALProfile(profilePath: string, registry: Registry, baseCatalogHref?: string, includeIds?: string[]): any {

        let oscal: OscalProfile = {
            schema: "http://csrc.nist.gov/ns/oscal/1.2.1/oscal-profile-schema.json",
            profile: {
                uuid: randomUUID(),
                imports: [
                    {
                        href: `#${this.uuid}`,
                        ...(includeIds !== undefined ? { includeControls: [{ withIDS: includeIds }] } : { includeAll: {} })
                    }
                ],
                metadata: {
                    title: this.profile?.metadata.title ?? this.title,
                    lastModified: new Date(),
                    version: this.version,
                    oscalVersion: "1.2.1",
                    roles: this.profile?.metadata.roles ?? [{ "id": "author", "title": this.creator }],
                    documentIDS: [{ "identifier": this.profile?.uuid ?? "undefined", "scheme": "https://www.ietf.org/rfc/rfc9562" }]
                },
                backMatter: {
                    resources: [
                        baseCatalogHref !== undefined ? {
                            uuid: this.uuid,
                            title: this.title,
                            description: "Baseline catalog for this profile",
                            rlinks: [{ href: baseCatalogHref, mediaType: "application/json" }]
                        } : linkResource(registry, profilePath, {
                            uuid: this.uuid,
                            title: this.title,
                            description: "Baseline catalog for this profile"
                        })
                    ]
                }

            },

        }

        oscal.profile.modify = {
            alters: this.groups.flatMap(group => group.toOSCALProfile())
        }

        return removeUnusedBackMatter(ConvertOscalProfile.oscalProfileToJson(oscal));

    }


    toAsciiDoc(flat: boolean = false, stub: boolean = false, filterGroup?: any, filterControl?: any, filterProfile?: any, level: number = 0, buffer?: string[]): string | void {
        let content: string[];

        if (buffer !== undefined) {
            content = buffer;
        } else {
            content = [];
        }

        this.groups.forEach((group: ControlGroup) => {
            if (filterGroup == undefined || group.id == filterGroup) {
                group.toAsciiDoc(flat, stub, filterControl, filterProfile, level, content);

            }
        });
        content.push("");

        if (buffer == undefined) {
            return content.join('\n');
        }
    }

}




