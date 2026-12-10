# Tax calculator rules (current)

The contract that both implementations must follow exactly: the JavaScript engine (`src/engine.js`, `computeTaxes(input) -> result`) and the Python reference (`tests/reference/ref.py`). Every figure comes from the research files (`research/01` to `research/17`), each with a source and quote; never use a figure from memory. If a needed figure is missing or marked UNVERIFIED in research, stop and report it. Choices and their reasons are logged in `docs/decisions.md`.

How to read the filing status rules:

- Four filing statuses: `joint` (married filing jointly), `single`, `hoh` (head of household), `separate` (married filing separately). "One-person status" means `single` or `hoh`.
- A "return" is one set of federal, New York nonresident (when it exists) and New Jersey resident returns for the people on it. Joint and one-person statuses build one return; separate builds two.
- Every rule stated without a status is the joint rule and applies to every return of every status, unless a status table says otherwise. A status table either says "as joint", reads a parameter whose joint value is the joint rule's value (section 14), or states its own rule.
- Citations: `research/14 S7` means research file 14, source S7. "C1" in file 15 is that file's computed table check.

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

- Filing statuses married filing jointly, single, head of household, married filing separately. Every person is a full-year New Jersey resident and a New York nonresident, age 25 to 64, not claimable as anyone's dependent.
- Married filing separately: the spouses lived together all year in one main home they both maintained (`research/17` scope). So neither spouse is "considered unmarried" (`research/14` S19, S24 7703(b); `research/17` S1, S17). That assumption switches off, on every separate return: head of household, the federal earned income credit and New Jersey's (`research/14` S27 32(d); `research/15` S1 line 58), the federal child and dependent care credit and New Jersey's and New York's IT-216 (`research/14` S12, S25 21(e); `research/15` S1 line 64; `research/16` S6), and the full dependent care FSA exclusion, which drops to the separate-return limit measured against the other spouse's earned income (`research/14` S12 Part III, S25 129). New Jersey's "same main home" halving applies (`research/15` S1 line 40a).
- New Jersey filing status equals the federal status (`research/15` S1, S5). New York filing status equals the federal status: joint = IT-203 status 2, single = 1, separate = 3, head of household = 4 (`research/16` S1 item A, S13 651(b)).
- Tax years 2025 and 2026. New York 2026 is computed from enacted law and shown as provisional ("NY 2026 forms not yet published").
- W-2 salary per spouse (each spouse works in NY, works in NJ, or has no job). One employer per spouse.
- Interest, ordinary and qualified dividends, short-term and long-term gains (gains only, never negative).
- Dependents, cash donations to public charities, NJ property tax, mortgage interest, 401(k), section 125 health premiums, health FSA, HSA through payroll, dependent care FSA, childcare costs.
- Payroll taxes. Total tax owed and refund or balance due per jurisdiction.

Returns built per status:

| Status | Federal | New York IT-203 | New Jersey NJ-1040 | Payroll |
|---|---|---|---|---|
| joint | one, both spouses | one (status 2) if either spouse has workState "NY" | one, both spouses | per spouse |
| single, hoh | one, `spouses[0]` only | one (status 1 or 4) if `spouses[0].workState` is "NY" | one | `spouses[0]` only |
| separate | one per spouse | one per spouse whose workState is "NY" (status 3), whatever that spouse's salary or New York wages, as the joint rule goes by work state; none for the other spouse (`research/16` section 1 "MFS spouse with no NY source income", S13 651(a)(3)) | one per spouse | per spouse |

Order of computation for separate (joint and one-person statuses run the same steps on their one return):

1. `prepare`: sections 2 and 3 (household-level clamps, then allocation to the two returns).
2. Wages and payroll per spouse (sections 4 and 7).
3. Fixed-point loop over both returns together. Each pass: New York returns (both itemizing choices when both spouses have a New York return, section 8), New Jersey returns, federal returns (both deduction choices, section 6). The pass reads the other return's values where a rule couples them (New York household credit, Form 2441 line 19, the two pair choices). Stop when a pass reproduces every form line and both choices of the previous pass, with the same iteration limit as joint. If the last allowed pass (pass N) does not reproduce pass N-1: keep both pair choices exactly as pass N made them, run exactly one more pass (pass N+1) with those choices fixed, report the values of pass N+1 whether or not it reproduces pass N, and add the did-not-converge warning once. The `donation_savings` rerun follows the same rule on its own.
4. Withholding and balances per return (section 10).
5. Household values from the two returns (section 11).
6. `donation_savings`: rerun with `donations` 0 (both returns).

Not covered (the page lists these in a "Not covered" note):

| Item | Note |
|---|---|
| Part-year residents, self-employment, capital losses, tips / overtime / car-loan deductions, multiple employers per spouse, non-cash and donor-advised-fund gifts, donation carryovers, medical deductions, NJ college / 529 deductions, private disability or family-leave plans | |
| Yonkers nonresident earnings tax | planned with the New York City and Yonkers phase (`docs/roadmap.md`) |
| Married filing separately while living apart, legally separated or "considered unmarried" | the separate-return rules assume the couple lived together all year |
| Head of household eligibility test | the page offers a hint; the engine trusts the chosen status |
| Qualifying surviving spouse, being someone else's dependent | not researched (`research/14` open question 5) |
| Civil union, domestic partner and mixed-residency status differences in New Jersey | `research/15` S5 |
| Each spouse owning a different home | separate filers share one main home |
| Age 65+ rules | everyone assumed 25 to 64 |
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
| `filingStatus` | "joint", "single", "hoh", "separate" | "joint" | Filing status. Any other value: "joint", with warning `Unknown filing status "<value>"; married filing jointly used.` |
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
| `dependents[i].claimedBy` | 0 or 1 | see "Default claimant" below | Separate only: whose return claims this dependent |
| `childcare` | number | 0 | Childcare expenses paid |
| `interest`, `ordDividends`, `qualDividends`, `stGains`, `ltGains` | number | 0 | Investment income; `qualDividends` is part of `ordDividends` |
| `donations` | number | 0 | Cash donations to public charities |
| `propertyTax` | number | 0 | Property tax paid on the NJ home |
| `mortgageInterest` | number | 0 | Mortgage interest |
| `allocation.investmentShareA` | number, 0 to 1 | 0.5 | Separate only: Spouse 1's share of each of `interest`, `ordDividends`, `qualDividends`, `stGains`, `ltGains` (one share for all investment income) |
| `allocation.propertyTaxShareA` | number, 0 to 1 | 0.5 | Separate only: Spouse 1's share of `propertyTax` for federal Schedule A and New York IT-196. New Jersey ignores it |
| `allocation.mortgageShareA` | number, 0 to 1 | 0.5 | Separate only: Spouse 1's share of `mortgageInterest` |
| `allocation.donationShareA` | number, 0 to 1 | 0.5 | Separate only: Spouse 1's share of `donations` |
| `allocation.childcareSpouse` | 0 or 1 | see below | Separate only: the return the childcare costs belong to |
| `options` | object | see section 12 | |

Inputs may carry cents. Spouse 2's share of each allocated amount is 1 minus Spouse 1's share.

How each status reads the existing keys:

| Key | joint | single, hoh | separate |
|---|---|---|---|
| `spouses[0]` | Spouse 1 | the filer | Spouse 1, return A |
| `spouses[1]` | Spouse 2 | ignored entirely: treated as absent, never validated, no warning about it | Spouse 2, return B |
| `spouses[i].withheld` | household (section 10) | `spouses[0].withheld` only | each spouse's own, on own return (`research/17` S3) |
| `hsaCoverage` | as above | "self": the filer has self-only coverage; "family": the filer has family coverage (`research/14` Table 11) | as joint (filing separately does not change HSA limits, `research/14` S18, S31) |
| `dcfsa.amount` | as above | the filer's | the `dcfsa.spouse` spouse's |
| `dcfsa.spouse` | as above | treated as 0 whatever it holds, no warning | as joint |
| `dependents` | household | all the filer's | each on the return named by `claimedBy` |
| `childcare` | household | the filer's | on the return named by `allocation.childcareSpouse` |
| `interest`, `ordDividends`, `qualDividends`, `stGains`, `ltGains` | household | the filer's | split by `investmentShareA` |
| `donations` | household | the filer's | split by `donationShareA` |
| `propertyTax` | household | the filer's | federal and New York: split by `propertyTaxShareA`; New Jersey: one half on each return (section 9) |
| `mortgageInterest` | household | the filer's | split by `mortgageShareA` |
| `allocation`, `claimedBy` | ignored | ignored | used |

