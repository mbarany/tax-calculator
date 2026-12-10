#!/usr/bin/env node
// Inlines the engine into src/page.html and writes tax-calculator.html. No dependencies.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const TEMPLATE = path.join(ROOT, 'src', 'page.html');
const REAL_ENGINE = path.join(ROOT, 'src', 'engine.js');
const STUB_ENGINE = path.join(ROOT, 'src', 'engine.stub.js');
const OUT = path.join(ROOT, 'tax-calculator.html');
const PLACEHOLDER = '/*__ENGINE__*/';

// ENGINE=stub forces the stub even when src/engine.js exists (e.g. before the real engine has new keys).
function build() {
  const usingStub = process.env.ENGINE === 'stub' || !fs.existsSync(REAL_ENGINE);
  const enginePath = usingStub ? STUB_ENGINE : REAL_ENGINE;
  const template = fs.readFileSync(TEMPLATE, 'utf8');
  const occurrences = template.split(PLACEHOLDER).length - 1;
  if (occurrences !== 1) throw new Error(`Expected exactly one ${PLACEHOLDER} in page.html, found ${occurrences}`);

  // Keep a literal "</script" in the engine from closing the inline script tag.
  const engineSource = fs.readFileSync(enginePath, 'utf8').replace(/<\/script/gi, '<\\/script');
  // Give CommonJS-style engines a module object and expose whatever they export as globalThis.TaxEngine.
  const wrapped = [
    `/* Engine: ${usingStub ? 'STUB (src/engine.stub.js), not real tax math' : 'src/engine.js'} */`,
    '(function () {',
    'var module = { exports: {} }; var exports = module.exports;',
    engineSource,
    ';',
    'if (!globalThis.TaxEngine) {',
    '  var m = module.exports;',
    '  globalThis.TaxEngine = typeof m.computeTaxes === "function" ? m : (m.TaxEngine || m);',
    '}',
    '})();'
  ].join('\n');

  const html = template.split(PLACEHOLDER).join(wrapped);
  fs.writeFileSync(OUT, html);
  return { out: OUT, usingStub, enginePath };
}

if (require.main === module) {
  const r = build();
  console.log(`Built ${r.out} with ${r.usingStub ? 'STUB engine' : 'real engine'} (${r.enginePath})`);
}

module.exports = { build };
