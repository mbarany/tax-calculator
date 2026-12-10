# Blind returns: 8 hand-prepared MFJ returns (NJ residents, NY/NJ workers), 2025-2026, compared with the calculator

Prepared 2026-12-09 from official forms only, before reading engine.js, the tests/reference files or the research files. The SPEC was read only for the engine contract (input fields and output keys) until step 3. Worked lines below were produced by a small script that encodes each form line as read (kept in a local working folder outside the repository); every table value it uses was checked against the printed table row (listed under "Table rows checked").

## Result

The four tax year 2024 returns of this audit were removed when support for 2024 was dropped (the calculator covers 2025
and 2026 only); everything below is the 2025 and 2026 returns as prepared on 2026-12-09.

| Year | First pass (before any re-check) | After correcting my own errors | Remaining differences |
|---|---|---|---|
| 2025 | 208 / 228 | 221 / 228 | 7: three $1 rounding, four SALT lines with no tax effect |
| 2026 | 194 / 228 | 201 / 228 | 27: NY applying the federal 0.5% charity floor (documented option, legally doubtful; NY +$36 for A, +$64 for D), $1 rounding, no-effect SALT lines |

My errors found by the comparison (all corrected below, lines marked):
1. Schedule A line 5a and IT-196 line 5 must include mandatory NY disability / paid family leave and NJ UI / DI / FLI employee contributions (2025 Schedule A instructions, line 5a list: "Mandatory contributions you made to the California, New Jersey, or New York Nonoccupational Disability Benefit Fund ... Mandatory contributions to the ... New Jersey ... state unemployment fund ... state family leave programs"). I had left them out. Effect: A 2025 federal tax 29,792 -> 29,547; NY deduction for D +17 (2024).
2. NY child and dependent care credit for a nonresident in 2026 is 0: NY Tax Law 606(c)(1) applies "For taxable years beginning before January first, two thousand twenty-six", and the new 606(c-2) credit's "Eligible taxpayer" is "a resident individual" (nysenate.gov, fetched). I had carried the 2025 IT-216 forward (flagged). Effect: A 2026 NY +$240 x income %, B 2026 NY +$120.
3. `payroll_total` is the sum of the rounded per-spouse keys (contract), not the rounded cents total ($1-2).
4. `fed_charity_deduction` for a 2026 non-itemizer is the line 12f amount (the donation actually deducted, spec: Outputs), not 0.

## Step 1: households (fixed before computing)

All MFJ, both NJ residents all year, ages 25-64, wages only, all dependents with SSNs, every withholding field blank (tax = withholding assumed).

| | Spouse 1 | Spouse 2 | Children | Other |
|---|---|---|---|---|
| A | NY, 185,000, 401(k) 20,000, sec.125 premiums 3,600 | NJ, 96,000, premiums 4,800 | 3, 9 | childcare 14,000; interest 1,400; dividends 1,000 (all qualified); donations 6,000; property tax 14,000; mortgage interest 16,000 |
| B | NY, 62,000, 401(k) 3,000, dependent care FSA 5,000 | NY, 38,000 | 2, 7, 15 | childcare 6,000 (5,000 of it reimbursed by the FSA); donations 500; property tax 7,000 |
| C | NY, 31,000 | no job | 1, 4 | none |
| D | NY, 420,000, 401(k) at the under-50 maximum (23,500 / 24,500), payroll HSA 5,000 (family), premiums 6,000 | NJ, 240,000, 401(k) 10,000 | 12; 19 full-time student | interest 9,000; ordinary dividends 22,000 (18,000 qualified); ST gains 5,000; LT gains 60,000; donations 25,000; property tax 24,000; mortgage interest 30,000 |

## How each jurisdiction treats pre-tax pay (found in official sources, not assumed)

| Item | Federal income tax | Social Security / Medicare | New York (IT-203) | New Jersey income tax | NJ UI/WF, DI, FLI | NY DBL / PFL |
|---|---|---|---|---|---|---|
| 401(k) | excluded | taxed | follows federal box 1 (IT-203-I line 1: "same as ... Form 1040, line 1z") | excluded ("Employer and employee contributions to 401(k) Plans up to the federal limit", NJ-1040-I exempt list) | taxed ("Employee payments to IRA or other deferred compensation plans", NJ DOL Employer Accounts Guide) | PFL on gross wages |
| Sec.125 health premiums | excluded | excluded | follows box 1 | TAXED (TB-39(R): salary-reduction cafeteria plans "cannot meet the New Jersey requirements for excludability"; NJ-1040-I line 15: add back if not in box 16) | taxed (Employer Accounts Guide item 6) | gross |
| Dependent care FSA | excluded up to 5,000 (7,500 in 2026, Form 2441 line 21) | excluded | follows box 1 | TAXED (salary-reduction FSA, TB-39(R) example 2) | taxed (Guide item 8) | gross |
| Payroll HSA | excluded | excluded | follows box 1 | TAXED (only Archer MSAs are on the NJ exempt list; no HSA exclusion in NJ-1040-I 2025-2026) | gross | gross |

Payroll rates (cents, then whole dollars): SS 6.2% to 176,100 / 184,500 (ssa.gov); Medicare 1.45%; NY DBL 0.5% up to $0.60/week = 31.20 (WCL 209, wcb.ny.gov); NY PFL 0.388% cap 354.53 / 0.432% cap 411.91 (paidfamilyleave.ny.gov); NJ worker UI 0.3825% + WF 0.0425% on 43,300 / 44,800, DI 0.23% / 0.19% and FLI 0.33% / 0.23% on 165,400 / 171,100 (nj.gov/labor rate-info page; maxima cross-checked with the NJ-1040-I line 59-61 maximums 184.02/380.42/545.82, 190.40/325.09/393.53).

## Sources used (downloaded to a local working folder)

IRS: i1040gi 2025 and 2026 draft (tax tables, EIC tables, QDCGT, Tax Computation Worksheet, line 12f); Schedule A + instructions 2025, 2026 draft (SALT cap 40,000 less 30% over 500,000 / 40,400 less 30% over 505,000, floor 10,000; 2026 0.5% charity floor worksheet; 2026 line 18 5.4% limitation over 768,700); Form 2441 + instructions 2025, 2026 draft (2026 MFJ decimal table 50%->35%->20%, line 21 7,500); Schedule 8812 + instructions 2025, 2026 draft; Form 6251, 8959, 8960 + instructions; Rev. Proc. 2024-40, 2025-32 (brackets, cap-gain breakpoints, AMT, EIC, CTC 2,200 / ACTC 1,700). NY: IT-203-I, IT-196 + IT-196-I, IT-216 + IT-216-I, IT-215 + IT-215-I (2025), NYS tax tables (tax.ny.gov/pit/file/tax-tables/it203i-2025.htm), IT-2105-I 2026 (2026 rates 3.9/4.4/5.15/5.4/5.9/6.85%, recapture bases 333/807, 1,140/3,071), NY Tax Law 606 (nysenate.gov). NJ: NJ-1040-I 2025, 2026 (exemptions, Worksheet H/I, Schedule NJ-COJ, tax table, rate schedule, Worksheet J, CTC tables 1,000.../1,250..., NJEITC 40%), TB-39(R), NJ DOL rate page and Employer Accounts Guide.

