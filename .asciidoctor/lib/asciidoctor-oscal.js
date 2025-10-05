/**Configuration for OSCAL-Plugin in Visual Code */

function registerExtensions(registry) {
  import('asciidoctor-oscal').then(e => e.register(registry));
}

module.exports.register = registerExtensions;