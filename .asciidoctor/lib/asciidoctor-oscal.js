/**Configuration for OSCAL-Plugin in Visual Code */

function registerExtensions(registry) {
  import('../../dist/src/oscal.js').then(e => e.registerOSCALInclude(registry));
}
 
module.exports.register = registerExtensions;