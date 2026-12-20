
import { AccessRestriction, Control as ControlV1, Mapping as MappingV1, InterfaceRestriction, Type, UserCapability } from "@generated/model/tr03183-controls/model_1.1.0.js";
import { Control as ControlOscal, Property as PropertyOscal, Part as PartOscal, Link as LinkOscal } from "@generated/model/oscal-catalog/model_1.2.1.js"
import { randomUUID } from "node:crypto";
import { Alteration as AlterationOSCAL, Position } from "@generated/model/oscal-profile/model_1.2.1.js"

class Environment {

    accessRestrictions!: string[];
    interfaceRestrictions!: string[];
    userCapabilities!: string[];

    isEmpty(): boolean {
        return (this.accessRestrictions === undefined || this.accessRestrictions.length == 0) &&
            (this.interfaceRestrictions === undefined || this.interfaceRestrictions.length == 0) &&
            (this.userCapabilities === undefined || this.userCapabilities.length == 0);
    }

    clone(): Environment {
        let result = new Environment();
        result.accessRestrictions = this.accessRestrictions.slice();
        result.interfaceRestrictions = this.interfaceRestrictions.slice();
        result.userCapabilities = this.userCapabilities.slice();
        return result;
    }
}

export class Mapping {



    private _description!: string;
    private _relationship!: Relationship;
    private _targetCatalog!: string;
    private _targetControl!: string;

    public constructor(description: string, relationship: Relationship, targetCatalog: string, targetControl: string) {
        this._description = description;
        this._relationship = relationship;
        this._targetCatalog = targetCatalog;
        this._targetControl = targetControl;

    }

    public clone(): Mapping {
        let result = new Mapping(this.description, this.relationship, this.targetCatalog, this.targetControl);

        return result;
    }


    public get description(): string {
        return this._description;
    }
    public set description(value: string) {
        this._description = value;
    }
    public get relationship(): Relationship {
        return this._relationship;
    }
    public set relationship(value: Relationship) {
        this._relationship = value;
    }
    public get targetCatalog(): string {
        return this._targetCatalog;
    }
    public set targetCatalog(value: string) {
        this._targetCatalog = value;
    }
    public get targetControl(): string {
        return this._targetControl;
    }
    public set targetControl(value: string) {
        this._targetControl = value;
    }

}

export enum Relationship {
    SubsetOf = "subset-of",
    SupersetOf = "superset-of",
}



const REFERENCE_BACKMATTER_CRA = "#732b808a-c26b-401e-9dee-c654102cceb9";
const separator = new RegExp('[;\\n]', 'g')

export const enum XLSX_COL {
    ID = "ID",
    UUID = "UUID",
    TITLE = "Title",
    TYPE = "Type",
    GENERAL = "General",
    SCENARIO = "Risk Scenario",
    ASSETS = "Assets",
    PROFILES = "Risk Profiles",
    INPUT = "Input",
    CONTROL = "Control",
    OUTPUT = "Output",
    CRA = "CRA",
    VERDICT = "Verdict",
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
    XLSX_COL.UUID,
    XLSX_COL.TITLE,
    XLSX_COL.TYPE,
    XLSX_COL.GENERAL,
    XLSX_COL.SCENARIO,
    XLSX_COL.ASSETS,
    XLSX_COL.ENVIRONMENT_ACCESS,
    XLSX_COL.ENVIRONMENT_INTERFACE,
    XLSX_COL.ENVIRONMENT_USER,
    XLSX_COL.PROFILES,
    XLSX_COL.INPUT,
    XLSX_COL.CONTROL,
    XLSX_COL.OUTPUT,
    XLSX_COL.IMPLEMENTATIONGUIDANCE,
    XLSX_COL.ASSESSMENTGUIDANCE,
    XLSX_COL.CRA,
    XLSX_COL.VERDICT,
    XLSX_COL.REMARKS
];



export enum ControlType {
    CONTROL = "Control",
    MECHANISM = "Mechanism",
    ACTIVITY = "Activity"


}

