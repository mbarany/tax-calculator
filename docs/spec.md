# Tax calculator rules (current)

The contract that both implementations must follow exactly: the JavaScript engine (`src/engine.js`, `computeTaxes(input) -> result`) and the Python reference (`tests/reference/ref.py`). Every figure comes from the research files (`research/01` to `research/13`), each with a source and quote; never use a figure from memory. If a needed figure is missing or marked UNVERIFIED in research, stop and report it. Choices and their reasons are logged in `docs/decisions.md`.

## Contents

1. Scope and what is not covered
2. Inputs
3. Validation and clamps
4. Wage definitions
5. General rounding rules
6. Federal rules
7. Payroll rules
8. New York nonresident rules
9. New Jersey resident rules
10. Withholding and balances
11. Outputs
12. Options
13. Invariants
14. Year parameters
15. Files and verification

## 1. Scope and what is not covered

Covered:

- Married filing jointly. Both spouses full-year New Jersey residents and New York nonresidents. Both spouses are assumed age 25 to 64.
- Tax years 2025 and 2026. New York 2026 is computed from enacted law and shown as provisional ("NY 2026 forms not yet published").
- W-2 salary per spouse (each spouse works in NY, works in NJ, or has no job). One employer per spouse.
- Interest, ordinary and qualified dividends, short-term and long-term gains (gains only, never negative).
- Dependents, cash donations to public charities, NJ property tax, mortgage interest, 401(k), section 125 health premiums, health FSA, HSA through payroll, dependent care FSA, childcare costs.
- Payroll taxes. Total tax owed and refund or balance due per jurisdiction.

Not covered (the page lists these in a "Not covered" note):

| Item | Note |
|---|---|
| Filing separately, part-year residents, self-employment, capital losses, tips / overtime / car-loan deductions, Yonkers, multiple employers per spouse, non-cash and donor-advised-fund gifts, donation carryovers, medical deductions, NJ college / 529 deductions, private disability or family-leave plans | |
| Age 65+ rules | spouses assumed 25 to 64 |
| Days-worked-from-home allocation | all wages from a NY employer are NY source |
| HSA employer contributions and contributions made outside payroll | NJ and NY treatment not settled by an official source |
| HSA excess contribution 6% excise | warned, not computed |
| Health FSA employer money, carryovers, forfeited balances | |
| Dependents without valid SSNs | all dependents assumed to have valid SSNs |

## 2. Inputs

Input is one JSON object. Spouses are A (index 0) and B (index 1); the page calls them Spouse 1 and Spouse 2.

| Key | Type | Default when missing | Meaning |
|---|---|---|---|
| `year` | 2025 or 2026 | required | Tax year |
| `spouses[i].workState` | "NY", "NJ", "none" | "none" | Where the spouse works |
| `spouses[i].salary` | number | 0 | Gross annual salary |
| `spouses[i].k401` | number | 0 | Pre-tax traditional 401(k) |
| `spouses[i].healthPremiums` | number | 0 | Pre-tax health premiums (section 125) |
| `spouses[i].healthFsa` | number | 0 | Employee's own salary reduction into a health FSA |
| `spouses[i].hsa` | number | 0 | That spouse's own HSA contributions through payroll (cafeteria plan) |
| `spouses[i].age55` | bool | false | Age 55 or older at year end; counts only when exactly `true` |
| `spouses[i].withheld.fed` / `.ny` / `.nj` | number or null | null | Income tax withheld; null means blank (see section 10) |
| `hsaCoverage` | "family" or "self" | "family" | "family": couple on a family high-deductible plan. "self": each contributing spouse has self-only coverage. Any value other than "self" means "family" |
| `dcfsa.amount` | number | 0 | Dependent care FSA |
| `dcfsa.spouse` | 0 or 1 | 0 | Whose payroll the dependent care FSA runs through |
| `dependents[i].age` | int | | Age at December 31 |
| `dependents[i].student` | bool | false | Full-time student under 22; counts at any age (the page offers it only for college age groups) |
| `childcare` | number | 0 | Childcare expenses paid |
| `interest`, `ordDividends`, `qualDividends`, `stGains`, `ltGains` | number | 0 | Investment income; `qualDividends` is part of `ordDividends` |
| `donations` | number | 0 | Cash donations to public charities |
| `propertyTax` | number | 0 | Property tax paid on the NJ home |
| `mortgageInterest` | number | 0 | Mortgage interest |
| `options` | object | see section 12 | |

