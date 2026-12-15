'use strict';
/*
 * Root-cause classifiers for engine vs reference mismatches, plus explanations used by the
 * invariant section. Each diagnosis: id, priority (lower = listed first), title, wrong side,
 * research citation, diagnosis text, symptom keys, match(ctx) predicate (mechanism check, not
 * just "this key differs"). A scenario gets every matching tag; its root is the matching tag
 * whose symptom key is earliest in computation order.
 * ctx = { input, e (engine result incl. detail), r (reference result), ev, rv, diffs, earliest }.
 * Code references are written as «E:snippet» / «R:snippet»; run.js resolves each to the current
 * line in engine.js / ref.py, or reports that the snippet is gone (code changed since diagnosis).
 */
const path = require('path');
const fs = require('fs');

const ORACLE_DIR = path.join(__dirname, '..', 'oracle-data');
function loadJson(f) { try { return JSON.parse(fs.readFileSync(path.join(ORACLE_DIR, f), 'utf8')); } catch (e) { return null; } }
const EIC_ORACLE = { 2025: loadJson('eic-2025.json'), 2026: loadJson('eic-2026.json') };
// research 09 sec 1a
const EIC_THRESHOLD = { 2025: [17730, 30470, 30470, 30470], 2026: [18140, 31160, 31160, 31160] };
const EIC_INV_LIMIT = { 2025: 11950, 2026: 12200 };
// Years with an EIC oracle table (tests/oracle-data); 2027 has none (spec 18.10), so its EIC is checked by the diff only.
const hasEicOracle = year => !!EIC_ORACLE[year];

// Research 09 sec 1b: EIC Table lookup (oracle rows) and EIC Worksheet A.
function eicLookup(year, n, amount) {
  const O = EIC_ORACLE[year];
  if (!O || amount < 1) return 0;
  const k = Math.min(3, n);
  for (const row of O.rows) {
    if (amount >= row.at_least && amount < row.less_than) {
      const c = row.mfj[k];
      if (typeof c === 'number') return c;
      return amount < c.split_at ? c.credit_below_split : c.credit_at_or_above_split;
    }
  }
  return 0;
}
function eicResearch(year, input, ev) {
  const n = (input.dependents || []).filter(d => d.age < 19 || (d.student && d.age < 24)).length;  // research 09 sec 1c
  const earned = ev.fed_wages, agi = ev.fed_agi;
  const inv = ev.investment_income;
  if (earned <= 0 || inv > EIC_INV_LIMIT[year]) return 0;
  const l2 = eicLookup(year, n, earned);
  if (agi === earned || agi < EIC_THRESHOLD[year][Math.min(3, n)]) return l2;
  return Math.min(l2, eicLookup(year, n, agi));
}

const num = x => (typeof x === 'number' ? x : 0);
const wsList = inp => inp.spouses.map(s => (s.workState === 'NY' || s.workState === 'NJ' ? s.workState : 'none'));
const bothNull = (inp, j) => inp.spouses.every(s => !s.withheld || s.withheld[j] == null);
const nonInt = x => typeof x === 'number' && Math.abs(x - Math.round(x)) > 1e-9;
// True when the two clamp orders (engine: 401k, health, FSA; reference: health, FSA, 401k) keep different amounts.
function preTaxOverflow(inp) {
  const ws = wsList(inp);
  return inp.spouses.some((s, i) => {
    const sal = ws[i] === 'none' ? 0 : Math.max(0, num(s.salary));
    const dc = inp.dcfsa && (Number(inp.dcfsa.spouse) === 1 ? 1 : 0) === i ? Math.max(0, num(inp.dcfsa.amount)) : 0;
    const k = Math.max(0, num(s.k401)), h = Math.max(0, num(s.healthPremiums));
    const clamp = order => { let rem = sal; const o = {}; order.forEach(([n, v]) => { o[n] = Math.min(v, rem); rem -= o[n]; }); return o; };
    const a = clamp([['k', k], ['h', h], ['d', dc]]), b = clamp([['h', h], ['d', dc], ['k', k]]);
    return Math.abs(a.k - b.k) > 1e-9 || Math.abs(a.h - b.h) > 1e-9 || Math.abs(a.d - b.d) > 1e-9;
  });
}
const d1 = (ctx, k) => Math.abs(num(ctx.ev[k]) - num(ctx.rv[k]));