/** Namespace of the custom OSCAL properties ("marking") defined by TR-03183-1. */
export const NS_TR03183 = "https://bsi.bund.de/tr-03183-1";

/** Builds a part id with the former part class behind the parent id, e.g. "ctrl-1_risk" or "ctrl-1_control_2". */
export function partId(parentId: string, partClass: string, index?: number): string {
    return `${parentId}_${partClass}${index === undefined ? "" : "_" + index}`;
}

/** Returns the parts of the given parent whose id carries the given class behind the parent id. */
export function partsOfClass<T extends { id?: string }>(parts: T[] | undefined, parentId: string, partClass: string): T[] {
    const base = partId(parentId, partClass);
    return (parts ?? []).filter(part => part.id === base || (part.id !== undefined && new RegExp("^" + base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "_\\d+$").test(part.id)));
}

export class Control {

    toOSCALProfile(): AlterationOSCAL {

        let result: AlterationOSCAL = {
            controlID: this.id,
            adds: []

        }



        let props: PropertyOscal[] = [];
        if (typeof this.assets !== 'undefined') {
            this.assets.forEach((asset) => props.push({ name: "marking", ns: NS_TR03183, class: "asset", value: asset.trim() }));
        }
        if (typeof this.profiles !== 'undefined') {
            this.profiles.forEach((profile) => props.push({ name: "marking", ns: NS_TR03183, class: "profile", value: profile.trim() }));
        }
        if (typeof this.environment.accessRestrictions !== 'undefined') {
            this.environment.accessRestrictions.forEach((asset) => props.push({ name: "marking", ns: NS_TR03183, class: "environment-access", value: asset.trim() }));
        }
        if (typeof this.environment.interfaceRestrictions !== 'undefined') {
            this.environment.interfaceRestrictions.forEach((asset) => props.push({ name: "marking", ns: NS_TR03183, class: "environment-interface", value: asset.trim() }));
        }
        if (typeof this.environment.userCapabilities !== 'undefined') {
            this.environment.userCapabilities.forEach((asset) => props.push({ name: "marking", ns: NS_TR03183, class: "environment-user", value: asset.trim() }));
        }

        if (props.length > 0) {
            result.adds?.push({ position: Position.Starting, props: props });
        }

        if (typeof this.scenario !== 'undefined') {

            let part: PartOscal = {
                id: partId(this.id, "risk"),
                name: "overview"
            };
            part.title = "Risk Scenario";
            part.prose = this.scenario.trim();

            result.adds?.push({ parts: [part] });
        }


        return result;
    }

    hasOscalProfile(): boolean {
        return this.scenario !== undefined || (this.assets !== undefined && this.assets.length > 0) || (this.profiles !== undefined && this.profiles.length > 0) || !this.environment.isEmpty();
    }

    static fromTypeV1(type: Type): ControlType {
        switch (type) {
            case "Control":
                return ControlType.CONTROL;
            case "Mechanism":
                return ControlType.MECHANISM;
            case "Activity":
                return ControlType.ACTIVITY;
            default:
                throw new Error("Unknown control type");
        }
    }


