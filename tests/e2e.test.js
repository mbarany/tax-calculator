#!/usr/bin/env node
// End-to-end check of the built tax-calculator.html in real headless Chrome over the DevTools protocol
// (--remote-debugging-pipe, Node built-ins only). Types each scenario into the real form fields, reads every
// displayed number back from the DOM, and compares it with computeTaxes (src/engine.js, run in Node) and with
// the independent Python reference (tests/reference/ref.py), after the page's formatting.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { spawn, spawnSync } = require('child_process');
const { build, stampHtml, COMMIT_URL_BASE } = require('../build.js');
const Engine = require('../src/engine.js');

const ROOT = path.join(__dirname, '..');
// A fixed build stamp so the built page is the same on every machine and every day.
const FIXED_BUILD_DATE = '2026-12-10';
const FIXED_BUILD_SHA = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678';
process.env.BUILD_DATE = FIXED_BUILD_DATE;
process.env.BUILD_SHA = FIXED_BUILD_SHA;
const built = build();
const PAGE_URL = 'file://' + built.out;
const html = fs.readFileSync(built.out, 'utf8');
const CHROME = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium']
  .find(p => fs.existsSync(p));
// A GitHub Actions runner (CI set) or a root user cannot use Chrome's sandbox; locally the sandbox stays on.
const CHROME_CI_FLAGS = process.env.CI || (process.getuid && process.getuid() === 0) ? ['--no-sandbox'] : [];
if (built.usingStub) { console.log('FAIL built page uses the stub engine'); process.exit(1); }
if (!CHROME) { console.log('FAIL no Chrome found; the end-to-end test needs headless Chrome'); process.exit(1); }

// ---------------------------------------------------------------- contract keys and page formatting
const PAYROLL_BASE = ['ss', 'medicare', 'ny_sdi', 'ny_pfl', 'nj_ui', 'nj_tdi', 'nj_fli'];
const ALL_KEYS = ['fed_wages', 'fed_agi', 'fed_std_deduction', 'fed_salt_deduction', 'fed_charity_deduction', 'fed_itemized_total',
  'fed_itemizes', 'fed_taxable_income', 'fed_regular_tax', 'fed_amt', 'fed_care_credit', 'fed_ctc_nonrefundable', 'fed_actc',
  'fed_eitc', 'fed_niit', 'fed_addl_medicare', 'fed_addl_medicare_withheld', 'fed_total_tax', 'fed_withheld', 'fed_balance']
  .concat(PAYROLL_BASE.map(k => k + '_a'), PAYROLL_BASE.map(k => k + '_b'), ['payroll_total'],
    ['ny_federal_agi', 'ny_source_income', 'ny_deduction', 'ny_itemizes', 'ny_exemptions', 'ny_taxable_income',
      'ny_tax_before_credits', 'ny_credits', 'ny_base_tax', 'ny_income_pct', 'ny_tax', 'ny_withheld', 'ny_balance'],
    ['nj_gross_income', 'nj_exemptions', 'nj_property_deduction', 'nj_uses_property_deduction', 'nj_taxable_income',
      'nj_tax_before_credits', 'nj_coj_credit', 'nj_property_credit', 'nj_ctc', 'nj_eitc', 'nj_care_credit', 'nj_total_tax',
      'nj_withheld', 'nj_balance'],
    ['total_tax', 'gross_income', 'effective_rate', 'take_home', 'donation_savings'],
    ['fed_wages_a', 'fed_wages_b', 'ny_source_wages_a', 'ny_source_wages_b', 'nj_wages_a', 'nj_wages_b',
      'investment_income', 'nj_income_taxed_by_ny'],
    ['hsa_a', 'hsa_b', 'hsa_total'], ['health_fsa_a', 'health_fsa_b', 'health_fsa_total']);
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
const STORAGE_KEY = 'nj-ny-tax-calculator';
const SOURCE_URL = 'https://github.com/mbarany/tax-calculator';
// The footer's build line links to the one commit the page was built from; no other commit URL shape is allowed.
const COMMIT_URL = SOURCE_URL + '/commit/' + FIXED_BUILD_SHA;
const COMMIT_URL_SHAPE = /^https:\/\/github\.com\/mbarany\/tax-calculator\/commit\/[0-9a-f]{7,64}$/;
const INLINE_ICON = /<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml;base64,[A-Za-z0-9+\/=]+">/;
const OPTIONS = { ny2026CharityUsesFederalFloor: false, niitStateTaxAllocation: 'prorate' };
const NJ_NO_TAX_LINE = 'New Jersey charges no income tax when your New Jersey income is $20,000 or less.';
// Age groups the page asks for, in page order, with the representative age it sends for each.
const GROUPS = [
  { id: 'dep-u6', rep: { age: 3, student: false }, has: d => d.age <= 5 },
  { id: 'dep-6-12', rep: { age: 9, student: false }, has: d => d.age >= 6 && d.age <= 12 },
  { id: 'dep-13-16', rep: { age: 14, student: false }, has: d => d.age >= 13 && d.age <= 16 },
  { id: 'dep-17-18', rep: { age: 17, student: false }, has: d => !d.student && d.age >= 17 && d.age <= 18 },
  { id: 'dep-college', rep: { age: 20, student: true }, has: d => d.student && d.age >= 17 && d.age <= 21 },
  { id: 'dep-college-older', rep: { age: 22, student: true }, has: d => d.student && d.age >= 22 && d.age <= 23 },
  { id: 'dep-adult', rep: { age: 30, student: false }, has: d => (!d.student && d.age >= 19) || (d.student && d.age >= 24) }
];
function groupCounts(deps) {
  const counts = {};
  for (const d0 of deps || []) {
    const d = { age: Number(d0.age), student: Number(d0.age) >= 17 && !!d0.student };
    const g = GROUPS.filter(x => x.has(d));
    assert.strictEqual(g.length, 1, 'age ' + d.age + ' fits ' + g.length + ' groups');
    counts[g[0].id] = (counts[g[0].id] || 0) + 1;
  }
  return counts;
}
const COUNT_IDS = GROUPS.map(g => g.id);

function money(n) { const r = Math.round(n); return (r < 0 ? '-$' : '$') + Math.abs(r).toLocaleString('en-US'); }
// Page money to the cent; a balance keeps whole dollars as before and shows cents only when the amount has them
// (only the extra Social Security credit, docs/spec.md section 17.10, gives a balance cents).
function centsMoney(n) { const c = Math.round(Math.abs(n) * 100); return (n < 0 ? '-$' : '$') + Math.floor(c / 100).toLocaleString('en-US') + '.' + String(c % 100).padStart(2, '0'); }
function balanceMoney(n) { return Math.round(n * 100) % 100 === 0 ? money(n) : centsMoney(n); }
const SS_CREDIT_KEYS = new Set(['fed_excess_ss_credit', 'fed_excess_ss_credit_a', 'fed_excess_ss_credit_b']);
function changeText(n) { const r = Math.round(n); return r > 0 ? 'lowered by ' + money(r) : r < 0 ? 'raised by ' + money(-r) : 'no change'; }
// all: every value; with neither the property tax deduction nor a credit the page says "None".
// column: the cell sits under a "You", "Your spouse" or "Together" heading (filing separately), so a balance reads "Owes".
function expectedText(key, v, all, column) {
  if (key === 'nj_uses_property_deduction' && !v && all && Math.round(all.nj_property_credit) === 0) return 'None';
  if (key in BOOL_TEXT) return v ? BOOL_TEXT[key][0] : BOOL_TEXT[key][1];
  if (key === 'effective_rate') return (v * 100).toFixed(1) + '%';
  if (key === 'ny_income_pct' || key === 'nj_nr_income_pct') return (v * 100).toFixed(2) + '%';
  if (key === 'donation_savings') return changeText(v);
  if (BALANCE_KEYS.has(key)) {
    const c = Math.round(v * 100);
    if (c > 0) return (column ? 'Owes ' : 'You owe ') + balanceMoney(c / 100);
    if (c < 0) return 'Refund of ' + balanceMoney(-c / 100);
    return '$0, nothing owed or refunded';
  }
  if (SS_CREDIT_KEYS.has(key)) return centsMoney(v);
  if (CREDIT_KEYS.has(key) && v > 0) return '-' + money(v);
  return money(v);
}
function sameValue(key, a, b) {
  if (key === 'ny_income_pct' || key === 'nj_nr_income_pct' || key === 'effective_rate') return (a === null && b === null) || Math.round(a * 1e4) === Math.round(b * 1e4);
  return a === b;
}

// ---------------------------------------------------------------- scenarios (typed exactly as a user would)
// f: element id -> typed text (or select value); deps: [{ age, student }]. Fields not listed stay blank / default.
const BASE = [
  { name: 'NY/NJ two earners, nothing else', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '120,000', 's1-salary': '85,000' } },
  { name: 'NY/NY high earners with investments', f: { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '310,000', 's1-salary': '245,000',
    'interest': '8,200', 'ord-div': '15,000', 'qual-div': '12,500', 'st-gains': '4,000', 'lt-gains': '60,000' } },
  { name: 'NJ/NJ moderate earners', f: { 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '72,000', 's1-salary': '64,000' } },
  { name: 'one earner in NY, spouse not working, one child', f: { 's0-work': 'NY', 's1-work': 'none', 's0-salary': '150000' }, deps: [{ age: '4' }] },
  { name: 'one earner in NJ, spouse not working, two kids', f: { 's0-work': 'none', 's1-work': 'NJ', 's1-salary': '58,000' }, deps: [{ age: '2' }, { age: '7' }] },
  { name: 'one child age 3 with childcare', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '95,000', 's1-salary': '60,000', 'childcare': '9,000' }, deps: [{ age: '3' }] },
  { name: 'two kids, childcare and FSA on spouse 2', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '135,000', 's1-salary': '88,000',
    'childcare': '14,000', 'dcfsa-amount': '5,000', 'dcfsa-spouse': '1' }, deps: [{ age: '1' }, { age: '6' }] },
  { name: 'three kids incl. a 16-year-old', f: { 's0-work': 'NJ', 's1-work': 'NY', 's0-salary': '101,000', 's1-salary': '99,000', 'childcare': '6,500' },
    deps: [{ age: '0' }, { age: '11' }, { age: '16' }] },
  { name: 'four dependents incl. college students', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '160,000', 's1-salary': '70,000',
    'childcare': '4,000', 'dcfsa-amount': '4,000' }, deps: [{ age: '1' }, { age: '9' }, { age: '19', student: true }, { age: '21', student: true }] },
  { name: '17-year-old not a student, 23-year-old student', f: { 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '66,000', 's1-salary': '41,000' },
    deps: [{ age: '17' }, { age: '23', student: true }] },
  { name: 'itemizers: property tax, mortgage, big donations', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '210,000', 's1-salary': '140,000',
    'property-tax': '18,500', 'mortgage': '24,000', 'donations': '30,000' } },
  { name: 'small donation, standard deduction', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '80,000', 's1-salary': '55,000', 'donations': '300' } },
  { name: 'donations above 60% of income', f: { 's0-work': 'NJ', 's1-work': 'none', 's0-salary': '40,000', 'donations': '80,000', 'property-tax': '9,000' } },
  { name: '401(k) and health premiums for both', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '175,000', 's1-salary': '125,000',
    's0-k401': '23,500', 's0-health': '3,600', 's1-k401': '12,000', 's1-health': '2,400' } },
  { name: 'full withholding everywhere (refunds)', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '140,000', 's1-salary': '90,000',
    'wh-fed': '45,000', 'wh-ny': '9,000', 'wh-nj': '5,500' } },
  { name: 'partial withholding: New Jersey left blank', f: { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '115,000', 's1-salary': '105,000',
    'wh-fed': '14,000', 'wh-ny': '5,200' } },
  { name: 'zero withholding entered (balance due)', f: { 's0-work': 'NJ', 's1-work': 'NY', 's0-salary': '125,000', 's1-salary': '75,000',
    'wh-fed': '0', 'wh-nj': '0', 'wh-ny': '0' } },
  { name: 'amounts typed with $, commas and cents', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '$123,456.78', 's1-salary': ' 98,765.43 ',
    's0-k401': '10,000.50', 's1-health': '1,234.56', 'interest': '1,234.56', 'ord-div': '2,000.10', 'qual-div': '1,500.05', 'lt-gains': '$3,333.33',
    'donations': '2,500.50', 'property-tax': '$12,345.67', 'mortgage': '9876.54', 'wh-fed': '$15,000.25', 'wh-nj': '2,100.99',
    'childcare': '7,250.75', 'dcfsa-amount': '2,500.25' }, deps: [{ age: '5' }] },
  { name: 'cents that round at half a dollar', f: { 's0-work': 'NJ', 's1-work': 'NY', 's0-salary': '50,000.50', 's1-salary': '49,999.49',
    'interest': '100.50', 'st-gains': '0.50', 'donations': '.50' } },
  { name: 'low income with kids (earned income credits)', f: { 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '18,000', 's1-salary': '9,000', 'childcare': '3,000' },
    deps: [{ age: '2' }, { age: '6' }] },
  { name: 'low income, no kids', f: { 's0-work': 'NJ', 's1-work': 'none', 's0-salary': '14,000' } },
  { name: 'New Jersey income $18,000, one child', f: { 's0-work': 'NJ', 's1-work': 'none', 's0-salary': '18,000', 'property-tax': '4,000' }, deps: [{ age: '4' }] },
  { name: 'New Jersey income just above $20,000, one child', f: { 's0-work': 'NJ', 's1-work': 'none', 's0-salary': '20,500', 'property-tax': '4,000' }, deps: [{ age: '4' }] },
  { name: 'very high income (AMT, investment tax)', f: { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '900,000', 's1-salary': '750,000',
    'interest': '100,000', 'ord-div': '50,000', 'qual-div': '45,000', 'lt-gains': '400,000', 'property-tax': '30,000', 'mortgage': '40,000', 'donations': '60,000' } },
  { name: 'FSA with no child under 13 (forfeited)', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '100,000', 's1-salary': '50,000', 'dcfsa-amount': '3,000' },
    deps: [{ age: '14' }] },
  { name: 'FSA above the yearly limit', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '130,000', 's1-salary': '70,000', 'dcfsa-amount': '10,000',
    'childcare': '12,000' }, deps: [{ age: '3' }, { age: '8' }, { age: '12' }] },
  { name: 'pre-tax amounts above salary', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '90,000', 's1-salary': '10,000', 's1-k401': '8,000',
    's1-health': '5,000' } },
  { name: 'donations that raise tax (from the differential set)', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '28,400', 's1-salary': '28,400',
    's0-k401': '2,840', 's1-k401': '2,840', 's0-health': '3,600', 's1-health': '3,600', 'childcare': '9,000', 'donations': '2,000' }, deps: [{ age: '5' }] },
  { name: 'NJ/NJ withholding entered (New York field hidden)', f: { 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '90,000', 's1-salary': '30,000',
    'wh-fed': '12,000', 'wh-nj': '3,000' } },
  { name: 'qualified dividends above ordinary dividends', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '70,000', 's1-salary': '70,000',
    'ord-div': '1,000', 'qual-div': '2,000' } },
  { name: 'investment income only, nobody works', f: { 's0-work': 'none', 's1-work': 'none', 'interest': '20,000', 'ord-div': '30,000',
    'qual-div': '25,000', 'lt-gains': '50,000', 'property-tax': '11,000' } },
  { name: 'HSA through payroll, NY worker, family plan', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '160,000', 's1-salary': '70,000',
    's0-hsa': '4,000', 's1-hsa': '3,000' }, hsa: 'NY worker' },
  { name: 'HSA through payroll, NJ worker, age 55, spouse not working', f: { 's0-work': 'NJ', 's1-work': 'none', 's0-salary': '130,000',
    's0-hsa': '5,500', 's0-age55': true }, hsa: 'NJ worker' },
  { name: 'HSA above the family limit, both 55 or older', f: { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '210,000', 's1-salary': '95,000',
    's0-hsa': '9,000', 's1-hsa': '3,000', 's0-age55': true, 's1-age55': true, 's0-k401': '23,000' } },
  { name: 'HSA on self-only plans, one above its limit', f: { 's0-work': 'NJ', 's1-work': 'NY', 's0-salary': '85,000', 's1-salary': '120,000',
    's0-hsa': '6,000', 's1-hsa': '2,500', 'hsa-coverage': 'self', 'donations': '1,500' } },
  { name: 'HSA and other paycheck deductions above a small salary', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '120,000', 's1-salary': '6,000',
    's1-hsa': '3,000', 's1-health': '2,500', 's1-k401': '1,500' } },
  { name: 'health FSA for both, NY worker and NJ worker', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '160,000', 's1-salary': '70,000',
    's0-healthfsa': '3,000', 's1-healthfsa': '2,000', 's0-health': '2,400' }, fsa: true },
  { name: 'health FSA above the limit, with an HSA', f: { 's0-work': 'NJ', 's1-work': 'NY', 's0-salary': '110,000', 's1-salary': '95,000',
    's0-healthfsa': '4,000', 's1-hsa': '2,000' }, fsa: true },
  { name: 'health FSA in deductions above a small salary', f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '120,000', 's1-salary': '5,000',
    's1-health': '2,000', 's1-healthfsa': '2,500', 's1-k401': '1,500', 'dcfsa-amount': '1,000', 'dcfsa-spouse': '1', 'childcare': '3,000' }, deps: [{ age: '4' }] }
];
const SCENARIOS = [];
for (const year of [2025, 2026]) for (const s of BASE) SCENARIOS.push(Object.assign({ year }, s, { name: `${year} ${s.name}` }));

const MONEY_IDS = ['s0-salary', 's0-k401', 's0-health', 's0-healthfsa', 's0-hsa', 's1-salary', 's1-k401', 's1-health', 's1-healthfsa', 's1-hsa', 'wh-fed', 'wh-ny', 'wh-nj', 'childcare', 'dcfsa-amount', 'interest', 'ord-div', 'qual-div', 'st-gains', 'lt-gains',
  'donations', 'property-tax', 'mortgage'];
const SELECT_IDS = new Set(['s0-work', 's1-work', 'dcfsa-spouse', 'hsa-coverage']);
const CHECK_IDS = ['s0-age55', 's1-age55'];

// The contract input a user means by what they typed (independent of the page's parser).
function typedMoney(s) {
  if (s === undefined || String(s).trim() === '') return null;
  return Math.round(Number(String(s).replace(/[\s$,]/g, '')) * 100) / 100;
}
function intendedInput(sc) {
  const f = sc.f, m = id => typedMoney(f[id]) || 0;
  const spouse = i => {
    const workState = f[`s${i}-work`] || (i === 0 ? 'NY' : 'NJ'), working = workState !== 'none';
    // HSA is asked only of someone who works.
    return { workState, salary: m(`s${i}-salary`), k401: m(`s${i}-k401`), healthPremiums: m(`s${i}-health`), healthFsa: m(`s${i}-healthfsa`),
      hsa: working ? m(`s${i}-hsa`) : 0, age55: working && f[`s${i}-age55`] === true, withheld: { fed: null, ny: null, nj: null } };
  };
  // Household withholding totals go on spouse 1; New York is not asked (null) when neither spouse works there.
  const spouses = [spouse(0), spouse(1)];
  const worksInNy = spouses.some(sp => sp.workState === 'NY');
  spouses[0].withheld = { fed: typedMoney(f['wh-fed']), ny: worksInNy ? typedMoney(f['wh-ny']) : null, nj: typedMoney(f['wh-nj']) };
  return {
    year: sc.year, spouses, hsaCoverage: f['hsa-coverage'] === 'self' ? 'self' : 'family',
    dcfsa: { amount: m('dcfsa-amount'), spouse: f['dcfsa-spouse'] === '1' ? 1 : 0 },
    dependents: [].concat(...GROUPS.map(g => Array(groupCounts(sc.deps)[g.id] || 0).fill(g.rep))),
    childcare: m('childcare'), interest: m('interest'), ordDividends: m('ord-div'), qualDividends: m('qual-div'),
    stGains: m('st-gains'), ltGains: m('lt-gains'), donations: m('donations'), propertyTax: m('property-tax'),
    mortgageInterest: m('mortgage'), options: OPTIONS
  };
}
// The ages the user actually has (what the page's groups stand in for).
function trueAgesInput(sc) {
  return Object.assign(intendedInput(sc), { dependents: (sc.deps || []).map(d => ({ age: Number(d.age), student: Number(d.age) >= 17 && !!d.student })) });
}
function withoutDonations(input) { const c = JSON.parse(JSON.stringify(input)); c.donations = 0; return c; }

// ---------------------------------------------------------------- filing statuses
// Households typed into the page with a filing status picked by clicking its radio button. sep: inputs shown only when filing
// separately (percent shares, the spouse's own withholding, who claims each age group, which return gets the childcare costs).
const STATUS_SCENARIOS = [
  { status: 'separate', year: 2026, name: 'NY and NJ earners, two kids, automatic split, shares and both withholdings',
    f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '148,000', 's1-salary': '71,500', 's0-k401': '12,000', 'interest': '1,650', 'donations': '3,300',
      'property-tax': '12,600', 'mortgage': '15,100', 'childcare': '6,800', 'wh-fed': '17,000', 'wh-ny': '7,900', 'wh-nj': '600' },
    sep: { 'share-invest': '30', 'share-property': '60', 'share-mortgage': '45', 'share-donations': '80', 'sp-wh-fed': '6,900', 'sp-wh-nj': '1,700' },
    deps: [{ age: '3' }, { age: '8' }] },
  { status: 'separate', year: 2025, name: 'low income, both in NJ, one child claimed by the spouse',
    f: { 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '24,500', 's1-salary': '19,000' }, sep: { 'claim-dep-u6': '1' }, deps: [{ age: '2' }] },
  { status: 'separate', year: 2026, name: 'very high income, both in NY, investments and big gifts',
    f: { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '640,000', 's1-salary': '388,000', 'ord-div': '22,000', 'qual-div': '18,000', 'lt-gains': '75,000',
      'property-tax': '31,000', 'mortgage': '41,000', 'donations': '60,000', 'wh-fed': '170,000', 'wh-ny': '44,000' },
    sep: { 'share-invest': '70', 'share-donations': '20', 'sp-wh-fed': '98,000', 'sp-wh-ny': '27,000' } },
  { status: 'separate', year: 2025, name: 'one earner in NY, the other not working, three dependents, childcare on the spouse',
    f: { 's0-work': 'none', 's1-work': 'NY', 's1-salary': '133,000', 'interest': '4,000', 'childcare': '5,500', 'dcfsa-amount': '2,000', 'dcfsa-spouse': '1' },
    sep: { 'childcare-return': '1' }, deps: [{ age: '7' }, { age: '10' }, { age: '19', student: true }] },
  { status: 'separate', year: 2026, name: 'seven children set to automatic: three splits tried',
    f: { 's0-work': 'NJ', 's1-work': 'NY', 's0-salary': '92,000', 's1-salary': '118,000' },
    deps: [{ age: '1' }, { age: '3' }, { age: '5' }, { age: '7' }, { age: '9' }, { age: '11' }, { age: '14' }] },
  { status: 'single', year: 2026, name: 'NY worker, moderate pay, withholding', f: { 's0-work': 'NY', 's0-salary': '52,000', 'wh-fed': '4,100', 'wh-ny': '1,900' } },
  { status: 'single', year: 2025, name: 'NJ worker, low pay', f: { 's0-work': 'NJ', 's0-salary': '18,500' } },
  { status: 'single', year: 2026, name: 'very high pay with gains, gifts and an HSA',
    f: { 's0-work': 'NY', 's0-salary': '905,000', 'lt-gains': '120,000', 'donations': '45,000', 'property-tax': '24,000', 's0-hsa': '4,500' } },
  { status: 'single', year: 2025, name: 'spouse entries left in the form are ignored',
    f: { 's0-work': 'NJ', 's1-work': 'NY', 's0-salary': '121,000', 's1-salary': '300,000', 's1-hsa': '3,000', 's0-healthfsa': '3,100', 'dcfsa-spouse': '1' } },
  { status: 'hoh', year: 2026, name: 'NJ worker, two kids and childcare', f: { 's0-work': 'NJ', 's0-salary': '37,000', 'childcare': '5,200' }, deps: [{ age: '4' }, { age: '9' }] },
  { status: 'hoh', year: 2025, name: 'NY worker, a teenager, full withholding',
    f: { 's0-work': 'NY', 's0-salary': '98,000', 'wh-fed': '9,800', 'wh-ny': '4,100', 'wh-nj': '300' }, deps: [{ age: '15' }] },
  { status: 'hoh', year: 2026, name: 'very high pay, college student, itemizes',
    f: { 's0-work': 'NY', 's0-salary': '455,000', 'mortgage': '28,000', 'property-tax': '19,000' }, deps: [{ age: '20', student: true }] },
  { status: 'hoh', year: 2025, name: 'no dependents entered: computed anyway, with a note', f: { 's0-work': 'NJ', 's0-salary': '66,000' } },
  { status: 'separate', year: 2025, name: 'moderate pay, adult dependent claimed by you, NY share on one return',
    f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '86,000', 's1-salary': '83,000', 'wh-fed': '9,000', 'wh-ny': '3,800' },
    sep: { 'claim-dep-adult': '0', 'sp-wh-fed': '8,700', 'sp-wh-nj': '2,400' }, deps: [{ age: '40' }] }
];
for (const sc of STATUS_SCENARIOS) sc.name = `${sc.year} ${sc.status}: ${sc.name}`;
// The plan for next year (docs/spec.md section 20, 20.8.11): a couple whose pay does not change, planned from this year's tax with "Copy my
// current forms" picked and nothing copied (what is there now + $X); the same couple after a raise typed in the tight pay box, with their
// forms copied (write $X); and one person in the default "auto" mode, where the routine (21.4 B1 to B3, OS8) fills the forms by itself, so
// X' carries the routine's entries (WRITE: the plan's amount for the extra line, from an engine call on the plain forms). next: the plan's
// boxes typed; forms: the copied forms; mode: the forms mode the person ends in.
const NX_COUPLE_F = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000', 'wh-fed': '24,000', 'wh-ny': '7,500', 'wh-nj': '2,500' };
const NX_SCENARIOS = [
  { name: '2026 single, New Jersey job, worked out by the page with no press: X\' carries the routine\'s entries', year: 2026, status: 'single', mode: 'auto',
    f: { 's0-work': 'NJ', 's0-salary': '78,000', 'wh-fed': '8,000', 'wh-nj': '1,900' }, next: { 's0-nx-paychecks': '26' },
    want: [{ priorSalary: 78000, priorWithheld: { fed: 8000, nj: 1900 }, paychecks: 26, w4: { status: 'single', step3: 0, step4a: 0, step4b: 0, step4c: 'WRITE' },
      njw4: { filingBox: 1, line4: 0, line5: 'WRITE' } }, undefined] }
];

