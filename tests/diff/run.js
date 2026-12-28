#!/usr/bin/env node
/*
 * Differential harness: engine.js vs tests/reference/ref.py over the scenarios from gen.js.
 * Usage: node tests/diff/run.js [--sets <prefix>[,<prefix>...]]
 *   --sets: only the scenario sets whose name starts with one of the prefixes (e.g. --sets plan- for the withholding
 *   helper sets). Scenario ids are renumbered within the run (the label keeps the set); the report says so.
 *   --shard i/n [--out <dir>]: run the engine and the reference for scenarios whose index is i-1 modulo n, plus the
 *   reruns built from them; writes <dir>/shard-i-of-n.ndjson (default tests/diff/shards/). Writes no report.
 *   --assemble <dir>: read all n shard files and run the full comparison with the results from
 *   them (same report, same exit code as a normal run). Fails if a file is missing, stale or any result is missing
 *   or unused. Pass the same --sets to the shards and the assemble step.
 * Writes tests/diff/report.md and tests/diff/mismatches.json; exits 1 when a scenario mismatches or a side crashes.
 * Deterministic (seeded generator).
 * Standard library only. Finds and classifies disagreements; never edits either implementation.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
// About 185,000 households with both sides' results in memory need more than node's default 4 GB heap.
if (require.main === module && !process.execArgv.some(a => a.startsWith('--max-old-space-size'))) {
  const r = spawnSync(process.execPath, ['--max-old-space-size=12288', ...process.execArgv, __filename, ...process.argv.slice(2)], { stdio: 'inherit' });
  process.exit(r.status === null ? 1 : r.status);
}
const E = require('../../src/engine.js');
const { generate, NJ_LOW_T, nnStep3NeedsCall0, nnFillStep3, nnCall0, nnG, nnSearchInit, nnSearchRun,
  nnSP, nnStateReset, nnStateInit, nnStateRun, nnFillState, nnStateCell } = require('./gen.js');
const DIAG = require('./diagnoses.js');

// Every file this harness writes goes next to run.js, whatever the working directory (realpath: no symlinked copy).
const DIR = path.dirname(fs.realpathSync(__filename));
function outPath(name) {
  const p = path.resolve(DIR, name);
  if (path.dirname(p) !== DIR) throw new Error(`refusing to write outside ${DIR}: ${p}`);
  return p;
}
const REF_RUNNER = path.join(DIR, 'ref_runner.py');

// Reference in chunks: one output string for 180,000 results with detail passes node's string limit.
// The chunks run side by side, one python process per processor core; results are read back in input order.
const os = require('os');
const REF_CHUNK = 5000;
const REF_PROCS = Math.max(1, Number(process.env.REF_PROCS) || (os.availableParallelism ? os.availableParallelism() : os.cpus().length));
// Runs in its own node process so this file can stay synchronous: argv = dir, chunk count, processes, runner.
const REF_POOL = `
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const [dir, n, procs, runner] = [process.argv[1], Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
let next = 0, live = 0, failed = false;
function more() {
  while (!failed && live < procs && next < n) {
    const k = next++, f = name => path.join(dir, k + name);
    const io = [fs.openSync(f('.in.json'), 'r'), fs.openSync(f('.out.json'), 'w'), fs.openSync(f('.err.txt'), 'w')];
    live++;
    spawn('python3', ['-B', runner], { stdio: io }).on('close', code => {
      io.forEach(fd => fs.closeSync(fd));
      live--;
      if (code !== 0) { failed = true; process.stderr.write(fs.readFileSync(f('.err.txt'), 'utf8')); }
      if (failed && live === 0) process.exit(1);
      more();
    }).on('error', e => { process.stderr.write(String(e)); process.exit(1); });
  }
}
more();
`;
// Runs the given chunks (arrays of inputs) side by side and hands each chunk's raw output text to onChunk, in order.
function runReferenceChunks(parts, what, env, onChunk) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'diff-ref-'));
  try {
    parts.forEach((part, k) => fs.writeFileSync(path.join(dir, `${k}.in.json`), JSON.stringify(part)));
    const pr = spawnSync(process.execPath, ['-e', REF_POOL, dir, String(parts.length), String(REF_PROCS), REF_RUNNER],
      { stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8', env: env ? { ...process.env, ...env } : process.env });
    if (pr.status !== 0) { console.error(pr.stderr); throw new Error(`reference runner failed${what ? ` (${what})` : ''}`); }
    parts.forEach((part, k) => onChunk(k, fs.readFileSync(path.join(dir, `${k}.out.json`), 'utf8')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
function runReference(inputs, what) {
  const parts = [];
  for (let k = 0; k < inputs.length; k += REF_CHUNK) parts.push(inputs.slice(k, k + REF_CHUNK));
  const out = [];
  runReferenceChunks(parts, what, null, (k, text) => {
    const r = JSON.parse(text);
    if (r.length !== parts[k].length) throw new Error('reference returned wrong count');
    for (const x of r) { delete x.detail; delete x.trace; out.push(x); }   // no reference detail is read here
  });
  return out;
}

// ---------------------------------------------------------------- shards (--shard i/n, --assemble <dir>)
// A shard computes both sides for every scenario whose index is i-1 modulo n, plus every rerun built from those
// scenarios (invariants, option reruns), and writes the results. --assemble reads all n files and runs the normal
// comparison with each of those calls answered from the files, in the same order, so the report is the same.
// Only the donation rerun (it depends on which scenarios mismatch) runs live in the assembling process.
const crypto = require('crypto');
const v8 = require('v8');
const util = require('util');
const SHARD_FORMAT = 2;
const inputKey = inp => crypto.createHash('sha256').update(JSON.stringify(inp)).digest('base64');
const shardFile = (i, n) => `shard-${i}-of-${n}.ndjson`;
// Ties shard files to this exact code and scenario list: assembling files from another commit or --sets fails.
function shardFingerprint(scen) {
  const h = crypto.createHash('sha256');
  for (const f of [__filename, path.join(DIR, '..', '..', 'src', 'engine.js'), path.join(DIR, '..', 'reference', 'ref.py'), REF_RUNNER, path.join(DIR, 'paycheck.js')]) h.update(fs.readFileSync(f));
  h.update(JSON.stringify(SET_FILTER));
  for (const s of scen) h.update(JSON.stringify([s.id, s.set, s.label, s.input]) + '\n');
  return h.digest('hex');
}
// Result namespaces: b reference per scenario, r reference rerun, eb engine per scenario, er engine rerun
// (runEngine without detail), ev engine invariant rerun (engineValues: values or the error line).
let STORE = null;      // --assemble: results read from the shard files
let RECORD = null;     // --shard: engineValues calls made by runInvariants, as [key, result]
// Invariant failures reported by sections that have no per-kind table (see invariantGate): "group: engine n, reference m".
const GATE = [];
const gateNote = (name, e, r) => { if (e || r) GATE.push(`${name}: engine ${e}, reference ${r}`); };
function takeStored(loc) {
  const c = STORE.chunks[loc.c];
  if (!c.parsed) {
    const buf = Buffer.alloc(c.length);
    const fd = fs.openSync(c.file, 'r');
    try { if (fs.readSync(fd, buf, 0, c.length, c.offset) !== c.length) throw new Error(`${c.file}: file ends early`); } finally { fs.closeSync(fd); }
    c.parsed = c.kind === 'ref' ? JSON.parse(buf.toString('utf8')) : v8.deserialize(buf);
    if (c.parsed.length !== c.keys.length) throw new Error(`${c.file}: a chunk holds ${c.parsed.length} results for ${c.keys.length} inputs`);
  }
  const x = c.parsed[loc.p];
  c.parsed[loc.p] = undefined;
  if (--c.left === 0) c.parsed = null;
  if (c.kind === 'ref') { delete x.detail; delete x.trace; }   // as runReference does
  return x;
}
function takeByInput(ns, inp, what) {
  const k = `${ns}:${inputKey(inp)}`, list = STORE.reruns.get(k);
  if (!list) throw new Error(`assemble: no shard has the ${ns} result for this ${what} input: ${JSON.stringify(inp).slice(0, 300)}`);
  const loc = list.pop();
  if (!list.length) STORE.reruns.delete(k);
  return takeStored(loc);
}
function takeBase(ns, scen) {
  return scen.map((s, i) => {
    const loc = STORE[ns][i];
    if (loc.key !== inputKey(s.input)) throw new Error(`assemble: the shard result for scenario #${i} was computed from a different input`);
    return takeStored(loc);
  });
}
// Engine results for the scenario list itself; detail is kept only where the NJ-home joint invariants read it.
function baseEngine(scen) {
  if (STORE) return takeBase('eb', scen);
  return scen.map(s => { const x = runEngine(s.input); if (isHomeSet(s.set) || isPlanSet(s.set) || isNpSet(s.set)) delete x.detail; return x; });
}
function baseReference(scen) {
  if (STORE) return takeBase('b', scen);
  return runReference(scen.map(s => s.input));
}
// Reruns built from the scenarios: from the shard files when assembling.
function referenceResults(inputs, what) {
  if (STORE) return inputs.map(inp => takeByInput('r', inp, what));
  return runReference(inputs, what);
}
function rerunEngine(inp, what) {
  if (STORE) return takeByInput('er', inp, what);
  const x = runEngine(inp); delete x.detail; return x;
}
function shardMain() {
  const t0 = Date.now();
  const { i, n } = SHARD;
  const scen = scenarios();
  const own = k => k % n === i - 1;
  const idx = scen.map((s, k) => k).filter(own), mine = idx.map(k => scen[k]);
  const rerunCases = [['invariants', statusInvariantCases(scen)], ['home invariants', homeInvariantCases(scen)],
    ['helper invariant 2', planInvariantCases(scen)], ['ny10 reruns', ny10Reruns(scen).map(r => ({ i: r.i, input: r.x }))],
    ['social security invariants', ssInvariantCases(scen)], ['next-year invariants', nextInvariantCases(scen)],
    ['flat percent invariants', fpInvariantCases(scen)]]
    .map(([what, V]) => [what, V.filter(v => own(v.i))]);
  // Engine: the scenarios, the engineValues calls runInvariants makes on them (recorded), and the reruns.
  const engGroups = [];
  const eng = baseEngine(mine);
  // nyplan-* reruns (NY6 writes come from the engine's own result, so they are built after it)
  const engOf = new Map(idx.map((k, j) => [k, eng[j]]));
  rerunCases.push(['next-year plan invariants', npInvariantCases(scen.map((s, k) => (own(k) ? s : { set: '' })), k => engOf.get(k) || null).filter(v => own(v.i))]);
  rerunCases.push(['flat percent NF8', fpTypeBackCases(scen.map((s, k) => (own(k) ? s : { set: '' })), k => engOf.get(k) || null).filter(v => own(v.i))]);
  rerunCases.push(['new forms call 2', nfCall2Cases(scen.map((s, k) => (own(k) ? s : { set: '' })), k => engOf.get(k) || null).filter(v => own(v.i))]);
  engGroups.push(['engine', mine.map((s, j) => [`eb:${idx[j]}:${inputKey(s.input)}`, eng[j]])]);
  RECORD = [];
  runInvariants(mine, eng);
  engGroups.push(['engine invariant reruns', RECORD]);
  RECORD = null;
  for (const [what, V] of rerunCases) engGroups.push([`engine ${what}`, V.map(v => [`er:${inputKey(v.input)}`, rerunEngine(v.input)])]);
  // Form W-4 Step 3 (21.3.1 steps 8 to 11): call 0 and the probe calls of both builds run here, round by round (each
  // round's inputs depend on the last round's results), and every result is recorded under its input as a rerun.
  const refDone = [];     // [what, keys, results]: reference results already computed
  if (nfSelected()) {
    const ownScen = scen.map((s, k) => (own(k) ? s : { set: '' }));
    const C0 = nfCall0Cases(ownScen);
    const recE = what => xs => { const res = xs.map(x => rerunEngine(x)); engGroups.push([`engine ${what}`, xs.map((x, k) => [`er:${inputKey(x)}`, res[k]])]); return res; };
    const recR = what => xs => {
      if (!xs.length) return [];
      const res = runReference(xs, `shard ${i}/${n} ${what}`);
      refDone.push([`reference ${what}`, xs.map(x => `r:${inputKey(x)}`), res]);
      return res;
    };
    const e0 = recE('new forms call 0')(C0.map(v => v.input)), r0 = recR('new forms call 0')(C0.map(v => v.input));
    const { refW4, refSP } = nfRefData(NF_PARAMS.map(x => x.ref).length ? runReference(NF_PARAMS.map(x => x.ref), 'reference parameters') : []);
    nfStep3Side(ownScen, C0, e0, y => nnG(E.PARAMS, y), recE('new forms Step 3 probes'));
    nfStep3Side(ownScen, C0, r0, y => refW4[y], recR('new forms Step 3 probes'));
    nfStateSide(ownScen, y => nnSP(E.PARAMS, y), recE('new forms state probes'));
    nfStateSide(ownScen, y => refSP[y], recR('new forms state probes'));
  }
  // Reference: the scenarios and the reruns.
  const refGroups = [['reference', mine.map((s, j) => ({ key: `b:${idx[j]}:${inputKey(s.input)}`, input: s.input }))],
    ...rerunCases.map(([what, V]) => [`reference ${what}`, V.map(v => ({ key: `r:${inputKey(v.input)}`, input: v.input }))])];
  if (pckSelected()) refGroups.push(['reference section 19 calls', pckInputs(PCK.calls()).filter((x, k) => own(k)).map(x => ({ key: `r:${inputKey(x)}`, input: x }))]);
  if (nfSelected() && own(0)) refGroups.push(['reference parameters', NF_PARAMS.map(x => ({ key: `r:${inputKey(x.ref)}`, input: x.ref }))]);
  const parts = [];   // chunks never mix two groups
  for (const [, list] of refGroups) for (let k = 0; k < list.length; k += REF_CHUNK) parts.push(list.slice(k, k + REF_CHUNK));
  fs.mkdirSync(SHARD_OUT, { recursive: true });
  const file = path.join(SHARD_OUT, shardFile(i, n)), tmp = file + '.tmp';
  const fd = fs.openSync(tmp, 'w');
  // Per chunk: one JSON line { kind, bytes, keys }, then exactly `bytes` bytes of results and a newline.
  const chunk = (kind, keys, data) => {
    fs.writeSync(fd, JSON.stringify({ kind, bytes: data.length, keys }) + '\n');
    fs.writeSync(fd, data); fs.writeSync(fd, '\n');
  };
  try {
    const groups = [...engGroups.map(([w, l]) => [w, l.length]), ...refDone.map(([w, l]) => [w, l.length]), ...refGroups.map(([w, l]) => [w, l.length])];
    fs.writeSync(fd, JSON.stringify({ format: SHARD_FORMAT, shard: i, of: n, total: scen.length, sets: SET_FILTER, fingerprint: shardFingerprint(scen), groups }) + '\n');
    for (const [what, list] of engGroups) for (let k = 0; k < list.length; k += REF_CHUNK) {
      const part = list.slice(k, k + REF_CHUNK), results = part.map(x => x[1]);
      const data = v8.serialize(results);
      // Proof the file carries the engine's results unchanged (numbers, -0, NaN, undefined, key order, plain objects).
      if (!util.isDeepStrictEqual(v8.deserialize(data), results)) throw new Error(`${what}: results do not survive serialization`);
      chunk('engine', part.map(x => x[0]), data);
    }
    // Reference results computed above (Step 3 probes), as runReference returns them.
    for (const [, keys, res] of refDone) for (let k = 0; k < keys.length; k += REF_CHUNK) chunk('ref', keys.slice(k, k + REF_CHUNK), Buffer.from(JSON.stringify(res.slice(k, k + REF_CHUNK)), 'utf8'));
    // The reference's output text exactly as it wrote it (detail and trace left out: run.js deletes them unread).
    runReferenceChunks(parts.map(p => p.map(x => x.input)), `shard ${i}/${n}`, { REF_RUNNER_SLIM: '1' }, (k, text) => {
      chunk('ref', parts[k].map(x => x.key), Buffer.from(text, 'utf8'));
    });
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, file);
  console.log(`shard ${i}/${n}: ${[...engGroups, ...refDone.map(([w, l]) => [w, l]), ...refGroups].map(([w, l]) => `${w} ${l.length}`).join(', ')}; wrote ${path.relative(process.cwd(), file)} (${(fs.statSync(file).size / 1e6).toFixed(1)} MB) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}
// Reads one line (without the newline) starting at offset; returns [text, next offset].
function readLineAt(fd, offset, file) {
  const parts = [];
  for (let pos = offset; ;) {
    const buf = Buffer.alloc(1 << 16);
    const got = fs.readSync(fd, buf, 0, buf.length, pos);
    if (!got) throw new Error(`${file}: file ends in the middle of a line`);
    const nl = buf.subarray(0, got).indexOf(10);
    if (nl >= 0) { parts.push(buf.subarray(0, nl)); return [Buffer.concat(parts).toString('utf8'), pos + nl + 1]; }
    parts.push(buf.subarray(0, got)); pos += got;
  }
}
function loadShards(dir, scen) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error(`--assemble ${dir}: not a directory`);
  const files = fs.readdirSync(dir).filter(f => /^shard-\d+-of-\d+\.ndjson$/.test(f)).sort();
  if (!files.length) throw new Error(`--assemble ${dir}: no shard-<i>-of-<n>.ndjson files`);
  const n = Number(files[0].match(/-of-(\d+)\./)[1]);
  if (files.some(f => Number(f.match(/-of-(\d+)\./)[1]) !== n)) throw new Error(`--assemble ${dir}: files from different shard counts: ${files.join(', ')}`);
  const missing = [];
  for (let i = 1; i <= n; i++) if (!files.includes(shardFile(i, n))) missing.push(shardFile(i, n));
  if (missing.length) throw new Error(`--assemble ${dir}: missing ${missing.length} of ${n} shard files: ${missing.join(', ')}`);
  const fingerprint = shardFingerprint(scen);
  const store = { b: new Array(scen.length), eb: new Array(scen.length), reruns: new Map(), chunks: [] };
  for (let i = 1; i <= n; i++) {
    const file = path.join(dir, shardFile(i, n));
    const fd = fs.openSync(file, 'r');
    try {
      const size = fs.fstatSync(fd).size;
      let [line, off] = readLineAt(fd, 0, file);
      const h = JSON.parse(line);
      if (h.format !== SHARD_FORMAT || h.shard !== i || h.of !== n) throw new Error(`${file}: header says shard ${h.shard} of ${h.of}, format ${h.format}`);
      if (h.total !== scen.length || h.fingerprint !== fingerprint) throw new Error(`${file}: computed from different code, scenarios or --sets (rerun the shards from this commit with the same --sets)`);
      while (off < size) {
        [line, off] = readLineAt(fd, off, file);
        const meta = JSON.parse(line);
        if (meta.kind !== 'ref' && meta.kind !== 'engine') throw new Error(`${file}: unknown chunk kind ${meta.kind}`);
        const c = store.chunks.length;
        store.chunks.push({ file, kind: meta.kind, offset: off, length: meta.bytes, keys: meta.keys, left: meta.keys.length, parsed: null });
        off += meta.bytes + 1;
        if (off > size) throw new Error(`${file}: file ends early`);
        meta.keys.forEach((key, p) => {
          const b = key.match(/^(b|eb):(\d+):(.+)$/);
          if (b) {
            const k = Number(b[2]);
            if (k >= scen.length) throw new Error(`${file}: result for scenario #${k}, but there are ${scen.length}`);
            if (store[b[1]][k]) throw new Error(`${file}: scenario #${k} appears in more than one shard`);
            store[b[1]][k] = { c, p, key: b[3] };
          } else if (/^(r|er|ev):/.test(key)) {
            const list = store.reruns.get(key);
            if (list) list.push({ c, p }); else store.reruns.set(key, [{ c, p }]);
          } else throw new Error(`${file}: unknown result key ${key}`);
        });
      }
    } finally {
      fs.closeSync(fd);
    }
  }
  for (const ns of ['b', 'eb']) {
    const absent = [];
    for (let k = 0; k < scen.length; k++) if (!store[ns][k]) absent.push(k);
    if (absent.length) throw new Error(`--assemble ${dir}: ${absent.length} scenarios have no ${ns === 'b' ? 'reference' : 'engine'} result (first #${absent[0]})`);
  }
  console.log(`assembling ${n} shards from ${dir}: ${scen.length} scenarios, ${storeLeft(store)} rerun results`);
  return store;
}
const storeLeft = store => [...store.reruns.values()].reduce((a, l) => a + l.length, 0);

// ---------------------------------------------------------------- key order (computation order)
const ORDER = [
  // payroll HSA counted after the legal-limit and salary clamps, health FSA after the salary clamp only
  // (spec: Outputs), then federal wages and income
  // (fed_eitc depends only on these, both sides compute it first)
  'hsa_a', 'hsa_b', 'hsa_total', 'health_fsa_a', 'health_fsa_b', 'health_fsa_total', 'fed_wages_a', 'fed_wages_b', 'fed_wages', 'nj_wages_a', 'nj_wages_b', 'ny_source_wages_a', 'ny_source_wages_b',
  'investment_income', 'gross_income', 'fed_agi', 'fed_eitc',
  // payroll
  'ss_a', 'medicare_a', 'ny_sdi_a', 'ny_pfl_a', 'nj_ui_a', 'nj_tdi_a', 'nj_fli_a',
  'ss_b', 'medicare_b', 'ny_sdi_b', 'ny_pfl_b', 'nj_ui_b', 'nj_tdi_b', 'nj_fli_b', 'payroll_total',
  'fed_addl_medicare_withheld',
  // New York
  'ny_federal_agi', 'ny_source_income', 'ny_deduction', 'ny_itemizes', 'ny_exemptions', 'ny_taxable_income',
  'ny_tax_before_credits', 'ny_household_credit', 'ny_income_taxed_by_nj', 'ny_resident_credit', 'ny_credits', 'ny_base_tax',
  'ny_escc', 'ny_care_credit', 'ny_eitc', 'ny_income_pct', 'ny_tax', 'ny_withheld', 'ny_balance',
  // New York City and Yonkers (docs/spec.md section 11)
  'nyc_taxable_income', 'nyc_tax_before_credits', 'nyc_household_credit', 'nyc_base_tax', 'nyc_school_credit', 'nyc_eitc',
  'nyc_care_credit', 'nyc_elimination_credit', 'nyc_tax', 'nyc_withheld', 'nyc_balance',
  'yonkers_surcharge', 'yonkers_wages_a', 'yonkers_wages_b', 'yonkers_earnings_tax', 'yonkers_tax', 'yonkers_withheld', 'yonkers_balance',
  // New Jersey (NJ-1040, or NJ-1040NR at a New York home)
  'nj_gross_income', 'nj_nr_source_income', 'nj_nr_income_pct', 'nj_exemptions', 'nj_income_taxed_by_ny', 'nj_property_deduction', 'nj_uses_property_deduction',
  'nj_taxable_income', 'nj_tax_before_credits', 'nj_coj_credit', 'nj_property_credit', 'nj_ctc', 'nj_eitc',
  'nj_care_credit', 'nj_total_tax', 'nj_withheld', 'nj_balance',
  // federal deduction
  'fed_std_deduction', 'fed_salt_deduction', 'fed_charity_deduction', 'fed_itemized_total', 'fed_itemizes',
  'fed_taxable_income',
  // federal tax
  'fed_regular_tax', 'fed_amt', 'fed_care_credit', 'fed_ctc_nonrefundable',
  // scholarship credit (docs/spec.md 24.4): present only when someone on the returns gave an entry
  'fed_scholarship_credit', 'fed_actc', 'fed_niit',
  'fed_addl_medicare', 'fed_total_tax', 'fed_withheld',
  // extra Social Security credit (docs/spec.md section 17.6): present only when someone on the returns entered the box
  'fed_excess_ss_credit', 'fed_excess_ss_credit_a', 'fed_excess_ss_credit_b', 'fed_balance',
  // totals
  'total_tax', 'effective_rate', 'take_home', 'donation_savings'
];
const DECIMAL_KEYS = new Set(['ny_income_pct', 'nj_nr_income_pct', 'effective_rate']);
// Keys that may be null: ny_income_pct (separate household; any New York home), nj_nr_income_pct (no NJ-1040NR).
const NULLABLE = new Set(['ny_income_pct', 'nj_nr_income_pct']);
const BOOL_KEYS = new Set(['fed_itemizes', 'ny_itemizes', 'nj_uses_property_deduction']);
// spec 17.6: the three keys exist only when used; values in cents (spec 17.5); fed_balance carries cents only then.
const SS_KEYS = ['fed_excess_ss_credit', 'fed_excess_ss_credit_a', 'fed_excess_ss_credit_b'];
const OPTIONAL_KEYS = new Set([...SS_KEYS, 'fed_scholarship_credit']);
const hasOwn = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
// Below 2^50 cents, Math.round(v * 100) recovers the whole cents c of v = Number(c) / 100 exactly (rounding error of
// v * 100 under half a cent); past that a double no longer shows whether it came from whole cents.
const CENTS_EXACT_LIMIT = 2 ** 50 / 100;
const isCentsValue = v => Math.abs(v) >= CENTS_EXACT_LIMIT || Math.round(v * 100) / 100 === v;
DIAG.setOrder(ORDER);
const HOUSEHOLD_TOTALS = ['total_tax', 'fed_total_tax', 'payroll_total', 'ny_tax', 'nj_total_tax', 'take_home',
  'fed_balance', 'ny_balance', 'nj_balance', 'donation_savings'];

// ---------------------------------------------------------------- filing statuses (docs/spec.md)
const clone = x => JSON.parse(JSON.stringify(x));
const STATUSES = ['joint', 'single', 'hoh', 'separate'];
// spec section 2: missing or null -> joint; any other value that is not a known status -> joint (with a warning)
function statusOf(inp) {
  const v = inp.filingStatus;
  return typeof v === 'string' && STATUSES.includes(v) ? v : 'joint';
}
// Reporting group: like statusOf, but unknown values are their own group.
function statusGroup(inp) {
  const v = inp.filingStatus;
  if (v === undefined || v === null) return 'joint';
  return typeof v === 'string' && STATUSES.includes(v) ? v : 'unknown';
}
// spec section 11: household keys that are not returns[0] + returns[1]
const SEPARATE_SPECIAL = new Set(['gross_income', 'total_tax', 'take_home', 'effective_rate', 'donation_savings',
  'fed_itemizes', 'ny_itemizes', 'nj_uses_property_deduction', 'ny_income_pct', 'nj_nr_income_pct']);
// draft section 3 check 0b: "NY", "NYC", "Yonkers" exactly; anything else (missing, null, unknown) is New Jersey.
const HOMES = ['NJ', 'NY', 'NYC', 'Yonkers'];
const homeOf = inp => (typeof inp.home === 'string' && HOMES.includes(inp.home) ? inp.home : 'NJ');
const isHomeSet = set => set.startsWith('home-') || set.startsWith('nj-yonkers-') || isMfsUnsettledSet(set);
const isMfsUnsettledSet = set => set.startsWith('mfs-unsettled-');
// Warnings the draft adds (section 3, 8E.3, 14); compared as a sorted list (the draft does not fix their order).
// The three provisional notes name the tax year computed (ruling Next year 23), so the year is not fixed here; the New
// York State note ("Provisional: NY <year> forms ...") is compared as well since both builds emit it (spec 18, Next year 23).
const NEW_WARNING = /^(Unknown home |Spouse [12] has a Yonkers job marked|You have a Yonkers job marked|New York City tax withheld|Yonkers tax withheld|Yonkers earnings tax reduced|New York City \d{4} tax is provisional|Yonkers \d{4} tax is provisional|Provisional: NY \d{4} forms not yet published|Filing separately while living together|spouse [AB] (New York City|Yonkers) withholding was negative)/;
// ruling 6: warning order is not part of the contract, so whole lists compare sorted
const sortedWarnings = x => JSON.stringify((Array.isArray(x.warnings) ? x.warnings : []).map(String).sort());
const newWarnings = x => (Array.isArray(x.warnings) ? x.warnings.filter(w => NEW_WARNING.test(String(w))).map(String).sort() : []);
// spec 17.3 W1 to W4: exact strings fixed by the spec, so compared byte for byte (sorted: order is not part of the contract)
const SS_WARNING = /^Spouse [12] Social Security withheld /;
const ssWarnings = x => (Array.isArray(x.warnings) ? x.warnings.map(String).filter(w => SS_WARNING.test(w)).sort() : []);
// spec 24.2 SG1 and SG2: exact strings, compared sorted. The negative entry's warning is section 3's, whose words each build keeps
const sgWarnings = x => (Array.isArray(x.warnings) ? x.warnings.map(String).filter(w => /^Spouse [12] scholarship gift (is not counted|above )/.test(w)).sort() : []);
// Loop rule L1 to L8 (research 27, draft ruling 12) says when to add "the did-not-converge warning" but not its words,
// so each implementation keeps its own wording; the per-household comparison is whether it is present.
const NOT_CONVERGED = { engine: 'Federal / state interaction did not converge.',
  reference: 'state-tax / federal fixed point did not converge' };
const notConverged = (x, side) => Array.isArray(x.warnings) && x.warnings.map(String).includes(NOT_CONVERGED[side]);
const swapAB = k => (k.endsWith('_a') ? k.slice(0, -2) + '_b' : k.endsWith('_b') ? k.slice(0, -2) + '_a' : k);
const baseKey = k => k.replace(/^returns\[\d\]\./, '');
const orderIdx = k => { if (isNpKey(k)) return ORDER.length + 1e8 + npKeyRank(k); if (isPlanKey(k)) return ORDER.length + planKeyRank(k); const i = ORDER.indexOf(baseKey(k)); return i < 0 ? -1 : i; };
// Every differing output key: household values, the result's filingStatus, and for separate the per-return values.
function diffKeys(inp, e, r) {
  const st = statusOf(inp);
  const diffs = [];
  for (const k of ORDER) if (!sameKey(k, e.values, r.values)) diffs.push(k);
  if (st !== 'joint' || e.filingStatus !== undefined || r.filingStatus !== undefined) {
    if (e.filingStatus !== r.filingStatus) diffs.push('filingStatus');
  }
  if (st === 'separate') {
    const er = e.returns, rr = r.returns;
    if (!Array.isArray(er) || er.length !== 2 || !Array.isArray(rr) || rr.length !== 2) diffs.push('returns');
    else for (const j of [0, 1]) {
      if (er[j].spouse !== rr[j].spouse) diffs.push(`returns[${j}].spouse`);
      for (const k of ORDER) if (!sameKey(k, er[j].values, rr[j].values)) diffs.push(`returns[${j}].${k}`);
    }
  } else if (e.returns !== undefined || r.returns !== undefined) diffs.push('returns');
  if (e.home !== r.home && (e.home !== undefined || homeOf(inp) !== 'NJ' || inp.home !== undefined)) diffs.push('home');
  if (JSON.stringify(newWarnings(e)) !== JSON.stringify(newWarnings(r))) diffs.push('warnings(new)');
  if (notConverged(e, 'engine') !== notConverged(r, 'reference')) diffs.push('warnings(did-not-converge)');
  if (JSON.stringify(ssWarnings(e)) !== JSON.stringify(ssWarnings(r))) diffs.push('warnings(social security)');
  if (JSON.stringify(sgWarnings(e)) !== JSON.stringify(sgWarnings(r))) diffs.push('warnings(scholarship)');
  diffs.push(...planDiffs(e, r));
  diffs.push(...npDiffs(e, r));
  return diffs.sort((a, b) => orderIdx(a) - orderIdx(b) || (a.startsWith('returns') ? 1 : 0) - (b.startsWith('returns') ? 1 : 0));
}

// ---------------------------------------------------------------- helpers
// One key of two values objects: present on one side only is a difference (the spec 17.6 keys exist only when used).
function sameKey(k, a, b) {
  if (hasOwn(a, k) !== hasOwn(b, k)) return false;
  return equalVal(k, a[k], b[k]);
}
function equalVal(k, a, b) {
  if (a === null && b === null) return true;
  if (DECIMAL_KEYS.has(k)) return typeof a === 'number' && typeof b === 'number' && Math.round(a * 1e4) === Math.round(b * 1e4);
  return a === b;
}
function sanity(values, who, separateHousehold, home) {
  const probs = [];
  const ssPresent = SS_KEYS.filter(k => k in values).length;
  if (ssPresent && ssPresent !== SS_KEYS.length) probs.push(`${who}: only ${ssPresent} of the three fed_excess_ss_credit keys`);
  for (const k of ORDER) {
    if (OPTIONAL_KEYS.has(k) && !(k in values)) continue;
    if (!(k in values)) { probs.push(`${who}: missing key ${k}`); continue; }
    const v = values[k];
    if (k === 'ny_income_pct' && (separateHousehold || (home && home !== 'NJ'))) { if (v !== null) probs.push(`${who}: ny_income_pct not null (${v}) for a separate household or a New York home`); continue; }
    if (k === 'nj_nr_income_pct' && (separateHousehold || !home || home === 'NJ')) { if (v !== null) probs.push(`${who}: nj_nr_income_pct not null (${v}) for a separate household or a New Jersey home`); continue; }
    if (NULLABLE.has(k) && v === null) continue;
    if (BOOL_KEYS.has(k)) { if (typeof v !== 'boolean') probs.push(`${who}: ${k} not boolean (${v})`); continue; }
    if (typeof v !== 'number' || Number.isNaN(v)) { probs.push(`${who}: ${k} is NaN/non-number (${v})`); continue; }
    if (!Number.isFinite(v)) { probs.push(`${who}: ${k} infinite`); continue; }
    if (DECIMAL_KEYS.has(k)) { if (Math.abs(v * 1e4 - Math.round(v * 1e4)) > 1e-6) probs.push(`${who}: ${k} has more than 4 decimals (${v})`); }
    else if (OPTIONAL_KEYS.has(k) || (k === 'fed_balance' && ssPresent)) {
      if (!isCentsValue(v)) probs.push(`${who}: ${k} not a cent amount (${v})`);
      if (OPTIONAL_KEYS.has(k) && v < 0) probs.push(`${who}: ${k} below 0 (${v})`);
    } else if (!Number.isInteger(v)) probs.push(`${who}: ${k} not a whole dollar (${v})`);
  }
  for (const k of Object.keys(values)) if (!ORDER.includes(k)) probs.push(`${who}: unexpected key ${k}`);
  return probs;
}
function compact(inp) {
  // One-line input without default/zero noise.
  const o = { year: inp.year };
  if (inp.hsaCoverage !== undefined) o.hsaCoverage = inp.hsaCoverage;
  o.spouses = inp.spouses.map(s => {
    const r = { ws: s.workState, salary: s.salary };
    if (s.k401) r.k401 = s.k401;
    if (s.healthPremiums) r.health = s.healthPremiums;
    if (s.hsa) r.hsa = s.hsa;
    if (s.healthFsa) r.healthFsa = s.healthFsa;
    if (s.age55) r.age55 = true;
    const w = s.withheld || {};
    if (w.fed != null || w.ny != null || w.nj != null) r.withheld = w;
    if (hasOwn(s, 'socialSecurityWithheld')) r.socialSecurityWithheld = s.socialSecurityWithheld === undefined ? '(undefined)' : s.socialSecurityWithheld;
    return r;
  });
  if (inp.dcfsa && inp.dcfsa.amount) o.dcfsa = inp.dcfsa;
  if (inp.dependents && inp.dependents.length) o.deps = inp.dependents.map(d => d.age + (d.student ? 's' : ''));
  for (const k of ['childcare', 'interest', 'ordDividends', 'qualDividends', 'stGains', 'ltGains', 'donations', 'propertyTax', 'mortgageInterest'])
    if (inp[k]) o[k] = inp[k];
  return JSON.stringify(o);
}
function complexity(inp) {
  let n = 0, g = 0;
  inp.spouses.forEach(s => { g += Math.abs(s.salary || 0); if (s.salary) n++; if (s.k401) n++; if (s.healthPremiums) n++; if (s.hsa) { n++; g += Math.abs(s.hsa); } if (s.healthFsa) { n++; g += Math.abs(s.healthFsa); } if (s.age55) n++;
    const w = s.withheld || {}; ['fed', 'ny', 'nj'].forEach(j => { if (w[j] != null) n++; }); });
  if (inp.dcfsa && inp.dcfsa.amount) n++;
  n += (inp.dependents || []).length;
  for (const k of ['childcare', 'interest', 'ordDividends', 'qualDividends', 'stGains', 'ltGains', 'donations', 'propertyTax', 'mortgageInterest'])
    if (inp[k]) { n++; g += Math.abs(inp[k]); }
  return n * 1e9 + g;
}
function dist(nums) {
  if (!nums.length) return 'n/a';
  const s = nums.slice().sort((a, b) => a - b);
  const q = p => s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))];
  const f = x => (Math.abs(x) < 1 && x !== 0 ? x.toFixed(4) : String(Math.round(x * 10000) / 10000));
  return `min ${f(s[0])}, median ${f(q(0.5))}, p90 ${f(q(0.9))}, max ${f(s[s.length - 1])}`;
}
// Resolve «E:snippet» / «R:snippet» code anchors in diagnosis text to current file:line.
const SRC = {
  E: { name: 'engine.js', lines: fs.readFileSync(path.join(DIR, '..', '..', 'src', 'engine.js'), 'utf8').split('\n') },
  R: { name: 'ref.py', lines: fs.readFileSync(path.join(DIR, '..', 'reference', 'ref.py'), 'utf8').split('\n') }
};
const staleAnchors = [];
function renderRefs(text) {
  return String(text || '').replace(/«([ER]):(.+?)»/g, (m, f, snip) => {
    const src = SRC[f];
    const i = src.lines.findIndex(l => l.includes(snip));
    if (i < 0) { staleAnchors.push(`${src.name}: ${snip}`); return `\`${snip}\` (${src.name}: NOT FOUND now, code changed since this diagnosis)`; }
    return `\`${snip}\` (${src.name}:${i + 1})`;
  });
}

// Half-up to whole dollars (contract rounding), independent of engine internals.
function roundHalfUp(x) { const s = x < 0 ? -1 : 1; const r = Math.floor(Math.abs(x) + 0.5 + 1e-9); return r === 0 ? 0 : s * r; }
function engineValues(inp, errs) {
  let r;
  if (STORE) r = takeByInput('ev', inp, 'engine invariant');
  else {
    try { r = { values: E.computeTaxes(JSON.parse(JSON.stringify(inp))).values }; } catch (e) { r = { error: String(e).split('\n')[0] }; }
    if (RECORD) RECORD.push([`ev:${inputKey(inp)}`, r]);
  }
  if (r.error !== undefined) { errs.push(r.error); return null; }
  return r.values;
}
function runEngine(inp) {
  try { return E.computeTaxes(JSON.parse(JSON.stringify(inp))); } catch (e) { return { error: String(e && e.stack || e) }; }
}

// ---------------------------------------------------------------- main
function scenarios() {
  const setFilter = SET_FILTER;
  const scen = setFilter ? generate().filter(s => setFilter.some(p => s.set.startsWith(p))) : generate();
  if (setFilter) {
    if (!scen.length) throw new Error(`--sets ${setFilter.join(',')} matches no scenario set`);
    scen.forEach((s, i) => { s.id = i; });    // ids are array positions below
    console.log(`--sets ${setFilter.join(',')}: ${scen.length} scenarios (ids renumbered for this run)`);
  }
  return scen;
}
function main() {
  const t0 = Date.now();
  const setFilter = SET_FILTER;
  const scen = scenarios();
  const inputs = scen.map(s => s.input);
  if (ASSEMBLE) STORE = loadShards(ASSEMBLE, scen);

  // Engine
  const eng = baseEngine(scen);   // detail is read only for the NJ-home joint invariants

  // Reference (one process, per-scenario exception isolation)
  const ref = baseReference(scen);
  if (ref.length !== inputs.length) throw new Error('reference returned wrong count');

  // Compare
  const failures = [];      // throws / NaN / non-integer / missing
  const mism = [];
  let agree = 0;
  const perKeyDiff = {};
  scen.forEach((s, i) => {
    const e = eng[i], r = ref[i];
    const probs = [];
    if (e.error) probs.push('engine threw: ' + e.error.split('\n')[0]);
    if (r.error) probs.push('reference threw: ' + r.error);
    const sep = statusOf(s.input) === 'separate';
    for (const [x, who] of [[e, 'engine'], [r, 'reference']]) {
      if (x.error) continue;
      const hm = homeOf(s.input);
      probs.push(...sanity(x.values, who, sep, hm));
      if (sep) {
        if (!Array.isArray(x.returns) || x.returns.length !== 2) probs.push(`${who}: separate result without two returns`);
        else x.returns.forEach((rt, j) => probs.push(...sanity(rt.values || {}, `${who} returns[${j}]`, false, hm)));
      }
    }
    if (probs.length) failures.push({ id: s.id, set: s.set, label: s.label, problems: probs, input: s.input });
    if (e.error || r.error) return;
    const diffs = diffKeys(s.input, e, r);
    if (!diffs.length) { agree++; return; }
    diffs.forEach(k => { perKeyDiff[k] = (perKeyDiff[k] || 0) + 1; });
    const st = statusGroup(s.input), hm = homeOf(s.input);
    let tags = [];
    if ((st === 'joint' || st === 'unknown') && hm === 'NJ' && !isHomeSet(s.set) && !isPlanSet(s.set) && !isSsSet(s.set) && !isNextSet(s.set)) {
      const hd = diffs.filter(k => ORDER.includes(k));
      if (hd.length) tags = DIAG.classify({ s, input: s.input, e, r, ev: e.values, rv: r.values, diffs: hd, earliest: hd[0] });
    }
    mism.push({ id: s.id, set: s.set, label: s.label, status: st, home: hm, earliest: diffs[0], diffs, tags,
      root: tags[0] || (isNpSet(s.set) ? `NYPLAN_${s.input.year}_${st.toUpperCase()}:${npKeyNorm(baseKey(diffs[0]))}` : isNextSet(s.set) ? `NEXT_${s.input.year}_${st.toUpperCase()}:${planKeyNorm(baseKey(diffs[0]))}` : isSsSet(s.set) ? `SS_${st.toUpperCase()}:${planKeyNorm(baseKey(diffs[0]))}` : isPlanSet(s.set) ? `PLAN_${st.toUpperCase()}:${planKeyNorm(baseKey(diffs[0]))}` : hm !== 'NJ' || isHomeSet(s.set) ? `HOME_${hm.toUpperCase()}_${st.toUpperCase()}:${baseKey(diffs[0])}`
        : st === 'joint' ? 'UNCLASSIFIED:' + diffs[0] : `STATUS_${st.toUpperCase()}:${baseKey(diffs[0])}`), input: s.input,
      engine: pick(e, diffs, 'engine'), reference: pick(r, diffs, 'reference') });
  });
  function pick(x, ks, side) {
    const o = {};
    ks.forEach(k => {
      const m = k.match(/^returns\[(\d)\]\.(.+)$/);
      if (m) o[k] = x.returns && x.returns[+m[1]] ? (m[2] === 'spouse' ? x.returns[+m[1]].spouse
        : OPTIONAL_KEYS.has(m[2]) && !hasOwn(x.returns[+m[1]].values, m[2]) ? '(no key)' : x.returns[+m[1]].values[m[2]]) : undefined;
      else if (k === 'filingStatus') o[k] = x.filingStatus;
      else if (k === 'returns') o[k] = Array.isArray(x.returns) ? `${x.returns.length} returns` : x.returns;
      else if (k === 'home') o[k] = x.home;
      else if (k === 'warnings(new)') o[k] = newWarnings(x);
      else if (k === 'warnings(did-not-converge)') o[k] = notConverged(x, side);
      else if (k === 'warnings(social security)') o[k] = ssWarnings(x);
      else if (k === 'warnings(scholarship)') o[k] = sgWarnings(x);
      else if (OPTIONAL_KEYS.has(k) && !hasOwn(x.values, k)) o[k] = '(no key)';
      else if (isPlanKey(k)) o[k] = planGet(x, k);
      else if (isNpKey(k)) o[k] = npGet(x, k);
      else o[k] = x.values[k];
    });
    return o;
  }

  // EIC verdicts against the research 09 oracle (per mismatch with fed_eitc differing).
  mism.forEach(m => {
    if (m.diffs.includes('fed_eitc') && statusOf(scen[m.id].input) === 'joint' && DIAG.hasEicOracle(scen[m.id].input.year)) {
      const i = m.id; m.eic = DIAG.eicVerdict({ input: scen[i].input, ev: eng[i].values, rv: ref[i].values });
    }
  });
  // donation_savings-only mismatches: rerun both sides with donations = 0 and classify that rerun.
  const dsOnly = mism.filter(m => m.root === 'DONATION_SAVINGS_RERUN_CASCADE');
  if (dsOnly.length) {
    const z = dsOnly.map(m => { const x = JSON.parse(JSON.stringify(m.input)); x.donations = 0; return x; });
    const ez = z.map(runEngine);
    const rz = runReference(z, 'donation rerun');
    dsOnly.forEach((m, j) => {
      const diffs = ORDER.filter(k => k !== 'donation_savings' && !equalVal(k, ez[j].values[k], rz[j].values[k]));
      const tags = diffs.length ? DIAG.classify({ input: z[j], e: ez[j], r: rz[j], ev: ez[j].values, rv: rz[j].values, diffs, earliest: diffs[0] }) : [];
      m.rerunRoot = tags[0] || (diffs.length ? 'UNCLASSIFIED:' + diffs[0] : 'none');
      m.rerunDiffs = diffs;
    });
  }

  // Group by root cause
  const groups = {};
  mism.forEach(m => { (groups[m.root] = groups[m.root] || []).push(m); });
  const groupList = Object.keys(groups).map(root => {
    const ms = groups[root];
    const smallest = ms.slice().sort((a, b) => complexity(a.input) - complexity(b.input))[0];
    const earliestKeys = {};
    ms.forEach(m => { earliestKeys[m.earliest] = (earliestKeys[m.earliest] || 0) + 1; });
    const ek = Object.entries(earliestKeys).sort((a, b) => b[1] - a[1]);
    const mainKey = ek[0][0];
    const sizes = ms.filter(m => m.earliest === mainKey && typeof m.engine[mainKey] === 'number')
      .map(m => Math.abs(m.engine[mainKey] - m.reference[mainKey]));
    const totSizes = ms.filter(m => m.diffs.includes('total_tax')).map(m => Math.abs(m.engine.total_tax - m.reference.total_tax));
    const sets = {}; ms.forEach(m => { sets[m.set] = (sets[m.set] || 0) + 1; });
    const years = {}; ms.forEach(m => { years[m.input.year] = (years[m.input.year] || 0) + 1; });
    const d = DIAG.byId[root];
    const also = {}; ms.forEach(m => m.tags.slice(1).forEach(t => { also[t] = (also[t] || 0) + 1; }));
    const eicV = {}; ms.forEach(m => { if (m.eic) eicV[m.eic.verdict] = (eicV[m.eic.verdict] || 0) + 1; });
    const rr = {}; ms.forEach(m => { if (m.rerunRoot) rr[m.rerunRoot] = (rr[m.rerunRoot] || 0) + 1; });
    return { root, also, eicV, rr, count: ms.length, earliestKeys: ek, mainKey, sizes: dist(sizes), totalSizes: dist(totSizes),
      totalAffected: totSizes.length, sets, years, smallest, diag: d, priority: d ? d.priority : 50 };
  }).sort((a, b) => a.priority - b.priority || b.count - a.count);

  // ---------------------------------------------------------------- invariants (engine only)
  const INV = runInvariants(scen, eng);
  const FSI = statusInvariants(scen, eng, ref);
  const HI = homeInvariants(scen, eng, ref);
  const PI = planInvariants(scen, eng, ref);
  const SSI = ssInvariants(scen, eng, ref);
  const NXI = nextInvariants(scen, eng, ref);
  const NPI = npInvariants(scen, eng, ref);
  const FPI = fpInvariants(scen, eng, ref, NPI.nf6);
  const PCI = pcInvariants(scen, eng, ref);
  const PCS = paycheckSection();
  const NPS = npSection(scen, eng, ref, mism);
  const FPS = fpSection(scen, eng, ref, mism, FPI);
  const NF = nfSection(scen, eng, ref, mism);
  const N10 = baselineCheck(scen, eng);

  // ---------------------------------------------------------------- write outputs
  const total = scen.length;
  const setCounts = {}; scen.forEach(s => { setCounts[s.set] = (setCounts[s.set] || 0) + 1; });
  const mismSet = new Set(mism.map(m => m.id));
  const setAgree = {}; scen.forEach((s, i) => { if (!mismSet.has(s.id) && !eng[i].error && !ref[i].error) setAgree[s.set] = (setAgree[s.set] || 0) + 1; });
  fs.writeFileSync(outPath('mismatches.json'), JSON.stringify({
    generated: 'node tests/diff/run.js', total, agree, failures,
    groups: groupList.map(g => ({ root: g.root, title: g.diag ? g.diag.title : null, wrong: g.diag ? g.diag.wrong : null, count: g.count, earliestKeys: g.earliestKeys,
      smallest: { id: g.smallest.id, label: g.smallest.label, input: g.smallest.input, engine: g.smallest.engine, reference: g.smallest.reference } })),
    mismatches: mism, invariants: INV.json, statusInvariants: FSI.json, homeInvariants: HI.json, planInvariants: PI.json,
    socialSecurityInvariants: SSI.json, nextYearInvariants: NXI.json, nextYearPlanInvariants: NPI.json,
    flatPercentInvariants: FPI.json, newForms: NF.json, payrollInvariants: PCI.json
  }, null, 1));

  const L = [];
  L.push('# Differential report: engine.js vs reference ref.py', '');
  if (setFilter) L.push(`Partial run: \`--sets ${setFilter.join(',')}\` (only those sets; scenario ids renumbered from 0 for this run).`, '');
  L.push(`Generated by \`node tests/diff/run.js\` (seeded, deterministic). Scenarios: ${total} (${Object.entries(setCounts).map(([k, v]) => `${k} ${v}`).join(', ')}).`);
  L.push(`Full agreement on every key: ${agree} of ${total} (${(100 * agree / total).toFixed(2)}%). Per set: ${Object.keys(setCounts).map(k => `${k} ${setAgree[k] || 0}/${setCounts[k]}`).join(', ')}.`);
  {
    const TOT = ['total_tax', 'fed_total_tax', 'payroll_total', 'ny_tax', 'nj_total_tax'];
    const totAgree = scen.filter((s, i) => !eng[i].error && !ref[i].error && TOT.every(k => equalVal(k, eng[i].values[k], ref[i].values[k]))).length;
    L.push(`Agreement on the tax totals only (total_tax, fed_total_tax, payroll_total, ny_tax, nj_total_tax): ${totAgree} of ${total} (${(100 * totAgree / total).toFixed(2)}%).`);
  }
  {
    const pre = scen.filter(s => !isSsSet(s.set) && !isPlanSet(s.set) && !isHomeSet(s.set) && !isHsaSet(s.set) && !isNjLowSet(s.set) && !isNy10Set(s.set) && !isHfsaSet(s.set) && !isFsSet(s.set) && !isAmtLimitSet(s.set)), preAgree = pre.filter((s, i) => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    const homePre = scen.filter(s => !isSsSet(s.set) && !isPlanSet(s.set) && !isHomeSet(s.set)), homePreAgree = homePre.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    L.push(`Scenarios from before New York homes were added (inputs byte-identical to the previous run): ${homePreAgree} of ${homePre.length} agree.`);
    console.log(`pre-New-York-home agree ${homePreAgree}/${homePre.length}`);
    const fsPre = scen.filter(s => !isSsSet(s.set) && !isPlanSet(s.set) && !isHomeSet(s.set) && !isFsSet(s.set) && !isAmtLimitSet(s.set)), fsPreAgree = fsPre.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    L.push(`Scenarios from before filing statuses were added (married filing jointly, inputs byte-identical to the previous run): ${fsPreAgree} of ${fsPre.length} agree.`);
    console.log(`pre-filing-status (joint) agree ${fsPreAgree}/${fsPre.length}`);
    const hs = scen.filter(s => isHsaSet(s.set)), hsAgree = hs.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    L.push(`Scenarios from before payroll HSA was added (no HSA input): ${preAgree} of ${pre.length} agree. Payroll HSA scenarios: ${hsAgree} of ${hs.length} agree (per year below).`);
    console.log(`pre-HSA scenarios agree ${preAgree}/${pre.length}; HSA scenarios agree ${hsAgree}/${hs.length}`);
    const prior = scen.filter(s => !isSsSet(s.set) && !isPlanSet(s.set) && !isHomeSet(s.set) && !isNjLowSet(s.set) && !isNy10Set(s.set) && !isHfsaSet(s.set) && !isFsSet(s.set) && !isAmtLimitSet(s.set)), priorAgree = prior.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    const low = scen.filter(s => isNjLowSet(s.set)), lowAgree = low.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    const n10 = scen.filter(s => isNy10Set(s.set) && !isHfsaSet(s.set)), n10Agree = n10.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    L.push(`Scenarios from before the NJ no-tax threshold was added (inputs byte-identical to the previous run): ${priorAgree} of ${prior.length} agree. NJ no-tax threshold scenarios: ${lowAgree} of ${low.length}. NY gift floor option-false scenarios: ${n10Agree} of ${n10.length}.`);
    console.log(`pre-NJ-low agree ${priorAgree}/${prior.length}; NJ-low ${lowAgree}/${low.length}; NY10 ${n10Agree}/${n10.length}`);
  }
  L.push(amtLimitLine(scen, eng, ref, mismSet));
  L.push(planLine(scen, eng, ref, mismSet));
  L.push(ssLine(scen, eng, ref, mismSet));
  {
    const nx = scen.filter(s => isNextSet(s.set)), nxAgree = nx.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    const y27 = scen.filter(s => s.input.year === 2027), y27Agree = y27.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    L.push(`Tax year 2027 and the next-year plan (sets nextyear-*, docs/spec.md section 18): ${nxAgree} of ${nx.length} agree on every key; scenarios with year 2027: ${y27Agree} of ${y27.length}.`);
    console.log(`next-year sets agree ${nxAgree}/${nx.length}; year 2027 ${y27Agree}/${y27.length}`);
  }
  L.push(N10);
  L.push(NPS.line);
  L.push(FPS.line);
  L.push(NF.line);
  if (PCS.line) L.push(PCS.line);
  {   // the provisional notes name the year computed (ruling Next year 23); compared as exact strings in warnings(new)
    const PROV = [['NY State', /^Provisional: NY \d{4} forms not yet published/], ['New York City', /^New York City \d{4} tax is provisional/], ['Yonkers', /^Yonkers \d{4} tax is provisional/]];
    const C = {};
    scen.forEach((s, i) => {
      for (const [side, x] of [['engine', eng[i]], ['reference', ref[i]]]) {
        if (x.error || !Array.isArray(x.warnings)) continue;
        for (const [name, re] of PROV) if (x.warnings.some(w => re.test(String(w)))) { const k = `${name} ${s.input.year}`; C[k] = C[k] || { engine: 0, reference: 0 }; C[k][side]++; }
      }
    });
    L.push(`Provisional notes (exact strings, compared per scenario): ${Object.keys(C).sort().map(k => `${k} engine ${C[k].engine}, reference ${C[k].reference}`).join('; ') || 'none'}.`);
  }
  L.push(`Mismatching scenarios: ${mism.length}. Root-cause groups: ${groupList.length}. Crashes / NaN / non-integer / missing keys: ${failures.length}.`, '');
  // Per tax year
  {
    const TOT = ['total_tax', 'fed_total_tax', 'payroll_total', 'ny_tax', 'nj_total_tax'];
    const mismIds = new Set(mism.map(m => m.id));
    const Y = {};
    scen.forEach((s, i) => {
      const y = s.input.year;
      const o = Y[y] = Y[y] || { n: 0, agree: 0, tot: 0, fail: 0, sets: {}, setAgree: {}, keys: {} };
      o.n++; o.sets[s.set] = (o.sets[s.set] || 0) + 1;
      if (eng[i].error || ref[i].error) { o.fail++; return; }
      if (!mismIds.has(s.id)) { o.agree++; o.setAgree[s.set] = (o.setAgree[s.set] || 0) + 1; }
      if (TOT.every(k => equalVal(k, eng[i].values[k], ref[i].values[k]))) o.tot++;
    });
    mism.forEach(m => m.diffs.forEach(k => { const o = Y[m.input.year]; o.keys[k] = (o.keys[k] || 0) + 1; }));
    L.push('## Per tax year', '');
    L.push('| Year | Scenarios | Full agreement | Tax totals agree | Engine or reference threw | Per set (agree/total) | Keys that differ |');
    L.push('|---|---|---|---|---|---|---|');
    Object.keys(Y).sort().forEach(y => {
      const o = Y[y];
      L.push(`| ${y} | ${o.n} | ${o.agree} (${(100 * o.agree / o.n).toFixed(2)}%) | ${o.tot} | ${o.fail} | ${Object.keys(o.sets).map(k => `${k} ${o.setAgree[k] || 0}/${o.sets[k]}`).join(', ')} | ${Object.entries(o.keys).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'} |`);
    });
    L.push('');
    console.log('per year: ' + Object.keys(Y).sort().map(y => `${y} ${Y[y].agree}/${Y[y].n} (threw ${Y[y].fail})`).join(', '));
  }
  L.push('Comparison: integers and booleans exact; ny_income_pct and effective_rate to 4 decimals. "Earliest key" is the first differing key in computation order (wages -> payroll -> NY -> NJ -> federal deduction -> federal tax -> totals); later keys cascade from it.', '');
  L.push('## Keys that differ (scenario counts)', '');
  L.push(Object.entries(perKeyDiff).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none', '');
  L.push('## Root-cause tags (a scenario can carry several; the group below uses the one whose symptom is earliest)', '');
  { const tc = {}; mism.forEach(m => m.tags.forEach(t => { tc[t] = (tc[t] || 0) + 1; }));
    L.push(Object.entries(tc).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none', ''); }
  L.push('## Mismatch groups (priority order)', '');
  groupList.forEach((g, gi) => {
    const sm = g.smallest;
    L.push(`### ${gi + 1}. ${g.diag ? g.diag.title : g.root} (${g.count} scenarios)`, '');
    L.push(`- Group id: \`${g.root}\`. Years: ${JSON.stringify(g.years)}. Sets: ${JSON.stringify(g.sets)}.`);
    L.push(`- Earliest differing key(s): ${g.earliestKeys.map(([k, v]) => `${k} (${v})`).join(', ')}.`);
    L.push(`- |engine - reference| on ${g.mainKey}: ${g.sizes}. On total_tax (${g.totalAffected} scenarios): ${g.totalSizes}.`);
    L.push(`- Smallest reproducer (#${sm.id}, ${sm.label}): \`${compact(sm.input)}\``);
    L.push(`  - engine: \`${JSON.stringify(sm.engine)}\``);
    L.push(`  - reference: \`${JSON.stringify(sm.reference)}\``);
    if (Object.keys(g.also).length) L.push(`- Same scenarios also carry: ${Object.entries(g.also).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join(', ')}.`);
    if (Object.keys(g.eicV).length) L.push(`- EIC vs research 09 oracle table (per scenario): ${Object.entries(g.eicV).map(([k, v]) => `${k} ${v}`).join(', ')}.`);
    if (Object.keys(g.rr).length) L.push(`- Root cause found in the donations = 0 rerun: ${Object.entries(g.rr).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`).join(', ')}.`);
    if (g.diag) {
      L.push(`- Wrong side: **${g.diag.wrong}**. Research: ${renderRefs(g.diag.citation)}.`);
      L.push(`- Diagnosis: ${renderRefs(g.diag.diagnosis)}`);
    } else {
      L.push('- Diagnosis: not yet classified.');
    }
    L.push('');
  });
  // Boundary families: which threshold pins disagree on any key, and on tax totals.
  L.push('## Boundary pins (threshold -1 / at / +1, each year)', '');
  {
    const TOT = ['total_tax', 'fed_total_tax', 'payroll_total', 'ny_tax', 'nj_total_tax'];
    const fam = {};
    const byId = {}; mism.forEach(m => { byId[m.id] = m; });
    scen.filter(s => s.set === 'boundary').forEach(s => {
      const f = s.label.replace(/ T[-+]?1? \(target.*$/, '').replace(/ T \(target.*$/, '');
      const o = fam[f] = fam[f] || { n: 0, any: 0, tot: 0, approx: 0, roots: {} };
      o.n++; if (/approx\)/.test(s.label)) o.approx++;
      const m = byId[s.id];
      if (m) { o.any++; if (m.diffs.some(k => TOT.includes(k))) { o.tot++; o.roots[m.root] = (o.roots[m.root] || 0) + 1; } }
    });
    const fams = Object.entries(fam);
    const approx = fams.filter(([, o]) => o.approx).map(([f]) => f);
    L.push(`${fams.length} threshold families, ${scen.filter(s => s.set === 'boundary').length} scenarios. Families where both sides agree on every pinned scenario: ${fams.filter(([, o]) => !o.any).length}. Families with a tax-total disagreement: ${fams.filter(([, o]) => o.tot).length}.`);
    { const byY = {};
      fams.forEach(([f, o]) => { const y = (f.match(/^(?:swap: )?(\d{4}) /) || [])[1] || '?'; const b = byY[y] = byY[y] || { n: 0, ok: 0, s: 0 }; b.n++; b.s += o.n; if (!o.any) b.ok++; });
      L.push(`Per year: ${Object.keys(byY).sort().map(y => `${y} ${byY[y].ok}/${byY[y].n} families agree (${byY[y].s} scenarios)`).join('; ')}.`); }
    if (approx.length) L.push(`Pins the knob could not land exactly (quantity jumps over the target; nearest value used): ${approx.join('; ')}.`);
    fams.filter(([, o]) => o.tot).forEach(([f, o]) => L.push(`- ${f}: ${o.tot}/${o.n} disagree on tax totals; roots ${Object.entries(o.roots).map(([k, v]) => `${k} (${v})`).join(', ')}.`));
    L.push('');
  }
  L.push(...hsaSection(scen, eng, ref, mism));
  L.push(...njLowSection(scen, eng, ref, mism));
  L.push(...ny10Section(scen, eng, ref, mism));
  L.push(...hfsaSection(scen, eng, ref, mism));
  L.push('## EIC conformance to the research 09 oracle table (all scenarios, independent of the diff)', '');
  {
    let n = 0, eOk = 0, rOk = 0, bothBad = 0; const exE = [], exR = [];
    scen.forEach((s, i) => {
      if (eng[i].error || ref[i].error || statusOf(s.input) !== 'joint' || !DIAG.hasEicOracle(s.input.year)) return;
      // each side is checked against the oracle on its own earned income / AGI / investment income
      const want = DIAG.eicResearch(s.input.year, s.input, eng[i].values), wantR = DIAG.eicResearch(s.input.year, s.input, ref[i].values);
      if (want === 0 && wantR === 0 && eng[i].values.fed_eitc === 0 && ref[i].values.fed_eitc === 0) return;
      n++;
      const e = eng[i].values.fed_eitc === want, r = ref[i].values.fed_eitc === wantR;
      if (e) eOk++; else exE.push({ s, want, got: eng[i].values.fed_eitc });
      if (r) rOk++; else exR.push({ s, want: wantR, got: ref[i].values.fed_eitc });
      if (!e && !r) bothBad++;
    });
    { const py = {};
      scen.forEach((s, i) => {
        if (eng[i].error || ref[i].error || statusOf(s.input) !== 'joint' || !DIAG.hasEicOracle(s.input.year)) return;
        const we = DIAG.eicResearch(s.input.year, s.input, eng[i].values), wr = DIAG.eicResearch(s.input.year, s.input, ref[i].values);
        if (we === 0 && wr === 0 && eng[i].values.fed_eitc === 0 && ref[i].values.fed_eitc === 0) return;
        const o = py[s.input.year] = py[s.input.year] || { n: 0, e: 0, r: 0 };
        o.n++; if (eng[i].values.fed_eitc === we) o.e++; if (ref[i].values.fed_eitc === wr) o.r++;
      });
      L.push(`Per year (EIC scenarios / engine matches oracle / reference matches oracle): ${Object.keys(py).sort().map(y => `${y} ${py[y].n}/${py[y].e}/${py[y].r}`).join('; ')}.`); }
    L.push(`Joint households only (the oracle table is the joint column), 2025 and 2026 only (no 2027 table in tests/oracle-data). Scenarios with any EIC on either side or in the oracle: ${n}. Engine matches the oracle in ${eOk}, reference in ${rOk}; both wrong in ${bothBad} (these are invisible to the diff when both sides agree). Oracle: research 09 EIC Table rows (tests/oracle-data), Worksheet A, qualifying child under 19 or student under 24, both spouses 25-64 (spec: Scope and what is not covered).`);
    const sm = xs => xs.slice().sort((a, b) => complexity(a.s.input) - complexity(b.s.input))[0];
    if (exE.length) { const x = sm(exE); L.push(`- Engine smallest miss #${x.s.id}: \`${compact(x.s.input)}\` engine ${x.got}, oracle ${x.want}.`); }
    if (exR.length) { const x = sm(exR); L.push(`- Reference smallest miss #${x.s.id}: \`${compact(x.s.input)}\` reference ${x.got}, oracle ${x.want}.`); }
    L.push('');
  }
  L.push('## Crashes, NaN, non-integer amounts, missing keys', '');
  if (!failures.length) L.push('None in either implementation.', '');
  else {
    const byProb = {};
    failures.forEach(f => f.problems.forEach(p => { const k = p.replace(/\(.*\)/, '').replace(/\d+(\.\d+)?/g, 'N'); (byProb[k] = byProb[k] || []).push(f); }));
    Object.entries(byProb).forEach(([k, fs_]) => {
      const sm = fs_.slice().sort((a, b) => complexity(a.input) - complexity(b.input))[0];
      L.push(`- ${k}: ${fs_.length} scenarios. Smallest #${sm.id}: \`${compactPlan(sm.input)}\` -> ${sm.problems.join('; ')}`);
    });
    L.push('');
  }
  L.push(...statusSection(scen, eng, ref, mism));
  L.push('## Filing-status invariants (engine and reference)', '');
  L.push(...FSI.md, '');
  L.push(...homeSection(scen, eng, ref, mism));
  const MU = mfsUnsettledSection(scen, eng, ref, mism);
  L.push(...MU.md);
  L.push(...planSection(scen, eng, ref, mism));
  L.push('## Withholding helper invariants (docs/spec.md section 16.11; engine and reference)', '');
  L.push(...PI.md, '');
  L.push(...ssSection(scen, eng, ref, mism));
  L.push(...sgSection(scen, eng, ref, mism));
  L.push(...nextSection(scen, eng, ref, mism));
  L.push('## Next-year invariants (docs/spec.md section 18.13; engine and reference)', '');
  L.push('N1 is section 16.11 on every next-year household with a stub (the helper invariants above include them) plus full agreement on every key; N8 and N9 are page tests. N2 to N7 below run on the page-shaped sets (nextyear-plan-* except nextyear-plan-bad), on READY returns; "active" as section 16.4 defines it: a job, and frequency, checksLeft and payPerCheck all usable.', '');
  L.push(...NXI.md, '', `- ${N10}`, '');
  L.push(...NPS.md);
  L.push('## Next-year plan invariants (docs/spec.md section 20.10; engine and reference)', '');
  L.push('NP1 and NP2 are page tests. Reruns: every nyplan-* and nynew-* household without nextYear (NY1, NY2), with each write on its line (NY6), joint swapped and separate with the other spouse\'s nextYear removed (NY8). NY3 and NY7 run where section 3 changes nothing in the household (the cleaned people equal the input); "not checked" counts the others and households where a side threw.', '');
  L.push(...NPI.md, '');
  L.push(...FPS.md);
  L.push(...NF.md);
  L.push(...PCS.md);
  L.push(...PCI.md);
  L.push('## Extra Social Security invariants (docs/spec.md section 17.7; engine and reference)', '');
  L.push(...SSI.md, '');
  L.push('## New York home invariants (docs/spec.md section 13, home invariants; engine and reference)', '');
  L.push(...HI.md, '');
  L.push('## Engine invariants (joint households)', '');
  L.push(...INV.md);
  const gate = [...invariantGate([['filing-status invariant', FSI.json], ['home invariant', HI.json], ['helper invariant', PI.json],
    ['social security invariant', SSI.json], ['next-year invariant', NXI.json], ['next-year plan invariant', NPI.json],
    ['flat percent invariant', FPI.json]]), ...GATE];
  if (PCS.fail) gate.push(`section 19 functions: ${PCS.fail} calls differ`);
  L.push('', '## Invariant gate', '');
  L.push('Every invariant group above, on both sides, fails the run (exit 1) when it has a failure: filing-status, home, helper, extra Social Security and next-year invariants (N2 to N7, and N10 against the baseline), the NJ no-tax threshold invariants, the NY 2026 gift floor option reruns and the engine invariants. Engine invariants 3b, 7a and 7b list expected exceptions, each with the rule that causes it (shown under them); there only an exception no known rule explains counts as a failure.', '');
  L.push(gate.length ? gate.map(g => `- FAILED: ${g}.`).join('\n') : 'No invariant failures on either side.');
  if (STORE && STORE.reruns.size) throw new Error(`assemble: ${[...STORE.reruns.values()].reduce((a, l) => a + l.length, 0)} reference results in the shard files were never used (shards and this run built different reruns)`);
  if (staleAnchors.length) L.push('', `Stale code anchors (implementation changed after diagnosis; re-check these groups): ${[...new Set(staleAnchors)].join('; ')}.`);
  L.push('', `Run time: ${((Date.now() - t0) / 1000).toFixed(1)}s.`);
  fs.writeFileSync(outPath('report.md'), L.join('\n') + '\n');
  console.log(`scenarios ${total}, agree ${agree} (${(100 * agree / total).toFixed(2)}%), mismatches ${mism.length}, groups ${groupList.length}, failures ${failures.length}`);
  groupList.forEach(g => console.log(`  ${String(g.count).padStart(5)}  ${g.root}  [${g.earliestKeys.slice(0, 3).map(x => x.join(':')).join(' ')}]`));
  console.log(INV.summary.join('\n'));
  console.log(FSI.summary.join('\n'));
  console.log(HI.summary.join('\n'));
  console.log(MU.summary);
  console.log(PI.summary.join('\n'));
  console.log(SSI.summary.join('\n'));
  console.log(NXI.summary.join('\n'));
  console.log(NPI.summary.join('\n'));
  console.log(FPI.summary.join('\n'));
  console.log(NF.summary.join('\n'));
  if (mism.length || failures.length) {
    console.log(`FAILED: ${mism.length} mismatching scenarios, ${failures.length} with crashes, NaN, non-integer amounts or missing keys (see tests/diff/report.md)`);
    process.exitCode = 1;
  }
  if (gate.length) {
    gate.forEach(g => console.log(`FAILED: invariant group ${g}`));
    console.log(`FAILED: ${gate.length} invariant groups with failures (see tests/diff/report.md, "Invariant gate")`);
    process.exitCode = 1;
  }
}

// ---------------------------------------------------------------- married filing separately loops (research 27 loop rule, ruling 12)
function mfsUnsettledSection(scen, eng, ref, mism) {
  const mismIds = new Set(mism.map(m => m.id));
  const G = {};
  let n = 0, e = 0, r = 0, both = 0, agree = 0;
  scen.forEach((s, i) => {
    if (!isMfsUnsettledSet(s.set)) return;
    n++;
    const we = !eng[i].error && notConverged(eng[i], 'engine');
    const wr = !ref[i].error && notConverged(ref[i], 'reference');
    if (we) e++; if (wr) r++; if (we && wr) both++;
    const ok = !mismIds.has(s.id) && !eng[i].error && !ref[i].error;
    if (ok) agree++;
    const k = `${s.set} ${s.input.year}`;
    const o = G[k] = G[k] || { n: 0, agree: 0, e: 0, r: 0 };
    o.n++; if (ok) o.agree++; if (we) o.e++; if (wr) o.r++;
  });
  const line = `married filing separately loop set: ${n} scenarios, did-not-converge warning engine ${e}, reference ${r}, both ${both}; full agreement ${agree}/${n}`;
  const md = ['## Married filing separately loops that may not settle (research 27 loop rule, ruling 12; sets mfs-unsettled-*)', '',
    'Seeded draws in the region where a pair choice can flip each pass (itemized deductions near the separate standard deductions, large state taxes, one and two New York returns, four homes, two years), plus households known to flip (`mfs-unsettled-*-pin`, from `tests/diff/mfs-unsettled-pins.json`).', '',
    `Did-not-converge warning: engine ${e} of ${n}, reference ${r} of ${n}, both ${both}. Full agreement ${agree} of ${n}.`, '',
    '| Set, year | Scenarios | Full agreement | Engine warns | Reference warns |', '|---|---|---|---|---|',
    ...Object.keys(G).sort().map(k => `| ${k} | ${G[k].n} | ${G[k].agree} | ${G[k].e} | ${G[k].r} |`), ''];
  return { md, summary: line };
}

// ---------------------------------------------------------------- payroll HSA scenarios
const isHsaSet = set => set.startsWith('hsa-');
function hsaSection(scen, eng, ref, mism) {
  const L = [];
  const TOT = ['total_tax', 'fed_total_tax', 'payroll_total', 'ny_tax', 'nj_total_tax'];
  const HSA_KEYS = ['hsa_a', 'hsa_b', 'hsa_total'];
  const byId = {}; mism.forEach(m => { byId[m.id] = m; });
  const Y = {};
  scen.forEach((s, i) => {
    if (!isHsaSet(s.set)) return;
    const o = Y[s.input.year] = Y[s.input.year] || { n: 0, agree: 0, tot: 0, hsaKeys: 0, fail: 0, sets: {}, setAgree: {}, keys: {}, roots: {} };
    o.n++; o.sets[s.set] = (o.sets[s.set] || 0) + 1;
    if (eng[i].error || ref[i].error) { o.fail++; return; }
    const m = byId[s.id];
    if (!m) { o.agree++; o.setAgree[s.set] = (o.setAgree[s.set] || 0) + 1; }
    else { m.diffs.forEach(k => { o.keys[k] = (o.keys[k] || 0) + 1; }); o.roots[m.root] = (o.roots[m.root] || 0) + 1; }
    if (TOT.every(k => equalVal(k, eng[i].values[k], ref[i].values[k]))) o.tot++;
    if (HSA_KEYS.every(k => equalVal(k, eng[i].values[k], ref[i].values[k]))) o.hsaKeys++;
  });
  const n = Object.values(Y).reduce((a, o) => a + o.n, 0);
  const ag = Object.values(Y).reduce((a, o) => a + o.agree, 0);
  L.push('## Payroll HSA scenarios (spec: Validation and clamps, Wage definitions; research 12)', '');
  L.push(`Sets hsa-boundary (limit pins at L-1 / L / L+1 per coverage and catch-up, family split across spouses, threshold pins where the HSA moves wages, pre-tax over salary, non-working spouse with hsa; every two-earner pin also spouse-swapped), hsa-grid and hsa-fuzz, generated after the earlier scenarios with their own seed. Full agreement: ${ag} of ${n}.`, '');
  L.push('| Year | HSA scenarios | Full agreement | Tax totals agree | hsa_a/hsa_b/hsa_total agree | Engine or reference threw | Per set (agree/total) | Keys that differ | Root-cause groups |');
  L.push('|---|---|---|---|---|---|---|---|---|');
  Object.keys(Y).sort().forEach(y => {
    const o = Y[y];
    L.push(`| ${y} | ${o.n} | ${o.agree} (${(100 * o.agree / o.n).toFixed(2)}%) | ${o.tot} | ${o.hsaKeys} | ${o.fail} | ${Object.keys(o.sets).map(k => `${k} ${o.setAgree[k] || 0}/${o.sets[k]}`).join(', ')} | ${Object.entries(o.keys).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'} | ${Object.entries(o.roots).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'} |`);
  });
  // HSA boundary families (label without the L-1 / L / L+1 and analytic-target suffixes)
  const fam = {};
  scen.forEach(s => {
    if (s.set !== 'hsa-boundary') return;
    const f = s.label.replace(/ \(analytic target[^)]*\)/, '').replace(/ L([-+]1)?(?= |$)/, '');
    const o = fam[f] = fam[f] || { n: 0, any: 0, tot: 0 };
    o.n++;
    const m = byId[s.id];
    if (m) { o.any++; if (m.diffs.some(k => TOT.includes(k))) o.tot++; }
  });
  const fams = Object.entries(fam);
  L.push('', `HSA boundary families: ${fams.length}; all pins agree in ${fams.filter(([, o]) => !o.any).length}; tax-total disagreement in ${fams.filter(([, o]) => o.tot).length}.`);
  fams.filter(([, o]) => o.any).slice(0, 40).forEach(([f, o]) => L.push(`- ${f}: ${o.any}/${o.n} disagree (${o.tot} on tax totals).`));
  if (fams.filter(([, o]) => o.any).length > 40) L.push(`- ... ${fams.filter(([, o]) => o.any).length - 40} more families in mismatches.json.`);
  L.push('');
  console.log('HSA per year: ' + Object.keys(Y).sort().map(y => `${y} ${Y[y].agree}/${Y[y].n} (threw ${Y[y].fail})`).join(', '));
  return L;
}

// ---------------------------------------------------------------- NJ no-tax threshold (research 13)
const isNjLowSet = set => set.startsWith('nj-low-');
const isNy10Set = set => set.startsWith('ny10-');
function njLowSection(scen, eng, ref, mism) {
  const L = [];
  const byId = {}; mism.forEach(m => { byId[m.id] = m; });
  const TOT = ['total_tax', 'fed_total_tax', 'payroll_total', 'ny_tax', 'nj_total_tax'];
  const Y = {};
  const landMiss = [];
  let pins = 0, landed = 0, swaps = 0;
  scen.forEach((s, i) => {
    if (!isNjLowSet(s.set)) return;
    const o = Y[s.input.year] = Y[s.input.year] || { n: 0, agree: 0, tot: 0, fail: 0, sets: {}, setAgree: {}, keys: {}, roots: {}, below: 0, at: 0, above: 0 };
    o.n++; o.sets[s.set] = (o.sets[s.set] || 0) + 1;
    if (/^swap: /.test(s.label)) swaps++;
    if (eng[i].error || ref[i].error) { o.fail++; return; }
    const g = ref[i].values.nj_gross_income;
    if (g < NJ_LOW_T) o.below++; else if (g === NJ_LOW_T) o.at++; else o.above++;
    const mt = s.label.match(/line29 target (\d+)/);
    if (mt) {
      pins++;
      const T = Number(mt[1]);
      if (ref[i].values.nj_gross_income === T && eng[i].values.nj_gross_income === T) landed++;
      else landMiss.push(`#${s.id} ${s.label}: reference ${ref[i].values.nj_gross_income}, engine ${eng[i].values.nj_gross_income}`);
    }
    const m = byId[s.id];
    if (!m) { o.agree++; o.setAgree[s.set] = (o.setAgree[s.set] || 0) + 1; }
    else { m.diffs.forEach(k => { o.keys[k] = (o.keys[k] || 0) + 1; }); o.roots[m.root] = (o.roots[m.root] || 0) + 1; }
    if (TOT.every(k => equalVal(k, eng[i].values[k], ref[i].values[k]))) o.tot++;
  });
  // No-tax threshold invariants (spec: New Jersey resident rules; section 8 table: line 29 at or below 20,000 joint and
  // head of household, 10,000 single and separate) on both sides, per NJ-1040 return at a New Jersey home, each separate
  // return on its own (earlier sets included). Returns are picked by the reference's line 29, as before.
  const NJ_NO_TAX = { joint: 20000, hoh: 20000, single: 10000, separate: 10000 };
  const inv = { n: 0, earlier: 0, eBad: [], rBad: [] };
  const a9ok = v => v.nj_tax_before_credits === 0 && v.nj_coj_credit === 0 && v.nj_property_deduction === 0 &&
    v.nj_uses_property_deduction === false && v.nj_property_credit === 0 &&
    v.nj_taxable_income === Math.max(0, v.nj_gross_income - v.nj_exemptions) &&
    v.nj_total_tax === -(v.nj_eitc + v.nj_ctc + v.nj_care_credit);
  scen.forEach((s, i) => {
    if (isPlanSet(s.set) || eng[i].error || ref[i].error || homeOf(s.input) !== 'NJ') return;
    const st = statusOf(s.input), T = NJ_NO_TAX[st];
    const rets = x => (st === 'separate' ? (Array.isArray(x.returns) ? x.returns.map(r => r.values) : []) : [x.values]);
    const re = rets(eng[i]), rr = rets(ref[i]);
    const idx = rr.map((v, r) => r).filter(r => rr[r].nj_gross_income <= T);
    if (!idx.length) return;
    inv.n++; if (!isNjLowSet(s.set) && !isNy10Set(s.set)) inv.earlier++;
    if (!idx.every(r => re[r] && a9ok(re[r]))) inv.eBad.push(s.id);
    if (!idx.every(r => a9ok(rr[r]))) inv.rBad.push(s.id);
  });
  gateNote('NJ no-tax threshold invariants', inv.eBad.length, inv.rBad.length);
  const n = Object.values(Y).reduce((a, o) => a + o.n, 0), ag = Object.values(Y).reduce((a, o) => a + o.agree, 0);
  L.push('## NJ no-tax threshold scenarios (spec: New Jersey resident rules, research 13)', '');
  L.push(`Sets nj-low-pin (NJ-1040 line 29 = 19,999 / 20,000 / 20,001 through 12 input mixes: wages only, wages + interest, two NJ earners, NY + NJ workers, NY worker only, 401(k), health premiums, HSA, dependent care FSA, interest above the EIC limit, a mixed NY/NJ household with investments, two earners with 401(k); 6 dependent sets of 0 to 4 children aged 0 to 20; property tax 0 or 4,500; NJ withholding entered or blank; two-earner pins also spouse-swapped: ${swaps}), nj-low-grid (line 29 = 0 to 45,000 every $75) and nj-low-fuzz (odd cents, line 29 about 0 to 45,000), generated after the earlier scenarios with their own seed. Full agreement: ${ag} of ${n}.`);
  L.push(`Pins landing exactly on the line 29 target on both sides (pin and grid sets, checked against each side's nj_gross_income): ${landed} of ${pins}.${landMiss.length ? ' Misses: ' + landMiss.slice(0, 10).join('; ') : ''}`, '');
  L.push('| Year | Scenarios | Full agreement | Tax totals agree | Line 29 < / = / > 20,000 (reference) | Engine or reference threw | Per set (agree/total) | Keys that differ | Root-cause groups |');
  L.push('|---|---|---|---|---|---|---|---|---|');
  Object.keys(Y).sort().forEach(y => {
    const o = Y[y];
    L.push(`| ${y} | ${o.n} | ${o.agree} (${(100 * o.agree / o.n).toFixed(2)}%) | ${o.tot} | ${o.below} / ${o.at} / ${o.above} | ${o.fail} | ${Object.keys(o.sets).map(k => `${k} ${o.setAgree[k] || 0}/${o.sets[k]}`).join(', ')} | ${Object.entries(o.keys).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'} | ${Object.entries(o.roots).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'} |`);
  });
  L.push('', `No-tax threshold invariants (each NJ-1040 return at a New Jersey home, each separate return on its own, with line 29 at or below its status threshold, 20,000 joint and head of household, 10,000 single and separate: line 43 = 0, COJ credit 0, no property deduction or credit, line 42 = max(0, line 29 - exemptions), NJ total = -(NJ EITC + NJ CTC + NJ care credit)) over all ${inv.n} such scenarios (${inv.earlier} from the earlier sets): engine fails ${inv.eBad.length}${inv.eBad.length ? ' (first #' + inv.eBad.slice(0, 5).join(', #') + ')' : ''}, reference fails ${inv.rBad.length}${inv.rBad.length ? ' (first #' + inv.rBad.slice(0, 5).join(', #') + ')' : ''}. Until 2026-12-14 this check used 20,000 for every status, summed the two separate returns and also ran at New York homes (NJ-1040NR, other line definitions), so 6,149 of 73,188 scenarios failed on both sides, every one outside the rule it checks.`, '');
  console.log('NJ-low per year: ' + Object.keys(Y).sort().map(y => `${y} ${Y[y].agree}/${Y[y].n}`).join(', ') + `; pins landed ${landed}/${pins}; NJ no-tax invariant fails engine ${inv.eBad.length} reference ${inv.rBad.length} of ${inv.n}`);
  return L;
}

// ---------------------------------------------------------------- NY 2026 gift floor option false (research 05)
// Reruns: 2025 with the option true (must equal false); 2026 option-missing with explicit false (must be equal).
function ny10Reruns(scen) {
  const idx = [];
  scen.forEach((s, i) => { if (isNy10Set(s.set)) idx.push(i); });
  return idx.filter(i => scen[i].input.year !== 2026 || /option missing/.test(scen[i].label)).map(i => {
    const x = JSON.parse(JSON.stringify(scen[i].input));
    x.options = Object.assign({}, x.options, { ny2026CharityUsesFederalFloor: x.year !== 2026 });
    return { i, x };
  });
}
function ny10Section(scen, eng, ref, mism) {
  const L = [];
  const byId = {}; mism.forEach(m => { byId[m.id] = m; });
  const Y = {};
  scen.forEach((s, i) => {
    if (!isNy10Set(s.set)) return;
    const o = Y[s.input.year] = Y[s.input.year] || { n: 0, agree: 0, fail: 0, missing: 0, item: 0, over60: 0, over1m: 0, keys: {}, roots: {} };
    o.n++;
    if (/option missing/.test(s.label)) o.missing++;
    if (eng[i].error || ref[i].error) { o.fail++; return; }
    if (ref[i].values.ny_itemizes) o.item++;
    if (s.input.donations > 0.6 * ref[i].values.fed_agi) o.over60++;
    if (ref[i].values.ny_federal_agi > 1000000) o.over1m++;
    const m = byId[s.id];
    if (!m) o.agree++; else { m.diffs.forEach(k => { o.keys[k] = (o.keys[k] || 0) + 1; }); o.roots[m.root] = (o.roots[m.root] || 0) + 1; }
  });
  const re = ny10Reruns(scen);
  const rr = STORE ? referenceResults(re.map(r => r.x), 'ny10 reruns')
    : JSON.parse(spawnSync('python3', ['-B', REF_RUNNER], { input: JSON.stringify(re.map(r => r.x)), maxBuffer: 1 << 30, encoding: 'utf8' }).stdout);
  const same = (a, b) => ORDER.every(k => equalVal(k, a[k], b[k]));
  const R = {};
  re.forEach((r, j) => {
    const y = r.x.year, o = R[y] = R[y] || { n: 0, e: 0, r: 0, eBad: [], rBad: [] };
    o.n++;
    const e2 = rerunEngine(r.x, 'ny10 reruns');
    if (!e2.error && !eng[r.i].error && same(e2.values, eng[r.i].values)) o.e++; else o.eBad.push(scen[r.i].id);
    if (!rr[j].error && !ref[r.i].error && same(rr[j].values, ref[r.i].values)) o.r++; else o.rBad.push(scen[r.i].id);
  });
  const n = Object.values(Y).reduce((a, o) => a + o.n, 0), ag = Object.values(Y).reduce((a, o) => a + o.agree, 0);
  L.push('## NY 2026 gift floor option false (spec: New York nonresident rules, Options; research 05)', '');
  L.push(`Sets ny10-pin (2026: NY AGI at 100,000 / 200,000 / 475,000 / 525,000 / 1,000,000 / 10,000,000 -1 / at / +1 with gifts 0, 0.5%, 10%, 60%, 65% of income, itemizer or not; NY AGI above 1,000,000 with gifts 0 to 120% of income) and ny10-fuzz, own seed, options.ny2026CharityUsesFederalFloor false, every 4th 2026 scenario with the option missing. Full agreement: ${ag} of ${n}.`, '');
  L.push('| Year | Scenarios | Full agreement | Option missing | NY itemizers (reference) | Gifts > 60% of AGI | NY AGI > 1,000,000 | Threw | Keys that differ | Root-cause groups |');
  L.push('|---|---|---|---|---|---|---|---|---|---|');
  Object.keys(Y).sort().forEach(y => {
    const o = Y[y];
    L.push(`| ${y} | ${o.n} | ${o.agree} (${(100 * o.agree / o.n).toFixed(2)}%) | ${o.missing} | ${o.item} | ${o.over60} | ${o.over1m} | ${o.fail} | ${Object.entries(o.keys).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'} | ${Object.entries(o.roots).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'} |`);
  });
  L.push('', 'Reruns (each side against itself, every output key): ' + Object.keys(R).sort().map(y => {
    const o = R[y];
    return `${y} ${y === '2026' ? 'option missing == explicit false' : 'option false == option true'}: engine ${o.e}/${o.n}${o.eBad.length ? ' (first #' + o.eBad.slice(0, 5).join(', #') + ')' : ''}, reference ${o.r}/${o.n}${o.rBad.length ? ' (first #' + o.rBad.slice(0, 5).join(', #') + ')' : ''}`;
  }).join('; ') + '.', '');
  gateNote('NY 2026 gift floor option reruns', Object.values(R).reduce((a, o) => a + o.eBad.length, 0), Object.values(R).reduce((a, o) => a + o.rBad.length, 0));
  console.log('NY10 per year: ' + Object.keys(Y).sort().map(y => `${y} ${Y[y].agree}/${Y[y].n}`).join(', ') + '; reruns ' + Object.keys(R).sort().map(y => `${y} e ${R[y].e}/${R[y].n} r ${R[y].r}/${R[y].n}`).join(', '));
  return L;
}

// ---------------------------------------------------------------- health FSA through payroll
const isHfsaSet = set => set.startsWith('hfsa-');
const HFSA_KEYS = ['health_fsa_a', 'health_fsa_b', 'health_fsa_total'];
const hasHealthFsa = inp => (inp.spouses || []).some(sp => sp.healthFsa != null && Number(sp.healthFsa) !== 0);
function hfsaSection(scen, eng, ref, mism) {
  const L = [];
  const byId = {}; mism.forEach(m => { byId[m.id] = m; });
  const TOT = ['total_tax', 'fed_total_tax', 'payroll_total', 'ny_tax', 'nj_total_tax'];
  // Split every scenario by whether its input carries a health FSA; earlier sets never do.
  const G = { with: { n: 0, agree: 0, fail: 0, keys: {}, roots: {} }, other: { n: 0, agree: 0, agreeExNew: 0, fail: 0, keys: {}, roots: {} } };
  const Y = {};
  scen.forEach((s, i) => {
    const g = hasHealthFsa(s.input) ? G.with : G.other;
    g.n++;
    if (eng[i].error || ref[i].error) { g.fail++; return; }
    const m = byId[s.id];
    if (!m) g.agree++; else { m.diffs.forEach(k => { g.keys[k] = (g.keys[k] || 0) + 1; }); g.roots[m.root] = (g.roots[m.root] || 0) + 1; }
    if (g === G.other && (!m || m.diffs.every(k => HFSA_KEYS.includes(k)))) g.agreeExNew++;
    if (!isHfsaSet(s.set)) return;
    const o = Y[s.input.year] = Y[s.input.year] || { n: 0, agree: 0, tot: 0, fsaKeys: 0, sets: {}, setAgree: {}, keys: {}, roots: {} };
    o.n++; o.sets[s.set] = (o.sets[s.set] || 0) + 1;
    if (!m) { o.agree++; o.setAgree[s.set] = (o.setAgree[s.set] || 0) + 1; }
    else { m.diffs.forEach(k => { o.keys[k] = (o.keys[k] || 0) + 1; }); o.roots[m.root] = (o.roots[m.root] || 0) + 1; }
    if (TOT.every(k => equalVal(k, eng[i].values[k], ref[i].values[k]))) o.tot++;
    if (HFSA_KEYS.every(k => equalVal(k, eng[i].values[k], ref[i].values[k]))) o.fsaKeys++;
  });
  const fmt = o => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none';
  L.push('## Health FSA through payroll (spec: Wage definitions, Validation and clamps)', '');
  L.push(`Sets hfsa-boundary (per-spouse limit 3,300 / 3,400 at L-1 / L / L+1 / far above for A, B and both; with payroll HSA, health premiums, dependent care FSA, 401(k); pre-tax over salary; non-working and salary-0 spouses; NJ line 29 at 19,999 / 20,000 / 20,001; EIC, ACTC, tax table, Social Security base, Additional Medicare, NIIT and CTC pins on wages after the FSA; incomes 260,000 to 2,500,000; two-earner pins also spouse-swapped), hfsa-grid, hfsa-fuzz (fuzz households plus health FSA, 30% also payroll HSA) and hfsa-njlow-fuzz (NJ-low fuzz plus health FSA), own seed, appended last.`, '');
  L.push(`Scenarios with a health FSA input: ${G.with.agree} of ${G.with.n} agree on every key (threw ${G.with.fail}). Keys that differ: ${fmt(G.with.keys)}. Root-cause groups: ${fmt(G.with.roots)}.`);
  L.push(`All other scenarios: ${G.other.agree} of ${G.other.n} agree on every key (threw ${G.other.fail}); ${G.other.agreeExNew} agree on every key other than the three new health_fsa_* keys. Keys that differ: ${fmt(G.other.keys)}.`, '');
  L.push('| Year | Health FSA set scenarios | Full agreement | Tax totals agree | health_fsa_a/b/total agree | Per set (agree/total) | Keys that differ | Root-cause groups |');
  L.push('|---|---|---|---|---|---|---|---|');
  Object.keys(Y).sort().forEach(y => {
    const o = Y[y];
    L.push(`| ${y} | ${o.n} | ${o.agree} (${(100 * o.agree / o.n).toFixed(2)}%) | ${o.tot} | ${o.fsaKeys} | ${Object.keys(o.sets).map(k => `${k} ${o.setAgree[k] || 0}/${o.sets[k]}`).join(', ')} | ${fmt(o.keys)} | ${fmt(o.roots)} |`);
  });
  L.push('');
  console.log(`health FSA: with health FSA ${G.with.agree}/${G.with.n} (threw ${G.with.fail}); all other scenarios ${G.other.agree}/${G.other.n} (excluding new keys ${G.other.agreeExNew}, threw ${G.other.fail}); per year ` +
    Object.keys(Y).sort().map(y => `${y} ${Y[y].agree}/${Y[y].n}`).join(', '));
  return L;
}

// ---------------------------------------------------------------- invariants
const d0 = x => x && x.detail && Array.isArray(x.detail.wages);
function runInvariants(scen, eng) {
  const md = [], summary = [], json = {};
  const ok = scen.map((s, i) => !eng[i].error);
  const sumFails = [], thFails = [], dsMismatch = [], dsNeg = [], swapFails = [], njnjFails = [], yearSame = [];
  const dollarDrops = [], cliffs = [], invErrors = [], nyPctFails = [];

  scen.forEach((s, i) => {
    // ssx-* households carry Yonkers jobs at a New Jersey home; they have their own invariants (section 17.7)
    if (!ok[i] || statusOf(s.input) !== 'joint' || homeOf(s.input) !== 'NJ' || isHomeSet(s.set) || isSsSet(s.set) || !d0(eng[i])) return;
    if ((isNextSet(s.set) || s.set.startsWith('sgx-')) && spousesOf(s.input).some(sp => sp && sp.workInYonkers)) return;     // Yonkers earnings tax: home invariants' ground
    const v = eng[i].values, d = eng[i].detail;
    // 1. total_tax = sum of parts
    const parts = v.fed_total_tax + v.payroll_total + v.ny_tax + v.nj_total_tax;
    if (parts !== v.total_tax) sumFails.push({ id: s.id, total: v.total_tax, parts });
    // 2. take_home identity
    const pretax = d.wages.reduce((a, w) => a + (w.salary - w.box1), 0);
    const th = roundHalfUp(v.gross_income - v.total_tax - pretax);
    if (th !== v.take_home) thFails.push({ id: s.id, take_home: v.take_home, expected: th });
    // 3. donation savings
    const z = JSON.parse(JSON.stringify(s.input)); z.donations = 0;
    const r0 = engineValues(z, invErrors);
    if (!r0) return;
    const ds = r0.total_tax - v.total_tax;
    if (ds !== v.donation_savings) dsMismatch.push({ id: s.id, reported: v.donation_savings, rerun: ds });
    if (v.donation_savings < 0) dsNeg.push({ id: s.id, s, v, r0, ds: v.donation_savings,
      dFed: v.fed_total_tax - r0.fed_total_tax, dNy: v.ny_tax - r0.ny_tax, dNj: v.nj_total_tax - r0.nj_total_tax });
    // 4. swap spouses
    const w = JSON.parse(JSON.stringify(s.input));
    w.spouses = [w.spouses[1], w.spouses[0]];
    if (w.dcfsa) w.dcfsa.spouse = w.dcfsa.spouse === 1 ? 0 : 1;
    const sv = engineValues(w, invErrors);
    if (!sv) return;
    const sd = HOUSEHOLD_TOTALS.filter(k => sv[k] !== v[k]);
    if (sd.length) swapFails.push({ id: s.id, s, keys: sd, a: pickv(v, sd), b: pickv(sv, sd) });
    // 4b. NY source cannot exceed the federal column (research 03 IT-203 line 1: "cannot exceed the amount entered in the Federal amount column")
    if (v.ny_source_income > v.ny_federal_agi || v.ny_income_pct > 1) nyPctFails.push({ id: s.id, s, src: v.ny_source_income, fagi: v.ny_federal_agi, pct: v.ny_income_pct, wagesA: v.fed_wages_a, wagesB: v.fed_wages_b, nyA: v.ny_source_wages_a, nyB: v.ny_source_wages_b });
    // 5. NJ/NJ couple (or NJ/none): every ny_ amount 0
    if (!s.input.spouses.some(x => x.workState === 'NY')) {
      const bad = Object.keys(v).filter(k => k.startsWith('ny_') && v[k] !== 0 && v[k] !== false);
      if (bad.length) njnjFails.push({ id: s.id, keys: bad });
    }
    // 6. year switch
    const y = JSON.parse(JSON.stringify(s.input)); y.year = { 2025: 2026, 2026: 2025, 2027: 2026 }[s.input.year];
    const yv = engineValues(y, invErrors);
    if (!yv) return;
    if (Object.keys(v).every(k => equalVal(k, v[k], yv[k]))) yearSame.push({ id: s.id, s, gross: v.gross_income });
    // 7. monotonicity in salary: +$1 and +$100 on the first working spouse
    const j = s.input.spouses[0].workState !== 'none' ? 0 : (s.input.spouses[1].workState !== 'none' ? 1 : -1);
    if (j >= 0 && (Number(s.input.spouses[j].salary) || 0) >= 0) {
      const p1 = JSON.parse(JSON.stringify(s.input)); p1.spouses[j].salary = Math.max(0, Number(p1.spouses[j].salary) || 0) + 1;
      const v1 = engineValues(p1, invErrors);
    if (!v1) return;
      if (v.total_tax - v1.total_tax > 3) dollarDrops.push({ id: s.id, s, j, delta: v1.total_tax - v.total_tax, driver: driver(v, v1), base: v, next: v1 });
      const p100 = JSON.parse(JSON.stringify(s.input)); p100.spouses[j].salary = Math.max(0, Number(p100.spouses[j].salary) || 0) + 100;
      const v100 = engineValues(p100, invErrors);
    if (!v100) return;
      const dt = v100.total_tax - v.total_tax;
      if (dt < 0 || dt > 1500) cliffs.push({ id: s.id, s, j, delta: dt, driver: driver(v, v100), base: v, next: v100 });
    }
  });
  function pickv(v, ks) { const o = {}; ks.forEach(k => { o[k] = v[k]; }); return o; }
  // Which component moved total_tax the most (credits count with sign as tax effect).
  function driver(a, b) {
    const comps = { fed_regular_tax: 1, fed_amt: 1, fed_care_credit: -1, fed_ctc_nonrefundable: -1, fed_actc: -1, fed_eitc: -1,
      fed_niit: 1, fed_addl_medicare: 1, payroll_total: 1, ny_tax: 1, nj_tax_before_credits: 1, nj_coj_credit: -1,
      nj_property_credit: -1, nj_ctc: -1, nj_eitc: -1, nj_care_credit: -1 };
    let best = null, bv = 0;
    for (const [k, sg] of Object.entries(comps)) { const dv = sg * (b[k] - a[k]); if (Math.abs(dv) > Math.abs(bv)) { bv = dv; best = k; } }
    return { key: best, effect: bv };
  }
  const C = compact;

  md.push(`Checked on the ${scen.filter((s, i) => ok[i] && statusOf(s.input) === 'joint' && !isSsSet(s.set) && d0(eng[i])).length} joint scenarios the engine computed (single, head of household and separate households have their own invariants above).`, '');
  md.push(`1. total_tax = fed_total_tax + payroll_total + ny_tax + nj_total_tax: ${sumFails.length ? sumFails.length + ' FAILURES, e.g. ' + JSON.stringify(sumFails[0]) : 'holds everywhere'}.`);
  md.push(`2. take_home = gross_income - total_tax - (401(k) + health premiums + health FSA + payroll HSA + dependent care FSA): ${thFails.length ? thFails.length + ' FAILURES, e.g. ' + JSON.stringify(thFails[0]) : 'holds everywhere'}.`);
  md.push(`3a. donation_savings equals the rerun with donations 0: ${dsMismatch.length ? dsMismatch.length + ' FAILURES, e.g. ' + JSON.stringify(dsMismatch[0]) : 'holds everywhere'}.`);
  if (!dsNeg.length) md.push('3b. donation_savings is never negative.');
  else {
    const sm = dsNeg.slice().sort((a, b) => complexity(a.s.input) - complexity(b.s.input))[0];
    const byCause = {};
    dsNeg.forEach(x => { const k = DIAG.negativeSavingsCause(x); (byCause[k] = byCause[k] || []).push(x); });
    md.push(`3b. donation_savings NEGATIVE in ${dsNeg.length} scenarios (worst ${Math.min(...dsNeg.map(x => x.ds))}).`);
    Object.entries(byCause).sort((a, b) => b[1].length - a[1].length).forEach(([k, xs]) => {
      const s2 = xs.slice().sort((a, b) => complexity(a.s.input) - complexity(b.s.input))[0];
      md.push(`   - ${k}: ${xs.length} scenarios, worst ${Math.min(...xs.map(x => x.ds))}. Smallest #${s2.id}: \`${C(s2.s.input)}\` savings ${s2.ds} (fed ${s2.dFed >= 0 ? '+' : ''}${s2.dFed}, NY ${s2.dNy >= 0 ? '+' : ''}${s2.dNy}, NJ ${s2.dNj >= 0 ? '+' : ''}${s2.dNj} with donations vs without). ${DIAG.negativeSavingsNote(k)}`);
    });
    md.push(`   Smallest overall: #${sm.id}.`);
  }
  md.push(`4. Swapping spouse A and B (dcfsa.spouse swapped) leaves household totals unchanged: ${swapFails.length ? swapFails.length + ' FAILURES' : 'holds everywhere'}.`);
  if (swapFails.length) {
    const byK = {};
    swapFails.forEach(x => { const k = DIAG.swapCause(x); (byK[k] = byK[k] || []).push(x); });
    Object.entries(byK).forEach(([k, xs]) => {
      const sm = xs.slice().sort((a, b) => complexity(a.s.input) - complexity(b.s.input))[0];
      md.push(`   - ${k}: ${xs.length} scenarios. Smallest #${sm.id}: \`${C(sm.s.input)}\` A-B: ${JSON.stringify(sm.a)} vs swapped ${JSON.stringify(sm.b)}`);
    });
  }
  if (invErrors.length) md.push(`Engine threw on ${invErrors.length} perturbed reruns (first: ${invErrors[0]}).`);
  if (!nyPctFails.length) md.push('4b. NY source income never exceeds the federal column (ny_income_pct <= 1).');
  else {
    const sm = nyPctFails.slice().sort((a, b) => complexity(a.s.input) - complexity(b.s.input))[0];
    md.push(`4b. NY source income above the federal column (ny_income_pct > 1) in ${nyPctFails.length} scenarios; IT-203 line 1 NY column "cannot exceed the amount entered in the Federal amount column" (research 03). Smallest #${sm.id}: \`${C(sm.s.input)}\` NY source ${sm.src} vs federal AGI ${sm.fagi}, pct ${sm.pct}; fed_wages_a/b ${sm.wagesA}/${sm.wagesB} vs ny_source_wages_a/b ${sm.nyA}/${sm.nyB}. ${renderRefs(DIAG.nyPctNote)}`);
  }
  md.push(`5. No NY worker -> every ny_ value 0: ${njnjFails.length ? njnjFails.length + ' FAILURES, e.g. ' + JSON.stringify(njnjFails[0]) : 'holds everywhere'}.`);
  const yearSameNonzero = yearSame.filter(x => x.gross > 0);
  md.push(`6. Year switch (2025 -> 2026, 2026 -> 2025, 2027 -> 2026) changes results: identical outputs in ${yearSame.length} scenarios, ${yearSameNonzero.length} of them with gross income > 0${yearSameNonzero.length ? ', e.g. #' + yearSameNonzero[0].id + ' `' + C(yearSameNonzero[0].s.input) + '`' : ''}.`);
  // Monotonicity
  md.push(`7a. +$1 salary lowers total_tax by more than $3: ${dollarDrops.length} scenarios.`);
  const ddBy = {};
  dollarDrops.forEach(x => { (ddBy[x.driver.key] = ddBy[x.driver.key] || []).push(x); });
  Object.entries(ddBy).sort((a, b) => b[1].length - a[1].length).forEach(([k, xs]) => {
    const sm = xs.slice().sort((a, b) => complexity(a.s.input) - complexity(b.s.input))[0];
    md.push(`   - driver ${k}: ${xs.length}, largest drop ${Math.min(...xs.map(x => x.delta))}. Smallest #${sm.id} (spouse ${'AB'[sm.j]} +$1): \`${C(sm.s.input)}\` total change ${sm.delta}. ${DIAG.cliffExplanation(k, sm)}`);
    const subs = {}; xs.forEach(x => { const n = DIAG.cliffExplanation(k, x); subs[n] = (subs[n] || 0) + 1; });
    if (Object.keys(subs).length > 1) Object.entries(subs).forEach(([n, c]) => md.push(`     - ${c} x: ${n}`));
  });
  md.push(`7b. +$100 salary: total_tax falls, or rises by more than $1,500: ${cliffs.length} scenarios (${cliffs.filter(c => c.delta < 0).length} falls, ${cliffs.filter(c => c.delta > 1500).length} jumps > $1,500).`);
  const clBy = {};
  cliffs.forEach(x => { const k = (x.delta < 0 ? 'fall' : 'jump') + ' / ' + x.driver.key; (clBy[k] = clBy[k] || []).push(x); });
  Object.entries(clBy).sort((a, b) => b[1].length - a[1].length).forEach(([k, xs]) => {
    const sm = xs.slice().sort((a, b) => complexity(a.s.input) - complexity(b.s.input))[0];
    const ext = xs.reduce((m, x) => (Math.abs(x.delta) > Math.abs(m) ? x.delta : m), 0);
    md.push(`   - ${k}: ${xs.length}, extreme ${ext}. Smallest #${sm.id} (spouse ${'AB'[sm.j]} +$100): \`${C(sm.s.input)}\` total change ${sm.delta}. ${DIAG.cliffExplanation(sm.driver.key, sm)}`);
    const subs = {}; xs.forEach(x => { const n = DIAG.cliffExplanation(x.driver.key, x); subs[n] = (subs[n] || 0) + 1; });
    if (Object.keys(subs).length > 1) Object.entries(subs).forEach(([n, c]) => md.push(`     - ${c} x: ${n}`));
  });

  {
    const unexplainedNeg = dsNeg.filter(x => /^Not explained/.test(DIAG.negativeSavingsNote(DIAG.negativeSavingsCause(x)))).length;
    const unexplainedCliff = [...dollarDrops, ...cliffs].filter(x => !DIAG.cliffExplanation(x.driver.key, x)).length;
    [['1 (sum of parts)', sumFails.length], ['2 (take_home)', thFails.length], ['3a (donation_savings rerun)', dsMismatch.length],
      ['3b (negative donation_savings no known rule explains)', unexplainedNeg], ['4 (swap)', swapFails.length], ['4b (NY source above the federal column)', nyPctFails.length],
      ['5 (no NY worker)', njnjFails.length], ['6 (year switch changes nothing, gross income above 0)', yearSameNonzero.length],
      ['7a/7b (salary raise lowers the tax or jumps, no known rule explains)', unexplainedCliff], ['reruns threw', invErrors.length]]
      .forEach(([k, c]) => gateNote(`engine invariant ${k}`, c, 0));
  }
  summary.push(`invariants: sum ${sumFails.length}, take_home ${thFails.length}, savings mismatch ${dsMismatch.length}, savings<0 ${dsNeg.length}, swap ${swapFails.length}, njnj ${njnjFails.length}, year-same(gross>0) ${yearSameNonzero.length}, +$1 drops ${dollarDrops.length}, +$100 cliffs ${cliffs.length}`);
  const slim = x => ({ id: x.id, label: x.s && x.s.label, input: x.s && x.s.input, delta: x.delta, driver: x.driver, ds: x.ds, keys: x.keys, a: x.a, b: x.b });
  json.nyPctAboveOne = nyPctFails.map(x => ({ id: x.id, input: x.s.input, src: x.src, fagi: x.fagi, pct: x.pct }));
  json.sumFails = sumFails; json.takeHomeFails = thFails; json.donationSavingsMismatch = dsMismatch;
  json.donationSavingsNegative = dsNeg.map(x => ({ id: x.id, label: x.s.label, input: x.s.input, ds: x.ds, dFed: x.dFed, dNy: x.dNy, dNj: x.dNj }));
  json.swapFails = swapFails.map(slim); json.noNyFails = njnjFails; json.yearSame = yearSame.map(x => ({ id: x.id, gross: x.gross }));
  json.dollarDrops = dollarDrops.map(slim); json.cliffs = cliffs.map(slim);
  return { md, summary, json };
}

// ---------------------------------------------------------------- AMT and the 2026 itemized limitation
// docs/spec.md section 6 "AMT and the itemized limitation": sets amt-limit-cross, amt-limit-phase, amt-limit-fuzz.
const isAmtLimitSet = set => set.startsWith('amt-limit-');
function amtLimitLine(scen, eng, ref, mismSet) {
  const G = {};
  scen.forEach((s, i) => {
    if (!isAmtLimitSet(s.set)) return;
    const k = `${s.set.replace('amt-limit-', '')} ${s.input.year}`;
    const o = G[k] = G[k] || { n: 0, agree: 0, amt: 0, threw: 0 };
    o.n++;
    if (eng[i].error || ref[i].error) { o.threw++; return; }
    if (!mismSet.has(s.id)) o.agree++;
    if (eng[i].values.fed_amt > 0 || ref[i].values.fed_amt > 0) o.amt++;
  });
  const ks = Object.keys(G).sort();
  const n = ks.reduce((a, k) => a + G[k].n, 0), ag = ks.reduce((a, k) => a + G[k].agree, 0);
  const line = `AMT and the 2026 itemized limitation (sets amt-limit-cross, amt-limit-phase, amt-limit-fuzz; all four statuses, 2025 control): ${ag} of ${n} agree on every key. Per set and year (agree/total, AMT owed on either side, threw): ${ks.map(k => `${k} ${G[k].agree}/${G[k].n}, AMT ${G[k].amt}, threw ${G[k].threw}`).join('; ')}.`;
  console.log(`AMT limitation sets agree ${ag}/${n}`);
  return line;
}

// ---------------------------------------------------------------- filing statuses: report and invariants
const isFsSet = set => set.startsWith('fs-');
const TOT_KEYS = ['total_tax', 'fed_total_tax', 'payroll_total', 'ny_tax', 'nj_total_tax'];
function statusSection(scen, eng, ref, mism) {
  const L = ['## Filing statuses (per status, engine vs reference)', ''];
  const mismById = {}; mism.forEach(m => { mismById[m.id] = m; });
  const G = {};
  scen.forEach((s, i) => {
    const g = statusGroup(s.input), y = s.input.year;
    for (const key of [g, `${g} ${y}`]) {
      const o = G[key] = G[key] || { n: 0, agree: 0, tot: 0, eThrew: 0, rThrew: 0, warnSame: 0, both: 0 };
      o.n++;
      if (eng[i].error) o.eThrew++;
      if (ref[i].error) o.rThrew++;
      if (eng[i].error || ref[i].error) continue;
      o.both++;
      if (!mismById[s.id]) o.agree++;
      const sep = statusOf(s.input) === 'separate';
      const tot = TOT_KEYS.every(k => equalVal(k, eng[i].values[k], ref[i].values[k]) &&
        (!sep || [0, 1].every(j => eng[i].returns && eng[i].returns[j] && equalVal(k, eng[i].returns[j].values[k], ref[i].returns[j].values[k]))));
      if (tot) o.tot++;
      if (sortedWarnings(eng[i]) === sortedWarnings(ref[i])) o.warnSame++;
    }
  });
  L.push('Separate households compare the household values and both returns (keys `returns[0].x`, `returns[1].x`); every status compares the result\'s `filingStatus`. "unknown" = a filingStatus value that is not one of the four, computed as joint.', '');
  L.push('| Status (year) | Scenarios | Full agreement | Tax totals agree | Warnings identical | Engine threw | Reference threw |');
  L.push('|---|---|---|---|---|---|---|');
  const order = ['joint', 'unknown', 'single', 'hoh', 'separate'];
  const rows = Object.keys(G).sort((a, b) => order.indexOf(a.split(' ')[0]) - order.indexOf(b.split(' ')[0]) || a.localeCompare(b));
  rows.forEach(k => { const o = G[k]; L.push(`| ${k} | ${o.n} | ${o.agree} | ${o.tot} | ${o.warnSame} | ${o.eThrew} | ${o.rThrew} |`); });
  L.push('');
  console.log('per status: ' + order.filter(k => G[k]).map(k => `${k} ${G[k].agree}/${G[k].n} (engine threw ${G[k].eThrew}, reference threw ${G[k].rThrew})`).join(', '));
  // engine / reference crashes per status, by message
  const crashes = {};
  scen.forEach((s, i) => {
    for (const [x, who] of [[eng[i], 'engine'], [ref[i], 'reference']]) {
      if (!x.error) continue;
      const k = `${statusGroup(s.input)} / ${who}: ${String(x.error).split('\n')[0].slice(0, 160)}`;
      (crashes[k] = crashes[k] || []).push(s);
    }
  });
  if (Object.keys(crashes).length) {
    L.push('Crashes by status and message:', '');
    Object.entries(crashes).sort((a, b) => b[1].length - a[1].length).slice(0, 30).forEach(([k, ss]) => {
      const sm = ss.slice().sort((a, b) => complexity(a.input) - complexity(b.input))[0];
      L.push(`- ${k}: ${ss.length} scenarios. Smallest #${sm.id} (${sm.label}).`);
    });
    L.push('');
  }
  // mismatches grouped by status, then by the first differing key
  L.push('### Mismatches by status and first differing key', '');
  const byS = {};
  mism.forEach(m => { const g = byS[m.status] = byS[m.status] || {}; (g[m.earliest] = g[m.earliest] || []).push(m); });
  if (!Object.keys(byS).length) L.push('None.', '');
  order.filter(st => byS[st]).forEach(st => {
    const g = byS[st];
    const n = Object.values(g).reduce((a, x) => a + x.length, 0);
    L.push(`**${st}**: ${n} mismatching scenarios. First differing key: ${Object.entries(g).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => `${k} ${v.length}`).join(', ')}.`, '');
    Object.entries(g).sort((a, b) => b[1].length - a[1].length).slice(0, 15).forEach(([k, ms]) => {
      const sm = ms.slice().sort((a, b) => complexity(a.input) - complexity(b.input))[0];
      const sets = {}; ms.forEach(m => { sets[m.set] = (sets[m.set] || 0) + 1; });
      L.push(`- \`${k}\` (${ms.length}; sets ${JSON.stringify(sets)}). Smallest #${sm.id} (${sm.label}): \`${compactFs(sm.input)}\``);
      const ks = sm.diffs.slice(0, 8);
      L.push(`  - engine: \`${JSON.stringify(pickSome(sm.engine, ks))}\`; reference: \`${JSON.stringify(pickSome(sm.reference, ks))}\`${sm.diffs.length > 8 ? ` (+${sm.diffs.length - 8} more keys)` : ''}`);
    });
    L.push('');
  });
  return L;
}
function pickSome(o, ks) { const r = {}; ks.forEach(k => { r[k] = o[k]; }); return r; }
function compactFs(inp) {
  const o = JSON.parse(compact(inp));
  if (inp.filingStatus !== undefined) o.filingStatus = inp.filingStatus;
  if (inp.allocation !== undefined) o.allocation = inp.allocation;
  if ((inp.dependents || []).some(d => d.claimedBy !== undefined)) o.claimedBy = inp.dependents.map(d => d.claimedBy);
  return JSON.stringify(o);
}

// Draft section 13 invariants 1 to 6, checked on both implementations. Each check reruns a changed input.
function statusInvariants(scen, eng, ref) {
  const V = statusInvariantCases(scen);
  const engV = V.map(v => rerunEngine(v.input, 'invariants'));
  const refV = referenceResults(V.map(v => v.input), 'invariants');
  return statusInvariantResults(scen, eng, ref, V, engV, refV);
}
function statusInvariantCases(scen) {
  const V = [];   // {kind, i, input}
  const valid01 = v => v === 0 || v === 1;
  scen.forEach((s, i) => {
    if (isPlanSet(s.set) || isNextPlanSet(s.set) || isNpSet(s.set)) return;     // helper sets and nyplan-* (NY2 checks the existing outputs instead);: helper invariant 2 checks the existing outputs instead
    const inp = s.input, st = statusOf(inp), g = statusGroup(inp);
    if (g === 'joint') {        // invariant 1: "joint" and a missing filingStatus give identical results
      const x = clone(inp);
      if (x.filingStatus === 'joint') delete x.filingStatus; else x.filingStatus = 'joint';
      V.push({ kind: 'joint-explicit', i, input: x });
    }
    if (st === 'single' || st === 'hoh') {   // invariant 2: one-person ignores Spouse 2, dcfsa.spouse, allocation, claimedBy
      const x = clone(inp);
      x.spouses = [x.spouses[0], { workState: 'none', salary: 0 }];
      if (x.dcfsa) x.dcfsa.spouse = 0;
      delete x.allocation;
      (x.dependents || []).forEach(d => { delete d.claimedBy; });
      V.push({ kind: 'one-person', i, input: x });
    }
    if (st === 'separate') {
      // invariant 3: swap, holds when every claimedBy and childcareSpouse is given explicitly
      const a = inp.allocation && typeof inp.allocation === 'object' && !Array.isArray(inp.allocation) ? inp.allocation : null;
      const explicit = (inp.dependents || []).every(d => valid01(d.claimedBy)) && a && valid01(a.childcareSpouse) &&
        inp.dcfsa && valid01(inp.dcfsa.spouse);
      if (explicit) {
        const x = clone(inp);
        x.spouses = [x.spouses[1], x.spouses[0]];
        x.dcfsa.spouse = 1 - x.dcfsa.spouse;
        x.dependents.forEach(d => { d.claimedBy = 1 - d.claimedBy; });
        for (const k of ['investmentShareA', 'propertyTaxShareA', 'mortgageShareA', 'donationShareA']) {
          const v = x.allocation[k];
          if (typeof v === 'number') x.allocation[k] = Math.round((1 - v) * 1e12) / 1e12;
        }
        x.allocation.childcareSpouse = 1 - x.allocation.childcareSpouse;
        V.push({ kind: 'swap', i, input: x });
      }
      // invariant 5: gross income and payroll equal the joint result for the same input
      const j = clone(inp); j.filingStatus = 'joint';
      V.push({ kind: 'as-joint', i, input: j });
    }
  });
  return V;
}
function statusInvariantResults(scen, eng, ref, V, engV, refV) {
  const sameValues = (a, b, map) => ORDER.every(k => equalVal(k, a[map ? map(k) : k], b[k]));
  const PAYROLL = ORDER.filter(k => /^(ss|medicare|ny_sdi|ny_pfl|nj_ui|nj_tdi|nj_fli)_[ab]$/.test(k) || k === 'payroll_total');
  const R = {};
  const note = (side, kind, ok, id) => {
    const o = R[`${side}|${kind}`] = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
    if (ok === null) { o.skipped++; return; }
    o.n++;
    if (!ok) { o.fail++; if (o.first === null) o.first = id; }
  };
  for (const [side, base, rer] of [['engine', eng, engV], ['reference', ref, refV]]) {
    V.forEach((v, j) => {
      const b = base[v.i], x = rer[j], id = scen[v.i].id;
      if (b.error || x.error) { note(side, v.kind, null, id); return; }
      if (v.kind === 'joint-explicit' || v.kind === 'one-person') {
        note(side, v.kind, sameValues(b.values, x.values) && sortedWarnings(b) === sortedWarnings(x), id);
      } else if (v.kind === 'swap') {
        const ok = Array.isArray(b.returns) && Array.isArray(x.returns) && b.returns.length === 2 && x.returns.length === 2 &&
          sameValues(b.values, x.values, swapAB) &&
          [0, 1].every(r => sameValues(b.returns[r].values, x.returns[1 - r].values, swapAB));
        note(side, 'swap', ok, id);
      } else if (v.kind === 'as-joint') {
        note(side, 'as-joint', equalVal('gross_income', b.values.gross_income, x.values.gross_income) &&
          PAYROLL.every(k => b.values[k] === x.values[k]), id);
      }
    });
    // invariants 4 and 6 need no rerun
    scen.forEach((s, i) => {
      if (statusOf(s.input) !== 'separate') return;
      const b = base[i];
      if (b.error || !Array.isArray(b.returns) || b.returns.length !== 2) { note(side, 'sums', null, s.id); note(side, 'pair', null, s.id); return; }
      const [r0, r1] = b.returns.map(x => x.values);
      // the spec 17.6 keys: all three places or none; cent keys (and fed_balance) added in cents (spec 17.6); with the
      // three keys present, the section 17 keys follow spec 17.5 past 2^50 cents (ssSumHolds), every other key as before
      const ssOn = hasOwn(b.values, 'fed_excess_ss_credit');
      note(side, 'sums', ORDER.every(k => SEPARATE_SPECIAL.has(k) ||
        (OPTIONAL_KEYS.has(k) ? [b.values, r0, r1].every(v => !hasOwn(v, k)) || ([b.values, r0, r1].every(v => hasOwn(v, k)) && ssSumHolds(s.input, k, b.values[k], r0, r1))
          : k === 'fed_balance' && [b.values[k], r0[k], r1[k]].some(v => !Number.isInteger(v) || Math.abs(v) >= CENTS_EXACT_LIMIT)
            ? (ssOn ? ssSumHolds(s.input, k, b.values[k], r0, r1) : centsSumHolds(b.values[k], r0[k], r1[k]))
            : b.values[k] === r0[k] + r1[k])), s.id);
      // spec section 1: a separate spouse has a New York return exactly when workState is "NY", whatever the pay
      const sp = Array.isArray(s.input.spouses) ? s.input.spouses : [];
      const bothNy = [0, 1].every(j => sp[j] && sp[j].workState === 'NY');
      note(side, 'pair', r0.fed_itemizes === r1.fed_itemizes && (!bothNy || r0.ny_itemizes === r1.ny_itemizes), s.id);
    });
  }
  const NAMES = {
    'joint-explicit': '1. filingStatus "joint" and a missing filingStatus give identical values and warnings',
    'one-person': '2. single / head of household ignore spouses[1], dcfsa.spouse, allocation and claimedBy',
    swap: '3. separate: swapping spouses, shares (s -> 1 - s), claimants, dcfsa.spouse and childcareSpouse swaps the returns (_a/_b exchanged) and leaves household values the same (households with every claimant given)',
    sums: '4. separate: household value = returns[0] + returns[1] (except the section 11 exceptions; the section 17 keys in exact cents, reported per spec 17.5 past 2^50 cents)',
    'as-joint': '5. separate: household gross_income and payroll keys equal the joint result',
    pair: '6. separate: both returns make the same federal choice, and the same New York choice when both spouses have workState "NY"'
  };
  const md = [], summary = [];
  const json = {};
  Object.keys(NAMES).forEach(kind => {
    const parts = ['engine', 'reference'].map(side => {
      const o = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
      json[`${side}|${kind}`] = o;
      return `${side} ${o.n - o.fail}/${o.n} hold${o.fail ? ` (first failure #${o.first})` : ''}${o.skipped ? `, ${o.skipped} not checked (threw)` : ''}`;
    });
    md.push(`- ${NAMES[kind]}: ${parts.join('; ')}.`);
    summary.push(`status invariant ${kind}: ${parts.join('; ')}`);
  });
  return { md, summary, json };
}

// ---------------------------------------------------------------- where the household lives: report and invariants
const NEW_KEYS = ORDER.filter(k => /^(nyc_|yonkers_|nj_nr_)/.test(k) || ['ny_household_credit', 'ny_income_taxed_by_nj',
  'ny_resident_credit', 'ny_escc', 'ny_care_credit', 'ny_eitc'].includes(k));
function homeSection(scen, eng, ref, mism) {
  const L = ['## Where the household lives (per home, status and year, engine vs reference)', ''];
  const mismById = {}; mism.forEach(m => { mismById[m.id] = m; });
  const G = {};
  scen.forEach((s, i) => {
    if (!isHomeSet(s.set)) return;
    const key = `${homeOf(s.input)}${s.input.home === undefined ? ' (missing)' : typeof s.input.home === 'string' && !HOMES.includes(s.input.home) || (s.input.home !== undefined && typeof s.input.home !== 'string') ? ' (unknown value)' : ''} ${statusGroup(s.input)} ${s.input.year}`;
    const o = G[key] = G[key] || { n: 0, agree: 0, tot: 0, eThrew: 0, rThrew: 0 };
    o.n++;
    if (eng[i].error) o.eThrew++;
    if (ref[i].error) o.rThrew++;
    if (eng[i].error || ref[i].error) return;
    if (!mismById[s.id]) o.agree++;
    if (['total_tax', 'fed_total_tax', 'payroll_total', 'ny_tax', 'nyc_tax', 'yonkers_tax', 'nj_total_tax'].every(k => equalVal(k, eng[i].values[k], ref[i].values[k]))) o.tot++;
  });
  L.push('Sets `home-*` (New York State, New York City and Yonkers homes) and `nj-yonkers-*` (New Jersey home or home missing, with a Yonkers job), plus `home-unknown`. Every output key is compared, including `returns[j].x` for separate households, the top-level `home` and the warnings the draft adds. Tax totals here add `nyc_tax` and `yonkers_tax`.', '');
  L.push('| Home, status, year | Scenarios | Full agreement | Tax totals agree | Engine threw | Reference threw |');
  L.push('|---|---|---|---|---|---|');
  Object.keys(G).sort().forEach(k => { const o = G[k]; L.push(`| ${k} | ${o.n} | ${o.agree} | ${o.tot} | ${o.eThrew} | ${o.rThrew} |`); });
  L.push('');
  const per = {};
  Object.entries(G).forEach(([k, o]) => { const h = k.split(' ').slice(0, -1).join(' '); const p = per[h] = per[h] || { n: 0, agree: 0 }; p.n += o.n; p.agree += o.agree; });
  console.log('per home and status: ' + Object.keys(per).sort().map(k => `${k} ${per[k].agree}/${per[k].n}`).join(', '));
  L.push('### Mismatches by home, status and first differing key', '');
  const byH = {};
  mism.filter(m => isHomeSet(m.set)).forEach(m => {
    const hs = `${m.home} ${m.status}`;
    const g = byH[hs] = byH[hs] || {};
    (g[m.earliest] = g[m.earliest] || []).push(m);
  });
  if (!Object.keys(byH).length) L.push('None.', '');
  Object.keys(byH).sort().forEach(hs => {
    const g = byH[hs];
    const n = Object.values(g).reduce((a, x) => a + x.length, 0);
    const ranked = Object.entries(g).sort((a, b) => b[1].length - a[1].length);
    L.push(`**${hs}**: ${n} mismatching scenarios. First differing key: ${ranked.map(([k, v]) => `${k} ${v.length}`).join(', ')}.`, '');
    ranked.slice(0, 12).forEach(([k, ms]) => {
      const sm = ms.slice().sort((a, b) => complexity(a.input) - complexity(b.input))[0];
      const sets = {}; ms.forEach(m => { sets[m.set] = (sets[m.set] || 0) + 1; });
      L.push(`- \`${k}\` (${ms.length}; sets ${JSON.stringify(sets)}). Smallest #${sm.id} (${sm.label}): \`${compactHome(sm.input)}\``);
      const ks = sm.diffs.slice(0, 8);
      L.push(`  - engine: \`${JSON.stringify(pickSome(sm.engine, ks))}\`; reference: \`${JSON.stringify(pickSome(sm.reference, ks))}\`${sm.diffs.length > 8 ? ` (+${sm.diffs.length - 8} more keys)` : ''}`);
    });
    L.push('');
  });
  return L;
}
function compactHome(inp) {
  const o = JSON.parse(compactFs(inp));
  if (inp.home !== undefined) o.home = inp.home;
  (inp.spouses || []).forEach((s, j) => {
    if (s && s.workInYonkers !== undefined) o.spouses[j].workInYonkers = s.workInYonkers;
    const w = (s && s.withheld) || {};
    if (w.nyc != null || w.yonkers != null) o.spouses[j].withheld = w;
  });
  return JSON.stringify(o);
}

// Draft section 13 invariants 2 to 11, 13 to 15 on both implementations (1 is the NJ-home scenarios agreeing with
// the previous run; 12 is the filing-status swap invariant above, which now covers New York homes too).
function homeInvariants(scen, eng, ref) {
  const V = homeInvariantCases(scen);
  const engV = V.map(v => rerunEngine(v.input, 'home invariants'));
  const refV = referenceResults(V.map(v => v.input), 'home invariants');
  return homeInvariantResults(scen, eng, ref, V, engV, refV);
}
// Every 6th home fuzz/grid/itemize scenario of the whole list gets the four-homes reruns, so pass the whole list.
function homeInvariantCases(scen) {
  const V = [];   // {kind, i, input, home}
  const withAll = inp => {   // every jurisdiction's withholding entered as a number on every person
    const x = clone(inp);
    (x.spouses || []).forEach((sp, j) => { if (sp && typeof sp === 'object') sp.withheld = { fed: 1000 + j, ny: 700, nj: 300, nyc: 200, yonkers: 20 }; });
    return x;
  };
  let pick = 0;
  scen.forEach((s, i) => {
    const inp = s.input, st = statusOf(inp), hm = homeOf(inp);
    if (s.set.startsWith('nj-yonkers-')) {      // invariant 2: home "NJ" and a missing home give identical results
      const x = clone(inp);
      if (x.home === undefined) x.home = 'NJ'; else delete x.home;
      V.push({ kind: 'nj-missing', i, input: x });
    }
    if (!isHomeSet(s.set) || !/-(fuzz|grid|itemize)$/.test(s.set) || pick++ % 6 !== 0) return;
    // invariants 6, 7, 8: the same household at the four homes with all withholding entered
    for (const h of HOMES) {
      const x = withAll(inp); x.home = h;
      V.push({ kind: 'homes', i, input: x, home: h });
    }
    const p = clone(inp); p.home = 'NJ';      // invariant 8 reference point: NJ home, no Yonkers job
    (p.spouses || []).forEach(sp => { if (sp && typeof sp === 'object') delete sp.workInYonkers; });
    V.push({ kind: 'payroll', i, input: p });
    if (st === 'joint' && hm !== 'NJ') {      // invariant 11: joint swap at a New York home
      const x = clone(inp);
      x.spouses = [x.spouses[1], x.spouses[0]];
      if (x.dcfsa) x.dcfsa.spouse = x.dcfsa.spouse === 1 ? 0 : 1;
      V.push({ kind: 'swap', i, input: x });
    }
  });
  return V;
}
function homeInvariantResults(scen, eng, ref, V, engV, refV) {
  const R = {};
  const note = (side, kind, ok, id) => {
    const o = R[`${side}|${kind}`] = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
    if (ok === null) { o.skipped++; return; }
    o.n++;
    if (!ok) { o.fail++; if (o.first === null) o.first = id; }
  };
  const has = (x, ks) => x && x.values && ks.every(k => k in x.values);
  const retsOf = (x, st) => (st === 'separate' ? (Array.isArray(x.returns) && x.returns.length === 2 ? x.returns.map(r => r.values) : null) : [x.values]);
  const PAYROLL = ORDER.filter(k => /^(ss|medicare|ny_sdi|ny_pfl|nj_ui|nj_tdi|nj_fli)_[ab]$/.test(k) || k === 'payroll_total');
  const NJ_KEEP = new Set(['nj_withheld', 'nj_balance', 'nj_wages_a', 'nj_wages_b', 'nj_uses_property_deduction', 'nj_nr_income_pct']);
  const pre = k => ORDER.filter(x => x.startsWith(k));
  for (const [side, base, rer] of [['engine', eng, engV], ['reference', ref, refV]]) {
    // invariants without a rerun, every home-set scenario
    scen.forEach((s, i) => {
      if (!isHomeSet(s.set)) return;
      const b = base[i], st = statusOf(s.input), hm = homeOf(s.input), id = s.id;
      const rets = b.error ? null : retsOf(b, st);
      if (!rets || !rets.every(v => has({ values: v }, NEW_KEYS))) { ['3', '4', '5', '9', '10', '13', '14', '15'].forEach(k => note(side, k, null, id)); return; }
      const sp = Array.isArray(s.input.spouses) ? s.input.spouses : [];
      const njWorker = sp.some(p => p && p.workState === 'NJ');
      rets.forEach(v => {
        if (hm !== 'NJ' && !njWorker) note(side, '3', ORDER.every(k => !k.startsWith('nj_') || NJ_KEEP.has(k) || v[k] === 0) &&
          v.nj_nr_income_pct === null && v.ny_resident_credit === 0, id);
        if (hm !== 'NJ') note(side, '4', v.ny_resident_credit <= Math.max(0, v.nj_total_tax) &&
          v.ny_resident_credit <= v.ny_tax_before_credits - v.ny_household_credit, id);
        note(side, '5', (hm === 'NYC' || pre('nyc_').every(k => k === 'nyc_withheld' || k === 'nyc_balance' || v[k] === 0)) &&
          (hm === 'Yonkers' || v.yonkers_surcharge === 0) && (hm !== 'Yonkers' || v.yonkers_earnings_tax === 0) &&
          (v.yonkers_wages_a + v.yonkers_wages_b > 0 || v.yonkers_earnings_tax === 0), id);
        // ruling 4: Y-203 is per person (line 6 rounded half up), so the bound is the sum of each person's
        // round(0.5% x own wages); a joint total may exceed 0.5% of the combined wages by 1 dollar. Integer half-up.
        const half = w => Math.floor((5 * w + 500) / 1000);
        note(side, '9', v.yonkers_earnings_tax <= half(v.yonkers_wages_a) + half(v.yonkers_wages_b) &&
          v.yonkers_earnings_tax <= half(v.yonkers_wages_a + v.yonkers_wages_b) + 1 &&
          (v.yonkers_wages_a > 3000 || v.yonkers_wages_b > 3000 || v.yonkers_earnings_tax === 0), id);
        note(side, '10', v.nj_nr_income_pct === null || (v.nj_nr_income_pct >= 0 && v.nj_nr_income_pct <= 1), id);
        if (hm !== 'NJ') {
          note(side, '13', (v.ny_tax >= 0 || v.ny_escc + v.ny_care_credit + v.ny_eitc > v.ny_base_tax) &&
            v.nyc_base_tax - v.nyc_elimination_credit >= 0, id);       // ruling 5: line 54 - line 70a >= 0
          note(side, '15', v.ny_tax + v.nyc_tax + v.yonkers_tax === v.ny_base_tax + v.nyc_base_tax + v.yonkers_surcharge +
            v.yonkers_earnings_tax - v.ny_escc - v.ny_care_credit - v.ny_eitc - v.nyc_care_credit - v.nyc_school_credit - v.nyc_eitc -
            v.nyc_elimination_credit, id);
        }
      });
      // 14 (the part the output keys show): NJ home, every New York worker a Yonkers worker -> credit within its bounds
      if (hm === 'NJ' && st !== 'separate') {
        const nyw = sp.filter(p => p && p.workState === 'NY');
        if (nyw.length && nyw.every(p => p.workInYonkers === true)) {
          const v = rets[0];
          note(side, '14', v.nj_coj_credit <= Math.max(0, v.ny_tax + v.yonkers_earnings_tax) && v.nj_coj_credit <= v.nj_tax_before_credits, id);
        }
      }
    });
    // reruns
    const byI = {};
    V.forEach((v, j) => { (byI[v.i] = byI[v.i] || []).push(j); });
    Object.entries(byI).forEach(([i, js]) => {
      const s = scen[+i], b = base[+i], st = statusOf(s.input), id = s.id;
      const homes = {};
      js.forEach(j => {
        const v = V[j], x = rer[j];
        if (v.kind === 'nj-missing') {
          note(side, '2', b.error || x.error ? null : ORDER.every(k => equalVal(k, b.values[k], x.values[k])) &&
            sortedWarnings(b) === sortedWarnings(x), id);
        } else if (v.kind === 'homes') homes[v.home] = x;
        else if (v.kind === 'payroll') note(side, '8', b.error || x.error ? null : PAYROLL.every(k => b.values[k] === x.values[k]), id);
        else if (v.kind === 'swap') note(side, '11', b.error || x.error ? null : ORDER.every(k => equalVal(k, b.values[k], x.values[swapAB(k)])), id);
      });
      if (!Object.keys(homes).length) return;
      const any = Object.values(homes).some(x => x.error);
      const sel = (x, p) => JSON.stringify(ORDER.filter(k => k.startsWith(p)).map(k => x.values[k]));
      note(side, '6', any ? null : HOMES.every(h => sel(homes[h], 'fed_') === sel(homes.NJ, 'fed_')), id);
      if (st !== 'separate') {
        note(side, '7', any ? null : ['NYC', 'Yonkers'].every(h => sel(homes[h], 'ny_') === sel(homes.NY, 'ny_')) &&
          sel(homes.NYC, 'yonkers_') === sel(homes.NY, 'yonkers_'), id);
      }
    });
  }
  const NAMES = {
    2: '2. home "NJ" and a missing home give identical values and warnings (sets nj-yonkers-*)',
    3: '3. no New Jersey return at a New York home without a New Jersey worker',
    4: '4. resident credit at most nj_total_tax and at most IT-201 line 39 - line 40',
    5: '5. city and Yonkers zeros',
    6: '6. federal independence: with all withholding entered, every fed_ value is the same at the four homes (sampled)',
    7: '7. same state, different city: identical ny_ values at NYS / NYC / Yonkers homes, identical yonkers_ at NYS / NYC (joint and one-person; sampled)',
    8: '8. payroll keys equal the NJ-home result without Yonkers jobs (sampled)',
    9: '9. Yonkers earnings tax at most the sum of each person\'s round(0.5% of own Yonkers wages) and at most round(0.5% of the combined wages) + 1, 0 when no Yonkers wages above 3,000',
    10: '10. nj_nr_income_pct between 0 and 1',
    11: '11. New York home, joint swap leaves every value the same (_a/_b exchanged; sampled)',
    13: '13. ny_tax below 0 only through lines 63 to 65; city tax after the household credit less the elimination credit (line 54 - line 70a) never below 0',
    14: '14. NJ home, all New York workers in Yonkers: nj_coj_credit at most ny_tax + yonkers_earnings_tax and at most NJ tax (bound part only; line 43 and the L1 limit are not output keys)',
    15: '15. New York home: ny_tax + nyc_tax + yonkers_tax = line 62 - lines 63 to 70a'
  };
  const md = [], summary = [], json = {};
  Object.keys(NAMES).forEach(kind => {
    const parts = ['engine', 'reference'].map(side => {
      const o = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
      json[`${side}|${kind}`] = o;
      return `${side} ${o.n - o.fail}/${o.n} hold${o.fail ? ` (first failure #${o.first})` : ''}${o.skipped ? `, ${o.skipped} not checked (threw or keys missing)` : ''}`;
    });
    md.push(`- ${NAMES[kind]}: ${parts.join('; ')}.`);
    summary.push(`home invariant ${kind}: ${parts.join('; ')}`);
  });
  return { md, summary, json };
}
// ---------------------------------------------------------------- withholding helper (docs/spec.md section 16)
// result.withholdingPlan is compared whole: every key on either side, nested; arrays by index in the order the draft
// fixes (returns by return index, people by ReturnPlan.people); warnings as a set (section 9.1). One side having the
// key and the other not is a mismatch (key "withholdingPlan").
const isPlanSet = set => set.startsWith('plan-') && set !== 'plan-nyflat';     // plan-nyflat is a next-year plan set (section 22)
// Helper input outside plan-*: ssx-* households with a pay stub (spec 17.8). They get the helper invariants, not invariant 1.
const hasStub = inp => Array.isArray(inp.spouses) && inp.spouses.some(sp => sp && typeof sp === 'object' && sp.paystub !== undefined);
const isHelperScenario = s => isPlanSet(s.set) || ((isSsSet(s.set) || isNextPlanSet(s.set)) && hasStub(s.input));
const PLAN_KEY = 'withholdingPlan';
const PLAN_TAXES = ['fed', 'ny', 'nyc', 'yonkers', 'nj'];
const PLAN_TAX_FIELDS = ['status', 'reason', 'tax', 'projected_withheld', 'remaining', 'extra_total', 'direct_payment', 'due_date',
  'balance_after', 'people'];
const PLAN_PERSON_FIELDS = ['spouse', 'line', 'share', 'checks', 'extra_per_check', 'step3_add', 'over_per_check'];
const PLAN_PF_FIELDS = ['fed', 'ny', 'nj', 'provisional'];
const hasPlan = x => !!x && !x.error && Object.prototype.hasOwnProperty.call(x, PLAN_KEY);
const isPlanKey = k => k === PLAN_KEY || k.startsWith(PLAN_KEY + '.') || k.startsWith(PLAN_KEY + '[');
const planTokens = k => k.replace(/\[(\d+)\]/g, '.$1').split('.').slice(1);
const planKeyNorm = k => k.replace(/returns\[\d+\]/, 'returns[r]').replace(/people\[\d+\]/, 'people[i]');
const warnSet = w => (Array.isArray(w) ? JSON.stringify([...new Set(w.map(String))].sort()) : JSON.stringify(w));
function planDiffs(e, r) {
  const he = hasPlan(e), hr = hasPlan(r);
  if (!he && !hr) return [];
  if (he !== hr) return [PLAN_KEY];
  const out = [];
  const deep = (a, b, path) => {
    if (path === PLAN_KEY + '.warnings') { if (warnSet(a) !== warnSet(b)) out.push(path); return; }
    const oa = a !== null && typeof a === 'object', ob = b !== null && typeof b === 'object';
    if (!oa || !ob || Array.isArray(a) !== Array.isArray(b)) { if (a !== b || oa || ob) out.push(path); return; }
    if (Array.isArray(a)) {
      if (a.length !== b.length) { out.push(path); return; }
      a.forEach((x, i) => deep(x, b[i], `${path}[${i}]`));
      return;
    }
    [...new Set([...Object.keys(a), ...Object.keys(b)])].forEach(k => deep(a[k], b[k], `${path}.${k}`));
  };
  deep(e[PLAN_KEY], r[PLAN_KEY], PLAN_KEY);
  return out;
}
function planGet(x, k) {
  if (!hasPlan(x)) return undefined;
  let v = x[PLAN_KEY];
  for (const t of planTokens(k)) { if (v === null || typeof v !== 'object') return undefined; v = v[t]; }
  return v;
}
// Computation order of the helper keys (after every existing key): return by return, status, people, the five taxes
// in draft order (fields as section 9.2, then each person), penalty_free; warnings last.
function planKeyRank(k) {
  const t = planTokens(k);
  if (!t.length) return 0;
  if (t[0] === 'warnings') return 1e7;
  if (t[0] !== 'returns') return 1e7 + 1;
  if (t.length === 1) return 1;
  let r = 10 + Number(t[1]) * 1e5;
  if (t.length === 2) return r;
  const f = t[2];
  if (f === 'status') return r + 1;
  if (f === 'people') return r + 2;
  if (f === 'penalty_free') return r + 9000 + (t[3] ? PLAN_PF_FIELDS.indexOf(t[3]) + 1 : 0);
  const ti = PLAN_TAXES.indexOf(f);
  if (ti < 0) return r + 9900;
  r += 10 + ti * 1000;
  if (t.length === 3) return r;
  const fi = PLAN_TAX_FIELDS.indexOf(t[3]);
  if (t[3] !== 'people') return r + 1 + (fi < 0 ? 50 : fi);
  if (t.length === 4) return r + 60;
  return r + 100 + Number(t[4]) * 20 + (t[5] ? PLAN_PERSON_FIELDS.indexOf(t[5]) + 1 : 0);
}
function compactPlan(inp) {
  const o = JSON.parse(compactHome(inp));
  (inp.spouses || []).forEach((s, j) => { if (s && s.paystub !== undefined && o.spouses[j]) o.spouses[j].paystub = s.paystub; });
  if (inp.withholdingPlan !== undefined) o.withholdingPlan = inp.withholdingPlan;
  return JSON.stringify(o);
}
// Summary line: helper sets agree on every key / on the helper keys; every other scenario has no withholdingPlan.
function planLine(scen, eng, ref, mismSet) {
  const G = {};
  let others = 0, othersWithKey = 0;
  scen.forEach((s, i) => {
    const e = eng[i], r = ref[i];
    if (!isPlanSet(s.set)) {
      if (e.error || r.error || isHelperScenario(s)) return;
      others++;
      if (hasPlan(e) || hasPlan(r)) othersWithKey++;
      return;
    }
    const o = G[s.set] = G[s.set] || { n: 0, agree: 0, plan: 0, threw: 0 };
    o.n++;
    if (e.error || r.error) { o.threw++; return; }
    if (!mismSet.has(s.id)) o.agree++;
    if (!planDiffs(e, r).length) o.plan++;
  });
  const ks = Object.keys(G).sort();
  const sum = f => ks.reduce((a, k) => a + G[k][f], 0);
  const line = `Withholding helper (sets plan-*): ${sum('agree')} of ${sum('n')} agree on every key, ${sum('plan')} of ${sum('n')} on the whole withholdingPlan (warnings as a set); threw ${sum('threw')}. Per set (every key / withholdingPlan / total): ${ks.map(k => `${k} ${G[k].agree}/${G[k].plan}/${G[k].n}`).join(', ') || 'none'}. Other scenarios (no helper input) with a withholdingPlan key on either side: ${othersWithKey} of ${others}.`;
  console.log(`withholding helper sets agree ${sum('agree')}/${sum('n')} (withholdingPlan ${sum('plan')}/${sum('n')}); other scenarios with a withholdingPlan key ${othersWithKey}/${others}`);
  return line;
}
function planSection(scen, eng, ref, mism) {
  const L = ['## Withholding helper (sets plan-*, engine vs reference)', ''];
  const mismById = {}; mism.forEach(m => { mismById[m.id] = m; });
  const G = {};
  scen.forEach((s, i) => {
    if (!isPlanSet(s.set)) return;
    const key = `${s.set} ${statusGroup(s.input)} ${s.input.year}`;
    const o = G[key] = G[key] || { n: 0, agree: 0, plan: 0, eKey: 0, rKey: 0, eThrew: 0, rThrew: 0 };
    o.n++;
    if (eng[i].error) o.eThrew++;
    if (ref[i].error) o.rThrew++;
    if (eng[i].error || ref[i].error) return;
    if (!mismById[s.id]) o.agree++;
    if (!planDiffs(eng[i], ref[i]).length) o.plan++;
    if (hasPlan(eng[i])) o.eKey++;
    if (hasPlan(ref[i])) o.rKey++;
  });
  L.push('Every key of `withholdingPlan` is compared on both sides (nested; `returns` and `people` in index order; `warnings` as a set), with every existing key. Key names below: `withholdingPlan.returns[r].<tax>.people[i].<field>`; groups normalize the indices.', '');
  L.push('| Set, status, year | Scenarios | Full agreement | withholdingPlan agrees | Engine has withholdingPlan | Reference has withholdingPlan | Engine threw | Reference threw |');
  L.push('|---|---|---|---|---|---|---|---|');
  Object.keys(G).sort().forEach(k => { const o = G[k]; L.push(`| ${k} | ${o.n} | ${o.agree} | ${o.plan} | ${o.eKey} | ${o.rKey} | ${o.eThrew} | ${o.rThrew} |`); });
  L.push('');
  L.push('### Helper mismatches by first differing key', '');
  const byK = {};
  mism.filter(m => isPlanSet(m.set) || m.diffs.some(isPlanKey)).forEach(m => {
    const k = planKeyNorm(baseKey(m.earliest));
    (byK[k] = byK[k] || []).push(m);
  });
  const ranked = Object.entries(byK).sort((a, b) => b[1].length - a[1].length);
  if (!ranked.length) L.push('None.', '');
  else L.push(`${ranked.reduce((a, [, v]) => a + v.length, 0)} mismatching scenarios. First differing key: ${ranked.map(([k, v]) => `${k} ${v.length}`).join(', ')}.`, '');
  ranked.slice(0, 25).forEach(([k, ms]) => {
    const sm = ms.slice().sort((a, b) => complexity(a.input) - complexity(b.input))[0];
    const sets = {}; ms.forEach(m => { sets[m.set] = (sets[m.set] || 0) + 1; });
    L.push(`- \`${k}\` (${ms.length}; sets ${JSON.stringify(sets)}). Smallest #${sm.id} (${sm.label}): \`${compactPlan(sm.input)}\``);
    const ks = sm.diffs.slice(0, 8);
    L.push(`  - engine: \`${JSON.stringify(pickSome(sm.engine, ks))}\`; reference: \`${JSON.stringify(pickSome(sm.reference, ks))}\`${sm.diffs.length > 8 ? ` (+${sm.diffs.length - 8} more keys)` : ''}`);
  });
  L.push('');
  return L;
}
// Draft section 11 invariants on both implementations: 1 (no helper input, no withholdingPlan key), 2 (rerun without
// the helper keys gives identical existing outputs; helper sets), and per tax plan 3, 4, 5, 6, 7, 8, 10.
const PLAN_DUE = { 2025: '2026-01-15', 2026: '2027-01-15' };      // draft section 10, every tax
// spec 18.10.7: 2027 federal and New Jersey 2028-01-18, New York (and city, Yonkers) not published, null
const PLAN_DUE_BY_TAX = { 2027: { fed: '2028-01-18', ny: null, nyc: null, yonkers: null, nj: '2028-01-18' } };
const planDue = (year, t) => (PLAN_DUE_BY_TAX[year] ? PLAN_DUE_BY_TAX[year][t] : PLAN_DUE[year]);
function planInvariantCases(scen) {
  const V = [];
  scen.forEach((s, i) => {
    if (!isHelperScenario(s)) return;
    const x = clone(s.input);
    (x.spouses || []).forEach(sp => { if (sp && typeof sp === 'object') delete sp.paystub; });
    delete x.withholdingPlan;
    V.push({ i, input: x });
  });
  return V;
}
function planInvariants(scen, eng, ref) {
  const V = planInvariantCases(scen);
  const engV = V.map(v => rerunEngine(v.input, 'helper invariant 2'));
  const refV = V.length ? referenceResults(V.map(v => v.input), 'helper invariant 2') : [];
  const R = {};
  const note = (side, kind, ok, id) => {
    const o = R[`${side}|${kind}`] = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
    if (ok === null) { o.skipped++; return; }
    o.n++;
    if (!ok) { o.fail++; if (o.first === null) o.first = id; }
  };
  const same = (a, b) => ORDER.every(k => equalVal(k, a[k], b[k]));
  const ws = (inp, j) => { const sp = (inp.spouses || [])[j]; const w = sp && sp.workState; return w === 'NY' || w === 'NJ' ? w : 'none'; };
  const nn = v => Number.isInteger(v) && v >= 0;
  for (const [side, base, rer] of [['engine', eng, engV], ['reference', ref, refV]]) {
    V.forEach((v, j) => {
      const b = base[v.i], x = rer[j], id = scen[v.i].id;
      if (b.error || x.error) { note(side, '2', null, id); return; }
      const st = statusOf(scen[v.i].input);
      const ok = b.filingStatus === x.filingStatus && b.home === x.home && same(b.values, x.values) &&
        sortedWarnings(b) === sortedWarnings(x) && !hasPlan(x) &&
        (st !== 'separate' || (Array.isArray(b.returns) && Array.isArray(x.returns) && [0, 1].every(r => same(b.returns[r].values, x.returns[r].values))));
      note(side, '2', ok, id);
    });
    scen.forEach((s, i) => {
      const b = base[i];
      if (b.error) return;
      if (!isHelperScenario(s) || s.set === 'plan-none') { note(side, '1', !hasPlan(b), s.id); if (!isHelperScenario(s)) return; }
      if (!hasPlan(b)) return;
      const wp = b[PLAN_KEY];
      if (!wp || !Array.isArray(wp.returns) || !Array.isArray(wp.warnings)) { note(side, 'shape', false, s.id); return; }
      note(side, 'shape', wp.warnings.length === new Set(wp.warnings).size, s.id);
      const home = b.home, year = s.input.year;
      wp.returns.forEach(rp => {
        if (!rp || rp.status !== 'READY') return;
        PLAN_TAXES.forEach(t => {
          const p = rp[t];
          if (!p || !Array.isArray(p.people)) { note(side, 'shape', false, s.id); return; }
          const shares = p.people.reduce((a, q) => a + q.share, 0);
          if (['INCREASE', 'DECREASE_STEP3', 'DECREASE_STEP3_CAPPED'].includes(p.status)) note(side, '3', shares === Math.abs(p.remaining), s.id);
          if (p.status === 'OVER_WITHHELD') note(side, '3', shares === 0 || shares === Math.abs(p.remaining), s.id);
          if (p.status === 'INCREASE') {
            const slack = p.people.filter(q => q.share > 0).reduce((a, q) => a + q.checks - 1, 0);
            const d = p.extra_total - p.remaining;
            note(side, '4', d >= 0 && d <= slack, s.id);
          }
          if (p.status === 'DECREASE_STEP3' || p.status === 'DECREASE_STEP3_CAPPED') note(side, '5', p.remaining <= p.balance_after && p.balance_after <= 0, s.id);
          note(side, '6', [p.extra_total, p.direct_payment].every(nn) && [p.tax, p.projected_withheld, p.remaining, p.balance_after].every(z => z === null || Number.isInteger(z)) &&
            p.people.every(q => ['share', 'checks', 'extra_per_check', 'step3_add', 'over_per_check'].every(f => nn(q[f]))), s.id);
          if (p.status === 'PAY_DIRECTLY_TOO_LATE' || p.status === 'PAY_DIRECTLY_NO_LINE') {
            note(side, '7', p.direct_payment === p.remaining && p.remaining > 0 && p.balance_after === 0 && p.due_date === planDue(year, t), s.id);
          }
          note(side, '8', p.people.every(q => {
            const w = ws(s.input, q.spouse);
            if (q.line === 'NJW4_LINE5' && w === 'NY') return false;
            if (/^IT2104_LINE/.test(q.line) && w === 'NJ') return false;
            if (q.line === 'IT2104_LINE4' && home !== 'NYC') return false;
            if (q.line === 'IT2104_LINE5' && home !== 'Yonkers') return false;
            return (q.line !== 'NONE') === (q.extra_per_check > 0 || q.step3_add > 0);
          }), s.id);
        });
        const pf = rp.penalty_free;
        if (pf) {
          const rem = t => (rp[t] && rp[t].remaining !== null ? rp[t].remaining : null);
          const okF = pf.fed === null || (nn(pf.fed) && rem('fed') !== null && pf.fed <= Math.max(0, rem('fed')));
          const nyR = ['ny', 'nyc', 'yonkers'].map(rem);
          const okN = pf.ny === null || (nn(pf.ny) && nyR.every(z => z !== null) && pf.ny <= Math.max(0, nyR[0] + nyR[1] + nyR[2]));
          const okJ = pf.nj === null || (nn(pf.nj) && rem('nj') !== null && pf.nj <= Math.max(0, rem('nj')));
          note(side, '10', okF && okN && okJ && typeof pf.provisional === 'boolean', s.id);
        }
      });
    });
  }
  const NAMES = {
    1: '1. no helper input (every scenario outside plan-* and nextyear-plan-* without a pay stub, and plan-none): no withholdingPlan key',
    2: '2. helper sets (plan-*, and ssx-* and nextyear-plan-* households with a pay stub) rerun without paystub and withholdingPlan: filingStatus, home, values, returns and warnings identical, and no withholdingPlan key',
    shape: 'shape: warnings each once; every READY return has five tax plans with people',
    3: '3. split sums: sum of share = |remaining| (INCREASE, DECREASE_*; OVER_WITHHELD: that or 0 when nobody can take it)',
    4: '4. increase covers the shortfall: 0 <= extra_total - remaining <= sum of (checks - 1) over people with a share',
    5: '5. decrease never causes owing: remaining <= balance_after <= 0',
    6: '6. whole dollars; extra, Step 3, over per paycheck, extra_total, direct_payment, share, checks 0 or more',
    7: '7. pay directly covers it: direct_payment = remaining > 0, balance_after 0, the year\'s due date for that tax (2027: spec 18.10.7)',
    8: '8. no line where none is supported, and a line exactly when an amount goes on it',
    10: '10. penalty-free figures 0 or more and at most the shortfall of the same taxes'
  };
  const md = [], summary = [], json = {};
  Object.keys(NAMES).forEach(kind => {
    const parts = ['engine', 'reference'].map(side => {
      const o = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
      json[`${side}|${kind}`] = o;
      return `${side} ${o.n - o.fail}/${o.n} hold${o.fail ? ` (first failure #${o.first})` : ''}${o.skipped ? `, ${o.skipped} not checked (threw)` : ''}`;
    });
    md.push(`- ${NAMES[kind]}: ${parts.join('; ')}.`);
    summary.push(`helper invariant ${kind}: ${parts.join('; ')}`);
  });
  return { md, summary, json };
}

// ---------------------------------------------------------------- tax year 2027 and the next-year plan (docs/spec.md section 18)
// Sets nextyear-*: nextyear-2027-* are plain 2027 households; nextyear-plan-* are next-year inputs X' built as the page
// builds them (18.4, 18.5), nextyear-plan-bad holds stubs the page never builds. Every key is compared above, and section
// 16's invariants run on them (N1). Below: N2 to N7 of 18.13 on the page-shaped sets, on both implementations.
const isNextSet = set => set.startsWith('nextyear-');
const isNextPlanSet = set => set.startsWith('nextyear-plan-');
const isNextShaped = set => isNextPlanSet(set) && set !== 'nextyear-plan-bad';
const NEXT_N = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 };      // spec 18.7 (Table 3 counts, 2026 and 2027)
const NEXT_GROUPS = st => (st === 'separate' ? [[0], [1]] : st === 'single' || st === 'hoh' ? [[0]] : [[0, 1]]);
const nextStub = (inp, i) => { const sp = spousesOf(inp)[i]; return sp && typeof sp === 'object' && sp.paystub && typeof sp.paystub === 'object' && !Array.isArray(sp.paystub) ? sp.paystub : null; };
// Active person (16.4 "A person is active"): a job, a stub whose frequency, checksLeft and payPerCheck are usable numbers.
function nextActive(inp, i) {
  const sp = spousesOf(inp)[i], ps = nextStub(inp, i);
  if (!ps || !sp || !['NY', 'NJ'].includes(sp.workState)) return null;
  const N = NEXT_N[ps.frequency];
  if (!N || typeof ps.checksLeft !== 'number' || !Number.isFinite(ps.checksLeft) || typeof ps.payPerCheck !== 'number' || !Number.isFinite(ps.payPerCheck)) return null;
  const b = typeof ps.checksBeforeChange === 'number' ? ps.checksBeforeChange : 0;
  return { i, N, b, ps, weight: Math.max(0, Math.round(ps.payPerCheck * 100)) * ps.checksLeft };
}
const nextPc = (ps, t) => { const v = ps.withheldPerCheck && ps.withheldPerCheck[t]; return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v * 100) : 0; };
// Reruns for 16.11 invariants 11 (joint swap) and 12 (separate stands alone) on page-shaped next-year households (N7).
function nextInvariantCases(scen) {
  const V = [];
  scen.forEach((s, i) => {
    if (!isNextShaped(s.set) || !hasStub(s.input)) return;
    const inp = s.input, st = statusOf(inp);
    if (st === 'joint') {
      const a = nextActive(inp, 0), b = nextActive(inp, 1);
      const wp = inp.withholdingPlan, sh = wp && typeof wp === 'object' ? wp.extraShareA : undefined;
      const fourDp = sh === undefined || sh === null || (typeof sh === 'number' && Math.round(sh * 1e4) / 1e4 === sh);
      // 16.7.4 weights: the custom share (a = s x 10,000 against 10,000 - a, spec 18.14 case 6b) or pay x checksLeft
      const tied = typeof sh === 'number' ? Math.round(sh * 1e4) * 2 === 1e4 : !!(a && b && a.weight === b.weight);
      if (!fourDp || tied) return;      // 16.11 invariant 11 holds only then (an exact tie goes to Spouse 1)
      const x = clone(inp);
      x.spouses = [x.spouses[1], x.spouses[0]];
      if (x.dcfsa) x.dcfsa.spouse = x.dcfsa.spouse === 1 ? 0 : 1;
      if (typeof sh === 'number') x.withholdingPlan.extraShareA = Math.round((1 - sh) * 1e4) / 1e4;
      V.push({ kind: 'swap', i, input: x });
    }
    if (st === 'separate') {
      const x = clone(inp);
      if (x.withholdingPlan !== undefined) delete x.withholdingPlan; else x.withholdingPlan = { extraShareA: 0.37 };
      V.push({ kind: 'share', i, input: x });
      if (nextStub(inp, 0) && nextStub(inp, 1)) {
        const y = clone(inp); delete y.spouses[1].paystub;
        V.push({ kind: 'alone', i, input: y });
      }
    }
  });
  return V;
}
const swapTag = w => String(w).replace(/Spouse ([12])/g, (m, d) => `Spouse ${d === '1' ? 2 : 1}`);
// A return's plan with the people's spouse indices exchanged and sorted, for invariant 11.
function swappedReturn(rp) {
  const out = clone(rp);
  if (Array.isArray(out.people)) out.people = out.people.map(k => 1 - k).sort();
  PLAN_TAXES.forEach(t => { if (out[t] && Array.isArray(out[t].people)) out[t].people = out[t].people.map(q => Object.assign({}, q, { spouse: 1 - q.spouse })).sort((p, q) => p.spouse - q.spouse); });
  return out;
}
const sortedPeople = rp => { const out = clone(rp); if (Array.isArray(out.people)) out.people.sort(); PLAN_TAXES.forEach(t => { if (out[t] && Array.isArray(out[t].people)) out[t].people.sort((p, q) => p.spouse - q.spouse); }); return out; };
function nextInvariants(scen, eng, ref) {
  const V = nextInvariantCases(scen);
  const engV = V.map(v => rerunEngine(v.input, 'next-year invariant 7'));
  const refV = V.length ? referenceResults(V.map(v => v.input), 'next-year invariant 7') : [];
  const R = {};
  const note = (side, kind, ok, id) => {
    const o = R[`${side}|${kind}`] = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
    if (ok === null) { o.skipped++; return; }
    o.n++;
    if (!ok) { o.fail++; if (o.first === null) o.first = id; }
  };
  for (const [side, base, rer] of [['engine', eng, engV], ['reference', ref, refV]]) {
    scen.forEach((s, i) => {
      if (!isNextShaped(s.set)) return;
      const b = base[i], inp = s.input, st = statusOf(inp);
      if (b.error) { note(side, 'N2', null, s.id); return; }
      // N4: no clamp warning on the count for a stub with checksLeft = N
      const pw = hasPlan(b) && Array.isArray(b[PLAN_KEY].warnings) ? b[PLAN_KEY].warnings.map(String) : [];
      [0, 1].forEach(j => {
        const ps = nextStub(inp, j);
        if (ps && NEXT_N[ps.frequency] && ps.checksLeft === NEXT_N[ps.frequency]) note(side, 'N4', !pw.some(w => w.startsWith(`Spouse ${j + 1} paychecks left must be`)), s.id);
      });
      if (!hasPlan(b) || !Array.isArray(b[PLAN_KEY].returns)) return;
      NEXT_GROUPS(st).forEach((g, r) => {
        const rp = b[PLAN_KEY].returns[r];
        if (!rp || rp.status !== 'READY') return;
        const act = g.map(j => nextActive(inp, j)).filter(Boolean);
        const Nof = k => { const a = nextActive(inp, k); return a ? a.N : null; };
        // N3: never too late while every active person's next-year box is below N
        if (act.length && act.every(a => a.b < a.N)) note(side, 'N3', PLAN_TAXES.every(t => !rp[t] || (rp[t].status !== 'PAY_DIRECTLY_TOO_LATE' && rp[t].reason !== 'TOO_LATE')), s.id);
        PLAN_TAXES.forEach(t => {
          const p = rp[t];
          if (!p) return;
          // N2: the projection is a whole year at N
          if (p.status !== 'MISSING_INPUT') note(side, 'N2', p.projected_withheld === Math.floor((act.reduce((a, x) => a + nextPc(x.ps, t) * x.N, 0) + 50) / 100), s.id);
          const E = (p.people || []).filter(q => q.share > 0);
          const whole = E.length > 0 && E.every(q => q.checks === Nof(q.spouse));
          // N5: an increase over the whole year
          if (p.status === 'INCREASE' && whole) {
            const sumE = (p.people || []).reduce((a, q) => a + q.extra_per_check * q.checks, 0);
            const d = p.extra_total - p.remaining;
            note(side, 'N5', p.extra_total === sumE && d >= 0 && d <= E.reduce((a, q) => a + Nof(q.spouse) - 1, 0), s.id);
          }
          // N6: a whole-year federal decrease is exact
          if (p.status === 'DECREASE_STEP3' && whole) note(side, 'N6', E.every(q => q.step3_add === q.share) && p.balance_after === 0, s.id);
        });
      });
    });
    // N7: 16.11 invariants 11 and 12 (reruns)
    V.forEach((v, j) => {
      const b = base[v.i], x = rer[j], id = scen[v.i].id;
      if (b.error || x.error) { note(side, `N7-${v.kind}`, null, id); return; }
      const pb = hasPlan(b) ? b[PLAN_KEY] : null, px = hasPlan(x) ? x[PLAN_KEY] : null;
      let ok;
      if (v.kind === 'swap') {
        ok = !pb === !px && (!pb || (Array.isArray(pb.returns) && Array.isArray(px.returns) && pb.returns.length === px.returns.length &&
          pb.returns.every((rp, r) => JSON.stringify(swappedReturn(rp)) === JSON.stringify(sortedPeople(px.returns[r]))) &&
          warnSet(pb.warnings.map(swapTag)) === warnSet(px.warnings)));
      } else if (v.kind === 'share') {
        ok = !pb === !px && (!pb || (JSON.stringify(pb.returns) === JSON.stringify(px.returns) && warnSet(pb.warnings) === warnSet(px.warnings)));
      } else {
        const w1 = p => warnSet((p ? p.warnings : []).filter(w => String(w).startsWith('Spouse 1')));
        ok = !!pb && !!px && JSON.stringify(pb.returns[0]) === JSON.stringify(px.returns[0]) && w1(pb) === w1(px);
      }
      note(side, `N7-${v.kind}`, ok, id);
    });
  }
  const NAMES = {
    N2: 'N2. projection is a whole year: projected_withheld = floor((sum over active people of withheldPerCheck in cents x N + 50) / 100), every tax not MISSING_INPUT',
    N3: 'N3. never too late while every active person\'s checksBeforeChange < N: no PAY_DIRECTLY_TOO_LATE, no reason TOO_LATE',
    N4: 'N4. no clamp warning (PW4) for a stub with checksLeft = N',
    N5: 'N5. INCREASE with every person in E at checks = N: extra_total = sum of extra_per_check x N, 0 <= extra_total - remaining <= sum over E of (N - 1)',
    N6: 'N6. DECREASE_STEP3 with every person in E at checks = N: step3_add = share for each, balance_after = 0',
    'N7-swap': 'N7 (16.11 invariant 11). joint swap with extraShareA s -> 1 - s: people\'s numbers exchange, every return and tax value identical, Spouse 1 / 2 exchanged in warnings (weights not tied, share null or 4 decimals)',
    'N7-share': 'N7 (16.11 invariant 12). separate: extraShareA has no effect (removed, or 0.37 added): withholdingPlan identical',
    'N7-alone': 'N7 (16.11 invariant 12). separate: removing Spouse 2\'s stub leaves return 1\'s plan and Spouse 1\'s warnings identical'
  };
  const md = [], summary = [], json = {};
  Object.keys(NAMES).forEach(kind => {
    const parts = ['engine', 'reference'].map(side => {
      const o = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
      json[`${side}|${kind}`] = o;
      return `${side} ${o.n - o.fail}/${o.n} hold${o.fail ? ` (first failure #${o.first})` : ''}${o.skipped ? `, ${o.skipped} not checked (threw)` : ''}`;
    });
    md.push(`- ${NAMES[kind]}: ${parts.join('; ')}.`);
    summary.push(`next-year invariant ${kind}: ${parts.join('; ')}`);
  });
  return { md, summary, json };
}
function nextSection(scen, eng, ref, mism) {
  const L = ['## Tax year 2027 and the next-year plan (sets nextyear-*, docs/spec.md section 18)', ''];
  const mismById = {}; mism.forEach(m => { mismById[m.id] = m; });
  const G = {};
  let n = 0, ag = 0;
  scen.forEach((s, i) => {
    if (!isNextSet(s.set)) return;
    n++;
    const key = `${s.set} ${statusGroup(s.input)} ${homeOf(s.input)} ${s.input.year}`;
    const o = G[key] = G[key] || { n: 0, agree: 0, plan: 0, eKey: 0, eThrew: 0, rThrew: 0 };
    o.n++;
    if (eng[i].error) o.eThrew++;
    if (ref[i].error) o.rThrew++;
    if (eng[i].error || ref[i].error) return;
    if (!mismById[s.id]) { o.agree++; ag++; }
    if (!planDiffs(eng[i], ref[i]).length) o.plan++;
    if (hasPlan(eng[i])) o.eKey++;
  });
  L.push(`Seed 20371214, appended after every earlier set. nextyear-2027-*: plain 2027 households with no pay stub (the spec 18.14 R cases, the boundary pins of the first set run on 2027, every 2027 federal, New York, New Jersey and New York City bracket edge of each status at each home, the state and local tax threshold, the Social Security wage limit, the New Jersey wage bases, the New York disability and family leave maximums and the Additional Medicare thresholds at -1 / at / +1, a status x home x job x income grid from 0 to 30,000,000, fuzz, and the Social Security box around the 2027 maximum). nextyear-plan-*: next-year inputs X' as spec 18.4 and 18.5 build them from a year-Y page state (year Y withholding, Social Security box and catch-up stubs removed; every withheldToDate 0, checksLeft = N, payPerCheck from the box or salary / N, latest-paycheck amounts 0, blank, near the tax, over-withheld, above pay; next-year box blank, 0, 1, 2, N - 1, N, above N), plan year 2027 and some 2026, the spec 18.14 cases 0 to 9; nextyear-plan-bad: malformed stubs the page never builds. Full agreement: ${ag} of ${n}.`, '');
  L.push('| Set, status, home, year | Scenarios | Full agreement | withholdingPlan agrees | Engine has withholdingPlan | Engine threw | Reference threw |');
  L.push('|---|---|---|---|---|---|---|');
  Object.keys(G).sort().forEach(k => { const o = G[k]; L.push(`| ${k} | ${o.n} | ${o.agree} | ${o.plan} | ${o.eKey} | ${o.eThrew} | ${o.rThrew} |`); });
  L.push('', '### Next-year mismatches by first differing key', '');
  const byK = {};
  mism.filter(m => isNextSet(m.set)).forEach(m => { const k = planKeyNorm(baseKey(m.earliest)); (byK[k] = byK[k] || []).push(m); });
  const ranked = Object.entries(byK).sort((a, b) => b[1].length - a[1].length);
  if (!ranked.length) L.push('None.', '');
  ranked.slice(0, 25).forEach(([k, ms]) => {
    const sm = ms.slice().sort((a, b) => complexity(a.input) - complexity(b.input))[0];
    const sets = {}; ms.forEach(m => { sets[m.set] = (sets[m.set] || 0) + 1; });
    L.push(`- \`${k}\` (${ms.length}; sets ${JSON.stringify(sets)}). Smallest #${sm.id} (${sm.label}): \`${compactPlan(sm.input)}\``);
    const ks = sm.diffs.slice(0, 8);
    L.push(`  - engine: \`${JSON.stringify(pickSome(sm.engine, ks))}\`; reference: \`${JSON.stringify(pickSome(sm.reference, ks))}\`${sm.diffs.length > 8 ? ` (+${sm.diffs.length - 8} more keys)` : ''}`);
  });
  L.push('');
  return L;
}

// ---------------------------------------------------------------- spec 18.13 N10: 2025 and 2026 unchanged
// tests/diff/baseline-2025-2026.json holds, per earlier set (in order), the sha256 of its inputs and of the engine's
// results as this harness holds them (detail dropped for home-*, nj-yonkers-*, mfs-unsettled-* and plan-* sets), computed
// by tests/diff/baseline.js with the engine of origin/main before PARAMS[2027]. Every such set in the run must match.
const BASELINE_FILE = path.join(DIR, 'baseline-2025-2026.json');
function baselineCheck(scen, eng) {
  const B = JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8'));
  const want = new Map(B.sets.map(([set, n, inputs, engine]) => [set, { n, inputs, engine }]));
  const got = new Map();
  scen.forEach((s, i) => {
    if (!want.has(s.set)) return;
    const g = got.get(s.set) || { n: 0, inputs: crypto.createHash('sha256'), engine: crypto.createHash('sha256') };
    g.n++; g.inputs.update(JSON.stringify(s.input) + '\n'); g.engine.update(JSON.stringify(eng[i]) + '\n');
    got.set(s.set, g);
  });
  const bad = [];
  let sets = 0, n = 0;
  for (const [set, g] of got) {
    const w = want.get(set), gi = g.inputs.digest('hex'), ge = g.engine.digest('hex');
    sets++; n += g.n;
    if (g.n !== w.n || gi !== w.inputs) bad.push(`${set}: inputs changed (${g.n} scenarios, baseline ${w.n})`);
    else if (ge !== w.engine) bad.push(`${set}: engine results changed`);
  }
  // A full run also needs the earlier sets first, in the baseline order, and nothing missing.
  if (!SET_FILTER) {
    const runs = []; scen.slice(0, B.scenarios).forEach(s => { const l = runs[runs.length - 1]; if (l && l[0] === s.set) l[1]++; else runs.push([s.set, 1]); });
    if (JSON.stringify(runs) !== JSON.stringify(B.runs)) bad.push(`the first ${B.scenarios} scenarios are not the baseline sets in the baseline order`);
  }
  gateNote('next-year invariant N10 (2025 and 2026 byte-identical)', bad.length, 0);
  const line = `N10 (spec 18.13), 2025 and 2026 unchanged: ${sets - bad.filter(b => !b.startsWith('the first')).length} of ${sets} earlier sets (${n} scenarios) have byte-identical inputs and byte-identical engine results compared with ${B.engine} (tests/diff/baseline-2025-2026.json).${bad.length ? ' FAILED: ' + bad.slice(0, 10).join('; ') + '.' : ''}`;
  console.log(line);
  return line;
}

// ---------------------------------------------------------------- extra Social Security (docs/spec.md section 17)
// Sets ssx-*. Every key is compared above (the three new keys in ORDER, "exists on one side only" a mismatch, per
// return for separate; W1 to W4 as exact strings). Below: the section 17.7 invariants on both implementations.
const isSsSet = set => set.startsWith('ssx-');
const SS_M = { 2025: 1091820n, 2026: 1143900n, 2027: 1192260n };     // spec 17.3 M in cents (2027: spec 18.10.3), looked up by year like PLAN_DUE
// Sets that get the section 17.7 invariants: ssx-*, and the 2027 Social Security set.
const isSsInvSet = set => isSsSet(set) || set === 'nextyear-2027-ss';
const ssPeopleOf = inp => (['single', 'hoh'].includes(statusOf(inp)) ? [0] : [0, 1]);
const spousesOf = inp => (Array.isArray(inp.spouses) ? inp.spouses : []);
const ssHasKey = sp => !!sp && typeof sp === 'object' && hasOwn(sp, 'socialSecurityWithheld');
const ssBlank = v => v === undefined || v === null || v === '';
// A decimal string (as String(number) writes it) to whole cents, half up (spec 17.2 Cents, section 16.2).
function decimalToCents(str) {
  const m = /^(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(str);
  if (!m) throw new Error(`not a decimal: ${str}`);
  const frac = m[2] || '';
  const D = BigInt(m[1] + frac), exp = Number(m[3] || 0) - frac.length + 2;
  if (exp >= 0) return D * 10n ** BigInt(exp);
  const q = 10n ** BigInt(-exp);
  return D / q + (2n * (D % q) >= q ? 1n : 0n);
}
// spec 17.2 / 17.3 S1: given entry in cents, or null when not given (blank or not a number).
function ssEntryCents(sp) {
  if (!ssHasKey(sp)) return null;
  const v = sp.socialSecurityWithheld;
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  return v < 0 ? 0n : decimalToCents(String(v));
}
// spec 17.5 "Reporting a cent amount" (SS 14, SS 16): whole dollars as Number of the BigInt dollars, else the double
// nearest to c / 100 from its decimal string; past the largest finite double, that double with the sign of c.
function ssReport(c) {
  const a = c < 0n ? -c : c;
  let v = a % 100n === 0n ? Number(a / 100n) : Number(`${a / 100n}.${String(a % 100n).padStart(2, '0')}`);
  if (!Number.isFinite(v)) v = Number.MAX_VALUE;
  return c < 0n ? -v : v;
}
// Whole cents of a reported dollar amount by the Cents rule (spec 16.2: its shortest decimal string, half up), any size.
const ssCentsRule = v => (v < 0 ? -decimalToCents(String(-v)) : decimalToCents(String(v)));
// spec 17.5 step 3 before the credit: 100 x (fed_total_tax - fed_withheld - fed_addl_medicare_withheld), exact cents.
// null when one of the three is not a finite number.
const SS_BALANCE_PARTS = ['fed_total_tax', 'fed_withheld', 'fed_addl_medicare_withheld'];
const ssBalanceBeforeCents = v => (SS_BALANCE_PARTS.every(k => typeof v[k] === 'number' && Number.isFinite(v[k]))
  ? SS_BALANCE_PARTS.map(k => ssCentsRule(v[k])).reduce((a, b, i) => (i ? a - b : b)) : null);
const ssAllSmall = vals => vals.every(v => typeof v === 'number' && Math.abs(v) < CENTS_EXACT_LIMIT);
// spec 17.3 <E> / <S>
const ssMoneyText = c => `${c / 100n}.${String(c % 100n).padStart(2, '0')}`;
// Per person: given cents (null when not given or not on a return) and credit cents.
function ssExpected(inp) {
  const sp = spousesOf(inp), P = ssPeopleOf(inp), M = SS_M[inp.year];
  const E = [0, 1].map(j => (P.includes(j) ? ssEntryCents(sp[j]) : null));
  const credit = E.map(e => (e === null || M === undefined ? 0n : e > M ? e - M : 0n));
  return { E, credit, given: E.some(e => e !== null), M };
}
// Cents of a reported value; past 2^53 cents a double does not hold whole cents, so the expected cents are used.
const ssCentsOf = (v, expected) => (Math.abs(v) < CENTS_EXACT_LIMIT ? BigInt(Math.round(v * 100)) : expected);
// Household value = returns[0] + returns[1] for a cent key; exact below 2^50 cents, else to the double's precision.
function centsSumHolds(h, a, b) {
  if ([h, a, b].some(v => typeof v !== 'number')) return false;
  if (h === a + b) return true;
  if ([h, a, b].every(v => Math.abs(v) < CENTS_EXACT_LIMIT)) return Math.round(h * 100) === Math.round(a * 100) + Math.round(b * 100);
  return Math.abs(h - (a + b)) <= 4 * Number.EPSILON * Math.max(Math.abs(h), Math.abs(a), Math.abs(b));
}
// The same for a section 17 key (the three credit keys, and fed_balance when they exist) of a separate household:
// exact as above while every value is below 2^50 cents; otherwise each return's exact cents (credits from the entries,
// fed_balance from section 17.5 step 3) and their sum must each report as the value shown (spec 17.5, 17.7 inv. 10).
function ssSumHolds(inp, k, h, r0, r1) {
  const a = r0[k], b = r1[k];
  if (ssAllSmall([h, a, b])) return centsSumHolds(h, a, b);
  if ([r0, r1].some(r => ssBalanceBeforeCents(r) === null)) return false;
  const { credit } = ssExpected(inp);
  const exact = (r, j) => ({ fed_excess_ss_credit: credit[j], fed_excess_ss_credit_a: j === 0 ? credit[0] : 0n,
    fed_excess_ss_credit_b: j === 1 ? credit[1] : 0n, fed_balance: ssBalanceBeforeCents(r) - credit[j] })[k];
  const c0 = exact(r0, 0), c1 = exact(r1, 1);
  return a === ssReport(c0) && b === ssReport(c1) && h === ssReport(c0 + c1);
}
const ssW3 = /^Spouse ([12]) Social Security withheld \(\$(0|[1-9]\d*)\.(\d\d)\) differs from the \$(0|[1-9]\d*)\.\d\d figured from the salary entered; check box 4 of each W-2\.$/;
const ssW4 = /^Spouse ([12]) Social Security withheld \(\$(0|[1-9]\d*)\.(\d\d)\) is more than the \$(0|[1-9]\d*)\.\d\d figured from the salary entered; the salary may leave out a job\.$/;
const ssW1 = j => `Spouse ${j + 1} Social Security withheld is not a number; left blank.`;
const ssW2 = j => `Spouse ${j + 1} Social Security withheld was negative; set to 0.`;
const SS_HOME_NEXT = { NJ: 'NY', NY: 'NYC', NYC: 'Yonkers', Yonkers: 'NJ' };
const SS_WS_NEXT = { NJ: 'NY', NY: 'none', none: 'NJ' };
// Reruns: X0 (every entry removed) for every ssx scenario; invariant 7 (home, work states and salaries changed) on every
// 4th; invariant 8 (joint swap) on every 2nd joint one; invariant 9 (Spouse 2 entry removed) on one-person statuses.
function ssInvariantCases(scen) {
  const V = [];
  let k7 = 0, k8 = 0;
  scen.forEach((s, i) => {
    if (!isSsInvSet(s.set)) return;
    const inp = s.input, st = statusOf(inp);
    const x0 = clone(inp);
    spousesOf(x0).forEach(sp => { if (sp && typeof sp === 'object') delete sp.socialSecurityWithheld; });
    V.push({ kind: 'x0', i, input: x0 });
    if (k7++ % 4 === 0) {
      const x = clone(inp);
      x.home = SS_HOME_NEXT[homeOf(inp)];
      spousesOf(x).forEach(sp => {
        if (!sp || typeof sp !== 'object') return;
        sp.workState = SS_WS_NEXT[sp.workState] || 'NJ';
        sp.salary = Math.round(((Number(sp.salary) || 0) * 1.37 + 1234.56) * 100) / 100;
        delete sp.workInYonkers;
      });
      V.push({ kind: 'independent', i, input: x });
    }
    if (st === 'joint' && k8++ % 2 === 0) {
      const x = clone(inp);
      x.spouses = [x.spouses[1], x.spouses[0]];
      if (x.dcfsa) x.dcfsa.spouse = x.dcfsa.spouse === 1 ? 0 : 1;
      V.push({ kind: 'swap', i, input: x });
    }
    if ((st === 'single' || st === 'hoh') && ssHasKey(spousesOf(inp)[1])) {
      const x = clone(inp);
      delete x.spouses[1].socialSecurityWithheld;
      V.push({ kind: 'spouse2', i, input: x });
    }
  });
  return V;
}
function ssInvariants(scen, eng, ref) {
  const V = ssInvariantCases(scen);
  const engV = V.map(v => rerunEngine(v.input, 'social security invariants'));
  const refV = V.length ? referenceResults(V.map(v => v.input), 'social security invariants') : [];
  const R = {};
  const note = (side, kind, ok, id) => {
    const o = R[`${side}|${kind}`] = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
    if (ok === null) { o.skipped++; return; }
    o.n++;
    if (!ok) { o.fail++; if (o.first === null) o.first = id; }
  };
  const retVals = (x, st) => (st === 'separate' ? (Array.isArray(x.returns) && x.returns.length === 2 ? x.returns.map(r => r.values) : null) : []);
  const whole = x => JSON.stringify({ filingStatus: x.filingStatus, home: x.home, values: x.values, warnings: x.warnings,
    returns: Array.isArray(x.returns) ? x.returns.map(r => { const o = Object.assign({}, r); delete o.detail; delete o.trace; return o; }) : x.returns,
    withholdingPlan: x.withholdingPlan });
  const otherKeysSame = (a, b) => ORDER.every(k => k === 'fed_balance' || OPTIONAL_KEYS.has(k) || sameKey(k, a, b));
  // The PW11 / PW12 paycheck warnings (spec 16.7.9) sum each person's extra over the five plans, fed included, so they
  // follow the fed plan too; spec 17.7 invariant 11 does not name them. Every other warning must stay the same.
  const PW_PAYCHECK = /^Spouse [12] extra withholding (is more than half of each paycheck\.|plus what is already withheld is more than each paycheck; )/;
  const planWithoutFed = x => {
    if (!hasPlan(x)) return null;
    const p = clone(x[PLAN_KEY]);
    (Array.isArray(p.returns) ? p.returns : []).forEach(rp => { if (rp && typeof rp === 'object') { delete rp.fed; if (rp.penalty_free && typeof rp.penalty_free === 'object') delete rp.penalty_free.fed; } });
    if (Array.isArray(p.warnings)) p.warnings = p.warnings.filter(w => !PW_PAYCHECK.test(String(w)));
    return JSON.stringify(p);
  };
  for (const [side, base, rer] of [['engine', eng, engV], ['reference', ref, refV]]) {
    // no rerun: presence on every scenario (spec 17.6), the ssx-only checks below
    scen.forEach((s, i) => {
      const b = base[i];
      if (b.error) { note(side, 'presence', null, s.id); return; }
      const inp = s.input, st = statusOf(inp), x = ssExpected(inp);
      const rv = retVals(b, st);
      const places = [b.values, ...(rv || [])];
      note(side, 'presence', rv !== null && places.every(v => SS_KEYS.every(k => hasOwn(v, k) === x.given)), s.id);
      if (!isSsInvSet(s.set)) return;
      // 5: per person, never pooled; the return of the other spouse holds 0
      if (x.given && x.M !== undefined && rv !== null) {
        const want = (c0, c1) => [ssReport(c0 + c1), ssReport(c0), ssReport(c1)];
        const got = v => SS_KEYS.map(k => v[k]);
        let ok = JSON.stringify(got(b.values)) === JSON.stringify(want(x.credit[0], x.credit[1]));
        if (st === 'separate') ok = ok && JSON.stringify(got(rv[0])) === JSON.stringify(want(x.credit[0], 0n)) &&
          JSON.stringify(got(rv[1])) === JSON.stringify(want(0n, x.credit[1]));
        note(side, '5', ok, s.id);
      }
      // 10: separate household sums in cents
      if (st === 'separate' && x.given && rv !== null) note(side, '10', ['fed_balance', ...SS_KEYS].every(k => ssSumHolds(inp, k, b.values[k], rv[0], rv[1])), s.id);
      // 12 and the W1 to W4 part of 4 that needs no rerun
      const w = Array.isArray(b.warnings) ? b.warnings.map(String) : [];
      const sw = w.filter(t => SS_WARNING.test(t));
      const tags = t => { const m = ssW3.exec(t) || ssW4.exec(t); return m ? m[1] : null; };
      note(side, '12', !sw.some(t => ssW3.test(t) && sw.some(u => ssW4.test(u) && tags(u) === tags(t))), s.id);
      const sp = spousesOf(inp), P = ssPeopleOf(inp);
      const want1 = P.filter(j => ssHasKey(sp[j]) && !ssBlank(sp[j].socialSecurityWithheld) && typeof sp[j].socialSecurityWithheld !== 'number').map(ssW1);
      const want2 = P.filter(j => ssHasKey(sp[j]) && typeof sp[j].socialSecurityWithheld === 'number' && sp[j].socialSecurityWithheld < 0).map(ssW2);
      const okNotes = sw.every(t => {
        if (want1.includes(t) || want2.includes(t)) return true;
        const m3 = ssW3.exec(t), m4 = ssW4.exec(t), m = m3 || m4;
        if (!m) return false;
        const j = Number(m[1]) - 1, e = x.E[j];
        if (e === null || `${m[2]}.${m[3]}` !== ssMoneyText(e)) return false;
        return m3 ? e > 0n && e < x.M : e > x.M;
      });
      const counts = l => JSON.stringify(l.slice().sort());
      note(side, '4', okNotes && counts(sw.filter(t => /not a number|was negative/.test(t))) === counts([...want1, ...want2]) &&
        new Set(sw).size === sw.length, s.id);
    });
    // reruns
    V.forEach((v, j) => {
      const s = scen[v.i], b = base[v.i], x = rer[j], id = s.id;
      const inp = s.input, st = statusOf(inp), ex = ssExpected(inp);
      const kinds = { x0: ['1', '2', '3', '4', '6', '11'], independent: ['7'], swap: ['8'], spouse2: ['9'] }[v.kind];
      if (b.error || x.error) { kinds.forEach(k => note(side, k, null, id)); return; }
      const rb = retVals(b, st), rx = retVals(x, st);
      if (rb === null || rx === null) { kinds.forEach(k => note(side, k, false, id)); return; }
      if (v.kind === 'x0') {
        const sp = spousesOf(inp);
        const blankEverywhere = sp.every(p => !ssHasKey(p) || ssBlank(p.socialSecurityWithheld));
        if (blankEverywhere) note(side, '1', whole(b) === whole(x), id);
        note(side, '2', b.filingStatus === x.filingStatus && b.home === x.home && otherKeysSame(b.values, x.values) &&
          rb.every((r, k) => otherKeysSame(r, rx[k])), id);
        // 3: fed_balance(X) = fed_balance(X0) - fed_excess_ss_credit(X), in cents, per return and household. On exact
        // cents: X0's balance is its whole dollars, or past 2^53 dollars its section 17.5 step 3 cents (which must
        // report as X0's value); the credit is read from X below 2^50 cents, else from the entries; X must show the
        // section 17.5 report of the difference (equal to the reported difference while every value is below 2^53 cents).
        const shift = (vb, vx, expC) => {
          if (!Number.isInteger(vx.fed_balance)) return false;
          let B0 = BigInt(vx.fed_balance) * 100n;
          if (!Number.isSafeInteger(vx.fed_balance)) {
            B0 = ssBalanceBeforeCents(vx);
            if (B0 === null || ssReport(B0) !== vx.fed_balance) return false;
          }
          const C = hasOwn(vb, 'fed_excess_ss_credit') ? ssCentsOf(vb.fed_excess_ss_credit, expC) : 0n;
          return vb.fed_balance === ssReport(B0 - C);
        };
        note(side, '3', shift(b.values, x.values, ex.credit[0] + ex.credit[1]) &&
          (st !== 'separate' || (shift(rb[0], rx[0], ex.credit[0]) && shift(rb[1], rx[1], ex.credit[1]))), id);
        // 4: warnings(X) = warnings(X0) plus only W1 to W4 strings
        const wb = (Array.isArray(b.warnings) ? b.warnings.map(String) : []), wx = (Array.isArray(x.warnings) ? x.warnings.map(String) : []);
        note(side, '4', JSON.stringify(wb.filter(t => !SS_WARNING.test(t)).sort()) === JSON.stringify(wx.slice().sort()) &&
          !wx.some(t => SS_WARNING.test(t)), id);
        // 6: every given entry at most M: credit keys 0, result = X0 apart from the three keys and W1 to W3
        if (ex.M !== undefined && ex.E.every(e => e === null || e <= ex.M)) {
          const zero = v => SS_KEYS.every(k => !hasOwn(v, k) || v[k] === 0);
          note(side, '6', [b.values, ...rb].every(zero) && b.values.fed_balance === x.values.fed_balance &&
            rb.every((r, k) => r.fed_balance === rx[k].fed_balance) && !(b.warnings || []).some(t => ssW4.test(String(t))), id);
        }
        // 11: the helper's plan differs only in the fed plans and penalty_free.fed
        if (hasPlan(b) || hasPlan(x)) note(side, '11', hasPlan(b) === hasPlan(x) && planWithoutFed(b) === planWithoutFed(x), id);
      } else if (v.kind === 'independent') {
        const keys = vv => JSON.stringify(vv.map(o => SS_KEYS.map(k => (hasOwn(o, k) ? o[k] : '(no key)'))));
        note(side, '7', keys([b.values, ...rb]) === keys([x.values, ...rx]), id);
      } else if (v.kind === 'swap') {
        note(side, '8', ORDER.every(k => sameKey(k, b.values, Object.fromEntries(Object.keys(x.values).map(q => [swapAB(q), x.values[q]])))), id);
      } else if (v.kind === 'spouse2') {
        note(side, '9', whole(b) === whole(x), id);
      }
    });
  }
  const NAMES = {
    presence: '17.6 presence: the three keys exist (in values and, for separate, in both returns) exactly when someone on the returns has a given entry (every scenario)',
    1: '1. every entry blank (missing, null, ""): byte-identical to the input without the key (filingStatus, home, values, warnings, returns, withholdingPlan)',
    2: '2. X and X0 (every entry removed): every key of values and of each return other than fed_balance and the three new keys identical; filingStatus and home identical',
    3: '3. fed_balance(X) = fed_balance(X0) - fed_excess_ss_credit(X) in exact cents, per return and household; X shows the spec 17.5 report of that value (nearest double, saturated past the largest double; the reported difference itself while every value is below 2^53 cents)',
    4: '4. warnings(X) = warnings(X0) plus only W1 to W4; W1 and W2 exactly for the entries that are not numbers or negative; W3 only for 0 < E < M and W4 only for E > M, quoting E; each string once',
    5: '5. per person, never pooled: _a = max(0, E_a - M), _b = max(0, E_b - M) (0 when not given or not on a return), credit = _a + _b, each shown as the spec 17.5 report of its exact cents (nearest double, saturated past the largest double); the other spouse\'s key 0 on each separate return',
    6: '6. every given entry at most M: every credit key 0, fed_balance unchanged from X0, no W4',
    7: '7. independence: the credit keys are unchanged with another home, other work states and other salaries (every 4th ssx scenario)',
    8: '8. joint swap (with the entries): _a and _b exchange, every household value identical (every 2nd joint ssx scenario)',
    9: '9. single and head of household: removing spouses[1].socialSecurityWithheld changes nothing (byte-identical result)',
    10: '10. separate: household fed_excess_ss_credit, _a, _b and fed_balance = returns[0] + returns[1] in cents (past 2^50 cents: each return\'s exact cents and their sum, each shown as its spec 17.5 report)',
    11: '11. withholdingPlan differs from X0 only in each return\'s fed plan, penalty_free.fed and the PW11 / PW12 paycheck warnings (16.7.9: they add the fed extra; the spec sentence leaves them out)',
    12: '12. no W3 and W4 with the same spouse tag'
  };
  const md = [], summary = [], json = {};
  Object.keys(NAMES).forEach(kind => {
    const parts = ['engine', 'reference'].map(side => {
      const o = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
      json[`${side}|${kind}`] = o;
      return `${side} ${o.n - o.fail}/${o.n} hold${o.fail ? ` (first failure #${o.first})` : ''}${o.skipped ? `, ${o.skipped} not checked (threw)` : ''}`;
    });
    md.push(`- ${NAMES[kind]}: ${parts.join('; ')}.`);
    summary.push(`social security invariant ${kind}: ${parts.join('; ')}`);
  });
  return { md, summary, json };
}
function ssLine(scen, eng, ref, mismSet) {
  const G = {};
  let pre = 0, preAgree = 0;
  scen.forEach((s, i) => {
    const ok = !mismSet.has(s.id) && !eng[i].error && !ref[i].error;
    if (!isSsSet(s.set)) { pre++; if (ok) preAgree++; return; }
    const o = G[s.set] = G[s.set] || { n: 0, agree: 0, credit: 0 };
    o.n++; if (ok) o.agree++;
    if (!eng[i].error && eng[i].values.fed_excess_ss_credit > 0) o.credit++;
  });
  const ks = Object.keys(G);
  const n = ks.reduce((a, k) => a + G[k].n, 0), ag = ks.reduce((a, k) => a + G[k].agree, 0);
  console.log(`extra Social Security sets agree ${ag}/${n}; earlier scenarios agree ${preAgree}/${pre}`);
  return `Extra Social Security (sets ssx-*, docs/spec.md section 17): ${ag} of ${n} agree on every key. Per set (agree/total, credit above 0 in the engine): ${ks.map(k => `${k} ${G[k].agree}/${G[k].n}, credit ${G[k].credit}`).join('; ') || 'none'}. Scenarios from before the Social Security box was added (inputs byte-identical to the previous run): ${preAgree} of ${pre} agree.`;
}
// Scholarship credit sets (docs/spec.md section 24): agreement per set, and how many households use the credit.
function sgSection(scen, eng, ref, mism) {
  const bad = new Set(mism.map(m => m.id)), G = {};
  scen.forEach((s, i) => {
    if (!s.set.startsWith('sgx-')) return;
    const o = G[`${s.set} ${statusGroup(s.input)} ${s.input.year}`] = G[`${s.set} ${statusGroup(s.input)} ${s.input.year}`] || { n: 0, agree: 0, credit: 0, warn: 0 };
    o.n++;
    if (eng[i].error || ref[i].error) return;
    if (!bad.has(s.id)) o.agree++;
    if (eng[i].values.fed_scholarship_credit > 0) o.credit++;
    if (sgWarnings(eng[i]).length) o.warn++;
  });
  const ks = Object.keys(G).sort();
  if (!ks.length) return [];
  console.log(`scholarship credit sets agree ${ks.reduce((a, k) => a + G[k].agree, 0)}/${ks.reduce((a, k) => a + G[k].n, 0)}`);
  return ['## Federal scholarship credit (sets sgx-*, engine vs reference)', '',
    'Every key is compared, `fed_scholarship_credit` included (per return for separate; on one side only is a mismatch), and the SG1 and SG2 warnings as exact strings. Own seed, appended last.', '',
    '| Set, status, year | Scenarios | Full agreement | Credit above 0 | Warning given |', '|---|---|---|---|---|',
    ...ks.map(k => `| ${k} | ${G[k].n} | ${G[k].agree} | ${G[k].credit} | ${G[k].warn} |`), ''];
}
function ssSection(scen, eng, ref, mism) {
  const L = ['## Extra Social Security (sets ssx-*, engine vs reference)', ''];
  const mismById = {}; mism.forEach(m => { mismById[m.id] = m; });
  const G = {};
  scen.forEach((s, i) => {
    if (!isSsSet(s.set)) return;
    const key = `${s.set} ${statusGroup(s.input)} ${s.input.year}`;
    const o = G[key] = G[key] || { n: 0, agree: 0, keys: 0, warn: 0, eThrew: 0, rThrew: 0 };
    o.n++;
    if (eng[i].error) o.eThrew++;
    if (ref[i].error) o.rThrew++;
    if (eng[i].error || ref[i].error) return;
    if (!mismById[s.id]) o.agree++;
    if (SS_KEYS.some(k => hasOwn(eng[i].values, k))) o.keys++;
    if (ssWarnings(eng[i]).length) o.warn++;
  });
  L.push('Every key is compared, including the three new keys (`fed_excess_ss_credit`, `_a`, `_b`, after `fed_withheld`), per return for separate; a key on one side only is a mismatch. The warnings W1 to W4 of spec 17.3 are compared as exact strings (key `warnings(social security)`). Sets: ssx-cases (spec 17.11 cases 1 to 24 and H1 to H3), ssx-none, ssx-grid, ssx-check, ssx-clean, ssx-large, ssx-helper, ssx-fuzz, ssx-cases-large (cases 25 to 29, pinned, after every other scenario); own seed, appended last.', '');
  L.push('| Set, status, year | Scenarios | Full agreement | Engine has the keys | Engine gives a W1 to W4 note | Engine threw | Reference threw |');
  L.push('|---|---|---|---|---|---|---|');
  Object.keys(G).sort().forEach(k => { const o = G[k]; L.push(`| ${k} | ${o.n} | ${o.agree} | ${o.keys} | ${o.warn} | ${o.eThrew} | ${o.rThrew} |`); });
  L.push('', '### Social Security mismatches by first differing key', '');
  const byK = {};
  mism.filter(m => isSsSet(m.set)).forEach(m => { const k = planKeyNorm(baseKey(m.earliest)); (byK[k] = byK[k] || []).push(m); });
  const ranked = Object.entries(byK).sort((a, b) => b[1].length - a[1].length);
  if (!ranked.length) L.push('None.', '');
  ranked.slice(0, 25).forEach(([k, ms]) => {
    const sm = ms.slice().sort((a, b) => complexity(a.input) - complexity(b.input))[0];
    const sets = {}; ms.forEach(m => { sets[m.set] = (sets[m.set] || 0) + 1; });
    L.push(`- \`${k}\` (${ms.length}; sets ${JSON.stringify(sets)}). Smallest #${sm.id} (${sm.label}): \`${compactPlan(sm.input)}\``);
    const ks = sm.diffs.slice(0, 8);
    L.push(`  - engine: \`${JSON.stringify(pickSome(sm.engine, ks))}\`; reference: \`${JSON.stringify(pickSome(sm.reference, ks))}\`${sm.diffs.length > 8 ? ` (+${sm.diffs.length - 8} more keys)` : ''}`);
  });
  L.push('');
  return L;
}

// ---------------------------------------------------------------- invariant gate
// Any invariant failure on either side fails the run. Engine invariants 3b, 7a and 7b list expected exceptions with the
// rule behind each (diagnoses.js: negativeSavingsNote, cliffExplanation; shown in the report): only an exception no
// known rule explains is a failure there.
function invariantGate(groups) {
  const out = [];
  for (const [name, R] of groups) {
    const fails = {};
    for (const [k, o] of Object.entries(R)) {
      const [side, kind] = k.split('|');
      if (o.fail) fails[kind] = Object.assign(fails[kind] || { engine: 0, reference: 0 }, { [side]: o.fail });
    }
    for (const [kind, f] of Object.entries(fails)) out.push(`${name} ${kind}: engine ${f.engine}, reference ${f.reference}`);
  }
  return out;
}

// ---------------------------------------------------------------- plan for next year, simple view (docs/spec.md section 20)
// Sets nyplan-*. result.nextYearPlan is compared whole on every scenario (nested, arrays by index, warnings as a set,
// key "nextYearPlan" when only one side has it). Below: invariants NY1 to NY9 of 20.10 on both builds, and the section 19
// functions compared call by call (tests/diff/paycheck.js).
const PCK = require('./paycheck.js');
// nynew-* (section 21) are next-year households too: NY1 to NY9 run on them as well (their own report section is below).
const isNyNewSet = set => set.startsWith('nynew-');
const isFpSet = set => set === 'plan-nyflat';
const isNpSet = set => set.startsWith('nyplan-') || isNyNewSet(set) || isFpSet(set);
const NP_KEY = 'nextYearPlan';
const NP_TAXES = PLAN_TAXES;
const hasNp = x => !!x && !x.error && hasOwn(x, NP_KEY);
const isNpKey = k => k === NP_KEY || k.startsWith(NP_KEY + '.') || k.startsWith(NP_KEY + '[');
const npKeyNorm = k => planKeyNorm(k).replace(/persons\[\d+\]/, 'persons[i]');
function npDiffs(e, r) {
  const he = hasNp(e), hr = hasNp(r);
  if (!he && !hr) return [];
  if (he !== hr) return [NP_KEY];
  const out = [];
  const deep = (a, b, p) => {
    if (p === NP_KEY + '.warnings') { if (warnSet(a) !== warnSet(b)) out.push(p); return; }
    const oa = a !== null && typeof a === 'object', ob = b !== null && typeof b === 'object';
    if (!oa || !ob || Array.isArray(a) !== Array.isArray(b)) { if (a !== b || oa || ob) out.push(p); return; }
    if (Array.isArray(a)) { if (a.length !== b.length) { out.push(p); return; } a.forEach((x, i) => deep(x, b[i], `${p}[${i}]`)); return; }
    [...new Set([...Object.keys(a), ...Object.keys(b)])].forEach(k => deep(a[k], b[k], `${p}.${k}`));
  };
  deep(e[NP_KEY], r[NP_KEY], NP_KEY);
  return out;
}
function npGet(x, k) {
  if (!hasNp(x)) return undefined;
  let v = x[NP_KEY];
  for (const t of planTokens(k)) { if (v === null || typeof v !== 'object') return undefined; v = v[t]; }
  return v;
}
// Computation order: per return, the taxes in order (status first), then persons, headline, warnings.
const NP_TAX_FIELDS = ['status', 'reason', 'route', 'exactBlockedBy', 'exactBlockedSpouse', 'simpleBlockedBy', 'tax', 'projected', 'balance',
  'tolerance', 'readingGap', 'directPayment', 'dueDate', 'balanceAfter', 'people'];
function npKeyRank(k) {
  const t = planTokens(k);
  if (!t.length) return 0;
  if (t[0] === 'persons') return 8e6 + Number(t[1] || 0);
  if (t[0] === 'headline') return 9e6;
  if (t[0] !== 'returns') return 9.5e6;
  if (t.length < 3) return 1 + Number(t[1] || 0) * 1e5;
  const ti = NP_TAXES.indexOf(t[2]);
  const fi = t[3] ? NP_TAX_FIELDS.indexOf(t[3]) : -1;
  return 10 + Number(t[1]) * 1e5 + (ti < 0 ? 0 : 10 + ti * 1000) + (fi < 0 ? 0 : 1 + fi * 10) + (t[4] ? Number(t[4]) + 1 : 0);
}

// ---- section 19: the functions call by call
const pckInputs = list => list.map(c => ({ __paycheck__: c.fn, args: c.args }));
const pckSelected = () => !SET_FILTER || SET_FILTER.some(p => 'nyplan-'.startsWith(p) || p.startsWith('nyplan'));
function paycheckSection() {
  const L = ['## Section 19 functions, engine vs reference (docs/spec.md section 19)', ''];
  if (!pckSelected()) { L.push('Not run (--sets without nyplan-).', ''); return { md: L, fail: 0 }; }
  const C = PCK.calls();
  const eng = C.map(PCK.runEngineCall);
  const ref = referenceResults(pckInputs(C), 'section 19 calls');
  const G = {};
  C.forEach((c, i) => {
    const o = G[c.fn] = G[c.fn] || { n: 0, agree: 0, eThrew: 0, rThrew: 0, years: {}, Ns: {}, first: null };
    o.n++;
    const y = c.fn === 'yonkersNonresident' ? c.args[3] : c.fn === 'nj' ? c.args[5] : ['njAtNy', 'wageBase', 'share'].includes(c.fn) ? null : c.args[0];
    if (y) o.years[y] = (o.years[y] || 0) + 1;
    const N = ['yonkersNonresident', 'nj'].includes(c.fn) ? c.args[1] : ['njAtNy', 'wageBase'].includes(c.fn) ? null : c.fn === 'share' ? c.args[1] : c.args[2];
    if (N && [12, 24, 26, 52].includes(N)) o.Ns[N] = (o.Ns[N] || 0) + 1;
    const e = eng[i], r = ref[i];
    if (e.error) o.eThrew++;
    if (r.error) o.rThrew++;
    if (!e.error && !r.error && PCK.canon(e.value) === PCK.canon(r.value)) o.agree++;
    else if (!o.first) o.first = { args: c.args, engine: e.error || e.value, reference: r.error || r.value };
  });
  const n = C.length, agree = Object.values(G).reduce((a, o) => a + o.agree, 0);
  L.push(`Seed 20391215, ${PCK.PER_FN} cases per function (federal: each case with roundToDollar false and true; the three New York functions also with the "Married, but withhold at higher single rate" reading of 20.5.1, single lines with the married Table B). Years 2026 and 2027, every status and pay frequency, the Step 2 box, form amounts blank (0) and not, allowances 0 to 99, IT-2104.1 percentages, pay per paycheck from 0 to 1.5 times the top Method 3 band a year and beyond, about 40% of calls on a table edge (federal line 1i, New York net wages including the Method 3 start and threshold, the city lines, the Yonkers and New Jersey rows) at -1 / 0 / +1 cent or a few dollars off. Exact equality in cents on every returned amount. The higher-single readings come from the engine's own nysBaseBig and nyMethod2 (not exported; read from a private copy of src/engine.js). Agreement: ${agree} of ${n}.`, '');
  L.push('| Function | Calls | Agree | Engine threw | Reference threw | Years | Pay frequencies | First difference |');
  L.push('|---|---|---|---|---|---|---|---|');
  let fail = 0;
  Object.entries(G).forEach(([fn, o]) => {
    fail += o.n - o.agree;
    L.push(`| ${fn} | ${o.n} | ${o.agree} | ${o.eThrew} | ${o.rThrew} | ${JSON.stringify(o.years)} | ${JSON.stringify(o.Ns)} | ${o.first ? `\`${JSON.stringify(o.first)}\`` : 'none'} |`);
  });
  L.push('');
  console.log(`section 19 functions: ${agree}/${n} calls agree`);
  return { md: L, fail, line: `Section 19 functions (seed 20391215): ${agree} of ${n} calls agree exactly in cents.` };
}

// ---- section 20: harness reading of the cleaned input (20.4.1, 20.4.2, 20.4.3), for NY3, NY7, NY8 and NY9
const npObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const npBlankV = v => v === undefined || v === null || v === '';
const npIsNum = v => typeof v === 'number' && Number.isFinite(v);
const NP_COVERED = { 12: 12, 24: 24, 26: 26, 27: 26, 52: 52, 53: 52 };
const npPeopleOf = inp => (['single', 'hoh'].includes(statusOf(inp)) ? [0] : [0, 1]);
const npGroupsOf = inp => (statusOf(inp) === 'separate' ? [[0], [1]] : [npPeopleOf(inp)]);
const INVALID = Symbol('invalid');
function npCleanNext(ny) {
  if (!npObj(ny)) return null;
  const money = v => (npBlankV(v) || !npIsNum(v) ? null : v < 0 ? 0n : decimalToCents(String(v)));
  const fMoney = v => (npBlankV(v) ? 0 : npIsNum(v) && v >= 0 ? Number(decimalToCents(String(v))) : INVALID);
  const fCount = v => (npBlankV(v) ? 0 : npIsNum(v) && Number.isInteger(v) && v >= 0 ? v : INVALID);
  const fPct = v => (npBlankV(v) ? 10000 : npIsNum(v) && v >= 0 && v <= 100 ? Number(decimalToCents(String(v))) : INVALID);
  const fChoice = (v, list) => (npBlankV(v) ? null : typeof v === 'string' && list.includes(v) ? v : INVALID);
  const grp = g => (npObj(ny[g]) ? ny[g] : {});
  const form = (g, spec) => {
    const src = grp(g), f = {};
    for (const [k, fn] of Object.entries(spec)) f[k] = fn(src[k]);
    f.valid = Object.values(f).every(v => v !== INVALID);
    return f;
  };
  const pw = grp('priorWithheld'), prior = {};
  NP_TAXES.forEach(j => { prior[j] = money(pw[j]); });
  const P = !npBlankV(ny.paychecks) && npIsNum(ny.paychecks) && Number.isInteger(ny.paychecks) && ny.paychecks >= 1 && ny.paychecks <= 366 ? ny.paychecks : null;
  return {
    priorSalary: money(ny.priorSalary), prior, P,
    w4: form('w4', { status: v => fChoice(v, ['single', 'joint', 'hoh']), step2: v => (npBlankV(v) || v === false ? false : v === true ? true : INVALID),
      step3: fMoney, step4a: fMoney, step4b: fMoney, step4c: fMoney }),
    it2104: form('it2104', { status: v => fChoice(v, ['single', 'married', 'higherSingle']), line1: fCount, line2: fCount, line3: fMoney, line4: fMoney,
      line5: fMoney, nyPercent: fPct, yonkersPercent: fPct }),
    njw4: form('njw4', { filingBox: v => (npBlankV(v) ? null : npIsNum(v) && Number.isInteger(v) && v >= 1 && v <= 5 ? v : INVALID),
      rate: v => fChoice(v, ['A', 'B', 'C', 'D', 'E']), line4: fCount, line5: fMoney }),
    other: (() => { const v = fChoice(ny.otherStateTax, ['no', 'yes']); return { otherStateTax: v, valid: v !== INVALID }; })()
  };
}
// The people the plan reads equal the input (section 3 changes nothing): only then are NY3, NY7 and NY8's blocked-code
// allowance checked. Conservative: amounts well inside every limit, working people paid, sums inside salary.
function npSection3Clean(inp) {
  if (!STATUSES.includes(inp.filingStatus) || !(inp.home === undefined || HOMES.includes(inp.home))) return false;
  const ok2 = v => v === undefined || v === null || (npIsNum(v) && v >= 0 && decimalToCents(String(v)) === BigInt(Math.round(v * 100)));
  const one = ['single', 'hoh'].includes(inp.filingStatus);
  const dc = inp.dcfsa && npIsNum(inp.dcfsa.amount) ? inp.dcfsa.amount : 0;
  if (!ok2(dc) || dc > 5000 || (dc > 0 && one && inp.dcfsa.spouse !== 0) || (dc > 0 && ![0, 1].includes(inp.dcfsa.spouse))) return false;
  return npPeopleOf(inp).every(i => {
    const sp = inp.spouses[i];
    if (!npObj(sp)) return false;
    const pre = ['k401', 'healthPremiums', 'healthFsa', 'hsa'].map(k => sp[k]);
    if (!pre.every(ok2) || !ok2(sp.salary)) return false;
    const [k, h, f, s] = pre.map(v => v || 0), d = inp.dcfsa && inp.dcfsa.spouse === i ? dc : 0;
    if (sp.workInYonkers !== undefined && sp.workInYonkers !== false && !(sp.workInYonkers === true && sp.workState === 'NY')) return false;
    if (sp.workState === 'none') return !(sp.salary || 0) && !k && !h && !f && !s && !d;
    if (!['NY', 'NJ'].includes(sp.workState) || !(sp.salary > 0)) return false;
    if (k > 20000 || s > 2000 || f > 3300 || (s > 0 && !inp.hsaCoverage)) return false;
    return k + h + f + s + d <= sp.salary;
  });
}
function npRole(sp, home, j) {
  const ny = sp.workState === 'NY', nj = sp.workState === 'NJ', ykw = ny && sp.workInYonkers === true && home !== 'Yonkers';
  if (!ny && !nj) return null;
  const r = j === 'fed' ? [true, false] : j === 'ny' ? [ny, nj && home !== 'NJ'] : j === 'nyc' ? [home === 'NYC' && ny, home === 'NYC' && nj]
    : j === 'yonkers' ? [(home === 'Yonkers' && ny) || ykw, home === 'Yonkers' && nj] : [nj, home === 'NJ' && ny];
  return r[0] ? 'R' : r[1] ? 'O' : null;
}
// Per person of a clean household: cleaned salary and pre-tax amounts (cents), the cleaned nextYear.
function npPeopleModel(inp) {
  const home = homeOf(inp), c = s => (s ? Number(decimalToCents(String(s))) : 0);
  return [0, 1].map(i => {
    const sp = inp.spouses[i];
    if (!npObj(sp)) return null;
    const dcfsa = inp.dcfsa && inp.dcfsa.spouse === i && npIsNum(inp.dcfsa.amount) ? inp.dcfsa.amount : 0;
    return { i, sp, home, ws: sp.workState, ykw: sp.workState === 'NY' && sp.workInYonkers === true && home !== 'Yonkers',
      S: c(sp.salary), k: c(sp.k401), h: c(sp.healthPremiums), f: c(sp.healthFsa), s: c(sp.hsa), d: c(dcfsa), ny: npCleanNext(sp.nextYear) };
  });
}
// 20.4.3 checks 1 to 7 for one R/O person: the codes that fail (empty when the person passes).
function npExactFails(inp, p, j, role) {
  const year = inp.year, fails = [];
  if (!E.PARAMS[year] || !E.PARAMS[year].paycheck) fails.push('NO_TABLES');
  const ny = p.ny;
  if (!ny || ny.P === null) { fails.push('PAYCHECKS_MISSING'); return fails; }
  if (!NP_COVERED[ny.P]) fails.push('PAYCHECKS_NOT_COVERED');
  const form = role === 'O' ? ny.other : j === 'fed' ? ny.w4 : j === 'nj' ? ny.njw4 : ny.it2104;
  const chosen = role === 'O' ? ny.other.otherStateTax !== null : j === 'fed' ? ny.w4.status !== null : j === 'nj' ? ny.njw4.rate !== null || ny.njw4.filingBox !== null : ny.it2104.status !== null;
  if (!chosen) fails.push('FORMS_MISSING');
  if (!form.valid) fails.push('FORM_ENTRY_INVALID');
  if (role === 'O' && ny.other.otherStateTax === 'yes') fails.push('OTHER_STATE_TAX_TAKEN_OUT');
  if (j === 'yonkers' && p.ykw && fails.length === 0) {
    const N = NP_COVERED[ny.P], lines = E.PARAMS[year].paycheck.yonkers.nonresidentLines[N];
    const v = (2n * PCK.wFedOf(Object.assign({ P: ny.P }, p)) * BigInt(ny.it2104.yonkersPercent) + 10000n) / 20000n;
    if (v < BigInt(lines[lines.length - 1][0])) fails.push('YONKERS_LOW_PAY');
  }
  return fails;
}
const npPayUnchanged = p => p.ws === 'none' || (!!p.ny && p.ny.priorSalary !== null && p.ny.priorSalary === BigInt(p.S));
function npRequested(inp) { return npPeopleOf(inp).some(i => npObj(spousesOf(inp)[i]) && npObj(inp.spouses[i].nextYear)); }
const NP_LINE_KEY = { fed: ['w4', 'step4c'], ny: ['it2104', 'line3'], nyc: ['it2104', 'line4'], yonkers: ['it2104', 'line5'], nj: ['njw4', 'line5'] };

// Reruns: strip (every nextYear removed: NY1, NY2), write (each write put on its line: NY6), swap (joint: NY8),
// alone (separate: the other spouse's nextYear removed: NY8).
function npShareOk(inp) {
  const wp = inp.withholdingPlan, sh = npObj(wp) ? wp.extraShareA : undefined;
  if (sh === undefined || sh === null) return { ok: true, sh: null };
  return { ok: npIsNum(sh) && sh >= 0 && sh <= 1 && Math.round(sh * 1e4) / 1e4 === sh, sh };
}
function npInvariantCases(scen, engAt) {
  const V = [];
  scen.forEach((s, i) => {
    if (!isNpSet(s.set)) return;
    const inp = s.input, st = statusOf(inp);
    const x = clone(inp);
    spousesOf(x).forEach(sp => { if (npObj(sp)) delete sp.nextYear; });
    V.push({ kind: 'strip', i, input: x });
    const b = engAt(i);
    if (b && hasNp(b) && Array.isArray(b[NP_KEY].returns)) {
      const w = clone(inp);
      let any = false;
      b[NP_KEY].returns.forEach(rt => NP_TAXES.forEach(j => {
        const t = rt[j];
        if (!t || t.route !== 'EXACT' || !['INCREASE', 'DECREASE'].includes(t.status)) return;
        (t.people || []).forEach(q => {
          if (q.write === null || q.write === undefined) return;
          const ny = w.spouses[q.spouse].nextYear, [f, k] = NP_LINE_KEY[j];
          if (!npObj(ny) || !npObj(ny[f])) return;
          ny[f][k] = q.write / 100; any = true;
        });
      }));
      if (any) V.push({ kind: 'write', i, input: w });
    }
    if (st === 'joint' && npObj(inp.spouses[0].nextYear) && npObj(inp.spouses[1].nextYear)) {
      const { ok, sh } = npShareOk(inp);
      const tied = sh !== null ? Math.round(sh * 1e4) * 2 === 1e4 : String(inp.spouses[0].salary) === String(inp.spouses[1].salary);
      if (ok && !tied) {
        const y = clone(inp);
        y.spouses = [y.spouses[1], y.spouses[0]];
        const pw0 = inp.spouses[0].nextYear.priorWithheld, pw1 = inp.spouses[1].nextYear.priorWithheld;   // the household total stays on Spouse 1 (20.3)
        [[0, pw0], [1, pw1]].forEach(([k, pw]) => { if (pw === undefined) delete y.spouses[k].nextYear.priorWithheld; else y.spouses[k].nextYear.priorWithheld = clone(pw); });
        if (y.dcfsa) y.dcfsa.spouse = y.dcfsa.spouse === 1 ? 0 : 1;
        if (sh !== null) y.withholdingPlan.extraShareA = Math.round((1 - sh) * 1e4) / 1e4;
        V.push({ kind: 'swap', i, input: y });
      }
    }
    if (st === 'separate') {
      const keep = s.id % 2, other = 1 - keep;
      if (npObj(inp.spouses[keep].nextYear) && inp.spouses[other].nextYear !== undefined) {
        const y = clone(inp); delete y.spouses[other].nextYear;
        V.push({ kind: 'alone', i, input: y, keep });
      }
    }
  });
  return V;
}
function npInvariants(scen, eng, ref) {
  const V = npInvariantCases(scen, i => eng[i]);
  const engV = V.map(v => rerunEngine(v.input, 'next-year plan invariants'));
  const refV = V.length ? referenceResults(V.map(v => v.input), 'next-year plan invariants') : [];
  const R = {};
  const note = (side, kind, ok, id) => {
    const o = R[`${side}|${kind}`] = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
    if (ok === null) { o.skipped++; return; }
    o.n++;
    if (!ok) { o.fail++; if (o.first === null) o.first = id; }
  };
  const cleanOf = scen.map(s => (isNpSet(s.set) ? npSection3Clean(s.input) : false));
  for (const [side, base, rer] of [['engine', eng, engV], ['reference', ref, refV]]) {
    let others = 0;
    scen.forEach((s, i) => {
      const b = base[i];
      if (!isNpSet(s.set)) { if (!b.error) note(side, 'NY1-others', !hasNp(b), s.id); return; }
      if (b.error) { note(side, 'NY1-requested', null, s.id); return; }
      const inp = s.input, st = statusOf(inp);
      note(side, 'NY1-requested', hasNp(b) === npRequested(inp), s.id);
      if (!hasNp(b) || !Array.isArray(b[NP_KEY].returns)) return;
      const np = b[NP_KEY], clean = cleanOf[i], model = clean ? npPeopleModel(inp) : null;
      npGroupsOf(inp).forEach((g, r) => {
        const rt = np.returns[r];
        if (!rt) { note(side, 'NY3', false, s.id); return; }
        const holder = st === 'separate' ? r : 0;
        NP_TAXES.forEach(j => {
          const t = rt[j];
          if (!t) { note(side, 'NY3', false, s.id); return; }
          if (t.status === 'INCREASE') note(side, 'NY4', t.balanceAfter >= -t.tolerance && t.balanceAfter <= 0 && (t.people || []).reduce((a, q) => a + q.share, 0) === t.balance, s.id);
          if (t.status === 'DECREASE') note(side, 'NY5', t.balance < t.balanceAfter && t.balanceAfter <= 0 &&
            (t.people || []).every(q => q.write === null || (q.write >= 0 && q.write <= q.current)), s.id);
          if (!clean) { note(side, 'NY3', null, s.id); return; }
          // 22.7 item 8: on a return with a flat person, ny is checked for its table part (the flat people left out)
          const flatHere = j === 'ny' ? g.filter(k => fpOn(inp).includes(k)) : [];
          const ro = g.filter(k => !flatHere.includes(k)).map(k => model[k]).filter(p => p && npRole(p.sp, p.home, j)).map(p => ({ p, role: npRole(p.sp, p.home, j) }));
          if (!ro.length && !flatHere.length && t.tax === 0) { note(side, 'NY3', t.status === 'NOT_APPLICABLE', s.id); return; }
          if (t.status === 'NOT_APPLICABLE') { note(side, 'NY3', false, s.id); return; }
          const fails = ro.map(x => npExactFails(inp, x.p, j, x.role));
          const exactOk = fails.every(f => !f.length);
          const priorC = model[holder].ny ? model[holder].ny.prior[j] : null;
          const simpleOk = g.filter(k => !flatHere.includes(k)).every(k => npPayUnchanged(model[k])) && priorC !== null;
          const flatSum = key => (t.people || []).filter(q => q.flat).reduce((a, q) => a + BigInt(q.flat[key] === null ? 0 : q.flat[key]), 0n);
          const flatTaken = flatHere.length ? flatSum('takenOutNow') : 0n, flatW = flatHere.length ? flatSum('priorWithheld') : 0n;
          if (flatHere.length) {
            const want = t.flatBlockedBy !== null ? 'NONE' : !ro.length ? 'FLAT' : exactOk ? 'EXACT' : simpleOk ? 'SIMPLE' : 'NONE';
            note(side, 'NY3', t.route === want && (ro.length ? (t.exactBlockedBy === null) === exactOk && (t.simpleBlockedBy === null) === simpleOk
              : t.exactBlockedBy === null && t.simpleBlockedBy === null), s.id);
          } else {
            const want = exactOk ? 'EXACT' : simpleOk ? 'SIMPLE' : 'NONE';
            note(side, 'NY3', t.route === want && (t.exactBlockedBy === null) === exactOk && (t.simpleBlockedBy === null) === simpleOk, s.id);
          }
          if (t.route === 'SIMPLE') note(side, 'NY9', BigInt(t.projected) === (priorC - flatW + flatTaken + 50n) / 100n, s.id);
          if (t.route === 'EXACT') {
            let C = flatTaken;
            ro.forEach(({ p, role }) => {
              const ny = p.ny, N = NP_COVERED[ny.P];
              const form = { w4: ny.w4, it2104: ny.it2104, njw4: ny.njw4 };
              const rd = PCK.readings(j, Object.assign({}, p, { year: inp.year, P: ny.P, N, role, form }));
              C += rd.reduce((a, x) => (x < a ? x : a)) * BigInt(ny.P);
            });
            note(side, 'NY7', BigInt(t.projected) === (C + 50n) / 100n, s.id);
          }
        });
      });
    });
    V.forEach((v, k) => {
      const b = base[v.i], x = rer[k], s = scen[v.i], id = s.id;
      if (b.error || x.error) { note(side, v.kind === 'strip' ? 'NY2' : v.kind === 'write' ? 'NY6' : `NY8-${v.kind}`, null, id); return; }
      if (v.kind === 'strip') {
        note(side, 'NY1-stripped', !hasNp(x), id);
        const pickOut = y => JSON.stringify([y.filingStatus, y.home, y.values, y.warnings, y.returns, y.withholdingPlan]);
        note(side, 'NY2', pickOut(b) === pickOut(x), id);
        if (!npRequested(s.input)) note(side, 'NY1-identical', JSON.stringify(b) === JSON.stringify(x), id);
        return;
      }
      const pb = hasNp(b) ? b[NP_KEY] : null, px = hasNp(x) ? x[NP_KEY] : null;
      if (v.kind === 'write') {
        let ok = !!pb && !!px;
        if (ok) pb.returns.forEach((rt, r) => NP_TAXES.forEach(j => {
          const t = rt[j];
          if (!t || t.route !== 'EXACT' || !['INCREASE', 'DECREASE'].includes(t.status) || !(t.people || []).some(q => q.write !== null)) return;
          const u = px.returns[r] && px.returns[r][j];
          if (!u || u.balance !== t.balanceAfter || u.route !== 'EXACT') ok = false;
        }));
        note(side, 'NY6', ok, id);
        return;
      }
      if (v.kind === 'swap') {
        if (!pb || !px) { note(side, 'NY8-swap', !pb === !px, id); return; }
        const sw = q => Object.assign({}, q, { spouse: 1 - q.spouse });
        const bySp = arr => arr.slice().sort((a, c) => a.spouse - c.spouse);
        let ok = JSON.stringify(pb.headline) === JSON.stringify(px.headline) && JSON.stringify([pb.persons[1], pb.persons[0]]) === JSON.stringify(px.persons) &&
          warnSet(pb.warnings.map(w => (/ next-year priorWithheld\./.test(w) ? w : swapTag(w)))) === warnSet(px.warnings);   // the prior amount stays on Spouse 1
        NP_TAXES.forEach(j => {
          const t = pb.returns[0][j], u = px.returns[0][j];
          const rest = o => { const c = Object.assign({}, o); delete c.people; delete c.exactBlockedBy; delete c.exactBlockedSpouse; delete c.flatBlockedBy; delete c.flatBlockedSpouse; return JSON.stringify(c); };
          if (rest(t) !== rest(u)) ok = false;
          if (JSON.stringify(bySp(t.people.map(sw))) !== JSON.stringify(bySp(u.people))) ok = false;
          // Allowed only when both people fail a check (20.4.3 and 22.5.1 report the first in spouse order): then Spouse 1 is
          // blocked in both runs, and the rerun's Spouse 1 is this run's Spouse 2. flatBlockedBy exists only on a flat ny.
          for (const [code, who] of [['exactBlockedBy', 'exactBlockedSpouse'], ['flatBlockedBy', 'flatBlockedSpouse']]) {
            if (hasOwn(t, code) !== hasOwn(u, code)) { ok = false; continue; }
            const same = t[code] === u[code] && (t[who] === null || t[who] === undefined ? u[who] === t[who] : u[who] === 1 - t[who]);
            if (!same && !(t[who] === 0 && u[who] === 0)) ok = false;
          }
        });
        note(side, 'NY8-swap', ok, id);
        if (isFpSet(s.set) && fpOn(s.input).length) note(side, 'NF6-swap', ok, id);
        return;
      }
      const kp = v.keep, tag = `Spouse ${kp + 1}`;
      const wk = p => warnSet((p ? p.warnings : []).filter(w => String(w).startsWith(tag)));
      const okAlone = !!pb && !!px && JSON.stringify(pb.returns[kp]) === JSON.stringify(px.returns[kp]) &&
        JSON.stringify(pb.persons[kp]) === JSON.stringify(px.persons[kp]) && wk(pb) === wk(px);
      note(side, 'NY8-alone', okAlone, id);
      if (isFpSet(s.set) && fpOn(s.input).length) note(side, 'NF6-alone', okAlone, id);
    });
  }
  const NAMES = {
    'NY1-others': 'NY1. every scenario outside nyplan-* and nynew-* (no nextYear anywhere): no nextYearPlan key',
    'NY1-requested': 'NY1 / 20.4 "Plan requested". nyplan-* and nynew-*: a nextYearPlan key exactly when some person on the returns has a nextYear that is a JSON object',
    'NY1-stripped': 'NY1. nyplan-* and nynew-* rerun with every nextYear removed: no nextYearPlan key',
    'NY1-identical': 'NY1. nyplan-* and nynew-* households that request no plan: the whole result byte-identical to the rerun without nextYear',
    NY2: 'NY2. filingStatus, home, values, warnings, returns and withholdingPlan identical with and without every nextYear key',
    NY3: 'NY3. routes, per return and tax (section 3 changes nothing in the household): NOT_APPLICABLE exactly when no R/O person and T = 0; route EXACT when every R/O person passes 20.4.3 checks 1 to 7, else SIMPLE when every person on the return has pay unchanged and the prior amount is not blank, else NONE; exactBlockedBy and simpleBlockedBy null exactly when that route is available. ny on a return with a flat person (22.5.1): the same over the table people only, FLAT when there is no table R/O person, NONE when flatBlockedBy is set',
    NY4: 'NY4. INCREASE: -tolerance <= balanceAfter <= 0 and the shares sum to balance',
    NY5: 'NY5. DECREASE: balance < balanceAfter <= 0, every write between 0 and current',
    NY6: 'NY6. every exact-route INCREASE or DECREASE line set to its write and run again: that tax\'s balance equals this run\'s balanceAfter, route still EXACT',
    NY7: 'NY7. exact route: projected = floor((sum over R/O people of the smallest reading x P (+ the flat people\'s F(p), 22.5.2) + 50) / 100), readings from the section 19 functions (compared call by call below) on the harness\'s own wage bases',
    'NY8-swap': 'NY8. joint swap (every per-person key with nextYear; the household prior amount stays on Spouse 1, 20.3; dcfsa.spouse and extraShareA s -> 1 - s swapped; weights not tied, share null or 4 decimals): FieldNext numbers and exactBlockedSpouse swap, every tax-level, person and headline value identical, warnings with Spouse 1 / 2 exchanged. exactBlockedBy may differ only when both people fail a check (Spouse 1 blocked in both runs)',
    'NY8-alone': 'NY8. separate: the other spouse\'s nextYear removed: this spouse\'s ReturnNext, PersonNext and warnings identical',
    NY9: 'NY9. simple route: projected = the prior amount in cents rounded half up to whole dollars (22.5.2 on a return with a flat person: the prior amount minus the flat people\'s W plus their F(p))'
  };
  const md = [], summary = [], json = {};
  const nf6 = {};
  ['NF6-swap', 'NF6-alone'].forEach(kind => ['engine', 'reference'].forEach(side => { nf6[`${side}|${kind}`] = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null }; }));
  Object.keys(NAMES).forEach(kind => {
    const parts = ['engine', 'reference'].map(side => {
      const o = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
      json[`${side}|${kind}`] = o;
      return `${side} ${o.n - o.fail}/${o.n} hold${o.fail ? ` (first failure #${o.first})` : ''}${o.skipped ? `, ${o.skipped} not checked` : ''}`;
    });
    md.push(`- ${NAMES[kind]}: ${parts.join('; ')}.`);
    summary.push(`next-year plan invariant ${kind}: ${parts.join('; ')}`);
  });
  return { md, summary, json, nf6 };
}
function npSection(scen, eng, ref, mism) {
  const L = ['## Plan for next year, simple view (sets nyplan-*, docs/spec.md section 20)', ''];
  const mismById = {}; mism.forEach(m => { mismById[m.id] = m; });
  const G = {}, ST = {}, CODES = {};
  let n = 0, ag = 0;
  scen.forEach((s, i) => {
    if (!s.set.startsWith('nyplan-')) return;     // nynew-* are counted in their own section
    n++;
    const key = `${s.set} ${statusGroup(s.input)} ${s.input.year}`;
    const o = G[key] = G[key] || { n: 0, agree: 0, np: 0, eKey: 0, eThrew: 0, rThrew: 0 };
    o.n++;
    if (eng[i].error) o.eThrew++;
    if (ref[i].error) o.rThrew++;
    if (eng[i].error || ref[i].error) return;
    if (!mismById[s.id]) { o.agree++; ag++; }
    if (!npDiffs(eng[i], ref[i]).length) o.np++;
    if (hasNp(eng[i])) {
      o.eKey++;
      const p = eng[i][NP_KEY];
      p.returns.forEach(rt => NP_TAXES.forEach(j => { const t = rt[j]; const k = `${t.status}/${t.reason}/${t.route}`; ST[k] = (ST[k] || 0) + 1;
        [t.exactBlockedBy, t.simpleBlockedBy].forEach(c => { if (c) CODES[c] = (CODES[c] || 0) + 1; }); }));
      const hk = `headline ${p.headline.kind}/${p.headline.after}`; ST[hk] = (ST[hk] || 0) + 1;
    }
  });
  L.push(`Seed 20381215, appended after every earlier set: next-year inputs X' as 20.3 builds them, plan years 2027, 2026 and some 2025 (no section 19 tables). nyplan-cases: the worked cases of 20.11 (1 to 15d). nyplan-grid: every status x home (NJ, NY, NYC, Yonkers) x job pair (New York, New York in Yonkers, New Jersey, none) x route (simple, exact, raise, cut, both, none) x paychecks (12, 24, 26, 27, 52, 53, another count, blank). nyplan-joint: joint couples with one, both or neither form set and either pay changed. nyplan-blocked: each blocked-by code forced per status and home. nyplan-steer: balances steered to 0, just owing, just over (inside and past the tolerance) and under a dollar a paycheck on both routes. nyplan-invalid: entries the cleaning rules reject (NW1 to NW5, groups and nextYear that are not objects). nyplan-fuzz: everything random, including section 3 clamps. nyplan-none: inputs that request no plan. The whole nextYearPlan is compared key by key, exact (warnings as a set). Full agreement: ${ag} of ${n}.`, '');
  L.push(`Statuses, reasons and routes reached (engine, per return and tax): ${Object.entries(ST).sort().map(([k, v]) => `${k} ${v}`).join(', ')}.`, '');
  L.push(`Blocked-by codes reached (engine): ${Object.entries(CODES).sort().map(([k, v]) => `${k} ${v}`).join(', ')}.`, '');
  L.push('| Set, status, year | Scenarios | Full agreement | nextYearPlan agrees | Engine has nextYearPlan | Engine threw | Reference threw |');
  L.push('|---|---|---|---|---|---|---|');
  Object.keys(G).sort().forEach(k => { const o = G[k]; L.push(`| ${k} | ${o.n} | ${o.agree} | ${o.np} | ${o.eKey} | ${o.eThrew} | ${o.rThrew} |`); });
  L.push('', '### Next-year plan mismatches by first differing key', '');
  const byK = {};
  mism.filter(m => isNpSet(m.set) || m.diffs.some(isNpKey)).forEach(m => { const k = npKeyNorm(baseKey(m.earliest)); (byK[k] = byK[k] || []).push(m); });
  const ranked = Object.entries(byK).sort((a, b) => b[1].length - a[1].length);
  if (!ranked.length) L.push('None.', '');
  ranked.slice(0, 30).forEach(([k, ms]) => {
    const sm = ms.slice().sort((a, b) => JSON.stringify(a.input).length - JSON.stringify(b.input).length)[0];
    const sets = {}; ms.forEach(m => { sets[m.set] = (sets[m.set] || 0) + 1; });
    L.push(`- \`${k}\` (${ms.length}; sets ${JSON.stringify(sets)}). Smallest #${sm.id} (${sm.label}): \`${JSON.stringify(sm.input)}\``);
    const ks = sm.diffs.slice(0, 8);
    L.push(`  - engine: \`${JSON.stringify(pickSome(sm.engine, ks))}\`; reference: \`${JSON.stringify(pickSome(sm.reference, ks))}\`${sm.diffs.length > 8 ? ` (+${sm.diffs.length - 8} more keys)` : ''}`);
  });
  L.push('');
  console.log(`next-year plan sets agree ${ag}/${n}`);
  return { md: L, line: `Plan for next year, simple view (sets nyplan-*, docs/spec.md section 20): ${ag} of ${n} agree on every key, the whole nextYearPlan included.` };
}

// ---------------------------------------------------------------- New York State tax as a fixed percent of pay (docs/spec.md section 22)
// Set plan-nyflat. Compared whole above (nextYearPlan key by key, flat and flatBlockedBy included); NY1 to NY9 run on it
// with the npInvariants above (22.7 item 8). Here: the worked cases of 22.11 on both builds and invariants NF1 to NF8.
// The flat people (22.3): people on the returns with workState "NY" whose nextYear.nyFlat.on is exactly true.
function fpOn(inp) {
  return npPeopleOf(inp).filter(i => { const sp = spousesOf(inp)[i]; return npObj(sp) && sp.workState === 'NY' && npObj(sp.nextYear) && npObj(sp.nextYear.nyFlat) && sp.nextYear.nyFlat.on === true; });
}
const FP_MILLION = 1000000n;
const fpF = (q, base) => (2n * BigInt(q) * BigInt(base) + FP_MILLION) / (2n * FP_MILLION);     // 22.4.3
const fpQ = o => (o.percentWrite !== null ? o.percentWrite : o.percentNow);
const fpPlanned = t => !!t && t.status !== 'NO_PLAN' && t.status !== 'NOT_APPLICABLE';
// Shortest decimal string digits after the point (22.3), for the NF4 percent pair.
const fpTyped = v => { const s = String(v); return s.includes('e') ? null : s.includes('.') ? s.split('.')[1].length : 0; };
// Reruns (no engine result needed): strip (every nyFlat removed: NF1, NF7), off (every nyFlat.on false: NF1),
// pairT (more mortgage interest: a lower or equal T, NF4) and pairP (one flat person's percent raised by whole steps, NF4).
function fpInvariantCases(scen) {
  const V = [];
  scen.forEach((s, i) => {
    if (!isFpSet(s.set)) return;
    const inp = s.input, on = fpOn(inp);
    const strip = clone(inp), off = clone(inp);
    spousesOf(strip).forEach(sp => { if (npObj(sp) && npObj(sp.nextYear)) delete sp.nextYear.nyFlat; });
    spousesOf(off).forEach(sp => { if (npObj(sp) && npObj(sp.nextYear) && npObj(sp.nextYear.nyFlat)) sp.nextYear.nyFlat.on = false; });
    V.push({ kind: 'strip', i, input: strip });
    if (!on.length) return;
    V.push({ kind: 'off', i, input: off });
    if (s.id % 2 === 0) {
      const y = clone(inp);
      y.mortgageInterest = (Number(y.mortgageInterest) || 0) + [3000, 10000, 30000][s.id % 3];
      V.push({ kind: 'pairT', i, input: y });
      return;
    }
    const f = on.find(k => { const v = inp.spouses[k].nextYear.nyFlat.percent; return npIsNum(v) && v > 0 && v < 100 && fpTyped(v) !== null && fpTyped(v) <= 4; });
    if (f === undefined) return;
    const nf = inp.spouses[f].nextYear.nyFlat, typed = fpTyped(nf.percent);
    const d = npIsNum(nf.percentDecimals) && Number.isInteger(nf.percentDecimals) && nf.percentDecimals >= typed && nf.percentDecimals <= 4 ? nf.percentDecimals : typed;
    const step = 10 ** (4 - d), pm = Math.round(nf.percent * 1e4);
    const y = clone(inp);
    y.spouses[f].nextYear.nyFlat.percent = Math.min(1000000, pm + step * (1 + (s.id % 7) * 3)) / 1e4;
    y.spouses[f].nextYear.nyFlat.percentDecimals = d;
    V.push({ kind: 'pairP', i, input: y, who: f });
  });
  return V;
}
// NF8 (22.7, added 2026-12-17): on a return whose flat people all have a blank percent and a blank W and whose ny is
// planned, type each percentWrite back (decimals digits) with percentDecimals = decimals. Built from the engine's result
// (as NY6's writes); the reference side is checked only where its own result gives the same percents.
const fpBackReturns = (inp, x) => (!x || x.error || !hasNp(x) ? [] : npGroupsOf(inp).map((g, r) => r).filter(r => {
  const t = x[NP_KEY].returns[r] && x[NP_KEY].returns[r].ny, fl = t && Array.isArray(t.people) ? t.people.filter(q => npObj(q.flat)) : [];
  return fl.length && fpPlanned(t) && fl.every(q => q.flat.percentNow === null && q.flat.priorWithheld === null && q.flat.decimals !== null && q.flat.percentWrite !== null);
}));
const fpBackSig = (x, rs) => JSON.stringify(rs.map(r => x[NP_KEY].returns[r].ny.people.filter(q => npObj(q.flat)).map(q => [q.spouse, q.flat.percentWrite, q.flat.decimals])));
function fpTypeBackCases(scen, engAt) {
  const V = [];
  scen.forEach((s, i) => {
    if (!isFpSet(s.set)) return;
    const x = engAt(i), rs = fpBackReturns(s.input, x);
    if (!rs.length) return;
    const y = clone(s.input);
    rs.forEach(r => x[NP_KEY].returns[r].ny.people.filter(q => npObj(q.flat)).forEach(q => {
      const o = q.flat, nf = y.spouses[q.spouse].nextYear.nyFlat;
      nf.percent = Number((o.percentWrite / 1e4).toFixed(o.decimals));
      nf.percentDecimals = o.decimals;
    }));
    V.push({ kind: 'typeBack', i, input: y, returns: rs, sig: fpBackSig(x, rs) });
  });
  return V;
}
function fpInvariants(scen, eng, ref, nf6) {
  const V = fpInvariantCases(scen).concat(fpTypeBackCases(scen, i => eng[i]));
  const engV = V.map(v => rerunEngine(v.input, 'flat percent invariants'));
  const refV = V.length ? referenceResults(V.map(v => v.input), 'flat percent invariants') : [];
  const R = {};
  const note = (side, kind, ok, id) => {
    const o = R[`${side}|${kind}`] = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
    if (ok === null) { o.skipped++; return; }
    o.n++;
    if (!ok) { o.fail++; if (o.first === null) o.first = id; }
  };
  const flatsOf = t => (t && Array.isArray(t.people) ? t.people.filter(q => npObj(q.flat)) : []);
  const pickOut = y => JSON.stringify([y.filingStatus, y.home, y.values, y.warnings, y.returns, y.withholdingPlan]);
  for (const [side, base, rer] of [['engine', eng, engV], ['reference', ref, refV]]) {
    scen.forEach((s, i) => {
      if (!isFpSet(s.set)) return;
      const b = base[i], inp = s.input;
      if (b.error || !hasNp(b)) return;
      const on = fpOn(inp);
      npGroupsOf(inp).forEach((g, r) => {
        const t = b[NP_KEY].returns[r] && b[NP_KEY].returns[r].ny;
        if (!g.some(k => on.includes(k))) return;
        const fl = flatsOf(t);
        note(side, 'NF0', fl.length === g.filter(k => on.includes(k)).length && hasOwn(t, 'flatBlockedBy') && hasOwn(t, 'flatBlockedSpouse'), s.id);
        // NF2 as restated 2026-12-17: k_i >= 1 exactly when target > 0; a blank percent has percentNow null
        const allK = fl.every(q => q.flat.target !== null && q.flat.target > 0);
        const blanks = fl.filter(q => q.flat.percentNow === null && q.flat.decimals !== null).length;
        if (fpPlanned(t)) note(side, 'NF2', t.balanceAfter <= 0, s.id);
        if (t.status === 'INCREASE') note(side, 'NF2', -t.tolerance <= t.balanceAfter && t.balanceAfter <= 0, s.id);
        if (t.status === 'DECREASE') note(side, 'NF2', t.balance < t.balanceAfter && t.balanceAfter <= 0 && (!allK || -t.balanceAfter <= t.tolerance), s.id);
        if (t.status === 'BALANCED') note(side, 'NF2', t.balanceAfter === 0, s.id);
        if (t.status === 'OVER_WITHHELD') note(side, 'NF2', t.reason === 'UNDER_A_STEP' && (blanks === 0 ? t.balanceAfter === t.balance && t.balance < 0
          : t.balanceAfter <= t.balance && t.balance <= 0 && (!(blanks === fl.length && allK) || -t.balanceAfter <= t.tolerance)), s.id);
        fl.forEach(q => {
          const o = q.flat;
          if (o.percentNow === null && o.decimals !== null) note(side, 'NF3-blank', (o.percentWrite !== null) === (t.status !== 'NO_PLAN'), s.id);
          if (o.percentWrite === null) return;
          let ok = o.takenOutAfter >= o.target && BigInt(o.takenOutAfter) === fpF(o.percentWrite, o.base);
          if (o.percentWrite >= o.step) ok = ok && fpF(o.percentWrite - o.step, o.base) < BigInt(o.target);
          note(side, 'NF3', ok, s.id);
          if (o.percentNow !== null && o.takenOutNow !== null) note(side, 'NF4-F', (o.percentWrite > o.percentNow) === (o.takenOutAfter > o.takenOutNow) || o.takenOutAfter === o.takenOutNow, s.id);
        });
        // NF5: section 3 changes nothing, salary = priorSalary and w' = w
        if (!npSection3Clean(inp)) { if (fl.length) note(side, 'NF5', null, s.id); return; }
        const model = npPeopleModel(inp);
        fl.forEach(q => {
          const p = model[q.spouse], nf = inp.spouses[q.spouse].nextYear.nyFlat, o = q.flat;
          if (!p.ny || p.ny.priorSalary === null || p.ny.priorSalary !== BigInt(p.S)) return;
          const a0 = npBlankV(nf.priorPreTax) ? 0n : npIsNum(nf.priorPreTax) ? (nf.priorPreTax < 0 ? 0n : decimalToCents(String(nf.priorPreTax))) : 0n;
          const S = BigInt(p.S), w = S - a0 > 0n ? S - a0 : 0n, w2x = S - BigInt(p.k + p.h + p.f + p.s + p.d), w2 = w2x > 0n ? w2x : 0n;
          if (w !== w2 || o.base === null || o.takenOutNow === null || o.priorWithheld === null) return;
          if (o.percentNow !== null) note(side, 'NF5', o.base === o.priorBase && (o.priorWithheld - o.takenOutNow === 0 || o.priorWithheld - o.takenOutNow === 1), s.id);
          else if (w > 0n) note(side, 'NF5-blank', BigInt(o.base) === w && o.takenOutNow === o.priorWithheld && o.nowKnown === true, s.id);
        });
      });
    });
    const stripOf = {};
    V.forEach((v, k) => { if (v.kind === 'strip') stripOf[v.i] = rer[k]; });
    V.forEach((v, k) => {
      const b = base[v.i], x = rer[k], s = scen[v.i], id = s.id, inp = s.input, on = fpOn(inp);
      const kindOf = { strip: on.length ? 'NF7' : 'NF1', off: 'NF1-off', pairT: 'NF4-T', pairP: 'NF4-P', typeBack: 'NF8' }[v.kind];
      if (b.error || x.error) { note(side, kindOf, null, id); return; }
      if (v.kind === 'strip') {
        if (!on.length) { note(side, 'NF1', JSON.stringify(b) === JSON.stringify(x), id); return; }
        let ok = pickOut(b) === pickOut(x) && hasNp(b) === hasNp(x);
        if (ok && hasNp(b)) npGroupsOf(inp).forEach((g, r) => NP_TAXES.forEach(j => {
          if (j === 'ny' && g.some(q => on.includes(q))) return;
          if (JSON.stringify(b[NP_KEY].returns[r][j]) !== JSON.stringify(x[NP_KEY].returns[r][j])) ok = false;
        }));
        note(side, 'NF7', ok, id);
        return;
      }
      if (v.kind === 'off') { const st = stripOf[v.i]; note(side, 'NF1-off', !!st && !st.error && JSON.stringify(x) === JSON.stringify(st), id); return; }
      if (!hasNp(b) || !hasNp(x)) { note(side, kindOf, null, id); return; }
      if (v.kind === 'typeBack') {
        const rs = fpBackReturns(inp, b);
        if (JSON.stringify(rs) !== JSON.stringify(v.returns) || fpBackSig(b, rs) !== v.sig) { note(side, 'NF8', null, id); return; }
        rs.forEach(r => {
          const t = b[NP_KEY].returns[r].ny, u = x[NP_KEY].returns[r].ny;
          const bases = tt => JSON.stringify(flatsOf(tt).map(q => [q.spouse, q.flat.base]));
          note(side, 'NF8', fpPlanned(u) && u.tax === t.tax && u.balance === t.balanceAfter && u.status !== 'INCREASE' && bases(u) === bases(t), id);
        });
        return;
      }
      npGroupsOf(inp).forEach((g, r) => {
        const t = b[NP_KEY].returns[r].ny, u = x[NP_KEY].returns[r].ny;
        if (!g.some(q => on.includes(q))) return;
        if (!fpPlanned(t) || !fpPlanned(u)) { note(side, kindOf, null, id); return; }
        const qs = (tt, who) => fpQ(flatsOf(tt).find(q => q.spouse === who).flat);
        if (v.kind === 'pairT') {
          flatsOf(t).forEach(q => {
            const q1 = qs(t, q.spouse), q2 = qs(u, q.spouse);
            note(side, 'NF4-T', u.tax >= t.tax ? q2 >= q1 : q2 <= q1, id);
          });
        } else if (g.includes(v.who)) {
          // a higher typed percent "with the same W" proves a smaller base (22.7 NF4); with W blank the pay base is fixed
          const wOf = tt => flatsOf(tt).find(q => q.spouse === v.who).flat.priorWithheld;
          if (wOf(t) === null) { note(side, 'NF4-P', null, id); return; }
          note(side, 'NF4-P', qs(u, v.who) >= qs(t, v.who), id);
        }
      });
    });
  }
  Object.entries(nf6 || {}).forEach(([k, o]) => { R[k] = o; });
  const NAMES = {
    NF0: 'Shape (22.6): on a return with a flat person, its ny TaxNext has flatBlockedBy and flatBlockedSpouse and one flat object per flat person',
    NF1: 'NF1. no person on the returns with nyFlat.on exactly true: the whole result byte-identical to the same input with every nyFlat removed',
    'NF1-off': 'NF1. every nyFlat.on set to false: the whole result byte-identical to the same input with every nyFlat removed',
    NF2: 'NF2 (restated 2026-12-17). flat ny not NO_PLAN: balanceAfter <= 0; INCREASE: -tolerance <= balanceAfter; DECREASE: balance < balanceAfter, and -balanceAfter <= tolerance when every flat person has target > 0 (k >= 1); BALANCED: balanceAfter = 0; OVER_WITHHELD: reason UNDER_A_STEP, balanceAfter = balance < 0 with no blank percent, else balanceAfter <= balance <= 0 and -balanceAfter <= tolerance when every flat person is blank with target > 0',
    NF3: 'NF3. percentWrite not null: takenOutAfter = F(percentWrite) >= target, and F(percentWrite - step) < target when percentWrite >= step (F from base, exact integers)',
    'NF3-blank': 'NF3. a blank percent (percentNow null, decimals not null): percentWrite not null exactly when ny is not NO_PLAN',
    'NF4-T': 'NF4. more mortgage interest on the same household (base unchanged): a higher or equal T never gives a lower percent (percentWrite, else percentNow), per flat person; both runs planned',
    'NF4-P': 'NF4. one flat person\'s percent raised by whole steps (same W, same decimals): that person\'s percent never lower; both runs planned; W known (with W blank the base does not depend on the percent, not checked)',
    'NF4-F': 'NF4. F nondecreasing: takenOutAfter above takenOutNow exactly when percentWrite is above percentNow (or equal amounts); typed percent',
    NF5: 'NF5. own base, salary = priorSalary and w\' = w (section 3 changes nothing): base = priorBase and takenOutNow is W or W - 1 cents',
    'NF5-blank': 'NF5. blank percent with W known, salary = priorSalary and w\' = w > 0: base = w, takenOutNow = W exactly, nowKnown true',
    'NF6-swap': 'NF6. NY8 swap on plan-nyflat households with a flat person (nyFlat moves with the rest of nextYear; flatBlockedSpouse swaps like exactBlockedSpouse)',
    'NF6-alone': 'NF6. separate: the other spouse\'s nextYear removed: this spouse\'s ReturnNext, PersonNext and warnings identical',
    NF7: 'NF7. option removed (every nyFlat dropped): every TaxNext other than ny of a return with a flat person, and every output outside nextYearPlan, identical',
    NF8: 'NF8. a planned ny whose flat people all have a blank percent and a blank W: with each percentWrite typed back (decimals digits, percentDecimals = decimals) the rerun is planned, tax unchanged, every base unchanged, balance = this run\'s balanceAfter, status not INCREASE'
  };
  const md = [], summary = [], json = {};
  Object.keys(NAMES).forEach(kind => {
    const parts = ['engine', 'reference'].map(side => {
      const o = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null };
      json[`${side}|${kind}`] = o;
      return `${side} ${o.n - o.fail}/${o.n} hold${o.fail ? ` (first failure #${o.first})` : ''}${o.skipped ? `, ${o.skipped} not checked` : ''}`;
    });
    md.push(`- ${NAMES[kind]}: ${parts.join('; ')}.`);
    summary.push(`flat percent invariant ${kind}: ${parts.join('; ')}`);
  });
  return { md, summary, json };
}
// Worked cases of 22.11, expected values copied from the spec text (both builds).
// The "unless stated" keys of 22.11.1, the existing FieldNext keys of a flat person (22.6), and a blank percent's flat keys.
const FP_T0 = { reason: 'NONE', exactBlockedBy: null, exactBlockedSpouse: null, simpleBlockedBy: null, flatBlockedBy: null, flatBlockedSpouse: null, readingGap: 0, directPayment: 0, dueDate: null };
const FP_P0 = { add: 0, current: null, write: null };
const FP_BLANK = { percentNow: null, decimals: 1, step: 1000, priorBase: null, baseGap: 0 };
const FP_FLAT_KEYS = ['percentNow', 'decimals', 'step', 'priorWithheld', 'priorBase', 'base', 'baseGap', 'nowKnown', 'takenOutNow', 'target', 'percentWrite', 'takenOutAfter'];
const FP_CASES = {
  'case 19': { t: { status: 'INCREASE', route: 'FLAT', reason: 'NONE', tax: 11136, projected: 10890, balance: 246, balanceAfter: -150, tolerance: 198, flatBlockedBy: null },
    f: { percentNow: 55000, decimals: 1, step: 1000, priorWithheld: 1089000, priorBase: 19800000, base: 19800000, baseGap: 0, takenOutNow: 1089000, target: 1113600, percentWrite: 57000, takenOutAfter: 1128600 },
    p: { line: 'NY_FLAT_PERCENT', share: 246, write: null } },
  'case 20': { t: { status: 'INCREASE', route: 'FLAT', tax: 12296, projected: 11979, balance: 317, balanceAfter: -119, tolerance: 218 },
    f: { base: 21780000, takenOutNow: 1197900, target: 1229600, percentWrite: 57000, takenOutAfter: 1241460 } },
  'case 21': { t: { status: 'INCREASE', route: 'FLAT', tax: 11136, projected: 10474, balance: 662, balanceAfter: -16, tolerance: 20 },
    f: { percentNow: 52500, decimals: 2, step: 100, priorWithheld: 997500, base: 19950000, baseGap: 50000, takenOutNow: 1047375, target: 1113575, percentWrite: 55900, takenOutAfter: 1115205 } },
  'case 22': { t: { status: 'INCREASE', route: 'EXACT', tax: 13569, projected: 11970, balance: 1599, balanceAfter: -1281, tolerance: 1440, exactBlockedBy: null, flatBlockedBy: null },
    f: { percentNow: 50000, decimals: 0, step: 10000, priorWithheld: 720000, base: 14400000, takenOutNow: 720000, target: 879900, percentWrite: 70000, takenOutAfter: 1008000 },
    p1: { line: 'NONE', write: null } },
  'case 22 (5.00)': { t: { status: 'INCREASE', balanceAfter: -14, tolerance: 15 }, f: { decimals: 2, step: 100, percentWrite: 61200, takenOutAfter: 881280 } },
  // case 23 rewritten 2026-12-17 (Flat percent 8): the pay base replaces the retired FLAT_WITHHELD_MISSING
  'case 23': { t: { status: 'INCREASE', route: 'EXACT', reason: 'NONE', tax: 13569, projected: 12270, balance: 1299, balanceAfter: -201, tolerance: 1500, exactBlockedBy: null, simpleBlockedBy: null, flatBlockedBy: null, flatBlockedSpouse: null },
    f: { percentNow: 50000, decimals: 0, step: 10000, priorWithheld: null, priorBase: null, base: 15000000, baseGap: 0, nowKnown: true, takenOutNow: 750000, target: 879900, percentWrite: 60000, takenOutAfter: 900000 },
    p: { line: 'NY_FLAT_PERCENT', share: 1299 } },
  'case 23 (single)': { t: { status: 'INCREASE', route: 'FLAT', tax: 11136, projected: 11000, balance: 136, balanceAfter: -64, tolerance: 200, flatBlockedBy: null, flatBlockedSpouse: null },
    f: { priorWithheld: null, priorBase: null, base: 20000000, nowKnown: true, takenOutNow: 1100000, target: 1113600, percentWrite: 56000, takenOutAfter: 1120000 } },
  'case 24': { t: { status: 'DECREASE', route: 'FLAT', projected: 13860, balance: -2724, balanceAfter: -744, tolerance: 1980 },
    f: { base: 19800000, takenOutNow: 1386000, target: 1113600, percentWrite: 60000, takenOutAfter: 1188000 }, p: { line: 'NY_FLAT_PERCENT', share: -2724 } },
  // 22.11.1 (added 2026-12-17, Flat percent 8): every output key of the ny TaxNext and its people
  'case 25': { t: Object.assign({}, FP_T0, { status: 'INCREASE', route: 'FLAT', tax: 11136, projected: 10890, balance: 246, balanceAfter: -64, tolerance: 200 }),
    f: Object.assign({}, FP_BLANK, { priorWithheld: 1089000, base: 20000000, nowKnown: true, takenOutNow: 1089000, target: 1113600, percentWrite: 56000, takenOutAfter: 1120000 }),
    p: Object.assign({}, FP_P0, { line: 'NY_FLAT_PERCENT', share: 246, paychecks: 0 }) },
  'case 26': { t: Object.assign({}, FP_T0, { status: 'DECREASE', route: 'FLAT', tax: 11136, projected: 11773, balance: -637, balanceAfter: -64, tolerance: 200 }),
    f: Object.assign({}, FP_BLANK, { priorWithheld: 1089000, base: 20000000, nowKnown: true, takenOutNow: 1177297, target: 1113597, percentWrite: 56000, takenOutAfter: 1120000 }),
    p: Object.assign({}, FP_P0, { line: 'NY_FLAT_PERCENT', share: -637, paychecks: 0 }) },
  'case 27': { t: Object.assign({}, FP_T0, { status: 'INCREASE', route: 'FLAT', tax: 13569, projected: 0, balance: 13569, balanceAfter: -181, tolerance: 250 }),
    f: Object.assign({}, FP_BLANK, { priorWithheld: null, base: 15000000, nowKnown: false, takenOutNow: null, target: 814100, percentWrite: 55000, takenOutAfter: 825000 }),
    p: Object.assign({}, FP_P0, { line: 'NY_FLAT_PERCENT', share: 8141, paychecks: 26 }),
    f1: Object.assign({}, FP_BLANK, { priorWithheld: null, base: 10000000, nowKnown: false, takenOutNow: null, target: 542800, percentWrite: 55000, takenOutAfter: 550000 }),
    p1: Object.assign({}, FP_P0, { line: 'NY_FLAT_PERCENT', share: 5428, paychecks: 26 }) },
  'case 28': { t: Object.assign({}, FP_T0, { status: 'INCREASE', route: 'FLAT', tax: 13569, projected: 7200, balance: 6369, balanceAfter: -551, tolerance: 1540 }),
    f: { percentNow: 50000, decimals: 0, step: 10000, priorWithheld: 720000, priorBase: 14400000, base: 14400000, baseGap: 0, nowKnown: true, takenOutNow: 720000, target: 1102100, percentWrite: 80000, takenOutAfter: 1152000 },
    p: Object.assign({}, FP_P0, { line: 'NY_FLAT_PERCENT', share: 3821, paychecks: 26 }),
    f1: Object.assign({}, FP_BLANK, { priorWithheld: null, base: 10000000, nowKnown: false, takenOutNow: null, target: 254800, percentWrite: 26000, takenOutAfter: 260000 }),
    p1: Object.assign({}, FP_P0, { line: 'NY_FLAT_PERCENT', share: 2548, paychecks: 26 }) },
  'case 29': { t: Object.assign({}, FP_T0, { status: 'INCREASE', route: 'EXACT', tax: 13569, projected: 4770, balance: 8799, balanceAfter: -51, tolerance: 150 }),
    f: Object.assign({}, FP_BLANK, { priorWithheld: null, base: 15000000, nowKnown: false, takenOutNow: null, target: 879900, percentWrite: 59000, takenOutAfter: 885000 }),
    p: Object.assign({}, FP_P0, { line: 'NY_FLAT_PERCENT', share: 8799, paychecks: 0 }), p1: Object.assign({}, FP_P0, { line: 'NONE', share: 0, paychecks: 26 }) },
  'case 29 (a)': { t: Object.assign({}, FP_T0, { status: 'INCREASE', route: 'EXACT', tax: 13569, projected: 11970, balance: 1599, balanceAfter: -51, tolerance: 150 }),
    f: Object.assign({}, FP_BLANK, { priorWithheld: 720000, base: 15000000, nowKnown: true, takenOutNow: 720000, target: 879900, percentWrite: 59000, takenOutAfter: 885000 }),
    p: Object.assign({}, FP_P0, { line: 'NY_FLAT_PERCENT', share: 1599, paychecks: 0 }), p1: Object.assign({}, FP_P0, { line: 'NONE', share: 0, paychecks: 26 }) },
  'case 29 (b)': { t: Object.assign({}, FP_T0, { status: 'NO_PLAN', route: 'NONE', tax: 13569, projected: null, balance: null, balanceAfter: null, tolerance: 0, exactBlockedBy: 'FORMS_MISSING', exactBlockedSpouse: 1, flatBlockedBy: 'FLAT_WITHHELD_NEEDED', flatBlockedSpouse: 0 }),
    f: Object.assign({}, FP_BLANK, { priorWithheld: null, base: 15000000, nowKnown: false, takenOutNow: null, target: null, percentWrite: null, takenOutAfter: null }),
    p: Object.assign({}, FP_P0, { line: 'NONE', share: 0, paychecks: 0 }), p1: Object.assign({}, FP_P0, { line: 'NONE', share: 0, paychecks: 26 }) },
  'case 29 (b) with (a)': { t: Object.assign({}, FP_T0, { status: 'INCREASE', route: 'SIMPLE', tax: 13569, projected: 12000, balance: 1569, balanceAfter: -81, tolerance: 150, exactBlockedBy: 'FORMS_MISSING', exactBlockedSpouse: 1 }),
    f: Object.assign({}, FP_BLANK, { priorWithheld: 720000, base: 15000000, nowKnown: true, takenOutNow: 720000, target: 876900, percentWrite: 59000, takenOutAfter: 885000 }),
    p: Object.assign({}, FP_P0, { line: 'NY_FLAT_PERCENT', share: 1569, paychecks: 0 }), p1: Object.assign({}, FP_P0, { line: 'NONE', share: 0, paychecks: 26 }) },
  'case 30': { t: Object.assign({}, FP_T0, { status: 'OVER_WITHHELD', reason: 'UNDER_A_STEP', route: 'FLAT', tax: 11136, projected: 11169, balance: -33, balanceAfter: -64, tolerance: 200 }),
    f: Object.assign({}, FP_BLANK, { priorWithheld: 1089000, base: 20000000, nowKnown: true, takenOutNow: 1116923, target: 1113623, percentWrite: 56000, takenOutAfter: 1120000 }),
    p: Object.assign({}, FP_P0, { line: 'NY_FLAT_PERCENT', share: -33, paychecks: 0 }) },
  'case 30 (balance 0)': { t: Object.assign({}, FP_T0, { status: 'OVER_WITHHELD', reason: 'UNDER_A_STEP', route: 'FLAT', tax: 11136, projected: 11136, balance: 0, balanceAfter: -64, tolerance: 200 }),
    f: Object.assign({}, FP_BLANK, { priorWithheld: 1113600, base: 20000000, nowKnown: true, takenOutNow: 1113600, target: 1113600, percentWrite: 56000, takenOutAfter: 1120000 }),
    p: Object.assign({}, FP_P0, { line: 'NY_FLAT_PERCENT', share: 0, paychecks: 0 }) },
  'case 30 (typed 5.6%)': { t: Object.assign({}, FP_T0, { status: 'BALANCED', route: 'FLAT', tax: 11136, projected: 11136, balance: 0, balanceAfter: 0, tolerance: 199 }),
    f: { percentNow: 56000, decimals: 1, step: 1000, priorWithheld: 1113600, priorBase: 19885714, base: 19885714, baseGap: 0, nowKnown: true, takenOutNow: 1113600, target: null, percentWrite: null, takenOutAfter: 1113600 },
    p: Object.assign({}, FP_P0, { line: 'NONE', share: 0, paychecks: 0 }) }
};
function fpCaseCheck(want, x) {
  if (!x || x.error || !hasNp(x)) return ['no nextYearPlan'];
  const t = x[NP_KEY].returns[0].ny, bad = [];
  const cmp = (what, o, w) => Object.entries(w).forEach(([k, v]) => { if (!o || o[k] !== v) bad.push(`${what}.${k} ${o ? JSON.stringify(o[k]) : 'missing'} (spec ${JSON.stringify(v)})`); });
  const fld = i => (t.people || []).find(q => q.spouse === i);
  cmp('ny', t, want.t);
  if (want.f) cmp('flat', fld(0) && fld(0).flat, want.f);
  if (want.p) cmp('spouse 1', fld(0), want.p);
  if (want.f1) cmp('flat (spouse 2)', fld(1) && fld(1).flat, want.f1);
  if (want.p1) { cmp('spouse 2', fld(1), want.p1); if (!want.f1 && fld(1) && hasOwn(fld(1), 'flat')) bad.push('spouse 2 has a flat object'); }
  // 22.6: every key is present on every flat object, nowKnown included
  (t.people || []).filter(q => npObj(q.flat)).forEach(q => { if (JSON.stringify(Object.keys(q.flat).sort()) !== JSON.stringify(FP_FLAT_KEYS.slice().sort())) bad.push(`spouse ${q.spouse + 1} flat keys ${Object.keys(q.flat).join(',')}`); });
  if (want.h) cmp('headline', x[NP_KEY].headline, want.h);
  return bad;
}
function fpSection(scen, eng, ref, mism, FPI) {
  const L = ['## New York State tax as a fixed percent of pay (set plan-nyflat, docs/spec.md section 22)', ''];
  const mismById = {}; mism.forEach(m => { mismById[m.id] = m; });
  let n = 0, ag = 0, np = 0, eThrew = 0, rThrew = 0;
  const ST = {}, CODES = {}, rows = [];
  let caseFail = 0;
  scen.forEach((s, i) => {
    if (!isFpSet(s.set)) return;
    n++;
    if (eng[i].error) eThrew++;
    if (ref[i].error) rThrew++;
    if (eng[i].error || ref[i].error) return;
    if (!mismById[s.id]) ag++;
    if (!npDiffs(eng[i], ref[i]).length) np++;
    for (const [side, x] of [['engine', eng[i]], ['reference', ref[i]]]) {
      if (!hasNp(x)) continue;
      x[NP_KEY].returns.forEach(rt => {
        const t = rt.ny;
        if (!hasOwn(t, 'flatBlockedBy')) return;
        const k = `${side} ${t.status}/${t.reason}/${t.route}`; ST[k] = (ST[k] || 0) + 1;
        if (t.flatBlockedBy) { const c = `${side} ${t.flatBlockedBy}`; CODES[c] = (CODES[c] || 0) + 1; }
      });
    }
    const m = s.label.match(/^spec 22\.11 (.+)$/);
    if (m && FP_CASES[m[1]]) {
      const be = fpCaseCheck(FP_CASES[m[1]], eng[i]), br = fpCaseCheck(FP_CASES[m[1]], ref[i]);
      if (be.length || br.length) caseFail++;
      rows.push(`| ${m[1]} | ${be.length ? be.join('; ') : 'as spec'} | ${br.length ? br.join('; ') : 'as spec'} |`);
    }
  });
  gateNote('flat percent worked cases 22.11', caseFail, 0);
  L.push(`Seed 20421217 (households 0 to 8807 of the set, unchanged since 2026-12-17), appended after every earlier set: next-year inputs X' as 20.3 builds them (plan year 2027, some 2026), every status and home, one or two New York jobs (some at a Yonkers job), per New York worker the option on or off (missing, on false, "yes", 1, nyFlat not an object); percent blank, 0, whole, 1 to 4 decimals, 100 and invalid (101, -1, 5 decimals, a string); percentDecimals blank, matching, larger and smaller than typed; the person's own tax blank, 0, small, near the percent of pay and odd entries; the household New York amount blank, below and above the flat people's own amounts, or near the tax; pay unchanged, raised and cut; amounts before tax unchanged and changed; table people with complete forms, without forms, pay unchanged and changed; married filing separately. Then seed 20431217 (added 2026-12-17, Flat percent 8; appended after those so they stay byte-identical): the worked cases of 22.11.1 (fixed), then a blank percent (missing, null or empty; percentDecimals blank, 0 to 4, or invalid 5, 1.5, "2", -1) with this year's tax known (the own box, or the household total through 22.4.1 rule 2) and unknown (two New York jobs on a joint return, a New York home with a spouse working in New Jersey), one typed and one blank percent on one joint return, a flat person next to a table person whose part is on the exact route, the simple route (checks 5a and 5) or no route, priorSalary blank and 0, next year's pay 0, amounts before tax raised, cut and taking all pay, and fuzz with each flat person blank half the time. The 22.11 cases are fixed. Scenarios: ${n}; full agreement on every key: ${ag}; nextYearPlan agrees: ${np}; engine threw ${eThrew}, reference threw ${rThrew}.`, '');
  L.push(`New York State on returns with a flat person, statuses / reasons / routes reached: ${Object.entries(ST).sort().map(([k, v]) => `${k} ${v}`).join(', ')}.`, '');
  L.push(`flatBlockedBy codes reached: ${Object.entries(CODES).sort().map(([k, v]) => `${k} ${v}`).join(', ')}.`, '');
  L.push('### Worked cases of 22.11 (expected values from the spec text)', '');
  L.push('| Case | Engine | Reference |', '|---|---|---|', ...rows, '');
  L.push('### Invariants NF1 to NF8 (22.7; engine and reference)', '');
  L.push('NY1 to NY9 also run on plan-nyflat (listed with the next-year plan invariants). Reruns: every household with every nyFlat removed (NF1, NF7) and with every nyFlat.on false (NF1); even ids with more mortgage interest, odd ids with one flat person\'s percent raised by whole steps (NF4); every household with a planned all-blank return with each percentWrite typed back (NF8).', '');
  L.push(...FPI.md, '');
  console.log(`flat percent set agrees ${ag}/${n}; worked cases ${caseFail ? 'FAILED ' + caseFail : 'as spec'}`);
  return { md: L, line: `New York State tax as a fixed percent of pay (set plan-nyflat, docs/spec.md section 22): ${ag} of ${n} agree on every key; worked cases 19 to 30 ${caseFail ? `${caseFail} differ from the spec` : 'as the spec on both builds'}.` };
}

// ---------------------------------------------------------------- new forms worked out by the page (docs/spec.md section 21)
// Sets nynew-*: each scenario is call 1 of NY10 (21.10), every working person's forms at the plain entries of 21.3 (built
// in gen.js). Call 2: call 1's input with every non-null FieldNext write of the engine's call 1 put on the box its line
// names (21.4 table) for person `spouse`, in dollars with two decimals; nothing else changed. Both builds run call 2 and
// every output key is compared (as call 1 is, above). NY10 is checked on each build against its own call 1; on the
// reference only when its call 1 writes equal the engine's (otherwise call 1 already mismatches and fails the run).
const NF_LINE = { W4_STEP4C: ['w4', 'step4c'], IT2104_LINE3: ['it2104', 'line3'], IT2104_LINE4: ['it2104', 'line4'], IT2104_LINE5: ['it2104', 'line5'], NJW4_LINE5: ['njw4', 'line5'] };
function nfWrites(b) {
  const out = [];
  if (!hasNp(b) || !Array.isArray(b[NP_KEY].returns)) return out;
  b[NP_KEY].returns.forEach((rt, r) => NP_TAXES.forEach(j => {
    const t = rt && rt[j];
    (t && Array.isArray(t.people) ? t.people : []).forEach(q => { if (q.write !== null && q.write !== undefined) out.push({ r, j, spouse: q.spouse, line: q.line, write: q.write }); });
  }));
  return out;
}
// 21.4 B2: each write onto its box. A write whose line is not the line of its tax (20.5.1) or names a box the person
// does not have counts against NY10 ("box").
function nfCall2Input(inp, writes) {
  const x = clone(inp), bad = [];
  writes.forEach(w => {
    const fl = NF_LINE[w.line], sp = spousesOf(x)[w.spouse], ny = sp && sp.nextYear;
    if (!fl || fl.join('.') !== NP_LINE_KEY[w.j].join('.')) { bad.push(`${w.j} write on line ${w.line}`); return; }
    if (!npObj(ny) || !npObj(ny[fl[0]])) { bad.push(`${w.j} write for Spouse ${w.spouse + 1}, who has no ${fl[0]} box`); return; }
    ny[fl[0]][fl[1]] = w.write / 100;
  });
  return { x, bad };
}
function nfCall2Cases(scen, engAt) {
  const V = [];
  scen.forEach((s, i) => {
    if (!isNyNewSet(s.set)) return;
    const b = engAt(i);
    if (!b || b.error || !hasNp(b)) return;
    const { x, bad } = nfCall2Input(s.input, nfWrites(b));
    V.push({ i, input: x, bad });
  });
  return V;
}
// Form W-4 Step 3 of the plain form (21.3.1, New forms 16). gen.js fills each nynew-* scenario's Step 3 from the engine's
// call 0 and PARAMS; here each build works out its own call 1 from its own call 0 (the scenario with every Step 3 at 0;
// only households with a dependent on a carried return need it) and its own PARAMS[year].paycheck.fed.w4Step3, and that
// call 1 must be the scenario's input. A build whose call 1 differs is not checked against NY10 on that household.
function nfCall0Cases(scen) {
  const V = [];
  scen.forEach((s, i) => { if (isNyNewSet(s.set) && nnStep3NeedsCall0(s.input)) V.push({ i, input: nnCall0(s.input) }); });
  return V;
}
// Steps 1 to 11 for one build (Near zero 1): its own call 0 results (c0res, in C0's order), its own w4Step3 (Gof(year))
// and its own probe calls (runBatch: inputs -> results, one call per round of the search, every household together).
// Returns a Map from scenario index to the search state (gen.js nnSearchInit); a call 0 that threw gives { c0Threw }.
function nfStep3Side(scen, C0, c0res, Gof, runBatch) {
  const at = new Map(C0.map((v, k) => [v.i, k])), states = new Map();
  scen.forEach((s, i) => {
    if (!isNyNewSet(s.set)) return;
    const k = at.get(i), c0 = k === undefined ? null : c0res[k];
    if (c0 && c0.error) { states.set(i, { c0Threw: true }); return; }
    try { states.set(i, nnSearchInit(nnCall0(s.input), Gof(s.input.year), c0)); } catch (e) { states.set(i, { error: String(e.message || e) }); }
  });
  nnSearchRun([...states.values()].filter(st => st.jobs), runBatch);
  return states;
}
// 21.3.2 and 18.10.10: the data both builds gain (New forms 16), compared value for value: the engine's from E.PARAMS,
// the reference's through ref_runner.py ({"__params__": path}); a key a build does not have reads { missing: true }.
const NF_PARAMS = [2025, 2026, 2027].flatMap(y => [[y, 'paycheck', 'fed', 'w4Step3'], [y, 'provisionalItems'],
  [y, 'paycheck', 'ny', 'it2104Worksheet'], [y, 'paycheck', 'nj', 'wageChart'], [y, 'paycheck', 'nys', 'tableC'], [y, 'paycheck', 'nyc', 'tableC']])
  .map(p => ({ path: p, ref: { __params__: p } }));
// The reference's data by year from its NF_PARAMS results (in NF_PARAMS order): w4Step3 (21.3.2) and the state search's
// worksheet, wage chart and table C values (21.3.5, 19.11.2), shaped as gen.js nnSP shapes the engine's.
function nfRefData(rows) {
  const refW4 = {}, raw = {}, refSP = {};
  rows.forEach((x, k) => {
    const pth = NF_PARAMS[k].path, v = x && !x.missing ? x.value : undefined;
    if (pth[1] !== 'paycheck') return;
    if (pth[2] === 'fed') refW4[pth[0]] = v;
    else (raw[pth[0]] = raw[pth[0]] || {})[pth[2]] = v;
  });
  Object.entries(raw).forEach(([y, o]) => {
    if (o.ny && o.nj && o.nys && o.nyc) refSP[y] = { W: o.ny, H: o.nj, C1: o.nys, C2: o.nyc };
  });
  return { refW4, refSP };
}
// 21.3.3 and 21.3.4 for one build (State allowances 1 to 6): its own data (Sof(year)) and its own calls on X'_0 (every
// allowance 0, no letter; runBatch: inputs -> results, one call per round, every household together). Returns a Map from
// scenario index to the machine of gen.js nnStateInit, run with the checks' extra probes at Z + 1.
function nfStateSide(scen, Sof, runBatch) {
  const states = new Map();
  scen.forEach((s, i) => {
    if (!isNyNewSet(s.set)) return;
    try { states.set(i, nnStateInit(nnStateReset(s.input), Sof(s.input.year), true)); } catch (e) { states.set(i, { error: String(e.message || e), done: false }); }
  });
  nnStateRun([...states.values()].filter(st => st.phase), runBatch);
  return states;
}
const nfSelected = () => !SET_FILTER || SET_FILTER.some(p => 'nynew-'.startsWith(p) || p.startsWith('nynew'));
function nfEngineParam(p) {
  let x = E.PARAMS;
  for (const k of p) { if (!x || typeof x !== 'object' || !hasOwn(x, k)) return { missing: true }; x = x[k]; }
  return { value: JSON.parse(JSON.stringify(x)) };
}
function nfParamRows() {
  const refR = referenceResults(NF_PARAMS.map(x => x.ref), 'reference parameters');
  return NF_PARAMS.map((x, k) => { const e = nfEngineParam(x.path), r = refR[k]; return { path: x.path, e, r, ok: util.isDeepStrictEqual(e, r) }; });
}

// ---------------------------------------------------------------- payroll contributions (spec section 13 PC3, PC4)
// Each build's own stored figures: the engine's PARAMS[year].payroll, the reference's PARAMS[year] or COMMON (read
// live through ref_runner.py, also when assembling: they are data, not results). [engine name, reference name, common].
const PC_FIGURES = [['nyPflRate', 'ny_pfl_rate'], ['nyPflMax', 'ny_pfl_max'], ['nyDblRate', 'ny_dbl_rate', true],
  ['nyDblAnnualMax', 'ny_dbl_max', true], ['njUiRate', 'nj_ui_rate', true], ['njWfRate', 'nj_wf_rate', true],
  ['njUiBase', 'nj_ui_base'], ['njTdiRate', 'nj_tdi_rate'], ['njFliRate', 'nj_fli_rate'], ['njTdiFliBase', 'nj_tdi_fli_base']];
const PC_PAY = ['ss', 'medicare', 'ny_sdi', 'ny_pfl', 'nj_ui', 'nj_tdi', 'nj_fli'];
// An exact decimal (number or string) times 10^d as a BigInt; null when it is not one or has more than d decimals.
function pcScaled(x, d) {
  const s = typeof x === 'number' && Number.isFinite(x) ? String(x) : typeof x === 'string' ? x : null;
  const m = s && s.match(/^(\d+)(?:\.(\d+))?$/);
  if (!m) return null;
  const f = (m[2] || '').replace(/0+$/, '');
  return f.length > d ? null : BigInt(m[1] + f.padEnd(d, '0'));
}
// One build's caps for a year: whole dollars by PC3, and the exact thresholds at which each equals its cap.
function pcCaps(get) {
  const ppm = k => pcScaled(get(k), 6), c = k => pcScaled(get(k), 2), bad = [];
  const F = {};
  for (const [k] of PC_FIGURES) { F[k] = /Rate$/.test(k) ? ppm(k) : c(k); if (F[k] === null) bad.push(`${k} = ${JSON.stringify(get(k))}`); }
  if (bad.length) return { bad };
  const cents = (rate, amt) => (rate * amt + 500000n) / 1000000n, dollars = x => Number((x + 50n) / 100n);
  return {
    cap: { ny_sdi: dollars(F.nyDblAnnualMax), ny_pfl: dollars(F.nyPflMax),
      nj_ui: dollars(cents(F.njUiRate, F.njUiBase) + cents(F.njWfRate, F.njUiBase)),
      nj_tdi: dollars(cents(F.njTdiRate, F.njTdiFliBase)), nj_fli: dollars(cents(F.njFliRate, F.njTdiFliBase)) },
    // salary in cents S at or above the base: S x rate >= max (New York), S >= base (New Jersey)
    full: { ny_sdi: S => S * F.nyDblRate >= F.nyDblAnnualMax * 1000000n, ny_pfl: S => S * F.nyPflRate >= F.nyPflMax * 1000000n,
      nj_ui: S => S >= F.njUiBase, nj_tdi: S => S >= F.njTdiFliBase, nj_fli: S => S >= F.njTdiFliBase }
  };
}
function pcInvariants(scen, eng, ref) {
  const years = [...new Set(scen.map(s => s.input.year))].filter(y => Number.isInteger(y) && E.PARAMS[y]).sort();
  const refIn = years.flatMap(y => PC_FIGURES.map(([, rk, common]) => (common ? { __common__: rk } : { __params__: [y, rk] })));
  const refOut = refIn.length ? runReference(refIn, 'payroll figures') : [];
  const caps = { engine: {}, reference: {} };
  years.forEach((y, j) => {
    caps.engine[y] = pcCaps(k => { const p = E.PARAMS[y].payroll; return p && hasOwn(p, k) ? p[k] : undefined; });
    caps.reference[y] = pcCaps(k => { const x = refOut[j * PC_FIGURES.length + PC_FIGURES.findIndex(f => f[0] === k)]; return x && !x.missing ? x.value : undefined; });
  });
  const C = {};      // kind -> { n, engine: [ids], reference: [ids] }
  const count = (kind, id, side, ok) => {
    const o = C[kind] = C[kind] || { n: new Set(), engine: [], reference: [] };
    o.n.add(id);
    if (!ok && o[side][o[side].length - 1] !== id) o[side].push(id);
  };
  scen.forEach((s, i) => {
    const st = statusOf(s.input), sp = spousesOf(s.input);
    for (const [x, side] of [[eng[i], 'engine'], [ref[i], 'reference']]) {
      if (!x || x.error || !x.values) continue;
      const cp = caps[side][s.input.year];
      if (!cp || cp.bad) continue;
      const views = [{ v: x.values, people: st === 'single' || st === 'hoh' ? [0] : [0, 1] }];
      if (st === 'separate' && Array.isArray(x.returns)) x.returns.forEach((r, k) => views.push({ v: (r && r.values) || {}, people: [k] }));
      for (const { v, people } of views) {
        for (const suf of ['a', 'b']) for (const k of Object.keys(cp.cap)) count('PC3 cap', s.id, side, typeof v[`${k}_${suf}`] === 'number' && v[`${k}_${suf}`] <= cp.cap[k]);
        for (const j of people) {
          const p = sp[j], suf = 'ab'[j];
          if (!p || typeof p !== 'object') continue;
          const S = typeof p.salary === 'number' && p.salary >= 0 ? pcScaled(p.salary, 2) : null;
          if (S !== null) {
            for (const k of Object.keys(cp.cap)) {
              if (p.workState !== (k.startsWith('ny_') ? 'NY' : 'NJ') || !cp.full[k](S)) continue;
              count(`PC3 at the cap ${k}`, s.id, side, v[`${k}_${suf}`] === cp.cap[k]);
            }
          }
          const zero = p.workState === 'NJ' ? ['ny_sdi', 'ny_pfl'] : p.workState === 'NY' ? ['nj_ui', 'nj_tdi', 'nj_fli'] : p.workState === 'none' ? PC_PAY : null;
          if (zero) count(`PC4 ${p.workState}`, s.id, side, zero.every(k => v[`${k}_${suf}`] === 0));
        }
      }
    }
  });
  const md = [], json = { figures: {}, kinds: {} };
  const figBad = [];
  years.forEach(y => ['engine', 'reference'].forEach(side => {
    const cp = caps[side][y];
    json.figures[`${side} ${y}`] = cp.bad ? { bad: cp.bad } : cp.cap;
    if (cp.bad) figBad.push(`${side} ${y}: ${cp.bad.join(', ')}`);
  }));
  gateNote('payroll contribution figures (PC3)', figBad.filter(b => b.startsWith('engine')).length, figBad.filter(b => b.startsWith('reference')).length);
  md.push('## Payroll contribution invariants (docs/spec.md section 13 PC3 and PC4; engine and reference)', '');
  md.push('Every household of the run, every return (household values, and each separate return), each build with its own stored figures in exact integer cents. PC3 cap: every `ny_sdi`, `ny_pfl`, `nj_ui`, `nj_tdi`, `nj_fli` key (`_a` and `_b`) at most its cap. PC3 at the cap: a person on the return working in that state with gross salary (a number with at most two decimals) at or above the base has exactly the cap. PC4: work state "NJ" has no New York key, "NY" no New Jersey key, "none" every payroll key 0.', '');
  md.push('| Year | Build | `ny_sdi` | `ny_pfl` | `nj_ui` | `nj_tdi` | `nj_fli` |', '|---|---|---|---|---|---|---|');
  years.forEach(y => ['engine', 'reference'].forEach(side => {
    const cp = caps[side][y];
    md.push(cp.bad ? `| ${y} | ${side} | missing or not exact: ${cp.bad.join(', ')} | | | | |` : `| ${y} | ${side} | ${Object.values(cp.cap).join(' | ')} |`);
  }));
  md.push('', '| Invariant | Households | Engine fails | Reference fails |', '|---|---|---|---|');
  const kinds = Object.keys(C).sort();
  kinds.forEach(k => {
    const o = C[k], f = l => (l.length ? `${l.length} (first #${l.slice(0, 5).join(', #')})` : '0');
    md.push(`| ${k} | ${o.n.size} | ${f(o.engine)} | ${f(o.reference)} |`);
    json.kinds[k] = { households: o.n.size, engine: o.engine.slice(0, 50), reference: o.reference.slice(0, 50) };
    gateNote(`payroll contribution invariant ${k}`, o.engine.length, o.reference.length);
  });
  if (!kinds.length) md.push('| (no household reached) | 0 | 0 | 0 |');
  md.push('');
  console.log(`payroll invariants: ${kinds.map(k => `${k} ${C[k].n.size} (fails engine ${C[k].engine.length}, reference ${C[k].reference.length})`).join('; ')}`);
  return { md, json };
}
const npWorkingIn = (inp, j) => { const sp = spousesOf(inp)[j]; return !!sp && (sp.workState === 'NY' || sp.workState === 'NJ'); };
const nnW4Step3Of = inp => spousesOf(inp).map(sp => (sp && sp.nextYear && sp.nextYear.w4 ? sp.nextYear.w4.step3 : null));
const nfMix = (nc, no) => (nc && no ? 'children and others' : nc ? 'children only' : no ? 'others only' : 'no dependents');
function nfIncomeAt(I, L) {
  const d = Math.round(I * 100) - L;
  return d === 0 ? 'at the limit' : d === -100 ? 'limit - $1' : d === 100 ? 'limit + $1' : d < 0 ? 'below the limit' : 'above the limit';
}
// Worked cases of 21.11 (paths under nextYearPlan; input boxes of call 2 as [spouse, form, line, dollars]; v1: values of
// call 1, which by NY2 are call 0's).
const NF_CASES = {
  'spec 21.11 case N1': {
    input: [[0, 'w4', 'step3', 0], [0, 'w4', 'step4c', 41], [0, 'it2104', 'line3', 2]],
    c1: { 'returns[0].fed.status': 'INCREASE', 'returns[0].fed.balance': 483, 'returns[0].fed.people[0].write': 4100, 'returns[0].fed.balanceAfter': -9,
      'returns[0].ny.status': 'INCREASE', 'returns[0].ny.balance': 15, 'returns[0].ny.people[0].write': 200, 'returns[0].ny.balanceAfter': -9,
      'returns[0].nj.status': 'PAY_DIRECTLY', 'returns[0].nj.directPayment': 102 },
    c2: { 'returns[0].fed.route': 'EXACT', 'returns[0].fed.projected': 4004, 'returns[0].fed.balance': -9, 'returns[0].fed.status': 'OVER_WITHHELD', 'returns[0].fed.reason': 'UNDER_A_DOLLAR', 'returns[0].fed.balanceAfter': -9,
      'returns[0].ny.route': 'EXACT', 'returns[0].ny.projected': 2011, 'returns[0].ny.balance': -9, 'returns[0].ny.status': 'OVER_WITHHELD', 'returns[0].ny.reason': 'UNDER_A_DOLLAR', 'returns[0].ny.balanceAfter': -9,
      'returns[0].nj.status': 'PAY_DIRECTLY', 'returns[0].nj.directPayment': 102,
      'headline.owe': 102, 'headline.back': 18, 'headline.kind': 'OWE', 'headline.after': 'EVEN' }
  },
  'spec 21.11 case N2': {
    input: [[0, 'w4', 'step3', 0], [0, 'w4', 'step4c', 1]],
    c1: { 'returns[0].fed.status': 'INCREASE', 'returns[0].fed.balance': 5, 'returns[0].fed.people[0].write': 100, 'returns[0].fed.balanceAfter': -21,
      'returns[0].nj.status': 'OVER_WITHHELD', 'returns[0].nj.reason': 'NO_EXTRA_ON_FORM', 'returns[0].nj.balance': -449 },
    c2: { 'returns[0].fed.projected': 10936, 'returns[0].fed.balance': -21, 'returns[0].fed.status': 'OVER_WITHHELD', 'returns[0].fed.reason': 'UNDER_A_DOLLAR', 'returns[0].fed.balanceAfter': -21,
      'returns[0].nj.status': 'OVER_WITHHELD', 'returns[0].nj.reason': 'NO_EXTRA_ON_FORM', 'returns[0].nj.balance': -449,
      'headline.owe': 0, 'headline.back': 470, 'headline.kind': 'REFUND', 'headline.after': 'REFUND', 'headline.afterBack': 449 }
  },
  // New forms 16: Step 3 4,600 on Spouse 1 (the higher pay), 0 on Spouse 2. readingGap = ceil((15 x 26 + 33 x 24) / 100) = 12
  // from 21.11's readings (Spouse 1 a 130.15, b 130.00; Spouse 2 a 172.67, b 173.00) and 20.6.
  'spec 21.11 case N3': {
    input: [[0, 'w4', 'step3', 4600], [1, 'w4', 'step3', 0], [0, 'w4', 'step4c', 191], [1, 'w4', 'step4c', 143]],
    v1: { fed_agi: 176000 },
    c1: { 'returns[0].fed.tax': 15899, 'returns[0].fed.projected': 7524, 'returns[0].fed.balance': 8375, 'returns[0].fed.status': 'INCREASE',
      'returns[0].fed.people[0].share': 4949, 'returns[0].fed.people[1].share': 3426, 'returns[0].fed.people[0].write': 19100, 'returns[0].fed.people[1].write': 14300,
      'returns[0].fed.balanceAfter': -23, 'returns[0].fed.tolerance': 48, 'returns[0].fed.readingGap': 12 },
    c2: { 'returns[0].fed.projected': 15922, 'returns[0].fed.balance': -23, 'returns[0].fed.status': 'OVER_WITHHELD', 'returns[0].fed.reason': 'UNDER_A_DOLLAR', 'returns[0].fed.balanceAfter': -23,
      'returns[0].fed.people[0].share': 14, 'returns[0].fed.people[1].share': 9, 'returns[0].fed.people[0].write': null, 'returns[0].fed.people[1].write': null }
  },
  // Step 3 entry only: one child, income 600,000 above the joint limit, so both forms carry 0
  'spec 21.11 case N4': {
    input: [[0, 'w4', 'step3', 0], [1, 'w4', 'step3', 0]],
    v1: { fed_agi: 600000 },
    c1: {},
    c2: {}
  },
  // Near zero 1 (21.3.1 steps 8 to 11): Step 3 S_r from the search, the next-year values and the federal tax at S_r
  'spec 21.11 case N5': {
    input: [[0, 'w4', 'step3', 14900]],
    v1: { fed_agi: 424000, fed_regular_tax: 78510, fed_ctc_nonrefundable: 14900, fed_actc: 0, fed_addl_medicare: 1566, fed_addl_medicare_withheld: 2016, fed_total_tax: 65176 },
    c1: { 'returns[0].fed.tax': 63160, 'returns[0].fed.projected': 63610, 'returns[0].fed.balance': -450, 'returns[0].fed.status': 'OVER_WITHHELD', 'returns[0].fed.reason': 'NO_EXTRA_ON_FORM', 'returns[0].fed.tolerance': 25,
      'returns[0].nj.status': 'OVER_WITHHELD', 'returns[0].nj.reason': 'NO_EXTRA_ON_FORM', 'returns[0].nj.balance': -3120 },
    c2: {}
  },
  'spec 21.11 case N6': {
    input: [[0, 'w4', 'step3', 16100]],
    v1: { fed_agi: 399000, fed_ctc_nonrefundable: 16100, fed_actc: 0, fed_addl_medicare: 1341, fed_addl_medicare_withheld: 1791, fed_total_tax: 57751 },
    c1: { 'returns[0].fed.tax': 55960, 'returns[0].fed.projected': 56410, 'returns[0].fed.balance': -450, 'returns[0].fed.status': 'OVER_WITHHELD', 'returns[0].fed.reason': 'NO_EXTRA_ON_FORM' },
    c2: {}
  },
  'spec 21.11 case N7': {
    input: [[0, 'w4', 'step3', 16050]],
    v1: { fed_agi: 401000, fed_ctc_nonrefundable: 16050, fed_actc: 0, fed_addl_medicare: 1359, fed_addl_medicare_withheld: 1809, fed_total_tax: 58299 },
    c1: { 'returns[0].fed.tax': 56490, 'returns[0].fed.projected': 56940, 'returns[0].fed.balance': -450, 'returns[0].fed.status': 'OVER_WITHHELD', 'returns[0].fed.reason': 'NO_EXTRA_ON_FORM' },
    c2: {}
  },
  'spec 21.11 case N8': {
    input: [[0, 'w4', 'step3', 4545]],
    v1: { fed_ctc_nonrefundable: 4550, fed_actc: 0, fed_addl_medicare: 1359, fed_addl_medicare_withheld: 1809, fed_total_tax: 69799 },
    c1: { 'returns[0].fed.tax': 67990, 'returns[0].fed.projected': 68445, 'returns[0].fed.balance': -455, 'returns[0].fed.status': 'OVER_WITHHELD', 'returns[0].fed.reason': 'NO_EXTRA_ON_FORM' },
    c2: {}
  },
  // S = A = 0 (b(0) = 632 > -M): B2 writes 23 and 2 dollars (16.7.4 split 586 and 46)
  'spec 21.11 case N9': {
    input: [[0, 'w4', 'step3', 0], [1, 'w4', 'step3', 0], [0, 'w4', 'step4c', 23], [1, 'w4', 'step4c', 2]],
    v1: { fed_agi: 410000, fed_ctc_nonrefundable: 6400, fed_actc: 0, fed_addl_medicare: 1440, fed_addl_medicare_withheld: 1620, fed_total_tax: 70190 },
    c1: { 'returns[0].fed.tax': 68570, 'returns[0].fed.projected': 67938, 'returns[0].fed.balance': 632, 'returns[0].fed.status': 'INCREASE', 'returns[0].fed.tolerance': 50,
      'returns[0].fed.people[0].share': 586, 'returns[0].fed.people[1].share': 46, 'returns[0].fed.people[0].write': 2300, 'returns[0].fed.people[1].write': 200, 'returns[0].fed.balanceAfter': -18 },
    c2: { 'returns[0].fed.balance': -18 }
  },
  // married filing separately: each return searched on its own; return B keeps A = K = 2,300 and B2 writes $1
  'spec 21.11 case N10': {
    input: [[0, 'w4', 'step3', 2419], [1, 'w4', 'step3', 2300], [1, 'w4', 'step4c', 1]],
    c1: { 'returns[0].fed.tax': 41556, 'returns[0].fed.projected': 41562, 'returns[0].fed.balance': -6, 'returns[0].fed.status': 'OVER_WITHHELD', 'returns[0].fed.reason': 'NO_EXTRA_ON_FORM', 'returns[0].fed.tolerance': 25,
      'returns[1].fed.tax': 2655, 'returns[1].fed.projected': 2652, 'returns[1].fed.balance': 3, 'returns[1].fed.status': 'INCREASE', 'returns[1].fed.balanceAfter': -23 },
    c2: { 'returns[0].fed.balance': -6, 'returns[1].fed.balance': -23 }
  },
  // credit partly refundable: the printed 9,200 kept above K = 7,133; line 3c is 0, nothing taken out
  'spec 21.11 case N11': {
    input: [[0, 'w4', 'step3', 9200]],
    v1: { fed_agi: 40000, fed_regular_tax: 1508, fed_ctc_nonrefundable: 1508, fed_actc: 5625, fed_eitc: 5260, fed_total_tax: -10885 },
    c1: { 'returns[0].fed.tax': -10885, 'returns[0].fed.projected': 0, 'returns[0].fed.balance': -10885, 'returns[0].fed.status': 'OVER_WITHHELD', 'returns[0].fed.reason': 'NO_EXTRA_ON_FORM' },
    c2: {}
  }
};
const nnBriefTxt = t => (t ? `${t.status}/${t.reason} ${t.balance}` : 'missing');
// Worked cases N12 to N19 of 21.11 (State allowances 1 to 6): the written boxes per person, per return the worksheet
// lines 6 to 18, q, W1, W2, carrier and Z1, Z2, call 1 amounts (paths under nextYearPlan), the call on X'_0 ("base") and
// the probes the case prints ([line, count, tax, balance] on return 0).
const NS_CASES = {
  'spec 21.11 case N12': { boxes: [{ line1: 0 }, undefined],
    ws: { 0: { L: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], q: 0, W1: 0, W2: null, carrier: 0, Z1: 120 } },
    c1: { 'returns[0].ny.balance': -99, 'returns[0].ny.status': 'OVER_WITHHELD', 'returns[0].ny.reason': 'NO_EXTRA_ON_FORM' } },
  'spec 21.11 case N13': { boxes: [{ line1: 15 }, { rate: null }],
    ws: { 0: { L: [2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 21], q: 0, W1: 23, W2: null, carrier: 0, Z1: 150 } },
    c1: { 'returns[0].ny.balance': -36, 'returns[0].ny.status': 'OVER_WITHHELD', 'returns[0].ny.reason': 'NO_EXTRA_ON_FORM', 'returns[0].nj.balance': 1141 },
    base: { 'returns[0].nj.balance': 1141 }, probes: [['line1', 23, 'ny', 522], ['line1', 16, 'ny', 34], ['line1', 15, 'ny', -36]] },
  'spec 21.11 case N14': { boxes: [{ rate: 'C' }, { rate: null }],
    ws: { 0: { L: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], q: 0, W1: 1, W2: null, carrier: null } },
    c1: { 'returns[0].nj.balance': -755, 'returns[0].nj.status': 'OVER_WITHHELD', 'returns[0].nj.reason': 'NO_EXTRA_ON_FORM' },
    base: { 'returns[0].nj.balance': -1035 }, letters: [[{ 0: 'C' }, -755], [{ 1: 'C' }, -1035], [{ 0: 'C', 1: 'C' }, -755]] },
  'spec 21.11 case N15': { boxes: [{ line1: 7, line2: 2 }, undefined],
    ws: { 0: { L: [2, 0, 0, 0, 0, 0, 3, 2, 0, 0, 0, 0, 0], q: 0, W1: 7, W2: 2, carrier: 0, Z1: 95, Z2: 95 } },
    c1: { 'returns[0].ny.balance': -1831, 'returns[0].nyc.balance': -927 },
    base: { 'returns[0].ny.balance': -2234, 'returns[0].nyc.balance': -1012 } },
  'spec 21.11 case N16': { boxes: [{ line1: 9 }, undefined],
    ws: { 0: { L: [1, 0, 0, 0, 3, 0, 3, 0, 0, 2, 0, 0, 0], q: 0, W1: 9, W2: null, carrier: 0, Z1: 60 } },
    c1: { 'returns[0].ny.balance': -1672, 'returns[0].yonkers.balance': -280 },
    base: { 'returns[0].ny.balance': -2150, 'returns[0].yonkers.balance': -360 } },
  'spec 21.11 case N17': { boxes: [{ line1: 1 }, { line1: 0 }],
    ws: { 0: { L: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], q: 0, W1: 1, W2: null, carrier: 0, Z1: 100 },
      1: { L: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], q: 0, W1: 0, W2: null, carrier: 1 } },
    c1: { 'returns[0].ny.balance': -2, 'returns[1].ny.balance': 0, 'returns[1].ny.status': 'BALANCED' },
    base: { 'returns[0].ny.balance': -60 } },
  'spec 21.11 case N18': { boxes: [{ line1: 0 }, { rate: null }],
    ws: { 0: { L: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], q: 350000, W1: 0, W2: null, carrier: 0 } },
    c1: { 'returns[0].ny.balance': 458, 'returns[0].ny.status': 'INCREASE', 'returns[0].nj.balance': 1139 } },
  'spec 21.11 case N19': { boxes: [{ line1: 13 }, { line1: 0 }],
    ws: { 0: { L: [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 18], q: 0, W1: 21, W2: null, carrier: 0, Z1: 180 } },
    c1: { 'returns[0].ny.balance': -47, 'returns[0].ny.status': 'OVER_WITHHELD', 'returns[0].ny.reason': 'NO_EXTRA_ON_FORM' },
    probes: [['line1', 21, 'ny', 523], ['line1', 14, 'ny', 32], ['line1', 13, 'ny', -47]] }
};
function nsCaseCheck(want, st, b1) {
  const bad = [];
  let n = 0;
  const eq = (what, got, w) => { n++; if (!util.isDeepStrictEqual(got, w)) bad.push(`${what} ${JSON.stringify(got)} (want ${JSON.stringify(w)})`); };
  if (!st || !st.done) return { n: 1, bad: [`search ${st && st.error ? st.error : 'not done'}`] };
  eq('boxes', st.boxes, want.boxes);
  Object.entries(want.ws).forEach(([r, w]) => {
    const o = st.info[+r];
    eq(`return ${r} lines 6 to 18`, o && o.L ? [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map(k => o.L[k]) : null, w.L);
    eq(`return ${r} q, W1, W2, carrier`, o ? [o.q, o.W1, o.W2, o.carrier] : null, [w.q, w.W1, w.W2, w.carrier]);
    if (w.Z1 !== undefined) eq(`return ${r} Z1`, o && o.Z ? o.Z.Z1 : null, w.Z1);
    if (w.Z2 !== undefined) eq(`return ${r} Z2`, o && o.Z ? o.Z.Z2 : null, w.Z2);
  });
  Object.entries(want.c1 || {}).forEach(([p, w]) => eq(`call 1 ${p}`, npGet(b1, `${NP_KEY}.${p}`), w));
  Object.entries(want.base || {}).forEach(([p, w]) => eq(`X'_0 ${p}`, npGet(st.base, `${NP_KEY}.${p}`), w));
  (want.probes || []).forEach(([line, a, j, w]) => {
    const sc = st.scans.find(q => q.r === 0 && q.line === line), pr = sc && sc.probes[a];
    eq(`probe ${line} ${a} ${j}`, pr && pr[j] ? pr[j].balance : null, w);
  });
  (want.letters || []).forEach(([c, w]) => {
    const o = st.info[0], cb = o && o.nj && o.nj.combos.find(q => [0, 1].every(p => (q.letters[p] || null) === (c[p] || null)));
    eq(`letters ${JSON.stringify(c)}`, cb ? cb.res.balance : null, w);
  });
  return { n, bad };
}
function nfPick(x, ks) {
  const o = {};
  ks.forEach(k => {
    const m = k.match(/^returns\[(\d)\]\.(.+)$/);
    if (x.error) o[k] = 'threw';
    else if (isNpKey(k)) o[k] = npGet(x, k);
    else if (isPlanKey(k)) o[k] = planGet(x, k);
    else if (m) o[k] = x.returns && x.returns[+m[1]] ? (m[2] === 'spouse' ? x.returns[+m[1]].spouse : x.returns[+m[1]].values[m[2]]) : undefined;
    else if (k === 'warnings(new)') o[k] = newWarnings(x);
    else if (k === 'warnings(social security)') o[k] = ssWarnings(x);
    else if (['filingStatus', 'home', 'returns'].includes(k)) o[k] = x[k];
    else o[k] = x.values ? x.values[k] : undefined;
  });
  return o;
}
function nfSection(scen, eng, ref, mism) {
  const V = nfCall2Cases(scen, i => eng[i]);
  const engV = V.map(v => rerunEngine(v.input, 'new forms call 2'));
  const refV = V.length ? referenceResults(V.map(v => v.input), 'new forms call 2') : [];
  const mismIds = new Set(mism.map(m => m.id));
  const built = new Set(V.map(v => v.i));
  const G = {}, R = {}, COV = {}, c2m = [];
  let n = 0, a1 = 0, a2 = 0, notBuilt = 0;
  const KINDS = ['NY10-step3', 'NY10-box', 'NY10-1', 'NY10-2', 'NY10-3', 'NY10-4', 'NY10-5', 'NY10-6', 'NY10-7', 'NY10-8', 'NY10-9',
    'NY10-state', 'NY10-10', 'NY10-11', 'NY10-12', 'NY10-13', 'NY10-14', 'NY10-15'];
  const STEP3_KINDS = ['NY10-step3', 'NY10-6', 'NY10-7', 'NY10-8', 'NY10-9',      // noted per household above, not per call 2
    'NY10-state', 'NY10-10', 'NY10-11', 'NY10-12', 'NY10-13', 'NY10-14', 'NY10-15'];
  const note = (side, kind, ok, s, info) => {
    const o = R[`${side}|${kind}`] = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null, smallest: null, causes: {} };
    if (ok === null) { o.skipped++; return; }
    o.n++;
    if (ok) return;
    o.fail++;
    if (o.first === null) o.first = s.id;
    if (info && info.cause) o.causes[info.cause] = (o.causes[info.cause] || 0) + 1;
    const len = JSON.stringify(s.input).length;
    if (!o.smallest || len < o.smallest.len) o.smallest = Object.assign({ id: s.id, label: s.label, len, input: s.input }, info || {});
  };
  const cov = k => { COV[k] = (COV[k] || 0) + 1; };
  // Form W-4 Step 3 (21.3.1 steps 1 to 11): each build's own call 0, its own w4Step3 and its own probe calls give its own
  // call 1, which must be the scenario's input (NY10-step3); items 6 to 9 of 21.10 check what the search returned.
  const PRM = nfSelected() ? nfParamRows() : [];
  const { refW4, refSP } = nfRefData(PRM.map(x => x.r));
  const C0 = nfCall0Cases(scen);
  const e0 = C0.map(v => rerunEngine(v.input, 'new forms call 0'));
  const r0 = C0.length ? referenceResults(C0.map(v => v.input), 'new forms call 0') : [];
  const SS = {
    engine: nfStep3Side(scen, C0, e0, y => nnG(E.PARAMS, y), xs => xs.map(x => rerunEngine(x, 'new forms Step 3 probe'))),
    reference: nfStep3Side(scen, C0, r0, y => refW4[y], xs => (xs.length ? referenceResults(xs, 'new forms Step 3 probe') : []))
  };
  // IT-2104 lines 1 and 2 and the NJ-W4 letter (21.3.3, 21.3.4): each build's own data and its own calls on X'_0
  const SST = {
    engine: nfStateSide(scen, y => nnSP(E.PARAMS, y), xs => xs.map(x => rerunEngine(x, 'new forms state probe'))),
    reference: nfStateSide(scen, y => refSP[y], xs => (xs.length ? referenceResults(xs, 'new forms state probe') : []))
  };
  const step3Bad = { engine: new Set(), reference: new Set() }, S3INFO = new Map(), PROBES = { engine: 0, reference: 0 };
  const SPROBES = { engine: 0, reference: 0 };
  const isKept = t => t.status === 'BALANCED' || (t.status === 'OVER_WITHHELD' && t.reason === 'NO_EXTRA_ON_FORM');
  const fedBrief = t => (t ? { route: t.route, status: t.status, reason: t.reason, balance: t.balance } : null);
  scen.forEach((s, i) => {
    if (!isNyNewSet(s.set)) return;
    const got = {};
    for (const side of ['engine', 'reference']) {
      const st = SS[side].get(i);
      if (st.c0Threw) { note(side, 'NY10-step3', null, s); step3Bad[side].add(i); continue; }
      PROBES[side] += st.calls || 0;
      got[side] = st.error || st.step3;
      const ok = !st.error && util.isDeepStrictEqual(nnFillStep3(nnCall0(s.input), st.step3), s.input);
      if (!ok) step3Bad[side].add(i);
      if (side === 'engine' && ok) S3INFO.set(i, st.info);
      note(side, 'NY10-step3', ok, s, ok ? null : { cause: st.error ? 'rule threw' : 'Step 3 differs from the scenario', step3: got, scenario: nnW4Step3Of(s.input) });
    }
    // 21.10 item 9: both builds find the same Step 3 (each from its own outputs and its own search)
    const se = SS.engine.get(i), sr = SS.reference.get(i);
    if (se.c0Threw || sr.c0Threw) ['engine', 'reference'].forEach(side => note(side, 'NY10-9', null, s));
    else {
      const ok9 = !se.error && !sr.error && util.isDeepStrictEqual(se.step3, sr.step3);
      const why = ok9 ? null : { cause: se.error || sr.error ? 'a search threw' : 'Step 3 differs between the builds', step3: { engine: se.error || se.step3, reference: sr.error || sr.step3 }, scenario: nnW4Step3Of(s.input) };
      ['engine', 'reference'].forEach(side => note(side, 'NY10-9', ok9, s, why));
    }
    // 21.10 items 6 to 8, each build on its own search and its own call 1 (the scenario input, when NY10-step3 holds)
    for (const side of ['engine', 'reference']) {
      const st = SS[side].get(i), b1 = side === 'engine' ? eng[i] : ref[i];
      if (st.c0Threw || st.error || step3Bad[side].has(i) || !b1 || b1.error || !hasNp(b1)) { ['NY10-6', 'NY10-7', 'NY10-8'].forEach(kd => note(side, kd, null, s)); continue; }
      let f6 = null, f7 = null, f8 = null, any = false, any7 = false;
      st.info.forEach(o => {
        if (o.carrier === null) return;
        any = true;
        const A = o.A / 100, S = o.S, U = o.U, M = o.M, job = st.jobs.find(j => j.o === o), pA = job ? job.probes[A] : undefined;
        const t1 = b1[NP_KEY].returns[o.r] && b1[NP_KEY].returns[o.r].fed;
        const at = { tax: `returns[${o.r}].fed`, call1: { A, K: o.K / 100, M, U, S, fed: fedBrief(t1) }, call2: { probeAtA: pA || null, probeAtSplus1: job && job.probes[S + 1] ? job.probes[S + 1] : null } };
        if (!t1) { f6 = f6 || Object.assign({ cause: 'no federal tax in call 1' }, at); return; }
        if (side === 'engine') {
          if (S > A) cov(`Step 3 raised above the printed amount: ${o.how}${M > 0 ? ', M > 0' : ''}${A > 0 ? ', A > 0' : ''}`);
          else if (U > A) cov(`Step 3 kept at the printed amount below K: ${o.how}`);
          else if (A > o.K && A > 0) cov('Step 3 printed amount above K (kept)');
          if (S > A && S === U && t1.balance < -M) cov('Step 3 at U with money still back beyond M');
        }
        // 6. A <= S <= max(A, U); S = A when call 1's federal route is not EXACT
        if (!f6 && !(A <= S && S <= Math.max(A, U))) f6 = Object.assign({ cause: 'S outside [A, max(A, U)]' }, at);
        else if (!f6 && t1.route !== 'EXACT' && S !== A) f6 = Object.assign({ cause: `S above A with call 1 route ${t1.route}` }, at);
        // 7. S > A only when b(A) <= -M; then call 1 balance <= -M, status BALANCED or OVER_WITHHELD NO_EXTRA_ON_FORM,
        // and call 1's federal balance is the probe's b(S) (b_r reads only the Forms W-4 of the people on r)
        if (S > A) {
          any7 = true;
          let why = null;
          if (!pA || pA.route !== 'EXACT' || !(pA.balance <= -M)) why = 'S > A without b(A) <= -M on route EXACT';
          else if (!(t1.balance <= -M)) why = 'call 1 federal balance above -M';
          else if (!isKept(t1)) why = `call 1 federal status ${t1.status}/${t1.reason}`;
          else if (job.probes[S] && job.probes[S].balance !== t1.balance) why = 'call 1 federal balance differs from the probe b(S)';
          if (why && !f7) f7 = Object.assign({ cause: why }, at);
        }
        // 8. S is the largest: S = U, or b(S + 1) > -M (S > A), or b(A) > -M / route not EXACT (S = A)
        if (S !== U && !f8) {
          if (S > A) {
            const p = job && job.probes[S + 1];
            if (!p) f8 = Object.assign({ cause: 'S + 1 not probed' }, at);
            else if (!(p.balance > -M)) f8 = Object.assign({ cause: 'b(S + 1) <= -M' }, at);
          } else if (U > A) {
            if (!pA) f8 = Object.assign({ cause: 'S = A < U without a probe at A' }, at);
            else if (pA.route === 'EXACT' && pA.balance <= -M) f8 = Object.assign({ cause: 'S = A < U with b(A) <= -M on route EXACT' }, at);
          } else if (S < Math.max(A, U)) f8 = Object.assign({ cause: 'S below U without a search' }, at);
        }
      });
      if (!any) { ['NY10-6', 'NY10-7', 'NY10-8'].forEach(kd => note(side, kd, null, s)); continue; }
      note(side, 'NY10-6', !f6, s, f6);
      if (any7) note(side, 'NY10-7', !f7, s, f7);
      note(side, 'NY10-8', !f8, s, f8);
    }
    const st = statusOf(s.input), info = S3INFO.get(i);
    if (info) info.forEach(o => {
      if (o.carrier === null) return;
      cov(`Step 3 ${st} ${nfMix(o.nc, o.no)}`);
      if (o.nc + o.no && o.I !== null) cov(`Step 3 ${st} income ${nfIncomeAt(o.I, o.L)}`);
      if (o.A > 0) cov(`Step 3 ${st} above 0`);
    });
    if (info && st === 'joint' && info[0].nc + info[0].no) {
      const w = [0, 1].filter(j => npWorkingIn(s.input, j));
      cov(w.length < 2 ? 'Step 3 joint one Form W-4' : Math.round(s.input.spouses[0].salary * 100) === Math.round(s.input.spouses[1].salary * 100) ? 'Step 3 joint equal pay (Spouse 1)'
        : info[0].carrier === 0 ? 'Step 3 joint Spouse 1 paid more' : 'Step 3 joint Spouse 2 paid more');
    }
    if (info && st === 'separate' && (s.input.dependents || []).length) cov((s.input.dependents || []).some(d => d.claimedBy !== 0 && d.claimedBy !== 1) ? 'Step 3 separate default claimant' : 'Step 3 separate claimedBy given');
    // Step 3 above the federal amount for the year: a return with one Form W-4, Step 3 above 0, call 1 fed projected 0 on route EXACT
    const e1 = eng[i];
    if (info && hasNp(e1)) info.forEach(o => {
      const t = e1[NP_KEY].returns[o.r] && e1[NP_KEY].returns[o.r].fed, one = st !== 'joint' || [0, 1].filter(j => npWorkingIn(s.input, j)).length === 1;
      if (o.A > 0 && one && t && t.route === 'EXACT' && t.projected === 0) cov('Step 3 takes the federal amount before Step 4(c) to 0');
    });
  });
  // 21.10 items 10 to 15 (State allowances 1 to 6), each build on its own search; NY10-state: its boxes give exactly the
  // scenario's call 1 input (as NY10-step3 for Step 3)
  const stateOk = { engine: new Set(), reference: new Set() };
  const nLetters = c => Object.values(c.letters).filter(v => v).length;
  const better = (a, b) => (a.res.balance - b.res.balance) || (nLetters(b) - nLetters(a)) || ((b.letters[1] ? 1 : 0) - (a.letters[1] ? 1 : 0));   // > 0: a wins (21.3.4 step 22)
  scen.forEach((s, i) => {
    if (!isNyNewSet(s.set)) return;
    const home = homeOf(s.input), stt = statusOf(s.input);
    for (const side of ['engine', 'reference']) {
      const st = SST[side].get(i);
      SPROBES[side] += st.calls || 0;
      if (st.error || !st.done) { note(side, 'NY10-state', false, s, { cause: `rule threw: ${String(st.error).replace(/\d+/g, 'n')}` }); continue; }
      const ok = util.isDeepStrictEqual(nnFillState(nnStateReset(s.input), st.boxes), s.input);
      if (ok) stateOk[side].add(i);
      note(side, 'NY10-state', ok, s, ok ? null : { cause: 'state boxes differ from the scenario', boxes: st.boxes });
    }
    // items 10 and 15: both builds give the same worksheet count, carrier and Z, and the same boxes
    const se = SST.engine.get(i), sr = SST.reference.get(i);
    if (!se.done || !sr.done) ['engine', 'reference'].forEach(side => { note(side, 'NY10-10', null, s); note(side, 'NY10-15', null, s); });
    else {
      const sum = st => st.info.map(o => ({ r: o.r, W1: o.W1, W2: o.W2, carrier: o.carrier, Z1: o.Z ? o.Z.Z1 : null, Z2: o.Z ? o.Z.Z2 : null }));
      const ok10 = util.isDeepStrictEqual(sum(se), sum(sr)), ok15 = util.isDeepStrictEqual(se.boxes, sr.boxes);
      ['engine', 'reference'].forEach(side => {
        note(side, 'NY10-10', ok10, s, ok10 ? null : { cause: 'worksheet count, carrier or Z differs between the builds', boxes: { engine: sum(se), reference: sum(sr) } });
        note(side, 'NY10-15', ok15, s, ok15 ? null : { cause: 'boxes differ between the builds', boxes: { engine: se.boxes, reference: sr.boxes } });
      });
    }
    // items 11 to 14 on each build's own search and its own call 1
    for (const side of ['engine', 'reference']) {
      const st = SST[side].get(i), b1 = side === 'engine' ? eng[i] : ref[i];
      if (!st.done || !stateOk[side].has(i) || !b1 || b1.error || !hasNp(b1)) { ['NY10-11', 'NY10-12', 'NY10-13', 'NY10-14'].forEach(kd => note(side, kd, null, s)); continue; }
      let f11 = null, f12 = null, f13 = null, f14 = null, any12 = false, any13 = false, any14 = false;
      const tax1 = (r, j) => b1[NP_KEY].returns[r] && b1[NP_KEY].returns[r][j];
      const carriers = new Set(st.info.map(o => o.carrier).filter(c => c !== null));
      st.boxes.forEach((b, p) => { if (b && !carriers.has(p) && ((b.line1 !== undefined && b.line1 !== 0) || (b.line2 !== undefined && b.line2 !== 0))) f11 = f11 || { cause: 'allowances on a form that does not carry the count', boxes: st.boxes }; });
      st.info.forEach(o => {
        const at = { tax: `returns[${o.r}]`, boxes: { W1: o.W1, W2: o.W2, Z: o.Z, n1: o.n1, n2: o.n2, routes: o.routes, L: o.L, q: o.q } };
        // 11. within the limit; 0 when the tax is not on route EXACT in the call on X'_0
        const m1 = o.Z ? Math.min(o.W1, o.Z.Z1) : 0, m2 = o.Z && o.W2 !== null ? Math.min(o.W2, o.Z.Z2) : 0;
        const ex1 = o.routes.ny === 'EXACT' && (home !== 'Yonkers' || o.routes.yonkers === 'EXACT');
        if (!f11 && !(o.n1 >= 0 && o.n1 <= m1)) f11 = Object.assign({ cause: 'n1 outside 0..min(W1, Z1)' }, at);
        if (!f11 && o.n2 !== null && !(o.n2 >= 0 && o.n2 <= m2)) f11 = Object.assign({ cause: 'n2 outside 0..min(W2, Z2)' }, at);
        if (!f11 && o.n1 > 0 && !ex1) f11 = Object.assign({ cause: 'n1 above 0 off route EXACT' }, at);
        if (!f11 && o.n2 > 0 && o.routes.nyc !== 'EXACT') f11 = Object.assign({ cause: 'n2 above 0 off route EXACT' }, at);
        // 12. no tax to pay in call 1 with the boxes written
        const kept = t => t && typeof t.balance === 'number' && t.balance <= 0 && (t.status === 'BALANCED' || (t.status === 'OVER_WITHHELD' && t.reason === 'NO_EXTRA_ON_FORM'));
        if (o.n1 > 0) {
          any12 = true;
          if (!f12 && !kept(tax1(o.r, 'ny'))) f12 = Object.assign({ cause: `n1 > 0 with call 1 New York State ${nnBriefTxt(tax1(o.r, 'ny'))}` }, at);
          if (!f12 && home === 'Yonkers' && !kept(tax1(o.r, 'yonkers'))) f12 = Object.assign({ cause: `n1 > 0 with call 1 Yonkers ${nnBriefTxt(tax1(o.r, 'yonkers'))}` }, at);
        }
        if (o.n2 > 0) { any12 = true; if (!f12 && !kept(tax1(o.r, 'nyc'))) f12 = Object.assign({ cause: `n2 > 0 with call 1 New York City ${nnBriefTxt(tax1(o.r, 'nyc'))}` }, at); }
        // 13. the largest: n = min(W, Z) or the probe at n + 1 leaves tax to pay; Z + 1 gives Z's balances
        st.scans.filter(sc => sc.r === o.r).forEach(sc => {
          any13 = true;
          const bal = p => Object.values(p || {}).filter(Boolean).map(t => t.balance);
          if (!sc.none && !(bal(sc.probes[sc.n]).length && bal(sc.probes[sc.n]).every(b => b <= 0))) f13 = f13 || Object.assign({ cause: `${sc.line} written count leaves tax to pay` }, at);
          if (sc.n < sc.top) {
            const p = sc.probes[sc.n + 1];
            if (!p) f13 = f13 || Object.assign({ cause: `${sc.line} count + 1 not probed` }, at);
            else if (bal(p).every(b => b <= 0)) f13 = f13 || Object.assign({ cause: `${sc.line} count + 1 also leaves no tax to pay` }, at);
          }
          const z = st.zp.find(q => q.r === sc.r && q.line === sc.line);
          if (z && !util.isDeepStrictEqual(bal(z.res), bal(sc.probes[z.v - 1]))) f13 = f13 || Object.assign({ cause: `${sc.line} at Z + 1 differs from Z` }, at, { probes: { atZ: sc.probes[z.v - 1], atZplus1: z.res } });
        });
        // 14. the letter
        if (o.nj) {
          const x0 = st.x0, letters = o.nj.people.map(p => st.boxes[p] && st.boxes[p].rate);
          const H = ((side === 'engine' ? nnSP(E.PARAMS, s.input.year) : refSP[s.input.year]) || {}).H;
          any14 = true;
          o.nj.people.forEach((p, k) => {
            const L = letters[k];
            if (!L) return;
            if (!f14 && (!H || L !== nnStateCell(x0, p, o.r, H) || L === 'B')) f14 = Object.assign({ cause: 'letter is not the chart cell of both readings' }, at);
            if (!f14 && (home !== 'NJ' || ![2, 4].includes(x0.spouses[p].nextYear.njw4.filingBox) || o.routes.nj !== 'EXACT')) f14 = Object.assign({ cause: 'letter outside a New Jersey home, box 2 or 4 and route EXACT' }, at);
            if (!f14 && !(o.nj.blank && o.nj.blank.balance < 0)) f14 = Object.assign({ cause: 'letter while the all-blank balance is 0 or more' }, at);
          });
          if (!f14 && o.nj.combos.length) {
            const chosen = o.nj.combos.find(cb => o.nj.people.every((p, k) => (cb.letters[p] || null) === (letters[k] || null)));
            if (!chosen) f14 = Object.assign({ cause: 'written letters are not a candidate' }, at);
            else if (!(chosen.res.balance <= 0)) f14 = Object.assign({ cause: 'written letters leave New Jersey tax to pay' }, at);
            else if (o.nj.combos.some(cb => cb !== chosen && cb.res.balance <= 0 && better(cb, chosen) > 0)) f14 = Object.assign({ cause: 'another candidate is better (step 22)' }, at, { probes: o.nj.combos.map(cb => [cb.letters, cb.res.balance]) });
            else if (tax1(o.r, 'nj') && tax1(o.r, 'nj').balance !== chosen.res.balance) f14 = Object.assign({ cause: 'call 1 New Jersey balance differs from the probe of the written letters' }, at);
          } else if (!f14 && letters.some(v => v)) f14 = Object.assign({ cause: 'letter without candidates' }, at);
        }
        if (side === 'engine') {
          if (o.L) {
            [8, 10, 11, 12, 13, 15, 18].forEach(k => { if (o.L[k] > 0) cov(`state worksheet line ${k} above 0`); });
            if (o.R > 0) cov(o.L[19] > 0 && o.W1 === 0 ? 'state nonwage reduction takes W1 to 0' : 'state nonwage reduction');
          }
          st.scans.filter(sc => sc.r === o.r).forEach(sc => {
            const W = sc.line === 'line1' ? o.W1 : o.W2, Z = sc.line === 'line1' ? o.Z.Z1 : o.Z.Z2;
            cov(`state ${sc.line} ${stt} ${home}: ${sc.none ? 'no count leaves no tax to pay (0)' : sc.n === W && W <= Z ? 'the full worksheet count' : sc.n === Z ? 'stopped at Z (Z below W)' : 'stopped below the smaller of W and Z'}`);
            if (sc.n > 14) cov(`state ${sc.line} above 14`);
          });
          if (o.nj && o.nj.combos.length && Object.values(o.letters).some(v => v)) cov(`state letter ${o.nj.people.map(p => st.boxes[p].rate || '-').join('/')} written from ${o.nj.combos.length} candidates`);
          else if (o.nj && o.nj.combos.length) cov('state letter candidates, all blank kept');
        }
      });
      note(side, 'NY10-11', !f11, s, f11);
      if (any12) note(side, 'NY10-12', !f12, s, f12);
      if (any13) note(side, 'NY10-13', !f13, s, f13);
      if (any14) note(side, 'NY10-14', !f14, s, f14);
    }
  });
  scen.forEach((s, i) => {
    if (!isNyNewSet(s.set)) return;
    n++;
    const g = G[`${s.set} ${statusGroup(s.input)} ${s.input.year}`] = G[`${s.set} ${statusGroup(s.input)} ${s.input.year}`] || { n: 0, a1: 0, a2: 0 };
    g.n++;
    if (!mismIds.has(s.id) && !eng[i].error && !ref[i].error) { a1++; g.a1++; }
    if (!built.has(i)) notBuilt++;
  });
  V.forEach((v, k) => {
    const s = scen[v.i], e1 = eng[v.i], r1 = ref[v.i], e2 = engV[k], r2 = refV[k];
    const g = G[`${s.set} ${statusGroup(s.input)} ${s.input.year}`];
    // Call 2, engine vs reference, every output key
    let diffs = null;
    if (e2.error || r2.error) diffs = [e2.error ? 'engine threw' : 'reference threw'];
    else {
      const sep = statusOf(v.input) === 'separate', hm = homeOf(v.input);
      const probs = [...sanity(e2.values, 'engine', sep, hm), ...sanity(r2.values, 'reference', sep, hm)];
      diffs = [...diffKeys(v.input, e2, r2), ...probs];
    }
    if (!diffs.length) { a2++; g.a2++; } else c2m.push({ id: s.id, label: s.label, input: v.input, diffs, engine: nfPick(e2, diffs.slice(0, 8)), reference: nfPick(r2, diffs.slice(0, 8)) });
    if (e1.error === undefined && hasNp(e1)) nfWrites(e1).forEach(() => cov('call 1 writes'));
    const sameWrites = JSON.stringify(nfWrites(e1)) === JSON.stringify(nfWrites(r1));
    for (const [side, b1, b2] of [['engine', e1, e2], ['reference', r1, r2]]) {
      if (b1.error || b2.error || !hasNp(b1) || !hasNp(b2) || (side === 'reference' && !sameWrites) || step3Bad[side].has(v.i)) { KINDS.filter(kd => !STEP3_KINDS.includes(kd)).forEach(kd => note(side, kd, null, s)); continue; }
      note(side, 'NY10-box', side === 'engine' ? !v.bad.length : true, s, v.bad.length ? { cause: v.bad[0].replace(/Spouse \d/, 'Spouse n') } : null);
      const p1 = b1[NP_KEY], p2 = b2[NP_KEY];
      let f1 = null, f2 = null, f3 = null, f4 = null, has3 = false, all5 = true;
      p1.returns.forEach((rt, r) => NP_TAXES.forEach(j => {
        const t1 = rt[j], t2 = p2.returns[r] && p2.returns[r][j], at = { tax: `returns[${r}].${j}`, call1: t1, call2: t2 };
        if (!t1 || !t2) { f2 = f2 || Object.assign({ cause: 'tax missing in a call' }, at); return; }
        if (side === 'engine') cov(`call 1 ${t1.status}/${t1.reason}/${t1.route}`);
        if (t1.status !== 'NOT_APPLICABLE' && (t1.route !== 'EXACT' || t1.status === 'PAY_DIRECTLY')) all5 = false;
        // 1. no DECREASE, no UNDER_A_DOLLAR; every exact-route excess NO_EXTRA_ON_FORM; every write a multiple of 100
        if (!f1) {
          if (t1.status === 'DECREASE') f1 = Object.assign({ cause: `DECREASE on route ${t1.route}` }, at);
          else if (t1.status === 'OVER_WITHHELD' && t1.reason === 'UNDER_A_DOLLAR') f1 = Object.assign({ cause: `UNDER_A_DOLLAR on route ${t1.route}` }, at);
          else if (t1.route === 'EXACT' && typeof t1.balance === 'number' && t1.balance < 0 && !(t1.status === 'OVER_WITHHELD' && t1.reason === 'NO_EXTRA_ON_FORM')) f1 = Object.assign({ cause: `exact excess ${t1.status}/${t1.reason}` }, at);
          else if (t1.people.some(q => q.write !== null && q.write % 100 !== 0)) f1 = Object.assign({ cause: 'write not a multiple of 100' }, at);
        }
        if (t1.status !== 'INCREASE' || t1.route !== 'EXACT') {
          // 2. identical TaxNext in call 2 (every tax that is not an exact-route INCREASE)
          if (!f2 && !util.isDeepStrictEqual(t1, t2)) f2 = Object.assign({ cause: `${t1.status} on route ${t1.route} changed` }, at);
        } else if (t1.route === 'EXACT') {
          // 3. the exact-route INCREASE lands where 21.10 item 3 says
          has3 = true;
          const writers = t1.people.filter(q => q.write !== null).length;
          if (side === 'engine') cov(`call 2 after exact INCREASE: ${t2.status}/${t2.reason}${t2.status === 'DECREASE' ? ` (${writers} people with a write)` : ''}`);
          let why = null;
          if (t2.route !== 'EXACT') why = `route ${t2.route}`;
          else if (t2.tax !== t1.tax) why = 'tax changed';
          else if (t2.balance !== t1.balanceAfter) why = 'balance is not call 1 balanceAfter';
          else if (!(-t2.tolerance <= t2.balance && t2.balance <= 0)) why = 'balance outside -tolerance..0';
          else if (t2.status === 'BALANCED' ? t2.balance !== 0 : t2.balance === 0) why = 'BALANCED and balance = 0 do not go together';
          else if (t2.status === 'OVER_WITHHELD' ? t2.reason !== 'UNDER_A_DOLLAR' : !['BALANCED', 'DECREASE'].includes(t2.status)) why = `status ${t2.status}/${t2.reason}`;
          else if (t2.status === 'DECREASE' && (writers < 2 || !(t2.balance < t2.balanceAfter && t2.balanceAfter <= 0))) why = `DECREASE with ${writers} people with a write`;
          if (why && !f3) f3 = Object.assign({ cause: why }, at);
        }
        // 4. no exact-route INCREASE in call 2
        if (!f4 && t2.status === 'INCREASE' && t2.route === 'EXACT') f4 = Object.assign({ cause: `INCREASE in call 2, call 1 ${t1.status} on route ${t1.route}` }, at);
      }));
      note(side, 'NY10-1', !f1, s, f1);
      note(side, 'NY10-2', !f2, s, f2);
      if (has3) note(side, 'NY10-3', !f3, s, f3);
      note(side, 'NY10-4', !f4, s, f4);
      // 5. every tax exact and not PAY_DIRECTLY in call 1: call 2 owes 0, kind EVEN or REFUND
      if (all5) {
        const h = p2.headline, ok = h.owe === 0 && ['EVEN', 'REFUND'].includes(h.kind);
        if (side === 'engine') cov(`item 5 headline ${h.kind}`);
        note(side, 'NY10-5', ok, s, ok ? null : { cause: `headline ${h.kind} owe ${h.owe}`, headline: h });
      }
    }
  });
  // Worked cases N1 to N11, to the cent (writes and amounts as the outputs carry them)
  const caseLines = [];
  let caseFail = { engine: 0, reference: 0 };
  Object.entries(NF_CASES).forEach(([label, want]) => {
    const k = V.findIndex(v => scen[v.i].label === label);
    if (k < 0) { if (!SET_FILTER || scen.some(s => s.label === label)) { caseLines.push(`- ${label}: call 2 not built (engine call 1 failed or has no plan).`); caseFail.engine++; caseFail.reference++; } return; }
    const v = V[k], parts = [];
    const boxBad = want.input.filter(([sp, f, l, d]) => v.input.spouses[sp].nextYear[f][l] !== d).map(([sp, f, l, d]) => `Spouse ${sp + 1} ${f}.${l} ${v.input.spouses[sp].nextYear[f][l]} (want ${d})`);
    for (const [side, b1, b2] of [['engine', eng[v.i], engV[k]], ['reference', ref[v.i], refV[k]]]) {
      const bad = [...(side === 'engine' ? boxBad : [])];
      for (const [call, b, exp] of [['call 1', b1, want.c1], ['call 2', b2, want.c2]]) Object.entries(exp).forEach(([p, w]) => {
        const got = npGet(b, `${NP_KEY}.${p}`);
        if (got !== w) bad.push(`${call} ${p} ${JSON.stringify(got)} (want ${JSON.stringify(w)})`);
      });
      Object.entries(want.v1 || {}).forEach(([p, w]) => { const got = b1.values ? b1.values[p] : undefined; if (got !== w) bad.push(`call 1 ${p} ${JSON.stringify(got)} (want ${JSON.stringify(w)})`); });
      const nChecks = Object.keys(want.c1).length + Object.keys(want.c2).length + Object.keys(want.v1 || {}).length + (side === 'engine' ? want.input.length : 0);
      if (bad.length) caseFail[side]++;
      parts.push(`${side} ${nChecks - bad.length} of ${nChecks} values match${bad.length ? `: ${bad.join('; ')}` : ''}`);
    }
    caseLines.push(`- ${label}: ${parts.join('; ')}.`);
  });
  // Report
  const L = ['## New forms worked out by the page (sets nynew-*, docs/spec.md section 21)', ''];
  L.push(`Seed 20401215, appended after every earlier set. Each household is call 1 of NY10 (21.10): next-year input X' as 20.3 builds it, with every working person's forms at the plain entries of 21.3 for the household's filing status (the harness's own table, gen.js nnPlain): Form W-4 status by the 21.3 column, Step 2(c) not checked, Step 3 by 21.3.1 (each build's own call 0 fed_agi and PARAMS[year].paycheck.fed.w4Step3: per child under 17 and per other dependent on the return when its income is at most the status's limit, on the higher-paid person's form for joint, Spouse 1 on equal pay, each person's own return for separate), Steps 4(a) to 4(c) 0; Form IT-2104 "married" (joint) or "single", lines 1 and 3 at 0, lines 2 and 4 at 0 only at a New York City home, line 5 at 0 only at a Yonkers home; Form NJ-W4 box 2, 1, 4 or 3, no letter, lines 4 and 5 at 0. Married filing separately with a New York job runs three times: IT-2104 status not chosen, "single" and "married". Question 2, the IT-2104.1 percentages, the other-state answer, pay and extraShareA as the nyplan-* sets draw them. Call 2: every non-null write of the engine's call 1 put on the box its line names (21.4 table), dollars with two decimals, nothing else changed; both builds run it. nynew-cases: N1 to N11 of 21.11. nynew-grid: every status x home x job pair x paychecks (12, 24, 26, 27, 52, 53, another count, blank) x pay (same, raise, cut), other-state answer no, yes, blank in turn. nynew-pair: joint couples with both people writing on the same tax, paycheck pairs such as 52 and 12. nynew-edge: pay near 0 and very high, Yonkers job at low pay, paychecks not covered, plan years 2026 and 2025, Question 2 blank. nynew-fuzz: everything random, some past the section 3 limits. nynew-dep: dependents 0 to 8 of ages around 17 (students too) at every status and home; pay at each income limit -$1,000, -$1, at, +$1, +$1,000 for every status; joint equal pay and either spouse paid more; separate with claimedBy on Spouse 1, on Spouse 2, split and missing (default claimant); head of household with children, others or both; low pay with 6 to 8 children (Step 3 above the federal amount before Step 4(c)). nynew-credit (own seed 20401216): income at each status's limit -$1,000, -$1, at, +$1, +$1,000, +$24,000 and far enough above that the credit is gone, one and two earners, plan years 2027 and 2026; joint couples with Additional Medicare taken out above what is owed (Spouse 1 above $200,000, household pay below and above $250,000) and other statuses above $200,000; credits partly refundable at low pay with 3 to 8 dependents; income above the limit from interest with low pay; 0 to 8 dependents of both kinds, New York and New Jersey jobs, every home. Call 0 (each build, households with a dependent on a return whose person has a Form W-4): the scenario with every Step 3 at 0; it gives I_r, K_r = 100 x (fed_ctc_nonrefundable + fed_actc) and M_r = max(0, fed_addl_medicare_withheld - fed_addl_medicare). Steps 10 and 11 (Near zero 1): where U_r = max(A_r, K_r) / 100 is above A_r / 100, each build probes X'_0 (every Step 3 at A_r on its carrier) with the carrier's Step 3 at v, first at A_r / 100 and then by halving [A_r / 100, U_r] for the largest v with nextYearPlan.returns[r].fed.balance <= -M_r; the reference's probes of every household run together, one reference run per round.`, '');
  L.push(`Call 1, every output key (the whole nextYearPlan included): ${a1} of ${n} agree. Call 2, every output key: ${a2} of ${V.length} agree${notBuilt ? `; ${notBuilt} households without a call 2 (engine call 1 threw or has no plan)` : ''}.`, '');
  L.push(`Form W-4 Step 3 probe calls (21.3.1 step 10): engine ${PROBES.engine}, reference ${PROBES.reference}. State allowance and letter calls (21.3.3, 21.3.4, with the checks' probes at Z + 1): engine ${SPROBES.engine}, reference ${SPROBES.reference}.`, '');
  L.push('State boxes (State allowances 1 to 6, 21.3.3 to 21.3.5; every nynew-* household): X\'_0 is call 1 with every IT-2104 allowance at 0 and no NJ-W4 letter. Each build makes the call on X\'_0, reads its values V of each return and works the worksheet (lines 6 to 18 from V, the dependents on the return, the home and status; line 18 from ny_itemizes and ny_deduction against its own stdDeductionTable), the nonwage reduction from the generated investment income, W1 and W2, the carrier (the New York job on the return; joint: the higher next-year pay, equal Spouse 1) and Z1, Z2 = ceil(g / table C), then scans line 1 (and line 2 at a NYC home) down from min(W, Z) to the first count whose New York State (and Yonkers) or New York City balance is 0 or below, one call per household per round for every scan; the NJ-W4 letter from its own wage chart by both readings (gross pay, pay less 401(k)), each candidate combination probed when the all-blank balance is below 0, written by step 22. nynew-state (own seed 20401217): New York jobs at every home and status (separate with IT-2104 status not chosen, single, married), 0 to 8 dependents of ages 0 to 22, child care 0 to 12,000 and low pay for every New York credit, itemized deductions steered to the worksheet table + $0, $1, $999, $1,000, $1,001, $7,000, investment income $0, $1,000, $1,000.01, $1,999.99, $2,000, $25,000 (each kind, and split for separate), many dependents with large deductions at low pay (Z below W) and high pay (counts above 14), Method 3 pay, every paycheck count with an uncovered one and blank; New Jersey jobs at a New Jersey home with own and other wages at every pair of chart edges ($10,000, $10,000.01, $10,000.99, $10,001, $90,000, $90,000.01), own wages at and above $232,500, $260,000 and $454,000, 401(k) amounts that move one reading, two NJ-W4s, and head of household. nynew-state-cases: N12 to N19 of 21.11.', '');
  L.push(`Reached (engine): ${Object.entries(COV).sort().map(([k2, c]) => `${k2} ${c}`).join(', ')}.`, '');
  L.push('| Set, status, year | Households | Call 1 agrees | Call 2 agrees |', '|---|---|---|---|');
  Object.keys(G).sort().forEach(k2 => { const o = G[k2]; L.push(`| ${k2} | ${o.n} | ${o.a1} | ${o.a2} |`); });
  L.push('');
  const NAMES = {
    'NY10-step3': 'NY10 call 1 / 21.3.1: the build\'s own Form W-4 Step 3 (its own PARAMS[year].paycheck.fed.w4Step3 and its own call 0 fed_agi) gives exactly the scenario\'s call 1 input',
    'NY10-box': 'NY10 / 21.4 B2: every call 1 write is on the line of its tax (20.5.1) and names a box the person has',
    'NY10-1': 'NY10 item 1: call 1 has no DECREASE and no UNDER_A_DOLLAR, every exact-route excess is OVER_WITHHELD NO_EXTRA_ON_FORM, every non-null write is a multiple of 100',
    'NY10-2': 'NY10 item 2: a tax that is not an exact-route INCREASE in call 1 has an identical TaxNext in call 2 (every key)',
    'NY10-3': 'NY10 item 3 (households with an exact-route INCREASE): in call 2 route EXACT, tax unchanged, balance = call 1 balanceAfter, -tolerance <= balance <= 0, status BALANCED (balance 0), OVER_WITHHELD UNDER_A_DOLLAR, or DECREASE only with two people writing and balance < balanceAfter <= 0',
    'NY10-4': 'NY10 item 4: call 2 has no INCREASE on route EXACT',
    'NY10-5': 'NY10 item 5 (households where every tax not NOT_APPLICABLE is on route EXACT and not PAY_DIRECTLY in call 1): call 2 headline owe 0, kind EVEN or REFUND',
    'NY10-6': 'NY10 item 6 (households with a Form W-4 carrying Step 3): A_r / 100 <= S_r <= max(A_r / 100, U_r), and S_r = A_r / 100 when call 1\'s federal route for r is not EXACT',
    'NY10-7': 'NY10 item 7 (households with S_r > A_r / 100): the call on X\'_0 had federal balance <= -M_r on route EXACT; call 1 federal balance <= -M_r, status BALANCED or OVER_WITHHELD NO_EXTRA_ON_FORM, and equal to the probe b_r(S_r)',
    'NY10-8': 'NY10 item 8 (households with a Form W-4 carrying Step 3): S_r = U_r, or b_r(S_r + 1) > -M_r when S_r > A_r / 100, or (S_r = A_r / 100) the call on X\'_0 had balance > -M_r or a route other than EXACT',
    'NY10-9': 'NY10 item 9: both builds give the same Step 3 for every person (each from its own call 0, w4Step3 and probe calls); counted once per household on each side',
    'NY10-state': 'NY10 call 1 / 21.3.3, 21.3.4: the build\'s own IT-2104 lines 1 and 2 and NJ-W4 letters (its own it2104Worksheet, wageChart, table C and its own calls on X\'_0) give exactly the scenario\'s call 1 input',
    'NY10-10': 'NY10 item 10: both builds give the same worksheet count W1 (and W2 at a NYC home), carrier and Z1, Z2 for every return',
    'NY10-11': 'NY10 item 11: 0 <= n1 <= min(W1, Z1), 0 <= n2 <= min(W2, Z2), every other form claims 0, and 0 when the tax is not on route EXACT in the call on X\'_0',
    'NY10-12': 'NY10 item 12 (returns with n1 or n2 above 0): call 1 New York State (and Yonkers at a Yonkers home; New York City for n2) balance <= 0, BALANCED or OVER_WITHHELD NO_EXTRA_ON_FORM',
    'NY10-13': 'NY10 item 13 (returns with a down scan): the written count leaves no tax to pay unless none does; n = min(W, Z) or the probe at n + 1 leaves tax to pay; line at Z + 1 gives the balances of Z when Z < W',
    'NY10-14': 'NY10 item 14 (returns with a Form NJ-W4): every letter is the chart cell of both readings (never B), only at a NJ home, box 2 or 4, route EXACT and an all-blank balance below 0; the written combination has balance <= 0, no candidate beats it (step 22), and call 1 has its balance',
    'NY10-15': 'NY10 item 15: both builds write the same IT-2104 lines 1 and 2 and NJ-W4 letters (items 1 to 5 above run on call 1 and call 2 with these boxes); counted once per household on each side'
  };
  L.push('### Invariant NY10 (21.10; engine and reference, each against its own call 1)', '');
  const summary = [], json = { call1: { agree: a1, n }, call2: { agree: a2, n: V.length, mismatches: c2m.slice(0, 50) }, invariants: {}, cases: caseLines };
  KINDS.forEach(kind => {
    const parts = ['engine', 'reference'].map(side => {
      const o = R[`${side}|${kind}`] || { n: 0, fail: 0, skipped: 0, first: null, causes: {} };
      json.invariants[`${side}|${kind}`] = Object.assign({}, o, { smallest: o.smallest ? { id: o.smallest.id, label: o.smallest.label, input: o.smallest.input } : null });
      return `${side} ${o.n - o.fail}/${o.n} hold${o.fail ? ` (first failure #${o.first}; causes ${Object.entries(o.causes).map(([c, m]) => `${c} ${m}`).join(', ')})` : ''}${o.skipped ? `, ${o.skipped} not checked` : ''}`;
    });
    L.push(`- ${NAMES[kind]}: ${parts.join('; ')}.`);
    summary.push(`new forms invariant ${kind}: ${parts.join('; ')}`);
    for (const side of ['engine', 'reference']) {
      const o = R[`${side}|${kind}`];
      if (o && o.smallest) {
        const sm = o.smallest;
        L.push(`  - ${side} smallest failure #${sm.id} (${sm.label}), ${sm.tax || ''} ${sm.cause}: \`${JSON.stringify(sm.input)}\``);
        if (sm.call1 || sm.call2) L.push(`    - call 1: \`${JSON.stringify(sm.call1)}\`; call 2: \`${JSON.stringify(sm.call2)}\``);
        if (sm.headline) L.push(`    - call 2 headline: \`${JSON.stringify(sm.headline)}\``);
        if (sm.step3) L.push(`    - Step 3 per person (dollars): ${Object.entries(sm.step3).map(([sd, v]) => `${sd} ${JSON.stringify(v)}`).join('; ')}; scenario ${JSON.stringify(sm.scenario)}`);
        if (sm.boxes) L.push(`    - state boxes: \`${JSON.stringify(sm.boxes)}\`${sm.probes ? `; probes \`${JSON.stringify(sm.probes)}\`` : ''}`);
      }
    }
    const e = R[`engine|${kind}`], r = R[`reference|${kind}`];
    gateNote(`new forms invariant ${kind}`, e ? e.fail : 0, r ? r.fail : 0);
  });
  L.push('', '### Worked cases N1 to N11 (21.11), to the cent', '');
  L.push(...(caseLines.length ? caseLines : ['Not run (--sets without nynew-cases).']), '');
  gateNote('new forms worked cases N1 to N11', caseFail.engine, caseFail.reference);
  const stLines = [];
  const stFail = { engine: 0, reference: 0 };
  Object.entries(NS_CASES).forEach(([label, want]) => {
    const i = scen.findIndex(s => s.label === label && s.set === 'nynew-state-cases');
    if (i < 0) { if (!SET_FILTER || SET_FILTER.some(p => 'nynew-state-cases'.startsWith(p))) { stLines.push(`- ${label}: not generated.`); stFail.engine++; stFail.reference++; } return; }
    const parts = ['engine', 'reference'].map(side => {
      const b1 = side === 'engine' ? eng[i] : ref[i], c = nsCaseCheck(want, SST[side].get(i), b1);
      if (c.bad.length) stFail[side]++;
      return `${side} ${c.n - c.bad.length} of ${c.n} values match${c.bad.length ? `: ${c.bad.join('; ')}` : ''}`;
    });
    stLines.push(`- ${label}: ${parts.join('; ')}.`);
  });
  L.push('### Worked cases N12 to N19 (21.11): IT-2104 lines 1 and 2 and the NJ-W4 letter', '');
  L.push(...(stLines.length ? stLines : ['Not run (--sets without nynew-state-cases).']), '');
  gateNote('new forms worked cases N12 to N19', stFail.engine, stFail.reference);
  json.stateCases = stLines;
  L.push('### Form W-4 Step 3 data (21.3.2), state allowance data (21.3.5, table C of 19.11.2) and the provisional list (18.10.10), engine vs reference', '');
  if (!PRM.length) L.push('Not run (--sets without nynew-).', '');
  PRM.forEach(x => {
    const show = v => (v.missing ? 'missing' : Array.isArray(v.value) ? `${v.value.length} items` : JSON.stringify(v.value));
    L.push(`- PARAMS[${x.path[0]}].${x.path.slice(1).join('.')}: ${x.ok ? `equal (${show(x.e)})` : `DIFFER: engine ${JSON.stringify(x.e)}; reference ${JSON.stringify(x.r)}`}.`);
  });
  if (PRM.length) L.push('');
  const prmBad = PRM.filter(x => !x.ok).length;
  if (prmBad) GATE.push(`new forms data keys (w4Step3, it2104Worksheet, wageChart, tableC, provisionalItems): ${prmBad} of ${PRM.length} differ between the builds`);
  L.push('### Call 2 mismatches (engine vs reference)', '');
  if (!c2m.length) L.push('None.', '');
  else {
    const sm = c2m.slice().sort((a, b) => JSON.stringify(a.input).length - JSON.stringify(b.input).length)[0];
    L.push(`${c2m.length} households. Smallest #${sm.id} (${sm.label}), call 2 input: \`${JSON.stringify(sm.input)}\``);
    L.push(`- engine: \`${JSON.stringify(sm.engine)}\`; reference: \`${JSON.stringify(sm.reference)}\``, '');
    GATE.push(`new forms call 2 comparison: ${c2m.length} of ${V.length} households differ`);
  }
  if (notBuilt) GATE.push(`new forms call 2: ${notBuilt} households without a call 2`);
  console.log(`new forms sets: call 1 agree ${a1}/${n}, call 2 agree ${a2}/${V.length}`);
  return { md: L, summary, json, line: `New forms worked out by the page (sets nynew-*, docs/spec.md section 21): call 1 ${a1} of ${n} and call 2 ${a2} of ${V.length} agree on every key; NY10 (items 1 to 15), Form W-4 Step 3, the state boxes and worked cases N1 to N19 below.` };
}

const SET_FILTER = (() => {
  const a = process.argv.indexOf('--sets');
  if (a < 0) return null;
  const v = process.argv[a + 1];
  if (!v) throw new Error('--sets needs a prefix, e.g. --sets plan-');
  return v.split(',').filter(Boolean);
})();
function optionValue(name) {
  const a = process.argv.indexOf(name);
  if (a < 0) return null;
  const v = process.argv[a + 1];
  if (!v || v.startsWith('--')) throw new Error(`${name} needs a value`);
  return v;
}
const SHARD = (() => {
  const v = optionValue('--shard');
  if (v === null) return null;
  const m = /^(\d+)\/(\d+)$/.exec(v);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > Number(m[2])) throw new Error(`--shard ${v}: expected i/n with 1 <= i <= n, e.g. --shard 1/4`);
  return { i: Number(m[1]), n: Number(m[2]) };
})();
const SHARD_OUT = path.resolve(optionValue('--out') || path.join(DIR, 'shards'));
const ASSEMBLE = optionValue('--assemble') && path.resolve(optionValue('--assemble'));
if (SHARD && ASSEMBLE) throw new Error('--shard and --assemble do not go together');
if (SHARD) shardMain(); else main();
