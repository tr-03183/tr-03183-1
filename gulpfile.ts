import { TaskFunctionCallback, task, src, dest, series } from "gulp";
import * as Crypto from "crypto";

import * as DelUtil from "del";
import { obj } from 'through2';
import * as Vinyl from 'vinyl';
import zip from 'gulp-zip';
import * as rename from 'gulp-rename';
import * as Xlsx from 'xlsx-js-style';
import * as asciidoctor from '@asciidoctor/core';
import * as exec from 'gulp-exec';
import * as catalogue_metadata from "./controls/catalog-metadata.json";
import * as backmatter from "./controls/catalog-backmatter.json";
import * as includeOSCAL from "./.asciidoctor/lib/include-oscal.js";

import * as ejs from "ejs";
import { Console, group } from "console";

let controlsDir = "controls/";
let xlsxDir = controlsDir + "xlsx/";
let oscalDir = controlsDir + "oscal/";
let imagesDir = "images/";
let xlsx = xlsxDir + "*.xlsx";
let buildDir = "./build/";
let sourcesDir = buildDir + "sources/";
let siteDir = buildDir + "sites/";

let documents = [
    {
        id: "00_tr-03183-1",
        document: "TR-03183-1"


    },
    {
        id: "00_tr-03183-1_intro",
        document: "TR-03183-1_Intro"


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
    "Action",
    "CRA",
    "Documentation",
    "Related",
    "Enhancements",
    "Dependencies"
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

    var files = [];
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

task("copy-resources", series(
    (cb: Function) => {
        let images: NodeJS.ReadWriteStream = src([imagesDir + "/*.png",imagesDir + "/*.jpg"], { encoding: false });

        return images.pipe(dest(buildDir + "sources/images"));
    },
    (cb: Function) => {
        let pages: NodeJS.ReadWriteStream = src("./*.adoc", { encoding: false });

        return pages.pipe(dest(buildDir + "sources/"));
    },
    (cb: Function) => {
        let oscal: NodeJS.ReadWriteStream = src(oscalDir + "/*.json", { encoding: false });

        return oscal.pipe(dest(buildDir + "sources/" + oscalDir));
    }


)

)

task("build-documents", (cb: Function) => {



    var options = {
        continueOnError: false, // default = false, true means don't emit error event
        pipeStdout: false, // default = false, true means stdout is written to file.contents
    };
    var reportOptions = {
        err: true, // default = true, false means don't write err
        stderr: true, // default = true, false means don't write stderr
        stdout: true // default = true, false means don't write stdout
    };



    let srcStream: NodeJS.ReadWriteStream = src(siteDir + "/*.html", { encoding: false });

    let command: string = `pandoc -f html -t docx `
    console.info(command);

    return srcStream.pipe(exec(file => `${command} -o "${buildDir + file.stem}_${new Date().toISOString().substring(0, 10)}.docx" ${file.path}`, options));

    // return srcStream.pipe(asciidoctor({ backend: "docbook5" })).pipe(dest(buildDir)) ;

})



task("build-site", (cb: Function) => {

    let srcStream: NodeJS.ReadWriteStream = src(documents.map(e => sourcesDir + e.id + ".adoc"))

    var transform = obj(function (file, encoding, callback) {

        var options: any = {}
        // do whatever necessary to process the file
        if (file.isNull()) {
            callback(null, file)
            return
        }

        let registry = asciidoctor.default().Extensions.create();
        includeOSCAL.register(registry)

        // Set a base_dir if no one is given to resolve relative filenames
        // when using include::[]
        // see https://github.com/asciidoctor/gulp-asciidoctor/issues/5
        options.base_dir = file.dirname
        options.extension = ".html"
        options.safe = 'unsafe' // unsafe, safe, server or secure
        options.doctype =  'article' // book,inline
        options.attributes = ['showtitle']
        // Fixed typo for issue #29
        options.backend = 'html5' // defaults to html5
        options.doctype = 'article' // defaults to article

        options.extension_registry = registry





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




    return srcStream.pipe(transform).pipe(
        rename(
            path => {
                path.basename = documents.find(e => e.id == path.basename).document;
                path.extname = ".html";
            }
        )).pipe(dest(siteDir));


    // return srcStream.pipe(asciidoctor({ backend: "docbook5" })).pipe(dest(buildDir)) ;

})

task("prepare-sources", (cb: Function) => {
    let srcStream: NodeJS.ReadWriteStream = src(xlsx, { encoding: false });

    let transformStream: NodeJS.ReadWriteStream = obj(
        function (file: Vinyl.BufferFile, encoding: String, cb: Function) {

            console.info("Processing File: " + file.basename);
            if (!file.basename.startsWith("~$")) {

                let metadata: any;
                let controls: any;
                let workbook: Xlsx.WorkBook = Xlsx.read(file.contents, { cellStyles: true });

                metadata = Xlsx.utils.sheet_to_json(workbook.Sheets["Metadata"]);

                controls = Xlsx.utils.sheet_to_json(workbook.Sheets["Controls"]);

                if (metadata == undefined) {
                    throw new Error("No metadata sheet found");
                }

                if (metadata == undefined) {
                    throw new Error("No controls sheet found");
                }

                controls.forEach((control, index) => {
                    if (typeof control.ID == "undefined") {
                        control.ID = metadata[0].ID + "_" + index;
                    }
                    if (typeof control.UUID == "undefined") {
                        control.UUID = Crypto.randomUUID();
                    }
                })

                workbook.Sheets["Controls"] = Xlsx.utils.json_to_sheet(controls, { cellStyles: true, header: xlsx_headers.slice() });



                formatSheet(workbook.Sheets["Controls"]);
                formatSheet(workbook.Sheets["Metadata"]);




                file.contents = Xlsx.write(workbook, { type: "buffer", bookType: "xlsx", cellStyles: true })

                cb(null, file);
            } else {
                cb();
            }
        });
    return srcStream.pipe(transformStream).pipe(dest(xlsxDir));
});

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

task("default", series(task("clean"), task("generate-controls"), task("copy-resources"), task("build-site")));
task("export", series(task("default"), task("zip-controls"), task("build-documents")));