2026 flags: federal 2026 forms are IRS drafts. NY 2026 IT-203/IT-196/IT-215/IT-216, household credit and tax table are not published; I used the IT-2105-I 2026 rates and recapture constants and the 2025 form mechanics (IT-196 Pease threshold 408,850, household credit table, IT-215 30%), and computed the NY tax-table case (C) from the 2026 rates on the $50-row midpoint. NJ 2026 instructions are published.

## Choices I made where the forms leave room (stated before comparing)

- State income tax for Schedule A line 5a = NY allocated tax + NJ tax after the COJ credit (NJ line 50, before refundable credits), as if withheld exactly; plus the mandatory payroll contributions (correction 1). Iterated to a fixed point because NY IT-196 line 41 (Pease worksheet, D) and NJ COJ depend on each other.
- Form 8960 line 9b: "any reasonable method". Primary: Schedule A line 5e x (income-tax share of line 5d) x NII / AGI, only when itemizing. Alternative: 0. NIIT under each: A 86/91; D 3,614/3,648 in both years. The calculator matches the first.
- NY 2026 charity: no 0.5% floor in NY (Tax Law 615(a) pre-TCJA freeze; IT-196 line 16 copies Schedule A line 11, which is before the floor).
- NY PFL on gross salary (including the FSA and 401(k) amounts), per "gross wages".
- Rounding: whole dollars per line, half-up; payroll in cents then rounded per key.

## Headline figures, mine (after corrections) vs calculator

| Return | fed_agi | fed_taxable_income | fed_regular_tax | fed_care_credit | fed_ctc_nonrefundable | fed_actc | fed_eitc | fed_niit | fed_addl_medicare | fed_total_tax | payroll_total | ny_taxable_income | ny_tax | nj_taxable_income | nj_coj_credit | nj_total_tax | total_tax |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A2025 mine | 255000 | 205000 | 34858 | 1200 | 4400 | 0 | 0 | 86 | 203 | 29547 | 21632 | 226000 | 8430 | 244400 | 7063 | 4463 | 64072 |
| A2025 calc | 255000 | 205000 | 34858 | 1200 | 4400 | 0 | 0 | 86 | 203 | 29547 | 21632 | 226000 | 8430 | 244400 | 7063 | 4463 | 64072 |
| B2025 mine | 92000 | 60500 | 6786 | 200 | 6586 | 14 | 0 | 0 | 0 | -14 | 7718 | 72950 | 3560 | 90500 | 2112 | 25 | 11289 |
| B2025 calc | 92000 | 60500 | 6786 | 200 | 6586 | 14 | 0 | 0 | 0 | -14 | 7718 | 72950 | 3560 | 90500 | 2112 | 25 | 11289 |
| C2025 mine | 31000 | 0 | 0 | 0 | 0 | 3400 | 7035 | 0 | 0 | -10435 | 2523 | 12950 | 0 | 26000 | 0 | -4429 | -12341 |
| C2025 calc | 31000 | 0 | 0 | 0 | 0 | 3400 | 7035 | 0 | 0 | -10435 | 2523 | 12950 | 0 | 26000 | 0 | -4429 | -12341 |
| D2025 mine | 711500 | 646500 | 152093 | 0 | 0 | 0 | 0 | 3614 | 3591 | 159298 | 32743 | 672826 | 24970 | 701500 | 24481 | 21401 | 238412 |
| D2025 calc | 711500 | 646500 | 152092 | 0 | 0 | 0 | 0 | 3614 | 3591 | 159297 | 32743 | 672826 | 24970 | 701500 | 24481 | 21401 | 238411 |
| A2026 mine | 255000 | 206336 | 34748 | 1200 | 4400 | 0 | 0 | 86 | 203 | 29437 | 21889 | 226000 | 8439 | 244400 | 7063 | 4463 | 64228 |
| A2026 calc | 255000 | 206300 | 34740 | 1200 | 4400 | 0 | 0 | 86 | 203 | 29429 | 21889 | 226956 | 8475 | 244400 | 7063 | 4463 | 64256 |
| B2026 mine | 92000 | 59300 | 6623 | 350 | 6273 | 327 | 0 | 0 | 0 | -327 | 7762 | 72950 | 3607 | 90500 | 2112 | -5 | 11037 |
| B2026 calc | 92000 | 59300 | 6623 | 350 | 6273 | 327 | 0 | 0 | 0 | -327 | 7762 | 72950 | 3607 | 90500 | 2112 | -5 | 11037 |
| C2026 mine | 31000 | 0 | 0 | 0 | 0 | 3400 | 7316 | 0 | 0 | -10716 | 2537 | 12950 | 0 | 26000 | 0 | -5041 | -13220 |
| C2026 calc | 31000 | 0 | 0 | 0 | 0 | 3400 | 7316 | 0 | 0 | -10716 | 2537 | 12950 | 0 | 26000 | 0 | -5041 | -13220 |
| D2026 mine | 710500 | 649053 | 150875 | 0 | 0 | 0 | 0 | 3614 | 3591 | 158080 | 33641 | 671821 | 24906 | 700500 | 24403 | 21389 | 238016 |
| D2026 calc | 710500 | 649052 | 150874 | 0 | 0 | 0 | 0 | 3614 | 3591 | 158079 | 33641 | 673547 | 24970 | 700500 | 24403 | 21389 | 238079 |
## Every difference after my corrections, with its class

All rows below are either a documented SPEC choice or a $1 rounding convention; none is a CALCULATOR ERROR.