// 21.3.1 (New forms 16, steps 8 to 11 since Near zero 1): the Step 3 amount each person's form should hold, worked here from the
// engine's PARAMS and its own next-year values for the input the page sent (dollars). Joint: the higher next-year pay carries it
// (equal: you); separate: each their own return. A is the printed amount; when the plain forms take out more federal tax than the extra
// Medicare M, it rises toward K (the child credits the return expects) to the largest whole dollar whose call keeps the federal balance
// at or below -M, found here by halving on the plain forms (every extra-amount line 0, other people's Step 3 at their own A or 0).
function step3Want(x) {
  const G = Engine.PARAMS[x.year].paycheck.fed.w4Step3, res = Engine.computeTaxes(JSON.parse(JSON.stringify(x))), status = x.filingStatus || 'joint';
  const people = [0, 1].filter(i => !((status === 'single' || status === 'hoh') && i === 1) && x.spouses[i].workState !== 'none');
  const carriers = status === 'separate' ? people : status === 'joint' && people.length === 2 ? [x.spouses[1].salary > x.spouses[0].salary ? 1 : 0] : people.slice(0, 1);
  const out = {}, info = {};
  for (const i of people) {
    const r = status === 'separate' ? i : 0, deps = status === 'separate' ? x.dependents.filter(d => d.claimedBy === r) : x.dependents;
    const v = status === 'separate' ? res.returns[r].values : res.values;
    const nc = deps.filter(d => d.age < G.childAgeLimit).length, agi = v.fed_agi;
    out[i] = carriers.includes(i) && agi * 100 <= G.incomeLimit[status] ? (nc * G.perChild + (deps.length - nc) * G.perOtherDependent) / 100 : 0;
    if (carriers.includes(i)) info[i] = { r, K: v.fed_ctc_nonrefundable + v.fed_actc, M: Math.max(0, v.fed_addl_medicare_withheld - v.fed_addl_medicare) };
  }
  const plainForms = JSON.parse(JSON.stringify(x));
  for (const s of plainForms.spouses) if (s.nextYear) for (const [form, k] of [['w4', 'step4c'], ['it2104', 'line3'], ['it2104', 'line4'], ['it2104', 'line5'], ['njw4', 'line5']])
    if (s.nextYear[form] && k in s.nextYear[form]) s.nextYear[form][k] = 0;
  const b = (i, val) => {
    const y = JSON.parse(JSON.stringify(plainForms));
    for (const j of people) y.spouses[j].nextYear.w4.step3 = j === i ? val : out[j];
    return Engine.computeTaxes(y).nextYearPlan.returns[info[i].r].fed;
  };
  for (const i of Object.keys(info).map(Number)) {
    const { K, M } = info[i], A = out[i], U = Math.max(A, K), f = b(i, A);
    if (U <= A || f.route !== 'EXACT' || f.balance > -M) continue;
    let lo = A, hi = U + 1;
    while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (b(i, mid).balance <= -M) lo = mid; else hi = mid; }
    // The answer, checked on its own: it meets the test, and one dollar more (within U) does not.
    assert.ok(b(i, lo).balance <= -M && (lo === U || b(i, lo + 1).balance > -M), 'Step 3 ' + lo + ' is the largest');
    out[i] = lo;
  }
  return out;
}
// 21.3.3 and 21.3.4 (State allowances 1 to 6): IT-2104 lines 1 and 2 and the NJ-W4 letter each person's form should hold, worked here
// from the spec, the engine's PARAMS and its next-year values for the input the page sent. X'_0: every change line 0, every allowance 0,
// no letter. Line 1 (and line 2 at a NYC home) on the higher-paid New York job of the return: scanned down from min(W, Z) to the first
// count whose call leaves no tax to pay; the letter: the chart cell (gross pay and New Jersey wages must agree, B is none) at a New Jersey
// home with box 2 or 4, kept when its call has the largest New Jersey balance still at or below 0 (ties to fewer letters).
function stateWant(x) {
  const P1 = Engine.PARAMS[x.year].paycheck, G = P1.ny.it2104Worksheet, H = P1.nj.wageChart, status = x.filingStatus || 'joint', home = x.home || 'NJ';
  const sep = status === 'separate', one = status === 'single' || status === 'hoh', yk = home === 'Yonkers';
  const res = Engine.computeTaxes(JSON.parse(JSON.stringify(x)));
  const base = JSON.parse(JSON.stringify(x));
  for (const s of base.spouses) if (s.nextYear) {
    if (s.nextYear.w4) s.nextYear.w4.step4c = 0;
    const it = s.nextYear.it2104; if (it) for (const k of ['line1', 'line2', 'line3', 'line4', 'line5']) if (k in it) it[k] = 0;
    const nj = s.nextYear.njw4; if (nj) { if ('line5' in nj) nj.line5 = 0; delete nj.rate; }
  }
  const out = { line1: {}, line2: {}, rate: {}, calls: 0 };
  const call = sets => { const y = JSON.parse(JSON.stringify(base)); for (const [j, f, k, w] of sets) y.spouses[j].nextYear[f][k] = w; out.calls++; return Engine.computeTaxes(y).nextYearPlan; };
  const plan0 = Engine.computeTaxes(JSON.parse(JSON.stringify(base))).nextYearPlan;
  const cents = v => Math.max(0, Math.round((Number(v) || 0) * 100));
  for (const r of sep ? [0, 1] : [0]) {
    const V = sep ? res.returns[r].values : res.values, on = sep ? [r] : one ? [0] : [0, 1];
    const works = i => x.spouses[i].workState === 'NY' || x.spouses[i].workState === 'NJ';
    const deps = sep ? (x.dependents || []).filter(d => d.claimedBy === r) : x.dependents || [];
    const L = [deps.length, 0, V.ny_household_credit > 0 ? 1 : 0, 0, V.ny_care_credit > 0 ? 3 : 0, V.ny_eitc > 0 ? 3 : 0, V.ny_escc > 0 ? 3 : 0, home === 'NYC' ? 2 : 0,
      0, status === 'hoh' ? 2 : 0, 0, 0, V.ny_itemizes ? Math.floor(Math.max(0, Math.round(V.ny_deduction * 100) - G.stdDeductionTable[status]) / 100000) : 0];   // lines 6 to 18
    const share = sep ? (x.allocation && typeof x.allocation.investmentShareA === 'number' ? x.allocation.investmentShareA : 0.5) : 1;
    const q = ['interest', 'ordDividends', 'stGains', 'ltGains'].reduce((a, k) => a + (sep ? Math.round(cents(x[k]) * (r === 0 ? share : 1 - share)) : cents(x[k])), 0);
    const R = q > 100000 ? Math.floor(q / 100000) : 0;
    const W1 = Math.max(0, L.reduce((a, b) => a + b, 0) - R), W2 = Math.max(0, L[0] + L[9] + L[10] + L[11] + L[12] - R);
    const ny = on.filter(i => works(i) && x.spouses[i].workState === 'NY');
    if (ny.length) {
      const c = ny.length === 2 && cents(x.spouses[ny[1]].salary) > cents(x.spouses[ny[0]].salary) ? ny[1] : ny[0];
      const P = x.spouses[c].nextYear.paychecks, N = { 12: 12, 24: 24, 26: 26, 27: 26, 52: 52, 53: 52 }[P], g = N ? Math.round(cents(x.spouses[c].salary) / P) : 0;
      const rp0 = plan0.returns[r], exact = k => rp0[k] && rp0[k].route === 'EXACT';
      const scan = (line, W, C, taxes) => {
        if (!N || !x.spouses[c].nextYear.it2104 || W <= 0 || !taxes.every(exact)) return 0;
        for (let a = Math.min(W, Math.ceil(g / C)); a > 0; a--) {
          const rp = call([[c, 'it2104', 'line' + line, a]]).returns[r];
          if (taxes.every(k => rp[k].balance <= 0)) return a;
        }
        return 0;
      };
      const n1 = scan(1, W1, P1.nys.tableC[N], yk ? ['ny', 'yonkers'] : ['ny']);
      const n2 = home === 'NYC' ? scan(2, W2, P1.nyc.tableC[N], ['nyc']) : undefined;
      for (const i of ny) { out.line1[i] = i === c ? n1 : 0; if (home === 'NYC') out.line2[i] = i === c ? n2 : 0; }
    }
    const nj = on.filter(i => works(i) && x.spouses[i].workState === 'NJ');
    const box = { joint: 2, hoh: 4, single: 1, separate: 3 }[status];
    if (!nj.length || home !== 'NJ' || (box !== 2 && box !== 4) || plan0.returns[r].nj.route !== 'EXACT') continue;
    const band = a => H.bands.findIndex(([lo, hi]) => a >= lo && (hi === null || a <= hi));
    const cell = (y, o) => { const a = band(y), b = band(o); return a < 0 || b < 0 ? null : H.cells[a][b]; };
    const letter = {};
    for (const p of nj) {
      const others = on.filter(m => m !== p), sum = f => others.reduce((a, m) => a + f(m), 0), njw = m => Math.max(0, cents(x.spouses[m].salary) - cents(x.spouses[m].k401));
      const a = cell(cents(x.spouses[p].salary), sum(m => cents(x.spouses[m].salary))), b = cell(njw(p), sum(njw));
      if (a && a === b && a !== 'B') letter[p] = a;
    }
    const who = Object.keys(letter).map(Number), b0 = plan0.returns[r].nj.balance;
    if (!who.length || b0 >= 0) continue;
    let best = { on: [], b: b0 };
    for (let mask = 1; mask < 1 << who.length; mask++) {
      const set = who.filter((p, n) => mask & (1 << n)), b = call(set.map(p => [p, 'njw4', 'rate', letter[p]])).returns[r].nj.balance;
      if (b <= 0 && (b > best.b || (b === best.b && (set.length < best.on.length || (set.length === best.on.length && best.on.includes(1) && !set.includes(1)))))) best = { on: set, b };
    }
    for (const p of best.on) out.rate[p] = letter[p];
  }
  return out;
}
// New forms worked out by the page (docs/spec.md section 21 with 20.8.12). plain: the entries 21.3 gives; writes: at least this many
// extra-amount lines filled; gone: texts of notes 20.8.12 removed, absent from the step; n4: R15's note (N4) shows.
// Five dependents: three under 17 (2, 9, 14) and two other dependents (a 17-year-old and an adult).
const NF_DEPS = [{ age: '2' }, { age: '9' }, { age: '14' }, { age: '17' }, { age: '40' }];
const NF_SCENARIOS = [
  { key: 'joint', name: 'new forms, joint at a New Jersey home, a New York job and a New Jersey job: both calls and every entry', year: 2026, f: NX_COUPLE_F,
    next: { 's0-nx-paychecks': '26', 's1-nx-paychecks': '24', 's0-nx-other': 'no' }, writes: 3,
    plain: [{ w4: { status: 'joint', step3: 0, step4a: 0, step4b: 0 }, it2104: { status: 'married', line1: 0, nyPercent: 100 } }, { w4: { status: 'joint', step3: 0 }, njw4: { filingBox: 2, line4: 0 } }],
    tagged: ['s0-nx-it-nypct'], untagged: ['s0-nx-other'] },
  { key: 'single', name: 'new forms, single at a New Jersey home with a New Jersey job after a raise: both calls and every entry', year: 2026, status: 'single',
    f: { 's0-work': 'NJ', 's0-salary': '78,000', 'wh-fed': '6,500', 'wh-nj': '2,080' }, next: { 's0-nx-pay': '91,000', 's0-nx-paychecks': '26' }, writes: 1,
    plain: [{ w4: { status: 'single', step3: 0 }, njw4: { filingBox: 1, line4: 0 } }] },
  // Your own New Jersey amount is $0, so it proves "No" (21.4 B10 case 1). With $2,500 it would prove "Yes" and replace the answer (New forms 17).
  { key: 'separate', name: 'new forms, married filing separately: the New York status is left to the person, then both calls and every entry', year: 2026, status: 'separate',
    f: Object.assign({}, NX_COUPLE_F, { 'wh-nj': '0' }), tagged: ['s0-nx-other'],
    sep: { 'sp-wh-fed': '9,000', 'sp-wh-nj': '2,500' }, next: { 's0-nx-paychecks': '26', 's1-nx-paychecks': '24', 's0-nx-other': 'no' }, pick: { 's0-nx-it-status': 'single' }, writes: 2,
    plain: [{ w4: { status: 'single', step3: 0 }, it2104: { line1: 0, nyPercent: 100 } }, { w4: { status: 'single', step3: 0 }, njw4: { filingBox: 3, line4: 0 } }] },
  // New forms 12 and 17: the routine writes 100 in the percent box; the other-state answer comes from the $0 under Tax already taken out.
  { key: 'typed', name: 'new forms, single at a New Jersey home with a New York job: the percent box holds 100, the other-state answer comes from $0', year: 2026, status: 'single',
    f: { 's0-work': 'NY', 's0-salary': '48,000', 'interest': '4,000', 'wh-fed': '3,600', 'wh-ny': '1,900', 'wh-nj': '0' }, next: { 's0-nx-paychecks': '12' }, writes: 2,
    plain: [{ w4: { status: 'single', step3: 0 }, it2104: { status: 'single', line1: 0, nyPercent: 100 }, otherStateTax: 'no' }],
    tagged: ['s0-nx-other', 's0-nx-it-nypct'],
    gone: ['New Jersey tax taken out by your New York employer: none, from the $0 you entered under Tax already taken out.'] },
  // New forms 16: Form W-4 Step 3 from the dependents. step3: the box each person's form holds (also worked by step3Want).
  { key: 'step3-joint-under', shot: 'step3-joint-under', name: 'new forms Step 3, joint with three children and two other dependents under the income limit: the higher-paid job carries $7,900',
    // IT-2104 line 1 (21.3.3, State allowances 1): the worksheet gives 5 (five dependents) and the scan stops at 3, the most that leaves no
    // New York State tax to pay.
    year: 2026, f: NX_COUPLE_F, deps: NF_DEPS, next: { 's0-nx-paychecks': '26', 's1-nx-paychecks': '24', 's0-nx-other': 'no' }, writes: 3, step3: { 0: 7900, 1: 0 },
    state: { line1: { 0: 3, 1: undefined } },
    plain: [{ w4: { status: 'joint', step3: 7900 }, it2104: { status: 'married', line1: 3, nyPercent: 100 } }, { w4: { status: 'joint', step3: 0 }, njw4: { filingBox: 2, line4: 0 } }],
    tagged: ['s0-nx-w4-step3', 's1-nx-w4-step3', 's0-nx-it-nypct', 's0-nx-it-line1'], untagged: ['s0-nx-other'] },
  { key: 'step3-joint-over', shot: 'step3-joint-over', name: 'new forms Step 3, the same dependents with total income above $400,000: both forms empty',
    year: 2026, f: { 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '330,000', 's1-salary': '270,000', 'wh-fed': '130,000', 'wh-nj': '30,000' }, deps: NF_DEPS,
    next: { 's0-nx-paychecks': '26', 's1-nx-paychecks': '26' }, writes: 2, step3: { 0: 0, 1: 0 },
    plain: [{ w4: { status: 'joint', step3: 0 }, njw4: { filingBox: 2, line4: 0 } }, { w4: { status: 'joint', step3: 0 }, njw4: { filingBox: 2, line4: 0 } }],
    tagged: ['s0-nx-w4-step3', 's1-nx-w4-step3'],
    // R14 case 2 (21.6), a note 20.8.12 removed.
    gone: ['Step 3 is empty because at the $600,000 of total income this page expects for 2027'] },
  { key: 'step3-separate', shot: 'step3-separate', name: 'new forms Step 3, married filing separately: each form carries the dependents its own return claims',
    year: 2026, status: 'separate', f: Object.assign({}, NX_COUPLE_F, { 'wh-nj': '0' }), deps: [{ age: '9' }, { age: '9' }, { age: '40' }],
    sep: { 'sp-wh-fed': '9,000', 'sp-wh-nj': '2,500', 'claim-dep-6-12': '1', 'claim-dep-adult': '0' },
    next: { 's0-nx-paychecks': '26', 's1-nx-paychecks': '24' }, pick: { 's0-nx-it-status': 'single' }, writes: 2, step3: { 0: 500, 1: 4600 },
    // IT-2104 line 1 (21.3.3 step 15, State allowances 1): after the status is picked, return A's one dependent (the adult) gives 1.
    plain: [{ w4: { status: 'single', step3: 500 }, it2104: { line1: 1, nyPercent: 100 } }, { w4: { status: 'single', step3: 4600 }, njw4: { filingBox: 3, line4: 0 } }],
    tagged: ['s0-nx-w4-step3', 's1-nx-w4-step3', 's0-nx-other'] },
  // Near zero 1 (docs/spec.md 21.11 case N5): seven children, one earner at $424,000. Step 3 rises to the $14,900 of credits the return
  // expects; federal $450 back (the extra Medicare), New Jersey $3,120 back. press: the routine's run is timed and its engine calls counted.
  { key: 'step3-n5', shot: 'step3-n5', name: 'near zero, case N5: seven children, one earner at $424,000: Step 3 $14,900, the run counted and timed',
    year: 2026, f: { 's0-work': 'NJ', 's1-work': 'none', 's0-salary': '424,000', 'wh-fed': '60,000', 'wh-nj': '20,000' },
    deps: [9, 9, 9, 9, 9, 9, 9].map(a => ({ age: String(a) })), next: { 's0-nx-paychecks': '26' }, writes: 0, step3: { 0: 14900 }, press: true,
    plain: [{ w4: { status: 'joint', step3: 14900, step4c: 0 }, njw4: { filingBox: 2, line4: 0 } }],
    tagged: ['s0-nx-w4-step3'],
    big: 'about $3,570 back',
    // R9 and M5 (21.6, Near zero 6), notes 20.8.12 removed.
    gone: ['Form W-4 Step 3 for you: $14,900.', 'Step 3 already holds all the credits for your dependents that this page expects for 2027'] },
  // State allowances 1 to 3 (docs/spec.md 21.11 case N13): itemized deductions; the worksheet gives 23 and the scan stops at 15, more than 14.
  // New Jersey needs an extra, so no letter (21.3.4 step 22) and line 5 as before. Every shown number is compared with engine calls.
  { key: 'state-n13', shot: 'state-n13', name: 'state allowances, case N13: IT-2104 line 1 15 of 23, more than 14 (note N4), every shown number from the engine',
    year: 2026, f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '60,000', 'property-tax': '14,000', 'mortgage': '22,000', 'donations': '3,000',
      'childcare': '6,000', 'wh-fed': '30,000', 'wh-ny': '7,000', 'wh-nj': '2,000' }, deps: [{ age: '5' }, { age: '10' }],
    next: { 's0-nx-paychecks': '26', 's1-nx-paychecks': '26', 's0-nx-other': 'no' }, writes: 1, step3: { 0: 4600, 1: 0 }, press: true, state: { line1: { 0: 15 }, rate: {} },
    plain: [{ w4: { status: 'joint', step3: 4600 }, it2104: { status: 'married', line1: 15, nyPercent: 100 } }, { w4: { status: 'joint', step3: 0 }, njw4: { filingBox: 2, line4: 0 } }],
    tagged: ['s0-nx-it-line1', 's1-nx-nj-rate'], n4: true,
    // M6 and R14 (21.6), notes 20.8.12 removed.
    gone: ['one more allowance would leave tax to pay when you file', 'Form IT-2104 line 1 for you: 15 allowances.'] },
  // State allowances 1 and 2 (21.11 case N15): a New York City home, the full worksheet count on both lines, 7 and 2.
  { key: 'state-n15', shot: 'state-n15', name: 'state allowances, case N15: New York City, IT-2104 lines 1 and 2 at the full count, every shown number from the engine',
    year: 2026, home: 'NYC', f: { 's0-work': 'NY', 's1-work': 'none', 's0-salary': '95,000', 'childcare': '10,000', 'wh-fed': '9,000', 'wh-ny': '4,000' },
    x: { 'wh-nyc': '3,000' }, deps: [{ age: '2' }, { age: '8' }], next: { 's0-nx-paychecks': '26' }, writes: 0, step3: { 0: 4600 }, press: true,
    state: { line1: { 0: 7 }, line2: { 0: 2 }, rate: {} },
    plain: [{ w4: { status: 'joint', step3: 4600 }, it2104: { status: 'married', line1: 7, line2: 2 } }],
    tagged: ['s0-nx-it-line1', 's0-nx-it-line2'],
    // M7 and R14 (21.6), notes 20.8.12 removed.
    gone: ['the form lets you claim at most 7 allowances', 'Form IT-2104 line 2 for you: 2 allowances.'] }
];
// ---------------------------------------------------------------- the plan step in one screen (docs/spec.md 20.8.11)
// Worked here from the spec and direct engine calls, never from the page's own functions.
// OS3a: the change tag from D and V in cents: t = roundHalfUp(1,000 x |V - D|, D) tenths of a percent.
function nxdTag(D, V, Y) {
  if (V === D) return 'same as ' + Y;
  if (!(D > 0)) return 'new';
  const t = Math.floor((2000 * Math.abs(V - D) + D) / (2 * D));
  return (V > D ? '+' : '-') + Math.floor(t / 10) + '.' + (t % 10) + '%';
}
const NXD_TAXES = ['fed', 'ny', 'nyc', 'yonkers', 'nj'];
const NXD_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const nxdLongDate = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); return NXD_MONTHS[Number(m[2]) - 1] + ' ' + Number(m[3]) + ', ' + m[1]; };
const NXD_VALUE_KEY = { fed: 'fed_total_tax', ny: 'ny_tax', nyc: 'nyc_tax', yonkers: 'yonkers_tax', nj: 'nj_total_tax' };
const NXD_TAX_NAME = { fed: 'Federal', ny: 'New York State', nyc: 'New York City', yonkers: 'Yonkers', nj: 'New Jersey' };
// OS9a: the taxes waiting on an unanswered other-state question ("r.k"): no outcome (or, in "auto" and "new" mode, off the exact route,
// R1), forms missing for a person whose job is in the other state (so that person has no form for the tax) and who gave no answer.
function nxdWaiting(plan, x, worked) {
  const w = new Set();
  plan.returns.forEach((rp, r) => NXD_TAXES.forEach(k => {
    const t = rp[k], i = t && t.exactBlockedSpouse;
    if (!t || t.status === 'NOT_APPLICABLE' || t.exactBlockedBy !== 'FORMS_MISSING' || (i !== 0 && i !== 1)) return;
    if (t.balanceAfter !== null && t.balanceAfter !== undefined && !(worked && t.route !== 'EXACT' && t.route !== 'FLAT')) return;
    const ws = x.spouses[i].workState, other = k === 'nj' ? ws === 'NY' : ws === 'NJ';
    if (other && x.spouses[i].nextYear && x.spouses[i].nextYear.otherStateTax === undefined) w.add(r + '.' + k);
  }));
  return w;
}
// OS4, OS9, OS9a: the big answer, its label and kind, every table cell and the waiting line, from the engine's plan and the next-year
// call's values. worked: "auto" or "new" mode (R1 stops the answer for a tax off the exact route).
function nxdAnswer(plan, call, x, worked, waiting = new Set()) {
  const values = call.returns ? call.returns.map(r => r.values) : [call.values], sep = x.filingStatus === 'separate', Y1 = x.year;
  const words = v => (v === 0 ? '$0' : v < 0 ? money(-v) + ' back' : money(v) + ' to pay');
  const about = v => (v === 0 ? 'about even' : v < 0 ? 'about ' + money(-v) + ' back' : 'about ' + money(v) + ' to pay');
  const all = [];
  plan.returns.forEach((rp, r) => NXD_TAXES.forEach(k => { if (rp[k] && rp[k].status !== 'NOT_APPLICABLE') all.push({ r, k, t: rp[k], key: r + '.' + k }); }));
  const isW = e => waiting.has(e.key), done = t => t.balanceAfter !== null && t.balanceAfter !== undefined;
  const off = worked ? all.filter(e => e.t.route !== 'EXACT' && e.t.route !== 'FLAT' && !isW(e)) : [];
  const ready = all.some(e => !isW(e)) && all.every(e => done(e.t) || isW(e)) && !off.length;
  if (!ready) return { ready, shown: {}, cells: {}, kind: off.length ? 'NEW_INCOMPLETE' : 'INCOMPLETE', label: null, wait: null, direct: 0 };
  const shown = {}, cells = {}, sums = {};
  let direct = 0;
  for (const e of all) {
    const d = e.t.status === 'PAY_DIRECTLY' ? e.t.directPayment : 0;
    if (d) cells[e.key + '.direct'] = 'Pay ' + money(d) + ' directly' + (e.t.dueDate ? ' by ' + nxdLongDate(e.t.dueDate) : '');   // 20.8.12 A3: dated
    if (isW(e)) { Object.assign(cells, { [e.key + '.tax']: '-', [e.key + '.taken']: '-', [e.key + '.after']: 'not counted yet' }); continue; }
    const tax = Math.round(values[e.r][NXD_VALUE_KEY[e.k]]), taken = tax - e.t.balanceAfter - d;
    if (e.k !== 'fed') assert.strictEqual(tax, e.t.tax, e.k + ': the state key is the plan\'s tax');
    assert.strictEqual(tax - taken - d, e.t.balanceAfter, e.k + ': the row adds up');
    Object.assign(cells, { [e.key + '.tax']: money(tax), [e.key + '.taken']: money(taken), [e.key + '.after']: words(e.t.balanceAfter) });
    sums[e.r] = (sums[e.r] || 0) + e.t.balanceAfter; direct += d;
  }
  for (const r of Object.keys(sums)) shown[sep ? 'result.' + r : 'result'] = about(sums[r]);
  const s = Object.values(sums), kind = s.some(a => a > 0) ? 'OWED' : s.every(a => a === 0) ? 'EVEN' : 'BACK';
  let wait = null;
  if (waiting.size) {
    const list = all.filter(isW), names = [...new Set(list.map(e => NXD_TAX_NAME[e.k]))], who = [...new Set(list.map(e => e.t.exactBlockedSpouse))], i = who[0];
    const one = x.filingStatus === 'single' || x.filingStatus === 'hoh', home = x.spouses[i].workState === 'NY' ? 'New York' : 'New Jersey';
    const other = home === 'New York' ? 'New Jersey' : 'New York';
    const whose = who.length > 1 ? 'your and your spouse\'s ' + home + ' employers take ' : (i === 1 && !one ? 'your spouse\'s ' : 'your ') + home + ' employer takes ';
    wait = (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0]) + ' not counted yet: answer whether ' + whose + other +
      ' tax out of your pay, under "What to enter in your payroll".';
  }
  return { ready, shown, cells, kind, label: 'When you ' + (sep ? 'each ' : '') + 'file for ' + Y1 + ' in ' + (Y1 + 1), wait, direct };
}
// OS5 to OS7 in "auto" and "new" mode: per person and group, every payroll row [field, value, box id] in order, from X' (the box values)
// with the plan's write for an extra line (R6). Rows are listed only once the answer shows (ready).
const NXD_FED = { single: 'Single or married filing separately', joint: 'Married filing jointly', hoh: 'Head of household' };
const NXD_IT = { single: 'Single or Head of household', married: 'Married', higherSingle: 'Married, but withhold at higher single rate' };
const NXD_NJ = { 1: 'Single', 2: 'Married, joint', 3: 'Married, separate', 4: 'Head of household', 5: 'Surviving partner' };
const NXD_LINE = { W4_STEP4C: 'w4-step4c', IT2104_LINE3: 'it-line3', IT2104_LINE4: 'it-line4', IT2104_LINE5: 'it-line5', NJW4_LINE5: 'nj-line5' };
const NXD_LINE_GROUP = { W4_STEP4C: 'fed', IT2104_LINE3: 'ny', IT2104_LINE4: 'nyc', IT2104_LINE5: 'yk', NJW4_LINE5: 'nj' };
function nxdPayrollWant(x, plan, ready) {
  const writes = {}, flat = {}, home = x.home || 'NJ', sep = x.filingStatus === 'separate', one = x.filingStatus === 'single' || x.filingStatus === 'hoh';
  plan.returns.forEach(rp => NXD_TAXES.forEach(k => {
    const t = rp[k];
    if (!t || t.status === 'NOT_APPLICABLE') return;
    for (const f of t.people) {
      if (NXD_LINE[f.line] && f.write !== null && f.write !== undefined) writes['s' + f.spouse + '-nx-' + NXD_LINE[f.line]] = f.write;
      if (k === 'ny' && f.flat && f.flat.percentWrite !== null) flat[f.spouse] = f.flat;
    }
  }));
  const out = {};
  for (const i of [0, 1]) {
    const s = x.spouses[i], ny = s.nextYear;
    if ((one && i === 1) || s.workState === 'none' || !ny) continue;
    const p = 's' + i + '-nx-', g = { fed: [] };
    const cents = (form, k, id) => (writes[p + id] !== undefined ? writes[p + id] : Math.round(((ny[form] || {})[k] || 0) * 100));
    const m = c => exactMoney(c / 100), row = (grp, label, value, id) => g[grp].push([label, value, p + id]);
    const w4 = ny.w4 || {}, it = ny.it2104 || {}, nj = ny.njw4 || {};
    row('fed', 'Filing status', NXD_FED[w4.status] || 'Not chosen', 'w4-status');
    row('fed', 'Two jobs box', w4.step2 === true ? 'Checked' : 'Not checked', 'w4-step2');
    row('fed', 'Dependents amount', m(cents('w4', 'step3', 'w4-step3')), 'w4-step3');
    if (cents('w4', 'step4a', 'w4-step4a') > 0) row('fed', 'Other income', m(cents('w4', 'step4a', 'w4-step4a')), 'w4-step4a');
    if (cents('w4', 'step4b', 'w4-step4b') > 0) row('fed', 'Deductions', m(cents('w4', 'step4b', 'w4-step4b')), 'w4-step4b');
    row('fed', 'Extra per paycheck', m(cents('w4', 'step4c', 'w4-step4c')), 'w4-step4c');
    if (s.workState === 'NY') {
      Object.assign(g, { ny: [] }, home === 'NYC' ? { nyc: [] } : {}, home === 'Yonkers' ? { yk: [] } : {});
      const words = it.status ? NXD_IT[it.status] : 'Not chosen';
      if (ny.nyFlat) {
        if (flat[i]) row('ny', 'Flat percentage', (flat[i].percentWrite / 10000).toFixed(2) + '%', 'flat-pct');
        if (home === 'NYC') row('nyc', 'Filing status', words, 'it-status');
        if (home === 'Yonkers') { row('yk', 'Filing status', words, 'it-status'); row('yk', 'Allowances', String(it.line1 || 0), 'it-line1'); }
      } else {
        if (!sep) row('ny', 'Filing status', words + (home === 'NYC' ? ' (also for New York City)' : home === 'Yonkers' ? ' (also for Yonkers)' : ''), 'it-status');
        row('ny', 'Allowances', String(it.line1 || 0) + (home === 'Yonkers' ? ' (also for Yonkers)' : ''), 'it-line1');
        row('ny', 'Extra per paycheck', m(cents('it2104', 'line3', 'it-line3')), 'it-line3');
      }
      if (typeof it.nyPercent === 'number' && it.nyPercent < 100) row('ny', 'Share of work in New York State', it.nyPercent + '%', 'it-nypct');
      if (home === 'NYC') { row('nyc', 'Allowances', String(it.line2 || 0), 'it-line2'); row('nyc', 'Extra per paycheck', m(cents('it2104', 'line4', 'it-line4')), 'it-line4'); }
      if (home === 'Yonkers') row('yk', 'Extra per paycheck', m(cents('it2104', 'line5', 'it-line5')), 'it-line5');
      else if (typeof it.yonkersPercent === 'number' && it.yonkersPercent < 100) { g.yk = []; row('yk', 'Share of work in Yonkers', it.yonkersPercent + '%', 'it-ykpct'); }
    }
    if (s.workState === 'NJ') {
      g.nj = [];
      row('nj', 'Filing status', NXD_NJ[nj.filingBox] || 'Not chosen', 'nj-box');
      row('nj', 'Rate letter', nj.rate || 'none', 'nj-rate');
      row('nj', 'Allowances', String(nj.line4 || 0), 'nj-line4');
      row('nj', 'Extra per paycheck', m(cents('njw4', 'line5', 'nj-line5')), 'nj-line5');
    }
    if (!ready) for (const k of Object.keys(g)) g[k] = [];
    out[i] = g;
  }
  return out;
}
// OS5 in "current" mode: only the lines to change (S10), by person and group: "$<write>" or "what is there now + $<add>".
function nxdChangesWant(plan) {
  const out = {};
  plan.returns.forEach(rp => NXD_TAXES.forEach(k => {
    const t = rp[k];
    if (!t || t.status === 'NOT_APPLICABLE') return;
    for (const f of t.people) {
      if (!NXD_LINE_GROUP[f.line]) continue;
      const g = ((out[f.spouse] = out[f.spouse] || {})[NXD_LINE_GROUP[f.line]] = out[f.spouse][NXD_LINE_GROUP[f.line]] || []);
      g.push(['Extra per paycheck', f.write !== null ? exactMoney(f.write / 100) : 'what is there now + ' + money(f.add), 's' + f.spouse + '-nx-' + NXD_LINE[f.line]]);
    }
  }));
  return out;
}

// ---------------------------------------------------------------- New York homes
// Households typed into the page with a home picked by clicking its radio button. x: the city and Yonkers withholding boxes;
// yonkers: who has a Yonkers job (ticked box); sep: filing separately inputs. A child aged 4 or 5 is also counted in "How many are 4 or 5".
const HOME_SCENARIOS = [
  { home: 'NY', status: 'joint', year: 2026, name: 'New York State home, both in New York, three kids (one aged 4), itemizes',
    f: { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '118,000', 's1-salary': '74,500', 's0-k401': '8,000', 'property-tax': '14,200', 'mortgage': '16,800',
      'donations': '2,400', 'childcare': '9,600', 'interest': '700', 'wh-fed': '19,800', 'wh-ny': '9,100' }, deps: [{ age: '2' }, { age: '4' }, { age: '9' }] },
  { home: 'NYC', status: 'joint', year: 2025, name: 'New York City home, one earner, low pay, two small kids',
    f: { 's0-work': 'NY', 's1-work': 'none', 's0-salary': '34,000', 'childcare': '3,000', 'wh-fed': '600', 'wh-ny': '700' }, x: { 'wh-nyc': '450' },
    deps: [{ age: '1' }, { age: '5' }] },
  { home: 'Yonkers', status: 'joint', year: 2026, name: 'Yonkers home, both in New York, the job of one in Yonkers, a teenager',
    yonkers: [0], f: { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '131,000', 's1-salary': '58,000', 's1-health': '2,100', 'ord-div': '3,000', 'qual-div': '2,500',
      'wh-fed': '21,000', 'wh-ny': '8,900' }, x: { 'wh-yonkers': '1,250' }, deps: [{ age: '14' }] },
  { home: 'NJ', status: 'joint', year: 2026, name: 'New Jersey home, a Yonkers job and a New Jersey job',
    yonkers: [0], f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '142,000', 's1-salary': '61,000', 'property-tax': '11,900', 'mortgage': '9,800',
      'wh-fed': '23,500', 'wh-ny': '7,600', 'wh-nj': '900' }, x: { 'wh-yonkers': '700' }, deps: [{ age: '7' }] },
  { home: 'NYC', status: 'joint', year: 2026, name: 'New York City couple, one New Jersey job, a child aged 3 and one aged 4',
    f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '156,000', 's1-salary': '88,000', 's0-hsa': '3,500', 'childcare': '14,000', 'donations': '5,000',
      'wh-fed': '29,000', 'wh-ny': '9,400', 'wh-nj': '2,300' }, x: { 'wh-nyc': '5,600' }, deps: [{ age: '3' }, { age: '4' }] },
  { home: 'NYC', status: 'separate', year: 2026, name: 'New York City, married filing separately, a Yonkers job, kids aged 3 and 5 split automatically',
    yonkers: [1], f: { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '172,000', 's1-salary': '64,000', 'childcare': '7,000', 'interest': '1,100',
      'wh-fed': '31,000', 'wh-ny': '9,900' }, x: { 'wh-nyc': '6,100' },
    sep: { 'sp-wh-fed': '6,200', 'sp-wh-ny': '2,600', 'sp-wh-nyc': '1,500', 'sp-wh-yonkers': '160', 'share-invest': '40' }, deps: [{ age: '3' }, { age: '5' }] }
];
for (const sc of HOME_SCENARIOS) sc.name = `${sc.year} ${sc.home} ${sc.status}: ${sc.name}`;
// The input a person means at a home, from what they typed (independent of the page's parser). Automatic claimants are left out.
function intendedHomeInput(sc) {
  const typed = Object.assign({}, sc.f, sc.x || {}, sc.sep || {}), nyHome = sc.home !== 'NJ', yk = sc.yonkers || [];
  const base = JSON.parse(JSON.stringify(intendedInput(sc)));
  if (nyHome) base.home = sc.home;
  base.spouses.forEach((sp, i) => { if (yk.includes(i) && sp.workState === 'NY' && sc.home !== 'Yonkers') sp.workInYonkers = true; });
  // Which withholding boxes a person (or the household) is asked for.
  const asks = (k, people) => k === 'fed' || (k === 'ny' ? nyHome || people.some(p => p.workState === 'NY')
    : k === 'nj' ? !nyHome || people.some(p => p.workState === 'NJ') : k === 'nyc' ? sc.home === 'NYC'
    : sc.home === 'Yonkers' || people.some(p => p.workInYonkers === true));
  const keys = ['fed', 'ny', 'nj', 'nyc', 'yonkers'].filter(k => k === 'fed' || k === 'ny' || k === 'nj' || asks(k, base.spouses));
  if (sc.status === 'separate') {
    base.spouses.forEach((sp, i) => {
      const prefix = i ? 'sp-wh-' : 'wh-';
      sp.withheld = {};
      for (const k of keys) sp.withheld[k] = asks(k, [sp]) ? typedMoney(typed[prefix + k]) : null;
    });
    base.filingStatus = 'separate';
    base.allocation = {};
    for (const [id, k] of Object.entries(SHARE_IDS)) base.allocation[k] = typed[id] === undefined ? 0.5 : Number(typed[id]) / 100;
  } else {
    base.spouses[0].withheld = {}; base.spouses[1].withheld = {};
    for (const k of keys) { base.spouses[0].withheld[k] = asks(k, base.spouses) ? typedMoney(typed['wh-' + k]) : null; base.spouses[1].withheld[k] = null; }
  }
  // A New York home: the children under 6 go under 4 first (age 3), then the ones aged 4 or 5 (age 4).
  if (nyHome) {
    const ages = (sc.deps || []).map(d => Number(d.age)), u4 = ages.filter(a => a < 4).length, a45 = ages.filter(a => a === 4 || a === 5).length;
    base.dependents = Array(u4).fill(0).map(() => ({ age: 3, student: false })).concat(Array(a45).fill(0).map(() => ({ age: 4, student: false })),
      base.dependents.filter(d => d.age > 5 || d.student));
  }
  return base;
}
// The same entries filed jointly: each tax's two amounts added together, then only the boxes the joint form asks for.
function intendedHomeJointInput(sc) {
  const x = Object.assign({}, sc.x || {}), f = Object.assign({}, sc.f), sep = sc.sep || {};
  for (const k of ['fed', 'ny', 'nj', 'nyc', 'yonkers']) {
    const a = typedMoney((k === 'nyc' || k === 'yonkers' ? x : f)['wh-' + k]), b = typedMoney(sep['sp-wh-' + k]);
    const sum = a !== null || b !== null ? String((a || 0) + (b || 0)) : undefined;
    if (k === 'nyc' || k === 'yonkers') { if (sum) x['wh-' + k] = sum; } else if (sum) f['wh-' + k] = sum; else delete f['wh-' + k];
  }
  return intendedHomeInput(Object.assign({}, sc, { status: 'joint', f, x, sep: {} }));
}
// Keys a New York home shows, and never shows (only a New Jersey resident return has them).
const NJ_RESIDENT_ONLY = ['nj_coj_credit', 'nj_property_credit', 'nj_property_deduction', 'nj_uses_property_deduction', 'nj_ctc', 'nj_eitc',
  'nj_care_credit', 'nj_income_taxed_by_ny', 'ny_income_pct', 'ny_source_income'];
const NYC_KEYS = ['nyc_taxable_income', 'nyc_tax_before_credits', 'nyc_household_credit', 'nyc_base_tax', 'nyc_school_credit', 'nyc_eitc',
  'nyc_care_credit', 'nyc_elimination_credit', 'nyc_tax', 'nyc_withheld', 'nyc_balance'];
const YONKERS_KEYS = ['yonkers_surcharge', 'yonkers_earnings_tax', 'yonkers_tax', 'yonkers_withheld', 'yonkers_balance'];
const NY_RESIDENT_KEYS = ['ny_federal_agi', 'ny_deduction', 'ny_itemizes', 'ny_exemptions', 'ny_taxable_income', 'ny_tax_before_credits', 'ny_credits',
  'ny_base_tax', 'ny_tax', 'ny_withheld', 'ny_balance', 'ny_household_credit', 'ny_resident_credit', 'ny_income_taxed_by_nj', 'ny_escc', 'ny_care_credit', 'ny_eitc'];
const NJ_NONRESIDENT_KEYS = ['nj_gross_income', 'nj_exemptions', 'nj_taxable_income', 'nj_tax_before_credits', 'nj_total_tax', 'nj_withheld', 'nj_balance',
  'nj_nr_source_income', 'nj_nr_income_pct'];
const SHARE_IDS = { 'share-invest': 'investmentShareA', 'share-property': 'propertyTaxShareA', 'share-mortgage': 'mortgageShareA', 'share-donations': 'donationShareA' };
// The input a person means, built from what they typed (independent of the page's parser). Automatic claimants are left out.
function intendedStatusInput(sc) {
  // A deep copy: intendedInput shares one object per age group between scenarios.
  const base = JSON.parse(JSON.stringify(intendedInput(sc))), sep = sc.sep || {};
  if (sc.status === 'single' || sc.status === 'hoh') {
    base.spouses[1] = { workState: 'none', salary: 0, k401: 0, healthPremiums: 0, healthFsa: 0, hsa: 0, age55: false, withheld: { fed: null, ny: null, nj: null } };
    base.dcfsa.spouse = 0;
    base.spouses[0].withheld.ny = base.spouses[0].workState === 'NY' ? typedMoney(sc.f['wh-ny']) : null;
    return Object.assign(base, { filingStatus: sc.status });
  }
  const own = (i, prefix) => ({ fed: typedMoney(sc.f[prefix + 'fed'] || sep[prefix + 'fed']), nj: typedMoney(sc.f[prefix + 'nj'] || sep[prefix + 'nj']),
    ny: base.spouses[i].workState === 'NY' ? typedMoney(sc.f[prefix + 'ny'] || sep[prefix + 'ny']) : null });
  base.spouses[0].withheld = own(0, 'wh-');
  base.spouses[1].withheld = own(1, 'sp-wh-');
  base.filingStatus = 'separate';
  base.allocation = {};
  for (const [id, k] of Object.entries(SHARE_IDS)) base.allocation[k] = sep[id] === undefined ? 0.5 : Number(sep[id]) / 100;
  if (sep['childcare-return'] === '0' || sep['childcare-return'] === '1') base.allocation.childcareSpouse = Number(sep['childcare-return']);
  base.dependents.forEach((d, k) => {
    const g = GROUPS.find(x => x.has({ age: d.age, student: d.student })), c = sep['claim-' + g.id];
    if (c === '0' || c === '1') d.claimedBy = Number(c);
  });
  return base;
}
// The same entries filed jointly, from what was typed: each tax's withholding is the two people's amounts added together.
function intendedJointInput(sc) {
  const f = Object.assign({}, sc.f), sep = sc.sep || {};
  for (const k of ['fed', 'ny', 'nj']) {
    const a = typedMoney(f['wh-' + k]), b = typedMoney(sep['sp-wh-' + k]);
    if (a !== null || b !== null) f['wh-' + k] = String((a || 0) + (b || 0)); else delete f['wh-' + k];
  }
  return intendedInput(Object.assign({}, sc, { f }));
}
// Lowest household total over every split of the automatic dependents (all three for more than six), straight from the engine.
function cheapestSplit(input) {
  const auto = input.dependents.map((d, k) => ('claimedBy' in d ? -1 : k)).filter(k => k >= 0);
  const run = claims => { const c = JSON.parse(JSON.stringify(input)); auto.forEach((k, j) => { if (claims) c.dependents[k].claimedBy = claims[j]; }); return Engine.computeTaxes(c).values.total_tax; };
  const options = [null];
  if (auto.length > 6) options.push(auto.map(() => 0), auto.map(() => 1));
  else for (let m = 0; m < (1 << auto.length); m++) options.push(auto.map((k, j) => (m >> j) & 1));
  return { auto, best: Math.min(...options.map(run)), tried: options.length - 1 };
}
const READ_RETURNS = `JSON.stringify((() => { const o = {}, copies = [];
  document.querySelectorAll('[data-return]').forEach(e => { const k = e.getAttribute('data-return') + ':' + (e.getAttribute('data-rkey') || e.getAttribute('data-rcopy'));
    if (e.hasAttribute('data-rkey')) { o[k] = o[k] ? o[k].concat(e.textContent) : [e.textContent]; } else copies.push([k, e.textContent]); });
  const j = document.querySelector('[data-joint=total]'), d = document.querySelector('[data-joint=diff]');
  return { cells: o, copies, joint: j ? j.textContent : null, jointDiff: d ? d.getAttribute('data-joint-diff') : null,
    split: document.getElementById('band').getAttribute('data-split'), note: document.getElementById('split-note').textContent,
    spouseShown: !!document.getElementById('jobs-p1').getClientRects().length,
    resultsText: [...document.querySelectorAll('#band, .cat-result, #res-full, #all-numbers')].map(e => e.textContent).join(' ') }; })())`;

// ---------------------------------------------------------------- reference implementation (one batch)
function runReference(inputs) {
  const r = spawnSync('python3', [path.join(ROOT, 'tests', 'reference', 'ref.py')], { input: JSON.stringify(inputs), encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error('ref.py failed: ' + r.stderr);
  return JSON.parse(r.stdout);
}

// ---------------------------------------------------------------- DevTools protocol over a pipe
function cdpSession(chromePath) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'taxcalc-e2e-'));
  const proc = spawn(chromePath, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', ...CHROME_CI_FLAGS,
    '--remote-debugging-pipe', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const out = proc.stdio[3], inp = proc.stdio[4];
  let seq = 0, buf = '';
  const pending = new Map(), listeners = [];
  inp.on('data', d => {
    buf += d.toString('utf8');
    let i;
    while ((i = buf.indexOf('\0')) >= 0) {
      const msg = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id); pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
      } else if (msg.method) listeners.forEach(fn => fn(msg));
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject });
    out.write(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }) + '\0');
  });
  const close = () => { try { proc.kill(); } catch (e) {} try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {} };
  return { send, close, on: fn => listeners.push(fn) };
}

// Reads the whole page. Keys are counted over the full DOM (hidden tabs included); visible lists the keys on screen on the current tab.
const RESULT_AREAS = '#band, .cat-result, #res-full, #all-numbers, #res-notes';
const READ_DOM = `JSON.stringify((() => {
  const visible = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
  const areas = '${RESULT_AREAS}';
  const o = { status: document.getElementById('band').getAttribute('data-status'), keys: {}, counts: {}, visible: [], donation: {},
    lines: {}, sameAs: {}, copies: [], warnings: [], hasBalance: !!document.getElementById('card-balance'),
    text: [...document.querySelectorAll('.cat-result, #res-full, #all-numbers, #res-notes')].map(e => e.textContent).join('\\n'),
    sum: (document.querySelector('[data-sum=total_tax]') || {}).textContent,
    defaultOpen: [...document.querySelectorAll('details[data-open-key][open]')].map(d => d.getAttribute('data-open-key')) };
  document.querySelectorAll('[data-key]').forEach(e => {
    const k = e.getAttribute('data-key'); o.counts[k] = (o.counts[k] || 0) + 1; o.keys[k] = e.textContent;
    if (visible(e)) o.visible.push(k);
  });
  document.querySelectorAll('[data-donation]').forEach(e => { o.donation[e.getAttribute('data-donation')] = e.textContent; });
  ['fed', 'payroll', 'ny', 'nyc', 'yonkers', 'nj'].forEach(r => { o.lines[r] = {};
    document.querySelectorAll('#row-' + r + ' [data-line]').forEach(e => { o.lines[r][e.getAttribute('data-line')] = e.textContent; }); });
  document.querySelectorAll('[data-same-as]').forEach(e => { const k = e.getAttribute('data-same-as'); o.copies.push([k, e.textContent]);
    if (!e.closest('#card-all')) o.sameAs[k] = e.textContent; });
  o.outside = [...document.querySelectorAll('[data-key], [data-same-as]')].filter(e => !e.closest(areas)).map(e => e.outerHTML.slice(0, 80));
  document.querySelectorAll('#checks li[data-source=engine]').forEach(e => o.warnings.push(e.textContent));
  o.pageKinds = [...document.querySelectorAll('#checks li[data-source=page]')].map(e => e.getAttribute('data-kind'));
  const line = document.getElementById('donation-line'); o.donationLine = line ? line.textContent : null;
  const hl = document.getElementById('hsa-line'), hw = document.getElementById('hsa-why');
  o.hsa = { line: hl ? hl.textContent : null, why: hw ? hw.textContent : null, by: {} };
  document.querySelectorAll('[data-hsa]').forEach(e => { o.hsa.by[e.getAttribute('data-hsa')] = e.textContent; });
  const rate = document.getElementById('donation-rate'); o.donationRate = rate ? rate.textContent : null;
  o.donationBands = [...document.querySelectorAll('#donation-bands li')].map(e => e.textContent);
  const range = document.getElementById('donations-range');
  o.slider = { value: range.value, max: range.max, step: range.step, valuetext: range.getAttribute('aria-valuetext'), box: document.getElementById('donations').value };
  const ny = document.getElementById('method-ny'); o.nyMethod = ny ? ny.textContent : null;
  const nj = document.getElementById('method-nj'); o.njMethod = nj ? nj.textContent : null;
  const ln = document.getElementById('law-note'); o.lawNote = ln ? ln.textContent : '';
  o.balanceRows = [...document.querySelectorAll('#card-balance [data-jurisdiction]')].map(e => e.getAttribute('data-jurisdiction'));
  o.taxRows = [...document.querySelectorAll('#card-breakdown .tax-row')].map(e => e.id);
  return o;
})())`;

