import * as path from "node:path";
import Vinyl from 'vinyl';
import * as YAML from 'js-yaml';
import { Catalog as CatalogInternal } from "@/model/index.js"
import { OSCAL_ROOT, oscalCatalogDir } from "@/model/catalog.model.js"
import { Registry } from "@/model/registry.model.js"
import Xlsx from "xlsx-js-style";
import { Attachment } from './model/attachment.model';



const ENCODING = "utf-8"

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



/** Name of the registry file, written to the root of the dist/resources folder. */
export const REGISTRY_FILE = "registry.json";

/** catalog uuid -> id of all catalogs, to name the mapping folders after the mapped catalogs */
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

/** Path of the mapping collection of the catalog, relative to the OSCAL root folder. */
function mappingPath(catalog: CatalogInternal, catalogIds: Map<string, string>): string {
    const mappingName = catalog.id.toUpperCase().replace(/-\d+$/, "") + "-to-"
        + catalog.mappingTargets().map(uuid => (catalogIds.get(uuid) ?? uuid).toUpperCase()).join("-");
    return "Mappings/" + mappingName + "/" + catalog.id + "-mapping_collection.json";
}

/**
 * Builds the registry: a mapping of every OSCAL file that will be generated to the uuid of the
 * document. The paths are relative to the registry file, i.e. prefixed with options.registryPrefix
 * (the location of the OSCAL folder within the dist/resources folder). It has to run before
 * buildControls, so the documents can look up each other.
 */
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
        const dir = oscalCatalogDir(catalog.id);

        if (catalog.hasOscalProfile()) {
            if (catalog.profile?.uuid === undefined) {
                throw new Error(`Catalog '${catalog.id}' has risk data but no profile uuid`);
            }
            registry[path.posix.join(prefix, dir, "catalog/" + catalog.id + "-catalog.json")] = catalog.uuid;
            registry[path.posix.join(prefix, dir, "profiles/" + catalog.id + "-profile.json")] = catalog.profile.uuid;
            registry[path.posix.join(prefix, dir, catalog.id + "-resolved_catalog.json")] = catalog.profile.resolveUUID ?? catalog.uuid;
        } else {
            registry[path.posix.join(prefix, dir, catalog.id + "-catalog.json")] = catalog.uuid;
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


            const catalogDir = options.oscalDir + oscalCatalogDir(catalog.id);

            if (catalog.hasOscalProfile()) {

                const catalogPath = catalogDir + "catalog/" + catalog.id + "-catalog.json";
                let catalogFile: Vinyl = new Vinyl({
                    path: catalogPath,
                    contents: Buffer.from(catalog.toOSCALCatalog(catalogPath, registry, false), ENCODING)
                });
                result.push(catalogFile);


                const profilePath = catalogDir + "profiles/" + catalog.id + "-profile.json";
                let riskProfileFile: Vinyl = new Vinyl({
                    path: profilePath,
                    contents: Buffer.from(catalog.toOSCALProfile(profilePath, registry), ENCODING)
                });
                result.push(riskProfileFile);

                const resolvedCatalogPath = catalogDir + catalog.id + "-resolved_catalog.json";
                let resolvedCatalogFile: Vinyl = new Vinyl({
                    path: resolvedCatalogPath,
                    contents: Buffer.from(catalog.toOSCALCatalog(resolvedCatalogPath, registry, true), ENCODING)
                });
                result.push(resolvedCatalogFile);
            } else {

                const catalogPath = catalogDir + catalog.id + "-catalog.json";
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

function attachmentToVinyl(options: { oscalDir: string; controlsDir: string; profilesDir: string; }, currentProfile: CatalogInternal, e: Attachment): Vinyl {
    return new Vinyl({
        path: options.profilesDir + `/${currentProfile.id}/` + "./oscal/" + e.filename,
        contents: Buffer.from(e.data)
    });
}
