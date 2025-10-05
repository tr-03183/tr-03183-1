import { TaskFunctionCallback, task, src, dest, series } from "gulp";
import { PDFDocument, PDFPage } from 'pdf-lib'

import * as DelUtil from "del";
import { obj } from 'through2';
import * as Vinyl from 'vinyl';
import zip from 'gulp-zip';
import * as rename from 'gulp-rename';
import * as Xlsx from 'xlsx-js-style';
import * as asciidoctor from '@asciidoctor/core';
import * as exec from 'gulp-exec';
import * as includeOSCAL from "asciidoctor-oscal";
import * as puppeteer from 'puppeteer';
import * as catalogue_metadata from "./controls/catalog-metadata.json";
import * as backmatter from "./controls/catalog-backmatter.json";
import { readFile, readFileSync } from 'node:fs'

import * as ejs from "ejs";
import File = require("vinyl");
import { Duplex } from "node:stream";

let controlsDir = "controls/";
let xlsxDir = controlsDir + "xlsx/";
let oscalDir = controlsDir + "oscal/";
let imagesDir = "images/";
let stylesDir = "stylesheets/";
let fontsDir = "fonts/";
let xlsx = xlsxDir + "*.xlsx";
let buildDir = "./build/";
let sourcesDir = buildDir + "sources/";
let htmlDir = buildDir + "html/";
let siteDir = buildDir + "site/";
let pdfDir = buildDir + "pdf/";

const author = "Federal Office for Information Security (BSI)";


let documents = [
    {
        id: "00_tr-03183-1",
        document: "TR-03183-1"


    },
    {
        id: "00_tr-03183-1_complete",
        document: "TR-03183-1_Complete"


    }
]



let xlsx_headers = [
    "ID",
    "Title",
    "Type",
    "General",
    "Risk Scenario",
    "Assets",
    "Environment - Access Restrictions",
    "Environment - Interface Restrictions",
    "Environment - User Capabilities",
    "Target",
    "Input",
    "Control",
    "Output",
    "Assessment Guidance",
    "Implementation Guidance",
    "CRA",
    "Documentation",
    "Related",
    "Enhancements",
    "Dependencies",
    "Remarks"
]


class Catalog {

    constructor(id: string = "", title: string = "", uuid: string = "", version: string = "") {
        this.id = id;
        this.title = title;
        this.uuid = uuid;
        this.version = version;
        this.groups = [];

    }



    id: string;
    title: string;
    uuid: string;
    version: string;
    groups: Group[];
    backmatter: any;
}


class Group {
    id: string;
    title: string;
    controls: any[];
}


task("clean", (cb: TaskFunctionCallback) => {
    DelUtil.deleteAsync("tex2pdf*");
    return DelUtil.deleteAsync(buildDir);
})

task("generate-controls", (cb: Function) => {
    let srcStream: NodeJS.ReadWriteStream = src(xlsx, { encoding: false });

    let files = [];
    let transformStream: NodeJS.ReadWriteStream = obj(
        function (file: Vinyl.BufferFile, encoding: String, cb: Function) {
            files.push(file);
            cb();
        },
        function (cb: Function) {

            let catalog: Catalog = new Catalog(catalogue_metadata.id, catalogue_metadata.title, catalogue_metadata.uuid, catalogue_metadata.version);

            files.forEach((file) => {

                console.info("Processing File: " + file.basename);
                if (!file.basename.startsWith("~$")) {


                    let workbook: any = {};
                    let xlsx: Xlsx.WorkBook = Xlsx.read(file.contents);
                    xlsx.SheetNames.forEach((sheet) => {
                        let json: any = Xlsx.utils.sheet_to_json(xlsx.Sheets[sheet]);
                        workbook[sheet] = json;
                    });

                    let metadata: any = workbook["Metadata"];
                    if (metadata == undefined) {
                        throw new Error("No metadata-sheet");
                    }

                    let controls: any = workbook["Controls"];

                    let group: Group = new Group();
                    group.id = metadata[0].ID
                    group.title = metadata[0].Title
                    group.controls = controls;
                    catalog.groups.push(group);
                }

            });

            catalog.backmatter = backmatter;

            const encoder = new TextEncoder();

            let oscalFile: Vinyl;



            ejs.renderFile("./templates/json2oscal.ejs", catalog, {}, function (err, str) {

                if (err != undefined) {
                    throw new Error(err);
                }

                let oscal: any = JSON.parse(str);

                let warnings: Array<string> = validateIDs(oscal);

                warnings.forEach(warning => console.warn("OSCAL Validation Warning: " + warning));



                oscalFile = new Vinyl({
                    path: catalogue_metadata.id + ".json",
                    contents: Buffer.from(encoder.encode(JSON.stringify(oscal, null, 2)))
                });

            });

            this.push(oscalFile);
            cb();

        }
    );

    return srcStream.pipe(transformStream).pipe(dest(oscalDir));
})