    static fromModelV1(control: ControlV1): Control {

        let result: Control = new Control();
        if (control.assessmentGuidance !== undefined) {
            result.assessmentGuidance = control.assessmentGuidance;
        }

        if (control.risk !== undefined && control.risk.assets !== undefined) {
            result.assets = control.risk.assets;
        }

        if (control.risk !== undefined && (control.risk as any).profiles !== undefined) {
            result.profiles = (control.risk as any).profiles;
        }

        if ((control as any).relatedControls !== undefined) {
            result.relatedControls = (control as any).relatedControls;
        }

        if (control.mapping !== undefined) {
            result.mappings = control.mapping.map((e: MappingV1) => new Mapping(e.description, e.relationship, e.targetCatalog, e.targetControl));
        }
        if (control.documentation !== undefined) {
            result.documentation = control.documentation;
        }

        if (control.enhancements !== undefined) {
            result.enhancements = control.enhancements;
        }

        if (control.risk !== undefined && control.risk.environment !== undefined) {
            result.environment = new Environment();
            result.environment.accessRestrictions = control.risk.environment.accessRestrictions || [];
            result.environment.interfaceRestrictions = control.risk.environment.interfaceRestrictions || [];
            result.environment.userCapabilities = control.risk.environment.userCapabilities || [];

        }

        if (control.general !== undefined) {
            result.general = control.general
        }

        result.id = control.id
        result.uuid = control.uuid
        if (control.source !== undefined) {
            result.source = control.source;
        }

        if (control.implementationGuidance !== undefined) {
            result.implementationGuidance = control.implementationGuidance
        }
        if (control.input !== undefined) {
            result.input = control.input
        }
        if (control.output !== undefined) {
            result.output = control.output
        }
        if (control.remarks !== undefined) {
            result.remarks = control.remarks
        }
        if (control.risk?.scenario !== undefined) {
            result.scenario = control.risk?.scenario
        }
        if (control.statements !== undefined) {
            result.statements = control.statements
        }
        if (control.title !== undefined) {
            result.title = control.title
        }

        if (control.type !== undefined) {
            result.type = Control.fromTypeV1(control.type);
        }

        return result;
    }



    id!: string;
    uuid!: string;
    source?: string;
    title!: string;
    type: ControlType = ControlType.CONTROL;
    general?: string | undefined;
    scenario?: string | undefined;
    assets?: string[] | undefined;
    profiles?: string[] | undefined;
    environment: Environment = new Environment();
    input?: string | undefined;
    statements!: string[];
    output?: string | undefined;
    assessmentGuidance?: string | undefined;
    implementationGuidance?: string | undefined;
    mappings?: Mapping[] | undefined;
    relatedControls?: string[] | undefined;
    documentation?: string | undefined;
    enhancements?: string[] | undefined;
    remarks?: string | undefined;

    clone(): Control {

        let result: Control = new Control();

        result.id = this.id;
        result.title = this.title;
        result.type = this.type;
        result.general = this.general;
        result.scenario = this.scenario;
        result.assets = this.assets?.slice();
        result.profiles = this.profiles?.slice();
        result.environment = this.environment.clone();
        result.input = this.input;
        result.statements = this.statements?.slice()
        result.output = this.output;
        result.assessmentGuidance = this.assessmentGuidance;
        result.implementationGuidance = this.implementationGuidance;
        result.mappings = this.mappings?.flatMap(e => e.clone());
        result.relatedControls = this.relatedControls?.slice();
        result.documentation = this.documentation;
        result.enhancements = this.enhancements;
        result.remarks = this.remarks;

        return result;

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
                    case XLSX_COL.UUID:
                        control.uuid = value;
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
                        control.statements = Control.parseList(value);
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
                        control.mappings = Control.parseList(value).map(e => new Mapping(e, Relationship.SubsetOf, REFERENCE_BACKMATTER_CRA, value));
                        break;
                    case XLSX_COL.VERDICT:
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
                    case XLSX_COL.PROFILES:
                        control.profiles = Control.parseList(value);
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

        control.uuid ??= randomUUID();

        return control;
    }


