class Environment {
    accessRestrictions!: string[];
    interfaceRestrictions!: string[];
    userCapabilities!: string[];
}

const REFERENCE_BACKMATTER_CRA = "#732b808a-c26b-401e-9dee-c654102cceb9";
const separator = new RegExp('[,\\n]', 'g')

export const enum XLSX_COL {
    ID = "ID",
    TITLE = "Title",
    TYPE = "Type",
    GENERAL = "General",
    SCENARIO = "Risk Scenario",
    ASSETS = "Assets",
    INPUT = "Input",
    CONTROL = "Control",
    OUTPUT = "Output",
    CRA = "CRA",
    DOCUMENTATION = "Documentation",
    ENHANCEMENTS = "Enhancements",
    REMARKS = "Remarks",
    ASSESSMENTGUIDANCE = "Assessment Guidance",
    IMPLEMENTATIONGUIDANCE = "Implementation Guidance",
    ENVIRONMENT_ACCESS = "Environment - Access Restrictions",
    ENVIRONMENT_INTERFACE = "Environment - Interface Restrictions",
    ENVIRONMENT_USER = "Environment - User Capabilities"


}

export const XLSX_ORDER: XLSX_COL[] = [
    XLSX_COL.ID,
    XLSX_COL.TITLE,
    XLSX_COL.TYPE,
    XLSX_COL.GENERAL,
    XLSX_COL.SCENARIO,
    XLSX_COL.ASSETS,
    XLSX_COL.ENVIRONMENT_ACCESS,
    XLSX_COL.ENVIRONMENT_INTERFACE,
    XLSX_COL.ENVIRONMENT_USER,
    XLSX_COL.INPUT,
    XLSX_COL.CONTROL,
    XLSX_COL.OUTPUT,
    XLSX_COL.IMPLEMENTATIONGUIDANCE,
    XLSX_COL.ASSESSMENTGUIDANCE,
    XLSX_COL.DOCUMENTATION,
    XLSX_COL.CRA,
    XLSX_COL.ENHANCEMENTS,
    XLSX_COL.REMARKS
];



export const enum ControlType {
    CONTROL = "Control",
    MECHANISM = "Mechanism",
    ACTIVITY = "Activity"
}

export class Control {


    id!: string;
    title!: string;
    type: ControlType = ControlType.CONTROL;
    general!: string;
    scenario!: string;
    assets!: string[];
    environment: Environment = new Environment();
    input!: string;
    control!: string;
    output!: string;
    assessmentGuidance!: string;
    implementationGuidance!: string;
    cra!: string[];
    documentation!: string;
    enhancements!: string[];
    remarks!: string;


    static fromObject(obj: any): Control {
        let control: Control = new Control();

        Object.assign(control, obj)
        return control;
    }


    static fromExcel(xlsx: any): Control {

        let control: Control = new Control();
        control.environment = new Environment();

        for (const entry of Object.entries<any>(xlsx)) {
            const key: string = entry[0];
            const value: string = entry[1].toString();
            if (value !== undefined && value.trim().length > 0) {

                switch (key) {
                    case XLSX_COL.ID:
                        control.id = value;
                        break;
                    case XLSX_COL.TITLE:
                        control.title = value;
                        break;
                    case XLSX_COL.TYPE:
                        control.type = value == undefined || value == "" ? ControlType.CONTROL : value as ControlType;
                        break;
                    case XLSX_COL.GENERAL:
                        control.general = value;
                        break;
                    case XLSX_COL.INPUT:
                        control.input = value;
                        break;
                    case XLSX_COL.CONTROL:
                        control.control = value;
                        break;
                    case XLSX_COL.OUTPUT:
                        control.output = value;
                        break;
                    case XLSX_COL.ASSESSMENTGUIDANCE:
                        control.assessmentGuidance = value;
                        break;
                    case XLSX_COL.IMPLEMENTATIONGUIDANCE:
                        control.implementationGuidance = value;
                        break;
                    case XLSX_COL.CRA:
                        control.cra = Control.parseList(value);
                        break;
                    case XLSX_COL.DOCUMENTATION:
                        control.documentation = value;
                        break;
                    case XLSX_COL.ENHANCEMENTS:
                        control.enhancements = Control.parseList(value);
                        break;
                    case XLSX_COL.REMARKS:
                        control.remarks = value;
                        break;
                    case XLSX_COL.SCENARIO:
                        control.scenario = value;
                        break;
                    case XLSX_COL.ASSETS:
                        control.assets = Control.parseList(value);
                        break;
                    case XLSX_COL.ENVIRONMENT_ACCESS:
                        control.environment.accessRestrictions = Control.parseList(value);
                        break;
                    case XLSX_COL.ENVIRONMENT_INTERFACE:
                        control.environment.interfaceRestrictions = Control.parseList(value);
                        break;
                    case XLSX_COL.ENVIRONMENT_USER:
                        control.environment.userCapabilities = Control.parseList(value);
                        break;
                    default:
                        console.warn("Unknown column found: " + key);
                        break;
                }
            }
        }

        return control;
    }


