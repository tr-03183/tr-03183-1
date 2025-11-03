import { task, src, dest, series, type TaskFunction, type TaskFunctionCallback } from "gulp";
import Vinyl from 'vinyl';



import { obj } from 'through2';

import zip from 'gulp-zip';
import rename from 'gulp-rename';
import ts from 'gulp-typescript';
import yaml from 'js-yaml';
import { type WorkBook, read, write } from 'xlsx-js-style';
import { exec } from 'gulp-exec';
import { registerOSCALInclude } from "./src/oscal";
import { printPdf } from "./src/pdf";
import catalog_metadata from "./controls/catalog-metadata.json";
import backmatter from "./controls/catalog-backmatter.json";


import Stream, { Duplex } from "node:stream";
import { Catalog } from "./src/model/catalog";
import { ControlGroup } from "./src/model/controlGroup";

let controlsDir = "controls/";
let oscalDir = controlsDir + "oscal/";
let schemaDir = controlsDir + "schema/";
let ymlDir = controlsDir + "yml/";
let imagesDir = "images/";
let stylesDir = "stylesheets/";
let fontsDir = "fonts/";
let importDir = controlsDir + "import/"
let buildDir = "./dist/";
let resourcesDir = buildDir + "resources/";
let htmlDir = buildDir + "html/";
let siteDir = buildDir + "site/";

let pdfDir = buildDir + "pdf/";
let exportDir = buildDir + "export/"


const author = "Federal Office for Information Security (BSI)";
var tsProject = ts.createProject("tsconfig.json");

let documents = [
    {
        id: "00_tr-03183-1",
        document: "TR-03183-1"


    },
    {
        id: "00_tr-03183-1_framework",
        document: "TR-03183-1_Framework"


    }
]






task("clean", async (cb: TaskFunctionCallback) => {
    let del = await import("del");
    del.deleteAsync("tex2pdf*");
    return del.deleteAsync(buildDir);
})

task("build-controls", (cb: Function) => {
    let srcStream: NodeJS.ReadWriteStream = src(resourcesDir + ymlDir + "*.yml", { encoding: false });

    let files: Vinyl[] = [];
    let transformStream: NodeJS.ReadWriteStream = obj(
        function (file: Vinyl, encoding: String, cb: Function) {
            files.push(file);
            cb();
        },
        function (cb: Function) {

            let catalog: Catalog = new Catalog();
            catalog.backmatter = backmatter;
            catalog.creator = catalog_metadata.creator;
            catalog.title = catalog_metadata.title;
            catalog.uuid = catalog_metadata.uuid;
            catalog.version = catalog_metadata.version;
            catalog.groups = [];

            files.forEach((file: Vinyl) => {

                let content = file.contents?.toString("utf-8")
                if (content == undefined) {
                    throw new Error("Can't read file: " + file.path);
                }

                catalog.groups.push(ControlGroup.fromObject(yaml.load(content)));

            });


            let warnings: Array<string> = validateOSCAL(catalog);
            warnings.forEach(warning => console.warn("OSCAL Validation Warning: " + warning));

            const encoder = new TextEncoder();

            let oscalFile: Vinyl = new Vinyl({
                path: oscalDir + catalog_metadata.id + ".json",
                contents: Buffer.from(encoder.encode(JSON.stringify(catalog.toOSCAL(), null, 2)))
            });


            this.push(oscalFile);


            catalog.groups.forEach((group) => {

                let asciidocFile: Vinyl = new Vinyl({
                    path: controlsDir + "./asciidoc/Controls_" + group.title.replace(/\s+/, "") + ".adoc",
                    contents: Buffer.from(encoder.encode(group.toAsciiDoc()))
                });
                this.push(asciidocFile)
            });


            catalog.groups.forEach((group) => {

                let jsonFile: Vinyl = new Vinyl({
                    path: controlsDir + "./xlsx/Controls_" + group.title.replace(/\s+/, "") + ".xlsx",
                    contents: write(group.toExcel(), { type: "buffer" })
                });
                this.push(jsonFile)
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


            let content = file.contents?.toString("utf-8")
            if (content == undefined) {
                throw new Error("Can't read file: " + file.path);
            }

            let group = ControlGroup.fromObject(yaml.load(content));

            group.controls?.forEach(control => {
                control.environment.accessRestrictions = control.environment.accessRestrictions?.map((s: string) => s.trim()).filter((s: string) => s.length > 0 && s !== "*").map((s: string) => s.charAt(0).toUpperCase() + s.substring(1));
                control.environment.interfaceRestrictions = control.environment.interfaceRestrictions?.map((s: string) => s.trim()).filter((s: string) => s.length > 0 && s !== "*").map((s: string) => s.charAt(0).toUpperCase() + s.substring(1));
                control.environment.userCapabilities = control.environment.userCapabilities?.map((s: string) => s.trim()).filter((s: string) => s.length > 0 && s !== "*").map((s: string) => s.charAt(0).toUpperCase() + s.substring(1));

            });



            file.contents = Buffer.from(yaml.dump(group, { sortKeys: true, }));

            cb(null, file)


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
                path => {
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

function validateOSCAL(catalog: Catalog): Array<string> {

    let results: Array<string> = [];

    let controlSet = new Set<string>();
    let groupSet = new Set<string>();

    catalog.groups.forEach(group => {
        if (groupSet.has(group.id)) {
            results.push(`Duplicate group ID found: ${group.id}`);
        } else {
            groupSet.add(group.id)
        }
        group.controls.forEach(control => {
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

            let group = ControlGroup.fromExcel(read(file.contents, { type: "buffer" }));

            let ymlFile: Vinyl = new Vinyl({
                path: ymlDir + "./Controls_" + group.title.replace(/\s+/g, "") + ".yml",
                contents: Buffer.from(yaml.dump(group, { sortKeys: true }), "utf-8")
            });
            this.push(ymlFile);

            cb();
        }
    );


    return src(importDir + "/*.xlsx", { encoding: false }).pipe(transformStream).pipe(dest("."));
})

task("import", series("import-xlsx"));
task("export", series("clean", "compile", "copy-resources", "build-controls", "build-site", "build-pdf", "export"));
task("format", series("format-controls"))
task("default", series("export"));


