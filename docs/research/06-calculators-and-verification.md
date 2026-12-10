# 06 - Existing calculators and verification oracles

Researched 2026-12-09. Everything below was observed in this session (fetched page, downloaded PDF, or command output). Where a source could not be reached it says so. No em dashes.

## Bottom line

- No public calculator handles the case correctly. A NJ resident working in NY needs a NY nonresident return (IT-203) plus the NJ credit (Schedule NJ-COJ), and every mainstream calculator takes one state at most. Several are federal-only.
- No single oracle covers the whole chain. The working combination on this machine:
  - **Official tables and worksheets, parsed or hand-applied, are the ground truth.** IRS Tax Table 2025 and 2026, NJ Tax Table 2025 and 2026, NY Tax Table 2025, NY IT-203-I 2025 worksheets, NJ GIT-3W Example 6.
  - **OpenTaxSolver (OTS) via the `tenforty` package** (2025 only): federal 1040, NY IT-201 resident-basis tax, NJ-1040 including Schedule NJ-COJ. It is the only oracle that computes the NJ credit, and it matches the official worksheets to the cent.
  - **PolicyEngine-US (local Python)** for 2025 and 2026: federal, FICA, NJ resident tax, NY tax as if resident. It has no NY nonresident logic and no NJ credit for other-state tax.
  - **PSL Tax-Calculator**: federal only, 2025 and 2026, includes the 2025 law changes. Agrees with PolicyEngine on every federal number tested.
- Three oracle bugs found against the official tables:
  - PolicyEngine and Tax-Calculator compute federal tax from the rate formula below $100,000 instead of the IRS Tax Table, so they run about $3 low. PolicyEngine does the same for NJ (below $100,000) and NY (below $65,000).
  - OTS NJ looks up the wrong NJ Tax Table row when taxable income is an exact multiple of $50.
  - OTS NY applies table-style rounding above $65,000, where the official rate schedule applies.
- Not covered by any oracle: NY nonresident allocation for 2026, NJ-COJ for 2026, and NY itemized deductions with the high-income limitation for nonresidents. These need hand-built test vectors from the official worksheets once the 2026 NY instructions are published (none at tax.ny.gov on 2026-12-09).

---

## Part A - Existing calculators

The survey was done by a sub-agent in this session. Its full notes are in `<research working folder>/partA.md`. Each fact below cites the page it was fetched from.

| Calculator | URL | Years stated | NJ resident, NY worker | Inputs observed | Outputs observed | Scriptable |
|---|---|---|---|---|---|---|
| SmartAsset Income Tax | https://smartasset.com/taxes/income-taxes | "2025-2026"; results "Your 2025 Federal Income and FICA Taxes" | One "Location" input; no multi-state | Household income, location, filing status, std vs itemized, 401(k), IRA, credits, dependents | Federal, FICA, state, local, marginal and effective rates, take-home | No (JS widget) |
| SmartAsset NJ | https://smartasset.com/taxes/new-jersey-tax-calculator | 2025 | Says "We do not apply state credits in our calculations" | Same | Same | No |
| SmartAsset NY | https://smartasset.com/taxes/new-york-tax-calculator | 2025 | No nonresident or IT-203 mention | Same | Same | No |
| SmartAsset Paycheck | https://smartasset.com/taxes/paycheck-calculator | 2025 and 2026 brackets | One location | Pay, frequency, status, dependents, allowances, pre-tax and post-tax deductions | Per-period take-home, fed/state/local, FICA, SDI/FLI | No |
| ADP Salary Paycheck | https://www.adp.com/resources/tools/calculators/salary-paycheck-calculator.aspx | Not stated (cites $184,500 wage base) | Not addressed | Not visible (curl got 403) | Not visible | Could not tell |
| PaycheckCity | https://www.paycheckcity.com/calculator/salary | 2026 | "If you work in one state but live in another, select your work state" | State, check date, salary, frequency, W-4 status, dependents, deductions | Gross, fed and state withholding, SS, Medicare, net | No |
| NerdWallet | https://www.nerdwallet.com/taxes/tax-calculator | 2026, toggle 2025 | Federal only | Status, income, age, std/itemized, 401(k), IRA, credits, withholding; no dependents field seen | Refund or owed | No |
| TurboTax TaxCaster | https://turbotax.intuit.com/tax-tools/calculators/taxcaster/ | 2026 | Federal only | Prose only: status, dependents, income, deductions, withholding | Refund or owed | Fields not visible |
| TaxAct | https://www.taxact.com/tools/tax-calculator | 2026 and 2027 | No state calc | Per-spouse wages, dependents by age band, SALT, mortgage, charity, child care and more | Full federal lines incl. CTC/ACTC/EIC, refund | No |
| Forbes Advisor | https://www.forbes.com/advisor/income-tax-calculator/ | Could not load (403) | - | - | - | - |
| Talent.com | https://www.talent.com/tax-calculator | 2026 | Work state only, no residence, no filing status | Gross, period, work state | Fed, state, SS, Medicare, SDI, FLI, net, marginal and average | Yes: `https://www.talent.com/tax-calculator/New+York-100000` returns results in HTML |
| Keeper | https://www.keepertax.com/income-tax-calculator | 2026 (2025 page exists) | One state dropdown | Status, W-2, 1099, dependents, charity, mortgage, IRA, withholding | Fed and state bill, AGI, taxable income, refund | No |
| calculator.net | https://www.calculator.net/tax-calculator.html | 2025 and 2026 | Single flat "State+Local Tax Rate" field | Per-spouse wages, young/other dependents, donations, real estate tax and more | Federal refund or owed | HTML GET form; results via URL not confirmed |
| IRS Tax Withholding Estimator | https://apps.irs.gov/app/tax-withholding-estimator | Not shown | Federal only | Paystubs both spouses, dependents | W-4 recommendation | No (JS app) |
| NJ Division of Taxation | NJ-W4 wage chart only | - | No online tool found | - | - | - |
| NYS DTF | https://www.tax.ny.gov/forms/html-instructions/2026/it/it2104i-2026.htm | 2026 IT-2104 | No online tool found; tables in NYS-50-T-NYS | - | - | - |
| nycpaycheckcalculator.com commuter page | https://nycpaycheckcalculator.com/commuter/nj-resident-nyc-worker/ | "2026" | "Net After New Jersey Tax" equals the NY-only net on every row, so NJ has no effect | Salary, resident toggle | Net | - |
| payscheckcalculator.com NY/NJ | https://payscheckcalculator.com/?p=11681 | 2026 | Has IT-203 and NJ credit lines but no per-spouse wages or dependents; names wrong schedules (real one is NJ-COJ); sample lines sum to $71,215 vs shown $71,715 | Salary, S/MFJ, work location | Fed, FICA, NY, NJ credit, net NJ, take-home | - |

