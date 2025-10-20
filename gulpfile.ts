import { TaskFunctionCallback, task, src, dest, series } from "gulp";
import { PDFDocument, PDFPage, PDFFont, rgb } from 'pdf-lib'
import * as Fontkit from '@pdf-lib/fontkit'


import * as DelUtil from "del";
import { obj } from 'through2';
import * as VinylFile from 'vinyl';
import zip from 'gulp-zip';
import * as rename from 'gulp-rename';
import * as Xlsx from 'xlsx';
import * as asciidoctor from '@asciidoctor/core';
import * as exec from 'gulp-exec';
import * as includeOSCAL from "asciidoctor-oscal";
import * as puppeteer from 'puppeteer';
import * as catalog_metadata from "./controls/catalog-metadata.json";
import * as backmatter from "./controls/catalog-backmatter.json";
import { readFileSync } from 'node:fs'

import { Duplex } from "node:stream";
import { title } from "node:process";

let controlsDir = "controls/";
let xlsxDir = controlsDir + "xlsx/";
let oscalDir = controlsDir + "oscal/";
let schemaDir = controlsDir + "schema/";
let imagesDir = "images/";
let stylesDir = "stylesheets/";
let fontsDir = "fonts/";
let xlsx = xlsxDir + "*.xlsx";
let buildDir = "./build/";
let sourcesDir = buildDir + "sources/";
let htmlDir = buildDir + "html/";
let siteDir = buildDir + "site/";
let pdfDir = buildDir + "pdf/";
let releaseDir: string = "release/"
let releaseDir: string = "release/"

const XLSX_SHEET_METADATA = "Metadata";
const XLSX_SHEET_CONTROLS = "Controls";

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

class Document {
    id: string;
    title: string;
    subtitle1: string;
    subtitle2: string;
    parttitle: string;
    author: string;
    version: string;
    date: string;
    state: string;

    file: VinylFile;
}


class Catalog {




    creator: string;
    title: string;
    uuid: string;
    version: string;
    groups: ControlGroup[] = [];
    backmatter: any;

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
        oscal.catalog.groups = this.groups.map(group => group.toOSCAL())
        oscal.catalog["back-matter"] = this.backmatter;

        return oscal;

    }

}


class ControlGroup {
    id: string;
    title: string;
    controls: Control[];

    toOSCAL(): any {
        let group: any = {}
        group.id = this.id;
        group.title = this.title;
        group.controls = this.controls.map(control => control.toOSCAL())
        return group;

    }

}

class Environment {
    accessRestrictions: string[];
    interfaceRestrictions: string[];
    userCapabilities: string[];
}

const REFERENCE_BACKMATTER_CRA = "#732b808a-c26b-401e-9dee-c654102cceb9";
class Control {
    id: string;
    title: string;
    type: string;
    general: string;
    scenario: string;
    assets: string[];
    environment: Environment;
    input: string;
    control: string;
    output: string;
    assessmentGuidance: string;
    implementationGuidance: string;
    cra: string[];
    documentation: string;
    related: string;
    enhancements: string;
    dependencies: string;
    remarks: string;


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



}

const separator = new RegExp('[,\\n]', 'g')

const XLSX_COL_ID = "ID";
const XLSX_COL_TITLE = "Title";
const XLSX_COL_TYPE = "Type";
const XLSX_COL_GENERAL = "General";
const XLSX_COL_SCENARIO = "Risk Scenario";
const XLSX_COL_ASSETS = "Assets";
const XLSX_COL_INPUT = "Input";
const XLSX_COL_CONTROL = "Control";
const XLSX_COL_OUTPUT = "Output";
const XLSX_COL_CRA = "CRA";
const XLSX_COL_DOCUMENTATION = "Documentation";
const XLSX_COL_RELATED = "Related";
const XLSX_COL_ENHANCEMENTS = "Enhancements";
const XLSX_COL_DEPENDENCIES = "Dependencies";
const XLSX_COL_REMARKS = "Remarks";
const XLSX_COL_ASSESSMENTGUIDANCE = "Assessment Guidance";
const XLSX_COL_IMPLEMENTATIONGUIDANCE = "Implementation Guidance";
const XLSX_COL_ENVIRONMENT_ACCESS = "Environment - Access Restrictions";
const XLSX_COL_ENVIRONMENT_INTERFACE = "Environment - Interface Restrictions";
const XLSX_COL_ENVIRONMENT_USER = "Environment - User Capabilities";

