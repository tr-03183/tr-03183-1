import { ControlBasedRequirement, FluffyState, OscalSSP, PurpleState, Convert as ConvertOscalSSP, Link, ComponentControlImplementation, InformationType } from "@generated/model/oscal-ssp/model_1.2.1.js";
import { OscalProfile } from "@generated/model/oscal-profile/model_1.2.1.js";
import { Tr03183Components, Convert as ConvertComponents_110, Data, ControlImplementation, Risk, Attestation } from "@generated/model/tr03183-components/model_1.1.0.js";

import Vinyl from 'vinyl';
import { randomUUID } from "crypto";
import { ControlStatementImplementation, OscalComponent, ControlImplementation as OscalControlImplementation, Convert as ConvertOscalComponent } from "@generated/model/oscal-component/model_1.2.1.js";
import { OscalAssessmentPlan, Convert as ConvertOscalAP, SelectControl } from "@generated/model/oscal-assessment-plan/model_1.2.1.js";
import { OscalAssessmentResults, Convert as ConvertOscalAR, AssessmentResult } from "@generated/model/oscal-assessment-results/model_1.2.1.js";

import * as YAML from 'js-yaml';




const ENCODING = "utf-8"

export namespace PwDEUtil {

    interface SSPWithAttachments {
        ssp: OscalSSP;
        attachments: Vinyl[];
    }

    interface APWithAttachments {
        ap: OscalAssessmentPlan;
        attachments: Vinyl[];
    }

    interface ARWithAttachments {
        ar: OscalAssessmentResults;
        attachments: Vinyl[];
    }


    export function parsePwDE(pwde: Vinyl): Tr03183Components {
        if (pwde.contents == null) {
            throw new Error("The provided PwDE file is empty.");
        }

        let parsed = ConvertComponents_110.toTr03183Components(JSON.stringify(YAML.load(pwde.contents.toString(ENCODING))));
        return parsed;
    }

    export function oscalSspToJSON(ssp: OscalSSP): string {

        let json = ConvertOscalSSP.oscalSSPToJson(ssp);
        return json;
    }

    export function oscalComponentToJSON(component: OscalComponent): string {

        let json = ConvertOscalComponent.oscalComponentToJson(component);
        return json;
    }

    export function oscalAPToJSON(component: OscalAssessmentPlan): string {

        let json = ConvertOscalAP.oscalAssessmentPlanToJson(component);
        return json;
    }

    export function oscalARToJSON(component: OscalAssessmentResults): string {

        let json = ConvertOscalAR.oscalAssessmentResultsToJson(component);
        return json;
    }

    export function convertToOscalAP(input: Tr03183Components, sspUuid: string): APWithAttachments {

        let pwde = input.pwde;
        if (pwde.attestation == undefined) {
            throw new Error("Attestation undefined. Can't generate assessment plan")
        }

        let attachements: Vinyl[] = [];

        let ap: OscalAssessmentPlan = {

            assessmentPlan: {
                uuid: randomUUID(),
                metadata: {
                    title: "SSP for " + pwde.title,
                    version: pwde.version,
                    lastModified: new Date(),
                    oscalVersion: "1.2.1"
                },
                importSSP: {
                    href: sspUuid
                },
                reviewedControls: {
                    controlSelections: [
                        { includeControls: createAPControls(pwde.attestation) }
                    ]
                }, assessmentSubjects: [
                    {
                        description: pwde.description,
                        includeAll: {},
                        type: "component"
                    }
                ]
            }
        }
        return { ap: ap, attachments: attachements };
    }



    export function convertToOscalAR(input: Tr03183Components, apUuid: string): ARWithAttachments {

        let pwde = input.pwde;
        if (pwde.attestation == undefined) {
            throw new Error("Attestation undefined. Can't generate assessment plan")
        }

        let attachments: Vinyl[] = [];

        let ar: OscalAssessmentResults = {

            assessmentResults: {
                uuid: randomUUID(),
                metadata: {
                    title: "SSP for " + pwde.title,
                    version: pwde.version,
                    lastModified: new Date(),
                    oscalVersion: "1.2.1"
                },
                importAp: {
                    href: apUuid
                }, results: createARResults(pwde.attestation, attachments)
            }
        }
        return { ar: ar, attachments: attachments };
    }