const D = [
  {
    id: 'ENGINE_HSA_KEYS_MISSING', priority: 1, symptom: ['hsa_a', 'hsa_b', 'hsa_total'],
    title: 'Engine: no hsa_a / hsa_b / hsa_total output (payroll HSA not implemented in this engine build)',
    wrong: 'engine',
    citation: 'spec: Outputs (hsa_a, hsa_b, hsa_total); spec: Inputs, Validation and clamps, Wage definitions (HSA input, limits, clamps, wage bases)',
    diagnosis: 'The engine result has no hsa_* keys. On scenarios without HSA only these three keys differ; on HSA scenarios the engine also keeps the HSA in box 1 and Social Security / Medicare wages, so every wage-driven key cascades. Rerun once the engine implements payroll HSA.',
    match: c => c.ev.hsa_total === undefined
  },
  {
    id: 'ENGINE_IGNORES_HSA_IN_WAGES', priority: 2, symptom: ['fed_wages_a', 'fed_wages_b', 'fed_wages', 'ss_a', 'ss_b', 'medicare_a', 'medicare_b'],
    title: 'Engine: payroll HSA not taken out of box 1 / Social Security / Medicare wages',
    wrong: 'engine',
    citation: 'spec: Wage definitions (HSA through payroll); research 12 Table B payroll column ("Federal W-2 box 1 / Form 1040 line 1z: reduces", "Social Security wages (box 3): reduces", "Medicare wages (box 5) and Additional Medicare: reduces"), IW2-26 quote in research 12 sec 2',
    diagnosis: 'Engine federal wages exceed the reference by exactly the counted HSA (reference hsa_total); the reference subtracts h in «R:box1 = salary - k401 - health - hfsa - hsa - dcf» and «R:fica = salary - health - hfsa - hsa - dcf».',
    match: c => c.rv.hsa_total > 0 && Math.abs(num(c.ev.fed_wages) - num(c.rv.fed_wages) - c.rv.hsa_total) <= 1
  },
  {
    id: 'ENGINE_HEALTH_FSA_KEYS_MISSING', priority: 1, symptom: ['health_fsa_a', 'health_fsa_b', 'health_fsa_total'],
    title: 'Engine: no health_fsa_a / health_fsa_b / health_fsa_total output (health FSA not implemented in this engine build)',
    wrong: 'engine',
    citation: 'spec: Outputs (health_fsa_a, health_fsa_b, health_fsa_total, after the salary clamp only); spec: Inputs, Wage definitions, Validation and clamps (input, wage bases, clamp order)',
    diagnosis: 'The engine result has no health_fsa_* keys. On scenarios without a health FSA only these three keys differ; on health FSA scenarios the engine also keeps the FSA in box 1 and Social Security / Medicare wages, so every wage-driven key cascades. Rerun once the engine implements the health FSA.',
    match: c => c.ev.health_fsa_total === undefined
  },
  {
    id: 'HEALTH_FSA_COUNTED_DIFFERS', priority: 2, symptom: ['health_fsa_a', 'health_fsa_b', 'health_fsa_total'],
    title: 'Counted health FSA differs (amount above the plan-year limit must be used as entered, or salary clamp order)',
    wrong: 'unknown',
    citation: 'spec: Validation and clamps, checks 6 and 7 (healthFsa above the per-spouse plan-year limit 3,300 / 3,400 is NOT clamped, only warned; salary clamp order HSA, health premiums, health FSA, dependent care FSA, 401(k)); spec: Outputs (health_fsa_* after the salary clamp only)',
    diagnosis: 'The two sides count a different health FSA after the salary clamp; every wage-driven key cascades from it. Above the limit the reference only warns in «R:if hfsa > p["health_fsa_limit"]:» (no legal clamp, plan-year limit) and then salary-clamps in «R:cut = min(hfsa, excess); hfsa -= cut; excess -= cut». An engine that still clamps to the limit shows here on every scenario with a health FSA above the limit.',
    match: c => c.ev.health_fsa_total !== undefined && ['health_fsa_a', 'health_fsa_b', 'health_fsa_total'].some(k => c.ev[k] !== c.rv[k])
  },
  {
    id: 'ENGINE_IGNORES_HEALTH_FSA_IN_WAGES', priority: 2, symptom: ['fed_wages_a', 'fed_wages_b', 'fed_wages', 'ss_a', 'ss_b', 'medicare_a', 'medicare_b', 'nj_wages_a', 'nj_wages_b'],
    title: 'Health FSA wage treatment differs (box 1 / Social Security / Medicare must drop it, NJ wages must keep it)',
    wrong: 'unknown',
    citation: 'spec: Wage definitions (health FSA identical to healthPremiums: out of box 1, Social Security, Medicare, Additional Medicare and NY wages; NJ wages NOT reduced, TB-39(R) example 2)',
    diagnosis: 'Federal or NJ wages differ by about the counted health FSA (reference health_fsa_total); the reference uses «R:box1 = salary - k401 - health - hfsa - hsa - dcf», «R:fica = salary - health - hfsa - hsa - dcf» and NJ wages = salary - 401(k).',
    match: c => c.rv.health_fsa_total > 0 && (Math.abs(Math.abs(num(c.ev.fed_wages) - num(c.rv.fed_wages)) - c.rv.health_fsa_total) <= 1 ||
      Math.abs(Math.abs(num(c.ev.nj_wages_a) + num(c.ev.nj_wages_b) - num(c.rv.nj_wages_a) - num(c.rv.nj_wages_b)) - c.rv.health_fsa_total) <= 1)
  },
  {
    id: 'REF_ASSUMED_WITHHOLDING_NOT_FLOORED', priority: 10, symptom: ['fed_withheld', 'ny_withheld', 'nj_withheld'],
    title: 'Reference: assumed withholding not floored at 0 (negative tax shown as balance 0 instead of a refund)',
    wrong: 'reference',
    citation: 'spec: Withholding and balances ("Assumed: *_withheld = max(0, that jurisdiction\'s tax) ... So a negative tax shows as a refund")',
    diagnosis: '«R:fed_withheld = w_fed if w_fed is not None else FED["total"] - fed_addl_wh» (and the NY/NJ lines after it) set assumed withholding to FED["total"] - fed_addl_wh, NY["tax"], NJ["total"] with no max(0, .); a household with refundable EITC / NJ credits gets fed_withheld or nj_withheld < 0 and balance 0. «E:v.fed_withheld = whFed === null ? max0(» and the NY/NJ equivalents apply max0 as the spec requires. Contract issue, not a tax-rule issue; affects only withheld/balance keys.',
    match: c => ['fed', 'ny', 'nj'].some(j => bothNull(c.input, j) && c.rv[j + '_withheld'] < 0 && c.ev[j + '_withheld'] === 0)
  },
  {
    id: 'ENGINE_CHARITY_REPORTED_WHEN_NOT_ITEMIZING', priority: 11, symptom: ['fed_charity_deduction'],
    title: 'Engine: fed_charity_deduction reports the Schedule A gift amount even when the standard deduction is taken',
    wrong: 'engine',
    citation: 'spec: Outputs ("fed_charity_deduction: Donation actually deducted: Schedule A charity line when itemizing, else the 2026 non-itemizer amount, else 0")',
    diagnosis: '«E:v.fed_charity_deduction = fedGifts» (Schedule A line, «E:giftWs[7] = roundHalfUp(max0(giftWs[4] - giftWs[6]))») regardless of fed.itemizes; it should be fedGifts when itemizing, else nonItemizerCharity («E:var nonItemizerCharity = Math.min(donations»; 0 in 2025). «R:"charity": sa["charity"] if dch["itemize"] else dch["nonitem"]» follows the spec. Display-only key: no other value changes.',
    match: c => !c.ev.fed_itemizes && c.ev.fed_charity_deduction !== c.rv.fed_charity_deduction
  },
  {
    id: 'REF_FED_WAGES_SPLIT_NOT_ADDITIVE', priority: 12, symptom: ['fed_wages_a', 'fed_wages_b'],
    title: 'Reference: fed_wages_a + fed_wages_b != fed_wages (each spouse rounded separately)',
    wrong: 'reference',
    citation: 'former rule "fed_wages_a + fed_wages_b = fed_wages", since replaced: spec: Outputs makes per-spouse wage keys display only, within $1 of the total (decisions.md 2026-12-08 "Wage lines round raw sums; spouse swap symmetry")',
    diagnosis: '«R:v["fed_wages_a"], v["fed_wages_b"] = fed_wages_sp[0], fed_wages_sp[1]» reports each spouse as rhu(box1_i) plus line 1e («R:earned = [rhu(s["box1"]) for s in sp]») while fed_wages = «R:l1z = rhu(sp[0]["box1"] + sp[1]["box1"]) + line1e»; with cents in both salaries the parts sum to fed_wages +/- 1. «E:v.fed_wages_b = v.fed_wages - v.fed_wages_a» derives fed_wages_b = fed_wages - fed_wages_a. Display-only.',
    match: c => c.diffs.some(k => k === 'fed_wages_a' || k === 'fed_wages_b') && c.rv.fed_wages_a + c.rv.fed_wages_b !== c.rv.fed_wages &&
      c.ev.fed_wages === c.rv.fed_wages && d1(c, 'fed_wages_a') <= 1 && d1(c, 'fed_wages_b') <= 1
  },
  {
    id: 'REF_NY_SOURCE_WAGES_OMIT_TAXABLE_DCFSA', priority: 5, symptom: ['ny_source_wages_a', 'ny_source_wages_b', 'ny_source_income'],
    title: 'NY source wages: engine includes a NY worker\'s taxable dependent care benefits (Form 1040 line 1e), reference does not',
    wrong: 'reference (research supports the engine; the NY-source split of line 1e is not stated explicitly)',
    citation: 'research 03 IT-203 line 1 table ("should be the same as the amount reported on federal Form 1040, line 1z" / NY column = "that part of the federal amount that represents services you performed in New York State"); research 08 1b (line 1e is part of 1z wages); research 09 sec 10',
    diagnosis: 'Both sides now add Form 2441 line 26 to federal wages, but only the engine carries it into the NY-source column («E:roundHalfUp(s.box1 + s.taxableBenefits) : 0»). The reference keeps «R:ny_src = [rhu(s["box1"]) if s["ws"] == "NY" else ZERO for s in sp]», W-2 box 1 only, so a NY worker whose FSA is not excludable (spouse with no earnings, benefits over the limit) shows ny_income_pct < 1 although all wages are NY wages; NY tax, the NJ credit for NY tax and everything after cascade.',
    match: c => c.diffs.some(k => k.startsWith('ny_source_wages')) && c.e.detail.wages.some((w, i) => w.taxableDcfsa > 0 && w.workState === 'NY')
  },
  {
    id: 'PRETAX_CLAMP_ORDER', priority: 6, symptom: ['fed_wages_a', 'fed_wages_b', 'nj_wages_a', 'nj_wages_b', 'ss_a', 'ss_b', 'medicare_a', 'medicare_b', 'fed_wages'],
    title: 'Pre-tax deductions above salary: the two sides clamp in a different order',
    wrong: 'contract gap (no research text); adjudicate',
    citation: 'contract text when found: "pre-tax amounts exceeding salary -> clamp so wages are not negative" (order unspecified); no research file covers it. Order now fixed in spec: Validation and clamps check 7',
    diagnosis: 'engine.js prepare() («E:if (k401 > rem)») clamps 401(k) first, then health premiums, then the dependent care FSA; «R:for name in ("health", "dcf", "k401"):» clamps health premiums, then the FSA, then 401(k). When the total exceeds salary, the kept mix differs, which changes NJ wages (401(k) is not excluded for NJ), Social Security / Medicare wages (401(k) is not excluded for FICA) and everything downstream. Only fuzz households with pre-tax > salary reach this. Pick one order in the contract.',
    match: c => preTaxOverflow(c.input)
  },
  {
    id: 'EIC_TABLE_RULE', priority: 7, symptom: ['fed_eitc'],
    title: 'Federal EIC differs with identical EIC inputs (earned income, AGI, investment income)',
    wrong: 'see per-case verdict below (checked against the research 09 EIC Table oracle)',
    citation: 'research 09 sec 1a-1c (statutory percentages, band override, footnote sub-bands, Worksheet A, qualifying child under 19 or student under 24); oracle tests/oracle-data/eic-2025.json, eic-2026.json; spec: Federal rules (EIC), spec: Scope and what is not covered (spouses 25 to 64)',
    diagnosis: 'Both sides now implement the research 09 table rule (engine «E:function eicWorksheetA(», ref «R:def eic_amount(»). This group only fires when earned income, AGI and investment income agree on both sides and the EIC still differs, i.e. a genuine table-rule or qualifying-child difference; fed_eitc differences caused upstream (wages) are grouped under their upstream cause.',
    match: c => c.diffs.includes('fed_eitc') && ['fed_wages', 'fed_agi', 'investment_income'].every(k => c.ev[k] === c.rv[k])
  },
  {
    id: 'TAXABLE_DCFSA_COUNTED_AS_EARNED_INCOME', priority: 8, symptom: ['fed_care_credit', 'ny_credits', 'nj_care_credit'],
    title: 'Care credits: engine counts Form 2441 line 26 taxable FSA benefits as the FSA spouse\'s earned income; reference uses W-2 box 1 only',
    wrong: 'federal Form 2441: engine (research 08); NY IT-216: arguably reference (research 09 sec 2 / 03); adjudicate',
    citation: 'research 08 AMBIGUITIES 4 ("Earned income for the 2441 limit: use each spouse\'s W-2 box 1 ... I2441-25: \'earned income doesn\'t include any dependent care benefits shown on line 12\'"); research 09 sec 2 (IT-216 earned income = "Form IT-203, line 1, Federal amount column"), research 03 (IT-203 line 1 Federal = Form 1040 line 1z, which includes line 1e)',
    diagnosis: 'engine Form 2441 Part II «E:C[5] = earnedBox1[1] + (c.dcSpouse === 1 ? taxableBenefits : 0)» (and C[4]) and its IT-216 Worksheet 1 / lines 6-7 add the taxable benefits to the FSA spouse\'s earned income; ref.py uses «R:earned = [rhu(s["box1"]) for s in sp]» everywhere. Only bites when the FSA spouse\'s box 1 is below the expense limit (low earner whose FSA is partly taxable), so the earned-income cap changes the credit. Federal: the I2441 quote in research 08 excludes line-12 benefits from earned income, which supports the reference. NY: IT-216 points at IT-203 line 1 Federal (= 1040 line 1z incl. 1e), which supports the engine.',
    match: c => c.e.detail.wages.some(w => w.taxableDcfsa > 0) && c.diffs.some(k => k === 'fed_care_credit' || k === 'ny_credits' || k === 'nj_care_credit')
  },
  {
    id: 'REF_QDCGT_ROUNDS_LINES_22_24', priority: 20, symptom: ['fed_regular_tax'],
    title: 'Reference: QDCGT worksheet lines 22/24 rounded to whole dollars before line 23/25 (+/-$1 in fed_regular_tax)',
    wrong: 'reference',
    citation: 'research 07 sec 1 notes and AMBIGUITIES 1 ("take Table values (whole dollars) for lines 22/24 under $100,000 and TCW with cents at $100,000+, round line 23 and line 25 half-up"); I1040-25 "round off only the total"',
    diagnosis: 'ref.py qdcgt() «R:w[22] = fed_tax(year, w[5])» and «R:w[24] = fed_tax(year, w[1])» call fed_tax(), which rounds the Tax Computation Worksheet result («R:return rhu(ti * rate - sub)») at $100,000+, so line 23 = rhu(18 + 21 + rounded 22) can differ by $1. engine.js qdcgtWorksheet («E:L[22] = fedTaxCents(L[5], F)») keeps TCW cents on 22/24 and round only 23/25, as research 07 directs.',
    match: c => c.diffs.includes('fed_regular_tax') && d1(c, 'fed_regular_tax') <= 1 && c.e.detail.federal.qdcgt != null
  },
  {
    id: 'ENGINE_SALT_5A_ROUNDS_COMPONENTS', priority: 21, symptom: ['fed_salt_deduction', 'fed_itemized_total'],
    title: 'Engine: Schedule A line 5a rounds NY and NJ withholding separately before adding (+/-$1)',
    wrong: 'engine',
    citation: 'spec: General rounding rules (whole dollars per form line, round the total once); research 07 sec 1 quoting I1040-25 "include cents when adding the amounts and round off only the total"; research 04 sec 9 (NJ) "Round the total, not the amounts used to calculate the total"',
    diagnosis: 'engine.js jurisdictionWithheld («E:return roundHalfUp((v0 || 0) + (v1 || 0))») rounds each jurisdiction\'s withholding to dollars, then statePaid («E:line5a: roundHalfUp(nyP + njP + stateContribs)») adds the cents payroll contributions and rounds again; with cents in the withholding inputs line 5a can be off by $1. ref.py rounds line 5a once («R:l5a = rhu(state_inc)», state_inc built from unrounded sums). Moves fed_salt_deduction / itemized total by $1 and, rarely, taxable income.',
    match: c => c.diffs.includes('fed_salt_deduction') && d1(c, 'fed_salt_deduction') <= 2 &&
      c.input.spouses.some(s => s.withheld && ['ny', 'nj'].some(j => nonInt(s.withheld[j])))
  },
  {
    id: 'ENGINE_NJ_GAINS_ROUNDED_PER_SCHEDULE_D_LINE', priority: 22, symptom: ['nj_gross_income'],
    title: 'Engine: NJ-1040 line 19 (net gains) = round(short-term) + round(long-term) instead of round(total) (+/-$1)',
    wrong: 'engine',
    citation: 'research 04 sec 9 ("Round the total, not the amounts used to calculate the total", NJ-1040 instructions p.4); research 07 sec 7 (line 19 = Schedule NJ-DOP line 4 net of all gains)',
    diagnosis: 'engine.js «E:L[19] = schD16» takes schD16 = roundHalfUp(st) + roundHalfUp(lt) (federal Schedule D lines 7 and 15, «E:var schD7 = roundHalfUp(c.st)»). NJ has no separate short/long lines; Schedule NJ-DOP nets everything and NJ says to round only the total. «R:nj_l29 = nj_l15 + rhu(interest) + rhu(orddiv) + rhu(stg + ltg)» uses rhu(stg + ltg). Moves nj_gross_income / NJ taxable income by $1.',
    match: c => c.diffs.includes('nj_gross_income') && d1(c, 'nj_gross_income') === 1
  },
  {
    id: 'REF_CHARITY_KEEPS_CENTS_BEFORE_FLOOR_OR_CLAMP', priority: 24, symptom: ['fed_charity_deduction', 'fed_itemized_total'],
    title: 'Reference: Schedule A gifts keep input cents through the 2026 0.5% floor and the 60% clamp (+/-$1)',
    wrong: 'reference',
    citation: 'spec: General rounding rules and Federal rules (Schedule A gifts: line 11 is entered in whole dollars before the floor); research 05 F1/F3',
    diagnosis: '«R:charity = max(ZERO, rhu(cash - agi * p["charity_floor"]))» uses the raw donation (cents) and «R:donations = agi * C["charity_agi_limit"]» clamps to the unrounded agi * 0.60; engine.js («E:var donationLimit = roundHalfUp(F.charityPctLimit * agi)», «E:var donations = roundHalfUp(c.donations)») rounds the donation (line 11) and the 60% limit to dollars first, then apply the floor and round. The reference is also internally inconsistent: its NY 2026 path («R:charity = max(ZERO, rhu(rhu(donations) - agi * p["charity_floor"]))») rounds the donation first. Moves fed_charity_deduction / itemized total by $1.',
    match: c => c.diffs.some(k => k === 'fed_charity_deduction' || k === 'fed_itemized_total') && d1(c, 'fed_charity_deduction') <= 1 && d1(c, 'fed_itemized_total') <= 1 &&
      (nonInt(c.input.donations) || num(c.input.donations) > 0.6 * c.ev.fed_agi) && num(c.input.donations) > 0
  },
  {
    id: 'REF_BALANCE_USES_UNROUNDED_WITHHOLDING', priority: 25, symptom: ['fed_balance', 'ny_balance', 'nj_balance'],
    title: 'Reference: balance = round(tax - withholding with cents), so balance != tax - reported withheld (+/-$1)',
    wrong: 'reference',
    citation: 'spec: Withholding and balances ("fed_balance = fed_total_tax - fed_withheld - fed_addl_medicare_withheld"); spec: Outputs (whole dollars); spec: General rounding rules',
    diagnosis: '«R:v["fed_balance"] = FED["total"] - fed_withheld - fed_addl_wh», «R:v["nj_balance"] = NJ["total"] - nj_withheld» and the NY line subtract the unrounded withholding sum and round the balance; the reported *_withheld is rounded separately at output, so with a .50 withholding the identity breaks by $1. «E:v.fed_balance = v.fed_total_tax - v.fed_withheld» and the NY/NJ lines compute the balance from the reported whole-dollar values.',
    match: c => ['fed', 'ny', 'nj'].some(j => c.diffs.includes(j + '_balance') && d1(c, j + '_balance') === 1 &&
      c.rv[j + '_balance'] !== c.rv[(j === 'fed' ? 'fed_total' : j === 'ny' ? 'ny' : 'nj_total') + '_tax'] - c.rv[j + '_withheld'] - (j === 'fed' ? c.rv.fed_addl_medicare_withheld : 0))
  },
  {
    id: 'INVESTMENT_INCOME_ROUNDING', priority: 23, symptom: ['investment_income', 'gross_income'],
    title: 'investment_income / gross_income: sum of rounded form lines (engine) vs rounded sum of inputs (reference) (+/-$1-2)',
    wrong: 'neither by research (contract gap); engine is consistent with fed_agi',
    citation: 'spec: Outputs ("investment_income: Interest + ordinary dividends + short-term + long-term gains", gross_income); rounding order not stated when this was found, now spec: General rounding rules (round the raw sum)',
    diagnosis: 'engine.js («E:var investmentIncome = line2b + line3b + line7», «E:v.gross_income = roundHalfUp(sp[0].salary + sp[1].salary) + investmentIncome») builds investment_income and gross_income from the rounded 1040 lines (2b, 3b, Schedule D 7, 15) and rounded total salary; «R:v["investment_income"] = rhu(interest + orddiv + stg + ltg)» and «R:gross = rhu(sum(s["salary"] for s in sp)» round the raw sum once. Output-only keys (take_home follows gross_income). Engine keeps investment_income = fed_agi - fed_wages; the reference does not. Contract should name one.',
    match: c => c.diffs.some(k => k === 'investment_income' || k === 'gross_income') && d1(c, 'investment_income') <= 3 && d1(c, 'gross_income') <= 3
  },
  {
    id: 'REF_IT215_SUBTRACTS_FULL_HOUSEHOLD_CREDIT', priority: 15, symptom: ['ny_credits', 'ny_base_tax'],
    title: 'Reference: NYS EIC subtracts the full household credit instead of min(IT-203 line 38 tax, household credit)',
    wrong: 'reference',
    citation: 'research 09 sec 3 (IT-215 lines 13-16: "Enter the smaller of line 13 or line 14", line 13 = NYS tax from IT-203 line 38; "NYS EIC = 30% of federal EIC minus the smaller of (IT-203 line 38 tax) or (household credit)"); spec: New York nonresident rules (IT-215, household credit)',
    diagnosis: '«R:l43 = max(ZERO, rhu(fed_eic * C["ny_eic_rate"]) - l39)» subtracts the whole household credit (line 39). «E:var nyEic = max0(roundHalfUp(N.eicRate * fedEic) - hhUsed)» subtracts hhUsed = min(L39, L38) as IT-215 line 15 requires. Differs when the household credit exceeds the line 38 tax (very low income NY workers with EIC).',
    match: c => c.diffs.includes('ny_credits') && c.e.detail.ny && c.e.detail.ny.it215 && c.e.detail.ny.lines &&
      c.e.detail.ny.it215.householdCreditSubtracted < c.e.detail.ny.lines[39]
  }
];