function createControl(xlsx: any): Control {

    let control: Control = new Control();
    control.environment = new Environment();

    for (const entry of Object.entries(xlsx)) {
        const key: string = entry[0];
        const value: string = entry[1].toString();

        switch (key) {
            case XLSX_COL_ID:
                control.id = value;
                break;
            case XLSX_COL_TITLE:
                control.title = value;
                break;
            case XLSX_COL_TYPE:
                control.type = value;
                break;
            case XLSX_COL_GENERAL:
                control.general = value;
                break;
            case XLSX_COL_INPUT:
                control.input = value;
                break;
            case XLSX_COL_CONTROL:
                control.control = value;
                break;
            case XLSX_COL_OUTPUT:
                control.output = value;
                break;
            case XLSX_COL_ASSESSMENTGUIDANCE:
                control.assessmentGuidance = value;
                break;
            case XLSX_COL_IMPLEMENTATIONGUIDANCE:
                control.implementationGuidance = value;
                break;
            case XLSX_COL_CRA:
                control.cra = parseList(value);
                break;
            case XLSX_COL_DOCUMENTATION:
                control.documentation = value;
                break;
            case XLSX_COL_RELATED:
                control.related = value;
                break;
            case XLSX_COL_ENHANCEMENTS:
                control.enhancements = value;
                break;
            case XLSX_COL_DEPENDENCIES:
                control.dependencies = value;
                break;
            case XLSX_COL_REMARKS:
                control.remarks = value;
                break;
            case XLSX_COL_SCENARIO:
                control.scenario = value;
                break;
            case XLSX_COL_ASSETS:
                control.assets = parseList(value);
                break;
            case XLSX_COL_ENVIRONMENT_ACCESS:
                control.environment.accessRestrictions = parseList(value);
                break;
            case XLSX_COL_ENVIRONMENT_INTERFACE:
                control.environment.interfaceRestrictions = parseList(value);
                break;
            case XLSX_COL_ENVIRONMENT_USER:
                control.environment.userCapabilities = parseList(value);
                break;
            default:
                console.warn("Unknown column found: " + key);
                break;
        }
    }


    return control;

    function parseList(value: string): string[] {
        return (value || "").split(separator).map((s: string) => s.trim()).filter((s: string) => s.length > 0);
    }
}


task("clean", (cb: TaskFunctionCallback) => {
    DelUtil.deleteAsync("tex2pdf*");
    return DelUtil.deleteAsync(buildDir);
})

task("generate-controls", (cb: Function) => {
    let srcStream: NodeJS.ReadWriteStream = src(sourcesDir + xlsx, { encoding: false });

    let files = [];
    let transformStream: NodeJS.ReadWriteStream = obj(
        function (file: VinylFile.BufferFile, encoding: String, cb: Function) {
            files.push(file);
            cb();
        },
        function (cb: Function) {

            let catalog: Catalog = createCatalog();

            files.forEach((file: VinylFile) => {

                if (!file.basename.startsWith("~$")) {
                    console.info("Processing File: " + file.path);


                    let xlsx: Xlsx.WorkBook = Xlsx.read(file.contents);

                    let currentGroup: ControlGroup;
                    let currentControls: Control[] = [];
                    xlsx.SheetNames.forEach((sheet: string) => {
                        let json: any = Xlsx.utils.sheet_to_json(xlsx.Sheets[sheet]);

                        if (sheet == XLSX_SHEET_METADATA) {
                            currentGroup = createGroup(json);
                            catalog.groups.push(currentGroup);
                        } else if (sheet == XLSX_SHEET_CONTROLS) {
                            json.forEach(controlsJson => { currentControls.push(createControl(controlsJson)) })
                        } else {
                            console.warn("Unknown sheet found: " + sheet);
                        }
                    });

                    if (currentGroup == undefined) {
                        throw new Error("No Metadata sheet found in " + file.basename);
                    }

                    currentGroup.controls = currentControls


                }

            });


            let warnings: Array<string> = validateIDs(catalog);
            warnings.forEach(warning => console.warn("OSCAL Validation Warning: " + warning));

            const encoder = new TextEncoder();

            let oscalFile: VinylFile = new VinylFile({
                path: catalog_metadata.id + ".json",
                contents: Buffer.from(encoder.encode(JSON.stringify(catalog.toOSCAL(), null, 2)))
            });


            this.push(oscalFile);
            cb();

        }
    );

    return srcStream.pipe(transformStream).pipe(dest(sourcesDir + oscalDir));
})