    static fromOSCAL(oscalControl: ControlOscal): Control {
        let control: Control = new Control();


        control.id = oscalControl.id;
        control.title = oscalControl.title;

        if (oscalControl.props !== undefined) {
            const uuid = oscalControl.props.find((prop: PropertyOscal) => prop.name == "alt-identifier");
            if (uuid !== undefined) {
                control.uuid = uuid.value;
            }
            const type = oscalControl.props.find((prop: PropertyOscal) => prop.name == "marking" && prop.class == "type");
            if (type !== undefined) {
                control.type = type.value as ControlType;
            }
            const related = oscalControl.props.filter((prop: PropertyOscal) => prop.name == "marking" && prop.class == "related")
                .map((prop: PropertyOscal) => prop.value.trim());
            if (related.length > 0) {
                control.relatedControls = related;
            }
            control.assets = oscalControl.props.filter((prop: PropertyOscal) => prop.name == "marking" && prop.class == "asset")
                .map((prop: PropertyOscal) => prop.value.trim());
            control.profiles = oscalControl.props.filter((prop: PropertyOscal) => prop.name == "marking" && prop.class == "profile")
                .map((prop: PropertyOscal) => prop.value.trim());
            control.environment.accessRestrictions = oscalControl.props.filter((prop: PropertyOscal) => prop.name == "marking" && prop.class == "environment-access")
                .map((prop: PropertyOscal) => prop.value.trim());
            control.environment.interfaceRestrictions = oscalControl.props.filter((prop: PropertyOscal) => prop.name == "marking" && prop.class == "environment-interface")
                .map((prop: PropertyOscal) => prop.value.trim());
            control.environment.userCapabilities = oscalControl.props.filter((prop: PropertyOscal) => prop.name == "marking" && prop.class == "environment-user")
                .map((prop: PropertyOscal) => prop.value.trim());
        }

        if (oscalControl.links !== undefined) {
            const reference = oscalControl.links.find((link: any) => link.rel == "reference");
            if (reference !== undefined) {
                control.source = reference.href.substring(1);
            }
            control.mappings = oscalControl.links.filter((link: any) => link.rel == "mapping").map((link: any) => {
                let fragments: string[] = decodeURI(link["resource-fragment"]).trim().split("&");
                let params: any = {};
                fragments.forEach((e: string) => {
                    let param: string[] = e.split("=");
                    if (param.length >= 2 && param[0] !== undefined) {
                        params[param[0]] = param[1]
                    }

                });
                return new Mapping(link["text"], params["relationship"], (link["href"] as string).substring(1), params["control"]);
            });
        }

        if (oscalControl.parts !== undefined) {
            control.general = partsOfClass(oscalControl.parts, control.id, "general")
                .map((part: PartOscal) => part.prose?.trim()).reduce((p: string | undefined, c: string | undefined) => { return `${p == undefined ? "" : p}${c}`; }, undefined);

            control.scenario = partsOfClass(oscalControl.parts, control.id, "risk")
                .map((part: PartOscal) => part.prose?.trim()).reduce((p: string | undefined, c: string | undefined) => { return `${p == undefined ? "" : p}${c}`; }, undefined);;

            control.input = partsOfClass(oscalControl.parts, control.id, "input")
                .map((part: PartOscal) => part.prose?.trim()).reduce((p: string | undefined, c: string | undefined) => { return `${p == undefined ? "" : p}${c}`; }, undefined);;
            control.statements = partsOfClass(oscalControl.parts, control.id, "control")
                .map((part: PartOscal) => part.prose?.trim()).filter((e: string | undefined) => e !== undefined);

            control.output = partsOfClass(oscalControl.parts, control.id, "output")
                .map((part: PartOscal) => part.prose?.trim()).reduce((p: string | undefined, c: string | undefined) => { return `${p == undefined ? "" : p}${c}`; }, undefined);;
            control.assessmentGuidance = [...partsOfClass(oscalControl.parts, control.id, "assessment-objective"), ...partsOfClass(oscalControl.parts, control.id, "assessment-guidance")]
                .map((part: PartOscal) => part.prose?.trim()).reduce((p: string | undefined, c: string | undefined) => { return `${p == undefined ? "" : p}${c}`; }, undefined);;
            control.implementationGuidance = [...partsOfClass(oscalControl.parts, control.id, "guidance"), ...partsOfClass(oscalControl.parts, control.id, "implementation-guidance")]
                .map((part: PartOscal) => part.prose?.trim()).reduce((p: string | undefined, c: string | undefined) => { return `${p == undefined ? "" : p}${c}`; }, undefined);;
        }
        return control;
    }

    static parseList(value: string): string[] {
        return (value || "").split(separator).map((s: string) => s.trim()).filter((s: string) => s.length > 0 && s !== "*").map((s: string) => s.charAt(0).toUpperCase() + s.substring(1));
    }

