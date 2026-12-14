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
const { generate, NJ_LOW_T } = require('./gen.js');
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
  for (const f of [__filename, path.join(DIR, '..', '..', 'src', 'engine.js'), path.join(DIR, '..', 'reference', 'ref.py'), REF_RUNNER]) h.update(fs.readFileSync(f));
  h.update(JSON.stringify(SET_FILTER));
  for (const s of scen) h.update(JSON.stringify([s.id, s.set, s.label, s.input]) + '\n');
  return h.digest('hex');
}
// Result namespaces: b reference per scenario, r reference rerun, eb engine per scenario, er engine rerun
// (runEngine without detail), ev engine invariant rerun (engineValues: values or the error line).
let STORE = null;      // --assemble: results read from the shard files
let RECORD = null;     // --shard: engineValues calls made by runInvariants, as [key, result]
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
  return scen.map(s => { const x = runEngine(s.input); if (isHomeSet(s.set) || isPlanSet(s.set)) delete x.detail; return x; });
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
    ['helper invariant 2', planInvariantCases(scen)], ['ny10 reruns', ny10Reruns(scen).map(r => ({ i: r.i, input: r.x }))]]
    .map(([what, V]) => [what, V.filter(v => own(v.i))]);
  // Engine: the scenarios, the engineValues calls runInvariants makes on them (recorded), and the reruns.
  const engGroups = [];
  const eng = baseEngine(mine);
  engGroups.push(['engine', mine.map((s, j) => [`eb:${idx[j]}:${inputKey(s.input)}`, eng[j]])]);
  RECORD = [];
  runInvariants(mine, eng);
  engGroups.push(['engine invariant reruns', RECORD]);
  RECORD = null;
  for (const [what, V] of rerunCases) engGroups.push([`engine ${what}`, V.map(v => [`er:${inputKey(v.input)}`, rerunEngine(v.input)])]);
  // Reference: the scenarios and the reruns.
  const refGroups = [['reference', mine.map((s, j) => ({ key: `b:${idx[j]}:${inputKey(s.input)}`, input: s.input }))],
    ...rerunCases.map(([what, V]) => [`reference ${what}`, V.map(v => ({ key: `r:${inputKey(v.input)}`, input: v.input }))])];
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
    const groups = [...engGroups.map(([w, l]) => [w, l.length]), ...refGroups.map(([w, l]) => [w, l.length])];
    fs.writeSync(fd, JSON.stringify({ format: SHARD_FORMAT, shard: i, of: n, total: scen.length, sets: SET_FILTER, fingerprint: shardFingerprint(scen), groups }) + '\n');
    for (const [what, list] of engGroups) for (let k = 0; k < list.length; k += REF_CHUNK) {
      const part = list.slice(k, k + REF_CHUNK), results = part.map(x => x[1]);
      const data = v8.serialize(results);
      // Proof the file carries the engine's results unchanged (numbers, -0, NaN, undefined, key order, plain objects).
      if (!util.isDeepStrictEqual(v8.deserialize(data), results)) throw new Error(`${what}: results do not survive serialization`);
      chunk('engine', part.map(x => x[0]), data);
    }
    // The reference's output text exactly as it wrote it (detail and trace left out: run.js deletes them unread).
    runReferenceChunks(parts.map(p => p.map(x => x.input)), `shard ${i}/${n}`, { REF_RUNNER_SLIM: '1' }, (k, text) => {
      chunk('ref', parts[k].map(x => x.key), Buffer.from(text, 'utf8'));
    });
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, file);
  console.log(`shard ${i}/${n}: ${[...engGroups, ...refGroups].map(([w, l]) => `${w} ${l.length}`).join(', ')}; wrote ${path.relative(process.cwd(), file)} (${(fs.statSync(file).size / 1e6).toFixed(1)} MB) in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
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
  'fed_regular_tax', 'fed_amt', 'fed_care_credit', 'fed_ctc_nonrefundable', 'fed_actc', 'fed_niit',
  'fed_addl_medicare', 'fed_total_tax', 'fed_withheld', 'fed_balance',
  // totals
  'total_tax', 'effective_rate', 'take_home', 'donation_savings'
];
const DECIMAL_KEYS = new Set(['ny_income_pct', 'nj_nr_income_pct', 'effective_rate']);
// Keys that may be null: ny_income_pct (separate household; any New York home), nj_nr_income_pct (no NJ-1040NR).
const NULLABLE = new Set(['ny_income_pct', 'nj_nr_income_pct']);
const BOOL_KEYS = new Set(['fed_itemizes', 'ny_itemizes', 'nj_uses_property_deduction']);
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
const NEW_WARNING = /^(Unknown home |Spouse [12] has a Yonkers job marked|You have a Yonkers job marked|New York City tax withheld|Yonkers tax withheld|Yonkers earnings tax reduced|New York City 2026 tax is provisional|Yonkers 2026 tax is provisional|Filing separately while living together|spouse [AB] (New York City|Yonkers) withholding was negative)/;
// ruling 6: warning order is not part of the contract, so whole lists compare sorted
const sortedWarnings = x => JSON.stringify((Array.isArray(x.warnings) ? x.warnings : []).map(String).sort());
const newWarnings = x => (Array.isArray(x.warnings) ? x.warnings.filter(w => NEW_WARNING.test(String(w))).map(String).sort() : []);
// Loop rule L1 to L8 (research 27, draft ruling 12) says when to add "the did-not-converge warning" but not its words,
// so each implementation keeps its own wording; the per-household comparison is whether it is present.
const NOT_CONVERGED = { engine: 'Federal / state interaction did not converge.',
  reference: 'state-tax / federal fixed point did not converge' };
const notConverged = (x, side) => Array.isArray(x.warnings) && x.warnings.map(String).includes(NOT_CONVERGED[side]);
const swapAB = k => (k.endsWith('_a') ? k.slice(0, -2) + '_b' : k.endsWith('_b') ? k.slice(0, -2) + '_a' : k);
const baseKey = k => k.replace(/^returns\[\d\]\./, '');
const orderIdx = k => { if (isPlanKey(k)) return ORDER.length + planKeyRank(k); const i = ORDER.indexOf(baseKey(k)); return i < 0 ? -1 : i; };
// Every differing output key: household values, the result's filingStatus, and for separate the per-return values.
function diffKeys(inp, e, r) {
  const st = statusOf(inp);
  const diffs = [];
  for (const k of ORDER) if (!equalVal(k, e.values[k], r.values[k])) diffs.push(k);
  if (st !== 'joint' || e.filingStatus !== undefined || r.filingStatus !== undefined) {
    if (e.filingStatus !== r.filingStatus) diffs.push('filingStatus');
  }
  if (st === 'separate') {
    const er = e.returns, rr = r.returns;
    if (!Array.isArray(er) || er.length !== 2 || !Array.isArray(rr) || rr.length !== 2) diffs.push('returns');
    else for (const j of [0, 1]) {
      if (er[j].spouse !== rr[j].spouse) diffs.push(`returns[${j}].spouse`);
      for (const k of ORDER) if (!equalVal(k, er[j].values[k], rr[j].values[k])) diffs.push(`returns[${j}].${k}`);
    }
  } else if (e.returns !== undefined || r.returns !== undefined) diffs.push('returns');
  if (e.home !== r.home && (e.home !== undefined || homeOf(inp) !== 'NJ' || inp.home !== undefined)) diffs.push('home');
  if (JSON.stringify(newWarnings(e)) !== JSON.stringify(newWarnings(r))) diffs.push('warnings(new)');
  if (notConverged(e, 'engine') !== notConverged(r, 'reference')) diffs.push('warnings(did-not-converge)');
  diffs.push(...planDiffs(e, r));
  return diffs.sort((a, b) => orderIdx(a) - orderIdx(b) || (a.startsWith('returns') ? 1 : 0) - (b.startsWith('returns') ? 1 : 0));
}

// ---------------------------------------------------------------- helpers
function equalVal(k, a, b) {
  if (a === null && b === null) return true;
  if (DECIMAL_KEYS.has(k)) return typeof a === 'number' && typeof b === 'number' && Math.round(a * 1e4) === Math.round(b * 1e4);
  return a === b;
}
function sanity(values, who, separateHousehold, home) {
  const probs = [];
  for (const k of ORDER) {
    if (!(k in values)) { probs.push(`${who}: missing key ${k}`); continue; }
    const v = values[k];
    if (k === 'ny_income_pct' && (separateHousehold || (home && home !== 'NJ'))) { if (v !== null) probs.push(`${who}: ny_income_pct not null (${v}) for a separate household or a New York home`); continue; }
    if (k === 'nj_nr_income_pct' && (separateHousehold || !home || home === 'NJ')) { if (v !== null) probs.push(`${who}: nj_nr_income_pct not null (${v}) for a separate household or a New Jersey home`); continue; }
    if (NULLABLE.has(k) && v === null) continue;
    if (BOOL_KEYS.has(k)) { if (typeof v !== 'boolean') probs.push(`${who}: ${k} not boolean (${v})`); continue; }
    if (typeof v !== 'number' || Number.isNaN(v)) { probs.push(`${who}: ${k} is NaN/non-number (${v})`); continue; }
    if (!Number.isFinite(v)) { probs.push(`${who}: ${k} infinite`); continue; }
    if (DECIMAL_KEYS.has(k)) { if (Math.abs(v * 1e4 - Math.round(v * 1e4)) > 1e-6) probs.push(`${who}: ${k} has more than 4 decimals (${v})`); }
    else if (!Number.isInteger(v)) probs.push(`${who}: ${k} not a whole dollar (${v})`);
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
    if ((st === 'joint' || st === 'unknown') && hm === 'NJ' && !isHomeSet(s.set) && !isPlanSet(s.set)) {
      const hd = diffs.filter(k => ORDER.includes(k));
      if (hd.length) tags = DIAG.classify({ s, input: s.input, e, r, ev: e.values, rv: r.values, diffs: hd, earliest: hd[0] });
    }
    mism.push({ id: s.id, set: s.set, label: s.label, status: st, home: hm, earliest: diffs[0], diffs, tags,
      root: tags[0] || (isPlanSet(s.set) ? `PLAN_${st.toUpperCase()}:${planKeyNorm(baseKey(diffs[0]))}` : hm !== 'NJ' || isHomeSet(s.set) ? `HOME_${hm.toUpperCase()}_${st.toUpperCase()}:${baseKey(diffs[0])}`
        : st === 'joint' ? 'UNCLASSIFIED:' + diffs[0] : `STATUS_${st.toUpperCase()}:${baseKey(diffs[0])}`), input: s.input,
      engine: pick(e, diffs, 'engine'), reference: pick(r, diffs, 'reference') });
  });
  function pick(x, ks, side) {
    const o = {};
    ks.forEach(k => {
      const m = k.match(/^returns\[(\d)\]\.(.+)$/);
      if (m) o[k] = x.returns && x.returns[+m[1]] ? (m[2] === 'spouse' ? x.returns[+m[1]].spouse : x.returns[+m[1]].values[m[2]]) : undefined;
      else if (k === 'filingStatus') o[k] = x.filingStatus;
      else if (k === 'returns') o[k] = Array.isArray(x.returns) ? `${x.returns.length} returns` : x.returns;
      else if (k === 'home') o[k] = x.home;
      else if (k === 'warnings(new)') o[k] = newWarnings(x);
      else if (k === 'warnings(did-not-converge)') o[k] = notConverged(x, side);
      else if (isPlanKey(k)) o[k] = planGet(x, k);
      else o[k] = x.values[k];
    });
    return o;
  }

  // EIC verdicts against the research 09 oracle (per mismatch with fed_eitc differing).
  mism.forEach(m => {
    if (m.diffs.includes('fed_eitc') && statusOf(scen[m.id].input) === 'joint') {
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

  // ---------------------------------------------------------------- write outputs
  const total = scen.length;
  const setCounts = {}; scen.forEach(s => { setCounts[s.set] = (setCounts[s.set] || 0) + 1; });
  const mismSet = new Set(mism.map(m => m.id));
  const setAgree = {}; scen.forEach((s, i) => { if (!mismSet.has(s.id) && !eng[i].error && !ref[i].error) setAgree[s.set] = (setAgree[s.set] || 0) + 1; });
  fs.writeFileSync(outPath('mismatches.json'), JSON.stringify({
    generated: 'node tests/diff/run.js', total, agree, failures,
    groups: groupList.map(g => ({ root: g.root, title: g.diag ? g.diag.title : null, wrong: g.diag ? g.diag.wrong : null, count: g.count, earliestKeys: g.earliestKeys,
      smallest: { id: g.smallest.id, label: g.smallest.label, input: g.smallest.input, engine: g.smallest.engine, reference: g.smallest.reference } })),
    mismatches: mism, invariants: INV.json, statusInvariants: FSI.json, homeInvariants: HI.json, planInvariants: PI.json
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
    const pre = scen.filter(s => !isPlanSet(s.set) && !isHomeSet(s.set) && !isHsaSet(s.set) && !isNjLowSet(s.set) && !isNy10Set(s.set) && !isHfsaSet(s.set) && !isFsSet(s.set) && !isAmtLimitSet(s.set)), preAgree = pre.filter((s, i) => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    const homePre = scen.filter(s => !isPlanSet(s.set) && !isHomeSet(s.set)), homePreAgree = homePre.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    L.push(`Scenarios from before New York homes were added (inputs byte-identical to the previous run): ${homePreAgree} of ${homePre.length} agree.`);
    console.log(`pre-New-York-home agree ${homePreAgree}/${homePre.length}`);
    const fsPre = scen.filter(s => !isPlanSet(s.set) && !isHomeSet(s.set) && !isFsSet(s.set) && !isAmtLimitSet(s.set)), fsPreAgree = fsPre.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    L.push(`Scenarios from before filing statuses were added (married filing jointly, inputs byte-identical to the previous run): ${fsPreAgree} of ${fsPre.length} agree.`);
    console.log(`pre-filing-status (joint) agree ${fsPreAgree}/${fsPre.length}`);
    const hs = scen.filter(s => isHsaSet(s.set)), hsAgree = hs.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    L.push(`Scenarios from before payroll HSA was added (no HSA input): ${preAgree} of ${pre.length} agree. Payroll HSA scenarios: ${hsAgree} of ${hs.length} agree (per year below).`);
    console.log(`pre-HSA scenarios agree ${preAgree}/${pre.length}; HSA scenarios agree ${hsAgree}/${hs.length}`);
    const prior = scen.filter(s => !isPlanSet(s.set) && !isHomeSet(s.set) && !isNjLowSet(s.set) && !isNy10Set(s.set) && !isHfsaSet(s.set) && !isFsSet(s.set) && !isAmtLimitSet(s.set)), priorAgree = prior.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    const low = scen.filter(s => isNjLowSet(s.set)), lowAgree = low.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    const n10 = scen.filter(s => isNy10Set(s.set) && !isHfsaSet(s.set)), n10Agree = n10.filter(s => !mismSet.has(s.id) && !eng[s.id].error && !ref[s.id].error).length;
    L.push(`Scenarios from before the NJ no-tax threshold was added (inputs byte-identical to the previous run): ${priorAgree} of ${prior.length} agree. NJ no-tax threshold scenarios: ${lowAgree} of ${low.length}. NY gift floor option-false scenarios: ${n10Agree} of ${n10.length}.`);
    console.log(`pre-NJ-low agree ${priorAgree}/${prior.length}; NJ-low ${lowAgree}/${low.length}; NY10 ${n10Agree}/${n10.length}`);
  }
  L.push(amtLimitLine(scen, eng, ref, mismSet));
  L.push(planLine(scen, eng, ref, mismSet));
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
      if (eng[i].error || ref[i].error || statusOf(s.input) !== 'joint') return;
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
        if (eng[i].error || ref[i].error || statusOf(s.input) !== 'joint') return;
        const we = DIAG.eicResearch(s.input.year, s.input, eng[i].values), wr = DIAG.eicResearch(s.input.year, s.input, ref[i].values);
        if (we === 0 && wr === 0 && eng[i].values.fed_eitc === 0 && ref[i].values.fed_eitc === 0) return;
        const o = py[s.input.year] = py[s.input.year] || { n: 0, e: 0, r: 0 };
        o.n++; if (eng[i].values.fed_eitc === we) o.e++; if (ref[i].values.fed_eitc === wr) o.r++;
      });
      L.push(`Per year (EIC scenarios / engine matches oracle / reference matches oracle): ${Object.keys(py).sort().map(y => `${y} ${py[y].n}/${py[y].e}/${py[y].r}`).join('; ')}.`); }
    L.push(`Joint households only (the oracle table is the joint column). Scenarios with any EIC on either side or in the oracle: ${n}. Engine matches the oracle in ${eOk}, reference in ${rOk}; both wrong in ${bothBad} (these are invisible to the diff when both sides agree). Oracle: research 09 EIC Table rows (tests/oracle-data), Worksheet A, qualifying child under 19 or student under 24, both spouses 25-64 (spec: Scope and what is not covered).`);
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
      L.push(`- ${k}: ${fs_.length} scenarios. Smallest #${sm.id}: \`${compact(sm.input)}\` -> ${sm.problems.join('; ')}`);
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
  L.push('## New York home invariants (docs/spec.md section 13, home invariants; engine and reference)', '');
  L.push(...HI.md, '');
  L.push('## Engine invariants (joint households)', '');
  L.push(...INV.md);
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
  if (mism.length || failures.length) {
    console.log(`FAILED: ${mism.length} mismatching scenarios, ${failures.length} with crashes, NaN, non-integer amounts or missing keys (see tests/diff/report.md)`);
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
  // No-tax threshold invariants (spec: New Jersey resident rules) on both sides over every scenario with line 29 <= 20,000 (earlier sets included)
  const inv = { n: 0, earlier: 0, eBad: [], rBad: [] };
  const a9ok = v => v.nj_tax_before_credits === 0 && v.nj_coj_credit === 0 && v.nj_property_deduction === 0 &&
    v.nj_uses_property_deduction === false && v.nj_property_credit === 0 &&
    v.nj_taxable_income === Math.max(0, v.nj_gross_income - v.nj_exemptions) &&
    v.nj_total_tax === -(v.nj_eitc + v.nj_ctc + v.nj_care_credit);
  scen.forEach((s, i) => {
    if (isPlanSet(s.set) || eng[i].error || ref[i].error || ref[i].values.nj_gross_income > NJ_LOW_T) return;
    inv.n++; if (!isNjLowSet(s.set) && !isNy10Set(s.set)) inv.earlier++;
    if (!a9ok(eng[i].values)) inv.eBad.push(s.id);
    if (!a9ok(ref[i].values)) inv.rBad.push(s.id);
  });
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
  L.push('', `No-tax threshold invariants (line 29 <= 20,000: line 43 = 0, COJ credit 0, no property deduction or credit, line 42 = max(0, line 29 - exemptions), NJ total = -(NJ EITC + NJ CTC + NJ care credit)) over all ${inv.n} such scenarios (${inv.earlier} from the earlier sets): engine fails ${inv.eBad.length}${inv.eBad.length ? ' (first #' + inv.eBad.slice(0, 5).join(', #') + ')' : ''}, reference fails ${inv.rBad.length}${inv.rBad.length ? ' (first #' + inv.rBad.slice(0, 5).join(', #') + ')' : ''}.`, '');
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
    if (!ok[i] || statusOf(s.input) !== 'joint' || homeOf(s.input) !== 'NJ' || isHomeSet(s.set) || !d0(eng[i])) return;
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
    const y = JSON.parse(JSON.stringify(s.input)); y.year = { 2025: 2026, 2026: 2025 }[s.input.year];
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

  md.push(`Checked on the ${scen.filter((s, i) => ok[i] && statusOf(s.input) === 'joint' && d0(eng[i])).length} joint scenarios the engine computed (single, head of household and separate households have their own invariants above).`, '');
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
  md.push(`6. Year switch (2025 -> 2026, 2026 -> 2025) changes results: identical outputs in ${yearSame.length} scenarios, ${yearSameNonzero.length} of them with gross income > 0${yearSameNonzero.length ? ', e.g. #' + yearSameNonzero[0].id + ' `' + C(yearSameNonzero[0].s.input) + '`' : ''}.`);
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
    if (isPlanSet(s.set)) return;     // helper sets: helper invariant 2 checks the existing outputs instead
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
      note(side, 'sums', ORDER.every(k => SEPARATE_SPECIAL.has(k) || b.values[k] === r0[k] + r1[k]), s.id);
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
    sums: '4. separate: household value = returns[0] + returns[1] (except the section 11 exceptions)',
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
const isPlanSet = set => set.startsWith('plan-');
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
      if (e.error || r.error) return;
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
function planInvariantCases(scen) {
  const V = [];
  scen.forEach((s, i) => {
    if (!isPlanSet(s.set)) return;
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
      if (!isPlanSet(s.set) || s.set === 'plan-none') { note(side, '1', !hasPlan(b), s.id); if (!isPlanSet(s.set)) return; }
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
            note(side, '7', p.direct_payment === p.remaining && p.remaining > 0 && p.balance_after === 0 && p.due_date === PLAN_DUE[year], s.id);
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
    1: '1. no helper input (every scenario outside plan-*, and plan-none): no withholdingPlan key',
    2: '2. helper sets rerun without paystub and withholdingPlan: filingStatus, home, values, returns and warnings identical, and no withholdingPlan key',
    shape: 'shape: warnings each once; every READY return has five tax plans with people',
    3: '3. split sums: sum of share = |remaining| (INCREASE, DECREASE_*; OVER_WITHHELD: that or 0 when nobody can take it)',
    4: '4. increase covers the shortfall: 0 <= extra_total - remaining <= sum of (checks - 1) over people with a share',
    5: '5. decrease never causes owing: remaining <= balance_after <= 0',
    6: '6. whole dollars; extra, Step 3, over per paycheck, extra_total, direct_payment, share, checks 0 or more',
    7: '7. pay directly covers it: direct_payment = remaining > 0, balance_after 0, the year\'s due date',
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
