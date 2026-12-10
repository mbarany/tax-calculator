// Exhaustive official-table checks of the engine's internal table functions, plus full computeTaxes
// runs at sampled rows (joint) and at every row (single, hoh, separate). Official data: data/official_tables.json
// (extract_tables.py) and tests/oracle-data/{eic-2025,eic-2026,it216-2025,ny-household-credit-2025}.json.
// Writes out/tables.json; a status check the engine cannot run yet is recorded as { pending }.
// usage: node check_tables.js
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../../src/engine.js');
const I = E._internal;
const here = __dirname;
const T = JSON.parse(fs.readFileSync(path.join(here, 'data/official_tables.json'))).tables;
const OD = path.join(here, '../oracle-data');

const results = {};
function rec(name, ok, mism) {
  results[name] = results[name] || { comparisons: 0, matches: 0, mismatches: [] };
  const r = results[name];
  r.comparisons++;
  if (ok) r.matches++; else if (r.mismatches.length < 50) r.mismatches.push(mism); else r.truncated = true;
}
function lookup(rows, x) { // rows sorted [lo, hi, tax]; "at least lo, less than hi"
  let a = 0, b = rows.length - 1;
  while (a <= b) { const m = (a + b) >> 1; if (x < rows[m][0]) b = m - 1; else if (x >= rows[m][1]) a = m + 1; else return rows[m][2]; }
  return null;
}
// Joint parameters: PARAMS[year].<part> with its byStatus.joint entries merged in when the engine has moved status amounts
// there (docs/spec.md section 14: "The `joint` entries hold the joint values listed in the group table above").
function jointParams(P, part) {
  const bj = P[part].byStatus && P[part].byStatus.joint;
  if (!bj) return P[part];
  const m = { ...P[part], ...bj };
  if (P[part].eic && bj.eic) m.eic = { ...P[part].eic, ...bj.eic };
  return m;
}

// 1. Every whole dollar of every table, against the engine's internal table functions.
for (const year of [2025, 2026]) {
  const P = { fed: jointParams(E.PARAMS[year], 'fed'), nj: jointParams(E.PARAMS[year], 'nj') };
  const irs = T['irs' + year], nj = T['nj' + year];
  for (let x = 0; x < 100000; x++) {
    const o = lookup(irs, x);
    rec(`IRS Tax Table ${year} (fedTableTax, every $1 0..99,999)`, I.fedTableTax(x, P.fed) === o, { x, engine: I.fedTableTax(x, P.fed), official: o });
    rec(`IRS Tax Table ${year} (fedTax dispatcher, every $1)`, I.fedTax(x, P.fed) === o, { x, engine: I.fedTax(x, P.fed), official: o });
    const n = lookup(nj, x);
    rec(`NJ Tax Table ${year} (njTax, every $1 0..99,999)`, I.njTax(x, P.nj) === n, { x, engine: I.njTax(x, P.nj), official: n });
  }
  // cents inside a band (e.g. 98,000.49 / 98,049.99) must take the same row
  for (const r of nj.filter((_, i) => i % 97 === 0)) for (const x of [r[0] + 0.49, r[1] - 0.01]) {
    rec(`NJ Tax Table ${year} (njTax, fractional amounts, sampled rows)`, I.njTax(x, P.nj) === r[2], { x, engine: I.njTax(x, P.nj), official: r[2] });
  }
}
{
  const N = jointParams(E.PARAMS[2025], 'ny'), ny = T.ny2025;
  for (let x = 0; x < 65000; x++) {
    const o = lookup(ny, x);
    rec('NY Tax Table 2025 (nyTableTax, every $1 0..64,999)', I.nyTableTax(x, N) === o, { x, engine: I.nyTableTax(x, N), official: o });
    const l38 = I.nyLine38(x, 107650, N);
    rec('NY Tax Table 2025 (nyLine38 at NY AGI 107,650, every $1)', l38.tax === o && l38.method === 'table', { x, engine: l38.tax, method: l38.method, official: o });
  }
}

// 2. EIC Table (official cells, tests/oracle-data), every whole dollar for 0-3 children, MFJ column.
for (const year of [2025, 2026]) {
  const rows = JSON.parse(fs.readFileSync(path.join(OD, `eic-${year}.json`))).rows;
  const EP = jointParams(E.PARAMS[year], 'fed').eic;
  for (const r of rows) for (let n = 0; n < 4; n++) {
    const cell = r.mfj[n];
    for (let x = r.at_least; x < r.less_than; x++) {
      const o = typeof cell === 'number' ? cell : (x < cell.split_at ? cell.credit_below_split : cell.credit_at_or_above_split);
      const e = I.eicTable(x, n, EP);
      rec(`EIC Table ${year} MFJ (eicTable, every $1, 0-3 children)`, e === o, { x, n, engine: e, official: o });
    }
  }
  const last = rows[rows.length - 1].less_than;
  for (let n = 0; n < 4; n++) for (const x of [0, last, last + 1, 200000]) rec(`EIC Table ${year} MFJ (eicTable, every $1, 0-3 children)`, I.eicTable(x, n, EP) === 0, { x, n, engine: I.eicTable(x, n, EP), official: 0 });
}

