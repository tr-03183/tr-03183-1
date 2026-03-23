import { task, src, dest, series, type TaskFunctionCallback } from "gulp";
import Vinyl from 'vinyl';

import { obj } from 'through2';

import zip from 'gulp-zip';
import rename from 'gulp-rename';
import ts from 'gulp-typescript';
import yaml from 'js-yaml';
import { Ajv2020, AnySchema, JSONSchemaType, Schema } from 'ajv/dist/2020.js';
import { read, stream, write } from 'xlsx-js-style';
import { exec } from 'gulp-exec';
import { JSONSchemaInput, FetchingJSONSchemaStore, InputData, quicktype } from 'quicktype-core'
import { registerOSCALInclude } from "./src/oscal";
import { printPdf } from "./src/pdf";
import { Catalog as CatalogInternal } from "model/internal/catalog";
import { ControlGroup as ControlGroupInternal } from "model/internal/controlGroup";


import { Duplex } from "node:stream";
import os from "os";



import { readFileSync, rm, writeFileSync } from "node:fs";

const controlsDir = "controls/";
const oscalDir = controlsDir + "oscal/";
const mappingDir = controlsDir + "mapping/";
const schemaDir = controlsDir + "schema/";
const ymlDir = controlsDir + "yml/";
const imagesDir = "images/";
const stylesDir = "stylesheets/";
const fontsDir = "fonts/";
const importDir = controlsDir + "import/"
const buildDir = "./dist/";
const resourcesDir = buildDir + "resources/";
const htmlDir = buildDir + "html/";
const siteDir = buildDir + "site/";
const pdfDir = buildDir + "pdf/";
const exportDir = buildDir + "export/"

const ENCODING = "utf-8"


const tsProject = ts.createProject("tsconfig.json");



interface Document {
    id: string;
    document: string;
}

const documents: Document[] = [
    {
        id: "00_tr-03183-1",
        document: "TR-03183-1"


    },
    {
        id: "00_tr-03183-1_framework",
        document: "TR-03183-1_Framework"


    }
]



interface ControlSchema {
    version: string;
    path: string;
}

const schemas: ControlSchema[] = [

    {
        version: "1.0.0",
        path: `${schemaDir}/tr03183_controls_v1.0.0.json`


    },
    {
        version: "1.1.0",
        path: `${schemaDir}/tr03183_controls_v1.1.0.json`


    },
    {
        version: "oscal-catalog",
        path: `${schemaDir}/oscal_catalog_schema.json`
    },
    {
        version: "oscal-mapping",
        path: `${schemaDir}/oscal_mapping_schema.json`
    }

]




task("clean", (cb) => {

    return rm(buildDir, { recursive: true, force: true }, cb);


})

task("generate-model", (cb: TaskFunctionCallback) => {


    const schemaStream = Duplex.from(schemas);

    let generatorStream = obj(async function (schema: ControlSchema, encoding: String, cb: Function) {

        const schemaInput = new JSONSchemaInput(new FetchingJSONSchemaStore());

        let schemaData = readFileSync(schema.path, { encoding: `${ENCODING}` });

        await schemaInput.addSource({ name: `CONTROLS_${schema.version.toUpperCase()}`, schema: schemaData });

        const inputData = new InputData();
        inputData.addInput(schemaInput);

        let result = await quicktype({
            inputData,
            lang: "ts",
            rendererOptions: { "nice-property-names": true }
        })

        const file = new Vinyl({
            path: `./model/v${schema.version}/model.ts`,
            contents: Buffer.from(result.lines.join(os.EOL), ENCODING)
        });

        this.push(file);
        cb()


    }
    )

    return schemaStream.pipe(generatorStream).pipe(dest(`${buildDir}/generated/src`))

})

