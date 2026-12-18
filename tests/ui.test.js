#!/usr/bin/env node
// UI checks for tax-calculator.html. No dependencies: runs the page's own scripts in Node's vm
// with a tiny fake document, plus real-browser smoke and phone-layout checks via headless Chrome.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const { execFileSync } = require('child_process');
const { build, renderPage, resolveStamp, stampHtml, COMMIT_URL_BASE, BUILD_PLACEHOLDER } = require('../build.js');

const ROOT = path.join(__dirname, '..');
// A fixed build stamp so the built page is the same on every machine and every day.
const FIXED_BUILD_DATE = '2026-12-10';
const FIXED_BUILD_SHA = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678';
process.env.BUILD_DATE = FIXED_BUILD_DATE;
process.env.BUILD_SHA = FIXED_BUILD_SHA;
const built = build();
const html = fs.readFileSync(built.out, 'utf8');
const template = fs.readFileSync(path.join(ROOT, 'src', 'page.html'), 'utf8');
console.log(`Engine under test: ${built.usingStub ? 'STUB (src/engine.stub.js)' : 'real (src/engine.js)'}`);

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`  ok   ${name}`); }
  catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e && e.stack || e).split('\n').slice(0, 4).join('\n       ')}`); }
}

// ---------- contract ----------
const PAYROLL_BASE = ['ss', 'medicare', 'ny_sdi', 'ny_pfl', 'nj_ui', 'nj_tdi', 'nj_fli'];
const KEYS = {
  fed: ['fed_wages', 'fed_agi', 'fed_std_deduction', 'fed_salt_deduction', 'fed_charity_deduction', 'fed_itemized_total',
    'fed_itemizes', 'fed_taxable_income', 'fed_regular_tax', 'fed_amt', 'fed_care_credit', 'fed_ctc_nonrefundable', 'fed_actc',
    'fed_eitc', 'fed_niit', 'fed_addl_medicare', 'fed_addl_medicare_withheld', 'fed_total_tax', 'fed_withheld', 'fed_balance'],
  payroll: PAYROLL_BASE.map(k => k + '_a').concat(PAYROLL_BASE.map(k => k + '_b'), ['payroll_total']),
  ny: ['ny_federal_agi', 'ny_source_income', 'ny_deduction', 'ny_itemizes', 'ny_exemptions', 'ny_taxable_income',
    'ny_tax_before_credits', 'ny_credits', 'ny_base_tax', 'ny_income_pct', 'ny_tax', 'ny_withheld', 'ny_balance'],
  nj: ['nj_gross_income', 'nj_exemptions', 'nj_property_deduction', 'nj_uses_property_deduction', 'nj_taxable_income',
    'nj_tax_before_credits', 'nj_coj_credit', 'nj_property_credit', 'nj_ctc', 'nj_eitc', 'nj_care_credit', 'nj_total_tax',
    'nj_withheld', 'nj_balance'],
  totals: ['total_tax', 'gross_income', 'effective_rate', 'take_home', 'donation_savings'],
  hsa: ['hsa_a', 'hsa_b', 'hsa_total'],
  healthFsa: ['health_fsa_a', 'health_fsa_b', 'health_fsa_total'],
  income: ['fed_wages_a', 'fed_wages_b', 'ny_source_wages_a', 'ny_source_wages_b', 'nj_wages_a', 'nj_wages_b',
    'investment_income', 'nj_income_taxed_by_ny']
};
const ALL_KEYS = [].concat(KEYS.fed, KEYS.payroll, KEYS.ny, KEYS.nj, KEYS.totals, KEYS.income, KEYS.hsa, KEYS.healthFsa);
const BOOL_TEXT = {
  fed_itemizes: ['Itemized deductions', 'Standard deduction'],
  ny_itemizes: ['Itemized deductions', 'Standard deduction'],
  nj_uses_property_deduction: ['Property tax deduction', '$50 property tax credit']
};
const CREDIT_KEYS = new Set(['fed_ctc_nonrefundable', 'fed_care_credit', 'fed_actc', 'fed_eitc', 'ny_credits', 'nj_coj_credit',
  'nj_property_credit', 'nj_ctc', 'nj_eitc', 'nj_care_credit',
  'ny_household_credit', 'ny_resident_credit', 'ny_escc', 'ny_care_credit', 'ny_eitc',
  'nyc_household_credit', 'nyc_school_credit', 'nyc_eitc', 'nyc_care_credit', 'nyc_elimination_credit']);
const BALANCE_KEYS = new Set(['fed_balance', 'ny_balance', 'nj_balance', 'nyc_balance', 'yonkers_balance']);
const DEFAULT_OPTIONS = { ny2026CharityUsesFederalFloor: false, niitStateTaxAllocation: 'prorate' };
// Age groups as the user brief defines them, with the representative age the page sends to the engine.
const GROUPS = [
  { id: 'dep-u6', age: 3, student: false, ages: [0, 5] },
  { id: 'dep-6-12', age: 9, student: false, ages: [6, 12] },
  { id: 'dep-13-16', age: 14, student: false, ages: [13, 16] },
  { id: 'dep-17-18', age: 17, student: false, ages: [17, 18] },
  { id: 'dep-college', age: 20, student: true, ages: [17, 21] },
  { id: 'dep-college-older', age: 22, student: true, ages: [22, 23] },
  { id: 'dep-adult', age: 30, student: false, ages: [19, 110], alsoStudents: [24, 110] }
];

function money(n) { const r = Math.round(n); return (r < 0 ? '-$' : '$') + Math.abs(r).toLocaleString('en-US'); }
// Page money to the cent ("$861.80"); balanceMoney keeps whole dollars as before and adds cents only when the amount has them
// (only the extra Social Security credit, docs/spec.md section 17.10, gives a balance cents).
function centsMoney(n) { const c = Math.round(Math.abs(n) * 100); return (n < 0 ? '-$' : '$') + Math.floor(c / 100).toLocaleString('en-US') + '.' + String(c % 100).padStart(2, '0'); }
function balanceMoney(n) { return Math.round(n * 100) % 100 === 0 ? money(n) : centsMoney(n); }
const SS_CREDIT_KEYS = new Set(['fed_excess_ss_credit', 'fed_excess_ss_credit_a', 'fed_excess_ss_credit_b']);
function unmoney(s) { const m = /^(-?)\$([\d,]+)$/.exec(s); assert.ok(m, 'not a dollar amount: ' + s); return (m[1] ? -1 : 1) * Number(m[2].replace(/,/g, '')); }
function changeText(n) {
  const r = Math.round(n);
  return r > 0 ? 'lowered by ' + money(r) : r < 0 ? 'raised by ' + money(-r) : 'no change';
}
// all: every engine value; with neither the property tax deduction nor a credit the page says "None".
// column: the cell sits under a "You", "Your spouse" or "Together" heading (filing separately), so a balance reads "Owes".
function expectedText(key, v, all, column) {
  if (key === 'nj_uses_property_deduction' && !v && all && Math.round(all.nj_property_credit) === 0) return 'None';
  if (key in BOOL_TEXT) return v ? BOOL_TEXT[key][0] : BOOL_TEXT[key][1];
  if (key === 'effective_rate') return (v * 100).toFixed(1) + '%';
  if (key === 'ny_income_pct' || key === 'nj_nr_income_pct') return (v * 100).toFixed(2) + '%';
  if (BALANCE_KEYS.has(key)) {
    const c = Math.round(v * 100);
    if (c > 0) return (column ? 'Owes ' : 'You owe ') + balanceMoney(c / 100);
    if (c < 0) return 'Refund of ' + balanceMoney(-c / 100);
    return '$0, nothing owed or refunded';
  }
  if (SS_CREDIT_KEYS.has(key)) return centsMoney(v);
  if (key === 'donation_savings') return changeText(v);
  if (CREDIT_KEYS.has(key) && v > 0) return '-' + money(v);
  return money(v);
}
const isCents = n => typeof n === 'number' && Number.isFinite(n) && Math.abs(Math.round(n * 100) - n * 100) < 1e-6;
function unescape(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}
function displayed(resultsHtml) {
  const out = {};
  const re = /data-key="([a-z0-9_]+)">([^<]*)</g;
  let m;
  while ((m = re.exec(resultsHtml))) out[m[1]] = unescape(m[2]);
  return out;
}
function section(h, startMarker) {
  const i = h.indexOf(startMarker);
  if (i < 0) return '';
  const end = h.indexOf('</details>', i);
  return h.slice(i, end < 0 ? undefined : end);
}
// The "All the numbers" card to its end: its table and "More numbers" are both folds (20.8.10 K2), so section() would stop at the first.
function cardAll(h) { const i = h.indexOf('id="card-all"'); return i < 0 ? '' : h.slice(i, h.indexOf('</section>', i)); }
function lineValues(h, rowId) {
  const out = {};
  const re = /data-line="([a-z_]+)">([^<]*)</g;
  const part = section(h, 'id="' + rowId + '"');
  let m;
  while ((m = re.exec(part))) out[m[1]] = unescape(m[2]);
  return out;
}

// ---------- fake DOM ----------
function makeElement(id) {
  const attrs = {}, listeners = {}, classes = new Set();
  const el = {
    id, value: '', checked: false, hidden: false, innerHTML: '', open: false,
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    dispatch(type, target) { (listeners[type] || []).forEach(fn => fn({ target: target || el, type })); },
    focus() {},
    classList: { contains: c => classes.has(c), add: c => classes.add(c) }
  };
  if (/^(s[01]-(salary|k401|health|healthfsa|hsa)|wh-(fed|ny|nj|nyc|yonkers)|childcare|dcfsa-amount|interest|ord-div|qual-div|st-gains|lt-gains|donations|property-tax|mortgage)$/.test(id)) {
    el.classList.add('money-input');
  }
  if (/^sp-wh-(fed|ny|nj|nyc|yonkers)$/.test(id)) el.classList.add('money-input');
  if (/^s[01]-ssw$/.test(id)) el.classList.add('money-input');
  if (/^s[01]-ps-(pay|td-\w+|pc-\w+)$/.test(id)) el.classList.add('money-input');
  if (/^s[01]-ps-(left|before|next)$/.test(id)) el.classList.add('whole-input');
  if (/^s[01]-nx-(pay|w4-step\w+|it-line[345]|nj-line5)$/.test(id)) el.classList.add('money-input');
  if (/^s[01]-nx-(paychecks|it-line[12]|nj-line4)$/.test(id)) el.classList.add('whole-input');
  if (/^s[01]-nx-it-(nypct|ykpct)$/.test(id)) el.classList.add('pct-input');
  if (/^share-/.test(id) || id === 'w4-share-pct') el.classList.add('pct-input');
  if (/^dep-/.test(id)) el.classList.add('count-input');
  return el;
}
function memoryStorage(initial) {
  const m = new Map(Object.entries(initial || {}));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _map: m };
}
function loadPage(engineOverride, opts = {}) {
  const els = new Map();
  const document = {
    getElementById(id) { if (!els.has(id)) els.set(id, makeElement(id)); return els.get(id); },
    readyState: 'complete'
  };
  const ctx = { document, console };
  ctx.globalThis = ctx;
  if (opts.storage) ctx.localStorage = opts.storage;
  if (opts.storageThrows) Object.defineProperty(ctx, 'localStorage', { get() { throw new Error('SecurityError'); } });
  vm.createContext(ctx);
  const engineSrc = html.match(/<script id="engine-script">([\s\S]*?)<\/script>/)[1];
  const uiSrc = html.match(/<script id="ui-script">([\s\S]*?)<\/script>/)[1];
  vm.runInContext(engineSrc, ctx, { filename: 'engine' });
  if (engineOverride) ctx.TaxEngine = engineOverride;
  vm.runInContext(uiSrc, ctx, { filename: 'ui' });
  const el = id => document.getElementById(id);
  return {
    ctx, el, ui: ctx.TaxUI,
    // year: switches the tax year first (as the year menu does), then the other fields are typed into that year.
    set(fields) {
      if ('year' in fields) ctx.TaxUI.switchYear(fields.year);
      for (const [id, v] of Object.entries(fields)) { if (id === 'year') continue; if (typeof v === 'boolean') el(id).checked = v; else el(id).value = v; }
    },
    // Type into a field as a user would: the form's input handler recalculates and saves.
    type(id, v) { el(id).value = v; el('inputs').dispatch('input', el(id)); },
    recalc() { return ctx.TaxUI.recalc(); },
    // Plain-object copy so deepStrictEqual does not trip over cross-realm prototypes.
    input() { return JSON.parse(JSON.stringify(ctx.TaxUI.gatherInput())); },
    engine: ctx.TaxEngine
  };
}

function blankSpouse(ws) {
  return { workState: ws, salary: 0, k401: 0, healthPremiums: 0, healthFsa: 0, hsa: 0, age55: false, withheld: { fed: null, ny: null, nj: null } };
}
function blankInput() {
  return {
    year: 2026, spouses: [blankSpouse('NY'), blankSpouse('NJ')], hsaCoverage: 'family', dcfsa: { amount: 0, spouse: 0 }, dependents: [],
    childcare: 0, interest: 0, ordDividends: 0, qualDividends: 0, stGains: 0, ltGains: 0,
    donations: 0, propertyTax: 0, mortgageInterest: 0, options: DEFAULT_OPTIONS
  };
}

function checkContractShape(input) {
  assert.deepStrictEqual(Object.keys(input).sort(), ['childcare', 'dcfsa', 'dependents', 'donations', 'hsaCoverage', 'interest', 'ltGains',
    'mortgageInterest', 'options', 'ordDividends', 'propertyTax', 'qualDividends', 'spouses', 'stGains', 'year'].sort());
  assert.ok(input.year === 2025 || input.year === 2026);
  assert.strictEqual(input.spouses.length, 2);
  for (const s of input.spouses) {
    assert.deepStrictEqual(Object.keys(s).sort(), ['age55', 'healthFsa', 'healthPremiums', 'hsa', 'k401', 'salary', 'withheld', 'workState']);
    assert.strictEqual(typeof s.age55, 'boolean');
    if (s.workState === 'none') assert.ok(s.hsa === 0 && s.age55 === false, 'no HSA for someone not working');
    assert.ok(['NY', 'NJ', 'none'].includes(s.workState));
    for (const k of ['salary', 'k401', 'healthPremiums', 'healthFsa', 'hsa']) assert.ok(isCents(s[k]), k);
    for (const k of ['fed', 'ny', 'nj']) assert.ok(s.withheld[k] === null || isCents(s.withheld[k]), 'withheld.' + k);
  }
  assert.deepStrictEqual(input.options, DEFAULT_OPTIONS);
  assert.ok(input.hsaCoverage === 'family' || input.hsaCoverage === 'self');
  assert.ok(input.dcfsa.spouse === 0 || input.dcfsa.spouse === 1);
  for (const d of input.dependents) {
    assert.ok(GROUPS.some(g => g.age === d.age && g.student === d.student), 'dependent is not a representative age: ' + JSON.stringify(d));
  }
}

// The donations box: every figure equals the engine run again with only the donation amount changed.
function checkDonationBox(page, run) {
  const E = page.ctx.TaxEngine, input = run.input, x = Math.max(0, input.donations), d = run.donation;
  const tax = amt => E.computeTaxes(Object.assign(JSON.parse(JSON.stringify(input)), { donations: amt })).values.total_tax;
  const exact = n => '$' + page.ui.formatMoneyInput(n);
  const box = unescape(page.el('donations-impact').innerHTML.replace(/<[^>]*>/g, ''));
  const saved = Math.round(tax(0) - tax(x));
  assert.strictEqual(d.saved, saved, 'saving shown vs engine');
  if (x > 0 && saved > 0) assert.ok(box.includes(`Giving ${exact(x)} saves ${money(saved)} in tax. Real cost to you: ${exact(x - saved)}.`), box);
  else if (x > 0 && saved < 0) assert.ok(box.includes(`Giving ${exact(x)} raises your tax by ${money(-saved)}. Real cost to you: ${exact(x - saved)}.`), box);
  else if (x > 0) assert.ok(box.includes(`Giving ${exact(x)} does not change your tax this year`) && box.includes(`Real cost to you: the full ${exact(x)}.`), box);
  else assert.ok(box.includes('Enter an amount or move the slider to see the tax saved.'), box);
  const more = Math.round((tax(x) - tax(x + 1000)) / 10);
  assert.strictEqual(d.more, more, 'per $100 figure vs engine');
  if (more > 0) assert.ok(new RegExp('(Each extra \\$100 from here saves|Each \\$100 more or less from here changes your tax by) about \\' + money(more) + '\\.').test(box), box);
  if (x >= 1000) assert.strictEqual(d.less, tax(x - 1000) - tax(x), '$1,000 less vs engine');
  assert.ok(d.bands.length >= 1 && d.bands.length <= 3, 'at most 3 bands');
  for (const b of d.bands) assert.strictEqual(Math.round(b.saved), Math.round(tax(b.from) - tax(b.to)), 'band saving vs engine');
  const range = page.el('donations-range');
  assert.strictEqual(range.getAttribute('aria-valuetext'), money(x));
  assert.ok(Number(range.getAttribute('max')) >= Math.max(10000, x), 'slider max covers the amount');
  assert.ok(!/—/.test(box), 'no em dash');
}

// Every contract key shown exactly once with the right formatting, and the breakdown adds up.
// The rendered page without the plan for next year (spec 18.11), whose 2027 heading and list name drafts and forms on purpose.
function withoutNextPlan(h) { const at = h.indexOf('<!--part:nx-head-->'); return at < 0 ? h : h.slice(0, at); }
function checkDisplay(page, run) {
  const h = run.html;
  const shown = displayed(h);
  const v = run.result.values;
  const input = run.input;
  for (const key of ALL_KEYS) {
    const count = (h.match(new RegExp('data-key="' + key + '"', 'g')) || []).length;
    assert.strictEqual(count, 1, `${key} shown ${count} times`);
    assert.strictEqual(shown[key], expectedText(key, v[key], v), `${key}: shown "${shown[key]}", engine ${v[key]}`);
  }
  // Values repeated in "All the numbers" are copies (no second data-key) and equal the original.
  const copyRe = /data-same-as="([a-z0-9_]+)">([^<]*)</g;
  let cm, copies = 0;
  while ((cm = copyRe.exec(h))) { copies++; assert.strictEqual(unescape(cm[2]), shown[cm[1]], `copy of ${cm[1]} differs from the original`); }
  assert.ok(copies > 0, 'no copies found');
  // The four rows of "Where the tax goes" add up to the total tax.
  assert.strictEqual(v.fed_total_tax + v.payroll_total + v.ny_tax + v.nj_total_tax, v.total_tax, 'four rows add up (engine)');
  assert.ok(h.includes('data-sum="total_tax">' + money(v.total_tax) + '<'), 'total row');
  const sumOf = o => Object.values(o).reduce((t, s) => t + (s.endsWith('%') ? 0 : unmoney(s)), 0);
  const fed = lineValues(h, 'row-fed'), pay = lineValues(h, 'row-payroll'), nj = lineValues(h, 'row-nj');
  assert.strictEqual(sumOf(fed), v.fed_total_tax, 'federal lines add up: ' + JSON.stringify(fed));
  assert.strictEqual(sumOf(pay), v.payroll_total, 'payroll lines add up: ' + JSON.stringify(pay));
  assert.strictEqual(sumOf(nj), v.nj_total_tax, 'New Jersey lines add up: ' + JSON.stringify(nj));
  for (const o of [fed, pay, nj]) for (const [k, s] of Object.entries(o)) assert.ok(s !== '$0', `zero line ${k} shown`);
  const anyNy = input.spouses.some(s => s.workState === 'NY');
  if (anyNy) {
    const ny = lineValues(h, 'row-ny');
    assert.strictEqual(ny.ny_income_pct, expectedText('ny_income_pct', v.ny_income_pct));
    assert.ok(h.includes('Figured on all your income, then cut to the share earned in New York.'));
  } else assert.ok(h.includes('Neither of you works in New York, so there is no New York tax.'));
  const njNoTax = v.nj_gross_income > 0 && v.nj_gross_income <= 20000;
  assert.ok(h.includes(njNoTax ? 'New Jersey charges no income tax when your New Jersey income is $20,000 or less.'
    : 'New Jersey taxes all your income, with a credit for New York tax on income both states tax.'));
  if (!(v.fed_addl_medicare > 0)) assert.ok(!/data-line="fed_addl_medicare"/.test(h));
  else assert.ok(h.includes('The extra Medicare tax is counted here, not under payroll taxes.'));

  // Engine warnings go into "Check your entries", unless a page check of the same kind already says it.
  for (const w of run.result.warnings) {
    const plain = page.ui.plainWarning(w), kind = page.ui.warningMeta(w).kind;
    if (plain === null) continue;
    const pageSaysIt = new RegExp('data-kind="' + kind + '" data-source="page"').test(h);
    assert.ok(pageSaysIt || unescape(h).includes(plain), `warning not shown: ${plain}`);
  }
  // Headline numbers and the check pill live in the header band; the list opens in the dropdown below it.
  assert.ok(/data-key="take_home"/.test(page.el('band-numbers').innerHTML) && /id="check-pill"/.test(page.el('band-checks').innerHTML), 'band holds numbers and the check pill');
  assert.ok(/id="checks"/.test(page.el('checks-drop').innerHTML) && !/id="checks"/.test(page.el('band-checks').innerHTML), 'check list in the dropdown');
  // Each tab gets its own result card.
  // The balances card also shows when only the extra Social Security credit is there (no withholding entered).
  const anyWithholding = input.spouses.some(s => Object.values(s.withheld).some(x => x !== null)) || v.fed_excess_ss_credit > 0;
  const slots = { 'res-income': 'card-income', 'res-family': 'card-family', 'res-expenses': 'card-deductions',
    'res-paid': anyWithholding ? 'card-balance' : 'card-balance-empty', 'res-full': 'card-breakdown', 'all-numbers': 'card-all', 'res-notes': 'notes' };
  for (const [slot, card] of Object.entries(slots)) assert.ok(page.el(slot).innerHTML.includes('id="' + card + '"'), `${card} in ${slot}`);
  assert.strictEqual(h.includes('id="card-balance"'), anyWithholding, '"At tax time" only with withholding');
  assert.ok(!h.includes('id="results"'), 'no results column');
  assert.ok(!h.includes('id="card-donations"'), 'the donation effect lives in the donations box, not in a result card');
  if (run.donation) checkDonationBox(page, run);
  assert.ok(h.includes('This is an estimate, not tax advice.'));
  assert.ok(h.includes('<summary>What this does not cover</summary>'));
  assert.ok(!h.includes('Saved in this browser only.'), 'the footer already says the numbers stay in this browser');
  // The plan for next year (spec 18.11 P4) is marked provisional on purpose; the results for the selected year never are.
  assert.ok(!/provisional/i.test(withoutNextPlan(h)), 'no provisional note in either year');
  assert.strictEqual(page.el('band').getAttribute('data-status'), 'ok');
}

// ---------- tests ----------
console.log('Static checks');
test('template has exactly one engine placeholder', () => assert.strictEqual(template.split('/*__ENGINE__*/').length, 2));
test('no em dashes in the page template', () => assert.ok(!template.includes('—')));
// The one URL on the page is the source link a person clicks; the icon is inline. Nothing is loaded from anywhere.
const SOURCE_URL = 'https://github.com/mbarany/tax-calculator';
const INLINE_ICON = /<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml;base64,[A-Za-z0-9+\/=]+">/;
test('no external resources or network calls', () => {
  assert.deepStrictEqual(template.match(/https?:\/\/[^\s"'<>)]*/gi), [SOURCE_URL], 'URL in template');
  assert.ok(template.includes('<a href="' + SOURCE_URL + '" id="source-link">'), 'the URL is only a plain link');
  assert.ok(!/<a\b[^>]*\b(target|ping)=/i.test(template), 'a normal link: no new window, no ping');
  assert.strictEqual((html.match(/<link\b/gi) || []).length, 1, 'one link tag: the inline icon');
  assert.ok(INLINE_ICON.test(html), 'icon is an inline data URI');
  assert.ok(!/<link\b|<img\b|<iframe\b|\ssrc\s*=|@import|url\(/i.test(html.replace(INLINE_ICON, '')), 'external resource tag in built page');
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|navigator\.sendBeacon|\bimport\s*\(/.test(html), 'network API in built page');
});
test('built page contains the expected engine', () => {
  assert.strictEqual(html.includes('STUB ENGINE. NOT REAL TAX MATH.'), built.usingStub);
});
test('default view has no tax jargon (outside the optional details)', () => {
  const visible = template.slice(template.indexOf('<body>'), template.indexOf('<div id="sections">'));
  const ui = template.slice(template.indexOf('function jobsHtml'), template.indexOf('function paycheckHtml'));
  for (const word of ['AGI', 'adjusted gross', 'FSA', 'W-2', 'itemiz', 'exemption', 'Form ', 'Schedule']) {
    assert.ok(!visible.includes(word) && !ui.includes(word), 'jargon in the default inputs: ' + word);
  }
});

console.log('Input building');
test('blank form builds the contract defaults (blank withholding -> null, empty numbers -> 0)', () => {
  const p = loadPage();
  const input = p.input();
  checkContractShape(input);
  assert.deepStrictEqual(input, blankInput());
});

test('filled-in household maps every field; counts become representative ages', () => {
  const p = loadPage();
  p.set({
    year: 2025, 's0-work': 'NY', 's1-work': 'NJ',
    's0-salary': '150,000', 's0-k401': '23,500', 's0-health': '2,400',
    'wh-fed': '29,000', 'wh-ny': '  ', 'wh-nj': '2,100',
    's1-salary': '$85,000', 's1-k401': '5000', 's1-health': '1,200.40',
    'dcfsa-amount': '5,000', 'dcfsa-spouse': '1', 'childcare': '8,000',
    'interest': '1,200', 'ord-div': '4,000', 'qual-div': '3,500', 'st-gains': '700', 'lt-gains': '12,000',
    'donations': '6,000', 'property-tax': '14,000', 'mortgage': '18,500',
    'dep-u6': '2', 'dep-6-12': '0', 'dep-13-16': '1', 'dep-17-18': '1', 'dep-college': '1', 'dep-college-older': '1', 'dep-adult': '1'
  });
  const input = p.input();
  checkContractShape(input);
  assert.deepStrictEqual(input, {
    year: 2025,
    spouses: [
      { workState: 'NY', salary: 150000, k401: 23500, healthPremiums: 2400, healthFsa: 0, hsa: 0, age55: false, withheld: { fed: 29000, ny: null, nj: 2100 } },
      { workState: 'NJ', salary: 85000, k401: 5000, healthPremiums: 1200.4, healthFsa: 0, hsa: 0, age55: false, withheld: { fed: null, ny: null, nj: null } }
    ],
    hsaCoverage: 'family',
    dcfsa: { amount: 5000, spouse: 1 },
    dependents: [{ age: 3, student: false }, { age: 3, student: false }, { age: 14, student: false }, { age: 17, student: false },
      { age: 20, student: true }, { age: 22, student: true }, { age: 30, student: false }],
    childcare: 8000, interest: 1200, ordDividends: 4000, qualDividends: 3500, stGains: 700, ltGains: 12000,
    donations: 6000, propertyTax: 14000, mortgageInterest: 18500, options: DEFAULT_OPTIONS
  });
  checkDisplay(p, p.recalc());
});

test('count fields: parsing, stepper buttons, floor at 0, cap at 20', () => {
  const p = loadPage();
  const f = p.ui;
  assert.strictEqual(f.parseCount(''), 0);
  assert.strictEqual(f.parseCount(' 3 '), 3);
  assert.strictEqual(f.parseCount('abc'), 0);
  assert.strictEqual(f.parseCount('-1'), 0);
  assert.strictEqual(f.parseCount('2.5'), 0);
  assert.strictEqual(f.parseCount('99'), 20);
  f.stepCount('dep-6-12', 1); f.stepCount('dep-6-12', 1); f.stepCount('dep-6-12', -1);
  assert.deepStrictEqual(p.input().dependents, [{ age: 9, student: false }]);
  f.stepCount('dep-6-12', -1); f.stepCount('dep-6-12', -1);
  assert.strictEqual(p.el('dep-6-12').value, '0');
  p.set({ 'dep-u6': '19' }); f.stepCount('dep-u6', 1); f.stepCount('dep-u6', 1);
  assert.strictEqual(p.el('dep-u6').value, '20');
  assert.strictEqual(p.input().dependents.length, 20);
});

test('stepper buttons in the page markup carry the group ids', () => {
  const p = loadPage();
  const deps = p.el('sections').innerHTML;
  for (const g of GROUPS) {
    assert.ok(deps.includes(`data-step="${g.id}" data-delta="-1"`) && deps.includes(`data-step="${g.id}" data-delta="1"`), g.id);
    assert.ok(deps.includes(`<label for="${g.id}">`), 'label for ' + g.id);
  }
  assert.ok(template.includes('Age at the end of the year.'));
});

test('your spouse not working, New Jersey only', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NJ', 's1-work': 'none', 's0-salary': '95,000', 's1-salary': '' });
  const input = p.input();
  assert.strictEqual(input.spouses[0].workState, 'NJ');
  assert.strictEqual(input.spouses[1].workState, 'none');
  const run = p.recalc();
  checkDisplay(p, run);
  assert.strictEqual(run.result.values.ny_tax, 0);
});

console.log('Results display');
test('blank form displays every key and the 2026 note', () => {
  const p = loadPage();
  checkDisplay(p, p.recalc());
});

test('render order: band numbers, checks, then one result card per tab, full breakdown last', () => {
  const p = loadPage();
  p.set({ 's0-salary': '300,000', 's1-salary': '250,000', 's0-k401': '99,000', 'donations': '5,000', 'wh-fed': '40,000' });
  const h = p.recalc().html;
  const at = s => { const i = h.indexOf(s); assert.ok(i >= 0, 'missing ' + s); return i; };
  const order = ['id="headline"', 'id="check-pill"', 'id="checks"', 'id="card-income"', 'id="card-family"', 'id="card-deductions"',
    'id="card-balance"', 'id="card-breakdown"', 'id="card-all"', 'id="notes"'];
  for (let i = 1; i < order.length; i++) assert.ok(at(order[i - 1]) < at(order[i]), order[i - 1] + ' before ' + order[i]);
  assert.ok(/<section class="card result" id="card-income">/.test(h), 'income result is a plain card');
  assert.ok(/<section class="card" id="card-all"><h2>All the numbers<\/h2>/.test(h), 'All the numbers is always shown, no toggle');
  assert.ok(!/data-open-key="(all|income)"/.test(h));
  assert.ok(/<details id="not-covered" data-open-key="notes">/.test(h), 'not covered collapsed by default');
  const headline = h.slice(at('id="headline"'), at('id="check-pill"'));
  for (const t of ['>Take-home<', '>Total tax<', '>Effective tax rate<']) assert.ok(headline.includes(t), t);
  assert.ok(!/class="hint"|<p\b/.test(headline), 'no sentences in the band');
  for (const t of ['Federal income tax', 'Paycheck taxes', 'New York income tax', 'New Jersey income tax']) {
    assert.ok(h.includes('<span class="label">' + t + '</span>'), t);
  }
});

test('expanded lines use plain labels and hide zeros', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '900,000', 's1-salary': '750,000', 'interest': '100,000', 'lt-gains': '400,000',
    'property-tax': '30,000', 'dep-u6': '1', 'dep-6-12': '1' });
  const run = p.recalc(), h = run.html;
  checkDisplay(p, run);
  assert.ok(h.includes('<th scope="row">Tax on investment income (3.8%)</th>'));
  assert.ok(h.includes('<th scope="row">Extra Medicare tax (0.9%)</th>'));
  assert.ok(h.includes('<th scope="row">Credit for New York tax</th>'));
  assert.ok(!/data-line="fed_eitc"/.test(h), 'zero earned income credit hidden');
  const low = loadPage();
  low.set({ 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '18,000', 's1-salary': '9,000', 'dep-u6': '1', 'dep-6-12': '1' });
  const lr = low.recalc();
  checkDisplay(low, lr);
  assert.ok(/data-line="fed_eitc">-\$/.test(lr.html), 'earned income credit shown at low income');
});

test('big withholding shows refunds; "assumed" only where blank', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '300,000', 's1-salary': '250,000',
    'wh-fed': '1,000,000', 'interest': '90,000' });
  const run = p.recalc();
  checkDisplay(p, run);
  assert.ok(run.result.values.fed_balance < 0, 'expected a federal refund');
  assert.ok(/class="refund" data-key="fed_balance">Refund of \$/.test(run.html));
  const rows = balanceRows(run);
  assert.ok(rows.fed.includes('Taken out:'), 'federal withholding was entered');
  assert.ok(rows.ny.includes('Blank, so assumed:'), 'New York withholding blank');
});

test('owed balance shows "You owe"', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NY', 's0-salary': '200,000', 'wh-fed': '0' });
  const run = p.recalc();
  checkDisplay(p, run);
  assert.ok(run.result.values.fed_balance > 0);
  assert.ok(/data-key="fed_balance">You owe \$/.test(run.html));
});

test('filing separately: each column of the two-return tables reads "Owes" or "Refund of", never "You owe"', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  p.set({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '200,000', 's1-salary': '150,000', 'wh-fed': '0', 'sp-wh-fed': '0', 'wh-nj': '0', 'sp-wh-nj': '0' });
  p.type('filing-status', 'separate');
  const run = p.recalc();
  assert.ok(run.result.returns[1].values.fed_balance > 0, 'spouse owes federal');
  for (const id of ['returns-summary', 'returns-balance', 'returns-full']) {
    const t = run.html.match(new RegExp('<table class="returns" id="' + id + '">[^]*?</table>'));
    assert.ok(t, id + ' shown');
    assert.ok(!/You owe/.test(t[0]), id + ': no "You owe" in a column');
    assert.ok(/data-label="Your spouse"><span data-return="1" data-r(key|copy)="fed_balance">Owes \$/.test(t[0]), id + ': spouse column says "Owes"');
    assert.ok(/data-label="Together"><span[^>]*data-(key|same-as)="fed_balance">Owes \$/.test(t[0]), id + ': together column says "Owes"');
  }
});

test('formatters: whole dollars, separators, negatives, rates', () => {
  const f = loadPage().ui;
  assert.strictEqual(f.fmtMoney(1234567.5), '$1,234,568');
  assert.strictEqual(f.fmtMoney(-1234), '-$1,234');
  assert.strictEqual(f.fmtMoney(0), '$0');
  assert.strictEqual(f.fmtMoney(-0.4), '$0');
  assert.strictEqual(f.fmtMoney(999), '$999');
  assert.strictEqual(f.fmtMoney(NaN), 'n/a');
  assert.strictEqual(f.fmtMoney(undefined), 'n/a');
  assert.strictEqual(f.fmtBalance(-2500).text, 'Refund of $2,500');
  assert.strictEqual(f.fmtBalance(2500).text, 'You owe $2,500');
  // Under a "You", "Your spouse" or "Together" column a balance reads "Owes", so the spouse column does not say "You owe".
  assert.deepStrictEqual([f.fmtBalance(2500, true).text, f.fmtBalance(-2500, true).text, f.fmtBalance(0, true).text],
    ['Owes $2,500', 'Refund of $2,500', '$0, nothing owed or refunded']);
  assert.strictEqual(f.fmtPct(0.12345, 1), '12.3%');
});

test('warnings are shown and escaped', () => {
  const fake = { computeTaxes: () => ({ values: { fed_balance: -5 }, warnings: ['Check <b>this</b> & that', 'Second warning'], detail: {} }) };
  const p = loadPage(fake);
  p.set({ 's0-salary': '50,000' });
  const run = p.recalc();
  assert.ok(run.html.includes('Check &lt;b&gt;this&lt;/b&gt; &amp; that'));
  assert.ok(run.html.includes('Second warning'));
  assert.ok(!run.html.includes('<b>this</b>'));
  assert.ok(run.html.includes('data-key="total_tax">n/a<'), 'missing keys show n/a rather than throwing');
});

console.log('All the numbers');
test('one comparison table: Federal | New York | New Jersey with shared rows, dashes, zero rows folded', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '180,000', 's1-salary': '95,000', 'property-tax': '14,000', 'mortgage': '20,000',
    'donations': '5,000', 'dep-u6': '1', 'childcare': '9,000', 'wh-fed': '40,000' });
  const run = p.recalc(), h = run.html, v = run.result.values;
  checkDisplay(p, run);
  const all = h.slice(h.indexOf('id="card-all"'));
  assert.ok(h.indexOf('id="card-all"') > h.indexOf('id="card-breakdown"'), 'All the numbers follows Where the tax goes');
  assert.ok(p.el('all-numbers').innerHTML.includes('id="card-all"'), 'in the Full breakdown tab');
  assert.ok(/<thead><tr><th><\/th><th class="num j-fed" scope="col">Federal<\/th><th class="num j-ny" scope="col">New York<\/th><th class="num j-nj" scope="col">New Jersey<\/th><\/tr><\/thead>/.test(all));
  const row = label => (all.match(new RegExp('<tr><th scope="row">' + label.replace(/[()$]/g, '\\$&') + '</th>(.*?)</tr>')) || [])[1];
  for (const [label, keys] of [['Total income', ['fed_agi', 'ny_federal_agi', 'nj_gross_income']],
    ['Taxable income', ['fed_taxable_income', 'ny_taxable_income', 'nj_taxable_income']],
    ['Tax before credits', ['fed_regular_tax', 'ny_tax_before_credits', 'nj_tax_before_credits']],
    ['Deduction used', ['fed_itemizes', 'ny_itemizes', 'nj_uses_property_deduction']]]) {
    const r = row(label);
    assert.ok(r, 'missing shared row ' + label);
    keys.forEach(k => assert.ok(r.includes('"' + k + '"'), label + ' has ' + k));
  }
  assert.ok(/<td class="num muted">-<\/td>/.test(row('Exemptions')), 'dash where a jurisdiction has no line');
  assert.ok(/data-same-as="fed_total_tax"/.test(row('Total tax')), 'total tax repeated as a copy');
  assert.ok(/data-same-as="fed_withheld"/.test(row('Taken out')), 'withholding repeated as a copy when the balance card shows it');
  assert.ok(v.fed_amt === 0 && !row('Minimum tax \\(AMT\\)') && /id="all-zero"[^]*data-key="fed_amt">\$0</.test(all), 'zero row folded into the $0 line');
  assert.ok(all.includes('<h3>Paycheck taxes, per person</h3>') && /scope="col">You<\/th><th class="num" scope="col">Your spouse</.test(all));
  assert.ok(!/<th scope="row">New York disability<\/th>/.test(all) || !(v.ny_sdi_a === 0 && v.ny_sdi_b === 0));
});
test('without withholding or donations, the table holds those keys itself', () => {
  const p = loadPage();
  p.set({ 's0-salary': '100,000' });
  const run = p.recalc();
  checkDisplay(p, run);
  const all = cardAll(run.html);
  for (const k of ['fed_withheld', 'ny_balance', 'donation_savings']) assert.ok(all.includes('data-key="' + k + '"'), k);
});
console.log('Robustness');
test('absurd text parses safely', () => {
  const f = loadPage().ui;
  assert.strictEqual(f.parseMoney('abc'), 0);
  assert.strictEqual(f.parseMoney('1e9'), 0);
  assert.strictEqual(f.parseMoney('-5,000'), -5000);
  assert.strictEqual(f.parseMoney('$ 12,345.67'), 12345.67);
  assert.strictEqual(f.parseMoney('1,234.5'), 1234.5);
  assert.strictEqual(f.parseMoney('.5'), 0.5);
  assert.strictEqual(f.parseMoney('12.3456'), 12.35);
  assert.strictEqual(f.formatMoneyInput(12345.6), '12,345.60');
  assert.strictEqual(f.formatMoneyInput(1000), '1,000');
  assert.strictEqual(f.formatMoneyInput(-5.05), '-5.05');
  assert.strictEqual(f.parseMoney('99999999999999999999999'), 999999999999);
  assert.strictEqual(f.parseMoney('<script>'), 0);
  assert.strictEqual(f.parseMoney(null), 0);
  assert.strictEqual(f.parseOptionalMoney('   '), null);
  assert.strictEqual(f.parseOptionalMoney('0'), 0);
});

test('absurd form values do not throw and still render', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NY', 's1-work': 'garbage', 's0-salary': '99999999999999999999', 's1-salary': '-50,000',
    's0-k401': '9,999,999', 'qual-div': '50,000', 'ord-div': '10', 'donations': '5,000,000',
    'st-gains': '-1', 'dcfsa-amount': '1,000,000', 'dcfsa-spouse': '7', 'wh-ny': '<img src=x>', 'dep-u6': 'lots', 'dep-adult': '1e5' });
  const input = p.input();
  checkContractShape(input);
  assert.strictEqual(input.spouses[1].workState, 'none');
  assert.deepStrictEqual(input.dependents, []);
  let run;
  assert.doesNotThrow(() => { run = p.recalc(); });
  assert.strictEqual(p.el('band').getAttribute('data-status'), 'ok', run.html.slice(0, 300));
  checkDisplay(p, run);
});

test('engine that throws shows an error message, page does not throw', () => {
  const p = loadPage({ computeTaxes: () => { throw new Error('boom'); } });
  let run;
  assert.doesNotThrow(() => { run = p.recalc(); });
  assert.ok(run.html.includes('Could not calculate: boom'));
  assert.strictEqual(p.el('band').getAttribute('data-status'), 'error');
});

test('renderResults copes with empty or missing results', () => {
  const p = loadPage();
  const input = p.input();
  assert.doesNotThrow(() => p.ui.renderResults({}, input));
  assert.doesNotThrow(() => p.ui.renderResults(null, input));
  assert.doesNotThrow(() => p.ui.renderResults({ values: {}, warnings: 'not an array' }, input));
});

console.log('HSA field, withholding, income by state');
test('HSA: one field per person, age box, coverage choice; employer money listed as not covered', () => {
  for (const s of ['<label for="\' + id + \'">HSA from your paycheck</label>', "Not your employer\\'s part",
    'Age 55 or older', "'Health plan coverage'", "'Family plan'", "'Self-only plans'"]) assert.ok(template.includes(s), 'template: ' + s);
  const p = loadPage();
  for (const s of p.input().spouses) assert.ok(s.hsa === 0 && s.age55 === false);
  assert.strictEqual(p.input().hsaCoverage, 'family');
  const h = p.recalc().html;
  assert.ok(h.includes('<li>HSA money from your employer, or put in outside your paycheck</li>'));
  assert.ok(!h.includes('Health savings account (HSA) contributions'), 'old not-covered line gone');
});

function balanceRows(run) {
  const balance = run.html.slice(run.html.indexOf('id="card-balance"'));
  const rowOf = j => (balance.match(new RegExp('<tr data-jurisdiction="' + j + '">[^]*?</tr>')) || [''])[0];
  return { fed: rowOf('fed'), ny: rowOf('ny'), nj: rowOf('nj') };
}
test('"assumed" only when that household withholding total is blank', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '120,000', 's1-salary': '90,000',
    'wh-fed': '', 'wh-ny': '6,000', 'wh-nj': '3,000' });
  let run = p.recalc();
  assert.deepStrictEqual(p.input().spouses.map(s => s.withheld), [{ fed: null, ny: 6000, nj: 3000 }, { fed: null, ny: null, nj: null }]);
  let rows = balanceRows(run);
  assert.ok(rows.fed.includes('Blank, so assumed:'), 'federal: both blank -> assumed');
  assert.ok(rows.ny.includes('Taken out:'), 'NY: one entered -> not assumed');
  assert.ok(rows.nj.includes('Taken out:'), 'NJ: one entered -> not assumed');
  checkDisplay(p, run);
  p.set({ 'wh-ny': '', 'wh-nj': '', 'wh-fed': '0' });
  rows = balanceRows(run = p.recalc());
  assert.ok(rows.fed.includes('Taken out:'), 'federal: a 0 entered counts as entered');
  assert.ok(rows.ny.includes('Blank, so assumed:') && rows.nj.includes('Blank, so assumed:'), 'state: both blank -> assumed');
  p.set({ 'wh-fed': '' });
  run = p.recalc();
  assert.ok(!run.html.includes('id="card-balance"'), 'no withholding at all -> no balances');
  assert.ok(run.html.includes('Enter what was taken out to see your refund or amount owed.'), 'hint instead');
  checkDisplay(p, run);
});

test('ny_income_pct is a fraction: 0.5714 shows as 57.14%', () => {
  const fake = { computeTaxes: () => ({ values: { ny_income_pct: 0.5714 }, warnings: [] }) };
  const p = loadPage(fake);
  assert.ok(p.recalc().html.includes('data-line="ny_income_pct">57.14%<'));
  assert.ok(p.recalc().html.includes('data-key="ny_income_pct">57.14%<'));
});

test('"Where your income is taxed" expander: rows, tags, columns, both-states line', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's0-health': '3,000', 's1-salary': '80,000',
    'interest': '2,000', 'lt-gains': '10,000' });
  const run = p.recalc();
  const v = run.result.values;
  checkDisplay(p, run);
  const card = section(run.html, 'id="card-income"');
  assert.ok(card.includes('<h2>Where your income is taxed</h2>'));
  assert.ok(p.el('res-income').innerHTML.includes('id="card-income"'), 'on the Income tab');
  assert.ok(/<th class="num" scope="col">Federal<\/th><th class="num" scope="col">New York<\/th><th class="num" scope="col">New Jersey<\/th>/.test(card));
  assert.ok(/id="income-row_a"><th scope="row">Your salary<span class="tag" data-work-state="NY">New York</.test(card));
  assert.ok(/id="income-row_b"><th scope="row">Your spouse&#39;s salary<span class="tag" data-work-state="NJ">New Jersey</.test(card) ||
    /id="income-row_b"><th scope="row">Your spouse's salary<span class="tag" data-work-state="NJ">New Jersey</.test(card));
  const cells = id => (card.match(new RegExp('id="' + id + '">[^]*?</tr>'))[0].match(/<td[^>]*>.*?<\/td>/g) || [])
    .map(c => unescape(c.replace(/<[^>]+>/g, '')));
  assert.deepStrictEqual(cells('income-row_a'), [money(v.fed_wages_a), money(v.ny_source_wages_a), money(v.nj_wages_a)]);
  assert.deepStrictEqual(cells('income-row_b'), [money(v.fed_wages_b), money(v.ny_source_wages_b), money(v.nj_wages_b)]);
  assert.deepStrictEqual(cells('income-row-inv'), [money(v.investment_income), 'not taxed', money(v.investment_income)]);
  assert.ok(!card.includes('note-row'), 'no note row under the table');
  assert.ok(card.includes('Taxed by both states: <strong><span data-key="nj_income_taxed_by_ny">' +
    money(v.nj_income_taxed_by_ny) + '</span></strong>'));
});

console.log('Result card per tab');
const FAMILY_KEYS = ['fed_ctc_nonrefundable', 'fed_actc', 'fed_eitc', 'fed_care_credit', 'ny_credits', 'nj_ctc', 'nj_eitc', 'nj_care_credit'];
test('Family tab: "Credits for your family" lists only the credits that apply, else one plain line', () => {
  for (const [fields, none] of [
    [{ 's0-salary': '60,000', 's1-salary': '20,000', 'dep-u6': '2', 'childcare': '8,000' }, null],
    [{ 's0-salary': '150,000', 's1-salary': '90,000' }, 'Add a child to see credits.'],
    [{ 's0-salary': '2,500,000', 's1-salary': '2,000,000', 'dep-13-16': '1' }, 'No family credits at your income.']]) {
    const p = loadPage(); p.set(fields);
    const run = p.recalc(), v = run.result.values;
    checkDisplay(p, run);
    const card = p.el('res-family').innerHTML;
    assert.ok(card.includes('<h2>Credits for your family</h2>'));
    const nonZero = FAMILY_KEYS.filter(k => !(k === 'ny_credits' && !run.input.spouses.some(s => s.workState === 'NY')) && v[k] !== 0);
    for (const k of FAMILY_KEYS) assert.strictEqual(new RegExp('data-(key|same-as)="' + k + '"').test(card), nonZero.includes(k), k + ' shown only when not zero');
    if (none) { assert.deepStrictEqual(nonZero, [], 'expected no credits'); assert.ok(card.includes(none), none); }
    else assert.ok(nonZero.length >= 2 && !card.includes('id="family-none"'));
  }
});
test('Expenses tab: "What your deductions did" shows federal standard vs itemized, New York and New Jersey choices', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NY', 's0-salary': '200,000', 's1-salary': '90,000', 'property-tax': '14,000', 'mortgage': '20,000', 'donations': '5,000' });
  const run = p.recalc(), v = run.result.values;
  checkDisplay(p, run);
  const card = p.el('res-expenses').innerHTML;
  for (const k of ['fed_itemizes', 'fed_std_deduction', 'fed_itemized_total', 'fed_salt_deduction', 'ny_itemizes', 'ny_deduction', 'nj_uses_property_deduction']) {
    assert.ok(new RegExp('data-(key|same-as)="' + k + '">').test(card), k);
  }
  assert.ok(/<h3>Federal<\/h3>/.test(card) && /<h3>New York<\/h3>/.test(card) && /<h3>New Jersey<\/h3>/.test(card));
  assert.ok(card.includes(v.fed_itemizes ? '>Itemized deductions<' : '>Standard deduction<'));
  assert.ok(!card.includes('id="card-donations"'), 'the donation effect is not repeated in this card');
  assert.ok(/Giving \$5,000 saves \$[\d,]+ in tax/.test(p.el('donations-impact').innerHTML.replace(/<[^>]*>/g, '')), 'it is in the donations box on this tab');
  p.set({ 's0-work': 'NJ', 'donations': '' });
  const card2 = (p.recalc(), p.el('res-expenses').innerHTML);
  assert.ok(!/<h3>New York<\/h3>/.test(card2) && !card2.includes('id="card-donations"'), 'no New York part without a New York job');
});
test('Taxes already paid tab: balances, or a hint when nothing was entered', () => {
  const p = loadPage();
  p.set({ 's0-salary': '150,000' });
  p.recalc();
  assert.ok(p.el('res-paid').innerHTML.includes('Enter what was taken out to see your refund or amount owed.'));
  p.set({ 'wh-fed': '20,000' });
  p.recalc();
  assert.ok(/id="card-balance"[^]*data-(key|same-as)="fed_balance"/.test(p.el('res-paid').innerHTML));
});
test('Full breakdown tab: Where the tax goes, then All the numbers, then What this does not cover', () => {
  const p = loadPage(); p.set({ 's0-salary': '150,000' }); p.recalc();
  const ids = ['res-full', 'all-numbers', 'res-notes'].map(id => p.el(id).innerHTML);
  assert.ok(ids[0].includes('id="card-breakdown"') && ids[1].includes('id="card-all"') && ids[2].includes('What this does not cover'));
  assert.ok(/<div id="res-full"><\/div><div id="all-numbers"><\/div><div id="res-notes"><\/div>/.test(p.el('sections').innerHTML), 'in that order in the last tab');
});

console.log('Donations, notes, warnings');
// A fake engine whose total tax is a known function of the donation amount.
function curvePage(taxOf, extra, donations) {
  const fake = { computeTaxes: inp => {
    const d = Math.max(0, inp.donations), t = Math.round(taxOf(d));
    const v = Object.assign({ total_tax: t, fed_total_tax: t, ny_tax: 0, nj_total_tax: 0, gross_income: 90000, donation_savings: Math.round(taxOf(0)) - t,
      fed_std_deduction: 30000, fed_itemized_total: 20000, fed_itemizes: false, fed_charity_deduction: Math.min(d, 2000), fed_taxable_income: 50000, fed_agi: 90000 }, extra || {});
    return { values: v, warnings: [], detail: { federal: { donationsAllowed: Math.round(d) } } };
  } };
  const p = loadPage(fake); p.set({ 's0-work': 'NY', donations });
  const run = p.recalc();
  return { p, run, box: unescape(p.el('donations-impact').innerHTML.replace(/<[^>]*>/g, '')) };
}
test('donations box wording: saves, raises, unchanged with the reason, rule of thumb and turning points', () => {
  let r = curvePage(d => 20000 - 0.3 * d, {}, '1,000');
  assert.ok(r.box.includes('Giving $1,000 saves $300 in tax. Real cost to you: $700.'), r.box);
  assert.ok(r.box.includes('Each $100 more or less from here changes your tax by about $30.'), r.box);
  assert.ok(r.box.includes('From $0 to $10,000, each $100 saves about $30.'), r.box);
  assert.ok(!r.run.html.includes('card-donations') && cardAll(r.run.html).includes('data-key="donation_savings">lowered by $300<'), 'one key, in All the numbers');
  r = curvePage(d => 5000 + 0.045 * d, {}, '1,000');
  assert.ok(r.box.includes('Giving $1,000 raises your tax by $45. Real cost to you: $1,045.'), r.box);
  r = curvePage(d => 20000 - 0.24 * Math.min(d, 2000) - 0.33 * Math.max(0, d - 6000), {}, '4,000');
  assert.ok(r.box.includes('Giving $4,000 saves $480 in tax. Real cost to you: $3,520.'), r.box);
  assert.ok(r.box.includes('Giving $1,000 more or less from here would not change your tax.'), r.box);
  assert.ok(r.box.includes('Up to $2,000, each $100 saves about $24.'), r.box);
  assert.ok(r.box.includes('From $2,000 to $6,000, giving more saves nothing, because without itemizing you can deduct at most $2,000 ' +
    'on top of the standard deduction ($28,000), and that is still more than your itemized total ($20,000).'), r.box);
  assert.ok(r.box.includes('Above $6,000, each $100 saves about $33.'), r.box);
  r = curvePage(d => 20000 - 0.24 * Math.min(d, 2000) - 0.33 * Math.max(0, d - 6000), {}, '6,000');
  assert.ok(r.box.includes('Each extra $100 from here saves about $33. Giving $1,000 less would not change your tax.'), r.box);
  r = curvePage(() => 9000, {}, '5,000');
  assert.ok(r.box.includes('Giving $5,000 does not change your tax this year, because without itemizing you can deduct at most $2,000 on top of the standard deduction ($28,000)'), r.box);
  assert.ok(r.box.includes('Giving up to $10,000 saves nothing, because'), r.box);
  assert.ok(!/By tax|shaded line/.test(r.box), 'no all-zero table or chart note');
  r = curvePage(() => 9000, { fed_charity_deduction: 0 }, '500.50');
  assert.ok(r.box.includes('Giving $500.50 does not change your tax this year, because the standard deduction ($30,000) is larger than your itemized total ($20,000). Real cost to you: the full $500.50.'), r.box);
  r = curvePage(d => 20000 - 0.3 * d, {}, '');
  assert.ok(r.box.includes('Enter an amount or move the slider to see the tax saved.'), r.box);
  assert.ok(!/By tax/.test(r.box), 'no tax-by-tax table at $0');
});
test('turning points: tax-table rounding of a few dollars per step never makes a fake band', () => {
  const noisy = d => 30000 - 0.22 * d + ((d / 100) % 2 ? 3 : -2) + ((d / 100) % 7 === 3 ? 4 : 0);
  const r = curvePage(noisy, {}, '3,000');
  assert.strictEqual(r.run.donation.bands.length, 1, JSON.stringify(r.run.donation.bands));
  assert.ok(r.box.includes('From $0 to $10,000, each $100 saves about $22.'), r.box);
});
test('donations box matches the engine for five households (real engine)', () => {
  const homes = [
    ['low income, standard deduction, 2025', { year: 2025, 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '45,000', 's1-salary': '30,000', 'donations': '1,500' }],
    ['low income, standard deduction, 2026', { year: 2026, 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '45,000', 's1-salary': '30,000', 'donations': '1,500' }],
    ['high income itemizer, property tax and mortgage', { year: 2026, 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '300,000', 's1-salary': '200,000',
      'property-tax': '15,000', 'mortgage': '20,000', 'donations': '12,345.67' }],
    ['high income itemizer, both in New Jersey', { year: 2026, 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '300,000', 's1-salary': '200,000',
      'property-tax': '15,000', 'mortgage': '20,000', 'donations': '12,345.67' }],
    ['zero donations', { year: 2026, 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '120,000', 's1-salary': '80,000' }]
  ];
  const boxes = {}, runs = {};
  for (const [name, f] of homes) {
    const p = loadPage(); p.set(f);
    const run = p.recalc();
    checkDisplay(p, run);
    boxes[name] = unescape(p.el('donations-impact').innerHTML.replace(/<[^>]*>/g, ''));
    runs[name] = { run, E: p.ctx.TaxEngine };
  }
  // The 0.5% floor is federal only (spec "New York nonresident rules", IT-196): New York still deducts the first $2,500, so that band saves a little, never "nothing".
  const nyHome = boxes['high income itemizer, property tax and mortgage'];
  assert.ok(/Up to \$2,500, each \$100 saves about \$\d\./.test(nyHome), nyHome);
  assert.ok(!/only donations above/.test(nyHome), nyHome);
  const { run: nyRun, E } = runs['high income itemizer, property tax and mortgage'];
  assert.strictEqual(nyRun.input.options.ny2026CharityUsesFederalFloor, false);
  const nyAt = d => E.computeTaxes(Object.assign(JSON.parse(JSON.stringify(nyRun.input)), { donations: d })).values.ny_tax;
  assert.ok(nyHome.includes('New York taxlowered by ' + money(nyAt(0) - nyAt(12345.67))), nyHome);
  const njHome = boxes['high income itemizer, both in New Jersey'];
  assert.ok(/The first \$2,500 saves nothing, because when you itemize on your federal return in 2026, only donations above \$2,500 \(0\.5% of your income\) count\./.test(njHome), njHome);
  const low25 = boxes['low income, standard deduction, 2025'];
  assert.ok(/Giving \$1,500 does not change your tax this year, because the standard deduction \(\$[\d,]+\) is larger than your itemized total \(\$[\d,]+\)\./.test(low25), low25);
  assert.ok(/(The first|Giving up to) \$[\d,]+ saves nothing, because the standard deduction/.test(low25), low25);
  assert.ok(/Giving \$1,500 saves \$\d+ in tax/.test(boxes['low income, standard deduction, 2026']), 'the 2026 deduction without itemizing');
});
test('every engine call from the page sends ny2026CharityUsesFederalFloor false (main, donation scan, HSA, slider)', () => {
  const real = loadPage().ctx.TaxEngine, calls = [];
  const spy = Object.assign({}, real, { computeTaxes(input) { calls.push(JSON.parse(JSON.stringify(input.options))); return real.computeTaxes(input); } });
  const p = loadPage(spy);
  p.set({ year: 2026, 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '185,000', 's1-salary': '96,000', 's0-hsa': '4,300',
    'property-tax': '14,000', 'mortgage': '16,000' });
  p.type('donations', '6,000');
  const range = p.el('donations-range'); range.value = '9000'; p.el('inputs').dispatch('input', range);
  p.el('inputs').dispatch('change', range);
  p.type('donations', '3,000');
  assert.ok(calls.length > 20, 'scan, HSA and what-if calls seen: ' + calls.length);
  for (const o of calls) assert.deepStrictEqual(o, { ny2026CharityUsesFederalFloor: false, niitStateTaxAllocation: 'prorate' });
});
test('New Jersey income at or below $20,000: no New Jersey income tax, one plain line says why', () => {
  const NJ_LINE = 'New Jersey charges no income tax when your New Jersey income is $20,000 or less.';
  const at = (salary, s0work) => {
    const p = loadPage(); p.set({ year: 2026, 's0-work': s0work || 'NJ', 's1-work': 'none', 's0-salary': salary, 'dep-u6': '1', 'property-tax': '4,000' });
    const run = p.recalc(); checkDisplay(p, run);
    return { h: run.html, v: run.result.values };
  };
  const low = at('18,000');
  assert.strictEqual(low.v.nj_gross_income, 18000);
  assert.strictEqual(low.v.nj_tax_before_credits, 0);
  assert.ok(low.v.nj_total_tax <= 0, 'credits only: ' + low.v.nj_total_tax);
  const nj = section(low.h, 'id="row-nj"');
  assert.ok(nj.includes('<p class="hint" id="method-nj">' + NJ_LINE + '</p>'), nj);
  assert.ok(!/credit for New York tax/.test(nj), 'no New York credit sentence');
  assert.ok(low.h.includes('data-key="nj_total_tax">' + money(low.v.nj_total_tax) + '<'), 'New Jersey row shows the engine amount');
  assert.ok(low.h.includes('data-key="nj_uses_property_deduction">None<'), 'no property tax benefit at this income');
  const lowNy = at('18,000', 'NY');
  assert.ok(lowNy.h.includes(NJ_LINE) && lowNy.h.includes('Taxed by both states: <strong>'), 'no "New Jersey credits" wording');
  for (const s of ['20,500', '20,001']) {
    const above = at(s);
    assert.ok(above.v.nj_tax_before_credits > 0, s + ' pays New Jersey tax');
    assert.ok(!above.h.includes(NJ_LINE), s + ': line not shown');
    assert.ok(above.h.includes('New Jersey taxes all your income, with a credit for New York tax on income both states tax.'), s);
  }
});
// Where the tax goes: a paycheck tax line paid by one person carries that person's tag; paid by both, it shows both shares.
function payrollOwners(fields) {
  const p = loadPage(); p.set(Object.assign({ year: 2026 }, fields));
  const run = p.recalc(), v = p.engine.computeTaxes(run.input).values, out = {};
  const re = /<tr><th scope="row">([^<]*)(<span class="(tag|hint line-shares)"[^>]*>([^<]*)<\/span>)?<\/th><td class="num" data-line="([a-z_]+)">/g;
  let m;
  while ((m = re.exec(section(run.html, 'id="row-payroll"')))) out[m[5]] = { tag: m[3] === 'tag' ? m[4] : null, shares: m[3] === 'tag' ? null : (m[4] || null) };
  for (const row of ['row-fed', 'row-ny', 'row-nj']) assert.ok(!/class="tag"|line-shares/.test(section(run.html, 'id="' + row + '"')), row + ': household lines never tagged');
  return { out, v };
}
test('Where the tax goes: paycheck tax lines name who paid them', () => {
  let { out, v } = payrollOwners({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '185,000', 's1-salary': '96,000' });
  assert.deepStrictEqual([out.ny_payroll.tag, out.nj_payroll.tag], ['You', 'Your spouse']);
  assert.strictEqual(out.ss.shares, 'You ' + money(v.ss_a) + ' · Your spouse ' + money(v.ss_b));
  assert.strictEqual(out.medicare.shares, 'You ' + money(v.medicare_a) + ' · Your spouse ' + money(v.medicare_b));
  assert.ok(out.ss.tag === null && out.medicare.tag === null, 'no tag when both paid');
  ({ out } = payrollOwners({ 's0-work': 'NJ', 's1-work': 'NY', 's0-salary': '185,000', 's1-salary': '96,000' }));
  assert.deepStrictEqual([out.ny_payroll.tag, out.nj_payroll.tag], ['Your spouse', 'You'], 'swapped');
  ({ out, v } = payrollOwners({ 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '120,000', 's1-salary': '80,000' }));
  assert.ok(!out.nj_payroll, 'no New Jersey payroll line');
  for (const k of ['ss', 'medicare', 'ny_payroll']) assert.ok(out[k].tag === null && /^You \$[\d,]+ · Your spouse \$[\d,]+$/.test(out[k].shares), k + ': ' + JSON.stringify(out[k]));
  assert.strictEqual(out.ny_payroll.shares, 'You ' + money(v.ny_sdi_a + v.ny_pfl_a) + ' · Your spouse ' + money(v.ny_sdi_b + v.ny_pfl_b));
  ({ out } = payrollOwners({ 's0-work': 'none', 's1-work': 'NJ', 's0-salary': '', 's1-salary': '96,000' }));
  for (const k of Object.keys(out)) assert.strictEqual(out[k].tag, 'Your spouse', k);
  assert.deepStrictEqual(Object.keys(out).sort(), ['medicare', 'nj_payroll', 'ss']);
});
// Band edges are found inside the slider step: each printed edge is within $10 of the amount brute force over the engine finds,
// and a rate of $1 per $100 is printed only when the engine really saves that much there.
function bandLines(p) {
  return unescape(p.el('donations-impact').innerHTML).match(/<li>[^<]*<\/li>/g).map(l => l.replace(/<\/?li>/g, ''));
}
function edgeCheck(fields, truth) {
  const p = loadPage(); p.set(fields);
  const run = p.recalc(), input = run.input, lines = bandLines(p), E = p.ctx.TaxEngine;
  const at = d => E.computeTaxes(Object.assign(JSON.parse(JSON.stringify(input)), { donations: d })).values;
  let found = null;
  for (let d = 0; d <= run.donation.scale.max && found === null; d++) if (truth(at(d), d)) found = d;
  assert.ok(found !== null, 'brute force found the edge');
  assert.ok(found % run.donation.scale.step !== 0, `edge ${found} must fall inside a slider step of ${run.donation.scale.step}`);
  const edges = run.donation.bands.slice(1).map(b => b.from);
  assert.ok(edges.some(e => Math.abs(e - found) <= 10), `edges ${edges} vs brute force ${found}: ${lines.join(' | ')}`);
  assert.ok(lines.some(l => [...l.matchAll(/\$([\d,]+)/g)].some(m => Math.abs(Number(m[1].replace(/,/g, '')) - found) <= 10)), lines.join(' | '));
  const t0 = at(0).total_tax;
  run.donation.bands.forEach((b, i) => {
    const m = /each \$100 saves about \$(\d+)\./.exec(lines[i]);
    if (!m || Number(m[1]) >= 2) return;
    const a = b.from + 20, z = b.to - 20, rate = ((t0 - at(z).total_tax) - (t0 - at(a).total_tax)) / (z - a) * 100;
    assert.strictEqual(Math.round(rate), Number(m[1]), `"${lines[i]}" vs brute force ${rate}`);
  });
  return lines;
}
test('band edges: 2026 itemizer whose 0.5% floor is not on a slider step says the exact floor saves nothing', () => {
  const fields = { year: 2026, 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '163,700', 's1-salary': '90,000', 'property-tax': '14,000',
    'mortgage': '16,000', 'donations': '4,000' };
  const lines = edgeCheck(fields, v => v.fed_itemizes && v.fed_charity_deduction > 0);
  assert.ok(/^The first \$1,26\d saves nothing, because when you itemize on your federal return in 2026, only donations above \$1,26\d \(0\.5% of your income\) count\.$/.test(lines[0]), lines[0]);
  assert.ok(/^Above \$1,26\d, each \$100 saves about \$2\d\.$/.test(lines[1]), lines[1]);
  assert.ok(!lines.some(l => /saves about \$1\./.test(l)), lines.join(' | '));
  // With a New York job, New York deducts the gifts below the federal floor (spec "New York nonresident rules", IT-196), so that band saves a little.
  const ny = edgeCheck(Object.assign({}, fields, { 's0-work': 'NY' }), v => v.fed_itemizes && v.fed_charity_deduction > 0);
  assert.ok(/^Up to \$1,26\d, each \$100 saves about \$[2-9]\.$/.test(ny[0]), ny[0]);
  assert.ok(/^Above \$1,26\d, each \$100 saves about \$2\d\.$/.test(ny[1]), ny[1]);
  // The screenshot household: the scan step of $250 straddles its floor.
  const shot = edgeCheck({ year: 2026, 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '185,000', 's1-salary': '96,000', 's0-k401': '23,500', 's1-health': '4,800',
    'dep-u6': '1', 'dep-6-12': '1', 'childcare': '12,000', 'dcfsa-amount': '5,000', 'property-tax': '14,000', 'mortgage': '16,000', 'donations': '6,000',
    'interest': '2,400', 'wh-fed': '38,000', 'wh-ny': '9,800', 'wh-nj': '2,100', 's0-hsa': '4,300', 's1-hsa': '4,250' }, v => v.fed_itemizes && v.fed_charity_deduction > 0);
  assert.ok(/^Up to \$1,208, each \$100 saves about \$\d\. \| Above \$1,208, each \$100 saves about \$2\d\.$/.test(shot.join(' | ')), shot.join(' | '));
});
test('band edges: 2026 non-itemizer past the $2,000 cap, where itemizing starts inside a slider step', () => {
  const lines = edgeCheck({ year: 2026, 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '519,558', 's1-salary': '30,721', 'property-tax': '15,762', 'donations': '500' },
    v => v.fed_itemizes);
  assert.ok(lines[0].startsWith('Up to $2,000, each $100 saves about $'), lines[0]);
  assert.ok(/^From \$2,000 to \$10,1\d0, giving more saves nothing, because without itemizing you can deduct at most \$2,000/.test(lines[1]), lines[1]);
  assert.ok(/^Above \$10,1\d0, each \$100 saves about \$3\d\.$/.test(lines[2]), lines[2]);
});
test('band edges: 2025 household whose itemizing starts inside a slider step', () => {
  const lines = edgeCheck({ year: 2025, 's0-work': 'NY', 's1-work': 'none', 's0-salary': '189,255', 'property-tax': '1,390', 'mortgage': '11,126', 'donations': '3,037' },
    v => v.fed_itemizes);
  assert.ok(/^Above \$8,8[89]0, each \$100 saves about \$3\d\.$/.test(lines[lines.length - 1]), lines.join(' | '));
});
test('band edges: rounding noise of a dollar or two at the edge never prints "$1 per $100" (2025 and 2026)', () => {
  for (const year of [2025, 2026]) {
    for (const [sal, prop] of [['163,700', '14,000'], ['241,300', '9,000'], ['97,450', '6,500']]) {
      const p = loadPage(); p.set({ year, 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': sal, 's1-salary': '40,000', 'property-tax': prop, 'mortgage': '12,000', 'donations': '3,000' });
      const run = p.recalc(), E = p.ctx.TaxEngine, input = run.input;
      const tax = d => E.computeTaxes(Object.assign(JSON.parse(JSON.stringify(input)), { donations: d })).values.total_tax;
      bandLines(p).forEach((l, i) => {
        const m = /saves about \$(\d+)\./.exec(l), b = run.donation.bands[i];
        if (!m || Number(m[1]) >= 2) return;
        const rate = (tax(b.from + 20) - tax(b.to - 20)) / (b.to - b.from - 40) * 100;
        assert.strictEqual(Math.round(rate), Number(m[1]), `${year} ${sal}: "${l}" vs brute force ${rate}`);
      });
    }
  }
});
test('slider and number box stay in sync both ways; cents typed are kept; the range does not jump while sliding', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.set({ 's0-salary': '60,000', 's1-salary': '30,000' });
  p.type('donations', '2,500.50');
  const range = p.el('donations-range');
  assert.strictEqual(range.value, '2500.5');
  assert.strictEqual(p.el('donations').value, '2,500.50', 'typed cents untouched');
  assert.deepStrictEqual([range.getAttribute('max'), range.getAttribute('step'), range.getAttribute('aria-valuetext')], ['10000', '100', '$2,501']);
  range.value = '9800'; p.el('inputs').dispatch('input', range);
  assert.strictEqual(p.el('donations').value, '9,800');
  assert.strictEqual(p.input().donations, 9800);
  assert.strictEqual(range.getAttribute('max'), '10000', 'max unchanged while dragging');
  assert.ok(p.el('band-numbers').innerHTML.includes(money(p.engine.computeTaxes(p.input()).values.total_tax)), 'header totals follow the slider');
  p.el('inputs').dispatch('pointerdown', range);
  p.el('inputs').dispatch('change', range);
  assert.strictEqual(range.getAttribute('max'), '20000', 'max recomputed at the end of a drag (twice the amount)');
  assert.strictEqual(JSON.parse(storage.getItem(p.ui.STORAGE_KEY)).years['2026'].donations, '9,800', 'slider value saved');
  p.type('donations', '75,000');
  assert.deepStrictEqual([range.getAttribute('max'), range.getAttribute('step'), range.value], ['150000', '500', '75000'], 'typed amount above the max raises it');
  p.type('s0-salary', '2,000,000');
  assert.strictEqual(range.getAttribute('max'), '250000', 'income change recomputes the max (a tenth of income)');
  const q = loadPage(null, { storage });
  assert.deepStrictEqual([q.el('donations').value, q.el('donations-range').value], ['75,000', '75000'], 'restored after reload');
  assert.strictEqual(q.ui.donationScale(0, 0).max, 10000);
  assert.ok(q.ui.donationScale(0, 1e12).max / q.ui.donationScale(0, 1e12).step <= 400, 'huge incomes keep about 400 slider positions');
});
test('donation breakdown by jurisdiction adds up to donation_savings (real engine)', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '180,000', 's1-salary': '95,000', 'donations': '25,000',
    'property-tax': '16,000', 'mortgage': '22,000' });
  const run = p.recalc();
  const b = p.ui.donationBreakdown(run.result.values, run.noDonation);
  assert.strictEqual(b.fed + b.ny + b.nj, run.result.values.donation_savings);
  assert.ok(run.result.values.donation_savings > 0);
  checkDisplay(p, run);
});
test('Not covered list: SPEC scope plus age, SSN and HSA items', () => {
  const h = loadPage().recalc().html;
  for (const item of ['Filing separately', 'Part-year residents', 'Self-employment income', 'Capital losses',
    'Either spouse younger than 25 or 65 and older (assumes both are 25 to 64)',
    'Deductions for tips, overtime and car loan interest', 'Yonkers tax', 'days worked from home',
    // docs/spec.md section 17.10: the two-employer item became five once extra Social Security is counted under Less common situations.
    'More than one employer per spouse, apart from extra Social Security (enter total pay from all jobs as the salary)',
    'New Jersey unemployment, disability and family leave over the yearly maximum from two or more employers (it comes back on your New Jersey return)',
    'New York disability and paid family leave taken out by two employers (not refunded on your return; ask your employers to share the disability amount)',
    'Extra Social Security or Medicare taken out by one employer (ask it to pay you back; it does not come back on your return)',
    'Social Security and Medicare owed on tips, on life insurance your employer could not collect it on, or on pay from a job that wrongly treated you as a contractor',
    'Donated items and donor-advised fund gifts', 'Donation carryovers', 'Medical expense deductions', '529',
    'Private disability or family leave plans', 'HSA money from your employer, or put in outside your paycheck', 'Children without a Social Security number']) {
    assert.ok(section(h, 'id="not-covered"').includes(item), 'not covered: ' + item);
  }
  assert.ok(!section(h, 'id="not-covered"').includes('comes back when you file and is not counted here'), 'the old two-employer item is gone');
});
test('engine warnings are rewritten in plain words', () => {
  const f = loadPage().ui;
  assert.strictEqual(f.plainWarning('Provisional: NY 2026 forms not yet published; NY 2026 computed from enacted law.'), null);
  assert.strictEqual(f.plainWarning('Spouse 1 401(k) above the 2026 elective deferral limit of $24500.'),
    'Your 401(k) contributions are above the 2026 limit of $24,500. The amount you entered is still used.');
  assert.strictEqual(f.plainWarning('Spouse 2 NY withholding was negative; set to 0.'), "Your spouse's New York withholding was negative, so $0 was used.");
  assert.strictEqual(f.plainWarning('Spouse 2 has no work state; salary ignored.'), 'Your spouse\'s job is set to "Not working", so that salary is ignored.');
  assert.strictEqual(f.plainWarning('Interest was negative; set to 0.'), 'Interest was negative, so $0 was used.');
  for (const w of ['Donations above 60% of federal AGI; clamped to $1234 (carryovers not modelled).',
    'Part of the dependent care FSA ($500) is not excludable and is added to wages (Form 2441 line 26).',
    'Dependent care FSA above the 2026 limit of $7500; clamped to the limit.', 'Dependent care FSA entered but no dependent under 13.']) {
    // "FSA" is the name the form now uses (Dependent care FSA, Health FSA), so it is allowed; the old "account" wording is not.
    assert.ok(!/AGI|modelled|Form 2441|clamped|dependent care account/i.test(f.plainWarning(w)), f.plainWarning(w));
    assert.ok(/dependent care FSA/.test(f.plainWarning(w)) || /^Donations/.test(w), f.plainWarning(w));
  }
});


console.log('HSA');
const textOf = h => unescape(h.replace(/<[^>]*>/g, ''));
test('HSA inputs feed the engine input per spouse; age box per spouse; coverage is household-wide', () => {
  const p = loadPage();
  p.set({ 's0-salary': '150,000', 's1-salary': '90,000', 's0-hsa': '4,000', 's1-hsa': '$3,000.50', 's1-age55': true, 'hsa-coverage': 'self' });
  const input = p.input();
  checkContractShape(input);
  assert.deepStrictEqual(input.spouses.map(s => [s.hsa, s.age55]), [[4000, false], [3000.5, true]]);
  assert.strictEqual(input.hsaCoverage, 'self');
  p.set({ 'hsa-coverage': 'family', 's0-age55': true, 's1-age55': false });
  assert.deepStrictEqual(p.input().spouses.map(s => s.age55), [true, false]);
  assert.strictEqual(p.input().hsaCoverage, 'family');
  p.set({ 's0-hsa': 'abc' });
  assert.strictEqual(p.input().spouses[0].hsa, 0, 'unreadable amount sends 0');
  const run = p.recalc();
  assert.ok(run.checks.some(c => c.field === 's0-hsa' && c.kind === 'bad-entry' && c.level === 'problem'), 'unreadable amount flagged');
});
test('a person who is not working: HSA inputs hidden and sent as 0 / unchecked, like the New York withholding field', () => {
  const p = loadPage();
  p.set({ 's0-salary': '150,000', 's1-work': 'none', 's1-hsa': '5,000', 's1-age55': true });
  p.recalc();
  assert.strictEqual(p.el('s1-hsa-field').hidden, true);
  assert.strictEqual(p.el('s0-hsa-field').hidden, false);
  assert.deepStrictEqual([p.input().spouses[1].hsa, p.input().spouses[1].age55], [0, false]);
  assert.ok(!p.recalc().checks.some(c => c.field === 's1-hsa'), 'no check on a hidden field');
  p.set({ 's1-work': 'NJ', 's1-salary': '60,000' });
  p.recalc();
  assert.strictEqual(p.el('s1-hsa-field').hidden, false);
  assert.deepStrictEqual([p.input().spouses[1].hsa, p.input().spouses[1].age55], [5000, true], 'kept and used once working');
});
test('coverage choice shows only when an HSA amount is above 0; Family plan by default', () => {
  const p = loadPage();
  p.set({ 's0-salary': '150,000' });
  p.recalc();
  assert.strictEqual(p.el('hsa-coverage-field').hidden, true);
  assert.strictEqual(p.el('hsa-coverage').value, 'family');
  p.type('s1-hsa', '1,000');
  assert.strictEqual(p.el('hsa-coverage-field').hidden, false);
  p.type('s1-hsa', '0');
  assert.strictEqual(p.el('hsa-coverage-field').hidden, true);
  p.type('s0-hsa', '2,000');
  assert.strictEqual(p.el('hsa-coverage-field').hidden, false);
});
test('Paycheck deductions summary includes HSA when above 0', () => {
  const p = loadPage();
  p.set({ 's0-salary': '150,000', 's1-salary': '90,000', 's0-k401': '20,000', 's1-k401': '3,500', 's0-health': '4,800' });
  assert.strictEqual(p.recalc().sections['sec-paycheck'].summary, '401(k) $23,500 · Health premiums $4,800');
  p.set({ 's0-hsa': '5,000', 's1-hsa': '3,550' });
  assert.strictEqual(p.recalc().sections['sec-paycheck'].summary, '401(k) $23,500 · Health premiums $4,800 · HSA $8,550');
  p.set({ 's0-k401': '', 's1-k401': '', 's0-health': '' });
  assert.strictEqual(p.recalc().sections['sec-paycheck'].summary, 'HSA $8,550');
});
// A New York worker household and a New Jersey worker household, every year.
const HSA_HOUSEHOLDS = {
  'NY worker': { 's0-work': 'NY', 's0-salary': '160,000', 's1-work': 'NJ', 's1-salary': '70,000', 's0-hsa': '4,000', 's1-hsa': '3,000' },
  'NJ worker': { 's0-work': 'NJ', 's0-salary': '130,000', 's1-work': 'none', 's0-hsa': '5,500', 's0-age55': true }
};
test('HSA saving shown equals total_tax with HSA 0 minus total_tax with HSA, from the engine (NY and NJ workers, 2025 and 2026)', () => {
  for (const [name, f] of Object.entries(HSA_HOUSEHOLDS)) for (const year of [2025, 2026]) {
    const label = name + ' ' + year, p = loadPage();
    p.set(Object.assign({ year }, f));
    const run = p.recalc(), E = p.ctx.TaxEngine, input = run.input;
    assert.ok('hsa_total' in run.result.values, label + ': engine has no HSA support yet');
    const without = E.computeTaxes(Object.assign(JSON.parse(JSON.stringify(input)), { spouses: input.spouses.map(s => Object.assign({}, s, { hsa: 0 })) })).values;
    const withHsa = E.computeTaxes(input).values;
    assert.notStrictEqual(withHsa.fed_wages, without.fed_wages, label + ': HSA lowers federal wages');
    const saved = Math.round(without.total_tax - withHsa.total_tax);
    assert.ok(saved > 0, label + ': saving > 0');
    const card = p.el('res-expenses').innerHTML, text = textOf(card);
    assert.ok(text.includes('Your HSA of ' + money(withHsa.hsa_total) + ' saves ' + money(saved) + ' in tax.'), label + ': ' + text);
    assert.ok(card.includes('data-key="hsa_total"'), label + ': hsa_total placed in the Expenses card');
    const nyChanged = Math.round(without.ny_tax) !== Math.round(withHsa.ny_tax);
    const names = ['federal tax', 'Social Security', 'Medicare'].filter((n, i) => {
      const k = [['fed_total_tax'], ['ss_a', 'ss_b'], ['medicare_a', 'medicare_b']][i];
      return Math.round(k.reduce((t, x) => t + without[x] - withHsa[x], 0)) > 0;
    }).concat(nyChanged ? ['New York'] : []);
    const list = names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    assert.ok(text.includes('New Jersey gives no tax break for HSA money, so this saving comes from ' + list + '.'), label + ': ' + text);
    assert.strictEqual(text.includes('New York.'), nyChanged, label + ': New York named only when its tax changes');
    if (name === 'NY worker') assert.ok(nyChanged, label + ': New York tax changes for a New York worker');
    else assert.ok(!nyChanged, label + ': no New York tax for a New Jersey worker');
    assert.strictEqual(Math.round(withHsa.nj_total_tax), Math.round(without.nj_total_tax) + (name === 'NJ worker' ? 0 : Math.round(withHsa.nj_total_tax - without.nj_total_tax)));
    if (name === 'NJ worker') assert.strictEqual(withHsa.nj_wages_a, without.nj_wages_a, label + ': New Jersey wages unchanged');
    const b = p.ui.hsaBreakdown(withHsa, { values: without });
    assert.strictEqual(Math.round(b.total), saved);
    assert.ok(/data-hsa="total">lowered by /.test(card), label + ': By tax total');
    assert.ok(!/—/.test(text), 'no em dash');
    checkDisplay(p, run);
  }
});
test('HSA part is left out when no HSA is entered; All the numbers folds a $0 HSA into the "$0 for you" line', () => {
  const p = loadPage();
  p.set({ 's0-salary': '150,000' });
  const run = p.recalc();
  assert.ok(!run.html.includes('id="hsa-impact"'));
  if ('hsa_total' in run.result.values) {
    assert.ok(/id="all-zero"[^]*HSA from your paycheck <span data-key="hsa_total">\$0<\/span>/.test(run.html));
    checkDisplay(p, run);
  }
});
test('over-limit HSA: engine warning shows as a "to check" item on the HSA field and section, and clears', () => {
  const p = loadPage();
  p.set({ year: 2025, 's0-salary': '150,000', 's1-salary': '90,000', 's0-hsa': '6,000', 's1-hsa': '4,000' });
  let run = p.recalc();
  const w = run.result.warnings.filter(x => /HSA/.test(x));
  assert.ok(w.length >= 1, 'engine warns over the family limit: ' + JSON.stringify(run.result.warnings));
  const c = run.checks.find(x => x.kind === 'hsa-limit');
  assert.ok(c, 'check item: ' + JSON.stringify(run.checks));
  assert.deepStrictEqual([c.level, c.source, c.field], ['caution', 'engine', 's0-hsa']);
  assert.ok(c.text.includes('limit of $8,550') && c.text.includes('6% extra tax') && c.text.includes('employer'), c.text);
  assert.ok(!/excise|HDHP|catch-up/i.test(c.text), 'plain words: ' + c.text);
  assert.strictEqual(run.sections['sec-paycheck'].level, 'caution');
  assert.ok(/class="msg lvl-caution"/.test(p.el('s0-hsa-msg').innerHTML));
  assert.ok(/check-count lvl-caution|to check/.test(p.el('band-checks').innerHTML), p.el('band-checks').innerHTML);
  assert.strictEqual(run.result.values.hsa_total, 8550);
  p.type('s1-age55', ''); p.el('s1-age55').checked = true; p.el('inputs').dispatch('change', p.el('s1-age55'));
  p.type('s0-hsa', '4,550');
  run = p.recalc();
  assert.ok(!run.checks.some(x => x.kind === 'hsa-limit'), 'cleared: ' + JSON.stringify(run.checks));
  assert.strictEqual(run.sections['sec-paycheck'].level, 'ok');
  assert.strictEqual(p.el('s0-hsa-msg').innerHTML, '');
  p.set({ 'hsa-coverage': 'self', 's0-hsa': '5,000' });
  run = p.recalc();
  const self = run.checks.find(x => x.kind === 'hsa-limit');
  assert.ok(self && self.field === 's0-hsa' && self.text.startsWith('Your HSA is above the yearly limit of $4,300'), JSON.stringify(self));
});
test('HSA engine warnings in plain words: no salary, salary too small, self-only limit with the age 55 extra', () => {
  const f = loadPage().ui;
  assert.strictEqual(f.plainWarning('Spouse 2 has no salary; HSA through payroll set to 0.'),
    'HSA money only counts when it comes out of a paycheck. Your spouse has no salary entered, so $0 was used.');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.warningMeta('Spouse 2 has no salary; HSA through payroll set to 0.'))), { kind: 'hsa-no-pay', field: 's1-hsa' });
  assert.ok(f.plainWarning('Spouse 1 pre-tax amounts exceed salary; reduced in order HSA, health premiums, dependent care FSA, 401(k).').includes('the HSA first, then health premiums'));
  assert.ok(f.plainWarning('Spouse 1 pre-tax amounts exceed salary; reduced in order health premiums, dependent care FSA, 401(k).').includes('health premiums first'));
  const p = loadPage();
  p.set({ year: 2026, 's0-salary': '150,000', 's1-salary': '90,000', 's1-hsa': '6,000', 's1-age55': true, 'hsa-coverage': 'self' });
  const c = p.recalc().checks.find(x => x.kind === 'hsa-limit');
  assert.ok(c && c.field === 's1-hsa' && c.text.startsWith("Your spouse's HSA is above the yearly limit of $5,400 for a self-only plan"), JSON.stringify(c));
});
test('HSA fields persist per year; copy and Clear include them; old version 3 data without them loads as 0 / unchecked / Family', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.set({ year: 2025 });
  p.type('s0-salary', '120,000'); p.type('s0-hsa', '4,000');
  p.el('s0-age55').checked = true; p.el('inputs').dispatch('change', p.el('s0-age55'));
  p.type('hsa-coverage', 'self');
  const saved = JSON.parse(storage.getItem(p.ui.STORAGE_KEY));
  assert.strictEqual(saved.version, 3);
  assert.deepStrictEqual([saved.years['2025']['s0-hsa'], saved.years['2025']['s0-age55'], saved.years['2025']['s1-age55'], saved.years['2025']['hsa-coverage']],
    ['4,000', 'true', '', 'self']);
  const in2025 = p.input();
  p.ui.switchYear(2026);
  assert.deepStrictEqual(p.input(), blankInput(), '2026 starts empty');
  assert.strictEqual(p.el('s0-age55').checked, false);
  const q = loadPage(null, { storage });
  assert.strictEqual(q.ui.currentYear(), 2026);
  q.ui.switchYear(2025);
  assert.deepStrictEqual(q.input(), in2025, 'reload keeps the HSA fields');
  q.ui.switchYear(2026);
  q.ui.copyFromYear();
  assert.deepStrictEqual(Object.assign(q.input(), { year: 2025 }), in2025, 'copied');
  assert.strictEqual(q.el('s0-age55').checked, true);
  q.ui.clearYear();
  assert.deepStrictEqual(q.input(), blankInput(), 'cleared');
  assert.deepStrictEqual([q.el('s0-hsa').value, q.el('s0-age55').checked, q.el('hsa-coverage').value], ['', false, 'family']);
  // Only a ticked box is data: a year with just that box ticked is kept.
  q.el('s1-age55').checked = true; q.el('inputs').dispatch('change', q.el('s1-age55'));
  assert.strictEqual(JSON.parse(storage.getItem(q.ui.STORAGE_KEY)).years['2026']['s1-age55'], 'true');
  const old = { version: 3, year: 2025, tab: 'expenses', open: {}, results: {}, years: { 2025: { 's0-salary': '99,000', 's0-k401': '5,000', 's1-work': 'none' } } };
  const r = loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(old) }) });
  const input = r.input();
  checkContractShape(input);
  assert.deepStrictEqual([input.spouses[0].hsa, input.spouses[0].age55, input.hsaCoverage, input.spouses[0].k401], [0, false, 'family', 5000]);
  assert.strictEqual(r.el('band').getAttribute('data-status'), 'ok');
  assert.ok(JSON.parse(r.ctx.localStorage.getItem('nj-ny-tax-calculator')), 'not discarded');
});

console.log('Health FSA and the Dependent care FSA label');
test('Health FSA: one field per person right after health premiums; Dependent care FSA renamed in place', () => {
  assert.ok(template.includes("moneyField(p + 'health', 'Health insurance premiums', 'Your pre-tax share') +\n          moneyField(p + 'healthfsa', 'Health FSA', 'Calendar-year total') + hsaField(p)"),
    'Health FSA sits between health premiums and the HSA');
  assert.ok(template.includes("moneyField('dcfsa-amount', 'Dependent care FSA')"), 'renamed label, same id, no hint');
  assert.ok(!/dependent care account/i.test(template), 'no "dependent care account" wording left');
  const childcare = template.slice(template.indexOf('function childcareHtml'), template.indexOf('function homeHtml'));
  assert.ok(childcare.includes("'dcfsa-amount'") && childcare.includes("'dcfsa-spouse', 'Whose paycheck it comes from'"), 'still in Childcare with the whose-paycheck choice');
  const moneyIds = template.slice(template.indexOf('var MONEY_IDS'), template.indexOf('var CHECK_IDS'));
  const sectionOf = template.slice(template.indexOf('var SECTION_OF_FIELD'), template.indexOf('DEP_GROUPS.forEach(function (g) { SECTION_OF_FIELD'));
  for (const id of ['s0-healthfsa', 's1-healthfsa']) {
    assert.ok(moneyIds.includes("'" + id + "'"), id + ' is a money field');
    assert.ok(sectionOf.includes("'" + id + "': 'sec-paycheck'"), id + ' belongs to Paycheck deductions');
  }
  assert.ok(!/—/.test(template), 'no em dash');
});
test('Health FSA is sent to the engine as healthFsa per person, checked like other amounts, and summarized', () => {
  const p = loadPage();
  p.set({ 's0-salary': '150,000', 's1-salary': '90,000', 's0-healthfsa': '2,500', 's1-healthfsa': '$1,200.50' });
  const input = p.input();
  checkContractShape(input);
  assert.deepStrictEqual(input.spouses.map(s => s.healthFsa), [2500, 1200.5]);
  assert.strictEqual(p.recalc().sections['sec-paycheck'].summary, 'Health FSA $3,701');
  p.set({ 's0-k401': '20,000', 's0-hsa': '1,000' });
  assert.strictEqual(p.recalc().sections['sec-paycheck'].summary, '401(k) $20,000 · Health FSA $3,701 · HSA $1,000');
  p.set({ 's1-healthfsa': 'abc' });
  assert.strictEqual(p.input().spouses[1].healthFsa, 0, 'unreadable amount sends 0');
  assert.ok(p.recalc().checks.some(c => c.field === 's1-healthfsa' && c.kind === 'bad-entry' && c.level === 'problem'), 'unreadable amount flagged');
  p.set({ 's1-healthfsa': '', 's1-salary': '1,000', 's1-k401': '' });
  p.set({ 's1-healthfsa': '2,000' });
  assert.ok(p.recalc().checks.some(c => c.field === 's1-k401' && c.kind === 'pretax'), 'counts toward deductions above salary');
});
test('Health FSA lowers federal tax for a New York worker; New Jersey wages stay the same (2025 and 2026)', () => {
  for (const year of [2025, 2026]) {
    const p = loadPage();
    p.set({ year, 's0-work': 'NY', 's0-salary': '160,000', 's1-work': 'NJ', 's1-salary': '70,000' });
    const before = p.recalc().result.values;
    p.set({ 's0-healthfsa': '3,000', 's1-healthfsa': '2,000' });
    const run = p.recalc(), v = run.result.values;
    assert.ok(v.fed_total_tax < before.fed_total_tax, year + ': federal tax lowered');
    assert.strictEqual(v.fed_wages_a, before.fed_wages_a - 3000, year + ': federal wages lowered');
    assert.ok(v.ny_tax < before.ny_tax, year + ': New York tax lowered');
    assert.strictEqual(v.nj_wages_a, before.nj_wages_a, year + ': New Jersey wages unchanged (you)');
    assert.strictEqual(v.nj_wages_b, before.nj_wages_b, year + ': New Jersey wages unchanged (spouse)');
    assert.deepStrictEqual([v.health_fsa_a, v.health_fsa_b, v.health_fsa_total], [3000, 2000, 5000]);
    const all = p.el('all-numbers').innerHTML;
    assert.ok(/id="health-fsa-numbers">Health FSA from your paycheck <span data-key="health_fsa_total">\$5,000<\/span>/.test(all), all);
    assert.ok(!run.html.includes('Each tax counts wages differently'), 'the wages note is gone; the table shows the New Jersey wages');
    checkDisplay(p, run);
  }
});
test('no health FSA: All the numbers folds the $0 into the "$0 for you" line', () => {
  const p = loadPage();
  p.set({ 's0-salary': '150,000' });
  const run = p.recalc();
  assert.ok(!run.html.includes('id="health-fsa-numbers"'));
  assert.ok(/id="all-zero"[^]*Health FSA from your paycheck <span data-key="health_fsa_total">\$0<\/span>/.test(run.html));
  checkDisplay(p, run);
});
test('over-limit health FSA: used as entered, a plain-words note (not an error) linked to that person\'s field, and clears', () => {
  const f = loadPage().ui;
  const tail = ' for one plan year. That can be right when your plan year is not the calendar year, so the amount you entered was used.';
  assert.strictEqual(f.plainWarning('Spouse 1 health FSA above the 2025 plan-year limit of $3300; used as entered.'),
    'Your health FSA is above the 2025 limit of $3,300' + tail);
  assert.strictEqual(f.plainWarning('Spouse 2 health FSA above the 2026 plan-year limit of $3400; used as entered.'),
    "Your spouse's health FSA is above the 2026 limit of $3,400" + tail);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.warningMeta('Spouse 2 health FSA above the 2026 plan-year limit of $3400; used as entered.'))),
    { kind: 'health-fsa-limit', field: 's1-healthfsa' });
  const p = loadPage();
  p.set({ year: 2025, 's0-salary': '150,000', 's1-salary': '90,000', 's1-healthfsa': '4,000' });
  let run = p.recalc();
  const c = run.checks.find(x => x.kind === 'health-fsa-limit');
  assert.ok(c, 'check item: ' + JSON.stringify(run.result.warnings));
  assert.deepStrictEqual([c.level, c.source, c.field, c.text], ['caution', 'engine', 's1-healthfsa', "Your spouse's health FSA is above the 2025 limit of $3,300" + tail]);
  assert.strictEqual(run.result.values.health_fsa_b, 4000, 'not capped');
  assert.ok(!run.checks.some(x => x.level === 'problem'), 'not an error');
  assert.strictEqual(run.sections['sec-paycheck'].level, 'caution', 'shown like the health FSA and HSA note, never as Needs a fix');
  assert.ok(/class="msg lvl-caution"/.test(p.el('s1-healthfsa-msg').innerHTML));
  p.type('s1-healthfsa', '3,300');
  run = p.recalc();
  assert.ok(!run.checks.some(x => x.kind === 'health-fsa-limit'), 'cleared');
  assert.strictEqual(p.el('s1-healthfsa-msg').innerHTML, '');
});
test('2026 health FSA of 3875.50 (plan year not the calendar year) is sent unchanged, used unchanged, and shows the note', () => {
  const p = loadPage();
  p.set({ year: 2026, 's0-salary': '150,000', 's1-salary': '90,000', 's0-healthfsa': '3875.50' });
  assert.strictEqual(p.input().spouses[0].healthFsa, 3875.5, 'sent to the engine unchanged');
  const run = p.recalc();
  assert.strictEqual(run.result.values.health_fsa_a, 3876, 'used as entered, shown in whole dollars like every output (SPEC output rule)');
  assert.ok(run.result.warnings.includes('Spouse 1 health FSA above the 2026 plan-year limit of $3400; used as entered.'), JSON.stringify(run.result.warnings));
  const c = run.checks.find(x => x.kind === 'health-fsa-limit');
  assert.deepStrictEqual([c.level, c.field, c.text], ['caution', 's0-healthfsa',
    'Your health FSA is above the 2026 limit of $3,400 for one plan year. That can be right when your plan year is not the calendar year, so the amount you entered was used.']);
  assert.ok(!run.checks.some(x => x.level === 'problem'), 'not an error');
  assert.notStrictEqual(run.sections['sec-paycheck'].level, 'problem');
  assert.ok(/class="msg lvl-caution"[^]*for one plan year/.test(p.el('s0-healthfsa-msg').innerHTML), 'note on the field');
});
test('health FSA and HSA both entered: a note in plain words on the health FSA field', () => {
  const f = loadPage().ui;
  const note = 'You entered both a health FSA and an HSA. A regular health FSA normally blocks HSA contributions for both of you. ' +
    'Only a limited-purpose FSA (dental and vision) allows both.';
  assert.strictEqual(f.plainWarning('Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions for both spouses; only a limited-purpose FSA allows both.'), note);
  const p = loadPage();
  p.set({ 's0-salary': '150,000', 's1-salary': '90,000', 's0-hsa': '3,000', 's1-healthfsa': '1,000' });
  const run = p.recalc();
  const c = run.checks.find(x => x.kind === 'health-fsa-hsa');
  assert.ok(c, JSON.stringify(run.result.warnings));
  assert.deepStrictEqual([c.level, c.field, c.text], ['caution', 's1-healthfsa', note]);
  p.set({ 's0-hsa': '' });
  assert.ok(!p.recalc().checks.some(x => x.kind === 'health-fsa-hsa'), 'gone without an HSA');
});
test('alternative minimum tax and the itemized limitation: plain words, a "Check this" note on the deductions, can be confirmed', () => {
  const AMT_LIMIT = 'AMT left out the itemized deduction limitation of $1080, as the law says; the IRS draft 2026 Form 6251 has no line for this and would give a higher tax.';
  const note = 'For 2026 the law says the new cut to itemized deductions for top-bracket income does not count toward the alternative minimum tax, ' +
    'so it is left out here ($1,080). The current draft federal tax form has no line for this. ' +
    'If the final form or your tax software keeps it in, your federal tax would be higher.';
  const f = loadPage().ui;
  assert.strictEqual(f.plainWarning(AMT_LIMIT), note);
  assert.ok(!/AMT|IRS|Form|6251|—/.test(note), 'no abbreviation, form number or em dash');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(f.warningMeta(AMT_LIMIT))), { kind: 'amt-itemized-limit', field: 'property-tax' });
  assert.ok(f.plainWarning(AMT_LIMIT.replace('$1080', '$16303')).includes('($16,303)'));
  // The real engine with the warning added, so the note goes through the page as the engine will send it.
  const real = loadPage().engine;
  const wrapped = Object.assign({}, real, { computeTaxes: input => { const r = real.computeTaxes(input); r.warnings = r.warnings.concat([AMT_LIMIT]); return r; } });
  const p = loadPage(wrapped, { storage: memoryStorage() });
  p.set({ year: 2026 });
  p.type('s0-work', 'NY'); p.type('s0-salary', '200,000'); p.type('lt-gains', '800,000'); p.type('property-tax', '15,000'); p.type('mortgage', '10,000');
  const before = p.recalc();
  const c = before.checks.find(x => x.kind === 'amt-itemized-limit');
  assert.ok(c, JSON.stringify(before.checks));
  assert.deepStrictEqual([c.level, c.field, c.text, c.confirmed], ['caution', 'property-tax', note, false]);
  assert.strictEqual(before.sections['sec-home'].level, 'caution');
  assert.ok(/class="msg lvl-caution"/.test(p.el('property-tax-msg').innerHTML) && /confirm-box/.test(p.el('property-tax-msg').innerHTML), 'note and box on the field');
  const after = p.ui.setConfirmed(c.key, true);
  assert.strictEqual(after.checks.find(x => x.kind === 'amt-itemized-limit').confirmed, true);
  assert.strictEqual(after.sections['sec-home'].level, 'ok');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(after.result)), JSON.parse(JSON.stringify(before.result)), 'numbers unchanged');
});
test('deductions above salary: the reduce-order sentence names the health FSA only when one was entered', () => {
  const f = loadPage().ui;
  assert.strictEqual(f.plainWarning('Spouse 1 pre-tax amounts exceed salary; reduced in order HSA, health premiums, health FSA, dependent care FSA, 401(k).'),
    'Your paycheck deductions add up to more than the salary. They were reduced to fit: the HSA first, then health premiums, then the health FSA, then the dependent care FSA, then the 401(k).');
  assert.strictEqual(f.plainWarning('Spouse 2 pre-tax amounts exceed salary; reduced in order health premiums, dependent care FSA, 401(k).'),
    "Your spouse's paycheck deductions add up to more than the salary. They were reduced to fit: health premiums first, then the dependent care FSA, then the 401(k).");
  assert.strictEqual(f.plainWarning('Dependent care FSA above the 2026 limit of $7500; clamped to the limit.'),
    'The dependent care FSA is above the 2026 limit of $7,500, so $7,500 was used.');
});
test('Health FSA persists per year; copy, and Clear of one year only; old saved data without it loads blank', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.set({ year: 2025 });
  p.type('s0-salary', '120,000'); p.type('s0-healthfsa', '2,800'); p.type('s1-healthfsa', '1,500');
  const saved = JSON.parse(storage.getItem(p.ui.STORAGE_KEY));
  assert.strictEqual(saved.version, 3, 'no storage version bump');
  assert.deepStrictEqual([saved.years['2025']['s0-healthfsa'], saved.years['2025']['s1-healthfsa']], ['2,800', '1,500']);
  const in2025 = p.input();
  p.ui.switchYear(2026);
  assert.deepStrictEqual(p.input(), blankInput(), '2026 starts empty');
  p.type('s0-salary', '130,000'); p.type('s0-healthfsa', '3,000');
  const q = loadPage(null, { storage });
  q.ui.switchYear(2025);
  assert.deepStrictEqual(q.input(), in2025, 'reload keeps the health FSA per year');
  q.ui.switchYear(2026);
  assert.strictEqual(q.el('s0-healthfsa').value, '3,000');
  q.ui.clearYear();
  assert.deepStrictEqual([q.el('s0-healthfsa').value, q.el('s1-healthfsa').value], ['', '']);
  const after = JSON.parse(storage.getItem(q.ui.STORAGE_KEY));
  assert.ok(!after.years['2026'], '2026 cleared');
  assert.deepStrictEqual([after.years['2025']['s0-healthfsa'], after.years['2025']['s1-healthfsa']], ['2,800', '1,500'], '2025 untouched');
  q.ui.copyFromYear();
  assert.deepStrictEqual(Object.assign(q.input(), { year: 2025 }), in2025, 'copied from 2025');
  const old = { version: 3, year: 2025, tab: 'expenses', open: {}, results: {}, years: { 2025: { 's0-salary': '99,000', 's0-health': '2,000', 's0-hsa': '1,000' } } };
  const r = loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(old) }) });
  const input = r.input();
  checkContractShape(input);
  assert.deepStrictEqual([r.el('s0-healthfsa').value, r.el('s1-healthfsa').value, input.spouses[0].healthFsa, input.spouses[0].healthPremiums], ['', '', 0, 2000]);
  assert.ok(JSON.parse(r.ctx.localStorage.getItem('nj-ny-tax-calculator')), 'not discarded');
});

console.log('Confirming a "Check this" note');
const FSA26 = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000', 's0-healthfsa': '3875.50' };
const fsaNote = run => run.checks.find(x => x.kind === 'health-fsa-limit');
test('confirm checkbox: on every "Check this" note (field and list), never on a "Needs a fix" item', () => {
  const p = loadPage();
  p.set(Object.assign({ year: 2026 }, FSA26));
  const run = p.recalc();
  const c = fsaNote(run);
  assert.deepStrictEqual([c.level, c.confirmed, typeof c.key], ['caution', false, 'string']);
  const msg = p.el('s0-healthfsa-msg').innerHTML;
  assert.ok(/class="msg lvl-caution"/.test(msg) && /<label class="confirm"><input type="checkbox" class="confirm-box"[^>]*data-where="field"/.test(msg), msg);
  assert.ok(msg.includes('aria-label="I checked this, it is right"') && !/" checked /.test(msg), 'labelled and unchecked');
  assert.ok(template.includes('.confirm-text::after { content: "I checked this, it is right"; }'), 'visible label words');
  assert.strictEqual(p.ui.CONFIRM_LABEL, 'I checked this, it is right');
  const drop = p.el('checks-drop').innerHTML;
  const cautions = run.checks.filter(x => x.level === 'caution').length;
  assert.strictEqual((drop.match(/class="confirm-box"[^>]*data-where="list"/g) || []).length, cautions, 'one box per caution in the list');
  // An error: no checkbox, and no key.
  p.set({ 'interest': 'abc', 's0-salary': '500' });
  const bad = p.recalc();
  assert.ok(bad.checks.some(x => x.level === 'problem') && bad.checks.some(x => x.kind === 'salary-range'), JSON.stringify(bad.checks.map(x => x.kind)));
  for (const x of bad.checks) assert.strictEqual(x.key === null, x.level !== 'caution', x.kind);
  assert.ok(!/confirm-box/.test(p.el('interest-msg').innerHTML), 'no checkbox on an error');
  assert.ok(/confirm-box/.test(p.el('s0-salary-msg').innerHTML), 'checkbox on a page caution too');
  const problems = bad.checks.filter(x => x.level === 'problem').length, items = p.el('checks-drop').innerHTML.match(/<li class="check [^]*?<\/li>/g);
  assert.strictEqual(items.filter(li => /lvl-problem/.test(li) && /confirm-box/.test(li)).length, 0, 'no box on any error in the list');
  assert.strictEqual(items.filter(li => /lvl-problem/.test(li)).length, problems);
});
test('confirming: section "Looks good", pill "All set", note muted with a check, numbers unchanged; unchecking restores', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  p.set(Object.assign({ year: 2026 }, FSA26));
  const before = p.recalc();
  assert.strictEqual(before.sections['sec-paycheck'].level, 'caution');
  assert.ok(/to check/.test(p.el('band-checks').innerHTML));
  const input = p.input();
  const after = p.ui.setConfirmed(fsaNote(before).key, true);
  assert.strictEqual(fsaNote(after).confirmed, true);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(after.sections['sec-paycheck'])), { level: 'ok', summary: before.sections['sec-paycheck'].summary });
  assert.strictEqual(p.el('sec-paycheck-status').getAttribute('data-status'), 'ok');
  assert.ok(/<span>Looks good<\/span>/.test(p.el('sec-paycheck-status').innerHTML));
  assert.ok(/id="check-pill"[^>]*><svg[^]*<span>All set<\/span>/.test(p.el('band-checks').innerHTML), p.el('band-checks').innerHTML);
  const msg = p.el('s0-healthfsa-msg').innerHTML;
  assert.ok(/class="msg lvl-confirmed"/.test(msg) && !/lvl-caution/.test(msg), 'field highlight removed');
  assert.ok(msg.includes('M5 12.5l4.5 4.5L19 7.5') && / checked aria-label/.test(msg), 'check mark, box ticked');
  assert.ok(msg.includes(escapeForHtml(fsaNote(after).text)), 'note still shown');
  assert.ok(/<li class="check lvl-confirmed"[^>]*data-kind="health-fsa-limit"/.test(p.el('checks-drop').innerHTML), 'muted in the list too');
  // Numbers: identical input and results.
  assert.deepStrictEqual(p.input(), input);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(after.result)), JSON.parse(JSON.stringify(before.result)));
  const outsideChecks = h => h.replace(/<!--part:band-checks-->[^]*?<!--part:res-income-->/, '');
  assert.strictEqual(outsideChecks(after.html), outsideChecks(before.html), 'every result card identical');
  assert.deepStrictEqual(displayed(after.html), displayed(before.html), 'every shown number identical');
  const back = p.ui.setConfirmed(fsaNote(after).key, false);
  assert.deepStrictEqual([fsaNote(back).confirmed, back.sections['sec-paycheck'].level], [false, 'caution']);
  assert.ok(/to check/.test(p.el('band-checks').innerHTML) && /class="msg lvl-caution"/.test(p.el('s0-healthfsa-msg').innerHTML));
  assert.deepStrictEqual(displayed(back.html), displayed(before.html));
});
function escapeForHtml(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
test('confirmation is saved per year under that year; survives reload; a changed amount asks again; Clear removes it; copy does not carry it', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.set({ year: 2026 });
  for (const [id, v] of Object.entries(FSA26)) p.type(id, v);
  const key = fsaNote(p.recalc()).key;
  p.ui.setConfirmed(key, true);
  const saved = JSON.parse(storage.getItem(p.ui.STORAGE_KEY));
  assert.strictEqual(saved.version, 3, 'no storage version bump');
  assert.deepStrictEqual(saved.years['2026'].confirmed, [{ kind: 'health-fsa-limit', field: 's0-healthfsa', text: fsaNote(p.recalc()).text }]);
  // Reload.
  const q = loadPage(null, { storage });
  assert.strictEqual(q.ui.currentYear(), 2026);
  const r = q.recalc();
  assert.deepStrictEqual([fsaNote(r).confirmed, r.sections['sec-paycheck'].level], [true, 'ok'], 'kept after reload');
  // Per year: the same amount in 2025 is a different note, unconfirmed; 2026 keeps its own.
  q.ui.switchYear(2025);
  for (const [id, v] of Object.entries(FSA26)) q.type(id, v);
  const r25 = q.recalc();
  assert.ok(fsaNote(r25) && !fsaNote(r25).confirmed, '2025 unconfirmed');
  let s = JSON.parse(storage.getItem(q.ui.STORAGE_KEY));
  assert.ok(!('confirmed' in s.years['2025']) && s.years['2026'].confirmed.length === 1);
  q.ui.switchYear(2026);
  assert.strictEqual(fsaNote(q.recalc()).confirmed, true, '2026 still confirmed after a year switch');
  // The health FSA note names the limit, not the amount: another amount above the limit is the same note and stays confirmed.
  q.type('s0-healthfsa', '3,950');
  assert.strictEqual(fsaNote(q.recalc()).confirmed, true, 'same words, still confirmed');
  // Under the limit the note goes away and its confirmation is dropped from saved state; above it again, the box is unchecked.
  q.type('s0-healthfsa', '1,000');
  assert.ok(!fsaNote(q.recalc()) && !('confirmed' in JSON.parse(storage.getItem(q.ui.STORAGE_KEY)).years['2026']), 'dropped from saved state');
  q.type('s0-healthfsa', '3875.50');
  const again = q.recalc();
  assert.deepStrictEqual([fsaNote(again).confirmed, again.sections['sec-paycheck'].level], [false, 'caution'], 'comes back unchecked');
  // An amount that changes the words of a note: the box comes back unchecked.
  q.type('s1-work', 'none'); q.type('s1-salary', ''); q.type('s0-work', 'NJ'); q.type('s0-salary', '50,000'); q.type('s0-healthfsa', ''); q.type('donations', '40,000');
  const don = () => q.recalc().checks.find(x => x.kind === 'donation-limit');
  assert.ok(don() && /\$30,000 was used/.test(don().text), JSON.stringify(q.recalc().checks.map(x => x.text)));
  q.ui.setConfirmed(don().key, true);
  assert.strictEqual(don().confirmed, true);
  q.type('s0-salary', '60,000');
  assert.ok(/\$36,000 was used/.test(don().text) && don().confirmed === false, 'new words, unchecked');
  assert.ok(!('confirmed' in JSON.parse(storage.getItem(q.ui.STORAGE_KEY)).years['2026']), 'old one dropped');
  for (const id of ['donations', 's0-salary']) q.type(id, '');
  for (const [id, v] of Object.entries(FSA26)) q.type(id, v);
  // Clear removes the year's confirmations.
  q.type('s0-healthfsa', '3875.50');
  q.ui.setConfirmed(fsaNote(q.recalc()).key, true);
  q.ui.clearYear();
  assert.ok(!JSON.parse(storage.getItem(q.ui.STORAGE_KEY)).years['2026'], '2026 cleared');
  for (const [id, v] of Object.entries(FSA26)) q.type(id, v);
  assert.strictEqual(fsaNote(q.recalc()).confirmed, false, 'not confirmed after Clear');
  // Copy: a page note with the same words in every year is confirmed in 2026, then copied into 2025 (cleared first) unconfirmed.
  q.type('s0-salary', '500');
  const low = q.recalc().checks.find(x => x.kind === 'salary-range');
  q.ui.setConfirmed(low.key, true);
  assert.strictEqual(q.recalc().checks.find(x => x.kind === 'salary-range').confirmed, true);
  q.ui.switchYear(2025);
  q.ui.clearYear();
  assert.strictEqual(q.ui.copyFromYear() !== null, true, 'copied');
  const copied = q.recalc().checks.find(x => x.kind === 'salary-range');
  assert.deepStrictEqual([copied.text, copied.confirmed], [low.text, false], 'confirmation not copied');
  s = JSON.parse(storage.getItem(q.ui.STORAGE_KEY));
  assert.ok(!('confirmed' in s.years['2025']) && s.years['2026'].confirmed.length === 1);
});
test('old saved data without confirmations, or with unreadable ones, loads with no error', () => {
  const plain = { version: 3, year: 2026, tab: 'expenses', open: {}, results: {}, years: { 2026: Object.assign({}, FSA26) } };
  const a = loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(plain) }) });
  const ra = a.recalc();
  assert.deepStrictEqual([fsaNote(ra).confirmed, ra.result.values.health_fsa_a], [false, 3876]);
  for (const junk of ['yes', 7, null, [null, 1, 'x', { kind: 1, text: 'x' }, { kind: 'health-fsa-limit', field: 3, text: 'x' }]]) {
    const bad = JSON.parse(JSON.stringify(plain));
    bad.years[2026].confirmed = junk;
    const b = loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(bad) }) });
    const rb = b.recalc();
    assert.deepStrictEqual([b.ui.currentYear(), fsaNote(rb).confirmed, b.input().spouses[0].healthFsa], [2026, false, 3875.5], JSON.stringify(junk));
  }
});

console.log('Saved state (fake storage)');
test('every change is saved; a fresh page restores fields, counts, year and open sections', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.set({ year: 2025 });
  p.type('s0-salary', '123,456.78'); p.type('s1-work', 'none'); p.type('wh-fed', '0'); p.type('dcfsa-spouse', '1');
  p.ui.stepCount('dep-college', 1); p.ui.stepCount('dep-college', 1);
  p.el('sec-home').open = true;
  p.el('inputs').dispatch('toggle', p.el('sec-home'));
  p.el('sec-deps').open = false;
  p.el('inputs').dispatch('toggle', p.el('sec-deps'));
  p.el('inputs').dispatch('toggle', { getAttribute: () => 'notes', open: true });
  const saved = JSON.parse(storage.getItem(p.ui.STORAGE_KEY));
  assert.strictEqual(saved.version, 3);
  assert.strictEqual(saved.year, 2025);
  assert.deepStrictEqual(Object.keys(saved.years), ['2025'], 'only the year with entries is stored');
  assert.strictEqual(saved.years['2025']['s0-salary'], '123,456.78');
  assert.deepStrictEqual(saved.open, { 'sec-jobs': true, 'sec-donations': true, 'sec-home': true });
  assert.deepStrictEqual(saved.results, { notes: true });
  const q = loadPage(null, { storage });
  assert.deepStrictEqual(q.input(), p.input());
  assert.strictEqual(q.el('s0-salary').value, '123,456.78');
  assert.strictEqual(q.el('wh-fed').value, '0');
  assert.strictEqual(q.el('dep-college').value, '2');
  // The plan for next year is a plain panel on its own tab, not a fold (docs/spec.md 20.8.1).
  for (const id of q.ui.SECTIONS.filter(id => id !== 'sec-w4')) assert.strictEqual(q.el(id).open, ['sec-about', 'sec-jobs', 'sec-donations', 'sec-home'].includes(id), id);
  assert.ok(/id="not-covered" data-open-key="notes" open>/.test(q.recalc().html), 'results section stays open');
  assert.strictEqual(q.recalc().html, p.recalc().html);
});
test('Clear empties the selected year in the form and in saved data; a fresh page stays blank', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.type('s0-salary', '90,000'); p.ui.stepCount('dep-u6', 1); p.type('s1-work', 'none');
  assert.ok(JSON.parse(storage.getItem(p.ui.STORAGE_KEY)).years['2026']);
  p.ui.clearYear();
  assert.deepStrictEqual(JSON.parse(storage.getItem(p.ui.STORAGE_KEY)).years, {});
  assert.deepStrictEqual(p.input(), blankInput());
  assert.deepStrictEqual(loadPage(null, { storage }).input(), blankInput());
});
test('corrupted, wrong-version or odd saved data is ignored and discarded', () => {
  for (const bad of ['{not json', '"a string"', 'null', JSON.stringify({ version: 99, fields: { 's0-salary': '5' } }), JSON.stringify({ version: 1 })]) {
    const storage = memoryStorage({ 'nj-ny-tax-calculator': bad });
    const p = loadPage(null, { storage });
    assert.deepStrictEqual(p.input(), blankInput(), bad);
    assert.strictEqual(storage.getItem('nj-ny-tax-calculator'), null, 'discarded: ' + bad);
    assert.strictEqual(p.el('band').getAttribute('data-status'), 'ok');
  }
  const storage = memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify({ version: 2, year: 'x',
    fields: { 's0-work': 'Mars', 's0-salary': 42, 'dep-u6': '999', 'dep-6-12': {} }, open: 'yes', results: [1] }) });
  const p = loadPage(null, { storage });
  const input = p.input();
  checkContractShape(input);
  assert.strictEqual(input.spouses[0].workState, 'NY');
  assert.strictEqual(input.spouses[0].salary, 0);
  assert.strictEqual(input.dependents.length, 20);
});
test('version 1 saved data: per-person withholding is summed into the household totals', () => {
  const v1 = { version: 1, year: 2025, open: { 'more-details': true }, results: {},
    fields: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '80,000',
      's0-wh-fed': '20,000.50', 's1-wh-fed': '9,000', 's0-wh-ny': '7,000', 's1-wh-ny': '', 's0-wh-nj': '', 's1-wh-nj': '  ' } };
  const storage = memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(v1) });
  const p = loadPage(null, { storage });
  assert.strictEqual(p.el('wh-fed').value, '29,000.50');
  assert.strictEqual(p.el('wh-ny').value, '7,000');
  assert.strictEqual(p.el('wh-nj').value, '', 'both blank stays blank');
  assert.strictEqual(p.el('s0-salary').value, '150,000');
  for (const id of p.ui.SECTIONS.filter(id => id !== 'sec-w4')) assert.strictEqual(p.el(id).open, true, 'old "More details" open opens every section: ' + id);
  assert.deepStrictEqual(p.input().spouses.map(s => s.withheld), [{ fed: 29000.5, ny: 7000, nj: null }, { fed: null, ny: null, nj: null }]);
  assert.strictEqual(p.ui.currentYear(), 2025, 'version 1 data lands in the year it was saved under');
  p.type('s0-salary', '151,000');
  const saved = JSON.parse(storage.getItem('nj-ny-tax-calculator'));
  assert.strictEqual(saved.version, 3);
  assert.deepStrictEqual(Object.keys(saved.years), ['2025']);
  for (const k of ['fed', 'ny', 'nj']) {
    assert.ok(!('s0-wh-' + k in saved.years['2025']) && !('s1-wh-' + k in saved.years['2025']), 'old per-person key dropped: ' + k);
  }
  assert.strictEqual(saved.years['2025']['wh-fed'], '29,000.50');
  p.ui.switchYear(2026);
  assert.deepStrictEqual(p.input(), blankInput(), 'the other year starts empty');
});

console.log('Tax years, menu and step bar (fake DOM)');
test('year menu: options come from one list, newest first; no year radios or two-year wording left', () => {
  const p = loadPage();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(p.ui.SUPPORTED_YEARS)), [2025, 2026]);
  assert.strictEqual(p.el('year').innerHTML, '<option value="2026">2026</option><option value="2025">2025</option>');
  assert.strictEqual(p.el('year').value, '2026');
  assert.ok(/<label for="year" class="sr">Tax year<\/label><select id="year">/.test(template), 'labelled select');
  assert.ok(!/year-202\d|both tax years|=== 2025 \?|y2025/.test(template), 'no two-year assumptions');
  assert.ok(/<title>Tax Calculator<\/title>/.test(template) && />Tax Calculator<\/h1>/.test(template));
});
test('each year keeps its own entries: switching saves one year and loads the other; reload keeps both', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.set({ year: 2025 });
  p.type('s0-salary', '111,000'); p.type('donations', '700');
  const in2025 = p.input();
  p.el('year').value = '2026'; p.el('band').dispatch('input', p.el('year'));
  assert.strictEqual(p.ui.currentYear(), 2026);
  assert.deepStrictEqual(p.input(), blankInput(), '2026 starts empty');
  assert.strictEqual(p.el('copy-offer').hidden, false, 'copy offer shown');
  assert.strictEqual(p.el('copy-year').textContent, 'Copy your entries from 2025');
  p.type('s1-salary', '50,000');
  assert.strictEqual(p.el('copy-offer').hidden, true, 'offer gone once the year has data');
  p.el('year').value = '2025'; p.el('band').dispatch('change', p.el('year'));
  assert.deepStrictEqual(p.input(), in2025, '2025 entries back');
  const saved = JSON.parse(storage.getItem(p.ui.STORAGE_KEY));
  assert.deepStrictEqual([saved.version, saved.year, Object.keys(saved.years).sort()], [3, 2025, ['2025', '2026']]);
  assert.strictEqual(saved.years['2026']['s1-salary'], '50,000');
  const q = loadPage(null, { storage });
  assert.deepStrictEqual(q.input(), in2025, 'reload shows the saved year');
  q.ui.switchYear(2026);
  assert.strictEqual(q.input().spouses[1].salary, 50000, '2026 entries survive a reload');
});
test('copy offer copies every field once, never automatically; dismiss hides it', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  p.set({ year: 2025, 's0-salary': '90,000', 'dep-u6': '2', 's1-work': 'none', 'wh-fed': '9,000' });
  p.recalc();
  p.ui.switchYear(2026);
  assert.deepStrictEqual(p.input(), blankInput(), 'not copied automatically');
  p.ui.copyFromYear();
  const copied = p.input();
  assert.strictEqual(copied.year, 2026);
  assert.deepStrictEqual(Object.assign({}, copied, { year: 2025 }), (p.ui.switchYear(2025), p.input()), 'every field copied');
  p.ui.switchYear(2026);
  assert.strictEqual(p.el('copy-offer').hidden, true);
  p.ui.clearYear();
  assert.strictEqual(p.el('copy-offer').hidden, false, 'offered again after clearing');
  p.ui.dismissCopy();
  assert.strictEqual(p.el('copy-offer').hidden, true, 'dismissed');
});
test('Clear touches only the selected year; menu item and dialog name that year', () => {
  for (const [keep, clear] of [[2026, 2025], [2025, 2026]]) {
    const storage = memoryStorage();
    const p = loadPage(null, { storage });
    p.set({ year: keep }); p.type('s0-salary', '81,000');
    p.ui.switchYear(clear); p.type('s0-salary', '72,000'); p.ui.selectTab('paid');
    assert.strictEqual(p.el('menu-clear').textContent, `Clear ${clear} data`);
    assert.strictEqual(p.el('clear-title').textContent, `Clear ${clear} data?`);
    assert.strictEqual(p.el('clear-body').textContent, `Removes every number you entered for ${clear}. Other years stay. This cannot be undone.`);
    assert.strictEqual(p.el('clear-confirm').textContent, `Clear ${clear}`);
    p.ui.openClearDialog();      // no modal support in the fake page and no confirm box: nothing is cleared
    assert.strictEqual(p.input().spouses[0].salary, 72000);
    p.ui.closeClearDialog(false);
    assert.strictEqual(p.input().spouses[0].salary, 72000, 'cancel keeps everything');
    p.ui.closeClearDialog(true);
    assert.strictEqual(p.input().spouses[0].salary, 0, 'cleared in the form');
    const saved = JSON.parse(storage.getItem(p.ui.STORAGE_KEY));
    assert.deepStrictEqual([Object.keys(saved.years), saved.years[keep]['s0-salary'], saved.year, saved.tab], [[String(keep)], '81,000', clear, 'paid']);
    p.ui.switchYear(keep);
    assert.strictEqual(p.input().spouses[0].salary, 81000, 'other year untouched');
  }
});
test('version 2 saved data becomes the data of the year it was saved under', () => {
  const v2 = { version: 2, year: 2025, tab: 'family', open: { 'sec-jobs': true }, results: {}, fields: { 's0-salary': '64,000', 's1-work': 'none' } };
  const storage = memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(v2) });
  const p = loadPage(null, { storage });
  assert.deepStrictEqual([p.ui.currentYear(), p.el('year').value, p.ui.selectedTab()], [2025, '2025', 'family']);
  assert.strictEqual(p.input().spouses[0].salary, 64000);
  p.ui.switchYear(2026);
  assert.deepStrictEqual(p.input(), blankInput(), 'other year starts empty');
  assert.strictEqual(JSON.parse(storage.getItem(p.ui.STORAGE_KEY)).years['2025']['s0-salary'], '64,000');
  const unsupported = memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(Object.assign({}, v2, { year: 2023 })) });
  assert.strictEqual(loadPage(null, { storage: unsupported }).ui.currentYear(), 2026, 'a year the page does not offer falls back to the newest');
});
test('every supported year keeps its entries across a reload; copy offers the most recent year with data; clearing one year leaves the other', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  const entries = { 2025: '80,000', 2026: '90,000' };
  p.ui.switchYear(2025);
  assert.strictEqual(p.el('copy-offer').hidden, true, 'nothing to copy yet');
  p.type('s0-salary', entries[2025]);
  p.ui.switchYear(2026);
  assert.strictEqual(p.el('copy-year').textContent, 'Copy your entries from 2025', 'most recent year with data');
  p.type('s0-salary', entries[2026]);
  const q = loadPage(null, { storage });
  for (const y of [2025, 2026]) { q.ui.switchYear(y); assert.strictEqual(q.input().spouses[0].salary, Number(entries[y].replace(/,/g, '')), y + ' after reload'); }
  q.ui.switchYear(2025);
  assert.strictEqual(q.el('menu-clear').textContent, 'Clear 2025 data');
  q.ui.closeClearDialog(true);
  assert.strictEqual(q.input().spouses[0].salary, 0, '2025 cleared');
  assert.strictEqual(q.el('copy-year').textContent, 'Copy your entries from 2026', 'offer names the most recent year with data');
  const saved = JSON.parse(storage.getItem(q.ui.STORAGE_KEY));
  assert.deepStrictEqual(Object.keys(saved.years).sort(), ['2026']);
  q.ui.switchYear(2026); assert.strictEqual(q.input().spouses[0].salary, 90000, '2026 untouched');
});
test('2024 is no longer offered: data saved for it stays in storage untouched, is never shown, and causes no error', () => {
  const old2024 = { 's0-salary': '70,000', 'donations': '2,000', confirmed: [{ kind: 'salary-range', field: 's0-salary', text: 'x' }] };
  const saved = { version: 3, year: 2024, tab: 'income', open: {}, results: {}, years: { 2024: old2024, 2026: { 's0-salary': '90,000' } } };
  const storage = memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(saved) });
  const p = loadPage(null, { storage });
  assert.strictEqual(p.ui.currentYear(), 2026, 'a saved 2024 selection falls back to the newest year');
  assert.strictEqual(p.el('band').getAttribute('data-status'), 'ok');
  assert.ok(!/2024/.test(p.el('year').innerHTML), 'not in the year menu');
  assert.strictEqual(p.ui.switchYear(2024), null, 'cannot be chosen');
  assert.strictEqual(p.ui.currentYear(), 2026);
  assert.strictEqual(p.el('copy-offer').hidden, true, 'never offered as a copy source');
  p.ui.switchYear(2025);
  assert.strictEqual(p.el('copy-year').textContent, 'Copy your entries from 2026', 'copy offer skips 2024');
  p.type('s0-salary', '80,000');
  p.ui.clearYear();
  const after = JSON.parse(storage.getItem(p.ui.STORAGE_KEY));
  assert.deepStrictEqual(after.years['2024'], old2024, '2024 left exactly as it was after saves and a Clear');
  assert.deepStrictEqual(Object.keys(after.years).sort(), ['2024', '2026']);
  assert.ok(!('2024' in p.ui.exportData('all').years), 'All years export leaves it out');
});
test('2025: header totals equal the engine; a non-itemizer donation gets no deduction and the box says why', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  p.ui.switchYear(2025);
  p.type('s0-salary', '62,000'); p.type('s1-salary', '38,000'); p.type('donations', '3,000');
  const run = p.recalc();
  assert.strictEqual(run.input.year, 2025);
  checkDisplay(p, run);
  const v = run.result.values;
  assert.deepStrictEqual(v, p.ctx.TaxEngine.computeTaxes(run.input).values, 'page used the engine as is');
  assert.strictEqual(v.donation_savings, 0, 'engine: no saving for a 2025 non-itemizer');
  assert.strictEqual(v.fed_charity_deduction, 0);
  const box = unescape(p.el('donations-impact').innerHTML.replace(/<[^>]*>/g, ''));
  assert.ok(box.includes('Giving $3,000 does not change your tax this year, because the standard deduction (' + money(v.fed_std_deduction) + ') is larger than your itemized total'), box);
  assert.ok(!/on top of the standard deduction|0\.5%|without itemizing you can deduct/.test(box), 'no 2026-only rules quoted: ' + box);
});
test('step bar: each step has its icon and label, no number; no end arrows; any step can be picked; no Back in the footers', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  const tabs = p.el('tabs').innerHTML;
  [['About you', 'person'], ['Income', 'jobs'], ['Family', 'deps'], ['Expenses and deductions', 'home'], ['Taxes already paid', 'withheld'], ['Full breakdown', 'table'],
    ['Plan for next year', 'paycheck']].forEach(([t]) => {
    assert.ok(new RegExp('<svg class="icon tab-icon"[^>]*>[^]*?</svg><span class="step-label"><span class="lbl-full">' + t.replace(/[()]/g, '\\$&') + '</span>').test(tabs), t);
  });
  assert.strictEqual((tabs.match(/<svg class="icon tab-icon"/g) || []).length, 7, 'one icon per step');
  // docs/spec.md 20.8.1 S1: a divider "<year> ends here" right before Plan for next year, hidden from screen readers.
  assert.ok(/<span class="tab-divider" aria-hidden="true"><span class="div-text" id="tab-divider-text">[^<]*<\/span><\/span><button type="button" class="tab" role="tab" id="tab-next"/.test(tabs), 'divider before the last step');
  assert.strictEqual(p.el('tab-divider-text').textContent, '2026 ends here');
  assert.ok(!/step-num|>\d<\/span>/.test(tabs), 'no step numbers');
  assert.ok(!/step-arrow|step-prev|step-next|Previous section|Next section/.test(template), 'no arrows at the ends of the bar');
  for (const a of p.ui.TAB_IDS) for (const b of p.ui.TAB_IDS) { p.ui.selectTab(a); p.ui.selectTab(b); assert.strictEqual(p.ui.selectedTab(), b, a + ' to ' + b); }
  const sections = p.el('sections').innerHTML;
  assert.ok(!/>Back:/.test(sections), 'no Back buttons');
  assert.strictEqual((sections.match(/class="nav-btn next"/g) || []).length, 6, 'Next on every tab but the last');
  assert.deepStrictEqual((sections.match(/data-goto-tab="[a-z]+">Next: [^<]+/g) || []).map(x => x.split('>')[1]),
    ['Next: Income', 'Next: Family', 'Next: Expenses and deductions', 'Next: Taxes already paid', 'Next: Full breakdown', 'Next: Plan for next year']);
  assert.ok(!/id="clear-all"|page-foot/.test(template), 'no Clear all in the footer');
  assert.ok(/<button type="button" class="more-btn" id="more-btn" aria-label="More options" aria-haspopup="menu" aria-expanded="false"/.test(template));
  assert.ok(/<dialog class="confirm" id="clear-dialog"/.test(template) && /<button type="button" id="clear-cancel" autofocus>Cancel<\/button>/.test(template));
});
// The slice of the form markup that belongs to one tab panel.
function panelHtml(p, id) {
  const all = p.el('sections').innerHTML, start = all.indexOf('id="panel-' + id + '"');
  const next = all.indexOf('role="tabpanel"', start + 1);
  return all.slice(start, next < 0 ? undefined : next);
}
test('About you is the first step and holds where you live and the filing status; the Income step no longer does', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  assert.deepStrictEqual(Array.from(p.ui.TAB_IDS), ['about', 'income', 'family', 'expenses', 'paid', 'full', 'next']);
  const tabs = p.el('tabs').innerHTML;
  assert.ok(tabs.indexOf('id="tab-about"') >= 0 && tabs.indexOf('id="tab-about"') < tabs.indexOf('id="tab-income"'), 'About you comes first');
  assert.ok(/id="tab-about"[^>]*title="About you"/.test(tabs) && /<span class="lbl-full">About you<\/span>/.test(tabs));
  const about = panelHtml(p, 'about'), income = panelHtml(p, 'income');
  for (const id of ['home-field', 'filing-field', 'home', 'filing-status', 'home-NJ', 'home-NY', 'home-NYC', 'home-Yonkers', 'fs-joint', 'fs-separate', 'fs-single', 'fs-hoh',
    'sec-about', 'home-msg', 'filing-status-msg']) {
    assert.ok(about.includes('id="' + id + '"'), 'About you holds ' + id);
    assert.ok(!income.includes('id="' + id + '"'), 'Income does not hold ' + id);
  }
  assert.ok(about.includes('<legend>Where you live</legend>') && about.includes('<legend>Filing status</legend>'));
  assert.ok(about.indexOf('<legend>Where you live</legend>') < about.indexOf('<legend>Filing status</legend>'), 'where you live first');
  assert.ok(!/Where you live|Filing status|name="home-pick"|name="filing-pick"/.test(income), 'Income tab has neither question');
  assert.ok(income.includes('id="sec-jobs"') && income.includes('id="s0-salary"'));
  assert.ok(!about.includes('class="cat-result"'), 'no result card on About you');
  assert.ok(/<details class="panel sec" id="sec-about" data-section="sec-about" open>/.test(about), 'starts open');
  assert.strictEqual(p.ui.selectedTab(), 'about');
  // Both groups keep real radio buttons, one name per group, each labelled and described by its own hint.
  for (const [name, prefix, values] of [['home-pick', 'home-', ['NJ', 'NY', 'NYC', 'Yonkers']], ['filing-pick', 'fs-', ['joint', 'separate', 'single', 'hoh']]]) {
    for (const v of values) {
      assert.ok(new RegExp('<label class="fs-choice" for="' + prefix + v + '"><input type="radio" name="' + name + '" id="' + prefix + v + '" value="' + v + '"[^>]*aria-describedby="' +
        prefix + v + '-hint">').test(about), prefix + v);
      assert.ok(about.includes('<span id="' + prefix + v + '-hint"'), prefix + v + ' hint');
    }
  }
});
test('choices: only the picked choice shows its hint, under the row; every hint stays in the page', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  const about = panelHtml(p, 'about');
  assert.ok(/<span id="fs-joint-hint"><\/span><span id="fs-separate-hint" hidden>Assumes you lived together all year\.<\/span>/.test(about), 'first paint: joint only (no hint of its own)');
  assert.ok(/<span id="home-NJ-hint"><\/span><span id="home-NY-hint" hidden>Outside New York City and Yonkers\.<\/span>/.test(about), 'first paint: New Jersey only (no hint of its own)');
  assert.ok(/<span id="home-hint">Everyone on your return, all year\.<\/span>/.test(about), 'the all-year note always shows');
  assert.ok(about.includes('paid over half the cost of your home, and a child or relative you support lived with you over half the year'));
  const shown = (prefix, values) => values.filter(v => !p.el(prefix + v + '-hint').hidden);
  for (const s of ['separate', 'single', 'hoh', 'joint']) {
    p.type('filing-status', s);
    assert.deepStrictEqual(shown('fs-', ['joint', 'separate', 'single', 'hoh']), [s], 'status ' + s);
  }
  for (const h of ['NY', 'NYC', 'Yonkers', 'NJ']) {
    p.type('home', h);
    assert.deepStrictEqual(shown('home-', ['NJ', 'NY', 'NYC', 'Yonkers']), [h], 'home ' + h);
    assert.deepStrictEqual(shown('fs-', ['joint', 'separate', 'single', 'hoh']), ['joint'], 'the other group is untouched');
  }
});
test('starting tab: a first visit lands on About you; saved data lands on its saved tab, or on Income when that cannot be read', () => {
  assert.strictEqual(loadPage(null, { storage: memoryStorage() }).ui.selectedTab(), 'about', 'first visit');
  assert.strictEqual(loadPage().ui.selectedTab(), 'about', 'no storage at all');
  const saved = tab => {
    const data = { version: 3, year: 2026, open: {}, results: {}, years: { 2026: { 's0-salary': '90,000' } } };
    if (tab !== undefined) data.tab = tab;
    return loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(data) }) }).ui.selectedTab();
  };
  for (const t of ['income', 'family', 'expenses', 'paid', 'full', 'about']) assert.strictEqual(saved(t), t, 'saved ' + t);
  assert.strictEqual(saved('numbers'), 'full', 'the old name of the breakdown');
  for (const t of [undefined, 'nonsense', null, 3]) assert.strictEqual(saved(t), 'income', 'returning visitor, saved tab ' + t);
  // Saved under the page before the About you tab: same landing as then.
  const v2 = { version: 2, year: 2025, open: {}, results: {}, fields: { 's0-salary': '64,000' } };
  assert.strictEqual(loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(v2) }) }).ui.selectedTab(), 'income');
  // Unreadable storage counts as a first visit.
  assert.strictEqual(loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': '{not json' }) }).ui.selectedTab(), 'about');
});
test('check list links to where you live and the filing status jump to About you and focus the picked choice', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  let focused = null;
  for (const id of ['home-NJ', 'home-NY', 'home-NYC', 'home-Yonkers', 'fs-joint', 'fs-separate', 'fs-single', 'fs-hoh']) p.el(id).focus = () => { focused = id; };
  p.type('s0-salary', '90,000'); p.type('home', 'NYC'); p.type('filing-status', 'hoh');
  const run = p.recalc();
  const hoh = run.checks.find(c => c.field === 'filing-status');
  assert.ok(hoh, 'head of household with no dependent is flagged on the filing status: ' + JSON.stringify(run.checks.map(c => c.kind)));
  assert.strictEqual(run.sections['sec-about'].level, hoh.level === 'problem' ? 'problem' : 'caution', 'the About you section shows it');
  assert.strictEqual(run.sections.tabs.about, run.sections['sec-about'].level, 'and so does its step');
  assert.ok(run.html.includes('data-goto="filing-status"'), 'the check list links to it');
  p.ui.selectTab('family'); p.el('sec-about').open = false;
  assert.ok(p.ui.goTo('filing-status'));
  assert.deepStrictEqual([p.ui.selectedTab(), p.el('sec-about').open, focused], ['about', true, 'fs-hoh']);
  p.ui.selectTab('full');
  assert.ok(p.ui.goTo('home'));
  assert.deepStrictEqual([p.ui.selectedTab(), focused], ['about', 'home-NYC']);
  assert.strictEqual(p.ui.warningMeta('Unknown home "Mars"; New Jersey used.').field, 'home');
  // Fields of the Income step still lead there.
  p.ui.goTo('s0-salary');
  assert.strictEqual(p.ui.selectedTab(), 'income');
});
test('gatherInput is unchanged by the About you tab: every home and filing status gives what the page gave before', () => {
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'ui-fixtures', 'gather-input-by-home-and-status.json'), 'utf8'));
  assert.strictEqual(Object.keys(fx.expected).length, 16);
  for (const home of ['NJ', 'NY', 'NYC', 'Yonkers']) for (const status of ['joint', 'separate', 'single', 'hoh']) {
    const p = loadPage(null, { storage: memoryStorage() });
    for (const [id, v] of Object.entries(fx.household)) { if (typeof v === 'boolean') p.el(id).checked = v; else p.el(id).value = v; }
    p.type('home', home); p.type('filing-status', status);
    p.ui.flushSplit();
    assert.deepStrictEqual(p.input(), fx.expected[home + ' ' + status], home + ' ' + status);
  }
});
test('opening the menu closes the check list, and opening the check list closes the menu', () => {
  const p = loadPage();
  p.el('checks').setAttribute('data-items', 'true');   // the fake page does not parse the rendered list
  p.ui.setChecksOpen(true);
  assert.strictEqual(p.ui.checksOpen(), true);
  p.ui.setMenuOpen(true);
  assert.deepStrictEqual([p.ui.menuOpen(), p.ui.checksOpen(), p.el('more-menu').hidden, p.el('more-btn').getAttribute('aria-expanded')], [true, false, false, 'true']);
  p.ui.setChecksOpen(true);
  assert.deepStrictEqual([p.ui.menuOpen(), p.ui.checksOpen(), p.el('more-menu').hidden], [false, true, true]);
});

console.log('Household withholding');
test('three household fields map to spouse 1; spouse 2 always null; blank -> null for both', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NJ', 's1-work': 'NY', 'wh-fed': '31,000', 'wh-ny': '', 'wh-nj': '0' });
  assert.deepStrictEqual(p.input().spouses.map(s => s.withheld), [{ fed: 31000, ny: null, nj: 0 }, { fed: null, ny: null, nj: null }]);
  const more = p.el('sections').innerHTML;
  for (const t of ['>Federal income tax<', '>New York income tax<', '>New Jersey income tax<', 'id="wh-hint"']) {
    assert.ok(more.includes(t), 'missing text: ' + t);
  }
  assert.strictEqual(p.el('wh-hint').textContent, 'For all of 2026: the year-to-date amounts on your last 2026 pay stub, or your W-2. The plan for 2027 uses these.');
  assert.ok(!/id="s[01]-wh-/.test(more), 'no per-person withholding fields left');
  checkDisplay(p, p.recalc());
});
test('New York field hidden and sent as null when neither spouse works in New York', () => {
  const p = loadPage();
  p.set({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '100,000', 'wh-ny': '4,000' });
  p.recalc();
  assert.strictEqual(p.el('wh-ny-field').hidden, false);
  assert.strictEqual(p.input().spouses[0].withheld.ny, 4000);
  p.type('s0-work', 'NJ');
  assert.strictEqual(p.el('wh-ny-field').hidden, true);
  assert.deepStrictEqual(p.input().spouses.map(s => s.withheld.ny), [null, null]);
  const run = p.recalc();
  checkDisplay(p, run);
  assert.ok(!run.result.warnings.some(w => /^NY withholding entered/.test(w)), 'hidden entry is not sent');
  p.type('s1-work', 'NY');
  assert.strictEqual(p.el('wh-ny-field').hidden, false);
  assert.strictEqual(p.input().spouses[0].withheld.ny, 4000, 'entry comes back when the field shows again');
});

console.log('Plain-language inputs');
function matchingDetailsEnd(h, start) {
  const re = /<details\b|<\/details>/g;
  re.lastIndex = start;
  let depth = 0, m;
  while ((m = re.exec(h))) { depth += m[0] === '</details>' ? -1 : 1; if (depth === 0) return m.index; }
  return -1;
}
test('no form names, form numbers or boxes in any input label or hint', () => {
  const p = loadPage();
  const formHtml = template.slice(template.indexOf('<form'), template.indexOf('</form>'));
  // Less common situations is the one place where docs/spec.md section 17.10 names W-2 box 4 and Form 843 on purpose (the amount
  // to enter is read from there). Its texts are checked word for word below; every other label and hint is checked as before.
  const sections = p.el('sections').innerHTML, ssStart = sections.indexOf('<details class="panel sec" id="sec-ss"'), ssEnd = sections.indexOf('</details>', ssStart);
  assert.ok(ssStart > 0 && ssEnd > ssStart, 'Less common situations found');
  const ssText = unescape(sections.slice(ssStart, ssEnd).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ');
  const allowed = ['Add box 4 of every W-2 form', 'claim it from the Internal Revenue Service with Form 843'];
  let ssRest = ssText;
  for (const a of allowed) { assert.ok(ssRest.includes(a), 'spec text: ' + a); ssRest = ssRest.split(a).join(' '); }
  for (const word of ['W-2', '1099', 'box ', 'Form ']) assert.ok(!ssRest.includes(word), 'Less common situations has "' + word + '" outside the spec texts');
  let rest = sections.slice(0, ssStart) + sections.slice(ssEnd);
  // "For an exact plan: copy from your current forms" (docs/spec.md 20.8.2 S7) copies form lines by their printed names on purpose.
  // The fold holds folds of its own (22.8 P1), so its end is the matching close tag.
  const fStart = rest.indexOf('<details class="nx-fold" id="nx-forms"'), fEnd = matchingDetailsEnd(rest, fStart);
  assert.ok(fStart > 0 && fEnd > fStart, 'forms fold found');
  const formsText = unescape(rest.slice(fStart, fEnd).replace(/<[^>]*>/g, ' '));
  for (const a of ['Form W-4', 'Form IT-2104', 'Form NJ-W4', 'Step 2(c) , only two jobs', 'Step 3 , dependents and other credits', 'IT-2104.1 Part 1 , share of work in New York State', 'Line 2 , filing status', 'Line 5 , extra amount']) assert.ok(formsText.replace(/\s+/g, ' ').includes(a), 'spec text (S7 names, New forms 14): ' + a);
  rest = rest.slice(0, fStart) + rest.slice(fEnd);
  // "What to enter in your payroll" (docs/spec.md 20.8.11 OS5) names each group's form beside it on purpose ("Federal Form W-4"): it is an
  // answer to copy into a payroll screen, not an input label. Its form names are checked word for word, then it is left out like the forms fold.
  const pStart = rest.indexOf('<section class="nx-pay" id="nx-pay"'), pEnd = rest.indexOf('</section>', pStart) + 10;
  assert.ok(pStart > 0 && pEnd > pStart, 'payroll section found');
  const payText = unescape(rest.slice(pStart, pEnd).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ');
  assert.ok(payText.includes('What to enter in your payroll'), 'payroll heading');
  for (const word of ['W-2', '1099', 'box ']) assert.ok(!payText.includes(word), 'payroll section has "' + word + '"');
  for (const m of payText.matchAll(/Form (\S+)/g)) assert.ok(['W-4', 'IT-2104', 'NJ-W4'].includes(m[1]), 'payroll section names only the three forms: ' + m[0]);
  rest = rest.slice(0, pStart) + rest.slice(pEnd);
  const parts = [formHtml, rest];
  const text = unescape(parts.join(' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ');
  assert.ok(text.includes('Qualified dividends'), 'inputs were collected');
  for (const word of ['W-2', '1099', 'box ', 'Form ']) assert.ok(!text.includes(word), 'input text contains "' + word + '"');
  for (const re of [/\bw-?2\b/i, /\b1099\b/, /\bbox\s+\d/i, /\bform\s+\d/i, /\bschedule\s+[a-z0-9]/i]) assert.ok(!re.test(text), 'input text matches ' + re);
});
test('built page: no form names, form numbers or boxes in visible input labels or hints', () => {
  const labels = [], re = /moneyField\([^,]+,\s*'((?:[^'\\]|\\.)*)'(?:,\s*'((?:[^'\\]|\\.)*)')?|selectField\([^,]+,\s*'((?:[^'\\]|\\.)*)'|class="hint"[^>]*>([^<]*)</g;
  let m;
  while ((m = re.exec(html))) labels.push(...[m[1], m[2], m[3], m[4]].filter(Boolean));
  for (const g of loadPage().ui.DEP_GROUPS) labels.push(g.label);
  assert.ok(labels.length > 20, 'labels found: ' + labels.length);
  for (const word of ['W-2', '1099', 'box ', 'Form ']) {
    const hit = labels.find(l => l.includes(word));
    assert.ok(!hit, `"${word}" in input label or hint: ${hit}`);
  }
});
test('result labels name no forms or boxes', () => {
  const p = loadPage();
  p.set({ 's0-salary': '300,000', 's1-salary': '250,000', 'donations': '5,000', 'wh-fed': '40,000', 'wh-ny': '', 'wh-nj': '9,000',
    'childcare': '9,000', 'dcfsa-amount': '5,000', 'dep-u6': '1', 'interest': '20,000' });
  const text = unescape(withoutNextPlan(p.recalc().html).replace(/<[^>]*>/g, ' '));
  for (const re of [/W-2/, /1099/, /\bbox\s/i, /\bForm\s/, /\bSchedule\s/]) assert.ok(!re.test(text), 'results text matches ' + re);
});
test('a stale saved open state for All the numbers is ignored; it is always shown', () => {
  const storage = memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify({ version: 2, year: 2026, fields: {}, open: {}, results: { all: true, notes: true }, tab: 'numbers' }) });
  const p = loadPage(null, { storage });
  const h = p.recalc().html;
  assert.ok(/<section class="card" id="card-all"><h2>All the numbers<\/h2>/.test(h));
  assert.ok(/id="not-covered" data-open-key="notes" open>/.test(h), 'other saved states still restored');
  assert.strictEqual(p.ui.selectedTab(), 'full', 'old "numbers" tab maps to Full breakdown');
  p.type('s0-salary', '10');
  assert.ok(!('all' in JSON.parse(storage.getItem('nj-ny-tax-calculator')).results), 'stale value not saved again');
});
test('page works when storage is missing or throws', () => {
  for (const opts of [{}, { storageThrows: true }, { storage: { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } } }]) {
    const p = loadPage(null, opts);
    assert.doesNotThrow(() => { p.type('s0-salary', '50,000'); p.ui.clearYear(); p.ui.switchYear(2025); p.ui.switchYear(2026); });
    assert.strictEqual(p.el('band').getAttribute('data-status'), 'ok');
  }
});

console.log('Input sections and entry checks');
const CLEAN = { year: 2025, 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000' };
function checked(fields) {
  const p = loadPage();
  p.set(Object.assign({}, CLEAN, fields));
  const run = p.recalc();
  return { p, run, kinds: run.checks.map(c => c.kind) };
}
test('a clean household: "All set" and no problems or cautions', () => {
  const { run } = checked({});
  assert.strictEqual(run.checks.filter(c => c.level !== 'info').length, 0);
  assert.ok(run.html.includes('<span>All set</span>'));
  assert.strictEqual(run.sections['sec-jobs'].level, 'ok');
  for (const id of ['sec-deps', 'sec-donations', 'sec-paycheck', 'sec-childcare', 'sec-home', 'sec-invest', 'sec-withheld']) {
    assert.strictEqual(run.sections[id].level, 'empty', id + ' optional and empty');
  }
  const p = loadPage();
  p.set(Object.assign({}, CLEAN, { year: 2026 }));
  const r26 = p.recalc();
  assert.strictEqual(r26.checks.length, 0, 'no 2026 item in Check your entries');
  assert.ok(r26.html.includes('<span>All set</span>'));
  assert.ok(!/provisional/i.test(withoutNextPlan(r26.html) + p.el('sections').innerHTML));
  assert.ok(r26.result.warnings.some(w => /^Provisional/.test(w)), 'the engine still warns; the page just does not show it');
});

// [name, bad fields, kind, level, field, fixed fields]
const CHECK_CASES = [
  ['no income at all', { 's0-salary': '', 's1-salary': '', 'donations': '100' }, 'no-income', 'problem', 's0-salary', {}],
  ['salary for someone marked Not working', { 's1-work': 'none' }, 'not-working-salary', 'problem', 's1-work', {}],
  ['job location with no salary', { 's1-salary': '' }, 'job-no-salary', 'problem', 's1-salary', { 's1-salary': '', 's1-work': 'none' }],
  ['qualified dividends above total dividends', { 'ord-div': '1,000', 'qual-div': '2,000' }, 'qual-div', 'problem', 'qual-div', { 'ord-div': '1,000', 'qual-div': '500' }],
  ['unreadable amount', { 'interest': 'abc' }, 'bad-entry', 'problem', 'interest', { 'interest': '1,200' }],
  ['negative amount', { 'lt-gains': '-500' }, 'bad-entry', 'problem', 'lt-gains', { 'lt-gains': '500' }],
  ['unreadable count', { 'dep-u6': 'two' }, 'bad-entry', 'problem', 'dep-u6', { 'dep-u6': '2' }],
  ['paycheck deductions above salary', { 's1-k401': '80,000', 's1-health': '20,000' }, 'pretax', 'problem', 's1-k401', { 's1-k401': '20,000', 's1-health': '2,000' }],
  ['tax taken out above salaries', { 'wh-fed': '300,000', 'wh-ny': '9,000', 'wh-nj': '1,000' }, 'wh-over-salary', 'problem', 'wh-fed',
    { 'wh-fed': '40,000', 'wh-ny': '9,000', 'wh-nj': '1,000' }],
  ['New York tax taken out but nobody works there', { 's0-work': 'NJ', 'wh-ny': '5,000' }, 'ny-wh-no-ny', 'caution', 's0-work', { 's0-work': 'NJ', 'wh-ny': '' }],
  ['some tax taken out entered, not all', { 'wh-fed': '40,000' }, 'partial-wh', 'caution', 'wh-ny', { 'wh-fed': '40,000', 'wh-ny': '9,000', 'wh-nj': '1,000' }],
  ['childcare with no child under 13', { 'childcare': '5,000' }, 'childcare-no-kid', 'caution', 'childcare', { 'childcare': '5,000', 'dep-u6': '1' }],
  ['salary too small to be yearly', { 's0-salary': '900' }, 'salary-range', 'caution', 's0-salary', { 's0-salary': '90,000' }],
  ['salary over five million', { 's0-salary': '6,000,000' }, 'salary-range', 'caution', 's0-salary', { 's0-salary': '600,000' }],
  ['federal tax taken out too small for a year', { 'wh-fed': '100', 'wh-ny': '9,000', 'wh-nj': '1,000' }, 'wh-range', 'caution', 'wh-fed',
    { 'wh-fed': '40,000', 'wh-ny': '9,000', 'wh-nj': '1,000' }],
  ['state tax taken out too large', { 'wh-fed': '40,000', 'wh-ny': '9,000', 'wh-nj': '150,000' }, 'wh-range', 'caution', 'wh-nj',
    { 'wh-fed': '40,000', 'wh-ny': '9,000', 'wh-nj': '1,000' }],
  ['401(k) above the yearly limit (from the engine)', { 's0-k401': '40,000' }, 'k401-limit', 'caution', 's0-k401', { 's0-k401': '20,000' }],
  ['dependent care account above the limit (from the engine)', { 'dcfsa-amount': '10,000', 'childcare': '12,000', 'dep-u6': '1' }, 'fsa-limit', 'caution', 'dcfsa-amount',
    { 'dcfsa-amount': '5,000', 'childcare': '12,000', 'dep-u6': '1' }],
  ['dependent care account with no childcare costs (from the engine)', { 'dcfsa-amount': '3,000', 'dep-u6': '1' }, 'fsa-lost', 'caution', 'dcfsa-amount',
    { 'dcfsa-amount': '3,000', 'dep-u6': '1', 'childcare': '5,000' }],
  ['donations above 60% of income (from the engine)', { 'donations': '200,000' }, 'donation-limit', 'caution', 'donations', { 'donations': '5,000' }]
];
for (const [name, bad, kind, level, field, fix] of CHECK_CASES) {
  test('check fires and clears: ' + name, () => {
    const { p, run } = checked(bad);
    const hit = run.checks.find(c => c.kind === kind && c.field === field);
    assert.ok(hit, `${kind} on ${field} missing; got ${JSON.stringify(run.checks.map(c => [c.kind, c.field]))}`);
    assert.strictEqual(hit.level, level);
    const secId = secStatusField(field);
    const want = run.checks.some(c => c.level === 'problem' && c.field && secStatusField(c.field) === secId) ? 'problem' : level;
    assert.strictEqual(run.sections[secId].level, want, 'section status for ' + secId);
    assert.strictEqual(p.el(secId + '-status').getAttribute('data-status'), want);
    assert.ok(p.el(field + '-msg').innerHTML.includes(hit.text.replace(/'/g, '&#39;')), 'inline message next to the field');
    assert.ok(new RegExp('data-kind="' + kind + '"[^>]*data-field="' + field + '"><button type="button" class="check-link" data-goto="' + field + '"').test(run.html), 'clickable panel item');
    assert.ok(!run.html.includes('<span>All set</span>'));
    // Advisory only: the numbers are exactly what the engine computes for this input.
    assert.deepStrictEqual(JSON.parse(JSON.stringify(run.result.values)), JSON.parse(JSON.stringify(p.engine.computeTaxes(run.input).values)));
    const fixed = checked(fix);
    assert.ok(!fixed.run.checks.some(c => c.kind === kind), `${kind} still shown after the fix: ${JSON.stringify(fixed.run.checks.map(c => [c.kind, c.field]))}`);
  });
}
function secStatusField(field) {
  return /^s[01]-(salary|work)$/.test(field) ? 'sec-jobs' : /^s[01]-(k401|health)$/.test(field) ? 'sec-paycheck'
    : /^(childcare|dcfsa)/.test(field) ? 'sec-childcare' : /^wh-/.test(field) ? 'sec-withheld' : /^dep-/.test(field) ? 'sec-deps'
    : field === 'donations' ? 'sec-donations' : /^(property-tax|mortgage)$/.test(field) ? 'sec-home' : 'sec-invest';
}
test('a blank form (first visit or after Clear) shows one neutral line and no red, until something is entered', () => {
  const p = loadPage();
  for (const run of [p.recalc(), p.ui.clearYear()]) {
    assert.strictEqual(run.checks.length, 0, JSON.stringify(run.checks.map(c => c.kind)));
    const panel = run.html.slice(run.html.indexOf('id="check-pill"'), run.html.indexOf('id="card-income"'));
    assert.ok(panel.includes('<span>Enter a salary</span>') && panel.includes('data-goto="s0-salary"'));
    assert.ok(!/lvl-problem|lvl-caution|All set/.test(panel));
    for (const id of p.ui.SECTIONS) assert.strictEqual(run.sections[id].level, 'empty', id);
  }
  // Choosing a home or a filing status on the first tab is not an entry: still one neutral line, no red.
  for (const [id, values] of [['home', ['NY', 'NYC', 'Yonkers', 'NJ']], ['filing-status', ['separate', 'single', 'hoh', 'joint']]]) {
    for (const v of values) {
      p.type(id, v);
      const pick = p.recalc();
      assert.strictEqual(pick.checks.length, 0, id + '=' + v + ' ' + JSON.stringify(pick.checks.map(c => c.kind)));
      assert.ok(pick.html.includes('<span>Enter a salary</span>') && !/id="check-pill"[^>]*lvl-problem/.test(pick.html), id + '=' + v);
      for (const sec of p.ui.SECTIONS) assert.strictEqual(pick.sections[sec].level, 'empty', id + '=' + v + ' ' + sec);
    }
  }
  p.type('donations', '100');
  const run = p.recalc();
  assert.ok(run.checks.some(c => c.kind === 'no-income' && c.level === 'problem'), 'red once something is entered');
  assert.ok(!run.html.includes('Enter a salary<'));
  assert.strictEqual(run.sections['sec-jobs'].level, 'problem');
  const q = loadPage();
  q.type('s1-work', 'none');
  assert.ok(q.recalc().checks.some(c => c.kind === 'no-income'), 'changing a choice counts as entering something');
});
test('mortgage or property tax alone is not an error', () => {
  const { run } = checked({ 'mortgage': '9,000' });
  assert.strictEqual(run.checks.filter(c => c.level !== 'info').length, 0);
  assert.strictEqual(run.sections['sec-home'].level, 'ok');
});
test('engine-only warnings show once in the panel, in plain words; duplicates of page checks are dropped', () => {
  const { run } = checked({ 'ord-div': '1,000', 'qual-div': '2,000' });
  assert.ok(run.result.warnings.some(w => /^Qualified dividends exceed/.test(w)), 'engine warned too');
  assert.strictEqual(run.checks.filter(c => c.kind === 'qual-div').length, 1);
  assert.ok(!/id="warnings"/.test(run.html), 'no separate warnings box');
});
test('goTo opens the section that holds the field and focuses it', () => {
  const p = loadPage();
  let focused = null;
  p.el('mortgage').focus = () => { focused = 'mortgage'; };
  assert.strictEqual(p.el('sec-home').open, false);
  p.ui.goTo('mortgage');
  assert.strictEqual(p.el('sec-home').open, true);
  assert.strictEqual(focused, 'mortgage');
});
test('section summaries match what is entered, and show the empty wording when blank', () => {
  const blank = loadPage(); blank.recalc();
  const sum = (p, id) => p.el(id + '-sum').textContent;
  assert.strictEqual(sum(blank, 'sec-jobs'), 'You $0 in New York · Spouse $0 in New Jersey');
  assert.strictEqual(sum(blank, 'sec-about'), 'Living in New Jersey · Married filing jointly');
  for (const [id, t] of [['sec-deps', 'None'], ['sec-donations', 'None'], ['sec-paycheck', 'None'], ['sec-childcare', 'None'], ['sec-home', 'None'],
    ['sec-invest', 'None'], ['sec-withheld', 'Not entered']]) assert.strictEqual(sum(blank, id), t, id);
  const p = loadPage();
  p.set({ 's0-salary': '180,000', 's1-salary': '95,000', 'dep-u6': '1', 'dep-6-12': '1', 'donations': '5,000', 's0-k401': '20,000', 's1-k401': '3,500',
    's0-health': '2,400', 's1-health': '2,400', 'childcare': '12,000', 'dcfsa-amount': '5,000', 'property-tax': '14,000', 'mortgage': '9,000',
    'interest': '1,200', 'ord-div': '3,000', 'st-gains': '500', 'lt-gains': '3,500', 'wh-fed': '41,000', 'wh-ny': '9,800', 'wh-nj': '2,100' });
  p.recalc();
  const want = {
    'sec-jobs': 'You $180,000 in New York · Spouse $95,000 in New Jersey', 'sec-deps': '2 kids: 1 under 6, 1 age 6 to 12', 'sec-donations': '$5,000',
    'sec-paycheck': '401(k) $23,500 · Health premiums $4,800', 'sec-childcare': '$12,000 paid · $5,000 dependent care FSA',
    'sec-home': 'Property tax $14,000 · Mortgage interest $9,000', 'sec-invest': '$8,200 total',
    'sec-withheld': 'Federal $41,000 · New York $9,800 · New Jersey $2,100'
  };
  for (const [id, t] of Object.entries(want)) assert.strictEqual(sum(p, id), t, id);
  p.type('s1-work', 'none'); p.type('s1-salary', '');
  assert.strictEqual(sum(p, 'sec-jobs'), 'You $180,000 in New York · Spouse not working', 'summary follows every change');
  p.type('dep-adult', '1');
  assert.strictEqual(sum(p, 'sec-deps'), '3 dependents: 1 under 6, 1 age 6 to 12, 1 other dependent');
  // Where you live and the filing status are summed up on the About you tab only, not repeated on the Income tab.
  p.type('home', 'Yonkers'); p.type('filing-status', 'single');
  assert.strictEqual(sum(p, 'sec-about'), 'Living in Yonkers · Single');
  assert.strictEqual(sum(p, 'sec-jobs'), 'You $180,000 in New York');
  p.type('home', 'NJ'); p.type('filing-status', 'separate');
  assert.strictEqual(sum(p, 'sec-about'), 'Living in New Jersey · Married filing separately');
  assert.strictEqual(sum(p, 'sec-jobs'), 'You $180,000 in New York · Spouse not working');
});
test('Clear leaves open sections, results expanders, the selected tab and the year as they were', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.type('s0-salary', '70,000');
  p.el('sec-home').open = true; p.el('sec-jobs').open = false;
  p.el('inputs').dispatch('toggle', p.el('sec-home'));
  p.el('inputs').dispatch('toggle', { getAttribute: () => 'notes', open: true });
  p.ui.selectTab('family');
  p.ui.clearYear();
  for (const id of p.ui.SECTIONS.filter(id => id !== 'sec-w4')) assert.strictEqual(p.el(id).open, ['sec-about', 'sec-deps', 'sec-donations', 'sec-home'].includes(id), id);
  assert.ok(/<details id="not-covered" data-open-key="notes" open>/.test(p.recalc().html), 'results expander still open');
  const saved = JSON.parse(storage.getItem(p.ui.STORAGE_KEY));
  assert.deepStrictEqual([saved.year, saved.tab, saved.years, saved.results], [2026, 'family', {}, { notes: true }]);
  assert.deepStrictEqual(saved.open, { 'sec-deps': true, 'sec-donations': true, 'sec-home': true });
});

console.log('Colors');
function cssVars(block) {
  const out = {};
  for (const m of block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)) out[m[1]] = m[2];
  return out;
}
function luminance(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); }
test('text colors reach 4.5:1 on every background, light and dark', () => {
  const light = cssVars(template.slice(template.indexOf(':root {'), template.indexOf('}', template.indexOf(':root {'))));
  const darkStart = template.indexOf(':root {', template.indexOf('prefers-color-scheme: dark'));
  const dark = Object.assign({}, light, cssVars(template.slice(darkStart, template.indexOf('}', darkStart))));
  const TEXT = ['text', 'muted', 'good', 'bad', 'warn', 'info', 'accent', 'c-fed', 'c-pay', 'c-ny', 'c-nj'];
  const BACK = ['bg', 'panel', 'input-bg', 'band-bg'];
  let checks = 0;
  for (const [name, vars] of [['light', light], ['dark', dark]]) {
    for (const t of TEXT) for (const b of BACK) {
      assert.ok(vars[t] && vars[b], `${name}: missing --${t} or --${b}`);
      const r = contrast(vars[t], vars[b]);
      assert.ok(r >= 4.5, `${name}: --${t} ${vars[t]} on --${b} ${vars[b]} is ${r.toFixed(2)}:1`);
      checks++;
    }
    assert.ok(contrast(vars.panel, vars.accent) >= 4.5, `${name}: selected year label`);
  }
  console.log(`       (${checks} color pairs)`);
});
test('status and check items never rely on color alone: each has an icon and words', () => {
  const { p, run } = checked({ 's0-salary': '900', 'interest': 'abc' });
  for (const li of run.html.match(/<li class="check [^]*?<\/li>/g)) assert.ok(/<svg class="icon"/.test(li) && /<span>[^<]{5,}<\/span>/.test(li), li.slice(0, 120));
  for (const id of p.ui.SECTIONS) assert.ok(/<svg[^]*<span>[A-Z][a-z ]+<\/span>/.test(p.el(id + '-status').innerHTML), id);
  assert.ok(!/https?:|<img|url\(/.test(run.html), 'inline icons only');
});

console.log('Age groups');
test('every age inside a group gives the same engine result as its representative age', () => {
  const Engine = require('../src/engine.js');
  const sp = (ws, salary, extra) => Object.assign({ workState: ws, salary, k401: 0, healthPremiums: 0, withheld: { fed: null, ny: null, nj: null } }, extra || {});
  const households = [
    { name: 'low income, earned income credit', spouses: [sp('NJ', 18000), sp('NJ', 9000)], childcare: 3000 },
    { name: 'single low earner', spouses: [sp('NJ', 14000), sp('none', 0)] },
    { name: 'moderate, childcare account', spouses: [sp('NY', 30000), sp('NJ', 15000)], childcare: 6000, dcfsa: { amount: 2000, spouse: 1 } },
    { name: 'NJ credit range', spouses: [sp('NJ', 45000), sp('NY', 30000)], childcare: 4000 },
    { name: 'upper middle, itemizing', spouses: [sp('NY', 140000), sp('NJ', 90000)], propertyTax: 14000, mortgageInterest: 18000, donations: 5000, childcare: 12000 },
    { name: 'high income, investments', spouses: [sp('NY', 300000), sp('NY', 200000)], interest: 20000, ltGains: 80000, ordDividends: 10000, qualDividends: 8000 }
  ];
  function inputFor(h, year, deps) {
    return Object.assign({ year, dcfsa: { amount: 0, spouse: 0 }, childcare: 0, interest: 0, ordDividends: 0, qualDividends: 0, stGains: 0,
      ltGains: 0, donations: 0, propertyTax: 0, mortgageInterest: 0, options: DEFAULT_OPTIONS }, h, { name: undefined, dependents: deps });
  }
  const run = inp => { const r = Engine.computeTaxes(inp); return JSON.stringify({ v: r.values, w: r.warnings }); };
  let checks = 0;
  const groupsSeen = new Set();
  for (const year of [2025, 2026]) {
    for (const h of households) {
      for (const g of GROUPS) {
        const rep = { age: g.age, student: g.student };
        const cases = [];
        for (let a = g.ages[0]; a <= g.ages[1]; a++) cases.push({ age: a, student: g.student });
        if (g.alsoStudents) for (let a = g.alsoStudents[0]; a <= g.alsoStudents[1]; a++) cases.push({ age: a, student: true });
        for (const others of [[], [{ age: 4, student: false }], [{ age: 15, student: false }, { age: 20, student: true }]]) {
          const want = run(inputFor(h, year, others.concat([rep])));
          for (const c of cases) {
            assert.strictEqual(run(inputFor(h, year, others.concat([c]))), want,
              `${year} ${h.name}: age ${c.age}${c.student ? ' student' : ''} differs from group ${g.id} (age ${g.age})`);
            checks++;
          }
        }
        groupsSeen.add(g.id);
      }
    }
  }
  assert.strictEqual(groupsSeen.size, GROUPS.length);
  console.log(`       (${checks} age comparisons)`);
});
test('neighboring groups really differ (no split is wasted)', () => {
  const Engine = require('../src/engine.js');
  const sp = (ws, salary) => ({ workState: ws, salary, k401: 0, healthPremiums: 0, withheld: { fed: null, ny: null, nj: null } });
  const base = { year: 2025, spouses: [sp('NJ', 30000), sp('NY', 20000)], dcfsa: { amount: 0, spouse: 0 }, childcare: 5000, interest: 0,
    ordDividends: 0, qualDividends: 0, stGains: 0, ltGains: 0, donations: 0, propertyTax: 0, mortgageInterest: 0, options: DEFAULT_OPTIONS };
  const results = GROUPS.map(g => JSON.stringify(Engine.computeTaxes(Object.assign({}, base, { dependents: [{ age: g.age, student: g.student }] })).values));
  for (let i = 1; i < results.length; i++) assert.notStrictEqual(results[i], results[i - 1], GROUPS[i - 1].id + ' vs ' + GROUPS[i].id);
});
test('the page uses exactly these groups and representative ages', () => {
  const p = loadPage();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(p.ui.DEP_GROUPS)).map(g => [g.id, g.age, g.student]), GROUPS.map(g => [g.id, g.age, g.student]));
});

// ---------- real browser checks (optional) ----------
// ---------- export and import ----------
// The files in tests/export-fixtures are PERMANENT. Never edit or delete one, only add new ones: each is a file
// someone may still have, and importing it must keep giving the same entries and results in every later version.
console.log('Export and import (fake DOM)');
const FIXTURE_DIR = path.join(__dirname, 'export-fixtures');
// The file field names as first published. A later version may only add names after these, never rename or drop one.
const FILE_FIELD_NAMES_V1 = [
  ['you.work', 'choice'], ['you.salary', 'money'], ['you.k401', 'money'], ['you.healthPremiums', 'money'], ['you.healthFsa', 'money'], ['you.hsa', 'money'], ['you.age55', 'yesno'],
  ['spouse.work', 'choice'], ['spouse.salary', 'money'], ['spouse.k401', 'money'], ['spouse.healthPremiums', 'money'], ['spouse.healthFsa', 'money'], ['spouse.hsa', 'money'], ['spouse.age55', 'yesno'],
  ['dependents.under6', 'count'], ['dependents.age6to12', 'count'], ['dependents.age13to16', 'count'], ['dependents.age17to18', 'count'],
  ['dependents.college17to21', 'count'], ['dependents.college22to23', 'count'], ['dependents.other', 'count'],
  ['hsaCoverage', 'choice'], ['childcare', 'money'], ['dcfsa.amount', 'money'], ['dcfsa.from', 'choice'],
  ['interest', 'money'], ['ordDividends', 'money'], ['qualDividends', 'money'], ['stGains', 'money'], ['ltGains', 'money'],
  ['donations', 'money'], ['propertyTax', 'money'], ['mortgageInterest', 'money'], ['withheld.fed', 'money'], ['withheld.ny', 'money'], ['withheld.nj', 'money']
];
const plain = x => JSON.parse(JSON.stringify(x));
const planOf = (page, text) => plain(page.ui.planImport(text));
const fileOf = obj => JSON.stringify(Object.assign({ app: 'tax-calculator', format: 1, exported: '2026-12-10' }, obj));
const savedYears = storage => JSON.parse(storage.getItem('nj-ny-tax-calculator')).years;
// Two years with every kind of field, a cents amount, a zero, a non-default choice and a confirmed note.
function fillTwoYears(p) {
  p.ui.switchYear(2025);
  for (const [id, v] of Object.entries({ 's0-salary': '180,000', 's1-salary': '90,000', 's0-k401': '23,000', 's1-health': '2,000', 's0-hsa': '4,000',
    'childcare': '8,000', 'dcfsa-amount': '5,000', 'donations': '2,500.50', 'interest': '0', 'wh-fed': '40,000', 'wh-nj': '3,000', 'dep-u6': '2' })) p.type(id, v);
  p.type('dcfsa-spouse', '1'); p.type('hsa-coverage', 'self');
  p.el('s1-age55').checked = true; p.type('s1-age55', true);
  p.ui.switchYear(2026);
  for (const [id, v] of Object.entries(FSA26)) p.type(id, v);
  p.type('dep-adult', '1');
  const note = p.recalc().checks.find(c => c.kind === 'health-fsa-limit');
  p.ui.setConfirmed(note.key, true);
}

test('file field names: the first published list is kept in order, with the same types; new names only after it', () => {
  const p = loadPage();
  const now = JSON.parse(JSON.stringify(p.ui.FILE_FIELDS)).map(f => [f.path, f.type]);
  assert.deepStrictEqual(now.slice(0, FILE_FIELD_NAMES_V1.length), FILE_FIELD_NAMES_V1);
  assert.strictEqual(new Set(now.map(f => f[0])).size, now.length, 'no name twice');
  assert.strictEqual(p.ui.FILE_FORMAT, 1);
  const doc = fs.readFileSync(path.join(ROOT, 'docs', 'export-format.md'), 'utf8');
  // Every field by its full name, `spouse.` ones too.
  const documented = name => doc.includes('`' + name + '`');
  for (const [name] of now) assert.ok(documented(name), 'documented: ' + name);
});
test('export: shape, two-space JSON, file names; empty fields and defaults left out; a typed 0 and cents kept', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  fillTwoYears(p);
  const data = JSON.parse(p.ui.exportText('all', '2026-12-10'));
  assert.deepStrictEqual(Object.keys(data), ['app', 'format', 'exported', 'years']);
  assert.deepStrictEqual([data.app, data.format, data.exported, Object.keys(data.years)], ['tax-calculator', 1, '2026-12-10', ['2025', '2026']]);
  assert.deepStrictEqual(data.years['2025'], {
    filing: 'joint', home: 'NJ',
    you: { salary: 180000, k401: 23000, hsa: 4000 },
    spouse: { salary: 90000, healthPremiums: 2000, age55: true },
    dependents: { under6: 2 }, hsaCoverage: 'self', childcare: 8000, dcfsa: { amount: 5000, from: 'spouse' },
    interest: 0, donations: 2500.5, withheld: { fed: 40000, nj: 3000 }
  });
  const y26 = data.years['2026'];
  assert.deepStrictEqual([y26.you, y26.spouse, y26.dependents], [{ salary: 150000, healthFsa: 3875.5 }, { salary: 90000 }, { other: 1 }]);
  assert.deepStrictEqual(y26.confirmed.map(c => [c.kind, c.field]), [['health-fsa-limit', 'you.healthFsa']], 'notes name file fields, not page ids');
  assert.ok(!/s0-|s1-|dep-|wh-/.test(JSON.stringify(data)), 'no page element ids in the file');
  const text = p.ui.exportText('all', '2026-12-10');
  assert.ok(text.startsWith('{\n  "app": "tax-calculator",\n  "format": 1,') && text.endsWith('}\n'), 'two-space indent');
  assert.deepStrictEqual(Object.keys(JSON.parse(p.ui.exportText(2026, '2026-12-10')).years), ['2026'], 'this year only');
  assert.strictEqual(p.ui.exportFileName('all', '2026-12-10'), 'tax-calculator-all-2026-12-10.json');
  assert.strictEqual(p.ui.exportFileName(2026, '2026-12-10'), 'tax-calculator-2026-2026-12-10.json');
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(p.ui.exportData('all').exported), 'today, as YYYY-MM-DD');
});
test('Export menu item: disabled with a reason when nothing is entered in any year; enabled once something is', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(p.ui.yearsWithData())), []);
  assert.deepStrictEqual(plain(p.ui.exportData('all').years), {});
  assert.strictEqual(p.ui.syncExportItem(), false);
  assert.deepStrictEqual([p.el('menu-export').getAttribute('aria-disabled'), p.el('menu-export-why').hidden], ['true', false]);
  assert.strictEqual(p.ui.openExportDialog(), false, 'no dialog with nothing to export');
  assert.ok(/id="menu-export-why"[^>]*>Nothing entered yet</.test(template));
  p.type('s1-work', 'none');
  assert.strictEqual(p.ui.syncExportItem(), true, 'a changed choice is data');
  assert.deepStrictEqual([p.el('menu-export').getAttribute('aria-disabled'), p.el('menu-export-why').hidden], ['false', true]);
  assert.deepStrictEqual(plain(p.ui.exportData(2026).years['2026']), { filing: 'joint', home: 'NJ', spouse: { work: 'none' } });
});
test('menu lists Export, Import, then Clear; dialogs match the clear dialog', () => {
  const items = template.match(/role="menuitem" id="([a-z-]+)"/g).map(s => s.split('id="')[1].slice(0, -1));
  assert.deepStrictEqual(items, ['menu-export', 'menu-import', 'menu-clear']);
  for (const id of ['export-dialog', 'import-dialog']) assert.ok(new RegExp('<dialog class="confirm[^"]*" id="' + id + '" aria-labelledby=').test(template), id);
  assert.ok(!/copy to clipboard|clipboard|share link/i.test(template), 'no clipboard or share-link export');
});
test('fixtures: every format-N-*.json in tests/export-fixtures imports to the expected entries and results', () => {
  const files = fs.readdirSync(FIXTURE_DIR).filter(f => /^format-\d+-.+\.json$/.test(f) && !/-expected(-[a-z0-9-]+)?\.json$/.test(f));
  assert.ok(files.includes('format-1-full.json') && files.includes('format-1-minimal.json'), files.join(', '));
  assert.ok(files.includes('format-1-separate.json') && files.includes('format-1-head-of-household.json'), files.join(', '));
  // Expectations live in format-N-expected.json and in later format-N-expected-<topic>.json files; a fixture is recorded in exactly one.
  const expectedFor = fmt => {
    const all = {};
    for (const f of fs.readdirSync(FIXTURE_DIR).filter(f => new RegExp('^format-' + fmt + '-expected(-[a-z0-9-]+)?\\.json$').test(f))) {
      for (const [k, v] of Object.entries(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, f), 'utf8')).fixtures)) {
        assert.ok(!(k in all), k + ' recorded twice'); all[k] = v;
      }
    }
    return all;
  };
  for (const name of files) {
    const fmt = name.split('-')[1], expected = expectedFor(fmt)[name];
    assert.ok(expected, 'expected results recorded for ' + name);
    const text = fs.readFileSync(path.join(FIXTURE_DIR, name), 'utf8');
    const p = loadPage(null, { storage: memoryStorage() });
    const plan = planOf(p, text);
    assert.deepStrictEqual([plan.error, plan.notes], [undefined, []], name);
    assert.ok(plan.years.every(e => e.status === 'new'), name + ': every year new on a blank page');
    p.ui.applyImport(plan, {});
    assert.deepStrictEqual(Object.keys(expected).sort(), Object.keys(JSON.parse(text).years).sort(), name + ': every year has expected results');
    for (const [y, want] of Object.entries(expected)) {
      p.ui.switchYear(Number(y));
      const run = p.recalc();
      assert.deepStrictEqual(JSON.parse(JSON.stringify(run.input)), withoutStub(want.input), `${name} ${y}: engine input (no pay stub since 20.8.5)`);
      for (const [k, v] of Object.entries(want.results)) assert.strictEqual(run.result.values[k], v, `${name} ${y}: ${k}`);
      assert.ok(Object.keys(want.results).length >= 12);
      assert.strictEqual(run.checks.filter(c => c.confirmed).length, want.confirmedNotes, `${name} ${y}: checked notes`);
      if (want.returns) {
        want.returns.forEach((r, i) => { for (const [k, v] of Object.entries(r)) assert.strictEqual(run.result.returns[i].values[k], v, `${name} ${y} return ${i}: ${k}`); });
        assert.strictEqual(run.joint.values.total_tax, want.jointTotalTax, `${name} ${y}: filed jointly instead`);
      }
      // The page sends no pay stub since the catch-up was removed (docs/spec.md 20.8.5), so no file gives a current-year plan.
      assert.ok(!('withholdingPlan' in run.result), `${name} ${y}: no withholding plan`);
      // A file from before the W-4 helper has no helper entry at all; one with pay stub entries keeps them in their hidden boxes.
      // Since 20.8.11 (OS3, OS8) the page writes the defaults and, in "auto" mode, the routine's entries into the boxes without saving
      // them, so "no helper entry" is read from what is saved, not from the box text.
      if (!('withholdingPlan' in want) && !('nextYearPlan' in want)) { const saved = p.ui.formFields(); for (const id of p.ui.W4_IDS) assert.ok(String(saved[id] || '').trim() === '', `${name} ${y}: helper field ${id} saved empty`); }
      if ('nextYearPlan' in want) {
        const nx = p.ui.w4NextNow();
        assert.deepStrictEqual(plain(nx.input), want.nextYearInput, `${name} ${y}: next year input`);
        assert.deepStrictEqual(plain(nx.plan), want.nextYearPlan, `${name} ${y}: plan for next year`);
      }
    }
  }
  // The filing status fixtures use every field added with the filing statuses.
  const usedNew = new Set();
  const walkUsed = (o, prefix) => { for (const [k, v] of Object.entries(o)) { const p2 = prefix ? prefix + '.' + k : k; if (v && typeof v === 'object' && !Array.isArray(v)) walkUsed(v, p2); else usedNew.add(p2); } };
  for (const f of ['format-1-separate.json', 'format-1-head-of-household.json']) for (const y of Object.values(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, f), 'utf8')).years)) walkUsed(y, '');
  const allPaths = plain(loadPage().ui.FILE_FIELDS).map(f => f.path), firstHome = allPaths.indexOf('dependents.age4to5');
  const firstW4 = allPaths.indexOf('you.paystub.frequency');
  const newNames = allPaths.slice(FILE_FIELD_NAMES_V1.length, firstHome).filter(n => !/^claimedBy\.(age17to18|college22to23|other|age6to12)$/.test(n));
  for (const n of newNames.concat(['filing'])) assert.ok(usedNew.has(n), 'filing status fixtures use ' + n);
  // The New York home fixtures use every field added with the New York homes, and every New York home.
  const usedHome = new Set(), homes = new Set();
  for (const f of ['format-1-new-york-city.json', 'format-1-yonkers.json']) {
    for (const y of Object.values(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, f), 'utf8')).years)) { homes.add(y.home); }
  }
  for (const f of ['format-1-new-york-city.json', 'format-1-yonkers.json']) {
    for (const y of Object.values(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, f), 'utf8')).years)) {
      (function walk(o, prefix) { for (const [k, v] of Object.entries(o)) { const p2 = prefix ? prefix + '.' + k : k; if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, p2); else usedHome.add(p2); } })(y, '');
    }
  }
  assert.ok(firstHome > FILE_FIELD_NAMES_V1.length, 'New York home fields come after the filing status fields');
  assert.ok(firstW4 > firstHome, 'W-4 helper fields come after the New York home fields');
  for (const n of allPaths.slice(firstHome, firstW4)) assert.ok(usedHome.has(n), 'New York home fixtures use ' + n);
  // The W-4 helper fixtures use every field added with the helper.
  const usedW4 = new Set();
  for (const f of ['format-1-w4-couple-shortfall.json', 'format-1-w4-single-over-withheld.json', 'format-1-w4-all-boxes.json']) {
    for (const y of Object.values(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, f), 'utf8')).years)) {
      (function walk(o, prefix) { for (const [k, v] of Object.entries(o)) { const p2 = prefix ? prefix + '.' + k : k; if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, p2); else usedW4.add(p2); } })(y, '');
    }
  }
  const firstSs = allPaths.indexOf('you.socialSecurityWithheld');
  assert.ok(firstSs > firstW4, 'extra Social Security fields come after the W-4 helper fields');
  for (const n of allPaths.slice(firstW4, firstSs)) assert.ok(usedW4.has(n), 'W-4 helper fixtures use ' + n);
  // The extra Social Security fixture uses both fields added with Less common situations.
  const usedSs = new Set();
  for (const y of Object.values(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'format-1-extra-social-security.json'), 'utf8')).years)) {
    (function walk(o, prefix) { for (const [k, v] of Object.entries(o)) { const p2 = prefix ? prefix + '.' + k : k; if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, p2); else usedSs.add(p2); } })(y, '');
  }
  const firstNext = allPaths.indexOf('you.nextYear.checksBeforeChange');
  assert.ok(firstNext > firstSs, 'the plan for next year fields come after the extra Social Security fields');
  assert.deepStrictEqual(allPaths.slice(firstSs, firstNext), ['you.socialSecurityWithheld', 'spouse.socialSecurityWithheld']);
  for (const n of allPaths.slice(firstSs, firstNext)) assert.ok(usedSs.has(n), 'extra Social Security fixture uses ' + n);
  // The plan for next year fixture uses both fields added with section 18; section 20's fields follow (their own fixture test).
  const firstPlan = allPaths.indexOf('you.nextYear.pay');
  assert.deepStrictEqual(allPaths.slice(firstNext, firstPlan), ['you.nextYear.checksBeforeChange', 'spouse.nextYear.checksBeforeChange']);
  // Section 20's fields come last; the amounts besides pay of 20.8.9 (household ones under nextYear.) follow them.
  assert.ok(allPaths.slice(firstPlan).every(n => /^((you|spouse)\.)?nextYear\./.test(n)), 'section 20 fields come last');
  const usedNext = new Set();
  for (const y of Object.values(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'format-1-next-year.json'), 'utf8')).years)) {
    (function walk(o, prefix) { for (const [k, v] of Object.entries(o)) { const p2 = prefix ? prefix + '.' + k : k; if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, p2); else usedNext.add(p2); } })(y, '');
  }
  for (const n of allPaths.slice(firstNext, firstPlan)) assert.ok(usedNext.has(n), 'plan for next year fixture uses ' + n);
  for (const h of ['NY', 'NYC', 'Yonkers']) assert.ok(homes.has(h), 'New York home fixtures cover ' + h);
  assert.ok(usedNew.has('claimedBy.under6') && usedNew.has('claimedBy.college17to21'), 'claimants of several groups');
  const full = JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'format-1-full.json'), 'utf8'));
  const used = new Set();
  for (const y of Object.values(full.years)) for (const [k, v] of Object.entries(y)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) Object.keys(v).forEach(s => used.add(k + '.' + s)); else used.add(k);
  }
  for (const [name] of FILE_FIELD_NAMES_V1.concat([['filing'], ['home'], ['confirmed']])) assert.ok(used.has(name), 'full fixture uses ' + name);
  assert.deepStrictEqual(Object.keys(full.years), ['2025', '2026']);
  for (const f of fs.readdirSync(FIXTURE_DIR)) assert.ok(!fs.readFileSync(path.join(FIXTURE_DIR, f), 'utf8').includes('3922'), f);
});
test('upgrade chain: format n files run every step n to n+1 in order; a missing step refuses the file; every published format has its step', () => {
  const p = loadPage();
  const chain = { 1: d => Object.assign({}, d, { format: 2, steps: (d.steps || []).concat('1to2') }), 2: d => Object.assign({}, d, { format: 3, steps: d.steps.concat('2to3') }) };
  const out = JSON.parse(JSON.stringify(p.ui.upgradeFile({ format: 1, years: {} }, chain, 3)));
  assert.deepStrictEqual([out.format, out.steps], [3, ['1to2', '2to3']]);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(p.ui.upgradeFile({ format: 2, steps: [] }, chain, 3))).steps, ['2to3'], 'starts at the file format');
  assert.strictEqual(p.ui.upgradeFile({ format: 1 }, { 2: chain[2] }, 3), null, 'gap in the chain');
  assert.strictEqual(p.ui.upgradeFile({ format: 3, x: 1 }, chain, 3).x, 1, 'current format untouched');
  for (let n = 1; n < p.ui.FILE_FORMAT; n++) assert.strictEqual(typeof p.ui.FILE_UPGRADES[n], 'function', 'upgrade step ' + n);
  assert.deepStrictEqual(Object.keys(p.ui.FILE_UPGRADES), [], 'format 1 needs no steps');
});
test('refused files: newer format, not JSON, not from this app, over 1 MB; nothing changes', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.type('s0-salary', '90,000');
  const before = storage.getItem('nj-ny-tax-calculator');
  const E = JSON.parse(JSON.stringify(p.ui.IMPORT_ERRORS));
  assert.strictEqual(E.tooNew, 'This file is from a newer version of the calculator. Import it in the newest version.');
  const cases = [
    [fileOf({ format: 2, years: { 2026: { you: { salary: 1 } } } }), E.tooNew],
    ['{not json', E.notJson], ['', E.notJson],
    [JSON.stringify({ app: 'other', format: 1, years: {} }), E.notOurs], ['[1,2]', E.notOurs], ['"x"', E.notOurs], ['null', E.notOurs],
    [fileOf({ format: '1', years: {} }), E.notOurs], [fileOf({ format: 1.5, years: {} }), E.notOurs], [fileOf({ format: 0, years: {} }), E.notOurs],
    [fileOf({ years: [] }), E.notOurs], [fileOf({ years: null }), E.notOurs],
    [' '.repeat(1024 * 1024 + 1), E.tooBig],
    [fileOf({ years: {} }), E.empty]
  ];
  for (const [text, want] of cases) {
    const plan = planOf(p, text);
    assert.strictEqual(plan.error, want, text.slice(0, 60));
    assert.deepStrictEqual(JSON.parse(JSON.stringify(p.ui.applyImport(plan, {}))).imported, [], 'nothing imported');
  }
  assert.strictEqual(p.input().spouses[0].salary, 90000);
  assert.deepStrictEqual(savedYears(storage), JSON.parse(before).years, 'saved data unchanged');
});
test('years: 2024 and other unsupported years are skipped and named; other filing or home refused for that year; the rest imports', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  const plan = planOf(p, fileOf({ years: {
    2024: { you: { salary: 70000 } }, 2025: { filing: 'widowed', you: { salary: 1 } }, 2026: { home: 'PA', you: { salary: 2 } }, 1999: {}, abc: {} } }));
  assert.strictEqual(plan.error, 'There is nothing in this file to import.');
  assert.deepStrictEqual(plan.notes, ['1999 is not supported by this version and was skipped', '2024 is not supported by this version and was skipped',
    '2025 was skipped: this calculator does not handle that filing status', '2026 was skipped: this calculator only handles a home in New Jersey or New York',
    'abc is not supported by this version and was skipped']);
  const mixed = planOf(p, fileOf({ years: { 2024: { you: { salary: 70000 } }, 2026: { filing: 'joint', home: 'NJ', you: { salary: 100000 } } } }));
  assert.deepStrictEqual(mixed.notes, ['2024 is not supported by this version and was skipped']);
  assert.deepStrictEqual(mixed.years.map(e => [e.year, e.summary]), [[2026, '2026: new, 1 value']]);
  assert.strictEqual(p.ui.applyImport(mixed, {}).message, 'Imported 2026.');
  assert.strictEqual(p.input().spouses[0].salary, 100000);
  assert.ok(!p.el('year').innerHTML.includes('2024'));
});
test('unknown fields are skipped and listed in one line; unreadable values are skipped and listed; values are cleaned like typed input', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  const plan = planOf(p, fileOf({ years: { 2026: {
    you: { salary: '185,000', bonus: 5 }, spouse: { salary: 'lots', work: 'Mars', age55: 'yes' }, pets: 2,
    dependents: { under6: 2.5, other: '3' }, donations: -500, propertyTax: 999999999999999, mortgageInterest: '$1,234.567', withheld: { fed: null, ny: '' } } } }));
  assert.deepStrictEqual(plan.notes, ['2 unknown fields were skipped: you.bonus, pets',
    '4 values could not be read and were skipped: 2026 spouse.salary, 2026 spouse.work, 2026 spouse.age55, 2026 dependents.under6']);
  p.ui.applyImport(plan, {});
  const i = p.input();
  assert.deepStrictEqual([i.spouses[0].salary, i.spouses[1].salary, i.spouses[1].workState, i.dependents.length, i.donations, i.propertyTax, i.mortgageInterest],
    [185000, 0, 'NJ', 3, -500, 999999999999, 1234.57]);
  assert.deepStrictEqual([i.spouses[0].withheld.fed, i.spouses[0].withheld.ny], [null, null], 'null and blank mean empty');
  assert.strictEqual(p.el('s0-salary').value, '185,000', 'shown as the page formats it');
});
test('comparison: new, identical and conflicting years; only differing fields, plain labels, page formatting, "empty" for blanks', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  p.ui.switchYear(2025);
  p.type('s0-salary', '80,000');
  p.ui.switchYear(2026);
  for (const [id, v] of Object.entries({ 's0-salary': '185,000', 's1-salary': '92,000', 'donations': '6,000', 'dep-u6': '1' })) p.type(id, v);
  const same25 = plain(p.ui.exportData(2025, '2026-12-10').years['2025']);
  const plan = planOf(p, fileOf({ years: {
    2025: same25,
    2026: { you: { salary: 190000.5 }, spouse: { salary: 92000, work: 'NY', age55: true }, dependents: { under6: 1, age6to12: 2 }, dcfsa: { from: 'spouse' } } } }));
  assert.deepStrictEqual(plan.notes, []);
  assert.deepStrictEqual(plan.years.map(e => [e.year, e.status, e.summary]), [[2025, 'same', '2025: identical, nothing to do'], [2026, 'diff', '2026: 6 values differ from what is saved']]);
  assert.deepStrictEqual(plan.years[1].rows.map(r => [r.label, r.now, r.file]), [
    ['Your salary', '$185,000', '$190,000.50'],
    ['Where your spouse\'s job is', 'New Jersey', 'New York'],
    ['Your spouse is 55 or older', 'No', 'Yes'],
    ['Kids 6 to 12', '0', '2'],
    ['Whose paycheck the dependent care FSA comes from', 'You', 'Your spouse'],
    ['Donations to charity', '$6,000', 'empty']
  ]);
  assert.strictEqual(plan.years[1].same, 30, '36 values, 6 differ');
  const fresh = planOf(loadPage(null, { storage: memoryStorage() }), fileOf({ years: { 2025: same25 } }));
  assert.deepStrictEqual(fresh.years.map(e => e.summary), ['2025: new, 1 value']);
  assert.ok(/Your spouse's salary/.test(JSON.stringify(p.ui.FILE_FIELDS)), 'per-person labels say whose');
});
test('keep versus use: "Keep what is saved" leaves that year as it is; "Use the file" replaces; years not in the file are never touched', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.ui.switchYear(2025); p.type('s0-salary', '80,000'); p.type('donations', '1,000');
  p.ui.switchYear(2026); p.type('s0-salary', '90,000');
  const plan = planOf(p, fileOf({ years: { 2025: { you: { salary: 81000 } }, 2026: { you: { salary: 91000 } } } }));
  const before25 = savedYears(storage)['2025'];
  const r = p.ui.applyImport(plan, { 2025: 'keep' });
  assert.deepStrictEqual([JSON.parse(JSON.stringify(r.imported)), r.message], [[2026], 'Imported 2026.']);
  assert.strictEqual(p.el('import-done').textContent, 'Imported 2026.');
  assert.strictEqual(p.el('import-done').hidden, false, 'short confirmation shown');
  assert.strictEqual(p.input().spouses[0].salary, 91000, 'the year on screen shows the file');
  assert.deepStrictEqual(savedYears(storage)['2025'], before25, '2025 kept');
  const only26 = planOf(p, fileOf({ years: { 2026: { you: { salary: 92000 } } } }));
  assert.strictEqual(p.ui.applyImport(only26).message, 'Imported 2026.', 'use the file is the default');
  assert.deepStrictEqual(savedYears(storage)['2025'], before25, 'a year not in the file is untouched');
  p.type('s0-salary', '93,000');
  assert.strictEqual(p.el('import-done').hidden, true, 'confirmation goes away on the next edit');
  // A file year that is empty replaces a saved year with nothing: every saved value differs.
  const blank = planOf(p, fileOf({ years: { 2026: {} } }));
  assert.deepStrictEqual([blank.years[0].status, blank.years[0].rows.map(r => r.file)], ['diff', ['empty']]);
});
test('import on a blank year shows the newest imported year; on a filled year it stays put', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  const plan = planOf(p, fileOf({ years: { 2025: { you: { salary: 81000 } } } }));
  assert.strictEqual(p.ui.applyImport(plan, {}).message, 'Imported 2025.');
  assert.deepStrictEqual([p.ui.currentYear(), p.el('year').value, p.input().spouses[0].salary], [2025, '2025', 81000]);
  p.ui.switchYear(2026); p.type('s0-salary', '1,000');
  p.ui.applyImport(planOf(p, fileOf({ years: { 2025: { you: { salary: 82000 } } } })), {});
  assert.deepStrictEqual([p.ui.currentYear(), p.input().spouses[0].salary], [2026, 1000]);
});
test('round trip: export all, clear everything, import gives the same saved state and the same results for every year', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  fillTwoYears(p);
  // Leaving each box formats it, as in the browser.
  for (const y of [2025, 2026]) { p.ui.switchYear(y); for (const id of Object.keys(savedYears(storage)[y])) p.el('inputs').dispatch('focusout', p.el(id)); }
  p.ui.saveState();
  const results = {};
  for (const y of [2025, 2026]) { p.ui.switchYear(y); results[y] = p.recalc().result.values; }
  const before = savedYears(storage), text = p.ui.exportText('all');
  for (const y of [2025, 2026]) { p.ui.switchYear(y); p.ui.clearYear(); }
  assert.deepStrictEqual(savedYears(storage), {}, 'everything cleared');
  for (const q of [p, loadPage(null, { storage: memoryStorage() })]) {
    q.ui.applyImport(planOf(q, text), {});
    for (const y of [2025, 2026]) { q.ui.switchYear(y); { const got = q.recalc().result.values; const bad = Object.keys(results[y]).filter(k => JSON.stringify(got[k]) !== JSON.stringify(results[y][k])).map(k => k + ' ' + results[y][k] + ' -> ' + got[k]); assert.strictEqual(bad.join(' | '), '', y + ' results'); } }
    q.ui.saveState();
    const st = q === p ? storage : null;
    const after = st ? savedYears(st) : JSON.parse(JSON.stringify(q.ctx.TaxUI.exportData('all').years));
    if (st) {
      const diff = [];
      for (const y of new Set(Object.keys(after).concat(Object.keys(before)))) for (const k of new Set(Object.keys(after[y] || {}).concat(Object.keys(before[y] || {})))) {
        if (JSON.stringify((after[y] || {})[k]) !== JSON.stringify((before[y] || {})[k])) diff.push(`${y} ${k}: ${JSON.stringify((before[y] || {})[k])} -> ${JSON.stringify((after[y] || {})[k])}`);
      }
      assert.strictEqual(diff.join(' | '), '', 'saved state identical');
      assert.deepStrictEqual(after, before, 'saved state identical');
    }
    else assert.deepStrictEqual(after, JSON.parse(text).years, 'a second browser exports the same file');
  }
});
test('prototype keys in a file are ignored and listed; nothing on Object.prototype changes', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  const text = '{"app":"tax-calculator","format":1,"years":{"__proto__":{"polluted":1},"2026":{"__proto__":{"polluted":2},"constructor":{"prototype":{"polluted":3}},' +
    '"you":{"__proto__":{"polluted":4},"salary":100000},"confirmed":[{"__proto__":{"kind":"x"},"text":"y"}]}}}';
  const plan = planOf(p, text);
  assert.deepStrictEqual(plan.notes, ['__proto__ is not supported by this version and was skipped', '3 unknown fields were skipped: __proto__, constructor, you.__proto__']);
  p.ui.applyImport(plan, {});
  assert.strictEqual(p.input().spouses[0].salary, 100000);
  assert.strictEqual(({}).polluted, undefined);
  assert.strictEqual(vm.runInContext('({}).polluted', p.ctx), undefined);
  assert.ok(!template.includes('eval('), 'no eval');
  assert.ok(!/innerHTML\s*=\s*[^;]*(plan|file|reader|text\))/.test(template.slice(template.indexOf('---------- export and import'))), 'no innerHTML with file content');
});

console.log('Filing statuses (fake DOM)');
// The parts of the results a person reads, without the "not covered" note (which names spouses on purpose).
const resultParts = p => ['band-numbers', 'checks-drop', 'res-income', 'res-family', 'res-expenses', 'res-paid', 'res-full', 'all-numbers']
  .map(id => p.el(id).innerHTML).join('\n');
// Keys a status shows: one person never shows the second person's keys (or the per-person HSA and FSA split, which equals the total);
// filing separately has no household New York share (each return has its own).
function statusKeys(status) {
  if (status === 'single' || status === 'hoh') return ALL_KEYS.filter(k => !/_b$/.test(k) && k !== 'hsa_a' && k !== 'health_fsa_a');
  if (status === 'separate') return ALL_KEYS.filter(k => k !== 'ny_income_pct');
  return ALL_KEYS;
}
function returnCells(h) {
  const out = {}, copies = [], re = /data-return="([01])" data-(rkey|rcopy)="([a-z0-9_]+)">([^<]*)</g;
  let m;
  while ((m = re.exec(h))) {
    const id = m[1] + ':' + m[3];
    if (m[2] === 'rkey') { assert.ok(!(id in out), 'per-return cell twice: ' + id); out[id] = unescape(m[4]); } else copies.push([id, unescape(m[4])]);
  }
  for (const [id, t] of copies) assert.strictEqual(t, out[id], 'copy of ' + id);
  return out;
}
// Every number on the page equals the engine's, per return and for the household.
function checkStatusDisplay(p, run) {
  const h = run.html, v = run.result.values, status = run.input.filingStatus || 'joint', shown = displayed(h), keys = statusKeys(status);
  for (const key of keys) {
    const count = (h.match(new RegExp('data-key="' + key + '"', 'g')) || []).length;
    assert.strictEqual(count, 1, `${status}: ${key} shown ${count} times`);
    assert.strictEqual(shown[key], expectedText(key, v[key], v, status === 'separate'), `${status}: ${key}: shown "${shown[key]}", engine ${v[key]}`);
  }
  for (const key of ALL_KEYS.filter(k => !keys.includes(k))) assert.ok(!new RegExp('data-(key|same-as)="' + key + '"').test(h), `${status}: ${key} not shown`);
  const copyRe = /data-same-as="([a-z0-9_]+)">([^<]*)</g;
  let cm;
  while ((cm = copyRe.exec(h))) assert.strictEqual(unescape(cm[2]), shown[cm[1]], `copy of ${cm[1]}`);
  const cells = returnCells(h);
  if (status === 'separate') {
    const anyNy = run.input.spouses.some(s => s.workState === 'NY');
    const rkeys = ['fed_total_tax', 'nj_total_tax', 'payroll_total', 'total_tax'].concat(anyNy ? ['ny_tax', 'ny_income_pct'] : []);
    const hasWh = run.input.spouses.some(s => Object.values(s.withheld).some(x => x !== null));
    if (hasWh) rkeys.push('fed_balance', 'nj_balance');
    if (hasWh && anyNy) rkeys.push('ny_balance');
    for (const i of [0, 1]) for (const k of rkeys) {
      // A person not working in New York files no New York return: the page says so instead of a number.
      if (/^ny_/.test(k) && run.input.spouses[i].workState !== 'NY') {
        assert.ok(!((i + ':' + k) in cells), `return ${i} ${k}: no number without a New York return`);
        assert.ok(h.includes('data-no-return="' + i + '">No New York return<') || k === 'ny_income_pct', `return ${i}: says no New York return`);
        continue;
      }
      const want = k === 'ny_income_pct' ? (run.result.returns[i].values[k] === null ? 'n/a' : expectedText(k, run.result.returns[i].values[k])) : expectedText(k, run.result.returns[i].values[k], null, true);
      assert.strictEqual(cells[i + ':' + k], want, `return ${i} ${k}: shown "${cells[i + ':' + k]}", engine ${run.result.returns[i].values[k]}`);
    }
    // The two returns add up to the household on every shown amount.
    for (const k of ['fed_total_tax', 'nj_total_tax', 'payroll_total', 'total_tax']) {
      assert.strictEqual(run.result.returns[0].values[k] + run.result.returns[1].values[k], v[k], 'returns add up: ' + k);
    }
    assert.ok(p.el('res-income').innerHTML.includes('id="card-returns"'), 'returns card on the first results tab');
    assert.ok(p.el('res-full').innerHTML.includes('id="returns-full"'), 'each return in the full breakdown');
    const joint = run.joint.values.total_tax;
    assert.ok(h.includes('data-joint="total">' + money(joint) + '<'), 'jointly comparison total');
    assert.ok(h.includes('data-joint-diff="' + (Math.round(joint) - Math.round(v.total_tax)) + '"'), 'jointly comparison difference');
    assert.ok(/<details class="more-numbers" id="returns-fold" data-open-key="returns">[^]*id="returns-summary"/.test(h), 'the two returns table is folded');
  } else {
    assert.deepStrictEqual(cells, {}, 'no per-return cells');
    assert.ok(!h.includes('id="card-returns"') && !h.includes('data-joint='));
  }
  if (status === 'single' || status === 'hoh') {
    const text = resultParts(p);
    assert.ok(!/spouse|both of you|either of you|neither of you/i.test(text.replace(/<[^>]+>/g, ' ')), status + ': results speak to one person: ' +
      (text.replace(/<[^>]+>/g, ' ').match(/.{60}(spouse|both of you|either of you|neither of you).{20}/i) || [''])[0]);
    assert.ok(!/data-owner=|data-shares=/.test(h), 'no per-person tags');
  }
  for (const w of run.result.warnings) {
    const plain = p.ui.plainWarning(w), kind = p.ui.warningMeta(w).kind;
    if (plain === null) continue;
    assert.ok(new RegExp('data-kind="' + kind + '" data-source="page"').test(h) || unescape(h).includes(plain), `warning not shown: ${plain}`);
  }
  assert.strictEqual(p.el('band').getAttribute('data-status'), 'ok');
}
// Types a household into a fresh page, then picks the status.
function statusPage(fields, status, year) {
  const p = loadPage(null, { storage: memoryStorage() });
  if (year) p.ui.switchYear(year);
  for (const [id, v] of Object.entries(fields)) p.type(id, v);
  if (status) p.type('filing-status', status);
  return p;
}
const PCT_IDS_UI = ['share-invest', 'share-property', 'share-mortgage', 'share-donations'];
const FS_HOUSE = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '148,000', 's1-salary': '71,500', 's0-k401': '12,000', 's1-health': '2,300',
  's1-hsa': '2,100', 'interest': '1,650', 'donations': '3,300', 'property-tax': '12,600', 'mortgage': '15,100', 'dep-u6': '1', 'dep-6-12': '1',
  'childcare': '6,800', 'wh-fed': '24,600', 'wh-ny': '7,900', 'wh-nj': '900' };

test('filing status: joint sends exactly what it sent before; the radios write one saved field; every status reaches the engine', () => {
  const p = statusPage(FS_HOUSE);
  const before = p.input();
  checkContractShape(before);
  assert.ok(!('filingStatus' in before) && !('allocation' in before), 'joint sends no new keys');
  assert.ok(before.dependents.every(d => !('claimedBy' in d)));
  const radio = p.el('fs-hoh'); radio.name = 'filing-pick'; radio.value = 'hoh'; radio.checked = true;
  p.el('inputs').dispatch('change', radio);
  assert.strictEqual(p.el('filing-status').value, 'hoh');
  assert.strictEqual(p.input().filingStatus, 'hoh');
  assert.ok(p.el('fs-hoh').checked && !p.el('fs-joint').checked, 'radios follow the saved value');
  for (const s of ['separate', 'single', 'joint']) { p.type('filing-status', s); assert.strictEqual(p.input().filingStatus, s === 'joint' ? undefined : s); }
  assert.deepStrictEqual(p.input(), before, 'back to joint: identical input');
  p.type('filing-status', 'nonsense');
  assert.deepStrictEqual(p.input(), before, 'an unreadable status is joint');
  assert.ok(template.includes('Married filing jointly') && template.includes('Married filing separately') && template.includes('Head of household'));
  assert.ok(template.includes('paid over half the cost of your home, and a child or relative you support lived with you over half the year'), 'head of household hint');
});
test('single and head of household: the second person is hidden, kept, restored, and never changes a result', () => {
  for (const status of ['single', 'hoh']) {
    const p = statusPage(FS_HOUSE, status);
    const run = p.recalc(), input = p.input();
    assert.deepStrictEqual(input.spouses[1], blankSpouse('none'), 'second person sent empty');
    assert.strictEqual(input.dcfsa.spouse, 0);
    assert.ok(['jobs-p1', 'paycheck-p1', 'dcfsa-spouse-field'].every(id => p.el(id).hidden), 'second person hidden');
    assert.ok(PCT_IDS_UI.every(id => p.el(id + '-field').hidden) && p.el('sp-wh-block').hidden, 'separate-only inputs hidden');
    assert.strictEqual(p.el('s1-salary').value, '71,500', 'entries kept');
    // Different hidden entries, even unreadable ones: same input, same numbers, same page.
    const q = statusPage(Object.assign({}, FS_HOUSE, { 's1-salary': 'lots', 's1-work': 'NY', 's1-hsa': '99,000', 's1-k401': '50', 's1-age55': 'true', 'dcfsa-spouse': '1' }), status);
    const run2 = q.recalc();
    assert.deepStrictEqual(plain(run2.input), plain(run.input), status + ': same input');
    assert.deepStrictEqual(plain(run2.result.values), plain(run.result.values), status + ': same results');
    assert.strictEqual(resultParts(q), resultParts(p), status + ': same page');
    assert.ok(!run2.checks.some(c => /^s1-|dcfsa-spouse/.test(c.field || '')), 'no notes about hidden entries');
    // The engine with the second person removed gives the same numbers.
    const direct = p.engine.computeTaxes(Object.assign({}, plain(input), { spouses: [plain(input).spouses[0]] }));
    assert.deepStrictEqual(plain(direct.values), plain(run.result.values), status + ': second person never counts');
    checkStatusDisplay(p, run);
    // docs/spec.md 20.8.4 S18: full-year amounts, the same words in every filing status.
    assert.strictEqual(p.el('wh-hint').textContent, 'For all of 2026: the year-to-date amounts on your last 2026 pay stub, or your W-2. The plan for 2027 uses these.');
    p.type('filing-status', 'joint');
    assert.deepStrictEqual(p.input(), statusPage(FS_HOUSE).input(), status + ': switching back restores the second person');
  }
});
test('tax already taken out: says income tax only', () => {
  const at = template.indexOf('id="wh-only-hint"');
  assert.ok(at > 0 && template.indexOf('id="wh-only-hint"', at + 1) < 0, 'one note');
  // The note is static (never hidden by home or status) and sits between the section hint and the first box.
  assert.ok(template.indexOf('id="wh-hint"') < at && at < template.indexOf("moneyField('wh-fed'"));
  const note = template.slice(at, template.indexOf('</p>', at)).replace(/' \+\s*'/g, '');
  assert.ok(note.endsWith('>Income tax only. Leave out Social Security and Medicare.'), note);
  assert.ok(!/\$\('wh-only-hint'\)/.test(template), 'nothing hides or rewrites it');
});
test('filing separately: every split input reaches the engine under its own key; blank is half each', () => {
  const p = statusPage(FS_HOUSE, 'separate');
  let i = p.input();
  assert.deepStrictEqual(i.allocation, { investmentShareA: 0.5, propertyTaxShareA: 0.5, mortgageShareA: 0.5, donationShareA: 0.5 });
  assert.ok(PCT_IDS_UI.every(id => !p.el(id + '-field').hidden) && !p.el('sp-wh-block').hidden && !p.el('claim-dep-u6-row').hidden);
  assert.ok(p.el('claim-dep-13-16-row').hidden, 'no claimant choice for an empty age group');
  const typed = { 'share-invest': '30', 'share-property': '62.5%', 'share-mortgage': '0', 'share-donations': '100' };
  for (const [id, v] of Object.entries(typed)) p.type(id, v);
  i = p.input();
  assert.deepStrictEqual(i.allocation, { investmentShareA: 0.3, propertyTaxShareA: 0.625, mortgageShareA: 0, donationShareA: 1 });
  p.type('childcare-return', '1'); assert.strictEqual(p.input().allocation.childcareSpouse, 1);
  p.type('childcare-return', '0'); assert.strictEqual(p.input().allocation.childcareSpouse, 0);
  p.type('childcare-return', 'auto'); assert.ok(!('childcareSpouse' in p.input().allocation), 'automatic: left to the engine');
  p.type('claim-dep-u6', '1'); p.type('claim-dep-6-12', '0');
  assert.deepStrictEqual(p.input().dependents.map(d => d.claimedBy), [1, 0]);
  for (const [k, v] of [['fed', '9,100'], ['ny', '2,000'], ['nj', '1,300']]) p.type('sp-wh-' + k, v);
  i = p.input();
  assert.deepStrictEqual(i.spouses[1].withheld, { fed: 9100, ny: null, nj: 1300 }, 'spouse works in New Jersey: their New York entry is not used');
  assert.deepStrictEqual(i.spouses[0].withheld, { fed: 24600, ny: 7900, nj: 900 }, 'your own withholding');
  assert.ok(p.el('sp-wh-ny-field').hidden && !p.el('wh-ny-field').hidden);
  p.type('s1-work', 'NY');
  assert.strictEqual(p.input().spouses[1].withheld.ny, 2000);
  p.type('s0-work', 'NJ');
  assert.strictEqual(p.input().spouses[0].withheld.ny, null, 'you work in New Jersey: your New York entry is not used');
  // An unreadable share is a "Needs a fix" note and half each is used; a share over 100% reaches the engine, which caps it and says so.
  p.type('share-invest', 'half');
  let run = p.recalc();
  assert.strictEqual(run.input.allocation.investmentShareA, 0.5);
  assert.ok(run.checks.some(c => c.field === 'share-invest' && c.level === 'problem' && c.kind === 'bad-entry'));
  p.type('share-invest', '140');
  run = p.recalc();
  assert.strictEqual(run.input.allocation.investmentShareA, 1.4);
  const note = run.checks.find(c => c.kind === 'share-range');
  assert.ok(note && note.field === 'share-invest' && note.text === 'Your share of the investment income must be from 0% to 100%, so 100% was used.', JSON.stringify(note));
  // Joint and one-person statuses keep the split entries but never send them.
  p.type('filing-status', 'joint');
  const j = p.input();
  assert.ok(!('allocation' in j) && j.dependents.every(d => !('claimedBy' in d)) && j.spouses[1].withheld.fed === null);
  assert.strictEqual(p.el('share-property').value, '62.5%');
});
test('filing separately: "Automatic" is the lowest total tax over every split, computed straight from the engine; ties keep the engine default', () => {
  const E = loadPage().engine;
  const houses = [
    [FS_HOUSE, 2026], [Object.assign({}, FS_HOUSE, { 'dep-13-16': '2', 'dep-college': '1' }), 2025],
    [{ 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '58,000', 's1-salary': '57,000', 'dep-u6': '2', 'dep-6-12': '1', 'childcare': '9,500' }, 2026],
    [{ 's0-work': 'NY', 's1-work': 'none', 's0-salary': '415,000', 'dep-17-18': '1', 'dep-adult': '1', 'lt-gains': '38,000' }, 2025],
    [{ 's0-work': 'NJ', 's1-work': 'NY', 's0-salary': '31,000', 's1-salary': '226,000', 'dep-u6': '1', 'dep-6-12': '1', 'dep-13-16': '1',
      'dcfsa-amount': '5,000', 'dcfsa-spouse': '1', 'childcare': '11,000' }, 2026]
  ];
  for (const [f, year] of houses) {
    const p = statusPage(f, 'separate', year), run = p.recalc();
    const base = plain(run.input); base.dependents.forEach(d => delete d.claimedBy);
    const n = base.dependents.length, def = E.computeTaxes(base).values.total_tax;
    let best = Infinity;
    for (let mask = 0; mask < (1 << n); mask++) {
      const c = JSON.parse(JSON.stringify(base));
      c.dependents.forEach((d, k) => { d.claimedBy = (mask >> k) & 1; });
      best = Math.min(best, E.computeTaxes(c).values.total_tax);
    }
    assert.strictEqual(run.result.values.total_tax, best, `${year} ${JSON.stringify(f)}: page ${run.result.values.total_tax}, best ${best}`);
    if (best === def) assert.ok(run.split.found.usedDefault, 'a tie keeps the engine default');
    assert.ok(run.split.found.tried <= (1 << n), 'at most 2^n splits');
    assert.ok(run.input.dependents.every(d => d.claimedBy === 0 || d.claimedBy === 1), 'the split used is sent');
    const said = p.el('split-note').textContent;
    assert.ok(/^You claim .*\. Your spouse claims .*\./.test(said), said);
    assert.ok(p.el('res-income').innerHTML.includes(said.replace(/'/g, '&#39;')) || unescape(p.el('res-income').innerHTML).includes(said), 'split shown with the results');
    checkStatusDisplay(p, run);
  }
  // Above six children set to Automatic: only all to you, all to your spouse and the engine default are tried, and the page says so.
  const big = statusPage({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '160,000', 's1-salary': '90,000', 'dep-u6': '3', 'dep-6-12': '4' }, 'separate');
  const r = big.recalc();
  assert.ok(r.split.found.fallback && r.split.found.tried === 2 && r.split.found.runs === 3, JSON.stringify(r.split.found));
  const base = plain(r.input); base.dependents.forEach(d => delete d.claimedBy);
  const three = [E.computeTaxes(base)].concat([0, 1].map(w => { const c = JSON.parse(JSON.stringify(base)); c.dependents.forEach(d => { d.claimedBy = w; }); return E.computeTaxes(c); }));
  assert.strictEqual(r.result.values.total_tax, Math.min(...three.map(x => x.values.total_tax)));
  assert.ok(/With more than 6 children on Automatic, only three splits are tried/.test(big.el('split-note').textContent));
  // A manual choice for one group: only the automatic groups are searched.
  const m = statusPage(Object.assign({}, FS_HOUSE, { 'claim-dep-u6': '1' }), 'separate');
  const mr = m.recalc();
  assert.strictEqual(mr.input.dependents[0].claimedBy, 1);
  assert.strictEqual(mr.split.found.tried, 2);
});
test('per return and per household: 14 typed households, every status, both years, low to very high income', () => {
  const rows = [
    ['separate', 2026, FS_HOUSE],
    ['separate', 2025, { 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '24,500', 's1-salary': '19,000', 'dep-u6': '1' }],
    ['separate', 2026, { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '640,000', 's1-salary': '388,000', 'ord-div': '22,000', 'qual-div': '18,000',
      'lt-gains': '75,000', 'property-tax': '31,000', 'mortgage': '41,000', 'donations': '60,000', 'share-invest': '70', 'share-donations': '20',
      'wh-fed': '170,000', 'wh-ny': '44,000', 'sp-wh-fed': '98,000', 'sp-wh-ny': '27,000' }],
    ['separate', 2025, { 's0-work': 'none', 's1-work': 'NY', 's1-salary': '133,000', 'interest': '4,000', 'dep-6-12': '2', 'dep-college': '1' }],
    ['single', 2026, { 's0-work': 'NY', 's0-salary': '52,000', 'wh-fed': '4,100', 'wh-ny': '1,900' }],
    ['single', 2025, { 's0-work': 'NJ', 's0-salary': '18,500' }],
    ['single', 2026, { 's0-work': 'NY', 's0-salary': '905,000', 'lt-gains': '120,000', 'donations': '45,000', 'property-tax': '24,000', 's0-hsa': '4,500' }],
    ['single', 2025, { 's0-work': 'NJ', 's0-salary': '121,000', 's0-healthfsa': '3,100', 's0-hsa': '2,000', 'dep-adult': '1' }],
    ['hoh', 2026, { 's0-work': 'NJ', 's0-salary': '37,000', 'dep-u6': '1', 'dep-6-12': '1', 'childcare': '5,200' }],
    ['hoh', 2025, { 's0-work': 'NY', 's0-salary': '98,000', 'dep-13-16': '1', 'wh-fed': '9,800', 'wh-ny': '4,100', 'wh-nj': '300' }],
    ['hoh', 2026, { 's0-work': 'NY', 's0-salary': '455,000', 'dep-college': '1', 'mortgage': '28,000', 'property-tax': '19,000' }],
    ['hoh', 2025, { 's0-work': 'NJ', 's0-salary': '66,000' }],
    ['joint', 2026, FS_HOUSE],
    ['joint', 2025, { 's0-work': 'NJ', 's1-work': 'NY', 's0-salary': '84,000', 's1-salary': '112,000', 'dep-u6': '1' }]
  ];
  for (const [status, year, f] of rows) {
    const p = statusPage(f, status, year), run = p.recalc();
    assert.strictEqual(run.input.year, year);
    if (status === 'joint') { checkDisplay(p, run); continue; }
    checkStatusDisplay(p, run);
  }
});
test('filing jointly instead: the engine run with the same entries filed jointly and the withholding added together', () => {
  const sepFields = Object.assign({}, FS_HOUSE, { 'wh-fed': '15,000', 'sp-wh-fed': '9,600', 'wh-ny': '7,900', 'wh-nj': '500', 'sp-wh-nj': '400',
    'share-invest': '80', 'claim-dep-u6': '1' });
  const p = statusPage(sepFields, 'separate'), run = p.recalc();
  const joint = statusPage(FS_HOUSE).input();
  assert.deepStrictEqual(plain(p.ui.jointVersion(run.input)), joint, 'same entries as typing the household filed jointly');
  assert.deepStrictEqual(plain(run.joint.values), plain(p.engine.computeTaxes(joint).values));
  assert.ok(/Filing jointly instead: total tax of /.test(p.el('res-income').innerHTML));
  checkStatusDisplay(p, run);
});
test('new engine warnings: plain words, no raw names, linked to a field, and the "I checked this" box works for them', () => {
  const p = statusPage(FS_HOUSE, 'separate');
  const raw = [
    'Unknown filing status "x"; married filing jointly used.',
    'Head of household needs a qualifying person, but no dependents are entered; computed as head of household anyway.',
    'allocation.propertyTaxShareA must be between 0 and 1; set to 0.',
    'Dependent 2 has no valid claimant; claimed by Spouse 2.',
    'Filing separately while living together: no earned income credit, no child and dependent care credit, and no New Jersey child tax credit.',
    'Dependent care FSA above $3,750 is taxable when filing separately; the excess is added to Spouse 2\'s wages.',
    'Spouse 2 claims no child under 13, so the dependent care FSA is taxable on Spouse 2\'s separate return.',
    'Spouse 1 owes Additional Medicare Tax that the employer did not withhold (separate-return threshold $125,000).',
    'Spouse 2 donations above 60% of federal AGI; clamped to $21000 (carryovers not modelled).',
    'Spouse 1 HSA above the 2026 family limit of $8750; reduced to $8750. The excess is not counted.',
    'Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions; only a limited-purpose FSA allows both.'
  ];
  for (const w of raw) {
    const text = p.ui.plainWarning(w), meta = p.ui.warningMeta(w);
    assert.ok(text && text !== w, 'rewritten: ' + w);
    assert.ok(!/Spouse \d|allocation\.|\bAGI\b|Additional Medicare|not modelled|Form \d|qualifying person|excess/.test(text), 'plain: ' + text);
    assert.ok(!/—/.test(text), 'no em dash');
    assert.notStrictEqual(meta.kind, 'engine', 'has a kind: ' + w);
    if (!/^Health FSA and HSA/.test(w)) assert.ok(meta.field && (template.includes('\'' + meta.field + '\'') || /^claim-dep-|^s[01]-(salary|hsa)$/.test(meta.field)), 'linked: ' + w + ' -> ' + meta.field);
  }
  assert.strictEqual(p.ui.warningMeta(raw[3]).field, 'claim-dep-6-12', 'dependent 2 is in the 6 to 12 group');
  assert.strictEqual(p.ui.warningMeta(raw[2]).field, 'share-property');
  assert.ok(/^Your HSA is above the yearly limit of \$8,750, so only the limit is counted/.test(p.ui.plainWarning(raw[9])), p.ui.plainWarning(raw[9]));
  // Real engine warnings in a separate household, shown and confirmable.
  const q = statusPage({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '186,000', 's1-salary': '54,000', 'dep-u6': '1', 'childcare': '7,000',
    'dcfsa-amount': '5,000', 'dcfsa-spouse': '1', 'claim-dep-u6': '0' }, 'separate');
  let run = q.recalc();
  const kinds = run.checks.map(c => c.kind);
  for (const k of ['separate-credits', 'addl-medicare-separate', 'fsa-no-claimed-child']) assert.ok(kinds.includes(k), k + ' in ' + kinds.join(', '));
  checkStatusDisplay(q, run);
  const c = run.checks.find(x => x.kind === 'separate-credits');
  assert.strictEqual(c.field, 'filing-status');
  q.ui.setConfirmed(c.key, true);
  run = q.recalc();
  assert.ok(run.checks.find(x => x.kind === 'separate-credits').confirmed, 'confirmed');
  assert.ok(/data-kind="separate-credits"[^>]*>[^]*?confirm-box[^>]*checked/.test(q.el('checks-drop').innerHTML), 'box ticked');
  // Head of household with no dependents.
  const h = statusPage({ 's0-work': 'NJ', 's0-salary': '70,000' }, 'hoh');
  run = h.recalc();
  assert.ok(run.checks.some(x => x.kind === 'hoh-no-dependent' && x.field === 'filing-status'));
  checkStatusDisplay(h, run);
});
test('saved per year; saved data from before the filing statuses loads as joint with identical results', () => {
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.ui.switchYear(2025); for (const [id, v] of Object.entries(FS_HOUSE)) p.type(id, v); p.type('filing-status', 'single');
  p.ui.switchYear(2026); for (const [id, v] of Object.entries(FS_HOUSE)) p.type(id, v); p.type('filing-status', 'separate'); p.type('share-invest', '40');
  const q = loadPage(null, { storage });
  assert.strictEqual(q.input().filingStatus, 'separate');
  assert.strictEqual(q.input().allocation.investmentShareA, 0.4);
  q.ui.switchYear(2025);
  assert.strictEqual(q.input().filingStatus, 'single');
  // A version 3 save written before this change has no filing-status field at all.
  const old = { version: 3, year: 2026, tab: 'income', open: {}, results: {}, years: { 2026: Object.assign({}, FS_HOUSE, { 's1-age55': '', 's0-age55': '' }) } };
  delete old.years[2026]['filing-status'];
  const r = loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(old) }) });
  const fresh = statusPage(FS_HOUSE);
  assert.deepStrictEqual(r.input(), fresh.input(), 'old save: joint input');
  assert.deepStrictEqual(plain(r.recalc().result.values), plain(fresh.recalc().result.values), 'old save: identical results');
});
test('export and import: every new field round-trips; the comparison names them in plain words; old files are untouched', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  const sepFields = Object.assign({}, FS_HOUSE, { 'share-invest': '33.3', 'share-property': '70', 'share-mortgage': '0', 'share-donations': '100',
    'childcare-return': '1', 'claim-dep-u6': '0', 'claim-dep-6-12': '1', 'sp-wh-fed': '8,800', 'sp-wh-ny': '0', 'sp-wh-nj': '1,250', 's1-work': 'NY' });
  for (const [id, v] of Object.entries(sepFields)) p.type(id, v);
  p.type('filing-status', 'separate');
  const runBefore = p.recalc();
  const file = JSON.parse(p.ui.exportText('all', '2026-12-10'));
  const y = file.years['2026'];
  assert.deepStrictEqual(Object.keys(y).slice(0, 2), ['filing', 'home']);
  assert.strictEqual(y.filing, 'separate');
  assert.deepStrictEqual(y.allocation, { investmentShareA: 0.333, propertyTaxShareA: 0.7, mortgageShareA: 0, donationShareA: 1, childcareSpouse: 'spouse' });
  assert.deepStrictEqual(y.claimedBy, { under6: 'you', age6to12: 'spouse' });
  assert.deepStrictEqual(y.spouse.withheld, { fed: 8800, ny: 0, nj: 1250 });
  const fieldsBefore = p.ui.exportData('all', 'x');
  const q = loadPage(null, { storage: memoryStorage() });
  const plan = planOf(q, JSON.stringify(file));
  assert.deepStrictEqual(plan.notes, []);
  q.ui.applyImport(plan, {});
  assert.deepStrictEqual(plain(q.ui.exportData('all', 'x')), plain(fieldsBefore), 'same file again');
  const runAfter = q.recalc();
  assert.deepStrictEqual(plain(runAfter.input), plain(runBefore.input), 'same engine input');
  assert.deepStrictEqual(plain(runAfter.result.values), plain(runBefore.result.values), 'same results');
  for (const id of Object.keys(sepFields)) {
    const want = /^share-/.test(id) ? sepFields[id] : p.el(id).value;
    assert.strictEqual(q.el(id).value, want, id);
  }
  // Conflict table: plain labels for the status and the new fields.
  const r = loadPage(null, { storage: memoryStorage() });
  for (const [id, v] of Object.entries(FS_HOUSE)) r.type(id, v);
  const diff = planOf(r, JSON.stringify(file)).years[0];
  const labels = diff.rows.map(x => [x.label, x.now, x.file]);
  for (const want of [['Filing status', 'Married filing jointly', 'Married filing separately'], ['Your share of the investment income', 'empty (half each)', '33.3%'],
    ['Which return the childcare costs go on', 'Automatic', 'Your spouse\'s'], ['Who claims: kids under 6', 'Automatic: the cheapest', 'You'],
    ['Federal income tax already taken out, your spouse', 'empty', '$8,800']]) {
    assert.ok(labels.some(l => JSON.stringify(l) === JSON.stringify(want)), JSON.stringify(want) + ' in ' + JSON.stringify(labels));
  }
  assert.ok(labels.every(l => !/allocation|claimedBy|\./.test(l[0])), 'no file names as labels');
  // Unreadable new values are skipped and listed; an unknown status refuses that year only.
  const bad = planOf(loadPage(null, { storage: memoryStorage() }), fileOf({ years: {
    2025: { filing: 'qualifying-widow', you: { salary: 1 } },
    2026: { filing: 'hoh', you: { salary: 50000 }, allocation: { investmentShareA: 'most', childcareSpouse: 'both' }, claimedBy: { under6: 2 }, spouse: { withheld: 7 } } } }));
  assert.deepStrictEqual(bad.notes, ['2025 was skipped: this calculator does not handle that filing status',
    '4 values could not be read and were skipped: 2026 allocation.investmentShareA, 2026 allocation.childcareSpouse, 2026 claimedBy.under6, 2026 spouse.withheld']);
  assert.strictEqual(bad.years[0].fields['filing-status'], 'hoh');
});

console.log('New York homes (fake DOM)');
// Keys that only a New Jersey resident return has; a New York home never shows them.
const NJ_RESIDENT_ONLY = ['nj_coj_credit', 'nj_property_credit', 'nj_property_deduction', 'nj_uses_property_deduction', 'nj_ctc', 'nj_eitc',
  'nj_care_credit', 'nj_income_taxed_by_ny', 'ny_income_pct', 'ny_source_income'];
const NYC_KEYS = ['nyc_taxable_income', 'nyc_tax_before_credits', 'nyc_household_credit', 'nyc_base_tax', 'nyc_school_credit', 'nyc_eitc',
  'nyc_care_credit', 'nyc_elimination_credit', 'nyc_tax', 'nyc_withheld', 'nyc_balance'];
const YONKERS_KEYS = ['yonkers_surcharge', 'yonkers_earnings_tax', 'yonkers_tax', 'yonkers_withheld', 'yonkers_balance'];
const NY_RESIDENT_KEYS = ['ny_federal_agi', 'ny_deduction', 'ny_itemizes', 'ny_exemptions', 'ny_taxable_income', 'ny_tax_before_credits', 'ny_credits',
  'ny_base_tax', 'ny_tax', 'ny_withheld', 'ny_balance', 'ny_household_credit', 'ny_resident_credit', 'ny_income_taxed_by_nj', 'ny_escc', 'ny_care_credit', 'ny_eitc'];
const NJ_NONRESIDENT_KEYS = ['nj_gross_income', 'nj_exemptions', 'nj_taxable_income', 'nj_tax_before_credits', 'nj_total_tax', 'nj_withheld', 'nj_balance',
  'nj_nr_source_income', 'nj_nr_income_pct'];
// One household, typed: you work in New York, your spouse in New Jersey, three children (one of them 4).
const NY_HOUSE = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '128,000', 's1-salary': '66,000', 's0-k401': '9,000', 's1-health': '1,900',
  'interest': '1,200', 'donations': '2,800', 'property-tax': '10,400', 'mortgage': '13,900', 'dep-u6': '2', 'dep-4-5': '1', 'dep-6-12': '1',
  'childcare': '8,200', 'wh-fed': '21,400', 'wh-ny': '7,300', 'wh-nj': '1,500', 'wh-nyc': '4,100', 'wh-yonkers': '600' };
function homePage(fields, home, status, year) {
  const p = statusPage(fields, status, year);
  if (home) p.type('home', home);
  return p;
}
const visible = (p, id) => !p.el(id).hidden;
// Every number a New York home (or a New Jersey home with a Yonkers job) shows equals the engine's; the taxes add up line by line.
function checkHomeDisplay(p, run) {
  const h = run.html, v = run.result.values, input = run.input, shown = displayed(h), status = input.filingStatus || 'joint';
  const home = input.home || 'NJ', nyHome = home !== 'NJ', separate = status === 'separate', one = status === 'single' || status === 'hoh';
  const works = st => input.spouses.some(s => s.workState === st), ykJob = input.spouses.some(s => s.workInYonkers === true);
  const njReturn = !nyHome || works('NJ'), nyc = home === 'NYC', yk = home === 'Yonkers' || ykJob;
  for (const [key, text] of Object.entries(shown)) {
    const count = (h.match(new RegExp('data-key="' + key + '"', 'g')) || []).length;
    assert.strictEqual(count, 1, `${home}: ${key} shown ${count} times`);
    assert.strictEqual(text, expectedText(key, v[key], v, separate), `${home}: ${key}: shown "${text}", engine ${v[key]}`);
  }
  const copyRe = /data-same-as="([a-z0-9_]+)">([^<]*)</g;
  let cm;
  while ((cm = copyRe.exec(h))) assert.strictEqual(unescape(cm[2]), shown[cm[1]], `copy of ${cm[1]}`);
  const want = KEYS.fed.concat(KEYS.totals, ['payroll_total'], nyc ? NYC_KEYS : [], yk ? YONKERS_KEYS : [],
    nyHome ? NY_RESIDENT_KEYS.concat(njReturn ? NJ_NONRESIDENT_KEYS.filter(k => !(separate && k === 'nj_nr_income_pct')) : ['nj_total_tax']) : ALL_KEYS);
  if (yk && home !== 'Yonkers') want.push('yonkers_wages_a');
  if (yk && home !== 'Yonkers' && !one) want.push('yonkers_wages_b');
  for (const k of want) {
    if (one && /_b$/.test(k)) continue;
    if (separate && k === 'ny_income_pct') continue;
    assert.ok(k in shown, `${home} ${status}: ${k} shown`);
  }
  const never = (nyHome ? NJ_RESIDENT_ONLY : []).concat(nyc ? [] : NYC_KEYS, yk ? [] : YONKERS_KEYS.concat(['yonkers_wages_a', 'yonkers_wages_b']),
    nyHome && !njReturn ? NJ_NONRESIDENT_KEYS.filter(k => k !== 'nj_total_tax') : [], nyHome ? [] : ['ny_household_credit', 'ny_resident_credit', 'ny_escc', 'nj_nr_income_pct']);
  for (const k of never) assert.ok(!new RegExp('data-(key|same-as)="' + k + '"').test(h), `${home} ${status}: ${k} not shown`);
  // The rows of "Where the tax goes" add up to the total, and each row's lines add up to it.
  assert.strictEqual(v.fed_total_tax + v.payroll_total + v.ny_tax + v.nyc_tax + v.yonkers_tax + v.nj_total_tax, v.total_tax, 'rows add up (engine)');
  assert.ok(h.includes('data-sum="total_tax">' + money(v.total_tax) + '<'), 'total row');
  const sumOf = o => Object.values(o).reduce((t, s) => t + (s.endsWith('%') ? 0 : unmoney(s)), 0);
  for (const [row, key] of [['row-fed', 'fed_total_tax'], ['row-payroll', 'payroll_total']].concat(nyHome ? [['row-ny', 'ny_tax']] : [],
    nyc ? [['row-nyc', 'nyc_tax']] : [], yk ? [['row-yonkers', 'yonkers_tax']] : [], nyHome ? [] : [['row-nj', 'nj_total_tax']])) {
    const lines = lineValues(h, row);
    assert.strictEqual(sumOf(lines), v[key], `${row} lines add up: ${JSON.stringify(lines)}`);
    for (const [k, s] of Object.entries(lines)) assert.ok(s !== '$0', `zero line ${k} shown`);
  }
  assert.strictEqual(h.includes('id="row-nyc"'), nyc, 'city row only for a city home');
  assert.strictEqual(h.includes('id="row-yonkers"'), yk, 'Yonkers row only when Yonkers tax applies');
  if (nyHome && njReturn) {
    const nj = lineValues(h, 'row-nj');
    assert.strictEqual(nj.nj_tax_before_credits, money(v.nj_tax_before_credits));
    if (!separate) assert.strictEqual(nj.nj_nr_income_pct, expectedText('nj_nr_income_pct', v.nj_nr_income_pct));
    assert.ok(h.includes('Figured on all your income, then cut to the share earned in New Jersey.'));
  }
  if (nyHome && !njReturn) assert.ok(h.includes(one ? 'You do not work in New Jersey, so there is no New Jersey tax.' : 'Neither of you works in New Jersey, so there is no New Jersey tax.'));
  if (nyHome) assert.ok(h.includes(njReturn ? 'New York taxes all your income, with a credit for New Jersey tax on income both states tax.' : 'New York taxes all your income.'));
  // The provisional notes: the page's own for New York State, the engine's for the city and Yonkers, in plain words.
  const note = (/id="law-note">([^<]*)</.exec(h) || [])[1] || '';
  const year = input.year, nyProv = p.engine.PARAMS[year].ny.provisional;
  const cityProv = run.result.warnings.some(w => /^New York City \d{4} tax is provisional/.test(w)), ykProv = run.result.warnings.some(w => /^Yonkers \d{4} tax is provisional/.test(w));
  // One sentence naming each: "New York, New York City and Yonkers have not published 2026 tax forms yet, so these taxes may change a little."
  assert.strictEqual(/^New York( has|,| and)/.test(note), nyHome && nyProv, 'state note: ' + note);
  assert.strictEqual(/New York City/.test(note), cityProv, 'city note: ' + note);
  assert.strictEqual(/Yonkers/.test(note), ykProv, 'Yonkers note: ' + note);
  if (note) assert.ok(/ ha(s|ve) not published \d{4} tax forms yet, so th(is tax|ese taxes) may change a little\.$/.test(note), 'note wording: ' + note);
  if (year === 2026) assert.ok(!nyHome || nyProv, '2026 New York tax is provisional');
  if (nyc && year === 2026) assert.ok(cityProv, '2026 city tax is provisional');
  if (yk && year === 2026) assert.ok(ykProv, '2026 Yonkers tax is provisional');
  assert.ok(!/provisional/i.test(withoutNextPlan(h).replace(/data-kind="[^"]*"/g, '')), 'plain words: no "provisional"');
  // Balances include the city and Yonkers withholding.
  const hasWh = input.spouses.some(s => Object.values(s.withheld).some(x => x !== null && x !== undefined));
  if (hasWh) {
    const rows = [...p.el('res-paid').innerHTML.matchAll(/data-jurisdiction="([a-z]+)"/g)].map(m => m[1]);
    const wantRows = ['fed'].concat(nyHome || works('NY') ? ['ny'] : [], nyc ? ['nyc'] : [], yk ? ['yonkers'] : [], njReturn ? ['nj'] : []);
    assert.deepStrictEqual(rows, wantRows, 'one balance row per tax');
  }
  for (const w of run.result.warnings) {
    const plain = p.ui.plainWarning(w), kind = p.ui.warningMeta(w).kind;
    if (plain === null) continue;
    assert.ok(new RegExp('data-kind="' + kind + '" data-source="page"').test(h) || unescape(h).includes(plain), `warning not shown: ${plain}`);
  }
  if (one) assert.ok(!/spouse|both of you|either of you|neither of you/i.test(resultParts(p).replace(/<[^>]+>/g, ' ')), 'results speak to one person');
  assert.ok(!/—/.test(h), 'no em dash');
  assert.strictEqual(p.el('band').getAttribute('data-status'), 'ok');
}

test('where you live: New Jersey is the default and sends exactly what it sent before; the radios write one saved field', () => {
  const p = statusPage(FS_HOUSE);
  const before = p.input();
  checkContractShape(before);
  assert.ok(!('home' in before), 'a New Jersey home sends no home');
  assert.strictEqual(p.el('home').value, 'NJ');
  const form = p.el('sections').innerHTML;
  for (const h of ['NJ', 'NY', 'NYC', 'Yonkers']) assert.ok(form.includes('id="home-' + h + '"'), 'radio for ' + h);
  for (const h of ['NY', 'NYC', 'Yonkers']) {
    p.el('home-' + h).checked = true; p.el('home-' + h).name = 'home-pick'; p.el('home-' + h).value = h;
    p.el('inputs').dispatch('input', p.el('home-' + h));
    assert.strictEqual(p.el('home').value, h);
    assert.strictEqual(p.input().home, h);
  }
  p.type('home', 'Mars');
  assert.ok(!('home' in p.input()), 'an unknown saved value is a New Jersey home');
  p.type('home', 'NJ');
  assert.deepStrictEqual(p.input(), before, 'back to New Jersey: the same input');
  assert.ok(/Where you live/.test(template) && /Outside New York City and Yonkers/.test(template));
});
test('where you live: which boxes show at each home and job', () => {
  const p = homePage(NY_HOUSE, null);
  const row = () => ({ yk0: visible(p, 's0-yonkers-field'), yk1: visible(p, 's1-yonkers-field'), ny: visible(p, 'wh-ny-field'), nj: visible(p, 'wh-nj-field'),
    nyc: visible(p, 'wh-nyc-field'), yonkers: visible(p, 'wh-yonkers-field'), age45: visible(p, 'dep-4-5-group'), note: visible(p, 'interest-ny-note') });
  p.recalc();
  assert.deepStrictEqual(row(), { yk0: true, yk1: false, ny: true, nj: true, nyc: false, yonkers: false, age45: false, note: false }, 'New Jersey home');
  p.type('home', 'NY'); p.recalc();
  assert.deepStrictEqual(row(), { yk0: true, yk1: false, ny: true, nj: true, nyc: false, yonkers: false, age45: true, note: true }, 'New York State home');
  p.type('home', 'NYC'); p.recalc();
  assert.deepStrictEqual(row(), { yk0: true, yk1: false, ny: true, nj: true, nyc: true, yonkers: false, age45: true, note: true }, 'New York City home');
  p.type('home', 'Yonkers'); p.recalc();
  assert.deepStrictEqual(row(), { yk0: false, yk1: false, ny: true, nj: true, nyc: false, yonkers: true, age45: true, note: true }, 'Yonkers home: no job box');
  p.type('s1-work', 'NY'); p.recalc();
  assert.deepStrictEqual(row(), { yk0: false, yk1: false, ny: true, nj: false, nyc: false, yonkers: true, age45: true, note: true }, 'Yonkers home, no New Jersey job');
  p.type('home', 'NJ'); p.recalc();
  assert.deepStrictEqual(row(), { yk0: true, yk1: true, ny: true, nj: true, nyc: false, yonkers: false, age45: false, note: false });
  p.el('s1-yonkers').checked = true; p.el('inputs').dispatch('input', p.el('s1-yonkers')); p.recalc();
  assert.ok(visible(p, 'wh-yonkers-field'), 'a Yonkers job shows the Yonkers box at a New Jersey home');
  assert.strictEqual(p.el('property-tax-hint').textContent, 'On your New Jersey home');
  p.type('home', 'NY'); p.recalc();
  assert.strictEqual(p.el('property-tax-hint').textContent, 'On your New York home');
  assert.ok(/Treasury bond interest/.test(template) && /New York does not tax/.test(template), 'interest note');
  // Filing separately: each person's own boxes.
  const s = homePage(Object.assign({}, NY_HOUSE, { 's1-work': 'NY' }), 'NYC', 'separate');
  s.el('s1-yonkers').checked = true; s.el('inputs').dispatch('input', s.el('s1-yonkers')); s.recalc();
  assert.deepStrictEqual([visible(s, 'wh-nyc-field'), visible(s, 'sp-wh-nyc-field'), visible(s, 'wh-yonkers-field'), visible(s, 'sp-wh-yonkers-field'),
    visible(s, 'wh-nj-field'), visible(s, 'sp-wh-nj-field')], [true, true, false, true, false, false]);
  assert.ok(visible(s, 'claim-dep-4-5-row') && visible(s, 'claim-dep-u6-row'), 'who claims the 4 or 5 year olds');
  assert.strictEqual(s.el('claim-dep-u6-who').textContent, 'the children under 4');
});
test('where you live: the engine input at each home; hidden boxes keep their entry but are never sent', () => {
  const nj = homePage(NY_HOUSE, null).input();
  assert.deepStrictEqual(nj.spouses.map(s => s.withheld), [{ fed: 21400, ny: 7300, nj: 1500 }, { fed: null, ny: null, nj: null }], 'New Jersey home: no city boxes');
  assert.deepStrictEqual(nj.dependents.map(d => d.age), [3, 3, 9], 'New Jersey home: every child under 6 at age 3');
  const ny = homePage(NY_HOUSE, 'NY').input();
  assert.strictEqual(ny.home, 'NY');
  assert.deepStrictEqual(ny.spouses[0].withheld, { fed: 21400, ny: 7300, nj: 1500 }, 'New York State: no city or Yonkers withholding');
  assert.deepStrictEqual(ny.dependents.map(d => d.age), [3, 4, 9], 'one child under 4, one aged 4 or 5');
  const city = homePage(NY_HOUSE, 'NYC').input();
  assert.deepStrictEqual(city.spouses[0].withheld, { fed: 21400, ny: 7300, nj: 1500, nyc: 4100 });
  assert.deepStrictEqual(city.spouses[1].withheld, { fed: null, ny: null, nj: null, nyc: null });
  const yk = homePage(Object.assign({}, NY_HOUSE, { 's1-work': 'NY' }), 'Yonkers');
  yk.el('s0-yonkers').checked = true;
  let i = yk.input();
  assert.deepStrictEqual(i.spouses[0].withheld, { fed: 21400, ny: 7300, nj: null, yonkers: 600 }, 'Yonkers home: no New Jersey job, so no New Jersey box');
  assert.ok(!('workInYonkers' in i.spouses[0]), 'a Yonkers job is not sent at a Yonkers home');
  yk.type('home', 'NYC');
  i = yk.input();
  assert.strictEqual(i.spouses[0].workInYonkers, true, 'a Yonkers job at a city home');
  assert.deepStrictEqual(i.spouses[0].withheld, { fed: 21400, ny: 7300, nj: null, nyc: 4100, yonkers: 600 });
  yk.type('s0-work', 'NJ');
  i = yk.input();
  assert.ok(!('workInYonkers' in i.spouses[0]), 'a Yonkers job needs a New York job');
  assert.strictEqual(yk.el('s0-yonkers').checked, true, 'the box keeps its tick');
  // More "4 or 5" than "Under 6": only the children under 6 count, and a note says so.
  const over = homePage(Object.assign({}, NY_HOUSE, { 'dep-4-5': '5' }), 'NYC');
  assert.deepStrictEqual(over.input().dependents.map(d => d.age), [4, 4, 9]);
  const run = over.recalc();
  assert.ok(run.checks.some(c => c.kind === 'age45-over' && c.field === 'dep-4-5'), 'note on the 4 or 5 count');
  // Joint input: one New Jersey home with a Yonkers job sends only the Yonkers additions.
  const njyk = homePage(NY_HOUSE, null);
  njyk.el('s0-yonkers').checked = true;
  i = njyk.input();
  assert.deepStrictEqual([i.spouses[0].workInYonkers, i.spouses[0].withheld, 'home' in i], [true, { fed: 21400, ny: 7300, nj: 1500, yonkers: 600 }, false]);
});
test('ages at a New York home: under 4 counts like age 3, 4 or 5 like age 4, in the engine', () => {
  const E = loadPage().engine;
  for (const home of ['NY', 'NYC', 'Yonkers']) {
    const p = homePage({ 's0-work': 'NY', 's0-salary': '41,000', 's1-work': 'none', 'dep-u6': '1', 'childcare': '2,000' }, home);
    const at = (fields) => { for (const [k, v] of Object.entries(fields)) p.type(k, v); return p.input(); };
    const base = at({ 'dep-4-5': '0' });
    for (const age of [0, 1, 2, 3]) {
      const x = JSON.parse(JSON.stringify(base)); x.dependents[0].age = age;
      assert.deepStrictEqual(plain(E.computeTaxes(x).values), plain(E.computeTaxes(base).values), home + ': age ' + age);
    }
    const four = at({ 'dep-4-5': '1' });
    assert.deepStrictEqual(four.dependents, [{ age: 4, student: false }]);
    const x = JSON.parse(JSON.stringify(four)); x.dependents[0].age = 5;
    assert.deepStrictEqual(plain(E.computeTaxes(x).values), plain(E.computeTaxes(four).values), home + ': age 5');
    assert.notStrictEqual(E.computeTaxes(four).values.ny_escc, E.computeTaxes(base).values.ny_escc, home + ': the age matters');
  }
});
test('results at each home: every number equals the engine, rows and lines add up, every return shown', () => {
  for (const home of ['NY', 'NYC', 'Yonkers']) {
    for (const year of [2025, 2026]) {
      const p = homePage(NY_HOUSE, home, null, year);
      if (home !== 'Yonkers') { p.el('s0-yonkers').checked = home === 'NY'; }
      const run = p.recalc();
      assert.strictEqual(run.input.home, home);
      checkHomeDisplay(p, run);
      const h = run.html;
      assert.ok(h.includes('id="row-ny"') && h.includes('New York State income tax'), home + ': resident return');
      assert.ok(/data-key="ny_resident_credit"/.test(h) && run.result.values.ny_resident_credit > 0, home + ': credit for tax paid to New Jersey shown');
      assert.ok(p.el('res-income').innerHTML.includes('Taxed by both states: <strong>'));
    }
  }
  // No New Jersey job: no New Jersey column, a line that says so.
  const p = homePage(Object.assign({}, NY_HOUSE, { 's1-work': 'NY' }), 'NYC');
  const run = p.recalc();
  checkHomeDisplay(p, run);
  assert.ok(!/scope="col">New Jersey</.test(p.el('res-income').innerHTML), 'no New Jersey column');
  // A New Jersey home with a Yonkers job: everything as before plus the Yonkers row.
  const q = homePage(NY_HOUSE, null);
  q.el('s0-yonkers').checked = true;
  const r = q.recalc();
  checkHomeDisplay(q, r);
  assert.ok(r.result.values.yonkers_earnings_tax > 0 && r.html.includes('Yonkers taxes pay from a Yonkers job when you live elsewhere.'));
});
test('results at a New York home for every filing status, with the split search and the jointly comparison', () => {
  for (const status of ['separate', 'single', 'hoh']) {
    for (const home of ['NYC', 'Yonkers', 'NY']) {
      const p = homePage(Object.assign({}, NY_HOUSE, { 'sp-wh-fed': '7,100', 'sp-wh-ny': '1,000', 'sp-wh-nj': '1,600', 'sp-wh-nyc': '900' }), home, status);
      const run = p.recalc();
      checkHomeDisplay(p, run);
      if (status === 'separate') {
        assert.ok(run.joint && run.joint.values.total_tax > 0, 'jointly comparison');
        assert.strictEqual(run.joint.input ? run.joint.input.home : home, home);
        assert.ok(run.html.includes('data-joint="total">' + money(run.joint.values.total_tax) + '<'));
        const cells = returnCells(run.html);
        assert.ok(cells['0:ny_tax'] && cells['1:ny_tax'], 'both New York returns');
        assert.ok(run.html.includes('data-no-return="0">No New Jersey return<'), 'you file no New Jersey return');
        if (home === 'NYC') assert.strictEqual(cells['0:nyc_tax'], money(run.result.returns[0].values.nyc_tax));
        assert.ok(/You claim .*\. Your spouse claims .*\./.test(run.html), 'who claims, in words');
        assert.ok(run.result.returns[0].values.total_tax + run.result.returns[1].values.total_tax === run.result.values.total_tax);
      }
    }
  }
});
test('the donation and HSA breakdowns name the city and Yonkers taxes and add up', () => {
  for (const home of ['NYC', 'Yonkers']) {
    const p = homePage(Object.assign({}, NY_HOUSE, { 's0-hsa': '3,000', 'donations': '9,000' }), home);
    const run = p.recalc();
    const b = p.ui.donationBreakdown(run.result.values, run.noDonation);
    assert.strictEqual(Math.round(b.fed + b.ny + b.nyc + b.yonkers + b.nj), run.result.values.donation_savings);
    const box = p.el('donations-impact').innerHTML;
    if (Math.round(b[home === 'NYC' ? 'nyc' : 'yonkers'])) assert.ok(box.includes(home === 'NYC' ? 'New York City tax' : 'Yonkers tax'), box);
    const hsa = p.el('res-expenses').innerHTML;
    assert.ok(hsa.includes(home === 'NYC' ? 'New York City tax' : 'Yonkers tax') && hsa.includes('New Jersey gives no tax break for HSA money'), 'HSA by tax');
    checkHomeDisplay(p, run);
  }
});
test('new engine warnings for New York homes: plain words, no raw names, linked to a field', () => {
  const p = homePage(NY_HOUSE, 'NYC', 'separate');
  p.recalc();
  const raw = [
    'Unknown home "PA"; New Jersey used.',
    'Spouse 2 has a Yonkers job marked but does not work in New York; ignored.',
    'New York City tax withheld, but the household does not live in New York City; it is all refunded.',
    'Yonkers tax withheld, but nobody on this return owes Yonkers tax; it is all refunded.',
    'New Jersey tax withheld, but nobody on this return works in New Jersey; it is all refunded.',
    'Yonkers earnings tax reduced to $1234, the most a Yonkers resident would pay.',
    'Filing separately while living together: no earned income credit and no child and dependent care credit.',
    'Spouse 1 New York City withholding was negative; set to 0.',
    'Spouse 2 Yonkers withholding is not a number; treated as 0.'
  ];
  for (const w of raw) {
    const text = p.ui.plainWarning(w), meta = p.ui.warningMeta(w);
    assert.ok(text && text !== w, 'rewritten: ' + w);
    assert.ok(!/Spouse \d|\bNYC\b|refunded|provisional|—|;/.test(text), 'plain: ' + text);
    assert.notStrictEqual(meta.kind, 'engine', 'has a kind: ' + w);
    if (meta.kind !== 'bad-entry') assert.ok(meta.field && template.includes('\'' + meta.field + '\'') || /^s[01]-(work|yonkers)$|^wh-yonkers$/.test(meta.field), 'linked: ' + w + ' -> ' + meta.field);
  }
  assert.strictEqual(p.ui.plainWarning(raw[5]), 'Yonkers tax on pay earned there is capped at $1,234, the most a Yonkers resident with your income would pay, so $1,234 was used.');
  assert.strictEqual(p.ui.plainWarning(raw[6]), 'Filing separately while living together rules out the earned income credit and the childcare credit (federal, New York and New York City).');
  assert.strictEqual(p.ui.plainWarning(raw[7]), 'Your New York City withholding was negative, so $0 was used.');
  for (const w of ['New York City 2026 tax is provisional: 2026 forms not yet published.', 'Yonkers 2026 tax is provisional: 2026 forms not yet published.']) {
    assert.strictEqual(p.ui.plainWarning(w), null, 'shown as the note under the total instead');
    assert.strictEqual(p.ui.warningMeta(w).kind, 'local-provisional');
  }
  // Every warning the engine gives for many New York households is rewritten (none reaches the page raw).
  const E = p.engine, seen = new Set();
  for (const home of ['NJ', 'NY', 'NYC', 'Yonkers', 'PA']) for (const status of ['joint', 'separate', 'single', 'hoh']) for (const yk of [true, false, 'x']) {
    const x = homePage(NY_HOUSE, null).input();
    x.home = home; if (status !== 'joint') x.filingStatus = status;
    x.spouses[0].workInYonkers = yk; x.spouses[1].workInYonkers = yk;
    x.spouses[0].withheld = { fed: 1, ny: 1, nj: 1, nyc: 1, yonkers: 1 }; x.spouses[1].withheld = { fed: 1, ny: -1, nj: 1, nyc: 'abc', yonkers: -5 };
    for (const w of E.computeTaxes(x).warnings) {
      seen.add(w.replace(/\$[\d,]+/g, '$N'));
      const text = p.ui.plainWarning(w);
      assert.ok(text === null || (text !== w && !/Spouse \d|refunded|provisional|\bNYC\b/.test(text)), 'raw warning reaches the page: ' + w + ' -> ' + text);
      assert.notStrictEqual(p.ui.warningMeta(w).kind, 'engine', 'no kind: ' + w);
    }
  }
  for (const want of ['Unknown home', 'Yonkers job marked', 'New York City tax withheld', 'Yonkers tax withheld', 'New York City 2026 tax is provisional', 'Yonkers 2026 tax is provisional']) {
    assert.ok([...seen].some(w => w.includes(want)), 'engine gave: ' + want);
  }
});
test('saved data from before the New York homes loads as a New Jersey home with identical results', () => {
  const old = { version: 3, year: 2026, tab: 'income', open: {}, results: {}, years: { 2026: Object.assign({}, FS_HOUSE, { 's1-age55': '', 's0-age55': '' }) } };
  const r = loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(old) }) });
  const fresh = statusPage(FS_HOUSE);
  assert.strictEqual(r.el('home').value, 'NJ');
  assert.deepStrictEqual(r.input(), fresh.input(), 'old save: same input');
  assert.deepStrictEqual(plain(r.recalc().result.values), plain(fresh.recalc().result.values), 'old save: identical results');
  // Each year keeps its own home.
  const storage = memoryStorage();
  const p = loadPage(null, { storage });
  p.ui.switchYear(2025); for (const [id, v] of Object.entries(NY_HOUSE)) p.type(id, v); p.type('home', 'Yonkers');
  p.ui.switchYear(2026); for (const [id, v] of Object.entries(NY_HOUSE)) p.type(id, v); p.type('home', 'NYC');
  const q = loadPage(null, { storage });
  assert.strictEqual(q.input().home, 'NYC');
  q.ui.switchYear(2025);
  assert.strictEqual(q.input().home, 'Yonkers');
  assert.deepStrictEqual(q.input().dependents.map(d => d.age), [3, 4, 9]);
});
test('export and import at New York homes: every new field round-trips; the comparison names them in plain words', () => {
  const p = homePage(Object.assign({}, NY_HOUSE, { 's1-work': 'NY', 'sp-wh-fed': '7,100', 'sp-wh-ny': '1,000', 'sp-wh-nyc': '900', 'sp-wh-yonkers': '120',
    'claim-dep-4-5': '1', 'claim-dep-u6': '0' }), 'NYC', 'separate');
  p.el('s1-yonkers').checked = true; p.el('inputs').dispatch('input', p.el('s1-yonkers'));
  const runBefore = p.recalc();
  const file = JSON.parse(p.ui.exportText('all', '2026-12-10'));
  const y = file.years['2026'];
  assert.strictEqual(file.format, 1, 'still format 1');
  assert.deepStrictEqual([y.filing, y.home], ['separate', 'NYC']);
  assert.deepStrictEqual(y.dependents, { under6: 2, age6to12: 1, age4to5: 1 });
  assert.deepStrictEqual(y.claimedBy, { under6: 'you', age4to5: 'spouse' });
  assert.strictEqual(y.spouse.workInYonkers, true);
  assert.deepStrictEqual(y.withheld, { fed: 21400, ny: 7300, nj: 1500, nyc: 4100, yonkers: 600 }, 'hidden boxes are kept in the file');
  assert.deepStrictEqual(y.spouse.withheld, { fed: 7100, ny: 1000, nyc: 900, yonkers: 120 });
  const q = loadPage(null, { storage: memoryStorage() });
  const plan = planOf(q, JSON.stringify(file));
  assert.deepStrictEqual(plan.notes, []);
  q.ui.applyImport(plan, {});
  const runAfter = q.recalc();
  assert.deepStrictEqual(plain(runAfter.input), plain(runBefore.input), 'same engine input');
  assert.deepStrictEqual(plain(runAfter.result.values), plain(runBefore.result.values), 'same results');
  assert.deepStrictEqual(plain(q.ui.exportData('all', 'x')), plain(p.ui.exportData('all', 'x')), 'same file again');
  const r = statusPage(FS_HOUSE);
  const labels = planOf(r, JSON.stringify(file)).years[0].rows.map(x => [x.label, x.now, x.file]);
  for (const want of [['Where you live', 'New Jersey', 'New York City'], ['Kids under 6 who are 4 or 5', '0', '1'], ['Your spouse\'s job is in Yonkers', 'No', 'Yes'],
    ['New York City income tax already taken out', 'empty', '$4,100']]) {
    assert.ok(labels.some(l => JSON.stringify(l) === JSON.stringify(want)), JSON.stringify(want) + ' in ' + JSON.stringify(labels));
  }
  assert.ok(labels.every(l => !/age4to5|workInYonkers|withheld\.|\bNYC\b/.test(l[0])), 'no file names as labels');
  // An older home value and an unknown one.
  const bad = planOf(loadPage(null, { storage: memoryStorage() }), fileOf({ years: { 2025: { home: 'PA', you: { salary: 1 } }, 2026: { home: 'Yonkers', you: { salary: 50000, workInYonkers: 'maybe' } } } }));
  assert.deepStrictEqual(bad.notes, ['2025 was skipped: this calculator only handles a home in New Jersey or New York',
    '1 value could not be read and was skipped: 2026 you.workInYonkers']);
});

console.log('Pay stub boxes after the catch-up was removed (fake DOM)');
// docs/spec.md 20.8.5 (Catch-up removed, 2026-12-16): no fold, no pay stub box on screen, nothing sent; saved and exported entries are kept.
const W4_TAX_KEYS = ['fed', 'ny', 'nyc', 'yonkers', 'nj'];
const STUB_IDS = i => ['freq', 'left', 'before', 'pay', 'next'].map(k => 's' + i + '-ps-' + k).concat(...W4_TAX_KEYS.map(k => ['s' + i + '-ps-td-' + k, 's' + i + '-ps-pc-' + k]));
// Saved data from before the removal: a couple with every kind of pay stub entry, and the same household without any.
const OLD_STUB_FIELDS = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '130,000', 's1-salary': '70,000', 'wh-fed': '20,000', 'wh-ny': '6,500', 'wh-nj': '1,800',
  's0-nx-paychecks': '26', 's1-nx-paychecks': '24' };
const OLD_STUB_ENTRIES = { 's0-ps-freq': 'biweekly', 's0-ps-left': '6', 's0-ps-before': '1', 's0-ps-pay': '5,000', 's0-ps-td-fed': '15,000', 's0-ps-pc-fed': '700',
  's0-ps-td-ny': '6,000', 's0-ps-pc-ny': '260', 's0-ps-next': '2', 's1-ps-freq': 'semimonthly', 's1-ps-left': 'x', 's1-ps-pc-nj': '-5', 'w4-share': '100' };
const oldSaved = f => memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify({ version: 3, year: 2026, tab: 'next', open: { 'sec-w4': true, 'w4-catchup': true, 'w4-catchup-fine': true }, results: {}, years: { 2026: f } }) });
test('catch-up removed: no "Optional: fix the rest" fold, no pay stub box on screen, no catch-up result, copy button or notes', () => {
  const r = nextPage(Object.assign({}, OLD_STUB_FIELDS, OLD_STUB_ENTRIES)), p = r.p, next = panelHtml(p, 'next');
  for (const id of ['w4-catchup', 'w4-catchup-sum', 'w4-catchup-hint', 'w4-catchup-boxes', 'w4-catchup-fine', 'w4-catchup-fine-sum', 'w4-plan', 'w4-p0', 'w4-p1', 'w4-copy', 'w4-how', 'w4-limits']) {
    assert.ok(!next.includes('id="' + id + '"'), id + ' is gone');
  }
  for (const words of ['Optional: fix the rest', 'Fine-tune', 'Paychecks left this year', 'Income tax so far this year', 'latest paycheck', 'Copy these into Tax already taken out',
    'How this is figured', 'What this helper does not cover', 'In January, take this extra back off']) {
    assert.ok(!next.includes(words) && !r.html.includes(words) && !r.more.includes(words), 'no "' + words + '"');
  }
  assert.ok(!r.run.html.includes('<!--part:w4-plan-->'), 'no catch-up result part');
  // Every pay stub box is a hidden input: kept for saved data and the export file, never on screen.
  for (const i of [0, 1]) for (const id of STUB_IDS(i)) {
    assert.ok(new RegExp('<input type="hidden" id="' + id + '" value="">').test(next), id + ' hidden');
    assert.ok(!new RegExp('<label[^>]*for="' + id + '"').test(next), id + ' has no label');
  }
  // Nothing is sent, checked or pointed at: no stub, no current-year plan, no check on a pay stub box, no link to one.
  for (const s of r.run.input.spouses) assert.ok(!('paystub' in s));
  assert.ok(!('withholdingPlan' in r.run.input) && !('withholdingPlan' in r.run.result));
  assert.deepStrictEqual(plain(r.run.checks).filter(c => /^s[01]-ps-/.test(String(c.field)) || /pay stub/.test(c.text)).map(c => c.text), []);
  assert.ok(!/data-goto="s[01]-ps-/.test(p.el('inputs').innerHTML + r.html + r.more));
  assert.ok(!('copyW4Totals' in p.ui) && !('W4_CATCHUP_FINE_IDS' in p.ui), 'no catch-up hooks left');
});
test('catch-up removed: old saved data with pay stub entries loads without error, sends nothing, gives the same page, and keeps the entries', () => {
  const storage = oldSaved(Object.assign({}, OLD_STUB_FIELDS, OLD_STUB_ENTRIES));
  const p = loadPage(null, { storage }), run = p.recalc();
  const none = loadPage(null, { storage: oldSaved(Object.assign({}, OLD_STUB_FIELDS, { 'w4-share': '100' })) }), base = none.recalc();
  assert.strictEqual(p.el('band').getAttribute('data-status'), 'ok');
  assert.deepStrictEqual(plain(run.input), plain(base.input), 'same input as with no pay stub entries');
  assert.deepStrictEqual(plain(run.result), plain(base.result), 'same result');
  assert.deepStrictEqual(plain(run.checks), plain(base.checks), 'same checks: the bad entries in kept boxes are never checked');
  assert.deepStrictEqual(plain(p.ui.w4NextNow()), plain(none.ui.w4NextNow()), 'same plan for next year');
  for (const id of ['nx-head', 'nx-result', 'nx-more-body']) assert.strictEqual(p.el(id).innerHTML, none.el(id).innerHTML, id);
  assert.strictEqual(p.el('sec-w4-sum').textContent, none.el('sec-w4-sum').textContent);
  // Kept as they were: in the boxes, in saved data, in the export file.
  for (const [id, v] of Object.entries(OLD_STUB_ENTRIES)) assert.strictEqual(p.el(id).value, v, id + ' kept');
  p.ui.saveState();
  const saved = JSON.parse(storage.getItem('nj-ny-tax-calculator'));
  assert.strictEqual(saved.version, 3);
  for (const [id, v] of Object.entries(OLD_STUB_ENTRIES)) assert.strictEqual(saved.years['2026'][id], v, id + ' saved');
  const file = JSON.parse(p.ui.exportText(2026, '2026-12-16')).years['2026'];
  assert.deepStrictEqual(plain(file.you.paystub), { frequency: 'biweekly', checksLeft: 6, checksBeforeChange: 1, payPerCheck: 5000,
    withheldToDate: { fed: 15000, ny: 6000 }, withheldPerCheck: { fed: 700, ny: 260 } });
  assert.strictEqual(file.spouse.paystub.frequency, 'semimonthly');
  assert.strictEqual(file.you.nextYear.checksBeforeChange, 2);
  // An empty start: nothing entered, no red, even with kept entries only.
  const stubOnly = Object.assign({}, OLD_STUB_ENTRIES); delete stubOnly['w4-share'];
  const only = loadPage(null, { storage: oldSaved(stubOnly) }), o = only.recalc();
  assert.deepStrictEqual(plain(o.checks).filter(c => c.level === 'problem'), [], 'kept entries alone are not an entry');
});
test('catch-up removed: an old export file with pay stub entries imports cleanly, sends nothing, and exports the same entries again', () => {
  for (const f of ['format-1-w4-all-boxes.json', 'format-1-w4-couple-shortfall.json', 'format-1-w4-single-over-withheld.json']) {
    const text = fs.readFileSync(path.join(FIXTURE_DIR, f), 'utf8'), data = JSON.parse(text);
    const q = loadPage(null, { storage: memoryStorage() }), plan = q.ui.planImport(text);
    assert.deepStrictEqual([plan.error, plain(plan.notes)], [undefined, []], f + ': clean import');
    q.ui.applyImport(plan, {});
    for (const y of Object.keys(data.years)) {
      q.ui.switchYear(Number(y));
      const run = q.recalc();
      assert.strictEqual(q.el('band').getAttribute('data-status'), 'ok', f + ' ' + y);
      for (const s of run.input.spouses) assert.ok(!('paystub' in s), f + ' ' + y + ': no stub sent');
      assert.ok(!('withholdingPlan' in run.result), f + ' ' + y + ': no current-year plan');
      const again = JSON.parse(q.ui.exportText(Number(y), data.exported)).years[y];
      for (const who of ['you', 'spouse']) assert.deepStrictEqual(JSON.stringify((again[who] || {}).paystub), JSON.stringify((data.years[y][who] || {}).paystub), f + ' ' + y + ' ' + who + ': written back');
      assert.deepStrictEqual(again.withholdingPlan, data.years[y].withholdingPlan, f + ' ' + y + ': share written back');
    }
  }
});
test('W-4 helper: with every helper box empty, gatherInput is exactly what it was before the helper', () => {
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'ui-fixtures', 'gather-input-by-home-and-status.json'), 'utf8'));
  for (const home of ['NJ', 'NY', 'NYC', 'Yonkers']) for (const status of ['joint', 'separate', 'single', 'hoh']) {
    const p = loadPage(null, { storage: memoryStorage() });
    for (const [id, v] of Object.entries(fx.household)) { if (typeof v === 'boolean') p.el(id).checked = v; else p.el(id).value = v; }
    // Boxes touched and emptied again, spaces only, and the split picker left on its default.
    for (const id of p.ui.W4_IDS) p.el(id).value = /freq|mode/.test(id) ? '' : '  ';
    p.type('w4-share-mode', ''); p.type('home', home); p.type('filing-status', status);
    p.ui.flushSplit();
    assert.deepStrictEqual(p.input(), fx.expected[home + ' ' + status], home + ' ' + status);
  }
});
test('folds: the detail behind each result sits in a closed fold, and the visible part keeps what to do', () => {
  // Full breakdown, donations, filing separately. (The catch-up's own fold went with it, docs/spec.md 20.8.5.)
  const p = statusPage(FS_HOUSE, 'separate');
  p.set({ donations: '3,000' });
  const run = p.recalc(), all = p.el('all-numbers').innerHTML;
  assert.ok(/<details class="more-numbers" id="more-numbers" data-open-key="more-numbers"><summary>More numbers<\/summary>[^]*Paycheck taxes, per person/.test(all), 'more numbers fold, closed');
  assert.ok(all.indexOf('<table class="compare">') < all.indexOf('id="more-numbers"'), 'the main table stays shown');
  assert.ok(/<details class="more-numbers" id="each-return" data-open-key="each-return"><summary>Each return<\/summary>[^]*id="returns-full"/.test(p.el('res-full').innerHTML), 'each return fold');
  assert.ok(/id="joint-compare"[^]*<details class="more-numbers" id="returns-fold"/.test(p.el('res-income').innerHTML), 'jointly comparison shown above the folded table');
  const don = p.el('donations-impact').innerHTML;
  assert.ok(/id="donation-line"[^]*<details data-open-key="donations" id="donation-details"><summary>Details<\/summary>[^]*id="donation-rate"/.test(don), 'donation detail folded under the headline');
  assert.ok(!/<details[^>]* open/.test(p.el('panel-full').innerHTML), 'no fold opens by itself');
  checkStatusDisplay(p, run);
});
test('plan for next year: which question columns, forms and payroll blocks show, by home, job and filing status; no pay stub box anywhere (OS2, OS5, S13, 20.8.5)', () => {
  for (const home of ['NJ', 'NY', 'NYC', 'Yonkers']) for (const status of ['joint', 'separate', 'single', 'hoh']) for (const jobs of [['NY', 'NJ'], ['NJ', 'none'], ['none', 'NY']]) {
    const p = loadPage(null, { storage: memoryStorage() });
    p.type('home', home); p.type('filing-status', status); p.type('s0-work', jobs[0]); p.type('s1-work', jobs[1]);
    const one = status === 'single' || status === 'hoh';
    for (const i of [0, 1]) {
      const working = jobs[i] !== 'none' && !(one && i === 1);
      const tag = `${home} ${status} ${jobs} person ${i}`;
      // docs/spec.md 20.8.11 OS2 and OS5: nothing for a person who does not work, in the questions, the forms and the payroll list.
      for (const id of ['s' + i + '-nx-col', 's' + i + '-nx-forms', 's' + i + '-pp-block']) assert.strictEqual(p.el(id).hidden, !working, tag + ': ' + id);
      // OS3: the person's column holds the pay, paychecks and the four deductions, one row each.
      for (const k of ['nx-pay', 'nx-paychecks', 'nxa-k401', 'nx-hpp', 'nxa-hfsa', 'nxa-hsa']) assert.ok(panelHtml(p, 'next').includes('id="s' + i + '-' + k + '-row"'), tag + ': ' + k);
    }
    const next = panelHtml(p, 'next');
    assert.ok(!/id="w4-p[01]"|id="s[01]-ps-\w+-row"|id="s[01]-ps-\w+-td-row"/.test(next), `${home} ${status} ${jobs}: no catch-up box or pay stub row`);
    // S13: the share choice waits until some tax splits an amount between the two of you.
    assert.strictEqual(p.el('w4-share-field').hidden, true, `${home} ${status} ${jobs}: share`);
  }
});
console.log('Plan for next year (fake DOM)');
// docs/spec.md section 20. A page in tax year `year` (default 2026) with the given boxes typed; the plan is for year + 1.
function nextPage(fields, opts = {}) {
  const p = loadPage(opts.engine || null, { storage: opts.storage || memoryStorage() });
  p.ui.switchYear(opts.year || 2026);
  if (opts.home) p.type('home', opts.home);
  if (opts.status) p.type('filing-status', opts.status);
  for (const [id, v] of Object.entries(fields)) { if (typeof v === 'boolean') p.el(id).checked = v; else p.el(id).value = v; }
  p.el('inputs').dispatch('input', p.el('s0-salary'));
  if (opts.share) p.type('w4-share-mode', opts.share);
  p.ui.flushSplit();
  return nextRead(p);
}
function nextRead(p) {
  const run = p.recalc(), nx = p.ui.w4NextNow();
  const html = p.el('nx-result').innerHTML, head = p.el('nx-head').innerHTML, more = p.el('nx-more-body').innerHTML;
  const shown = {};
  for (const m of html.matchAll(/data-nx="([^"]+)">([^<]*)</g)) shown[m[1]] = m[2];
  const words = h => unescape(h.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').replace(/ ([.,;:)])/g, '$1').replace(/\( /g, '(').trim();
  return { p, run, nx, plan: nx.plan, html, head, more, shown, text: words(html), headText: words(head), moreText: words(more), words };
}
const NX_COUPLE = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000', 'wh-fed': '24,000', 'wh-ny': '7,500', 'wh-nj': '2,500',
  's0-nx-paychecks': '26', 's1-nx-paychecks': '24' };
const NX_FORMS = { 's0-nx-w4-status': 'joint', 's0-nx-it-status': 'married', 's0-nx-it-line1': '1', 's0-nx-other': 'no',
  's1-nx-w4-status': 'joint', 's1-nx-nj-box': '2', 's1-nx-w4-step4c': '50' };
const NX_SINGLE = { 's0-work': 'NJ', 's0-salary': '78,000', 'wh-fed': '8,000', 'wh-nj': '1,900', 's0-nx-paychecks': '26' };
// docs/spec.md 20.8.9: the export names of the amounts besides pay.
const NXA_PATHS = ['nextYear.donations', 'you.nextYear.k401', 'spouse.nextYear.k401', 'you.nextYear.healthFsa', 'spouse.nextYear.healthFsa',
  'nextYear.dcfsa.amount', 'you.nextYear.hsa', 'spouse.nextYear.hsa'];
// docs/spec.md 20.8.11 OS8: a page in "current" mode, as after "Copy my current forms": the other boxes typed first, the routine's
// boxes emptied by nxClearForms, then the copied form boxes typed (s<i>-nx-w4-*, -it-*, -nj-*, -other).
const osAIsForm = id => /^s[01]-nx-(w4-|it-|nj-|other$)/.test(id);
function osACurrent(fields, opts = {}) {
  const r = nextPage(Object.fromEntries(Object.entries(fields).filter(([k]) => !osAIsForm(k))), opts), p = r.p;
  p.ui.nxClearForms();
  for (const [id, v] of Object.entries(fields)) if (osAIsForm(id)) { if (typeof v === 'boolean') p.el(id).checked = v; else p.el(id).value = v; }
  p.el('inputs').dispatch('input', p.el('s0-salary'));
  assert.strictEqual(p.ui.nxMode(), 'current');
  return nextRead(p);
}
test('plan for next year: its own step after Full breakdown, in the order of OS1 (Preview 3), "Details" and "Advanced" closed, exact question texts', () => {
  const r = nextPage(NX_COUPLE);
  assert.deepStrictEqual(Array.from(r.p.ui.TAB_IDS).slice(-2), ['full', 'next']);
  const paid = panelHtml(r.p, 'paid'), next = panelHtml(r.p, 'next');
  assert.ok(!paid.includes('id="sec-w4"') && next.includes('<section class="panel nx" id="sec-w4"'), 'the helper left Taxes already paid');
  const at = id => { const i = next.indexOf(id); assert.ok(i >= 0, id); return i; };
  // docs/spec.md 20.8.5: the catch-up fold is gone (Catch-up removed, 2026-12-16).
  assert.ok(!next.includes('id="w4-catchup"') && !next.includes('Optional: fix the rest'), 'no catch-up fold');
  // 20.8.11 OS1: the heading, the questions, the answer and its attention line, "What to enter in your payroll", then "Details"
  // holding how the tax adds up and "Advanced" (OS12): the forms choice, "Your forms", who takes the extra, every box, compare, notes.
  const order = ['id="nx-head"', 'id="nx-ask"', 'id="s0-nx-col"', 'id="s1-nx-col"', 'id="nx-both"', 'id="nx-result-panel"', 'id="nx-attn"', 'id="nx-pay"',
    'id="s0-pp-block"', 'id="s1-pp-block"', 'id="nx-details"', 'id="nx-adds"', 'id="nx-more"', 'id="nx-how"', 'id="nx-forms"', 'id="w4-share-field"',
    'id="nx-every-box"', 'id="cy-box"', 'id="nx-more-body"'];
  order.slice(1).forEach((id, n) => assert.ok(at(order[n]) < at(id), order[n] + ' before ' + id));
  for (const id of ['nx-details', 'nx-more', 'nx-forms']) assert.strictEqual(r.p.el(id).open, false, id + ' closed');
  // S3's button, Clear, the question blocks and their hints are gone (OS19); no slider anywhere in the step (OS3).
  for (const gone of ['id="nx-q1"', 'id="nx-q2"', 'id="nx-go"', 'id="nx-clear"', 'id="nx-amounts"', 'id="nx-q1-hint"', 'type="range"', 'Work it out for me']) assert.ok(!next.includes(gone), gone);
  assert.ok(/<details class="nx-fold nx-details" id="nx-details" data-open-key="nx-details"><summary>Details<\/summary>/.test(next));
  assert.ok(/<details class="nx-adv" id="nx-more" data-open-key="nx-more"><summary>Advanced<\/summary>/.test(next));
  // "Your forms" keeps its title (21.5 L1); its sub-line in "auto" mode is OS12 (c)'s.
  assert.ok(/<details class="nx-fold" id="nx-forms" data-open-key="nx-forms"><summary id="nx-forms-sum"><span class="nx-sum-title">Your forms<\/span><span class="hint nx-sum-sub" id="nx-forms-sub"><\/span><\/summary>/.test(next));
  assert.strictEqual(r.p.ui.nxMode(), 'auto');
  assert.strictEqual(r.p.el('nx-forms-sub').textContent, 'Worked out by the page. Changing any box stops the page from working them out by itself.');
  // OS1: the heading alone, no provisional mark, no list, no sub-line. OS2 and OS3 word for word.
  assert.strictEqual(r.headText, 'Plan for 2027');
  const label = id => r.words(next.split('id="' + id + '-label">')[1].split('</label>')[0]);
  assert.deepStrictEqual(['s0-nx-pay', 's0-nx-paychecks', 's0-nxa-k401', 's0-nx-hpp', 's0-nxa-hfsa', 's0-nxa-hsa', 'nxa-don', 'nxa-dcfsa'].map(label),
    ['You, Pay, a year', 'You, Paychecks, a year', 'You, 401(k), a year', 'You, Health plans, per paycheck, medical, dental and vision', 'You, Health FSA, a year',
      'You, HSA, a year', 'Donations, a year', 'Dependent care FSA, a year']);
  assert.ok(/<label class="nx-l" for="s1-nx-pay" id="s1-nx-pay-label"><span class="sr">Your spouse, <\/span>Pay, <i>a year<\/i><\/label>/.test(next));
  assert.deepStrictEqual([r.p.el('s0-nx-grp').textContent, r.p.el('s1-nx-grp').textContent], ['Deductions from your pay in 2027', 'Deductions from your spouse\'s pay in 2027']);
  // One-screen plan 25: the names are headings with the payroll's band; the deductions line is a smaller heading under them.
  assert.ok(next.includes('<h3 class="nx-name nx-bar" id="nx-both-name">Both of you</h3>'));
  for (const i of [0, 1]) assert.ok(next.includes(`<h3 class="nx-name nx-bar" id="s${i}-nx-name">`) && next.includes(`<h4 class="nx-grp" id="s${i}-nx-grp">`), 'person ' + i);
  assert.ok(next.includes('<h3 class="nx-bar" id="s0-pp-who">'), 'the payroll bar it matches');
  assert.strictEqual(r.p.el('nx-pay-h').textContent, 'What to enter in your payroll');
  assert.strictEqual(r.p.el('tab-divider-text').textContent, '2026 ends here');
  // Columns "You" and "Spouse" for a couple; nothing for someone not working; one person: no name and no "Both of you".
  assert.deepStrictEqual([r.p.el('s0-nx-name').textContent, r.p.el('s1-nx-name').textContent, r.p.el('s0-nx-name').hidden], ['You', 'Spouse', false]);
  assert.strictEqual(r.p.el('nx-ask').className, 'nx-inputs nx-pair');
  r.p.type('s1-work', 'none');
  assert.deepStrictEqual([r.p.el('s1-nx-col').hidden, r.p.el('s1-nx-forms').hidden, r.p.el('s1-pp-block').hidden, r.p.el('nx-ask').className], [true, true, true, 'nx-inputs']);
  r.p.type('s1-work', 'NJ'); r.p.type('filing-status', 'single');
  assert.deepStrictEqual([r.p.el('s0-nx-col').hidden, r.p.el('s1-nx-col').hidden, r.p.el('s0-nx-name').hidden, r.p.el('nx-both-name').hidden], [false, true, true, true]);
  assert.strictEqual(r.p.el('s0-nx-grp').textContent, 'Deductions from your pay in 2027');
  // OS16: the answer region is a polite status; the tag and note describe each box.
  assert.ok(/<div id="nx-result" role="status" aria-live="polite"><\/div>/.test(next), 'the result is announced politely');
  assert.ok(next.includes('aria-describedby="s0-nx-pay-tag s0-nx-pay-note s0-nx-pay-over s0-nx-pay-msg"'));
  assert.ok(!/—/.test(next + r.html + r.head + r.more), 'no em dash');
});
test('plan for next year: the pay box shows this year\'s salary, its change tag follows every keystroke, and only a different amount is kept (OS3, OS3a)', () => {
  const ui = loadPage().ui;
  // OS3a's examples, in cents: tenths of a percent rounded half up, a hyphen for a fall, "new" from nothing.
  assert.deepStrictEqual([11960000, 11212500, 11500100, 11500000].map(V => ui.nxTagText(11500000, V, 2026)), ['+4.0%', '-2.5%', '+0.0%', 'same as 2026']);
  assert.deepStrictEqual([ui.nxTagText(0, 100, 2026), ui.nxTagText(0, 0, 2026), ui.nxTagText(15000000, 16000000, 2026), ui.nxTagText(15000000, 14250000, 2026)],
    ['new', 'same as 2026', '+6.7%', '-5.0%']);
  const r = nextPage(NX_COUPLE), p = r.p;
  // Untouched: the box shows this year's salary as text the page wrote, so nothing is kept and the tag says it is the same.
  assert.deepStrictEqual([p.el('s0-nx-pay').value, p.ui.nxBoxRaw('s0-nx-pay'), p.el('s0-nx-pay-tag').textContent], ['150,000', '', 'same as 2026']);
  assert.ok(panelHtml(p, 'next').includes('<span class="nx-note" id="s0-nx-pay-note"></span>'), 'the pay has no limit, so no note');
  // Typing sets the pay exactly (rule I6); no fold opens by itself (OS11).
  p.type('s0-nx-pay', '154,500');
  assert.deepStrictEqual([p.el('s0-nx-pay-tag').textContent, p.el('s0-nx-pay-tag').className], ['+3.0%', 'nx-chg up']);
  assert.strictEqual(p.ui.w4NextNow().input.spouses[0].salary, 154500, 'rule I6');
  assert.deepStrictEqual(['nx-details', 'nx-more', 'nx-forms'].map(id => p.el(id).open), [false, false, false], 'nothing opens by itself');
  p.ui.saveState();
  assert.strictEqual(JSON.parse(p.ctx.localStorage.getItem(p.ui.STORAGE_KEY)).years['2026']['s0-nx-pay'], '154,500', 'a different amount is saved');
  // Typing this year's salary again: the default, nothing saved; leaving the box shows the default again.
  p.type('s1-nx-pay', '93,333');
  assert.deepStrictEqual([p.el('s1-nx-pay-tag').textContent, p.ui.w4NextNow().input.spouses[1].salary], ['+3.7%', 93333]);
  p.type('s1-nx-pay', '90,000'); p.el('inputs').dispatch('focusout', p.el('s1-nx-pay'));
  assert.deepStrictEqual([p.el('s1-nx-pay').value, p.ui.nxBoxRaw('s1-nx-pay'), p.el('s1-nx-pay-tag').textContent], ['90,000', '', 'same as 2026'], 'equal to this year: not kept');
  p.ui.saveState();
  assert.strictEqual(JSON.parse(p.ctx.localStorage.getItem(p.ui.STORAGE_KEY)).years['2026']['s1-nx-pay'], '', 'nothing saved');
  // Emptied by the person: the default again once the box loses focus.
  p.type('s1-nx-pay', ''); p.el('inputs').dispatch('focusout', p.el('s1-nx-pay'));
  assert.deepStrictEqual([p.el('s1-nx-pay').value, p.ui.w4NextNow().input.spouses[1].salary], ['90,000', 90000]);
  // A salary of 0: the box shows 0, and a typed pay is "new".
  p.type('s1-salary', '');
  assert.strictEqual(p.el('s1-nx-pay').value, '0');
  p.type('s1-nx-pay', '20,000');
  assert.strictEqual(p.el('s1-nx-pay-tag').textContent, 'new');
  // The default follows this year's salary while untouched.
  p.type('s1-nx-pay', ''); p.el('inputs').dispatch('focusout', p.el('s1-nx-pay'));
  p.type('s1-salary', '90,000');
  assert.strictEqual(p.el('s1-nx-pay').value, '90,000', 'the default follows this year\'s entry');
  // Not an amount: a check on the box, this year's salary is sent and the tag reads the same.
  p.type('s1-nx-pay', 'abc');
  assert.strictEqual(p.ui.w4NextNow().input.spouses[1].salary, 90000);
  assert.strictEqual(p.el('s1-nx-pay-tag').textContent, 'same as 2026');
  assert.ok(p.recalc().checks.some(c => c.field === 's1-nx-pay' && c.kind === 'bad-entry' && c.text === 'This is not an amount. Enter a number like 12,500.'));
  // No slider, minus or plus button and no hint for the pay (OS3).
  assert.ok(!/type="range"|data-nx-step|nx-q1-hint/.test(panelHtml(p, 'next')));
});
test('plan for next year: the next-year input is this year\'s with exactly the changes of 20.3, copied forms in "current" mode (OS8)', () => {
  // 20.8.11 OS8: copied forms are sent as typed in "current" mode; in "auto" mode the routine writes them (tested under New forms).
  const r = osACurrent(Object.assign({}, NX_COUPLE, NX_FORMS, { 's0-ssw': '9,000', 'dep-6-12': '1', 's0-nx-pay': '160,000', 's0-ps-freq': 'biweekly', 's0-ps-left': '3' }));
  const X = plain(r.run.input), x = plain(r.nx.input);
  assert.ok(X.spouses.every(s => !('nextYear' in s)), 'this year never carries nextYear');
  assert.ok(X.spouses.every(s => !('paystub' in s)) && !('withholdingPlan' in X), 'a kept pay stub entry is never sent (20.8.5)');
  const want = JSON.parse(JSON.stringify(X));
  want.year = 2027;
  delete want.withholdingPlan;
  want.spouses.forEach(s => { delete s.paystub; delete s.withheld; delete s.socialSecurityWithheld; });
  want.spouses[0].salary = 160000;
  want.spouses[0].nextYear = { priorSalary: 150000, priorWithheld: { fed: 24000, ny: 7500, nj: 2500 }, paychecks: 26,
    w4: { status: 'joint' }, it2104: { status: 'married', line1: 1 }, otherStateTax: 'no' };
  want.spouses[1].nextYear = { priorSalary: 90000, paychecks: 24, w4: { status: 'joint', step4c: 50 }, njw4: { filingBox: 2 } };
  assert.deepStrictEqual(x, want);
  // I7: the share goes with the plan only when the box holds a value.
  r.p.type('w4-share-mode', 'spouse');
  assert.deepStrictEqual(plain(r.p.ui.w4NextNow().input.withholdingPlan), { extraShareA: 0 });
  // Boxes that do not apply to the job and home stay in place and are not sent.
  r.p.type('s0-nx-it-line4', '20'); r.p.type('s0-nx-nj-line5', '10'); r.p.type('s0-nx-it-nypct', '80');
  assert.deepStrictEqual(plain(r.p.ui.w4NextNow().input.spouses[0].nextYear.it2104), { status: 'married', line1: 1, nyPercent: 80 }, 'NJ home: Part 1 percent, no city line');
  // Separate: each person's own withheld; single: only spouses[0]; not working: prior amounts only.
  const sep = osACurrent({ 's0-work': 'NY', 's1-work': 'none', 's0-salary': '80,000', 'wh-fed': '9,000', 'sp-wh-fed': '100', 's0-nx-paychecks': '12', 's1-nx-paychecks': '24' }, { status: 'separate' });
  assert.deepStrictEqual(plain(sep.nx.input.spouses.map(s => s.nextYear)), [{ priorSalary: 80000, priorWithheld: { fed: 9000 }, paychecks: 12 }, { priorSalary: 0, priorWithheld: { fed: 100 } }]);
  const one = nextPage(NX_SINGLE, { status: 'single' });
  assert.ok(!('nextYear' in one.nx.input.spouses[1]), 'single: spouses[1] gets none');
  // Entries the page cannot read go as typed, so the calculation says which form is not used (NW4).
  const bad = osACurrent(Object.assign({}, NX_SINGLE, { 's0-nx-w4-status': 'single', 's0-nx-w4-step4c': 'abc' }), { status: 'single' });
  assert.strictEqual(bad.nx.input.spouses[0].nextYear.w4.step4c, 'abc');
  const nw4 = bad.run.checks.filter(c => c.source === 'plan' && c.field === 's0-nx-w4-step4c');
  assert.ok(bad.run.checks.some(c => c.field === 's0-nx-w4-step4c' && c.kind === 'bad-entry'), 'the box gets a check');
  assert.ok(bad.plan.warnings.includes('Spouse 1 next-year w4.step4c is not valid; that form is not used.'));
  assert.ok(nw4.length === 0 || nw4[0].text === 'Your Form W-4 entry is not valid, so that form is not used.', 'one check per box');
  // OS11: no fold opens by itself; the attention line under the answer names the box, and "Show" opens the folds and goes to it.
  assert.deepStrictEqual(['nx-details', 'nx-more', 'nx-forms'].map(id => bad.p.el(id).open), [false, false, false], 'a problem inside the forms leaves the folds closed');
  assert.strictEqual(bad.p.el('nx-attn').hidden, false);
  assert.ok(/data-nx-show="s0-nx-w4-step4c">Show<\/button>$/.test(bad.p.el('nx-attn').innerHTML), bad.p.el('nx-attn').innerHTML);
  assert.ok(bad.words(bad.p.el('nx-attn').innerHTML).startsWith('Step 4(c), extra withholding: This is not an amount.'), bad.p.el('nx-attn').innerHTML);
});
// The household's plan numbers from the engine for the same next-year input, so every shown number is the engine's.
function nxEngine(r) { return r.p.engine.computeTaxes(JSON.parse(JSON.stringify(r.nx.input))).nextYearPlan; }
// docs/spec.md 20.8.8 S27 and S28, worked here from the engine's nextYearPlan: per return the rows of the table and the big answer.
const NX_TAX_ORDER = ['fed', 'ny', 'nyc', 'yonkers', 'nj'];
const nxMoney = v => '$' + Math.abs(v).toLocaleString('en-US');
const nxAfterWant = v => (v === 0 ? '$0' : v < 0 ? nxMoney(v) + ' back' : nxMoney(v) + ' owed');
// docs/spec.md 20.8.8 S28b: the tax column is the full breakdown's key of the next-year return (res, the engine's own next-year result).
const NX_VALUE_KEY = { fed: 'fed_total_tax', ny: 'ny_tax', nyc: 'nyc_tax', yonkers: 'yonkers_tax', nj: 'nj_total_tax' };
const nxValuesOf = res => (res.returns ? res.returns.map(x => x.values) : [res.values]);
function nxEngineRes(r) { return r.p.engine.computeTaxes(JSON.parse(JSON.stringify(r.nx.input))); }
function nxWant(plan, res) {
  const values = res ? nxValuesOf(res) : null;
  return plan.returns.map((rp, r) => {
    const taxes = NX_TAX_ORDER.filter(k => rp[k].status !== 'NOT_APPLICABLE').map(k => {
      const t = rp[k], direct = t.status === 'PAY_DIRECTLY' ? t.directPayment : 0, tax = values ? Math.round(values[r][NX_VALUE_KEY[k]]) : t.tax;
      return { k, tax, planTax: t.tax, taken: tax - t.balanceAfter - direct, direct, after: t.balanceAfter };
    });
    const sum = f => taxes.reduce((a, x) => a + x[f], 0);
    return { r, taxes, tax: sum('tax'), taken: sum('taken'), direct: sum('direct'), after: sum('after') };
  }).filter(R => R.taxes.length);
}
// The table cells as shown, by key, and a check that they are the plan's numbers and that every column adds up to its total.
function nxCheckTable(r) {
  const cells = {};
  for (const m of r.html.matchAll(/data-nx-cell="([^"]+)">([^<]*)</g)) cells[m[1]] = m[2];
  const want = {}, res = nxEngineRes(r);
  for (const R of nxWant(r.plan, res)) {
    for (const x of R.taxes) {
      Object.assign(want, { [R.r + '.' + x.k + '.tax']: nxMoney(x.tax), [R.r + '.' + x.k + '.taken']: nxMoney(x.taken), [R.r + '.' + x.k + '.after']: nxAfterWant(x.after) });
      if (x.direct) want[R.r + '.' + x.k + '.direct'] = 'Pay ' + nxMoney(x.direct) + ' directly';
      assert.strictEqual(x.tax, x.taken + x.direct + x.after, 'each row: tax = taken out + paid directly + outcome');
      assert.ok(x.taken >= 0);
      // S28b: the same figure as the full breakdown; the state rows equal the plan's own tax, federal adds the extra Medicare taken out.
      const v = nxValuesOf(res)[R.r];
      assert.strictEqual(x.tax, Math.round(v[NX_VALUE_KEY[x.k]]), 'tax cell is ' + NX_VALUE_KEY[x.k]);
      if (x.k === 'fed') assert.strictEqual(x.tax - x.planTax, Math.round(v.fed_addl_medicare_withheld + (v.fed_excess_ss_credit || 0)), 'federal: plan tax + extra Medicare taken out');
      else assert.strictEqual(x.tax, x.planTax, 'state rows unchanged');
    }
    Object.assign(want, { [R.r + '.total.tax']: nxMoney(R.tax), [R.r + '.total.taken']: nxMoney(R.taken), [R.r + '.total.after']: nxAfterWant(R.after) });
    const num = t => Number(t.replace(/[^\d]/g, '')) * (/owed/.test(t) ? 1 : /back/.test(t) ? -1 : 1);
    for (const col of ['tax', 'taken', 'after']) {
      assert.strictEqual(R.taxes.reduce((a, x) => a + num(cells[R.r + '.' + x.k + '.' + col]), 0), num(cells[R.r + '.total.' + col]), 'column ' + col + ' adds up');
    }
  }
  assert.deepStrictEqual(cells, want, 'the table is the plan');
  return cells;
}
// docs/spec.md 22.8 P13: a refund left on New York State of a return with a flat person is the percent's step; any other is whole dollars per paycheck.
function nxEvenWant(plan) {
  let pct = false, whole = false;
  plan.returns.forEach(rp => NX_TAX_ORDER.forEach(k => {
    const t = rp[k];
    if (!t || t.status === 'NOT_APPLICABLE' || !(t.balanceAfter < 0)) return;
    if (k === 'ny' && t.people.some(f => f.flat)) pct = true; else whole = true;
  }));
  return pct && whole ? 'this is as close to even as whole dollars per paycheck and the percent\'s decimals allow.'
    : pct ? 'this is as close to even as the percent\'s decimals allow.' : 'this is as close to even as whole dollars per paycheck allow.';
}
// S27: the big answer's label, amount(s) and sentence, worked from the plan.
function nxBigWant(plan, x, ending, Y1 = 2027) {
  const names = test => joinNames(NX_TAX_ORDER.filter(k => plan.returns.some(rp => rp[k].status !== 'NOT_APPLICABLE' && test(rp[k]))).map(k => NX_MID[k]));
  const rets = nxWant(plan), sep = x.filingStatus === 'separate';
  const P = rets.reduce((a, R) => a + R.direct, 0);
  const owed = rets.some(R => R.after > 0), zero = rets.every(R => R.after === 0);
  let s = (P > 0 ? 'After you pay ' + nxMoney(P) + ' of ' + names(t => t.status === 'PAY_DIRECTLY') + ' tax directly during ' + Y1 + ', ' : '') +
    (owed ? 'you would pay what is owed when you file.' : zero ? 'you would neither owe nor get money back.'
      : plan.headline.after === 'REFUND' ? 'more ' + names(t => t.balanceAfter !== null && -t.balanceAfter > t.tolerance) + ' tax is taken out of pay than needed; "More" below says why.'
      : nxEvenWant(plan));
  s = s[0].toUpperCase() + s.slice(1);
  const amount = R => 'About ' + nxAfterWant(R.after);
  return 'When you ' + (sep ? 'each ' : '') + 'file your ' + Y1 + ' taxes in ' + (Y1 + 1) + ', ' + ending + ' ' +
    (sep ? rets.map(R => (R.r === 0 ? 'Your return: ' : 'Your spouse\'s return: ') + amount(R)).join(' ') : amount(rets[0])) + ' ' + s;
}
// S27's ending in "current" mode: some field to change or some tax paid directly, else the forms as they are.
const nxEndingWant = plan => (plan.returns.some(rp => NX_TAX_ORDER.some(k => rp[k].status === 'PAY_DIRECTLY' || rp[k].people.some(f => f.line !== 'NONE')))
  ? 'after these changes' : 'with your forms as they are');
// docs/spec.md 20.8.8 S28b: the line under the table.
const NX_SUM_NOTE_2027 = 'The tax here is figured with 2027 rules on the pay you expect in 2027, so it can differ from the 2026 amounts in the full breakdown.';
const NX_MID = { fed: 'federal', ny: 'New York State', nyc: 'New York City', yonkers: 'Yonkers', nj: 'New Jersey' };
const joinNames = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);
const osAHasResult = plan => plan.returns.every(rp => NX_TAX_ORDER.every(k => rp[k].status === 'NOT_APPLICABLE' || rp[k].balanceAfter !== null));
// docs/spec.md 20.8.11 OS4: the big answer's words and the table's "Result" words.
const osAAbout = v => (v === 0 ? 'about even' : v < 0 ? 'about ' + nxMoney(v) + ' back' : 'about ' + nxMoney(v) + ' to pay');
const osAResult = v => (v === 0 ? '$0' : v < 0 ? nxMoney(v) + ' back' : nxMoney(v) + ' to pay');
// OS4: the label and amount(s) of the big answer, worked from the plan (S27's sums, never added across returns). skip: OS9a's "r.k".
function osABigWant(plan, x, skip = {}, Y1 = 2027) {
  const sep = x.filingStatus === 'separate', rets = nxWant(plan).map(R => Object.assign({}, R, { after: R.taxes.filter(t => !skip[R.r + '.' + t.k]).reduce((a, t) => a + t.after, 0) }));
  return 'When you ' + (sep ? 'each ' : '') + 'file for ' + Y1 + ' in ' + (Y1 + 1) + ' ' +
    (sep ? rets.map(R => (R.r === 0 ? 'Your return: ' : 'Your spouse\'s return: ') + osAAbout(R.after)).join(' ') : osAAbout(rets[0].after));
}
// S27's sentence, moved by OS4 to "Notes on this plan"; the place it points to is now the notes themselves.
function osASentenceWant(plan) {
  const names = test => joinNames(NX_TAX_ORDER.filter(k => plan.returns.some(rp => rp[k].status !== 'NOT_APPLICABLE' && test(rp[k]))).map(k => NX_MID[k]));
  const rets = nxWant(plan), P = rets.reduce((a, R) => a + R.direct, 0);
  let s = (P > 0 ? 'After you pay ' + nxMoney(P) + ' of ' + names(t => t.status === 'PAY_DIRECTLY') + ' tax directly during 2027, ' : '') +
    (rets.some(R => R.after > 0) ? 'you would pay what is owed when you file.' : rets.every(R => R.after === 0) ? 'you would neither owe nor get money back.'
      : plan.headline.after === 'REFUND' ? 'more ' + names(t => t.balanceAfter !== null && -t.balanceAfter > t.tolerance) + ' tax is taken out of pay than needed; the notes below say why.'
      : nxEvenWant(plan));
  return s[0].toUpperCase() + s.slice(1);
}
// OS4's table as shown, by key: every cell the plan's number, each row tax = taken out + paid directly + result, no "Total" row.
function osACheckTable(r, skip = {}) {
  const cells = {};
  for (const m of r.html.matchAll(/data-nx-cell="([^"]+)">([^<]*)</g)) cells[m[1]] = m[2];
  const want = {}, res = nxEngineRes(r);
  for (const R of nxWant(r.plan, res)) for (const x of R.taxes) {
    const key = R.r + '.' + x.k;
    if (skip[key]) { Object.assign(want, { [key + '.tax']: '-', [key + '.taken']: '-', [key + '.after']: 'not counted yet' }); continue; }
    Object.assign(want, { [key + '.tax']: nxMoney(x.tax), [key + '.taken']: nxMoney(x.taken), [key + '.after']: osAResult(x.after) });
    if (x.direct) want[key + '.direct'] = 'Pay ' + nxMoney(x.direct) + ' directly';
    assert.strictEqual(x.tax, x.taken + x.direct + x.after, 'each row: tax = taken out + paid directly + result');
    assert.ok(x.taken >= 0);
    const v = nxValuesOf(res)[R.r];
    assert.strictEqual(x.tax, Math.round(v[NX_VALUE_KEY[x.k]]), 'tax cell is ' + NX_VALUE_KEY[x.k]);
    if (x.k === 'fed') assert.strictEqual(x.tax - x.planTax, Math.round(v.fed_addl_medicare_withheld + (v.fed_excess_ss_credit || 0)), 'federal: plan tax + extra Medicare taken out');
    else assert.strictEqual(x.tax, x.planTax, 'state rows unchanged');
  }
  assert.deepStrictEqual(cells, want, 'the table is the plan');
  assert.ok(!/data-nx-cell="\d\.total\./.test(r.html) && !/>Total</.test(r.html), 'no "Total" row (OS4)');
  return cells;
}
// The table's words: the header (the name column's heading is for screen readers), then one row per tax.
const osATableText = rows => 'Tax Tax for 2027 Taken out of pay Result ' + rows.taxes.map(x => NX_MID[x.k].replace('federal', 'Federal') + ' ' +
  (x.direct ? 'Pay ' + nxMoney(x.direct) + ' directly ' : '') + nxMoney(x.tax) + ' ' + nxMoney(x.taken) + ' ' + osAResult(x.after)).join(' ');
// "Details" and "Advanced" opened (OS12), then read again: "Notes on this plan" and the rest are only rendered while both are open.
function osAOpen(p) { p.el('nx-details').open = true; p.el('nx-more').open = true; return nextRead(p); }
// OS5 to OS7: what "What to enter in your payroll" shows for person i, by group, as [label, value, box] rows; hidden groups left out.
function osAPay(p, i) {
  const out = {};
  for (const g of ['fed', 'ny', 'nyc', 'yk', 'nj']) {
    if (p.el('s' + i + '-pp-' + g).hidden) continue;
    out[g] = [...p.el('s' + i + '-pp-' + g + '-rows').innerHTML.matchAll(/<div(?: data-nx-pp="([^"]*)")?><dt>([^<]*)<\/dt><dd>([^<]*)<\/dd><\/div>/g)].map(m => [unescape(m[2]), unescape(m[3]), m[1] || '']);
  }
  return out;
}
test('plan for next year: a couple in "current" mode on the simple route: the big answer, the table, what to change in the payroll, and S15, S17 and S21 under "Advanced" (OS4, OS5, OS12)', () => {
  const r = osACurrent(NX_COUPLE), plan = nxEngine(r);
  assert.deepStrictEqual(plain(r.plan), plain(plan));
  assert.strictEqual(plan.headline.kind, 'OWE');
  assert.ok(['fed', 'ny', 'nj'].every(k => plan.returns[0][k].route === 'SIMPLE'));
  const adds = {};
  for (const k of ['fed', 'ny', 'nj']) for (const f of plan.returns[0][k].people) if (f.line !== 'NONE') adds[k + '.' + f.spouse] = '$' + f.add;
  // OS4: the big answer and the table, nothing else in the answer.
  const rows = nxWant(plan, nxEngineRes(r))[0];
  assert.deepStrictEqual(r.shown, { result: osAAbout(rows.after) });
  assert.strictEqual(r.text, osABigWant(plan, r.nx.input) + ' ' + osATableText(rows));
  assert.ok(r.html.includes('data-kind="' + (rows.after === 0 ? 'EVEN' : rows.after < 0 ? 'BACK' : 'OWED') + '" data-mode="current"'));
  osACheckTable(r);
  // OS5 in "current" mode: "What to change in your payroll", only S10's entries, each "what is there now + $<add>".
  assert.strictEqual(r.p.el('nx-pay-h').textContent, 'What to change in your payroll');
  const add = (k, i) => 'what is there now + ' + adds[k + '.' + i];
  assert.deepStrictEqual(plain(osAPay(r.p, 0)), { fed: [['Extra per paycheck', add('fed', 0), 's0-nx-w4-step4c']], ny: [['Extra per paycheck', add('ny', 0), 's0-nx-it-line3']] });
  assert.deepStrictEqual(plain(osAPay(r.p, 1)), { fed: [['Extra per paycheck', add('fed', 1), 's1-nx-w4-step4c']], nj: [['Extra per paycheck', add('nj', 1), 's1-nx-nj-line5']] });
  assert.deepStrictEqual([r.p.el('s0-pp-wait').hidden, r.p.el('s1-pp-wait').hidden], [true, true], 'no "Nothing to change." while there is something');
  // OS10: with "Advanced" closed nothing of it is rendered; nothing of the notes is under the answer (20.8.8 S32).
  assert.strictEqual(r.moreText, '');
  assert.ok(!r.html.includes('id="nx-lines"') && !panelHtml(r.p, 'next').includes('id="nx-tail"'), 'no notes under the result');
  // OS4 then S15 and S21 (both sentences) and S17, under "Notes on this plan" in "Advanced".
  const o = osAOpen(r.p);
  assert.ok(o.moreText.startsWith('Notes on this plan ' + osASentenceWant(plan) + ' ' + NX_SUM_NOTE_2027 + ' If you change nothing, you would owe about $' +
    plan.headline.owe.toLocaleString('en-US') + ' for 2027. Based on the tax taken out in 2026. New 2027 tables can take out slightly less at the same pay, so you could owe a little; ' +
    'copy your current forms below for an exact number. Give the new forms to your employer before your first 2027 paycheck.'), o.moreText);
  assert.ok(o.moreText.indexOf('Notes on this plan') < o.moreText.indexOf('How this was figured'));
  assert.ok(o.moreText.includes('If you got 27 paychecks every two weeks or 53 weekly in 2026 and get one fewer in 2027, about one paycheck\'s tax less is taken out.'), o.moreText);
  assert.ok(o.moreText.includes('A form for next year does not change this year\'s pay, and an employer must start it by the first pay period ending 30 days after getting it.'));
  // docs/spec.md S21 quotes its sources in parentheses; the page leaves them out (CLAUDE.md rule 6).
  assert.ok(!/Pub 15|K6|section 16/.test(o.text + o.moreText));
  // S13: two people share an increase, so the share choice shows (inside "Advanced", OS12 (c)).
  assert.strictEqual(r.p.el('w4-share-field').hidden, false);
  // S16 instead of S15 when PARAMS does not know whether the same pay takes out less.
  const base = loadPage().engine, params = Object.assign({}, base.PARAMS);
  params[2027] = Object.assign({}, params[2027], { paycheck: Object.assign({}, params[2027].paycheck, { samePayTakesOutLess: null }) });
  const s16 = osAOpen(osACurrent(NX_COUPLE, { engine: Object.assign({}, base, { PARAMS: params }) }).p);
  assert.ok(s16.moreText.includes('Based on the tax taken out in 2026. 2027 paychecks can take out more or less at the same pay; copy your current forms below for an exact number.'));
  assert.ok(!s16.moreText.includes('slightly less'));
});
test('plan for next year: a couple in "current" mode on the exact route after a raise writes whole values in the payroll list, with S19 and S20 under "Advanced"', () => {
  const r = osACurrent(Object.assign({}, NX_COUPLE, NX_FORMS, { 's0-nx-pay': '160,000' })), plan = nxEngine(r);
  assert.deepStrictEqual(plain(r.plan), plain(plan));
  const fed = plan.returns[0].fed, nj = plan.returns[0].nj;
  assert.deepStrictEqual([fed.route, nj.route, plan.persons[0].payChanged], ['EXACT', 'EXACT', true]);
  const cents = c => '$' + (c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0 });
  // OS5 in "current" mode: a write is the value itself.
  assert.deepStrictEqual(plain(osAPay(r.p, 0).fed), [['Extra per paycheck', cents(fed.people[0].write), 's0-nx-w4-step4c']]);
  assert.deepStrictEqual(plain(osAPay(r.p, 1).fed), [['Extra per paycheck', cents(fed.people[1].write), 's1-nx-w4-step4c']]);
  // 20.8.8: the big answer and the table read the plan's outcome after the changes (OS4 words).
  assert.ok(r.text.startsWith(osABigWant(plan, r.nx.input) + ' Tax Tax for 2027'), r.text);
  osACheckTable(r);
  const o = osAOpen(r.p);
  assert.ok(o.moreText.includes('Your employer may round cents differently; this can change the year by about $1 for each tax.'));
  const gap = ['fed', 'ny', 'nyc', 'yonkers', 'nj'].reduce((a, k) => a + (plan.returns[0][k].route === 'EXACT' ? plan.returns[0][k].readingGap : 0), 0);
  if (gap > 0) assert.ok(o.moreText.includes('slightly different ways. The plan uses the way that takes out less, so you may get up to about $' + gap + ' back.'), o.moreText);
  assert.ok(!/cafeteria|single rate box/.test(o.text + o.moreText + r.p.el('nx-pay').innerHTML), 'no jargon');
  assert.ok(!(o.text + o.moreText).includes('Based on the tax taken out in 2026.'), 'no simple-route line');
  // One owed and one back: S29's line in "Notes on this plan" names which taxes (S9, OS4).
  if (plan.headline.owe > 0 && plan.headline.back > 0) assert.ok(/ If you change nothing, you would owe about \$[\d,]+ in [A-Za-z ,]+ tax for 2027 and get about \$[\d,]+ of [A-Za-z ,]+ tax back\./.test(o.moreText), o.moreText);
  else assert.ok(o.moreText.includes(' If you change nothing, you would '), o.moreText);
  // "How this was figured", per tax, from your forms.
  assert.ok(o.moreText.includes('How this was figured Federal: tax for 2027 $' + fed.tax.toLocaleString('en-US') + '; on track to be taken out $' + fed.projected.toLocaleString('en-US') +
    ' (from your forms); paychecks: you 26, your spouse 24.'), o.moreText);
  assert.ok(o.moreText.includes('Each paycheck is your 2027 pay divided by your paychecks; 401(k), health and other amounts taken from pay are spread the same way.'));
  assert.ok(o.moreText.includes('What this plan does not cover A child who moves into an older age group in 2027. Extra Social Security from two employers in 2027; the plan may take out a little more than needed.'));
});
test('plan for next year: one person, and what to fill in when the plan cannot be worked out (S9, S11, S12, OS5, OS7, OS9)', () => {
  // "auto" mode (OS8): the routine's forms, the answer, and every OS7 row of the person's two forms, at 0 too.
  const one = nextPage(NX_SINGLE, { status: 'single' }), plan = nxEngine(one);
  assert.strictEqual(one.p.ui.nxMode(), 'auto');
  assert.ok(osAHasResult(plan), 'every tax has an outcome');
  assert.strictEqual(one.text, osABigWant(plan, one.nx.input) + ' ' + osATableText(nxWant(plan, nxEngineRes(one))[0]));
  osACheckTable(one);
  const w = id => one.p.el(id).value, money = id => '$' + Number(w(id).replace(/,/g, '') || 0).toLocaleString('en-US');
  assert.deepStrictEqual(plain(osAPay(one.p, 0)), {
    fed: [['Filing status', 'Single or married filing separately', 's0-nx-w4-status'], ['Two jobs box', 'Not checked', 's0-nx-w4-step2'],
      ['Dependents amount', money('s0-nx-w4-step3'), 's0-nx-w4-step3'], ['Extra per paycheck', money('s0-nx-w4-step4c'), 's0-nx-w4-step4c']],
    nj: [['Filing status', 'Single', 's0-nx-nj-box'], ['Rate letter', w('s0-nx-nj-rate') || 'none', 's0-nx-nj-rate'], ['Allowances', '0', 's0-nx-nj-line4'],
      ['Extra per paycheck', money('s0-nx-nj-line5'), 's0-nx-nj-line5']] });
  // One person: no "You" bar and no spouse's block (OS5); no share for one person.
  assert.deepStrictEqual([one.p.el('s0-pp-who').hidden, one.p.el('s1-pp-block').hidden, one.p.el('s0-pp-wait').hidden], [true, true, true]);
  assert.strictEqual(one.p.el('w4-share-field').hidden, true, 'no share for one person');
  // "current" mode with nothing copied: S29's line on changing nothing is in "Notes on this plan" (OS4).
  const cur = osAOpen(osACurrent(NX_SINGLE, { status: 'single' }).p);
  assert.ok(/ If you change nothing, you would /.test(cur.moreText), cur.moreText);
  osACheckTable(cur);
  // No paychecks: the plan asks for them, as a link to the box (OS9); no big answer, no table, and the payroll list waits.
  const none = nextPage(Object.assign({}, NX_SINGLE, { 's0-nx-paychecks': '' }), { status: 'single' });
  assert.ok(none.html.includes('<a href="#" data-goto="s0-nx-paychecks">Enter how many paychecks you will get in 2027.</a>'), none.html);
  assert.ok(none.text.startsWith('To see your plan for 2027, fill in:') && !none.html.includes('nx-big') && !none.html.includes('id="nx-sum"'), none.text);
  assert.deepStrictEqual([none.p.el('s0-pp-wait').hidden, none.p.el('s0-pp-wait').textContent], [false, 'Your payroll entries show here once the lines above are filled in.']);
  assert.deepStrictEqual(plain(osAPay(none.p, 0)), { fed: [], nj: [] }, 'no field rows while the lines above are open');
  // "current" mode, pay changed with no forms: copy the forms, under "Advanced". For a couple whose other pay did not change, the joint note.
  const raise = osACurrent(Object.assign({}, NX_COUPLE, { 's0-nx-pay': '160,000' }));
  assert.strictEqual(raise.plan.headline.kind, 'INCOMPLETE');
  assert.ok(raise.text.startsWith('To see your plan for 2027, fill in: Federal: copy your Form W-4 into "Your forms" under "Advanced".'), raise.text);
  // The other-state question as a plain sentence pointing at the payroll list, where it is asked (S12, OS6 (c)).
  if (raise.plan.returns[0].nj.exactBlockedBy === 'FORMS_MISSING' && raise.plan.returns[0].nj.exactBlockedSpouse === 0) {
    assert.ok(raise.text.includes('New Jersey: under "What to enter in your payroll", say whether your New York employer takes New Jersey tax out of your pay.'), raise.text);
  }
  const both = raise.plan.returns[0].fed.exactBlockedSpouse === 1;
  assert.ok(!both || raise.text.includes('The tax already taken out is one total for both of you, so each of you needs the form.'));
  assert.ok(!/<input|<select/.test(raise.html), 'no form box in view while nothing is worked out (OS9)');
  assert.ok(!raise.html.includes('nx-big') && !raise.html.includes('id="nx-sum"'), 'no big answer and no table while incomplete (20.8.8 S27)');
  // Prior withholding blank and pay unchanged.
  const blank = osACurrent(Object.assign({}, NX_SINGLE, { 'wh-nj': '' }), { status: 'single' });
  assert.ok(blank.text.includes('New Jersey: enter the New Jersey income tax taken out in 2026 under "Tax already taken out", or copy your forms into "Your forms" under "Advanced".'), blank.text);
  // Paychecks the exact plan does not cover.
  const odd = osACurrent(Object.assign({}, NX_SINGLE, { 's0-nx-pay': '80,000', 's0-nx-paychecks': '10', 's0-nx-w4-status': 'single', 's0-nx-nj-box': '1' }), { status: 'single' });
  assert.ok(odd.text.includes('The exact plan works for 12, 24, 26 or 52 paychecks (27 or 53 in a year with an extra payday).'), odd.text);
  // The other state's tax taken out: not covered when pay changes. The question in "Your forms" and in the payroll list (OS6 (c)).
  const other = osACurrent(Object.assign({}, NX_COUPLE, NX_FORMS, { 's0-nx-pay': '160,000', 's0-nx-other': 'yes' }));
  assert.ok(other.text.includes('New Jersey for you is not covered when pay changes: no rule says how much a New York employer takes out for New Jersey.'), other.text);
  assert.strictEqual(other.p.el('s0-nx-other-q').textContent, 'Does your New York employer take New Jersey tax out of your pay?');
  assert.deepStrictEqual([other.p.el('s0-pp-oth').hidden, other.p.el('s0-pp-oth-h').textContent, other.p.el('s0-pp-oq-q').textContent, other.p.el('s0-pp-oq-yes').checked],
    [false, 'New Jersey', 'Does your New York employer take New Jersey tax out of your pay?', true]);
  const nyHome = nextPage({ 's0-work': 'NJ', 's0-salary': '70,000', 's0-nx-paychecks': '24' }, { home: 'NY', status: 'single' });
  assert.strictEqual(nyHome.p.el('s0-nx-other-q').textContent, 'Does your New Jersey employer take New York tax out of your pay?');
  assert.deepStrictEqual([nyHome.p.el('s0-pp-oth-h').textContent, nyHome.p.el('s0-pp-oq-q').textContent], ['New York', 'Does your New Jersey employer take New York tax out of your pay?']);
  // Paying directly: the 18.11 P7 text with the reason's note, in "Notes on this plan".
  const direct = osAOpen(osACurrent({ 's0-work': 'NY', 's0-salary': '90,000', 'wh-fed': '12,000', 'wh-ny': '5,000', 'wh-nj': '0', 's0-nx-paychecks': '26', 's0-nx-other': 'no' }, { status: 'single' }).p);
  // Interest income leaves some New Jersey tax after the credit for New York tax, and nobody has a New Jersey form: paid directly.
  const direct2 = osACurrent({ 's0-work': 'NY', 's0-salary': '48,000', 'interest': '4,000', 'wh-fed': '3,600', 'wh-ny': '1,900', 'wh-nj': '0', 's0-nx-paychecks': '12', 's0-nx-other': 'no' }, { status: 'single' });
  const t2 = direct2.plan.returns[0].nj;
  const t = direct.plan.returns[0].nj;
  if (t.status === 'PAY_DIRECTLY') {
    assert.ok(direct.moreText.includes('New Jersey: Pay $' + t.directPayment.toLocaleString('en-US') + ' directly with estimated payments (Form NJ-1040-ES) during 2027.'), direct.moreText);
    assert.ok(direct.moreText.includes('A payment counts from the day it is made, so paying it all at the end may still bring a penalty for earlier in the year.'));
    assert.ok(direct.moreText.includes('Your New York employer does not have to withhold New Jersey tax.'));
  }
  // 20.8.8 S27, S28 with OS4: the big answer counts the direct payment as paid; the table row says to pay it directly; the sentence naming it is a note.
  assert.strictEqual(t2.status, 'PAY_DIRECTLY');
  assert.ok(direct2.text.startsWith(osABigWant(direct2.plan, direct2.nx.input)), direct2.text);
  assert.strictEqual(osACheckTable(direct2)['0.nj.direct'], 'Pay ' + nxMoney(t2.directPayment) + ' directly');
  const d2 = osAOpen(direct2.p);
  assert.ok(d2.moreText.includes('After you pay $' + t2.directPayment.toLocaleString('en-US') + ' of New Jersey tax directly during 2027, '), d2.moreText);
  assert.ok(d2.moreText.includes('New Jersey: Pay $' + t2.directPayment.toLocaleString('en-US') + ' directly with estimated payments'), 'the full note is in "Advanced"');
  assert.ok(!direct2.text.includes('After you pay'), 'the sentence is not in view (OS4)');
});
test('plan for next year: over-withheld lines, the Step 3 note while 2027 is provisional, and nothing to change, in "current" mode (OS4, OS5)', () => {
  const r = osACurrent(Object.assign({}, NX_SINGLE, { 'wh-fed': '30,000' }), { status: 'single' }), o = osAOpen(r.p);
  const fed = r.plan.returns[0].fed;
  assert.strictEqual(fed.status, 'OVER_WITHHELD');
  assert.ok(o.moreText.includes('Federal: to take out about $' + (-fed.balance).toLocaleString('en-US') + ' less, copy your current forms below.'), o.moreText);
  assert.ok(o.moreText.includes('How to lower federal withholding with Step 3 of Form W-4 is not shown for 2027: the 2027 form is a draft and the IRS has not published its 2027 instructions for it.'));
  assert.ok(!r.text.includes('copy your current forms below'), 'notes are in "Advanced" (20.8.8 S32, OS12)');
  // The big answer is the refund left after the changes, never "$0"; why it comes back is the first note (OS4).
  const back = nxWant(r.plan)[0].after;
  assert.ok(back < 0 && r.text.startsWith(osABigWant(r.plan, r.nx.input) + ' Tax') && r.text.includes('about ' + nxMoney(back) + ' back'), r.text);
  assert.ok(o.moreText.startsWith('Notes on this plan More federal tax is taken out of pay than needed; the notes below say why.'), o.moreText);
  // Nothing to change: the payroll list says so (OS5), and the big answer still shows.
  const leave = osACurrent(Object.assign({}, NX_SINGLE, { 'wh-fed': '30,000', 'wh-nj': '9,000' }), { status: 'single' });
  assert.deepStrictEqual([leave.p.el('s0-pp-wait').hidden, leave.p.el('s0-pp-wait').textContent], [false, 'Nothing to change.']);
  assert.deepStrictEqual(plain(osAPay(leave.p, 0)), {}, 'no group lists a change');
  assert.ok(leave.text.startsWith('When you file for 2027 in 2028 about '), leave.text);
});
test('plan for next year: tax year 2025 plans 2026 with the heading alone; no plan year or a failing calculation shows P5 and nothing else (OS1)', () => {
  const r = nextPage(NX_SINGLE, { status: 'single', year: 2025 });
  // 20.8.11 OS1: the heading alone, no provisional mark and no sub-line.
  assert.strictEqual(r.headText, 'Plan for 2026');
  assert.strictEqual(r.p.el('tab-divider-text').textContent, '2025 ends here');
  assert.strictEqual(r.p.el('wh-hint').textContent, 'For all of 2025: the year-to-date amounts on your last 2025 pay stub, or your W-2. The plan for 2026 uses these.');
  const base = loadPage().engine, params = Object.assign({}, base.PARAMS); delete params[2027];
  const gone = nextPage(NX_SINGLE, { status: 'single', engine: Object.assign({}, base, { PARAMS: params }) });
  assert.strictEqual(gone.headText, 'Plan for 2027 A plan for 2027 is not available in this version.');
  // OS1: with no plan the step shows the heading and P5's sentence only: no questions, answer, payroll list or "Details".
  const P5_HIDDEN = ['nx-ask', 'nx-result-panel', 'nx-attn', 'nx-pay', 'nx-details'];
  assert.deepStrictEqual(P5_HIDDEN.map(id => gone.p.el(id).hidden), P5_HIDDEN.map(() => true));
  const throwing = Object.assign({}, base, { computeTaxes: x => { if (x.year === 2027) throw new Error('x'); return base.computeTaxes(x); } });
  const t = nextPage(NX_SINGLE, { status: 'single', engine: throwing });
  assert.strictEqual(t.headText, 'Plan for 2027 A plan for 2027 is not available in this version.');
  assert.deepStrictEqual(P5_HIDDEN.map(id => t.p.el(id).hidden), P5_HIDDEN.map(() => true), 'a thrown next-year call: the same');
  assert.strictEqual(t.run.result.values.total_tax, r.p.engine.computeTaxes(t.run.input).values.total_tax, 'this year still works');
});
test('plan for next year: the plan\'s boxes never change this year\'s input or result', () => {
  const plainPage = nextPage({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000', 'wh-fed': '24,000', 'wh-ny': '7,500', 'wh-nj': '2,500' });
  const full = nextPage(Object.assign({}, NX_COUPLE, NX_FORMS, { 's0-nx-pay': '160,000', 's1-nx-it-line3': '5', 's0-nx-it-nypct': '70' }), { share: 'you' });
  assert.deepStrictEqual(plain(full.run.input), plain(plainPage.run.input));
  assert.deepStrictEqual(plain(full.run.result.values), plain(plainPage.run.result.values));
  assert.strictEqual(withoutNextPlan(full.run.html).split('<!--part:nx-head-->')[0], withoutNextPlan(plainPage.run.html).split('<!--part:nx-head-->')[0]);
});
test('plan for next year: NW1 to NW4 in plain words, each pointing at the plan\'s own box', () => {
  const r = nextPage(NX_SINGLE, { status: 'single' }), ui = r.p.ui, nx = r.nx;
  const info = w => plain(r.p.ui.w4NextNow && (() => { const c = r.run.checks; return c; })()) && null;
  // The engine's strings, rewritten by the page (not shown as codes).
  const cases = [
    ['Spouse 1 next-year paychecks must be a whole number from 1 to 366; left blank.', 's0-nx-paychecks', 'Your paychecks in 2027 must be a whole number from 1 to 366, so that box was left blank.'],
    ['Spouse 2 next-year it2104.line3 is not valid; that form is not used.', 's1-nx-it-line3', 'Your spouse\'s Form IT-2104 entry is not valid, so that form is not used.'],
    ['Spouse 1 next-year otherStateTax is not valid; that form is not used.', 's0-nx-other', 'Your answer about the other state\'s tax entry is not valid, so that form is not used.'],
    ['Spouse 1 next-year priorWithheld.fed is not a number; left blank.', 'wh-fed', 'This is not a number, so it was left blank.'],
    ['Spouse 1 next-year priorSalary was negative; set to 0.', 's0-salary', 'This was negative, so $0 was used.']
  ];
  const run = r.p.recalc();
  // Fed through the page's check builder by a stand-in engine that adds the warnings.
  const base = r.p.engine;
  const eng = Object.assign({}, base, { computeTaxes: x => { const out = base.computeTaxes(x); if (out.nextYearPlan) out.nextYearPlan.warnings = cases.map(c => c[0]); return out; } });
  const w = nextPage(NX_SINGLE, { status: 'single', engine: eng });
  for (const [s, field, text] of cases) assert.ok(w.run.checks.some(c => c.field === field && c.text === text && c.source === 'plan'), s + ' -> ' + JSON.stringify(w.run.checks.map(c => [c.field, c.text])));
  assert.ok(run.checks.every(c => !/next-year|Spouse \d/.test(c.text)), 'no engine wording');
});
test('plan for next year: copied forms saved per year, exported under nextYear, imported back to the same input and the same bytes (OS8 "current")', () => {
  const storage = memoryStorage();
  const r = osACurrent(Object.assign({}, NX_COUPLE, NX_FORMS, { 's0-nx-pay': '160,000', 's0-nx-it-nypct': '80', 's1-nx-w4-step2': 'true', 's1-nx-nj-rate': 'B' }), { storage });
  r.p.ui.saveState();
  const saved = JSON.parse(storage.getItem(r.p.ui.STORAGE_KEY));
  assert.strictEqual(saved.version, 3, 'no new storage version');
  assert.deepStrictEqual([saved.years['2026']['s0-nx-pay'], saved.years['2026']['s1-nx-paychecks'], saved.years['2026']['s1-nx-nj-box']], ['160,000', '24', '2']);
  const q = loadPage(null, { storage });
  assert.deepStrictEqual(plain(q.ui.w4NextNow().input), plain(r.nx.input), 'restored after reload');
  const text = r.p.ui.exportText(2026, '2026-12-15'), file = JSON.parse(text);
  assert.strictEqual(file.format, 1);
  assert.deepStrictEqual(file.years['2026'].you.nextYear, { pay: 160000, paychecks: 26, w4: { status: 'joint' }, it2104: { status: 'married', line1: 1, nyPercent: 80 }, otherStateTax: 'no' });
  assert.deepStrictEqual(file.years['2026'].spouse.nextYear, { paychecks: 24, w4: { status: 'joint', step2: true, step4c: 50 }, njw4: { filingBox: 2, rate: 'B' } });
  const t = loadPage(null, { storage: memoryStorage() });
  const plan = t.ui.planImport(text);
  assert.deepStrictEqual([plan.error, plain(plan.notes)], [undefined, []]);
  t.ui.applyImport(plan, {}); t.ui.switchYear(2026);
  t.recalc();
  assert.deepStrictEqual(plain(t.ui.w4NextNow().input), plain(r.nx.input));
  assert.strictEqual(t.ui.exportText(2026, '2026-12-15'), text, 'the same bytes again');
  // The plan's boxes are per year: copying from another year leaves them out.
  t.ui.switchYear(2025); t.ui.copyFromYear();
  // OS3: the pay box then shows its default, this year's salary, as text the page wrote (nothing of 2026's plan was copied).
  assert.deepStrictEqual([t.el('s0-nx-pay').value, t.ui.nxBoxRaw('s0-nx-pay')], ['150,000', '']);
  // Values a file may hold that the boxes cannot: skipped and named.
  const odd = JSON.parse(text); odd.years['2026'].you.nextYear.w4.status = 'married'; odd.years['2026'].you.nextYear.it2104.nyPercent = '80';
  const op = loadPage(null, { storage: memoryStorage() }).ui.planImport(JSON.stringify(odd));
  assert.deepStrictEqual(plain(op.notes), ['2 values could not be read and were skipped: 2026 you.nextYear.w4.status, 2026 you.nextYear.it2104.nyPercent']);
});
test('fixtures: format-1-plan-next-year.json uses every plan for next year field (docs/spec.md 20.8.7)', () => {
  const used = new Set();
  const walk = (o, prefix) => { for (const [k, v] of Object.entries(o)) { const n = prefix ? prefix + '.' + k : k; if (v && typeof v === 'object') walk(v, n); else used.add(n.replace(/^spouse\./, 'you.')); } };
  for (const y of Object.values(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'format-1-plan-next-year.json'), 'utf8')).years)) walk(y, '');
  // formsMode belongs to section 21 (21.8), not 20.8.7; its own fixture is format-1-new-forms.json.
  // The amounts besides pay (20.8.9) have their own fixture, format-1-plan-amounts.json.
  // The fixed percent for New York State tax (22.8 P11) has its own fixture, format-1-ny-flat.json.
  // The health plans figure per paycheck belongs to 20.8.11 OS3b, added after every other field (checked under amounts below).
  const plan = plain(loadPage().ui.FILE_FIELDS).map(f => f.path).filter(n => /^you\.nextYear\./.test(n) && n !== 'you.nextYear.checksBeforeChange' && n !== 'you.nextYear.formsMode' &&
    !NXA_PATHS.includes(n) && !/\.nyFlat\./.test(n) && n !== 'you.nextYear.healthPerPaycheck');
  assert.strictEqual(plan.length, 21);
  for (const n of plan) assert.ok(used.has(n), 'fixture uses ' + n);
});
const CASE0 = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '104,000', 's1-salary': '72,000', 'wh-fed': '15,000', 's0-ssw': '7,000', 'dep-6-12': '2',
  's0-ps-freq': 'biweekly', 's0-ps-pc-fed': '500.00', 's0-ps-pc-ny': '220.00', 's0-ps-left': '1', 's0-ps-td-fed': '12,500',
  's1-ps-freq': 'semimonthly', 's1-ps-pc-fed': '300.00', 's1-ps-pc-nj': '90.00', 's1-ps-next': '1' };
test('export: the old next-year box is still written as nextYear.checksBeforeChange, read back, and never sent', () => {
  const r = nextPage(CASE0);
  const text = r.p.ui.exportText(2026, '2026-12-14'), file = JSON.parse(text);
  assert.strictEqual(file.format, 1);
  assert.deepStrictEqual(file.years['2026'].spouse.nextYear, { checksBeforeChange: 1 });
  assert.ok(!('nextYear' in file.years['2026'].you), 'blank: not written');
  const q = loadPage(null, { storage: memoryStorage() });
  const plan = q.ui.planImport(text);
  assert.deepStrictEqual([plan.error, plain(plan.notes)], [undefined, []]);
  q.ui.applyImport(plan, {}); q.ui.switchYear(2026);
  const again = q.recalc();
  assert.strictEqual(q.el('s1-ps-next').value, '1');
  assert.deepStrictEqual(plain(again.input), plain(r.run.input));
  assert.deepStrictEqual(plain(q.ui.w4NextNow().input), plain(r.nx.input));
  assert.ok(!JSON.stringify(r.nx.input).includes('checksBeforeChange'), 'not sent');
  assert.strictEqual(q.ui.exportText(2026, '2026-12-14'), text, 'the same bytes again');
});
// The current-year input as it was recorded, less the keys only the removed catch-up sent (docs/spec.md 20.8.5).
function withoutStub(input) {
  const x = plain(input);
  delete x.withholdingPlan;
  (x.spouses || []).forEach(s => { delete s.paystub; });
  return x;
}
// A recorded check that only the catch-up gave: one of its warnings, or one on a pay stub box.
const isStubCheck = c => /^w4-/.test(c[1]) || /^s[01]-ps-/.test(String(c[2]));
test('every existing export fixture gives what the page gave before the plan for next year: export bytes, inputs, numbers, results', () => {
  const crypto = require('crypto'), sha = s => crypto.createHash('sha256').update(s).digest('hex');
  const golden = JSON.parse(fs.readFileSync(path.join(__dirname, 'ui-fixtures', 'export-fixtures-before-next-year.json'), 'utf8'));
  const names = Object.keys(golden);
  assert.strictEqual(names.length, 10, names.join(', '));
  // Every fixture that existed before the plan for next year, so none is left out of this check.
  assert.deepStrictEqual(names.slice().sort(), fs.readdirSync(FIXTURE_DIR).filter(f => /^format-\d+-.+\.json$/.test(f) && !/-expected(-[a-z0-9-]+)?\.json$/.test(f) && f !== 'format-1-next-year.json' && f !== 'format-1-plan-next-year.json' && f !== 'format-1-new-forms.json' && f !== 'format-1-plan-amounts.json' && f !== 'format-1-ny-flat.json').sort());
  for (const f of names) {
    const ui = loadPage(null, { storage: memoryStorage() }).ui, text = fs.readFileSync(path.join(FIXTURE_DIR, f), 'utf8'), want = golden[f];
    ui.applyImport(ui.planImport(text), {});
    const data = JSON.parse(text);
    assert.strictEqual(ui.exportText('all', data.exported), want.export, f + ': export bytes');
    for (const y of Object.keys(data.years).sort()) {
      ui.switchYear(Number(y));
      const run = ui.recalc(), parts = {};
      const re = /<!--part:([a-z0-9-]+)-->/g; let m, last = null, end = 0;
      while ((m = re.exec(run.html))) { if (last) parts[last] = run.html.slice(end, m.index); last = m[1]; end = re.lastIndex; }
      if (last) parts[last] = run.html.slice(end);
      const w = want.years[y];
      // Since the catch-up was removed (docs/spec.md 20.8.5) the page sends no pay stub and shows no catch-up: the recorded input less
      // those keys, the same values, no current-year plan, every other part unchanged, and the checks less the catch-up's own.
      assert.deepStrictEqual(plain(run.input), withoutStub(w.input), `${f} ${y}: input`);
      assert.deepStrictEqual(plain(run.result.values), w.values, `${f} ${y}: values`);
      assert.ok(!('withholdingPlan' in run.result), `${f} ${y}: no current-year plan`);
      assert.ok(!('w4-plan' in parts), `${f} ${y}: no catch-up part`);
      // 20.8.10 K2 folds the "All the numbers" table: the part is the recorded one once that fold's wrapper is taken off, nothing else.
      const unfold = h => { const head = '<details class="more-numbers" id="all-table" data-open-key="all-table"><summary>Show the table: every amount, tax by tax</summary>';
        const i = h.indexOf(head); if (i < 0) return h; const j = h.indexOf('</table></div></details>', i);
        return h.slice(0, i) + h.slice(i + head.length, j) + '</table></div>' + h.slice(j + '</table></div></details>'.length); };
      for (const id of Object.keys(w.html)) if (id !== 'w4-plan') assert.strictEqual(sha(id === 'all-numbers' ? unfold(parts[id] || '') : parts[id] || ''), w.html[id], `${f} ${y}: ${id} unchanged`);
      assert.deepStrictEqual(plain(run.checks.filter(c => c.source !== 'plan').map(c => [c.level, c.kind, c.field, c.text])), w.checks.filter(c => !isStubCheck(c)), `${f} ${y}: checks`);
    }
  }
});

// docs/spec.md 20.8.8 S28b (Plan tax 1): the tax column is the full breakdown's figure of the next-year return.
const PT_HOUSEHOLDS = {
  'joint, one paid above the extra Medicare line': [{ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '260,000', 's1-salary': '60,000', 'wh-fed': '48,000', 'wh-ny': '14,000', 'wh-nj': '900',
    's0-nx-paychecks': '26', 's1-nx-paychecks': '24' }, {}],
  'married filing separately, New York City': [{ 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '230,000', 's1-salary': '70,000', 'wh-fed': '45,000', 'wh-ny': '12,000', 'wh-nyc': '8,000',
    'sp-wh-fed': '7,000', 'sp-wh-ny': '3,500', 'sp-wh-nyc': '2,200', 's0-nx-paychecks': '26', 's1-nx-paychecks': '24' }, { status: 'separate', home: 'NYC' }],
  'single, Yonkers': [{ 's0-work': 'NY', 's0-salary': '90,000', 'wh-fed': '10,000', 'wh-ny': '4,500', 'wh-yonkers': '700', 's0-nx-paychecks': '26' }, { status: 'single', home: 'Yonkers' }]
};
test('plan tax 1: "Tax for 2027" is the next-year fed_total_tax and state keys, every row adds up, the big answer is the results\' sum, the note says why federal differs', () => {
  const cellsNum = t => Number(String(t).replace(/[^\d]/g, '')) * (/to pay/.test(t) ? 1 : /back/.test(t) ? -1 : 1);
  let sawMedicare = false;
  for (const [name, [fields, opts]] of Object.entries(PT_HOUSEHOLDS)) {
    // "current" mode with nothing copied, as these households were recorded (OS8); the tax column does not depend on the mode.
    const r = osAOpen(osACurrent(fields, opts).p), res = nxEngineRes(r), values = nxValuesOf(res);
    assert.ok(r.html.includes('id="nx-sum"'), name + ': a table');
    const cells = osACheckTable(r);
    for (const R of nxWant(r.plan, res)) {
      for (const x of R.taxes) {
        assert.strictEqual(cellsNum(cells[R.r + '.' + x.k + '.tax']), Math.round(values[R.r][NX_VALUE_KEY[x.k]]), name + ' ' + R.r + ' ' + x.k + ': the breakdown key');
        const direct = cells[R.r + '.' + x.k + '.direct'] ? cellsNum(cells[R.r + '.' + x.k + '.direct']) : 0;
        assert.strictEqual(cellsNum(cells[R.r + '.' + x.k + '.tax']) - cellsNum(cells[R.r + '.' + x.k + '.taken']) - direct, cellsNum(cells[R.r + '.' + x.k + '.after']), name + ': row adds up');
      }
      // OS4: no "Total" row; the big answer is the return's total, still the sum of the plan's balanceAfter.
      assert.strictEqual(R.after, R.taxes.reduce((a, x) => a + r.plan.returns[R.r][x.k].balanceAfter, 0));
      assert.strictEqual(R.taxes.reduce((a, x) => a + cellsNum(cells[R.r + '.' + x.k + '.after']), 0), R.after, name + ': the results add up to the big answer');
      assert.strictEqual(r.shown[opts.status === 'separate' ? 'result.' + R.r : 'result'], osAAbout(R.after), name + ': the big answer');
    }
    const medicare = values.reduce((a, v) => a + v.fed_addl_medicare_withheld, 0);
    const line = /Federal: the tax here is the full federal income tax, as in the full breakdown; taken out of pay includes about \$[\d,]+ of extra Medicare tax, which an employer must take out of pay above \$200,000\./;
    assert.strictEqual(line.test(r.moreText), medicare > 0, name + ': the note only with extra Medicare taken out: ' + r.moreText);
    if (medicare > 0) { sawMedicare = true; assert.ok(r.moreText.includes('about $' + medicare.toLocaleString('en-US') + ' of extra Medicare'), name); }
    // OS4: S28b's line moved from under the table to "Notes on this plan", once.
    assert.ok(!r.text.includes(NX_SUM_NOTE_2027), name + ': not under the table');
    assert.strictEqual(r.moreText.split(NX_SUM_NOTE_2027).length, 2, name + ': in the notes, once');
  }
  assert.ok(sawMedicare, 'some household has extra Medicare taken out');
  // Federal differs from the plan's own tax only by the extra Medicare taken out (20.6); the first household shows it.
  const r = osACurrent(...PT_HOUSEHOLDS['joint, one paid above the extra Medicare line']), v = nxValuesOf(nxEngineRes(r))[0];
  assert.ok(v.fed_addl_medicare_withheld > 0 && v.fed_total_tax - r.plan.returns[0].fed.tax === v.fed_addl_medicare_withheld);
});

console.log('Plan for next year: amounts besides pay (fake DOM)');
// docs/spec.md 20.8.9 with 20.8.11 OS3b (Preview 3): the amounts besides pay, each a tight box in view with its tag and note.
// A couple with every pre-tax amount, the 401(k) above the 2027 limit.
const NXA_COUPLE = Object.assign({}, NX_COUPLE, { 'donations': '4,000', 's0-k401': '30,000', 's0-healthfsa': '2,000', 's1-k401': '8,000', 's1-healthfsa': '1,500',
  's1-hsa': '3,000', 's1-age55': true, 'dcfsa-amount': '5,000', 'dcfsa-spouse': '1', 'childcare': '6,000', 'dep-u6': '1' });
// The plan the engine gives for the page's next-year input, and the input the page sends this year, for a page read.
const nxaEngine = r => plain(r.p.engine.computeTaxes(JSON.parse(JSON.stringify(r.nx.input))).nextYearPlan);
// OS3: a box, as the person leaves it: the text typed, then focus leaving it (an empty box or the default shows the default again).
const osALeave = (p, id, v) => { p.type(id, v); p.el('inputs').dispatch('focusout', p.el(id)); };
const OSA_AMOUNT_IDS = ['s0-nxa-k401', 's0-nxa-hfsa', 's0-nxa-hsa', 's1-nxa-k401', 's1-nxa-hfsa', 's1-nxa-hsa', 'nxa-don', 'nxa-dcfsa'];
test('amounts OS3b: the 401(k), health FSA and HSA in each person\'s column and donations and dependent care FSA under "Both of you", in view, each showing this year\'s entry (held to the 2027 limit only where the engine clamps it) with "max $<L>"', () => {
  const r = nextPage(NXA_COUPLE), p = r.p, next = panelHtml(p, 'next'), P1 = p.engine.PARAMS[2027];
  const at = id => { const i = next.indexOf(id); assert.ok(i >= 0, id); return i; };
  // OS2: per person pay, paychecks, the group line, then 401(k), health plans, health FSA, HSA; then "Both of you": donations, dependent care FSA.
  const order = ['id="s0-nx-pay-row"', 'id="s0-nx-paychecks-row"', 'id="s0-nx-grp"', 'id="s0-nxa-k401-row"', 'id="s0-nx-hpp-row"', 'id="s0-nxa-hfsa-row"', 'id="s0-nxa-hsa-row"',
    'id="s1-nx-col"', 'id="s1-nxa-hsa-row"', 'id="nx-both"', 'id="nxa-don-row"', 'id="nxa-dcfsa-row"', 'id="nx-result-panel"'];
  order.slice(1).forEach((id, n) => assert.ok(at(order[n]) < at(id), order[n] + ' before ' + id));
  // The closed fold "Other amounts that change in 2027" and every slider are gone (OS19).
  assert.ok(!/id="nx-amounts"|nxa-\w+-range|data-nxa-step|Other amounts that change/.test(next), 'no fold and no slider');
  // Each limit is PARAMS[2027]'s, by the engine's rule; the spouse is 55 or older and the coverage is family.
  // The 401(k) above the limit is used as entered, so it starts at 30,000 and OS3c's line says so under its row.
  const want = { 's0-nxa-k401': [30000, P1.limits.k401], 's1-nxa-k401': [8000, P1.limits.k401], 's0-nxa-hfsa': [2000, P1.healthFsaLimit],
    's1-nxa-hfsa': [1500, P1.healthFsaLimit], 'nxa-dcfsa': [5000, P1.fed.dcfsaLimit], 's0-nxa-hsa': [0, P1.hsa.family], 's1-nxa-hsa': [3000, P1.hsa.family + P1.hsa.catchUp] };
  assert.deepStrictEqual([P1.limits.k401, P1.healthFsaLimit, P1.fed.dcfsaLimit, P1.hsa.family + P1.hsa.catchUp], [25500, 3500, 7500, 10000]);
  for (const [id, [start, max]] of Object.entries(want)) {
    assert.strictEqual(p.el(id + '-row').hidden, false, id + ' shown');
    assert.strictEqual(p.el(id).value, start.toLocaleString('en-US'), id + ': shows this year\'s entry');
    assert.strictEqual(p.ui.nxBoxRaw(id), '', id + ': untouched');
    assert.strictEqual(p.el(id + '-note').textContent, 'max $' + max.toLocaleString('en-US'), id + ': the max');
    assert.strictEqual(p.el(id + '-tag').textContent, 'same as 2026', id);
    const over = id === 's0-nxa-k401' ? '$30,000 is above the usual 2027 limit of $25,500 and is used as entered.' : '';
    assert.deepStrictEqual([p.el(id + '-over').textContent, p.el(id + '-over').hidden], [over, !over], id + ': OS3c');
  }
  // Donations have no limit: no note, no line; the page's only hints are gone (A5's donations hint, OS3).
  assert.deepStrictEqual([p.el('nxa-don').value, p.el('nxa-don-note').textContent, p.el('nxa-don-over').hidden, p.el('nxa-don-tag').textContent], ['4,000', '', true, 'same as 2026']);
  assert.ok(!next.includes('id="nxa-don-hint"'));
  // Untouched, the next-year input carries this year's amounts, the 401(k) above the limit included.
  const X = plain(r.run.input), x = plain(r.nx.input);
  assert.deepStrictEqual([x.donations, x.dcfsa, x.spouses.map(s => [s.k401, s.healthFsa, s.hsa])],
    [4000, { amount: 5000, spouse: 1 }, [[30000, 2000, 0], [8000, 1500, 3000]]]);
  assert.strictEqual(X.spouses[0].k401, 30000, 'this year as entered');
  // Shown only where the entry applies: a spouse who does not work has none; the dependent care FSA shows with donations (OS3d).
  p.type('s1-work', 'none');
  for (const id of ['s1-nxa-k401', 's1-nxa-hfsa', 's1-nxa-hsa']) assert.strictEqual(p.el(id + '-row').hidden, true, id + ' hidden');
  assert.deepStrictEqual([p.el('s1-nx-col').hidden, p.el('s0-nxa-k401-row').hidden, p.el('nxa-don-row').hidden, p.el('nxa-dcfsa-row').hidden], [true, false, false, false]);
  assert.deepStrictEqual(plain(p.ui.w4NextNow().input).dcfsa, { amount: 5000, spouse: 1 }, 'its person not in the plan, untouched: copied as X sends it');
  p.type('dcfsa-spouse', '0');
  assert.strictEqual(p.el('nxa-dcfsa-row').hidden, false);
  // Self-only coverage: the self-only limit, plus the catch-up at 55.
  p.type('s1-work', 'NJ'); p.type('hsa-coverage', 'self');
  assert.strictEqual(p.el('s1-nxa-hsa-note').textContent, 'max $' + (P1.hsa.selfOnly + P1.hsa.catchUp).toLocaleString('en-US'));
  assert.strictEqual(p.el('s0-nxa-hsa-note').textContent, 'max $' + P1.hsa.selfOnly.toLocaleString('en-US'));
  // Nobody working: no amounts and no "Both of you".
  p.type('s0-work', 'none'); p.type('s1-work', 'none');
  assert.deepStrictEqual([p.el('nx-both').hidden, p.el('nxa-don-row').hidden, p.el('nx-ask').hidden], [true, true, true]);
});
// docs/spec.md 20.8.11 OS3d, NP22 (One-screen plan 24): the dependent care FSA box shows whenever donations do. The owner's report:
// "its missing dependent care fsa" with "You" not working, "Whose paycheck it comes from" left at its default "You", the spouse working.
const DC_JOINT = { 's0-work': 'none', 's1-work': 'NY', 's1-salary': '90,000', 'wh-fed': '9,000', 'wh-ny': '4,000', 'donations': '1,000', 's1-nx-paychecks': '24' };
const dcShown = p => ({ row: p.el('nxa-dcfsa-row').hidden, don: p.el('nxa-don-row').hidden, value: p.el('nxa-dcfsa').value, tag: p.el('nxa-dcfsa-tag').textContent, note: p.el('nxa-dcfsa-note').textContent });
test('NP22 (OS3d): the dependent care FSA box shows when this year\'s FSA person does not work and the other does; untouched it is copied as X sends it, a typed amount goes on the working person', () => {
  const r = nextPage(DC_JOINT), p = r.p, P1 = p.engine.PARAMS[2027], max = 'max $' + P1.fed.dcfsaLimit.toLocaleString('en-US');
  assert.strictEqual(p.el('dcfsa-spouse').value, '0', 'the default "You", never picked');
  assert.deepStrictEqual(dcShown(p), { row: false, don: false, value: '0', tag: 'same as 2026', note: max }, 'shown beside donations (hidden before OS3d)');
  const X = plain(r.run.input);
  assert.deepStrictEqual([X.dcfsa, plain(r.nx.input).dcfsa], [{ amount: 0, spouse: 0 }, { amount: 0, spouse: 0 }], 'untouched: as X sends it');
  // A typed amount moves to the working person in X' only; this year's entries and X stay.
  p.type('nxa-dcfsa', '3,000');
  assert.deepStrictEqual(plain(p.ui.w4NextNow().input).dcfsa, { amount: 3000, spouse: 1 });
  assert.deepStrictEqual([p.el('dcfsa-spouse').value, p.el('dcfsa-amount').value, plain(p.recalc().input).dcfsa], ['0', '', { amount: 0, spouse: 0 }]);
  assert.strictEqual(p.el('nxa-dcfsa-tag').textContent, 'new');
  assert.deepStrictEqual(plain(nxaEngine({ p, nx: p.ui.w4NextNow() })), plain(p.ui.w4NextNow().plan), 'the plan is the engine\'s for that input');
  // Above the max: held to PARAMS[2027]'s limit, on the working person, with OS3c's line.
  p.type('nxa-dcfsa', '9,000');
  assert.deepStrictEqual(plain(p.ui.w4NextNow().input).dcfsa, { amount: P1.fed.dcfsaLimit, spouse: 1 });
  assert.strictEqual(p.el('nxa-dcfsa-over').textContent, 'Up to $7,500 in 2027, so $7,500 is used.');
  // Typing the default back, or emptying the box and leaving it, returns to the copy.
  p.type('nxa-dcfsa', '0');
  assert.deepStrictEqual(plain(p.ui.w4NextNow().input).dcfsa, { amount: 0, spouse: 0 });
  osALeave(p, 'nxa-dcfsa', '');
  assert.deepStrictEqual([p.el('nxa-dcfsa').value, plain(p.ui.w4NextNow().input).dcfsa], ['0', { amount: 0, spouse: 0 }]);
  // Both working: the FSA stays on this year's person, typed or not.
  p.type('s0-work', 'NJ'); p.type('s0-salary', '50,000'); p.type('s0-nx-paychecks', '26'); p.type('nxa-dcfsa', '4,000');
  assert.deepStrictEqual(plain(p.ui.w4NextNow().input).dcfsa, { amount: 4000, spouse: 0 });
  // Nobody working: no box, as donations.
  p.type('s0-work', 'none'); p.type('s1-work', 'none');
  assert.deepStrictEqual([p.el('nxa-dcfsa-row').hidden, p.el('nxa-don-row').hidden], [true, true]);
});
test('NP22 (OS3d): this year\'s FSA picked on the person who does not work: the box shows this year\'s amount held to the limit, the copy is unchanged, and priorPreTax keeps it on that person', () => {
  // You work in New York on a fixed percent; the FSA runs through your spouse, who does not work (this year a page problem already).
  const r = nextPage({ 's0-work': 'NY', 's0-salary': '120,000', 's0-k401': '10,000', 's1-work': 'none', 'wh-fed': '15,000', 'wh-ny': '6,000', 's0-nx-paychecks': '26',
    's0-nx-flat': true, 'dcfsa-amount': '8,000', 'dcfsa-spouse': '1', 'childcare': '9,000', 'dep-u6': '1' }, { year: 2025 }), p = r.p, P1 = p.engine.PARAMS[2026];
  assert.ok(r.run.checks.some(c => c.kind === 'pretax' && c.field === 's1-k401'), 'this year: deductions above the salary on the spouse');
  assert.deepStrictEqual(dcShown(p), { row: false, don: false, value: '7,500', tag: 'same as 2025', note: 'max $' + P1.fed.dcfsaLimit.toLocaleString('en-US') });
  // Untouched: exactly the copy (8,000 on the spouse, not held to the limit), as before OS3d.
  assert.deepStrictEqual(plain(r.nx.input).dcfsa, { amount: 8000, spouse: 1 });
  assert.strictEqual(r.nx.input.spouses[0].nextYear.nyFlat.priorPreTax, 10000, 'priorPreTax: the FSA stays on this year\'s person');
  p.type('nxa-dcfsa', '6,000');
  const x = plain(p.ui.w4NextNow().input);
  assert.deepStrictEqual([x.dcfsa, x.spouses[0].nextYear.nyFlat.priorPreTax], [{ amount: 6000, spouse: 0 }, 10000]);
  // The engine on that input: the FSA on the working person is excluded (a child under 13, childcare above it), no pre-tax warning.
  const res = p.engine.computeTaxes(JSON.parse(JSON.stringify(x)));
  assert.ok(!res.warnings.some(w => /pre-tax amounts exceed salary/.test(w)), res.warnings.join(' | '));
});
test('NP22 (OS3d): married filing separately, single and head of household', () => {
  // Separate: the typed FSA goes on the working person's return.
  const s = nextPage(Object.assign({}, DC_JOINT, { 'sp-wh-fed': '0', 'sp-wh-ny': '0' }), { status: 'separate', home: 'NY' }), sp = s.p;
  assert.deepStrictEqual([sp.el('nxa-dcfsa-row').hidden, plain(s.nx.input).dcfsa], [false, { amount: 0, spouse: 0 }]);
  sp.type('nxa-dcfsa', '2,000');
  assert.deepStrictEqual(plain(sp.ui.w4NextNow().input).dcfsa, { amount: 2000, spouse: 1 });
  const plan = sp.ui.w4NextNow().plan;
  assert.ok(plan && Array.isArray(plan.returns) && plan.returns.length === 2, 'a plan per return');
  // Single and head of household: shown whenever the person works, and dcfsa.spouse stays 0 (even if a 1 was saved for a couple).
  for (const status of ['single', 'hoh']) {
    const r = nextPage(Object.assign({}, NX_SINGLE, { 'dcfsa-spouse': '1' }), { status, home: 'NY' }), p = r.p;
    assert.deepStrictEqual([p.el('nxa-dcfsa-row').hidden, plain(r.nx.input).dcfsa], [false, { amount: 0, spouse: 0 }], status);
    p.type('nxa-dcfsa', '1,500');
    assert.deepStrictEqual(plain(p.ui.w4NextNow().input).dcfsa, { amount: 1500, spouse: 0 }, status);
    p.type('s0-work', 'none');
    assert.deepStrictEqual([p.el('nxa-dcfsa-row').hidden, p.el('nxa-don-row').hidden], [true, true], status + ': not working, no plan rows');
  }
});
// The next-year input of every saved household in the export fixtures, recorded before OS3d (sha-256 of its JSON): untouched, nothing moves.
test('NP22 (OS3d): the next-year input of every export fixture, every year, is byte-identical to before One-screen plan 24', () => {
  const crypto = require('crypto'), sha = s => crypto.createHash('sha256').update(s).digest('hex');
  const file = path.join(__dirname, 'ui-fixtures', 'next-input-before-dcfsa-box.json'), got = {};
  for (const f of fs.readdirSync(FIXTURE_DIR).filter(f => /^format-\d+-.+\.json$/.test(f) && !/-expected(-[a-z0-9-]+)?\.json$/.test(f)).sort()) {
    const ui = loadPage(null, { storage: memoryStorage() }).ui, text = fs.readFileSync(path.join(FIXTURE_DIR, f), 'utf8');
    ui.applyImport(ui.planImport(text), {});
    for (const y of Object.keys(JSON.parse(text).years).sort()) {
      ui.switchYear(Number(y)); ui.recalc();
      const nx = ui.w4NextNow();
      got[f + ' ' + y] = nx && nx.input ? sha(JSON.stringify(nx.input)) : null;
    }
  }
  if (process.env.RECORD_NEXT_INPUT) fs.writeFileSync(file, JSON.stringify(got, null, 1) + '\n');
  const want = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.ok(Object.keys(want).length >= 20, 'every fixture year recorded');
  assert.deepStrictEqual(got, want);
});
test('amounts 20.8.9: untouched, the next-year input is the copy of every entry, a 401(k) and a health FSA above the 2027 limit included', () => {
  // 401(k) with the age-50 catch-up and a health FSA above the limit: the engine uses both as entered, so the plan must too.
  const r = nextPage(Object.assign({}, NXA_COUPLE, { 's0-k401': '31,000', 's1-healthfsa': '4,200' })), p = r.p, P1 = p.engine.PARAMS[2027];
  const X = plain(r.run.input), x = plain(r.nx.input);
  assert.ok(X.spouses[0].k401 > P1.limits.k401 && X.spouses[1].healthFsa > P1.healthFsaLimit, 'both entries above the 2027 limits');
  assert.deepStrictEqual([x.donations, x.dcfsa, x.spouses.map(s => [s.k401, s.healthFsa, s.hsa])],
    [X.donations, X.dcfsa, X.spouses.map(s => [s.k401, s.healthFsa, s.hsa])], 'every amount equals this year\'s entry');
  // The input without rule I9 (the page before the amounts) is the same object: rule I9 changes nothing until a box is changed.
  const before = JSON.parse(JSON.stringify(x));
  before.donations = X.donations; before.dcfsa = X.dcfsa;
  X.spouses.forEach((s, i) => { before.spouses[i].k401 = s.k401; before.spouses[i].healthFsa = s.healthFsa; before.spouses[i].hsa = s.hsa; before.spouses[i].healthPremiums = s.healthPremiums; });
  assert.deepStrictEqual(x, before);
  assert.deepStrictEqual(plain(r.nx.plan), nxaEngine(r), 'the plan is the engine\'s for that input');
  // OS3a: nothing counted as changed, so every tag reads the same.
  assert.deepStrictEqual(OSA_AMOUNT_IDS.map(id => p.el(id + '-tag').textContent), OSA_AMOUNT_IDS.map(() => 'same as 2026'), 'nothing counted as changed');
  assert.strictEqual(p.el('s1-nxa-hfsa-over').textContent, '$4,200 is above the usual 2027 limit of $3,500 and is used as entered.');
});
test('amounts OS3b and OS3c: a box holds any amount; the 401(k) and health FSA are used as entered at any amount, the clamped amounts stay at the limit, and the line under the row says which', () => {
  const r = nextPage(Object.assign({}, NXA_COUPLE, { 's0-k401': '31,033', 's1-healthfsa': '4,200', 'dcfsa-amount': '9,000' })), p = r.p, P1 = p.engine.PARAMS[2027];
  // The note is always the 2027 limit (OS3b); the default is this year's entry, held to the limit only for the dependent care FSA.
  assert.deepStrictEqual(['s0-nxa-k401', 's1-nxa-k401', 's0-nxa-hfsa', 's1-nxa-hfsa', 'nxa-dcfsa'].map(id => [p.el(id).value, p.el(id + '-note').textContent]),
    [['31,033', 'max $25,500'], ['8,000', 'max $25,500'], ['2,000', 'max $3,500'], ['4,200', 'max $3,500'], ['7,500', 'max $7,500']]);
  // The dependent care FSA is clamped by the engine: it starts at the limit, as before, with no line.
  assert.strictEqual(r.nx.input.dcfsa.amount, P1.fed.dcfsaLimit);
  assert.deepStrictEqual([p.el('nxa-dcfsa-tag').textContent, p.el('nxa-dcfsa-over').hidden], ['same as 2026', true]);
  assert.strictEqual(r.nx.input.spouses[0].k401, 31033);
  // Typed below the limit: used, no line; back to this year's entry: the default, nothing kept.
  p.type('s0-nxa-k401', '20,000');
  assert.deepStrictEqual([p.ui.w4NextNow().input.spouses[0].k401, p.el('s0-nxa-k401-over').hidden, p.el('s0-nxa-k401-tag').textContent], [20000, true, '-35.6%']);
  osALeave(p, 's0-nxa-k401', '31,033');
  assert.deepStrictEqual([p.el('s0-nxa-k401').value, p.ui.nxBoxRaw('s0-nxa-k401')], ['31,033', ''], 'the default again');
  // Typed above this year's entry: still used as entered (no top without a slider, OS3c), and the line says so.
  p.type('s0-nxa-k401', '40,000');
  assert.strictEqual(p.ui.w4NextNow().input.spouses[0].k401, 40000);
  assert.strictEqual(p.el('s0-nxa-k401-over').textContent, '$40,000 is above the usual 2027 limit of $25,500 and is used as entered.');
  assert.strictEqual(p.el('s0-nxa-k401-note').textContent, 'max $25,500', 'the note stays');
  // Typed between the limit and the end: used as typed.
  p.type('s0-nxa-k401', '28,000');
  assert.strictEqual(p.ui.w4NextNow().input.spouses[0].k401, 28000);
  assert.strictEqual(p.el('s0-nxa-k401-over').textContent, '$28,000 is above the usual 2027 limit of $25,500 and is used as entered.');
  // The dependent care FSA typed above the limit: held to it, OS3c's line for a clamped amount.
  p.type('nxa-dcfsa', '9,500');
  assert.deepStrictEqual([p.ui.w4NextNow().input.dcfsa.amount, p.el('nxa-dcfsa-over').textContent, p.el('nxa-dcfsa-over').hidden], [7500, 'Up to $7,500 in 2027, so $7,500 is used.', false]);
});
test('amounts OS3 and OS3a: the donations box changes only the next-year input, its tag follows it, and the plan follows it live', () => {
  // "current" mode (OS8) so the routine does not rewrite the forms and only the donations move in X'.
  const r = osACurrent(NXA_COUPLE), p = r.p, base = plain(r.nx.plan), baseRun = plain(r.run);
  assert.ok(r.html.includes('id="nx-sum"'), 'an answer to watch');
  p.type('nxa-don', '9,000');
  const a = nextRead(p);
  assert.strictEqual(p.el('nxa-don').value, '9,000');
  assert.strictEqual(p.el('nxa-don-tag').textContent, '+125.0%');
  assert.strictEqual(a.nx.input.donations, 9000);
  const xa = plain(a.nx.input), xb = plain(r.nx.input); xb.donations = 9000;
  assert.deepStrictEqual(xa, xb, 'only donations changed in the next-year input');
  assert.deepStrictEqual(plain(a.run.input), baseRun.input, 'this year\'s input unchanged');
  assert.deepStrictEqual(plain(a.run.result.values), baseRun.result.values, 'this year\'s result unchanged');
  assert.deepStrictEqual(plain(a.plan), nxaEngine(a), 'the plan is the engine\'s for that input');
  // Enough to itemize in 2027: the plan and the result on screen move.
  p.type('nxa-don', '60,000');
  const big = nextRead(p);
  assert.strictEqual(big.nx.input.donations, 60000);
  assert.deepStrictEqual(plain(big.plan), nxaEngine(big));
  assert.notDeepStrictEqual(plain(big.plan), base, 'the plan moved');
  assert.ok(big.html !== r.html, 'the result on screen moved');
  // A typed amount with cents is kept; typing this year's amount and leaving the box shows the default and keeps nothing.
  p.type('nxa-don', '7,250.50');
  assert.strictEqual(p.ui.w4NextNow().input.donations, 7250.5);
  assert.strictEqual(p.el('nxa-don-tag').textContent, '+81.3%');
  osALeave(p, 'nxa-don', '4,000');
  assert.deepStrictEqual([p.el('nxa-don').value, p.ui.nxBoxRaw('nxa-don'), p.el('nxa-don-tag').textContent], ['4,000', '', 'same as 2026'], 'this year\'s amount: the default');
  assert.deepStrictEqual(plain(p.ui.w4NextNow().plan), base, 'back to the plan with this year\'s donations');
  // Emptied by the person: the default again.
  osALeave(p, 'nxa-don', '');
  assert.strictEqual(p.el('nxa-don').value, '4,000');
  // Any amount, no limit (A2).
  p.type('nxa-don', '30,000'); p.recalc();
  assert.strictEqual(p.ui.w4NextNow().input.donations, 30000, 'donations have no limit');
  assert.deepStrictEqual([p.el('nxa-don-note').textContent, p.el('nxa-don-over').hidden], ['', true]);
  // Not an amount: the usual check on the box, and this year's amount is used.
  p.type('nxa-don', 'lots');
  const bad = p.recalc();
  assert.ok(bad.checks.some(c => c.field === 'nxa-don' && c.kind === 'bad-entry' && c.text === 'This is not an amount. Enter a number like 12,500.'), JSON.stringify(bad.checks));
  assert.strictEqual(p.ui.w4NextNow().input.donations, 4000);
  assert.strictEqual(p.el('nxa-don-tag').textContent, 'same as 2026');
});
test('amounts OS3b: the pre-tax boxes change only their own next-year amount, are held to the 2027 limit only where the engine clamps it, and each change shows on its own tag', () => {
  // "current" mode (OS8) so the routine does not rewrite the forms and only the amount typed moves in X'.
  const r = osACurrent(NXA_COUPLE), p = r.p, baseRun = plain(r.run);
  // The health FSA raised to the 2027 limit.
  p.type('s0-nxa-hfsa', '3,500');
  let a = nextRead(p);
  assert.strictEqual(p.el('s0-nxa-hfsa-tag').textContent, '+75.0%');
  const want = plain(r.nx.input); want.spouses[0].healthFsa = 3500;
  assert.deepStrictEqual(plain(a.nx.input), want, 'only the health FSA changed');
  assert.deepStrictEqual(plain(a.plan), nxaEngine(a));
  assert.deepStrictEqual(OSA_AMOUNT_IDS.filter(id => p.el(id + '-tag').textContent !== 'same as 2026'), ['s0-nxa-hfsa'], 'one changed');
  // A typed amount above the limit is kept in the box and used as entered (section 3 only warns for the health FSA), and the line says so.
  p.type('s0-nxa-hfsa', '9,999');
  a = nextRead(p);
  assert.strictEqual(a.nx.input.spouses[0].healthFsa, 9999, 'used as entered');
  assert.strictEqual(p.el('s0-nxa-hfsa').value, '9,999');
  assert.deepStrictEqual([p.el('s0-nxa-hfsa-over').textContent, p.el('s0-nxa-hfsa-over').hidden], ['$9,999 is above the usual 2027 limit of $3,500 and is used as entered.', false], 'OS3c');
  assert.deepStrictEqual(plain(a.plan), nxaEngine(a));
  // The HSA above its max: held to it (the engine clamps it).
  p.type('s1-nxa-hsa', '12,000');
  assert.deepStrictEqual([p.ui.w4NextNow().input.spouses[1].hsa, p.el('s1-nxa-hsa-over').textContent], [10000, 'Up to $10,000 in 2027, so $10,000 is used.']);
  // The 401(k) of your spouse raised, the dependent care FSA and the HSA moved: each only its own key, each tagged.
  p.type('s1-nxa-k401', '12,000'); p.type('nxa-dcfsa', '7,500'); p.type('s1-nxa-hsa', '3,050');
  a = nextRead(p);
  assert.deepStrictEqual(plain([a.nx.input.spouses[1].k401, a.nx.input.dcfsa, a.nx.input.spouses[1].hsa]), [12000, { amount: 7500, spouse: 1 }, 3050]);
  assert.deepStrictEqual(OSA_AMOUNT_IDS.filter(id => p.el(id + '-tag').textContent !== 'same as 2026'), ['s0-nxa-hfsa', 's1-nxa-k401', 's1-nxa-hsa', 'nxa-dcfsa'], 'four changed');
  assert.deepStrictEqual([p.el('s1-nxa-k401-tag').textContent, p.el('nxa-dcfsa-tag').textContent, p.el('s1-nxa-hsa-tag').textContent], ['+50.0%', '+50.0%', '+1.7%']);
  assert.deepStrictEqual(plain(a.plan), nxaEngine(a));
  assert.deepStrictEqual(plain(a.run.input), baseRun.input, 'this year\'s input unchanged');
  assert.deepStrictEqual(plain(a.run.result.values), baseRun.result.values, 'this year\'s result unchanged');
  // Back to the start: the default again.
  osALeave(p, 'nxa-dcfsa', '5,000');
  assert.deepStrictEqual([p.el('nxa-dcfsa').value, p.ui.nxBoxRaw('nxa-dcfsa')], ['5,000', '']);
  // A problem on a box in view: the check under that box; no fold opens and the attention line does not repeat it (OS11).
  p.type('s1-nxa-k401', 'abc');
  const run = p.recalc();
  assert.ok(run.checks.some(c => c.field === 's1-nxa-k401' && c.kind === 'bad-entry'));
  assert.deepStrictEqual(['nx-details', 'nx-more', 'nx-forms'].map(id => p.el(id).open), [false, false, false]);
  assert.ok(!/s1-nxa-k401/.test(p.el('nx-attn').innerHTML), 'in view: not in the attention line');
});
test('amounts 20.8.9: the routine that works out the forms by itself (OS8) and the big answer use the amounts', () => {
  const fields = Object.assign({}, NXA_COUPLE, { 's0-nx-other': 'no' });
  const before = nextPage(fields), plainPage = before.p;
  assert.strictEqual(plainPage.ui.nxMode(), 'auto');
  const r = nextPage(fields), p = r.p;
  p.type('s0-nxa-k401', '10,000'); p.type('nxa-don', '12,000');
  const a = nextRead(p);
  // Less 401(k) next year: more federal tax, so the forms the routine writes take more out than without the change.
  assert.ok(Number(p.el('s0-nx-w4-step4c').value.replace(/,/g, '') || 0) + Number(p.el('s1-nx-w4-step4c').value.replace(/,/g, '') || 0) >
    Number(plainPage.el('s0-nx-w4-step4c').value.replace(/,/g, '') || 0) + Number(plainPage.el('s1-nx-w4-step4c').value.replace(/,/g, '') || 0),
    [p.el('s0-nx-w4-step4c').value, plainPage.el('s0-nx-w4-step4c').value].join(' vs '));
  assert.notDeepStrictEqual(plain(a.plan), plain(before.plan));
  assert.strictEqual(a.nx.input.spouses[0].k401, 10000);
  assert.strictEqual(a.nx.input.donations, 12000);
  assert.deepStrictEqual(plain(a.plan), nxaEngine(a));
  // OS4: the big answer is the sum of balanceAfter.
  const total = a.plan.returns.reduce((n, rr) => n + ['fed', 'ny', 'nyc', 'yonkers', 'nj'].reduce((m, k) => m + (rr[k] ? rr[k].balanceAfter : 0), 0), 0);
  assert.strictEqual(a.shown.result, osAAbout(total), a.text.slice(0, 200));
});
test('amounts 20.8.9: saved per year, kept after a reload, exported, imported back; old saved data and old files start at this year\'s amounts', () => {
  const storage = memoryStorage();
  const r = nextPage(NXA_COUPLE, { storage }), p = r.p;
  p.type('nxa-don', '6,000'); p.type('s0-nxa-k401', '20,000'); p.type('s1-nxa-hfsa', '2,500'); p.type('nxa-dcfsa', '7,500'); p.type('s1-nxa-hsa', '4,000');
  p.ui.saveState();
  const x = plain(p.ui.w4NextNow().input);
  const saved = JSON.parse(storage.getItem('nj-ny-tax-calculator')).years['2026'];
  assert.deepStrictEqual(['nxa-don', 's0-nxa-k401', 's1-nxa-hfsa', 'nxa-dcfsa', 's1-nxa-hsa'].map(id => saved[id]), ['6,000', '20,000', '2,500', '7,500', '4,000']);
  const q = loadPage(null, { storage });
  q.recalc();
  assert.deepStrictEqual(plain(q.ui.w4NextNow().input), x, 'after a reload');
  assert.strictEqual(q.el('s0-nxa-k401').value, '20,000');
  const file = JSON.parse(p.ui.exportText(2026, '2026-12-16')).years['2026'];
  assert.strictEqual(file.nextYear.donations, 6000);
  assert.deepStrictEqual(file.nextYear.dcfsa, { amount: 7500 });
  assert.deepStrictEqual([file.you.nextYear.k401, file.spouse.nextYear.healthFsa, file.spouse.nextYear.hsa], [20000, 2500, 4000]);
  assert.ok(!('healthFsa' in file.you.nextYear) && !('k401' in file.spouse.nextYear), 'blank: not written');
  const t = loadPage(null, { storage: memoryStorage() }), text = p.ui.exportText(2026, '2026-12-16'), plan = t.ui.planImport(text);
  assert.deepStrictEqual([plan.error, plain(plan.notes)], [undefined, []]);
  t.ui.applyImport(plan, {}); t.ui.switchYear(2026); t.recalc();
  assert.deepStrictEqual(plain(t.ui.w4NextNow().input), x, 'imported back to the same next-year input');
  assert.strictEqual(t.ui.exportText(2026, '2026-12-16'), text, 'same bytes again');
  // Old saved data and an old file (none of these boxes): every amount starts at this year's, the 401(k) above the limit included.
  const old = loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify({ version: 3, year: 2026, tab: 'next', open: {}, results: {},
    years: { 2026: Object.fromEntries(Object.entries(NXA_COUPLE).map(([k, v]) => [k, v === true ? 'true' : v])) } }) }) });
  old.recalc();
  const ox = plain(old.ui.w4NextNow().input);
  assert.deepStrictEqual([ox.donations, ox.dcfsa.amount, ox.spouses[0].k401, ox.spouses[1].hsa], [4000, 5000, 30000, 3000]);
  assert.ok(!('nextYear' in JSON.parse(old.ui.exportText(2026, '2026-12-16')).years['2026']), 'nothing written');
});
test('fixtures: format-1-plan-amounts.json uses every amount of 20.8.9 and gives the recorded plan', () => {
  const used = new Set();
  const walk = (o, prefix) => { for (const [k, v] of Object.entries(o)) { const n = prefix ? prefix + '.' + k : k; if (v && typeof v === 'object') walk(v, n); else used.add(n); } };
  for (const y of Object.values(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'format-1-plan-amounts.json'), 'utf8')).years)) walk(y, '');
  const fields = plain(loadPage().ui.FILE_FIELDS), all = fields.map(f => f.path);
  const HPP = ['you.nextYear.healthPerPaycheck', 'spouse.nextYear.healthPerPaycheck'], paths = all.filter(n => !/\.nyFlat\./.test(n) && !HPP.includes(n));
  // Only the fixed-percent fields (22.8 P11, its own fixture) and then the health plans figure per paycheck (20.8.11 OS3b) come after them.
  assert.deepStrictEqual(paths.slice(-NXA_PATHS.length), NXA_PATHS, 'added last before the fixed-percent fields, in this order');
  assert.deepStrictEqual(all.slice(paths.length, -HPP.length), all.filter(n => /\.nyFlat\./.test(n)), 'the fixed-percent fields come after them');
  // OS3b: two money fields, the typed figure per paycheck from the health plans box, added last; nothing renamed or removed.
  assert.deepStrictEqual(fields.slice(-HPP.length).map(f => [f.path, f.type]), [[HPP[0], 'money'], [HPP[1], 'money']]);
  // The spouse's HSA is the same field as yours under spouse.; the fixture's couple has health FSAs, so its HSA is on the single filer.
  for (const n of NXA_PATHS) assert.ok(used.has(n) || used.has(n.replace(/^spouse\./, 'you.')), 'fixture uses ' + n);
});

console.log('New forms worked out by the page (fake DOM)');
// docs/spec.md section 21: the "Work it out for me" button, the forms mode, and the result in "new" mode.
const NF_PRESS = p => p.el('inputs').dispatch('click', { closest: sel => (sel === '[data-nx-go]' ? {} : null) });
const NF_CLEAR = p => p.el('inputs').dispatch('click', { closest: sel => (sel === '[data-nx-clear]' ? {} : null) });
// A modal dialog the fake DOM can open and close.
function nfDialog(p) { const d = p.el('nx-replace-dialog'); d.showModal = () => { d.open = true; }; d.close = () => { d.open = false; }; return d; }
const NF_FILL = ['w4-status', 'w4-step2', 'w4-step3', 'w4-step4a', 'w4-step4b', 'w4-step4c', 'it-status', 'it-line1', 'it-line2', 'it-line3', 'it-line4', 'it-line5',
  'nj-box', 'nj-rate', 'nj-line4', 'nj-line5'];
const nfBoxes = (p, i) => Object.fromEntries(p.ui.NX_IDS.filter(id => id.startsWith('s' + i + '-nx-')).map(id => [id.slice(6), p.el(id).value]));
// Case N1 (docs/spec.md 21.11): single, New Jersey home, New York job, salary 48,000, interest 4,000; 12 paychecks; New Jersey not taken out.
const NF_N1 = { 's0-work': 'NY', 's0-salary': '48,000', 'interest': '4,000', 'wh-fed': '3,600', 'wh-ny': '1,900', 'wh-nj': '0', 's0-nx-paychecks': '12', 's0-nx-other': 'no' };
// Case N2: single, New Jersey home and job, raise from 78,000 to 91,000, 26 paychecks.
const NF_N2 = { 's0-work': 'NJ', 's0-salary': '78,000', 'wh-fed': '6,500', 'wh-nj': '2,080', 's0-nx-pay': '91,000', 's0-nx-paychecks': '26' };
// The default household: joint, New Jersey home, one New York job and one New Jersey job.
const NF_COUPLE = Object.assign({}, NX_COUPLE, { 's0-nx-other': 'no' });
// docs/spec.md 20.8.11 OS8: the forms choice under "Advanced" ("Worked out by the page" / "Copy my current forms") replaces the button
// and "Clear"; the attention line's "Work them out again" (OS11 (b)) runs the routine from "new" mode.
function osBHow(p, v) { const t = p.el('nx-how-' + v); Object.assign(t, { name: 'nx-how', value: v, type: 'radio', checked: true }); p.el('inputs').dispatch('change', t); }
const osBAuto = p => osBHow(p, 'auto');
const osBCopy = p => osBHow(p, 'current');
const osBRedo = p => p.el('inputs').dispatch('click', { closest: sel => (sel === '[data-nx-redo]' ? {} : null) });
// OS6: a two- or three-answer control in the payroll list (s<i>-pp-itst-<v>, s<i>-pp-oq-<v>).
function osBPick(p, id) { const t = p.el(id); Object.assign(t, { name: id.replace(/-[a-zA-Z]+$/, ''), value: id.split('-').pop(), type: 'radio', checked: true }); p.el('inputs').dispatch('change', t); }
// OS12: what sits inside "Details" and "Advanced" is written only while both are open.
function osBAdv(p) { p.el('nx-details').open = true; p.el('nx-more').open = true; return nextRead(p); }
const osBEvery = (p, r) => r.words(p.el('nx-every-box').innerHTML);
// OS5 to OS7: one person's payroll groups as shown, by group: [label, value, box id].
const OSB_GROUPS = ['fed', 'ny', 'nyc', 'yk', 'nj', 'oth'];
function osBPay(p, i) {
  const out = {};
  if (p.el('s' + i + '-pp-block').hidden) return out;
  for (const g of OSB_GROUPS) {
    if (p.el('s' + i + '-pp-' + g).hidden) continue;
    out[g] = [...p.el('s' + i + '-pp-' + g + '-rows').innerHTML.matchAll(/<div(?: data-nx-pp="([^"]*)")?><dt>([^<]*)<\/dt><dd>([^<]*)<\/dd><\/div>/g)].map(m => [unescape(m[2]), unescape(m[3]), m[1] || '']);
  }
  return out;
}
const osBPayText = (p, i) => Object.entries(osBPay(p, i)).map(([g, rows]) => g + ': ' + rows.map(x => x[0] + ' ' + x[1]).join(', ')).join(' | ');
const osBPayValue = (p, id) => { const i = Number(id[1]); for (const rows of Object.values(osBPay(p, i))) for (const x of rows) if (x[2] === id) return x[1]; return null; };
// OS4: the big answer's label and amount(s), worked from the plan; `wait` lists the taxes OS9a leaves out ("<r>.<k>").
const osBAmount = v => (v === 0 ? 'about even' : v < 0 ? 'about ' + nxMoney(v) + ' back' : 'about ' + nxMoney(v) + ' to pay');
const osBRets = (plan, wait = []) => nxWant(plan).map(R => { const t = R.taxes.filter(x => !wait.includes(R.r + '.' + x.k)); return Object.assign({}, R, { after: t.reduce((a, x) => a + x.after, 0), direct: t.reduce((a, x) => a + x.direct, 0) }); });
function osBBigWant(plan, x, wait = [], Y1 = 2027) {
  const rets = osBRets(plan, wait), sep = x.filingStatus === 'separate';
  return 'When you ' + (sep ? 'each ' : '') + 'file for ' + Y1 + ' in ' + (Y1 + 1) + ' ' +
    (sep ? rets.map(R => (R.r === 0 ? 'Your return: ' : 'Your spouse\'s return: ') + osBAmount(R.after)).join(' ') : osBAmount(rets[0].after));
}
// OS4: S27's sentence, moved first under "Notes on this plan".
function osBSentenceWant(plan, Y1 = 2027) {
  const names = test => joinNames(NX_TAX_ORDER.filter(k => plan.returns.some(rp => rp[k].status !== 'NOT_APPLICABLE' && test(rp[k]))).map(k => NX_MID[k]));
  const rets = nxWant(plan), P = rets.reduce((a, R) => a + R.direct, 0);
  const owed = rets.some(R => R.after > 0), zero = rets.every(R => R.after === 0);
  const s = (P > 0 ? 'After you pay ' + nxMoney(P) + ' of ' + names(t => t.status === 'PAY_DIRECTLY') + ' tax directly during ' + Y1 + ', ' : '') +
    (owed ? 'you would pay what is owed when you file.' : zero ? 'you would neither owe nor get money back.'
      : plan.headline.after === 'REFUND' ? 'more ' + names(t => t.balanceAfter !== null && -t.balanceAfter > t.tolerance) + ' tax is taken out of pay than needed; the notes below say why.'
      : nxEvenWant(plan));
  return s[0].toUpperCase() + s.slice(1);
}
// OS4: the table is S28's numbers with "Result" words and no total row; a tax OS9a waits on reads "-", "-", "not counted yet".
const osBAfter = v => (v === 0 ? '$0' : v < 0 ? nxMoney(v) + ' back' : nxMoney(v) + ' to pay');
function osBCheckTable(r, wait = []) {
  const cells = {};
  for (const m of r.html.matchAll(/data-nx-cell="([^"]+)">([^<]*)</g)) cells[m[1]] = m[2];
  const want = {}, res = nxEngineRes(r);
  for (const R of nxWant(r.plan, res)) {
    for (const x of R.taxes) {
      const key = R.r + '.' + x.k;
      if (wait.includes(key)) { Object.assign(want, { [key + '.tax']: '-', [key + '.taken']: '-', [key + '.after']: 'not counted yet' }); continue; }
      Object.assign(want, { [key + '.tax']: nxMoney(x.tax), [key + '.taken']: nxMoney(x.taken), [key + '.after']: osBAfter(x.after) });
      if (x.direct) want[key + '.direct'] = 'Pay ' + nxMoney(x.direct) + ' directly';
      assert.strictEqual(x.tax, x.taken + x.direct + x.after, 'each row: tax = taken out + paid directly + result');
      assert.ok(x.taken >= 0);
      const v = nxValuesOf(res)[R.r];
      assert.strictEqual(x.tax, Math.round(v[NX_VALUE_KEY[x.k]]), 'tax cell is ' + NX_VALUE_KEY[x.k]);
      if (x.k === 'fed') assert.strictEqual(x.tax - x.planTax, Math.round(v.fed_addl_medicare_withheld + (v.fed_excess_ss_credit || 0)), 'federal: plan tax + extra Medicare taken out');
      else assert.strictEqual(x.tax, x.planTax, 'state rows unchanged');
    }
  }
  assert.deepStrictEqual(cells, want, 'the table is the plan, with no total row');
  return cells;
}
const OSB_REDO_LINE = 'You changed an entry under "Advanced", so the page no longer works out your entries by itself.';
const osBAttn = r => (r.p.el('nx-attn').hidden ? '' : r.words(r.p.el('nx-attn').innerHTML));
// "Copy my current forms" first, then the copied form boxes typed in (OS8): the page in "current" mode with exactly these entries.
const OSB_FORM_ID = /^s[01]-nx-(w4|it|nj|other)/;
function osBCopied(fields, opts = {}) {
  const r = nextPage(Object.fromEntries(Object.entries(fields).filter(([id]) => !OSB_FORM_ID.test(id))), opts), p = r.p;
  osBCopy(p);
  for (const [id, v] of Object.entries(fields)) if (OSB_FORM_ID.test(id)) p.el(id).value = v;
  p.el('inputs').dispatch('input', p.el('s0-salary'));
  return nextRead(p);
}
test('new forms OS8 and OS12: the forms choice under "Advanced" replaces the button and Clear; "Your forms" is inside it; tags sit beside each box name (K3)', () => {
  const r = nextPage(NF_COUPLE), next = panelHtml(r.p, 'next');
  const at = s => { const i = next.indexOf(s); assert.ok(i >= 0, s); return i; };
  assert.ok(at('id="nx-ask"') < at('id="nx-result-panel"') && at('id="nx-result-panel"') < at('id="nx-pay"') && at('id="nx-pay"') < at('id="nx-details"') &&
    at('id="nx-details"') < at('id="nx-more"') && at('id="nx-more"') < at('id="nx-how"') && at('id="nx-how"') < at('id="nx-forms-sum"') && at('id="nx-forms-sum"') < at('id="s0-nx-forms"'),
    'OS1, OS12 (c): questions, answer, payroll list, then "Details" with "Advanced", the forms choice first and "Your forms" after it');
  for (const gone of ['id="nx-go"', 'id="nx-clear"', 'id="nx-go-hint"', 'id="nx-do"', 'Work it out for me', 'data-nx-go', 'data-nx-clear']) assert.ok(!next.includes(gone), gone + ' is gone');
  assert.ok(next.includes('<fieldset class="nx-seg" id="nx-how"><legend class="nx-seg-q" id="nx-how-q">Forms</legend><span class="seg">' +
    '<input type="radio" name="nx-how" id="nx-how-auto" value="auto"><label for="nx-how-auto">Worked out by the page</label>' +
    '<input type="radio" name="nx-how" id="nx-how-current" value="current"><label for="nx-how-current">Copy my current forms</label></span></fieldset>'), 'OS8, OS16: a fieldset with native radios');
  assert.deepStrictEqual([r.p.ui.nxMode(), r.p.el('nx-how-auto').checked, r.p.el('nx-how-current').checked], ['auto', true, false], '"auto" is the default and the choice follows it');
  assert.deepStrictEqual([r.p.el('nx-details').open, r.p.el('nx-more').open, r.p.el('nx-forms').open], [false, false, false], 'every fold closed');
  assert.strictEqual(r.p.el('nx-forms-sub').textContent, 'Worked out by the page. Changing any box stops the page from working them out by itself.');
  // K3: the tag sits at the right end of the label line of a grid box, and the label keeps room for it; no reserved second line.
  assert.ok(/\.nx-grid \.nx-sugg \{ position: absolute; top: 1px; right: 0;/.test(template) && /\.nx-grid \.nx-cell\.is-sugg \.field label \{ padding-right: 76px; \}/.test(template));
  assert.ok(!/\.nx-words \{[^}]*min-height/.test(template), 'no reserved second label line');
  // B4, L5: the tag follows the box in the page's order (placed beside the name by K3's style), before the box's message, never inside the label.
  for (const k of NF_FILL) {
    const id = 's0-nx-' + k, cell = next.slice(at('id="' + id + '-field"'), next.indexOf('</div></div>', at('id="' + id + '-field"')));
    assert.ok(cell.indexOf('id="' + id + '"') < cell.indexOf('id="' + id + '-sugg"') && cell.indexOf('id="' + id + '-sugg"') < cell.indexOf('id="' + id + '-msg"'), id);
    assert.ok(!/<label[^>]*>[^]*suggested[^]*<\/label>/.test(cell), id + ': not in the label');
  }
  for (const k of ['pay', 'paychecks']) assert.ok(!next.includes('id="s0-nx-' + k + '-sugg"'), k + ' is never filled');
  // New forms 12 and 13: the IT-2104.1 percent boxes and the other-state answer can be filled, so they carry a tag under the box too.
  for (const k of ['it-nypct', 'it-ykpct', 'other']) {
    const id = 's0-nx-' + k, cell = next.slice(at('id="' + id + '-field"'));
    assert.ok(cell.indexOf('id="' + id + '"') < cell.indexOf('id="' + id + '-sugg"') && cell.indexOf('id="' + id + '-sugg"') < cell.indexOf('id="' + id + '-msg"'), id + ' tag under the box');
  }
  // B9's question, with "Keep mine" focused first.
  const dlg = template.slice(template.indexOf('<dialog class="confirm" id="nx-replace-dialog"'), template.indexOf('</dialog>', template.indexOf('id="nx-replace-dialog"')));
  assert.ok(dlg.includes('<h2 id="nx-replace-title">Replace the entries you copied with new forms worked out by the page?</h2>'));
  assert.ok(dlg.includes('<button type="button" id="nx-replace-keep" autofocus>Keep mine</button>') && dlg.includes('<button type="button" id="nx-replace-go" class="primary">Replace</button>'));
  assert.ok(!/—/.test(next + dlg));
});
test('new forms NP12 and case N1: the routine writes the plain entries and the call 1 write values by itself in "auto" mode, opens no fold and sets no tag', () => {
  const r = nextPage(Object.assign({}, NF_N1, { 's0-nx-it-line2': '7', 's0-nx-nj-line5': '9' }), { status: 'single' }), p = r.p, b = nfBoxes(p, 0);
  assert.deepStrictEqual([b['w4-status'], b['w4-step2'], b['w4-step3'], b['w4-step4a'], b['w4-step4b'], b['w4-step4c']], ['single', '', '0', '0', '0', '41']);
  assert.deepStrictEqual([b['it-status'], b['it-line1'], b['it-line3']], ['single', '0', '2']);
  assert.deepStrictEqual([b['it-line2'], b['nj-line5'], b.paychecks, p.ui.nxBoxRaw('s0-nx-pay')], ['7', '9', '12', ''], 'hidden and personal boxes untouched');
  assert.strictEqual(b.other, 'no', 'New forms 17: the $0 under Tax already taken out proves "No"');
  assert.strictEqual(b['it-nypct'], '100', 'New forms 12: the IT-2104.1 Part 1 box gets 100');
  assert.deepStrictEqual([p.ui.nxMode(), p.el('nx-mode').value, p.ui.nxNewMode()], ['auto', 'auto', true]);
  assert.deepStrictEqual([p.el('nx-details').open, p.el('nx-more').open, p.el('nx-forms').open], [false, false, false], 'OS8: "Your forms" is not opened');
  assert.deepStrictEqual(plain(p.ui.nxSuggested()), [], 'OS8: no tags in "auto" mode');
  for (const k of NF_FILL) assert.strictEqual(p.el('s0-nx-' + k + '-sugg').hidden, true, k + ' untagged');
  assert.strictEqual(p.el('nx-attn').hidden, true, 'no attention line in "auto" mode');
  // Call 1 (plain entries, change lines 0) gives the write values the boxes now hold, as whole dollars.
  const x = plain(r.nx.input);
  x.spouses[0].nextYear.w4.step4c = 0; x.spouses[0].nextYear.it2104.line3 = 0;
  const call1 = p.engine.computeTaxes(x).nextYearPlan.returns[0];
  assert.deepStrictEqual([call1.fed.people[0].write, call1.ny.people[0].write, call1.nj.status], [4100, 200, 'PAY_DIRECTLY']);
  // The worked case's page text, word for word (21.11 N1): the big answer and the table (OS4), then the payroll list (OS5 to OS7).
  assert.strictEqual(r.text, 'When you file for 2027 in 2028 about $18 back Tax Tax for 2027 Taken out of pay Result Federal $3,995 $4,004 $9 back ' +
    'New York State $2,002 $2,011 $9 back New Jersey Pay $102 directly $102 $0 $0');
  assert.ok(r.text.startsWith(osBBigWant(r.plan, r.nx.input)), 'the same from the plan');
  assert.deepStrictEqual(r.shown, { result: 'about $18 back' });
  osBCheckTable(r);
  assert.strictEqual(p.el('nx-pay-h').textContent, 'What to enter in your payroll');
  assert.strictEqual(osBPayText(p, 0), 'fed: Filing status Single or married filing separately, Two jobs box Not checked, Dependents amount $0, Extra per paycheck $41 | ' +
    'ny: Filing status Single or Head of household, Allowances 0, Extra per paycheck $2');
  assert.strictEqual(p.el('s1-pp-block').hidden, true, 'one person: one block');
  const n = osBAdv(p);
  assert.ok(n.moreText.startsWith('Notes on this plan After you pay $102 of New Jersey tax directly during 2027, this is as close to even as whole dollars per paycheck allow. ' + NX_SUM_NOTE_2027), n.moreText);
  assert.ok(n.moreText.startsWith('Notes on this plan ' + osBSentenceWant(n.plan)), 'the sentence from the plan');
  assert.strictEqual(osBEvery(p, n), 'Show every box You Form W-4 (federal) Step 1(c), filing status: Single or Married filing separately · Step 2(c), only two jobs: not checked · ' +
    'Step 3, dependents and other credits: empty · Step 4(a), other income: empty · Step 4(b), deductions: empty · Step 4(c), extra withholding: $41 per paycheck ' +
    'Form IT-2104 (New York) Status: Single or Head of household · Line 1, allowances: 0 · Line 3, extra state amount: $2 per paycheck ' +
    'Form IT-2104.1: not needed. All pay from this job counts as New York pay on this page.');
  assert.ok(p.el('nx-every-box').innerHTML.includes('<details class="nx-every" id="nx-every" data-open-key="nx-every"><summary>Show every box</summary>'), 'closed by default');
  assert.strictEqual((n.text + n.moreText).split('Step 3 is empty because').length, 2, 'R14 once, in "Notes on this plan"');
  const plan = nxEngine(n);
  assert.deepStrictEqual(plain(n.plan), plain(plan), 'call 2 is the engine\'s');
  assert.deepStrictEqual([plan.returns[0].fed.status, plan.returns[0].fed.reason, plan.returns[0].fed.balance, plan.returns[0].ny.reason, plan.headline.kind, plan.headline.after],
    ['OVER_WITHHELD', 'UNDER_A_DOLLAR', -9, 'UNDER_A_DOLLAR', 'OWE', 'EVEN']);
  assert.ok(!(n.text + n.moreText).includes('Set up both payrolls this way'), 'R8 only for two people');
  assert.ok(n.moreText.includes('Give the new forms to your employer before your first 2027 paycheck.'), 'S21 stays (R11)');
  // This year's input never changes (NP1), and the mode is never sent.
  const same = nextPage(Object.assign({}, NF_N1, { 's0-nx-it-line2': '7', 's0-nx-nj-line5': '9' }), { status: 'single' });
  assert.deepStrictEqual(plain(n.run.input), plain(same.run.input));
  assert.ok(!JSON.stringify(n.nx.input).includes('formsMode') && !JSON.stringify(n.nx.input).includes('"auto"') && !JSON.stringify(n.run.input).includes('formsMode'));
});
test('new forms case N2: New Jersey already over; R9 in "auto" mode, the refund sentence names the tax in "Notes on this plan"', () => {
  const r = nextPage(NF_N2, { status: 'single' }), p = r.p, b = nfBoxes(p, 0);
  assert.deepStrictEqual([b['w4-status'], b['w4-step4c'], b['nj-box'], b['nj-rate'], b['nj-line4'], b['nj-line5']], ['single', '1', '1', '', '0', '0']);
  assert.strictEqual(r.text, 'When you file for 2027 in 2028 about $470 back Tax Tax for 2027 Taken out of pay Result Federal $10,915 $10,936 $21 back New Jersey $3,608 $4,057 $449 back');
  assert.deepStrictEqual(r.shown, { result: 'about $470 back' });
  osBCheckTable(r);
  assert.strictEqual(osBPayText(p, 0), 'fed: Filing status Single or married filing separately, Two jobs box Not checked, Dependents amount $0, Extra per paycheck $1 | ' +
    'nj: Filing status Single, Rate letter none, Allowances 0, Extra per paycheck $0');
  const n = osBAdv(p);
  assert.ok(n.moreText.startsWith('Notes on this plan More New Jersey tax is taken out of pay than needed; the notes below say why. ' + NX_SUM_NOTE_2027), n.moreText);
  assert.strictEqual(osBEvery(p, n), 'Show every box You Form W-4 (federal) Step 1(c), filing status: Single or Married filing separately · Step 2(c), only two jobs: not checked · ' +
    'Step 3, dependents and other credits: empty · Step 4(a), other income: empty · Step 4(b), deductions: empty · Step 4(c), extra withholding: $1 per paycheck ' +
    'Form NJ-W4 (New Jersey) Line 2, filing status: box 1, Single · Line 3, rate letter: no letter · Line 4, allowances: 0 · Line 5, extra amount: empty');
  // 21.6 R9 New Jersey (State allowances 5): with line 4 at 0 the line 4 sentence replaces S11's (21.11 N2 still quotes the S11 sentence).
  assert.ok(n.moreText.includes('New Jersey: the new form already takes out about $449 more than needed, which comes back when you file. ' +
    'The form does not say how many allowances you may claim, so the page leaves line 4 at 0.'), n.moreText);
  // A line 4 above 0 (the person's own entry, which sets "new") gives the S11 sentence again.
  p.type('s0-nx-nj-line4', '1');
  const own4 = osBAdv(p);
  assert.strictEqual(p.ui.nxMode(), 'new');
  assert.ok(own4.moreText.includes('New Jersey: the new form already takes out about $') && own4.moreText.includes('Copying your current forms instead, ' +
    'or claiming other credits or allowances on the new form, is your own choice, which the page cannot work out for you.'), own4.moreText);
  assert.ok(!n.text.includes('the new form already takes out') && !n.text.includes('your form has no extra amount to lower'), 'R9 only in "Notes on this plan"');
  // M3 and M4 for a New Jersey worker; no M1 (no Form IT-2104) and no M2 (one person).
  assert.ok(n.moreText.includes('Your new Form NJ-W4 claims 0 allowances on line 4.') && n.moreText.includes('A new form replaces the one your employer has.'), n.moreText);
  assert.ok(!n.moreText.includes('only by agreement with you') && !n.moreText.includes('Your new Forms W-4 leave'));
});
test('new forms R5 and OS7: every value form in full words under "Show every box" and in the payroll words; cents only when the box has them; NJ-W4 boxes 1 to 5', () => {
  const r = nextPage(NF_N2, { status: 'single' }), p = r.p;
  for (const [box, words, pay] of [['1', 'box 1, Single', 'Single'], ['2', 'box 2, Married/Civil Union Couple Joint', 'Married, joint'], ['3', 'box 3, Married/Civil Union Partner Separate', 'Married, separate'],
    ['4', 'box 4, Head of Household', 'Head of household'], ['5', 'box 5, Qualifying Widow(er)/Surviving Civil Union Partner', 'Surviving partner']]) {
    p.type('s0-nx-nj-box', box);
    const n = osBAdv(p);
    assert.ok(osBEvery(p, n).includes('Line 2, filing status: ' + words + ' ·'), words);
    assert.strictEqual(osBPayValue(p, 's0-nx-nj-box'), pay, pay);
  }
  assert.strictEqual(p.ui.nxMode(), 'new', 'an edit under "Advanced" sets "new"');
  p.type('s0-nx-nj-rate', 'B'); p.type('s0-nx-w4-step2', 'true'); p.type('s0-nx-w4-step3', '500.50'); p.type('s0-nx-nj-line4', '2');
  p.type('s0-nx-w4-status', 'hoh');
  const e = osBAdv(p), t = osBEvery(p, e);
  assert.ok(t.includes('Step 1(c), filing status: Head of household · Step 2(c), only two jobs: checked · Step 3, dependents and other credits: $500.50 ·') && t.includes('Line 3, rate letter: B · Line 4, allowances: 2 ·'), t);
  assert.deepStrictEqual(['s0-nx-w4-status', 's0-nx-w4-step2', 's0-nx-w4-step3', 's0-nx-nj-rate', 's0-nx-nj-line4'].map(id => osBPayValue(p, id)), ['Head of household', 'Checked', '$500.50', 'B', '2']);
  const ny = nextPage(NF_N1, { status: 'single' });
  ny.p.type('s0-nx-it-status', 'higherSingle');
  assert.ok(osBEvery(ny.p, osBAdv(ny.p)).includes('Status: Married, but withhold at higher single rate ·'));
  assert.strictEqual(osBPayValue(ny.p, 's0-nx-it-status'), 'Married, but withhold at higher single rate');
  ny.p.type('s0-nx-it-status', '');
  const blank = nextRead(ny.p);
  assert.ok(blank.text.startsWith('To see your plan for 2027, fill in: New York State: fill in your Form IT-2104 under "Advanced".'), blank.text);
});
test('new forms NP14: an edit under "Advanced" sets "new", keeps every box and drops only that tag; "Copy my current forms" empties exactly the filled boxes and sets "current"', () => {
  const r = nextPage(Object.assign({}, NF_COUPLE, { 's0-nx-it-line2': '3' })), p = r.p, boxes = [nfBoxes(p, 0), nfBoxes(p, 1)];
  assert.deepStrictEqual(plain(p.ui.nxSuggested()), []);
  p.type('s0-nx-it-nypct', '80');   // a percentage typed under "Advanced"
  assert.strictEqual(p.ui.nxMode(), 'new');
  const tagged = plain(p.ui.nxSuggested());
  assert.ok(tagged.includes('s0-nx-w4-step4c') && tagged.includes('s0-nx-w4-step3') && !tagged.includes('s0-nx-it-nypct'), 'B4 in "new" mode: every box the page wrote but the edited one: ' + tagged);
  p.type('s0-nx-w4-step4c', '60');
  assert.strictEqual(p.ui.nxMode(), 'new', 'F3');
  assert.deepStrictEqual(plain(p.ui.nxSuggested()), tagged.filter(id => id !== 's0-nx-w4-step4c'));
  assert.deepStrictEqual([p.el('s0-nx-w4-step4c-sugg').hidden, p.el('s0-nx-w4-step3-sugg').hidden], [true, false]);
  const kept = [nfBoxes(p, 0), nfBoxes(p, 1)];
  for (const i of [0, 1]) for (const k of Object.keys(boxes[i])) if (!(i === 0 && ['it-nypct', 'w4-step4c'].includes(k))) assert.strictEqual(kept[i][k], boxes[i][k], 's' + i + ' ' + k + ' kept');
  // OS11 (b): the attention line, with "Work them out again".
  const e = nextRead(p);
  assert.strictEqual(osBAttn(e), OSB_REDO_LINE + ' Work them out again');
  assert.ok(p.el('nx-attn').innerHTML.includes('<button type="button" class="link-btn" data-nx-redo="1">Work them out again</button>'));
  // R6: the plan's write for the lowered box is listed in place of what the box holds.
  const fed = e.plan.returns[0].fed.people.find(f => f.spouse === 0);
  assert.ok(fed.write !== null, 'the lowered box leaves a write');
  assert.strictEqual(osBPayValue(p, 's0-nx-w4-step4c'), fed.write % 100 ? centsMoney(fed.write / 100) : money(fed.write / 100));
  assert.strictEqual(osBPayValue(p, 's0-nx-it-nypct'), '80%', 'R7: the share below 100 is listed: ' + osBPayText(p, 0));
  // NP1 and NP2 hold in every mode: the input of both calls depends only on the boxes; the mode is never sent.
  const xNew = plain(e.nx.input), thisYear = plain(e.run.input);
  p.el('nx-mode').value = 'current'; p.recalc();
  assert.deepStrictEqual(plain(p.ui.w4NextNow().input), xNew);
  assert.deepStrictEqual(plain(p.ui.gatherInput()), thisYear);
  p.el('nx-mode').value = 'new'; p.recalc();
  osBCopy(p);
  for (const i of [0, 1]) {
    const b = nfBoxes(p, i);
    for (const k of NF_FILL) if (p.el('s' + i + '-nx-' + k + '-field').hidden === false) assert.strictEqual(b[k], '', 's' + i + ' ' + k + ' emptied');
    assert.deepStrictEqual([b.paychecks, b.other || ''], [i === 0 ? '26' : '24', i === 0 ? 'no' : ''], 'questions and the person\'s other-state answer stay');
  }
  assert.deepStrictEqual([p.el('s0-nx-it-nypct').value, p.el('s0-nx-it-line2').value], ['', '3'], 'New forms 17: the percentage is emptied, even untagged; a hidden box stays');
  assert.deepStrictEqual([p.ui.nxMode(), p.ui.nxNewMode(), plain(p.ui.nxSuggested()), p.el('nx-how-current').checked, p.el('nx-attn').hidden], ['current', false, [], true, true]);
  const back = nextRead(p);
  assert.ok(back.text.startsWith('To see your plan for 2027, fill in:') || back.html.includes('data-mode="current"'), 'the "current" result');
  assert.strictEqual(p.el('nx-pay-h').textContent, 'What to change in your payroll', 'OS5 in "current" mode');
});
test('new forms B9 and NP14: from "Copy my current forms" with entries, "Worked out by the page" asks first; Keep mine changes nothing; Replace sets "auto"; from "new" no question', () => {
  const r = osBCopied(Object.assign({}, NF_COUPLE, NX_FORMS)), p = r.p, d = nfDialog(p);
  assert.strictEqual(p.ui.nxMode(), 'current');
  const before = [nfBoxes(p, 0), nfBoxes(p, 1)];
  assert.deepStrictEqual([before[0]['it-line1'], before[1]['nj-box'], before[1]['w4-step4c']], ['1', '2', '50'], 'the copied forms');
  osBAuto(p);
  assert.strictEqual(d.open, true, 'asked');
  assert.deepStrictEqual([nfBoxes(p, 0), nfBoxes(p, 1), p.ui.nxMode()], [...before, 'current'], 'nothing changes while asking');
  p.el('nx-replace-keep').dispatch('click');
  assert.deepStrictEqual([d.open, nfBoxes(p, 0), nfBoxes(p, 1), p.ui.nxMode(), p.el('nx-how-current').checked, p.el('nx-how-auto').checked], [false, ...before, 'current', true, false], 'Keep mine');
  osBAuto(p);
  p.el('nx-replace-go').dispatch('click');
  assert.deepStrictEqual([d.open, p.ui.nxMode(), p.el('s0-nx-it-line1').value, p.el('s1-nx-nj-box').value, p.el('nx-how-auto').checked], [false, 'auto', '0', '2', true], 'Replace');
  // "new" mode: an edited box comes back with "Work them out again", or by choosing "Worked out by the page", with no question.
  p.type('s1-nx-nj-line4', '3');
  assert.strictEqual(p.ui.nxMode(), 'new');
  osBRedo(p);
  assert.deepStrictEqual([d.open, p.el('s1-nx-nj-line4').value, p.ui.nxMode()], [false, '0', 'auto']);
  p.type('s1-nx-nj-line4', '3');
  osBAuto(p);
  assert.deepStrictEqual([d.open, p.el('s1-nx-nj-line4').value, p.ui.nxMode()], [false, '0', 'auto']);
  // Escape on the dialog is "Keep mine".
  osBCopy(p); p.type('s0-nx-w4-step3', '100');
  assert.strictEqual(p.ui.nxMode(), 'current', 'an edit in "current" mode keeps it');
  osBAuto(p);
  assert.strictEqual(d.open, true);
  d.dispatch('cancel');
  assert.deepStrictEqual([d.open, p.el('s0-nx-w4-step3').value, p.ui.nxMode()], [false, '100', 'current']);
  // Every box empty: no question.
  const q = osBCopied(Object.assign({}, NF_COUPLE)), dq = nfDialog(q.p);
  assert.strictEqual(q.p.ui.nxMode(), 'current');
  osBAuto(q.p);
  assert.deepStrictEqual([dq.open, q.p.ui.nxMode()], [false, 'auto']);
  // A browser with no modal dialog: its own confirm box with the same question, never replacing without a yes.
  for (const yes of [false, true]) {
    const c = osBCopied(Object.assign({}, NF_COUPLE, NX_FORMS)), asked = [];
    c.p.ctx.confirm = text => { asked.push(text); return yes; };
    osBAuto(c.p);
    assert.deepStrictEqual([asked, c.p.ui.nxMode(), c.p.el('s0-nx-it-line1').value], [[c.p.ui.NX_REPLACE_QUESTION], yes ? 'auto' : 'current', yes ? '0' : '1']);
  }
});
test('new forms R12 and OS8: in "auto" mode a filing status change works the forms out again; separate leaves the IT-2104 status to the person, asked in the payroll list', () => {
  // New Jersey taken out at $0, so the other-state answer stays "No" on a separate return too (21.4 B10 case 1, New forms 17).
  const NF_COUPLE0 = Object.assign({}, NF_COUPLE, { 'wh-nj': '0' });
  const r = nextPage(NF_COUPLE0), p = r.p;
  assert.deepStrictEqual([p.el('s0-nx-w4-status').value, p.el('s0-nx-it-status').value, p.el('s1-nx-nj-box').value], ['joint', 'married', '2']);
  const step4c = p.el('s0-nx-w4-step4c').value;
  // A raise in "auto" mode: the routine runs again and the boxes hold the plan's amounts, so no write is left.
  p.type('s0-nx-pay', '170,000');
  const raised = nextRead(p), fed0 = raised.plan.returns[0].fed.people.find(f => f.spouse === 0);
  assert.strictEqual(fed0.write, null, 'the routine copied the write in');
  assert.strictEqual(osBPayValue(p, 's0-nx-w4-step4c'), '$' + p.el('s0-nx-w4-step4c').value);
  assert.notStrictEqual(p.el('s0-nx-w4-step4c').value, step4c, 'the extra followed the raise');
  // In "new" mode the boxes stay and the list shows the plan's write in place of the box (R6, B7).
  p.type('s1-nx-nj-line4', '0');
  assert.strictEqual(p.ui.nxMode(), 'new');
  p.type('s0-nx-pay', '190,000');
  const moved = nextRead(p), w = moved.plan.returns[0].fed.people.find(f => f.spouse === 0).write;
  assert.ok(w !== null && osBPayValue(p, 's0-nx-w4-step4c') === money(w / 100), osBPayText(p, 0));
  assert.notStrictEqual(p.el('s0-nx-w4-step4c').value, String(w / 100), 'B7: the box is not refilled');
  // Filing separately in "auto" mode: the status boxes follow the new status; the IT-2104 status the routine wrote is emptied (B1).
  const sp = nextPage(NF_COUPLE0).p;
  sp.type('filing-status', 'separate'); sp.ui.flushSplit();
  const sep = nextRead(sp);
  assert.deepStrictEqual([sp.el('s0-nx-w4-status').value, sp.el('s0-nx-it-status').value, sp.el('s1-nx-nj-box').value, sp.ui.nxMode()], ['single', '', '3', 'auto']);
  assert.ok(sep.text.startsWith('To see your plan for 2027, fill in: New York State: pick the status on your Form IT-2104'), sep.text);
  assert.ok(sep.html.includes('data-goto="s0-pp-itst-single"'), 'OS9: the line focuses the control');
  assert.deepStrictEqual([sp.el('s0-pp-itst').hidden, sp.el('s0-pp-itst-single').checked, sp.el('s0-pp-itst-married').checked], [false, false, false], 'OS6 (b): blank until picked');
  // A pick in the payroll list is the person's: it stays through later runs of the routine.
  osBPick(sp, 's0-pp-itst-single');
  const done = nextRead(sp);
  assert.deepStrictEqual([sp.el('s0-nx-it-status').value, sp.ui.nxMode()], ['single', 'auto']);
  assert.ok(done.text.startsWith('When you each file for 2027 in 2028 Your return: about '), done.text);
  sp.type('s1-nx-paychecks', '26');
  assert.deepStrictEqual([sp.el('s0-nx-it-status').value, sp.el('s0-pp-itst-single').checked], ['single', true], 'B1: a status the person picked stays');
  assert.ok(osBAdv(sp).moreText.includes('Set up both payrolls this way: the entries are worked out together.'), 'R8');
  // Back to joint: the routine writes the plain status again.
  sp.type('filing-status', 'joint'); sp.ui.flushSplit(); nextRead(sp);
  assert.deepStrictEqual([sp.el('s0-nx-w4-status').value, sp.el('s0-nx-it-status').value, sp.el('s1-nx-nj-box').value], ['joint', 'married', '2']);
});
test('new forms R1 and R10 in "auto" mode: what stops the page, by code; B6 a blank paycheck count still gets the plain entries', () => {
  const one = nextPage(Object.assign({}, NF_COUPLE, { 's1-nx-paychecks': '' })), p = one.p;
  assert.deepStrictEqual([p.el('s1-nx-w4-status').value, p.el('s1-nx-nj-box').value, p.el('s1-nx-nj-line5').value], ['joint', '2', '0'], 'B6');
  const r = osBAdv(p);
  assert.ok(r.text.startsWith('To see your plan for 2027, fill in: Enter how many paychecks your spouse will get in 2027.'), r.text);
  assert.strictEqual(r.text.split('how many paychecks').length, 2, 'one line per box: R10 and S11 do not both ask');
  assert.ok(r.html.includes('data-goto="s1-nx-paychecks"'), 'OS9: the line focuses the box');
  assert.ok(!r.text.includes('one total for both of you'), 'no joint sentence in "auto" mode');
  assert.ok(!r.html.includes('nx-lines') && !r.moreText.includes('Notes on this plan'), 'no route lines under an unfinished result, nor in "Advanced"');
  assert.deepStrictEqual([p.el('s0-pp-wait').hidden, osBPay(p, 0).fed], [false, []], 'OS9: the payroll list waits');
  // Paychecks the exact plan does not cover: S12's text, then what the person can do (OS9's words).
  const odd = nextPage(Object.assign({}, NF_N2, { 's0-nx-paychecks': '10' }), { status: 'single' });
  assert.ok(odd.text.includes('The exact plan works for 12, 24, 26 or 52 paychecks (27 or 53 in a year with an extra payday). ' +
    'The page cannot work out new forms for this. Choose "Copy my current forms" under "Advanced" to plan from your current forms instead.'), odd.text);
  // A New York employer that takes New Jersey tax out.
  const other = nextPage(Object.assign({}, NF_COUPLE, { 's0-nx-other': 'yes', 's0-nx-pay': '160,000' }));
  assert.ok(other.text.includes('New Jersey for you is not covered when pay changes: no rule says how much a New York employer takes out for New Jersey. ' +
    'The page cannot work out new forms for this. Choose "Copy my current forms" under "Advanced" to plan from your current forms instead.'), other.text);
  // The other-state question unanswered: OS9a, the answer over the other taxes and the line that points at the payroll list.
  const ask = nextPage(Object.assign({}, NF_COUPLE, { 's0-nx-other': '' }));
  assert.strictEqual(ask.plan.returns[0].nj.exactBlockedBy, 'FORMS_MISSING');
  assert.ok(ask.text.startsWith(osBBigWant(ask.plan, ask.nx.input, ['0.nj']) + ' New Jersey not counted yet: answer whether your New York employer takes New Jersey tax out of your pay, ' +
    'under "What to enter in your payroll".'), ask.text);
  osBCheckTable(ask, ['0.nj']);
  // An entry that is not valid (typed under "Advanced", which sets "new").
  const bad = nextPage(NF_N2, { status: 'single' });
  bad.p.type('s0-nx-w4-step3', 'abc');
  const b = nextRead(bad.p);
  assert.ok(b.text.includes('Check your Form W-4; one entry is not valid.'), b.text);
  assert.ok(osBAttn(b).startsWith('Step 3'), 'OS11 (a): the check message on a box under "Advanced" comes first: ' + osBAttn(b));
});
test('new forms R7, R8 and the notes in "Advanced": the default couple at a New Jersey home with an IT-2104.1 percentage', () => {
  const r = nextPage(NF_COUPLE), p = r.p;
  const fresh = r.plan;
  p.type('s0-nx-it-nypct', '80');   // typed under "Advanced": the routine itself always writes 100 (New forms 17)
  const n = osBAdv(p), plan = nxEngine(n);
  assert.deepStrictEqual(plain(n.plan), plain(plan));
  assert.ok(['fed', 'ny', 'nj'].every(k => plan.returns[0][k].route === 'EXACT'));
  const every = osBEvery(p, n);
  assert.ok(every.includes(' Form IT-2104.1, Part 1: 80% (your own entry). This page still counts all pay from this job as New York income, so the extra amount may be more than you need. Spouse Form W-4 (federal) Step 1(c), filing status: Married filing jointly or Qualifying surviving spouse ·'), every);
  assert.ok(every.includes('Form NJ-W4 (New Jersey) Line 2, filing status: box 2, Married/Civil Union Couple Joint · Line 3, rate letter: no letter · Line 4, allowances: 0 ·'), every);
  // OS7: the share below 100 is a row of the New York State group.
  assert.strictEqual(osBPayValue(p, 's0-nx-it-nypct'), '80%', osBPayText(p, 0));
  assert.ok(n.moreText.includes('Set up both payrolls this way: the entries are worked out together.'), 'R8 in "Notes on this plan" (OS5)');
  assert.ok(n.moreText.includes('How to lower federal withholding with Step 3 of Form W-4 is not shown for 2027'), 'the P15 note stays, in "Advanced"');
  assert.ok(['EVEN', 'BACK', 'OWED'].includes(/data-kind="([A-Z_]+)"/.exec(n.html)[1]) && n.html.includes('data-mode="new"'));
  assert.ok(n.text.startsWith(osBBigWant(plan, n.nx.input)), n.text);
  assert.ok(n.moreText.startsWith('Notes on this plan ' + osBSentenceWant(plan)), n.moreText);
  osBCheckTable(n);
  // NY10 item 5, right after the routine: with no tax paid directly, the plan never owes. (The 80 typed after it lowers New York
  // withholding, so the plan may owe again, R3.)
  assert.ok(!['fed', 'ny', 'nj'].some(k => fresh.returns[0][k].status === 'PAY_DIRECTLY'));
  assert.ok(fresh.headline.owe === 0 && fresh.headline.kind !== 'OWE', JSON.stringify(fresh.headline));
  // The order of the four notes, after the notes 20.8.4 moves to "Advanced" (21.7).
  const m = ['only by agreement with you', 'Your new Forms W-4 leave the Step 2(c) box unchecked.', 'Your new Form NJ-W4 claims 0 allowances on line 4.',
    'A new form replaces the one your employer has.'].map(s => n.moreText.indexOf(s));
  assert.ok(m.every(i => i > 0) && m.every((x, j) => j === 0 || m[j - 1] < x), JSON.stringify(m));
  assert.ok(n.moreText.includes('A New York employer takes out the extra amount on Form IT-2104 lines 3, 4 and 5 only by agreement with you: the form calls it extra withholding ' +
    '"under special agreement with your employer". If yours says no, pay that part directly.'));
  assert.ok(n.moreText.includes('If you or your spouse expect a raise of more than $10,000 in regular wages (not a bonus) at a second job, and too little would be taken out, ' +
    'the federal rules say to give your employer a new Form W-4 within 10 days after the change.'));
  assert.ok(n.moreText.includes('For Form IT-2104 and Form NJ-W4, the state rules say nothing about when a new form starts or that it replaces every line of the old one, ' +
    'so ask your employer to confirm that your old form stops applying.'));
  // "current" mode shows none of them.
  const cur = osBCopied(Object.assign({}, NF_COUPLE, NX_FORMS)).p;
  assert.ok(!osBAdv(cur).moreText.includes('A new form replaces the one your employer has.'));
  // No abbreviations or em dashes in what the routine adds.
  assert.ok(!/—|\be\.g\.|\bi\.e\.|\betc\b/.test(n.text + n.moreText + every));
});
test('new forms 12 and 17: every shown IT-2104.1 percent box gets 100 in "auto" mode, a typed value included; the plan is identical; "Copy my current forms" empties it; export and import', () => {
  const NOT_NEEDED = 'Form IT-2104.1: not needed. All pay from this job counts as New York pay on this page.';
  const r = nextPage(NF_COUPLE), p = r.p;
  assert.deepStrictEqual([p.el('s0-nx-it-nypct').value, p.ui.nxSuggested().includes('s0-nx-it-nypct'), p.el('s0-nx-it-nypct-sugg').hidden], ['100', false, true], 'filled, no tag in "auto"');
  assert.ok(p.el('s1-nx-it-nypct').value === '', 'a New Jersey job has no Part 1 box');
  const n = osBAdv(p);
  assert.ok(osBEvery(p, n).includes(NOT_NEEDED), osBEvery(p, n));
  assert.strictEqual(p.el('nx-every-box').innerHTML.split('data-nx-entry="s0-nx-it2104-1"').length, 2, 'one entry');
  assert.strictEqual(osBPayValue(p, 's0-nx-it-nypct'), null, 'OS7: no share row at 100');
  // The plan is the same with the box empty and with 100 (21.3 proof): only the key nyPercent: 100 differs in the next-year input.
  const blank = plain(n.nx.input), at100 = plain(n.nx.input);
  delete blank.spouses[0].nextYear.it2104.nyPercent;
  assert.strictEqual(at100.spouses[0].nextYear.it2104.nyPercent, 100);
  assert.deepStrictEqual(plain(p.engine.computeTaxes(blank).nextYearPlan), plain(p.engine.computeTaxes(at100).nextYearPlan), 'nextYearPlan identical');
  p.el('s0-nx-it-nypct').value = ''; const emptied = osBAdv(p);
  assert.strictEqual(p.el('s0-nx-it-nypct').value, '', 'the routine key leaves the box out, so nothing reruns');
  assert.deepStrictEqual(plain(emptied.plan), plain(n.plan), 'the page plan identical with the box emptied');
  assert.deepStrictEqual(plain(emptied.run.input), plain(n.run.input), "this year's input identical");
  assert.deepStrictEqual(plain(emptied.nx.input), blank, 'next-year input differs only by the key');
  assert.ok(osBEvery(p, emptied).includes(NOT_NEEDED), 'an empty box also reads as 100');
  assert.deepStrictEqual(plain(n.run.input), plain(r.run.input), "this year's input never changes");
  // New forms 17: a value typed under "Advanced" is listed as the person's own entry; "Work them out again" writes 100 again.
  p.el('s0-nx-it-nypct').value = '100';
  p.type('s0-nx-it-nypct', '75');
  assert.strictEqual(p.ui.nxMode(), 'new');
  const typed = osBAdv(p);
  assert.ok(osBEvery(p, typed).includes('Form IT-2104.1, Part 1: 75% (your own entry). This page still counts all pay from this job as New York income, so the extra amount may be more than you need.'), osBEvery(p, typed));
  assert.ok(!osBEvery(p, typed).includes('not needed'));
  osBRedo(p);
  assert.deepStrictEqual([p.el('s0-nx-it-nypct').value, p.ui.nxMode()], ['100', 'auto'], 'a typed value is replaced by 100');
  // A typed 0 (the owner's report): replaced by 100, so the plan no longer puts the whole New York tax on Line 3.
  p.type('s0-nx-it-nypct', '0'); const zero = nextRead(p);
  osBRedo(p);
  const after0 = osBAdv(p);
  assert.deepStrictEqual([p.el('s0-nx-it-nypct').value, osBEvery(p, after0).includes(NOT_NEEDED)], ['100', true]);
  assert.deepStrictEqual(plain(after0.plan), plain(n.plan), 'the same plan as the routine on an empty box');
  assert.notDeepStrictEqual(plain(zero.plan), plain(after0.plan), 'the typed 0 had changed the plan');
  // "Copy my current forms" empties the percent box whatever its tag (21.4 B5).
  p.type('s0-nx-it-nypct', '75');
  osBCopy(p);
  assert.deepStrictEqual([p.el('s0-nx-it-nypct').value, p.ui.nxMode()], ['', 'current'], 'an untagged percentage too');
  osBAuto(p);
  assert.deepStrictEqual([p.el('s0-nx-it-nypct').value, p.ui.nxMode()], ['100', 'auto']);
  osBCopy(p);
  assert.deepStrictEqual([p.el('s0-nx-it-nypct').value, p.ui.nxMode()], ['', 'current']);
  // Export and import in "auto" mode: no form box is written (OS8); the routine writes 100 again on load, with the same plan and bytes.
  const e = nextPage(NF_COUPLE, { storage: memoryStorage() });
  const text = e.p.ui.exportText(2026, '2026-12-15'), file = JSON.parse(text);
  assert.ok(!('it2104' in file.years['2026'].you.nextYear) && !('formsMode' in file.years['2026'].you.nextYear), JSON.stringify(file.years['2026'].you.nextYear));
  const t = loadPage(null, { storage: memoryStorage() });
  t.ui.applyImport(t.ui.planImport(text), {}); t.ui.switchYear(2026); t.recalc();
  assert.deepStrictEqual([t.el('s0-nx-it-nypct').value, t.ui.nxMode(), t.ui.exportText(2026, '2026-12-15')], ['100', 'auto', text]);
  assert.deepStrictEqual(plain(t.ui.w4NextNow().plan), plain(nextRead(e.p).plan));
  // In "new" mode 100 is saved as the number 100 and comes back untagged; "Copy my current forms" empties it (21.4 B5, New forms 17).
  e.p.type('s0-nx-w4-step2', '');
  assert.strictEqual(e.p.ui.nxMode(), 'new');
  const textNew = e.p.ui.exportText(2026, '2026-12-15'), fileNew = JSON.parse(textNew);
  assert.deepStrictEqual([fileNew.years['2026'].you.nextYear.it2104.nyPercent, fileNew.years['2026'].you.nextYear.formsMode], [100, 'new']);
  const u = loadPage(null, { storage: memoryStorage() });
  u.ui.applyImport(u.ui.planImport(textNew), {}); u.ui.switchYear(2026); u.recalc();
  assert.deepStrictEqual([u.el('s0-nx-it-nypct').value, u.ui.nxSuggested().includes('s0-nx-it-nypct'), u.ui.nxMode(), u.ui.exportText(2026, '2026-12-15')], ['100', false, 'new', textNew]);
  osBCopy(u);
  assert.strictEqual(u.el('s0-nx-it-nypct').value, '');
});
test('new forms 12: Part 3 for a Yonkers worker, both parts at a New Jersey home, and a mix of 100 and a typed value', () => {
  const yk = (extra) => {
    const p = loadPage(null, { storage: memoryStorage() });
    p.ui.switchYear(2026); p.type('filing-status', 'single');
    for (const [id, v] of Object.entries(Object.assign({}, NF_N1, extra))) p.el(id).value = v;
    p.el('s0-yonkers').checked = true;
    p.el('inputs').dispatch('input', p.el('s0-salary')); p.ui.flushSplit();
    return p;
  };
  const p = yk({});
  assert.deepStrictEqual([p.el('s0-nx-it-nypct').value, p.el('s0-nx-it-ykpct').value, p.ui.nxMode()], ['100', '100', 'auto']);
  const both = osBAdv(p);
  assert.ok(osBEvery(p, both).includes('Form IT-2104.1: not needed. All pay from this job counts as New York pay and as Yonkers pay on this page.'), osBEvery(p, both));
  assert.deepStrictEqual([osBPayValue(p, 's0-nx-it-nypct'), osBPayValue(p, 's0-nx-it-ykpct')], [null, null], 'OS7: no share row at 100: ' + osBPayText(p, 0));
  p.type('s0-nx-it-ykpct', '60');
  const lines = plain(p.ui.nxPctLines(p.ui.gatherInput(), 0)).map(x => x[1]);
  assert.deepStrictEqual(lines, ['Form IT-2104.1, Part 1: 100%. All pay from this job counts as New York pay on this page.',
    'Form IT-2104.1, Part 3: 60% (your own entry). This page still counts all pay from this job as Yonkers income, so the amount to pay may be more than you need.']);
  p.type('s0-nx-it-nypct', '90');
  assert.deepStrictEqual(plain(p.ui.nxPctLines(p.ui.gatherInput(), 0)).map(x => x[1])[0],
    'Form IT-2104.1, Part 1: 90% (your own entry). This page still counts all pay from this job as New York income, so the extra amount may be more than you need.');
  // A New York home has no Part 1 box: only Part 3 for a Yonkers worker.
  const ny = loadPage(null, { storage: memoryStorage() });
  ny.ui.switchYear(2026); ny.type('home', 'NY'); ny.type('filing-status', 'single');
  for (const [id, v] of Object.entries({ 's0-work': 'NY', 's0-salary': '60,000', 's0-nx-paychecks': '26' })) ny.el(id).value = v;
  ny.el('s0-yonkers').checked = true; ny.el('inputs').dispatch('input', ny.el('s0-salary')); ny.ui.flushSplit();
  assert.deepStrictEqual([ny.el('s0-nx-it-nypct-field').hidden, ny.el('s0-nx-it-ykpct').value], [true, '100']);
  assert.deepStrictEqual(plain(ny.ui.nxPctLines(ny.ui.gatherInput(), 0)).map(x => x[1]), ['Form IT-2104.1: not needed. All pay from this job counts as Yonkers pay on this page.']);
});
test('new forms 13 and OS6 (c): the other-state answer from this year\'s amount, only where it is certain; asked in the payroll list only when it is not', () => {
  const ans = (fields, opts) => { const r = nextPage(fields, opts); return { p: r.p, r: osBAdv(r.p) }; };
  const asked = (p, i) => !p.el('s' + i + '-pp-oth').hidden;
  // (1) 0 under Tax already taken out: "No" for every person asked on the return; the question is not in view, the basis is in "Advanced".
  const both = ans({ 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '90,000', 's1-salary': '60,000', 'wh-fed': '15,000', 'wh-ny': '7,000', 'wh-nj': '0', 's0-nx-paychecks': '26', 's1-nx-paychecks': '26' });
  assert.deepStrictEqual([both.p.el('s0-nx-other').value, both.p.el('s1-nx-other').value, asked(both.p, 0), asked(both.p, 1), plain(both.p.ui.nxSuggested())], ['no', 'no', false, false, []]);
  assert.ok(both.r.moreText.includes('New Jersey tax taken out by your New York employer: none, from the $0 you entered under Tax already taken out.'), both.r.moreText);
  assert.ok(both.r.moreText.includes('New Jersey tax taken out by your spouse\'s New York employer: none, from the $0 you entered under Tax already taken out.'), both.r.moreText);
  assert.ok(!both.r.text.includes('taken out by your'), 'not in view');
  // (3) the same couple with an amount above 0: either employer could have taken it, so both are asked.
  const two = ans({ 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '90,000', 's1-salary': '60,000', 'wh-fed': '15,000', 'wh-ny': '7,000', 'wh-nj': '300', 's0-nx-paychecks': '26', 's1-nx-paychecks': '26' });
  assert.deepStrictEqual([two.p.el('s0-nx-other').value, two.p.el('s1-nx-other').value, asked(two.p, 0), asked(two.p, 1)], ['', '', true, true]);
  // (2) one person, amount above 0, nobody with New Jersey as a required tax: "Yes", and the plan says it cannot finish.
  const one = ans(Object.assign({}, NF_N1, { 's0-nx-other': '', 'wh-nj': '1,250' }), { status: 'single' });
  assert.deepStrictEqual([one.p.el('s0-nx-other').value, asked(one.p, 0)], ['yes', false]);
  assert.ok(one.r.moreText.includes('New Jersey tax taken out by your New York employer: yes. You entered $1,250 for New Jersey under Tax already taken out, and only this job can have New Jersey tax taken out.'), one.r.moreText);
  assert.ok(one.r.text.startsWith('To see your plan for 2027, fill in:'), one.r.text);
  // (3) the default household: a New Jersey job beside the New York one, so the total cannot show whose employer took it.
  const def = ans(Object.assign({}, NX_COUPLE));
  assert.deepStrictEqual([def.p.el('s0-nx-other').value, asked(def.p, 0)], ['', true]);
  assert.deepStrictEqual([def.p.el('s0-pp-oth-h').textContent, def.p.el('s0-pp-oq-q').textContent, def.p.el('s0-pp-oq-yes').checked, def.p.el('s0-pp-oq-no').checked],
    ['New Jersey', 'Does your New York employer take New Jersey tax out of your pay?', false, false]);
  assert.ok(def.r.text.includes('New Jersey not counted yet: answer whether your New York employer takes New Jersey tax out of your pay, under "What to enter in your payroll".'), def.r.text);
  // Answering in the payroll list is the person's answer: the routine keeps it and the full answer shows.
  osBPick(def.p, 's0-pp-oq-no');
  const said = nextRead(def.p);
  assert.deepStrictEqual([def.p.el('s0-nx-other').value, def.p.ui.nxMode(), asked(def.p, 0)], ['no', 'auto', true]);
  assert.ok(said.text.startsWith(osBBigWant(said.plan, said.nx.input)) && !said.text.includes('not counted yet'), said.text);
  // (1) still applies to the default household when the New Jersey total is 0.
  const def0 = ans(Object.assign({}, NX_COUPLE, { 'wh-nj': '0' }));
  assert.deepStrictEqual([def0.p.el('s0-nx-other').value, asked(def0.p, 0)], ['no', false]);
  // (3) an empty amount.
  const blank = ans(Object.assign({}, NF_N1, { 's0-nx-other': '', 'wh-nj': '' }), { status: 'single' });
  assert.deepStrictEqual([blank.p.el('s0-nx-other').value, asked(blank.p, 0)], ['', true]);
  // New forms 17: a proved answer replaces the person's own, with its basis line.
  const chose = ans(Object.assign({}, NF_N1, { 's0-nx-other': 'yes', 'wh-nj': '0' }), { status: 'single' });
  assert.strictEqual(chose.p.el('s0-nx-other').value, 'no');
  assert.ok(chose.r.moreText.includes('New Jersey tax taken out by your New York employer: none, from the $0 you entered under Tax already taken out.'), chose.r.moreText);
  const choseYes = ans(Object.assign({}, NF_N1, { 's0-nx-other': 'no', 'wh-nj': '1,250' }), { status: 'single' });
  assert.strictEqual(choseYes.p.el('s0-nx-other').value, 'yes', 'case (2) replaces a chosen "No"');
  // Case (3): nothing proved, so the person's own answer is kept, with no basis line.
  const keep = ans(Object.assign({}, NF_N1, { 's0-nx-other': 'yes', 'wh-nj': '' }), { status: 'single' });
  assert.strictEqual(keep.p.el('s0-nx-other').value, 'yes');
  assert.ok(!keep.r.text.includes('taken out by your New York employer') && !keep.r.moreText.includes('taken out by your New York employer'));
  // Case (3) on a later run: an answer the routine wrote and can no longer prove is emptied.
  chose.p.type('wh-nj', '');
  assert.deepStrictEqual([chose.p.el('s0-nx-other').value, asked(chose.p, 0)], ['', true], 'emptied when nothing proves it');
  // An edit under "Advanced" makes it the person's: the basis line goes, and "Copy my current forms" keeps it; a proved answer is emptied.
  both.p.type('s0-nx-other', 'yes');
  assert.strictEqual(both.p.ui.nxMode(), 'new');
  assert.ok(!osBAdv(both.p).moreText.includes('by your New York employer: none'));
  osBCopy(both.p);
  assert.deepStrictEqual([both.p.el('s0-nx-other').value, both.p.el('s1-nx-other').value], ['yes', '']);
  // A New York City home with a New Jersey job: one answer for New York State and New York City.
  const nyc = (wh) => ans(Object.assign({ 's0-work': 'NJ', 's0-salary': '80,000', 'wh-fed': '9,000', 'wh-nj': '3,000', 's0-nx-paychecks': '26' }, wh), { status: 'single', home: 'NYC' });
  const no = nyc({ 'wh-ny': '0', 'wh-nyc': '0' });
  assert.strictEqual(no.p.el('s0-nx-other').value, 'no');
  assert.ok(no.r.moreText.includes('New York tax taken out by your New Jersey employer: none, from the $0 you entered for New York State and New York City under Tax already taken out.'), no.r.moreText);
  assert.strictEqual(nyc({ 'wh-ny': '0', 'wh-nyc': '' }).p.el('s0-nx-other').value, '', 'one 0 beside an empty box is not enough');
  const yes = nyc({ 'wh-ny': '0', 'wh-nyc': '400' });
  assert.strictEqual(yes.p.el('s0-nx-other').value, 'yes');
  assert.ok(yes.r.moreText.includes('New York tax taken out by your New Jersey employer: yes. You entered $400 for New York City under Tax already taken out, and only this job can have New York City tax taken out.'), yes.r.moreText);
  // From "current" mode a chosen answer never makes "Worked out by the page" ask (21.4 B9).
  const q = osBCopied(Object.assign({}, NF_N1, { 's0-nx-other': 'no' }), { status: 'single' }), dq = nfDialog(q.p);
  osBAuto(q.p);
  assert.deepStrictEqual([dq.open, q.p.ui.nxMode()], [false, 'auto']);
});
test('new forms 14 and 16: every form box is named by its number and plain words, the same under "Show every box"; Step 3 says why it is empty only when a rule makes it so', () => {
  const r = nextPage(Object.assign({}, NF_COUPLE, { 'dep-6-12': '2' })), p = r.p;
  const next = panelHtml(p, 'next');
  const shown = id => { const i = next.indexOf('<label for="' + id + '">'); return unescape(next.slice(i, next.indexOf('</label>', i)).replace(/<span class="sr">[^<]*<\/span>/g, '').replace(/<[^>]*>/g, '|')).split('|').filter(Boolean); };
  assert.deepStrictEqual(shown('s0-nx-w4-step3'), ['Step 3', 'dependents and other credits']);
  assert.deepStrictEqual(shown('s0-nx-w4-step4c'), ['Step 4(c)', 'extra withholding']);
  assert.deepStrictEqual(shown('s0-nx-it-line3'), ['Line 3', 'extra state amount']);
  assert.deepStrictEqual(shown('s0-nx-it-nypct'), ['IT-2104.1 Part 1', 'share of work in New York State']);
  assert.deepStrictEqual(shown('s1-nx-nj-rate'), ['Line 3', 'rate letter']);
  assert.deepStrictEqual(shown('s1-nx-nj-line5'), ['Line 5', 'extra amount']);
  const n = osBAdv(p), every = osBEvery(p, n);
  // New forms 16 replaced "Step 3 is empty on purpose": two children age 9 give $4,600 on the higher-paid person's form, none on the other.
  assert.ok(!(n.text + n.moreText + every).includes('on purpose') && !n.moreText.includes('Step 3 is empty because'), n.moreText);
  assert.ok(every.includes('Step 3, dependents and other credits: $4,600 ·'), every);
  assert.ok(every.includes('Step 3, dependents and other credits: empty (it goes on only one form in a household, the higher-paid job) ·'), every);
  assert.deepStrictEqual([osBPayValue(p, 's0-nx-w4-step3'), osBPayValue(p, 's1-nx-w4-step3')], ['$4,600', '$0'], 'OS7: the payroll words');
  const NONE = 'Step 3 is empty because no dependents are entered on this page.';
  const none = osBAdv(nextPage(NF_COUPLE).p);
  assert.strictEqual((none.text + none.moreText).split(NONE).length, 2, 'once, in "Notes on this plan" (OS5)');
  assert.ok(!none.text.includes(NONE));
  // A Step 3 the person emptied with dependents under the limit: no rule makes it empty, so no sentence.
  p.type('s0-nx-w4-step3', '');
  assert.ok(!osBAdv(p).moreText.includes('Step 3 is empty because'), osBAdv(p).moreText);
  assert.ok(!/—/.test(n.text + n.moreText + every));
});
// docs/spec.md 20.8.8: the simpler result, as changed by 20.8.11 OS4. Every number is checked against the engine's nextYearPlan for the same input.
// An engine whose next-year plan is changed after the real calculation: the only way to reach outcomes today's rules never give.
function nxPatchedEngine(patch) {
  const base = loadPage().engine;
  return Object.assign({}, base, { computeTaxes: x => { const res = base.computeTaxes(x); if (res.nextYearPlan) patch(res.nextYearPlan); return res; } });
}
test('simpler result S27 and OS4: the big answer for about even, to pay, back and paid directly, in "current" mode, from the plan\'s outcome after the changes', () => {
  // Back: the plan's numbers, never "about even" while a tax still comes back.
  const back = osBCopied(Object.assign({}, NX_COUPLE)), bw = nxWant(back.plan)[0];
  assert.strictEqual(back.p.ui.nxMode(), 'current');
  assert.ok(bw.after < 0, 'this household gets money back after the changes');
  assert.ok(back.text.startsWith(osBBigWant(back.plan, back.nx.input)), back.text);
  assert.ok(back.html.includes('<b class="nx-big-amt nx-back" data-nx="result">about ' + nxMoney(bw.after) + ' back</b>') && back.html.includes('data-kind="BACK" data-mode="current"'), back.html);
  assert.ok(osBAdv(back.p).moreText.startsWith('Notes on this plan ' + osBSentenceWant(back.plan)), 'the sentence moved to "Notes on this plan"');
  // About even: every outcome 0 (each tax balanced) gives "about even" and the plain sentence.
  const zero = osBCopied(Object.assign({}, NX_SINGLE), { status: 'single', engine: nxPatchedEngine(p => p.returns.forEach(rp => NX_TAX_ORDER.forEach(k => { if (rp[k].balanceAfter !== null) rp[k].balanceAfter = 0; }))) });
  assert.ok(zero.text.startsWith('When you file for 2027 in 2028 about even Tax'), zero.text);
  assert.ok(zero.html.includes('data-kind="EVEN"'));
  assert.ok(osBAdv(zero.p).moreText.startsWith('Notes on this plan You would neither owe nor get money back.'));
  osBCheckTable(zero);
  // To pay: a sum above 0 is never shown as "even" or "back".
  const owed = osBCopied(Object.assign({}, NX_SINGLE), { status: 'single', engine: nxPatchedEngine(p => { p.returns[0].fed.balanceAfter = 37; }) });
  assert.ok(owed.text.includes(' about ' + nxMoney(nxWant(owed.plan)[0].after) + ' to pay Tax'), owed.text);
  assert.ok(owed.html.includes('data-kind="OWED"') && owed.html.includes('data-nx-cell="0.fed.after">$37 to pay<'));
  assert.ok(osBAdv(owed.p).moreText.startsWith('Notes on this plan You would pay what is owed when you file.'));
  osBCheckTable(owed);
  // A refund within the plan's rounding: the exact amount, called as close to even as whole dollars allow.
  const near = osBCopied(Object.assign({}, NX_SINGLE), { status: 'single' }), nw = nxWant(near.plan)[0];
  assert.ok(near.text.startsWith(osBBigWant(near.plan, near.nx.input)), near.text);
  const nearMore = osBAdv(near.p).moreText;
  if (near.plan.headline.after === 'EVEN' && nw.after < 0) assert.ok(nearMore.startsWith('Notes on this plan This is as close to even as whole dollars per paycheck allow.'), nearMore);
  assert.ok(nearMore.startsWith('Notes on this plan ' + osBSentenceWant(near.plan)), nearMore);
  // Nothing to change and nothing to pay directly: the same label (OS4), and the payroll list says "Nothing to change." (OS5).
  const keep = osBCopied(Object.assign({}, NX_SINGLE), { status: 'single', engine: nxPatchedEngine(p => p.returns.forEach(rp => NX_TAX_ORDER.forEach(k => rp[k].people.forEach(f => { f.line = 'NONE'; f.add = 0; f.write = null; })))) });
  assert.ok(keep.text.startsWith('When you file for 2027 in 2028 about '), keep.text);
  assert.strictEqual(keep.p.el('nx-pay-h').textContent, 'What to change in your payroll');
  assert.ok(keep.words(keep.p.el('s0-pp-block').innerHTML + keep.p.el('s0-pp-wait').innerHTML + Object.values(osBPay(keep.p, 0)).flat().join(' ')).includes('Nothing to change.') ||
    Object.values(osBPay(keep.p, 0)).every(rows => rows.length === 0), osBPayText(keep.p, 0));
});
test('simpler result S27, S28 and OS14: married filing separately shows one amount and one table part per return, never added together', () => {
  const r = osBCopied({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000', 'wh-fed': '24,000', 'wh-ny': '7,500', 'wh-nj': '0',
    'sp-wh-fed': '12,000', 'sp-wh-nj': '2,500', 's0-nx-paychecks': '26', 's1-nx-paychecks': '24', 's0-nx-other': 'no' }, { status: 'separate' });
  assert.strictEqual(r.p.ui.nxMode(), 'current');
  const want = nxWant(r.plan);
  assert.strictEqual(want.length, 2, 'two returns');
  assert.ok(r.text.startsWith(osBBigWant(r.plan, r.nx.input)), r.text);
  assert.ok(r.text.startsWith('When you each file for 2027 in 2028 ') && r.text.includes(' Your return: ' + osBAmount(want[0].after) + ' Your spouse\'s return: ' + osBAmount(want[1].after)), r.text);
  const cells = osBCheckTable(r);
  assert.ok(!Object.keys(cells).some(k => /total|^household/.test(k)), 'no total row, nothing added across returns');
  assert.ok(r.text.includes('Your return Federal') && r.text.includes('Your spouse\'s return Federal'), r.text);
  // In "auto" mode too, with the IT-2104 status picked for married filing separately in the payroll list (OS6 (b)).
  osBAuto(r.p);
  assert.strictEqual(r.p.ui.nxMode(), 'auto');
  osBPick(r.p, 's0-pp-itst-single');
  const n = nextRead(r.p);
  assert.strictEqual(r.p.el('s0-nx-it-status').value, 'single');
  assert.ok(n.text.startsWith(osBBigWant(n.plan, n.nx.input)), n.text);
  osBCheckTable(n);
  assert.deepStrictEqual([r.p.el('s0-pp-block').hidden, r.p.el('s1-pp-block').hidden], [false, false], 'one block per person, each from that person\'s return');
});
test('simpler result S27 and OS9: in "auto" mode the big answer is after the routine; incomplete and R1 show the fill-in list, no big answer and no table', () => {
  const r = nextPage(NF_COUPLE);
  const n = osBAdv(r.p), w = nxWant(n.plan)[0];
  assert.ok(n.text.startsWith(osBBigWant(n.plan, n.nx.input)), n.text);
  assert.deepStrictEqual(n.shown.result, osBAmount(w.after));
  assert.ok(n.html.includes('data-mode="auto"'));
  assert.ok(!(n.html + n.more).includes('If you change nothing'), 'S29 only in "current" mode');
  osBCheckTable(n);
  // R1: some tax off the exact route.
  const one = nextPage(Object.assign({}, NF_COUPLE, { 's1-nx-paychecks': '' }));
  assert.ok(one.text.startsWith('To see your plan for 2027, fill in:') && !one.html.includes('nx-big') && !one.html.includes('id="nx-sum"'), one.text);
  assert.ok(one.html.includes('data-kind="NEW_INCOMPLETE"'));
  // Incomplete in "current" mode.
  const inc = osBCopied(Object.assign({}, NX_COUPLE, { 's0-nx-pay': '160,000' }));
  assert.ok(inc.text.startsWith('To see your plan for 2027, fill in:') && !inc.html.includes('nx-big') && !inc.html.includes('id="nx-sum"') && inc.html.includes('data-kind="INCOMPLETE"'), inc.text);
});
test('simpler result S31 and OS7: "Show every box" under "Advanced" holds every entry; the payroll list holds every field of each form, at 0 too, with the same values', () => {
  const r = nextPage(Object.assign({}, NF_COUPLE, { 'dep-6-12': '2' }));
  const n = osBAdv(r.p), p = r.p;
  const full = {};
  const every = /<details class="nx-every"[^]*<\/details>/.exec(p.el('nx-every-box').innerHTML)[0];
  for (const m of every.matchAll(/data-nx-entry="([^"]+)">([^<]*)</g)) full[m[1]] = unescape(m[2]).replace(/\s·$/, '');
  // Every box the page shows for each person is in the full list (R4 to R7), nothing lost.
  for (const id of Object.keys(full)) assert.ok(/-nx-/.test(id), id);
  // You: W-4 six boxes, IT-2104 three (status, lines 1 and 3, no city lines at a New Jersey home), IT-2104.1; your spouse: W-4 six, NJ-W4 four.
  assert.strictEqual(Object.keys(full).length, 6 + 3 + 1 + 6 + 4, 'every box: ' + Object.keys(full).join(', '));
  // OS7: every field of each form, in order, at 0 too; Step 4(a) and 4(b) only above 0; the IT-2104.1 share only below 100.
  const pay0 = plain(osBPay(p, 0)), pay1 = plain(osBPay(p, 1));
  assert.deepStrictEqual(pay0.fed, [['Filing status', 'Married filing jointly', 's0-nx-w4-status'], ['Two jobs box', 'Not checked', 's0-nx-w4-step2'], ['Dependents amount', '$4,600', 's0-nx-w4-step3'],
    ['Extra per paycheck', '$' + p.el('s0-nx-w4-step4c').value, 's0-nx-w4-step4c']]);
  assert.deepStrictEqual(pay0.ny, [['Filing status', 'Married', 's0-nx-it-status'], ['Allowances', p.el('s0-nx-it-line1').value, 's0-nx-it-line1'], ['Extra per paycheck', '$' + p.el('s0-nx-it-line3').value, 's0-nx-it-line3']]);
  assert.deepStrictEqual(pay1.fed, [['Filing status', 'Married filing jointly', 's1-nx-w4-status'], ['Two jobs box', 'Not checked', 's1-nx-w4-step2'], ['Dependents amount', '$0', 's1-nx-w4-step3'],
    ['Extra per paycheck', '$' + p.el('s1-nx-w4-step4c').value, 's1-nx-w4-step4c']]);
  assert.deepStrictEqual(pay1.nj, [['Filing status', 'Married, joint', 's1-nx-nj-box'], ['Rate letter', p.el('s1-nx-nj-rate').value || 'none', 's1-nx-nj-rate'], ['Allowances', '0', 's1-nx-nj-line4'],
    ['Extra per paycheck', '$' + (p.el('s1-nx-nj-line5').value || '0'), 's1-nx-nj-line5']]);
  assert.deepStrictEqual([Object.keys(pay0), Object.keys(pay1)], [['fed', 'ny'].concat(pay0.oth ? ['oth'] : []), ['fed', 'nj']], 'only the groups each person has');
  // Each payroll value is the box's value in "Show every box": the same Step 3, the same extras.
  assert.strictEqual(full['s0-nx-w4-step3'], 'Step 3, dependents and other credits: $4,600');
  for (const i of [0, 1]) assert.ok(full['s' + i + '-nx-w4-step4c'].endsWith(osBPayValue(p, 's' + i + '-nx-w4-step4c') + ' per paycheck') || osBPayValue(p, 's' + i + '-nx-w4-step4c') === '$0', i);
  for (const k of NX_TAX_ORDER) for (const f of n.plan.returns[0][k].people) assert.strictEqual(f.write, null, 'the routine left no write');
  assert.ok(!n.text.includes('Boxes not listed') && !n.html.includes('id="nx-pair"'), 'K5\'s short list is gone');
  assert.ok(n.moreText.includes('Fields not listed are left empty or 0. "Show every box" lists every box of every form.'));
  assert.ok(n.moreText.includes('Set up both payrolls this way: the entries are worked out together.'), 'R8 stays');
  // The fold is closed by default.
  assert.ok(!/<details class="nx-every"[^>]*" open>/.test(every) && every.startsWith('<details class="nx-every" id="nx-every" data-open-key="nx-every"><summary>'));
  // An extra of $0 the plan writes is a real entry (S30's rule, still used by "Show every box").
  assert.strictEqual(r.p.ui.nxRealEntry('w4-step4c', '0', 0), true);
  assert.strictEqual(r.p.ui.nxRealEntry('w4-step4c', '0', undefined), false);
  assert.strictEqual(r.p.ui.nxRealEntry('it-line1', '0'), false);
  assert.strictEqual(r.p.ui.nxRealEntry('it-line1', '2'), true);
});
test('simpler result S32 and OS12: every note is in "Advanced" under "Notes on this plan", written only while it is open; what to fill in stays in view', () => {
  const r = nextPage(Object.assign({}, NX_SINGLE, { 'wh-fed': '30,000' }), { status: 'single' });
  assert.deepStrictEqual([r.p.el('nx-details').open, r.p.el('nx-more').open, r.more], [false, false, ''], '"Details" and "Advanced" closed, nothing written inside');
  const a = osBAdv(r.p);
  assert.ok(!a.html.includes('nx-lines') && a.more.includes('<h3>Notes on this plan</h3><ul class="nx-lines" id="nx-lines">'), a.more);
  assert.ok(a.moreText.indexOf('Notes on this plan') === 0);
  // NEED_PAYCHECKS joins the fill-in list, in view.
  const none = nextPage(Object.assign({}, NX_SINGLE, { 's0-nx-paychecks': '' }), { status: 'single' });
  assert.ok(none.html.includes('id="nx-fill"') && /Enter how many paychecks you will get( in 2027)?\./.test(none.text), none.text);
  assert.ok(!/Enter how many paychecks/.test(osBAdv(none.p).moreText), 'not repeated in "Advanced"');
});
test('one-screen plan OS3: the pay box stays in view with no slider; typing a new pay changes its tag, the big answer, the table and the payroll list at once', () => {
  const r = osBCopied(Object.assign({}, NX_COUPLE, NX_FORMS)), p = r.p, next = panelHtml(p, 'next');
  assert.ok(!next.includes('s0-nx-range') && !next.includes('s0-nx-ctl') && !next.includes('type="range"'), 'no slider and no minus or plus button');
  assert.ok(next.indexOf('id="s0-nx-pay"') >= 0 && next.indexOf('id="s0-nx-pay"') < next.indexOf('id="nx-details"'), 'not inside a fold');
  assert.deepStrictEqual([p.el('s0-nx-pay').value, p.el('s0-nx-pay-tag').textContent], ['150,000', 'same as 2026']);
  const before = nextRead(p), payBefore = [osBPayText(p, 0), osBPayText(p, 1)];
  p.type('s0-nx-pay', '165,000');
  const after = nextRead(p);
  assert.strictEqual(after.nx.input.spouses[0].salary, 165000);
  assert.strictEqual(p.el('s0-nx-pay-tag').textContent, '+10.0%', 'OS3a');
  assert.notStrictEqual(after.shown.result + JSON.stringify(nxWant(after.plan)), before.shown.result + JSON.stringify(nxWant(before.plan)));
  assert.notStrictEqual(nxWant(after.plan)[0].tax, nxWant(before.plan)[0].tax, 'the tax for next year moved');
  assert.ok(after.text.startsWith(osBBigWant(after.plan, after.nx.input)), after.text);
  osBCheckTable(after);
  assert.notDeepStrictEqual([osBPayText(p, 0), osBPayText(p, 1)], payBefore, 'the payroll list follows');
  // The same in "auto" mode (the copied forms are replaced after the question of B9).
  nfDialog(p); osBAuto(p); p.el('nx-replace-go').dispatch('click');
  assert.strictEqual(p.ui.nxMode(), 'auto');
  const n0 = nextRead(p), pay0 = osBPayText(p, 1);
  p.type('s1-nx-pay', '81,000');
  const n1 = nextRead(p);
  assert.strictEqual(p.el('s1-nx-pay-tag').textContent, '-10.0%');
  assert.notStrictEqual(nxWant(n1.plan)[0].tax, nxWant(n0.plan)[0].tax);
  assert.ok(n1.text.startsWith(osBBigWant(n1.plan, n1.nx.input)), n1.text);
  osBCheckTable(n1);
  assert.notStrictEqual(osBPayText(p, 1), pay0, 'the routine reran for the new pay');
});
test('new forms 18: in "auto" mode the boxes and the result list the same amounts, and "Work them out again" changes nothing', () => {
  // The owner's household: joint, New Jersey home, seven children aged 9, two New Jersey jobs, 26 paychecks each.
  const H = { 'dep-6-12': '7', 's0-work': 'NJ', 's0-salary': '150,000', 's0-k401': '20,000', 's0-health': '6,000', 's0-nx-paychecks': '26',
    's1-work': 'NJ', 's1-salary': '100,000', 's1-k401': '20,000', 's1-nx-paychecks': '26' };
  const r = nextPage(H), p = r.p;
  const n = osBAdv(p), first = [nfBoxes(p, 0), nfBoxes(p, 1)];
  // The shown plan is the engine's plan for the boxes as they stand, and it asks for no further change.
  assert.deepStrictEqual(plain(n.plan), plain(nxEngine(n)));
  for (const k of NX_TAX_ORDER) for (const f of n.plan.returns[0][k].people) assert.strictEqual(f.write, null, k + ' ' + f.spouse + ': no write left');
  // Every listed extra equals its box, under "Show every box" and in the payroll list.
  for (const [i, key] of [[0, 'w4-step4c'], [1, 'w4-step4c'], [0, 'nj-line5'], [1, 'nj-line5']]) {
    const id = 's' + i + '-nx-' + key, box = p.el(id).value, m = new RegExp('data-nx-entry="' + id + '">[^:]+: ([^<]*)<').exec(p.el('nx-every-box').innerHTML);
    const zero = box === '' || Number(box.replace(/,/g, '')) === 0;
    assert.strictEqual(m[1].replace(/ ·$/, ''), zero ? 'empty' : '$' + box + ' per paycheck', id);
    assert.strictEqual(osBPayValue(p, id), zero ? '$0' : '$' + box, id + ' in the payroll list');
  }
  // A call on plain entries alone gives a write the repeat lowered: the audit's $127 against $126.
  const x = plain(n.nx.input); x.spouses.forEach(s => { if (s.nextYear && s.nextYear.w4) s.nextYear.w4.step4c = 0; if (s.nextYear && s.nextYear.njw4) s.nextYear.njw4.line5 = 0; });
  const call1 = p.engine.computeTaxes(x).nextYearPlan.returns[0];
  const c1 = Object.fromEntries(['fed', 'nj'].flatMap(k => call1[k].people.filter(f => f.write !== null).map(f => [k + f.spouse, f.write / 100])));
  assert.ok(Object.keys(c1).some(k => { const [tax, i] = [k.slice(0, -1), Number(k.slice(-1))]; const box = Number(p.el('s' + i + '-nx-' + (tax === 'fed' ? 'w4-step4c' : 'nj-line5')).value.replace(/,/g, '')) || 0; return box !== c1[k]; }),
    'this household needs the repeat: ' + JSON.stringify(c1) + ' ' + JSON.stringify(first));
  // A second run: the same boxes.
  p.type('s0-nx-w4-step2', ''); osBRedo(p);
  assert.deepStrictEqual([nfBoxes(p, 0), nfBoxes(p, 1), p.ui.nxMode()], [...first, 'auto']);
});
test('new forms 15: one fixed amount per paycheck in "Advanced" for a state or local tax with one person on its form line', () => {
  const NOTE = 'A fixed amount does not follow a raise or a bonus; change it when your pay changes.';
  const line = (tax, T, P) => tax + ': if your payroll lets you set one fixed amount per paycheck in place of the usual amount, ' + money(Math.ceil(T / P)) +
    ' a paycheck covers the year (' + money(T) + ' over ' + P + ' paychecks, rounded up).';
  const more = (fields, opts) => osBAdv(nextPage(fields, opts).p);
  const r = nextPage(NX_SINGLE, { status: 'single' }), T = r.plan.returns[0].nj.tax;
  assert.ok(T > 0);
  assert.strictEqual(r.more, '', 'nothing written while "Advanced" is closed');
  // Not divisible: rounded up, and the year is covered.
  const P = [26, 24, 52, 12, 27].find(n => T % n !== 0);
  const odd = more(Object.assign({}, NX_SINGLE, { 's0-nx-paychecks': String(P) }), { status: 'single' });
  assert.ok(odd.moreText.includes(line('New Jersey', T, P)), odd.moreText);
  assert.ok(Math.ceil(T / P) * P >= T && Math.ceil(T / P) > T / P);
  assert.strictEqual(odd.moreText.split(NOTE).length, 2, 'the note once');
  assert.ok(odd.moreText.indexOf(line('New Jersey', T, P)) < odd.moreText.indexOf(NOTE));
  // Divisible: one paycheck a year gives exactly T.
  const one = more(Object.assign({}, NX_SINGLE, { 's0-nx-paychecks': '1' }), { status: 'single' });
  assert.ok(one.moreText.includes(line('New Jersey', T, 1)) && one.moreText.includes('(' + money(T) + ' over 1 paychecks'), one.moreText);
  // Never federal.
  assert.ok(!/Federal: if your payroll/.test(odd.moreText));
  // Paychecks blank: not shown, and no note.
  const blank = more(Object.assign({}, NX_SINGLE, { 's0-nx-paychecks': '' }), { status: 'single' });
  assert.ok(!blank.moreText.includes('if your payroll') && !blank.moreText.includes(NOTE));
  // Two people with the New Jersey form: not shown for New Jersey.
  const two = more({ 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '80,000', 's1-salary': '60,000', 'wh-fed': '14,000', 'wh-nj': '3,500', 's0-nx-paychecks': '26', 's1-nx-paychecks': '26' });
  assert.ok(two.plan.returns[0].nj.tax > 0 && !two.moreText.includes('New Jersey: if your payroll'), two.moreText);
  // The default couple: New York has one person on line 3; New Jersey has one person on line 5 (the New York worker has no New Jersey form).
  const def = more(NX_COUPLE), ny = def.plan.returns[0].ny;
  assert.ok(def.moreText.includes(line('New York State', ny.tax, 26)), def.moreText);
  assert.ok(def.moreText.includes(line('New Jersey', def.plan.returns[0].nj.tax, 24)), def.moreText);
  // Nobody with a New Jersey form (a New Jersey home, one New York job): New Jersey is paid directly, no line for it.
  const n1 = more(NF_N1, { status: 'single' });
  assert.ok(!n1.moreText.includes('New Jersey: if your payroll') && n1.moreText.includes('New York State: if your payroll'), n1.moreText);
});
test('new forms B8 and OS1: with no plan the step shows no questions and no answer, and the routine writes nothing', () => {
  const base = loadPage().engine, params = Object.assign({}, base.PARAMS); delete params[2027];
  const gone = nextPage(NF_N2, { status: 'single', engine: Object.assign({}, base, { PARAMS: params }) });
  assert.deepStrictEqual([gone.p.el('nx-ask').hidden, gone.html], [true, ''], 'no questions and no answer');
  assert.deepStrictEqual([gone.p.el('s0-nx-w4-status').value, gone.p.el('s0-nx-w4-step4c').value], ['', ''], 'B8: no routine');
  const throwing = Object.assign({}, base, { computeTaxes: x => { if (x.year === 2027) throw new Error('x'); return base.computeTaxes(x); } });
  const t = nextPage(NF_N2, { status: 'single', engine: throwing });
  assert.deepStrictEqual([t.p.el('nx-ask').hidden, t.html], [true, '']);
});
test('new forms 21.8 and OS8: "auto" saves and exports no form box and no mode; "new" is exported as you.nextYear.formsMode; "current" only with every box empty', () => {
  const storage = memoryStorage();
  const r = nextPage(NF_COUPLE, { storage }), p = r.p;
  const auto = JSON.parse(p.ui.exportText(2026, '2026-12-15')).years['2026'];
  assert.ok(!('formsMode' in auto.you.nextYear) && !('w4' in auto.you.nextYear) && !('it2104' in auto.you.nextYear) && !('njw4' in (auto.spouse.nextYear || {})), JSON.stringify(auto.you.nextYear));
  assert.ok(!JSON.parse(storage.getItem(p.ui.STORAGE_KEY)).years['2026']['nx-mode'], 'not saved in "auto"');
  p.type('s0-nx-it-nypct', '80');
  assert.strictEqual(p.ui.nxMode(), 'new');
  const saved = JSON.parse(storage.getItem(p.ui.STORAGE_KEY));
  assert.deepStrictEqual([saved.version, saved.years['2026']['nx-mode']], [3, 'new']);
  const text = p.ui.exportText(2026, '2026-12-15'), file = JSON.parse(text);
  assert.deepStrictEqual([file.format, file.years['2026'].you.nextYear.formsMode, 'formsMode' in (file.years['2026'].spouse.nextYear || {})], [1, 'new', false]);
  assert.deepStrictEqual(Object.keys(file.years['2026'].you.nextYear).pop(), 'formsMode', 'added after the fields of 20.8.7');
  assert.strictEqual(file.years['2026'].you.nextYear.it2104.nyPercent, 80);
  // Reload: still "new", the same result, no tags (21.8).
  const q = loadPage(null, { storage });
  q.recalc();
  assert.deepStrictEqual([q.ui.nxMode(), plain(q.ui.nxSuggested()), q.el('s0-nx-w4-step4c-sugg').hidden], ['new', [], true]);
  assert.deepStrictEqual(plain(q.ui.w4NextNow().input), plain(nextRead(p).nx.input));
  assert.strictEqual(q.el('nx-result').innerHTML, p.el('nx-result').innerHTML);
  // Import into an empty page: the same input, the same mode, the same bytes.
  const t = loadPage(null, { storage: memoryStorage() });
  const plan = t.ui.planImport(text);
  assert.deepStrictEqual([plan.error, plain(plan.notes)], [undefined, []]);
  t.ui.applyImport(plan, {}); t.ui.switchYear(2026); t.recalc();
  assert.deepStrictEqual([t.ui.nxMode(), t.ui.exportText(2026, '2026-12-15')], ['new', text]);
  // The import review names the mode in words.
  const review = loadPage(null, { storage: memoryStorage() });
  review.ui.applyImport(review.ui.planImport(p.ui.exportText(2026, '2026-12-15').replace('"formsMode": "new"', '"formsMode": "current"')), {});
  const diff = review.ui.planImport(text).years[0].rows.find(x => x.path === 'you.nextYear.formsMode');
  assert.deepStrictEqual(plain(diff), { path: 'you.nextYear.formsMode', label: 'Forms in the plan for next year', now: 'Worked out by the page, or your current forms when copied', file: 'New forms worked out by the page' });
  // "current": written only when every box "Copy my current forms" empties is empty, since a copied entry loads as "current" by itself.
  const c = osBCopied(Object.assign({}, NF_COUPLE, { 's0-nx-it-nypct': '80' })).p;
  assert.ok(!('formsMode' in JSON.parse(c.ui.exportText(2026, '2026-12-15')).years['2026'].you.nextYear), 'a copied entry: not written');
  c.type('s0-nx-it-nypct', '');
  assert.strictEqual(c.ui.nxMode(), 'current');
  assert.strictEqual(JSON.parse(c.ui.exportText(2026, '2026-12-15')).years['2026'].you.nextYear.formsMode, 'current', 'every box empty: written');
  // Per year: another year with nothing saved is "auto", and a copy from this year leaves the mode out.
  t.ui.switchYear(2025);
  assert.strictEqual(t.ui.nxMode(), 'auto');
  t.ui.copyFromYear();
  assert.strictEqual(t.ui.nxMode(), 'auto');
  // Any other value loads by the boxes: a file with form boxes gives "current"; spouse.nextYear.formsMode is never read.
  const odd = JSON.parse(text); odd.years['2026'].you.nextYear.formsMode = 'newer'; odd.years['2026'].spouse.nextYear = Object.assign({}, odd.years['2026'].spouse.nextYear, { formsMode: 'new' });
  const o = loadPage(null, { storage: memoryStorage() }), op = o.ui.planImport(JSON.stringify(odd));
  assert.deepStrictEqual(plain(op.notes), ['1 unknown field was skipped: spouse.nextYear.formsMode', '1 value could not be read and was skipped: 2026 you.nextYear.formsMode']);
  o.ui.applyImport(op, {}); o.ui.switchYear(2026);
  assert.strictEqual(o.ui.nxMode(), 'current');
});
test('new forms OS8: old files and old saved data load as "current" when they hold copied forms, else "auto", and give what they gave before', () => {
  const text = fs.readFileSync(path.join(FIXTURE_DIR, 'format-1-plan-next-year.json'), 'utf8'), data = JSON.parse(text);
  const ui = loadPage(null, { storage: memoryStorage() }).ui;
  ui.applyImport(ui.planImport(text), {});
  const want = { 2025: 'auto', 2026: 'current' };
  for (const y of Object.keys(data.years)) {
    ui.switchYear(Number(y)); ui.recalc();
    assert.strictEqual(ui.nxMode(), want[y], y);
  }
  assert.ok(!ui.exportText('all', data.exported).includes('formsMode'));
  const old = { version: 3, year: 2026, tab: 'next', open: {}, results: {}, years: { 2026: Object.assign({}, NF_COUPLE) } };
  const p = loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(old) }) });
  const n = nextRead(p);
  assert.strictEqual(p.ui.nxMode(), 'auto', 'no copied box: "auto"');
  assert.ok(n.text.startsWith('When you file for 2027 in 2028 about ') && n.html.includes('data-mode="auto"'), n.text);
  const copied = Object.assign({}, old, { years: { 2026: Object.assign({}, NF_COUPLE, NX_FORMS) } });
  const c = loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(copied) }) });
  const cn = nextRead(c);
  assert.strictEqual(c.ui.nxMode(), 'current');
  assert.deepStrictEqual([c.el('s0-nx-it-line1').value, c.el('s1-nx-w4-step4c').value], ['1', '50'], 'the copied forms stay');
  assert.ok(/^When you file for 2027 in 2028 /.test(cn.text) || cn.text.startsWith('To see your plan'), cn.text);
  assert.ok(!cn.html.includes('data-mode="new"') && !cn.html.includes('data-mode="auto"'));
});
test('fixtures: format-1-new-forms.json imports in "new" mode with the routine\'s entries and exports to the same bytes', () => {
  const text = fs.readFileSync(path.join(FIXTURE_DIR, 'format-1-new-forms.json'), 'utf8'), data = JSON.parse(text);
  const t = loadPage(null, { storage: memoryStorage() });
  const plan = t.ui.planImport(text);
  assert.deepStrictEqual([plan.error, plain(plan.notes)], [undefined, []]);
  t.ui.applyImport(plan, {}); t.ui.switchYear(2026);
  const n = nextRead(t);
  assert.strictEqual(data.years['2026'].you.nextYear.formsMode, 'new');
  assert.strictEqual(t.ui.nxMode(), 'new');
  assert.ok(n.text.startsWith('When you file for 2027 in 2028 ') && t.el('nx-pay-h').textContent === 'What to enter in your payroll' && osBPay(t, 0).fed.length >= 4, n.text);
  assert.strictEqual(osBAttn(n), OSB_REDO_LINE + ' Work them out again');
  assert.strictEqual(t.ui.exportText('all', data.exported), text);
  // "Work them out again" writes 100 over the file's 80 (New forms 17) and works the extra amounts out again; from there it gives the
  // same boxes (B1 starts over; 21.10's closing note).
  const before = [nfBoxes(t, 0), nfBoxes(t, 1)];
  assert.strictEqual(before[0]['it-nypct'], '80');
  osBRedo(t);
  const pressed = [nfBoxes(t, 0), nfBoxes(t, 1)];
  assert.deepStrictEqual([pressed[0]['it-nypct'], t.ui.nxMode()], ['100', 'auto']);
  for (const k of Object.keys(before[0])) if (!['it-nypct', 'it-line3'].includes(k)) assert.strictEqual(pressed[0][k], before[0][k], 'you ' + k);
  assert.deepStrictEqual(pressed[1], before[1]);
  t.type('s0-nx-w4-step2', ''); osBRedo(t);
  assert.deepStrictEqual([nfBoxes(t, 0), nfBoxes(t, 1)], pressed);
});

// docs/spec.md 21.3.1 (New forms 16): Form W-4 Step 3 from the dependents on each return. Every expected amount is worked here from
// PARAMS[Y + 1].paycheck.fed.w4Step3 and the engine's own next-year fed_agi, never copied from the page.
function nfStep3Want(p, nx, i, opts = {}) {
  const x = nx.input, G = p.engine.PARAMS[x.year].paycheck.fed.w4Step3, res = p.engine.computeTaxes(plain(x));
  const status = x.filingStatus || 'joint', r = status === 'separate' ? i : 0;
  const deps = status === 'separate' ? x.dependents.filter(d => d.claimedBy === r) : x.dependents;
  const nc = deps.filter(d => d.age < G.childAgeLimit).length, no = deps.length - nc;
  const agi = status === 'separate' ? res.returns[r].values.fed_agi : res.values.fed_agi, limit = G.incomeLimit[status];
  return { nc, no, agi, limit, amount: opts.carry === false ? 0 : (agi * 100 <= limit ? nc * G.perChild + no * G.perOtherDependent : 0), G };
}
const NF_STEP3_NOTE_TAIL = 'The form also lets you add other credits to Step 3. The page leaves them out: Step 4(c) is worked out against your tax after every credit, so 2027 still comes out even.';
test('new forms 16: Step 3 for a joint couple with children and other dependents goes on the higher-paid job; the other form says why it is empty', () => {
  // Two children 6 to 12 (age 9), one aged 14, one aged 17 (not under 17: an other dependent) and one adult.
  const DEPS = { 'dep-6-12': '2', 'dep-13-16': '1', 'dep-17-18': '1', 'dep-adult': '1' };
  const r = nextPage(Object.assign({}, NF_COUPLE, DEPS)), p = r.p;
  const n = osBAdv(p), w = nfStep3Want(p, n.nx, 0), every = osBEvery(p, n);
  assert.deepStrictEqual([w.nc, w.no, w.agi * 100 <= w.limit, w.G.perChild, w.G.perOtherDependent], [3, 2, true, 230000, 50000]);
  assert.strictEqual(w.amount, 3 * 230000 + 2 * 50000);
  assert.deepStrictEqual([p.el('s0-nx-w4-step3').value, p.el('s1-nx-w4-step3').value], ['7,900', '0'], 'the higher-paid person carries it; the other form 0');
  assert.deepStrictEqual(plain(p.ui.nxSuggested()), [], 'OS8: no tag in "auto" mode');
  assert.deepStrictEqual([n.nx.input.spouses[0].nextYear.w4.step3, n.nx.input.spouses[1].nextYear.w4.step3], [7900, 0], 'sent as the box holds it');
  assert.deepStrictEqual(plain(n.nx.step3.byPerson[0]), { carry: true, amount: 790000, nc: 3, no: 2, deps: 5, agi: w.agi, limit: 40000000 });
  assert.ok(every.includes('Step 3, dependents and other credits: $7,900 · Step 4(a)'), every);
  assert.ok(every.includes('Step 3, dependents and other credits: empty (it goes on only one form in a household, the higher-paid job) · Step 4(a)'), every);
  assert.deepStrictEqual([osBPayValue(p, 's0-nx-w4-step3'), osBPayValue(p, 's1-nx-w4-step3')], ['$7,900', '$0']);
  assert.ok(!(n.text + n.moreText).includes('Step 3 is empty because'), n.moreText);
  // The plan is the engine's on the boxes as they stand (call 2), and the exact route still comes out even.
  assert.deepStrictEqual(plain(n.plan), plain(nxEngine(n)));
  assert.ok(['EVEN', 'BACK', 'OWED'].includes(/data-kind="([A-Z_]+)"/.exec(n.html)[1]) && n.html.includes('data-mode="auto"'));
  // M5 in "Advanced".
  assert.ok(n.moreText.includes('Form W-4 Step 3 for you: 3 children under 17 at $2,300 each and 2 other dependents at $500 each, from the dependents entered on this page, ' +
    'as Step 3 of the 2027 form counts them. The form gives these amounts only when total income is $400,000 or less; this page expects ' + money(w.agi) + '. ' +
    'It goes on your form, the higher-paid job, and the other form leaves Step 3 empty. ' + NF_STEP3_NOTE_TAIL), n.moreText);
  assert.strictEqual(n.moreText.split('Form W-4 Step 3 for').length, 2, 'one note: one form carries it');
  // R9 says "other credits".
  assert.ok(!/claiming credits/.test(n.text + n.moreText));
  // B4 in "new" mode: after an edit of another box, Step 3 carries the tag of the box the page wrote.
  p.type('s0-nx-w4-step2', '');
  assert.ok(p.ui.nxSuggested().includes('s0-nx-w4-step3') && p.ui.nxSuggested().includes('s1-nx-w4-step3') && !p.el('s0-nx-w4-step3-sugg').hidden, 'B4: tagged in "new" mode');
  // Next year's pay decides the higher-paid job: the spouse's raise above yours moves Step 3 to the spouse's form.
  const moved = nextPage(Object.assign({}, NF_COUPLE, DEPS, { 's1-nx-pay': '200,000' })).p;
  const m = osBAdv(moved);
  assert.deepStrictEqual([moved.el('s0-nx-w4-step3').value, moved.el('s1-nx-w4-step3').value], ['0', '7,900']);
  assert.ok(m.moreText.includes('Form W-4 Step 3 for your spouse: 3 children under 17') && m.moreText.includes('It goes on your spouse\'s form, the higher-paid job'), m.moreText);
  // Equal pay: "You".
  const tie = nextPage(Object.assign({}, NF_COUPLE, DEPS, { 's1-nx-pay': '150,000' })).p;
  assert.deepStrictEqual([tie.el('s0-nx-w4-step3').value, tie.el('s1-nx-w4-step3').value], ['7,900', '0']);
  // One person with forms in a joint household carries it.
  const one = nextPage(Object.assign({}, NF_COUPLE, DEPS, { 's1-work': 'none', 's1-salary': '' })).p;
  const o = osBAdv(one);
  assert.strictEqual(one.el('s0-nx-w4-step3').value, '7,900');
  assert.ok(!osBEvery(one, o).includes('it goes on only one form') && !o.moreText.includes('the higher-paid job'), o.moreText);
});
test('new forms 16: Step 3 above the income limit, at and around it, with no dependents, and for head of household', () => {
  // Joint, salaries 330,000 and 270,000 (worked case N4) with one child age 9: income above $400,000, so both forms 0.
  const big = nextPage({ 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '330,000', 's1-salary': '270,000', 'wh-fed': '130,000', 'wh-nj': '30,000',
    's0-nx-paychecks': '26', 's1-nx-paychecks': '26', 'dep-6-12': '1' }).p;
  const b = osBAdv(big), w = nfStep3Want(big, b.nx, 0), bEvery = osBEvery(big, b);
  assert.ok(w.agi * 100 > w.limit && w.nc === 1, JSON.stringify(w));
  assert.deepStrictEqual([big.el('s0-nx-w4-step3').value, big.el('s1-nx-w4-step3').value], ['0', '0']);
  // R14 case 2, changed by Near zero 6 (docs/spec.md 21.6 R14, 21.11 N4): above the limit with K = 0 the credits shrink to $0.
  const WHY = 'Step 3 is empty because at the ' + money(w.agi) + ' of total income this page expects for 2027, the credits for your dependents shrink to $0.';
  assert.strictEqual(b.nx.step3.byReturn[0].K, 0);
  assert.ok(bEvery.includes('Step 3, dependents and other credits: empty · Step 4(a)') && b.moreText.includes(WHY), b.moreText);
  assert.strictEqual((b.text + b.moreText).split(WHY).length, 2, 'once, for the form that carries Step 3');
  assert.ok(bEvery.includes('Step 3, dependents and other credits: empty (it goes on only one form in a household, the higher-paid job)'));
  // M5, changed by Near zero 6 (21.7 M5): above the limit with Step 3 0 it does not show; R14 says why Step 3 is empty.
  assert.ok(!b.moreText.includes('Form W-4 Step 3 for'), b.moreText);
  // The limit itself: at the limit the amounts are given, one dollar above they are not (21.3.1 step 5).
  const G = big.engine.PARAMS[2027], x = plain(b.nx.input);
  const at = agi => big.ui.nxStep3Plan(x, { values: { fed_agi: agi } }, G).byPerson[0].amount;
  assert.deepStrictEqual([at(400000), at(400001), at(399999)], [230000, 0, 230000]);
  // Head of household: the filer, at the $200,000 limit; a 17-year-old counts as an other dependent.
  const hoh = nextPage(Object.assign({}, NF_N2, { 'dep-u6': '1', 'dep-17-18': '1' }), { status: 'hoh' }).p;
  const h = osBAdv(hoh), hw = nfStep3Want(hoh, h.nx, 0);
  assert.deepStrictEqual([hw.nc, hw.no, hw.limit, hw.amount], [1, 1, 20000000, 280000]);
  assert.deepStrictEqual([hoh.el('s0-nx-w4-status').value, hoh.el('s0-nx-w4-step3').value], ['hoh', '2,800']);
  assert.ok(osBEvery(hoh, h).includes('Step 3, dependents and other credits: $2,800 ·') && !osBEvery(hoh, h).includes('it goes on only one form'), osBEvery(hoh, h));
  assert.deepStrictEqual([osBPayValue(hoh, 's0-nx-w4-status'), osBPayValue(hoh, 's0-nx-w4-step3')], ['Head of household', '$2,800']);
  assert.ok(h.moreText.includes('Form W-4 Step 3 for you: 1 child under 17 at $2,300 each and 1 other dependent at $500 each') &&
    h.moreText.includes('only when total income is $200,000 or less') && !h.moreText.includes('the higher-paid job') && h.moreText.includes(NF_STEP3_NOTE_TAIL), h.moreText);
  // Single above $200,000 with a child: 0, and the credit is $0 there.
  const rich = nextPage({ 's0-work': 'NJ', 's0-salary': '260,000', 'wh-fed': '60,000', 'wh-nj': '14,000', 's0-nx-paychecks': '26', 'dep-u6': '1' }, { status: 'single' }).p;
  const rr = osBAdv(rich), rw = nfStep3Want(rich, rr.nx, 0);
  assert.ok(rw.agi * 100 > 20000000);
  assert.strictEqual(rich.el('s0-nx-w4-step3').value, '0');
  // R14 case 2, changed by Near zero 6 (21.6 R14): K = 0 at this income (single phase-out from $200,000).
  assert.ok(rr.moreText.includes('Step 3 is empty because at the ' + money(rw.agi) + ' of total income this page expects for 2027, the credits for your dependents shrink to $0.'), rr.moreText);
  // No dependents: 0, sentence (1), no M5 note.
  const none = nextPage(NF_N2, { status: 'single' }).p;
  const z = osBAdv(none);
  assert.strictEqual(none.el('s0-nx-w4-step3').value, '0');
  assert.ok(z.moreText.includes('Step 3 is empty because no dependents are entered on this page.') && !z.moreText.includes('Form W-4 Step 3 for'), z.moreText);
  // The plan for 2026 (2025 selected) uses the 2026 form's $2,200.
  const y25 = nextPage(Object.assign({}, NF_N2, { 'dep-6-12': '2' }), { status: 'single', year: 2025 }).p;
  assert.strictEqual(y25.el('s0-nx-w4-step3').value, '4,400');
});
test('new forms 16: married filing separately, each person\'s own return by who claims the dependents', () => {
  const SEP = Object.assign({}, NF_COUPLE, { 'dep-6-12': '2', 'dep-adult': '1', 'sp-wh-fed': '9,000', 'sp-wh-nj': '2,500', 'wh-nj': '0' });
  const run = claims => {
    const p = nextPage(Object.assign({}, SEP, claims), { status: 'separate' }).p;
    osBPick(p, 's0-pp-itst-single');   // 21.3 leaves it for the person (OS6 (b)); the routine keeps the pick (B1)
    return { p, n: osBAdv(p) };
  };
  // The children claimed by the spouse, the adult by you: each form carries its own return's amount.
  const a = run({ 'claim-dep-6-12': '1', 'claim-dep-adult': '0' });
  assert.strictEqual(a.p.el('s0-nx-it-status').value, 'single');
  assert.deepStrictEqual(plain(a.n.nx.input.dependents.map(d => [d.age, d.claimedBy])), [[9, 1], [9, 1], [30, 0]]);
  const w0 = nfStep3Want(a.p, a.n.nx, 0), w1 = nfStep3Want(a.p, a.n.nx, 1);
  assert.deepStrictEqual([w0.nc, w0.no, w1.nc, w1.no, w0.limit, w1.limit], [0, 1, 2, 0, 20000000, 20000000]);
  assert.deepStrictEqual([w0.amount, w1.amount], [50000, 460000], JSON.stringify([w0, w1]));
  assert.deepStrictEqual([a.p.el('s0-nx-w4-step3').value, a.p.el('s1-nx-w4-step3').value], ['500', '4,600']);
  assert.ok(a.n.moreText.includes('Form W-4 Step 3 for you: 0 children under 17 at $2,300 each and 1 other dependent at $500 each') &&
    a.n.moreText.includes('Form W-4 Step 3 for your spouse: 2 children under 17 at $2,300 each and 0 other dependents at $500 each') &&
    !a.n.moreText.includes('the higher-paid job'), a.n.moreText);
  assert.ok(!osBEvery(a.p, a.n).includes('it goes on only one form'), osBEvery(a.p, a.n));
  // Everyone claimed by the spouse: your Step 3 is 0 and says no dependent is claimed on your return.
  const b = run({ 'claim-dep-6-12': '1', 'claim-dep-adult': '1' });
  assert.deepStrictEqual([b.p.el('s0-nx-w4-step3').value, b.p.el('s1-nx-w4-step3').value], ['0', '5,100']);
  assert.ok(b.n.moreText.includes('Step 3 is empty because no dependents entered on this page are claimed on your return.'), b.n.moreText);
  // Automatic split: the page reads the claimant each dependent is sent with.
  const c = run({});
  const sent = c.n.nx.input.dependents.map(d => d.claimedBy);
  assert.ok(sent.every(v => v === 0 || v === 1), JSON.stringify(sent));
  for (const i of [0, 1]) assert.strictEqual(c.p.el('s' + i + '-nx-w4-step3').value, (v => v ? Number(v / 100).toLocaleString('en-US') : '0')(nfStep3Want(c.p, c.n.nx, i).amount), 'automatic ' + i);
  // A dependent sent with no claimant goes to the engine's default claimant, read off its federal credit count.
  const x = plain(c.n.nx.input); x.dependents.forEach(d => delete d.claimedBy);
  const res = c.p.engine.computeTaxes(plain(x)), s = c.p.ui.nxStep3Plan(x, res, c.p.engine.PARAMS[2027]);
  const counts = [0, 1].map(r => res.detail.returns[r].federal.schedule8812[4] + res.detail.returns[r].federal.schedule8812[6]);
  assert.deepStrictEqual([s.byPerson[0].deps, s.byPerson[1].deps], counts);
});
test('new forms 16 and 17: the routine replaces a typed Step 3 and a typed percentage; "Copy my current forms" empties both; export then import keeps the amount', () => {
  const DEPS = { 'dep-6-12': '2' };
  // From "current" mode: a typed Step 3 or percentage asks first (B9); Replace writes the rule's amount and 100.
  const r = osBCopied(Object.assign({}, NF_COUPLE, DEPS, { 's0-nx-w4-step3': '1,000', 's0-nx-it-nypct': '0' })), p = r.p, d = nfDialog(p);
  osBAuto(p);
  assert.strictEqual(d.open, true);
  p.el('nx-replace-go').dispatch('click');
  assert.deepStrictEqual([p.el('s0-nx-w4-step3').value, p.el('s0-nx-it-nypct').value, p.ui.nxMode()], ['4,600', '100', 'auto']);
  // Only a percentage typed: still asks (it is replaced too); only an other-state answer: never asks.
  const pct = osBCopied(Object.assign({}, NF_COUPLE, { 's0-nx-it-nypct': '0' })).p, dp = nfDialog(pct);
  osBAuto(pct);
  assert.strictEqual(dp.open, true, 'a typed 0 counts');
  dp.dispatch('cancel');
  assert.deepStrictEqual([pct.el('s0-nx-it-nypct').value, pct.ui.nxMode()], ['0', 'current'], 'Keep mine keeps it');
  // "new" mode: a typed Step 3 is replaced by "Work them out again" without asking.
  p.type('s0-nx-w4-step3', '9,999'); p.type('s1-nx-w4-step3', '300');
  assert.ok(p.ui.nxMode() === 'new' && !p.ui.nxSuggested().includes('s0-nx-w4-step3'));
  osBRedo(p);
  assert.deepStrictEqual([d.open, p.el('s0-nx-w4-step3').value, p.el('s1-nx-w4-step3').value, p.ui.nxMode()], [false, '4,600', '0', 'auto']);
  // A Step 3 that no longer fits keeps the plan right (B7): Step 4(c)'s write is worked out with Step 3 as the box holds it.
  p.type('s0-nx-w4-step3', '9,999');
  const kept = osBAdv(p);
  assert.ok(osBEvery(p, kept).includes('Step 3, dependents and other credits: $9,999 ·') && osBPayValue(p, 's0-nx-w4-step3') === '$9,999', osBEvery(p, kept));
  assert.deepStrictEqual(plain(kept.plan), plain(nxEngine(kept)));
  // Export then import in "new" mode: Step 3 is saved as w4.step3, like a typed amount.
  osBRedo(p); p.type('s1-nx-w4-step3', '0');
  assert.strictEqual(p.ui.nxMode(), 'new');
  const text = p.ui.exportText(2026, '2026-12-15'), file = JSON.parse(text);
  assert.deepStrictEqual([file.years['2026'].you.nextYear.w4.step3, file.years['2026'].spouse.nextYear.w4.step3, file.years['2026'].you.nextYear.it2104.nyPercent], [4600, 0, 100]);
  const t = loadPage(null, { storage: memoryStorage() });
  t.ui.applyImport(t.ui.planImport(text), {}); t.ui.switchYear(2026); t.recalc();
  assert.deepStrictEqual([t.el('s0-nx-w4-step3').value, t.ui.nxSuggested().length, t.ui.exportText(2026, '2026-12-15')], ['4,600', 0, text]);
  assert.deepStrictEqual(plain(t.ui.w4NextNow().plan), plain(nextRead(p).plan));
  assert.ok(osBAdv(t).moreText.includes('Form W-4 Step 3 for you: 2 children under 17'), 'M5 reads the dependents, not tags, so it shows after a reload');
  // "Copy my current forms" empties Step 3 and the percentage with every other box the routine fills.
  osBCopy(p);
  assert.deepStrictEqual([p.el('s0-nx-w4-step3').value, p.el('s1-nx-w4-step3').value, p.el('s0-nx-it-nypct').value, p.ui.nxMode()], ['', '', '', 'current']);
  // The plan's provisional list (S25, in "Advanced") names the draft Step 3 amounts (item 24).
  const adv = osBAdv(p).moreText;
  assert.ok(adv.includes('Form W-4 for 2027, Step 3: the amounts per child and per other dependent and the income limit are from the draft form'), adv);
});

// docs/spec.md 21.3.1 steps 7 to 11 (Near zero 1 to 6): Step 3 rises from the printed amount toward the child credits the return expects,
// to the most that keeps the federal balance at or below minus the extra Medicare. Worked cases 21.11 N5 to N11 through the real routine.
// One earner (spouse not working), NJ home and job, joint unless said; `pay` is next year's pay, `kids` children aged 9.
const NZ = (pay, kids, more = {}) => Object.assign({ 's0-work': 'NJ', 's1-work': 'none', 's1-salary': '', 's0-salary': pay, 'wh-fed': '60,000', 'wh-nj': '20,000',
  's0-nx-paychecks': '26', 'dep-6-12': String(kids) }, more);
// Run the routine as "Work them out again" does (20.8.11 OS8, OS11 (b)) and count the engine calls and the time it took.
function nzPress(p) {
  const E = p.ctx.TaxEngine, real = E.computeTaxes;
  let calls = 0;
  E.computeTaxes = function (x) { calls++; return real.call(this, x); };
  const t0 = process.hrtime.bigint();
  try { osBRedo(p); } finally { E.computeTaxes = real; }
  return { calls, ms: Number(process.hrtime.bigint() - t0) / 1e6 };
}
// The probe calls of 21.3.1 step 10 alone, on the boxes as step 1 leaves them, with the amounts the search gives.
function nzSearch(p) {
  const n = nextRead(p), x = plain(n.nx.input);
  x.spouses.forEach(s => { if (s.nextYear && s.nextYear.w4) s.nextYear.w4.step3 = 0; });
  const E = p.ctx.TaxEngine, real = E.computeTaxes, s = p.ui.nxStep3Plan(x, real(plain(x)), E.PARAMS[x.year]);
  let calls = 0;
  E.computeTaxes = function (y) { calls++; return real.call(this, y); };
  try { return { amounts: plain(p.ui.nxStep3Search(x, s)), calls, s: plain(s) }; } finally { E.computeTaxes = real; }
}
const nzFed = (n, r = 0) => n.plan.returns[r].fed;
const NZ_OTHER = 'Claiming other credits on the new form is your own choice, which the page cannot work out for you.';
const NZ_MEDICARE = m => 'About ' + m + ' of it is extra Medicare tax that an employer must take out of pay above $200,000 even when your return owes less of it; ' +
  'you cannot ask the employer to stop, so it comes back when you file.';
const NZ_FULL = 'Step 3 already holds all the credits for your dependents that this page expects for 2027, so it cannot go higher.';
test('near zero, case N5: seven children, one earner at $424,000: Step 3 $14,900, federal $450 back, every text; working them out again changes nothing', () => {
  const p = nextPage(NZ('424,000', 7)).p;
  const press = nzPress(p);
  const n = osBAdv(p), v = n.nx.step3 && plain(n.nx.step3.byReturn);
  // 21.3.1 steps 8 and 9: K = 7 x 2,300 - 50 x 24 = 14,900; M = 2,016 - 1,566 = 450; A = 0 above the limit.
  assert.deepStrictEqual(v, [{ r: 0, carrier: 0, K: 1490000, M: 450 }]);
  assert.strictEqual(n.nx.step3.byPerson[0].amount, 0);
  assert.strictEqual(p.el('s0-nx-w4-step3').value, '14,900');
  assert.deepStrictEqual([p.ui.nxMode(), plain(p.ui.nxSuggested())], ['auto', []], 'OS8: "auto", no tag');
  // Call 1: federal OVER_WITHHELD NO_EXTRA_ON_FORM, balance -450, no write; New Jersey -3,120; big answer -450 - 3,120.
  const f = nzFed(n);
  assert.deepStrictEqual([f.status, f.reason, f.balance, f.tolerance, f.people.every(x => x.write === null)], ['OVER_WITHHELD', 'NO_EXTRA_ON_FORM', -450, 25, true]);
  assert.deepStrictEqual([n.plan.returns[0].nj.status, n.plan.returns[0].nj.balance], ['OVER_WITHHELD', -3120]);
  assert.ok(n.text.includes('about $3,570 back'), n.text);
  // The boxes and the result agree: the shown plan is the engine's on the boxes as they stand, and it lists no write.
  assert.deepStrictEqual(plain(n.plan), plain(nxEngine(n)));
  assert.strictEqual(n.nx.input.spouses[0].nextYear.w4.step3, 14900, 'sent as the box holds it');
  // The payroll list, M5 and R9 word for word (21.11 N5).
  assert.strictEqual(osBPayValue(p, 's0-nx-w4-step3'), '$14,900');
  assert.ok(n.moreText.includes('Form W-4 Step 3 for you: $14,900. The form prints amounts for 7 children under 17 and 0 other dependents only when total income is ' +
    '$400,000 or less, and this page expects $424,000 for 2027. Above that the credits for these dependents get smaller but do not stop: this page expects $14,900 of ' +
    'them on your 2027 return, and federal rules let you count on Step 3 the credits you reasonably expect to claim. The page puts all of it on Step 3. ' +
    'Other credits, such as the credit for child care, are left out of Step 3.'), n.moreText);
  assert.ok(n.moreText.includes('Federal: the new forms already take out about $450 more than needed, which comes back when you file. ' + NZ_MEDICARE('$450') + ' ' +
    NZ_FULL + ' ' + NZ_OTHER), n.moreText);
  assert.ok(!(n.text + n.moreText).includes('Step 3 is empty because'), n.moreText);
  // Engine calls per run: one for I, K and M, then 1 + ceil(log2(U - A + 1)) = 15 probes (21.3.1 step 11), then B2 and B3 and the
  // result. The probes alone, counted on their own, stay within the cap; the run stays responsive.
  const sr = nzSearch(p);
  assert.deepStrictEqual(sr.amounts, { 0: 14900 });
  assert.ok(sr.calls <= 1 + Math.ceil(Math.log2(14900 + 1)) && sr.calls <= 16, 'probe calls ' + sr.calls);
  assert.ok(press.calls <= 1 + 16 + 1 + 21 + 2, 'calls per run ' + press.calls);
  assert.ok(press.ms < 2000, 'run took ' + press.ms + ' ms');
  console.log('    N5 run: ' + press.calls + ' engine calls (' + sr.calls + ' probes), ' + press.ms.toFixed(0) + ' ms');
  // Before Near zero 1 (Step 3 0, typed under "Advanced"): federal -15,350, big answer "about $18,470 back".
  p.type('s0-nx-w4-step3', '0');
  const old = nextRead(p);
  assert.deepStrictEqual([nzFed(old).balance, old.text.includes('about $18,470 back'), p.ui.nxMode()], [-15350, true, 'new']);
  // Working them out again gives the same boxes and the same result, twice.
  nzPress(p);
  const once = [nfBoxes(p, 0), nextRead(p).html];
  nzPress(p);
  assert.deepStrictEqual([nfBoxes(p, 0), nextRead(p).html], once);
  assert.strictEqual(p.el('s0-nx-w4-step3').value, '14,900');
});
test('near zero, cases N6 and N7: just below and just above the $400,000 limit; changing the pay box across it reruns the routine by itself', () => {
  // N6: 399,000, A = K = 16,100: the printed amount, federal -450 with sentences (a) and (c). No press: "auto" fills the boxes (OS8).
  const b = nextPage(NZ('399,000', 7)).p;
  const nb = osCOpen(b);
  assert.deepStrictEqual([b.ui.nxMode(), plain(b.ui.nxSuggested())], ['auto', []], 'OS8: no tags in "auto"');
  assert.deepStrictEqual([b.el('s0-nx-w4-step3').value, nzFed(nb).balance, nzFed(nb).reason], ['16,100', -450, 'NO_EXTRA_ON_FORM']);
  assert.deepStrictEqual(osCPay(b, 0, 'fed').filter(r => r[0] === 'Dependents amount'), [['Dependents amount', '$16,100']]);
  assert.deepStrictEqual(plain(nb.nx.step3.byReturn), [{ r: 0, carrier: 0, K: 1610000, M: 450 }]);
  assert.ok(nb.moreText.includes('Federal: the new forms already take out about $450 more than needed, which comes back when you file. ' + NZ_MEDICARE('$450') + ' ' +
    NZ_FULL + ' ' + NZ_OTHER), nb.moreText);
  assert.ok(nb.moreText.includes('Form W-4 Step 3 for you: 7 children under 17 at $2,300 each and 0 other dependents at $500 each'), 'M5 at or below the limit is unchanged');
  // U = A: no probe call is needed.
  assert.deepStrictEqual([nzSearch(b).amounts, nzSearch(b).calls], [{ 0: 16100 }, 0]);
  // N7: 401,000: K = 16,100 - 50 = 16,050; the outcome stays -450.
  const a = nextPage(NZ('401,000', 7)).p;
  const na = osCOpen(a);
  assert.deepStrictEqual([a.el('s0-nx-w4-step3').value, nzFed(na).balance], ['16,050', -450]);
  assert.deepStrictEqual(plain(na.nx.step3.byReturn), [{ r: 0, carrier: 0, K: 1605000, M: 450 }]);
  assert.ok(na.moreText.includes('Form W-4 Step 3 for you: $16,050. The form prints amounts for 7 children under 17'), na.moreText);
  // The pay box: this year 396,000, Step 3 the printed 16,100; typing 404,000 (above the limit) changes the routine key, so the routine
  // runs by itself (OS8) and moves Step 3 to the credits the return expects there (16,100 - 50 x 4 = 15,900), not to 0.
  const s = nextPage(NZ('396,000', 7)).p;
  assert.strictEqual(s.el('s0-nx-w4-step3').value, '16,100');
  s.type('s0-nx-pay', '404,000');
  const again = nextRead(s), K = again.nx.step3.byReturn[0].K;
  assert.strictEqual(s.ui.nxMode(), 'auto', 'the pay box is not a form box');
  assert.strictEqual(K, 1590000);
  assert.ok(nzFed(again).balance <= -again.nx.step3.byReturn[0].M, String(nzFed(again).balance));
  assert.strictEqual(s.el('s0-nx-w4-step3').value, Number(again.nx.input.spouses[0].nextYear.w4.step3).toLocaleString('en-US'));
  assert.ok(Number(again.nx.input.spouses[0].nextYear.w4.step3) > 0 && Number(again.nx.input.spouses[0].nextYear.w4.step3) <= K / 100);
  assert.deepStrictEqual(plain(again.plan), plain(nxEngine(again)), 'the boxes and the result agree');
  // And back below: the printed amount again, with no press.
  s.type('s0-nx-pay', '396,000');
  nextRead(s);
  assert.strictEqual(s.el('s0-nx-w4-step3').value, '16,100');
});
// 20.8.11 OS12: notes, "Show every box" and "Compare with 2026" are rendered only while "Details" and "Advanced" are open.
function osCOpen(p) {
  p.el('nx-details').open = true; p.el('nx-more').open = true;
  const n = nextRead(p);
  n.every = n.words(p.el('nx-every-box').innerHTML); n.everyHtml = p.el('nx-every-box').innerHTML; n.cy = p.el('cy-box').innerHTML;
  return n;
}
// OS8: "Worked out by the page" (or "Work them out again") runs the routine; counts the engine calls and the time it took.
function osCRun(p) {
  const E = p.ctx.TaxEngine, real = E.computeTaxes;
  let calls = 0;
  E.computeTaxes = function (x) { calls++; return real.call(this, x); };
  const t0 = process.hrtime.bigint();
  try { p.ui.nxFill(); } finally { E.computeTaxes = real; }
  return { calls, ms: Number(process.hrtime.bigint() - t0) / 1e6 };
}
// OS7: the rows of person i's payroll group g ('fed', 'ny', 'nyc', 'yk', 'nj') as [field, value].
function osCPay(p, i, g) {
  return [...p.el('s' + i + '-pp-' + g + '-rows').innerHTML.matchAll(/<dt>([^<]*)<\/dt><dd>([^<]*)<\/dd>/g)].map(m => [unescape(m[1]), unescape(m[2])]);
}
const osCRow = (p, i, g, field) => (osCPay(p, i, g).find(r => r[0] === field) || [field, null])[1];
test('near zero, case N8: the search stops below the credit, $4,545, and says one dollar more would leave tax to pay', () => {
  const p = nextPage(NZ('401,000', 2)).p;
  const run = osCRun(p);
  const n = osCOpen(p);
  assert.deepStrictEqual(plain(n.nx.step3.byReturn), [{ r: 0, carrier: 0, K: 455000, M: 450 }]);
  assert.strictEqual(p.el('s0-nx-w4-step3').value, '4,545');
  assert.strictEqual(osCRow(p, 0, 'fed', 'Dependents amount'), '$4,545');
  assert.deepStrictEqual([nzFed(n).status, nzFed(n).balance], ['OVER_WITHHELD', -455]);
  // b(4,546) = -442 > -450 (21.11 N8).
  const x = plain(n.nx.input); x.spouses[0].nextYear.w4.step3 = 4546;
  assert.strictEqual(p.engine.computeTaxes(x).nextYearPlan.returns[0].fed.balance, -442);
  assert.ok(n.moreText.includes('Federal: the new forms already take out about $455 more than needed, which comes back when you file. ' + NZ_MEDICARE('$450') +
    ' One dollar more on Step 3 would leave tax to pay when you file. ' + NZ_OTHER), n.moreText);
  assert.ok(n.moreText.includes('this page expects $4,550 of them on your 2027 return, and federal rules let you count on Step 3 the credits you reasonably expect to claim. ' +
    'The page puts $4,545 of it on Step 3, the most that leaves no tax to pay when you file. Other credits, such as the credit for child care, are left out of Step 3.'), n.moreText);
  const sr = nzSearch(p);
  assert.ok(sr.calls <= 1 + Math.ceil(Math.log2(4550 + 1)), 'probe calls ' + sr.calls);
  assert.ok(run.ms < 2000, run.ms + ' ms');
  // A Step 3 the person typed lower afterwards (under "Advanced": "new" mode) is never called "the most" (one check call on the shown boxes).
  p.type('s0-nx-w4-step3', '4,000');
  const t = osCOpen(p);
  assert.strictEqual(p.ui.nxMode(), 'new');
  assert.ok(!t.moreText.includes('One dollar more on Step 3') && !t.moreText.includes('the most that leaves no tax to pay'), t.moreText);
});
test('near zero, case N9: two earners need an extra: Step 3 stays empty and R14 says why', () => {
  const p = nextPage({ 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '380,000', 's1-salary': '30,000', 'wh-fed': '70,000', 'wh-nj': '20,000',
    's0-nx-paychecks': '26', 's1-nx-paychecks': '26', 'dep-6-12': '3' }).p;
  const n = osCOpen(p), f = nzFed(n);
  assert.deepStrictEqual(plain(n.nx.step3.byReturn), [{ r: 0, carrier: 0, K: 640000, M: 180 }]);
  assert.deepStrictEqual([p.el('s0-nx-w4-step3').value, p.el('s1-nx-w4-step3').value], ['0', '0']);
  // B2 wrote Step 4(c) $23 and $2; the payroll lists them and the result comes out at -18.
  assert.deepStrictEqual([p.el('s0-nx-w4-step4c').value, p.el('s1-nx-w4-step4c').value, f.balanceAfter], ['23', '2', -18]);
  assert.deepStrictEqual([osCPay(p, 0, 'fed'), osCPay(p, 1, 'fed')].map(g => g.filter(r => /Dependents|Extra/.test(r[0]))),
    [[['Dependents amount', '$0'], ['Extra per paycheck', '$23']], [['Dependents amount', '$0'], ['Extra per paycheck', '$2']]]);
  // R14's sentence is a note under "Advanced" (OS5); "Show every box" says why the other form is empty.
  assert.ok(n.moreText.includes('Step 3 is empty because your forms need an extra amount on Step 4(c) to cover your federal tax; putting the $6,400 of credits this page ' +
    'expects for your dependents on Step 3 would only make that extra larger by the same amount.'), n.moreText);
  assert.ok(!n.text.includes('Step 3 is empty because'), 'not in the answer');
  assert.ok(n.every.includes('Step 3, dependents and other credits: empty (it goes on only one form in a household, the higher-paid job)'), n.every);
  assert.ok(!n.moreText.includes('Form W-4 Step 3 for'), 'M5 does not show above the limit with Step 3 0');
  assert.deepStrictEqual(nzSearch(p).amounts, { 0: 0, 1: 0 });
  // R14 case 4: the same household with no extra on any Step 4(c) and no federal write: only extra Medicare comes back.
  const quiet = Object.assign({}, n.nx, { plan: plain(n.plan) });
  quiet.plan.returns[0].fed.people.forEach(x => { x.write = null; });
  p.el('s0-nx-w4-step4c').value = '0'; p.el('s1-nx-w4-step4c').value = '';
  assert.strictEqual(p.ui.nxStep3Text(quiet, 0), 'Step 3 is empty because your forms take out no more federal income tax than needed; what comes back is extra Medicare tax, which Step 3 is not for.');
  assert.strictEqual(p.ui.nxStep3Text(quiet, 1), '', 'only the form that carries Step 3');
});
test('near zero, case N10: married filing separately, each return searched on its own', () => {
  const p = nextPage({ 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '230,000', 's1-salary': '60,000', 'wh-fed': '40,000', 'wh-nj': '10,000', 'sp-wh-fed': '3,000',
    'sp-wh-nj': '1,000', 's0-nx-paychecks': '26', 's1-nx-paychecks': '26', 'dep-6-12': '1', 'dep-u6': '1', 'dep-13-16': '1',
    'claim-dep-6-12': '0', 'claim-dep-u6': '0', 'claim-dep-13-16': '1' }, { status: 'separate' }).p;
  const run = osCRun(p);
  const n = osCOpen(p);
  assert.deepStrictEqual(plain(n.nx.input.dependents.map(d => [d.age, d.claimedBy])).sort(), [[14, 1], [3, 0], [9, 0]].sort());
  assert.deepStrictEqual(plain(n.nx.step3.byReturn), [{ r: 0, carrier: 0, K: 310000, M: 0 }, { r: 1, carrier: 1, K: 230000, M: 0 }]);
  assert.deepStrictEqual([p.el('s0-nx-w4-step3').value, p.el('s1-nx-w4-step3').value], ['2,419', '2,300']);
  assert.deepStrictEqual([osCRow(p, 0, 'fed', 'Dependents amount'), osCRow(p, 1, 'fed', 'Dependents amount')], ['$2,419', '$2,300'], 'OS14: each block from its own return');
  assert.deepStrictEqual([nzFed(n, 0).status, nzFed(n, 0).reason, nzFed(n, 0).balance], ['OVER_WITHHELD', 'NO_EXTRA_ON_FORM', -6]);
  // Return B: b(2,300) = 3 > 0, so the printed amount and Step 4(c) $1, balanceAfter -23.
  assert.deepStrictEqual([p.el('s1-nx-w4-step4c').value, nzFed(n, 1).balanceAfter], ['1', -23]);
  assert.ok(n.moreText.includes('Federal, your return: the new forms already take out about $6 more than needed, which comes back when you file. ' +
    'One dollar more on Step 3 would leave tax to pay when you file. ' + NZ_OTHER), n.moreText);
  const sr = nzSearch(p);
  assert.deepStrictEqual(sr.amounts, { 0: 2419, 1: 2300 });
  assert.ok(sr.calls <= 1 + Math.ceil(Math.log2(3100 + 1)), 'the two returns share each call: ' + sr.calls);
  assert.ok(run.ms < 2000, run.ms + ' ms');
  assert.deepStrictEqual(plain(n.plan), plain(nxEngine(n)));
});
test('near zero, case N11: head of household, credit partly refundable: the printed amount stays and R9 says no tax is taken out', () => {
  const p = nextPage({ 's0-work': 'NJ', 's0-salary': '40,000', 'wh-fed': '0', 'wh-nj': '500', 's0-nx-paychecks': '26', 'dep-6-12': '4' }, { status: 'hoh' }).p;
  const n = osCOpen(p);
  assert.deepStrictEqual(plain(n.nx.step3.byReturn), [{ r: 0, carrier: 0, K: 713300, M: 0 }]);
  assert.strictEqual(p.el('s0-nx-w4-step3').value, '9,200');
  assert.strictEqual(osCRow(p, 0, 'fed', 'Dependents amount'), '$9,200');
  assert.deepStrictEqual([nzFed(n).projected, nzFed(n).balance], [0, -10885]);
  assert.ok(n.moreText.includes('Federal: about $10,885 comes back when you file. The new forms take out no federal income tax at all, so nothing more can come off; ' +
    'the rest is credits paid to you when you file. ' + NZ_OTHER), n.moreText);
  // K < A: U = A, so no probe call (21.3.1 step 11).
  const sr = nzSearch(p);
  assert.deepStrictEqual([sr.amounts, sr.calls], [{ 0: 9200 }, 0]);
});

// docs/spec.md 21.3.3 to 21.3.5 (State allowances 1 to 6): the routine fills Form IT-2104 lines 1 and 2 from the worksheet count, down to
// the largest count that leaves no tax to pay, and the NJ-W4 line 3 letter from the wage chart. Worked cases 21.11 N12 to N19 through
// the routine as it runs by itself in "auto" mode (20.8.11 OS8); every paycheck every two weeks. Ages are the page's groups (under 6 is
// sent as 3, 6 to 12 as 9), which fall in the same credit brackets as the cases' own ages.
const SA_OTHER = 'Allowances for other credits on the form\'s worksheet are your own choice, which the page cannot work out for you.';
const SA_OVER14 = 'This form claims more than 14 allowances, so your employer must send a copy to New York State, which may ask you to show you are entitled to them.';
const saTax = (n, k, r = 0) => n.plan.returns[r][k];
// One next-year call on the shown input with one form box changed (the probes of 21.3.3 step 17).
function saProbe(n, i, form, key, v) { const x = plain(n.nx.input); x.spouses[i].nextYear[form][key] = v; return n.p.engine.computeTaxes(x).nextYearPlan; }
// Type the household ("auto": the routine runs by itself, no tags), check the shown plan is the engine's on the boxes, that running the
// routine again ("Worked out by the page", OS8) changes nothing, and return the read with "Details" and "Advanced" open.
function saPress(fields, opts) {
  const p = nextPage(fields, opts).p;
  assert.deepStrictEqual([p.ui.nxMode(), plain(p.ui.nxSuggested())], ['auto', []], 'OS8: "auto", no tags');
  const n = osCOpen(p);
  assert.deepStrictEqual(plain(n.plan), plain(nxEngine(n)), 'the shown plan is the engine\'s on the boxes as they stand');
  const snap = () => { const r = osCOpen(p); return [nfBoxes(p, 0), nfBoxes(p, 1), r.html, r.more, r.everyHtml, p.el('nx-pay').innerHTML, osCPay(p, 0, 'ny'), osCPay(p, 1, 'nj')]; };
  const once = snap();
  const press = osCRun(p);
  assert.deepStrictEqual(snap(), once, 'running the routine again changes nothing');
  return { p, n, press };
}
// The separate IT-2104 status is picked on the payroll block's radios (OS6 (b)), which write the box and rerun the routine.
function osCRadio(p, id) { const el = p.el(id); el.type = 'radio'; el.checked = true; p.el('inputs').dispatch('change', el); }
// NY10 item 1 to 4 on the shown plan: no write left, no INCREASE on the exact route (21.4 B3).
const saNoWrite = n => n.plan.returns.forEach(rp => W4_TAXES_ALL.forEach(k => (rp[k] && rp[k].people || []).forEach(f => assert.ok(f.write === null || f.write === undefined, k + ' write'))));
const W4_TAXES_ALL = ['fed', 'ny', 'nyc', 'yonkers', 'nj'];
test('state allowances, case N12: single, no allowances to claim: line 1 "0", R9 (a), no M6', () => {
  const { p, n } = saPress({ 's0-work': 'NY', 's0-salary': '120,000', 'wh-fed': '20,000', 'wh-ny': '6,000', 'wh-nj': '0', 's0-nx-paychecks': '26' }, { status: 'single' });
  const R = n.nx.state.byReturn[0].ny;
  assert.deepStrictEqual([R.L19, R.R, R.W1, R.carrier, R.Z1], [0, 0, 0, 0, 120]);
  assert.strictEqual(p.el('s0-nx-it-line1').value, '0');
  assert.deepStrictEqual([saTax(n, 'ny').status, saTax(n, 'ny').reason, saTax(n, 'ny').balance], ['OVER_WITHHELD', 'NO_EXTRA_ON_FORM', -99]);
  assert.ok(n.moreText.includes('New York State: the form\'s worksheet gives you no allowances, so about $99 more than needed is taken out and comes back when you file. ' + SA_OTHER), n.moreText);
  assert.ok(!n.moreText.includes('Form IT-2104 line 1 for'), 'no M6');
  // R5: "0", never "empty": in the payroll row (OS7, at 0 too) and in "Show every box".
  assert.strictEqual(osCRow(p, 0, 'ny', 'Allowances'), '0');
  assert.ok(n.every.includes('Show every box') && n.every.includes('Line 1, allowances: 0'), n.every);
  saNoWrite(n);
});
const SA_N13 = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '60,000', 'dep-u6': '1', 'dep-6-12': '1', 'property-tax': '14,000',
  'mortgage': '22,000', 'donations': '3,000', 'childcare': '6,000', 'wh-fed': '30,000', 'wh-ny': '7,000', 'wh-nj': '2,000',
  's0-nx-paychecks': '26', 's1-nx-paychecks': '26', 's0-nx-other': 'no' };
test('state allowances, case N13: itemized deductions, 15 of 23 allowances, more than 14, no letter while New Jersey needs an extra', () => {
  const { p, n, press } = saPress(SA_N13);
  const R = n.nx.state.byReturn[0].ny;
  assert.deepStrictEqual([R.lines[6], R.lines[18], R.L19, R.W1, R.carrier, R.Z1], [2, 21, 23, 23, 0, 150]);
  assert.deepStrictEqual([p.el('s0-nx-it-line1').value, p.el('s1-nx-nj-rate').value], ['15', '']);
  assert.strictEqual(n.nx.state.byReturn[0].nj.byPerson[1].letter, 'E', 'the cell is E (row 50,001 to 60,000, column over 90,000)');
  assert.deepStrictEqual([saTax(n, 'ny').status, saTax(n, 'ny').reason, saTax(n, 'ny').balance], ['OVER_WITHHELD', 'NO_EXTRA_ON_FORM', -36]);
  // The scan: ny(16) = +34 leaves tax to pay; ny(0) = -1,082, ny(14) = -106, ny(23) = +522 (21.11 N13).
  assert.deepStrictEqual([16, 0, 14, 23].map(a => saProbe(n, 0, 'it2104', 'line1', a).returns[0].ny.balance), [34, -1082, -106, 522]);
  // New Jersey: all blank +1,141, so no letter and B2 put the shortfall on line 5; nj(E) = +273.
  assert.strictEqual(saProbe(n, 1, 'njw4', 'line5', 0).returns[0].nj.balance, 1141);
  assert.ok(Number(p.el('s1-nx-nj-line5').value) > 0, 'line 5 as before');
  assert.ok(n.moreText.includes('New York State: one more allowance would leave tax to pay when you file, so about $36 comes back.'), n.moreText);
  // OS7: the payroll rows, at 0 too, with R6's write on line 5; no letter is "none".
  assert.deepStrictEqual(osCPay(p, 0, 'ny'), [['Filing status', 'Married'], ['Allowances', '15'], ['Extra per paycheck', '$0']]);
  assert.deepStrictEqual(osCPay(p, 1, 'nj'), [['Filing status', 'Married, joint'], ['Rate letter', 'none'], ['Allowances', '0'],
    ['Extra per paycheck', '$' + p.el('s1-nx-nj-line5').value]]);
  // R15 under Spouse 1's Form IT-2104 entries: once in "Show every box", and its sentence in "Notes on this plan" (OS5: no muted line in view).
  assert.strictEqual(n.everyHtml.split('data-nx-over14="s0"').length, 2, 'once, in every box');
  assert.ok(!n.html.includes('data-nx-over14') && !p.el('nx-pay').innerHTML.includes(SA_OVER14), 'not in view');
  assert.ok(n.every.includes('Line 1, allowances: 15 · Line 3, extra state amount: empty ' + SA_OVER14), n.every);
  assert.ok(n.moreText.includes(SA_OVER14), n.moreText);
  assert.ok(n.moreText.includes('Form IT-2104 line 1 for you: 15 allowances. The form\'s worksheet gives 23: 2 dependents, 21 for itemized deductions above $16,050. ' +
    'The page claims 15, the most that leaves no tax to pay when you file.'), n.moreText);
  assert.ok(!n.moreText.includes('Form NJ-W4 line 3 for'), 'no M7 without a letter');
  saNoWrite(n);
  // Call bound: the probes of 21.3.1 (none: no dependents above the printed amount here), 9 allowance calls, then B2 and B3.
  console.log('    N13 run: ' + press.calls + ' engine calls, ' + press.ms.toFixed(0) + ' ms');
  assert.ok(press.calls <= 1 + 16 + 24 + 3 + 21 + 2, 'calls ' + press.calls);
  assert.ok(press.ms < 2000, press.ms + ' ms');
  // A typed count under "Advanced" stays and sets "new" (OS8); the result is worked against it and R9 (d) no longer claims "one more".
  p.type('s0-nx-it-line1', '10');
  const t = osCOpen(p);
  assert.deepStrictEqual([p.el('s0-nx-it-line1').value, p.ui.nxMode(), osCRow(p, 0, 'ny', 'Allowances')], ['10', 'new', '10']);
  assert.ok(!t.moreText.includes('one more allowance would leave') && !t.moreText.includes('Form IT-2104 line 1 for you'), t.moreText);
  assert.ok(!t.everyHtml.includes('data-nx-over14') && !t.moreText.includes(SA_OVER14), 'R15 only above 14');
  // "Work them out again" (OS11 (b)) refreshes it and sets "auto".
  p.el('inputs').dispatch('click', { closest: sel => (sel === '[data-nx-redo]' ? {} : null) });
  assert.deepStrictEqual([p.el('s0-nx-it-line1').value, p.ui.nxMode()], ['15', 'auto'], 'working them out again refreshes it');
});
test('state allowances, case N14: the rate letter C on the higher earner, ties to fewer letters', () => {
  const { p, n } = saPress({ 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '300,000', 's1-salary': '15,000', 'dep-6-12': '1', 'wh-fed': '60,000', 'wh-nj': '15,000',
    's0-nx-paychecks': '26', 's1-nx-paychecks': '26' });
  const by = n.nx.state.byReturn[0].nj.byPerson;
  assert.deepStrictEqual([by[0].letter, by[1].letter], ['C', 'C']);
  assert.deepStrictEqual([p.el('s0-nx-nj-rate').value, p.el('s1-nx-nj-rate').value], ['C', '']);
  // Probes (21.11 N14): (blank, blank) -1,035; (C, blank) -755; (blank, C) -1,035; (C, C) -755.
  const nj = (a, b) => { const x = plain(n.nx.input); [a, b].forEach((l, i) => { if (l) x.spouses[i].nextYear.njw4.rate = l; else delete x.spouses[i].nextYear.njw4.rate; });
    return n.p.engine.computeTaxes(x).nextYearPlan.returns[0].nj.balance; };
  assert.deepStrictEqual([nj('', ''), nj('C', ''), nj('', 'C'), nj('C', 'C')], [-1035, -755, -1035, -755]);
  assert.deepStrictEqual([saTax(n, 'nj').status, saTax(n, 'nj').reason, saTax(n, 'nj').balance], ['OVER_WITHHELD', 'NO_EXTRA_ON_FORM', -755]);
  // OS7: the New Jersey rows per person, "none" for no letter.
  assert.deepStrictEqual([osCPay(p, 0, 'nj'), osCPay(p, 1, 'nj')].map(g => g.slice(0, 2)),
    [[['Filing status', 'Married, joint'], ['Rate letter', 'C']], [['Filing status', 'Married, joint'], ['Rate letter', 'none']]]);
  assert.ok(n.every.includes('Line 2, filing status: box 2, Married/Civil Union Couple Joint · Line 3, rate letter: C'), n.every);
  assert.ok(n.every.includes('Line 3, rate letter: no letter'), n.every);
  assert.ok(n.moreText.includes('New Jersey: the new form already takes out about $755 more than needed, which comes back when you file. ' +
    'The form does not say how many allowances you may claim, so the page leaves line 4 at 0.'), n.moreText);
  assert.ok(n.moreText.includes('Form NJ-W4 line 3 for you: rate C, from the form\'s wage chart for $300,000 of your wages and $15,000 of other wages in the household. ' +
    'With it less New Jersey tax is taken out of your pay, and the year still ends with no tax to pay; leaving line 3 empty uses rate B.'), n.moreText);
  assert.ok(!n.moreText.includes('Form NJ-W4 line 3 for your spouse'), 'M7 only for the letter written');
  saNoWrite(n);
});
const SA_N15 = { 's0-work': 'NY', 's1-work': 'none', 's1-salary': '', 's0-salary': '95,000', 'dep-u6': '1', 'dep-6-12': '1', 'childcare': '10,000',
  'wh-fed': '9,000', 'wh-ny': '4,000', 'wh-nyc': '3,000', 's0-nx-paychecks': '26' };
test('state allowances, case N15: New York City, the full count on both lines: 7 and 2, R9 (b) twice, M6 for both lines', () => {
  const { p, n, press } = saPress(SA_N15, { home: 'NYC' });
  const R = n.nx.state.byReturn[0].ny;
  assert.deepStrictEqual([R.lines[6], R.lines[12], R.lines[13], R.L19, R.L31, R.W1, R.W2, R.Z1, R.Z2], [2, 3, 2, 7, 2, 7, 2, 95, 95]);
  assert.deepStrictEqual([p.el('s0-nx-it-line1').value, p.el('s0-nx-it-line2').value], ['7', '2']);
  assert.deepStrictEqual([saTax(n, 'ny').balance, saTax(n, 'nyc').balance], [-1831, -927]);
  // Before (0 and 0): -2,234 and -1,012.
  const zero = plain(n.nx.input); zero.spouses[0].nextYear.it2104.line1 = 0; zero.spouses[0].nextYear.it2104.line2 = 0;
  const z = p.engine.computeTaxes(zero).nextYearPlan.returns[0];
  assert.deepStrictEqual([z.ny.balance, z.nyc.balance], [-2234, -1012]);
  assert.ok(n.moreText.includes('New York State: the form lets you claim at most 7 allowances, and with all of them about $1,831 more than needed is still taken out; ' +
    'it comes back when you file. ' + SA_OTHER), n.moreText);
  assert.ok(n.moreText.includes('New York City: the form lets you claim at most 2 allowances, and with all of them about $927 more than needed is still taken out; ' +
    'it comes back when you file. ' + SA_OTHER), n.moreText);
  assert.ok(n.moreText.includes('Form IT-2104 line 1 for you: 7 allowances. The form\'s worksheet gives 7: 2 dependents, 3 for the Empire State child credit, ' +
    '2 for the New York City school tax credit.'), n.moreText);
  assert.ok(n.moreText.includes('Form IT-2104 line 2 for you: 2 allowances. The form\'s worksheet gives 2: 2 dependents.'), n.moreText);
  // OS7 at a New York City home: the State group's status is "also for New York City", line 2 and line 4 in the city group.
  assert.deepStrictEqual(osCPay(p, 0, 'ny'), [['Filing status', 'Married (also for New York City)'], ['Allowances', '7'], ['Extra per paycheck', '$0']]);
  assert.deepStrictEqual(osCPay(p, 0, 'nyc'), [['Allowances', '2'], ['Extra per paycheck', '$0']]);
  assert.ok(!n.everyHtml.includes('data-nx-over14') && !n.moreText.includes(SA_OVER14), 'no R15 at 14 or fewer');
  saNoWrite(n);
  console.log('    N15 run: ' + press.calls + ' engine calls, ' + press.ms.toFixed(0) + ' ms');
  assert.ok(press.calls <= 1 + 16 + 1 + 3 + 21 + 2, 'calls ' + press.calls);
  assert.ok(press.ms < 2000, press.ms + ' ms');
});
test('state allowances, case N16: Yonkers, one count for two taxes: 9, R9 (b) for New York State and Yonkers', () => {
  const { p, n } = saPress({ 's0-work': 'NY', 's0-salary': '60,000', 'dep-6-12': '1', 'childcare': '5,000', 'wh-fed': '3,000', 'wh-ny': '2,500', 'wh-yonkers': '400',
    's0-nx-paychecks': '26' }, { home: 'Yonkers', status: 'hoh' });
  const R = n.nx.state.byReturn[0].ny;
  assert.deepStrictEqual([R.lines[6], R.lines[10], R.lines[12], R.lines[15], R.W1, R.Z1], [1, 3, 3, 2, 9, 60]);
  assert.strictEqual(p.el('s0-nx-it-line1').value, '9');
  assert.strictEqual(osCRow(p, 0, 'ny', 'Allowances'), '9 (also for Yonkers)', 'OS7: one count for two taxes');
  assert.deepStrictEqual([saTax(n, 'ny').balance, saTax(n, 'yonkers').balance], [-1672, -280]);
  assert.ok(n.moreText.includes('New York State: the form lets you claim at most 9 allowances, and with all of them about $1,672 more than needed is still taken out; ' +
    'it comes back when you file. ' + SA_OTHER), n.moreText);
  assert.ok(n.moreText.includes('Yonkers: the form lets you claim at most 9 allowances, and with all of them about $280 more than needed is still taken out; ' +
    'it comes back when you file. ' + SA_OTHER), n.moreText);
  assert.ok(n.moreText.includes('Form IT-2104 line 1 for you: 9 allowances. The form\'s worksheet gives 9: 1 dependent, 3 for the child and dependent care credit, ' +
    '3 for the Empire State child credit, 2 for head of household with one job.'), n.moreText);
  saNoWrite(n);
});
test('state allowances, case N17: married filing separately, after picking the status, each return on its own', () => {
  const p = nextPage({ 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '100,000', 's1-salary': '50,000', 'dep-6-12': '1', 'claim-dep-6-12': '0',
    'wh-fed': '15,000', 'wh-ny': '5,000', 'sp-wh-fed': '5,000', 'sp-wh-ny': '2,000', 's0-nx-paychecks': '26', 's1-nx-paychecks': '26' }, { home: 'NY', status: 'separate' }).p;
  // Not chosen yet: the New York taxes are not on the exact route, so no allowance is written (21.3.3 step 15).
  assert.deepStrictEqual([p.el('s0-nx-it-line1').value, p.el('s1-nx-it-line1').value, p.ui.nxMode()], ['0', '0', 'auto']);
  // OS6 (b): the status is picked on each payroll block's radios; each pick reruns the routine and keeps "auto".
  osCRadio(p, 's0-pp-itst-married'); osCRadio(p, 's1-pp-itst-married');
  assert.deepStrictEqual([p.el('s0-nx-it-status').value, p.el('s1-nx-it-status').value, p.ui.nxMode()], ['married', 'married', 'auto']);
  const n = osCOpen(p);
  assert.deepStrictEqual([n.nx.state.byReturn[0].ny.W1, n.nx.state.byReturn[1].ny.W1, n.nx.state.byReturn[0].ny.Z1], [1, 0, 100]);
  assert.deepStrictEqual([p.el('s0-nx-it-line1').value, p.el('s1-nx-it-line1').value], ['1', '0']);
  assert.deepStrictEqual([osCRow(p, 0, 'ny', 'Allowances'), osCRow(p, 1, 'ny', 'Allowances')], ['1', '0']);
  assert.deepStrictEqual([saTax(n, 'ny', 0).balance, saTax(n, 'ny', 1).balance, saTax(n, 'ny', 1).status], [-2, 0, 'BALANCED']);
  assert.strictEqual(saProbe(n, 0, 'it2104', 'line1', 0).returns[0].ny.balance, -60, 'before: -60');
  assert.strictEqual(saProbe(n, 0, 'it2104', 'line1', 1).returns[1].ny.balance, 0, 'Spouse 1\'s line 1 does not move return B');
  assert.ok(n.moreText.includes('New York State, your return: the form lets you claim at most 1 allowance, and with it about $2 more than needed is still taken out; ' +
    'it comes back when you file. ' + SA_OTHER), n.moreText);
  assert.ok(n.moreText.includes('Form IT-2104 line 1 for you: 1 allowance. The form\'s worksheet gives 1: 1 dependent.'), n.moreText);
  assert.ok(!n.moreText.includes('Form IT-2104 line 1 for your spouse'), n.moreText);
  assert.deepStrictEqual(plain(n.plan), plain(nxEngine(n)));
  const once = [nfBoxes(p, 0), nfBoxes(p, 1)];
  osCRun(p);
  assert.deepStrictEqual([nfBoxes(p, 0), nfBoxes(p, 1)], once, 'running the routine again keeps the picked status and the same boxes');
});
test('state allowances, case N18: the nonwage reduction leaves no allowance; line 3 and line 5 as before, no letter at a New York home', () => {
  const { p, n } = saPress({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '130,000', 's1-salary': '50,000', 'interest': '3,500', 'wh-fed': '25,000', 'wh-ny': '8,000',
    'wh-nj': '1,000', 's0-nx-paychecks': '26', 's1-nx-paychecks': '26', 's1-nx-other': 'no' }, { home: 'NY' });
  const R = n.nx.state.byReturn[0].ny;
  assert.deepStrictEqual([R.L19, R.q, R.R, R.W1], [0, 350000, 3, 0]);
  assert.deepStrictEqual([p.el('s0-nx-it-line1').value, p.el('s1-nx-nj-rate').value], ['0', '']);
  assert.strictEqual(n.nx.state.byReturn[0].nj.applies, false, 'step 19: a New York home');
  const x0 = plain(n.nx.input); delete x0.spouses[0].nextYear.it2104.line3; delete x0.spouses[1].nextYear.njw4.line5;
  const p0 = p.engine.computeTaxes(x0).nextYearPlan.returns[0];
  assert.deepStrictEqual([p0.ny.balance, p0.ny.status, p0.nj.balance], [458, 'INCREASE', 1139]);
  assert.ok(Number(p.el('s0-nx-it-line3').value) > 0 && Number(p.el('s1-nx-nj-line5').value) > 0, 'B2 wrote line 3 and line 5');
  assert.ok(!n.moreText.includes('Form IT-2104 line 1 for') && !n.moreText.includes('Form NJ-W4 line 3 for'), n.moreText);
  saNoWrite(n);
});
test('state allowances, case N19: two New York jobs, the higher-paid form carries 13 of 21; the other claims 0', () => {
  const { p, n } = saPress({ 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '180,000', 's1-salary': '90,000', 'dep-u6': '1', 'dep-6-12': '2', 'childcare': '12,000',
    'property-tax': '16,000', 'mortgage': '30,000', 'wh-fed': '40,000', 'wh-ny': '14,000', 'wh-nj': '0', 's0-nx-paychecks': '26', 's1-nx-paychecks': '26' });
  const R = n.nx.state.byReturn[0].ny;
  assert.deepStrictEqual([R.lines[6], R.lines[18], R.W1, R.carrier, R.Z1], [3, 18, 21, 0, 180]);
  assert.deepStrictEqual([p.el('s0-nx-it-line1').value, p.el('s1-nx-it-line1').value], ['13', '0']);
  assert.deepStrictEqual([osCRow(p, 0, 'ny', 'Allowances'), osCRow(p, 1, 'ny', 'Allowances')], ['13', '0']);
  assert.strictEqual(saTax(n, 'ny').balance, -47);
  assert.deepStrictEqual([14, 0, 21].map(a => saProbe(n, 0, 'it2104', 'line1', a).returns[0].ny.balance), [32, -1078, 523]);
  assert.ok(n.moreText.includes('New York State: one more allowance would leave tax to pay when you file, so about $47 comes back.'), n.moreText);
  assert.ok(n.moreText.includes('Form IT-2104 line 1 for you: 13 allowances. The form\'s worksheet gives 21: 3 dependents, 18 for itemized deductions above $16,050. ' +
    'The page claims 13, the most that leaves no tax to pay when you file. They go on the higher-paid job\'s form; the other form claims 0.'), n.moreText);
  saNoWrite(n);
});
test('state allowances: "copy my current forms" mode is unchanged; choosing it empties the worked-out boxes; the pay box keeps driving the result', () => {
  // Current mode: copied allowances and a letter are sent as typed, no worksheet note, no R9 state sentence, no R15.
  const r = nextPage(Object.assign({}, SA_N13, { 'nx-mode': 'current', 's0-nx-w4-status': 'joint', 's0-nx-it-status': 'married', 's0-nx-it-line1': '20', 's1-nx-w4-status': 'joint',
    's1-nx-nj-box': '2', 's1-nx-nj-rate': 'E' }));
  const ro = osCOpen(r.p);
  assert.deepStrictEqual([r.p.ui.nxNewMode(), r.p.ui.nxMode()], [false, 'current']);
  assert.deepStrictEqual([ro.nx.input.spouses[0].nextYear.it2104.line1, ro.nx.input.spouses[1].nextYear.njw4.rate], [20, 'E']);
  assert.ok(!ro.moreText.includes('Form IT-2104 line 1 for') && !ro.moreText.includes('Form NJ-W4 line 3 for') && !ro.moreText.includes(SA_OVER14), ro.moreText);
  assert.ok(!ro.moreText.includes('one more allowance') && !ro.moreText.includes('the page leaves line 4 at 0'), ro.moreText);
  assert.strictEqual(r.p.el('nx-every-box').innerHTML, '', 'no "Show every box" in "current" mode');
  // "auto": the routine's boxes; the pay box moves the next-year pay, the routine reruns and the result follows at once.
  const p = nextPage(SA_N15, { home: 'NYC' }).p;
  assert.strictEqual(p.el('s0-nx-it-line2').value, '2');
  const before = nextRead(p).plan.returns[0].ny.tax;
  p.type('s0-nx-pay', '104,500');
  const moved = nextRead(p);
  assert.ok(moved.plan.returns[0].ny.tax > before, 'the result follows the pay box');
  assert.deepStrictEqual(plain(moved.plan), plain(nxEngine(moved)));
  assert.strictEqual(p.ui.nxMode(), 'auto');
  // "Copy my current forms" (OS8): every box the routine filled empty again, "current" mode.
  p.ui.nxClearForms();
  assert.deepStrictEqual([p.el('s0-nx-it-line1').value, p.el('s0-nx-it-line2').value, p.ui.nxNewMode(), p.ui.nxMode()], ['', '', false, 'current']);
});
test('state allowances: no allowances or letter on the other person\'s form; the carrier is the higher-paid New York job', () => {
  // N19 with the pay order swapped: Spouse 2 carries the count and Spouse 1's line 1 is 0.
  const { p, n } = saPress({ 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '90,000', 's1-salary': '180,000', 'dep-u6': '1', 'dep-6-12': '2', 'childcare': '12,000',
    'property-tax': '16,000', 'mortgage': '30,000', 'wh-fed': '40,000', 'wh-ny': '14,000', 'wh-nj': '0', 's0-nx-paychecks': '26', 's1-nx-paychecks': '26' });
  assert.strictEqual(n.nx.state.byReturn[0].ny.carrier, 1);
  assert.deepStrictEqual([p.el('s0-nx-it-line1').value, p.el('s1-nx-it-line1').value], ['0', '13']);
  assert.ok(n.moreText.includes('Form IT-2104 line 1 for your spouse: 13 allowances.'), n.moreText);
  // A New Jersey job at a New York home carries no letter (case N18), and single (box 1) never does.
  const s = nextPage({ 's0-work': 'NJ', 's0-salary': '300,000', 'wh-fed': '60,000', 'wh-nj': '15,000', 's0-nx-paychecks': '26' }, { status: 'single' }).p;
  assert.deepStrictEqual([s.el('s0-nx-nj-rate').value, osCRow(s, 0, 'nj', 'Rate letter')], ['', 'none']);
});

console.log('New York State tax as a fixed percent of pay (fake DOM)');
// docs/spec.md section 22 as 20.8.11 OS6 (a) and OS13 change it: the switch in the payroll block, no typed percent or tax (the hidden
// boxes keep saved values and are never sent or shown), the plan's percent with two decimals, the rounding line, saving and export.
const NF_C19 = { 's0-work': 'NY', 's0-salary': '200,000', 'wh-fed': '36,375', 'wh-ny': '10,890', 'wh-nj': '0', 's0-nx-paychecks': '26', 's0-nx-flat': true, 's0-nx-flat-pct': '5.5' };
const NF_C22 = { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '150,000', 's1-salary': '100,000', 'wh-fed': '40,000', 'wh-ny': '12,000', 'wh-nj': '0',
  's0-nx-paychecks': '26', 's1-nx-paychecks': '26', 's1-nx-it-status': 'married', 's1-nx-it-line1': '0', 's1-nx-w4-status': 'joint',
  's0-nx-flat': true, 's0-nx-flat-pct': '5', 's0-nx-flat-wh': '7,200' };
const flatNy = (r, i = 0) => r.plan.returns[0].ny.people.filter(f => f.spouse === i)[0].flat;
// The New York State row of the table (S28, OS4): tax, taken out of pay, result.
const flatRow = r => { const m = /data-nx-cell="0\.ny\.tax">([^<]*)<\/td><td[^>]*>([^<]*)<\/td><td[^>]*>([^<]*)</.exec(r.html); return m ? m.slice(1) : null; };
// OS13: what a flat person sends, whatever the hidden boxes hold.
const osCFlatSent = pre => ({ on: true, percentDecimals: 2, priorPreTax: pre });
// "Copy my current forms" (OS8): the boxes the routine filled emptied, then the copied entries typed; returns the read with the folds open.
function osCCopy(fields, opts, copied) {
  const p = nextPage(fields, opts).p;
  p.ui.nxClearForms();
  for (const [id, v] of Object.entries(copied || {})) p.el(id).value = v;
  p.el('inputs').dispatch('change', p.el('s0-salary'));
  assert.strictEqual(p.ui.nxMode(), 'current');
  return osCOpen(p);
}
// OS13's rounding line for a percent q in millionths of pay.
const osCRound = (who, q) => { const q1 = Math.ceil(q / 1000) * 1000, two = (q / 10000).toFixed(2), one = (q1 / 10000).toFixed(1);
  return 'New York State for ' + who + ': ' + two + '% has two decimals. If your payroll takes only one, enter ' + one + '%' + (q1 === q ? ', the same.' : ', rounded up, so no tax is left to pay.'); };
const OS_P14 = who => 'New York State for ' + who + ': without this year\'s percent, the page assumes your payroll applies the percent to your pay after 401(k) and other amounts taken out before tax, ' +
  'as New York\'s tables do. It rounds the percent up to 2 decimals so no tax is left to pay.';
// No sentence sends the person to a box that is gone (P7, P14 and P8 as OS13 changes them).
const osCNoTyping = t => assert.ok(!/Typing this year|Typing that amount|type it under|type this year|\(optional\)|Percent taken out in/.test(t), t);
test('fixed percent OS6 (a): the switch in the payroll\'s New York State group, only for a New York job; the tables by default; no optional box (OS13)', () => {
  const off = nextPage(Object.assign({}, NF_C19, { 's0-nx-flat': false }), { status: 'single' }), p = off.p, next = panelHtml(p, 'next');
  const at = s => { const i = next.indexOf(s); assert.ok(i >= 0, s); return i; };
  // OS6 (a): a two-answer control in the group's heading line, its accessible group name naming whose payroll.
  const block = next.slice(at('id="s0-pp-ny"'), at('id="s0-pp-nyc"'));
  assert.ok(block.includes('<fieldset class="nx-seg" id="s0-pp-how"><legend class="sr" id="s0-pp-how-q">How your payroll takes out New York State tax</legend>'), block);
  assert.ok(block.includes('<input type="radio" name="s0-pp-how" id="s0-pp-how-tables" value="tables"><label for="s0-pp-how-tables">New York\'s tables</label>'), block);
  assert.ok(block.includes('<input type="radio" name="s0-pp-how" id="s0-pp-how-flat" value="flat"><label for="s0-pp-how-flat">A fixed percent of pay</label>'), block);
  assert.ok(at('id="s0-pp-how"') < at('id="s0-pp-ny-rows"'), 'under the group\'s name, above its rows');
  // OS13: the percent and tax boxes are hidden inputs; no box, hint or line says "optional" (P2, P3 removed); the old check box is hidden.
  assert.ok(next.includes('<input type="checkbox" id="s0-nx-flat" hidden tabindex="-1" aria-hidden="true"><input type="hidden" id="s0-nx-flat-pct" value=""><input type="hidden" id="s0-nx-flat-wh" value="">'));
  osCNoTyping(next);
  assert.ok(!next.includes('s0-nx-flat-block') && !next.includes('Most payrolls use New York\'s tables'), 'P1\'s hint is gone');
  assert.deepStrictEqual([p.el('s0-pp-ny').hidden, p.el('s0-pp-how-tables').checked, p.el('s0-pp-how-flat').checked, p.el('s0-nx-flat').checked, p.el('nx-forms').open],
    [false, true, false, false, false]);
  assert.ok(!('nyFlat' in off.nx.input.spouses[0].nextYear), 'not sent on the tables');
  // A New Jersey job has no New York State group, so no switch.
  assert.strictEqual(nextPage(NX_SINGLE, { status: 'single' }).p.el('s0-pp-ny').hidden, true);
  osCRadio(p, 's0-pp-how-flat');
  const on = osCOpen(p);
  assert.deepStrictEqual([p.el('s0-nx-flat').checked, p.el('s0-pp-how-tables').checked, p.el('s0-pp-how-flat').checked, p.el('nx-forms').open], [true, false, true, false],
    'the switch writes the saved box; no fold opens (OS11)');
  // OS13: the hidden box still holds "5.5" and is never sent; the plan's percent has two decimals; the group lists only the percent.
  assert.strictEqual(p.el('s0-nx-flat-pct').value, '5.5');
  assert.deepStrictEqual(plain(on.nx.input.spouses[0].nextYear.nyFlat), osCFlatSent(0));
  assert.deepStrictEqual(osCPay(p, 0, 'ny'), [['Flat percentage', '5.57%']]);
  assert.ok(on.moreText.includes(osCRound('you', 55700)), on.moreText);
  // NP15: back on the tables, the input is byte-identical to before the switch was moved; the hidden box keeps its value.
  osCRadio(p, 's0-pp-how-tables');
  const again = nextRead(p);
  assert.deepStrictEqual([p.el('s0-nx-flat').checked, p.el('s0-nx-flat-pct').value], [false, '5.5']);
  assert.strictEqual(JSON.stringify(again.nx.input), JSON.stringify(off.nx.input));
  // Two New York jobs: the spouse's control names the spouse's payroll and starts on the tables.
  const c = nextPage(NF_C22, { home: 'NYC' }).p;
  assert.ok(panelHtml(c, 'next').includes('<legend class="sr" id="s1-pp-how-q">How your spouse\'s payroll takes out New York State tax</legend>'));
  assert.deepStrictEqual([c.el('s0-pp-how-flat').checked, c.el('s1-pp-how-tables').checked, c.el('s1-pp-how-flat').checked], [true, true, false]);
  // The page never moves the switch: running the routine again leaves both answers as they were.
  osCRun(c);
  assert.deepStrictEqual([c.el('s0-nx-flat').checked, c.el('s1-nx-flat').checked, c.el('s1-pp-how-tables').checked], [true, false, true]);
  // Empty hidden boxes send the same and give no check.
  const blank = nextPage(Object.assign({}, NF_C22, { 's0-nx-flat-pct': '', 's0-nx-flat-wh': '' }));
  assert.deepStrictEqual(plain(blank.nx.input.spouses[0].nextYear.nyFlat), osCFlatSent(0));
  assert.ok(!blank.run.checks.some(ch => /^s0-nx-flat/.test(ch.field)), 'no check on an empty box');
});
test('fixed percent 22.2 and OS13: priorPreTax is the person\'s own amounts before tax, the dependent care FSA on its owner; the hidden percent and tax are never sent', () => {
  const r = nextPage(Object.assign({}, NF_C22, { 's0-k401': '10,000', 's0-health': '1,200.50', 's0-healthfsa': '500', 's0-hsa': '300', 'dcfsa-amount': '2,000', 'dcfsa-spouse': '0', 's1-k401': '7,000' }));
  assert.strictEqual(r.nx.input.spouses[0].nextYear.nyFlat.priorPreTax, 14000.5);
  assert.deepStrictEqual(plain(r.nx.input.spouses[0].nextYear.nyFlat), osCFlatSent(14000.5), 'no priorWithheld from the hidden tax box');
  // Text that is not a percentage stays in its hidden box and is not sent either.
  const bad = nextPage(Object.assign({}, NF_C22, { 's0-nx-flat-pct': 'abc' }));
  assert.deepStrictEqual(plain(bad.nx.input.spouses[0].nextYear.nyFlat), osCFlatSent(0));
  assert.ok(!bad.run.checks.some(ch => /^s0-nx-flat/.test(ch.field)), 'no check: nothing in view to fix');
});
test('fixed percent: with the option off the page sends and shows exactly what it did before, for every plan household', () => {
  for (const [f, o] of [[NX_COUPLE, {}], [Object.assign({}, NX_COUPLE, NX_FORMS), {}], [NX_SINGLE, { status: 'single' }], [NF_C22, { home: 'NYC' }], [NF_C19, { status: 'single' }]]) {
    const plainF = Object.assign({}, f); delete plainF['s0-nx-flat']; delete plainF['s0-nx-flat-pct']; delete plainF['s0-nx-flat-wh'];
    const a = nextPage(plainF, o), b = nextPage(Object.assign({}, plainF, { 's0-nx-flat': false, 's1-nx-flat': false, 's0-nx-flat-pct': '5', 's0-nx-flat-wh': '9,000' }), o);
    assert.deepStrictEqual(plain(b.nx.input), plain(a.nx.input));
    assert.deepStrictEqual(plain(b.plan), plain(a.plan));
    assert.strictEqual(b.html, a.html); assert.strictEqual(b.more, a.more);
    assert.ok(!/fixed percent|payroll's percent|Your payroll \(New York State tax\)/.test(a.text + a.moreText));
  }
});
test('fixed percent cases 19 and 20 (OS13): the percent with two decimals in the payroll, the table row, the notes, the rounding line, no hint; the pay box drives it', () => {
  const r = nextPage(NF_C19, { status: 'single' }), n = osCOpen(r.p), F = flatNy(n), t = n.plan.returns[0].ny;
  // The typed "5.5" in the hidden box is not sent: the blank-percent route with two decimals (22.3, d = 2).
  assert.deepStrictEqual(plain(n.nx.input.spouses[0].nextYear.nyFlat), osCFlatSent(0));
  assert.deepStrictEqual([t.route, t.status, t.tax, t.projected, t.balance, t.balanceAfter, t.tolerance], ['FLAT', 'INCREASE', 11136, 10890, 246, -4, 20]);
  assert.deepStrictEqual([F.percentNow, F.decimals, F.percentWrite, F.nowKnown], [null, 2, 55700, true]);
  assert.deepStrictEqual(flatRow(n), ['$11,136', '$11,140', '$4 back']);
  assert.strictEqual(n.shown.result, 'about $29 back');
  assert.deepStrictEqual(osCPay(r.p, 0, 'ny'), [['Flat percentage', '5.57%']], 'OS7: exactly 2 decimals, no "now"');
  assert.ok(!n.html.includes('nx-flat-hint') && !n.text.includes('two decimals,'), 'P12 is gone (OS13)');
  for (const s of ['New York State for you: your 2027 pay after 401(k) and other amounts taken out before tax is about $200,000. In 2026 your payroll took out $10,890; the same percent takes out about $10,890 of it. 5.57% of it takes out about $11,140.',
    OS_P14('you'),
    'New York\'s own way to take out New York State tax is its tables with Form IT-2104; an employer needs the Tax Department\'s permission to use another method. The percent is what your payroll offers. The page only works out the percent that covers your tax; it does not say whether your employer may use it.',
    'New York State: tax for 2027 $11,136; on track to be taken out $10,890 (from your payroll\'s percent)']) assert.ok(n.moreText.includes(s), s);
  // OS13's rounding line is the last line of "Notes on this plan".
  const notes = /Notes on this plan (.*?) How this was figured/.exec(n.moreText)[1];
  assert.ok(notes.endsWith(osCRound('you', 55700)), notes);
  assert.strictEqual(osCRound('you', 55700), 'New York State for you: 5.57% has two decimals. If your payroll takes only one, enter 5.6%, rounded up, so no tax is left to pay.');
  assert.ok(!n.moreText.includes('It uses the smaller, so you may get up to about'), 'no gap note when the readings agree');
  osCNoTyping(n.moreText);
  // In "current" mode S29 is a note: what changing nothing gives with this year's percent.
  const c = osCCopy(NF_C19, { status: 'single' });
  assert.ok(c.moreText.includes('If you change nothing, you would owe about $246 for 2027.'), c.moreText);
  assert.deepStrictEqual(osCPay(c.p, 0, 'ny'), [['Flat percentage', '5.57%']], 'P5 in "current" mode');
  // Case 20 by the pay box: the routine and the plan follow it.
  r.p.type('s0-nx-pay', '220,000');
  const s = osCOpen(r.p), Fs = flatNy(s), ts = s.plan.returns[0].ny;
  assert.deepStrictEqual(plain(s.plan), plain(nxEngine(s)));
  assert.deepStrictEqual([Fs.base, Fs.decimals, ts.route, ts.tax > t.tax], [22000000, 2, 'FLAT', true]);
  assert.deepStrictEqual(flatRow(s), [money(ts.tax), money(ts.tax - ts.balanceAfter), ts.balanceAfter === 0 ? '$0' : money(-ts.balanceAfter) + ' back']);
  assert.strictEqual(osCRow(r.p, 0, 'ny', 'Flat percentage'), (Fs.percentWrite / 10000).toFixed(2) + '%');
  assert.ok(s.moreText.includes('your 2027 pay after 401(k) and other amounts taken out before tax is about $220,000.'), s.moreText);
  assert.ok(s.moreText.includes(osCRound('you', Fs.percentWrite)), s.moreText);
});
test('fixed percent case 21 (OS13): a typed two-decimal percent stays in its hidden box; the plan is the blank-percent one with two decimals, and no hint', () => {
  const f = { 's0-work': 'NY', 's0-salary': '200,000', 's0-k401': '10,000', 'wh-fed': '36,000', 'wh-ny': '9,975', 'wh-nj': '0', 's0-nx-pay': '210,000', 's0-nx-paychecks': '26',
    's0-nx-flat': true, 's0-nx-flat-pct': '5.25' };
  const r = osCOpen(nextPage(f, { status: 'single' }).p), F = flatNy(r), t = r.plan.returns[0].ny;
  const blank = osCOpen(nextPage(Object.assign({}, f, { 's0-nx-flat-pct': '' }), { status: 'single' }).p);
  assert.strictEqual(JSON.stringify(r.nx.input), JSON.stringify(blank.nx.input), 'the hidden percent is not sent');
  assert.deepStrictEqual(plain(r.nx.input.spouses[0].nextYear.nyFlat), osCFlatSent(10000));
  assert.deepStrictEqual([F.base, F.baseGap, F.decimals, F.percentWrite, t.balanceAfter, t.tolerance], [20000000, 0, 2, 55700, -4, 20]);
  assert.deepStrictEqual(osCPay(r.p, 0, 'ny'), [['Flat percentage', '5.57%']]);
  assert.ok(r.moreText.includes('In 2026 your payroll took out $9,975; the same percent takes out about $10,500 of it. 5.57% of it takes out about $11,140.'), r.moreText);
  assert.ok(r.moreText.includes('It rounds the percent up to 2 decimals'), r.moreText);
  assert.ok(!r.moreText.includes('It uses the smaller'), 'no gap on the pay base');
  assert.ok(!r.text.includes('two decimals,') && !r.html.includes('nx-flat-hint'), 'd = 2: no hint');
});
test('fixed percent case 22 (OS13): joint, the other job on the tables; the hidden "5" or "5.00" change nothing; 5.87%', () => {
  const r = osCOpen(nextPage(NF_C22).p);
  const t = r.plan.returns[0].ny;
  assert.deepStrictEqual([t.route, t.status, t.balance, t.balanceAfter, t.tolerance, flatNy(r).percentWrite, flatNy(r).decimals], ['EXACT', 'INCREASE', 8799, -6, 15, 58700, 2]);
  assert.deepStrictEqual(flatRow(r), ['$13,569', '$13,575', '$6 back']);
  assert.deepStrictEqual(osCPay(r.p, 0, 'ny'), [['Flat percentage', '5.87%']]);
  // The other job keeps its New York State rows from the routine, line 3 at 0 (unchanged by the percent).
  assert.deepStrictEqual(osCPay(r.p, 1, 'ny'), [['Filing status', 'Married'], ['Allowances', '0'], ['Extra per paycheck', '$0']]);
  assert.ok(!r.html.includes('data-nx-line="IT2104_LINE3"'), 'the other job\'s line 3 is unchanged');
  assert.ok(r.moreText.includes('(from your forms and your payroll\'s percent)'), r.moreText);
  assert.ok(r.moreText.includes(osCRound('you', 58700)), r.moreText);
  assert.ok(!r.text.includes('two decimals,'));
  for (const pct of ['5.00', '']) {
    const d = nextPage(Object.assign({}, NF_C22, { 's0-nx-flat-pct': pct, 's0-nx-flat-wh': '' }));
    assert.strictEqual(JSON.stringify(d.nx.input), JSON.stringify(r.nx.input), 'hidden "' + pct + '"');
    assert.deepStrictEqual(plain(d.plan), plain(r.plan));
  }
});
test('fixed percent case 24 (OS13): this year\'s high percent is not typed; DECREASE to 5.57% from this year\'s tax', () => {
  const r = osCOpen(nextPage(Object.assign({}, NF_C19, { 'wh-ny': '13,860', 's0-nx-flat-pct': '7' }), { status: 'single' }).p);
  const t = r.plan.returns[0].ny;
  assert.deepStrictEqual([t.status, t.balance, t.balanceAfter, t.tolerance, flatNy(r).percentWrite], ['DECREASE', -2724, -4, 20]
    .concat([55700]));
  assert.deepStrictEqual(osCPay(r.p, 0, 'ny'), [['Flat percentage', '5.57%']], 'no "(now 7%)"');
  assert.ok(r.moreText.includes('In 2026 your payroll took out $13,860; the same percent takes out about $13,860 of it. 5.57% of it takes out about $11,140.'), r.moreText);
  assert.ok(!r.moreText.includes('rounded up to a whole percent'), 'no whole-percent note: nothing is typed');
  assert.deepStrictEqual(flatRow(r), ['$11,136', '$11,140', '$4 back']);
});
test('fixed percent 22.8 P13: the sentence names the percent\'s decimals for a refund left by the percent; the old words stay with the option off; a note under "Advanced" (OS4)', () => {
  const sub = r => { const m = /This is as close to even as [^.]*\./.exec(r.moreText); return m && m[0]; };
  // Only the percent's step: federal on the simple route with nothing copied ("current" mode) is even.
  const u = osCCopy(Object.assign({}, NF_C19, { 'wh-ny': '11,236' }), { status: 'single' }), ut = u.plan.returns[0].ny;
  assert.deepStrictEqual([ut.status, ut.balanceAfter, u.plan.returns[0].fed.balanceAfter], ['DECREASE', -4, 0]);
  assert.strictEqual(sub(u), 'This is as close to even as the percent\'s decimals allow.', u.moreText);
  assert.strictEqual(u.shown.result, 'about $4 back');
  assert.ok(!u.text.includes('This is as close to even'), 'not in view');
  const c = osCCopy(NF_C19, { status: 'single' });
  assert.deepStrictEqual([c.plan.returns[0].ny.status, c.plan.returns[0].ny.balanceAfter], ['INCREASE', -4]);
  assert.strictEqual(sub(c), 'This is as close to even as the percent\'s decimals allow.', c.moreText);
  // Both kinds: federal leaves whole dollars per paycheck, New York State the percent's step ("auto": the routine's federal form).
  for (const b of [osCCopy(Object.assign({}, NF_C19, { 'wh-ny': '11,236', 'wh-fed': '36,000' }), { status: 'single' }), osCOpen(nextPage(NF_C19, { status: 'single' }).p)]) {
    assert.deepStrictEqual([b.plan.returns[0].fed.balanceAfter < 0, b.plan.returns[0].ny.balanceAfter], [true, -4]);
    assert.strictEqual(sub(b), 'This is as close to even as whole dollars per paycheck and the percent\'s decimals allow.', b.moreText);
  }
  // The option off: the same household keeps the old words.
  const off = osCCopy(Object.assign({}, NF_C19, { 's0-nx-flat': false }), { status: 'single' });
  assert.ok(!off.plan.returns[0].ny.people.some(f => f.flat));
  assert.deepStrictEqual([off.plan.headline.after, off.plan.returns[0].ny.balanceAfter], ['EVEN', -14]);
  assert.strictEqual(off.shown.result, 'about $14 back');
  assert.strictEqual(sub(off), 'This is as close to even as whole dollars per paycheck allow.', off.moreText);
  assert.ok(!off.moreText.includes('percent\'s decimals'));
});
test('fixed percent 22.8 P8 with OS13: the codes the page can still give have their fill-in line and no big answer; the others cannot occur', () => {
  // OS13: no percent is sent, so FLAT_ENTRY_INVALID and the own-base FLAT_BASE_UNKNOWN cannot occur: what gave them now has a plan.
  for (const pct of ['5.12345', '0', '100']) {
    const r = nextPage(Object.assign({}, NF_C19, { 's0-nx-flat-pct': pct }), { status: 'single' }), t = r.plan.returns[0].ny;
    assert.deepStrictEqual([t.status !== 'NO_PLAN', t.flatBlockedBy, 'result' in r.shown], [true, null, true], pct);
  }
  // FLAT_BASE_UNKNOWN on the pay base: next year's pay is 0.
  const z = nextPage(Object.assign({}, NF_C19, { 's0-nx-flat-pct': '' }), { status: 'single' });
  z.p.type('s0-nx-pay', '0');
  const zr = nextRead(z.p);
  assert.deepStrictEqual([zr.plan.returns[0].ny.status, zr.plan.returns[0].ny.flatBlockedBy, 'result' in zr.shown], ['NO_PLAN', 'FLAT_BASE_UNKNOWN', false]);
  assert.ok(zr.text.includes('New York State: your 2027 pay after amounts taken out before tax is $0, so there is no pay for a percent to apply to.'), zr.text);
  // FLAT_ABOVE_ALL_PAY: a New York home taxes the interest, far above the $1,000 of pay the percent applies to.
  const a = nextPage(Object.assign({}, NF_C19, { 'interest': '900,000' }), { status: 'single', home: 'NY' });
  a.p.type('s0-nx-pay', '1,000');
  const ar = nextRead(a.p);
  assert.deepStrictEqual([ar.plan.returns[0].ny.status, ar.plan.returns[0].ny.flatBlockedBy, 'result' in ar.shown], ['NO_PLAN', 'FLAT_ABOVE_ALL_PAY', false]);
  assert.ok(ar.text.includes('New York State: the percent needed for you would be above 100. Check this year\'s percent and the tax taken out.'), ar.text);
  // FLAT_WITHHELD_NEEDED in "current" mode, without the other job's Form IT-2104: OS13's line, naming the form to copy under "Advanced".
  const need = osCCopy(NF_C22, {}, { 's1-nx-w4-status': 'joint' });
  assert.deepStrictEqual([need.plan.returns[0].ny.status, need.plan.returns[0].ny.flatBlockedBy, 'result' in need.shown], ['NO_PLAN', 'FLAT_WITHHELD_NEEDED', false]);
  assert.ok(need.text.includes('New York State: copy your spouse\'s Form IT-2104 under "Advanced". The tax already taken out is one total for both of you, so the page cannot tell how much of it was yours.'), need.text);
  const sp = osCCopy(Object.assign({}, NF_C22, { 's0-nx-flat': false, 's1-nx-flat': true }), {}, { 's1-nx-w4-status': 'joint' });
  assert.strictEqual(sp.plan.returns[0].ny.flatBlockedBy, 'FLAT_WITHHELD_NEEDED');
  assert.ok(sp.text.includes('New York State: copy your Form IT-2104 under "Advanced". The tax already taken out is one total for both of you, so the page cannot tell how much of it was your spouse\'s.'), sp.text);
  osCNoTyping(need.text + sp.text);
  // In "auto" mode the table person's forms are the routine's, so the same household has a plan (no line for check 5a).
  const auto = nextPage(Object.assign({}, NF_C22, { 's1-nx-it-status': '', 's1-nx-it-line1': '' }));
  assert.deepStrictEqual([auto.plan.returns[0].ny.status !== 'NO_PLAN', 'result' in auto.shown], [true, true]);
  // FLAT_WITHHELD_ABOVE_TOTAL cannot occur: the hidden tax box is never sent.
  const above = nextPage(Object.assign({}, NF_C22, { 's0-nx-flat-wh': '13,000' }));
  assert.ok(!('priorWithheld' in above.nx.input.spouses[0].nextYear.nyFlat) && above.plan.returns[0].ny.flatBlockedBy === null);
  const src = template.slice(template.indexOf('function nxFlatBlockedText'), template.indexOf('// P9 and P4'));
  assert.ok(!src.includes("case 'FLAT_PERCENT_MISSING'") && !src.includes("case 'FLAT_WITHHELD_MISSING'"), 'no line for a retired code');
});
test('fixed percent case 23 (OS13): a typed percent and tax in the hidden boxes change nothing; the pay base, P14 with no sentence to type, P7 in "current" mode', () => {
  const r = osCOpen(nextPage(Object.assign({}, NF_C22, { 's0-nx-flat-wh': '' })).p), t = r.plan.returns[0].ny, F = flatNy(r);
  assert.deepStrictEqual([t.route, t.status, t.balance, t.balanceAfter, t.tolerance], ['EXACT', 'INCREASE', 8799, -6, 15]);
  assert.deepStrictEqual([F.base, F.priorBase, F.percentNow, F.nowKnown, F.takenOutNow, F.percentWrite], [15000000, null, null, false, null, 58700]);
  for (const s of ['New York State for you: your 2027 pay after 401(k) and other amounts taken out before tax is about $150,000. 5.87% of it takes out about $8,805.',
    OS_P14('you')]) assert.ok(r.moreText.includes(s), s + ' | ' + r.moreText);
  assert.ok(!r.moreText.includes('This assumes your payroll used the same percent'), 'only for the own base');
  osCNoTyping(r.moreText);
  // "current" mode: S29 cannot be worked out without this year's percent; P7 says so with no sentence to type.
  const c = osCCopy(NF_C22, {}, { 's1-nx-it-status': 'married', 's1-nx-it-line1': '0', 's1-nx-w4-status': 'joint' });
  assert.ok(!c.moreText.includes('If you change nothing'), c.moreText);
  assert.ok(c.moreText.includes('What changing nothing would give is not shown. The page does not know the percent your payroll takes out now for New York State tax.'), c.moreText);
  osCNoTyping(c.moreText);
  // The only New York job on the return: this year's tax is "Tax already taken out"; blank, the plan uses the pay base too.
  const s1 = osCOpen(nextPage(Object.assign({}, NF_C19, { 'wh-ny': '' }), { status: 'single' }).p), t1 = s1.plan.returns[0].ny;
  assert.deepStrictEqual([t1.route, t1.balanceAfter, flatNy(s1).percentWrite, flatNy(s1).nowKnown], ['FLAT', -4, 55700, false]);
  assert.ok(s1.moreText.includes(OS_P14('you')), s1.moreText);
  osCNoTyping(s1.moreText);
});
// docs/spec.md 22.11.1: nothing typed for the percent (Flat percent 8); since 20.8.11 OS13 every flat person is in this case, with d = 2.
const NF_C26 = { 's0-work': 'NY', 's0-salary': '200,000', 's0-k401': '15,000', 'wh-fed': '33,000', 'wh-ny': '10,890', 'wh-nj': '0', 's0-nx-paychecks': '26',
  's0-nx-pay': '210,000', 's0-nxa-k401': '10,000', 's0-nx-w4-status': 'single', 's0-nx-other': 'no', 's0-nx-flat': true };
const NF_C27 = Object.assign({}, NF_C22, { 's0-nx-flat-pct': '', 's0-nx-flat-wh': '', 's1-nx-flat': true });
test('fixed percent case 25: nothing typed, this year\'s tax known; "5.57%" with no "now", the pay base notes, P14 and the rounding line; no hint (OS13)', () => {
  const r = osCOpen(nextPage(Object.assign({}, NF_C19, { 's0-nx-flat-pct': '' }), { status: 'single' }).p), t = r.plan.returns[0].ny, F = flatNy(r);
  assert.deepStrictEqual([t.route, t.status, t.tax, t.projected, t.balance, t.balanceAfter, t.tolerance], ['FLAT', 'INCREASE', 11136, 10890, 246, -4, 20]);
  assert.deepStrictEqual([F.percentNow, F.decimals, F.base, F.nowKnown, F.takenOutNow, F.percentWrite, F.takenOutAfter], [null, 2, 20000000, true, 1089000, 55700, 1114000]);
  assert.deepStrictEqual(osCPay(r.p, 0, 'ny'), [['Flat percentage', '5.57%']]);
  assert.ok(!r.text.includes('(now') && !p0Now(r), 'P5: no "now" with a blank percent');
  assert.deepStrictEqual(flatRow(r), ['$11,136', '$11,140', '$4 back']);
  for (const s of ['New York State for you: your 2027 pay after 401(k) and other amounts taken out before tax is about $200,000. In 2026 your payroll took out $10,890; the same percent takes out about $10,890 of it. 5.57% of it takes out about $11,140.',
    OS_P14('you')]) assert.ok(r.moreText.includes(s), s + ' | ' + r.moreText);
  assert.ok(!r.moreText.includes('The percent is rounded up to') && !r.moreText.includes('This assumes your payroll used the same percent'), 'the typed-percent notes do not show');
  assert.ok(r.moreText.indexOf('In 2026 your payroll took out') < r.moreText.indexOf('without this year\'s percent') && r.moreText.indexOf('without this year\'s percent') < r.moreText.indexOf('New York\'s own way'), 'P9, P14, then P4');
  assert.ok(r.moreText.indexOf('New York\'s own way') < r.moreText.indexOf(osCRound('you', 55700)), 'then the rounding line, last');
  assert.ok(!r.html.includes('nx-flat-hint'), 'P12 is gone');
  // In "current" mode S29 shows: this year's tax is known (nowKnown).
  const c = osCCopy(Object.assign({}, NF_C19, { 's0-nx-flat-pct': '' }), { status: 'single' });
  assert.ok(c.moreText.includes('If you change nothing, you would owe about $246 for 2027.'), c.moreText);
});
// P5: the payroll's percent never carries "(now ...)" in view.
function p0Now(r) { return /\(now /.test(r.p.el('nx-pay').innerHTML); }
test('fixed percent case 26: nothing typed, a raise and less taken out before tax; DECREASE to 5.57%, S29 from the scaled tax', () => {
  const r = osCOpen(nextPage(NF_C26, { status: 'single' }).p), t = r.plan.returns[0].ny, F = flatNy(r);
  assert.deepStrictEqual([t.route, t.status, t.tax, t.projected, t.balance, t.balanceAfter, t.tolerance], ['FLAT', 'DECREASE', 11136, 11773, -637, -4, 20]);
  assert.deepStrictEqual([F.base, F.takenOutNow, F.target, F.percentWrite], [20000000, 1177297, 1113597, 55700]);
  assert.deepStrictEqual(osCPay(r.p, 0, 'ny'), [['Flat percentage', '5.57%']]);
  assert.ok(!p0Now(r));
  assert.ok(r.moreText.includes('In 2026 your payroll took out $10,890; the same percent takes out about $11,773 of it. 5.57% of it takes out about $11,140.'), r.moreText);
  // S29 in "current" mode reads `balance`, from the scaled tax (-637 for New York State).
  const c = osCCopy(NF_C26, { status: 'single' }, { 's0-nx-w4-status': 'single', 's0-nx-other': 'no' });
  assert.strictEqual(c.plan.returns[0].ny.balance, -637);
  assert.ok(/If you change nothing, you would [^.]*get about \$637 of New York State tax back/.test(c.moreText), c.moreText);
});
test('fixed percent case 27: two blank percents, this year\'s tax unknown; P7 replaces the line about changing nothing, with no sentence to type', () => {
  const r = osCOpen(nextPage(NF_C27).p), t = r.plan.returns[0].ny;
  assert.deepStrictEqual([t.route, t.status, t.projected, t.balance, t.balanceAfter, t.tolerance], ['FLAT', 'INCREASE', 0, 13569, -6, 25]);
  assert.deepStrictEqual([flatNy(r, 0).nowKnown, flatNy(r, 1).nowKnown, flatNy(r, 0).percentWrite, flatNy(r, 1).percentWrite], [false, false, 54300, 54300]);
  assert.deepStrictEqual([osCPay(r.p, 0, 'ny'), osCPay(r.p, 1, 'ny')], [[['Flat percentage', '5.43%']], [['Flat percentage', '5.43%']]]);
  for (const s of ['New York State for you: your 2027 pay after 401(k) and other amounts taken out before tax is about $150,000. 5.43% of it takes out about $8,145.',
    'New York State for your spouse: your 2027 pay after 401(k) and other amounts taken out before tax is about $100,000. 5.43% of it takes out about $5,430.',
    OS_P14('your spouse'), osCRound('you', 54300), osCRound('your spouse', 54300)]) assert.ok(r.moreText.includes(s), s + ' | ' + r.moreText);
  assert.ok(!/In 2026 your payroll took out/.test(r.moreText), 'nowKnown false: no "the same percent" sentence');
  // "current" mode: P7 in S29's place, naming both payrolls.
  const c = osCCopy(NF_C27, {}, { 's1-nx-w4-status': 'joint', 's0-nx-w4-status': 'joint' });
  assert.ok(!c.moreText.includes('If you change nothing'), c.moreText);
  assert.ok(c.moreText.includes('What changing nothing would give is not shown. The page does not know the percent your payrolls take out now for New York State tax.'), c.moreText);
  osCNoTyping(c.moreText + r.moreText);
});
test('fixed percent case 28 (OS13): a percent and tax typed for one person stay hidden; both payrolls are worked out as blank, and P7 names both', () => {
  const r = osCOpen(nextPage(Object.assign({}, NF_C27, { 's0-nx-flat-pct': '5', 's0-nx-flat-wh': '7,200' })).p);
  const blank = osCOpen(nextPage(NF_C27).p);
  assert.strictEqual(JSON.stringify(r.nx.input), JSON.stringify(blank.nx.input));
  assert.deepStrictEqual([flatNy(r, 0).percentWrite, flatNy(r, 1).percentWrite, flatNy(r, 0).nowKnown, flatNy(r, 1).nowKnown], [54300, 54300, false, false]);
  assert.ok(!p0Now(r) && !r.text.includes('(now'), r.text);
  assert.ok(!r.moreText.includes('This assumes your payroll used the same percent'), 'no own base');
  const c = osCCopy(Object.assign({}, NF_C27, { 's0-nx-flat-pct': '5', 's0-nx-flat-wh': '7,200' }), {}, { 's1-nx-w4-status': 'joint', 's0-nx-w4-status': 'joint' });
  assert.ok(c.moreText.includes('The page does not know the percent your payrolls take out now for New York State tax.'), c.moreText);
});
test('fixed percent case 29: a blank percent next to a table job on the exact route; P7 names your payroll in "current" mode', () => {
  const r = osCOpen(nextPage(Object.assign({}, NF_C22, { 's0-nx-flat-pct': '', 's0-nx-flat-wh': '' })).p), t = r.plan.returns[0].ny;
  assert.deepStrictEqual([t.route, t.status, t.projected, t.balance, t.balanceAfter, t.tolerance, flatNy(r).percentWrite], ['EXACT', 'INCREASE', 4770, 8799, -6, 15, 58700]);
  const c = osCCopy(Object.assign({}, NF_C22, { 's0-nx-flat-pct': '', 's0-nx-flat-wh': '' }), {}, { 's1-nx-it-status': 'married', 's1-nx-it-line1': '0', 's1-nx-w4-status': 'joint' });
  assert.deepStrictEqual([c.plan.returns[0].ny.balance, c.plan.returns[0].ny.balanceAfter, flatNy(c).nowKnown], [8799, -6, false]);
  assert.ok(c.moreText.includes('The page does not know the percent your payroll takes out now for New York State tax.') && !c.moreText.includes('If you change nothing'), c.moreText);
});
test('fixed percent case 30: a refund under one step with a blank percent; P9 reads balanceAfter; P13 names the percent\'s decimals', () => {
  const r = osCOpen(nextPage(Object.assign({}, NF_C26, { 's0-k401': '5,000' }), { status: 'single' }).p), t = r.plan.returns[0].ny;
  assert.deepStrictEqual([t.status, t.projected, t.balance, t.balanceAfter, flatNy(r).percentWrite], ['DECREASE', 11169, -33, -4, 55700]);
  assert.deepStrictEqual(osCPay(r.p, 0, 'ny'), [['Flat percentage', '5.57%']]);
  assert.deepStrictEqual(flatRow(r), ['$11,136', '$11,140', '$4 back']);
  assert.ok(!r.moreText.includes('the $33 is less'), 'not the estimate of now');
  // balance 0 with a blank percent still gives a percent (22.5.3 step 6d); the $4 left is under one step of the percent.
  const z = osCOpen(nextPage(Object.assign({}, NF_C19, { 's0-nx-flat-pct': '', 'wh-ny': '11,136' }), { status: 'single' }).p), tz = z.plan.returns[0].ny;
  assert.deepStrictEqual([tz.balance, tz.status, tz.reason, tz.balanceAfter, flatNy(z).percentWrite], [0, 'OVER_WITHHELD', 'UNDER_A_STEP', -4, 55700]);
  assert.deepStrictEqual(osCPay(z.p, 0, 'ny'), [['Flat percentage', '5.57%']]);
  assert.ok(z.moreText.includes('New York State: the $4 is less than one step of your percent, so it comes back when you file.'), z.moreText);
  assert.ok(/This is as close to even as [^.]*the percent's decimals allow\./.test(z.moreText), z.moreText);
});
test('fixed percent 22.9: the routine leaves a flat person no New York State entry, carries line 1 on the other job, and says why', () => {
  for (const [home, want0, want1, rows0] of [['NJ', { 'it-status': '', 'it-line1': '', 'it-line3': '' }, { 'it-status': 'married', 'it-line1': '0' }, { ny: [['Flat percentage', '5.87%']] }],
    ['NYC', { 'it-status': 'married', 'it-line1': '', 'it-line3': '' }, { 'it-status': 'married', 'it-line1': '0' },
      { ny: [['Flat percentage', '5.87%']], nyc: [['Filing status', 'Married'], ['Allowances', '0'], ['Extra per paycheck', '$0']] }],
    ['Yonkers', { 'it-status': 'married', 'it-line1': '0', 'it-line3': '' }, { 'it-status': 'married', 'it-line1': '0' },
      { ny: [['Flat percentage', '5.87%']], yk: [['Filing status', 'Married'], ['Allowances', '0']] }]]) {
    const p = nextPage(Object.assign({}, NF_C22, { 's1-nx-it-status': '', 's1-nx-it-line1': '', 's1-nx-w4-status': '' }), { home }).p;
    const n = osCOpen(p);
    for (const [k, v] of Object.entries(want0)) assert.strictEqual(p.el('s0-nx-' + k).value, v, home + ' you ' + k);
    for (const [k, v] of Object.entries(want1)) assert.strictEqual(p.el('s1-nx-' + k).value, v, home + ' spouse ' + k);
    // OS7 for a fixed-percent person: the State group has only the percent; the city or Yonkers group starts with the status B11 writes.
    for (const [g, want] of Object.entries(rows0)) assert.deepStrictEqual(osCPay(p, 0, g).slice(0, want.length), want, home + ' ' + g);
    const tail = home === 'NYC' ? '; the lines below are for New York City tax.' : home === 'Yonkers' ? '; the lines below are for Yonkers tax.' : '.';
    assert.ok(n.every.includes('Form IT-2104: no New York State entries. Your payroll\'s percent replaces the tables and the form\'s allowances for New York State tax' + tail), home + ': ' + n.every);
    assert.ok(n.every.includes('Your payroll (New York State tax) Percent of pay for 2027 5.87%'), home + ': ' + n.every);
    assert.strictEqual(n.plan.returns[0].ny.route, 'EXACT', home + ': route FLAT or EXACT is not blocked in "auto" mode');
    assert.ok(!/Form IT-2104 line 1 for you:/.test(n.moreText), home + ': the flat person carries no count');
  }
});
test('fixed percent 22.8 P11 with OS13: saved per year and reloaded; export and import keep the hidden percent and tax as typed, never sent', () => {
  const storage = memoryStorage();
  const r = nextPage(Object.assign({}, NF_C22, { 's0-nx-flat-pct': '5.00' }), { storage });
  r.p.ui.saveState();
  const text = r.p.ui.exportText(2026, '2026-12-17');
  assert.deepStrictEqual(JSON.parse(text).years['2026'].you.nextYear.nyFlat, { on: true, percent: 5, percentDecimals: 2, priorWithheld: 7200 });
  const back = loadPage(null, { storage }); back.ui.switchYear(2026);
  const b = nextRead(back);
  assert.deepStrictEqual([back.el('s0-nx-flat').checked, back.el('s0-pp-how-flat').checked, back.el('s0-pp-how-tables').checked, back.el('s0-nx-flat-pct').value, back.el('nx-forms').open],
    [true, true, false, '5.00', false], 'OS11: loading a fixed percent opens no fold');
  assert.deepStrictEqual(plain(b.nx.input), plain(r.nx.input));
  assert.deepStrictEqual(plain(b.nx.input.spouses[0].nextYear.nyFlat), osCFlatSent(0));
  back.ui.switchYear(2025);
  assert.deepStrictEqual([back.el('s0-nx-flat').checked, back.el('s0-pp-how-tables').checked], [false, true], 'per year');
  const q = loadPage(null, { storage: memoryStorage() }), plan = q.ui.planImport(text);
  assert.deepStrictEqual([plan.error, plain(plan.notes)], [undefined, []]);
  q.ui.applyImport(plan, {}); q.ui.switchYear(2026);
  const c = nextRead(q);
  assert.deepStrictEqual([q.el('s0-nx-flat-pct').value, q.el('s0-nx-flat-wh').value, q.el('s0-nx-flat').checked, q.el('nx-forms').open], ['5.00', '7,200', true, false]);
  assert.deepStrictEqual(plain(c.nx.input), plain(r.nx.input));
  assert.ok(!c.text.includes('5.00') && !c.html.includes('7,200') && !q.el('nx-pay').innerHTML.includes('5.00%'), 'never shown');
  assert.strictEqual(q.ui.exportText(2026, '2026-12-17'), text, 'the same bytes again');
  // An old file has no option: it imports with the option off.
  const old = loadPage(null, { storage: memoryStorage() }), op = old.ui.planImport(fs.readFileSync(path.join(FIXTURE_DIR, 'format-1-new-forms.json'), 'utf8'));
  old.ui.applyImport(op, {}); old.ui.switchYear(2026);
  assert.deepStrictEqual([old.el('s0-nx-flat').checked, old.el('s0-pp-how-tables').checked, old.el('s0-nx-flat-pct').value], [false, true, '']);
  assert.ok(!('nyFlat' in old.ui.w4NextNow().input.spouses[0].nextYear));
  // A percent with more decimals than percentDecimals, or a bad decimals count, is not imported as typed text.
  const bad = JSON.parse(text); bad.years['2026'].you.nextYear.nyFlat.percentDecimals = 7;
  const bp = loadPage(null, { storage: memoryStorage() }).ui.planImport(JSON.stringify(bad));
  assert.ok(bp.error || plain(bp.notes).length, 'percentDecimals 7 is noted');
});
test('fixtures: format-1-ny-flat.json uses every field of the fixed percent (docs/spec.md 22.8 P11)', () => {
  const used = new Set();
  const walk = (o, prefix) => { for (const [k, v] of Object.entries(o)) { const n = prefix ? prefix + '.' + k : k; if (v && typeof v === 'object') walk(v, n); else used.add(n.replace(/^spouse\./, 'you.')); } };
  for (const y of Object.values(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, 'format-1-ny-flat.json'), 'utf8')).years)) walk(y, '');
  const flat = plain(loadPage().ui.FILE_FIELDS).map(f => f.path).filter(n => /\.nyFlat\./.test(n));
  assert.strictEqual(flat.length, 8);
  for (const n of flat) assert.ok(used.has(n.replace(/^spouse\./, 'you.')), 'fixture uses ' + n);
});

console.log('Compare with this year (fake DOM)');
// docs/spec.md section 23, placed by 20.8.11 OS12 (c): inside "Advanced" in "Details", rendered only while both are open (OS10), with the
// worked cases 31 to 35 of 23.12.
const CY_C31 = { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '150,000', 's1-salary': '120,000', 'wh-fed': '42,304', 'wh-ny': '14,454', 's0-nx-paychecks': '26', 's1-nx-paychecks': '26' };
const CY_C32 = { 's0-work': 'NY', 's0-salary': '90,000', 's0-k401': '6,000', 's0-health': '2,400', 'wh-fed': '10,321.92', 'wh-ny': '3,842', 's0-nx-paychecks': '24',
  's0-nx-w4-status': 'single', 's0-nx-w4-step4c': '50', 's0-nx-it-status': 'single', 's0-nx-it-line1': '0' };
const CY_C33 = { 's0-work': 'NY', 's0-salary': '200,000', 's0-k401': '20,000', 'wh-fed': '', 'wh-ny': '9,900', 's0-nx-paychecks': '26', 's0-nx-flat': true,
  's0-nx-w4-status': 'single', 's0-nx-other': 'no' };
const CY_C34 = { 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '120,000', 's1-salary': '60,000', 'wh-fed': '', 'wh-nj': '5,929', 's0-nx-paychecks': '26', 's1-nx-paychecks': '26',
  's0-nx-w4-status': 'joint', 's1-nx-w4-status': 'joint', 's0-nx-nj-box': '2', 's1-nx-nj-box': '2', 's0-nx-nj-rate': 'C', 's0-nx-nj-line4': '0', 's0-nx-nj-line5': '0',
  's1-nx-nj-line4': '0', 's1-nx-nj-line5': '0' };
// Case 35 as 23.12 lists it has no Form W-4 and no federal amount, so federal has no plan and no big answer shows (CY1); the W-4 copied here
// gives the big answer and changes nothing New Jersey reads.
const CY_C35 = { 's0-work': 'NJ', 's0-salary': '70,000', 'wh-fed': '', 'wh-nj': '1,200', 's0-nx-paychecks': '26', 's0-nx-w4-status': 'single', 's0-nx-nj-box': '1',
  's0-nx-nj-line4': '0', 's0-nx-nj-line5': '0' };
const CY_CASES = [['31', CY_C31, { home: 'NY' }, true], ['32', CY_C32, { home: 'NY', status: 'single' }], ['33', CY_C33, { status: 'single' }], ['34', CY_C34, {}],
  ['35', CY_C35, { status: 'single' }]];
// The section is in its own box (#cy-box) inside "Advanced"; cyRead opens "Details" and "Advanced" (OS12) and keeps what it showed.
const cyRead = p => osCOpen(p);
// A case's form boxes are the person's copied forms: "Copy my current forms" ("current", OS8), then the entries. auto: the routine's ("auto").
const cyPage = (f, o, auto) => {
  const copied = {}, rest = {};
  for (const [k, v] of Object.entries(f)) (!auto && /^s[01]-nx-(w4|it|nj|other)/.test(k) ? copied : rest)[k] = v;
  return Object.keys(copied).length ? osCCopy(rest, o, copied) : cyRead(nextPage(rest, o).p);
};
const cySection = r => (r.cy && r.cy.startsWith('<details class="cy"') ? r.cy : null);
// Each row of one tax as [label, mark, amount, gap words, <Y + 1> entry, what changes]; the line under the table; the CY29 line.
function cyRows(r, key) {
  const s = cySection(r), out = [];
  for (const m of s.matchAll(/<tr data-cy-row="([^"]+)">([^]*?)<\/tr>/g)) {
    if (!m[1].startsWith(key + '.')) continue;
    const cell = n => { const c = new RegExp('data-cy="' + n + '">([^<]*)<').exec(m[2]); return c ? unescape(c[1]) : null; };
    out.push(['label', 'mark', 'amount', 'gap', 'next', 'change'].map(cell));
  }
  return out;
}
const cyLine = (r, key) => { const m = new RegExp('data-cy-line="' + key + '">([^<]*)<').exec(cySection(r)); return m ? unescape(m[1]) : null; };
const cyNone = (r, key) => { const m = new RegExp('<p class="cy-none" data-cy-tax="' + key + '">([^<]*)<').exec(cySection(r)); return m ? unescape(m[1]) : null; };
const cyTaxKeys = r => [...cySection(r).matchAll(/data-cy-tax="([^"]+)"/g)].map(m => m[1]);
const CY_NOT_ENTERED = name => name + ': no 2026 amount entered under "Tax already taken out", so there is nothing to compare.';
test('compare with this year CY2 to CY4 with OS12 (c): closed, inside "Advanced" after "Show every box" and before the notes; only while "Details" and "Advanced" are open; the opening lines and every assumption', () => {
  const p = nextPage(CY_C31, { home: 'NY' }).p;
  // OS10 and OS12: with either fold closed, the section is not rendered.
  const closed = nextRead(p);
  assert.deepStrictEqual([p.el('nx-details').open, p.el('nx-more').open, p.el('cy-box').innerHTML, p.ui.nxAdvOpen()], [false, false, '', false]);
  assert.ok(!closed.html.includes('id="cy"'), 'never in the answer');
  p.el('nx-details').open = true; nextRead(p);
  assert.strictEqual(p.el('cy-box').innerHTML, '', '"Details" open, "Advanced" closed');
  const r = cyRead(p), s = cySection(r);
  assert.ok(s.startsWith('<details class="cy" id="cy" data-open-key="cy"><summary id="cy-sum">Compare with 2026: what your forms probably looked like</summary>'), s.slice(0, 200));
  const next = panelHtml(r.p, 'next'), pos = x => { const i = next.indexOf(x); assert.ok(i >= 0, x); return i; };
  assert.ok(pos('id="nx-details"') < pos('id="nx-more"') && pos('id="nx-more"') < pos('id="nx-how"') && pos('id="nx-how"') < pos('id="nx-forms"') &&
    pos('id="nx-forms"') < pos('id="w4-share-field"') && pos('id="w4-share-field"') < pos('id="nx-every-box"') && pos('id="nx-every-box"') < pos('id="cy-box"') &&
    pos('id="cy-box"') < pos('id="nx-more-body"'), 'OS12 (c): the forms choice, "Your forms", S13, "Show every box", "Compare with 2026", then the notes');
  assert.ok(pos('id="nx-result"') < pos('id="nx-pay"') && pos('id="nx-pay"') < pos('id="nx-details"'), 'the answer and the payroll in view, "Details" after them');
  assert.ok(r.words(s).includes('A guess, not your real forms. Each row is a way your forms could have been filled in that takes out about what you entered for 2026 under "Tax already taken out". The page cannot know which one you had. What this assumes:'));
  const assume = [...s.match(/<ul class="cy-assume" id="cy-assume">([^]*?)<\/ul>/)[1].matchAll(/<li>([^<]*)<\/li>/g)].map(m => unescape(m[1]));
  assert.deepStrictEqual(assume, ['2026 had the same number of paychecks as you entered for 2027: you 26, your spouse 26.',
    'Your pay was the same on every paycheck: your 2026 pay divided by your paychecks. The same for 401(k), health and other amounts taken from pay before tax.',
    'Your forms did not change during 2026.', 'Each form\'s filing status matches your return, and every form line not named in a row was empty or 0.',
    'Your employer figured each paycheck to the cent by the published method, without rounding to the dollar.']);
  assert.ok(/<details class="cy-details" id="cy-details" data-open-key="cy-details"><summary>Details<\/summary>/.test(s), 'the nested Details fold, closed');
  assert.ok(s.indexOf('data-cy-tax="0.nj"') < 0 && s.indexOf('data-cy-tax="0.fed"') < s.indexOf('data-cy-tax="0.ny"') && s.indexOf('data-cy-tax="0.ny"') < s.indexOf('id="cy-details"'));
  // Assumptions (6), (8) and (9) where they apply; (1) for one person.
  const a33 = r.words(cySection(cyPage(CY_C33, { status: 'single' })));
  assert.ok(a33.includes('for 2027: 26.') && a33.includes('All the work at your New York job was done in New York State (no Form IT-2104.1).'), a33);
  const nj = r.words(cySection(cyPage(Object.assign({}, CY_C34, { 's1-health': '1,200', 'wh-fed': '20,000' }), {})));
  assert.ok(nj.includes('New Jersey tax was figured on pay after 401(k) only, as the New Jersey return counts it.'), nj);
  const opt = cyPage({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '100,000', 's1-salary': '60,000', 'wh-fed': '20,000', 'wh-ny': '5,000', 'wh-nj': '1,500',
    's0-nx-paychecks': '26', 's1-nx-paychecks': '26', 's0-nx-other': 'no' }, {});
  assert.ok(opt.words(cySection(opt)).includes('New Jersey tax: your New York employer took none out.'), opt.words(cySection(opt)));
  const yk = cyPage({ 's0-work': 'NY', 's0-yonkers': true, 's0-salary': '90,000', 'wh-fed': '10,000', 'wh-ny': '3,000', 'wh-yonkers': '450', 's0-nx-paychecks': '24' }, { home: 'NY', status: 'single' });
  assert.ok(yk.words(cySection(yk)).includes('All the work at your Yonkers job was done in Yonkers.'));
  assert.deepStrictEqual(cyRows(yk, '0.yonkers'), [['Yonkers tax as the employer\'s method gives it (no form entry)', null, '$450', 'about the same, matches', 'no form entry', 'Same entries']]);
});
test('compare with this year case 31: two New York jobs, "checked on both" matches; New York State on two readings; the routine\'s entries in the 2027 column', () => {
  const r = cyPage(CY_C31, { home: 'NY' }, true), t = r.plan.returns[0];
  assert.deepStrictEqual([r.p.ui.nxMode(), t.fed.balanceAfter, t.ny.balanceAfter], ['auto', -24, -19]);
  assert.deepStrictEqual(['s0-nx-w4-step4c', 's1-nx-w4-step4c', 's0-nx-it-line3', 's1-nx-it-line3', 's0-nx-w4-step2', 's0-nx-it-line1'].map(id => r.p.el(id).value), ['365', '292', '12', '9', '', '0']);
  assert.deepStrictEqual(cyRows(r, '0.fed'), [
    ['Two jobs box checked on both forms', null, '$42,304', 'about the same, matches', 'not checked on both; Step 4(c) $365 (you), $292 (your spouse)',
      'The two jobs box is not checked in the 2027 plan. Step 4(c) goes from $0 to $365 on your form, and from $0 to $292 on your spouse\'s'],
    ['Two jobs box not checked, Step 4(c) $651 a paycheck on your form', null, '$42,306', 'about $2 more, matches', 'not checked on both; Step 4(c) $365 (you), $292 (your spouse)',
      'Step 4(c) goes from $651 to $365 on your form, and from $0 to $292 on your spouse\'s']]);
  assert.strictEqual(cyLine(r, '0.fed'), '2 of these match what you entered, within $52.');
  assert.deepStrictEqual(cyRows(r, '0.ny'), [
    ['Married, 0 allowances on your form', null, '$14,454', 'about the same, matches', 'Married, line 1 0, line 3 $12 (you), $9 (your spouse)',
      'Line 3 goes from $0 to $12 on your form, and from $0 to $9 on your spouse\'s'],
    ['Married, but withhold at higher single rate, 5 allowances on your form', 'more allowances than the form\'s worksheet gives you (0)', '$14,441', 'about $13 less, matches',
      'Married, line 1 0, line 3 $12 (you), $9 (your spouse)', 'The 2027 plan uses Married with 0 allowances. Line 3 goes from $0 to $12 on your form, and from $0 to $9 on your spouse\'s']]);
  assert.ok(cySection(r).includes('<p class="cy-note">Fixed percent: the 2026 New York State amount is one total for both of you, so the page cannot check a percent for each of you.</p>'));
  assert.strictEqual(cyLine(r, '0.ny'), '2 of these match what you entered, within $52.');
  assert.deepStrictEqual(cyTaxKeys(r), ['0.fed', '0.ny']);
  const det = r.words(cySection(r).slice(cySection(r).indexOf('id="cy-details"')));
  for (const s of ['Step 3 search, two jobs box checked on both forms: from $0 to $24,735, where your job takes out nothing.',
    'Two jobs box checked on both forms: $951.31 a paycheck for you, $675.77 a paycheck for your spouse.',
    'Two jobs box not checked, Step 4(c) $651 a paycheck on your form: $1,241 a paycheck for you, $386.15 a paycheck for your spouse.',
    'Form IT-2104 worksheet for 2026, line 1: 0 allowances (nothing to count).',
    'Married, but withhold at higher single rate, 5 allowances on your form: $313.91 a paycheck for you, $241.52 a paycheck for your spouse.']) assert.ok(det.includes(s), s);
});
test('compare with this year case 32: one job with an extra amount; "current" mode (copied forms); New York State reading (b) on two bases', () => {
  const r = cyPage(CY_C32, { home: 'NY', status: 'single' }), t = r.plan.returns[0], f = t.fed.people[0];
  assert.deepStrictEqual([r.p.ui.nxMode(), t.fed.status, f.current, f.write, t.fed.balanceAfter, t.ny.status, t.ny.reason, t.ny.balanceAfter],
    ['current', 'DECREASE', 5000, 100, -9, 'OVER_WITHHELD', 'NO_EXTRA_ON_FORM', -32]);
  assert.deepStrictEqual(cyRows(r, '0.fed'), [['Form W-4 as plain, Step 4(c) $50 a paycheck', null, '$10,322', 'about the same, matches', 'Step 4(c) $1', 'Step 4(c) goes from $50 to $1']]);
  assert.strictEqual(cyLine(r, '0.fed'), 'This matches what you entered, within $24.');
  assert.deepStrictEqual(cyRows(r, '0.ny'), [
    ['Single or Head of household, 0 allowances', null, '$3,842', 'about the same, matches', 'Single or Head of household, line 1 0, line 3 $0', 'Same entries'],
    ['4.71% of pay after amounts taken out before tax ($81,600)', null, '$3,843', 'about $1 more, matches', 'the tables (no percent)', 'The 2027 plan uses New York\'s tables and Form IT-2104'],
    ['4.27% of total pay ($90,000)', null, '$3,843', 'about $1 more, matches', 'the tables (no percent)', 'The 2027 plan uses New York\'s tables and Form IT-2104']]);
  assert.strictEqual(cyLine(r, '0.ny'), '3 of these match what you entered, within $24.');
});
test('compare with this year case 33: a fixed percent on two bases first, and the tables only past the worksheet; the plan\'s percent with two decimals (OS13)', () => {
  const r = cyPage(CY_C33, { status: 'single' }), t = r.plan.returns[0].ny, F = t.people.find(x => x.spouse === 0).flat;
  assert.deepStrictEqual([t.route, F.decimals, F.percentWrite, F.takenOutAfter, t.tax, t.balanceAfter], ['FLAT', 2, 55500, 999000, 9976, -14]);
  assert.strictEqual(cyNone(r, '0.fed'), CY_NOT_ENTERED('Federal'));
  assert.strictEqual(cyNone(r, '0.nj'), CY_NOT_ENTERED('New Jersey'));
  assert.deepStrictEqual(cyRows(r, '0.ny'), [
    ['5.50% of pay after amounts taken out before tax ($180,000)', null, '$9,900', 'about the same, matches', '5.55%', 'The percent goes from 5.50% to 5.55%'],
    ['4.95% of total pay ($200,000)', null, '$9,900', 'about the same, matches', '5.55%', 'The 2027 plan sets 5.55% of pay after amounts taken out before tax'],
    ['Single or Head of household, 11 allowances', 'more allowances than the form\'s worksheet gives you (0)', '$9,926', 'about $26 more, matches', 'a fixed percent, 5.55%',
      'The 2027 plan uses a fixed percent of pay']]);
  assert.strictEqual(cyLine(r, '0.ny'), '3 of these match what you entered, within $26.');
  assert.deepStrictEqual(cyTaxKeys(r), ['0.fed', '0.ny', '0.nj']);
  // OS13 (CY18): a percent left in the hidden box from before is never shown, so no row says "the percent you typed".
  const typed = cyPage(Object.assign({}, CY_C33, { 's0-nx-flat-pct': '5.50' }), { status: 'single' });
  assert.deepStrictEqual(cyRows(typed, '0.ny'), cyRows(r, '0.ny'));
  assert.ok(!typed.cy.includes('the percent you typed'), typed.cy);
});
test('compare with this year case 34: a New Jersey rate letter; federal has no amount', () => {
  const r = cyPage(CY_C34, {}), t = r.plan.returns[0].nj;
  assert.deepStrictEqual(plain([t.status, t.people.map(f => f.write), t.balanceAfter]), ['INCREASE', [3600, 1800], -38]);
  assert.strictEqual(cyNone(r, '0.fed'), CY_NOT_ENTERED('Federal'));
  assert.deepStrictEqual(cyRows(r, '0.nj'), [['Rate C on your form', null, '$5,930', 'about $1 more, matches', 'rate C (you), no letter (your spouse); line 5 $36 (you), $18 (your spouse)',
    'Line 5 goes from $0 to $36 on your form, and from $0 to $18 on your spouse\'s']]);
  assert.strictEqual(cyLine(r, '0.nj'), 'This matches what you entered, within $52.');
  assert.ok(r.words(cySection(r)).includes('Every rate on your form: no letter (rate B) $5,440, rate A $7,268, rate C $5,930, rate D $6,150, rate E $6,848.'));
  assert.ok(r.words(cySection(r)).includes('Rate C on your form: $182.67 a paycheck for you, $45.39 a paycheck for your spouse.'));
});
test('compare with this year case 35: no setup comes close; the closest is named', () => {
  const r = cyPage(CY_C35, { status: 'single' }), t = r.plan.returns[0].nj;
  assert.deepStrictEqual([t.status, t.reason, t.projected, t.balance], ['OVER_WITHHELD', 'NO_EXTRA_ON_FORM', 2637, -316]);
  assert.deepStrictEqual(cyRows(r, '0.nj'), [['Rate B', null, '$1,430', 'about $230 more', 'no letter (rate A)', 'The forms you copied for 2027 have no rate letter (rate A)']]);
  assert.strictEqual(cyLine(r, '0.nj'), 'None of these comes within $26 of what you entered. The closest, Rate B, takes out about $230 more. Your forms probably had other entries, or changed during 2026.');
  assert.ok(r.words(cySection(r)).includes('Every rate on your form: no letter (rate A) $2,637, rate B $1,430, rate C $1,949, rate D $2,169, rate E $2,628.'));
  assert.strictEqual(cyNone(r, '0.fed'), CY_NOT_ENTERED('Federal'));
  // Above every candidate: a second row with line 5 (CY25).
  const hi = cyPage(Object.assign({}, CY_C35, { 'wh-nj': '3,000' }), { status: 'single' });
  assert.deepStrictEqual(cyRows(hi, '0.nj').map(x => x.slice(0, 4)), [['No letter (rate A)', null, '$2,637', 'about $363 less'],
    ['No letter (rate A), Line 5 $14 a paycheck', null, '$3,001', 'about $1 more, matches']]);
  assert.strictEqual(cyLine(hi, '0.nj'), '1 of these matches what you entered, within $26.');
});
test('compare with this year NP9: every amount is the section 19 functions times the paychecks, every searched entry is the rule\'s', () => {
  const I = loadPage().engine._internal, Y = 2026, sh = (a, P) => I.paycheckShare(a, P), yr = (per, P) => per * P;
  const dollars = c => '$' + Math.floor((c + 50) / 100).toLocaleString('en-US');
  // Case 31 federal: Step 3 0 on "checked on both" is the largest v with C(v) >= E (C(1) < E); Step 4(c) 651 the smallest e with C(e) >= E.
  const E31 = 4230400, g1 = sh(15000000, 26), g2 = sh(12000000, 26);
  const fed = (box, s3, s4) => yr(I.fedPaycheck(Y, g1, 26, 'joint', box, s3, 0, 0, s4, false), 26) + yr(I.fedPaycheck(Y, g2, 26, 'joint', box, 0, 0, 0, 0, false), 26);
  assert.ok(fed(true, 0, 0) >= E31 && fed(true, 100, 0) < E31, 'v + 1 takes out less than entered');
  assert.ok(fed(false, 0, 65100) >= E31 && fed(false, 0, 65000) < E31, 'e - 1 takes out less than entered');
  const r31 = cyPage(CY_C31, { home: 'NY' }, true);
  assert.deepStrictEqual(cyRows(r31, '0.fed').map(x => x[2]), [dollars(fed(true, 0, 0)), dollars(fed(false, 0, 65100))]);
  // New York State: a is the closest; a - 1 and a + 1 are no closer.
  const E31n = 1445400, ny = (st, a) => yr(I.nysPaycheck(Y, g1, 26, st, a, 0, 10000).total, 26) + yr(I.nysPaycheck(Y, g2, 26, st, 0, 0, 10000).total, 26);
  const gap = c => Math.abs(c - E31n);
  assert.ok(gap(ny('married', 0)) <= gap(ny('married', 1)));
  assert.ok(gap(ny('single', 5)) < gap(ny('single', 4)) && gap(ny('single', 5)) <= gap(ny('single', 6)));
  assert.deepStrictEqual(cyRows(r31, '0.ny').map(x => x[2]), [dollars(ny('married', 0)), dollars(ny('single', 5))]);
  // Case 32: federal on pay after 401(k) and health, Step 4(c) 50; New York State reading (b) on both bases.
  const g = sh(9000000, 24), w = g - sh(600000, 24) - sh(240000, 24), r32 = cyPage(CY_C32, { home: 'NY', status: 'single' });
  assert.ok(yr(I.fedPaycheck(Y, w, 24, 'single', false, 0, 0, 0, 5000, false), 24) >= 1032192 && yr(I.fedPaycheck(Y, w, 24, 'single', false, 0, 0, 0, 4900, false), 24) < 1032192);
  assert.strictEqual(cyRows(r32, '0.fed')[0][2], dollars(yr(I.fedPaycheck(Y, w, 24, 'single', false, 0, 0, 0, 5000, false), 24)));
  assert.strictEqual(cyRows(r32, '0.ny')[0][2], dollars(yr(I.nysPaycheck(Y, w, 24, 'single', 0, 0, 10000).total, 24)));
  const hOf = b => Math.floor((2 * 384200 * 10000 + b) / (2 * b)), FOf = (h, b) => Math.floor((2 * 100 * h * b + 1000000) / 2000000);
  assert.deepStrictEqual([hOf(8160000), hOf(9000000)], [471, 427]);
  assert.deepStrictEqual(cyRows(r32, '0.ny').slice(1).map(x => x[2]), [dollars(FOf(471, 8160000)), dollars(FOf(427, 9000000))]);
  // Case 33: 11 allowances is closer than 10 and 12.
  const w33 = sh(20000000, 26) - sh(2000000, 26), ny33 = a => yr(I.nysPaycheck(Y, w33, 26, 'single', a, 0, 10000).total, 26), g33 = a => Math.abs(ny33(a) - 990000);
  assert.ok(g33(11) < g33(10) && g33(11) <= g33(12));
  assert.strictEqual(cyRows(cyPage(CY_C33, { status: 'single' }), '0.ny')[2][2], dollars(ny33(11)));
  // Cases 34 and 35: every New Jersey candidate, the shown one the closest.
  const a = sh(12000000, 26), b = sh(6000000, 26), nj34 = L => yr(I.njPaycheck(a, 26, L, 0, 0, Y).total, 26) + yr(I.njPaycheck(b, 26, 'B', 0, 0, Y).total, 26);
  const c34 = ['B', 'A', 'C', 'D', 'E'].map(L => Math.abs(nj34(L) - 592900));
  assert.strictEqual(Math.min(...c34), c34[2]);
  assert.strictEqual(cyRows(cyPage(CY_C34, {}), '0.nj')[0][2], dollars(nj34('C')));
  const nj35 = L => yr(I.njPaycheck(sh(7000000, 26), 26, L, 0, 0, Y).total, 26), c35 = ['A', 'B', 'C', 'D', 'E'].map(L => Math.abs(nj35(L) - 120000));
  assert.strictEqual(Math.min(...c35), c35[1]);
  assert.strictEqual(cyRows(cyPage(CY_C35, { status: 'single' }), '0.nj')[0][2], dollars(nj35('B')));
});
test('compare with this year NP8: only with paycheck tables and the big answer; each tax gets its block or exactly one plain line', () => {
  for (const [name, f, o, press] of CY_CASES) assert.ok(cySection(cyPage(f, o, press)) !== null, 'case ' + name);
  // 2025 has no paycheck tables; case 35 as 23.12 lists it has no big answer; the stub engine has no plan.
  const y25 = cyPage(CY_C32, { home: 'NY', status: 'single', year: 2025 });
  assert.ok(y25.plan && 'result' in y25.shown && y25.cy === '', '2025');
  const noBig = cyPage(Object.assign({}, CY_C35, { 's0-nx-w4-status': '' }), { status: 'single' });
  assert.ok(!('result' in noBig.shown) && noBig.cy === '', 'no big answer');
  // CY29 (2), (3), (4), and an optional tax with $0 entered and no one who must take it out.
  // (2): 25 paychecks has no plan in "auto" (no big answer, so no section, CY1); with the forms copied ("current") the plan shows.
  const p2a = cyPage({ 's0-work': 'NY', 's0-salary': '90,000', 'wh-fed': '10,000', 'wh-ny': '3,000', 's0-nx-paychecks': '25' }, { home: 'NY', status: 'single' });
  assert.ok(!('result' in p2a.shown) && p2a.cy === '', 'auto, 25 paychecks');
  const p2 = cyPage({ 's0-work': 'NY', 's0-salary': '90,000', 'wh-fed': '10,000', 'wh-ny': '3,000', 's0-nx-paychecks': '25', 's0-nx-w4-status': 'single',
    's0-nx-it-status': 'single', 's0-nx-it-line1': '0' }, { home: 'NY', status: 'single' });
  assert.strictEqual(p2.p.ui.nxMode(), 'current');
  assert.deepStrictEqual([cyNone(p2, '0.fed'), cyNone(p2, '0.ny')], ['Federal', 'New York State'].map(n => n + ': the page needs your paychecks as 12, 24, 26 or 52 (27 or 53 with an extra payday) to work out the 2026 forms.'));
  const p3 = cyPage({ 's0-work': 'NY', 's0-salary': '0', 'wh-fed': '100', 'wh-ny': '50', 's0-nx-paychecks': '26' }, { home: 'NY', status: 'single' });
  assert.deepStrictEqual([cyNone(p3, '0.fed'), cyNone(p3, '0.ny')], ['Federal: no 2026 pay entered for this job.', 'New York State: no 2026 pay entered for this job.']);
  const p4f = { 's0-work': 'NY', 's0-salary': '100,000', 'wh-fed': '15,000', 'wh-ny': '5,000', 'wh-nj': '300', 's0-nx-paychecks': '26', 's0-nx-other': 'yes' };
  const p4 = cyPage(p4f, { status: 'single' });
  assert.strictEqual(cyNone(p4, '0.nj'), 'New Jersey: the $300 was taken out by an employer that does not have to take New Jersey tax out, and no form line sets how much.');
  assert.ok(!p4.words(cySection(p4)).includes('employer took none out'), 'no assumption for a tax with no rows');
  const p0 = cyPage(Object.assign({}, p4f, { 'wh-nj': '0', 's0-nx-other': 'no' }), { status: 'single' });
  assert.strictEqual(cyNone(p0, '0.nj'), 'New Jersey: no employer here has to take New Jersey tax out, and you entered $0, so there is nothing to compare.');
  // Every applicable tax once: a NYC couple with a Yonkers job, joint and separate.
  const nyc = { 's0-work': 'NY', 's1-work': 'NY', 's1-yonkers': true, 's0-salary': '150,000', 's1-salary': '90,000', 'wh-fed': '30,000', 'wh-ny': '9,000', 'wh-nyc': '5,000', 'wh-yonkers': '400',
    's0-nx-paychecks': '26', 's1-nx-paychecks': '24' };
  assert.deepStrictEqual(cyTaxKeys(cyPage(nyc, { home: 'NYC' })), ['0.fed', '0.ny', '0.nyc', '0.yonkers']);
  // Married filing separately: the Form IT-2104 status stays blank until picked in the payroll (OS6 (b)); no section before.
  const sp = nextPage(Object.assign({}, nyc, { 'sp-wh-fed': '9,000', 'sp-wh-ny': '3,000', 'sp-wh-nyc': '2,000', 'sp-wh-yonkers': '300' }), { home: 'NYC', status: 'separate' }).p;
  assert.strictEqual(cyRead(sp).cy, '', 'no big answer until the statuses are picked');
  osCRadio(sp, 's0-pp-itst-married'); osCRadio(sp, 's1-pp-itst-married');
  const sep = cyRead(sp);
  assert.deepStrictEqual(cyTaxKeys(sep), ['0.fed', '0.ny', '0.nyc', '1.fed', '1.ny', '1.nyc', '1.yonkers']);
  assert.ok(sep.words(cySection(sep)).includes('Federal, your spouse\'s return You entered $9,000 for 2026.'));
  for (const [key, rows] of [['0.ny', 4], ['1.yonkers', 1]]) assert.strictEqual(cyRows(sep, key).length, rows, key);
  assert.ok(cyRows(sep, '0.ny').length <= 4 && cyRows(cyPage(nyc, { home: 'NYC' }), '0.nyc').every(x => /^Married/.test(x[0])));
});
test('compare with this year NP7: nothing sent or saved changes; the fold\'s state is kept while the page is open, never saved; rows only recompute on their inputs (the pay box, OS13)', () => {
  const storage = memoryStorage(), r = cyPage(CY_C34, { storage }), p = r.p;
  const X = p.input(), X1 = plain(r.nx.input), saved = storage.getItem(p.ui.STORAGE_KEY), file = p.ui.exportText(2026, '2026-12-17');
  assert.deepStrictEqual(plain(r.plan), plain(p.engine.computeTaxes(r.nx.input).nextYearPlan), 'the plan is the engine\'s');
  p.el('inputs').dispatch('toggle', { getAttribute: () => 'cy', open: true });
  p.el('inputs').dispatch('toggle', { getAttribute: () => 'cy-details', open: true });
  const o = cyRead(p);
  assert.ok(o.cy.includes('<details class="cy" id="cy" data-open-key="cy" open>') && o.cy.includes('id="cy-details" data-open-key="cy-details" open>'), 'kept open');
  assert.deepStrictEqual([p.input(), plain(o.nx.input), storage.getItem(p.ui.STORAGE_KEY), p.ui.exportText(2026, '2026-12-17')], [X, X1, saved, file]);
  assert.deepStrictEqual(plain(o.plan), plain(r.plan));
  p.el('inputs').dispatch('toggle', { getAttribute: () => 'cy', open: false });
  assert.strictEqual(storage.getItem(p.ui.STORAGE_KEY), saved);
  assert.ok(cyRead(p).cy.includes('<details class="cy" id="cy" data-open-key="cy">'), 'closed again');
  // 23.10 as OS13 reads it ("boxes", there are no sliders): a new <Y + 1> pay reads the new plan but makes no section 19 call; a paychecks answer recomputes.
  const I = p.engine._internal, real = I.njPaycheck;
  let calls = 0;
  I.njPaycheck = function () { calls++; return real.apply(this, arguments); };
  try {
    p.type('s0-nx-pay', '130,000');
    const s = cyRead(p);
    assert.strictEqual(p.el('s0-nx-pay').value, '130,000');
    assert.notDeepStrictEqual(plain(s.plan), plain(r.plan), 'the plan moved');
    assert.strictEqual(calls, 0, 'no section 19 call on a pay change');
    assert.deepStrictEqual(cyRows(s, '0.nj').map(x => x.slice(0, 4)), cyRows(r, '0.nj').map(x => x.slice(0, 4)));
    assert.notStrictEqual(cyRows(s, '0.nj')[0][4], cyRows(r, '0.nj')[0][4], 'the 2027 column follows the shown plan');
    p.type('s1-nx-paychecks', '24');
    nextRead(p);
    assert.ok(calls > 0, 'a paychecks answer recomputes');
  } finally { I.njPaycheck = real; }
});
// NP10 (headless Chrome, run with the other layout checks): the section opened fits without sideways scrolling; amounts do not wrap.
async function cyLayoutCheck(W, f, home) {
  const s = cdpSession(CHROME);
  const timer = setTimeout(() => s.close(), 60000);
  try {
    const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => s.send(m, p, sessionId);
    const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;
    await call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 600 });
    await call('Page.enable');
    await call('Page.navigate', { url: 'file://' + built.out });
    for (let i = 0; i < 100 && (await evalJs("document.readyState + ':' + !!document.getElementById('card-income')")) !== 'complete:true'; i++) await new Promise(r => setTimeout(r, 50));
    await evalJs(`(() => { const h = document.getElementById('home-${home}'); h.checked = true; h.dispatchEvent(new Event('change', { bubbles: true }));
      const f = ${JSON.stringify(f)}; for (const [k, v] of Object.entries(f)) document.getElementById(k).value = v;
      document.getElementById('inputs').dispatchEvent(new Event('input', { bubbles: true }));
      document.getElementById('tab-next').click(); return 1; })()`);
    // OS12 (c): the section is rendered only while "Details" and "Advanced" are open; opening them recalculates.
    await evalJs("(() => { document.getElementById('nx-details').open = true; document.getElementById('nx-more').open = true; " +
      "document.getElementById('inputs').dispatchEvent(new Event('change', { bubbles: true })); return 1; })()");
    for (let i = 0; i < 40 && !(await evalJs("!!document.getElementById('cy')")); i++) await new Promise(r => setTimeout(r, 50));
    await evalJs("(() => { document.getElementById('cy').open = true; document.getElementById('cy-details').open = true; return 1; })()");
    return JSON.parse(await evalJs(`JSON.stringify((() => { const W = window.innerWidth, c = document.getElementById('cy'), bad = [];
      c.querySelectorAll('*').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 0 && (r.right > W + 0.5 || r.left < -0.5)) bad.push(e.tagName.toLowerCase() + '.' + e.className + ' right=' + Math.round(r.right)); });
      const nums = [...c.querySelectorAll('td.num')];
      return { W, sw: document.documentElement.scrollWidth, open: c.open, rows: c.querySelectorAll('tr[data-cy-row]').length, bad: bad.slice(0, 6),
        wrapped: nums.filter(e => getComputedStyle(e).whiteSpace !== 'nowrap' || e.scrollWidth > e.clientWidth + 0.5).map(e => e.textContent) }; })())`));
  } finally { clearTimeout(timer); s.close(); }
}
async function cyLayoutTest() {
  await asyncTest('compare with this year NP10: the section and its tables, opened, fit at 360 and 1280 px without sideways scrolling; amounts do not wrap', async () => {
    for (const W of [360, 1280]) {
      for (const [f, home, rows] of [[CY_C31, 'NY', 4], [CY_C34, 'NJ', 1]]) {
        const m = await cyLayoutCheck(W, f, home), label = `${home} at ${W}px`;
        assert.deepStrictEqual([m.W, m.open, m.rows], [W, true, rows], label);
        assert.ok(m.sw <= W, `${label}: page is ${m.sw}px wide; ${m.bad.join(', ')}`);
        assert.deepStrictEqual(m.bad, [], label + ': past the edge');
        assert.deepStrictEqual(m.wrapped, [], label + ': amounts wrapped or cut');
      }
    }
  });
}

console.log('Public page');
test('footer on every tab: estimate wording, source link, years covered from the supported list', () => {
  const p = loadPage();
  const foot = template.slice(template.indexOf('<footer class="site-foot"'), template.indexOf('</footer>', template.indexOf('<footer class="site-foot"')));
  assert.ok(foot.includes('<p>An estimate, not tax advice and not a filed return. Your numbers stay in this browser.</p>'), foot);
  assert.ok(foot.includes('<a href="https://github.com/mbarany/tax-calculator" id="source-link">Source and how it is checked</a>'));
  assert.ok(template.indexOf('<footer class="site-foot"') > template.indexOf('</main>'), 'outside the tab panels, so it shows on every tab');
  assert.strictEqual(p.el('years-covered').textContent, 'Covers 2025, 2026');
});
test('build stamp: one placeholder, in the footer after the years line', () => {
  assert.strictEqual(template.split(BUILD_PLACEHOLDER).length, 2);
  const foot = template.slice(template.indexOf('<footer class="site-foot"'), template.indexOf('</footer>', template.indexOf('<footer class="site-foot"')));
  assert.ok(foot.includes('<span id="years-covered"></span></p>\n  <p id="build-info">' + BUILD_PLACEHOLDER + '</p>'), foot);
  assert.ok(!html.includes(BUILD_PLACEHOLDER), 'placeholder replaced in the built page');
});
test('build stamp: the built page shows the fixed date and a link to the full commit', () => {
  const link = '<a href="' + COMMIT_URL_BASE + FIXED_BUILD_SHA + '" id="build-commit">a1b2c3d</a>';
  assert.ok(html.includes('<p id="build-info">Built 2026-12-10 from ' + link + '</p>'), html.match(/<p id="build-info">.*<\/p>/)[0]);
  assert.strictEqual(COMMIT_URL_BASE, SOURCE_URL + '/commit/');
  assert.deepStrictEqual(built.stamp, { date: FIXED_BUILD_DATE, sha: FIXED_BUILD_SHA, dirty: false });
});
test('build stamp: three wordings (commit, commit with local changes, no commit)', () => {
  const link = '<a href="' + COMMIT_URL_BASE + FIXED_BUILD_SHA + '" id="build-commit">a1b2c3d</a>';
  assert.strictEqual(stampHtml({ date: '2026-12-10', sha: FIXED_BUILD_SHA, dirty: false }), 'Built 2026-12-10 from ' + link);
  assert.strictEqual(stampHtml({ date: '2026-12-10', sha: FIXED_BUILD_SHA, dirty: true }), 'Built 2026-12-10 from ' + link + ', with local changes');
  assert.strictEqual(stampHtml({ date: '2026-12-10', sha: null, dirty: false }), 'Built 2026-12-10, local build');
  assert.strictEqual(stampHtml({ date: '2026-12-10', sha: 'A1B2C3D', dirty: false }),
    'Built 2026-12-10 from <a href="' + COMMIT_URL_BASE + 'a1b2c3d" id="build-commit">a1b2c3d</a>', 'uppercase hex is lowercased');
  for (const v of [stampHtml({ date: '2026-12-10', sha: FIXED_BUILD_SHA, dirty: true }), stampHtml({ date: '2026-12-10', sha: null })]) {
    assert.ok(!v.includes('—') && !/target|ping/.test(v), v);
  }
});
test('build stamp: where the commit comes from (BUILD_SHA, then GITHUB_SHA, then git) and the date in UTC', () => {
  const head = 'f'.repeat(40);
  const git = (clean = true) => args => args[0] === 'rev-parse' ? head + '\n' : (clean ? '' : ' M src/page.html\n');
  const lateEvening = new Date('2026-12-10T23:30:00-05:00');
  assert.deepStrictEqual(resolveStamp({}, git(), lateEvening), { date: '2026-12-11', sha: head, dirty: false }, 'UTC date');
  assert.deepStrictEqual(resolveStamp({}, git(false), lateEvening), { date: '2026-12-11', sha: head, dirty: true }, 'tracked changes');
  assert.deepStrictEqual(resolveStamp({ GITHUB_SHA: 'b'.repeat(40) }, git(false), lateEvening), { date: '2026-12-11', sha: 'b'.repeat(40), dirty: false });
  assert.deepStrictEqual(resolveStamp({ GITHUB_SHA: 'b'.repeat(40), BUILD_SHA: 'c'.repeat(40), BUILD_DATE: '2025-01-02' }, git(), lateEvening),
    { date: '2025-01-02', sha: 'c'.repeat(40), dirty: false });
  const missing = () => { const e = new Error('spawn git ENOENT'); e.code = 'ENOENT'; throw e; };
  assert.deepStrictEqual(resolveStamp({}, missing, lateEvening), { date: '2026-12-11', sha: null, dirty: false }, 'git missing');
  const notRepo = () => { throw new Error('fatal: not a git repository'); };
  assert.deepStrictEqual(resolveStamp({}, notRepo, lateEvening), { date: '2026-12-11', sha: null, dirty: false }, 'not a repository');
  assert.deepStrictEqual(resolveStamp({}, () => '<script>alert(1)</script>', lateEvening), { date: '2026-12-11', sha: null, dirty: false }, 'odd git output');
  const statusFails = args => { if (args[0] === 'rev-parse') return head; throw new Error('status failed'); };
  assert.deepStrictEqual(resolveStamp({}, statusFails, lateEvening), { date: '2026-12-11', sha: head, dirty: false });
});
test('build stamp: a malformed BUILD_SHA, GITHUB_SHA or BUILD_DATE stops the build; nothing reaches the page', () => {
  const badShas = ['xyz1234', 'a1b2c3', 'a1b2c3d"><script>alert(1)</script>', 'a1b2c3d onmouseover=alert(1)', 'g'.repeat(40), 'a'.repeat(65), '../../evil', 'a1b2c3d\n'.repeat(2)];
  for (const bad of badShas) {
    assert.throws(() => resolveStamp({ BUILD_SHA: bad, BUILD_DATE: '2026-12-10' }, () => 'a'.repeat(40)), /BUILD_SHA must be/, bad);
    assert.throws(() => resolveStamp({ GITHUB_SHA: bad, BUILD_DATE: '2026-12-10' }, () => 'a'.repeat(40)), /GITHUB_SHA must be/, bad);
    assert.throws(() => stampHtml({ date: '2026-12-10', sha: bad }), /must be/, bad);
    assert.throws(() => renderPage({ stamp: { date: '2026-12-10', sha: bad, dirty: false } }), /must be/, bad);
  }
  for (const bad of ['2026-12-1', '2026/12/10', '10-12-2026', '2026-02-30', '2026-13-01', '2026-12-10<b>', '<img src=x>', 'today']) {
    assert.throws(() => resolveStamp({ BUILD_DATE: bad, BUILD_SHA: FIXED_BUILD_SHA }), /BUILD_DATE must be/, bad);
    assert.throws(() => stampHtml({ date: bad, sha: null }), /must be/, bad);
  }
  const out = fs.readFileSync(built.out, 'utf8');
  assert.ok(!/<script>alert|onmouseover|evil/.test(out), 'the written page is untouched');
});
test('build stamp: a template without the build placeholder, or with two, is refused', () => {
  const real = fs.readFileSync;
  for (const [label, edit] of [['none', t => t.replace(BUILD_PLACEHOLDER, '')], ['two', t => t.replace(BUILD_PLACEHOLDER, BUILD_PLACEHOLDER + BUILD_PLACEHOLDER)]]) {
    fs.readFileSync = (p, ...rest) => { const v = real(p, ...rest); return String(p).endsWith(path.join('src', 'page.html')) ? edit(v) : v; };
    try { assert.throws(() => renderPage({ stamp: { date: '2026-12-10', sha: null } }), /Expected exactly one <!--__BUILD__-->/, label); }
    finally { fs.readFileSync = real; }
  }
});
test('head: title, description, language, viewport and an inline icon', () => {
  assert.ok(/<html lang="en">/.test(template));
  assert.ok(/<meta name="viewport" content="width=device-width, initial-scale=1">/.test(template));
  assert.ok(/<title>Tax Calculator<\/title>/.test(template));
  assert.ok(/<meta name="description" content="[^"]{40,}">/.test(template));
  const icon = template.match(INLINE_ICON);
  assert.ok(icon, 'icon');
  const svg = Buffer.from(icon[0].match(/base64,([^"]+)/)[1], 'base64').toString('utf8');
  assert.ok(/^<svg [^>]*viewBox="0 0 32 32"/.test(svg) && svg.endsWith('</svg>'), svg);
});
test('the page names no person, email address or local path', () => {
  const noLink = html.split('https://github.com/mbarany/tax-calculator').join('');
  assert.ok(!/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/.test(noLink), 'email address');
  assert.ok(!/\/Users\/|\/home\/|[A-Z]:\\\\|file:\/\//.test(noLink), 'local path');
  assert.ok(!/mbarany|michael|barany/i.test(noLink), 'a name');
  assert.ok(!html.includes('3922'), 'a real figure');
});

console.log('One-screen plan, Preview 3 (docs/spec.md 20.8.11, NP11 to NP21, fake DOM)');
// The audit household of 20.8.10 and 20.8.11: 2026, joint, New Jersey home, two New York jobs, typed in, no button.
const OSP_AUD = { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '115,000', 's1-salary': '105,000', 'wh-fed': '14,000', 'wh-ny': '5,200', 's0-nx-paychecks': '26', 's1-nx-paychecks': '24' };
const ospFormIds = p => Array.from(p.ui.NX_IDS || []).filter(id => /-nx-(w4-|it-|nj-)/.test(id));
const ospWords = h => unescape(String(h).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').replace(/ ([.,;:)])/g, '$1').trim();
const ospRows = (p, i, g) => [...p.el(`s${i}-pp-${g}-rows`).innerHTML.matchAll(/<dt>([^<]*)<\/dt><dd>([^<]*)<\/dd>/g)].map(m => [unescape(m[1]), unescape(m[2])]);
const ospCount = p => { const E = p.ctx.TaxEngine, real = E.computeTaxes, log = []; p.ctx.TaxEngine = Object.assign({}, E, { computeTaxes(x) { log.push(x.year); return real(x); } }); return log; };
const ospOpenAdvanced = p => { p.el('nx-details').open = true; p.el('nx-more').open = true; return nextRead(p); };
test('NP11 (20.8.11 OS1): nothing optional, no slider, no button and no form box in view, for four households', () => {
  const cases = [[OSP_AUD, {}], [Object.assign({}, NX_SINGLE, { 's0-work': 'NY', 'wh-ny': '3,000' }), { status: 'single', flat: true }],
    [OSP_AUD, { home: 'NYC' }], [Object.assign({}, OSP_AUD, { 'sp-wh-fed': '7,000' }), { status: 'separate' }]];
  for (const [f, o] of cases) {
    const r = nextPage(f, { home: o.home, status: o.status });
    if (o.flat) { r.p.el('s0-pp-how-flat').checked = true; r.p.el('inputs').dispatch('change', r.p.el('s0-pp-how-flat')); }
    const p = r.p, label = JSON.stringify(o);
    const view = ['nx-head', 'nx-result', 'nx-attn', 'nx-pay'].map(id => p.el(id).hidden ? '' : p.el(id).innerHTML).join(' ') + panelHtml(p, 'next').replace(/<details class="nx-fold nx-details"[\s\S]*$/, '');
    assert.ok(!/type="range"|id="nx-go"|data-nx-go|data-nx-step|Work it out for me/.test(view), label + ': no slider, no button');
    assert.ok(!/optional|provisional/i.test(ospWords(view)), label + ': no "optional" or "provisional" in view');
    const inView = [...view.matchAll(/<(?:input|select|textarea)\b[^>]*\bid="([^"]+)"/g)].map(m => m[1]).filter(id => !/type="hidden"/.test(view.slice(view.indexOf('id="' + id + '"') - 120, view.indexOf('id="' + id + '"'))));
    const allowed = /^s[01]-nx-(pay|paychecks|hpp)$|^s[01]-nxa-(k401|hfsa|hsa)$|^nxa-(don|dcfsa)$|^s[01]-pp-(how|itst|oq)-\w+$/;
    assert.deepStrictEqual(inView.filter(id => !allowed.test(id) && !/^s[01]-nx-(flat|flat-pct|flat-wh)$|^nx-mode$|^s[01]-ps-|^w4-p[01]$/.test(id)), [], label + ': only the OS2 boxes and OS6 controls are inputs in view');
    assert.ok(!/class="hint"/.test(panelHtml(p, 'next').split('id="nx-details"')[0]), label + ': no helper text under a box');
  }
});
test('NP11 (One-screen plan 23): no "provisional" in the step with "Details" closed or open ("Advanced" closed); the list heading has no mark', () => {
  for (const o of [{}, { home: 'NYC' }, { status: 'separate' }]) {
    const r = nextPage(o.status ? Object.assign({}, OSP_AUD, { 'sp-wh-fed': '7,000' }) : OSP_AUD, o), p = r.p, label = JSON.stringify(o);
    assert.ok(r.nx.params.provisionalItems.length > 0, label + ': the plan year 2027 has provisional items');
    // What is in view, as NP11 above reads it; with "Details" open add its own part and the closed "Advanced" summary.
    const stepView = withDetails => ospWords(['nx-head', 'nx-result', 'nx-attn', 'nx-pay'].map(id => p.el(id).hidden ? '' : p.el(id).innerHTML).join(' ') +
      panelHtml(p, 'next').replace(/<details class="nx-fold nx-details"[\s\S]*$/, '') + ' Details ' + (withDetails ? p.el('nx-adds').innerHTML + ' Advanced' : ''));
    const closed = stepView(false);
    assert.ok(closed.includes('What to enter in your payroll'), label + ': step rendered');
    assert.ok(!/provisional/i.test(closed), label + ': "Details" closed: ' + closed.slice(Math.max(0, closed.search(/provisional/i) - 80), closed.search(/provisional/i) + 20));
    p.el('nx-details').open = true; nextRead(p);
    const open = stepView(true);
    assert.ok(open.includes('Some 2027 figures are not published yet; the page uses the 2026 ones for those.'), label + ': the muted sentence stays in "Details"');
    assert.ok(!/provisional/i.test(open), label + ': "Details" open, "Advanced" closed: ' + open.slice(Math.max(0, open.search(/provisional/i) - 80), open.search(/provisional/i) + 20));
    const more = ospOpenAdvanced(p).more;
    assert.ok(more.includes('<h3>Not yet published for 2027</h3>'), label + ': the list heading in "Advanced" has no mark');
    assert.strictEqual((more.match(/<ul[^>]*id="nx-more-provisional"[\s\S]*?<\/ul>/) || [''])[0].split('<li').length - 1, r.nx.params.provisionalItems.length, label + ': the list stays');
  }
});
test('NP12 (OS8): the routine by itself gives the boxes and the plan the press gave, and reruns only when its key changes', () => {
  const r = nextPage(OSP_AUD), p = r.p;
  assert.strictEqual(p.ui.nxMode(), 'auto');
  const auto = Object.fromEntries(ospFormIds(p).map(id => [id, String(p.el(id).value)]));
  const q = loadPage(null, { storage: memoryStorage() }); q.ui.switchYear(2026);
  for (const [id, v] of Object.entries(OSP_AUD)) q.el(id).value = v;
  q.el('inputs').dispatch('change', q.el('s0-salary'));
  q.ui.nxClearForms();
  assert.strictEqual(q.ui.nxMode(), 'current');
  q.ui.nxPress(); q.recalc();
  assert.strictEqual(q.ui.nxMode(), 'auto', 'from "current" with no entry the choice needs no question');
  assert.deepStrictEqual(Object.fromEntries(ospFormIds(q).map(id => [id, String(q.el(id).value)])), auto, 'the same boxes as the press');
  assert.deepStrictEqual(plain(q.ui.w4NextNow().plan), plain(r.plan), 'the same plan');
  // Every OS7 row shows its box value (R6 applied).
  for (const i of [0, 1]) for (const [k, g] of [['w4-step4c', 'fed'], ['it-line3', 'ny']]) {
    const row = ospRows(p, i, g).find(x => x[0] === 'Extra per paycheck');
    assert.strictEqual(row[1], '$' + Number(p.el(`s${i}-nx-${k}`).value.replace(/,/g, '')).toLocaleString('en-US'), `person ${i} ${g}: the row is the box`);
  }
  const log = ospCount(p);
  p.recalc();
  assert.strictEqual(log.filter(y => y === 2027).length, 1, 'an unchanged key: only the shown plan call, no routine');
  for (const [id, v] of [['s0-nx-pay', '120,000'], ['s1-nx-paychecks', '26'], ['nxa-don', '2,000'], ['s0-nxa-k401', '5,000']]) {
    log.length = 0; p.type(id, v);
    assert.ok(log.filter(y => y === 2027).length >= 3, id + ': the routine reruns');
  }
});
test('NP13 (OS10): call bound for the audit household, none for "Advanced" while closed, and the 300 ms delay on typing', () => {
  const p = loadPage(null, { storage: memoryStorage() }); p.ui.switchYear(2026);
  for (const [id, v] of Object.entries(OSP_AUD)) p.el(id).value = v;
  const log = ospCount(p);
  p.el('inputs').dispatch('change', p.el('s0-salary'));
  assert.ok(log.filter(y => y === 2027).length <= 11, 'at most 11 next-year calls: ' + log.filter(y => y === 2027).length);
  log.length = 0; p.recalc(); const closed = log.filter(y => y === 2027).length;
  log.length = 0; ospOpenAdvanced(p); const open = log.filter(y => y === 2027).length;
  assert.strictEqual(closed, 1, 'closed: the shown plan only');
  assert.ok(open >= closed, 'open: the probes may add calls');
  const timers = []; p.ctx.setTimeout = (f, ms) => { timers.push({ f, ms }); return timers.length; }; p.ctx.clearTimeout = id => { if (timers[id - 1]) timers[id - 1].f = null; };
  log.length = 0;
  for (const v of ['1', '11', '116', '116,0', '116,000']) p.type('s0-nx-pay', v);
  assert.strictEqual(log.filter(y => y === 2027).length, 0, 'no next-year call while typing');
  assert.strictEqual(p.el('s0-nx-pay-tag').textContent, '+0.9%', 'the tag follows every keystroke');
  assert.strictEqual(p.el('nx-result').getAttribute('aria-busy'), 'true', 'busy while a run is pending');
  const pending = timers.filter(t => t.f);
  assert.deepStrictEqual(pending.map(t => t.ms), [300], 'one run pending, 300 ms after the last keystroke');
  pending[0].f();
  assert.ok(log.filter(y => y === 2027).length >= 1 && p.el('nx-result').getAttribute('aria-busy') === 'false', 'one run after the delay');
  log.length = 0; p.el('s0-nx-pay').value = '117,000'; p.el('inputs').dispatch('change', p.el('s0-nx-pay'));
  assert.ok(log.filter(y => y === 2027).length >= 1, 'a change event runs at once');
});
test('NP14 (OS8): modes load, save and export as written; an edit under "Advanced" sets "new"; the two choices', () => {
  const storage = memoryStorage();
  const r = nextPage(OSP_AUD, { storage }), p = r.p;
  let saved = p.ui.formFields();
  assert.strictEqual(saved['nx-mode'] || '', '', '"auto" saves no mode');
  assert.deepStrictEqual(ospFormIds(p).filter(id => !/-nx-other$/.test(id) && String(saved[id] || '') !== ''), [], '"auto" saves no form box');
  const exported = JSON.parse(p.ui.exportText('all', '2026-12-18'));
  assert.ok(!JSON.stringify(exported).includes('formsMode') && !JSON.stringify(exported).includes('"w4"'), '"auto" exports no form box and no formsMode');
  assert.ok(!JSON.stringify(r.nx.input).includes('formsMode') && !JSON.stringify(r.run.input).includes('formsMode'), 'never sent');
  const before = p.el('s0-nx-w4-step4c').value;
  p.type('s0-nx-w4-step4c', '300');
  assert.strictEqual(p.ui.nxMode(), 'new', 'an edit leaves "auto"');
  assert.strictEqual(p.el('s0-nx-w4-step4c').value, '300', 'the edit is kept');
  assert.ok(/no longer works out your entries/.test(p.el('nx-attn').innerHTML) && /data-nx-redo/.test(p.el('nx-attn').innerHTML), 'OS11 (b)');
  assert.strictEqual(p.ui.formFields()['nx-mode'], 'new');
  const q = loadPage(null, { storage }); q.ui.switchYear(2026); q.recalc();
  assert.deepStrictEqual([q.ui.nxMode(), q.el('s0-nx-w4-step4c').value], ['new', '300'], '"new" loads back with the box');
  p.ui.nxFill(); p.recalc();
  assert.deepStrictEqual([p.ui.nxMode(), p.el('s0-nx-w4-step4c').value], ['auto', before], '"Work them out again" restores the boxes');
  p.ui.nxClearForms(); p.recalc();
  assert.strictEqual(p.ui.nxMode(), 'current');
  // B5 empties the boxes of the forms each person has (both work in New York: Form W-4 and Form IT-2104); a form not shown keeps its boxes.
  assert.deepStrictEqual(ospFormIds(p).filter(id => /-nx-(w4-|it-)/.test(id) && !/-nx-(other|it-status)$/.test(id) && String(p.el(id).value) !== ''), [], '"Copy my current forms" empties the boxes');
  assert.strictEqual(p.ui.formFields()['nx-mode'], 'current', '"current" written with every box empty');
  p.type('s0-nx-w4-step4c', '50');
  assert.deepStrictEqual([p.ui.nxMode(), p.ui.formFields()['nx-mode'] || ''], ['current', ''], 'with a copied box "current" is not written');
  const c = loadPage(null, { storage }); c.ui.switchYear(2026); c.recalc();
  assert.strictEqual(c.ui.nxMode(), 'current', 'a missing mode with a copied box loads as "current"');
  const dlg = nfDialog(c); c.ui.nxPress();
  assert.strictEqual(dlg.open, true, 'back to "Worked out by the page" with entries asks first');
});
test('NP15 (OS13): the fixed percent sends on, two decimals and priorPreTax only; saved percent entries are kept and never sent', () => {
  const f = Object.assign({}, NX_SINGLE, { 's0-work': 'NY', 'wh-ny': '3,000', 'wh-nj': '', 's0-nx-flat-pct': '5.5', 's0-nx-flat-wh': '2,900' });
  const r = nextPage(f, { status: 'single' }), p = r.p;
  const tablesInput = JSON.stringify(r.nx.input);
  p.el('s0-pp-how-flat').checked = true; p.el('inputs').dispatch('change', p.el('s0-pp-how-flat'));
  const on = nextRead(p), fl = on.nx.input.spouses[0].nextYear.nyFlat;
  assert.deepStrictEqual(Object.keys(fl).sort(), ['on', 'percentDecimals', 'priorPreTax']);
  assert.deepStrictEqual([fl.on, fl.percentDecimals], [true, 2]);
  const row = ospRows(p, 0, 'ny').find(x => x[0] === 'Flat percentage');
  assert.ok(row && /^\d+\.\d\d%$/.test(row[1]), 'two decimals: ' + (row && row[1]));
  const saved = p.ui.formFields();
  assert.deepStrictEqual([saved['s0-nx-flat-pct'], saved['s0-nx-flat-wh']], ['5.5', '2,900'], 'kept as saved');
  assert.ok(/"percent": 5.5/.test(p.ui.exportText('all', '2026-12-18')), 'written back to the export');
  assert.ok(!ospWords(panelHtml(p, 'next').replace(/<details class="nx-fold nx-details"[\s\S]*$/, '')).includes('5.5'), 'the saved percent is not shown');
  p.el('s0-pp-how-tables').checked = true; p.el('inputs').dispatch('change', p.el('s0-pp-how-tables'));
  assert.strictEqual(JSON.stringify(nextRead(p).nx.input), tablesInput, 'back on the tables: the same input as before the switch');
});
test('NP16 (OS3a, OS3c): tags in exact tenths, "new" from 0, "max $L" notes from the next year\'s limits', () => {
  const r = nextPage(Object.assign({}, OSP_AUD, { 's0-k401': '10,000' })), p = r.p;
  for (const [v, t] of [['119,600', '+4.0%'], ['112,125', '-2.5%'], ['115,001', '+0.0%'], ['115,000', 'same as 2026']]) { p.type('s0-nx-pay', v); assert.strictEqual(p.el('s0-nx-pay-tag').textContent, t, v); }
  p.type('nxa-don', '100'); assert.strictEqual(p.el('nxa-don-tag').textContent, 'new', 'donations from 0');
  p.type('s0-nxa-k401', '10,400'); assert.strictEqual(p.el('s0-nxa-k401-tag').textContent, '+4.0%');
  const P1 = p.ctx.TaxEngine.PARAMS[2027];
  assert.strictEqual(p.el('s0-nxa-hfsa-note').textContent, 'max $' + P1.healthFsaLimit.toLocaleString('en-US'));
  for (const id of ['s0-nxa-k401', 's1-nxa-k401', 's0-nxa-hsa', 'nxa-dcfsa']) assert.ok(/^max \$[\d,]+$/.test(p.el(id + '-note').textContent), id);
  p.type('s0-nxa-hfsa', String(P1.healthFsaLimit + 500));
  assert.strictEqual(p.el('s0-nxa-hfsa-over').hidden, false, 'OS3c: one line above the max');
  assert.strictEqual(p.el('s0-nxa-hfsa-over').textContent, '$' + (P1.healthFsaLimit + 500).toLocaleString('en-US') + ' is above the usual 2027 limit of $' + P1.healthFsaLimit.toLocaleString('en-US') + ' and is used as entered.');
  assert.strictEqual(nextRead(p).nx.input.spouses[0].healthFsa, P1.healthFsaLimit + 500, 'the health FSA is used as entered');
  p.type('s0-nxa-hsa', '99,000');
  assert.ok(/^Up to \$[\d,]+ in 2027, so \$[\d,]+ is used\.$/.test(p.el('s0-nxa-hsa-over').textContent), 'the HSA is held to the max: ' + p.el('s0-nxa-hsa-over').textContent);
});
test('NP17 (OS12 (a)): "How the 2027 tax adds up" line by line from the shown next-year values', () => {
  for (const [f, o] of [[OSP_AUD, {}], [Object.assign({}, NX_COUPLE, { 'dep-u6': '2', 'mortgage': '30,000', 'property-tax': '12,000', 'donations': '6,000' }), {}]]) {
    const r = nextPage(f, o), v = r.nx.values[0], n = k => Math.round(Number(v[k]) || 0);
    const rows = [...r.p.el('nx-adds').innerHTML.matchAll(/<th scope="row">([^<]*)<\/th><td>([^<]*)<\/td>/g)].map(m => [unescape(m[1]), unescape(m[2])]);
    const money = x => (x < 0 ? '-$' : '$') + Math.abs(x).toLocaleString('en-US');
    const want = [['Pay, both of you', money(115000 + 105000)]];
    if (f !== OSP_AUD) want[0][1] = money(150000 + 90000);
    want.push(['Pay after deductions taken out before tax', money(n('fed_wages'))]);
    const don = n('fed_charity_deduction') > 0 ? ', with ' + money(n('fed_charity_deduction')) + ' donations' : '';
    want.push(v.fed_itemizes ? ['Itemized deductions' + don, money(-n('fed_itemized_total'))] : ['Standard deduction' + don, money(-n('fed_std_deduction'))]);
    if (n('fed_regular_tax') + n('fed_amt')) want.push(['Federal tax before credits', money(n('fed_regular_tax') + n('fed_amt'))]);
    if (n('fed_ctc_nonrefundable') + n('fed_actc')) want.push(['For your dependents', money(-(n('fed_ctc_nonrefundable') + n('fed_actc')))]);
    if (n('fed_care_credit') + n('fed_eitc')) want.push(['Other federal credits', money(-(n('fed_care_credit') + n('fed_eitc')))]);
    if (n('fed_niit') + n('fed_addl_medicare')) want.push(['Investment income and extra Medicare tax', money(n('fed_niit') + n('fed_addl_medicare'))]);
    want.push(['Federal tax', money(n('fed_total_tax'))], ['New York State tax', money(n('ny_tax'))], ['New Jersey tax', money(n('nj_total_tax'))]);
    assert.deepStrictEqual(rows, want, JSON.stringify(o));
  }
});
test('NP18 (OS4, OS7): the big answer\'s words, the table without a total, and exactly OS7\'s rows per person', () => {
  const r = nextPage(OSP_AUD); r.p.type('s0-nx-other', 'no'); r.p.type('s1-nx-other', 'no');
  const s = nextRead(r.p), h = s.plan.headline;
  const sum = s.plan.returns.reduce((a, rp) => a + ['fed', 'ny', 'nyc', 'yonkers', 'nj'].reduce((b, k) => b + (rp[k] && rp[k].balanceAfter || 0), 0), 0);
  assert.strictEqual(s.shown.result, sum === 0 ? 'about even' : sum < 0 ? 'about $' + (-sum).toLocaleString('en-US') + ' back' : 'about $' + sum.toLocaleString('en-US') + ' to pay');
  assert.ok(/When you file for 2027 in 2028/.test(s.text) && !/Total/.test(s.text), 'OS4 label, no total row');
  assert.ok(h);
  for (const i of [0, 1]) {
    assert.deepStrictEqual(ospRows(r.p, i, 'fed').map(x => x[0]), ['Filing status', 'Two jobs box', 'Dependents amount', 'Extra per paycheck'], 'federal rows');
    assert.deepStrictEqual(ospRows(r.p, i, 'ny').map(x => x[0]), ['Filing status', 'Allowances', 'Extra per paycheck'], 'New York State rows');
    assert.strictEqual(ospRows(r.p, i, 'fed')[0][1], 'Married filing jointly');
    assert.strictEqual(r.p.el(`s${i}-pp-nj`).hidden, true, 'no New Jersey job, no New Jersey group');
    assert.strictEqual(r.p.el(`s${i}-pp-oth-none`).hidden, false, 'answered "No": nothing to enter');
  }
  const sep = nextPage(Object.assign({}, OSP_AUD, { 'sp-wh-fed': '7,000', 's0-nx-it-status': 'married', 's1-nx-it-status': 'married' }), { status: 'separate' });
  assert.ok(/When you each file for 2027 in 2028/.test(sep.text) && /Your return:/.test(sep.text) && /Your spouse's return:/.test(sep.text) || /fill in/.test(sep.text), 'per return for separate');
});
test('NP20 (OS11): a check message on a box under "Advanced" shows one line with "Show", which opens the folds', () => {
  const r = nextPage(OSP_AUD), p = r.p;
  p.type('s0-nx-w4-step4c', 'abc');
  const attn = p.el('nx-attn');
  assert.strictEqual(attn.hidden, false);
  assert.ok(/^You, /.test(ospWords(attn.innerHTML)) && /data-nx-show="s0-nx-w4-step4c"/.test(attn.innerHTML), ospWords(attn.innerHTML));
  assert.ok(/\(1 more under "Advanced"\)/.test(ospWords(attn.innerHTML)), 'the "new" mode line is the second item');
  assert.deepStrictEqual(['nx-details', 'nx-more', 'nx-forms'].map(id => !!p.el(id).open), [false, false, false], 'no fold opens by itself');
  p.ui.goTo('s0-nx-w4-step4c');
  assert.deepStrictEqual(['nx-details', 'nx-more', 'nx-forms'].map(id => !!p.el(id).open), [true, true, true], '"Show" opens the folds');
});
test('NP21 (OS3b, OS9a): health plans per paycheck, and the answer while an other-state question waits', () => {
  const f = Object.assign({}, NX_SINGLE, { 's0-health': '3,000' }), o = { status: 'single' };
  const r = nextPage(f, o), p = r.p, hp = () => nextRead(p).nx.input.spouses[0].healthPremiums;
  assert.deepStrictEqual([p.el('s0-nx-hpp').value, p.el('s0-nx-hpp-note').textContent, hp()], ['115.38', '$3,000 a year', 3000]);
  p.type('s0-nx-paychecks', '');
  assert.deepStrictEqual([p.el('s0-nx-hpp').value, !!p.el('s0-nx-hpp').disabled, p.el('s0-nx-hpp-note').textContent], ['', true, '$3,000 a year'], 'no paychecks: nothing to edit');
  p.type('s0-nx-paychecks', '26'); p.type('s0-nx-hpp', '130.00');
  assert.deepStrictEqual([hp(), p.el('s0-nx-hpp-tag').textContent, p.el('s0-nx-hpp-note').textContent], [3380, '+12.7%', '$3,380 a year']);
  assert.ok(/"healthPerPaycheck": 130\b/.test(p.ui.exportText('all', '2026-12-18')) && !/healthPremiums": 3380/.test(p.ui.exportText('all', '2026-12-18')), 'exported per paycheck, no yearly figure');
  p.type('s0-nx-paychecks', '24'); assert.deepStrictEqual([p.el('s0-nx-hpp').value, hp()], ['130.00', 3120]);
  p.type('s0-nx-paychecks', ''); assert.deepStrictEqual([hp(), p.el('s0-nx-hpp-note').textContent], [3000, 'enter paychecks to count this']);
  p.type('s0-nx-paychecks', '26'); p.type('s0-nx-hpp', '115.38');
  assert.strictEqual(p.ui.formFields()['s0-nx-hpp'] || '', '', 'typing back the prefill clears the saved figure');
  assert.ok(!/month/i.test(ospWords(panelHtml(p, 'next')) + ospWords(p.el('nx-result').innerHTML)), 'no "month"');
  const a = nextPage(OSP_AUD);
  assert.ok(/New Jersey - - not counted yet/.test(a.text) && a.p.el('nx-result').innerHTML.includes('id="nx-wait-line"'), 'OS9a: the waiting row and line');
  const counted = a.plan.returns[0], sum = ['fed', 'ny'].reduce((b, k) => b + counted[k].balanceAfter, 0);
  assert.strictEqual(a.shown.result, sum < 0 ? 'about $' + (-sum).toLocaleString('en-US') + ' back' : sum > 0 ? 'about $' + sum.toLocaleString('en-US') + ' to pay' : 'about even', 'the total leaves New Jersey out');
  a.p.type('s0-nx-other', 'no'); a.p.type('s1-nx-other', 'no');
  const b = nextRead(a.p);
  assert.ok(!/not counted yet/.test(b.text) && /New Jersey \$/.test(b.text), 'answered: the full answer');
});
console.log('Less common situations: extra Social Security (fake DOM)');
// docs/spec.md section 17.10. ssPage types a household, picks the status, then fills the boxes.
function ssPage(fields, opts = {}) {
  const p = loadPage(null, { storage: opts.storage || memoryStorage() });
  p.set(Object.assign({ year: 2026 }, fields));
  if (opts.status) p.type('filing-status', opts.status);
  p.ui.flushSplit();
  const run = p.recalc();
  return { p, run, html: run.html };
}
const SS_MAX = { 2025: '$10,918.20', 2026: '$11,439.00' };
const SS_NOTES = max => [
  'If two or more employers together took out more than ' + max + ' from one person, the extra comes back on your federal return. Each person is counted separately.',
  'If one employer alone took out more than ' + max + ', ask it to pay back the part above that. It does not come back on your tax return. If the employer will not pay, claim it from the Internal Revenue Service with Form 843. Not counted here.',
  'Only one employer and it took out too much? Ask it to pay you back. It does not come back on your tax return and is not counted here.',
  'If too little was taken out, you do not owe the difference on your return. Your employer corrects it.',
  'This changes only your federal refund or amount owed, not your taxes, take-home pay or any state amount. Extra New Jersey and New York payroll amounts are not counted.'
];
const ssBoxHint = max => 'Add box 4 of every W-2 form, or the year-to-date Social Security on each employer\'s last pay stub. Count at most ' + max + ' per employer. Before the year ends, enter what you expect by year end.';
const ssCheck = (run, kind) => run.checks.filter(c => c.kind === kind && /^s[01]-ssw$/.test(c.field || ''));
const centsOf = t => { const m = /^(-?)\$([\d,]+)(?:\.(\d\d))?$/.exec(t); assert.ok(m, 'not page money: ' + t); return (m[1] ? -1 : 1) * (Number(m[2].replace(/,/g, '')) * 100 + Number(m[3] || 0)); };
const balanceCents = t => t.startsWith('$0, nothing') ? 0 : t.startsWith('Refund of ') ? -centsOf(t.slice(10)) : centsOf(t.replace(/^(You owe|Owes) /, ''));

test('Less common situations: on the Taxes already paid tab between Tax already taken out and the W-4 helper, folded on first visit, exact texts', () => {
  const p = loadPage(null, { storage: memoryStorage() });
  const run = p.recalc();
  assert.deepStrictEqual(plain(p.ui.SECTIONS).slice(p.ui.SECTIONS.indexOf('sec-withheld'), p.ui.SECTIONS.indexOf('sec-withheld') + 3), ['sec-withheld', 'sec-ss', 'sec-w4']);
  assert.strictEqual(p.el('sec-ss').open, false, 'folded on first visit');
  const sections = p.el('sections').innerHTML, part = section(sections, 'id="sec-ss"');
  assert.ok(/<summary[^]*Less common situations/.test(part), 'title');
  const text = unescape(part.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ');
  for (const t of ['Most people leave this blank.', 'Social Security taken out by more than one employer',
    'Fill this in only if you had two or more employers this year, or think the wrong amount of Social Security was taken out of your pay.',
    'Social Security taken out of your pay, all employers combined', 'Social Security taken out of your spouse\'s pay, all employers combined',
    ssBoxHint(SS_MAX[2026])].concat(SS_NOTES(SS_MAX[2026]))) assert.ok(text.includes(t), 'missing: ' + t);
  assert.ok(/<label for="s0-ssw">/.test(part) && /<label for="s1-ssw">/.test(part), 'boxes are labelled');
  assert.ok(/aria-describedby="s0-ssw-hint/.test(part) || /id="s0-ssw-hint"/.test(part), 'hint tied to the box');
  // Blank: nothing to fix, nothing to check, the section says Optional and Not entered.
  assert.strictEqual(run.checks.filter(c => SS_IDS_T.includes(c.field)).length, 0);
  assert.strictEqual(run.sections['sec-ss'].level, 'empty');
  assert.strictEqual(p.el('sec-ss-sum').textContent, 'Not entered');
  assert.ok(!('fed_excess_ss_credit' in run.result.values), 'no credit key without an entry');
  assert.ok(!/Extra Social Security coming back/.test(run.html), 'no credit line without an entry');
  // The year's maximum follows the year picked.
  p.set({ year: 2025 }); p.recalc();
  assert.strictEqual(p.el('s0-ssw-hint').textContent, ssBoxHint(SS_MAX[2025]));
  assert.ok(unescape(p.el('ss-notes').innerHTML).includes(SS_NOTES(SS_MAX[2025])[1]));
});
const SS_IDS_T = ['s0-ssw', 's1-ssw'];
test('Less common situations: one box per person on the return who works; hidden boxes keep their entry and are never sent', () => {
  const both = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '200,000', 's1-salary': '200,000', 's0-ssw': '12,000', 's1-ssw': '11,800' };
  for (const status of ['joint', 'separate', 'single', 'hoh']) {
    const { p, run } = ssPage(both, { status });
    const one = status === 'single' || status === 'hoh';
    assert.strictEqual(p.el('s1-ssw-field').hidden, one, status + ': spouse box only for two people');
    assert.strictEqual(p.el('s0-ssw-who').hidden, one, status + ': You / Your spouse heads only for two people');
    assert.strictEqual(run.input.spouses[0].socialSecurityWithheld, 12000, status);
    assert.strictEqual('socialSecurityWithheld' in run.input.spouses[1], !one, status);
    assert.strictEqual(p.el('s1-ssw').value, '11,800', status + ': entry kept');
  }
  const { p, run } = ssPage(Object.assign({}, both, { 's1-work': 'none' }));
  assert.ok(p.el('s1-ssw-box').hidden && !p.el('s1-ssw-none').hidden, 'not working: no box, a short line instead');
  assert.ok(!('socialSecurityWithheld' in run.input.spouses[1]), 'not sent for someone not working');
  assert.strictEqual(run.checks.filter(c => c.field === 's1-ssw').length, 0, 'a hidden box is never checked');
});
test('Less common situations: each box reaches the engine under the right key for every home and status (fixture)', () => {
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'ui-fixtures', 'gather-input-social-security.json'), 'utf8'));
  const base = JSON.parse(fs.readFileSync(path.join(__dirname, 'ui-fixtures', 'gather-input-by-home-and-status.json'), 'utf8'));
  assert.strictEqual(Object.keys(fx.expected).length, 16);
  for (const home of ['NJ', 'NY', 'NYC', 'Yonkers']) for (const status of ['joint', 'separate', 'single', 'hoh']) {
    const k = home + ' ' + status;
    // The fixture differs from the older one only by the new keys.
    const strip = JSON.parse(JSON.stringify(fx.expected[k])); strip.spouses.forEach(s => delete s.socialSecurityWithheld);
    assert.deepStrictEqual(strip, base.expected[k], k + ': fixture adds only socialSecurityWithheld');
    const p = loadPage(null, { storage: memoryStorage() });
    for (const [id, v] of Object.entries(fx.household)) { if (typeof v === 'boolean') p.el(id).checked = v; else p.el(id).value = v; }
    p.type('home', home); p.type('filing-status', status);
    p.ui.flushSplit();
    assert.deepStrictEqual(p.input(), fx.expected[k], k);
  }
});
test('Less common situations: blank, spaces only or unreadable boxes send exactly the input of before', () => {
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'ui-fixtures', 'gather-input-by-home-and-status.json'), 'utf8'));
  for (const fill of ['', '   ', 'abc']) for (const status of ['joint', 'separate', 'single', 'hoh']) {
    const p = loadPage(null, { storage: memoryStorage() });
    for (const [id, v] of Object.entries(fx.household)) { if (typeof v === 'boolean') p.el(id).checked = v; else p.el(id).value = v; }
    p.el('s0-ssw').value = fill; p.el('s1-ssw').value = fill;
    p.type('home', 'NJ'); p.type('filing-status', status);
    p.ui.flushSplit();
    assert.deepStrictEqual(p.input(), fx.expected['NJ ' + status], JSON.stringify(fill) + ' ' + status);
  }
});
test('Less common situations: the credit line shows the engine number with cents, and the shown parts add up to the federal balance to the cent', () => {
  // docs/spec.md 17.11 case 1: 2025 single, salary 190,000, 11,780.00 entered: credit 861.80.
  const { p, run, html } = ssPage({ year: 2025, 's0-work': 'NY', 's0-salary': '190,000', 's0-ssw': '11,780', 'wh-fed': '40,000' }, { status: 'single' });
  const v = run.result.values;
  assert.strictEqual(v.fed_excess_ss_credit, 861.8);
  const shown = displayed(html);
  assert.strictEqual(shown.fed_excess_ss_credit, '$861.80');
  assert.strictEqual(shown.fed_balance, expectedText('fed_balance', v.fed_balance, v));
  assert.ok(unescape(p.el('res-paid').innerHTML.replace(/<[^>]*>/g, '')).includes('Extra Social Security coming back: $861.80'), 'line on the Taxes already paid card');
  assert.ok(!/id="ss-split"/.test(html), 'no split for one person');
  // Full breakdown, All the numbers: a row of its own between Taken out during the year and the balance.
  const all = p.el('all-numbers').innerHTML;
  assert.ok(/Taken out<[^]*Extra Social Security coming back[^]*Refund or amount owed/.test(all), 'row order');
  assert.ok(new RegExp('data-same-as="fed_excess_ss_credit">\\$861\\.80<').test(all), 'copy in All the numbers');
  const cell = k => (new RegExp('data-(?:key|same-as)="' + k + '">([^<]*)<').exec(html) || [])[1];
  const total = centsOf(cell('fed_total_tax')), withheld = centsOf(cell('fed_withheld')), medicare = centsOf(cell('fed_addl_medicare_withheld') || '$0');
  assert.strictEqual(total - medicare - withheld - centsOf(cell('fed_excess_ss_credit')), balanceCents(cell('fed_balance')), 'shown parts add up');
  for (const k of ['fed_balance', 'fed_withheld', 'fed_total_tax']) assert.strictEqual(shown[k], expectedText(k, v[k], v), k);
  // A credit with no withholding entered still shows the balances card.
  const nw = ssPage({ year: 2025, 's0-work': 'NY', 's0-salary': '190,000', 's0-ssw': '11,780' }, { status: 'single' });
  assert.ok(nw.html.includes('id="card-balance"') && /Extra Social Security coming back: <span data-key="fed_excess_ss_credit">\$861\.80</.test(nw.html));
  assert.strictEqual(displayed(nw.html).fed_balance, 'Refund of $861.80');
  // A couple: every key shown once and formatted (checkDisplay), with cents on the balance.
  const jc = ssPage({ year: 2025, 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '190,000', 's1-salary': '50,000', 's0-ssw': '11,780', 'wh-fed': '40,000' });
  assert.strictEqual(jc.run.result.values.fed_excess_ss_credit, 861.8);
  checkDisplay(jc.p, jc.run);
});
test('Less common situations: joint with both people above the maximum shows each part; separate shows each return its own', () => {
  const j = ssPage({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '220,000', 's1-salary': '200,000', 's0-ssw': '13,640.55', 's1-ssw': '12,000', 'wh-fed': '60,000' });
  const v = j.run.result.values;
  assert.deepStrictEqual([v.fed_excess_ss_credit_a, v.fed_excess_ss_credit_b, v.fed_excess_ss_credit], [2201.55, 561, 2762.55]);
  const split = unescape(section(j.html, 'id="ss-split"').replace(/<[^>]*>/g, ''));
  assert.ok(j.html.includes('Extra Social Security coming back: <span data-key="fed_excess_ss_credit">$2,762.55</span>'));
  assert.ok(/You: <span data-key="fed_excess_ss_credit_a">\$2,201\.55<\/span>\. Your spouse: <span data-key="fed_excess_ss_credit_b">\$561\.00<\/span>\./.test(j.html), split);
  checkDisplay(j.p, j.run);
  // Only one person above: no split line.
  const one = ssPage({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '220,000', 's1-salary': '60,000', 's0-ssw': '13,640', 's1-ssw': '3,720', 'wh-fed': '45,000' });
  assert.strictEqual(one.run.result.values.fed_excess_ss_credit, 2201);
  assert.ok(!one.html.includes('id="ss-split"'));
  // Separate: the credit is per return; the sum line and each return's own cell.
  const s = ssPage({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '200,000', 's1-salary': '200,000', 's1-ssw': '12,439', 'wh-fed': '30,000', 'sp-wh-fed': '30,000' }, { status: 'separate' });
  const r = s.run.result.returns;
  assert.deepStrictEqual(plain(r.map(x => x.values.fed_excess_ss_credit)), [0, 1000]);
  assert.strictEqual(s.run.result.values.fed_excess_ss_credit, 1000);
  assert.ok(/All on your spouse's return\./.test(unescape(s.html)), 'one return has it');
  assert.ok(/Federal: extra Social Security coming back/.test(s.html), 'row in the returns table');
  assert.ok(/data-return="1" data-rkey="fed_excess_ss_credit">\$1,000\.00</.test(s.html), 'your spouse\'s return shows its own');
  const both = ssPage({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '200,000', 's1-salary': '200,000', 's0-ssw': '11,939', 's1-ssw': '12,439', 'wh-fed': '30,000', 'sp-wh-fed': '30,000' }, { status: 'separate' });
  assert.ok(/You: <span data-return="0" data-r(?:key|copy)="fed_excess_ss_credit">\$500\.00<\/span>\. Your spouse: <span data-return="1" data-r(?:key|copy)="fed_excess_ss_credit">\$1,000\.00<\/span>\./.test(both.html), 'both returns');
  // Each return's balance equals its own tax less what it paid, to the cent.
  for (const x of both.run.result.returns) {
    const w = x.values;
    assert.strictEqual(Math.round(w.fed_total_tax * 100) - Math.round(w.fed_withheld * 100) - Math.round(w.fed_addl_medicare_withheld * 100) - Math.round(w.fed_excess_ss_credit * 100), Math.round(w.fed_balance * 100));
  }
});
test('Less common situations: the four notes in plain words, each linked to its box; bad entries need a fix, check notes can be confirmed', () => {
  const ui = loadPage().ui;
  assert.strictEqual(ui.plainWarning('Spouse 1 Social Security withheld is not a number; left blank.'), 'The Social Security amount is not a number, so it is left blank.');
  assert.strictEqual(ui.plainWarning('Spouse 2 Social Security withheld was negative; set to 0.'), 'Social Security taken out cannot be below zero, so it is counted as 0.');
  assert.strictEqual(ui.plainWarning('Spouse 2 Social Security withheld ($10500.00) differs from the $11439.00 figured from the salary entered; check box 4 of each W-2.'),
    'The Social Security you entered for your spouse ($10,500.00) is different from the $11,439.00 the calculator works out from your spouse\'s salary. Check that you added box 4 of every W-2 form. If an employer took out too little, you do not owe the rest on your return.');
  assert.strictEqual(ui.plainWarning('Spouse 1 Social Security withheld ($11780.00) is more than the $6200.00 figured from the salary entered; the salary may leave out a job.'),
    'The Social Security you entered for you ($11,780.00) is more than the $6,200.00 the calculator works out from your salary. If you had more than one job, enter the total pay from all jobs as the salary, because the salary also changes the income tax.');
  for (const [w, kind, field] of [['Spouse 1 Social Security withheld is not a number; left blank.', 'bad-entry', 's0-ssw'],
    ['Spouse 2 Social Security withheld was negative; set to 0.', 'bad-entry', 's1-ssw'],
    ['Spouse 2 Social Security withheld ($10500.00) differs from the $11439.00 figured from the salary entered; check box 4 of each W-2.', 'ss-differs', 's1-ssw'],
    ['Spouse 1 Social Security withheld ($11780.00) is more than the $6200.00 figured from the salary entered; the salary may leave out a job.', 'ss-more', 's0-ssw']]) {
    assert.deepStrictEqual(JSON.parse(JSON.stringify(ui.warningMeta(w))), { kind, field }, w);
  }
  // Second check note (case 20): a caution on the box, linked, confirmable.
  const more = ssPage({ year: 2025, 's0-work': 'NY', 's0-salary': '100,000', 's0-ssw': '11,780' }, { status: 'single' });
  const c4 = ssCheck(more.run, 'ss-more');
  assert.strictEqual(c4.length, 1);
  assert.deepStrictEqual([c4[0].level, c4[0].field, typeof c4[0].key], ['caution', 's0-ssw', 'string']);
  assert.ok(new RegExp('<li class="check lvl-caution" data-kind="ss-more" data-source="engine" data-field="s0-ssw"><button type="button" class="check-link" data-goto="s0-ssw">').test(more.p.el('checks-drop').innerHTML), 'linked in the list');
  assert.ok(/confirm-box/.test(more.p.el('s0-ssw-msg').innerHTML), 'confirm box under the field');
  const after = more.p.ui.setConfirmed(c4[0].key, true);
  assert.strictEqual(ssCheck(after, 'ss-more')[0].confirmed, true);
  assert.strictEqual(after.sections['sec-ss'].level, 'ok');
  // First check note: entry below the amount the salary gives.
  const diff = ssPage({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '100,000', 's1-salary': '200,000', 's1-ssw': '10,500' });
  const c3 = ssCheck(diff.run, 'ss-differs');
  assert.deepStrictEqual(plain(c3.map(c => [c.level, c.field, c.text])), [['caution', 's1-ssw',
    'The Social Security you entered for your spouse ($10,500.00) is different from the $11,439.00 the calculator works out from your spouse\'s salary. Check that you added box 4 of every W-2 form. If an employer took out too little, you do not owe the rest on your return.']]);
  // Bad entries: the page's own check, a "Needs a fix" item, on the box, no confirm box.
  for (const [typed, text] of [['abc', 'The Social Security amount is not a number, so it is left blank.'], ['-500', 'Social Security taken out cannot be below zero, so it is counted as 0.']]) {
    const bad = ssPage({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '100,000', 's1-salary': '90,000', 's0-ssw': typed });
    const items = bad.run.checks.filter(c => c.field === 's0-ssw');
    assert.deepStrictEqual(plain(items.map(c => [c.level, c.kind, c.text, c.key])), [['problem', 'bad-entry', text, null]], typed);
    assert.strictEqual(bad.run.sections['sec-ss'].level, 'problem');
    assert.ok(!/confirm-box/.test(bad.p.el('s0-ssw-msg').innerHTML));
    // Opening the item opens the section and focuses the box.
    bad.p.el('sec-ss').open = false;
    bad.p.ui.goTo('s0-ssw');
    assert.strictEqual(bad.p.el('sec-ss').open, true);
    assert.strictEqual(bad.p.ui.selectedTab(), 'paid');
  }
});
test('Less common situations: saved per year, restored, auto-opened; Clear, year copy and older saved data', () => {
  const storage = memoryStorage();
  const { p, run } = ssPage({ year: 2025, 's0-work': 'NY', 's0-salary': '190,000' }, { storage, status: 'single' });
  p.type('s0-ssw', '11,780');
  const saved = JSON.parse(storage.getItem(p.ui.STORAGE_KEY));
  assert.strictEqual(saved.version, 3, 'no new storage version');
  assert.strictEqual(saved.years['2025']['s0-ssw'], '11,780');
  assert.ok(!('sec-ss' in saved.open), 'opened only by the page, not saved as opened');
  const q = loadPage(null, { storage });
  assert.strictEqual(q.el('s0-ssw').value, '11,780');
  assert.strictEqual(q.el('sec-ss').open, true, 'opens itself when it holds an entry');
  assert.strictEqual(q.recalc().result.values.fed_excess_ss_credit, 861.8);
  assert.strictEqual(q.el('sec-ss-sum').textContent, '$11,780.00');
  // Year copy takes the entry along, like the other withholding boxes.
  q.ui.switchYear(2026);
  assert.strictEqual(q.el('s0-ssw').value, '');
  q.ui.copyFromYear();
  assert.strictEqual(q.el('s0-ssw').value, '11,780');
  // An entry alone counts as something entered (no blank state).
  const only = loadPage(null, { storage: memoryStorage() });
  assert.ok(/check-start/.test(only.el('band-checks').innerHTML), 'blank state before');
  only.type('s0-ssw', '5');
  assert.ok(!/check-start/.test(only.el('band-checks').innerHTML), 'an entry ends the blank state');
  // Clear empties it; a fresh page stays blank.
  q.ui.clearYear();
  assert.strictEqual(q.el('s0-ssw').value, '');
  assert.ok(!('socialSecurityWithheld' in q.input().spouses[0]));
  // Older saved data (no ssw keys) loads with blank boxes and the section folded.
  const old = { version: 3, year: 2026, tab: 'paid', open: { 'sec-withheld': true }, results: {}, years: { 2026: { 's0-salary': '99,000', 'wh-fed': '12,000' } } };
  const r = loadPage(null, { storage: memoryStorage({ 'nj-ny-tax-calculator': JSON.stringify(old) }) });
  assert.deepStrictEqual([r.el('s0-ssw').value, r.el('s1-ssw').value, r.el('sec-ss').open], ['', '', false]);
  assert.ok(r.input().spouses.every(s => !('socialSecurityWithheld' in s)));
  assert.strictEqual(r.el('sec-ss-sum').textContent, 'Not entered');
  void run;
});
test('Less common situations: export and import round trip keeps both entries and the same results; 0 is written when typed', () => {
  const { p, run } = ssPage({ 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '220,000', 's1-salary': '60,000', 's0-ssw': '13,640.55', 's1-ssw': '0', 'wh-fed': '45,000' });
  const text = p.ui.exportText(2026, '2026-12-14'), file = JSON.parse(text);
  assert.strictEqual(file.format, 1, 'format stays 1');
  assert.strictEqual(file.years['2026'].you.socialSecurityWithheld, 13640.55);
  assert.strictEqual(file.years['2026'].spouse.socialSecurityWithheld, 0, 'a typed 0 is written');
  const q = loadPage(null, { storage: memoryStorage() });
  const plan = q.ui.planImport(text);
  assert.ok(!plan.error && plan.notes.length === 0, 'clean import');
  q.ui.applyImport(plan, {});
  q.ui.switchYear(2026);
  const back = q.recalc();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(back.input)), JSON.parse(JSON.stringify(run.input)));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(back.result.values)), JSON.parse(JSON.stringify(run.result.values)));
  assert.strictEqual(q.el('sec-ss').open, true, 'imported entry opens the section');
  // A blank box writes nothing.
  const blank = ssPage({ 's0-work': 'NY', 's0-salary': '100,000' });
  const bf = JSON.parse(blank.p.ui.exportText(2026, '2026-12-14')).years['2026'];
  assert.ok(!('socialSecurityWithheld' in (bf.you || {})) && !('socialSecurityWithheld' in (bf.spouse || {})));
});

console.log('Headless Chrome (optional)');
// A GitHub Actions runner (CI set) or a root user cannot use Chrome's sandbox; locally the sandbox stays on.
const CHROME_CI_FLAGS = process.env.CI || (process.getuid && process.getuid() === 0) ? ['--no-sandbox'] : [];
const CHROME = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium']
  .find(p => fs.existsSync(p));
if (!CHROME) {
  console.log('  skip no Chrome found');
} else {
  test('page loads in Chrome from file:// and shows engine output for the default form', () => {
    const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', ...CHROME_CI_FLAGS,
      `--user-data-dir=${path.join(require('os').tmpdir(), 'taxcalc-ui-test-profile')}`,
      '--virtual-time-budget=3000', '--dump-dom', 'file://' + built.out], { encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'ignore'] });
    assert.ok(/id="band"[^>]*data-status="ok"/.test(dom), 'results did not render');
    const resultsDom = dom.slice(dom.indexOf('<body'), dom.indexOf('<script id="engine-script"'));
    const shown = displayed(resultsDom);
    const engineCtx = { console }; engineCtx.globalThis = engineCtx; vm.createContext(engineCtx);
    vm.runInContext(html.match(/<script id="engine-script">([\s\S]*?)<\/script>/)[1], engineCtx);
    const expected = engineCtx.TaxEngine.computeTaxes(blankInput()).values;
    for (const key of ALL_KEYS) {
      assert.ok(key in shown, `${key} not in browser DOM`);
      assert.strictEqual(shown[key], expectedText(key, expected[key], expected), `${key} in browser`);
    }
    for (const id of ['s0-salary', 'wh-nj', 'dcfsa-spouse', 'interest', 'donations', 'donations-range', 'dep-u6', 'more-btn', 'more-menu', 'clear-dialog', 'year',
      'sec-jobs', 'sec-withheld', 'checks']) {
      assert.ok(dom.includes(`id="${id}"`), `missing control ${id}`);
    }
    assert.ok(/<label for="s0-salary">/.test(dom), 'inputs are labelled');
  });
}

// Phone layout: real mobile emulation over the DevTools protocol (--remote-debugging-pipe, Node built-ins only).
function cdpSession(chromePath) {
  const { spawn } = require('child_process');
  const profile = fs.mkdtempSync(path.join(require('os').tmpdir(), 'taxcalc-cdp-'));
  const proc = spawn(chromePath, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', ...CHROME_CI_FLAGS,
    '--remote-debugging-pipe', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const out = proc.stdio[3], inp = proc.stdio[4];
  let seq = 0, buf = '';
  const pending = new Map();
  inp.on('data', d => {
    buf += d.toString('utf8');
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const msg = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      }
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    out.write(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }) + '\0');
  });
  const close = () => { try { proc.kill(); } catch (e) {} try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} };
  return { send, close };
}

const STRESS_FILL = `(() => {
  const set = (id, v) => { const e = document.getElementById(id); e.value = v; };
  set('s0-work', 'NY'); set('s1-work', 'NJ');
  set('s0-salary', '9,250,000'); set('s1-salary', '8,980,000'); set('s0-health', '12,000'); set('s1-k401', '23,500');
  set('wh-fed', '1,000,000'); set('wh-ny', '250,000'); set('interest', '2,500,000'); set('lt-gains', '7,750,000');
  set('donations', '150,000'); set('property-tax', '48,000'); set('childcare', '30,000'); set('dcfsa-amount', '7,500');
  set('dep-u6', '3'); set('dep-college-older', '2'); set('dep-adult', '1');
  set('s0-hsa', '9,550'); set('s1-hsa', '4,300'); document.getElementById('s0-age55').checked = true; set('hsa-coverage', 'self');
  const f = document.getElementById('inputs'); f.dispatchEvent(new Event('input', { bubbles: true }));
  document.querySelectorAll('details').forEach(d => { d.open = true; });
  return document.getElementById('band').getAttribute('data-status');
})()`;
const LAYOUT_PROBE = `JSON.stringify((() => {
  const W = window.innerWidth, bad = [];
  document.querySelectorAll('body *').forEach(e => {
    const r = e.getBoundingClientRect();
    if (r.width > 0 && r.right > W + 0.5) bad.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + e.className) + ' right=' + Math.round(r.right));
  });
  return { W, scrollWidth: document.documentElement.scrollWidth, bad: bad.slice(0, 8),
    bg: getComputedStyle(document.body).backgroundColor, hasIncome: !!document.getElementById('card-income') };
})())`;

async function phoneCheck(scheme) {
  const s = cdpSession(CHROME);
  const timer = setTimeout(() => s.close(), 45000);
  try {
    const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => s.send(m, p, sessionId);
    await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    await call('Page.enable');
    await call('Page.navigate', { url: 'file://' + built.out });
    const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;
    for (let i = 0; i < 100 && (await evalJs("document.readyState + ':' + !!document.getElementById('card-income')")) !== 'complete:true'; i++) {
      await new Promise(r => setTimeout(r, 50));
    }
    const blank = JSON.parse(await evalJs(LAYOUT_PROBE));
    assert.strictEqual(await evalJs(STRESS_FILL), 'ok');
    const full = JSON.parse(await evalJs(LAYOUT_PROBE));
    const tabs = {};
    for (const t of ['about', 'income', 'family', 'expenses', 'paid', 'full']) {
      await evalJs(`document.getElementById('tab-${t}').click(), true`);
      tabs[t] = JSON.parse(await evalJs(LAYOUT_PROBE));
    }
    await evalJs("document.getElementById('tab-income').click(), true");
    await evalJs("document.querySelectorAll('#inputs details').forEach(d => { d.open = false; }), true");
    const collapsed = JSON.parse(await evalJs(LAYOUT_PROBE));
    if (process.env.SCREENSHOT_DIR) {
      const { data } = await call('Page.captureScreenshot', { captureBeyondViewport: true, format: 'png' });
      fs.writeFileSync(path.join(process.env.SCREENSHOT_DIR, `phone-${scheme}.png`), Buffer.from(data, 'base64'));
    }
    return { blank, full, collapsed, tabs };
  } finally { clearTimeout(timer); s.close(); }
}

// Less common situations open, with a credit for both people (joint) and per return (separate): nothing past the right edge.
async function ssLayoutCheck(W, scheme) {
  const s = cdpSession(CHROME);
  const timer = setTimeout(() => s.close(), 60000);
  const out = [];
  try {
    const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => s.send(m, p, sessionId);
    const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;
    await call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 600 });
    await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    await call('Page.enable');
    await call('Page.navigate', { url: 'file://' + built.out });
    for (let i = 0; i < 100 && (await evalJs("document.readyState + ':' + !!document.getElementById('card-income')")) !== 'complete:true'; i++) {
      await new Promise(r => setTimeout(r, 50));
    }
    for (const status of ['joint', 'separate']) {
      await evalJs(`(() => { const f = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '220,000', 's1-salary': '200,000', 's0-ssw': '13,640.55', 's1-ssw': '12,439',
        'wh-fed': '60,000', 'sp-wh-fed': '30,000' }; for (const [k, v] of Object.entries(f)) document.getElementById(k).value = v;
        const r = document.getElementById('fs-${status}'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true }));
        document.getElementById('inputs').dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('sec-ss').open = true; return 1; })()`);
      let split = '';
      for (let i = 0; i < 100 && (split = await evalJs("document.getElementById('band').getAttribute('data-split')")) !== 'done'; i++) await new Promise(r => setTimeout(r, 50));
      for (const t of ['paid', 'full']) {
        await evalJs(`document.getElementById('tab-${t}').click(), true`);
        out.push(Object.assign({ status, tab: t, split }, JSON.parse(await evalJs(LAYOUT_PROBE)),
          JSON.parse(await evalJs(`JSON.stringify({ open: document.getElementById('sec-ss').open, line: !!document.getElementById('ss-back'),
            boxes: ['s0-ssw', 's1-ssw'].filter(id => document.getElementById(id).getClientRects().length).length })`))));
      }
    }
    return out;
  } finally { clearTimeout(timer); s.close(); }
}

// Header band geometry: every element inside the band stays inside its box; height at 1280px.
const BAND_FILLS = {
  blank: {},
  clean: { 's0-salary': '180,000', 's1-salary': '95,000', 'wh-fed': '41,000', 'wh-ny': '9,800', 'wh-nj': '2,100' },
  problems: { 's0-salary': '9,250,000', 's1-salary': '', 'interest': 'abc', 'childcare': '5,000', 'ord-div': '100', 'qual-div': '900', 'wh-fed': '41,000' }
};
const BAND_PROBE = `JSON.stringify((() => {
  const band = document.getElementById('band'), b = band.getBoundingClientRect(), bad = [];
  band.querySelectorAll('*').forEach(e => {
    const r = e.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    if (r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) {
      bad.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + e.className.baseVal === undefined ? e.className : '') + ' ' + [r.left, r.right, r.top, r.bottom].map(Math.round));
    }
  });
  const pill = document.getElementById('check-pill').getBoundingClientRect();
  return { W: window.innerWidth, height: b.height, bad: bad.slice(0, 6), pillH: pill.height, drop: !document.getElementById('checks-drop').hidden };
})())`;
async function bandCheck(scheme) {
  const s = cdpSession(CHROME);
  const timer = setTimeout(() => s.close(), 60000);
  const out = [];
  try {
    const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => s.send(m, p, sessionId);
    const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;
    await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
    await call('Page.enable');
    await call('Page.navigate', { url: 'file://' + built.out });
    for (let i = 0; i < 100 && (await evalJs("document.readyState + ':' + !!document.getElementById('check-pill')")) !== 'complete:true'; i++) {
      await new Promise(r => setTimeout(r, 50));
    }
    for (const W of [1280, 1024, 768, 390]) {
      await call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 600 });
      for (const [state, f] of Object.entries(BAND_FILLS)) {
        await evalJs(`(() => { document.querySelectorAll('.money-input').forEach(e => { e.value = ''; });
          const f = ${JSON.stringify(f)}; for (const [k, v] of Object.entries(f)) document.getElementById(k).value = v;
          document.getElementById('inputs').dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
        out.push(Object.assign({ state, width: W }, JSON.parse(await evalJs(BAND_PROBE))));
      }
    }
    return out;
  } finally { clearTimeout(timer); s.close(); }
}

// Each filing status at desktop and phone width: stress-filled, every tab, nothing past the right edge; the second person is
// hidden for one-person statuses; filing separately waits for the child split, then shows both returns.
const STATUS_EXTRA = { 'share-invest': '35', 'share-property': '60', 'share-mortgage': '40', 'share-donations': '100', 'sp-wh-fed': '980,000',
  'sp-wh-nj': '120,000', 'claim-dep-adult': '1', 'childcare-return': '1' };
async function statusLayoutCheck(W) {
  const s = cdpSession(CHROME);
  const timer = setTimeout(() => s.close(), 90000);
  const out = [];
  try {
    const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => s.send(m, p, sessionId);
    const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;
    await call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 600 });
    await call('Page.enable');
    await call('Page.navigate', { url: 'file://' + built.out });
    for (let i = 0; i < 100 && (await evalJs("document.readyState + ':' + !!document.getElementById('card-income')")) !== 'complete:true'; i++) {
      await new Promise(r => setTimeout(r, 50));
    }
    for (const status of ['joint', 'separate', 'single', 'hoh']) {
      assert.strictEqual(await evalJs(STRESS_FILL), 'ok');
      await evalJs(`(() => { const f = ${JSON.stringify(STATUS_EXTRA)}; for (const [k, v] of Object.entries(f)) document.getElementById(k).value = v;
        const r = document.getElementById('fs-${status}'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true }));
        document.querySelectorAll('details').forEach(d => { d.open = true; }); return 1; })()`);
      let split = '';
      for (let i = 0; i < 100 && (split = await evalJs("document.getElementById('band').getAttribute('data-split')")) !== 'done'; i++) await new Promise(r => setTimeout(r, 50));
      const row = { status, W, split, tabs: {} };
      for (const t of ['about', 'income', 'family', 'expenses', 'paid', 'full']) {
        await evalJs(`document.getElementById('tab-${t}').click(), true`);
        row.tabs[t] = JSON.parse(await evalJs(LAYOUT_PROBE));
      }
      row.seen = JSON.parse(await evalJs(`JSON.stringify((() => { const vis = id => { const e = document.getElementById(id); return !!(e && e.getClientRects().length); };
        document.getElementById('tab-income').click();
        return { spouseJob: vis('jobs-p1'), shares: vis('share-invest'), returns: !!document.getElementById('card-returns'),
          returnsFit: (() => { const t = document.getElementById('returns-summary'); return !t || t.getBoundingClientRect().right <= window.innerWidth + 0.5; })() }; })())`));
      out.push(row);
    }
    return out;
  } finally { clearTimeout(timer); s.close(); }
}

// New York homes: every tab fits with the city and Yonkers rows, the 4 or 5 count and the city withholding boxes showing.
async function homeLayoutCheck(W) {
  const s = cdpSession(CHROME);
  const timer = setTimeout(() => s.close(), 90000);
  const out = [];
  try {
    const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => s.send(m, p, sessionId);
    const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;
    await call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 600 });
    await call('Page.enable');
    await call('Page.navigate', { url: 'file://' + built.out });
    for (let i = 0; i < 100 && (await evalJs("document.readyState + ':' + !!document.getElementById('card-income')")) !== 'complete:true'; i++) {
      await new Promise(r => setTimeout(r, 50));
    }
    for (const [home, status] of [['NYC', 'joint'], ['Yonkers', 'joint'], ['NY', 'separate'], ['NYC', 'separate']]) {
      assert.strictEqual(await evalJs(STRESS_FILL), 'ok');
      await evalJs(`(() => { const f = ${JSON.stringify(STATUS_EXTRA)}; for (const [k, v] of Object.entries(f)) document.getElementById(k).value = v;
        for (const [k, v] of Object.entries({ 'wh-nyc': '180,000', 'wh-yonkers': '95,000', 'sp-wh-nyc': '150,000', 'sp-wh-yonkers': '75,000', 'dep-4-5': '2' })) document.getElementById(k).value = v;
        document.getElementById('s1-work').value = 'NY'; document.getElementById('s1-yonkers').checked = true;
        const h = document.getElementById('home-${home}'); h.checked = true; h.dispatchEvent(new Event('change', { bubbles: true }));
        const r = document.getElementById('fs-${status}'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true }));
        document.querySelectorAll('details').forEach(d => { d.open = true; }); return 1; })()`);
      let split = '';
      for (let i = 0; i < 100 && (split = await evalJs("document.getElementById('band').getAttribute('data-split')")) !== 'done'; i++) await new Promise(r => setTimeout(r, 50));
      const row = { home, status, W, split, tabs: {} };
      for (const t of ['about', 'income', 'family', 'expenses', 'paid', 'full']) {
        await evalJs(`document.getElementById('tab-${t}').click(), true`);
        row.tabs[t] = JSON.parse(await evalJs(LAYOUT_PROBE));
      }
      row.seen = JSON.parse(await evalJs(`JSON.stringify((() => { const vis = id => { const e = document.getElementById(id); return !!(e && e.getClientRects().length); };
        return { home: document.getElementById('home').value, nycRow: !!document.getElementById('row-nyc'), ykRow: !!document.getElementById('row-yonkers'),
          note: (document.getElementById('law-note') || {}).textContent || '' }; })())`));
      out.push(row);
    }
    return out;
  } finally { clearTimeout(timer); s.close(); }
}

// The step bar with seven steps: at each width and with each step picked, the bar does not scroll sideways, the page does not
// either, and every label that shows is shown whole. warn: a problem on every step, so each shows its status mark.
const TAB_WARN_FILL = { 's0-salary': '90,000', 'interest': 'abc', 'childcare': '5,000', 'donations': 'abc', 'wh-fed': 'abc' };
async function tabBarCheck(widths) {
  const s = cdpSession(CHROME);
  const timer = setTimeout(() => s.close(), 90000);
  const out = [];
  try {
    const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => s.send(m, p, sessionId);
    const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;
    await call('Page.enable');
    for (const W of widths) {
      await call('Emulation.setDeviceMetricsOverride', { width: W, height: 800, deviceScaleFactor: 1, mobile: W < 600 });
      for (const warn of [false, true]) {
        await call('Page.navigate', { url: 'file://' + built.out });
        for (let i = 0; i < 100 && (await evalJs("document.readyState + ':' + !!document.getElementById('card-income')")) !== 'complete:true'; i++) {
          await new Promise(r => setTimeout(r, 50));
        }
        if (warn) await evalJs(`(() => { const f = ${JSON.stringify(TAB_WARN_FILL)}; for (const [k, v] of Object.entries(f)) document.getElementById(k).value = v;
          const r = document.getElementById('fs-hoh'); r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true }));
          document.getElementById('inputs').dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
        for (const t of ['about', 'income', 'family', 'expenses', 'paid', 'full', 'next']) {
          out.push(Object.assign({ W, warn, tab: t }, JSON.parse(await evalJs(`JSON.stringify((() => {
            document.getElementById('tab-${t}').click();
            const bar = document.getElementById('tabs'), tabs = [...bar.querySelectorAll('[role=tab]')];
            const shown = l => getComputedStyle(l).display !== 'none' && getComputedStyle(l).position !== 'absolute';
            const clipped = [...bar.querySelectorAll('.lbl-full, .lbl-short')].filter(shown).map(l => l.parentNode)
              .filter(sl => sl.clientWidth === 0 || sl.scrollWidth > sl.clientWidth + 0.5).map(sl => sl.closest('[role=tab]').id);
            const sel = document.getElementById('tab-${t}').querySelector('.step-label');
            return { count: tabs.length, first: tabs[0].id, barScroll: bar.scrollWidth - bar.clientWidth, pageScroll: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              clipped, selectedLabel: sel.textContent && sel.getBoundingClientRect().width > 20,
              statuses: [...bar.querySelectorAll('.tab-status')].filter(e => e.getClientRects().length && e.querySelector('svg') && getComputedStyle(e.querySelector('svg')).display !== 'none').length,
              barRight: Math.round(bar.getBoundingClientRect().right), W: innerWidth,
              divider: !!bar.querySelector('.tab-divider') && bar.querySelector('.tab-divider').getClientRects().length > 0 };
          })())`))));
        }
      }
    }
    return out;
  } finally { clearTimeout(timer); s.close(); }
}

// Keyboard on the two choice groups: Tab lands on the picked choice, arrow keys move and pick within the group (wrapping),
// the hidden saved field follows, only the picked hint shows, and the focused choice has a visible outline.
async function choiceKeysCheck() {
  const s = cdpSession(CHROME);
  const timer = setTimeout(() => s.close(), 60000);
  try {
    const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => s.send(m, p, sessionId);
    const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true })).result.value;
    await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await call('Page.enable');
    await call('Page.navigate', { url: 'file://' + built.out });
    for (let i = 0; i < 100 && (await evalJs("document.readyState + ':' + !!document.getElementById('card-income')")) !== 'complete:true'; i++) {
      await new Promise(r => setTimeout(r, 50));
    }
    const CODES = { ArrowRight: 39, ArrowLeft: 37, ArrowDown: 40, ArrowUp: 38, Tab: 9 };
    const key = async (k, shift) => {
      await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code: k, windowsVirtualKeyCode: CODES[k], modifiers: shift ? 8 : 0 });
      await call('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: CODES[k], modifiers: shift ? 8 : 0 });
    };
    const state = (save, prefix) => evalJs(`JSON.stringify((() => { const a = document.activeElement;
      const label = a && a.closest && a.closest('.fs-choice');
      return { focused: a && a.id, saved: document.getElementById('${save}').value,
        checked: [...document.querySelectorAll('input[id^="${prefix}"][type=radio]')].filter(r => r.checked).map(r => r.id),
        hints: [...document.querySelectorAll('[id^="${prefix}"][id$="-hint"]')].filter(h => !h.hidden).map(h => h.id),
        outline: label ? getComputedStyle(label).outlineStyle : 'none' }; })())`).then(JSON.parse);
    const out = {};
    // Tab from the section heading: focus lands on the picked radio of the first group; Tab again, of the second.
    await evalJs("document.getElementById('tab-about').click(), document.querySelector('#sec-about > summary').focus(), true");
    await key('Tab');
    out.homeStart = await state('home', 'home-');
    out.home = [];
    for (const k of ['ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowUp']) { await key(k); out.home.push(await state('home', 'home-')); }
    await key('Tab');
    out.fsStart = await state('filing-status', 'fs-');
    out.fs = [];
    for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft']) { await key(k); out.fs.push(await state('filing-status', 'fs-')); }
    out.homeAfter = await state('home', 'home-');
    return out;
  } finally { clearTimeout(timer); s.close(); }
}

async function asyncTest(name, fn) {
  try { await fn(); passed++; console.log(`  ok   ${name}`); }
  catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e && e.stack || e).split('\n').slice(0, 4).join('\n       ')}`); }
}

// One Chrome page per viewport, storage cleared; ev evaluates an expression (promises awaited).
async function freshPlanPage(s, W, scheme) {
  const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
  const call = (m, p) => s.send(m, p, sessionId);
  const ev = async e => { const r = await call('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result.value; };
  const ready = async () => { for (let i = 0; i < 200 && (await ev("document.readyState + ':' + !!document.getElementById('card-income')")) !== 'complete:true'; i++) await new Promise(r => setTimeout(r, 25)); };
  await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 600 });
  await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
  await call('Page.navigate', { url: 'file://' + built.out }); await ready();
  await ev('localStorage.clear(), true'); await call('Page.navigate', { url: 'file://' + built.out }); await ready();
  return { ev, close: () => call('Target.closeTarget', { targetId }).catch(() => {}) };
}
// In-page helpers: set a box or select and fire input and change; pick a radio; wait.
const PAGE_HELPERS = `const wait = ms => new Promise(r => setTimeout(r, ms));
  const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
  const pick = id => { const e = document.getElementById(id); e.checked = true; e.dispatchEvent(new Event('change', { bubbles: true })); };`;
// docs/spec.md 20.8.11 OS3 and OS15 (One-screen plan 26): long values in the two question columns. Every text box (text node ranges and
// inputs) stays inside its own column and the card, and no two text boxes of different columns intersect.
const PLAN_COLUMNS_PROBE = `(async () => { ${PAGE_HELPERS}
  set('year', '2026');
  for (const [id, v] of [['s0-work', 'NY'], ['s1-work', 'NJ'], ['s0-salary', '560,000'], ['s1-salary', '1,250,000'], ['s0-health', '6,000'], ['s1-health', '6,000'],
    ['s0-k401', '25,500'], ['s1-k401', '25,500'], ['wh-fed', '400,000'], ['wh-ny', '60,000'], ['wh-nj', '50,000']]) set(id, v);
  await wait(400); document.getElementById('tab-next').click(); await wait(200);
  for (const [id, v] of [['s0-nx-pay', '1,250,000'], ['s0-nx-paychecks', '26'], ['s1-nx-paychecks', '26'], ['s0-nx-hpp', '514.17'], ['s1-nx-hpp', '514.17'],
    ['s0-nxa-hsa', '99,000'], ['nxa-dcfsa', '9,000'], ['nxa-don', '1,000,000']]) set(id, v);
  document.activeElement && document.activeElement.blur(); await wait(900);
  const rectsOf = root => {
    const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      if (!n.textContent.trim() || n.parentElement.closest('.sr,[hidden]')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      for (const r of rg.getClientRects()) if (r.width > 0) out.push({ t: n.textContent.trim().slice(0, 24), l: r.left, r: r.right, top: r.top, b: r.bottom });
    }
    root.querySelectorAll('input').forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 0) out.push({ t: '#' + e.id, l: r.left, r: r.right, top: r.top, b: r.bottom }); });
    return out;
  };
  const bad = [], card = document.getElementById('sec-w4').getBoundingClientRect();
  const cols = ['s0-nx-col', 's1-nx-col', 'nx-both'].map(id => document.getElementById(id)).filter(e => e && e.getClientRects().length).map(el => {
    const box = el.getBoundingClientRect(), rs = rectsOf(el);
    rs.forEach(r => { if (r.r > box.right + 0.5 || r.l < box.left - 0.5) bad.push(el.id + ': ' + r.t + ' at ' + Math.round(r.l) + '-' + Math.round(r.r) + ', column ' + Math.round(box.left) + '-' + Math.round(box.right));
      if (r.r > card.right + 0.5 || r.r > innerWidth) bad.push(el.id + ': ' + r.t + ' past the card'); });
    return { id: el.id, rs }; });
  for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) for (const a of cols[i].rs) for (const b of cols[j].rs)
    if (a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.top < b.b - 0.5 && b.top < a.b - 0.5) bad.push(cols[i].id + ' and ' + cols[j].id + ': ' + a.t + ' over ' + b.t);
  const r = id => document.getElementById(id).getBoundingClientRect();
  return { W: innerWidth, side: Math.abs(r('s0-nx-col').top - r('s1-nx-col').top) < 1, note: document.getElementById('s0-nx-hpp-note').textContent,
    tag: document.getElementById('s0-nx-pay-tag').textContent, over: !document.getElementById('s0-nxa-hsa-over').hidden, bad: bad.slice(0, 6) };
})()`;
async function planColumnsCheck(scheme) {
  const s = cdpSession(CHROME), timer = setTimeout(() => s.close(), 120000), out = [];
  try {
    for (const W of [1280, 1100, 1024, 900, 768, 390, 360]) { const pg = await freshPlanPage(s, W, scheme); out.push(await pg.ev(PLAN_COLUMNS_PROBE)); await pg.close(); }
  } finally { clearTimeout(timer); s.close(); }
  return out;
}
// NP22 (OS3d) and One-screen plan 25: the dependent care FSA row is on screen whenever a person works, for every filing status at a
// New York home; the group names are heading elements with the payroll's band.
const DC_ROW_PROBE = status => `(async () => { ${PAGE_HELPERS}
  set('year', '2026'); pick('home-NY'); pick('fs-${status}'); await wait(100);
  const one = ${JSON.stringify(status === 'single' || status === 'hoh')};
  for (const [id, v] of one ? [['s0-work', 'NY'], ['s0-salary', '80,000'], ['wh-fed', '8,000'], ['wh-ny', '4,000']]
    : [['s0-work', 'none'], ['s1-work', 'NY'], ['s1-salary', '90,000'], ['wh-fed', '9,000'], ['wh-ny', '4,000']]) set(id, v);
  if (${JSON.stringify(status === 'separate')}) { set('sp-wh-fed', '9,000'); set('sp-wh-ny', '4,000'); set('wh-fed', '0'); set('wh-ny', '0'); }
  await wait(400); for (let i = 0; i < 100 && document.getElementById('band').getAttribute('data-split') !== 'done'; i++) await wait(100);
  document.getElementById('tab-next').click(); await wait(500);
  const seen = id => { const e = document.getElementById(id), r = e && e.getBoundingClientRect();
    return !!(r && r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && r.right <= innerWidth + 0.5 && r.left >= -0.5); };
  const head = id => { const e = document.getElementById(id); return e.tagName + '.' + [...e.classList].sort().join('.'); };
  return { W: innerWidth, box: seen('nxa-dcfsa'), label: seen('nxa-dcfsa-label'), don: seen('nxa-don'), heads: ['s0-nx-name', 's1-nx-name', 'nx-both-name'].map(head),
    grp: head('s0-nx-grp'), bothSeen: seen('nx-both-name'), sw: document.documentElement.scrollWidth };
})()`;
async function dcRowCheck() {
  const s = cdpSession(CHROME), timer = setTimeout(() => s.close(), 120000), out = [];
  try {
    for (const W of [1280, 768, 390, 360]) for (const status of ['joint', 'single', 'hoh', 'separate']) {
      const pg = await freshPlanPage(s, W, 'light'); out.push(Object.assign({ status }, await pg.ev(DC_ROW_PROBE(status)))); await pg.close();
    }
  } finally { clearTimeout(timer); s.close(); }
  return out;
}

// docs/spec.md 20.8.11 OS17 and NP19 (rewritten from 20.8.10 K8, which it supersedes): the audit household typed in as a person would,
// no button, the other-state answers left blank, "Details" closed; measured from the top of the heading to the bottom of the "Details" line.
const PLAN_STEP_BEFORE = { 1280: { step: 3707, big: 2600, doc: 4013 }, 390: { step: 5119, big: 3707, doc: 5524 } };   // measured on the page before 20.8.10
const PLAN_STEP_LIMITS = { 1280: { step: 940, big: 380 }, 390: { step: 2000, big: 885 } };   // OS17: measured 892/363 and 1,903/845 on 2026-12-18 (One-screen plan 25), plus about 5%
async function planStepCheck() {
  const s = cdpSession(CHROME);
  const timer = setTimeout(() => s.close(), 90000);
  const out = {};
  try {
    const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
    const call = (m, p) => s.send(m, p, sessionId);
    await call('Page.enable');
    const ev = async e => { const r = await call('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300)); return r.result.value; };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const ready = async () => { for (let i = 0; i < 200 && (await ev("document.readyState + ':' + !!document.getElementById('card-income')")) !== 'complete:true'; i++) await wait(25); };
    for (const [W, H, mobile] of [[1280, 800, false], [390, 844, true], [360, 800, true]]) {
      await call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile });
      await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
      await call('Page.navigate', { url: 'file://' + built.out }); await ready();
      await ev('localStorage.clear(), true'); await call('Page.navigate', { url: 'file://' + built.out }); await ready(); await wait(200);
      const reveal = id => ev(`(() => { const e = document.getElementById(${JSON.stringify(id)}); const panel = e.closest('[role=tabpanel]');
        if (panel && panel.hidden) document.getElementById(panel.getAttribute('aria-labelledby')).click(); return true; })()`);
      const type = async (id, t) => { await reveal(id); await ev(`(() => { const e = document.getElementById(${JSON.stringify(id)}); e.focus(); e.select(); return true; })()`);
        await call('Input.insertText', { text: t }); };
      const choose = async (id, v) => { await reveal(id); await ev(`(() => { const e = document.getElementById(${JSON.stringify(id)}); e.focus(); e.value = ${JSON.stringify(v)};
        e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`); };
      const blur = () => ev('document.activeElement && document.activeElement.blur(), true');
      await choose('year', '2026'); await choose('s0-work', 'NY'); await choose('s1-work', 'NY');
      for (const [id, v] of [['s0-salary', '115,000'], ['s1-salary', '105,000'], ['wh-fed', '14,000'], ['wh-ny', '5,200']]) await type(id, v);
      await blur(); await wait(300);
      for (let i = 0; i < 100 && (await ev("document.getElementById('band').getAttribute('data-split')")) !== 'done'; i++) await wait(150);
      await ev("document.getElementById('tab-next').click(), true"); await wait(200);
      await type('s0-nx-paychecks', '26'); await type('s1-nx-paychecks', '24'); await blur(); await wait(700);
      await ev('window.scrollTo(0, 0), true'); await wait(100);
      out[W] = await ev(`(() => { const r = id => document.getElementById(id).getBoundingClientRect(), top = id => r(id).top + scrollY;
        const sec = document.getElementById('sec-w4'), sum = document.querySelector('#nx-details > summary'), t0 = top('nx-title');
        const past = [...sec.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 0.5; }).map(e => e.id || e.className).slice(0, 5);
        const seen = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length) && getComputedStyle(e).visibility !== 'hidden';
        const visibleText = [...sec.querySelectorAll('*')].filter(e => seen(e) && !e.closest('details:not([open]) > :not(summary)') && !e.closest('.sr')).map(e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ')).join(' ');
        const inputs = [...sec.querySelectorAll('input, select, textarea, button')].filter(e => seen(e) && !e.closest('details:not([open]) > :not(summary)') && !e.closest('[hidden]'))
          .filter(e => !(e.type === 'radio' && e.closest('.seg'))).map(e => e.id || e.className);
        return { W: innerWidth, sw: document.documentElement.scrollWidth, past, step: Math.round(sum.getBoundingClientRect().bottom + scrollY - t0), big: Math.round(top('nx-headline') - t0),
          detailsClosed: !document.getElementById('nx-details').open, waitLine: !!document.getElementById('nx-wait-line'),
          colsSide: Math.abs(r('s0-nx-col').top - r('s1-nx-col').top) < 1 && r('s1-nx-col').left > r('s0-nx-col').right,
          govsInLine: Math.abs(r('s0-pp-fed').top - r('s0-pp-ny').top) < 1 && Math.abs(r('s0-pp-ny').top - r('s0-pp-oth').top) < 1,
          govsStacked: r('s0-pp-ny').top >= r('s0-pp-fed').bottom - 0.5,
          optional: /optional|provisional/i.test(visibleText), sliders: sec.querySelectorAll('input[type=range]').length, inputs }; })()`);
    }
  } finally { clearTimeout(timer); s.close(); }
  return out;
}

(async () => {
  if (CHROME) {
    await cyLayoutTest();
    for (const scheme of ['light', 'dark']) {
      await asyncTest(`phone 390x844 (${scheme} mode): no horizontal overflow, blank, stress-filled open and collapsed, on every tab`, async () => {
        const r = await phoneCheck(scheme);
        for (const [label, m] of [['blank', r.blank], ['filled, all open', r.full], ['filled, input sections collapsed', r.collapsed]]
          .concat(Object.entries(r.tabs).map(([t, m]) => ['filled, tab ' + t, m]))) {
          assert.strictEqual(m.W, 390, `${label}: mobile emulation did not apply (innerWidth ${m.W})`);
          assert.ok(m.hasIncome, `${label}: income card missing`);
          assert.ok(m.scrollWidth <= 390, `${label}: page is ${m.scrollWidth}px wide; overflowing: ${m.bad.join(', ')}`);
          assert.deepStrictEqual(m.bad, [], `${label}: elements past the right edge`);
        }
        const expectBg = scheme === 'light' ? 'rgb(247, 247, 245)' : 'rgb(22, 23, 24)';
        assert.strictEqual(r.full.bg, expectBg, `${scheme} color scheme not applied`);
      });
      await asyncTest(`Less common situations open with a credit at 1280 and 390 (${scheme} mode): nothing past the right edge, joint and separate`, async () => {
        for (const W of [1280, 390]) {
          const rows = await ssLayoutCheck(W, scheme);
          assert.strictEqual(rows.length, 4);
          for (const r of rows) {
            const label = `${r.status}, tab ${r.tab} at ${W}px`;
            assert.strictEqual(r.W, W, label + ': viewport');
            assert.strictEqual(r.split, 'done', label + ': split search finished');
            assert.ok(r.scrollWidth <= W, `${label}: page is ${r.scrollWidth}px wide; overflowing: ${r.bad.join(', ')}`);
            assert.deepStrictEqual(r.bad, [], `${label}: elements past the right edge`);
            assert.ok(r.open && r.line, label + ': section open and the credit line shown');
            if (r.tab === 'paid') assert.strictEqual(r.boxes, 2, label + ': both boxes on screen');
          }
        }
      });
      if (scheme === 'light') await asyncTest('filing statuses at 1280 and 390: every tab fits, the second person is hidden for one person, both returns shown when separate', async () => {
        for (const W of [1280, 390]) {
          const rows = await statusLayoutCheck(W);
          assert.strictEqual(rows.length, 4);
          for (const r of rows) {
            const label = `${r.status} at ${W}px`;
            assert.strictEqual(r.split, 'done', label + ': split search finished');
            for (const [t, m] of Object.entries(r.tabs)) {
              assert.strictEqual(m.W, W, label + ': viewport');
              assert.ok(m.scrollWidth <= W, `${label}, tab ${t}: page is ${m.scrollWidth}px wide; overflowing: ${m.bad.join(', ')}`);
              assert.deepStrictEqual(m.bad, [], `${label}, tab ${t}: elements past the right edge`);
            }
            const one = r.status === 'single' || r.status === 'hoh';
            assert.strictEqual(r.seen.spouseJob, !one, label + ': second person shown only for a couple');
            assert.strictEqual(r.seen.shares, r.status === 'separate', label + ': split inputs only when separate');
            assert.strictEqual(r.seen.returns, r.status === 'separate', label + ': two returns only when separate');
            assert.ok(r.seen.returnsFit, label + ': returns table fits');
          }
        }
      });
      if (scheme === 'light') await asyncTest('New York homes at 1280 and 390: every tab fits with the city and Yonkers rows, joint and separate', async () => {
        for (const W of [1280, 390]) {
          const rows = await homeLayoutCheck(W);
          assert.strictEqual(rows.length, 4);
          for (const r of rows) {
            const label = `${r.home} ${r.status} at ${W}px`;
            assert.strictEqual(r.seen.home, r.home, label + ': home picked');
            assert.strictEqual(r.split, 'done', label + ': split search finished');
            for (const [t, m] of Object.entries(r.tabs)) {
              assert.strictEqual(m.W, W, label + ': viewport');
              assert.ok(m.scrollWidth <= W, `${label}, tab ${t}: page is ${m.scrollWidth}px wide; overflowing: ${m.bad.join(', ')}`);
              assert.deepStrictEqual(m.bad, [], `${label}, tab ${t}: elements past the right edge`);
            }
            assert.strictEqual(r.seen.nycRow, r.home === 'NYC', label + ': city row');
            assert.ok(r.seen.ykRow, label + ': Yonkers row (home or job)');
            assert.ok(/^New York( has|,| and)[^]* not published/.test(r.seen.note), label + ': note');
          }
        }
      });
      if (scheme === 'light') await asyncTest('step bar with seven steps and the year divider at 360, 390, 768, 1024 and 1280: no sideways scroll, no clipped label, with and without step warnings', async () => {
        const rows = await tabBarCheck([360, 390, 768, 1024, 1280]);
        assert.strictEqual(rows.length, 5 * 2 * 7);
        for (const r of rows) {
          const label = `${r.W}px, ${r.warn ? 'warnings' : 'blank'}, ${r.tab} picked`;
          assert.deepStrictEqual([r.count, r.first], [7, 'tab-about'], label);
          assert.ok(r.divider, `${label}: the year divider shows`);
          assert.ok(r.barScroll <= 0, `${label}: the step bar scrolls by ${r.barScroll}px`);
          assert.ok(r.pageScroll <= 0, `${label}: the page scrolls sideways by ${r.pageScroll}px`);
          assert.ok(r.barRight <= r.W, `${label}: bar ends at ${r.barRight}`);
          assert.deepStrictEqual(r.clipped, [], `${label}: clipped labels`);
          assert.ok(r.selectedLabel, `${label}: the picked step shows its label`);
          if (r.warn) assert.ok(r.statuses >= 5, `${label}: every step with a warning shows its mark (${r.statuses})`);
        }
      });
      if (scheme === 'light') await asyncTest('where you live and filing status: arrow keys move and pick within each group, hint and saved field follow, focus is visible', async () => {
        const r = await choiceKeysCheck();
        const pick = (st, id, save, hint) => { assert.strictEqual(st.focused, id); assert.deepStrictEqual(st.checked, [id]); assert.strictEqual(st.saved, save); assert.deepStrictEqual(st.hints, hint); };
        pick(r.homeStart, 'home-NJ', 'NJ', ['home-NJ-hint', 'home-hint']);
        assert.notStrictEqual(r.homeStart.outline, 'none', 'keyboard focus is visible');
        const homes = [['home-NY', 'NY'], ['home-NYC', 'NYC'], ['home-Yonkers', 'Yonkers'], ['home-NJ', 'NJ'], ['home-Yonkers', 'Yonkers'], ['home-NYC', 'NYC']];
        r.home.forEach((st, i) => pick(st, homes[i][0], homes[i][1], [homes[i][0] + '-hint', 'home-hint']));
        pick(r.fsStart, 'fs-joint', 'joint', ['fs-joint-hint']);
        const fss = [['fs-separate', 'separate'], ['fs-single', 'single'], ['fs-hoh', 'hoh'], ['fs-joint', 'joint'], ['fs-hoh', 'hoh']];
        r.fs.forEach((st, i) => pick(st, fss[i][0], fss[i][1], [fss[i][0] + '-hint']));
        assert.deepStrictEqual([r.homeAfter.saved, r.homeAfter.checked], ['NYC', ['home-NYC']], 'arrows in one group leave the other alone');
      });
      if (scheme === 'light') await asyncTest('One-screen plan step (20.8.11 OS17, NP19, NP11): the audit household with no button, under the measured heights, nothing optional, no slider, columns by width', async () => {
        const r = await planStepCheck();
        console.log('       measured: ' + JSON.stringify({ 1280: [r[1280].big, r[1280].step], 390: [r[390].big, r[390].step] }));
        for (const W of [1280, 390, 360]) {
          const m = r[W], label = W + 'px';
          assert.strictEqual(m.W, W, label);
          assert.ok(m.sw <= W && !m.past.length, `${label}: past the right edge: ${m.past.join(', ')}`);
          assert.ok(m.detailsClosed, `${label}: "Details" starts closed`);
          assert.ok(m.waitLine, `${label}: the other-state answers are blank, so OS9a's line shows under the answer`);
          assert.ok(!m.optional, `${label}: no visible "optional" or "provisional" (NP11)`);
          assert.strictEqual(m.sliders, 0, `${label}: no slider in the step (NP11)`);
          const allowed = /^s[01]-nx-(pay|paychecks|hpp)$|^s[01]-nxa-(k401|hfsa|hsa)$|^nxa-(don|dcfsa)$|^$/;
          assert.deepStrictEqual(m.inputs.filter(id => !allowed.test(id) && !/summary|details/.test(id)), [], `${label}: only the OS2 boxes and OS6 controls are inputs in view (NP11)`);
          if (W === 360) continue;
          assert.ok(m.step <= PLAN_STEP_LIMITS[W].step, `${label}: the step is ${m.step}px (OS17 limit ${PLAN_STEP_LIMITS[W].step}; before 20.8.10 ${PLAN_STEP_BEFORE[W].step})`);
          assert.ok(m.big <= PLAN_STEP_LIMITS[W].big, `${label}: the big answer is ${m.big}px below the heading (OS17 limit ${PLAN_STEP_LIMITS[W].big})`);
        }
        assert.deepStrictEqual([r[1280].colsSide, r[390].colsSide], [true, false], 'NP19: the two people side by side at 1280, one column at 390');
        assert.deepStrictEqual([r[1280].govsInLine, r[390].govsStacked], [true, true], 'NP19: payroll groups three to a line at 1280, stacked at 390');
      });
      await asyncTest(`plan step columns with long values (${scheme} mode, OS3, OS15, One-screen plan 26): at 1280, 1100, 1024, 900, 768, 390 and 360 nothing leaves its column or touches the other`, async () => {
        const rows = await planColumnsCheck(scheme);
        for (const m of rows) {
          const label = `${m.W}px`;
          assert.deepStrictEqual([m.note, m.tag, m.over], ['$13,368.42 a year', '+123.2%', true], label + ': the long values are on screen');
          assert.deepStrictEqual(m.bad, [], label + ': overlaps');
        }
        assert.deepStrictEqual(rows.map(m => m.side), [true, true, true, false, false, false, false], 'two columns from 940 px');
      });
      if (scheme === 'light') await asyncTest('NP22 (OS3d) and One-screen plan 25: the dependent care FSA row shows at 1280, 768, 390 and 360 for joint, single, head of household and separate at a New York home; the names are band headings', async () => {
        const rows = await dcRowCheck();
        assert.strictEqual(rows.length, 16);
        for (const m of rows) {
          const label = `${m.status} at ${m.W}px`;
          assert.deepStrictEqual([m.box, m.label, m.don, m.sw <= m.W], [true, true, true, true], label + ': the row is on screen');
          assert.deepStrictEqual(m.heads, ['H3.nx-bar.nx-name', 'H3.nx-bar.nx-name', 'H3.nx-bar.nx-name'], label + ': band headings');
          assert.strictEqual(m.grp, 'H4.nx-grp', label + ': the deductions line is a smaller heading');
          assert.strictEqual(m.bothSeen, false, label + ': one person working, so no "Both of you" name');
        }
      });
      await asyncTest(`header band (${scheme} mode): nothing spills out of it at 1280, 1024, 768 and 390px; at most 96px tall at 1280px`, async () => {
        const rows = await bandCheck(scheme);
        assert.strictEqual(rows.length, 12);
        for (const m of rows) {
          const label = `${m.state} at ${m.width}px`;
          assert.strictEqual(m.W, m.width, label + ': viewport');
          assert.deepStrictEqual(m.bad, [], label + ': outside the band');
          assert.ok(m.pillH <= 34, `${label}: check pill wrapped (${m.pillH}px)`);
          assert.strictEqual(m.drop, false, label + ': dropdown starts closed');
          if (m.width === 1280) assert.ok(m.height <= 96, `${label}: band is ${m.height}px tall`);
        }
      });
    }
  }
  console.log(`\n${passed} passed, ${failed} failed (engine: ${built.usingStub ? 'STUB' : 'real'})`);
  process.exit(failed ? 1 : 0);
})();