task("release-controls", (cb: Function) => {
    let xlsxStream: NodeJS.ReadWriteStream = src(sourcesDir + xlsxDir + "/**", { encoding: false, base: sourcesDir });
    let xlsxStream: NodeJS.ReadWriteStream = src(sourcesDir + xlsxDir + "/**", { encoding: false, base: sourcesDir });
    let oscalStream: NodeJS.ReadWriteStream = src(sourcesDir + oscalDir + "/**", { encoding: false, base: sourcesDir });
    let schemaStream: NodeJS.ReadWriteStream = src(sourcesDir + schemaDir + "/**", { encoding: false, base: sourcesDir });


    return xlsxStream.pipe(oscalStream).pipe(schemaStream).pipe(zip('controls.zip')).pipe(dest(releaseDir));
})

task("release-site", (cb: Function) => {
    let siteStream: NodeJS.ReadWriteStream = src(siteDir + "/**", { encoding: false, base: siteDir });
    let siteStream: NodeJS.ReadWriteStream = src(siteDir + "/**", { encoding: false, base: siteDir });

    return siteStream.pipe(zip('site.zip')).pipe(dest(releaseDir));
})

task("release-pdf", (cb: Function) => {

    return src(pdfDir + "/*.pdf", { encoding: false }).pipe(dest(releaseDir));
    return src(pdfDir + "/*.pdf", { encoding: false }).pipe(dest(releaseDir));
})

