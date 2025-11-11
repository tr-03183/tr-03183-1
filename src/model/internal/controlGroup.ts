import { Control, XLSX_ORDER } from "./control";
import { type WorkSheet, type WorkBook, read, write, utils } from 'xlsx-js-style';
// TODO: FIXME Move generated code to separate build
// @ts-ignore
import { ControlGroup as ControlGroupV1 } from "model/v1/controls"


enum XLSX_COL {
    ID = "ID",
    TITLE = "Title"
}

const XLSX_SHEET_METADATA = "Metadata";
const XLSX_SHEET_CONTROLS = "Controls";

export class ControlGroup {
    static fromModelV1(controlGroup: ControlGroupV1): ControlGroup {
        let result = new ControlGroup();
        result.id = controlGroup.id;
        result.title = controlGroup.title;
        // TODO: FIXME Move generated code to separate build
        // @ts-ignore
        result.controls = controlGroup.controls.map(e => Control.fromModelV1(e));

        return result;
    }


    static fromObject(obj: any): ControlGroup {
        let group: ControlGroup = new ControlGroup();

        group.id = obj.id;
        group.title = obj.title;
        group.controls = obj.controls?.map((e: any) => Control.fromObject(e))

        return group;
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
        group.controls = oscalGroup.controls.map((oscalControl: any) => { return Control.fromOSCAL(oscalControl) }, { Headers: XLSX_ORDER });
        return group;
    }


    id!: string;
    title!: string;
    controls: Control[] | undefined;



    toExcel(): WorkBook {

        let xlsx: WorkBook = utils.book_new();


        let metadata: any = {};

        metadata[XLSX_COL.ID] = this.id;
        metadata[XLSX_COL.TITLE] = this.title;



        let metadataSheet = utils.json_to_sheet([metadata], { header: [XLSX_COL.ID, XLSX_COL.TITLE] });
        this.formatSheet(metadataSheet);
        utils.book_append_sheet(xlsx, metadataSheet, XLSX_SHEET_METADATA);

        if (this.controls !== undefined) {
            let controlsSheet = utils.json_to_sheet(this.controls.map(e => e.toExcel()), { header: XLSX_ORDER });
            this.formatSheet(controlsSheet);
            utils.book_append_sheet(xlsx, controlsSheet, XLSX_SHEET_CONTROLS);

        }



        return xlsx;

    }



    formatSheet(worksheet: WorkSheet) {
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



    toOSCAL(): any {
        let group: any = {}
        group.id = this.id;
        group.title = this.title;
        group.controls = this.controls?.map(control => control.toOSCAL())
        return group;

    }


    toAsciiDoc(): string;
    toAsciiDoc(flat: boolean, filterControl: any, level: number, buffer: string[]): void;
    toAsciiDoc(flat: boolean = false, filterControl?: any, level: number = 0, buffer?: string[]): string | void {
        let content: string[];

        if (buffer !== undefined) {
            content = buffer;
        } else {
            content = [];
        }

        let controls: Control[] | undefined = this.controls?.filter((control: Control) => filterControl == undefined || control.id == filterControl);

        if (controls !== undefined && controls.length > 0) {
            if (!flat) {
                content.push(`==${"=".repeat(level)} ${this.id} - ${this.title}`);
                level++;
                content.push("");
            }
            controls?.forEach((control: Control) => control.toAsciiDoc(level, content));
        }
        content.push("");

        if (buffer == undefined) {
            return content.join('\n');
        }
    }


    toModelV1(): ControlGroupV1 {

        let result: ControlGroupV1 = {
            id: this.id,
            title: this.title

        };
        if (this.controls !== undefined) {
            result.controls = this.controls?.map(e => e.toModelV1())
        }
        return result;

    }
}