const TAB_ORDER = ['about', 'income', 'family', 'expenses', 'paid', 'full', 'next'];
async function openPage(s) {
  const { targetId } = await s.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await s.send('Target.attachToTarget', { targetId, flatten: true });
  const call = (m, p) => s.send(m, p, sessionId);
  const problems = [], requests = [];
  s.on(msg => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Runtime.exceptionThrown') problems.push('exception: ' + JSON.stringify(msg.params.exceptionDetails).slice(0, 300));
    if (msg.method === 'Runtime.consoleAPICalled' && (msg.params.type === 'error' || msg.params.type === 'assert')) {
      problems.push('console.' + msg.params.type + ': ' + msg.params.args.map(a => a.value || a.description).join(' '));
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') problems.push('log: ' + msg.params.entry.text);
    if (msg.method === 'Network.requestWillBeSent') requests.push(msg.params.request.url);
    if (msg.method === 'Network.webSocketCreated') requests.push(msg.params.url);
  });
  await call('Runtime.enable'); await call('Log.enable'); await call('Network.enable'); await call('Page.enable');
  await call('Emulation.setFocusEmulationEnabled', { enabled: true });
  const evalJs = async expr => {
    const r = await call('Runtime.evaluate', { expression: expr, returnByValue: true });
    if (r.exceptionDetails) throw new Error('page eval failed: ' + JSON.stringify(r.exceptionDetails).slice(0, 300));
    return r.result.value;
  };
  async function navigate() {
    await call('Page.navigate', { url: PAGE_URL });
    for (let i = 0; i < 200; i++) {
      if ((await evalJs("document.readyState + ':' + !!document.getElementById('card-income')")) === 'complete:true') return;
      await new Promise(r => setTimeout(r, 25));
    }
    throw new Error('page did not finish loading');
  }
  // A fresh page: anything saved by an earlier scenario is wiped first. keep: reload with what is saved.
  async function load(opts = {}) {
    await navigate();
    if (opts.keep) return;
    if (await evalJs('localStorage.length')) { await evalJs('localStorage.clear(), true'); await navigate(); }
  }
  // Click the element's tab if its category is hidden, then the summary of any closed <details> around it, as a user would.
  const reveal = id => evalJs(`(() => { const e = document.getElementById(${JSON.stringify(id)});
    const panel = e.closest('[role=tabpanel]');
    if (panel && panel.hidden) document.getElementById(panel.getAttribute('aria-labelledby')).click();
    for (let d = e.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) if (!d.open) d.querySelector('summary').click();
    return true; })()`);
  async function focusSelect(id) {
    await reveal(id);
    const ok = await evalJs(`(() => { const e = document.getElementById(${JSON.stringify(id)}); e.focus(); e.select();
      return document.activeElement === e; })()`);
    assert.ok(ok, `could not focus ${id}`);
  }
  async function type(id, text) { await focusSelect(id); await call('Input.insertText', { text }); }
  async function clearField(id) {
    await focusSelect(id);
    if (!(await evalJs(`document.getElementById(${JSON.stringify(id)}).value`))) return;
    await call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
    await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
  }
  async function choose(id, value) {
    await reveal(id);
    await evalJs(`(() => { const e = document.getElementById(${JSON.stringify(id)}); e.focus(); e.value = ${JSON.stringify(value)};
      e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  }
  // Pick a tax year in the header menu, as a user would.
  async function chooseYear(y) {
    await evalJs(`(() => { const e = document.getElementById('year'); e.focus(); e.value = ${JSON.stringify(String(y))};
      e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  }
  // The header menu, then "Clear <year> data", then the dialog's red button.
  async function clearViaMenu(confirm = true) {
    await click('#more-btn'); await click('#menu-clear');
    assert.ok(await evalJs("document.getElementById('clear-dialog').open"), 'dialog opened');
    await click(confirm ? '#clear-confirm' : '#clear-cancel');
  }
  // Tick a checkbox with a real click, as a user would.
  async function tick(id) {
    await reveal(id);
    await evalJs(`(() => { const e = document.getElementById(${JSON.stringify(id)}); if (!e.checked) e.click(); return true; })()`);
  }
  const click = selector => evalJs(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.click(); return true; })()`);
  // Open the "Check your entries" list from the pill in the band, as a user would.
  const openChecks = () => evalJs(`(() => { const p = document.getElementById('check-pill');
    if (p.getAttribute('aria-expanded') === 'false') p.click(); return !document.getElementById('checks-drop').hidden; })()`);
  const blur = () => evalJs('document.activeElement && document.activeElement.blur(), true');
  async function fill(sc) {
    await chooseYear(sc.year);
    for (const [id, v] of Object.entries(sc.f)) if (SELECT_IDS.has(id)) await choose(id, v);
    for (const id of MONEY_IDS) if (sc.f[id] !== undefined) await type(id, sc.f[id]);
    for (const id of CHECK_IDS) if (sc.f[id] === true) await tick(id);
    if (sc.f['hsa-coverage']) await choose('hsa-coverage', sc.f['hsa-coverage']);
    const counts = groupCounts(sc.deps);
    for (const id of COUNT_IDS) if (counts[id]) await type(id, String(counts[id]));
    await blur();
    await openAll();
  }
  // Open every collapsed results section, as a user would, so each number is on screen.
  async function openAll() {
    // The result folds of the plan (#nx-adds) hold no boxes; opened here they would be remembered as open (spec 26 DB8).
    await evalJs("document.querySelectorAll('details[data-open-key]:not([open]) > summary').forEach(s => { if (!s.closest('#nx-adds')) s.click(); }), true");
  }
  // Each tab shows its own results: visit every tab, then go back to the one the user was on.
  // A key counts as hidden only if no tab shows it on screen.
  const read = async () => {
    const was = await evalJs("document.querySelector('[role=tab][aria-selected=true]').id");
    let a = null; const seen = new Set();
    for (const t of TAB_ORDER) {
      await evalJs(`document.getElementById('tab-${t}').click(), true`);
      const d = JSON.parse(await evalJs(READ_DOM));
      if (!a) a = d;
      d.visible.forEach(k => seen.add(k));
    }
    await evalJs(`document.getElementById(${JSON.stringify(was)}).click(), true`);
    a.hidden = Object.keys(a.counts).filter(k => !seen.has(k));
    return a;
  };
  const pageInput = async () => JSON.parse(await evalJs('JSON.stringify(TaxUI.gatherInput())'));
  const plainWarnings = async ws => JSON.parse(await evalJs(`JSON.stringify(${JSON.stringify(ws)}.map(TaxUI.plainWarning).filter(Boolean))`));
  const settle = () => new Promise(r => setTimeout(r, 150));   // toggle events and saves are queued tasks
  const formState = () => evalJs(`JSON.stringify({
    fields: Object.fromEntries([...document.querySelectorAll('#inputs input[type=text], #inputs select')].map(e => [e.id, e.value])),
    year: document.getElementById('year').value,
    open: [...document.querySelectorAll('details')].filter(d => d.open).map(d => d.id || d.getAttribute('data-open-key')) })`).then(JSON.parse);
  return { call, evalJs, load, fill, openAll, read, type, clearField, click, openChecks, blur, pageInput, plainWarnings, settle, formState, problems, requests,
    chooseYear, clearViaMenu, reveal, tick, choose };
}

// ---------------------------------------------------------------- checks
// Every engine warning shows in "Check your entries" in plain words, unless a page check of the same kind already says it.
async function checkEngineWarnings(page, dom, warnings) {
  const metas = JSON.parse(await page.evalJs(`JSON.stringify(${JSON.stringify(warnings)}.map(w => ({ plain: TaxUI.plainWarning(w), kind: TaxUI.warningMeta(w).kind })))`));
  for (const m of metas) {
    if (m.plain === null) continue;
    assert.ok(dom.warnings.includes(m.plain) || dom.pageKinds.includes(m.kind), 'engine warning not shown: ' + m.plain);
  }
  for (const t of dom.warnings) assert.ok(metas.some(m => m.plain === t), 'unexpected engine item: ' + t);
}
let passed = 0, failed = 0;
const disagreements = [];
// E2E_ONLY=<substring> runs only the tests whose name contains it.
const ONLY = process.env.E2E_ONLY || '';
async function test(name, fn) {
  if (ONLY && !name.includes(ONLY)) return;
  try { await fn(); passed++; console.log(`  ok   ${name}`); }
  catch (e) { failed++; console.log(`  FAIL ${name}\n       ${String(e && e.stack || e).split('\n').slice(0, 5).join('\n       ')}`); }
}

// Every contract key on screen exactly once and visible, matching engine and reference after formatting.
function dollars(t) { const m = /^(-?)\$([\d,]+)$/.exec(t); assert.ok(m, 'not a dollar amount: ' + t); return (m[1] ? -1 : 1) * Number(m[2].replace(/,/g, '')); }
function checkShown(dom, input, eng, ref, label) {
  assert.strictEqual(dom.status, 'ok', `${label}: results did not render`);
  const showNy = input.spouses.some(s => s.workState === 'NY');
  for (const key of ALL_KEYS) {
    assert.ok(key in eng, `${label}: engine has no ${key}`);
    if (ref) {
      assert.ok(key in ref, `${label}: reference has no ${key}`);
      if (!sameValue(key, eng[key], ref[key])) disagreements.push(`${label}: ${key} engine ${eng[key]} reference ${ref[key]}`);
    }
    assert.strictEqual(dom.counts[key], 1, `${label}: ${key} shown ${dom.counts[key]} times`);
    assert.ok(!dom.hidden.includes(key), `${label}: ${key} is in the DOM but not visible`);
    assert.strictEqual(dom.keys[key], expectedText(key, eng[key], eng), `${label}: ${key} page "${dom.keys[key]}" vs engine ${eng[key]}`);
    if (ref) assert.strictEqual(dom.keys[key], expectedText(key, ref[key], ref), `${label}: ${key} page "${dom.keys[key]}" vs reference ${ref[key]}`);
  }
  // "Where the tax goes": four rows add up to the total; each row's lines add up to the row.
  assert.strictEqual(eng.fed_total_tax + eng.payroll_total + eng.ny_tax + eng.nj_total_tax, eng.total_tax, `${label}: four rows vs total`);
  assert.strictEqual(dom.sum, money(eng.total_tax), `${label}: total row`);
  const sum = o => Object.entries(o).reduce((t, [k, x]) => t + (k === 'ny_income_pct' ? 0 : dollars(x)), 0);
  assert.strictEqual(sum(dom.lines.fed), eng.fed_total_tax, `${label}: federal lines ${JSON.stringify(dom.lines.fed)}`);
  assert.strictEqual(sum(dom.lines.payroll), eng.payroll_total, `${label}: payroll lines`);
  assert.strictEqual(sum(dom.lines.nj), eng.nj_total_tax, `${label}: New Jersey lines`);
  for (const r of ['fed', 'payroll', 'nj', 'ny']) for (const [k, x] of Object.entries(dom.lines[r])) assert.ok(x !== '$0' || k === 'ny_income_pct', `${label}: zero line ${k}`);
  assert.strictEqual(dom.lines.payroll.ss || '$0', money(eng.ss_a + eng.ss_b), `${label}: Social Security line`);
  assert.strictEqual(dom.lines.payroll.nj_payroll || '$0', money(['nj_ui', 'nj_tdi', 'nj_fli'].reduce((t, k) => t + eng[k + '_a'] + eng[k + '_b'], 0)), `${label}: NJ payroll line`);
  if (showNy) assert.strictEqual(dom.lines.ny.ny_income_pct, expectedText('ny_income_pct', eng.ny_income_pct), `${label}: NY share line`);
  assert.strictEqual(dom.sameAs.investment_income, money(eng.investment_income), `${label}: NJ investment cell`);
  for (const [k, t] of dom.copies) {
    assert.strictEqual(t, dom.keys[k], `${label}: copy of ${k} "${t}" differs from the original "${dom.keys[k]}"`);
    assert.strictEqual(t, expectedText(k, eng[k], eng), `${label}: copy of ${k} vs engine`);
  }
  assert.strictEqual(dom.nyMethod, showNy ? 'Figured on all your income, then cut to the share earned in New York.'
    : 'Neither of you works in New York, so there is no New York tax.', `${label}: NY sentence`);
  const njNoTax = eng.nj_gross_income > 0 && eng.nj_gross_income <= 20000;
  if (njNoTax) assert.strictEqual(eng.nj_tax_before_credits, 0, `${label}: no New Jersey tax at or below $20,000`);
  assert.strictEqual(dom.njMethod, njNoTax ? NJ_NO_TAX_LINE
    : 'New Jersey taxes all your income, with a credit for New York tax on income both states tax.', `${label}: New Jersey sentence`);
  // The balances card also shows when only the extra Social Security credit is there.
  const anyWithholding = input.spouses.some(s => Object.values(s.withheld).some(x => x !== null)) || eng.fed_excess_ss_credit > 0;
  assert.strictEqual(dom.hasBalance, anyWithholding, `${label}: "At tax time" balances shown only with withholding`);
  assert.deepStrictEqual(dom.outside, [], `${label}: values outside the band and result areas`);
  assert.ok(!/provisional/i.test(dom.text), `${label}: no provisional note`);
  assert.ok(!dom.text.includes('Saved in this browser only.'), `${label}: no saved note (the footer says it)`);
}

function exactMoney(n) {
  const whole = Math.floor(Math.abs(n)), cents = Math.round((Math.abs(n) - whole) * 100);
  return (n < 0 ? '-$' : '$') + whole.toLocaleString('en-US') + (cents ? '.' + String(cents).padStart(2, '0') : '');
}
// The donations box: what the amount saves, its real cost and the per-$100 figure, all from the engine with only donations changed.
function checkDonations(dom, input, eng, engNoDon, refNoDon, label) {
  const tax = d => Engine.computeTaxes(Object.assign(JSON.parse(JSON.stringify(input)), { donations: d })).values.total_tax;
  const x = Math.max(0, input.donations);
  assert.strictEqual(dom.slider.valuetext, money(x), `${label}: slider value text`);
  assert.ok(Number(dom.slider.max) >= Math.max(10000, x), `${label}: slider max ${dom.slider.max}`);
  assert.ok(dom.donationBands.length >= 1 && dom.donationBands.length <= 3, `${label}: ${dom.donationBands.length} bands`);
  const more = Math.round((tax(x) - tax(x + 1000)) / 10);
  if (more > 0) assert.ok(new RegExp('about \\' + money(more) + '\\.').test(dom.donationRate), `${label}: per $100 "${dom.donationRate}" vs ${more}`);
  if (!(x > 0)) {
    assert.strictEqual(dom.donationLine, 'Enter an amount or move the slider to see the tax saved.', `${label}: no donations`);
    assert.deepStrictEqual(dom.donation, {}, `${label}: no tax-by-tax table without donations`);
    return;
  }
  const s = eng.donation_savings;
  assert.strictEqual(Math.round(tax(0) - tax(x)), s, `${label}: total_tax(0) - total_tax(X) vs donation_savings`);
  const parts = { fed: engNoDon.fed_total_tax - eng.fed_total_tax, ny: engNoDon.ny_tax - eng.ny_tax, nyc: engNoDon.nyc_tax - eng.nyc_tax,
    yonkers: engNoDon.yonkers_tax - eng.yonkers_tax, nj: engNoDon.nj_total_tax - eng.nj_total_tax };
  assert.strictEqual(parts.fed + parts.ny + parts.nyc + parts.yonkers + parts.nj, s, `${label}: breakdown does not add up to donation_savings`);
  if (refNoDon) {
    const refParts = { fed: refNoDon.fed_total_tax, ny: refNoDon.ny_tax, nj: refNoDon.nj_total_tax };
    for (const [k, rk] of [['fed', 'fed_total_tax'], ['ny', 'ny_tax'], ['nj', 'nj_total_tax']]) {
      if (refParts[k] !== engNoDon[rk]) disagreements.push(`${label} (donations 0): ${rk} engine ${engNoDon[rk]} reference ${refParts[k]}`);
    }
  }
  // One row per income tax the household has: New York for a New York home or job, the city and Yonkers where they apply.
  const home = input.home || 'NJ', works = st => input.spouses.some(sp => sp.workState === st);
  const has = { fed: true, ny: home !== 'NJ' || works('NY'), nyc: home === 'NYC', yonkers: home === 'Yonkers' || input.spouses.some(sp => sp.workInYonkers === true),
    nj: home === 'NJ' || works('NJ') };
  if (Object.values(parts).some(p => Math.round(p) !== 0)) {
    for (const k of ['fed', 'ny', 'nyc', 'yonkers', 'nj']) {
      if (!has[k]) { assert.ok(!(k in dom.donation)); assert.strictEqual(parts[k], 0); continue; }
      assert.strictEqual(dom.donation[k], changeText(parts[k]), `${label}: donation effect ${k}`);
    }
    assert.strictEqual(dom.donation.total, changeText(s), `${label}: donation total`);
  }
  const give = 'Giving ' + exactMoney(x);
  if (s > 0) assert.strictEqual(dom.donationLine, `${give} saves ${money(s)} in tax. Real cost to you: ${exactMoney(x - s)}.`, `${label}: donation sentence`);
  else if (s < 0) assert.strictEqual(dom.donationLine, `${give} raises your tax by ${money(-s)}. Real cost to you: ${exactMoney(x - s)}.`, `${label}: donation sentence`);
  else assert.ok(dom.donationLine.startsWith(`${give} does not change your tax this year`) && dom.donationLine.endsWith(`Real cost to you: the full ${exactMoney(x)}.`), `${label}: ${dom.donationLine}`);
}

// The HSA part of the Expenses card: the saving is total_tax with both HSA amounts at 0 minus total_tax as entered, from the engine.
// Health FSA lowers federal wages (and New York wages for a New York job) and leaves New Jersey wages as they were.
function checkHealthFsa(input, eng, label) {
  const c = JSON.parse(JSON.stringify(input)); c.spouses.forEach(sp => { sp.healthFsa = 0; });
  const no = Engine.computeTaxes(c).values;
  assert.ok(eng.health_fsa_total > 0, `${label}: health FSA counted`);
  assert.ok(eng.fed_total_tax < no.fed_total_tax, `${label}: health FSA lowers federal tax`);
  assert.deepStrictEqual([eng.nj_wages_a, eng.nj_wages_b], [no.nj_wages_a, no.nj_wages_b], `${label}: New Jersey wages unchanged`);
  input.spouses.forEach((sp, i) => {
    const k = i ? '_b' : '_a';
    if (sp.workState === 'NY' && eng['health_fsa' + k] > 0) assert.ok(eng['ny_source_wages' + k] < no['ny_source_wages' + k], `${label}: New York wages lowered`);
  });
}
function withoutHsa(input) { const c = JSON.parse(JSON.stringify(input)); c.spouses.forEach(sp => { sp.hsa = 0; }); return c; }
function checkHsa(dom, input, eng, label) {
  if (!input.spouses.some(sp => sp.hsa > 0)) { assert.strictEqual(dom.hsa.line, null, `${label}: no HSA part without HSA`); return null; }
  const no = Engine.computeTaxes(withoutHsa(input)).values;
  const saved = Math.round(no.total_tax - eng.total_tax);
  const d = keys => Math.round(keys.reduce((t, k) => t + no[k] - eng[k], 0));
  const names = [['federal tax', ['fed_total_tax']], ['Social Security', ['ss_a', 'ss_b']], ['Medicare', ['medicare_a', 'medicare_b']], ['New York', ['ny_tax']]]
    .filter(x => d(x[1]) > 0).map(x => x[0]);
  const list = names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  const head = saved > 0 ? `saves ${money(saved)} in tax.` : saved < 0 ? `raises your tax by ${money(-saved)}.` : 'does not change your tax.';
  assert.strictEqual(dom.hsa.line, `Your HSA of ${money(eng.hsa_total)} ${head}`, `${label}: HSA sentence`);
  assert.strictEqual(dom.hsa.why, 'New Jersey gives no tax break for HSA money' + (names.length ? ', so this saving comes from ' + list : '') + '.', `${label}: HSA why`);
  assert.strictEqual(dom.hsa.why.includes('New York'), d(['ny_tax']) > 0, `${label}: New York named only when its tax changes`);
  if (saved !== 0) {
    assert.strictEqual(dom.hsa.by.total, changeText(saved), `${label}: HSA by-tax total`);
    assert.strictEqual(dom.hsa.by.fed, changeText(no.fed_total_tax - eng.fed_total_tax), `${label}: HSA federal`);
    assert.strictEqual(dom.hsa.by.nj, changeText(no.nj_total_tax - eng.nj_total_tax), `${label}: HSA New Jersey`);
  }
  return { saved, no };
}

(async () => {
  console.log('Static checks');
  await test('built file references no http:// or https:// resources; the only URLs are the source link and the build commit link a person clicks', () => {
    const urls = html.match(/https?:\/\/[^\s"'<>)]*/gi) || [];
    assert.deepStrictEqual(urls, [SOURCE_URL, COMMIT_URL], 'URLs in the built page: ' + urls.join(', '));
    assert.ok(html.includes('<a href="' + SOURCE_URL + '" id="source-link">'), 'only as a plain link');
    assert.strictEqual(COMMIT_URL_BASE + FIXED_BUILD_SHA, COMMIT_URL);
    assert.ok(COMMIT_URL_SHAPE.test(COMMIT_URL), 'commit link shape');
    assert.strictEqual(html.split(COMMIT_URL).length, 2, 'the commit URL appears once');
    assert.ok(html.includes('<a href="' + COMMIT_URL + '" id="build-commit">a1b2c3d</a>'), 'commit URL only as a plain link');
    assert.strictEqual((html.match(/<link\b/gi) || []).length, 1, 'one link tag: the inline icon');
    assert.ok(INLINE_ICON.test(html), 'the icon is an inline data URI');
    assert.ok(!/<link\b|<img\b|<iframe\b|\ssrc\s*=|@import|url\(/i.test(html.replace(INLINE_ICON, '')), 'external resource tag');
    assert.ok(!html.includes('—'), 'em dash in the built page');
  });

  await test('Chrome gets --no-sandbox only when CI is set or when running as root', () => {
    const src = fs.readFileSync(__filename, 'utf8').match(/const CHROME_CI_FLAGS = (.*);/)[1];
    const flags = proc => new Function('process', 'return ' + src)(proc);
    assert.deepStrictEqual(flags({ env: { CI: 'true' }, getuid: () => 501 }), ['--no-sandbox']);
    assert.deepStrictEqual(flags({ env: {}, getuid: () => 0 }), ['--no-sandbox']);
    assert.deepStrictEqual(flags({ env: {}, getuid: () => 501 }), []);
    assert.deepStrictEqual(flags({ env: {} }), [], 'no getuid (Windows)');
  });

  // Reference outputs for every scenario, with and without donations, in one batch.
  const inputs = SCENARIOS.map(intendedInput);
  const refAll = runReference(inputs.concat(inputs.map(withoutDonations)));
  const ref = refAll.slice(0, inputs.length), refNoDon = refAll.slice(inputs.length);

  const s = cdpSession(CHROME);
  const killer = setTimeout(() => { console.log('FAIL timed out'); s.close(); process.exit(1); }, 15 * 60 * 1000);
  try {
    await s.send('Browser.getVersion');
    const page = await openPage(s);
    await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

    console.log(`Scenarios (${SCENARIOS.length}: ${BASE.length} per year)`);
    for (let i = 0; i < SCENARIOS.length; i++) {
      const sc = SCENARIOS[i], input = inputs[i];
      await test(sc.name, async () => {
        const before = page.problems.length;
        await page.load();
        await page.fill(sc);
        assert.deepStrictEqual(await page.pageInput(), input, 'typed values did not reach the engine as intended');
        const dom = await page.read();
        const res = Engine.computeTaxes(input), eng = res.values;
        assert.deepStrictEqual(Engine.computeTaxes(trueAgesInput(sc)).values, eng, 'the age group gives a different result than the real ages');
        checkShown(dom, input, eng, ref[i].values, sc.name);
        checkDonations(dom, input, eng, Engine.computeTaxes(withoutDonations(input)).values, refNoDon[i].values, sc.name);
        const hsa = checkHsa(dom, input, eng, sc.name);
        if (sc.hsa) {
          assert.ok(hsa.saved > 0, `${sc.name}: HSA saves tax`);
          assert.strictEqual(Math.round(hsa.no.ny_tax) !== Math.round(eng.ny_tax), sc.hsa === 'NY worker', `${sc.name}: New York tax changes only for a New York worker`);
        }
        if (sc.fsa) checkHealthFsa(input, eng, sc.name);
        await checkEngineWarnings(page, dom, res.warnings);
        assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
      });
    }

    console.log(`Filing statuses (${STATUS_SCENARIOS.length} households)`);
    const statusLayoutDone = new Set();
    for (const sc of STATUS_SCENARIOS) {
      await test(sc.name, async () => {
        const before = page.problems.length;
        await page.load();
        await page.fill(sc);
        await page.click('#fs-' + sc.status);
        for (const [id, v] of Object.entries(sc.sep || {})) {
          if (/^claim-|^childcare-return$/.test(id)) await page.choose(id, v); else await page.type(id, v);
        }
        await page.blur();
        let split = '';
        for (let i = 0; i < 100 && (split = await page.evalJs("document.getElementById('band').getAttribute('data-split')")) !== 'done'; i++) await page.settle();
        assert.strictEqual(split, 'done', 'automatic split finished');
        await page.openAll();
        const sent = await page.pageInput(), intended = intendedStatusInput(sc);
        const sentWithoutAuto = JSON.parse(JSON.stringify(sent));
        sentWithoutAuto.dependents.forEach((d, k) => { if (!('claimedBy' in intended.dependents[k])) delete d.claimedBy; });
        assert.deepStrictEqual(sentWithoutAuto, intended, 'typed values did not reach the engine as intended: page ' + JSON.stringify(sentWithoutAuto) + ' intended ' + JSON.stringify(intended));
        const res = Engine.computeTaxes(sent), eng = res.values;
        if (sc.status === 'separate') {
          const c = cheapestSplit(intended);
          assert.ok(sent.dependents.every(d => d.claimedBy === 0 || d.claimedBy === 1), 'every dependent has a claimant');
          assert.strictEqual(eng.total_tax, c.best, `automatic split: page total ${eng.total_tax}, cheapest of ${c.tried} splits ${c.best}`);
        }
        const ref = runReference([sent])[0].values;
        const dom = await page.read();
        const r = JSON.parse(await page.evalJs(READ_RETURNS));
        const one = sc.status !== 'separate';
        const keys = one ? ALL_KEYS.filter(k => !/_b$/.test(k) && k !== 'hsa_a' && k !== 'health_fsa_a') : ALL_KEYS.filter(k => k !== 'ny_income_pct');
        for (const key of keys) {
          assert.strictEqual(dom.counts[key], 1, `${key} shown ${dom.counts[key]} times`);
          assert.ok(!dom.hidden.includes(key), `${key} is in the DOM but not visible`);
          assert.strictEqual(dom.keys[key], expectedText(key, eng[key], eng, !one), `${key} page "${dom.keys[key]}" vs engine ${eng[key]}`);
          assert.ok(sameValue(key, eng[key], ref[key]), `${key}: engine ${eng[key]}, reference ${ref[key]}`);
        }
        for (const key of ALL_KEYS.filter(k => !keys.includes(k))) assert.ok(!(key in dom.counts), key + ' not shown for this status');
        for (const [k, t] of dom.copies) assert.strictEqual(t, dom.keys[k], `copy of ${k}`);
        assert.strictEqual(dom.sum, money(eng.total_tax), 'total row');
        assert.deepStrictEqual(dom.outside, [], 'values outside the band and result areas');
        if (sc.status === 'separate') {
          const anyNy = sent.spouses.some(s => s.workState === 'NY'), hasWh = sent.spouses.some(s => Object.values(s.withheld).some(x => x !== null));
          const rkeys = ['fed_total_tax', 'nj_total_tax', 'payroll_total', 'total_tax'].concat(anyNy ? ['ny_tax', 'ny_income_pct'] : [],
            hasWh ? ['fed_balance', 'nj_balance'] : [], hasWh && anyNy ? ['ny_balance'] : []);
          for (const i of [0, 1]) for (const k of rkeys) {
            if (/^ny_/.test(k) && sent.spouses[i].workState !== 'NY') { assert.ok(!((i + ':' + k) in r.cells), `return ${i} ${k}: no New York return`); continue; }
            const v = res.returns[i].values[k], want = v === null ? 'n/a' : expectedText(k, v, res.returns[i].values, true);
            assert.deepStrictEqual(r.cells[i + ':' + k], [want], `return ${i} ${k}: page ${JSON.stringify(r.cells[i + ':' + k])}, engine ${v}`);
          }
          for (const [k, t] of r.copies) assert.strictEqual(t, r.cells[k][0], 'per-return copy ' + k);
          const joint = Engine.computeTaxes(intendedJointInput(sc)).values.total_tax;
          assert.strictEqual(r.joint, money(joint), 'filing jointly instead: total');
          assert.strictEqual(Number(r.jointDiff), Math.round(joint) - Math.round(eng.total_tax), 'filing jointly instead: difference');
          if (sent.dependents.length) assert.ok(/^You claim .*\. Your spouse claims .*\./.test(r.note), r.note);
          if (sent.dependents.length > 6) assert.ok(/only three splits are tried/.test(r.note), r.note);
        } else {
          assert.deepStrictEqual([r.cells, r.joint], [{}, null], 'no per-return numbers for one person');
          assert.strictEqual(r.spouseShown, false, 'second person hidden');
          assert.ok(!/spouse|both of you|neither of you/i.test(r.resultsText), 'results speak to one person: ' + (r.resultsText.match(/.{50}(spouse|both of you|neither of you).{20}/i) || [''])[0]);
        }
        await checkEngineWarnings(page, dom, res.warnings);
        // Layout, once per status: every tab fits at 1280 and at 390 wide.
        if (!statusLayoutDone.has(sc.status)) {
          statusLayoutDone.add(sc.status);
          try {
            for (const [W, H, mobile] of [[1280, 900, false], [390, 844, true]]) {
              await page.call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile });
              for (const t of TAB_ORDER) {
                await page.click('#tab-' + t);
                const m = JSON.parse(await page.evalJs(`JSON.stringify({ W: innerWidth, sw: document.documentElement.scrollWidth,
                  bad: [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 0.5; }).slice(0, 5).map(e => e.id || e.tagName) })`));
                assert.ok(m.W === W && m.sw <= W && !m.bad.length, `${W}px tab ${t}: ${JSON.stringify(m)}`);
              }
            }
          } finally { await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
        }
        assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
      });
    }
    console.log(`New York homes (${HOME_SCENARIOS.length} households)`);
    for (const sc of HOME_SCENARIOS) {
      await test(sc.name, async () => {
        const before = page.problems.length;
        await page.load();
        // The home is saved per year: pick the year first.
        await page.chooseYear(sc.year);
        await page.click('#home-' + sc.home);
        await page.fill(sc);
        if (sc.home !== 'NJ') {
          const a45 = (sc.deps || []).filter(d => Number(d.age) === 4 || Number(d.age) === 5).length;
          if (a45) await page.type('dep-4-5', String(a45));
        }
        for (const i of sc.yonkers || []) await page.tick('s' + i + '-yonkers');
        if (sc.status !== 'joint') await page.click('#fs-' + sc.status);
        for (const [id, v] of Object.entries(Object.assign({}, sc.x || {}, sc.sep || {}))) await page.type(id, v);
        await page.blur();
        let split = '';
        for (let i = 0; i < 100 && (split = await page.evalJs("document.getElementById('band').getAttribute('data-split')")) !== 'done'; i++) await page.settle();
        assert.strictEqual(split, 'done', 'automatic split finished');
        await page.openAll();
        const sent = await page.pageInput(), intended = intendedHomeInput(sc);
        const sentWithoutAuto = JSON.parse(JSON.stringify(sent));
        sentWithoutAuto.dependents.forEach(d => { delete d.claimedBy; });
        assert.deepStrictEqual(sentWithoutAuto, intended, 'typed values did not reach the engine as intended: page ' + JSON.stringify(sentWithoutAuto) + ' intended ' + JSON.stringify(intended));
        const res = Engine.computeTaxes(sent), eng = res.values, separate = sc.status === 'separate';
        if (separate) {
          const c = cheapestSplit(intended);
          assert.ok(sent.dependents.every(d => d.claimedBy === 0 || d.claimedBy === 1), 'every dependent has a claimant');
          assert.strictEqual(eng.total_tax, c.best, `automatic split: page total ${eng.total_tax}, cheapest of ${c.tried} splits ${c.best}`);
        } else {
          // The ages the page sends stand in for the true ages without changing any number.
          const t = Object.assign(JSON.parse(JSON.stringify(intended)), {});
          const trueAges = (sc.deps || []).map(d => Number(d.age)).sort((a, b) => (a < 4 ? 0 : a <= 5 ? 1 : 2) - (b < 4 ? 0 : b <= 5 ? 1 : 2));
          if (sc.home !== 'NJ') t.dependents.forEach((d, k) => { d.age = trueAges[k]; });
          assert.deepStrictEqual(Engine.computeTaxes(t).values, eng, 'representative ages give the same results as the true ages');
        }
        const ref = runReference([sent])[0].values;
        const dom = await page.read();
        const r = JSON.parse(await page.evalJs(READ_RETURNS));
        const nyHome = sc.home !== 'NJ', works = st => sent.spouses.some(x => x.workState === st), ykJob = sent.spouses.some(x => x.workInYonkers === true);
        const njReturn = !nyHome || works('NJ'), nyc = sc.home === 'NYC', yk = sc.home === 'Yonkers' || ykJob;
        // Every number on screen once, visible, equal to the engine and to the reference.
        for (const [key, text] of Object.entries(dom.keys)) {
          assert.strictEqual(dom.counts[key], 1, `${key} shown ${dom.counts[key]} times`);
          assert.ok(!dom.hidden.includes(key), `${key} is in the DOM but not visible`);
          assert.strictEqual(text, expectedText(key, eng[key], eng, separate), `${key} page "${text}" vs engine ${eng[key]}`);
          if (key in ref) assert.ok(sameValue(key, eng[key], ref[key]), `${key}: engine ${eng[key]}, reference ${ref[key]}`);
        }
        const want = ALL_KEYS.filter(k => /^fed_|^payroll_total$|^total_tax$|^take_home$|^gross_income$|^effective_rate$|^donation_savings$/.test(k))
          .concat(nyc ? NYC_KEYS : [], yk ? YONKERS_KEYS : [], !nyHome ? ALL_KEYS.filter(k => !(separate && k === 'ny_income_pct')) : NY_RESIDENT_KEYS,
            nyHome && njReturn ? NJ_NONRESIDENT_KEYS.filter(k => !(separate && k === 'nj_nr_income_pct')) : [], nyHome && !njReturn ? ['nj_total_tax'] : [],
            yk && sc.home !== 'Yonkers' ? ['yonkers_wages_a', 'yonkers_wages_b'] : []);
        for (const k of want) assert.ok(k in dom.keys, `${k} shown`);
        const never = (nyHome ? NJ_RESIDENT_ONLY : []).concat(nyc ? [] : NYC_KEYS, yk ? [] : YONKERS_KEYS, nyHome && !njReturn ? NJ_NONRESIDENT_KEYS.filter(k => k !== 'nj_total_tax') : []);
        for (const k of never) assert.ok(!(k in dom.counts), `${k} not shown at this home`);
        for (const [k, t] of dom.copies) assert.strictEqual(t, dom.keys[k], `copy of ${k}`);
        assert.strictEqual(dom.sum, money(eng.total_tax), 'total row');
        assert.deepStrictEqual(dom.outside, [], 'values outside the band and result areas');
        // The rows and their lines add up.
        assert.strictEqual(eng.fed_total_tax + eng.payroll_total + eng.ny_tax + eng.nyc_tax + eng.yonkers_tax + eng.nj_total_tax, eng.total_tax, 'rows add up');
        assert.deepStrictEqual(dom.taxRows, ['row-fed', 'row-payroll', 'row-ny'].concat(nyc ? ['row-nyc'] : [], yk ? ['row-yonkers'] : [], ['row-nj']), 'one row per tax');
        const sumOf = o => Object.values(o).reduce((t, x) => t + (x.endsWith('%') ? 0 : dollars(x)), 0);
        for (const [row, key] of [['fed', 'fed_total_tax'], ['payroll', 'payroll_total'], ['ny', 'ny_tax'], ['nyc', 'nyc_tax'], ['yonkers', 'yonkers_tax']]) {
          if ((row === 'nyc' && !nyc) || (row === 'yonkers' && !yk) || (row === 'ny' && !nyHome)) continue;
          assert.strictEqual(sumOf(dom.lines[row]), eng[key], `${row} lines add up: ${JSON.stringify(dom.lines[row])}`);
        }
        if (nyHome) {
          assert.strictEqual(dom.nyMethod.startsWith(njReturn ? 'New York taxes all your income, with a credit for New Jersey tax' : 'New York taxes all your income.'), true, dom.nyMethod);
          if (njReturn && !separate) assert.strictEqual(dom.lines.nj.nj_nr_income_pct, expectedText('nj_nr_income_pct', eng.nj_nr_income_pct));
          assert.ok(/^New York( has|,| and)[^]* not published 2026 tax forms yet/.test(dom.lawNote) === (sc.year === 2026), 'state note: ' + dom.lawNote);
        } else assert.ok(/New Jersey taxes all your income/.test(dom.njMethod), dom.njMethod);
        if (sc.year === 2026 && nyc) assert.ok(/New York City[^]* not published 2026 tax forms yet/.test(dom.lawNote), dom.lawNote);
        if (sc.year === 2026 && yk) assert.ok(/Yonkers ha(s|ve) not published 2026 tax forms yet/.test(dom.lawNote), dom.lawNote);
        assert.ok(!/provisional/i.test(dom.text), 'plain words');
        // One balance row per tax, with the city and Yonkers withholding counted.
        assert.deepStrictEqual(dom.balanceRows, ['fed'].concat(nyHome || works('NY') ? ['ny'] : [], nyc ? ['nyc'] : [], yk ? ['yonkers'] : [], njReturn ? ['nj'] : []), 'balance rows');
        if (nyc) assert.strictEqual(eng.nyc_withheld, separate ? res.returns[0].values.nyc_withheld + res.returns[1].values.nyc_withheld : intended.spouses[0].withheld.nyc, 'city withholding counted');
        if (separate) {
          for (const i of [0, 1]) for (const k of ['fed_total_tax', 'ny_tax', 'nyc_tax', 'yonkers_tax', 'nj_total_tax', 'payroll_total', 'total_tax', 'fed_balance', 'ny_balance', 'nyc_balance', 'yonkers_balance', 'nj_balance']) {
            const s0 = sent.spouses[i];
            const none = (/^nj_/.test(k) && nyHome && s0.workState !== 'NJ') || (/^yonkers_/.test(k) && sc.home !== 'Yonkers' && s0.workInYonkers !== true) || (/^nyc_/.test(k) && !nyc);
            if (none) { assert.ok(!((i + ':' + k) in r.cells), `return ${i} ${k}: no such return`); continue; }
            const v = res.returns[i].values[k];
            assert.deepStrictEqual(r.cells[i + ':' + k], [expectedText(k, v, res.returns[i].values, true)], `return ${i} ${k}: page ${JSON.stringify(r.cells[i + ':' + k])}, engine ${v}`);
          }
          for (const [k, t] of r.copies) assert.strictEqual(t, r.cells[k][0], 'per-return copy ' + k);
          const joint = Engine.computeTaxes(intendedHomeJointInput(sc)).values.total_tax;
          assert.strictEqual(r.joint, money(joint), 'filing jointly instead: total');
          assert.strictEqual(Number(r.jointDiff), Math.round(joint) - Math.round(eng.total_tax), 'filing jointly instead: difference');
          assert.ok(/^You claim .*\. Your spouse claims .*\./.test(r.note), r.note);
          assert.ok(!/under 6/.test(r.note), 'under 4 and 4 or 5 at a New York home: ' + r.note);
        }
        await checkEngineWarnings(page, dom, res.warnings);
        const noDon = Engine.computeTaxes(withoutDonations(sent));
        if (sent.donations > 0) checkDonations(dom, sent, eng, noDon.values, runReference([withoutDonations(sent)])[0].values, sc.name);
        // Every tab fits at 1280 and at 390 wide.
        try {
          for (const [W, H, mobile] of [[1280, 900, false], [390, 844, true]]) {
            await page.call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile });
            for (const t of TAB_ORDER) {
              await page.click('#tab-' + t);
              const m = JSON.parse(await page.evalJs(`JSON.stringify({ W: innerWidth, sw: document.documentElement.scrollWidth,
                bad: [...document.querySelectorAll('body *')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 0.5; }).slice(0, 5).map(e => e.id || e.tagName) })`));
              assert.ok(m.W === W && m.sw <= W && !m.bad.length, `${W}px tab ${t}: ${JSON.stringify(m)}`);
            }
          }
        } finally { await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
        assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
      });
    }
    await test('filing status: switching back and forth keeps every entry; the hidden person never changes the numbers; saved across a reload', async () => {
      const sc = STATUS_SCENARIOS[0];
      await page.load();
      await page.fill(sc);
      await page.click('#fs-separate');
      for (const [id, v] of Object.entries(sc.sep)) await page.type(id, v);
      await page.click('#fs-joint');
      await page.blur();
      const jointInput = await page.pageInput();
      const jointTotal = (await page.read()).keys.total_tax;
      await page.click('#fs-single');
      const singleTotal = (await page.read()).keys.total_tax;
      const setHidden = v => page.evalJs(`(() => { const e = document.getElementById('s1-salary'); e.value = ${JSON.stringify(v)};
        e.dispatchEvent(new Event('input', { bubbles: true })); return !e.getClientRects().length; })()`);
      assert.strictEqual(await setHidden('999,000'), true, 'the spouse salary is hidden');
      assert.strictEqual((await page.read()).keys.total_tax, singleTotal, 'a hidden entry changed the result');
      await setHidden('71,500');
      await page.click('#fs-separate');
      await page.settle(); await page.settle(); await page.settle();
      await page.click('#fs-joint');
      assert.deepStrictEqual(await page.pageInput(), jointInput, 'joint input restored');
      assert.strictEqual((await page.read()).keys.total_tax, jointTotal);
      await page.click('#fs-hoh'); await page.settle();
      await page.load({ keep: true });
      assert.strictEqual(await page.evalJs("document.getElementById('fs-hoh').checked && document.getElementById('filing-status').value"), 'hoh', 'saved and restored');
      assert.strictEqual(await page.evalJs("document.getElementById('share-invest').value"), '30', 'split entries kept');
    });

    // Each element with the given attribute under the selector: its text and whether it is on screen.
    const shownIn = (sel, attr) => page.evalJs(`JSON.stringify((() => { const o = {};
      document.querySelectorAll('${sel} [${attr}]').forEach(e => { const r = e.getBoundingClientRect();
        o[e.getAttribute('${attr}')] = { text: e.textContent, visible: r.width > 0 && r.height > 0 }; });
      return o; })())`).then(JSON.parse);
    console.log('Pay stub entries after the catch-up was removed');
    // docs/spec.md 20.8.5 (Catch-up removed, 2026-12-16): no fold, nothing on screen, nothing sent; old saved entries load and are kept.
    await test('catch-up removed: old saved pay stub entries load without error, send nothing, and stay saved', async () => {
      const before = page.problems.length;
      await page.load();
      await page.chooseYear(2026);
      for (const [id, v] of [['s0-work', 'NY'], ['s1-work', 'NJ']]) await page.choose(id, v);
      for (const [id, v] of [['s0-salary', '150000'], ['s1-salary', '90000'], ['wh-fed', '24000']]) await page.type(id, v);
      await page.blur(); await page.settle();
      await page.click('#tab-next'); await page.settle();
      const base = await page.pageInput(), baseText = await page.evalJs("document.getElementById('sec-w4').innerText");
      const saved = JSON.parse(await page.evalJs(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`));
      Object.assign(saved.years['2026'], { 's0-ps-freq': 'biweekly', 's0-ps-left': '6', 's0-ps-pay': '5,000', 's0-ps-td-fed': '15,000', 's0-ps-pc-fed': '700',
        's1-ps-freq': 'semimonthly', 's1-ps-next': '2' });
      saved.open = Object.assign({}, saved.open, { 'w4-catchup': true });
      await page.evalJs(`localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(JSON.stringify(saved))}), true`);
      await page.load({ keep: true });
      await page.click('#tab-next'); await page.settle();
      assert.deepStrictEqual(await page.pageInput(), base, 'nothing sent');
      assert.strictEqual(await page.evalJs("document.getElementById('sec-w4').innerText"), baseText, 'the same plan on screen');
      assert.strictEqual(await page.evalJs("!document.getElementById('w4-catchup') && !document.body.innerText.includes('fix the rest')"), true, 'no catch-up fold');
      assert.strictEqual(await page.evalJs("[...document.querySelectorAll('[id^=\"s0-ps-\"], [id^=\"s1-ps-\"]')].every(e => e.type === 'hidden')"), true, 'pay stub boxes hidden');
      const again = JSON.parse(await page.evalJs(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`)).years['2026'];
      assert.deepStrictEqual([again['s0-ps-td-fed'], again['s1-ps-freq'], again['s1-ps-next']], ['15,000', 'semimonthly', '2'], 'kept');
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
    });

    // ---------------------------------------------------------------- the plan step in one screen (docs/spec.md 20.8.11)
    const nxdNow = async () => JSON.parse(await page.evalJs('JSON.stringify(TaxUI.w4NextNow())'));
    const nxdMode = () => page.evalJs('TaxUI.nxMode()');
    const nxdWait = () => new Promise(r => setTimeout(r, 450));   // past the 300 ms delay after the last keystroke (OS10)
    // "Details" and "Advanced", opened or closed by their summaries as a person would (inner folds first when closing).
    const nxdOpenAdv = async () => {
      await page.evalJs("(() => { for (const id of ['nx-money']) { const d = document.getElementById(id); if (d && !d.open) d.querySelector('summary').click(); } return true; })()");
      await page.settle();
    };
    const nxdCloseAll = async () => {
      await page.evalJs("(() => { for (const id of ['nx-rest', 'nx-m-pay', 'nx-money']) { const d = document.getElementById(id); if (d && d.open) d.querySelector('summary').click(); } return true; })()");
      await page.settle();
    };
    // Is the element on screen as the folds are: laid out, and not inside a closed fold.
    const nxdInView = id => page.evalJs(`(() => { const e = document.getElementById(${JSON.stringify(id)}); if (!e || !e.getClientRects().length) return false;
      for (let d = e.parentElement && e.parentElement.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) if (!d.open) return false; return true; })()`);
    // 20.8.12 A3: the notes N1 to N4 in "Details", by key.
    const nxdNotes = async () => { await nxdOpenAdv(); return JSON.parse(await page.evalJs("JSON.stringify([...document.querySelectorAll('#nx-adds [data-nx-note]')].map(e => [e.getAttribute('data-nx-note'), e.textContent]))")); };
    const nxdReadPayroll = () => page.evalJs(`JSON.stringify((() => { const o = {};
      for (const i of [0, 1]) { const b = document.getElementById('s' + i + '-pp-block'); if (!b || b.hidden) continue; o[i] = {};
        for (const g of ['fed', 'ny', 'nyc', 'yk', 'nj']) { const el = document.getElementById('s' + i + '-pp-' + g); if (!el || el.hidden) continue;
          o[i][g] = [...el.querySelectorAll('[data-nx-pp]')].map(d => [d.querySelector('dt').textContent, d.querySelector('dd').textContent, d.getAttribute('data-nx-pp')]); } }
      return o; })())`).then(JSON.parse);
    const nonEmpty = o => Object.fromEntries(Object.entries(o).map(([i, g]) => [i, Object.fromEntries(Object.entries(g).filter(([, rows]) => rows.length))])
      .filter(([, g]) => Object.keys(g).length));
    // The answer and "What to enter in your payroll" on screen, each equal to a direct engine call on the page's own X' (OS4 to OS7, OS9a).
    const nxdCheck = async tag => {
      const nx = await nxdNow(), mode = await nxdMode(), call = Engine.computeTaxes(JSON.parse(JSON.stringify(nx.input)));
      const plan = JSON.parse(JSON.stringify(call.nextYearPlan)), worked = mode !== 'current';
      assert.deepStrictEqual(nx.plan, plan, tag + ': the page reads the engine\'s nextYearPlan');
      const waiting = nxdWaiting(plan, nx.input, worked), want = nxdAnswer(plan, call, nx.input, worked, waiting);
      const dom = JSON.parse(await page.evalJs(`JSON.stringify((() => { const h = document.getElementById('nx-headline'), l = document.getElementById('nx-big-lbl'), w = document.getElementById('nx-wait-line');
        const vis = e => !!e && e.getClientRects().length > 0;
        return { shown: Object.fromEntries([...document.querySelectorAll('#nx-headline [data-nx]')].map(e => [e.getAttribute('data-nx'), vis(e) ? e.textContent : 'HIDDEN'])),
          cells: Object.fromEntries([...document.querySelectorAll('#nx-sum [data-nx-cell]')].map(e => [e.getAttribute('data-nx-cell'), vis(e) ? e.textContent : 'HIDDEN'])),
          kind: h ? h.getAttribute('data-kind') : null, label: l ? l.textContent : null, wait: vis(w) ? w.textContent : null }; })())`));
      assert.deepStrictEqual(dom.shown, want.shown, tag + ': big answer');
      assert.deepStrictEqual(dom.cells, want.cells, tag + ': table');
      assert.strictEqual(dom.kind, want.kind, tag + ': kind');
      assert.strictEqual(dom.label, want.label, tag + ': label');
      assert.strictEqual(dom.wait, want.wait, tag + ': the waiting line');
      const pay = await nxdReadPayroll();
      if (!worked) assert.deepStrictEqual(nonEmpty(pay), nxdChangesWant(plan), tag + ': what to change in your payroll');
      else assert.deepStrictEqual(pay, nxdPayrollWant(nx.input, plan, want.ready), tag + ': what to enter in your payroll');
      return { nx, plan, call, waiting, want, mode };
    };
    // An other-state answer, given as a person would: the Yes / No control in the payroll block when it shows (OS6 (c)); when this
    // year's "Tax already taken out" settles it (21.4 B10), the control is not shown and the routine wrote that answer.
    const nxdAnswerOther = async (id, v) => {
      const radio = id.replace('-nx-other', '-pp-oq-' + v);
      if (await nxdInView(radio)) { await page.click('#' + radio); await page.settle(); }
      else assert.strictEqual(await page.evalJs(`document.getElementById(${JSON.stringify(id)}).value`), v, id + ': settled by this year\'s amount');
    };
    const nxdLayout = async (W, cutSel) => JSON.parse(await page.evalJs(`JSON.stringify({ W: innerWidth, sw: document.documentElement.scrollWidth,
      bad: [...document.querySelectorAll('#sec-w4 *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > ${W} + 0.5 || r.left < -0.5); }).map(e => (e.id || e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().right) + ':' + e.textContent.slice(0, 60)).slice(0, 8),
      cut: [...document.querySelectorAll(${JSON.stringify(cutSel)})].filter(e => e.offsetParent && e.clientWidth > 1 &&
        (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 0.5)).map(e => (e.id || e.htmlFor || e.getAttribute('data-nx-pp') || e.className) + ':' + e.scrollWidth + '/' + e.clientWidth + ':' + e.textContent.slice(0, 40)).slice(0, 5) })`));
    // The audit household of 20.8.10 (OS17): 2026, joint, New Jersey home, two New York jobs, federal and New York State tax taken out.
    const NXD_AUDIT = { year: 2026, f: { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '115,000', 's1-salary': '105,000', 'wh-fed': '14,000', 'wh-ny': '5,200' } };
    const nxdAuditPage = async (extra = {}) => {
      await page.load();
      await page.fill(Object.assign({}, NXD_AUDIT, { f: Object.assign({}, NXD_AUDIT.f, extra) }));
      await page.click('#tab-next'); await page.settle();
      await nxdCloseAll();   // page.fill opened every fold; a person comes to the step with them closed
    };

    console.log('Plan for next year: amounts besides pay');
    // docs/spec.md 20.8.11 OS3, OS3a, OS3b (replacing the sliders and the closed fold of 20.8.9): donations, the health FSA up to the
    // 2027 limit and a 401(k) typed in their tight boxes, in view with nothing opened; each tag and note from the rule; each time the plan
    // on screen is the engine's plan for the next-year input, called directly here.
    await test('amounts 20.8.11: donations, health FSA to the 2027 limit and a 401(k) typed in their tight boxes, tags and notes; the plan is a direct engine call; 1280 and 360', async () => {
      const before = page.problems.length;
      await page.load();
      await page.chooseYear(2026);
      for (const [id, v] of [['s0-work', 'NY'], ['s1-work', 'NJ']]) await page.choose(id, v);
      for (const [id, v] of [['s0-salary', '150000'], ['s1-salary', '90000'], ['wh-fed', '24000'], ['wh-ny', '7500'], ['wh-nj', '2500'],
        ['donations', '4000'], ['s0-k401', '12000'], ['s0-healthfsa', '2000'], ['s1-k401', '6000']]) await page.type(id, v);
      await page.click('#tab-next'); await page.settle();
      await page.type('s0-nx-paychecks', '26'); await page.type('s1-nx-paychecks', '24');
      await page.blur(); await page.settle();
      const thisYear = await page.pageInput(), P1 = Engine.PARAMS[2027];
      const samePlan = async tag => {
        const nx = await nxdNow();
        assert.deepStrictEqual(nx.plan, JSON.parse(JSON.stringify(Engine.computeTaxes(nx.input).nextYearPlan)), tag + ': plan is the engine\'s');
        assert.deepStrictEqual(await page.pageInput(), thisYear, tag + ': this year\'s input unchanged');
        return nx;
      };
      const boxText = id => page.evalJs(`document.getElementById(${JSON.stringify(id)}).value`);
      const tagText = id => page.evalJs(`document.getElementById(${JSON.stringify(id + '-tag')}).textContent`);
      const noteText = id => page.evalJs(`document.getElementById(${JSON.stringify(id + '-note')}).textContent`);
      const start = await samePlan('start');
      assert.strictEqual(start.input.donations, 4000);
      // In view with nothing opened: every box with its default, "same as 2026", and the max from PARAMS[2027] (OS3b).
      const hsaMax = thisYear.hsaCoverage === 'self' ? P1.hsa.selfOnly : P1.hsa.family;
      const boxes = [['nxa-don', '4,000', ''], ['nxa-dcfsa', '0', 'max ' + money(P1.fed.dcfsaLimit)], ['s0-nxa-k401', '12,000', 'max ' + money(P1.limits.k401)],
        ['s0-nxa-hfsa', '2,000', 'max ' + money(P1.healthFsaLimit)], ['s0-nxa-hsa', '0', 'max ' + money(hsaMax)], ['s1-nxa-k401', '6,000', 'max ' + money(P1.limits.k401)],
        ['s1-nxa-hfsa', '0', 'max ' + money(P1.healthFsaLimit)], ['s1-nxa-hsa', '0', 'max ' + money(hsaMax)]]
        .concat([['int', 'interest'], ['odiv', 'ordDividends'], ['qdiv', 'qualDividends'], ['stg', 'stGains'], ['ltg', 'ltGains']].map(([k, key]) => ['nxa-' + k, Number(thisYear[key]).toLocaleString('en-US'), '']));   // section 28
      for (const [id, v, note] of boxes) {
        assert.ok(await nxdInView(id), id + ' in view');
        assert.deepStrictEqual([await boxText(id), await tagText(id), await noteText(id)], [v, 'same as 2026', note], id);
      }
      assert.strictEqual(await page.evalJs("!!document.getElementById('nx-amounts') || document.querySelectorAll('#sec-w4 input[type=range]').length > 0"), false, 'no fold, no slider');
      const bigText = () => page.evalJs("document.getElementById('nx-result').textContent");
      const startText = await bigText();
      // Donations typed: the tag follows each keystroke, before any run (OS3a).
      await page.type('nxa-don', '5,000');
      assert.strictEqual(await tagText('nxa-don'), nxdTag(400000, 500000, 2026));
      assert.strictEqual(nxdTag(400000, 500000, 2026), '+25.0%');
      await page.blur(); await page.settle();
      const don = await samePlan('donations');
      assert.strictEqual(don.input.donations, 5000);
      // The health FSA typed at the 2027 limit: no line under it (OS3c only above the max).
      await page.type('s0-nxa-hfsa', P1.healthFsaLimit.toLocaleString('en-US')); await page.blur(); await page.settle();
      assert.strictEqual(await boxText('s0-nxa-hfsa'), P1.healthFsaLimit.toLocaleString('en-US'));
      assert.strictEqual(await tagText('s0-nxa-hfsa'), nxdTag(200000, P1.healthFsaLimit * 100, 2026));
      assert.strictEqual(await page.evalJs("document.getElementById('s0-nxa-hfsa-over').hidden"), true, 'not above the max');
      const fsa = await samePlan('health FSA');
      assert.strictEqual(fsa.input.spouses[0].healthFsa, P1.healthFsaLimit);
      // Your spouse's 401(k) raised by typing.
      await page.type('s1-nxa-k401', '15000'); await page.blur(); await page.settle();
      const k = await samePlan('401(k)');
      assert.strictEqual(k.input.spouses[1].k401, 15000);
      assert.strictEqual(await tagText('s1-nxa-k401'), '+150.0%');
      assert.notStrictEqual(await bigText(), startText, 'the result on screen follows the boxes');
      const wantX = JSON.parse(JSON.stringify(start.input));
      wantX.donations = 5000; wantX.spouses[0].healthFsa = P1.healthFsaLimit; wantX.spouses[1].k401 = 15000;
      // The routine fills the forms again on the new amounts (OS8), so only the three amounts and the routine's own boxes differ.
      const strip = x => { const c = JSON.parse(JSON.stringify(x)); c.spouses.forEach(s => { if (s.nextYear) { delete s.nextYear.w4; delete s.nextYear.it2104; delete s.nextYear.njw4; } }); return c; };
      assert.deepStrictEqual(strip(k.input), strip(wantX), 'only the three amounts changed in the next-year input');
      await nxdCheck('after the three amounts');
      // 1280 and 360, light: nothing past the edge, no label, tag or note cut; a screenshot of the questions.
      try {
        for (const W of [1280, 360]) {
          await page.call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 768 });
          await page.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
          await page.settle();
          const m = await nxdLayout(W, '#nx-ask label, .nx-chg, .nx-grp, .nx-name');
          assert.ok(m.W === W && m.sw <= W && !m.bad.length && !m.cut.length, `${W}px: ${JSON.stringify(m)}`);
          const { data } = await page.call('Page.captureScreenshot', { captureBeyondViewport: true, format: 'png',
            clip: JSON.parse(await page.evalJs(`(() => { const a = document.getElementById('nx-ask').getBoundingClientRect();
              return JSON.stringify({ x: 0, y: a.top + scrollY - 8, width: innerWidth, height: Math.ceil(a.height) + 16, scale: 1 }); })()`)) });
          fs.writeFileSync(path.join(ROOT, 'tests', 'screenshots', `plan-amounts-${W}-light.png`), Buffer.from(data, 'base64'));
        }
      } finally { await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
      // Saved: the same next-year input, the typed boxes and their tags after a reload.
      await page.load({ keep: true }); await page.settle();
      assert.deepStrictEqual((await nxdNow()).input, k.input, 'restored after reload');
      assert.deepStrictEqual([await boxText('nxa-don'), await tagText('nxa-don'), await boxText('s1-nxa-k401')], ['5,000', '+25.0%', '15,000']);
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
    });

    console.log(`Plan for next year (${NX_SCENARIOS.length} households)`);
    // docs/spec.md section 20 with 20.8.11, typed as a user would: the household, then the step "Plan for next year", its questions,
    // the forms choice under "Advanced" and the copied forms when the household plans from them, the pay in its tight box.
    for (const sc of NX_SCENARIOS) {
      await test(sc.name, async () => {
        const before = page.problems.length;
        await page.load();
        await page.fill(sc);
        if (sc.status) await page.click('#fs-' + sc.status);
        await page.click('#tab-next'); await page.settle();
        // page.fill opened every fold; close them as a user would before answering the questions.
        await nxdCloseAll();
        assert.strictEqual(await page.evalJs("JSON.stringify(['nx-money', 'nx-m-pay', 'nx-rest'].map(id => !!(document.getElementById(id) || {}).open))"), '[false,false,false]', 'folds closed');
        assert.strictEqual(await nxdMode(), 'auto', 'worked out by the page by default');
        for (const [id, v] of Object.entries(sc.next)) await page.type(id, v);
        await page.blur(); await page.settle();
        if (sc.pay) {
          // OS3, OS3a: the exact figure typed in the tight pay box; its tag follows; no fold opens by itself (OS11).
          await page.type('s0-nx-pay', sc.pay);
          assert.strictEqual(await page.evalJs("document.getElementById('s0-nx-pay-tag').textContent"), sc.tag, 'the pay tag');
          assert.strictEqual(sc.tag, nxdTag(typedMoney(sc.f['s0-salary']) * 100, typedMoney(sc.pay) * 100, sc.year));
          await page.blur(); await page.settle();
          assert.strictEqual(await page.evalJs("!!document.querySelector('#nx-money[open], #nx-m-pay[open], #nx-m-give[open], #nx-rest[open]')"), false, 'no fold opens when the pay moves');
        }
        const nx = await nxdNow();
        const sent = await page.pageInput();
        assert.ok(sent.spouses.every(s => !('nextYear' in s)), 'this year never carries the plan\'s entries');
        assert.strictEqual(nx.input.year, sc.year + 1);
        if (sc.pay) assert.strictEqual(nx.input.spouses[0].salary, typedMoney(sc.pay), 'the typed pay goes into X\'');
        // "auto": the routine's entries (21.3 plain entries; each extra line holds the plan's write for the plain forms, 21.4 B2).
        const want = JSON.parse(JSON.stringify(sc.want.map(w => (w === undefined ? null : w))));
        if (sc.mode === 'auto') {
          const plainX = JSON.parse(JSON.stringify(nx.input));
          plainX.spouses.forEach((s, i) => { if (want[i]) for (const f of ['w4', 'njw4', 'it2104']) if (want[i][f]) s.nextYear[f] = Object.fromEntries(Object.entries(want[i][f]).map(([k, v]) => [k, v === 'WRITE' ? 0 : v])); });
          const call1 = Engine.computeTaxes(plainX).nextYearPlan, writes = {};
          for (const rp of call1.returns) for (const k of NXD_TAXES) for (const f of rp[k].people) if (NXD_LINE[f.line] && f.write !== null) writes[f.spouse + ':' + NXD_LINE[f.line]] = f.write / 100;
          const KEY = { 'w4.step4c': 'w4-step4c', 'njw4.line5': 'nj-line5', 'it2104.line3': 'it-line3' };
          want.forEach((w, i) => { if (w) for (const f of ['w4', 'njw4', 'it2104']) if (w[f]) for (const k of Object.keys(w[f])) if (w[f][k] === 'WRITE') w[f][k] = writes[i + ':' + KEY[f + '.' + k]] || 0; });
          assert.deepStrictEqual(await page.evalJs('TaxUI.nxSuggested()'), [], 'no "suggested" tags in "auto" mode');
        }
        for (const [i, w] of want.entries()) assert.deepStrictEqual(nx.input.spouses[i].nextYear, w === null ? undefined : w, 'nextYear ' + i);
        const plan = JSON.parse(JSON.stringify(Engine.computeTaxes(nx.input).nextYearPlan));
        assert.deepStrictEqual(nx.plan, plan, 'the page reads the engine\'s nextYearPlan');
        if (sc.headline) assert.strictEqual(plan.headline.kind, sc.headline);
        // Every number shown is the engine's, on screen: the big answer, the table and the payroll list.
        await nxdCheck('shown');
        assert.strictEqual(await page.evalJs("document.getElementById('nx-pay-h').textContent"), 'What to enter in your payroll');
        // Every layout: nothing wider than the screen, nothing cut off on the left.
        try {
          for (const W of [360, 390, 768, 1280]) {
            await page.call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 768 });
            const m = await nxdLayout(W, '#nx-pay dt, #nx-pay dd, #nx-pay h4, #nx-ask label, #nx-headline');
            assert.ok(m.sw <= W && !m.bad.length && !m.cut.length, `${W}px: ${JSON.stringify(m)}`);
          }
        } finally { await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
        // Saved per year: the same mode and plan after a reload, and exported under nextYear.
        await page.load({ keep: true }); await page.settle();
        assert.strictEqual(await nxdMode(), sc.mode, 'the mode after a reload');
        assert.deepStrictEqual((await nxdNow()).input, nx.input, 'restored after reload');
        const file = JSON.parse(await page.evalJs(`TaxUI.exportText(${sc.year}, '2026-12-15')`));
        assert.strictEqual(file.format, 1);
        const ny0 = file.years[String(sc.year)].you.nextYear;
        assert.strictEqual(ny0.paychecks, Number(sc.next['s0-nx-paychecks']));
        // OS8, 20.8.12 AR2: "auto" is never written and the routine's boxes are not saved.
        assert.strictEqual(ny0.formsMode, undefined, 'formsMode in the file');
        assert.strictEqual((ny0.w4 || {}).status, undefined, 'the routine\'s boxes are not exported');
        assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
      });
    }

    // docs/spec.md section 21 with 20.8.11 OS8: no press; the routine runs by itself once the questions are answered, then the boxes, every
    // listed entry, the big answer, the table and every payroll row are checked against computeTaxes run here on the same boxes.
    // plain: the plain entries 21.3 gives for the status; pick: the IT-2104 status the person picks in the payroll block (OS6 (b)).
    console.log(`New forms worked out by the page (${NF_SCENARIOS.length} households)`);
    const LINE_OF = { W4_STEP4C: ['w4', 'step4c', 'w4-step4c'], IT2104_LINE3: ['it2104', 'line3', 'it-line3'], IT2104_LINE4: ['it2104', 'line4', 'it-line4'],
      IT2104_LINE5: ['it2104', 'line5', 'it-line5'], NJW4_LINE5: ['njw4', 'line5', 'nj-line5'] };
    for (const sc of NF_SCENARIOS) {
      await test(sc.name, async () => {
        const before = page.problems.length;
        await page.load();
        // The home is saved per year: pick the year first.
        if (sc.home) { await page.chooseYear(sc.year); await page.click('#home-' + sc.home); }
        await page.fill(sc);
        if (sc.status) await page.click('#fs-' + sc.status);
        for (const [id, v] of Object.entries(sc.x || {})) await page.type(id, v);
        for (const [id, v] of Object.entries(sc.sep || {})) if (/^claim-/.test(id)) await page.choose(id, v); else await page.type(id, v);
        await page.blur();
        for (let i = 0; i < 100 && (await page.evalJs("document.getElementById('band').getAttribute('data-split')")) !== 'done'; i++) await page.settle();
        await page.click('#tab-next'); await page.settle();
        await nxdCloseAll();
        for (const [id, v] of Object.entries(sc.next)) if (!/-other$/.test(id)) await page.type(id, v);
        await page.blur(); await page.settle();
        for (const [id, v] of Object.entries(sc.next)) if (/-other$/.test(id)) await nxdAnswerOther(id, v);
        await nxdWait();
        const thisYear = await page.pageInput();
        // OS8, 20.8.12 AR1: worked out by the page with no press, no "suggested" tag, no fold opened, no question asked.
        assert.strictEqual(await nxdMode(), 'auto');
        assert.deepStrictEqual(await page.evalJs('TaxUI.nxSuggested()'), [], 'no "suggested" tags');
        // A letter box the routine leaves empty on purpose (21.3.4 step 22) is checked against stateWant below.
        for (const id of sc.tagged || []) if (!/-nj-rate$/.test(id)) assert.notStrictEqual(await page.evalJs(`document.getElementById(${JSON.stringify(id)}).value`), '', id + ' filled by the page');
        assert.strictEqual(await page.evalJs("!document.getElementById('nx-replace-dialog') && !document.getElementById('nx-forms') && !document.getElementById('nx-attn')"), true, 'no question, no form boxes, no attention line (20.8.12 Part A)');
        assert.strictEqual(await page.evalJs("!!document.querySelector('#nx-money[open], #nx-m-pay[open], #nx-m-give[open], #nx-rest[open]')"), false, 'no fold opens by itself (OS11)');
        if (sc.pick) {
          // R10 with AR7's words: the page asks for the status; the person picks it on the control in the payroll block, which keeps the
          // pick and runs the routine again (21.4 B1, OS8: the separate IT-2104 status is in the routine key).
          const asked = await page.evalJs("document.getElementById('nx-result').textContent");
          assert.ok(asked.includes('pick your New York filing status under "What to enter in your payroll". The page cannot tell which fits married filing separately.'), 'AR7: ' + asked);
          for (const [id, v] of Object.entries(sc.pick)) { await page.click('#' + id.replace('-nx-it-status', '-pp-itst-' + v)); await page.settle(); }
          for (const [id, v] of Object.entries(sc.pick)) assert.strictEqual(await page.evalJs(`document.getElementById(${JSON.stringify(id)}).value`), v, id + ' kept');
        }
        for (const id of sc.untagged || []) assert.strictEqual(await page.evalJs(`document.getElementById(${JSON.stringify(id)}).value`), sc.next[id], id + ' kept as given');
        assert.deepStrictEqual(await page.pageInput(), thisYear, 'this year\'s input never changes');
        const nx = await nxdNow();
        assert.ok(!JSON.stringify(nx.input).includes('formsMode'), 'the mode is never sent');
        // Form W-4 Step 3 (21.3.1): the box holds the amount worked here from PARAMS and the engine's next-year fed_agi.
        const s3 = step3Want(nx.input);
        for (const i of Object.keys(s3)) {
          assert.strictEqual(nx.input.spouses[i].nextYear.w4.step3, s3[i], `person ${i} Step 3`);
          if (sc.step3) assert.strictEqual(s3[i], sc.step3[i], `person ${i} Step 3 as the scenario says`);
        }
        // IT-2104 lines 1 and 2 and the NJ-W4 letter (21.3.3, 21.3.4): the boxes hold the counts and letters worked here from the spec.
        const sw = stateWant(nx.input);
        for (const [key, form] of [['line1', 'it2104'], ['line2', 'it2104'], ['rate', 'njw4']]) {
          for (const i of [0, 1]) {
            const f = nx.input.spouses[i].nextYear && nx.input.spouses[i].nextYear[form], got = f ? f[key] : undefined;
            const want = key === 'rate' ? sw.rate[i] : f && key in sw[key] ? sw[key][i] : got;
            assert.strictEqual(got, want, `person ${i} ${form}.${key}`);
            if (sc.state && sc.state[key] && i in sc.state[key]) assert.strictEqual(got, sc.state[key][i], `person ${i} ${form}.${key} as the worked case says`);
          }
        }
        // The plain entries (21.3) for each person on the returns.
        for (const [i, want] of sc.plain.entries()) {
          const ny = nx.input.spouses[i].nextYear;
          for (const [form, fields] of Object.entries(want)) for (const [k, v] of Object.entries(fields)) assert.strictEqual(ny[form] && ny[form][k], v, `person ${i} ${form}.${k}`);
        }
        // Call 1: the plain entries with every extra-amount line at 0; the boxes hold its write values (21.4 B2).
        const call1In = JSON.parse(JSON.stringify(nx.input));
        for (const s of call1In.spouses) if (s.nextYear) for (const [form, k] of Object.values(LINE_OF)) if (s.nextYear[form] && k in s.nextYear[form]) s.nextYear[form][k] = 0;
        const call1 = Engine.computeTaxes(call1In).nextYearPlan;
        const writes = {};
        for (const rp of call1.returns) for (const k of NXD_TAXES) for (const f of rp[k].people) {
          if (!LINE_OF[f.line]) continue;
          const [form, key, id] = LINE_OF[f.line];
          if (f.write !== null) { writes['s' + f.spouse + '-nx-' + id] = f.write; assert.strictEqual(nx.input.spouses[f.spouse].nextYear[form][key], f.write / 100, `${k} ${f.spouse}: the box holds call 1's write`); }
        }
        assert.ok(Object.keys(writes).length >= sc.writes, 'write values: ' + JSON.stringify(writes));
        // Call 2: what is shown is the engine's plan for the boxes as they now are: the big answer, the table and every payroll row
        // (the listed values of the removed "Show every box" are the payroll rows, 20.8.12 Part A).
        const { plan, want } = await nxdCheck('shown');
        if (sc.big) assert.strictEqual(want.shown.result, sc.big, 'the worked case\'s big answer');
        const taxes = []; for (const rp of plan.returns) for (const k of NXD_TAXES) if (rp[k].status !== 'NOT_APPLICABLE' && rp[k].people.length) taxes.push(rp[k]);
        assert.ok(taxes.every(t => t.route === 'EXACT'), 'every tax on the exact route');
        assert.strictEqual(plan.headline.kind === 'OWE' ? want.direct > 0 : true, true, 'what is owed is paid directly');
        // 20.8.12 A3: the notes in "Details" are N1 to N4 by their conditions; the texts of the removed notes are gone.
        const notes = await nxdNotes(), keys = notes.map(n => n[0]);
        assert.deepStrictEqual(keys, [...keys].sort(), 'notes in order');
        assert.ok(!keys.includes('N1'), 'N1 is gone (spec 26 DB7)');
        assert.deepStrictEqual(notes.filter(n => n[0] === 'N4'), sc.n4 ? [['N4', 'This form claims more than 14 allowances, so your employer must send a copy to New York State, which may ask you to show you are entitled to them.']] : [], 'N4 above 14 allowances');
        const stepText = await page.evalJs("document.getElementById('sec-w4').textContent.replace(/\\s+/g, ' ')");
        for (const t of sc.gone || []) assert.ok(!stepText.includes(t), 'removed text still shown: ' + t);
        await nxdCloseAll();
        // 1280 and 360, light and dark: nothing past the edge, no label, row or entry cut short; a screenshot of each.
        try {
          for (const scheme of ['light', 'dark']) for (const W of [1280, 360]) {
            await page.call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 768 });
            await page.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
            await page.settle();
            const m = await nxdLayout(W, '#sec-w4 label, #nx-pay dt, #nx-pay dd, #nx-pay h4, #nx-headline');
            assert.ok(m.W === W && m.sw <= W && !m.bad.length && !m.cut.length, `${W}px ${scheme}: ${JSON.stringify(m)}`);
            const { data } = await page.call('Page.captureScreenshot', { captureBeyondViewport: true, format: 'png',
              // The answer and "What to enter in your payroll" (OS1).
              clip: JSON.parse(await page.evalJs(`(() => { const a = document.getElementById('nx-result-panel').getBoundingClientRect(), b = document.getElementById('nx-pay').getBoundingClientRect();
                const top = Math.min(a.top, b.top), bottom = Math.max(a.bottom, b.bottom);
                return JSON.stringify({ x: 0, y: top + scrollY - 8, width: innerWidth, height: Math.ceil(bottom - top) + 16, scale: 1 }); })()`)) });
            fs.writeFileSync(path.join(ROOT, 'tests', 'screenshots', `${sc.shot || 'new-forms-' + sc.key}-${W}-${scheme}.png`), Buffer.from(data, 'base64'));
            // The answer alone (OS4): big answer and table.
            const res = await page.call('Page.captureScreenshot', { captureBeyondViewport: true, format: 'png',
              clip: JSON.parse(await page.evalJs(`(() => { const b = document.getElementById('nx-result-panel').getBoundingClientRect();
                return JSON.stringify({ x: 0, y: b.top + scrollY - 8, width: innerWidth, height: Math.ceil(b.height) + 16, scale: 1 }); })()`)) });
            fs.writeFileSync(path.join(ROOT, 'tests', 'screenshots', `plan-result-${sc.key}-${W}-${scheme}.png`), Buffer.from(res.data, 'base64'));
          }
        } finally {
          await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
          await page.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
        }
        // Saved and exported: "auto" is never written and its boxes are not saved (OS8), so on a reload the routine writes them again
        // from the saved entries: the same boxes and plan. press: that run is counted and timed in the page (Near zero 3), the engine
        // wrapped as the page defines it.
        const boxes = "JSON.stringify(TaxUI.w4NextNow().input)";   // what the routine's boxes send (AR2: a box not sent is not compared)
        const was = await page.evalJs(boxes);
        let hook = null;
        if (sc.press) hook = (await page.call('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const Y1 = ${sc.year + 1}; window.__nf = { n: 0, t: [] };
          Object.defineProperty(globalThis, 'TaxEngine', { configurable: true, get() { return undefined; }, set(E) {
            const f = E.computeTaxes; E.computeTaxes = function (y) { if (y && y.year === Y1) { window.__nf.n++; window.__nf.t.push(performance.now()); } return f.apply(this, arguments); };
            Object.defineProperty(globalThis, 'TaxEngine', { value: E, writable: true, configurable: true, enumerable: true }); } }); })()` })).identifier;
        try { await page.load({ keep: true }); await page.settle(); await nxdWait(); await page.settle(); }
        finally { if (hook) await page.call('Page.removeScriptToEvaluateOnNewDocument', { identifier: hook }); }
        assert.strictEqual(await page.evalJs(boxes), was, 'running it again on a reload changes nothing');
        if (sc.press) {
          const m = JSON.parse(await page.evalJs('JSON.stringify(window.__nf || null)'));
          assert.ok(m && m.n > 0, 'the wrapped engine counted the run: ' + JSON.stringify(m));
          const ms = m.t[m.t.length - 1] - m.t[0];
          // 1 call for I, K and M, at most 16 probes (21.3.1 step 11), the allowance scans (at most min(W, Z) + 1 per line, here the
          // calls the scan needs) and at most 3 letter calls (21.3.3, 21.3.4), then B2, at most 20 repeats of B3, and the result.
          assert.ok(m.n <= 1 + 16 + sw.calls + 1 + 3 + 1 + 20 + 2, 'engine calls per run: ' + m.n);
          assert.ok(ms < 1000, 'the run took ' + ms + ' ms');
          console.log(`    ${sc.key} run in Chrome: ${m.n} engine calls, ${ms.toFixed(0)} ms`);
        }
        assert.strictEqual(await page.evalJs('TaxUI.nxNewMode()'), true);
        assert.strictEqual(await nxdMode(), 'auto');
        assert.deepStrictEqual(JSON.parse(await page.evalJs('JSON.stringify(TaxUI.w4NextNow().plan)')), plan, 'restored after reload');
        const file = JSON.parse(await page.evalJs(`TaxUI.exportText(${sc.year}, '2026-12-15')`));
        const ny0 = file.years[String(sc.year)].you.nextYear;
        assert.strictEqual(ny0.formsMode, undefined, 'formsMode in the file');
        assert.strictEqual((ny0.w4 || {}).status, undefined, 'no form box in the file');
        assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
        assert.deepStrictEqual(page.requests.filter(u => !/^(file:|data:|about:)/.test(u)), [], 'no network requests');
      });
    }

    console.log('New York State tax as a fixed percent of pay');
    // docs/spec.md section 22 with 20.8.11 OS6 (a) and OS13, typed into the real page: the switch in the person's "New York State" payroll
    // group; nothing to type (no percent, no tax), so X' carries only on, two decimals and the pay before tax; the "Flat percentage" row is
    // the plan's percentWrite with exactly 2 decimals; note N3 in "Details" (20.8.12 A3, in place of OS13's rounding line).
    const FLAT_SCENARIOS = [
      { key: 'case19', name: 'fixed percent case 19 household: single, one New York job, the switch in the payroll block; X\' carries only on, 2 decimals and the pay base; every shown number is the engine\'s', status: 'single',
        f: { 's0-work': 'NY', 's0-salary': '200,000', 'wh-fed': '36,375', 'wh-ny': '10,890', 'wh-nj': '0' }, next: { 's0-nx-paychecks': '26' },
        want: { on: true, percentDecimals: 2, priorPreTax: 0 }, shot: true },
      { key: 'case22', name: 'fixed percent case 22 household: joint, two New York jobs, one on the percent; the other job stays on the tables with the routine\'s IT-2104 rows', status: null,
        f: { 's0-work': 'NY', 's1-work': 'NY', 's0-salary': '150,000', 's1-salary': '100,000', 'wh-fed': '40,000', 'wh-ny': '12,000', 'wh-nj': '0' },
        next: { 's0-nx-paychecks': '26', 's1-nx-paychecks': '26' }, want: { on: true, percentDecimals: 2, priorPreTax: 0 } },
      { key: 'case25', name: 'fixed percent case 25 household: single, "A fixed percent of pay" picked; the percent row and the pay base notes', status: 'single',
        f: { 's0-work': 'NY', 's0-salary': '200,000', 'wh-fed': '36,375', 'wh-ny': '10,890', 'wh-nj': '0' }, next: { 's0-nx-paychecks': '26' },
        want: { on: true, percentDecimals: 2, priorPreTax: 0 } },
      // A New York City home (OS7's note on 22.9 B11): the city group starts with "Filing status", then its lines 2 and 4.
      { key: 'nyc', name: 'fixed percent, New York City home, single New York worker with a 401(k): the Flat percentage row and the city rows', status: 'single', home: 'NYC',
        f: { 's0-work': 'NY', 's0-salary': '120,000', 's0-k401': '10,000', 'wh-fed': '15,000', 'wh-ny': '6,000' }, x: { 'wh-nyc': '3,500' }, next: { 's0-nx-paychecks': '24' },
        want: { on: true, percentDecimals: 2, priorPreTax: 10000 }, nyStatus: 'DECREASE' }];
    for (const sc of FLAT_SCENARIOS) {
      await test(sc.name, async () => {
        const before = page.problems.length;
        await page.load();
        if (sc.home) { await page.chooseYear(2026); await page.click('#home-' + sc.home); }
        await page.fill(Object.assign({ year: 2026, deps: [] }, sc));
        if (sc.status) await page.click('#fs-' + sc.status);
        for (const [id, v] of Object.entries(sc.x || {})) await page.type(id, v);
        await page.click('#tab-next'); await page.settle();
        await nxdCloseAll();
        for (const [id, v] of Object.entries(sc.next)) await page.type(id, v);
        await page.blur(); await page.settle();
        // OS6 (a): the switch is in plain view in the "New York State" group, on the tables by default, in no fold.
        assert.deepStrictEqual([await page.evalJs("document.getElementById('s0-pp-how-tables').checked"), await page.evalJs("document.getElementById('s0-pp-how-flat').checked"),
          await nxdInView('s0-pp-how-tables'), await page.evalJs("!!document.getElementById('s0-pp-how').closest('details')"), await page.evalJs("document.getElementById('s0-pp-how').closest('.nx-gov').id")],
        [true, false, true, false, 's0-pp-ny'], 'tables picked, in plain view in the New York State group');
        await page.click('#s0-pp-how-flat'); await page.settle();
        assert.deepStrictEqual(JSON.parse(await page.evalJs("JSON.stringify([document.getElementById('s0-pp-how-tables').checked, document.getElementById('s0-pp-how-flat').checked, document.getElementById('s0-nx-flat').checked])")), [false, true, true]);
        // OS13: no percent box and no tax box to type.
        assert.strictEqual(await page.evalJs("['s0-nx-flat-pct', 's0-nx-flat-wh'].every(id => document.getElementById(id).type === 'hidden')"), true, 'no box to type');
        const nx = await nxdNow();
        assert.deepStrictEqual(nx.input.spouses[0].nextYear.nyFlat, sc.want, 'nyFlat sent');
        const { plan } = await nxdCheck('flat');
        const t = plan.returns[0].ny, F = t.people.find(f => f.spouse === 0).flat;
        assert.strictEqual(t.status, sc.nyStatus || 'INCREASE');
        assert.strictEqual(F.percentNow, null, 'nothing typed');
        assert.strictEqual(F.decimals, 2, 'two decimals');
        const q = (F.percentWrite / 10000).toFixed(2) + '%';
        assert.ok(/^\d+\.\d\d%$/.test(q), q);
        const row = JSON.parse(await page.evalJs("JSON.stringify([...document.querySelectorAll('#s0-pp-ny-rows [data-nx-pp]')].map(d => [d.querySelector('dt').textContent, d.querySelector('dd').textContent]))"));
        assert.deepStrictEqual(row, [['Flat percentage', q]], 'the New York State group holds only the percent');
        if (sc.key === 'case22') {
          const r1 = JSON.parse(await page.evalJs("JSON.stringify([...document.querySelectorAll('#s1-pp-ny-rows [data-nx-pp]')].map(d => d.querySelector('dt').textContent))"));
          assert.deepStrictEqual(r1, ['Filing status', 'Allowances', 'Extra per paycheck'], 'the other job stays on the tables');
        }
        if (sc.home === 'NYC') {
          const rc = JSON.parse(await page.evalJs("JSON.stringify([...document.querySelectorAll('#s0-pp-nyc-rows [data-nx-pp]')].map(d => d.querySelector('dt').textContent))"));
          assert.deepStrictEqual(rc, ['Filing status', 'Allowances', 'Extra per paycheck'], 'the city group');
        }
        const text = await page.evalJs("document.getElementById('sec-w4').textContent.replace(/\\s+/g, ' ')");
        assert.ok(!text.includes('If your payroll accepts two decimals'), 'no two-decimal hint (OS13)');
        // 20.8.12 A3 N3 (in place of OS13's rounding line and P14's pay base line): one note per flat person in "Details", with the
        // one-decimal percent rounded up only when it differs.
        const notes = await nxdNotes();
        const q1 = Math.ceil(F.percentWrite / 1000) * 1000, q1t = (q1 / 10000).toFixed(1) + '%';
        assert.deepStrictEqual(notes.filter(n => n[0] === 'N3'), [['N3', 'New York State: the page works out your percent on 2027 pay after 401(k) and other amounts taken out before tax, ' +
          'as New York\'s tables do. It does not say whether your employer may use a percent.' + (q1 === F.percentWrite ? '' : ' If your payroll takes only one decimal, enter ' + q1t + '.')]], 'N3: ' + JSON.stringify(notes));
        await nxdCloseAll();
        if (sc.shot) {
          try {
            for (const W of [1280, 360]) {
              await page.call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 768 });
              await page.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
              await page.settle();
              const m = await nxdLayout(W, '#nx-pay dt, #nx-pay dd, #nx-pay h4, .nx-seg label, .nx-seg legend');
              assert.ok(m.W === W && m.sw <= W && !m.bad.length && !m.cut.length, `${W}px: ${JSON.stringify(m)}`);
              const { data } = await page.call('Page.captureScreenshot', { captureBeyondViewport: true, format: 'png',
                clip: JSON.parse(await page.evalJs(`(() => { const a = document.getElementById('s0-pp-block').getBoundingClientRect(), b = document.getElementById('nx-result-panel').getBoundingClientRect();
                  const top = Math.min(a.top, b.top), bottom = Math.max(a.bottom, b.bottom);
                  return JSON.stringify({ x: 0, y: top + scrollY - 8, width: innerWidth, height: Math.ceil(bottom - top) + 16, scale: 1 }); })()`)) });
              fs.writeFileSync(path.join(ROOT, 'tests', 'screenshots', `ny-flat-case19-${W}-light.png`), Buffer.from(data, 'base64'));
            }
          } finally { await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
        }
        // Saved: the same next-year input after a reload, the switch on the percent, and no fold opened (OS11, OS12).
        await page.load({ keep: true }); await page.settle();
        assert.deepStrictEqual((await nxdNow()).input, nx.input, 'restored after reload');
        assert.deepStrictEqual([await page.evalJs("document.getElementById('s0-pp-how-flat').checked"), await page.evalJs("document.getElementById('s0-nx-flat').checked"),
          await page.evalJs("!!document.querySelector('#nx-money[open], #nx-m-pay[open], #nx-m-give[open], #nx-rest[open]')")], [true, true, false]);
        assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
        assert.deepStrictEqual(page.requests.filter(u => !/^(file:|data:|about:)/.test(u)), [], 'no network requests');
      });
    }

    console.log('Plan for next year: one screen (20.8.11)');
    // NP12, NP21: the audit household with only the other steps filled; on "Plan for 2027" only the paychecks are typed, and nothing is
    // pressed. The big answer, the table and every payroll field equal a direct engine call on the page's X'; with the other-state answers
    // blank, New Jersey waits (OS9a); answering "No" for both shows the full answer.
    await test('one screen: the audit household, only the paychecks typed, no press: big answer, table and every payroll field from the engine; New Jersey waits until "No" is answered', async () => {
      const before = page.problems.length;
      await nxdAuditPage();
      await page.type('s0-nx-paychecks', '26'); await page.type('s1-nx-paychecks', '24');
      await nxdWait();
      assert.strictEqual(await nxdMode(), 'auto');
      assert.strictEqual(await page.evalJs("!!document.querySelector('#nx-money[open], #nx-m-pay[open], #nx-m-give[open], #nx-rest[open]')"), false, 'the sections closed');
      const a = await nxdCheck('answers blank');
      assert.deepStrictEqual([...a.waiting], ['0.nj'], 'New Jersey waits on the question');
      assert.strictEqual(a.want.cells['0.nj.after'], 'not counted yet');
      assert.ok(a.want.wait && (await nxdInView('nx-wait-line')), 'the waiting line is in view');
      // Every form box the routine fills holds an entry; none is in view (OS1).
      assert.strictEqual(await page.evalJs("TaxUI.NX_IDS.filter(id => /-(w4-status|it-status|it-line1|w4-step4c|it-line3)$/.test(id)).every(id => document.getElementById(id).value !== '')"), true, 'boxes filled');
      assert.strictEqual(await page.evalJs("TaxUI.NX_IDS.filter(id => /-nx-(w4|it|nj)-/.test(id)).some(id => { const e = document.getElementById(id); return !!e && e.getClientRects().length > 0; })"), false, 'no form box shown (20.8.12 Part A)');
      // Both questions in view, blank; "No" for each.
      for (const i of [0, 1]) {
        assert.ok(await nxdInView(`s${i}-pp-oq-no`), `person ${i}: the question in view`);
        assert.strictEqual(await page.evalJs(`document.getElementById('s${i}-pp-oq-yes').checked || document.getElementById('s${i}-pp-oq-no').checked`), false, 'blank');
      }
      await page.click('#s0-pp-oq-no'); await page.settle();
      const half = await nxdCheck('one answered');
      assert.strictEqual(half.nx.input.spouses[0].nextYear.otherStateTax, 'no');
      await page.click('#s1-pp-oq-no'); await page.settle();
      const b = await nxdCheck('both answered');
      assert.strictEqual(b.waiting.size, 0, 'nothing waits');
      assert.ok(/^(\$[\d,]+ (back|to pay)|\$0)$/.test(b.want.cells['0.nj.after']), 'New Jersey counted: ' + b.want.cells['0.nj.after']);
      assert.strictEqual(await page.evalJs("!!document.getElementById('nx-wait-line')"), false, 'no waiting line');
      for (const i of [0, 1]) assert.strictEqual(await page.evalJs(`document.getElementById('s${i}-pp-oth-none').hidden ? null : document.getElementById('s${i}-pp-oth-none').textContent`), 'Nothing to enter for New Jersey.');
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
    });

    // OS3, OS3a, OS3b, NP16, NP21: next year's pay, the health plans per paycheck box and donations edited; each tag follows the rule and the
    // big answer moves with X', equal to a direct engine call each time.
    await test('one screen: next year\'s pay, health plans per paycheck and donations edited; tags, notes and the big answer move with the engine', async () => {
      const before = page.problems.length;
      await nxdAuditPage({ 's0-health': '3,000', 'donations': '1,000' });
      await page.type('s0-nx-paychecks', '26'); await page.type('s1-nx-paychecks', '24'); await page.blur(); await page.settle();
      await page.click('#s0-pp-oq-no'); await page.settle(); await page.click('#s1-pp-oq-no'); await page.settle();
      const tag = id => page.evalJs(`document.getElementById(${JSON.stringify(id + '-tag')}).textContent`);
      const note = id => page.evalJs(`document.getElementById(${JSON.stringify(id + '-note')}).textContent`);
      const big = () => page.evalJs("document.querySelector('#nx-headline [data-nx]').textContent");
      // Untouched: the defaults, "same as 2026"; the health plans box shows roundHalfUp(300,000, 26) cents and X' carries 3000 exactly.
      assert.strictEqual(await page.evalJs("document.getElementById('s0-nx-hpp').value"), '115.38');
      assert.deepStrictEqual([await tag('s0-nx-hpp'), await note('s0-nx-hpp')], ['same as 2026', '$3,000 a year']);
      const s0 = await nxdCheck('untouched');
      assert.strictEqual(s0.nx.input.spouses[0].healthPremiums, 3000, 'not 26 x 115.38');
      let last = await big();
      // The pay: 115,000 to 119,600, "+4.0%" on the keystroke, before the run.
      await page.type('s0-nx-pay', '119,600');
      assert.strictEqual(await tag('s0-nx-pay'), nxdTag(11500000, 11960000, 2026));
      assert.strictEqual(await tag('s0-nx-pay'), '+4.0%');
      await nxdWait();
      const p = await nxdCheck('pay');
      assert.strictEqual(p.nx.input.spouses[0].salary, 119600);
      assert.notStrictEqual(await big(), last, 'the big answer moves with the pay'); last = await big();
      // Health plans: 130.00 per paycheck, 26 paychecks: 3380 a year, "+12.7%".
      await page.type('s0-nx-hpp', '130.00');
      assert.strictEqual(await tag('s0-nx-hpp'), nxdTag(300000, 338000, 2026));
      assert.strictEqual(await tag('s0-nx-hpp'), '+12.7%');
      await page.blur(); await page.settle();
      assert.strictEqual(await note('s0-nx-hpp'), '$3,380 a year');
      const h = await nxdCheck('health plans');
      assert.strictEqual(h.nx.input.spouses[0].healthPremiums, 3380);
      assert.notStrictEqual(await big(), last, 'the big answer moves with the health plans'); last = await big();
      // Donations: 1,000 to 1,500, "+50.0%".
      await page.type('nxa-don', '1,500');
      assert.strictEqual(await tag('nxa-don'), nxdTag(100000, 150000, 2026));
      await page.blur(); await page.settle();
      const d = await nxdCheck('donations');
      assert.strictEqual(d.nx.input.donations, 1500);
      assert.notStrictEqual(await big(), last, 'the big answer moves with the donations');
      // This year's input never changes; the typed figure is saved (OS3b: healthPerPaycheck, not the yearly amount).
      assert.strictEqual((await page.pageInput()).spouses[0].healthPremiums, 3000);
      const file = JSON.parse(await page.evalJs("TaxUI.exportText(2026, '2026-12-18')"));
      assert.strictEqual(file.years['2026'].you.nextYear.healthPerPaycheck, 130);
      assert.ok(!/month/i.test(await page.evalJs("document.getElementById('sec-w4').textContent")), 'no text says "month"');
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
    });

    // OS8 with 20.8.12 AR2 (NP24): saved data written before 2026-12-18, in each of the old modes, built in the page's saved shape (key
    // nj-ny-tax-calculator, version 3, one set of fields per year) and loaded: the page plans with its own entries ("auto"); the kept mode
    // and form boxes are written back unchanged and never sent; the plan equals the engine's on X'.
    await test('one screen: saved data from before the change, "new" with form boxes or copied forms with no mode, plans with the routine and keeps the old entries unsent', async () => {
      const before = page.problems.length;
      await nxdAuditPage();
      await page.type('s0-nx-paychecks', '26'); await page.type('s1-nx-paychecks', '24'); await page.blur(); await page.settle();
      const base = JSON.parse(await page.evalJs('JSON.stringify(TaxUI.formFields())'));
      const routine = JSON.parse(await page.evalJs("JSON.stringify(Object.fromEntries(TaxUI.NX_IDS.map(id => [id, document.getElementById(id) ? document.getElementById(id).value : ''])))"));
      const plainX = JSON.parse(await page.evalJs('JSON.stringify(TaxUI.w4NextNow().input)'));
      assert.strictEqual(routine['s0-nx-w4-status'], 'joint', 'the routine filled the boxes');
      const key = await page.evalJs('TaxUI.STORAGE_KEY'), version = await page.evalJs('TaxUI.STORAGE_VERSION');
      assert.deepStrictEqual([key, version], ['nj-ny-tax-calculator', 3]);
      const loadSaved = async fields => {
        await page.load();
        await page.evalJs(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify({ version, year: 2026, tab: 'next', open: {}, results: {}, years: { 2026: fields } }))}), true`);
        await page.load({ keep: true }); await page.settle();
      };
      const exported = async () => { const f = JSON.parse(await page.evalJs("TaxUI.exportText(2026, '2026-12-18')")); assert.ok(f.years['2026'] && f.years['2026'].you, 'exported: ' + JSON.stringify(f).slice(0, 600)); return f.years['2026'].you.nextYear || {}; };
      const box = id => page.evalJs(`document.getElementById(${JSON.stringify(id)}).value`);
      // (a) "new" with its form boxes: the page's own entries are sent; the saved mode and boxes are written back as saved.
      await loadSaved(Object.assign({}, base, routine, { 'nx-mode': 'new', 's0-nx-w4-step4c': '100' }));
      assert.deepStrictEqual([await nxdMode(), await page.evalJs('TaxUI.nxKeptMode()')], ['auto', 'new']);
      const na = await nxdCheck('saved "new"');
      assert.deepStrictEqual(na.nx.input, plainX, 'X\' is the routine\'s, not the saved box');
      assert.strictEqual(await page.evalJs("!!document.getElementById('nx-attn')"), false, 'no attention line');
      const ea = await exported();
      assert.deepStrictEqual([ea.formsMode, ea.w4.step4c], ['new', 100], 'the kept mode and box are written back');
      // (b) copied forms and no mode: planned the same; "What to enter in your payroll"; the copied boxes written back, no mode.
      const copied = { 's0-nx-w4-status': 'joint', 's1-nx-w4-status': 'joint', 's0-nx-it-status': 'married', 's0-nx-it-line1': '1', 's1-nx-it-status': 'married', 's1-nx-it-line1': '0' };
      const b = Object.assign({}, base, copied); delete b['nx-mode'];
      await loadSaved(b);
      assert.strictEqual(await nxdMode(), 'auto');
      const nb = await nxdCheck('saved copied forms');
      assert.deepStrictEqual(nb.nx.input, plainX, 'X\' is the routine\'s');
      assert.strictEqual(await page.evalJs("document.getElementById('nx-pay-h').textContent"), 'What to enter in your payroll');
      const eb = await exported();
      assert.deepStrictEqual([eb.formsMode, eb.w4.status, eb.it2104.line1], [undefined, 'joint', 1], 'written as before: no mode, the copied boxes');
      // (c) no plan entries at all: "auto", the routine fills the boxes on load, the fill-in list asks for the paychecks.
      await loadSaved(Object.fromEntries(Object.entries(base).filter(([id]) => !/^(s[01]-nx|s[01]-nxa|nxa|nx-)/.test(id))));
      assert.strictEqual(await nxdMode(), 'auto');
      assert.deepStrictEqual([await box('s0-nx-w4-status'), await box('s1-nx-w4-status'), await box('s0-nx-it-status'), await box('s0-nx-it-nypct')], ['joint', 'joint', 'married', '100'], 'the routine\'s entries');
      const nc = await nxdCheck('saved with no plan entries');
      assert.ok(!nc.want.ready, 'the fill-in list: no paychecks yet');
      const ec = await exported();
      assert.deepStrictEqual([ec.formsMode, (ec.w4 || {}).status], [undefined, undefined], '"auto" writes no mode and no form box');
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
    });

    console.log('Plan for next year: partway through 2027 (20.8.12)');
    // RY-A typed into the real page as a person would: the household, the paychecks, "No" to the other-state question, then "Details" and
    // "Advanced: partway through 2027" opened by their summaries and the three boxes typed. Every shown number is checked against the
    // worked case and against the engine's own catch-up (withholdingPlan) on the page's X' with the stub RY5 describes.
    await test('partway through 2027, worked case RY-A: single, New York job, 10 paychecks left, $10,400 and $4,300 so far: Step 4(c) $24, about $603 back, every table cell', async () => {
      const before = page.problems.length;
      await page.load();
      await page.fill({ year: 2026, deps: [], f: { 's0-work': 'NY', 's0-salary': '120,000', 'wh-fed': '17,000', 'wh-ny': '6,500' } });
      await page.click('#fs-single');
      await page.click('#tab-next'); await page.settle();
      await nxdCloseAll();
      await page.type('s0-nx-paychecks', '26'); await page.blur(); await page.settle();
      await nxdAnswerOther('s0-nx-other', 'no'); await nxdWait(); await page.settle();
      const full = await nxdCheck('full year');
      const fullPay = await nxdReadPayroll();
      assert.strictEqual(fullPay[0].fed.find(r => r[2] === 's0-nx-w4-step4c')[1], '$1', 'RY-D: the full-year plan');
      const x = full.nx.input, sent = await page.pageInput();
      // The area, opened as a person would.
      await page.click('#nx-rest > summary'); await page.settle();
      assert.strictEqual(await page.evalJs("document.querySelector('#nx-rest > summary').textContent"), 'Already partway through 2027?');
      await page.type('s0-nxy-left', '10'); await page.type('s0-nxy-fed', '10,400'); await page.type('s0-nxy-ny', '4,300');
      await page.blur(); await nxdWait(); await page.settle();
      assert.strictEqual(await page.evalJs("document.querySelector('#nx-rest > summary').textContent"), 'Already partway through 2027?in use');
      // Nothing sent changes: X and X' (RY11, RY5).
      assert.deepStrictEqual(await page.pageInput(), sent, 'X unchanged');
      assert.deepStrictEqual((await nxdNow()).input, x, 'X\' unchanged');
      // The engine's catch-up on X' with the stub of RY5, worked here: x_ij from the page's own paycheck amounts is the engine's (RY4).
      const xc = JSON.parse(JSON.stringify(x)), I = Engine._internal, g = Math.round(12000000 / 26);
      const fedPer = Math.min(...[false, true].map(r => I.fedPaycheck(2027, g, 26, 'single', false, 0, 0, 0, 100, r)));
      const nyPer = I.nysPaycheck(2027, g, 26, 'single', 0, 0, 10000).total;
      assert.strictEqual(Math.floor((fedPer * 26 + 50) / 100), full.plan.returns[0].fed.projected, 'RY4 (2): federal run check');
      assert.strictEqual(Math.floor((nyPer * 26 + 50) / 100), full.plan.returns[0].ny.projected, 'RY4 (2): New York State run check');
      xc.spouses[0].paystub = { frequency: 'biweekly', checksLeft: 10, payPerCheck: g / 100, withheldToDate: { fed: 10400, ny: 4300 }, withheldPerCheck: { fed: fedPer / 100, ny: nyPer / 100 } };
      const wp = Engine.computeTaxes(xc).withholdingPlan, R = wp.returns[0];
      assert.strictEqual(R.status, 'READY');
      // The answer: label, amount and every cell, from the worked case and from the catch-up.
      const dom = JSON.parse(await page.evalJs(`JSON.stringify({ label: document.getElementById('nx-big-lbl').textContent,
        shown: Object.fromEntries([...document.querySelectorAll('#nx-headline [data-nx]')].map(e => [e.getAttribute('data-nx'), e.textContent])),
        cells: Object.fromEntries([...document.querySelectorAll('#nx-sum [data-nx-cell]')].map(e => [e.getAttribute('data-nx-cell'), e.textContent])),
        line: document.getElementById('nx-rest-line').hidden ? null : document.getElementById('nx-rest-line').textContent,
        penalty: !!document.getElementById('nx-penalty-line'),
        notes: [...document.querySelectorAll('#nx-adds [data-nx-note]')].map(e => [e.getAttribute('data-nx-note'), e.textContent]) })`));
      assert.strictEqual(dom.label, 'When you file for 2027 in 2028, counting what was taken out so far');
      assert.deepStrictEqual(dom.shown, { result: 'about $603 back' });
      assert.deepStrictEqual(dom.cells, { '0.fed.tax': '$17,290', '0.fed.taken': '$17,290', '0.fed.after': '$0', '0.ny.tax': '$6,069', '0.ny.taken': '$6,672', '0.ny.after': '$603 back',
        '0.nj.tax': '$0', '0.nj.taken': '$0', '0.nj.after': '$0' });
      assert.strictEqual(money(-(R.fed.balance_after + R.ny.balance_after)), '$603', 'the catch-up\'s balances');
      assert.strictEqual(dom.line, 'For your remaining 10 paychecks in 2027, with every field set as listed:');
      assert.strictEqual(dom.penalty, false, 'no penalty line without a direct payment');
      assert.deepStrictEqual(dom.notes, [['N2', 'About $603 more than needed is taken out for New York State tax, which these entries do not lower; it comes back when you file.']]);
      // The payroll list: Step 4(c) is the listed $1 plus the catch-up's extra per paycheck ($23); line 3 stays $0.
      const pay = await nxdReadPayroll();
      const extra = R.fed.people.find(q => q.spouse === 0).extra_per_check;
      assert.strictEqual(extra, 23);
      assert.deepStrictEqual(pay[0].fed.find(r => r[2] === 's0-nx-w4-step4c'), ['Extra per paycheck', '$24', 's0-nx-w4-step4c']);
      assert.deepStrictEqual(pay[0].ny.find(r => r[2] === 's0-nx-it-line3'), ['Extra per paycheck', '$0', 's0-nx-it-line3']);
      assert.strictEqual(await page.evalJs("document.getElementById('s0-nx-w4-step4c').value"), '1', 'RY10: the form box keeps the full-year plan');
      // 1280 and 360: nothing past the edge in the step with the area open and filled.
      try {
        for (const W of [1280, 360]) {
          await page.call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 768 });
          await page.settle();
          const m = await nxdLayout(W, '#nx-rest label, #nx-rest-line, #nx-pay dt, #nx-pay dd, #nx-headline');
          assert.ok(m.W === W && m.sw <= W && !m.bad.length && !m.cut.length, `${W}px: ${JSON.stringify(m)}`);
        }
      } finally { await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
      // Saved and exported only while typed (RY12); the area starts closed after a reload, with the same answer.
      await page.load({ keep: true }); await page.settle(); await nxdWait(); await page.settle();
      assert.strictEqual(await page.evalJs("document.getElementById('nx-rest').open"), false, 'closed after a reload');
      assert.strictEqual(await page.evalJs("document.querySelector('#nx-headline [data-nx]').textContent"), 'about $603 back');
      const ny0 = JSON.parse(await page.evalJs("TaxUI.exportText(2026, '2026-12-18')")).years['2026'].you.nextYear;
      assert.deepStrictEqual([ny0.paychecksLeft, ny0.takenOutSoFar], [10, { fed: 10400, ny: 4300 }]);
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
    });

    // docs/spec.md 20.8.13: the per-person table on a joint return, typed in as a person would, against a direct engine call on the page's X'.
    await test('per person on a joint return (20.8.13 NP35, NP36): New Jersey home, New York and New Jersey jobs; every amount from the engine, the income tax lines add up to the table; 1280 and 390', async () => {
      const before = page.problems.length;
      await page.load();
      await page.fill({ year: 2026, deps: [], f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '140,000', 's1-salary': '90,000', 's0-k401': '10,000', 's1-k401': '5,000',
        's0-health': '2,600', 's1-hsa': '2,000', 'wh-fed': '26,000', 'wh-ny': '7,000', 'wh-nj': '2,000' } });
      await page.click('#tab-next'); await page.settle();
      await nxdCloseAll();
      await page.type('s0-nx-paychecks', '26'); await page.type('s1-nx-paychecks', '26'); await page.blur(); await page.settle();
      await nxdAnswerOther('s0-nx-other', 'no'); await nxdWait(); await page.settle();
      const { nx, call } = await nxdCheck('joint');
      assert.deepStrictEqual([await nxdInView('nx-money-bar'), await nxdInView('nx-money')], [false, true], 'the section closed: the bar is not in view');
      await page.click('#nx-money > summary'); await page.settle();
      const dom = JSON.parse(await page.evalJs(`JSON.stringify((() => { const t = document.querySelector('#nx-adds table.nx-pp');
        return { heads: t ? [...t.querySelectorAll('thead th')].map(e => e.textContent) : null,
          rows: t ? Object.fromEntries([...t.querySelectorAll('tbody tr')].map(r => [r.getAttribute('data-nx-pp-row'), [...r.children].map(c => c.textContent)])) : null,
          cells: Object.fromEntries([...document.querySelectorAll('#nx-sum [data-nx-cell]')].map(e => [e.getAttribute('data-nx-cell'), e.textContent])),
          money: Object.fromEntries([...document.querySelectorAll('#nx-adds [data-nx-money]')].map(e => [e.getAttribute('data-nx-money'), e.textContent])) }; })())`));
      const v = call.values, x = nx.input, sx = ['_a', '_b'], I = Engine._internal;
      assert.deepStrictEqual(dom.heads, ['Amount', 'You', 'Spouse']);
      const minus = n => money(n ? -n : 0);   // spec 26 DB4
      const want = { pay: ['Pay', money(140000), money(90000)] };
      want.pretax = ['Taken out before tax', ...[0, 1].map(i => minus(Math.round(x.spouses[i].salary) - v['fed_wages' + sx[i]]))];
      want.ssmed = ['Social Security and Medicare', ...[0, 1].map(i => minus(v['ss' + sx[i]] + v['medicare' + sx[i]]))];
      const leave = i => ['ny_sdi', 'ny_pfl', 'nj_ui', 'nj_tdi', 'nj_fli'].reduce((a, k) => a + v[k + sx[i]], 0);
      want.leave = ['Disability, family leave and unemployment', minus(leave(0)), minus(leave(1))];
      for (const k of ['pay', 'pretax', 'ssmed', 'leave']) assert.deepStrictEqual(dom.rows[k], want[k], k);
      // Spec 26 DB2: the rows of the bar from the engine's values; they add up to the whole income.
      const mine = v.take_home + v.health_fsa_total, asideAmt = 10000 + 5000 + 2600 + 2000;
      assert.deepStrictEqual(dom.money, { mine: money(mine), fed: money(v.fed_total_tax), state: money(v.ny_tax + v.nj_total_tax), payroll: money(v.payroll_total), aside: money(asideAmt) });
      assert.strictEqual(mine + v.total_tax + asideAmt, v.gross_income, 'the rows add up');
      // Income tax: each person's yearly amount from the section 19 functions at the listed entries (20.5.1), rounded to add up to the cell.
      const rhu = (a, b) => Math.floor((2 * a + b) / (2 * b)), c = d => Math.round((Number(d) || 0) * 100);
      const bases = i => { const s = x.spouses[i], P = s.nextYear.paychecks, g = rhu(c(s.salary), P), k4 = rhu(c(s.k401), P);
        const cafe = rhu(c(s.healthPremiums), P) + rhu(c(s.healthFsa), P) + rhu(c(s.hsa), P); return { P, wFed: Math.max(0, g - k4 - cafe), wNj: Math.max(0, g - k4), cafe }; };
      const yearly = (i, k) => { const b = bases(i), ny = x.spouses[i].nextYear;
        if (k === 'fed') { const w = ny.w4; return b.P * Math.min(...[false, true].map(r => I.fedPaycheck(2027, b.wFed, 26, w.status, w.step2 === true, c(w.step3), c(w.step4a), c(w.step4b), c(w.step4c), r))); }
        if (k === 'ny') { const t = ny.it2104; return i === 0 ? b.P * I.nysPaycheck(2027, b.wFed, 26, t.status === 'married' ? 'married' : 'single', t.line1 || 0, c(t.line3), Math.round((t.nyPercent == null ? 100 : t.nyPercent) * 100)).total : 0; }
        if (i !== 1) return 0;
        const j = ny.njw4, rt = j.rate || ([1, 3].includes(j.filingBox) ? 'A' : 'B'), one = w => I.njPaycheck(w, 26, rt, j.line4 || 0, c(j.line5), 2027).total;
        return b.P * (b.cafe > 0 ? Math.min(one(b.wNj), one(Math.max(0, b.wNj - b.cafe))) : one(b.wNj)); };
      const names = { fed: 'Federal income tax', ny: 'New York State income tax', nj: 'New Jersey income tax' };
      for (const k of ['fed', 'ny', 'nj']) {
        const K = Number(dom.cells['0.' + k + '.taken'].replace(/[$,]/g, '')) - (k === 'fed' ? v.fed_addl_medicare_withheld : 0), cents = [yearly(0, k), yearly(1, k)];
        assert.strictEqual(Math.floor((cents[0] + cents[1] + 50) / 100), K, k + ': the engine\'s own functions give the cell');
        const row = dom.rows['tax-' + k], got = row.slice(1).map(s => -Number(s.replace(/[$,]/g, '')) || 0);
        assert.strictEqual(row[0], names[k]);
        assert.strictEqual(got[0] + got[1], K, k + ': the two add up to the cell');
        [0, 1].forEach(i => assert.ok([Math.floor(cents[i] / 100), Math.ceil(cents[i] / 100)].includes(got[i]), k + ' person ' + i + ': ' + got[i] + ' from ' + cents[i]));
      }
      try {
        for (const W of [1280, 390]) {
          await page.call('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 768 });
          await page.settle();
          // Spec 26 DB4: the fold opened once, then each side of the switch.
          if (!(await nxdInView('nx-m-pay')) || !(await page.evalJs("document.getElementById('nx-m-pay').open"))) await page.click('#nx-m-pay > summary');
          for (const [view, table] of [['c', 'nx-tk'], ['y', 'nx-pp']]) {
            await page.click(`[data-nx-view="${view}"]`); await page.settle();
            const m = await nxdLayout(W, `#nx-adds table.${table} td, #nx-adds table.${table} tbody th, #nx-adds .nx-mrow > summary`);
            assert.ok(m.W === W && m.sw <= W && !m.bad.length && !m.cut.length, `${W}px ${view}: ${JSON.stringify(m)}`);
          }
        }
      } finally { await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
      // docs/spec.md 20.8.14: the take-home table, each line recomputed here from X', PARAMS[2027] and the section 19 functions (TH3).
      const tk = JSON.parse(await page.evalJs(`JSON.stringify((() => { const t = document.querySelector('#nx-adds table.nx-tk');
        return t ? { heads: [...t.querySelectorAll('thead th')].map(e => e.textContent),
          rows: Object.fromEntries([...t.querySelectorAll('tbody tr')].map(r => [r.getAttribute('data-nx-tk-row'), [...r.children].map(c => c.textContent)])),
          cents: Object.fromEntries([...t.querySelectorAll('tbody tr')].map(r => [r.getAttribute('data-nx-tk-row'), [...r.querySelectorAll('td')].map(c => Number(c.getAttribute('data-cents')))])) } : null; })())`));
      assert.ok(tk, 'the take-home table shows');
      assert.deepStrictEqual(tk.heads, ['Each paycheck', 'You', 'Spouse']);
      const PR = Engine.PARAMS[2027].payroll, R6 = (a, rate) => rhu(a * Math.round(rate * 1e6), 1e6);
      const per = i => { const s = x.spouses[i], P = s.nextYear.paychecks, b = bases(i), g = rhu(c(s.salary), P), pre = g - b.wFed, w = g - b.cafe;
        const ssmed = R6(Math.min(w, PR.ssBase * 100), PR.ssRate) + R6(w, PR.medicareRate);
        const leave = i === 0 ? Math.min(R6(g, PR.nyDblRate), rhu(c(PR.nyDblAnnualMax), 26)) + Math.min(R6(g, PR.nyPflRate), c(PR.nyPflMax))
          : rhu(R6(Math.min(c(s.salary), PR.njUiBase * 100), PR.njUiRate) + R6(Math.min(c(s.salary), PR.njUiBase * 100), PR.njWfRate) +
            R6(Math.min(c(s.salary), PR.njTdiFliBase * 100), PR.njTdiRate) + R6(Math.min(c(s.salary), PR.njTdiFliBase * 100), PR.njFliRate), P);
        const tax = ['fed', 'ny', 'nj'].reduce((a, k) => a + yearly(i, k) / P, 0);
        return { pay: g, pretax: pre, ssmed, leave, 'tax-fed': yearly(i, 'fed') / P, 'tax-ny': yearly(i, 'ny') / P, 'tax-nj': yearly(i, 'nj') / P, take: g - pre - ssmed - leave - tax }; };
      const tw = [per(0), per(1)];
      const tlabels = { pay: 'Pay', pretax: 'Taken out before tax', ssmed: 'Social Security and Medicare', leave: 'Disability, family leave and unemployment', 'tax-fed': names.fed, 'tax-ny': names.ny, 'tax-nj': names.nj, take: 'Take-home pay' };
      for (const k of Object.keys(tlabels)) { assert.deepStrictEqual(tk.cents[k], [tw[0][k], tw[1][k]], 'take-home ' + k); assert.strictEqual(tk.rows[k][0], tlabels[k]); }
      // Spec 26 DB5: the dollars shown add up, pay and take-home rounded.
      const shownD = k => tk.rows[k].slice(1).map(s => Number(s.replace(/[$,]/g, '')));
      for (const i of [0, 1]) {
        assert.strictEqual(Object.keys(tlabels).filter(k => k !== 'take').reduce((a, k) => a + shownD(k)[i], 0), shownD('take')[i], 'the dollars add up');
        for (const k of ['pay', 'take']) assert.strictEqual(shownD(k)[i], Math.floor((tw[i][k] + 50) / 100), k);
      }
      // Single: no yearly table and no switch; the contributions are a line of "Paycheck taxes" (spec 26 DB3).
      await page.click('#fs-single'); await page.settle(); await nxdWait(); await page.settle();
      assert.deepStrictEqual(JSON.parse(await page.evalJs("JSON.stringify([!!document.querySelector('#nx-adds table.nx-pp, #nx-adds [data-nx-view]'), document.querySelector('#nx-m-payroll tbody tr:nth-child(2)').textContent])")),
        [false, 'Disability and family leave' + money((await nxdNow()).values[0].ny_sdi_a + (await nxdNow()).values[0].ny_pfl_a)], 'single: the line, no table');
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
    });

    console.log('NY 2026 gifts and NJ no-tax threshold');
    await test('2026 New York itemizer with donations: every engine call sends the floor option false; totals equal the engine and the reference', async () => {
      const i = SCENARIOS.findIndex(x => x.year === 2026 && /^2026 itemizers: property tax, mortgage, big donations$/.test(x.name));
      const sc = SCENARIOS[i], input = inputs[i];
      await page.load(); await page.fill(sc);
      await page.evalJs(`(() => { const E = window.TaxEngine, real = E.computeTaxes; window.__opts = [];
        E.computeTaxes = function (inp) { window.__opts.push(JSON.stringify(inp.options)); return real.apply(E, arguments); }; return true; })()`);
      await page.type('donations', '25,000');
      await page.evalJs(`(() => { const r = document.getElementById('donations-range'); r.value = '28000';
        r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      await page.type('donations', '30,000'); await page.blur(); await page.openAll();
      const opts = JSON.parse(await page.evalJs('JSON.stringify(window.__opts)'));
      assert.ok(opts.length > 10, 'engine calls seen: ' + opts.length);
      for (const o of opts) assert.deepStrictEqual(JSON.parse(o), OPTIONS);
      assert.deepStrictEqual((await page.pageInput()).options, OPTIONS);
      const dom = await page.read(), eng = Engine.computeTaxes(input).values;
      const withFloor = Engine.computeTaxes(Object.assign({}, input, { options: Object.assign({}, OPTIONS, { ny2026CharityUsesFederalFloor: true }) })).values;
      assert.ok(withFloor.ny_tax > eng.ny_tax, `the option matters here: New York ${withFloor.ny_tax} with the floor vs ${eng.ny_tax}`);
      for (const k of ['total_tax', 'ny_tax', 'fed_total_tax', 'nj_total_tax', 'donation_savings']) assert.strictEqual(dom.keys[k], expectedText(k, eng[k], eng), k);
      for (const k of ['total_tax', 'ny_tax', 'nj_total_tax', 'fed_total_tax']) assert.strictEqual(ref[i].values[k], eng[k], `reference ${k}`);
      const noDon = Engine.computeTaxes(withoutDonations(input)).values;
      assert.strictEqual(dom.donation.ny, changeText(noDon.ny_tax - eng.ny_tax), '"By tax" New York row');
    });
    await test('New Jersey income $18,000 with one child: New Jersey tax at most $0 and the no-tax line; $20,500 has neither', async () => {
      for (const year of [2025, 2026]) {
        for (const [name, low] of [['New Jersey income $18,000, one child', true], ['New Jersey income just above $20,000, one child', false]]) {
          const i = SCENARIOS.findIndex(x => x.name === `${year} ${name}`), input = inputs[i];
          await page.load(); await page.fill(SCENARIOS[i]);
          const dom = await page.read(), eng = Engine.computeTaxes(input).values;
          assert.strictEqual(dom.keys.nj_total_tax, money(eng.nj_total_tax), `${year} ${name}: New Jersey row`);
          if (low) {
            assert.ok(eng.nj_total_tax <= 0 && eng.nj_tax_before_credits === 0, `${year}: ${eng.nj_total_tax}`);
            assert.strictEqual(dom.njMethod, NJ_NO_TAX_LINE);
            assert.strictEqual(dom.keys.nj_uses_property_deduction, 'None');
          } else {
            assert.ok(eng.nj_tax_before_credits > 0, `${year}: ${eng.nj_tax_before_credits}`);
            assert.ok(!dom.text.includes(NJ_NO_TAX_LINE), `${year}: line must not show above $20,000`);
          }
        }
      }
    });

    console.log('Less common situations: extra Social Security');
    // Typed as a user would: the household, the status, then the boxes in the folded section (reveal opens it).
    async function ssFill(sc) {
      await page.load();
      await page.fill({ year: sc.year, f: sc.f });
      if (sc.status) await page.click('#fs-' + sc.status);
      for (const [id, v] of Object.entries(sc.more || {})) await page.type(id, v);
      await page.blur();
      let split = '';
      for (let i = 0; i < 100 && (split = await page.evalJs("document.getElementById('band').getAttribute('data-split')")) !== 'done'; i++) await page.settle();
      assert.strictEqual(split, 'done', 'automatic split finished');
      await page.openAll();
    }
    const ssCents = t => { const m = /^(-?)\$([\d,]+)(?:\.(\d\d))?$/.exec(t); assert.ok(m, 'not page money: ' + t); return (m[1] ? -1 : 1) * (Number(m[2].replace(/,/g, '')) * 100 + Number(m[3] || 0)); };
    const ssBalance = t => t.startsWith('$0, nothing') ? 0 : t.startsWith('Refund of ') ? -ssCents(t.slice(10)) : ssCents(t.replace(/^(You owe|Owes) /, ''));
    const ssLines = () => page.evalJs(`JSON.stringify({ back: (document.getElementById('ss-back') || {}).textContent || null, split: (document.getElementById('ss-split') || {}).textContent || null,
      open: document.getElementById('sec-ss').open, allRow: [...document.querySelectorAll('#all-numbers tr')].filter(r => /^Extra Social Security coming back/.test(r.textContent.trim())).map(r => r.textContent.replace(/\\s+/g, ' ').trim()) })`).then(JSON.parse);
    // Shown parts of the federal balance add up to it to the cent: tax - extra Medicare taken out - taken out - extra Social Security.
    function ssAddsUp(dom, label) {
      const k = dom.keys;
      const parts = ssCents(k.fed_total_tax) - ssCents(k.fed_addl_medicare_withheld) - ssCents(k.fed_withheld) - ssCents(k.fed_excess_ss_credit);
      assert.strictEqual(parts, ssBalance(k.fed_balance), `${label}: ${k.fed_total_tax} - ${k.fed_addl_medicare_withheld} - ${k.fed_withheld} - ${k.fed_excess_ss_credit} vs ${k.fed_balance}`);
    }
    const SS_SCENARIOS = [
      { name: 'case 1: 2025 single, two jobs in one salary of $190,000, $11,780 entered: $861.80 back', year: 2025, status: 'single',
        f: { 's0-work': 'NY', 's0-salary': '190,000', 'wh-fed': '40,000' }, more: { 's0-ssw': '11,780' }, credit: 861.8, sent: [11780, undefined] },
      { name: 'case 20: 2025 single, salary $100,000 leaves out a job: the second check note on your box', year: 2025, status: 'single',
        f: { 's0-work': 'NY', 's0-salary': '100,000', 'wh-fed': '12,000' }, more: { 's0-ssw': '11,780' }, credit: 861.8, sent: [11780, undefined],
        note: ['s0-ssw', 'The Social Security you entered for you ($11,780.00) is more than the $6,200.00 the calculator works out from your salary, so if you had more than one job, enter the total pay from all jobs as the salary.'] },
      { name: '2026 joint, both above the maximum, cents on yours: each part shown', year: 2026,
        f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '220,000', 's1-salary': '200,000', 'wh-fed': '60,000' }, more: { 's0-ssw': '13,640.55', 's1-ssw': '12,000' },
        credit: 2762.55, sent: [13640.55, 12000], split: 'You: $2,201.55. Your spouse: $561.00.' },
      { name: '2026 married filing separately, only your spouse entered $12,439: $1,000.00 on your spouse\'s return only', year: 2026, status: 'separate',
        f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '200,000', 's1-salary': '200,000', 'wh-fed': '30,000' }, more: { 'sp-wh-fed': '30,000', 's1-ssw': '12,439' },
        credit: 1000, sent: [undefined, 12439], perReturn: [0, 1000], split: 'All on your spouse\'s return.' }
    ];
    for (const sc of SS_SCENARIOS) {
      await test(sc.name, async () => {
        const before = page.problems.length;
        await ssFill(sc);
        const sent = await page.pageInput();
        assert.deepStrictEqual(sent.spouses.map(s => s.socialSecurityWithheld), sc.sent, 'boxes reached the engine under the right key');
        const res = Engine.computeTaxes(sent), eng = res.values;
        assert.strictEqual(eng.fed_excess_ss_credit, sc.credit, 'engine credit');
        const dom = await page.read();
        assert.strictEqual(dom.counts.fed_excess_ss_credit, 1, 'credit shown once');
        assert.ok(!dom.hidden.includes('fed_excess_ss_credit'), 'credit visible');
        const separate = sc.status === 'separate', one = sc.status === 'single' || sc.status === 'hoh';
        for (const k of ['fed_excess_ss_credit', 'fed_balance', 'fed_total_tax', 'fed_withheld', 'fed_addl_medicare_withheld']) {
          assert.strictEqual(dom.keys[k], expectedText(k, eng[k], eng, separate), `${k}: page "${dom.keys[k]}" vs engine ${eng[k]}`);
        }
        for (const [k, t] of dom.copies) assert.strictEqual(t, dom.keys[k], `copy of ${k}`);
        ssAddsUp(dom, sc.name);
        if (!separate && !one) checkShown(dom, sent, eng, null, sc.name);
        const lines = await ssLines();
        assert.strictEqual(lines.back, 'Extra Social Security coming back: ' + centsMoney(sc.credit));
        assert.strictEqual(lines.split, sc.split || null, 'parts line');
        // Federal column only; the New York and New Jersey columns show the page's not-applicable mark.
        assert.deepStrictEqual(lines.allRow, ['Extra Social Security coming back' + centsMoney(sc.credit) + '--'], 'its own row in All the numbers');
        assert.strictEqual(lines.open, true, 'the section holds an entry, so it is open');
        if (sc.split && !separate) {
          assert.strictEqual(dom.keys.fed_excess_ss_credit_a, centsMoney(eng.fed_excess_ss_credit_a));
          assert.strictEqual(dom.keys.fed_excess_ss_credit_b, centsMoney(eng.fed_excess_ss_credit_b));
          assert.strictEqual(ssCents(dom.keys.fed_excess_ss_credit_a) + ssCents(dom.keys.fed_excess_ss_credit_b), ssCents(dom.keys.fed_excess_ss_credit), 'parts add up');
        }
        if (separate) {
          const r = JSON.parse(await page.evalJs(READ_RETURNS));
          for (const i of [0, 1]) {
            const w = res.returns[i].values;
            assert.strictEqual(w.fed_excess_ss_credit, sc.perReturn[i]);
            assert.deepStrictEqual(r.cells[i + ':fed_excess_ss_credit'], [centsMoney(sc.perReturn[i])], `return ${i} credit`);
            assert.deepStrictEqual(r.cells[i + ':fed_balance'], [expectedText('fed_balance', w.fed_balance, w, true)], `return ${i} balance`);
            assert.strictEqual(Math.round(w.fed_total_tax * 100) - Math.round(w.fed_withheld * 100) - Math.round(w.fed_addl_medicare_withheld * 100) - Math.round(w.fed_excess_ss_credit * 100),
              Math.round(w.fed_balance * 100), `return ${i} adds up`);
          }
          for (const [k, t] of r.copies) assert.strictEqual(t, r.cells[k][0], 'per-return copy ' + k);
        }
        await checkEngineWarnings(page, dom, res.warnings);
        if (sc.note) {
          assert.ok(dom.warnings.includes(sc.note[1]), 'note text: ' + JSON.stringify(dom.warnings));
          await page.click('#sec-ss > summary');
          assert.strictEqual(await page.evalJs("document.getElementById('sec-ss').open"), false);
          await page.click('#tab-income');
          await page.openChecks();
          await page.click(`#checks li[data-field="${sc.note[0]}"] .check-link`);
          assert.deepStrictEqual(JSON.parse(await page.evalJs(`JSON.stringify([document.getElementById('sec-ss').open, document.activeElement.id,
            document.querySelector('[role=tab][aria-selected=true]').id])`)), [true, sc.note[0], 'tab-paid'], 'the note opens the section and focuses the box');
          assert.ok(await page.evalJs(`!!document.querySelector('#${sc.note[0]}-msg .confirm-box')`), 'a check note can be confirmed');
        } else assert.deepStrictEqual(res.warnings.filter(w => /Social Security withheld/.test(w)), [], 'no note');
        assert.deepStrictEqual(page.problems.slice(before), [], 'console errors or exceptions');
      });
    }
    await test('an amount owed becomes a refund: 2026 single, $13,299 entered ($1,860.00 back)', async () => {
      const f = { 's0-work': 'NY', 's0-salary': '200,000' };
      await ssFill({ year: 2026, status: 'single', f });
      const tax = Engine.computeTaxes(await page.pageInput()).values.fed_total_tax;
      const wh = Math.round(tax - 1000);
      await page.type('wh-fed', wh.toLocaleString('en-US')); await page.blur(); await page.openAll();
      const owed = await page.read(), owedEng = Engine.computeTaxes(await page.pageInput()).values;
      assert.ok(owedEng.fed_balance > 0 && owed.keys.fed_balance === expectedText('fed_balance', owedEng.fed_balance, owedEng) && /^You owe /.test(owed.keys.fed_balance), owed.keys.fed_balance);
      await page.type('s0-ssw', '13,299'); await page.blur(); await page.openAll();
      const sent = await page.pageInput(), eng = Engine.computeTaxes(sent).values, dom = await page.read();
      assert.strictEqual(sent.spouses[0].socialSecurityWithheld, 13299);
      assert.strictEqual(eng.fed_excess_ss_credit, 1860);
      assert.ok(eng.fed_balance < 0, 'now a refund: ' + eng.fed_balance);
      assert.strictEqual(dom.keys.fed_balance, expectedText('fed_balance', eng.fed_balance, eng));
      assert.ok(/^Refund of /.test(dom.keys.fed_balance));
      assert.strictEqual(dom.keys.fed_excess_ss_credit, '$1,860.00');
      for (const k of ['total_tax', 'take_home', 'fed_total_tax', 'ny_balance', 'nj_balance']) assert.strictEqual(dom.keys[k], owed.keys[k], k + ' unchanged by the credit');
      ssAddsUp(dom, 'owed to refund');
    });
    await test('extra Social Security: reload restores the entry and opens the section; Clear empties it; the older saved data loads blank', async () => {
      await ssFill(SS_SCENARIOS[0]);
      const before = await page.read();
      await page.load({ keep: true }); await page.openAll();
      assert.strictEqual(await page.evalJs("document.getElementById('s0-ssw').value"), '11,780');
      assert.strictEqual(await page.evalJs("document.getElementById('sec-ss').open"), true);
      const after = await page.read();
      assert.deepStrictEqual(after.keys, before.keys, 'same numbers after reload');
      await page.clearViaMenu(); await page.settle();
      assert.deepStrictEqual(JSON.parse(await page.evalJs("JSON.stringify([document.getElementById('s0-ssw').value, document.getElementById('sec-ss-sum').textContent])")), ['', 'Not entered']);
      await page.evalJs(`localStorage.setItem('nj-ny-tax-calculator', ${JSON.stringify(JSON.stringify({ version: 3, year: 2026, tab: 'paid', open: {}, results: {}, years: { 2026: { 's0-salary': '99,000', 'wh-fed': '12,000' } } }))}), true`);
      await page.load({ keep: true });
      assert.deepStrictEqual(JSON.parse(await page.evalJs("JSON.stringify([document.getElementById('s0-ssw').value, document.getElementById('s1-ssw').value, document.getElementById('sec-ss').open, 'socialSecurityWithheld' in TaxUI.gatherInput().spouses[0]])")),
        ['', '', false, false]);
    });

    console.log('Interactions');
    await test('switching the year changes results; switching back restores them', async () => {
      const sc = SCENARIOS.find(x => x.year === 2026 && /high earners/.test(x.name));
      await page.load(); await page.fill(sc);
      const a = await page.read();
      await page.chooseYear(2025);
      assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2025, f: {} }), '2025 starts empty');
      await page.click('#copy-year');                  // the same household, copied into 2025
      await page.openAll();
      const b = await page.read();
      assert.notStrictEqual(b.keys.total_tax, a.keys.total_tax, 'total tax did not change with the year');
      const in2025 = Object.assign(intendedInput(sc), { year: 2025 });
      assert.deepStrictEqual(await page.pageInput(), in2025);
      checkShown(b, in2025, Engine.computeTaxes(in2025).values, runReference([in2025])[0].values, '2025 after switch');
      await page.chooseYear(2026);
      const c = await page.read();
      assert.deepStrictEqual(c.keys, a.keys, 'switching back did not restore the results');
      assert.strictEqual(c.text, a.text);
    });

    await test('removing a dependent updates the results', async () => {
      const sc = SCENARIOS.find(x => x.year === 2025 && /four dependents/.test(x.name));
      await page.load(); await page.fill(sc);
      const before = await page.read();
      await page.click('button[data-step="dep-college"][data-delta="-1"]');   // one fewer college student
      const input = intendedInput(sc); input.dependents.splice(input.dependents.findIndex(d => d.student), 1);
      assert.deepStrictEqual(await page.pageInput(), input);
      const after = await page.read();
      assert.notStrictEqual(after.keys.total_tax, before.keys.total_tax, 'total tax did not change');
      checkShown(after, input, Engine.computeTaxes(input).values, runReference([input])[0].values, 'after removing a dependent');
    });

    await test('clearing every field returns all results to zero without errors', async () => {
      const before = page.problems.length;
      const sc = SCENARIOS.find(x => x.year === 2026 && /commas and cents/.test(x.name));
      await page.load(); await page.fill(sc);
      await page.click('button[data-step="dep-adult"][data-delta="1"]');
      for (const id of MONEY_IDS.concat(COUNT_IDS)) await page.clearField(id);
      await page.blur();
      await page.openAll();
      const input = await page.pageInput();
      for (const sp of input.spouses) {
        assert.ok(sp.salary === 0 && sp.k401 === 0 && sp.healthPremiums === 0);
        assert.deepStrictEqual(sp.withheld, { fed: null, ny: null, nj: null });
      }
      assert.deepStrictEqual(input.dependents, []);
      const dom = await page.read();
      const eng = Engine.computeTaxes(input).values;
      checkShown(dom, input, eng, runReference([input])[0].values, 'cleared form');
      const ALLOWANCES = new Set(['fed_std_deduction', 'nj_exemptions']);   // fixed allowances, not results
      for (const [k, v] of Object.entries(eng)) {
        if (ALLOWANCES.has(k)) continue;
        if (typeof v === 'number') assert.strictEqual(v, 0, `engine ${k} is ${v} on a cleared form`);
        if (!(k in dom.keys)) continue;
        assert.ok(/^(\$0|0\.0%|0\.00%|\$0, nothing owed or refunded|Standard deduction|None|no change)$/.test(dom.keys[k]),
          `${k} shows "${dom.keys[k]}" on a cleared form`);
      }
      assert.deepStrictEqual(dom.warnings, []);
      assert.deepStrictEqual(page.problems.slice(before), []);
    });

    await test('New York withholding field hides when neither spouse works in New York, and its entry is not sent', async () => {
      const sc = { year: 2026, f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '110,000', 's1-salary': '60,000', 'wh-fed': '15,000', 'wh-ny': '6,000' } };
      await page.load(); await page.fill(sc);
      const nyHidden = () => page.evalJs("document.getElementById('wh-ny').offsetParent === null");
      assert.strictEqual(await nyHidden(), false, 'New York field visible while a spouse works in New York');
      assert.deepStrictEqual(await page.pageInput(), intendedInput(sc));
      await page.evalJs(`(() => { const e = document.getElementById('s0-work'); e.value = 'NJ';
        e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
      assert.strictEqual(await nyHidden(), true, 'New York field hidden when nobody works in New York');
      const nj = { year: 2026, f: Object.assign({}, sc.f, { 's0-work': 'NJ' }) };
      const input = await page.pageInput();
      assert.deepStrictEqual(input, intendedInput(nj));
      assert.deepStrictEqual(input.spouses.map(sp => sp.withheld.ny), [null, null]);
      await page.openAll();
      checkShown(await page.read(), input, Engine.computeTaxes(input).values, runReference([input])[0].values, 'New York field hidden');
    });

    await test('HSA: inputs hide for someone not working, coverage shows only with an amount, summary, over-limit check appears and clears', async () => {
      const before = page.problems.length;
      await page.load();
      const shown = id => page.evalJs(`(() => { const e = document.getElementById(${JSON.stringify(id)}); return !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length); })()`);
      await page.fill({ year: 2025, f: { 's0-salary': '150,000', 's1-salary': '90,000', 's0-k401': '20,000', 's0-health': '4,800' } });
      await page.reveal('s0-hsa');
      assert.deepStrictEqual([await shown('s0-hsa'), await shown('s1-hsa'), await shown('s0-age55'), await shown('hsa-coverage')], [true, true, true, false]);
      assert.strictEqual(await page.evalJs("document.getElementById('hsa-coverage').value"), 'family');
      await page.type('s0-hsa', '6,000'); await page.type('s1-hsa', '4,000');
      assert.strictEqual(await shown('hsa-coverage'), true, 'coverage shows once an amount is entered');
      assert.strictEqual(await page.evalJs("document.getElementById('sec-paycheck-sum').textContent"), '401(k) $20,000 · Health premiums $4,800 · HSA $10,000');
      assert.strictEqual(await page.evalJs("document.getElementById('check-pill').textContent"), '1 to check');
      assert.strictEqual(await page.evalJs("document.getElementById('sec-paycheck-status').getAttribute('data-status')"), 'caution');
      assert.ok((await page.evalJs("document.getElementById('s0-hsa-msg').textContent")).includes('above the yearly limit of $8,550'));
      const input = await page.pageInput();
      assert.deepStrictEqual(input.spouses.map(sp => [sp.hsa, sp.age55]), [[6000, false], [4000, false]]);
      const eng = Engine.computeTaxes(input);
      assert.strictEqual(eng.values.hsa_total, 8550);
      await page.openAll();
      const dom = await page.read();
      await checkEngineWarnings(page, dom, eng.warnings);
      checkHsa(dom, input, eng.values, 'over the limit');
      await page.tick('s1-age55');
      await page.type('s0-hsa', '4,550');
      assert.strictEqual(await page.evalJs("document.getElementById('check-pill').textContent"), 'All set', 'clears under the limit');
      assert.strictEqual(await page.evalJs("document.getElementById('s0-hsa-msg').textContent"), '');
      await page.choose('s1-work', 'none');
      assert.deepStrictEqual([await shown('s1-hsa'), await shown('s1-age55')], [false, false], 'hidden for someone not working');
      assert.deepStrictEqual((await page.pageInput()).spouses[1], { workState: 'none', salary: 90000, k401: 0, healthPremiums: 0, healthFsa: 0, hsa: 0, age55: false,
        withheld: { fed: null, ny: null, nj: null } });
      await page.type('s0-hsa', '0');
      assert.strictEqual(await shown('hsa-coverage'), false, 'coverage hides again at $0');
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors');
    });

    await test('HSA fields persist per year, are copied to another year and cleared; old saved data without them loads', async () => {
      const before = page.problems.length;
      const f = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '160,000', 's1-salary': '70,000', 's0-hsa': '4,000', 's1-age55': true, 's1-hsa': '1,500', 'hsa-coverage': 'self' };
      await page.load(); await page.fill({ year: 2025, f });
      const in2025 = intendedInput({ year: 2025, f });
      assert.deepStrictEqual(await page.pageInput(), in2025);
      await page.settle();
      await page.load({ keep: true });
      assert.deepStrictEqual(await page.pageInput(), in2025, 'after reload');
      assert.strictEqual(await page.evalJs("document.getElementById('s1-age55').checked"), true);
      await page.chooseYear(2026);
      assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2026, f: {} }), '2026 starts empty');
      await page.click('#copy-year');
      assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2026, f }), 'copied from 2025');
      await page.clearViaMenu();
      assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2026, f: {} }), 'cleared');
      assert.deepStrictEqual(await page.evalJs("[document.getElementById('s1-age55').checked, document.getElementById('hsa-coverage').value]"), [false, 'family']);
      await page.chooseYear(2025);
      assert.deepStrictEqual(await page.pageInput(), in2025, '2025 untouched');
      const old = { version: 3, year: 2025, tab: 'expenses', open: { 'sec-paycheck': true }, results: {},
        years: { 2025: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '99,000', 's0-k401': '5,000', 's1-salary': '40,000' } } };
      await page.evalJs(`localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(JSON.stringify(old))}), true`);
      await page.load({ keep: true });
      const loaded = await page.pageInput();
      assert.deepStrictEqual(loaded, intendedInput({ year: 2025, f: old.years[2025] }), 'old data loads with HSA 0, unchecked, Family');
      assert.ok(await page.evalJs(`!!localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`), 'not discarded');
      await page.openAll();
      checkShown(await page.read(), loaded, Engine.computeTaxes(loaded).values, null, 'old version 3 data');
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors');
    });

    await test('health FSA: a field for each person after health premiums, warnings in plain words with links, saved per year, old data loads', async () => {
      const before = page.problems.length;
      await page.load();
      const shown = id => page.evalJs(`(() => { const e = document.getElementById(${JSON.stringify(id)}); return !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length); })()`);
      await page.reveal('s0-healthfsa');
      assert.deepStrictEqual([await shown('s0-healthfsa'), await shown('s1-healthfsa')], [true, true]);
      const labels = await page.evalJs(`JSON.stringify(['s0-healthfsa', 's1-healthfsa', 'dcfsa-amount'].map(id => [document.querySelector('label[for=' + id + ']').textContent,
        (document.getElementById(id + '-hint') || {}).textContent || '']))`).then(JSON.parse);
      assert.deepStrictEqual(labels, [['Health FSA', 'Calendar-year total'], ['Health FSA', 'Calendar-year total'], ['Dependent care FSA', '']]);
      const order = await page.evalJs(`JSON.stringify([...document.querySelectorAll('#sec-paycheck fieldset')].map(fs => [...fs.querySelectorAll('input.money-input')].map(e => e.id)))`).then(JSON.parse);
      assert.deepStrictEqual(order, [['s0-k401', 's0-health', 's0-healthfsa', 's0-hsa'], ['s1-k401', 's1-health', 's1-healthfsa', 's1-hsa']]);
      assert.ok(await page.evalJs("!!document.getElementById('dcfsa-amount').closest('#sec-childcare') && !!document.getElementById('dcfsa-spouse').closest('#sec-childcare')"));
      assert.ok(!/dependent care account/i.test(await page.evalJs('document.body.textContent')), 'old wording gone');
      // Over one plan-year limit: used as entered, a note in plain words on the person's field, and a link that goes there.
      const f = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000', 's1-healthfsa': '4,000' };
      await page.fill({ year: 2025, f });
      assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2025, f }));
      assert.strictEqual(await page.evalJs("document.getElementById('s1-healthfsa-msg').textContent"), "Your spouse's health FSA is above the 2025 limit of $3,300 for one plan year. That can be right when your plan year is not the calendar year, so the amount you entered was used.");
      assert.strictEqual(await page.evalJs("document.getElementById('sec-paycheck-sum').textContent"), 'Health FSA $4,000');
      assert.ok(await page.openChecks(), 'check list opens');
      assert.ok(await page.evalJs(`[...document.querySelectorAll('#checks-drop [data-goto]')].some(e => e.getAttribute('data-goto') === 's1-healthfsa' && e.textContent.includes('health FSA is above the 2025 limit'))`), 'link to the field');
      await page.click('#checks-drop [data-goto="s1-healthfsa"]');
      assert.strictEqual(await page.evalJs('document.activeElement && document.activeElement.id'), 's1-healthfsa', 'link focuses the field');
      // With an HSA as well: the note about both.
      await page.type('s0-hsa', '2,000');
      const note = 'You entered both a health FSA and an HSA. A regular health FSA normally blocks HSA contributions for both of you. Only a limited-purpose FSA (dental and vision) allows both.';
      assert.ok((await page.evalJs("document.getElementById('checks-drop').textContent")).includes(note), 'both-entered note');
      assert.strictEqual(await page.evalJs("document.getElementById('s1-healthfsa-msg').textContent").then(t => t.includes(note)), true, 'note on the health FSA field');
      await page.clearField('s0-hsa');
      await page.type('s1-healthfsa', '3,000');
      const in2025 = await page.pageInput();
      assert.deepStrictEqual(in2025.spouses.map(sp => sp.healthFsa), [0, 3000]);
      await page.openAll();
      const eng = Engine.computeTaxes(in2025);
      checkShown(await page.read(), in2025, eng.values, runReference([in2025])[0].values, 'health FSA');
      assert.strictEqual(await page.evalJs("document.getElementById('health-fsa-numbers').textContent"), 'Health FSA from your paycheck $3,000 (you $0, your spouse $3,000)');
      // Saved per year, copied, and cleared for that year only.
      await page.settle();
      await page.load({ keep: true });
      assert.deepStrictEqual(await page.pageInput(), in2025, 'after reload');
      await page.chooseYear(2026);
      assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2026, f: {} }), '2026 starts empty');
      await page.click('#copy-year');
      assert.deepStrictEqual(await page.pageInput(), Object.assign({}, in2025, { year: 2026 }), 'copied from 2025');
      await page.clearViaMenu();
      assert.deepStrictEqual(await page.evalJs("[document.getElementById('s0-healthfsa').value, document.getElementById('s1-healthfsa').value]"), ['', '']);
      await page.chooseYear(2025);
      assert.deepStrictEqual(await page.pageInput(), in2025, '2025 untouched');
      // 2026, a plan year that is not the calendar year: 3875.50 is sent and used unchanged, with a note, not an error.
      const f26 = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000', 's0-healthfsa': '3875.50' };
      await page.fill({ year: 2026, f: f26 });
      const in2026 = await page.pageInput();
      assert.deepStrictEqual(in2026, intendedInput({ year: 2026, f: f26 }));
      assert.strictEqual(in2026.spouses[0].healthFsa, 3875.5, 'sent to the engine unchanged');
      const eng26 = Engine.computeTaxes(in2026);
      assert.strictEqual(eng26.values.health_fsa_a, 3876, 'used as entered, shown in whole dollars like every output');
      assert.strictEqual(await page.evalJs("document.getElementById('s0-healthfsa-msg').textContent"),
        'Your health FSA is above the 2026 limit of $3,400 for one plan year. That can be right when your plan year is not the calendar year, so the amount you entered was used.');
      assert.notStrictEqual(await page.evalJs("document.getElementById('sec-paycheck-status').getAttribute('data-status')"), 'problem', 'no error state');
      await page.openAll();
      checkShown(await page.read(), in2026, eng26.values, runReference([in2026])[0].values, 'health FSA above one plan-year limit');
      // Saved data from before the field existed loads with it blank.
      const old = { version: 3, year: 2025, tab: 'expenses', open: { 'sec-paycheck': true }, results: {},
        years: { 2025: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '99,000', 's0-health': '2,000', 's1-salary': '40,000', 's1-hsa': '1,000' } } };
      await page.evalJs(`localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(JSON.stringify(old))}), true`);
      await page.load({ keep: true });
      const loaded = await page.pageInput();
      assert.deepStrictEqual(loaded, intendedInput({ year: 2025, f: old.years[2025] }), 'old data loads with the health FSA blank');
      assert.deepStrictEqual(await page.evalJs("[document.getElementById('s0-healthfsa').value, document.getElementById('s1-healthfsa').value]"), ['', '']);
      assert.ok(await page.evalJs(`!!localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`), 'not discarded');
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors');
    });

    await test('"Check this" notes get an "I checked this, it is right" box: keyboard, status, pill, saved per year, no layout shift, 1280 and 390', async () => {
      const before = page.problems.length;
      const f26 = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000', 's0-healthfsa': '3875.50' };
      const note = 'Your health FSA is above the 2026 limit of $3,400 for one plan year. That can be right when your plan year is not the calendar year, so the amount you entered was used.';
      const FIELD_BOX = '#s0-healthfsa-msg .confirm-box';
      const state = () => page.evalJs(`JSON.stringify((() => { const box = document.querySelector(${JSON.stringify(FIELD_BOX)});
        const msg = document.querySelector('#s0-healthfsa-msg .msg'), next = document.getElementById('s0-hsa');
        const label = box && box.closest('label'), text = label && label.querySelector('.confirm-text');
        const r = label ? label.getBoundingClientRect() : null;
        return { box: !!box, checked: box ? box.checked : null, type: box ? box.type : null, inLabel: !!label, labels: box ? box.labels.length : 0,
          aria: box ? box.getAttribute('aria-label') : null, words: text ? getComputedStyle(text, '::after').content : null,
          msgText: document.getElementById('s0-healthfsa-msg').textContent, msgClass: msg ? msg.className : null,
          msgColor: msg ? getComputedStyle(msg).color : null, muted: getComputedStyle(document.querySelector('.sec-sum')).color,
          msgH: msg ? Math.round(msg.getBoundingClientRect().height * 10) / 10 : 0, nextTop: Math.round((next.getBoundingClientRect().top + window.scrollY) * 10) / 10,
          labelRight: r ? r.right : 0, labelW: r ? r.width : 0, pageW: document.documentElement.scrollWidth,
          status: document.getElementById('sec-paycheck-status').getAttribute('data-status'), statusText: document.getElementById('sec-paycheck-status').textContent,
          tab: document.getElementById('tab-expenses-status').getAttribute('data-status'),
          pill: document.getElementById('check-pill').textContent,
          focus: document.activeElement && document.activeElement.classList.contains('confirm-box') ? document.activeElement.getAttribute('data-where') : null }; })())`).then(JSON.parse);
      const space = async () => {
        await page.call('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32, text: ' ' });
        await page.call('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
      };
      const saved = () => page.evalJs(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`).then(JSON.parse);
      for (const [W, H, mobile] of [[1280, 900, false], [390, 844, true]]) {
        await page.call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile });
        try {
          await page.load();
          await page.fill({ year: 2026, f: f26 });
          await page.reveal('s0-healthfsa');
          const input = await page.pageInput();
          const numbers = await page.read();
          await page.evalJs(`document.querySelector(${JSON.stringify(FIELD_BOX)}).focus(), true`);
          const a = await state();
          assert.deepStrictEqual([a.box, a.checked, a.type, a.inLabel, a.labels, a.aria, a.words], [true, false, 'checkbox', true, 1, 'I checked this, it is right', '"I checked this, it is right"'], W + ': ' + JSON.stringify(a));
          assert.deepStrictEqual([a.msgText, a.msgClass, a.status, a.statusText, a.tab, a.pill], [note, 'msg lvl-caution', 'caution', 'Check this', 'caution', '1 to check'], JSON.stringify(a));
          assert.ok(a.labelW > 0 && a.labelRight <= W && a.pageW <= W, `${W}: box fits: ${JSON.stringify(a)}`);
          // Keyboard: Space on the focused box.
          await space();
          const b = await state();
          assert.deepStrictEqual([b.checked, b.msgClass, b.status, b.statusText, b.tab, b.pill, b.focus], [true, 'msg lvl-confirmed', 'ok', 'Looks good', 'ok', 'All set', 'field'], JSON.stringify(b));
          assert.strictEqual(b.msgText, note, 'note still shown');
          assert.strictEqual(b.msgColor, b.muted, 'muted like other quiet text');
          assert.notStrictEqual(a.msgColor, b.msgColor, 'highlight color removed');
          assert.deepStrictEqual([b.msgH, b.nextTop], [a.msgH, a.nextTop], 'no layout shift');
          assert.ok(await page.evalJs(`document.querySelector('#s0-healthfsa-msg .msg svg path').getAttribute('d') === 'M5 12.5l4.5 4.5L19 7.5'`), 'check mark');
          assert.deepStrictEqual(await page.pageInput(), input, 'engine input unchanged');
          assert.deepStrictEqual(await page.read().then(d => [d.keys, d.lines, d.donation]), [numbers.keys, numbers.lines, numbers.donation], 'every number unchanged');
          // Unchecking restores (reading every tab above moved focus away); checking again with a real click.
          await page.evalJs(`document.querySelector(${JSON.stringify(FIELD_BOX)}).focus(), true`);
          const a2 = await state();
          await space();
          const c = await state();
          assert.deepStrictEqual([c.checked, c.msgClass, c.status, c.pill, c.msgH, c.nextTop], [false, 'msg lvl-caution', 'caution', '1 to check', a.msgH, a2.nextTop]);
          await page.click(FIELD_BOX);
          assert.strictEqual((await state()).status, 'ok');
        } finally { await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
      }
      // Saved with 2026 and kept after reload.
      await page.settle();
      assert.deepStrictEqual((await saved()).years['2026'].confirmed, [{ kind: 'health-fsa-limit', field: 's0-healthfsa', text: note }]);
      await page.load({ keep: true });
      await page.reveal('s0-healthfsa');
      assert.deepStrictEqual(await state().then(s => [s.checked, s.status, s.pill]), [true, 'ok', 'All set'], 'after reload');
      // Per year: 2025 with an amount over its own limit is unchecked, and 2026 keeps its box.
      await page.fill({ year: 2025, f: f26 });
      await page.reveal('s0-healthfsa');
      assert.deepStrictEqual(await state().then(s => [s.box, s.checked, s.status]), [true, false, 'caution'], '2025');
      await page.chooseYear(2026);
      await page.reveal('s0-healthfsa');
      assert.strictEqual((await state()).checked, true, '2026 kept');
      // Under the limit the note goes; back above it, the box is unchecked again.
      await page.type('s0-healthfsa', '1,000');
      assert.strictEqual((await state()).box, false);
      await page.type('s0-healthfsa', '3875.50');
      assert.deepStrictEqual(await state().then(s => [s.checked, s.status]), [false, 'caution'], 'comes back unchecked');
      // The box in the check list does the same, and keeps focus.
      assert.ok(await page.openChecks());
      assert.strictEqual(await page.evalJs("document.querySelectorAll('#checks .lvl-problem .confirm-box').length"), 0);
      await page.evalJs("document.querySelector('#checks-drop .confirm-box').focus(), true");
      await space();
      const l = await state();
      assert.deepStrictEqual([l.checked, l.status, l.pill, l.focus], [true, 'ok', 'All set', 'list']);
      assert.ok(await page.evalJs("document.querySelector('#checks-drop li.lvl-confirmed .confirm-box').checked"));
      // Clear removes it.
      await page.evalJs("document.getElementById('check-pill').focus(), true");
      await page.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await page.call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await page.clearViaMenu();
      assert.ok(!(await saved()).years['2026'], '2026 cleared');
      await page.fill({ year: 2026, f: f26 });
      await page.reveal('s0-healthfsa');
      assert.deepStrictEqual(await state().then(s => [s.checked, s.status]), [false, 'caution'], 'unchecked after Clear');
      // An error gets no box.
      await page.type('interest', 'abc');
      assert.ok(await page.evalJs("!document.querySelector('#interest-msg .confirm-box') && !!document.querySelector('#interest-msg .lvl-problem')"), 'no box on an error');
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors');
    });

    await test('input labels and hints use everyday words: no form names, numbers or boxes', async () => {
      await page.load();
      await page.evalJs("document.querySelectorAll('#inputs details').forEach(d => { d.open = true; }), true");
      // Less common situations is checked on its own below: since SS 13 (docs/spec.md 17.10) it names no form at all.
      const text = (await page.evalJs(`[...document.querySelectorAll('#inputs label, #inputs .hint, #inputs legend, #inputs h2, #inputs h3, #inputs summary')]
        .filter(e => !e.closest('#sec-ss') && !e.closest('#nx-pay') && !e.closest('#nx-people')).map(e => (e.id ? '#' + e.id + ' ' : '') + e.textContent).join(' | ')`))
        // #nx-people: the routine's form boxes, page state that is never shown (20.8.12 AR1). The button's hint (21.5 L2) speaks of the forms' boxes; it sat inside "Your forms" until 20.8.10 K1 moved it above the result.
        // docs/spec.md 20.8 S18 names the W-2 under Tax already taken out; the plan's forms fold names the forms (S7) on purpose.
        .split('For all of 2026: the year-to-date amounts on your last 2026 pay stub, or your W-2. The plan for 2027 uses these.').join(' ');
      for (const t of ['Federal income tax', 'New Jersey income tax', 'Qualified dividends']) {
        assert.ok(text.includes(t), 'missing label: ' + t);
      }
      for (const word of ['W-2', '1099', 'box ', 'Form ']) assert.ok(!text.includes(word), `"${word}" in a visible input label or hint: ` + text.slice(Math.max(0, text.indexOf(word) - 200), text.indexOf(word) + 60));
      const ss = await page.evalJs("document.getElementById('sec-ss').textContent.replace(/\\s+/g, ' ')");
      for (const word of ['W-2', '1099', 'box ', 'Form ']) assert.ok(!ss.includes(word), `"${word}" in Less common situations`);
    });

    console.log('Sections, checks and saved open state');
    const openState = () => page.evalJs(`JSON.stringify(Object.fromEntries([...document.querySelectorAll('details')]
      .map(d => [d.id && !d.getAttribute('data-open-key') ? d.id : d.getAttribute('data-open-key'), d.open])))`).then(JSON.parse);

    await test('section summaries show what is entered, and the empty wording when blank', async () => {
      await page.load();
      const sums = () => page.evalJs(`JSON.stringify(Object.fromEntries([...document.querySelectorAll('.sec-sum')].map(e => [e.id, e.textContent])))`).then(JSON.parse);
      assert.deepStrictEqual(await sums(), { 'sec-about-sum': 'Living in New Jersey · Married filing jointly', 'sec-jobs-sum': 'You $0 in New York · Spouse $0 in New Jersey', 'sec-deps-sum': 'None', 'sec-donations-sum': 'None',
        'sec-paycheck-sum': 'None', 'sec-childcare-sum': 'None', 'sec-home-sum': 'None', 'sec-invest-sum': 'None', 'sec-withheld-sum': 'Not entered', 'sec-ss-sum': 'Not entered' });
      await page.fill({ year: 2026, f: { 's0-salary': '180,000', 's1-salary': '95,000', 'donations': '5,000', 's0-k401': '23,500', 's1-health': '4,800',
        'childcare': '12,000', 'dcfsa-amount': '5,000', 'property-tax': '14,000', 'mortgage': '9,000', 'interest': '8,200',
        'wh-fed': '41,000', 'wh-ny': '9,800', 'wh-nj': '2,100' }, deps: [{ age: '2' }, { age: '8' }] });
      assert.deepStrictEqual(await sums(), { 'sec-about-sum': 'Living in New Jersey · Married filing jointly', 'sec-jobs-sum': 'You $180,000 in New York · Spouse $95,000 in New Jersey',
        'sec-deps-sum': '2 kids: 1 under 6, 1 age 6 to 12', 'sec-donations-sum': '$5,000', 'sec-paycheck-sum': '401(k) $23,500 · Health premiums $4,800',
        'sec-childcare-sum': '$12,000 paid · $5,000 dependent care FSA', 'sec-home-sum': 'Property tax $14,000 · Mortgage interest $9,000',
        'sec-invest-sum': '$8,200 total', 'sec-withheld-sum': 'Federal $41,000 · New York $9,800 · New Jersey $2,100', 'sec-ss-sum': 'Not entered' });
      // Picking a home and a status changes the About you summary; the Income summary does not repeat them.
      await page.click('#home-NYC'); await page.click('#fs-separate'); await page.settle();
      const after = await sums();
      assert.deepStrictEqual([after['sec-about-sum'], after['sec-jobs-sum']], ['Living in New York City · Married filing separately', 'You $180,000 in New York · Spouse $95,000 in New Jersey']);
    });

    await test('collapsing every input section never changes the results', async () => {
      const sc = SCENARIOS.find(x => x.year === 2026 && /full withholding/.test(x.name));
      await page.load(); await page.fill(sc);
      const before = await page.read();
      for (const id of ['sec-jobs', 'sec-deps', 'sec-donations', 'sec-paycheck', 'sec-childcare', 'sec-home', 'sec-invest', 'sec-withheld']) {
        if (await page.evalJs(`document.getElementById('${id}').open`)) await page.click(`#${id} > summary`);
      }
      await page.settle();
      const after = await page.read();
      assert.deepStrictEqual(after.keys, before.keys);
      assert.strictEqual(after.text, before.text);
      assert.deepStrictEqual(await page.pageInput(), intendedInput(sc));
    });

    await test('clicking an item in "Check your entries" opens its section and focuses the field', async () => {
      await page.load();
      await page.fill({ year: 2025, f: { 's0-salary': '150,000', 's1-salary': '90,000', 'interest': 'abc' } });
      await page.click('#sec-invest > summary');
      assert.strictEqual(await page.evalJs("document.getElementById('sec-invest').open"), false);
      const statuses = await page.evalJs(`JSON.stringify(Object.fromEntries([...document.querySelectorAll('.sec-status')].map(e => [e.id, e.getAttribute('data-status') + ':' + e.textContent])))`).then(JSON.parse);
      assert.strictEqual(statuses['sec-invest-status'], 'problem:Needs a fix');
      assert.strictEqual(statuses['sec-jobs-status'], 'ok:Looks good');
      assert.strictEqual(statuses['sec-home-status'], 'empty:Optional');
      assert.ok(await page.evalJs("document.getElementById('interest-msg').textContent.includes('This is not an amount')"), 'inline message');
      assert.strictEqual(await page.evalJs("document.getElementById('check-pill').textContent"), '1 to fix');
      assert.ok(await page.openChecks(), 'list opens below the band');
      await page.click('#checks [data-goto="interest"]');
      assert.strictEqual(await page.evalJs("document.getElementById('sec-invest').open"), true, 'section opened');
      assert.strictEqual(await page.evalJs('document.activeElement && document.activeElement.id'), 'interest', 'field focused');
      assert.strictEqual(await page.evalJs("document.getElementById('checks-drop').hidden"), true, 'list closes after the jump');
      await page.type('interest', '1,200');
      assert.strictEqual(await page.evalJs("document.getElementById('check-pill').textContent"), 'All set', 'clears once fixed');
      assert.strictEqual(await page.evalJs("document.getElementById('sec-invest-status').getAttribute('data-status')"), 'ok');
      await page.load();
      assert.strictEqual(await page.evalJs("document.getElementById('check-pill').textContent"), 'Enter a salary', 'blank form: one neutral line');
      assert.strictEqual(await page.evalJs("document.querySelectorAll('#checks li').length"), 0);
      assert.ok(await page.evalJs("[...document.querySelectorAll('.sec-status')].every(e => e.getAttribute('data-status') === 'empty')"), 'blank form: all sections gray');
      await page.click('#sec-jobs > summary');
      await page.click('#check-pill');
      assert.strictEqual(await page.evalJs('document.activeElement.id'), 's0-salary', 'blank pill jumps to the salary');
      await page.type('donations', '100');
      await page.click('#sec-jobs > summary');
      await page.openChecks();
      await page.click('#checks [data-goto="s0-salary"]');
      assert.strictEqual(await page.evalJs("document.getElementById('sec-jobs').open"), true);
      assert.strictEqual(await page.evalJs('document.activeElement.id'), 's0-salary');
    });

    await test('every collapsible keeps its open or closed state across a reload; Clear leaves them as they were', async () => {
      // docs/spec.md 23.1 and NP7: the two folds of "Compare with <Y>" keep their state only while the page is open and are never saved.
      // 20.8.11 OS12: "Details" on the plan step and every fold inside it start closed on each load and are never saved; checked below.
      const planFolds = () => page.evalJs(`JSON.stringify([...document.querySelectorAll('#nx-units details')].map(d => d.getAttribute('data-open-key') || d.id))`).then(JSON.parse);
      const savedOpenState = async () => { const o = await openState(), skip = await planFolds(); delete o.cy; delete o['cy-details']; for (const k of skip) delete o[k]; return o; };
      const planOpen = () => page.evalJs(`JSON.stringify([...document.querySelectorAll('#nx-units details')].filter(d => d.open).map(d => d.id))`).then(JSON.parse);
      const sc = SCENARIOS.find(x => x.year === 2026 && /full withholding/.test(x.name));
      await page.load();
      await page.fill(Object.assign({}, sc, { f: Object.assign({}, sc.f, { 'donations': '3,000' }) }));
      const all = await savedOpenState();
      for (const k of ['sec-jobs', 'sec-deps', 'sec-donations', 'sec-paycheck', 'sec-childcare', 'sec-home', 'sec-invest', 'sec-withheld',
        'row-fed', 'row-payroll', 'row-ny', 'row-nj', 'donations', 'notes']) assert.ok(k in all, 'collapsible missing: ' + k);
      // The "All the numbers" card itself and the income table are not collapsible; the card's table folds as "all-table" (20.8.10 K2).
      assert.ok(!('all' in all) && !('income' in all) && 'all-table' in all, 'All the numbers and the income table are not collapsible');
      // Flip a mixed set: every other one ends up open, the rest closed.
      const keys = Object.keys(all), want = {};
      keys.forEach((k, i) => { want[k] = i % 2 === 0; });
      for (const k of keys) {
        const sel = k.startsWith('sec-') ? `#${k} > summary` : `[data-open-key="${k}"] > summary`;
        if ((await savedOpenState())[k] !== want[k]) await page.click(sel);
      }
      await page.settle();
      assert.deepStrictEqual(await savedOpenState(), want, 'states set');
      await page.click('#tab-next');
      if (!(await planOpen()).includes('nx-money')) { await page.click('#nx-money > summary'); await page.settle(); }
      assert.ok((await planOpen()).includes('nx-money'), 'the first section opened');
      await page.load({ keep: true });
      assert.deepStrictEqual(await savedOpenState(), want, 'states after reload');
      assert.deepStrictEqual(await planOpen(), await page.evalJs("!!document.getElementById('nx-m-mine')") ? ['nx-m-mine'] : [], 'Details starts closed after a reload, inside it only the first row open (OS12, spec 26 DB8)');
      await page.clearViaMenu();
      await page.settle();
      const after = await savedOpenState();
      for (const [k, v] of Object.entries(after)) assert.strictEqual(v, want[k], 'kept after Clear: ' + k);
      await page.load({ keep: true });
      assert.deepStrictEqual(await savedOpenState(), after, 'same after reload');
    });

    const tabState = () => page.evalJs(`JSON.stringify({
      selected: document.querySelector('[role=tab][aria-selected=true]').id,
      focused: document.activeElement && document.activeElement.id,
      tabindex: [...document.querySelectorAll('[role=tab]')].map(t => t.getAttribute('tabindex')).join(''),
      panels: [...document.querySelectorAll('[role=tabpanel]')].filter(p => !p.hidden).map(p => p.id),
      statuses: Object.fromEntries([...document.querySelectorAll('.tab-status')].map(e => [e.id, e.getAttribute('data-status')])) })`).then(JSON.parse);

    await test('header band: compact, spans the content width at 1280px, holds the year, numbers and check pill, on every tab', async () => {
      await page.load(); await page.fill(SCENARIOS.find(x => x.year === 2026 && /full withholding/.test(x.name)));
      for (const tab of TAB_ORDER) {
        await page.click('#tab-' + tab);
        const m = JSON.parse(await page.evalJs(`JSON.stringify((() => {
          const band = document.getElementById('band').getBoundingClientRect(), wrap = document.querySelector('.band-wrap'), cs = getComputedStyle(wrap);
          const inner = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
          const inBand = id => !!document.querySelector('#band #' + id);
          return { W: window.innerWidth, band: band.width, inner, bandH: band.height, top: band.top,
            parts: ['year', 'headline', 'check-pill', 'more-btn'].every(inBand), visible: document.querySelector('#band [data-key=take_home]').offsetHeight > 0,
            inResults: !!document.querySelector('.cat-result [data-key=take_home], #band #checks') };
        })())`));
        assert.strictEqual(m.W, 1280);
        assert.ok(m.band >= 0.9 * m.inner, `${tab}: band ${m.band}px of ${m.inner}px`);
        assert.ok(m.parts && m.visible && !m.inResults, `${tab}: band contents`);
        assert.ok(m.bandH <= 96, `${tab}: band is ${m.bandH}px tall`);
      }
    });

    await test('check list opens as a dropdown below the band; the band never grows; Escape closes it', async () => {
      await page.load();
      await page.fill({ year: 2025, f: { 's0-salary': '150,000', 's1-salary': '', 'interest': 'abc', 'childcare': '5,000' } });
      const geo = () => page.evalJs(`JSON.stringify({ band: document.getElementById('band').getBoundingClientRect().height,
        bandBottom: document.getElementById('band').getBoundingClientRect().bottom, drop: document.getElementById('checks-drop').getBoundingClientRect().top,
        hidden: document.getElementById('checks-drop').hidden, expanded: document.getElementById('check-pill').getAttribute('aria-expanded'),
        pill: document.getElementById('check-pill').textContent })`).then(JSON.parse);
      const closed = await geo();
      assert.deepStrictEqual([closed.hidden, closed.expanded, closed.pill], [true, 'false', '2 to fix · 1 to check']);
      await page.click('#check-pill');
      const open = await geo();
      assert.deepStrictEqual([open.hidden, open.expanded], [false, 'true']);
      assert.strictEqual(open.band, closed.band, 'band height unchanged');
      assert.ok(open.drop >= open.bandBottom, 'list sits below the band');
      assert.strictEqual(await page.evalJs("document.querySelectorAll('#checks li').length"), 3);
      await page.evalJs("document.getElementById('check-pill').focus(), true");
      await page.call('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      await page.call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
      assert.deepStrictEqual([(await geo()).hidden, await page.evalJs('document.activeElement.id')], [true, 'check-pill']);
    });

    await test('one content column: each input tab shows its inputs, then its result card below them; nothing sticky', async () => {
      await page.load(); await page.fill(SCENARIOS.find(x => x.year === 2026 && /full withholding/.test(x.name)));
      const cards = { income: 'card-income', family: 'card-family', expenses: 'card-deductions', paid: 'card-balance' };
      for (const [tab, card] of Object.entries(cards)) {
        await page.click('#tab-' + tab);
        const m = JSON.parse(await page.evalJs(`JSON.stringify((() => {
          const panel = document.getElementById('panel-${tab}'), inputs = panel.querySelector('.cat-inputs').getBoundingClientRect();
          const c = document.getElementById('${card}'), r = c.getBoundingClientRect();
          const sticky = [...document.querySelectorAll('body *')].filter(e => ['sticky', 'fixed'].includes(getComputedStyle(e).position)).map(e => e.id || e.className);
          return { visible: c.offsetHeight > 0, below: r.top >= inputs.bottom, sameLeft: Math.abs(r.left - inputs.left) < 1, sameWidth: Math.abs(r.width - inputs.width) < 1,
            kicker: c.querySelector('.result-kicker').textContent, sticky, results: !!document.getElementById('results') };
        })())`));
        assert.ok(m.visible && m.below && m.sameLeft && m.sameWidth, `${tab}: ${JSON.stringify(m)}`);
        assert.strictEqual(m.kicker, 'Result');
        assert.deepStrictEqual(m.sticky, [], 'nothing sticky or fixed');
        assert.strictEqual(m.results, false, 'no results column');
      }
    });

    await test('year switch in the band still recalculates', async () => {
      const sc = SCENARIOS.find(x => x.year === 2026 && /full withholding/.test(x.name));
      await page.load(); await page.fill(sc);
      const a = await page.read();
      await page.chooseYear(2025);
      assert.strictEqual((await page.pageInput()).year, 2025);
      await page.click('#copy-year'); await page.openAll();
      const b = await page.read();
      assert.notStrictEqual(b.keys.total_tax, a.keys.total_tax);
      const in2025 = Object.assign(intendedInput(sc), { year: 2025 });
      checkShown(b, in2025, Engine.computeTaxes(in2025).values, null, 'after year switch in the band');
    });

    await test('tabs: click and keyboard switching, one panel at a time, roving focus', async () => {
      await page.load();
      let t = await tabState();
      assert.deepStrictEqual([t.selected, t.panels, t.tabindex], ['tab-about', ['panel-about'], '0-1-1-1-1-1-1'], 'a first visit starts on About you');
      await page.click('#tab-family');
      t = await tabState();
      assert.deepStrictEqual([t.selected, t.panels], ['tab-family', ['panel-family']]);
      const key = async k => { await page.call('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: { ArrowRight: 39, ArrowLeft: 37, Home: 36, End: 35 }[k] });
        await page.call('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k }); };
      await page.evalJs("document.getElementById('tab-family').focus(), true");
      await key('ArrowRight');
      t = await tabState();
      assert.deepStrictEqual([t.selected, t.focused], ['tab-expenses', 'tab-expenses']);
      await key('End');
      t = await tabState();
      assert.deepStrictEqual([t.selected, t.focused, t.panels], ['tab-next', 'tab-next', ['panel-next']]);
      await key('ArrowLeft');
      t = await tabState();
      assert.deepStrictEqual([t.selected, t.focused, t.panels], ['tab-full', 'tab-full', ['panel-full']]);
      assert.ok(await page.evalJs("document.getElementById('card-all').offsetHeight > 0"), 'numbers tables shown in their tab');
      assert.strictEqual(await page.evalJs("document.querySelector('#tab-full .lbl-full').textContent"), 'Full breakdown');
      assert.strictEqual(await page.evalJs("document.querySelectorAll('#tab-full svg.tab-icon').length"), 1, 'icon, no number');
      await key('ArrowRight'); await key('ArrowRight');
      assert.strictEqual((await tabState()).selected, 'tab-about', 'wraps around');
      await key('ArrowLeft');
      assert.strictEqual((await tabState()).selected, 'tab-next');
      await key('Home');
      assert.strictEqual((await tabState()).selected, 'tab-about');
      // Next walks through the categories in order, from About you; "Plan for next year" has none.
      const order = [];
      for (let i = 0; i < 6; i++) { await page.click('[role=tabpanel]:not([hidden]) .nav-btn.next'); order.push((await tabState()).selected); }
      assert.deepStrictEqual(order, ['tab-income', 'tab-family', 'tab-expenses', 'tab-paid', 'tab-full', 'tab-next']);
      assert.strictEqual(await page.evalJs("document.querySelectorAll('[role=tabpanel] .nav-btn:not(.next)').length"), 0, 'no Back buttons');
      assert.strictEqual(await page.evalJs("document.querySelectorAll('#panel-next .nav-btn').length"), 0, 'nothing after the last step');
      assert.strictEqual(await page.evalJs("document.querySelector('#panel-full .nav-btn.next').textContent"), 'Next: Plan for next year');
    });

    await test('tab status is the worst status of its sections', async () => {
      await page.load();
      await page.fill({ year: 2025, f: { 's0-salary': '150,000', 's1-salary': '90,000', 'interest': 'abc', 'childcare': '5,000', 'mortgage': '9,000' } });
      const t = await tabState();
      assert.deepStrictEqual(t.statuses, { 'tab-about-status': 'ok', 'tab-income-status': 'problem', 'tab-family-status': 'caution', 'tab-expenses-status': 'ok', 'tab-paid-status': 'empty', 'tab-next-status': 'empty' });
      assert.ok(await page.evalJs("[...document.querySelectorAll('.tab-status')].every(e => e.querySelector('svg') && e.textContent.trim().length > 3)"), 'icon plus words');
    });

    await test('"Check your entries" switches to the right tab, opens the section and focuses the field', async () => {
      await page.load();
      await page.fill({ year: 2025, f: { 's0-salary': '150,000', 's1-salary': '90,000', 'childcare': '5,000', 'wh-fed': '100', 'wh-ny': '9,000', 'wh-nj': '1,000' } });
      for (const [field, tab, sec] of [['childcare', 'tab-family', 'sec-childcare'], ['wh-fed', 'tab-paid', 'sec-withheld']]) {
        await page.click('#tab-full');
        await page.evalJs(`document.getElementById('${sec}').open = false, true`);
        await page.openChecks();
        await page.click(`#checks [data-goto="${field}"]`);
        const t = await tabState();
        assert.deepStrictEqual([t.selected, t.focused], [tab, field]);
        assert.strictEqual(await page.evalJs(`document.getElementById('${sec}').open`), true);
      }
      // Head of household with no dependent: the note links to the filing status on About you and focuses the picked choice.
      await page.click('#fs-hoh');
      await page.click('#tab-full');
      await page.evalJs("document.getElementById('sec-about').open = false, true");
      await page.openChecks();
      assert.ok(await page.evalJs("!!document.querySelector('#checks [data-goto=\"filing-status\"]')"), 'a check links to the filing status');
      await page.click('#checks [data-goto="filing-status"]');
      const t = await tabState();
      assert.deepStrictEqual([t.selected, t.panels, t.focused], ['tab-about', ['panel-about'], 'fs-hoh']);
      assert.strictEqual(await page.evalJs("document.getElementById('sec-about').open"), true);
    });

    await test('navigating between tabs never changes the results or the inputs', async () => {
      const sc = SCENARIOS.find(x => x.year === 2026 && /four dependents/.test(x.name));
      await page.load(); await page.fill(sc);
      const before = { dom: await page.read(), input: await page.pageInput() };
      for (const tab of ['full', 'paid', 'expenses', 'family', 'income']) {
        await page.click('#tab-' + tab);
        assert.deepStrictEqual(await page.pageInput(), before.input, tab);
        const dom = await page.read();
        assert.deepStrictEqual(dom.keys, before.dom.keys, tab);
      }
    });

    await test('selected tab is saved and restored; Clear keeps the selected tab', async () => {
      await page.load();
      await page.type('s0-salary', '100,000');
      await page.click('#tab-expenses');
      await page.settle();
      await page.load({ keep: true });
      assert.strictEqual((await tabState()).selected, 'tab-expenses');
      await page.click('#tab-full');
      await page.load({ keep: true });
      let t = await tabState();
      assert.deepStrictEqual([t.selected, t.panels], ['tab-full', ['panel-full']]);
      await page.clearViaMenu();
      t = await tabState();
      assert.deepStrictEqual([t.selected, t.panels], ['tab-full', ['panel-full']]);
      await page.load({ keep: true });
      assert.strictEqual((await tabState()).selected, 'tab-full');
    });

    await test('"Full breakdown" tab: Where the tax goes, then the All the numbers tables (no toggle), then What this does not cover', async () => {
      await page.load(); await page.fill(SCENARIOS.find(x => x.year === 2026 && /full withholding/.test(x.name)));
      await page.click('#tab-full');
      const m = JSON.parse(await page.evalJs(`JSON.stringify((() => {
        const top = id => document.getElementById(id).getBoundingClientRect().top;
        const card = document.getElementById('card-all').getBoundingClientRect(), panel = document.getElementById('panel-full').getBoundingClientRect();
        return { card: card.width, panel: panel.width, tag: document.getElementById('card-all').tagName,
          visible: ['card-breakdown', 'card-all', 'notes'].every(id => document.getElementById(id).offsetHeight > 0),
          order: top('card-breakdown') < top('card-all') && top('card-all') < top('notes') };
      })())`));
      assert.strictEqual(m.tag, 'SECTION', 'plain section, no toggle');
      assert.ok(m.visible && m.order, JSON.stringify(m));
      assert.ok(m.card >= 0.99 * m.panel, `card is ${m.card}px of ${m.panel}px`);
    });

    await test('the page shows no "provisional" text in any year, with everything opened', async () => {
      for (const year of [2025, 2026]) {
        const sc = SCENARIOS.find(x => x.year === year && /full withholding/.test(x.name));
        await page.load(); await page.fill(sc);
        await page.evalJs("document.querySelectorAll('details').forEach(d => { d.open = true; }), true");
        await page.settle();   // "Advanced" is filled in once it and "Details" are open (OS10)
        // docs/spec.md 20.8.11 OS1 and OS12 (c), One-screen plan 15 and 23: the heading "Plan for <Y + 1>" alone, and the "Not yet published"
        // list inside "Advanced" (plan year 2027) has no provisional mark either.
        const text = await page.evalJs("[...document.querySelectorAll('body > header, body > nav, body > main')].map(e => e.textContent).join(' ')");
        assert.ok(text.includes('What this does not cover'), 'page rendered');
        assert.ok(!/provisional/i.test(text), `${year}: provisional text on the page: ` + text.slice(Math.max(0, text.search(/provisional/i) - 160), text.search(/provisional/i) + 40));
        assert.strictEqual(await page.evalJs("document.getElementById('nx-title').textContent"), 'Plan for ' + (year + 1), `${year}: the heading alone`);
        // 20.8.12 Part A: the "Not yet published" list left with "Advanced"; the muted sentence (b) of "Details" went with spec 26.
        assert.ok(!text.includes('Not yet published'), `${year}: no "Not yet published" list`);
        const items = Engine.PARAMS[year + 1].provisionalItems || [];
        assert.ok(!text.includes('not published yet'), `${year}: no line in "Details" either (spec 26 DB7)`);
        assert.strictEqual(year === 2026, items.length > 0, `${year}: only the plan for 2027 has provisional items`);
      }
    });

    console.log('Saved state');
    await test('default view: every results section starts collapsed, but for the first row inside the closed "Details"', async () => {
      await page.load();
      const dom = await page.read();
      assert.deepStrictEqual(dom.defaultOpen, ['nx-m-mine'], 'only the first row inside the closed "Details" (spec 26 DB8)');
      assert.strictEqual(await page.evalJs("!!document.querySelector('#nx-money[open], #nx-m-pay[open], #nx-m-give[open], #nx-rest[open]')"), false);
      const open = JSON.parse(await page.evalJs("JSON.stringify([...document.querySelectorAll('#inputs details[open]')].map(d => d.id))"));
      assert.deepStrictEqual(open, ['sec-about', 'sec-jobs', 'sec-deps', 'sec-donations', 'nx-m-mine'], 'input sections open on first visit');
    });

    await test('reload restores every field, count, open section and result exactly', async () => {
      const sc = SCENARIOS.find(x => x.year === 2025 && /four dependents/.test(x.name));
      const scWithAll = Object.assign({}, sc, { f: Object.assign({}, sc.f, { 'wh-fed': '21,000.50', 'wh-nj': '0', 'donations': '4,000',
        'property-tax': '9,500', 'ord-div': '1,000', 'qual-div': '800' }), deps: sc.deps.concat([{ age: '23', student: true }, { age: '40' }]) });
      await page.load(); await page.fill(scWithAll);
      await page.click('#row-nj > summary');      // close one section again so a mix of open and closed is saved
      await page.settle();
      const before = { form: await page.formState(), dom: await page.read(), input: await page.pageInput() };
      assert.ok(before.form.open.includes('sec-invest') && before.form.open.includes('sec-withheld'), 'sections were opened while filling');
      assert.ok(!before.form.open.includes('row-nj'));
      await page.load({ keep: true });
      const after = { form: await page.formState(), dom: await page.read(), input: await page.pageInput() };
      assert.deepStrictEqual(after.input, before.input, 'engine input after reload');
      // 20.8.11 OS12: the plan step's "Details" and the folds inside it are never saved and start closed on every load.
      const PLAN_FOLDS = ['nx-money', 'nx-rest', 'nx-m-pay', 'nx-m-give', 'nx-m-mine', 'nx-m-fed', 'nx-m-state', 'nx-m-payroll', 'nx-m-aside'];
      assert.deepStrictEqual(after.form.open.filter(k => PLAN_FOLDS.includes(k) && k !== 'nx-m-mine'), [], 'plan folds closed after reload');
      after.form.open = after.form.open.filter(k => !PLAN_FOLDS.includes(k));   // the first row is open on every load (spec 26 DB8)
      before.form.open = before.form.open.filter(k => !PLAN_FOLDS.includes(k));
      assert.deepStrictEqual(after.form, before.form, 'fields, year and open sections after reload');
      assert.deepStrictEqual(after.dom.keys, before.dom.keys, 'results after reload');
      assert.strictEqual(after.dom.text, before.dom.text);
      checkShown(after.dom, after.input, Engine.computeTaxes(after.input).values, null, 'after reload');
    });

    await test('"Clear everything" empties the selected year in the form and the saved data; reload stays empty', async () => {
      const sc = SCENARIOS.find(x => x.year === 2026 && /four dependents/.test(x.name));
      await page.load(); await page.fill(sc);
      await page.settle();
      assert.ok(await page.evalJs(`JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})).years['2026'] !== undefined`), 'nothing was saved');
      await page.clearViaMenu();
      await page.settle();
      assert.deepStrictEqual(await page.evalJs(`JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})).years`), {}, 'saved fields not deleted');
      const empty = intendedInput({ year: 2026, f: {} });
      assert.deepStrictEqual(await page.pageInput(), empty);
      await page.load({ keep: true });
      assert.deepStrictEqual(await page.pageInput(), empty, 'form not empty after reload');
      const form = await page.formState();
      for (const id of MONEY_IDS) assert.strictEqual(form.fields[id], '', id);
      for (const id of COUNT_IDS) assert.strictEqual(form.fields[id], '0', id);
      checkShown(await page.read(), empty, Engine.computeTaxes(empty).values, null, 'after Clear');
    });

    console.log('Header menu and the clear dialog');
    const saved = () => page.evalJs(`localStorage.getItem(${JSON.stringify(STORAGE_KEY)})`);
    const menuState = () => page.evalJs(`JSON.stringify({ hidden: document.getElementById('more-menu').hidden, expanded: document.getElementById('more-btn').getAttribute('aria-expanded'),
      focus: document.activeElement && document.activeElement.id, dialog: document.getElementById('clear-dialog').open, checks: !document.getElementById('checks-drop').hidden })`).then(JSON.parse);
    const key = async k => { const code = { Escape: 27, Enter: 13, ArrowDown: 40, ArrowUp: 38, ArrowRight: 39, ArrowLeft: 37, Tab: 9 }[k];
      await page.call('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code: k, windowsVirtualKeyCode: code });
      if (k === 'Enter') await page.call('Input.dispatchKeyEvent', { type: 'char', key: k, text: '\r', windowsVirtualKeyCode: code });
      await page.call('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: code }); };
    const mouseAt = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await page.call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };

    await test('footer has no Clear all; the three-dot menu opens and closes by click, Escape and outside click; arrows and Enter work', async () => {
      await page.load();
      assert.strictEqual(await page.evalJs("!!document.getElementById('clear-all') || !!document.querySelector('.page-foot')"), false, 'no Clear all in the footer');
      await page.click('#more-btn');
      let m = await menuState();
      assert.deepStrictEqual([m.hidden, m.expanded, m.focus], [false, 'true', 'menu-export'], 'opens with focus on the first item');
      assert.strictEqual(await page.evalJs("document.getElementById('menu-clear').textContent"), 'Clear 2026 data');
      for (const want of ['menu-import', 'menu-clear', 'menu-export']) { await key('ArrowDown'); assert.strictEqual((await menuState()).focus, want, 'arrow keys move through the items and stay in the menu'); }
      await key('ArrowUp');
      assert.strictEqual((await menuState()).focus, 'menu-clear', 'ArrowUp wraps to the last item');
      await key('Escape');
      m = await menuState();
      assert.deepStrictEqual([m.hidden, m.expanded, m.focus], [true, 'false', 'more-btn'], 'Escape closes, focus back on the button');
      await key('ArrowDown');
      assert.deepStrictEqual([(await menuState()).hidden, (await menuState()).focus], [false, 'menu-export'], 'ArrowDown on the button opens it');
      await mouseAt(1260, 600);
      m = await menuState();
      assert.deepStrictEqual([m.hidden, m.focus], [true, 'more-btn'], 'outside click closes it');
      await page.click('#more-btn'); await page.click('#more-btn');
      assert.strictEqual((await menuState()).hidden, true, 'button toggles');
      await page.click('#more-btn');
      await key('Enter');
      m = await menuState();
      assert.deepStrictEqual([m.hidden, m.focus, await page.evalJs("document.getElementById('export-dialog').open")], [false, 'menu-export', false], 'Enter on the disabled Export does nothing');
      await key('ArrowUp');
      await key('Enter');
      m = await menuState();
      assert.deepStrictEqual([m.hidden, m.dialog, m.focus], [true, true, 'clear-cancel'], 'Enter on the item opens the dialog, Cancel focused');
      await key('Escape');
      assert.deepStrictEqual([(await menuState()).dialog, (await menuState()).focus], [false, 'more-btn']);
    });

    await test('the menu and the check list never show together', async () => {
      await page.load();
      await page.fill({ year: 2025, f: { 's0-salary': '150,000', 'interest': 'abc' } });
      await page.openChecks();
      await page.click('#more-btn');
      let m = await menuState();
      assert.deepStrictEqual([m.hidden, m.checks], [false, false], 'opening the menu closes the list');
      await page.click('#check-pill');
      m = await menuState();
      assert.deepStrictEqual([m.hidden, m.checks], [true, true], 'opening the list closes the menu');
    });

    await test('Cancel, Escape and a backdrop click leave every input and the saved data untouched', async () => {
      const sc = SCENARIOS.find(x => x.year === 2026 && /four dependents/.test(x.name));
      await page.load(); await page.fill(sc); await page.settle();
      const before = { form: await page.formState(), store: await saved() };
      for (const how of ['cancel', 'escape', 'backdrop']) {
        await page.click('#more-btn'); await page.click('#menu-clear');
        const d = JSON.parse(await page.evalJs(`JSON.stringify({ open: document.getElementById('clear-dialog').open, focus: document.activeElement.id,
          title: document.getElementById('clear-title').textContent, body: document.getElementById('clear-body').textContent,
          buttons: [...document.querySelectorAll('#clear-dialog button')].map(b => b.textContent),
          red: getComputedStyle(document.getElementById('clear-confirm')).backgroundColor, modal: document.getElementById('clear-dialog').matches(':modal') })`));
        assert.deepStrictEqual(d, { open: true, focus: 'clear-cancel', title: 'Clear 2026 data?',
          body: 'Removes every number you entered for 2026. Other years stay. This cannot be undone.', buttons: ['Cancel', 'Clear 2026'],
          red: d.red, modal: true });
        assert.ok(/^rgb\((1[5-9]\d|2\d\d), /.test(d.red), 'destructive button is red: ' + d.red);
        if (how === 'cancel') await page.click('#clear-cancel');
        else if (how === 'escape') await key('Escape');
        else await mouseAt(5, 5);
        await page.settle();
        assert.strictEqual(await page.evalJs("document.getElementById('clear-dialog').open"), false, how + ': dialog closed');
        assert.deepStrictEqual(await page.formState(), before.form, how + ': inputs changed');
        assert.strictEqual(await saved(), before.store, how + ': saved data changed');
        assert.strictEqual(await page.evalJs('document.activeElement.id'), 'more-btn', how + ': focus back on the menu button');
      }
    });

    console.log('Tax years');
    await test('year menu lists the supported years newest first and recomputes on change', async () => {
      await page.load();
      assert.deepStrictEqual(JSON.parse(await page.evalJs("JSON.stringify([...document.querySelectorAll('#year option')].map(o => o.value))")), ['2026', '2025']);
      assert.strictEqual(await page.evalJs("document.querySelector('label[for=year]').textContent"), 'Tax year');
      assert.strictEqual(await page.evalJs('document.title'), 'Tax Calculator');
      assert.strictEqual(await page.evalJs("document.querySelector('#band h1').textContent"), 'Tax Calculator');
      const sc = { year: 2025, f: { 's0-salary': '140,000', 's1-salary': '60,000', 'donations': '2,000' } };
      await page.fill(sc);
      const in2025 = intendedInput(sc);
      checkShown(await page.read(), in2025, Engine.computeTaxes(in2025).values, null, '2025 via the year menu');
      assert.strictEqual(await page.evalJs("document.getElementById('menu-clear').textContent"), 'Clear 2025 data', 'menu names the year');
    });

    await test('each year keeps its own entries across switching and reload; an empty year offers a one-click copy', async () => {
      await page.load();
      const f25 = { 's0-salary': '101,000', 's1-salary': '44,000', 'donations': '1,234.56' };
      await page.fill({ year: 2025, f: f25 });
      const in2025 = intendedInput({ year: 2025, f: f25 });
      await page.chooseYear(2026);
      assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2026, f: {} }), '2026 starts empty');
      assert.strictEqual(await page.evalJs("document.getElementById('check-pill').textContent"), 'Enter a salary', 'neutral blank state');
      assert.deepStrictEqual(JSON.parse(await page.evalJs("JSON.stringify([document.getElementById('copy-offer').hidden, document.getElementById('copy-year').textContent])")),
        [false, 'Copy your entries from 2025']);
      await page.chooseYear(2025);
      assert.deepStrictEqual(await page.pageInput(), in2025, '2025 entries back after switching');
      await page.load({ keep: true });
      assert.deepStrictEqual(await page.pageInput(), in2025, '2025 entries back after reload');
      await page.chooseYear(2026);
      await page.click('#copy-year');
      assert.deepStrictEqual(await page.pageInput(), Object.assign({}, in2025, { year: 2026 }), 'copied into 2026');
      assert.strictEqual(await page.evalJs("document.getElementById('copy-offer').hidden"), true, 'offer gone');
      await page.type('s0-salary', '105,000');
      await page.settle();
      await page.load({ keep: true });
      assert.strictEqual((await page.pageInput()).spouses[0].salary, 105000, '2026 kept after reload');
      await page.chooseYear(2025);
      assert.deepStrictEqual(await page.pageInput(), in2025, '2025 untouched by the 2026 edit');
      await page.load();
      await page.fill({ year: 2025, f: f25 });
      await page.chooseYear(2026);
      await page.click('#copy-dismiss');
      assert.strictEqual(await page.evalJs("document.getElementById('copy-offer').hidden"), true, 'dismissed');
      assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2026, f: {} }), 'never copied automatically');
    });

    await test('Clear with one year selected leaves the other year intact, in the form and in storage', async () => {
      for (const [clear, keep] of [[2025, 2026], [2026, 2025]]) {
        await page.load();
        const fk = { 's0-salary': '88,000', 'donations': '900' }, fc = { 's0-salary': '77,000', 'mortgage': '9,000' };
        await page.fill({ year: keep, f: fk });
        await page.chooseYear(clear);
        await page.fill({ year: clear, f: fc });
        await page.click('#tab-family');
        await page.settle();
        // The bar of spec 26 is there only while there is a plan, so its rows go with Clear.
        const openNow = async () => (await page.formState()).open.filter(k => !/^nx-m-/.test(k));
        const tabBefore = (await tabState()).selected, openBefore = await openNow();
        await page.clearViaMenu();
        await page.settle();
        assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: clear, f: {} }), `${clear} emptied`);
        const store = JSON.parse(await saved());
        assert.deepStrictEqual([Object.keys(store.years), store.year, store.tab], [[String(keep)], clear, 'family'], 'storage after Clear');
        assert.strictEqual(store.years[keep]['s0-salary'], '88,000');
        assert.deepStrictEqual([(await tabState()).selected, await openNow()], [tabBefore, openBefore], 'tab and open sections kept');
        await page.load({ keep: true });
        assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: clear, f: {} }), `${clear} stays empty after reload`);
        await page.chooseYear(keep);
        assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: keep, f: fk }), `${keep} untouched`);
      }
    });

    await test('version 2 and version 1 saved data move into the year they were saved under', async () => {
      const v2 = { version: 2, year: 2025, tab: 'expenses', open: { 'sec-jobs': true }, results: {}, fields: { 's0-salary': '64,000', 's1-work': 'none', 'donations': '500' } };
      await page.load();
      await page.evalJs(`localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(JSON.stringify(v2))}), true`);
      await page.load({ keep: true });
      assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2025, f: { 's0-salary': '64,000', 's1-work': 'none', 'donations': '500' } }));
      assert.strictEqual((await tabState()).selected, 'tab-expenses');
      await page.chooseYear(2026);
      assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2026, f: {} }), 'other year empty');
      const store = JSON.parse(await saved());
      assert.deepStrictEqual([store.version, Object.keys(store.years)], [3, ['2025']]);
    });

    await test('both years persist across a reload; clearing 2025 leaves 2026; header totals equal the engine; 2025 non-itemizer donation', async () => {
      await page.load();
      const f = { 2025: { 's0-salary': '70,000', 's1-salary': '20,000', 'donations': '2,000' }, 2026: { 's0-salary': '90,000' } };
      for (const y of [2025, 2026]) {
        await page.chooseYear(y);
        if (y !== 2025) assert.strictEqual(await page.evalJs("document.getElementById('copy-year').textContent"), 'Copy your entries from ' + (y - 1), 'most recent year with data');
        await page.fill({ year: y, f: f[y] });
      }
      await page.load({ keep: true });
      for (const y of [2025, 2026]) {
        await page.chooseYear(y);
        const input = intendedInput({ year: y, f: f[y] });
        assert.deepStrictEqual(await page.pageInput(), input, y + ' after reload');
        checkShown(await page.read(), input, Engine.computeTaxes(input).values, null, y + ' header and results');
      }
      await page.chooseYear(2025);
      const d = await page.read();
      const in25 = intendedInput({ year: 2025, f: f[2025] });
      checkDonations(d, in25, Engine.computeTaxes(in25).values, Engine.computeTaxes(withoutDonations(in25)).values, null, '2025 non-itemizer');
      assert.ok(/standard deduction/.test(d.donationLine) && !/0\.5%|on top of the standard/.test(d.donationLine + d.donationBands.join(' ')), d.donationLine);
      await page.clearViaMenu();
      assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2025, f: {} }));
      assert.deepStrictEqual(Object.keys(JSON.parse(await saved()).years).sort(), ['2026']);
      await page.chooseYear(2026); assert.deepStrictEqual(await page.pageInput(), intendedInput({ year: 2026, f: f[2026] }), '2026 untouched');
    });

    await test('data saved for 2024 by an older version stays in storage untouched, is never shown, and causes no error', async () => {
      const before = page.problems.length;
      const old2024 = { 's0-salary': '70,000', 'donations': '2,000' };
      const stored = { version: 3, year: 2024, tab: 'income', open: {}, results: {}, years: { 2024: old2024, 2025: { 's0-salary': '80,000' } } };
      await page.load();
      await page.evalJs(`localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(JSON.stringify(stored))}), true`);
      await page.load({ keep: true });
      assert.strictEqual(await page.evalJs("document.getElementById('year').value"), '2026', 'falls back to the newest year');
      assert.strictEqual(await page.evalJs("document.getElementById('band').getAttribute('data-status')"), 'ok');
      assert.strictEqual(await page.evalJs("document.getElementById('copy-year').textContent"), 'Copy your entries from 2025', 'copy offer skips 2024');
      await page.type('s0-salary', '90,000'); await page.blur(); await page.settle();
      await page.chooseYear(2025); await page.clearViaMenu(); await page.settle();
      const after = JSON.parse(await saved());
      assert.deepStrictEqual(after.years['2024'], old2024, '2024 left exactly as it was');
      assert.deepStrictEqual(Object.keys(after.years).sort(), ['2024', '2026']);
      assert.deepStrictEqual(page.problems.slice(before), [], 'console errors');
    });

    console.log('Export and import');
    const ioDir = fs.mkdtempSync(path.join(os.tmpdir(), 'taxcalc-io-'));
    const downloads = path.join(ioDir, 'downloads');
    fs.mkdirSync(downloads);
    await s.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloads });
    const until = async (expr, what) => {
      for (let i = 0; i < 200; i++) { if (await page.evalJs(expr)) return; await new Promise(r => setTimeout(r, 25)); }
      throw new Error('timed out waiting for ' + what);
    };
    const today = () => page.evalJs("(() => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); })()");
    // Chrome first creates the file under its final name empty, writes <name>.crdownload, then renames that over it: the download is
    // done only when the final file has bytes and no .crdownload is left (reading at "exists" read an empty file now and then).
    async function download(name) {
      const file = path.join(downloads, name), done = () => fs.existsSync(file) && fs.statSync(file).size > 0 && !fs.existsSync(file + '.crdownload');
      for (let i = 0; i < 400 && !done(); i++) await new Promise(r => setTimeout(r, 25));
      assert.ok(done(), 'downloaded ' + name + '; have: ' + fs.readdirSync(downloads).join(', '));
      const text = fs.readFileSync(file, 'utf8'); fs.unlinkSync(file);
      return text;
    }
    const writeFile = (name, text) => { const f = path.join(ioDir, name); fs.writeFileSync(f, text); return f; };
    // Open Import from the menu and choose a file in the dialog's file box, as a user would.
    async function importFile(file) {
      await page.click('#more-btn'); await page.click('#menu-import');
      assert.ok(await page.evalJs("document.getElementById('import-dialog').open"), 'import dialog open');
      const { result } = await page.call('Runtime.evaluate', { expression: "document.getElementById('import-file')" });
      await page.call('DOM.setFileInputFiles', { files: [file], objectId: result.objectId });
      await until("!document.getElementById('import-review').hidden || !document.getElementById('import-error').hidden", 'the file to be read');
    }
    const dialogText = () => page.evalJs(`JSON.stringify({ error: document.getElementById('import-error').hidden ? null : document.getElementById('import-error').textContent,
      years: [...document.querySelectorAll('#import-years .imp-year')].map(b => ({ year: b.getAttribute('data-year'), title: b.querySelector('h3').textContent,
        rows: [...b.querySelectorAll('tbody tr')].map(r => [...r.children].map(c => c.textContent)), head: [...b.querySelectorAll('thead th')].map(c => c.textContent),
        same: (b.querySelector('p') || {}).textContent || null, picks: [...b.querySelectorAll('input[type=radio]')].map(i => i.parentNode.textContent + (i.checked ? ' *' : '')) })),
      notes: [...document.querySelectorAll('#import-notes p')].map(p => p.textContent), from: document.getElementById('import-file-name').textContent,
      go: document.getElementById('import-confirm').hidden ? null : !document.getElementById('import-confirm').disabled })`).then(JSON.parse);

    await test('menu: Export is disabled with a reason until something is entered; Export and Import open native dialogs styled like Clear', async () => {
      await page.load();
      const blank = JSON.parse(await page.evalJs(`JSON.stringify({ items: [...document.querySelectorAll('#more-menu [role=menuitem]')].map(e => e.id),
        disabled: document.getElementById('menu-export').getAttribute('aria-disabled'), why: document.getElementById('menu-export-why').textContent })`));
      await page.click('#more-btn');
      assert.deepStrictEqual(blank.items, ['menu-export', 'menu-import', 'menu-clear']);
      assert.deepStrictEqual(JSON.parse(await page.evalJs(`JSON.stringify([document.getElementById('menu-export').getAttribute('aria-disabled'),
        getComputedStyle(document.getElementById('menu-export-why')).display !== 'none', document.getElementById('menu-export-why').textContent])`)), ['true', true, 'Nothing entered yet']);
      await page.click('#menu-export');
      assert.deepStrictEqual(JSON.parse(await page.evalJs("JSON.stringify([document.getElementById('export-dialog').open, document.getElementById('more-menu').hidden])")), [false, false], 'disabled item does nothing');
      await page.click('#more-btn');
      await page.type('s0-salary', '90,000'); await page.blur();
      await page.click('#more-btn');
      assert.deepStrictEqual(JSON.parse(await page.evalJs(`JSON.stringify([document.getElementById('menu-export').getAttribute('aria-disabled'), document.getElementById('menu-export-why').hidden])`)), ['false', true]);
      await page.click('#menu-export');
      const look = id => page.evalJs(`JSON.stringify((() => { const d = document.getElementById(${JSON.stringify(id)}), s = getComputedStyle(d);
        return { modal: d.matches(':modal'), radius: s.borderRadius, bg: s.backgroundColor, pad: getComputedStyle(d.querySelector('.dialog-body')).padding }; })())`).then(JSON.parse);
      const ex = await look('export-dialog');
      await page.click('#export-cancel');
      await page.click('#more-btn'); await page.click('#menu-clear');
      const cl = await look('clear-dialog');
      await page.click('#clear-cancel');
      assert.deepStrictEqual(ex, cl, 'same frame as the clear dialog');
      assert.strictEqual(ex.modal, true);
    });

    await test('export: one year with data downloads that year without a choice; several years offer This year or All years; the file is the page\'s data', async () => {
      await page.load();
      await page.fill({ year: 2026, f: { 's0-salary': '150,000', 's1-work': 'none', 'donations': '2,500.50' }, deps: [{ age: '4' }] });
      await page.click('#more-btn'); await page.click('#menu-export');
      const one = JSON.parse(await page.evalJs(`JSON.stringify({ choice: document.getElementById('export-choice').hidden, body: document.getElementById('export-body').textContent,
        focus: document.activeElement.id, buttons: [...document.querySelectorAll('#export-dialog button')].map(b => b.textContent) })`));
      assert.deepStrictEqual(one, { choice: true, body: 'Saves your 2026 numbers in a file to import later or in another browser. It holds your numbers, so keep it private.',
        focus: 'export-confirm', buttons: ['Cancel', 'Download'] });
      await page.click('#export-confirm');
      const date = await today();
      const text = await download(`tax-calculator-2026-${date}.json`);
      assert.strictEqual(text, await page.evalJs(`TaxUI.exportText(2026, ${JSON.stringify(date)})`));
      assert.ok(text.startsWith('{\n  "app": "tax-calculator",\n  "format": 1,\n  "exported": "' + date + '",'), text.slice(0, 80));
      assert.deepStrictEqual(JSON.parse(text).years, { 2026: { filing: 'joint', home: 'NJ', you: { salary: 150000 }, spouse: { work: 'none' }, dependents: { under6: 1 }, donations: 2500.5 } });
      assert.strictEqual(await page.evalJs("document.getElementById('export-dialog').open"), false, 'closed after download');
      await page.fill({ year: 2025, f: { 's0-salary': '80,000' } });
      await page.click('#more-btn'); await page.click('#menu-export');
      const two = JSON.parse(await page.evalJs(`JSON.stringify({ choice: document.getElementById('export-choice').hidden, labels: [...document.querySelectorAll('#export-choice label')].map(l => l.textContent),
        checked: document.querySelector('input[name=export-scope]:checked').id, focus: document.activeElement.id })`));
      assert.deepStrictEqual(two, { choice: false, labels: ['This year (2025)', 'All years (2025, 2026)'], checked: 'export-this', focus: 'export-this' });
      await page.click('#export-all'); await page.click('#export-confirm');
      const all = JSON.parse(await download(`tax-calculator-all-${date}.json`));
      assert.deepStrictEqual(Object.keys(all.years), ['2025', '2026']);
      await page.click('#more-btn'); await page.click('#menu-export'); await page.click('#export-this'); await page.click('#export-confirm');
      assert.deepStrictEqual(Object.keys(JSON.parse(await download(`tax-calculator-2025-${date}.json`)).years), ['2025'], 'this year only');
    });

    await test('round trip in the browser: export all, clear both years, import the downloaded file: same saved state, same numbers on screen', async () => {
      await page.load();
      const f25 = { 's0-salary': '180,000', 's1-salary': '90,000', 's0-k401': '23,000', 'childcare': '8,000', 'dcfsa-amount': '5,000', 'dcfsa-spouse': '1',
        'wh-fed': '40,000', 'wh-nj': '3,000', 's0-hsa': '4,000', 'hsa-coverage': 'self', 's0-age55': true, 'interest': '0' };
      const f26 = { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '150,000', 's1-salary': '90,000', 's0-healthfsa': '3875.50', 'donations': '6,000' };
      await page.fill({ year: 2025, f: f25, deps: [{ age: '3' }, { age: '19', student: true }] });
      await page.fill({ year: 2026, f: f26 });
      await page.reveal('s0-healthfsa');
      await page.evalJs("document.querySelector('#s0-healthfsa-msg .confirm-box').click(), true");
      await page.settle();
      const before = JSON.parse(await saved()).years;
      assert.ok(before['2026'].confirmed && before['2026'].confirmed.length === 1, 'a confirmed note to carry');
      const shown = {};
      for (const y of [2025, 2026]) { await page.chooseYear(y); await page.openAll(); shown[y] = (await page.read()).keys; }
      await page.click('#more-btn'); await page.click('#menu-export'); await page.click('#export-all'); await page.click('#export-confirm');
      const file = writeFile('round-trip.json', await download(`tax-calculator-all-${await today()}.json`));
      for (const y of [2025, 2026]) { await page.chooseYear(y); await page.clearViaMenu(); }
      await page.settle();
      assert.deepStrictEqual(JSON.parse(await saved()).years, {}, 'everything cleared');
      await importFile(file);
      const d = await dialogText();
      assert.deepStrictEqual(d.years.map(y => y.title), ['2025: new, 14 values', '2026: new, 4 values']);
      assert.strictEqual(d.from, 'From round-trip.json');
      await page.click('#import-confirm');
      await page.settle();
      assert.deepStrictEqual(JSON.parse(await saved()).years, before, 'saved state identical');
      assert.deepStrictEqual(JSON.parse(await page.evalJs("JSON.stringify([document.getElementById('import-done').textContent, document.getElementById('import-done').hidden, document.getElementById('import-dialog').open])")),
        ['Imported 2025 and 2026.', false, false]);
      for (const y of [2025, 2026]) { await page.chooseYear(y); await page.openAll(); assert.deepStrictEqual((await page.read()).keys, shown[y], y + ' numbers on screen'); }
      await page.load({ keep: true });
      assert.deepStrictEqual(JSON.parse(await saved()).years, before, 'after reload');
    });

    await test('import review: new, identical and conflicting years; only differing fields with plain labels; keep versus use; Cancel changes nothing', async () => {
      await page.load();
      await page.fill({ year: 2025, f: { 's0-salary': '80,000' } });
      await page.fill({ year: 2026, f: { 's0-salary': '185,000', 's1-salary': '92,000', 'donations': '6,000', 's1-work': 'NJ' } });
      await page.settle();
      const store = await saved();
      const fileText = JSON.stringify({ app: 'tax-calculator', format: 1, exported: '2026-12-10', years: {
        2024: { you: { salary: 70000 } },
        2025: { you: { salary: 80000 } },
        2026: { you: { salary: 190000 }, spouse: { salary: 92000, work: 'NY' }, withheld: { fed: 30000 }, pets: 2, dcfsa: { from: 'spouse', amount: 0 } } } });
      const file = writeFile('review.json', fileText);
      await importFile(file);
      const d = await dialogText();
      assert.strictEqual(d.error, null);
      assert.deepStrictEqual(d.years.map(y => [y.year, y.title]), [['2025', '2025: identical, nothing to do'], ['2026', '2026: 6 values differ from what is saved']]);
      assert.deepStrictEqual(d.years[1].head, ['Field', 'Saved now', 'In the file']);
      assert.deepStrictEqual(d.years[1].rows, [['Your salary', '$185,000', '$190,000'], ['Where your spouse\'s job is', 'New Jersey', 'New York'],
        ['Dependent care FSA', 'empty', '$0'], ['Whose paycheck the dependent care FSA comes from', 'You', 'Your spouse'],
        ['Donations to charity', '$6,000', 'empty'], ['Federal income tax already taken out', 'empty', '$30,000']]);
      assert.strictEqual(d.years[1].same, '30 other values are the same');
      assert.deepStrictEqual(d.years[1].picks, ['Use the file *', 'Keep what is saved']);
      assert.deepStrictEqual(d.notes, ['2024 is not supported by this version and was skipped', '1 unknown field was skipped: pets']);
      assert.strictEqual(d.go, true, 'Import button on');
      assert.strictEqual(await page.evalJs('document.activeElement.name'), 'import-2026', 'focus on the first choice');
      await page.click('#import-cancel');
      assert.strictEqual(await saved(), store, 'Cancel: nothing saved');
      // Keep what is saved for 2026: nothing changes; Use the file: 2026 replaced, 2025 untouched.
      await importFile(file);
      await page.click('input[name=import-2026][value=keep]');
      await page.click('#import-confirm'); await page.settle();
      assert.strictEqual(await saved(), store, 'kept');
      assert.strictEqual(await page.evalJs("document.getElementById('import-done').textContent"), 'Nothing was changed.');
      await importFile(file);
      await page.click('#import-confirm'); await page.settle();
      const after = JSON.parse(await saved()).years;
      assert.deepStrictEqual(after['2025'], JSON.parse(store).years['2025'], '2025 untouched');
      assert.deepStrictEqual([after['2026']['s0-salary'], after['2026']['s1-work'], after['2026']['donations'], after['2026']['wh-fed']], ['190,000', 'NY', '', '30,000']);
      assert.strictEqual(await page.evalJs("document.getElementById('year').value"), '2026', 'the replaced year is on screen');
      const input = await page.pageInput();
      assert.strictEqual(input.spouses[0].salary, 190000, 'recalculated from the file');
      await page.openAll();
      checkShown(await page.read(), input, Engine.computeTaxes(input).values, null, 'after import');
    });

    await test('bad files: not JSON, from another app, a newer format, over 1 MB; the error shows in the dialog and nothing changes', async () => {
      await page.load();
      await page.fill({ year: 2026, f: { 's0-salary': '90,000' } }); await page.settle();
      const store = await saved();
      const cases = [
        ['notes.json', 'hello', 'This file could not be read. Choose a file exported from this calculator.'],
        ['other.json', JSON.stringify({ app: 'budget', format: 1, years: {} }), 'This file was not exported from this calculator.'],
        ['newer.json', JSON.stringify({ app: 'tax-calculator', format: 2, years: { 2026: {} } }), 'This file is from a newer version of the calculator. Import it in the newest version.'],
        ['big.json', ' '.repeat(1024 * 1024 + 10), 'This file is too large (over 1 MB) to be from this calculator.']
      ];
      for (const [name, text, want] of cases) {
        await importFile(writeFile(name, text));
        const d = await dialogText();
        assert.deepStrictEqual([d.error, d.go], [want, null], name);
        assert.strictEqual(await page.evalJs("document.getElementById('import-pick').hidden"), false, name + ': can choose another file');
        await key('Escape');
        assert.deepStrictEqual([await page.evalJs("document.getElementById('import-dialog').open"), await page.evalJs('document.activeElement.id')], [false, 'more-btn'], 'Escape closes');
        assert.strictEqual(await saved(), store, name + ': nothing changed');
      }
    });

    await test('a file dropped on the dialog is read the same way; nothing from the file or its name becomes page markup', async () => {
      await page.load();
      await page.click('#more-btn'); await page.click('#menu-import');
      const evil = '<img src=x onerror="window.__pwned=1">';
      const text = JSON.stringify({ app: 'tax-calculator', format: 1, years: { [evil]: {}, 2026: { you: { salary: 50000 }, [evil]: 1 } } });
      await page.evalJs(`(() => { const dt = new DataTransfer(); dt.items.add(new File([${JSON.stringify(text)}], ${JSON.stringify(evil + '.json')}, { type: 'application/json' }));
        document.getElementById('import-dialog').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); return true; })()`);
      await until("!document.getElementById('import-review').hidden", 'the dropped file');
      const d = await dialogText();
      assert.deepStrictEqual(d.years.map(y => y.title), ['2026: new, 1 value']);
      assert.strictEqual(d.from, 'From ' + (evil + '.json').slice(0, 40) + '...');
      assert.ok(d.notes.some(n => n.startsWith('<img src=x')), JSON.stringify(d.notes));
      await new Promise(r => setTimeout(r, 100));
      assert.deepStrictEqual(JSON.parse(await page.evalJs("JSON.stringify([document.querySelectorAll('#import-dialog img').length, window.__pwned === undefined])")), [0, true]);
      await page.click('#import-confirm'); await page.settle();
      assert.strictEqual((await page.pageInput()).spouses[0].salary, 50000);
    });

    await test('import review at 390 wide: the conflict table fits inside the dialog; keyboard reaches every choice', async () => {
      await page.call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      try {
        await page.load();
        await page.fill({ year: 2026, f: { 's0-salary': '185,000', 's1-salary': '92,000', 'donations': '6,000' } });
        await importFile(writeFile('phone.json', JSON.stringify({ app: 'tax-calculator', format: 1, years: { 2026: { you: { salary: 190000, healthPremiums: 1234567.89 }, spouse: { work: 'none' } } } })));
        const m = JSON.parse(await page.evalJs(`JSON.stringify((() => { const d = document.getElementById('import-dialog'), r = d.getBoundingClientRect();
          return { left: r.left, right: r.right, W: innerWidth, overflow: d.scrollWidth - d.clientWidth,
            cells: [...d.querySelectorAll('td, th, label, button')].filter(e => e.getClientRects().length).filter(e => { const b = e.getBoundingClientRect(); return b.right > r.right + 0.5 || b.left < r.left - 0.5; }).map(e => e.textContent) }; })())`));
        assert.ok(m.left >= 0 && m.right <= m.W, JSON.stringify(m));
        assert.deepStrictEqual([m.overflow <= 0, m.cells], [true, []], JSON.stringify(m));
        const order = [];
        for (let i = 0; i < 4; i++) { await key('Tab'); order.push(await page.evalJs("document.activeElement.id || document.activeElement.name || document.activeElement.textContent")); }
        assert.ok(order.includes('import-confirm') && order.includes('import-cancel'), order.join(', '));
        await key('Escape');
      } finally { await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
    });

    await test('footer on every tab: estimate wording, source link that opens in the same tab, years covered; title, description and inline icon', async () => {
      await page.load();
      for (const t of TAB_ORDER) {
        await page.click('#tab-' + t);
        const f = JSON.parse(await page.evalJs(`JSON.stringify((() => { const f = document.getElementById('site-foot'), a = document.getElementById('source-link');
          return { visible: !!(f.offsetWidth && f.offsetHeight), text: f.textContent.replace(/\\s+/g, ' ').trim(), href: a.href, target: a.target }; })())`));
        assert.deepStrictEqual(f, { visible: true, text: 'An estimate, not tax advice and not a filed return. Your numbers stay in this browser. Source and how it is checked · Covers 2025, 2026 Built 2026-12-10 from a1b2c3d',
          href: SOURCE_URL, target: '' }, t);
        const c = JSON.parse(await page.evalJs(`JSON.stringify((() => { const a = document.getElementById('build-commit'), p = document.getElementById('build-info');
          return { href: a.href, target: a.target, ping: a.getAttribute('ping'), text: a.textContent, line: p.textContent, links: p.querySelectorAll('a').length }; })())`));
        assert.deepStrictEqual(c, { href: COMMIT_URL, target: '', ping: null, text: 'a1b2c3d', line: 'Built 2026-12-10 from a1b2c3d', links: 1 }, t);
      }
      assert.deepStrictEqual(JSON.parse(await page.evalJs(`JSON.stringify([document.documentElement.lang, document.title, !!document.querySelector('meta[name=viewport]'),
        document.querySelector('meta[name=description]').content.length > 40, document.querySelector('link[rel=icon]').href.startsWith('data:image/svg+xml;base64,')])`)),
        ['en', 'Tax Calculator', true, true, true]);
    });
    fs.rmSync(ioDir, { recursive: true, force: true });

    console.log('Donations slider');
    const sliderState = () => page.evalJs(`JSON.stringify((() => { const r = document.getElementById('donations-range');
      return { value: r.value, max: r.max, step: r.step, text: r.getAttribute('aria-valuetext'), box: document.getElementById('donations').value,
        total: document.querySelector('#band [data-key=total_tax]').textContent, line: document.getElementById('donation-line').textContent,
        label: r.labels && r.labels[0] && r.labels[0].textContent }; })())`).then(JSON.parse);
    await test('slider and number box stay in sync both ways; dragging updates everything live; the range only grows when the drag ends', async () => {
      await page.load();
      await page.fill({ year: 2026, f: { 's0-salary': '60,000', 's1-salary': '30,000', 'donations': '2,500.50' } });
      await page.click('#tab-expenses');
      let st = await sliderState();
      assert.deepStrictEqual([st.box, st.value, st.max, st.step, st.text], ['2,500.50', '2500', '10000', '100', '$2,501'], 'typed cents kept, slider follows');
      assert.ok(/slider/i.test(st.label), 'slider has a label');
      // Drag the thumb with the mouse to the far right.
      const g = JSON.parse(await page.evalJs(`JSON.stringify((() => { const r = document.getElementById('donations-range'); r.scrollIntoView({ block: 'center' });
        const b = r.getBoundingClientRect(); return { x: b.left, y: b.top + b.height / 2, w: b.width }; })())`));
      const thumbX = g.x + 8 + (g.w - 16) * 0.25;
      await page.call('Input.dispatchMouseEvent', { type: 'mousePressed', x: thumbX, y: g.y, button: 'left', clickCount: 1 });
      await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: g.x + g.w * 0.6, y: g.y, button: 'left' });
      const mid = await sliderState();
      await page.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: g.x + g.w + 20, y: g.y, button: 'left' });
      const during = await sliderState();
      assert.deepStrictEqual([during.value, during.box, during.max], ['10000', '10,000', '10000'], 'max stays while dragging');
      const at = v => intendedInput({ year: 2026, f: { 's0-salary': '60,000', 's1-salary': '30,000', 'donations': String(v) } });
      assert.ok(Number(mid.value) > 2500 && Number(mid.value) < 10000 && mid.box === Number(mid.value).toLocaleString('en-US'), 'box follows mid-drag: ' + JSON.stringify(mid));
      assert.strictEqual(mid.total, money(Engine.computeTaxes(at(mid.value)).values.total_tax), 'header total live during the drag');
      assert.ok(mid.line.startsWith('Giving $' + mid.box + ' '), 'donations box live during the drag');
      const in10k = at(10000);
      assert.strictEqual(during.total, money(Engine.computeTaxes(in10k).values.total_tax), 'header total matches the engine');
      await page.call('Input.dispatchMouseEvent', { type: 'mouseReleased', x: g.x + g.w + 20, y: g.y, button: 'left', clickCount: 1 });
      st = await sliderState();
      assert.deepStrictEqual([st.value, st.max], ['10000', '20000'], 'max recomputed after the drag');
      // Keyboard: arrows move one step.
      await page.evalJs("document.getElementById('donations-range').focus(), true");
      await key('ArrowRight');
      st = await sliderState();
      assert.deepStrictEqual([st.value, st.box, st.text], ['10100', '10,100', '$10,100'], 'arrow key moves one step');
      // Typing above the max raises it.
      await page.type('donations', '45,000');
      st = await sliderState();
      assert.deepStrictEqual([st.value, st.max], ['45000', '100000'], 'typing above the max raises it');
      await page.settle();
      await page.load({ keep: true });
      st = await sliderState();
      assert.deepStrictEqual([st.box, st.value], ['45,000', '45000'], 'restored after reload');
    });

    await test('donations box equals the engine for four households (Chrome)', async () => {
      const homes = [
        { year: 2025, f: { 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '45,000', 's1-salary': '30,000', 'donations': '1,500' } },
        { year: 2026, f: { 's0-work': 'NJ', 's1-work': 'NJ', 's0-salary': '45,000', 's1-salary': '30,000', 'donations': '1,500' } },
        { year: 2026, f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '300,000', 's1-salary': '200,000', 'property-tax': '15,000', 'mortgage': '20,000', 'donations': '12,000' } },
        { year: 2026, f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '120,000', 's1-salary': '80,000' } }
      ];
      for (const h of homes) {
        await page.load(); await page.fill(h);
        const input = intendedInput(h), res = Engine.computeTaxes(input);
        checkDonations(await page.read(), input, res.values, Engine.computeTaxes(withoutDonations(input)).values, null, JSON.stringify(h.f));
      }
    });

    console.log('Step bar');
    await test('step bar: one strip, icons, any step reachable from any other, passed steps marked, no end arrows, fits at 390 and 360', async () => {
      await page.load();
      const bar = () => page.evalJs(`JSON.stringify({ sel: document.querySelector('[role=tab][aria-selected=true]').id,
        passed: [...document.querySelectorAll('.tab.passed')].map(t => t.id), icons: document.querySelectorAll('[role=tab] svg.tab-icon').length,
        nums: document.querySelectorAll('.step-num').length, arrows: document.querySelectorAll('.step-arrow, #step-prev, #step-next').length })`).then(JSON.parse);
      let b = await bar();
      assert.deepStrictEqual([b.sel, b.icons, b.nums, b.arrows], ['tab-about', 7, 0, 0]);
      for (const from of TAB_ORDER) for (const to of TAB_ORDER) {
        await page.click('#tab-' + from); await page.click('#tab-' + to);
        b = await bar();
        assert.strictEqual(b.sel, 'tab-' + to, `${from} to ${to}`);
        assert.deepStrictEqual(b.passed, TAB_ORDER.slice(0, TAB_ORDER.indexOf(to)).map(t => 'tab-' + t), 'steps before are passed');
      }
      // Steps touch, except across the "<year> ends here" divider before the plan for next year.
      const gaps = JSON.parse(await page.evalJs(`JSON.stringify([...document.querySelectorAll('[role=tab]')].map(t => t.getBoundingClientRect()).map((r, i, a) => i ? Math.round(r.left - a[i - 1].right) : 0))`));
      assert.ok(gaps.slice(0, 6).every(g => g <= 0) && gaps[6] > 0, 'steps touch or overlap, the divider leaves a gap: ' + gaps);
      assert.strictEqual(await page.evalJs("document.querySelector('.tab-divider').textContent"), '2026 ends here');
      await page.click('#tab-paid'); await page.settle();
      await page.load({ keep: true });
      assert.strictEqual((await bar()).sel, 'tab-paid', 'selected step persists after reload');
      try {
        for (const W of [390, 360]) for (const t of TAB_ORDER) {
          await page.call('Emulation.setDeviceMetricsOverride', { width: W, height: 844, deviceScaleFactor: 1, mobile: true });
          await page.click('#tab-' + t);
          const m = JSON.parse(await page.evalJs(`JSON.stringify((() => { const tabs = document.getElementById('tabs'), sel = document.querySelector('[role=tab][aria-selected=true]');
            const rows = new Set([...document.querySelectorAll('[role=tab]')].map(e => Math.round(e.getBoundingClientRect().top)));
            const lbl = sel.querySelector('.lbl-short').getBoundingClientRect();
            return { rows: rows.size, overflow: tabs.scrollWidth - tabs.clientWidth, label: lbl.width > 0 && lbl.right <= sel.getBoundingClientRect().right + 0.5,
              page: document.documentElement.scrollWidth }; })())`));
          assert.deepStrictEqual([m.rows, m.overflow <= 0, m.label, m.page <= W], [1, true, true, true], W + ' ' + t + ': ' + JSON.stringify(m));
        }
      } finally { await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
    });

    await test('build line: each wording stays on one line inside the footer at 1280 and 390, no sideways scroll', async () => {
      await page.load();
      const original = await page.evalJs(`document.getElementById('build-info').innerHTML`);
      const variants = [stampHtml({ date: FIXED_BUILD_DATE, sha: FIXED_BUILD_SHA, dirty: false }), stampHtml({ date: FIXED_BUILD_DATE, sha: FIXED_BUILD_SHA, dirty: true }),
        stampHtml({ date: FIXED_BUILD_DATE, sha: null, dirty: false })];
      assert.strictEqual(original, variants[0]);
      try {
        for (const [W, H, mobile] of [[1280, 900, false], [390, 844, true]]) {
          await page.call('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile });
          for (const v of variants) {
            const m = JSON.parse(await page.evalJs(`JSON.stringify((() => { const p = document.getElementById('build-info'), f = document.getElementById('site-foot');
              p.innerHTML = ${JSON.stringify(v)};
              const r = p.getBoundingClientRect(), fr = f.getBoundingClientRect(), lh = parseFloat(getComputedStyle(p).lineHeight) || parseFloat(getComputedStyle(p).fontSize) * 1.5;
              return { lines: Math.round(r.height / lh), inside: r.left >= fr.left - 0.5 && r.right <= fr.right + 0.5, noScroll: document.documentElement.scrollWidth <= document.documentElement.clientWidth,
                color: getComputedStyle(p).color === getComputedStyle(f.querySelector('p')).color }; })())`));
            assert.deepStrictEqual(m, { lines: 1, inside: true, noScroll: true, color: true }, W + ' ' + JSON.stringify(m) + ' ' + v);
          }
        }
      } finally {
        await page.evalJs(`document.getElementById('build-info').innerHTML = ${JSON.stringify(original)}, true`);
        await page.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
      }
    });

    await test('corrupted or old saved data does not break the page', async () => {
      const before = page.problems.length;
      for (const bad of ['{not json', '[]', JSON.stringify({ version: 0, fields: { 's0-salary': '5' } }),
        JSON.stringify({ version: 1, year: 1999, fields: { 's0-work': 'Mars', 's0-salary': 7, 'dep-u6': 'many' }, open: null })]) {
        await page.load();
        await page.evalJs(`localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(bad)}), true`);
        await page.load({ keep: true });
        const dom = await page.read();
        assert.strictEqual(dom.status, 'ok', bad);
        const input = await page.pageInput();
        assert.deepStrictEqual(input, intendedInput({ year: 2026, f: {} }), 'not an empty form for ' + bad);
      }
      assert.deepStrictEqual(page.problems.slice(before), []);
    });

    await test('version 1 saved data with per-person withholding is migrated to the household totals', async () => {
      const v1 = { version: 1, year: 2026, open: {}, results: {}, fields: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '120,000', 's1-salary': '80,000',
        's0-wh-fed': '18,000', 's1-wh-fed': '7,500.25', 's0-wh-ny': '6,000', 's1-wh-ny': '', 's0-wh-nj': '', 's1-wh-nj': '' } };
      await page.load();
      await page.evalJs(`localStorage.setItem(${JSON.stringify(STORAGE_KEY)}, ${JSON.stringify(JSON.stringify(v1))}), true`);
      await page.load({ keep: true });
      const form = await page.formState();
      assert.strictEqual(form.fields['wh-fed'], '25,500.25');
      assert.strictEqual(form.fields['wh-ny'], '6,000');
      assert.strictEqual(form.fields['wh-nj'], '');
      const want = intendedInput({ year: 2026, f: { 's0-work': 'NY', 's1-work': 'NJ', 's0-salary': '120,000', 's1-salary': '80,000',
        'wh-fed': '25,500.25', 'wh-ny': '6,000' } });
      const input = await page.pageInput();
      assert.deepStrictEqual(input, want);
      await page.openAll();
      checkShown(await page.read(), input, Engine.computeTaxes(input).values, runReference([input])[0].values, 'migrated version 1 data');
    });

    await test('no console errors or exceptions during the whole run', () => assert.deepStrictEqual(page.problems, []));
    await test('the page made no network requests (only its own file)', () => {
      assert.ok(page.requests.length > 0, 'request tracking saw nothing');
      const other = page.requests.filter(u => u !== PAGE_URL);
      assert.deepStrictEqual(other, [], 'unexpected requests');
    });

    if (process.env.SCREENSHOT_DIR) {
      for (const [w, h, mobile] of [[1280, 900, false], [390, 844, true]]) {
        for (const scheme of ['light', 'dark']) {
          await page.call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
          await page.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
          await page.load(); await page.fill(SCENARIOS.find(x => x.year === 2026 && /four dependents/.test(x.name)));
          await page.type('donations', '12,000'); await page.blur();
          const { data } = await page.call('Page.captureScreenshot', { captureBeyondViewport: true, format: 'png' });
          fs.writeFileSync(path.join(process.env.SCREENSHOT_DIR, `e2e-${w}-${scheme}.png`), Buffer.from(data, 'base64'));
        }
      }
    }
  } finally { clearTimeout(killer); s.close(); }

  if (disagreements.length) {
    failed++;
    console.log(`  FAIL engine and reference disagree (${disagreements.length}):\n       ` + disagreements.slice(0, 30).join('\n       '));
  } else console.log('  ok   engine and reference agree on every key of every scenario');
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