What users expect, based on the inputs and outputs the better tools show (TaxAct, Keeper, SmartAsset):
- Inputs: wages per spouse, dependents by age band (under 17, 17 to 23 student, other), charity, SALT and property tax, mortgage interest, 401(k)/IRA, withholding.
- Outputs: AGI, deduction used (std or itemized), taxable income, tax, credits, refund or owed, FICA, and marginal and effective rates.

Known pitfalls for commuters (all cited in partA.md):
- NY taxes a nonresident as if resident on all income, then prorates. On a joint return the NJ-working spouse's wages raise the NY rate:
  - CPA Practice Advisor 2026-11-13: https://www.cpapracticeadvisor.com/2026/11/13/no-reciprocity-in-the-tri-state-area-which-return-a-new-york-new-jersey-or-connecticut-client-actually-files/193860/
  - TurboTax Community: https://ttlc.intuit.com/community/state-taxes/discussion/married-filing-jointly-both-live-in-nj-one-works-in-nj-one-in-ny/00/3442263
- The NJ credit uses NY tax liability from the IT-203, not NY withholding:
  - https://ttlc.intuit.com/turbotax-support/en-us/help-article/income/calculate-state-tax-credit-new-jersey-resident-new/L6JmRyxrm_US_en_US
- The credit is capped at NJ tax times the NY-income share, so it is not dollar-for-dollar:
  - https://www.nj.gov/treasury/taxation/njit14.shtml
  - 2026 NJ-1040 instructions, Schedule NJ-COJ, page 31.
- NYC resident tax does not apply to commuters, and NYC tax is not credited (same sources).
- Convenience-of-the-employer rule: NY taxes WFH days for a NY employer, and NJ still credits that tax (CPA Practice Advisor, same URL).
- Paycheck tools set to the work state never show the NJ top-up. Example: https://ttlc.intuit.com/community/state-tax-filing-8/live-in-nj-work-in-ny-got-credit-to-avoid-double-taxation-but-got-penalty-for-not-paying-nj-taxe-690995
- Oracle run S11 below shows the top-up at $1M: NJ tax 72,209, NY tax 67,263, NJ balance 4,946.

---

## Part B - Verification oracles (tested on this machine)

Environment: `<research working folder>/oracles/`
- venv: Python 3.12 via `uv`
- Installed: `policyengine-us 2.188.0`, `policyengine-core 3.43.0`, `taxcalc 6.8.5`, `tenforty 2025.14`, `pypdf 7.3.1`
- Official PDFs, their text extracts and the NY tax table HTML: `<research working folder>/docs/`

### Summary table