task("build-controls", (cb: Function) => {
    let srcStream: NodeJS.ReadWriteStream = src(resourcesDir + ymlDir + "*.yml", { encoding: false });

    let files: Vinyl[] = [];
    let transformStream: NodeJS.ReadWriteStream = obj(
        function (file: Vinyl, encoding: String, cb: Function) {
            files.push(file);
            cb();
        },
        async function (cb: Function) {


            files.forEach((file: Vinyl) => {

                let content = file.contents?.toString(ENCODING)
                if (content == undefined) {
                    throw new Error("Can't read file: " + file.path);
                }

                let catalogV1: any = yaml.load(content);

                if (catalogV1.catalog !== undefined) {
                    let catalog: CatalogInternal = CatalogInternal.fromV1(catalogV1.catalog, file.base);

                    let warnings: Array<string> = validateOSCAL(catalog);
                    warnings.forEach(warning => console.warn("OSCAL Validation Warning: " + warning));



                    let oscalFile: Vinyl = new Vinyl({
                        path: oscalDir + catalog.id + ".json",
                        contents: Buffer.from(catalog.toOSCALJson(), ENCODING)
                    });

                    this.push(oscalFile);


                    if (catalog.mapping !== undefined) {
                        let mappingFile: Vinyl = new Vinyl({
                            path: oscalDir + catalog.id + "_Mapping.json",
                            contents: Buffer.from(catalog.toMappingJson(), ENCODING)
                        });

                        this.push(mappingFile);

                    }


                    catalog.groups?.forEach((group) => {

                        let asciidocFile: Vinyl = new Vinyl({
                            path: controlsDir + "./asciidoc/" + catalog.id + "/Controls_" + group.id.replace(/\s+/, "") + ".adoc",
                            contents: Buffer.from(group.toAsciiDoc(), ENCODING)
                        });
                        this.push(asciidocFile)
                    });


                    catalog.groups.forEach((group) => {

                        let jsonFile: Vinyl = new Vinyl({
                            path: controlsDir + "./xlsx/" + catalog.id + "/Controls_" + group.id.replace(/\s+/, "") + ".xlsx",
                            contents: write(group.toExcel(), { type: "buffer" })
                        });
                        this.push(jsonFile)
                    });



                }
            });



            cb();

        }
    );

    return srcStream.pipe(transformStream).pipe(dest(resourcesDir)).pipe(dest("."));
})


task("format-controls", (cb: Function) => {
    let srcStream: NodeJS.ReadWriteStream = src(ymlDir + "*.yml", { encoding: false });

    let files: Vinyl[] = [];
    let transformStream: NodeJS.ReadWriteStream = obj(
        function (file: Vinyl, encoding: String, cb: Function) {


            let content = file.contents?.toString(ENCODING)
            if (content == undefined) {
                throw new Error("Can't read file: " + file.path);
            }

            let data: any = yaml.load(content);

            let version = data.schemaVersion;

            if (version == "1.0.0") {

                let schema = schemas.find(e => e.version == "1.0.0");
                if (schema == undefined) {
                    throw new Error("Schema for version 1.0.0 not found.");
                }

                let schemaData = readFileSync(schema.path, { encoding: `${ENCODING}` });

                const schemaJSON: JSONSchemaType<any> = JSON.parse(schemaData);
                let validator = new Ajv2020().compile(schemaJSON);
                console.log("Validating file: " + file.path);
                if (!validator(data)) {
                    console.error(`Validation errors in file ${file.path}:`);
                    console.error(validator.errors);
                    throw new Error(`Validation failed for file ${file.path}.`);
                }

                let CONTROLSV100 = require("model/v1.0.0/controls");

                console.log("Parsing file: " + file.path);
                //FIXME: Ugly workaround for js-yaml not supporting conversion from object directly
                let dataStr = JSON.stringify(data);
                let catalog = CONTROLSV100.Convert.toControls100(dataStr);


                let preamble = "# yaml-language-server: $schema=../schema/tr03183_controls_v1.0.0.json"

                let order = ["id", "title", "type", "general", "input", "statements", "output", "documentation", "cra"]


                let sortKeys = function (a: string, b: string): number {
                    let indexA = order.findIndex(e => e == `${a}`);
                    let indexB = order.findIndex(e => e == `${b}`);
                    if (indexA < 0) {
                        indexA = Number.MAX_VALUE;
                    }
                    if (indexB < 0) {
                        indexB = Number.MAX_VALUE;
                    }
                    return indexA - indexB;


                }

                if (catalog.controlGroup == undefined) {
                    catalog.catalog?.groups?.forEach((group: any) => {
                        let newPath = "Controls_" + group.title.replace(/\s+/g, "") + ".yml";
                        group.controls?.filter((control: any) => control.type == undefined).forEach((control: any) => control.type = CONTROLSV100.Type.Control);
                        group.subgroups?.forEach((subgroup: any) => subgroup.controls?.filter((control: any) => control.type == undefined).forEach((control: any) => control.type = CONTROLSV100.Type.Control));

                        console.log("Writing file: " + newPath);
                        this.push(new Vinyl({
                            path: newPath,
                            contents: Buffer.from(preamble + os.EOL + yaml.dump({ schemaVersion: "1.0.0", controlGroup: group }, {
                                sortKeys: sortKeys
                            }))
                        }));

                    });
                } else {
                    let newPath = "Controls_" + catalog.controlGroup?.title?.replace(/\s+/g, "") + ".yml";
                    catalog.controlGroup?.controls?.filter((control: any) => control.type == undefined).forEach((control: any) => control.type = CONTROLSV100.Type.Control);
                    catalog.controlGroup?.subgroups?.forEach((subgroup: any) => subgroup.controls?.filter((control: any) => control.type == undefined).forEach((control: any) => control.type = CONTROLSV100.Type.Control));
                    console.log("Writing file: " + newPath);
                    this.push(new Vinyl({
                        path: newPath,
                        contents: Buffer.from(preamble + os.EOL + yaml.dump({ schemaVersion: "1.0.0", controlGroup: catalog.controlGroup }, {
                            sortKeys: sortKeys
                        }))
                    }));
                }


            } else {
                throw new Error(`Unsupported schema version: ${version} in file ${file.path}.`);
            }


            cb()


        });

    return srcStream.pipe(transformStream).pipe(dest(ymlDir));
})


