# External-oracle verification of `src/engine.js`

Checks the engine against tools and official tables this project did not write. Results: `results.md`
(per line: comparisons, exact matches, every mismatch with its diagnosis; unexplained differences first). Raw rows:
`out/comparisons.csv` (engine against a tool, table or hand check) and `out/tool_comparisons.csv` (tool against tool and
tool against the official tables, no engine). Tax years 2025 and 2026, filing statuses married filing jointly, single,
head of household and married filing separately (`docs/spec.md`; choices in `docs/decisions.md`, 2026-12-10 entries). 2024 results were removed when
support for 2024 was dropped. Last full run 2026-12-10.

## Rerun

```
cd tests/oracles                   # from the repository root
./run_all.sh                       # everything, 2025 and 2026, all statuses and homes; about 70 minutes (PolicyEngine dominates)
```

Step by step (same thing):

```
PY=.venv/bin/python                # or any Python with the packages below
$PY extract_tables.py              # only if data/official_tables.json is missing (needs the official text extracts, below)
$PY scenarios.py                   # out/scenarios_<year>.json: 2,189 households a year (625 New Jersey home: joint 152, single 151,
                                   # hoh 172, separate 150; 1,440 New York homes: 120 per home and status; 124 New Jersey home
                                   # with a Yonkers job)
for y in 2025 2026; do node run_engine.js $y; done  # out/engine_<year>.json
node check_tables.js               # exhaustive official-table checks -> out/tables.json (a few seconds)
$PY run_oracles.py 2025 --status joint                                # joint -> out/oracles_2025.json
$PY run_oracles.py 2025 --status single,hoh,separate --chunk 1/8      # one of 8 parallel chunks -> out/oracles_2025_<status>.part1of8.json
$PY run_oracles.py 2025 --homes --chunk 1/8                          # home households -> out/homes_2025.part1of8.json
$PY compare.py                     # out/comparisons.csv, out/tool_comparisons.csv, out/home_exclusions.csv and results.md
```

Homes (`docs/spec.md`; choices in `docs/decisions.md`, "Homes" entries): `home_checks.py` builds the engine and tool rows (which tool
checks which line: its `COVERAGE` list, printed in results.md section H1), `home_diagnoses.py` diagnoses them (class A =
calculator rule wrong, B = tool wrong or modelling something else, C = undecidable), `data/home_unchecked.md` lists the
pieces no tool checks. `run_engine.js` also writes `out/params_<year>.json`, read only to rebuild a tool's own method.

