// Runs every scenario through the engine. usage: node run_engine.js YEAR -> out/engine_<YEAR>.json
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../../src/engine.js');
const year = Number(process.argv[2]);
const sc = JSON.parse(fs.readFileSync(path.join(__dirname, `out/scenarios_${year}.json`)));
const out = sc.map(s => { const r = E.computeTaxes(s.input); return { id: s.id, values: r.values, warnings: r.warnings, detail: r.detail }; });
fs.writeFileSync(path.join(__dirname, `out/engine_${year}.json`), JSON.stringify(out));
console.log(year, out.length, 'scenarios run through engine');
