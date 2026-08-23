import { Control, XLSX_ORDER as CONTROLS_XLSX_ORDER } from "./control.model.js";
import { type WorkSheet, type WorkBook, read, write } from 'xlsx-js-style';
import xlsx from 'xlsx-js-style';
import { ControlGroup as ControlGroupV1 } from "@generated/model/tr03183-controls/model_1.1.0.js"
import { ControlGroup as ControlGroupOSCAL } from "@generated/model/oscal-catalog/model_1.2.1.js"
import { Alteration as AlterationOSCAL } from "@generated/model/oscal-profile/model_1.2.1.js"
import { Component as Component_V110 } from "@generated/model/tr03183-components/model_1.1.0.js";

const { utils } = xlsx;

enum XLSX_COL {
    ID = "ID",
    TITLE = "Title",
    DESCRIPTION = "Description",
    GENERAL = "General",
    REMARKS = "Remarks"
}

let GROUPS_XLSX_ORDER = [XLSX_COL.ID, XLSX_COL.TITLE, XLSX_COL.DESCRIPTION, XLSX_COL.GENERAL, XLSX_COL.REMARKS]

const XLSX_SHEET_METADATA = "Metadata";
const XLSX_SHEET_CONTROLS = "Controls";
const XLSX_SHEET_SUBGROUPS = "Subgroups";

export function formatXlsxSheet(worksheet: WorkSheet) {
    const range = utils.decode_range(worksheet["!ref"] ?? "")
    const rowCount = range.e.r
    const columnCount = range.e.c

    worksheet["!autofilter"] = { ref: utils.encode_range({ c: 0, r: 0 }, { c: columnCount, r: 0 }) };
    worksheet["!cols"] = [];
    for (let i = 0; i <= columnCount; i++) {
        worksheet["!cols"].push({ wch: 30 })
    }

    // Add formatting by looping through data in sheet
    for (let row = 0; row <= rowCount; row++) {
        for (let col = 0; col <= columnCount; col++) {
            const cellRef = utils.encode_cell({ r: row, c: col })

            if (worksheet[cellRef] != undefined) {
                // Add this format to every cell
                worksheet[cellRef].s = {
                    alignment: {
                        horizontal: "left",
                        wrapText: true,
                    },
                }

                // Format headers bold
                if (row === 0) {

                    worksheet[cellRef].s = {
                        //spreads in previous cell settings
                        ...worksheet[cellRef].s,
                        font: { bold: true, color: { rgb: "FFFFFF" } },
                        fill: { fgColor: { rgb: "5B9BD5" } }
                    }
                }
            }
        }

    }
}

export class ControlGroup {

    clone(component?: Component_V110): ControlGroup {

        let result = new ControlGroup();

        result.id = this.id;
        result.title = this.title;
        result.general = this.general;
        result.description = this.description;
        result.remarks = this.remarks;

        if (this.subgroups !== undefined) {
            result.subgroups = this.subgroups?.flatMap(e => e.clone(component));
        } else if (component == undefined) {
            result.controls = this.controls?.flatMap(e => e.clone());
        } else {

            let risk = component.risk;
            let riskMap = new Map<String, Number>();
            risk.assets?.forEach((e: string) => riskMap.set("" + e.split("(")[0], Number("" + e.split("(")[1]?.charAt(0))))
            let filteredControls = this.controls?.filter(controls => {
                let match = true;
                if (riskMap.size > 0 && controls.assets !== undefined && controls.assets?.length > 0) {
                    controls.assets?.forEach(asset => {
                        let objControl = "" + asset.split("(")[0];
                        let impControl: Number = Number("" + asset.split("(")[1]?.charAt(0));
                        if (riskMap.has(objControl)) {
                            let impProfile = riskMap.get(objControl);
                            if (impProfile !== undefined && impProfile < impControl) {
                                match = false;
                            }
                        }
                    }

                    )
                }

                let controlAR = controls.environment?.accessRestrictions?.flatMap((e: string) => e.toString());
                if (controlAR !== undefined && controlAR.length > 1) {
                    let profileAR = risk.environment?.accessRestrictions?.flatMap((e: string) => e.toString());
                    if (profileAR !== undefined) {
                        if (profileAR?.filter((e: string) => controlAR.indexOf(e) > -1).length == 0) {
                            match = false;
                        }

                    }
                }

                let controlIR = controls.environment?.interfaceRestrictions?.flatMap((e: string) => e.toString());
                if (controlIR !== undefined && controlIR.length > 1) {
                    let profileIR = risk.environment?.interfaceRestrictions?.flatMap((e: string) => e.toString());
                    if (profileIR !== undefined) {
                        if (profileIR?.filter((e: string) => controlIR.indexOf(e) > -1).length == 0) {
                            match = false;
                        }
                    }
                }

                let controlUC = controls.environment?.userCapabilities?.flatMap((e: string) => e.toString());
                if (controlUC !== undefined && controlUC.length > 1) {
                    let profileUC = risk.environment?.userCapabilities?.flatMap((e: string) => e.toString());
                    if (profileUC !== undefined) {
                        if (profileUC?.filter((e: string) => { return controlUC.indexOf(e) > -1 }).length == 0) {
                            match = false;
                        }

                    }
                }

                return match;
            });

            result.controls = filteredControls;
        }


        return result;
    }


