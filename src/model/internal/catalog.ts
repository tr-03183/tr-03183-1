import { ControlGroup } from "./controlGroup";
import { Catalog as CatalogV1, Convert as Convert110 } from "model/v1.1.0/model"

import { ControlMapping, ControlsOscalMapping, Convert as ConvertMapping, MappingCollection as OSCALMapping, SubjectType } from "model/voscal-mapping/model"
import * as fs from "node:fs"
import * as path from "node:path"
import Yaml from 'js-yaml';
import { ControlsOscalCatalog, ControlGroup as ControlGroupOSCAL, Convert, DocumentMetadata } from 'model/voscal-catalog/model';
import { randomUUID } from "node:crypto";


export class Catalog {
    creator!: string;
    title!: string;
    uuid!: string;
    id!: string;
    version!: string;
    groups: ControlGroup[] = [];
    backmatter: any;
    mapping: any;






    toMappingJson(): string {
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

        let result: ControlsOscalMapping = {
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


        return ConvertMapping.controlsOscalMappingToJson(result);
    }


    static fromV1(catalog: CatalogV1, baseDir: string = ""): Catalog {
        let result: Catalog = new Catalog();
        result.uuid = catalog.uuid;
        result.id = catalog.id;
        result.version = catalog.version;
        result.title = catalog.title;
        result.backmatter = catalog.backmatter;
        result.creator = catalog.creator;

        if (catalog.groups !== undefined && catalog.groups.length > 0) {
            result.groups = catalog.groups.map(e => ControlGroup.fromModelV1(e))
        } else if (catalog.groupsRef !== undefined) {
            result.groups = catalog.groupsRef.map(e => {
                let ref = path.resolve(baseDir, e);
                let yaml: any = Yaml.load(fs.readFileSync(ref, { encoding: "utf-8" }));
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

    toOSCALJson(): any {
        let oscal: ControlsOscalCatalog = {
            schema: "../schema/oscal_catalog_schema.json",
            catalog: {
                uuid: this.uuid,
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

        oscal.catalog.groups = this.groups.flatMap(group => group.toOSCAL());

        return Convert.controlsOscalCatalogToJson(oscal);

    }



    toAsciiDoc(flat: boolean = false, filterGroup?: any, filterControl?: any, level: number = 0, buffer?: string[]): string | void {
        let content: string[];

        if (buffer !== undefined) {
            content = buffer;
        } else {
            content = [];
        }

        this.groups.forEach((group: ControlGroup) => {
            if (filterGroup == undefined || group.id == filterGroup) {
                group.toAsciiDoc(flat, filterControl, level, content);

            }
        });
        content.push("");

        if (buffer == undefined) {
            return content.join('\n');
        }
    }

}


