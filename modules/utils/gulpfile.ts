import { task, dest, series, type TaskFunctionCallback, src } from "gulp";
import Vinyl from 'vinyl';

import { obj } from 'through2';

import { JSONSchemaInput, FetchingJSONSchemaStore, InputData, quicktype } from 'quicktype-core';

import { Duplex } from "node:stream";
import os from "os";

import { readFileSync, rm } from "node:fs";
import { execSync, spawn } from "node:child_process";

const schemaDir = "schema/";
const buildDir = "./dist/";
const generatedDir = "./generated/";


const ENCODING = "utf-8"





interface Document {
    id: string;
    document: string;
}




interface ModelSchema {
    id: string;
    version: string;
    path: string;
}

const schemas: ModelSchema[] = [

    {
        id: "tr03183-controls",
        version: "1.0.0",
        path: `${schemaDir}/tr03183_controls_v1.0.0.json`


    },
    {
        id: "tr03183-controls",
        version: "1.1.0",
        path: `${schemaDir}/tr03183_controls_v1.1.0.json`


    },
    {

        id: "tr03183-components",
        version: "1.1.0",
        path: `${schemaDir}/tr03183_components_v1.1.0.json`


    },
    {
        id: "oscal-catalog",
        version: "1.2.1",
        path: `${schemaDir}/oscal_catalog_schema.json`
    },
    {

        id: "oscal-component",
        version: "1.2.1",
        path: `${schemaDir}/oscal_component_schema.json`
    },
    {
        id: "oscal-mapping",
        version: "1.2.1",
        path: `${schemaDir}/oscal_mapping_schema.json`
    },
    {
        id: "oscal-ssp",
        version: "1.2.1",
        path: `${schemaDir}/oscal_ssp_schema.json`
    },
    {
        id: "oscal-profile",
        version: "1.2.1",
        path: `${schemaDir}/oscal_profile_schema.json`
    },
    {
        id: "oscal-assessment-results",
        version: "1.2.1",
        path: `${schemaDir}/oscal_assessment-results_schema.json`
    }
    ,
    {
        id: "oscal-assessment-plan",
        version: "1.2.1",
        path: `${schemaDir}/oscal_assessment-plan_schema.json`
    }
]




task("clean", (cb) => {

    return rm(buildDir, { recursive: true, force: true }, cb);


})

task("generate-model", () => {


    const schemaStream = Duplex.from(schemas);

    let generatorStream = obj(async function (schema: ModelSchema, encoding: String, cb: Function) {

        const schemaInput = new JSONSchemaInput(new FetchingJSONSchemaStore());

        let schemaData = readFileSync(schema.path, { encoding: `${ENCODING}` });

        await schemaInput.addSource({ name: `${schema.id.toUpperCase()}`, schema: schemaData });

        const inputData = new InputData();
        inputData.addInput(schemaInput);

        let result = await quicktype({
            inputData,
            lang: "ts",
            rendererOptions: { "nice-property-names": true }
        })

        const file = new Vinyl({
            path: `./${schema.id}/model_${schema.version}.ts`,
            contents: Buffer.from(result.lines.join(os.EOL), ENCODING)
        });

        this.push(file);
        cb()


    }
    )

    return schemaStream.pipe(generatorStream).pipe(dest(`${generatedDir}/model`))

})


task("build-module", () => {
    return src(".").pipe(execCommand("npx tsc && npx tsc-alias"));
})

function execCommand(command: string): NodeJS.ReadWriteStream {
    let execStream: NodeJS.ReadWriteStream = obj(
        async function (file: Vinyl, encoding: String, cb: Function) {
            let stream = this;
            let ps = spawn(command, { shell: true });
            ps.stdout.on('data', function (data) {

                console.log(data.toString());
            });

            ps.stderr.on('data', function (data) {
                console.error("Error: " + data.toString());
            });

            ps.on('close', function (code) {
                console.log(`Command: "${command}" exited with code ` + code?.toString());
                stream.push(file);
                cb();
            });


        });

    return execStream;
}



task("build", series("clean", "generate-model", "build-module"));
task("generate", series("generate-model"));
task("default", series("build"));


