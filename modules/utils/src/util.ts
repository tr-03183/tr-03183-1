import * as path from "node:path";
import Vinyl from 'vinyl';
import * as YAML from 'js-yaml';
import { Catalog as CatalogInternal } from "@/model/index.js"

import { Registry } from "@/model/registry.model.js"
import Xlsx from "xlsx-js-style";
import { Attachment } from './model/attachment.model';



const ENCODING = "utf-8"

export const OSCAL_ROOT = "./";

export function validateOSCAL(catalog: CatalogInternal): Array<string> {

    let results: Array<string> = [];

    let controlSet = new Set<string>();
    let groupSet = new Set<string>();

    catalog.groups?.forEach(group => {
        if (groupSet.has(group.id)) {
            results.push(`Duplicate group ID found: ${group.id}`);
        } else {
            groupSet.add(group.id)
        }
        group.controls?.forEach(control => {
            if (controlSet.has(control.id)) {
                results.push(`Duplicate control ID found: ${control.id}`);
            } else {
                controlSet.add(control.id)
            }


        })
    });


    return results;
}

export const REGISTRY_FILE = "registry.json";

function readCatalogIds(files: Vinyl[]): Map<string, string> {
    const catalogIds = new Map<string, string>();
    files.forEach((file: Vinyl) => {
        const yml: any = YAML.load(file.contents?.toString(ENCODING) ?? "");
        if (yml?.catalog !== undefined) {
            catalogIds.set(yml.catalog.uuid, yml.catalog.id);
        }
    });
    return catalogIds;
}

function mappingPath(catalog: CatalogInternal, catalogIds: Map<string, string>): string {
    const mappingName = catalog.id.toUpperCase().replace(/-\d+$/, "") + "-to-"
        + catalog.mappingTargets().map(uuid => (catalogIds.get(uuid) ?? uuid).toUpperCase()).join("-");
    return "Mappings/" + mappingName + "/" + catalog.id + "-mapping_collection.json";
}

function profileFiles(catalog: CatalogInternal, profile: { id: string, filter?: unknown }, oscalRoot: string): { catalog: string, profile: string, resolved: string } {
    // the profile without filter (the whole catalog) is named after the catalog only
    const name = profile.filter === undefined ? catalog.id : `${catalog.id}_${profile.id}`;
    return {
        catalog: `${oscalRoot}${name}/catalog/${catalog.id}-catalog.json`,
        profile: `${oscalRoot}${name}/profiles/${name}-profile.json`,
        resolved: `${oscalRoot}${name}/${name}-resolved_catalog.json`
    };
}


export function buildRegistry(files: Vinyl[], options: any): Vinyl[] {

    return [new Vinyl({
        path: REGISTRY_FILE,
        contents: Buffer.from(JSON.stringify(createRegistry(files, options), null, 2), ENCODING)
    })];
}

function createRegistry(files: Vinyl[], options: any): Registry {

    const catalogIds = readCatalogIds(files);
    const registry: Registry = {};

    files.forEach((file: Vinyl) => {
        const catalogV1: any = YAML.load(file.contents?.toString(ENCODING) ?? "");
        if (catalogV1?.catalog === undefined) {
            return;
        }
        const catalog = CatalogInternal.fromV1(catalogV1.catalog, file.base);
        const prefix = options.registryPrefix ?? "";
        const dir = OSCAL_ROOT;

        if (catalog.hasProfiles()) {
            catalog.profiles?.forEach(profile => {
                if (profile.uuid === undefined) {
                    throw new Error(`Catalog '${catalog.id}' has a profile without uuid`);
                }
            });
        }

        if (!catalog.hasProfiles()) {
            registry[path.posix.join(prefix, dir, catalog.id + "-catalog.json")] = catalog.uuid;
        } else {
            catalog.profiles?.forEach(profile => {
                const names = profileFiles(catalog, profile, OSCAL_ROOT);
                registry[path.posix.join(prefix, names.catalog)] = catalog.uuid;
                registry[path.posix.join(prefix, names.profile)] = profile.uuid;
                registry[path.posix.join(prefix, names.resolved)] = profile.uuid;
            });
        }

        if (catalog.mapping !== undefined) {
            registry[path.posix.join(prefix, OSCAL_ROOT, mappingPath(catalog, catalogIds))] = catalog.mapping.uuid;
        }
    });

    return registry;
}

