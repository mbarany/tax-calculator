#!/usr/bin/env node
/*
 * Writes tests/diff/baseline-2025-2026.json for spec 18.13 N10: per earlier scenario set (every set before nextyear-*),
 * in order, the sha256 of its inputs and of the given engine's results, shaped as run.js holds them (detail dropped for
 * home-*, nj-yonkers-*, mfs-unsettled-* and plan-* sets). run.js compares every such set in a run with this file.
 * Usage: node tests/diff/baseline.js <engine.js> <label>
 *   e.g. git show origin/main:src/engine.js > /tmp/engine-main.js && node tests/diff/baseline.js /tmp/engine-main.js "origin/main 1234abc"
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const [enginePath, label] = process.argv.slice(2);
if (!enginePath || !label) { console.error('usage: node tests/diff/baseline.js <engine.js> <label>'); process.exit(2); }
const E = require(path.resolve(enginePath));
const { generate } = require('./gen.js');
const dropsDetail = set => /^(home-|nj-yonkers-|mfs-unsettled-|plan-)/.test(set);
const scen = generate({ next: false, nyplan: false });
const bySet = new Map(), runs = [];
for (const s of scen) {
  let g = bySet.get(s.set);
  if (!g) { g = { n: 0, inputs: crypto.createHash('sha256'), engine: crypto.createHash('sha256') }; bySet.set(s.set, g); }
  const last = runs[runs.length - 1];
  if (last && last[0] === s.set) last[1]++; else runs.push([s.set, 1]);
  let r;
  try { r = E.computeTaxes(JSON.parse(JSON.stringify(s.input))); } catch (e) { r = { error: String(e && e.stack || e) }; }
  if (dropsDetail(s.set)) delete r.detail;
  g.n++; g.inputs.update(JSON.stringify(s.input) + '\n'); g.engine.update(JSON.stringify(r) + '\n');
}
// sets: [name, scenarios, inputs sha256, engine sha256] (a set's scenarios in run order, wherever they sit);
// runs: the contiguous [set, count] blocks in order, so a full run can check the order too.
const out = { engine: label, scenarios: scen.length, sets: [...bySet].map(([k, g]) => [k, g.n, g.inputs.digest('hex'), g.engine.digest('hex')]), runs };
const text = `{"engine": ${JSON.stringify(out.engine)}, "scenarios": ${out.scenarios},\n"sets": [\n${out.sets.map(x => JSON.stringify(x)).join(',\n')}\n],\n"runs": ${JSON.stringify(out.runs)}}\n`;
fs.writeFileSync(path.join(__dirname, 'baseline-2025-2026.json'), text);
console.log(`wrote baseline for ${scen.length} scenarios in ${bySet.size} sets from ${label}`);