    static fromOSCAL(oscalControl: any): Control {
        let control: Control = new Control();


        control.id = oscalControl.id;
        control.type = oscalControl.class
        control.title = oscalControl.title;

        control.assets = oscalControl.props?.filter((prop: any) => prop.name == "marking" && prop.class == "asset")
            .map((prop: any) => {
                prop.value.trim();
            });

        control.environment.accessRestrictions = oscalControl.props?.filter((prop: any) => prop.name == "marking" && prop.class == "environment-access")
            .map((prop: any) => {
                prop.value.trim();
            });
        control.environment.interfaceRestrictions = oscalControl.props?.filter((prop: any) => prop.name == "marking" && prop.class == "environment-interface")
            .map((prop: any) => {
                prop.value.trim();
            });
        control.environment.userCapabilities = oscalControl.props?.filter((prop: any) => prop.name == "marking" && prop.class == "environment-user")
            .map((prop: any) => {
                prop.value.trim();
            });


        control.cra = oscalControl.links?.filter((link: any) => link.href == REFERENCE_BACKMATTER_CRA)
            .map((link: any) => {
                decodeURI(link["resource-fragment"].trim());
            });

        control.general = oscalControl.parts?.filter((part: any) => part.class == "general")
            .map((part: any) => part.prose.trim());

        control.scenario = oscalControl.parts?.filter((part: any) => part.class == "risk")
            .map((part: any) => part.prose.trim());

        control.input = oscalControl.parts?.filter((part: any) => part.class == "input")
            .map((part: any) => part.prose.trim());
        control.control = oscalControl.parts?.filter((part: any) => part.class == "control")
            .map((part: any) => part.prose.trim());
        control.output = oscalControl.parts?.filter((part: any) => part.class == "output")
            .map((part: any) => part.prose.trim());
        control.assessmentGuidance = oscalControl.parts?.filter((part: any) => part.class == "assessment-guidance")
            .map((part: any) => part.prose.trim());
        control.implementationGuidance = oscalControl.parts?.filter((part: any) => part.class == "implementation-guidance")
            .map((part: any) => part.prose.trim());


        return control;
    }

    static parseList(value: string): string[] {
        return (value || "").split(separator).map((s: string) => s.trim()).filter((s: string) => s.length > 0 && s !== "*").map((s: string) => s.charAt(0).toUpperCase() + s.substring(1));
    }