    toOSCAL(resolve: boolean = false): ControlOscal {
        let control: ControlOscal =
        {
            id: this.id,
            title: this.title

        }

        let links: LinkOscal[] = [];
        if (this.source !== undefined) {
            links.push({ rel: "reference", href: "#" + this.source });
        }

        if (links.length > 0) {
            control.links = links;
        }

        let parts: PartOscal[] = [];
        let props: PropertyOscal[] = [];

        if (typeof this.uuid !== 'undefined') {
            props.push({ name: "alt-identifier", value: this.uuid });
        }

        if (typeof this.type !== 'undefined') {
            props.push({ name: "marking", ns: NS_TR03183, class: "type", value: this.type });
        }

        this.relatedControls?.forEach(related => props.push({ name: "marking", ns: NS_TR03183, class: "related", value: related.trim() }));

        if (resolve) {

            if (typeof this.assets !== 'undefined') {
                this.assets.forEach((asset) => props.push({ name: "marking", ns: NS_TR03183, class: "asset", value: asset.trim() }));
            }
            if (typeof this.profiles !== 'undefined') {
                this.profiles.forEach((profile) => props.push({ name: "marking", ns: NS_TR03183, class: "profile", value: profile.trim() }));
            }
            if (typeof this.environment.accessRestrictions !== 'undefined') {
                this.environment.accessRestrictions.forEach((asset) => props.push({ name: "marking", ns: NS_TR03183, class: "environment-access", value: asset.trim() }));
            }
            if (typeof this.environment.interfaceRestrictions !== 'undefined') {
                this.environment.interfaceRestrictions.forEach((asset) => props.push({ name: "marking", ns: NS_TR03183, class: "environment-interface", value: asset.trim() }));
            }
            if (typeof this.environment.userCapabilities !== 'undefined') {
                this.environment.userCapabilities.forEach((asset) => props.push({ name: "marking", ns: NS_TR03183, class: "environment-user", value: asset.trim() }));
            }

            if (typeof this.scenario !== 'undefined') {

                let part: PartOscal = {
                    id: partId(this.id, "risk"),
                    name: "overview"
                };
                part.title = "Risk Scenario";
                part.prose = this.scenario.trim();

                parts.push(part);
            }

        }




        if (typeof this.general !== 'undefined') {
            let part: PartOscal = {
                id: partId(this.id, "general"),
                name: "overview",
            };
            part.title = "General";
            part.prose = this.general.trim();
            parts.push(part);
        }

        if (typeof this.input !== 'undefined') {
            let part: PartOscal = {
                id: partId(this.id, "input"),
                name: "statement"
            };
            part.title = "Input";
            part.prose = this.input.trim();
            parts.push(part);
        }


        this.statements?.forEach((statement, index) => {

            let part: PartOscal = {
                id: partId(this.id, "control", index + 1),
                name: "statement"
            };
            part.title = "Control";
            part.prose = statement.trim();
            parts.push(part);
        }

        )

        if (typeof this.output !== 'undefined') {
            let part: PartOscal = {
                id: partId(this.id, "output"),
                name: "statement"
            };
            part.title = "Output";
            part.prose = this.output.trim();
            parts.push(part);
        }

        if (typeof this.assessmentGuidance !== 'undefined') {
            let part: PartOscal = {
                id: partId(this.id, "assessment-objective"),
                name: "assessment-objective"
            };
            part.title = "Assessment Guidance";
            part.prose = this.assessmentGuidance.trim();
            parts.push(part);
        }

        if (typeof this.implementationGuidance !== 'undefined') {
            let part: PartOscal = {
                id: partId(this.id, "guidance"),
                name: "guidance"
            };
            part.title = "Implementation Guidance";
            part.prose = this.implementationGuidance.trim();
            parts.push(part);
        }

        if (parts.length > 0) {
            control.parts = parts;
        }

        if (props.length > 0) {
            control.props = props;
        }

        return control;

    }

