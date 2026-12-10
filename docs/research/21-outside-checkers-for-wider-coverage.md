# 21 - Outside checkers for the wider coverage

Survey date: 2026-12-10. Scope: the coverage planned in `docs/roadmap.md` (filing statuses Single, Head of household, Married filing separately; New York State residents; New York City residents; Yonkers residents and the Yonkers earnings tax; the New Jersey nonresident return with New York's credit for tax paid to New Jersey), tax years 2025 and 2026.

**Every number in this file is the output of an outside tool on a made-up household. None of them is an official figure.** They are comparison anchors for later work, not sources for `PARAMS` (CLAUDE.md hard rule 1). Where a tool output is wrong against an official document, this file says so and quotes the document.

## Bottom line

- **PolicyEngine-US 2.201.4** is now the widest checker. Since the version the oracles use (2.188.0) it has New York City resident tax with its credits, the Yonkers resident surcharge, a Yonkers nonresident earnings tax, and NY and NJ employee payroll contributions, all for 2025 and 2026, all filing statuses. Limits: one state per household (no nonresident returns, no credit for tax paid to the other state), payroll follows the home state, not the work state, the Yonkers earnings tax only applies to New York residents, and the Yonkers surcharge goes negative when refundable credits exceed the tax.
- **OpenTaxSolver 2025 through tenforty 2025.14** checks 2025 only: federal by status, IT-201 by status, NYC resident tax (only through a private tenforty function), NJ-1040 by status, and Schedule NJ-COJ. It computes no Yonkers tax and no IT-112-R credit (both are input lines). No 2026.
- **PSL Tax-Calculator 6.9.1** checks federal tax by all four statuses for 2025 and 2026. No state or local tax.
- **NBER TAXSIM 35** cannot be used: its own documentation says state law "through 2021" and years up to 2023, with no residency or city inputs. The site returned HTTP 503.
- No tool computes: the New York nonresident return (IT-203), the New Jersey nonresident return (NJ-1040NR), New York's credit for tax paid to New Jersey (IT-112-R), the Yonkers earnings tax for New Jersey residents, and the New Jersey credit for tax paid to New York in 2026. These need hand-prepared returns.

## Environment and versions

Scratch environment (not in the repo): a local working folder (session scratch; it may be wiped, so the household definitions and scripts needed to rebuild every run are in this file).

```
uv venv --python 3.13 .venv && VIRTUAL_ENV=.venv uv pip install policyengine-us taxcalc tenforty
VIRTUAL_ENV=.venv uv pip list | grep -iE "policyengine|taxcalc|tenforty"; .venv/bin/python -V
```

```
policyengine-core  3.47.0
policyengine-us    2.201.4
taxcalc            6.9.1
tenforty           2025.14
Python 3.13.15
```

Python 3.13 was used because taxcalc 6.9.x dropped Python 3.12 (research file 06 B4). The repo's oracle venv is Python 3.12 with policyengine-us 2.188.0, taxcalc 6.8.5 (`tests/oracles/README.md`), so the new PolicyEngine features below need a venv upgrade.

## Made-up households

Same households in every tool. Wages are W-2 wages with no pre-tax deductions; no investment income.

| Id | Status | Adults (age, wages) | Children (ages) | Childcare | Property tax / mortgage interest / donations |
|---|---|---|---|---|---|
| H1_single_low | Single | 30, $38,000 | none | 0 | 0 |
| H2_hoh_mid_2kids | Head of household | 40, $85,000 | 6, 10 | $6,000 | 0 |
| H3_mfj_high_1kid | Married filing jointly | 45, $240,000; 43, $160,000 | 12 | 0 | $15,000 / $20,000 / $8,000 |
| H4_mfs_mid | Married filing separately (one spouse's return) | 50, $130,000 | none | 0 | 0 |
| H5_hoh_low_2kids | Head of household | 28, $22,000 | 3, 7 | $4,000 | 0 |

Locales run in PolicyEngine (household variables `state_name`, `in_nyc`, `in_yonkers`, person variable `ny_yonkers_nonresident_earnings`):

| Locale | state_name | in_nyc | in_yonkers | Yonkers wages |
|---|---|---|---|---|
| NY_rest (New York State outside the two cities) | NY | false | false | 0 |
| NYC | NY | true | false | 0 |
| Yonkers_res | NY | false | true | 0 |
| NY_rest_works_Yonkers | NY | false | false | all wages |
| NJ | NJ | false | false | 0 |
| NJ_works_Yonkers | NJ | false | false | all wages |

Input caveats that explain tool-to-tool differences below (not tool errors):

- PolicyEngine fills the state income tax part of SALT with its own estimate of the home state's tax; Tax-Calculator and OpenTaxSolver got no state income tax (only property tax). So H3 federal tax differs between tools. H1, H2, H4, H5 do not itemize and agree.
- OpenTaxSolver NJ runs got no property tax line (`L40a`), PolicyEngine did, so H3 NJ taxable income differs by the $15,000 property tax deduction.
- OpenTaxSolver NY needs the `Exemptions` input set to the number of people (filer, spouse, dependents) for the household credits. The main runs passed only `L36` (dependents); see the H5 rerun.

---

## 1. PolicyEngine-US 2.201.4

License: AGPL-3.0. Offline, local Python package.

### 1a. What exists (code read in the installed package)

```
P=.venv/lib/python3.13/site-packages/policyengine_us
find $P/variables/gov/local/ny $P/parameters/gov/local/ny -type f | sort
```

Trimmed output:

```
parameters/gov/local/ny/nyc/tax/income/rates/{head_of_household,joint,separate,single,surviving_spouse}.yaml
parameters/gov/local/ny/nyc/tax/income/credits/{cdcc,eitc,household,income_tax_elimination,school,...}
parameters/gov/local/ny/yonkers/tax/income/nonresident_rate.yaml
parameters/gov/local/ny/yonkers/tax/income/resident_surcharge_rate.yaml
variables/gov/local/ny/nyc/tax/income/nyc_income_tax.py (+ before_credits, credits, taxable_income)
variables/gov/local/ny/nyc/tax/income/credits/{cdcc/nyc_cdcc.py, household/nyc_household_credit.py, nyc_eitc.py,
    school/nyc_school_tax_credit.py, income_tax_elimination/nyc_income_tax_elimination_credit.py, ...}
variables/gov/local/ny/yonkers/in_yonkers.py
variables/gov/local/ny/yonkers/ny_yonkers_nonresident_earnings.py
variables/gov/local/ny/yonkers/tax/income/ny_yonkers_income_tax.py
```

Yonkers formula (`ny_yonkers_income_tax.py`, quoted):

```
defined_for = StateCode.NY
...
resident_surcharge = where(resident, ny_income_tax, 0) * p.resident_surcharge_rate
# The rate applies to gross Yonkers-source earnings (the input); it
# omits the Form Y-203 line-4 allowable exclusion and the Schedule A/C
# in/out-of-Yonkers allocation.
nonresident_tax = tax_unit.sum(max_(nonresident_earnings, 0)) * p.nonresident_rate
return resident_surcharge + where(resident, 0, nonresident_tax)
```

Rates: `resident_surcharge_rate` 0.1675 from 2021, `nonresident_rate` 0.005 from 2021, both 0 from 2028 (citing Chapter 159 of 2025).

Payroll: `variables/gov/states/ny/tax/payroll/` has `ny_employee_paid_family_leave_contribution`, `ny_employee_disability_benefits_contribution` (`defined_for = StateCode.NY`); `variables/gov/states/nj/tax/payroll/` has `nj_employee_temporary_disability_insurance_contribution`, `nj_employee_family_leave_insurance_contribution`, `nj_employee_unemployment_insurance_contribution`, `nj_employee_workforce_fund_contribution`.

Absent (how established):

```
grep -rl "nonresident\|non_resident" $P/variables/gov/states | head      # files in ga, nd, ar, hi, de, oh only; none under ny or nj
ls $P/variables/gov/states/nj/tax/income/credits                       # anchor cdcc ctc eitc property_tax_credit property_tax_relief staynj
ls $P/variables/gov/states/ny/tax/income/credits                       # ... no resident credit / IT-112-R variable
grep -rlniE "other.?state|other.?jurisdiction|taxes paid to|it-112|coj" $P/variables/gov/states/ny $P/variables/gov/states/nj
    # only ny/ocfs/ccap files (child care program), nothing in tax
cat $P/parameters/gov/states/ny/tax/income/credits/non_refundable.yaml # 2022+: ny_household_credit, solar, geothermal
```

So PolicyEngine has no NY nonresident return, no NJ nonresident return, no NJ credit for tax paid to other states and no NY resident credit for tax paid to other states.

### 1b. Runs

Script `pe_probe.py` (appendix A), command and timing:

```
.venv/bin/python pe_probe.py 2025 > pe_2025.jsonl & .venv/bin/python pe_probe.py 2026 > pe_2026.jsonl; wait    # 22 s
.venv/bin/python pe_h5.py > pe_h5.jsonl                                                                        # H5 only
```

No variable returned an error in any of the 56 runs. Filing status read back with `sim.calculate("filing_status", year, decode_enums=True)`: H1 `SINGLE`, H2 and H5 `HEAD_OF_HOUSEHOLD` (derived from one adult with children), H3 `JOINT`, H4 `SEPARATE` (set as an input on a one-person tax unit).

**Federal (`income_tax`) and New York State (`ny_taxable_income`, `ny_income_tax_before_credits`, credits, `ny_income_tax`), locale NY_rest**

| Year | Household | AGI | income_tax | ny_taxable_income | ny_income_tax_before_credits | ny_household_credit | ny_eitc | ny_ctc | ny_cdcc | ny_income_tax |
|---|---|---|---|---|---|---|---|---|---|---|
| 2025 | H1 | 38,000 | 2,431.50 | 30,000 | 1,485.00 | 0 | 0 | 0 | 0 | 1,485.00 |
| 2025 | H2 | 85,000 | 1,425.00 | 71,800 | 3,700.38 | 0 | 0 | 495 | 720 | 2,485.38 |
| 2025 | H3 | 400,000 | 63,883.30 | 366,750 | 25,121.93 | 0 | 0 | 0 | 0 | 25,121.93 |
| 2025 | H4 | 130,000 | 20,267.00 | 122,000 | 7,005.65 | 0 | 0 | 0 | 0 | 7,005.65 |
| 2025 | H5 | 22,000 | -10,077.00 | 8,800 | 352.00 | 80 | 2,065.60 | 1,330 | 1,364 | -4,487.60 |
| 2026 | H1 | 38,000 | 2,380.00 | 30,000 | 1,455.00 | 0 | 0 | 0 | 0 | 1,455.00 |
| 2026 | H2 | 85,000 | 748.00 | 71,800 | 3,628.57 | 0 | 0 | 835 | 2,250 | 543.57 |
| 2026 | H3 | 400,000 | 63,953.48 | 368,250 | 25,225.47 | 0 | 0 | 0 | 0 | 25,225.47 |
| 2026 | H4 | 130,000 | 19,934.00 | 122,000 | 6,883.20 | 0 | 0 | 0 | 0 | 6,883.20 |
| 2026 | H5 | 22,000 | -10,241.00 | 8,800 | 343.20 | 80 | 2,114.80 | 1,500 | 2,130 | -5,481.60 |

2026 New York values come from PolicyEngine parameter files; New York has published no 2026 resident forms (`docs/verification.md`).

**New York City, locale NYC** (`nyc_taxable_income`, `nyc_income_tax_before_credits`, `nyc_household_credit`, `nyc_school_tax_credit`, `nyc_eitc`, `nyc_cdcc`, `nyc_income_tax_elimination_credit`, `nyc_income_tax`; state values identical to NY_rest)

| Year | Household | NYC taxable | Before credits | Household credit | School tax credit | NYC EITC | NYC care credit | Elimination credit | nyc_income_tax |
|---|---|---|---|---|---|---|---|---|---|
| 2025 | H1 | 30,000 | 1,049.37 | 0 | 125.04 | 0 | 0 | 0 | 924.33 |
| 2025 | H2 | 71,800 | 2,633.17 | 0 | 218.87 | 0 | 0 | 0 | 2,414.30 |
| 2025 | H3 | 366,750 | 13,990.54 | 0 | 823.94 | 0 | 0 | 0 | 13,166.59 |
| 2025 | H4 | 122,000 | 4,603.89 | 0 | 334.80 | 0 | 0 | 0 | 4,269.09 |
| 2025 | H5 | 8,800 | 270.86 | 30 | 78.05 | 1,144.18 | 511.50 | 0 | -1,492.86 |
| 2026 | H1 | 30,000 | 1,049.37 | 0 | 125.04 | 0 | 0 | 0 | 924.33 |
| 2026 | H2 | 71,800 | 2,633.17 | 0 | 218.87 | 0 | 0 | 0 | 2,414.30 |
| 2026 | H3 | 368,250 | 14,048.68 | 0 | 827.36 | 0 | 0 | 0 | 13,221.31 |
| 2026 | H4 | 122,000 | 4,603.89 | 0 | 334.80 | 0 | 0 | 0 | 4,269.09 |
| 2026 | H5 | 8,800 | 270.86 | 30 | 78.05 | 1,170.41 | 798.75 | 0 | -1,806.35 |

H3 NYC federal `income_tax` is 63,174.00 (2025) and 63,060.00 (2026): PolicyEngine adds NYC tax to its SALT estimate.

**Yonkers (`ny_yonkers_income_tax`)**

| Year | Household | Yonkers_res (surcharge) | ny_income_tax x 0.1675 | NY_rest_works_Yonkers (earnings tax) | Wages x 0.005 | NJ_works_Yonkers |
|---|---|---|---|---|---|---|
| 2025 | H1 | 248.74 | 248.74 | 190.00 | 190.00 | 0 |
| 2025 | H2 | 416.30 | 416.30 | 425.00 | 425.00 | 0 |
| 2025 | H3 | 4,207.92 | 4,207.92 | 2,000.00 | 2,000.00 | 0 |
| 2025 | H4 | 1,173.45 | 1,173.44 | 650.00 | 650.00 | 0 |
| 2025 | H5 | **-751.67** | -751.67 | not run | | not run |
| 2026 | H1 | 243.71 | 243.71 | 190.00 | 190.00 | 0 |
| 2026 | H2 | 91.05 | 91.05 | 425.00 | 425.00 | 0 |
| 2026 | H3 | 4,225.27 | 4,225.27 | 2,000.00 | 2,000.00 | 0 |
| 2026 | H4 | 1,152.94 | 1,152.94 | 650.00 | 650.00 | 0 |
| 2026 | H5 | **-918.17** | -918.17 | not run | | not run |

Checked against the official documents:

- Surcharge base. IT-201-I (2025) page 17, Yonkers worksheet (https://www.tax.ny.gov/pdf/2025/inc/it201i_2025.pdf#page=17): "a Amount from line 46", minus "b Amount from Form IT-213 ... line 9", "c ... IT-214 ... line 20", "d ... IT-216 ... line 14", "e ... IT-215 ... line 16", "f ... IT-209", "g ... IT-272", "h Total from lines 69 and 69a", "i ... IT-201-ATT, line 13", "k STAR reconciliation amount"; "m Subtract line l from line a"; "n Yonkers resident tax rate (16.75%)". So subtracting the refundable credits, as PolicyEngine does through `ny_income_tax`, follows the worksheet. H1 to H4 are plausible anchors.
- **Negative surcharge (H5).** PolicyEngine returns a negative Yonkers tax when refundable credits exceed the state tax. IT-201 line 55 is a tax line, so a negative entry is not possible; treat H5 as a PolicyEngine defect, and confirm the zero floor in the worksheet wording before relying on it (the extracted line m text has no "if zero or less" phrase).
- Earnings tax exclusion. Form Y-203 (https://www.tax.ny.gov/pdf/current_forms/it/y203_fill_in.pdf), "Exclusion table (for line 4)": for 12 months, wages over $0 to $10,000: $3,000; over $10,000 to $20,000: $2,000; over $20,000 to $30,000: $1,000; none above $30,000. PolicyEngine omits it (code comment above), so its earnings tax is right only when Yonkers wages exceed $30,000 (true for H1 to H4). It also takes Yonkers-source wages as an input; it does not do the Y-203 days allocation.
- **New Jersey residents working in Yonkers get 0** (`defined_for = StateCode.NY`). The Yonkers earnings tax applies to them (`docs/roadmap.md`, Known gap), so PolicyEngine cannot check that case.

**New Jersey resident, locale NJ** (`nj_taxable_income`, `nj_main_income_tax`, `nj_income_tax`)

| Year | Household | nj_taxable_income | nj_main_income_tax | nj_income_tax |
|---|---|---|---|---|
| 2025 | H1 | 37,000 | 612.50 | 612.50 |
| 2025 | H2 | 81,000 | 1,700.25 | 1,340.25 |
| 2025 | H3 | 381,500 | 20,259.05 | 20,259.05 |
| 2025 | H4 | 129,000 | 6,091.05 | 6,091.05 |
| 2025 | H5 | 18,000 | 252.00 | -3,608.80 |
| 2026 | H1 | 37,000 | 612.50 | 612.50 |
| 2026 | H2 | 81,000 | 1,700.25 | 1,160.25 |
| 2026 | H3 | 381,500 | 20,259.05 | 20,259.05 |
| 2026 | H4 | 129,000 | 6,091.05 | 6,091.05 |
| 2026 | H5 | 18,000 | 252.00 | -3,924.40 |

**Employee state payroll contributions** (sum over adults; NY locales give NY lines only, NJ locales NJ lines only)

| Year | Household | NY family leave | NY disability | NJ TDI | NJ FLI | NJ UI | NJ workforce |
|---|---|---|---|---|---|---|---|
| 2025 | H1 | 147.44 | 31.20 | 87.40 | 125.40 | 145.35 | 16.15 |
| 2025 | H2 | 329.80 | 31.20 | 195.50 | 280.50 | 165.62 | 18.40 |
| 2025 | H3 | 709.06 | 62.40 | 748.42 | 1,073.82 | 331.24 | 36.81 |
| 2025 | H4 | 354.53 | 31.20 | 299.00 | 429.00 | 165.62 | 18.40 |
| 2025 | H5 | 85.36 | 31.20 | 50.60 | 72.60 | 84.15 | 9.35 |
| 2026 | H1 | 164.16 | 31.20 | 72.20 | 87.40 | 145.35 | 16.15 |
| 2026 | H2 | 367.20 | 31.20 | 161.50 | 195.50 | 171.36 | 19.04 |
| 2026 | H3 | 823.82 | 62.40 | 629.09 | 761.53 | 342.72 | 38.08 |
| 2026 | H4 | 411.91 | 31.20 | 247.00 | 299.00 | 171.36 | 19.04 |
| 2026 | H5 | 95.04 | 31.20 | 41.80 | 50.60 | 84.15 | 9.35 |

These follow the household's `state_name` (each variable is `defined_for` its state), not where the person works. A New Jersey resident working in New York owes New York disability and family leave, which PolicyEngine gives only in a run with `state_name = NY`. Usable as a check of the per-state formulas, with a second run per work state.

---

## 2. OpenTaxSolver 2025 through tenforty 2025.14

License: tenforty MIT; OpenTaxSolver GPL. Offline (compiled OTS programs inside the wheel).

### 2a. What exists

```
.venv/bin/python -c "from tenforty._ots_form_models import OTS_FORM_CONFIG as C; print(sorted(set(c['year'] for c in C))); \
  print(sorted(set(c['form_id'] for c in C if c['year']==2025)))"
```

```
[2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]
['AZ_140', 'CA_540', 'Form_2210', ..., 'MA_1', 'MI_1040', 'NC_D400', 'NJ_1040', 'NY_IT201', 'OH_IT1040', 'OR_40', 'PA_40', 'US_1040', ..., 'VA_760']
```

No IT-203, no NJ-1040NR, no 2026. tenforty's own facts file (`tenforty/state_facts.py`): "A full-year resident of the return's state; part-year and nonresident returns are not modelled."

OTS NY source (`tenforty/otslib/ots_2024_NY_IT201.cpp`; 2025 ships compiled only), quoted:

```
GetLine( "L55", &L[55] );   /* Yonkers resident income tax surcharge */
GetLine( "L56", &L[56] );   /* Yonkers non-resident earnings tax (Form &-203) */
GetLineF( "L41", &L[41] );  /* Resident credit, Form IT-112-R or IT-112-C */
if (nyc_resident) { ... L47a = NYcityTaxRateFunction( L[47], status ); ... /* Yonkers case. */ ShowLineNonZero( 55 ); ...
    L[58] = L[54] + L54e + L[55] + L[56] + L[57]; }
/* L[70] = earned_income_credit; */
```

So Yonkers amounts and the IT-112-R resident credit are typed-in inputs, Yonkers lines are only added inside the NYC branch, and the NYC earned income credit is commented out. The NJ program reads `COJ1` and `COJ9a` and computes Schedule NJ-COJ. Status words accepted: `Single`, `Married/Joint`, `Married/Sep`, `Head_of_House`, `Widow`.

### 2b. Runs

Script `ots_probe.py` (appendix B):

```
.venv/bin/python ots_probe.py > ots.jsonl
```

2026, every case:

```
{"year": 2026, "case": "FED", "household": "H1_single_low", "error": "ValueError: No form available under key: [(2026, 'US_1040')]"}
```

NYC through the public function fails:

```
{"year": 2025, "case": "NY_NYC", "household": "H1_single_low", "error": "OTSInputError: 2025/NY_IT201 field 'NYC_Resident': OTS reads this line
 with a reader tenforty does not check, so evaluate_form accepts only its template default 'no'"}
```

It works through the private function `tenforty.core._evaluate_form_typed` (same OTS call without that input check; `ots_nyc.py`, appendix B). A private function can change in any tenforty release, so pin the version if the oracles use it.

**Federal 1040, 2025** (`L11b` AGI, `L12` deduction, `L15` taxable income, `L16` tax before credits). The raw-line path gives no child tax credit (research file 06 B5), so compare `L16` with Tax-Calculator `taxbc`.

| Household | Status | L11b | L12 | L15 | L16 |
|---|---|---|---|---|---|
| H1 | Single | 38,000 | 15,750 | 22,250 | 2,435 |
| H2 | Head_of_House | 85,000 | 23,625 | 61,375 | 7,025 |
| H3 | Married/Joint | 400,000 | 43,000 (itemized) | 357,000 | 71,374 |
| H4 | Married/Sep | 130,000 | 15,750 | 114,250 | 20,267 |
| H5 | Head_of_House | 22,000 | 23,625 | 0 | 0 |

H1 2,435 vs PolicyEngine and Tax-Calculator 2,431.50: OTS uses the IRS Tax Table, the others the rate formula (known, research file 06).

**NY IT-201, 2025, outside NYC** (`L33` NY AGI, `L34` deduction, `L37` taxable income, `L39` tax, `L40` household credit, `L46` total state tax)

| Household | L33 | L34 | L37 | L39 | L40 | L46 |
|---|---|---|---|---|---|---|
| H1 | 38,000 | 8,000 | 30,000 | 1,487 | 0 | 1,487 |
| H2 | 85,000 | 11,200 | 71,800 | 3,702 | 0 | 3,702 |
| H3 | 400,000 | 30,874.12 | 368,125.88 | 25,216.42 | 0 | 25,216.42 |
| H4 | 130,000 | 8,000 | 122,000 | 7,005.90 | 0 | 7,005.90 |
| H5 (`Exemptions` not set) | 22,000 | 11,200 | 8,800 | 353 | 40 | 313 |

**NYC, 2025** (`NYC_Resident=yes`; `L47a` NYC tax, `L48` NYC household credit, `L54` NYC tax after credits, `L69` school credit fixed amount, `L69a` school credit rate reduction)

| Household | L47 | L47a | L48 | L54 | L69 | L69a | L62 (state + city) |
|---|---|---|---|---|---|---|---|
| H1 | 30,000 | 1,050.00 | 0 | 1,050.00 | 63 | 62.04 | 2,537.00 |
| H2 | 71,800 | 2,633.37 | 0 | 2,633.37 | 63 | 155.87 | 6,335.37 |
| H3 | 368,125.88 | 14,044.16 | 0 | 14,044.16 | 0 | 827.08 | 39,260.58 |
| H4 | 122,000 | 4,603.72 | 0 | 4,603.72 | 63 | 271.80 | 11,609.62 |
| H5 (`Exemptions` not set) | 8,800 | 272.00 | 0 | 272.00 | 63 | 15.05 | 585.00 |

School tax credit agrees with PolicyEngine (`nyc_school_tax_credit` = L69 + L69a): H1 125.04, H2 218.87, H4 334.80. NYC tax before credits agrees within $0.63 (OTS H1 rounds to a table value).

H5 rerun with `Exemptions` (people count) set:

```
Exemptions 1 {'L40': 50.0, 'L44': 303.0, 'L47a': 272.0, 'L48': 10.0, 'L49': 262.0, 'L69': 63.0, 'L69a': 15.05}
Exemptions 3 {'L40': 70.0, 'L44': 283.0, 'L47a': 272.0, 'L48': 30.0, 'L49': 242.0, 'L69': 63.0, 'L69a': 15.05}
```

- NYC household credit 30 matches PolicyEngine and IT-201-I (2025) NYC table 6, row "20,000 to 22,500", 3 people: $30.
- **NYS household credit: OTS 70, PolicyEngine 80.** IT-201-I (2025) page 12, "New York State household credit table 2" (filing statuses 2, 4, 5), row "20,000 ... 22,000" reads "60 70 80 ..." for 1, 2, 3 people, and "22,000 ... 25,000" reads "50 60 70". Federal AGI is exactly $22,000, which is "over 20,000 but not over 22,000", so $80 is right. The 2024 OTS source tests `L[19] < 22000.0`, which sends an AGI equal to the row's top edge to the next row. An OTS boundary error; PolicyEngine is right here. Every household credit table edge needs a boundary household.

Yonkers and the resident credit, 2025 (inputs passed through, nothing computed):

```
NY_rest, L55=123, L56=45:  L46 1487.0, L61 1487.0          (Yonkers inputs ignored outside the NYC branch)
NYC,     L55=123, L56=45:  L54 1050.0, L55 123.0, L56 45.0, L58 1218.0, L61 2705.0
NY_rest, L41=500:          L41 500.0, L43 500.0, L44 987.0  (resident credit is whatever is typed in)
```

**NJ-1040, 2025** (`L13` exemptions, `L39` taxable income, `L43` tax, `L45` after credit)

| Household | Status | L13 | L39 | L43 | With COJ1 = half the wages, COJ9a = 3,000: COJ_3 (percent), COJ_8a, L44 credit, L45 |
|---|---|---|---|---|---|
| H1 | Single | 1,000 | 37,000 | 612 | 50, 306, 306, 306 |
| H2 | Head_of_House | 4,000 | 81,000 | 1,699 | 50, 849.50, 849.50, 849.50 |
| H3 | Married/Joint | 3,500 | 396,500 | 21,214.55 | 50, 10,607.28, 3,000, 18,214.55 |
| H4 | Married/Sep | 1,000 | 129,000 | 6,091.05 | 50, 3,045.53, 3,000, 3,091.05 |
| H5 | Head_of_House | 4,000 | 18,000 | 252 | not run |

H4 NJ tax 6,091.05 and H5 252 equal PolicyEngine `nj_main_income_tax`; H1 612 vs 612.50 and H2 1,699 vs 1,700.25 are table versus formula.

---

## 3. PSL Tax-Calculator 6.9.1

License: public domain (repo `LICENSE`: "The Tax-Calculator project is in the public domain within the United States."). Offline Python package. Federal only.

```
.venv/bin/python tc_probe.py     # appendix C; MARS 1 single, 2 joint, 3 separate, 4 head of household
```

| Year | Household | MARS | c00100 AGI | standard | c04800 taxable | taxbc | c07220 CTC | c11070 ACTC | iitax |
|---|---|---|---|---|---|---|---|---|---|
| 2025 | H1 | 1 | 38,000 | 15,750 | 22,250 | 2,431.50 | 0 | 0 | 2,431.50 |
| 2025 | H2 | 4 | 85,000 | 23,625 | 61,375 | 7,025 | 4,400 | 0 | 1,425 |
| 2025 | H3 | 2 | 400,000 | 0 (itemized) | 357,000 | 71,374 | 2,200 | 0 | 69,174 |
| 2025 | H4 | 3 | 130,000 | 15,750 | 114,250 | 20,267 | 0 | 0 | 20,267 |
| 2026 | H1 | 1 | 38,000 | 16,100 | 21,900 | 2,380 | 0 | 0 | 2,380 |
| 2026 | H2 | 4 | 85,000 | 24,150 | 60,850 | 6,948 | 4,400 | 0 | 748 |
| 2026 | H3 | 2 | 400,000 | 0 (itemized) | 359,000 | 71,356 | 2,200 | 0 | 69,156 |
| 2026 | H4 | 3 | 130,000 | 16,100 | 113,900 | 19,934 | 0 | 0 | 19,934 |

Agreement: `iitax` equals PolicyEngine `income_tax` for H1, H2, H4 in both years, and `taxbc` equals OTS `L16` for H2, H3, H4 (2025). H3 `iitax` differs from PolicyEngine because only PolicyEngine had state income tax in SALT (input caveat).

No state or local computation:

```
python -c "import json,taxcalc,os; d=json.load(open(os.path.join(os.path.dirname(taxcalc.__file__),'records_variables.json'))); ..."
205 variables
['c18300', 'e00700', 'e18400', 'e18500', 'fips']
```

Those five are the SALT deduction, state refund income, the state and local tax inputs, and a state code used for weighting; there is no state tax output.

---

## 4. Other checkers looked at

| Checker | Covers | How to run | License | Result here |
|---|---|---|---|---|
| NBER TAXSIM 35 (server) | Federal and state income tax, one state per record | `taxsim.nber.org` web or remote interface | Free use (NBER) | **Not usable.** `curl` of `https://taxsim.nber.org/`, `/taxsim35/`, `/taxsim36/` returned HTTP 503 on 2026-12-10 (research file 06 saw 504). Archived TAXSIM35 page (Wayback snapshot 2026-09-29, `http://web.archive.org/web/20260929201627/https://taxsim.nber.org/taxsim35/`) says: "As of 20 May 2022 TAXSIM35 incorporates state income tax laws through 2021 and federal law through 2023"; "year Tax year ending Dec 31 (4 digits between 1960 and 2023 ...). State tax laws are effectively inflated by 2.5%/year after 2021"; "mstat ... 1. single or head of household (unmarried) 2. joint (married) 6. separate". The input list has one `state` and no residence, work state or city field; "local income tax" appears only as part of the `otheritem` itemized deduction input. So no 2025/2026 law, no New York City or Yonkers, no nonresident returns. |
| TAXSIM 35 WebAssembly build (`usincometaxes` R package, `inst/taxsim/taxsim.js`, `taxsim.wasm`, last updated 2025-10-29; from `tmm1/taxsim.js`, last pushed 2022-06-14) | Same model, runs offline | Node | usincometaxes: MIT + file; taxsim.js repo: no license file | Downloaded. Running it was blocked by this session's permission policy (executing downloaded code). Not needed: the same TAXSIM 35 code, so the documented year range (to 2023) and lack of city and residency inputs above apply. |
| policyengine-taxsim (`PolicyEngine/policyengine-taxsim`, MIT, pushed 2026-12-09) | TAXSIM input format | Python | MIT | Not run: for 2021 and later it calls PolicyEngine (research file 06 B2), so not independent. |
| Tax-Brain (`PSLmodels/Tax-Brain`, MIT, pushed 2026-04-13) | Federal | Python | MIT | Not run: wraps Tax-Calculator, so not independent and federal only. |
| UsTaxes (`ustaxes/UsTaxes`, AGPL-3.0, pushed 2026-12-10) | Federal 1040 | TypeScript app | AGPL-3.0 | No state help. `src/forms/Y2025/stateForms/NY/Form.ts` and `NJ/Form.ts` are each one line, `export default class NYForm {}` / `class NJForm {}`. README: "Illinois is the only state return the app prepares, and only partially for 2020–2022. No state returns are generated for 2023–2025." |
| OpenTaxSolver standalone | Same programs as tenforty | Desktop app | GPL | SourceForge file feed (`https://sourceforge.net/projects/opentaxsolver/rss?path=/`) lists `OTS_2025/v23.07` as newest; no OTS_2026. Adds nothing over tenforty. |
| PolicyEngine YAML tests (`policyengine_us/tests/policy/baseline/gov/local/ny/...`, 21 files for NYC and Yonkers, 71 for NY state tax; listed with `gh api repos/PolicyEngine/policyengine-us/git/trees/main?recursive=1`) | NYC credits, NYC tax, Yonkers tax | `policyengine-core test` | AGPL-3.0 | Expected values are written by PolicyEngine contributors, not official. Useful to read for the household shapes they test; not an independent check. |
| IRS MeF ATS scenarios, TY2025 (`https://www.irs.gov/e-file-providers/tax-year-2025-form-1040-series-and-extensions-modernized-e-file-mef-assurance-testing-system-ats-information`) | Federal 1040 and 1040-NR returns | PDF | Public | Downloaded scenario 1 (`ty25-1040-mef-ats-scenario-1-12012025.pdf`). The computed lines (11b, 15, 16, 24) are blank in the text and the PDF has 0 form fields: inputs only, no expected values. Not a checker. |
| New York Publication 95-T (2025), software developer acceptance test booklet (`https://www.tax.ny.gov/pdf/mef/pit/2025/pub95-t-2025.pdf`) | IT-201, IT-203 test returns | PDF | Public | Quote: "Test scenarios are provided with the calculation lines missing; your software should calculate those lines." No expected values. |
| New Jersey e-file developer test scenarios | NJ-1040, NJ-1040NR | | | Search found only the TY2023 developer handbook (`https://nj.gov/treasury/revenue/pdf/TY23NJ-1040DevelopersHandbookV10.pdf`); no published 2025 scenario set with values. |
| Official worked examples | | PDF | Public | IT-201-I (2025): household credit tables 1 to 3 (state) and 4 to 6 (city) with a few joint/part-year examples, Yonkers worksheet. IT-112-R-I (`https://www.tax.ny.gov/pdf/2025/inc/it112ri_2025.pdf`): sourcing examples and ratio examples ("$12,000 ... $36,000, the result would be 0.3333"), no full numeric return. NJ-1040NR-I current edition (`https://nj.gov/treasury/taxation/pdf/current/1040nri.pdf`) is already the 2026 edition: income percentage example ($20,000 / $30,000 = .6667) and the 2026 NJ-1040NR Tax Table with the example "taxable income ... $39,875 ... $628" for status 2. Y-203 form: exclusion table. These give table rows and ratio rules, not whole returns. |
| IRS Direct File, Free File Fillable Forms | Federal | Browser | | Direct File repo is archived and covers tax year 2024 only (research file 06 B5). Free File Fillable Forms needs an account and a browser session; not automatable. Neither does state returns. |
| New York and New Jersey withholding calculators | Paycheck withholding | Web | | Only withholding, not the annual liability. Not relevant to the return lines. |

---

## 5. Coverage matrix

Cells: **yes** = run here and produced the amount (command and output above); **partly** = what is missing; **no** = how established. "PE" = PolicyEngine-US 2.201.4, "OTS" = OpenTaxSolver 2025 via tenforty 2025.14, "TC" = Tax-Calculator 6.9.1. TAXSIM 35 is "no" in every cell for both years (documented law years end at 2021 for states and 2023 for federal, no city or residency inputs; section 4), so it has no column.

| Piece | PE 2025 | PE 2026 | OTS 2025 | OTS 2026 | TC 2025 | TC 2026 |
|---|---|---|---|---|---|---|
| Federal, Single | yes (`income_tax`, H1) | yes | yes (L16, H1) | no (`No form available under key: [(2026, 'US_1040')]`) | yes (MARS 1) | yes |
| Federal, Head of household | yes (H2, H5) | yes | yes (H2, H5; raw path has no child credit) | no (same error) | yes (MARS 4) | yes |
| Federal, Married filing jointly | yes (H3) | yes | partly (no child credit on the raw-line path) | no | yes (MARS 2) | yes |
| Federal, Married filing separately | yes (H4, `filing_status` input) | yes | yes (H4) | no | yes (MARS 3) | yes |
| NJ resident, Single | yes (`nj_main_income_tax`, H1) | yes | yes (L43, H1) | no | no (federal only: no state output among 205 variables) | no |
| NJ resident, Head of household | yes (H2, H5) | yes | yes (H2, H5) | no | no | no |
| NJ resident, Married filing jointly | yes (H3) | yes | yes (H3) | no | no | no |
| NJ resident, Married filing separately | yes (H4) | yes | yes (H4) | no | no | no |
| NY nonresident (IT-203), any status | no (no nonresident variable under `states/ny`, grep above) | no | no (no IT-203 form; tenforty: "part-year and nonresident returns are not modelled") | no | no | no |
| NY resident (IT-201), all statuses | yes (`ny_income_tax_before_credits`, credits, `ny_income_tax`) | yes (parameters only; no official 2026 forms) | partly (tax and household credit yes, with `Exemptions` set; household credit wrong at a row's top edge; EITC, child credit, care credit are input lines L63 to L65) | no | no | no |
| NYC resident tax and credits | yes (tax, household, school, EITC, care, elimination credits) | yes | partly (tax, household credit, school credits; only through private `_evaluate_form_typed`; NYC EITC line commented out in source, NYC care credit not computed) | no | no | no |
| Yonkers resident surcharge | partly (follows the IT-201-I worksheet but goes negative when refundable credits exceed tax: H5 -751.67) | partly (same, H5 -918.17) | no (L55 is an input, only added inside the NYC branch: NY_rest with L55=123 leaves L61 at 1487) | no | no | no |
| Yonkers earnings tax, NY resident working in Yonkers | partly (0.5% of the Yonkers wages input; no Y-203 exclusion, right only above $30,000; no days allocation) | partly (same) | no (L56 is an input) | no | no | no |
| Yonkers earnings tax, NJ resident working in Yonkers | no (`defined_for = StateCode.NY`: NJ_works_Yonkers gives 0 for every household) | no | no | no | no | no |
| NJ nonresident (NJ-1040NR) | no (no nonresident variable under `states/nj`) | no | no (only `NJ_1040`; tenforty quote above) | no | no | no |
| NJ credit for tax paid to NY (NJ-COJ) | no (NJ credits folder: anchor, cdcc, ctc, eitc, property_tax_credit, property_tax_relief, staynj) | no | yes (COJ1, COJ9a in; COJ_3, COJ_8a, L44 out; all statuses) | no | no | no |
| NY credit for tax paid to NJ (IT-112-R) | no (no such variable; NY non-refundable credit list: household, solar, geothermal) | no | no (L41 is an input: L41=500 gives L43 500) | no | no | no |
| State payroll, NY disability and family leave | partly (formula yes; follows home state, needs a run with `state_name=NY` for NJ residents working in NY) | partly (same) | no (OTS has no payroll input; README) | no | no | no |
| State payroll, NJ TDI, FLI, UI, workforce | partly (same, follows home state) | partly (same) | no | no | no | no |

### Pieces no outside tool checks (need hand-prepared returns)

1. New York nonresident return (IT-203) for Single, Head of household and Married filing separately (today's joint case is already in this list in `docs/verification.md`).
2. New Jersey nonresident return (NJ-1040NR), every status, both years. Only the official 2026 NJ-1040NR Tax Table rows and the income percentage rule can be checked mechanically.
3. New York resident credit for tax paid to New Jersey (IT-112-R), every status, both years.
4. New Jersey credit for tax paid to New York (NJ-COJ) in 2026, every status (OTS stops at 2025).
5. Yonkers earnings tax for New Jersey residents, and for anyone with Yonkers wages of $30,000 or less (exclusion table) or a days-based allocation (Form Y-203).
6. Yonkers resident surcharge when refundable credits exceed the state tax (the only tool returns a negative number), and the surcharge for 2025 has only one tool (PolicyEngine); every surcharge result rests on one tool.
7. State payroll for people who work in the other state (no tool picks the work state; PolicyEngine needs a second run per work state, which is a harness choice, not an independent rule).
8. Married filing separately splitting rules: which income and deductions belong to whom, and "both itemize or neither". Tools check each separate return given its own inputs, not the split.
9. Everything New York for 2026 beyond PolicyEngine's parameter files (no OTS 2026, no official 2026 New York forms).

---

## 6. Recommendations for `tests/oracles/` (not applied; this file changes nothing there)

Tool per piece:

| Piece | Primary checker | Second checker | Hand or table check |
|---|---|---|---|
| Federal by status | TC (MARS 1 to 4) and PE, both years | OTS 2025 (`Status` word) | IRS Tax Table by status column (extend `extract_tables.py` beyond the joint column) |
| NJ resident by status | PE `nj_main_income_tax`, both years | OTS `L43`, 2025 | NJ Tax Table, status 1/3 column and 2/4/5 column |
| NY resident | PE `ny_income_tax_before_credits` and credits | OTS `L39`, `L40` 2025 with `Exemptions` set | NY Tax Table by status; household credit tables 1 to 3 at every row edge |
| NYC | PE `nyc_*` variables | OTS `L47a`, `L48`, `L69`, `L69a` 2025 (pin tenforty, private function) | NYC household credit tables 4 to 6 at every edge |
| Yonkers surcharge | PE `ny_yonkers_income_tax` with `in_yonkers` | none | Hand: 16.75% of worksheet line m, floored at 0 (classify PE negatives as a tool defect) |
| Yonkers earnings tax | PE only for NY residents with Yonkers wages over $30,000 | none | Hand: 0.5% x (Yonkers wages minus Y-203 exclusion); all NJ-resident cases are hand only |
| NJ-COJ | OTS 2025 | none | Existing hand formula in `compare.py`, extended to all statuses |
| IT-112-R, NJ-1040NR, IT-203 by status | none | none | Hand formula plus blind returns (`tests/audit/blind-returns.md`) |
| State payroll | PE `ny_employee_*` and `nj_employee_*_contribution` with `state_name` = the work state | none | Hand: rate x wage base, cap |

Scenario fields to add in `scenarios.py` (names are suggestions; the engine contract decides):

- `filingStatus`: `single`, `hoh`, `mfj`, `mfs`. For `mfs`, one scenario per spouse return, plus a pair id so `compare.py` can add the two returns and compare with the joint run.
- `home`: `NJ`, `NY` (outside the two cities), `NYC`, `Yonkers`.
- Per person `workState` gains `Yonkers` (or `workCity: Yonkers` with `workState: NY`) and an optional Yonkers share of wages.
- Per item owner for separate returns (investments, property tax, mortgage, donations, children).

Harness changes in `run_oracles.py`:

- PE: set `state_name` to the home state, `in_nyc` / `in_yonkers` from `home`, `filing_status` as an input for separate returns (one-person tax unit), `ny_yonkers_nonresident_earnings` only for New York residents outside Yonkers. Read `ny_income_tax_before_credits`, `ny_household_credit`, `ny_eitc`, `ny_ctc`, `ny_cdcc`, `ny_income_tax`, `nyc_taxable_income`, `nyc_income_tax_before_credits`, `nyc_household_credit`, `nyc_school_tax_credit`, `nyc_eitc`, `nyc_cdcc`, `nyc_income_tax_elimination_credit`, `nyc_income_tax`, `ny_yonkers_income_tax`, and the six payroll variables. Add one extra PE run per work state that differs from the home state, for payroll only.
- PE upgrade: the venv needs policyengine-us 2.201.4 or later for the payroll and Yonkers variables (the recorded 2.188.0 predates them; not checked which release added each).
- OTS: pass the `Status` word per status, `Exemptions` = people count, `NYC_Resident` via `_evaluate_form_typed` (or ask tenforty upstream to accept it in `evaluate_form`), never pass Yonkers or `L41` (they are inputs, not checks).
- TC: `MARS` 1, 2, 3, 4; `age_spouse` 0 except joint.
- Boundary households: AGI exactly on a household credit row top edge (for example $22,000 head of household with two children, where OTS gives 70 and the table 80), Yonkers wages at $10,000, $20,000, $30,000 and $1 above, refundable credits larger than NY tax for a Yonkers resident (H5).
- `diagnoses.py`: new known classes "OTS household credit row edge (`<` instead of not over)", "PE Yonkers surcharge below zero", "PE Yonkers earnings tax without the Y-203 exclusion", "PE payroll follows home state", "PE SALT includes its own state tax estimate".

The H1 to H5 runs above can be dropped into `scenarios.py` as fixed anchors (they are tool outputs; they test that the harness reproduces the tools, not that the engine is right).

---

## Appendix A: `pe_probe.py`

```python
import json, sys, warnings
warnings.filterwarnings("ignore")
from policyengine_us import Simulation

H = {
    "H1_single_low": dict(status="SINGLE", adults=[(30, 38000)], kids=[], care=0, ptax=0, mort=0, don=0),
    "H2_hoh_mid_2kids": dict(status="HEAD_OF_HOUSEHOLD", adults=[(40, 85000)], kids=[6, 10], care=6000, ptax=0, mort=0, don=0),
    "H3_mfj_high_1kid": dict(status="JOINT", adults=[(45, 240000), (43, 160000)], kids=[12], care=0, ptax=15000, mort=20000, don=8000),
    "H4_mfs_mid": dict(status="SEPARATE", adults=[(50, 130000)], kids=[], care=0, ptax=0, mort=0, don=0),
}
# H5 (pe_h5.py): dict(status="HEAD_OF_HOUSEHOLD", adults=[(28, 22000)], kids=[3, 7], care=4000, ptax=0, mort=0, don=0)
LOC = {
    "NY_rest": dict(state="NY", nyc=False, yonkers=False, yk_earn=False),
    "NYC": dict(state="NY", nyc=True, yonkers=False, yk_earn=False),
    "Yonkers_res": dict(state="NY", nyc=False, yonkers=True, yk_earn=False),
    "NY_rest_works_Yonkers": dict(state="NY", nyc=False, yonkers=False, yk_earn=True),
    "NJ": dict(state="NJ", nyc=False, yonkers=False, yk_earn=False),
    "NJ_works_Yonkers": dict(state="NJ", nyc=False, yonkers=False, yk_earn=True),
}
TU_VARS = ["filing_status", "adjusted_gross_income", "taxable_income", "income_tax",
           "ny_agi", "ny_taxable_income", "ny_main_income_tax", "ny_supplemental_tax", "ny_income_tax_before_credits",
           "ny_household_credit", "ny_eitc", "ny_ctc", "ny_cdcc", "ny_income_tax",
           "nyc_taxable_income", "nyc_income_tax_before_credits", "nyc_household_credit", "nyc_school_tax_credit",
           "nyc_eitc", "nyc_cdcc", "nyc_income_tax_elimination_credit", "nyc_income_tax",
           "ny_yonkers_income_tax", "local_income_tax",
           "nj_agi", "nj_taxable_income", "nj_main_income_tax", "nj_income_tax", "state_income_tax"]
P_VARS = ["ny_employee_paid_family_leave_contribution", "ny_employee_disability_benefits_contribution",
          "nj_employee_temporary_disability_insurance_contribution", "nj_employee_family_leave_insurance_contribution",
          "nj_employee_unemployment_insurance_contribution", "nj_employee_workforce_fund_contribution"]

def run(hk, lk, year):
    h, l = H[hk], LOC[lk]; Y = str(year)
    people, members = {}, []
    for i, (age, wage) in enumerate(h["adults"]):
        n = f"a{i}"; members.append(n)
        people[n] = {"age": {Y: age}, "employment_income": {Y: wage}}
        if l["yk_earn"]:
            people[n]["ny_yonkers_nonresident_earnings"] = {Y: wage}
    people["a0"].update({"real_estate_taxes": {Y: h["ptax"]}, "deductible_mortgage_interest": {Y: h["mort"]},
                         "charitable_cash_donations": {Y: h["don"]}, "pre_subsidy_childcare_expenses": {Y: h["care"]}})
    for j, age in enumerate(h["kids"]):
        n = f"k{j}"; members.append(n); people[n] = {"age": {Y: age}}
    tu = {"members": members}
    if h["status"] == "SEPARATE":
        tu["filing_status"] = {Y: "SEPARATE"}
    hh = {"members": members, "state_name": {Y: l["state"]}, "in_nyc": {Y: l["nyc"]}, "in_yonkers": {Y: l["yonkers"]}}
    sit = {"people": people, "tax_units": {"tu": tu}, "families": {"f": {"members": members}},
           "spm_units": {"s": {"members": members}}, "households": {"h": hh}}
    if len(h["adults"]) == 2:
        sit["marital_units"] = {"mu": {"members": ["a0", "a1"]}}
    sim = Simulation(situation=sit)
    out = {"household": hk, "locale": lk, "year": year}
    for v in TU_VARS:
        if v == "filing_status":
            out[v] = str(sim.calculate(v, year, decode_enums=True)[0]); continue
        out[v] = round(float(sim.calculate(v, year)[0]), 2)
    for v in P_VARS:
        out[v] = round(float(sum(sim.calculate(v, year)[: len(h["adults"])])), 2)
    return out
```

## Appendix B: `ots_probe.py` and the NYC call

```python
from tenforty.core import evaluate_form, _evaluate_form_typed
H = {"H1_single_low": dict(st="Single", wages=38000, kids=0, ptax=0, mort=0, don=0),
     "H2_hoh_mid_2kids": dict(st="Head_of_House", wages=85000, kids=2, ptax=0, mort=0, don=0),
     "H3_mfj_high_1kid": dict(st="Married/Joint", wages=400000, kids=1, ptax=15000, mort=20000, don=8000),
     "H4_mfs_mid": dict(st="Married/Sep", wages=130000, kids=0, ptax=0, mort=0, don=0),
     "H5_hoh_low_2kids": dict(st="Head_of_House", wages=22000, kids=2, ptax=0, mort=0, don=0)}
def fed_vals(h):
    f = {"Status": h["st"], "L1a": h["wages"]}
    if h["ptax"] or h["mort"] or h["don"]:
        f.update({"A5b": h["ptax"], "A8a": h["mort"], "A11": h["don"]})
    return f
# federal only:   evaluate_form(year, "US_1040", None, federal_form_values=fed_vals(h))
# NY IT-201:      evaluate_form(year, "US_1040", "NY_IT201", federal_form_values=fed_vals(h), state_form_values={"L36": kids, ...})
#                 extras tried: {"L55": 123, "L56": 45}, {"L41": 500}
# NYC:            _evaluate_form_typed(2025, "US_1040", "NY_IT201", fed_vals(h), {"L36": kids, "NYC_Resident": "yes"}, "raise", None)
#                 H5 rerun adds "Exemptions": 1 or 3
# NJ-1040:        evaluate_form(year, "US_1040", "NJ_1040", federal_form_values=fed_vals(h),
#                               state_form_values={"Status": st, "L10": kids, "L15": wages})
#                 COJ case adds {"COJ1": wages // 2, "COJ9a": 3000}
```

## Appendix C: `tc_probe.py`

```python
import pandas as pd, taxcalc as tc
H = {"H1_single_low": dict(MARS=1, w=[38000], kids=[], ptax=0, mort=0, don=0, care=0),
     "H2_hoh_mid_2kids": dict(MARS=4, w=[85000], kids=[6, 10], ptax=0, mort=0, don=0, care=6000),
     "H3_mfj_high_1kid": dict(MARS=2, w=[240000, 160000], kids=[12], ptax=15000, mort=20000, don=8000, care=0),
     "H4_mfs_mid": dict(MARS=3, w=[130000], kids=[], ptax=0, mort=0, don=0, care=0)}
for year in (2025, 2026):
    for hk, h in H.items():
        k = h["kids"]; ws = h["w"] + [0]
        row = dict(RECID=1, MARS=h["MARS"], XTOT=len(h["w"]) + len(k), n24=sum(a < 17 for a in k), nu18=sum(a < 18 for a in k),
                   nu13=sum(a < 13 for a in k), nu06=sum(a < 6 for a in k), f2441=sum(a < 13 for a in k), EIC=min(3, len(k)),
                   age_head=40, age_spouse=40 if h["MARS"] == 2 else 0, e00200=sum(h["w"]), e00200p=ws[0], e00200s=ws[1],
                   e18500=h["ptax"], e19200=h["mort"], e19800=h["don"], e32800=h["care"], FLPDYR=year)
        pol = tc.Policy(); pol.implement_reform({"eitc_claim_prob_scale": {year: 9e99}, "actc_claim_prob_scale": {year: 9e99}})
        c = tc.Calculator(policy=pol, records=tc.Records(data=pd.DataFrame([row]), start_year=year, gfactors=None,
                                                         weights=None, adjust_ratios=None))
        c.calc_all()
        # read MARS, c00100, standard, c04800, taxbc, c07220, c11070, iitax
```