// 3. IT-216 (2025) line 10 and line 13 tables (tests/oracle-data/it216-2025.json): both edges of every row.
{
  const d = JSON.parse(fs.readFileSync(path.join(OD, 'it216-2025.json')));
  const C = jointParams(E.PARAMS[2025], 'ny').care;
  const tabs = [['IT-216 2025 line 10 table (nyCareLine10)', d.line10_table, I.nyCareLine10],
                ['IT-216 2025 line 13 limitation table (nyCareDecimal)', d.line13_table || d.limitation_table, I.nyCareDecimal]];
  for (const [name, rows, fn] of tabs) {
    if (!rows) { results[name] = { error: 'table not found in it216-2025.json' }; continue; }
    for (const r of rows) {
      const dec = Number(r.decimal);
      const xs = [r.not_over == null ? 10000000 : r.not_over, r.over == null ? -5 : r.over + 1, r.over == null ? 0 : r.over + 0.01];
      for (const x of xs) { const e = fn(x, C); rec(name, Math.abs(e - dec) < 1e-9, { x, engine: e, official: dec }); }
    }
  }
}

// 4. Full computeTaxes runs at sampled rows (every 25th row plus the first and last rows).
function base(year, ws, salary) {
  return { year, spouses: [{ workState: ws, salary, k401: 0, healthPremiums: 0, withheld: { fed: null, ny: null, nj: null } },
                           { workState: 'none', salary: 0, k401: 0, healthPremiums: 0, withheld: { fed: null, ny: null, nj: null } }],
           dcfsa: { amount: 0, spouse: 0 }, dependents: [], childcare: 0, interest: 0, ordDividends: 0, qualDividends: 0,
           stGains: 0, ltGains: 0, donations: 0, propertyTax: 0, mortgageInterest: 0 };
}
const sample = (rows) => rows.filter((r, i) => i % 25 === 0 || i === rows.length - 1);
for (const year of [2025, 2026]) {
  const P = { fed: jointParams(E.PARAMS[year], 'fed'), nj: jointParams(E.PARAMS[year], 'nj') };
  for (const r of sample(T['irs' + year])) for (const ti of [r[0], r[1] - 1]) {
    const v = E.computeTaxes(base(year, 'NJ', ti + P.fed.stdDeduction)).values;
    rec(`computeTaxes: fed_regular_tax at IRS ${year} table rows (NJ earner, TI = row edge)`, v.fed_taxable_income === ti && v.fed_regular_tax === r[2],
        { ti, engine_ti: v.fed_taxable_income, engine: v.fed_regular_tax, official: r[2] });
  }
  for (const r of sample(T['nj' + year])) for (const ti of [r[0], r[1] - 1]) {
    const v = E.computeTaxes(base(year, 'NJ', ti + 2 * P.nj.personalExemption)).values;
    // spec: New Jersey resident rules (no-tax threshold): no NJ tax when gross income (here salary = TI + 2 exemptions) is 20,000 or less
    const want = ti + 2 * P.nj.personalExemption <= 20000 ? 0 : r[2];
    rec(`computeTaxes: nj_tax_before_credits at NJ ${year} table rows (NJ earner, TI = row edge; 0 at gross <= 20,000)`, v.nj_taxable_income === ti && v.nj_tax_before_credits === want,
        { ti, engine_ti: v.nj_taxable_income, engine: v.nj_tax_before_credits, official: want, table_row: r[2] });
  }
}
for (const r of sample(T.ny2025)) for (const ti of [r[0], r[1] - 1]) {
  const v = E.computeTaxes(base(2025, 'NY', ti + jointParams(E.PARAMS[2025], 'ny').stdDeduction)).values;
  rec('computeTaxes: ny_tax_before_credits at NY 2025 table rows (NY earner, TI = row edge)', v.ny_taxable_income === ti && v.ny_tax_before_credits === r[2],
      { ti, engine_ti: v.ny_taxable_income, engine: v.ny_tax_before_credits, official: r[2] });
}