| Oracle | Worked here | Federal tax | CTC/ODC | FICA | NY resident-basis tax | NY nonresident allocation | NJ tax | NJ-COJ credit | Years |
|---|---|---|---|---|---|---|---|---|---|
| PolicyEngine-US (local) | Yes | Yes (formula, not Tax Table below $100k) | Yes | Yes incl. Additional Medicare | Yes (`ny_main_income_tax + ny_supplemental_tax`; formula, not NY Tax Table; cents differ from worksheet) | **No** | Yes (formula, not NJ Tax Table) | **No** | 2025, 2026 |
| PolicyEngine public API | **No** (`api.policyengine.org` 403; `household.api.policyengine.org` 401 "Missing 'Authorization'") | - | - | - | - | - | - | - | - |
| PSL Tax-Calculator | Yes | Yes (formula) | Yes | Yes (employee plus employer combined) | No | No | No | No | 2025, 2026 (6.8.5 installed; latest 6.9.1 of 2026-11-11 needs Python 3.13+) |
| OTS via `tenforty.evaluate_return` | Yes, with caveats | Yes (uses IRS Tax Table) | Yes | Additional Medicare only | Yes, IT-201, but drops NY dependent exemptions | No | Refuses `num_dependents>0` for NJ | No | 2018-2025 only |
| OTS via `tenforty.core.evaluate_form` (raw form lines) | Yes | Yes (Sched A lines A5a/A5b/A11 work) | No (raw path gives CTC 0) | No | Yes, IT-201 with `L36` dependents; matches the NY worksheet to the cent | Manual (base tax x percentage) | Yes, NJ-1040 L43 incl. L10 dependents | **Yes** (COJ1, COJ9a, outputs COJ_3, COJ_8a, L44, L45) | 2025 (2024 C source bundled) |
| NBER TAXSIM 35 / 36 | **No** (taxsim.nber.org returned HTTP 504 all session) | - | - | - | - | - | - | - | Not confirmed |
| policyengine-taxsim | Not installed: it wraps PolicyEngine-US, so it is not independent | Same as PE | | | | | | | 2021+ |
| Open Tax Solver standalone | Not installed; used through tenforty | | | | | | | | Latest OTS_2025 v23.07, 2026-10-16 |
| IRS Direct File fact graph | Not used: federal only, archived, "Tax Year 2024" | | | | | | | | 2024 |
| Official table parsers (written here) | Yes | IRS Tax Table 2025 and 2026 | - | - | NY Tax Table 2025 | - | NJ Tax Table 2025 and 2026 | - | 2025, 2026 |

### B1. PolicyEngine-US

Source checked: `gh api repos/PolicyEngine/policyengine-us/git/trees/main?recursive=1` (32,794 paths).
- No NJ variable for credit for taxes paid to other jurisdictions. The NJ credits folder has `anchor, cdcc, ctc, eitc, property_tax_credit, property_tax_relief, staynj`.
- No NY nonresident or IT-203 variable. The only nonresident variables are local (`ny_yonkers_nonresident_earnings`, `de_wilmington_nonresident_earnings`).
- A household has one `state_name`, and that state's resident tax is computed on all income.

Usable lines:
- `nj_main_income_tax`: NJ-1040 line 43 before the COJ credit.
- `ny_main_income_tax + ny_supplemental_tax`: NY base tax as if resident, which is IT-203 line 38 before the income percentage. Run with `state_name=NY`.
- Federal: `income_tax_before_credits`, `ctc`, `income_tax`, `employee_social_security_tax`, `employee_medicare_tax`, `additional_medicare_tax`.
- 2025 law changes are present as parameters:
  - SALT cap 40,000 (2025) and 40,400 (2026), reverting to 10,000 in 2030 (`parameters/gov/irs/deductions/itemized/salt_and_real_estate/cap.yaml`), with a `phase_out/` folder.
  - Charity `floor/` and `non_itemizers_amount.yaml`.
  - Itemized `limitation/obbb`.
- NY 2026 rate cuts are in `parameters/gov/states/ny/tax/income/main/joint.yaml`: 3.9%, 4.4%, 5.15%, 5.4%, 5.9% for 2026, and 3.8%, 4.3%, 5.05%, 5.3%, 5.8% for 2027. NYS-50-T-NYS (1/26) confirms rate cuts take effect 2026-01-01 under Chapter 59 of the Laws of 2025.
- Caveat for itemizers: PE fills SALT from its own estimate of residence-state withholding. For a NJ resident it never includes NY tax paid. Override with tax-unit input `state_and_local_sales_or_income_tax`.

Requested sample: NJ MFJ, $200,000 wages (one earner), kids aged 8 and 5, 2025:

```
cd <research working folder>/oracles
venv/bin/python scripts/pe_run.py NJ 2025 200000 0 2
```

Observed output:
- AGI 200,000, std deduction 31,500, taxable 168,500
- Fed tax before credits 26,898, CTC 4,400, **federal income tax 22,498**
- **Employee SS 10,918.20** (176,100 x 6.2%), **Medicare 2,900**, Additional Medicare 0, so **payroll total 13,818.20**
- NJ taxable 195,000 (2 x 1,000 personal plus 2 x 1,500 dependent exemptions), **NJ income tax 8,379**

Same household, 2026 (`pe_run.py NJ 2026 200000 0 2`):
- Std 32,200, fed before credits 26,340, CTC 4,400, federal income tax 21,940
- SS 11,439 (184,500 wage base), NJ 8,379

NY as resident (`pe_run.py NY 2025 200000 0 2`):
- NY taxable 181,950, main 9,776.75, supplemental 953.58, total 10,730.33
- 2026: 9,594.80 + 953.58 = 10,548.38

