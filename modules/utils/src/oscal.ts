import { readFileSync } from "node:fs";
import { Document, IncludeProcessorDslInterface, PreprocessorReader } from "asciidoctor"
import { Catalog } from "./model/catalog.model.js";

export function registerOSCALInclude(registry: any) {

  registry.includeProcessor(function (this: IncludeProcessorDslInterface): void {

    let include: IncludeProcessorDslInterface = this;

    include.handles(function (target: string): boolean {

      return target.endsWith('.json');
    });

    include.process(
      function (this: IncludeProcessorDslInterface, doc: Document, reader: PreprocessorReader, target: string, attrs: any): void {

        let catalog: Catalog = readCatalog(doc, target);
        let filterGroup = attrs['group'];
        let filterControl = attrs['control'];
        let filterProfile = attrs["profile"];
        let level = Number.parseInt(attrs['level']);
        let flat = attrs['flat'] == 'true' ? true : false;
        let stub = attrs['stub'] == 'true' ? true : false;


        let contents: string[] = [];


        catalog.toAsciiDoc(flat, stub, filterGroup, filterControl, filterProfile, level, contents);



        reader.pushInclude(contents, target, target, 1, attrs)


      }


    );

  }
  );

}



function readCatalog(doc: Document, target: any): Catalog {

  let filename = doc.getBaseDir() + "/" + target;
  let oscal: any = JSON.parse(readFileSync(filename, { encoding: 'utf8' }));
  return Catalog.fromOSCAL(oscal);

}