// 5. Filing statuses single, hoh, separate (contract: docs/spec.md sections 2, 6, 8, 9, 11, 14).
// Official columns: data/official_tables.json *_single / *_separate / *_hoh, oracle-data eic-<year>.json single_hoh_qss,
// oracle-data ny-household-credit-2025.json. Until the engine returns result.filingStatus === status, every check is
// recorded as { pending } (not a mismatch). Only the exported _internal names, PARAMS keys and computeTaxes results are used.
const STATUSES = ['single', 'hoh', 'separate'];
const PENDING = { pending: 'engine has no filingStatus support yet' };
const pend = (name, why) => { results[name] = why ? { pending: why } : PENDING; };
const supports = (s) => { try { return E.computeTaxes({ ...base(2025, 'NJ', 50000), filingStatus: s }).filingStatus === s; } catch (e) { return false; } };
const SUPPORTED = Object.fromEntries(STATUSES.map((s) => [s, supports(s)]));
// Spec section 11: separate returns `returns[0]` (Spouse 1) and detail.returns[0]; one-person statuses use values / detail.
const vals = (res, s, i = 0) => (s === 'separate' ? res.returns[i].values : res.values);
const det = (res, s, i = 0) => (s === 'separate' ? res.detail.returns[i] : res.detail);
const byStatus = (P, part, s) => (P[part] && P[part].byStatus ? P[part].byStatus[s] : undefined);
// Spec section 14.1 / 14.2 / 14.3 constants, used only when PARAMS[year].<part>.byStatus does not expose them.
const SPEC_FED_STD = { 2025: { single: 15750, hoh: 23625, separate: 15750 }, 2026: { single: 16100, hoh: 24150, separate: 16100 } };
const SPEC_NY_STD = { single: 8000, hoh: 11200, separate: 8000 };
const SPEC_NJ_NO_TAX = { single: 10000, hoh: 20000, separate: 10000 };
const fedStd = (y, s) => { const b = byStatus(E.PARAMS[y], 'fed', s); return b && typeof b.stdDeduction === 'number' ? b.stdDeduction : SPEC_FED_STD[y][s]; };
const nyStd = (y, s) => { const b = byStatus(E.PARAMS[y], 'ny', s); return b && typeof b.stdDeduction === 'number' ? b.stdDeduction : SPEC_NY_STD[s]; };
const njNoTax = (y, s) => { const b = byStatus(E.PARAMS[y], 'nj', s); return b && typeof b.noTaxGrossThreshold === 'number' ? b.noTaxGrossThreshold : SPEC_NJ_NO_TAX[s]; };
const run = (inp, s) => E.computeTaxes({ ...inp, filingStatus: s });
const FED_COL = { single: 'single', hoh: 'hoh', separate: 'separate' };
const NJ_COL = { single: '_single', hoh: '', separate: '_single' }; // hoh uses the "2, 4, or 5" column = the joint key
const NY_COL = { single: '_single', hoh: '_hoh', separate: '_single' }; // single and separate share one NY column

// 5a. Internal every-dollar checks when PARAMS[year].<part>.byStatus[status] has the joint parameter shape. The shape is
// confirmed first: merging byStatus.joint into the joint parameters must reproduce the joint table, else the check is skipped.
function internalEveryDollar(name, s, P, part, key, fn, rows, limit) {
  if (!SUPPORTED[s]) return pend(name);
  const bs = byStatus(P, part, s), bj = byStatus(P, part, 'joint');
  if (!bs || !(key in bs)) return pend(name, `PARAMS.${part}.byStatus.${s}.${key} not exposed; checked through computeTaxes only`);
  if (bj && key in bj) {
    const jointRows = rows.joint;
    for (let x = 0; x < limit; x += 97) if (fn(x, { ...P[part], ...bj }) !== lookup(jointRows, x)) return pend(name, `merged byStatus.joint parameters do not reproduce the joint table at ${x}; internal call shape unknown`);
  }
  const prm = { ...P[part], ...bs };
  for (let x = 0; x < limit; x++) { const o = lookup(rows.status, x), e = fn(x, prm); rec(name, e === o, { x, engine: e, official: o }); }
}
for (const year of [2025, 2026]) {
  const P = E.PARAMS[year];
  for (const s of STATUSES) {
    internalEveryDollar(`IRS Tax Table ${year} ${s} column (fedTableTax with PARAMS.fed.byStatus.${s}, every $1 0..99,999)`, s, P, 'fed', 'brackets',
      I.fedTableTax, { status: T[`irs${year}_${FED_COL[s]}`], joint: T['irs' + year] }, 100000);
    internalEveryDollar(`NJ Tax Table ${year} ${s} column (njTax with PARAMS.nj.byStatus.${s}, every $1 0..99,999)`, s, P, 'nj', 'schedule',
      I.njTax, { status: T[`nj${year}${NJ_COL[s]}`], joint: T['nj' + year] }, 100000);
  }
}
for (const s of STATUSES) {
  internalEveryDollar(`NY Tax Table 2025 ${s} column (nyTableTax with PARAMS.ny.byStatus.${s}, every $1 0..64,999)`, s, E.PARAMS[2025], 'ny', 'schedule',
    I.nyTableTax, { status: T[`ny2025${NY_COL[s]}`], joint: T.ny2025 }, 65000);
}