task("zip-controls", (cb: Function) => {
    let xlsxStream: NodeJS.ReadWriteStream = src(xlsxDir + "/**", { encoding: false });
    let oscalStream: NodeJS.ReadWriteStream = src(oscalDir + "/**", { encoding: false });

    return xlsxStream.pipe(oscalStream).pipe(zip('controls.zip')).pipe(dest(buildDir));
})

task("copy-resources",
    (cb: Function) => {
        let pages: NodeJS.ReadWriteStream = src("./*.adoc", { encoding: false });
        let docinfo: NodeJS.ReadWriteStream = src("./docinfo/*.html", { encoding: false });
        let images: NodeJS.ReadWriteStream = src([imagesDir + "/*.png", imagesDir + "/*.jpg"], { encoding: false, base: "./" });
        let oscal: NodeJS.ReadWriteStream = src(oscalDir + "/*.json", { encoding: false, base: "./" });
        let styles: NodeJS.ReadWriteStream = src(stylesDir + "/*.css", { encoding: false, base: "./" });
        let fonts: NodeJS.ReadWriteStream = src([fontsDir + "/*.woff", fontsDir + "/*.woff2"], { encoding: false, base: "./" });

        return pages.pipe(docinfo).pipe(images).pipe(oscal).pipe(styles).pipe(fonts).pipe(dest(sourcesDir));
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

    return srcStream.pipe(exec(file => `${command} -o "${buildDir + file.stem}_${new Date().toISOString().substring(0, 10)}.docx" ${file.path}`, options));


})


function createHTMLTransfomer(): Duplex {
    let transform: Duplex = obj(function (file, encoding, callback) {

        let options: any = {}
        let attributes: any = {}

        // do whatever necessary to process the file
        if (file.isNull()) {
            callback(null, file)
            return
        }

        let registry = asciidoctor.default().Extensions.create();
        includeOSCAL.register(registry)

        options.base_dir = sourcesDir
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



        // just pipe data next, or just do nothing to process file later in flushFunction
        // never forget callback to indicate that the file has been processed.
        let data: any = asciidoctor.default().convert(file.contents.toString(),
            options)

        file.contents = Buffer.from(data)

        callback(null, file)
    }, function (callback) {
        // just pipe data next, just callback to indicate that the stream's over
        // this.push(something);
        callback()
    })
    return transform;
}

task("build-site",
    (cb: Function) => {
        let adoc = src(documents.map(e => sourcesDir + e.id + ".adoc"));

        let html: NodeJS.ReadWriteStream = adoc.pipe(createHTMLTransfomer()).pipe(
            rename(
                path => {
                    path.basename = documents.find(e => e.id == path.basename).document;
                    path.extname = ".html";
                }
            )).pipe(dest(siteDir));
        let images: NodeJS.ReadWriteStream = src([sourcesDir + imagesDir + "/*.png", sourcesDir + imagesDir + "/*.jpg"], { encoding: false, base: sourcesDir });
        let styles: NodeJS.ReadWriteStream = src(sourcesDir + stylesDir + "/*.css", { encoding: false, base: sourcesDir });
        let fonts: NodeJS.ReadWriteStream = src([sourcesDir + fontsDir + "/*.woff", sourcesDir + fontsDir + "/*.woff2"], { encoding: false, base: sourcesDir });
        return html.pipe(images).pipe(styles).pipe(fonts).pipe(dest(siteDir));
    }


)