// Mechanism-based cascade tag: only donation_savings differs; the cause is in the donations = 0 rerun.
D.push({
  id: 'DONATION_SAVINGS_RERUN_CASCADE', priority: 40, symptom: ['donation_savings'],
  title: 'donation_savings only: a +/-$1 root cause that fires only in the donations = 0 rerun',
  wrong: 'inherits the rerun\'s root cause (listed per case in mismatches.json as rerunRoot)',
  citation: 'spec: Outputs (donation_savings by rerun with donations = 0)',
  diagnosis: 'Both sides agree on every key of the household as entered, and disagree by $1 on total_tax of the donations = 0 rerun. run.js reruns both sides with donations = 0 and classifies that rerun; the root causes found there are counted in the group header.',
  match: c => c.diffs.length === 1 && c.diffs[0] === 'donation_savings'
});

const ORDER_INDEX = {};
function setOrder(order) { order.forEach((k, i) => { ORDER_INDEX[k] = i; }); }

function classify(ctx) {
  const tags = [];
  for (const d of D) { try { if (d.match(ctx)) tags.push(d.id); } catch (e) { /* not applicable */ } }
  // root = tag whose symptom key appears earliest among the differing keys
  const pos = id => { const d = byId[id]; const ks = d.symptom.filter(k => ctx.diffs.includes(k)); return ks.length ? Math.min(...ks.map(k => ORDER_INDEX[k] != null ? ORDER_INDEX[k] : 999)) : 1000 + d.priority; };
  tags.sort((a, b) => pos(a) - pos(b) || byId[a].priority - byId[b].priority);
  return tags;
}
const byId = {};
D.forEach(d => { byId[d.id] = d; });