Runtime is about 25 s for the first call (model load), then a few seconds per simulation inside one process.

### B2. NBER TAXSIM

- `https://taxsim.nber.org/`, `/taxsim35/` and `/taxsim36/` returned HTTP 504 on every attempt (curl and WebFetch), so no call was possible. A search snippet of the NBER home page says the test version is "coded through 2024 law". No 2025 support was confirmed.
- TAXSIM input has a single `state` field and no work-state or nonresident field. This was read from the policyengine-taxsim README, which mirrors the TAXSIM-35 input spec (`gh api repos/PolicyEngine/policyengine-taxsim/readme`): `state`/`statefip`, `mstat`, `pwages`, `swages`, `depx`, `age1..`, `mortgage`, `otheritem`, `proptax`.
- policyengine-taxsim runs PolicyEngine for 2021 and later ("Year-stitching ... 2021+ uses PolicyEngine"), so it is not an independent check.
- Verdict: not usable for this project.

### B3. Open Tax Solver

- https://sourceforge.net/projects/opentaxsolver/files/ lists OTS_2025 (folder 2026-09-27; v23.07 tooltip 2026-10-16). No 2026 tax-year release exists yet.
- The OTS bundled in `tenforty` ships these state programs for each of 2018-2025: `NJ_1040` and `NY_IT201`. There is no IT-203. The 2025 programs are compiled; the C++ source is bundled only through 2024, e.g. `otslib/ots_2024_NJ_1040.cpp`.
- That NJ source reads `COJ1` ("Income taxed by other jurisdictions") and `COJ9a` ("Tax paid to other jurisdictions on that income"). It implements Schedule NJ-COJ and Worksheet I (lines 424-492).

### B4. PSL Tax-Calculator (`taxcalc`)

- Release notes (`gh api repos/PSLmodels/Tax-Calculator/contents/docs/about/releases.md`) say the latest is 6.9.1 (2026-11-11) and that 6.9.0 dropped Python 3.12. 6.8.5 is installed here.
- It is federal only.
- For 2025 it uses std 31,500 and CTC 2,200 per child, and SALT phase-down appears in S10. The 2025 law changes are in.
- On all 12 sample scenarios for 2025 and 2026 it matched PolicyEngine exactly on taxable income, tax before credits, CTC, income tax and Additional Medicare tax.
- Run: `venv/bin/python scripts/tc_run.py 2025 200000 0 2`. Sample output: `taxbc 26898, c07220 4400, iitax 22498, payrolltax 27636.4` (employee plus employer), `ptax_amc 0`.

### B5. tenforty, Direct File, other open source

- `tenforty.evaluate_return` covers years 2018-2025 (pydantic error for 2026: "Input should be 2018 ... or 2025").
  - NJ with `num_dependents=2` refuses: "num_dependents=2 is not yet mapped for NJ on OTS ... Tracked in tenforty-r91.20".
  - NY IT-201 via `evaluate_return` silently omits dependent exemptions: taxable 183,950 vs correct 181,950 for the $200k, 2-kid case.
  - `backend='graph'` refuses NJ and NY 2025 as "not yet validated".
  - Its legacy `itemized_deductions` input is treated as an AMT preference. S08 showed a spurious AMT of 1,564; raw Schedule A lines (A5a, A5b, A11) through `evaluate_form` gave the correct deduction of 60,000.
  - **Use `tenforty.core.evaluate_form` with raw OTS lines** (scripts below).
- IRS Direct File (`gh api repos/IRS-Public/direct-file`): the README says it covers "Tax Year 2024" and "This repository has been archived". Federal only. Not used.
- No open-source IT-203 implementation was found: GitHub repository and code searches for "IT-203" and a web search returned only official NY PDFs. UsTaxes (`ustaxes/UsTaxes`, pushed 2026-12-08) was not examined beyond existence.

### B6. Official test vectors (downloaded and parsed this session)

| Source | URL | Use |
|---|---|---|
| 2025 Form 1040 instructions incl. 2025 Tax Table | https://www.irs.gov/pub/irs-pdf/i1040gi.pdf | Federal tax below $100,000 (`scripts/irs_tax_table.py 2025 TI`) |
| 2026 Tax Table (i1040tt, 2026 edition, dated 1-Dec-2026) | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf | Same for 2026; parser covers rows from $3,000 to $100,000 |
| Rev. Proc. 2025-32 | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf | 2026 std ded $32,200 MFJ; CTC $2,200, refundable $1,700 |
| NY IT-203-I 2025 | https://www.tax.ny.gov/pdf/current_forms/it/it203i.pdf | Std ded 16,050 MFJ, dependent exemption 1,000, income percentage rounded to 4 decimals (line 45), rate schedule, worksheets 1-6 for MFJ |
| NY 2025 IT-203 Tax Table | https://www.tax.ny.gov/pit/file/tax-tables/it203i-2025.htm | NY tax when NY AGI <= 107,650 and taxable < 65,000 (`scripts/ny_tax_table.py TI`; the official example 38,275 gives 1,773, matching) |
| NJ-1040 2025 instructions | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf | 2025 NJ Tax Table (`scripts/nj_tax_table.py 2025 TI`), COJ |
| NJ-1040 2026 instructions (already "current") | https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf | 2026 NJ table and rate schedule (unchanged rates), Schedule NJ-COJ and Worksheet I text |
| NJ GIT-3W (January 2026) | https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git3w.pdf | **Example #6 is this household type** (see below) |
| NYS-50-T-NYS (1/26) | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf | 2026 withholding; confirms the 2026 rate cut; rough cross-check only |
| NY 2026 IT-203-I and tables | `tax.ny.gov/pdf/2026/inc/it203i_2026.pdf`, `pit/file/tax-tables/it203i-2026.htm` | **HTTP 404 on 2026-12-09: not published** |