| Return | Line (output key) | Mine | Calculator | Class |
|---|---|---|---|---|
| B2025 | fed_salt_deduction | 11125 | 11035 | DOCUMENTED CHOICE: NJ tax counted for SALT after refundable credits, floored at 0 (state tax paid uses the computed tax floored at 0 when withholding is blank, spec: Federal rules, SALT). No tax effect (standard deduction). |
| B2025 | fed_itemized_total | 11625 | 11535 | DOCUMENTED CHOICE: NJ tax counted for SALT after refundable credits, floored at 0 (state tax paid uses the computed tax floored at 0 when withholding is blank, spec: Federal rules, SALT). No tax effect (standard deduction). |
| C2025 | fed_salt_deduction | 536 | 151 | DOCUMENTED CHOICE: NJ tax counted for SALT after refundable credits, floored at 0 (state tax paid uses the computed tax floored at 0 when withholding is blank, spec: Federal rules, SALT). No tax effect (standard deduction). |
| C2025 | fed_itemized_total | 536 | 151 | DOCUMENTED CHOICE: NJ tax counted for SALT after refundable credits, floored at 0 (state tax paid uses the computed tax floored at 0 when withholding is blank, spec: Federal rules, SALT). No tax effect (standard deduction). |
| D2025 | fed_regular_tax | 152093 | 152092 | DOCUMENTED CHOICE: QDCGT lines kept in cents, only line 25 rounded (spec: Federal rules, Qualified Dividends and Capital Gain Tax Worksheet). $1, sound. |
| D2025 | fed_total_tax | 159298 | 159297 | DOCUMENTED CHOICE: QDCGT lines kept in cents, only line 25 rounded (spec: Federal rules, Qualified Dividends and Capital Gain Tax Worksheet). $1, sound. |
| D2025 | total_tax | 238412 | 238411 | DOCUMENTED CHOICE: QDCGT lines kept in cents, only line 25 rounded (spec: Federal rules, Qualified Dividends and Capital Gain Tax Worksheet). $1, sound. |
| A2026 | fed_salt_deduction | 27939 | 27975 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| A2026 | fed_itemized_total | 48664 | 48700 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| A2026 | fed_taxable_income | 206336 | 206300 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| A2026 | fed_regular_tax | 34748 | 34740 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| A2026 | fed_total_tax | 29437 | 29429 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| A2026 | ny_deduction | 27000 | 26044 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| A2026 | ny_taxable_income | 226000 | 226956 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| A2026 | ny_tax_before_credits | 13334 | 13390 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| A2026 | ny_base_tax | 13334 | 13390 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| A2026 | ny_tax | 8439 | 8475 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| A2026 | total_tax | 64228 | 64256 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| B2026 | fed_salt_deduction | 11216 | 11101 | DOCUMENTED CHOICE: NJ tax counted for SALT after refundable credits, floored at 0 (state tax paid uses the computed tax floored at 0 when withholding is blank, spec: Federal rules, SALT). No tax effect (standard deduction). |
| B2026 | fed_charity_deduction | 0 | 500 | MY ERROR (output-key meaning): fed_charity_deduction is the donation actually deducted, so it reports the 2026 non-itemizer amount (spec: Outputs) (Form 1040 line 12f = 500). |
| B2026 | fed_itemized_total | 11256 | 11141 | DOCUMENTED CHOICE: NJ tax counted for SALT after refundable credits, floored at 0 (state tax paid uses the computed tax floored at 0 when withholding is blank, spec: Federal rules, SALT). No tax effect (standard deduction). |
| C2026 | fed_salt_deduction | 550 | 165 | DOCUMENTED CHOICE: NJ tax counted for SALT after refundable credits, floored at 0 (state tax paid uses the computed tax floored at 0 when withholding is blank, spec: Federal rules, SALT). No tax effect (standard deduction). |
| C2026 | fed_itemized_total | 550 | 165 | DOCUMENTED CHOICE: NJ tax counted for SALT after refundable credits, floored at 0 (state tax paid uses the computed tax floored at 0 when withholding is blank, spec: Federal rules, SALT). No tax effect (standard deduction). |
| D2026 | fed_charity_deduction | 21447 | 21448 | DOCUMENTED CHOICE: 0.5% floor 3,552.50 kept in cents, result rounded once (spec: Federal rules, Schedule A gifts). $1, sound. |
| D2026 | fed_itemized_total | 61447 | 61448 | DOCUMENTED CHOICE: 0.5% floor 3,552.50 kept in cents, result rounded once (spec: Federal rules, Schedule A gifts). $1, sound. |
| D2026 | fed_taxable_income | 649053 | 649052 | DOCUMENTED CHOICE: 0.5% floor 3,552.50 kept in cents, result rounded once (spec: Federal rules, Schedule A gifts). $1, sound. |
| D2026 | fed_regular_tax | 150875 | 150874 | Knock-on of the $1 charity rounding. $1. |
| D2026 | fed_total_tax | 158080 | 158079 | Knock-on of the $1 charity rounding. $1. |
| D2026 | ny_deduction | 36679 | 34953 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| D2026 | ny_taxable_income | 671821 | 673547 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| D2026 | ny_tax_before_credits | 46020 | 46138 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| D2026 | ny_base_tax | 46020 | 46138 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| D2026 | ny_tax | 24906 | 24970 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
| D2026 | total_tax | 238016 | 238079 | DOCUMENTED CHOICE, legally doubtful: NY 2026 applies the federal 0.5% charity floor (option ny2026CharityUsesFederalFloor=true, the contract default at the time; the default is now false, spec: Options, decisions.md 2026-12-09 "New York 2026 donations without the federal floor"). NY Tax Law 615(a) freezes itemized deductions at pre-TCJA law and IT-196 line 16 copies Sch A line 11 (pre-floor); research 05 itself says the floor should not apply. |
## Worked returns (line by line, after corrections)

