# External-oracle verification of `src/engine.js`

Checks the engine against tools and official tables this project did not write. Results: `results.md`
(per line: comparisons, exact matches, every mismatch with its diagnosis). Raw rows: `out/comparisons.csv`. Tax years 2025 and 2026 (2024 results were removed when support for 2024 was dropped;
last full run 2026-12-09).

## Rerun

```
cd tests/oracles                   # from the repository root
./run_all.sh                       # everything, tax years 2025 and 2026; about 20 minutes (PolicyEngine dominates)
```

Step by step (same thing):

```
PY=.venv/bin/python                # or any Python with the packages below
$PY extract_tables.py              # only if data/official_tables.json is missing (needs the official text extracts, below)
$PY scenarios.py                   # out/scenarios_<year>.json for 2025 and 2026 (152 households each)
for y in 2025 2026; do node run_engine.js $y; done  # out/engine_<year>.json
node check_tables.js               # exhaustive official-table checks -> out/tables.json (a few seconds)
for y in 2025 2026; do $PY run_oracles.py $y & done; wait   # PE, TC, OTS -> out/oracles_<year>.json
$PY compare.py                     # out/comparisons.csv and results.md
```

`ONLY_OTS=1 $PY run_oracles.py 2025` reruns only OpenTaxSolver into the existing `out/oracles_2025.json` (seconds).
`run_oracles.py YEAR S04 S40` runs a subset into `out/oracles_<year>_partial.json` (for debugging; compare.py reads only
the full files).

## Python environment

`run_all.sh` uses `$PY` if set, else `tests/oracles/.venv/bin/python`, else `python3`. To create the venv (git-ignored):

```
cd tests/oracles
uv venv --python 3.12 .venv && VIRTUAL_ENV=.venv uv pip install policyengine-us taxcalc tenforty pypdf
```

Versions used for the recorded results: policyengine-us 2.188.0, taxcalc 6.8.5, tenforty 2025.14 (OpenTaxSolver 2025),
Python 3.12. Any other Python 3.12 venv with those packages works: `PY=/path/to/python ./run_all.sh`.

`data/official_tables.json` is checked in here, so the table checks need no download. To rebuild it, put the text extracts
of these documents in `tests/oracles/extracts/` (git-ignored) or another folder and run `$PY extract_tables.py [folder]` (file names as in `extract_tables.py`; extracts made
with pypdf, research file 06 B6):

- IRS 2025 Tax Table: https://www.irs.gov/pub/irs-pdf/i1040gi.pdf (2025 Form 1040 instructions)
- IRS 2026 Tax Table: https://www.irs.gov/pub/irs-pdf/i1040tt.pdf (Publication 1040 (2026), dated 1-Dec-2026)
- NJ 2025 Tax Table: https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf
- NJ 2026 Tax Table: https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf
- NY 2025 Tax Table: https://www.tax.ny.gov/pit/file/tax-tables/it203i-2025.htm (saved HTML)

`extract_tables.py` keeps the rows of any table whose extract is not in the folder, so one year can be added alone.
EIC 2025/2026 and IT-216 2025
tables come from `../oracle-data/` (official cells transcribed earlier).

## Households (`scenarios.py`)

S01-S72 are the first round's households (boundaries shifted per year). S73-S152 were added in the second round with payroll
HSA: EIC at five wage levels x 0-4 children (NJ-only on alternate rows), the federal $100,000 table switch, taxable income
at the top of the 0% and 15% capital gain rates (+/- $1), qualified dividends, SALT-cap itemizers, Additional Medicare and
NIIT, AMT probes, childcare with and without a dependent care FSA, wages over the Social Security base, NJ-only middle
incomes, and 17 households with payroll HSA (family and self-only coverage, age-55 catch-up, HSA next to 401(k), section 125
and FSA). Every HSA amount is inside the legal limit, so the engine's limit clamp (spec: Validation and clamps, HSA legal limit) never fires and
the tools get the same amounts.

## What each oracle checks