// EIC per-case verdict against the research 09 oracle.
function eicVerdict(ctx) {
  // Each side is judged on its own earned income / AGI / investment income (wages may differ upstream).
  const we = eicResearch(ctx.input.year, ctx.input, ctx.ev), wr = eicResearch(ctx.input.year, ctx.input, ctx.rv);
  const e = ctx.ev.fed_eitc === we, r = ctx.rv.fed_eitc === wr;
  return { research: we, researchRef: wr, verdict: e && !r ? 'reference off-table' : r && !e ? 'engine off-table' : e && r ? 'both on-table (EIC differs only through upstream wages)' : 'both off-table' };
}

// ---------------------------------------------------------------- invariant explanations
// x = { v: values with donations, r0: values with donations = 0, dFed, dNy, dNj }
function negativeSavingsCause(x) {
  const v = x.v, r0 = x.r0;
  if (v.nj_care_credit < r0.nj_care_credit && v.fed_care_credit < r0.fed_care_credit)
    return 'NJ care credit follows the tax-limited federal care credit';
  if (v.fed_itemizes !== r0.fed_itemizes && v.fed_niit > r0.fed_niit)
    return 'itemized -> standard switch drops Form 8960 line 9b, NIIT rises';
  if (v.ny_tax < r0.ny_tax && v.nj_coj_credit < r0.nj_coj_credit && v.nj_total_tax > r0.nj_total_tax)
    return 'lower NY tax lowers the NJ credit for NY tax';
  const parts = [];
  if (x.dFed > 0) parts.push('federal tax higher with donations');
  if (x.dNy > 0) parts.push('NY tax higher with donations');
  if (x.dNj > 0) parts.push('NJ tax higher with donations');
  return 'other: ' + (parts.join(' + ') || 'unknown');
}
const NEG_NOTES = {
  'NJ care credit follows the tax-limited federal care credit': 'Real rule, not an engine bug. The 2026 non-itemizer charitable deduction (or the itemized gift) lowers federal tax; the federal child care credit is nonrefundable and capped at Form 1040 line 18 (research 08 1a, Form 2441 line 10-11), so the credit allowed drops one for one and federal tax is unchanged; NJ Worksheet J line 1 is "your federal credit" and N.J.S.A. 54A:4-17 bases NJ\'s refundable credit on "the credit allowed the taxpayer for federal income tax purposes" (research 08 1d), so NJ\'s credit falls and total tax rises.',
  'itemized -> standard switch drops Form 8960 line 9b, NIIT rises': 'Contract consequence. With donations the 2026 standard side ($32,200 + up to $2,000 non-itemizer gifts) beats itemizing, so the household stops itemizing (spec: Federal rules, itemize only when strictly greater); Form 8960 line 9b then allocates no state income tax (research 09 sec 8: "Non-itemizers: 0"), and NIIT rises by more than regular tax falls. Real filers can elect to itemize; that election is not in the research or the contract, so the engine cannot pick the cheaper option.',
  'lower NY tax lowers the NJ credit for NY tax': 'Expected NY -> NJ knock-on (spec: Outputs): a donation lowers NY tax, NJ\'s Schedule NJ-COJ credit falls by the same amount, total unchanged; a negative total would need a second effect.'
};
const negativeSavingsExplanation = '';
function negativeSavingsNote(cause) { return NEG_NOTES[cause] || 'Not explained by a known rule: investigate.'; }
function swapCause(x) { return x.keys.join(','); }