task("copy-sources",
    (cb: Function) => {
        let pages: NodeJS.ReadWriteStream = src("./*.adoc", { encoding: false });
        let docinfo: NodeJS.ReadWriteStream = src("./docinfo/*.html", { encoding: false });
        let images: NodeJS.ReadWriteStream = src([imagesDir + "/*.png", imagesDir + "/*.jpg"], { encoding: false, base: "./" });
        let oscal: NodeJS.ReadWriteStream = src(xlsxDir + "/*.xlsx", { encoding: false, base: "./" });
        let styles: NodeJS.ReadWriteStream = src(stylesDir + "/*.css", { encoding: false, base: "./" });
        let fonts: NodeJS.ReadWriteStream = src([fontsDir + "/*.woff", fontsDir + "/*.woff2", fontsDir + "/*.ttf"], { encoding: false, base: "./" });
        let schema: NodeJS.ReadWriteStream = src(schemaDir + "/*.json", { encoding: false, base: "./" });

        return pages.pipe(docinfo).pipe(images).pipe(oscal).pipe(styles).pipe(fonts).pipe(schema).pipe(dest(sourcesDir));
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


function createGroup(json: any): ControlGroup {
    let group: ControlGroup = new ControlGroup();
    group.id = json[0].ID;
    group.title = json[0].Title;
    return group;
}

function createCatalog(): Catalog {
    let catalog: Catalog = new Catalog();
    catalog.creator = catalog_metadata.creator;
    catalog.title = catalog_metadata.title;
    catalog.uuid = catalog_metadata.uuid;
    catalog.version = catalog_metadata.version;
    catalog.backmatter = backmatter;
    return catalog;
}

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


        let printSite = obj(async function (file: VinylFile, encoding: string, callback) {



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

            console.info("Printing: file:///" + file.path)

            await page.goto("file:///"+file.path, {
                waitUntil: 'networkidle2',
            });

            let doc: Document = new Document();


            doc.author = await page.$eval("head > meta[name='author']", element => element.content);
            doc.title = await page.$eval("head > meta[name='title']", element => element.content);
            doc.subtitle1 = await page.$eval("head > meta[name='subtitle-1']", element => element.content);
            doc.subtitle2 = await page.$eval("head > meta[name='subtitle-2']", element => element.content);
            doc.parttitle = await page.$eval("head > meta[name='parttitle']", element => element.content);
            doc.version = await page.$eval("head > meta[name='title']", element => element.content);
            doc.date = await page.$eval("head > meta[name='date']", element => element.content);
            doc.state = await page.$eval("head > meta[name='state']", element => element.content);

            let data: Uint8Array = await page.pdf(pdfOptions);

            browser.close();

            file.contents = Buffer.from(data);
            file.extname = ".pdf";

            doc.file = file;

            callback(null, doc)

        }, function (callback) {
            // just pipe data next, just callback to indicate that the stream's over
            // this.push(something);
            callback()
        })

        let addHeaderAndFooter = obj(async function (doc: Document, encoding, callback) {

            let options: any = {}

            let file: VinylFile = doc.file;

            if (file.isNull()) {
                callback(null, doc)
                return
            }

            const input: Buffer<ArrayBuffer> = <Buffer<ArrayBuffer>>file.contents;

            const result: PDFDocument = await PDFDocument.load(input);
            result.registerFontkit(Fontkit)

            const fontBytes: Uint8Array = readFileSync(sourcesDir + fontsDir + "./BundesSerifOffice-Regular.ttf");
            let font_serif: PDFFont = await result.embedFont(fontBytes)

            result.setCreator("");
            result.setAuthor(doc.author);
            result.setTitle(`${doc.title} - ${doc.subtitle1} ${doc.subtitle2}`);

            let idx: number = 0;

            const coverPage: PDFPage = result.insertPage(idx++);
            let coverImage: Buffer<ArrayBuffer> = readFileSync(sourcesDir + imagesDir + "/CoverPage.png");
            const { width, height } = coverPage.getSize()
            const fontSize_title: number = 30
            const fontSize_part: number = 24

            await coverPage.drawImage(await result.embedPng(coverImage), {
                x: 0,
                y: 0,
                width: width,
                height: height
            });

            let widthTitle: number = font_serif.widthOfTextAtSize(doc.title, fontSize_title);
            let widthSubtitle: number = font_serif.widthOfTextAtSize(doc.title, fontSize_title);


            const offset: number = 11;
            await coverPage.drawText(`${doc.title}:`,
                {
                    x: 40,
                    y: height - offset * fontSize_title,
                    size: fontSize_title,
                    font: font_serif
                });


            await coverPage.drawText(`${doc.subtitle1}\n${doc.subtitle2}`,
                {
                    x: 40,
                    y: height - (offset + 1.5) * fontSize_title,
                    size: fontSize_title,
                    lineHeight: fontSize_title * 1.2,
                    font: font_serif
                });
            await coverPage.drawText(doc.parttitle,
                {
                    x: 40,
                    y: height - (offset + 4.5) * fontSize_title,
                    size: fontSize_part,
                    font: font_serif
                });


            let indices: number[] = result.getPageIndices();

            let margin_y: number = 45;
            let margin_x: number = 65;

            indices.forEach((pageIdx: number) => {
                if (pageIdx != 0) {
                    const page: PDFPage = result.getPage(pageIdx);
                    page.drawLine({
                        start: { x: margin_x, y: margin_y },
                        end: { x: width - margin_x, y: margin_y },
                        thickness: 1,
                        color: rgb(0, 0, 0),
                        opacity: 1
                    });
                    page.drawLine({
                        start: { x: margin_x, y: height - margin_y },
                        end: { x: width - margin_x, y: height - margin_y },
                        thickness: 1,
                        color: rgb(0, 0, 0),
                        opacity: 1
                    });
                    page.drawText(author, {
                        x: margin_x,
                        y: margin_y - 12,
                        size: 8,
                        font: font_serif
                    });

                    const pageNumber: string = `${pageIdx}`;
                    page.drawText(pageNumber, {
                        x: width - margin_x - font_serif.widthOfTextAtSize(pageNumber, 8),
                        y: margin_y - 12,
                        size: 8,
                        font: font_serif
                    });

                    let headerTitle: string = `${doc.title} - ${doc.parttitle}`;
                    page.drawText(headerTitle, {
                        x: width - margin_x - font_serif.widthOfTextAtSize(headerTitle, 8),
                        y: height - margin_y + 4,
                        size: 8,
                        font: font_serif
                    });


                }
            });


            /** const historyPage: PDFPage = pdfDoc.addPage() 
            const toc: PDFPage[] = [];
            toc.push(result.insertPage(idx++));
            toc.push(result.insertPage(idx++));
            */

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


function validateIDs(catalog: Catalog): Array<string> {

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


task("default", series(task("clean"), task("copy-sources"), task("generate-controls"), task("build-site"), task("build-pdf")));
task("release", series(task("default"), task("release-site"), task("release-controls"), task("release-pdf")));
