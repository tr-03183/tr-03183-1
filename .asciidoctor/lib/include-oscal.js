const jsonpath = require('jsonpath');


function includeOSCAL(registry) {
  let logger = Opal.Asciidoctor.LoggerManager.getLogger();
  registry.includeProcessor(function () {

    var self = this;
    self.handles(function (target) {
      return target.endsWith('.json');
    })
    self.process(function (doc, reader, target, attrs) {

      let filterGroup = attrs['group'];
      let filterControl = attrs['control'];
      let level = attrs['level'] == undefined ? 0 : Number.parseInt(attrs['level']);

      let catalog = readCatalog(doc, target);
      let contents = [];
      controlToAsciiDoc(contents, catalog, filterGroup, filterControl, level);
      contents.push("");

      contents.forEach((content,idx) => {
        reader.pushInclude(content, target, target, 1+idx, attrs)
      })

    })
  })

}

function controlToAsciiDoc(content, catalog, filterGroup, filterControl, level) {
  let asciidoc = "";
  catalog.catalog.groups.forEach(group => {
    if (typeof filterGroup == 'undefined' || group.id == filterGroup) {
      if (typeof filterControl == 'undefined') {
        content.push(`==${"=".repeat(level)} ${group.id} - ${group.title}`);
        level++;
      }
      group.controls.forEach(control => {

        if (typeof filterControl == 'undefined' || control.id == filterControl) {
          content.push(`==${"=".repeat(level)}  ${control.id} - ${control.title} (${control.class})`);

          control.parts.filter(e => e.name == "overview").find(e => {
            content.push(`===${"=".repeat(level)}  General`);
            e.prose.split('\n').forEach(e => content.push(e));
            content.push("");
          });

          control.parts.filter(e => e.name == "objective").find(e => {
            content.push(`===${"=".repeat(level)}  Risk Scenario`);
            e.prose.split('\n').forEach(e => content.push(e));
            content.push("");
          });

          if (typeof control.props != 'undefined') {

            control.props.filter(e => e.name == "asset").forEach((e, idx) => {
              if (idx == 0) {
                content.push(`===${"=".repeat(level)}  Assets`);
              }
              content.push(`- ${e.value}`);
              content.push("");
            });

            control.props.sort((a, b) => a.name.localeCompare(b.name)).filter(e => e.name.startsWith("environment")).forEach((e, idx) => {
              if (idx == 0) {
                content.push(`===${"=".repeat(level)}  Environment`);
              }

              let prefix = "";
              if (e.name == "environment-interface") {
                prefix = "Interface Restriction: ";
              }
              if (e.name == "environment-access") {
                prefix = "Access Restriction: ";
              }
              if (e.name == "environment-user") {
                prefix = "User Capabilites: ";
              }
              content.push(`- ${prefix} ${e.value}`);
              content.push("");
            });

          }

          control.parts.filter(e => e.class == "input").find(e => {
            content.push(`===${"=".repeat(level)}  Input`);
            content.push(e.prose);
            content.push("");
          });

          content.push(`===${"=".repeat(level)}  Control`);
          control.parts.filter(e => e.class == "control").find(e => content.push(e.prose));
          content.push("");

          control.parts.filter(e => e.class == "output").find(e => {
            content.push(`===${"=".repeat(level)}  Output`);
            content.push(e.prose);
            content.push("");
          });


          control.parts.filter(e => e.title == "Assessment Guidance").find(e => {
            content.push(`===${"=".repeat(level)}  Assessment Guidance`);
            content.push(e.prose);
            content.push("");
          });

          control.parts.filter(e => e.title == "Implementation Guidance").find(e => {
            content.push(`===${"=".repeat(level)}  Implementation Guidance`);
            content.push(e.prose);
            content.push("");
          });


          if (typeof control.links !== 'undefined') {

            control.links.filter(e => e.rel == "reference").forEach((e, idx) => {
              if (idx == 0) {
                content.push(`===${"=".repeat(level)}  Reference CRA`);
              }
              content.push(`- ${e.text}`);
              content.push("");
            });
          }
        }

      });
    }
  });


  return asciidoc;
}


function readCatalog(doc, target) {

  let filename = doc.getBaseDir() + "/" + target;
  let filedata = JSON.parse(require("fs").readFileSync(filename, { encoding: 'utf8' }));
  return filedata;
}

module.exports.register = includeOSCAL;