task("build-pdf",
    (cb: Function) => {
        let html: NodeJS.ReadWriteStream = src(siteDir + "/*.html", { encoding: false });


        let printSite = obj(async function (file: File, encoding, callback) {


            let options: any = {}

            if (file.isNull()) {
                callback(null, file)
                return
            }

            let pdfOptions: any = {
                preferCSSPageSize: true,
                outline: true
            }

            const browser = await puppeteer.launch();
            const page = await browser.newPage();
            await page.goto(file.path, {
                waitUntil: 'networkidle2',
            });

            let data: Uint8Array = await page.pdf(pdfOptions);

            browser.close();

            file.contents = Buffer.from(data);
            file.extname = ".pdf";

            callback(null, file)
        }, function (callback) {
            // just pipe data next, just callback to indicate that the stream's over
            // this.push(something);
            callback()
        })

        let addHeaderAndFooter = obj(async function (file: File, encoding, callback) {

            let options: any = {}

            if (file.isNull()) {
                callback(null, file)
                return
            }

            const input: Buffer<ArrayBuffer> = <Buffer<ArrayBuffer>>file.contents;

            const result: PDFDocument = await PDFDocument.load(input);
            result.setCreator("");
            result.setAuthor(author);

            let idx: number = 0;

            const coverPage: PDFPage = result.insertPage(idx++);
            let coverImage: Buffer<ArrayBuffer> = readFileSync(sourcesDir + imagesDir + "/CoverPage.png");
            coverPage.drawImage(await result.embedPng(coverImage), {
                x: 0,
                y: 0,
                width: coverPage.getWidth(),
                height: coverPage.getHeight()
            });

            /** const historyPage: PDFPage = pdfDoc.addPage() */
            const toc: PDFPage[] = [];
            toc.push(result.insertPage(idx++));
            toc.push(result.insertPage(idx++));

            const data: Uint8Array = await result.save();


            file.contents = Buffer.from(data);

            callback(null, file)
        }, function (callback) {
            // just pipe data next, just callback to indicate that the stream's over
            // this.push(something);
            callback()
        })



        return html.pipe(printSite).pipe(addHeaderAndFooter).pipe(dest(pdfDir));
    }


)


task("deploy-site", series(
    (cb: Function) => {
        let adoc = src(documents.map(e => sourcesDir + e.id + ".adoc"));

        let html: NodeJS.ReadWriteStream = adoc.pipe(createHTMLTransfomer()).pipe(
            rename(
                path => {
                    path.basename = documents.find(e => e.id == path.basename).document;
                    path.extname = ".html";
                }
            )).pipe(dest(siteDir));
        let images: NodeJS.ReadWriteStream = src([sourcesDir + imagesDir + "/*.png", sourcesDir + imagesDir + "/*.jpg"], { encoding: false, base: sourcesDir });
        let styles: NodeJS.ReadWriteStream = src(sourcesDir + stylesDir + "/*.css", { encoding: false, base: sourcesDir });
        let fonts: NodeJS.ReadWriteStream = src([sourcesDir + fontsDir + "/*.woff", sourcesDir + fontsDir + "/*.woff2"], { encoding: false, base: sourcesDir });
        return html.pipe(images).pipe(styles).pipe(fonts).pipe(dest(siteDir));
    }


));

function formatSheet(worksheet: Xlsx.WorkSheet) {
    const range = Xlsx.utils.decode_range(worksheet["!ref"] ?? "")
    const rowCount = range.e.r
    const columnCount = range.e.c

    worksheet["!autofilter"] = { ref: Xlsx.utils.encode_range({ c: 0, r: 0 }, { c: columnCount, r: 0 }) };
    worksheet["!cols"] = [];
    for (let i = 0; i <= columnCount; i++) {
        worksheet["!cols"].push({ wch: 30 })
    }

    // Add formatting by looping through data in sheet 
    for (let row = 0; row <= rowCount; row++) {
        for (let col = 0; col <= columnCount; col++) {
            const cellRef = Xlsx.utils.encode_cell({ r: row, c: col })

            if (worksheet[cellRef] != undefined) {
                // Add this format to every cell
                worksheet[cellRef].s = {
                    alignment: {
                        horizontal: "left",
                        wrapText: true,
                    },
                }

                // Format headers bold
                if (row === 0) {

                    worksheet[cellRef].s = {
                        //spreads in previous cell settings
                        ...worksheet[cellRef].s,
                        font: { bold: true, color: { rgb: "FFFFFF" } },
                        fill: { fgColor: { rgb: "5B9BD5" } }
                    }
                }
            }
        }

    }


}

function validateIDs(oscal: any): Array<string> {

    let results: Array<string> = [];

    let controlSet = new Set<string>();
    let groupSet = new Set<string>();

    oscal.catalog.groups.forEach(group => {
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


task("default", series(task("clean"), task("generate-controls"), task("copy-resources"), task("build-site"), task("build-pdf")));
task("export", series(task("default"), task("zip-controls"), task("build-word")));