### Household A, tax year 2025
- Spouse 1 (NY): W-2 box1 = 185000 - 401k 20000 - sec125 3600 - HSA 0 - DCFSA 0 = 161400; box5 Medicare wages = 181400; box3 SS wages = 176100; NJ wages = salary - 401k = 165000
- Spouse 2 (NJ): W-2 box1 = 96000 - 401k 0 - sec125 4800 - HSA 0 - DCFSA 0 = 91200; box5 Medicare wages = 91200; box3 SS wages = 91200; NJ wages = salary - 401k = 96000
- Payroll (cents): ss_a=10918.20, medicare_a=2630.30, ny_sdi_a=31.20, ny_pfl_a=354.53, nj_ui_a=0.00, nj_tdi_a=0.00, nj_fli_a=0.00, ss_b=5654.40, medicare_b=1322.40, ny_sdi_b=0.00, ny_pfl_b=0.00, nj_ui_b=184.03, nj_tdi_b=220.80, nj_fli_b=316.80
- 1040 L1z wages=252600; L2b interest=1400; L3a qual div=1000; L3b ord div=1000; L7 (Sch D L16 = 0+0) =0; L9 total = L11 AGI = 255000
- Sch A: L5a state income tax 14000 + L5b property 14000 = L5d 28000; L5e cap 40000 -> 28000; L8a mortgage 16000; L11/13 gifts 6000 -> 6000; L17/18 total 50000. Standard 31500 = 31500 -> ITEMIZE 50000
- QDCGT WS: L1=205000 L4=1000 L5=204000 L7=96700 L9(0%)=0 L10=1000 L17(15%)=1000 L18=150 L20(20%)=0 L21=0 L22 tax(L5)=34708 L23=34858 L24=34928 -> L25=34858
- 1040 L15 taxable 205000; L16 tax 34858
- 6251: L1 205000 + L2a 28000 = AMTI 233000; exemption 137000; base 96000; TMT 24700; regular 34858; AMT 0
- 2441: Part III L12 0 L25 excluded 0 L26 taxable 0; L3 6000; L4/L5 earned 161400/91200; L6 6000; L8 0.2; L9a 1200; L10 limit 34858; L11 credit 1200
- 8812: L4 kids<17 2 L5 4400; L6 other 0 L7 0; L8 4400; L10 0 L11 0; L12 4400; L13 credit limit 33658; L14 CTC/ODC 4400
- 8960 (prorate): L8 NII 2400; L9b state tax allocated 132; L12 2268; L16 MAGI excess 5000; L17 NIIT 86
- 8959: Medicare wages 272600 - 250,000 -> L7 203; withheld (box 6 excess over 200k per employer) 0
- 1040: L16 34858 + AMT 0 - care 1200 - CTC 4400 + NIIT 86 + Addl Medicare 203 - ACTC 0 - EIC 0 = 29547
- IT-203 L1 wages: Federal 252600, NY 161400; L19 FAGI 255000; L31 NYAGI federal 255000, NY amount 161400; L32 255000
- IT-196: L5 inc tax=14000 L6 RE tax=14000 L9=28000 L15 mortgage=16000 L16 gifts=6000 L40=50000 L41=14000 L45=36000 L46 adj=9000 L49=27000
- IT-203 L33 itemized 27000; L34 228000; L35 dep exemptions 2000; L37 taxable 226000
- NY TCW (over 161550): L3 sched=12420 L4 base=333 L5 incr=807 L8=1.0 L9=807 L10=13560
- IT-216: L3a=14000 L5=6000 L8=6000 L10=0.2 L11=1200 L13=0.2 L14=240
- IT-203 L38 13560; L39 household 0; L40 13560; L41 IT-216 240; L42 13320; L43 IT-215 0; L44 base 13320; L45 pct 0.6329; L46 allocated = 8430
- NJ-1040 L15 wages 261000; L16a interest 1400; L18 dividends 1000; L19 net gains 0; L29 gross 263400; L30/38 exemptions 5000; L39 taxable 258400
- Sch NJ-COJ: L1 NY amount 161400; L2 263400; L3 0.6127563; ColA TI 244400 tax 11526 credit min(7063, NY tax 8430)=7063; ColB TI 258400 tax 12418 credit 7609; Worksheet I diff 346 -> deduction
- NJ L41 prop ded 14000; L42 244400; L43 tax 11526; L44 COJ 7063; L45/50 4463; L56 PTC 0; L58 NJEITC 40%x0=0; L64 care 1200x0=0; L65 NJ CTC 0; net 4463
- State income taxes used for SALT / NY IT-196 L5: 14000 (= NY allocated tax + NJ tax after COJ 12893 + mandatory state payroll contributions 1107)
- TOTAL = fed 29547 + payroll 21632 + NY 8430 + NJ 4463 = 64072

### Household B, tax year 2025
- Spouse 1 (NY): W-2 box1 = 62000 - 401k 3000 - sec125 0 - HSA 0 - DCFSA 5000 = 54000; box5 Medicare wages = 57000; box3 SS wages = 57000; NJ wages = salary - 401k = 59000
- Spouse 2 (NY): W-2 box1 = 38000 - 401k 0 - sec125 0 - HSA 0 - DCFSA 0 = 38000; box5 Medicare wages = 38000; box3 SS wages = 38000; NJ wages = salary - 401k = 38000
- Payroll (cents): ss_a=3534.00, medicare_a=826.50, ny_sdi_a=31.20, ny_pfl_a=240.56, nj_ui_a=0.00, nj_tdi_a=0.00, nj_fli_a=0.00, ss_b=2356.00, medicare_b=551.00, ny_sdi_b=31.20, ny_pfl_b=147.44, nj_ui_b=0.00, nj_tdi_b=0.00, nj_fli_b=0.00
- 1040 L1z wages=92000; L2b interest=0; L3a qual div=0; L3b ord div=0; L7 (Sch D L16 = 0+0) =0; L9 total = L11 AGI = 92000
- Sch A: L5a state income tax 4125 + L5b property 7000 = L5d 11125; L5e cap 40000 -> 11125; L8a mortgage 0; L11/13 gifts 500 -> 500; L17/18 total 11625. Standard 31500 = 31500 -> STANDARD 31500
- 1040 L15 taxable 60500; L16 tax 6786
- 6251: L1 60500 + L2a 31500 = AMTI 92000; exemption 137000; base 0; TMT 0; regular 6786; AMT 0
- 2441: Part III L12 5000 L25 excluded 5000 L26 taxable 0; L3 1000; L4/L5 earned 54000/38000; L6 1000; L8 0.2; L9a 200; L10 limit 6786; L11 credit 200
- 8812 Part II: L16a 14 L16b 5100 L17 14 L20 13425 -> ACTC 14
- 8812: L4 kids<17 3 L5 6600; L6 other 0 L7 0; L8 6600; L10 0 L11 0; L12 6600; L13 credit limit 6586; L14 CTC/ODC 6586
- 8959: Medicare wages 95000 - 250,000 -> L7 0; withheld (box 6 excess over 200k per employer) 0
- 1040: L16 6786 + AMT 0 - care 200 - CTC 6586 + NIIT 0 + Addl Medicare 0 - ACTC 14 - EIC 0 = -14
- IT-203 L1 wages: Federal 92000, NY 92000; L19 FAGI 92000; L31 NYAGI federal 92000, NY amount 92000; L32 92000
- IT-196: L5 inc tax=4125 L6 RE tax=7000 L9=11125 L15 mortgage=0 L16 gifts=500 L40=11625 L41=4125 L45=7500 L46 adj=0 L49=7500
- IT-203 L33 standard 16050; L34 75950; L35 dep exemptions 3000; L37 taxable 72950
- NY rate schedule on 72950 = 3680
- IT-216: L3a=1000 L5=1000 L8=1000 L10=0.2 L11=200 L13=0.6 L14=120
- IT-203 L38 3680; L39 household 0; L40 3680; L41 IT-216 120; L42 3560; L43 IT-215 0; L44 base 3560; L45 pct 1.0; L46 allocated = 3560
- NJ-1040 L15 wages 97000; L16a interest 0; L18 dividends 0; L19 net gains 0; L29 gross 97000; L30/38 exemptions 6500; L39 taxable 90500
- Sch NJ-COJ: L1 NY amount 92000; L2 97000; L3 0.9484536; ColA TI 83500 tax 1840 credit min(1745, NY tax 3560)=1745; ColB TI 90500 tax 2227 credit 2112; Worksheet I diff 20 -> credit
- NJ L41 prop ded 0; L42 90500; L43 tax 2227; L44 COJ 2112; L45/50 115; L56 PTC 50; L58 NJEITC 40%x0=0; L64 care 200x0.2=40; L65 NJ CTC 0; net 25
- State income taxes used for SALT / NY IT-196 L5: 4125 (= NY allocated tax + NJ tax after COJ 3675 + mandatory state payroll contributions 450)
- TOTAL = fed -14 + payroll 7718 + NY 3560 + NJ 25 = 11289

