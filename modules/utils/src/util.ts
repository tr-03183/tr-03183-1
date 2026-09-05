import Vinyl from 'vinyl';
import * as YAML from 'js-yaml';
import { Catalog as CatalogInternal } from "@/model/index.js"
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



export function buildControls(files: Vinyl[], options: any): Vinyl[] {

    let result: Vinyl[] = [];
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


            if (catalog.hasOscalProfile()) {

                let catalogFile: Vinyl = new Vinyl({
                    path: options.oscalDir + "./sources/catalog/" + catalog.id + "-catalog.json",
                    contents: Buffer.from(catalog.toOSCALCatalog(false), ENCODING)
                });
                result.push(catalogFile);


                let riskProfileFile: Vinyl = new Vinyl({
                    path: options.oscalDir + "./sources/profiles/" + catalog.id + "-profile.json",
                    contents: Buffer.from(catalog.toOSCALProfile(), ENCODING)
                });
                result.push(riskProfileFile);

                let resolvedCatalogFile: Vinyl = new Vinyl({
                    path: options.oscalDir + catalog.id + "-resolved_catalog.json",
                    contents: Buffer.from(catalog.toOSCALCatalog(true), ENCODING)
                });
                result.push(resolvedCatalogFile);
            } else {
                let catalogFile: Vinyl = new Vinyl({
                    path: options.oscalDir + catalog.id + "-catalog.json",
                    contents: Buffer.from(catalog.toOSCALCatalog(false), ENCODING)
                });
                result.push(catalogFile);
            }


            if (catalog.mapping !== undefined) {
                let mappingFile: Vinyl = new Vinyl({
                    path: options.oscalDir + "./mappings/" + catalog.id + "-mapping_collection.json",
                    contents: Buffer.from(catalog.toOSCALMapping(), ENCODING)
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