// 5b. Full computeTaxes runs at both edges of every row of each status column.
for (const year of [2025, 2026]) {
  for (const s of STATUSES) {
    const fname = `computeTaxes ${s}: fed_regular_tax at every IRS ${year} ${s} column row (NJ earner, TI = both row edges)`;
    const nname = `computeTaxes ${s}: nj_tax_before_credits at every NJ ${year} ${s === 'hoh' ? '2/4/5' : '1/3'} column row (NJ earner, TI = both row edges; 0 at line 29 <= ${SPEC_NJ_NO_TAX[s]})`;
    if (!SUPPORTED[s]) { pend(fname); pend(nname); continue; }
    const std = fedStd(year, s);
    for (const r of T[`irs${year}_${FED_COL[s]}`]) for (const ti of [r[0], r[1] - 1]) {
      const v = vals(run(base(year, 'NJ', ti + std), s), s);
      rec(fname, v.fed_taxable_income === ti && v.fed_regular_tax === r[2], { ti, salary: ti + std, engine_ti: v.fed_taxable_income, engine: v.fed_regular_tax, official: r[2] });
    }
    const ex = jointParams(E.PARAMS[year], 'nj').personalExemption; // one filer, one 1,000 exemption (spec section 9: no spouse exemption)
    for (const r of T[`nj${year}${NJ_COL[s]}`]) for (const ti of [r[0], r[1] - 1]) {
      const v = vals(run(base(year, 'NJ', ti + ex), s), s);
      const want = ti + ex <= njNoTax(year, s) ? 0 : r[2];
      rec(nname, v.nj_taxable_income === ti && v.nj_tax_before_credits === want, { ti, salary: ti + ex, engine_ti: v.nj_taxable_income, engine: v.nj_tax_before_credits, official: want, table_row: r[2] });
    }
  }
}
for (const s of STATUSES) {
  const name = `computeTaxes ${s}: ny_tax_before_credits at every NY 2025 ${s === 'hoh' ? 'head of household' : 'single/separate'} column row (NY earner, TI = both row edges)`;
  if (!SUPPORTED[s]) { pend(name); continue; }
  const std = nyStd(2025, s);
  for (const r of T[`ny2025${NY_COL[s]}`]) for (const ti of [r[0], r[1] - 1]) {
    const v = vals(run(base(2025, 'NY', ti + std), s), s);
    rec(name, v.ny_taxable_income === ti && v.ny_tax_before_credits === r[2], { ti, salary: ti + std, engine_ti: v.ny_taxable_income, engine: v.ny_tax_before_credits, official: r[2] });
  }
}

// 5c. EIC Table single_hoh_qss column (separate filers get no EIC: fed_eitc must be 0).
const kids = (n) => Array.from({ length: n }, () => ({ age: 10, student: false }));
const eicCell = (cell, x) => (typeof cell === 'number' ? cell : (x < cell.split_at ? cell.credit_below_split : cell.credit_at_or_above_split));
for (const year of [2025, 2026]) {
  const rows = JSON.parse(fs.readFileSync(path.join(OD, `eic-${year}.json`))).rows;
  const last = rows[rows.length - 1].less_than;
  for (const s of ['joint', 'single', 'hoh']) { // joint here only runs the computeTaxes path (validates the harness)
    const col = s === 'joint' ? 'mfj' : 'single_hoh_qss', colName = s === 'joint' ? 'MFJ' : 'single/hoh';
    const iname = `EIC Table ${year} single/hoh column (eicTable with PARAMS.fed.byStatus.${s}.eic, every $1, 0-3 children)`;
    const bs = byStatus(E.PARAMS[year], 'fed', s);
    if (s === 'joint') { /* internal joint check is section 2 */ } else if (!SUPPORTED[s]) pend(iname);
    else if (!bs || typeof bs.eic !== 'object') pend(iname, `PARAMS.fed.byStatus.${s}.eic not exposed; checked through computeTaxes only`);
    else {
      const EP = { ...E.PARAMS[year].fed.eic, ...bs.eic };
      for (const r of rows) for (let n = 0; n < 4; n++) for (let x = r.at_least; x < r.less_than; x++) {
        const o = eicCell(r.single_hoh_qss[n], x), e = I.eicTable(x, n, EP);
        rec(iname, e === o, { x, n, engine: e, official: o });
      }
      for (let n = 0; n < 4; n++) for (const x of [0, last, last + 1, 200000]) rec(iname, I.eicTable(x, n, EP) === 0, { x, n, engine: I.eicTable(x, n, EP), official: 0 });
    }
    // Earned income = AGI = salary, so Worksheet A uses one lookup. Edges of every row, plus split points and the table end.
    const cname = `computeTaxes ${s}: fed_eitc at every EIC ${year} ${colName} row (NJ earner, earned income = both row edges, 0-3 children)`;
    if (s !== 'joint' && !SUPPORTED[s]) { pend(cname); continue; }
    for (const r of rows) for (let n = 0; n < 4; n++) {
      const cell = r[col][n];
      const xs = [r.at_least, r.less_than - 1].concat(typeof cell === 'number' ? [] : [cell.split_at - 1, cell.split_at]);
      for (const x of xs) {
        const v = vals(run({ ...base(year, 'NJ', x), dependents: kids(n) }, s), s);
        rec(cname, v.fed_eitc === eicCell(cell, x), { x, n, engine: v.fed_eitc, official: eicCell(cell, x) });
      }
    }
    for (let n = 0; n < 4; n++) { const v = vals(run({ ...base(year, 'NJ', last), dependents: kids(n) }, s), s); rec(cname, v.fed_eitc === 0, { x: last, n, engine: v.fed_eitc, official: 0 }); }
  }
  const sname = `computeTaxes separate: fed_eitc is 0 on both returns at EIC ${year} sampled rows (spec section 6: no EIC when filing separately)`;
  if (!SUPPORTED.separate) pend(sname);
  else for (const r of rows.filter((_, i) => i % 25 === 0)) for (let n = 0; n < 4; n++) {
    const res = run({ ...base(year, 'NJ', r.at_least), dependents: kids(n) }, 'separate');
    for (const i of [0, 1]) rec(sname, vals(res, 'separate', i).fed_eitc === 0, { x: r.at_least, n, return: i, engine: vals(res, 'separate', i).fed_eitc, official: 0 });
  }
}