    static fromModelV1(controlGroup: ControlGroupV1): ControlGroup {
        let result = new ControlGroup();
        result.id = controlGroup.id;

        if (controlGroup.title !== undefined) {
            result.title = controlGroup.title;
        }

        if (controlGroup.description !== undefined) {
            result.description = controlGroup.description;
        }


        if (controlGroup.general !== undefined) {
            result.general = controlGroup.general;
        }
        if (controlGroup.remarks !== undefined) {
            result.remarks = controlGroup.remarks;
        }

        if (controlGroup.controls !== undefined) {
            result.controls = controlGroup.controls.map((e: any) => Control.fromModelV1(e));
        }

        if (controlGroup.subgroups !== undefined) {
            result.subgroups = controlGroup.subgroups?.map((e: any) => ControlGroup.fromModelV1(e));
        }

        return result;
    }

    static fromExcel(xlsx: WorkBook): ControlGroup {

        let group: ControlGroup = new ControlGroup();
        let controls: Control[] = [];

        let metadataFlag: boolean = false;
        let controlsFlag: boolean = false;


        xlsx.SheetNames.forEach((sheetName: string) => {
            let sheet: WorkSheet | undefined = xlsx.Sheets[sheetName];
            if (sheet == undefined) {
                throw new Error("XLSX: Error reading sheet: " + sheetName);
            }
            let json: any = utils.sheet_to_json(sheet);

            if (sheetName == XLSX_SHEET_METADATA) {

                group.id = json[0][XLSX_COL.ID];
                group.title = json[0][XLSX_COL.TITLE];
                group.controls = [];
                metadataFlag = true;
            } else if (sheetName == XLSX_SHEET_CONTROLS) {
                json.forEach((controlsJson: any) => { controls.push(Control.fromExcel(controlsJson)) })
                controlsFlag = true
            } else {
                console.warn("Unknown sheet found: " + sheetName);
            }
        });


        if (!metadataFlag) {
            throw new Error("No 'Metadata' sheet found");
        }

        if (!controlsFlag) {
            throw new Error("No 'Controls' sheet found");
        }

        group.controls = controls;
        return group;
    }

    static fromOSCAL(oscalGroup: any): ControlGroup {


        let group: ControlGroup = new ControlGroup();
        group.id = oscalGroup.id;
        group.title = oscalGroup.title;

        group.description = oscalGroup.parts?.filter((part: any) => part.class == "description")
            .map((part: any) => part.prose.trim());

        group.general = oscalGroup.parts?.filter((part: any) => part.class == "general")
            .map((part: any) => part.prose.trim());

        group.remarks = oscalGroup.parts?.filter((part: any) => part.class == "remarks")
            .map((part: any) => part.prose.trim());




        if (oscalGroup.controls !== undefined) {
            group.controls = oscalGroup.controls?.map((oscalControl: any) => { return Control.fromOSCAL(oscalControl) });
        } else {
            group.subgroups = oscalGroup.groups?.map((oscalGroup: any) => { return ControlGroup.fromOSCAL(oscalGroup) });

        }

        return group;
    }


    id!: string;
    title!: string;
    controls?: Control[] | undefined;
    subgroups?: ControlGroup[];
    description?: string | undefined;
    general?: string | undefined;
    remarks?: string | undefined;

    toExcel(): WorkBook {

        let xlsx: WorkBook = utils.book_new();


        let metadata: any = {};

        metadata[XLSX_COL.ID] = this.id;
        metadata[XLSX_COL.TITLE] = this.title;
        metadata[XLSX_COL.DESCRIPTION] = this.description;
        metadata[XLSX_COL.GENERAL] = this.general;
        metadata[XLSX_COL.REMARKS] = this.remarks;

        let metadataSheet = utils.json_to_sheet([metadata], { header: GROUPS_XLSX_ORDER });
        this.formatSheet(metadataSheet);
        utils.book_append_sheet(xlsx, metadataSheet, XLSX_SHEET_METADATA);

        if (this.subgroups !== undefined) {
            let controlsSheet = utils.json_to_sheet(this.subgroups.map(e => {
                let subgroup: any = {};
                subgroup[XLSX_COL.ID] = e.id;
                subgroup[XLSX_COL.TITLE] = e.title;
                subgroup[XLSX_COL.DESCRIPTION] = e.description;
                subgroup[XLSX_COL.GENERAL] = e.general;
                subgroup[XLSX_COL.REMARKS] = e.remarks;
                return subgroup;

            }), { header: GROUPS_XLSX_ORDER });
            this.formatSheet(controlsSheet);
            utils.book_append_sheet(xlsx, controlsSheet, XLSX_SHEET_SUBGROUPS);

        }

        if (this.controls !== undefined) {
            let controlsSheet = utils.json_to_sheet(this.controls.map(e => e.toExcel()), { header: CONTROLS_XLSX_ORDER });
            this.formatSheet(controlsSheet);
            utils.book_append_sheet(xlsx, controlsSheet, XLSX_SHEET_CONTROLS);

        }



        return xlsx;

    }