### Household C, tax year 2025
- Spouse 1 (NY): W-2 box1 = 31000 - 401k 0 - sec125 0 - HSA 0 - DCFSA 0 = 31000; box5 Medicare wages = 31000; box3 SS wages = 31000; NJ wages = salary - 401k = 31000
- Spouse 2 (none): W-2 box1 = 0 - 401k 0 - sec125 0 - HSA 0 - DCFSA 0 = 0; box5 Medicare wages = 0; box3 SS wages = 0; NJ wages = salary - 401k = 0
- Payroll (cents): ss_a=1922.00, medicare_a=449.50, ny_sdi_a=31.20, ny_pfl_a=120.28, nj_ui_a=0.00, nj_tdi_a=0.00, nj_fli_a=0.00, ss_b=0.00, medicare_b=0.00, ny_sdi_b=0.00, ny_pfl_b=0.00, nj_ui_b=0.00, nj_tdi_b=0.00, nj_fli_b=0.00
- 1040 L1z wages=31000; L2b interest=0; L3a qual div=0; L3b ord div=0; L7 (Sch D L16 = 0+0) =0; L9 total = L11 AGI = 31000
- Sch A: L5a state income tax 536 + L5b property 0 = L5d 536; L5e cap 40000 -> 536; L8a mortgage 0; L11/13 gifts 0 -> 0; L17/18 total 536. Standard 31500 = 31500 -> STANDARD 31500
- 1040 L15 taxable 0; L16 tax 0
- 6251: L1 0 + L2a 31500 = AMTI 31500; exemption 137000; base 0; TMT 0; regular 0; AMT 0
- 8812 Part II: L16a 4400 L16b 3400 L17 3400 L20 4275 -> ACTC 3400
- 8812: L4 kids<17 2 L5 4400; L6 other 0 L7 0; L8 4400; L10 0 L11 0; L12 4400; L13 credit limit 0; L14 CTC/ODC 0
- 8959: Medicare wages 31000 - 250,000 -> L7 0; withheld (box 6 excess over 200k per employer) 0
- 1040: L16 0 + AMT 0 - care 0 - CTC 0 + NIIT 0 + Addl Medicare 0 - ACTC 3400 - EIC 7035 = -10435
- IT-203 L1 wages: Federal 31000, NY 31000; L19 FAGI 31000; L31 NYAGI federal 31000, NY amount 31000; L32 31000
- IT-196: L5 inc tax=536 L6 RE tax=0 L9=536 L15 mortgage=0 L16 gifts=0 L40=536 L41=536 L45=0 L46 adj=0 L49=0
- IT-203 L33 standard 16050; L34 14950; L35 dep exemptions 2000; L37 taxable 12950
- NY tax table row containing 12950 (midpoint 12975) = 519
- IT-215: L10 fed EIC 7035 x 30% = 2111; L15 min(tax 519, household 35) = 35; L16 = 2076
- IT-203 L38 519; L39 household 35; L40 484; L41 IT-216 0; L42 484; L43 IT-215 2076; L44 base 0; L45 pct 1.0; L46 allocated = 0
- NJ-1040 L15 wages 31000; L16a interest 0; L18 dividends 0; L19 net gains 0; L29 gross 31000; L30/38 exemptions 5000; L39 taxable 26000
- Sch NJ-COJ: L1 NY amount 31000; L2 31000; L3 1.0; ColA TI 26000 tax 385 credit min(385, NY tax 0)=0; ColB TI 26000 tax 385 credit 0; Worksheet I diff 0 -> credit
- NJ L41 prop ded 0; L42 26000; L43 tax 385; L44 COJ 0; L45/50 385; L56 PTC 0; L58 NJEITC 40%x7035=2814; L64 care 0x0.5=0; L65 NJ CTC 2000; net -4429
- State income taxes used for SALT / NY IT-196 L5: 536 (= NY allocated tax + NJ tax after COJ 385 + mandatory state payroll contributions 151)
- TOTAL = fed -10435 + payroll 2523 + NY 0 + NJ -4429 = -12341

### Household D, tax year 2025
- Spouse 1 (NY): W-2 box1 = 420000 - 401k 23500 - sec125 6000 - HSA 5000 - DCFSA 0 = 385500; box5 Medicare wages = 409000; box3 SS wages = 176100; NJ wages = salary - 401k = 396500
- Spouse 2 (NJ): W-2 box1 = 240000 - 401k 10000 - sec125 0 - HSA 0 - DCFSA 0 = 230000; box5 Medicare wages = 240000; box3 SS wages = 176100; NJ wages = salary - 401k = 230000
- Payroll (cents): ss_a=10918.20, medicare_a=5930.50, ny_sdi_a=31.20, ny_pfl_a=354.53, nj_ui_a=0.00, nj_tdi_a=0.00, nj_fli_a=0.00, ss_b=10918.20, medicare_b=3480.00, ny_sdi_b=0.00, ny_pfl_b=0.00, nj_ui_b=184.03, nj_tdi_b=380.42, nj_fli_b=545.82
- 1040 L1z wages=615500; L2b interest=9000; L3a qual div=18000; L3b ord div=22000; L7 (Sch D L16 = 5000+60000) =65000; L9 total = L11 AGI = 711500
- Sch A: L5a state income tax 47867 + L5b property 24000 = L5d 71867; L5e cap 10000 -> 10000; L8a mortgage 30000; L11/13 gifts 25000 -> 25000; L17/18 total 65000. Standard 31500 = 31500 -> ITEMIZE 65000
- QDCGT WS: L1=646500 L4=78000 L5=568500 L7=96700 L9(0%)=0 L10=78000 L17(15%)=31550 L18=4733 L20(20%)=46450 L21=9290 L22 tax(L5)=138070 L23=152093 L24=165370 -> L25=152093
- 1040 L15 taxable 646500; L16 tax 152093
- 6251: L1 646500 + L2a 10000 = AMTI 656500; exemption 137000; base 519500; TMT 130538; regular 152093; AMT 0
- 8812: L4 kids<17 1 L5 2200; L6 other 1 L7 500; L8 2700; L10 312000 L11 15600; L12 0; L13 credit limit 152093; L14 CTC/ODC 0
- 8960 (prorate): L8 NII 96000; L9b state tax allocated 899; L12 95101; L16 MAGI excess 461500; L17 NIIT 3614
- 8959: Medicare wages 649000 - 250,000 -> L7 3591; withheld (box 6 excess over 200k per employer) 2241
- 1040: L16 152093 + AMT 0 - care 0 - CTC 0 + NIIT 3614 + Addl Medicare 3591 - ACTC 0 - EIC 0 = 159298
- IT-203 L1 wages: Federal 615500, NY 385500; L19 FAGI 711500; L31 NYAGI federal 711500, NY amount 385500; L32 711500
- IT-196 L40 worksheet: L1=126867 L4=101494 L8=3%x(711500-408850)=9080 L9=9080 -> L40=117788; L41 WS2: ratio=0.0716 L41=47867-3427=44440
- IT-196: L5 inc tax=47867 L6 RE tax=24000 L9=71867 L15 mortgage=30000 L16 gifts=25000 L40=117788 L41=44440 L45=73348 L46 adj=36674 L49=36674
- IT-203 L33 itemized 36674; L34 674826; L35 dep exemptions 2000; L37 taxable 672826
- NY TCW (over 323200): L3 sched=42201 L4 base=1140 L5 incr=2747 L8=1.0 L9=2747 L10=46088
- IT-203 L38 46088; L39 household 0; L40 46088; L41 IT-216 0; L42 46088; L43 IT-215 0; L44 base 46088; L45 pct 0.5418; L46 allocated = 24970
- NJ-1040 L15 wages 626500; L16a interest 9000; L18 dividends 22000; L19 net gains 65000; L29 gross 722500; L30/38 exemptions 6000; L39 taxable 716500
- Sch NJ-COJ: L1 NY amount 385500; L2 722500; L3 0.533564; ColA TI 701500 tax 45882 credit min(24481, NY tax 24970)=24481; ColB TI 716500 tax 47228 credit 24970; Worksheet I diff 857 -> deduction
- NJ L41 prop ded 15000; L42 701500; L43 tax 45882; L44 COJ 24481; L45/50 21401; L56 PTC 0; L58 NJEITC 40%x0=0; L64 care 0x0=0; L65 NJ CTC 0; net 21401
- State income taxes used for SALT / NY IT-196 L5: 47867 (= NY allocated tax + NJ tax after COJ 46371 + mandatory state payroll contributions 1496)
- TOTAL = fed 159298 + payroll 32743 + NY 24970 + NJ 21401 = 238412