Key rules read from the documents:
- **NY (IT-203-I 2025, page 39):** NY AGI <= 107,650 and taxable < 65,000 uses the tax table. NY AGI <= 107,650 and taxable >= 65,000 uses the rate schedule. NY AGI > 107,650 uses the tax computation worksheets.
  - MFJ worksheet 1 (taxable <= 161,550) applies 5.5% flat with phase-in over (AGI - 107,650)/50,000, rounded to 4 decimals; stop at AGI >= 157,650.
  - Worksheet 2 (taxable 161,550 to 323,200): recapture base 333, incremental benefit 807, phase-in from 161,550.
  - Worksheet 3 (323,200 to 2,155,350): base 1,140, increment 2,747.
  - Worksheet 4 (2,155,350 to 5,000,000): base 3,887, increment 60,350.
  - Worksheet 5 (over 5,000,000): base 64,237, increment 32,500.
  - Worksheet 6: AGI > 25,000,000 pays a flat 10.9%.
  - The MFJ rate-schedule base amounts are whole dollars (8,553 at 161,550), which is why exact-formula engines differ by cents.
- **NJ (2026 NJ-1040 instructions, page 31):**
  - Line 42 below $100,000 uses the Tax Table; otherwise the rate schedules.
  - COJ line 3 percentage is carried "to seven decimal places".
  - Line 1 must reflect the "New York State Amount actually taxed by New York from the New York IT-203".
  - Box 9a is NY tax liability.
  - Credit = lesser of line 8 and box 9a, capped at line 43.
  - Worksheet I compares the property tax deduction against the credit when COJ is claimed.
- **NJ GIT-3W Example #6:** MFJ NJ residents with $65,000 NY wages, $35,000 NJ wages and $490 of investment income.
  - NJ taxable 98,490, NJ tax 2,666, COJ line 1 65,000, line 2 100,490, line 3 64.6831%.
  - Line 8 = 1,724 and box 9a (NY tax) = 3,900, so **credit 1,724**.
  - This is a ready-made NJ-side test vector. The NY 3,900 is given, not derived.
- **Worked check, $200k NY-only, 2 kids, 2025:**
  - IT-203 worksheet 2: 8,553 + 6% x 20,400 = 9,777; plus 333; plus 807 x 0.7690 = 620.58; total **10,730.58, which rounds to 10,731**.
  - OTS gives 10,730.58 exactly. PE gives 10,730.33 because it does not round the schedule base.

### B7. Sample run of the scenario harness (12 scenarios, 2025 and 2026)

Command (about 4 minutes for both years):

```
cd <research working folder>/oracles
venv/bin/python scripts/run_matrix.py 2025 > matrix_2025.csv
venv/bin/python scripts/run_matrix.py 2026 > matrix_2026.csv
```

- Results are copied to `06-oracle-sample-2025.csv` and `06-oracle-sample-2026.csv` next to this file.
- Scenarios are defined in `scripts/scenarios.py`.
- The OTS state columns use the NY standard deduction, and NJ is run without property tax, so OTS and PE differ by design on itemizers S08, S10, S11 and S12.

Disagreements found, each checked against the official table or worksheet:

