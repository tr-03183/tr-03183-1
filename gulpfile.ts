import { TaskFunctionCallback, task, src, dest, series } from "gulp";

import * as DelUtil from "del";
import { obj } from 'through2';
import * as Vinyl from 'vinyl';
import * as Xlsx from 'xlsx';
import * as asciidoctor from '@asciidoctor/gulp-asciidoctor';
import * as exec from 'gulp-exec';
import * as catalogue_metadata from "./controls/catalog-metadata.json";
import * as ejs from "ejs";

let controlsDir = "controls/";
let xlsxDir = controlsDir + "xlsx/";
let oscalDir = controlsDir + "oscal/";
let xlsx = xlsxDir + "*.xlsx";
let buildDir = "./build/";
let start_page = "./00_tr-03183.adoc";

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

task("generate-sources", (cb: Function) => {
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

            const encoder = new TextEncoder();

            let oscalFile: Vinyl;

            console.error(catalog)

            ejs.renderFile("./controls/templates/json2oscal.ejs", catalog, {}, function (err, str) {

                if (err != undefined) {
                    throw new Error(err);
                }

                oscalFile = new Vinyl({
                    path: catalogue_metadata.id + ".json",
                    contents: Buffer.from(encoder.encode(str))
                });

            });

            this.push(oscalFile);
            cb();

        }
    );

    return srcStream.pipe(transformStream).pipe(dest(oscalDir));
})

task("generate-docx", (cb: Function) => {

    let srcStream: NodeJS.ReadWriteStream = src(start_page, { encoding: false });
    var options = {
        continueOnError: false, // default = false, true means don't emit error event
        pipeStdout: false, // default = false, true means stdout is written to file.contents
    };
    var reportOptions = {
        err: true, // default = true, false means don't write err
        stderr: true, // default = true, false means don't write stderr
        stdout: true // default = true, false means don't write stdout
    };

    console.error('pandoc -f docbook -t docx -o ' + buildDir + start_page + ".docx");
    return srcStream.pipe(asciidoctor({ backend: "docbook5" })).pipe(dest(buildDir)).pipe(exec(file => `pandoc -f docbook -t docx -o ${buildDir}${start_page}.docx ${file.path}`, options));

    // return srcStream.pipe(asciidoctor({ backend: "docbook5" })).pipe(dest(buildDir)) ;

})

task("generate-pdf", (cb: Function) => {

    let srcStream: NodeJS.ReadWriteStream = src(start_page, { encoding: false });
    var options = {
        continueOnError: false, // default = false, true means don't emit error event
        pipeStdout: false, // default = false, true means stdout is written to file.contents
    };
    var reportOptions = {
        err: true, // default = true, false means don't write err
        stderr: true, // default = true, false means don't write stderr
        stdout: true // default = true, false means don't write stdout
    };

    console.error('pandoc -f docbook -t pdf -o ' + buildDir + start_page + ".pdf");
    let retValue = srcStream.pipe(asciidoctor({ backend: "docbook5" })).pipe(dest(buildDir)).pipe(exec(file => `pandoc -f docbook -t pdf  -o ${buildDir}${start_page}.pdf ${file.path}`, options));

    return retValue;

    // return srcStream.pipe(asciidoctor({ backend: "docbook5" })).pipe(dest(buildDir)) ;

})

task("default", series(task("clean"), task("generate-sources"), task("generate-docx"), task("generate-pdf")));