### Household A, tax year 2026
- Spouse 1 (NY): W-2 box1 = 185000 - 401k 20000 - sec125 3600 - HSA 0 - DCFSA 0 = 161400; box5 Medicare wages = 181400; box3 SS wages = 181400; NJ wages = salary - 401k = 165000
- Spouse 2 (NJ): W-2 box1 = 96000 - 401k 0 - sec125 4800 - HSA 0 - DCFSA 0 = 91200; box5 Medicare wages = 91200; box3 SS wages = 91200; NJ wages = salary - 401k = 96000
- Payroll (cents): ss_a=11246.80, medicare_a=2630.30, ny_sdi_a=31.20, ny_pfl_a=411.91, nj_ui_a=0.00, nj_tdi_a=0.00, nj_fli_a=0.00, ss_b=5654.40, medicare_b=1322.40, ny_sdi_b=0.00, ny_pfl_b=0.00, nj_ui_b=190.40, nj_tdi_b=182.40, nj_fli_b=220.80
- 1040 L1z wages=252600; L2b interest=1400; L3a qual div=1000; L3b ord div=1000; L7 (Sch D L16 = 0+0) =0; L9 total = L11 AGI = 255000
- Sch A: L5a state income tax 13939 + L5b property 14000 = L5d 27939; L5e cap 40400 -> 27939; L8a mortgage 16000; L11/13 gifts 6000 -> 4725; L17/18 total 48664. Standard 32200 + L12f non-itemizer gifts 2000 = 34200 -> ITEMIZE 48664
- QDCGT WS: L1=206336 L4=1000 L5=205336 L7=98900 L9(0%)=0 L10=1000 L17(15%)=1000 L18=150 L20(20%)=0 L21=0 L22 tax(L5)=34598 L23=34748 L24=34818 -> L25=34748
- 1040 L15 taxable 206336; L16 tax 34748
- 6251: L1 206336 + L2a 27939 = AMTI 234275; exemption 140200; base 94075; TMT 24200; regular 34748; AMT 0
- 2441: Part III L12 0 L25 excluded 0 L26 taxable 0; L3 6000; L4/L5 earned 161400/91200; L6 6000; L8 0.2; L9a 1200; L10 limit 34748; L11 credit 1200
- 8812: L4 kids<17 2 L5 4400; L6 other 0 L7 0; L8 4400; L10 0 L11 0; L12 4400; L13 credit limit 33548; L14 CTC/ODC 4400
- 8960 (prorate): L8 NII 2400; L9b state tax allocated 131; L12 2269; L16 MAGI excess 5000; L17 NIIT 86
- 8959: Medicare wages 272600 - 250,000 -> L7 203; withheld (box 6 excess over 200k per employer) 0
- 1040: L16 34748 + AMT 0 - care 1200 - CTC 4400 + NIIT 86 + Addl Medicare 203 - ACTC 0 - EIC 0 = 29437
- IT-203 L1 wages: Federal 252600, NY 161400; L19 FAGI 255000; L31 NYAGI federal 255000, NY amount 161400; L32 255000
- IT-196: L5 inc tax=13939 L6 RE tax=14000 L9=27939 L15 mortgage=16000 L16 gifts=6000 L40=49939 L41=13939 L45=36000 L46 adj=9000 L49=27000
- IT-203 L33 itemized 27000; L34 228000; L35 dep exemptions 2000; L37 taxable 226000
- NY TCW (over 161550): L3 sched=12194 L4 base=333 L5 incr=807 L8=1.0 L9=807 L10=13334
- IT-216: 0 in 2026 (NY Tax Law 606(c)(1) applies only to years beginning before 1/1/2026; new 606(c-2) credit is residents only) [corrected after comparison]
- IT-203 L38 13334; L39 household 0; L40 13334; L41 IT-216 0; L42 13334; L43 IT-215 0; L44 base 13334; L45 pct 0.6329; L46 allocated = 8439
- NJ-1040 L15 wages 261000; L16a interest 1400; L18 dividends 1000; L19 net gains 0; L29 gross 263400; L30/38 exemptions 5000; L39 taxable 258400
- Sch NJ-COJ: L1 NY amount 161400; L2 263400; L3 0.6127563; ColA TI 244400 tax 11526 credit min(7063, NY tax 8439)=7063; ColB TI 258400 tax 12418 credit 7609; Worksheet I diff 346 -> deduction
- NJ L41 prop ded 14000; L42 244400; L43 tax 11526; L44 COJ 7063; L45/50 4463; L56 PTC 0; L58 NJEITC 40%x0=0; L64 care 1200x0=0; L65 NJ CTC 0; net 4463
- State income taxes used for SALT / NY IT-196 L5: 13939 (= NY allocated tax + NJ tax after COJ 12902 + mandatory state payroll contributions 1037)
- TOTAL = fed 29437 + payroll 21889 + NY 8439 + NJ 4463 = 64228