| Oracle | Years | Lines |
|---|---|---|
| Official IRS Tax Table | 2025, 2026 | every $1 of taxable income 0-99,999 vs `fedTableTax` / `fedTax`; `fed_regular_tax` in scenarios with TI < $100k |
| Official QDCGT worksheet (hand, `compare.py`) + IRS Tax Table | 2025, 2026 | `fed_regular_tax` when qualified dividends / LT gains apply |
| Official NJ Tax Table + NJ rate schedule | 2025, 2026 | every $1 0-99,999 vs `njTax`; `nj_tax_before_credits`; NJ-COJ line 7 in the hand NJ-COJ |
| Official NY Tax Table + IT-203-I rate schedule / worksheets 1-5 (hand) | 2025 | every $1 0-64,999 vs `nyTableTax` / `nyLine38`; `ny_tax_before_credits` |
| Official EIC Table (oracle-data) | 2025, 2026 | every $1 of every MFJ cell, 0-3 children, vs `eicTable` |
| IT-216 2025 tables (oracle-data) | 2025 | both edges of every row of the line 10 and line 13 tables |
| PolicyEngine-US (state NJ run) | 2025, 2026 | total federal tax (income_tax + additional_medicare_tax), NJ total tax (NJ-only households: PE has no NJ-COJ), AGI, standard deduction, SALT, itemized, itemize choice, charity, taxable income, regular tax, AMT, care credit, CTC used, ACTC, EITC, NIIT, Additional Medicare, SS and Medicare per spouse, NJ gross income, exemptions, property deduction / credit, taxable income, tax, NJ CTC, EITC, care credit |
| PolicyEngine-US (state NY run, resident basis) | 2025, 2026 | NY deduction, exemptions, taxable income, tax before credits (= IT-203 line 38), NY EITC (IT-215 line 12), NY care credit (IT-216, 2025) |
| PSL Tax-Calculator | 2025, 2026 | total federal tax (iitax: includes NIIT and Additional Medicare), AGI, standard deduction, itemized total, charity, taxable income, regular tax, AMT, care credit, CTC + ODC used, ACTC, EITC, NIIT, Additional Medicare, SS total |
| OpenTaxSolver 2025 (tenforty raw form lines; tenforty has no 2026) | 2025 | federal AGI, taxable income, line 16, AMT, SALT, itemized total, itemize choice; NJ-1040 gross income, exemptions, property deduction (Worksheet I), taxable income, tax, NJ-COJ credit; IT-201 deduction, exemptions, taxable income, line 39 (= IT-203 line 38) |
| Hand arithmetic (`compare.py`) | 2025, 2026 | W-2 box 1 / line 1z from the inputs (HSA included), IT-203 NY-column income, income percentage round4(NY col / federal col), `ny_base_tax`, allocated `ny_tax`; Schedule NJ-COJ line 1 and the credit (7-decimal ratio, official NJ table / schedule on line 7, box 9a = NY tax, cap at line 7); Schedule A line 5a formula |

Oracle inputs taken from the engine (no oracle can derive them, because they come from the NY nonresident return that
no oracle models): Schedule A line 5a (state income tax paid + state payroll contributions; its formula is re-checked by
hand) and the NY allocated tax used as NJ-COJ box 9a (itself re-checked by hand). Everything else is derived from the
scenario inputs in `run_oracles.py`.

Input mapping notes: PolicyEngine gets salary, 401(k), section 125 premiums, payroll HSA and the dependent care FSA as
separate person inputs (`traditional_401k_contributions`, `pre_tax_health_insurance_premiums`,
`health_savings_account_payroll_contributions`, `dependent_care_employer_benefits`, plus
`dependent_care_assistance_qualified_expenses`), age 56 for an `age55` spouse, and `is_full_time_college_student` for
students. PE models payroll HSA exactly the way the SPEC does: `gov/irs/gross_income/pre_tax_contributions.yaml` and
`fica_pre_tax_contributions.yaml` list it (out of box 1 and FICA wages), while `nj_wages` = employment income minus the
deferrals in `gov/states/nj/tax/income/gross_income/excluded_wage_deferrals.yaml` (401(k) only), so NJ wages keep it.
Tax-Calculator gets box 1 wages (net of HSA) and `pencon_p/s` = 401(k); its payroll base is box 1 + pencon, so the HSA
also leaves FICA wages. EITC / ACTC claiming probability set to 1 (its default is a random take-up model). OTS gets Form
1040 line 1a = box 1 derived from the inputs (net of HSA) plus the engine's Form 2441 line 26, NJ-1040 line 15 = NJ wages
(HSA kept); OTS has no FICA input, so it does not check payroll lines, Schedule D lines 1a/8a, Schedule A lines 5a/5b/8a/11, NJ-1040
lines 10/12/15/16a/17/19/40a and NJ-COJ lines 1 and 9a; the OTS NY run gets Schedule A line 5a = 0 because tenforty
cannot pass IT-196 line 41 (comparable when FAGI <= $408,850).

## Not checkable by any external oracle

No tool models a New York nonresident return: PolicyEngine has no IT-203 (no nonresident variable under
`variables/gov/states/ny`) and tenforty ships only `ny_it201_<year>.json`. So the NY nonresident allocation (IT-203 lines
45-46) and the NJ-COJ box 9a input are hand arithmetic only. PE has no Schedule NJ-COJ, so the NJ credit for NY tax is
checked only by OTS (2025) and the hand formula; 2026 NJ-COJ and Worksheet I (OTS stops at 2025): hand formula only.
No tool has 2026 NY or NJ rules from a published 2026 form except PE's parameter files. 2026 NY tax above the table (PE only, cents-level formula; NY 2026 instructions
unpublished). NY IT-196 for FAGI > $408,850 (PE omits line 41 Worksheet 2, OTS input limitation). NY IT-215 lines 13-16,
NY household credit (zero in this income range). State payroll contributions (NY SDI / PFL, NJ UI / WF / TDI / FLI) and
the Additional Medicare withheld: no oracle models them. `fed_balance`, `*_withheld`, `total_tax`, `take_home`,
`donation_savings` are arithmetic on checked lines.