Default claimant (separate, a dependent whose `claimedBy` is missing): the spouse with the higher preliminary AGI, where preliminary AGI = round(raw box 1 wages after all section 3 clamps + raw allocated investment income), before Form 2441 line 26. Equal: Spouse 1. Basis: the tiebreak the IRS applies when both parents claim a child who lived with both all year (`research/17` S2, S17 152(c)(4)(B)(ii); `research/14` S19). The page sends an explicit `claimedBy` per dependent (section 11 Page).

Default `allocation.childcareSpouse`: the spouse who claims more dependents under 13; equal counts: `dcfsa.spouse`.

Dependent age drives these rules, per return, for the dependents on that return:

| Rule | Who counts |
|---|---|
| Federal child tax credit | under 17 |
| Federal other-dependent credit | every other dependent |
| Childcare credits and dependent care qualified expenses | under 13 |
| Federal EIC qualifying child | under 19, or under 24 and `student` |
| NJ child tax credit | 5 or under |
| NJ dependent exemptions | every dependent; the $1,000 dependent-student exemption needs `student` (under 22, full-time, no minimum age, `research/04`) |

## 3. Validation and clamps

Run in this order. Every clamp adds a warning. Only the strings shown in code are fixed by the contract; other warnings must carry the stated content. Checks that name "both spouses" or "household" run over the people on the household's returns (one person for a one-person status, both spouses for joint and separate).

| # | Check | Action |
|---|---|---|
| 0 | `filingStatus` | Unknown value: "joint" with the warning in section 2. Single, hoh: `spouses[1]` dropped before any other check |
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
| 13 | Separate: allocation shares (check 1 does not apply to them) | missing or not a number: default 0.5, no warning; below 0 or above 1: clamp to 0 or 1, warn `<key> must be between 0 and 1; set to <value>.` |
| 14 | Separate: `claimedBy` | present but not 0 or 1: default claimant, warn `Dependent <i+1> has no valid claimant; claimed by <Spouse tag>.` |
| 15 | Separate: `allocation.childcareSpouse` | present but not 0 or 1: default, no warning |
| 16 | Head of household with an empty `dependents` list | warn `Head of household needs a qualifying person, but no dependents are entered; computed as head of household anyway.` Engine still computes hoh |

Run order: joint and one-person statuses 0 to 12 (16 for hoh). Separate: 0, 1 to 11, 13, 14, 15, Allocation (below), default claimants (section 2), then 12 per return.

Checks by status (joint is the table above):

| # | single, hoh | separate |
|---|---|---|
| 1, 3, 5, 6, 7, 8 | `spouses[0]` only (check 1 also the household keys) | as joint (check 6 is per employee, `research/17` S7) |
| 2 | same clamp, same limit (`research/14` Table 7) | same clamp at $5,000 / $7,500 (the plan limit). The separate-return exclusion limit is applied on Form 2441 Part III, not here (section 6) |
| 4 | one person, see below | as joint (`research/14` S18 "regardless of whether you file jointly or separately", S31) |
| 9 | warn `Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions; only a limited-purpose FSA allows both.` | as joint |
| 10 | as joint | as joint, before allocation |
| 11 | as joint | as joint at household level (household `childcare`; 0 when no dependent under 13 in the household). Then section 6 Form 2441 Part III per return |
| 12 | as joint on the one return | per return: each return's allocated donations against 60% of that return's AGI (`research/14` Table 5 "own AGI", S30 170(b)(1)(G)); the warning names the spouse tag |

Both legal-limit clamps (HSA, dependent care FSA) run before the salary clamp. The health FSA limit is per plan year, so it never clamps. `<Spouse tag>` is "Spouse 1" or "Spouse 2"; one-person statuses use "Spouse 1".

HSA legal limit (`research/12` Table A). For each spouse: c = entered HSA (after check 3), k = min(c, 1,000) if `age55` else 0, b = c - k. The catch-up is usable only by that spouse.

| Coverage | Allowed HSA |
|---|---|
| "self" | min(c, self-only limit + 1,000 if `age55`). One warning per reduced spouse |
| "family" | If b_A + b_B <= family limit, allowed = c. Otherwise the spouse with the smaller b gets b x familyLimit / (b_A + b_B), rounded half-up to the cent; the other spouse gets familyLimit minus that; equal b means familyLimit / 2 each. Allowed = k + share. One warning per household |

Example (2025 family, b = 4,300 and 6,644): shares 3,359.38 and 5,190.62, total 8,550.00. Every HSA warning names the limit and says the excess is not counted, that an excess left in the account is taxable and owes a 6% excise tax (not computed), and that the limit also counts employer contributions, which the calculator does not include.

HSA legal limit, one-person statuses (`research/14` Table 11, S18; `research/12` Table A): c = entered HSA after check 3; limit = self-only limit for "self", family limit for "family"; allowed = min(c, limit + 1,000 if `age55`). One warning when reduced, same content as the other HSA warnings.

Allocation (separate, after check 15, before check 12). For each allocated amount X with Spouse 1 share s: return A raw = X x s, return B raw = X x (1 - s), each rounded half-up to the cent on its own. The two may total one cent more or less than X; this keeps the spouse-swap invariant. `qualDividends` uses the same share as `ordDividends`, so check 10 still holds per return.

## 4. Wage definitions

Per spouse, using amounts after all clamps. The same for every status (`research/14` implementation note 2, `research/15` implementation note 2, `research/16` implementation note 2).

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
- Form 2441 line 26 taxable dependent care benefits go on Form 1040 line 1e, belong to the dependent care FSA spouse (the `dcfsa.spouse` return; for one-person statuses `spouses[0]`), are in that spouse's federal wages and NY source wages (when that spouse works in NY), and are not Social Security / Medicare wages. With forfeiture (section 3 check 11), line 26 can arise only from the earned-income limit, except for separate, where it can also arise from the separate-return exclusion limit or from line 16 being 0 (section 6).
- Every definition built on box 1 or line 1z (AGI, EIC, Schedule 8812, Form 2441, IT-216 earned income) uses these reduced amounts.
- Single, hoh: every per-spouse rule applies to `spouses[0]`; Spouse 2 amounts are 0.
- Separate: each spouse's box 1, Social Security and Medicare wages, NY source wages and NJ wages go on that spouse's own return only (`research/17` S1, S2, answer row 1).

## 5. General rounding rules

- Follow the actual form flow line by line. Every form line is whole dollars, rounded half-up.
- A line that totals several amounts rounds the raw (cents) total once, never the parts.
- A wage form line is round(raw cents sum of the amounts that belong on it). Never derive one spouse's figure by subtracting from a rounded total.
- The rules apply per return. "The people on the return" is both spouses for joint, the filer for a one-person status, one spouse for each separate return. Every allocated "raw" amount is the cent amount from section 3 Allocation.