`ONLY_OTS=1 $PY run_oracles.py 2025` reruns only OpenTaxSolver into the existing `out/oracles_2025.json` (seconds).
`run_oracles.py YEAR S04 S40` runs a subset into `out/oracles_<year>[_<status>]_partial.json` (for debugging; compare.py
skips `_partial` files). `run_oracles.py YEAR SG001 MS004 --rerun` reruns named single / hoh / separate households in place
inside the part files. `run_oracles.py YEAR --refresh` reruns only the single / hoh / separate households whose
engine-derived inputs (Schedule A line 5a, NJ-COJ box 9a) changed since their run, for example after an engine change.
`ORACLE_OUT=<folder>` points every script at another output folder (used to rerun a saved earlier run's engine inputs).
OpenTaxSolver runs in a forked child process: its C code calls exit() on some inputs (the IT-201 program for a single
filer with taxable income just over $5,000,000), which would otherwise end the whole run; such a return gets `ny_error`.

## Python environment

`run_all.sh` uses `$PY` if set, else `tests/oracles/.venv/bin/python`, else `python3`. To create the venv (git-ignored):

```
cd tests/oracles
uv venv --python 3.13 .venv && VIRTUAL_ENV=.venv uv pip install 'policyengine-us>=2.201.4' taxcalc tenforty pypdf
```

Versions used for the recorded results (2026-12-10): policyengine-us 2.201.4 (policyengine-core 3.47.0), taxcalc 6.8.5,
tenforty 2025.14 (OpenTaxSolver 2025), pypdf 7.3.1, Python 3.13.15. Any other venv with those packages works:
`PY=/path/to/python ./run_all.sh`.

Upgrade from policyengine-us 2.188.0 to 2.201.4 (joint households, same engine inputs): only PE's New York itemized lines
moved. PE now reads `state_withheld_income_tax` for the IT-196 line 5 income taxes, so the harness passes Schedule A line 5a
there too (with only `state_and_local_sales_or_income_tax` PE dropped the line 41 subtraction). In 2025 the 9 NY itemizers
with federal AGI over $408,850 now match the engine within cents (PE 2.188.0 was off by 1,000-3,400 in the deduction and
up to $223 in tax: the old IT-196 Worksheet 2 diagnosis no longer applies). In 2026 PE uprates the IT-196 line 40
threshold (418,350 joint) while the engine keeps the published 2025 amount, a documented difference. No Tax-Calculator or
OpenTaxSolver output changed.

`data/official_tables.json` is checked in here, so the table checks need no download. To rebuild it, put the text extracts
of these documents in `tests/oracles/extracts/` (git-ignored) or another folder and run `$PY extract_tables.py [folder]` (file names as in `extract_tables.py`; extracts made
with pypdf, research file 06 B6):

- IRS 2025 Tax Table: https://www.irs.gov/pub/irs-pdf/i1040gi.pdf (2025 Form 1040 instructions)
- IRS 2026 Tax Table: https://www.irs.gov/pub/irs-pdf/i1040tt.pdf (Publication 1040 (2026), dated 1-Dec-2026)
- NJ 2025 Tax Table: https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf
- NJ 2026 Tax Table: https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf
- NY 2025 Tax Table: https://www.tax.ny.gov/pit/file/tax-tables/it203i-2025.htm (saved HTML)
- NY household credit tables 2025: IT-203-I 2025 p.20 (https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf), transcribed
  in `../oracle-data/ny-household-credit-2025.json`. No 2026 NY instructions or tables are published (HTTP 404 on 2026-12-10).

The Tax Table checks cover the single, separate and head of household columns (IRS 2025 and 2026), the NJ single /
separate column (2025, 2026; head of household uses the joint column) and the NY single and head of household tables (2025).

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

Single, head of household and separate (`scenarios.py`, ids SG###, HH###, MS###, generated per year): a wage ladder over
work states, children by age group, EIC ends +/- $1, the federal / NJ / NY bracket and table edges of each status, NY
household credit edges, the Social Security base, Additional Medicare at 200,000 (125,000 separate), capital gain rate
edges, NIIT, itemizers, SALT at the separate 250,000 threshold +/- $1, the 2026 itemized limitation, AMT probes, payroll
deductions (HSA, health FSA, dependent care FSA with and without a child under 13, the Form 2441 line 19 earned-income
limit), NJ child tax credit tiers, head of household with no dependents, and for separate the allocation shares 0, 0.25,
0.5, 0.8 and 1, explicit and default dependent claimants, the pair rules (both standard or both itemize, federal and New
York) and NJ property tax halving, plus a seeded random fill.

## Single, head of household, separate: how the tools are run

Each return is one tax unit. A separate household is two returns, built from the spec's allocation (`docs/spec.md` section 3:
shares default 0.5, cents half-up; default claimant by preliminary AGI, tie to spouse 1; Form 2441 Part III per return,
line 19 = the other spouse's box 1, line 21 = 2,500 / 3,750, line 16 only on the childcare return with a child under 13,
an unused FSA forfeited). `run_oracles.py` derives this split itself from the scenario, independently of the engine.

- PE: `filing_status` SINGLE / HEAD_OF_HOUSEHOLD / SEPARATE; separate units get `cohabitating_spouses` true, are run twice
  (both forced standard: `tax_unit_itemizes` false; both forced itemize: `tax_unit_itemizes` and `separate_filer_itemizes`
  true) and New York `ny_itemizes` likewise when both returns are New York returns. Dependents get `is_tax_unit_dependent`
  true (otherwise PE makes an adult non-student dependent the spouse of a one-filer unit). The health FSA is added to
  `pre_tax_health_insurance_premiums` (same wage treatment). NJ property lines use the full property tax (PE halves it
  itself for a cohabiting separate filer, NJ-1040 line 40a). Separate units also get `spouse_separate_adjusted_gross_income`
  and `spouse_separate_tax_unit_size` from the other return (PE otherwise assumes the other return equals this one, which
  breaks the NY household credit Table 3). PE ignores a forced `ny_itemizes` (ny_deductions.py takes the larger deduction),
  so the PE New York pair choice cannot be checked; those rows are flagged as a tool fault.
- TC: `MARS` 1 / 4 / 3; separate returns run with `EITC_sep_filers_elig` false (the spouses lived together all year), and
  forced modes through `MIDR` = 1 (itemize) or the `ID_*_hc` haircuts = 1 (standard). TC has no dependent care benefit input.
- OTS: Status Single / Head_of_House / Married/Sep, NY `Exemptions` = household size for the household credit, NJ line 40a =
  the halved property tax for separate. OTS picks itemizing per return, so for separate it is compared only where its
  choice equals the pair rule's.
- Schedule A line 5a and NJ-COJ box 9a come from the engine's return (`detail.returns[i].stateIncomeTaxPaid.line5a`,
  `values.ny_tax`). Before the engine supported a status they were 0 ("provisional"); `--refresh` reruns those rows.

Comparisons per separate return use the id `MS001#1` (spouse 1's return) and `MS001#2`; the pair choices are compared per
household (`detail.pairChoice` against each tool run both ways, lower total wins, tie standard).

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

New statuses, in addition: each tool's regular tax, NJ tax and NY tax against the official table column of the status
(computed on that tool's own taxable income), the NY household credit tables 1 and 2, the Schedule A SALT worksheet with
the separate halving (hand), and Form 2441 line 26 derived from the inputs (hand).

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

New York homes: no tool has NJ-1040NR, IT-112-R (IT-201 line 41), the Yonkers earnings tax for a New Jersey resident
with its cap, or Schedule NJ-COJ with Yonkers tax (one or two schedules). Their evidence is internal: the hand-worked
returns of `docs/research/23-worked-returns-new-york-residents.md` and
`docs/research/28-hand-worked-nj-resident-new-york-and-yonkers-pay.md` and the two implementations (`data/home_unchecked.md`, results.md
section H7, `docs/verification.md`).