Inputs may carry cents.

Dependent age drives these rules:

| Rule | Who counts |
|---|---|
| Federal child tax credit | under 17 |
| Federal other-dependent credit | every other dependent |
| Childcare credits and dependent care qualified expenses | under 13 |
| Federal EIC qualifying child | under 19, or under 24 and `student` |
| NJ child tax credit | 5 or under |
| NJ dependent exemptions | every dependent; the $1,000 dependent-student exemption needs `student` (under 22, full-time, no minimum age, `research/04`) |

## 3. Validation and clamps

Run in this order. Every clamp adds a warning. Only the strings shown in code are fixed by the contract; other warnings must carry the stated content.

| # | Check | Action |
|---|---|---|
| 1 | Any numeric input negative | set to 0, warn |
| 2 | Dependent care FSA above the statutory limit ($5,000 for 2025, $7,500 for 2026) | clamp to the limit, warn |
| 3 | HSA entered for a spouse whose workState is "none" or whose salary is 0 | set that spouse's HSA to 0, warn if it was above 0. Such a spouse uses none of the family limit |
| 4 | HSA legal limit (below) | reduce, warn |
| 5 | workState "none" with a salary | salary treated as 0, warn |
| 6 | Health FSA above `PARAMS[year].healthFsaLimit` | no clamp, amount used as entered; warn `<Spouse tag> health FSA above the <year> plan-year limit of $<limit>; used as entered.` |
| 7 | A spouse's pre-tax amounts exceed salary | reduce in this order until they fit: payroll HSA, health premiums, health FSA, dependent care FSA, 401(k). Warn. Wages are never negative |
| 8 | 401(k) above the legal limit (`research/08`) | warn only |
| 9 | Household clamped health FSA above 0 and household clamped HSA above 0 | warn once, numbers unchanged: `Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions for both spouses; only a limited-purpose FSA allows both.` |
| 10 | `qualDividends` above `ordDividends` | clamp to `ordDividends`, warn |
| 11 | Dependent care FSA above qualified childcare expenses (Form 2441 line 14) | excess treated as forfeited; warn `Dependent care FSA above your childcare costs is treated as forfeited`. With no child under 13, qualified expenses are 0 and the whole FSA is forfeited. The forfeited FSA still reduces box 1 and Social Security / Medicare wages |
| 12 | Donations above 60% of federal AGI | clamp to the limit, warn that carryovers are not modelled |

Both legal-limit clamps (HSA, dependent care FSA) run before the salary clamp. The health FSA limit is per plan year, so it never clamps.

HSA legal limit (`research/12` Table A). For each spouse: c = entered HSA (after check 3), k = min(c, 1,000) if `age55` else 0, b = c - k. The catch-up is usable only by that spouse.

| Coverage | Allowed HSA |
|---|---|
| "self" | min(c, self-only limit + 1,000 if `age55`). One warning per reduced spouse |
| "family" | If b_A + b_B <= family limit, allowed = c. Otherwise the spouse with the smaller b gets b x familyLimit / (b_A + b_B), rounded half-up to the cent; the other spouse gets familyLimit minus that; equal b means familyLimit / 2 each. Allowed = k + share. One warning per household |

