// Exhaustive official-table checks of the engine's internal table functions, plus full computeTaxes
// runs at sampled rows. Official data: data/official_tables.json (extract_tables.py) and
// tests/oracle-data/{eic-2025,eic-2026,it216-2025}.json. Writes out/tables.json.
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

// 1. Every whole dollar of every table, against the engine's internal table functions.
for (const year of [2025, 2026]) {
  const P = E.PARAMS[year];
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
  const N = E.PARAMS[2025].ny, ny = T.ny2025;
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
  const EP = E.PARAMS[year].fed.eic;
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
  const C = E.PARAMS[2025].ny.care;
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
  const P = E.PARAMS[year];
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
  const v = E.computeTaxes(base(2025, 'NY', ti + E.PARAMS[2025].ny.stdDeduction)).values;
  rec('computeTaxes: ny_tax_before_credits at NY 2025 table rows (NY earner, TI = row edge)', v.ny_taxable_income === ti && v.ny_tax_before_credits === r[2],
      { ti, engine_ti: v.ny_taxable_income, engine: v.ny_tax_before_credits, official: r[2] });
}

fs.writeFileSync(path.join(here, 'out/tables.json'), JSON.stringify(results, null, 1));
for (const [k, r] of Object.entries(results)) console.log(`${r.matches}/${r.comparisons}  mismatches=${r.comparisons - r.matches}  ${k}`);