// sm = { driver, base, next, delta } (base/next = engine values before and after the raise)
function crosses(a, b, t) { return a <= t && b > t; }
function cliffExplanation(key, sm) {
  const a = sm.base || {}, b = sm.next || {};
  switch (key) {
    case 'fed_eitc':
      if (sm.delta < 0) return 'Real rule: EIC phase-in; the EIC Table moves in $50 bands, so a raise that crosses a band adds up to 45% x $50 of credit (research 09 sec 1b).';
      return 'Real rule: EIC phase-out band step (research 09 sec 1b) or the investment-income limit.';
    case 'fed_actc': return 'Real rule: refundable child credit phase-in, 15% of earned income over $2,500 (research 01 sec 3); a raise adds 15 cents per dollar.';
    case 'nj_eitc': return (b.nj_eitc - a.nj_eitc > 100 && a.fed_eitc === 0)
      ? 'Not expected: NJ EITC is 40% of the federal EIC in every case (spec: New Jersey resident rules); the flat no-child $260 / $266 jump was dropped (decisions.md 2026-12-08 "Findings of the direct source audit"). Investigate.'
      : 'Real rule: NJ EITC = 40% of federal EIC (research 04 sec 6), so it follows the federal EIC band steps.';
    case 'nj_tax_before_credits':
      if (crosses(a.nj_gross_income, b.nj_gross_income, 20000)) {
        if (b.nj_tax_before_credits > a.nj_tax_before_credits) return `Real rule: spec: New Jersey resident rules (no-tax threshold) / research 13: line 29 at or below $20,000 owes no NJ tax, above it the full Tax Table amount applies (a cliff), and the property tax deduction or $50 credit unlocks at the same point (research 09 sec 9). Here NJ tax rose ${a.nj_tax_before_credits} -> ${b.nj_tax_before_credits} but total_tax still fell because the federal total moved ${b.fed_total_tax - a.fed_total_tax} (federal EIC ${b.fed_eitc - a.fed_eitc >= 0 ? '+' : ''}${b.fed_eitc - a.fed_eitc}, refundable child credit ${b.fed_actc - a.fed_actc >= 0 ? '+' : ''}${b.fed_actc - a.fed_actc} on the raise).`;
        return 'Real rule: NJ property tax deduction/credit needs line 29 above $20,000 (research 09 sec 9); crossing it unlocks the deduction (or $50 credit), a cliff.';
      }
      if (a.nj_uses_property_deduction !== b.nj_uses_property_deduction) return 'Real rule: Worksheet I flips between the property tax deduction and the $50 credit (research 04 sec 7a).';
      return 'NJ tax table band ($50) or bracket.';
    case 'nj_property_credit': return 'Real rule: $50 property tax credit starts above $20,000 line 29 (research 09 sec 9).';
    case 'ny_tax':
      if (crosses(a.ny_federal_agi, b.ny_federal_agi, 25000000)) return 'Real rule: NY AGI over $25,000,000 switches to Tax Computation Worksheet 6 (flat 10.9% on all taxable income, research 03 sec 3), a statutory cliff.';
      if (crosses(a.ny_federal_agi, b.ny_federal_agi, 1000000) || crosses(a.ny_federal_agi, b.ny_federal_agi, 10000000)) return 'Real rule: IT-196 itemized limitation at NY AGI $1,000,000 / $10,000,000 (only 50% / 25% of charity kept, research 03 sec 5), a cliff.';
      if (a.ny_credits !== b.ny_credits && b.ny_credits > a.ny_credits) return 'Real rule: IT-216 line 13 limitation decimals are not monotone (e.g. 0.863 at $54,800-55,000 then 0.927 at $55,000-55,200; 0.476 at $64,800-65,000 then 0.600), so the NY care credit jumps up at the band edge (research 09 sec 2).';
      if (b.ny_income_pct < a.ny_income_pct) return 'Real rule: the raise is non-NY income for the NY return (NJ-worker spouse), so the IT-203 income percentage (rounded to 4 decimals, research 03 1.3) steps down by 0.0001 and NY tax falls by about 0.0001 x base tax.';
      if (crosses(a.ny_federal_agi, b.ny_federal_agi, 107650)) return 'Real rule: NY recapture worksheets start above NY AGI $107,650 (research 03 sec 3).';
      return 'NY tax table band, recapture phase-in step (4-decimal ratio) or bracket.';
    case 'nj_coj_credit': return 'NJ credit for NY tax follows NY tax (research 04 sec 7a).';
    case 'fed_care_credit': return 'Federal care credit is capped by tax (Form 2441 line 10-11, research 08 1a); a raise that adds tax lets more of the credit through, or the rate drops 1 point per $2,000 of AGI.';
    case 'fed_ctc_nonrefundable': return 'CTC phase-out: $50 per child per $1,000 AGI step above $400,000 (research 01 sec 3), or the tax-liability limit.';
    case 'fed_regular_tax': return 'Federal tax table band, $100,000 table limit, or a standard / itemized switch.';
    case 'fed_amt': return 'AMT exemption phase-out or the 26/28% breakpoint (research 07 sec 4).';
    case 'fed_niit': return 'NIIT starts at $250,000 MAGI (research 07 sec 3).';
    case 'payroll_total': return 'Payroll wage base cap or NY DBL/PFL maximum (research 02).';
    case 'nj_ctc': return 'Real rule: NJ child tax credit tiers on line 42 (research 04 sec 6).';
    case 'nj_care_credit': return 'Real rule: NJ care credit tiers on line 42 (research 08 1d), or the federal credit it follows.';
    default: return '';
  }
}
const nyPctNote = 'Cause: engine rounds NY wages per spouse including Form 2441 line 26 («E:roundHalfUp(s.box1 + s.taxableBenefits) : 0») while fed_wages rounds the joint total, so per-spouse rounding can push the NY column $1 above the federal column; IT-203 line 31 NY column should be capped at the federal amount.';
module.exports = { nyPctNote, classify, byId, list: D, setOrder, eicResearch, eicVerdict, negativeSavingsCause, negativeSavingsNote,
  negativeSavingsExplanation, swapCause, cliffExplanation, hasEicOracle };