| Scenario (2025 MFJ) | Line | PE | Tax-Calculator | OTS | Official | Verdict |
|---|---|---|---|---|---|---|
| S01, fed taxable 8,500 | Fed tax | 850 | 850 | 853 | IRS table row 8,500-8,550 MFJ = **853** | PE and TC use the formula below $100k |
| S04, fed taxable 88,500 | Fed tax | 10,143 | 10,143 | 10,146 | table = **10,146** | Same |
| 2026 S01, fed taxable 7,800 | Fed tax | 780 | 780 | n/a | 2026 table row 7,800-7,850 = **783** | Same |
| S01, NY taxable 23,950 | NY base tax | 994.62 | - | 996 | NY table = **996** | PE uses the formula below $65k |
| S02, NY taxable 42,950 | NY base tax | 2,029.75 | - | 2,031 | NY table = **2,031** | Same |
| S03, NY taxable 83,950, AGI 100,000 | NY base tax | 4,284.75 | - | 4,286 | rate schedule: 1,202 + 5.5% x 56,050 = **4,284.75, rounds to 4,285** | OTS wrong (table-style rounding above $65k) |
| S05, AGI 150,000, taxable 131,950 | NY base tax | 7,206.80 | - | 7,206.38 | worksheet 1 = **7,206.38, rounds to 7,206** | PE $1 high after rounding |
| S03, NJ taxable 98,000 | NJ tax | 2,639.50 | - | 2,638 | NJ table row "at least 98,000, less than 98,050" = **2,641** | OTS takes the lower row at exact $50 multiples; PE uses the formula |
| S02, NJ taxable 56,500 | NJ tax | 964.25 | - | 964 | NJ table = **965** | Same OTS boundary bug |
| S08 (itemizer) via `evaluate_return` | Fed tax | 60,694 | 60,694 | 62,258 (AMT 1,564) | raw OTS Schedule A gives the same taxable income as PE; AMT should be 0 | tenforty legacy itemized mapping artifact |

Agreements (all three engines to the cent, or PE and TC with OTS where OTS ran):
- Federal tax for every scenario with taxable income >= 100,000, both years.
- CTC including the phase-out (S09: 1,900 at $450k with 2 kids; S10: 0 at $600k with 4 kids).
- 2025 SALT phase-down (S10 deduction = 10,000 SALT + 50,000 charity).
- Social Security cap per earner, and Additional Medicare above 250,000 combined (S07: 90; S12: 15,750).
- NJ tax at or above $100k taxable.

NJ-COJ outputs from OTS (2025):

| Scenario | NJ tax | NY allocated tax | COJ % | Credit | NJ balance |
|---|---|---|---|---|---|
| S03 (65k NY + 35k NJ) | 2,638 | 2,786 (0.65 x 4,286) | 65.0% | 1,714.70 | 923.30 |
| S07 (180k NY + 80k NJ) | 12,201 | 10,050 (0.6923 x 14,517) | 69.23% | 8,446.85 | 3,754.15 |
| S11 ($1M NY only) | 72,209 | 67,263 | 100% | 67,263 | 4,946 |
| S12 (1.5M NY + 500k NJ) | 179,781.25 | 101,874 (0.75 x 135,832) | 75% | 101,874 | 77,907.25 |

OTS prints cents. The forms take whole dollars, so the calculator should round each form line per the instructions and compare after rounding.

---

## Part C - Verification plan

### C1. Which oracle checks which line

| Tax line | Primary check | Second check | Notes |
|---|---|---|---|
| Federal AGI, deduction choice, taxable income | PE and Tax-Calculator (must agree) | OTS raw 1040 (2025) | Set SALT explicitly to NJ tax plus NY tax plus property tax, since PE estimates it otherwise |
| Federal tax, taxable < 100,000 | `irs_tax_table.py` (2025, 2026) | OTS (2025) | **Not PE or TC**: they are about $3 low |
| Federal tax, taxable >= 100,000 | PE and TC | OTS | Matched to the cent in the sample |
| CTC / ODC, phase-out at 400,000 | PE and TC | tenforty `evaluate_return` CTC | Ages 17+ go to ODC $500 |
| SS, Medicare, Additional Medicare | PE (per person) | Hand formula: wage base 176,100 (2025) and 184,500 (2026); 0.9% over 250,000 combined | TC `payrolltax` includes the employer half |
| NY base tax (IT-203 line 38) | Official: `ny_tax_table.py` below 65k; schedule or worksheet by hand above | OTS raw IT-201 (2025), PE (2025 and 2026, cents-level) | 2026: PE only until NY publishes 2026 instructions |
| NY income percentage and allocated tax | Hand formula: round(NY wages / federal AGI, 4) x base tax | none | No oracle models IT-203 |
| NY itemized (IT-196) for nonresidents | PE `ny_deductions` (resident rules) | none | Gap: needs hand vectors from IT-196-I |
| NJ tax (line 43) | `nj_tax_table.py` below 100k; rate schedule above | PE (>= 100k), OTS (2025, avoid exact $50 multiples) | |
| NJ-COJ credit (line 44) and balance (45) | OTS raw NJ-1040 (2025) | GIT-3W Example 6 | 2026: hand formula only; the 2026 instructions text is unchanged in structure |
| NJ property tax deduction vs credit with COJ (Worksheet I) | OTS raw NJ-1040 (property inputs `L40a`, `HomeOwner:`) | none | Optional feature |

### C2. Scenario matrix (36 scenarios, run for 2025 and 2026)

Notation:
- Wages are "spouse A / spouse B" with the work state for each.
- Kid ages are listed.
- Charity is cash.
- PT is property tax.
- Itemize: Y means the scenario is designed so itemizing beats standard.

