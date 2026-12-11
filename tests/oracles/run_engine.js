// Runs every scenario through the engine. usage: node run_engine.js YEAR -> out/engine_<YEAR>.json
// Keeps filingStatus and, for married filing separately, the per-return results (draft spec section 11).
// An engine exception on one household is recorded as { id, error } so the other households still run.
'use strict';
const fs = require('fs'), path = require('path');
const E = require('../../src/engine.js');
const year = Number(process.argv[2]);
const sc = JSON.parse(fs.readFileSync(path.join(__dirname, `out/scenarios_${year}.json`)));
let errors = 0;
const out = sc.map(s => {
  try {
    const r = E.computeTaxes(s.input);
    const row = { id: s.id, values: r.values, warnings: r.warnings, detail: r.detail };
    if (r.filingStatus !== undefined) row.filingStatus = r.filingStatus;
    if (r.home !== undefined) row.home = r.home;
    if (r.returns !== undefined) row.returns = r.returns;
    return row;
  } catch (e) { errors++; return { id: s.id, error: String(e && e.stack || e).slice(0, 400) }; }
});
fs.writeFileSync(path.join(__dirname, `out/engine_${year}.json`), JSON.stringify(out));
// PARAMS of the run, read by home_checks.py / diagnoses.py to rebuild a tool's own method (never used as an oracle value)
fs.writeFileSync(path.join(__dirname, `out/params_${year}.json`), JSON.stringify(E.PARAMS[year]));
console.log(year, out.length, 'scenarios run through engine', errors ? `(${errors} engine errors)` : '');