    toModelV1(): ControlV1 {
        const result: ControlV1 = {
            id: this.id,
            uuid: this.uuid,
            ...(this.source !== undefined && { source: this.source }),
            title: this.title,
            statements: this.statements
        };

        if (this.assessmentGuidance !== undefined) {
            result.assessmentGuidance = this.assessmentGuidance;
        }
        if (this.mappings !== undefined)
            result.mapping = this.mappings;
        if (this.documentation != undefined)
            result.documentation = this.documentation;
        if (this.enhancements != undefined)
            result.enhancements = this.enhancements;
        if (this.general !== undefined)
            result.general = this.general;
        if (this.implementationGuidance !== undefined) {
            result.implementationGuidance = this.implementationGuidance;
        }
        if (this.input !== undefined) {
            result.input = this.input;
        }
        if (this.output !== undefined) {
            result.output = this.output;
        }
        if (this.remarks !== undefined) {
            result.remarks = this.remarks
        }

        result.statements = this.statements

        if (this.scenario !== undefined && this.assets !== undefined && this.scenario?.length > 0) {
            result.risk = {
                scenario: this.scenario,
                assets: this.assets,

            }
            if (this.environment.accessRestrictions?.length > 0
                || this.environment.interfaceRestrictions?.length > 0
                || this.environment.userCapabilities?.length > 0) {
                result.risk.environment = {
                    accessRestrictions: this.environment.accessRestrictions.flatMap(e => e as AccessRestriction),
                    interfaceRestrictions: this.environment.interfaceRestrictions.flatMap(e => e as InterfaceRestriction),
                    userCapabilities: this.environment.userCapabilities.flatMap(e => e as UserCapability)
                }
            }
            if (this.profiles !== undefined && this.profiles.length > 0) {
                (result.risk as any).profiles = this.profiles;
            }
        }
        return result
    }

    toExcel(): any {

        let row: any = {}

        row[XLSX_COL.ASSESSMENTGUIDANCE] = this.assessmentGuidance || "";
        row[XLSX_COL.ASSETS] = this.assets?.join("\n") || "*";
        row[XLSX_COL.CONTROL] = this.statements?.join("\n") || "";
        row[XLSX_COL.CRA] = this.mappings?.map(e => e.description).join("\n") || "";
        row[XLSX_COL.VERDICT] = "";
        row[XLSX_COL.ENVIRONMENT_ACCESS] = this.environment?.accessRestrictions?.join("\n") || "*";
        row[XLSX_COL.ENVIRONMENT_INTERFACE] = this.environment?.interfaceRestrictions?.join("\n") || "*";
        row[XLSX_COL.ENVIRONMENT_USER] = this.environment?.userCapabilities?.join("\n") || "*";
        row[XLSX_COL.GENERAL] = this.general || "";
        row[XLSX_COL.ID] = this.id || "";
        row[XLSX_COL.UUID] = this.uuid || "";
        row[XLSX_COL.IMPLEMENTATIONGUIDANCE] = this.implementationGuidance || "";
        row[XLSX_COL.INPUT] = this.input || "";
        row[XLSX_COL.OUTPUT] = this.output || "";
        row[XLSX_COL.PROFILES] = this.profiles?.join("\n") || "*";
        row[XLSX_COL.REMARKS] = this.remarks || "";
        row[XLSX_COL.SCENARIO] = this.scenario || "";
        row[XLSX_COL.TITLE] = this.title || "";
        row[XLSX_COL.TYPE] = this.type || ""


        return row;


    }



