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
// there (spec-filing-statuses-draft section 14: "The joint entries are today's values moved, unchanged").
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

// 5. Filing statuses single, hoh, separate (contract: docs/spec-filing-statuses-draft.md sections 2, 6, 8, 9, 11, 14).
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

fs.writeFileSync(path.join(here, 'out/tables.json'), JSON.stringify(results, null, 1));
for (const [k, r] of Object.entries(results)) {
  if (r.pending) console.log(`PENDING  ${k}: ${r.pending}`);
  else if (r.error) console.log(`ERROR  ${k}: ${r.error}`);
  else console.log(`${r.matches}/${r.comparisons}  mismatches=${r.comparisons - r.matches}  ${k}`);
}
