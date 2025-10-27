import { Control } from "./control";

enum XLSX_COL {
    ID = "ID",
    TITLE = "Title"
}

export class ControlGroup {



    static fromExcel(sheet: any): ControlGroup {
        let group: ControlGroup = new ControlGroup();

        group.id = sheet[0][XLSX_COL.ID];
        group.title = sheet[0][XLSX_COL.TITLE.valueOf()];
        group.controls = [];

        return group;
    }

    static fromOSCAL(oscalGroup: any): ControlGroup {


        let group: ControlGroup = new ControlGroup();
        group.id = oscalGroup.id;
        group.title = oscalGroup.title;
        group.controls = oscalGroup.controls.map((oscalControl: any) => { return Control.fromOSCAL(oscalControl) });
        return group;
    }
    id!: string;
    title!: string;
    controls!: Control[];

    toOSCAL(): any {
        let group: any = {}
        group.id = this.id;
        group.title = this.title;
        group.controls = this.controls.map(control => control.toOSCAL())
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

        let controls: Control[] = this.controls.filter((control: Control) => filterControl === undefined || control.id == filterControl);

        if (controls.length > 0) {
            if (!flat) {
                content.push(`==${"=".repeat(level)} ${this.id} - ${this.title}`);
                level++;
                content.push("");
            }
            controls.forEach((control: Control) => control.toAsciiDoc(level, content));
        }
        content.push("");

        if (buffer == undefined) {
            return content.join('\n');
        }
    }

}