    toOSCAL(): any {
        let control: any = {}
        control.id = this.id;
        control.class = (typeof control.Type == 'undefined' || control.Type === '') ? "Control" : control.Type;
        control.title = this.title;

        let props: any[] = [];
        if (typeof this.assets !== 'undefined') {
            this.assets.forEach((asset) => props.push({ name: "marking", class: "asset", value: asset.trim() }));
        }
        if (typeof this.environment.accessRestrictions !== 'undefined') {
            this.environment.accessRestrictions.forEach((asset) => props.push({ name: "marking", class: "environment-access", value: asset.trim() }));
        }
        if (typeof this.environment.interfaceRestrictions !== 'undefined') {
            this.environment.interfaceRestrictions.forEach((asset) => props.push({ name: "marking", class: "environment-interface", value: asset.trim() }));
        }
        if (typeof this.environment.userCapabilities !== 'undefined') {
            this.environment.userCapabilities.forEach((asset) => props.push({ name: "marking", class: "environment-user", value: asset.trim() }));
        }

        if (props.length > 0) {
            control.props = props;
        }



        let links: any[] = [];

        if (typeof this.cra !== 'undefined') {
            this.cra.forEach(reference => links.push(
                { rel: "reference", href: REFERENCE_BACKMATTER_CRA, "resource-fragment": encodeURI(reference.trim()), text: reference.trim() }));
        }


        if (links.length > 0) {
            control.links = links;
        }


        let parts: any[] = [];
        if (typeof this.general !== 'undefined') {
            let part: any = {};
            part.name = "overview";
            part.class = "general"
            part.title = "General";
            part.prose = this.general.trim();
            parts.push(part);
        }
        if (typeof this.scenario !== 'undefined') {
            let part: any = {};
            part.name = "overview";
            part.class = "risk"
            part.title = "Risk Scenario";
            part.prose = this.scenario.trim();
            parts.push(part);
        }

        if (typeof this.input !== 'undefined') {
            let part: any = {};
            part.name = "statement";
            part.class = "input";
            part.title = "Input";
            part.prose = this.input.trim();
            parts.push(part);
        }


        if (typeof this.control !== 'undefined') {

            let part: any = {};
            part.name = "statement";
            part.class = "control"
            part.title = "Control";
            part.prose = this.control.trim();
            parts.push(part);
        }

        if (typeof this.output !== 'undefined') {
            let part: any = {};
            part.name = "statement";
            part.class = "output"
            part.title = "Output";
            part.prose = this.output.trim();
            parts.push(part);
        }

        if (typeof this.assessmentGuidance !== 'undefined') {
            let part: any = {};
            part.name = "guidance";
            part.class = "assessment-guidance"
            part.title = "Assessment Guidance";
            part.prose = this.assessmentGuidance.trim();
            parts.push(part);
        }

        if (typeof this.implementationGuidance !== 'undefined') {
            let part: any = {};
            part.name = "guidance";
            part.class = "implementation-guidance"
            part.title = "Implementation Guidance";
            part.prose = this.implementationGuidance.trim();
            parts.push(part);
        }

        if (parts.length > 0) {
            control.parts = parts;
        }

        return control;

    }

    toExcel(): any {

        let row: any = {}

        row[XLSX_COL.ASSESSMENTGUIDANCE] = this.assessmentGuidance || "";
        row[XLSX_COL.ASSETS] = this.assets?.join(", ") || "*";
        row[XLSX_COL.CONTROL] = this.control || "";
        row[XLSX_COL.CRA] = this.cra?.join(", ") || "";
        row[XLSX_COL.DOCUMENTATION] = this.documentation || "";
        row[XLSX_COL.ENHANCEMENTS] = this.enhancements?.join(", ") || "";
        row[XLSX_COL.ENVIRONMENT_ACCESS] = this.environment?.accessRestrictions?.join(", ") || "*";
        row[XLSX_COL.ENVIRONMENT_INTERFACE] = this.environment?.interfaceRestrictions?.join(", ") || "*";
        row[XLSX_COL.ENVIRONMENT_USER] = this.environment?.userCapabilities?.join(", ") || "*";
        row[XLSX_COL.GENERAL] = this.general || "";
        row[XLSX_COL.ID] = this.id || "";
        row[XLSX_COL.IMPLEMENTATIONGUIDANCE] = this.implementationGuidance || "";
        row[XLSX_COL.INPUT] = this.input || "";
        row[XLSX_COL.OUTPUT] = this.output || "";
        row[XLSX_COL.REMARKS] = this.remarks || "";
        row[XLSX_COL.SCENARIO] = this.scenario || "";
        row[XLSX_COL.TITLE] = this.title || "";
        row[XLSX_COL.TYPE] = this.type || ""


        return row;


    }