// 5d. NY household credit 2025 (IT-203 line 39, the table amount before the line 40 cap), read from detail.ny.lines['39']
// (separate: detail.returns[i].ny.lines['39']). Federal AGI = salary. Row edges: over + 1 (1 for the first row) and not_over,
// plus no_credit_over + 1 (credit 0). Household size: table 2 = dependents + 1 (hoh) or + 2 (joint); table 3 = dependents on
// both returns + 2; size over 7 adds each_additional_over_7 per person (Note 3).
{
  const H = JSON.parse(fs.readFileSync(path.join(OD, 'ny-household-credit-2025.json')));
  const cellFor = (row, size) => (size <= 7 ? row.by_household_size[size - 1] : row.by_household_size[6] + (size - 7) * row.each_additional_over_7);
  const edges = (t) => t.rows.flatMap((r) => [[r.over == null ? 1 : r.over + 1, r], [r.not_over, r]]).concat([[t.no_credit_over + 1, null]]);
  const line39 = (d) => (d && d.ny && d.ny.lines ? d.ny.lines['39'] : undefined);
  const twoNy = (x, deps) => {
    const b = base(2025, 'NY', Math.ceil(x / 2));
    b.spouses[1] = { ...b.spouses[0], salary: Math.floor(x / 2) };
    return { ...b, dependents: kids(deps) };
  };
  // joint (today's engine; validates the harness and the table-2 transcription)
  {
    const name = 'computeTaxes joint: NY household credit table 2 2025 (line 39, one NY earner, household size 2-9, every row edge)';
    for (const [x, r] of edges(H.table2_mfj_hoh_qss)) for (let d = 0; d <= 7; d++) {
      const want = r ? cellFor(r, d + 2) : 0, got = line39(E.computeTaxes({ ...base(2025, 'NY', x), dependents: kids(d) }).detail);
      rec(name, got === want, { fagi: x, size: d + 2, engine: got, official: want });
    }
  }
  {
    const name = 'computeTaxes single: NY household credit table 1 2025 (line 39, NY earner, every row edge)';
    if (!SUPPORTED.single) pend(name);
    else for (const [x, r] of edges(H.table1_single)) {
      const want = r ? r.credit : 0, got = line39(det(run(base(2025, 'NY', x), 'single'), 'single'));
      rec(name, got === want, { fagi: x, engine: got, official: want });
    }
  }
  {
    const name = 'computeTaxes hoh: NY household credit table 2 2025 (line 39, NY earner, household size 1-8, every row edge)';
    if (!SUPPORTED.hoh) pend(name);
    else for (const [x, r] of edges(H.table2_mfj_hoh_qss)) for (let d = 0; d <= 7; d++) {
      const want = r ? cellFor(r, d + 1) : 0, got = line39(det(run({ ...base(2025, 'NY', x), dependents: kids(d) }, 'hoh'), 'hoh'));
      rec(name, got === want, { fagi: x, size: d + 1, engine: got, official: want });
    }
  }
  {
    const name = 'computeTaxes separate: NY household credit table 3 2025 (line 39 on each return, both spouses NY earners, combined AGI at every row edge, household size 2-9)';
    if (!SUPPORTED.separate) pend(name);
    else for (const [x, r] of edges(H.table3_mfs)) for (let d = 0; d <= 7; d++) {
      const want = r ? cellFor(r, d + 2) : 0, res = run(twoNy(x, d), 'separate');
      for (const i of [0, 1]) { const got = line39(det(res, 'separate', i)); rec(name, got === want, { combined_fagi: x, size: d + 2, return: i, engine: got, official: want }); }
    }
  }
}