Example (2025 family, b = 4,300 and 6,644): shares 3,359.38 and 5,190.62, total 8,550.00. Every HSA warning names the limit and says the excess is not counted, that an excess left in the account is taxable and owes a 6% excise tax (not computed), and that the limit also counts employer contributions, which the calculator does not include.

## 4. Wage definitions

Per spouse, using amounts after all clamps.

| Deduction | Federal income wages (box 1) | Social Security and Medicare wages | NY source wages | NJ wages (NJ-1040 line 15) | State payroll contribution bases |
|---|---|---|---|---|---|
| 401(k) | reduces | does not reduce | reduces | reduces | does not reduce |
| Health premiums (section 125) | reduces | reduces | reduces | does not reduce | does not reduce |
| Health FSA | reduces | reduces | reduces | does not reduce (TB-39(R) example 2) | does not reduce |
| HSA through payroll | reduces | reduces | reduces | does not reduce (`research/12`) | does not reduce |
| Dependent care FSA | reduces | reduces | reduces | does not reduce | does not reduce |

- Box 1 = gross - 401(k) - health premiums - health FSA - HSA - dependent care FSA.
- Social Security, Medicare and Additional Medicare wages = gross - health premiums - health FSA - HSA - dependent care FSA.
- NY source wages = box 1 for a spouse who works in NY, else 0.
- NJ wages = gross - 401(k) (section 125 items stay in, `research/04`, `research/08`).
- State payroll bases (NJ unemployment, workforce, disability, family leave; NY paid family leave) = gross salary (`research/09` item 4). NY disability is the flat weekly cap.
- Form 2441 line 26 taxable dependent care benefits go on Form 1040 line 1e, belong to the dependent care FSA spouse, are in that spouse's federal wages and NY source wages (when that spouse works in NY), and are not Social Security / Medicare wages. With forfeiture (section 3 check 11), line 26 can arise only from the earned-income limit.
- Every definition built on box 1 or line 1z (AGI, EIC, Schedule 8812, Form 2441, IT-216 earned income) uses these reduced amounts.

## 5. General rounding rules

- Follow the actual form flow line by line. Every form line is whole dollars, rounded half-up.
- A line that totals several amounts rounds the raw (cents) total once, never the parts.
- A wage form line is round(raw cents sum of the amounts that belong on it). Never derive one spouse's figure by subtracting from a rounded total.

