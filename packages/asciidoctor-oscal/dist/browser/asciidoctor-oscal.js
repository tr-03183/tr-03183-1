(function(f){if(typeof exports==="object"&&typeof module!=="undefined"){module.exports=f()}else if(typeof define==="function"&&define.amd){define([],f)}else{var g;if(typeof window!=="undefined"){g=window}else if(typeof global!=="undefined"){g=global}else if(typeof self!=="undefined"){g=self}else{g=this}g.AsciidoctorOSCAL = f()}})(function(){var define,module,exports;return (function(){function r(e,n,t){function o(i,f){if(!n[i]){if(!e[i]){var c="function"==typeof require&&require;if(!f&&c)return c(i,!0);if(u)return u(i,!0);var a=new Error("Cannot find module '"+i+"'");throw a.code="MODULE_NOT_FOUND",a}var p=n[i]={exports:{}};e[i][0].call(p.exports,function(r){var n=e[i][1][r];return o(n||r)},p,p.exports,r,e,n,t)}return n[i].exports}for(var u="function"==typeof require&&require,i=0;i<t.length;i++)o(t[i]);return o}return r})()({1:[function(require,module,exports){

},{}],2:[function(require,module,exports){

function includeOSCAL(registry) {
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
      
      reader.pushInclude(contents, target, target, 1, attrs)
      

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

          control.parts.filter(e => e.class == "general").find(e => {
            content.push(`===${"=".repeat(level)}  General`);
            e.prose.split('\n').forEach(e => content.push(e));
            content.push("");
          });

          control.parts.filter(e => e.class == "risk").find(e => {
            content.push(`===${"=".repeat(level)}  Risk Scenario`);
            e.prose.split('\n').forEach(e => content.push(e));
            content.push("");
          });

          if (typeof control.props != 'undefined') {

            control.props.filter(e => e.class == "asset").forEach((e, idx) => {
              if (idx == 0) {
                content.push(`===${"=".repeat(level)}  Assets`);
              }
              content.push(`- ${e.value}`);
              content.push("");
            });

            control.props.sort((a, b) => a.class.localeCompare(b.class)).filter(e => e.class.startsWith("environment")).forEach((e, idx) => {
              if (idx == 0) {
                content.push(`===${"=".repeat(level)}  Environment`);
              }

              let prefix = "";
              if (e.class == "environment-interface") {
                prefix = "Interface Restriction: ";
              }
              if (e.class == "environment-access") {
                prefix = "Access Restriction: ";
              }
              if (e.class == "environment-user") {
                prefix = "User Capabilites: ";
              }
              content.push(`- ${prefix} ${e.value}`);
              content.push("");
            });

          }

          control.parts.filter(e => e.class == "input").find(e => {
            content.push(`===${"=".repeat(level)}  Input`);
            e.prose.split('\n').forEach(e => content.push(e));
            content.push("");
          });

          content.push(`===${"=".repeat(level)}  Control`);
          control.parts.filter(e => e.class == "control").find(e => content.push(e.prose));
          content.push("");

          control.parts.filter(e => e.class == "output").find(e => {
            content.push(`===${"=".repeat(level)}  Output`);
            e.prose.split('\n').forEach(e => content.push(e));
            content.push("");
          });


          control.parts.filter(e => e.title == "Assessment Guidance").find(e => {
            content.push(`===${"=".repeat(level)}  Assessment Guidance`);
            e.prose.split('\n').forEach(e => content.push(e));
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
},{"fs":1}]},{},[2])(2)
});