// 6. Homes (docs/spec-new-york-residents-draft.md sections 8B, 8D, 8E): 2025 New York State and New York City Tax Tables for
// IT-201 filers (tests/oracle-data/ny-it201-tables-2025.json, checked against the official page), and the city and Yonkers
// credit tables quoted in research 19 (tests/oracle-data/nyc-yonkers-credit-tables-2025.json). Full computeTaxes runs at a
// New York home: one New York earner (spouse 1), so federal AGI = salary and IT-201 line 38 = salary - standard deduction -
// 1,000 x dependents; a head of household gets one dependent aged 17 (no Empire State child credit, no care credit).
{
  const IT = JSON.parse(fs.readFileSync(path.join(OD, 'ny-it201-tables-2025.json')));
  const CT = JSON.parse(fs.readFileSync(path.join(OD, 'nyc-yonkers-credit-tables-2025.json')));
  const COL = { single: 2, separate: 2, joint: 3, hoh: 4 };
  const STD = { joint: 16050, single: 8000, hoh: 11200, separate: 8000 };   // IT-201-I 2025 standard deduction table (research 18)
  const homeRun = (home, st, salary, deps = [], extra = {}) => {
    const inp = { ...base(2025, 'NY', salary), home, filingStatus: st, dependents: deps, ...extra };
    if (st === 'separate') inp.spouses[1] = { ...inp.spouses[0], salary: 0, workState: 'none' };
    const res = E.computeTaxes(inp);
    return { v: st === 'separate' ? res.returns[0].values : res.values, d: st === 'separate' ? res.detail.returns[0] : res.detail, res };
  };
  const hohDep = [{ age: 17, student: false }];
  for (const st of ['joint', 'single', 'hoh', 'separate']) {
    const deps = st === 'hoh' ? hohDep : [];
    const ex = deps.length * 1000;
    // 6a. NYS table, IT-201 line 39 at the start and the last dollar of every row
    const nN = `computeTaxes NYS home ${st}: IT-201 line 39 at every 2025 New York State Tax Table row (row start and row end - 1)`;
    const nC = `computeTaxes NYC home ${st}: IT-201 line 47a at every 2025 New York City Tax Table row (row start and row end - 1)`;
    for (const [tab, name, home, key] of [[IT.nys, nN, 'NY', 'ny_tax_before_credits'], [IT.nyc, nC, 'NYC', 'nyc_tax_before_credits']]) {
      for (const r of tab) for (const ti of [r[0], r[1] - 1]) {
        if (ti < 0) continue;
        const { v } = homeRun(home, st, ti + STD[st] + ex, deps);
        const lineTi = key === 'ny_tax_before_credits' ? v.ny_taxable_income : v.nyc_taxable_income;
        rec(name, lineTi === ti && v[key] === r[COL[st]], { ti, engine_ti: lineTi, engine: v[key], official: r[COL[st]] });
      }
    }
  }
  // 6b. NYC household credit tables 4 to 6 (line 48 before the cap; the engine reports min(table, line 47a)), every row edge
  const cell = (row, size) => (size <= 7 ? row.by_household_size[size - 1] : row.by_household_size[6] + (size - 7) * row.each_additional_over_7);
  const edges = (t) => t.rows.flatMap((r) => [[r.over == null ? 1 : r.over + 1, r], [r.not_over, r]]).concat([[t.no_credit_over + 1, null]]);
  const ten = (n) => Array.from({ length: n }, () => ({ age: 10, student: false }));
  for (const [st, tab] of [['single', CT.nyc_household_table4_single], ['joint', CT.nyc_household_table5_mfj_hoh], ['hoh', CT.nyc_household_table5_mfj_hoh]]) {
    const name = `computeTaxes NYC home ${st}: NYC household credit table ${st === 'single' ? 4 : 5} (line 48, every row edge${st === 'single' ? '' : ', household size 1-9'})`;
    const dRange = st === 'single' ? [0] : st === 'hoh' ? [1, 2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 3, 4, 5, 6, 7];
    for (const [x, r] of edges(tab)) for (const d of dRange) {
      const size = st === 'single' ? 1 : d + (st === 'joint' ? 2 : 1);
      const table = r ? (st === 'single' ? r.credit : cell(r, size)) : 0;
      const { v } = homeRun('NYC', st, x, ten(d));
      const want = Math.min(table, v.nyc_tax_before_credits);
      rec(name, v.nyc_household_credit === want, { fagi: x, size, engine: v.nyc_household_credit, official_table: table, line47a: v.nyc_tax_before_credits });
    }
  }
  {
    const name = 'computeTaxes NYC home separate: NYC household credit table 6 (line 48 on each return, combined federal AGI at every row edge, household size 2-9)';
    for (const [x, r] of edges(CT.nyc_household_table6_mfs)) for (let d = 0; d <= 7; d++) {
      const inp = { ...base(2025, 'NY', Math.ceil(x / 2)), home: 'NYC', filingStatus: 'separate', dependents: ten(d) };
      inp.spouses[1] = { ...inp.spouses[0], salary: Math.floor(x / 2) };
      const res = E.computeTaxes(inp);
      for (const i of [0, 1]) {
        const v = res.returns[i].values, table = r ? cell(r, d + 2) : 0;
        rec(name, v.nyc_household_credit === Math.min(table, v.nyc_tax_before_credits),
            { combined_fagi: x, size: d + 2, return: i, engine: v.nyc_household_credit, official_table: table, line47a: v.nyc_tax_before_credits });
      }
    }
  }
  // 6c. NYC school tax credit, fixed amount (AGI 250,000 edge) and rate reduction (city taxable income bands), by status
  for (const st of ['joint', 'single', 'hoh', 'separate']) {
    const deps = st === 'hoh' ? hohDep : [], ex = deps.length * 1000;
    const name = `computeTaxes NYC home ${st}: NYC school tax credit lines 69 + 69a (IT-201-I 2025), fixed-amount and rate-reduction edges`;
    const rr = CT.nyc_school_rate_reduction[st];
    const tis = [0, 1, 5000, rr.t1 - 1, rr.t1, rr.t1 + 1, 100000, 249999, 499999, 500000, 500001, 800000];
    const agis = [249999, 250000, 250001, 499999, 500000, 500001];
    const cases = tis.map((ti) => ti + STD[st] + ex).concat(agis);
    for (const salary of cases) {
      const { v } = homeRun('NYC', st, salary, deps);
      const ti = v.nyc_taxable_income, agi = v.fed_agi;
      const fixed = agi <= CT.nyc_school_fixed.agi_not_over ? CT.nyc_school_fixed[st] : 0;
      const rate = ti > CT.nyc_school_rate_reduction.taxable_not_over || agi > CT.nyc_school_rate_reduction.income_not_over ? 0
        : ti <= rr.t1 ? Math.round(ti * rr.low_rate + 1e-9) : Math.round(rr.base + (ti - rr.t1) * rr.high_rate + 1e-9);
      rec(name, v.nyc_school_credit === fixed + rate, { agi, ti, engine: v.nyc_school_credit, official: fixed + rate, fixed, rate });
    }
  }
  // 6d. NYC EIC rate table (IT-215-I 2025 rate worksheet), every row edge and inside each ramp, through the engine's rate function
  {
    const C = E._internal.statusParams(2025, 'joint').nyc;
    const name = 'nycEicRate 2025: NYC EIC rate table (IT-215-I 2025), row edges +/- 1 and ramp points';
    const off = (x) => {
      const r = CT.nyc_eic_rate_table.find((q) => (q.from == null || x >= q.from) && (q.under == null || x < q.under));
      if (r.line2 == null) return r.rate;
      return Math.round((r.rate - Math.round((x - r.line2) * CT.nyc_eic_ramp_multiplier * 1e4) / 1e4) * 1e4) / 1e4;
    };
    const xs = new Set([0, 1, 4999]);
    for (const r of CT.nyc_eic_rate_table) for (const e of [r.from, r.under]) if (e != null) for (const k of [-1, 0, 1]) xs.add(e + k);
    for (const r of CT.nyc_eic_rate_table) if (r.line2 != null) for (let x = r.from; x < r.under; x += 97) xs.add(x);
    for (const x of [...xs].sort((a, b) => a - b)) { const e = E._internal.nycEicRate(x, C); rec(name, Math.abs(e - off(x)) < 1e-9, { x, engine: e, official: off(x) }); }
  }
  // 6e. NYC care credit limitation table (IT-216-I 2025 p.7), every row edge, through the engine's table lookup
  {
    const C = E._internal.statusParams(2025, 'joint').nyc;
    const name = 'nyCareTableLookup 2025: NYC child and dependent care credit limitation table (IT-216-I 2025 p.7), row edges';
    const off = (x) => CT.nyc_care_limitation_table.find((r) => (r[0] == null || x > r[0]) && (r[1] == null || x <= r[1]))[2];
    for (const r of CT.nyc_care_limitation_table) for (const e of [r[0], r[1]]) if (e != null) for (const k of [-1, 0, 1]) {
      const x = e + k, got = E._internal.nyCareTableLookup(x, C.careTable);
      rec(name, Math.abs(got - off(x)) < 1e-9, { x, engine: got, official: off(x) });
    }
    for (const x of [-5000, 0]) rec(name, Math.abs(E._internal.nyCareTableLookup(x, C.careTable) - 0.75) < 1e-9, { x, engine: E._internal.nyCareTableLookup(x, C.careTable), official: 0.75 });
  }
  // 6f. IT-270 income thresholds (by status column and dependents), through the engine's elimination credit at threshold
  //     edges: AGI = threshold gives the full credit (line 3 = 0, line 5 = 1), threshold + 1 gives 0.9998, + 5,001 gives none
  {
    const name = 'nycElimination 2025: IT-270-I 2025 line 2 income thresholds (threshold, +1, +5,000, +5,001; 1 to 9 dependents)';
    for (const st of ['joint', 'single', 'hoh', 'separate']) {
      const C = E._internal.statusParams(2025, st).nyc;
      const th = st === 'joint' ? CT.nyc_elimination_thresholds.joint : CT.nyc_elimination_thresholds.single_hoh_separate;
      for (let n = 1; n <= 9; n++) {
        const T0 = th[Math.min(n, th.length) - 1];
        for (const [dx, want] of [[0, 1000], [1, Math.round(1000 * Math.round(((5000 - 1) / 5000) * 1e4) / 1e4)], [5000, 0], [5001, 0]]) {
          const el = E._internal.nycElimination(T0 + dx, n, 0, 1000, 0, 0, C);
          const got = el ? el[11] : 0;
          rec(name, got === want, { status: st, dependents: n, agi: T0 + dx, threshold: T0, engine: got, official: want });
        }
      }
    }
  }
  // 6f2. New York State household credit tables 1 to 3 on IT-201 line 40 (NYS home; the engine reports min(table, line 39))
  {
    const H = JSON.parse(fs.readFileSync(path.join(OD, 'ny-household-credit-2025.json')));
    const hEdges = (t) => t.rows.flatMap((r) => [[r.over == null ? 1 : r.over + 1, r], [r.not_over, r]]).concat([[t.no_credit_over + 1, null]]);
    for (const [st, key] of [['single', 'table1_single'], ['joint', 'table2_mfj_hoh_qss'], ['hoh', 'table2_mfj_hoh_qss'], ['separate', 'table3_mfs']]) {
      const name = `computeTaxes NYS home ${st}: IT-201 line 40 household credit (IT-201-I 2025 table ${key.slice(5, 6)}), every row edge`;
      const dRange = st === 'single' ? [0] : st === 'hoh' ? [1, 3, 6, 8] : [0, 2, 5, 7];
      for (const [x, r] of hEdges(H[key])) for (const d of dRange) {
        const inp = { ...base(2025, 'NY', st === 'separate' ? Math.ceil(x / 2) : x), home: 'NY', filingStatus: st, dependents: ten(d) };
        if (st === 'separate') inp.spouses[1] = { ...inp.spouses[0], salary: Math.floor(x / 2) };
        const res = E.computeTaxes(inp);
        const size = st === 'single' ? 1 : d + (st === 'hoh' ? 1 : 2);
        const table = r ? ('credit' in r ? r.credit : cell(r, size)) : 0;
        for (const i of st === 'separate' ? [0, 1] : [0]) {
          const v = st === 'separate' ? res.returns[i].values : res.values;
          rec(name, v.ny_household_credit === Math.min(table, v.ny_tax_before_credits),
              { fagi: x, size, return: i, engine: v.ny_household_credit, official_table: table, line39: v.ny_tax_before_credits });
        }
      }
    }
  }
  // 6g. Y-203 2025 exclusion table (12 months) and line 6 rate, through computeTaxes at a NYS home with a Yonkers job
  {
    const name = 'computeTaxes NYS home single: Y-203 2025 line 4 exclusion table and line 6 (0.5%), Yonkers wages at every band edge';
    const ex = (w) => CT.yonkers_y203_exclusion_12_months.find((r) => w > r.over && (r.not_over == null || w <= r.not_over));
    for (const w of [1, 2999, 3000, 3001, 9999, 10000, 10001, 19999, 20000, 20001, 29999, 30000, 30001, 45000, 200000]) {
      const inp = { ...base(2025, 'NY', w), home: 'NY', filingStatus: 'single' };
      inp.spouses[0] = { ...inp.spouses[0], workInYonkers: true };
      const res = E.computeTaxes(inp), y = res.detail.yonkers;
      const p = y && y.people && y.people[0];
      const want = Math.round(Math.max(0, w - (ex(w) ? ex(w).exclusion : 0)) * CT.yonkers_y203_rate + 1e-9);
      rec(name, p && p['6'] === want, { wages: w, engine_line4: p && p['4'], engine_line6: p && p['6'], official_line6: want });
    }
  }
}

