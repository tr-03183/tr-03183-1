import { ControlGroup, formatXlsxSheet } from "./controlgroup.model.js";
import { Convert as ConvertOscalCatalog, OscalCatalog } from "@generated/model/oscal-catalog/model_1.2.1.js";
import { OscalMapping, ControlMapping, Convert as ConvertMapping, SubjectType } from "@generated/model/oscal-mapping/model_1.2.1.js";
import { Convert as ConvertComponents_V110, Component as Component_V110 } from "@generated/model/tr03183-components/model_1.1.0.js";
import { Tr03183Controls, Catalog as Tr03183Catalog } from "@generated/model/tr03183-controls/model_1.1.0.js";
import { Convert as ConvertOscalProfile, OscalProfile } from "@generated/model/oscal-profile/model_1.2.1.js";
import { load as loadYAML } from 'js-yaml';
import { type WorkBook } from 'xlsx-js-style';
import xlsx from 'xlsx-js-style';

import * as fs from "node:fs";
import * as path from "node:path";
import { } from 'js-yaml';
import { randomUUID } from "node:crypto";
import { Control, XLSX_ORDER as CONTROLS_XLSX_ORDER } from "./control.model.js";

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


export class Catalog {

    applyPwde(contents: string): Catalog {

        let component = ConvertComponents_V110.toTr03183Components(JSON.stringify(loadYAML(contents)));

        return this.clone(component.pwde);
    }


    creator!: string;
    title!: string;
    uuid!: string;
    id!: string;
    package?: string;
    version!: string;
    groups: ControlGroup[] = [];
    backmatter: any;
    mapping: any;

    /**
     * Transforms the catalog's reverse-DNS style Java package name (this.id, e.g.
     * "de.bund.bsi.tr-03183-1") into an http(s) URL (e.g. "https://bsi.bund.de/tr-03183-1").
     *
     * The domain-like prefix (all segments but the last) is reversed to form the
     * host name, and the last segment becomes the path.
     */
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

    clone(component?: Component_V110): Catalog {
        let result = new Catalog();
        result.creator = this.creator;
        if (component == undefined) {
            result.id = this.id;
            result.title = this.title;
        } else {
            result.id = `${this.id}_Profile_${component.id}`;
            result.title = `${this.title} (Profile: ${component.title})`;
        }
        result.uuid = this.uuid;
        result.version = this.version;
        if (component !== undefined) {
            result.groups = this.groups.flatMap(e => e.clone(component));
        } else {
            result.groups = this.groups.slice();
        }
        result.backmatter = structuredClone(this.backmatter)
        result.mapping = structuredClone(this.mapping)


        return result;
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
        return ConvertOscalProfile.oscalProfileToJson(this.toProfile());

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
                    title: `${this.title} Profile`,
                    lastModified: new Date(),
                    oscalVersion: "1.2.1",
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

    toOSCALMapping(): string {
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
                        sourceResource: { href: "#" + this.id, type: "catalog" },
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

        let result: OscalMapping = {
            schema: "../schema/oscal_mapping_schema.json",
            mappingCollection: {
                uuid: this.mapping.uuid,
                metadata: this.mapping.metadata,
                provenance: {
                    mappingDescription: this.mapping.provenance.mappingDescription,
                    matchingRationale: this.mapping.provenance.matchingRationale,
                    method: this.mapping.provenance.method,
                    status: this.mapping.provenance.status
                },
                mappings: Array.from(oscalMappings.values())
            }
        };

        result.mappingCollection.metadata.lastModified = new Date();
        result.mappingCollection.metadata.oscalVersion = "1.0.4";
        result.mappingCollection.metadata.version = this.version;


        return ConvertMapping.oscalMappingToJson(result);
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
        result.backmatter = catalog.backmatter;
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
        result.mapping = catalog.mapping;


        return result;

    }


    static fromOSCAL(oscal: any): Catalog {

        let catalog: Catalog = new Catalog();

        catalog.uuid = oscal.catalog.uuid;
        catalog.title = oscal.catalog.metadata.title;
        catalog.version = oscal.catalog.metadata.version;
        catalog.backmatter = oscal.catalog["back-matter"];
        catalog.creator = oscal.catalog.metadata.roles.find((role: any) => role.id == "author").title;

        catalog.groups = oscal.catalog.groups.map((oscalGroup: any) => { return ControlGroup.fromOSCAL(oscalGroup) })

        return catalog;


    }

    toOSCALCatalog(resolve: boolean = false): any {
        let oscal: OscalCatalog = {
            schema: "../schema/oscal_catalog_schema.json",
            catalog: {
                uuid: randomUUID(),
                metadata: {
                    title: this.title,
                    lastModified: new Date(),
                    version: this.version,
                    oscalVersion: "1.0.4",
                    roles: [{ "id": "author", "title": this.creator }],
                    documentIDS: [
                        { "identifier": this.uuid, "scheme": "rfc4122" },
                        { "identifier": this.idAsUrl(), "scheme": "rfc1738" }

                    ]
                },
                backMatter: this.backmatter

            },

        }

        oscal.catalog.groups = this.groups.flatMap(group => group.toOSCALCatalog(resolve));

        return ConvertOscalCatalog.oscalCatalogToJson(oscal);

    }




    toOSCALProfile(): any {
        let oscal: OscalProfile = {
            schema: "../schema/oscal_profile_schema.json",
            profile: {
                uuid: randomUUID(),
                imports: [
                    {
                        href: `#${this.uuid}`,
                        includeAll: {}
                    }
                ],
                metadata: {
                    title: this.title,
                    lastModified: new Date(),
                    version: this.version,
                    oscalVersion: "1.0.4",
                    roles: [{ "id": "author", "title": this.creator }],
                },
                backMatter: this.backmatter

            },

        }

        oscal.profile.modify = {
            alters: this.groups.flatMap(group => group.toOSCALProfile())
        }

        return ConvertOscalProfile.oscalProfileToJson(oscal);

    }


    toAsciiDoc(flat: boolean = false, stub: boolean = false, filterGroup?: any, filterControl?: any, level: number = 0, buffer?: string[]): string | void {
        let content: string[];

        if (buffer !== undefined) {
            content = buffer;
        } else {
            content = [];
        }

        this.groups.forEach((group: ControlGroup) => {
            if (filterGroup == undefined || group.id == filterGroup) {
                group.toAsciiDoc(flat, stub, filterControl, level, content);

            }
        });
        content.push("");

        if (buffer == undefined) {
            return content.join('\n');
        }
    }

}




