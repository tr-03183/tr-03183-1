import Vinyl from 'vinyl';
import * as YAML from 'js-yaml';
import { Catalog as CatalogInternal } from "@/model/index.js"
import Xlsx from "xlsx-js-style";
import { PwDEUtil } from "@/utils/pwde.util.js";
import { load as loadYAML } from 'js-yaml';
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



            let catalogFile: Vinyl = new Vinyl({
                path: options.oscalDir + catalog.id + ".json",
                contents: Buffer.from(catalog.toOSCALCatalog(), ENCODING)
            });
            result.push(catalogFile);


            let riskProfileFile: Vinyl = new Vinyl({
                path: options.oscalDir + catalog.id + "_risk_profile.json",
                contents: Buffer.from(catalog.toOSCALProfile(), ENCODING)
            });
            result.push(riskProfileFile);



            if (catalog.mapping !== undefined) {
                let mappingFile: Vinyl = new Vinyl({
                    path: options.oscalDir + catalog.id + "_Mapping.json",
                    contents: Buffer.from(catalog.toMappingJson(), ENCODING)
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



        }
    });

    return result;
}



export function processPwDE(controls: Vinyl[], pwde: Vinyl[], options: { oscalDir: string, controlsDir: string, profilesDir: string }): Vinyl[] {
    let result: Vinyl[] = []
    let catalogs: CatalogInternal[] = [];

    controls.forEach((file: Vinyl) => {

        let content = file.contents?.toString(ENCODING);
        if (content == undefined) {
            throw new Error("Can't read file: " + file.path);
        }

        let catalogV1: any = YAML.load(content);

        if (catalogV1.catalog !== undefined) {
            let catalog: CatalogInternal = CatalogInternal.fromV1(catalogV1.catalog, file.dirname);
            catalogs.push(catalog);
            let warnings: Array<string> = validateOSCAL(catalog);
            warnings.forEach(warning => console.warn("OSCAL Validation Warning: " + warning));

            let catalogFile: Vinyl = new Vinyl({
                path: options.oscalDir + catalog.id + ".json",
                contents: Buffer.from(catalog.toOSCALCatalog(), ENCODING)
            });
            result.push(catalogFile);


            if (catalog.mapping !== undefined) {
                let mappingFile: Vinyl = new Vinyl({
                    path: options.oscalDir + catalog.id + "_Mapping.json",
                    contents: Buffer.from(catalog.toMappingJson(), ENCODING)
                });

                result.push(mappingFile);

            }


            catalog.groups?.forEach((group) => {

                let asciidocFile: Vinyl = new Vinyl({
                    path: options.controlsDir + "./asciidoc/" + catalog.id + "/Controls_" + group.id.replace(/\s+/, "") + ".adoc",
                    contents: Buffer.from(group.toAsciiDoc(), ENCODING)
                });
                result.push(asciidocFile);
            });


            catalog.groups.forEach((group) => {

                let jsonFile: Vinyl = new Vinyl({
                    path: options.controlsDir + "./xlsx/" + catalog.id + "/Controls_" + group.id.replace(/\s+/, "") + ".xlsx",
                    contents: Xlsx.write(group.toExcel(), { type: "buffer" })
                });
                result.push(jsonFile);
            });



        }
    });

    if (pwde.length > 0) {
        catalogs.forEach(
            catalog => {
                pwde.forEach(profileFile => {
                    if (profileFile.contents != null) {

                        const profile = PwDEUtil.parsePwDEFile(profileFile.contents as Buffer);
                        let currentProfile = catalog.applyPwde(profileFile.contents.toString(ENCODING));

                        result.push(profileFile);

                        let oscalFile: Vinyl = new Vinyl({
                            path: options.profilesDir + `/${currentProfile.id}/` + "./oscal/FilteredCatalog_" + currentProfile.id.replace(/\s+/, "") + ".json",
                            contents: Buffer.from(currentProfile.toOSCALCatalog(), ENCODING)
                        });
                        result.push(oscalFile);

                        let sspAttachments = PwDEUtil.convertToOSCALSSP(profile, currentProfile.uuid);
                        let oscalSSP: Vinyl = new Vinyl({
                            path: options.profilesDir + `/${currentProfile.id}/` + "./oscal/SSP_" + currentProfile.id.replace(/\s+/, "") + ".json",
                            contents: Buffer.from(PwDEUtil.oscalSspToJSON(sspAttachments.ssp), ENCODING)
                        });
                        result.push(oscalSSP);

                        let componentsAttachments = PwDEUtil.convertToOSCALComponent(profile, currentProfile.uuid);
                        let oscalComponent: Vinyl = new Vinyl({
                            path: options.profilesDir + `/${currentProfile.id}/` + "./oscal/Component_" + currentProfile.id.replace(/\s+/, "") + ".json",
                            contents: Buffer.from(PwDEUtil.oscalComponentToJSON(componentsAttachments.component), ENCODING)
                        });
                        result.push(oscalComponent);

                        componentsAttachments.attachments.forEach(e => {
                            let vinylAttachment: Vinyl = attachmentToVinyl(options, currentProfile, e);
                            result.push(vinylAttachment);
                        });

                        let apAttachments = PwDEUtil.convertToOscalAP(profile, sspAttachments.ssp.systemSecurityPlan.uuid);
                        let oscalAP: Vinyl = new Vinyl({
                            path: options.profilesDir + `/${currentProfile.id}/` + "./oscal/AP_" + currentProfile.id.replace(/\s+/, "") + ".json",
                            contents: Buffer.from(PwDEUtil.oscalAPToJSON(apAttachments.ap), ENCODING)
                        });
                        result.push(oscalAP);

                        apAttachments.attachments.forEach(e => {
                            let vinylAttachment: Vinyl = attachmentToVinyl(options, currentProfile, e);
                            result.push(vinylAttachment);
                        });


                        let arAttachments = PwDEUtil.convertToOscalAR(profile, apAttachments.ap.assessmentPlan.uuid);
                        let oscalAR: Vinyl = new Vinyl({
                            path: options.profilesDir + `/${currentProfile.id}/` + "./oscal/AR_" + currentProfile.id.replace(/\s+/, "") + ".json",
                            contents: Buffer.from(PwDEUtil.oscalARToJSON(arAttachments.ar), ENCODING)
                        });
                        result.push(oscalAR);

                        arAttachments.attachments.forEach(e => {
                            let vinylAttachment: Vinyl = attachmentToVinyl(options, currentProfile, e);
                            result.push(vinylAttachment);
                        });

                        let oscalProfile = catalog.toProfileJson();
                        let oscalProfileFile: Vinyl = new Vinyl({
                            path: options.profilesDir + `/${currentProfile.id}/` + "./oscal/Profile_" + currentProfile.id.replace(/\s+/, "") + ".json",
                            contents: Buffer.from(oscalProfile, ENCODING)
                        });

                        result.push(oscalProfileFile);

                        let reportFile: Vinyl = new Vinyl({
                            path: options.profilesDir + `/${currentProfile.id}/` + "./report/Profile_" + currentProfile.id.replace(/\s+/, "") + ".txt",
                            contents: Buffer.from(Array.from(currentProfile.getStatistics()).flatMap(e => `${e[0]}: ${e[1]}`).reduce((p, n) => `${p}\n${n}`), ENCODING)
                        });
                        result.push(reportFile);

                        currentProfile.groups?.forEach((group) => {

                            let asciidocFile: Vinyl = new Vinyl({
                                path: options.profilesDir + `/${currentProfile.id}/` + "./asciidoc/" + currentProfile.id + "/Controls_" + group.id.replace(/\s+/, "") + ".adoc",
                                contents: Buffer.from(group.toAsciiDoc(), ENCODING)
                            });
                            result.push(asciidocFile);
                        });


                        currentProfile.groups.forEach((group) => {

                            let jsonFile: Vinyl = new Vinyl({
                                path: options.profilesDir + `/${currentProfile.id}/` + "./xlsx/" + currentProfile.id + "/Controls_" + group.id.replace(/\s+/, "") + ".xlsx",
                                contents: Xlsx.write(group.toExcel(), { type: "buffer" })
                            });
                            result.push(jsonFile);
                        });

                    }

                });
            }
        );
    }

    return result;
}

function attachmentToVinyl(options: { oscalDir: string; controlsDir: string; profilesDir: string; }, currentProfile: CatalogInternal, e: Attachment): Vinyl {
    return new Vinyl({
        path: options.profilesDir + `/${currentProfile.id}/` + "./oscal/" + e.filename,
        contents: Buffer.from(e.data)
    });
}
