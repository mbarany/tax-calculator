/*
 * Section 19 (employer withholding per paycheck): seeded calls compared directly between the two builds, and the
 * per-paycheck readings of spec 20.5.1 that run.js uses for invariant NY7.
 * Engine: TaxEngine._internal.*Paycheck. Reference: the module-level *_paycheck functions of tests/reference/ref.py,
 * called by ref_runner.py for inputs { __paycheck__: fn, args }.
 * The "higherSingle" readings (20.5.1: the married Table B with every other step single) have no exported engine
 * function; they are taken from the engine's own nysBaseBig and nyMethod2, read from src/engine.js into a private copy
 * (the file is not changed), exactly as its planNextYear readings call them.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const E = require('../../src/engine.js');
const I = E._internal;

const ENGINE_FILE = path.join(__dirname, '..', '..', 'src', 'engine.js');
let X = null;
function internals() {
  if (X) return X;
  const src = fs.readFileSync(ENGINE_FILE, 'utf8');
  const anchor = 'planNextYear: planNextYear\n    }';
  if (src.split(anchor).length !== 2) throw new Error('paycheck.js: the engine export block changed; update the anchor');
  const patched = src.replace(anchor, 'planNextYear: planNextYear, __nysBaseBig: nysBaseBig, __nyMethod2: nyMethod2, __pcParams: pcParams, __pcRound: pcRound\n    }');
  const box = { module: { exports: {} } };
  vm.runInNewContext(patched, box, { filename: 'engine.js (paycheck.js copy)' });
  const api = box.module.exports._internal;
  for (const k of ['__nysBaseBig', '__nyMethod2', '__pcParams', '__pcRound']) if (typeof api[k] !== 'function') throw new Error(`paycheck.js: engine has no ${k.slice(2)}`);
  X = api;
  return X;
}
const B = x => BigInt(x);
const num = x => Number(x);

// Engine side of one call. Every result is a number or an object of numbers (cents).
function engineCall(fn, a) {
  switch (fn) {
    case 'fed': return I.fedPaycheck(...a);
    case 'nys': return I.nysPaycheck(...a);
    case 'nyc': return I.nycPaycheck(...a);
    case 'yonkersResident': return I.yonkersResidentPaycheck(...a);
    case 'yonkersNonresident': return I.yonkersNonresidentPaycheck(...a);
    case 'nj': return I.njPaycheck(...a);
    case 'njAtNy': return I.njAtNewYorkEmployer(...a);
    case 'wageBase': return I.paycheckWithholdingWages(...a);
    case 'share': return I.paycheckShare(...a);
    case 'nysHigher': {      // (year, w, N, allowances, line3, nyPercent)
      const [year, w, N, al, l3, pct] = a, x = internals();
      const base = x.__nysBaseBig(year, w, N, 'single', al, pct, 'married');
      return { base: num(base), total: num(base + B(l3)) };
    }
    case 'nycHigher': {      // (year, w, N, allowances, line4)
      const [year, w, N, al, l4] = a, x = internals(), C = x.__pcParams(year).nyc;
      const base = x.__nyMethod2(B(w), N, C.tableB.married, C.tableC, C.method2[N], al).base;
      return { base: num(base), total: num(base + B(l4)) };
    }
    case 'yonkersResidentHigher': {   // (year, w, N, allowances, line5)
      const [year, w, N, al, l5] = a, x = internals();
      const sb = x.__nysBaseBig(year, w, N, 'single', al, 10000, 'married');
      const base = x.__pcRound(sb * B(x.__pcParams(year).yonkers.residentRate), B(10000));
      return { stateBase: num(sb), base: num(base), total: num(base + B(l5)) };
    }
    default: throw new Error(`unknown paycheck function ${fn}`);
  }
}
function runEngineCall(c) {
  try { return { value: engineCall(c.fn, c.args) }; } catch (e) { return { error: String(e && e.message || e) }; }
}
const canon = v => (v !== null && typeof v === 'object' ? JSON.stringify(Object.keys(v).sort().map(k => [k, v[k]])) : JSON.stringify(v));

// ---------------------------------------------------------------- seeded calls
function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  f.logc = (lo, hi) => Math.round(Math.exp(Math.log(lo) + f() * (Math.log(hi) - Math.log(lo))));
  return f;
}
const SEED = 20391215;
const YEARS = [2026, 2027];
const NS = [52, 26, 24, 12];
const PER_FN = 40000;
const P = y => E.PARAMS[y].paycheck;
// Pay per paycheck (cents): log-uniform up to 1.5 x the 25,000,000 Method 3 band a year, small, zero, huge, or an edge
// (the edge plus the amount the function subtracts before the table) -1 / 0 / +1 or a few dollars off.
function payNear(R, N, edges, offset) {
  const k = R();
  if (k < 0.4 && edges.length) return Math.max(0, R.pick(edges) + (offset || 0) + R.pick([-1, 0, 1, -1, 0, 1, -R.int(2, 500), R.int(2, 500)]));
  if (k < 0.75) return R.logc(100, Math.ceil(3750000000 / N));
  if (k < 0.9) return R.int(0, 200000);
  if (k < 0.97) return R.pick([0, 1, 2, 99, 100]);
  return R.logc(1e9, 1e12);
}
const money = (R, p, hi) => (R.chance(p) ? 0 : R.chance(0.5) ? R.int(1, hi / 100) * 100 : R.int(1, hi));
const allowances = R => (R.chance(0.35) ? 0 : R.chance(0.85) ? R.int(1, 10) : R.chance(0.8) ? R.int(11, 40) : 99);
const pct = R => (R.chance(0.55) ? 10000 : R.pick([0, 1, 9999, 5000, R.int(0, 10000), R.int(0, 10000)]));
function nyEdges(y, st, N, tableB) {
  const S = P(y).nys;
  return [...S.method2[st][N].map(r => r[0]), S.method3Start[st][N], Math.floor(S.method3Threshold[st] / N), Math.ceil(S.method3Threshold[st] / N),
    ...S.method3Rates.map(r => Math.ceil(r[0] / N))].map(e => e + S.tableB[tableB || st][N]);
}
function calls() {
  const R = rng(SEED), out = [];
  const add = (fn, args) => out.push({ fn, args });
  for (let k = 0; k < PER_FN; k++) {   // federal: both readings (roundToDollar false and true) of each case
    const y = YEARS[k % 2], N = R.pick(NS), st = R.pick(['joint', 'single', 'hoh']), box = R.chance(0.35);
    const s3 = money(R, 0.6, 1200000), s4b = money(R, 0.7, 5000000), s4c = money(R, 0.6, 90000);
    let s4a = money(R, 0.7, 5000000);
    const F = P(y).fed, line1h = s4b + (box ? 0 : F.line1g[st]);
    let w;
    if (R.chance(0.45)) {     // line 1i on a row edge: w = floor((A + 1h) / N), Step 4(a) makes up the rest -1 / 0 / +1
      const A = R.pick(F.tables[st][box ? 'checkbox' : 'standard']).map(Number)[0];
      w = Math.floor((A + line1h) / N);
      const d = A + line1h - w * N + R.pick([-1, 0, 1]);
      if (d >= 0) s4a = d;
    } else w = payNear(R, N, [], 0);
    for (const rd of [false, true]) add('fed', [y, w, N, st, box, s3, s4a, s4b, s4c, rd]);
  }
  for (let k = 0; k < PER_FN; k++) {   // New York State; with the higher-single reading on a second draw
    const y = YEARS[k % 2], N = R.pick(NS), st = R.pick(['single', 'married']), al = allowances(R), l3 = money(R, 0.6, 50000);
    const C = P(y).nys.tableC[N], p = pct(R);
    const w = payNear(R, N, nyEdges(y, st, N), al * C);
    add('nys', [y, p === 10000 ? w : Math.round(w * 10000 / Math.max(1, p)), N, st, al, l3, p]);
    const wh = payNear(R, N, nyEdges(y, 'single', N, 'married'), al * C);
    add('nysHigher', [y, wh, N, al, money(R, 0.6, 50000), pct(R)]);
  }
  for (let k = 0; k < PER_FN; k++) {   // New York City and its higher-single reading
    const y = YEARS[k % 2], N = R.pick(NS), st = R.pick(['single', 'married']), al = allowances(R);
    const C = P(y).nyc, e = C.method2[N].map(r => r[0]);
    add('nyc', [y, payNear(R, N, e.map(x => x + C.tableB[st][N]), al * C.tableC[N]), N, st, al, money(R, 0.6, 40000)]);
    add('nycHigher', [y, payNear(R, N, e.map(x => x + C.tableB.married[N]), al * C.tableC[N]), N, al, money(R, 0.6, 40000)]);
  }
  for (let k = 0; k < PER_FN; k++) {   // Yonkers resident and its higher-single reading
    const y = YEARS[k % 2], N = R.pick(NS), st = R.pick(['single', 'married']), al = allowances(R), C = P(y).nys.tableC[N];
    add('yonkersResident', [y, payNear(R, N, nyEdges(y, st, N), al * C), N, st, al, money(R, 0.6, 20000)]);
    add('yonkersResidentHigher', [y, payNear(R, N, nyEdges(y, 'single', N, 'married'), al * C), N, al, money(R, 0.6, 20000)]);
  }
  for (let k = 0; k < PER_FN; k++) {   // Yonkers nonresident (Method 7)
    const y = YEARS[k % 2], N = R.pick(NS), p = pct(R);
    const v = payNear(R, N, P(y).yonkers.nonresidentLines[N].map(r => r[0]), 0);
    add('yonkersNonresident', [p === 10000 || R.chance(0.5) ? v : Math.round(v * 10000 / Math.max(1, p)), N, p, y]);
  }
  for (let k = 0; k < PER_FN; k++) {   // New Jersey, every rate letter
    const y = YEARS[k % 2], N = R.pick(NS), rate = R.pick(['A', 'B', 'C', 'D', 'E']), al = allowances(R) % 12;
    const J = P(y).nj;
    add('nj', [payNear(R, N, J.rates[rate][N].map(r => r[0]), al * J.allowance[N]), N, rate, al, money(R, 0.6, 30000), y]);
  }
  for (let k = 0; k < PER_FN; k++) {   // 19.10: New Jersey tax at a New York employer
    const nj = R.chance(0.1) ? 0 : R.logc(1, 2000000);
    const nys = Math.max(0, nj + R.pick([0, -1, 1, -R.int(2, 5000), R.int(2, 5000), -nj]));
    add('njAtNy', [nj, nys, nys + money(R, 0.5, 300000)]);
  }
  for (let k = 0; k < PER_FN; k++) {   // 19.3 wage base and per-paycheck share
    const g = R.chance(0.05) ? 0 : R.logc(1, 5e8);
    const part = () => (R.chance(0.5) ? 0 : R.int(0, Math.ceil(g * R.pick([0.05, 0.2, 0.6, 1.2]))));
    add('wageBase', [g, part(), part(), part(), part(), part()]);
    add('share', [R.chance(0.05) ? 0 : R.logc(1, 1e12), R.chance(0.7) ? R.pick([12, 24, 26, 27, 52, 53]) : R.int(1, 366)]);
  }
  return out;
}

// ---------------------------------------------------------------- 20.5.1 readings for NY7 (engine functions; section 19 is
// compared above, so these stand for both builds)
const rhu = (n, d) => (2n * n + d) / (2n * d);
// p: { year, home, ws, ykw, S, k, h, f, s, d (cents), P, N, form: cleaned forms, role: 'R'|'O' }
function readings(j, p) {
  if (p.role === 'O') return [0n];
  const Pb = B(p.P);
  const g = rhu(B(p.S), Pb), sp = a => rhu(B(a), Pb);
  const k = sp(p.k), h = sp(p.h), f = sp(p.f), s = sp(p.s), d = sp(p.d);
  const max0 = x => (x > 0n ? x : 0n);
  const wFed = max0(g - k - h - f - s - d), wNj = max0(g - k), w = num(wFed), y = p.year, N = p.N;
  if (j === 'fed') {
    const W = p.form.w4;
    return [false, true].map(rd => B(I.fedPaycheck(y, w, N, W.status, W.step2, W.step3, W.step4a, W.step4b, W.step4c, rd)));
  }
  if (j === 'nj') {
    const J = p.form.njw4, rt = J.rate !== null ? J.rate : (J.filingBox === 1 || J.filingBox === 3 ? 'A' : 'B');
    const out = [B(I.njPaycheck(num(wNj), N, rt, J.line4, J.line5, y).total)];
    if (h + f + s + d > 0n) out.push(B(I.njPaycheck(num(max0(wNj - h - f - s - d)), N, rt, J.line4, J.line5, y).total));
    return out;
  }
  const T = p.form.it2104, st = T.status === 'married' ? 'married' : 'single', hi = T.status === 'higherSingle';
  const one = (fn, args) => B(engineCall(fn, args).total);
  if (j === 'ny') {
    const pc = p.home === 'NJ' ? T.nyPercent : 10000;
    const out = [one('nys', [y, w, N, st, T.line1, T.line3, pc])];
    if (hi) out.push(one('nysHigher', [y, w, N, T.line1, T.line3, pc]));
    return out;
  }
  if (j === 'nyc') {
    const out = [one('nyc', [y, w, N, st, T.line2, T.line4])];
    if (hi) out.push(one('nycHigher', [y, w, N, T.line2, T.line4]));
    return out;
  }
  if (p.home === 'Yonkers') {
    const out = [one('yonkersResident', [y, w, N, st, T.line1, T.line5])];
    if (hi) out.push(one('yonkersResidentHigher', [y, w, N, T.line1, T.line5]));
    return out;
  }
  return [B(I.yonkersNonresidentPaycheck(w, N, T.yonkersPercent, y))];
}
function wFedOf(p) {
  const Pb = B(p.P), sp = a => rhu(B(a), Pb);
  const x = sp(p.S) - sp(p.k) - sp(p.h) - sp(p.f) - sp(p.s) - sp(p.d);
  return x > 0n ? x : 0n;
}

module.exports = { calls, runEngineCall, canon, readings, wFedOf, ENGINE_FILE, PER_FN };