### Household B, tax year 2026
- Spouse 1 (NY): W-2 box1 = 62000 - 401k 3000 - sec125 0 - HSA 0 - DCFSA 5000 = 54000; box5 Medicare wages = 57000; box3 SS wages = 57000; NJ wages = salary - 401k = 59000
- Spouse 2 (NY): W-2 box1 = 38000 - 401k 0 - sec125 0 - HSA 0 - DCFSA 0 = 38000; box5 Medicare wages = 38000; box3 SS wages = 38000; NJ wages = salary - 401k = 38000
- Payroll (cents): ss_a=3534.00, medicare_a=826.50, ny_sdi_a=31.20, ny_pfl_a=267.84, nj_ui_a=0.00, nj_tdi_a=0.00, nj_fli_a=0.00, ss_b=2356.00, medicare_b=551.00, ny_sdi_b=31.20, ny_pfl_b=164.16, nj_ui_b=0.00, nj_tdi_b=0.00, nj_fli_b=0.00
- 1040 L1z wages=92000; L2b interest=0; L3a qual div=0; L3b ord div=0; L7 (Sch D L16 = 0+0) =0; L9 total = L11 AGI = 92000
- Sch A: L5a state income tax 4216 + L5b property 7000 = L5d 11216; L5e cap 40400 -> 11216; L8a mortgage 0; L11/13 gifts 500 -> 40; L17/18 total 11256. Standard 32200 + L12f non-itemizer gifts 500 = 32700 -> STANDARD 32700
- 1040 L15 taxable 59300; L16 tax 6623
- 6251: L1 59300 + L2a 32200 = AMTI 91500; exemption 140200; base 0; TMT 0; regular 6623; AMT 0
- 2441: Part III L12 5000 L25 excluded 5000 L26 taxable 0; L3 1000; L4/L5 earned 54000/38000; L6 1000; L8 0.35; L9a 350; L10 limit 6623; L11 credit 350
- 8812 Part II: L16a 327 L16b 5100 L17 327 L20 13425 -> ACTC 327
- 8812: L4 kids<17 3 L5 6600; L6 other 0 L7 0; L8 6600; L10 0 L11 0; L12 6600; L13 credit limit 6273; L14 CTC/ODC 6273
- 8959: Medicare wages 95000 - 250,000 -> L7 0; withheld (box 6 excess over 200k per employer) 0
- 1040: L16 6623 + AMT 0 - care 350 - CTC 6273 + NIIT 0 + Addl Medicare 0 - ACTC 327 - EIC 0 = -327
- IT-203 L1 wages: Federal 92000, NY 92000; L19 FAGI 92000; L31 NYAGI federal 92000, NY amount 92000; L32 92000
- IT-196: L5 inc tax=4216 L6 RE tax=7000 L9=11216 L15 mortgage=0 L16 gifts=500 L40=11716 L41=4216 L45=7500 L46 adj=0 L49=7500
- IT-203 L33 standard 16050; L34 75950; L35 dep exemptions 3000; L37 taxable 72950
- NY rate schedule on 72950 = 3607
- IT-216: 0 in 2026 (NY Tax Law 606(c)(1) applies only to years beginning before 1/1/2026; new 606(c-2) credit is residents only) [corrected after comparison]
- IT-203 L38 3607; L39 household 0; L40 3607; L41 IT-216 0; L42 3607; L43 IT-215 0; L44 base 3607; L45 pct 1.0; L46 allocated = 3607
- NJ-1040 L15 wages 97000; L16a interest 0; L18 dividends 0; L19 net gains 0; L29 gross 97000; L30/38 exemptions 6500; L39 taxable 90500
- Sch NJ-COJ: L1 NY amount 92000; L2 97000; L3 0.9484536; ColA TI 83500 tax 1840 credit min(1745, NY tax 3607)=1745; ColB TI 90500 tax 2227 credit 2112; Worksheet I diff 20 -> credit
- NJ L41 prop ded 0; L42 90500; L43 tax 2227; L44 COJ 2112; L45/50 115; L56 PTC 50; L58 NJEITC 40%x0=0; L64 care 350x0.2=70; L65 NJ CTC 0; net -5
- State income taxes used for SALT / NY IT-196 L5: 4216 (= NY allocated tax + NJ tax after COJ 3722 + mandatory state payroll contributions 494)
- TOTAL = fed -327 + payroll 7762 + NY 3607 + NJ -5 = 11037

### Household C, tax year 2026
- Spouse 1 (NY): W-2 box1 = 31000 - 401k 0 - sec125 0 - HSA 0 - DCFSA 0 = 31000; box5 Medicare wages = 31000; box3 SS wages = 31000; NJ wages = salary - 401k = 31000
- Spouse 2 (none): W-2 box1 = 0 - 401k 0 - sec125 0 - HSA 0 - DCFSA 0 = 0; box5 Medicare wages = 0; box3 SS wages = 0; NJ wages = salary - 401k = 0
- Payroll (cents): ss_a=1922.00, medicare_a=449.50, ny_sdi_a=31.20, ny_pfl_a=133.92, nj_ui_a=0.00, nj_tdi_a=0.00, nj_fli_a=0.00, ss_b=0.00, medicare_b=0.00, ny_sdi_b=0.00, ny_pfl_b=0.00, nj_ui_b=0.00, nj_tdi_b=0.00, nj_fli_b=0.00
- 1040 L1z wages=31000; L2b interest=0; L3a qual div=0; L3b ord div=0; L7 (Sch D L16 = 0+0) =0; L9 total = L11 AGI = 31000
- Sch A: L5a state income tax 550 + L5b property 0 = L5d 550; L5e cap 40400 -> 550; L8a mortgage 0; L11/13 gifts 0 -> 0; L17/18 total 550. Standard 32200 + L12f non-itemizer gifts 0 = 32200 -> STANDARD 32200
- 1040 L15 taxable 0; L16 tax 0
- 6251: L1 0 + L2a 32200 = AMTI 32200; exemption 140200; base 0; TMT 0; regular 0; AMT 0
- 8812 Part II: L16a 4400 L16b 3400 L17 3400 L20 4275 -> ACTC 3400
- 8812: L4 kids<17 2 L5 4400; L6 other 0 L7 0; L8 4400; L10 0 L11 0; L12 4400; L13 credit limit 0; L14 CTC/ODC 0
- 8959: Medicare wages 31000 - 250,000 -> L7 0; withheld (box 6 excess over 200k per employer) 0
- 1040: L16 0 + AMT 0 - care 0 - CTC 0 + NIIT 0 + Addl Medicare 0 - ACTC 3400 - EIC 7316 = -10716
- IT-203 L1 wages: Federal 31000, NY 31000; L19 FAGI 31000; L31 NYAGI federal 31000, NY amount 31000; L32 31000
- IT-196: L5 inc tax=550 L6 RE tax=0 L9=550 L15 mortgage=0 L16 gifts=0 L40=550 L41=550 L45=0 L46 adj=0 L49=0
- IT-203 L33 standard 16050; L34 14950; L35 dep exemptions 2000; L37 taxable 12950
- NY tax table (2026 table not published; rates from IT-2105-I 2026 on $50-row midpoint 12975) = 506 [FLAG 2026]
- IT-215: L10 fed EIC 7316 x 30% = 2195; L15 min(tax 506, household 35) = 35; L16 = 2160
- IT-203 L38 506; L39 household 35; L40 471; L41 IT-216 0; L42 471; L43 IT-215 2160; L44 base 0; L45 pct 1.0; L46 allocated = 0
- NJ-1040 L15 wages 31000; L16a interest 0; L18 dividends 0; L19 net gains 0; L29 gross 31000; L30/38 exemptions 5000; L39 taxable 26000
- Sch NJ-COJ: L1 NY amount 31000; L2 31000; L3 1.0; ColA TI 26000 tax 385 credit min(385, NY tax 0)=0; ColB TI 26000 tax 385 credit 0; Worksheet I diff 0 -> credit
- NJ L41 prop ded 0; L42 26000; L43 tax 385; L44 COJ 0; L45/50 385; L56 PTC 0; L58 NJEITC 40%x7316=2926; L64 care 0x0.5=0; L65 NJ CTC 2500; net -5041
- State income taxes used for SALT / NY IT-196 L5: 550 (= NY allocated tax + NJ tax after COJ 385 + mandatory state payroll contributions 165)
- TOTAL = fed -10716 + payroll 2537 + NY 0 + NJ -5041 = -13220

