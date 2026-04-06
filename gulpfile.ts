import { task, src, dest, series, type TaskFunctionCallback } from "gulp";
import Vinyl from 'vinyl';

import { obj } from 'through2';

import zip from 'gulp-zip';
import rename from 'gulp-rename';

import { exec } from "child_process"
import { JSONSchemaInput, FetchingJSONSchemaStore, InputData, quicktype } from 'quicktype-core';

import { Duplex } from "node:stream";
import os from "os";

import { readFileSync, rm } from "node:fs";
import { execSync } from "node:child_process";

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
const profilesDir = controlsDir + "profiles/";
const siteDir = buildDir + "site/";
const pdfDir = buildDir + "pdf/";
const exportDir = buildDir + "export/"



const ENCODING = "utf-8"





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

        id: "tr03183-profile",
        version: "1.1.0",
        path: `${schemaDir}/tr03183_profile_v1.1.0.json`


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
    }

]




task("clean", (cb) => {

    return rm(buildDir, { recursive: true, force: true }, cb);


})

task("generate-model", (cb: TaskFunctionCallback) => {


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

    return schemaStream.pipe(generatorStream).pipe(dest(`modules/utils/dist/generated/`))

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


            let results = await import("tr-03183-1-utils").then(e => e.buildControls(files, { "oscalDir": oscalDir })) as Vinyl[];

            results.forEach(e => this.push(e));

            cb();

        }
    );

    return srcStream.pipe(transformStream).pipe(dest(resourcesDir)).pipe(dest("."));
})

task("build-profiles", (cb: Function) => {
    let srcStream: NodeJS.ReadWriteStream = src(resourcesDir + ymlDir + "*.yml", { encoding: false });
    let profileStream: NodeJS.ReadWriteStream = src(resourcesDir + profilesDir + "*.yml", { encoding: false });

    let controls: Vinyl[] = [];
    let profiles: Vinyl[] = [];
    let transformStream: NodeJS.ReadWriteStream = obj(
        function (file: Vinyl, encoding: String, cb: Function) {
            file.base = resourcesDir;
            let ymlPath = new Vinyl({ path: resourcesDir + ymlDir, base: resourcesDir })
            let profilesPath = new Vinyl({ path: resourcesDir + profilesDir, base: resourcesDir })


            if (file.relative.startsWith(ymlPath.relative)) {
                controls.push(file);

            }
            if (file.relative.startsWith(profilesPath.relative)) {
                profiles.push(file);
            }
            cb();
        },
        async function (cb: Function) {


            let results = await import("tr-03183-1-utils").then(e => e.buildProfiles(controls, profiles, { "oscalDir": resourcesDir + oscalDir, "controlsDir": resourcesDir + controlsDir, "profilesDir": resourcesDir + profilesDir })) as Vinyl[];

            results.forEach(e => this.push(e));

            cb();

            cb();

        }
    );

    return srcStream.pipe(profileStream).pipe(transformStream).pipe(dest(resourcesDir)).pipe(dest("."));
})

task("export-profiles", series(
    cb => src(resourcesDir + profilesDir + "/**", { encoding: false, base: resourcesDir + profilesDir }).pipe(zip('profiles.zip')).pipe(dest(exportDir)),
));

task("export", series(
    cb => src(resourcesDir + controlsDir + "/**", { encoding: false, base: resourcesDir }).pipe(zip('controls.zip')).pipe(dest(exportDir)),
    cb => src(siteDir + "/**", { encoding: false, base: siteDir }).pipe(zip('site.zip')).pipe(dest(exportDir)),
    cb => src(pdfDir + "/*.pdf", { encoding: false }).pipe(dest(exportDir))
));


task("build-pdf", (cb: Function) => {

    let transformStream: NodeJS.ReadWriteStream = obj(
        async function (file: Vinyl, encoding: String, cb: Function) {


            this.push(await import("tr-03183-1-utils").then(e => e.printPdf(file)));

            cb();
        }
    );


    return src(siteDir + "/*.html", { encoding: false }).pipe(transformStream).pipe(dest(pdfDir));
})

task("build-utils",
    (cb: Function) => {

        let execStream: NodeJS.ReadWriteStream = obj(
            async function (file: Vinyl, encoding: String, cb: Function) {

                let result = execSync("npm run build-utils");

                console.log(result.toString());
                this.push(file);
                cb();
            });
        return src(".").pipe(execStream);
    }
);


task("copy-resources",
    (cb: Function) => {
        let pages: NodeJS.ReadWriteStream = src("./*.adoc", { encoding: false });
        let docinfo: NodeJS.ReadWriteStream = src("./docinfo/*.html", { encoding: false });
        let profiles: NodeJS.ReadWriteStream = src(profilesDir + "/*.yml", { encoding: false, base: "./" });
        let images: NodeJS.ReadWriteStream = src([imagesDir + "/*.png", imagesDir + "/*.jpg"], { encoding: false, base: "./" });
        let controls: NodeJS.ReadWriteStream = src(ymlDir + "/*.yml", { encoding: false, base: "./" });
        let styles: NodeJS.ReadWriteStream = src(stylesDir + "/*.css", { encoding: false, base: "./" });
        let fonts: NodeJS.ReadWriteStream = src([fontsDir + "/*.woff", fontsDir + "/*.woff2", fontsDir + "/*.ttf"], { encoding: false, base: "./" });
        let schema: NodeJS.ReadWriteStream = src(schemaDir + "/*.json", { encoding: false, base: "./" });

        return pages.pipe(docinfo).pipe(images).pipe(controls).pipe(profiles).pipe(styles).pipe(fonts).pipe(schema).pipe(dest(resourcesDir));
    }

)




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

        await import("tr-03183-1-utils").then(e => e.registerOSCALInclude(registry));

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


task("build", series("clean", "generate-model", "build-utils"));
task("profiles", series("build", "copy-resources", "build-profiles", "export-profiles"));
task("export", series("build", "copy-resources", "build-controls", "build-site", "build-pdf", "export"));
task("default", series("export"));