task("export", series(
    cb => src(resourcesDir + controlsDir + "/**", { encoding: false, base: resourcesDir }).pipe(zip('controls.zip')).pipe(dest(exportDir)),
    cb => src(siteDir + "/**", { encoding: false, base: siteDir }).pipe(zip('site.zip')).pipe(dest(exportDir)),
    cb => src(pdfDir + "/*.pdf", { encoding: false }).pipe(dest(exportDir))
));




task("build-pdf", (cb: Function) => {

    let transformStream: NodeJS.ReadWriteStream = obj(
        async function (file: Vinyl, encoding: String, cb: Function) {


            this.push(await printPdf(file));

            cb();
        }
    );


    return src(siteDir + "/*.html", { encoding: false }).pipe(transformStream).pipe(dest(pdfDir));
})

task("compile",
    (cb: Function) => {
        return tsProject.src().pipe(tsProject()).js.pipe(dest("dist"));
    }
);


task("copy-resources",
    (cb: Function) => {
        let pages: NodeJS.ReadWriteStream = src("./*.adoc", { encoding: false });
        let docinfo: NodeJS.ReadWriteStream = src("./docinfo/*.html", { encoding: false });
        let images: NodeJS.ReadWriteStream = src([imagesDir + "/*.png", imagesDir + "/*.jpg"], { encoding: false, base: "./" });
        let controls: NodeJS.ReadWriteStream = src(ymlDir + "/*.yml", { encoding: false, base: "./" });
        let styles: NodeJS.ReadWriteStream = src(stylesDir + "/*.css", { encoding: false, base: "./" });
        let fonts: NodeJS.ReadWriteStream = src([fontsDir + "/*.woff", fontsDir + "/*.woff2", fontsDir + "/*.ttf"], { encoding: false, base: "./" });
        let schema: NodeJS.ReadWriteStream = src(schemaDir + "/*.json", { encoding: false, base: "./" });

        return pages.pipe(docinfo).pipe(images).pipe(controls).pipe(styles).pipe(fonts).pipe(schema).pipe(dest(resourcesDir));
    }

)

task("build-word", (cb: Function) => {



    const options = {
        continueOnError: false, // default = false, true means don't emit error event
        pipeStdout: false, // default = false, true means stdout is written to file.contents
    };
    const reportOptions = {
        err: true, // default = true, false means don't write err
        stderr: true, // default = true, false means don't write stderr
        stdout: true // default = true, false means don't write stdout
    };

    let srcStream: NodeJS.ReadWriteStream = src(htmlDir + "/*.html", { encoding: false });

    let command: string = `pandoc -f html -t docx `
    console.info(command);


    return srcStream.pipe(exec((file: Vinyl) => `${command} -o "${buildDir + file.stem}_${new Date().toISOString().substring(0, 10)}.docx" ${file.path}`, options));


})