| # | Wages A | Wages B | Kids | Charity | PT | Itemize | What it targets |
|---|---|---|---|---|---|---|---|
| 1 | 40,000 NY | 0 | none | 0 | 0 | N | Low income, all three tax tables |
| 2 | 40,000 NY | 0 | 2, 5 | 0 | 0 | N | Refundable CTC (ACTC) limit |
| 3 | 60,000 NY | 0 | 3 | 500 | 0 | N | 2026 non-itemizer charity deduction ($2,000 MFJ) |
| 4 | 65,000 NY | 35,000 NJ | none | 0 | 0 | N | GIT-3W Example 6 analog, NY income % |
| 5 | 50,000 NY | 50,000 NY | 1 | 0 | 0 | N | NY taxable just under / over 65,000 (tune wages so taxable = 64,999 and 65,000) |
| 6 | federal taxable exactly 99,950 / 100,000 | | none | 0 | 0 | N | IRS table to schedule boundary (choose wages = 131,450 / 131,500 in 2025) |
| 7 | NJ taxable exactly 98,000 | | none | 0 | 0 | N | NJ table row boundary (exact $50 multiple; OTS bug) |
| 8 | NJ taxable 99,999 / 100,000 | | none | 0 | 0 | N | NJ table to schedule switch |
| 9 | NY AGI 107,650 / 107,651 | | none | 0 | 0 | N | NY table/schedule to worksheet switch |
| 10 | 120,000 NY | 0 | none | 0 | 0 | N | Worksheet 1 partial phase-in |
| 11 | NY AGI 157,650 | | none | 0 | 0 | N | Worksheet 1 full flat-rate stop line |
| 12 | 75,000 NY | 75,000 NY | 6, 9 | 1,000 | 0 | N | Mid income two earners |
| 13 | 75,000 NY | 75,000 NJ | 6, 9 | 1,000 | 0 | N | Same, split states |
| 14 | 200,000 NY | 0 | 8, 5 | 0 | 0 | N | Baseline, worksheet 2 |
| 15 | 180,000 NY | 80,000 NJ | 8, 5 | 5,000 | 0 | N | SS cap one earner, Additional Medicare 250k |
| 16 | 125,000 NY | 125,000 NY | none | 0 | 0 | N | Combined exactly 250,000 (Additional Medicare 0) |
| 17 | 176,100 NY | 0 | none | 0 | 0 | N | 2025 SS wage base exactly; use 184,500 for 2026 |
| 18 | 200,000 NY | 176,100 NJ | 1 | 0 | 0 | N | Both at or above SS base |
| 19 | 300,000 NY | 100,000 NY | 2, 7, 12 | 20,000 | 15,000 | Y | CTC phase-out start 400,000, SALT 40k cap |
| 20 | 250,000 NY | 150,050 NJ | 4, 10 | 0 | 0 | N | CTC phase-out: $1 over 400k reduces by $50 (rounding up to $1,000) |
| 21 | 250,000 NY | 200,000 NY | 10, 14 | 0 | 0 | N | Partial CTC phase-out |
| 22 | 323,200 region | | none | 0 | 0 | N | NY worksheet 2 to 3 boundary (NY taxable 323,200 / 323,201) |
| 23 | 400,000 NY | 100,000 NJ | 3 | 10,000 | 12,000 | Y | MAGI exactly 500,000: SALT phase-down start |
| 24 | 600,000 NY | 0 | 1, 4, 9, 16 | 50,000 | 20,000 | Y | SALT floor 10,000 reached (MAGI 600k) |
| 25 | 550,000 NY | 0 | 2 | 30,000 | 18,000 | Y | Mid SALT phase-down (cap 25,000 in 2025) |
| 26 | 500,000 NJ | 0 | none | 0 | 0 | N | NJ-only worker: no IT-203, no COJ; NJ 500k bracket |
| 27 | 0 | 150,000 NJ | 2 | 0 | 0 | N | Spouse B only, NJ; NY tax 0 |
| 28 | 750,000 NY | 250,000 NJ | 1 | 100,000 | 25,000 | Y | Charity 0.5% floor (2026), 37% bracket itemized limit (2026) |
| 29 | 1,000,000 NY | 0 | 5, 11 | 100,000 | 25,000 | Y | NJ > NY: NJ top-up after credit |
| 30 | 1,077,550 region | | none | 0 | 0 | N | NY 9.65% bracket worksheet 3 to 4 |
| 31 | 1,500,000 NY | 500,000 NJ | 17 | 200,000 | 30,000 | Y | ODC for age 17; NJ 1M bracket |
| 32 | 2,000,000 NY | 0 | none | 0 | 0 | N | Top of range |
| 33 | 2,155,350 region | | none | 0 | 0 | N | NY worksheet 4 start (MFJ 2,155,350) |
| 34 | 200,000 NY | 0 | 2 | 60,000 | 15,000 | Y | Itemize driven by charity at mid income (federal vs NY itemize decisions differ) |
| 35 | 90,000 NY | 0 | 0, 2, 4, 15 | 0 | 0 | N | 4 kids, NY Empire State child credit (resident only; IT-203 eligibility is a separate rule) |
| 36 | 100,000 NY | 0 | 18 (student) | 0 | 0 | N | ODC only, NJ college dependent exemption |

