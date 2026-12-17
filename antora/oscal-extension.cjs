'use strict'

// Antora AsciiDoc extension: makes Antora process include::<catalog>.json[...] natively
// by reusing the OSCAL include processor of tr-03183-1-utils (requires Node >= 22.12 for require(esm)).
const path = require('node:path')
const { registerOSCALInclude } = require('tr-03183-1-utils')

module.exports.register = function (registry) {
  // Resolve OSCAL targets against the resources directory (set by the gulp build)
  const baseDir = path.resolve(process.env.OSCAL_BASE_DIR || '.')

  let handler
  registerOSCALInclude({
    includeProcessor: (fn) => fn.call({ handles: () => {}, process: (p) => { handler = p } }),
  })

  registry.includeProcessor(function () {
    this.handles((target) => target.endsWith('.json'))
    this.process((doc, reader, target, attrs) => {
      const proxy = { getBaseDir: () => baseDir }
      handler.call(this, proxy, reader, target, attrs)
    })
  })

  // Antora's own include processor handles every target and is registered first,
  // so move the OSCAL processor in front of it.
  const list = registry.include_processor_extensions
  if (list && list.length > 1) list.unshift(list.pop())
}
