/*
 * STUB ENGINE. NOT REAL TAX MATH.
 * Placeholder used only until src/engine.js exists, so the page can be built and tested.
 * It returns every contract key with rough, made-up numbers. build.js uses the real
 * engine automatically as soon as src/engine.js is present.
 */
(function (root) {
  'use strict';

  function n(x) { return typeof x === 'number' && isFinite(x) ? x : 0; }
  function r(x) { return Math.round(x); }

  function computeTaxes(input) {
    input = input || {};
    var warnings = ['STUB engine: these figures are placeholders, not real tax calculations.'];
    var sp = Array.isArray(input.spouses) ? input.spouses : [];
    var a = sp[0] || {}, b = sp[1] || {};
    var deps = Array.isArray(input.dependents) ? input.dependents : [];
    var dc = input.dcfsa || { amount: 0, spouse: 0 };

    function wages(s, i) {
      var w = n(s.salary) - n(s.k401) - n(s.healthPremiums) - (dc.spouse === i ? n(dc.amount) : 0);
      if (w < 0) { warnings.push('Pre-tax amounts exceed salary; clamped.'); w = 0; }
      return w;
    }
    var wa = wages(a, 0), wb = wages(b, 1);
    var inv = n(input.interest) + n(input.ordDividends) + n(input.stGains) + n(input.ltGains);
    if (n(input.qualDividends) > n(input.ordDividends)) warnings.push('Qualified dividends were more than ordinary dividends; clamped.');
    ['interest', 'ordDividends', 'qualDividends', 'stGains', 'ltGains', 'donations', 'propertyTax', 'mortgageInterest', 'childcare']
      .forEach(function (k) { if (n(input[k]) < 0) warnings.push('Negative ' + k + ' set to 0.'); });

    var agi = Math.max(0, wa + wb + inv);
    var std = input.year === 2026 ? 32200 : 31500;
    var salt = Math.min(40000, n(input.propertyTax) + r(agi * 0.06));
    var charity = Math.max(0, n(input.donations));
    var itemized = salt + charity + Math.max(0, n(input.mortgageInterest));
    var itemizes = itemized > std;
    var taxable = Math.max(0, agi - (itemizes ? itemized : std));
    var regular = r(taxable * 0.18);
    var kids = deps.filter(function (d) { return n(d.age) < 17; }).length;
    var others = deps.length - kids;
    var ctc = Math.min(regular, kids * 2200 + others * 500);
    var v = {
      fed_wages: wa + wb, fed_agi: agi, fed_std_deduction: std, fed_salt_deduction: salt,
      fed_charity_deduction: charity, fed_itemized_total: itemized, fed_itemizes: itemizes,
      fed_taxable_income: taxable, fed_regular_tax: regular, fed_amt: 0,
      fed_care_credit: n(input.childcare) > 0 ? 600 : 0, fed_ctc_nonrefundable: ctc, fed_actc: 0, fed_eitc: 0,
      fed_niit: inv > 50000 ? r(inv * 0.038) : 0, fed_addl_medicare: 0, fed_addl_medicare_withheld: 0
    };
    v.fed_total_tax = Math.max(0, v.fed_regular_tax + v.fed_amt - v.fed_care_credit - v.fed_ctc_nonrefundable) +
      v.fed_niit + v.fed_addl_medicare - v.fed_actc - v.fed_eitc;

    function payroll(s, w, suf) {
      v['ss' + suf] = r(Math.min(w, 176100) * 0.062);
      v['medicare' + suf] = r(w * 0.0145);
      var ny = s.workState === 'NY', nj = s.workState === 'NJ';
      v['ny_sdi' + suf] = ny ? 31 : 0;
      v['ny_pfl' + suf] = ny ? r(Math.min(w, 91000) * 0.00388) : 0;
      v['nj_ui' + suf] = nj ? r(Math.min(w, 43300) * 0.00425) : 0;
      v['nj_tdi' + suf] = nj ? r(Math.min(w, 165400) * 0.0019) : 0;
      v['nj_fli' + suf] = nj ? r(Math.min(w, 165400) * 0.0033) : 0;
    }
    payroll(a, a.workState === 'none' ? 0 : wa, '_a');
    payroll(b, b.workState === 'none' ? 0 : wb, '_b');
    v.payroll_total = ['ss', 'medicare', 'ny_sdi', 'ny_pfl', 'nj_ui', 'nj_tdi', 'nj_fli'].reduce(function (t, k) {
      return t + v[k + '_a'] + v[k + '_b'];
    }, 0);

    var nySource = (a.workState === 'NY' ? wa : 0) + (b.workState === 'NY' ? wb : 0);
    var anyNy = nySource > 0 || a.workState === 'NY' || b.workState === 'NY';
    var nyTaxable = Math.max(0, agi - 16050 - deps.length * 1000);
    var nyBefore = r(nyTaxable * 0.06);
    var pct = agi > 0 ? Math.round((nySource / agi) * 10000) / 10000 : 0;
    v.ny_federal_agi = anyNy ? agi : 0; v.ny_source_income = anyNy ? nySource : 0;
    v.ny_deduction = anyNy ? 16050 : 0; v.ny_itemizes = false; v.ny_exemptions = anyNy ? deps.length * 1000 : 0;
    v.ny_taxable_income = anyNy ? nyTaxable : 0; v.ny_tax_before_credits = anyNy ? nyBefore : 0;
    v.ny_credits = 0; v.ny_base_tax = anyNy ? nyBefore : 0; v.ny_income_pct = anyNy ? pct : 0;
    v.ny_tax = anyNy ? r(nyBefore * pct) : 0;

    var njTaxable = Math.max(0, agi + n(a.k401) * 0 - 2000 - deps.length * 1500);
    var njBefore = r(njTaxable * 0.05);
    var useProp = n(input.propertyTax) > 0;
    v.nj_gross_income = agi; v.nj_exemptions = 2000 + deps.length * 1500;
    v.nj_property_deduction = Math.min(15000, Math.max(0, n(input.propertyTax)));
    v.nj_uses_property_deduction = useProp; v.nj_taxable_income = njTaxable;
    v.nj_tax_before_credits = njBefore; v.nj_coj_credit = Math.min(njBefore, v.ny_tax);
    v.nj_property_credit = useProp ? 0 : 50; v.nj_ctc = 0; v.nj_eitc = 0; v.nj_care_credit = 0;
    v.nj_total_tax = njBefore - v.nj_coj_credit - v.nj_property_credit;

    // Both blank -> assumed (null); otherwise blanks count as 0.
    function withheld(key) {
      var vals = [a, b].map(function (s) { return s.withheld ? s.withheld[key] : null; });
      return vals.every(function (x) { return x === null || x === undefined; }) ? null :
        vals.reduce(function (t, x) { return t + n(x); }, 0);
    }
    var wf = withheld('fed'), wn = withheld('ny'), wj = withheld('nj');
    v.fed_withheld = wf === null ? v.fed_total_tax - v.fed_addl_medicare_withheld : wf;
    v.fed_balance = v.fed_total_tax - v.fed_withheld - v.fed_addl_medicare_withheld;
    v.ny_withheld = wn === null ? v.ny_tax : wn; v.ny_balance = v.ny_tax - v.ny_withheld;
    v.nj_withheld = wj === null ? v.nj_total_tax : wj; v.nj_balance = v.nj_total_tax - v.nj_withheld;

    v.total_tax = v.fed_total_tax + v.payroll_total + v.ny_tax + v.nj_total_tax;
    v.gross_income = Math.max(0, n(a.salary)) + Math.max(0, n(b.salary)) + Math.max(0, inv);
    v.effective_rate = v.gross_income > 0 ? Math.round((v.total_tax / v.gross_income) * 10000) / 10000 : 0;
    v.take_home = v.gross_income - v.total_tax - n(a.k401) - n(a.healthPremiums) -
      n(b.k401) - n(b.healthPremiums) - n(dc.amount);

    // spec "Outputs": income tagged by state.
    function njWages(s, i) { return Math.max(0, n(s.salary) - n(s.k401) - (dc.spouse === i ? n(dc.amount) : 0)); }
    v.fed_wages_a = wa; v.fed_wages_b = wb;
    v.ny_source_wages_a = a.workState === 'NY' ? wa : 0;
    v.ny_source_wages_b = b.workState === 'NY' ? wb : 0;
    v.nj_wages_a = njWages(a, 0); v.nj_wages_b = njWages(b, 1);
    v.investment_income = Math.max(0, inv);
    v.nj_income_taxed_by_ny = Math.min(v.ny_source_wages_a + v.ny_source_wages_b, v.nj_gross_income);
    v.donation_savings = r(charity * 0.3);
    return { values: v, warnings: warnings, detail: { stub: true } };
  }

  var api = { computeTaxes: computeTaxes, isStub: true };
  root.TaxEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