// 7. Pieces no outside tool checks (NJ-1040NR, IT-112-R, Y-203 at a New Jersey home, NJ-COJ with Yonkers): the hand-worked
// returns of docs/research/23-worked-returns-new-york-residents.md, households (b) and (d), every key the research lists.
{
  const sp = (ws, salary, k401, extra = {}) => ({ workState: ws, salary, k401, healthPremiums: 0, withheld: { fed: null, ny: null, nj: null }, ...extra });
  const hb = { ...base(2025, 'NJ', 0), home: 'NY', filingStatus: 'joint',
    spouses: [sp('NJ', 110000, 8000), sp('NY', 70000, 3000, { healthPremiums: 3000 })],
    dependents: [{ age: 3, student: false }, { age: 8, student: false }], childcare: 6000, interest: 1500, ordDividends: 2000,
    qualDividends: 1500, ltGains: 3000, propertyTax: 14000, mortgageInterest: 16000, donations: 4000 };
  const hd = { ...base(2025, 'NJ', 0), home: 'NJ', filingStatus: 'joint',
    spouses: [sp('NY', 85000, 5000, { workInYonkers: true }), sp('NJ', 60000, 2000)],
    dependents: [{ age: 10, student: false }], interest: 500, propertyTax: 11000 };
  const want = {
    b: { fed_total_tax: 12609, payroll_total: 14644, ny_tax: 2998, nyc_tax: 0, yonkers_tax: 0, nj_total_tax: 3963, total_tax: 34214,
         ny_deduction: 34000, ny_taxable_income: 136500, ny_tax_before_credits: 7508, ny_resident_credit: 3963, ny_income_taxed_by_nj: 102000,
         ny_escc: 307, ny_care_credit: 240, ny_eitc: 0, nj_gross_income: 175500, nj_nr_source_income: 102000, nj_exemptions: 5000,
         nj_taxable_income: 170500, nj_tax_before_credits: 6818, nj_nr_income_pct: 0.5812 },
    d: { fed_total_tax: 11168, payroll_total: 11974, ny_tax: 3784, yonkers_earnings_tax: 400, yonkers_tax: 400, nj_total_tax: 1722, total_tax: 29048,
         ny_tax_before_credits: 6552, ny_income_pct: 0.5776, yonkers_wages_a: 80000, nj_coj_credit: 2354, nj_income_taxed_by_ny: 80000,
         nj_property_deduction: 11000, nj_uses_property_deduction: true } };
  for (const [k, inp] of [['b', hb], ['d', hd]]) {
    const name = `computeTaxes: research 23 hand-worked household (${k}) 2025, every key the research lists`;
    let v;
    try { v = E.computeTaxes(inp).values; } catch (e) { results[name] = { error: String(e) }; continue; }
    for (const [key, w] of Object.entries(want[k])) rec(name, v[key] === w, { key, engine: v[key], hand: w });
  }
}

fs.writeFileSync(path.join(here, 'out/tables.json'), JSON.stringify(results, null, 1));
for (const [k, r] of Object.entries(results)) {
  if (r.pending) console.log(`PENDING  ${k}: ${r.pending}`);
  else if (r.error) console.log(`ERROR  ${k}: ${r.error}`);
  else console.log(`${r.matches}/${r.comparisons}  mismatches=${r.comparisons - r.matches}  ${k}`);
}
