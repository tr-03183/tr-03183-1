import { ControlGroup } from "./controlGroup";

export class Catalog {






    creator!: string;
    title!: string;
    uuid!: string;
    version!: string;
    groups: ControlGroup[] = [];
    backmatter: any;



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

    toOSCAL(): any {
        let oscal: any = {}
        oscal["$schema"] = "../schema/oscal_catalog_schema.json";
        oscal.catalog = {};
        oscal.catalog.uuid = this.uuid;
        oscal.catalog.metadata = {};
        oscal.catalog.metadata.title = this.title;
        oscal.catalog.metadata["last-modified"] = new Date().toISOString();
        oscal.catalog.metadata.version = this.version;
        oscal.catalog.metadata["oscal-version"] = "1.0.4";
        oscal.catalog.metadata.roles = [{ "id": "author", "title": this.creator }];
        oscal.catalog.groups = this.groups.map((group: ControlGroup) => group.toOSCAL())
        oscal.catalog["back-matter"] = this.backmatter;

        return oscal;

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