export function buildControls(files: Vinyl[], options: any): Vinyl[] {

    let result: Vinyl[] = [];

    const catalogIds = readCatalogIds(files);

    // the registry (see buildRegistry) holds the paths the OSCAL documents link to each other with
    const registry: Registry = options.registry ?? createRegistry(files, { registryPrefix: options.oscalDir });

    files.forEach((file: Vinyl) => {

        let content = file.contents?.toString(ENCODING);
        if (content == undefined) {
            throw new Error("Can't read file: " + file.path);
        }

        let catalogV1: any = YAML.load(content);

        if (catalogV1.catalog !== undefined) {


            let catalog = CatalogInternal.fromV1(catalogV1.catalog, file.base);

            let warnings: Array<string> = validateOSCAL(catalog);
            warnings.forEach(warning => console.warn("OSCAL Validation Warning: " + warning));

            const catalogDir = options.oscalDir;

            if (catalog.hasProfiles()) {

                catalog.profiles?.forEach(profile => {
                    const names = profileFiles(catalog, profile, options.oscalDir + OSCAL_ROOT);
                    const selection = profile.filter !== undefined;
                    const filtered = selection ? catalog.filterByProfile(profile) : catalog;

                    result.push(new Vinyl({
                        path: names.catalog,
                        contents: Buffer.from(catalog.toOSCALCatalog(names.catalog, registry, false), ENCODING)
                    }));

                    const baseHref = path.posix.relative(path.posix.dirname(names.profile), names.catalog);
                    result.push(new Vinyl({
                        path: names.profile,
                        contents: Buffer.from(filtered.toOSCALProfile(names.profile, registry, baseHref, selection ? filtered.allControls().map(control => control.id) : undefined), ENCODING)
                    }));

                    result.push(new Vinyl({
                        path: names.resolved,
                        contents: Buffer.from(filtered.toOSCALCatalog(names.resolved, registry, true), ENCODING)
                    }));
                });
            } else {

                const catalogPath = catalogDir + `/${catalog.id}/` + "-catalog.json";
                let catalogFile: Vinyl = new Vinyl({
                    path: catalogPath,
                    contents: Buffer.from(catalog.toOSCALCatalog(catalogPath, registry, false), ENCODING)
                });
                result.push(catalogFile);
            }


            if (catalog.mapping !== undefined) {
                const mappingFilePath = options.oscalDir + OSCAL_ROOT + mappingPath(catalog, catalogIds);
                let mappingFile: Vinyl = new Vinyl({
                    path: mappingFilePath,
                    contents: Buffer.from(catalog.toOSCALMapping(mappingFilePath, registry), ENCODING)
                });

                result.push(mappingFile);

            }


            catalog.groups?.forEach(group => {

                let asciidocFile: Vinyl = new Vinyl({
                    path: options.controlsDir + "./asciidoc/" + catalog.id + "/Controls_" + group.id.replace(/\s+/, "") + ".adoc",
                    contents: Buffer.from(group.toAsciiDoc(), ENCODING)
                });
                result.push(asciidocFile);
            });


            catalog.groups?.forEach((group) => {

                let jsonFile: Vinyl = new Vinyl({
                    path: options.controlsDir + "./xlsx/" + catalog.id + "/Controls_" + group.id.replace(/\s+/, "") + ".xlsx",
                    contents: Xlsx.write(group.toExcel(), { type: "buffer" })
                });
                result.push(jsonFile);
            });

            let allControlsFile: Vinyl = new Vinyl({
                path: options.controlsDir + "./xlsx/" + catalog.id + "/Controls_" + catalog.id + ".xlsx",
                contents: Xlsx.write(catalog.toExcel(), { type: "buffer" })
            });
            result.push(allControlsFile);



        }
    });

    return result;
}