| Line | Value per return |
|---|---|
| Form 1040 line 1z (`fed_wages`) | round(raw box 1 of the people on the return + Form 2441 line 26 if it is on this return) |
| IT-203 line 1, NY column (wage part of `ny_source_income`) | round(raw box 1, plus line 26 if on this return, of the people on the return who work in NY) |
| NJ-1040 line 15 | round(raw NJ wages of the people on the return) |
| Schedule NJ-COJ line 1 (`nj_income_taxed_by_ny`) | min(this return's IT-203 NY column wage amount, round(raw NJ wages of this return's people who work in NY)) |
| Schedule A line 5a | round(this return's state income tax paid + this return's people's state payroll contributions) |
| Schedule A line 5b (separate) | round(this return's raw property tax share) |
| Schedule A line 8a (separate) | round(this return's raw mortgage interest share) |
| Schedule A line 11 (separate) | round(this return's raw donation share), before the 2026 floor (the gift rule of section 6) |
| NJ line 19 net gains | round(this return's raw stGains + ltGains) |
| NJ line 40a (separate) | round(raw `propertyTax` / 2) on each return |
| `investment_income` | round(this return's raw interest + ordDividends + stGains + ltGains) |
| `gross_income` | round(this return's raw salaries + raw investment inputs) |

## 6. Federal rules

Forms: 1040, Schedules A, 8812, 2441, 8959, 8960, 6251, and the EIC worksheets. Each return runs the full flow below on its own people and amounts (`research/14` implementation notes 1 to 15). Status-dependent amounts are read from `PARAMS[year].fed.byStatus[status]` (section 14); rule differences that are not amounts are boolean flags in the same object, so code compares the status only to decide how many returns to build and whether the pair rule applies.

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
| AMT and the itemized limitation | Flag `PARAMS[year].fed.amtRemovesItemizedLimitation` (true in 2026; false in 2025, where no limitation exists). When true and the return itemizes: R = the itemized limitation reduction on this return (itemized deductions before the limitation minus Schedule A line 18, raw cents, 0 or more); Form 6251 line 3 = -R, so AMT income = line 1 + line 2a - R (then the separate line 4 add-back). Line 2a stays the full Schedule A line 7, so taxes are added back once and R is removed once. Non-itemizers: no adjustment. Basis: IRC 56(b)(1)(E) "Section 68 shall not apply"; the IRS draft 2026 Form 6251 has no line for it and, followed literally, keeps R in AMT income, so the flag is provisional until the final form (`research/25`). Warning, once per return, when the flag is true, the return itemizes, R > 0 and the tentative minimum tax computed WITHOUT the adjustment (line 3 = 0) exceeds the regular tax it is compared with: `AMT left out the itemized deduction limitation of $<R rounded>, as the law says; the IRS draft 2026 Form 6251 has no line for this and would give a higher tax.` Applies to every filing status, joint included. |
| NIIT (Form 8960) | Line 9b, option "prorate": the post-cap deducted state income tax x (net investment income / AGI) (2026 per the worksheet in `research/09`). Option "none": 0 |
| Additional Medicare (Form 8959) | True joint liability; credited against the amount withheld, 0.9% of each spouse's Medicare wages over $200,000 |
| Child tax credit (Schedule 8812) | Child tax credit + other-dependent credit, refundable part (ACTC). Earned income = Form 1040 line 1z |
| Schedule 8812 Part II-B (3+ children) | Additional Medicare component = Form 8959 line 7 (the tax); the subtraction uses Additional Medicare withheld (`research/01` sec 3) |
| Schedule 8812 line 21 | Per spouse, as a W-2 shows them, each rounded half-up to the cent: Social Security tax (6.2% of wages up to the wage base) and Medicare withheld (1.45% of Medicare wages + 0.9% of that spouse's Medicare wages over $200,000). Line 21 = round(the four cent amounts + Form 8959 line 7 - Additional Medicare withheld). No per-spouse whole-dollar rounding |
| EIC | Verified table rule and Worksheet A lookup with the statutory percentages (`research/09`). Couples with no qualifying child can qualify. Earned income = line 1z |
| Form 2441 Part III | Per `research/09` item 10. Lines 18 and 19 use each spouse's box 1 wages (line 26 not yet known). Line 14 = forfeited amount |
| Form 2441 Part II lines 4 and 5 | Each spouse's share of line 1z: box 1 plus line 26 for the FSA spouse |
| Total tax | `fed_total_tax` = regular tax + AMT - nonrefundable credits (floored at 0) + NIIT + Additional Medicare - ACTC - EIC. May be negative |

By status (the table above is the joint rule):

| Topic | single | hoh | separate | Source |
|---|---|---|---|---|
| Tax computation | Same method as joint: Tax Table emulation below $100,000 (rows 0-5, 5-15, 15-25, $25 rows to 3,000, $50 rows to 100,000; round half up of the status schedule at the row midpoint), Tax Computation Worksheet section A at $100,000 and above | same, section D | same, section C | `research/14` S4, S8, Table 2 (all 2,062 rows x 4 columns verified) |
| Rate schedule | Single (Table 3) | Head of household (Table 2) | Married filing separately (Table 4) | `research/14` S1, S2, Table 1 |
| Qualified Dividends and Capital Gain Tax Worksheet | line 6, line 13 by status; same cents rule as joint; lines 22 and 24 use the status Tax Table column or TCW section | same | same | `research/14` S4, S7, Table 4 |
| Standard deduction | status amount | status amount (may take it whatever a spouse does) | status amount when both spouses take it; 0 when both itemize (pair rule below) | `research/14` S2, S4 line 12b, S19, S29 63(c)(6), Table 3 |
| Standard vs itemized | Itemize only when itemized is strictly greater (joint rule) | same | Pair rule below | `research/14` S21; `research/17` row 7 |
| 2026 non-itemizer cash gift deduction (line 12f) | min(cash gifts, $1,000) | same | min(own allocated gifts, $1,000), only in the both-standard case | `research/14` S3 sec 70424, S7, S30 170(p), Table 5; `research/14` open question 1 is settled by the pair rule |
| SALT (Schedule A line 5) | The joint worksheet with the full status cap, threshold and floor | same | Line 5d = this return's line 5a + 5b. Worksheet: L1 = status cap (40,000 / 40,400); L6 = max(0, AGI - status threshold (250,000 / 252,500)); L7 = 30% x L6 in cents; L8 = L1 - L7; L9 = max(L8, 10,000); line 5e = min(L9 / 2, 5d), keeping cents through L9 and rounding half-up once on line 5e. When 5d is at most 5,000 the result is 5d (the worksheet gives the same) | `research/14` S9, S10 (2026 IRS draft), S30 164(b)(6)-(7), worked examples 3 to 5 |
| State income tax paid (SALT input) | NY withheld + NJ withheld of the filer; a blank (null) jurisdiction uses its computed tax floored at 0 (joint rule on one person) | same | this spouse's own NY and NJ withholding, a blank one replaced by this spouse's own computed `ny_tax` / `nj_total_tax` floored at 0 | `research/14` S21 Table 1, `research/17` S1 Table 1 "state income tax you alone paid" |
| Mortgage interest | the input | same | this return's share | `research/17` S1 Table 1, S6. Debt limit ($375,000 separate) not tested: no loan balance input (`research/14` Table 5, `research/17` open question 2) |
| Schedule A gifts | 60% of own AGI; 2026 0.5% floor of own AGI | same | same on own share and own AGI | `research/14` Table 5, S10 |
| 2026 itemized limitation (line 18) | start 640,600 | 640,600 | 384,350 | `research/14` S10 (IRS draft), S3, worked example 7 |
| AMT (Form 6251) | Line 2a as joint. Exemption, phase-out start, 28% threshold and subtraction by status; Part III lines 19 and 25 by status (QDCG table) | same values as single except Part III lines 19 and 25, which use the head of household amounts | as single with separate values; plus the line 4 add-back below | `research/14` S1, S2, S14, S15 (2026 IRS draft), S28, Table 9 |
| AMT line 4 add-back (separate only) | n/a | n/a | If line 4 before the add-back exceeds the zero point (900,350 / 640,200): add min(phase-out rate x (line 4 - zero point), status exemption); line 4 = round half-up of the total. Rate is 25% (2025) and 50% (2026). The 2026 rate comes from the draft Form 6251 instructions line 4 ("include 50% of the excess ... $10,000 is 50% of $20,000"), which control here: 55(d)(2) still prints "25 percent" and 55(d)(4)(A)(ii)(IV) substitutes 50 for 25 without saying whether that reaches the add-back | `research/14` S14 line 4, S15 line 4, S28 55(d)(2), (d)(4), worked example 8 |
| NIIT (Form 8960) | line 14 threshold 200,000; line 9b as joint on this return; in 2026 the Lines 9 and 10 Section 68 Limitation Worksheet uses this return's own Schedule A line 18 reduction, so its threshold is the status limitation start (640,600), never the joint 768,700 quoted in `research/09` section 8 | 200,000; Section 68 start 640,600 | 125,000; Section 68 start 384,350 | `research/14` S17, S32 1411(b), S10 line 18, Table 10; `research/09` section 8 |
| Additional Medicare (Form 8959) | Liability = 0.9% x max(0, Medicare wages on the return - status threshold); withheld = 0.9% of the filer's Medicare wages over 200,000 (as joint) | same | threshold 125,000 on own Medicare wages; withheld 0.9% of own Medicare wages over 200,000 | `research/14` S16, S32 3101(b)(2), 3102(f), Table 10, worked example 10 |
| Child tax credit (Schedule 8812) | line 9 = 200,000; counts dependents on this return | same | same, own claimed dependents | `research/14` S11, S26, Table 6 |
| Schedule 8812 Part II-B and line 21 | joint rule on the one person | same | joint rule on the one spouse: that spouse's two cent amounts + that return's Form 8959 line 7 - that spouse's Additional Medicare withheld | `research/14` implementation note 13 |
| EIC | Allowed. Non-joint parameters (phase-out start and end); same table rule and Worksheet A rule as joint; earned income = this return's line 1z; investment income limit unchanged, on this return's investment income | same | 0 (lived together; `research/14` S27 32(d), S4 line 27a; `research/17` row 10). `fed_eitc` = 0 | `research/14` S1, S2, S22, Table 8 |
| Form 2441 Part I and II (credit) | Allowed. Line 5 = line 4 (own earned income); line 8: 2025 one table; 2026 non-joint column (50 - min(15, ceil(max(0, AGI - 15,000) / 2,000)) - ceil(max(0, AGI - 75,000) / 2,000), floor 20) | same | Not allowed: credit 0 on both returns | `research/14` S12, S13 (2026 IRS draft), S3 sec 70405, Table 7, worked example 12 |
| Form 2441 Part III (dependent care FSA) | Lines 18 and 19 = the filer's box 1 wages; line 21 = 5,000 / 7,500 | same | Runs on the `dcfsa.spouse` return only. Line 18 = that spouse's box 1 wages; line 19 = the other spouse's box 1 wages; line 21 = 2,500 / 3,750; line 16 qualified expenses = household `childcare` when this return is `allocation.childcareSpouse` and claims at least one dependent under 13, else 0 (then the exclusion is lost and the whole FSA becomes that spouse's taxable wages on line 26; it is not treated as forfeited). Line 14 (forfeited) = section 3 check 11 amount | `research/14` S12, S13, S25 129, Table 7; `research/17` S2 Examples 6 and 7, S9 |
| Federal and state loop | One return, as joint | same | Both returns in one loop (section 1 order of computation) | |
| Total tax | joint formula on the return | same | joint formula on each return | `research/14` implementation note 15 |

The 2026 amounts marked "IRS draft" above (and in section 14.1) come only from IRS draft forms. They are used because each matches the enacted statute or the final revenue procedure by arithmetic; they are marked provisional in `docs/sources.md` (ids ending in `D`) and must be rechecked when the final forms are published.

Separate pair rule (federal). For each pass, compute both returns twice: (a) both take the standard deduction (and the 2026 line 12f amount), (b) both itemize (each return's standard deduction 0, Schedule A even when smaller). Choose the case with the lower `fed_total_tax` of return A + `fed_total_tax` of return B. Equal: (a), both standard. Both returns always use the same case (`research/14` S19, S21, S29 63(c)(6); `research/17` row 7). The federal choice changes no state amount in this scope (New Jersey and New York credits that copy federal credits are 0 for separate filers), so comparing federal tax alone is complete.

Warnings (separate):

- Dependent care FSA above the separate-return exclusion: `Dependent care FSA above $<limit> is taxable when filing separately; the excess is added to <Spouse tag>'s wages.` (`research/17` answer item 3)
- `dcfsa.amount` above 0 and the FSA spouse claims no dependent under 13: `<Spouse tag> claims no child under 13, so the dependent care FSA is taxable on <Spouse tag>'s separate return.` (`research/17` S2 Example 7)
- At least one dependent entered or `childcare` above 0: `Filing separately while living together: no earned income credit, no child and dependent care credit, and no New Jersey child tax credit.` (once)
- A return's Form 8959 line 7 above its Additional Medicare withheld: `<Spouse tag> owes Additional Medicare Tax that the employer did not withhold (separate-return threshold $125,000).` (`research/14` S16 example 4)

## 7. Payroll rules

Per spouse; a spouse with workState "none" pays none. Payroll taxes are per employee and never depend on filing status (`research/17` section 1 and open question 5). One-person statuses: `spouses[0]` only; Spouse 2 payroll is 0. The only status-dependent payroll-adjacent item is Additional Medicare, which is federal (section 6).

| Tax | Who | Base |
|---|---|---|
| Social Security | NY and NJ workers | 6.2% of Social Security wages up to the wage base |
| Medicare | NY and NJ workers | 1.45% of Medicare wages (Additional Medicare is federal, section 6) |
| NY disability (SDI) | NY worker | flat weekly cap |
| NY paid family leave | NY worker | gross salary |
| NJ unemployment + workforce (reported together) | NJ worker | gross salary |
| NJ disability, NJ family leave | NJ worker | gross salary |

## 8. New York nonresident rules

Forms: IT-203, IT-196, IT-215, IT-216. Each New York return (section 1 table) runs the full flow below on its own people and amounts: Federal amount column = that return's federal figures, New York column = that return's NY source wages (`research/16` S1 p.8, implementation note 2). If no person on a return works in NY, that return has no New York return: every `ny_` amount of it is 0 (including withheld and balance) and its `ny_itemizes` is false. Status amounts come from `PARAMS[year].ny.byStatus[status]`. A New York return whose federal amount or New York source income is 0 or less reports `ny_federal_agi` and `ny_source_income` and 0 on every other `ny_` line (deduction, exemptions, taxable income, tax before credits, credits, base tax, income percentage, tax); on a separate return its `ny_itemizes` equals the pair choice when both spouses have work state "NY" and is false otherwise, and it adds 0 tax to both cases of the pair computation.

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

By status (the table above is the joint rule):

| Topic | single (status 1) | hoh (status 4) | separate (status 3) | Source |
|---|---|---|---|---|
| Method choice | as joint: NYAGI at most 107,650 and taxable income under 65,000: Tax Table emulation; NYAGI at most 107,650 and taxable income 65,000 or more: status schedule; NYAGI over 107,650: status worksheets | same | same | `research/16` S1 p.39, section 2.1 |
| Tax Table emulation | Single and separate share one column. Bands: 0-13, 13-25, 25-50, 50-100, then 50 wide to 65,000; tax at the band midpoint from the status schedule using the published whole-dollar bases (340, 484, 600, 4,271 in 2025), round half up | own column, published bases (512, 730, 901, 5,672 in 2025) | as single | `research/16` S3 (all 1,302 rows: 0 mismatches with published bases). 2026: the same method with the 2026 published schedule bases; the 2026 tables are not published yet |
| Rate schedule (65,000 and over) | single/separate schedule, published bases, round half up | head of household schedule | as single | `research/16` S1 p.40, S8 p.10, S9, section 2.2 |
| Worksheets (NYAGI over 107,650) | first worksheet (WS7) when taxable income at most 215,400: L3 = TI x flat rate; NYAGI 157,650 or more: line 38 = round(L3); else L4 = schedule(TI) in cents, L5 = L3 - L4, L7 = round4((NYAGI - 107,650) / 50,000), line 38 = round(L4 + L5 x L7). Recapture worksheets (WS8 to WS10): line 38 = round(schedule(TI) + RB + IB x round4(min(NYAGI - start, 50,000) / 50,000)), rows by taxable income band. NYAGI over 25,000,000: round(TI x 10.9%) | same with WS12 to WS16 (first worksheet when TI at most 269,300) | as single (WS7 to WS11) | `research/16` S1 pp.43-46, S8, S12 (d-4), (d-5), section 2.3, worked numbers. The 2026 first worksheet uses the published flat rate 5.90% (IT-2105-I 2026), not the statute's whole-dollar incremental benefit, as the joint 2026 worksheet does (5.40%) |
| Standard deduction | 8,000 | 11,200 | 8,000 | `research/16` S1 p.19, S8 p.2 |
| Standard vs itemized (line 33) | larger of the two (joint rule) | same | Pair rule below when both spouses have a New York return; a spouse whose partner has no New York return takes the larger of the two (the both-or-neither rule binds only spouses "both of whom are required to file") | `research/16` S1 p.19, S4 p.1, S15 615(b)(1) |
| IT-196 inputs | the filer's | same | this return's state income tax paid (section 6 row), property tax share, mortgage share, donation share; no SALT cap (as joint) | `research/16` S4 Table 1, p.2; `research/17` S23 |
| IT-196 line 40 limit starts (federal AGI over) | 340,700 | 374,800 | 204,400 | `research/16` S4 p.18. 2026: the 2025 values, as for joint, until the 2026 IT-196 instructions are published |
| IT-196 line 41 worksheet 2 threshold | same as line 40 | same | same | `research/16` S4 p.19 |
| IT-196 line 46 worksheet 3 line 2 | 100,000 | 150,000 | 100,000 | `research/16` S4 p.20, S15 615(f)(1) |
| IT-196 line 46 worksheet 4, line 47 | as joint | as joint | as joint | `research/16` S4, S15 |
| Dependent exemption | 1,000 per dependent on this return | same | same, own claimed dependents | `research/16` S1 p.19, S17 616 |
| Household credit (line 39) | Table 1, income = this return's federal AGI (IT-203 line 19 Federal column); no credit over 28,000 | Table 2 (the joint table), household size = dependents + 1 | Table 3, income = Spouse 1 federal AGI + Spouse 2 federal AGI (both returns, whether or not the other spouse files a New York return), household size = dependents on both returns + 2; each New York return gets the Table 3 amount, except a New York return whose federal amount or New York source income is 0 or less, which reports 0 like every other line of it (section 8 introduction; tax effect 0, `research/24` row 2) | `research/16` S1 p.20 (page image), notes 1 to 4, S16 606(b), section 4; `research/17` answer item 2 |
| Household credit cap | not more than line 38 (joint rule) | same | same, per return | `research/16` S16 606(b)(1) |
| IT-216 (2025) | as joint, except line 7 = the filer's own earned income (line 6 again); Worksheet 1 maximum 5,000 | same | 0 (not "considered unmarried") | `research/16` S6, section 5 |
| IT-216 (2026) | 0 (full-year nonresident; joint rule) | 0 | 0 | `research/16` S10, S16 |
| IT-215 | 30% x this return's federal EIC, minus min(household credit, Worksheet B line 5); floor 0 (joint rule) | same | federal EIC is 0, so 0 | `research/16` S5, S16 606(d) |
| Income percentage | this return's line 31 NY / Federal, 4 decimals, no cap | same | same, own return | `research/16` S1 p.21, section 6 |
| 2026 provisional note | as joint | same | same | |

Separate pair rule (New York), only when both spouses have a New York return: each pass computes both New York returns twice, (a) both standard (8,000 each), (b) both itemize (IT-196 line 49 each, even when smaller). Choose the case with the lower `ny_tax` of return A + `ny_tax` of return B. Equal: (a). Independent of the federal choice and of New Jersey (`research/16` S1 p.19 line 33 "greater tax benefit", S4 line 49; `research/17` row 7).

## 9. New Jersey resident rules

Forms: NJ-1040, Schedule NJ-COJ, Worksheets H and I. Each return runs the full flow below on its own people and amounts. Status amounts come from `PARAMS[year].nj.byStatus[status]`.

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

By status (the table above is the joint rule):

| Topic | single | hoh | separate | Source |
|---|---|---|---|---|
| Wages, interest, dividends, gains | the filer's (no status rule) | same | own wages and own allocated investment income | `research/15` section 8 |
| Tax Table column | "1 or 3": round half up of Table A at the row midpoint (row start + 25; first row 25), no 70,000-80,000 correction | "2, 4, or 5": exactly the joint rule including the 70,000-80,000 correction | "1 or 3", as single | `research/15` S1 p.54, C1 (all 2,000 rows, both years) |
| Rate schedule (100,000 and over) | Table A | Table B (joint) | Table A | `research/15` S1 p.63, S13 54A:2-1 |
| No-tax threshold (line 29 at or below: line 43 = 0) | 10,000 | 20,000 | 10,000 | `research/15` S13 54A:2-4 a., b., c., S7, test cases 3 to 6 |
| Exemptions (line 13) | 1,000 + 1,500 per dependent + 1,000 per dependent student (joint rule without the spouse 1,000) | same | same, own claimed dependents; no spouse exemption | `research/15` S1 lines 6 to 12, S16, section 4 |
| Property tax eligibility | line 29 more than 10,000 | more than 20,000 | more than 10,000 | `research/15` S1 p.25, S8, section 5 |
| Line 40a | `propertyTax` | same | round(raw `propertyTax` / 2) on each return, whoever paid (`allocation.propertyTaxShareA` is ignored). The half, the 7,500 cap and the 25 compare amount apply because the spouses "maintained the same main home" (booklet line 40a, line 41, Worksheets H and I), which section 1 assumes; spouses living apart are not covered | `research/15` S1 p.26, S14 54A:3A-17 d., open question 1; `research/17` answer item 1 |
| Deduction cap (Worksheet H line 2) | 15,000 | 15,000 | 7,500 | `research/15` S1 p.28, p.29 |
| Credit (line 56) and compare amount (Worksheet H line 8, Worksheet I line 5) | 50 | 50 | 25 | `research/15` S1 pp.29, 34, 41, S15 54A:3A-20 b., test cases 7 to 9 |
| Deduction or credit choice | Worksheet H / I exactly as joint: deduction when it lowers line 43 minus line 44 by at least the compare amount; the compare looks only at line 43 and line 44, not at the NJ child tax credit or care credit that depend on line 42 | same | same | `research/15` S1 pp.29, 34; `research/22` household 2 |
| NJ-COJ | as joint on this return; line 7 uses this return's column | same | own return: line 1 per section 5, line 2 = own line 29, credit not above own `ny_tax`; a spouse with no New York return gets 0 | `research/15` S1 pp.33-34, S4, implementation note 8; `research/17` section 7 |
| NJ EITC (line 58) | 40% of this return's federal EIC, rounded half-up | same | federal EIC is 0, so 0 | `research/15` S1 line 58, S17 |
| NJ child tax credit (line 65) | joint rule (taxable income at most 80,000, children 5 or under on this return, year tiers) | same | 0 | `research/15` S1 line 65, S9, S11 |
| NJ childcare credit (line 64) | joint rule on this return's federal Form 2441 credit and line 42 | same | federal credit is 0, so 0 | `research/15` S1 line 64, S10, S12 |
| Refundable credits under the no-tax threshold | as joint | same | as joint | |
| Downstream | as joint, per return | same | each return feeds its own federal SALT and its own IT-196 | |

## 10. Withholding and balances

Applied per return to the people on it.

| Case | joint | single, hoh | separate |
|---|---|---|---|
| The return's entries null for a jurisdiction | both spouses' entries null: assumed, `*_withheld` = max(0, that jurisdiction's tax); for federal max(0, `fed_total_tax` - `fed_addl_medicare_withheld`). So a negative tax shows as a refund. The page labels the balance "assumed" only in this case | the filer's entry null: the same assumption on the return | that spouse's entry null: the same assumption on that spouse's return |
| An entry is a number | nulls count as 0; `*_withheld` = round(sum of both entries) | round(entry) | round(that spouse's entry) |
| No New York return | `ny_withheld` and `ny_balance` 0 | same | same, per return |
| `fed_balance` | `fed_total_tax` - `fed_withheld` - `fed_addl_medicare_withheld` (positive = owed, negative = refund) | same, per return | same, per return |
| `ny_balance`, `nj_balance` | that jurisdiction's tax - reported `*_withheld` | same, per return | same, per return |

The page labels a separate household balance "assumed" when it is assumed on either return. For separate the page sends each spouse's own withholding (for joint it puts household totals on `spouses[0]`).

## 11. Outputs

Result: `{ filingStatus, values: {...}, warnings: [strings], detail }`, plus `returns` for separate. `filingStatus` is the status used after section 3 check 0. The engine's `detail` holds free-form intermediate form lines for audit; the reference need not return it, except `detail.pairChoice` for separate (below). All amounts are whole dollars except `ny_income_pct` and `effective_rate` (fractions, 4 decimals). Booleans are marked.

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

One-person statuses: `values` has every key above with the same meaning for one person. Every `_b` key (`ss_b`, `medicare_b`, `ny_sdi_b`, `ny_pfl_b`, `nj_ui_b`, `nj_tdi_b`, `nj_fli_b`, `fed_wages_b`, `ny_source_wages_b`, `nj_wages_b`, `hsa_b`, `health_fsa_b`) is 0.

Separate:

- `returns`: array of two objects, `returns[0]` for Spouse 1 and `returns[1]` for Spouse 2. Each is `{ spouse: 0 or 1, values: {...} }` where `values` has every key of a one-person result for that spouse's returns. Per-spouse keys keep the household suffix: in `returns[0].values` the `_a` keys hold Spouse 1's amounts and every `_b` key is 0; in `returns[1].values` the reverse. `payroll_total`, `total_tax`, `gross_income`, `take_home`, `effective_rate`, `donation_savings` are that return's (section 5 rounding; `donation_savings` from the same household rerun, per return).
- `values` (household):

| Keys | Household value |
|---|---|
| Every whole-dollar amount key not listed below (all `fed_`, `ny_`, `nj_` amounts, payroll keys, `nj_income_taxed_by_ny`, `investment_income`, `hsa_total`, `health_fsa_total`, per-spouse display keys) | returns[0] + returns[1] |
| `gross_income` | round(raw salaries + raw investment inputs), the joint formula, so it equals the joint value for the same input |
| `total_tax` | `fed_total_tax` + `payroll_total` + `ny_tax` + `nj_total_tax` of the household values |
| `take_home`, `effective_rate`, `donation_savings` | the joint formulas on the household values (`donation_savings` = household `total_tax` with donations 0 minus household `total_tax`) |
| `fed_itemizes` | same on both returns (pair rule), that value |
| `ny_itemizes`, `nj_uses_property_deduction` | true if true on either return |
| `ny_income_pct` | null (the percentage belongs to one return; it is shown per return) |

- `warnings`: one list for the household; each string once.
- `detail`: the parts for each return under `detail.returns[0]`, `detail.returns[1]`, plus `detail.pairChoice: { federal: "standard" or "itemize", ny: "standard", "itemize" or null }` and `iterations`.

Page (`tax-calculator.html`): sections Federal income tax, Payroll taxes (per spouse), New York, New Jersey, Totals, Refund / balance due per jurisdiction; the line "Your donations lowered total tax by $X"; the provisional NY 2026 note; the Not covered note; and a "Where your income is taxed" table with rows Spouse 1 salary, Spouse 2 salary, Investment income (tagged with the work state), columns Federal / New York / New Jersey, plus the line "Taxed by both states (New Jersey credits the New York tax on this): $X".

Page by status:

- A first question "How do you file?" with the four statuses. One-person statuses hide Spouse 2 fields and the Spouse 2 rows of "Where your income is taxed". The head of household hint text is in `research/14` implementation notes ("Head of household hint and questions").
- Separate shows two columns, the allocation inputs (one investment share, and property tax, mortgage and donation shares, each half by default, with a note that the official rule is "what you alone paid" and that New Jersey property tax is always half each), per-spouse withholding, and the comparison "Filing jointly or separately: which costs less", made by calling `computeTaxes` twice with the same input and `filingStatus` "joint" and "separate" and comparing household `total_tax` (payroll is identical in both).
- Who claims each dependent (separate): the page tries every split of the dependents between the two spouses, sending an explicit `claimedBy` per dependent, and shows the cheapest; the engine called on its own uses the default claimant (section 2).
- Each new warning needs a `WARNING_REWRITES` and a `WARNING_KINDS` entry.

## 12. Options

| Option | Values | Default (missing) | Effect |
|---|---|---|---|
| `ny2026CharityUsesFederalFloor` | true, false | false (the page sends false) | 2026 only: true applies the federal 0.5% floor to NY IT-196 line 16. No effect in 2025 |
| `niitStateTaxAllocation` | "prorate", "none" | "prorate" | Form 8960 line 9b allocation (section 6) |

No other options exist. Both apply to every return of every status (`niitStateTaxAllocation` per return's Form 8960; `ny2026CharityUsesFederalFloor` per return's IT-196 line 16, using that return's federal floor).

## 13. Invariants

These hold per return, except the joint spouse swap, which applies to joint only (for one-person statuses a swap changes the filer; separate has its own, below).

- Joint spouse swap: swapping spouse A and B (all per-spouse inputs including `hsa` and `age55`, and `dcfsa.spouse`) leaves every household-level value identical.
- HSA inputs of 0 for both spouses give the same results as omitting them.
- `ny_source_wages_x` is 0 for a spouse who does not work in NY.
- Withholding "assumed" never produces a positive balance due.

Filing status invariants:

1. Joint stays joint: for every input without `filingStatus` or with "joint", `values` and `warnings` are the joint results of this spec; every joint generated household and vector recorded before filing statuses were added gives the same result. `filingStatus: "joint"` and a missing key give identical results.
2. One-person ignores Spouse 2: any `spouses[1]` content (including invalid numbers), `dcfsa.spouse`, `allocation` and `claimedBy` leave a single or hoh result unchanged.
3. Separate swap symmetry: swapping `spouses[0]` and `spouses[1]`, replacing every share s with 1 - s, flipping every `claimedBy`, `dcfsa.spouse` and `allocation.childcareSpouse` swaps `returns[0]` and `returns[1]` (with `_a` and `_b` keys exchanged) and leaves every household value identical. Holds when every `claimedBy` and `allocation.childcareSpouse` is given explicitly (the defaults break exact ties toward Spouse 1).
4. Separate household sums: every key in the first row of the section 11 separate household table equals returns[0] + returns[1].
5. Separate gross income: household `gross_income` equals the joint result's `gross_income` for the same input; household payroll keys equal the joint result's.
6. Separate pair rule: both returns have the same `fed_itemizes`; when both spouses have a New York return, both have the same `ny_itemizes`.
7. Rate identities (unit level, every year): Tax Table and rate-schedule tax (Form 1040 line 16 without the Qualified Dividends and Capital Gain Tax Worksheet) for single equals separate for every taxable income below the separate 37% start (375,800 / 384,350) (`research/14` Table 1, Tax Table columns identical, S4 rows); with that worksheet the identity holds only for taxable income at most the separate line 13 amount (300,000 / 306,850), because line 13 differs above it (`research/14` Table 4); AMT is not covered by this identity (exemption and 28% start differ, 14.1); New Jersey tax for single equals separate for every line 42 (`research/15` C1); New Jersey tax for hoh equals joint for every line 42 (`research/15` C1); New York tax for single equals separate for every NYAGI and taxable income (`research/16` S1, S3).
8. Single equals one separate return (identity useful as a test). Take a separate household where Spouse 2 has workState "none", salary 0, no withholding entries, every share is 1 (all investment, mortgage and donations on Spouse 1), no dependents, no dependent care FSA, no childcare, Spouse 1 Medicare wages at most 125,000, NJ wages and investment income such that return A's AGI is at most 125,000 and its federal earned income is above the single no-child EIC end (19,104 / 19,540), federal and New York both standard (return A's Schedule A line 17 below the federal standard deduction and its IT-196 line 49 below 8,000, so the federal pair rule and the single rule both pick standard), and no property tax (property tax halves only in New Jersey). Then `returns[0].values` equals the single result for Spouse 1 on every `fed_`, `nj_` and payroll key. Reason: the single and separate brackets, standard deductions, QDCG lines 6, Tax Table columns, New Jersey Table A, thresholds and exemptions are equal below those amounts (`research/14` Tables 1 to 4, 10; `research/15` sections 2 to 4). New York values also match when the New York household credit is 0 for both (single federal AGI over 28,000 and separate combined AGI over 32,000).
9. Hoh with no dependents still uses hoh amounts and carries the section 3 check 16 warning.

Fixed vectors from the research (exact expected values): `research/14` worked examples 1 to 13; `research/15` test cases 1 to 14; `research/16` worked numbers (2025 rows; 2026 rows are derived and only pin the chosen method); the three 2025 households of `research/22` (hand-prepared, not official) on every form line they list.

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

Every status-dependent amount is a parameter keyed by year and status: `PARAMS[year].fed.byStatus`, `PARAMS[year].ny.byStatus`, `PARAMS[year].nj.byStatus`, each with keys `joint`, `single`, `hoh`, `separate`. The `joint` entries hold the joint values listed in the group table above. Rule flags (for example `eicAllowed`, `careCreditAllowed`, `njCtcAllowed`, `spouseExemption`, `saltHalveAfterWorksheet`, `form2441Line19`) live in the same objects. Code never compares the year, and compares the status only to choose the number of returns and the pair rule. The tables below give the three other statuses; "as joint" means the same value as the joint parameter.

### 14.1 Federal

Rate schedules (rate starts at taxable income over; base tax at that start). `research/14` S1 Tables 2 to 4, S2 section 4.01, Table 1.

| Rate | single 2025 | hoh 2025 | separate 2025 | single 2026 | hoh 2026 | separate 2026 |
|---|---|---|---|---|---|---|
| 10% | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 12% | 11,925 / 1,192.50 | 17,000 / 1,700 | 11,925 / 1,192.50 | 12,400 / 1,240 | 17,700 / 1,770 | 12,400 / 1,240 |
| 22% | 48,475 / 5,578.50 | 64,850 / 7,442 | 48,475 / 5,578.50 | 50,400 / 5,800 | 67,450 / 7,740 | 50,400 / 5,800 |
| 24% | 103,350 / 17,651 | 103,350 / 15,912 | 103,350 / 17,651 | 105,700 / 17,966 | 105,700 / 16,155 | 105,700 / 17,966 |
| 32% | 197,300 / 40,199 | 197,300 / 38,460 | 197,300 / 40,199 | 201,775 / 41,024 | 201,750 / 39,207 | 201,775 / 41,024 |
| 35% | 250,525 / 57,231 | 250,500 / 55,484 | 250,525 / 57,231 | 256,225 / 58,448 | 256,200 / 56,631 | 256,225 / 58,448 |
| 37% | 626,350 / 188,769.75 | 626,350 / 187,031.50 | 375,800 / 101,077.25 | 640,600 / 192,979.25 | 640,600 / 191,171 | 384,350 / 103,291.75 |

Tax Computation Worksheet (rate: subtraction; rows start at 100,000 and switch at the bracket starts above). `research/14` S4 (2025), S8 (2026), Table 2.

| Year | single (section A) | hoh (section D) | separate (section C) |
|---|---|---|---|
| 2025 | 22%: 5,086.00; 24%: 7,153.00; 32%: 22,937.00; 35%: 30,452.75; 37%: 42,979.75 | 22%: 6,825.00; 24%: 8,892.00; 32%: 24,676.00; 35%: 32,191.00; 37%: 44,718.00 | 22%: 5,086.00; 24%: 7,153.00; 32%: 22,937.00; 35%: 30,452.75; 37%: 37,968.75 |
| 2026 | 22%: 5,288.00; 24%: 7,402.00; 32%: 23,544.00; 35%: 31,230.75; 37%: 44,042.75 | 22%: 7,099.00; 24%: 9,213.00; 32%: 25,353.00; 35%: 33,039.00; 37%: 45,851.00 | 22%: 5,288.00; 24%: 7,402.00; 32%: 23,544.00; 35%: 31,230.75; 37%: 38,917.75 |

Other federal amounts:

| Parameter | single 2025 | hoh 2025 | separate 2025 | single 2026 | hoh 2026 | separate 2026 | Source |
|---|---|---|---|---|---|---|---|
| Tax Table limit | 100,000 | 100,000 | 100,000 | 100,000 | 100,000 | 100,000 | `research/14` S4, S7 |
| Standard deduction | 15,750 | 23,625 | 15,750 | 16,100 | 24,150 | 16,100 | `research/14` S2 3.01, 4.14, Table 3 |
| QDCG line 6 (0% top) | 48,350 | 64,750 | 48,350 | 49,450 | 66,200 | 49,450 | `research/14` S1 2.03, S2 4.03, Table 4 |
| QDCG line 13 (15% top) | 533,400 | 566,700 | 300,000 | 545,500 | 579,600 | 306,850 | same |
| SALT worksheet L1 cap | 40,000 | 40,000 | 40,000 (then halved) | 40,400 | 40,400 | 40,400 (then halved) | `research/14` S9, S10 (IRS draft), S30 |
| SALT threshold (L5) | 500,000 | 500,000 | 250,000 | 505,000 | 505,000 | 252,500 | same |
| SALT floor (L9) | 10,000 | 10,000 | 10,000 (5,000 after halving) | 10,000 | 10,000 | 10,000 (5,000 after halving) | same |
| `saltHalveAfterWorksheet` | false | false | true | false | false | true | same |
| 2026 itemized limitation start | none | none | none | 640,600 | 640,600 | 384,350 | `research/14` S10 (IRS draft), S3 sec 70111 |
| Non-itemizer cash gift cap | none | none | none | 1,000 | 1,000 | 1,000 | `research/14` S3 sec 70424, S30 |
| Child tax credit phase-out start | 200,000 | 200,000 | 200,000 | 200,000 | 200,000 | 200,000 | `research/14` S11, S26 |
| Form 2441 credit allowed | true | true | false | true | true | false | `research/14` S12, S25 21(e) |
| 2026 Form 2441 second step: start / width | n/a | n/a | n/a | 75,000 / 2,000 | 75,000 / 2,000 | 75,000 / 2,000 (unused) | `research/14` S3 sec 70405, S13 (IRS draft) |
| Form 2441 line 19 | own | own | other spouse's | own | own | other spouse's | `research/14` S12, S13 |
| Form 2441 line 21 (FSA exclusion) | 5,000 | 5,000 | 2,500 | 7,500 | 7,500 | 3,750 | `research/14` S12, S13, S25 129 |
| EIC allowed | true | true | false | true | true | false | `research/14` S27 32(d) |
| EIC phase-out start (0 / 1 / 2 / 3+ children) | 10,620 / 23,350 / 23,350 / 23,350 | same | n/a | 10,860 / 23,890 / 23,890 / 23,890 | same | n/a | `research/14` S1 2.06, S2 4.06, Table 8 |
| EIC phase-out end | 19,104 / 50,434 / 57,310 / 61,555 | same | n/a | 19,540 / 51,593 / 58,629 / 62,974 | same | n/a | same |
| EIC earned income amount, maximum credit, rates, investment income limit | as joint | as joint | n/a | as joint | as joint | n/a | same |
| AMT exemption | 88,100 | 88,100 | 68,500 | 90,100 | 90,100 | 70,100 | `research/14` S1 2.11, S2 4.10, Table 9 |
| AMT phase-out start | 626,350 | 626,350 | 626,350 | 500,000 | 500,000 | 500,000 | same |
| AMT phase-out rate | 25% | 25% | 25% | 50% | 50% | 50% | `research/14` S3 sec 70107, S28 |
| AMT 28% starts (line 6 over) / subtraction | 239,100 / 4,782 | 239,100 / 4,782 | 119,550 / 2,391 | 244,500 / 4,890 | 244,500 / 4,890 | 122,250 / 2,445 | `research/14` S14, S15 (IRS draft) |
| AMT add-back zero point / cap | n/a | n/a | 900,350 / 68,500 | n/a | n/a | 640,200 / 70,100 | `research/14` S14, S15 (IRS draft), S28 |
| Form 6251 Part III lines 19 / 25 | QDCG lines 6 / 13 of the status | same | same | same | same | same | `research/14` S14, S15, Table 4 |
| NIIT threshold | 200,000 | 200,000 | 125,000 | 200,000 | 200,000 | 125,000 | `research/14` S17, S32 |
| Additional Medicare threshold | 200,000 | 200,000 | 125,000 | 200,000 | 200,000 | 125,000 | `research/14` S16, S32 |
| Dependent care FSA clamp (section 3 check 2) | 5,000 | 5,000 | 5,000 | 7,500 | 7,500 | 7,500 | section 3 check 2, `research/14` Table 7 |

### 14.2 New York

Rate schedules (over: base + rate on the excess). Published bases. `research/16` S1 p.40, S8 p.10, S9, section 2.2.

| Over | single and separate 2025 | single and separate 2026 | Over | hoh 2025 | hoh 2026 |
|---|---|---|---|---|---|
| 0 | 4% | 3.90% | 0 | 4% | 3.90% |
| 8,500 | 340 + 4.5% | 332 + 4.40% | 12,800 | 512 + 4.5% | 499 + 4.40% |
| 11,700 | 484 + 5.25% | 473 + 5.15% | 17,650 | 730 + 5.25% | 712 + 5.15% |
| 13,900 | 600 + 5.5% | 586 + 5.40% | 20,900 | 901 + 5.5% | 879 + 5.40% |
| 80,650 | 4,271 + 6% | 4,191 + 5.90% | 107,650 | 5,672 + 6% | 5,564 + 5.90% |
| 215,400 | 12,356 + 6.85% | 12,141 + 6.85% | 269,300 | 15,371 + 6.85% | 15,101 + 6.85% |
| 1,077,550 | 71,413 + 9.65% | 71,198 + 9.65% | 1,616,450 | 107,651 + 9.65% | 107,381 + 9.65% |
| 5,000,000 | 449,929 + 10.3% | 449,714 + 10.3% | 5,000,000 | 434,163 + 10.3% | 433,894 + 10.3% |
| 25,000,000 | 2,509,929 + 10.9% | 2,509,714 + 10.9% | 25,000,000 | 2,494,163 + 10.9% | 2,493,894 + 10.9% |

Worksheets (NYAGI over 107,650). First worksheet: start 107,650, stop 157,650 for every status. `research/16` S1, S8, S12, section 2.3.

| Worksheet | Applies (taxable income band) | 2025 | 2026 |
|---|---|---|---|
| single/separate first (WS7) | at most 215,400 | flat 6% | flat 5.90% |
| single/separate WS8 | 215,400 to 1,077,550; start 215,400 | RB 568, IB 1,831 | RB 567, IB 2,047 |
| single/separate WS9 | 1,077,550 to 5,000,000; start 1,077,550 | RB 2,399, IB 30,172 | RB 2,614, IB 30,172 |
| single/separate WS10 | over 5,000,000; start 5,000,000 | RB 32,571, IB 32,500 | RB 32,786, IB 32,500 |
| single/separate WS11 | NYAGI over 25,000,000 | TI x 10.9% | TI x 10.9% |
| hoh first (WS12) | at most 269,300 | flat 6% | flat 5.90% |
| hoh WS13 | 269,300 to 1,616,450; start 269,300 | RB 787, IB 2,289 | RB 787, IB 2,559 |
| hoh WS14 | 1,616,450 to 5,000,000; start 1,616,450 | RB 3,076, IB 45,261 | RB 3,346, IB 45,260 |
| hoh WS15 | over 5,000,000; start 5,000,000 | RB 48,337, IB 32,500 | RB 48,606, IB 32,500 |
| hoh WS16 | NYAGI over 25,000,000 | TI x 10.9% | TI x 10.9% |

Use the printed RB and IB values, not recomputed ones (`research/16` section 2.3 consistency checks).

Other New York amounts (2025 and 2026 unless noted):

| Parameter | single | hoh | separate | Source |
|---|---|---|---|---|
| Tax Table limit (taxable income) / NYAGI limit | 65,000 / 107,650 | same | same | `research/16` S1 p.39 |
| Tax Table base method | published bases | published bases | published bases | `research/16` S3; 2026 uses the 2026 published schedule bases (section 8) |
| Standard deduction | 8,000 | 11,200 | 8,000 | `research/16` S1 p.19, S8 p.2 |
| Dependent exemption | 1,000 | 1,000 | 1,000 | `research/16` S1 p.19, S8 p.3 |
| Household credit table | 1 | 2 (joint table) | 3 | `research/16` S1 p.20 |
| Household size | none | dependents + 1 | dependents on both returns + 2 | same |
| IT-196 line 40 / line 41 threshold | 340,700 | 374,800 | 204,400 | `research/16` S4 p.18; 2026 reuses the 2025 values (section 8) |
| IT-196 line 46 worksheet 3 line 2 | 100,000 | 150,000 | 100,000 | `research/16` S4 p.20, S15 |
| IT-216 allowed (2025) | true | true | false | `research/16` S6 |
| IT-216 line 7 | own | own | n/a | same |

Household credit Table 1 (single), by federal AGI band (same row edges as the joint table): at most 5,000 (including 0 or negative): 75; over 5,000 to 6,000: 60; over 6,000 to 7,000: 50; over 7,000 to 20,000: 45; over 20,000 to 25,000: 40; over 25,000 to 28,000: 20; over 28,000: 0. `research/16` S1, S16 606(b)(2)(A).

Household credit Table 3 (separate), by combined federal AGI band; household size 1 to 7, then per extra person (`research/16` S1 table 3, note 3; use the printed table, not half of Table 2 recomputed):

| Combined federal AGI | 1 | 2 | 3 | 4 | 5 | 6 | 7 | each over 7 |
|---|---|---|---|---|---|---|---|---|
| at most 5,000 | 45 | 53 | 60 | 68 | 75 | 83 | 90 | 8 |
| over 5,000 to 6,000 | 38 | 45 | 53 | 60 | 68 | 75 | 83 | 8 |
| over 6,000 to 7,000 | 33 | 40 | 48 | 55 | 63 | 70 | 78 | 8 |
| over 7,000 to 20,000 | 30 | 38 | 45 | 53 | 60 | 68 | 75 | 8 |
| over 20,000 to 22,000 | 30 | 35 | 40 | 45 | 50 | 55 | 60 | 5 |
| over 22,000 to 25,000 | 25 | 30 | 35 | 40 | 45 | 50 | 55 | 5 |
| over 25,000 to 28,000 | 20 | 23 | 25 | 28 | 30 | 33 | 35 | 3 |
| over 28,000 to 32,000 | 10 | 13 | 15 | 18 | 20 | 23 | 25 | 3 |
| over 32,000 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

### 14.3 New Jersey

Same in 2025 and 2026 (`research/15` answer 9, S2 diff).

| Parameter | single | hoh | separate | Source |
|---|---|---|---|---|
| Schedule and table column | Table A, "1 or 3" | Table B, "2, 4, or 5" (joint) | Table A, "1 or 3" | `research/15` S1 pp.54, 63, C1 |
| 70,000-80,000 table correction | no | yes (joint rule) | no | `research/15` C1 |
| Tax Table limit | 100,000 | 100,000 | 100,000 | `research/15` S1 p.54 |
| No-tax threshold (line 29 at or below) | 10,000 | 20,000 | 10,000 | `research/15` S13 54A:2-4 |
| Property tax eligibility (line 29 more than) | 10,000 | 20,000 | 10,000 | `research/15` S1 p.25, S8 |
| Spouse exemption | 0 | 0 | 0 | `research/15` S1 line 6, S16 |
| Line 40a fraction of `propertyTax` | 1 | 1 | 1/2 | `research/15` S1 p.26 |
| Property tax deduction cap | 15,000 | 15,000 | 7,500 | `research/15` S1 p.28 |
| Property tax credit / compare amount | 50 / 50 | 50 / 50 | 25 / 25 | `research/15` S1 pp.29, 34, 41 |
| NJ child tax credit allowed | true | true | false | `research/15` S1 line 65, S9, S11 |

Table A (`research/15` S1 p.63, S13 54A:2-1 b.): over 0: 1.4%, subtract 0; over 20,000: 1.75%, subtract 70.00; over 35,000: 3.5%, subtract 682.50; over 40,000: 5.525%, subtract 1,492.50; over 75,000: 6.37%, subtract 2,126.25; over 500,000: 8.97%, subtract 15,126.25; over 1,000,000: 10.75%, subtract 32,926.25.

### 14.4 Payroll and limits

No status-dependent payroll parameter. HSA limits do not depend on status; a one-person status reads the same `hsa.selfOnly` / `hsa.family` / `hsa.catchUp` values (`research/14` S18).

## 15. Files and verification

- `src/engine.js`: pure function, no DOM, loads in Node and the browser.
- `tax-calculator.html`: one self-contained file, engine inlined, no network requests, recalculates on every input change.
- `tests/`: fixed vectors, differential tests, UI checks.
- Verification: the Python reference is written from research only (never reads `engine.js`); differential runs over boundary and random households, disagreements settled against the primary source; fixed vectors (tax table rows, NY worksheets, NJ GIT-3W examples, research worked cases, every NJ MFJ table row); external oracles per `research/06`; +/- $1 pins at every bracket edge, table limit, wage base and phase-out start; headless browser check of the page.

Filing statuses add:

- Vectors: every worked example and test case cited in section 13; every Tax Table row of the federal single, hoh and separate columns (`research/14` S4, S8), the NJ "1 or 3" column (`research/15` C1), and the 2025 NY single/separate and hoh columns (`research/16` S3); NY household credit tables 1 and 3 at every row edge; the three `research/22` households as fixed vectors for every form line they list.
- Differential generator: named sets per status (single, hoh, separate: allocation shares at 0, 0.5, 1 and random; dependents split both ways; one and two New York returns; FSA spouse with and without a claimed child under 13), plus +/- $1 pins at each status threshold (separate SALT 250,000 / 252,500 and floor points 350,000 / 353,833.33; AMT add-back zero points; Additional Medicare and NIIT 125,000 and 200,000; NJ 10,000; NY household credit 28,000 and 32,000; Form 2441 75,000 and 103,000). Every joint set must give identical results (invariant 1).
- Outside tools (`research/21` section 6): PolicyEngine-US 2.201.4 or later and Tax-Calculator for federal by status (both years); PolicyEngine and OpenTaxSolver (2025) for NJ-1040 by status and Schedule NJ-COJ; each separate return checked on its own allocated inputs. No tool checks IT-203 by status or the separate split; those need hand-prepared returns (`research/21` section 5 list items 1 and 8).
- Blind hand-prepared returns: at least one single, one hoh and one separate household per year, including a separate household with one New York return and one with two.