    export function convertToOSCALSSP(input: Tr03183Components, profileUuid: string): SSPWithAttachments {
        let pwde = input.pwde;
        if (pwde.implementation == undefined) {
            throw new Error("The provided PwDE does not contain an implementation section, which is required for the conversion to an OSCAL SSP.");
        }

        let attachments: Vinyl[] = [];

        let ssp: OscalSSP = {
            systemSecurityPlan: {
                uuid: randomUUID(),
                importProfile: {
                    href: profileUuid
                },
                metadata: {
                    title: "SSP for " + pwde.title,
                    version: pwde.version,
                    lastModified: new Date(),
                    oscalVersion: "1.2.1"
                },
                systemCharacteristics: {
                    // System description (Boundaries, data flow, etc)
                    authorizationBoundary: {
                        description: pwde.implementation.system.summary,
                        // Q (AWS): Are data flow diagrams mandatory or is a list of interfaces enough?

                        diagrams: [{
                            uuid: randomUUID(),
                            caption: "System descriptions (Not necessary diagrams)",
                            links: [
                                createAttachment(pwde.implementation.system.description, "System description", attachments),
                            ]
                        }]
                    },
                    description: pwde.description,
                    systemIDS: [
                        { id: pwde.id }
                    ],
                    systemInformation: createSystemInformation(pwde.risk),
                    status: { state: PurpleState.Operational },
                    systemName: pwde.title


                },
                controlImplementation: {
                    description: `Implementation documentation of controls set out in profile (UUID: ${profileUuid})`,
                    implementedRequirements: createControlImplementation(pwde.uuid, pwde.implementation?.controls, attachments)
                }, systemImplementation: {
                    components: [
                        {
                            uuid: pwde.uuid,
                            description: pwde.description,
                            title: pwde.title,
                            type: "PwDE",
                            status: { state: FluffyState.Operational },
                            purpose: pwde.description
                        }
                    ],
                    users: pwde.implementation.users.flatMap(user => { return { uuid: user.uuid, shortName: user.name } })

                }
            }

        }




        return { ssp: ssp, attachments: attachments };
    }


    enum ImpactLevel {
        C = "C", I = "I", A = "A"

    }


    function getImpactLevel(risk: Risk, level: ImpactLevel): string {
        let levels = risk.assets?.filter(asset => asset.startsWith(level)).map(asset => asset.substring(2, 3));
        return levels !== undefined && levels[0] !== undefined ? levels[0] : "1";
    }

    function createSystemInformation(risk: Risk): import("@generated/model/oscal-ssp/model_1.2.1.js").SystemInformation {

        let informationTypes: InformationType[] = [];

        informationTypes.push({
            uuid: randomUUID(),
            title: "Aggregated Assets",
            description: "Aggregated assets of the PwDE",
            confidentialityImpact: { base: getImpactLevel(risk, ImpactLevel.C) },
            integrityImpact: { base: getImpactLevel(risk, ImpactLevel.I) },
            availabilityImpact: { base: getImpactLevel(risk, ImpactLevel.A) },
        });


        return {
            informationTypes: informationTypes
        };
    }

    function createAttachment(data: Data | undefined, text: string, attachments: Vinyl[]): Link {
        if (data == undefined) {
            throw new Error("Data not set. Attachment cant be created.");
        }
        let attachmentId = randomUUID();
        attachments.push(new Vinyl({
            contents: Buffer.from(data.data, 'base64'),
            path: "./" + attachmentId

        }));

        return { href: "./" + attachmentId, text: text, mediaType: data?.mediaType || "text/plain" };

    }