    toAsciiDoc(level: number): string;
    toAsciiDoc(level: number, buffer: string[]): void;
    toAsciiDoc(level: number = 0, buffer?: string[]): string | void {
        let content: string[];

        if (buffer !== undefined) {
            content = buffer;
        } else {
            content = [];
        }

        content.push(`==${"=".repeat(level)}  ${this.id} - ${this.title} (${this.type})`);
        content.push("");

        level++;

        if (this.general != undefined && this.general.length > 0) {

            content.push(`==${"=".repeat(level)}  General`);
            content.push("");
            this.general.toString().split('\n').forEach((e: any) => content.push(e));
            content.push("");
        }

        if (this.scenario !== undefined && this.scenario.length > 0) {
            content.push(`==${"=".repeat(level)}  Risk Scenario`);
            content.push("");
            this.scenario.toString().split('\n').forEach((e: any) => content.push(e));
            content.push("");
        }

        this.assets?.filter((e: string) => e !== undefined && e.length > 0)?.forEach((e: any, idx: number) => {
            if (idx == 0) {
                content.push(`==${"=".repeat(level)}  Assets`);
                content.push("");
            }
            content.push(`- ${e}`);
            content.push("");
        });

        let env: boolean = false;

        this.environment.interfaceRestrictions?.filter((e: string) => e !== undefined && e.length > 0)
            ?.forEach((e: string, idx: number) => {
                if (!env) {
                    content.push(`==${"=".repeat(level)}  Environment`);
                    content.push("");
                    env = true;
                }
                let prefix = "Interface Restriction: ";

                content.push(`- ${prefix} ${e}`);
                content.push("");
            });

        this.environment.accessRestrictions?.filter((e: string) => e !== undefined && e.length > 0)
            ?.forEach((e: string) => {
                if (!env) {
                    content.push(`==${"=".repeat(level)}  Environment`);
                    content.push("");
                    env = true;
                }
                let prefix = "Access Restriction: ";
                content.push(`- ${prefix} ${e}`);
                content.push("");
            });

        this.environment.userCapabilities?.filter((e: string) => e !== undefined && e.length > 0)
            ?.forEach((e: string) => {
                if (!env) {
                    content.push(`==${"=".repeat(level)}  Environment`);
                    content.push("");
                    env = true;
                }
                let prefix = "User Capabilities: ";
                content.push(`- ${prefix} ${e}`);
                content.push("");
            });


        if (this.input !== undefined && this.input.length > 0) {
            content.push(`==${"=".repeat(level)}  Input`);
            content.push("");
            this.input.toString().split('\n').forEach((e: string) => content.push(e.trim()));
            content.push("");
        }


        if (this.control !== undefined && this.control.length > 0) {
            content.push(`==${"=".repeat(level)}  Control`);
            content.push("");
            this.control.toString().split('\n').forEach((e: string) => content.push(e.trim()));
            content.push("");
        }else{
            console.error(`Warning: Control [${this.id}] empty`)
        }

        if (this.output !== undefined && this.output.length > 0) {
            content.push(`==${"=".repeat(level)} Output`);
            content.push("");
            this.output.toString().split('\n').forEach((e: string) => content.push(e.trim()));
            content.push("");
        }

        if (this.assessmentGuidance !== undefined && this.assessmentGuidance.length > 0) {
            content.push(`==${"=".repeat(level)}  Assessment Guidance`);
            content.push("");
            this.assessmentGuidance.toString().split('\n').forEach((e: string) => content.push(e.trim()));
            content.push("");
        }

        if (this.implementationGuidance !== undefined && this.implementationGuidance.length > 0) {
            content.push(`==${"=".repeat(level)}  Implementation Guidance`);
            content.push("");
            this.implementationGuidance.toString().split('\n').forEach((e: string) => content.push(e.trim()));
            content.push("");
        }



        this.cra?.filter((e: string) => e !== undefined && e.length > 0)
            ?.forEach((e: string, idx: number) => {
                if (idx == 0) {
                    content.push(`==${"=".repeat(level)}  Reference CRA`);
                    content.push("");
                }
                content.push(`- ${e} `);
                content.push("");
            });

        content.push("");

        if (buffer == undefined) {
            return content.join('\n');
        }
    }



}
