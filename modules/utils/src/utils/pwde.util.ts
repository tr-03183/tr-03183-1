import { ControlBasedRequirement, FluffyState, OscalSSP, PurpleState, Convert as ConvertOscalSSP } from "@generated/model/oscal-ssp/model_1.2.1.js";
import { OscalProfile } from "@generated/model/oscal-profile/model_1.2.1.js";

import { ControlImplementation, Data, Tr03183Components, Convert as ConvertComponents_110 } from "@generated/model/tr03183-components/model_1.1.0.js";

import Vinyl from 'vinyl';
import { randomUUID } from "crypto";
import { OscalComponent, ControlImplementation as OscalControlImplementation } from "@generated/model/oscal-component/model_1.2.1.js";

import * as YAML from 'js-yaml';




const ENCODING = "utf-8"

export namespace PwDEUtil {

    interface SSPWithAttachments {
        ssp: OscalSSP;
        attachements: Vinyl[];
    }

    export function parsePwDE(pwde: Vinyl): Tr03183Components {
        if (pwde.contents == null) {
            throw new Error("The provided PwDE file is empty.");
        }

        let parsed = ConvertComponents_110.toTr03183Components(JSON.stringify(YAML.load(pwde.contents.toString(ENCODING))));
        return parsed;
    }

    export function sspToJSON(ssp: OscalSSP): string {

        let json = ConvertOscalSSP.oscalSSPToJson(ssp);
        return json;
    }

    export function convertToOSCALSSP(input: Tr03183Components, profileUuid: string): SSPWithAttachments {
        let pwde = input.pwde;
        if (pwde.implementation == undefined) {
            throw new Error("The provided PwDE does not contain an implementation section, which is required for the conversion to an OSCAL SSP.");
        }

        let attachements: Vinyl[] = [];

        let ssp: OscalSSP = {
            systemSecurityPlan: {
                uuid: randomUUID(),
                importProfile: {
                    href: "#" + profileUuid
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
                        description: pwde.implementation?.system.summary,
                        // Q (AWS): Are data flow diagrams mandatory or is a list of interfaces enough?

                        diagrams: [{
                            uuid: randomUUID(),
                            caption: "Not in Input",
                            links: [
                                {
                                    href: createAttachment(pwde.implementation?.system.description, attachements),
                                }
                            ]
                        }]
                    },
                    description: pwde.description,
                    systemIDS: [
                        { id: pwde.id }
                    ],
                    systemInformation: {
                        // This part is meant for listing all information handled by the system and it's impact levels. (CIA)
                        // Q (AWS): How do we store assumptions about the operational environment?
                        // Q (AWS): Where do we store threats / threat modelling?
                        informationTypes: []
                    },
                    status: { state: PurpleState.Operational },
                    systemName: pwde.title


                },
                controlImplementation: {
                    description: `Implementation documentation of controls set out in profile (UUID: ${profileUuid})`,
                    implementedRequirements: createControlImplementation(pwde.uuid, pwde.implementation?.controls, attachements)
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
                    ]
                }
            }

        }
        return { ssp: ssp, attachements: attachements };
    }

    function createAttachment(data: Data | undefined, attachments: Vinyl[]): string {
        return "";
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
                result.byComponents.push(
                    {
                        // Q (AWS): Do we have to reference theses UUIDs somewhere?
                        uuid: randomUUID(),
                        // A PwDE is always just one component
                        componentUUID: componentUUID,
                        description: control.summary,
                        satisfied: [{
                            uuid: randomUUID(),
                            description: control.status,
                        }],
                        links: [{
                            text: "Implementation Details",
                            mediaType: control.details?.mediaType || "text/plain",
                            href: createAttachment(control.details, attachments),
                        }],
                        props: [{
                            name: "Justification",
                            value: control.justification || ""
                        }]
                    }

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
                result.statements.push(
                    {
                        uuid: randomUUID(),
                        statementID: "implementation-claim",
                        description: control.summary,
                        links: [{
                            text: "Implementation Report",
                            mediaType: control.report?.mediaType || "text/plain",
                            href: createAttachment(control.report, attachments),
                        }]

                    }

                );

                return result
            });
        }


        return results;
    }


    interface ComponentWithAttachments {
        component: OscalComponent;
        attachements: Vinyl[];
    }


    function convertToComponent(input: Tr03183Components, profile: OscalProfile): ComponentWithAttachments {
        let pwde = input.pwde;
        if (pwde.implementation == undefined) {
            throw new Error("The provided PwDE does not contain an implementation section, which is required for the conversion to an OSCAL SSP.");
        }

        let attachements: Vinyl[] = [];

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
                        source: profile.profile.uuid,
                        description: `Implementation report of controls set out in profile ${profile.profile.metadata.title} (UUID: ${profile.profile.uuid})`,
                        implementedRequirements: createControlReport(pwde.uuid, pwde.implementation?.controls, attachements)
                    }]

                }]

            }
        }

        return { component: component, attachements: attachements };
    }
}