#!/usr/bin/env node
/*
 * Deterministic scenario generator for the differential harness.
 * Usage: node tests/diff/gen.js [out.json]   (default: tests/diff/scenarios.json, a JSON array of
 * contract inputs, plus scenarios.labels.json). Exports generate() -> [{id, set, label, input}].
 * The boundary solver steers its knob with the engine, so pins are exact for the engine version
 * present at generation time; grid and fuzz depend only on the seed.
 *
 * Three sets:
 *  - boundary: every threshold in research 01..08 at T-1, T, T+1 dollars, each year. The
 *    household's knob (usually spouse A salary) is solved with the engine so that the
 *    relevant quantity (taxable income, AGI, NY AGI, NJ line 42, ...) lands on the target.
 *  - grid: structured grid, sampled to ~6,000.
 *  - fuzz: 6,000 random households with odd amounts, zeros and extremes.
 * Later rule additions (HSA, NJ no-tax threshold, NY 2026 gifts, health FSA, filing statuses, AMT and the 2026
 * itemized limitation, homes, the withholding helper, extra Social Security) each append their own sets with their own
 * seed, so earlier scenarios stay byte-identical. Tax years: 2025 and 2026 (2024 support was dropped; the random
 * draws the 2024 scenarios used are skipped with R.skip so every 2025/2026 scenario is unchanged).
 */
'use strict';
const path = require('path');
const fs = require('fs');
const E = require('../../src/engine.js');
const P = E.PARAMS;

const params = year => P[year];
const K401_LIMIT = { 2025: 23500, 2026: 24500, 2027: 25500 };     // 2027: spec 18.10.3 limits.k401

// ---------------------------------------------------------------- PRNG (mulberry32)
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
  f.odd = (lo, hi) => Math.round((lo + f() * (hi - lo)) * 100) / 100;      // cents, never round
  f.logu = (lo, hi) => Math.round(Math.exp(Math.log(lo) + f() * (Math.log(hi) - Math.log(lo))) * 100) / 100;
  f.skip = n => { a = (a + Math.imul(n, 0x6D2B79F5)) >>> 0; };   // advance n draws without producing them
  return f;
}

// ---------------------------------------------------------------- builders
function spouse(ws, salary, extra) {
  return Object.assign({ workState: ws, salary: salary, k401: 0, healthPremiums: 0,
    withheld: { fed: null, ny: null, nj: null } }, extra || {});
}
function base(year, o) {
  const inp = {
    year, spouses: [spouse('NJ', 0), spouse('none', 0)], dcfsa: { amount: 0, spouse: 0 }, dependents: [],
    childcare: 0, interest: 0, ordDividends: 0, qualDividends: 0, stGains: 0, ltGains: 0,
    donations: 0, propertyTax: 0, mortgageInterest: 0,
    options: { ny2026CharityUsesFederalFloor: true, niitStateTaxAllocation: 'prorate' }
  };
  return Object.assign(inp, o || {});
}
const kid = (age, student) => ({ age, student: !!student });
const clone = x => JSON.parse(JSON.stringify(x));

// ---------------------------------------------------------------- quantity accessors
const Q = {
  fedTI: r => r.values.fed_taxable_income,
  agi: r => r.values.fed_agi,
  fedWages: r => r.values.fed_wages,
  amti: r => r.detail.federal.form6251[4],
  salt5d: r => r.detail.federal.scheduleA['5d'],
  itemMinusStd: r => r.values.fed_itemized_total - r.values.fed_std_deduction,
  medWages: r => r.detail.federal.form8959[1],
  ssWagesA: r => Math.round(r.detail.wages[0].ssMedicareWages),
  salaryA: r => r.detail.wages[0].salary,
  nyTI: r => r.values.ny_taxable_income,
  nyAGI: r => r.values.ny_federal_agi,
  njTI: r => r.values.nj_taxable_income,
  njGross: r => r.values.nj_gross_income,
  eicInv: r => r.detail.federal.eic.investmentIncome
};

// Knob setters: mutate input to set knob value x.
const K = {
  salA: (inp, x) => { inp.spouses[0].salary = x; },
  salB: (inp, x) => { inp.spouses[1].salary = x; },
  interest: (inp, x) => { inp.interest = x; },
  mortgage: (inp, x) => { inp.mortgageInterest = x; },
  property: (inp, x) => { inp.propertyTax = x; },
  donations: (inp, x) => { inp.donations = x; }
};

// Find integer knob x with q(x) == target (q assumed non-decreasing in x). Returns {x, exact}.
function solve(tmpl, knob, q, target, x0) {
  // The engine only steers the knob; if it throws or its detail shape changes, keep the initial guess.
  const evalAt = x => { try { const i = clone(tmpl); K[knob](i, x); const v = q(E.computeTaxes(i)); return typeof v === 'number' ? v : NaN; } catch (e) { return NaN; } };
  let x = Math.max(0, Math.round(x0 != null ? x0 : target));
  let lo = null, hi = null;
  for (let it = 0; it < 40; it++) {
    const v = evalAt(x);
    if (Number.isNaN(v)) return { x, exact: false };
    if (v === target) return { x, exact: true };
    if (v < target) lo = lo === null ? x : Math.max(lo, x); else hi = hi === null ? x : Math.min(hi, x);
    if (lo !== null && hi !== null) break;
    let step = target - v;
    if (Math.abs(step) < 1) step = Math.sign(step);
    x = Math.max(0, Math.round(x + step));
    if (x === 0 && v > target) return { x: 0, exact: false };
  }
  if (lo === null || hi === null) return { x, exact: false };
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    const v = evalAt(mid);
    if (Number.isNaN(v)) return { x: lo, exact: false };
    if (v === target) return { x: mid, exact: true };
    if (v < target) lo = mid; else hi = mid;
  }
  return { x: lo, exact: evalAt(lo) === target };
}

// ---------------------------------------------------------------- boundary set
function boundary(years) {
  const out = [];
  function pin(label, tmpl, knob, q, T, x0) {
    for (const d of [-1, 0, 1]) {
      const s = solve(tmpl, knob, q, T + d, x0 != null ? x0 + d : null);
      const inp = clone(tmpl); K[knob](inp, s.x);
      out.push({ set: 'boundary', label: `${label} ${d < 0 ? 'T-1' : d > 0 ? 'T+1' : 'T'} (target ${T + d}${s.exact ? '' : ', approx'})`, input: inp });
    }
  }
  for (const year of years || [2025, 2026]) {
    const F = params(year).fed, PR = params(year).payroll, N = params(year).ny, J = params(year).nj;
    const njSingle = () => base(year);
    const nyNj = (b) => base(year, { spouses: [spouse('NY', 0), spouse('NJ', b == null ? 60000 : b)] });
    const nySingle = () => base(year, { spouses: [spouse('NY', 0), spouse('none', 0)] });
    const std = F.stdDeduction;

    // Federal bracket edges and the tax table limit (taxable income).
    for (const b of F.brackets.slice(1)) {
      pin(`${year} fed bracket edge ${b.over} (NJ single earner)`, njSingle(), 'salA', Q.fedTI, b.over, b.over + std);
      { const bs = b.over < 60000 ? 10000 : 60000; pin(`${year} fed bracket edge ${b.over} (NY+NJ)`, nyNj(bs), 'salA', Q.fedTI, b.over, b.over + std - bs); }
    }
    pin(`${year} fed tax table limit 100000`, njSingle(), 'salA', Q.fedTI, F.tableLimit, F.tableLimit + std);
    pin(`${year} fed tax table limit 100000 (NY)`, nySingle(), 'salA', Q.fedTI, F.tableLimit, F.tableLimit + std);

    // Capital gain 0/15/20 thresholds: taxable income with long-term gains and qualified dividends stacked on top.
    for (const T of [F.qdcgt.zeroMax, F.qdcgt.fifteenMax]) {
      const t = njSingle(); t.ltGains = 40000; t.qualDividends = 5000; t.ordDividends = 6000;
      pin(`${year} QDCGT threshold ${T} (taxable income)`, t, 'salA', Q.fedTI, T, T + std - 46000);
      const t2 = njSingle(); t2.ltGains = Math.round(T * 0.6); t2.spouses[0].salary = 0;
      pin(`${year} QDCGT threshold ${T} (gains-only household, knob=interest)`, t2, 'interest', Q.fedTI, T, 0);
    }
    // Ordinary income exactly at the 0% max, gains entirely above.
    { const t = njSingle(); t.ltGains = 20000;
      pin(`${year} QDCGT ordinary income at 0% max`, t, 'salA', r => r.values.fed_taxable_income - 20000, F.qdcgt.zeroMax, F.qdcgt.zeroMax + std); }

    // Standard vs itemized crossover (itemized - standard = 0). Knob: mortgage interest.
    { const t = njSingle(); t.spouses[0].salary = 150000; t.propertyTax = 9000;
      pin(`${year} std/itemized crossover (NJ, property 9000)`, t, 'mortgage', Q.itemMinusStd, 0, 15000); }
    { const t = nyNj(30000); t.spouses[0].salary = 90000; t.propertyTax = 4000; t.donations = 3000;
      pin(`${year} std/itemized crossover (NY+NJ, donations 3000)`, t, 'mortgage', Q.itemMinusStd, 0, 5000); }

    // SALT cap: Schedule A line 5d at the cap (knob property tax), AGI under the phase-down.
    { const t = njSingle(); t.spouses[0].salary = 200000; t.mortgageInterest = 20000;
      pin(`${year} SALT cap ${F.saltCap} (line 5d)`, t, 'property', Q.salt5d, F.saltCap, 30000); }
    { const t = njSingle(); t.spouses[0].salary = 40000; t.mortgageInterest = 30000;
      pin(`${year} SALT floor ${F.saltFloor} (line 5d)`, t, 'property', Q.salt5d, F.saltFloor, 9000); }
    // SALT phase-down start and floor (AGI), property tax 30000 so line 5d is above the cap.
    for (const T of [F.saltThreshold, F.saltThreshold + Math.round((F.saltCap - F.saltFloor) / F.saltPhaseRate)]) {
      const t = njSingle(); t.propertyTax = 30000; t.mortgageInterest = 25000;
      pin(`${year} SALT phase-down AGI ${T}`, t, 'salA', Q.agi, T, T);
      const t2 = nyNj(); t2.propertyTax = 30000; t2.mortgageInterest = 25000;
      pin(`${year} SALT phase-down AGI ${T} (NY+NJ)`, t2, 'salA', Q.agi, T, T - 60000);
    }

    // Charity: 2026 0.5% floor (donations = 0.5% AGI) and $2,000 non-itemizer amount.
    { const t = njSingle(); t.spouses[0].salary = 300000; t.mortgageInterest = 40000; t.propertyTax = 12000;
      const agi = 300000;
      for (const d of [-1, 0, 1]) { const i = clone(t); i.donations = agi * 0.005 + d;
        out.push({ set: 'boundary', label: `${year} charity 0.5% floor donations=${i.donations} (AGI 300000, itemizer)`, input: i }); } }
    for (const dn of [1999, 2000, 2001]) {
      const i = njSingle(); i.spouses[0].salary = 90000; i.donations = dn;
      out.push({ set: 'boundary', label: `${year} non-itemizer charity donations=${dn}`, input: i });
      const i2 = nyNj(); i2.spouses[0].salary = 120000; i2.donations = dn;
      out.push({ set: 'boundary', label: `${year} non-itemizer charity donations=${dn} (NY+NJ)`, input: i2 });
    }
    // 2026 top-bracket itemized reduction start (AGI 768,700), itemizing household.
    { const t = njSingle(); t.mortgageInterest = 60000; t.propertyTax = 15000; t.donations = 20000;
      pin(`${year} itemized reduction start AGI 768700`, t, 'salA', Q.agi, 768700, 768700);
      pin(`${year} itemized reduction start taxable income 768700`, t, 'salA', Q.fedTI, 768700, 850000); }

    // Child tax credit phaseout: 400,000 and each $1,000 step (two kids, one other dependent).
    { const t = njSingle(); t.dependents = [kid(4), kid(10), kid(19, true)];
      for (let k = 0; k <= 10; k++) pin(`${year} CTC phaseout AGI ${400000 + k * 1000}`, t, 'salA', Q.agi, 400000 + k * 1000, 400000 + k * 1000);
      // phaseout end: 2 x CTC + 500 ODC gone at 5% per $1,000 (list kept as generated before)
      for (const T of [497000, 498000, 499000, 500000]) pin(`${year} CTC phaseout end AGI ${T}`, t, 'salA', Q.agi, T, T); }
    { const t = nyNj(); t.dependents = [kid(16)];
      pin(`${year} CTC phaseout AGI 400000 (NY+NJ, 1 kid)`, t, 'salA', Q.agi, 400000, 340000); }

    // Refundable child credit: earned income $2,500 floor; line 20 = line 17 crossover; 3+ kids (Part II-B).
    for (const nk of [1, 2, 3]) {
      const t = njSingle(); t.dependents = Array.from({ length: nk }, (_, i) => kid(3 + i * 3));
      pin(`${year} ACTC earned floor 2500 (${nk} kids)`, t, 'salA', Q.fedWages, F.actcEarnedFloor, F.actcEarnedFloor);
      const T = F.actcEarnedFloor + Math.round(F.actcMaxPerChild * nk / F.actcEarnedRate);
      pin(`${year} ACTC line20=line17 earned ${T} (${nk} kids)`, t, 'salA', Q.fedWages, T, T);
    }

    // EITC: earned amount, phaseout start, completed phaseout, investment income limit.
    for (let n = 0; n <= 3; n++) {
      const t = njSingle(); t.dependents = Array.from({ length: n }, (_, i) => kid(2 + i * 4));
      for (const T of [F.eic.earnedAmount[n], F.eic.phaseoutStart[n], F.eic.phaseoutEnd[n]])
        pin(`${year} EITC ${n} kids earned ${T}`, t, 'salA', Q.fedWages, T, T);
      const t2 = clone(t); t2.spouses[0].salary = 15000;
      pin(`${year} EITC ${n} kids investment limit ${F.eic.investmentLimit}`, t2, 'interest', Q.eicInv, F.eic.investmentLimit, F.eic.investmentLimit);
    }

    // Child care credit rate steps: AGI at 15,000 + 2,000k (k=0..15) and 2026 150,000 + 4,000k.
    { const t = base(year, { spouses: [spouse('NJ', 0), spouse('NJ', 12000)], dependents: [kid(5), kid(8)], childcare: 9000 });
      for (let k = 0; k <= 15; k++) { const T = 15000 + 2000 * k; pin(`${year} care rate step AGI ${T}`, t, 'salA', Q.agi, T, T - 12000); }
      if (year === 2026) for (let k = 0; k <= 15; k++) { const T = 150000 + 4000 * k; pin(`${year} care rate step 2 AGI ${T}`, t, 'salA', Q.agi, T, T - 12000); }
      const t2 = clone(t); t2.spouses[1].workState = 'NY'; t2.dcfsa = { amount: 2000, spouse: 1 };
      for (const T of [15000, 43000, 45000]) pin(`${year} care rate step AGI ${T} (NY spouse, DCFSA)`, t2, 'salA', Q.agi, T, T - 10000);
    }

    // AMT exemption phaseout start and end (AMTI).
    { const t = njSingle(); t.propertyTax = 20000; t.mortgageInterest = 30000;
      const s = F.amt.phaseoutStart, e = s + F.amt.exemption / F.amt.phaseoutRate;
      pin(`${year} AMT exemption phaseout start AMTI ${s}`, t, 'salA', Q.amti, s, s);
      pin(`${year} AMT exemption phaseout end AMTI ${e}`, t, 'salA', Q.amti, e, e);
      const t2 = njSingle(); t2.ltGains = 300000; t2.qualDividends = 50000; t2.ordDividends = 50000;
      pin(`${year} AMT exemption phaseout start AMTI ${s} (gains)`, t2, 'salA', Q.amti, s, s - 350000); }
    { const t = njSingle(); t.propertyTax = 25000;
      pin(`${year} AMT 26/28 breakpoint`, t, 'salA', r => r.detail.federal.form6251[6], F.amt.breakpoint, F.amt.breakpoint + F.amt.exemption); }

    // NIIT $250,000 (AGI with investment income), Additional Medicare.
    { const t = njSingle(); t.interest = 20000; t.ordDividends = 10000; t.qualDividends = 8000; t.ltGains = 15000;
      pin(`${year} NIIT AGI 250000`, t, 'salA', Q.agi, F.niitThreshold, F.niitThreshold - 45000);
      const t2 = nyNj(); t2.interest = 20000; t2.propertyTax = 15000; t2.mortgageInterest = 30000;
      pin(`${year} NIIT AGI 250000 (NY+NJ itemizer)`, t2, 'salA', Q.agi, F.niitThreshold, F.niitThreshold - 80000); }
    { const t = base(year, { spouses: [spouse('NJ', 0), spouse('NY', 100000)] });
      pin(`${year} Addl Medicare joint 250000`, t, 'salA', Q.medWages, F.addlMedicareThreshold, 150000);
      const t2 = njSingle();
      pin(`${year} Addl Medicare per-person 200000`, t2, 'salA', Q.ssWagesA, F.addlMedicareWithholdThreshold, 200000);
      const t3 = base(year, { spouses: [spouse('NY', 0, { healthPremiums: 4000 }), spouse('NJ', 210000)] });
      pin(`${year} Addl Medicare per-person 200000 (health premiums, both)`, t3, 'salA', Q.ssWagesA, F.addlMedicareWithholdThreshold, 204000); }

    // Payroll wage bases (salary).
    { const pins = [['SS wage base', 'NJ', PR.ssBase], ['NJ UI base', 'NJ', PR.njUiBase], ['NJ TDI/FLI base', 'NJ', PR.njTdiFliBase],
                    ['NY DBL max', 'NY', Math.round(PR.nyDblAnnualMax / PR.nyDblRate)], ['NY PFL max', 'NY', Math.round(PR.nyPflMax / PR.nyPflRate)]];
      for (const [nm, ws, T] of pins) {
        const t = base(year, { spouses: [spouse(ws, 0), spouse('none', 0)] });
        pin(`${year} ${nm} salary ${T}`, t, 'salA', Q.salaryA, T, T);
        const t2 = base(year, { spouses: [spouse(ws, 0, { healthPremiums: 3000, k401: 10000 }), spouse('NJ', 50000)] });
        pin(`${year} ${nm} salary ${T} (with pre-tax)`, t2, 'salA', Q.salaryA, T, T);
      } }

    // NY: $65,000 table limit; each bracket edge (NY taxable income); $107,650 and worksheet edges (NY AGI).
    pin(`${year} NY table limit 65000`, nySingle(), 'salA', Q.nyTI, N.tableTiLimit, N.tableTiLimit + N.stdDeduction);
    pin(`${year} NY table limit 65000 (NY+NJ)`, nyNj(), 'salA', Q.nyTI, N.tableTiLimit, N.tableTiLimit + N.stdDeduction - 60000);
    for (const b of N.schedule.slice(1)) {
      if (b.over > 30000000) continue;
      pin(`${year} NY bracket edge TI ${b.over}`, nySingle(), 'salA', Q.nyTI, b.over, b.over + N.stdDeduction);
      { const t = nySingle(); t.dependents = [kid(4), kid(9)];
        pin(`${year} NY bracket edge TI ${b.over} (2 deps)`, t, 'salA', Q.nyTI, b.over, b.over + N.stdDeduction + 2000); }
    }
    const nyAgiEdges = [N.worksheetAgi, N.ws1.stop, N.ws6Agi];
    N.wsHigh.forEach(w => { nyAgiEdges.push(w.agiOver, w.agiOver + N.phaseInWidth); });
    for (const T of nyAgiEdges) {
      pin(`${year} NY AGI worksheet edge ${T}`, nySingle(), 'salA', Q.nyAGI, T, T);
      const t = nyNj(); t.interest = 5000;
      pin(`${year} NY AGI worksheet edge ${T} (NY+NJ)`, t, 'salA', Q.nyAGI, T, T - 65000);
    }
    // NY worksheet 1 taxable income upper edge 161,550 with NY AGI in the 1st worksheet band.
    { const t = nySingle(); t.mortgageInterest = 40000; t.propertyTax = 15000;
      pin(`${year} NY worksheet1 TI max 161550`, t, 'salA', Q.nyTI, N.ws1.tiMax, N.ws1.tiMax + 60000); }
    // NY itemized limits (NY AGI), itemizing household.
    for (const T of [100000, 200000, 475000, 525000, 1000000, 10000000]) {
      const t = nySingle(); t.propertyTax = 14000; t.mortgageInterest = 35000; t.donations = 12000;
      pin(`${year} NY itemized limit NY AGI ${T}`, t, 'salA', Q.nyAGI, T, T);
    }
    // IT-196 federal AGI Pease threshold 408,850.
    { const t = nySingle(); t.propertyTax = 14000; t.mortgageInterest = 35000; t.donations = 12000;
      pin(`${year} NY IT-196 line 40 threshold AGI ${N.itemized.peaseThreshold}`, t, 'salA', Q.nyAGI, N.itemized.peaseThreshold, N.itemized.peaseThreshold); }
    // Household credit: federal AGI at each table-row limit (household of 2 and 4).
    for (const row of N.householdCredit) {
      pin(`${year} NY household credit FAGI ${row.upTo}`, nySingle(), 'salA', Q.agi, row.upTo, row.upTo);
      const t = nySingle(); t.dependents = [kid(3), kid(7)];
      pin(`${year} NY household credit FAGI ${row.upTo} (4 people)`, t, 'salA', Q.agi, row.upTo, row.upTo);
    }
    // NY child care credit decimal anchors (IT-216 NY AGI bands; open to nonresidents in 2025).
    if (year === 2025) for (const T of [25000, 40000, 50000, 55000, 60000, 65000, 150000]) {
      const t = base(year, { spouses: [spouse('NY', 0), spouse('NJ', 10000)], dependents: [kid(4)], childcare: 5000 });
      pin(`${year} NY care decimal NY AGI ${T}`, t, 'salA', Q.nyAGI, T, T - 10000);
    }

    // NJ: bracket edges, $100,000 table limit (NJ taxable income line 42).
    for (const b of J.schedule.slice(1)) {
      pin(`${year} NJ bracket edge ${b.over}`, njSingle(), 'salA', Q.njTI, b.over, b.over + 2000);
      const bs = b.over < 60000 ? 8000 : 60000; const t = nyNj(bs); t.propertyTax = 9000;
      pin(`${year} NJ bracket edge ${b.over} (NY+NJ, property tax)`, t, 'salA', Q.njTI, b.over, b.over - bs + 10000);
    }
    pin(`${year} NJ table limit 100000`, njSingle(), 'salA', Q.njTI, J.tableLimit, J.tableLimit + 2000);
    pin(`${year} NJ table limit 100000 (NY+NJ)`, nyNj(), 'salA', Q.njTI, J.tableLimit, J.tableLimit - 58000);
    // NJ child tax credit tiers and care credit tiers (line 42).
    for (const tier of J.ctcTiers) {
      const t = njSingle(); t.dependents = [kid(2), kid(5)];
      pin(`${year} NJ CTC tier line42 ${tier.upTo}`, t, 'salA', Q.njTI, tier.upTo, tier.upTo + 5000);
    }
    for (const tier of J.careTiers) {
      const t = base(year, { spouses: [spouse('NJ', 0), spouse('NJ', 15000)], dependents: [kid(3)], childcare: 4000 });
      pin(`${year} NJ care tier line42 ${tier.upTo}`, t, 'salA', Q.njTI, tier.upTo, tier.upTo - 10000);
      const t2 = base(year, { spouses: [spouse('NY', 0), spouse('NJ', 15000)], dependents: [kid(3)], childcare: 4000 });
      pin(`${year} NJ care tier line42 ${tier.upTo} (NY spouse)`, t2, 'salA', Q.njTI, tier.upTo, tier.upTo - 10000);
    }
    // NJ property tax eligibility: NJ gross income at $20,000.
    { const t = njSingle(); t.propertyTax = 5000;
      pin(`${year} NJ property tax eligibility gross 20000`, t, 'salA', Q.njGross, J.filingThreshold, J.filingThreshold);
      const t2 = base(year, { spouses: [spouse('NY', 0), spouse('none', 0)], propertyTax: 5000 });
      pin(`${year} NJ property tax eligibility gross 20000 (NY worker)`, t2, 'salA', Q.njGross, J.filingThreshold, J.filingThreshold); }
    // NJ property tax deduction cap 15,000.
    for (const pt of [14999, 15000, 15001]) {
      const i = nyNj(); i.spouses[0].salary = 150000; i.propertyTax = pt;
      out.push({ set: 'boundary', label: `${year} NJ property tax deduction cap propertyTax=${pt}`, input: i });
    }
  }
  return out;
}

// ---------------------------------------------------------------- structured grid
function grid(R, target, years) {
  const salaries = [];
  for (let i = 0; i < 25; i++) salaries.push(Math.round(20000 * Math.pow(3000000 / 20000, i / 24) / 100) * 100);
  const splits = [[1, 0], [0.7, 0.3], [0.5, 0.5]];
  const states = [['NY', 'NY'], ['NY', 'NJ'], ['NJ', 'NY'], ['NY', 'none'], ['NJ', 'NJ'], ['NJ', 'none']];
  const ages = [[1, false], [5, false], [6, false], [12, false], [13, false], [16, false], [17, false], [20, true], [30, false]];
  const donations = [0, 500, 2000, 10000, 100000];
  const out = [];
  const seen = new Set();
  let guard = 0;
  while (out.length < target && guard++ < target * 20) {
    const year = R.pick(years || [2025, 2026]);
    const total = R.pick(salaries);
    const st = R.pick(states);
    const split = st[1] === 'none' ? [1, 0] : R.pick(splits);
    const nd = R.int(0, 4);
    const deps = Array.from({ length: nd }, () => { const a = R.pick(ages); return kid(a[0], a[1]); });
    const flags = { prop: R.chance(0.5), mort: R.chance(0.5), inv: R.chance(0.5), care: R.chance(0.4),
                    dcfsa: R.chance(0.3), k401: R.chance(0.5), health: R.chance(0.5), wh: R.pick(['blank', 'partial', 'full']) };
    const don = R.pick(donations);
    const key = JSON.stringify([year, total, st, split, deps, flags, don]);
    if (seen.has(key)) continue;
    seen.add(key);
    const sal = [Math.round(total * split[0]), Math.round(total * split[1])];
    const sps = st.map((ws, i) => {
      const s = sal[i];
      const sp = spouse(ws, s);
      if (flags.k401 && s > 0) sp.k401 = Math.min(K401_LIMIT[year], Math.round(s * 0.1));
      if (flags.health && s > 0) sp.healthPremiums = 3600;
      if (flags.wh === 'full' && s > 0) sp.withheld = { fed: Math.round(s * 0.16), ny: ws === 'NY' ? Math.round(s * 0.055) : 0, nj: Math.round(s * 0.03) };
      if (flags.wh === 'partial' && i === 0 && s > 0) sp.withheld = { fed: Math.round(s * 0.12), ny: null, nj: ws === 'NJ' ? Math.round(s * 0.025) : null };
      return sp;
    });
    const inp = base(year, { spouses: sps, dependents: deps, donations: don });
    if (flags.prop) inp.propertyTax = total > 400000 ? 22000 : 11000;
    if (flags.mort) inp.mortgageInterest = total > 400000 ? 45000 : 16000;
    if (flags.inv) { const f = Math.max(1, total / 200000); inp.interest = Math.round(2500 * f); inp.ordDividends = Math.round(6000 * f);
                     inp.qualDividends = Math.round(4500 * f); inp.stGains = Math.round(1500 * f); inp.ltGains = Math.round(12000 * f); }
    if (flags.care) inp.childcare = 9000;
    if (flags.dcfsa) inp.dcfsa = { amount: 5000, spouse: sal[1] > 0 && R.chance(0.5) ? 1 : 0 };
    out.push({ set: 'grid', label: `grid ${year} ${st.join('/')} ${total} split ${split.join('/')} deps ${nd} don ${don} ${JSON.stringify(flags)}`, input: inp });
  }
  return out;
}

// ---------------------------------------------------------------- random fuzz
function fuzz(R, n, years) {
  const out = [];
  const money = (p0, lo, hi) => (R.chance(p0) ? 0 : R.logu(lo, hi));
  for (let i = 0; i < n; i++) {
    const year = R.pick(years || [2025, 2026]);
    const extreme = R.chance(0.03);
    const sps = [0, 1].map(j => {
      const ws = R.pick(['NY', 'NJ', 'none', 'NY', 'NJ']);
      let sal = j === 1 && R.chance(0.2) ? 0 : R.logu(500, extreme ? 60000000 : 3500000);
      if (R.chance(0.02)) sal = R.odd(0, 3);
      const sp = spouse(ws, sal);
      sp.k401 = money(0.5, 50, 32000);
      sp.healthPremiums = money(0.5, 30, 25000);
      sp.withheld = {
        fed: R.chance(0.6) ? null : R.odd(0, sal * 0.3 + 1),
        ny: R.chance(0.6) ? null : R.odd(0, sal * 0.08 + 1),
        nj: R.chance(0.6) ? null : R.odd(0, sal * 0.06 + 1)
      };
      return sp;
    });
    const nd = R.chance(0.4) ? 0 : R.int(1, 6);
    const deps = Array.from({ length: nd }, () => { const a = R.int(0, 30); return kid(a, a >= 17 && a < 24 && R.chance(0.5)); });
    const ord = money(0.5, 5, 400000);
    const inp = base(year, {
      spouses: sps, dependents: deps,
      dcfsa: { amount: money(0.7, 100, 9000), spouse: R.int(0, 1) },
      childcare: money(0.6, 100, 25000),
      interest: money(0.5, 1, extreme ? 5000000 : 200000),
      ordDividends: ord,
      qualDividends: R.chance(0.1) ? R.odd(0, ord * 1.5 + 10) : R.odd(0, ord),
      stGains: money(0.6, 10, 500000),
      ltGains: money(0.5, 10, extreme ? 20000000 : 1500000),
      donations: money(0.4, 10, R.chance(0.1) ? 2000000 : 60000),
      propertyTax: money(0.4, 100, 70000),
      mortgageInterest: money(0.5, 100, 90000)
    });
    if (R.chance(0.02)) inp.interest = -R.odd(1, 5000);         // negative input -> clamp + warning
    if (R.chance(0.02)) inp.spouses[0].salary = -R.odd(1, 5000);
    out.push({ set: 'fuzz', label: `fuzz #${i}`, input: inp });
  }
  return out;
}

// Spouse swap coverage: a copy of every two-earner scenario with spouse A and B (and dcfsa.spouse) swapped.
function swapped(list) {
  return list.filter(s => s.input.spouses.every(x => x.workState !== 'none')).map(s => {
    const inp = clone(s.input);
    inp.spouses = [inp.spouses[1], inp.spouses[0]];
    inp.dcfsa = { amount: inp.dcfsa.amount, spouse: inp.dcfsa.spouse === 1 ? 0 : 1 };
    return { set: s.set, label: `swap: ${s.label}`, input: inp };
  });
}

// ---------------------------------------------------------------- payroll HSA (spec: Validation and clamps, Wage definitions; research 12)
// Limits from research 12 Table A (Rev. Procs. 2024-25 / 2025-19; catch-up IRC 223(b)(3)), not from the
// engine. Pins are analytic (salary = target + HSA + known offsets), so they do not depend on whether the engine
// already reads hsa; a pin whose analytic target misses by a dollar is still a valid comparison point.
const HSA = { self: { 2025: 4300, 2026: 4400 }, family: { 2025: 8550, 2026: 8750 }, catchUp: 1000 };
const HSA_YEARS = [2025, 2026];
function hspouse(ws, salary, hsa, age55, extra) {
  return Object.assign(spouse(ws, salary, extra), { hsa, age55: !!age55 });
}
function hbase(year, cov, sps, o) {
  const inp = base(year, Object.assign({ spouses: sps }, o || {}));
  if (cov) inp.hsaCoverage = cov;
  return inp;
}

function hsaBoundary(year) {
  const out = [];
  const push = (label, inp) => out.push({ set: 'hsa-boundary', label: `${year} HSA ${label}`, input: inp });
  const F = params(year).fed, PR = params(year).payroll, N = params(year).ny, J = params(year).nj;
  const S = HSA.self[year], FL = HSA.family[year], CU = HSA.catchUp;
  const combos = [['NY', 'NY'], ['NY', 'NJ'], ['NJ', 'NJ']];
  const D3 = [-1, 0, 1];
  const tag = d => (d < 0 ? 'L-1' : d > 0 ? 'L+1' : 'L');

  // 1. Legal limits: each coverage, catch-up for none / one / both spouses, family split across spouses.
  for (const [wa, wb] of combos) {
    for (const d of D3) {
      const two = (cov, a, b, a55, b55, nm) => push(`limit ${nm} ${tag(d)} ${wa}/${wb}`,
        hbase(year, cov, [hspouse(wa, 120000, a, a55), hspouse(wb, 80000, b, b55)]));
      two('self', S + d, 0, false, false, 'self A only');
      two('self', S + CU + d, 0, true, false, 'self A 55+');
      two('self', S + d, S + d, false, false, 'self both at limit');
      two('self', S + CU + d, S + CU + d, true, true, 'self both 55+ at limit');
      two('self', S + CU + d, S + d, true, false, 'self A 55+, B under 55');
      two('family', FL + d, 0, false, false, 'family A only');
      two('family', FL + CU + d, 0, true, false, 'family A only 55+');
      const a6 = Math.round(FL * 0.6);
      two('family', a6, FL - a6 + d, false, false, 'family split 60/40');
      two('family', a6 + CU, FL - a6 + d, true, false, 'family split catch-up A');
      two('family', a6, FL - a6 + CU + d, false, true, 'family split catch-up B');
      two('family', a6 + CU, FL - a6 + CU + d, true, true, 'family split catch-up both');
      two('family', 1, FL - 1 + d, false, false, 'family split 1 / rest (cent rounding)');
      two('family', FL / 2 + 0.37, FL / 2 + 0.38 + d, false, false, 'family split with cents');
      two(undefined, FL + d, 0, false, false, 'family (hsaCoverage missing) A only');
    }
    // spec: Validation and clamps HSA example (2025): 4,300 / 6,644 -> 3,359.38 / 5,190.62 (smaller share rounded, larger = limit - it)
    if (year === 2025) push(`limit family split spec example 4300/6644 ${wa}/${wb}`, hbase(year, 'family', [hspouse(wa, 120000, 4300, false), hspouse(wb, 80000, 6644, false)]));
    // far over the limit (proportional split with odd ratios)
    push(`limit family both far over ${wa}/${wb}`, hbase(year, 'family', [hspouse(wa, 120000, 7777.77, true), hspouse(wb, 80000, 5432.1, false)]));
    push(`limit self both far over ${wa}/${wb}`, hbase(year, 'self', [hspouse(wa, 120000, 9999, true), hspouse(wb, 80000, 9999, false)]));
  }
  // NY/none and NJ/none: one earner, and the non-working spouse with hsa (forced to 0, frees the family limit)
  for (const wa of ['NY', 'NJ']) {
    for (const d of D3) {
      push(`limit family one earner ${tag(d)} ${wa}/none`, hbase(year, 'family', [hspouse(wa, 100000, FL + d, false), hspouse('none', 0, 0, false)]));
      push(`limit self 55+ one earner ${tag(d)} ${wa}/none`, hbase(year, 'self', [hspouse(wa, 100000, S + CU + d, true), hspouse('none', 0, 0, false)]));
    }
    push(`non-working spouse with hsa ${wa}/none`, hbase(year, 'family', [hspouse(wa, 100000, 4000, false), hspouse('none', 0, 5000, true)]));
    push(`non-working spouse with hsa, earner at family limit ${wa}/none`, hbase(year, 'family', [hspouse(wa, 100000, FL, false), hspouse('none', 0, FL, false)]));
    push(`salary-0 spouse with hsa ${wa}/NJ`, hbase(year, 'family', [hspouse(wa, 90000, 3000, false), hspouse('NJ', 0, 3000, false)]));
  }

  // 2. Pre-tax total over salary (clamp order HSA, health, FSA, 401(k)); legal clamp before salary clamp.
  for (const [wa, wb] of combos.concat([['NY', 'none']])) {
    const b = () => hspouse(wb, wb === 'none' ? 0 : 60000, wb === 'none' ? 0 : 2000, false);
    push(`pre-tax over salary (HSA only) ${wa}/${wb}`, hbase(year, 'self', [hspouse(wa, 3000, 4000, false), b()]));
    push(`pre-tax over salary (HSA + health) ${wa}/${wb}`, hbase(year, 'family', [hspouse(wa, 10000, 2000, false, { healthPremiums: 9000 }), b()]));
    push(`pre-tax over salary (all four) ${wa}/${wb}`, hbase(year, 'family', [hspouse(wa, 10000, 2000, false, { healthPremiums: 6000, k401: 2000 }), b()],
      { dcfsa: { amount: 3000, spouse: 0 }, dependents: [kid(4)], childcare: 8000 }));
    push(`pre-tax exactly salary ${wa}/${wb}`, hbase(year, 'family', [hspouse(wa, 12000, 3000, false, { healthPremiums: 5000, k401: 4000 }), b()]));
    push(`pre-tax salary + 1 ${wa}/${wb}`, hbase(year, 'family', [hspouse(wa, 12000, 3001, false, { healthPremiums: 5000, k401: 4000 }), b()]));
    if (wb !== 'none') push(`legal clamp before salary clamp ${wa}/${wb}`, hbase(year, 'family', [hspouse(wa, 3000, FL, false), hspouse(wb, 100000, FL, false)]));
  }

  // 3. HSA pushes wages across thresholds. Single NJ earner unless noted; knob is salary = target + offsets + HSA.
  const hs = [1000, S];
  const one = (ws, sal, h, o, a55) => hbase(year, 'self', [hspouse(ws, sal, h, a55), hspouse('none', 0, 0, false)], o);
  const pinW = (label, ws, T, off, h, o) => { for (const d of D3) push(`${label} ${tag(d)} (analytic target ${T + d}, hsa ${h})`, one(ws, T + d + off + h, h, o ? clone(o) : undefined)); };
  for (const h of hs) {
    // EIC: earned amount, phaseout start, completed phaseout (box 1 = salary - HSA)
    for (let n = 0; n <= 3; n++) {
      const o = { dependents: Array.from({ length: n }, (_, i) => kid(2 + i * 4)) };
      for (const T of [F.eic.earnedAmount[n], F.eic.phaseoutStart[n], F.eic.phaseoutEnd[n]]) pinW(`EIC ${n} kids box1 ${T}`, 'NJ', T, 0, h, o);
    }
    // ACTC earned-income floor
    pinW('ACTC earned floor box1 2500 (2 kids)', 'NJ', F.actcEarnedFloor, 0, h, { dependents: [kid(3), kid(6)] });
    // Federal tax table / worksheet switch and bracket edges (taxable income = salary - HSA - standard deduction)
    pinW('fed table limit TI 100000', 'NJ', F.tableLimit, F.stdDeduction, h);
    pinW('fed table limit TI 100000 (NY)', 'NY', F.tableLimit, F.stdDeduction, h);
    for (const b of F.brackets.slice(1, 5)) pinW(`fed bracket edge TI ${b.over}`, 'NJ', b.over, F.stdDeduction, h);
    // NY table limit and NY bracket edges (NY taxable income = NY AGI - NY standard deduction)
    pinW('NY table limit TI 65000', 'NY', N.tableTiLimit, N.stdDeduction, h);
    for (const b of N.schedule.slice(1, 7)) pinW(`NY bracket edge TI ${b.over}`, 'NY', b.over, N.stdDeduction, h);
    pinW(`NY AGI worksheet edge ${N.worksheetAgi}`, 'NY', N.worksheetAgi, 0, h);
    // NJ $100,000 table limit: NJ taxable income = salary - 2,000 exemptions; HSA must NOT move it
    pinW('NJ table limit TI 100000 (HSA does not move NJ)', 'NJ', J.tableLimit, 2000, 0, undefined);
    for (const d of D3) push(`NJ table limit TI 100000 with hsa ${h} ${tag(d)} (NJ wages unchanged by HSA)`, one('NJ', J.tableLimit + d + 2000, h));
    // Social Security wage base (SS wages = salary - HSA)
    pinW(`SS wage base ${PR.ssBase}`, 'NJ', PR.ssBase, 0, h);
    pinW(`SS wage base ${PR.ssBase} (NY)`, 'NY', PR.ssBase, 0, h);
    // Additional Medicare: per-person $200,000 withholding line, joint $250,000 (B NY 100,000 with HSA 2,000)
    pinW('Addl Medicare per-person 200000', 'NJ', F.addlMedicareWithholdThreshold, 0, h);
    for (const d of D3) push(`Addl Medicare joint 250000 ${tag(d)} (analytic target ${250000 + d}, hsa ${h} + 2000)`,
      hbase(year, 'family', [hspouse('NJ', 250000 + d - 98000 + h, h, false), hspouse('NY', 100000, 2000, false)]));
    // NIIT $250,000 AGI with investment income 20,000
    pinW('NIIT AGI 250000', 'NJ', F.niitThreshold, -20000, h, { interest: 20000 });
    // CTC phaseout start AGI 400,000
    pinW('CTC phaseout AGI 400000', 'NJ', 400000, 0, h, { dependents: [kid(4), kid(10)] });
  }
  // Catch-up spouse near a threshold (age55, HSA = self + catch-up)
  for (const d of D3) push(`EIC 1 kid box1 ${F.eic.phaseoutStart[1]} 55+ ${tag(d)} (hsa ${S + CU})`,
    one('NJ', F.eic.phaseoutStart[1] + d + S + CU, S + CU, { dependents: [kid(5)] }, true));
  // NJ college exemption has no minimum age (research 04 p.7): students aged 5, 12, 16 (and 21 / 22 edge) with HSA
  for (const age of [5, 12, 16, 21, 22]) for (const ws of ['NJ', 'NY']) {
    push(`student dependent age ${age} ${ws}/NJ`, hbase(year, 'family', [hspouse(ws, 90000, 3000, false), hspouse('NJ', 40000, 1000, false)], { dependents: [kid(age, true)] }));
    push(`student and non-student dependent age ${age} ${ws}/none`, hbase(year, 'self', [hspouse(ws, 60000, 2000, false), hspouse('none', 0, 0, false)], { dependents: [kid(age, true), kid(age, false)] }));
  }
  return out;
}

function hsaGrid(R, target, year) {
  const salaries = [];
  for (let i = 0; i < 20; i++) salaries.push(Math.round(8000 * Math.pow(1500000 / 8000, i / 19) / 100) * 100);
  const states = [['NY', 'NY'], ['NY', 'NJ'], ['NJ', 'NY'], ['NJ', 'NJ'], ['NY', 'none'], ['NJ', 'none']];
  const levels = cov => { const L = HSA[cov][year]; return [0, 500, Math.round(L / 2), L, L + 1000, L + 1500]; };
  const out = [];
  const seen = new Set();
  let guard = 0;
  while (out.length < target && guard++ < target * 30) {
    const cov = R.pick(['family', 'self']);
    const total = R.pick(salaries);
    const st = R.pick(states);
    const split = st[1] === 'none' ? [1, 0] : R.pick([[1, 0], [0.7, 0.3], [0.5, 0.5]]);
    const hl = [R.pick(levels(cov)), R.pick(levels(cov))];
    if (hl[0] + hl[1] === 0) continue;
    const a55 = [R.chance(0.35), R.chance(0.35)];
    const nd = R.int(0, 3);
    const deps = Array.from({ length: nd }, () => kid(R.pick([1, 5, 12, 16, 17, 20]), R.chance(0.3)));  // student at any age (research 04: no minimum age)
    const flags = { k401: R.chance(0.5), health: R.chance(0.5), inv: R.chance(0.4), item: R.chance(0.4), care: R.chance(0.3), dcfsa: R.chance(0.2) };
    const key = JSON.stringify([cov, total, st, split, hl, a55, deps, flags]);
    if (seen.has(key)) continue;
    seen.add(key);
    const sal = [Math.round(total * split[0]), Math.round(total * split[1])];
    const sps = st.map((ws, i) => {
      const s = ws === 'none' ? 0 : sal[i];
      const sp = hspouse(ws, s, hl[i], a55[i]);
      if (flags.k401 && s > 0) sp.k401 = Math.min(K401_LIMIT[year], Math.round(s * 0.08));
      if (flags.health && s > 0) sp.healthPremiums = 4200;
      return sp;
    });
    const inp = hbase(year, cov, sps, { dependents: deps });
    if (flags.inv) { inp.interest = 3000; inp.ordDividends = 5000; inp.qualDividends = 4000; inp.ltGains = 9000; }
    if (flags.item) { inp.propertyTax = 12000; inp.mortgageInterest = 18000; inp.donations = 3000; }
    if (flags.care) inp.childcare = 8000;
    if (flags.dcfsa) inp.dcfsa = { amount: 5000, spouse: sal[1] > 0 && R.chance(0.5) ? 1 : 0 };
    out.push({ set: 'hsa-grid', label: `hsa grid ${year} ${cov} ${st.join('/')} ${total} split ${split.join('/')} hsa ${hl.join('/')} 55 ${a55.join('/')} deps ${nd} ${JSON.stringify(flags)}`, input: inp });
  }
  return out;
}

function hsaFuzz(R, n, year) {
  return fuzz(R, n, [year]).map((s, i) => {
    const inp = s.input;
    const r = R();
    if (r < 0.85) inp.hsaCoverage = R.pick(['family', 'self']);       // else missing (= family)
    inp.spouses.forEach(sp => {
      sp.hsa = R.chance(0.15) ? 0 : R.logu(5, R.chance(0.1) ? 40000 : 11000);
      if (R.chance(0.02)) sp.hsa = -R.odd(1, 500);                     // negative -> clamp + warning
      if (R.chance(0.6)) sp.age55 = R.chance(0.4);                      // else missing (= false)
    });
    if (inp.spouses.every(sp => !(sp.hsa > 0))) inp.spouses[0].hsa = R.logu(5, 11000);
    return { set: 'hsa-fuzz', label: `hsa fuzz ${year} #${i}`, input: inp };
  });
}

// ---------------------------------------------------------------- NJ no-tax threshold (spec: New Jersey resident rules, research 13)
// NJ-1040 line 29 = round(sum of (salary - 401(k))) + round(interest) + round(ordinary dividends) + round(st + lt gains):
// health premiums, payroll HSA and the dependent care FSA stay in NJ wages (research 04 s1a, 08 1b, 12 s4). Pins use
// whole-dollar inputs with pre-tax amounts below salary (no clamp), so line 29 lands on the target by arithmetic; run.js
// verifies every pin against both sides' nj_gross_income. Labels carry "line29 target N" for that check.
const NJ_LOW_T = 20000;
const lsp = (ws, salary, extra) => spouse(ws, salary, extra);
// Each mix: T -> {spouses, extra} with line 29 = T, or null when T is too small for the mix.
const NJ_LOW_MIXES = [
  ['wages only', T => ({ sps: [lsp('NJ', T), lsp('none', 0)] })],
  ['wages + interest', T => T < 1500 ? null : ({ sps: [lsp('NJ', T - 1500), lsp('none', 0)], o: { interest: 1500 } })],
  ['two NJ earners', T => T < 12000 ? null : ({ sps: [lsp('NJ', 12000), lsp('NJ', T - 12000)], two: true })],
  ['NY worker + NJ worker', T => T < 9000 ? null : ({ sps: [lsp('NY', 9000), lsp('NJ', T - 9000)], two: true })],
  ['NY worker only', T => ({ sps: [lsp('NY', T), lsp('none', 0)] })],
  ['401(k)', T => ({ sps: [lsp('NJ', T + 3000, { k401: 3000 }), lsp('none', 0)] })],
  ['health premiums', T => T < 3000 ? null : ({ sps: [lsp('NJ', T, { healthPremiums: 3000 }), lsp('none', 0)] })],
  ['HSA', T => T < 2000 ? null : ({ sps: [lsp('NJ', T, { hsa: 2000 }), lsp('none', 0)], o: { hsaCoverage: 'self' } })],
  ['dependent care FSA', T => T < 3000 ? null : ({ sps: [lsp('NJ', T), lsp('none', 0)], o: { dcfsa: { amount: 3000, spouse: 0 }, childcare: 4000 } })],
  ['interest above EIC limit', T => T < 13000 ? null : ({ sps: [lsp('NJ', T - 13000), lsp('none', 0)], o: { interest: 13000 } })],
  ['NY 401(k)+health, NJ HSA, investments', T => T < 8000 ? null : ({
    sps: [lsp('NY', T - 6000, { k401: 2000, healthPremiums: 1000 }), lsp('NJ', 5000, { hsa: 500 })], two: true,
    o: { hsaCoverage: 'family', interest: 1000, ordDividends: 1500, qualDividends: 1000, stGains: 300, ltGains: 200 } })],
  ['two earners, 401(k) both, NY + NJ', T => T < 10000 ? null : ({
    sps: [lsp('NJ', 11000, { k401: 1000 }), lsp('NY', T - 10000 + 500, { k401: 500 })], two: true })]
];
const NJ_LOW_DEPS = [[], [3], [1, 4], [6, 10, 15], [0, 2, 5, 17], [20]];
function njLowInput(year, T, mixIdx, deps, prop, wh) {
  const m = NJ_LOW_MIXES[mixIdx][1](T);
  if (!m) return null;
  const inp = base(year, Object.assign({ spouses: m.sps, dependents: deps.map(a => kid(a, a >= 17 && a < 24)), propertyTax: prop }, m.o || {}));
  if (wh) inp.spouses.forEach(s => { if (s.workState !== 'none') s.withheld = { fed: null, ny: s.workState === 'NY' ? 150 : null, nj: 125 }; });
  return { inp, two: !!m.two };
}
function njLowPins(year) {
  const out = [];
  let k = 0;
  for (const T of [NJ_LOW_T - 1, NJ_LOW_T, NJ_LOW_T + 1]) {
    NJ_LOW_MIXES.forEach(([nm], mi) => {
      NJ_LOW_DEPS.forEach(deps => {
        for (const prop of [0, 4500]) {
          const wh = (k++ % 2) === 1;           // alternate entered / blank withholding (blank: assumed = max(0, NJ tax))
          const r = njLowInput(year, T, mi, deps, prop, wh);
          const label = `${year} NJ-low pin line29 target ${T} ${nm} deps [${deps}] prop ${prop} wh ${wh ? 'entered' : 'blank'}`;
          out.push({ set: 'nj-low-pin', label, input: r.inp, two: r.two });
        }
      });
    });
  }
  const sw = swapped(out.filter(s => s.two));
  out.forEach(s => { delete s.two; });
  return out.concat(sw);
}
function njLowGrid(R, year) {
  const out = [];
  for (let T = 0; T <= 45000; T += 75) {
    let r = null, mi = 0, tries = 0;
    while (!r && tries++ < 20) { mi = R.int(0, NJ_LOW_MIXES.length - 1); r = njLowInput(year, T, mi, NJ_LOW_DEPS[R.int(0, NJ_LOW_DEPS.length - 1)].slice(), R.chance(0.5) ? 4500 : 0, R.chance(0.5)); }
    if (!r) { mi = 0; r = njLowInput(year, T, 0, [], 0, false); }
    out.push({ set: 'nj-low-grid', label: `${year} NJ-low grid line29 target ${T} ${NJ_LOW_MIXES[mi][0]}`, input: r.inp });
  }
  return out;
}
function njLowFuzz(R, n, year) {
  // odd cents, random household; NJ line 29 roughly uniform on 0..45,000 (not pinned, rounding decides the exact value)
  const out = [];
  for (let i = 0; i < n; i++) {
    const target = R.odd(0, 45000);
    const inv = R.chance(0.4) ? R.odd(0, Math.min(target, 15000)) : 0;
    const wages = target - inv;
    const ws = [R.pick(['NJ', 'NY', 'NJ']), R.pick(['NJ', 'NY', 'none', 'none'])];
    const share = ws[1] === 'none' ? 1 : R.odd(0.2, 1);
    const sal = [Math.round(wages * share * 100) / 100, ws[1] === 'none' ? 0 : Math.round(wages * (1 - share) * 100) / 100];
    const sps = [0, 1].map(j => {
      const k401 = sal[j] > 0 && R.chance(0.3) ? R.odd(0, Math.min(3000, sal[j] * 0.2)) : 0;
      const sp = spouse(ws[j], ws[j] === 'none' ? 0 : Math.round((sal[j] + k401) * 100) / 100, { k401 });
      const room = sp.salary - k401;
      if (room > 0 && R.chance(0.3)) sp.healthPremiums = R.odd(0, Math.min(3000, room * 0.3));
      if (room > 0 && R.chance(0.2)) sp.hsa = R.odd(0, Math.min(2000, room * 0.2));
      if (R.chance(0.4)) sp.withheld = { fed: R.chance(0.5) ? null : R.odd(0, 1500), ny: R.chance(0.5) ? null : R.odd(0, 300), nj: R.chance(0.5) ? null : R.odd(0, 500) };
      return sp;
    });
    const nd = R.int(0, 4);
    const deps = Array.from({ length: nd }, () => { const a = R.int(0, 20); return kid(a, a >= 17 && R.chance(0.5)); });
    const inp = base(year, { spouses: sps, dependents: deps, propertyTax: R.chance(0.5) ? R.odd(100, 9000) : 0 });
    if (sps.some(s => s.hsa)) inp.hsaCoverage = R.pick(['self', 'family']);
    if (inv) { const p = R.pick(['interest', 'ordDividends', 'stGains', 'ltGains']); inp[p] = inv; if (p === 'ordDividends' && R.chance(0.5)) inp.qualDividends = Math.round(inv * 50) / 100; }
    if (nd && R.chance(0.3)) { inp.childcare = R.odd(500, 8000); if (R.chance(0.4)) inp.dcfsa = { amount: R.odd(100, 3000), spouse: R.int(0, 1) }; }
    if (R.chance(0.1)) inp.donations = R.odd(10, 2000);
    out.push({ set: 'nj-low-fuzz', label: `${year} NJ-low fuzz #${i} (line29 about ${Math.round(target)})`, input: inp });
  }
  return out;
}

// ---------------------------------------------------------------- NY 2026 gift floor option false (spec: New York nonresident rules IT-196, Options; research 05)
// The page sends options.ny2026CharityUsesFederalFloor = false; a missing option means false. Every 4th 2026 scenario
// omits the option (label "option missing"). 2025 scenarios carry false and run.js also reruns them with true.
const NY10_T = [100000, 200000, 475000, 525000, 1000000, 10000000];
const NY10_FRAC = [0, 0.001, 0.004, 0.005, 0.006, 0.02, 0.1, 0.3, 0.59, 0.6, 0.61, 0.8, 1.2];
function ny10Input(year, R, nyagi, frac, itemizer, mix, missing) {
  const inv = R.chance(0.3) ? Math.min(Math.round(nyagi * 0.1), 200000) : 0;
  const wages = nyagi - inv;
  let sps;
  if (mix === 'NY+NJ') { const b = Math.round(Math.min(wages * 0.3, 150000)); sps = [spouse('NY', wages - b), spouse('NJ', b)]; }
  else if (mix === 'NY+NY') { const b = Math.round(wages * 0.4); sps = [spouse('NY', wages - b), spouse('NY', b)]; }
  else sps = [spouse('NY', wages), spouse('none', 0)];
  const inp = base(year, { spouses: sps, interest: inv, donations: Math.round(nyagi * frac * 100) / 100 });
  if (itemizer) { inp.propertyTax = R.pick([6000, 12000, 25000]); inp.mortgageInterest = R.pick([0, 10000, 30000]); }
  inp.options = { ny2026CharityUsesFederalFloor: false, niitStateTaxAllocation: 'prorate' };
  if (missing) delete inp.options.ny2026CharityUsesFederalFloor;
  return inp;
}
function ny10Set(R, year, nFuzz) {
  const out = [];
  let k = 0;
  const push = (lbl, nyagi, frac, item, mix) => {
    const missing = year === 2026 && (k++ % 4) === 3;
    out.push({ set: 'ny10-' + (lbl.startsWith('pin') ? 'pin' : 'fuzz'), label: `${year} NY10 ${lbl} NYAGI ${nyagi} gifts ${frac} x income ${item ? 'itemizer' : 'no itemized'} ${mix}${missing ? ' option missing' : ' option false'}`,
      input: ny10Input(year, R, nyagi, frac, item, mix, missing) });
  };
  if (year === 2026) {
    for (const T of NY10_T) for (const d of [-1, 0, 1]) for (const frac of [0, 0.005, 0.1, 0.6, 0.65]) for (const item of [false, true])
      push(`pin T${d < 0 ? '-1' : d > 0 ? '+1' : ''} ${T}`, T + d, frac, item, R.pick(['NY', 'NY+NJ', 'NY+NY']));
    for (const T of [1000001, 1500000, 3000000, 9999999, 10000001, 25000000]) for (const frac of NY10_FRAC) push(`pin above 1M ${T}`, T, frac, R.chance(0.5), R.pick(['NY', 'NY+NJ']));
  }
  for (let i = 0; i < nFuzz; i++) {
    const r = R();
    const nyagi = r < 0.4 ? R.pick(NY10_T) + R.int(-5000, 5000) : r < 0.7 ? Math.round(R.logu(1000000, 30000000)) : Math.round(R.logu(20000, 1000000));
    push(`fuzz #${i}`, Math.max(1000, nyagi), R.chance(0.7) ? R.pick(NY10_FRAC) : R.odd(0, 1.3), R.chance(0.6), R.pick(['NY', 'NY+NJ', 'NY+NY']));
  }
  return out;
}

// ---------------------------------------------------------------- health FSA through payroll (spec: Wage definitions, Validation and clamps)
// The limit is per plan year (spec: Validation and clamps check 6), so amounts above it are used as entered (warning only); the scenarios
// above the limit (L+1, far, far cents) now check that no legal clamp is applied.
// Per-spouse limit from the IRS text (IRC 125(i)): Rev. Proc. 2024-40 sec. 3.16, 2025-32 sec. 4.15;
// not from the engine. Pins are analytic (salary = target + FSA + known offsets): the health FSA leaves box 1 and
// Social Security / Medicare wages but stays in NJ wages, exactly like health premiums.
const HFSA = { 2025: 3300, 2026: 3400 };
const HFSA_YEARS = [2025, 2026];
function fsp(ws, salary, fsa, extra) {
  return Object.assign(spouse(ws, salary, extra), { healthFsa: fsa });
}
function hfsaBoundary(year) {
  const out = [];
  const push = (label, inp) => out.push({ set: 'hfsa-boundary', label: `${year} health FSA ${label}`, input: inp });
  const F = params(year).fed, PR = params(year).payroll, N = params(year).ny;
  const L = HFSA[year], HS = HSA.self[year], HF = HSA.family[year];
  const D3 = [-1, 0, 1];
  const amts = [['L-1', L - 1], ['L', L], ['L+1', L + 1], ['far', L + 5000], ['far cents', 9999.99]];
  const combos = [['NY', 'none'], ['NJ', 'none'], ['NY', 'NY'], ['NY', 'NJ'], ['NJ', 'NJ']];
  const tag = d => (d < 0 ? 'L-1' : d > 0 ? 'L+1' : 'L');

  // 1. Plan-year limit per spouse: A only, B only, both (each spouse has its own limit; above it, warn and keep)
  for (const [wa, wb] of combos) {
    for (const [an, a] of amts) {
      push(`limit A ${an} ${wa}/${wb}`, base(year, { spouses: [fsp(wa, 120000, a), fsp(wb, wb === 'none' ? 0 : 80000, 0)] }));
      if (wb === 'none') continue;
      push(`limit B ${an} ${wa}/${wb}`, base(year, { spouses: [fsp(wa, 120000, 0), fsp(wb, 80000, a)] }));
      push(`limit both ${an} ${wa}/${wb}`, base(year, { spouses: [fsp(wa, 120000, a), fsp(wb, 80000, a)] }));
      push(`limit A ${an}, B L ${wa}/${wb}`, base(year, { spouses: [fsp(wa, 120000, a), fsp(wb, 80000, L)] }));
    }
    // missing field and explicit 0
    const noF = base(year, { spouses: [spouse(wa, 95000), spouse(wb, wb === 'none' ? 0 : 45000)] });
    push(`healthFsa field missing ${wa}/${wb}`, noF);
    push(`healthFsa explicit 0 ${wa}/${wb}`, base(year, { spouses: [fsp(wa, 95000, 0), fsp(wb, wb === 'none' ? 0 : 45000, 0)] }));
    push(`negative healthFsa ${wa}/${wb}`, base(year, { spouses: [fsp(wa, 95000, -250.5), fsp(wb, wb === 'none' ? 0 : 45000, 300)] }));
  }
  // non-working spouse with a health FSA (salary clamp cuts it to 0, as for health premiums), and salary-0 worker
  for (const wa of ['NY', 'NJ']) for (const [an, a] of amts) {
    push(`non-working spouse FSA ${an} ${wa}/none`, base(year, { spouses: [fsp(wa, 100000, 1500), fsp('none', 0, a)] }));
    push(`salary-0 spouse FSA ${an} ${wa}/NJ`, base(year, { spouses: [fsp(wa, 100000, 1500), fsp('NJ', 0, a)] }));
  }

  // 2. Combined with HSA, health premiums, dependent care FSA and 401(k), at each limit amount
  const mixes = [
    ['+ HSA self', (ws, sal, a) => [fsp(ws, sal, a, { hsa: HS }), fsp('none', 0, 0)], { hsaCoverage: 'self' }],
    ['+ HSA family split', (ws, sal, a) => [fsp(ws, sal, a, { hsa: HF / 2 }), fsp('NJ', 70000, a, { hsa: HF / 2 + 1 })], { hsaCoverage: 'family' }],
    ['+ HSA 55+ over limit', (ws, sal, a) => [fsp(ws, sal, a, { hsa: HS + 2000, age55: true }), fsp('none', 0, 0)], { hsaCoverage: 'self' }],
    ['+ health premiums', (ws, sal, a) => [fsp(ws, sal, a, { healthPremiums: 7200 }), fsp('NY', 60000, a, { healthPremiums: 2400 })], {}],
    ['+ DCFSA', (ws, sal, a) => [fsp(ws, sal, a), fsp('NJ', 50000, a)], { dcfsa: { amount: 5000, spouse: 0 }, dependents: [kid(3)], childcare: 7000 }],
    ['+ DCFSA forfeited', (ws, sal, a) => [fsp(ws, sal, a), fsp('none', 0, 0)], { dcfsa: { amount: 4000, spouse: 0 }, dependents: [kid(15)] }],
    ['+ 401(k) at limit', (ws, sal, a) => [fsp(ws, sal, a, { k401: K401_LIMIT[year] }), fsp('NY', 40000, a, { k401: 4000 })], {}],
    ['+ everything', (ws, sal, a) => [fsp(ws, sal, a, { hsa: 3000, healthPremiums: 5000, k401: 10000 }), fsp('NY', 85000, a, { hsa: 1000, healthPremiums: 3000, k401: 6000 })],
      { hsaCoverage: 'family', dcfsa: { amount: 5000, spouse: 1 }, dependents: [kid(2), kid(8)], childcare: 12000, interest: 2000, propertyTax: 9000, mortgageInterest: 14000, donations: 2500 }]
  ];
  for (const [mn, mk, o] of mixes) for (const ws of ['NY', 'NJ']) for (const sal of [45000, 140000]) for (const [an, a] of amts)
    push(`${mn} A ${an} ${ws} salary ${sal}`, base(year, Object.assign({ spouses: mk(ws, sal, a) }, clone(o))));

  // 3. Pre-tax amounts exceed salary (clamp order HSA, health premiums, health FSA, DCFSA, 401(k); no legal clamp)
  for (const ws of ['NY', 'NJ']) for (const sal of [500, 1000, 2500, L - 1, L, L + 1, 4000, 6000, 9000, 12000]) {
    push(`over salary FSA only (${L + 1000}) ${ws} salary ${sal}`, base(year, { spouses: [fsp(ws, sal, L + 1000), fsp('NJ', 60000, 0)] }));
    push(`over salary health + FSA ${ws} salary ${sal}`, base(year, { spouses: [fsp(ws, sal, L, { healthPremiums: 3000 }), fsp('NJ', 60000, 0)] }));
    push(`over salary HSA + health + FSA ${ws} salary ${sal}`, base(year, { spouses: [fsp(ws, sal, 2000, { hsa: 2000, healthPremiums: 2000 }), fsp('none', 0, 0)], hsaCoverage: 'self' }));
    push(`over salary all five ${ws} salary ${sal}`, base(year, { spouses: [fsp(ws, sal, 2500, { hsa: 1500, healthPremiums: 3000, k401: 3000 }), fsp('NY', 70000, 1000)],
      hsaCoverage: 'family', dcfsa: { amount: 3000, spouse: 0 }, dependents: [kid(4)], childcare: 8000 }));
  }
  for (const d of [-1, 0, 1]) {
    push(`pre-tax exactly salary ${tag(d)} NJ`, base(year, { spouses: [fsp('NJ', 12000, 3000 + d, { healthPremiums: 3000, k401: 4000, hsa: 2000 }), fsp('none', 0, 0)], hsaCoverage: 'self' }));
    push(`pre-tax exactly salary ${tag(d)} NY`, base(year, { spouses: [fsp('NY', 12000, 3000 + d, { healthPremiums: 3000, k401: 4000, hsa: 2000 }), fsp('NJ', 30000, 0)], hsaCoverage: 'self' }));
  }

  // 4. Low incomes: NJ line 29 = salary (FSA stays in NJ wages) at 19,999 / 20,000 / 20,001; EIC and ACTC pins on box 1
  for (const T of [19999, 20000, 20001]) for (const a of [L - 1, L, L + 1]) for (const deps of [[], [3], [2, 9]]) for (const prop of [0, 4000]) {
    push(`NJ line29 ${T} FSA ${a} deps [${deps}] prop ${prop}`, base(year, { spouses: [fsp('NJ', T, a), fsp('none', 0, 0)], dependents: deps.map(x => kid(x)), propertyTax: prop }));
    push(`NJ line29 ${T} NY+NJ FSA ${a} deps [${deps}] prop ${prop}`, base(year, { spouses: [fsp('NY', 9000, a), fsp('NJ', T - 9000, 500)], dependents: deps.map(x => kid(x)), propertyTax: prop }));
  }
  const one = (ws, sal, a, o) => base(year, Object.assign({ spouses: [fsp(ws, sal, a), fsp('none', 0, 0)] }, o ? clone(o) : {}));
  const pinW = (label, ws, T, off, a, o) => { for (const d of D3) push(`${label} ${tag(d)} (analytic target ${T + d}, FSA ${a})`, one(ws, T + d + off + a, a, o)); };
  for (const a of [1000, L]) {
    for (let n = 0; n <= 3; n++) {
      const o = { dependents: Array.from({ length: n }, (_, i) => kid(2 + i * 4)) };
      for (const T of [F.eic.earnedAmount[n], F.eic.phaseoutStart[n], F.eic.phaseoutEnd[n]]) pinW(`EIC ${n} kids box1 ${T}`, 'NJ', T, 0, a, o);
    }
    pinW('ACTC earned floor box1 2500 (2 kids)', 'NJ', F.actcEarnedFloor, 0, a, { dependents: [kid(3), kid(6)] });
    pinW('fed table limit TI 100000', 'NJ', F.tableLimit, F.stdDeduction, a);
    pinW('fed table limit TI 100000 (NY)', 'NY', F.tableLimit, F.stdDeduction, a);
    pinW('NY table limit TI 65000', 'NY', N.tableTiLimit, N.stdDeduction, a);
    for (const b of F.brackets.slice(1, 4)) pinW(`fed bracket edge TI ${b.over}`, 'NJ', b.over, F.stdDeduction, a);
    // 5. High incomes: Social Security wage base, Additional Medicare 200,000 / 250,000, NIIT AGI 250,000, CTC 400,000
    pinW(`SS wage base ${PR.ssBase}`, 'NJ', PR.ssBase, 0, a);
    pinW(`SS wage base ${PR.ssBase} (NY)`, 'NY', PR.ssBase, 0, a);
    pinW('Addl Medicare per-person 200000', 'NJ', F.addlMedicareWithholdThreshold, 0, a);
    pinW('Addl Medicare per-person 200000 (NY)', 'NY', F.addlMedicareWithholdThreshold, 0, a);
    for (const d of D3) push(`Addl Medicare joint 250000 ${tag(d)} (analytic target ${250000 + d}, FSA ${a} + 2000)`,
      base(year, { spouses: [fsp('NJ', 250000 + d - 98000 + a, a), fsp('NY', 100000, 2000)] }));
    pinW('NIIT AGI 250000', 'NJ', F.niitThreshold, -20000, a, { interest: 20000 });
    pinW('NIIT AGI 250000 (NY)', 'NY', F.niitThreshold, -20000, a, { interest: 20000 });
    pinW('CTC phaseout AGI 400000', 'NJ', 400000, 0, a, { dependents: [kid(4), kid(10)] });
  }
  for (const sal of [260000, 400000, 750000, 2500000]) for (const [an, a] of amts) for (const [wa, wb] of [['NY', 'NY'], ['NY', 'NJ'], ['NJ', 'none']])
    push(`high income ${sal} ${an} ${wa}/${wb}`, base(year, { spouses: [fsp(wa, sal, a, { k401: K401_LIMIT[year], healthPremiums: 6000 }), fsp(wb, wb === 'none' ? 0 : Math.round(sal / 3), a)],
      interest: 15000, ordDividends: 20000, qualDividends: 15000, ltGains: 40000, propertyTax: 18000, mortgageInterest: 30000, donations: 10000 }));
  return out;
}

function hfsaGrid(R, target, year) {
  const salaries = [];
  for (let i = 0; i < 22; i++) salaries.push(Math.round(6000 * Math.pow(2000000 / 6000, i / 21) / 100) * 100);
  const states = [['NY', 'NY'], ['NY', 'NJ'], ['NJ', 'NY'], ['NJ', 'NJ'], ['NY', 'none'], ['NJ', 'none']];
  const L = HFSA[year];
  const levels = [0, 250, 1200, L - 1, L, L + 1, L + 2000];
  const out = [];
  const seen = new Set();
  let guard = 0;
  while (out.length < target && guard++ < target * 30) {
    const total = R.pick(salaries);
    const st = R.pick(states);
    const split = st[1] === 'none' ? [1, 0] : R.pick([[1, 0], [0.7, 0.3], [0.5, 0.5]]);
    const fl = [R.pick(levels), R.pick(levels)];
    if (fl[0] + fl[1] === 0) continue;
    const nd = R.int(0, 3);
    const deps = Array.from({ length: nd }, () => kid(R.pick([1, 5, 12, 16, 17, 20]), R.chance(0.3)));
    const flags = { hsa: R.chance(0.3), k401: R.chance(0.5), health: R.chance(0.5), inv: R.chance(0.4), item: R.chance(0.4), care: R.chance(0.3), dcfsa: R.chance(0.3) };
    const key = JSON.stringify([total, st, split, fl, deps, flags]);
    if (seen.has(key)) continue;
    seen.add(key);
    const sal = [Math.round(total * split[0]), Math.round(total * split[1])];
    const sps = st.map((ws, i) => {
      const s = ws === 'none' ? 0 : sal[i];
      const sp = fsp(ws, s, fl[i]);
      if (flags.k401 && s > 0) sp.k401 = Math.min(K401_LIMIT[year], Math.round(s * 0.08));
      if (flags.health && s > 0) sp.healthPremiums = 4200;
      if (flags.hsa && s > 0) { sp.hsa = R.pick([1000, HSA.self[year], HSA.family[year]]); sp.age55 = R.chance(0.3); }
      return sp;
    });
    const inp = base(year, { spouses: sps, dependents: deps });
    if (flags.hsa) inp.hsaCoverage = R.pick(['family', 'self']);
    if (flags.inv) { inp.interest = 3000; inp.ordDividends = 5000; inp.qualDividends = 4000; inp.ltGains = 9000; }
    if (flags.item) { inp.propertyTax = 12000; inp.mortgageInterest = 18000; inp.donations = 3000; }
    if (flags.care) inp.childcare = 8000;
    if (flags.dcfsa) inp.dcfsa = { amount: 5000, spouse: sal[1] > 0 && R.chance(0.5) ? 1 : 0 };
    out.push({ set: 'hfsa-grid', label: `health FSA grid ${year} ${st.join('/')} ${total} split ${split.join('/')} fsa ${fl.join('/')} deps ${nd} ${JSON.stringify(flags)}`, input: inp });
  }
  return out;
}

// Random draws: the existing fuzz, payroll HSA fuzz and NJ-low fuzz generators with a health FSA added. Own seed, appended
// last, so every earlier set keeps its scenarios byte-identical and its count unchanged.
function hfsaDraw(R, L) {
  const r = R();
  if (r < 0.1) return 0;
  if (r < 0.2) return L + R.pick([-1, 0, 1]);
  if (r < 0.3) return R.logu(L + 1, 20000);
  return R.logu(5, L);
}
function hfsaFuzz(R, n, year) {
  return fuzz(R, n, [year]).map((s, i) => {
    const inp = s.input;
    inp.spouses.forEach(sp => { sp.healthFsa = hfsaDraw(R, HFSA[year]); if (R.chance(0.02)) sp.healthFsa = -R.odd(1, 500); });
    if (inp.spouses.every(sp => !(sp.healthFsa > 0))) inp.spouses[0].healthFsa = R.logu(5, HFSA[year]);
    if (R.chance(0.3)) {                                             // mixed with payroll HSA
      if (R.chance(0.85)) inp.hsaCoverage = R.pick(['family', 'self']);
      inp.spouses.forEach(sp => { sp.hsa = R.chance(0.3) ? 0 : R.logu(5, 11000); if (R.chance(0.6)) sp.age55 = R.chance(0.4); });
    }
    return { set: 'hfsa-fuzz', label: `health FSA fuzz ${year} #${i}`, input: inp };
  });
}
function hfsaNjLowFuzz(R, n, year) {
  return njLowFuzz(R, n, year).map((s, i) => {
    const inp = s.input;
    inp.spouses.forEach(sp => {
      const room = (sp.salary || 0) - (sp.k401 || 0) - (sp.healthPremiums || 0) - (sp.hsa || 0);
      sp.healthFsa = R.chance(0.2) ? hfsaDraw(R, HFSA[year]) : room > 0 ? R.odd(0, Math.min(HFSA[year] + 1, room * 0.3)) : 0;
    });
    return { set: 'hfsa-njlow-fuzz', label: `health FSA ${s.label}`, input: inp };
  });
}

// ---------------------------------------------------------------- filing statuses (docs/spec.md)
// Single, head of household and married filing separately. Thresholds from docs/spec.md
// section 14 (research 14, 15, 16). Pins are set analytically from the inputs (no engine steering: the engine is
// changing alongside this set); quantities that depend on state tax (federal taxable income, AMT income) are
// labelled "approx". Appended after every earlier set with its own seed.
const FS_STATUSES = ['single', 'hoh', 'separate'];
const FS_YEARS = [2025, 2026];
const FS = {
  2025: {
    fedStart: { single: [11925, 48475, 103350, 197300, 250525, 626350], hoh: [17000, 64850, 103350, 197300, 250500, 626350],
      separate: [11925, 48475, 103350, 197300, 250525, 375800] },
    std: { single: 15750, hoh: 23625, separate: 15750 },
    qd6: { single: 48350, hoh: 64750, separate: 48350 }, qd13: { single: 533400, hoh: 566700, separate: 300000 },
    saltThr: { single: 500000, hoh: 500000, separate: 250000 }, saltFloorAgi: { single: 600000, hoh: 600000, separate: 350000 },
    sec68: null, amtStart: 626350, amtZero: { separate: 900350 },
    eicStart: [10620, 23350], eicEnd: [19104, 50434, 57310, 61555], dcfsaExcl: { single: 5000, hoh: 5000, separate: 2500 }
  },
  2026: {
    fedStart: { single: [12400, 50400, 105700, 201775, 256225, 640600], hoh: [17700, 67450, 105700, 201750, 256200, 640600],
      separate: [12400, 50400, 105700, 201775, 256225, 384350] },
    std: { single: 16100, hoh: 24150, separate: 16100 },
    qd6: { single: 49450, hoh: 66200, separate: 49450 }, qd13: { single: 545500, hoh: 579600, separate: 306850 },
    saltThr: { single: 505000, hoh: 505000, separate: 252500 }, saltFloorAgi: { single: 605000, hoh: 605000, separate: 353834 },
    sec68: { single: 640600, hoh: 640600, separate: 384350 }, amtStart: 500000, amtZero: { separate: 640200 },
    eicStart: [10860, 23890], eicEnd: [19540, 51593, 58629, 62974], dcfsaExcl: { single: 7500, hoh: 7500, separate: 3750 }
  }
};
const FS_NY = {
  std: { single: 8000, hoh: 11200, separate: 8000 },
  thr: { single: [8500, 11700, 13900, 80650, 215400, 1077550, 5000000], hoh: [12800, 17650, 20900, 107650, 269300, 1616450, 5000000],
    separate: [8500, 11700, 13900, 80650, 215400, 1077550, 5000000] },
  hhAgi: { single: [5000, 6000, 7000, 20000, 25000, 28000], hoh: [5000, 6000, 7000, 20000, 22000, 25000, 28000, 32000],
    separate: [5000, 6000, 7000, 20000, 22000, 25000, 28000, 32000] },
  pease: { single: 340700, hoh: 374800, separate: 204400 }, ws3: { single: 100000, hoh: 150000, separate: 100000 }
};
const FS_NJ = {
  threshold: { single: 10000, hoh: 20000, separate: 10000 },
  brackets: { single: [20000, 35000, 40000, 75000, 500000, 1000000], hoh: [20000, 50000, 70000, 80000, 150000, 500000, 1000000],
    separate: [20000, 35000, 40000, 75000, 500000, 1000000] },
  propCap: { single: 15000, hoh: 15000, separate: 15000 },   // separate: household 15,000 = half 7,500 cap
  ctc: [30000, 40000, 50000, 60000, 80000]
};

function fsInput(year, status, sps, o) {
  const inp = base(year, o);
  inp.filingStatus = status;
  inp.spouses = sps;
  return inp;
}
// The second person for a pin: absent for one-person statuses (content must be ignored), or a variant spouse.
const FS_B = [() => spouse('none', 0), () => spouse('NJ', 50000), () => spouse('NY', 85000, { k401: 4000 })];

function fsPins(year, status) {
  const out = [];
  const P_ = FS[year], one = status !== 'separate';
  const deps = status === 'hoh' ? [kid(7)] : [];
  const nDep = deps.length;
  const push = (label, mk) => {
    for (const d of [-1, 0, 1]) {
      FS_B.forEach((b, bi) => {
        if (one && bi === 2) return;      // one-person: spouses[1] content is irrelevant, two variants suffice
        const inp = mk(d, b());
        out.push({ set: `fs-${status}-pin`, label: `${status} ${year} ${label} ${d >= 0 ? '+' : ''}${d} B${bi}`, input: inp });
      });
    }
  };
  const A = (ws, sal, extra) => spouse(ws, sal, extra);
  const sepAlloc = { investmentShareA: 1, propertyTaxShareA: 1, mortgageShareA: 1, donationShareA: 1 };
  const claim = d => d.map(x => Object.assign({}, x, { claimedBy: 0 }));
  const o = extra => Object.assign({ dependents: claim(deps), allocation: sepAlloc }, extra || {});
  // federal taxable income (approx: standard deduction assumed), bracket starts, Tax Table edge, QDCG lines 6 and 13
  const ti = [...P_.fedStart[status], 100000];
  ti.forEach(T => push(`fed TI ${T} (approx)`, (d, b) => fsInput(year, status, [A('NJ', T + d + P_.std[status]), b], o())));
  [P_.qd6[status], P_.qd13[status]].forEach(T => push(`QDCG TI ${T} with gains (approx)`, (d, b) =>
    fsInput(year, status, [A('NJ', 40000), b], o({ ltGains: T + d + P_.std[status] - 40000 + 5000, qualDividends: 3000, ordDividends: 3000 }))));
  // AGI-keyed: SALT threshold and floor, Section 68 start, CTC 200,000, NIIT, care rate steps, AMT phase-out (approx)
  const agi = [P_.saltThr[status], P_.saltFloorAgi[status], 200000];
  if (P_.sec68) agi.push(P_.sec68[status]);
  agi.forEach(T => push(`AGI ${T} itemizer`, (d, b) => fsInput(year, status, [A('NJ', T + d - 5000), b],
    o({ interest: 5000, propertyTax: 22000, mortgageInterest: 30000, donations: 4000, dependents: claim([kid(5), kid(12)]) }))));
  const niit = status === 'separate' ? 125000 : 200000;
  push(`NIIT AGI ${niit}`, (d, b) => fsInput(year, status, [A('NJ', niit + d - 30000), b], o({ interest: 20000, ltGains: 10000 })));
  push(`Additional Medicare wages ${niit}`, (d, b) => fsInput(year, status, [A('NY', niit + d), b], o()));
  [75000, 103000, 15000, 43000].forEach(T => push(`care rate AGI ${T}`, (d, b) =>
    fsInput(year, status, [A('NJ', T + d, { k401: 0 }), b], o({ childcare: 7000, dependents: claim([kid(3), kid(6)]) }))));
  push(`AMT phase-out ${P_.amtStart} (approx)`, (d, b) => fsInput(year, status, [A('NJ', P_.amtStart + d), b], o({ propertyTax: 15000 })));
  if (P_.amtZero[status]) push(`AMT zero point ${P_.amtZero[status]} (approx)`, (d, b) =>
    fsInput(year, status, [A('NJ', P_.amtZero[status] + d + 40000), b], o()));
  // EIC (single and head of household; separate is barred, pinned anyway at the same amounts)
  [...P_.eicStart, ...P_.eicEnd].forEach((T, i) => {
    const n = i < 2 ? i : i - 2;
    push(`EIC earned ${T} children ${n}`, (d, b) => fsInput(year, status, [A('NJ', T + d), b],
      o({ dependents: claim(Array.from({ length: Math.max(n, nDep) }, (_, j) => kid(3 + j))) })));
  });
  // dependent care FSA around the exclusion
  push(`FSA ${P_.dcfsaExcl[status]}`, (d, b) => fsInput(year, status, [A('NJ', 90000), b],
    o({ dcfsa: { amount: P_.dcfsaExcl[status] + d, spouse: 0 }, childcare: 9000, dependents: claim([kid(4)]) })));
  // New York: taxable income (exact: standard deduction, no itemized items), household credit, IT-196 amounts
  [...FS_NY.thr[status], 65000, 107650].forEach(T => push(`NY TI ${T}`, (d, b) =>
    fsInput(year, status, [A('NY', T + d + FS_NY.std[status] + 1000 * nDep), b], o())));
  FS_NY.hhAgi[status].forEach(T => push(`NY household credit AGI ${T}`, (d, b) =>
    fsInput(year, status, [A('NY', T + d), status === 'separate' ? spouse('none', 0) : b], o())));
  [FS_NY.pease[status], FS_NY.ws3[status]].forEach(T => push(`NY IT-196 AGI ${T}`, (d, b) =>
    fsInput(year, status, [A('NY', T + d - 2000), b], o({ interest: 2000, propertyTax: 12000, mortgageInterest: 25000, donations: 6000 }))));
  // New Jersey: no-tax threshold (line 29), Tax Table edge and brackets (line 42), property tax cap, child tax credit
  push(`NJ line 29 ${FS_NJ.threshold[status]}`, (d, b) => fsInput(year, status, [A('NJ', FS_NJ.threshold[status] + d), b], o({ propertyTax: 3000 })));
  [...FS_NJ.brackets[status], 100000].forEach(T => push(`NJ line 42 ${T}`, (d, b) =>
    fsInput(year, status, [A('NJ', T + d + 1000 + 1500 * nDep), b], o())));
  push('NJ property cap', (d, b) => fsInput(year, status, [A('NJ', 150000), b], o({ propertyTax: FS_NJ.propCap[status] + d })));
  FS_NJ.ctc.forEach(T => push(`NJ child tax credit line 42 ${T}`, (d, b) =>
    fsInput(year, status, [A('NJ', T + d + 2500), b], o({ dependents: claim([kid(4)]) }))));
  return out;
}

function fsDraw(R, status, year) {
  const ws = () => R.pick(['NJ', 'NJ', 'NY', 'NY', 'none']);
  const sal = w => (w === 'none' ? (R.chance(0.1) ? R.odd(0, 50000) : 0) : R.chance(0.15) ? R.odd(0, 25000) : R.logu(15000, 1500000));
  const mk = () => {
    const w = ws();
    const s = sal(w);
    const extra = {};
    if (R.chance(0.5)) extra.k401 = R.chance(0.1) ? R.odd(0, 40000) : Math.min(s, R.odd(0, 24500));
    if (R.chance(0.4)) extra.healthPremiums = R.odd(0, 9000);
    if (R.chance(0.15)) extra.healthFsa = R.odd(0, 3400);
    if (R.chance(0.15)) extra.hsa = R.odd(0, 9000);
    if (R.chance(0.1)) extra.age55 = true;
    if (R.chance(0.2)) extra.withheld = { fed: R.chance(0.5) ? R.odd(0, 60000) : null, ny: w === 'NY' && R.chance(0.6) ? R.odd(0, 20000) : null,
      nj: R.chance(0.5) ? R.odd(0, 15000) : null };
    return spouse(w, s, extra);
  };
  const deps = [];
  const nd = R.pick([0, 0, 1, 1, 2, 3, 4]);
  for (let i = 0; i < nd; i++) {
    const d = kid(R.int(0, 25), R.chance(0.2));
    if (status === 'separate' && R.chance(0.7)) d.claimedBy = R.pick([0, 1, 0, 1, 2, 'x', null]);
    deps.push(d);
  }
  const inp = fsInput(year, status, [mk(), mk()], {
    dependents: deps, childcare: R.chance(0.4) ? R.odd(0, 16000) : 0,
    dcfsa: { amount: R.chance(0.3) ? R.pick([R.odd(0, 7600), 2500, 3750, 5000, 7500]) : 0, spouse: R.pick([0, 1]) },
    interest: R.chance(0.5) ? R.logu(1, 300000) : 0, stGains: R.chance(0.3) ? R.logu(1, 200000) : 0,
    ltGains: R.chance(0.4) ? R.logu(1, 900000) : 0, donations: R.chance(0.4) ? R.logu(1, 120000) : 0,
    propertyTax: R.chance(0.6) ? R.odd(0, 40000) : 0, mortgageInterest: R.chance(0.5) ? R.odd(0, 60000) : 0,
    hsaCoverage: R.pick(['family', 'self', undefined])
  });
  inp.ordDividends = R.chance(0.5) ? R.logu(1, 200000) : 0;
  inp.qualDividends = R.chance(0.8) ? Math.round(inp.ordDividends * R() * 100) / 100 : inp.ordDividends;
  if (R.chance(0.3)) inp.options.ny2026CharityUsesFederalFloor = false;
  if (inp.hsaCoverage === undefined) delete inp.hsaCoverage;
  if (status === 'separate' && R.chance(0.6)) {
    const share = () => R.pick([0, 1, 0.5, R.odd(0, 1), undefined]);
    inp.allocation = { investmentShareA: share(), propertyTaxShareA: share(), mortgageShareA: share(), donationShareA: share() };
    if (R.chance(0.5)) inp.allocation.childcareSpouse = R.pick([0, 1]);
    Object.keys(inp.allocation).forEach(k => inp.allocation[k] === undefined && delete inp.allocation[k]);
  }
  return inp;
}

function fsGrid(R, status, year) {
  const out = [];
  const incomes = [0, 9000, 18000, 30000, 45000, 65000, 90000, 130000, 200000, 320000, 520000, 900000, 2500000];
  const mixes = [['NJ', 'none'], ['NY', 'none'], ['NJ', 'NJ'], ['NY', 'NJ'], ['NJ', 'NY'], ['NY', 'NY']];
  const kids = [[], [4], [2, 9], [1, 6, 14], [17, 20]];
  const items = [{}, { propertyTax: 12000, mortgageInterest: 18000, donations: 3000 },
    { interest: 4000, ordDividends: 6000, qualDividends: 5000, ltGains: 25000 }];
  for (const inc of incomes) for (const m of mixes) for (const ks of kids) for (const it of items) {
    if (status !== 'separate' && m[1] !== 'none' && m[1] !== 'NJ') continue;
    const split = R.pick([1, 0.7, 0.5]);
    const a = m[0] === 'none' ? 0 : Math.round(inc * split), b = m[1] === 'none' ? 0 : inc - a;
    const deps = ks.map((age, i) => (status === 'separate' ? Object.assign(kid(age), { claimedBy: i % 2 }) : kid(age)));
    const inp = fsInput(year, status, [spouse(m[0], a, { k401: Math.min(a, 6000) }), spouse(m[1], b)],
      Object.assign({ dependents: deps, childcare: ks.some(x => x < 13) ? 6000 : 0 }, it));
    out.push({ set: `fs-${status}-grid`, label: `${status} ${year} grid ${inc} ${m.join('/')} kids ${ks.join(',')}`, input: inp });
  }
  return out;
}

// Allocation and claimant inputs at their extremes and defaults (separate), and Spouse-2 noise that one-person
// statuses must ignore.
function fsAlloc(R, status, year, n) {
  const out = [];
  const shareVals = [0, 1, 0.5, 0.25, 0.75, -0.3, 1.4, '0.5', true, null, undefined];
  for (let i = 0; i < n; i++) {
    const inp = fsDraw(R, status, year);
    if (status === 'separate') {
      const a = {};
      for (const k of ['investmentShareA', 'propertyTaxShareA', 'mortgageShareA', 'donationShareA']) {
        const v = R.pick(shareVals);
        if (v !== undefined) a[k] = v;
      }
      const cc = R.pick([0, 1, 2, 'a', null, undefined]);
      if (cc !== undefined) a.childcareSpouse = cc;
      if (R.chance(0.1)) inp.allocation = R.pick([null, 'x', []]);
      else inp.allocation = a;
      inp.dependents.forEach(d => { const c = R.pick([0, 1, undefined, -1, 'b', null]); if (c === undefined) delete d.claimedBy; else d.claimedBy = c; });
      if (R.chance(0.3) && inp.allocation && typeof inp.allocation === 'object' && !Array.isArray(inp.allocation)) {
        inp.interest = 1001; inp.allocation.investmentShareA = 0.3333;
      }
    } else {
      inp.spouses[1] = R.pick([spouse('NY', 250000, { hsa: 4000 }), spouse('XX', -5), { workState: 'NJ', salary: 'abc' }, {}]);
      inp.allocation = { investmentShareA: R.pick([0, 1, 7]), childcareSpouse: 1 };
      inp.dependents.forEach(d => { d.claimedBy = R.pick([0, 1, 9]); });
      inp.dcfsa.spouse = 1;
    }
    out.push({ set: `fs-${status}-alloc`, label: `${status} ${year} allocation extremes #${i}`, input: inp });
  }
  return out;
}

// Only Spouse 1 works (separate: the other spouse files with investment income only, or nothing).
function fsOneWorks(R, status, year, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const inp = fsDraw(R, status, year);
    inp.spouses[R.pick([0, 1])] = spouse('none', 0);
    if (R.chance(0.5)) inp.spouses[0].workState = R.pick(['NY', 'NJ']), inp.spouses[0].salary = R.logu(5000, 900000);
    out.push({ set: `fs-${status}-onework`, label: `${status} ${year} one spouse works #${i}`, input: inp });
  }
  return out;
}

const FS_MIN_PER_STATUS_YEAR = 8000;
function fsSets() {
  const R = rng(20301209);
  const all = [];
  for (const year of FS_YEARS) for (const status of FS_STATUSES) {
    const part = [...fsPins(year, status), ...fsGrid(R, status, year), ...fsAlloc(R, status, year, 1200),
      ...fsOneWorks(R, status, year, 800)];
    const nFuzz = Math.max(2500, FS_MIN_PER_STATUS_YEAR + 200 - part.length);
    for (let i = 0; i < nFuzz; i++) {
      part.push({ set: `fs-${status}-fuzz`, label: `${status} ${year} fuzz #${i}`, input: fsDraw(R, status, year) });
    }
    all.push(...part);
  }
  // unknown filingStatus values: computed as joint with a warning
  for (let i = 0; i < 300; i++) {
    const year = FS_YEARS[i % 2];
    const inp = fsDraw(R, 'joint', year);
    inp.filingStatus = R.pick(['married', 'SINGLE', '', 'mfs', 1, 0, true, 'Joint', 'head']);
    delete inp.allocation;
    all.push({ set: 'fs-unknown', label: `unknown status ${JSON.stringify(inp.filingStatus)} #${i}`, input: inp });
  }
  // filingStatus "joint" given explicitly
  for (let i = 0; i < 300; i++) {
    const inp = fsDraw(R, 'joint', FS_YEARS[i % 2]);
    delete inp.allocation;
    all.push({ set: 'fs-joint-explicit', label: `explicit joint #${i}`, input: inp });
  }
  return all;
}

// ---------------------------------------------------------------- AMT and the 2026 itemized limitation
// docs/spec.md section 6 "AMT and the itemized limitation" (research 25): in 2026 an itemizer's Form 6251 line 3 is
// minus R, the itemized limitation reduction, on every filing status. Targets: itemizers above the limitation start
// with AMT in play (large long-term gains next to wages, property tax and mortgage so Schedule A itemizes and the
// state and local tax line sits at its floor), AMT income at the exemption phase-out start and end, and the point
// where AMT equals regular tax (under the new rule and, for 2026, under the draft-form rule without line 3).
// 2025 runs the same households as a control (no limitation, line 3 = 0). Pins are placed with a small analytic
// federal model below (no engine steering); the model assumes the state and local tax floor and rate-schedule tax, so
// pins are labelled "approx". Own seed, appended after everything above.
const AL_RATES = [0.10, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];
const AL = {   // docs/spec.md section 14.1 (research 14 Tables 1, 3, 4, 9; research 01, 07 for joint)
  2025: {
    starts: { joint: [23850, 96950, 206700, 394600, 501050, 751600], ...FS[2025].fedStart },
    std: { joint: 31500, ...FS[2025].std }, qd6: { joint: 96700, ...FS[2025].qd6 }, qd13: { joint: 600050, ...FS[2025].qd13 },
    sec68: null, charityFloor: 0,
    amtEx: { joint: 137000, single: 88100, hoh: 88100, separate: 68500 },
    amtStart: { joint: 1252700, single: 626350, hoh: 626350, separate: 626350 }, amtRate: 0.25,
    amtBreak: { joint: [239100, 4782], single: [239100, 4782], hoh: [239100, 4782], separate: [119550, 2391] },
    amtZero: { separate: 900350 }
  },
  2026: {
    starts: { joint: [24800, 100800, 211400, 403550, 512450, 768700], ...FS[2026].fedStart },
    std: { joint: 32200, ...FS[2026].std }, qd6: { joint: 98900, ...FS[2026].qd6 }, qd13: { joint: 613700, ...FS[2026].qd13 },
    sec68: { joint: 768700, ...FS[2026].sec68 }, charityFloor: 0.005,
    amtEx: { joint: 140200, single: 90100, hoh: 90100, separate: 70100 },
    amtStart: { joint: 1000000, single: 500000, hoh: 500000, separate: 500000 }, amtRate: 0.5,
    amtBreak: { joint: [244500, 4890], single: [244500, 4890], hoh: [244500, 4890], separate: [122250, 2445] },
    amtZero: { separate: 640200 }
  }
};
const AL_STATUSES = ['joint', 'single', 'hoh', 'separate'];
const AL_SEC68_2026 = AL[2026].sec68;

function alOrdTax(C, st, x) {
  const s = [0, ...C.starts[st]];
  let t = 0;
  for (let i = 0; i < AL_RATES.length; i++) {
    const hi = i + 1 < s.length ? s[i + 1] : Infinity;
    if (x > s[i]) t += (Math.min(x, hi) - s[i]) * AL_RATES[i];
  }
  return t;
}
function alAmt2628(C, st, x) {
  const [brk, sub] = C.amtBreak[st];
  return x <= brk ? x * 0.26 : x * 0.28 - sub;
}
// Federal regular tax and Form 6251 for an itemizing household with wages, long-term gains and qualified dividends.
// h: { wages, ltg, qd, mortgage, donations }. lineThree: true = new rule (line 3 = -R), false = draft form literally.
function alFed(year, st, h, lineThree) {
  const C = AL[year];
  const agi = h.wages + h.ltg + h.qd, cg = h.ltg + h.qd;
  const salt = st === 'separate' ? 5000 : 10000;
  const charity = C.charityFloor ? Math.max(0, Math.round(Math.round(h.donations) - agi * C.charityFloor)) : Math.round(h.donations);
  const D = salt + h.mortgage + charity;
  let l18 = D;
  if (C.sec68) l18 = Math.round(D - Math.min(D, Math.max(0, agi - C.sec68[st])) * 0.054);
  const R = D - l18;
  const ti = Math.max(0, agi - l18), l5 = Math.max(0, ti - cg);
  const q6 = C.qd6[st], q13 = C.qd13[st];
  const l9 = Math.min(ti, q6) - Math.min(l5, Math.min(ti, q6)), l10 = Math.min(ti, cg);
  const l17 = Math.min(l10 - l9, Math.max(0, Math.min(ti, q13) - (l5 + l9)));
  const reg = Math.round(Math.min(0.15 * l17 + 0.20 * (l10 - l9 - l17) + alOrdTax(C, st, l5), alOrdTax(C, st, ti)));
  let l4 = agi - l18 + salt - (lineThree ? R : 0);
  const zp = C.amtZero[st];
  if (zp && l4 > zp) l4 = Math.round(l4 + Math.min(C.amtRate * (l4 - zp), C.amtEx[st]));
  const ex = Math.max(0, Math.round(C.amtEx[st] - Math.max(0, l4 - C.amtStart[st]) * C.amtRate));
  const l6 = Math.max(0, l4 - ex);
  let tmt = alAmt2628(C, st, l6);
  if (cg > 0 && l6 > 0) {
    const f22 = Math.min(l6, cg), f21 = Math.max(0, q6 - l5), f23 = Math.min(f21, f22);
    const f30 = Math.min(f22 - f23, Math.max(0, q13 - (f21 + l5)));
    tmt = Math.min(alAmt2628(C, st, l6 - f22) + 0.15 * f30 + 0.20 * (f22 - f23 - f30), tmt);
  }
  return { agi, R, amti: l4, reg, tmt, amt: Math.max(0, Math.round(tmt) - reg) };
}
// Long-term gain amounts (whole dollars) where tentative minimum tax minus regular tax changes sign.
function alCrossings(year, st, h, lineThree) {
  const g = L => { const r = alFed(year, st, Object.assign({}, h, { ltg: L }), lineThree); return r.tmt - r.reg > 0; };
  const out = [];
  let prevL = 0, prev = g(0);
  for (let i = 1; i <= 240; i++) {
    const L = Math.round(1000 * Math.pow(10000, i / 240));        // 1,000 to 10,000,000
    const cur = g(L);
    if (cur !== prev) {
      let lo = prevL, hi = L;                                     // g(lo) = prev, g(hi) = cur
      while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2); if (g(m) === prev) lo = m; else hi = m; }
      out.push({ L: hi, owes: cur });
    }
    prevL = L; prev = cur;
  }
  return out;
}

function alInput(year, st, h, extra) {
  const sepAlloc = { investmentShareA: 1, propertyTaxShareA: 1, mortgageShareA: 1, donationShareA: 1, childcareSpouse: 0 };
  const sps = [spouse('NJ', h.wages), spouse('none', 0)];
  if (st !== 'single' && st !== 'hoh' && h.split && h.split < 1) {
    const a = Math.round(h.wages * h.split);
    sps[0] = spouse('NJ', a); sps[1] = spouse(st === 'separate' ? 'NJ' : 'NY', Math.round((h.wages - a) * 100) / 100);
  }
  const o = { ltGains: h.ltg, qualDividends: h.qd, ordDividends: h.qd, mortgageInterest: h.mortgage, donations: h.donations,
    propertyTax: h.propertyTax == null ? 12000 : h.propertyTax, dependents: st === 'hoh' ? [kid(9)] : [] };
  if (st === 'separate') o.allocation = h.alloc || sepAlloc;
  return fsInput(year, st, sps, Object.assign(o, extra || {}));
}

// Pins where AMT equals regular tax (approx), each base household swept over long-term gains.
function alCrossPins(year, st) {
  const out = [];
  for (const wages of [60000, 150000, 300000, 600000, 1200000]) for (const mortgage of [30000, 60000, 150000]) for (const donations of [0, 40000]) {
    const h = { wages, ltg: 0, qd: 0, mortgage, donations };
    const rules = year === 2026 ? [[true, 'AMT = regular tax'], [false, 'draft-form AMT = regular tax']] : [[true, 'AMT = regular tax']];
    for (const [rule, what] of rules) {
      alCrossings(year, st, h, rule).slice(0, 2).forEach(c => {
        const offs = rule ? [-1000, -100, -1, 0, 1, 100, 1000] : [-1, 0, 1];
        offs.forEach(d => {
          const hh = Object.assign({}, h, { ltg: Math.max(0, c.L + d) });
          const m = alFed(year, st, hh, true);
          out.push({ set: 'amt-limit-cross', label: `${st} ${year} ${what} at gains ${c.L} ${d >= 0 ? '+' : ''}${d} (wages ${wages} mortgage ${mortgage} gifts ${donations}, R ${m.R}, approx)`,
            input: alInput(year, st, hh) });
        });
      });
    }
  }
  return out;
}

// Pins at the AMT exemption phase-out start and end. New rule: AMT income = AGI - (Schedule A before the limitation
// - taxes) = AGI - mortgage with no gifts, so AGI = target + mortgage (2025: the same, no limitation).
function alPhasePins(year, st) {
  const out = [];
  const C = AL[year];
  const start = C.amtStart[st], end = start + C.amtEx[st] / C.amtRate;
  for (const [what, T] of [['phase-out start', start], ['phase-out end', end]]) {
    const m0 = Math.max(30000, AL_SEC68_2026[st] - T + 10000);     // itemizes; keeps R > 0 in 2026
    for (const mortgage of [m0, m0 + 50000, m0 + 120000]) for (const share of [0, 0.5, 0.85]) for (const d of [-100, -1, 0, 1, 100]) {
      const agi = T + d + mortgage, ltg = Math.round(share * agi);
      const h = { wages: agi - ltg, ltg, qd: 0, mortgage, donations: 0 };
      const m = alFed(year, st, h, true);
      out.push({ set: 'amt-limit-phase', label: `${st} ${year} AMT income ${what} ${T} ${d >= 0 ? '+' : ''}${d} (mortgage ${mortgage} gains share ${share}, R ${m.R}, model AMT ${m.amt}, approx)`,
        input: alInput(year, st, h) });
    }
  }
  return out;
}

// Random itemizers above the 2026 limitation start (2025 the same draws), gains-heavy so AMT is often owed.
function alFuzz(R, year, st, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const agi = R.logu(AL_SEC68_2026[st], 6000000);
    const gshare = R.chance(0.15) ? 0 : R.odd(0.2, 0.97);
    const gains = Math.round(agi * gshare * 100) / 100;
    const qd = R.chance(0.4) ? Math.round(gains * R.odd(0, 0.5) * 100) / 100 : 0;
    const h = { wages: Math.round((agi - gains) * 100) / 100, ltg: Math.round((gains - qd) * 100) / 100, qd,
      mortgage: R.odd(5000, 250000), donations: R.chance(0.5) ? R.odd(0, agi * 0.3) : 0, propertyTax: R.odd(0, 45000),
      split: R.pick([1, 1, 0.6, 0.5]) };
    if (st === 'separate') {
      const sh = () => R.pick([1, 1, 0.5, R.odd(0, 1)]);
      h.alloc = { investmentShareA: sh(), propertyTaxShareA: sh(), mortgageShareA: sh(), donationShareA: sh(), childcareSpouse: 0 };
    }
    const extra = R.chance(0.3) ? { interest: R.logu(1, 200000) } : {};
    out.push({ set: 'amt-limit-fuzz', label: `${st} ${year} AMT limitation fuzz #${i}`, input: alInput(year, st, h, extra) });
  }
  return out;
}

function amtLimitSets() {
  const R = rng(20311209);
  const all = [];
  for (const year of [2026, 2025]) for (const st of AL_STATUSES) {
    all.push(...alCrossPins(year, st), ...alPhasePins(year, st), ...alFuzz(R, year, st, year === 2026 ? 300 : 150));
  }
  return all;
}

// ---------------------------------------------------------------- where the household lives (docs/spec.md)
// "draft 14.1" to "draft 14.5" below are docs/spec.md 14.5 to 14.9.
// Homes NY (New York State outside both cities), NYC, Yonkers for every status and year, plus New Jersey homes with a
// Yonkers job. Thresholds are docs/spec.md section 14 tables (research 18, 19, 20), written here as literal data so the
// pins do not depend on either implementation. Pins are analytic: one New York earner with no pre-tax items, so federal
// AGI = salary and IT-201 line 38 = salary - standard deduction - 1,000 per dependent. Appended after every earlier
// set with its own seed, so the earlier scenarios stay byte-identical.
const H_HOMES = ['NY', 'NYC', 'Yonkers'];
const H_STATUSES = ['joint', 'single', 'hoh', 'separate'];
const H_YEARS = [2025, 2026];
const H_NY = {   // draft 14.1 (existing New York amounts, docs/spec.md 14.2)
  std: { joint: 16050, single: 8000, hoh: 11200, separate: 8000 },
  thr: { joint: [17150, 23600, 27900, 161550, 323200, 2155350, 5000000],
    single: [8500, 11700, 13900, 80650, 215400, 1077550, 5000000], hoh: [12800, 17650, 20900, 107650, 269300, 1616450, 5000000],
    separate: [8500, 11700, 13900, 80650, 215400, 1077550, 5000000] },
  table: 65000, agi: [107650, 157650],
  hhAgi: { joint: [5000, 6000, 7000, 20000, 22000, 25000, 28000, 32000], single: [5000, 6000, 7000, 20000, 25000, 28000],
    hoh: [5000, 6000, 7000, 20000, 22000, 25000, 28000, 32000], separate: [5000, 6000, 7000, 20000, 22000, 25000, 28000, 32000] },
  escc: { joint: 110000, single: 75000, hoh: 75000, separate: 55000 },
  care606: [15000, 219000, 750000]
};
const H_NYC = {   // draft 14.5
  brackets: { joint: [21600, 45000, 90000], single: [12000, 25000, 50000], hoh: [14400, 30000, 60000], separate: [12000, 25000, 50000] },
  schoolMaxTi: 500000, schoolFixedAgi: 250000,
  hhAgi: { joint: [15000, 17500, 20000, 22500], single: [10000, 12500], hoh: [15000, 17500, 20000, 22500], separate: [15000, 17500, 20000, 22500] },
  eic: [5000, 7500, 15000, 17500, 20000, 22500, 40000, 42500],
  care: [25000, 25200, 30000],
  elim: { 2025: { joint: [36789, 46350, 54545, 61071, 68403, 75204, 91902, 91902], other: [31503, 36824, 46512, 53711, 59928, 65712, 74565, 88361] },
    2026: { joint: [37765, 47580, 55992, 62691, 70218, 77199, 94340, 94340], other: [32339, 37801, 47746, 55136, 61518, 67455, 76543, 90705] } }
};
const H_YK = [3000, 10000, 20000, 30000];                                        // draft 14.4 Y-203 line 3b edges
const H_NJNR = { joint: 20000, hoh: 20000, single: 10000, separate: 10000 };     // draft 14.3 no-tax threshold
const hSet = (home, status, kind) => `home-${home.toLowerCase()}-${status}-${kind}`;
function hInput(year, status, home, sps, o) {
  const inp = fsInput(year, status, sps, o);
  inp.home = home;
  return inp;
}
const yk = (salary, extra) => spouse('NY', salary, Object.assign({ workInYonkers: true }, extra || {}));
const kidsN = n => [2, 9, 5, 12, 1, 15, 7, 3, 10].slice(0, n).map(a => kid(a));

function homePins(year, status, home) {
  const out = [];
  const std = H_NY.std[status];
  const two = status === 'joint' || status === 'separate';
  const B = () => spouse('none', 0);
  const push = (label, sps, o) => {
    for (const d of [-1, 0, 1]) {
      const s = sps(d);
      out.push({ set: hSet(home, status, 'pin'), label: `${home} ${status} ${year} ${label} ${d < 0 ? 'T-1' : d > 0 ? 'T+1' : 'T'}`,
        input: hInput(year, status, home, s, typeof o === 'function' ? o(d) : clone(o || {})) });
    }
  };
  // IT-201 line 38 targets: New York rate thresholds, Tax Table limit, city brackets, school credit T1 and 500,000
  const tiTargets = [...H_NY.thr[status], H_NY.table, ...H_NYC.brackets[status], H_NYC.schoolMaxTi];
  for (const T of tiTargets) {
    push(`line 38 ${T}`, d => [spouse('NY', T + d + std), B()]);
    push(`line 38 ${T} with 2 children`, d => [spouse('NY', T + d + std + 2000), B()], { dependents: kidsN(2), childcare: 4000 });
    if (two) push(`line 38 ${T} spouse 2 NJ`, d => [spouse('NY', T + d + std), spouse('NJ', 30000)]);
  }
  // federal AGI targets
  const agiTargets = [...H_NY.agi, ...H_NY.hhAgi[status], ...H_NYC.hhAgi[status], H_NYC.schoolFixedAgi];
  for (const T of agiTargets) push(`AGI ${T}`, d => [spouse('NY', T + d), B()], { dependents: kidsN(1) });
  for (const T of H_NYC.eic) push(`city EIC edge AGI ${T}`, d => [spouse('NY', T + d), B()], { dependents: kidsN(2) });
  for (const T of H_NYC.care) push(`city care AGI ${T}`, d => [spouse('NY', T + d), two ? spouse('NY', 0) : B()],
    { dependents: [kid(2), kid(8)], childcare: 5000 });
  for (const T of H_NYC.care) if (status === 'joint') push(`city care AGI ${T} two earners`, d => [spouse('NY', T + d - 8000), spouse('NY', 8000)],
    { dependents: [kid(1), kid(3), kid(10)], childcare: 7000 });
  const elim = H_NYC.elim[year][status === 'joint' ? 'joint' : 'other'];
  elim.forEach((T, i) => {
    push(`elimination ${i + 1} dependents AGI ${T}`, d => [spouse('NY', T + d), B()], { dependents: kidsN(i + 1) });
    push(`elimination ${i + 1} dependents AGI ${T} + 5000`, d => [spouse('NY', T + 5000 + d), B()], { dependents: kidsN(i + 1) });
  });
  const e = H_NY.escc[status];
  for (const T of [e, e + 999, e + 1000, e + 61000]) push(`ESCC AGI ${T}`, d => [spouse('NY', T + d), B()], { dependents: [kid(1), kid(4), kid(16)] });
  for (const T of H_NY.care606) push(`606(c-2) AGI ${T}`, d => [spouse('NY', T + d - (status === 'joint' ? 9000 : 0)), status === 'joint' ? spouse('NY', 9000) : B()],
    { dependents: [kid(3), kid(11)], childcare: 7000 });
  for (const T of H_YK) {
    push(`Yonkers job wages ${T}`, d => [yk(T + d), B()]);
    if (two) push(`Yonkers jobs both ${T}`, d => [yk(T + d), yk(T)]);
    push(`Yonkers job wages ${T} with children`, d => [yk(T + d), B()], { dependents: [kid(2), kid(6)], childcare: 2000 });
  }
  const nt = H_NJNR[status];
  push(`NJ-1040NR line 29A ${nt}`, d => [spouse('NJ', nt + d), B()]);
  if (two) push(`NJ-1040NR line 29A ${nt} with NY spouse`, d => [spouse('NJ', nt + d), spouse('NY', 40000)]);
  return out;
}

function homeGrid(R, year, status, home) {
  const out = [];
  const incomes = [0, 9000, 18000, 30000, 45000, 65000, 90000, 130000, 200000, 320000, 520000, 900000, 2500000];
  const W = { NY: s => spouse('NY', s), NJ: s => spouse('NJ', s), YK: s => yk(s), none: () => spouse('none', 0) };
  const mixes = status === 'single' || status === 'hoh' ? [['NY'], ['NJ'], ['YK'], ['none']]
    : [['NY', 'none'], ['NJ', 'none'], ['YK', 'none'], ['NY', 'NJ'], ['NJ', 'NY'], ['NY', 'NY'], ['YK', 'NJ'], ['YK', 'YK'], ['none', 'NJ']];
  const kids = [[], [2], [4], [2, 5, 9], [1, 3, 12, 16], [17, 20]];   // under 4, 4 to 16, 17 and over (draft section 2)
  for (const inc of incomes) for (const m of mixes) for (const ks of kids) {
    const split = R.pick([1, 0.7, 0.5]);
    const a = m[0] === 'none' ? 0 : Math.round(inc * (m.length > 1 && m[1] !== 'none' ? split : 1));
    const b = m.length > 1 && m[1] !== 'none' ? inc - a : 0;
    const deps = ks.map((age, i) => (status === 'separate' ? Object.assign(kid(age), { claimedBy: i % 2 }) : kid(age)));
    const sps = [W[m[0]](a, { k401: Math.min(a, 6000) }), m.length > 1 ? W[m[1]](b) : spouse('none', 0)];
    if (m[0] !== 'none') sps[0].k401 = Math.min(a, 6000);
    out.push({ set: hSet(home, status, 'grid'), label: `${home} ${status} ${year} grid ${inc} ${m.join('/')} kids ${ks.join(',')}`,
      input: hInput(year, status, home, sps, { dependents: deps, childcare: ks.some(x => x < 13) ? R.pick([3000, 6000, 12000]) : 0 }) });
  }
  return out;
}

function homeItemizers(R, year, status, home) {
  const out = [];
  const incomes = [40000, 90000, 150000, 260000, 480000, 1200000, 12000000];
  const items = [{ propertyTax: 12000, mortgageInterest: 18000, donations: 3000 }, { propertyTax: 30000, mortgageInterest: 45000, donations: 25000 },
    { propertyTax: 6000, mortgageInterest: 0, donations: 0 }, { propertyTax: 25000, mortgageInterest: 30000, donations: 400000 }];
  const mixes = status === 'single' || status === 'hoh' ? [['NY'], ['NJ'], ['YK']] : [['NY', 'none'], ['NY', 'NJ'], ['YK', 'NY'], ['NJ', 'NJ']];
  for (const inc of incomes) for (const it of items) for (const m of mixes) {
    const W = { NY: s => spouse('NY', s), NJ: s => spouse('NJ', s), YK: s => yk(s), none: () => spouse('none', 0) };
    const a = m.length > 1 && m[1] !== 'none' ? Math.round(inc * 0.6) : inc;
    const sps = [W[m[0]](a), m.length > 1 ? W[m[1]](inc - a) : spouse('none', 0)];
    const o = Object.assign({ dependents: R.chance(0.5) ? [kid(R.int(0, 16))] : [], interest: R.pick([0, 2500, 40000]) }, it);
    if (R.chance(0.3)) o.options = { ny2026CharityUsesFederalFloor: R.chance(0.5), niitStateTaxAllocation: 'prorate' };
    const inp = hInput(year, status, home, sps, o);
    if (o.options) inp.options = o.options;
    out.push({ set: hSet(home, status, 'itemize'), label: `${home} ${status} ${year} itemizer ${inc} ${m.join('/')}`, input: inp });
  }
  return out;
}

// Random households (fsDraw) moved to a home, with Yonkers jobs, city and Yonkers withholding added.
function homeDraw(R, year, status, home) {
  const inp = fsDraw(R, status, year);
  inp.home = home;
  inp.spouses.forEach(s => {
    if (s.workState === 'NY' && R.chance(0.3)) s.workInYonkers = true;
    else if (R.chance(0.02)) s.workInYonkers = R.pick([true, 'true', 1]);
    if (R.chance(0.2)) {
      s.withheld = Object.assign({}, s.withheld || {});
      s.withheld.nyc = R.chance(0.6) ? R.odd(0, 9000) : null;
      s.withheld.yonkers = R.chance(0.4) ? R.odd(0, 1500) : null;
      if (R.chance(0.3)) s.withheld.nj = R.odd(0, 8000);
    }
  });
  if (R.chance(0.15)) inp.dependents.forEach(d => { if (R.chance(0.5)) d.age = R.pick([3, 4, 5, 12, 13, 16, 17]); });
  return inp;
}

function homeAlloc(R, year, home, n) {
  return fsAlloc(R, 'separate', year, n).map((s, i) => {
    s.input.home = home;
    s.input.spouses.forEach(sp => { if (sp.workState === 'NY' && R.chance(0.3)) sp.workInYonkers = true; });
    return { set: hSet(home, 'separate', 'alloc'), label: `${home} separate ${year} allocation extremes #${i}`, input: s.input };
  });
}

// New Jersey home (or home missing) with one or two Yonkers jobs: one and two Schedules NJ-COJ, the cap at low income.
function njYonkers(R, year, status, n) {
  const out = [];
  const homeOf = () => R.pick(['NJ', 'NJ', undefined]);
  for (const T of H_YK) for (const d of [-1, 0, 1]) for (const other of ['none', 'NJ', 'NY', 'YK']) {
    if ((status === 'single' || status === 'hoh') && other !== 'none') continue;
    const b = other === 'none' ? spouse('none', 0) : other === 'YK' ? yk(25000) : spouse(other, 40000);
    const inp = fsInput(year, status, [yk(T + d), b], { dependents: R.chance(0.5) ? [kid(R.int(0, 16))] : [] });
    const h = homeOf(); if (h !== undefined) inp.home = h;
    out.push({ set: `nj-yonkers-${status}-pin`, label: `NJ ${status} ${year} Yonkers wages ${T} ${d} other ${other}`, input: inp });
  }
  for (let i = 0; i < n; i++) {
    const inp = fsDraw(R, status, year);
    const h = homeOf(); if (h !== undefined) inp.home = h;
    const j = R.pick([0, 0, 1]);
    const s = inp.spouses[status === 'single' || status === 'hoh' ? 0 : j];
    s.workState = 'NY'; s.workInYonkers = true;
    if (s.salary === 0 || R.chance(0.3)) s.salary = R.chance(0.4) ? R.odd(0, 40000) : R.logu(5000, 900000);
    if (status !== 'single' && status !== 'hoh' && R.chance(0.3)) inp.spouses[1 - j].workInYonkers = inp.spouses[1 - j].workState === 'NY';
    if (R.chance(0.15)) { s.withheld = Object.assign({}, s.withheld || {}); s.withheld.yonkers = R.odd(0, 900); }
    out.push({ set: `nj-yonkers-${status}-fuzz`, label: `NJ ${status} ${year} Yonkers fuzz #${i}`, input: inp });
  }
  return out;
}

const HOME_MIN_PER_STATUS_YEAR = 4100;
function homeSets() {
  const R = rng(20321210);
  const all = [];
  for (const year of H_YEARS) for (const home of H_HOMES) for (const status of H_STATUSES) {
    const part = [...homePins(year, status, home), ...homeGrid(R, year, status, home), ...homeItemizers(R, year, status, home)];
    if (status === 'separate') part.push(...homeAlloc(R, year, home, 300));
    const nFuzz = Math.max(800, HOME_MIN_PER_STATUS_YEAR - part.length);
    for (let i = 0; i < nFuzz; i++) {
      part.push({ set: hSet(home, status, 'fuzz'), label: `${home} ${status} ${year} fuzz #${i}`, input: homeDraw(R, year, status, home) });
    }
    all.push(...part);
  }
  for (const year of H_YEARS) for (const status of H_STATUSES) all.push(...njYonkers(R, year, status, 450));
  // unknown home values: computed as New Jersey with a warning (draft section 3 check 0b)
  for (let i = 0; i < 200; i++) {
    const inp = fsDraw(R, R.pick(H_STATUSES), H_YEARS[i % 2]);
    inp.home = R.pick(['nyc', 'ny', 'NJ ', 'New York', 'yonkers', 5, true, '', 'NYC ']);
    all.push({ set: 'home-unknown', label: `unknown home ${JSON.stringify(inp.home)} #${i}`, input: inp });
  }
  return all;
}

// ---------------------------------------------------------------- married filing separately loops that may not settle
// Orchestrator ruling 3 (now docs/spec.md section 1, rule L6): a pair choice that flips each pass. Aimed
// at the region where it happens: itemized deductions near the separate standard deduction on federal (15,750 in
// 2025, 16,100 in 2026, docs/spec.md 14.1) and on New York (8,000, docs/spec.md 14.2), large state taxes (federal AGI above
// the separate IT-196 limitation start, 204,400, so IT-196 line 45 moves with the tax paid), one and two New York
// returns, all four homes, both years. No implementation is called; plain seeded draws.
const MU_HOMES = ['NJ', 'NY', 'NYC', 'Yonkers'];
const MU_FED_STD = { 2025: 15750, 2026: 16100 };
const MU_NY_STD = 8000;
const MU_PER_HOME_YEAR = 260;
const MU_MIXES = { NJ: [['NY', 'NY'], ['NY', 'NJ'], ['NJ', 'NY'], ['NY', 'none'], ['none', 'NY']],
  NY: [['NY', 'NY'], ['NY', 'NJ'], ['NJ', 'NY'], ['NY', 'none'], ['NJ', 'NJ']] };
function muDraw(R, year, home) {
  const mix = R.pick(MU_MIXES[home === 'NJ' ? 'NJ' : 'NY']);
  const sps = mix.map(ws => {
    if (ws === 'none') return spouse('none', 0);
    const sal = R.chance(0.8) ? R.logu(205000, 1200000) : R.logu(40000, 205000);
    const extra = ws === 'NY' && R.chance(0.2) ? { workInYonkers: true } : {};
    if (R.chance(0.1)) extra.k401 = R.int(0, 23500);
    return spouse(ws, sal, extra);
  });
  // one return's computed tax drives the loop; entered withholding fixes it, so it is rare and on one spouse only
  if (R.chance(0.12)) { const s = sps[R.int(0, 1)]; s.withheld = Object.assign({}, s.withheld, { [R.pick(['ny', 'nj', 'nyc', 'yonkers'])]: R.odd(0, 30000) }); }
  const target = R.pick(['fed', 'ny', 'both']);
  // federal: SALT at the 5,000 separate floor plus mortgage and gifts near the standard deduction (x2 households)
  const fedNear = 2 * (MU_FED_STD[year] - 5000) + R.odd(-6000, 6000);
  const nyNear = 2 * MU_NY_STD + R.odd(-8000, 12000);
  const o = { dependents: Array.from({ length: R.pick([0, 0, 1, 2]) }, () => kid(R.int(0, 17))) };
  if (target === 'fed') { o.mortgageInterest = Math.max(0, fedNear); o.propertyTax = R.odd(0, 20000); }
  else if (target === 'ny') { o.propertyTax = R.odd(0, nyNear); o.mortgageInterest = Math.max(0, Math.round((nyNear - o.propertyTax) * 100) / 100); }
  else { o.mortgageInterest = Math.max(0, fedNear); o.propertyTax = Math.max(0, Math.round((nyNear - o.mortgageInterest) * 100) / 100); }
  if (R.chance(0.3)) o.donations = R.odd(0, 6000);
  o.allocation = { propertyTaxShareA: R.chance(0.3) ? R.pick([0, 1, 0.5]) : Math.round(R() * 100) / 100,
    mortgageShareA: R.chance(0.5) ? R.pick([0, 1]) : Math.round(R() * 100) / 100, donationShareA: R.pick([0, 0.5, 1]) };
  const inp = fsInput(year, 'separate', sps, o);
  inp.home = home;
  return inp;
}
function mfsUnsettledSets() {
  const R = rng(20321210);
  const all = [];
  for (const year of H_YEARS) for (const home of MU_HOMES) for (let i = 0; i < MU_PER_HOME_YEAR; i++) {
    all.push({ set: `mfs-unsettled-${home.toLowerCase()}-region`, label: `${home} separate ${year} loop region #${i}`, input: muDraw(R, year, home) });
  }
  // Households where the pair choice is known to flip every pass (the flip window is about 40 dollars of mortgage, too
  // narrow for blind draws); inputs only, from tests/diff/mfs-unsettled-pins.json.
  const pins = JSON.parse(fs.readFileSync(path.join(__dirname, 'mfs-unsettled-pins.json'), 'utf8')).households;
  pins.forEach((h, i) => {
    const sps = h.spouses.map(x => spouse(x.workState, x.salary, x.workInYonkers === true ? { workInYonkers: true } : {}));
    const inp = fsInput(h.year, 'separate', sps, { propertyTax: h.propertyTax, mortgageInterest: h.mortgageInterest,
      allocation: h.allocation });
    inp.home = h.home;
    all.push({ set: `mfs-unsettled-${inp.home.toLowerCase()}-pin`, label: `${inp.home} separate ${inp.year} pair choice flips each pass #${i}`, input: inp });
  });
  return all;
}

// ---------------------------------------------------------------- city school credit income limit (ruling 13)
// IT-201 line 69a is 0 when the return's federal AGI is above 500,000 even with line 47 at most 500,000 (draft
// "Orchestrator rulings" 13, IT-201-I 2025 line 69a). The home pins aim at line 47 only, so federal AGI here is
// 499,999 / 500,000 / 500,001 with line 47 below 500,000 (standard deduction, dependents). Separate: spouse A's own
// AGI is on the edge while the couple's combined AGI is above it. No random draws.
const SCHOOL_AGI_LIMIT = 500000;
function schoolAgiSets() {
  const out = [];
  for (const year of H_YEARS) for (const status of H_STATUSES) {
    const two = status === 'joint' || status === 'separate';
    const push = (label, sps, o) => {
      for (const d of [-1, 0, 1]) {
        out.push({ set: `home-nyc-${status}-school-agi-pin`,
          label: `NYC ${status} ${year} school credit AGI ${SCHOOL_AGI_LIMIT} ${label} ${d < 0 ? 'T-1' : d > 0 ? 'T+1' : 'T'}`,
          input: hInput(year, status, 'NYC', sps(d), clone(o || {})) });
      }
    };
    const T = SCHOOL_AGI_LIMIT;
    push('one earner', d => [spouse('NY', T + d), spouse('none', 0)]);
    push('one earner 2 children', d => [spouse('NY', T + d), spouse('none', 0)], { dependents: kidsN(2), childcare: 4000 });
    if (status === 'joint') push('two earners', d => [spouse('NY', T + d - 120000), spouse('NJ', 120000)]);
    if (two) push('spouse 2 NY 30000', d => [spouse('NY', T + d - (status === 'joint' ? 30000 : 0)), spouse('NY', 30000)]);
  }
  return out;
}

// ---------------------------------------------------------------- withholding helper (docs/spec.md section 16)
// Sets plan-*: paystub and withholdingPlan inputs on households of every status, home, work state and year. Appended
// after every earlier set with its own seed. Withholding is steered with the engine's year tax (values only; the
// helper never changes them) so that each tax lands on a chosen remaining amount: shortfall, excess, zero or a pinned
// boundary. Steered pins are exact for the engine version present at generation time; fuzz depends only on the seed.
const PL_FREQS = ['weekly', 'biweekly', 'semimonthly', 'monthly'];
const PL_N = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 };          // draft section 10, Table 3
const PL_M = { weekly: 53, biweekly: 27, semimonthly: 24, monthly: 12 };          // draft section 10, C4
const PL_TAXES = ['fed', 'ny', 'nyc', 'yonkers', 'nj'];
const PL_HOMES = ['NJ', 'NY', 'NYC', 'Yonkers'];
const PL_STATUSES = ['joint', 'single', 'hoh', 'separate'];
const PL_YEARS = [2025, 2026];
const PL_JOBS = ['NY', 'NYY', 'NJ', 'none'];        // NYY: New York job in Yonkers
const PL_WARN_PCT = 50;
const plGroups = st => (st === 'separate' ? [[0], [1]] : st === 'single' || st === 'hoh' ? [[0]] : [[0, 1]]);
function plSpouse(job, salary) {
  if (job === 'none') return spouse('none', 0);
  return spouse(job === 'NJ' ? 'NJ' : 'NY', salary, job === 'NYY' ? { workInYonkers: true } : {});
}
function plInput(year, status, home, jobs, salaries, o) {
  const sps = jobs.map((j, i) => plSpouse(j, salaries[i]));
  const inp = base(year, o);
  inp.filingStatus = status;
  inp.home = home;
  inp.spouses = sps;
  if (status === 'hoh' && !inp.dependents.length) inp.dependents = [kid(6)];
  return inp;
}
// draft section 5: (required, optional, has a form line) for a person by job and home
function plRole(job, home, j) {
  const ny = job === 'NY' || job === 'NYY', nj = job === 'NJ', ykw = job === 'NYY' && home !== 'Yonkers';
  if (job === 'none') return [false, false, false];
  if (j === 'fed') return [true, false, true];
  if (j === 'ny') return [ny, nj && home !== 'NJ', ny];
  if (j === 'nyc') return [home === 'NYC' && ny, home === 'NYC' && nj, home === 'NYC' && ny];
  if (j === 'yonkers') return [(home === 'Yonkers' && ny) || ykw, home === 'Yonkers' && nj, home === 'Yonkers' && ny];
  return [nj, home === 'NJ' && ny, nj];
}
// Year tax per return and tax (draft section 7.1) plus the section 8 inputs, from the engine's values (no paystub).
function plTaxes(inp) {
  const x = clone(inp);
  x.spouses.forEach(s => { delete s.paystub; });
  delete x.withholdingPlan;
  let r;
  try { r = E.computeTaxes(x); } catch (e) { return null; }
  const vs = inp.filingStatus === 'separate' ? r.returns.map(t => t.values) : [r.values];
  return vs.map(v => ({ fed: v.fed_total_tax - v.fed_addl_medicare_withheld, ny: v.ny_tax, nyc: v.nyc_tax,
    yonkers: v.yonkers_tax, nj: v.nj_total_tax, fedTotal: v.fed_total_tax, addl: v.fed_addl_medicare_withheld,
    njCredits: v.nj_property_credit + v.nj_eitc + v.nj_care_credit + v.nj_ctc, v }));
}
const toMoney = c => Math.round(c) / 100;     // whole cents as a dollar amount with at most 2 decimals
// One person's stub skeleton: frequency, paychecks left n, before the change b, pay per paycheck in cents.
function plStub(R, freq, o) {
  o = o || {};
  const M = PL_M[freq];
  const n = o.n != null ? o.n : R.chance(0.1) ? R.pick([0, 1, M]) : R.int(0, M);
  const b = o.b != null ? o.b : R.chance(0.6) ? 0 : R.int(0, n);
  const pay = o.pay != null ? o.pay : R.int(30000, 1500000);
  return { freq, n, b, pay, td: {}, pc: {} };
}
// Steer tax j on one return to land `remaining` on target (whole dollars), spreading the projection over the holders.
// Returns false when the target needs a negative projection.
function plSteer(R, people, j, T, target, o) {
  o = o || {};
  const proj = T - target;
  if (proj < 0) return false;
  const holders = people.filter(p => p.stub && p.roles[j][0]);
  const hs = holders.length ? holders : people.filter(p => p.stub && p.roles[j][1]).slice(0, o.optional ? 2 : 0);
  if (!hs.length) return proj === 0;
  let cents = proj * 100 + (o.jitter != null ? o.jitter : R.chance(0.2) ? R.pick([-50, 49, R.int(-50, 49)]) : 0);
  if (cents < 0) cents = 0;
  hs.forEach((p, k) => {
    const st = p.stub;
    const last = k === hs.length - 1;
    const share = last ? cents : Math.floor(cents * R());
    // per-check part first, the rest is "so far"
    const pcMax = st.n > 0 ? Math.floor(share / st.n) : 0;
    const pc = o.pc != null && o.pc[p.i] != null ? Math.min(o.pc[p.i], pcMax) : R.chance(0.1) ? 0 : R.int(0, Math.min(pcMax, Math.round(st.pay * 0.4)));
    st.pc[j] = pc;
    st.td[j] = share - pc * st.n;
    cents -= share;
  });
  return true;
}
function plWrite(st, keep) {
  const s = { frequency: st.freq, checksLeft: st.n, payPerCheck: toMoney(st.pay), withheldToDate: {}, withheldPerCheck: {} };
  if (st.b || (keep && keep.b0)) s.checksBeforeChange = st.b;
  PL_TAXES.forEach(j => {
    if (st.td[j] != null) s.withheldToDate[j] = toMoney(st.td[j]);
    if (st.pc[j] != null) s.withheldPerCheck[j] = toMoney(st.pc[j]);
  });
  return s;
}
// A whole helper household: jobs and salaries per person, stubs for working people, each tax steered to a target kind.
// kinds: per tax 'short' | 'excess' | 'zero' | 'free' (random entries) | a number (remaining exactly).
function plBuild(R, year, status, home, jobs, o) {
  o = o || {};
  const sal = jobs.map(j => (j === 'none' ? 0 : R.chance(0.5) ? R.int(20000, 140000) : R.int(140000, 600000)));
  const inp = plInput(year, status, home, jobs, o.salaries || sal, o.extra);
  const T = plTaxes(inp);
  if (!T) return inp;
  const people = jobs.map((job, i) => {
    const onReturn = status === 'single' || status === 'hoh' ? i === 0 : true;
    const freq = o.freqs ? o.freqs[i] : R.pick(PL_FREQS);
    const stubIt = onReturn && (job !== 'none' || (o.noneStub && R.chance(0.5))) && !(o.noStub && o.noStub[i]);
    const roles = {}; PL_TAXES.forEach(j => { roles[j] = plRole(job, home, j); });
    return { i, job, roles, stub: stubIt ? plStub(R, freq, o.stub && o.stub[i]) : null };
  });
  plGroups(status).forEach((g, r) => {
    const ppl = g.map(i => people[i]);
    PL_TAXES.forEach(j => {
      const kind = o.kinds && o.kinds[j] != null ? o.kinds[j] : R.pick(['short', 'short', 'excess', 'zero', 'free']);
      const t = T[r][j];
      let target = null;
      if (typeof kind === 'number') target = kind;
      else if (kind === 'short') target = R.chance(0.3) ? R.int(1, 60) : Math.round(R.logu(1, Math.max(2, Math.abs(t) * 0.3 + 50)));
      else if (kind === 'excess') target = -(R.chance(0.3) ? R.int(1, 60) : Math.round(R.logu(1, Math.max(2, Math.abs(t) * 0.3 + 50))));
      else if (kind === 'zero') target = 0;
      if (target === null || !plSteer(R, ppl, j, t, target, { optional: R.chance(0.3) })) {
        ppl.forEach(p => {
          if (!p.stub || !(p.roles[j][0] || p.roles[j][1] || R.chance(0.05))) return;
          p.stub.td[j] = R.chance(0.15) ? 0 : R.int(0, Math.max(100, Math.abs(t) * 80));
          p.stub.pc[j] = R.chance(0.15) ? 0 : R.int(0, Math.max(100, Math.round(p.stub.pay * 0.1)));
        });
      }
    });
  });
  people.forEach(p => { if (p.stub) inp.spouses[p.i].paystub = plWrite(p.stub); });
  if (o.share !== undefined) inp.withholdingPlan = { extraShareA: o.share };
  return inp;
}
const plShare = R => R.pick([undefined, null, 0, 1, 0.5, Math.round(R() * 10000) / 10000, Math.round(R() * 100) / 100]);

// plan-none: paystubs that do not request the helper (draft section 3 "absent"), withholdingPlan alone (invariant 1)
function planNone(R, n) {
  const out = [];
  const junk = [() => ({}), () => [], () => 'x', () => 7, () => true,
    () => ({ frequency: null, checksLeft: '', payPerCheck: null, withheldToDate: { fed: null, nj: '' }, withheldPerCheck: {} }),
    () => ({ unknownKey: 5, other: 'weekly' }), () => ({ withheldToDate: 5, withheldPerCheck: [1, 2] }),
    () => ({ frequency: '' }), () => ({ withheldToDate: { fedx: 100 } })];
  for (let i = 0; i < n; i++) {
    const year = R.pick(PL_YEARS), status = R.pick(PL_STATUSES), home = R.pick(PL_HOMES);
    const jobs = [R.pick(PL_JOBS), R.pick(PL_JOBS)];
    const inp = plInput(year, status, home, jobs, jobs.map(j => (j === 'none' ? 0 : R.int(15000, 400000))));
    const k = R.int(0, 3);
    if (k !== 1) inp.spouses.forEach(s => { if (R.chance(0.7)) s.paystub = R.pick(junk)(); });
    if (k !== 0) inp.withholdingPlan = R.pick([{ extraShareA: R.pick([0.3, 2, -1, 0, 1, '0.5', true]) }, [], 'x', { other: 1 }, null]);
    // one-person statuses never read spouses[1]: a given paystub there does not request the helper
    if ((status === 'single' || status === 'hoh') && R.chance(0.3)) inp.spouses[1].paystub = { frequency: 'weekly', checksLeft: 3, payPerCheck: 1000, withheldToDate: { fed: 10 }, withheldPerCheck: { fed: 1 } };
    out.push({ set: 'plan-none', label: `${year} ${status} ${home} ${jobs.join('/')} no helper input #${i}`, input: inp });
  }
  return out;
}
// plan-<status>-grid: every home x job (pair) x frequency x year, taxes steered to a random mix of outcomes
function planGrid(R) {
  const out = [];
  for (const status of PL_STATUSES) for (const year of PL_YEARS) for (const home of PL_HOMES) {
    const pairs = status === 'single' || status === 'hoh' ? PL_JOBS.map(j => [j, R.pick(PL_JOBS)]) : PL_JOBS.flatMap(a => PL_JOBS.map(b => [a, b]));
    for (const jobs of pairs) {
      const fps = status === 'joint' ? PL_FREQS.flatMap(a => PL_FREQS.map(b => [a, b])) : PL_FREQS.map(f => [f, R.pick(PL_FREQS)]);
      const reps = status === 'joint' ? 1 : status === 'separate' ? 3 : 6;
      for (const freqs of fps) for (let k = 0; k < reps; k++) {
        const share = status === 'joint' || R.chance(0.2) ? plShare(R) : undefined;
        const inp = plBuild(R, year, status, home, jobs, { freqs, share, noneStub: true });
        out.push({ set: `plan-${status}-grid`, label: `${status} ${year} ${home} ${jobs.join('/')} ${freqs.join('/')} share ${share}`, input: inp });
      }
    }
  }
  return out;
}
// plan-joint-share: the split (draft 7.4) on both-eligible couples: by pay (equal and unequal), all on one, custom,
// 5 decimals at a round4 half, out of range, not a number; pay per paycheck up to 10,000,000 (split product above 2^53)
function planShare(R, n) {
  const out = [];
  const shares = [null, undefined, 0, 1, 0.5, 0.25, 0.75, 0.0001, 0.9999, 0.12345, 0.98765, 0.00005, 0.99995, -0.5, 1.5, 2, -0.00001,
    1.00001, '0.5', true, false, [], {}];
  for (let i = 0; i < n; i++) {
    const year = R.pick(PL_YEARS), home = R.pick(PL_HOMES);
    const jobs = R.pick([['NY', 'NY'], ['NJ', 'NJ'], ['NY', 'NJ'], ['NYY', 'NY'], ['NJ', 'NYY'], ['NY', 'NYY']]);
    const share = R.chance(0.7) ? R.pick(shares) : Math.round(R() * 1e4) / 1e4;
    const big = R.chance(0.15);
    const equal = R.chance(0.2);
    const f = R.pick(PL_FREQS);
    const stub = [{ pay: big ? R.int(1e8, 1e9) : undefined }, {}];
    if (equal) { const s = plStub(R, f); stub[0] = { n: s.n, b: 0, pay: s.pay }; stub[1] = { n: s.n, b: 0, pay: s.pay }; }
    const kinds = {}; PL_TAXES.forEach(j => { kinds[j] = R.pick(['short', 'excess', 'short']); });
    if (big) kinds.fed = -R.int(1e6, 9e7);
    const inp = plBuild(R, year, 'joint', home, jobs, { freqs: [f, equal ? f : R.pick(PL_FREQS)], share, stub, kinds,
      salaries: big ? [R.int(2e7, 9e7), R.int(50000, 300000)] : undefined });
    out.push({ set: 'plan-joint-share', label: `joint ${year} ${home} ${jobs.join('/')} share ${JSON.stringify(share)}${equal ? ' equal pay' : ''}${big ? ' big pay' : ''} #${i}`, input: inp });
  }
  return out;
}
// plan-partial: invalid and partial stub entries (draft section 4 V1 to V8, partial entries, incomplete returns)
function planPartial(R, n) {
  const out = [];
  const bad = [() => 'abc', () => '12', () => ' ', () => true, () => false, () => [], () => ({}), () => -R.int(1, 5000),
    () => -0.01, () => R.int(1, 99) + 0.5, () => 1e13, () => 0.001, () => 0.005, () => 1e15];
  const keys = ['frequency', 'checksLeft', 'checksBeforeChange', 'payPerCheck', 'td', 'pc'];
  for (let i = 0; i < n; i++) {
    const year = R.pick(PL_YEARS), status = R.pick(PL_STATUSES), home = R.pick(PL_HOMES);
    const jobs = [R.pick(['NY', 'NJ', 'NYY', 'NY', 'NJ', 'none']), R.pick(PL_JOBS)];
    const noStub = [false, R.chance(0.15)];
    const inp = plBuild(R, year, status, home, jobs, { noStub, noneStub: true, share: status === 'joint' ? plShare(R) : undefined });
    const g = status === 'single' || status === 'hoh' ? [0] : [0, 1];
    const what = [];
    const hits = R.int(1, 3);
    for (let h = 0; h < hits; h++) {
      const s = inp.spouses[R.pick(g)];
      if (!s.paystub) continue;
      const ps = s.paystub, k = R.pick(keys);
      if (k === 'frequency') { const v = R.pick(['Weekly', 'WEEKLY', 'daily', 'quarterly', '', ' ', 52, true, null, 'biweekly ']); ps.frequency = v; what.push(`frequency ${JSON.stringify(v)}`); }
      else if (k === 'checksLeft') { const v = R.pick([R.int(54, 200), -3, 2.7, 26.5, 27.9, 0.4, null, ''].concat([R.pick(bad)()])); ps.checksLeft = v; what.push(`checksLeft ${JSON.stringify(v)}`); }
      else if (k === 'checksBeforeChange') { const v = R.pick([ps.checksLeft + R.int(1, 10), -1, 1.5, 0.9, null, ''].concat([R.pick(bad)()])); ps.checksBeforeChange = v; what.push(`checksBeforeChange ${JSON.stringify(v)}`); }
      else if (k === 'payPerCheck') { const v = R.pick([R.pick(bad)(), null, '', 0, -100]); ps.payPerCheck = v; what.push(`payPerCheck ${JSON.stringify(v)}`); }
      else {
        const grp = k === 'td' ? 'withheldToDate' : 'withheldPerCheck', j = R.pick(PL_TAXES);
        const v = R.chance(0.4) ? undefined : R.pick([null, '', R.pick(bad)()]);
        if (R.chance(0.08)) { ps[grp] = R.pick([null, 5, 'x', []]); what.push(`${grp} ${JSON.stringify(ps[grp])}`); }
        else { if (!ps[grp] || typeof ps[grp] !== 'object' || Array.isArray(ps[grp])) ps[grp] = {};
          if (v === undefined) delete ps[grp][j]; else ps[grp][j] = v; what.push(`${grp}.${j} ${v === undefined ? 'missing' : JSON.stringify(v)}`); }
      }
    }
    // a working spouse with salary 0 and no paystub is not active and does not make the return incomplete
    if (R.chance(0.08) && status !== 'single' && status !== 'hoh' && jobs[1] !== 'none') { inp.spouses[1].salary = 0; delete inp.spouses[1].paystub; what.push('spouse 2 salary 0 no stub'); }
    out.push({ set: 'plan-partial', label: `${status} ${year} ${home} ${jobs.join('/')} ${what.join('; ') || 'one spouse without stub'} #${i}`, input: inp });
  }
  return out;
}
// plan-edges: pinned boundaries of draft sections 4, 7 and 8 on single NJ, NY, NYC and Yonkers households
function planEdges(R) {
  const out = [];
  const push = (label, inp) => out.push({ set: 'plan-edges', label, input: inp });
  for (const year of PL_YEARS) for (const home of PL_HOMES) for (const job of ['NY', 'NJ', 'NYY']) {
    const st = home === 'NJ' ? 'single' : R.pick(['single', 'hoh']);
    const tag = `${year} ${home} ${st} ${job}`;
    // remaining -1, 0, 1 for each tax; projected at the half-cent rounding edge
    for (const j of PL_TAXES.filter(t => plRole(job, home, t).some(Boolean))) for (const d of [-1, 0, 1]) for (const jit of [-51, -50, 0, 49, 50]) {
      const kinds = {}; PL_TAXES.forEach(t => { kinds[t] = 0; }); kinds[j] = d;
      push(`${tag} ${j} remaining ${d} jitter ${jit}`, plEdge(R, year, st, home, job, { kinds, jitter: jit }));
    }
    // m = 0, 1, M; n = 0 with blank per-check entries; b = n; m = M = N + 1
    for (const f of PL_FREQS) for (const [n, b] of [[0, 0], [1, 0], [1, 1], [2, 1], [PL_M[f], 0], [PL_M[f], PL_M[f]], [PL_M[f], 1], [PL_N[f], 0]]) {
      for (const kind of ['short', 'excess']) {
        const inp = plEdge(R, year, st, home, job, { freq: f, n, b, kinds: { fed: kind, ny: kind, nyc: kind, yonkers: kind, nj: kind } });
        if (n === 0 && R.chance(0.5)) delete inp.spouses[0].paystub.withheldPerCheck;
        push(`${tag} ${f} n ${n} b ${b} ${kind}`, inp);
      }
    }
    // Step 3 cap boundary: x x 100 = W_pc x m (and one either side); W_pc 0 with an excess
    for (const f of PL_FREQS) for (const d of [-1, 0, 1]) {
      const m = R.int(1, PL_M[f]), wpc = R.int(1, 800);
      push(`${tag} ${f} Step 3 cap x = W_pc x m ${d >= 0 ? '+' : ''}${d}`, plEdge(R, year, st, home, job, { freq: f, n: m, b: 0, kinds: { fed: -(wpc * m + d) }, pc: [wpc * 100] }));
    }
    for (const f of PL_FREQS) push(`${tag} ${f} federal excess with nothing withheld per check`, plEdge(R, year, st, home, job, { freq: f, kinds: { fed: -R.int(1, 3000) }, pc: [0] }));
    // half-pay and exceeds-pay warnings: E_sum x 200 vs p, E_sum x 100 + W_sum vs p (one cent either side)
    for (const f of PL_FREQS) for (const d of [-1, 0, 1]) {
      const m = R.int(1, Math.min(6, PL_M[f])), e = R.int(50, 3000);
      const only = { fed: e * m, ny: 0, nyc: 0, yonkers: 0, nj: 0 };
      push(`${tag} ${f} half-pay boundary ${d}`, plEdge(R, year, st, home, job, { freq: f, n: m, b: 0, kinds: only, pcAll: 0, payFor: { e, half: true, d } }));
      push(`${tag} ${f} exceeds-pay boundary ${d}`, plEdge(R, year, st, home, job, { freq: f, n: m, b: 0, kinds: only, payFor: { e, half: false, d } }));
    }
    // penalty-free boundaries (draft section 8): T_p - paid = floor - 1, floor, floor + 1; required - paid = -1, 0, 1
    for (const d of [-1, 0, 1]) for (const fig of ['fed', 'ny', 'nj']) for (const kind of ['floor', 'pct']) {
      push(`${tag} penalty ${fig} ${kind} ${d}`, plEdge(R, year, st, home, job, { penalty: { fig, kind, d } }));
    }
  }
  // New Jersey refundable credits in the penalty test and negative year tax (credits above the tax)
  for (const year of PL_YEARS) for (let i = 0; i < 40; i++) {
    const deps = Array.from({ length: R.int(1, 3) }, () => kid(R.int(0, 12)));
    const st = R.pick(['joint', 'hoh', 'single']);
    const jobs = st === 'joint' ? [R.pick(['NJ', 'NY']), R.pick(['NJ', 'none'])] : ['NJ', 'none'];
    const inp = plBuild(R, year, st, 'NJ', jobs, { salaries: [R.int(8000, 60000), R.int(5000, 30000)],
      extra: { dependents: deps, childcare: R.pick([0, 3000, 8000]), propertyTax: R.pick([0, 4000]) } });
    out.push({ set: 'plan-edges', label: `${year} NJ ${st} refundable credits #${i}`, input: inp });
  }
  return out;
}
// One single (or head of household) person with a steered stub. o: freq, n, b, kinds, jitter, pc (cents per check
// for fed), payFor (pay per check set from the extra e: half-pay or exceeds-pay boundary), penalty pin.
function plEdge(R, year, st, home, job, o) {
  const f = o.freq || R.pick(PL_FREQS);
  const n = o.n != null ? o.n : R.int(2, PL_M[f]);
  const b = o.b != null ? o.b : 0;
  const inp = plInput(year, st, home, [job, 'none'], [R.int(25000, 300000), 0]);
  const T = plTaxes(inp);
  if (!T) return inp;
  const t = T[0];
  const p = { i: 0, job, roles: {}, stub: { freq: f, n, b, pay: R.int(150000, 900000), td: {}, pc: {} } };
  PL_TAXES.forEach(j => { p.roles[j] = plRole(job, home, j); });
  const kinds = Object.assign({}, o.kinds || {});
  if (o.penalty) {
    const { fig, kind, d } = o.penalty;
    const PW = { fed: [90, 1000], ny: [90, 300], nj: [80, 400] }[fig];
    if (fig === 'fed') {
      const Tp = t.fedTotal;
      const paid = kind === 'floor' ? Tp - PW[1] - d : Math.ceil(Tp * PW[0] / 100) - d;
      kinds.fed = Tp - (paid - t.addl) - t.addl;
    } else if (fig === 'nj') {
      const Tp = t.nj + t.njCredits;
      const paid = kind === 'floor' ? Tp - PW[1] - d : Math.ceil(Tp * PW[0] / 100) - d;
      kinds.nj = t.nj - (paid - t.njCredits);
    } else {
      const k = (home !== 'NJ' || job !== 'NJ' ? 1 : 0) + (home === 'NYC' ? 1 : 0) + (home === 'Yonkers' || job === 'NYY' ? 1 : 0);
      const Tp = t.ny + t.nyc + t.yonkers;
      const paid = kind === 'floor' ? Tp - PW[1] * k - d : Math.ceil(Tp * PW[0] / 100) - d;
      // put the whole combined projection on the state tax; city and Yonkers withheld exactly their tax
      kinds.nyc = 0; kinds.yonkers = 0;
      kinds.ny = t.ny - (paid - t.nyc - t.yonkers);
    }
  }
  PL_TAXES.forEach(j => {
    const kind = kinds[j] != null ? kinds[j] : R.pick(['short', 'excess', 'zero']);
    let target = typeof kind === 'number' ? kind : kind === 'zero' ? 0 : (kind === 'short' ? 1 : -1) * R.int(1, 2500);
    const pc = o.pcAll != null ? { 0: o.pcAll } : j === 'fed' && o.pc ? { 0: o.pc[0] } : null;
    if (!plSteer(R, [p], j, t[j], target, { jitter: o.jitter != null ? o.jitter : 0, pc, optional: true })) plSteer(R, [p], j, t[j], 0, { jitter: 0, optional: true });
  });
  if (o.pc && p.stub.pc.fed !== o.pc[0] && n > 0) {
    // the requested per-check amount did not fit under the target: move the difference into "so far" if possible
    const want = o.pc[0], diff = (want - p.stub.pc.fed) * n;
    if (p.stub.td.fed != null && p.stub.td.fed - diff >= 0) { p.stub.td.fed -= diff; p.stub.pc.fed = want; }
  }
  if (o.payFor) {
    const { e, half, d } = o.payFor;
    const wsum = PL_TAXES.reduce((a, j) => a + (p.stub.pc[j] || 0), 0);
    // extra per check is e only when fed alone is short; other taxes balanced
    p.stub.pay = Math.max(1, (half ? e * 100 * 100 / PL_WARN_PCT : e * 100 + wsum) + d);
  }
  inp.spouses[0].paystub = plWrite(p.stub, { b0: R.chance(0.5) });
  return inp;
}
// plan-yonkers and plan-cross: Yonkers workers at every home but Yonkers, Yonkers residents (with and without a job in
// Yonkers), NJ-home New York workers and NY-home New Jersey workers with and without the other state's entries
function planCross(R, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const year = R.pick(PL_YEARS), status = R.pick(PL_STATUSES);
    const yon = i % 2 === 0;
    let home, jobs;
    if (yon) { home = R.pick(PL_HOMES); jobs = [R.pick(['NYY', 'NYY', 'NY']), R.pick(['NYY', 'NJ', 'none', 'NY'])]; }
    else { home = R.pick(PL_HOMES); jobs = home === 'NJ' ? ['NY', R.pick(['NY', 'NYY', 'NJ', 'none'])] : ['NJ', R.pick(['NJ', 'NY', 'none'])]; }
    if (R.chance(0.5)) jobs.reverse();
    const inp = plBuild(R, year, status, home, jobs, { share: status === 'joint' ? plShare(R) : undefined,
      kinds: { nj: R.pick(['short', 'free', 'excess', 'zero']), ny: R.pick(['short', 'free', 'excess']) } });
    // other state's entries blank on some stubs (optional tax: blank counts as 0)
    inp.spouses.forEach(s => {
      if (!s.paystub || !R.chance(0.4)) return;
      const j = s.workState === 'NJ' ? R.pick(['ny', 'nyc', 'yonkers']) : 'nj';
      delete s.paystub.withheldToDate[j]; delete s.paystub.withheldPerCheck[j];
    });
    out.push({ set: yon ? 'plan-yonkers' : 'plan-cross', label: `${status} ${year} ${home} ${jobs.join('/')} #${i}`, input: inp });
  }
  return out;
}
// plan-fuzz: unsteered random entries, seed only
function planFuzz(R, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const year = R.pick(PL_YEARS), status = R.pick(PL_STATUSES), home = R.pick(PL_HOMES);
    const jobs = [R.pick(PL_JOBS), R.pick(PL_JOBS)];
    const inp = plInput(year, status, home, jobs, jobs.map(j => (j === 'none' ? 0 : R.chance(0.1) ? 0 : R.logu(5000, 2000000))),
      R.chance(0.3) ? { dependents: [kid(R.int(0, 16))], childcare: R.pick([0, 5000]) } : {});
    inp.spouses.forEach(s => {
      if (R.chance(0.15)) return;
      const f = R.chance(0.97) ? R.pick(PL_FREQS) : R.pick(['daily', 'Weekly', 7]);
      const M = PL_M[f] || 12;
      const ps = { frequency: f, checksLeft: R.chance(0.95) ? R.int(0, M) : R.odd(-5, 60), payPerCheck: R.chance(0.97) ? R.logu(50, 200000) : R.pick([0, -5, '100']),
        withheldToDate: {}, withheldPerCheck: {} };
      if (R.chance(0.4)) ps.checksBeforeChange = R.chance(0.95) ? R.int(0, ps.checksLeft > 0 ? Math.floor(ps.checksLeft) : 0) : R.odd(-2, 70);
      PL_TAXES.forEach(j => {
        if (R.chance(0.85)) ps.withheldToDate[j] = R.chance(0.1) ? 0 : R.logu(1, 200000);
        if (R.chance(0.85)) ps.withheldPerCheck[j] = R.chance(0.1) ? 0 : R.logu(0.5, 20000);
      });
      s.paystub = ps;
    });
    if (R.chance(0.5)) inp.withholdingPlan = { extraShareA: R.chance(0.9) ? Math.round(R() * 1e5) / 1e5 : R.odd(-1, 2) };
    out.push({ set: 'plan-fuzz', label: `fuzz ${status} ${year} ${home} ${jobs.join('/')} #${i}`, input: inp });
  }
  return out;
}
function planSets() {
  const R = rng(20341213);
  return [].concat(planNone(R, 2000), planGrid(R), planShare(R, 1500), planPartial(R, 4000), planEdges(R),
    planCross(R, 3000), planFuzz(R, 8000));
}

// ---------------------------------------------------------------- extra Social Security (docs/spec.md section 17)
// Sets ssx-*: spouses[i].socialSecurityWithheld on households of every status, home and year. Appended after every
// earlier set with its own seed, so the earlier scenarios stay byte-identical. M (ssMaxTax) and the wage base are the
// spec 17.3 / 17.4 figures in cents, not read from the engine. S is the person's own figure of spec 17.3, computed
// here for the pins (salary less health premiums, nothing else pre-tax in the pinned households).
const SS_MAX_CENTS = { 2025: 1091820, 2026: 1143900, 2027: 1192260 };       // 2027: spec 18.10.3 ssMaxTax 11,922.60
const SS_BASE_CENTS = { 2025: 17610000, 2026: 18450000, 2027: 19230000 };   // 2027: spec 18.10.3 ssBase 192,300
const SS_YEARS = [2025, 2026];
const SS_STATUSES = ['joint', 'single', 'hoh', 'separate'];
const SS_HOMES = ['NJ', 'NY', 'NYC', 'Yonkers'];
const ssMoney = c => c / 100;                       // whole cents (|c| < 2^53) as a dollar amount with at most 2 decimals
const ssPeople = status => (status === 'single' || status === 'hoh' ? [0] : [0, 1]);
const ssOwnCents = (year, w) => Math.floor((62 * Math.min(w, SS_BASE_CENTS[year]) + 500) / 1000);
// Smallest wage in cents whose own figure is exactly S (S at most M).
function ssWageFor(year, S) {
  let w = Math.max(0, Math.ceil((1000 * S - 500) / 62));
  while (ssOwnCents(year, w) < S) w++;
  return w;
}
function ssHousehold(year, status, home, sps, o) {
  const inp = hInput(year, status, home, sps, o || {});
  if (status === 'hoh' && !inp.dependents.length) inp.dependents = [kid(7)];
  return inp;
}
const ssSet = (sp, v) => { if (v !== undefined) sp.socialSecurityWithheld = v; return sp; };
// Entry kinds relative to the person's own figure S and the maximum M (cents); undefined = key missing.
const SS_KINDS = ['missing', 'zero', 'below-own', 'at-own', 'own-to-max', 'max-1', 'max-0.01', 'max', 'max+0.01', 'max+1',
  'far', 'odd', 'twice-max', 'thrice-max'];
function ssKindCents(R, kind, S, M) {
  switch (kind) {
    case 'missing': return undefined;
    case 'zero': return 0;
    case 'below-own': return S > 102 ? R.int(1, S - 101) : 1;
    case 'at-own': return S;
    case 'own-to-max': return S < M - 2 ? R.int(S + 1, M - 1) : M - 1;
    case 'max-1': return M - 100;
    case 'max-0.01': return M - 1;
    case 'max': return M;
    case 'max+0.01': return M + 1;
    case 'max+1': return M + 100;
    case 'far': return R.int(M + 101, 5 * M);
    case 'odd': return R.int(1, 4 * M);
    case 'twice-max': return 2 * M;
    default: return 3 * M;
  }
}
const ssKindValue = (R, kind, S, M) => { const c = ssKindCents(R, kind, S, M); return c === undefined ? undefined : ssMoney(c); };
// A working person's salary (cents) by class relative to the wage base, or not working.
const SS_SAL_CLASSES = ['below', 'at', 'above', 'none'];
function ssPerson(R, year, cls) {
  if (cls === 'none') return { sp: spouse('none', R.chance(0.3) ? R.int(1000, 90000) : 0), w: 0 };
  const base = SS_BASE_CENTS[year];
  const w = cls === 'at' ? base : cls === 'above' ? R.int(base + 1, 60000000) : R.chance(0.5) ? R.int(2000000, base - 1) : R.int(1, base - 1);
  const job = R.pick(['NJ', 'NY', 'NY', 'NYY']);
  const sp = job === 'NYY' ? yk(ssMoney(w)) : spouse(job, ssMoney(w));
  if (R.chance(0.2)) sp.k401 = Math.min(ssMoney(w), R.int(0, 20000));    // 401(k) does not lower Social Security wages
  return { sp, w };
}
function ssExtras(R, year, status) {
  const o = { dependents: status === 'hoh' || R.chance(0.3) ? [kid(R.int(0, 16))] : [] };
  if (status === 'separate') o.dependents.forEach((d, i) => { d.claimedBy = i % 2; });
  return o;
}
function ssWithheld(R, sps, status) {
  // federal withholding entered or blank (blank: assumed); joint holds the household total on spouses[0]
  if (R.chance(0.5)) return 'fed blank';
  const ppl = status === 'joint' ? [0] : ssPeople(status);
  ppl.forEach(j => { sps[j].withheld = Object.assign({}, sps[j].withheld, { fed: R.odd(0, 90000) }); });
  return 'fed entered';
}

// ssx-cases: every worked case of spec 17.11 (1 to 24, H1 to H3) as a pinned household.
function ssCases() {
  const out = [];
  const push = (label, year, status, sps, entries, o) => {
    entries.forEach((v, j) => ssSet(sps[j], v));
    out.push({ set: 'ssx-cases', label: `case ${label}`, input: ssHousehold(year, status, 'NJ', sps, o) });
  };
  const S = (ws, salary, extra) => spouse(ws, salary, extra);
  const N = () => spouse('none', 0);
  const fed = (sp, f) => { sp.withheld = { fed: f, ny: null, nj: null }; return sp; };
  push('1 (F1)', 2025, 'single', [S('NJ', 190000), N()], [11780]);
  push('2 (F2)', 2026, 'single', [S('NY', 140000), N()], [8680]);
  push('3 (F3)', 2026, 'single', [S('NJ', 200000), N()], [13299]);
  push('4 (F4)', 2025, 'single', [S('NJ', 185000), N()], [11470]);
  push('5 (F5)', 2026, 'joint', [S('NY', 220000), S('NJ', 60000)], [13640, 3720]);
  push('6 (F6)', 2025, 'single', [S('NJ', 200000), N()], [10918.2]);
  push('7 (F7) 2025', 2025, 'single', [fed(S('NJ', 200000), 4700), N()], [10918.26]);
  push('7 (F7) 2026', 2026, 'single', [fed(S('NJ', 200000), 4700), N()], [11439.06]);
  push('8 (F8)', 2026, 'single', [S('NY', 190000), N()], [10500]);
  push('9 (F9) help text', 2026, 'single', [S('NJ', 200000), N()], [11439]);
  push('9 (F9) entered against the help text', 2026, 'single', [S('NJ', 200000), N()], [11600]);
  push('10 (F10) help text', 2025, 'single', [S('NJ', 200000), N()], [12918.2]);
  push('10 (F10) entered raw', 2025, 'single', [S('NJ', 200000), N()], [13000]);
  push('11', 2026, 'separate', [fed(S('NJ', 200000), 31000), fed(S('NJ', 200000), 18500)], [12000, 12439]);
  push('12', 2025, 'joint', [fed(S('NJ', 200000), 42000), S('NJ', 90000)], [11780]);
  push('13', 2026, 'joint', [fed(S('NY', 260000), 45000), S('NJ', 70000)], [13640]);
  push('14', 2026, 'single', [fed(S('NJ', 200000), 24000), N()], [13299]);
  push('15', 2025, 'single', [S('NJ', 200000), N()], [11470]);
  for (const st of SS_STATUSES) {
    const two = st !== 'single' && st !== 'hoh';
    push(`16a missing (${st})`, 2026, st, [S('NJ', 80000), two ? S('NY', 50000) : N()], []);
    push(`16a null (${st})`, 2026, st, [S('NJ', 80000), two ? S('NY', 50000) : N()], [null, null]);
    push(`16a empty string (${st})`, 2026, st, [S('NJ', 80000), two ? S('NY', 50000) : N()], ['', '']);
    push(`16b zero (${st})`, 2025, st, [S('NJ', 80000), N()], [0]);
    push(`16c negative (${st})`, 2025, st, [S('NJ', 80000), N()], [-50]);
    for (const v of ['abc', ' ', '500', true]) push(`16d ${JSON.stringify(v)} (${st})`, 2026, st, [S('NJ', 80000), N()], [v]);
  }
  push('17 spouse 2 20000', 2026, 'single', [S('NJ', 200000), S('NJ', 90000)], [undefined, 20000]);
  push('17 spouse 2 "x"', 2026, 'single', [S('NJ', 200000), S('NJ', 90000)], [undefined, 'x']);
  push('18a', 2025, 'single', [S('NY', 100000, { healthPremiums: 2000 }), N()], [6077]);
  push('18b', 2025, 'single', [S('NY', 100000, { healthPremiums: 2000 }), N()], [6077.01]);
  push('18c', 2025, 'single', [S('NY', 100000, { healthPremiums: 2000 }), N()], [5580]);
  push('19', 2026, 'single', [fed(S('NJ', 200000), 10000), N()], [1e15]);
  push('20', 2025, 'single', [S('NY', 100000), N()], [11780]);
  push('21a', 2026, 'single', [S('NJ', 184500), N()], [13299]);
  push('21b', 2026, 'single', [S('NJ', 250000), N()], [13299]);
  push('22a', 2025, 'single', [S('NJ', 176083.87), N()], [11000]);
  push('22b', 2025, 'single', [S('NJ', 176083.79), N()], [11000]);
  push('23a', 2026, 'single', [N(), N()], [12000]);
  push('23b', 2026, 'single', [N(), N()], [500]);
  push('24', 2026, 'separate', [fed(S('NJ', 200000), 31000), fed(S('NJ', 200000), 18500)], [undefined, 12439]);
  // H1 to H3: the section 16.12 cases 3, 5 and 8 pay stubs with the credit
  const stub = (frequency, checksLeft, payPerCheck, td, pc, extra) => Object.assign({ frequency, checksLeft, payPerCheck, withheldToDate: td, withheldPerCheck: pc }, extra || {});
  const h1 = S('NJ', 80000); h1.paystub = stub('biweekly', 10, 3000, { fed: 6400, nj: 1500 }, { fed: 400, nj: 60 });
  push('H1 (16.12 case 3)', 2026, 'single', [h1, N()], [13299]);
  const h2 = S('NJ', 144000); h2.paystub = stub('semimonthly', 8, 6000, { fed: 7000.4, nj: 2200 }, { fed: 300, nj: 90 }, { checksBeforeChange: 2 });
  push('H2 (16.12 case 5)', 2026, 'joint', [h2, N()], [11990.55]);
  const h3a = S('NY', 130000); h3a.paystub = stub('biweekly', 0, 5000, { fed: 18000, ny: 6100 }, { fed: 600, ny: 250 });
  const h3b = S('NJ', 48000); h3b.paystub = stub('monthly', 0, 4000, { fed: 9000, nj: 2000 }, { fed: 700, nj: 100 });
  push('H3 (16.12 case 8)', 2026, 'joint', [h3a, h3b], [12939, 12939]);
  return out;
}
// ssx-none: the key missing, null or "" on every person (spec 17.7 invariant 1)
function ssNone(R, reps) {
  const out = [];
  const blanks = [['missing', () => undefined], ['null', () => null], ['empty string', () => ''],
    ['mixed', () => R.pick([undefined, null, ''])]];
  for (const year of SS_YEARS) for (const status of SS_STATUSES) for (const home of SS_HOMES) for (const [what, v] of blanks) {
    for (let k = 0; k < reps; k++) {
      const inp = homeDraw(R, year, status, home);
      inp.spouses.forEach(sp => ssSet(sp, v()));
      out.push({ set: 'ssx-none', label: `${status} ${year} ${home} ${what} on every person #${k}`, input: inp });
    }
  }
  return out;
}
// ssx-grid: every status, home and year; Spouse 1's salary class (below, at, above the wage base, not working) times every
// entry kind (missing, 0, below / at / above the own figure, M - 1 dollar to M + 1 dollar, far above, odd cents, 2M,
// 3M); Spouse 2 a random class and kind (for one-person statuses an entry that must be ignored).
function ssGrid(R, reps) {
  const out = [];
  for (const year of SS_YEARS) for (const status of SS_STATUSES) for (const home of SS_HOMES) {
    const M = SS_MAX_CENTS[year];
    for (const cls0 of SS_SAL_CLASSES) for (const kind0 of SS_KINDS) for (let k = 0; k < reps; k++) {
      const a = ssPerson(R, year, cls0);
      const cls1 = R.pick(SS_SAL_CLASSES), b = ssPerson(R, year, cls1);
      const kind1 = R.pick(SS_KINDS);
      ssSet(a.sp, ssKindValue(R, kind0, a.sp.workState === 'none' ? 0 : ssOwnCents(year, a.w), M));
      ssSet(b.sp, ssKindValue(R, kind1, b.sp.workState === 'none' ? 0 : ssOwnCents(year, b.w), M));
      const sps = [a.sp, b.sp];
      const wh = ssWithheld(R, sps, status);
      const inp = ssHousehold(year, status, home, sps, ssExtras(R, year, status));
      if (home === 'NJ' && R.chance(0.3)) delete inp.home;
      out.push({ set: 'ssx-grid', label: `${status} ${year} ${home} A ${cls0}/${kind0} B ${cls1}/${kind1} ${wh} #${k}`, input: inp });
    }
  }
  return out;
}
// ssx-check: the two check notes at their tolerance (spec 17.3 S2, S3): |E - S| = 99, 100, 101 cents with E < M;
// M - S = 0, 99, 100, 101 and far with E = M + 1 cent, M + 1 dollar, 2M; with and without health premiums (they lower
// the Social Security wages); people marked not working with entries around M and around the tolerance.
function ssCheck(R) {
  const out = [];
  for (const year of SS_YEARS) for (const status of SS_STATUSES) for (const home of SS_HOMES) for (const slot of ssPeople(status)) {
    const M = SS_MAX_CENTS[year], base = SS_BASE_CENTS[year];
    const push = (label, sp, v) => {
      ssSet(sp, v);
      const other = ssPerson(R, year, R.pick(SS_SAL_CLASSES));
      if (R.chance(0.5)) ssSet(other.sp, ssKindValue(R, R.pick(SS_KINDS), other.sp.workState === 'none' ? 0 : ssOwnCents(year, other.w), M));
      const sps = slot === 0 ? [sp, other.sp] : [other.sp, sp];
      const wh = ssWithheld(R, sps, status);
      out.push({ set: 'ssx-check', label: `${status} ${year} ${home} Spouse ${slot + 1} ${label} ${wh}`, input: ssHousehold(year, status, home, sps, ssExtras(R, year, status)) });
    };
    const worker = (w, health) => {
      const job = R.pick(['NJ', 'NY', 'NYY']);
      const sal = ssMoney(w + health);
      const sp = job === 'NYY' ? yk(sal) : spouse(job, sal);
      if (health) sp.healthPremiums = ssMoney(health);
      return sp;
    };
    // first note: E below M, |E - S| around the tolerance
    for (const w of [R.int(3000000, 9000000), R.int(9000000, base - 200000), R.int(1000000, base - 200000)]) {
      const health = R.chance(0.5) ? R.int(10000, 900000) : 0;
      const S = ssOwnCents(year, w);
      for (const d of [-101, -100, -99, 99, 100, 101]) push(`first note wages ${w} S ${S} E = S ${d >= 0 ? '+' : ''}${d} cents${health ? ' health' : ''}`, worker(w, health), ssMoney(S + d));
    }
    // second note: E above M, M - S around the tolerance
    for (const g of [0, 99, 100, 101, R.int(102, M)]) for (const health of [0, R.int(10000, 900000)]) {
      const w = g === 0 ? (R.chance(0.5) ? base : R.int(base, 50000000)) : ssWageFor(year, M - g);
      for (const e of [M + 1, M + 100, 2 * M]) push(`second note M - S ${g} wages ${w} E ${e}${health ? ' health' : ''}`, worker(w, health), ssMoney(e));
    }
    // not working: own figure 0
    for (const e of [1, 100, 101, 50000, M - 1, M, M + 1, 2 * M]) {
      push(`not working E ${e}`, spouse('none', R.chance(0.5) ? R.int(1000, 150000) : 0), ssMoney(e));
    }
  }
  return out;
}
// ssx-clean: the cleaning rules (spec 17.3 S1, section 16.2 Cents): negatives, non-numbers, blanks, a third decimal.
const SS_CLEAN = [-0.01, -0.005, -50, -1e6, -1e300, '500', ' ', 'abc', 'NaN', 'Infinity', '-5', '0', '1e3', true, false, [], [500],
  {}, { value: 500 }, null, '', 0.005, 0.015, 1.005, 1.115, 2.675, 12345.675, 10918.205, 10918.215, 11439.005, 11439.015,
  0.1 + 0.2, 1e-7, 5e-324, 11439, 10918.2];
function ssClean(R) {
  const out = [];
  for (const year of SS_YEARS) for (const status of SS_STATUSES) for (const home of SS_HOMES) SS_CLEAN.forEach((v, n) => {
    const inp = homeDraw(R, year, status, home);
    const where = R.pick(['Spouse 1', 'Spouse 2', 'both']);
    if (where !== 'Spouse 2') ssSet(inp.spouses[0], clone(v));
    if (where !== 'Spouse 1') ssSet(inp.spouses[1], where === 'both' && R.chance(0.5) ? clone(R.pick(SS_CLEAN)) : clone(v));
    out.push({ set: 'ssx-clean', label: `${status} ${year} ${home} ${where} ${JSON.stringify(v)} #${n}`, input: inp });
  });
  return out;
}
// ssx-large: no cap (spec 17.5 "Large entries"), credits past 2^53 cents and past the largest double
const SS_LARGE = [1e9, 123456789.125, 1e13, 90071992547409.91, 90071992547409.93, 1e15, 1e17, 1e21, 1e22, 1e300, 1e306,
  1.7976931348623157e308];
function ssLarge(R) {
  const out = [];
  for (const year of SS_YEARS) for (const status of SS_STATUSES) for (const home of SS_HOMES) SS_LARGE.forEach((v, n) => {
    for (const where of ['Spouse 1', R.pick(['Spouse 2', 'both'])]) {
      const a = ssPerson(R, year, R.pick(SS_SAL_CLASSES)), b = ssPerson(R, year, R.pick(SS_SAL_CLASSES));
      if (where !== 'Spouse 2') ssSet(a.sp, v);
      if (where !== 'Spouse 1') ssSet(b.sp, where === 'both' ? R.pick([v, ssMoney(R.int(1, 3 * SS_MAX_CENTS[year]))]) : v);
      const sps = [a.sp, b.sp];
      const wh = ssWithheld(R, sps, status);
      out.push({ set: 'ssx-large', label: `${status} ${year} ${home} ${where} ${v} ${wh} #${n}`, input: ssHousehold(year, status, home, sps, ssExtras(R, year, status)) });
    }
  });
  return out;
}
// ssx-helper: withholding helper households (plBuild, as plan-*) with entries, so the credit reaches the helper (17.8)
function ssHelper(R, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const year = R.pick(PL_YEARS), status = R.pick(PL_STATUSES), home = R.pick(PL_HOMES);
    const jobs = [R.pick(['NY', 'NJ', 'NYY', 'NY', 'NJ', 'none']), R.pick(PL_JOBS)];
    const inp = plBuild(R, year, status, home, jobs, { noneStub: true, share: status === 'joint' && R.chance(0.5) ? plShare(R) : undefined });
    const M = SS_MAX_CENTS[year];
    const what = [];
    ssPeople(status).forEach(j => {
      const k = R();
      const c = k < 0.35 ? R.int(M + 1, 3 * M) : k < 0.5 ? M + 100 * R.int(1, 20000) : k < 0.65 ? R.int(0, M) : k < 0.8 ? undefined : k < 0.9 ? 0 : -R.int(1, 5000);
      if (c !== undefined) ssSet(inp.spouses[j], ssMoney(c));
      what.push(c === undefined ? 'missing' : String(ssMoney(c)));
    });
    if ((status === 'single' || status === 'hoh') && R.chance(0.3)) ssSet(inp.spouses[1], ssMoney(R.int(M, 3 * M)));
    out.push({ set: 'ssx-helper', label: `${status} ${year} ${home} ${jobs.join('/')} entries ${what.join('/')} #${i}`, input: inp });
  }
  return out;
}
// ssx-fuzz: random households (homeDraw) of every status and home with random entries, seed only
function ssFuzz(R, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const year = R.pick(SS_YEARS), status = R.pick(SS_STATUSES), home = R.pick(SS_HOMES);
    const inp = homeDraw(R, year, status, home);
    const M = SS_MAX_CENTS[year];
    inp.spouses.forEach(sp => {
      if (R.chance(0.3)) return;
      const k = R();
      ssSet(sp, k < 0.4 ? R.odd(0, 3 * M / 100) : k < 0.6 ? ssMoney(M + R.int(-300, 300)) : k < 0.7 ? R.logu(1, 1e7)
        : k < 0.8 ? R.pick([0, null, '']) : k < 0.9 ? -R.odd(0, 20000) : R.pick(['12000', true, {}, [], 1e15, 1e300]));
    });
    out.push({ set: 'ssx-fuzz', label: `${status} ${year} ${home} fuzz #${i}`, input: inp });
  }
  return out;
}
// ssx-cases-large: spec 17.11 cases 25 to 29 (credits and balances past the largest double, SS 14 and SS 16) as pinned
// households. A set of its own after ssx-fuzz, no random draws, so every earlier scenario keeps its input and position.
function ssLargeCases() {
  const out = [];
  const MAXD = 1.7976931348623157e308;
  const sp = (fedWithheld, entry) => { const p = spouse('NJ', 200000); p.withheld = { fed: fedWithheld, ny: null, nj: null }; return ssSet(p, entry); };
  const push = (label, year, status, sps) => out.push({ set: 'ssx-cases-large', label: `case ${label}`, input: ssHousehold(year, status, 'NJ', sps, {}) });
  push('25 (very large entry)', 2025, 'single', [sp(10000, 1e307), spouse('none', 0)]);
  push('26 (entry at the largest double)', 2025, 'single', [sp(10000, MAXD), spouse('none', 0)]);
  push('27 (joint sum above the largest double)', 2025, 'joint', [sp(10000, MAXD), ssSet(spouse('NJ', 200000), MAXD)]);
  push('28 (separate household sum above the largest double)', 2025, 'separate', [sp(10000, MAXD), sp(10000, MAXD)]);
  push('29 (balance above the largest double)', 2025, 'single', [sp(MAXD, MAXD), spouse('none', 0)]);
  return out;
}
function ssSets() {
  const R = rng(20361214);
  return [].concat(ssCases(), ssNone(R, 4), ssGrid(R, 3), ssCheck(R), ssClean(R), ssLarge(R), ssHelper(R, 3000), ssFuzz(R, 8000),
    ssLargeCases());
}

// ---------------------------------------------------------------- federal scholarship credit (docs/spec.md section 24)
// sgx-cases: the cases of 24.8. sgx-low: tax near or below the credit, with and without child and care credits (24.3 order).
// sgx-fuzz: random households of every status, home and year with gifts around 0, the maximum and odd cents.
function sgSets() {
  const R = rng(20441228), out = [];
  const gift = (sp, v) => { if (v !== undefined) sp.scholarshipGift = v; return sp; };
  const push = (set, label, year, status, home, sps, o) => out.push({ set, label, input: ssHousehold(year, status, home, sps, o) });
  const c = (n, year, status, a, b, ga, gb, deps) => push('sgx-cases', `case ${n}`, year, status, 'NJ',
    [gift(spouse(a ? 'NY' : 'none', a), ga), gift(spouse(b ? 'NY' : 'none', b), gb)], { dependents: deps || [] });
  c(1, 2027, 'joint', 150000, 100000, 1700, 1700); c(2, 2027, 'joint', 150000, 100000, 3400, 0); c(3, 2027, 'joint', 250000, 0, 1700, 1700);
  c(4, 2027, 'single', 100000, 0, 1000.5); c(5, 2027, 'single', 100000, 0, undefined, 1700); c(6, 2027, 'separate', 150000, 100000, 1700, 500);
  c(7, 2027, 'single', 22000, 0, 1700); c(8, 2027, 'joint', 60000, 0, 1700, 1700, [kid(5), kid(7)]); c(9, 2026, 'joint', 150000, 100000, 1700, 0);
  c(10, 2027, 'joint', 150000, 100000, -5, 0);
  const draw = () => { const k = R(); return k < 0.15 ? undefined : k < 0.25 ? R.pick([0, null, '']) : k < 0.45 ? 1700 : k < 0.6 ? R.pick([1699, 1699.49, 1699.5, 1699.99, 1700.01, 1701, 3400])
    : k < 0.9 ? R.odd(0, 1700) : k < 0.95 ? R.odd(1700, 20000) : R.pick([-5, 0.01, 0.49, 0.5, 1000.005, 1e6]); };
  for (let i = 0; i < 1200; i++) {
    const status = R.pick(SS_STATUSES), home = R.pick(SS_HOMES);
    const sps = [gift(spouse(R.pick(['NY', 'NJ']), R.odd(12000, 75000)), draw()), gift(spouse('none', 0), draw())];
    if (status === 'joint' || status === 'separate') if (R.chance(0.5)) sps[1] = gift(spouse(R.pick(['NY', 'NJ']), R.odd(5000, 50000)), draw());
    const o = { dependents: Array.from({ length: R.int(0, 3) }, () => kid(R.int(0, 18))), childcare: R.chance(0.4) ? R.odd(0, 8000) : 0 };
    if (status === 'separate') o.dependents.forEach((d, k) => { d.claimedBy = k % 2; });
    push('sgx-low', `${status} ${home} low #${i}`, 2027, status, home, sps, o);
  }
  for (let i = 0; i < 2400; i++) {
    const year = R.pick([2025, 2026, 2027, 2027, 2027, 2027]), status = R.pick(SS_STATUSES), home = R.pick(SS_HOMES);
    // homeDraw knows 2025 and 2026; a 2027 household is a 2026 draw with the year changed.
    const inp = homeDraw(R, year === 2027 ? 2026 : year, status, home);
    inp.year = year;
    inp.spouses.forEach(sp => gift(sp, draw()));
    out.push({ set: 'sgx-fuzz', label: `${status} ${year} ${home} fuzz #${i}`, input: inp });
  }
  return out;
}

// ---------------------------------------------------------------- tax year 2027 and the next-year plan (docs/spec.md section 18)
// Sets nextyear-*, appended after every earlier set with their own seed, so the first 236,112 scenarios stay
// byte-identical (spec 18.13 N10, checked against tests/diff/baseline-2025-2026.json). Two families:
//  - nextyear-2027-*: plain 2027 households, no pay stub (every status, home and job, bracket and threshold pins,
//    children in each page age group, itemizers, Social Security entries, withholding);
//  - nextyear-plan-*: next-year inputs X' that the page builds from a year-Y page state, exactly as spec 18.4 and 18.5
//    say (plan year 2027, some 2026), and nextyear-plan-bad: deliberately malformed stubs.
const NX_SEED = 20371214;
const NX_YEAR = 2027;
const NX_STATUSES = ['joint', 'single', 'hoh', 'separate'];
const NX_HOMES = ['NJ', 'NY', 'NYC', 'Yonkers'];
const NX_JOBS = ['NY', 'NYY', 'NJ', 'none'];
const NX_N = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 };       // spec 18.7: Table 3 counts, 2026 and 2027
// The page's dependent groups (src/page.html DEP_GROUPS, plus "4 or 5" at a New York home): [age, student]
const NX_DEP_GROUPS = [[3, false], [9, false], [14, false], [17, false], [20, true], [22, true], [30, false], [4, false]];
const nxOne = st => st === 'single' || st === 'hoh';
const nxKids = R => {
  const k = R.int(0, 4);
  if (k === 0) return [];
  if (k === 4) return NX_DEP_GROUPS.map(([a, s]) => kid(a, s));            // one child in every group
  return Array.from({ length: R.int(1, 4) }, () => { const [a, s] = R.pick(NX_DEP_GROUPS); return kid(a, s); });
};
function nxHousehold(year, status, home, jobs, salaries, o) {
  const inp = plInput(year, status, home, jobs, salaries, o);
  if (status === 'hoh' && !inp.dependents.length) inp.dependents = [kid(9)];
  return inp;
}
const nxQ = key => r => (r.returns ? r.returns[0].values[key] : r.values[key]);

// nextyear-2027-pin: every 2027 bracket edge (federal, New York, New Jersey, New York City) of each status, the state and
// local tax threshold, the Social Security wage limit, the New Jersey payroll wage bases, the New York disability and
// family leave maximums and the Additional Medicare thresholds, at -1 / at / +1, at every home.
function nxPins() {
  const out = [], y = NX_YEAR, P = params(y), PR = P.payroll, F = P.fed;
  const pin = (label, tmpl, q, T, x0) => {
    for (const d of [-1, 0, 1]) {
      const s = solve(tmpl, 'salA', q, T + d, x0 != null ? x0 + d : null);
      const inp = clone(tmpl); K.salA(inp, s.x);
      out.push({ set: 'nextyear-2027-pin', label: `${label} ${d < 0 ? 'T-1' : d > 0 ? 'T+1' : 'T'} (target ${T + d}${s.exact ? '' : ', approx'})`, input: inp });
    }
  };
  const direct = (label, tmpl, T) => {
    for (const d of [-1, 0, 1]) { const inp = clone(tmpl); inp.spouses[0].salary = T + d; out.push({ set: 'nextyear-2027-pin', label: `${label} salary ${T + d}`, input: inp }); }
  };
  for (const st of NX_STATUSES) for (const home of NX_HOMES) {
    const mk = (job, o) => nxHousehold(y, st, home, [job, st === 'separate' ? 'NJ' : 'none'], [0, st === 'separate' ? 40000 : 0], o);
    const tag = `2027 ${st} ${home}`;
    const fedJob = home === 'NJ' ? 'NJ' : 'NY';
    const std = F.byStatus[st].stdDeduction;
    for (const b of F.byStatus[st].brackets.filter(b => b.over > 0)) pin(`${tag} fed bracket edge ${b.over}`, mk(fedJob), nxQ('fed_taxable_income'), b.over, b.over + std);
    pin(`${tag} fed tax table limit ${F.tableLimit}`, mk(fedJob), nxQ('fed_taxable_income'), F.tableLimit, F.tableLimit + std);
    const N = P.ny.byStatus[st];
    for (const b of N.schedule.filter(b => b.over > 0)) pin(`${tag} NY bracket edge ${b.over}`, mk('NY'), nxQ('ny_taxable_income'), b.over, b.over + N.stdDeduction);
    for (const b of P.nj.byStatus[st].schedule.filter(b => b.over > 0)) pin(`${tag} NJ bracket edge ${b.over}`, mk('NJ'), nxQ('nj_taxable_income'), b.over, b.over + 2000);
    if (home === 'NYC') for (const b of P.nyc.byStatus[st].schedule.filter(b => b.over > 0)) pin(`${tag} NYC bracket edge ${b.over}`, mk('NY'), nxQ('nyc_taxable_income'), b.over, b.over + N.stdDeduction);
    // state and local tax threshold: an itemizing household, federal AGI at the status threshold
    const it = mk(fedJob, { propertyTax: 25000, mortgageInterest: 40000, donations: 5000 });
    pin(`${tag} SALT threshold AGI ${F.byStatus[st].saltThreshold}`, it, nxQ('fed_agi'), F.byStatus[st].saltThreshold, F.byStatus[st].saltThreshold);
    // payroll wage bases and maximums, per job
    for (const job of ['NY', 'NYY', 'NJ']) {
      direct(`${tag} ${job} Social Security wage limit`, mk(job), PR.ssBase);
      direct(`${tag} ${job} Additional Medicare per person`, mk(job), F.addlMedicareWithholdThreshold);
      direct(`${tag} ${job} Additional Medicare status threshold`, mk(job), F.byStatus[st].addlMedicareThreshold);
    }
    direct(`${tag} NJ unemployment wage base`, mk('NJ'), PR.njUiBase);
    direct(`${tag} NJ disability and family leave wage base`, mk('NJ'), PR.njTdiFliBase);
    direct(`${tag} NY disability maximum`, mk('NY'), Math.round(PR.nyDblAnnualMax / PR.nyDblRate));
    direct(`${tag} NY family leave maximum`, mk('NY'), Math.round(PR.nyPflMax / PR.nyPflRate));
  }
  return out;
}

// nextyear-2027-grid: status x home x job pair x income level (0 to very high, the 2027 edges among them), children,
// itemizers, Social Security entries and withholding drawn per household.
const NX_LEVELS = [0, 1, 999.99, 12800, 25000, 46400, 60000, 99958, 104050, 150000, 177100, 192300, 250000, 400000, 600000,
  1000000, 5000000, 30000000];
function nxExtras(R, year, inp) {
  inp.dependents = inp.filingStatus === 'hoh' ? [kid(9)].concat(nxKids(R)) : nxKids(R);
  if (inp.dependents.length && R.chance(0.4)) { inp.childcare = R.pick([1500, 6000, 12000]); if (R.chance(0.5)) inp.dcfsa = { amount: R.pick([2500, 5000, 7500]), spouse: R.int(0, 1) }; }
  if (R.chance(0.35)) {     // itemizer
    inp.propertyTax = R.int(3000, 45000); inp.mortgageInterest = R.int(0, 70000); inp.donations = R.chance(0.6) ? R.int(100, 40000) : 0;
  } else if (R.chance(0.3)) inp.donations = R.int(50, 3000);
  if (R.chance(0.25)) { inp.interest = R.int(0, 30000); inp.qualDividends = R.int(0, 20000); inp.ordDividends = inp.qualDividends + R.int(0, 5000); inp.ltGains = R.chance(0.5) ? R.int(0, 200000) : 0; }
  inp.spouses.forEach(sp => {
    if (sp.workState === 'none') return;
    const s = Number(sp.salary) || 0;
    if (R.chance(0.3)) sp.k401 = Math.min(s, R.pick([3000, 10000, K401_LIMIT[year]]));
    if (R.chance(0.2)) sp.healthPremiums = Math.min(Math.max(0, s - (sp.k401 || 0)), R.int(500, 9000));
    if (R.chance(0.5)) {   // withholding entered (year totals), some taxes blank
      const w = j => (R.chance(0.25) ? null : Math.round(s * R.pick([0, 0.02, 0.05, 0.12, 0.25])));
      sp.withheld = { fed: w(), ny: w(), nj: w() };
      if (inp.home === 'NYC' || inp.home === 'Yonkers' || sp.workInYonkers) { sp.withheld.nyc = w(); sp.withheld.yonkers = w(); }
    }
    if (R.chance(0.25)) {   // Social Security box: own figure, around the maximum, or far above
      const M = SS_MAX_CENTS[year];
      sp.socialSecurityWithheld = ssKindValue(R, R.pick(SS_KINDS.slice(1)), ssOwnCents(year, Math.round(s * 100)), M);
    }
  });
  return inp;
}
function nxGrid(R) {
  const out = [];
  for (const st of NX_STATUSES) for (const home of NX_HOMES) {
    const pairs = nxOne(st) ? NX_JOBS.map(j => [j, 'none']) : NX_JOBS.flatMap(a => NX_JOBS.map(b => [a, b]));
    for (const jobs of pairs) for (const L of NX_LEVELS) {
      const sal = [jobs[0] === 'none' ? 0 : L, jobs[1] === 'none' ? 0 : R.pick(NX_LEVELS)];
      const inp = nxExtras(R, NX_YEAR, nxHousehold(NX_YEAR, st, home, jobs, sal));
      if (jobs[0] === 'none') inp.interest = L;      // no job: the level is investment income
      out.push({ set: 'nextyear-2027-grid', label: `2027 ${st} ${home} ${jobs.join('/')} level ${L}`, input: inp });
    }
  }
  return out;
}
// nextyear-2027-fuzz: random 2027 households, every input kind, odd cents, zeros and extremes.
function nxFuzz(R, n) {
  const out = [];
  const money = (p0, lo, hi) => (R.chance(p0) ? 0 : R.logu(lo, hi));
  for (let i = 0; i < n; i++) {
    const st = R.pick(NX_STATUSES), home = R.pick(NX_HOMES), extreme = R.chance(0.03);
    const jobs = [R.pick(NX_JOBS), nxOne(st) && R.chance(0.7) ? 'none' : R.pick(NX_JOBS)];
    const sal = jobs.map(j => (j === 'none' ? 0 : R.chance(0.03) ? R.odd(0, 3) : R.logu(500, extreme ? 60000000 : 3500000)));
    const inp = nxHousehold(NX_YEAR, st, home, jobs, sal, {
      dependents: Array.from({ length: R.chance(0.4) ? 0 : R.int(1, 6) }, () => { const a = R.int(0, 30); return kid(a, a >= 17 && a < 24 && R.chance(0.5)); }),
      dcfsa: { amount: money(0.7, 100, 9000), spouse: R.int(0, 1) }, childcare: money(0.6, 100, 25000),
      interest: money(0.5, 1, extreme ? 5000000 : 200000), stGains: money(0.6, 10, 500000), ltGains: money(0.5, 10, extreme ? 20000000 : 1500000),
      donations: money(0.4, 10, R.chance(0.1) ? 2000000 : 60000), propertyTax: money(0.4, 100, 70000), mortgageInterest: money(0.5, 100, 90000)
    });
    if (st === 'hoh' && !inp.dependents.length) inp.dependents = [kid(R.int(0, 18))];
    inp.ordDividends = money(0.5, 5, 400000); inp.qualDividends = R.odd(0, inp.ordDividends);
    if (R.chance(0.2)) { inp.hsaCoverage = R.pick(['self', 'family']); }
    inp.spouses.forEach(sp => {
      const s = Number(sp.salary) || 0;
      sp.k401 = money(0.5, 50, 32000);
      sp.healthPremiums = money(0.6, 30, 25000);
      if (inp.hsaCoverage && R.chance(0.6)) { sp.hsa = R.logu(10, 11000); sp.age55 = R.chance(0.3); }
      if (R.chance(0.15)) sp.healthFsa = R.logu(10, 4500);
      if (R.chance(0.6)) sp.withheld = { fed: R.chance(0.3) ? null : R.odd(0, s * 0.3 + 1), ny: R.chance(0.4) ? null : R.odd(0, s * 0.08 + 1),
        nj: R.chance(0.4) ? null : R.odd(0, s * 0.06 + 1), nyc: R.chance(0.6) ? null : R.odd(0, s * 0.04 + 1), yonkers: R.chance(0.7) ? null : R.odd(0, s * 0.01 + 1) };
      if (R.chance(0.2)) sp.socialSecurityWithheld = ssKindValue(R, R.pick(SS_KINDS.slice(1)), ssOwnCents(NX_YEAR, Math.round(Math.max(0, s) * 100)), SS_MAX_CENTS[NX_YEAR]);
    });
    if (st === 'separate') inp.dependents.forEach(d => { if (R.chance(0.7)) d.claimedBy = R.int(0, 1); });
    if (R.chance(0.02)) inp.spouses[0].salary = -R.odd(1, 5000);         // negative input: clamp and warning
    out.push({ set: 'nextyear-2027-fuzz', label: `2027 fuzz ${st} ${home} ${jobs.join('/')} #${i}`, input: inp });
  }
  return out;
}
// nextyear-2027-ss: the Social Security box (spec 17) on 2027 households, entries around the 2027 maximum; these get
// the section 17.7 invariants in run.js.
function nxSs(R, reps) {
  const out = [];
  for (const st of NX_STATUSES) for (const home of NX_HOMES) for (let k = 0; k < reps; k++) for (const cls of SS_SAL_CLASSES) {
    const a = ssPerson(R, NX_YEAR, cls), b = ssPerson(R, NX_YEAR, R.pick(SS_SAL_CLASSES));
    const sps = [a.sp, b.sp];
    const kinds = [R.pick(SS_KINDS), R.pick(SS_KINDS)];
    sps.forEach((sp, j) => ssSet(sp, ssKindValue(R, kinds[j], ssOwnCents(NX_YEAR, [a.w, b.w][j]), SS_MAX_CENTS[NX_YEAR])));
    const inp = ssHousehold(NX_YEAR, st, home, sps, ssExtras(R, NX_YEAR, st));
    const wh = ssWithheld(R, inp.spouses, st);
    out.push({ set: 'nextyear-2027-ss', label: `2027 ${st} ${home} ${cls} ${kinds.join('/')} ${wh} #${k}`, input: inp });
  }
  return out;
}

// ---- next-year inputs (spec 18.4 and 18.5)
// X' from the year-Y input X: year + 1; stubs, withholdingPlan, every withheld and socialSecurityWithheld removed;
// every other key copied as it is (I1 to I5).
function nxNextInput(X) {
  const x = clone(X);
  x.year = X.year + 1;
  (x.spouses || []).forEach(sp => { delete sp.paystub; delete sp.withheld; delete sp.socialSecurityWithheld; });
  delete x.withholdingPlan;
  return x;
}
// The page's w4People: people on the household's returns whose workState is NY or NJ.
const nxW4People = inp => (nxOne(inp.filingStatus) ? [0] : [0, 1]).filter(i => ['NY', 'NJ'].includes(inp.spouses[i].workState));
const nxJob = sp => (sp.workState === 'NJ' ? 'NJ' : sp.workState === 'NY' ? (sp.workInYonkers ? 'NYY' : 'NY') : 'none');
// Shown taxes of a person (required or optional, section 16.5), in the helper's order.
const nxShown = (inp, i) => PL_TAXES.filter(j => { const r = plRole(nxJob(inp.spouses[i]), inp.home, j); return r[0] || r[1]; });
const nxCents = v => Math.round(v * 100);
// The stub of 18.5 from one person's plan boxes: { freq, perCheck: { tax: amount }, pay, next } (null = blank).
function nxStub(inp, i, box) {
  const sp = inp.spouses[i], shown = nxShown(inp, i);
  const ps = {};
  if (box.freq) { ps.frequency = box.freq; ps.checksLeft = NX_N[box.freq]; }
  if (box.next != null) ps.checksBeforeChange = box.next;
  const salary = Number(sp.salary) || 0;
  if (box.pay != null) ps.payPerCheck = box.pay;
  else if (salary > 0 && box.freq) { const N = NX_N[box.freq]; ps.payPerCheck = Math.floor((2 * nxCents(salary) + N) / (2 * N)) / 100; }
  ps.withheldToDate = {}; shown.forEach(j => { ps.withheldToDate[j] = 0; });
  ps.withheldPerCheck = {}; shown.forEach(j => { if (box.perCheck[j] != null) ps.withheldPerCheck[j] = box.perCheck[j]; });
  return ps;
}
const nxHasEntry = box => !!box.freq || box.pay != null || box.next != null || Object.values(box.perCheck).some(v => v != null);
// Adds the 18.5 stubs (and the joint share) to X'. boxes[i] for each w4 person; share null = blank.
function nxAddStubs(x, boxes, share) {
  const ppl = nxW4People(x);
  ppl.forEach(i => { if (boxes[i] && nxHasEntry(boxes[i])) x.spouses[i].paystub = nxStub(x, i, boxes[i]); });
  if (statusOf27(x) === 'joint' && ppl.length === 2 && share != null) x.withholdingPlan = { extraShareA: share };
  return x;
}
const statusOf27 = inp => (['joint', 'single', 'hoh', 'separate'].includes(inp.filingStatus) ? inp.filingStatus : 'joint');
// A year-Y page state X: the household with its year-Y withholding, Social Security box and (sometimes) a catch-up stub.
function nxPageState(R, Y, status, home, jobs, salaries, extra) {
  const X = nxHousehold(Y, status, home, jobs, salaries, extra);
  X.dependents = status === 'hoh' ? [kid(9)].concat(nxKids(R)) : nxKids(R);
  if (R.chance(0.3)) { X.propertyTax = R.int(3000, 30000); X.mortgageInterest = R.int(0, 50000); }
  if (R.chance(0.2)) X.interest = R.int(1, 20000);
  if (status === 'separate') X.dependents.forEach((d, k) => { d.claimedBy = k % 2; });
  X.spouses.forEach(sp => {
    if (sp.workState === 'none') return;
    const s = Number(sp.salary) || 0;
    if (R.chance(0.6)) sp.withheld = { fed: Math.round(s * 0.14), ny: sp.workState === 'NY' ? Math.round(s * 0.05) : null, nj: Math.round(s * 0.02) };
    if (R.chance(0.2)) sp.socialSecurityWithheld = Math.round(Math.min(s, 250000) * 6.2) / 100;
    if (R.chance(0.2)) sp.paystub = { frequency: 'biweekly', checksLeft: R.int(0, 3), payPerCheck: Math.round(s / 26), withheldToDate: { fed: Math.round(s * 0.12) }, withheldPerCheck: { fed: Math.round(s * 0.005) } };
  });
  if (status === 'joint' && R.chance(0.3)) X.withholdingPlan = { extraShareA: R.pick([0, 1, 0.5]) };
  return X;
}
// Latest-paycheck amounts steered toward the year's tax: per tax and return, kind short | over | near (remaining -1 / 0 / +1
// territory) | zero | blank (required box left blank: MISSING_INPUT) | above-pay. Optional taxes mostly blank.
function nxBoxes(R, x, o) {
  o = o || {};
  const ppl = nxW4People(x);
  const boxes = {};
  ppl.forEach(i => {
    const freq = o.freqs && o.freqs[i] !== undefined ? o.freqs[i] : R.chance(0.96) ? R.pick(PL_FREQS) : null;
    const next = o.next && o.next[i] !== undefined ? o.next[i] : R.chance(0.55) ? null : (f => R.pick([0, 1, 2, NX_N[f] - 1, NX_N[f]]))(freq || 'biweekly');
    const pay = o.pay && o.pay[i] !== undefined ? o.pay[i] : R.chance(0.85) ? null : R.chance(0.1) ? 0 : R.odd(200, 20000);
    boxes[i] = { freq, next, pay, perCheck: {} };
  });
  const T = plTaxes(x);
  if (!T) return boxes;
  plGroups(statusOf27(x)).forEach((g, r) => {
    const holders = g.filter(i => boxes[i]);
    PL_TAXES.forEach(j => {
      const kind = o.kinds && o.kinds[j] ? o.kinds[j] : R.pick(['short', 'short', 'over', 'near', 'zero', 'blank', 'above-pay']);
      const req = holders.filter(i => plRole(nxJob(x.spouses[i]), x.home, j)[0]);
      const opt = holders.filter(i => !req.includes(i) && plRole(nxJob(x.spouses[i]), x.home, j)[1]);
      opt.forEach(i => { if (R.chance(0.3)) boxes[i].perCheck[j] = R.chance(0.5) ? 0 : R.odd(1, 300); });
      if (!req.length) return;
      const t = Math.max(0, T[r][j]);
      const Nof = i => NX_N[boxes[i].freq || 'biweekly'];
      const payOf = i => { const s = Number(x.spouses[i].salary) || 0; return s / Nof(i); };
      if (kind === 'blank') { boxes[R.pick(req)].perCheck[j] = null; req.forEach(i => { if (R.chance(0.5) && boxes[i].perCheck[j] === undefined) boxes[i].perCheck[j] = R.odd(0, 500); }); return; }
      if (kind === 'zero') { req.forEach(i => { boxes[i].perCheck[j] = 0; }); return; }
      if (kind === 'above-pay') { req.forEach(i => { boxes[i].perCheck[j] = Math.round(payOf(i) * R.pick([1.01, 1.5, 3]) * 100) / 100 + 1; }); return; }
      const target = kind === 'near' ? t - R.int(-1, 1) : kind === 'over' ? Math.round(t * R.pick([1.1, 1.5, 2, 4])) + R.int(1, 500) : Math.round(t * R.pick([0, 0.3, 0.7, 0.9, 0.98]));
      // projection cents to aim at, split over the required holders, per paycheck = share / N (cents), +-1 cent
      let left = Math.max(0, target) * 100;
      req.forEach((i, k) => {
        const share = k === req.length - 1 ? left : Math.floor(left * R());
        left -= share;
        const c = Math.max(0, Math.round(share / Nof(i)) + (kind === 'near' ? R.int(-1, 1) : 0));
        boxes[i].perCheck[j] = c / 100;
      });
    });
  });
  return boxes;
}
const NX_SHARES = [null, null, 0, 1, 0.5, 0.25, 0.7, 0.3333, 0.9999, 0.0001];
function nxPlanHousehold(R, Y1, status, home, jobs, o) {
  o = o || {};
  const sal = o.salaries || jobs.map(j => (j === 'none' ? 0 : R.chance(0.05) ? 0 : R.chance(0.5) ? R.int(15000, 140000) : R.logu(140000, 2500000)));
  const X = nxPageState(R, Y1 - 1, status, home, jobs, sal);
  const x = nxNextInput(X);
  const boxes = nxBoxes(R, x, o);
  return nxAddStubs(x, boxes, o.share !== undefined ? o.share : R.pick(NX_SHARES));
}
// nextyear-plan-grid: plan year 2027, every status x home x job pair x frequency of the first person.
function nxPlanGrid(R) {
  const out = [];
  for (const st of NX_STATUSES) for (const home of NX_HOMES) {
    const pairs = nxOne(st) ? NX_JOBS.map(j => [j, R.pick(NX_JOBS)]) : NX_JOBS.flatMap(a => NX_JOBS.map(b => [a, b]));
    for (const jobs of pairs) for (const f of PL_FREQS) for (let k = 0; k < 2; k++) {
      const inp = nxPlanHousehold(R, NX_YEAR, st, home, jobs, { freqs: { 0: f } });
      out.push({ set: 'nextyear-plan-grid', label: `plan 2027 ${st} ${home} ${jobs.join('/')} ${f} #${k}`, input: inp });
    }
  }
  return out;
}
// nextyear-plan-edges: one worker (and joint couples) per home and job: remaining near 0, every next-year box value
// (blank, 0, 1, 2, N - 1, N, above N), latest paycheck 0 everywhere, a required box blank, over-withheld, above pay.
function nxPlanEdges(R) {
  const out = [];
  for (const st of NX_STATUSES) for (const home of NX_HOMES) for (const job of ['NY', 'NYY', 'NJ']) for (const f of PL_FREQS) {
    const N = NX_N[f];
    const jobs = [job, st === 'joint' ? R.pick(['none', 'NY', 'NJ']) : st === 'separate' ? R.pick(['NY', 'NJ', 'none']) : 'none'];
    const tag = `plan 2027 ${st} ${home} ${jobs.join('/')} ${f}`;
    for (const nb of [null, 0, 1, 2, N - 1, N, N + R.int(1, 5)]) {
      out.push({ set: 'nextyear-plan-edges', label: `${tag} next-year box ${nb}`, input: nxPlanHousehold(R, NX_YEAR, st, home, jobs, { freqs: { 0: f, 1: f }, next: { 0: nb } }) });
    }
    for (const kind of ['near', 'near', 'zero', 'blank', 'over', 'above-pay']) {
      const kinds = {}; PL_TAXES.forEach(j => { kinds[j] = kind; });
      out.push({ set: 'nextyear-plan-edges', label: `${tag} every tax ${kind}`, input: nxPlanHousehold(R, NX_YEAR, st, home, jobs, { freqs: { 0: f }, next: { 0: null, 1: null }, kinds }) });
    }
  }
  return out;
}
// nextyear-plan-fuzz: random page states, plan year 2027 (some 2026, from a 2025 page).
function nxPlanFuzz(R, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const Y1 = R.chance(0.85) ? 2027 : 2026, st = R.pick(NX_STATUSES), home = R.pick(NX_HOMES);
    const jobs = [R.pick(NX_JOBS), R.pick(NX_JOBS)];
    out.push({ set: 'nextyear-plan-fuzz', label: `plan ${Y1} ${st} ${home} ${jobs.join('/')} #${i}`, input: nxPlanHousehold(R, Y1, st, home, jobs) });
  }
  return out;
}
// nextyear-plan-bad: stubs the page never builds: wrong or missing frequency, checksLeft other than N, malformed
// next-year box, so-far entries not 0, odd per-paycheck entries, a stub on a person with no job or on Spouse 2 of a
// one-person return, leftover year-Y keys, a share out of range.
function nxPlanBad(R, n) {
  const out = [];
  const odd = () => R.pick(['abc', '12', ' ', true, false, [], {}, -R.int(1, 5000), -0.01, 0.005, 1e13, null, '', NaN]);
  for (let i = 0; i < n; i++) {
    const Y1 = R.chance(0.85) ? 2027 : 2026, st = R.pick(NX_STATUSES), home = R.pick(NX_HOMES);
    const jobs = [R.pick(['NY', 'NJ', 'NYY']), R.pick(NX_JOBS)];
    const inp = nxPlanHousehold(R, Y1, st, home, jobs, { freqs: { 0: R.pick(PL_FREQS) } });
    const what = [];
    for (let h = R.int(1, 3); h > 0; h--) {
      const j = R.int(0, 1), sp = inp.spouses[j];
      const k = R.int(0, 10);
      if (k === 0) { sp.paystub = { frequency: R.pick(['weekly', 'monthly']), checksLeft: 3, payPerCheck: 1000, withheldToDate: { fed: 0 }, withheldPerCheck: { fed: 10 } }; what.push(`stub on spouse ${j + 1} (${sp.workState})`); continue; }
      if (k === 1) { sp.paystub = R.pick(['x', 7, [], null, true]); what.push(`spouse ${j + 1} paystub ${JSON.stringify(sp.paystub)}`); continue; }
      if (!sp.paystub || typeof sp.paystub !== 'object') continue;
      const ps = sp.paystub;
      const N = NX_N[ps.frequency] || 26;
      if (!ps.withheldToDate || typeof ps.withheldToDate !== 'object') ps.withheldToDate = {};
      if (!ps.withheldPerCheck || typeof ps.withheldPerCheck !== 'object') ps.withheldPerCheck = {};
      if (k === 2) { ps.frequency = R.pick(['Weekly', 'daily', '', 52, null, 'biweekly ']); what.push(`frequency ${JSON.stringify(ps.frequency)}`); }
      else if (k === 3) { ps.checksLeft = R.pick([N + 1, N + 2, 60, 0, -1, N - 0.5, String(N), null, 1]); what.push(`checksLeft ${JSON.stringify(ps.checksLeft)}`); }
      else if (k === 4) { ps.checksBeforeChange = R.pick([N + R.int(1, 20), -1, 1.5, '2', odd()]); what.push(`checksBeforeChange ${JSON.stringify(ps.checksBeforeChange)}`); }
      else if (k === 5) { const t = R.pick(PL_TAXES); ps.withheldToDate[t] = R.pick([R.odd(1, 9000), null, odd()]); what.push(`withheldToDate.${t} ${JSON.stringify(ps.withheldToDate[t])}`); }
      else if (k === 6) { const t = R.pick(PL_TAXES); ps.withheldPerCheck[t] = R.pick([odd(), R.odd(1e5, 1e7)]); what.push(`withheldPerCheck.${t} ${JSON.stringify(ps.withheldPerCheck[t])}`); }
      else if (k === 7) { ps.payPerCheck = R.pick([0, -100, '100', null, odd()]); what.push(`payPerCheck ${JSON.stringify(ps.payPerCheck)}`); }
      else if (k === 8) { delete ps.withheldToDate; what.push('withheldToDate missing'); }
      else if (k === 9) { sp.withheld = { fed: R.int(0, 30000), ny: null, nj: R.int(0, 5000) }; sp.socialSecurityWithheld = R.odd(1000, 15000); what.push('year-Y withheld and Social Security left in'); }
      else { inp.withholdingPlan = { extraShareA: R.pick([-0.5, 1.5, 2, '0.5', true, 0.123456]) }; what.push(`extraShareA ${JSON.stringify(inp.withholdingPlan.extraShareA)}`); }
    }
    out.push({ set: 'nextyear-plan-bad', label: `plan ${Y1} ${st} ${home} ${jobs.join('/')} ${what.join('; ') || 'unchanged'} #${i}`, input: inp });
  }
  return out;
}
// nextyear-2027-cases and nextyear-plan-cases: the worked cases of spec 18.14 (R1 to R7; 0 to 9 with 5b, 6b, 8b, 9b).
function nxCases() {
  const out = [];
  const H = (status, home, sps, o) => { const inp = base(NX_YEAR, Object.assign({ spouses: sps }, o || {})); inp.filingStatus = status; inp.home = home; sps.forEach(sp => { delete sp.withheld; }); return inp; };
  const S = (ws, salary) => spouse(ws, salary), none = () => spouse('none', 0);
  const plain = (label, inp) => out.push({ set: 'nextyear-2027-cases', label: `spec 18.14 ${label}`, input: inp });
  plain('R1', H('single', 'NJ', [S('NJ', 68625), none()]));
  plain('R2', H('joint', 'NJ', [S('NJ', 100000), S('NJ', 37250)]));
  plain('R3', H('hoh', 'NY', [S('NY', 94575), none()], { dependents: [kid(9), kid(14)] }));
  plain('R4', H('separate', 'NJ', [S('NJ', 413425), S('NJ', 40000)]));
  plain('R5', H('single', 'NJ', [S('NJ', 195000), none()]));
  plain('R6', H('joint', 'NJ', [S('NJ', 330000), S('NJ', 270000)], { mortgageInterest: 30000 }));
  plain('R7', H('joint', 'NYC', [S('NY', 60000), S('NY', 40000)]));
  const plan = (label, x, boxes, share) => out.push({ set: 'nextyear-plan-cases', label: `spec 18.14 ${label}`, input: nxAddStubs(x, boxes, share == null ? null : share) });
  const box = (freq, perCheck, next, pay) => ({ freq, perCheck, next: next == null ? null : next, pay: pay == null ? null : pay });
  // case 0: the 2026 page state X (with its catch-up stub) and its X', which is case 2
  const X0 = base(2026, { spouses: [S('NY', 104000), S('NJ', 72000)], dependents: [kid(9), kid(9)] });
  X0.filingStatus = 'joint'; X0.home = 'NJ';
  X0.spouses[0].withheld = { fed: 15000, ny: null, nj: null }; X0.spouses[0].socialSecurityWithheld = 7000;
  X0.spouses[0].paystub = { frequency: 'biweekly', checksLeft: 1, payPerCheck: 4000, withheldToDate: { fed: 12500 }, withheldPerCheck: { fed: 500, ny: 220 } };
  out.push({ set: 'nextyear-plan-cases', label: 'spec 18.14 case 0 X (2026, catch-up stub)', input: clone(X0) });
  const case2 = () => nxNextInput(X0);
  plan('case 2 (case 0 X\')', case2(), { 0: box('biweekly', { fed: 500, ny: 220 }), 1: box('semimonthly', { fed: 300, nj: 90 }, 1) });
  const c1 = () => H('single', 'NJ', [S('NJ', 78000), none()]);
  plan('case 1', c1(), { 0: box('biweekly', { fed: 250, nj: 80 }) });
  plan('case 3', H('separate', 'NY', [S('NY', 72000), S('NJ', 78000)]), { 0: box('monthly', { fed: 500, ny: 300 }), 1: box('weekly', { fed: 150, nj: 40 }, 2) });
  plan('case 4', H('single', 'NYC', [S('NY', 120000), none()]), { 0: box('semimonthly', { fed: 600, ny: 260, nyc: 180 }) });
  const c5 = () => H('single', 'NJ', [S('NY', 48000), none()], { interest: 4000 });
  plan('case 5', c5(), { 0: box('monthly', { fed: 0, ny: 0 }) });
  plan('case 5b', c5(), { 0: box('monthly', { ny: 0 }) });
  plan('case 6', H('single', 'NJ', [S('NJ', 91000), none()]), { 0: box('biweekly', { fed: 500, nj: 160 }) });
  plan('case 6b', H('joint', 'NJ', [S('NJ', 52000), S('NJ', 104000)]), { 0: box('biweekly', { fed: 20, nj: 40 }), 1: box('biweekly', { fed: 800, nj: 180 }) }, 1);
  plan('case 7', c1(), { 0: box('biweekly', { fed: 300, nj: 70 }) });
  plan('case 8', H('joint', 'NJ', [S('NY', 130000), none()]), { 0: box('biweekly', { fed: 500, ny: 250 }) });
  { const x = nxAddStubs(H('joint', 'NJ', [S('NY', 130000), none()]), { 0: box('biweekly', { fed: 500, ny: 250 }) }, null);
    x.spouses[1].paystub = { frequency: 'weekly' };
    out.push({ set: 'nextyear-plan-cases', label: 'spec 18.14 case 8b (hand-made stub on Spouse 2, no job)', input: x }); }
  plan('case 9', c1(), { 0: box('biweekly', { fed: 250, nj: 80 }, 26) });
  plan('case 9b', c1(), { 0: box('biweekly', { fed: 250, nj: 80 }, 30) });
  return out;
}
function nextYearSets() {
  const R = rng(NX_SEED);
  const b27 = boundary([NX_YEAR]).map(s => Object.assign(s, { set: 'nextyear-2027-boundary' }));
  return [].concat(nxCases(), b27, nxPins(), nxGrid(R), nxFuzz(R, 6000), nxSs(R, 8), nxPlanGrid(R), nxPlanEdges(R),
    nxPlanFuzz(R, 6000), nxPlanBad(R, 2000));
}

// ---------------------------------------------------------------- plan for next year, simple view (docs/spec.md section 20)
// Sets nyplan-*: next-year inputs X' as spec 20.3 builds them: year Y + 1, no withheld, Social Security box or pay stub
// (I2), spouses[i].nextYear on every person on the returns with blank boxes left out (I8), the joint share when it holds
// a value (I7). Own seed, appended after every earlier set. Outside nyplan-fuzz the pre-tax amounts stay inside every
// section 3 limit, so the people the plan reads equal the input (run.js checks NY3 and NY7 against them).
const NP_SEED = 20381215;
const NP_STATUSES = ['joint', 'single', 'hoh', 'separate'];
const NP_HOMES = ['NJ', 'NY', 'NYC', 'Yonkers'];
const NP_JOBS = ['NY', 'NYY', 'NJ', 'none'];
const NP_TAXES = ['fed', 'ny', 'nyc', 'yonkers', 'nj'];
const NP_PAYCHECKS = ['12', '24', '26', '27', '52', '53', 'other', 'blank'];
const NP_ROUTES = ['simple', 'exact', 'raise', 'cut', 'both', 'none'];
// 20.5.2 E_j: the form line of each tax, and who has it
const NP_LINE = { fed: ['w4', 'step4c'], ny: ['it2104', 'line3'], nyc: ['it2104', 'line4'], yonkers: ['it2104', 'line5'], nj: ['njw4', 'line5'] };
const npHasLine = (home, sp, j) => (j === 'fed' ? npWorking(sp) : j === 'ny' ? sp.workState === 'NY' : j === 'nyc' ? home === 'NYC' && sp.workState === 'NY'
  : j === 'yonkers' ? home === 'Yonkers' && sp.workState === 'NY' : sp.workState === 'NJ');
const npPeople = st => (nxOne(st) ? [0] : [0, 1]);
const npHolders = st => (st === 'separate' ? [0, 1] : [0]);
const npWorking = sp => sp.workState === 'NY' || sp.workState === 'NJ';
// 16.5 "O": NJ home and a New York job (nj); a New York home and a New Jersey job (ny, nyc, yonkers)
const npHasOptional = (home, sp) => (home === 'NJ' ? sp.workState === 'NY' : sp.workState === 'NJ');
const npSalary = R => { const k = R(); return k < 0.2 ? R.odd(1000, 30000) : k < 0.75 ? R.int(30000, 250000) : k < 0.95 ? R.logu(250000, 3000000) : R.logu(3000000, 40000000); };
const npAmount = (R, lo, hi) => (R.chance(0.5) ? R.int(lo, hi) : R.odd(lo, hi));
function npPaychecks(R, kind) {
  if (kind === 'blank') return undefined;
  if (kind === 'other') return R.pick([1, 2, 4, 6, 10, 13, 25, 28, 48, 51, 54, 104, 365, 366, R.int(1, 366)]);
  return Number(kind);
}
function npW4(R, st) {
  const w = { status: R.chance(0.75) ? (st === 'joint' ? 'joint' : st === 'hoh' ? 'hoh' : 'single') : R.pick(['single', 'joint', 'hoh']) };
  if (R.chance(0.25)) w.step2 = R.chance(0.8);
  if (R.chance(0.3)) w.step3 = R.pick([0, 500, 2200, 4400, 6600, R.int(1, 12000), R.odd(0.01, 9000)]);
  if (R.chance(0.2)) w.step4a = R.pick([0, R.int(1, 40000), R.odd(0.01, 40000)]);
  if (R.chance(0.2)) w.step4b = R.pick([0, R.int(1, 40000), R.odd(0.01, 40000)]);
  if (R.chance(0.35)) w.step4c = R.pick([0, R.int(1, 400), R.odd(0.01, 900)]);
  return w;
}
function npIt2104(R, home, ykw) {
  const t = { status: R.pick(['single', 'married', 'higherSingle']) };
  if (R.chance(0.6)) t.line1 = R.chance(0.9) ? R.int(0, 10) : R.int(11, 30);
  if (home === 'NYC' && R.chance(0.6)) t.line2 = R.int(0, 12);
  if (R.chance(0.3)) t.line3 = R.pick([0, R.int(1, 200), R.odd(0.01, 300)]);
  if (home === 'NYC' && R.chance(0.3)) t.line4 = R.pick([0, R.int(1, 150), R.odd(0.01, 200)]);
  if (home === 'Yonkers' && R.chance(0.3)) t.line5 = R.pick([0, R.int(1, 60), R.odd(0.01, 80)]);
  if (home === 'NJ' && R.chance(0.5)) t.nyPercent = R.pick([100, 0, R.int(1, 99), R.odd(0.01, 99.99), 37.5, 12.345, 66.665]);
  if (ykw && R.chance(0.6)) t.yonkersPercent = R.pick([100, 0, R.int(1, 99), R.odd(0.01, 99.99), 50.005]);
  return t;
}
function npNjw4(R) {
  const n = {};
  if (R.chance(0.9)) n.filingBox = R.int(1, 5);
  if (R.chance(0.35)) n.rate = R.pick(['A', 'B', 'C', 'D', 'E']);
  if (n.filingBox === undefined && n.rate === undefined) n.filingBox = R.int(1, 5);
  if (R.chance(0.4)) n.line4 = R.int(0, 6);
  if (R.chance(0.35)) n.line5 = R.pick([0, R.int(1, 150), R.odd(0.01, 200)]);
  return n;
}
// One person's forms: none, partial (whole forms or their status left blank) or complete (every form chosen).
function npForms(R, inp, i, kind, ny) {
  const sp = inp.spouses[i], home = inp.home;
  if (kind === 'none' || !npWorking(sp)) return;
  const ykw = sp.workState === 'NY' && sp.workInYonkers === true && home !== 'Yonkers';
  ny.w4 = npW4(R, inp.filingStatus);
  if (sp.workState === 'NY') ny.it2104 = npIt2104(R, home, ykw);
  if (sp.workState === 'NJ') ny.njw4 = npNjw4(R);
  if (npHasOptional(home, sp)) ny.otherStateTax = R.chance(0.75) ? 'no' : 'yes';
  if (kind !== 'partial') return;
  for (const f of ['w4', 'it2104', 'njw4']) {
    if (!ny[f]) continue;
    if (R.chance(0.35)) delete ny[f];
    else if (R.chance(0.4)) { if (f === 'njw4') { delete ny[f].filingBox; delete ny[f].rate; } else delete ny[f].status; }
  }
  if (R.chance(0.4)) delete ny.otherStateTax;
}
// spouses[i].nextYear (20.3 I8). pay: same | raise | cut | blank (priorSalary left out).
function npNextYear(R, inp, i, o) {
  const sp = inp.spouses[i], s = Number(sp.salary) || 0, ny = {};
  if (!npWorking(sp)) { ny.priorSalary = s; return ny; }
  const pay = o.pay || 'same';
  if (pay === 'same') ny.priorSalary = s;
  else if (pay === 'raise') ny.priorSalary = Math.max(0, R.chance(0.3) ? Math.round((s - R.pick([0.01, 1, R.int(2, 3000)])) * 100) / 100 : Math.round(s / R.pick([1.01, 1.03, 1.05, 1.1, 1.25, 1.4])));
  else if (pay === 'cut') ny.priorSalary = R.chance(0.3) ? Math.round((s + R.pick([0.01, 1, R.int(2, 3000)])) * 100) / 100 : Math.round(s * R.pick([1.02, 1.1, 1.25, 1.6]));
  const P = npPaychecks(R, o.paychecks || R.pick(NP_PAYCHECKS));
  if (P !== undefined) ny.paychecks = P;
  npForms(R, inp, i, o.forms || 'none', ny);
  return ny;
}
const NP_PRIOR_RATE = { fed: 0.13, ny: 0.05, nyc: 0.03, yonkers: 0.006, nj: 0.025 };
// priorWithheld on the holder of each return (20.3: the household total on Spouse 1 for joint; each spouse's own for
// separate). kind: all | some | none.
function npPrior(R, inp, kind) {
  const st = inp.filingStatus;
  npHolders(st).forEach(h => {
    const ny = inp.spouses[h].nextYear;
    if (!ny || typeof ny !== 'object' || Array.isArray(ny)) return;
    const pay = (st === 'separate' ? [h] : npPeople(st)).reduce((a, k) => a + (Number(inp.spouses[k].salary) || 0), 0);
    const pw = {};
    NP_TAXES.forEach(j => {
      if (kind === 'none' || (kind === 'some' && R.chance(0.45))) return;
      pw[j] = R.chance(0.08) ? 0 : Math.round(pay * NP_PRIOR_RATE[j] * R.pick([0.5, 0.9, 1, 1.1, 1.6]) * 100) / 100;
    });
    if (Object.keys(pw).length) ny.priorWithheld = pw;
  });
}
const NP_SHARES = [0, 1, 0.5, 0.25, 0.7, 0.3333, 0.9999, 0.0001];
function npClean(R, inp) {   // pre-tax amounts inside every section 3 limit (k401, HSA, dependent care FSA, salary)
  const ppl = npPeople(inp.filingStatus).filter(i => npWorking(inp.spouses[i]));
  if (R.chance(0.15)) inp.hsaCoverage = R.pick(['self', 'family']);
  ppl.forEach(i => {
    const sp = inp.spouses[i], s = Number(sp.salary) || 0;
    if (s < 20000) return;
    if (R.chance(0.35)) sp.k401 = R.pick([1000, 6000, 15000, R.odd(1, 20000)]);
    if (R.chance(0.25)) sp.healthPremiums = npAmount(R, 100, 6000);
    if (R.chance(0.15)) sp.healthFsa = npAmount(R, 50, 3300);
    if (inp.hsaCoverage && R.chance(0.5)) sp.hsa = npAmount(R, 50, 2000);
  });
  const big = ppl.filter(i => (Number(inp.spouses[i].salary) || 0) >= 40000);
  if (inp.dependents.length && big.length && R.chance(0.3)) { inp.childcare = R.pick([2000, 6000]); inp.dcfsa = { amount: R.pick([1000, 2500, 5000, R.odd(1, 5000)]), spouse: R.pick(big) }; }
  if (R.chance(0.2)) inp.interest = R.int(1, 30000);
}
// Lands chosen taxes near a target balance from the engine's own first pass: simple route by the prior amount (cents
// that round to it included), exact route by one person's form line.
function npSteer(R, inp, p) {
  let r;
  try { r = E.computeTaxes(clone(inp)); } catch (e) { return; }
  const plan = r.nextYearPlan;
  if (!plan || !Array.isArray(plan.returns)) return;
  const st = inp.filingStatus, groups = plGroups(st);
  plan.returns.forEach((rt, k) => NP_TAXES.forEach(j => {
    const t = rt[j];
    if (!t || t.status === 'NOT_APPLICABLE' || R.chance(1 - p)) return;
    const tol = Math.max(1, t.tolerance);
    if (t.route === 'SIMPLE') {
      const b = R.pick([0, 0, 1, -1, R.int(1, tol), -R.int(1, tol), -(tol + 1), -(tol + R.int(2, 40)), R.int(2, 2000), -R.int(2, 2000)]);
      const prior = t.tax - b;
      if (prior < 0) return;
      const pw = inp.spouses[st === 'separate' ? k : 0].nextYear.priorWithheld;
      pw[j] = Math.max(0, prior * 100 + R.pick([0, 0, 0, -50, 49, -1, 1])) / 100;
    } else if (t.route === 'EXACT') {
      const who = groups[k].find(i => npHasLine(inp.home, inp.spouses[i], j));
      if (who === undefined) return;
      const ny = inp.spouses[who].nextYear, [form, line] = NP_LINE[j], P = ny.paychecks;
      if (!ny[form] || typeof P !== 'number') return;
      const b = R.pick([0, 0, -1, -R.int(1, P), -R.int(P, 3 * P), -R.int(1, Math.max(1, P - 1)), 1, R.int(1, 50)]);
      const c = typeof ny[form][line] === 'number' ? Math.round(ny[form][line] * 100) : 0;
      const c2 = c + Math.round(((t.tax - b) - t.projected) * 100 / P);
      if (c2 < 0) return;
      ny[form][line] = c2 / 100;
    }
  }));
}
// A whole household. o: year, status, home, jobs, salaries, route (one of NP_ROUTES per person), paychecks (per person),
// share, steer (probability per tax), clean (default true).
function npHousehold(R, o) {
  o = o || {};
  const year = o.year || (R.chance(0.9) ? 2027 : 2026);
  const st = o.status || R.pick(NP_STATUSES), home = o.home || R.pick(NP_HOMES);
  const jobs = o.jobs || [R.pick(NP_JOBS), nxOne(st) && R.chance(0.6) ? 'none' : R.pick(NP_JOBS)];
  const sal = o.salaries || jobs.map(j => (j === 'none' ? 0 : npSalary(R)));
  const inp = nxHousehold(year, st, home, jobs, sal);
  inp.spouses.forEach(sp => { delete sp.withheld; });
  inp.dependents = st === 'hoh' ? [kid(9)].concat(nxKids(R)) : nxKids(R);
  if (st === 'separate') inp.dependents.forEach((d, k) => { d.claimedBy = k % 2; });
  if (o.clean !== false) npClean(R, inp);
  const routes = o.route || [R.pick(NP_ROUTES), R.pick(NP_ROUTES)];
  let priorKind = 'none';
  npPeople(st).forEach(i => {
    const rk = routes[i];
    const pay = rk === 'raise' ? 'raise' : rk === 'cut' ? 'cut' : rk === 'exact' ? R.pick(['same', 'blank', 'raise']) : rk === 'none' ? R.pick(['same', 'raise', 'blank']) : 'same';
    const forms = rk === 'simple' ? (R.chance(0.7) ? 'none' : 'partial') : rk === 'none' ? 'none' : rk === 'exact' || rk === 'both' ? 'complete' : R.pick(['complete', 'complete', 'none', 'partial']);
    inp.spouses[i].nextYear = npNextYear(R, inp, i, { pay, forms, paychecks: o.paychecks && o.paychecks[i] });
    if (rk === 'simple' || rk === 'both' || rk === 'raise' || rk === 'cut') priorKind = 'all';
  });
  npPrior(R, inp, priorKind === 'all' ? (R.chance(0.85) ? 'all' : 'some') : R.pick(['none', 'none', 'some']));
  if (st === 'joint' && nxW4People(inp).length === 2) {
    const sh = o.share !== undefined ? o.share : R.chance(0.5) ? null : R.chance(0.2) ? R.int(0, 10000) / 10000 : R.pick(NP_SHARES);
    if (sh !== null) inp.withholdingPlan = { extraShareA: sh };
  }
  npSteer(R, inp, o.steer !== undefined ? o.steer : 0.75);
  return inp;
}
// nyplan-grid: every status x home x job pair x route (simple, exact, raise, cut, both, none) x paycheck count.
function npGrid(R) {
  const out = [];
  for (const st of NP_STATUSES) for (const home of NP_HOMES) {
    const pairs = nxOne(st) ? NP_JOBS.map(j => [j, 'none']) : NP_JOBS.flatMap(a => NP_JOBS.map(b => [a, b]));
    for (const jobs of pairs) for (const rk of NP_ROUTES) NP_PAYCHECKS.forEach(pk => {
      const inp = npHousehold(R, { status: st, home, jobs, route: [rk, R.pick(NP_ROUTES)], paychecks: [pk, R.pick(NP_PAYCHECKS)] });
      out.push({ set: 'nyplan-grid', label: `${inp.year} ${st} ${home} ${jobs.join('/')} ${rk} paychecks ${pk}`, input: inp });
    });
  }
  return out;
}
// nyplan-joint: joint couples with one, both or neither form set filled, each pay unchanged or changed.
function npJoint(R) {
  const out = [];
  const FORMS = [['exact', 'none'], ['none', 'exact'], ['exact', 'exact'], ['simple', 'simple']];
  const PAYS = [['same', 'same'], ['raise', 'same'], ['same', 'cut'], ['raise', 'cut']];
  for (const home of NP_HOMES) for (const a of NP_JOBS) for (const b of NP_JOBS) for (const fm of FORMS) for (const pp of PAYS) for (let k = 0; k < 3; k++) {
    const route = fm.map((f, i) => (pp[i] === 'same' ? (f === 'exact' ? 'both' : f) : f === 'exact' ? pp[i] : pp[i] === 'raise' ? 'none' : 'none'));
    const inp = npHousehold(R, { status: 'joint', home, jobs: [a, b], route, paychecks: [R.pick(['26', '24', '52', '12', '27']), R.pick(NP_PAYCHECKS.slice(0, 6))] });
    if (pp.some(x => x !== 'same')) [0, 1].forEach(i => {   // a changed pay with no forms: priorSalary differs from salary
      const ny = inp.spouses[i].nextYear, s = Number(inp.spouses[i].salary) || 0;
      if (pp[i] !== 'same' && npWorking(inp.spouses[i]) && ny.priorSalary === s) ny.priorSalary = pp[i] === 'raise' ? Math.max(0, s - 1000) : s + 1000;
    });
    out.push({ set: 'nyplan-joint', label: `${inp.year} joint ${home} ${a}/${b} forms ${fm.join('/')} pay ${pp.join('/')} #${k}`, input: inp });
  }
  return out;
}
// nyplan-blocked: one household per blocked-by code, status, home and repetition, built so the code fires on some tax.
const NP_CODES = ['NO_TABLES', 'PAYCHECKS_MISSING', 'PAYCHECKS_NOT_COVERED', 'FORMS_MISSING', 'FORM_ENTRY_INVALID',
  'OTHER_STATE_TAX_TAKEN_OUT', 'YONKERS_LOW_PAY', 'PAY_CHANGED', 'PRIOR_WITHHELD_BLANK'];
function npBlocked(R) {
  const out = [];
  for (const code of NP_CODES) for (const st of NP_STATUSES) for (const home of NP_HOMES) for (let k = 0; k < 30; k++) {
    const o = { status: st, home, route: ['both', R.pick(NP_ROUTES)], paychecks: ['26', R.pick(NP_PAYCHECKS)], steer: 0.3 };
    const jobs = [R.pick(['NY', 'NYY', 'NJ']), nxOne(st) ? 'none' : R.pick(NP_JOBS)];
    if (code === 'NO_TABLES') o.year = 2025;
    if (code === 'OTHER_STATE_TAX_TAKEN_OUT') jobs[0] = home === 'NJ' ? R.pick(['NY', 'NYY']) : 'NJ';
    if (code === 'YONKERS_LOW_PAY') { jobs[0] = 'NYY'; if (home === 'Yonkers') o.home = R.pick(['NJ', 'NY', 'NYC']); o.salaries = [R.chance(0.6) ? R.odd(2000, 31000) : R.int(30000, 90000), R.int(20000, 90000)]; }
    o.jobs = jobs;
    if (code === 'PAY_CHANGED') o.route = [R.pick(['raise', 'cut']), R.pick(NP_ROUTES)];
    const inp = npHousehold(R, o);
    const ny = inp.spouses[0].nextYear;
    if (code === 'PAYCHECKS_MISSING') delete ny.paychecks;
    if (code === 'PAYCHECKS_NOT_COVERED') ny.paychecks = R.pick([1, 10, 25, 28, 50, 104, 365]);
    if (code === 'FORMS_MISSING') { const f = R.pick(['w4', 'it2104', 'njw4', 'otherStateTax']); if (f === 'njw4' && ny.njw4) { delete ny.njw4.filingBox; delete ny.njw4.rate; } else if (ny[f] && typeof ny[f] === 'object') delete ny[f].status; else delete ny[f]; }
    if (code === 'FORM_ENTRY_INVALID') npBreak(R, ny, R.pick(['w4', 'it2104', 'njw4', 'other']));
    if (code === 'OTHER_STATE_TAX_TAKEN_OUT') ny.otherStateTax = 'yes';
    if (code === 'YONKERS_LOW_PAY' && ny.it2104 && R.chance(0.3)) ny.it2104.yonkersPercent = R.pick([1, 5, 10, 25]);
    if (code === 'PRIOR_WITHHELD_BLANK') { const pw = ny.priorWithheld; if (pw) { const j = R.pick(NP_TAXES); delete pw[j]; if (R.chance(0.3)) pw[R.pick(NP_TAXES)] = R.pick([null, '']); } }
    out.push({ set: 'nyplan-blocked', label: `${code} ${inp.year} ${st} ${inp.home} ${jobs.join('/')} #${k}`, input: inp });
  }
  return out;
}
// One invalid entry in a form (20.4.1 "Anything else: invalid").
const NP_BAD_MONEY = ['abc', '12', -5, -0.01, true, false, [], {}, ' '];
const NP_BAD_COUNT = [2.5, -1, '3', true, [], 'x', 1.0001];
const NP_BAD_PCT = [101, -1, '50', 100.001, true, [], 'all'];
function npBreak(R, ny, form) {
  if (form === 'other') { ny.otherStateTax = R.pick(['No', 'YES', 'maybe', true, 1, ' ', 'no ']); return 'otherStateTax'; }
  if (!ny[form] || typeof ny[form] !== 'object') ny[form] = {};
  const f = ny[form];
  const keys = form === 'w4' ? ['status', 'step2', 'step3', 'step4a', 'step4b', 'step4c'] : form === 'it2104'
    ? ['status', 'line1', 'line2', 'line3', 'line4', 'line5', 'nyPercent', 'yonkersPercent'] : ['filingBox', 'rate', 'line4', 'line5'];
  const k = R.pick(keys);
  if (k === 'status') f[k] = R.pick(form === 'w4' ? ['Single', 'married', 'MFJ', 1, true] : ['Single', 'joint', 'higher single', 2]);
  else if (k === 'step2') f[k] = R.pick(['yes', 1, 0, 'true', 'false']);
  else if (k === 'filingBox') f[k] = R.pick([0, 6, 2.5, '2', -1, true]);
  else if (k === 'rate') f[k] = R.pick(['a', 'F', 'AB', 1, true, ' ']);
  else if (/^line[12]$|^line4$/.test(k) && form !== 'njw4' && k !== 'line4') f[k] = R.pick(NP_BAD_COUNT);
  else if (k === 'line4' && form === 'njw4') f[k] = R.pick(NP_BAD_COUNT);
  else if (/Percent$/.test(k)) f[k] = R.pick(NP_BAD_PCT);
  else f[k] = R.pick(NP_BAD_MONEY);
  return `${form}.${k}`;
}
// nyplan-steer: every tax steered toward a balance of 0, just owing, just over (inside and past the tolerance) or under
// a dollar a paycheck, on the simple route (prior amounts) and the exact route (form lines); some with paychecks blank.
function npSteerSet(R, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const rk = R.pick(['simple', 'simple', 'both', 'exact']);
    const inp = npHousehold(R, { route: [rk, rk], paychecks: [R.chance(0.15) ? 'blank' : R.pick(NP_PAYCHECKS.slice(0, 6)), R.pick(NP_PAYCHECKS)], steer: 1 });
    out.push({ set: 'nyplan-steer', label: `${inp.year} ${inp.filingStatus} ${inp.home} ${rk} #${k}`, input: inp });
  }
  return out;
}
// nyplan-invalid: entries the cleaning rules of 20.4.1 reject or adjust (NW1 to NW5), groups that are not objects.
function npInvalid(R, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const inp = npHousehold(R, { route: [R.pick(NP_ROUTES), R.pick(NP_ROUTES)], steer: 0.3 });
    const ppl = npPeople(inp.filingStatus), what = [];
    for (let h = R.int(1, 3); h > 0; h--) {
      const i = R.pick(ppl), ny = inp.spouses[i].nextYear, kind = R.int(0, 9);
      if (!ny || typeof ny !== 'object' || Array.isArray(ny)) continue;
      if (kind <= 2) what.push(npBreak(R, ny, R.pick(['w4', 'it2104', 'njw4', 'other'])));
      else if (kind === 3) { ny.paychecks = R.pick([0, 367, 26.5, '26', -3, true, 1e9, [], ' ']); what.push(`paychecks ${JSON.stringify(ny.paychecks)}`); }
      else if (kind === 4) { ny.priorSalary = R.pick(['abc', -100, -0.01, true, '50000', [], ' ']); what.push(`priorSalary ${JSON.stringify(ny.priorSalary)}`); }
      else if (kind === 5) { if (!ny.priorWithheld || typeof ny.priorWithheld !== 'object') ny.priorWithheld = {}; const j = R.pick(NP_TAXES); ny.priorWithheld[j] = R.pick(['abc', -50, -0.01, true, '100', {}, ' ']); what.push(`priorWithheld.${j} ${JSON.stringify(ny.priorWithheld[j])}`); }
      else if (kind === 6) { const g = R.pick(['priorWithheld', 'w4', 'it2104', 'njw4']); ny[g] = R.pick(['x', 7, [], null, true]); what.push(`${g} ${JSON.stringify(ny[g])}`); }
      else if (kind === 7) { inp.withholdingPlan = { extraShareA: R.pick([-0.5, 1.5, 2, '0.5', true, 0.123456, 1.00001, -0.00001]) }; what.push(`extraShareA ${JSON.stringify(inp.withholdingPlan.extraShareA)}`); }
      else if (kind === 8) { const v = R.pick([null, 'x', [], 5, true]); inp.spouses[i].nextYear = v; what.push(`spouse ${i + 1} nextYear ${JSON.stringify(v)}`); }
      else { const f = R.pick(['w4', 'it2104', 'njw4']); if (ny[f] && typeof ny[f] === 'object') { ny[f].unknownKey = 1; what.push(`${f}.unknownKey`); } }
    }
    out.push({ set: 'nyplan-invalid', label: `${inp.year} ${inp.filingStatus} ${inp.home} ${what.join('; ') || 'unchanged'} #${k}`, input: inp });
  }
  return out;
}
// nyplan-fuzz: everything random, including salaries of 0 or with cents on working people, pre-tax amounts past the
// section 3 limits, workState "none" with a salary, plan year 2025 (no tables), no steering on some.
function npFuzz(R, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const year = R.chance(0.03) ? 2025 : R.chance(0.88) ? 2027 : 2026;
    const st = R.pick(NP_STATUSES);
    const inp = npHousehold(R, { year, status: st, steer: R.chance(0.6) ? 0.75 : 0, clean: R.chance(0.7) });
    if (R.chance(0.3)) {
      const sp = inp.spouses[R.pick(npPeople(st))];
      const kind = R.int(0, 4);
      if (kind === 0) sp.k401 = R.logu(10, 60000);
      else if (kind === 1) { inp.hsaCoverage = R.pick(['self', 'family']); sp.hsa = R.logu(10, 12000); sp.age55 = R.chance(0.3); }
      else if (kind === 2) sp.healthPremiums = R.logu(10, 80000);
      else if (kind === 3) inp.dcfsa = { amount: R.logu(10, 9000), spouse: R.int(0, 1) };
      else if (npWorking(sp)) sp.salary = R.pick([0, R.odd(0, 500), R.odd(1, 9e7)]);
      else sp.salary = R.odd(1, 90000);
    }
    out.push({ set: 'nyplan-fuzz', label: `${year} ${st} ${inp.home} fuzz #${k}`, input: inp });
  }
  return out;
}
// nyplan-none: inputs that do not request the plan (20.4): no nextYear anywhere, nextYear not an object, a nextYear only
// on Spouse 2 of a one-person status, the share without a plan. NY1: no nextYearPlan key.
function npNone(R, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const st = R.pick(NP_STATUSES);
    const inp = npHousehold(R, { status: st, steer: 0 });
    const kind = R.int(0, 3);
    if (kind === 0) inp.spouses.forEach(sp => { delete sp.nextYear; });
    else if (kind === 1) inp.spouses.forEach(sp => { sp.nextYear = R.pick([null, 'x', [], 5, true, undefined]); if (sp.nextYear === undefined) delete sp.nextYear; });
    else if (kind === 2 && nxOne(st)) { inp.spouses[1].nextYear = inp.spouses[0].nextYear; delete inp.spouses[0].nextYear; }
    else { inp.spouses.forEach(sp => { delete sp.nextYear; }); inp.withholdingPlan = { extraShareA: R.pick([0, 0.5, 1]) }; }
    out.push({ set: 'nyplan-none', label: `${inp.year} ${st} ${inp.home} no plan kind ${kind} #${k}`, input: inp });
  }
  return out;
}
// nyplan-cases: the worked cases of spec 20.11 (plan year 2027; tax values of 18.14).
function npCases() {
  const out = [];
  const H = (status, home, sps, o) => { const inp = base(2027, Object.assign({ spouses: sps }, o || {})); inp.filingStatus = status; inp.home = home; sps.forEach(sp => { delete sp.withheld; }); return inp; };
  const S = (ws, salary, extra) => spouse(ws, salary, extra), none = () => spouse('none', 0);
  const add = (label, inp) => out.push({ set: 'nyplan-cases', label: `spec 20.11 ${label}`, input: inp });
  const single = (ws, salary, ny, o) => { const x = H('single', 'NJ', [S(ws, salary), none()], o); x.spouses[0].nextYear = Object.assign({ priorSalary: salary }, ny); return x; };
  const c1 = (ny, salary) => single('NJ', salary || 78000, Object.assign({ priorWithheld: { fed: 6500, nj: 2080 }, paychecks: 26 }, ny));
  add('case 1', c1({}));
  add('case 2', single('NJ', 91000, { priorWithheld: { fed: 13000, nj: 4160 }, paychecks: 26 }));
  const c3 = ny => single('NY', 48000, Object.assign({ paychecks: 12, w4: { status: 'single' }, it2104: { status: 'single' }, otherStateTax: 'no', priorWithheld: { fed: 3600, ny: 1900, nj: 0 } }, ny), { interest: 4000 });
  add('case 3', c3({}));
  add('case 3b', c3({ otherStateTax: 'yes', priorWithheld: { fed: 3600, ny: 1900, nj: 60 } }));
  add('case 4', single('NJ', 91000, { paychecks: 26, w4: { status: 'single', step4c: 100 }, njw4: { filingBox: 1, line5: 30 } }));
  add('case 5 (paychecks blank)', c1({ priorSalary: 78000, paychecks: undefined }, 91000));
  add('case 5 (paychecks 26)', c1({ priorSalary: 78000 }, 91000));
  const c6 = ny => c1(Object.assign({ priorSalary: 78000, w4: { status: 'single' }, njw4: { filingBox: 1 } }, ny), 91000);
  add('case 6', c6({}));
  add('case 7', c1({ priorSalary: 78000, w4: { status: 'single', step4c: 50 }, njw4: { filingBox: 1, rate: 'B' } }, 68625));
  { const x = H('single', 'NYC', [S('NY', 120000), none()]); x.spouses[0].nextYear = { priorSalary: 120000, paychecks: 24, w4: { status: 'single' }, it2104: { status: 'single', line1: 1, line2: 1, line3: 20 } }; add('case 8', x); }
  const c9 = (a, b) => { const x = H('joint', 'NJ', [S('NY', 104000), S('NJ', 72000)], { dependents: [kid(9), kid(9)] });
    x.spouses[0].nextYear = Object.assign({ priorSalary: 104000, paychecks: 26, priorWithheld: { fed: 14000, ny: 5720, nj: 2160 } }, a);
    x.spouses[1].nextYear = Object.assign({ priorSalary: 72000, paychecks: 24 }, b); return x; };
  add('case 9', c9({}, {}));
  const s10 = { priorSalary: 100000, w4: { status: 'joint', step3: 4600 }, it2104: { status: 'married', line1: 2 }, otherStateTax: 'no' };
  add('case 10', c9(s10, {}));
  add('case 10b', c9(s10, { w4: { status: 'joint' }, njw4: { filingBox: 2, line4: 2 } }));
  { const x = H('separate', 'NY', [S('NY', 72000), S('NJ', 78000)]);
    x.spouses[0].nextYear = { priorSalary: 72000, paychecks: 12, priorWithheld: { fed: 6000, ny: 3600 } };
    x.spouses[1].nextYear = { priorSalary: 78000, paychecks: 52, w4: { status: 'single' }, njw4: { filingBox: 3 }, otherStateTax: 'no' }; add('case 11', x); }
  { const x = H('joint', 'NJ', [S('NY', 130000), none()]);
    x.spouses[0].nextYear = { priorSalary: 130000, paychecks: 26, w4: { status: 'joint' }, it2104: { status: 'higherSingle' }, otherStateTax: 'no' };
    x.spouses[1].nextYear = { priorSalary: 0 }; add('case 12', x); }
  add('case 13 (simple)', c1({ paychecks: 27 }));
  add('case 13 (exact)', c1({ paychecks: 27, w4: { status: 'single' }, njw4: { filingBox: 1 } }));
  add('case 14', c1({ paychecks: 10, w4: { status: 'single' } }));
  { const y = (ny, salary) => { const x = H('single', 'NJ', [S('NY', salary || 20000, { workInYonkers: true }), none()]); x.spouses[0].nextYear = Object.assign({ priorSalary: 20000, paychecks: 26, it2104: { status: 'single' }, priorWithheld: { yonkers: 40 } }, ny); return x; };
    add('case 15a (pay unchanged)', y({}));
    add('case 15a (pay changed)', y({}, 24000)); }
  add('case 15b', c6({ w4: { status: 'single', step4c: 'abc' } }));
  add('case 15c', c1({ priorWithheld: { fed: 6500 } }));
  add('case 15d', H('single', 'NJ', [S('NJ', 78000), none()]));
  out.forEach(s => s.input.spouses.forEach(sp => { if (sp.nextYear) Object.keys(sp.nextYear).forEach(k => { if (sp.nextYear[k] === undefined) delete sp.nextYear[k]; }); }));
  return out;
}
function nyPlanSets() {
  const R = rng(NP_SEED);
  return [].concat(npCases(), npGrid(R), npJoint(R), npBlocked(R), npSteerSet(R, 3200), npInvalid(R, 3000), npFuzz(R, 9000), npNone(R, 800));
}

// ---------------------------------------------------------------- new forms worked out by the page (docs/spec.md section 21)
// Sets nynew-*: each scenario is call 1 of invariant NY10 (21.10): X' as 20.3 builds it with every working person's forms
// set to the plain entries of 21.3 for the household's filing status (boxes the page hides left out). run.js builds call 2
// from call 1's writes (21.4 table). Pay, Question 2, the IT-2104.1 percentages, otherStateTax and extraShareA are
// generated as the nyplan-* sets do. Own seed, appended after every earlier set.
const NN_SEED = 20401215;
// 21.3 table, by the household's filing status. IT-2104 status for separate: not chosen (the person picks it).
const NN_W4_STATUS = { joint: 'joint', single: 'single', hoh: 'hoh', separate: 'single' };
const NN_IT_STATUS = { joint: 'married', single: 'single', hoh: 'single', separate: null };
const NN_NJ_BOX = { joint: 2, single: 1, hoh: 4, separate: 3 };
const NN_PCT = R => R.pick([100, 0, R.int(1, 99), R.odd(0.01, 99.99), 37.5, 12.345, 66.665]);
// Replaces every working person's forms with the plain entries. itSep: the IT-2104 status a separate filer picked
// (null = not chosen). other[i]: 'no' | 'yes' | 'blank' for a person who has the other-state question (S8).
function nnPlain(R, inp, itSep, other) {
  const st = inp.filingStatus, home = inp.home;
  npPeople(st).forEach(i => {
    const sp = inp.spouses[i], ny = sp.nextYear;
    if (!ny || typeof ny !== 'object') return;
    delete ny.w4; delete ny.it2104; delete ny.njw4; delete ny.otherStateTax;
    if (!npWorking(sp)) return;
    ny.w4 = { status: NN_W4_STATUS[st], step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 };
    if (sp.workState === 'NY') {
      const t = {}, s = st === 'separate' ? itSep : NN_IT_STATUS[st];
      if (s) t.status = s;
      t.line1 = 0;
      if (home === 'NYC') t.line2 = 0;
      t.line3 = 0;
      if (home === 'NYC') t.line4 = 0;
      if (home === 'Yonkers') t.line5 = 0;
      // IT-2104.1 Part 1 (New Jersey home) and Part 3 (Yonkers job, not a Yonkers home): left blank here; the button fills an empty box with 100, which the plan reads the same as blank (spec 21.3)
      if (home === 'NJ' && R.chance(0.5)) t.nyPercent = NN_PCT(R);
      if (sp.workInYonkers === true && home !== 'Yonkers' && R.chance(0.6)) t.yonkersPercent = NN_PCT(R);
      ny.it2104 = t;
    }
    if (sp.workState === 'NJ') ny.njw4 = { filingBox: NN_NJ_BOX[st], line4: 0, line5: 0 };
    if (npHasOptional(home, sp)) { const a = other ? other[i] : R.pick(['no', 'no', 'yes', 'blank']); if (a !== 'blank') ny.otherStateTax = a; }
  });
  return inp;
}
// ---- Form W-4 Step 3 of the plain form (21.3.1, New forms 16), the harness's own reading of the spec text.
// nnPlain writes Step 3 = 0, which makes the household call 0 of 21.10 (any form entries: by NY2 call 0's fed_agi is
// the I_r of every next-year call). nnStep3 works out each person's Step 3 from that input, one build's
// G = PARAMS[year].paycheck.fed.w4Step3 (undefined: no paycheck tables for the year, Step 3 is 0, step 7) and that
// build's call 0 result. run.js does the same for each build; gen.js fills the scenario with the engine's.
const nnW4People = inp => npPeople(inp.filingStatus).filter(i => npWorking(inp.spouses[i]));
const nnCents = v => Math.round(Number(v) * 100);
// Section 2 default claimant (separate, claimedBy not 0 or 1): the higher preliminary AGI, equal: Spouse 1. Preliminary
// AGI = round(box 1 wages after the section 3 clamps + allocated investment income); the harness works it out only where
// it is the salary itself (no pre-tax amount, no investment income), and throws otherwise rather than guess.
const NN_PRETAX = ['k401', 'healthPremiums', 'healthFsa', 'hsa'];
const NN_INVEST = ['interest', 'ordDividends', 'qualDividends', 'stGains', 'ltGains'];
function nnDefaultClaimant(inp) {
  const plain = inp.spouses.every(sp => NN_PRETAX.every(k => !sp[k])) && NN_INVEST.every(k => !inp[k]) && !(inp.dcfsa && inp.dcfsa.amount);
  if (!plain) throw new Error('nnStep3: a dependent without claimedBy on a separate return with pre-tax amounts or investment income (default claimant not worked out by the harness)');
  const agi = inp.spouses.map(sp => Math.round(Math.max(0, Number(sp.salary) || 0)));
  return agi[1] > agi[0] ? 1 : 0;
}
// Step 1: the dependents on return r (joint, single, hoh: every one; separate: claimedBy, else the default claimant).
function nnDependentsOn(inp, r) {
  const deps = Array.isArray(inp.dependents) ? inp.dependents : [];
  if (inp.filingStatus !== 'separate') return deps;
  let dflt = null;
  return deps.filter(d => {
    const c = d.claimedBy === 0 || d.claimedBy === 1 ? d.claimedBy : (dflt === null ? (dflt = nnDefaultClaimant(inp)) : dflt);
    return c === r;
  });
}
// Step 6: which person carries return r's amount (null: nobody in w4People).
function nnCarrier(inp, r) {
  const st = inp.filingStatus, ppl = nnW4People(inp);
  if (st === 'separate') return ppl.includes(r) ? r : null;
  if (st !== 'joint') return ppl.includes(0) ? 0 : null;
  if (ppl.length === 2) return nnCents(inp.spouses[1].salary) > nnCents(inp.spouses[0].salary) ? 1 : 0;
  return ppl.length ? ppl[0] : null;
}
const nnReturns = inp => (inp.filingStatus === 'separate' ? [0, 1] : [0]);
// True when some carried return has a dependent, so Step 3 can be above 0 and the rule needs call 0's fed_agi.
const nnStep3NeedsCall0 = inp => nnReturns(inp).some(r => nnCarrier(inp, r) !== null && nnDependentsOn(inp, r).length > 0);
// Step 3: I_r from the call 0 result, whole dollars (separate: the return whose spouse is r).
function nnIncome(inp, call0, r) {
  if (inp.filingStatus !== 'separate') return call0.values.fed_agi;
  const rt = (call0.returns || []).find(q => q.spouse === r);
  return rt ? rt.values.fed_agi : undefined;
}
// Values of return r in a result (separate: the return whose spouse is r).
function nnValuesOf(inp, res, r) {
  if (inp.filingStatus !== 'separate') return res.values;
  const rt = (res.returns || []).find(q => q.spouse === r);
  return rt ? rt.values : undefined;
}
// Steps 1 to 9. Returns { step3: [A_r in dollars per spouse index, or undefined for a person without a Form W-4], info:
// per return { r, carrier, nc, no, I, L, A (cents), K (cents), M (dollars), U (dollars) } }.
// call0 may be null when nnStep3NeedsCall0 is false (every amount is then 0 whatever I_r is, and no credit is expected).
function nnStep3(inp, G, call0) {
  const ppl = nnW4People(inp), step3 = [undefined, undefined], info = [];
  ppl.forEach(i => { step3[i] = 0; });
  nnReturns(inp).forEach(r => {
    const who = nnCarrier(inp, r), deps = nnDependentsOn(inp, r);
    const nc = G ? deps.filter(d => Number(d.age) < G.childAgeLimit).length : 0, no = deps.length - nc;
    const o = { r, carrier: who, nc, no, I: null, L: G ? G.incomeLimit[inp.filingStatus] : null, A: 0, K: 0, M: 0, U: 0 };
    info.push(o);
    if (who === null || !G || !deps.length) return;
    o.I = nnIncome(inp, call0, r);
    if (typeof o.I !== 'number') throw new Error(`nnStep3: no fed_agi for return ${r} in call 0`);
    o.A = nnCents(o.I) <= o.L ? nc * G.perChild + no * G.perOtherDependent : 0;
    step3[who] = o.A / 100;
    // Step 8: K_r = 100 x (fed_ctc_nonrefundable + fed_actc); step 9: M_r = max(0, withheld - owed Additional Medicare)
    const v = nnValuesOf(inp, call0, r);
    const num = k => (v && typeof v[k] === 'number' ? v[k] : NaN);
    o.K = 100 * (num('fed_ctc_nonrefundable') + num('fed_actc') + (v && v.fed_scholarship_credit || 0));   // 24.6
    o.M = Math.max(0, num('fed_addl_medicare_withheld') - num('fed_addl_medicare'));
    if (!Number.isInteger(o.K) || !Number.isInteger(o.M)) throw new Error(`nnStep3: credit or Additional Medicare values missing for return ${r} in call 0`);
    o.U = Math.max(o.A, o.K) / 100;
  });
  return { step3, info };
}
// Steps 10 and 11 (Near zero 1): X'_0 is the scenario with every Step 3 at A_r on its carrier (0 on the others); b_r(v)
// is nextYearPlan.returns[r].fed.balance of the call on X'_0 with the carrier's Step 3 at v. S_r = A_r / 100 unless the
// carrier's federal tax is on route EXACT at v = A_r / 100 with b_r <= -M_r; then the largest v in [A_r / 100, U_r] with
// b_r(v) <= -M_r, by halving the interval (b_r is nondecreasing, 21.3.1 step 10). The search is a state machine so
// run.js can batch the reference's probe calls of many households into one run per round.
// nnSearchInit(inp, G, call0): inp = the scenario (any Step 3). Returns { x0, step3 (S_r per person once done), info,
// jobs, error }. Every probe result is kept in job.probes[v] = { balance, route, status, reason } or { error }.
function nnSearchInit(inp, G, call0) {
  const base = nnStep3(inp, G, call0);
  const x0 = nnFillStep3(nnCall0(inp), base.step3);
  const jobs = base.info.filter(o => o.carrier !== null && G && o.U > o.A / 100)
    .map(o => ({ o, lo: o.A / 100, hi: o.U, phase: 'first', done: false, probes: {} }));
  base.info.forEach(o => { o.S = o.carrier === null ? null : o.A / 100; o.how = o.carrier === null ? null : 'printed (U = A)'; });
  return { x0, step3: base.step3, info: base.info, jobs, error: null, calls: 0 };
}
function nnSearchAsk(st) {
  if (st.error) return [];
  return st.jobs.filter(j => !j.done).map(j => ({ job: j, v: j.phase === 'first' ? j.lo : j.lo + Math.ceil((j.hi - j.lo) / 2) }));
}
function nnProbeInput(st, job, v) {
  const x = clone(st.x0);
  x.spouses[job.o.carrier].nextYear.w4.step3 = v;
  return x;
}
function nnProbeRead(res, r) {
  if (!res || res.error) return { error: res && res.error ? String(res.error).split('\n')[0] : 'no result' };
  const t = res.nextYearPlan && Array.isArray(res.nextYearPlan.returns) && res.nextYearPlan.returns[r] && res.nextYearPlan.returns[r].fed;
  if (!t) return { error: 'no nextYearPlan federal tax' };
  return { balance: t.balance, route: t.route, status: t.status, reason: t.reason };
}
function nnSearchTell(st, job, v, res) {
  const o = job.o, b = job.probes[v] = nnProbeRead(res, o.r);
  st.calls++;
  const finish = (S, how) => { job.done = true; o.S = S; o.how = how; st.step3[o.carrier] = S; };
  if (b.error) { job.done = true; st.error = `probe at ${v} for return ${o.r}: ${b.error}`; return; }
  if (job.phase === 'first') {
    if (b.route !== 'EXACT') return finish(o.A / 100, 'printed (route not EXACT)');
    if (typeof b.balance !== 'number') { job.done = true; st.error = `probe at ${v}: balance ${b.balance}`; return; }
    if (b.balance > -o.M) return finish(o.A / 100, 'printed (balance above -M)');
    job.phase = 'search';
  } else if (typeof b.balance === 'number' && b.balance <= -o.M) job.lo = v;
  else job.hi = v - 1;
  if (job.lo === job.hi) finish(job.lo, job.lo === o.U ? 'raised to U' : 'raised below U');
}
// Runs every state's search to the end; runBatch(inputs) -> results in the same order (one call per round).
function nnSearchRun(states, runBatch) {
  for (;;) {
    const asks = [];
    states.forEach(st => nnSearchAsk(st).forEach(a => asks.push([st, a])));
    if (!asks.length) return;
    const res = runBatch(asks.map(([st, a]) => nnProbeInput(st, a.job, a.v)));
    asks.forEach(([st, a], k) => nnSearchTell(st, a.job, a.v, res[k]));
  }
}
// Writes the amounts into each person's Form W-4 Step 3 (a copy of the input is not made here).
function nnFillStep3(inp, step3) {
  step3.forEach((v, i) => { const ny = inp.spouses[i] && inp.spouses[i].nextYear; if (v !== undefined && ny && ny.w4) ny.w4.step3 = v; });
  return inp;
}
// Call 0 of a scenario: its input with every Step 3 back at the plain 0.
function nnCall0(inp) {
  const x = clone(inp);
  nnW4People(x).forEach(i => { const ny = x.spouses[i].nextYear; if (ny && ny.w4) ny.w4.step3 = 0; });
  return x;
}
const nnG = (P, year) => (P && P[year] && P[year].paycheck && P[year].paycheck.fed ? P[year].paycheck.fed.w4Step3 : undefined);
// The engine's call 1 input of a scenario built by nnPlain (Step 3 at 0): Step 3 by 21.3.1 steps 1 to 11 from the
// engine's PARAMS, its call 0 and its probe calls.
const nnEngineRun = xs => xs.map(x => { try { return E.computeTaxes(x); } catch (e) { return { error: String(e.message || e) }; } });
function nnEngineStep3(inp) {
  let c0 = null;
  if (nnStep3NeedsCall0(inp)) { try { c0 = E.computeTaxes(clone(inp)); } catch (e) { return inp; } }    // run.js reports a call 0 that threw
  const st = nnSearchInit(inp, nnG(E.PARAMS, inp.year), c0);
  nnSearchRun([st], nnEngineRun);
  return st.error ? inp : nnFillStep3(inp, st.step3);
}
const NN_PAY = { same: 'both', raise: 'raise', cut: 'cut' };
// One household per IT-2104 choice of a separate filer with a New York job (blank, "single", "married"); one otherwise.
// tweak(inp), when given, changes the drawn household (dependents, pay) before the plain entries are written.
function nnPush(out, R, set, label, o, other, tweak) {
  const inp = npHousehold(R, Object.assign({ steer: 0 }, o));
  if (tweak) tweak(inp);
  const sepNy = inp.filingStatus === 'separate' && [0, 1].some(i => inp.spouses[i].workState === 'NY');
  (sepNy ? [null, 'single', 'married'] : [null]).forEach(v => {
    const x = nnPlain(R, clone(inp), v, other);
    out.push({ set, label: `${label}${sepNy ? ` IT-2104 ${v || 'not chosen'}` : ''}`, input: x });
  });
}
// nynew-grid: every status x home x job pair x paychecks (the six covered counts, another count, blank) x pay (same,
// raise, cut); the other-state answer no, yes or blank in turn.
function nnGrid(R) {
  const out = [], OTHER = ['no', 'yes', 'blank'];
  let k = 0;
  for (const st of NP_STATUSES) for (const home of NP_HOMES) {
    const pairs = nxOne(st) ? NP_JOBS.map(j => [j, 'none']) : NP_JOBS.flatMap(a => NP_JOBS.map(b => [a, b]));
    for (const jobs of pairs) for (const pk of NP_PAYCHECKS) for (const pay of ['same', 'raise', 'cut']) {
      const oa = OTHER[k % 3], ob = OTHER[(k + 1) % 3]; k++;
      nnPush(out, R, 'nynew-grid', `${st} ${home} ${jobs.join('/')} paychecks ${pk} pay ${pay} other ${oa}/${ob}`,
        { status: st, home, jobs, route: [NN_PAY[pay], NN_PAY[R.pick(['same', 'raise', 'cut'])]], paychecks: [pk, R.pick(NP_PAYCHECKS)] }, [oa, ob]);
    }
  }
  return out;
}
// nynew-pair: joint couples who both get a write for the same tax (same kind of job), on unequal paycheck counts such as
// 52 and 12 (21.10 step 3: two people can give DECREASE in call 2), every home, share blank or set.
const NN_PAIRS = [[52, 12], [12, 52], [52, 24], [24, 52], [52, 26], [26, 12], [53, 12], [27, 24], [12, 12], [52, 52], [26, 26], [24, 12]];
function nnPair(R, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const P = NN_PAIRS[k % NN_PAIRS.length], home = R.pick(NP_HOMES);
    const jobs = R.pick([['NY', 'NY'], ['NJ', 'NJ'], ['NYY', 'NY'], ['NY', 'NJ'], ['NJ', 'NY'], ['NYY', 'NYY']]);
    const share = R.chance(0.5) ? undefined : R.chance(0.3) ? R.int(0, 10000) / 10000 : R.pick(NP_SHARES);
    nnPush(out, R, 'nynew-pair', `joint ${home} ${jobs.join('/')} paychecks ${P.join('/')} share ${share === undefined ? 'blank' : share} #${k}`,
      { status: 'joint', home, jobs, route: [NN_PAY[R.pick(['same', 'same', 'raise', 'cut'])], NN_PAY[R.pick(['same', 'same', 'raise', 'cut'])]], paychecks: P.map(String), share: share === undefined ? null : share });
  }
  return out;
}
// nynew-edge: pay near zero and very high pay, a Yonkers job at low pay, paychecks not covered (1 to 366), plan year 2026 and 2025
// (no section 19 tables), Question 2 blank for everyone; separate filers with a New York job in all three IT-2104 choices.
function nnEdge(R, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const kind = k % 6, st = R.pick(NP_STATUSES), o = { status: st, route: [NN_PAY[R.pick(['same', 'raise', 'cut'])], NN_PAY[R.pick(['same', 'raise', 'cut'])]] };
    let what;
    if (kind === 0) { o.salaries = [R.chance(0.5) ? R.odd(1, 3000) : R.int(3000, 20000), R.odd(1, 20000)]; what = 'low pay'; }
    else if (kind === 1) { o.salaries = [R.logu(400000, 40000000), R.logu(200000, 5000000)]; what = 'high pay'; }
    else if (kind === 2) { o.jobs = ['NYY', nxOne(st) ? 'none' : R.pick(NP_JOBS)]; o.home = R.pick(['NJ', 'NY', 'NYC']); o.salaries = [R.chance(0.6) ? R.odd(2000, 31000) : R.int(30000, 90000), R.int(20000, 90000)]; what = 'Yonkers job'; }
    else if (kind === 3) { o.paychecks = ['other', R.pick(NP_PAYCHECKS)]; what = 'paychecks not covered'; }
    else if (kind === 4) { o.year = R.chance(0.7) ? 2026 : 2025; what = `plan year ${o.year}`; }
    else { o.paychecks = ['blank', 'blank']; what = 'Question 2 blank'; }
    nnPush(out, R, 'nynew-edge', `${st} ${what} #${k}`, o);
  }
  return out;
}
// nynew-fuzz: everything random as nyplan-fuzz draws it (pre-tax amounts past the section 3 limits on some), plain entries.
function nnFuzz(R, n) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const year = R.chance(0.9) ? 2027 : 2026, st = R.pick(NP_STATUSES);
    nnPush(out, R, 'nynew-fuzz', `${year} ${st} fuzz #${k}`, { year, status: st, route: [R.pick(NP_ROUTES), R.pick(NP_ROUTES)], clean: R.chance(0.8) });
  }
  return out;
}
// nynew-cases: the worked cases N1 to N11 of 21.11 (N1 to N3: 20.11 cases 3, 6 and 10b with the plain entries).
function nnCases() {
  const out = [];
  const H = (status, home, sps, o) => { const inp = base(2027, Object.assign({ spouses: sps }, o || {})); inp.filingStatus = status; inp.home = home; sps.forEach(sp => { delete sp.withheld; }); return inp; };
  const W4 = st => ({ status: st, step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 });
  { const x = H('single', 'NJ', [spouse('NY', 48000), spouse('none', 0)], { interest: 4000 });
    x.spouses[0].nextYear = { priorSalary: 48000, priorWithheld: { fed: 3600, ny: 1900, nj: 0 }, paychecks: 12, w4: W4('single'), it2104: { status: 'single', line1: 0, line3: 0 }, otherStateTax: 'no' };
    out.push({ set: 'nynew-cases', label: 'spec 21.11 case N1', input: x }); }
  { const x = H('single', 'NJ', [spouse('NJ', 91000), spouse('none', 0)]);
    x.spouses[0].nextYear = { priorSalary: 78000, priorWithheld: { fed: 6500, nj: 2080 }, paychecks: 26, w4: W4('single'), njw4: { filingBox: 1, line4: 0, line5: 0 } };
    out.push({ set: 'nynew-cases', label: 'spec 21.11 case N2', input: x }); }
  { const x = H('joint', 'NJ', [spouse('NY', 104000), spouse('NJ', 72000)], { dependents: [kid(9), kid(9)] });
    x.spouses[0].nextYear = { priorSalary: 100000, paychecks: 26, priorWithheld: { fed: 14000, ny: 5720, nj: 2160 }, w4: W4('joint'), it2104: { status: 'married', line1: 0, line3: 0 }, otherStateTax: 'no' };
    x.spouses[1].nextYear = { priorSalary: 72000, paychecks: 24, w4: W4('joint'), njw4: { filingBox: 2, line4: 0, line5: 0 } };
    out.push({ set: 'nynew-cases', label: 'spec 21.11 case N3', input: x }); }
  // N4: 18.14 case R6 with one dependent age 9 (Step 3 entry only; paychecks are the harness's choice)
  { const x = H('joint', 'NJ', [spouse('NJ', 330000), spouse('NJ', 270000)], { mortgageInterest: 30000, dependents: [kid(9)] });
    x.spouses[0].nextYear = { priorSalary: 330000, paychecks: 26, w4: W4('joint'), njw4: { filingBox: 2, line4: 0, line5: 0 } };
    x.spouses[1].nextYear = { priorSalary: 270000, paychecks: 26, w4: W4('joint'), njw4: { filingBox: 2, line4: 0, line5: 0 } };
    out.push({ set: 'nynew-cases', label: 'spec 21.11 case N4', input: x }); }
  // N5 to N11 (Near zero 1): New Jersey home, New Jersey jobs, plain entries, 2027, pay unchanged
  const NJ = (st, pay, P, box) => ({ priorSalary: pay, paychecks: P, w4: W4(st), njw4: { filingBox: box, line4: 0, line5: 0 } });
  const kids = (...ages) => ages.map(a => kid(a));
  const one = (label, status, pays, deps, P, w4st, box) => {
    const x = H(status, 'NJ', pays.map(p => (p ? spouse('NJ', p) : spouse('none', 0))), { dependents: deps });
    pays.forEach((p, i) => { if (p) x.spouses[i].nextYear = NJ(w4st, p, P, box); });
    out.push({ set: 'nynew-cases', label, input: x });
  };
  one('spec 21.11 case N5', 'joint', [424000, 0], kids(9, 9, 9, 9, 9, 9, 9), 26, 'joint', 2);
  one('spec 21.11 case N6', 'joint', [399000, 0], kids(9, 9, 9, 9, 9, 9, 9), 26, 'joint', 2);
  one('spec 21.11 case N7', 'joint', [401000, 0], kids(9, 9, 9, 9, 9, 9, 9), 26, 'joint', 2);
  one('spec 21.11 case N8', 'joint', [401000, 0], kids(9, 9), 26, 'joint', 2);
  one('spec 21.11 case N9', 'joint', [380000, 30000], kids(9, 9, 9), 26, 'joint', 2);
  { const d = kids(9, 5, 12); d[0].claimedBy = 0; d[1].claimedBy = 0; d[2].claimedBy = 1;
    one('spec 21.11 case N10', 'separate', [230000, 60000], d, 26, 'single', 3); }
  one('spec 21.11 case N11', 'hoh', [40000, 0], kids(9, 9, 9, 9), 26, 'hoh', 4);
  return out;
}
// nynew-dep: dependents for Form W-4 Step 3 (21.3.1, 21.10 "Generated households include dependents"). Ages around the
// age limit 17 (students too), counts 0 to 8; incomes at the income limit of every status -1 / at / +1 dollar (and a few
// dollars and far off); joint couples with equal pay and either one paid more; separate with claimedBy on each spouse and
// missing (default claimant); head of household; Step 3 so large that the federal amount before Step 4(c) is 0.
const NN_DEP_AGES = [[0, false], [5, false], [15, false], [16, false], [17, false], [17, true], [18, true], [19, false], [23, true], [24, false], [45, false]];
const nnDeps = (R, n) => Array.from({ length: n }, () => { const [a, s] = R.pick(NN_DEP_AGES); return kid(a, s); });
const NN_LIMIT = { joint: 400000, single: 200000, hoh: 200000, separate: 200000 };
const NN_WORK = ['NY', 'NYY', 'NJ'];
function nnDep(R) {
  const out = [];
  const claim = (deps, how) => deps.forEach((d, k) => { if (how === 'missing') delete d.claimedBy; else d.claimedBy = how === 'mixed' ? k % 2 : how; });
  const plain = o => Object.assign({ clean: false, route: ['both', 'both'] }, o);   // salary only: fed_agi = the pay
  // 1. counts 0 to 8, mixed ages, every status and home
  for (const st of NP_STATUSES) for (let n = st === 'hoh' ? 1 : 0; n <= 8; n++) for (let k = 0; k < 6; k++) {     // hoh needs a dependent
    const home = R.pick(NP_HOMES), jobs = [R.pick(NN_WORK), nxOne(st) ? 'none' : R.pick(NP_JOBS)];
    const deps = nnDeps(R, n), how = st === 'separate' ? R.pick([0, 1, 'mixed']) : null;
    nnPush(out, R, 'nynew-dep', `count ${st} ${home} ${jobs.join('/')} ${n} dependents ages ${deps.map(d => d.age).join(',')}${how === null ? '' : ` claimedBy ${how}`} #${k}`,
      { status: st, home, jobs, clean: R.chance(0.5) }, null, inp => { inp.dependents = clone(deps); if (how !== null) claim(inp.dependents, how); });
  }
  // 2. income at each limit: -1 / at / +1 dollar, and -1000 / +1000, a few households each; joint pay split both ways
  for (const st of NP_STATUSES) for (const d of [-1000, -1, 0, 1, 1000]) for (let k = 0; k < 6; k++) {
    const T = NN_LIMIT[st] + d, home = R.pick(NP_HOMES), deps = nnDeps(R, R.int(1, 4));
    let jobs, sal, how = null;
    if (st === 'joint') {
      const one = k === 5;     // one W-4 in the household
      const a = one ? T : Math.round(T * R.pick([0.5, 0.3, 0.7, 0.45, 0.62]));
      jobs = [R.pick(NN_WORK), one ? 'none' : R.pick(NN_WORK)]; sal = [a, T - a];
    } else if (st === 'separate') {
      const r = k % 2; how = R.pick([0, 1, 'mixed', 'missing']);
      jobs = [R.pick(NN_WORK), R.pick(NN_WORK)]; sal = r === 0 ? [T, R.int(20000, 400000)] : [R.int(20000, 400000), T];
    } else { jobs = [R.pick(NN_WORK), 'none']; sal = [T, 0]; }
    nnPush(out, R, 'nynew-dep', `limit ${st} ${home} ${jobs.join('/')} pay ${sal.join('/')} (limit ${d >= 0 ? '+' : ''}${d}) ${deps.length} dependents${how === null ? '' : ` claimedBy ${how}`} #${k}`,
      plain({ status: st, home, jobs, salaries: sal }), null, inp => { inp.dependents = clone(deps); if (how !== null) claim(inp.dependents, how); });
  }
  // 3. joint pay order: equal pay (tie: Spouse 1), Spouse 1 higher, Spouse 2 higher, by a dollar or a cent and by far
  for (const ord of ['tie', 'first', 'second']) for (let k = 0; k < 24; k++) {
    const s = R.int(30000, 180000), gap = R.pick([0.01, 1, R.int(2, 40000)]);
    const sal = ord === 'tie' ? [s, s] : ord === 'first' ? [s + gap, s] : [s, s + gap];
    const jobs = [R.pick(NN_WORK), R.pick(NN_WORK)], deps = nnDeps(R, R.int(1, 5)), home = R.pick(NP_HOMES);
    nnPush(out, R, 'nynew-dep', `order joint ${home} ${jobs.join('/')} pay ${sal.join('/')} ${ord} #${k}`,
      plain({ status: 'joint', home, jobs, salaries: sal, paychecks: [R.pick(['12', '24', '26', '52']), R.pick(['12', '24', '26', '52'])] }), null, inp => { inp.dependents = clone(deps); });
  }
  // 4. separate: claimedBy on Spouse 1, on Spouse 2, split, missing (default claimant by the higher pay; equal: Spouse 1),
  // one spouse not working
  for (const how of [0, 1, 'mixed', 'missing']) for (let k = 0; k < 24; k++) {
    const s = R.int(25000, 250000), sal = k % 3 === 0 ? [s, s] : k % 3 === 1 ? [s + R.int(1, 50000), s] : [s, s + R.int(1, 50000)];
    const jobs = [R.pick(NN_WORK), k % 8 === 7 ? 'none' : R.pick(NN_WORK)], deps = nnDeps(R, R.int(1, 5)), home = R.pick(NP_HOMES);
    if (jobs[1] === 'none') sal[1] = 0;
    nnPush(out, R, 'nynew-dep', `separate ${home} ${jobs.join('/')} pay ${sal.join('/')} claimedBy ${how} #${k}`,
      plain({ status: 'separate', home, jobs, salaries: sal }), null, inp => { inp.dependents = clone(deps); claim(inp.dependents, how); });
  }
  // 5. head of household (always a dependent), children only, others only, both
  for (const mix of ['children', 'others', 'both']) for (let k = 0; k < 16; k++) {
    const kids = mix === 'others' ? [] : Array.from({ length: R.int(1, 3) }, () => kid(R.int(0, 16)));
    const oth = mix === 'children' ? [] : Array.from({ length: R.int(1, 3) }, () => kid(R.int(17, 30), R.chance(0.5)));
    const home = R.pick(NP_HOMES), jobs = [R.pick(NN_WORK), 'none'];
    nnPush(out, R, 'nynew-dep', `hoh ${home} ${jobs[0]} ${mix} #${k}`, { status: 'hoh', home, jobs, clean: R.chance(0.5) }, null,
      inp => { inp.dependents = kids.concat(oth); });
  }
  // 6. Step 3 above the federal amount for the year: low pay, 6 to 8 children under 17 (single, hoh, separate, joint)
  for (const st of NP_STATUSES) for (let k = 0; k < 12; k++) {
    const n = R.int(6, 8), deps = Array.from({ length: n }, () => kid(R.int(0, 16))), home = R.pick(NP_HOMES);
    const jobs = [R.pick(NN_WORK), nxOne(st) ? 'none' : R.pick(NN_WORK)];
    const sal = [R.int(20000, 70000), nxOne(st) ? 0 : R.int(10000, 40000)];
    nnPush(out, R, 'nynew-dep', `zero before 4(c) ${st} ${home} ${jobs.join('/')} pay ${sal.join('/')} ${n} children #${k}`,
      plain({ status: st, home, jobs, salaries: sal, paychecks: [R.pick(['12', '24', '26', '52']), R.pick(['12', '24', '26', '52'])] }), null,
      inp => { inp.dependents = deps.map(d => Object.assign({}, d)); if (st === 'separate') claim(inp.dependents, 0); });
  }
  return out;
}
// nynew-credit: Form W-4 Step 3 above the printed amount (21.3.1 steps 8 to 11, Near zero 1; 21.10 items 6 to 9).
// Income at each status's limit -$1,000, -$1, at, +$1, +$1,000, +$24,000 and far enough above that the credit is gone,
// one and two earners; joint couples with Additional Medicare taken out above what is owed (one earner above $200,000
// with household pay below and above $250,000); credits partly refundable at low pay; income above the limit from
// investments with low pay (an extra is needed); 0 to 8 dependents of both kinds, New York and New Jersey jobs, every home.
const NN_CREDIT_PK = ['12', '24', '26', '26', '52', '27', '53'];
const NN_CREDIT_HOMES = ['NJ', 'NY', 'NJ', 'NY', 'NYC', 'Yonkers'];
function nnCreditDeps(R, n, mix) {
  return Array.from({ length: n }, (x, k) => {
    const child = mix === 'children' ? true : mix === 'others' ? false : k % 2 === 0 || R.chance(0.4);
    return child ? kid(R.int(0, 16)) : R.chance(0.5) ? kid(R.int(17, 23), true) : kid(R.pick([17, 18, 19, 25, 40, 70]));
  });
}
const nnCreditOf = (deps, per) => deps.reduce((a, d) => a + (d.age < 17 ? per : 500), 0);
function nnCredit(R) {
  const out = [];
  const claim = (deps, how) => deps.forEach((d, k) => { d.claimedBy = how === 'mixed' ? k % 2 : how; });
  const mixOf = () => R.pick(['children', 'children', 'others', 'both']);
  const push = (label, o, deps, how, extra) => nnPush(out, R, 'nynew-credit', `${label}${how === null ? '' : ` claimedBy ${how}`}`,
    Object.assign({ clean: false, route: ['both', 'both'], paychecks: [R.pick(NN_CREDIT_PK), R.pick(NN_CREDIT_PK)] }, o), null,
    inp => { inp.dependents = clone(deps); if (how !== null) claim(inp.dependents, how); if (extra) extra(inp); });
  // 1. income at each limit and above it, every status, one and two earners
  for (const st of NP_STATUSES) for (const d of [-1000, -1, 0, 1, 1000, 24000, 'gone']) for (let k = 0; k < 10; k++) {
    const year = k === 9 ? 2026 : 2027, per = year === 2026 ? 2200 : 2300;
    const deps = nnCreditDeps(R, R.int(st === 'hoh' ? 1 : d === 'gone' ? 1 : 0, 8), mixOf());
    const gone = Math.ceil(nnCreditOf(deps, per) / 50) * 1000 + R.pick([0, 1000]);
    const T = NN_LIMIT[st] + (d === 'gone' ? gone : d), home = R.pick(NN_CREDIT_HOMES), two = k % 2 === 1;
    let jobs, sal, how = null;
    if (st === 'joint') {
      const a = two ? Math.round(T * R.pick([0.5, 0.3, 0.7, 0.85, 0.95])) : T;
      jobs = [R.pick(NN_WORK), two ? R.pick(NN_WORK) : 'none']; sal = [a, T - a];
    } else if (st === 'separate') {
      const r = k % 4 < 2 ? 0 : 1, other = two ? R.int(20000, 300000) : 0;
      how = R.pick([0, 1, 'mixed']);
      jobs = [R.pick(NN_WORK), R.pick(NN_WORK)]; sal = r === 0 ? [T, other] : [other, T];
      if (!two) jobs[1 - r] = 'none';
    } else { jobs = [R.pick(NN_WORK), 'none']; sal = [T, 0]; }
    push(`limit ${year} ${st} ${home} ${jobs.join('/')} pay ${sal.join('/')} (limit + ${d}) ${deps.length} dependents ages ${deps.map(x => x.age).join(',')} #${k}`,
      { year, status: st, home, jobs, salaries: sal }, deps, how);
  }
  // 2. Additional Medicare taken out above what is owed: joint, Spouse 1 above $200,000, Spouse 2 none, low or high pay;
  // other statuses above $200,000 for contrast
  for (let k = 0; k < 60; k++) {
    const a = R.chance(0.5) ? R.int(200001, 249999) : R.int(250000, 600000), kind = k % 3;
    const b = kind === 0 ? 0 : kind === 1 ? R.int(1, Math.max(2, 249999 - a)) : R.int(50000, 300000);
    const deps = nnCreditDeps(R, R.int(1, 8), mixOf()), home = R.pick(NN_CREDIT_HOMES);
    const jobs = [R.pick(NN_WORK), kind === 0 ? 'none' : R.pick(NN_WORK)];
    push(`medicare joint ${home} ${jobs.join('/')} pay ${a}/${b} ${deps.length} dependents #${k}`, { year: 2027, status: 'joint', home, jobs, salaries: [a, b] }, deps, null);
  }
  for (const st of ['single', 'hoh', 'separate']) for (let k = 0; k < 8; k++) {
    const a = R.int(200001, 450000), deps = nnCreditDeps(R, R.int(1, 8), mixOf()), home = R.pick(NN_CREDIT_HOMES);
    const jobs = [R.pick(NN_WORK), st === 'separate' && k % 2 ? R.pick(NN_WORK) : 'none'];
    const sal = [a, jobs[1] === 'none' ? 0 : R.int(20000, 300000)];
    push(`medicare ${st} ${home} ${jobs.join('/')} pay ${sal.join('/')} ${deps.length} dependents #${k}`, { year: 2027, status: st, home, jobs, salaries: sal }, deps, st === 'separate' ? 0 : null);
  }
  // 3. credits partly refundable: low pay, 3 to 8 dependents (the printed amount kept above K)
  for (const st of NP_STATUSES) for (let k = 0; k < 12; k++) {
    const deps = nnCreditDeps(R, R.int(3, 8), R.pick(['children', 'both'])), home = R.pick(NN_CREDIT_HOMES);
    const jobs = [R.pick(NN_WORK), nxOne(st) || k % 3 === 0 ? 'none' : R.pick(NN_WORK)];
    const sal = [R.int(8000, 70000), jobs[1] === 'none' ? 0 : R.int(5000, 40000)];
    push(`refundable ${st} ${home} ${jobs.join('/')} pay ${sal.join('/')} ${deps.length} dependents #${k}`, { year: 2027, status: st, home, jobs, salaries: sal }, deps, st === 'separate' ? R.pick([0, 1, 'mixed']) : null);
  }
  // 4. income above the limit from investments with low pay (A = 0 and K > 0, the forms need an extra)
  for (const st of NP_STATUSES) for (let k = 0; k < 4; k++) {
    const deps = nnCreditDeps(R, R.int(1, 8), mixOf()), home = R.pick(NN_CREDIT_HOMES);
    const jobs = [R.pick(NN_WORK), nxOne(st) ? 'none' : R.pick(NN_WORK)];
    const sal = [R.int(20000, 80000), nxOne(st) ? 0 : R.int(10000, 60000)], inv = NN_LIMIT[st] + R.int(1000, 60000);
    push(`investments ${st} ${home} ${jobs.join('/')} pay ${sal.join('/')} interest ${inv} ${deps.length} dependents #${k}`,
      { year: 2027, status: st, home, jobs, salaries: sal }, deps, st === 'separate' ? 0 : null, inp => { inp.interest = inv; });
  }
  return out;
}
// ---- Form IT-2104 lines 1 and 2 (21.3.3) and the Form NJ-W4 line 3 letter (21.3.4), State allowances 1 to 6, the
// harness's own reading of the spec text. X'_0 is the scenario with every IT-2104 allowance at 0 and no NJ-W4 letter
// (Step 3 as the scenario holds it: no state balance reads it, 21.3.3 "Order"). One build's data SP (its own
// PARAMS[year].paycheck.ny.it2104Worksheet, .nj.wageChart, .nys.tableC, .nyc.tableC) and that build's own calls give
// the worksheet count W from the values V of the call on X'_0, the carrier, Z, the written allowances (the down scan of
// step 17: min(W, Z), then one less, to the first count that leaves no tax to pay) and the letters (steps 19 to 23).
// A state machine, as the Step 3 search, so run.js can batch the reference's calls of many households into one run per
// round: round 1 is the call on X'_0; every later round has one call per household for the line 1 and line 2 scans of
// every return together (each balance reads only its own line, 20.5.1), plus the letter candidates and, with checks on,
// the probes at Z + 1 that 21.10 item 13 reads.
const NN_TABLE_N = { 12: 12, 24: 24, 26: 26, 27: 26, 52: 52, 53: 52 };     // 20.2.2 paychecks P -> table count N
const nnSP = (P, year) => {
  const pc = P && P[year] && P[year].paycheck;
  if (!pc || !pc.ny || !pc.nj || !pc.nys || !pc.nyc) return undefined;
  return { W: pc.ny.it2104Worksheet, H: pc.nj.wageChart, C1: pc.nys.tableC, C2: pc.nyc.tableC };
};
// X'_0: every shown IT-2104 allowance line at 0, no NJ-W4 letter (21.3.1 step 10 since State allowances 1).
function nnStateReset(inp) {
  const x = clone(inp);
  nnW4People(x).forEach(i => {
    const ny = x.spouses[i].nextYear;
    if (!ny) return;
    if (ny.it2104 && typeof ny.it2104 === 'object') { ny.it2104.line1 = 0; if (x.home === 'NYC') ny.it2104.line2 = 0; }
    if (ny.njw4 && typeof ny.njw4 === 'object') delete ny.njw4.rate;
  });
  return x;
}
// The people on return r (joint, single, hoh: the household's; separate: Spouse r).
const nnPeopleOn = (inp, r) => (inp.filingStatus === 'separate' ? [r] : npPeople(inp.filingStatus));
// Step 13: q_r in cents. interest + ordDividends + stGains + ltGains after the checks (negative to 0, check 1); separate:
// each amount x investmentShareA (missing or not a number 0.5, clamped to 0..1, check 13) half up on its own.
const NN_NONWAGE = ['interest', 'ordDividends', 'stGains', 'ltGains'];
function nnNonwage(inp, r) {
  const amts = NN_NONWAGE.map(k => {
    const v = inp[k];
    if (v === undefined || v === null) return 0;
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`nnNonwage: ${k} is not a number (not worked out by the harness)`);
    return Math.max(0, nnCents(v));
  });
  if (inp.filingStatus !== 'separate') return amts.reduce((a, c) => a + c, 0);
  const a = inp.allocation && inp.allocation.investmentShareA;
  const s = typeof a === 'number' && Number.isFinite(a) ? Math.min(1, Math.max(0, a)) : 0.5;
  return amts.reduce((t, c) => t + Math.round(c * (r === 0 ? s : 1 - s)), 0);
}
// Step 12: worksheet lines 6 to 18, 19 and 31 from the values V of return r.
function nnStateLines(V, nDeps, s, home, W) {
  const num = k => { if (typeof V[k] !== 'number') throw new Error(`nnStateLines: ${k} missing in the values`); return V[k]; };
  const L = { 6: nDeps, 7: 0, 8: num('ny_household_credit') > 0 ? W.perSmallCredit : 0, 9: 0,
    10: num('ny_care_credit') > 0 ? W.perLargeCredit : 0, 11: num('ny_eitc') > 0 ? W.perLargeCredit : 0,
    12: num('ny_escc') > 0 ? W.perLargeCredit : 0, 13: home === 'NYC' ? W.nycSchool : 0, 14: 0,
    15: s === 'hoh' ? W.hohOneJob : 0, 16: 0, 17: 0, 18: 0 };
  if (typeof V.ny_itemizes !== 'boolean') throw new Error('nnStateLines: ny_itemizes missing in the values');
  if (V.ny_itemizes) L[18] = Math.floor(Math.max(0, Math.round(num('ny_deduction') * 100) - W.stdDeductionTable[s]) / W.unit);
  let sum = 0;
  for (let k = 6; k <= 18; k++) sum += L[k];
  L[19] = sum;
  L[31] = L[6] + L[15] + L[16] + L[17] + L[18];
  return L;
}
// Step 15: the person on r with workState NY who carries the count (joint: higher next-year pay, equal: Spouse 1).
function nnStateCarrier(inp, r) {
  const ny = nnW4People(inp).filter(i => nnPeopleOn(inp, r).includes(i) && inp.spouses[i].workState === 'NY');
  if (!ny.length) return null;
  if (inp.filingStatus === 'joint' && ny.length === 2) return nnCents(inp.spouses[1].salary) > nnCents(inp.spouses[0].salary) ? 1 : 0;
  return ny[0];
}
// Step 16: g, Z1, Z2 of the carrier (null when Question 2 gives no table count).
function nnStateZ(inp, who, SP) {
  const P = inp.spouses[who].nextYear.paychecks, N = NN_TABLE_N[P];
  if (typeof P !== 'number' || N === undefined) return null;
  const sc = Math.max(0, nnCents(inp.spouses[who].salary)), g = Math.floor((2 * sc + P) / (2 * P));
  const C1 = SP.C1[N], C2 = SP.C2[N];
  if (!(C1 > 0) || !(C2 > 0)) throw new Error(`nnStateZ: no table C value for N ${N}`);
  return { N, g, Z1: Math.ceil(g / C1), Z2: Math.ceil(g / C2) };
}
// Step 20: the chart letter both readings give for person p on return r, or null ("B" is no letter).
function nnStateCell(inp, p, r, H) {
  const band = c => { const k = H.bands.findIndex(([lo, hi]) => c >= lo && (hi === null || c <= hi)); return k < 0 ? null : k; };
  const amt = (i, net) => { const sp = inp.spouses[i], c = nnCents(Number(sp.salary) || 0); return net ? Math.max(0, c - nnCents(Number(sp.k401) || 0)) : c; };
  const reading = net => {
    const a = band(amt(p, net)), b = band(nnPeopleOn(inp, r).filter(i => i !== p).reduce((t, i) => t + amt(i, net), 0));
    return a === null || b === null ? null : H.cells[a][b];
  };
  const l1 = reading(false), l2 = reading(true);
  return l1 !== null && l1 === l2 && l1 !== 'B' ? l1 : null;
}
const nnTax = (res, r, j) => (res && res.nextYearPlan && Array.isArray(res.nextYearPlan.returns) && res.nextYearPlan.returns[r] ? res.nextYearPlan.returns[r][j] : undefined);
const nnBrief = t => (t ? { balance: t.balance, route: t.route, status: t.status, reason: t.reason } : null);
// nnStateInit(x0, SP, checks): x0 = X'_0 (nnStateReset). Returns the machine; st.boxes[i] = { line1, line2, rate } per
// person with that form once st.done; st.info[r] holds the worksheet, count, carrier, Z, scans and letter candidates.
function nnStateInit(x0, SP, checks) {
  return { x0, SP, checks: !!checks, phase: 'base', base: null, info: [], scans: [], combos: [], zp: [], boxes: [undefined, undefined], calls: 0, error: null, done: false };
}
function nnStatePlan(st) {
  const x0 = st.x0, s = x0.filingStatus, home = x0.home, SP = st.SP, base = st.base;
  nnReturns(x0).forEach(r => {
    const o = { r, L: null, q: 0, R: 0, W1: 0, W2: null, carrier: nnStateCarrier(x0, r), Z: null, n1: 0, n2: home === 'NYC' ? 0 : null,
      routes: {}, nj: null, cells: {}, letters: {} };
    st.info.push(o);
    NP_TAXES.forEach(j => { const t = nnTax(base, r, j); o.routes[j] = t ? t.route : null; });
    if (SP) {
      const V = nnValuesOf(x0, base, r);
      if (!V) throw new Error(`nnState: no values for return ${r}`);
      o.L = nnStateLines(V, nnDependentsOn(x0, r).length, s, home, SP.W);
      o.q = nnNonwage(x0, r);
      o.R = o.q > SP.W.nonwageThreshold ? Math.floor(o.q / SP.W.nonwageUnit) : 0;
      o.W1 = Math.max(0, o.L[19] - o.R);
      if (home === 'NYC') o.W2 = Math.max(0, o.L[31] - o.R);
      if (o.carrier !== null) o.Z = nnStateZ(x0, o.carrier, SP);
    }
    const who = o.carrier;
    if (who !== null && o.Z) {
      const ex1 = o.routes.ny === 'EXACT' && (home !== 'Yonkers' || o.routes.yonkers === 'EXACT');
      if (ex1 && o.W1 > 0) st.scans.push({ r, who, line: 'line1', top: Math.min(o.W1, o.Z.Z1), a: Math.min(o.W1, o.Z.Z1), done: false, probes: {} });
      if (home === 'NYC' && o.routes.nyc === 'EXACT' && o.W2 > 0) st.scans.push({ r, who, line: 'line2', top: Math.min(o.W2, o.Z.Z2), a: Math.min(o.W2, o.Z.Z2), done: false, probes: {} });
      if (st.checks && ex1 && o.Z.Z1 < o.W1) st.zp.push({ r, who, line: 'line1', v: o.Z.Z1 + 1, res: null });
      if (st.checks && home === 'NYC' && o.routes.nyc === 'EXACT' && o.Z.Z2 < o.W2) st.zp.push({ r, who, line: 'line2', v: o.Z.Z2 + 1, res: null });
    }
    // 21.3.4: NJ-W4 people on r; a letter only at a New Jersey home, box 2 or 4, New Jersey tax EXACT and below 0 blank
    const njp = nnW4People(x0).filter(i => nnPeopleOn(x0, r).includes(i) && x0.spouses[i].workState === 'NJ');
    if (!njp.length) return;
    const t = nnTax(base, r, 'nj');
    o.nj = { people: njp, blank: nnBrief(t), combos: [] };
    if (!SP || home !== 'NJ' || ![2, 4].includes(NN_NJ_BOX[s]) || !t || t.route !== 'EXACT') return;
    njp.forEach(i => { o.cells[i] = nnStateCell(x0, i, r, SP.H); });
    if (!(typeof t.balance === 'number' && t.balance < 0)) return;
    let combos = [{}];
    njp.forEach(i => { if (o.cells[i]) combos = combos.map(c => Object.assign({}, c, { [i]: null })).concat(combos.map(c => Object.assign({}, c, { [i]: o.cells[i] }))); });
    combos.forEach(c => {
      const any = Object.values(c).some(v => v);
      const cb = { r, letters: c, res: any ? null : nnBrief(t) };
      o.nj.combos.push(cb);
      if (any) st.combos.push(cb);
    });
  });
}
function nnStateAsk(st) {
  if (st.error || st.done) return [];
  if (st.phase === 'base') return [{ kind: 'base', x: st.x0 }];
  const asks = [];
  const open = st.scans.filter(sc => !sc.done);
  if (open.length) {
    const x = clone(st.x0);
    open.forEach(sc => { x.spouses[sc.who].nextYear.it2104[sc.line] = sc.a; });
    asks.push({ kind: 'scan', x, scans: open.map(sc => [sc, sc.a]) });
  }
  st.combos.filter(cb => cb.res === null && !cb.asked).forEach(cb => {
    cb.asked = true;
    const x = clone(st.x0);
    Object.entries(cb.letters).forEach(([i, v]) => { if (v) x.spouses[i].nextYear.njw4.rate = v; });
    asks.push({ kind: 'combo', x, cb });
  });
  st.zp.filter(z => z.res === null && !z.asked).forEach(z => {
    z.asked = true;
    const x = clone(st.x0);
    x.spouses[z.who].nextYear.it2104[z.line] = z.v;
    asks.push({ kind: 'z', x, z });
  });
  return asks;
}
function nnStateTell(st, ask, res) {
  st.calls++;
  if (!res || res.error) { st.error = `state ${ask.kind} call: ${res && res.error ? String(res.error).split('\n')[0] : 'no result'}`; return; }
  if (ask.kind === 'base') {
    st.base = res;
    try { nnStatePlan(st); } catch (e) { st.error = String(e.message || e); return; }
    st.phase = 'run';
  } else if (ask.kind === 'scan') {
    const home = st.x0.home;
    ask.scans.forEach(([sc, a]) => {
      const rd = j => nnBrief(nnTax(res, sc.r, j));
      const p = sc.probes[a] = sc.line === 'line1' ? { ny: rd('ny'), yonkers: home === 'Yonkers' ? rd('yonkers') : null } : { nyc: rd('nyc') };
      const bals = Object.values(p).filter(Boolean).map(t => t.balance);
      if (!Object.values(p).filter(Boolean).length || bals.some(b => typeof b !== 'number')) { st.error = `state scan ${sc.line} at ${a}: no balance`; return; }
      if (bals.every(b => b <= 0)) { sc.done = true; sc.n = a; }
      else if (a === 0) { sc.done = true; sc.n = 0; sc.none = true; }
      else sc.a = a - 1;
    });
  } else if (ask.kind === 'combo') {
    ask.cb.res = nnBrief(nnTax(res, ask.cb.r, 'nj'));
    if (!ask.cb.res || typeof ask.cb.res.balance !== 'number') st.error = 'state letter call: no New Jersey balance';
  } else if (ask.kind === 'z') {
    const z = ask.z, home = st.x0.home;
    z.res = z.line === 'line1' ? { ny: nnBrief(nnTax(res, z.r, 'ny')), yonkers: home === 'Yonkers' ? nnBrief(nnTax(res, z.r, 'yonkers')) : null } : { nyc: nnBrief(nnTax(res, z.r, 'nyc')) };
  }
  if (!st.error && st.phase === 'run' && st.scans.every(sc => sc.done) && st.combos.every(cb => cb.res !== null) && st.zp.every(z => z.res !== null)) nnStateFinish(st);
}
// Steps 17, 18 and 22: the written boxes.
function nnStateFinish(st) {
  const x0 = st.x0, home = x0.home;
  nnW4People(x0).forEach(i => {
    const ny = x0.spouses[i].nextYear, b = {};
    if (ny && ny.it2104 && typeof ny.it2104 === 'object') { b.line1 = 0; if (home === 'NYC') b.line2 = 0; }
    if (ny && ny.njw4 && typeof ny.njw4 === 'object') b.rate = null;
    st.boxes[i] = b;
  });
  st.scans.forEach(sc => {
    const o = st.info[sc.r];
    if (sc.line === 'line1') o.n1 = sc.n; else o.n2 = sc.n;
    st.boxes[sc.who][sc.line] = sc.n;
  });
  st.info.forEach(o => {
    if (!o.nj || !o.nj.combos.length) return;
    const ok = o.nj.combos.filter(cb => cb.res.balance <= 0);
    const nLetters = cb => Object.values(cb.letters).filter(v => v).length;
    ok.sort((a, b) => (b.res.balance - a.res.balance) || (nLetters(a) - nLetters(b)) || ((a.letters[1] ? 1 : 0) - (b.letters[1] ? 1 : 0)));
    o.nj.written = ok[0];
    Object.entries(ok[0].letters).forEach(([i, v]) => { o.letters[i] = v; st.boxes[i].rate = v; });
  });
  st.done = true;
}
function nnStateRun(states, runBatch) {
  for (;;) {
    const asks = [];
    states.forEach(st => nnStateAsk(st).forEach(a => asks.push([st, a])));
    if (!asks.length) return;
    const res = runBatch(asks.map(([, a]) => a.x));
    asks.forEach(([st, a], k) => { if (!st.error) nnStateTell(st, a, res[k]); });
  }
}
// Writes the boxes into each person's forms (allowances as whole numbers, a letter or no letter).
function nnFillState(inp, boxes) {
  boxes.forEach((b, i) => {
    const ny = b && inp.spouses[i] && inp.spouses[i].nextYear;
    if (!ny) return;
    if (b.line1 !== undefined && ny.it2104) ny.it2104.line1 = b.line1;
    if (b.line2 !== undefined && ny.it2104) ny.it2104.line2 = b.line2;
    if (b.rate !== undefined && ny.njw4) { if (b.rate) ny.njw4.rate = b.rate; else delete ny.njw4.rate; }
  });
  return inp;
}
// The engine's call 1 input of a scenario whose Step 3 is filled: lines 1, 2 and the letters by 21.3.3 and 21.3.4.
function nnEngineState(inp) {
  const st = nnStateInit(nnStateReset(inp), nnSP(E.PARAMS, inp.year), false);
  nnStateRun([st], nnEngineRun);
  return st.error || !st.done ? inp : nnFillState(inp, st.boxes);
}
// nynew-state: the state boxes (21.10 "Harness set nynew-state"). New York jobs at every home and status (separate with
// IT-2104 status not chosen, "single" and "married", nnPush); dependents 0 to 8 with ages on both sides of 13 and 17;
// child care and pay that give and do not give each New York credit; itemizing households steered to ny_deduction at the
// worksheet table amount and $1, $999, $1,000, $1,001 above it; investment income at the reduction edges and enough to
// make W negative; counts above 14; low pay (Z below W) and Method 3 pay; paychecks 12, 24, 26, 27, 52, 53 and an
// uncovered count; New Jersey jobs at a New Jersey home with own and other wages at each chart edge, with and without
// 401(k), own wages above $232,500, $260,000 and $454,000; joint couples with two NJ-W4s. Own seed NN_SEED + 2.
const NN_STATE_AGES = [0, 3, 8, 12, 13, 14, 16, 17, 18, 22];
const NN_STATE_PK = ['12', '24', '26', '26', '27', '52', '53', 'other'];
const NN_STATE_STD = { joint: 16050, single: 8000, hoh: 11200, separate: 8000 };
const NN_STATE_EDGES = [10000, 10000.01, 10000.99, 10001, 90000, 90000.01];
// Steers mortgageInterest so the engine's ny_deduction (return 0) lands on the target while it itemizes; false when it
// does not land (the household is kept as drawn, its label says the target).
function nnSteerDeduction(inp, target) {
  const sh = inp.allocation && inp.allocation.mortgageShareA;
  const f = inp.filingStatus === 'separate' ? (typeof sh === 'number' ? sh : 0.5) : 1;
  if (!(f > 0)) return false;
  inp.mortgageInterest = target / f;
  for (let k = 0; k < 4; k++) {
    let r;
    try { r = E.computeTaxes(clone(inp)); } catch (e) { return false; }
    const v = nnValuesOf(inp, r, 0);
    if (!v || !v.ny_itemizes) return false;
    const d = Math.round(target * 100) - Math.round(v.ny_deduction * 100);
    if (d === 0) return true;
    const m = Math.round(Number(inp.mortgageInterest) * 100 + d / f) / 100;
    if (m < 0) return false;
    inp.mortgageInterest = m;
  }
  return false;
}
function nnState(R) {
  const out = [];
  const deps = n => Array.from({ length: n }, () => kid(R.pick(NN_STATE_AGES), R.chance(0.15)));
  const claim = (inp, how) => (inp.dependents || []).forEach((d, k) => { d.claimedBy = how === 'mixed' ? k % 2 : how; });
  const push = (label, o, tweak) => nnPush(out, R, 'nynew-state', label,
    Object.assign({ clean: false, route: ['both', 'both'], paychecks: [R.pick(NN_STATE_PK), R.pick(NN_STATE_PK)] }, o), null, tweak);
  // 1. New York jobs at every home and status: dependents, child care and pay that give or do not give each credit
  for (const st of NP_STATUSES) for (const home of NP_HOMES) for (let k = 0; k < 14; k++) {
    const n = R.int(st === 'hoh' ? 1 : 0, 8), dl = deps(n), care = R.pick([0, 0, 1500, 6000, 12000]);
    const low = k % 3 === 0, jobs = [R.pick(['NY', 'NY', 'NYY']), nxOne(st) ? 'none' : R.pick(['NY', 'NYY', 'NJ', 'none'])];
    const sal = [low ? R.int(8000, 45000) : R.int(45000, 260000), jobs[1] === 'none' ? 0 : low ? R.int(5000, 40000) : R.int(20000, 200000)];
    push(`credits ${st} ${home} ${jobs.join('/')} pay ${sal.join('/')} ${n} dependents ages ${dl.map(d => d.age).join(',')} care ${care} #${k}`,
      { status: st, home, jobs, salaries: sal }, inp => { inp.dependents = clone(dl); inp.childcare = care; if (st === 'separate') claim(inp, R.pick([0, 1, 'mixed'])); });
  }
  // 2. itemizing: ny_deduction at the worksheet table amount + 0, $1, $999, $1,000, $1,001 (steered by mortgage interest)
  for (const st of NP_STATUSES) for (const d of [0, 1, 999, 1000, 1001, 7000]) for (let k = 0; k < 4; k++) {
    const home = R.pick(NP_HOMES), jobs = [R.pick(['NY', 'NYY']), nxOne(st) ? 'none' : R.pick(['NY', 'NJ', 'none'])];
    const sal = [R.int(60000, 220000), jobs[1] === 'none' ? 0 : R.int(20000, 150000)], dl = deps(R.int(st === 'hoh' ? 1 : 0, 3));
    push(`itemizing ${st} ${home} ${jobs.join('/')} pay ${sal.join('/')} ny_deduction table + ${d} #${k}`, { status: st, home, jobs, salaries: sal }, inp => {
      inp.dependents = clone(dl);
      if (st === 'separate') { claim(inp, 0); inp.allocation = { investmentShareA: 0.5, propertyTaxShareA: 1, mortgageShareA: 1, donationShareA: 1 }; }
      inp.propertyTax = R.int(2000, 9000); inp.donations = R.int(0, 3000); inp.mortgageInterest = R.int(5000, 20000);
      nnSteerDeduction(inp, NN_STATE_STD[st] + d);
    });
  }
  // 3. investment income at the reduction edges ($0, $1,000, $1,000.01, $1,999.99, $2,000) and enough to make W negative
  for (const st of NP_STATUSES) for (const q of [0, 1000, 1000.01, 1999.99, 2000, 25000]) for (let k = 0; k < 3; k++) {
    const home = R.pick(NP_HOMES), jobs = [R.pick(['NY', 'NYY']), nxOne(st) ? 'none' : R.pick(['NY', 'NJ', 'none'])];
    const sal = [R.int(30000, 180000), jobs[1] === 'none' ? 0 : R.int(20000, 120000)], dl = deps(R.int(st === 'hoh' ? 1 : 0, 4));
    const kind = R.pick(['interest', 'ordDividends', 'stGains', 'ltGains', 'split']);
    push(`nonwage ${st} ${home} ${jobs.join('/')} ${kind} ${q} #${k}`, { status: st, home, jobs, salaries: sal }, inp => {
      inp.dependents = clone(dl); inp.interest = 0;
      if (kind === 'split') { inp.interest = Math.round(q * 40) / 100; inp.ordDividends = Math.round((q - inp.interest) * 100) / 100; inp.qualDividends = inp.ordDividends; }
      else inp[kind] = q;
      if (st === 'separate') { claim(inp, 'mixed'); inp.allocation = { investmentShareA: k === 0 ? 1 : k === 1 ? 0 : 0.5 }; }
    });
  }
  // 4. counts above 14 and Z below W: many dependents, large itemized deductions, low and high pay
  for (const st of NP_STATUSES) for (let k = 0; k < 12; k++) {
    const home = R.pick(NP_HOMES), jobs = [R.pick(['NY', 'NYY']), nxOne(st) ? 'none' : R.pick(['NY', 'NJ', 'none'])];
    const low = k % 2 === 0, sal = [low ? R.int(6000, 25000) : R.int(120000, 400000), jobs[1] === 'none' ? 0 : R.int(5000, 60000)];
    const dl = deps(R.int(4, 8));
    push(`many ${st} ${home} ${jobs.join('/')} pay ${sal.join('/')} ${dl.length} dependents #${k}`, { status: st, home, jobs, salaries: sal }, inp => {
      inp.dependents = clone(dl); inp.childcare = R.pick([0, 6000, 12000]);
      inp.propertyTax = R.int(8000, 30000); inp.mortgageInterest = R.int(10000, 60000); inp.donations = R.int(0, 10000);
      if (st === 'separate') { claim(inp, 0); inp.allocation = { propertyTaxShareA: 1, mortgageShareA: 1, donationShareA: 1 }; }
    });
  }
  // 5. Method 3 pay (above the New York State Method 3 threshold) and every paycheck count with an uncovered one
  for (const st of NP_STATUSES) for (const pk of ['12', '24', '26', '27', '52', '53', 'other', 'blank']) for (let k = 0; k < 2; k++) {
    const home = R.pick(NP_HOMES), jobs = [R.pick(['NY', 'NYY']), nxOne(st) ? 'none' : R.pick(['NY', 'NJ'])];
    const sal = [k === 0 ? R.int(1100000, 6000000) : R.int(40000, 150000), jobs[1] === 'none' ? 0 : R.int(30000, 200000)], dl = deps(R.int(st === 'hoh' ? 1 : 0, 6));
    push(`paychecks ${pk} ${st} ${home} ${jobs.join('/')} pay ${sal.join('/')} #${k}`, { status: st, home, jobs, salaries: sal, paychecks: [pk, R.pick(NN_STATE_PK)] }, inp => {
      inp.dependents = clone(dl); if (st === 'separate') claim(inp, R.pick([0, 1]));
    });
  }
  // 6. New Jersey jobs at a New Jersey home (box 2 joint, box 4 head of household): chart edges, 401(k), high own wages
  const njPair = (label, st, sal, k401, two) => push(`letter ${label} ${st} pay ${sal.join('/')}${k401.some(v => v) ? ` 401(k) ${k401.join('/')}` : ''}`,
    { status: st, home: 'NJ', jobs: ['NJ', st === 'hoh' ? 'none' : two ? 'NJ' : R.pick(['NY', 'NYY', 'none'])], salaries: sal, paychecks: [R.pick(NN_STATE_PK.slice(0, 6)), R.pick(NN_STATE_PK.slice(0, 6))] },
    inp => { inp.dependents = clone(deps(R.int(st === 'hoh' ? 1 : 0, 3))); k401.forEach((v, i) => { if (v) inp.spouses[i].k401 = v; }); });
  for (const own of NN_STATE_EDGES) for (const oth of NN_STATE_EDGES) njPair('edges', 'joint', [own, oth], [0, 0], true);
  for (const e of NN_STATE_EDGES) { njPair('edge own', 'joint', [e, R.int(20000, 300000)], [0, 0], R.chance(0.5)); njPair('edge other', 'joint', [R.int(20000, 300000), e], [0, 0], true); }
  for (let k = 0; k < 40; k++) {
    const own = R.pick([232500, 232501, 260000, 260001, 454000, 454001, R.int(232500, 700000)]), oth = R.pick([R.int(10001, 20000), R.int(20001, 30000), R.int(30001, 90000), R.int(90001, 300000), R.int(1, 10000)]);
    njPair('high own', 'joint', k % 2 ? [own, oth] : [oth, own], [0, 0], k % 4 !== 3);
  }
  for (let k = 0; k < 40; k++) {
    const a = R.int(15000, 120000), b = R.int(15000, 120000);
    njPair('401(k) readings', 'joint', [a, b], [R.pick([0, 1000, 5000, 10000, R.odd(1, 20000)]), R.pick([0, 2000, R.odd(1, 15000)])], true);
  }
  for (let k = 0; k < 24; k++) njPair('two NJ-W4s', 'joint', [R.int(10001, 500000), R.int(10001, 500000)], [0, 0], true);
  for (let k = 0; k < 12; k++) njPair('head of household', 'hoh', [R.pick([R.int(10001, 600000), 300000, 15000]), 0], [0, 0], false);
  return out;
}
// nynew-state-cases: the worked cases N12 to N19 of 21.11 (2027, 26 paychecks, plain entries, otherStateTax "no").
function nnStateCases() {
  const out = [];
  const W4 = st => ({ status: st, step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 });
  const one = (label, status, home, people, dl, extra, itSep) => {
    const x = base(2027, Object.assign({ spouses: people.map(([ws, s]) => spouse(ws, s)), dependents: dl }, extra || {}));
    x.filingStatus = status; x.home = home;
    x.options.ny2026CharityUsesFederalFloor = false;     // what the page sends (section 2 Options); the cases use it
    x.spouses.forEach(sp => { delete sp.withheld; });
    npPeople(status).forEach(i => {
      const sp = x.spouses[i];
      if (!npWorking(sp)) return;
      const ny = sp.nextYear = { priorSalary: sp.salary, paychecks: 26, w4: W4(NN_W4_STATUS[status]) };
      if (sp.workState === 'NY') {
        const t = {}, s = status === 'separate' ? itSep : NN_IT_STATUS[status];
        if (s) t.status = s;
        t.line1 = 0; if (home === 'NYC') t.line2 = 0; t.line3 = 0; if (home === 'NYC') t.line4 = 0; if (home === 'Yonkers') t.line5 = 0;
        ny.it2104 = t;
      } else ny.njw4 = { filingBox: NN_NJ_BOX[status], line4: 0, line5: 0 };
      if (npHasOptional(home, sp)) ny.otherStateTax = 'no';
    });
    out.push({ set: 'nynew-state-cases', label, input: x });
  };
  const kids = (...ages) => ages.map(a => kid(a));
  one('spec 21.11 case N12', 'single', 'NJ', [['NY', 120000], ['none', 0]], []);
  one('spec 21.11 case N13', 'joint', 'NJ', [['NY', 150000], ['NJ', 60000]], kids(5, 10), { propertyTax: 14000, mortgageInterest: 22000, donations: 3000, childcare: 6000 });
  one('spec 21.11 case N14', 'joint', 'NJ', [['NJ', 300000], ['NJ', 15000]], kids(8));
  one('spec 21.11 case N15', 'joint', 'NYC', [['NY', 95000], ['none', 0]], kids(2, 8), { childcare: 10000 });
  one('spec 21.11 case N16', 'hoh', 'Yonkers', [['NY', 60000], ['none', 0]], kids(6), { childcare: 5000 });
  { const d = kids(7); d[0].claimedBy = 0; one('spec 21.11 case N17', 'separate', 'NY', [['NY', 100000], ['NY', 50000]], d, null, 'married'); }
  one('spec 21.11 case N18', 'joint', 'NY', [['NY', 130000], ['NJ', 50000]], [], { interest: 3500 });
  one('spec 21.11 case N19', 'joint', 'NJ', [['NY', 180000], ['NY', 90000]], kids(3, 9, 12), { childcare: 12000, propertyTax: 16000, mortgageInterest: 30000 });
  return out;
}
function nyNewSets() {
  const R = rng(NN_SEED);
  const all = [].concat(nnCases(), nnGrid(R), nnPair(R, 2400), nnEdge(R, 1200), nnFuzz(R, 3000), nnDep(R), nnCredit(rng(NN_SEED + 1)),
    nnStateCases(), nnState(rng(NN_SEED + 2)));
  // Form W-4 Step 3 of the plain form from the engine's call 0 (21.3.1, 21.10), then IT-2104 lines 1 and 2 and the NJ-W4
  // letter (21.3.3, 21.3.4, State allowances 1 to 6) from the engine's calls; run.js rebuilds both for each build
  all.forEach(s => { s.input = nnEngineState(nnEngineStep3(s.input)); });
  return all;
}

// ---------------------------------------------------------------- New York State tax as a fixed percent of pay (docs/spec.md section 22)
// Set plan-nyflat: next-year inputs X' as the nyplan-* sets build them (20.3), with spouses[i].nextYear.nyFlat on some
// New York workers (22.2). Own seed, appended after every earlier set. Fixed cases: the worked cases of 22.11.
const FP_SEED = 20421217;
const FP_SET = 'plan-nyflat';
const fpNyWorker = sp => sp.workState === 'NY';
// percent kinds (22.7 harness set): blank, 0, whole, 1 to 4 decimals, 100, invalid
const FP_PCT_KINDS = ['blank', 'zero', 'whole', 'd1', 'd2', 'd3', 'd4', 'hundred', 'invalid'];
function fpPercent(R, kind) {
  if (kind === 'blank') return R.pick([undefined, null, '']);
  if (kind === 'zero') return 0;
  if (kind === 'whole') return R.int(1, 12);
  if (kind === 'hundred') return 100;
  if (kind === 'invalid') return R.pick([101, -1, 5.12345, 0.00001, '5.5', 'abc', true, [], 100.0001, -0.5]);
  const d = Number(kind.slice(1));
  const v = R.int(1, 12 * 10 ** d) / 10 ** d;                // above 0 to 12, d decimals
  return Number(v.toFixed(d));
}
// The decimals the person typed: d of the shortest string, or more (trailing zeros), or a wrong entry.
function fpDecimals(R, pct) {
  const s = typeof pct === 'number' && Number.isFinite(pct) ? String(pct) : '';
  const typed = s.includes('.') && !s.includes('e') ? s.split('.')[1].length : 0;
  const k = R.int(0, 19);
  if (k <= 8) return undefined;                                            // blank
  if (k <= 13) return Math.min(4, typed);                                  // matching
  if (k <= 17) return R.int(Math.min(4, typed), 4);                        // larger (trailing zeros)
  if (k === 18) return typed > 0 ? R.int(0, typed - 1) : R.pick([5, 6]);   // smaller than typed: invalid
  return R.pick([5, -1, 2.5, '2', null, true]);
}
// One person's nyFlat. tax: this year's New York State tax of the household (whole dollars), share: this person's part.
function fpFlat(R, inp, i, taxShare) {
  const sp = inp.spouses[i], ny = sp.nextYear;
  const f = { on: true };
  const pk = R.chance(0.9) ? R.pick(['whole', 'd1', 'd1', 'd2', 'd2', 'd3', 'd4', 'zero', 'hundred']) : R.pick(['blank', 'invalid']);
  const pct = fpPercent(R, pk);
  if (pct !== undefined) f.percent = pct;
  const d = fpDecimals(R, pct);
  if (d !== undefined) f.percentDecimals = d;
  const prior = typeof ny.priorSalary === 'number' ? ny.priorSalary : Number(sp.salary) || 0;
  const pre = (Number(sp.k401) || 0) + (Number(sp.healthPremiums) || 0) + (Number(sp.healthFsa) || 0) + (Number(sp.hsa) || 0) +
    (inp.dcfsa && inp.dcfsa.spouse === i ? Number(inp.dcfsa.amount) || 0 : 0);
  const wk = R.int(0, 19);
  if (wk >= 2) {   // this year's tax taken out of this person's pay: from the percent, near the tax, small, 0, odd entries
    const p = typeof pct === 'number' && pct > 0 && pct <= 100 ? pct : 5.5;
    const base = Math.max(0, R.chance(0.5) ? prior : prior - pre);
    const kind = R.int(0, 19);
    f.priorWithheld = kind <= 11 ? Math.round(base * p) / 100 + R.pick([0, 0, 0.01, -0.01, 0.37])
      : kind <= 16 ? Math.round(taxShare * R.pick([0.5, 0.9, 1, 1.1, 1.4]) * 100) / 100
        : kind === 17 ? R.pick([0, 0.01, 1, R.int(2, 200)]) : kind === 18 ? R.logu(1000, 90000) : R.pick(['x', -25, true, null, '']);
    if (typeof f.priorWithheld === 'number' && f.priorWithheld < 0 && R.chance(0.7)) f.priorWithheld = 0;
  } else if (wk === 1) f.priorWithheld = undefined;
  // priorPreTax as the page fills it from X (20.3 I8 like priorSalary); the next-year amounts may differ (I9)
  const pt = R.int(0, 9);
  if (pt <= 6) f.priorPreTax = pre; else if (pt === 7) f.priorPreTax = Math.max(0, Math.round((pre + R.pick([-500, 1000, 3000, -0.01])) * 100) / 100);
  else if (pt === 8) f.priorPreTax = R.pick(['x', -100, true]);
  Object.keys(f).forEach(k => { if (f[k] === undefined) delete f[k]; });
  return f;
}
// The option switched off in one of the ways NF1 covers.
function fpOff(R, inp, i) {
  const ny = inp.spouses[i].nextYear, k = R.int(0, 5);
  if (k === 0) return;                                                     // no nyFlat at all
  if (k === 1) { ny.nyFlat = R.pick([null, 'on', 5, [], true]); return; } // not a JSON object
  const f = fpFlat(R, inp, i, 3000);
  f.on = R.pick([false, 'yes', 1, 'true', null, undefined]);
  if (f.on === undefined) delete f.on;
  ny.nyFlat = f;
}
// A household with at least one New York worker on the returns. o: status, home, jobs, flat (per person 'on' | 'off'),
// pay (per person same | raise | cut), routes (table people, as NP_ROUTES), prior ('blank' | 'below' | 'above' | 'auto').
function fpHousehold(R, o) {
  o = o || {};
  const st = o.status || R.pick(NP_STATUSES), home = o.home || R.pick(NP_HOMES);
  let jobs = o.jobs;
  if (!jobs) {
    jobs = [R.pick(['NY', 'NY', 'NYY', 'NJ', 'none']), nxOne(st) && R.chance(0.6) ? 'none' : R.pick(['NY', 'NY', 'NYY', 'NJ', 'none'])];
    const on = nxOne(st) ? [0] : [0, 1];
    if (!on.some(i => jobs[i] === 'NY' || jobs[i] === 'NYY')) jobs[R.pick(on)] = R.pick(['NY', 'NYY']);
  }
  const pays = o.pay || [R.pick(['same', 'same', 'raise', 'cut']), R.pick(['same', 'same', 'raise', 'cut'])];
  const routes = o.routes || [R.pick(['exact', 'exact', 'both', 'simple', 'none']), R.pick(['exact', 'exact', 'both', 'simple', 'none'])];
  const inp = npHousehold(R, { year: o.year || (R.chance(0.92) ? 2027 : 2026), status: st, home, jobs, steer: 0,
    route: routes.map((rk, i) => (pays[i] === 'same' ? rk : pays[i])), paychecks: [R.pick(NP_PAYCHECKS.slice(0, 6)), R.pick(NP_PAYCHECKS.slice(0, 6))] });
  if (R.chance(0.25)) inp.mortgageInterest = R.pick([5000, 12000, 25000]);
  if (R.chance(0.2)) inp.donations = R.pick([500, 3000, 12000]);
  // this year's pay per person (priorSalary): same, raised or cut, whatever route the table part took
  npPeople(st).forEach(i => {
    const sp = inp.spouses[i], ny = sp.nextYear, s = Number(sp.salary) || 0;
    if (!ny || !npWorking(sp)) return;
    if (pays[i] === 'same') ny.priorSalary = s;
    else if (pays[i] === 'raise') ny.priorSalary = Math.max(0, Math.round(s / R.pick([1.01, 1.03, 1.1, 1.25])));
    else ny.priorSalary = Math.round(s * R.pick([1.02, 1.1, 1.3]) * 100) / 100;
  });
  let T = 0;
  try { T = E.computeTaxes(clone(inp)).values.ny_tax || 0; } catch (e) { T = 0; }
  const ppl = npPeople(st), nyw = ppl.filter(i => fpNyWorker(inp.spouses[i]));
  const flat = o.flat || [0, 1].map(() => (R.chance(0.78) ? 'on' : 'off'));
  const payOf = i => Number(inp.spouses[i].salary) || 0, payAll = nyw.reduce((a, i) => a + payOf(i), 0) || 1;
  const flatOn = [];
  nyw.forEach(i => {
    if (flat[i] === 'on') { inp.spouses[i].nextYear.nyFlat = fpFlat(R, inp, i, T * payOf(i) / payAll); flatOn.push(i); } else fpOff(R, inp, i);
  });
  // household New York prior amount (20.3: on Spouse 1, or each spouse's own for separate): blank, below or above the
  // flat people's own amounts, or near the tax
  const prior = o.prior || R.pick(['auto', 'auto', 'blank', 'below', 'above', 'near']);
  npHolders(st).forEach(h => {
    const ny = inp.spouses[h].nextYear;
    if (!ny || typeof ny !== 'object' || Array.isArray(ny)) return;
    const mine = st === 'separate' ? flatOn.filter(i => i === h) : flatOn;
    const own = mine.reduce((a, i) => { const w = inp.spouses[i].nextYear.nyFlat.priorWithheld; return a + (typeof w === 'number' && w > 0 ? w : 0); }, 0);
    const pw = ny.priorWithheld && typeof ny.priorWithheld === 'object' ? ny.priorWithheld : (ny.priorWithheld = {});
    if (prior === 'blank') delete pw.ny;
    else if (prior === 'below') pw.ny = Math.max(0, Math.round((own - R.pick([0.01, 1, R.int(2, 500)])) * 100) / 100);
    else if (prior === 'above') pw.ny = Math.round((own + R.pick([0, 0.01, 1, R.int(2, 4000)])) * 100) / 100;
    else if (prior === 'near') pw.ny = Math.max(0, T + R.pick([0, 1, -1, R.int(-300, 300)]));
  });
  if (st === 'joint' && nxW4People(inp).length === 2 && R.chance(0.3)) inp.withholdingPlan = { extraShareA: R.pick(NP_SHARES) };
  return inp;
}
// plan-nyflat cases: the worked cases of spec 22.11 (plan year 2027).
function fpCases() {
  const out = [];
  const H = (status, sps, o) => { const inp = base(2027, Object.assign({ spouses: sps }, o || {})); inp.filingStatus = status; inp.home = 'NJ'; sps.forEach(sp => { delete sp.withheld; }); return inp; };
  const add = (label, inp) => out.push({ set: FP_SET, label: `spec 22.11 ${label}`, input: inp });
  const one = (salary, flat, priorNy, extra) => { const x = H('single', [spouse('NY', salary), spouse('none', 0)]); Object.assign(x.spouses[0], extra || {});
    x.spouses[0].nextYear = { priorSalary: 200000, nyFlat: Object.assign({ on: true }, flat) };
    if (priorNy !== null) x.spouses[0].nextYear.priorWithheld = { ny: priorNy }; return x; };
  add('case 19', one(200000, { percent: 5.5 }, 10890));
  add('case 20', one(220000, { percent: 5.5 }, 10890));
  add('case 21', one(210000, { percent: 5.25, priorPreTax: 10000 }, 9975, { k401: 10000 }));
  const c22 = (flat, priorNy) => { const x = H('joint', [spouse('NY', 150000), spouse('NY', 100000)]);
    x.spouses[0].nextYear = { priorSalary: 150000, nyFlat: Object.assign({ on: true, percent: 5 }, flat) };
    if (priorNy !== null) x.spouses[0].nextYear.priorWithheld = { ny: priorNy };
    x.spouses[1].nextYear = { priorSalary: 100000, paychecks: 26, w4: { status: 'joint' }, it2104: { status: 'married', line1: 0 } }; return x; };
  add('case 22', c22({ priorWithheld: 7200 }, null));
  add('case 22 (5.00)', c22({ priorWithheld: 7200, percentDecimals: 2 }, null));
  add('case 23', c22({}, 12000));
  add('case 23 (single)', one(200000, { percent: 5.5 }, null));
  add('case 24', one(200000, { percent: 7 }, 13860));
  return out;
}
function fpSets() {
  const R = rng(FP_SEED);
  const out = fpCases();
  const add = (inp, what) => out.push({ set: FP_SET, label: `${inp.year} ${inp.filingStatus} ${inp.home} ${inp.spouses.map(s => s.workState + (s.workInYonkers ? 'Y' : '')).join('/')} ${what}`, input: inp });
  // grid: every status x home x New York job pair x option on/off per person x pay
  for (const st of NP_STATUSES) for (const home of NP_HOMES) {
    const pairs = nxOne(st) ? [['NY', 'none'], ['NYY', 'none']] : [['NY', 'NY'], ['NY', 'NYY'], ['NYY', 'NY'], ['NY', 'NJ'], ['NJ', 'NY'], ['NY', 'none'], ['none', 'NY']];
    for (const jobs of pairs) for (const fl of [['on', 'on'], ['on', 'off'], ['off', 'on']]) for (const pay of ['same', 'raise', 'cut']) for (let k = 0; k < 8; k++) {
      if (nxOne(st) && fl[0] === 'off') continue;
      const inp = fpHousehold(R, { status: st, home, jobs, flat: fl, pay: [pay, R.pick(['same', 'raise', 'cut'])] });
      add(inp, `grid ${fl.join('/')} pay ${pay} #${k}`);
    }
  }
  // the household prior amount blank, below and above the flat people's own amounts (check 5, rule 2 of 22.4.1)
  for (let k = 0; k < 1500; k++) {
    const prior = R.pick(['blank', 'below', 'above', 'near']);
    const inp = fpHousehold(R, { prior, routes: [R.pick(['simple', 'both']), R.pick(['simple', 'both'])] });
    add(inp, `prior ${prior} #${k}`);
  }
  // fuzz: everything random, section 3 clamps on some (as nyplan-fuzz)
  for (let k = 0; k < 2500; k++) {
    const inp = fpHousehold(R, {});
    if (R.chance(0.1)) { const sp = inp.spouses[0]; if (R.chance(0.5)) sp.k401 = R.logu(10, 60000); else sp.healthPremiums = R.logu(10, 80000); }
    add(inp, `fuzz #${k}`);
  }
  // Blank percent (spec 22, Flat percent 8, 2026-12-17): appended after the households above, own seed, so those stay
  // byte-identical with the same ids.
  out.push(...fpBlankSets());
  return out;
}
// ---------------- plan-nyflat, blank percent (22.3 to 22.5 as restated 2026-12-17; 22.7 harness set)
const FP_BLANK_SEED = 20431217;
// Turn flat person i into a blank-percent person. w: 'own' (own box holds a number), 'none' (own box empty, so W comes
// only from the household total through 22.4.1 rule 2, or stays blank).
function fpBlankify(R, inp, i, w) {
  const sp = inp.spouses[i], f = sp.nextYear.nyFlat;
  const k = R.int(0, 2);
  if (k === 0) delete f.percent; else f.percent = k === 1 ? null : '';
  const dk = R.int(0, 19);       // percentDecimals with a blank percent: blank, 0 to 4, invalid (5, 1.5, "2")
  if (dk <= 11) delete f.percentDecimals;
  else if (dk <= 17) f.percentDecimals = R.int(0, 4);
  else f.percentDecimals = R.pick([5, 1.5, '2', -1]);
  if (w === 'none') delete f.priorWithheld;
  else {
    const prior = typeof sp.nextYear.priorSalary === 'number' ? sp.nextYear.priorSalary : Number(sp.salary) || 0;
    const pre = typeof f.priorPreTax === 'number' && f.priorPreTax > 0 ? f.priorPreTax : 0;
    const pct = R.pick([3, 4.5, 5, 5.5, 5.55, 6.25, 7, R.int(1, 1200) / 100]);
    f.priorWithheld = R.chance(0.85) ? Math.round(Math.max(0, prior - pre) * pct) / 100 : R.pick([0, 0.01, 1, R.int(2, 500), R.logu(1000, 90000)]);
  }
}
// Make sure flat person i has a typed, valid percent (the mixed returns).
function fpTypedPct(R, inp, i) {
  const f = inp.spouses[i].nextYear.nyFlat, v = f.percent;
  if (typeof v === 'number' && v >= 0 && v <= 100) return;
  f.percent = fpPercent(R, R.pick(['whole', 'd1', 'd2', 'd3', 'd4']));
  delete f.percentDecimals;
}
function fpBlankSets() {
  const R = rng(FP_BLANK_SEED);
  const res = [];
  // the worked cases of 22.11.1 (fixed)
  const H = (status, sps) => { const inp = base(2027, { spouses: sps }); inp.filingStatus = status; inp.home = 'NJ'; sps.forEach(sp => { delete sp.withheld; }); return inp; };
  const fixed = (label, inp) => res.push({ set: FP_SET, label: `spec 22.11 ${label}`, input: inp });
  const one = (salary, prior, flat, priorNy, extra) => { const x = H('single', [spouse('NY', salary), spouse('none', 0)]); Object.assign(x.spouses[0], extra || {});
    x.spouses[0].nextYear = { priorSalary: prior, nyFlat: Object.assign({ on: true }, flat) };
    if (priorNy !== null) x.spouses[0].nextYear.priorWithheld = { ny: priorNy }; return x; };
  fixed('case 25', one(200000, 200000, { priorPreTax: 0 }, 10890));
  fixed('case 26', one(210000, 200000, { priorPreTax: 15000 }, 10890, { k401: 10000 }));
  const c27 = (f0, f1) => { const x = H('joint', [spouse('NY', 150000), spouse('NY', 100000)]);
    x.spouses[0].nextYear = { priorSalary: 150000, paychecks: 26, priorWithheld: { ny: 12000 }, nyFlat: Object.assign({ on: true, priorPreTax: 0 }, f0) };
    x.spouses[1].nextYear = { priorSalary: 100000, paychecks: 26, nyFlat: Object.assign({ on: true, priorPreTax: 0 }, f1) }; return x; };
  fixed('case 27', c27({}, {}));
  fixed('case 28', c27({ percent: 5, priorWithheld: 7200 }, {}));
  const c29 = (f0, forms) => { const x = H('joint', [spouse('NY', 150000), spouse('NY', 100000)]);
    x.spouses[0].nextYear = { priorSalary: 150000, priorWithheld: { ny: 12000 }, nyFlat: Object.assign({ on: true, priorPreTax: 0 }, f0) };
    x.spouses[1].nextYear = Object.assign({ priorSalary: 100000, paychecks: 26, w4: { status: 'joint' } }, forms ? { it2104: { status: 'married', line1: 0 } } : {}); return x; };
  fixed('case 29', c29({}, true));
  fixed('case 29 (a)', c29({ priorWithheld: 7200 }, true));
  fixed('case 29 (b)', c29({}, false));
  fixed('case 29 (b) with (a)', c29({ priorWithheld: 7200 }, false));
  fixed('case 30', one(210000, 200000, { priorPreTax: 5000 }, 10890, { k401: 10000 }));
  fixed('case 30 (balance 0)', one(200000, 200000, { priorPreTax: 0 }, 11136));
  fixed('case 30 (typed 5.6%)', one(200000, 200000, { priorPreTax: 0, percent: 5.6 }, 11136));
  const push = (inp, what) => res.push({ set: FP_SET, label: `${inp.year} ${inp.filingStatus} ${inp.home} ${inp.spouses.map(s => s.workState + (s.workInYonkers ? 'Y' : '')).join('/')} ${what}`, input: inp });
  // mix per person: B blank percent, T typed, off
  const conv = (inp, mix, w) => npPeople(inp.filingStatus).forEach(i => {
    const sp = inp.spouses[i];
    if (!sp.nextYear || !sp.nextYear.nyFlat || sp.nextYear.nyFlat.on !== true) return;
    if (mix[i] === 'B') fpBlankify(R, inp, i, w[i]); else if (mix[i] === 'T') fpTypedPct(R, inp, i);
  });
  // grid: status x home x New York job pair x (blank / typed / off per person) x own box filled or empty
  const MIXES = [['B', 'B'], ['B', 'T'], ['T', 'B'], ['B', 'off'], ['off', 'B']];
  for (const st of NP_STATUSES) for (const home of NP_HOMES) {
    const pairs = nxOne(st) ? [['NY', 'none'], ['NYY', 'none']] : [['NY', 'NY'], ['NY', 'NYY'], ['NYY', 'NY'], ['NY', 'NJ'], ['NJ', 'NY'], ['NY', 'none'], ['none', 'NY']];
    for (const jobs of pairs) for (const mix of (nxOne(st) ? [['B', 'off']] : MIXES)) for (const w of [['own', 'own'], ['none', 'none'], ['own', 'none'], ['none', 'own']]) for (let k = 0; k < 2; k++) {
      if (nxOne(st) && w[0] !== w[1]) continue;
      const inp = fpHousehold(R, { status: st, home, jobs, flat: mix.map(m => (m === 'off' ? 'off' : 'on')), pay: [R.pick(['same', 'same', 'raise', 'cut']), R.pick(['same', 'raise', 'cut'])] });
      conv(inp, mix, w);
      push(inp, `blank grid ${mix.join('/')} W ${w.join('/')} #${k}`);
    }
  }
  // flat next to a table person on each route (exact, simple: checks 5a and 5, pay changed: none); joint New York
  // jobs, and a New York home with the spouse working in New Jersey (ny optional for the spouse)
  for (let k = 0; k < 1600; k++) {
    const home = R.pick(NP_HOMES), nj = home !== 'NJ' && R.chance(0.3);
    const f = R.int(0, 1), tb = 1 - f;
    const jobs = [null, null]; jobs[f] = R.pick(['NY', 'NY', 'NYY']); jobs[tb] = nj ? 'NJ' : R.pick(['NY', 'NY', 'NYY']);
    const tr = R.pick(['exact', 'simple', 'both', 'none']);
    const tpay = R.pick(['same', 'same', 'same', 'raise', 'cut']);
    const routes = [null, null]; routes[f] = R.pick(['exact', 'simple', 'none']); routes[tb] = tr;
    const pay = [null, null]; pay[f] = R.pick(['same', 'same', 'raise', 'cut']); pay[tb] = tpay;
    const prior = R.pick(['auto', 'blank', 'below', 'above', 'near', 'near']);
    const fl = [null, null]; fl[f] = 'on'; fl[tb] = 'off';
    const inp = fpHousehold(R, { status: 'joint', home, jobs, flat: fl, pay, routes, prior });
    const w = [null, null]; w[f] = R.pick(['own', 'none', 'none']); w[tb] = 'none';
    const mix = [null, null]; mix[f] = R.chance(0.8) ? 'B' : 'T'; mix[tb] = 'off';
    conv(inp, mix, w);
    if (mix[f] === 'T' && w[f] === 'none' && inp.spouses[f].nextYear.nyFlat) delete inp.spouses[f].nextYear.nyFlat.priorWithheld;
    push(inp, `blank next to table ${tr} pay ${tpay} prior ${prior} W ${w[f]} #${k}`);
  }
  // pay and amounts before tax: priorSalary blank or 0, next year's pay 0, pre-tax amounts changed, W from rule 2
  for (let k = 0; k < 900; k++) {
    const st = R.pick(NP_STATUSES);
    const inp = fpHousehold(R, { status: st, flat: ['on', 'on'] });
    const on = npPeople(st).filter(i => inp.spouses[i].nextYear && inp.spouses[i].nextYear.nyFlat && inp.spouses[i].nextYear.nyFlat.on === true);
    if (!on.length) { push(inp, `blank pay #${k} (no flat person)`); continue; }
    const i = R.pick(on), sp = inp.spouses[i];
    fpBlankify(R, inp, i, R.pick(['own', 'none']));
    const kind = R.pick(['priorBlank', 'prior0', 'next0', 'preUp', 'preDown', 'preAll', 'same']);
    if (kind === 'priorBlank') delete sp.nextYear.priorSalary;
    else if (kind === 'prior0') sp.nextYear.priorSalary = 0;
    else if (kind === 'next0') sp.salary = 0;
    else if (kind === 'preUp') sp.k401 = (Number(sp.k401) || 0) + R.pick([1000, 5000, 12000]);
    else if (kind === 'preDown') { sp.nextYear.nyFlat.priorPreTax = (Number(sp.k401) || 0) + R.pick([1000, 5000, 15000]); }
    else if (kind === 'preAll') sp.nextYear.nyFlat.priorPreTax = typeof sp.nextYear.priorSalary === 'number' ? sp.nextYear.priorSalary + R.pick([0, 1, 5000]) : 50000;
    push(inp, `blank pay ${kind} #${k}`);
  }
  // fuzz: every flat person blank with probability one half
  for (let k = 0; k < 1500; k++) {
    const inp = fpHousehold(R, {});
    npPeople(inp.filingStatus).forEach(i => {
      const ny = inp.spouses[i].nextYear;
      if (ny && ny.nyFlat && ny.nyFlat.on === true && R.chance(0.5)) fpBlankify(R, inp, i, R.pick(['own', 'none', 'none']));
    });
    push(inp, `blank fuzz #${k}`);
  }
  return res;
}

// Random draws the removed 2024 scenarios consumed in each seeded stream (measured with the 2024 generator on
// 2026-12-10). Skipping them keeps every 2025/2026 scenario byte-identical to the three-year generator.
const SKIP_2024 = { hsa: 71275, njLow: 15545, ny10: 2580, hfsa: 49365 };

function generate(opts) {
  const R = rng(20251209);
  const all = [].concat(boundary(), grid(R, 6000), fuzz(R, 6000));
  // Payroll HSA: appended after the earlier scenarios, own seed.
  const RH = rng(20261209);
  RH.skip(SKIP_2024.hsa);
  for (const year of HSA_YEARS) {
    const bh = hsaBoundary(year);
    all.push(...bh, ...swapped(bh), ...hsaGrid(RH, 1000, year), ...hsaFuzz(RH, 900, year));
  }
  // NJ no-tax threshold: appended after the earlier scenarios, own seed.
  const RL = rng(20271209);
  RL.skip(SKIP_2024.njLow);
  for (const year of [2025, 2026]) all.push(...njLowPins(year), ...njLowGrid(RL, year), ...njLowFuzz(RL, 500, year));
  // NY 2026 gift floor option false: appended last, own seed.
  const RN = rng(20281209);
  const ny2026 = ny10Set(RN, 2026, 1300);
  RN.skip(SKIP_2024.ny10);
  all.push(...ny2026, ...ny10Set(RN, 2025, 300));
  // Health FSA through payroll: appended after everything above, own seed.
  const RF = rng(20291209);
  RF.skip(SKIP_2024.hfsa);
  for (const year of HFSA_YEARS) {
    const bf = hfsaBoundary(year);
    all.push(...bf, ...swapped(bf), ...hfsaGrid(RF, 600, year), ...hfsaFuzz(RF, 600, year), ...hfsaNjLowFuzz(RF, 200, year));
  }
  // Filing statuses: appended after everything above, own seed.
  all.push(...fsSets());
  // AMT and the 2026 itemized limitation: appended after everything above, own seed.
  all.push(...amtLimitSets());
  // Where the household lives (New York State, New York City, Yonkers homes; NJ homes with a Yonkers job): appended
  // last, own seed. generate({ homes: false }) leaves them out.
  if (!opts || opts.homes !== false) all.push(...homeSets());
  // Married filing separately loops that may not settle (ruling 3): appended last, own seed.
  if (!opts || opts.homes !== false) all.push(...mfsUnsettledSets());
  // City school credit federal AGI limit (ruling 13): appended last, no random draws.
  if (!opts || opts.homes !== false) all.push(...schoolAgiSets());
  // Withholding helper (docs/spec.md section 16): appended last, own seed. generate({ plan: false }) leaves them out.
  if (!opts || opts.plan !== false) all.push(...planSets());
  // Extra Social Security (docs/spec.md section 17): appended last, own seed. generate({ ss: false }) leaves them out.
  if (!opts || opts.ss !== false) all.push(...ssSets());
  // Tax year 2027 and the next-year plan (docs/spec.md section 18): appended last, own seed. generate({ next: false }) leaves them out.
  if (!opts || opts.next !== false) all.push(...nextYearSets());
  // Plan for next year, simple view (docs/spec.md section 20): appended last, own seed. generate({ nyplan: false }) leaves them out.
  if (!opts || opts.nyplan !== false) all.push(...nyPlanSets());
  // New forms worked out by the page (docs/spec.md section 21): appended last, own seed. generate({ nynew: false }) leaves them out.
  if (!opts || (opts.nyplan !== false && opts.nynew !== false)) all.push(...nyNewSets());
  // New York State tax as a fixed percent of pay (docs/spec.md section 22): appended last, own seed.
  if (!opts || (opts.nyplan !== false && opts.nyflat !== false)) all.push(...fpSets());
  // Federal scholarship credit (docs/spec.md section 24): appended last, own seed. generate({ sg: false }) leaves them out.
  if (!opts || opts.sg !== false) all.push(...sgSets());
  all.forEach((s, i) => { s.id = i; });
  return all;
}

module.exports = { generate, base, spouse, kid, NJ_LOW_T, nnStep3, nnStep3NeedsCall0, nnFillStep3, nnCall0, nnG, nnW4People, nnSearchInit, nnSearchRun,
  nnSP, nnStateReset, nnStateInit, nnStateRun, nnFillState, nnStateCell, nnValuesOf };

if (require.main === module) {
  // CLI: scenarios.json = JSON array of contract inputs (what ref.py reads on stdin);
  // scenarios.labels.json = [{id, set, label}] in the same order.
  const file = process.argv[2] || path.join(__dirname, 'scenarios.json');
  const all = generate();
  fs.writeFileSync(file, JSON.stringify(all.map(s => s.input)));
  fs.writeFileSync(file.replace(/\.json$/, '') + '.labels.json', JSON.stringify(all.map(s => ({ id: s.id, set: s.set, label: s.label }))));
  const counts = {};
  all.forEach(s => { counts[s.set] = (counts[s.set] || 0) + 1; });
  console.log(`wrote ${all.length} contract inputs to ${file}`, counts,
    'approx boundary pins:', all.filter(s => s.set === 'boundary' && / approx\)/.test(s.label)).length);
}