    toAsciiDoc(level: number): string;
    toAsciiDoc(level: number, stub: boolean, buffer: string[]): void;
    toAsciiDoc(level: number = 0, stub: boolean = true, buffer?: string[]): string | void {
        let content: string[];

        if (buffer !== undefined) {
            content = buffer;
        } else {
            content = [];
        }

        let heading = this.id;
        if (this.title !== undefined) {
            heading += " - " + this.title;
        }

        if (this.type !== undefined) {
            heading += ` (${this.type})`;
        }

        // the section of the control gets the classes Profile_<ProfileName>, to filter the controls by profile
        const profileClasses = (this.profiles ?? []).map(profile => "Profile_" + profile.trim().replace(/\s+/g, "_"));
        content.push(`[.${["control", ...profileClasses].join(".")}]`);

        content.push(`==${"=".repeat(level)} ${heading}`);
        content.push("");

        // note with the profiles below the heading
        if (profileClasses.length > 0) {
            content.push("++++");
            content.push(`<p class="profile-note">Profile: ${(this.profiles ?? []).map(profile => profile.trim()).join(", ")}</p>`);
            content.push("++++");
            content.push("");
        }

        level++;

        if (this.general != undefined && this.general.length > 0) {

            content.push(`==${"=".repeat(level)}  General`);
            content.push("");
            pushMultiline(this.general, content);
        }




        if ((this.assets !== undefined && this.assets.length > 0) || !this.
            environment.isEmpty() || this.scenario !== undefined) {

            content.push(`==${"=".repeat(level)}  Risk Scenario`);
            content.push("");

            if (this.scenario !== undefined && this.scenario.length > 0) {

                pushMultiline(this.scenario, content);
                content.push("");
            }

            if (this.assets !== undefined) {
                let separator = " or ";
                let prefix = "- *Assets*: ";
                printList(this.assets, content, prefix, separator);
            }

            if (this.environment?.interfaceRestrictions !== undefined) {
                let prefix = "- *Interface Restrictions*: ";
                let separator = " or ";
                printList(this.environment?.interfaceRestrictions, content, prefix, separator);
            }

            if (this.environment?.accessRestrictions !== undefined) {
                let prefix = "- *Access Restrictions*: ";
                let separator = " or ";
                printList(this.environment?.accessRestrictions, content, prefix, separator);
            }

            if (this.environment?.userCapabilities !== undefined) {
                let prefix = "- *User Capabilities*: ";
                let separator = " or ";
                printList(this.environment?.userCapabilities, content, prefix, separator);
            }


        }

        if (this.input !== undefined && this.input.length > 0) {

            content.push(`==${"=".repeat(level)}  Input`);
            content.push("");
            pushMultiline(this.input, content);
            content.push("");
        }


        if (this.statements !== undefined && this.statements.length > 0) {
            content.push(`==${"=".repeat(level)}  Control`);
            content.push("");
            this.statements.forEach(statement => {
                content.push(`* ${statement.trim()}`);
                content.push("");
            })
        } else {
            console.error(`Warning: Control [${this.id}] empty`)
        }

        if (this.output !== undefined && this.output.length > 0) {
            content.push(`==${"=".repeat(level)} Output`);
            content.push("");
            pushMultiline(this.output, content);
            content.push("");
        }

        if (!stub) {

            if (this.assessmentGuidance !== undefined && this.assessmentGuidance.length > 0) {
                content.push(`==${"=".repeat(level)}  Assessment Guidance`);
                content.push("");
                pushMultiline(this.assessmentGuidance, content);
                content.push("");
            }

            if (this.implementationGuidance !== undefined && this.implementationGuidance.length > 0) {
                content.push(`==${"=".repeat(level)}  Implementation Guidance`);
                content.push("");
                pushMultiline(this.implementationGuidance, content);
                content.push("");
            }
        }



        this.mappings?.filter((e: Mapping) => e.description !== undefined && e.description.length > 0)
            ?.forEach((e: Mapping, idx: number) => {
                if (idx == 0) {
                    content.push(`==${"=".repeat(level)}  Reference CRA`);
                    content.push("");
                }
                content.push(`* ${e.description} `);
                content.push("");
            });

        content.push("");

        if (buffer == undefined) {
            return content.join('\n');
        }
    }

}




function pushMultiline(prose: string, content: string[]) {
    prose.toString().split('\n').forEach(e => {
        content.push(e);
        content.push("");
    });

}

function printList(elements: string[], content: string[], prefix: string = "", separator: string = ",") {

    if (elements === undefined || elements.length == 0) {
        content.push(prefix + "*");
    } else {
        content.push(prefix + elements.join(separator));
    }

    content.push("");
}