    export function createControlImplementation(componentUUID: string, controls: ControlImplementation[] | undefined, attachments: Vinyl[]): ControlBasedRequirement[] {
        let results: ControlBasedRequirement[] = [];

        if (controls !== undefined) {
            results = controls.flatMap(control => {
                let result: ControlBasedRequirement = {
                    controlID: control.reference.id,
                    uuid: control.reference.href
                };
                result.byComponents = [];
                const controlComponent: ComponentControlImplementation = {
                    uuid: randomUUID(),
                    // A PwDE is always just one component
                    componentUUID: componentUUID,
                    description: control.summary,
                    satisfied: [{
                        uuid: randomUUID(),
                        description: control.status,
                    }]
                };
                if (control.details !== undefined) {
                    controlComponent.links = [createAttachment(control.details, "Implementation Details", attachments)]
                }
                if (control.justification !== undefined) {
                    controlComponent.props = [{
                        name: "marking",
                        class: "Justification",
                        value: control.justification
                    }]
                }
                result.byComponents.push(
                    controlComponent

                );

                return result
            });
        }


        return results;
    }


    function createControlReport(componentUUID: string, controls: ControlImplementation[] | undefined, attachments: Vinyl[]): OscalControlImplementation[] {
        let results: OscalControlImplementation[] = [];

        if (controls !== undefined) {
            results = controls.flatMap(control => {
                let result: OscalControlImplementation = {
                    description: control.summary,
                    controlID: control.reference.id,
                    uuid: control.reference.href
                };
                result.statements = [];

                const statement: ControlStatementImplementation = {
                    uuid: randomUUID(),
                    statementID: "implementation-claim",
                    description: control.summary
                };
                if (control.report !== undefined) {
                    statement.links = [
                        createAttachment(control.report, "Implementation Report", attachments),
                    ]
                }
                result.statements.push(
                    statement

                );

                return result
            });
        }


        return results;
    }


    interface ComponentWithAttachments {
        component: OscalComponent;
        attachments: Vinyl[];
    }


    export function convertToOSCALComponent(input: Tr03183Components, profileUUID: string): ComponentWithAttachments {
        let pwde = input.pwde;
        if (pwde.implementation == undefined) {
            throw new Error("The provided PwDE does not contain an implementation section, which is required for the conversion to an OSCAL SSP.");
        }

        let attachments: Vinyl[] = [];

        let component: OscalComponent = {
            componentDefinition: {
                uuid: randomUUID(),
                metadata: {
                    title: "Component for " + pwde.title,
                    version: pwde.version,
                    lastModified: new Date(),
                    oscalVersion: "1.2.1"
                }, components: [{
                    uuid: pwde.uuid,
                    description: pwde.description,
                    title: pwde.title,
                    type: "PwDE",
                    purpose: pwde.description,
                    controlImplementations: [{
                        uuid: randomUUID(),
                        source: profileUUID,
                        description: `Implementation report of controls set out in profile (UUID: ${profileUUID})`,
                        implementedRequirements: createControlReport(pwde.uuid, pwde.implementation?.controls, attachments)
                    }]

                }]

            }
        }

        return { component: component, attachments: attachments };
    }
    function createAPControls(attestation: Attestation): SelectControl[] {
        let result = attestation.assessments?.flatMap(e => {
            let control: SelectControl = {
                controlID: e.reference.id
            }
            return control;
        })


        return result
    }

    function createARResults(attestation: Attestation, attachements: Vinyl[]): AssessmentResult[] {
        let result = attestation.assessments?.flatMap(e => {
            let control: AssessmentResult = {
                uuid: randomUUID(),
                reviewedControls: {
                    controlSelections: [{
                        includeControls: [{
                            controlID: e.reference.id

                        }]
                    }]
                },
                title: "Assessment for Control" + e.reference.id,
                description: e.summary,
                //TODO: Add Assessment Date in Input
                start: new Date(),
                attestations: [{
                    responsibleParties: [{ partyUuids: [randomUUID()], roleID: e.tester || "Maufacturer" }],
                    parts: [
                        {
                            name: "objective",
                            props: [{ name: "marking", class: "result", value: e.result || "INCONCLUSIVE" }, { name: "method", class: "method", value: e.method }],

                            links: [createAttachment(e.report, "Test Report", attachements)]
                        }
                    ],

                }]

            }
            return control;
        })


        return result
    }
}