function createHTMLTransfomer(): Duplex {
    let transform: Duplex = obj(async function (file, encoding, callback) {

        let options: any = {}
        let attributes: any = {}

        // do whatever necessary to process the file
        if (file.isNull()) {
            callback(null, file)
            return
        }

        // Ugly fix for dynamic import of asciidoctor
        let asciidoctor: any = (await import('asciidoctor'));
        let proc = asciidoctor.default();

        let registry = proc.Extensions.create();

        registerOSCALInclude(registry)

        options.base_dir = resourcesDir
        options.extension = ".html"
        options.safe = 'safe'
        options.doctype = 'book'
        options.attributes = ['showtitle']
        options.backend = 'xhtml5'
        options.extension_registry = registry
        options.standalone = true

        attributes.stylesdir = 'stylesheets/'
        attributes.stylesheet = 'styles.css'
        attributes.webfonts = undefined
        attributes.linkcss = true
        attributes.docinfo = 'shared'
        options.attributes = attributes



        let data: any = proc.convert(file.contents.toString(),
            options)

        file.contents = Buffer.from(data)

        callback(null, file)
    }, function (callback) {
        callback()
    })
    return transform;
}

task("build-site",
    (cb: Function) => {
        let adoc = src(documents.map(e => resourcesDir + e.id + ".adoc"));

        let html: NodeJS.ReadWriteStream = adoc.pipe(createHTMLTransfomer()).pipe(
            rename(
                (path: any) => {
                    path.basename = getDocument(path).document;
                    path.extname = ".html";
                }
            )).pipe(dest(siteDir));
        let images: NodeJS.ReadWriteStream = src([resourcesDir + imagesDir + "/*.png", resourcesDir + imagesDir + "/*.jpg"], { encoding: false, base: resourcesDir });
        let styles: NodeJS.ReadWriteStream = src(resourcesDir + stylesDir + "/*.css", { encoding: false, base: resourcesDir });
        let fonts: NodeJS.ReadWriteStream = src([resourcesDir + fontsDir + "/*.woff", resourcesDir + fontsDir + "/*.woff2"], { encoding: false, base: resourcesDir });
        let pagedjs: NodeJS.ReadWriteStream = src("./node_modules/tslib/tslib.js", { encoding: false, base: "./node_modules" });
        let tslib: NodeJS.ReadWriteStream = src("./node_modules/pagedjs/dist/paged.polyfill.js", { encoding: false, base: "./node_modules" });

        return html.pipe(pagedjs).pipe(tslib).pipe(images).pipe(styles).pipe(fonts).pipe(dest(siteDir));
    }


)

task("deploy-site", series(
    (cb: Function) => {
        let adoc = src(documents.map(e => resourcesDir + e.id + ".adoc"));

        let html: NodeJS.ReadWriteStream = adoc.pipe(createHTMLTransfomer()).pipe(
            rename(
                (path: rename.ParsedPath) => {
                    const document = getDocument(path);

                    path.basename = document.document;
                    path.extname = ".html";
                }
            )).pipe(dest(siteDir));
        let images: NodeJS.ReadWriteStream = src([resourcesDir + imagesDir + "/*.png", resourcesDir + imagesDir + "/*.jpg"], { encoding: false, base: resourcesDir });
        let styles: NodeJS.ReadWriteStream = src(resourcesDir + stylesDir + "/*.css", { encoding: false, base: resourcesDir });
        let fonts: NodeJS.ReadWriteStream = src([resourcesDir + fontsDir + "/*.woff", resourcesDir + fontsDir + "/*.woff2"], { encoding: false, base: resourcesDir });
        return html.pipe(images).pipe(styles).pipe(fonts).pipe(dest(siteDir));
    }


));


function getDocument(path: rename.ParsedPath) {
    const document = documents.find((e: any) => e.id == path.basename);
    if (document == undefined) {
        throw new Error(`Document mapping not found for ${path.basename}`);
    }
    return document;
}

function validateOSCAL(catalog: CatalogInternal): Array<string> {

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

task("import-xlsx", (cb: Function) => {

    let transformStream: NodeJS.ReadWriteStream = obj(
        async function (file: Vinyl, encoding: String, cb: Function) {

            let group = ControlGroupInternal.fromExcel(read(file.contents, { type: "buffer" }));

            let ymlFile: Vinyl = new Vinyl({
                path: ymlDir + "./Controls_" + group.id.replace(/\s+/g, "") + ".yml",
                contents: Buffer.from(yaml.dump(group, { sortKeys: true }), ENCODING)
            });


            this.push(ymlFile);

            cb();
        }
    );


    return src(importDir + "/*.xlsx", { encoding: false }).pipe(transformStream).pipe(dest("."));
})

task("import", series("import-xlsx"));
task("build", series("clean", "generate-model", "compile"));
task("export", series("build", "copy-resources", "build-controls", "build-site", "build-pdf", "export"));
task("format", series("format-controls"));
task("default", series("export"));