Rows given as "region" mean: pick wages so the named line lands exactly on the boundary and on boundary + $1, and add both as test points.

Pass criteria:
- Whole-dollar equality with the official table or worksheet where one exists.
- Otherwise, equality with two agreeing oracles after rounding each form line to whole dollars.
- Every disagreement is resolved by hand against the instruction text and recorded as a fixed vector with the source page.

### C3. Edge cases called out

- Rounding: federal tax from the Tax Table under $100,000. NY income percentage rounded to 4 decimals. NY worksheet phase-in fraction rounded to 4 decimals. NJ COJ percentage to 7 decimals. Every form line to whole dollars.
- Table versus schedule thresholds:
  - Federal taxable $100,000.
  - NY taxable $65,000 and NY AGI $107,650.
  - NJ taxable $100,000.
  - Test the exact $50 row edges, where the "at least / less than" convention bit OTS.
- NY recapture worksheet boundaries for MFJ 2025:
  - NY AGI 107,650 and 157,650 (worksheet 1).
  - Taxable 161,550 and 323,200 (worksheet 2 range 161,550 to 323,200; phase-in at AGI 161,550 to 211,550).
  - 323,200 to 2,155,350 (worksheet 3, phase-in 323,200 to 373,200).
  - 2,155,350 to 5,000,000 (worksheet 4).
  - AGI above 25,000,000 (flat 10.9%).
- Social Security wage base 176,100 (2025) and 184,500 (2026) per earner. Additional Medicare 0.9% on combined wages above 250,000 MFJ; employers withhold only above 200,000 per employee, so withholding is not liability.
- CTC: $2,200 per child under 17, phase-out $50 per $1,000 (or part) of MAGI over 400,000 MFJ. ODC $500 for other dependents. Refundable cap $1,700.
- SALT: 2025 cap 40,000, 2026 40,400. Phase-down 30% of MAGI over 500,000 (2025) or 505,000 (2026), floor 10,000. SALT includes NY tax paid plus NJ tax paid plus property tax.
- Charity 2026: 0.5% of AGI floor for itemizers, $2,000 MFJ above-the-line for non-itemizers, and the 2/37 limitation for the 37% bracket. 2025 has none of these.
- NJ-COJ:
  - Line 1 is NY-source wages actually taxed by NY.
  - Box 9a is NY liability, not withholding.
  - Credit is capped at NJ tax.
  - Property tax deduction interacts through Worksheet I.

---

## Rerun instructions

```
O=<research working folder>/oracles
cd $O

# rebuild env if the working folder was wiped
uv venv --python 3.12 venv && VIRTUAL_ENV=$O/venv uv pip install policyengine-us taxcalc tenforty pypdf

# single-household oracles
venv/bin/python scripts/pe_run.py NJ 2025 200000 0 2            # PolicyEngine: STATE YEAR W1 W2 KIDS [CHARITY] [AGES]
venv/bin/python scripts/tc_run.py 2025 200000 0 2               # Tax-Calculator: YEAR W1 W2 KIDS<17 [CHARITY] [SALT]
venv/bin/python scripts/tf_run.py NY 2025 200000 2              # tenforty evaluate_return (see caveats)
venv/bin/python scripts/ots_ny_raw.py 2025 200000 2             # OTS IT-201 resident basis, L36 dependents
venv/bin/python scripts/ots_nj_raw.py 2025 200000 2 200000 10731  # OTS NJ-1040 + NJ-COJ: YEAR WAGES KIDS NY_INCOME NY_TAX

# official tables (need <research working folder>/docs; re-download from the URLs in B6 if missing)
venv/bin/python scripts/irs_tax_table.py 2026 88500             # -> 10127
venv/bin/python scripts/nj_tax_table.py 2025 98000              # -> 2641
venv/bin/python scripts/ny_tax_table.py 38275                   # -> 1773 (2025)

# full sample matrix
venv/bin/python scripts/run_matrix.py 2025 > matrix_2025.csv
venv/bin/python scripts/run_matrix.py 2026 > matrix_2026.csv
```

## Gaps no oracle covers

1. **NY IT-203 nonresident allocation.** No tool computes it. Implement the check as base tax (from OTS or PE) x round(NY wages / federal AGI, 4), and pin it with hand-worked vectors.
2. **2026 NY and 2026 NJ-COJ.** OTS stops at 2025, and NY's 2026 instructions and tables were not published on 2026-12-09 (HTTP 404). PE covers the 2026 NY rates but uses formula rounding. Re-check tax.ny.gov in early 2027.
3. **NY itemized deductions for high earners and nonresidents (IT-196 limitation).** Only PE models NY itemized, on a resident basis. Not independently verified.
4. **Spouse-level NY-source details** (convenience-rule WFH days, 401(k) and 414(h) differences between federal, NY and NJ wages). Out of every oracle's input model.
5. **TAXSIM** could not be reached (HTTP 504), and the PolicyEngine hosted API needs credentials (403/401). Both were unusable from here; the local PolicyEngine package replaces them.