| Line | Value |
|---|---|
| Form 1040 line 1z (`fed_wages`) | round(raw box 1 of both spouses + Form 2441 line 26) |
| IT-203 line 1, NY column (wage part of `ny_source_income`) | round(raw box 1, plus line 26 if theirs, of the spouses who work in NY) |
| NJ-1040 line 15 | round(raw sum of both spouses' NJ wages) |
| Schedule NJ-COJ line 1 (`nj_income_taxed_by_ny`) | min(IT-203 NY column wage amount, round(raw NJ wages of the spouses who work in NY)) |
| Schedule A line 5a | round(state income tax paid + state payroll contributions) |
| NJ line 19 net gains | round(stGains + ltGains) |
| `investment_income` | round(interest + ordDividends + stGains + ltGains) |
| `gross_income` | round(raw salaries + raw investment inputs) |

## 6. Federal rules

Forms: 1040, Schedules A, 8812, 2441, 8959, 8960, 6251, and the EIC worksheets.

| Topic | Rule |
|---|---|
| Tax computation | Tax Table emulation (midpoint rule, verified row by row) below $100,000 taxable income; rate schedules and worksheets above |
| Qualified Dividends and Capital Gain Tax Worksheet | Keep cents on every line; a line that uses the Tax Table (under $100,000) takes the whole-dollar table value; only line 25 is rounded half-up (`research/07` sec 1) |
| Standard vs itemized | Itemize only when itemized is strictly greater than standard |
| 2026 standard side | Includes the non-itemizer cash donation deduction (up to $2,000) |
| 2026 itemized side | After the 0.5% of AGI charitable floor and the top-bracket reduction (IRS worksheet, 5.4%) |
| Schedule A gifts | Round the donation line to whole dollars first; the 2026 floor worksheet keeps cents and rounds its result half-up |
| SALT (Schedule A line 5) | State income tax paid + employee state payroll contributions (NY disability, NY family leave, NJ unemployment, workforce, disability, family leave) + property tax, subject to the cap and phase-down. State income tax paid = NY withheld + NJ withheld; a jurisdiction whose withholding is blank (both spouses null) uses its computed tax (`ny_tax`, `nj_total_tax`) floored at 0 |
| Federal and state loop | Federal SALT depends on state tax, NY IT-196 depends on state tax paid, and the NJ care credit depends on the federal credit; solve to a fixed point |
| AMT (Form 6251) | Line 2a = Schedule A line 7 before the 2026 limitation; the non-itemizer charity amount is not added back |
| NIIT (Form 8960) | Line 9b, option "prorate": the post-cap deducted state income tax x (net investment income / AGI) (2026 per the worksheet in `research/09`). Option "none": 0 |
| Additional Medicare (Form 8959) | True joint liability; credited against the amount withheld, 0.9% of each spouse's Medicare wages over $200,000 |
| Child tax credit (Schedule 8812) | Child tax credit + other-dependent credit, refundable part (ACTC). Earned income = Form 1040 line 1z |
| Schedule 8812 Part II-B (3+ children) | Additional Medicare component = Form 8959 line 7 (the tax); the subtraction uses Additional Medicare withheld (`research/01` sec 3) |
| Schedule 8812 line 21 | Per spouse, as a W-2 shows them, each rounded half-up to the cent: Social Security tax (6.2% of wages up to the wage base) and Medicare withheld (1.45% of Medicare wages + 0.9% of that spouse's Medicare wages over $200,000). Line 21 = round(the four cent amounts + Form 8959 line 7 - Additional Medicare withheld). No per-spouse whole-dollar rounding |
| EIC | Verified table rule and Worksheet A lookup with the statutory percentages (`research/09`). Couples with no qualifying child can qualify. Earned income = line 1z |
| Form 2441 Part III | Per `research/09` item 10. Lines 18 and 19 use each spouse's box 1 wages (line 26 not yet known). Line 14 = forfeited amount |
| Form 2441 Part II lines 4 and 5 | Each spouse's share of line 1z: box 1 plus line 26 for the FSA spouse |
| Total tax | `fed_total_tax` = regular tax + AMT - nonrefundable credits (floored at 0) + NIIT + Additional Medicare - ACTC - EIC. May be negative |

## 7. Payroll rules

Per spouse; a spouse with workState "none" pays none.

| Tax | Who | Base |
|---|---|---|
| Social Security | NY and NJ workers | 6.2% of Social Security wages up to the wage base |
| Medicare | NY and NJ workers | 1.45% of Medicare wages (Additional Medicare is federal, section 6) |
| NY disability (SDI) | NY worker | flat weekly cap |
| NY paid family leave | NY worker | gross salary |
| NJ unemployment + workforce (reported together) | NJ worker | gross salary |
| NJ disability, NJ family leave | NJ worker | gross salary |

## 8. New York nonresident rules

Forms: IT-203, IT-196, IT-215, IT-216. If neither spouse works in NY, every `ny_` amount is 0 (including withheld and balance) and `ny_itemizes` is false.

| Topic | Rule |
|---|---|
| Base tax | As a full-year resident on total income (federal column), including the recapture worksheets above $107,650 NY AGI. Tax Table emulation below $65,000 taxable income |
| Credits | Applied to the resident-basis tax before the income percentage. `ny_credits` = credits actually used (line 38 minus line 44) |
| IT-215 (NY EIC) | Line 16 floored at 0 |
| Household credit | Full table (`research/09`) |
| IT-216 (childcare) | 2025: available to nonresidents; line 10 and line 13 tables embedded from `tests/oracle-data/it216-2025.json`; earned income = that spouse's IT-203 line 1 share, including line 1e (`research/09` sec 2). 2026: 0 for a full-year nonresident (Tax Law 606(c) ends before 2026 and 606(c-2) is resident-only, `research/08` 1c) |
| IT-196 | Line 5 and line 41 per `research/09` item 7. Line 16 gifts: the full cash donation within NY's limits, with no 0.5% floor (Tax Law 615(a); line 16 copies federal Schedule A line 11, which is before the floor, `research/05`). Only for 2026 with option `ny2026CharityUsesFederalFloor: true` does line 16 apply the federal floor |
| Income percentage | NY source income / federal amount, a fraction rounded to 4 decimals (0.5714 = 57.14%), no cap |
| NY source income | Wages per section 5; investment income is not NY source but raises the base tax and lowers the income percentage |
| `ny_tax` | Base tax after credits x income percentage |
| 2026 | Provisional; the page says "provisional: NY 2026 forms not yet published" |

## 9. New Jersey resident rules

Forms: NJ-1040, Schedule NJ-COJ, Worksheets H and I.

| Topic | Rule |
|---|---|
| Wages | All of a resident's wages wherever earned (section 4) |
| Tax computation | Tax Table emulation below $100,000 taxable income; rate schedule above |
| Tax Table $70,000 to $80,000 | Cells follow the cumulative brackets: 1,295 + 3.5% of the excess over 70,000, that is 3.5% x row midpoint - 1,155 (example: row 70,100 to 70,150 = 1,299), not the printed subtraction of 1,154.50. Other bands unchanged. The whole MFJ column must match the official table (2025: `nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf`; 2026: `nj.gov/treasury/taxation/pdf/current/1040i.pdf`) |
| No-tax threshold | NJ gross income (line 29) of $20,000 or less: line 43 tax = 0 even with positive taxable income (N.J.S.A. 54A:2-4; 20,000 pays 0, 20,001 pays the full table amount). `nj_taxable_income` is still reported as computed (line 42) |
| Credit for tax paid to NY (NJ-COJ) | Line 1 per section 5 (income NY actually taxed, capped at the NJ amount); ratio to 7 decimals; credit = lesser of the limit and NY tax; never more than line 43 (so 0 under the no-tax threshold) |
| Property tax | Worksheet I picks the property tax deduction or the $50 credit (Worksheets H and I per `research/09` item 9). Both require line 29 more than $20,000; otherwise deduction 0, credit 0, `nj_uses_property_deduction` false |
| NJ EITC (line 58) | 40% of the federal EIC, rounded half-up, always |
| NJ child tax credit | Children 5 or under |
| NJ childcare credit | Per research; refundable |
| Refundable credits | NJ EITC, NJ child tax credit and NJ childcare credit apply even under the no-tax threshold and can make `nj_total_tax` negative |
| Downstream | Federal SALT, NY IT-196 state tax amounts and the NIIT allocation use the NJ tax after these rules |

## 10. Withholding and balances

| Case | Rule |
|---|---|
| Both spouses' entries null for a jurisdiction | Assumed: `*_withheld` = max(0, that jurisdiction's tax); for federal max(0, `fed_total_tax` - `fed_addl_medicare_withheld`). So a negative tax shows as a refund. The page labels the balance "assumed" only in this case |
| At least one entry is a number | Nulls count as 0; `*_withheld` = round(sum of both entries) |
| `fed_balance` | `fed_total_tax` - `fed_withheld` - `fed_addl_medicare_withheld` (positive = owed, negative = refund) |
| `ny_balance`, `nj_balance` | that jurisdiction's tax - reported `*_withheld` |

## 11. Outputs

Result: `{ values: {...}, warnings: [strings] }`. The engine also returns `detail` (free-form intermediate form lines for audit); the reference need not. All amounts are whole dollars except `ny_income_pct` and `effective_rate` (fractions, 4 decimals). Booleans are marked.

Federal:

| Key | Meaning |
|---|---|
| `fed_wages` | Form 1040 line 1z (section 5) |
| `fed_agi` | AGI |
| `fed_std_deduction` | Standard deduction; 2026 includes the non-itemizer donation amount |
| `fed_salt_deduction`, `fed_itemized_total` | As Schedule A computes them (itemized after all limits), reported even when the standard deduction is used |
| `fed_charity_deduction` | Donation actually deducted: Schedule A charity line when itemizing, else the 2026 non-itemizer amount, else 0 |
| `fed_itemizes` | bool |
| `fed_taxable_income` | |
| `fed_regular_tax` | Form 1040 line 16 |
| `fed_amt` | |
| `fed_care_credit` | Form 2441 credit |
| `fed_ctc_nonrefundable` | Child tax credit + other-dependent credit actually used |
| `fed_actc`, `fed_eitc`, `fed_niit` | |
| `fed_addl_medicare` | Form 8959 tax |
| `fed_addl_medicare_withheld` | 0.9% of each spouse's Medicare wages over $200,000 |
| `fed_total_tax`, `fed_withheld`, `fed_balance` | Sections 6 and 10 |

Payroll (suffix `_a`, `_b` per spouse): `ss`, `medicare` (1.45% only), `ny_sdi`, `ny_pfl`, `nj_ui` (unemployment + workforce), `nj_tdi`, `nj_fli`. `payroll_total` = sum of all of these (excludes Additional Medicare).

New York: `ny_federal_agi`, `ny_source_income`, `ny_deduction`, `ny_itemizes` (bool), `ny_exemptions`, `ny_taxable_income`, `ny_tax_before_credits` (resident-basis tax including recapture), `ny_credits`, `ny_base_tax`, `ny_income_pct` (4 decimals), `ny_tax`, `ny_withheld`, `ny_balance`.

New Jersey: `nj_gross_income` (line 29), `nj_exemptions`, `nj_property_deduction`, `nj_uses_property_deduction` (bool), `nj_taxable_income` (line 42), `nj_tax_before_credits` (line 43), `nj_coj_credit`, `nj_property_credit`, `nj_ctc`, `nj_eitc`, `nj_care_credit`, `nj_total_tax` (after all credits, may be negative), `nj_withheld`, `nj_balance`.

Income by state and pre-tax amounts:

| Key | Meaning | Rounding |
|---|---|---|
| `fed_wages_a`, `fed_wages_b` | Each spouse's federal wages (box 1, plus line 26 for the FSA spouse) | round(own raw amount); display only |
| `ny_source_wages_a`, `ny_source_wages_b` | Wages NY taxes as NY source; 0 unless that spouse works in NY | round(own raw amount); display only |
| `nj_wages_a`, `nj_wages_b` | Wages as NJ measures them | round(own raw amount); display only |
| `investment_income` | Interest + ordinary dividends + short-term + long-term gains | round(raw sum) |
| `nj_income_taxed_by_ny` | Schedule NJ-COJ line 1 | section 5 |
| `hsa_a`, `hsa_b` | HSA counted after both clamps | half-up; display only |
| `hsa_total` | | round(raw sum) |
| `health_fsa_a`, `health_fsa_b` | Health FSA after the salary clamp | half-up; display only |
| `health_fsa_total` | | round(raw sum) |

Display-only per-spouse keys are never used in a computation and may differ from the form-line totals by $1.

Totals:

| Key | Meaning | Rounding |
|---|---|---|
| `total_tax` | `fed_total_tax` + `payroll_total` + `ny_tax` + `nj_total_tax` | whole dollars |
| `gross_income` | Salaries + all investment income | round(raw sum) |
| `effective_rate` | `total_tax` / `gross_income`; 0 if gross is 0 | fraction, 4 decimals |
| `take_home` | `gross_income` - `total_tax` - all 401(k), health premium, health FSA, HSA and dependent care FSA amounts (after clamps) | whole dollars |
| `donation_savings` | `total_tax` with donations = 0, minus `total_tax`; may be negative (a donation can shrink a credit NJ piggybacks on) | whole dollars |

Page (`tax-calculator.html`): sections Federal income tax, Payroll taxes (per spouse), New York, New Jersey, Totals, Refund / balance due per jurisdiction; the line "Your donations lowered total tax by $X"; the provisional NY 2026 note; the Not covered note; and a "Where your income is taxed" table with rows Spouse 1 salary, Spouse 2 salary, Investment income (tagged with the work state), columns Federal / New York / New Jersey, plus the line "Taxed by both states (New Jersey credits the New York tax on this): $X".

## 12. Options

| Option | Values | Default (missing) | Effect |
|---|---|---|---|
| `ny2026CharityUsesFederalFloor` | true, false | false (the page sends false) | 2026 only: true applies the federal 0.5% floor to NY IT-196 line 16. No effect in 2025 |
| `niitStateTaxAllocation` | "prorate", "none" | "prorate" | Form 8960 line 9b allocation (section 6) |

No other options exist.

## 13. Invariants

- Swapping spouse A and B (all per-spouse inputs including `hsa` and `age55`, and `dcfsa.spouse`) leaves every household-level value identical.
- HSA inputs of 0 for both spouses give the same results as omitting them.
- `ny_source_wages_x` is 0 for a spouse who does not work in NY.
- Withholding "assumed" never produces a positive balance due.

## 14. Year parameters

Every year-specific number lives in `PARAMS[year]` in `src/engine.js` (the reference keeps its own table), each with a comment naming its research file section. Groups:

| Group | Contents |
|---|---|
| `fed` | Brackets, tax computation worksheet, Tax Table limit, standard deduction, child tax credit and ACTC amounts, SALT cap and phase-down, charity percentage limits, 2026 itemized limitation, Form 2441 values, dependent care FSA limit ($5,000 / $7,500), EIC tables, AMT, capital gain worksheet, NIIT and Additional Medicare rates |
| `payroll` | Social Security wage base and rate, Medicare, NY disability and family leave, NJ unemployment, workforce, disability and family leave rates and wage bases |
| `ny` | Rate schedule, Tax Table limit ($65,000), recapture worksheets ($107,650 threshold), standard deduction, NY EIC rate, household credit, IT-216 tables (2025; none for 2026), itemized deduction rules, the floor-option and provisional flags |
| `nj` | Rate schedule, Tax Table limit, personal exemption, property tax maximum, no-tax threshold ($20,000), child tax credit age and tiers, EITC rate (40%), childcare credit tiers, NJ-COJ decimals (7) |
| `limits` | 401(k) elective deferral limit, dependent care FSA limit |
| `hsa` | Self-only 4,300 / 4,400, family 8,550 / 8,750 (2025 / 2026), catch-up 1,000 |
| `healthFsaLimit` | 2025 $3,300 (Rev. Proc. 2024-40 sec. 3.16), 2026 $3,400 (Rev. Proc. 2025-32 sec. 4.15) |

## 15. Files and verification

- `src/engine.js`: pure function, no DOM, loads in Node and the browser.
- `tax-calculator.html`: one self-contained file, engine inlined, no network requests, recalculates on every input change.
- `tests/`: fixed vectors, differential tests, UI checks.
- Verification: the Python reference is written from research only (never reads `engine.js`); differential runs over boundary and random households, disagreements settled against the primary source; fixed vectors (tax table rows, NY worksheets, NJ GIT-3W examples, research worked cases, every NJ MFJ table row); external oracles per `research/06`; +/- $1 pins at every bracket edge, table limit, wage base and phase-out start; headless browser check of the page.
