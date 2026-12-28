#!/usr/bin/env node
/*
 * Fixed vectors from the TEST CASES sections of research/01..08
 * (.claude/output/tax-calc/research). Each vector names its file and case.
 * Plain Node script; exits non-zero on any failure.
 *
 * DOCUMENTED DISPUTES: official values the engine deliberately does not reproduce, where the
 * cited form text supports the engine (only the three GIT-3W Example 5 values). They are printed
 * with the arithmetic but do not fail the exit code. Every other mismatch is a failure.
 */
'use strict';
const E = require('../src/engine.js');
const I = E._internal;
const P = E.PARAMS;

let pass = 0;
const failures = [];
function check(name, actual, expected, disputed) {
  const ok = typeof expected === 'number' ? Math.abs(actual - expected) < 1e-9 : actual === expected;
  if (ok) { pass++; return; }
  failures.push({ name, actual, expected, disputed });
}

// Household builder. Spouse spec: [workState, salary, extras]
function run(year, o) { return E.computeTaxes(buildInput(year, o)); }
function buildInput(year, o) {
  const sp = (o.spouses || []).map(s => Object.assign({ workState: 'none', salary: 0, k401: 0, healthPremiums: 0,
    withheld: { fed: null, ny: null, nj: null } }, s));
  while (sp.length < 2) sp.push({ workState: 'none', salary: 0, withheld: { fed: null, ny: null, nj: null } });
  const input = Object.assign({
    year, spouses: sp, dcfsa: { amount: 0, spouse: 0 }, dependents: [], childcare: 0, interest: 0,
    ordDividends: 0, qualDividends: 0, stGains: 0, ltGains: 0, donations: 0, propertyTax: 0, mortgageInterest: 0
  }, o, { spouses: sp });
  return input;
}
const kids = (...ages) => ages.map(a => ({ age: a, student: false }));
function checkVals(prefix, res, exp, disputedMap) {
  for (const k of Object.keys(exp)) check(`${prefix} ${k}`, res.values[k], exp[k], disputedMap && disputedMap[k]);
}

// ============================================================ 01 federal
// 01 TEST CASES A: IRS Tax Table rows (MFJ), checked at band low and high edge.
const tableRows01 = [
  [25300, 25350, 2562, 2543], [8500, 8550, 853, 853], [7800, 7850, 783, 783], [50000, 50050, 5526, 5507],
  [75000, 75050, 8526, 8507], [87800, 87850, 10062, 10043], [88500, 88550, 10146, 10127],
  [96950, 97000, 11163, 11141], [99950, 100000, 11823, 11501]
];
for (const [lo, hi, t25, t26] of tableRows01) {
  check(`01-A 2025 table ${lo}`, I.fedTableTax(lo, P[2025].fed), t25);
  check(`01-A 2025 table ${hi - 1}`, I.fedTableTax(hi - 1, P[2025].fed), t25);
  check(`01-A 2026 table ${lo}`, I.fedTableTax(lo, P[2026].fed), t26);
  check(`01-A 2026 table ${hi - 1}`, I.fedTableTax(hi - 1, P[2026].fed), t26);
}
// 01 sec 1 table first rows: "0 5 0", "5 15 1", "15 25 2", "25 50 4", "2,975 3,000 299", "3,000 3,050 303"
[[0, 0], [4, 0], [5, 1], [14, 1], [15, 2], [24, 2], [25, 4], [49, 4], [2975, 299], [3000, 303], [3049, 303]].forEach(([ti, t]) =>
  check(`01 sec1 2025 table row ${ti}`, I.fedTableTax(ti, P[2025].fed), t));
// 01 TEST CASES B: Tax Computation Worksheet
check('01-B 2025 TCW 150,000', I.fedTax(150000, P[2025].fed), 22828);
check('01-B 2026 TCW 150,000', I.fedTax(150000, P[2026].fed), 22424);
check('01-B 2026 TCW 100,400', I.fedTax(100400, P[2026].fed), 11552);

// 01 TEST CASES C1: wages 120,000, 2 children, standard deduction
for (const [y, ti, tax, after] of [[2025, 88500, 10146, 5746], [2026, 87800, 10043, 5643]]) {
  const r = run(y, { spouses: [{ workState: 'NJ', salary: 120000 }], dependents: kids(5, 8) });
  checkVals(`01-C1 ${y}`, r, { fed_taxable_income: ti, fed_regular_tax: tax, fed_ctc_nonrefundable: 4400, fed_actc: 0 });
  check(`01-C1 ${y} tax after credits`, r.values.fed_regular_tax - r.values.fed_ctc_nonrefundable, after);
}
// 01 TEST CASES C2: wages 40,000, 2 children
for (const [y, ti, tax] of [[2025, 8500, 853], [2026, 7800, 783]]) {
  const r = run(y, { spouses: [{ workState: 'NJ', salary: 40000 }], dependents: kids(5, 8) });
  checkVals(`01-C2 ${y}`, r, { fed_taxable_income: ti, fed_regular_tax: tax, fed_ctc_nonrefundable: tax, fed_actc: 3400 });
  check(`01-C2 ${y} 8812 line 16a`, r.detail.federal.schedule8812['16a'], 4400 - tax);
  check(`01-C2 ${y} 8812 line 20`, r.detail.federal.schedule8812[20], 5625);
}
// 01 TEST CASES C3: AGI 425,500, 1 child + 1 dependent age 18 -> line 12 = 1,400
for (const y of [2025, 2026]) {
  const r = run(y, { spouses: [{ workState: 'NJ', salary: 425500 }], dependents: kids(10, 18) });
  const S = r.detail.federal.schedule8812;
  check(`01-C3 ${y} 8812 line 8`, S[8], 2700); check(`01-C3 ${y} line 10`, S[10], 26000);
  check(`01-C3 ${y} line 11`, S[11], 1300); check(`01-C3 ${y} line 12`, S[12], 1400);
  check(`01-C3 ${y} CTC used`, r.values.fed_ctc_nonrefundable, 1400);
}
// 01 TEST CASES C4 (= 08 T10): SALT phase-down
check('01-C4 2025 SALT 45,000 MAGI 550,000', I.saltLimit(45000, 550000, P[2025].fed), 25000);
check('01-C4 2026 SALT 45,000 MAGI 550,000', I.saltLimit(45000, 550000, P[2026].fed), 26900);
check('01-C4 2025 MAGI 700,000', I.saltLimit(45000, 700000, P[2025].fed), 10000);
check('01-C4 2026 MAGI 700,000', I.saltLimit(45000, 700000, P[2026].fed), 10000);
// 01 TEST CASES C5: 2026 itemized limitation, AGI 900,000, SALT at floor 10,000 + mortgage 50,000
{
  const r = run(2026, { spouses: [{ workState: 'NY', salary: 900000 }], mortgageInterest: 50000 });
  checkVals('01-C5 2026', r, { fed_salt_deduction: 10000, fed_itemized_total: 56760, fed_taxable_income: 843240, fed_regular_tax: 234163, fed_amt: 0 });
}

// ============================================================ 02 payroll
// 02 Case A (2026) and Case B (2025): spouse 1 NY 250,000, spouse 2 NJ 80,000
for (const [y, c] of [
  [2026, { ssA: 11439.00, pfl: 411.91, ui: 171.36, wf: 19.04, tdi: 152.00, fli: 184.00, totA: 15957.11, totB: 6646.40, house: 22873.51 }],
  [2025, { ssA: 10918.20, pfl: 354.53, ui: 165.62, wf: 18.40, tdi: 184.00, fli: 264.00, totA: 15378.93, totB: 6752.02, house: 22400.95 }]]) {
  const r = run(y, { spouses: [{ workState: 'NY', salary: 250000 }, { workState: 'NJ', salary: 80000 }] });
  const pa = r.detail.payroll[0], pb = r.detail.payroll[1];
  const tag = `02-Case${y === 2026 ? 'A' : 'B'} ${y}`;
  check(`${tag} SS A`, pa.ss, c.ssA); check(`${tag} Medicare A`, pa.medicare, 3625.00);
  check(`${tag} Addl Medicare withheld A`, pa.addlWithheld, 450.00);
  check(`${tag} NY DBL A`, pa.ny_sdi, 31.20); check(`${tag} NY PFL A`, pa.ny_pfl, c.pfl);
  check(`${tag} SS B`, pb.ss, 4960.00); check(`${tag} Medicare B`, pb.medicare, 1160.00);
  check(`${tag} NJ UI B`, pb.nj_ui, c.ui); check(`${tag} NJ WF B`, pb.nj_wf, c.wf);
  check(`${tag} NJ TDI B`, pb.nj_tdi, c.tdi); check(`${tag} NJ FLI B`, pb.nj_fli, c.fli);
  check(`${tag} total withheld A`, pa.totalWithheldCents, c.totA);
  check(`${tag} total withheld B`, pb.totalWithheldCents, c.totB);
  checkVals(tag, r, { fed_addl_medicare: 720, fed_addl_medicare_withheld: 450 });
  check(`${tag} household total (cents)`, Math.round((pa.totalWithheldCents + pb.totalWithheldCents + 270) * 100) / 100, c.house);
  check(`${tag} Addl Medicare owed with 1040`, r.values.fed_addl_medicare - r.values.fed_addl_medicare_withheld, 270);
  // whole-dollar output keys
  checkVals(tag, r, { ss_a: Math.round(c.ssA), medicare_a: 3625, ny_sdi_a: 31, ny_pfl_a: I.roundHalfUp(c.pfl), ss_b: 4960, medicare_b: 1160,
    nj_ui_b: I.roundHalfUp(c.ui + c.wf), nj_tdi_b: c.tdi, nj_fli_b: c.fli });
}
// 02 Case C (2026): both NY, 180,000 each
{
  const r = run(2026, { spouses: [{ workState: 'NY', salary: 180000 }, { workState: 'NY', salary: 180000 }] });
  for (const i of [0, 1]) {
    const p = r.detail.payroll[i];
    check(`02-CaseC SS ${i}`, p.ss, 11160.00); check(`02-CaseC Medicare ${i}`, p.medicare, 2610.00);
    check(`02-CaseC addl withheld ${i}`, p.addlWithheld, 0); check(`02-CaseC DBL ${i}`, p.ny_sdi, 31.20);
    check(`02-CaseC PFL ${i}`, p.ny_pfl, 411.91); check(`02-CaseC total ${i}`, p.totalWithheldCents, 14213.11);
  }
  checkVals('02-CaseC', r, { fed_addl_medicare: 990, fed_addl_medicare_withheld: 0 });
}
// 02 Case D (two employers per spouse) is out of scope (SPEC: multiple employers per spouse not covered).

// ============================================================ 03 New York
check('03 table example 2025 TI 38,275', I.nyTableTax(38275, P[2025].ny), 1773);
check('03 income pct 12,000/36,000', I.nyIncomePct(12000, 36000), 0.3333);
check('03 income pct 25,000/15,000 (no cap)', I.nyIncomePct(25000, 15000), 1.6667);
check('03 household credit FAGI 28-32k, 2 people', I.nyHouseholdCredit(30000, 2, P[2025].ny), 25);
// 03 IT-196 union dues example: 1,290 / 1,850 = .6973; 1 - .6973 = .3027; 1,628 x .3027 = 493
check('03 IT-196 ratio example', I.roundHalfUp(1628 * (1 - I.roundHalfUp(1290 / 1850, 4))), 493);
// 03 Line 38 at given taxable incomes
for (const [ti, agi, t25, t26] of [[60000, 76050, 2969, 2909], [150000, 166050, 8250, 8100], [250000, 266050, 15000, 14750],
  [400000, 416050, 27400, 27400], [1200000, 1216050, 82200, 82200]]) {
  check(`03 line38 2025 TI ${ti}`, I.nyLine38(ti, agi, P[2025].ny).tax, t25);
  check(`03 line38 2026 TI ${ti}`, I.nyLine38(ti, agi, P[2026].ny).tax, t26);
}
// 03 Flow A: spouse 1 NY 200,000, spouse 2 NJ 150,000, 2 dependents, standard deduction
for (const [y, l38, l46] of [[2025, 21464, 12265], [2026, 21313, 12178]]) {
  const r = run(y, { spouses: [{ workState: 'NY', salary: 200000 }, { workState: 'NJ', salary: 150000 }], dependents: kids(10, 12) });
  checkVals(`03-FlowA ${y}`, r, { ny_federal_agi: 350000, ny_source_income: 200000, ny_deduction: 16050, ny_exemptions: 2000,
    ny_taxable_income: 331950, ny_tax_before_credits: l38, ny_base_tax: l38, ny_income_pct: 0.5714, ny_tax: l46 });
}
// 03 Flow B: NYAGI 120,000 all NY source
for (const [y, t] of [[2025, 5467], [2026, 5363]]) {
  const r = run(y, { spouses: [{ workState: 'NY', salary: 120000 }] });
  checkVals(`03-FlowB ${y}`, r, { ny_taxable_income: 103950, ny_tax_before_credits: t, ny_income_pct: 1, ny_tax: t });
}
// 03 Flow C: federal NYAGI 100,000, NY source 60,000, 1 dependent
for (const [y, l38, l46] of [[2025, 4230, 2538], [2026, 4147, 2488]]) {
  const r = run(y, { spouses: [{ workState: 'NY', salary: 60000 }, { workState: 'NJ', salary: 40000 }], dependents: kids(15) });
  checkVals(`03-FlowC ${y}`, r, { ny_taxable_income: 82950, ny_tax_before_credits: l38, ny_income_pct: 0.6, ny_tax: l46 });
}
// 03 Schedule A day allocation and Yonkers: out of scope (SPEC: all NY-employer wages NY source; no Yonkers).

// ============================================================ 04 New Jersey
const J25 = P[2025].nj, J26 = P[2026].nj;
for (const [ti, t] of [[40000, 630], [90000, 2199], [180000, 7424], [450000, 24623], [1200000, 94158],
  [39850, 628], [41050, 649], [43000, 683], [60000, 1051], [70000, 1296], [75000, 1471], [91000, 2254], [98450, 2666],
  [99950, 2749], [0, 0], [50, 1], [39875, 628]]) {
  check(`04-A 2025 NJ tax ${ti}`, I.njTax(ti, J25), t);
  check(`04-A 2026 NJ tax ${ti}`, I.njTax(ti, J26), t);
}
// 04-B GIT-3W examples mapping to MFJ (Table B). Single-filer examples (2, 3, 7, 8, 15) use Table A: not this couple type.
{ // Example 4: MFJ, Worksheet I
  const r = I.njPropertyAndCoj({ line29: 45000, line39: 43000, propertyTax: 1950, cojs: [{ line1: 30000, box9a: 1735, incomeTaxedThere: 30000 }] }, J25);
  check('04-B Ex4 col A line 7', r.columnA.tax, 649); check('04-B Ex4 col A line 8', r.columnA.schedules[0][8], 433);
  check('04-B Ex4 col B line 7', r.columnB.tax, 683); check('04-B Ex4 col B line 8', r.columnB.schedules[0][8], 455);
  check('04-B Ex4 WS-I 3A', r.worksheetI['3A'], 216); check('04-B Ex4 WS-I 3B', r.worksheetI['3B'], 228);
  check('04-B Ex4 WS-I line 4', r.worksheetI[4], 12); check('04-B Ex4 line 42', r.line42, 43000);
  check('04-B Ex4 line 43', r.line43, 683); check('04-B Ex4 line 44', r.line44, 455); check('04-B Ex4 line 56', r.line56, 50);
  check('04-B Ex4 line 3', r.columnB.schedules[0][3], 0.6666667);
}
{ // Example 5: NY part (line 1 50,500, line 2 93,000, line 39 91,000, NY tax 2,600) and DE part.
  // Documented dispute. GIT-3W prints line 8 values that are truncated, not rounded:
  //   NY: line 3 = 50,500 / 93,000 = 0.5430108; 2,254 x 0.5430108 = 1,223.946 -> half-up 1,224 (GIT-3W 1,223)
  //   DE: line 3 = 38,000 / 93,000 = 0.4086022; 2,254 x 0.4086022 = 920.989  -> half-up 921   (GIT-3W 920)
  //   line 44 = 1,224 + 921 = 2,145 (GIT-3W 1,223 + 920 = 2,143)
  // NJ-1040 rounding rule (R04 sec 9) is half-up, and GIT-3W Examples 4, 9 and 10 round, so the engine rounds.
  const ny = I.njCojSchedule({ line1: 50500, box9a: 2600, incomeTaxedThere: 50500 }, 93000, 91000, 0, J25);
  check('04-B Ex5 NJ tax line 7', ny[7], 2254);
  check('04-B Ex5 NY line 8', ny[8], 1223, 'GIT-3W prints 1,223 (truncation): 2,254 x 0.5430108 = 1,223.95, which rounds half-up to 1,224 per the NJ-1040 rounding rule (R04 sec 9); GIT-3W Ex 4, 9, 10 round, not truncate.');
  const de = I.njCojSchedule({ line1: 38000, box9a: 930, incomeTaxedThere: 38000 }, 93000, 91000, 0, J25);
  check('04-B Ex5 DE line 8', de[8], 920, 'GIT-3W prints 920: 2,254 x 0.4086022 = 920.99, rounds half-up to 921 (same truncation as the NY schedule of this example).');
  check('04-B Ex5 line 44', ny[9] + de[9], 2143, 'follows from the two disputed line 8 values above (engine: 1,224 + 921 = 2,145).');
}
{ // Example 6: MFJ, NY worldwide method
  const r = I.njPropertyAndCoj({ line29: 100490, line39: 98490, propertyTax: 0, cojs: [{ line1: 65000, box9a: 3900, incomeTaxedThere: 65000 }] }, J25);
  check('04-B Ex6 line 43', r.line43, 2666); check('04-B Ex6 line 3', r.columnB.schedules[0][3], 0.6468305);
  check('04-B Ex6 line 8', r.columnB.schedules[0][8], 1724); check('04-B Ex6 line 44', r.line44, 1724);
}
{ // Example 9: city taxes more than state, two schedules
  const s1 = I.njCojSchedule({ line1: 20000, box9a: 1690, incomeTaxedThere: 20000 }, 45000, 43000, 0, J25);
  const s2 = I.njCojSchedule({ line1: 10000, box9a: 45, incomeTaxedThere: 10000 }, 45000, 43000, 0, J25);
  check('04-B Ex9 tax', s1[7], 683); check('04-B Ex9 sched1 line 8', s1[8], 304); check('04-B Ex9 sched1 line 9', s1[9], 304);
  check('04-B Ex9 sched2 line 8', s2[8], 152); check('04-B Ex9 sched2 line 9', s2[9], 45); check('04-B Ex9 line 44', s1[9] + s2[9], 349);
}
{ // Example 10: head of household uses Table B
  const s = I.njCojSchedule({ line1: 12500, box9a: 400, incomeTaxedThere: 12500 }, 38500, 36000, 0, J25);
  check('04-B Ex10 tax', s[7], 560); check('04-B Ex10 line 8', s[8], 182); check('04-B Ex10 line 9', s[9], 182);
}
{ // 04-C derived synthetic case
  const r = I.njPropertyAndCoj({ line29: 250000, line39: 248000, propertyTax: 18000, cojs: [{ line1: 200000, box9a: 11000, incomeTaxedThere: 200000 }] }, J25);
  check('04-C col A line 7', r.columnA.tax, 10800); check('04-C col A line 8', r.columnA.schedules[0][8], 8640);
  check('04-C col B line 7', r.columnB.tax, 11755); check('04-C col B line 8', r.columnB.schedules[0][8], 9404);
  check('04-C WS-I line 4', r.worksheetI[4], 191); check('04-C uses deduction', r.useDeduction, true);
  check('04-C line 41', r.line41, 15000); check('04-C line 42', r.line42, 233000); check('04-C line 43', r.line43, 10800);
  check('04-C line 44', r.line44, 8640); check('04-C line 56', r.line56, 0);
}

// ============================================================ 05 donations (federal)
// "Other itemized (after SALT cap)" is built from NJ withholding (SALT income tax) + mortgage interest;
// income is interest only so no payroll contributions enter SALT and neither spouse works in NY.
function fed05(y, agi, saltPaid, mortgage, gift) {
  return run(y, { spouses: [{ workState: 'none', withheld: { fed: null, ny: 0, nj: saltPaid } }], interest: agi, mortgageInterest: mortgage, donations: gift });
}
const cases05 = [
  ['F-A25', 2025, 150000, 14000, 0, 10000, 118500, 15898, 0],
  ['F-A26', 2026, 150000, 14000, 0, 10000, 115800, 14900, 440],
  ['F-B25', 2025, 300000, 45000, 15000, 10000, 235000, 42094, 2400],
  ['F-B26', 2026, 300000, 45000, 15000, 10000, 236100, 41860, 2040],
  ['F-C25', 2025, 200000, 28000, 0, 10000, 162000, 25468, 1430],
  ['F-C26', 2026, 200000, 28000, 0, 10000, 163000, 25284, 1056],
  // F-D25: research gives 349,562.50 in cents; whole-dollar return rounds half-up to 349,563.
  ['F-D25', 2025, 1200000, 60000, 30000, 10000, 1150000, 349563, 3700],
  // F-D26: research 2/37 gives 350,764.50; SPEC rule 5 mandates the IRS 5.4% worksheet: cut 2,376,
  // TI 1,158,376, tax 350,763.62 -> 350,764 (research: "350,763.62 ... saving $1,400.08" with 5.4%).
  ['F-D26', 2026, 1200000, 60000, 30000, 10000, 1158376, 350764, 1400],
  ['F-FLOOR', 2026, 200000, 40000, 10000, 1000, 150000, null, 0],
  // F-170p-CAP: TI 46,300 is under $100,000, so Form 1040 uses the Tax Table (research: "may differ by a few
  // dollars"): row 46,300-46,350 midpoint 46,325 -> 5,063. Saving 180 holds (table rows differ by 12% x 1,500).
  ['F-170p-CAP', 2026, 80000, 0, 0, 1500, 46300, 5063, 180]
];
for (const [id, y, agi, salt, mort, gift, ti, tax, saving] of cases05) {
  const r = fed05(y, agi, salt, mort, gift);
  check(`05 ${id} TI`, r.values.fed_taxable_income, ti);
  if (tax !== null) check(`05 ${id} tax`, r.values.fed_regular_tax, tax);
  check(`05 ${id} saving vs no gift`, r.values.donation_savings, saving);
  check(`05 ${id} AMT`, r.values.fed_amt, 0);
}
{ // 05 F-D26 itemized figure with the IRS 5.4% worksheet
  const r = fed05(2026, 1200000, 60000, 30000, 10000);
  check('05 F-D26 itemized after section 68 (5.4%)', r.values.fed_itemized_total, 41624);
  check('05 F-B26 floor', fed05(2026, 300000, 45000, 15000, 10000).values.fed_charity_deduction, 8500);
  check('05 F-A26 uses standard + 170(p)', fed05(2026, 150000, 14000, 0, 10000).values.fed_std_deduction, 34200);
}
// 05 NY IT-196 deduction-line tests: change in line 47 from a 10,000 gift (base real estate 20,000)
for (const [id, nyagi, delta] of [['NY-1', 180000, 10000], ['NY-2', 300000, 7500], ['NY-3', 225000, 8750], ['NY-4', 500000, 6250],
  ['NY-5', 700000, 5000], ['NY-6', 1200000, 5000], ['NY-7', 12000000, 2500]]) {
  const base = { fagi: nyagi, nyagi, incomeTaxes: 0, realEstate: 20000, mortgage: 0 };
  const a = I.nyItemized(Object.assign({ gifts: 0 }, base), P[2025].ny).lines[47];
  const b = I.nyItemized(Object.assign({ gifts: 10000 }, base), P[2025].ny).lines[47];
  check(`05 ${id} line 47 delta`, b - a, delta);
}
{ // 05 NY-8: NY itemizes while federal takes the standard deduction
  const r = run(2025, { spouses: [{ workState: 'NY', salary: 100000 }], propertyTax: 12000, mortgageInterest: 8000 });
  check('05 NY-8 federal standard', r.values.fed_itemizes, false);
  check('05 NY-8 NY itemizes', r.values.ny_itemizes, true);
  check('05 NY-8 NY deduction', r.values.ny_deduction, 20000);
}
{ // 05 NJ-1: donation leaves NJ taxable income unchanged
  for (const y of [2025, 2026]) {
    const a = run(y, { spouses: [{ workState: 'NJ', salary: 150000 }], donations: 0 });
    const b = run(y, { spouses: [{ workState: 'NJ', salary: 150000 }], donations: 20000 });
    check(`05 NJ-1 ${y} NJ taxable unchanged`, b.values.nj_taxable_income, a.values.nj_taxable_income);
    check(`05 NJ-1 ${y} NJ tax unchanged`, b.values.nj_total_tax, a.values.nj_total_tax);
  }
}

// ============================================================ 06 official-verdict rows
// 06 B6/B7: S-scenario lines where the research states the official (table/worksheet) value.
{
  const s01 = run(2025, { spouses: [{ workState: 'NY', salary: 40000 }] });
  checkVals('06 S01 2025', s01, { fed_taxable_income: 8500, fed_regular_tax: 853, ny_taxable_income: 23950, ny_tax_before_credits: 996, nj_taxable_income: 38000, nj_tax_before_credits: 595, nj_coj_credit: 595 });
  const s01b = run(2026, { spouses: [{ workState: 'NY', salary: 40000 }] });
  checkVals('06 S01 2026', s01b, { fed_taxable_income: 7800, fed_regular_tax: 783 });
  const s02 = run(2025, { spouses: [{ workState: 'NY', salary: 60000 }], dependents: kids(3) });
  checkVals('06 S02 2025', s02, { fed_regular_tax: 2946, fed_ctc_nonrefundable: 2200, ny_taxable_income: 42950, ny_tax_before_credits: 2031, nj_taxable_income: 56500, nj_tax_before_credits: 965 });
  const s03 = run(2025, { spouses: [{ workState: 'NY', salary: 65000 }, { workState: 'NJ', salary: 35000 }] });
  checkVals('06 S03 2025', s03, { fed_regular_tax: 7746, ny_taxable_income: 83950, ny_tax_before_credits: 4285, ny_income_pct: 0.65, ny_tax: 2785, nj_taxable_income: 98000, nj_tax_before_credits: 2641, nj_coj_credit: 1717 });
  const s04 = run(2025, { spouses: [{ workState: 'NY', salary: 120000 }] });
  checkVals('06 S04 2025', s04, { fed_taxable_income: 88500, fed_regular_tax: 10146 });
  const s05 = run(2025, { spouses: [{ workState: 'NY', salary: 75000 }, { workState: 'NY', salary: 75000 }], dependents: kids(6, 9), donations: 1000 });
  checkVals('06 S05 2025', s05, { ny_taxable_income: 131950, ny_tax_before_credits: 7206, fed_regular_tax: 15898 });
  // 06 B6 worked check: $200k NY only, 2 kids, 2025: IT-203 worksheet 2 = 10,730.58 -> 10,731
  const s06 = run(2025, { spouses: [{ workState: 'NY', salary: 200000 }], dependents: kids(8, 5) });
  checkVals('06 S06 2025', s06, { ny_taxable_income: 181950, ny_tax_before_credits: 10731, fed_regular_tax: 26898, fed_ctc_nonrefundable: 4400,
    ss_a: 10918, medicare_a: 2900, nj_taxable_income: 195000, nj_tax_before_credits: 8379, nj_coj_credit: 8379 });
  const s06b = run(2026, { spouses: [{ workState: 'NY', salary: 200000 }], dependents: kids(8, 5) });
  checkVals('06 S06 2026', s06b, { fed_regular_tax: 26340, fed_ctc_nonrefundable: 4400, ss_a: 11439, nj_tax_before_credits: 8379 });
  // 06 S07 2025 (OTS): NY base 14,517, pct 0.6923, allocated 10,050; NJ 12,201; COJ 8,446.85 -> 8,447
  const s07 = run(2025, { spouses: [{ workState: 'NY', salary: 180000 }, { workState: 'NJ', salary: 80000 }], dependents: kids(8, 5), donations: 5000 });
  checkVals('06 S07 2025', s07, { fed_regular_tax: 40534, fed_ctc_nonrefundable: 4400, fed_addl_medicare: 90, ny_tax_before_credits: 14517,
    ny_income_pct: 0.6923, ny_tax: 10050, nj_taxable_income: 255000, nj_tax_before_credits: 12201, nj_coj_credit: 8447 });
}
// GIT-3W Example 6 is covered in the 04-B block above.

// ============================================================ 07 investment income
{ // (a) wages 150,000 NY + QD 10,000 + LTCG 20,000
  const mk = y => run(y, { spouses: [{ workState: 'NY', salary: 150000 }], ordDividends: 10000, qualDividends: 10000, ltGains: 20000 });
  const a25 = mk(2025), a26 = mk(2026);
  checkVals('07-a 2025', a25, { fed_agi: 180000, fed_taxable_income: 148500, fed_regular_tax: 20398, fed_amt: 0, fed_niit: 0,
    ny_taxable_income: 163950, ny_tax_before_credits: 9328, ny_income_pct: 0.8333, ny_tax: 7773,
    nj_tax_before_credits: 7296, nj_coj_credit: 6080, nj_total_tax: 1216 });
  const q = a25.detail.federal.qdcgt, T = a25.detail.federal.form6251;
  check('07-a 2025 QDCGT L18', q[18], 4500); check('07-a 2025 QDCGT L22', q[22], 15898); check('07-a 2025 QDCGT L24', I.roundHalfUp(q[24]), 22498);
  check('07-a 2025 6251 L4', T[4], 180000); check('07-a 2025 6251 L6', T[6], 43000); check('07-a 2025 6251 L18', T.partIII[18], 3380);
  check('07-a 2025 6251 L38', T.partIII[38], 7880); check('07-a 2025 6251 L39', T.partIII[39], 11180); check('07-a 2025 6251 L40', T.partIII[40], 7880);
  checkVals('07-a 2026', a26, { fed_taxable_income: 147800, fed_regular_tax: 19840, fed_amt: 0, ny_tax_before_credits: 9163, ny_tax: 7636,
    nj_coj_credit: 6080, nj_total_tax: 1216 });
  const T6 = a26.detail.federal.form6251;
  check('07-a 2026 6251 L6', T6[6], 39800); check('07-a 2026 6251 L18', T6.partIII[18], 2548); check('07-a 2026 6251 L40', T6.partIII[40], 7048);
  // baseline without investment income: NY 7,316
  const base = run(2025, { spouses: [{ workState: 'NY', salary: 150000 }] });
  check('07-a baseline NY 2025', base.values.ny_tax, 7316);
  check('07-a baseline NJ line 43 2025', base.values.nj_tax_before_credits, 5402);
  check('07-a baseline NJ due 2025', base.values.nj_total_tax, 0);
  check('07-a baseline NY 2026', run(2026, { spouses: [{ workState: 'NY', salary: 150000 }] }).values.ny_tax, 7182);
}
{ // (b) wages 110,000 NY + QD 20,000
  const mk = y => run(y, { spouses: [{ workState: 'NY', salary: 110000 }], ordDividends: 20000, qualDividends: 20000 });
  const b25 = mk(2025), b26 = mk(2026);
  checkVals('07-b 2025', b25, { fed_taxable_income: 98500, fed_regular_tax: 9216, fed_amt: 0, fed_niit: 0, ny_tax_before_credits: 6083,
    ny_income_pct: 0.8462, ny_tax: 5147, nj_tax_before_credits: 4297, nj_coj_credit: 3636, nj_total_tax: 661 });
  check('07-b 2025 QDCGT L9', b25.detail.federal.qdcgt[9], 18200); check('07-b 2025 QDCGT L22', b25.detail.federal.qdcgt[22], 8946);
  check('07-b 2025 QDCGT L24', b25.detail.federal.qdcgt[24], 11504);
  checkVals('07-b 2026', b26, { fed_taxable_income: 97800, fed_regular_tax: 8843, fed_amt: 0, ny_tax_before_credits: 5969, ny_tax: 5051,
    nj_coj_credit: 3636, nj_total_tax: 661 });
  check('07-b 2026 QDCGT L22', b26.detail.federal.qdcgt[22], 8843); check('07-b 2026 QDCGT L24', b26.detail.federal.qdcgt[24], 11243);
}
{ // (c) wages 400,000 NY + LTCG 100,000, itemizing; state+local income taxes stipulated 38,000 (incl. payroll contributions)
  for (const [y, contribs, ti, tax, l6, l40] of [[2025, 385.73, 455000, 85894, 356000, 81898], [2026, 443.11, 457500, 85996, 355300, 81594]]) {
    const r = run(y, { spouses: [{ workState: 'NY', salary: 400000, withheld: { fed: null, ny: Math.round((38000 - contribs) * 100) / 100, nj: 0 } }],
      ltGains: 100000, donations: 7000, options: { ny2026CharityUsesFederalFloor: true } });
    checkVals(`07-c ${y}`, r, { fed_agi: 500000, fed_salt_deduction: 38000, fed_itemizes: true, fed_taxable_income: ti, fed_regular_tax: tax,
      fed_amt: 0, fed_niit: 3511, fed_addl_medicare: 1350, ny_tax_before_credits: 33150, ny_income_pct: 0.8, ny_tax: 26520,
      nj_tax_before_credits: 27680, nj_coj_credit: 22144, nj_total_tax: 5536 });
    check(`07-c ${y} 8960 line 9b`, r.detail.federal.form8960['9b'], 7600);
    check(`07-c ${y} 6251 L6`, r.detail.federal.form6251[6], l6);
    check(`07-c ${y} 6251 L40`, r.detail.federal.form6251.partIII[40], l40);
    const none = run(y, { spouses: [{ workState: 'NY', salary: 400000, withheld: { fed: null, ny: Math.round((38000 - contribs) * 100) / 100, nj: 0 } }],
      ltGains: 100000, donations: 7000, options: { ny2026CharityUsesFederalFloor: true, niitStateTaxAllocation: 'none' } });
    check(`07-c ${y} NIIT without 9b`, none.values.fed_niit, 3800);
  }
}
// 07 (d) net capital loss: out of scope (SPEC: gains only, inputs cannot be negative).

// ============================================================ 08 childcare
{ // Example 1 / T1
  const mk = y => run(y, { spouses: [{ workState: 'NY', salary: 70000 }, { workState: 'NJ', salary: 30000 }], dependents: kids(3), childcare: 10000 });
  const e25 = mk(2025), e26 = mk(2026);
  checkVals('08-Ex1 2025', e25, { fed_care_credit: 600, ny_tax_before_credits: 4230, ny_base_tax: 3870, ny_income_pct: 0.7, ny_tax: 2709,
    nj_taxable_income: 96500, nj_care_credit: 120 });
  check('08-Ex1 2025 IT-216 line 14', e25.detail.ny.it216[14], 360);
  checkVals('08-Ex1 2026', e26, { fed_care_credit: 1050, ny_base_tax: 4147, ny_tax: 2903, nj_taxable_income: 96500, nj_care_credit: 210 });
  check('08-Ex1 2026 NY credit', e26.detail.ny.lines[41], 0);
}
{ // Example 2 / T2
  const mk = y => run(y, { spouses: [{ workState: 'NY', salary: 120000 }, { workState: 'NJ', salary: 60000 }], dependents: kids(4, 8), childcare: 15000 });
  const e25 = mk(2025), e26 = mk(2026);
  checkVals('08-Ex2 2025', e25, { fed_care_credit: 1200, nj_taxable_income: 175000, nj_care_credit: 0 });
  check('08-Ex2 2025 IT-216 line 14', e25.detail.ny.it216[14], 240);
  checkVals('08-Ex2 2026', e26, { fed_care_credit: 1620, nj_care_credit: 0 });
  check('08-Ex2 2026 NY credit', e26.detail.ny.lines[41], 0);
}
{ // Example 3 / T3: dependent care FSA
  for (const [y, fsa, agi, fedc, nyc] of [[2025, 5000, 195000, 200, 40], [2026, 7500, 192500, 0, 0]]) {
    const r = run(y, { spouses: [{ workState: 'NY', salary: 150000 }, { workState: 'NJ', salary: 50000 }], dependents: kids(4, 8), childcare: 20000,
      dcfsa: { amount: fsa, spouse: 0 } });
    checkVals(`08-Ex3 ${y}`, r, { fed_agi: agi, fed_care_credit: fedc, nj_care_credit: 0, nj_wages_a: 150000, fed_wages_a: 150000 - fsa });
    check(`08-Ex3 ${y} NY line 41`, r.detail.ny.lines[41], nyc);
    check(`08-Ex3 ${y} SS wages A`, r.detail.wages[0].ssMedicareWages, 150000 - fsa);
  }
}
// T4 / T5 rate boundaries (applicable percentage x base)
for (const [agi, base, credit] of [[43000, 6000, 2160], [43001, 6000, 2100], [150000, 6000, 2100], [150001, 6000, 2040], [206000, 6000, 1260], [206001, 6000, 1200]])
  check(`08-T4 2026 AGI ${agi}`, I.roundHalfUp(base * I.careRatePoints(agi, P[2026].fed.care) / 100), credit);
for (const [agi, credit] of [[15000, 1050], [15001, 1020], [43000, 630], [43001, 600]])
  check(`08-T5 2025 AGI ${agi}`, I.roundHalfUp(3000 * I.careRatePoints(agi, P[2025].fed.care) / 100), credit);
{ // T6: lower earner 2,500, 1 child, expenses 5,000, AGI 60,000
  for (const [y, fedc, njc] of [[2025, 500, 200], [2026, 875, 350]]) {
    const r = run(y, { spouses: [{ workState: 'NY', salary: 57500 }, { workState: 'NJ', salary: 2500 }], dependents: kids(7), childcare: 5000 });
    checkVals(`08-T6 ${y}`, r, { fed_agi: 60000, fed_care_credit: fedc, nj_taxable_income: 56500, nj_care_credit: njc });
  }
}
// T7 NJ tier edges with federal credit 1,000
for (const [l42, c] of [[30000, 500], [30001, 400], [150000, 100], [150001, 0]])
  check(`08-T7 NJ line 42 ${l42}`, I.roundHalfUp(I.tierLookup(l42, P[2025].nj.careTiers, 'pct') * 1000), c);
{ // T8: one spouse no earned income
  for (const y of [2025, 2026]) {
    const r = run(y, { spouses: [{ workState: 'NY', salary: 80000 }], dependents: kids(5), childcare: 5000 });
    checkVals(`08-T8 ${y}`, r, { fed_care_credit: 0, nj_care_credit: 0 });
    check(`08-T8 ${y} NY line 41`, r.detail.ny.lines[41], 0);
  }
}
// T9 (child turning 13 mid-year) is out of scope (age is an input at Dec 31). T10 = 01-C4 above.

// ============================================================ 09 EIC, IT-216, IT-215, Form 2441 Part III
// 09 TEST CASES: EIC table lookups (MFJ, amount = worksheet lookup amount)
for (const [y, n, amt, credit] of [
  [2025, 0, 10000, 649], [2025, 1, 12740, 4328], [2025, 2, 30480, 7152], [2025, 3, 45025, 4981],
  [2025, 1, 57552, 0], [2025, 2, 64410, 3], [2025, 3, 68674, 3], [2025, 3, 68675, 0], [2025, 0, 26205, 1],
  [2026, 0, 10000, 664], [2026, 1, 13030, 4427], [2026, 2, 31170, 7316], [2026, 3, 45025, 5311],
  [2026, 1, 58855, 1], [2026, 2, 65870, 5], [2026, 3, 70243, 5], [2026, 2, 65899, 0]])
  check(`09 EIC table ${y} ${n} kids ${amt}`, I.eicTable(amt, n, P[y].fed.eic), credit);
// 09 Worksheet A combination: 2 children, earned 40,000, AGI 41,000
check('09 WS-A 2025 line 2', I.eicWorksheetA(40000, 41000, 2, P[2025].fed.eic)[2], 5140);
check('09 WS-A 2025 line 5', I.eicWorksheetA(40000, 41000, 2, P[2025].fed.eic)[5], 4929);
check('09 WS-A 2025 EIC', I.eicWorksheetA(40000, 41000, 2, P[2025].fed.eic)[6], 4929);
check('09 WS-A 2026 line 2', I.eicWorksheetA(40000, 41000, 2, P[2026].fed.eic)[2], 5449);
check('09 WS-A 2026 EIC', I.eicWorksheetA(40000, 41000, 2, P[2026].fed.eic)[6], 5238);
{ // same household end to end: one NY earner 40,000, interest 1,000, 2 children
  for (const [y, eic] of [[2025, 4929], [2026, 5238]]) {
    const r = run(y, { spouses: [{ workState: 'NY', salary: 40000 }], interest: 1000, dependents: kids(4, 9) });
    checkVals(`09 WS-A e2e ${y}`, r, { fed_agi: 41000, fed_eitc: eic, nj_eitc: I.roundHalfUp(0.4 * eic) });
  }
  const r = run(2025, { spouses: [{ workState: 'NY', salary: 40000 }], interest: 1000, dependents: kids(4, 9) });
  check('09 IT-215 2025 line 12 = 0.30 x 4,929', r.detail.ny.it215[12], 1479);
  check('09 NJ EITC 2025 40% of 4,929 = 1,971.60', r.values.nj_eitc, 1972);
}
// Worksheet A line 4/5 branches: AGI equal to earned, and AGI under the threshold, use line 2 only
check('09 WS-A AGI = earned skips line 5', I.eicWorksheetA(50000, 50000, 1, P[2025].fed.eic)[5], undefined);
check('09 WS-A AGI under threshold skips line 5', I.eicWorksheetA(20000, 30000, 1, P[2025].fed.eic)[6], I.eicTable(20000, 1, P[2025].fed.eic));
// 09 sec 1c qualifying child: under 19, or a student under 24
{
  const k = deps => run(2025, { spouses: [{ workState: 'NJ', salary: 20000 }], dependents: deps }).detail.federal.eic.kids;
  check('09 EIC child age 18', k([{ age: 18, student: false }]), 1);
  check('09 EIC child age 19 not student', k([{ age: 19, student: false }]), 0);
  check('09 EIC child age 21 student', k([{ age: 21, student: true }]), 1);
}
// 09 sec 6: no-child federal EIC at its maximum. NJ EITC = 40% (spec "New Jersey resident rules"): 259.60 -> 260, 265.60 -> 266
// (equal to the old flat amounts only because the federal EIC is at its maximum; see A6-2 below).
for (const [y, fedE, nj] of [[2025, 649, 260], [2026, 664, 266]]) {
  const r = run(y, { spouses: [{ workState: 'NJ', salary: 15000 }] });
  checkVals(`09 no-child EIC ${y}`, r, { fed_eitc: fedE, nj_eitc: nj });
  check(`09 no-child EIC ${y} no age warning`, r.warnings.some(w => /age test/.test(w)), false);
}
// 09 sec 3 household credit table 2 spot checks (FAGI "over / but not over")
for (const [fagi, size, cr] of [[5000, 2, 105], [5001, 2, 90], [20000, 4, 105], [20001, 4, 90], [32000, 4, 35], [32001, 4, 0], [0, 9, 210], [27000, 10, 85]])
  check(`09 household credit FAGI ${fagi} size ${size}`, I.nyHouseholdCredit(fagi, size, P[2025].ny), cr);

// 09 TEST CASES: IT-216 (2025), MFJ, full-year nonresident (FAGI = NYAGI)
// Case B correction: file 09 prints "L13 1.025 (52,000-52,200)" -> 615, but its own verbatim table
// (oracle-data/it216-2025.json, IT-216-I p.7) has 52,000-52,200 = 1.037 and 52,200-52,400 = 1.025.
// NYAGI 52,100 is therefore 600 x 1.037 = 622.2 -> 622. B2 keeps 615 at NYAGI 52,300 (the 1.025 band).
for (const [id, spouses, deps, care, fsa, l14] of [
  ['A', [['NY', 60000], ['NJ', 40000]], kids(3, 5), 10000, 0, 720],
  ['B', [['NY', 30000], ['NJ', 22100]], kids(4), 4000, 0, 622],
  ['B2', [['NY', 30000], ['NJ', 22300]], kids(4), 4000, 0, 615],
  ['C', [['NY', 100000], ['NY', 100000]], kids(2, 4, 6), 9000, 0, 300],
  ['D', [['NY', 85000], ['NJ', 60000]], kids(3, 5), 12000, 5000, 120]]) {
  const r = run(2025, { spouses: spouses.map(([w, s]) => ({ workState: w, salary: s })), dependents: deps, childcare: care,
    dcfsa: { amount: fsa, spouse: 0 } });
  check(`09 IT-216 ${id} line 14`, r.detail.ny.it216[14], l14);
  check(`09 IT-216 ${id} IT-203 line 41`, r.detail.ny.lines[41], l14);
  if (id === 'D') {
    const w = r.detail.ny.it216.worksheet1;
    checkVals('09 IT-216 D', r, { fed_agi: 140000 });
    [[7, 5000], [10, 5000], [11, 5000], [12, 6000], [13, 5000], [14, 1000], [15, 7000], [16, 1000]].forEach(([l, v]) => check(`09 IT-216 D WS1 line ${l}`, w[l], v));
    check('09 IT-216 D line 5', r.detail.ny.it216[5], 1000); check('09 IT-216 D line 11', r.detail.ny.it216[11], 200);
    check('09 IT-216 D line 13', r.detail.ny.it216[13], 0.6);
    // 09 Form 2441 Part III case 1 (same household)
    const p = r.detail.federal.form2441PartIII;
    [[12, 5000], [15, 5000], [16, 12000], [17, 5000], [18, 80000], [19, 60000], [20, 5000], [21, 5000], [22, 0], [23, 5000],
     [24, 0], [25, 5000], [26, 0], [27, 6000], [28, 5000], [29, 1000], [30, 7000], [31, 1000]].forEach(([l, v]) => check(`09 2441-III case 1 line ${l}`, p[l], v));
    check('09 2441 case 1 Part II line 3', r.detail.federal.form2441[3], 1000);
    check('09 2441 case 1 line 8', r.detail.federal.form2441[8], 0.2);
    check('09 2441 case 1 credit', r.values.fed_care_credit, 200);
  }
}
{ // 09 Form 2441 Part III case 2 (2025): box 10 5,000, expenses 3,000, 1 child.
  // spec "Validation and clamps" check 11 overrides file 09's line 14 = 0: the 2,000 above expenses is forfeited (line 14),
  // so line 15/23 = 3,000 and line 26 = 0 (file 09 had 23 = 5,000, 26 = 2,000, fed_wages 142,000 / A 82,000).
  const r = run(2025, { spouses: [{ workState: 'NJ', salary: 85000 }, { workState: 'NJ', salary: 60000 }], dependents: kids(4), childcare: 3000,
    dcfsa: { amount: 5000, spouse: 0 } });
  const p = r.detail.federal.form2441PartIII;
  [[14, 2000], [15, 3000], [17, 3000], [20, 3000], [25, 3000], [23, 3000], [26, 0], [27, 3000], [28, 3000], [29, 0]].forEach(([l, v]) => check(`09 2441-III case 2 line ${l}`, p[l], v));
  checkVals('09 2441-III case 2', r, { fed_wages: 140000, fed_wages_a: 80000, fed_care_credit: 0 });
  check('09 2441-III case 2 SS wages unchanged', r.detail.wages[0].ssMedicareWages, 80000);
  check('09 2441-III case 2 forfeit warning', r.warnings.includes('Dependent care FSA above your childcare costs is treated as forfeited'), true);
}
{ // 09 Form 2441 Part III case 3 (2026): box 10 7,500, expenses 12,000, 2 children
  const r = run(2026, { spouses: [{ workState: 'NJ', salary: 87500 }, { workState: 'NJ', salary: 60000 }], dependents: kids(4, 8), childcare: 12000,
    dcfsa: { amount: 7500, spouse: 0 } });
  const p = r.detail.federal.form2441PartIII;
  [[20, 7500], [21, 7500], [25, 7500], [26, 0], [27, 6000], [28, 7500], [29, -1500]].forEach(([l, v]) => check(`09 2441-III case 3 line ${l}`, p[l], v));
  check('09 2441-III case 3 no credit', r.values.fed_care_credit, 0);
  // spec "Validation and clamps" check 2: 8,000 is clamped to the 7,500 limit with a warning (wages unchanged vs 7,500)
  const r8 = run(2026, { spouses: [{ workState: 'NJ', salary: 87500 }, { workState: 'NJ', salary: 60000 }], dependents: kids(4, 8), childcare: 12000,
    dcfsa: { amount: 8000, spouse: 0 } });
  check('09 FSA 8,000 clamped: box 12', r8.detail.federal.form2441PartIII[12], 7500);
  check('09 FSA 8,000 clamped: fed wages', r8.values.fed_wages, r.values.fed_wages);
  check('09 FSA 8,000 clamped: warning', r8.warnings.some(w => /clamped to the limit/.test(w)), true);
}

// Exhaustive: engine EIC table vs every MFJ cell of the parsed 2025 and 2026 EIC Tables (09 sec 1b)
for (const y of [2025, 2026]) {
  const oracle = require(`./oracle-data/eic-${y}.json`);
  const E = P[y].fed.eic;
  let cells = 0, bad = 0;
  const eq = (amt, n, want) => { cells++; const got = I.eicTable(amt, n, E); if (got !== want) { bad++; if (bad <= 5) check(`09 EIC oracle ${y} ${n} kids ${amt}`, got, want); } };
  for (const row of oracle.rows) {
    row.mfj.forEach((cell, n) => {
      if (typeof cell === 'object') {
        eq(row.at_least, n, cell.credit_below_split); eq(cell.split_at - 1, n, cell.credit_below_split);
        eq(cell.split_at, n, cell.credit_at_or_above_split); eq(row.less_than - 1, n, cell.credit_at_or_above_split);
      } else { eq(row.at_least, n, cell); eq(row.less_than - 1, n, cell); }
    });
  }
  const last = oracle.rows[oracle.rows.length - 1].less_than;
  for (let n = 0; n < 4; n++) { eq(0, n, 0); eq(last, n, 0); }
  check(`09 EIC oracle ${y}: ${cells} MFJ lookups (${oracle.rows.length} rows x 4 columns), mismatches`, bad, 0);
}

// Exhaustive: IT-216 line 10 and limitation tables vs tests/oracle-data/it216-2025.json, at both band edges
{
  const T = require('./oracle-data/it216-2025.json');
  const C = P[2025].ny.care;
  for (const [name, table, fn] of [['line 10', T.line10_table, x => I.nyCareLine10(x, C)], ['line 13', T.limitation_table, x => I.nyCareDecimal(x, C)]]) {
    let n = 0, bad = 0;
    for (const r of table) {
      const want = Number(r.decimal);
      const pts = [];
      if (r.over === null) pts.push(-5000, 0, r.not_over); else pts.push(r.over + 1, r.over + 0.01);
      if (r.not_over !== null) pts.push(r.not_over); else pts.push(r.over + 1e7);
      for (const x of pts) { n++; const got = fn(x); if (got !== want) { bad++; if (bad <= 5) check(`09 IT-216 ${name} at ${x}`, got, want); } }
    }
    check(`09 IT-216 ${name} table: ${table.length} bands, ${n} edge lookups, mismatches`, bad, 0);
  }
}

// ============================================================ rounding, dependent care FSA, reporting (A4)
{ // item 1: Schedule A line 5a rounds NY + NJ withholding (+ contributions) once; *_withheld round each sum
  const r = run(2025, { spouses: [{ workState: 'none', withheld: { fed: null, ny: 1000.3, nj: null } }, { workState: 'none', withheld: { fed: null, ny: null, nj: 500.3 } }],
    interest: 100000 });
  check('A4-1 Schedule A line 5a = round(1,000.30 + 500.30)', r.detail.federal.scheduleA['5a'], 1501);
  checkVals('A4-1 withheld', r, { ny_withheld: 0, nj_withheld: 500 });
  check('A4-1 nj_balance = tax - reported withheld', r.values.nj_balance, r.values.nj_total_tax - 500);
  const w = run(2025, { spouses: [{ workState: 'NY', salary: 80000, withheld: { fed: 4000.4, ny: 2000.3, nj: 100.3 } }, { workState: 'NJ', salary: 50000, withheld: { fed: 3000.4, ny: 0.3, nj: 900.3 } }] });
  checkVals('A4-1 withheld sums', w, { fed_withheld: 7001, ny_withheld: 2001, nj_withheld: 1001 });
  check('A4-1 ny_balance', w.values.ny_balance, w.values.ny_tax - 2001);
  check('A4-1 fed_balance', w.values.fed_balance, w.values.fed_total_tax - 7001 - w.values.fed_addl_medicare_withheld);
}
{ // item 1: NJ line 19, investment_income, gross_income round the raw total
  const r = run(2025, { spouses: [{ workState: 'NJ', salary: 50000.3 }, { workState: 'NJ', salary: 40000.3 }], interest: 0.4, ordDividends: 0.4, stGains: 100.4, ltGains: 100.4 });
  check('A4-1 NJ line 19 = round(100.40 + 100.40)', r.detail.nj.lines[19], 201);
  check('A4-1 federal Schedule D lines stay per line', r.detail.federal.line7, 200);
  // spec "Outputs": per-spouse display keys are each round(own raw); form lines round the raw total.
  checkVals('A4-1 totals', r, { investment_income: 202, gross_income: 90202, nj_wages_a: 50000, nj_wages_b: 40000, fed_wages: 90001, fed_wages_a: 50000, fed_wages_b: 40000 });
  check('A5 NJ line 15 = round(50,000.30 + 40,000.30)', r.detail.nj.lines[15], 90001);
}

// ============================================================ wage lines round raw sums, spouse swap (A5)
{ // items 1-2: form lines round the raw sum; display keys round each spouse's own raw amount
  const r = run(2025, { spouses: [{ workState: 'NY', salary: 10000.6 }, { workState: 'NY', salary: 10000.6 }] });
  checkVals('A5 both NY .60', r, { fed_wages: 20001, fed_wages_a: 10001, fed_wages_b: 10001, ny_source_wages_a: 10001, ny_source_wages_b: 10001,
    ny_source_income: 20001, ny_income_pct: 1, nj_wages_a: 10001, nj_wages_b: 10001, nj_income_taxed_by_ny: 20001 });
  check('A5 both NY .60 NJ line 15', r.detail.nj.lines[15], 20001);
  const t = run(2025, { spouses: [{ workState: 'NY', salary: 10000.3 }, { workState: 'NY', salary: 10000.3 }] });
  checkVals('A5 both NY .30 (display may differ from the line by $1)', t, { fed_wages: 20001, fed_wages_a: 10000, fed_wages_b: 10000,
    ny_source_wages_a: 10000, ny_source_wages_b: 10000, ny_source_income: 20001, ny_income_pct: 1, nj_wages_a: 10000, nj_wages_b: 10000,
    nj_income_taxed_by_ny: 20001 });
  const m = run(2025, { spouses: [{ workState: 'NY', salary: 10000.6 }, { workState: 'NJ', salary: 10000.6 }] });
  checkVals('A5 mixed', m, { fed_wages: 20001, fed_wages_a: 10001, fed_wages_b: 10001, ny_source_wages_a: 10001, ny_source_wages_b: 0,
    ny_source_income: 10001, nj_income_taxed_by_ny: 10001 });
  check('A5 mixed NJ line 15', m.detail.nj.lines[15], 20001);
  const mb = run(2025, { spouses: [{ workState: 'NJ', salary: 10000.6 }, { workState: 'NY', salary: 10000.6 }] });
  checkVals('A5 mixed swapped', mb, { ny_source_wages_a: 0, ny_source_wages_b: 10001, ny_source_income: 10001, nj_income_taxed_by_ny: 10001 });
}
{ // item 1: NJ-COJ line 1 = min(IT-203 NY column, round(raw NJ wages of the NY workers))
  const r = run(2025, { spouses: [{ workState: 'NY', salary: 60000, healthPremiums: 5000.5 }, { workState: 'NJ', salary: 40000.4 }] });
  checkVals('A5 COJ line 1', r, { fed_wages: 95000, fed_wages_a: 55000, ny_source_income: 55000, nj_wages_a: 60000, nj_wages_b: 40000,
    nj_income_taxed_by_ny: 55000 });
  check('A5 COJ NJ line 15 = round(60,000 + 40,000.40)', r.detail.nj.lines[15], 100000);
}
{ // item 3: swapping spouses (and dcfsa.spouse) leaves every household value identical; _a/_b pairs swap
  let seed = 20261209;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const money = max => Math.round(rnd() * max * 100) / 100;
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const maybe = (p, f) => (rnd() < p ? f() : null);
  const spouse = () => ({ workState: pick(['NY', 'NY', 'NJ', 'NJ', 'none']), salary: money(pick([30000, 120000, 400000])),
    k401: money(25000), healthPremiums: money(8000),
    withheld: { fed: maybe(0.5, () => money(40000)), ny: maybe(0.5, () => money(15000)), nj: maybe(0.5, () => money(10000)) } });
  const SWAPPED = /_(a|b)$/;
  let mismatches = 0, households = 0;
  for (let n = 0; n < 400; n++) {
    const year = pick([2025, 2026]);
    const ordDividends = money(20000);
    const input = {
      year, spouses: [spouse(), spouse()], dcfsa: { amount: rnd() < 0.4 ? money(8000) : 0, spouse: pick([0, 1]) },
      dependents: Array.from({ length: pick([0, 0, 1, 2, 3]) }, () => ({ age: Math.floor(rnd() * 24), student: rnd() < 0.3 })),
      childcare: money(15000), interest: money(10000), ordDividends, qualDividends: money(ordDividends),
      stGains: money(15000), ltGains: money(60000), donations: money(30000), propertyTax: money(25000), mortgageInterest: money(40000),
      options: { ny2026CharityUsesFederalFloor: true, niitStateTaxAllocation: 'prorate' }
    };
    const swapped = JSON.parse(JSON.stringify(input));
    swapped.spouses.reverse();
    swapped.dcfsa.spouse = 1 - input.dcfsa.spouse;
    const a = E.computeTaxes(input).values, b = E.computeTaxes(swapped).values;
    households++;
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const k of keys) {
      const other = SWAPPED.test(k) ? k.replace(SWAPPED, (_, s) => (s === 'a' ? '_b' : '_a')) : k;
      if (a[k] !== b[other]) {
        if (mismatches++ < 10) failures.push({ name: `A5 swap household ${n} (${year}) ${k} vs swapped ${other}`, actual: b[other], expected: a[k] });
      }
    }
  }
  check(`A5 spouse swap: ${households} households, mismatching keys`, mismatches, 0);
}
{ // item 5: FSA with no child under 13 is entirely forfeited; still reduces box 1 and SS / Medicare wages
  const r = run(2025, { spouses: [{ workState: 'NJ', salary: 85000 }], dcfsa: { amount: 5000, spouse: 0 } });
  const p = r.detail.federal.form2441PartIII;
  [[12, 5000], [14, 5000], [15, 0], [26, 0]].forEach(([l, v]) => check(`A4-5 no child line ${l}`, p[l], v));
  checkVals('A4-5 no child', r, { fed_wages: 80000, fed_wages_a: 80000 });
  check('A4-5 no child SS wages', r.detail.wages[0].ssMedicareWages, 80000);
  check('A4-5 no child warning', r.warnings.includes('Dependent care FSA above your childcare costs is treated as forfeited'), true);
}
{ // items 6 and 7: line 26 from the earned-income limit goes to the FSA spouse (and NY source); 2441 earned
  // income: Part III lines 18-19 use box 1; Part II lines 4-5 include line 1e (spec "Federal rules"; 95,000
  // under the older rule without it); IT-216 earned income includes it.
  const r = run(2025, { spouses: [{ workState: 'NY', salary: 100000 }, { workState: 'NJ', salary: 3000 }], dependents: kids(4), childcare: 10000,
    dcfsa: { amount: 5000, spouse: 0 } });
  const p = r.detail.federal.form2441PartIII;
  [[14, 0], [17, 5000], [18, 95000], [19, 3000], [20, 3000], [25, 3000], [26, 2000]].forEach(([l, v]) => check(`A4-6 line ${l}`, p[l], v));
  checkVals('A4-6', r, { fed_wages: 100000, fed_wages_a: 97000, fed_wages_b: 3000, ny_source_wages_a: 97000, ny_source_income: 97000 });
  check('A6-3 Form 2441 line 4 (box 1 95,000 + line 26 2,000)', r.detail.federal.form2441[4], 97000);
  check('A4-7 Form 2441 line 5', r.detail.federal.form2441[5], 3000);
  check('A4-7 IT-216 line 6 (incl. line 1e)', r.detail.ny.it216[6], 97000);}
{ // item 8: clamp order health premiums, then dependent care FSA, then 401(k)
  const a = run(2025, { spouses: [{ workState: 'NJ', salary: 10000, k401: 6000, healthPremiums: 3000 }], dcfsa: { amount: 4000, spouse: 0 },
    dependents: kids(3), childcare: 10000 });
  const wa = a.detail.wages[0];
  check('A4-8 excess 3,000: health cut to 0 (SS wages = 10,000 - 0 - 4,000)', wa.ssMedicareWages, 6000);
  check('A4-8 excess 3,000: 401(k) kept (NJ wages = 10,000 - 6,000)', wa.njWages, 4000);
  check('A4-8 excess 3,000: box 1', wa.box1, 0);
  const b = run(2025, { spouses: [{ workState: 'NJ', salary: 5000, k401: 6000, healthPremiums: 3000 }], dcfsa: { amount: 4000, spouse: 0 },
    dependents: kids(3), childcare: 10000 });
  const wb = b.detail.wages[0];
  check('A4-8 excess 8,000: FSA cut to 0 (SS wages = salary)', wb.ssMedicareWages, 5000);
  check('A4-8 excess 8,000: 401(k) cut to 5,000', wb.njWages, 0);
  check('A4-8 excess 8,000: no FSA left', b.detail.federal.form2441PartIII, null);
  check('A4-8 warning', b.warnings.some(w => /exceed salary/.test(w)), true);
}
{ // item 9 (spec "Outputs"): fed_charity_deduction is the amount actually deducted
  const s25 = run(2025, { spouses: [{ workState: 'NJ', salary: 100000 }], donations: 1000 });
  checkVals('A4-9 2025 standard', s25, { fed_itemizes: false, fed_charity_deduction: 0 });
  const s26 = run(2026, { spouses: [{ workState: 'NJ', salary: 100000 }], donations: 5000 });
  checkVals('A4-9 2026 standard (non-itemizer cap)', s26, { fed_itemizes: false, fed_charity_deduction: 2000, fed_std_deduction: 34200 });
  const s26b = run(2026, { spouses: [{ workState: 'NJ', salary: 100000 }], donations: 1200.4 });
  checkVals('A4-4 2026 donation rounded first', s26b, { fed_charity_deduction: 1200 });
}

// ============================================================ direct source audit findings (A6)
// item 1: engine NJ table vs every MFJ row of the official NJ-1040 Tax Table (oracle-data/nj-table-YYYY.json,
// parsed from the NJ-1040 instructions), at the band low end, midpoint, last dollar and last cent.
for (const y of [2025, 2026]) {
  const oracle = require(`./oracle-data/nj-table-${y}.json`);
  const J = P[y].nj;
  let n = 0, bad = 0;
  for (const [lo, hi, tax] of oracle.rows) {
    for (const x of [lo, lo + 25, hi - 1, hi - 0.01]) {
      n++; const got = I.njTax(x, J);
      if (got !== tax) { bad++; if (bad <= 5) check(`A6-1 NJ table ${y} at ${x}`, got, tax); }
    }
  }
  check(`A6-1 NJ table ${y} row count`, oracle.rows.length, 2000);
  check(`A6-1 NJ table ${y}: ${oracle.rows.length} rows, ${n} lookups, mismatches`, bad, 0);
  check(`A6-1 NJ table ${y} 70,100-70,150 (audit example)`, I.njTax(70120, J), 1299);
  check(`A6-1 NJ table ${y} 79,950-80,000`, I.njTax(79999, J), 1644);
  check(`A6-1 NJ ${y} 100,000 uses the schedule`, I.njTax(100000, J), 2750);
}
// item 2: no-child federal EIC below its maximum: NJ EITC = 40%, not the $260 / $266 flat amount.
// 2025: 649 - 7.65% x (22,025 - 17,730) = 320.43 -> 320; 40% = 128. 2026: 664 - 7.65% x (22,025 - 18,140) = 366.80 -> 367; 40% = 146.80 -> 147.
for (const [y, fedE, nj] of [[2025, 320, 128], [2026, 367, 147]]) {
  const r = run(y, { spouses: [{ workState: 'NJ', salary: 22000 }] });
  checkVals(`A6-2 no-child partial EIC ${y}`, r, { fed_eitc: fedE, nj_eitc: nj });
}
{ // item 3: FSA spouse has the smaller earned income and taxable benefits. Spouse B box 1 = 6,000 - 5,000 = 1,000;
  // Part III line 20 = 1,000, line 26 = 4,000. Part II line 5 = 1,000 + 4,000 = 5,000 (was 1,000), so line 6 = 5,000
  // and the credit is 5,000 x 20% = 1,000 (was 200). Part III lines 18-19 stay box 1.
  const r = run(2025, { spouses: [{ workState: 'NY', salary: 100000 }, { workState: 'NJ', salary: 6000 }], dependents: kids(2, 4), childcare: 12000,
    dcfsa: { amount: 5000, spouse: 1 } });
  const p = r.detail.federal.form2441PartIII, C = r.detail.federal.form2441;
  [[18, 100000], [19, 1000], [20, 1000], [26, 4000], [31, 5000]].forEach(([l, v]) => check(`A6-3 Part III line ${l}`, p[l], v));
  [[3, 5000], [4, 100000], [5, 5000], [6, 5000], [8, 0.2], [11, 1000]].forEach(([l, v]) => check(`A6-3 Part II line ${l}`, C[l], v));
  checkVals('A6-3', r, { fed_wages: 105000, fed_wages_b: 5000, fed_care_credit: 1000 });
}
// item 4: Schedule 8812 Part II-B line 21 uses Form 8959 line 7, not the Additional Medicare withheld.
// Each spouse: salary 210,000, 401(k) 200,000 (box 1 10,000; SS / Medicare wages 210,000), 3 children.
// Worksheet: 1 SS withheld; 2 Medicare box 6 = 2 x 3,045 + 180 withheld = 6,270; 3 Form 8959 line 7 = 0.9% x 170,000 = 1,530;
// 5 withheld 180; line 6 = SS + 6,090 + 1,530 (old rule: SS + 6,090 + 180).
// Worksheet lines keep cents (spec "Federal rules", Schedule 8812 line 21): 2025 SS = 2 x 10,917.20... = 21,836.40; line 21 rounds the total once.
for (const [y, ss, l21] of [[2025, 21836.4, 29456], [2026, 22878, 30498]]) {
  const r = run(y, { spouses: [{ workState: 'NJ', salary: 210000, k401: 200000 }, { workState: 'NJ', salary: 210000, k401: 200000 }], dependents: kids(2, 4, 6) });
  const S = r.detail.federal.schedule8812, w = S.addlMedicareWorksheet;
  [[1, ss], [2, 6270], [3, 1530], [4, ss + 6270 + 1530], [5, 180], [6, ss + 6090 + 1530]].forEach(([l, v]) => check(`A6-4 ${y} worksheet line ${l}`, w[l], v));
  check(`A6-4 ${y} 8812 line 16b`, S['16b'], 5100); check(`A6-4 ${y} 8812 line 20 (Part II-B runs)`, S[20], 2625);
  check(`A6-4 ${y} 8812 line 21`, S[21], l21);
  check(`A6-4 ${y} Form 8959 line 7`, r.detail.federal.form8959[7], 1530);
}

// ============================================================ Schedule 8812 line 21 rounding (A7)
{ // Schedule 8812 line 21: per-spouse W-2 cent amounts, one whole-dollar rounding of the total.
  // A 10,007.38: SS 620.46, Medicare 145.11. B 9,005.14: SS 558.32, Medicare 130.57. Total 1,454.46 -> 1,454.
  // Per-spouse dollars: 765.57 -> 766 + 688.89 -> 689 = 1,455. Prior rule (round SS sum, round Medicare sum): 1,179 + 276 = 1,455.
  const r = run(2025, { spouses: [{ workState: 'NJ', salary: 10007.38 }, { workState: 'NJ', salary: 9005.14 }], dependents: kids(2, 4, 6) });
  const S = r.detail.federal.schedule8812, w = S.addlMedicareWorksheet;
  check('A7 8812 line 20 (Part II-B runs)', S[20] < S[17], true);
  [[1, 1178.78], [2, 275.68], [3, 0], [5, 0], [6, 1454.46]].forEach(([l, v]) => check(`A7 worksheet line ${l}`, w[l], v));
  check('A7 8812 line 21 = round(1,454.46)', S[21], 1454);
}

// ============================================================ 10 rules whose only coverage was a tax year 2024 vector
// Tax year 2024 is no longer supported; these vectors carry the same rules over to 2025, hand-computed from 2025 PARAMS.
check('10 year 2023 rejected', (() => { try { run(2023, {}); return 'no error'; } catch (e) { return e.message; } })(), 'year must be 2025, 2026 or 2027');   // spec 18.10.11
check('10 year 2024 rejected', (() => { try { run(2024, {}); return 'no error'; } catch (e) { return e.message; } })(), 'year must be 2025, 2026 or 2027');   // spec 18.10.11
check('10 SALT 2025 under the floor rounds line 5d', I.saltLimit(9999.4, 800000, P[2025].fed), 9999);
{ // IT-196 line 40, FAGI 450,000, line 3 amount 60,000: min(48,000, .03 x (450,000 - 408,850)) = 1,234.50
  const it = I.nyItemized({ fagi: 450000, nyagi: 450000, incomeTaxes: 0, realEstate: 60000, mortgage: 0, gifts: 0 }, P[2025].ny);
  check('10-20 2025 IT-196 reduction', it.pease[9], 1234.5);
}
{ // 10-19: AMTI 1,300,000 (NJ wages, standard deduction: 6251 line 4 = AGI): 137,000 - .25 x 47,300 = 125,175
  const M = run(2025, { spouses: [{ workState: 'NJ', salary: 1300000 }] }).detail.federal.form6251;
  check('10-19 2025 6251 line 4', M[4], 1300000); check('10-19 2025 AMT exemption', M[5], 125175);
}
// H4 AMT, 2025. No wages, long-term gains 2,000,000. AGI 2,000,000; TI 1,968,500.
//   QDCGT: line 5 = 0; line 9 = 96,700 at 0%; line 17 = 600,050 - 96,700 = 503,350 x 15% = 75,502.50;
//   line 20 = 1,968,500 - 600,050 = 1,368,450 x 20% = 273,690; tax 349,192.50 -> 349,193.
//   6251: line 4 = 1,968,500 + 31,500 = 2,000,000; exemption 137,000 - .25 x 747,300 < 0 -> 0; line 6 2,000,000.
//   Part III: 18 = 0; 31 = 75,502.50 -> 75,503; 38 = 75,503 + 1,399,950 x 20% = 355,493;
//   39 = 2,000,000 x 28% - 4,782 = 555,218; AMT 355,493 - 349,193 = 6,300.
//   NIIT (2,000,000 - 250,000) x 3.8% = 66,500. Federal 349,193 + 6,300 + 66,500 = 421,993.
//   NJ: TI 1,998,000 x .1075 - 34,842.50 = 179,942.50 -> 179,943. Total 601,936.
{
  const r = run(2025, { spouses: [{ workState: 'none' }], ltGains: 2000000 });
  checkVals('10-H4 2025', r, { fed_taxable_income: 1968500, fed_regular_tax: 349193, fed_amt: 6300, fed_niit: 66500, fed_total_tax: 421993,
    nj_taxable_income: 1998000, nj_tax_before_credits: 179943, nj_total_tax: 179943, payroll_total: 0, total_tax: 601936 });
  const M = r.detail.federal.form6251;
  check('10-H4 2025 6251 exemption', M[5], 0); check('10-H4 2025 6251 line 38', M.partIII[38], 355493); check('10-H4 2025 6251 line 39', M.partIII[39], 555218);
}
// H5 capital gains at the 0% / 15% boundary, 2025. A NJ 80,000, LTCG 48,200. AGI 128,200; TI 96,700 = the 0% maximum.
//   QDCGT: line 5 48,500; line 9 = 96,700 - 48,500 = 48,200 (all at 0%); line 17 = 0; line 22 = table(48,500)
//   mid 48,525: 2,385 + .12 x 24,675 = 5,346. Tax 5,346. With 1,000 more gain: line 17 1,000 x 15% = 150 -> 5,496.
{
  const r = run(2025, { spouses: [{ workState: 'NJ', salary: 80000 }], ltGains: 48200 });
  checkVals('10-H5 2025', r, { fed_taxable_income: 96700, fed_regular_tax: 5346 });
  const q = r.detail.federal.qdcgt;
  check('10-H5 2025 QDCGT line 9', q[9], 48200); check('10-H5 2025 QDCGT line 17', q[17], 0); check('10-H5 2025 QDCGT line 22', q[22], 5346);
  const up = run(2025, { spouses: [{ workState: 'NJ', salary: 80000 }], ltGains: 49200 });
  check('10-H5 2025 +1,000 gain: line 17', up.detail.federal.qdcgt[17], 1000); check('10-H5 2025 +1,000 gain: tax', up.values.fed_regular_tax, 5496);
}
// H9 401(k) elective deferral limit (R08 Part 2 item 7a): no warning at the limit, a warning one dollar over.
for (const [y, lim] of [[2025, 23500], [2026, 24500]]) {
  const at = run(y, { spouses: [{ workState: 'NJ', salary: 200000, k401: lim }] });
  check(`10-H9 ${y} no 401(k) warning at the limit`, at.warnings.some(w => /401\(k\)/.test(w)), false);
  const over = run(y, { spouses: [{ workState: 'NJ', salary: 200000, k401: lim + 1 }] });
  check(`10-H9 ${y} 401(k) ${lim + 1} warns`, over.warnings.some(w => w.includes(`elective deferral limit of $${lim}`)), true);
}

// ============================================================ 12 payroll HSA (research 12)
// Only the payroll (cafeteria-plan) column of research 12 Table B is in scope; employer and direct HSA are not
// modeled, so TC4, TC6, TC7 are skipped and TC8 / TC9 contribute only their payroll parts.
{ // limits per year (R12 Table A)
  [[2025, 4300, 8550], [2026, 4400, 8750]].forEach(([y, s, f]) => {
    check(`12 PARAMS ${y} self-only`, P[y].hsa.selfOnly, s);
    check(`12 PARAMS ${y} family`, P[y].hsa.family, f);
    check(`12 PARAMS ${y} catch-up`, P[y].hsa.catchUp, 1000);
  });
}
const hsaOver = r => r.warnings.some(w => /HSA .*above the|HSA contributions above/.test(w));
{ // limit pins (R12 TC12 limits, payroll instead of direct): each year x coverage x age55, at limit and limit + 1
  for (const [y, s, f] of [[2025, 4300, 8550], [2026, 4400, 8750]]) {
    for (const cov of ['self', 'family']) {
      for (const age55 of [false, true]) {
        const lim = (cov === 'self' ? s : f) + (age55 ? 1000 : 0);
        const at = run(y, { hsaCoverage: cov, spouses: [{ workState: 'NJ', salary: 100000, hsa: lim, age55 }] });
        const over = run(y, { hsaCoverage: cov, spouses: [{ workState: 'NJ', salary: 100000, hsa: lim + 1, age55 }] });
        const tag = `12 pin ${y} ${cov} age55=${age55}`;
        checkVals(`${tag} at ${lim}`, at, { hsa_a: lim, hsa_total: lim, fed_wages: 100000 - lim, nj_wages_a: 100000 });
        check(`${tag} at ${lim} no limit warning`, hsaOver(at), false);
        checkVals(`${tag} at ${lim + 1}`, over, { hsa_a: lim, hsa_total: lim, fed_wages: 100000 - lim });
        check(`${tag} at ${lim + 1} limit warning`, hsaOver(over), true);
      }
    }
  }
  // Family limit is per household (TC2): both spouses 55+ -> 8,550 / 8,750 + 2 x 1,000.
  for (const [y, f] of [[2025, 8550], [2026, 8750]]) {
    const r = run(y, { spouses: [{ workState: 'NJ', salary: 100000, hsa: f + 1000, age55: true }, { workState: 'NJ', salary: 100000, hsa: 1000, age55: true }] });
    checkVals(`12 TC2 ${y} both 55+ household max ${f + 2000}`, r, { hsa_a: f + 1000, hsa_b: 1000, hsa_total: f + 2000 });
    check(`12 TC2 ${y} no warning`, hsaOver(r), false);
  }
  // Self-only, one spouse 55+: each spouse its own limit; the warning names the spouse and limit.
  const so = run(2025, { hsaCoverage: 'self', spouses: [{ workState: 'NJ', salary: 100000, hsa: 6000, age55: true }, { workState: 'NY', salary: 100000, hsa: 6000 }] });
  checkVals('12 self both over', so, { hsa_a: 5300, hsa_b: 4300, hsa_total: 9600 });
  check('12 self warning spouse 1', so.warnings.some(w => /^Spouse 1 HSA above the 2025 self-only limit of \$5300/.test(w) && /6% excise/.test(w) && /employer HSA contributions/.test(w)), true);
  check('12 self warning spouse 2', so.warnings.some(w => /^Spouse 2 HSA above the 2025 self-only limit of \$4300/.test(w)), true);
}
{ // TC1 (Pub 969 example, carried to 2025): family, A 55+ contributes 1,000 + 4,275, B under 55 contributes 4,275 -> 9,550 = 8,550 + 1,000
  const r = run(2025, { spouses: [{ workState: 'NJ', salary: 90000, hsa: 5275, age55: true }, { workState: 'NJ', salary: 90000, hsa: 4275 }] });
  checkVals('12 TC1', r, { hsa_a: 5275, hsa_b: 4275, hsa_total: 9550 });
  check('12 TC1 no warning', hsaOver(r), false);
  // Constraint T_B <= F + c_B: B alone at 8,550 + 1 is over (B is under 55).
  const r2 = run(2025, { spouses: [{ workState: 'NJ', salary: 90000, hsa: 0, age55: true }, { workState: 'NJ', salary: 90000, hsa: 8551 }] });
  checkVals('12 TC1 B alone 8,551', r2, { hsa_a: 0, hsa_b: 8550 });
}
{ // TC2 (2026): catch-up only in its owner's HSA. A contributes 0, B 10,750 (both 55+):
  // c_B = 10,750, k_B = 1,000, b_B = 9,750 > 8,750 -> b_B' = 9,750 x 8,750 / 9,750 = 8,750; allowed 9,750.
  const r = run(2026, { spouses: [{ workState: 'NJ', salary: 120000, hsa: 0, age55: true }, { workState: 'NJ', salary: 120000, hsa: 10750, age55: true }] });
  checkVals('12 TC2 B only', r, { hsa_a: 0, hsa_b: 9750, hsa_total: 9750 });
  check('12 TC2 B only warning', hsaOver(r), true);
}
{ // TC8 payroll part (2026, both 55+): A 6,000, B 4,000 through payroll. b_A = 5,000, b_B = 3,000, 8,000 <= 8,750: kept.
  const r = run(2026, { spouses: [{ workState: 'NY', salary: 90000, hsa: 6000, age55: true }, { workState: 'NJ', salary: 90000, hsa: 4000, age55: true }] });
  checkVals('12 TC8 within', r, { hsa_a: 6000, hsa_b: 4000, hsa_total: 10000 });
  // Counter-check B 5,000 (total 11,000 > 10,750, excess 250): b = 5,000 + 4,000 = 9,000 > 8,750.
  // b_A' = 5,000 x 8,750 / 9,000 = 4,861.111 -> 4,861.11; b_B' = 4,000 x 8,750 / 9,000 = 3,888.889 -> 3,888.89.
  // A = 1,000 + 4,861.11 = 5,861.11; B = 1,000 + 3,888.89 = 4,888.89; total 10,750.00 (excess 250 not counted).
  const c = run(2026, { spouses: [{ workState: 'NY', salary: 90000, hsa: 6000, age55: true }, { workState: 'NJ', salary: 90000, hsa: 5000, age55: true }] });
  const h = c.detail.hsa.spouses;
  check('12 TC8 counter A cents', h[0].afterLegalLimit, 5861.11);
  check('12 TC8 counter B cents', h[1].afterLegalLimit, 4888.89);
  checkVals('12 TC8 counter', c, { hsa_a: 5861, hsa_b: 4889, hsa_total: 10750 });
  // Box 1 A = 90,000 - 5,861.11 = 84,138.89; B = 85,111.11; line 1z = round(169,250.00) = 169,250.
  checkVals('12 TC8 counter wages', c, { fed_wages: 169250, fed_wages_a: 84139, fed_wages_b: 85111 });
  check('12 TC8 counter warning', c.warnings.some(w => /2026 family limit of \$8750/.test(w) && /6% excise/.test(w) && /employer HSA/.test(w)), true);
}
{ // Family proportional clamp where rounding to the cent matters (2025, F = 8,550, neither 55+).
  // A 4,586, B 3,993: sum 8,579 > 8,550. A' = 4,586 x 8,550 / 8,579 = 39,210,300 / 8,579 = 4,570.4977... -> 4,570.50 (cents);
  // B' = 3,993 x 8,550 / 8,579 = 34,140,150 / 8,579 = 3,979.5022... -> 3,979.50. Item 9: B is the smaller, so B = 3,979.50 and
  // A = 8,550 - 3,979.50 = 4,570.50 (same as A's own rounding here). Whole dollars: hsa_a = round(4,570.50) = 4,571
  // (4,570 if the unrounded 4,570.4977 were rounded directly), hsa_b = round(3,979.50) = 3,980, hsa_total = round(8,550.00) = 8,550.
  const r = run(2025, { spouses: [{ workState: 'NJ', salary: 100000, hsa: 4586 }, { workState: 'NY', salary: 80000, hsa: 3993 }] });
  check('12 family rounding A cents', r.detail.hsa.spouses[0].afterLegalLimit, 4570.5);
  check('12 family rounding B cents', r.detail.hsa.spouses[1].afterLegalLimit, 3979.5);
  checkVals('12 family rounding', r, { hsa_a: 4571, hsa_b: 3980, hsa_total: 8550,
    // box 1 A = 95,429.50, B = 76,020.50; line 1z = round(171,450.00); per-spouse display round-half-up each.
    fed_wages: 171450, fed_wages_a: 95430, fed_wages_b: 76021, ny_source_income: 76021 });
  // spec "Validation and clamps", family split: A 4,300, B 6,644 (S = 10,944). Smaller (A) = 36,765,000 / 10,944 = 3,359.375 -> 3,359.38;
  // B = 8,550 - 3,359.38 = 5,190.62 (rounding each share half-up would give 5,190.63 and a total of 8,550.01).
  const o = run(2025, { spouses: [{ workState: 'NJ', salary: 100000, hsa: 4300 }, { workState: 'NJ', salary: 100000, hsa: 6644 }] });
  check('12 family rounding half-cent A', o.detail.hsa.spouses[0].afterLegalLimit, 3359.38);
  check('12 family rounding half-cent B', o.detail.hsa.spouses[1].afterLegalLimit, 5190.62);
  check('12 family rounding half-cent raw total', o.detail.hsa.spouses[0].afterLegalLimit + o.detail.hsa.spouses[1].afterLegalLimit, 8550);
  checkVals('12 family rounding half-cent', o, { hsa_a: 3359, hsa_b: 5191, hsa_total: 8550 });
  // Equal contributions: 5,000 each in 2025 -> 4,275 each.
  const eq = run(2025, { spouses: [{ workState: 'NJ', salary: 100000, hsa: 5000 }, { workState: 'NY', salary: 100000, hsa: 5000 }] });
  checkVals('12 family equal split', eq, { hsa_a: 4275, hsa_b: 4275, hsa_total: 8550 });
}
{ // hsa on a spouse with workState "none" (and on a NY spouse with salary 0): forced to 0 with a warning;
  // every other value equals the same household without the hsa field.
  const base = { spouses: [{ workState: 'NY', salary: 120000 }, { workState: 'none', salary: 0 }] };
  const plain = run(2025, base);
  const withNone = run(2025, { spouses: [{ workState: 'NY', salary: 120000 }, { workState: 'none', salary: 50000, hsa: 3000, age55: true }] });
  check('12 none: hsa_b', withNone.values.hsa_b, 0);
  check('12 none: warning', withNone.warnings.includes('Spouse 2 has no work state; HSA through payroll set to 0.'), true);
  check('12 none: values identical to no hsa', JSON.stringify(withNone.values), JSON.stringify(plain.values));
  const zero = run(2025, { spouses: [{ workState: 'NY', salary: 120000 }, { workState: 'NJ', salary: 0, hsa: 3000 }] });
  check('12 salary 0: hsa_b', zero.values.hsa_b, 0);
  check('12 salary 0: warning', zero.warnings.includes('Spouse 2 has no salary; HSA through payroll set to 0.'), true);
  // The forced-0 spouse does not consume the family limit: A 8,550 stays whole.
  const fam = run(2025, { spouses: [{ workState: 'NY', salary: 120000, hsa: 8550 }, { workState: 'none', hsa: 5000 }] });
  checkVals('12 none: other spouse keeps the family limit', fam, { hsa_a: 8550, hsa_b: 0, hsa_total: 8550 });
  check('12 none: no limit warning', hsaOver(fam), false);
}
{ // TC11 adjusted to the HSA-first salary clamp (2025): salary 10,000; premiums 6,000; DCFSA 3,000; 401(k) 2,000; HSA 2,000.
  // Over by 3,000: HSA 2,000 -> 0 (cut 2,000), premiums 6,000 -> 5,000 (cut 1,000). Box 1 = 10,000 - 2,000 - 5,000 - 0 - 3,000 = 0;
  // SS/Medicare wages = 10,000 - 5,000 - 0 - 3,000 = 2,000; NJ wages = 10,000 - 2,000 = 8,000.
  const r = run(2025, { spouses: [{ workState: 'NJ', salary: 10000, k401: 2000, healthPremiums: 6000, hsa: 2000 }], dcfsa: { amount: 3000, spouse: 0 },
    dependents: kids(4), childcare: 5000 });
  const w = r.detail.wages[0];
  check('12 TC11 box 1', w.box1, 0);
  check('12 TC11 SS/Medicare wages', w.ssMedicareWages, 2000);
  check('12 TC11 NJ wages', w.njWages, 8000);
  checkVals('12 TC11', r, { hsa_a: 0, hsa_total: 0, nj_wages_a: 8000 });
  check('12 TC11 HSA after salary clamp', r.detail.hsa.spouses[0].afterSalaryClamp, 0);
  check('12 TC11 warning', r.warnings.includes('Spouse 1 pre-tax amounts exceed salary; reduced in order HSA, health premiums, dependent care FSA, 401(k).'), true);
  // Partial: no 401(k), over by 1,000 -> HSA 2,000 -> 1,000, premiums kept. Box 1 = 10,000 - 6,000 - 1,000 - 3,000 = 0; SS wages 0.
  const p = run(2025, { spouses: [{ workState: 'NJ', salary: 10000, healthPremiums: 6000, hsa: 2000 }], dcfsa: { amount: 3000, spouse: 0 },
    dependents: kids(4), childcare: 5000 });
  // Box 1 is 0, so the Form 2441 Part III earned-income limit (line 20 = 0) makes the whole 3,000 FSA taxable on line 26:
  // fed_wages = 0 + 3,000.
  check('12 TC11 partial box 1', p.detail.wages[0].box1, 0);
  checkVals('12 TC11 partial', p, { hsa_a: 1000, fed_wages: 3000, ss_a: 0, nj_wages_a: 10000 });
  // Legal-limit clamp runs first: self-only 2025, entered 6,000 on salary 5,000 -> legal 4,300 -> salary clamp 4,300 -> fits.
  const q = run(2025, { hsaCoverage: 'self', spouses: [{ workState: 'NJ', salary: 5000, hsa: 6000 }] });
  checkVals('12 legal then salary', q, { hsa_a: 4300, fed_wages: 700 });
  check('12 legal then salary: no salary warning', q.warnings.some(x => /exceed salary/.test(x)), false);
}
{ // TC3 (2025): A NY 150,000, payroll HSA 8,550 (family); B NJ, salary 0.
  const r = run(2025, { spouses: [{ workState: 'NY', salary: 150000, hsa: 8550 }, { workState: 'NJ', salary: 0 }] });
  check('12 TC3 SS cents (141,450 x 6.2%)', r.detail.payroll[0].ss, 8769.9);
  check('12 TC3 Medicare cents (2,051.025)', r.detail.payroll[0].medicare, 2051.03);
  checkVals('12 TC3', r, { fed_wages: 141450, fed_agi: 141450, ss_a: 8770, medicare_a: 2051, ny_source_income: 141450,
    nj_wages_a: 150000, nj_gross_income: 150000, nj_income_taxed_by_ny: 141450, ny_pfl_a: 355 });
  check('12 TC3 SS/Medicare wages', r.detail.wages[0].ssMedicareWages, 141450);
  check('12 TC3 PFL cents (gross, capped)', r.detail.payroll[0].ny_pfl, 354.53);
}
{ // TC5 (2026): A NY 260,000, HSA 8,750. SS wages 251,250 > 184,500.
  const r = run(2026, { spouses: [{ workState: 'NY', salary: 260000, hsa: 8750 }] });
  check('12 TC5 SS (base binds)', r.detail.payroll[0].ss, 11439);
  check('12 TC5 Medicare cents (251,250 x 1.45% = 3,643.125)', r.detail.payroll[0].medicare, 3643.13);
  check('12 TC5 Additional Medicare withheld cents ((251,250 - 200,000) x 0.9%)', r.detail.payroll[0].addlWithheld, 461.25);
  check('12 TC5 Form 8959 line 1', r.detail.federal.form8959[1], 251250);
}
{ // TC9 payroll side (2025): A NY 120,000 HSA 4,000; B NJ 80,000. NJ-COJ line 3 = 116,000 / 200,000 = 0.5800000.
  const r = run(2025, { spouses: [{ workState: 'NY', salary: 120000, hsa: 4000 }, { workState: 'NJ', salary: 80000 }] });
  const s = r.detail.nj.propertyAndCoj.columnB.schedules[0];
  check('12 TC9 COJ line 1', s[1], 116000); check('12 TC9 COJ line 2', s[2], 200000); check('12 TC9 COJ line 3', s[3], 0.58);
  const n = run(2025, { spouses: [{ workState: 'NY', salary: 120000 }, { workState: 'NJ', salary: 80000 }] });
  check('12 TC9 no HSA COJ line 3', n.detail.nj.propertyAndCoj.columnB.schedules[0][3], 0.6);
}
{ // TC10 (2025): B NJ 40,000, HSA 4,000. NJ contributions on gross: UI+WF 170, TDI 92, FLI 132; SS 2,232, Medicare 522.
  const r = run(2025, { spouses: [{ workState: 'NY', salary: 50000 }, { workState: 'NJ', salary: 40000, hsa: 4000 }] });
  checkVals('12 TC10', r, { nj_ui_b: 170, nj_tdi_b: 92, nj_fli_b: 132, ss_b: 2232, medicare_b: 522, nj_wages_b: 40000, fed_wages_b: 36000, hsa_b: 4000 });
}

// ---- 12 end-to-end households, computed by hand from PARAMS (no engine output used). Withholding blank (assumed).
{ // H1 NY worker, 2025. A NY 150,000, HSA 8,550 (family); B none.
  // Fed: box 1 = 150,000 - 8,550 = 141,450 = AGI. SALT 5a = NY 6,789 + NJ 308 + 31.20 + 354.53 = 7,483 < 31,500 -> standard.
  //   TI = 141,450 - 31,500 = 109,950; TCW: 109,950 x 0.22 - 10,172 = 14,017. AMT: 141,450 - 137,000 = 4,450 x 26% = 1,157 < 14,017 -> 0.
  // Payroll: SS 141,450 x 6.2% = 8,769.90 -> 8,770; Medicare 2,051.03 -> 2,051; DBL 31.20 -> 31; PFL min(582, 354.53) -> 355. Total 11,207.
  // NY: line 31 both columns 141,450; IT-196 itemized = 0 after line 41 removes income taxes -> standard 16,050; TI 125,400.
  //   NY AGI 141,450 in (107,650, 157,650] -> worksheet 1: L3 = 125,400 x 5.5% = 6,897; L4 = 1,202 + 5.5% x 97,500 = 6,564.50;
  //   L5 = 332.50; L6 = 33,800; L7 = 0.6760; L8 = 224.77; L9 = 6,789.27 -> 6,789. Income % 1.0000 -> ny_tax 6,789.
  // NJ: line 15 = 150,000 (HSA not excluded); line 39 = 148,000; 148,000 x 5.525% - 2,775 = 5,402.
  //   COJ: line 1 = min(141,450, 150,000) = 141,450; line 3 = 141,450 / 150,000 = 0.9430000; line 8 = 5,402 x 0.943 = 5,094.09 -> 5,094;
  //   line 9 = min(5,094, NY 6,789, 5,402) = 5,094. NJ total 308.
  // Total = 14,017 + 11,207 + 6,789 + 308 = 32,321.
  const r = run(2025, { spouses: [{ workState: 'NY', salary: 150000, hsa: 8550 }] });
  checkVals('12-H1', r, { fed_wages: 141450, fed_agi: 141450, fed_taxable_income: 109950, fed_regular_tax: 14017, fed_amt: 0, fed_total_tax: 14017,
    payroll_total: 11207, ny_taxable_income: 125400, ny_tax: 6789, nj_gross_income: 150000, nj_tax_before_credits: 5402, nj_coj_credit: 5094,
    nj_total_tax: 308, total_tax: 32321, hsa_total: 8550, take_home: 150000 - 32321 - 8550 });
  check('12-H1 NY worksheet 1 line 9', r.detail.ny.worksheet[9], 6789.27);
}
{ // H2 NJ worker, 2025, self-only. A NJ 90,000, HSA 4,300 (= limit); B none.
  // Fed: box 1 = 85,700 = AGI; TI = 54,200 (Tax Table: midpoint 54,225: 2,385 + 12% x 30,375 = 6,030).
  // Payroll: SS 85,700 x 6.2% = 5,313.40 -> 5,313; Medicare 1,242.65 -> 1,243; UI 0.3825% x 43,300 = 165.62 + WF 18.40 = 184.02 -> 184;
  //   TDI 0.23% x 90,000 = 207; FLI 0.33% x 90,000 = 297. Total 7,244.
  // NJ: line 15 = 90,000; line 39 = 88,000 -> table midpoint 88,025: 280 + 525 + 490 + 350 + 8,025 x 5.525% (443.38) = 2,088.38 -> 2,088.
  // Total = 6,030 + 7,244 + 2,088 = 15,362.
  const r = run(2025, { hsaCoverage: 'self', spouses: [{ workState: 'NJ', salary: 90000, hsa: 4300 }] });
  checkVals('12-H2', r, { fed_wages: 85700, fed_taxable_income: 54200, fed_regular_tax: 6030, fed_total_tax: 6030, ss_a: 5313, medicare_a: 1243,
    nj_ui_a: 184, nj_tdi_a: 207, nj_fli_a: 297, payroll_total: 7244, nj_wages_a: 90000, nj_taxable_income: 88000, nj_total_tax: 2088,
    ny_tax: 0, total_tax: 15362 });
}
{ // H3 one of each, 2025 (TC9 household). A NY 120,000 HSA 4,000; B NJ 80,000.
  // Fed: line 1z = 116,000 + 80,000 = 196,000 = AGI; TI = 164,500; 164,500 x 22% - 10,172 = 26,018. AMT: 59,000 x 26% = 15,340 -> 0.
  // Payroll: A SS 7,192, Medicare 1,682, DBL 31, PFL min(465.60, 354.53) -> 355; B SS 4,960, Medicare 1,160, UI+WF 184, TDI 184,
  //   FLI 264. Total 16,012.
  // NY: 31F 196,000, 31NY 116,000; TI = 196,000 - 16,050 = 179,950 -> worksheet 2: L3 = 8,553 + 6% x 18,400 = 9,657; L4 333; L5 807;
  //   L6 = 196,000 - 161,550 = 34,450; L8 = 0.6890; L9 = 556.02; L10 = 10,546.02 -> 10,546. % = 116,000 / 196,000 = 0.5918;
  //   ny_tax = 10,546 x 0.5918 = 6,241.12 -> 6,241.
  // NJ: line 15 = 200,000; line 39 = 198,000; 198,000 x 6.37% - 4,042.50 = 8,570.10 -> 8,570. COJ line 3 0.58; line 8 = 4,970.60 -> 4,971;
  //   line 9 = min(4,971, 6,241, 8,570) = 4,971. NJ total 3,599. SALT 5a = 6,241 + 3,599 + 1,017.75 -> standard.
  // Total = 26,018 + 16,012 + 6,241 + 3,599 = 51,870.
  const r = run(2025, { spouses: [{ workState: 'NY', salary: 120000, hsa: 4000 }, { workState: 'NJ', salary: 80000 }] });
  checkVals('12-H3', r, { fed_wages: 196000, fed_regular_tax: 26018, fed_total_tax: 26018, payroll_total: 16012, ny_taxable_income: 179950,
    ny_tax_before_credits: 10546, ny_income_pct: 0.5918, ny_tax: 6241, nj_tax_before_credits: 8570, nj_coj_credit: 4971, nj_total_tax: 3599,
    nj_income_taxed_by_ny: 116000, total_tax: 51870 });
}
{ // H4 EIC range, 2025: A NJ 40,000, HSA 4,000; one child age 10 (CTC child, EIC child; not NJ CTC, no childcare).
  // Fed: line 1z = 36,000 = AGI; TI = 4,500 -> table midpoint 4,525 x 10% = 452.50 -> 453.
  //   EIC (1 child): band 36,000-36,050, midpoint 36,025: 4,328 - 15.98% x (36,025 - 30,470) = 4,328 - 887.69 = 3,440.31 -> 3,440.
  //   (Without the HSA: midpoint 40,025: 4,328 - 15.98% x 9,555 = 2,801.11 -> 2,801.) AGI = earned income -> worksheet A line 6 = 3,440.
  //   8812: line 12 = 2,200; line 13 = 453; line 14 = 453; 16a = 1,747; 16b = 1,700; 17 = 1,700; 18a = 36,000; 19 = 33,500;
  //   20 = 5,025; 16b < 5,100 -> line 27 = 1,700. Line 22 = 0. Total = 0 - 1,700 - 3,440 = -5,140.
  // Payroll: SS 2,232; Medicare 522; UI 153 + WF 17 = 170; TDI 92; FLI 132. Total 3,148.
  // NJ: line 15 = 40,000; exemptions 2,000 + 1,500 = 3,500; line 39 = 36,500 -> midpoint 36,525: 280 + 1.75% x 16,525 = 569.19 -> 569.
  //   NJ EITC = 40% x 3,440 = 1,376. NJ total = 569 - 1,376 = -807.
  // Total = -5,140 + 3,148 - 807 = -2,799.
  const r = run(2025, { spouses: [{ workState: 'NJ', salary: 40000, hsa: 4000 }], dependents: kids(10) });
  checkVals('12-H4', r, { fed_wages: 36000, fed_taxable_income: 4500, fed_regular_tax: 453, fed_ctc_nonrefundable: 453, fed_actc: 1700,
    fed_eitc: 3440, fed_total_tax: -5140, payroll_total: 3148, nj_tax_before_credits: 569, nj_eitc: 1376, nj_total_tax: -807, total_tax: -2799 });
  const n = run(2025, { spouses: [{ workState: 'NJ', salary: 40000 }], dependents: kids(10) });
  check('12-H4 EIC without HSA', n.values.fed_eitc, 2801);
}
{ // H5 above the Social Security base and Additional Medicare, 2026 (TC5 household). A NY 260,000, HSA 8,750.
  // Fed: line 1z = 251,250 = AGI; TI = 251,250 - 32,200 = 219,050; 219,050 x 24% - 14,804 = 37,768.
  //   Form 8959: line 1 251,250; over 250,000 by 1,250 x 0.9% = 11.25 -> 11; withheld (251,250 - 200,000) x 0.9% = 461.25 -> 461.
  //   AMT: 251,250 - 140,200 = 111,050 x 26% = 28,873 -> 0. Total = 37,768 + 11 = 37,779.
  // Payroll: SS 184,500 x 6.2% = 11,439; Medicare 3,643.13 -> 3,643; DBL 31; PFL min(1,123.20, 411.91) -> 412. Total 15,525.
  // NY: TI = 251,250 - 16,050 = 235,200 -> worksheet 2: L3 = 8,391 + 5.9% x 73,650 = 12,736.35; L6 = 89,700 -> L7 50,000, L8 1;
  //   L10 = 12,736.35 + 333 + 807 = 13,876.35 -> 13,876. % 1 -> 13,876.
  // NJ: line 15 = 260,000; line 39 = 258,000; 258,000 x 6.37% - 4,042.50 = 12,392.10 -> 12,392.
  //   COJ line 3 = 251,250 / 260,000 = 0.9663462; line 8 = 12,392 x 0.9663462 = 11,974.96 -> 11,975. NJ total 417.
  // Total = 37,779 + 15,525 + 13,876 + 417 = 67,597.
  const r = run(2026, { spouses: [{ workState: 'NY', salary: 260000, hsa: 8750 }] });
  checkVals('12-H5', r, { fed_taxable_income: 219050, fed_regular_tax: 37768, fed_addl_medicare: 11, fed_addl_medicare_withheld: 461,
    fed_total_tax: 37779, ss_a: 11439, medicare_a: 3643, payroll_total: 15525, ny_tax: 13876, nj_tax_before_credits: 12392,
    nj_coj_credit: 11975, nj_total_tax: 417, total_tax: 67597 });
  check('12-H5 COJ ratio', r.detail.nj.propertyAndCoj.columnB.schedules[0][3], 0.9663462);
}
{ // H6 Additional Medicare boundary, 2025. A NJ 208,000, HSA 8,000 (family); B NJ 50,000.
  // Box 5 A = 200,000 exactly -> withheld 0; joint Medicare wages 250,000 exactly -> Form 8959 0. (Without HSA: 72 and 72.)
  // Fed: line 1z = 250,000 = AGI; TI = 218,500; 218,500 x 24% - 14,306 = 38,134. AMT 113,000 x 26% = 29,380 -> 0.
  // Payroll: A SS 176,100 x 6.2% = 10,918.20 -> 10,918; Medicare 2,900; UI+WF 184; TDI 0.23% x 165,400 = 380.42 -> 380;
  //   FLI 0.33% x 165,400 = 545.82 -> 546. B SS 3,100; Medicare 725; UI+WF 184; TDI 115; FLI 165. Total 19,217.
  // NJ: line 15 = 258,000; line 39 = 256,000; 256,000 x 6.37% - 4,042.50 = 12,264.70 -> 12,265. No NY.
  // Total = 38,134 + 19,217 + 12,265 = 69,616.
  const r = run(2025, { spouses: [{ workState: 'NJ', salary: 208000, hsa: 8000 }, { workState: 'NJ', salary: 50000 }] });
  checkVals('12-H6', r, { fed_wages: 250000, fed_regular_tax: 38134, fed_addl_medicare: 0, fed_addl_medicare_withheld: 0, fed_total_tax: 38134,
    payroll_total: 19217, nj_total_tax: 12265, total_tax: 69616 });
  check('12-H6 Form 8959 line 1', r.detail.federal.form8959[1], 250000);
  // HSA 7,999: box 5 A = 200,001 -> withheld 0.009 -> 0.01 (cents); Form 8959 250,001 -> 0.009 -> 0.
  const m = run(2025, { spouses: [{ workState: 'NJ', salary: 208000, hsa: 7999 }, { workState: 'NJ', salary: 50000 }] });
  check('12-H6 -1 withheld cents', m.detail.payroll[0].addlWithheld, 0.01);
  check('12-H6 -1 8959 line 6', m.detail.federal.form8959[6], 1);
  const n = run(2025, { spouses: [{ workState: 'NJ', salary: 208000 }, { workState: 'NJ', salary: 50000 }] });
  checkVals('12-H6 no HSA', n, { fed_addl_medicare: 72, fed_addl_medicare_withheld: 72 });
}
{ // H7 NJ-COJ ratio effect, 2025, self-only. A NY 100,000, HSA 4,300; interest 20,000.
  // Fed: line 1z 95,700; AGI 115,700; TI 84,200 -> table midpoint 84,225: 2,385 + 12% x 60,375 = 9,630. EIC: investment > 11,950 -> 0.
  // Payroll: SS 5,933.40 -> 5,933; Medicare 1,387.65 -> 1,388; DBL 31; PFL 355. Total 7,707.
  // NY: 31F 115,700, 31NY 95,700; TI 99,650 -> worksheet 1: L3 = 5,480.75; L4 = 1,202 + 5.5% x 71,750 = 5,148.25; L5 = 332.50;
  //   L6 = 8,050; L7 = 0.1610; L8 = 53.53; L9 = 5,201.78 -> 5,202. % = 95,700 / 115,700 = 0.8271; tax = 4,302.67 -> 4,303.
  // NJ: line 29 = 100,000 + 20,000 = 120,000; line 39 = 118,000; 118,000 x 5.525% - 2,775 = 3,744.50 -> 3,745.
  //   COJ line 3 = 95,700 / 120,000 = 0.7975000 (0.8333333 without the HSA); line 8 = 2,986.64 -> 2,987. NJ total 758.
  // Total = 9,630 + 7,707 + 4,303 + 758 = 22,398.
  const r = run(2025, { hsaCoverage: 'self', spouses: [{ workState: 'NY', salary: 100000, hsa: 4300 }], interest: 20000 });
  checkVals('12-H7', r, { fed_agi: 115700, fed_regular_tax: 9630, payroll_total: 7707, ny_income_pct: 0.8271, ny_tax: 4303,
    nj_tax_before_credits: 3745, nj_coj_credit: 2987, nj_total_tax: 758, total_tax: 22398 });
  check('12-H7 COJ ratio', r.detail.nj.propertyAndCoj.columnB.schedules[0][3], 0.7975);
  const n = run(2025, { spouses: [{ workState: 'NY', salary: 100000 }], interest: 20000 });
  check('12-H7 COJ ratio without HSA', n.detail.nj.propertyAndCoj.columnB.schedules[0][3], 0.8333333);
}
{
  check('12-H1 NJ before credit identical without HSA', run(2025, { spouses: [{ workState: 'NY', salary: 150000 }] }).values.nj_tax_before_credits, 5402);
}
{ // Spouse-swap symmetry with hsa, age55 and hsaCoverage (spec "Invariants"): 400 households per year, own seed.
  let seed = 20261210;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const money = max => Math.round(rnd() * max * 100) / 100;
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const maybe = (p, f) => (rnd() < p ? f() : null);
  const spouse = () => ({ workState: pick(['NY', 'NY', 'NJ', 'NJ', 'none']), salary: money(pick([12000, 40000, 120000, 260000, 400000])),
    k401: money(25000), healthPremiums: money(8000), hsa: rnd() < 0.8 ? money(pick([3000, 6000, 12000])) : 0, age55: rnd() < 0.4,
    withheld: { fed: maybe(0.5, () => money(40000)), ny: maybe(0.5, () => money(15000)), nj: maybe(0.5, () => money(10000)) } });
  const SWAPPED = /_(a|b)$/;
  let mismatches = 0, households = 0, clamped = 0;
  for (const year of [2025, 2026]) {
    for (let n = 0; n < 400; n++) {
      const ordDividends = money(20000);
      const input = {
        year, hsaCoverage: pick(['family', 'self', undefined]), spouses: [spouse(), spouse()],
        dcfsa: { amount: rnd() < 0.4 ? money(8000) : 0, spouse: pick([0, 1]) },
        dependents: Array.from({ length: pick([0, 0, 1, 2, 3]) }, () => ({ age: Math.floor(rnd() * 24), student: rnd() < 0.3 })),
        childcare: money(15000), interest: money(10000), ordDividends, qualDividends: money(ordDividends),
        stGains: money(15000), ltGains: money(60000), donations: money(30000), propertyTax: money(25000), mortgageInterest: money(40000)
      };
      const swapped = JSON.parse(JSON.stringify(input));
      swapped.spouses.reverse();
      swapped.dcfsa.spouse = 1 - input.dcfsa.spouse;
      const ra = E.computeTaxes(input), a = ra.values, b = E.computeTaxes(swapped).values;
      if (hsaOver(ra)) clamped++;
      households++;
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        const other = SWAPPED.test(k) ? k.replace(SWAPPED, (_, s) => (s === 'a' ? '_b' : '_a')) : k;
        if (a[k] !== b[other] && mismatches++ < 10) failures.push({ name: `12 swap household ${n} (${year}) ${k} vs swapped ${other}`, actual: b[other], expected: a[k] });
      }
    }
  }
  check(`12 HSA spouse swap: ${households} households, mismatching keys`, mismatches, 0);
  check('12 HSA spouse swap exercised the legal-limit clamp', clamped > 50, true);
}

// ============================================================ 13 NJ no-tax threshold (research 13)
{
  const YEARS = [2025, 2026];
  const nj = (y, salaries, extra) => run(y, Object.assign({ spouses: salaries.map(s => (typeof s === 'number' ? { workState: 'NJ', salary: s } : s)) }, extra || {}));
  // Official MFJ Tax Table cell (oracle-data, NJ-1040 instructions), used for the two research-13 cases that give a rule.
  const table = (y, x) => require(`./oracle-data/nj-table-${y}.json`).rows.find(r => x >= r[0] && x < r[1])[2];
  for (const y of YEARS) {
    const ctcPerKid = P[y].nj.ctcTiers[0].amt;
    // Case 1: line 29 12,000, exemptions 2,000, line 42 10,000; table 140, correct 0.
    let v = nj(y, [12000]).values;
    checkVals(`13-1 ${y}`, { values: v }, { nj_gross_income: 12000, nj_exemptions: 2000, nj_taxable_income: 10000, nj_tax_before_credits: 0 });
    check(`13-1 ${y} old table amount 140 (oracle)`, table(y, 10000), 140);
    // Cases 2-4: 19,999 / 20,000 -> 0; 20,001 -> 252 (table row 18,000-18,050).
    checkVals(`13-2 ${y}`, nj(y, [19999]), { nj_taxable_income: 17999, nj_tax_before_credits: 0 });
    checkVals(`13-3 ${y}`, nj(y, [20000]), { nj_taxable_income: 18000, nj_tax_before_credits: 0 });
    checkVals(`13-4 ${y}`, nj(y, [20001]), { nj_taxable_income: 18001, nj_tax_before_credits: 252 });
    check(`13-4 ${y} oracle row 18,000-18,050`, table(y, 18001), 252);
    // Case 5: 19,000, two children <= 5, NJ withholding W = 400: tax 0, refund = W + NJEITC + 2 x CTC.
    let r = nj(y, [{ workState: 'NJ', salary: 19000, withheld: { fed: null, ny: null, nj: 400 } }], { dependents: kids(2, 4) });
    v = r.values;
    checkVals(`13-5 ${y}`, r, { nj_exemptions: 5000, nj_taxable_income: 14000, nj_tax_before_credits: 0, nj_ctc: 2 * ctcPerKid,
      nj_eitc: I.roundHalfUp(0.4 * r.detail.federal.eic.credit), nj_total_tax: -(v.nj_eitc + 2 * ctcPerKid), nj_balance: -(400 + v.nj_eitc + 2 * ctcPerKid) });
    check(`13-5 ${y} federal EIC positive`, r.detail.federal.eic.credit > 0, true);
    // Case 6: same family at 20,001: line 42 15,001, table row 15,000-15,050 (oracle 210 in all three years).
    check(`13-6 ${y} oracle row 15,000-15,050`, table(y, 15001), 210);
    checkVals(`13-6 ${y}`, nj(y, [20001], { dependents: kids(2, 4) }), { nj_taxable_income: 15001, nj_tax_before_credits: table(y, 15001) });
    // Case 7: 18,000 with the spouse earning 10,000 in NY: tax 0, COJ credit 0 (table for 16,000 would be 224).
    check(`13-7 ${y} oracle row 16,000-16,050`, table(y, 16000), 224);
    checkVals(`13-7 ${y}`, nj(y, [{ workState: 'NY', salary: 10000 }, 8000]), { nj_gross_income: 18000, nj_taxable_income: 16000, nj_tax_before_credits: 0, nj_coj_credit: 0 });
    // Case 8 (one spouse 65+) is outside the engine: no age input for spouses, both assumed under 65 (spec "Scope and what is not covered").
    // Case 9: 12,000, both under 65, eligible property: no deduction, no $50 credit.
    checkVals(`13-9 ${y}`, nj(y, [12000], { propertyTax: 6000 }), { nj_tax_before_credits: 0, nj_property_deduction: 0, nj_uses_property_deduction: false, nj_property_credit: 0 });

    // Pins at line 29 = 19,999 / 20,000 / 20,001, without and with children.
    for (const deps of [[], kids(1, 4)]) {
      for (const g of [19999, 20000, 20001]) {
        const tag = `13-pin ${y} line29 ${g} kids ${deps.length}`;
        r = nj(y, [g], { dependents: deps }); v = r.values;
        const expTax = g <= 20000 ? 0 : I.njTax(g - 2000 - 1500 * deps.length, P[y].nj);
        checkVals(tag, r, { nj_gross_income: g, nj_taxable_income: g - 2000 - 1500 * deps.length, nj_tax_before_credits: expTax,
          nj_total_tax: expTax - v.nj_eitc - v.nj_ctc - v.nj_care_credit, nj_balance: v.nj_total_tax - v.nj_withheld });
        check(`${tag} tax above threshold positive`, g > 20000 ? expTax > 0 : true, true);
        check(`${tag} NJEITC = 40% federal EIC`, v.nj_eitc, I.roundHalfUp(0.4 * r.detail.federal.eic.credit));
        if (deps.length) {
          check(`${tag} NJ CTC paid`, v.nj_ctc, 2 * ctcPerKid);
          check(`${tag} NJEITC paid`, v.nj_eitc > 0, true);
          if (g <= 20000) check(`${tag} total NJ tax negative`, v.nj_total_tax < 0, true);
        }
        // Downstream (item 5): NJ income tax paid on federal Schedule A is max0 of the corrected NJ total.
        check(`${tag} federal SALT uses corrected NJ tax`, r.detail.stateIncomeTaxPaid.nj, Math.max(0, v.nj_total_tax));
      }
    }
    // Pins with a NY-working spouse: COJ credit 0 at or below the threshold, NY tax still positive in 2025.
    for (const g of [19999, 20000, 20001]) {
      r = nj(y, [{ workState: 'NY', salary: g - 1000 }, 1000]); v = r.values;
      const tag = `13-pin NY ${y} line29 ${g}`;
      check(`${tag} gross`, v.nj_gross_income, g);
      check(`${tag} NJ tax`, v.nj_tax_before_credits, g <= 20000 ? 0 : 252);
      // Above: line 44 = min(round(252 x NY share), NY tax) = NY tax here (NY tax < 252).
      check(`${tag} COJ credit`, v.nj_coj_credit, g <= 20000 ? 0 : Math.min(v.ny_tax, 252));
      if (y !== 2026) check(`${tag} NY tax positive (credit would have applied)`, v.ny_tax > 0, true);
    }
    // Property tax on each side of the threshold (item 4: line 29 more than 20,000).
    for (const g of [20000, 20001]) {
      const tag = `13-prop ${y} line29 ${g}`;
      v = nj(y, [g], { propertyTax: 5000 }).values;
      // Above: deduction 5,000 cuts line 42 from 18,001 to 13,001 (table 252 -> 182), benefit 70 >= 50, so the deduction wins.
      checkVals(tag, { values: v }, g <= 20000
        ? { nj_property_deduction: 0, nj_uses_property_deduction: false, nj_property_credit: 0, nj_taxable_income: 18000, nj_tax_before_credits: 0 }
        : { nj_property_deduction: 5000, nj_uses_property_deduction: true, nj_property_credit: 0, nj_taxable_income: 13001, nj_tax_before_credits: table(y, 13001) });
      v = nj(y, [g], { propertyTax: 1000 }).values;
      // Above: deduction 1,000 saves 252 - 238 = 14 < 50, so the $50 credit is taken instead.
      checkVals(`${tag} small`, { values: v }, g <= 20000
        ? { nj_property_deduction: 0, nj_uses_property_deduction: false, nj_property_credit: 0 }
        : { nj_property_deduction: 0, nj_uses_property_deduction: false, nj_property_credit: 50, nj_tax_before_credits: 252 });
    }
    check(`13-prop ${y} oracle row 13,000-13,050`, table(y, 13001), 182);
  }
  // Spouse-swap symmetry on 300 low-income households per year (line 29 mostly 0 to 40,000), own seed.
  let seed = 20261213;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const money = max => Math.round(rnd() * max * 100) / 100;
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const maybe = (p, f) => (rnd() < p ? f() : null);
  const spouse = () => ({ workState: pick(['NY', 'NY', 'NJ', 'NJ', 'none']), salary: money(pick([5000, 12000, 20000])),
    k401: money(2000), healthPremiums: money(2000), withheld: { fed: maybe(0.5, () => money(2000)), ny: maybe(0.5, () => money(600)), nj: maybe(0.5, () => money(400)) } });
  const SWAPPED = /_(a|b)$/;
  let mismatches = 0, households = 0, atOrBelow = 0;
  for (const year of YEARS) {
    for (let n = 0; n < 300; n++) {
      const ordDividends = money(800);
      const input = {
        year, spouses: [spouse(), spouse()], dcfsa: { amount: rnd() < 0.3 ? money(3000) : 0, spouse: pick([0, 1]) },
        dependents: Array.from({ length: pick([0, 0, 1, 2, 3]) }, () => ({ age: Math.floor(rnd() * 24), student: rnd() < 0.3 })),
        childcare: money(6000), interest: money(500), ordDividends, qualDividends: money(ordDividends),
        stGains: money(500), ltGains: money(2000), donations: money(800), propertyTax: rnd() < 0.5 ? money(6000) : 0, mortgageInterest: money(5000)
      };
      const swapped = JSON.parse(JSON.stringify(input));
      swapped.spouses.reverse();
      swapped.dcfsa.spouse = 1 - input.dcfsa.spouse;
      const a = E.computeTaxes(input).values, b = E.computeTaxes(swapped).values;
      households++;
      if (a.nj_gross_income <= 20000) atOrBelow++;
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        const other = SWAPPED.test(k) ? k.replace(SWAPPED, (_, s) => (s === 'a' ? '_b' : '_a')) : k;
        if (a[k] !== b[other] && mismatches++ < 10) failures.push({ name: `13 swap household ${n} (${year}) ${k} vs swapped ${other}`, actual: b[other], expected: a[k] });
      }
    }
  }
  check(`13 spouse swap: ${households} low-income households, mismatching keys`, mismatches, 0);
  check('13 spouse swap: most households at or below 20,000', atOrBelow > households / 2, true);
}

// ============================================================ NY 2026 gifts, no federal floor by default
// 2026 MFJ, spouse A works in NY, no dependents, no investment income, so NYAGI = federal AGI = A's salary.
// A's NY withholding W is set so Schedule A / IT-196 line 5 = W + NY DBL 31.20 + NY PFL 411.91 (both at their
// 2026 caps for salaries >= 95,351) = a round number. NY standard deduction 16,050; IT-196 line 19 = line 16.
// At FAGI <= 408,850: line 40 = 9 + 15 + 19, line 41 = line 5, so line 42 = property tax + mortgage + gifts.
{
  const OPT_F = { ny2026CharityUsesFederalFloor: false }, OPT_T = { ny2026CharityUsesFederalFloor: true };
  const ny26 = (salaryA, line5, extra, options, spouseB) => run(2026, Object.assign({
    spouses: [{ workState: 'NY', salary: salaryA, withheld: { fed: null, ny: Math.round((line5 - 443.11) * 100) / 100, nj: 0 } }]
      .concat(spouseB ? [spouseB] : []) }, extra, options === undefined ? {} : { options }));
  const it196 = r => r.detail.ny.it196.lines;
  const cases = [];

  // A10-1 floor decides whether NY itemizes. Salary 100,000, property 10,000, gifts 6,300, line 5 = 5,000.
  //   false: line 19 = 6,300; line 42 = 10,000 + 6,300 = 16,300 > 16,050 -> itemizes; line 33 16,300; TI 83,700.
  //     NYAGI 100,000 <= 107,650 and TI >= 65,000 -> rate schedule: 1,174 + 5.4% x (83,700 - 27,900) = 4,187.20 -> 4,187.
  //     Household credit 0 (AGI over the table); income % 1.0000 -> NY tax 4,187.
  //   true:  line 19 = 6,300 - 0.5% x 100,000 = 5,800; line 42 15,800 < 16,050 -> standard; TI 83,950;
  //     1,174 + 5.4% x 56,050 = 4,200.70 -> 4,201.
  //   Federal (both): itemized 5,000 + 10,000 + 5,800 = 20,800 < 32,200 -> standard + 170(p) 2,000.
  {
    const ex = { propertyTax: 10000, donations: 6300 };
    const f = ny26(100000, 5000, ex, OPT_F), t = ny26(100000, 5000, ex, OPT_T);
    check('A10-1 false IT-196 line 19', it196(f)[19], 6300);
    check('A10-1 false IT-196 line 49', it196(f)[49], 16300);
    checkVals('A10-1 false', f, { ny_itemizes: true, ny_deduction: 16300, ny_taxable_income: 83700, ny_tax_before_credits: 4187,
      ny_income_pct: 1, ny_tax: 4187, fed_itemizes: false, fed_charity_deduction: 2000 });
    check('A10-1 true IT-196 line 19', it196(t)[19], 5800);
    checkVals('A10-1 true', t, { ny_itemizes: false, ny_deduction: 16050, ny_taxable_income: 83950, ny_tax: 4201,
      fed_itemizes: false, fed_charity_deduction: 2000 });
    cases.push([100000, 5000, ex]);
  }

  // A10-2 high-income reduction, Worksheet 3. Salary 230,000, property 20,000, mortgage 10,000, gifts 20,000, line 5 = 15,000.
  //   line 42 = 20,000 + 10,000 + 20,000 = 50,000 = line 45. Line 46 = (min(230,000 - 200,000, 50,000) / 50,000 = 0.6000)
  //   x 25% x 50,000 = 7,500; line 47 = 42,500 = line 49 = IT-203 line 33. TI 230,000 - 42,500 = 187,500.
  //   (true would use 20,000 - 1,150 = 18,850 on line 19.)
  {
    const ex = { propertyTax: 20000, mortgageInterest: 10000, donations: 20000 };
    const f = ny26(230000, 15000, ex, OPT_F);
    const L = it196(f);
    check('A10-2 false IT-196 line 19', L[19], 20000);
    check('A10-2 false IT-196 line 42', L[42], 50000);
    check('A10-2 false IT-196 line 46', L[46], 7500);
    check('A10-2 false IT-196 line 47', L[47], 42500);
    checkVals('A10-2 false', f, { ny_itemizes: true, ny_deduction: 42500, ny_taxable_income: 187500 });
    check('A10-2 true IT-196 line 19', it196(ny26(230000, 15000, ex, OPT_T))[19], 18850);
    cases.push([230000, 15000, ex]);
  }

  // A10-3 NYAGI over $1,000,000. Salary 1,500,000, property 30,000, mortgage 20,000, gifts 40,000, line 5 = 100,000.
  //   false: line 19 = 40,000; line 47 = 50% x line 19 = 20,000 (all other itemized deductions drop out);
  //     line 33 = max(16,050, 20,000) = 20,000; TI 1,480,000.
  //   true:  line 19 = 40,000 - 0.5% x 1,500,000 = 32,500; line 47 = 16,250; line 33 16,250; TI 1,483,750.
  {
    const ex = { propertyTax: 30000, mortgageInterest: 20000, donations: 40000 };
    const f = ny26(1500000, 100000, ex, OPT_F), t = ny26(1500000, 100000, ex, OPT_T);
    check('A10-3 false IT-196 line 19', it196(f)[19], 40000);
    check('A10-3 false IT-196 line 47', it196(f)[47], 20000);
    checkVals('A10-3 false', f, { ny_itemizes: true, ny_deduction: 20000, ny_taxable_income: 1480000, fed_charity_deduction: 32500 });
    check('A10-3 true IT-196 line 47', it196(t)[47], 16250);
    checkVals('A10-3 true', t, { ny_itemizes: true, ny_deduction: 16250, ny_taxable_income: 1483750, fed_charity_deduction: 32500 });
    cases.push([1500000, 100000, ex]);
  }

  // A10-4 donations above 60% of AGI. Salary 100,000, property 5,000, gifts 80,000, line 5 = 3,000.
  //   60% x 100,000 = 60,000 cap (carryover not modelled). false: line 19 = 60,000; line 42 = 5,000 + 60,000 = 65,000;
  //   NYAGI 100,000 -> no line 46; line 33 65,000; TI 35,000 < 65,000 -> NY tax table, midpoint 35,025:
  //   3.9% x 17,150 = 668.85; 4.4% x 6,450 = 283.80; 5.15% x 4,300 = 221.45; 5.4% x 7,125 = 384.75; sum 1,558.85 -> 1,559.
  //   true: line 19 = 60,000 - 500 = 59,500; line 33 64,500; TI 35,500, midpoint 35,525: 1,558.85 + 5.4% x 500 = 1,585.85 -> 1,586.
  //   Federal (both): floor applies, Schedule A gifts 59,500; itemized 3,000 + 5,000 + 59,500 = 67,500 -> itemizes.
  {
    const ex = { propertyTax: 5000, donations: 80000 };
    const f = ny26(100000, 3000, ex, OPT_F), t = ny26(100000, 3000, ex, OPT_T);
    check('A10-4 false IT-196 line 19', it196(f)[19], 60000);
    checkVals('A10-4 false', f, { ny_itemizes: true, ny_deduction: 65000, ny_taxable_income: 35000, ny_tax: 1559,
      fed_itemizes: true, fed_charity_deduction: 59500, fed_itemized_total: 67500 });
    check('A10-4 false clamp warning', f.warnings.some(w => /60% of federal AGI/.test(w)), true);
    checkVals('A10-4 true', t, { ny_deduction: 64500, ny_taxable_income: 35500, ny_tax: 1586, fed_charity_deduction: 59500 });
    cases.push([100000, 3000, ex]);
  }

  // A10-5 two earners, income percentage. A NY 120,000, B NJ 80,000 (NJ withholding 3,000); property 12,000,
  //   mortgage 8,000, gifts 10,000. FAGI = NYAGI 200,000 (not over 200,000 -> no line 46).
  //   false: line 42 = 12,000 + 8,000 + 10,000 = 30,000; line 33 30,000; TI 170,000.
  //   NYAGI > 107,650 and TI over 161,550 -> recapture worksheet: L3 = 8,391 + 5.9% x 8,450 = 8,889.55; L4 333; L5 807;
  //   L6 = 200,000 - 161,550 = 38,450; L8 = 38,450 / 50,000 = 0.7690; L9 = 807 x 0.769 = 620.583;
  //   L10 = 8,889.55 + 333 + 620.583 = 9,843.133 -> 9,843. Income % 120,000 / 200,000 = 0.6000; NY tax 5,905.80 -> 5,906.
  //   true: gifts 10,000 - 1,000 = 9,000; line 33 29,000; TI 171,000.
  {
    const ex = { propertyTax: 12000, mortgageInterest: 8000, donations: 10000 };
    const B = { workState: 'NJ', salary: 80000, withheld: { fed: null, ny: 0, nj: 3000 } };
    const f = ny26(120000, 8000, ex, OPT_F, B), t = ny26(120000, 8000, ex, OPT_T, B);
    check('A10-5 false IT-196 line 19', it196(f)[19], 10000);
    checkVals('A10-5 false', f, { ny_federal_agi: 200000, ny_deduction: 30000, ny_taxable_income: 170000, ny_tax_before_credits: 9843,
      ny_income_pct: 0.6, ny_tax: 5906 });
    checkVals('A10-5 true', t, { ny_deduction: 29000, ny_taxable_income: 171000 });
    cases.push([120000, 8000, ex, B]);
  }

  // A10-6 Pease worksheet and full Worksheet 3. Salary 450,000, property 20,000, mortgage 30,000, gifts 25,000, line 5 = 30,000.
  //   false: total = (30,000 + 20,000) + 30,000 + 25,000 = 105,000. Pease: 80% x 105,000 = 84,000;
  //   3% x (450,000 - 408,850 = 41,150) = 1,234.50; smaller 1,234.50; line 40 = 103,765.50 -> 103,766.
  //   Line 41 Worksheet 2: 1,234.50 / 105,000 = 0.0118; 30,000 x 0.0118 = 354; line 41 = 29,646.
  //   Line 42 = 103,766 - 29,646 = 74,120. Line 46 = (min(250,000, 50,000) / 50,000 = 1) x 25% x 74,120 = 18,530.
  //   Line 47 = 55,590 = line 33; TI 450,000 - 55,590 = 394,410.
  {
    const ex = { propertyTax: 20000, mortgageInterest: 30000, donations: 25000 };
    const f = ny26(450000, 30000, ex, OPT_F);
    const L = it196(f);
    check('A10-6 false IT-196 line 19', L[19], 25000);
    check('A10-6 false IT-196 line 40', L[40], 103766);
    check('A10-6 false IT-196 line 41', L[41], 29646);
    check('A10-6 false IT-196 line 42', L[42], 74120);
    check('A10-6 false IT-196 line 46', L[46], 18530);
    checkVals('A10-6 false', f, { ny_deduction: 55590, ny_taxable_income: 394410, fed_charity_deduction: 25000 - 2250 });
    cases.push([450000, 30000, ex]);
  }

  // Missing option = false: options object without the key, empty options, no options at all (niit default prorate).
  // Federal Schedule A is the same either way when NY withholding is entered.
  cases.forEach(([s, l5, ex, B], k) => {
    const tag = `A10 default case ${k + 1}`;
    const f = JSON.stringify(ny26(s, l5, ex, { ny2026CharityUsesFederalFloor: false, niitStateTaxAllocation: 'prorate' }, B));
    check(`${tag} no options = explicit false`, JSON.stringify(ny26(s, l5, ex, undefined, B)), f);
    check(`${tag} empty options = explicit false`, JSON.stringify(ny26(s, l5, ex, {}, B)), f);
    check(`${tag} options without the key = explicit false`, JSON.stringify(ny26(s, l5, ex, { niitStateTaxAllocation: 'prorate' }, B)), f);
    const vf = ny26(s, l5, ex, OPT_F, B).values, vt = ny26(s, l5, ex, OPT_T, B).values;
    const fedKeys = Object.keys(vf).filter(x => /^fed_/.test(x));
    check(`${tag} federal values independent of the option`, fedKeys.every(x => vf[x] === vt[x]), true);
  });
  // 2025: the option has no effect (same household as A10-1 and A10-3).
  for (const y of [2025]) {
    for (const [s, ex] of [[100000, { propertyTax: 10000, donations: 6300 }], [1500000, { propertyTax: 30000, mortgageInterest: 20000, donations: 40000 }]]) {
      const mk = o => JSON.stringify(run(y, Object.assign({ spouses: [{ workState: 'NY', salary: s }] }, ex, o === undefined ? {} : { options: o })));
      const base = mk(OPT_T);
      check(`A10 ${y} salary ${s} false = true`, mk(OPT_F), base);
      check(`A10 ${y} salary ${s} missing = true`, mk(undefined), base);
    }
  }
}

// ============================================================ payroll health FSA
{
  const YEARS = [2025, 2026];
  const LIMIT = { 2025: 3300, 2026: 3400 };   // RP24-40 sec 3.16, RP25-32 sec 4.15
  const BOTH = 'Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions for both spouses; only a limited-purpose FSA allows both.';
  // spec "Validation and clamps" check 6: the limit is per plan year; above it the amount is used as entered, with this warning.
  const overMsg = (tag, y) => `${tag} health FSA above the ${y} plan-year limit of $${LIMIT[y]}; used as entered.`;
  const FSA_KEYS = /^health_fsa_/;
  const withoutFsaKeys = v => JSON.stringify(Object.keys(v).filter(k => !FSA_KEYS.test(k)).reduce((o, k) => (o[k] = v[k], o), {}));
  const count = (r, m) => r.warnings.filter(w => w === m).length;
  const takeHomeIdentity = (r, pretax) => r.values.gross_income - r.values.total_tax - pretax;

  for (const y of YEARS) {
    const L = LIMIT[y];
    check(`A11 PARAMS ${y} healthFsaLimit`, P[y].healthFsaLimit, L);

    // NY worker, health FSA 2,000 under the limit. Box 1 = SS/Medicare wages = 100,000 - 2,000 = 98,000; NJ wages 100,000;
    // NY source = box 1 = 98,000; COJ line 1 = min(98,000, 100,000) = 98,000. SS 98,000 x 6.2% = 6,076.00; Medicare x 1.45% = 1,421.00.
    { const r = run(y, { spouses: [{ workState: 'NY', salary: 100000, healthFsa: 2000 }] });
      const base = run(y, { spouses: [{ workState: 'NY', salary: 100000 }] });
      const w = r.detail.wages[0];
      check(`A11 ${y} NY box 1`, w.box1, 98000); check(`A11 ${y} NY SS/Medicare wages`, w.ssMedicareWages, 98000);
      check(`A11 ${y} NY NJ wages`, w.njWages, 100000);
      check(`A11 ${y} NY SS cents`, r.detail.payroll[0].ss, 6076); check(`A11 ${y} NY Medicare cents`, r.detail.payroll[0].medicare, 1421);
      checkVals(`A11 ${y} NY`, r, { fed_wages: 98000, fed_wages_a: 98000, ny_source_wages_a: 98000, ny_source_income: 98000, nj_wages_a: 100000,
        nj_gross_income: 100000, nj_income_taxed_by_ny: 98000, ss_a: 6076, medicare_a: 1421, health_fsa_a: 2000, health_fsa_b: 0,
        health_fsa_total: 2000, hsa_total: 0, ny_sdi_a: base.values.ny_sdi_a, ny_pfl_a: base.values.ny_pfl_a,
        take_home: takeHomeIdentity(r, 2000) });
      check(`A11 ${y} NY no warnings`, r.warnings.length, base.warnings.length);
      // Identical to the same amount entered as health premiums (spec "Wage definitions").
      check(`A11 ${y} NY equals health premiums`, withoutFsaKeys(r.values), withoutFsaKeys(run(y, { spouses: [{ workState: 'NY', salary: 100000, healthPremiums: 2000 }] }).values));
      check(`A11 ${y} NY take_home lower than base by less than the FSA`, base.values.take_home - r.values.take_home > 0 && base.values.take_home - r.values.take_home < 2000, true);
    }
    // NJ worker, health FSA 1,500. Box 1 = SS/Medicare wages = 78,500; NJ wages 80,000 (TB-39(R) ex. 2); NY source 0.
    // SS 78,500 x 6.2% = 4,867.00; Medicare 78,500 x 1.45% = 1,138.25. NJ UI/WF, TDI, FLI on gross: same as without the FSA.
    { const r = run(y, { spouses: [{ workState: 'NJ', salary: 80000, healthFsa: 1500 }] });
      const base = run(y, { spouses: [{ workState: 'NJ', salary: 80000 }] });
      const w = r.detail.wages[0];
      check(`A11 ${y} NJ box 1`, w.box1, 78500); check(`A11 ${y} NJ SS/Medicare wages`, w.ssMedicareWages, 78500);
      check(`A11 ${y} NJ NJ wages`, w.njWages, 80000);
      check(`A11 ${y} NJ SS cents`, r.detail.payroll[0].ss, 4867); check(`A11 ${y} NJ Medicare cents`, r.detail.payroll[0].medicare, 1138.25);
      checkVals(`A11 ${y} NJ`, r, { fed_wages: 78500, ny_source_wages_a: 0, ny_source_income: 0, nj_wages_a: 80000, ss_a: 4867, medicare_a: 1138,
        health_fsa_a: 1500, health_fsa_total: 1500, nj_ui_a: base.values.nj_ui_a, nj_tdi_a: base.values.nj_tdi_a, nj_fli_a: base.values.nj_fli_a,
        nj_gross_income: base.values.nj_gross_income, nj_taxable_income: base.values.nj_taxable_income,
        nj_tax_before_credits: base.values.nj_tax_before_credits, take_home: takeHomeIdentity(r, 1500) });
      check(`A11 ${y} NJ equals health premiums`, withoutFsaKeys(r.values), withoutFsaKeys(run(y, { spouses: [{ workState: 'NJ', salary: 80000, healthPremiums: 1500 }] }).values));
    }
    // Exactly at the limit: counted in full, no warning. $1 above: used as entered, one warning, and the
    // values equal the same amount entered as health premiums.
    for (const [i, tag] of [[0, 'Spouse 1'], [1, 'Spouse 2']]) {
      const sps = (k, amt) => { const sp = [{ workState: 'NY', salary: 60000 }, { workState: 'NJ', salary: 100000 }]; sp[i] = { workState: 'NJ', salary: 100000, [k]: amt }; return sp; };
      const mk = amt => run(y, { spouses: sps('healthFsa', amt) });
      const at = mk(L), over = mk(L + 1), sfx = i === 0 ? 'a' : 'b';
      checkVals(`A11 ${y} ${tag} at ${L}`, at, { ['health_fsa_' + sfx]: L, health_fsa_total: L, ['fed_wages_' + sfx]: 100000 - L, ['nj_wages_' + sfx]: 100000 });
      check(`A11 ${y} ${tag} at ${L} no limit warning`, at.warnings.some(m => /health FSA above/.test(m)), false);
      checkVals(`A12 ${y} ${tag} at ${L + 1} used as entered`, over, { ['health_fsa_' + sfx]: L + 1, health_fsa_total: L + 1,
        ['fed_wages_' + sfx]: 100000 - L - 1, ['nj_wages_' + sfx]: 100000 });
      check(`A12 ${y} ${tag} at ${L + 1} SS/Medicare wages`, over.detail.wages[i].ssMedicareWages, 100000 - L - 1);
      check(`A12 ${y} ${tag} at ${L + 1} equals health premiums`, withoutFsaKeys(over.values), withoutFsaKeys(run(y, { spouses: sps('healthPremiums', L + 1) }).values));
      check(`A12 ${y} ${tag} at ${L + 1} warning`, count(over, overMsg(tag, y)), 1);
      check(`A12 ${y} ${tag} at ${L + 1} only that warning added`, over.warnings.length, at.warnings.length + 1);
    }
    // Both spouses: A NY 90,000 FSA 1,000; B NJ 70,000 FSA L + 500, used as entered. Limit is per employee, not per household.
    { const r = run(y, { spouses: [{ workState: 'NY', salary: 90000, healthFsa: 1000 }, { workState: 'NJ', salary: 70000, healthFsa: L + 500 }] });
      checkVals(`A12 ${y} both`, r, { health_fsa_a: 1000, health_fsa_b: L + 500, health_fsa_total: 1500 + L, fed_wages: 160000 - 1500 - L,
        fed_wages_a: 89000, fed_wages_b: 69500 - L, ny_source_income: 89000, nj_wages_a: 90000, nj_wages_b: 70000, nj_gross_income: 160000,
        take_home: takeHomeIdentity(r, 1500 + L) });
      check(`A12 ${y} both SS/Medicare wages B`, r.detail.wages[1].ssMedicareWages, 69500 - L);
      check(`A11 ${y} both warning spouse 2 only`, count(r, overMsg('Spouse 2', y)) === 1 && count(r, overMsg('Spouse 1', y)) === 0, true);
      // Under the limit for each spouse, over a single limit together: no clamp.
      const t = run(y, { spouses: [{ workState: 'NJ', salary: 90000, healthFsa: L }, { workState: 'NJ', salary: 70000, healthFsa: L }] });
      checkVals(`A11 ${y} both at limit`, t, { health_fsa_total: 2 * L, fed_wages: 160000 - 2 * L });
      check(`A11 ${y} both at limit no warning`, t.warnings.some(m => /health FSA above/.test(m)), false);
    }
    // Health FSA plus HSA: one warning per household, numbers = the sum of both effects.
    // A NJ 100,000, HSA 3,000, FSA 2,000: box 1 = SS wages = 95,000; NJ wages 100,000.
    { const r = run(y, { spouses: [{ workState: 'NJ', salary: 100000, hsa: 3000, healthFsa: 2000 }] });
      checkVals(`A11 ${y} FSA+HSA`, r, { fed_wages: 95000, nj_wages_a: 100000, hsa_total: 3000, health_fsa_total: 2000, take_home: takeHomeIdentity(r, 5000) });
      check(`A11 ${y} FSA+HSA SS/Medicare wages`, r.detail.wages[0].ssMedicareWages, 95000);
      check(`A11 ${y} FSA+HSA warning once`, count(r, BOTH), 1);
      check(`A11 ${y} FSA+HSA equals HSA + premiums`, withoutFsaKeys(r.values),
        withoutFsaKeys(run(y, { spouses: [{ workState: 'NJ', salary: 100000, hsa: 3000, healthPremiums: 2000 }] }).values));
      // Split across spouses (FSA on A, HSA on B), both spouses with both: still exactly one warning.
      const s = run(y, { spouses: [{ workState: 'NY', salary: 80000, healthFsa: 1000 }, { workState: 'NJ', salary: 80000, hsa: 2000 }] });
      check(`A11 ${y} FSA A + HSA B warning once`, count(s, BOTH), 1);
      checkVals(`A11 ${y} FSA A + HSA B`, s, { fed_wages: 157000, fed_wages_a: 79000, fed_wages_b: 78000, health_fsa_a: 1000, hsa_b: 2000 });
      const d = run(y, { spouses: [{ workState: 'NJ', salary: 80000, healthFsa: 1000, hsa: 1000 }, { workState: 'NJ', salary: 80000, healthFsa: 1000, hsa: 1000 }] });
      check(`A11 ${y} both have both warning once`, count(d, BOTH), 1);
      // No warning with only one of them, or when the HSA is forced to 0 (spouse with no work state).
      check(`A11 ${y} FSA only no both-warning`, count(run(y, { spouses: [{ workState: 'NJ', salary: 80000, healthFsa: 1000 }] }), BOTH), 0);
      check(`A11 ${y} HSA only no both-warning`, count(run(y, { spouses: [{ workState: 'NJ', salary: 80000, hsa: 1000 }] }), BOTH), 0);
      check(`A11 ${y} HSA forced to 0 no both-warning`, count(run(y, { spouses: [{ workState: 'NJ', salary: 80000, healthFsa: 1000 }, { workState: 'none', hsa: 1000 }] }), BOTH), 0);
    }
    // Salary clamp order (spec "Validation and clamps" check 7): HSA, health premiums, health FSA, dependent care FSA, 401(k).
    // Salary 10,000; HSA 2,000; premiums 3,000; FSA 3,000; DCFSA 3,000 (child 4, childcare 5,000); 401(k) K.
    { const hh = k401 => run(y, { spouses: [{ workState: 'NJ', salary: 10000, hsa: 2000, healthPremiums: 3000, healthFsa: 3000, k401 }],
        dcfsa: { amount: 3000, spouse: 0 }, dependents: kids(4), childcare: 5000 });
      const MSG = 'Spouse 1 pre-tax amounts exceed salary; reduced in order HSA, health premiums, health FSA, dependent care FSA, 401(k).';
      // K 4,000: over by 5,000 -> HSA 0, premiums 0, FSA kept. Box 1 = 10,000 - 4,000 - 3,000 - 3,000 = 0; SS 10,000 - 3,000 - 3,000 = 4,000.
      let r = hh(4000), w = r.detail.wages[0];
      check(`A11 ${y} clamp 5,000 box 1`, w.box1, 0); check(`A11 ${y} clamp 5,000 SS wages`, w.ssMedicareWages, 4000);
      check(`A11 ${y} clamp 5,000 NJ wages`, w.njWages, 6000);
      checkVals(`A11 ${y} clamp 5,000`, r, { hsa_a: 0, health_fsa_a: 3000, take_home: takeHomeIdentity(r, 4000 + 3000 + 3000) });
      check(`A11 ${y} clamp warning`, count(r, MSG), 1);
      check(`A11 ${y} clamp no both-warning (HSA cut to 0)`, count(r, BOTH), 0);
      // K 5,000: over by 6,000 -> FSA 3,000 -> 2,000. Box 1 = 10,000 - 5,000 - 2,000 - 3,000 = 0; SS 10,000 - 2,000 - 3,000 = 5,000.
      r = hh(5000); w = r.detail.wages[0];
      check(`A11 ${y} clamp 6,000 box 1`, w.box1, 0); check(`A11 ${y} clamp 6,000 SS wages`, w.ssMedicareWages, 5000);
      check(`A11 ${y} clamp 6,000 NJ wages`, w.njWages, 5000);
      checkVals(`A11 ${y} clamp 6,000`, r, { health_fsa_a: 2000, health_fsa_total: 2000, take_home: takeHomeIdentity(r, 5000 + 2000 + 3000) });
      // K 8,000: over by 9,000 -> FSA 0, DCFSA 3,000 -> 2,000, 401(k) kept. Box 1 = 10,000 - 8,000 - 2,000 = 0; SS 8,000; NJ 2,000.
      r = hh(8000); w = r.detail.wages[0];
      check(`A11 ${y} clamp 9,000 box 1`, w.box1, 0); check(`A11 ${y} clamp 9,000 SS wages`, w.ssMedicareWages, 8000);
      check(`A11 ${y} clamp 9,000 NJ wages`, w.njWages, 2000);
      checkVals(`A11 ${y} clamp 9,000`, r, { health_fsa_a: 0, health_fsa_total: 0, take_home: takeHomeIdentity(r, 8000 + 2000) });
      // No HSA: the warning lists the remaining order.
      // Salary 2,000, premiums 3,000, FSA 3,000: over by 4,000 -> premiums 0 (cut 3,000), FSA 2,000 (cut 1,000); box 1 0.
      const n = run(y, { spouses: [{ workState: 'NJ', salary: 2000, healthPremiums: 3000, healthFsa: 3000 }] });
      check(`A11 ${y} clamp no HSA warning`, count(n, 'Spouse 1 pre-tax amounts exceed salary; reduced in order health premiums, health FSA, dependent care FSA, 401(k).'), 1);
      checkVals(`A11 ${y} clamp no HSA`, n, { health_fsa_a: 2000, fed_wages: 0 });
      // Above the limit only the salary clamp cuts. Salary 2,000, FSA L + 100 -> salary clamp 2,000. Both warnings.
      const q = run(y, { spouses: [{ workState: 'NJ', salary: 2000, healthFsa: L + 100 }] });
      checkVals(`A12 ${y} over limit then salary`, q, { health_fsa_a: 2000, fed_wages: 0 });
      check(`A12 ${y} over limit then salary warnings`, count(q, overMsg('Spouse 1', y)) === 1 &&
        count(q, 'Spouse 1 pre-tax amounts exceed salary; reduced in order health premiums, health FSA, dependent care FSA, 401(k).') === 1, true);
      // Far above the limit: salary 20,000, FSA 25,000 -> 20,000 (salary clamp only); box 1 = SS/Medicare wages = 0; NJ wages 20,000.
      const far = run(y, { spouses: [{ workState: 'NJ', salary: 20000, healthFsa: 25000 }] });
      checkVals(`A12 ${y} far above`, far, { health_fsa_a: 20000, health_fsa_total: 20000, fed_wages: 0, nj_wages_a: 20000, ss_a: 0, medicare_a: 0,
        take_home: takeHomeIdentity(far, 20000) });
      check(`A12 ${y} far above SS/Medicare wages`, far.detail.wages[0].ssMedicareWages, 0);
      check(`A12 ${y} far above warnings`, count(far, overMsg('Spouse 1', y)) === 1 && far.warnings.some(m => /exceed salary/.test(m)), true);
      // Above the limit, salary fits: salary 5,000, FSA L + 100 used as entered, no salary warning.
      const f = run(y, { spouses: [{ workState: 'NJ', salary: 5000, healthFsa: L + 100 }] });
      checkVals(`A12 ${y} over limit only`, f, { health_fsa_a: L + 100, fed_wages: 4900 - L });
      check(`A12 ${y} over limit only: no salary warning`, f.warnings.some(m => /exceed salary/.test(m)), false);
    }
    // Spouse with no work state: treated like health premiums (salary is 0, the salary clamp cuts it to 0 with the
    // salary-clamp warning); every other value equals the household without the field.
    { const plain = run(y, { spouses: [{ workState: 'NY', salary: 120000 }, { workState: 'none' }] });
      const r = run(y, { spouses: [{ workState: 'NY', salary: 120000 }, { workState: 'none', healthFsa: 1000 }] });
      checkVals(`A11 ${y} none`, r, { health_fsa_b: 0, health_fsa_total: 0 });
      check(`A11 ${y} none warning`, count(r, 'Spouse 2 pre-tax amounts exceed salary; reduced in order health premiums, health FSA, dependent care FSA, 401(k).'), 1);
      check(`A11 ${y} none values identical`, JSON.stringify(r.values), JSON.stringify(plain.values));
      const p = run(y, { spouses: [{ workState: 'NY', salary: 120000 }, { workState: 'none', healthPremiums: 1000 }] });
      check(`A11 ${y} none same as premiums`, JSON.stringify(r.values), JSON.stringify(p.values));
    }
    // Missing field = 0: missing, 0, null, '' and an explicit 0 on both spouses give identical results (values, warnings, detail).
    for (const [k, hh] of [
      [1, { spouses: [{ workState: 'NY', salary: 150000, hsa: 3000 }, { workState: 'NJ', salary: 60000 }], dependents: kids(3, 15), childcare: 8000, dcfsa: { amount: 3000, spouse: 1 } }],
      [2, { spouses: [{ workState: 'NJ', salary: 40000, healthPremiums: 2000 }], dependents: kids(10), interest: 500 }],
      [3, { spouses: [{ workState: 'NY', salary: 400000, k401: 20000 }, { workState: 'NY', salary: 250000 }], ltGains: 50000, propertyTax: 20000, donations: 10000 }]
    ]) {
      const base = JSON.stringify(run(y, hh));
      for (const v of [0, null, '']) {
        const sp = hh.spouses.map(s => Object.assign({}, s, { healthFsa: v }));
        check(`A11 ${y} missing ${k} = ${JSON.stringify(v)}`, JSON.stringify(run(y, Object.assign({}, hh, { spouses: sp }))), base);
      }
      checkVals(`A11 ${y} missing ${k}`, JSON.parse(base), { health_fsa_a: 0, health_fsa_b: 0, health_fsa_total: 0 });
      // Negative -> 0 with the usual warning, values unchanged.
      const neg = run(y, Object.assign({}, hh, { spouses: hh.spouses.map((s, i) => i === 0 ? Object.assign({}, s, { healthFsa: -50 }) : s) }));
      check(`A11 ${y} negative ${k} values`, JSON.stringify(neg.values), JSON.stringify(JSON.parse(base).values));
      check(`A11 ${y} negative ${k} warning`, count(neg, 'Spouse 1 health FSA was negative; set to 0.'), 1);
    }
  }

  // ---- End-to-end households, hand-computed with payroll HSA (12-H1, 12-H2, 12-H5 above). Health FSA at the limit plus
  // health premiums for the rest gives the same box 1, SS/Medicare and NJ wages as the HSA did, so every tax value is unchanged;
  // take_home subtracts the FSA and premiums instead of the HSA.
  { // 12-H1 2025: A NY 150,000; FSA 3,300 + premiums 5,250 = 8,550.
    const r = run(2025, { spouses: [{ workState: 'NY', salary: 150000, healthFsa: 3300, healthPremiums: 5250 }] });
    checkVals('A11-H1', r, { fed_wages: 141450, fed_agi: 141450, fed_taxable_income: 109950, fed_regular_tax: 14017, fed_amt: 0, fed_total_tax: 14017,
      payroll_total: 11207, ny_taxable_income: 125400, ny_tax: 6789, ny_source_wages_a: 141450, nj_gross_income: 150000, nj_tax_before_credits: 5402,
      nj_coj_credit: 5094, nj_total_tax: 308, total_tax: 32321, hsa_total: 0, health_fsa_total: 3300, take_home: 150000 - 32321 - 8550 });
    // Over the limit by 1,000 (4,300) is used as entered; FSA 4,300 + premiums 4,250 = 8,550 keeps every 12-H1 value.
    const o = run(2025, { spouses: [{ workState: 'NY', salary: 150000, healthFsa: 4300, healthPremiums: 4250 }] });
    checkVals('A12-H1 over', o, { fed_wages: 141450, fed_regular_tax: 14017, payroll_total: 11207, ny_tax: 6789, nj_total_tax: 308,
      total_tax: 32321, take_home: 150000 - 32321 - 8550, health_fsa_a: 4300 });
    check('A12-H1 over warning', count(o, overMsg('Spouse 1', 2025)), 1);
    // Same 4,300 with the original 5,250 premiums: 1,000 more pre-tax than 12-H1, so box 1 = 140,450 (was 141,450 under the clamp).
    const o2 = run(2025, { spouses: [{ workState: 'NY', salary: 150000, healthFsa: 4300, healthPremiums: 5250 }] });
    checkVals('A12-H1 over plus premiums', o2, { fed_wages: 140450, ny_source_wages_a: 140450, health_fsa_a: 4300, take_home: takeHomeIdentity(o2, 9550) });
  }
  { // 2026 NY worker above the health FSA limit: 12-H5 with FSA 3,875.50 + premiums 4,874.50 = 8,750 (same pre-tax total as the
    // 8,750 HSA), so every 12-H5 tax value holds; under the old clamp the FSA would have been 3,400 and box 1 475.50 higher.
    const r = run(2026, { spouses: [{ workState: 'NY', salary: 260000, healthFsa: 3875.50, healthPremiums: 4874.50 }] });
    checkVals('A12-H5 NY 3,875.50', r, { fed_wages: 251250, fed_taxable_income: 219050, fed_regular_tax: 37768, fed_addl_medicare: 11,
      fed_addl_medicare_withheld: 461, fed_total_tax: 37779, ss_a: 11439, medicare_a: 3643, payroll_total: 15525, ny_source_wages_a: 251250,
      ny_tax: 13876, nj_wages_a: 260000, nj_tax_before_credits: 12392, nj_coj_credit: 11975, nj_total_tax: 417, total_tax: 67597,
      health_fsa_a: 3876, health_fsa_total: 3876, take_home: 260000 - 67597 - 8750 });
    check('A12-H5 NY box 1 cents', r.detail.wages[0].box1, 251250);
    check('A12-H5 NY warning', count(r, overMsg('Spouse 1', 2026)), 1);
    // FSA alone, NY 100,000: box 1 = SS/Medicare wages = 96,124.50 -> 96,125; SS x 6.2% = 5,959.719 -> 5,959.72; Medicare x 1.45% = 1,393.805 -> 1,393.81; NJ wages 100,000.
    const s = run(2026, { spouses: [{ workState: 'NY', salary: 100000, healthFsa: 3875.50 }] });
    check('A12 NY 3,875.50 box 1', s.detail.wages[0].box1, 96124.50);
    check('A12 NY 3,875.50 SS cents', s.detail.payroll[0].ss, 5959.72); check('A12 NY 3,875.50 Medicare cents', s.detail.payroll[0].medicare, 1393.81);
    checkVals('A12 NY 3,875.50', s, { fed_wages: 96125, ny_source_wages_a: 96125, nj_wages_a: 100000, ss_a: 5960, medicare_a: 1394, health_fsa_a: 3876 });
  }
  { // 2026 NJ worker above the health FSA limit: A NJ 80,000, FSA 3,875.50 (limit 3,400; used as entered).
    // Fed: box 1 = 76,124.50 -> line 1z 76,125 = AGI; TI = 76,125 - 32,200 = 43,925 -> table row 43,900-43,950, midpoint 43,925 x 12% - 496 = 4,775.
    // Payroll: SS 76,124.50 x 6.2% = 4,719.72 -> 4,720; Medicare 1,103.81 -> 1,104; UI 0.3825% x 44,800 = 171.36 + WF 19.04 = 190.40 -> 190;
    //   TDI 0.19% x 80,000 = 152; FLI 0.23% x 80,000 = 184 (state bases stay gross). Total 6,349.93 -> 6,350.
    // NJ: wages 80,000 (TB-39(R) ex. 2); line 39 = 78,000 -> midpoint 78,025: 280 + 525 + 490 + 8,025 x 3.5% = 1,575.88 -> 1,576.
    // Total = 4,775 + 6,350 + 1,576 = 12,701. Take-home = 80,000 - 12,701 - 3,875.50 = 63,423.50 -> 63,424.
    const r = run(2026, { spouses: [{ workState: 'NJ', salary: 80000, healthFsa: 3875.50 }] });
    check('A12 NJ 3,875.50 box 1', r.detail.wages[0].box1, 76124.50);
    check('A12 NJ 3,875.50 SS cents', r.detail.payroll[0].ss, 4719.72); check('A12 NJ 3,875.50 Medicare cents', r.detail.payroll[0].medicare, 1103.81);
    checkVals('A12 NJ 3,875.50', r, { fed_wages: 76125, fed_agi: 76125, fed_taxable_income: 43925, fed_regular_tax: 4775, fed_total_tax: 4775,
      ss_a: 4720, medicare_a: 1104, nj_ui_a: 190, nj_tdi_a: 152, nj_fli_a: 184, payroll_total: 6350, nj_wages_a: 80000, nj_taxable_income: 78000,
      nj_tax_before_credits: 1576, nj_total_tax: 1576, ny_source_wages_a: 0, ny_tax: 0, total_tax: 12701, health_fsa_a: 3876, health_fsa_total: 3876,
      take_home: 63424 });
    check('A12 NJ 3,875.50 warning exact', JSON.stringify(r.warnings), JSON.stringify(['Spouse 1 health FSA above the 2026 plan-year limit of $3400; used as entered.']));
  }
  { // 12-H2 2025: A NJ 90,000; FSA 3,300 + premiums 1,000 = 4,300.
    const r = run(2025, { spouses: [{ workState: 'NJ', salary: 90000, healthFsa: 3300, healthPremiums: 1000 }] });
    checkVals('A11-H2', r, { fed_wages: 85700, fed_taxable_income: 54200, fed_regular_tax: 6030, fed_total_tax: 6030, ss_a: 5313, medicare_a: 1243,
      nj_ui_a: 184, nj_tdi_a: 207, nj_fli_a: 297, payroll_total: 7244, nj_wages_a: 90000, nj_taxable_income: 88000, nj_total_tax: 2088,
      ny_tax: 0, total_tax: 15362, health_fsa_a: 3300, take_home: 90000 - 15362 - 4300 });
  }
  { // 12-H5 2026: A NY 260,000; FSA 3,400 + premiums 5,350 = 8,750.
    const r = run(2026, { spouses: [{ workState: 'NY', salary: 260000, healthFsa: 3400, healthPremiums: 5350 }] });
    checkVals('A11-H5', r, { fed_taxable_income: 219050, fed_regular_tax: 37768, fed_addl_medicare: 11, fed_addl_medicare_withheld: 461,
      fed_total_tax: 37779, ss_a: 11439, medicare_a: 3643, payroll_total: 15525, ny_tax: 13876, nj_tax_before_credits: 12392,
      nj_coj_credit: 11975, nj_total_tax: 417, total_tax: 67597, health_fsa_total: 3400, take_home: 260000 - 67597 - 8750 });
  }
  // ---- Property checks over random households (own seed): spouse swap symmetry (item 7) and equivalence with health premiums (item 3).
  { let seed = 20261211;
    const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const money = max => Math.round(rnd() * max * 100) / 100;
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    const maybe = (p, f) => (rnd() < p ? f() : null);
    const spouse = () => ({ workState: pick(['NY', 'NY', 'NJ', 'NJ', 'none']), salary: money(pick([8000, 40000, 120000, 260000, 400000])),
      k401: money(25000), healthPremiums: money(8000), healthFsa: rnd() < 0.8 ? money(pick([2000, 3400, 5000])) : 0,
      hsa: rnd() < 0.5 ? money(pick([3000, 6000, 12000])) : 0, age55: rnd() < 0.4,
      withheld: { fed: maybe(0.5, () => money(40000)), ny: maybe(0.5, () => money(15000)), nj: maybe(0.5, () => money(10000)) } });
    const SWAPPED = /_(a|b)$/;
    let mismatches = 0, households = 0, clamped = 0, both = 0, salaryCut = 0, eqMismatch = 0, eqChecked = 0;
    for (const year of [2025, 2026]) {
      for (let n = 0; n < 300; n++) {
        const ordDividends = money(20000);
        const input = {
          year, hsaCoverage: pick(['family', 'self', undefined]), spouses: [spouse(), spouse()],
          dcfsa: { amount: rnd() < 0.4 ? money(8000) : 0, spouse: pick([0, 1]) },
          dependents: Array.from({ length: pick([0, 0, 1, 2, 3]) }, () => ({ age: Math.floor(rnd() * 24), student: rnd() < 0.3 })),
          childcare: money(15000), interest: money(10000), ordDividends, qualDividends: money(ordDividends),
          stGains: money(15000), ltGains: money(60000), donations: money(30000), propertyTax: money(25000), mortgageInterest: money(40000)
        };
        const swapped = JSON.parse(JSON.stringify(input));
        swapped.spouses.reverse();
        swapped.dcfsa.spouse = 1 - input.dcfsa.spouse;
        const ra = E.computeTaxes(input), a = ra.values, b = E.computeTaxes(swapped).values;
        if (ra.warnings.some(m => /health FSA above/.test(m))) clamped++;
        if (ra.warnings.includes(BOTH)) both++;
        if (ra.warnings.some(m => /health FSA, dependent care/.test(m))) salaryCut++;
        households++;
        for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
          const other = SWAPPED.test(k) ? k.replace(SWAPPED, (_, s) => (s === 'a' ? '_b' : '_a')) : k;
          if (a[k] !== b[other] && mismatches++ < 10) failures.push({ name: `A11 swap household ${n} (${year}) ${k} vs swapped ${other}`, actual: b[other], expected: a[k] });
        }
        // Equivalence: any FSA (above the limit too) moved into health premiums gives identical values (apart from the FSA keys).
        {
          const moved = JSON.parse(JSON.stringify(input));
          moved.spouses.forEach(s => { s.healthPremiums = s.healthPremiums + s.healthFsa; s.healthFsa = 0; });
          eqChecked++;
          if (withoutFsaKeys(a) !== withoutFsaKeys(E.computeTaxes(moved).values) && eqMismatch++ < 5)
            failures.push({ name: `A11 premiums equivalence household ${n} (${year})`, actual: 'differs', expected: 'identical' });
        }
      }
    }
    check(`A11 health FSA spouse swap: ${households} households, mismatching keys`, mismatches, 0);
    check(`A11 health FSA = premiums: ${eqChecked} households, mismatches`, eqMismatch, 0);
    check('A12 swap exercised the over-limit warning', clamped > 50, true);
    check('A11 swap exercised the FSA + HSA warning', both > 50, true);
    check('A11 swap exercised the salary clamp', salaryCut > 20, true);
  }
}

// ============================================================ filing statuses (docs/spec.md sections 1 to 15, by-status rows)
// Hand-computed from research/14 (federal), 15 (New Jersey), 16 (New York), 17 and 22 and the official
// table columns in tests/oracle-data/*-status-*.json. Status parameters come from I.statusParams(year, status).
{
  const SP = (y, st) => I.statusParams(y, st);
  const runS = (year, status, o) => run(year, Object.assign({ filingStatus: status }, o));
  const hasW = (res, w) => res.warnings.indexOf(w) >= 0;
  const r0 = res => res.returns[0].values, r1 = res => res.returns[1].values;
  const d0 = res => res.detail.returns[0], d1 = res => res.detail.returns[1];

  // ---------------------------------------------------------- official table columns (docs/spec.md section 15)
  // Federal Tax Table, every row of the single, MFJ, MFS and HoH columns (research/14 S4, S8; Pub 1040 2026).
  for (const y of [2025, 2026]) {
    const T = require(`./oracle-data/fed-table-status-${y}.json`);
    const cols = { single: 2, joint: 3, separate: 4, hoh: 5 };
    for (const st of Object.keys(cols)) {
      const F = SP(y, st).fed; let n = 0, bad = 0;
      for (const r of T.rows) {
        for (const ti of [r[0], (r[0] + r[1]) / 2, r[1] - 1, r[1] - 0.01]) {
          n++; const got = I.fedTax(ti, F);
          if (got !== r[cols[st]]) { bad++; if (bad <= 3) check(`FS fed table ${y} ${st} TI ${ti}`, got, r[cols[st]]); }
        }
      }
      check(`FS fed table ${y} ${st}: ${n} lookups (${T.rows.length} rows), mismatches`, bad, 0);
    }
  }
  // NJ Tax Table: column "1 or 3" (single, separate) and "2, 4, or 5" (joint, hoh), both years (research/15 C1).
  for (const y of [2025, 2026]) {
    const T = require(`./oracle-data/nj-table-status-${y}.json`);
    const cols = { single: 2, separate: 2, joint: 3, hoh: 3 };
    for (const st of Object.keys(cols)) {
      const J = SP(y, st).nj; let n = 0, bad = 0;
      for (const r of T.rows) {
        for (const x of [r[0], r[0] + 25, r[1] - 1, r[1] - 0.01]) {
          n++; const got = I.njTax(x, J);
          if (got !== r[cols[st]]) { bad++; if (bad <= 3) check(`FS NJ table ${y} ${st} ${x}`, got, r[cols[st]]); }
        }
      }
      check(`FS NJ table ${y} ${st}: ${n} lookups (${T.rows.length} rows), mismatches`, bad, 0);
    }
  }
  // NY 2025 Tax Table: single and separate share one column; hoh; joint (research/16 S3).
  {
    const T = require('./oracle-data/ny-table-status-2025.json');
    const cols = { single: 2, separate: 2, joint: 3, hoh: 4 };
    for (const st of Object.keys(cols)) {
      const N = SP(2025, st).ny; let n = 0, bad = 0;
      for (const r of T.rows) {
        for (const ti of [r[0], r[1] - 1]) {
          n++; const got = I.nyLine38(ti, 100000, N);
          if (got.tax !== r[cols[st]] || got.method !== 'table') { bad++; if (bad <= 3) check(`FS NY table 2025 ${st} ${ti}`, got.tax, r[cols[st]]); }
        }
      }
      check(`FS NY table 2025 ${st}: ${n} lookups (${T.rows.length} rows), mismatches`, bad, 0);
    }
  }
  // Federal EIC Table, single / hoh column, every cell (research/14 S4, Table 8): single and hoh use it.
  for (const y of [2025, 2026]) {
    const oracle = require(`./oracle-data/eic-${y}.json`);
    for (const st of ['single', 'hoh']) {
      const E = SP(y, st).fed.eic; let cells = 0, bad = 0;
      const eq = (amt, n, want) => { cells++; const got = I.eicTable(amt, n, E); if (got !== want) { bad++; if (bad <= 3) check(`FS EIC ${y} ${st} ${n} kids ${amt}`, got, want); } };
      for (const row of oracle.rows) {
        row.single_hoh_qss.forEach((cell, n) => {
          if (typeof cell === 'object') {
            eq(row.at_least, n, cell.credit_below_split); eq(cell.split_at - 1, n, cell.credit_below_split);
            eq(cell.split_at, n, cell.credit_at_or_above_split); eq(row.less_than - 1, n, cell.credit_at_or_above_split);
          } else { eq(row.at_least, n, cell); eq(row.less_than - 1, n, cell); }
        });
      }
      check(`FS EIC ${y} ${st}: ${cells} lookups, mismatches`, bad, 0);
    }
  }
  // NY household credit tables 1 (single), 2 (hoh) and 3 (separate) at every row edge, sizes 1 to 9 (research/16 sec 4).
  {
    const H = require('./oracle-data/ny-household-credit-2025.json');
    for (const y of [2025, 2026]) {
      let n = 0, bad = 0;
      const eq = (st, agi, size, want) => { n++; const got = I.nyHouseholdCredit(agi, size, SP(y, st).ny); if (got !== want) { bad++; if (bad <= 3) check(`FS NY household ${y} ${st} ${agi} size ${size}`, got, want); } };
      for (const r of H.table1_single.rows) {
        for (const size of [1, 3, 9]) { eq('single', r.not_over, size, r.credit); if (r.over !== null) eq('single', r.over + 1, size, r.credit); }
      }
      eq('single', -500, 1, 75); eq('single', 28001, 1, 0);
      for (const [st, tab] of [['hoh', H.table2_mfj_hoh_qss], ['separate', H.table3_mfs]]) {
        for (const r of tab.rows) {
          for (let size = 1; size <= 9; size++) {
            const want = size <= 7 ? r.by_household_size[size - 1] : r.by_household_size[6] + r.each_additional_over_7 * (size - 7);
            eq(st, r.not_over, size, want); if (r.over !== null) eq(st, r.over + 1, size, want);
          }
        }
        eq(st, 32001, 3, 0);
      }
      check(`FS NY household credit tables ${y}: ${n} lookups, mismatches`, bad, 0);
    }
  }

  // ---------------------------------------------------------- research/14 worked examples 1 to 13
  // 1: 2025 single, TI 60,000, qualified dividends 20,000: L22 4,565 + L18 1,747.50 = 6,312.50 -> 6,313
  check('R14 ex1 QDCG line 25', I.qdcgtWorksheet(60000, 20000, 0, SP(2025, 'single').fed)[25], 6313);
  // 2: 2025 HoH TI 50,020: midpoint 50,025: 1,700 + 12% x 33,025 = 5,663
  check('R14 ex2 HoH table 50,020', I.fedTax(50020, SP(2025, 'hoh').fed), 5663);
  // 3 to 6: SALT worksheet
  check('R14 ex3 2025 MFS SALT MAGI 300,000', I.saltLimit(30000, 300000, SP(2025, 'separate').fed), 12500);
  check('R14 ex4 2026 MFS SALT MAGI 300,000', I.saltLimit(30000, 300000, SP(2026, 'separate').fed), 13075);
  check('R14 ex5 2025 MFS SALT MAGI 400,000', I.saltLimit(30000, 400000, SP(2025, 'separate').fed), 5000);
  check('R14 ex6 2025 single SALT MAGI 550,000', I.saltLimit(45000, 550000, SP(2025, 'single').fed), 25000);
  // 7: 2026 MFS AGI 500,000, itemized 40,000 (SALT 5,000 at the halved floor + mortgage 35,000): line 18 = 40,000 - 5.4% x 40,000 = 37,840
  {
    const r = runS(2026, 'separate', { interest: 500000, mortgageInterest: 35000, allocation: { investmentShareA: 1, mortgageShareA: 1 } });
    check('R14 ex7 Schedule A line 7', d0(r).federal.scheduleA[7], 5000);
    check('R14 ex7 Schedule A total', d0(r).federal.scheduleA.total, 40000);
    check('R14 ex7 line 18 after the 2026 limitation', d0(r).federal.scheduleA.itemized, 37840);
    // Review log item 2: Form 8960 line 9b uses this return's own line 18 reduction (start 384,350):
    // 5,000 x 500,000 / 500,000 = 5,000; ratio 5,000 / 40,000 = 0.125; 2,160 x 0.125 = 270; line 9b = 4,730.
    check('R14 ex7 pair itemize', r.detail.pairChoice.federal, 'itemize');
    check('R14 ex7 limitation start', d0(r).federal.scheduleA.limitation[5], 384350);
    check('R14 ex7 Form 8960 line 9b', d0(r).federal.form8960['9b'], 4730);
  }
  // 8: 2026 MFS AMTI 700,000 (interest, standard deduction): add-back 29,900, line 4 729,900, exemption 0, line 7 201,927
  {
    const r = runS(2026, 'separate', { interest: 700000, allocation: { investmentShareA: 1 } });
    const M = d0(r).federal.form6251;
    check('R14 ex8 pair standard', r.detail.pairChoice.federal, 'standard');
    check('R14 ex8 add-back', M.addBack, 29900); check('R14 ex8 line 4', M[4], 729900);
    check('R14 ex8 line 5', M[5], 0); check('R14 ex8 line 7', M[7], 201927);
  }
  // 9: 2026 single AMTI 600,000: exemption 90,100 - 50% x 100,000 = 40,100; line 6 559,900; line 7 151,882
  {
    const M = runS(2026, 'single', { interest: 600000 }).detail.federal.form6251;
    check('R14 ex9 line 4', M[4], 600000); check('R14 ex9 line 5', M[5], 40100);
    check('R14 ex9 line 6', M[6], 559900); check('R14 ex9 line 7', M[7], 151882);
  }
  // 10: 2025 Medicare wages 210,000: withheld 90 both; liability MFS 765, single 90
  {
    const r = runS(2025, 'separate', { spouses: [{ workState: 'NJ', salary: 210000 }] });
    check('R14 ex10 MFS liability', r0(r).fed_addl_medicare, 765);
    check('R14 ex10 MFS withheld', r0(r).fed_addl_medicare_withheld, 90);
    check('R14 ex10 MFS warning', hasW(r, 'Spouse 1 owes Additional Medicare Tax that the employer did not withhold (separate-return threshold $125,000).'), true);
    const s = runS(2025, 'single', { spouses: [{ workState: 'NJ', salary: 210000 }] });
    checkVals('R14 ex10 single', s, { fed_addl_medicare: 90, fed_addl_medicare_withheld: 90 });
    check('R14 ex10 single no separate warning', s.warnings.some(w => /owes Additional Medicare/.test(w)), false);
    const s26 = runS(2026, 'single', { spouses: [{ workState: 'NJ', salary: 210000 }] });
    check('FS 2026 single Additional Medicare 210,000', s26.values.fed_addl_medicare, 90);
  }
  // 11: 2025 single AGI 230,000, two children: 4,400 - 5% x 30,000 = 2,900; MFJ same AGI: 4,400
  check('R14 ex11 single 8812 line 12', runS(2025, 'single', { spouses: [{ workState: 'NJ', salary: 230000 }], dependents: kids(5, 6) }).detail.federal.schedule8812[12], 2900);
  check('R14 ex11 joint 8812 line 12', run(2025, { spouses: [{ workState: 'NJ', salary: 230000 }], dependents: kids(5, 6) }).detail.federal.schedule8812[12], 4400);
  // 12: AGI 90,000, two children, expenses 6,000: 2026 HoH 27% = 1,620, MFJ 35% = 2,100; 2025 both 20% = 1,200
  {
    const hoh = y => runS(y, 'hoh', { spouses: [{ workState: 'NJ', salary: 90000 }], dependents: kids(3, 5), childcare: 6000 });
    const mfj = y => run(y, { spouses: [{ workState: 'NJ', salary: 60000 }, { workState: 'NJ', salary: 30000 }], dependents: kids(3, 5), childcare: 6000 });
    check('R14 ex12 2026 HoH care credit', hoh(2026).values.fed_care_credit, 1620);
    check('R14 ex12 2026 MFJ care credit', mfj(2026).values.fed_care_credit, 2100);
    check('R14 ex12 2025 HoH care credit', hoh(2025).values.fed_care_credit, 1200);
    check('R14 ex12 2025 MFJ care credit', mfj(2025).values.fed_care_credit, 1200);
  }
  // 13: 2025 HoH one child, earned = AGI 30,020: 4,328 - 15.98% x 6,675 = 3,261.33 -> 3,261; NJ EITC 40% = 1,304.40 -> 1,304
  checkVals('R14 ex13 HoH EIC', runS(2025, 'hoh', { spouses: [{ workState: 'NJ', salary: 30020 }], dependents: kids(5) }), { fed_eitc: 3261, nj_eitc: 1304 });

  // ---------------------------------------------------------- research/15 test cases 1 to 14 (line 29 = interest only)
  for (const y of [2025, 2026]) {
    const t = (name, st, o, exp, who) => { const r = runS(y, st, o); checkVals(`R15 ${name} ${y}`, who ? { values: who(r) } : r, exp); return r; };
    const A1 = { investmentShareA: 1 };
    t('TC1 single 46,000', 'single', { interest: 46000 }, { nj_taxable_income: 45000, nj_tax_before_credits: 995 });
    t('TC2 hoh 47,500', 'hoh', { interest: 47500, dependents: kids(8) }, { nj_exemptions: 2500, nj_taxable_income: 45000, nj_tax_before_credits: 718 });
    t('TC3 MFS 10,000', 'separate', { interest: 10000, allocation: A1 }, { nj_tax_before_credits: 0, nj_total_tax: 0 }, r0);
    t('TC4 MFS 10,001', 'separate', { interest: 10001, allocation: A1 }, { nj_taxable_income: 9001, nj_tax_before_credits: 126 }, r0);
    t('TC5 single 18,000', 'single', { interest: 18000 }, { nj_taxable_income: 17000, nj_tax_before_credits: 238 });
    t('TC6 hoh 18,000', 'hoh', { interest: 18000, dependents: kids(8) }, { nj_taxable_income: 15500, nj_tax_before_credits: 0 });
    t('TC7 single property 3,000', 'single', { interest: 12000, propertyTax: 3000 },
      { nj_property_deduction: 0, nj_taxable_income: 11000, nj_tax_before_credits: 154, nj_property_credit: 50, nj_total_tax: 104 });
    // TC8: propertyTaxShareA 0 shows New Jersey ignores the share: line 40a is half of 6,000 on each return.
    const tc8 = t('TC8 MFS property 6,000', 'separate', { interest: 12000, propertyTax: 6000, allocation: { investmentShareA: 1, propertyTaxShareA: 0 } },
      { nj_property_deduction: 3000, nj_taxable_income: 8000, nj_tax_before_credits: 112, nj_property_credit: 0 }, r0);
    checkVals(`R15 TC8 spouse 2 not eligible ${y}`, { values: r1(tc8) }, { nj_property_deduction: 0, nj_property_credit: 0 });
    t('TC9 MFS property 20,000', 'separate', { interest: 81000, propertyTax: 20000, allocation: A1 },
      { nj_property_deduction: 7500, nj_taxable_income: 72500, nj_tax_before_credits: 2515 }, r0);
    t('TC10 hoh property 20,000', 'hoh', { interest: 82500, propertyTax: 20000, dependents: kids(8) },
      { nj_property_deduction: 15000, nj_taxable_income: 65000, nj_tax_before_credits: 1173 });
    t('TC11 MFS two children age 3', 'separate', { interest: 29000, dependents: [{ age: 3, claimedBy: 0 }, { age: 3, claimedBy: 0 }], allocation: A1 },
      { nj_taxable_income: 25000, nj_ctc: 0 }, r0);
    t('TC12 single child age 3', 'single', { interest: 27500, dependents: kids(3) }, { nj_taxable_income: 25000, nj_ctc: y === 2026 ? 1250 : 1000 });
    t('TC13 hoh child age 4', 'hoh', { interest: 82500, dependents: kids(4) }, { nj_taxable_income: 80000, nj_ctc: y === 2026 ? 250 : 200 });
  }
  // TC14 (2026): MFS with no qualifying child meets the other EIC tests: no federal or NJ EIC. Single same wages:
  // row 15,000-15,050, midpoint 15,025: 664 - 7.65% x 4,165 = 345.38 -> 345; NJ 40% = 138.
  checkVals('R15 TC14 MFS 2026', { values: r0(runS(2026, 'separate', { spouses: [{ workState: 'NJ', salary: 15000 }] })) }, { fed_eitc: 0, nj_eitc: 0 });
  checkVals('R15 TC14 single comparison 2026', runS(2026, 'single', { spouses: [{ workState: 'NJ', salary: 15000 }] }), { fed_eitc: 345, nj_eitc: 138 });

  // ---------------------------------------------------------- research/16 worked numbers (2026 rows pin the derived method)
  {
    const ny = (y, st, ti, agi) => I.nyLine38(ti, agi, SP(y, st).ny);
    const rows = [
      ['single', 30000, 40000, 1487, 1457, 'table'], ['separate', 30000, 40000, 1487, 1457, 'table'],
      ['hoh', 60000, 70000, 3053, 2992, 'table'],
      ['single', 92000, 100000, 4952, 4861, 'rate schedule'], ['separate', 92000, 100000, 4952, 4861, 'rate schedule'],
      ['hoh', 78800, 90000, 4086, 4006, 'rate schedule'],
      ['single', 122000, 130000, 7006, 6884, 'worksheet 7'], ['separate', 122000, 130000, 7006, 6884, 'worksheet 7'],
      ['single', 162000, 170000, 9720, 9558, 'worksheet 7'],
      ['single', 242000, 250000, 16013, 15947, 'worksheet 8'], ['separate', 242000, 250000, 16013, 15947, 'worksheet 8'],
      ['hoh', 108800, 120000, 5935, 5826, 'worksheet 12'], ['hoh', 188800, 200000, 11328, 11139, 'worksheet 12'],
      ['hoh', 288800, 300000, 18899, 18795, 'worksheet 13'],
      // NYAGI over 25,000,000: TI x 10.9% (WS11 / WS16)
      ['single', 30000000, 30000000, 3270000, 3270000, 'worksheet 11'], ['hoh', 30000000, 30000000, 3270000, 3270000, 'worksheet 16']
    ];
    for (const [st, ti, agi, t25, t26, method] of rows) {
      check(`R16 ${st} TI ${ti} NYAGI ${agi} 2025`, ny(2025, st, ti, agi).tax, t25);
      check(`R16 ${st} TI ${ti} NYAGI ${agi} 2026`, ny(2026, st, ti, agi).tax, t26);
      check(`R16 ${st} TI ${ti} method`, ny(2025, st, ti, agi).method, method);
    }
    check('R16 MFS household credit, combined AGI 21,000, size 3', I.nyHouseholdCredit(21000, 3, SP(2025, 'separate').ny), 40);
    // Boundaries: TI 65,000 leaves the table (single 600 + 5.5% x 51,100 = 3,410.50 -> 3,411; hoh 901 + 5.5% x 44,100 = 3,326.50 -> 3,327;
    // 2026 586 + 5.4% x 51,100 = 3,345.40; 879 + 5.4% x 44,100 = 3,260.40). NYAGI 107,651 enters WS7: L7 = 0.0000, same tax 5,432.
    check('FS NY single TI 65,000 2025', ny(2025, 'single', 65000, 100000).tax, 3411);
    check('FS NY hoh TI 65,000 2025', ny(2025, 'hoh', 65000, 100000).tax, 3327);
    check('FS NY single TI 65,000 2026', ny(2026, 'single', 65000, 100000).tax, 3345);
    check('FS NY hoh TI 65,000 2026', ny(2026, 'hoh', 65000, 100000).tax, 3260);
    check('FS NY single NYAGI 107,650 schedule', ny(2025, 'single', 100000, 107650).tax, 5432);
    check('FS NY single NYAGI 107,651 WS7', ny(2025, 'single', 100000, 107651).tax, 5432);
    check('FS NY single NYAGI 107,651 method', ny(2025, 'single', 100000, 107651).method, 'worksheet 7');
  }

  // ---------------------------------------------------------- research/22 hand-worked households (2025)
  {
    const h1 = runS(2025, 'single', { spouses: [{ workState: 'NY', salary: 95000, k401: 9000, healthPremiums: 2400 }],
      interest: 1250.40, ordDividends: 3000, qualDividends: 2000, stGains: 500, ltGains: 4000, propertyTax: 8500, mortgageInterest: 9800, donations: 2500 });
    checkVals('R22 H1 single', h1, { ny_federal_agi: 92350, ny_source_income: 83600, ny_deduction: 20800, ny_taxable_income: 71550,
      ny_tax_before_credits: 3771, ny_income_pct: 0.9053, ny_tax: 3414, nj_gross_income: 94750, nj_property_deduction: 8500,
      nj_taxable_income: 85250, nj_tax_before_credits: 3306, nj_coj_credit: 2917, nj_property_credit: 0, nj_total_tax: 389,
      fed_agi: 92350, fed_salt_deduction: 12689, fed_itemized_total: 24989, fed_itemizes: true, fed_taxable_income: 67361,
      fed_regular_tax: 9317, fed_amt: 0, fed_total_tax: 9317, payroll_total: 7470, total_tax: 20590 });
    check('R22 H1 no warnings', h1.warnings.length, 0);
    const h2 = runS(2025, 'hoh', { spouses: [{ workState: 'NY', salary: 88000, k401: 8000, healthPremiums: 3600 }],
      interest: 640, ordDividends: 1800, qualDividends: 1200, ltGains: 2500, propertyTax: 9600, mortgageInterest: 11000, donations: 1500, dependents: kids(4, 10) });
    checkVals('R22 H2 hoh', h2, { ny_federal_agi: 81340, ny_deduction: 22100, ny_exemptions: 2000, ny_taxable_income: 57240,
      ny_tax_before_credits: 2899, ny_tax: 2723, nj_gross_income: 84940, nj_exemptions: 4000, nj_uses_property_deduction: false,
      nj_taxable_income: 80940, nj_tax_before_credits: 1696, nj_coj_credit: 1525, nj_property_credit: 50, nj_ctc: 0, nj_total_tax: 121,
      fed_salt_deduction: 12817, fed_itemized_total: 25317, fed_itemizes: true, fed_taxable_income: 56023, fed_regular_tax: 5939,
      fed_ctc_nonrefundable: 4400, fed_actc: 0, fed_eitc: 0, fed_total_tax: 1539, payroll_total: 6829, total_tax: 11212 });
    check('R22 H2 NY household credit 0 (AGI over 32,000)', h2.detail.ny.lines[39], 0);
    const h3 = runS(2025, 'separate', { spouses: [{ workState: 'NY', salary: 145000, k401: 20000, healthPremiums: 4800 }, { workState: 'NJ', salary: 62000, k401: 4000 }],
      dcfsa: { amount: 5000, spouse: 0 }, dependents: [{ age: 6, claimedBy: 0 }], childcare: 9000, allocation: { childcareSpouse: 0 },
      interest: 2400, ordDividends: 5000, qualDividends: 4000, stGains: 1000, ltGains: 8000, propertyTax: 14000, mortgageInterest: 20000, donations: 6000 });
    checkVals('R22 H3 spouse 1', { values: r0(h3) }, { fed_wages: 117700, fed_agi: 125900, ny_federal_agi: 125900, ny_source_income: 117700,
      ny_deduction: 17410, ny_itemizes: true, ny_exemptions: 1000, ny_taxable_income: 107490, ny_tax_before_credits: 6089,
      ny_income_pct: 0.9349, ny_tax: 5693, nj_gross_income: 133200, nj_exemptions: 2500, nj_property_deduction: 7000,
      nj_taxable_income: 123700, nj_tax_before_credits: 5753, nj_coj_credit: 5084, nj_total_tax: 669, fed_std_deduction: 0,
      fed_salt_deduction: 13748, fed_itemized_total: 26748, fed_itemizes: true, fed_taxable_income: 99152, fed_regular_tax: 16313,
      fed_ctc_nonrefundable: 2200, fed_niit: 34, fed_addl_medicare: 92, fed_addl_medicare_withheld: 0, fed_care_credit: 0,
      fed_eitc: 0, fed_total_tax: 14239, payroll_total: 10728, total_tax: 31329 });
    checkVals('R22 H3 spouse 2', { values: r1(h3) }, { fed_wages: 58000, fed_agi: 66200, ny_tax: 0, ny_itemizes: false,
      nj_gross_income: 66200, nj_exemptions: 1000, nj_property_deduction: 7000, nj_taxable_income: 58200, nj_tax_before_credits: 1724,
      nj_total_tax: 1724, fed_salt_deduction: 9255, fed_itemized_total: 22255, fed_taxable_income: 43945, fed_regular_tax: 4313,
      fed_total_tax: 4313, payroll_total: 5275, total_tax: 11312 });
    checkVals('R22 H3 household', h3, { total_tax: 42641, fed_total_tax: 18552, ny_tax: 5693, nj_total_tax: 2393, ny_income_pct: null, fed_itemizes: true });
    const p3 = d0(h3).federal.form2441PartIII;
    check('R22 H3 2441 line 19 other spouse', p3[19], 58000); check('R22 H3 2441 line 21', p3[21], 2500); check('R22 H3 2441 line 26', p3[26], 2500);
    check('R22 H3 6251 line 7', d0(h3).federal.form6251[7], 10884);
    check('R22 H3 NIIT line 9b', d0(h3).federal.form8960['9b'], 440);
    check('R22 H3 NY household credit (Table 3, AGI 192,100)', d0(h3).ny.lines[39], 0);
    check('R22 H3 NY worksheet', d0(h3).ny.line38Method, 'worksheet 7');
    check('R22 H3 pair federal', h3.detail.pairChoice.federal, 'itemize'); check('R22 H3 pair NY', h3.detail.pairChoice.ny, null);
    check('R22 H3 spouse 2 has no NY return', d1(h3).ny.applicable, false);
    for (const w of ["Dependent care FSA above $2,500 is taxable when filing separately; the excess is added to Spouse 1's wages.",
      'Filing separately while living together: no earned income credit, no child and dependent care credit, and no New Jersey child tax credit.',
      'Spouse 1 owes Additional Medicare Tax that the employer did not withhold (separate-return threshold $125,000).']) check(`R22 H3 warning: ${w}`, hasW(h3, w), true);
    check('R22 H3 filingStatus', h3.filingStatus, 'separate');
    check('R22 H3 returns spouse ids', h3.returns.map(r => r.spouse).join(','), '0,1');
  }

  // ---------------------------------------------------------- federal boundaries per status
  // Tax Table to Tax Computation Worksheet at 100,000 (R14 Table 2): 22% x 100,000 - subtraction
  for (const [y, st, want] of [[2025, 'single', 16914], [2025, 'hoh', 15175], [2025, 'separate', 16914],
                               [2026, 'single', 16712], [2026, 'hoh', 14901], [2026, 'separate', 16712]]) {
    check(`FS fed TCW 100,000 ${y} ${st}`, I.fedTax(100000, SP(y, st).fed), want);
  }
  // 37%: 700,000 x 37% - 42,979.75 / 44,718 / 37,968.75 (2025)
  check('FS fed TCW 700,000 2025 single', I.fedTax(700000, SP(2025, 'single').fed), 216020);
  check('FS fed TCW 700,000 2025 hoh', I.fedTax(700000, SP(2025, 'hoh').fed), 214282);
  check('FS fed TCW 700,000 2025 separate', I.fedTax(700000, SP(2025, 'separate').fed), 221031);
  // TCW equals the schedule base at the 37% start: separate 2025 375,800 -> 101,077.25 -> 101,077
  check('FS fed TCW separate 375,800 = schedule base', I.fedTax(375800, SP(2025, 'separate').fed), 101077);
  // QDCG line 6 and line 13 (R14 Table 4): 1,000 of qualified dividends above the 0% top costs 150.
  for (const [y, st, z] of [[2025, 'single', 48350], [2025, 'hoh', 64750], [2025, 'separate', 48350], [2026, 'single', 49450], [2026, 'hoh', 66200], [2026, 'separate', 49450]]) {
    check(`FS QDCG line 6 ${y} ${st} at the top`, I.qdcgtWorksheet(z, z, 0, SP(y, st).fed)[25], 0);
    check(`FS QDCG line 6 ${y} ${st} 1,000 over`, I.qdcgtWorksheet(z + 1000, z + 1000, 0, SP(y, st).fed)[25], 150);
  }
  // TI 400,000 all qualified, 2025: separate L16 = 300,000 - 48,350 = 251,650 at 15% = 37,747.50, 100,000 at 20% = 20,000 -> 57,748;
  // single L16 = 485,050 > L12 351,650 -> 52,747.50 -> 52,748.
  check('FS QDCG line 13 separate 2025', I.qdcgtWorksheet(400000, 400000, 0, SP(2025, 'separate').fed)[25], 57748);
  check('FS QDCG line 13 single 2025', I.qdcgtWorksheet(400000, 400000, 0, SP(2025, 'single').fed)[25], 52748);
  // SALT, separate across the phase-down (docs/spec.md section 6, SALT row by status): L9 / 2, floor 5,000, rounded once.
  {
    const s25 = SP(2025, 'separate').fed, s26 = SP(2026, 'separate').fed;
    const rowsSalt = [
      [s25, 4999, 1e6, 4999], [s25, 5000, 1e6, 5000], [s25, 5001, 1e6, 5000],
      [s25, 30000, 250000, 20000], [s25, 30000, 250001, 20000], [s25, 30000, 260000, 18500],
      [s25, 30000, 350000, 5000], [s25, 30000, 349999, 5000], [s25, 30000, 340000, 6500],
      [s26, 30000, 252500, 20200], [s26, 30000, 253333, 20075], [s26, 30000, 252510, 20199],
      [s26, 30000, 353833, 5000], [s26, 30000, 353834, 5000], [s26, 12000, 300000, 12000]
    ];
    for (const [F, d5, magi, want] of rowsSalt) check(`FS SALT separate ${F === s25 ? 2025 : 2026} 5d ${d5} MAGI ${magi}`, I.saltLimit(d5, magi, F), want);
    check('FS SALT single 2025 below floor', I.saltLimit(12000, 1e6, SP(2025, 'single').fed), 10000);
    check('FS SALT hoh 2026 threshold', I.saltLimit(50000, 505000, SP(2026, 'hoh').fed), 40400);
  }
  // Child tax credit phase-out, single 2025, one child: line 10 rounds up to the next 1,000.
  for (const [sal, want] of [[200000, 2200], [200001, 2150], [201000, 2150], [201001, 2100]]) {
    check(`FS CTC single 2025 AGI ${sal}`, runS(2025, 'single', { spouses: [{ workState: 'NJ', salary: sal }], dependents: kids(5) }).detail.federal.schedule8812[12], want);
  }
  check('FS CTC separate 2025 AGI 200,001', d0(runS(2025, 'separate', { spouses: [{ workState: 'NJ', salary: 200001 }], dependents: [{ age: 5, claimedBy: 0 }] })).federal.schedule8812[12], 2150);
  // EIC phase-in, plateau, phase-out (single 2025, no child): 5,000 -> table 384 (NJ 153.60 -> 154); 9,000 -> 649 (NJ 260);
  // 15,000 -> 649 - 7.65% x 4,405 = 312.02 -> 312 (NJ 124.80 -> 125). HoH one child 40,000: 4,328 - 15.98% x 16,675 = 1,663.34 -> 1,663.
  for (const [sal, fedE, njE] of [[5000, 384, 154], [9000, 649, 260], [15000, 312, 125]]) {
    checkVals(`FS EIC single 2025 ${sal}`, runS(2025, 'single', { spouses: [{ workState: 'NJ', salary: sal }] }), { fed_eitc: fedE, nj_eitc: njE });
    checkVals(`FS EIC separate 2025 ${sal} barred`, { values: r0(runS(2025, 'separate', { spouses: [{ workState: 'NJ', salary: sal }] })) }, { fed_eitc: 0, nj_eitc: 0 });
  }
  check('FS EIC hoh 2025 one child 40,000', runS(2025, 'hoh', { spouses: [{ workState: 'NJ', salary: 40000 }], dependents: kids(5) }).values.fed_eitc, 1663);
  // Child and dependent care credit. 2025 single 40,000, one child, 4,000 expenses: 3,000 x (35 - 13)% = 660; NJ line 42 37,500 -> 40% = 264.
  checkVals('FS care single 2025', runS(2025, 'single', { spouses: [{ workState: 'NJ', salary: 40000 }], dependents: kids(4), childcare: 4000 }), { fed_care_credit: 660, nj_care_credit: 264 });
  // 2026 AGI 80,000, one child, 3,000: non-joint 50 - 15 - ceil(5,000 / 2,000) = 32% = 960; joint 35% = 1,050.
  check('FS care single 2026 80,000', runS(2026, 'single', { spouses: [{ workState: 'NJ', salary: 80000 }], dependents: kids(4), childcare: 3000 }).values.fed_care_credit, 960);
  check('FS care hoh 2026 80,000', runS(2026, 'hoh', { spouses: [{ workState: 'NJ', salary: 80000 }], dependents: kids(4), childcare: 3000 }).values.fed_care_credit, 960);
  check('FS care joint 2026 80,000', run(2026, { spouses: [{ workState: 'NJ', salary: 50000 }, { workState: 'NJ', salary: 30000 }], dependents: kids(4), childcare: 3000 }).values.fed_care_credit, 1050);
  check('FS care rate single 2026 AGI 103,000', I.careRatePoints(103000, SP(2026, 'single').fed.care), 21);
  check('FS care rate single 2026 AGI 103,001', I.careRatePoints(103001, SP(2026, 'single').fed.care), 20);
  // Dependent care FSA, one person 2025: FSA 5,000, childcare 3,000: 2,000 forfeited; lines 18 and 19 own box 1 45,000; nothing taxable; credit 0.
  {
    const r = runS(2025, 'single', { spouses: [{ workState: 'NJ', salary: 50000 }], dcfsa: { amount: 5000, spouse: 1 }, dependents: kids(4), childcare: 3000 });
    const p = r.detail.federal.form2441PartIII;
    check('FS FSA single forfeited', p[14], 2000); check('FS FSA single line 18', p[18], 45000); check('FS FSA single line 19 own', p[19], 45000);
    check('FS FSA single line 21', p[21], 5000); check('FS FSA single line 26', p[26], 0);
    checkVals('FS FSA single', r, { fed_wages: 45000, fed_care_credit: 0 });
    check('FS FSA single forfeited warning', hasW(r, 'Dependent care FSA above your childcare costs is treated as forfeited'), true);
  }
  // Separate 2026: FSA 7,500 on Spouse 1 with the child; line 19 = Spouse 2 box 1 3,000, line 21 3,750: excluded 3,000, taxable 4,500.
  {
    const r = runS(2026, 'separate', { spouses: [{ workState: 'NJ', salary: 80000 }, { workState: 'NJ', salary: 3000 }],
      dcfsa: { amount: 7500, spouse: 0 }, dependents: [{ age: 4, claimedBy: 0 }], childcare: 10000, allocation: { childcareSpouse: 0 } });
    const p = d0(r).federal.form2441PartIII;
    check('FS FSA separate 2026 line 18', p[18], 72500); check('FS FSA separate 2026 line 19', p[19], 3000);
    check('FS FSA separate 2026 line 21', p[21], 3750); check('FS FSA separate 2026 line 25', p[25], 3000); check('FS FSA separate 2026 line 26', p[26], 4500);
    checkVals('FS FSA separate 2026', { values: r0(r) }, { fed_wages: 77000, fed_care_credit: 0, nj_care_credit: 0 });
    check('FS FSA separate 2026 spouse 2 no Part III', d1(r).federal.form2441PartIII, null);
    check('FS FSA separate 2026 warning', hasW(r, "Dependent care FSA above $3,750 is taxable when filing separately; the excess is added to Spouse 1's wages."), true);
    check('FS FSA separate 2026 line 26 warning', hasW(r, 'Part of the dependent care FSA ($4500) is not excludable and is added to wages (Form 2441 line 26).'), true);
  }
  // Separate 2025: FSA on Spouse 2, the child and the childcare on Spouse 1: Spouse 2 line 16 = 0, all 5,000 taxable.
  {
    const r = runS(2025, 'separate', { spouses: [{ workState: 'NJ', salary: 100000 }, { workState: 'NJ', salary: 60000 }],
      dcfsa: { amount: 5000, spouse: 1 }, dependents: [{ age: 4, claimedBy: 0 }], childcare: 9000, allocation: { childcareSpouse: 0 } });
    const p = d1(r).federal.form2441PartIII;
    check('FS FSA separate 2025 spouse 2 line 14', p[14], 0); check('FS FSA separate 2025 spouse 2 line 16', p[16], 0);
    check('FS FSA separate 2025 spouse 2 line 19', p[19], 100000); check('FS FSA separate 2025 spouse 2 line 26', p[26], 5000);
    check('FS FSA separate 2025 spouse 2 wages', r1(r).fed_wages, 60000);
    check('FS FSA separate 2025 no-child warning', hasW(r, "Spouse 2 claims no child under 13, so the dependent care FSA is taxable on Spouse 2's separate return."), true);
    check('FS FSA separate 2025 limit warning', hasW(r, "Dependent care FSA above $2,500 is taxable when filing separately; the excess is added to Spouse 2's wages."), true);
  }
  // AMT separate 2025 add-back: interest 1,000,000: min(25% x 99,650, 68,500) = 24,912.50; line 4 1,024,913 (half up);
  // exemption 0; line 7 = 28% x 1,024,913 - 2,391 = 284,584.64 -> 284,585; regular tax 37% x 984,250 - 37,968.75 = 326,204 -> AMT 0.
  {
    const r = runS(2025, 'separate', { interest: 1000000, allocation: { investmentShareA: 1 } });
    const M = d0(r).federal.form6251;
    check('FS AMT separate 2025 line 4', M[4], 1024913); check('FS AMT separate 2025 line 5', M[5], 0); check('FS AMT separate 2025 line 7', M[7], 284585);
    checkVals('FS AMT separate 2025', { values: r0(r) }, { fed_regular_tax: 326204, fed_amt: 0 });
    check('FS AMT separate below zero point: no add-back', d0(runS(2025, 'separate', { interest: 900000, allocation: { investmentShareA: 1 } })).federal.form6251.addBack, undefined);
    // Single 2025 interest 700,000: exemption 88,100 - 25% x 73,650 = 69,687.50 -> 69,688; line 6 630,312; 28% x 630,312 - 4,782 = 171,705.36 -> 171,705
    const S = runS(2025, 'single', { interest: 700000 }).detail.federal.form6251;
    check('FS AMT single 2025 line 5', S[5], 69688); check('FS AMT single 2025 line 7', S[7], 171705);
  }
  // NIIT thresholds: interest 205,000 single / hoh -> 3.8% x 5,000 = 190; separate interest 130,000 -> 190; joint 205,000 -> 0.
  check('FS NIIT single 205,000', runS(2025, 'single', { interest: 205000 }).values.fed_niit, 190);
  check('FS NIIT hoh 205,000', runS(2026, 'hoh', { interest: 205000, dependents: kids(10) }).values.fed_niit, 190);
  check('FS NIIT separate 130,000', r0(runS(2025, 'separate', { interest: 130000, allocation: { investmentShareA: 1 } })).fed_niit, 190);
  check('FS NIIT joint 205,000', run(2025, { interest: 205000 }).values.fed_niit, 0);

  // ---------------------------------------------------------- one-person HSA and health FSA
  {
    const tail = ' The excess is not counted.';
    const a = runS(2025, 'single', { hsaCoverage: 'self', spouses: [{ workState: 'NJ', salary: 100000, hsa: 5000 }, { workState: 'NY', salary: 50000, hsa: 3000 }] });
    checkVals('FS HSA single self', a, { hsa_a: 4300, hsa_b: 0, hsa_total: 4300, ss_b: 0, fed_wages_b: 0, nj_wages_b: 0 });
    check('FS HSA single self warning', a.warnings.some(w => w.startsWith('Spouse 1 HSA above the 2025 self-only limit of $4300; reduced to $4300.' + tail)), true);
    const b = runS(2025, 'hoh', { hsaCoverage: 'family', dependents: kids(9), spouses: [{ workState: 'NJ', salary: 100000, hsa: 10000, age55: true }] });
    check('FS HSA hoh family age 55', b.values.hsa_a, 9550);
    check('FS HSA hoh family warning', b.warnings.some(w => w.startsWith('Spouse 1 HSA above the 2025 family limit of $9550 ($8550 plus the $1000 age 55 catch-up); reduced to $9550.')), true);
    check('FS HSA hoh family under limit', runS(2026, 'hoh', { hsaCoverage: 'family', dependents: kids(9), spouses: [{ workState: 'NJ', salary: 100000, hsa: 8750 }] }).values.hsa_a, 8750);
    const c = runS(2025, 'single', { spouses: [{ workState: 'NJ', salary: 100000, hsa: 1000, healthFsa: 3000 }] });
    checkVals('FS health FSA single', c, { health_fsa_a: 3000, health_fsa_b: 0, health_fsa_total: 3000, fed_wages: 96000 });
    check('FS health FSA + HSA one-person warning', hasW(c, 'Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions; only a limited-purpose FSA allows both.'), true);
  }

  // ---------------------------------------------------------- NY household credit per status, one or two NY returns
  // Single NY 10,000: Table 1 7,000-20,000 = 45. HoH NY 20,000, two children (size 3): Table 2 = 90.
  check('FS NY household single 2025', runS(2025, 'single', { spouses: [{ workState: 'NY', salary: 10000 }] }).detail.ny.lines[39], 45);
  check('FS NY household single 2026', runS(2026, 'single', { spouses: [{ workState: 'NY', salary: 10000 }] }).detail.ny.lines[39], 45);
  check('FS NY household hoh 2025', runS(2025, 'hoh', { spouses: [{ workState: 'NY', salary: 20000 }], dependents: kids(3, 5) }).detail.ny.lines[39], 90);
  // Separate: Spouse 1 NY 12,000, Spouse 2 NJ 9,000 with the child: combined AGI 21,000, size 1 + 2 = 3: Table 3 = 40 on Spouse 1's return.
  check('FS NY household separate one NY return', d0(runS(2025, 'separate', { spouses: [{ workState: 'NY', salary: 12000 }, { workState: 'NJ', salary: 9000 }], dependents: [{ age: 7, claimedBy: 1 }] })).ny.lines[39], 40);
  // Both NY 15,000 + 14,000 = 29,000, size 2: Table 3 28,000-32,000 = 13 on each return.
  {
    const r = runS(2025, 'separate', { spouses: [{ workState: 'NY', salary: 15000 }, { workState: 'NY', salary: 14000 }] });
    check('FS NY household separate both NY, spouse 1', d0(r).ny.lines[39], 13);
    check('FS NY household separate both NY, spouse 2', d1(r).ny.lines[39], 13);
  }
  // NY pair rule: Spouse 1 holds all property tax 9,000 (IT-196 9,000 > 8,000 alone), Spouse 2 none: both standard (16,000) beats
  // both itemize (9,000 + 0), so Spouse 1 takes 8,000 though alone it would itemize.
  {
    const r = runS(2025, 'separate', { spouses: [{ workState: 'NY', salary: 60000 }, { workState: 'NY', salary: 60000 }], propertyTax: 9000, allocation: { propertyTaxShareA: 1 } });
    check('FS NY pair choice', r.detail.pairChoice.ny, 'standard');
    checkVals('FS NY pair spouse 1', { values: r0(r) }, { ny_itemizes: false, ny_deduction: 8000 });
    // docs/spec.md section 1 table: a separate filer with workState "NY" has a NY return whatever the salary, so the
    // pair rule applies. Spouse 2's NY tax is 0 either way, so both itemize (9,000 + 0) beats both standard: both true.
    const z = runS(2025, 'separate', { spouses: [{ workState: 'NY', salary: 60000 }, { workState: 'NY', salary: 0 }], propertyTax: 9000, allocation: { propertyTaxShareA: 1 } });
    check('FS NY pair applies when one NY spouse has no salary', z.detail.pairChoice.ny, 'itemize');
    checkVals('FS NY pair with no-salary spouse, spouse 1', { values: r0(z) }, { ny_itemizes: true });
    checkVals('FS NY pair with no-salary spouse, spouse 2', { values: r1(z) }, { ny_itemizes: true, ny_federal_agi: 0, ny_tax: 0 });
  }
  // A NY return exists by work state, whatever the pay (docs/spec.md section 1 table, section 8). Investment income split
  // half and half: each return's AGI = 2,000 interest + 3,000 dividends + 12,500 long-term gains = 17,500.
  {
    const inv = { interest: 4000, ordDividends: 6000, qualDividends: 5000, ltGains: 25000 };
    const zeroNy = { ny_source_income: 0, ny_deduction: 0, ny_taxable_income: 0, ny_tax_before_credits: 0, ny_income_pct: 0, ny_tax: 0, ny_itemizes: false };
    const noNy = { ny_federal_agi: 0, ny_source_income: 0, ny_deduction: 0, ny_tax: 0, ny_withheld: 0, ny_balance: 0, ny_itemizes: false };
    // NY salary 0 next to "none": spouse 1 has a NY return with NY column 0; spouse 2 has none; no pair.
    const a = runS(2025, 'separate', Object.assign({ spouses: [{ workState: 'NY', salary: 0 }, { workState: 'none', salary: 0 }] }, inv));
    checkVals('FS NY salary 0 next to none, spouse 1', { values: r0(a) }, Object.assign({ ny_federal_agi: 17500 }, zeroNy));
    checkVals('FS NY salary 0 next to none, spouse 2', { values: r1(a) }, noNy);
    check('FS NY salary 0 next to none: no pair', a.detail.pairChoice.ny, null);
    // NY salary 0 next to NJ with pay: spouse 2 (NJ) still has no NY return.
    const b = runS(2025, 'separate', Object.assign({ spouses: [{ workState: 'NY', salary: 0 }, { workState: 'NJ', salary: 50000 }] }, inv));
    checkVals('FS NY salary 0 next to NJ with pay, spouse 1', { values: r0(b) }, Object.assign({ ny_federal_agi: 17500 }, zeroNy));
    checkVals('FS NY salary 0 next to NJ with pay, spouse 2', { values: r1(b) }, noNy);
    check('FS NY salary 0 next to NJ with pay: no pair', b.detail.pairChoice.ny, null);
    // NY salary 0 next to NY with pay 60,000: pair applies. Spouse 2: AGI 77,500, TI 77,500 - 8,000 = 69,500 (65,000 or more:
    // schedule) 600 + 5.5% x (69,500 - 13,900) = 3,658; household credit 0 (combined AGI 95,000 over 32,000); income
    // percentage 60,000 / 77,500 = 0.7742; tax round(3,658 x 0.7742) = 2,832. IT-196 = state taxes paid only, under 8,000,
    // so both standard.
    const c = runS(2025, 'separate', Object.assign({ spouses: [{ workState: 'NY', salary: 0 }, { workState: 'NY', salary: 60000 }] }, inv));
    check('FS NY salary 0 next to NY with pay: pair choice', c.detail.pairChoice.ny, 'standard');
    checkVals('FS NY salary 0 next to NY with pay, spouse 1', { values: r0(c) }, Object.assign({ ny_federal_agi: 17500 }, zeroNy));
    checkVals('FS NY salary 0 next to NY with pay, spouse 2', { values: r1(c) }, {
      ny_federal_agi: 77500, ny_source_income: 60000, ny_deduction: 8000, ny_itemizes: false, ny_taxable_income: 69500,
      ny_tax_before_credits: 3658, ny_credits: 0, ny_base_tax: 3658, ny_income_pct: 0.7742, ny_tax: 2832 });
    // Both NY with salary 0: both have a NY return with tax 0; the pair tie goes to both standard.
    const d = runS(2025, 'separate', Object.assign({ spouses: [{ workState: 'NY', salary: 0 }, { workState: 'NY', salary: 0 }] }, inv));
    check('FS NY both salary 0: pair choice', d.detail.pairChoice.ny, 'standard');
    checkVals('FS NY both salary 0, spouse 1', { values: r0(d) }, Object.assign({ ny_federal_agi: 17500 }, zeroNy));
    checkVals('FS NY both salary 0, spouse 2', { values: r1(d) }, Object.assign({ ny_federal_agi: 17500 }, zeroNy));
    // Both work in NY; spouse 1's 401(k) equals the salary (20,000), so NY wages 0. Spouse 2 holds all property tax
    // 9,000 (IT-196 above 8,000 alone); spouse 1's NY tax is 0 either way, so both itemize. Invariant 6: same ny_itemizes.
    const e = runS(2025, 'separate', { spouses: [{ workState: 'NY', salary: 20000, k401: 20000 }, { workState: 'NY', salary: 60000 }],
                                       interest: 4000, propertyTax: 9000, allocation: { propertyTaxShareA: 0 } });
    check('FS NY wages 0 by 401(k): pair choice', e.detail.pairChoice.ny, 'itemize');
    checkVals('FS NY wages 0 by 401(k), spouse 1', { values: r0(e) }, { ny_federal_agi: 2000, ny_source_income: 0, ny_tax: 0, ny_itemizes: true });
    checkVals('FS NY wages 0 by 401(k), spouse 2', { values: r1(e) }, { ny_federal_agi: 62000, ny_source_income: 60000, ny_itemizes: true });
    check('FS NY wages 0 by 401(k): invariant 6 same ny_itemizes', r0(e).ny_itemizes === r1(e).ny_itemizes, true);
  }
  // Federal pair rule: Spouse 1 itemized just above 15,750 alone, Spouse 2 small: both standard wins.
  {
    const o = { spouses: [{ workState: 'NJ', salary: 60000 }, { workState: 'NJ', salary: 60000 }], mortgageInterest: 16000, allocation: { mortgageShareA: 1 } };
    const r = runS(2025, 'separate', o);
    check('FS fed pair choice', r.detail.pairChoice.federal, 'standard');
    checkVals('FS fed pair spouse 1', { values: r0(r) }, { fed_itemizes: false, fed_std_deduction: 15750 });
    check('FS fed pair: alone it would itemize', runS(2025, 'single', { spouses: [o.spouses[0]], mortgageInterest: 16000 }).values.fed_itemizes, true);
  }

  // ---------------------------------------------------------- New Jersey per status
  checkVals('FS NJ single 10,000 no tax', runS(2025, 'single', { interest: 10000 }), { nj_tax_before_credits: 0 });
  checkVals('FS NJ single 10,001', runS(2025, 'single', { interest: 10001 }), { nj_taxable_income: 9001, nj_tax_before_credits: 126 });
  checkVals('FS NJ hoh 20,000 no tax', runS(2025, 'hoh', { interest: 20000, dependents: kids(8) }), { nj_tax_before_credits: 0 });
  // HoH 20,001: line 42 17,501, Table B midpoint 17,525 x 1.4% = 245.35 -> 245
  checkVals('FS NJ hoh 20,001', runS(2025, 'hoh', { interest: 20001, dependents: kids(8) }), { nj_taxable_income: 17501, nj_tax_before_credits: 245 });
  checkVals('FS NJ joint 20,000 no tax', run(2025, { interest: 20000 }), { nj_tax_before_credits: 0 });
  // NJ 100,000 boundary: Table A 6.37% x 100,000 - 2,126.25 = 4,243.75 -> 4,244; Table B 5.525% x 100,000 - 2,775 = 2,750
  check('FS NJ single 100,000', I.njTax(100000, SP(2025, 'single').nj), 4244);
  check('FS NJ separate 100,000', I.njTax(100000, SP(2026, 'separate').nj), 4244);
  check('FS NJ hoh 100,000', I.njTax(100000, SP(2025, 'hoh').nj), 2750);
  // Separate $25 credit: line 29 15,000, half of 2,000 = 1,000; tax(13,000) 182 vs tax(14,000) 196: 14 < 25 -> credit 25.
  {
    const r = runS(2025, 'separate', { interest: 15000, propertyTax: 2000, allocation: { investmentShareA: 1 } });
    checkVals('FS NJ separate $25 credit', { values: r0(r) }, { nj_property_deduction: 0, nj_tax_before_credits: 196, nj_property_credit: 25, nj_total_tax: 171 });
    // Line 40a = round(7,001 / 2) = 3,501 on each return (docs/spec.md section 5)
    const h = runS(2025, 'separate', { interest: 100000, propertyTax: 7001 });
    check('FS NJ separate half rounds up, spouse 1', r0(h).nj_property_deduction, 3501);
    check('FS NJ separate half rounds up, spouse 2', r1(h).nj_property_deduction, 3501);
  }

  // ---------------------------------------------------------- inputs, defaults and warnings
  {
    const base = { spouses: [{ workState: 'NJ', salary: 70000 }, { workState: 'NJ', salary: 40000 }], interest: 1000 };
    for (const bad of ['married', 5, '']) {
      const r = runS(2025, bad, base);
      check(`FS unknown status ${JSON.stringify(bad)} warning`, hasW(r, `Unknown filing status "${bad}"; married filing jointly used.`), true);
      check(`FS unknown status ${JSON.stringify(bad)} computes joint`, r.values.total_tax, run(2025, base).values.total_tax);
      check(`FS unknown status ${JSON.stringify(bad)} reports joint`, r.filingStatus, 'joint');
    }
    check('FS null status is joint without warning', runS(2025, null, base).warnings.length, 0);
    check('FS missing status reports joint', run(2025, base).filingStatus, 'joint');
    const hw = runS(2025, 'hoh', base);
    check('FS hoh with no dependents warning', hasW(hw, 'Head of household needs a qualifying person, but no dependents are entered; computed as head of household anyway.'), true);
    check('FS hoh with no dependents uses hoh amounts', hw.values.fed_std_deduction, 23625);
    // Allocation shares: below 0 and above 1 clamp with a warning; strings and true / false are missing (0.5), no warning.
    const al = runS(2025, 'separate', Object.assign({}, base, { interest: 1000, mortgageInterest: 4000, donations: 2000, propertyTax: 3000,
      allocation: { investmentShareA: -0.2, mortgageShareA: 1.5, donationShareA: '0.1', propertyTaxShareA: true } }));
    check('FS allocation below 0 warning', hasW(al, 'allocation.investmentShareA must be between 0 and 1; set to 0.'), true);
    check('FS allocation above 1 warning', hasW(al, 'allocation.mortgageShareA must be between 0 and 1; set to 1.'), true);
    check('FS allocation string / boolean: no warning', al.warnings.filter(w => /^allocation\./.test(w)).length, 2);
    check('FS allocation interest on spouse 2', r1(al).investment_income, 1000);
    check('FS allocation mortgage on spouse 1', d0(al).federal.scheduleA[10], 4000);
    check('FS allocation string donation share = 0.5', d0(al).federal.donationsAllowed, 1000);
    check('FS allocation boolean property share = 0.5', d0(al).federal.scheduleA['5b'], 1500);
    // Default claimant: higher preliminary AGI (Spouse 2); equal: Spouse 1; invalid claimedBy warns and uses the default.
    const dc = runS(2025, 'separate', { spouses: [{ workState: 'NJ', salary: 50000 }, { workState: 'NJ', salary: 80000 }], dependents: kids(10) });
    check('FS default claimant spouse 2', r1(dc).nj_exemptions, 2500); check('FS default claimant spouse 1 none', r0(dc).nj_exemptions, 1000);
    const tie = runS(2025, 'separate', { spouses: [{ workState: 'NJ', salary: 50000 }, { workState: 'NJ', salary: 50000 }], dependents: kids(10) });
    check('FS default claimant tie spouse 1', r0(tie).nj_exemptions, 2500);
    const inv = runS(2025, 'separate', { spouses: [{ workState: 'NJ', salary: 50000 }, { workState: 'NJ', salary: 80000 }], dependents: [{ age: 10, claimedBy: 2 }, { age: 9, claimedBy: '0' }, { age: 8, claimedBy: null }] });
    check('FS invalid claimedBy warning', hasW(inv, 'Dependent 1 has no valid claimant; claimed by Spouse 2.'), true);
    check('FS string claimedBy warning', hasW(inv, 'Dependent 2 has no valid claimant; claimed by Spouse 2.'), true);
    check('FS null claimedBy: no warning', inv.warnings.some(w => /^Dependent 3 /.test(w)), false);
    check('FS invalid claimedBy claimant', r1(inv).nj_exemptions, 1000 + 3 * 1500);
    check('FS living-together warning', hasW(inv, 'Filing separately while living together: no earned income credit, no child and dependent care credit, and no New Jersey child tax credit.'), true);
    check('FS no living-together warning without children or childcare', runS(2025, 'separate', base).warnings.length, 0);
    // Default childcare spouse: more children under 13 (Spouse 2); FSA on Spouse 1 then has no expenses (line 16 = 0).
    const cc = runS(2025, 'separate', { spouses: [{ workState: 'NJ', salary: 50000 }, { workState: 'NJ', salary: 50000 }], childcare: 5000,
      dcfsa: { amount: 5000, spouse: 0 }, dependents: [{ age: 3, claimedBy: 1 }, { age: 5, claimedBy: 1 }, { age: 7, claimedBy: 0 }], allocation: { childcareSpouse: 'x' } });
    check('FS default childcare spouse: more children', d0(cc).federal.form2441PartIII[16], 0);
    check('FS invalid childcareSpouse: no warning', cc.warnings.some(w => /childcareSpouse/.test(w)), false);
    // Equal counts: the FSA spouse holds the childcare.
    const eqc = runS(2025, 'separate', { spouses: [{ workState: 'NJ', salary: 50000 }, { workState: 'NJ', salary: 50000 }], childcare: 5000,
      dcfsa: { amount: 5000, spouse: 1 }, dependents: [{ age: 3, claimedBy: 1 }, { age: 7, claimedBy: 0 }] });
    check('FS default childcare spouse: tie goes to the FSA spouse', d1(eqc).federal.form2441PartIII[16], 5000);
    // Donations per return: 60% of own AGI, warning names the spouse.
    const don = runS(2025, 'separate', { interest: 10000, donations: 10000, allocation: { investmentShareA: 1, donationShareA: 1 } });
    check('FS donation clamp per return', hasW(don, 'Spouse 1 donations above 60% of federal AGI; clamped to $6000 (carryovers not modelled).'), true);
    // One-person: dcfsa.spouse is read as 0 whatever it holds.
    check('FS one-person dcfsa.spouse ignored', runS(2025, 'single', { spouses: [{ workState: 'NJ', salary: 50000 }], dcfsa: { amount: 2000, spouse: 1 }, dependents: kids(4), childcare: 3000 }).values.fed_wages, 48000);
  }

  // ---------------------------------------------------------- invariants on random households (docs/spec.md section 13)
  {
    let seed = 20261210;
    const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const pick = a => a[Math.floor(rnd() * a.length)];
    const money = max => Math.round(rnd() * max * 100) / 100;
    const maybe = (p, v) => (rnd() < p ? v : 0);
    const SHARES = [0, 0.125, 0.25, 0.5, 0.625, 0.75, 1];
    function spouse() {
      const ws = pick(['NY', 'NJ', 'NJ', 'none']);
      const salary = ws === 'none' ? 0 : pick([money(40000), money(150000), money(400000)]);
      return { workState: ws, salary, k401: maybe(0.5, money(24000)), healthPremiums: maybe(0.5, money(6000)), hsa: maybe(0.3, money(5000)),
        healthFsa: maybe(0.2, money(3000)), age55: rnd() < 0.2,
        withheld: { fed: rnd() < 0.3 ? money(60000) : null, ny: rnd() < 0.2 ? money(20000) : null, nj: rnd() < 0.2 ? money(10000) : null } };
    }
    function household(year) {
      const nd = pick([0, 0, 1, 2, 3]);
      const deps = []; for (let k = 0; k < nd; k++) deps.push({ age: Math.floor(rnd() * 23), student: rnd() < 0.2, claimedBy: pick([0, 1]) });
      const ord = maybe(0.6, money(30000));
      return { year, spouses: [spouse(), spouse()], dependents: deps, hsaCoverage: pick(['self', 'family']),
        dcfsa: { amount: maybe(0.3, money(8000)), spouse: pick([0, 1]) }, childcare: maybe(0.4, money(15000)),
        interest: maybe(0.6, money(20000)), ordDividends: ord, qualDividends: Math.round(ord * rnd() * 100) / 100,
        stGains: maybe(0.3, money(20000)), ltGains: maybe(0.4, pick([money(20000), money(600000)])),
        donations: maybe(0.4, money(20000)), propertyTax: maybe(0.6, money(25000)), mortgageInterest: maybe(0.5, money(40000)),
        allocation: { investmentShareA: pick(SHARES), propertyTaxShareA: pick(SHARES), mortgageShareA: pick(SHARES), donationShareA: pick(SHARES), childcareSpouse: pick([0, 1]) } };
    }
    const COUNT = 600;
    const swapKey = k => k.replace(/_(a|b)$/, (m, s) => (s === 'a' ? '_b' : '_a'));
    const SUMMED_EXCEPT = ['gross_income', 'total_tax', 'take_home', 'effective_rate', 'donation_savings', 'fed_itemizes', 'ny_itemizes', 'nj_uses_property_deduction', 'ny_income_pct'];
    const PAYROLL = /^(ss|medicare|ny_sdi|ny_pfl|nj_ui|nj_tdi|nj_fli)_(a|b)$|^payroll_total$/;
    let swapBad = 0, sumBad = 0, jointBad = 0, pairBad = 0, nyPairs = 0, oneBad = 0, idBad = 0, defaultBad = 0, totalBad = 0;
    for (let n = 0; n < COUNT; n++) {
      const y = n % 2 ? 2026 : 2025, inp = household(y);
      // 1. joint unchanged: missing filingStatus and "joint" give identical results
      const jm = E.computeTaxes(inp), jj = E.computeTaxes(Object.assign({}, inp, { filingStatus: 'joint' }));
      if (JSON.stringify([jm.values, jm.warnings, jm.detail]) !== JSON.stringify([jj.values, jj.warnings, jj.detail])) defaultBad++;
      // 2. one-person ignores Spouse 2, dcfsa.spouse, allocation and claimedBy
      for (const st of ['single', 'hoh']) {
        const a = E.computeTaxes(Object.assign({}, inp, { filingStatus: st }));
        const b = E.computeTaxes(Object.assign({}, inp, { filingStatus: st, spouses: [inp.spouses[0], { salary: 'junk', workState: 'NY', hsa: -5 }],
          dcfsa: { amount: inp.dcfsa.amount, spouse: 1 - inp.dcfsa.spouse }, allocation: { investmentShareA: 7 },
          dependents: inp.dependents.map(d => Object.assign({}, d, { claimedBy: 9 })) }));
        if (JSON.stringify([a.values, a.warnings]) !== JSON.stringify([b.values, b.warnings])) oneBad++;
        for (const k of ['ss_b', 'medicare_b', 'fed_wages_b', 'nj_wages_b', 'hsa_b', 'health_fsa_b']) if (a.values[k] !== 0) oneBad++;
      }
      // 3 to 6. separate
      const s = E.computeTaxes(Object.assign({}, inp, { filingStatus: 'separate' }));
      const al = inp.allocation;
      const sw = E.computeTaxes(Object.assign({}, inp, { filingStatus: 'separate', spouses: [inp.spouses[1], inp.spouses[0]],
        dcfsa: { amount: inp.dcfsa.amount, spouse: 1 - inp.dcfsa.spouse },
        dependents: inp.dependents.map(d => Object.assign({}, d, { claimedBy: 1 - d.claimedBy })),
        allocation: { investmentShareA: 1 - al.investmentShareA, propertyTaxShareA: 1 - al.propertyTaxShareA, mortgageShareA: 1 - al.mortgageShareA,
                      donationShareA: 1 - al.donationShareA, childcareSpouse: 1 - al.childcareSpouse } }));
      for (const [i, j] of [[0, 1], [1, 0]]) {
        const A = s.returns[i].values, B = sw.returns[j].values;
        for (const k of Object.keys(A)) if (A[k] !== B[swapKey(k)]) { swapBad++; if (swapBad <= 3) check(`FS swap ${n} return ${i} ${k}`, B[swapKey(k)], A[k]); }
      }
      for (const k of Object.keys(s.values)) if (s.values[k] !== sw.values[swapKey(k)]) { swapBad++; if (swapBad <= 3) check(`FS swap ${n} household ${k}`, sw.values[swapKey(k)], s.values[k]); }
      const v0 = s.returns[0].values, v1 = s.returns[1].values;
      for (const k of Object.keys(s.values)) {
        if (SUMMED_EXCEPT.indexOf(k) >= 0 || typeof s.values[k] !== 'number') continue;
        if (s.values[k] !== v0[k] + v1[k]) { sumBad++; if (sumBad <= 3) check(`FS sums ${n} ${k}`, s.values[k], v0[k] + v1[k]); }
      }
      if (s.values.gross_income !== jm.values.gross_income) jointBad++;
      for (const k of Object.keys(jm.values)) if (PAYROLL.test(k) && s.values[k] !== jm.values[k]) jointBad++;
      if (v0.fed_itemizes !== v1.fed_itemizes) pairBad++;
      if (s.detail.pairChoice.ny !== null) { nyPairs++; if (v0.ny_itemizes !== v1.ny_itemizes) pairBad++; }
      for (const v of [v0, v1, s.values]) if (v.total_tax !== v.fed_total_tax + v.payroll_total + v.ny_tax + v.nj_total_tax) totalBad++;
      if (s.values.ny_income_pct !== null) totalBad++;
    }
    check(`FS invariant joint = missing status (${COUNT} households), mismatches`, defaultBad, 0);
    check(`FS invariant one-person ignores Spouse 2 (${2 * COUNT} results), mismatches`, oneBad, 0);
    check(`FS invariant separate swap symmetry (${COUNT} households), mismatching keys`, swapBad, 0);
    check(`FS invariant separate household sums (${COUNT}), mismatches`, sumBad, 0);
    check(`FS invariant separate gross income and payroll = joint (${COUNT}), mismatches`, jointBad, 0);
    check(`FS invariant separate pair rule (${COUNT}; ${nyPairs} with two NY returns), mismatches`, pairBad, 0);
    check('FS invariant random set exercised two NY returns', nyPairs > 20, true);
    check(`FS invariant total_tax identity per return (${COUNT}), mismatches`, totalBad, 0);

    // 7. rate identities (unit level, every year)
    for (const y of [2025, 2026]) {
      const sg = SP(y, 'single'), sp = SP(y, 'separate'), hh = SP(y, 'hoh'), jt = SP(y, 'joint');
      const top37 = sp.fed.brackets[sp.fed.brackets.length - 1].over, line13 = sp.fed.qdcgt.fifteenMax;
      for (let n = 0; n < COUNT; n++) {
        const ti = money(top37 - 1);
        if (I.fedTax(ti, sg.fed) !== I.fedTax(ti, sp.fed)) idBad++;
        const qi = money(line13), qd = Math.round(qi * rnd() * 100) / 100;
        if (I.qdcgtWorksheet(qi, qd, 0, sg.fed)[25] !== I.qdcgtWorksheet(qi, qd, 0, sp.fed)[25]) idBad++;
        const x = money(pick([90000, 2000000]));
        if (I.njTax(x, sg.nj) !== I.njTax(x, sp.nj)) idBad++;
        if (I.njTax(x, hh.nj) !== I.njTax(x, jt.nj)) idBad++;
        const agi = money(pick([100000, 400000, 30000000])), t = money(agi);
        const a = I.nyLine38(t, agi, sg.ny), b = I.nyLine38(t, agi, sp.ny);
        if (a.tax !== b.tax || a.method !== b.method) idBad++;
      }
      check(`FS separate 37% start ${y}`, top37, y === 2025 ? 375800 : 384350);
    }
    check(`FS invariant rate identities (${2 * COUNT * 5} comparisons), mismatches`, idBad, 0);

    // 8. single equals one separate return (Spouse 2 none, all shares 1, no dependents / FSA / childcare / property tax,
    // Medicare wages and AGI at most 125,000, earned income above the single no-child EIC end, both standard).
    let eightBad = 0, eightN = 0;
    for (let n = 0; n < COUNT; n++) {
      const y = n % 2 ? 2026 : 2025;
      const sal = 25000 + money(90000), k401 = maybe(0.5, money(Math.min(10000, sal - 24000)));
      const s1 = { workState: pick(['NY', 'NJ']), salary: sal, k401, healthPremiums: maybe(0.5, money(3000)), withheld: { fed: null, ny: null, nj: null } };
      const o = { year: y, spouses: [s1, { workState: 'none', salary: 0, withheld: { fed: null, ny: null, nj: null } }], dependents: [],
        interest: maybe(0.5, money(3000)), ordDividends: 0, qualDividends: 0, stGains: 0, ltGains: maybe(0.5, money(3000)),
        donations: maybe(0.3, money(800)), propertyTax: 0, mortgageInterest: 0,
        allocation: { investmentShareA: 1, propertyTaxShareA: 1, mortgageShareA: 1, donationShareA: 1 } };
      const single = E.computeTaxes(Object.assign({}, o, { filingStatus: 'single' }));
      const sep = E.computeTaxes(Object.assign({}, o, { filingStatus: 'separate' }));
      const a = sep.returns[0].values;
      // The New York household credit flows into the computed NY tax, and from there into federal Schedule A line 5a and
      // the NJ credit for tax paid to NY, so a NY worker needs AGI over 32,000 (both credits 0) for any key to match.
      if (a.fed_agi > 125000 || single.values.fed_itemizes || single.values.ny_itemizes || (s1.workState === 'NY' && a.fed_agi <= 32000)) continue;
      eightN++;
      for (const k of Object.keys(single.values)) {
        if (!(k.startsWith('fed_') || k.startsWith('nj_') || k.startsWith('ny_') || PAYROLL.test(k))) continue;
        if (single.values[k] !== a[k]) { eightBad++; if (eightBad <= 3) check(`FS single = separate return ${n} ${k}`, a[k], single.values[k]); }
      }
    }
    check(`FS invariant single = one separate return (${eightN} households), mismatching keys`, eightBad, 0);
    check('FS invariant 8 exercised enough households', eightN >= 500, true);
  }
}

// ============================================================ AMT and the 2026 itemized limitation
// docs/spec.md section 6 row "AMT and the itemized limitation"; research/25 rule items 1 to 7 and worked example.
// Hand-computed from the forms: R = worksheet line 1 - Schedule A line 18 (5.4% x min(D, AGI - status start));
// Form 6251 line 4 = 1b + 2a - R (separate: then the line 4 add-back). "Old" = the draft form followed literally
// (line 3 = 0), which is also the warning test. All wages are box 1 = salary (no pre-tax items); SALT is at its
// 10,000 floor (5,000 halved on a separate return) because AGI is past the phase-down and property tax alone covers it.
{
  const W26 = R => `AMT left out the itemized deduction limitation of $${R}, as the law says; the IRS draft 2026 Form 6251 has no line for this and would give a higher tax.`;
  const amtWarn = res => res.warnings.filter(w => w.startsWith('AMT left out')).length;
  const m6251 = res => res.detail.federal.form6251;
  const S1 = (salary, extra) => Object.assign({ workState: 'NJ', salary }, extra || {});

  // research/25 worked example, single 2026: AGI 1,000,000 all wages; taxes 10,000 (SALT floor), mortgage 30,000,
  // charity 20,000 - 0.5% x 1,000,000 = 15,000. D = 55,000; R = 5.4% x min(55,000, 1,000,000 - 640,600) = 2,970;
  // line 18 = 52,030; 1b = 947,970; line 4 = 947,970 + 10,000 - 2,970 = 955,000 (= 1,000,000 - (55,000 - 10,000)).
  // Exemption 90,100 - 50% x 455,000 < 0 -> 0. TMT = 28% x 955,000 - 4,890 = 262,510 (literal form: 957,970 ->
  // 263,341.60 -> 263,342; 831.60 apart as research/25 says). Regular tax on 947,970 = 192,979.25 + 37% x 307,370
  // = 306,706.15 -> 306,706 > both, so AMT 0 either way and no warning.
  {
    const r = run(2026, { filingStatus: 'single', spouses: [S1(1000000)], propertyTax: 10000, mortgageInterest: 30000, donations: 20000 });
    const M = m6251(r), A = r.detail.federal.scheduleA;
    check('AMT-R25 example itemized before limitation', A.total, 55000);
    check('AMT-R25 example Schedule A line 18', A.itemized, 52030);
    check('AMT-R25 example 6251 line 1b', M['1b'], 947970);
    check('AMT-R25 example 6251 line 2a', M['2a'], 10000);
    check('AMT-R25 example 6251 line 3 (-R)', M[3], -2970);
    check('AMT-R25 example 6251 line 4', M[4], 955000);
    check('AMT-R25 example 6251 line 5 exemption', M[5], 0);
    check('AMT-R25 example tentative minimum tax', M[7], 262510);
    checkVals('AMT-R25 example', r, { fed_itemizes: true, fed_regular_tax: 306706, fed_amt: 0 });
    check('AMT-R25 example: R > 0 but AMT 0 both ways, no warning', amtWarn(r), 0);
  }

  // Single 2026, AMT owed, exemption fully phased out. Wages 60,000, LTCG 940,000, AGI 1,000,000; property 10,000,
  // mortgage 40,000: D = 50,000, R = 5.4% x 50,000 = 2,700, line 18 = 47,300, TI = 952,700 (12,700 ordinary).
  // Regular: QDCG 0% band 49,450 - 12,700 = 36,750; 15% on 545,500 - 49,450 = 496,050 -> 74,407.50; 20% on
  // 940,000 - 36,750 - 496,050 = 407,200 -> 81,440; ordinary 12,700 by Tax Table (midpoint 12,725: 1,240 + 12% x 325
  // = 1,279) -> 157,126.50 -> 157,127. AMT line 4 = 952,700 + 10,000 - 2,700 = 960,000; exemption 0; ordinary part
  // 20,000 x 26% = 5,200; gains as regular (74,407.50 -> 74,408 and 81,440) -> TMT 161,048; AMT 3,921.
  // Literal form: line 4 962,700, ordinary 22,700 x 26% = 5,902 -> TMT 161,750, AMT 4,623 (702 = 26% x 2,700).
  {
    const r = run(2026, { filingStatus: 'single', spouses: [S1(60000)], ltGains: 940000, propertyTax: 10000, mortgageInterest: 40000 });
    const M = m6251(r);
    check('AMT-single 6251 line 3', M[3], -2700);
    check('AMT-single 6251 line 4', M[4], 960000);
    check('AMT-single TMT', M[7], 161048);
    checkVals('AMT-single', r, { fed_itemizes: true, fed_taxable_income: 952700, fed_regular_tax: 157127, fed_amt: 3921 });
    check('AMT-single warning text', r.warnings.indexOf(W26('2,700')) >= 0, true);
    check('AMT-single warning once', amtWarn(r), 1);
  }

  // Head of household 2026, same income. Regular: ordinary 12,700 at 10% (midpoint 12,725 -> 1,272.50 -> 1,273);
  // 0% band 66,200 - 12,700 = 53,500; 15% on 579,600 - 66,200 = 513,400 -> 77,010; 20% on 940,000 - 53,500 - 513,400
  // = 373,100 -> 74,620 -> 152,903. AMT: line 4 960,000, ordinary 20,000 x 26% = 5,200 + 77,010 + 74,620 = 156,830;
  // AMT 3,927 (literal form 4,629, 702 apart).
  {
    const r = run(2026, { filingStatus: 'hoh', spouses: [S1(60000)], dependents: kids(10), ltGains: 940000, propertyTax: 10000, mortgageInterest: 40000 });
    const M = m6251(r);
    check('AMT-hoh 6251 line 3', M[3], -2700);
    check('AMT-hoh 6251 line 4', M[4], 960000);
    check('AMT-hoh TMT', M[7], 156830);
    checkVals('AMT-hoh', r, { fed_itemizes: true, fed_regular_tax: 152903, fed_amt: 3927 });
    check('AMT-hoh warning', r.warnings.indexOf(W26('2,700')) >= 0, true);
  }

  // Joint 2026 inside the exemption phase-out (effect 1.5 x 26%). Wages 30,000 + 30,000, LTCG 1,256,000, AGI 1,316,000;
  // D = 50,000, R = 5.4% x min(50,000, 547,300) = 2,700, line 18 = 47,300, TI = 1,268,700 (12,700 ordinary).
  // Regular: 12,700 by table (midpoint 12,725 x 10% -> 1,273); 0% band 98,900 - 12,700 = 86,200; 15% on 613,700 - 98,900
  // = 514,800 -> 77,220; 20% on 1,256,000 - 86,200 - 514,800 = 655,000 -> 131,000; total 209,493.
  // AMT: line 4 = 1,268,700 + 10,000 - 2,700 = 1,276,000; exemption 140,200 - 50% x 276,000 = 2,200; line 6 1,273,800;
  // ordinary 17,800 x 26% = 4,628; TMT 4,628 + 77,220 + 131,000 = 212,848; AMT 3,355.
  // Literal form: line 4 1,278,700, exemption 850, line 6 1,277,850, ordinary 21,850 -> 5,681; AMT 4,408.
  // 4,408 - 3,355 = 1,053 = 26% x 1.5 x 2,700.
  {
    const r = run(2026, { spouses: [S1(30000), S1(30000)], ltGains: 1256000, propertyTax: 10000, mortgageInterest: 40000 });
    const M = m6251(r);
    check('AMT-joint 6251 line 3', M[3], -2700);
    check('AMT-joint 6251 line 4', M[4], 1276000);
    check('AMT-joint 6251 line 5 exemption (inside phase-out)', M[5], 2200);
    check('AMT-joint 6251 line 6', M[6], 1273800);
    check('AMT-joint TMT', M[7], 212848);
    checkVals('AMT-joint', r, { fed_itemizes: true, fed_taxable_income: 1268700, fed_regular_tax: 209493, fed_amt: 3355 });
    check('AMT-joint warning', r.warnings.indexOf(W26('2,700')) >= 0, true);
  }

  // Separate 2026, past the line 4 add-back zero point (640,200). Each spouse: wages 50,000, half of LTCG 1,300,000
  // (650,000), half of property tax 20,000 and mortgage 80,000. Per return AGI 700,000; taxes 5,000 (halved floor),
  // D = 45,000, R = 5.4% x min(45,000, 700,000 - 384,350) = 2,430; line 18 = 42,570; TI 657,430 (7,430 ordinary).
  // Regular: 7,430 by table (midpoint 7,425 x 10% = 742.50 -> 743); 0% band 49,450 - 7,430 = 42,020; 15% on 306,850 -
  // 49,450 = 257,400 -> 38,610; 20% on 650,000 - 42,020 - 257,400 = 350,580 -> 70,116; total 109,469.
  // AMT: line 4 before add-back = 657,430 + 5,000 - 2,430 = 660,000; add-back min(50% x 19,800, 70,100) = 9,900 ->
  // 669,900; exemption 0; ordinary 19,900 x 26% = 5,174; TMT 5,174 + 38,610 + 70,116 = 113,900; AMT 4,431 per return.
  // Literal form: 662,430 + 11,115 = 673,545; ordinary 23,545 -> 6,121.70 -> 6,122; TMT 114,848; AMT 5,379.
  // Line 4 moves by 1.5 x R (3,645). Both-standard pair: regular 117,843 + AMT 16,951 each, so both itemize.
  {
    const r = run(2026, { filingStatus: 'separate', spouses: [S1(50000), S1(50000)], ltGains: 1300000, propertyTax: 20000, mortgageInterest: 80000 });
    for (const i of [0, 1]) {
      const M = r.detail.returns[i].federal.form6251;
      check(`AMT-separate return ${i} 6251 line 3`, M[3], -2430);
      check(`AMT-separate return ${i} 6251 line 4 (after add-back)`, M[4], 669900);
      check(`AMT-separate return ${i} TMT`, M[7], 113900);
      checkVals(`AMT-separate return ${i}`, { values: r.returns[i].values }, { fed_itemizes: true, fed_regular_tax: 109469, fed_amt: 4431 });
    }
    check('AMT-separate household fed_amt', r.values.fed_amt, 8862);
    check('AMT-separate warning', r.warnings.indexOf(W26('2,430')) >= 0, true);
  }

  // Non-itemizer, single 2026: no line 3. Wages 30,000, LTCG 970,000, standard 16,100, TI 983,900 (13,900 ordinary).
  // Regular: 13,900 by table (midpoint 13,925: 1,240 + 12% x 1,525 = 1,423); 0% band 35,550; 15% on 496,050 -> 74,407.50;
  // 20% on 438,400 -> 87,680; 163,510.50 -> 163,511. AMT line 4 = 983,900 + 16,100 = 1,000,000; ordinary 30,000 x 26%
  // = 7,800 + 74,408 + 87,680 = 169,888; AMT 6,377. Same as before the rule.
  {
    const r = run(2026, { filingStatus: 'single', spouses: [S1(30000)], ltGains: 970000 });
    const M = m6251(r);
    check('AMT-non-itemizer no line 3', M[3], undefined);
    check('AMT-non-itemizer 6251 line 4', M[4], 1000000);
    checkVals('AMT-non-itemizer', r, { fed_itemizes: false, fed_regular_tax: 163511, fed_amt: 6377 });
    check('AMT-non-itemizer no warning', amtWarn(r), 0);
  }

  // 2025 itemizer (flag false): the single household above in 2025. No limitation (line 18 = D = 50,000), TI 950,000
  // (10,000 ordinary). Regular: 10,000 by table (midpoint 10,025 x 10% -> 1,003); 0% band 38,350; 15% on 485,050 ->
  // 72,757.50; 20% on 416,600 -> 83,320; 157,080.50 -> 157,081. AMT line 4 = 950,000 + 10,000 = 960,000; exemption
  // 88,100 - 25% x 333,650 = 4,687.50 -> 4,688; line 6 955,312; ordinary 15,312 x 26% = 3,981.12 -> 3,981; TMT
  // 3,981 + 72,758 + 83,320 = 160,059; AMT 2,978. Unchanged by the 2026 rule.
  {
    const r = run(2025, { filingStatus: 'single', spouses: [S1(60000)], ltGains: 940000, propertyTax: 10000, mortgageInterest: 40000 });
    const M = m6251(r);
    check('AMT-2025 flag off', P[2025].fed.amtRemovesItemizedLimitation, false);
    check('AMT-2026 flag on', P[2026].fed.amtRemovesItemizedLimitation, true);
    check('AMT-2025 no line 3', M[3], undefined);
    check('AMT-2025 6251 line 4', M[4], 960000);
    check('AMT-2025 6251 line 5', M[5], 4688);
    checkVals('AMT-2025', r, { fed_itemizes: true, fed_itemized_total: 50000, fed_regular_tax: 157081, fed_amt: 2978 });
    check('AMT-2025 no warning', amtWarn(r), 0);
  }
}

// ============================================================ New York residents (docs/spec.md sections 1, 2, 8 to 14)
// Expected values are the research's own arithmetic or official rows (research/16, 18, 19, 20, 23), or hand
// arithmetic from the rate schedules and tables quoted there (shown in each comment). SP(y, s) = status parameters.
{
  const SP = (y, s) => I.statusParams(y, s);
  const W0 = { fed: null, ny: null, nj: null };
  const homeRun = (y, home, o) => run(y, Object.assign({ home }, o));

  // ---- research/23: the four 2025 households, every line listed ----
  {
    const a = homeRun(2025, 'NYC', { filingStatus: 'single', spouses: [{ workState: 'NY', salary: 36000, k401: 1000 }],
      interest: 200, dependents: kids(2), childcare: 6000, donations: 300 });
    checkVals('R23 a', a, { ny_escc: 1000, ny_care_credit: 744, ny_eitc: 729, ny_tax: -1195, nyc_tax_before_credits: 905,
      nyc_school_credit: 63 + 53, nyc_eitc: 365, nyc_elimination_credit: 141, nyc_tax: 283, fed_total_tax: -3251,
      payroll_total: 2925, total_tax: -1238, nj_total_tax: 0, yonkers_tax: 0 });
    check('R23 a home', a.home, 'NYC');
    check('R23 a line 69', a.detail.nyc.L[69], 63); check('R23 a line 69a', a.detail.nyc.L['69a'], 53);
    const b = homeRun(2025, 'NY', { spouses: [{ workState: 'NJ', salary: 110000, k401: 8000 },
      { workState: 'NY', salary: 70000, k401: 3000, healthPremiums: 3000 }], dependents: kids(3, 8), childcare: 6000,
      interest: 1500, ordDividends: 2000, qualDividends: 1500, ltGains: 3000, propertyTax: 14000, mortgageInterest: 16000, donations: 4000 });
    checkVals('R23 b', b, { nj_gross_income: 175500, nj_nr_source_income: 102000, nj_tax_before_credits: 6818,
      nj_nr_income_pct: 0.5812, nj_total_tax: 3963, ny_deduction: 34000, ny_taxable_income: 136500,
      ny_tax_before_credits: 7508, ny_resident_credit: 3963, ny_base_tax: 3545, ny_escc: 307, ny_care_credit: 240,
      ny_tax: 2998, fed_total_tax: 12609, payroll_total: 14644, total_tax: 34214, nyc_tax: 0, yonkers_tax: 0 });
    check('R23 b line 5a', b.detail.stateIncomeTaxPaid.line5a, 8064);
    const c = homeRun(2025, 'Yonkers', { filingStatus: 'hoh', spouses: [{ workState: 'NY', salary: 95000, k401: 6000, healthPremiums: 2400 }],
      interest: 800, dependents: kids(5, 12), childcare: 4000, propertyTax: 7500, mortgageInterest: 9000, donations: 1500 });
    checkVals('R23 c', c, { ny_tax_before_credits: 3459, ny_escc: 462, ny_care_credit: 480, ny_tax: 2517,
      yonkers_surcharge: 422, yonkers_tax: 422, fed_total_tax: 2113, payroll_total: 7470, total_tax: 12522 });
    const d = homeRun(2025, 'NJ', { spouses: [{ workState: 'NY', salary: 85000, k401: 5000, workInYonkers: true },
      { workState: 'NJ', salary: 60000, k401: 2000 }], dependents: kids(10), interest: 500, propertyTax: 11000 });
    checkVals('R23 d', d, { ny_tax: 3784, yonkers_earnings_tax: 400, yonkers_tax: 400, yonkers_wages_a: 80000,
      nj_total_tax: 1722, nj_coj_credit: 2354, fed_total_tax: 11168, payroll_total: 11974, total_tax: 29048 });
    check('R23 d Y-203 cap', d.detail.yonkers.y203.cap, 1097);
    check('R23 d no cap warning', d.warnings.some(w => /Yonkers earnings tax reduced/.test(w)), false);
  }

  // ---- research/28: NJ home, A at a Yonkers job, B elsewhere in New York State, 2025, every hand-worked line ----
  // Joint, kids 6 and 9, interest 3,000. Payroll items rounded first (research/28 Part 2 note): 18,750, total 63,475.
  {
    const r28 = s => homeRun(2025, 'NJ', { spouses: [{ workState: 'NY', workInYonkers: true, salary: s },
      { workState: 'NY', salary: 95000 }], dependents: kids(6, 9), interest: 3000 });
    const a = r28(140000);
    checkVals('R28 1', a, { fed_wages: 235000, fed_agi: 238000, fed_std_deduction: 31500, fed_salt_deduction: 14638,
      fed_itemizes: false, fed_taxable_income: 206500, fed_regular_tax: 35258, fed_amt: 0, fed_ctc_nonrefundable: 4400,
      fed_actc: 0, fed_eitc: 0, fed_niit: 0, fed_addl_medicare: 0, fed_total_tax: 30858,
      ss_a: 8680, medicare_a: 2030, ny_sdi_a: 31, ny_pfl_a: 355, ss_b: 5890, medicare_b: 1378, ny_sdi_b: 31, ny_pfl_b: 355,
      payroll_total: 18750, ny_federal_agi: 238000, ny_source_income: 235000, ny_deduction: 16050, ny_exemptions: 2000,
      ny_taxable_income: 219950, ny_tax_before_credits: 13197, ny_household_credit: 0, ny_credits: 0, ny_base_tax: 13197,
      ny_income_pct: 0.9874, ny_tax: 13031, yonkers_wages_a: 140000, yonkers_earnings_tax: 700, yonkers_tax: 700,
      nj_wages_a: 140000, nj_wages_b: 95000, nj_gross_income: 238000, nj_exemptions: 5000, nj_taxable_income: 233000,
      nj_property_deduction: 0, nj_tax_before_credits: 10800, nj_income_taxed_by_ny: 235000, nj_coj_credit: 10664,
      nj_property_credit: 0, nj_ctc: 0, nj_eitc: 0, nj_total_tax: 136, total_tax: 63475 });
    const ya = a.detail.yonkers, ypa = ya.y203.people[0];
    check('R28 1 Y-203 line 4', ypa[4], 0); check('R28 1 Y-203 line 5', ypa[5], 140000); check('R28 1 Y-203 line 6', ypa[6], 700);
    check('R28 1 resident IT-201 line 39', ya.residentBasis[39], 13197); check('R28 1 resident IT-201 line 41', ya.residentBasis[41], 0);
    check('R28 1 resident IT-201 line 46', ya.residentBasis[46], 13197); check('R28 1 resident IT-213', ya.residentBasis[63], 0);
    check('R28 1 Yonkers limit line o', ya.y203.cap, 2210); check('R28 1 limit not applied', ya.y203.capped, false);
    const [s1, s2] = a.detail.nj.propertyAndCoj.columnB.schedules;
    for (const [n, S, exp] of [[1, s1, { 1: 140000, 3: 0.5882353, 7: 10800, 8: 6353, '9a': 8463, 9: 6353 }],
      [2, s2, { 1: 95000, 3: 0.3991597, 7: 10800, 8: 4311, '9a': 5268, 9: 4311 }]]) {
      for (const k of Object.keys(exp)) check(`R28 1 NJ-COJ ${n} line ${k}`, S[k], exp[k]);
    }
    check('R28 1 no warnings', a.warnings.length, 0);
    // Part 3: A's salary 28,000 (Y-203 exclusion 1,000). NJ-COJ values are research/28 observation 3, with the Yonkers
    // amount measured before the exclusion (spec [OPEN 11]): line 8 = 3,910 x 28,000 / 126,000 = 869 and x 95,000 = 2,948.
    const b = r28(28000);
    checkVals('R28 3', b, { yonkers_wages_a: 28000, yonkers_earnings_tax: 135, yonkers_tax: 135, nj_tax_before_credits: 3910,
      nj_coj_credit: 3817 });
    const yb = b.detail.yonkers, ypb = yb.y203.people[0];
    check('R28 3 Y-203 line 3b', ypb['3b'], 28000); check('R28 3 Y-203 line 4', ypb[4], 1000);
    check('R28 3 Y-203 line 5', ypb[5], 27000); check('R28 3 Y-203 line 6', ypb[6], 135);
    check('R28 3 resident IT-201 line 33', yb.residentBasis[33], 126000); check('R28 3 resident IT-201 line 39', yb.residentBasis[39], 5727);
    check('R28 3 resident IT-201 line 46', yb.residentBasis[46], 5727); check('R28 3 resident IT-213', yb.residentBasis[63], 396);
    check('R28 3 Yonkers limit line o', yb.y203.cap, 893); check('R28 3 limit not applied', yb.y203.capped, false);
    const [t1, t2] = b.detail.nj.propertyAndCoj.columnB.schedules;
    check('R28 3 NJ-COJ 1 line 1', t1[1], 28000); check('R28 3 NJ-COJ 1 line 8', t1[8], 869);
    check('R28 3 NJ-COJ 2 line 1', t2[1], 95000); check('R28 3 NJ-COJ 2 line 8', t2[8], 2948);
  }

  // ---- research/18 worked examples A to I (functions, then households) ----
  {
    const ny = (y, s) => SP(y, s).ny;
    check('R18 A 2025', I.nyLine38(112000, 120000, ny(2025, 'single')).tax, 6292);
    check('R18 A 2026', I.nyLine38(112000, 120000, ny(2026, 'single')).tax, 6181);
    check('R18 B 2025', I.nyLine38(242000, 250000, ny(2025, 'single')).tax, 16013);
    check('R18 B 2026', I.nyLine38(242000, 250000, ny(2026, 'single')).tax, 15947);
    check('R18 C 2025', I.nyLine38(288800, 300000, ny(2025, 'hoh')).tax, 18899);
    check('R18 C 2026', I.nyLine38(288800, 300000, ny(2026, 'hoh')).tax, 18795);
    check('R18 D 2025', I.nyLine38(78800, 90000, ny(2025, 'hoh')).tax, 4086);
    check('R18 D 2026', I.nyLine38(78800, 90000, ny(2026, 'hoh')).tax, 4006);
    check('R18 E table', I.nyLine38(11950, 30000, ny(2025, 'joint')).tax, 479);
    check('R18 E household', I.nyHouseholdCredit(30000, 4, ny(2025, 'joint')), 35);
    check('R18 E EIC', I.it215Resident(3000, 479, 0, 35, ny(2025, 'joint'))[16], 865);
    check('R18 F 2025', I.esccCredit(kids(2, 8), 123456, ny(2025, 'joint'))[9], 1115);
    check('R18 F 2025 line 8', I.esccCredit(kids(2, 8), 123456, ny(2025, 'joint'))[8], 215);
    check('R18 F 2026', I.esccCredit(kids(2, 8), 123456, ny(2026, 'joint'))[9], 1285);
    check('R18 G line 39', I.nyLine38(92000, 100000, ny(2025, 'single')).tax, 4952);
    const g = I.it112r({ fedWagesOfNjWorkers: 100000 }, { 33: 100000, 39: 4952, 40: 0 }, { total: 3500, L: { '29B': 100000 } }, ny(2025, 'single'));
    check('R18 G line 26', g[26], 1); check('R18 G line 27', g[27], 4952); check('R18 G line 34', g[34], 3500);
    check('R18 G2 line 39', I.nyLine38(132000, 140000, ny(2025, 'single')).tax, 7719);
    const g2 = I.it112r({ fedWagesOfNjWorkers: 100000 }, { 33: 140000, 39: 7719, 40: 0 }, { total: 3500, L: { '29B': 100000 } }, ny(2025, 'single'));
    check('R18 G2 line 26', g2[26], 0.7143); check('R18 G2 line 27', g2[27], 5514); check('R18 G2 line 34', g2[34], 3500);
    // IT-112-R cap (line 28 = lesser of 24 and 27): hypothetical NJ tax above the New York share.
    const gc = I.it112r({ fedWagesOfNjWorkers: 100000 }, { 33: 100000, 39: 3000, 40: 200 }, { total: 3500, L: { '29B': 100000 } }, ny(2025, 'single'));
    check('IT-112-R cap line 27', gc[27], 2800); check('IT-112-R cap line 34', gc[34], 2800);
    const it196 = I.nyItemized({ fagi: 400000, nyagi: 400000, incomeTaxes: 12000, realEstate: 15000, mortgage: 20000, gifts: 5000 }, ny(2025, 'single'));
    check('R18 H line 40', it196.lines[40], 50221); check('R18 H line 41', it196.lines[41], 11590); check('R18 H deduction', it196.deduction, 28973);
    // I: 2026 care credit, reading 1. One child, 5,000 paid, earned 40,000 and 10,000.
    const R = { careKids: 1, qualifiedCare: 5000, dcfsa: 0, ownWages: [40000, 10000] };
    check('R18 I 2026 AGI 50,000', I.nyCare2026(R, 50000, ny(2026, 'joint')).credit, 1388);
    check('R18 I 2026 AGI 200,000', I.nyCare2026(R, 200000, ny(2026, 'joint')).credit, 263);
    check('R18 I 2026 floor at 219,000', I.nyCare2026(R, 219000, ny(2026, 'joint')).pct, 0.04);
    // Same household 2025 at a NY home (IT-216 line 14 = 600) and 2026 (1,388): joint, wages 40,000 / 10,000.
    for (const [y, credit] of [[2025, 600], [2026, 1388]]) {
      const r = homeRun(y, 'NY', { spouses: [{ workState: 'NY', salary: 40000 }, { workState: 'NY', salary: 10000 }],
        dependents: kids(8), childcare: 5000 });
      check(`R18 I ${y} household ny_care_credit`, r.values.ny_care_credit, credit);
    }
    // ESCC, one child aged 4 in 2025 (docs/spec.md section 13): line 4 = 330, before the phase-out.
    const e4 = homeRun(2025, 'NY', { filingStatus: 'single', spouses: [{ workState: 'NY', salary: 50000 }], dependents: kids(4) });
    check('ESCC age 4 line 4', e4.detail.it201.it213[4], 330); check('ESCC age 4 credit', e4.values.ny_escc, 330);
    // ESCC by age group and year: ages 3 (young) and 16 (older), 17 (none); joint FAGI under 110,000.
    for (const [y, young, older] of [[2025, 1000, 330], [2026, 1000, 500]]) {
      const L = I.esccCredit(kids(3, 16, 17), 100000, ny(y, 'joint'));
      check(`ESCC ${y} young`, L[2], young); check(`ESCC ${y} older`, L[4], older); check(`ESCC ${y} total`, L[9], young + older);
    }
    // Phase-out thresholds by status: 1 older child, FAGI 80,999 -> line 6 = 80,000: single over 75,000 by 5,000 -> 82.50 -> 83.
    check('ESCC single phase-out', I.esccCredit(kids(10), 80999, ny(2025, 'single'))[8], 83);
    check('ESCC separate phase-out', I.esccCredit(kids(10), 60000, ny(2025, 'separate'))[8], 83);
    check('ESCC hoh phase-out', I.esccCredit(kids(10), 80000, ny(2025, 'hoh'))[9], 330 - 83);
  }

  // ---- research/19 worked checks 1 to 14 ----
  {
    const C = (s, y = 2025) => SP(y, s).nyc;
    check('R19 1 MFJ 38,275', I.nycTax(38275, C('joint')), 1292);
    check('R19 2 single 64,960', I.nycTax(64960, C('single')), 2393);
    check('R19 3 MFJ 64,960', I.nycTax(64960, C('joint')), 2308);
    check('R19 3 HOH 64,960', I.nycTax(64960, C('hoh')), 2369);
    check('R19 4 single 100,000', I.nycTax(100000, C('single')), 3751);
    check('R19 5 MFJ household', I.nyHouseholdCredit(16000, 4, C('joint')), 100);
    check('R19 6 MFS household', I.nyHouseholdCredit(16000, 4, C('separate')), 50);
    // 7: school rate reduction MFJ line 47 = 100,000: 37 + 0.00228 x 78,400 = 215.75 -> 216 (household check below).
    const s7 = homeRun(2025, 'NYC', { spouses: [{ workState: 'NY', salary: 116050 }] });
    check('R19 7 line 47', s7.values.nyc_taxable_income, 100000); check('R19 7 line 69a', s7.detail.nyc.L['69a'], 216);
    check('R19 7 line 69', s7.detail.nyc.L[69], 125);
    check('R19 8 EIC rate', I.nycEicRate(16000, C('joint')), 0.23);
    check('R19 10 elimination', I.nycElimination(48000, 2, 0, 1200, 0, 0, C('joint'))[11], 804);
    check('R19 10 fraction', I.nycElimination(48000, 2, 0, 1200, 0, 0, C('joint'))[5], 0.67);
    check('R19 11 surcharge', I.yonkersSurchargeOf(2000, 330, 0, 300, P[2025].yonkers), 229);
    const yk = w => I.yonkersEarnings([{ index: 0, fedWagesRaw: w }], Infinity, P[2025].yonkers).tax;
    check('R19 12 / R16 Yonkers 25,000', yk(25000), 120);
    check('R19 13 Yonkers 30,000', yk(30000), 145); check('R19 13 Yonkers 30,001', yk(30001), 150);
    check('R19 14 Yonkers 2,500', yk(2500), 0);
    // Exclusion steps at each edge: 10,000 -> 7,000 x .005 = 35; 10,001 -> 8,001 -> 40.005 -> 40; 20,000 -> 90; 20,001 -> 95.
    check('Y-203 10,000', yk(10000), 35); check('Y-203 10,001', yk(10001), 40);
    check('Y-203 20,000', yk(20000), 90); check('Y-203 20,001', yk(20001), 95);
    check('Y-203 3,000', yk(3000), 0);
    // 9: city care credit = state credit x 1.0000 x 0.735 at FAGI 25,100 (IT-216-I Worksheet 2 table, row 25,000 to 25,500).
    check('R19 9 care pct', I.nyCareTableLookup(25100, C('single').careTable), 0.735);
    // EIC rate table edges: under 5,000 .30; 7,000 = .30 - round4(2,001 x .00002 = .04002) = .2600; 40,000 and up .10.
    check('NYC EIC rate 4,999', I.nycEicRate(4999, C('single')), 0.30);
    check('NYC EIC rate 7,000', I.nycEicRate(7000, C('single')), 0.26);
    check('NYC EIC rate 45,000', I.nycEicRate(45000, C('single')), 0.10);
    // Elimination: above 5,000 over threshold, 0; investment income over 10,000 or no dependent: no credit.
    check('IT-270 excess 5,001', I.nycElimination(46350 + 5001, 2, 0, 1200, 0, 0, C('joint'))[11], 0);
    check('IT-270 investment 10,001', I.nycElimination(46350, 2, 10001, 1200, 0, 0, C('joint')), null);
    check('IT-270 no dependent', I.nycElimination(30000, 0, 0, 1200, 0, 0, C('single')), null);
    check('IT-270 single 1 dep threshold', I.nycElimination(31503, 1, 0, 500, 0, 0, C('single'))[11], 500);
    check('IT-270 hoh uses single table', I.nycElimination(31503, 1, 0, 500, 0, 0, C('hoh'))[2], 31503);
  }

  // ---- research/20 NJ-1040NR worked examples (2025 and 2026) ----
  for (const y of [2025, 2026]) {
    const j = homeRun(y, 'NY', { spouses: [
      { workState: 'NJ', salary: 120000, k401: 10000, healthPremiums: 3000, healthFsa: 1000, hsa: 2000 },
      { workState: 'NY', salary: 60000, k401: 5000 }], dcfsa: { amount: 5000, spouse: 0 }, dependents: kids(5, 9),
      interest: 1200, ordDividends: 800, ltGains: 3000 });
    checkVals(`R20 joint ${y}`, j, { nj_gross_income: 170000, nj_nr_source_income: 110000, nj_exemptions: 5000,
      nj_taxable_income: 165000, nj_tax_before_credits: 6468, nj_nr_income_pct: 0.6471, nj_total_tax: 4185,
      nj_coj_credit: 0, nj_property_credit: 0, nj_eitc: 0, nj_ctc: 0, nj_care_credit: 0 });
    const s = homeRun(y, 'NY', { filingStatus: 'single', spouses: [{ workState: 'NJ', salary: 60000 }], interest: 500 });
    checkVals(`R20 single ${y}`, s, { nj_gross_income: 60500, nj_nr_source_income: 60000, nj_exemptions: 1000,
      nj_taxable_income: 59500, nj_tax_before_credits: 1796, nj_nr_income_pct: 0.9917, nj_total_tax: 1781 });
    const h = homeRun(y, 'NY', { filingStatus: 'hoh', spouses: [{ workState: 'NJ', salary: 18000 }], dependents: kids(20) });
    checkVals(`R20 threshold hoh ${y}`, h, { nj_gross_income: 18000, nj_taxable_income: 0, nj_tax_before_credits: 0, nj_total_tax: 0 });
    // Single, same wage: threshold 10,000, taxed. 39 = 17,000; table row 17,000-17,050 at 1.4%: 17,025 x .014 = 238.35 -> 238.
    const s18 = homeRun(y, 'NY', { filingStatus: 'single', spouses: [{ workState: 'NJ', salary: 18000 }] });
    checkVals(`R20 threshold single ${y}`, s18, { nj_taxable_income: 17000, nj_tax_before_credits: 238, nj_total_tax: 238 });
    // Threshold edge (joint 20,000): at 20,000 no tax, at 20,001 taxed.
    const t0 = homeRun(y, 'NY', { spouses: [{ workState: 'NJ', salary: 20000 }] });
    check(`NJ-1040NR joint at 20,000 ${y}`, t0.values.nj_total_tax, 0);
    const t1 = homeRun(y, 'NY', { spouses: [{ workState: 'NJ', salary: 20001 }] });
    check(`NJ-1040NR joint at 20,001 taxable ${y}`, t1.values.nj_taxable_income, 18001);
    check(`R20 booklet joint 39,875 ${y}`, I.njTax(39875, SP(y, 'joint').nj), 628);
  }
  // Separate NJ-1040NR for spouse A (R20 worked example, status 3), checked on line 40 through the tax function:
  // 106,000 x .0637 - 2,126.25 = 4,625.95 (whole dollars 4,626).
  check('R20 separate line 40', I.njTax(106000, SP(2025, 'separate').nj), 4626);

  // ---- 2026 NJ-1040NR Tax Table rows quoted in research/20 S2 (the booklet's own table, columns "1 or 3" and "2, 4, or 5").
  // The full table (2,000 rows x 2 columns, both ends of every row) was checked against njTax and against the 2026 resident
  // table in tests/oracle-data/nj-table-status-2026.json on 2026-12-10: 0 differences.
  for (const [lo, s, j] of [[39850, 713, 628], [59500, 1796, 1038], [70100, 2382, 1299], [99950, 4242, 2749], [19950, 280, 280], [14950, 210, 210]]) {
    for (const x of [lo, lo + 49]) {
      check(`R20 S2 2026 NR table ${lo} single col (${x})`, I.njTax(x, SP(2026, 'single').nj), s);
      check(`R20 S2 2026 NR table ${lo} joint col (${x})`, I.njTax(x, SP(2026, 'joint').nj), j);
    }
  }

  // ---- research/19 worked check 9 as a full household: NYC care credit = state credit 1,000 x 1.0000 x .735 ----
  {
    // HOH, NYC, 2025, wages 25,100 (FAGI 25,100), children 1 and 3 (both under 4), childcare 3,138.
    // IT-216: line 5 = min(3,138, cap 6,000 for two) = 3,138; line 8 = 3,138; line 10 = .29 (FAGI 25,100);
    // line 11 = round(3,138 x .29 = 910.02) = 910; line 13 = 1.099; line 14 = round(910 x 1.099 = 1,000.09) = 1,000.
    // Worksheet 2: line 4 = under-4 children 2 / children under 13 2 = 1.0000; line 6 = .735 (row 25,000 to 25,500);
    // city care = round(1,000 x 1.0000 x .735) = 735.
    // City: line 47 = 25,100 - 11,200 - 2 x 1,000 = 11,900; table row 11,900-11,950 midpoint 11,925 x .03078 = 367.05 -> 367;
    // household credit 0 (FAGI over the table); school 63 + round(.00171 x 11,900 = 20.35) = 20 -> 83;
    // city EIC = round(6,778 x .15 = 1,016.7) = 1,017; IT-270 base 367 - 735 - 1,017 <= 0 -> 0;
    // nyc_tax = 367 - 735 - 83 - 1,017 = -1,468.
    const c9 = homeRun(2025, 'NYC', { filingStatus: 'hoh', spouses: [{ workState: 'NY', salary: 25100 }], dependents: kids(1, 3), childcare: 3138 });
    checkVals('R19 9 household', c9, { fed_agi: 25100, ny_care_credit: 1000, nyc_taxable_income: 11900, nyc_tax_before_credits: 367,
      nyc_household_credit: 0, nyc_base_tax: 367, nyc_school_credit: 83, nyc_eitc: 1017, nyc_care_credit: 735,
      nyc_elimination_credit: 0, nyc_tax: -1468, fed_eitc: 6778 });
    check('R19 9 household IT-216 line 11', c9.detail.it201.care.it216[11], 910);
    check('R19 9 household Worksheet 2 line 4', c9.detail.nyc.worksheet2[4], 1);
    check('R19 9 household Worksheet 2 line 6', c9.detail.nyc.worksheet2[6], 0.735);
  }

  // ---- Orchestrator ruling 1: 2026 care credit cost inputs in whole dollars ----
  {
    // HOH, NY, 2026, wages 50,000, child 5, childcare 4,000, dependent care FSA 1,007.50. Federal AGI = round(48,992.50) = 48,993.
    // Expenses = 4,000 - round(1,007.50) = 4,000 - 1,008 = 2,992 (not 2,992.50); pct = .55 - .0000025 x (48,993 - 15,000)
    // = .4650175; credit = round(2,992 x .4650175 = 1,391.33) = 1,391 (2,992.50 would give 1,391.56 -> 1,392).
    const r1 = homeRun(2026, 'NY', { filingStatus: 'hoh', spouses: [{ workState: 'NY', salary: 50000 }], dependents: kids(5),
      childcare: 4000, dcfsa: { amount: 1007.5, spouse: 0 } });
    check('ruling 1 expenses whole dollars', r1.detail.it201.care.c2.expenses, 2992);
    check('ruling 1 credit', r1.values.ny_care_credit, 1391);
  }

  // ---- Orchestrator ruling 9: IT-270 investment income from the form lines (2b + 3b + line 7 if above 0) ----
  {
    // Joint, NYC, 2025, wages 30,000, two dependents aged 20 and 21, interest 5,000.40, ordinary dividends 5,000.40.
    // Line 2b = 5,000, line 3b = 5,000, line 7 = 0: investment income 10,000, not over 10,000 -> credit allowed (the display
    // value round(10,000.80) = 10,001 would have failed the gate). FAGI 40,000, threshold 46,350 (joint, 2): excess 0,
    // fraction 1.0000; base = line 54 679 - 0 - 0 = 679; credit = 679.
    const r9 = homeRun(2025, 'NYC', { spouses: [{ workState: 'NY', salary: 30000 }], dependents: kids(20, 21),
      interest: 5000.40, ordDividends: 5000.40 });
    checkVals('ruling 9 IT-270', r9, { investment_income: 10001, fed_agi: 40000, nyc_base_tax: 679, nyc_elimination_credit: 679 });
  }

  // ---- Research 27 loop rule L1 to L8 (NY residents draft ruling 12, which withdraws ruling 3) ----
  // These four households pinned ruling 3 (keep the choices of pass 50, run fixed passes). Corrected to the loop rule.
  // Trace notation: pass k, choices federal/NY, carried c(k) A then B (NY, NJ, NYC, Yonkers paid, care credit; only
  // the moving values are shown), household total_tax. "SS", "SI", "IS", "II" = pair-choice combination fixed by L6
  // (federal then New York), each run from c(0).
  {
    const sep = (year, home, spouses, o) => run(year, Object.assign({ home, filingStatus: 'separate', spouses: spouses.map(([ws, salary, wh]) =>
      ({ workState: ws, salary, withheld: Object.assign({ fed: null, ny: null, nj: null }, wh || {}) })) }, o));
    const nc = r => r.warnings.filter(w => w === 'Federal / state interaction did not converge.').length;
    // (a) NJ home, 2026, both work in NY. Free run: pass 1 itemize/standard, NY A/B 3,760/17,924, total 108,244;
    //   pass 2 itemize/itemize, NY 3,910/17,773, total 108,210; pass 3 = c(1) -> cycle passes 2-3, B's NY paid spans
    //   151 dollars -> wider than a dollar (L6). SS: pass 2 = c(1), settles, 111,798. SI: c(3) = c(2), cycle pass 3,
    //   111,798. IS: settles, 108,244. II: pass 1 NY 3,910/17,827; pass 2 17,774; pass 3 = c(2) -> cycle pass 3:
    //   NY 3,910 + 17,774 = 21,684, federal 10,371 + 53,861 = 64,232, total 108,211, the lowest -> reported, warning.
    //   Passes run 3 + 2 + 3 + 2 + 3 = 13. Values as ruling 3 (52 passes there).
    const a = sep(2026, 'NJ', [['NY', 80687], ['NY', 269669]], { mortgageInterest: 18969, propertyTax: 736,
      allocation: { mortgageShareA: 0.2502536326646805, propertyTaxShareA: 0.6639791501220316, donationShareA: 0.13092484744265676 } });
    checkVals('loop L6 (a) NJ 2026', a, { ny_tax: 21684, fed_total_tax: 64232, nj_total_tax: -50, ny_deduction: 15437, total_tax: 108211 });
    check('loop L6 (a) per return NY', a.returns.map(q => q.values.ny_tax).join('/'), '3910/17774');
    check('loop L6 (a) choices', JSON.stringify(a.detail.pairChoice), '{"federal":"itemize","ny":"itemize"}');
    check('loop L6 (a) passes', a.detail.iterations, 13); check('loop L6 (a) warning once', nc(a), 1);
    // (b) NJ home, 2025. Free: pass 1 I/S NY 9,022/17,710 (135,142); pass 2 I/I 9,328/17,403 (135,067); pass 3 = c(1),
    //   wider. SS settles 140,695; SI cycle pass 3 140,695; IS settles 135,142; II: pass 2 NY B 17,404, pass 3 = c(2):
    //   cycle pass 3, B's NY deduction 12,467, total 135,068, lowest -> reported. 2,900 + 12,467 = 15,367. 13 passes.
    const b = sep(2025, 'NJ', [['NY', 158366], ['NY', 267533]], { dependents: [{ age: 8, claimedBy: 1 }], mortgageInterest: 21308, propertyTax: 122,
      allocation: { mortgageShareA: 0.18004356627352536, propertyTaxShareA: 0.25321941263973713, donationShareA: 0.2788921312894672 } });
    checkVals('loop L6 (b) NJ 2025', b, { ny_tax: 26732, fed_total_tax: 80702, ny_deduction: 15367, total_tax: 135068 });
    check('loop L6 (b) per return NY deduction', b.returns.map(q => q.values.ny_deduction).join('/'), '2900/12467');
    check('loop L6 (b) passes', b.detail.iterations, 13); check('loop L6 (b) warning once', nc(b), 1);
    // (c) NJ home, 2026. Free: pass 1 I/S NY A 16,301 (101,335); pass 2 I/I 16,022 (101,358); pass 3 = c(1), wider.
    //   SS settles at pass 2: 104,937. SI: passes 2, 3, 4 NY A 16,022, 16,023, 16,022 -> cycle passes 3-4 (within a
    //   dollar): 104,937 / 104,936. IS settles at pass 2: NY 16,301 + 3,822 = 20,123, federal 47,902 + 11,163 = 59,065,
    //   total 101,335. II: cycle passes 3-4 within a dollar, 101,358 / 101,358. Lowest: IS, both New York returns
    //   standard (8,000 each = 16,000). 15 passes. Superseded ruling 3 result (pass 100 of the fixed II passes):
    //   ny_tax 20,122, fed_total_tax 59,089, ny_deduction 14,924, fed_itemized_total 40,637, total_tax 101,358.
    const c = sep(2026, 'NJ', [['NY', 253240], ['NY', 81822]], { mortgageInterest: 16836, propertyTax: 2851,
      allocation: { mortgageShareA: 0.8768973068799824, propertyTaxShareA: 0.7258023754693568, donationShareA: 0.43509610393084586 } });
    checkVals('loop L6 (c) NJ 2026', c, { ny_tax: 20123, fed_total_tax: 59065, ny_deduction: 16000, fed_itemized_total: 40638, total_tax: 101335 });
    check('loop L6 (c) choices', JSON.stringify(c.detail.pairChoice), '{"federal":"itemize","ny":"standard"}');
    check('loop L6 (c) passes', c.detail.iterations, 15); check('loop L6 (c) warning once', nc(c), 1);
    // (d) Yonkers home, 2026, NY pair = state + city + Yonkers. Free: pass 1 I/S NY A/B 28,383/10,684, Yonkers paid
    //   4,754/1,790 (220,421); pass 2 I/I NY 28,089/10,977, Yonkers 4,705/1,839 (220,420); pass 3 = c(1), wider.
    //   SS settles 225,063; SI cycle pass 3 225,063; IS settles at pass 2: total 220,421, federal 111,340 + 30,826 =
    //   142,166; II cycle pass 3 (NY A 28,090): total 220,421, federal 142,166. Equal total and federal: the earlier
    //   combination, IS, is reported: NY 28,383/10,684 (sum 39,067), standard 8,000 each, Yonkers 6,544. 13 passes.
    //   Superseded ruling 3 result (II pass 52): per return NY 28,090/10,977, ny_deduction 15,304.
    const d = sep(2026, 'Yonkers', [['NY', 422343, { ny: 10987 }], ['NY', 190085, { nj: 13987 }]], { dependents: [{ age: 8, claimedBy: 1 }],
      mortgageInterest: 23689, propertyTax: 335,
      allocation: { mortgageShareA: 0.8364021482411772, propertyTaxShareA: 0.5218691183254123, donationShareA: 0.4302485797088593 } });
    checkVals('loop L6 (d) Yonkers 2026', d, { ny_tax: 39067, yonkers_tax: 6544, fed_total_tax: 142166, ny_deduction: 16000, total_tax: 220421 });
    check('loop L6 (d) per return NY', d.returns.map(q => q.values.ny_tax).join('/'), '28383/10684');
    check('loop L6 (d) choices', JSON.stringify(d.detail.pairChoice), '{"federal":"itemize","ny":"standard"}');
    check('loop L6 (d) passes', d.detail.iterations, 13); check('loop L6 (d) warning once', nc(d), 1);
    // L7 with an injected limit of 2: the free run of (a) has no repeat by pass 2 -> pass 2 (I/I, NY 3,910/17,773,
    //   total 108,210) reported with the warning, no L6 rerun.
    const a2 = I.computeTaxesWithLimit(buildInput(2026, { home: 'NJ', filingStatus: 'separate', spouses: [
      { workState: 'NY', salary: 80687 }, { workState: 'NY', salary: 269669 }], mortgageInterest: 18969, propertyTax: 736,
      allocation: { mortgageShareA: 0.2502536326646805, propertyTaxShareA: 0.6639791501220316, donationShareA: 0.13092484744265676 } }), 2);
    checkVals('loop L7 limit 2 (a)', a2, { ny_tax: 21683, total_tax: 108210 });
    check('loop L7 limit 2 (a) per return NY', a2.returns.map(q => q.values.ny_tax).join('/'), '3910/17773');
    check('loop L7 limit 2 (a) passes', a2.detail.iterations, 2); check('loop L7 limit 2 (a) warning once', nc(a2), 1);
  }

  // ---- Research 27 loop rule: new vectors (found by search under the rule; inputs verbatim) ----
  const loopCases = [];                                   // also run through the pass-limit property below
  {
    const keep = inp => { loopCases.push(JSON.parse(JSON.stringify(inp))); return inp; };
    const nc = r => r.warnings.filter(w => w === 'Federal / state interaction did not converge.').length;
    const sp0 = (ws, salary, wh, extra) => Object.assign({ workState: ws, salary, k401: 0, workInYonkers: false,
      withheld: Object.assign({ fed: null, ny: null, nj: null, nyc: null }, wh || {}) }, extra || {});
    // (1) Joint, New York City home, 2025: 1 dollar rounding two-cycle (research 27 1b kind). Carried NY, NJ, NYC,
    //   Yonkers paid, care credit (NJ paid is the 9,551.69 entered, Yonkers 2,064 constant, care 0):
    //   pass 1 NY 28,156, NYC 27,220, total 295,530; pass 2 28,021 / 27,144, 295,319; pass 3 28,022 / 27,145, 295,321;
    //   pass 4 28,021 / 27,145, 295,320; pass 5 28,022 / 27,145 = c(3) -> cycle passes 4-5, within a dollar (L5):
    //   lowest total is pass 4 (295,320; pass 2 is lower but not in the cycle). No warning.
    const j1 = E.computeTaxes(keep({ year: 2025, home: 'NYC', filingStatus: 'joint', spouses: [sp0('NY', 412700, null, { workInYonkers: true }),
      sp0('NJ', 308677, { nj: 9551.69 })], dependents: [], childcare: 7695, mortgageInterest: 27191, propertyTax: 12770, donations: 0,
      interest: 2967, allocation: { mortgageShareA: 0.6705880519002676, propertyTaxShareA: 0.813157265773043, donationShareA: 0.8338788473047316 } }));
    checkVals('loop L5 joint NYC two-cycle', j1, { ny_tax: 28021, nyc_tax: 27145, yonkers_tax: 2064, fed_total_tax: 183951, total_tax: 295320 });
    check('loop L5 joint NYC passes', j1.detail.iterations, 5); check('loop L5 joint NYC no warning', nc(j1), 0);
    // (2) Separate, New York State home, 2025: rounding two-cycle, choices itemize/itemize every pass (1a kind).
    //   Pass 1 NY A/B 20,347 / 2,388 (190,809); pass 2 20,248 / 2,349 (190,671); pass 3 20,249 / 2,349 (190,672);
    //   pass 4 = c(2) -> cycle passes 3-4, within a dollar: pass 4 reported, 190,671. No warning, no L6 rerun.
    const s2 = E.computeTaxes(keep({ year: 2025, home: 'NY', filingStatus: 'separate', spouses: [sp0('NY', 297063), sp0('NJ', 266959)],
      dependents: [], childcare: 3463, mortgageInterest: 22708, propertyTax: 3487, donations: 0, interest: 805,
      allocation: { mortgageShareA: 0.071727434406057, propertyTaxShareA: 0.34382271487265825, donationShareA: 0.7405413843225688 } }));
    checkVals('loop L5 separate NY two-cycle', s2, { ny_tax: 22597, fed_total_tax: 121745, nj_total_tax: 14819, total_tax: 190671 });
    check('loop L5 separate NY per return NY', s2.returns.map(q => q.values.ny_tax).join('/'), '20248/2349');
    check('loop L5 separate NY choices', JSON.stringify(s2.detail.pairChoice), '{"federal":"itemize","ny":"itemize"}');
    check('loop L5 separate NY passes', s2.detail.iterations, 4); check('loop L5 separate NY no warning', nc(s2), 0);
    // (3) Separate, New York State home, 2026: New York tax jump, no fixed point with New York itemize (1c kind).
    //   Free run, choices itemize/itemize every pass: B's NY tax 1,137, 855, 1,123, 856, 1,123 -> c(5) = c(3), cycle
    //   passes 4-5, B's NY paid spans 267 dollars (totals 93,175 / 93,378). SS settles at pass 2 (100,167); SI cycles
    //   like the free run (wider, does not qualify); IS settles at pass 2: NY 5,521 / 711, federal 10,943 + 40,544 =
    //   51,487, total 94,043; II cycles like the free run (does not qualify). Reported: IS, 94,043, warning. 19 passes.
    const s3 = E.computeTaxes(keep({ year: 2026, home: 'NY', filingStatus: 'separate', spouses: [sp0('NY', 110619), sp0('NJ', 221955, { nyc: 167.25 })],
      dependents: [{ age: 2, claimedBy: 1 }], childcare: 0, mortgageInterest: 26821, propertyTax: 11639, donations: 0, interest: 0,
      allocation: { mortgageShareA: 0.7608805289492011, propertyTaxShareA: 0.8985171418171376, donationShareA: 0.4815511438064277 } }));
    checkVals('loop L6 NY tax jump', s3, { ny_tax: 6232, fed_total_tax: 51487, total_tax: 94043 });
    check('loop L6 NY tax jump per return NY', s3.returns.map(q => q.values.ny_tax).join('/'), '5521/711');
    check('loop L6 NY tax jump choices', JSON.stringify(s3.detail.pairChoice), '{"federal":"itemize","ny":"standard"}');
    check('loop L6 NY tax jump passes', s3.detail.iterations, 19); check('loop L6 NY tax jump warning once', nc(s3), 1);
    // (4) Separate, New Jersey home, 2026, only B works in New York (no New York pair choice): no combination settles.
    //   Free (federal itemize every pass): B's NY tax 13,053, 12,709, 13,046, 12,709 -> c(4) = c(2), cycle passes
    //   3-4, spans 337 dollars. Federal standard fixed and federal itemize fixed give the same New York cycle (wider):
    //   none qualifies -> the first cycle, chosen as in L5: pass 3 158,385, pass 4 158,048 -> pass 4, warning. 12 passes.
    const s4 = E.computeTaxes(keep({ year: 2026, home: 'NJ', filingStatus: 'separate', spouses: [sp0('NJ', 285438), sp0('NY', 223647, { nj: 7047.63 })],
      dependents: [], childcare: 2725, mortgageInterest: 27426, propertyTax: 9611, donations: 0, interest: 0,
      allocation: { mortgageShareA: 0.9218640883918852, propertyTaxShareA: 0.05779847549274564, donationShareA: 0.24348753527738154 } }));
    checkVals('loop L6 none settles', s4, { ny_tax: 12709, fed_total_tax: 98066, nj_total_tax: 15661, total_tax: 158048 });
    check('loop L6 none settles choices', JSON.stringify(s4.detail.pairChoice), '{"federal":"itemize","ny":null}');
    check('loop L6 none settles passes', s4.detail.iterations, 12); check('loop L6 none settles warning once', nc(s4), 1);
    // (5) Separate, New York State home, 2026: both pair choices flip (1d kind). Free: pass 1 standard/standard, NY A/B
    //   7,672 / 3,279 (163,277); pass 2 itemize/itemize, 8,033 / 2,917 (163,274); pass 3 = c(1) -> cycle passes 2-3.
    //   SS settles 163,277 (federal 104,789); SI: pass 2 B 2,918, pass 3 = c(2) -> 163,277 (federal 104,789); IS settles
    //   163,362; II: pass 1 B 3,010, pass 2 2,918, pass 3 = c(2) -> 163,275, federal 23,454 + 81,333 = 104,787, the
    //   lowest -> reported, warning; 13 passes. Rerun without donations settles at pass 2 (itemize/standard, 163,580):
    //   donation_savings 163,580 - 163,275 = 305.
    const s5 = E.computeTaxes(keep({ year: 2026, home: 'NY', filingStatus: 'separate', spouses: [sp0('NY', 141197, { nyc: 3099.41 }),
      sp0('NJ', 335426, { nyc: 1237.66 })], dependents: [{ age: 12, claimedBy: 1 }], childcare: 0, mortgageInterest: 11466, propertyTax: 8271,
      donations: 2089, interest: 0, allocation: { mortgageShareA: 0, propertyTaxShareA: 0.09105212450958788, donationShareA: 0.7736172946169972 } }));
    checkVals('loop L6 both choices flip', s5, { ny_tax: 10951, fed_total_tax: 104787, nj_total_tax: 19081, total_tax: 163275, donation_savings: 305 });
    check('loop L6 both choices flip per return NY', s5.returns.map(q => q.values.ny_tax).join('/'), '8033/2918');
    check('loop L6 both choices flip choices', JSON.stringify(s5.detail.pairChoice), '{"federal":"itemize","ny":"itemize"}');
    check('loop L6 both choices flip passes', s5.detail.iterations, 13); check('loop L6 both choices flip warning once', nc(s5), 1);
    // (6) Separate, New Jersey home, 2025: three-pass cycle. Free: pass 1 standard/standard NY A/B 23,041 / 20,913
    //   (238,341); pass 2 standard/itemize 22,747 / 21,206 (238,340); pass 3 standard/itemize 22,748 / 21,205
    //   (238,340); pass 4 standard/standard = c(1) -> cycle passes 2-4 (three passes), A spans 294 dollars. SS settles
    //   238,341; SI: 22,803 / 21,260, 22,748 / 21,205, 22,748 / 21,206, then = c(2) -> cycle passes 3-4 within a dollar,
    //   238,341 / 238,340 (federal 162,279); IS settles 239,962; II cycle 239,962 / 239,961. Reported: SI pass 4,
    //   238,340, warning. 16 passes.
    const s6 = E.computeTaxes(keep({ year: 2025, home: 'NJ', filingStatus: 'separate', spouses: [sp0('NY', 344369, { nj: 11913.34 }),
      sp0('NY', 314291, { nj: 5280.28 })], dependents: [{ age: 13, claimedBy: 1 }], childcare: 0, mortgageInterest: 10665, propertyTax: 12656,
      donations: 0, interest: 0, allocation: { mortgageShareA: 0.9921096474863589, propertyTaxShareA: 0.57, donationShareA: 0.9774817293509841 } }));
    checkVals('loop L6 three-pass cycle', s6, { ny_tax: 43953, fed_total_tax: 162279, total_tax: 238340 });
    check('loop L6 three-pass cycle per return NY', s6.returns.map(q => q.values.ny_tax).join('/'), '22748/21205');
    check('loop L6 three-pass cycle choices', JSON.stringify(s6.detail.pairChoice), '{"federal":"standard","ny":"itemize"}');
    check('loop L6 three-pass cycle passes', s6.detail.iterations, 16); check('loop L6 three-pass cycle warning once', nc(s6), 1);
    // (7) Settles on pass 1: head of household, New Jersey home, 2026, NJ withholding 10,345.20 entered, no New York
    //   job, no care credit (no dependent): c(0) = (0, 10,345.20, 0, 0, 0) and pass 1 gives the same -> j = 0 = k - 1.
    const h7 = E.computeTaxes(keep({ year: 2026, home: 'NJ', filingStatus: 'hoh', spouses: [sp0('NJ', 416283, { nj: 10345.2 }),
      { workState: 'none', salary: 0, withheld: { fed: null, ny: null, nj: null } }], dependents: [], childcare: 6227, mortgageInterest: 7898,
      propertyTax: 1186, donations: 0, interest: 3179,
      allocation: { mortgageShareA: 0.44387964019551873, propertyTaxShareA: 0.9941644186619669, donationShareA: 0.7650412833318114 } }));
    checkVals('loop L4 settles on pass 1', h7, { fed_total_tax: 107388, nj_total_tax: 22538, total_tax: 148310 });
    check('loop L4 settles on pass 1 passes', h7.detail.iterations, 1); check('loop L4 settles on pass 1 no warning', nc(h7), 0);
    // (8) L8: the main run settles within a dollar, the donation_savings rerun does not. Separate, New York City home,
    //   2025. Main: pass 1 itemize/standard (222,709); pass 2 itemize/itemize B NY 2,958 (222,513); pass 3 2,959
    //   (222,514); pass 4 = c(2) -> pass 4, 222,513, no warning. Rerun without donations: pass 1 standard/standard
    //   (222,715); pass 2 standard/itemize (222,714); pass 3 = c(1), wider -> SS settles 222,715 (federal 133,055);
    //   SI cycle 222,715 (federal 133,055); IS 222,999; II 222,862 -> SS (equal to SI, earlier combination), 222,715.
    //   donation_savings 222,715 - 222,513 = 202; the rerun's warning is not shown.
    const s8 = E.computeTaxes(keep({ year: 2025, home: 'NYC', filingStatus: 'separate', spouses: [sp0('NJ', 235846, { nj: 3701.1 }), sp0('NJ', 338867)],
      dependents: [], childcare: 7244, mortgageInterest: 9250, propertyTax: 13689, donations: 847, interest: 0,
      allocation: { mortgageShareA: 0.5383456549607217, propertyTaxShareA: 0.0373914681840688, donationShareA: 0.26964705996215343 } }));
    checkVals('loop L8 donation rerun', s8, { fed_total_tax: 132917, total_tax: 222513, donation_savings: 202 });
    check('loop L8 donation rerun passes', s8.detail.iterations, 4); check('loop L8 donation rerun no warning', nc(s8), 0);
    // L7 with an injected limit of 4 on (1): no repeat by pass 4 -> pass 4 reported with the warning.
    const j1l = I.computeTaxesWithLimit({ year: 2025, home: 'NYC', filingStatus: 'joint', spouses: [sp0('NY', 412700, null, { workInYonkers: true }),
      sp0('NJ', 308677, { nj: 9551.69 })], dependents: [], childcare: 7695, mortgageInterest: 27191, propertyTax: 12770, donations: 0,
      interest: 2967, allocation: { mortgageShareA: 0.6705880519002676, propertyTaxShareA: 0.813157265773043, donationShareA: 0.8338788473047316 } }, 4);
    check('loop L7 limit 4 joint total', j1l.values.total_tax, 295320); check('loop L7 limit 4 joint warning', nc(j1l), 1);
    check('loop L7 default limit', I.ITERATION_LIMIT, 100);
  }

  // ---- Research 27 loop rule: the result does not depend on the pass limit (6, 50, 51, 100) ----
  {
    let seed = 20261210; const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const pick = a => a[Math.floor(r() * a.length)];
    const N = 3200, statuses = ['joint', 'single', 'hoh', 'separate'], homes = ['NJ', 'NY', 'NYC', 'Yonkers'];
    let differ = 0, warned = 0, cycled = 0; const examples = [];
    const run1 = (inp, k) => {
      const outs = [6, 50, 51, 100].map(n => JSON.stringify(I.computeTaxesWithLimit(JSON.parse(JSON.stringify(inp)), n)));
      const pub = JSON.stringify(E.computeTaxes(JSON.parse(JSON.stringify(inp))));
      if (outs.some(o => o !== pub)) { differ++; if (examples.length < 3) examples.push(k); }
      const res = JSON.parse(pub);
      if (res.warnings.some(w => /did not converge/.test(w))) warned++;
      if (res.detail.iterations > 2) cycled++;
    };
    loopCases.forEach((inp, k) => run1(inp, 'case' + k));
    for (let k = 0; k < N; k++) {
      const status = statuses[k % 4], home = homes[Math.floor(k / 4) % 4], two = status === 'joint' || status === 'separate';
      const wh = () => r() < 0.75 ? null : Math.round(r() * 1500000) / 100;
      const person = () => ({ workState: pick(['NY', 'NJ', 'NY', 'none']), salary: Math.round(20000 + r() * 400000), k401: 0,
        workInYonkers: r() < 0.2, withheld: { fed: null, ny: wh(), nj: wh(), nyc: r() < 0.2 ? Math.round(r() * 400000) / 100 : null,
          yonkers: r() < 0.1 ? Math.round(r() * 200000) / 100 : null } });
      const sps = two ? [person(), person()] : [person(), { workState: 'none', salary: 0, withheld: { fed: null, ny: null, nj: null } }];
      if (sps[0].workState === 'none') sps[0].workState = 'NY';
      const inp = { year: pick([2025, 2026]), home, filingStatus: status, spouses: sps,
        dependents: r() < 0.5 ? [] : [{ age: Math.floor(r() * 17), claimedBy: pick([0, 1]) }], childcare: r() < 0.5 ? 0 : Math.round(r() * 8000),
        mortgageInterest: Math.round(r() * 30000), propertyTax: Math.round(r() * 15000), donations: r() < 0.5 ? 0 : Math.round(r() * 6000),
        interest: r() < 0.5 ? 0 : Math.round(r() * 5000), allocation: { mortgageShareA: r(), propertyTaxShareA: r(), donationShareA: r() } };
      run1(inp, k);
    }
    check(`loop limit 6/50/51/100 identical on ${N} households and ${loopCases.length} loop vectors (examples ${examples.join(',')})`, differ, 0);
    // The sample must reach the loop's harder paths, or the property says little.
    check('loop limit sample has multi-pass households', cycled > 100, true);
    check('loop limit sample includes non-settling households', warned >= 4, true);
    console.log(`loop limit property: ${N} households, ${cycled} ran more than 2 passes, ${warned} warn did-not-converge`);
  }

  // ---- IT-112-R line 24 proration: NJ wages above federal wages of the NJ worker (health premiums stay in NJ wages) ----
  {
    const r = homeRun(2025, 'NY', { spouses: [{ workState: 'NJ', salary: 110000, k401: 8000, healthPremiums: 2000 },
      { workState: 'NY', salary: 70000, k401: 3000, healthPremiums: 3000 }], dependents: kids(3, 8), childcare: 6000,
      interest: 1500, ordDividends: 2000, qualDividends: 1500, ltGains: 3000, propertyTax: 14000, mortgageInterest: 16000, donations: 4000 });
    // NJ return unchanged (3,963); 22B = 100,000; line 24 = 3,963 x 100,000 / 102,000 = 3,885.29 -> 3,885.
    check('IT-112-R 22B', r.detail.it112r['22B'], 100000); check('IT-112-R line 24', r.detail.it112r[24], 3885);
    check('IT-112-R NJ tax', r.values.nj_total_tax, 3963);
    // No New Jersey wages: no NJ-1040NR, no IT-112-R.
    const n = homeRun(2025, 'NY', { spouses: [{ workState: 'NY', salary: 90000 }], interest: 500 });
    checkVals('IT-112-R none', n, { ny_resident_credit: 0, nj_total_tax: 0, nj_gross_income: 0, nj_nr_income_pct: null, ny_income_taxed_by_nj: 0 });
    check('IT-112-R none detail', n.detail.it112r, null); check('NJ-1040NR none detail', n.detail.nj1040nr, null);
  }

  // ---- Wage-only households by hand from the 2025 schedules and tables (research/18 3.1 to 4.1, research/19 S1) ----
  {
    // Single NYC, 20,000: TI 12,000; NYS table row 12,000-12,050, midpoint 12,025: 484 + .0525 x 325 = 501.06 -> 501;
    // household credit table 1 (7,000 to 20,000) 45; line 46 = 456. NYC: 369 + .03762 x 25 = 369.94 -> 370; household
    // credit table 4: 0 over 12,500; school 63 + round(.00171 x 12,000 = 20.52) = 21; nyc_tax = 370 - 63 - 21 = 286.
    const a = homeRun(2025, 'NYC', { filingStatus: 'single', spouses: [{ workState: 'NY', salary: 20000 }] });
    checkVals('hand single NYC 20,000', a, { ny_taxable_income: 12000, ny_tax_before_credits: 501, ny_household_credit: 45,
      ny_base_tax: 456, ny_tax: 456, nyc_tax_before_credits: 370, nyc_household_credit: 0, nyc_school_credit: 84, nyc_tax: 286 });
    // 2026 (derived table, 2025 city rates): 473 + .0515 x 325 = 489.74 -> 490; 490 - 45 = 445; city 286.
    const a6 = homeRun(2026, 'NYC', { filingStatus: 'single', spouses: [{ workState: 'NY', salary: 20000 }] });
    checkVals('hand single NYC 20,000 2026', a6, { ny_tax_before_credits: 490, ny_tax: 445, nyc_tax: 286 });
    // Orchestrator ruling 8: no New York State provisional warning for an IT-201 (the page carries that note); the
    // city note stays. (Was true before the ruling.)
    check('no NY State provisional on IT-201 2026', a6.warnings.includes('Provisional: NY 2026 forms not yet published; NY 2026 computed from enacted law.'), false);
    check('provisional NYC 2026', a6.warnings.includes('New York City 2026 tax is provisional: 2026 forms not yet published.'), true);
    // Ruling 8 keeps the IT-203 note at a NJ home.
    const nj6 = homeRun(2026, 'NJ', { filingStatus: 'single', spouses: [{ workState: 'NY', salary: 20000 }] });
    check('NY State provisional on IT-203 2026', nj6.warnings.includes('Provisional: NY 2026 forms not yet published; NY 2026 computed from enacted law.'), true);
    check('no NYC provisional 2025', a.warnings.length, 0);
    // Joint Yonkers, 150,000 (one NY worker): TI 133,950; AGI over 107,650, worksheet 1: L3 = 7,367.25,
    // L4 = 1,202 + .055 x 106,050 = 7,034.75, L5 = 332.50, L7 = 42,350 / 50,000 = .8470, L8 = 281.6275 -> 7,316.
    // Surcharge = round(7,316 x .1675 = 1,225.43) = 1,225.
    const b = homeRun(2025, 'Yonkers', { spouses: [{ workState: 'NY', salary: 150000 }] });
    checkVals('hand joint Yonkers 150,000', b, { ny_taxable_income: 133950, ny_tax_before_credits: 7316, ny_tax: 7316,
      yonkers_surcharge: 1225, yonkers_tax: 1225, yonkers_earnings_tax: 0, nyc_tax: 0 });
    const b6 = homeRun(2026, 'Yonkers', { spouses: [{ workState: 'NY', salary: 150000 }] });
    check('provisional Yonkers 2026', b6.warnings.includes('Yonkers 2026 tax is provisional: 2026 forms not yet published.'), true);
    // HOH NYC, 1,000,000, one dependent aged 20: TI 1,000,000 - 11,200 - 1,000 = 987,800; worksheet 13:
    // 15,371 + .0685 x 718,500 = 64,588.25; + 787 + 2,289 x 1.0000 = 67,664.25 -> 67,664. City: 2,176 + .03876 x
    // 927,800 = 38,137.53 -> 38,138; school credits 0 (AGI over 250,000, line 47 over 500,000).
    const c = homeRun(2025, 'NYC', { filingStatus: 'hoh', spouses: [{ workState: 'NY', salary: 1000000 }], dependents: kids(20) });
    checkVals('hand hoh NYC 1,000,000', c, { ny_taxable_income: 987800, ny_tax_before_credits: 67664, ny_tax: 67664,
      nyc_tax_before_credits: 38138, nyc_school_credit: 0, nyc_tax: 38138 });
    // Separate Yonkers, A NY 60,000, B NJ 40,000. A: TI 52,000, row 52,000-52,050: 600 + .055 x 38,125 = 2,696.88 -> 2,697;
    // surcharge 2,697 x .1675 = 451.75 -> 452. B: NJ-1040NR 39 = 39,000, single table midpoint 39,025: 280 + 262.50 +
    // .035 x 4,025 = 683.38 -> 683, pct 1; IT-201 TI 32,000: 600 + .055 x 18,125 = 1,596.88 -> 1,597; IT-112-R 683;
    // line 46 = 914; surcharge 914 x .1675 = 153.10 -> 153.
    const s = homeRun(2025, 'Yonkers', { filingStatus: 'separate', spouses: [{ workState: 'NY', salary: 60000 }, { workState: 'NJ', salary: 40000 }] });
    const rA = s.returns[0].values, rB = s.returns[1].values;
    check('hand separate A line 39', rA.ny_tax_before_credits, 2697); check('hand separate A surcharge', rA.yonkers_surcharge, 452);
    check('hand separate A no NJ', rA.nj_total_tax, 0);
    check('hand separate B NJ', rB.nj_total_tax, 683); check('hand separate B line 39', rB.ny_tax_before_credits, 1597);
    check('hand separate B credit', rB.ny_resident_credit, 683); check('hand separate B line 46', rB.ny_base_tax, 914);
    check('hand separate B surcharge', rB.yonkers_surcharge, 153);
    check('hand separate household surcharge', s.values.yonkers_surcharge, 605);
    check('hand separate household pct null', s.values.nj_nr_income_pct, null);
    check('hand separate pair choice', s.detail.pairChoice.ny, 'standard');
    check('separate NY home warning', s.warnings.length, 0);
    // City household credit table 6 on a separate return: combined FAGI 16,000, 2 dependents -> 50 (min with line 47a).
    const t6 = homeRun(2025, 'NYC', { filingStatus: 'separate', spouses: [{ workState: 'NY', salary: 30000 }, { workState: 'NY', salary: 0 }] });
    check('separate household size uses both', t6.returns[0].values.ny_household_credit, I.nyHouseholdCredit(30000, 2, SP(2025, 'separate').ny));
  }

  // ---- Ruling 13: line 69a is 0 when federal AGI is over 500,000 (IT-201-I 2025 line 69a, research/26 item A) ----
  {
    // Wage-only, so federal AGI = salary; line 47 = AGI - standard deduction (single and separate 8,000, joint 16,050),
    // always at most 500,000 here. Line 69 is 0 (AGI over 250,000); household credits 0 (AGI too high); no dependents.
    // Single: line 47a = round(1,813 + .03876 x (line 47 - 50,000)); 69a = round(21 + .00228 x (line 47 - 12,000)).
    //   499,999: TI 491,999; 47a 1,813 + 17,131.88 = 18,944.88 -> 18,945; 69a 21 + 1,094.40 = 1,115.40 -> 1,115; city 17,830.
    //   500,000: TI 492,000; 47a 18,944.92 -> 18,945; 69a 1,115.40 -> 1,115; city 17,830.
    //   500,001: TI 492,001; 47a 18,944.96 -> 18,945; 69a 0 (AGI over 500,000); city 18,945.
    for (const [salary, school, city] of [[499999, 1115, 17830], [500000, 1115, 17830], [500001, 0, 18945]]) {
      for (const y of [2025, 2026]) {
        const r = homeRun(y, 'NYC', { filingStatus: 'single', spouses: [{ workState: 'NY', salary }] });
        checkVals(`ruling 13 single ${salary} ${y}`, r, { nyc_taxable_income: salary - 8000, nyc_school_credit: school, nyc_tax: city });
      }
    }
    // Joint (one NY worker): line 47a = round(3,264 + .03876 x (line 47 - 90,000)); 69a = round(37 + .00228 x (line 47 - 21,600)).
    //   499,999: TI 483,949; 47a 3,264 + 15,269.46 = 18,533.46 -> 18,533; 69a 37 + 1,054.16 = 1,091.16 -> 1,091; city 17,442.
    //   500,000: TI 483,950; 47a 3,264 + 15,269.502 = 18,533.502 -> 18,534; 69a 1,091.16 -> 1,091; city 17,443.
    //   500,001: TI 483,951; 47a 18,533.54 -> 18,534; 69a 0; city 18,534.
    for (const [salary, school, city] of [[499999, 1091, 17442], [500000, 1091, 17443], [500001, 0, 18534]]) {
      for (const y of [2025, 2026]) {
        const r = homeRun(y, 'NYC', { spouses: [{ workState: 'NY', salary }] });
        checkVals(`ruling 13 joint ${salary} ${y}`, r, { nyc_taxable_income: salary - 16050, nyc_school_credit: school, nyc_tax: city });
      }
    }
    // Separate: each spouse's own AGI. A as single above (same schedule, T1 12,000 / base 21). B NY 50,000 (AGI under
    // 500,000, unchanged by the ruling): TI 42,000, table midpoint 42,025: 858 + .03819 x 17,025 = 1,508.18 -> 1,508;
    // line 69 63; 69a 21 + .00228 x 30,000 = 89.40 -> 89; school 152; city household credit 0 (combined AGI over 22,500);
    // city 1,508 - 152 = 1,356.
    for (const [salary, school, city] of [[499999, 1115, 17830], [500000, 1115, 17830], [500001, 0, 18945]]) {
      const s = homeRun(2025, 'NYC', { filingStatus: 'separate', spouses: [{ workState: 'NY', salary }, { workState: 'NY', salary: 50000 }] });
      checkVals(`ruling 13 separate A ${salary}`, s.returns[0], { nyc_taxable_income: salary - 8000, nyc_school_credit: school, nyc_tax: city });
      checkVals(`ruling 13 separate B (A ${salary})`, s.returns[1], { nyc_taxable_income: 42000, nyc_tax_before_credits: 1508,
        nyc_household_credit: 0, nyc_school_credit: 152, nyc_tax: 1356 });
    }
  }

  // ---- NJ home with a Yonkers worker: cap and its warning; single NJ-COJ when all NY work is in Yonkers ----
  {
    // Single, NY 12,000 in Yonkers: IT-203 resident-basis tax small; Y-203 = (12,000 - 2,000) x .005 = 50, capped at the
    // resident surcharge (line 46 x .1675).
    const r = homeRun(2025, 'NJ', { filingStatus: 'single', spouses: [{ workState: 'NY', salary: 12000, workInYonkers: true }] });
    const cap = r.detail.yonkers.residentBasis.cap;
    check('Y-203 sum', r.detail.yonkers.y203.sum, 50);
    check('Y-203 capped', r.values.yonkers_earnings_tax, Math.min(50, cap));
    if (cap < 50) check('Y-203 cap warning', r.warnings.includes(`Yonkers earnings tax reduced to $${cap}, the most a Yonkers resident would pay.`), true);
    check('Y-203 cap is below the sum here', cap < 50, true);
    // Two COJ schedules: A works in Yonkers and B in Manhattan.
    const two = homeRun(2025, 'NJ', { spouses: [{ workState: 'NY', salary: 85000, k401: 5000, workInYonkers: true },
      { workState: 'NY', salary: 60000 }], propertyTax: 11000 });
    const cojs = two.detail.nj.cojInputs;
    check('NJ-COJ two schedules', cojs.length, 2);
    check('NJ-COJ schedule 1 line 1', cojs[0].line1, 80000); check('NJ-COJ schedule 2 line 1', cojs[1].line1, 60000);
    // box 9a: T x 80,000 / 140,000 + Y; T x 60,000 / 140,000 (R19 S26, GIT-3W p.7).
    const T = two.values.ny_tax, Y = two.values.yonkers_earnings_tax;
    check('NJ-COJ schedule 1 box 9a', cojs[0].box9a, Math.round(T * 80000 / 140000) + Y);
    check('NJ-COJ schedule 2 box 9a', cojs[1].box9a, Math.round(T * 60000 / 140000));
    check('NJ-COJ Yonkers tax amount', Y, 400);
    check('NJ-COJ income taxed by NY', two.values.nj_income_taxed_by_ny, 140000);
  }

  // ---- Warnings, unknown home, federal SALT at a NY home ----
  {
    const base = { filingStatus: 'single', spouses: [{ workState: 'NY', salary: 50000 }] };
    for (const bad of ['nyc', 'NewYork', 5, true, '']) {
      const r = run(2025, Object.assign({ home: bad }, base));
      check(`unknown home ${JSON.stringify(bad)} warning`, r.warnings.includes(`Unknown home "${String(bad)}"; New Jersey used.`), true);
      check(`unknown home ${JSON.stringify(bad)} is NJ`, r.home, 'NJ');
      check(`unknown home ${JSON.stringify(bad)} values`, JSON.stringify(r.values), JSON.stringify(run(2025, base).values));
    }
    check('home null is NJ, no warning', run(2025, Object.assign({ home: null }, base)).warnings.length, 0);
    const yj = run(2025, { home: 'NY', filingStatus: 'single', spouses: [{ workState: 'NJ', salary: 50000, workInYonkers: true }] });
    check('Yonkers job not in NY warning', yj.warnings.includes('You has a Yonkers job marked but does not work in New York; ignored.') ||
      yj.warnings.some(w => /has a Yonkers job marked but does not work in New York; ignored\.$/.test(w)), true);
    check('Yonkers job not in NY ignored', yj.values.yonkers_tax, 0);
    const wNyc = run(2025, { home: 'NY', filingStatus: 'single', spouses: [{ workState: 'NY', salary: 50000, withheld: { fed: null, ny: null, nj: null, nyc: 500 } }] });
    check('NYC withheld warning', wNyc.warnings.includes('New York City tax withheld, but the household does not live in New York City; it is all refunded.'), true);
    checkVals('NYC withheld refunded', wNyc, { nyc_tax: 0, nyc_withheld: 500, nyc_balance: -500 });
    const wYk = run(2025, { home: 'NYC', filingStatus: 'single', spouses: [{ workState: 'NY', salary: 50000, withheld: { fed: null, ny: null, nj: null, yonkers: 80 } }] });
    check('Yonkers withheld warning', wYk.warnings.includes('Yonkers tax withheld, but nobody on this return owes Yonkers tax; it is all refunded.'), true);
    checkVals('Yonkers withheld refunded', wYk, { yonkers_tax: 0, yonkers_withheld: 80, yonkers_balance: -80 });
    const wNj = run(2025, { home: 'NY', filingStatus: 'single', spouses: [{ workState: 'NY', salary: 50000, withheld: { fed: null, ny: null, nj: 300 } }] });
    check('NJ withheld at NY home warning', wNj.warnings.includes('New Jersey tax withheld, but nobody on this return works in New Jersey; it is all refunded.'), true);
    checkVals('NJ withheld refunded', wNj, { nj_total_tax: 0, nj_withheld: 300, nj_balance: -300 });
    const sep = run(2025, { home: 'NY', filingStatus: 'separate', spouses: [{ workState: 'NY', salary: 50000 }, { workState: 'NY', salary: 40000 }], dependents: [{ age: 5, claimedBy: 0 }] });
    check('separate NY home warning', sep.warnings.includes('Filing separately while living together: no earned income credit and no child and dependent care credit.'), true);
    const sepNj = run(2025, { filingStatus: 'separate', spouses: [{ workState: 'NY', salary: 50000 }, { workState: 'NY', salary: 40000 }], dependents: [{ age: 5, claimedBy: 0 }] });
    check('separate NJ home warning unchanged', sepNj.warnings.includes('Filing separately while living together: no earned income credit, no child and dependent care credit, and no New Jersey child tax credit.'), true);
    const capW = homeRun(2025, 'NYC', { filingStatus: 'single', spouses: [{ workState: 'NY', salary: 14000, workInYonkers: true }] });
    // NYC resident working in Yonkers: Y-203 = (14,000 - 2,000) x .005 = 60, capped by the own-return surcharge.
    const capC = capW.detail.yonkers.cap;
    check('NYC home Yonkers worker cap', capW.values.yonkers_earnings_tax, Math.min(60, capC));
    if (capC < 60) check('NYC home cap warning', capW.warnings.includes(`Yonkers earnings tax reduced to $${capC}, the most a Yonkers resident would pay.`), true);
    // Federal SALT at a NY home: Schedule A line 5a = New York + city + Yonkers + New Jersey tax (blank withholding).
    const salt = homeRun(2025, 'NYC', { spouses: [{ workState: 'NJ', salary: 200000 }, { workState: 'NY', salary: 150000, workInYonkers: true }], propertyTax: 20000, mortgageInterest: 20000 });
    const v = salt.values;
    const paid = salt.detail.stateIncomeTaxPaid;
    check('SALT paid NY', paid.ny, v.ny_tax); check('SALT paid NYC', paid.nyc, v.nyc_tax);
    check('SALT paid Yonkers', paid.yonkers, v.yonkers_tax); check('SALT paid NJ', paid.nj, v.nj_total_tax);
    // line 5a = the four taxes + the state payroll contributions (NY disability and family leave, NJ worker funds).
    const contribs = paid.line5a - (v.ny_tax + v.nyc_tax + v.yonkers_tax + v.nj_total_tax);
    const atNj = homeRun(2025, 'NJ', { spouses: [{ workState: 'NJ', salary: 200000 }, { workState: 'NY', salary: 150000 }] });
    check('SALT contributions same at NJ home', contribs, atNj.detail.stateIncomeTaxPaid.line5a - atNj.values.ny_tax - atNj.values.nj_total_tax);
  }

  // ---- Every row of the 2025 IT-201 tax tables (oracle-data/ny-it201-tables-2025.json), every status column ----
  {
    const T = require('./oracle-data/ny-it201-tables-2025.json');
    const cols = { single: 2, separate: 2, joint: 3, hoh: 4 };
    for (const [s, col] of Object.entries(cols)) {
      let nysBad = 0, nycBad = 0;
      for (const row of T.nys) for (const x of [row[0], row[1] - 1]) if (I.nyLine38(x, x, SP(2025, s).ny).tax !== row[col]) nysBad++;
      for (const row of T.nyc) for (const x of [row[0], row[1] - 1]) if (I.nycTax(x, SP(2025, s).nyc) !== row[col]) nycBad++;
      check(`IT-201 NYS table 2025 ${s}: ${T.nys.length} rows`, nysBad, 0);
      check(`IT-201 NYC table 2025 ${s}: ${T.nyc.length} rows`, nycBad, 0);
    }
    check('NYC table row count', T.nyc.length, 1302); check('NYS table row count', T.nys.length, 1302);
  }

  // ---- Draft section 13 invariants on seeded random households (at least 500 each) ----
  {
    let seed = 20261210;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const pick = a => a[Math.floor(rnd() * a.length)];
    const money = max => Math.round(rnd() * max);
    const STATUSES = ['joint', 'single', 'hoh', 'separate'], HOMES = ['NJ', 'NY', 'NYC', 'Yonkers'];
    function person(allNumbers) {
      const ws = pick(['NY', 'NY', 'NJ', 'none']), salary = ws === 'none' ? 0 : pick([0, money(40000), money(150000), money(600000)]);
      const num = max => allNumbers ? money(max) : pick([null, money(max)]);
      return { workState: ws, salary, k401: Math.min(salary, pick([0, money(23500)])), healthPremiums: pick([0, money(4000)]),
        workInYonkers: rnd() < 0.4, withheld: { fed: num(30000), ny: num(8000), nj: num(5000), nyc: num(3000), yonkers: num(500) } };
    }
    function household(allNumbers) {
      const n = pick([0, 0, 1, 2, 3]);
      const deps = Array.from({ length: n }, () => ({ age: Math.floor(rnd() * 22), student: rnd() < 0.2, claimedBy: rnd() < 0.5 ? 0 : 1 }));
      return { year: pick([2025, 2026]), filingStatus: pick(STATUSES), spouses: [person(allNumbers), person(allNumbers)],
        dcfsa: { amount: pick([0, 0, money(7500)]), spouse: pick([0, 1]) }, dependents: deps, childcare: pick([0, money(12000)]),
        interest: pick([0, money(5000)]), ordDividends: 0, qualDividends: 0, stGains: 0, ltGains: pick([0, money(20000)]),
        donations: pick([0, money(8000)]), propertyTax: pick([0, money(20000)]), mortgageInterest: pick([0, money(25000)]) };
    }
    const at = (x, home) => E.computeTaxes(Object.assign(JSON.parse(JSON.stringify(x)), { home }));
    const perReturn = r => r.returns ? r.returns.map(q => q.values) : [r.values];
    const NYC_AMOUNTS = ['nyc_taxable_income', 'nyc_tax_before_credits', 'nyc_household_credit', 'nyc_base_tax', 'nyc_school_credit',
      'nyc_eitc', 'nyc_care_credit', 'nyc_elimination_credit', 'nyc_tax'];
    const bad = {}; const fail = (k) => { bad[k] = (bad[k] || 0) + 1; };
    const N = 600;
    for (let n = 0; n < N; n++) {
      const x = household(false), xa = household(true);
      // 2: NJ equals missing home.
      const nj = at(x, 'NJ'), miss = E.computeTaxes(JSON.parse(JSON.stringify(x)));
      if (JSON.stringify(nj) !== JSON.stringify(miss)) fail('2 NJ = missing');
      for (const home of HOMES.slice(1)) {
        const r = at(x, home);
        for (const v of perReturn(r)) {
          // 3: no NJ worker on the return at a NY home -> no NJ return.
          if (v.nj_nr_income_pct === null && (v.nj_total_tax !== 0 || v.nj_gross_income !== 0 || v.ny_resident_credit !== 0)) fail('3 no NJ return');
          // 4: resident credit bounds.
          if (v.ny_resident_credit > Math.max(0, v.nj_total_tax) || v.ny_resident_credit > v.ny_tax_before_credits - v.ny_household_credit) fail('4 credit bounds');
          // 5: city and Yonkers zeros.
          if (home !== 'NYC' && NYC_AMOUNTS.some(k => v[k] !== 0)) fail('5 NYC zeros');
          if (home !== 'Yonkers' && v.yonkers_surcharge !== 0) fail('5 surcharge zero');
          if (home === 'Yonkers' && v.yonkers_earnings_tax !== 0) fail('5 Yonkers home earnings 0');
          // 9: earnings tax at most 0.5% of Yonkers wages; 0 when every Yonkers wage is at most 3,000.
          const yw = v.yonkers_wages_a + v.yonkers_wages_b;
          if (v.yonkers_earnings_tax > Math.round(yw * 0.005) + 1) fail('9 at most 0.5%');
          // Ruling 4: per person (Form Y-203 is per person), each at most round half up of 0.5% of that person's wages.
          if (v.yonkers_earnings_tax > Math.round(v.yonkers_wages_a * 0.005) + Math.round(v.yonkers_wages_b * 0.005)) fail('9 per person');
          if (v.yonkers_wages_a <= 3000 && v.yonkers_wages_b <= 3000 && v.yonkers_earnings_tax !== 0) fail('9 under 3,000');
          // 10: percentage between 0 and 1.
          if (v.nj_nr_income_pct !== null && !(v.nj_nr_income_pct >= 0 && v.nj_nr_income_pct <= 1)) fail('10 pct range');
          // 13: refundable credits explain a negative tax.
          if (v.ny_tax < 0 && !(v.ny_escc + v.ny_care_credit + v.ny_eitc > v.ny_base_tax)) fail('13 ny_tax negative');
          // Without lines 64, 69, 69a, 70 the city tax is line 54 - line 70a, never below 0.
          if (v.nyc_base_tax - v.nyc_elimination_credit < 0) fail('13 nyc_tax negative');
          if (v.nyc_tax < 0 && v.nyc_school_credit + v.nyc_eitc + v.nyc_care_credit === 0) fail('13 nyc_tax negative');
          // 15: tax identity per return.
          if (v.ny_tax + v.nyc_tax + v.yonkers_tax !== v.ny_base_tax + v.nyc_base_tax + v.yonkers_tax -
              (v.ny_escc + v.ny_care_credit + v.ny_eitc + v.nyc_care_credit + v.nyc_school_credit + v.nyc_eitc + v.nyc_elimination_credit)) fail('15 identity');
        }
        // 10: line 29A equals the NJ-1040 line 29 at a NJ home (one-person and joint returns).
        if (!r.returns) {
          if (r.values.nj_nr_income_pct !== null && r.values.nj_gross_income !== nj.values.nj_gross_income) fail('10 29A = NJ-1040 29');
        }
        // 8: payroll never depends on home.
        for (const k of Object.keys(r.values)) if (/^payroll_|^ny_sdi|^ny_pfl|^nj_ui|^ss_|^medicare/.test(k) && r.values[k] !== nj.values[k]) { fail('8 payroll'); break; }
        if (r.values.payroll_total !== nj.values.payroll_total) fail('8 payroll_total');
        // total identity
        if (r.values.total_tax !== r.values.fed_total_tax + r.values.payroll_total + r.values.ny_tax + r.values.nyc_tax + r.values.yonkers_tax + r.values.nj_total_tax) fail('total identity');
      }
      // 6: with every withholding a number, every fed_ value is the same at the four homes.
      const all = HOMES.map(h => at(xa, h));
      for (const k of Object.keys(all[0].values)) if (/^fed_/.test(k) && all.some(r => JSON.stringify(r.values[k]) !== JSON.stringify(all[0].values[k]))) { fail('6 federal ' + k); break; }
      // 7: NY, NYC, Yonkers homes give the same ny_ values; NY and NYC the same yonkers_ values.
      const [, ny, nyc, yk] = all;
      const sameChoice = !ny.returns || (ny.detail.pairChoice.ny === nyc.detail.pairChoice.ny && ny.detail.pairChoice.ny === yk.detail.pairChoice.ny);
      if (sameChoice) {
        for (const k of Object.keys(ny.values)) if (/^ny_/.test(k) && !/withheld|balance/.test(k) &&
          (JSON.stringify(ny.values[k]) !== JSON.stringify(nyc.values[k]) || JSON.stringify(ny.values[k]) !== JSON.stringify(yk.values[k]))) { fail('7 ny_ ' + k); break; }
        for (const k of Object.keys(ny.values)) if (/^yonkers_/.test(k) && !/withheld|balance/.test(k) && ny.values[k] !== nyc.values[k]) { fail('7 yonkers_ ' + k); break; }
      }
      // 11: joint swap at a NY home.
      if (xa.filingStatus === 'joint' || xa.filingStatus === undefined) {
        const sw = JSON.parse(JSON.stringify(xa)); sw.spouses.reverse();
        sw.dependents.forEach(d => { d.claimedBy = 1 - d.claimedBy; }); sw.dcfsa.spouse = 1 - sw.dcfsa.spouse;
        for (const home of ['NY', 'NYC', 'Yonkers']) {
          const p = at(xa, home).values, q = at(sw, home).values;
          for (const k of Object.keys(p)) {
            const k2 = k.endsWith('_a') ? k.slice(0, -2) + '_b' : k.endsWith('_b') ? k.slice(0, -2) + '_a' : k;
            if (JSON.stringify(p[k]) !== JSON.stringify(q[k2])) { fail('11 joint swap ' + k); break; }
          }
        }
      }
      // 12: separate swap at a NY home: the returns trade places, per-person keys swapped.
      if (xa.filingStatus === 'separate') {
        const sw = JSON.parse(JSON.stringify(xa)); sw.spouses.reverse();
        sw.dependents.forEach(d => { d.claimedBy = 1 - d.claimedBy; }); sw.dcfsa.spouse = 1 - sw.dcfsa.spouse;
        for (const home of ['NY', 'NYC', 'Yonkers']) {
          const p = at(xa, home), q = at(sw, home);
          for (const [i, j] of [[0, 1], [1, 0]]) {
            const pv = p.returns[i].values, qv = q.returns[j].values;
            for (const k of Object.keys(pv)) {
              const k2 = k.endsWith('_a') ? k.slice(0, -2) + '_b' : k.endsWith('_b') ? k.slice(0, -2) + '_a' : k;
              if (k === 'donation_savings') continue;
              if (JSON.stringify(pv[k]) !== JSON.stringify(qv[k2])) { fail('12 separate swap ' + k); break; }
            }
          }
        }
      }
      // 14: NJ home, every NY worker in Yonkers -> nj_coj_credit = min(line 43, limit, ny_tax + yonkers_earnings_tax).
      const yAll = JSON.parse(JSON.stringify(x));
      yAll.spouses.forEach(s => { s.workInYonkers = s.workState === 'NY'; });
      const rr = at(yAll, 'NJ');
      (rr.returns ? rr.detail.returns.map(d => d.nj) : [rr.detail.nj]).forEach((d, i) => {
        const v = rr.returns ? rr.returns[i].values : rr.values;
        if (d.cojInputs.length > 1) fail('14 one schedule');
        if (d.cojInputs.length === 1 && v.yonkers_earnings_tax > 0 && d.cojInputs[0].box9a !== v.ny_tax + v.yonkers_earnings_tax) fail('14 box 9a');
      });
      // 1 (partial): NJ home without Yonkers or local withholding keeps every new key at its NJ-home value.
      const plain = JSON.parse(JSON.stringify(x));
      plain.spouses.forEach(s => { s.workInYonkers = false; delete s.withheld.nyc; delete s.withheld.yonkers; });
      const pv = E.computeTaxes(plain);
      for (const v of perReturn(pv).concat([pv.values])) {
        if (NYC_AMOUNTS.concat(['nyc_withheld', 'nyc_balance', 'yonkers_tax', 'yonkers_withheld', 'yonkers_balance', 'ny_escc',
          'ny_resident_credit', 'ny_eitc', 'ny_care_credit', 'nj_nr_source_income']).some(k => v[k] !== 0) || v.nj_nr_income_pct !== null) { fail('1 new keys'); break; }
      }
      if (pv.detail.yonkers || pv.detail.it201) fail('1 detail');
    }
    check(`invariants on ${N} random households x 4 homes`, JSON.stringify(bad), '{}');
  }
}

// ============================================================ withholding helper (docs/spec.md section 16)
// Expected values are the hand-worked numbers of draft section 12 and research/32 section 3, never engine output.
{
  const assert = require('assert');
  const DUE25 = '2026-01-15', DUE26 = '2027-01-15';
  // PersonPlan: spouse, line, share, checks, extra_per_check, step3_add, over_per_check
  const pp = (spouse, line, share, checks, extra, step3, over) =>
    ({ spouse, line, share, checks, extra_per_check: extra || 0, step3_add: step3 || 0, over_per_check: over || 0 });
  // TaxPlan: status, reason, tax, projected_withheld, remaining, extra_total, direct_payment, due_date, balance_after, people
  const tp = (status, reason, tax, projected, remaining, extra, direct, due, balance, people) =>
    ({ status, reason, tax, projected_withheld: projected, remaining, extra_total: extra, direct_payment: direct,
       due_date: due, balance_after: balance, people });
  // Research/32 sec 2: an unlisted tax is NOT_APPLICABLE with zeros and each person (NONE, 0, m, 0, 0, 0).
  const na = (...checks) => tp('NOT_APPLICABLE', 'NONE', 0, 0, 0, 0, 0, null, 0, checks.map(([s, m]) => pp(s, 'NONE', 0, m)));
  const pf = (fed, ny, nj, provisional) => ({ fed, ny, nj, provisional });
  const rp = (people, plans, penalty) => Object.assign({ status: 'READY', people }, plans, { penalty_free: penalty });
  const emptyRp = (status, people) => ({ status, people, fed: null, ny: null, nyc: null, yonkers: null, nj: null, penalty_free: null });
  function same(name, actual, expected) {
    try { assert.deepStrictEqual(actual, expected); check(name, 'same', 'same'); }
    catch (e) { check(name, JSON.stringify(actual), JSON.stringify(expected)); }
  }
  function checkPlan(name, plan, returns, warnings) {
    if (!plan) { check(`${name} withholdingPlan present`, false, true); return; }
    check(`${name} return count`, plan.returns.length, returns.length);
    returns.forEach((r, i) => {
      for (const k of Object.keys(r)) same(`${name} return ${i} ${k}`, plan.returns[i][k], r[k]);
      same(`${name} return ${i} keys`, Object.keys(plan.returns[i]).sort(), Object.keys(r).sort());
    });
    same(`${name} warnings`, plan.warnings.slice().sort(), warnings.slice().sort());
  }
  const stage = (year, filingStatus, home, people, returns, withholdingPlan) =>
    I.planWithholding({ year, filingStatus, home, withholdingPlan, returns,
      people: people.map(p => Object.assign({ workState: 'none', salary: 0, yonkersWorker: false }, p)) });
  const vals = o => Object.assign({ fed_total_tax: 0, fed_addl_medicare_withheld: 0, ny_tax: 0, nyc_tax: 0, yonkers_tax: 0,
    nj_total_tax: 0, nj_property_credit: 0, nj_eitc: 0, nj_care_credit: 0, nj_ctc: 0 }, o);
  const pinEngine = (name, v, exp) => { for (const k of Object.keys(exp)) check(`${name} engine ${k}`, v[k], exp[k]); };

  // ---- Draft section 10: year parameters
  for (const [y, prov, due] of [[2025, false, DUE25], [2026, true, DUE26]]) {
    const W = P[y].withholding;
    same(`W4 params ${y} periodsPerYear`, W.periodsPerYear, { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 });
    same(`W4 params ${y} maxChecksLeft`, W.maxChecksLeft, { weekly: 53, biweekly: 27, semimonthly: 24, monthly: 12 });
    same(`W4 params ${y} rest`, [W.safeHarbourProvisional, W.fedSafeHarbourPercent, W.fedNoPenaltyBelow, W.fedLastDueDate,
      W.nySafeHarbourPercent, W.nyNoPenaltyBelowPerTax, W.nyLastDueDate, W.njSafeHarbourPercent, W.njNoPenaltyBelow, W.njLastDueDate],
      [prov, 90, 1000, due, 90, 300, due, 80, 400, due]);
  }
  check('W4 HELPER_EXTRA_WARN_PERCENT', I.HELPER_EXTRA_WARN_PERCENT, 50);

  // ---- Draft section 12 case 1 (research/30 worked example 1), whole household
  const d1 = { year: 2026, filingStatus: 'joint', home: 'NJ', spouses: [
    { workState: 'NY', salary: 119999.88, paystub: { frequency: 'biweekly', checksLeft: 6, payPerCheck: 4615.38,
      withheldToDate: { fed: 7723.00, ny: 4743.60 }, withheldPerCheck: { fed: 386.15, ny: 237.18 } } },
    { workState: 'NY', salary: 79999.92, paystub: { frequency: 'semimonthly', checksLeft: 6, payPerCheck: 3333.33,
      withheldToDate: { fed: 3929.94, ny: 2794.86 }, withheldPerCheck: { fed: 218.33, ny: 155.27 } } }] };
  {
    const r = E.computeTaxes(d1);
    pinEngine('W4 draft case 1', r.values, { fed_total_tax: 26340, fed_addl_medicare_withheld: 0, ny_tax: 10666, nj_total_tax: 0 });
    checkPlan('W4 draft case 1', r.withholdingPlan, [rp([0, 1], {
      fed: tp('INCREASE', 'NONE', 26340, 15280, 11060, 11064, 0, null, -4, [pp(0, 'W4_STEP4C', 6422, 6, 1071), pp(1, 'W4_STEP4C', 4638, 6, 773)]),
      ny: tp('INCREASE', 'NONE', 10666, 9893, 773, 774, 0, null, -1, [pp(0, 'IT2104_LINE3', 449, 6, 75), pp(1, 'IT2104_LINE3', 324, 6, 54)]),
      nyc: na([0, 6], [1, 6]), yonkers: na([0, 6], [1, 6]),
      nj: tp('BALANCED', 'NONE', 0, 0, 0, 0, 0, null, 0, [pp(0, 'NONE', 0, 6), pp(1, 'NONE', 0, 6)])
    }, pf(8426, 0, 0, true))], []);
    // Case 1b: extraShareA 1, all on Spouse 1 (research/30: "W-4 Step 4(c): 0 + 1,844", "IT-2104 line 3: 129").
    const r1b = E.computeTaxes(Object.assign({}, d1, { withholdingPlan: { extraShareA: 1 } }));
    const p1b = r1b.withholdingPlan.returns[0];
    same('W4 draft case 1b fed', p1b.fed, tp('INCREASE', 'NONE', 26340, 15280, 11060, 11064, 0, null, -4,
      [pp(0, 'W4_STEP4C', 11060, 6, 1844), pp(1, 'NONE', 0, 6)]));
    same('W4 draft case 1b ny', p1b.ny, tp('INCREASE', 'NONE', 10666, 9893, 773, 774, 0, null, -1,
      [pp(0, 'IT2104_LINE3', 773, 6, 129), pp(1, 'NONE', 0, 6)]));
    same('W4 draft case 1b warnings', r1b.withholdingPlan.warnings, []);
  }

  // ---- Draft section 12 case 2 (research/30 worked example 2), whole household
  {
    const r = E.computeTaxes({ year: 2026, filingStatus: 'single', home: 'NYC', spouses: [{ workState: 'NY', salary: 99999.96,
      paystub: { frequency: 'semimonthly', checksLeft: 6, payPerCheck: 4583.33, withheldToDate: { fed: 9327.48, ny: 3540.60, nyc: 2686.44 },
        withheldPerCheck: { fed: 640.42, ny: 231.30, nyc: 172.86 } } }] });
    pinEngine('W4 draft case 2', r.values, { fed_total_tax: 13176, fed_addl_medicare_withheld: 0, ny_tax: 4861, nyc_tax: 3175 });
    checkPlan('W4 draft case 2', r.withholdingPlan, [rp([0], {
      fed: tp('INCREASE', 'NONE', 13176, 13170, 6, 6, 0, null, 0, [pp(0, 'W4_STEP4C', 6, 6, 1)]),
      ny: tp('OVER_WITHHELD', 'NONE', 4861, 4928, -67, 0, 0, null, -67, [pp(0, 'NONE', 67, 6, 0, 0, 11)]),
      nyc: tp('OVER_WITHHELD', 'NONE', 3175, 3724, -549, 0, 0, null, -549, [pp(0, 'NONE', 549, 6, 0, 0, 91)]),
      yonkers: na([0, 6]), nj: na([0, 6])
    }, pf(0, 0, 0, true))], []);
  }

  // ---- Draft section 12 cases 3 to 11 and the Pub 505 outside check, helper stage alone
  {
    const s3 = (fedToDate, fedPerCheck) => [{ workState: 'NJ', salary: 78000, paystub: { frequency: 'biweekly', checksLeft: 10, payPerCheck: 3000,
      withheldToDate: { fed: fedToDate, nj: 1500 }, withheldPerCheck: { fed: fedPerCheck, nj: 60 } } }];
    const v3 = [vals({ fed_total_tax: 9000, nj_total_tax: 2000 })];
    const nj3 = tp('OVER_WITHHELD', 'NONE', 2000, 2100, -100, 0, 0, null, -100, [pp(0, 'NONE', 100, 10, 0, 0, 10)]);
    const rest3 = { ny: na([0, 10]), nyc: na([0, 10]), yonkers: na([0, 10]), nj: nj3 };
    checkPlan('W4 draft case 3', stage(2026, 'single', 'NJ', s3(6400, 400), v3), [rp([0], Object.assign({
      fed: tp('DECREASE_STEP3', 'NONE', 9000, 10400, -1400, 0, 0, null, 0, [pp(0, 'W4_STEP3', 1400, 10, 0, 3640)]) }, rest3), pf(0, 0, 0, true))], []);
    checkPlan('W4 draft case 3b', stage(2026, 'single', 'NJ', s3(9600, 50), v3), [rp([0], Object.assign({
      fed: tp('DECREASE_STEP3_CAPPED', 'NONE', 9000, 10100, -1100, 0, 0, null, -600, [pp(0, 'W4_STEP3', 1100, 10, 0, 1300)]) }, rest3), pf(0, 0, 0, true))], []);
    checkPlan('W4 draft case 3c', stage(2026, 'single', 'NJ', s3(10400, 0), v3), [rp([0], Object.assign({
      fed: tp('OVER_WITHHELD', 'NONE', 9000, 10400, -1400, 0, 0, null, -1400, [pp(0, 'NONE', 1400, 10, 0, 0, 140)]) }, rest3), pf(0, 0, 0, true))], []);

    // Case 4: separate, NY home; extraShareA has no effect and gives no warning (invariant 12).
    checkPlan('W4 draft case 4', stage(2026, 'separate', 'NY', [
      { workState: 'NY', salary: 60000, paystub: { frequency: 'monthly', checksLeft: 3, payPerCheck: 5000,
        withheldToDate: { fed: 4000, ny: 1500 }, withheldPerCheck: { fed: 300, ny: 150 } } },
      { workState: 'NJ', salary: 78000, paystub: { frequency: 'weekly', checksLeft: 4, checksBeforeChange: 1, payPerCheck: 1500,
        withheldToDate: { fed: 2400, nj: 1600 }, withheldPerCheck: { fed: 50, nj: 30 } } }],
      [vals({ fed_total_tax: 5000, ny_tax: 2000 }), vals({ fed_total_tax: 3000, ny_tax: 200, nj_total_tax: 1800 })], { extraShareA: 0.3 }), [
      rp([0], { fed: tp('INCREASE', 'NONE', 5000, 4900, 100, 102, 0, null, -2, [pp(0, 'W4_STEP4C', 100, 3, 34)]),
        ny: tp('INCREASE', 'NONE', 2000, 1950, 50, 51, 0, null, -1, [pp(0, 'IT2104_LINE3', 50, 3, 17)]),
        nyc: na([0, 3]), yonkers: na([0, 3]), nj: na([0, 3]) }, pf(0, 0, 0, true)),
      rp([1], { fed: tp('INCREASE', 'NONE', 3000, 2600, 400, 402, 0, null, -2, [pp(1, 'W4_STEP4C', 400, 3, 134)]),
        ny: tp('PAY_DIRECTLY_NO_LINE', 'OUT_OF_STATE_EMPLOYER', 200, 0, 200, 0, 200, DUE26, 0, [pp(1, 'NONE', 0, 3)]),
        nyc: na([1, 3]), yonkers: na([1, 3]),
        nj: tp('INCREASE', 'NONE', 1800, 1720, 80, 81, 0, null, -1, [pp(1, 'NJW4_LINE5', 80, 3, 27)]) }, pf(0, 0, 0, true))], []);

    // Case 5: joint, NJ home, Spouse 2 not working and without a paystub.
    checkPlan('W4 draft case 5', stage(2026, 'joint', 'NJ', [
      { workState: 'NJ', salary: 144000, paystub: { frequency: 'semimonthly', checksLeft: 8, checksBeforeChange: 2, payPerCheck: 6000,
        withheldToDate: { fed: 7000.40, nj: 2200.00 }, withheldPerCheck: { fed: 300.00, nj: 90.00 } } }, {}],
      [vals({ fed_total_tax: 12000, nj_total_tax: 3000 })]), [rp([0, 1], {
        fed: tp('INCREASE', 'NONE', 12000, 9400, 2600, 2604, 0, null, -4, [pp(0, 'W4_STEP4C', 2600, 6, 434), pp(1, 'NONE', 0, 0)]),
        ny: na([0, 6], [1, 0]), nyc: na([0, 6], [1, 0]), yonkers: na([0, 6], [1, 0]),
        nj: tp('INCREASE', 'NONE', 3000, 2920, 80, 84, 0, null, -4, [pp(0, 'NJW4_LINE5', 80, 6, 14), pp(1, 'NONE', 0, 0)])
      }, pf(1400, 0, 0, true))], []);

    // Case 6: NYC resident, large extra (half-pay warning only).
    checkPlan('W4 draft case 6', stage(2026, 'single', 'NYC', [{ workState: 'NY', salary: 48000, paystub: { frequency: 'monthly', checksLeft: 2,
      payPerCheck: 4000, withheldToDate: { fed: 15000, ny: 3800, nyc: 2300 }, withheldPerCheck: { fed: 900, ny: 300, nyc: 200 } } }],
      [vals({ fed_total_tax: 20000, ny_tax: 5000, nyc_tax: 3000 })]), [rp([0], {
        fed: tp('INCREASE', 'NONE', 20000, 16800, 3200, 3200, 0, null, 0, [pp(0, 'W4_STEP4C', 3200, 2, 1600)]),
        ny: tp('INCREASE', 'NONE', 5000, 4400, 600, 600, 0, null, 0, [pp(0, 'IT2104_LINE3', 600, 2, 300)]),
        nyc: tp('INCREASE', 'NONE', 3000, 2700, 300, 300, 0, null, 0, [pp(0, 'IT2104_LINE4', 300, 2, 150)]),
        yonkers: na([0, 2]), nj: na([0, 2])
      }, pf(1200, 100, 0, true))], ['Spouse 1 extra withholding is more than half of each paycheck.']);

    // Case 7: Yonkers job for a New Jersey resident.
    checkPlan('W4 draft case 7', stage(2026, 'single', 'NJ', [{ workState: 'NY', salary: 65000, yonkersWorker: true, paystub: { frequency: 'biweekly',
      checksLeft: 5, payPerCheck: 2500, withheldToDate: { fed: 6500, ny: 2400, yonkers: 180 }, withheldPerCheck: { fed: 300, ny: 110, yonkers: 10 } } }],
      [vals({ fed_total_tax: 8000, ny_tax: 3000, yonkers_tax: 250, nj_total_tax: 30 })]), [rp([0], {
        fed: tp('BALANCED', 'NONE', 8000, 8000, 0, 0, 0, null, 0, [pp(0, 'NONE', 0, 5)]),
        ny: tp('INCREASE', 'NONE', 3000, 2950, 50, 50, 0, null, 0, [pp(0, 'IT2104_LINE3', 50, 5, 10)]),
        nyc: na([0, 5]),
        yonkers: tp('PAY_DIRECTLY_NO_LINE', 'ASK_EMPLOYER_YONKERS', 250, 230, 20, 0, 20, DUE26, 0, [pp(0, 'NONE', 0, 5)]),
        nj: tp('PAY_DIRECTLY_NO_LINE', 'OUT_OF_STATE_EMPLOYER', 30, 0, 30, 0, 30, DUE26, 0, [pp(0, 'NONE', 0, 5)])
      }, pf(0, 0, 0, true))], []);

    // Case 8: zero paychecks left, with and without the per-check entries.
    for (const withPerCheck of [true, false]) {
      const pc = o => (withPerCheck ? o : {});
      checkPlan(`W4 draft case 8 per-check ${withPerCheck ? 'entered' : 'blank'}`, stage(2026, 'joint', 'NJ', [
        { workState: 'NY', salary: 130000, paystub: { frequency: 'biweekly', checksLeft: 0, payPerCheck: 5000,
          withheldToDate: { fed: 18000, ny: 6100 }, withheldPerCheck: pc({ fed: 600, ny: 250 }) } },
        { workState: 'NJ', salary: 48000, paystub: { frequency: 'monthly', checksLeft: 0, payPerCheck: 4000,
          withheldToDate: { fed: 9000, nj: 2000 }, withheldPerCheck: pc({ fed: 700, nj: 100 }) } }],
        [vals({ fed_total_tax: 30000, ny_tax: 6000, nj_total_tax: 2500 })]), [rp([0, 1], {
          fed: tp('PAY_DIRECTLY_TOO_LATE', 'TOO_LATE', 30000, 27000, 3000, 0, 3000, DUE26, 0, [pp(0, 'NONE', 0, 0), pp(1, 'NONE', 0, 0)]),
          ny: tp('OVER_WITHHELD', 'TOO_LATE', 6000, 6100, -100, 0, 0, null, -100, [pp(0, 'NONE', 0, 0), pp(1, 'NONE', 0, 0)]),
          nyc: na([0, 0], [1, 0]), yonkers: na([0, 0], [1, 0]),
          nj: tp('PAY_DIRECTLY_TOO_LATE', 'TOO_LATE', 2500, 2000, 500, 0, 500, DUE26, 0, [pp(0, 'NONE', 0, 0), pp(1, 'NONE', 0, 0)])
        }, pf(0, 0, 0, true))], []);
    }

    // Case 10: Yonkers resident, state and Yonkers each on their own line (R4).
    checkPlan('W4 draft case 10', stage(2026, 'single', 'Yonkers', [{ workState: 'NY', salary: 60000, paystub: { frequency: 'monthly', checksLeft: 4,
      payPerCheck: 5000, withheldToDate: { fed: 10000, ny: 2800, yonkers: 500 }, withheldPerCheck: { fed: 500, ny: 250, yonkers: 40 } } }],
      [vals({ fed_total_tax: 12000, ny_tax: 4000, yonkers_tax: 700 })]), [rp([0], {
        fed: tp('BALANCED', 'NONE', 12000, 12000, 0, 0, 0, null, 0, [pp(0, 'NONE', 0, 4)]),
        ny: tp('INCREASE', 'NONE', 4000, 3800, 200, 200, 0, null, 0, [pp(0, 'IT2104_LINE3', 200, 4, 50)]),
        nyc: na([0, 4]),
        yonkers: tp('INCREASE', 'NONE', 700, 660, 40, 40, 0, null, 0, [pp(0, 'IT2104_LINE5', 40, 4, 10)]),
        nj: na([0, 4])
      }, pf(0, 0, 0, true))], []);

    // Case 11: New Jersey refundable credit in the penalty test (projected 1,845 from P = 184,500 cents).
    const c11 = stage(2026, 'joint', 'NJ', [
      { workState: 'NJ', salary: 90000, paystub: { frequency: 'biweekly', checksLeft: 0, payPerCheck: 3461.54, withheldToDate: { fed: 0, nj: 1845 } } },
      { workState: 'NJ', salary: 25000, paystub: { frequency: 'weekly', checksLeft: 0, payPerCheck: 480.77, withheldToDate: { fed: 0, nj: 0 } } }],
      [vals({ nj_total_tax: 2883, nj_care_credit: 420 })]);
    check('W4 draft case 11 nj remaining', c11.returns[0].nj.remaining, 1038);
    check('W4 draft case 11 penalty_free.nj', c11.returns[0].penalty_free.nj, 378);

    // Outside check: Pub 505 "$4,459 / 49 remaining paydays" gives "$91" (research/29 2a, W7 page 5).
    const pub = stage(2026, 'single', 'NJ', [{ workState: 'NJ', salary: 98000, paystub: { frequency: 'weekly', checksLeft: 49, payPerCheck: 2000,
      withheldToDate: { fed: 0, nj: 0 }, withheldPerCheck: { fed: 0, nj: 0 } } }], [vals({ fed_total_tax: 4459 })]);
    same('W4 Pub 505 outside check', pub.returns[0].fed,
      tp('INCREASE', 'NONE', 4459, 0, 4459, 4459, 0, null, 0, [pp(0, 'W4_STEP4C', 4459, 49, 91)]));
  }

  // ---- Draft section 12 case 9 and invariants 1, 2: no helper input, no change; helper keys never change existing outputs
  {
    const homes = ['NJ', 'NY', 'NYC', 'Yonkers'], statuses = ['joint', 'single', 'hoh', 'separate'];
    const noOps = [undefined, {}, [], 'x', { frequency: '' }, { unknownKey: 5 }, { withheldToDate: [], withheldPerCheck: 'y' }];
    let seed = 20261213, bad = [];
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let t = 0; t < 120; t++) {
      const sp = [0, 1].map(k => ({ workState: ['NY', 'NJ', 'none'][Math.floor(rnd() * 3)], salary: Math.round(rnd() * 250000),
        workInYonkers: rnd() < 0.2, withheld: { fed: rnd() < 0.3 ? 12000 : null, ny: null, nj: null } }));
      const base = { year: 2025 + (t % 2), filingStatus: statuses[t % 4], home: homes[Math.floor(t / 4) % 4], spouses: sp,
        dependents: t % 3 ? [{ age: 6 }] : [], interest: t % 5 ? 0 : 4000, donations: t % 7 ? 0 : 2500, propertyTax: t % 2 ? 8000 : 0 };
      const plain = JSON.stringify(E.computeTaxes(JSON.parse(JSON.stringify(base))));
      if (JSON.parse(plain).withholdingPlan !== undefined) bad.push(`${t} plain has withholdingPlan`);
      const noop = JSON.parse(JSON.stringify(base));
      noop.spouses.forEach((s, k) => { const z = noOps[(t + k) % noOps.length]; if (z !== undefined) s.paystub = z; });
      noop.withholdingPlan = { extraShareA: [0.3, 2, -1, 'x'][t % 4] };
      if (JSON.stringify(E.computeTaxes(noop)) !== plain) bad.push(`${t} no-op helper keys changed the result`);
      const real = JSON.parse(JSON.stringify(base));
      real.spouses[0].paystub = { frequency: 'biweekly', checksLeft: 5, payPerCheck: -3000, withheldToDate: { fed: 4000, ny: 900, nj: 700, nyc: 'q' },
        withheldPerCheck: { fed: 250, ny: 60, nj: 40, yonkers: -3 } };
      const withPlan = E.computeTaxes(real);
      if (!withPlan.withholdingPlan) bad.push(`${t} real paystub gave no plan`);
      delete withPlan.withholdingPlan;
      if (JSON.stringify(withPlan) !== plain) bad.push(`${t} helper changed existing outputs`);
    }
    check('W4 case 9 / invariants 1, 2 on 120 households', JSON.stringify(bad), '[]');
    // Existing keys pinned on one household with and without helper keys (fixed expected values from the 01-C1 vector).
    const c = run(2025, { spouses: [{ workState: 'NJ', salary: 120000 }], dependents: kids(5, 8) });
    const cIn = buildInput(2025, { spouses: [{ workState: 'NJ', salary: 120000, paystub: { unknownKey: 5 } }], dependents: kids(5, 8), withholdingPlan: { extraShareA: 2 } });
    const c2 = E.computeTaxes(cIn);
    check('W4 case 9 no withholdingPlan key', 'withholdingPlan' in c2, false);
    same('W4 case 9 top-level keys', Object.keys(c2), Object.keys(c));
    checkVals('W4 case 9 existing values', c2, { fed_taxable_income: 88500, fed_regular_tax: 10146, fed_ctc_nonrefundable: 4400, fed_actc: 0 });
  }

  // ---- Research/32 section 3: thirteen hand-worked households, whole household
  const R32 = [];
  const r32 = (name, input, engine, returns, warnings) => R32.push({ name, input, engine, returns, warnings });
  r32('1', { year: 2025, filingStatus: 'joint', home: 'NJ', spouses: [
    { workState: 'NY', salary: 150000, paystub: { frequency: 'biweekly', checksLeft: 8, payPerCheck: 5769.23, withheldToDate: { fed: 15400, ny: 6300 }, withheldPerCheck: { fed: 850, ny: 350 } } },
    { workState: 'NY', salary: 90000, paystub: { frequency: 'semimonthly', checksLeft: 8, checksBeforeChange: 2, payPerCheck: 3750, withheldToDate: { fed: 5800, ny: 2900 }, withheldPerCheck: { fed: 360, ny: 180 } } }] },
    [{ fed_total_tax: 35734, fed_addl_medicare_withheld: 0, ny_tax: 13437, nyc_tax: 0, yonkers_tax: 0, nj_total_tax: 0 }],
    [rp([0, 1], {
      fed: tp('INCREASE', 'NONE', 35734, 30880, 4854, 4858, 0, null, -4, [pp(0, 'W4_STEP4C', 2942, 8, 368), pp(1, 'W4_STEP4C', 1912, 6, 319)]),
      ny: tp('OVER_WITHHELD', 'NONE', 13437, 13440, -3, 0, 0, null, -3, [pp(0, 'NONE', 2, 8), pp(1, 'NONE', 1, 6)]),
      nyc: na([0, 8], [1, 6]), yonkers: na([0, 8], [1, 6]),
      nj: tp('BALANCED', 'NONE', 0, 0, 0, 0, 0, null, 0, [pp(0, 'NONE', 0, 8), pp(1, 'NONE', 0, 6)])
    }, pf(1281, 0, 0, false))], []);
  r32('2', { year: 2026, filingStatus: 'joint', home: 'NJ', withholdingPlan: { extraShareA: 0.25 }, spouses: [
    { workState: 'NY', salary: 130000, paystub: { frequency: 'weekly', checksLeft: 10, payPerCheck: 2500, withheldToDate: { fed: 18000, ny: 5600 }, withheldPerCheck: { fed: 400, ny: 125 } } },
    { workState: 'NJ', salary: 70000, paystub: { frequency: 'biweekly', checksLeft: 5, checksBeforeChange: 1, payPerCheck: 2692.31, withheldToDate: { fed: 4400, nj: 1900 }, withheldPerCheck: { fed: 210, nj: 85 } } }] },
    [{ fed_total_tax: 26340, fed_addl_medicare_withheld: 0, ny_tax: 6933, nj_total_tax: 2999 }],
    [rp([0, 1], {
      fed: tp('DECREASE_STEP3', 'NONE', 26340, 27450, -1110, 0, 0, null, -1, [pp(0, 'W4_STEP3', 278, 10, 0, 1445), pp(1, 'W4_STEP3', 832, 4, 0, 5408)]),
      ny: tp('INCREASE', 'NONE', 6933, 6850, 83, 90, 0, null, -7, [pp(0, 'IT2104_LINE3', 83, 10, 9), pp(1, 'NONE', 0, 4)]),
      nyc: na([0, 10], [1, 4]), yonkers: na([0, 10], [1, 4]),
      nj: tp('INCREASE', 'NONE', 2999, 2325, 674, 676, 0, null, -2, [pp(0, 'NONE', 0, 10), pp(1, 'NJW4_LINE5', 674, 4, 169)])
    }, pf(0, 0, 75, true))], []);
  r32('3', { year: 2026, filingStatus: 'single', home: 'NJ', interest: 40000, spouses: [
    { workState: 'NY', salary: 95000, paystub: { frequency: 'semimonthly', checksLeft: 4, checksBeforeChange: 1, payPerCheck: 3958.33, withheldToDate: { fed: 12600, ny: 4000 }, withheldPerCheck: { fed: 600, ny: 190 } } }] },
    [{ fed_total_tax: 21134, fed_addl_medicare_withheld: 0, ny_tax: 5092, nj_total_tax: 1899 }],
    [rp([0], {
      fed: tp('INCREASE', 'NONE', 21134, 15000, 6134, 6135, 0, null, -1, [pp(0, 'W4_STEP4C', 6134, 3, 2045)]),
      ny: tp('INCREASE', 'NONE', 5092, 4760, 332, 333, 0, null, -1, [pp(0, 'IT2104_LINE3', 332, 3, 111)]),
      nyc: na([0, 3]), yonkers: na([0, 3]),
      nj: tp('PAY_DIRECTLY_NO_LINE', 'OUT_OF_STATE_EMPLOYER', 1899, 0, 1899, 0, 1899, DUE26, 0, [pp(0, 'NONE', 0, 3)])
    }, pf(4021, 0, 1500, true))], ['Spouse 1 extra withholding is more than half of each paycheck.']);
  r32('4', { year: 2025, filingStatus: 'hoh', home: 'NY', dependents: [{ age: 8 }], spouses: [
    { workState: 'NJ', salary: 85000, paystub: { frequency: 'biweekly', checksLeft: 6, checksBeforeChange: 2, payPerCheck: 3269.23, withheldToDate: { fed: 6200, nj: 1500 }, withheldPerCheck: { fed: 300, nj: 70 } } }] },
    [{ fed_total_tax: 4825, fed_addl_medicare_withheld: 0, ny_tax: 1806, nyc_tax: 0, yonkers_tax: 0, nj_total_tax: 1785 }],
    [rp([0], {
      fed: tp('DECREASE_STEP3_CAPPED', 'NONE', 4825, 8000, -3175, 0, 0, null, -1975, [pp(0, 'W4_STEP3', 3175, 4, 0, 7800)]),
      ny: tp('PAY_DIRECTLY_NO_LINE', 'OUT_OF_STATE_EMPLOYER', 1806, 0, 1806, 0, 1806, DUE25, 0, [pp(0, 'NONE', 0, 4)]),
      nyc: na([0, 4]), yonkers: na([0, 4]),
      nj: tp('OVER_WITHHELD', 'NONE', 1785, 1920, -135, 0, 0, null, -135, [pp(0, 'NONE', 135, 4, 0, 0, 33)])
    }, pf(0, 1507, 0, false))], []);
  r32('5', { year: 2026, filingStatus: 'single', home: 'NYC', spouses: [
    { workState: 'NY', salary: 120000, paystub: { frequency: 'monthly', checksLeft: 3, checksBeforeChange: 1, payPerCheck: 10000, withheldToDate: { fed: 14100, ny: 4500, nyc: 3300 }, withheldPerCheck: { fed: 1150, ny: 500, nyc: 280 } } }] },
    [{ fed_total_tax: 17570, fed_addl_medicare_withheld: 0, ny_tax: 6181, nyc_tax: 3904 }],
    [rp([0], {
      fed: tp('INCREASE', 'NONE', 17570, 17550, 20, 20, 0, null, 0, [pp(0, 'W4_STEP4C', 20, 2, 10)]),
      ny: tp('INCREASE', 'NONE', 6181, 6000, 181, 182, 0, null, -1, [pp(0, 'IT2104_LINE3', 181, 2, 91)]),
      nyc: tp('OVER_WITHHELD', 'NONE', 3904, 4140, -236, 0, 0, null, -236, [pp(0, 'NONE', 236, 2, 0, 0, 118)]),
      yonkers: na([0, 2]), nj: na([0, 2])
    }, pf(0, 0, 0, true))], []);
  r32('6', { year: 2026, filingStatus: 'joint', home: 'Yonkers', withholdingPlan: { extraShareA: 1 }, spouses: [
    { workState: 'NY', salary: 160000, paystub: { frequency: 'biweekly', checksLeft: 7, payPerCheck: 6153.85, withheldToDate: { fed: 19000, ny: 7000, yonkers: 1150 }, withheldPerCheck: { fed: 900, ny: 380, yonkers: 63 } } },
    { workState: 'NY', salary: 60000, paystub: { frequency: 'weekly', checksLeft: 14, checksBeforeChange: 2, payPerCheck: 1153.85, withheldToDate: { fed: 3300, ny: 1700, yonkers: 280 }, withheldPerCheck: { fed: 85, ny: 45, yonkers: 7.50 } } }] },
    [{ fed_total_tax: 30740, fed_addl_medicare_withheld: 0, ny_tax: 12033, yonkers_tax: 2016 }],
    [rp([0, 1], {
      fed: tp('INCREASE', 'NONE', 30740, 29790, 950, 952, 0, null, -2, [pp(0, 'W4_STEP4C', 950, 7, 136), pp(1, 'NONE', 0, 12)]),
      ny: tp('INCREASE', 'NONE', 12033, 11990, 43, 49, 0, null, -6, [pp(0, 'IT2104_LINE3', 43, 7, 7), pp(1, 'NONE', 0, 12)]),
      nyc: na([0, 7], [1, 12]),
      yonkers: tp('INCREASE', 'NONE', 2016, 1976, 40, 42, 0, null, -2, [pp(0, 'IT2104_LINE5', 40, 7, 6), pp(1, 'NONE', 0, 12)]),
      nj: na([0, 7], [1, 12])
    }, pf(0, 0, 0, true))], []);
  r32('7', { year: 2025, filingStatus: 'joint', home: 'NJ', spouses: [
    { workState: 'NY', workInYonkers: true, salary: 110000, paystub: { frequency: 'semimonthly', checksLeft: 6, checksBeforeChange: 1, payPerCheck: 4583.33, withheldToDate: { fed: 6000, ny: 3600, yonkers: 300 }, withheldPerCheck: { fed: 400, ny: 200, yonkers: 20 } } },
    { workState: 'none', paystub: { frequency: 'weekly' } }] },
    [{ fed_total_tax: 8946, fed_addl_medicare_withheld: 0, ny_tax: 4850, yonkers_tax: 550, nj_total_tax: 0 }],
    [rp([0, 1], {
      fed: tp('INCREASE', 'NONE', 8946, 8400, 546, 550, 0, null, -4, [pp(0, 'W4_STEP4C', 546, 5, 110), pp(1, 'NONE', 0, 0)]),
      ny: tp('INCREASE', 'NONE', 4850, 4800, 50, 50, 0, null, 0, [pp(0, 'IT2104_LINE3', 50, 5, 10), pp(1, 'NONE', 0, 0)]),
      nyc: na([0, 5], [1, 0]),
      yonkers: tp('PAY_DIRECTLY_NO_LINE', 'ASK_EMPLOYER_YONKERS', 550, 420, 130, 0, 130, DUE25, 0, [pp(0, 'NONE', 0, 5), pp(1, 'NONE', 0, 0)]),
      nj: tp('BALANCED', 'NONE', 0, 0, 0, 0, 0, null, 0, [pp(0, 'NONE', 0, 5), pp(1, 'NONE', 0, 0)])
    }, pf(0, 0, 0, false))], ['Spouse 2 has no job; pay stub entries ignored.']);
  r32('8', { year: 2026, filingStatus: 'separate', home: 'NY', spouses: [
    { workState: 'NY', salary: 140000, paystub: { frequency: 'biweekly', checksLeft: 4, payPerCheck: 5384.62, withheldToDate: { fed: 17800, ny: 6200 }, withheldPerCheck: { fed: 780, ny: 300 } } },
    { workState: 'NJ', salary: 60000 }] },
    [{ fed_total_tax: 22469, fed_addl_medicare_withheld: 0, ny_tax: 7588, nj_total_tax: 0 }, { fed_total_tax: 5023, ny_tax: 876, nj_total_tax: 1769 }],
    [rp([0], {
      fed: tp('INCREASE', 'NONE', 22469, 20920, 1549, 1552, 0, null, -3, [pp(0, 'W4_STEP4C', 1549, 4, 388)]),
      ny: tp('INCREASE', 'NONE', 7588, 7400, 188, 188, 0, null, 0, [pp(0, 'IT2104_LINE3', 188, 4, 47)]),
      nyc: na([0, 4]), yonkers: na([0, 4]), nj: na([0, 4])
    }, pf(0, 0, 0, true)), emptyRp('NO_INPUT', [1])], []);
  r32('9', { year: 2025, filingStatus: 'single', home: 'NJ', spouses: [
    { workState: 'NJ', salary: 75000, paystub: { frequency: 'weekly', checksLeft: 0, payPerCheck: 1442.31, withheldToDate: { fed: 7400, nj: 2200 } } }] },
    [{ fed_total_tax: 7955, fed_addl_medicare_withheld: 0, nj_total_tax: 2597 }],
    [rp([0], {
      fed: tp('PAY_DIRECTLY_TOO_LATE', 'TOO_LATE', 7955, 7400, 555, 0, 555, DUE25, 0, [pp(0, 'NONE', 0, 0)]),
      ny: na([0, 0]), nyc: na([0, 0]), yonkers: na([0, 0]),
      nj: tp('PAY_DIRECTLY_TOO_LATE', 'TOO_LATE', 2597, 2200, 397, 0, 397, DUE25, 0, [pp(0, 'NONE', 0, 0)])
    }, pf(0, 0, 0, false))], []);
  const c10a = { year: 2025, filingStatus: 'joint', home: 'NYC', withholdingPlan: { extraShareA: 1.7 }, spouses: [
    { workState: 'NY', salary: 100000, paystub: { frequency: 'semimonthly', checksLeft: 30.7, checksBeforeChange: '2', payPerCheck: 4166.67, withheldToDate: { fed: 2000, ny: 800, nyc: 400 }, withheldPerCheck: { fed: 300, ny: 160 } } },
    { workState: 'none' }] };
  const w10 = ['withholdingPlan.extraShareA must be between 0 and 1; set to 1.', 'Spouse 1 paychecks left must be a whole number from 0 to 24; set to 24.',
    'Spouse 1 paychecks before the change is not a number; left blank.'];
  r32('10a', c10a, [{ fed_total_tax: 7746, fed_addl_medicare_withheld: 0, ny_tax: 4285, nyc_tax: 2729 }],
    [rp([0, 1], {
      fed: tp('DECREASE_STEP3', 'NONE', 7746, 9200, -1454, 0, 0, null, 0, [pp(0, 'W4_STEP3', 1454, 24, 0, 1454), pp(1, 'NONE', 0, 0)]),
      ny: tp('OVER_WITHHELD', 'NONE', 4285, 4640, -355, 0, 0, null, -355, [pp(0, 'NONE', 355, 24, 0, 0, 14), pp(1, 'NONE', 0, 0)]),
      nyc: tp('MISSING_INPUT', 'NONE', 2729, null, null, 0, 0, null, null, [pp(0, 'NONE', 0, 24), pp(1, 'NONE', 0, 0)]),
      yonkers: na([0, 24], [1, 0]), nj: na([0, 24], [1, 0])
    }, pf(0, null, 0, false))], w10.concat(['Spouse 1 New York City withheld so far and withheld per paycheck are both needed.']));
  const c10b = JSON.parse(JSON.stringify(c10a));
  c10b.spouses[1] = { workState: 'NY', salary: 40000, paystub: { frequency: 'biweekly', checksLeft: 10, payPerCheck: '1538.46' } };
  r32('10b', c10b, [{ fed_total_tax: 13698, ny_tax: 6700, nyc_tax: 4185 }], [emptyRp('INCOMPLETE', [0, 1])],
    w10.concat(['Spouse 2 pay per paycheck is not a number; left blank.', 'Spouse 2 withholding plan needs pay frequency, paychecks left and pay per paycheck.']));
  const c10c = JSON.parse(JSON.stringify(c10b));
  delete c10c.spouses[1].paystub;
  r32('10c', c10c, [{}], [emptyRp('INCOMPLETE', [0, 1])],
    w10.concat(['Spouse 2 works but has no pay stub entries; the withholding plan for this return is incomplete.']));
  r32('11', { year: 2026, filingStatus: 'hoh', home: 'NJ', dependents: [{ age: 4 }, { age: 9 }], spouses: [
    { workState: 'NJ', salary: 50000, paystub: { frequency: 'weekly', checksLeft: 4, payPerCheck: 961.54, withheldToDate: { fed: 2400, nj: 600 }, withheldPerCheck: { fed: 50, nj: 12 } } }] },
    [{ fed_total_tax: -3461, fed_addl_medicare_withheld: 0, nj_total_tax: -740, nj_property_credit: 0, nj_eitc: 725, nj_ctc: 750, nj_care_credit: 0 }],
    [rp([0], {
      fed: tp('DECREASE_STEP3_CAPPED', 'NONE', -3461, 2600, -6061, 0, 0, null, -5861, [pp(0, 'W4_STEP3', 6061, 4, 0, 2600)]),
      ny: na([0, 4]), nyc: na([0, 4]), yonkers: na([0, 4]),
      nj: tp('OVER_WITHHELD', 'NONE', -740, 648, -1388, 0, 0, null, -1388, [pp(0, 'NONE', 1388, 4, 0, 0, 347)])
    }, pf(0, 0, 0, true))], []);
  r32('12', { year: 2025, filingStatus: 'separate', home: 'NJ', withholdingPlan: { extraShareA: 0.3 }, spouses: [
    { workState: 'NJ', salary: 90000, paystub: { frequency: 'biweekly', checksLeft: 3, checksBeforeChange: 1, payPerCheck: 3461.54, withheldToDate: { fed: 9900, nj: 3500 }, withheldPerCheck: { fed: 420, nj: 140 } } },
    { workState: 'NY', salary: 70000, paystub: { frequency: 'monthly', checksLeft: 2, payPerCheck: 5833.33, withheldToDate: { fed: 5900, ny: 2700 }, withheldPerCheck: { fed: 480, ny: 230 } } }] },
    [{ fed_total_tax: 11255, nj_total_tax: 3545, ny_tax: 0, fed_addl_medicare_withheld: 0 }, { fed_total_tax: 6855, ny_tax: 3247, nj_total_tax: 0, fed_addl_medicare_withheld: 0 }],
    [rp([0], {
      fed: tp('INCREASE', 'NONE', 11255, 11160, 95, 96, 0, null, -1, [pp(0, 'W4_STEP4C', 95, 2, 48)]),
      ny: na([0, 2]), nyc: na([0, 2]), yonkers: na([0, 2]),
      nj: tp('OVER_WITHHELD', 'NONE', 3545, 3920, -375, 0, 0, null, -375, [pp(0, 'NONE', 375, 2, 0, 0, 187)])
    }, pf(0, 0, 0, false)), rp([1], {
      fed: tp('DECREASE_STEP3', 'NONE', 6855, 6860, -5, 0, 0, null, 0, [pp(1, 'W4_STEP3', 5, 2, 0, 30)]),
      ny: tp('INCREASE', 'NONE', 3247, 3160, 87, 88, 0, null, -1, [pp(1, 'IT2104_LINE3', 87, 2, 44)]),
      nyc: na([1, 2]), yonkers: na([1, 2]),
      nj: tp('BALANCED', 'NONE', 0, 0, 0, 0, 0, null, 0, [pp(1, 'NONE', 0, 2)])
    }, pf(0, 0, 0, false))], []);
  r32('13', { year: 2026, filingStatus: 'joint', home: 'NJ', dependents: [{ age: 2 }, { age: 7 }], childcare: 8000, withholdingPlan: { extraShareA: 0 }, spouses: [
    { workState: 'NJ', salary: 90000, paystub: { frequency: 'biweekly', checksLeft: 3, payPerCheck: 3461.54, withheldToDate: { fed: 2900, nj: 1500 }, withheldPerCheck: { fed: 110, nj: 60 } } },
    { workState: 'NJ', salary: 25000, paystub: { frequency: 'weekly', checksLeft: 3, checksBeforeChange: 1, payPerCheck: 480.77, withheldToDate: { fed: 100, nj: 150 }, withheldPerCheck: { fed: 0, nj: 5 } } }] },
    [{ fed_total_tax: 2943, fed_addl_medicare_withheld: 0, nj_total_tax: 2883, nj_property_credit: 0, nj_eitc: 0, nj_ctc: 0, nj_care_credit: 420 }],
    [rp([0, 1], {
      fed: tp('OVER_WITHHELD', 'NONE', 2943, 3330, -387, 0, 0, null, -387, [pp(0, 'NONE', 0, 3), pp(1, 'NONE', 387, 2, 0, 0, 193)]),
      ny: na([0, 3], [1, 2]), nyc: na([0, 3], [1, 2]), yonkers: na([0, 3], [1, 2]),
      nj: tp('INCREASE', 'NONE', 2883, 1845, 1038, 1038, 0, null, 0, [pp(0, 'NONE', 0, 3), pp(1, 'NJW4_LINE5', 1038, 2, 519)])
    }, pf(0, 0, 378, true))], ['Spouse 2 extra withholding plus what is already withheld is more than each paycheck; an employer cannot withhold more than the pay, so pay the rest directly.']);
  for (const c of R32) {
    const r = E.computeTaxes(c.input);
    c.engine.forEach((exp, i) => pinEngine(`W4 research 32 case ${c.name} return ${i}`, r.returns ? r.returns[i].values : r.values, exp));
    checkPlan(`W4 research 32 case ${c.name}`, r.withholdingPlan, c.returns, c.warnings);
  }
  // ---- Draft ruling 1 (exact arithmetic): huge per-paycheck entries, single NJ home, NJ job, 2026, by hand from sections 7.2 to 8.
  // NJ: P = 150,000 + 5,000 x n cents. Pay 153,846 cents; PW12 since E_sum x 100 + W_sum > p.
  const huge = (n, fedToDate, fedPerCheck) => ({ year: 2026, filingStatus: 'single', home: 'NJ', spouses: [{ workState: 'NJ', salary: 80000,
    paystub: { frequency: 'weekly', checksLeft: n, payPerCheck: 1538.46, withheldToDate: { fed: fedToDate, nj: 1500 }, withheldPerCheck: { fed: fedPerCheck, nj: 50 } } }] });
  const hugeEngine = { fed_total_tax: 8776, fed_addl_medicare_withheld: 0, ny_tax: 0, nyc_tax: 0, yonkers_tax: 0, nj_total_tax: 2908,
    nj_property_credit: 0, nj_eitc: 0, nj_care_credit: 0, nj_ctc: 0 };
  const PW12_1 = 'Spouse 1 extra withholding plus what is already withheld is more than each paycheck; an employer cannot withhold more than the pay, so pay the rest directly.';
  {
    // 1e15 per check, n = m = 10, N = 52. P = 500,000 + 1e17 x 10 = 1,000,000,000,000,500,000 cents; projected = 10,000,000,000,005,000;
    // remaining = 8,776 - that = -9,999,999,999,996,224 = -X. Uncapped (X x 100 <= 1e18). step3 = floor(X x 52 / 10) = 51,999,999,999,980,364
    // (reported as Number of the exact value); applied = floor(step3 x 10 / 52) = 9,999,999,999,996,223; balance_after = -1.
    // NJ: P = 200,000 -> 2,000; remaining 908; e = ceil(908 / 10) = 91; extra_total 910; balance -2; penalty nj = min(2,327 - 2,000, 2,908 - 2,000 - 400 + 1) = 327.
    const t0 = Date.now();
    const r = E.computeTaxes(huge(10, 5000, 1e15));
    check('W4 ruling 1 per-check 1e15 finishes under 1 second', Date.now() - t0 < 1000, true);
    pinEngine('W4 ruling 1 per-check 1e15', r.values, hugeEngine);
    checkPlan('W4 ruling 1 per-check 1e15', r.withholdingPlan, [rp([0], {
      fed: tp('DECREASE_STEP3', 'NONE', 8776, 10000000000005000, -9999999999996224, 0, 0, null, -1,
        [pp(0, 'W4_STEP3', 9999999999996224, 10, 0, Number(BigInt('51999999999980364')))]),
      ny: na([0, 10]), nyc: na([0, 10]), yonkers: na([0, 10]),
      nj: tp('INCREASE', 'NONE', 2908, 2000, 908, 910, 0, null, -2, [pp(0, 'NJW4_LINE5', 908, 10, 91)])
    }, pf(0, 0, 327, true))], [PW12_1]);
  }
  {
    // 1e13 per check, n = m = 27. P = 116,600 + 1e15 x 27 = 27,000,000,000,116,600 cents (above 2^53); projected = 270,000,000,001,166;
    // remaining = -269,999,999,992,390. step3 = floor(X x 52 / 27) = 519,999,999,985,343; applied = floor(step3 x 27 / 52) = 269,999,999,992,389.
    // NJ: P = 285,000 -> 2,850; remaining 58; e = ceil(58 / 27) = 3; extra_total 81; balance -23; penalty nj 0 (paid 2,850 > 2,327).
    const r = E.computeTaxes(huge(27, 1166, 1e13));
    pinEngine('W4 ruling 1 per-check 1e13', r.values, hugeEngine);
    checkPlan('W4 ruling 1 per-check 1e13', r.withholdingPlan, [rp([0], {
      fed: tp('DECREASE_STEP3', 'NONE', 8776, 270000000001166, -269999999992390, 0, 0, null, -1,
        [pp(0, 'W4_STEP3', 269999999992390, 27, 0, 519999999985343)]),
      ny: na([0, 27]), nyc: na([0, 27]), yonkers: na([0, 27]),
      nj: tp('INCREASE', 'NONE', 2908, 2850, 58, 81, 0, null, -23, [pp(0, 'NJW4_LINE5', 58, 27, 3)])
    }, pf(0, 0, 0, true))], [PW12_1]);
  }
  // Research/32 case 8: the existing warnings are unchanged by the helper.
  check('W4 research 32 case 8 existing warning', E.computeTaxes(R32[7].input).warnings.includes(
    'Spouse 1 owes Additional Medicare Tax that the employer did not withhold (separate-return threshold $125,000).'), true);
}

// ============================================================ extra Social Security (docs/spec.md section 17)
// Expected values are the hand-worked numbers of spec 17.11, never engine output. Cases that state fed_total_tax,
// fed_withheld and Additional Medicare pin the balance terms through withheld.fed against the household's own tax.
{
  const assert = require('assert');
  function same(name, actual, expected) {
    try { assert.deepStrictEqual(actual, expected); check(name, 'same', 'same'); }
    catch (e) { check(name, JSON.stringify(actual), JSON.stringify(expected)); }
  }
  // Exact double comparison (the spec fixes the reported double, so no tolerance).
  const exact = (name, actual, expected) => check(name, Object.is(actual, expected) ? 'exact' : String(actual), Object.is(actual, expected) ? 'exact' : String(expected));
  const KEYS = ['fed_excess_ss_credit', 'fed_excess_ss_credit_a', 'fed_excess_ss_credit_b'];
  const W1 = t => `${t} Social Security withheld is not a number; left blank.`;
  const W2 = t => `${t} Social Security withheld was negative; set to 0.`;
  const W3 = (t, e, s) => `${t} Social Security withheld ($${e}) differs from the $${s} figured from the salary entered; check box 4 of each W-2.`;
  const W4 = (t, e, s) => `${t} Social Security withheld ($${e}) is more than the $${s} figured from the salary entered; the salary may leave out a job.`;
  const centsOf = x => Math.round(x * 100);

  // Spouse defaults (spec 17.11): works (NJ), salary 200,000, no pre-tax amounts, so S = M.
  const person = o => Object.assign({ workState: 'NJ', salary: 200000 }, o);
  function input(year, status, people, extra) {
    return Object.assign({ year, filingStatus: status, home: 'NJ', spouses: people.map(person) }, extra || {});
  }
  const strip = inp => {
    const c = JSON.parse(JSON.stringify(inp));
    c.spouses.forEach(s => { delete s.socialSecurityWithheld; });
    return c;
  };
  // The keys of X are those of X0 with the three credit keys right before fed_balance (spec 17.6 key order).
  const withKeys = keys => { const i = keys.indexOf('fed_balance'); return keys.slice(0, i).concat(KEYS, keys.slice(i)); };
  // Invariants 2, 3, 4, 5 (sum), 10 and the key order, on X against X0. Returns the added warnings.
  function invariants(name, x, x0, present) {
    const sets = [[x.values, x0.values, 'values']].concat((x.returns || []).map((r, i) => [r.values, x0.returns[i].values, `returns[${i}]`]));
    sets.forEach(([v, v0, where]) => {
      same(`${name} ${where} key order`, Object.keys(v), present ? withKeys(Object.keys(v0)) : Object.keys(v0));
      const a = Object.assign({}, v), b = Object.assign({}, v0);
      KEYS.concat('fed_balance').forEach(k => { delete a[k]; delete b[k]; });
      same(`${name} ${where} other keys unchanged`, a, b);
      const credit = present ? v.fed_excess_ss_credit : 0;
      check(`${name} ${where} exact shift`, centsOf(v.fed_balance), centsOf(v0.fed_balance) - centsOf(credit));
      if (present) check(`${name} ${where} credit = _a + _b`, centsOf(v.fed_excess_ss_credit), centsOf(v.fed_excess_ss_credit_a) + centsOf(v.fed_excess_ss_credit_b));
    });
    if (x.returns && present) {
      [...KEYS, 'fed_balance'].forEach(k => check(`${name} household ${k} = sum of returns`, centsOf(x.values[k]),
        centsOf(x.returns[0].values[k]) + centsOf(x.returns[1].values[k])));
    }
    same(`${name} filingStatus, home, pairChoice`, [x.filingStatus, x.home, x.detail.pairChoice], [x0.filingStatus, x0.home, x0.detail.pairChoice]);
    same(`${name} withholdingPlan`, x.withholdingPlan, x0.withholdingPlan);
    check(`${name} warnings keep X0's`, x0.warnings.every(w => x.warnings.includes(w)), true);
    const added = x.warnings.filter(w => !x0.warnings.includes(w));
    check(`${name} warnings only W1 to W4`, added.every(w => / Social Security withheld /.test(w)), true);
    return added;
  }
  // Runs X and X0; checks the credit keys (null = absent), the added warnings and every invariant.
  function ssCase(name, inp, credits, warnings) {
    const x = E.computeTaxes(inp), x0 = E.computeTaxes(strip(inp));
    const present = credits !== null;
    const added = invariants(name, x, x0, present);
    same(`${name} added warnings`, added.slice().sort(), (warnings || []).slice().sort());
    if (present) {
      exact(`${name} fed_excess_ss_credit`, x.values.fed_excess_ss_credit, credits[0]);
      exact(`${name} fed_excess_ss_credit_a`, x.values.fed_excess_ss_credit_a, credits[1]);
      exact(`${name} fed_excess_ss_credit_b`, x.values.fed_excess_ss_credit_b, credits[2]);
    } else {
      KEYS.forEach(k => check(`${name} no ${k}`, k in x.values, false));
    }
    return { x, x0 };
  }
  // Sets withheld.fed so fed_total_tax - fed_withheld - fed_addl_medicare_withheld = balance on each return.
  function pinBalance(inp, balances) {
    const base = E.computeTaxes(strip(inp));
    const vs = base.returns ? base.returns.map(r => r.values) : [base.values];
    const c = JSON.parse(JSON.stringify(inp));
    vs.forEach((v, r) => {
      const who = base.returns ? r : 0;
      c.spouses[who].withheld = { fed: v.fed_total_tax - v.fed_addl_medicare_withheld - balances[r] };
    });
    return c;
  }

  // ---- 17.4 year parameter: ssMaxTax = ssBase x 6.2% to the cent
  for (const [y, cents] of [[2025, 1091820], [2026, 1143900]]) {
    const PR = P[y].payroll;
    check(`SS params ${y} ssMaxTax = ssBase x 6.2%`, centsOf(PR.ssMaxTax), PR.ssBase * 62 / 10);
    check(`SS params ${y} ssMaxTax cents`, centsOf(PR.ssMaxTax), cents);
  }

  // ---- 17.11 cases 1 to 24
  ssCase('SS case 1', input(2025, 'single', [{ salary: 190000, socialSecurityWithheld: 11780.00 }]), [861.80, 861.80, 0]);
  ssCase('SS case 2', input(2026, 'single', [{ workState: 'NY', salary: 140000, socialSecurityWithheld: 8680.00 }]), [0, 0, 0]);
  ssCase('SS case 3', input(2026, 'single', [{ socialSecurityWithheld: 13299.00 }]), [1860, 1860, 0]);
  ssCase('SS case 4', input(2025, 'single', [{ salary: 185000, socialSecurityWithheld: 11470.00 }]), [551.80, 551.80, 0]);
  const c5 = input(2026, 'joint', [{ workState: 'NY', salary: 220000, socialSecurityWithheld: 13640.00 },
    { workState: 'NJ', salary: 60000, socialSecurityWithheld: 3720.00 }]);
  const r5 = ssCase('SS case 5', c5, [2201, 2201, 0]);
  ssCase('SS case 6', input(2025, 'single', [{ socialSecurityWithheld: 10918.20 }]), [0, 0, 0]);
  for (const [y, e] of [[2025, 10918.26], [2026, 11439.06]]) {
    const { x, x0 } = ssCase(`SS case 7 ${y}`, pinBalance(input(y, 'single', [{ socialSecurityWithheld: e }]), [300]), [0.06, 0.06, 0]);
    exact(`SS case 7 ${y} fed_balance before`, x0.values.fed_balance, 300);
    exact(`SS case 7 ${y} fed_balance after`, x.values.fed_balance, 299.94);
  }
  ssCase('SS case 8', input(2026, 'single', [{ workState: 'NY', salary: 190000, socialSecurityWithheld: 10500.00 }]), [0, 0, 0],
    ['Spouse 1 Social Security withheld ($10500.00) differs from the $11439.00 figured from the salary entered; check box 4 of each W-2.']);
  ssCase('SS case 9', input(2026, 'single', [{ socialSecurityWithheld: 11439.00 }]), [0, 0, 0]);
  ssCase('SS case 9 entered against the help text', input(2026, 'single', [{ socialSecurityWithheld: 11600.00 }]), [161, 161, 0]);
  ssCase('SS case 10', input(2025, 'single', [{ socialSecurityWithheld: 12918.20 }]), [2000, 2000, 0]);
  ssCase('SS case 10 entered raw', input(2025, 'single', [{ socialSecurityWithheld: 13000.00 }]), [2081.80, 2081.80, 0]);
  {
    const { x, x0 } = ssCase('SS case 11', pinBalance(input(2026, 'separate', [{ socialSecurityWithheld: 12000.00 }, { socialSecurityWithheld: 12439.00 }]),
      [-1000, 1500]), [1561, 561, 1000]);
    const r0 = x.returns[0].values, r1 = x.returns[1].values;
    same('SS case 11 returns[0]', [r0.fed_excess_ss_credit, r0.fed_excess_ss_credit_a, r0.fed_excess_ss_credit_b, r0.fed_balance], [561, 561, 0, -1561]);
    same('SS case 11 returns[1]', [r1.fed_excess_ss_credit, r1.fed_excess_ss_credit_a, r1.fed_excess_ss_credit_b, r1.fed_balance], [1000, 0, 1000, 500]);
    same('SS case 11 before', [x0.returns[0].values.fed_balance, x0.returns[1].values.fed_balance, x0.values.fed_balance], [-1000, 1500, 500]);
    exact('SS case 11 household fed_balance', x.values.fed_balance, -1061);
  }
  {
    const { x, x0 } = ssCase('SS case 12', pinBalance(input(2025, 'joint', [{ socialSecurityWithheld: 11780.00 }, { workState: 'none', salary: 0 }]), [-2000]),
      [861.80, 861.80, 0]);
    exact('SS case 12 fed_balance before', x0.values.fed_balance, -2000);
    exact('SS case 12 fed_balance after', x.values.fed_balance, -2861.80);
  }
  {
    const inp = pinBalance(input(2026, 'joint', [{ workState: 'NY', salary: 220000, socialSecurityWithheld: 13640.00 }, { workState: 'none', salary: 0 }]), [4820]);
    const { x, x0 } = ssCase('SS case 13', inp, [2201, 2201, 0]);
    check('SS case 13 Additional Medicare withheld', x.values.fed_addl_medicare_withheld, 180);
    exact('SS case 13 fed_balance before', x0.values.fed_balance, 4820);
    exact('SS case 13 fed_balance after', x.values.fed_balance, 2619);
    same('SS case 13 unchanged', ['total_tax', 'fed_total_tax', 'ss_a', 'payroll_total', 'take_home'].map(k => x.values[k]),
      ['total_tax', 'fed_total_tax', 'ss_a', 'payroll_total', 'take_home'].map(k => x0.values[k]));
  }
  {
    const { x, x0 } = ssCase('SS case 14', pinBalance(input(2026, 'single', [{ socialSecurityWithheld: 13299.00 }]), [1000]), [1860, 1860, 0]);
    exact('SS case 14 fed_balance before', x0.values.fed_balance, 1000);
    exact('SS case 14 fed_balance after', x.values.fed_balance, -860);
  }
  {
    const { x, x0 } = ssCase('SS case 15', input(2025, 'single', [{ salary: 185000, socialSecurityWithheld: 11470.00 }]), [551.80, 551.80, 0]);
    check('SS case 15 fed_withheld assumed, unchanged', x.values.fed_withheld, x0.values.fed_total_tax - x0.values.fed_addl_medicare_withheld);
    exact('SS case 15 fed_balance before', x0.values.fed_balance, 0);
    exact('SS case 15 fed_balance after', x.values.fed_balance, -551.80);
  }
  // Case 16: blank and cleaning.
  for (const blank of [undefined, null, '']) {
    for (const status of ['single', 'joint', 'separate']) {
      const inp = input(2026, status, [{ socialSecurityWithheld: blank }, { socialSecurityWithheld: blank }]);
      if (blank === undefined) inp.spouses.forEach(s => { delete s.socialSecurityWithheld; });
      same(`SS case 16a ${status} ${JSON.stringify(blank)} byte-identical`, JSON.stringify(E.computeTaxes(inp)), JSON.stringify(E.computeTaxes(strip(inp))));
    }
  }
  ssCase('SS case 16b', input(2026, 'single', [{ socialSecurityWithheld: 0 }]), [0, 0, 0]);
  ssCase('SS case 16c', input(2026, 'single', [{ socialSecurityWithheld: -50 }]), [0, 0, 0], [W2('Spouse 1')]);
  for (const bad of ['abc', ' ', '500', true, NaN, Infinity, [], {}]) {
    ssCase(`SS case 16d ${JSON.stringify(bad)}`, input(2026, 'single', [{ socialSecurityWithheld: bad }]), null, [W1('Spouse 1')]);
  }
  // Case 17: a one-person status never reads spouses[1].
  for (const status of ['single', 'hoh']) {
    for (const v of [20000, 'x', -5]) {
      const inp = input(2026, status, [{}, { socialSecurityWithheld: v }]);
      same(`SS case 17 ${status} ${v} byte-identical`, JSON.stringify(E.computeTaxes(inp)), JSON.stringify(E.computeTaxes(strip(inp))));
    }
  }
  // Case 18: the $1.00 tolerance of note S2 (S = 607,600 cents).
  const c18 = e => input(2025, 'single', [{ workState: 'NY', salary: 100000, healthPremiums: 2000, socialSecurityWithheld: e }]);
  ssCase('SS case 18a', c18(6077.00), [0, 0, 0]);
  ssCase('SS case 18b', c18(6077.01), [0, 0, 0], [W3('Spouse 1', '6077.01', '6076.00')]);
  ssCase('SS case 18c', c18(5580.00), [0, 0, 0], [W3('Spouse 1', '5580.00', '6076.00')]);
  {
    const { x, x0 } = ssCase('SS case 19', pinBalance(input(2026, 'single', [{ socialSecurityWithheld: 1e15 }]), [0]),
      [999999999988561, 999999999988561, 0]);
    exact('SS case 19 fed_balance before', x0.values.fed_balance, 0);
    exact('SS case 19 fed_balance after', x.values.fed_balance, -999999999988561);
  }
  ssCase('SS case 20', input(2025, 'single', [{ workState: 'NY', salary: 100000, socialSecurityWithheld: 11780.00 }]), [861.80, 861.80, 0],
    ['Spouse 1 Social Security withheld ($11780.00) is more than the $6200.00 figured from the salary entered; the salary may leave out a job.']);
  ssCase('SS case 21a', input(2026, 'single', [{ salary: 184500, socialSecurityWithheld: 13299.00 }]), [1860, 1860, 0]);
  ssCase('SS case 21b', input(2026, 'single', [{ salary: 250000, socialSecurityWithheld: 13299.00 }]), [1860, 1860, 0]);
  ssCase('SS case 22a', input(2025, 'single', [{ salary: 176083.87, socialSecurityWithheld: 11000.00 }]), [81.80, 81.80, 0]);
  ssCase('SS case 22b', input(2025, 'single', [{ salary: 176083.79, socialSecurityWithheld: 11000.00 }]), [81.80, 81.80, 0],
    [W4('Spouse 1', '11000.00', '10917.19')]);
  ssCase('SS case 23a', input(2026, 'single', [{ workState: 'none', salary: 0, socialSecurityWithheld: 12000.00 }]), [561, 561, 0],
    ['Spouse 1 Social Security withheld ($12000.00) is more than the $0.00 figured from the salary entered; the salary may leave out a job.']);
  ssCase('SS case 23b', input(2026, 'single', [{ workState: 'none', salary: 0, socialSecurityWithheld: 500.00 }]), [0, 0, 0],
    ['Spouse 1 Social Security withheld ($500.00) differs from the $0.00 figured from the salary entered; check box 4 of each W-2.']);
  {
    const { x, x0 } = ssCase('SS case 24', pinBalance(input(2026, 'separate', [{}, { socialSecurityWithheld: 12439.00 }]), [-1000, 1500]), [1000, 0, 1000]);
    const r0 = x.returns[0].values, r1 = x.returns[1].values;
    same('SS case 24 returns[0]', [r0.fed_excess_ss_credit, r0.fed_excess_ss_credit_a, r0.fed_excess_ss_credit_b, r0.fed_balance], [0, 0, 0, -1000]);
    same('SS case 24 returns[1]', [r1.fed_excess_ss_credit, r1.fed_excess_ss_credit_a, r1.fed_excess_ss_credit_b, r1.fed_balance], [1000, 0, 1000, 500]);
    exact('SS case 24 household fed_balance before', x0.values.fed_balance, 500);
    exact('SS case 24 household fed_balance after', x.values.fed_balance, -500);
  }

  // ---- 17.7 invariants on a sample of households
  // Invariant 5 per person and 12: Spouse 2 note while Spouse 1 gets a credit; never pooled.
  ssCase('SS joint both notes', input(2025, 'joint', [{ workState: 'NY', salary: 100000, socialSecurityWithheld: 11780.00 },
    { workState: 'NJ', salary: 50000, socialSecurityWithheld: 2000.00 }]), [861.80, 861.80, 0],
    [W4('Spouse 1', '11780.00', '6200.00'), W3('Spouse 2', '2000.00', '3100.00')]);
  ssCase('SS joint not pooled', input(2026, 'joint', [{ socialSecurityWithheld: 11000.00 }, { socialSecurityWithheld: 11000.00 }]), [0, 0, 0],
    [W3('Spouse 1', '11000.00', '11439.00'), W3('Spouse 2', '11000.00', '11439.00')]);
  ssCase('SS joint Spouse 2 only', input(2026, 'joint', [{}, { socialSecurityWithheld: 12439.00 }]), [1000, 0, 1000]);
  ssCase('SS separate Spouse 2 negative', input(2025, 'separate', [{}, { socialSecurityWithheld: -1 }]), [0, 0, 0], [W2('Spouse 2')]);
  ssCase('SS separate Spouse 1 not a number', input(2025, 'separate', [{ socialSecurityWithheld: 'x' }, {}]), null, [W1('Spouse 1')]);
  // Invariant 7: the credit keys do not depend on home or work state; invariant 6 at or below the maximum.
  for (const home of ['NJ', 'NY', 'NYC', 'Yonkers']) {
    for (const status of ['joint', 'single', 'hoh', 'separate']) {
      const ppl = [{ workState: 'NY', salary: 200000, socialSecurityWithheld: 13299.00 }, { workState: 'NJ', salary: 190000, socialSecurityWithheld: 11439.00 }];
      ssCase(`SS invariants ${home} ${status}`, input(2026, status, ppl, { home, dependents: status === 'hoh' ? [{ age: 5 }] : [] }),
        [1860, 1860, 0]);
      ssCase(`SS invariants ${home} ${status} at the maximum`, input(2026, status, [Object.assign({}, ppl[0], { socialSecurityWithheld: 11439.00 }), ppl[1]],
        { home, dependents: status === 'hoh' ? [{ age: 5 }] : [] }), [0, 0, 0]);
    }
  }
  // Invariant 8: joint swap exchanges _a and _b and leaves the household credit and balance identical.
  {
    const sw = Object.assign({}, c5, { spouses: [c5.spouses[1], c5.spouses[0]] });
    const a = r5.x.values, b = E.computeTaxes(sw).values;
    same('SS joint swap', [b.fed_excess_ss_credit, b.fed_excess_ss_credit_a, b.fed_excess_ss_credit_b, b.fed_balance, b.fed_total_tax],
      [a.fed_excess_ss_credit, a.fed_excess_ss_credit_b, a.fed_excess_ss_credit_a, a.fed_balance, a.fed_total_tax]);
  }
  // Donations: donation_savings unchanged (the rerun computes the credit too and it never enters total_tax).
  ssCase('SS donations rerun', input(2026, 'joint', [{ socialSecurityWithheld: 12500.55 }, {}], { donations: 5000, propertyTax: 12000, mortgageInterest: 20000 }),
    [1061.55, 1061.55, 0]);

  // ---- 17.8 helper stage, cases H1 to H3 (section 16.12 cases 3, 5, 8 with the credit)
  const pp = (spouse, line, share, checks, extra, step3, over) =>
    ({ spouse, line, share, checks, extra_per_check: extra || 0, step3_add: step3 || 0, over_per_check: over || 0 });
  const tp = (status, reason, tax, projected, remaining, extra, direct, due, balance, people) =>
    ({ status, reason, tax, projected_withheld: projected, remaining, extra_total: extra, direct_payment: direct,
       due_date: due, balance_after: balance, people });
  const na = (...ch) => tp('NOT_APPLICABLE', 'NONE', 0, 0, 0, 0, 0, null, 0, ch.map(([s, m]) => pp(s, 'NONE', 0, m)));
  const pf = (fed, ny, nj, provisional) => ({ fed, ny, nj, provisional });
  const rp = (people, plans, penalty) => Object.assign({ status: 'READY', people }, plans, { penalty_free: penalty });
  const stage = (year, filingStatus, home, people, returns) =>
    I.planWithholding({ year, filingStatus, home, returns,
      people: people.map(p => Object.assign({ workState: 'none', salary: 0, yonkersWorker: false }, p)) });
  const vals = o => Object.assign({ fed_total_tax: 0, fed_addl_medicare_withheld: 0, ny_tax: 0, nyc_tax: 0, yonkers_tax: 0,
    nj_total_tax: 0, nj_property_credit: 0, nj_eitc: 0, nj_care_credit: 0, nj_ctc: 0 }, o);
  const plan = (name, p, returns, warnings) => {
    same(`${name} returns`, p.returns, returns);
    same(`${name} warnings`, p.warnings, warnings);
  };
  // H1: F = 1,860; T = 7,140; remaining -3,260; step3_add 8,476.
  plan('SS H1', stage(2026, 'single', 'NJ', [{ workState: 'NJ', salary: 78000, paystub: { frequency: 'biweekly', checksLeft: 10, payPerCheck: 3000,
    withheldToDate: { fed: 6400, nj: 1500 }, withheldPerCheck: { fed: 400, nj: 60 } } }],
  [vals({ fed_total_tax: 9000, nj_total_tax: 2000, fed_excess_ss_credit: 1860 })]), [rp([0], {
    fed: tp('DECREASE_STEP3', 'NONE', 7140, 10400, -3260, 0, 0, null, 0, [pp(0, 'W4_STEP3', 3260, 10, 0, 8476)]),
    ny: na([0, 10]), nyc: na([0, 10]), yonkers: na([0, 10]),
    nj: tp('OVER_WITHHELD', 'NONE', 2000, 2100, -100, 0, 0, null, -100, [pp(0, 'NONE', 100, 10, 0, 0, 10)])
  }, pf(0, 0, 0, true))], []);
  // H2: C = 55,155 cents, F = 551 (55 cents dropped); remaining 2,049; e 342; penalty-free 849.
  plan('SS H2', stage(2026, 'joint', 'NJ', [
    { workState: 'NJ', salary: 144000, paystub: { frequency: 'semimonthly', checksLeft: 8, checksBeforeChange: 2, payPerCheck: 6000,
      withheldToDate: { fed: 7000.40, nj: 2200.00 }, withheldPerCheck: { fed: 300.00, nj: 90.00 } } }, {}],
  [vals({ fed_total_tax: 12000, nj_total_tax: 3000, fed_excess_ss_credit: 551.55 })]), [rp([0, 1], {
    fed: tp('INCREASE', 'NONE', 11449, 9400, 2049, 2052, 0, null, -3, [pp(0, 'W4_STEP4C', 2049, 6, 342), pp(1, 'NONE', 0, 0)]),
    ny: na([0, 6], [1, 0]), nyc: na([0, 6], [1, 0]), yonkers: na([0, 6], [1, 0]),
    nj: tp('INCREASE', 'NONE', 3000, 2920, 80, 84, 0, null, -4, [pp(0, 'NJW4_LINE5', 80, 6, 14), pp(1, 'NONE', 0, 0)])
  }, pf(849, 0, 0, true))], []);
  // H3: F = 3,000; fed BALANCED instead of pay directly; ny and nj unchanged.
  for (const withPerCheck of [true, false]) {
    const pc = o => (withPerCheck ? o : {});
    plan(`SS H3 per-check ${withPerCheck ? 'entered' : 'blank'}`, stage(2026, 'joint', 'NJ', [
      { workState: 'NY', salary: 130000, paystub: { frequency: 'biweekly', checksLeft: 0, payPerCheck: 5000,
        withheldToDate: { fed: 18000, ny: 6100 }, withheldPerCheck: pc({ fed: 600, ny: 250 }) } },
      { workState: 'NJ', salary: 48000, paystub: { frequency: 'monthly', checksLeft: 0, payPerCheck: 4000,
        withheldToDate: { fed: 9000, nj: 2000 }, withheldPerCheck: pc({ fed: 700, nj: 100 }) } }],
    [vals({ fed_total_tax: 30000, ny_tax: 6000, nj_total_tax: 2500, fed_excess_ss_credit: 3000 })]), [rp([0, 1], {
      fed: tp('BALANCED', 'NONE', 27000, 27000, 0, 0, 0, null, 0, [pp(0, 'NONE', 0, 0), pp(1, 'NONE', 0, 0)]),
      ny: tp('OVER_WITHHELD', 'TOO_LATE', 6000, 6100, -100, 0, 0, null, -100, [pp(0, 'NONE', 0, 0), pp(1, 'NONE', 0, 0)]),
      nyc: na([0, 0], [1, 0]), yonkers: na([0, 0], [1, 0]),
      nj: tp('PAY_DIRECTLY_TOO_LATE', 'TOO_LATE', 2500, 2000, 500, 0, 500, '2027-01-15', 0, [pp(0, 'NONE', 0, 0), pp(1, 'NONE', 0, 0)])
    }, pf(0, 0, 0, true))], []);
  }
  // Invariants 11 (helper changes only the fed plan and penalty_free.fed) and 16.11 invariant 9 (remaining = ceil of fed_balance).
  {
    const inp = { year: 2026, filingStatus: 'joint', home: 'NJ', spouses: [
      { workState: 'NY', salary: 119999.88, socialSecurityWithheld: 12000.55, paystub: { frequency: 'biweekly', checksLeft: 6, payPerCheck: 4615.38,
        withheldToDate: { fed: 7723.00, ny: 4743.60 }, withheldPerCheck: { fed: 386.15, ny: 237.18 } } },
      { workState: 'NY', salary: 79999.92, paystub: { frequency: 'semimonthly', checksLeft: 6, payPerCheck: 3333.33,
        withheldToDate: { fed: 3929.94, ny: 2794.86 }, withheldPerCheck: { fed: 218.33, ny: 155.27 } } }] };
    const x = E.computeTaxes(inp), x0 = E.computeTaxes(strip(inp));
    invariants('SS helper household', Object.assign({}, x, { withholdingPlan: x0.withholdingPlan }), x0, true);
    exact('SS helper household credit', x.values.fed_excess_ss_credit, 561.55);
    const p = x.withholdingPlan.returns[0], p0 = x0.withholdingPlan.returns[0];
    same('SS helper household non-federal plans', [p.ny, p.nyc, p.yonkers, p.nj, p.penalty_free.ny, p.penalty_free.nj],
      [p0.ny, p0.nyc, p0.yonkers, p0.nj, p0.penalty_free.ny, p0.penalty_free.nj]);
    same('SS helper household warnings', x.withholdingPlan.warnings, x0.withholdingPlan.warnings);
    // C = 1,200,055 - 1,143,900 = 56,155 cents: F = 561.
    check('SS helper household fed tax', p.fed.tax, x.values.fed_total_tax - x.values.fed_addl_medicare_withheld - 561);
    const balanceCents = 100 * (x.values.fed_total_tax - p.fed.projected_withheld - x.values.fed_addl_medicare_withheld) - 56155;
    check('SS helper household invariant 9', p.fed.remaining, Math.ceil(balanceCents / 100));
  }

  // ---- Ruling SS 14: a cent amount is reported as the double nearest c / 100, so huge entries stay finite.
  // Cents rule worked independently here: the shortest decimal string, half up to the cent, in BigInt.
  const bigCents = x => {
    const m = /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/.exec(String(x));
    const frac = m[3] || '', exp = (m[4] ? Number(m[4]) : 0) - frac.length + 2;
    let n = BigInt(m[2] + frac);
    if (exp >= 0) n *= 10n ** BigInt(exp);
    else { const d = 10n ** BigInt(-exp); n = (n + d / 2n) / d; }
    return m[1] ? -n : n;
  };
  const decimalOf = c => {
    const neg = c < 0n; let s = (neg ? -c : c).toString();
    s = s.padStart(3, '0');
    return (neg ? '-' : '') + s.slice(0, -2) + '.' + s.slice(-2);
  };
  const ruleSS14 = c => Number(decimalOf(c));
  for (const entry of [1e306, 1e307, 1.7976931348623157e308]) {
    for (const y of [2025, 2026]) {
      const M = bigCents(P[y].payroll.ssMaxTax);
      // Separate: Spouse 2 enters 13,299.00 so the household sum stays within the double range (one huge entry).
      const A = bigCents(entry) - M, B = bigCents(13299) - M;
      const cases = [['single', [{ socialSecurityWithheld: entry }], [A, 0n]],
        ['separate', [{ socialSecurityWithheld: entry }, { socialSecurityWithheld: 13299 }], [A, B]]];
      for (const [status, people, ab] of cases) {
        const name = `SS 14 ${status} ${y} entry ${entry}`;
        const inp = input(y, status, people), x = E.computeTaxes(inp), x0 = E.computeTaxes(strip(inp));
        const sets = [[x.values, x0.values, ab, 'household']]
          .concat((x.returns || []).map((r, i) => [r.values, x0.returns[i].values, i === 0 ? [A, 0n] : [0n, B], `returns[${i}]`]));
        check(`${name} every value finite`, Object.values(x.values).filter(v => typeof v === 'number').every(Number.isFinite), true);
        (x.returns || []).forEach((r, i) => check(`${name} returns[${i}] every value finite`,
          Object.values(r.values).filter(v => typeof v === 'number').every(Number.isFinite), true));
        for (const [v, v0, [a, b], where] of sets) {
          exact(`${name} ${where} credit`, v.fed_excess_ss_credit, ruleSS14(a + b));
          exact(`${name} ${where} credit_a`, v.fed_excess_ss_credit_a, ruleSS14(a));
          exact(`${name} ${where} credit_b`, v.fed_excess_ss_credit_b, ruleSS14(b));
          exact(`${name} ${where} fed_balance`, v.fed_balance, ruleSS14(bigCents(v0.fed_balance) - (a + b)));
        }
      }
    }
  }
  // Below 2^53 the new rule equals the old Number(c) / 100 (2,000 seeded cent amounts, both signs).
  {
    let seed = 20261214, bad = 0;
    const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const N = 2000;
    for (let k = 0; k < N; k++) {
      const digits = 1 + Math.floor(rnd() * 16);
      let c = BigInt(Math.floor(rnd() * 10 ** digits)) % (2n ** 53n);
      if (k % 2) c = -c;
      const old = Number(c) / 100;
      if (!Object.is(I.reportCents(c), old) || !Object.is(ruleSS14(c), old)) bad++;
    }
    check(`SS 14 sweep: ${N} cent amounts below 2^53 report as Number(c) / 100`, bad, 0);
  }

  // ---- Ruling SS 16: a sum beyond the largest double reports +/- Number.MAX_VALUE; never infinite, never throws.
  {
    const MAX = 1.7976931348623157e308, MAXC = BigInt(MAX) * 100n;
    const sat = c => { const r = ruleSS14(c); return Number.isFinite(r) ? r : (c < 0n ? -MAX : MAX); };
    const stub = { frequency: 'biweekly', checksLeft: 10, payPerCheck: 7000, withheldToDate: { fed: 20000, nj: 4000 }, withheldPerCheck: { fed: 1200, nj: 250 } };
    const allFinite = o => o === null || typeof o !== 'object' ? (typeof o !== 'number' || Number.isFinite(o)) : Object.values(o).every(allFinite);
    for (const y of [2025, 2026]) {
      const M = bigCents(P[y].payroll.ssMaxTax), A = bigCents(MAX) - M;
      const cases = [
        ['joint both max', input(y, 'joint', [{ socialSecurityWithheld: MAX }, { socialSecurityWithheld: MAX }]), [A, A], true],
        ['separate both max', input(y, 'separate', [{ socialSecurityWithheld: MAX }, { socialSecurityWithheld: MAX }]), [A, A], true],
        ['single max with federal withholding max', input(y, 'single', [{ socialSecurityWithheld: MAX, withheld: { fed: MAX } }]), [A, 0n], false]];
      for (const [label, inp, [a, b], sumOver] of cases) {
        const name = `SS 16 ${label} ${y}`;
        let x;
        try { x = E.computeTaxes(inp); } catch (e) { check(`${name} does not throw`, String(e), 'no error'); continue; }
        check(`${name} credit sum is beyond the largest double`, a + b > MAXC, sumOver);
        const sets = [[x.values, [a, b], 'household']]
          .concat((x.returns || []).map((r, i) => [r.values, i === 0 ? [a, 0n] : [0n, b], `returns[${i}]`]));
        for (const [v, [ca, cb], where] of sets) {
          check(`${name} ${where} every value finite`, allFinite(v), true);
          exact(`${name} ${where} credit`, v.fed_excess_ss_credit, sat(ca + cb));
          exact(`${name} ${where} credit_a`, v.fed_excess_ss_credit_a, sat(ca));
          exact(`${name} ${where} credit_b`, v.fed_excess_ss_credit_b, sat(cb));
          // Balance from exact cents of the three terms, so the expected value never passes through a double sum.
          const vs = where === 'household' && x.returns ? x.returns.map(r => r.values) : [v];
          const bal = vs.reduce((s, r) => s + bigCents(r.fed_total_tax) - bigCents(r.fed_withheld) - bigCents(r.fed_addl_medicare_withheld), 0n) - (ca + cb);
          exact(`${name} ${where} fed_balance`, v.fed_balance, sat(bal));
        }
        if (label !== 'single max with federal withholding max') exact(`${name} household credit saturates`, x.values.fed_excess_ss_credit, MAX);
        exact(`${name} household fed_balance saturates`, x.values.fed_balance, -MAX);
        // Withholding helper with pay stub entries on the same household.
        const withStub = JSON.parse(JSON.stringify(inp));
        withStub.spouses[0].paystub = stub;
        if (withStub.spouses[1]) withStub.spouses[1].paystub = stub;
        let wp;
        try { wp = E.computeTaxes(withStub).withholdingPlan; check(`${name} helper does not throw`, true, true); }
        catch (e) { check(`${name} helper does not throw`, String(e), 'no error'); continue; }
        check(`${name} helper plan present`, !!wp, true);
        check(`${name} helper every value finite`, allFinite(wp), true);
      }
    }
  }
}

// ============================================================ next-year plan and tax year 2027 (docs/spec.md section 18)
// Expected values are the hand-worked numbers of spec 18.10 and 18.14, never engine output.
{
  const assert = require('assert');
  const DUE27 = '2028-01-18';
  function same(name, actual, expected) {
    try { assert.deepStrictEqual(actual, expected); check(name, 'same', 'same'); }
    catch (e) { check(name, JSON.stringify(actual), JSON.stringify(expected)); }
  }
  const pp = (spouse, line, share, checks, extra, step3, over) =>
    ({ spouse, line, share, checks, extra_per_check: extra || 0, step3_add: step3 || 0, over_per_check: over || 0 });
  const tp = (status, reason, tax, projected, remaining, extra, direct, due, balance, people) =>
    ({ status, reason, tax, projected_withheld: projected, remaining, extra_total: extra, direct_payment: direct,
       due_date: due, balance_after: balance, people });
  const na = (...checks) => tp('NOT_APPLICABLE', 'NONE', 0, 0, 0, 0, 0, null, 0, checks.map(([s, m]) => pp(s, 'NONE', 0, m)));
  const pf = (fed, ny, nj) => ({ fed, ny, nj, provisional: true });
  const rp = (people, plans, penalty) => Object.assign({ status: 'READY', people }, plans, { penalty_free: penalty });
  function checkPlan(name, plan, returns, warnings) {
    if (!plan) { check(`${name} withholdingPlan present`, false, true); return; }
    check(`${name} return count`, plan.returns.length, returns.length);
    returns.forEach((r, i) => {
      for (const k of Object.keys(r)) same(`${name} return ${i} ${k}`, plan.returns[i][k], r[k]);
      same(`${name} return ${i} keys`, Object.keys(plan.returns[i]).sort(), Object.keys(r).sort());
    });
    same(`${name} warnings`, plan.warnings.slice().sort(), warnings.slice().sort());
  }
  // Spec 18.5: a next-year stub has checksLeft = N and every shown tax 0 to date.
  const stub = (frequency, N, payPerCheck, perCheck, toDate, before) => Object.assign(
    { frequency, checksLeft: N, payPerCheck, withheldToDate: toDate, withheldPerCheck: perCheck },
    before === undefined ? {} : { checksBeforeChange: before });
  // Section 5: payroll output keys are whole dollars; the spec's cents amounts are rounded half up once.
  const PAYROLL_KEY = /^(ss|medicare|ny_sdi|ny_pfl|nj_ui|nj_tdi|nj_fli)_[ab]$/;
  const dollars = x => Math.floor(x + 0.5 + 1e-9);
  const vals27 = (name, v, exp) => { for (const k of Object.keys(exp)) check(`${name} ${k}`, v[k], PAYROLL_KEY.test(k) ? dollars(exp[k]) : exp[k]); };
  // Group-level joint aliases (engine "Joint aliases at group level") add keys; compare only the keys a row names.
  const pick = (o, ks) => ks.reduce((a, k) => Object.assign(a, { [k]: o[k] }), {});
  const P27 = P[2027];

  // ---- 18.10: figures as the tables give them
  check('2027 year accepted', (() => { try { E.computeTaxes({ year: 2027 }); return 'ok'; } catch (e) { return e.message; } })(), 'ok');
  check('2027 year 2028 rejected', (() => { try { run(2028, {}); return 'no error'; } catch (e) { return e.message; } })(), 'year must be 2025, 2026 or 2027');
  same('2027 provisionalItems', P27.provisionalItems, [
    'Federal tax table: where it stops ($100,000 of taxable income)',
    'Federal limit on itemized deductions at the highest incomes: the worksheet rate (5.4%)',
    'Federal earned income credit table: the $50 steps',
    'Federal state and local tax deduction for married couples filing separately: how its limit is halved',
    'New York tax table: where it stops ($65,000 of taxable income) and how its rows are figured',
    'New York itemized deductions at higher incomes: the income limits and rates',
    'New York charitable gifts: the option to apply the federal 0.5% floor',
    'New York credit for tax paid to New Jersey: decimal places of the income share',
    'New York household credit',
    'New York City tax table: where it stops ($65,000 of taxable income) and its rows',
    'New York City school tax credit',
    'New York City earned income credit',
    'New York City child care credit table',
    'New York City income tax elimination credit: income limits, investment income limit and phase-out',
    'New York City household credit',
    'New Jersey tax table: where it stops ($100,000 of taxable income) and its $50 rows',
    'New Jersey decimal places: credit for tax paid to other states, and the nonresident income share',
    'New Jersey no-tax income limits, property tax deduction and credit amounts, and who can take the child tax credit',
    'Penalty-free amounts: the 2027 penalty forms are not published (New York 90% and $300 per tax, New Jersey 80% and $400)',
    'New York\'s last 2027 estimated payment date (no date is shown until it is published)',
    'Form W-4 for 2027 is a draft',
    'IT-2104-I instructions PDF for 2027 not published; the 2027 form and its web instructions are used',
    'New Jersey withholding tables for 2027 not published; the tables in use since October 1, 2020 are used',
    'Form W-4 for 2027, Step 3: the amounts per child and per other dependent and the income limit are from the draft form',
    'Form NJ-W4 wage chart for 2027 not published; the chart on the 1-21 form is used'
  ]);
  check('2025 has no provisionalItems', P[2025].provisionalItems, undefined);
  check('2026 has no provisionalItems', P[2026].provisionalItems, undefined);
  same('2027 withholding', P27.withholding, { periodsPerYear: { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 },
    maxChecksLeft: { weekly: 53, biweekly: 27, semimonthly: 24, monthly: 12 }, safeHarbourProvisional: true,
    fedSafeHarbourPercent: 90, fedNoPenaltyBelow: 1000, fedLastDueDate: DUE27, nySafeHarbourPercent: 90,
    nyNoPenaltyBelowPerTax: 300, nyLastDueDate: null, njSafeHarbourPercent: 80, njNoPenaltyBelow: 400, njLastDueDate: DUE27 });
  same('2027 payroll', P27.payroll, { ssRate: 0.062, ssBase: 192300, medicareRate: 0.0145, ssMaxTax: 11922.60,
    nyDblRate: 0.005, nyDblAnnualMax: 31.20, nyPflRate: 0.00452, nyPflMax: 451.81, njUiRate: 0.003825, njWfRate: 0.000425,
    njUiBase: 46400, njTdiRate: 0.0024, njFliRate: 0.0024, njTdiFliBase: 177100 });
  same('2027 limits, hsa, fsa', [P27.limits, P27.hsa, P27.healthFsaLimit],
    [{ k401: 25500, dcfsa: 7500 }, { selfOnly: 4500, family: 9000, catchUp: 1000 }, 3500]);
  same('2027 provisional flags', [P27.ny.provisional, P27.nyc.provisional, P27.yonkers.provisional], [true, true, true]);
  {
    const F = P27.fed, S = F.byStatus;
    same('2027 fed scalars', [F.tableLimit, F.ctcPerChild, F.actcMaxPerChild, F.ctcAgeLimit, F.odcPerDependent, F.ctcPhaseoutStep,
      F.ctcPhaseoutRate, F.actcEarnedFloor, F.actcEarnedRate, F.actcPartIIBThreshold, F.saltPhaseRate, F.charityPctLimit,
      F.charityFloorRate, F.itemizedLimitation.rate, F.dcfsaLimit, F.amt.phaseoutRate, F.amtRemovesItemizedLimitation, F.niitRate,
      F.addlMedicareRate, F.addlMedicareWithholdThreshold],
      [100000, 2300, 1800, 17, 500, 1000, 0.05, 2500, 0.15, 5400, 0.30, 0.60, 0.005, 0.054, 7500, 0.50, true, 0.038, 0.009, 200000]);
    same('2027 fed care', pick(F.care, ['expenseCap1', 'expenseCap2', 'childAgeLimit', 'basePoints', 's1Start', 's1Width', 's1MaxPoints']), { expenseCap1: 3000, expenseCap2: 6000, childAgeLimit: 13, basePoints: 50, s1Start: 15000, s1Width: 2000, s1MaxPoints: 15 });
    same('2027 fed eic', pick(F.eic, ['creditPct', 'phaseoutPct', 'maxCredit', 'earnedAmount', 'investmentLimit', 'band']), { creditPct: [0.0765, 0.34, 0.40, 0.45], phaseoutPct: [0.0765, 0.1598, 0.2106, 0.2106],
      maxCredit: [685, 4573, 7552, 8496], earnedAmount: [8960, 13450, 18880, 18880], investmentLimit: 12600, band: 50 });
    const ov = st => S[st].brackets.map(b => [b.over, b.base]);
    same('2027 brackets joint', ov('joint'), [[0, 0], [25600, 2560], [104050, 11974], [218250, 37098], [416650, 84714], [529100, 120698], [793650, 213290.50]]);
    same('2027 brackets single', ov('single'), [[0, 0], [12800, 1280], [52025, 5987], [109125, 18549], [208325, 42357], [264550, 60349], [661375, 199237.75]]);
    same('2027 brackets hoh', ov('hoh'), [[0, 0], [18250, 1825], [69650, 7993], [109100, 16672], [208300, 40480], [264550, 58480], [661350, 197360]]);
    same('2027 brackets separate', ov('separate'), [[0, 0], [12800, 1280], [52025, 5987], [109125, 18549], [208325, 42357], [264550, 60349], [396825, 106645.25]]);
    const tc = st => S[st].tcw.map(r => [r.upTo, r.rate, r.sub]);
    same('2027 tcw joint', tc('joint'), [[104050, 0.12, 512], [218250, 0.22, 10917], [416650, 0.24, 15282], [529100, 0.32, 48614], [793650, 0.35, 64487], [Infinity, 0.37, 80360]]);
    same('2027 tcw single', tc('single'), [[109125, 0.22, 5458.50], [208325, 0.24, 7641], [264550, 0.32, 24307], [661375, 0.35, 32243.50], [Infinity, 0.37, 45471]]);
    same('2027 tcw hoh', tc('hoh'), [[109100, 0.22, 7330], [208300, 0.24, 9512], [264550, 0.32, 26176], [661350, 0.35, 34112.50], [Infinity, 0.37, 47339.50]]);
    same('2027 tcw separate', tc('separate'), [[109125, 0.22, 5458.50], [208325, 0.24, 7641], [264550, 0.32, 24307], [396825, 0.35, 32243.50], [Infinity, 0.37, 40180]]);
    const sts = ['joint', 'single', 'hoh', 'separate'];
    const by = f => sts.map(st => f(S[st]));
    same('2027 fed stdDeduction', by(s => s.stdDeduction), [33200, 16600, 24925, 16600]);
    same('2027 fed ctcPhaseoutThreshold', by(s => s.ctcPhaseoutThreshold), [400000, 200000, 200000, 200000]);
    same('2027 fed salt', by(s => [s.saltCap, s.saltThreshold, s.saltFloor, s.saltHalveAfterWorksheet]),
      [[40804, 510050, 10000, false], [40804, 510050, 10000, false], [40804, 510050, 10000, false], [40804, 255025, 10000, true]]);
    same('2027 fed nonItemizerCharityMax', by(s => s.nonItemizerCharityMax), [2000, 1000, 1000, 1000]);
    same('2027 fed itemizedLimitation threshold', by(s => s.itemizedLimitation.threshold), [793650, 661375, 661350, 396825]);
    same('2027 fed care s2', by(s => s.care), [{ s2Start: 150000, s2Width: 4000, s2MaxPoints: 15 }, { s2Start: 75000, s2Width: 2000, s2MaxPoints: 15 },
      { s2Start: 75000, s2Width: 2000, s2MaxPoints: 15 }, { s2Start: 75000, s2Width: 2000, s2MaxPoints: 15 }]);
    same('2027 fed care flags', by(s => [s.careCreditAllowed, s.form2441Line5, s.form2441Line19, s.dcfsaExclusion, s.eicAllowed]),
      [[true, 'spouse', 'spouse', 7500, true], [true, 'own', 'own', 7500, true], [true, 'own', 'own', 7500, true], [false, 'own', 'otherSpouse', 3750, false]]);
    same('2027 fed eic phase-out joint', S.joint.eic, { phaseoutStart: [18730, 32170, 32170, 32170], phaseoutEnd: [27684, 60787, 68029, 72512] });
    for (const st of ['single', 'hoh', 'separate']) same(`2027 fed eic phase-out ${st}`, S[st].eic, { phaseoutStart: [11210, 24660, 24660, 24660], phaseoutEnd: [20164, 53277, 60519, 65002] });
    same('2027 fed amt', by(s => s.amt), [
      { exemption: 144700, phaseoutStart: 1031900, breakpoint: 252500, sub28: 5050, addBackZeroPoint: null },
      { exemption: 93000, phaseoutStart: 515950, breakpoint: 252500, sub28: 5050, addBackZeroPoint: null },
      { exemption: 93000, phaseoutStart: 515950, breakpoint: 252500, sub28: 5050, addBackZeroPoint: null },
      { exemption: 72350, phaseoutStart: 515950, breakpoint: 126250, sub28: 2525, addBackZeroPoint: 660650 }]);
    same('2027 fed qdcgt', by(s => [s.qdcgt.zeroMax, s.qdcgt.fifteenMax]), [[102100, 633600], [51050, 563200], [68350, 598400], [51050, 316800]]);
    same('2027 fed niit and addl medicare', by(s => [s.niitThreshold, s.addlMedicareThreshold]), [[250000, 250000], [200000, 200000], [200000, 200000], [125000, 125000]]);
  }
  {
    const N = P27.ny, S = N.byStatus, N26 = P[2026].ny;
    same('2027 ny scalars', [N.tableTiLimit, N.worksheetAgi, N.phaseInWidth, N.ws6Agi, N.ws6Rate, N.dependentExemption, N.eicRate,
      N.itemized.peaseRate, N.itemized.peaseMaxShare, N.giftsFollowFederalFloorOption, N.it112rDecimals],
      [65000, 107650, 50000, 25000000, 0.109, 1000, 0.30, 0.03, 0.80, true, 4]);
    same('2027 ny care as 2026', N.care, N26.care);
    same('2027 ny escc', [pick(N.escc, ['youngChild', 'youngMaxAge', 'olderChild', 'olderMaxAge', 'rate', 'agiStep']), S.joint.escc.threshold, S.single.escc.threshold, S.hoh.escc.threshold, S.separate.escc.threshold],
      [{ youngChild: 1000, youngMaxAge: 3, olderChild: 500, olderMaxAge: 16, rate: 0.0165, agiStep: 1000 }, 110000, 75000, 75000, 55000]);
    const sch = st => S[st].schedule.map(r => [r.over, r.base, r.rate]);
    const rates = [0.038, 0.043, 0.0505, 0.053, 0.058, 0.0685, 0.0965, 0.103, 0.109];
    const mk = (overs, bases) => overs.map((o, i) => [o, bases[i], rates[i]]);
    same('2027 ny schedule joint', sch('joint'), mk([0, 17150, 23600, 27900, 161550, 323200, 2155350, 5000000, 25000000], [0, 652, 929, 1146, 8229, 17605, 143107, 417616, 2477616]));
    const single = mk([0, 8500, 11700, 13900, 80650, 215400, 1077550, 5000000, 25000000], [0, 323, 461, 572, 4110, 11926, 70983, 449499, 2509499]);
    same('2027 ny schedule single', sch('single'), single);
    same('2027 ny schedule separate', sch('separate'), single);
    same('2027 ny schedule hoh', sch('hoh'), mk([0, 12800, 17650, 20900, 107650, 269300, 1616450, 5000000, 25000000], [0, 486, 695, 859, 5457, 14833, 107113, 433626, 2493626]));
    const sts = ['joint', 'single', 'hoh', 'separate'];
    same('2027 ny table flags', sts.map(st => [S[st].tableUsesPublishedBases, S[st].wsFirstNumber]), [[false, 1], [true, 7], [true, 12], [true, 7]]);
    same('2027 ny ws1', sts.map(st => S[st].ws1), [{ flatRate: 0.053, start: 107650, stop: 157650, tiMax: 161550 },
      { flatRate: 0.058, start: 107650, stop: 157650, tiMax: 215400 }, { flatRate: 0.058, start: 107650, stop: 157650, tiMax: 269300 },
      { flatRate: 0.058, start: 107650, stop: 157650, tiMax: 215400 }]);
    const wh = st => S[st].wsHigh.map(r => [r.tiOver, r.agiOver, r.rb, r.ib]);
    same('2027 ny wsHigh joint', wh('joint'), [[161550, 161550, 333, 808], [323200, 323200, 1141, 3393], [2155350, 2155350, 4534, 60350], [5000000, 5000000, 64884, 32500]]);
    const whS = [[215400, 215400, 568, 2261], [1077550, 1077550, 2829, 30172], [5000000, 5000000, 33001, 32500]];
    same('2027 ny wsHigh single', wh('single'), whS);
    same('2027 ny wsHigh separate', wh('separate'), whS);
    same('2027 ny wsHigh hoh', wh('hoh'), [[269300, 269300, 787, 2827], [1616450, 1616450, 3614, 45260], [5000000, 5000000, 48874, 32500]]);
    same('2027 ny stdDeduction', sts.map(st => S[st].stdDeduction), [16050, 8000, 11200, 8000]);
    for (const st of sts) {
      same(`2027 ny ${st} as 2026`, [S[st].householdCredit, S[st].householdSizePlus, S[st].householdCreditUsesBothSpouses, S[st].itemized,
        S[st].it216Allowed, S[st].it216Line7], [N26.byStatus[st].householdCredit, N26.byStatus[st].householdSizePlus,
        N26.byStatus[st].householdCreditUsesBothSpouses, N26.byStatus[st].itemized, N26.byStatus[st].it216Allowed, N26.byStatus[st].it216Line7]);
    }
  }
  {
    const C = P27.nyc, C26 = P[2026].nyc, strip = o => Object.assign({}, o, { byStatus: null, provisional: null });
    const groupOnly = o => { const out = {}; for (const k of ['tableLimit', 'tableFirstBands', 'tableBand', 'schoolFixedAgiMax', 'schoolRateLow',
      'schoolRateHigh', 'schoolRateMaxTi', 'schoolRateAgiMax', 'eicRampRate', 'eicRates', 'careChildAgeLimit', 'careTable',
      'elimInvestmentLimit', 'elimWidth']) out[k] = o[k]; return out; };
    same('2027 nyc group as 2026', groupOnly(strip(C)), groupOnly(strip(C26)));
    same('2027 nyc byStatus as 2026', C.byStatus, C26.byStatus);
    same('2027 yonkers', P27.yonkers, { surchargeRate: 0.1675, earningsRate: 0.005,
      exclusion: [{ upTo: 10000, amt: 3000 }, { upTo: 20000, amt: 2000 }, { upTo: 30000, amt: 1000 }], provisional: true });
    const J = P27.nj, J26 = P[2026].nj;
    same('2027 nj scalars', [J.tableLimit, J.tableBand, J.personalExemption, J.dependentExemption, J.collegeExemption, J.collegeAgeLimit,
      J.ctcMaxAge, J.eitcRate, J.cojDecimals, J.nrIncomePctDecimals], [100000, 50, 1000, 1500, 1000, 22, 5, 0.40, 7, 4]);
    same('2027 nj ctcTiers', J.ctcTiers, [{ upTo: 30000, amt: 1250 }, { upTo: 40000, amt: 1000 }, { upTo: 50000, amt: 750 },
      { upTo: 60000, amt: 500 }, { upTo: 80000, amt: 250 }]);
    same('2027 nj careTiers and byStatus as 2026', [J.careTiers, J.byStatus], [J26.careTiers, J26.byStatus]);
    same('2027 nj spouseExemption', ['joint', 'single', 'hoh', 'separate'].map(st => J.byStatus[st].spouseExemption), [true, false, false, false]);
  }

  // ---- 18.14 cases 1 to 9 (next-year households, as the page builds them in 18.4 and 18.5)
  const single = (home, sp, extra) => Object.assign({ year: 2027, filingStatus: 'single', home, spouses: [sp] }, extra || {});
  const c1sp = (perCheck, before) => ({ workState: 'NJ', salary: 78000,
    paystub: stub('biweekly', 26, 3000, perCheck, { fed: 0, nj: 0 }, before) });
  // Case 1
  {
    const r = E.computeTaxes(single('NJ', c1sp({ fed: 250, nj: 80 })));
    vals27('18.14 case 1', r.values, { fed_agi: 78000, fed_taxable_income: 61400, fed_amt: 0, fed_total_tax: 8055, nj_taxable_income: 77000,
      nj_total_tax: 2780, ss_a: 4836, medicare_a: 1131, nj_ui_a: 197.20, nj_tdi_a: 187.20, nj_fli_a: 187.20 });
    checkPlan('18.14 case 1', r.withholdingPlan, [rp([0], {
      fed: tp('INCREASE', 'NONE', 8055, 6500, 1555, 1560, 0, null, -5, [pp(0, 'W4_STEP4C', 1555, 26, 60)]),
      ny: na([0, 26]), nyc: na([0, 26]), yonkers: na([0, 26]),
      nj: tp('INCREASE', 'NONE', 2780, 2080, 700, 702, 0, null, -2, [pp(0, 'NJW4_LINE5', 700, 26, 27)])
    }, pf(556, 0, 144))], []);
  }
  // Case 2 (case 0's X'): Spouse 1's optional New Jersey is 0 to date and blank per paycheck.
  {
    const r = E.computeTaxes({ year: 2027, filingStatus: 'joint', home: 'NJ', dependents: [{ age: 9, student: false }, { age: 9, student: false }],
      spouses: [
        { workState: 'NY', salary: 104000, paystub: stub('biweekly', 26, 4000, { fed: 500, ny: 220 }, { fed: 0, ny: 0, nj: 0 }) },
        { workState: 'NJ', salary: 72000, paystub: stub('semimonthly', 24, 3000, { fed: 300, nj: 90 }, { fed: 0, nj: 0 }, 1) }] });
    vals27('18.14 case 2', r.values, { fed_agi: 176000, fed_taxable_income: 142800, fed_amt: 0, fed_total_tax: 15899,
      ny_taxable_income: 157950, ny_income_pct: 0.5909, ny_escc: 0, ny_tax: 4946, nj_taxable_income: 171000, nj_tax_before_credits: 6850,
      nj_coj_credit: 4048, nj_total_tax: 2802, ss_a: 6448, medicare_a: 1508, ny_sdi_a: 31.20, ny_pfl_a: 451.81,
      ss_b: 4464, medicare_b: 1044, nj_ui_b: 197.20, nj_tdi_b: 172.80, nj_fli_b: 172.80 });
    checkPlan('18.14 case 2', r.withholdingPlan, [rp([0, 1], {
      fed: tp('DECREASE_STEP3', 'NONE', 15899, 20200, -4301, 0, 0, null, -1, [pp(0, 'W4_STEP3', 2541, 26, 0, 2541), pp(1, 'W4_STEP3', 1760, 23, 0, 1836)]),
      ny: tp('OVER_WITHHELD', 'NONE', 4946, 5720, -774, 0, 0, null, -774, [pp(0, 'NONE', 774, 26, 0, 0, 29), pp(1, 'NONE', 0, 23)]),
      nyc: na([0, 26], [1, 23]), yonkers: na([0, 26], [1, 23]),
      nj: tp('INCREASE', 'NONE', 2802, 2160, 642, 644, 0, null, -2, [pp(0, 'NONE', 0, 26), pp(1, 'NJW4_LINE5', 642, 23, 28)])
    }, pf(0, 0, 82))], []);
  }
  // Case 3: separate, New York State home; extraShareA has no effect (16.11 invariant 12).
  for (const share of [undefined, 0.3]) {
    const r = E.computeTaxes(Object.assign({ year: 2027, filingStatus: 'separate', home: 'NY', spouses: [
      { workState: 'NY', salary: 72000, paystub: stub('monthly', 12, 6000, { fed: 500, ny: 300 }, { fed: 0, ny: 0 }) },
      { workState: 'NJ', salary: 78000, paystub: stub('weekly', 52, 1500, { fed: 150, nj: 40 }, { fed: 0, ny: 0, nj: 0 }, 2) }] },
      share === undefined ? {} : { withholdingPlan: { extraShareA: share } }));
    const nm = `18.14 case 3${share === undefined ? '' : ' share 0.3'}`;
    vals27(`${nm} A`, r.returns[0].values, { ny_taxable_income: 64000, ny_tax: 3229, fed_taxable_income: 55400, fed_total_tax: 6735,
      nj_total_tax: 0, ss_a: 4464, medicare_a: 1044, ny_sdi_a: 31.20, ny_pfl_a: 325.44, fed_itemizes: false });
    vals27(`${nm} B`, r.returns[1].values, { nj_taxable_income: 77000, nj_total_tax: 2780, nj_nr_income_pct: 1, ny_taxable_income: 70000,
      ny_resident_credit: 2780, ny_tax: 765, fed_taxable_income: 61400, fed_total_tax: 8055, ss_b: 4836, medicare_b: 1131,
      nj_ui_b: 197.20, nj_tdi_b: 187.20, nj_fli_b: 187.20, fed_itemizes: false });
    same(`${nm} pair choice`, r.detail.pairChoice, { federal: 'standard', ny: 'standard' });
    checkPlan(nm, r.withholdingPlan, [
      rp([0], { fed: tp('INCREASE', 'NONE', 6735, 6000, 735, 744, 0, null, -9, [pp(0, 'W4_STEP4C', 735, 12, 62)]),
        ny: tp('OVER_WITHHELD', 'NONE', 3229, 3600, -371, 0, 0, null, -371, [pp(0, 'NONE', 371, 12, 0, 0, 30)]),
        nyc: na([0, 12]), yonkers: na([0, 12]), nj: na([0, 12]) }, pf(0, 0, 0)),
      rp([1], { fed: tp('INCREASE', 'NONE', 8055, 7800, 255, 300, 0, null, -45, [pp(1, 'W4_STEP4C', 255, 50, 6)]),
        ny: tp('PAY_DIRECTLY_NO_LINE', 'OUT_OF_STATE_EMPLOYER', 765, 0, 765, 0, 765, null, 0, [pp(1, 'NONE', 0, 50)]),
        nyc: na([1, 50]), yonkers: na([1, 50]),
        nj: tp('INCREASE', 'NONE', 2780, 2080, 700, 700, 0, null, 0, [pp(1, 'NJW4_LINE5', 700, 50, 14)]) }, pf(0, 466, 144))], []);
  }
  // Case 4: single, New York City home.
  {
    const r = E.computeTaxes(single('NYC', { workState: 'NY', salary: 120000,
      paystub: stub('semimonthly', 24, 5000, { fed: 600, ny: 260, nyc: 180 }, { fed: 0, ny: 0, nyc: 0 }) }));
    vals27('18.14 case 4', r.values, { ny_taxable_income: 112000, ny_tax: 6069, nyc_tax_before_credits: 4216, nyc_school_credit: 312,
      nyc_tax: 3904, fed_taxable_income: 103400, fed_amt: 0, fed_total_tax: 17290, ss_a: 7440, medicare_a: 1740, ny_sdi_a: 31.20, ny_pfl_a: 451.81 });
    checkPlan('18.14 case 4', r.withholdingPlan, [rp([0], {
      fed: tp('INCREASE', 'NONE', 17290, 14400, 2890, 2904, 0, null, -14, [pp(0, 'W4_STEP4C', 2890, 24, 121)]),
      ny: tp('OVER_WITHHELD', 'NONE', 6069, 6240, -171, 0, 0, null, -171, [pp(0, 'NONE', 171, 24, 0, 0, 7)]),
      nyc: tp('OVER_WITHHELD', 'NONE', 3904, 4320, -416, 0, 0, null, -416, [pp(0, 'NONE', 416, 24, 0, 0, 17)]),
      yonkers: na([0, 24]), nj: na([0, 24])
    }, pf(1161, 0, 0))], []);
  }
  // Case 5 and 5b: nothing withheld on the latest paycheck; 5b with the federal box blank.
  for (const blankFed of [false, true]) {
    const perCheck = blankFed ? { ny: 0 } : { fed: 0, ny: 0 };
    const r = E.computeTaxes(single('NJ', { workState: 'NY', salary: 48000,
      paystub: stub('monthly', 12, 4000, perCheck, { fed: 0, ny: 0, nj: 0 }) }, { interest: 4000 }));
    const nm = blankFed ? '18.14 case 5b' : '18.14 case 5';
    vals27(nm, r.values, { fed_agi: 52000, fed_taxable_income: 35400, fed_total_tax: 3995, ny_taxable_income: 44000, ny_income_pct: 0.9231,
      ny_tax: 2002, nj_taxable_income: 51000, nj_tax_before_credits: 1327, nj_coj_credit: 1225, nj_total_tax: 102,
      ss_a: 2976, medicare_a: 696, ny_sdi_a: 31.20, ny_pfl_a: 216.96 });
    const plan = r.withholdingPlan.returns[0];
    const ny = tp('INCREASE', 'NONE', 2002, 0, 2002, 2004, 0, null, -2, [pp(0, 'IT2104_LINE3', 2002, 12, 167)]);
    const nj = tp('PAY_DIRECTLY_NO_LINE', 'OUT_OF_STATE_EMPLOYER', 102, 0, 102, 0, 102, DUE27, 0, [pp(0, 'NONE', 0, 12)]);
    if (!blankFed) {
      checkPlan(nm, r.withholdingPlan, [rp([0], {
        fed: tp('INCREASE', 'NONE', 3995, 0, 3995, 3996, 0, null, -1, [pp(0, 'W4_STEP4C', 3995, 12, 333)]),
        ny, nyc: na([0, 12]), yonkers: na([0, 12]), nj }, pf(2996, 1703, 0))], []);
    } else {
      check(`${nm} fed status`, plan.fed.status, 'MISSING_INPUT');
      same(`${nm} ny`, plan.ny, ny);
      same(`${nm} nj`, plan.nj, nj);
      same(`${nm} penalty_free`, plan.penalty_free, pf(null, 1703, 0));
      same(`${nm} warnings`, r.withholdingPlan.warnings, ['Spouse 1 federal withheld so far and withheld per paycheck are both needed.']);
    }
  }
  // Case 6: already taking out too much.
  {
    const r = E.computeTaxes(single('NJ', { workState: 'NJ', salary: 91000,
      paystub: stub('biweekly', 26, 3500, { fed: 500, nj: 160 }, { fed: 0, nj: 0 }) }));
    vals27('18.14 case 6', r.values, { fed_taxable_income: 74400, fed_total_tax: 10915, nj_taxable_income: 90000, nj_total_tax: 3608,
      ss_a: 5642, medicare_a: 1319.50, nj_ui_a: 197.20, nj_tdi_a: 218.40, nj_fli_a: 218.40 });
    checkPlan('18.14 case 6', r.withholdingPlan, [rp([0], {
      fed: tp('DECREASE_STEP3', 'NONE', 10915, 13000, -2085, 0, 0, null, 0, [pp(0, 'W4_STEP3', 2085, 26, 0, 2085)]),
      ny: na([0, 26]), nyc: na([0, 26]), yonkers: na([0, 26]),
      nj: tp('OVER_WITHHELD', 'NONE', 3608, 4160, -552, 0, 0, null, -552, [pp(0, 'NONE', 552, 26, 0, 0, 21)])
    }, pf(0, 0, 0))], []);
  }
  // Case 6b: capped, by the share choice.
  {
    const r = E.computeTaxes({ year: 2027, filingStatus: 'joint', home: 'NJ', withholdingPlan: { extraShareA: 1 }, spouses: [
      { workState: 'NJ', salary: 52000, paystub: stub('biweekly', 26, 2000, { fed: 20, nj: 40 }, { fed: 0, nj: 0 }) },
      { workState: 'NJ', salary: 104000, paystub: stub('biweekly', 26, 4000, { fed: 800, nj: 180 }, { fed: 0, nj: 0 }) }] });
    vals27('18.14 case 6b', r.values, { fed_taxable_income: 122800, fed_total_tax: 16099, nj_taxable_income: 154000, nj_total_tax: 5767,
      ss_a: 3224, medicare_a: 754, nj_ui_a: 197.20, nj_tdi_a: 124.80, nj_fli_a: 124.80,
      ss_b: 6448, medicare_b: 1508, nj_ui_b: 197.20, nj_tdi_b: 249.60, nj_fli_b: 249.60 });
    checkPlan('18.14 case 6b', r.withholdingPlan, [rp([0, 1], {
      fed: tp('DECREASE_STEP3_CAPPED', 'NONE', 16099, 21320, -5221, 0, 0, null, -4701, [pp(0, 'W4_STEP3', 5221, 26, 0, 520), pp(1, 'NONE', 0, 26)]),
      ny: na([0, 26], [1, 26]), nyc: na([0, 26], [1, 26]), yonkers: na([0, 26], [1, 26]),
      nj: tp('INCREASE', 'NONE', 5767, 5720, 47, 52, 0, null, -5, [pp(0, 'NJW4_LINE5', 47, 26, 2), pp(1, 'NONE', 0, 26)])
    }, pf(0, 0, 0))], []);
  }
  // Case 7: a year with 27 paydays; the plan counts N = 26.
  {
    const r = E.computeTaxes(single('NJ', c1sp({ fed: 300, nj: 70 })));
    checkPlan('18.14 case 7', r.withholdingPlan, [rp([0], {
      fed: tp('INCREASE', 'NONE', 8055, 7800, 255, 260, 0, null, -5, [pp(0, 'W4_STEP4C', 255, 26, 10)]),
      ny: na([0, 26]), nyc: na([0, 26]), yonkers: na([0, 26]),
      nj: tp('INCREASE', 'NONE', 2780, 1820, 960, 962, 0, null, -2, [pp(0, 'NJW4_LINE5', 960, 26, 37)])
    }, pf(0, 0, 404))], []);
  }
  // Case 8 and 8b: a person with no job; 8b adds a hand-made stub for that person (PW1).
  for (const handMade of [false, true]) {
    const sp2 = Object.assign({ workState: 'none', salary: 0 }, handMade ? { paystub: { frequency: 'weekly' } } : {});
    const r = E.computeTaxes({ year: 2027, filingStatus: 'joint', home: 'NJ', spouses: [
      { workState: 'NY', salary: 130000, paystub: stub('biweekly', 26, 5000, { fed: 500, ny: 250 }, { fed: 0, ny: 0, nj: 0 }) }, sp2] });
    const nm = handMade ? '18.14 case 8b' : '18.14 case 8';
    vals27(nm, r.values, { ny_taxable_income: 113950, ny_income_pct: 1, ny_tax: 5855, nj_taxable_income: 128000, nj_coj_credit: 4297,
      nj_total_tax: 0, fed_taxable_income: 96800, fed_total_tax: 11107, ss_a: 8060, medicare_a: 1885, ny_sdi_a: 31.20, ny_pfl_a: 451.81 });
    checkPlan(nm, r.withholdingPlan, [rp([0, 1], {
      fed: tp('DECREASE_STEP3', 'NONE', 11107, 13000, -1893, 0, 0, null, 0, [pp(0, 'W4_STEP3', 1893, 26, 0, 1893), pp(1, 'NONE', 0, 0)]),
      ny: tp('OVER_WITHHELD', 'NONE', 5855, 6500, -645, 0, 0, null, -645, [pp(0, 'NONE', 645, 26, 0, 0, 24), pp(1, 'NONE', 0, 0)]),
      nyc: na([0, 26], [1, 0]), yonkers: na([0, 26], [1, 0]),
      nj: tp('BALANCED', 'NONE', 0, 0, 0, 0, 0, null, 0, [pp(0, 'NONE', 0, 26), pp(1, 'NONE', 0, 0)])
    }, pf(0, 0, 0))], handMade ? ['Spouse 2 has no job; pay stub entries ignored.'] : []);
  }
  // Case 9 and 9b: every paycheck before the new form (box 26), and the box above N (30, clamped to 26 with PW5).
  for (const before of [26, 30]) {
    const r = E.computeTaxes(single('NJ', c1sp({ fed: 250, nj: 80 }, before)));
    checkPlan(`18.14 case 9 box ${before}`, r.withholdingPlan, [rp([0], {
      fed: tp('PAY_DIRECTLY_TOO_LATE', 'TOO_LATE', 8055, 6500, 1555, 0, 1555, DUE27, 0, [pp(0, 'NONE', 0, 0)]),
      ny: na([0, 0]), nyc: na([0, 0]), yonkers: na([0, 0]),
      nj: tp('PAY_DIRECTLY_TOO_LATE', 'TOO_LATE', 2780, 2080, 700, 0, 700, DUE27, 0, [pp(0, 'NONE', 0, 0)])
    }, pf(556, 0, 144))], before === 30 ? ['Spouse 1 paychecks before the change must be a whole number from 0 to paychecks left; set to 26.'] : []);
  }

  // ---- 18.14 plain 2027 returns R1 to R7 (no pay stub, no withholding)
  {
    const r1 = E.computeTaxes(single('NJ', { workState: 'NJ', salary: 68625 }));
    vals27('18.14 R1', r1.values, { fed_taxable_income: 52025, fed_total_tax: 5987, nj_taxable_income: 67625, nj_total_tax: 2244,
      ss_a: 4254.75, medicare_a: 995.06, nj_ui_a: 197.20, nj_tdi_a: 164.70, nj_fli_a: 164.70 });
    check('18.14 R1 no withholdingPlan', 'withholdingPlan' in r1, false);
    const r2 = E.computeTaxes({ year: 2027, filingStatus: 'joint', home: 'NJ', spouses: [{ workState: 'NJ', salary: 100000 }, { workState: 'NJ', salary: 37250 }] });
    vals27('18.14 R2', r2.values, { fed_taxable_income: 104050, fed_regular_tax: 11974, nj_taxable_income: 135250, nj_total_tax: 4698,
      ss_a: 6200, medicare_a: 1450, nj_ui_a: 197.20, nj_tdi_a: 240, nj_fli_a: 240,
      ss_b: 2309.50, medicare_b: 540.13, nj_ui_b: 158.31, nj_tdi_b: 89.40, nj_fli_b: 89.40 });
    const r3 = E.computeTaxes({ year: 2027, filingStatus: 'hoh', home: 'NY', spouses: [{ workState: 'NY', salary: 94575 }],
      dependents: [{ age: 9, student: false }, { age: 14, student: false }] });
    vals27('18.14 R3', r3.values, { fed_taxable_income: 69650, fed_regular_tax: 7999, fed_ctc_nonrefundable: 4600, fed_total_tax: 3399,
      ny_taxable_income: 81375, ny_escc: 686, ny_tax: 3378, ss_a: 5863.65, medicare_a: 1371.34, ny_sdi_a: 31.20, ny_pfl_a: 427.48 });
    const r4 = E.computeTaxes({ year: 2027, filingStatus: 'separate', home: 'NJ', spouses: [{ workState: 'NJ', salary: 413425 }, { workState: 'NJ', salary: 40000 }] });
    vals27('18.14 R4 A', r4.returns[0].values, { fed_taxable_income: 396825, fed_regular_tax: 106645, fed_amt: 0, fed_itemizes: false,
      fed_addl_medicare: 2596, fed_addl_medicare_withheld: 1921, fed_total_tax: 109241, nj_taxable_income: 412425, nj_total_tax: 24145,
      ss_a: 11922.60, medicare_a: 5994.66, nj_ui_a: 197.20, nj_tdi_a: 425.04, nj_fli_a: 425.04 });
    vals27('18.14 R4 B', r4.returns[1].values, { fed_taxable_income: 23400, fed_total_tax: 2555, fed_itemizes: false, nj_taxable_income: 39000,
      nj_total_tax: 683, ss_b: 2480, medicare_b: 580, nj_ui_b: 170, nj_tdi_b: 96, nj_fli_b: 96 });
    check('18.14 R4 pair choice federal', r4.detail.pairChoice.federal, 'standard');
    const r5 = E.computeTaxes(single('NJ', { workState: 'NJ', salary: 195000 }));
    vals27('18.14 R5', r5.values, { ss_a: 11922.60, medicare_a: 2827.50, nj_ui_a: 197.20, nj_tdi_a: 425.04, nj_fli_a: 425.04,
      fed_taxable_income: 178400, fed_amt: 0, fed_total_tax: 35175, nj_taxable_income: 194000, nj_total_tax: 10232 });
    const r6 = E.computeTaxes({ year: 2027, filingStatus: 'joint', home: 'NJ', mortgageInterest: 30000,
      spouses: [{ workState: 'NJ', salary: 330000 }, { workState: 'NJ', salary: 270000 }] });
    vals27('18.14 R6', r6.values, { nj_taxable_income: 598000, nj_total_tax: 36598, fed_salt_deduction: 13819, fed_itemized_total: 43819,
      fed_itemizes: true, fed_taxable_income: 556181, fed_regular_tax: 130176, fed_amt: 0, fed_addl_medicare: 3150,
      fed_addl_medicare_withheld: 1800, fed_total_tax: 133326, ss_a: 11922.60, ss_b: 11922.60, nj_ui_a: 197.20, nj_ui_b: 197.20,
      nj_tdi_a: 425.04, nj_tdi_b: 425.04, nj_fli_a: 425.04, nj_fli_b: 425.04, medicare_a: 4785, medicare_b: 3915 });
    const r7 = E.computeTaxes({ year: 2027, filingStatus: 'joint', home: 'NYC', spouses: [{ workState: 'NY', salary: 60000 }, { workState: 'NY', salary: 40000 }] });
    vals27('18.14 R7', r7.values, { fed_taxable_income: 66800, fed_total_tax: 7507, ny_taxable_income: 83950, ny_tax: 4117,
      nyc_tax_before_credits: 3033, nyc_school_credit: 304, nyc_tax: 2729, ss_a: 3720, medicare_a: 870, ny_sdi_a: 31.20, ny_pfl_a: 271.20,
      ss_b: 2480, medicare_b: 580, ny_sdi_b: 31.20, ny_pfl_b: 180.80 });
  }

  // ---- Ruling "Next year 23": the provisional notes name the tax year being computed
  {
    const has = (r, s) => r.warnings.includes(s);
    const nyc = E.computeTaxes({ year: 2027, filingStatus: 'single', home: 'NYC', spouses: [{ workState: 'NY', salary: 20000 }] });
    check('2027 provisional NYC names 2027', has(nyc, 'New York City 2027 tax is provisional: 2027 forms not yet published.'), true);
    check('2027 NYC no 2026 note', has(nyc, 'New York City 2026 tax is provisional: 2026 forms not yet published.'), false);
    check('2027 no NY State provisional on IT-201', nyc.warnings.some(w => w.startsWith('Provisional: NY ')), false);
    const yk = E.computeTaxes({ year: 2027, filingStatus: 'joint', home: 'Yonkers', spouses: [{ workState: 'NY', salary: 150000 }] });
    check('2027 provisional Yonkers names 2027', has(yk, 'Yonkers 2027 tax is provisional: 2027 forms not yet published.'), true);
    check('2027 Yonkers no 2026 note', has(yk, 'Yonkers 2026 tax is provisional: 2026 forms not yet published.'), false);
    const nj = E.computeTaxes({ year: 2027, filingStatus: 'single', home: 'NJ', spouses: [{ workState: 'NY', salary: 20000 }] });
    check('2027 NY State provisional on IT-203 names 2027', has(nj, 'Provisional: NY 2027 forms not yet published; NY 2027 computed from enacted law.'), true);
    check('2027 IT-203 no 2026 note', has(nj, 'Provisional: NY 2026 forms not yet published; NY 2026 computed from enacted law.'), false);
  }
}

// ============================================================ structural checks (contract)
{
  const r = run(2025, { spouses: [{ workState: 'NJ', salary: 100000 }] });
  checkVals('contract no NY worker', r, { ny_tax: 0, ny_federal_agi: 0, ny_income_pct: 0, nj_coj_credit: 0, nj_income_taxed_by_ny: 0 });
  const w = run(2025, { spouses: [{ workState: 'NY', salary: 100000, withheld: { fed: 9000, ny: null, nj: null } }, { workState: 'NJ', salary: 50000, withheld: { fed: null, ny: null, nj: 1000 } }] });
  check('contract withholding: one number -> nulls count 0 (fed)', w.values.fed_withheld, 9000);
  check('contract withholding: both null -> assumed (ny)', w.values.ny_balance, 0);
  check('contract withholding: nj sum', w.values.nj_withheld, 1000);
  check('contract total_tax identity', w.values.total_tax, w.values.fed_total_tax + w.values.payroll_total + w.values.ny_tax + w.values.nj_total_tax);
  check('contract income tagging', w.values.nj_income_taxed_by_ny, w.values.ny_source_wages_a);
  check('browser global', typeof globalThis.TaxEngine.computeTaxes, 'function');
}

// ============================================================ employer withholding per paycheck (spec 19.12)
{
  const fedP = I.fedPaycheck, nys = I.nysPaycheck, nyc = I.nycPaycheck, ykR = I.yonkersResidentPaycheck;
  const ykN = I.yonkersNonresidentPaycheck, nj = I.njPaycheck, njNY = I.njAtNewYorkEmployer;
  // 19.3 wage base example and spreading
  const wb = I.paycheckWithholdingWages(400000, 30000, 10000, 5000, 7500, 0);
  check('19.3 federal w', wb.fed, 347500);
  check('19.3 New York w', wb.ny, 347500);
  check('19.3 New Jersey w', wb.nj, 370000);
  check('19.3 401(k) 7,800 over 26', I.paycheckShare(780000, 26), 30000);
  check('19.3 HSA 1,000 over 26', I.paycheckShare(100000, 26), 3846);
  // 19.12.1 federal: (year, w, N, status, box, step3, step4a, step4b, step4c, roundToDollar)
  check('F1', fedP(2027, 230769, 26, 'single', false, 0, 0, 0, 0, false), 19046);
  check('F2', fedP(2027, 500000, 24, 'joint', false, 460000, 0, 0, 5000, false), 27100);
  check('F3', fedP(2027, 1500000, 12, 'joint', true, 0, 0, 1000000, 0, false), 243125);
  check('F4', fedP(2026, 30000, 52, 'hoh', false, 0, 0, 0, 0, false), 0);
  check('F5', fedP(2026, 100000, 52, 'hoh', true, 0, 200000, 0, 0, false), 10912);
  check('F6', fedP(2027, 4000000, 26, 'single', true, 0, 0, 0, 0, false), 1380744);
  check('F6 round to dollar', fedP(2027, 4000000, 26, 'single', true, 0, 0, 0, 0, true), 1380700);
  check('F7', fedP(2027, 100000, 26, 'single', false, 440000, 0, 0, 2000, false), 2000);
  check('F8', fedP(2026, 230769, 26, 'single', false, 0, 0, 0, 0, false), 19308);
  // 19.12.2 New York State: (year, w, N, status, allowances, line3, nyPercent)
  check('N1', nys(2027, 500000, 24, 'single', 1, 0, 10000).total, 25391);
  check('N1b', nys(2026, 500000, 24, 'single', 1, 0, 10000).total, 25850);
  const n2 = nys(2027, 300000, 26, 'married', 2, 1500, 10000);
  check('N2 base', n2.base, 13236);
  check('N2 total', n2.total, 14736);
  check('N3', nys(2027, 14000, 52, 'single', 0, 0, 10000).total, 0);
  check('N4', nys(2027, 400000, 26, 'single', 1, 0, 4000).total, 6132);
  check('N5', nys(2027, 4500000, 26, 'single', 0, 0, 10000).total, 467276);
  check('N6', nys(2026, 1250000, 12, 'single', 3, 0, 10000).total, 69265);
  check('N7', nys(2027, 4524795, 24, 'single', 1, 0, 10000).total, 469184);
  check('N8', nys(2027, 4175000, 26, 'single', 1, 0, 10000).total, 302886);
  check('N9', nys(2027, 4176720, 26, 'single', 1, 0, 10000).total, 433092);
  const n10 = nys(2026, 300000, 26, 'married', 2, 1500, 10000);
  check('N10 base', n10.base, 13498);
  check('N10 total', n10.total, 14998);
  // 19.12.3 New York City: (year, w, N, status, allowances, line4)
  check('C1', nyc(2027, 500000, 24, 'single', 1, 0).total, 18880);
  check('C2', nyc(2027, 5000000, 12, 'married', 3, 0).total, 206873);
  check('C3', nyc(2027, 15000, 26, 'single', 0, 0).total, 0);
  const c4 = nyc(2027, 120000, 52, 'married', 2, 1000);
  check('C4 base', c4.base, 3891);
  check('C4 total', c4.total, 4891);
  check('C5 2026', nyc(2026, 300000, 26, 'single', 0, 0).total, 10724);
  check('C5 2027', nyc(2027, 300000, 26, 'single', 0, 0).total, 10724);
  check('C6', nyc(2027, 10000000, 12, 'single', 0, 0).total, 420612);
  // 19.12.4 Yonkers resident: (year, w, N, status, allowances, line5)
  const y1 = ykR(2027, 500000, 24, 'single', 1, 0);
  check('Y1 stateBase', y1.stateBase, 25391);
  check('Y1', y1.total, 4253);
  const y2 = ykR(2027, 5000000, 12, 'married', 3, 0);
  check('Y2 stateBase', y2.stateBase, 362201);
  check('Y2', y2.total, 60669);
  const y3 = ykR(2027, 14000, 52, 'single', 0, 500);
  check('Y3 base', y3.base, 0);
  check('Y3', y3.total, 500);
  const y4 = ykR(2026, 300000, 26, 'single', 0, 0);
  check('Y4 stateBase', y4.stateBase, 14028);
  check('Y4', y4.total, 2350);
  const y4b = ykR(2027, 300000, 26, 'single', 0, 0);
  check('Y4b stateBase', y4b.stateBase, 13756);
  check('Y4b', y4b.total, 2304);
  check('Y5', ykR(2027, 4500000, 26, 'single', 0, 0).total, 78269);
  const y6 = ykR(2027, 250000, 26, 'married', 1, 750);
  check('Y6 stateBase (IT-2104 line 3 not in it)', y6.stateBase, 10790);
  check('Y6', y6.total, 2557);
  // 19.12.5 Yonkers nonresident: (w, N, yonkersPercent), the same in 2026 and 2027
  [2026, 2027].forEach(y => {
    check(`R1 ${y}`, ykN(7500, 52, 10000, y), 0);
    check(`R2 ${y}`, ykN(20000, 52, 10000, y), 81);
    check(`R3 ${y}`, ykN(40000, 24, 10000, y), 138);
    check(`R4 ${y}`, ykN(100000, 26, 10000, y), 481);
    check(`R5 ${y}`, ykN(1000000, 12, 10000, y), 5000);
    check(`R6 ${y}`, ykN(300000, 26, 5000, y), 750);
    check(`R7 ${y}`, ykN(15399, 26, 10000, y), 0);
    check(`R8 ${y}`, ykN(15400, 26, 10000, y), 20);
  });
  check('R2 year omitted', ykN(20000, 52, 10000), 81);
  // 19.12.6 New Jersey: (w, N, rate, allowances, line5), the same in 2026 and 2027
  [2026, 2027].forEach(y => {
    check(`J1 ${y}`, nj(230769, 26, 'A', 0, 0, y).total, 7795);
    check(`J2 ${y}`, nj(461538, 26, 'B', 2, 0, y).total, 15916);
    const j3 = nj(60000, 26, 'A', 16, 1000, y);
    check(`J3 base ${y}`, j3.base, 0);
    check(`J3 ${y}`, j3.total, 1000);
    check(`J4 ${y}`, nj(500000, 24, 'C', 1, 0, y).total, 19559);
    check(`J5 ${y}`, nj(800000, 12, 'D', 3, 0, y).total, 28818);
    const j6 = nj(150000, 52, 'E', 0, 2500, y);
    check(`J6 base ${y}`, j6.base, 5951);
    check(`J6 ${y}`, j6.total, 8451);
    check(`J7 ${y}`, nj(4000000, 26, 'B', 2, 0, y).total, 325342);
    check(`J8 ${y}`, nj(76900, 26, 'A', 0, 0, y).total, 1154);
    check(`J9 ${y}`, nj(76901, 26, 'A', 0, 0, y).total, 1200);
  });
  check('J1 year omitted', nj(230769, 26, 'A', 0, 0).total, 7795);
  // 19.12.7 New Jersey resident at a New York employer (2027, single, 0 allowances, Rate A, biweekly)
  const x1ny = nys(2027, 500000, 26, 'single', 0, 0, 10000), x1nj = nj(500000, 26, 'A', 0, 0, 2027);
  check('X1 nysBase', x1ny.base, 26585);
  check('X1 njBase', x1nj.base, 26105);
  check('X1', njNY(x1nj.base, x1ny.base, x1ny.total), 0);
  const x2ny = nys(2027, 826923, 26, 'single', 0, 0, 10000), x2nj = nj(826923, 26, 'A', 0, 0, 2027);
  check('X2 nysBase', x2ny.base, 48710);
  check('X2 njBase', x2nj.base, 48990);
  check('X2', njNY(x2nj.base, x2ny.base, x2ny.total), 280);
  const x3ny = nys(2027, 826923, 26, 'single', 0, 2000, 10000);
  check('X3 nysTotal', x3ny.total, 50710);
  check('X3', njNY(x2nj.base, x3ny.base, x3ny.total), 0);
}

// ============================================================ plan for next year, simple view (spec 20.11)
// Expected values are the hand-worked numbers of spec 20.11, never engine output.
{
  const same = (name, actual, expected) => check(name, JSON.stringify(actual), JSON.stringify(expected));
  const TAXES = ['fed', 'ny', 'nyc', 'yonkers', 'nj'];
  const stageY = (year, filingStatus, home, people, returns, withholdingPlan) =>
    I.planNextYear({ year, filingStatus, home, people, returns, withholdingPlan });
  const stage = (filingStatus, home, people, returns, withholdingPlan) => stageY(2027, filingStatus, home, people, returns, withholdingPlan);
  const person = (workState, salary, nextYear, extra) => Object.assign({ workState, salary, yonkersWorker: false, k401: 0,
    healthPremiums: 0, healthFsa: 0, hsa: 0, dcfsa: 0, nextYear }, extra || {});
  // tax(name, t, { key: value }) checks each named TaxNext key; fields(name, t, [ {FieldNext keys} ]) each person.
  const tax = (name, t, exp) => { for (const k of Object.keys(exp)) same(`${name} ${k}`, t[k], exp[k]); };
  const field = (name, t, i, exp) => { for (const k of Object.keys(exp)) same(`${name} person ${i} ${k}`, t.people[i][k], exp[k]); };
  const head = (name, plan, exp) => same(`${name} headline`, plan.headline, exp);
  // 20.4.3 (Simple plan 14): every row of a NOT_APPLICABLE tax shows paychecks 0, whatever Question 2 holds.
  const notApplicable = (name, ro, js) => js.forEach(j => {
    tax(`${name} ${j}`, ro[j], { status: 'NOT_APPLICABLE', route: 'NONE',
      exactBlockedBy: null, simpleBlockedBy: null, projected: null, balance: null, balanceAfter: null });
    same(`${name} ${j} rows`, ro[j].people.map(f => [f.line, f.share, f.paychecks, f.add, f.current, f.write]),
      ro[j].people.map(() => ['NONE', 0, 0, 0, null, null]));
  });
  const all = [];   // every plan, with how to rebuild it, for the invariants below
  const keep = (plan, args) => { all.push({ plan, args }); return plan; };
  const run20 = (fs, home, people, returns, wp) => keep(stage(fs, home, people, returns, wp), [fs, home, people, returns, wp, 2027]);
  const run20Y = (year, fs, home, people, returns, wp) => keep(stageY(year, fs, home, people, returns, wp), [fs, home, people, returns, wp, year]);

  // Case 1: simple route, increase.
  const c1ny = (extra) => Object.assign({ priorSalary: 78000, priorWithheld: { fed: 6500, nj: 2080 }, paychecks: 26 }, extra || {});
  const c1vals = [{ fed_total_tax: 8055, nj_total_tax: 2780 }];
  {
    const p = run20('single', 'NJ', [person('NJ', 78000, c1ny())], c1vals);
    const r = p.returns[0];
    tax('20 case 1 fed', r.fed, { status: 'INCREASE', route: 'SIMPLE', exactBlockedBy: 'FORMS_MISSING', exactBlockedSpouse: 0,
      simpleBlockedBy: null, tax: 8055, projected: 6500, balance: 1555, balanceAfter: -5, tolerance: 25, readingGap: 0 });
    field('20 case 1 fed', r.fed, 0, { line: 'W4_STEP4C', share: 1555, paychecks: 26, add: 60, current: null, write: null });
    tax('20 case 1 nj', r.nj, { status: 'INCREASE', route: 'SIMPLE', projected: 2080, balance: 700, balanceAfter: -2 });
    field('20 case 1 nj', r.nj, 0, { line: 'NJW4_LINE5', add: 27 });
    notApplicable('20 case 1', r, ['ny', 'nyc', 'yonkers']);
    head('20 case 1', p, { kind: 'OWE', owe: 2255, back: 0, after: 'EVEN', afterBack: 0 });
    same('20 case 1 persons', p.persons, [{ payChanged: false, paychecks: 26, tableN: 26 }, null]);
    same('20 case 1 warnings', p.warnings, []);
    // The whole household (18.14 case 1's X' with nextYear, no stub) gives the same plan.
    const h = E.computeTaxes({ year: 2027, filingStatus: 'single', home: 'NJ', spouses: [{ workState: 'NJ', salary: 78000, nextYear: c1ny() }] });
    same('20 case 1 household', h.nextYearPlan, p);
  }

  // Case 2: simple route, refund.
  {
    const p = run20('single', 'NJ', [person('NJ', 91000, { priorSalary: 91000, priorWithheld: { fed: 13000, nj: 4160 }, paychecks: 26 })],
      [{ fed_total_tax: 10915, nj_total_tax: 3608 }]);
    const r = p.returns[0];
    tax('20 case 2 fed', r.fed, { status: 'OVER_WITHHELD', reason: 'SIMPLE_VIEW', route: 'SIMPLE', balance: -2085, balanceAfter: -2085 });
    tax('20 case 2 nj', r.nj, { status: 'OVER_WITHHELD', reason: 'SIMPLE_VIEW', balance: -552, balanceAfter: -552 });
    field('20 case 2 fed', r.fed, 0, { line: 'NONE', add: 0, share: 0 });
    head('20 case 2', p, { kind: 'REFUND', owe: 0, back: 2637, after: 'REFUND', afterBack: 2637 });
  }

  // Case 3 and 3b: exact route, Form W-4 and IT-2104; New Jersey not taken out.
  const c3ny = (other, priorNj) => ({ priorSalary: 48000, priorWithheld: { fed: 3600, ny: 1900, nj: priorNj }, paychecks: 12,
    w4: { status: 'single' }, it2104: { status: 'single' }, otherStateTax: other });
  const c3vals = [{ fed_total_tax: 3995, ny_tax: 2002, nj_total_tax: 102 }];
  const c3fedNy = (name, r) => {
    tax(`${name} fed`, r.fed, { status: 'INCREASE', route: 'EXACT', exactBlockedBy: null, exactBlockedSpouse: null,
      projected: 3512, balance: 483, balanceAfter: -9, readingGap: 4, tolerance: 11 });
    field(`${name} fed`, r.fed, 0, { line: 'W4_STEP4C', share: 483, current: 0, write: 4100, add: 0 });
    tax(`${name} ny`, r.ny, { status: 'INCREASE', route: 'EXACT', projected: 1987, balance: 15, balanceAfter: -9, readingGap: 0 });
    field(`${name} ny`, r.ny, 0, { line: 'IT2104_LINE3', current: 0, write: 200 });
  };
  {
    const p = run20('single', 'NJ', [person('NY', 48000, c3ny('no', 0))], c3vals);
    const r = p.returns[0];
    c3fedNy('20 case 3', r);
    tax('20 case 3 nj', r.nj, { status: 'PAY_DIRECTLY', reason: 'OUT_OF_STATE_EMPLOYER', route: 'EXACT', projected: 0, balance: 102,
      directPayment: 102, dueDate: '2028-01-18', balanceAfter: 0 });
    head('20 case 3', p, { kind: 'OWE', owe: 600, back: 0, after: 'EVEN', afterBack: 0 });
    const h = E.computeTaxes({ year: 2027, filingStatus: 'single', home: 'NJ', interest: 4000,
      spouses: [{ workState: 'NY', salary: 48000, nextYear: c3ny('no', 0) }] });
    same('20 case 3 household', h.nextYearPlan, p);
    const b = run20('single', 'NJ', [person('NY', 48000, c3ny('yes', 60))], c3vals);
    c3fedNy('20 case 3b', b.returns[0]);
    tax('20 case 3b nj', b.returns[0].nj, { status: 'PAY_DIRECTLY', reason: 'OUT_OF_STATE_EMPLOYER', route: 'SIMPLE',
      exactBlockedBy: 'OTHER_STATE_TAX_TAKEN_OUT', exactBlockedSpouse: 0, simpleBlockedBy: null, projected: 60, balance: 42, directPayment: 42 });
  }

  // Case 4: exact route, decrease on Form W-4 and NJ-W4.
  const c6vals = [{ fed_total_tax: 10915, nj_total_tax: 3608 }];
  {
    const p = run20('single', 'NJ', [person('NJ', 91000, { priorSalary: 91000, paychecks: 26, w4: { status: 'single', step4c: 100 },
      njw4: { filingBox: 1, line5: 30 } })], c6vals);
    const r = p.returns[0];
    tax('20 case 4 fed', r.fed, { status: 'DECREASE', route: 'EXACT', projected: 13510, balance: -2595, balanceAfter: -21, tolerance: 25, readingGap: 11 });
    field('20 case 4 fed', r.fed, 0, { line: 'W4_STEP4C', share: 2595, current: 10000, write: 100 });
    tax('20 case 4 nj', r.nj, { status: 'DECREASE', route: 'EXACT', projected: 4837, balance: -1229, balanceAfter: -449 });
    field('20 case 4 nj', r.nj, 0, { line: 'NJW4_LINE5', current: 3000, write: 0 });
    head('20 case 4', p, { kind: 'REFUND', owe: 0, back: 3824, after: 'REFUND', afterBack: 449 });
    notApplicable('20 case 4', r, ['ny', 'nyc', 'yonkers']);
  }

  // Case 5: a raise with no forms.
  {
    const ny5 = (pc) => ({ priorSalary: 78000, priorWithheld: { fed: 6500, nj: 2080 }, paychecks: pc });
    const p = run20('single', 'NJ', [person('NJ', 91000, ny5(undefined))], c6vals);
    ['fed', 'nj'].forEach(j => tax(`20 case 5 ${j}`, p.returns[0][j], { status: 'NO_PLAN', route: 'NONE', exactBlockedBy: 'PAYCHECKS_MISSING',
      exactBlockedSpouse: 0, simpleBlockedBy: 'PAY_CHANGED', projected: null, balance: null, balanceAfter: null }));
    head('20 case 5', p, { kind: 'INCOMPLETE', owe: 0, back: 0, after: null, afterBack: 0 });
    same('20 case 5 persons', p.persons, [{ payChanged: true, paychecks: null, tableN: null }, null]);
    const q = run20('single', 'NJ', [person('NJ', 91000, ny5(26))], c6vals);
    ['fed', 'nj'].forEach(j => tax(`20 case 5 paychecks 26 ${j}`, q.returns[0][j], { status: 'NO_PLAN', exactBlockedBy: 'FORMS_MISSING',
      exactBlockedSpouse: 0, simpleBlockedBy: 'PAY_CHANGED' }));
  }

  // Case 6: the raise with forms.
  const c6ny = (w4) => ({ priorSalary: 78000, priorWithheld: { fed: 6500, nj: 2080 }, paychecks: 26, w4, njw4: { filingBox: 1 } });
  const c6check = (name, r) => {
    tax(`${name} nj`, r.nj, { status: 'OVER_WITHHELD', reason: 'NO_EXTRA_ON_FORM', route: 'EXACT', projected: 4057, balance: -449, balanceAfter: -449 });
  };
  {
    const p = run20('single', 'NJ', [person('NJ', 91000, c6ny({ status: 'single' }))], c6vals);
    const r = p.returns[0];
    tax('20 case 6 fed', r.fed, { status: 'INCREASE', route: 'EXACT', projected: 10910, balance: 5, balanceAfter: -21, readingGap: 11 });
    field('20 case 6 fed', r.fed, 0, { line: 'W4_STEP4C', current: 0, write: 100 });
    c6check('20 case 6', r);
    head('20 case 6', p, { kind: 'OWE', owe: 5, back: 449, after: 'REFUND', afterBack: 449 });
  }

  // Case 7: a pay cut.
  {
    const p = run20('single', 'NJ', [person('NJ', 68625, { priorSalary: 78000, priorWithheld: { fed: 6500, nj: 2080 }, paychecks: 26,
      w4: { status: 'single', step4c: 50 }, njw4: { filingBox: 1, rate: 'B' } })], [{ fed_total_tax: 5987, nj_total_tax: 2244 }]);
    const r = p.returns[0];
    tax('20 case 7 fed', r.fed, { status: 'DECREASE', route: 'EXACT', projected: 7280, balance: -1293, balanceAfter: -19, readingGap: 8 });
    field('20 case 7 fed', r.fed, 0, { current: 5000, write: 100 });
    tax('20 case 7 nj', r.nj, { status: 'INCREASE', route: 'EXACT', projected: 1413, balance: 831, balanceAfter: -1 });
    field('20 case 7 nj', r.nj, 0, { line: 'NJW4_LINE5', share: 831, current: 0, write: 3200 });
    head('20 case 7', p, { kind: 'OWE', owe: 831, back: 1293, after: 'EVEN', afterBack: 0 });
  }

  // Case 8: New York City, IT-2104 lines 3 and 4.
  {
    const p = run20('single', 'NYC', [person('NY', 120000, { priorSalary: 120000, paychecks: 24, w4: { status: 'single' },
      it2104: { status: 'single', line1: 1, line2: 1, line3: 20 } })], [{ fed_total_tax: 17290, ny_tax: 6069, nyc_tax: 3904 }]);
    const r = p.returns[0];
    tax('20 case 8 fed', r.fed, { status: 'INCREASE', projected: 17280, balance: 10, balanceAfter: -14, readingGap: 10 });
    field('20 case 8 fed', r.fed, 0, { write: 100 });
    tax('20 case 8 ny', r.ny, { status: 'DECREASE', projected: 6574, balance: -505, balanceAfter: -25, tolerance: 23 });
    field('20 case 8 ny', r.ny, 0, { line: 'IT2104_LINE3', current: 2000, write: 0 });
    tax('20 case 8 nyc', r.nyc, { status: 'OVER_WITHHELD', reason: 'NO_EXTRA_ON_FORM', projected: 4531, balance: -627 });
    head('20 case 8', p, { kind: 'OWE', owe: 10, back: 1132, after: 'REFUND', afterBack: 652 });
  }

  // Case 9: joint couple, both simple, split by pay.
  const c9vals = [{ fed_total_tax: 15899, ny_tax: 4946, nj_total_tax: 2802 }];
  {
    const p = run20('joint', 'NJ', [
      person('NY', 104000, { priorSalary: 104000, priorWithheld: { fed: 14000, ny: 5720, nj: 2160 }, paychecks: 26 }),
      person('NJ', 72000, { priorSalary: 72000, paychecks: 24 })], c9vals);
    const r = p.returns[0];
    tax('20 case 9 fed', r.fed, { status: 'INCREASE', route: 'SIMPLE', balance: 1899, balanceAfter: -37, tolerance: 48 });
    field('20 case 9 fed', r.fed, 0, { share: 1122, add: 44, line: 'W4_STEP4C' });
    field('20 case 9 fed', r.fed, 1, { share: 777, add: 33, line: 'W4_STEP4C' });
    tax('20 case 9 ny', r.ny, { status: 'OVER_WITHHELD', reason: 'SIMPLE_VIEW', balance: -774 });
    tax('20 case 9 nj', r.nj, { status: 'INCREASE', route: 'SIMPLE', balance: 642, balanceAfter: -6 });
    field('20 case 9 nj', r.nj, 0, { line: 'NONE', add: 0 });
    field('20 case 9 nj', r.nj, 1, { line: 'NJW4_LINE5', add: 27 });
    head('20 case 9', p, { kind: 'OWE', owe: 2541, back: 774, after: 'REFUND', afterBack: 774 });
    notApplicable('20 case 9', r, ['nyc', 'yonkers']);
  }

  // Case 10 and 10b: joint, one raise with forms, the other unchanged.
  const c10s1 = { priorSalary: 100000, priorWithheld: { fed: 14000, ny: 5720, nj: 2160 }, paychecks: 26,
    w4: { status: 'joint', step3: 4600 }, it2104: { status: 'married', line1: 2 }, otherStateTax: 'no' };
  const c10ny = (name, r) => {
    tax(`${name} ny`, r.ny, { status: 'INCREASE', route: 'EXACT', projected: 4886, balance: 60, balanceAfter: -18 });
    field(`${name} ny`, r.ny, 0, { line: 'IT2104_LINE3', write: 300 });
  };
  {
    const p = run20('joint', 'NJ', [person('NY', 104000, c10s1), person('NJ', 72000, { priorSalary: 72000, paychecks: 24 })], c9vals);
    const r = p.returns[0];
    tax('20 case 10 fed', r.fed, { status: 'NO_PLAN', exactBlockedBy: 'FORMS_MISSING', exactBlockedSpouse: 1, simpleBlockedBy: 'PAY_CHANGED' });
    c10ny('20 case 10', r);
    tax('20 case 10 nj', r.nj, { status: 'NO_PLAN', exactBlockedBy: 'FORMS_MISSING', exactBlockedSpouse: 1 });
    head('20 case 10', p, { kind: 'INCOMPLETE', owe: 0, back: 0, after: null, afterBack: 0 });
  }
  const c10bPeople = () => [person('NY', 104000, c10s1),
    person('NJ', 72000, { priorSalary: 72000, paychecks: 24, w4: { status: 'joint' }, njw4: { filingBox: 2, line4: 2 } })];
  {
    const p = run20('joint', 'NJ', c10bPeople(), c9vals);
    const r = p.returns[0];
    tax('20 case 10b fed', r.fed, { status: 'INCREASE', route: 'EXACT', projected: 7524, balance: 8375, balanceAfter: -23, readingGap: 12 });
    field('20 case 10b fed', r.fed, 0, { share: 4949, current: 0, write: 19100 });
    field('20 case 10b fed', r.fed, 1, { share: 3426, current: 0, write: 14300 });
    c10ny('20 case 10b', r);
    tax('20 case 10b nj', r.nj, { status: 'INCREASE', route: 'EXACT', projected: 1440, balance: 1362, balanceAfter: -6 });
    field('20 case 10b nj', r.nj, 1, { line: 'NJW4_LINE5', write: 5700 });
    head('20 case 10b', p, { kind: 'OWE', owe: 9797, back: 0, after: 'EVEN', afterBack: 0 });
    same('20 case 10b no large-extra warning', p.warnings, []);
  }

  // Case 11: married filing separately, one simple and one exact.
  {
    const p = run20('separate', 'NY', [
      person('NY', 72000, { priorSalary: 72000, priorWithheld: { fed: 6000, ny: 3600 }, paychecks: 12 }),
      person('NJ', 78000, { priorSalary: 78000, paychecks: 52, w4: { status: 'single' }, njw4: { filingBox: 3 }, otherStateTax: 'no' })],
      [{ fed_total_tax: 6735, ny_tax: 3229 }, { fed_total_tax: 8055, ny_tax: 765, nj_total_tax: 2780 }]);
    const [A, B] = p.returns;
    same('20 case 11 people', [A.people, B.people], [[0], [1]]);
    tax('20 case 11 A fed', A.fed, { status: 'INCREASE', route: 'SIMPLE', balance: 735, balanceAfter: -9 });
    field('20 case 11 A fed', A.fed, 0, { add: 62 });
    tax('20 case 11 A ny', A.ny, { status: 'OVER_WITHHELD', reason: 'SIMPLE_VIEW', balance: -371 });
    tax('20 case 11 B fed', B.fed, { status: 'INCREASE', route: 'EXACT', projected: 8050, balance: 5, balanceAfter: -47, tolerance: 51, readingGap: 11 });
    field('20 case 11 B fed', B.fed, 0, { spouse: 1, write: 100 });
    tax('20 case 11 B nj', B.nj, { status: 'OVER_WITHHELD', reason: 'NO_EXTRA_ON_FORM', route: 'EXACT', projected: 3141, balance: -361 });
    tax('20 case 11 B ny', B.ny, { status: 'PAY_DIRECTLY', reason: 'OUT_OF_STATE_EMPLOYER', balance: 765, directPayment: 765, dueDate: null, balanceAfter: 0 });
    head('20 case 11', p, { kind: 'OWE', owe: 1505, back: 732, after: 'REFUND', afterBack: 732 });
  }

  // Case 12: "Married, but withhold at higher single rate".
  {
    const p = run20('joint', 'NJ', [
      person('NY', 130000, { priorSalary: 130000, paychecks: 26, w4: { status: 'joint' }, it2104: { status: 'higherSingle' }, otherStateTax: 'no' }),
      person('none', 0, { priorSalary: 0 })], [{ fed_total_tax: 11107, ny_tax: 5855, nj_total_tax: 0 }]);
    const r = p.returns[0];
    tax('20 case 12 fed', r.fed, { status: 'INCREASE', route: 'EXACT', projected: 11102, balance: 5, readingGap: 3 });
    field('20 case 12 fed', r.fed, 0, { write: 100 });
    tax('20 case 12 ny', r.ny, { status: 'OVER_WITHHELD', reason: 'NO_EXTRA_ON_FORM', route: 'EXACT', projected: 6871, balance: -1016, readingGap: 42 });
    tax('20 case 12 nj', r.nj, { status: 'BALANCED', tax: 0, balanceAfter: 0 });
    head('20 case 12', p, { kind: 'OWE', owe: 5, back: 1016, after: 'REFUND', afterBack: 1016 });
    same('20 case 12 S19 sum of readingGap', TAXES.reduce((s, j) => s + r[j].readingGap, 0), 45);
  }

  // Case 13: 27 paychecks.
  {
    const s = run20('single', 'NJ', [person('NJ', 78000, c1ny({ paychecks: 27 }))], c1vals);
    tax('20 case 13 simple fed', s.returns[0].fed, { route: 'SIMPLE', balanceAfter: -11, tolerance: 26 });
    field('20 case 13 simple fed', s.returns[0].fed, 0, { add: 58, paychecks: 27 });
    tax('20 case 13 simple nj', s.returns[0].nj, { balanceAfter: -2 });
    field('20 case 13 simple nj', s.returns[0].nj, 0, { add: 26 });
    same('20 case 13 persons', s.persons[0], { payChanged: false, paychecks: 27, tableN: 26 });
    const x = run20('single', 'NJ', [person('NJ', 78000, c1ny({ paychecks: 27, w4: { status: 'single' }, njw4: { filingBox: 1 } }))], c1vals);
    tax('20 case 13 exact fed', x.returns[0].fed, { route: 'EXACT', projected: 7695, balance: 360, balanceAfter: -18, readingGap: 5 });
    field('20 case 13 exact fed', x.returns[0].fed, 0, { write: 1400 });
    tax('20 case 13 exact nj', x.returns[0].nj, { status: 'OVER_WITHHELD', reason: 'NO_EXTRA_ON_FORM', route: 'EXACT', projected: 3058, balance: -278 });
  }

  // Case 14: a count outside the four frequencies.
  {
    const p = run20('single', 'NJ', [person('NJ', 78000, c1ny({ paychecks: 10, w4: { status: 'single' } }))], c1vals);
    tax('20 case 14 fed', p.returns[0].fed, { route: 'SIMPLE', exactBlockedBy: 'PAYCHECKS_NOT_COVERED', exactBlockedSpouse: 0, balanceAfter: -5 });
    field('20 case 14 fed', p.returns[0].fed, 0, { add: 156 });
    tax('20 case 14 nj', p.returns[0].nj, { route: 'SIMPLE', exactBlockedBy: 'FORMS_MISSING', balanceAfter: 0 });
    field('20 case 14 nj', p.returns[0].nj, 0, { add: 70 });
    same('20 case 14 persons', p.persons[0], { payChanged: false, paychecks: 10, tableN: null });
  }

  // Case 15: statuses only.
  {
    const yk = (priorSalary) => run20('single', 'NJ', [person('NY', 20000, { priorSalary, priorWithheld: { yonkers: 100 }, paychecks: 26,
      it2104: { status: 'single' } }, { yonkersWorker: true })], [{ fed_total_tax: 1000, ny_tax: 500, yonkers_tax: 90 }]);
    tax('20 case 15a unchanged yonkers', yk(20000).returns[0].yonkers, { exactBlockedBy: 'YONKERS_LOW_PAY', exactBlockedSpouse: 0, route: 'SIMPLE' });
    tax('20 case 15a changed yonkers', yk(25000).returns[0].yonkers, { exactBlockedBy: 'YONKERS_LOW_PAY', simpleBlockedBy: 'PAY_CHANGED',
      status: 'NO_PLAN', route: 'NONE' });
    const b = run20('single', 'NJ', [person('NJ', 91000, c6ny({ status: 'single', step4c: 'abc' }))], c6vals);
    same('20 case 15b warnings', b.warnings, ['Spouse 1 next-year w4.step4c is not valid; that form is not used.']);
    tax('20 case 15b fed', b.returns[0].fed, { status: 'NO_PLAN', exactBlockedBy: 'FORM_ENTRY_INVALID', exactBlockedSpouse: 0 });
    c6check('20 case 15b', b.returns[0]);
    const c = run20('single', 'NJ', [person('NJ', 78000, c1ny({ priorWithheld: { fed: 6500 } }))], c1vals);
    tax('20 case 15c nj', c.returns[0].nj, { status: 'NO_PLAN', exactBlockedBy: 'FORMS_MISSING', simpleBlockedBy: 'PRIOR_WITHHELD_BLANK' });
    head('20 case 15c', c, { kind: 'INCOMPLETE', owe: 0, back: 0, after: null, afterBack: 0 });
    // 15d and NY1: no nextYear, no key, in every year.
    [2025, 2026, 2027].forEach(y => {
      const r = run(y, { spouses: [{ workState: 'NJ', salary: 78000 }] });
      check(`20 case 15d ${y} no nextYearPlan key`, 'nextYearPlan' in r, false);
    });
    check('20 stage not requested', stage('single', 'NJ', [person('NJ', 78000, undefined)], c1vals), null);
  }

  // Case 16: a federal cut to $0 where the dollar reading is the smaller (plan year 2026).
  {
    const p = run20Y(2026, 'single', 'NJ', [person('NJ', 17978.20, { priorSalary: 17978.20, paychecks: 26,
      w4: { status: 'single', step4c: 3.23 }, njw4: { filingBox: 1 } }, { dcfsa: 5000 })], [{ fed_total_tax: -502, nj_total_tax: 0 }]);
    const r = p.returns[0];
    tax('20 case 16 fed', r.fed, { status: 'DECREASE', reason: 'NONE', route: 'EXACT', exactBlockedBy: null, tax: -502, projected: 78,
      balance: -580, balanceAfter: -502, tolerance: 25, readingGap: 6 });
    field('20 case 16 fed', r.fed, 0, { line: 'W4_STEP4C', share: 580, paychecks: 26, add: 0, current: 323, write: 0 });
    same('20 case 16 fed readings with 3.23', [I.fedPaycheck(2026, 49916, 26, 'single', false, 0, 0, 0, 323, false),
      I.fedPaycheck(2026, 49916, 26, 'single', false, 0, 0, 0, 323, true)], [323, 300]);
    same('20 case 16 fed readings with 0', [I.fedPaycheck(2026, 49916, 26, 'single', false, 0, 0, 0, 0, false),
      I.fedPaycheck(2026, 49916, 26, 'single', false, 0, 0, 0, 0, true)], [0, 0]);
  }

  // Case 17: a federal cut to $0 of an amount with cents (NY6).
  const c17people = (step4c) => [person('NJ', 91000, { priorSalary: 91000, paychecks: 26, w4: { status: 'single', step2: true, step4c },
    njw4: { filingBox: 1, line5: 30 } })];
  {
    const p = run20('single', 'NJ', c17people(407.78), c6vals);
    const r = p.returns[0];
    tax('20 case 17 fed', r.fed, { status: 'DECREASE', reason: 'NONE', route: 'EXACT', tax: 10915, projected: 26624, balance: -15709,
      balanceAfter: -5101, tolerance: 25, readingGap: 6 });
    field('20 case 17 fed', r.fed, 0, { line: 'W4_STEP4C', share: 15709, paychecks: 26, current: 40778, write: 0 });
    tax('20 case 17 nj', r.nj, { status: 'DECREASE', route: 'EXACT', projected: 4837, balance: -1229, balanceAfter: -449 });
    field('20 case 17 nj', r.nj, 0, { line: 'NJW4_LINE5', current: 3000, write: 0 });
    notApplicable('20 case 17', r, ['ny', 'nyc', 'yonkers']);
    head('20 case 17', p, { kind: 'REFUND', owe: 0, back: 16938, after: 'REFUND', afterBack: 5550 });
    const again = stage('single', 'NJ', c17people(0), c6vals).returns[0].fed;
    tax('20 case 17 rerun with Step 4(c) 0', again, { route: 'EXACT', projected: 16016, balance: -5101 });
    same('20 case 17 fed readings', [40778, 0].map(c => [false, true].map(d => I.fedPaycheck(2027, 350000, 26, 'single', true, 0, 0, 0, c, d))),
      [[102422, 102400], [61644, 61600]]);
  }

  // Case 18 and 18b: a choice that is present but not a listed value.
  {
    const nw4 = 'Spouse 1 next-year w4.status is not valid; that form is not used.';
    const p = run20('single', 'NJ', [person('NJ', 78000, c1ny({ paychecks: 26, w4: { status: 'Single' } }))], c1vals);
    const r = p.returns[0];
    same('20 case 18 warnings', p.warnings, [nw4]);
    tax('20 case 18 fed', r.fed, { status: 'INCREASE', route: 'SIMPLE', exactBlockedBy: 'FORM_ENTRY_INVALID', exactBlockedSpouse: 0,
      simpleBlockedBy: null, tax: 8055, projected: 6500, balance: 1555, balanceAfter: -5, tolerance: 25, readingGap: 0 });
    field('20 case 18 fed', r.fed, 0, { line: 'W4_STEP4C', share: 1555, paychecks: 26, add: 60, current: null, write: null });
    tax('20 case 18 nj', r.nj, { status: 'INCREASE', route: 'SIMPLE', exactBlockedBy: 'FORMS_MISSING', exactBlockedSpouse: 0,
      projected: 2080, balance: 700, balanceAfter: -2 });
    field('20 case 18 nj', r.nj, 0, { line: 'NJW4_LINE5', add: 27 });
    notApplicable('20 case 18', r, ['ny', 'nyc', 'yonkers']);
    head('20 case 18', p, { kind: 'OWE', owe: 2255, back: 0, after: 'EVEN', afterBack: 0 });
    const b = run20('single', 'NJ', [person('NJ', 78000, c1ny({ paychecks: 10, w4: { status: 'Single' } }))], c1vals);
    same('20 case 18b warnings', b.warnings, [nw4]);
    tax('20 case 18b fed', b.returns[0].fed, { status: 'INCREASE', route: 'SIMPLE', exactBlockedBy: 'PAYCHECKS_NOT_COVERED',
      exactBlockedSpouse: 0, balanceAfter: -5 });
    field('20 case 18b fed', b.returns[0].fed, 0, { add: 156, paychecks: 10 });
    tax('20 case 18b nj', b.returns[0].nj, { route: 'SIMPLE', exactBlockedBy: 'FORMS_MISSING', exactBlockedSpouse: 0, balanceAfter: 0 });
    field('20 case 18b nj', b.returns[0].nj, 0, { add: 70 });
    notApplicable('20 case 18b', b.returns[0], ['ny', 'nyc', 'yonkers']);
  }

  // NY1, NY2: the plan never moves other outputs (whole households, every status).
  {
    const base = { year: 2027, home: 'NJ', interest: 4000, withholdingPlan: { extraShareA: 0.3 } };
    [['joint', [{ workState: 'NY', salary: 104000, withheld: { fed: 14000, ny: 5720, nj: 2160 } }, { workState: 'NJ', salary: 72000 }]],
     ['single', [{ workState: 'NY', salary: 48000 }]], ['separate', [{ workState: 'NY', salary: 72000 }, { workState: 'NJ', salary: 78000 }]]
    ].forEach(([fs, sps]) => {
      const without = E.computeTaxes(Object.assign({}, base, { filingStatus: fs, spouses: sps }));
      const withNy = E.computeTaxes(Object.assign({}, base, { filingStatus: fs,
        spouses: sps.map(s => Object.assign({}, s, { nextYear: { priorSalary: s.salary, paychecks: 26, w4: { status: 'single' } } })) }));
      check(`20 NY1 ${fs} no key`, 'nextYearPlan' in without, false);
      check(`20 NY2 ${fs} has key`, 'nextYearPlan' in withNy, true);
      const rest = Object.assign({}, withNy); delete rest.nextYearPlan;
      same(`20 NY2 ${fs} other outputs identical`, rest, without);
    });
  }

  // NY3 to NY7, NY9 on every plan above; NY6 reruns the stage with each line set to `write`.
  const LINE = { fed: ['w4', 'step4c'], ny: ['it2104', 'line3'], nyc: ['it2104', 'line4'], yonkers: ['it2104', 'line5'], nj: ['njw4', 'line5'] };
  all.forEach(({ plan, args }, n) => {
    plan.returns.forEach((ro, r) => TAXES.forEach(j => {
      const t = ro[j], nm = `20 invariant plan ${n} return ${r} ${j}`;
      if (t.route === 'SIMPLE') check(`${nm} NY3 simple only when exact blocked`, t.exactBlockedBy !== null, true);
      if (t.route === 'EXACT') check(`${nm} NY3 exact has no code`, t.exactBlockedBy, null);
      if (t.status === 'INCREASE') {
        check(`${nm} NY4 bound`, -t.tolerance <= t.balanceAfter && t.balanceAfter <= 0, true);
        check(`${nm} NY4 shares`, t.people.reduce((s, f) => s + f.share, 0), t.balance);
      }
      if (t.status === 'DECREASE') {
        check(`${nm} NY5 bound`, t.balance < t.balanceAfter && t.balanceAfter <= 0, true);
        check(`${nm} NY5 some field`, t.people.some(f => f.write !== null), true);
        t.people.forEach(f => { if (f.write !== null) check(`${nm} NY5 write`, f.write >= 0 && f.write < f.current, true); });
      }
      if (t.status === 'OVER_WITHHELD') check(`${nm} OVER_WITHHELD balanceAfter`, t.balanceAfter, t.balance);
      if (t.route === 'SIMPLE') {
        const first = args[2][ro.people[0]].nextYear.priorWithheld[j];
        check(`${nm} NY9`, t.projected, Math.floor(Math.round(first * 100) / 100 + 0.5));
      }
      if (t.route === 'EXACT' && (t.status === 'INCREASE' || t.status === 'DECREASE')) {
        const people = JSON.parse(JSON.stringify(args[2]));
        t.people.forEach(f => {
          if (f.write === null) return;
          const ny = people[f.spouse].nextYear, [g, k] = LINE[j];
          ny[g] = Object.assign({}, ny[g], { [k]: f.write / 100 });
        });
        const again = stageY(args[5], args[0], args[1], people, args[3], args[4]).returns[r][j];
        check(`${nm} NY6 balance`, again.balance, t.balanceAfter);
        check(`${nm} NY6 route`, again.route, 'EXACT');
        check(`${nm} NY6 tax`, again.tax, t.tax);
      }
    }));
  });

  // NY7: exact projection from section 19 directly (case 10b federal: Spouse 1 dollar reading, Spouse 2 cent reading).
  {
    const s1 = Math.min(I.fedPaycheck(2027, 400000, 26, 'joint', false, 460000, 0, 0, 0, false), I.fedPaycheck(2027, 400000, 26, 'joint', false, 460000, 0, 0, 0, true));
    const s2 = Math.min(I.fedPaycheck(2027, 300000, 24, 'joint', false, 0, 0, 0, 0, false), I.fedPaycheck(2027, 300000, 24, 'joint', false, 0, 0, 0, 0, true));
    check('20 NY7 case 10b fed readings', JSON.stringify([s1, s2]), JSON.stringify([13000, 17267]));
    check('20 NY7 case 10b fed projected', Math.floor((s1 * 26 + s2 * 24 + 50) / 100), 7524);
  }

  // NY8: joint swap (case 10b with the people swapped and the share 0.3 against 0.7).
  {
    const swap = (p) => [p[1], p[0]];
    const a = stage('joint', 'NJ', c10bPeople(), c9vals, { extraShareA: 0.3 });
    const b = stage('joint', 'NJ', swap(c10bPeople()), c9vals, { extraShareA: 0.7 });
    TAXES.forEach(j => {
      const strip = (t) => { const o = Object.assign({}, t); delete o.people; delete o.exactBlockedSpouse; return o; };
      same(`20 NY8 ${j} tax level`, strip(b.returns[0][j]), strip(a.returns[0][j]));
      const num = (f) => [f.line, f.share, f.paychecks, f.add, f.current, f.write];
      same(`20 NY8 ${j} fields swap`, b.returns[0][j].people.map(num), swap(a.returns[0][j].people.map(num)));
    });
    same('20 NY8 headline', b.headline, a.headline);
    same('20 NY8 persons swap', b.persons, swap(a.persons));
  }

  // 20.4.1 cleaning warnings NW1 to NW5 (exact strings), and 20.7 parameters.
  {
    const p = stage('joint', 'NJ', [
      person('NY', 50000, { priorSalary: 'x', priorWithheld: { fed: -5 }, paychecks: 2.5, it2104: { nyPercent: 101 } }),
      person('NJ', 50000, { njw4: { rate: 'F' }, w4: { step2: 'yes' } })], c9vals, { extraShareA: 2 });
    same('20 NW1 to NW5', p.warnings, ['Spouse 1 next-year priorSalary is not a number; left blank.',
      'Spouse 1 next-year priorWithheld.fed was negative; set to 0.',
      'Spouse 1 next-year paychecks must be a whole number from 1 to 366; left blank.',
      'Spouse 1 next-year it2104.nyPercent is not valid; that form is not used.',
      'Spouse 2 next-year w4.step2 is not valid; that form is not used.',
      'Spouse 2 next-year njw4.rate is not valid; that form is not used.',
      'withholdingPlan.extraShareA must be between 0 and 1; set to 1.']);
    check('20.7 samePayTakesOutLess 2027', P[2027].paycheck.samePayTakesOutLess, true);
    check('20.7 samePayTakesOutLess 2026', P[2026].paycheck.samePayTakesOutLess, null);
    // 21.3.2 (New forms 16): Form W-4 Step 3 as each edition prints it, in cents (research/37 Q2 page 1 for 2026, Q1 page 2 for the 2027 draft).
    const STEP3_LIMIT = { joint: 40000000, single: 20000000, hoh: 20000000, separate: 20000000 };
    same('21.3.2 w4Step3 2026', P[2026].paycheck.fed.w4Step3, { perChild: 220000, perOtherDependent: 50000, childAgeLimit: 17, incomeLimit: STEP3_LIMIT });
    same('21.3.2 w4Step3 2027', P[2027].paycheck.fed.w4Step3, { perChild: 230000, perOtherDependent: 50000, childAgeLimit: 17, incomeLimit: STEP3_LIMIT });
    check('21.3.2 no w4Step3 for 2025 (no paycheck group)', P[2025].paycheck, undefined);
    check('21.3.2 the two years do not share one object', P[2026].paycheck.fed.w4Step3 === P[2027].paycheck.fed.w4Step3, false);
    // Data only: no output reads it. The same household gives the same result with the group removed.
    {
      const hh = { year: 2027, filingStatus: 'joint', spouses: [{ salary: 104000, workState: 'NJ', nextYear: { paychecks: 26, w4: { status: 'joint', step3: 4600 } } },
        { salary: 72000, workState: 'NJ', nextYear: { paychecks: 24, w4: { status: 'joint' } } }], dependents: [{ age: 9 }, { age: 9 }] };
      const withGroup = JSON.stringify(E.computeTaxes(JSON.parse(JSON.stringify(hh))));
      const saved = P[2027].paycheck.fed.w4Step3; delete P[2027].paycheck.fed.w4Step3;
      try { check('21.3.2 no function reads w4Step3', JSON.stringify(E.computeTaxes(JSON.parse(JSON.stringify(hh)))), withGroup); }
      finally { P[2027].paycheck.fed.w4Step3 = saved; }
    }
    // 21.3.5 (State allowances 6): the IT-2104 worksheet figures (research/39 H2 for 2027, H3 page 4 for 2026) and the NJ-W4 wage
    // chart (H4, 2027 carried over), in cents, exactly as the spec's tables give them.
    const WORKSHEET = { perSmallCredit: 1, perLargeCredit: 3, nycSchool: 2, hohOneJob: 2, unit: 100000,
      stdDeductionTable: { joint: 1605000, single: 800000, hoh: 1120000, separate: 800000 }, nonwageThreshold: 100000, nonwageUnit: 100000, copyAbove: 14 };
    const CHART = {
      bands: [[0, 1000000], [1000100, 2000000], [2000100, 3000000], [3000100, 4000000], [4000100, 5000000], [5000100, 6000000],
        [6000100, 7000000], [7000100, 8000000], [8000100, 9000000], [9000001, null]],
      cells: ['BBBBBBBBBB', 'BBBBCCCCCC', 'BBBAADDDDD', 'BBAAAAAEEE', 'BCAAAAAEEE', 'BCDAAAEEEE', 'BCDAAEEEEE', 'BCDEEEEEEE', 'BCDEEEEEEE', 'BCDEEEEEEE'] };
    for (const y of [2026, 2027]) {
      same(`21.3.5 it2104Worksheet ${y}`, P[y].paycheck.ny, { it2104Worksheet: WORKSHEET });
      same(`21.3.5 wageChart ${y}`, P[y].paycheck.nj.wageChart, CHART);
      check(`21.3.5 nj tables unchanged ${y}`, Object.keys(P[y].paycheck.nj).sort().join(','), 'allowance,rates,wageChart');
    }
    check('21.3.5 the two worksheets are separate objects', P[2026].paycheck.ny.it2104Worksheet === P[2027].paycheck.ny.it2104Worksheet, false);
    check('21.3.5 the two charts are separate objects', P[2026].paycheck.nj.wageChart === P[2027].paycheck.nj.wageChart, false);
    check('21.3.5 the Rate A to E tables are still the same in both years', P[2026].paycheck.nj.rates === P[2027].paycheck.nj.rates, true);
    check('21.3.5 every chart row has ten letters A to E', CHART.cells.every(r => /^[A-E]{10}$/.test(r)), true);
    // Data only: no function reads them. The same households give the same result with both groups removed.
    {
      const hhs = [
        { year: 2027, filingStatus: 'joint', home: 'NYC', spouses: [{ salary: 95000, workState: 'NY', nextYear: { paychecks: 26, w4: { status: 'joint' }, it2104: { status: 'married', line1: 7, line2: 2 } } },
          { salary: 0, workState: 'none' }], dependents: [{ age: 2 }, { age: 8 }], childcare: 10000 },
        { year: 2027, filingStatus: 'joint', home: 'NJ', spouses: [{ salary: 300000, workState: 'NJ', nextYear: { paychecks: 26, w4: { status: 'joint' }, njw4: { filingBox: 2, rate: 'C' } } },
          { salary: 15000, workState: 'NJ', nextYear: { paychecks: 26, w4: { status: 'joint' }, njw4: { filingBox: 2 } } }], dependents: [{ age: 8 }] }];
      for (const hh of hhs) {
        const withGroups = JSON.stringify(E.computeTaxes(JSON.parse(JSON.stringify(hh))));
        const savedNy = P[2027].paycheck.ny, savedChart = P[2027].paycheck.nj.wageChart;
        delete P[2027].paycheck.ny; delete P[2027].paycheck.nj.wageChart;
        try { check(`21.3.5 no function reads it2104Worksheet or wageChart (${hh.home})`, JSON.stringify(E.computeTaxes(JSON.parse(JSON.stringify(hh)))), withGroups); }
        finally { P[2027].paycheck.ny = savedNy; P[2027].paycheck.nj.wageChart = savedChart; }
      }
    }
  }
}

// ============================================================ New York State tax as a fixed percent of pay (spec 22)
// Expected values are the hand-worked numbers of spec 22.11, never engine output.
{
  const same = (name, actual, expected) => check(name, JSON.stringify(actual), JSON.stringify(expected));
  const clone = o => JSON.parse(JSON.stringify(o));
  const plan = h => E.computeTaxes(clone(h)).nextYearPlan;
  const tax = (name, t, exp) => { for (const k of Object.keys(exp)) same(`${name} ${k}`, t[k], exp[k]); };
  const flatOf = (t, i) => t.people.find(f => f.spouse === i).flat;
  const F = (q, base) => Number((2n * BigInt(q) * BigInt(base) + 1000000n) / 2000000n);
  // Case 19: single, NJ home, New York job 200,000 unchanged, 5.5%, New York taken out 10,890.
  const c19 = (o = {}) => ({ year: 2027, filingStatus: 'single', home: 'NJ', spouses: [{ workState: 'NY', salary: o.salary || 200000,
    k401: o.k401 || 0, nextYear: { priorSalary: 200000, priorWithheld: { ny: o.ny === undefined ? 10890 : o.ny },
      nyFlat: Object.assign({ on: true, percent: o.percent === undefined ? 5.5 : o.percent }, o.flat || {}) } }] });
  {
    const t = plan(c19()).returns[0].ny;
    tax('22 case 19', t, { status: 'INCREASE', reason: 'NONE', route: 'FLAT', tax: 11136, projected: 10890, balance: 246, balanceAfter: -150,
      tolerance: 198, readingGap: 0, flatBlockedBy: null, flatBlockedSpouse: null, exactBlockedBy: null, simpleBlockedBy: null });
    same('22 case 19 field', [t.people[0].line, t.people[0].share, t.people[0].add, t.people[0].current, t.people[0].write], ['NY_FLAT_PERCENT', 246, 0, null, null]);
    same('22 case 19 flat', t.people[0].flat, { percentNow: 55000, decimals: 1, step: 1000, priorWithheld: 1089000, priorBase: 19800000,
      base: 19800000, baseGap: 0, nowKnown: true, takenOutNow: 1089000, target: 1113600, percentWrite: 57000, takenOutAfter: 1128600 });
    check('22 case 19 F(5.6%) below the target', F(56000, 19800000) < 1113600, true);
  }
  {
    const t = plan(c19({ salary: 220000 })).returns[0].ny;
    tax('22 case 20', t, { status: 'INCREASE', route: 'FLAT', tax: 12296, projected: 11979, balance: 317, balanceAfter: -119, tolerance: 218 });
    tax('22 case 20 flat', t.people[0].flat, { base: 21780000, takenOutNow: 1197900, target: 1229600, percentWrite: 57000, takenOutAfter: 1241460 });
    check('22 case 20 F(5.6%) below the target', F(56000, 21780000), 1219680);
  }
  {
    const h = { year: 2027, filingStatus: 'single', home: 'NJ', spouses: [{ workState: 'NY', salary: 210000, k401: 10000,
      nextYear: { priorSalary: 200000, priorWithheld: { ny: 9975 }, nyFlat: { on: true, percent: 5.25, priorPreTax: 10000 } } }] };
    const t = plan(h).returns[0].ny;
    tax('22 case 21', t, { status: 'INCREASE', route: 'FLAT', tax: 11136, projected: 10474, balance: 662, balanceAfter: -16, tolerance: 20 });
    same('22 case 21 flat', t.people[0].flat, { percentNow: 52500, decimals: 2, step: 100, priorWithheld: 997500, priorBase: 19000000,
      base: 19950000, baseGap: 50000, nowKnown: true, takenOutNow: 1047375, target: 1113575, percentWrite: 55900, takenOutAfter: 1115205 });
    check('22 case 21 F(5.58%)', F(55800, 19950000), 1113210);
  }
  const c22 = (o = {}) => ({ year: 2027, filingStatus: 'joint', home: 'NJ', spouses: [
    { workState: 'NY', salary: 150000, nextYear: { priorSalary: 150000, priorWithheld: { ny: 12000 },
      nyFlat: Object.assign({ on: true, percent: 5 }, o.own === null ? {} : { priorWithheld: 7200 }, o.flat || {}) } },
    { workState: 'NY', salary: 100000, nextYear: { priorSalary: 100000, paychecks: 26, w4: { status: 'joint' }, it2104: { status: 'married', line1: 0 } } }] });
  {
    check('22 case 22 table part nysPaycheck', I.nysPaycheck(2027, 384615, 26, 'married', 0, 0, 10000).total, 18346);
    const t = plan(c22()).returns[0].ny;
    tax('22 case 22', t, { status: 'INCREASE', route: 'EXACT', tax: 13569, projected: 11970, balance: 1599, balanceAfter: -1281,
      tolerance: 1440, exactBlockedBy: null, flatBlockedBy: null });
    tax('22 case 22 flat', flatOf(t, 0), { priorWithheld: 720000, base: 14400000, takenOutNow: 720000, target: 879900, percentWrite: 70000, takenOutAfter: 1008000 });
    same('22 case 22 spouse 2 line 3 unchanged', [t.people[1].line, t.people[1].share, t.people[1].write, 'flat' in t.people[1]], ['NONE', 0, null, false]);
    check('22 case 22 F(6%)', F(60000, 14400000), 864000);
    const t2 = plan(c22({ flat: { percentDecimals: 2 } })).returns[0].ny;
    tax('22 case 22 typed 5.00', t2, { status: 'INCREASE', balanceAfter: -14, tolerance: 15 });
    tax('22 case 22 typed 5.00 flat', flatOf(t2, 0), { decimals: 2, step: 100, percentWrite: 61200, takenOutAfter: 881280 });
    check('22 case 22 typed 5.00 F(6.11%)', F(61100, 14400000), 879840);
  }
  {
    // Rewritten 2026-12-17 (Flat percent 8): a blank W uses the pay base instead of FLAT_WITHHELD_MISSING.
    const p = plan(c22({ own: null }));
    const t = p.returns[0].ny;
    tax('22 case 23', t, { status: 'INCREASE', reason: 'NONE', route: 'EXACT', tax: 13569, projected: 12270, balance: 1299, balanceAfter: -201,
      tolerance: 1500, flatBlockedBy: null, flatBlockedSpouse: null, exactBlockedBy: null, exactBlockedSpouse: null, simpleBlockedBy: null });
    same('22 case 23 flat', flatOf(t, 0), { percentNow: 50000, decimals: 0, step: 10000, priorWithheld: null, priorBase: null, base: 15000000,
      baseGap: 0, nowKnown: true, takenOutNow: 750000, target: 879900, percentWrite: 60000, takenOutAfter: 900000 });
    same('22 case 23 field', [t.people[0].line, t.people[0].share], ['NY_FLAT_PERCENT', 1299]);
    check('22 case 23 F(5%) below the target', F(50000, 15000000) < 879900, true);
    const s = plan(c19({ ny: null })).returns[0].ny;
    tax('22 case 23 single', s, { status: 'INCREASE', route: 'FLAT', projected: 11000, balance: 136, balanceAfter: -64, tolerance: 200,
      flatBlockedBy: null, flatBlockedSpouse: null });
    tax('22 case 23 single flat', s.people[0].flat, { priorWithheld: null, priorBase: null, base: 20000000, nowKnown: true, takenOutNow: 1100000,
      target: 1113600, percentWrite: 56000, takenOutAfter: 1120000 });
  }
  {
    const t = plan(c19({ percent: 7, ny: 13860 })).returns[0].ny;
    tax('22 case 24', t, { status: 'DECREASE', route: 'FLAT', projected: 13860, balance: -2724, balanceAfter: -744, tolerance: 1980 });
    tax('22 case 24 flat', t.people[0].flat, { decimals: 0, step: 10000, target: 1113600, percentWrite: 60000, takenOutAfter: 1188000, base: 19800000 });
    check('22 case 24 F(5%)', F(50000, 19800000), 990000);
  }
  // 22.11.1: blank percent (Flat percent 8). Full TaxNext and flat objects, every key the spec lists.
  const TN = { reason: 'NONE', exactBlockedBy: null, exactBlockedSpouse: null, simpleBlockedBy: null, flatBlockedBy: null, flatBlockedSpouse: null,
    readingGap: 0, directPayment: 0, dueDate: null };
  const full = (name, t, exp) => tax(name, t, Object.assign({}, TN, exp));
  const fieldOf = (t, i) => t.people.find(f => f.spouse === i);
  const fld = (name, t, i, exp) => { const f = fieldOf(t, i);
    same(`${name} field ${i}`, [f.line, f.share, f.paychecks, f.add, f.current, f.write], [exp.line, exp.share, exp.paychecks, 0, null, null]); };
  const blankFlat = (o) => Object.assign({ percentNow: null, decimals: 1, step: 1000, priorWithheld: null, priorBase: null, base: null, baseGap: 0,
    nowKnown: false, takenOutNow: null, target: null, percentWrite: null, takenOutAfter: null }, o);
  // Single, NJ home, New York job; no percent typed.
  const cb = (o = {}) => ({ year: 2027, filingStatus: 'single', home: 'NJ', spouses: [{ workState: 'NY', salary: o.salary || 200000, k401: o.k401 || 0,
    nextYear: { priorSalary: 200000, priorWithheld: { ny: o.ny === undefined ? 10890 : o.ny },
      nyFlat: Object.assign({ on: true, priorPreTax: o.priorPreTax || 0 }, o.flat || {}) } }] });
  {
    const t = plan(cb()).returns[0].ny;
    full('22 case 25', t, { status: 'INCREASE', route: 'FLAT', tax: 11136, projected: 10890, balance: 246, balanceAfter: -64, tolerance: 200 });
    fld('22 case 25', t, 0, { line: 'NY_FLAT_PERCENT', share: 246, paychecks: 0 });
    same('22 case 25 flat', flatOf(t, 0), blankFlat({ priorWithheld: 1089000, base: 20000000, nowKnown: true, takenOutNow: 1089000,
      target: 1113600, percentWrite: 56000, takenOutAfter: 1120000 }));
    check('22 case 25 F(5.5%) below the target', F(55000, 20000000) < 1113600, true);
  }
  {
    const t = plan(cb({ salary: 210000, k401: 10000, priorPreTax: 15000 })).returns[0].ny;
    full('22 case 26', t, { status: 'DECREASE', route: 'FLAT', tax: 11136, projected: 11773, balance: -637, balanceAfter: -64, tolerance: 200 });
    fld('22 case 26', t, 0, { line: 'NY_FLAT_PERCENT', share: -637, paychecks: 0 });
    same('22 case 26 flat', flatOf(t, 0), blankFlat({ priorWithheld: 1089000, base: 20000000, nowKnown: true, takenOutNow: 1177297,
      target: 1113597, percentWrite: 56000, takenOutAfter: 1120000 }));
  }
  // Joint, NJ home, New York jobs 150,000 and 100,000, 26 paychecks each, household New York 12,000; both on a percent.
  const c27 = (f1 = {}, f2 = {}) => ({ year: 2027, filingStatus: 'joint', home: 'NJ', spouses: [
    { workState: 'NY', salary: 150000, nextYear: { priorSalary: 150000, paychecks: 26, priorWithheld: { ny: 12000 }, nyFlat: Object.assign({ on: true }, f1) } },
    { workState: 'NY', salary: 100000, nextYear: { priorSalary: 100000, paychecks: 26, nyFlat: Object.assign({ on: true }, f2) } }] });
  {
    const p = plan(c27()), t = p.returns[0].ny;
    full('22 case 27', t, { status: 'INCREASE', route: 'FLAT', tax: 13569, projected: 0, balance: 13569, balanceAfter: -181, tolerance: 250 });
    fld('22 case 27', t, 0, { line: 'NY_FLAT_PERCENT', share: 8141, paychecks: 26 });
    fld('22 case 27', t, 1, { line: 'NY_FLAT_PERCENT', share: 5428, paychecks: 26 });
    same('22 case 27 flat 0', flatOf(t, 0), blankFlat({ base: 15000000, target: 814100, percentWrite: 55000, takenOutAfter: 825000 }));
    same('22 case 27 flat 1', flatOf(t, 1), blankFlat({ base: 10000000, target: 542800, percentWrite: 55000, takenOutAfter: 550000 }));
    check('22 case 27 F(5.4%) spouse 1', F(54000, 15000000) < 814100, true);
    check('22 case 27 F(5.4%) spouse 2', F(54000, 10000000) < 542800, true);
  }
  {
    const t = plan(c27({ percent: 5, priorWithheld: 7200 })).returns[0].ny;
    full('22 case 28', t, { status: 'INCREASE', route: 'FLAT', tax: 13569, projected: 7200, balance: 6369, balanceAfter: -551, tolerance: 1540 });
    fld('22 case 28', t, 0, { line: 'NY_FLAT_PERCENT', share: 3821, paychecks: 26 });
    fld('22 case 28', t, 1, { line: 'NY_FLAT_PERCENT', share: 2548, paychecks: 26 });
    same('22 case 28 flat 0', flatOf(t, 0), { percentNow: 50000, decimals: 0, step: 10000, priorWithheld: 720000, priorBase: 14400000, base: 14400000,
      baseGap: 0, nowKnown: true, takenOutNow: 720000, target: 1102100, percentWrite: 80000, takenOutAfter: 1152000 });
    same('22 case 28 flat 1', flatOf(t, 1), blankFlat({ base: 10000000, target: 254800, percentWrite: 26000, takenOutAfter: 260000 }));
    check('22 case 28 F(7%) spouse 1', F(70000, 14400000) < 1102100, true);
    check('22 case 28 F(2.5%) spouse 2', F(25000, 10000000) < 254800, true);
  }
  // Case 29: case 22 with spouse 1's percent and own tax empty and no paychecks.
  const c29 = (f1 = {}, forms = true) => { const h = { year: 2027, filingStatus: 'joint', home: 'NJ', spouses: [
    { workState: 'NY', salary: 150000, nextYear: { priorSalary: 150000, priorWithheld: { ny: 12000 }, nyFlat: Object.assign({ on: true }, f1) } },
    { workState: 'NY', salary: 100000, nextYear: { priorSalary: 100000, paychecks: 26, w4: { status: 'joint' }, it2104: { status: 'married', line1: 0 } } }] };
    if (!forms) delete h.spouses[1].nextYear.it2104; return h; };
  {
    const t = plan(c29()).returns[0].ny;
    full('22 case 29', t, { status: 'INCREASE', route: 'EXACT', tax: 13569, projected: 4770, balance: 8799, balanceAfter: -51, tolerance: 150 });
    fld('22 case 29', t, 0, { line: 'NY_FLAT_PERCENT', share: 8799, paychecks: 0 });
    fld('22 case 29', t, 1, { line: 'NONE', share: 0, paychecks: 26 });
    check('22 case 29 spouse 2 has no flat', 'flat' in fieldOf(t, 1), false);
    same('22 case 29 flat', flatOf(t, 0), blankFlat({ base: 15000000, target: 879900, percentWrite: 59000, takenOutAfter: 885000 }));
    check('22 case 29 F(5.8%)', F(58000, 15000000) < 879900, true);
    const ta = plan(c29({ priorWithheld: 7200 })).returns[0].ny;
    full('22 case 29a', ta, { status: 'INCREASE', route: 'EXACT', tax: 13569, projected: 11970, balance: 1599, balanceAfter: -51, tolerance: 150 });
    fld('22 case 29a', ta, 0, { line: 'NY_FLAT_PERCENT', share: 1599, paychecks: 0 });
    same('22 case 29a flat', flatOf(ta, 0), blankFlat({ priorWithheld: 720000, base: 15000000, nowKnown: true, takenOutNow: 720000,
      target: 879900, percentWrite: 59000, takenOutAfter: 885000 }));
    const tb = plan(c29({}, false)).returns[0].ny;
    full('22 case 29b', tb, { status: 'NO_PLAN', route: 'NONE', tax: 13569, projected: null, balance: null, balanceAfter: null, tolerance: 0,
      exactBlockedBy: 'FORMS_MISSING', exactBlockedSpouse: 1, flatBlockedBy: 'FLAT_WITHHELD_NEEDED', flatBlockedSpouse: 0 });
    same('22 case 29b shares', tb.people.map(f => f.share), [0, 0]);
    same('22 case 29b flat', flatOf(tb, 0), blankFlat({ base: 15000000 }));
    const tc = plan(c29({ priorWithheld: 7200 }, false)).returns[0].ny;
    full('22 case 29b with 7,200', tc, { status: 'INCREASE', route: 'SIMPLE', tax: 13569, projected: 12000, balance: 1569, balanceAfter: -81,
      tolerance: 150, exactBlockedBy: 'FORMS_MISSING', exactBlockedSpouse: 1 });
    tax('22 case 29b with 7,200 flat', flatOf(tc, 0), { nowKnown: true, takenOutNow: 720000, target: 876900, percentWrite: 59000, takenOutAfter: 885000 });
  }
  {
    const t = plan(cb({ salary: 210000, k401: 10000, priorPreTax: 5000 })).returns[0].ny;
    full('22 case 30', t, { status: 'OVER_WITHHELD', reason: 'UNDER_A_STEP', route: 'FLAT', tax: 11136, projected: 11169, balance: -33,
      balanceAfter: -64, tolerance: 200 });
    fld('22 case 30', t, 0, { line: 'NY_FLAT_PERCENT', share: -33, paychecks: 0 });
    same('22 case 30 flat', flatOf(t, 0), blankFlat({ priorWithheld: 1089000, base: 20000000, nowKnown: true, takenOutNow: 1116923,
      target: 1113623, percentWrite: 56000, takenOutAfter: 1120000 }));
    const t0 = plan(cb({ ny: 11136 })).returns[0].ny;
    full('22 case 30 balance 0', t0, { status: 'OVER_WITHHELD', reason: 'UNDER_A_STEP', route: 'FLAT', tax: 11136, projected: 11136, balance: 0,
      balanceAfter: -64, tolerance: 200 });
    fld('22 case 30 balance 0', t0, 0, { line: 'NY_FLAT_PERCENT', share: 0, paychecks: 0 });
    same('22 case 30 balance 0 flat', flatOf(t0, 0), blankFlat({ priorWithheld: 1113600, base: 20000000, nowKnown: true, takenOutNow: 1113600,
      target: 1113600, percentWrite: 56000, takenOutAfter: 1120000 }));
    const t1 = plan(cb({ ny: 11136, flat: { percent: 5.6 } })).returns[0].ny;
    full('22 case 30 typed 5.6', t1, { status: 'BALANCED', route: 'FLAT', tax: 11136, projected: 11136, balance: 0, balanceAfter: 0 });
    fld('22 case 30 typed 5.6', t1, 0, { line: 'NONE', share: 0, paychecks: 0 });
    tax('22 case 30 typed 5.6 flat', flatOf(t1, 0), { base: 19885714, nowKnown: true, takenOutNow: 1113600, target: null, percentWrite: null,
      takenOutAfter: 1113600 });
  }
  // 22.3: d for a blank percent (1 unless percentDecimals is sent; NW4 otherwise).
  {
    const d = h => flatOf(plan(h).returns[0].ny, 0);
    same('22 blank percent decimals 2', [d(cb({ flat: { percentDecimals: 2 } })).decimals, d(cb({ flat: { percentDecimals: 2 } })).step], [2, 100]);
    same('22 blank percent decimals 0', [d(cb({ flat: { percentDecimals: 0 } })).decimals, d(cb({ flat: { percentDecimals: 0 } })).step], [0, 10000]);
    for (const bad of [5, 1.5, '2', -1]) {
      const r = plan(cb({ flat: { percentDecimals: bad } }));
      same(`22 blank percent percentDecimals ${JSON.stringify(bad)}`, [r.returns[0].ny.status, r.returns[0].ny.flatBlockedBy, d(cb({ flat: { percentDecimals: bad } })).decimals],
        ['NO_PLAN', 'FLAT_ENTRY_INVALID', null]);
      check(`22 blank percent percentDecimals ${JSON.stringify(bad)} warning`, r.warnings.includes('Spouse 1 next-year nyFlat.percentDecimals is not valid; that form is not used.'), true);
    }
    same('22 blank percent pay base 0', [plan(cb({ salary: 0.001 })).returns[0].ny.flatBlockedBy], ['FLAT_BASE_UNKNOWN']);
    same('22 blank percent priorSalary blank: nowKnown false', (() => { const h = cb(); delete h.spouses[0].nextYear.priorSalary;
      const x = d(h); return [x.nowKnown, x.takenOutNow, x.percentWrite]; })(), [false, null, 56000]);
  }
  // Flat checks 1, 2, 4, 5, 6 and cleaning warnings (22.3, 22.5.1).
  {
    const code = h => { const t = plan(h).returns[0].ny; return [t.status, t.flatBlockedBy, t.flatBlockedSpouse]; };
    // Check 1 retired 2026-12-17 (Flat percent 8): a blank percent is planned on the pay base, never FLAT_PERCENT_MISSING.
    same('22 check 1 percent blank', code(c19({ percent: '' })), ['INCREASE', null, null]);
    same('22 check 1 percent null', code(c19({ percent: null })), ['INCREASE', null, null]);
    for (const bad of [101, -1, 5.12345, '5.5'])
      same(`22 check 2 percent ${JSON.stringify(bad)}`, code(c19({ percent: bad })), ['NO_PLAN', 'FLAT_ENTRY_INVALID', 0]);
    for (const bad of [0, 5, 1.5, '2'])
      same(`22 check 2 percentDecimals ${JSON.stringify(bad)} with 5.25`, code(c19({ percent: 5.25, flat: { percentDecimals: bad } })), ['NO_PLAN', 'FLAT_ENTRY_INVALID', 0]);
    same('22 check 4 percent 0', code(c19({ percent: 0 })), ['NO_PLAN', 'FLAT_BASE_UNKNOWN', 0]);
    same('22 check 4 W 0', code(c19({ ny: 0 })), ['NO_PLAN', 'FLAT_BASE_UNKNOWN', 0]);
    const noPrior = c19(); delete noPrior.spouses[0].nextYear.priorSalary;
    same('22 check 4 priorSalary blank', code(noPrior), ['NO_PLAN', 'FLAT_BASE_UNKNOWN', 0]);
    same('22 check 4 next year pay 0', code(c19({ salary: 0.001 })), ['NO_PLAN', 'FLAT_BASE_UNKNOWN', 0]);
    same('22 check 6 above all pay', code(c19({ percent: 0.0001, ny: 0.01 })), ['NO_PLAN', 'FLAT_ABOVE_ALL_PAY', 0]);
    // 22.6: on NO_PLAN every person's share is 0, also after step 2 of 22.5.3 split the balance.
    const shares = h => plan(h).returns[0].ny.people.map(f => f.share);
    same('22 check 6 shares all 0 (single)', shares(c19({ percent: 0.0001, ny: 0.01 })), [0]);
    const h6 = c22({ flat: { percent: 100, priorWithheld: 1 } });
    same('22 check 6 shares all 0 (joint, one on the tables)', [code(h6)[1], shares(h6)], ['FLAT_ABOVE_ALL_PAY', [0, 0]]);
    // Check 5: the table part on the simple route (spouse 2 without forms, pay unchanged) and own tax above the total.
    const h5 = c22({ flat: { priorWithheld: 12000.01 } }); delete h5.spouses[1].nextYear.it2104;
    same('22 check 5 above the total', code(h5), ['NO_PLAN', 'FLAT_WITHHELD_ABOVE_TOTAL', null]);
    const h5ok = c22(); delete h5ok.spouses[1].nextYear.it2104;
    const t5 = plan(h5ok).returns[0].ny;
    tax('22 table part simple', t5, { route: 'SIMPLE', exactBlockedBy: 'FORMS_MISSING', exactBlockedSpouse: 1, simpleBlockedBy: null,
      projected: Math.floor((1200000 - 720000 + 720000 + 50) / 100) });
    const w = plan(c19({ percent: 5.12345, flat: { percentDecimals: 9, priorWithheld: 'x', priorPreTax: -5 } })).warnings;
    same('22 cleaning warnings', w, ['Spouse 1 next-year nyFlat.percent is not valid; that form is not used.',
      'Spouse 1 next-year nyFlat.percentDecimals is not valid; that form is not used.',
      'Spouse 1 next-year nyFlat.priorWithheld is not a number; left blank.', 'Spouse 1 next-year nyFlat.priorPreTax was negative; set to 0.']);
    // 22.4.1 rule 2: the household total is used only when the flat person is the only one with New York tax.
    const t1 = plan(c22({ own: null, flat: {} })).returns[0].ny;
    same('22 rule 2 not with two New York jobs', flatOf(t1, 0).priorWithheld, null);
    const nyHome = { year: 2027, filingStatus: 'joint', home: 'NY', spouses: [
      { workState: 'NY', salary: 150000, nextYear: { priorSalary: 150000, priorWithheld: { ny: 9000 }, nyFlat: { on: true, percent: 6 } } },
      { workState: 'NJ', salary: 50000, nextYear: { priorSalary: 50000 } }] };
    // W blank (rule 2 cannot apply) and the spouse's table part on the simple route: check 5a since 2026-12-17 (Flat percent 8).
    const tNy = plan(nyHome).returns[0].ny;
    same('22 rule 2 not when the spouse has New York tax optional', [tNy.status, tNy.flatBlockedBy, tNy.flatBlockedSpouse, flatOf(tNy, 0).priorWithheld],
      ['NO_PLAN', 'FLAT_WITHHELD_NEEDED', 0, null]);
  }
  // Households for the invariants: statuses, homes, one or two flat people, table jobs with and without forms.
  const hh = [];
  for (const salary of [90000, 200000, 210000, 260000]) for (const percent of [4, 5.5, 5.25, 6.125, 7]) for (const k401 of [0, 12000]) {
    hh.push({ year: 2027, filingStatus: 'single', home: 'NJ', spouses: [{ workState: 'NY', salary, k401, nextYear: { priorSalary: 200000,
      priorWithheld: { ny: 10890 }, paychecks: 26, it2104: { status: 'single' }, nyFlat: { on: true, percent, priorPreTax: k401 } } }] });
    for (const home of ['NYC', 'YONKERS', 'NY'])
      hh.push({ year: 2027, filingStatus: 'single', home, spouses: [{ workState: 'NY', salary, k401, nextYear: { priorSalary: 200000,
        priorWithheld: { ny: 11500 }, paychecks: 26, it2104: { status: 'single', line1: 1 }, nyFlat: { on: true, percent, priorPreTax: k401 } } }] });
  }
  for (const s1 of [120000, 150000]) for (const p1 of [5, 5.5]) for (const p2 of [4.5, 6.25]) {
    hh.push({ year: 2027, filingStatus: 'joint', home: 'NJ', spouses: [
      { workState: 'NY', salary: s1, nextYear: { priorSalary: 150000, paychecks: 26, nyFlat: { on: true, percent: p1, priorWithheld: 7200 } } },
      { workState: 'NY', salary: 100000, nextYear: { priorSalary: 100000, paychecks: 26, nyFlat: { on: true, percent: p2, priorWithheld: 5000 } } }] });
    hh.push({ year: 2027, filingStatus: 'separate', home: 'NJ', spouses: [
      { workState: 'NY', salary: s1, nextYear: { priorSalary: 150000, priorWithheld: { ny: 7200 }, paychecks: 26, nyFlat: { on: true, percent: p1 } } },
      { workState: 'NY', salary: 100000, nextYear: { priorSalary: 100000, priorWithheld: { ny: 5000 }, paychecks: 26, w4: { status: 'single' }, it2104: { status: 'single' }, nyFlat: { on: true, percent: p2 } } }] });
    hh.push(Object.assign(c22({ flat: { percent: p1 } }), {}));
  }
  // Blank percents (Flat percent 8): W known and unknown, pay and pre-tax amounts unchanged and changed, mixed with typed and table jobs.
  for (const salary of [90000, 200000, 210000, 260000]) for (const k401 of [0, 12000]) for (const priorPreTax of [0, 5000, 12000]) for (const ny of [null, 9000, 10890, 11136, 14000]) {
    hh.push(cb({ salary, k401, priorPreTax, ny }));
    hh.push(Object.assign(cb({ salary, k401, priorPreTax, ny }), { home: 'NYC' }));
  }
  for (const s1 of [120000, 150000]) {
    for (const h of [c27(), c27({ percent: 5, priorWithheld: 7200 }), c27({ priorWithheld: 7200 }, { priorWithheld: 5000 }), c29(),
      c29({ priorWithheld: 7200 }), c29({ priorWithheld: 7200 }, false), c29({}, false)]) { h.spouses[0].salary = s1; hh.push(h); }
    const sep = c27(); sep.filingStatus = 'separate'; sep.spouses[0].salary = s1; sep.spouses[1].nextYear.priorWithheld = { ny: 5000 }; hh.push(sep);
  }
  const flats = (p) => { const out = []; p.returns.forEach(r => r.ny.people.forEach(f => { if (f.flat) out.push({ t: r.ny, f }); })); return out; };
  const off = (h, how) => { const c = clone(h); c.spouses.forEach(s => { if (s.nextYear) { if (how === 'remove') delete s.nextYear.nyFlat; else if (s.nextYear.nyFlat) s.nextYear.nyFlat.on = how; } }); return c; };
  let nf2 = 0, nf3 = 0, nf5 = 0, nf8 = 0;
  for (const h of hh) {
    const res = E.computeTaxes(clone(h)), p = res.nextYearPlan, base = E.computeTaxes(off(h, 'remove'));
    // NF1: the option off is byte-identical to no option at all.
    for (const how of [false, 'yes', 1, null])
      check(`22 NF1 ${h.filingStatus} ${h.home} on=${JSON.stringify(how)}`, JSON.stringify(E.computeTaxes(off(h, how))), JSON.stringify(base));
    // NY2 still holds: nothing outside nextYearPlan moves.
    const a = Object.assign({}, res), b = Object.assign({}, base); delete a.nextYearPlan; delete b.nextYearPlan;
    check(`22 NY2 ${h.filingStatus} ${h.home}`, JSON.stringify(a), JSON.stringify(b));
    // NF7: every other tax is identical with the option off.
    p.returns.forEach((r, i) => ['fed', 'nyc', 'yonkers', 'nj'].forEach(j =>
      check(`22 NF7 ${h.filingStatus} ${h.home} ${j}`, JSON.stringify(r[j]), JSON.stringify(base.nextYearPlan.returns[i][j]))));
    for (const { t, f } of flats(p)) {
      const x = f.flat;
      if (t.status === 'INCREASE') { nf2++; check('22 NF2 increase', -t.tolerance <= t.balanceAfter && t.balanceAfter <= 0, true); }
      if (t.status === 'DECREASE') {
        nf2++; check('22 NF2 decrease', t.balance < t.balanceAfter && t.balanceAfter <= 0, true);
        if (flats(p).every(g => g.t !== t || g.f.flat.percentWrite !== 0)) check('22 NF2 decrease tolerance', -t.balanceAfter <= t.tolerance, true);
      }
      if (x.percentWrite !== null) {
        nf3++;
        check('22 NF3 covers the target', x.takenOutAfter >= x.target, true);
        check('22 NF3 takenOutAfter is F(q)', x.takenOutAfter, F(x.percentWrite, x.base));
        if (x.percentWrite >= x.step) check('22 NF3 one step less does not', F(x.percentWrite - x.step, x.base) < x.target, true);
      }
      const blankR = t.people.some(g => g.flat && h.spouses[g.spouse].nextYear.nyFlat.percent === undefined);
      if (t.status === 'BALANCED') { nf2++; check('22 NF2 balanced', t.balanceAfter, 0); }
      if (t.status === 'OVER_WITHHELD') {
        nf2++;
        if (!blankR) check('22 NF2 under a step', t.balanceAfter === t.balance && t.balance < 0, true);
        else check('22 NF2 under a step, blank percent', t.balanceAfter <= t.balance && t.balance <= 0, true);
      }
      if (t.status !== 'NO_PLAN') check('22 NF2 covered', t.balanceAfter <= 0, true);
      const sp = h.spouses[f.spouse];
      if (sp.nextYear.nyFlat.percent === undefined) check('22 NF3 blank percent always written', x.percentWrite !== null, t.status !== 'NO_PLAN');
      const w0 = sp.nextYear.priorSalary - (sp.nextYear.nyFlat.priorPreTax || 0), w1 = sp.salary - (sp.k401 || 0);
      if (t.status !== 'NO_PLAN' && x.priorBase !== null && sp.salary === sp.nextYear.priorSalary && (sp.k401 || 0) === (sp.nextYear.nyFlat.priorPreTax || 0)) {
        nf5++;
        check('22 NF5 base', x.base, x.priorBase);
        check('22 NF5 taken out now', x.takenOutNow === x.priorWithheld || x.takenOutNow === x.priorWithheld - 1, true);
      }
      if (t.status !== 'NO_PLAN' && x.percentNow === null && x.priorWithheld !== null && w0 === w1 && w1 > 0) {
        nf5++;
        check('22 NF5 blank percent base', x.base, w1 * 100);
        check('22 NF5 blank percent taken out now', x.takenOutNow, x.priorWithheld);
      }
    }
    // NF8: typing the given percents back (every flat person blank percent and blank W) keeps tax and base, and balance = balanceAfter.
    p.returns.forEach((r, ri) => {
      const fl = r.ny.people.filter(g => g.flat);
      if (!fl.length || r.ny.status === 'NO_PLAN' || !fl.every(g => g.flat.percentNow === null && g.flat.priorWithheld === null
        && h.spouses[g.spouse].nextYear.nyFlat.percent === undefined)) return;
      const h2 = clone(h);
      fl.forEach(g => Object.assign(h2.spouses[g.spouse].nextYear.nyFlat,
        { percent: Number((g.flat.percentWrite / 10000).toFixed(g.flat.decimals)), percentDecimals: g.flat.decimals }));
      const r2 = plan(h2).returns[ri].ny;
      nf8++;
      check('22 NF8 not NO_PLAN', r2.status !== 'NO_PLAN' && r2.status !== 'INCREASE', true);
      check('22 NF8 tax', r2.tax, r.ny.tax);
      check('22 NF8 balance is balanceAfter', r2.balance, r.ny.balanceAfter);
      fl.forEach(g => check('22 NF8 base', flatOf(r2, g.spouse).base, g.flat.base));
    });
  }
  check('22 NF8 ran', nf8 > 5, true);
  check('22 NF2 ran', nf2 > 20, true);
  check('22 NF3 ran', nf3 > 20, true);
  check('22 NF5 ran', nf5 > 5, true);
  // NF4: monotone in next year's tax (pay) and in this year's percent with the same tax taken out.
  {
    const q = h => { const x = plan(h).returns[0].ny.people[0].flat; return x.percentWrite === null ? x.percentNow : x.percentWrite; };
    let last = -1, ok = true;
    for (let s = 150000; s <= 300000; s += 7500) { const v = q(c19({ salary: s })); if (v < last) ok = false; last = v; }
    check('22 NF4 more pay never a lower percent', ok, true);
    last = -1; ok = true;
    for (const pct of [3, 4, 4.5, 5, 5.5, 6, 6.5, 7, 8]) { const v = q(c19({ percent: pct, flat: { percentDecimals: 2 } })); if (v < last) ok = false; last = v; }
    check('22 NF4 higher percent never a lower percent', ok, true);
    let fOk = true;
    for (let k = 0; k < 200; k++) if (F(k * 1000 + 1000, 19800000) < F(k * 1000, 19800000)) fOk = false;
    check('22 NF4 F nondecreasing', fOk, true);
  }
  // NF6: joint swap with two flat people (people, nyFlat and the share swapped) mirrors the fields; separate stays per spouse.
  {
    const h = { year: 2027, filingStatus: 'joint', home: 'NJ', withholdingPlan: { extraShareA: 0.3 }, spouses: [
      { workState: 'NY', salary: 140000, nextYear: { priorSalary: 150000, nyFlat: { on: true, percent: 5, priorWithheld: 7200 } } },
      { workState: 'NY', salary: 100000, nextYear: { priorSalary: 100000, nyFlat: { on: true, percent: 4.5, priorWithheld: 5000 } } }] };
    const sw = clone(h); sw.spouses.reverse(); sw.withholdingPlan.extraShareA = 0.7;
    const a = plan(h).returns[0].ny, b = plan(sw).returns[0].ny;
    const strip = t => { const c = Object.assign({}, t); delete c.people; delete c.flatBlockedSpouse; return c; };
    same('22 NF6 tax level', strip(b), strip(a));
    same('22 NF6 fields swap', b.people.map(f => [f.share, f.line, f.flat]), a.people.map(f => [f.share, f.line, f.flat]).reverse());
    check('22 NF6 split used', a.people[0].share !== 0 && a.people[1].share !== 0, true);
    const s = { year: 2027, filingStatus: 'separate', home: 'NJ', spouses: [
      { workState: 'NY', salary: 150000, nextYear: { priorSalary: 150000, priorWithheld: { ny: 7200 }, nyFlat: { on: true, percent: 5 } } },
      { workState: 'NY', salary: 100000, nextYear: { priorSalary: 100000, priorWithheld: { ny: 5000 }, nyFlat: { on: true, percent: 4.5 } } }] };
    const s2 = clone(s); s2.spouses[1].nextYear.nyFlat.percent = 6;
    same('22 NF6 separate: the other spouse does not move return 1', plan(s2).returns[0].ny, plan(s).returns[0].ny);
  }
  // A flat person's ny is never counted for the large-extra warnings, and a person not working in New York is never read.
  {
    const nj = { year: 2027, filingStatus: 'single', home: 'NJ', spouses: [{ workState: 'NJ', salary: 80000,
      nextYear: { priorSalary: 80000, priorWithheld: { nj: 2000 }, nyFlat: { on: true, percent: 'bad' } } }] };
    const without = clone(nj); delete without.spouses[0].nextYear.nyFlat;
    check('22 a New Jersey job never reads nyFlat', JSON.stringify(E.computeTaxes(nj)), JSON.stringify(E.computeTaxes(without)));
  }
}

// ============================================================ spec section 13 PC1, PC2: stored payroll rates tie to the printed maximums
// Exact integer cents: a rate is an integer over 1,000,000; cents = floor((ppm x amount in cents + 500,000) / 1,000,000).
{
  const ppm = r => BigInt(Math.round(r * 1e6)), amt = d => BigInt(Math.round(d * 100));
  const cents = (r, d) => Number((ppm(r) * amt(d) + 500000n) / 1000000n) / 100;
  // PC1: Form NJ-2450 line 3 columns A, B, C (research/02 section 3, research/33 E29, E34, E35). No printed 2027 form yet.
  const NJ2450 = { 2025: [184.02, 380.42, 545.82], 2026: [190.40, 325.09, 393.53] };
  for (const y of Object.keys(NJ2450)) {
    const R = P[y].payroll, [a, b, c] = NJ2450[y];
    check(`PC1 ${y} NJ-2450 column A (unemployment and workforce)`, Math.round((cents(R.njUiRate, R.njUiBase) + cents(R.njWfRate, R.njUiBase)) * 100), Math.round(a * 100));
    check(`PC1 ${y} NJ-2450 column B (disability)`, Math.round(cents(R.njTdiRate, R.njTdiFliBase) * 100), Math.round(b * 100));
    check(`PC1 ${y} NJ-2450 column C (family leave)`, Math.round(cents(R.njFliRate, R.njTdiFliBase) * 100), Math.round(c * 100));
  }
  // PC2: New York paid family leave maximum = rate x average weekly wage x 52 (research/02 section 4, research/34 Y35, Y36, Y61);
  // disability maximum = 52 x $0.60 (WCL 209, research/34 Y25).
  const AWW = { 2025: 1757.19, 2026: 1833.63, 2027: 1922.25 };
  for (const y of Object.keys(AWW)) {
    const R = P[y].payroll;
    check(`PC2 ${y} nyPflMax = nyPflRate x AWW ${AWW[y]} x 52`, Math.round(R.nyPflMax * 100), Math.round(cents(R.nyPflRate, AWW[y] * 52) * 100));
    check(`PC2 ${y} nyDblAnnualMax = 52 x 0.60`, Math.round(R.nyDblAnnualMax * 100), 52 * 60);
  }
}

// ============================================================ federal scholarship credit (docs/spec.md section 24)
{
  const run = (year, status, a, b, gifts, o) => E.computeTaxes(Object.assign({ year, filingStatus: status, spouses: [a, b].map((pay, i) => Object.assign(
    { workState: pay ? 'NY' : 'none', salary: pay }, gifts && gifts[i] !== undefined ? { scholarshipGift: gifts[i] } : {})), dependents: [] }, o || {}));
  const kids = { dependents: [{ age: 5 }, { age: 7 }] }, STATE = /^(ny|nyc|yonkers|nj)_|^(ss|medicare)_|^payroll_total$/;
  const over = i => `Spouse ${i} scholarship gift above $1,700; only $1,700 counts for the federal scholarship credit.`;
  const CASES = [[1, 2027, 'joint', 150000, 100000, [1700, 1700], 3400, []], [2, 2027, 'joint', 150000, 100000, [3400, 0], 1700, [over(1)]], [3, 2027, 'joint', 250000, 0, [1700, 1700], 3400, []],
    [4, 2027, 'single', 100000, 0, [1000.5], 1001, []], [6, 2027, 'separate', 150000, 100000, [1700, 500], 2200, []], [7, 2027, 'single', 22000, 0, [1700], 'tax', []],
    [8, 2027, 'joint', 60000, 0, [1700, 1700], 0, [], kids],
    [9, 2026, 'joint', 150000, 100000, [1700, 0], 0, ['Spouse 1 scholarship gift is not counted: the federal scholarship credit starts in 2027.']]];
  for (const [n, year, status, a, b, gifts, credit, warn, o] of CASES) {
    const x = run(year, status, a, b, gifts, o), y = run(year, status, a, b, null, o), want = credit === 'tax' ? y.values.fed_regular_tax : credit;
    check(`SG case ${n} credit`, x.values.fed_scholarship_credit, want);
    check(`SG case ${n} federal tax falls by the credit`, y.values.fed_total_tax - x.values.fed_total_tax, want);
    check(`SG case ${n} total tax falls by the credit`, y.values.total_tax - x.values.total_tax, want);
    check(`SG case ${n} take-home rises by the credit`, x.values.take_home - y.values.take_home, want);
    check(`SG case ${n} warnings`, JSON.stringify(x.warnings.filter(w => /scholarship/.test(w))), JSON.stringify(warn));
    for (const k of Object.keys(y.values).filter(q => STATE.test(q))) check(`SG case ${n} ${k} unchanged`, x.values[k], y.values[k]);
  }
  check('SG case 6 per return', JSON.stringify(run(2027, 'separate', 150000, 100000, [1700, 500]).returns.map(r => r.values.fed_scholarship_credit)), '[1700,500]');
  check('SG case 7 tax below the credit', run(2027, 'single', 22000, 0, [1700]).values.fed_total_tax, 0);
  const noGift = JSON.stringify(run(2027, 'single', 100000, 0, null));
  check('SG case 5 single never reads Spouse 2', JSON.stringify(run(2027, 'single', 100000, 0, [undefined, 1700])), noGift);
  for (const g of [0, null, '']) check(`SG blank ${JSON.stringify(g)} byte-identical`, JSON.stringify(run(2027, 'single', 100000, 0, [g])), noGift);
  const neg = run(2027, 'joint', 150000, 100000, [-5, 0]);
  check('SG case 10 negative', JSON.stringify([neg.warnings.filter(w => /scholarship/.test(w)), 'fed_scholarship_credit' in neg.values]), '[["Spouse 1 scholarship gift was negative; set to 0."],false]');
  const m = run(2027, 'joint', 90000, 90000, [1700, 200]).values, w = run(2027, 'joint', 90000, 90000, [200, 1700]).values;
  check('SG swap', JSON.stringify([m.fed_scholarship_credit, m.fed_total_tax, m.total_tax]), JSON.stringify([w.fed_scholarship_credit, w.fed_total_tax, w.total_tax]));
  check('SG maximum by year', JSON.stringify([2025, 2026, 2027].map(y => P[y].fed.scholarshipCreditMax)), '[null,null,1700]');
}

// ============================================================ report
const disputed = failures.filter(f => f.disputed), real = failures.filter(f => !f.disputed);
for (const f of real) console.log(`FAIL  ${f.name}: got ${f.actual}, expected ${f.expected}`);
for (const f of disputed) console.log(`DOCUMENTED DISPUTE  ${f.name}: engine ${f.actual}, official ${f.expected} -- ${f.disputed}`);
console.log(`\n${pass} passed, ${real.length} failed, ${disputed.length} documented disputes (printed, not failing).`);
process.exit(real.length ? 1 : 0);