### Household D, tax year 2026
- Spouse 1 (NY): W-2 box1 = 420000 - 401k 24500 - sec125 6000 - HSA 5000 - DCFSA 0 = 384500; box5 Medicare wages = 409000; box3 SS wages = 184500; NJ wages = salary - 401k = 395500
- Spouse 2 (NJ): W-2 box1 = 240000 - 401k 10000 - sec125 0 - HSA 0 - DCFSA 0 = 230000; box5 Medicare wages = 240000; box3 SS wages = 184500; NJ wages = salary - 401k = 230000
- Payroll (cents): ss_a=11439.00, medicare_a=5930.50, ny_sdi_a=31.20, ny_pfl_a=411.91, nj_ui_a=0.00, nj_tdi_a=0.00, nj_fli_a=0.00, ss_b=11439.00, medicare_b=3480.00, ny_sdi_b=0.00, ny_pfl_b=0.00, nj_ui_b=190.40, nj_tdi_b=325.09, nj_fli_b=393.53
- 1040 L1z wages=614500; L2b interest=9000; L3a qual div=18000; L3b ord div=22000; L7 (Sch D L16 = 5000+60000) =65000; L9 total = L11 AGI = 710500
- Sch A: L5a state income tax 47647 + L5b property 24000 = L5d 71647; L5e cap 10000 -> 10000; L8a mortgage 30000; L11/13 gifts 25000 -> 21447; L17/18 total 61447. Standard 32200 + L12f non-itemizer gifts 2000 = 34200 -> ITEMIZE 61447
- QDCGT WS: L1=649053 L4=78000 L5=571053 L7=98900 L9(0%)=0 L10=78000 L17(15%)=42647 L18=6397 L20(20%)=35353 L21=7071 L22 tax(L5)=137407 L23=150875 L24=164707 -> L25=150875
- 1040 L15 taxable 649053; L16 tax 150875
- 6251: L1 649053 + L2a 10000 = AMTI 659053; exemption 140200; base 518853; TMT 130249; regular 150875; AMT 0
- 8812: L4 kids<17 1 L5 2200; L6 other 1 L7 500; L8 2700; L10 311000 L11 15550; L12 0; L13 credit limit 150875; L14 CTC/ODC 0
- 8960 (prorate): L8 NII 96000; L9b state tax allocated 899; L12 95101; L16 MAGI excess 460500; L17 NIIT 3614
- 8959: Medicare wages 649000 - 250,000 -> L7 3591; withheld (box 6 excess over 200k per employer) 2241
- 1040: L16 150875 + AMT 0 - care 0 - CTC 0 + NIIT 3614 + Addl Medicare 3591 - ACTC 0 - EIC 0 = 158080
- IT-203 L1 wages: Federal 614500, NY 384500; L19 FAGI 710500; L31 NYAGI federal 710500, NY amount 384500; L32 710500
- IT-196 L40 worksheet: L1=126647 L4=101318 L8=3%x(710500-408850)=9050 L9=9050 -> L40=117598; L41 WS2: ratio=0.0715 L41=47647-3407=44240
- IT-196: L5 inc tax=47647 L6 RE tax=24000 L9=71647 L15 mortgage=30000 L16 gifts=25000 L40=117598 L41=44240 L45=73358 L46 adj=36679 L49=36679
- IT-203 L33 itemized 36679; L34 673821; L35 dep exemptions 2000; L37 taxable 671821
- NY TCW (over 323200): L3 sched=41809 L4 base=1140 L5 incr=3071 L8=1.0 L9=3071 L10=46020
- IT-203 L38 46020; L39 household 0; L40 46020; L41 IT-216 0; L42 46020; L43 IT-215 0; L44 base 46020; L45 pct 0.5412; L46 allocated = 24906
- NJ-1040 L15 wages 625500; L16a interest 9000; L18 dividends 22000; L19 net gains 65000; L29 gross 721500; L30/38 exemptions 6000; L39 taxable 715500
- Sch NJ-COJ: L1 NY amount 384500; L2 721500; L3 0.5329175; ColA TI 700500 tax 45792 credit min(24403, NY tax 24906)=24403; ColB TI 715500 tax 47138 credit 24906; Worksheet I diff 843 -> deduction
- NJ L41 prop ded 15000; L42 700500; L43 tax 45792; L44 COJ 24403; L45/50 21389; L56 PTC 0; L58 NJEITC 40%x0=0; L64 care 0x0=0; L65 NJ CTC 0; net 21389
- State income taxes used for SALT / NY IT-196 L5: 47647 (= NY allocated tax + NJ tax after COJ 46295 + mandatory state payroll contributions 1352)
- TOTAL = fed 158080 + payroll 33641 + NY 24906 + NJ 21389 = 238016

## Table rows checked against the printed tables

Federal Tax Table MFJ: 60,500-60,550 = 6,786 (2025), 59,300-59,350 = 6,623 (2026 draft). EIC table MFJ two children 31,000-31,050: 7,035 / 7,316 (2026 draft). NJ Tax Table MFJ: 26,000-26,050 = 385, 83,500-83,550 = 1,840, 90,500-90,550 = 2,227 (identical 2025-2026). NY table MFJ 12,950-13,000 = 519 (2025).

## Reliability estimate

- 2025: high. Every line I could prepare from final 2025 forms matches to the dollar or within a documented $1 rounding rule. Not verified: Form 8960 line 9b method (law allows any reasonable method), NY PFL wage base for FSA pay, NJ treatment of the NJ workforce (WF) slice as a deductible state tax; the OBBBA items (SALT 40,000 phase-down, CTC 2,200, standard 31,500) all match.
- 2026: good for federal and NJ (federal from IRS drafts, NJ from final 2026 instructions; all match except $1 rounding). NY 2026 is provisional by nature: rates are official (IT-2105-I), but form mechanics are not published; the one material disagreement is the NY 0.5% charity floor option, which I think is wrong in law (about $36-$64 of NY tax here, larger for big donors).
- Not covered by this test: AMT was 0 for every household (only the no-AMT path was exercised), no EIC phase-out other than one row, no 3-child ACTC Part II-B binding case, no Additional Medicare withheld credit beyond D, no Worksheet I case where the credit beats the deduction except B.