    formatSheet(worksheet: WorkSheet) {
        formatXlsxSheet(worksheet);
    }


    toOSCALCatalog(resolve: boolean = false): ControlGroupOSCAL {
        let group: ControlGroupOSCAL = {
            id: this.id,
            title: this.title
        }

        if (this.title !== undefined) {
            group.title = this.title;
        }

        let parts: any[] = [];
        if (typeof this.description !== 'undefined') {
            let part: any = {};
            part.name = "overview";
            part.class = "description"
            part.title = "Description";
            part.prose = this.description.trim();
            parts.push(part);
        }

        if (typeof this.general !== 'undefined') {
            let part: any = {};
            part.name = "overview";
            part.class = "general"
            part.title = "General";
            part.prose = this.general.trim();
            parts.push(part);
        }

        if (typeof this.remarks !== 'undefined') {
            let part: any = {};
            part.name = "overview";
            part.class = "remarks"
            part.title = "Remarks";
            part.prose = this.remarks.trim();
            parts.push(part);
        }

        if (parts.length > 0) {
            group.parts = parts;
        }

        if (this.controls !== undefined) {
            group.controls = this.controls.map(control => control.toOSCAL(resolve));
        } else if (this.subgroups !== undefined) {
            group.groups = this.subgroups.map(subgroup => subgroup.toOSCALCatalog(resolve))
        }
        return group;

    }


    toOSCALProfile(): AlterationOSCAL[] {

        if (this.controls !== undefined) {
            return this.controls.map(control => control.toOSCALProfile())
        } else if (this.subgroups !== undefined) {
            return this.subgroups.flatMap(subgroup => subgroup.toOSCALProfile())
        }

        return [];

    }


    toAsciiDoc(): string;
    toAsciiDoc(flat: boolean, stub: boolean, filterControl: any, level: number, buffer: string[]): void;
    toAsciiDoc(flat: boolean = false, stub: boolean = false, filterControl?: any, level: number = 0, buffer?: string[]): string | void {
        let content: string[];

        if (buffer !== undefined) {
            content = buffer;
        } else {
            content = [];
        }

        let controls: Control[] | undefined = this.controls?.filter((control: Control) => filterControl == undefined || control.id == filterControl);

        if ((controls !== undefined && controls.length > 0) || (this.subgroups !== undefined && this.subgroups.length > 0)) {
            if (!flat) {
                content.push(`==${"=".repeat(level)} ${this.id} - ${this.title}`);
                content.push("");
                level++;

                if (this.description !== undefined && this.description.length > 0) {
                    this.pushMultiline(this.description, content);
                    content.push("");
                }

                if (this.general != undefined && this.general.length > 0) {

                    content.push(`==${"=".repeat(level)}  General`);
                    content.push("");
                    this.pushMultiline(this.general, content);
                    content.push("");
                }
            }

            if (this.subgroups !== undefined && this.subgroups.length > 0) {
                this.subgroups.forEach((subgroup: ControlGroup) => {
                    subgroup.toAsciiDoc(flat, stub, filterControl, level, content);
                });
            } else {
                controls?.forEach((control: Control) => control.toAsciiDoc(level, stub, content));
            }
        }
        content.push("");

        if (buffer == undefined) {
            return content.join('\n');
        }
    }


    toModelV1(): ControlGroupV1 {

        let result: ControlGroupV1 = {
            id: this.id,

        };
        if (this.title !== undefined) {
            result.title = this.title;
        }

        if (this.remarks !== undefined) {
            result.remarks = this.remarks;
        }
        if (this.general !== undefined) {
            result.general = this.general;
        }

        if (this.controls !== undefined) {
            result.controls = this.controls?.map(e => e.toModelV1())
        }
        return result;

    }

    private pushMultiline(prose: string, content: string[]) {
        prose.toString().split('\n').forEach((e: any) => {
            content.push(e);
            content.push("");
        });

    }
}