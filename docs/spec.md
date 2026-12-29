# Tax calculator rules (current)

The contract that both implementations must follow exactly: the JavaScript engine (`src/engine.js`, `computeTaxes(input) -> result`) and the Python reference (`tests/reference/ref.py`). Every figure comes from the research files (`research/01` to `research/33`), each with a source and quote; never use a figure from memory. If a needed figure is missing or marked UNVERIFIED in research, stop and report it. Choices and their reasons are logged in `docs/decisions.md` ("This year's forms n", section 23, names the entry "2026-12-17: This year's forms n"); "Homes n" below names the entry "2026-12-10: Homes n" there, "Helper n" the entry "2026-12-13: Helper n", and "SS n" the entry "2026-12-14: SS n".

How to read the rules:

- Four filing statuses: `joint` (married filing jointly), `single`, `hoh` (head of household), `separate` (married filing separately). "One-person status" means `single` or `hoh`.
- Four homes (where the household lives all year): "NJ home" means `home` "NJ" or missing. "NY home" means `home` "NY", "NYC" or "Yonkers". "NYS home" means `home` "NY" (New York State outside New York City and Yonkers). "NYC home" and "Yonkers home" name one city.
- A "return" is one set of federal, state and local returns for the people on it: at a NJ home a federal return, a New York nonresident IT-203 (when it exists) and a New Jersey resident NJ-1040; at a NY home a federal return, a New York resident IT-201 (always) with its city and Yonkers lines, and a New Jersey nonresident NJ-1040NR (when it exists). Joint and one-person statuses build one return; separate builds two.
- "Yonkers worker" means a person with `workState` "NY" and `workInYonkers` exactly `true` whose home is not Yonkers (section 3).
- Every rule stated without a status is the joint rule and applies to every return of every status, unless a status table says otherwise. A status table either says "as joint", reads a parameter whose joint value is the joint rule's value (section 14), or states its own rule. Every rule stated without a home applies at every home.
- Citations: `research/14 S7` means research file 14, source S7. "C1" in file 15 is that file's computed table check. `research/19 S1 line 55` names the quoted line.
- Amounts are whole dollars, rounded half up, unless a row says otherwise. "round" means that rule; "round4" means round half up to 4 decimals.

## Contents

1. Scope and what is not covered (with the federal and state loop)
2. Inputs
3. Validation and clamps
4. Wage definitions
5. General rounding rules
6. Federal rules
7. Payroll rules
8. New York rules (8A nonresident IT-203, 8B resident IT-201, 8C resident credit IT-112-R, 8D New York City, 8E Yonkers)
9. New Jersey rules (9A resident NJ-1040, 9B nonresident NJ-1040NR)
10. Withholding and balances
11. Outputs
12. Options
13. Invariants
14. Year parameters
15. Files and verification
16. Withholding helper (the W-4 helper: inputs, validation, form lines by home and job, computation, penalty-free amount, outputs, warnings, year parameters, invariants, fixed cases, what it does not cover)
17. Extra Social Security from two or more employers (the optional per-person box: input, checks, parameter, credit, outputs, unchanged outputs, helper changes, export, page, worked cases)
18. Next-year plan (the W-4 helper's main view: a second calculation for the following year with section 16 unchanged; the input it is built from, page, invariants, worked cases, open questions)
19. Employer withholding per paycheck (pure functions for the federal, New York State, New York City, Yonkers and New Jersey amount an employer takes out of one paycheck, 2026 and 2027: wage base, methods, parameters, worked cases, open points)
20. Plan for next year, simple view (its own navigation item: two questions per person, the simple route from the tax taken out this year while pay is unchanged, the exact route from the current form entries and section 19; replaces the page rules of 18.11; inputs, routes, outputs, page with the simpler result of 20.8.8, open points, invariants, worked cases)
21. New forms worked out by the page (the "Work it out for me" button: plain new form entries per person, the plan's extra amounts written in, forms mode, result wording, notes, open points, invariant NY10, worked cases; page behavior, with the data group `paycheck.fed.w4Step3` for Form W-4 Step 3, New forms 16, and `paycheck.ny.it2104Worksheet` and `paycheck.nj.wageChart` for the state allowances and rate letter, State allowances 1)
22. New York State tax as a fixed percent of pay (the plan for next year's per-person option: input `nextYear.nyFlat`, the pay the percent applies to, the percent to set rounded up, output keys, invariants NF1 to NF8, page rows, button changes, worked cases 19 to 30; since 2026-12-17 a visible switch per person, nothing has to be typed)
23. Compare with this year: what your forms probably looked like (a closed section in the plan's result, page only: per tax, the Form W-4, IT-2104 and NJ-W4 setups that would have taken out this year's "Tax already taken out" amount, worked out with the section 19 functions and this year's tables, set beside the plan's <Y + 1> entries; rules CY1 to CY29, page tests NP7 to NP10, worked cases 31 to 35)
24. Federal scholarship credit (a per-person gift that lowers federal tax from 2027: input, checks, credit, outputs, Form W-4, page, cases)
25. Money to spend (a page total: take-home pay plus the health FSA and dependent care FSA, less donations)
26. Where the money goes: three sections under the payroll list (the layout of what was the plan's "Details", page only)
27. Your giving (donations and scholarship gifts as a share of the after-tax income, page only)
28. Next year's investment income (page only)
29. Next year's children, dependents and childcare (page only)

## 1. Scope and what is not covered

Covered:

- Filing statuses married filing jointly, single, head of household, married filing separately. Every person on the household's returns lives all year in the same home: New Jersey, New York State outside New York City and Yonkers, New York City (all five boroughs, `research/19` A5), or Yonkers. Age 25 to 64, not claimable as anyone's dependent.
- Married filing separately: the spouses lived together all year in one main home they both maintained (`research/17` scope). So neither spouse is "considered unmarried" (`research/14` S19, S24 7703(b); `research/17` S1, S17). That assumption switches off, on every separate return: head of household, the federal earned income credit and New Jersey's (`research/14` S27 32(d); `research/15` S1 line 58), the federal child and dependent care credit and New Jersey's and New York's IT-216 and 606(c-2) credits (`research/14` S12, S25 21(e); `research/15` S1 line 64; `research/16` S6; `research/18` S17 (c-2)(1)(A)), and the full dependent care FSA exclusion, which drops to the separate-return limit measured against the other spouse's earned income (`research/14` S12 Part III, S25 129). New Jersey's "same main home" halving applies (`research/15` S1 line 40a).
- New Jersey filing status equals the federal status, on the resident NJ-1040 (`research/15` S1, S5) and on the nonresident NJ-1040NR (Homes 1; `research/20` section 6). New York filing status equals the federal status, on IT-203 and IT-201: joint = status 2, single = 1, separate = 3, head of household = 4 (`research/16` S1 item A, S13 651(b); `research/18` S1 item A).
- Tax years 2025 and 2026. New York, New York City and Yonkers 2026 are computed from enacted law and withholding publications and shown as provisional (section 14.10).
- W-2 salary per person (each person works in NY, works in NJ, or has no job). One employer per person, except that a person may enter the Social Security taken out by all employers together, for the federal credit of section 17. A New York job means all work is physically done in New York; a New Jersey job means all work is physically done in New Jersey (`research/20` section 2b). A New York job may be marked as located in Yonkers: all wages from it are Yonkers wages, with no split by days (Homes 4).
- Interest, ordinary and qualified dividends, short-term and long-term gains (gains only, never negative).
- Dependents, cash donations to public charities, property tax on the home, mortgage interest, 401(k), section 125 health premiums, health FSA, HSA through payroll, dependent care FSA, childcare costs.
- Payroll taxes. Total tax owed and refund or balance due per jurisdiction: federal, New York State, New York City, Yonkers, New Jersey.

Returns built per status (the state columns are the NJ-home returns; the next table gives every home):

| Status | Federal | New York IT-203 (NJ home) | New Jersey NJ-1040 (NJ home) | Payroll |
|---|---|---|---|---|
| joint | one, both spouses | one (status 2) if either spouse has workState "NY" | one, both spouses | per spouse |
| single, hoh | one, `spouses[0]` only | one (status 1 or 4) if `spouses[0].workState` is "NY" | one | `spouses[0]` only |
| separate | one per spouse | one per spouse whose workState is "NY" (status 3), whatever that spouse's salary or New York wages, as the joint rule goes by work state; none for the other spouse (`research/16` section 1 "MFS spouse with no NY source income", S13 651(a)(3)) | one per spouse | per spouse |

Returns built per home (in addition to the federal return(s) and payroll, which do not depend on the home):

| Home | New York | New York City | Yonkers | New Jersey |
|---|---|---|---|---|
| NJ | IT-203 per the table above (when a person on the return works in New York), plus Y-203 for each Yonkers worker, added to IT-203 line 53 | none | Y-203 only | NJ-1040 per return, with Schedule NJ-COJ crediting New York and Yonkers tax (section 9A) |
| NY | IT-201 per return, always (section 8B), with IT-112-R when the return has an NJ-1040NR | none | Y-203 for each Yonkers worker, on IT-201 line 56 | NJ-1040NR per return that has a person working in New Jersey (section 9B) |
| NYC | IT-201 as NY home | IT-201 lines 47 to 54 and the city credits, per return (section 8D) | Y-203 for each Yonkers worker, on IT-201 line 56 | as NY home |
| Yonkers | IT-201 as NY home | none | resident surcharge, IT-201 line 55, per return; no Y-203 (residents do not owe it) | as NY home |

Separate filers at a NY home: one IT-201 per spouse, always, even for a spouse with no income; one NJ-1040NR per spouse who works in New Jersey; Y-203 per Yonkers worker on that worker's own return.

Order of computation (joint and one-person statuses run the same steps on their one return; separate runs both returns together):

1. `prepare`: sections 2 and 3 (household-level clamps, then allocation to the two returns for separate).
2. Wages and payroll per person (sections 4 and 7).
3. The federal and state loop over all returns together (below). Within a pass the returns run in the order of the table below. A pass reads the other return's values where a rule couples them (New York household credit, Form 2441 line 19, the pair choices).
4. Withholding and balances per return (section 10).
5. Household values from the returns (section 11).
6. `donation_savings`: rerun with `donations` 0 (all returns).

Order of the returns inside one pass:

| Step | NJ home | NY home |
|---|---|---|
| 1 | Federal return(s): every federal line that does not read a state or local tax or federal tax (AGI, EIC, Form 2441 expense lines and line 26, Schedule A line 11). The Form 2441 credit allowed is a step 5 value | same |
| 2 | IT-203 (section 8A) | NJ-1040NR (section 9B). It reads no other return |
| 3 | Y-203 for each Yonkers worker and its cap (section 8E.2), which reads step 2 and the resident-basis credits of section 8E.3 | IT-201 lines 1 to 40, then IT-112-R (reads step 2 and IT-201 lines 33, 39, 40), then lines 41 to 46, then lines 63 to 65 (IT-215 reads IT-112-R line 30) (sections 8B, 8C). Separate: the New York pair rule (section 8B) runs both cases for both returns through step 4, then chooses |
| 4 | NJ-1040 with Schedule NJ-COJ (reads steps 2 and 3) | NYC home: city lines (section 8D). Yonkers home: surcharge (section 8E.1). Then Y-203 and its cap (section 8E.2) |
| 5 | Federal Schedule A, tax and credits, reading the state and local taxes of this pass (section 6) | same |

### Federal and state loop (every filing status, every home)

Federal itemized deductions depend on state and local tax, New York IT-196 line 5 depends on state and local tax paid, and the New Jersey care credit depends on the federal credit. The loop solves this as follows (`research/27` section 4; Homes 25).

L1. Carried values. For each return, in this order: New York State, New Jersey, New York City and Yonkers income tax paid, then the federal child and dependent care credit allowed (Form 2441 line 11). Tax paid for a jurisdiction is the withholding entered for the people on the return, added in raw cents, when any of their entries for it is not blank; otherwise the computed tax of that jurisdiction on this return, floored at 0. Married filing separately: return A's five values, then return B's. Every value is kept in cents.

L2. Starting values c(0): withholding entered where not blank; 0 for every computed tax and for the care credit.

L3. Pass k reads c(k-1) and produces c(k), in this order: (a) the state and local returns (steps 2 to 4 of the table above), with Schedule A line 5a as read by IT-196 line 5 equal to the return's four tax-paid values of c(k-1) plus its state payroll contributions, added in cents and rounded half up once, and the New Jersey care credit reading the care credit of c(k-1); separate: the New York pair choice of this pass is made here; (b) the four tax-paid values of c(k) from the taxes of step (a); (c) the federal returns (step 5) with Schedule A line 5a computed the same way from c(k); separate: the federal pair choice of this pass is made here; (d) the care credit of c(k) from step (c). Nothing else passes from one pass to the next: every other value and every pair choice is recomputed in each pass, except where L6 fixes the choices.

L4. Stop. After pass k, if c(k) is equal in every element, in cents, to an earlier c(j), stop. Passes j+1 to k are the cycle. j = k-1 means the loop settled.

L5. A cycle agrees within a dollar when, for every element of the carried values, the largest and smallest value over the passes of the cycle differ by at most 1.00. Such a cycle reports one of its passes: the one with the lowest household `total_tax`; equal: the lowest sum of `fed_total_tax`; equal: the earliest pass. No warning.

L6. Any other cycle. Joint, single and head of household: report the pass chosen as in L5 and add the did-not-converge warning. Married filing separately: for each pair-choice combination, in the order federal standard then federal itemize, and within each, New York standard then New York itemize (the New York part only when both spouses have a New York return; at a NY home it is the state plus city plus Yonkers choice), run L2 to L4 again from c(0) with both pair choices fixed to that combination. A combination qualifies when its cycle agrees within a dollar. Report, among the passes of every qualifying cycle, the pass with the lowest household `total_tax`; equal: the lowest sum of `fed_total_tax`; equal: the earlier combination in the order above, then the earliest pass. If no combination qualifies, report the pass of the first cycle chosen as in L5. Add the did-not-converge warning once in both cases.

L7. Limit. Each run of L2 to L4 stops after 100 passes if no repeat has occurred; it then reports pass 100 and adds the warning. (Generated households repeat by pass 5 at the latest; the limit only guards against an unforeseen case and does not change any answer below it.)

L8. The `donation_savings` rerun follows L1 to L7 on its own. `detail.iterations` is not part of the contract; `detail.pairChoice` is the choices of the reported pass.

The did-not-converge warning carries the content "the federal and state interaction did not converge"; its exact wording is not fixed (the engine says `Federal / state interaction did not converge.`).

Not covered (the page lists these in a "Not covered" note):

| Item | Note |
|---|---|
| Part-year residents, self-employment, capital losses, tips / overtime / car-loan deductions, multiple employers per person (apart from the federal Social Security credit, section 17), non-cash and donor-advised-fund gifts, donation carryovers, medical deductions, NJ college / 529 deductions, private disability or family-leave plans | |
| Spouses with different homes, moving during the year (including between a city and the rest of the state) | one home for the whole household all year (`research/19` A5; `research/18` section 7) |
| Married filing separately while living apart, legally separated or "considered unmarried" | the separate-return rules assume the couple lived together all year |
| Head of household eligibility test | the page offers a hint; the engine trusts the chosen status |
| Qualifying surviving spouse, being someone else's dependent | not researched (`research/14` open question 5); New York item C assumed No |
| Civil union, domestic partner and mixed-residency status differences in New Jersey | `research/15` S5 |
| Each spouse owning a different home | separate filers share one main home |
| Age 65+ rules | everyone assumed 25 to 64 |
| Days-worked-from-home allocation | all wages from a New York employer are New York source |
| Yonkers job partly outside Yonkers, Yonkers days allocation (Y-203 Schedule A), START-UP NY wages, Yonkers self-employment | a Yonkers job counts all its wages as Yonkers wages (Homes 4) |
| New York resident working from home for a New Jersey employer (New Jersey's convenience rule) | a New Jersey job means all work physically in New Jersey (`research/20` S8, open question 5; `research/18` open question 8) |
| Interest on U.S. Treasury bonds (subtracted by New York) and other states' municipal bond interest (added by New York) | all interest is treated as ordinary bank interest taxed by New York; the page says so next to the interest field (Homes 2) |
| New York real property tax credit (IT-214), STAR credit and reconciliation, college tuition credit, noncustodial parent credit, sales and use tax line, New York City unincorporated business tax and pass-through entity tax credits, MCTMT (self-employed only), Charitable Gifts Trust Fund | `research/18` sections 1 and 4.5; `research/19` A2g, A4 |
| Excess New Jersey payroll contributions from two or more employers (Form NJ-2450; NJ-1040 lines 59 to 61, NJ-1040NR lines 53 to 55) | not computed (SS 2; `research/33` B1) |
| New York disability and paid family leave taken by two employers | nothing is claimed on the New York return (`research/33` C1 to C3) |
| Social Security or Medicare over-withheld by one employer; Social Security owed at filing on tips, group-term life insurance or as a worker treated as a contractor (Forms 843, 4137, 8919; W-2 box 12 codes A, B, M, N) | not on the return, or out of scope (`research/33` A2, A3) |
| HSA employer contributions and contributions made outside payroll | NJ and NY treatment not settled by an official source |
| HSA excess contribution 6% excise | warned, not computed |
| Health FSA employer money, carryovers, forfeited balances | |
| Dependents without valid SSNs | all dependents assumed to have valid SSNs |

## 2. Inputs

Input is one JSON object. Spouses are A (index 0) and B (index 1); the page calls them Spouse 1 and Spouse 2. The optional pay stub keys of the withholding helper (`spouses[i].paystub`, `withholdingPlan`) are in section 16.3; nothing in sections 3 to 15 reads them.

| Key | Type | Default when missing | Meaning |
|---|---|---|---|
| `year` | 2025, 2026 or 2027 (2027 only from the next-year call, section 18.10.11) | required | Tax year |
| `filingStatus` | "joint", "single", "hoh", "separate" | "joint" | Filing status. Any other value: "joint", with warning `Unknown filing status "<value>"; married filing jointly used.` |
| `home` | "NJ", "NY", "NYC", "Yonkers" | "NJ" | Where the household lives all year. "NY" means New York State outside New York City and Yonkers. Matched exactly, case-sensitive ("nyc" is unknown). Any other value: "NJ", with warning (section 3 check 0b) |
| `spouses[i].workState` | "NY", "NJ", "none" | "none" | Where the person works |
| `spouses[i].workInYonkers` | bool | false | The New York job is located in Yonkers. Counts only when exactly `true` and `workState` is "NY" |
| `spouses[i].salary` | number | 0 | Gross annual salary |
| `spouses[i].k401` | number | 0 | Pre-tax traditional 401(k) |
| `spouses[i].healthPremiums` | number | 0 | Pre-tax health premiums (section 125) |
| `spouses[i].healthFsa` | number | 0 | Employee's own salary reduction into a health FSA |
| `spouses[i].hsa` | number | 0 | That person's own HSA contributions through payroll (cafeteria plan) |
| `spouses[i].age55` | bool | false | Age 55 or older at year end; counts only when exactly `true` |
| `spouses[i].withheld.fed` / `.ny` / `.nj` | number or null | null | Income tax withheld: federal, New York State, New Jersey (the New Jersey job's); null means blank (see section 10) |
| `spouses[i].withheld.nyc` | number or null | null | New York City income tax withheld (W-2 box 19, locality "NYC", `research/19` S27) |
| `spouses[i].withheld.yonkers` | number or null | null | Yonkers income tax withheld (W-2 box 19, locality "Yonkers", `research/19` S27) |
| `spouses[i].socialSecurityWithheld` | number or null | null (blank) | Social Security taken out of this person's pay for the year, all employers added (W-2 box 4 summed). Per person in every status. Section 17 |
| `spouses[i].scholarshipGift` | number | 0 | Cash this person gives in the year to an approved scholarship granting organization, meant for the federal scholarship credit. Not part of `donations`. Per person in every status. Section 24 |
| `hsaCoverage` | "family" or "self" | "family" | "family": couple on a family high-deductible plan. "self": each contributing spouse has self-only coverage. Any value other than "self" means "family" |
| `dcfsa.amount` | number | 0 | Dependent care FSA |
| `dcfsa.spouse` | 0 or 1 | 0 | Whose payroll the dependent care FSA runs through |
| `dependents[i].age` | int | | Age at December 31 |
| `dependents[i].student` | bool | false | Full-time student under 22; counts at any age (the page offers it only for college age groups) |
| `dependents[i].claimedBy` | 0 or 1 | see "Default claimant" below | Separate only: whose return claims this dependent |
| `childcare` | number | 0 | Childcare expenses paid |
| `interest`, `ordDividends`, `qualDividends`, `stGains`, `ltGains` | number | 0 | Investment income; `qualDividends` is part of `ordDividends` |
| `donations` | number | 0 | Cash donations to public charities |
| `propertyTax` | number | 0 | Property tax paid on the home. NJ home: the New Jersey home. NY home: the New York home, after any New York STAR credit or property tax rebate received (IT-196 line 6 is reduced by them, `research/18` S5) |
| `mortgageInterest` | number | 0 | Mortgage interest |
| `allocation.investmentShareA` | number, 0 to 1 | 0.5 | Separate only: Spouse 1's share of each of `interest`, `ordDividends`, `qualDividends`, `stGains`, `ltGains` (one share for all investment income) |
| `allocation.propertyTaxShareA` | number, 0 to 1 | 0.5 | Separate only: Spouse 1's share of `propertyTax` for federal Schedule A and New York IT-196. New Jersey ignores it |
| `allocation.mortgageShareA` | number, 0 to 1 | 0.5 | Separate only: Spouse 1's share of `mortgageInterest` |
| `allocation.donationShareA` | number, 0 to 1 | 0.5 | Separate only: Spouse 1's share of `donations` |
| `allocation.childcareSpouse` | 0 or 1 | see below | Separate only: the return the childcare costs belong to |
| `options` | object | see section 12 | |

Inputs may carry cents. Spouse 2's share of each allocated amount is 1 minus Spouse 1's share. `workState` "NJ" at a NY home means the person files an NJ-1040NR.

How each status reads the existing keys:

| Key | joint | single, hoh | separate |
|---|---|---|---|
| `spouses[0]` | Spouse 1 | the filer | Spouse 1, return A |
| `spouses[1]` | Spouse 2 | ignored entirely: treated as absent, never validated, no warning about it (including `spouses[1].workInYonkers`) | Spouse 2, return B |
| `spouses[i].withheld` (all five jurisdictions) | household (section 10) | `spouses[0].withheld` only | each spouse's own, on own return (`research/17` S3) |
| `spouses[i].socialSecurityWithheld` | each spouse's own, both on the one return (section 17) | `spouses[0]` only | each spouse's own, on own return |
| `spouses[i].scholarshipGift` | each spouse's own, both credits on the one return (section 24) | `spouses[0]` only | each spouse's own, on own return |
| `home` | the household's | the filer's | both returns' |
| `hsaCoverage` | as above | "self": the filer has self-only coverage; "family": the filer has family coverage (`research/14` Table 11) | as joint (filing separately does not change HSA limits, `research/14` S18, S31) |
| `dcfsa.amount` | as above | the filer's | the `dcfsa.spouse` spouse's |
| `dcfsa.spouse` | as above | treated as 0 whatever it holds, no warning | as joint |
| `dependents` | household | all the filer's | each on the return named by `claimedBy` |
| `childcare` | household | the filer's | on the return named by `allocation.childcareSpouse` |
| `interest`, `ordDividends`, `qualDividends`, `stGains`, `ltGains` | household | the filer's | split by `investmentShareA` |
| `donations` | household | the filer's | split by `donationShareA` |
| `propertyTax` | household | the filer's | federal and New York: split by `propertyTaxShareA`; New Jersey resident: one half on each return (section 9A) |
| `mortgageInterest` | household | the filer's | split by `mortgageShareA` |
| `allocation`, `claimedBy` | ignored | ignored | used |

Default claimant (separate, a dependent whose `claimedBy` is missing): the spouse with the higher preliminary AGI, where preliminary AGI = round(raw box 1 wages after all section 3 clamps + raw allocated investment income), before Form 2441 line 26. Equal: Spouse 1. Basis: the tiebreak the IRS applies when both parents claim a child who lived with both all year (`research/17` S2, S17 152(c)(4)(B)(ii); `research/14` S19). The page sends an explicit `claimedBy` per dependent (section 11 Page).

Default `allocation.childcareSpouse`: the spouse who claims more dependents under 13; equal counts: `dcfsa.spouse`.

Dependent age drives these rules, per return, for the dependents on that return (age at December 31):

| Rule | Who counts |
|---|---|
| Federal child tax credit | under 17 |
| Federal other-dependent credit | every other dependent |
| Childcare credits and dependent care qualified expenses (including the 2026 New York credit, 606(c-2)) | under 13 |
| Federal EIC qualifying child | under 19, or under 24 and `student` |
| NJ child tax credit | 5 or under |
| NJ dependent exemptions | every dependent; the $1,000 dependent-student exemption needs `student` (under 22, full-time, no minimum age, `research/04`) |
| Empire State child credit, 1,000 amount | 3 or younger ("under 4", IT-213 lines 1, 2) |
| Empire State child credit, older amount | 4 to 16 (IT-213 lines 3, 4) |
| New York City care credit young-child share | under 4 |

## 3. Validation and clamps

Run in this order. Every clamp adds a warning. Only the strings shown in code are fixed by the contract; other warnings must carry the stated content. Warning order is not part of the contract: tests compare warnings as a sorted list (Homes 24). Checks that name "both spouses" or "household" run over the people on the household's returns (one person for a one-person status, both spouses for joint and separate).

| # | Check | Action |
|---|---|---|
| 0 | `filingStatus` | Unknown value: "joint" with the warning in section 2. Single, hoh: `spouses[1]` dropped before any other check |
| 0b | `home` | Not one of the four values: use "NJ", warn `Unknown home "<value>"; New Jersey used.`, the value shown by its string form. Null or missing: "NJ", no warning |
| 1 | Any numeric input negative (not `socialSecurityWithheld`, which has its own checks S1 to S3, section 17.3) | set to 0, warn. Also applies to `withheld.nyc` and `withheld.yonkers`; their warnings name them `<Spouse tag> New York City withholding` and `<Spouse tag> Yonkers withholding` |
| 2 | Dependent care FSA above the statutory limit ($5,000 for 2025, $7,500 for 2026) | clamp to the limit, warn |
| 3 | HSA entered for a spouse whose workState is "none" or whose salary is 0 | set that spouse's HSA to 0, warn if it was above 0. Such a spouse uses none of the family limit |
| 4 | HSA legal limit (below) | reduce, warn |
| 5 | workState "none" with a salary | salary treated as 0, warn |
| 5b | `workInYonkers` exactly `true` and `workState` not "NY" | ignore it, warn `<Spouse tag> has a Yonkers job marked but does not work in New York; ignored.` |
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
| 17 | Home is not NYC and any `withheld.nyc` above 0 | warn once `New York City tax withheld, but the household does not live in New York City; it is all refunded.` Numbers unchanged |
| 18 | Any `withheld.yonkers` above 0 on a return with no Yonkers tax (not a Yonkers home and no Yonkers worker on that return) | warn once `Yonkers tax withheld, but nobody on this return owes Yonkers tax; it is all refunded.` Numbers unchanged |
| 19 | NY home, any `withheld.nj` above 0 on a return with no NJ-1040NR | warn once `New Jersey tax withheld, but nobody on this return works in New Jersey; it is all refunded.` Numbers unchanged (Homes 22) |

Run order: joint and one-person statuses 0, 0b, 1, S1, 2 to 5, 5b, 6 to 12 (16 for hoh), then 17 to 19, then S2 and S3. Separate: 0, 0b, 1, S1, 2 to 5, 5b, 6 to 11, 13, 14, 15, Allocation (below), default claimants (section 2), 12 per return, then 17 to 19, then S2 and S3. Checks S1 to S3 are in section 17.3.

`workInYonkers` at a Yonkers home is valid and has no effect (residents owe the surcharge, not the earnings tax; `research/19` implementation note 9). No warning.

Checks by status (joint is the table above):

| # | single, hoh | separate |
|---|---|---|
| 1, 3, 5, 5b, 6, 7, 8 | `spouses[0]` only (check 1 also the household keys) | as joint (check 6 is per employee, `research/17` S7) |
| 2 | same clamp, same limit (`research/14` Table 7) | same clamp at $5,000 / $7,500 (the plan limit). The separate-return exclusion limit is applied on Form 2441 Part III, not here (section 6) |
| 4 | one person, see below | as joint (`research/14` S18 "regardless of whether you file jointly or separately", S31) |
| 9 | warn `Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions; only a limited-purpose FSA allows both.` | as joint |
| 10 | as joint | as joint, before allocation |
| 11 | as joint | as joint at household level (household `childcare`; 0 when no dependent under 13 in the household). Then section 6 Form 2441 Part III per return |
| 12 | as joint on the one return | per return: each return's allocated donations against 60% of that return's AGI (`research/14` Table 5 "own AGI", S30 170(b)(1)(G)); the warning names the spouse tag |
| 18, 19 | the one return | per return |

Both legal-limit clamps (HSA, dependent care FSA) run before the salary clamp. The health FSA limit is per plan year, so it never clamps. `<Spouse tag>` is "Spouse 1" or "Spouse 2"; one-person statuses use "Spouse 1".

Warnings by home: the NJ-home warning `NY withholding entered but neither spouse works in NY; NY amounts shown as 0.` (section 8A) never fires at a NY home, where every return has an IT-201. The separate-filer warning of section 6 reads, at a NY home, `Filing separately while living together: no earned income credit and no child and dependent care credit.` (an NJ-1040NR has no New Jersey child tax credit). Every other warning is the same at every home.

HSA legal limit (`research/12` Table A). For each spouse: c = entered HSA (after check 3), k = min(c, 1,000) if `age55` else 0, b = c - k. The catch-up is usable only by that spouse.

| Coverage | Allowed HSA |
|---|---|
| "self" | min(c, self-only limit + 1,000 if `age55`). One warning per reduced spouse |
| "family" | If b_A + b_B <= family limit, allowed = c. Otherwise the spouse with the smaller b gets b x familyLimit / (b_A + b_B), rounded half-up to the cent; the other spouse gets familyLimit minus that; equal b means familyLimit / 2 each. Allowed = k + share. One warning per household |

Example (2025 family, b = 4,300 and 6,644): shares 3,359.38 and 5,190.62, total 8,550.00. Every HSA warning names the limit and says the excess is not counted, that an excess left in the account is taxable and owes a 6% excise tax (not computed), and that the limit also counts employer contributions, which the calculator does not include.

HSA legal limit, one-person statuses (`research/14` Table 11, S18; `research/12` Table A): c = entered HSA after check 3; limit = self-only limit for "self", family limit for "family"; allowed = min(c, limit + 1,000 if `age55`). One warning when reduced, same content as the other HSA warnings.

Allocation (separate, after check 15, before check 12). For each allocated amount X with Spouse 1 share s: return A raw = X x s, return B raw = X x (1 - s), each rounded half-up to the cent on its own. The two may total one cent more or less than X; this keeps the spouse-swap invariant. `qualDividends` uses the same share as `ordDividends`, so check 10 still holds per return.

## 4. Wage definitions

Per person, using amounts after all clamps. The same for every status and every home (`research/14` implementation note 2, `research/15` implementation note 2, `research/16` implementation note 2; `research/18` S2 line 1, S14: no New York addition for a private employee's 401(k), section 125 items or payroll HSA; `research/20` section 2a: NJ-1040NR uses the resident New Jersey wage).

| Deduction | Federal income wages (box 1) | Social Security and Medicare wages | NY source wages | NJ wages (NJ-1040 line 15) | State payroll contribution bases |
|---|---|---|---|---|---|
| 401(k) | reduces | does not reduce | reduces | reduces | does not reduce |
| Health premiums (section 125) | reduces | reduces | reduces | does not reduce | does not reduce |
| Health FSA | reduces | reduces | reduces | does not reduce (TB-39(R) example 2) | does not reduce |
| HSA through payroll | reduces | reduces | reduces | does not reduce (`research/12`) | does not reduce |
| Dependent care FSA | reduces | reduces | reduces | does not reduce | does not reduce |

- Box 1 = gross - 401(k) - health premiums - health FSA - HSA - dependent care FSA.
- Social Security, Medicare and Additional Medicare wages = gross - health premiums - health FSA - HSA - dependent care FSA.
- NY source wages = box 1 for a person who works in NY, else 0 (NJ home). At a NY home a resident is taxed on all wages: NY source wages are the federal wages of every person who works.
- NJ wages = gross - 401(k) (section 125 items stay in, `research/04`, `research/08`).
- State payroll bases (NJ unemployment, workforce, disability, family leave; NY paid family leave) = gross salary (`research/09` item 4). NY disability is the flat weekly cap.
- Form 2441 line 26 taxable dependent care benefits go on Form 1040 line 1e, belong to the dependent care FSA spouse (the `dcfsa.spouse` return; for one-person statuses `spouses[0]`), are in that spouse's federal wages and NY source wages (when that spouse works in NY), and are not Social Security / Medicare wages. With forfeiture (section 3 check 11), line 26 can arise only from the earned-income limit, except for separate, where it can also arise from the separate-return exclusion limit or from line 16 being 0 (section 6).
- Every definition built on box 1 or line 1z (AGI, EIC, Schedule 8812, Form 2441, IT-216 earned income) uses these reduced amounts.
- Single, hoh: every per-spouse rule applies to `spouses[0]`; Spouse 2 amounts are 0.
- Separate: each spouse's box 1, Social Security and Medicare wages, NY source wages and NJ wages go on that spouse's own return only (`research/17` S1, S2, answer row 1).

Named wage measures used below, per person, after all clamps:

| Measure | Definition | Used by |
|---|---|---|
| Federal wages | box 1 plus Form 2441 line 26 for the dependent care FSA spouse (the raw amount behind `fed_wages_x`) | IT-201 line 1, IT-112-R column B, Y-203 line 1, earned income for New York care credits |
| NY source wages | as above, by home | display key, IT-203 (NJ home only) |
| NJ wages | gross minus 401(k) | NJ-1040, NJ-1040NR column A, Schedule NJ-COJ |
| Yonkers wages | federal wages of a Yonkers worker (all pay from a Yonkers job, Homes 4); else 0. Federal wages, not the W-2 local wages box (Homes 7) | Y-203 line 1 |

## 5. General rounding rules

- Follow the actual form flow line by line. Every form line is whole dollars, rounded half-up.
- A line that totals several amounts rounds the raw (cents) total once, never the parts. Withholding with cents is added in raw cents and rounded once where it feeds one form line: New York State, New York City, Yonkers and New Jersey withholding feeding federal Schedule A line 5a, and the `*_withheld` totals (Homes 21).
- A wage form line is round(raw cents sum of the amounts that belong on it). Never derive one spouse's figure by subtracting from a rounded total.
- The rules apply per return. "The people on the return" is both spouses for joint, the filer for a one-person status, one spouse for each separate return. Every allocated "raw" amount is the cent amount from section 3 Allocation.
- Worksheets (IT-201 tax computation worksheets, IT-196 worksheets, IT-213, IT-215, IT-216, IT-270, IT-112-R, Y-203, the New York City care credit Worksheet 2, the Yonkers worksheet, and the 606(c-2) credit): keep cents inside a worksheet; round to whole dollars each line the form says to enter on the return or on a filed credit form line; ratios round4 where the form says so (`research/16` implementation note 6; `research/18` open question 6; Homes 21).

| Line | Value per return |
|---|---|
| Form 1040 line 1z (`fed_wages`) | round(raw box 1 of the people on the return + Form 2441 line 26 if it is on this return) |
| IT-203 line 1, NY column (wage part of `ny_source_income`, NJ home) | round(raw box 1, plus line 26 if on this return, of the people on the return who work in NY) |
| NJ-1040 line 15 | round(raw NJ wages of the people on the return) |
| Schedule NJ-COJ line 1 (`nj_income_taxed_by_ny`) | min(this return's IT-203 NY column wage amount, round(raw NJ wages of this return's people who work in NY)) |
| Schedule A line 5a | round(this return's state and local income tax paid + this return's people's state payroll contributions) |
| Schedule A line 5b (separate) | round(this return's raw property tax share) |
| Schedule A line 8a (separate) | round(this return's raw mortgage interest share) |
| Schedule A line 11 (separate) | round(this return's raw donation share), before the 2026 floor (the gift rule of section 6) |
| NJ line 19 net gains | round(this return's raw stGains + ltGains) |
| NJ line 40a (separate) | round(raw `propertyTax` / 2) on each return |
| `investment_income` | round(this return's raw interest + ordDividends + stGains + ltGains) |
| `gross_income` | round(this return's raw salaries + raw investment inputs) |
| IT-201 line 1 | Form 1040 line 1z of the return (same number) |
| IT-201 lines 19, 33 | federal AGI (`fed_agi` of the return); line 33 = line 19 (no in-scope addition or subtraction, `research/18` section 1; Homes 2) |
| IT-112-R line 22 column B | round(raw federal wages of the return's people who work in New Jersey) |
| Y-203 line 1 (per person) | round(raw Yonkers wages) |
| NJ-1040NR column A lines 15, 16, 17, 19 | built exactly as NJ-1040 lines 15, 16a, 17, 19 for the people and income on the return, so line 29 column A equals the resident line 29 for the same people (`research/20` section 2) |
| NJ-1040NR line 15 column B | round(raw NJ wages of the return's people who work in New Jersey) |
| Schedule NJ-COJ Yonkers lines (NJ home) | section 9A |

## 6. Federal rules

Forms: 1040, Schedules A, 8812, 2441, 8959, 8960, 6251, and the EIC worksheets. Each return runs the full flow below on its own people and amounts (`research/14` implementation notes 1 to 15). The forms and rules are the same at every home (`research/18` Answer 1: New York starts from federal AGI). Status-dependent amounts are read from `PARAMS[year].fed.byStatus[status]` (section 14); rule differences that are not amounts are boolean flags in the same object, so code compares the status only to decide how many returns to build and whether the pair rule applies.

| Topic | Rule |
|---|---|
| Tax computation | Tax Table emulation (midpoint rule, verified row by row) below $100,000 taxable income; rate schedules and worksheets above |
| Qualified Dividends and Capital Gain Tax Worksheet | Keep cents on every line; a line that uses the Tax Table (under $100,000) takes the whole-dollar table value; only line 25 is rounded half-up (`research/07` sec 1) |
| Standard vs itemized | Itemize only when itemized is strictly greater than standard |
| 2026 standard side | Includes the non-itemizer cash donation deduction (up to $2,000) |
| 2026 itemized side | After the 0.5% of AGI charitable floor and the top-bracket reduction (IRS worksheet, 5.4%) |
| Schedule A gifts | Round the donation line to whole dollars first; the 2026 floor worksheet keeps cents and rounds its result half-up |
| SALT (Schedule A line 5) | State and local income tax paid + employee state payroll contributions (NY disability, NY family leave, NJ unemployment, workforce, disability, family leave) + property tax, subject to the cap and phase-down |
| State and local income tax paid (the income-tax part of Schedule A line 5a and of IT-196 line 5; both lines add the people's employee state payroll contributions and round the total once, section 5) | Per return: NY withheld + NYC withheld + Yonkers withheld + NJ withheld of the people on the return, added in raw cents. A jurisdiction whose entries are all null on that return uses its computed tax on that return floored at 0: New York `ny_tax`, New York City `nyc_tax`, Yonkers `yonkers_tax`, New Jersey `nj_total_tax` (NJ-1040 or NJ-1040NR) (Homes 23). New York City and Yonkers taxes are local income taxes and belong on line 5a (`research/19` S27, A3 consequence; `research/18` S4 line 5). At a NJ home, New York City or Yonkers withholding entered counts here too, though it is refunded (section 10; Homes 23) |
| Federal and state loop | Section 1, rules L1 to L8 |
| AMT (Form 6251) | Line 2a = Schedule A line 7 before the 2026 limitation when the return itemizes; otherwise the standard deduction (Form 1040 line 12e, `research/09` section 5); the non-itemizer charity amount is not added back |
| AMT and the itemized limitation | Flag `PARAMS[year].fed.amtRemovesItemizedLimitation` (true in 2026; false in 2025, where no limitation exists). When true and the return itemizes: R = the itemized limitation reduction on this return (itemized deductions before the limitation minus Schedule A line 18, raw cents, 0 or more); Form 6251 line 3 = -R, so AMT income = line 1 + line 2a - R (then the separate line 4 add-back). Line 2a stays the full Schedule A line 7, so taxes are added back once and R is removed once. Non-itemizers: no adjustment. Basis: IRC 56(b)(1)(E) "Section 68 shall not apply"; the IRS draft 2026 Form 6251 has no line for it and, followed literally, keeps R in AMT income, so the flag is provisional until the final form (`research/25`). Warning, once per return, when the flag is true, the return itemizes, R > 0 and the tentative minimum tax computed WITHOUT the adjustment (line 3 = 0) exceeds the regular tax it is compared with: `AMT left out the itemized deduction limitation of $<R rounded>, as the law says; the IRS draft 2026 Form 6251 has no line for this and would give a higher tax.` The text is the same for every year, 2027 included: the 2026 draft is the latest edition of Form 6251 that exists (Next year 24). Applies to every filing status, joint included. |
| NIIT (Form 8960) | Line 9b, option "prorate": the post-cap deducted state income tax x (net investment income / AGI) (2026 per the worksheet in `research/09`); "state income tax" here is the line 5a income-tax part above, local taxes included. Option "none": 0 |
| Additional Medicare (Form 8959) | True joint liability; credited against the amount withheld, 0.9% of each spouse's Medicare wages over $200,000 |
| Child tax credit (Schedule 8812) | Child tax credit + other-dependent credit, refundable part (ACTC). Earned income = Form 1040 line 1z |
| Schedule 8812 Part II-B (3+ children) | Additional Medicare component = Form 8959 line 7 (the tax); the subtraction uses Additional Medicare withheld (`research/01` sec 3) |
| Schedule 8812 line 21 | Per spouse, as a W-2 shows them, each rounded half-up to the cent: Social Security tax (6.2% of wages up to the wage base) and Medicare withheld (1.45% of Medicare wages + 0.9% of that spouse's Medicare wages over $200,000). Line 21 = round(the four cent amounts + Form 8959 line 7 - Additional Medicare withheld). No per-spouse whole-dollar rounding |
| EIC | Verified table rule and Worksheet A lookup with the statutory percentages (`research/09`). Couples with no qualifying child can qualify. Earned income = line 1z |
| Form 2441 Part III | Per `research/09` item 10. Lines 18 and 19 use each spouse's box 1 wages (line 26 not yet known). Line 14 = forfeited amount |
| Form 2441 Part II lines 4 and 5 | Each spouse's share of line 1z: box 1 plus line 26 for the FSA spouse |
| Total tax | (The nonrefundable credits include the scholarship credit of section 24, taken last.) `fed_total_tax` = regular tax + AMT - nonrefundable credits (floored at 0) + NIIT + Additional Medicare - ACTC - EIC. May be negative |

With every jurisdiction's withholding entered as a number, federal results do not depend on `home` (home invariant 6).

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
| State and local income tax paid (SALT input) | the joint rule on the filer's withholding and computed taxes | same | this spouse's own withholding, a blank jurisdiction replaced by this spouse's own computed tax floored at 0 | `research/14` S21 Table 1, `research/17` S1 Table 1 "state income tax you alone paid" |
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
| Federal and state loop | One return | same | Both returns in one loop (section 1) | `research/27` |
| Total tax | joint formula on the return | same | joint formula on each return | `research/14` implementation note 15 |

The 2026 amounts marked "IRS draft" above (and in section 14.1) come only from IRS draft forms. They are used because each matches the enacted statute or the final revenue procedure by arithmetic; they are marked provisional in `docs/sources.md` (ids ending in `D`) and must be rechecked when the final forms are published.

Separate pair rule (federal). For each pass, compute both returns twice: (a) both take the standard deduction (and the 2026 line 12f amount), (b) both itemize (each return's standard deduction 0, Schedule A even when smaller). Choose the case with the lower `fed_total_tax` of return A + `fed_total_tax` of return B. Equal: (a), both standard. Both returns always use the same case (`research/14` S19, S21, S29 63(c)(6); `research/17` row 7). The federal choice changes no state or local amount in this scope (New Jersey and New York credits that copy federal credits are 0 for separate filers; at a NY home IT-196 line 16 copies Schedule A line 11 whatever the choice, `research/18` S5), so comparing federal tax alone is complete.

Warnings (separate):

- Dependent care FSA above the separate-return exclusion: `Dependent care FSA above $<limit> is taxable when filing separately; the excess is added to <Spouse tag>'s wages.` (`research/17` answer item 3)
- `dcfsa.amount` above 0 and the FSA spouse claims no dependent under 13: `<Spouse tag> claims no child under 13, so the dependent care FSA is taxable on <Spouse tag>'s separate return.` (`research/17` S2 Example 7)
- At least one dependent entered or `childcare` above 0: NJ home `Filing separately while living together: no earned income credit, no child and dependent care credit, and no New Jersey child tax credit.`; NY home `Filing separately while living together: no earned income credit and no child and dependent care credit.` (once)
- A return's Form 8959 line 7 above its Additional Medicare withheld: `<Spouse tag> owes Additional Medicare Tax that the employer did not withhold (separate-return threshold $125,000).` (`research/14` S16 example 4)

## 7. Payroll rules

Per person; a person with workState "none" pays none. Payroll taxes are per employee and never depend on filing status (`research/17` section 1 and open question 5). One-person statuses: `spouses[0]` only; Spouse 2 payroll is 0. The only status-dependent payroll-adjacent item is Additional Medicare, which is federal (section 6).

Contributions follow `workState`, never `home`: a New York resident working in New Jersey pays New Jersey unemployment, workforce, disability and family leave, and no New York disability or paid family leave; a New Jersey job's coverage does not depend on residence (`research/18` S33, S37, section 6; `research/20` S5 43:21-19 (i)(2), (5), 43:21-27 (b), S18, section 7). `workInYonkers` has no payroll effect. No New York City or MCTMT payroll tax is withheld from employees (`research/19` S16, S17, A4).

| Tax | Who | Base |
|---|---|---|
| Social Security | NY and NJ workers | 6.2% of Social Security wages up to the wage base |
| Medicare | NY and NJ workers | 1.45% of Medicare wages (Additional Medicare is federal, section 6) |
| NY disability (SDI) | NY worker | flat weekly cap |
| NY paid family leave | NY worker | gross salary |
| NJ unemployment + workforce (reported together) | NJ worker | gross salary |
| NJ disability, NJ family leave | NJ worker | gross salary |

New York takes no unemployment contribution from an employee: "The law forbids you to deduct any part of your Unemployment Insurance contribution from an employee's pay" (NY Department of Labor, IA 318D, `research/34` Y62); the page says so under "Paycheck taxes" (20.8.12 PN1).

## 8. New York rules

### 8A. Nonresident return IT-203 (NJ home)

Forms: IT-203, IT-196, IT-215, IT-216. Each New York return (section 1 table) runs the full flow below on its own people and amounts: Federal amount column = that return's federal figures, New York column = that return's NY source wages (`research/16` S1 p.8, implementation note 2). If no person on a return works in NY, that return has no New York return: every `ny_` amount of it is 0 (including withheld and balance) and its `ny_itemizes` is false; New York withholding entered there is shown as 0 with the warning `NY withholding entered but neither spouse works in NY; NY amounts shown as 0.` Status amounts come from `PARAMS[year].ny.byStatus[status]`. A New York return whose federal amount or New York source income is 0 or less reports `ny_federal_agi` and `ny_source_income` and 0 on every other `ny_` line (deduction, exemptions, taxable income, tax before credits, credits, base tax, income percentage, tax); on a separate return its `ny_itemizes` equals the pair choice when both spouses have work state "NY" and is false otherwise, and it adds 0 tax to both cases of the pair computation.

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
| Line 53 | The return's Yonkers earnings tax (section 8E.2) for Yonkers workers on the return (`research/16` S1 line 53, S7, section 7; `research/19` S24). Reported as `yonkers_earnings_tax`, not inside `ny_tax` |
| Provisional year | When `PARAMS[year].ny.provisional` is true (2026, 2027), the engine warns `Provisional: NY Y forms not yet published; NY Y computed from enacted law.`, where Y is the four-digit tax year being computed (for 2026 the text is unchanged), and the page shows "provisional: NY Y forms not yet published" (Next year 24) |

By status (the table above is the joint rule):

| Topic | single (status 1) | hoh (status 4) | separate (status 3) | Source |
|---|---|---|---|---|
| Method choice | as joint: NYAGI at most 107,650 and taxable income under 65,000: Tax Table emulation; NYAGI at most 107,650 and taxable income 65,000 or more: status schedule; NYAGI over 107,650: status worksheets | same | same | `research/16` S1 p.39, section 2.1 |
| Tax Table emulation | Single and separate share one column. Bands: 0-13, 13-25, 25-50, 50-100, then 50 wide to 65,000; tax at the band midpoint from the status schedule using the published whole-dollar bases (340, 484, 600, 4,271 in 2025), round half up | own column, published bases (512, 730, 901, 5,672 in 2025) | as single | `research/16` S3 (all 1,302 rows: 0 mismatches with published bases). 2026: the same method with the 2026 published schedule bases; the 2026 tables are not published yet |
| Rate schedule (65,000 and over) | single/separate schedule, published bases, round half up | head of household schedule | as single | `research/16` S1 p.40, S8 p.10, S9, section 2.2 |
| Worksheets (NYAGI over 107,650) | first worksheet (WS7) when taxable income at most 215,400: L3 = TI x flat rate; NYAGI 157,650 or more: line 38 = round(L3); else L4 = schedule(TI) in cents, L5 = L3 - L4, L7 = round4((NYAGI - 107,650) / 50,000), line 38 = round(L4 + L5 x L7). Recapture worksheets (WS8 to WS10): line 38 = round(schedule(TI) + RB + IB x round4(min(NYAGI - start, 50,000) / 50,000)), rows by taxable income band. NYAGI over 25,000,000: round(TI x 10.9%) | same with WS12 to WS16 (first worksheet when TI at most 269,300) | as single (WS7 to WS11) | `research/16` S1 pp.43-46, S8, S12 (d-4), (d-5), section 2.3, worked numbers. The 2026 first worksheet uses the published flat rate 5.90% (IT-2105-I 2026), not the statute's whole-dollar incremental benefit, as the joint 2026 worksheet does (5.40%) |
| Standard deduction | 8,000 | 11,200 | 8,000 | `research/16` S1 p.19, S8 p.2 |
| Standard vs itemized (line 33) | larger of the two (joint rule) | same | Pair rule below when both spouses have a New York return; a spouse whose partner has no New York return takes the larger of the two (the both-or-neither rule binds only spouses "both of whom are required to file") | `research/16` S1 p.19, S4 p.1, S15 615(b)(1) |
| IT-196 inputs | the filer's | same | this return's state and local income tax paid (section 6 row), property tax share, mortgage share, donation share; no SALT cap (as joint) | `research/16` S4 Table 1, p.2; `research/17` S23 |
| IT-196 line 40 limit starts (federal AGI over) | 340,700 | 374,800 | 204,400 | `research/16` S4 p.18. 2026: the 2025 values, as for joint, until the 2026 IT-196 instructions are published |
| IT-196 line 41 worksheet 2 threshold | same as line 40 | same | same | `research/16` S4 p.19 |
| IT-196 line 46 worksheet 3 line 2 | 100,000 | 150,000 | 100,000 | `research/16` S4 p.20, S15 615(f)(1) |
| IT-196 line 46 worksheet 4, line 47 | as joint | as joint | as joint | `research/16` S4, S15 |
| Dependent exemption | 1,000 per dependent on this return | same | same, own claimed dependents | `research/16` S1 p.19, S17 616 |
| Household credit (line 39) | Table 1, income = this return's federal AGI (IT-203 line 19 Federal column); no credit over 28,000 | Table 2 (the joint table), household size = dependents + 1 | Table 3, income = Spouse 1 federal AGI + Spouse 2 federal AGI (both returns, whether or not the other spouse files a New York return), household size = dependents on both returns + 2; each New York return gets the Table 3 amount, except a New York return whose federal amount or New York source income is 0 or less, which reports 0 like every other line of it (section 8A introduction; tax effect 0, `research/24` row 2) | `research/16` S1 p.20 (page image), notes 1 to 4, S16 606(b), section 4; `research/17` answer item 2 |
| Household credit cap | not more than line 38 (joint rule) | same | same, per return | `research/16` S16 606(b)(1) |
| IT-216 (2025) | as joint, except line 7 = the filer's own earned income (line 6 again); Worksheet 1 maximum 5,000 | same | 0 (not "considered unmarried") | `research/16` S6, section 5 |
| IT-216 (2026) | 0 (full-year nonresident; joint rule) | 0 | 0 | `research/16` S10, S16 |
| IT-215 | 30% x this return's federal EIC, minus min(household credit, Worksheet B line 5); floor 0 (joint rule) | same | federal EIC is 0, so 0 | `research/16` S5, S16 606(d) |
| Income percentage | this return's line 31 NY / Federal, 4 decimals, no cap | same | same, own return | `research/16` S1 p.21, section 6 |
| 2026 provisional note | as joint | same | same | |

Separate pair rule (New York, NJ home), only when both spouses have a New York return: each pass computes both New York returns twice, (a) both standard (8,000 each), (b) both itemize (IT-196 line 49 each, even when smaller). Choose the case with the lower `ny_tax` of return A + `ny_tax` of return B. Equal: (a). The comparison is New York State tax only, even when a spouse owes the Yonkers earnings tax (Homes 14). Independent of the federal choice and of New Jersey (`research/16` S1 p.19 line 33 "greater tax benefit", S4 line 49; `research/17` row 7).

### 8B. Resident return IT-201 (NY home)

Every NY-home return has an IT-201. Status numbers and status amounts as section 8A (`research/18` S1 item A). Each line, in order:

| Line | Rule | Source |
|---|---|---|
| 1 | Form 1040 line 1z of the return | `research/18` S2 lines 1-19 |
| 19 | federal AGI of the return | `research/18` S1 |
| 20 to 32 | 0 (no in-scope addition or subtraction; Treasury and other states' bond interest not modelled, Homes 2) | `research/18` section 1, S14 |
| 33 New York AGI | line 19 | `research/18` S1 |
| 34 deduction | larger of the status standard deduction and IT-196 line 49, ties and IT-196 exactly as the IT-203 rules (IT-196 lines 5 to 49, section 8A, with line 5 per section 6). Separate: the New York pair rule below | `research/18` S2 line 34, S4, S5, section 2.2 |
| 35 | max(0, line 33 - line 34) | `research/18` S1 |
| 36 | 1,000 x dependents on the return | `research/18` S1, S24 |
| 37, 38 taxable income | max(0, line 35 - line 36), the same number on both lines (form: "Enter this amount on both line 37 and line 38") | `research/18` S2 lines 37-38 |
| 39 tax | the IT-203 base-tax method of section 8A for the status (Tax Table emulation, rate schedule, or tax computation worksheets, chosen by line 33 and line 38 in place of IT-203 lines 32 and 37). Same function, same parameters, same 2026 choices | `research/18` S2 line 39, section 3; `research/16` section 2 |
| 40 household credit | min(table amount, line 39); table by status, income and household size exactly as the IT-203 household credit of section 8A (Table 1 single, Table 2 joint and hoh, Table 3 separate on combined federal AGI of both spouses and dependents on both returns + 2) | `research/18` S2 line 40, section 4.1 |
| 41 resident credit | IT-112-R line 34 (section 8C); 0 when the return has no NJ-1040NR | `research/18` S2 line 41, S13 |
| 42 | 0 | `research/18` section 1 |
| 43 | line 40 + line 41 | IT-201 line 43 "Add lines 40, 41, and 42" |
| 44 | max(0, line 39 - line 43) | `research/18` S1 |
| 46 | line 44 (line 45 is 0) | `research/18` S1 |
| 63 Empire State child credit | section 8B.1 | `research/18` S6, S7, S16, S25 |
| 64 state child and dependent care credit | 2025: section 8B.3; 2026: section 8B.4 | `research/18` S10, S11, S17 |
| 65 earned income credit | section 8B.2 | `research/18` S8, S9, S20 |

`ny_tax` (NY home) = line 46 - line 63 - line 64 (state part) - line 65. May be negative (refundable credits, `research/18` section 1 "Result for the calculator").

Line 40 (and city line 48) is entered on the form at the full table amount, and lines 44 and 49 floor at 0 ("if line 43 is more than line 39, enter 0"). The calculation caps line 40 at line 39 and line 48 at line 47a instead; every result is the same (IT-112-R line 25, IT-215 line 15 and IT-270 read only values that the cap leaves unchanged), and `ny_household_credit` / `nyc_household_credit` report the capped amount.

Remaining IT-201 lines (2025 IT-201 pages 3 and 4, checked line by line). Lines 2 to 18 are not built (nothing reads them; IT-112-R uses the totals). Lines that are 0 in scope: 42, 45, 50, 51, 53, 54a to 54e (MCTMT, self-employment only), 57, 59 (sales and use tax, "do not leave blank": 0), 60, 66, 67, 68, 71, 75. Derived lines: 49 = max(0, 47a - 48); 52 = 49; 54 = 52; 58 = 54 + 55 + 56 (form: "add lines 54 and 54e through 57"); 61 = 62 = 46 + 58; lines 63, 64, 65, 69, 69a, 70, 70a are all in the payments block (refundable in full; line 76 "add lines 63 through 75"); lines 72 to 74 are the withholding of section 10. The split into `ny_tax`, `nyc_tax` and `yonkers_tax` is a presentation of line 62 less the refundable credits (home invariant 15).

New York pair rule (separate, NY home): both spouses always have an IT-201, so the both-itemize-or-neither rule always applies (`research/18` S2 line 34, S5; `research/16` S15). Each pass computes both returns twice, (a) both standard, (b) both itemize (IT-196 line 49 each, even when smaller), each case carried through sections 8B to 8E for both returns. Choose the case with the lower sum over both returns of `ny_tax` + `nyc_tax` + `yonkers_tax`. Equal: (a). Independent of the federal choice (Homes 14).

#### 8B.1 Empire State child credit (IT-213), refundable, NY home only

| Line | Rule | Source |
|---|---|---|
| 1, 2 | children on the return aged 3 or younger at year end x 1,000 | `research/18` S6, S16 606(c-1)(1-a) "aged three or younger" |
| 3, 4 | children on the return aged 4 to 16 x `escc.olderChild` (330 in 2025, 500 in 2026) | `research/18` S6, S16, S25 |
| 5 | line 2 + line 4 | S6 |
| 6 | floor(federal AGI / 1,000) x 1,000; 0 if negative (IT-213-I: "Round down ... decrease $35,999 to $35,000") | `research/18` S7 line 6 |
| 7 | max(0, line 6 - status threshold) | S6 line 7 |
| 8 | round(line 7 x 0.0165); line 7 is whole thousands, so the raw value ends in .50 for an odd count, which rounds up (IT-201-I p.2: whole dollars on "any credit forms", "Increase amounts that are 50 cents or more to the next dollar") | S6 line 8 |
| 9 credit | max(0, line 5 - line 8) | S6, S7 line 9 |

Separate: each return counts its own claimed children, threshold 55,000 (`research/18` S16 (C)(iii)). NJ home: 0 (full-year residents only, `research/18` S7, S25), except inside the resident basis of section 8E.3.

#### 8B.2 Earned income credit (IT-215), refundable

L12 = round(0.30 x federal EIC of the return); Worksheet B line 5 = max(0, line 39 - IT-112-R line 30); L15 = min(Worksheet B line 5, line 40); credit = max(0, L12 - L15) (`research/18` S8, S9 "Enter the amount from Form IT-112-R ... line 30", section 4.3; the printed line, Homes 13). Federal EIC 0 (including every separate return) gives 0. The investment income gate is the federal one (`research/18` S8 line 2). Refundable in full (`research/18` S20).

#### 8B.3 Child and dependent care credit, 2025 (IT-216), refundable

The IT-216 computation of section 8A (by status: separate 0, one-person line 7 = own earned income), with line 9 = IT-201 line 19 and line 13 = IT-201 line 33; earned income = each person's federal wages (`research/18` S10, S11 "the amount shown on Form IT-201, line 1"). Line 14 is IT-201 line 64 (state part) and is paid in full (`research/18` S26 "full-year residents ... fully refundable").

#### 8B.4 Child and dependent care credit, 2026 (Tax Law 606(c-2)), refundable

Applies when `PARAMS[year].ny.care.standalone` is true (2026). NJ home: 0 (resident only), except inside the resident basis of section 8E.3. Rules from the statute; no 2026 form exists (Homes 5, Homes 6).

| Step | Rule | Source |
|---|---|---|
| Eligible | NY home, status not separate (separate filers here are not "considered unmarried") | `research/18` S17 (c-2)(1)(A) |
| Qualifying individuals | dependents on the return under 13 | S17 (B) |
| Whole dollars first | the qualifying expenses (`childcare` on the return) and the dependent care FSA amount after clamps are each rounded half up to whole dollars before any cap or rate, as IT-216 enters whole dollars (Homes 6) | |
| Expenses | E = max(0, expenses - dependent care FSA amount); amounts paid from a dependent care account are excluded (statute text: "paid from funds provided by a government entity, dependent care account") | S17 (D)(ii) |
| Cap | min(E, cap by count: 3,000 / 6,000 / 7,500 / 8,500 / 9,000 for 1 / 2 / 3 / 4 / 5+), then not above earned income: one person's federal wages; joint: the lesser of the two spouses' federal wages. No earned income deemed for a non-working spouse (Homes 6) | S17 (D)(iii), (C) |
| Percentage | p = max(0.04, 0.55 - 0.0000025 x max(0, line 33 - 15,000)), not rounded. The statute says "twenty-five hundred thousandths of a percentage point for each dollar", that is 0.00025 points = 0.0000025 as a fraction; the State Comptroller's SFY 2027 Executive Budget report, p.13 Figure 11, states "phased down to 4 percent for incomes of $219,000 or more" (`OSC-SFY27` in `docs/sources.md`), which only this reading gives (Homes 5) | S17 (E) |
| Credit before reduction | round(capped expenses x p) | S17 (3) |
| High-income reduction | 20 x floor(max(0, line 33 - 750,000) / 1,000) (Homes 6) | S17 (3) |
| Credit | max(0, credit before reduction - high-income reduction) | |

No dependent under 13: 0.

### 8C. Resident credit for tax paid to New Jersey (IT-112-R)

Computed on an IT-201 whose return has an NJ-1040NR (section 9B). Separate: only on the return of the spouse who files the NJ-1040NR (`research/18` S13). Whole dollars.

| Line | Rule | Source |
|---|---|---|
| 22 column A | IT-201 line 33 | `research/18` S12, S13 line 20 |
| 22 column B | round(raw federal wages of the return's people who work in New Jersey). Interest, dividends and gains never count. Section 125 amounts New Jersey taxes but New York does not are left out because the measure is federal wages (Homes 12) | `research/18` S13 "Do not enter in column A or B any income that is taxable to the other taxing authority but not taxable to New York State", S30 |
| 24 | New Jersey tax imposed after New Jersey credits, less the New Jersey tax on income New York does not tax: round(L47 x min(1, line 22 column B / NJ-1040NR line 29 column B)), L47 = NJ-1040NR line 47 of the return (`nj_total_tax`, at least 0); L47 when line 29 column B is 0. This removes the New Jersey tax on New Jersey wages New York does not tax (health premiums, health FSA, payroll HSA, dependent care FSA) (Homes 26) | `research/18` S13 line 24; IT-112-R-I 2025 p.2 line 24: "Do not include use tax or the tax on income that is taxed by the other taxing authority but is not taxed by New York State" (`IT112RI-25`) |
| 25 | IT-201 line 39 - line 40 | S13 line 25 |
| 26 | round4(column B / column A); 0 when column A is 0 or less (Homes 13); not capped at 1 | S13 line 26 |
| 27 | round(line 25 x line 26) | S12 |
| 28, 30 | min(line 24, line 27) | S12 |
| 31, 32, 33 | line 31 = IT-201 line 39; line 32 = IT-201 line 40; line 33 = line 31 - line 32 | S12, S13 line 32 (household credit first) |
| 34 | min(line 30, line 33) = IT-201 line 41 | S12, S13 line 34 |

Nonrefundable. Never reduces New York City tax (section 8D); reduces the Yonkers surcharge through IT-201 line 46 (`research/19` A3).

### 8D. New York City resident tax (NYC home)

Per return. All other homes: every `nyc_` amount 0 except `nyc_withheld` and `nyc_balance` (section 10).

| Line | Rule | Source |
|---|---|---|
| 47 city taxable income | IT-201 line 38 | `research/19` S1 line 47 |
| 47a tax | line 47 under 65,000: Tax Table emulation; else round(schedule(line 47)). Schedule by status (single and separate share one; joint; hoh), published whole-dollar bases (section 14.9). No worksheet, no recapture, no AGI test | `research/19` S1 line 47a, p.40, S2 |
| Tax Table emulation | bands [0, 18), [18, 25), [25, 50), [50, 100), then 50 wide ("at least / but less than") up to 65,000; tax = round(schedule(band midpoint)), midpoint = (band start + band end) / 2, published bases. Reproduces all 1,302 rows x 3 columns of the 2025 table | `research/19` S2 reproduction check, implementation note 2 |
| 48 household credit | min(table amount, line 47a). Table 4 single (federal AGI), table 5 joint and hoh (federal AGI; size = dependents + 2 joint, + 1 hoh), table 6 separate (federal AGI of both spouses, dependents on both returns + 2) | `research/19` S1 line 48, A2a |
| 49, 52, 54 | line 54 = max(0, line 47a - line 48) (lines 50, 51, 53 are 0) | `research/19` S1b, implementation note 4 |
| 69 school tax credit, fixed | 63 (single, hoh, separate) or 125 (joint) when federal AGI of the return is at most 250,000, else 0 (the form's "income" is federal AGI minus taxable IRA distributions; no IRA input, so federal AGI). Separate: own federal AGI (Homes 18) | `research/19` S1 line 69, A2b |
| 69a school tax credit, rate reduction | 0 when the return's income is above 500,000, and 0 when line 47 is above 500,000; "income" is the same amount line 69 uses (federal AGI, IT-201 line 19; separate: each spouse's own). Income of exactly 500,000 still qualifies. Otherwise: line 47 at most T1: round(0.00171 x line 47); else round(base + 0.00228 x (line 47 - T1)); T1 / base by status (section 14.9) (Homes 27) | `research/19` S1 line 69a, A2c; IT-201-I 2025 line 69a "or your income (see below) is more than $500,000, you do not qualify to claim this credit"; `research/26` section 5 |
| 70 city earned income credit | round(federal EIC x rate(IT-201 line 33)), rate per section 14.9; 0 when federal EIC is 0 | `research/19` S3, A2d |
| 64 city part (IT-216 line 24), 2025 | when federal AGI at most 30,000 and the return has a dependent under 4 and a state care credit above 0: L4 = round4(min(1, E4 / E)), E = IT-216 line 3a (total expenses), E4 = IT-216 line 23 ("the portion of the total expenses from line 3a that was paid for children under 4 years old"; IT-216-I Worksheet 2 line 4 "Divide line 2 by line 3"). The input holds one childcare total, so expenses are taken as split equally among the return's dependents under 13: E4 / E = dependents under 4 / dependents under 13 (Homes 15); L5 = state credit (IT-216 line 14) x L4, cents kept; L7 = round(L5 x pct(federal AGI)), pct per section 14.9; else 0 | `research/19` S4 Worksheet 2, A2e |
| 64 city part, 2026 | same steps with the 2026 state credit (section 8B.4) as L1, same percentage table (Homes 16) | `research/19` S9 |
| 70a income tax elimination credit | section 8D.1 | `research/19` S5, S7, S8 |

`nyc_tax` = line 54 - line 64 city part - line 69 - line 69a - line 70 - line 70a. May be negative.

The New York resident credit (IT-112-R) never applies to any city line (`research/19` A3). A city resident who works in Yonkers also owes the Yonkers earnings tax, with no credit between the two (`research/19` B3).

#### 8D.1 Income tax elimination credit (IT-270)

| Step | Rule | Source |
|---|---|---|
| Gates | at least one dependent on the return; investment income of the return at most 10,000; line 54 above 0; otherwise 0. Investment income is the form's own lines: taxable interest (Form 1040 line 2b), ordinary dividends (line 3b) and capital gain net income (line 7) if more than zero, each as its rounded form line, not the `investment_income` display value (Homes 18) | `research/19` S5 lines A to E, S8 (D) |
| Threshold | by table (joint table; single, hoh and separate table) and number of dependents on the return, section 14.9. Separate: own return's federal AGI and dependents (Homes 18) | S5 line 2, S8 (B) |
| Excess | max(0, federal AGI - threshold); above 5,000: credit 0 | S5 line 3 |
| Fraction | round4((5,000 - excess) / 5,000) | S5 line 5 |
| Base | line 54 - line 64 city part - line 70; at most 0: credit 0 (Homes 18) | S5 lines 6 to 10 |
| Credit | round(base x fraction) | S5 line 11 |

### 8E. Yonkers

#### 8E.1 Resident surcharge (Yonkers home, IT-201 line 55)

Per return. m = IT-201 line 46 - line 63 - line 64 (state part) - line 65 (worksheet lines c, f, g, h, i, k are 0 in scope; h is 0 because a Yonkers resident is not a city resident). Line 55 = round(max(0, m) x `yonkers.surchargeRate`) when line 46 is above 0, else 0 (Homes 8; `research/19` S1 line 55, B1, implementation note 8). The New York resident credit lowers it through line 46.

#### 8E.2 Nonresident earnings tax (Form Y-203)

For each Yonkers worker (any home other than Yonkers), on that person's return (`research/19` S23, B2; `research/16` S7):

| Line | Rule |
|---|---|
| 1, 3, 3b | round(raw Yonkers wages) |
| 4 exclusion (12 months) | line 3b at most 10,000: 3,000; at most 20,000: 2,000; at most 30,000: 1,000; above 30,000: 0 |
| 5 | max(0, line 3b - line 4) |
| 6 | round(line 5 x `yonkers.earningsRate`) |

Return total before the cap: sum of line 6 over the return's Yonkers workers (joint: both spouses' Y-203 added, `research/19` S23). Cap: the return's Yonkers earnings tax = min(that sum, C), where C is the surcharge the return would owe as Yonkers residents (Homes 9, Homes 10):

| Home | C |
|---|---|
| NY, NYC | the section 8E.1 formula applied to this return's own IT-201 (h = 0) |
| NJ | the section 8E.1 formula applied to the resident-basis IT-201 of section 8E.3 |

When the cap reduces the tax, warn `Yonkers earnings tax reduced to $<amount>, the most a Yonkers resident would pay.` (`research/19` S23 "Limitation on tax").

#### 8E.3 Resident-basis IT-201 for the Yonkers cap (NJ home only)

Built from values the NJ-home return already has, on the same federal return and the same IT-196 (Homes 10):

| Line | Value |
|---|---|
| 33 | federal AGI of the return (IT-203 line 32 federal column; no New York adjustment in scope). Read by 8B.4 in 2026 |
| 39 | `ny_tax_before_credits` of the return (the IT-203 resident-basis tax; the same function as IT-201 line 39) |
| 40 | the IT-203 household credit of the return (same table, same cap) |
| 41 | 0. A simplification: a resident couple with a New Jersey worker would claim IT-112-R here, so this can only make C higher, never lower (Y-203-I 2025 p.2: "Use the instructions for Form IT-201 to figure your tax liability as a Yonkers resident") |
| 46 | max(0, line 39 - line 40) |
| 63 | section 8B.1 on the return, as if a NY home |
| 64 | 2025: the IT-216 credit of the return (the same value as its IT-203 credit); 2026: section 8B.4 as if a NY home |
| 65 | section 8B.2 with IT-112-R line 30 = 0 (the same value as its IT-203 IT-215 credit) |

The "NJ home: 0" rules of sections 8B.1 and 8B.4 do not apply inside this resident basis.

## 9. New Jersey rules

### 9A. Resident return NJ-1040 (NJ home)

Forms: NJ-1040, Schedule NJ-COJ, Worksheets H and I. Each return runs the full flow below on its own people and amounts. Status amounts come from `PARAMS[year].nj.byStatus[status]`.

| Topic | Rule |
|---|---|
| Wages | All of a resident's wages wherever earned (section 4) |
| Tax computation | Tax Table emulation below $100,000 taxable income; rate schedule above |
| Tax Table $70,000 to $80,000 | Cells follow the cumulative brackets: 1,295 + 3.5% of the excess over 70,000, that is 3.5% x row midpoint - 1,155 (example: row 70,100 to 70,150 = 1,299), not the printed subtraction of 1,154.50. Other bands unchanged. The whole MFJ column must match the official table (2025: `nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf`; 2026: `nj.gov/treasury/taxation/pdf/current/1040i.pdf`) |
| No-tax threshold | NJ gross income (line 29) of $20,000 or less: line 43 tax = 0 even with positive taxable income (N.J.S.A. 54A:2-4; 20,000 pays 0, 20,001 pays the full table amount). `nj_taxable_income` is still reported as computed (line 42) |
| Credit for tax paid to NY (NJ-COJ) | Line 1 per section 5 (income NY actually taxed, capped at the NJ amount); ratio to 7 decimals; credit = lesser of the limit and NY tax; never more than line 43 (so 0 under the no-tax threshold). With Yonkers earnings tax, the schedules below |
| Property tax | Worksheet I picks the property tax deduction or the $50 credit (Worksheets H and I per `research/09` item 9). Both require `propertyTax` above 0 and line 29 more than $20,000; otherwise deduction 0, credit 0, `nj_uses_property_deduction` false (with `propertyTax` 0 or blank the return gets neither the deduction nor the $50 credit) |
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

Schedule NJ-COJ with Yonkers earnings tax. When the return's Yonkers earnings tax (section 8E.2, after the cap) is above 0, New Jersey also credits it: Yonkers is "a political subdivision ... of any state other than New Jersey" (`research/19` S25, B3; S26 "Same Income Taxed by More Than One Jurisdiction"; GIT-3W p.4). New Jersey wants one schedule per amount of income taxed by the same set of places (NJ-1040-I 2025 p.32: "if the jurisdictions tax different amounts of income, complete a separate Schedule NJ-COJ for each amount. On the first schedule, include the income amount taxed by both jurisdictions. On the second schedule, include only the difference in the two amounts"). So the first schedule holds the income taxed by both New York State and Yonkers, and the second holds the difference: the rest of the income New York State taxes. There is never a Yonkers-only schedule, since that would report the same wages twice (GIT-3W p.5: "You can report income only once on the Schedule NJ-COJ"; `research/28` Part 1; Homes 11).

Let W_NY = the IT-203 New York column wage amount of the return, L1 = the NJ-COJ line 1 of section 5, Y = the return's Yonkers earnings tax, T = `ny_tax` of the return.

| Item | Rule |
|---|---|
| Yonkers-taxed income | L1Y = min(round(raw federal wages of the return's Yonkers workers), round(raw NJ wages of the return's Yonkers workers)), measured before the Y-203 exclusion (Homes 11; still an open question in `docs/decisions.md`). W_Y = round(raw federal wages of the return's Yonkers workers) |
| New York tax on that income | TY = round(T x L1Y / W_NY); 0 when W_NY is 0 (GIT-3W p.7: "divide the amount of income on line 1 by the total amount of income taxed by that jurisdiction. Apply the resulting percentage to the total tax paid") |
| Schedule 1 (income taxed by New York State and Yonkers) | line 1 = L1Y; box 9a = TY + round(Y x L1Y / W_Y) (0 for the Yonkers part when W_Y is 0) |
| Schedule 2 (income taxed by New York State only) | only when L1 - L1Y above 0: line 1 = L1 - L1Y; box 9a = round(T x (L1 - L1Y) / W_NY), 0 when W_NY is 0 |
| Each schedule | the NJ-COJ steps above on its own line 1 (ratio to line 29 at 7 decimals, limit from line 43, credit = lesser of limit and box 9a). Box 9a is final as given above: the single-schedule box 9a proration step (line 1 below the income the other state taxed) is not applied again. T is used as computed (unfloored). Both schedules are computed in both Worksheet I columns, as the single schedule is |
| `nj_coj_credit` | min(line 43, sum of the schedules' credits) |
| `nj_income_taxed_by_ny` | L1 (unchanged meaning) |

When every New York worker on the return is a Yonkers worker, Schedule 2 does not exist and Schedule 1 is the single schedule with Y added to box 9a (NJ-1040-I 2025: "If you pay tax to two jurisdictions on the same income, and the jurisdictions tax the same amount of income, complete only one Schedule NJ-COJ"). With Y = 0 the rule is the single schedule. The two-schedule split follows NJ-1040-I 2025 pp.32-33 and GIT-3W Example 9 (one schedule for income taxed by both, one for the excess).

### 9B. Nonresident return NJ-1040NR (NY home)

One NJ-1040NR per return that has a person with `workState` "NJ". Status: the federal status (Homes 1). Separate: one per spouse who works in New Jersey, status 3, own income only; the other spouse files none (`research/20` S5 54A:8-3.1 b., section 6). No return: every `nj_` amount 0 and `nj_uses_property_deduction` false; `nj_withheld` and `nj_balance` per section 10.

| Line | Rule | Source |
|---|---|---|
| 15 to 19 column A | section 5 (NJ wages of every person on the return, wherever they work; interest; ordinary dividends; gains, 0 if negative) | `research/20` S1 line 15, section 2, 2a |
| 15 column B | section 5 (NJ wages of the return's New Jersey workers). Lines 16, 17, 19 column B: 0 | `research/20` S1 lines 16, 17, 19, S5 54A:5-8 |
| 29A, 29B | sum of the column's lines | `research/20` S1 line 29 |
| No-tax threshold | 29A at most the status threshold (10,000 single and separate; 20,000 joint and hoh, the resident `noTaxGrossThreshold`): lines 39, 40, 42 = 0 | `research/20` section 1, S5 54A:2-4 |
| 30, 38 exemptions | the resident NJ-1040 exemption amount for the status and the return's people and dependents (1,000 self, 1,000 spouse on a joint return, 1,500 per dependent, 1,000 per dependent student) | `research/20` section 3, S5 54A:3-1 |
| 39 | max(0, 29A - line 38) | S1 line 39 |
| 40 | the New Jersey resident tax function for the status (Tax Table emulation below 100,000 including the 70,000 to 80,000 correction in the "2, 4, or 5" column; rate schedule at 100,000 and above), whole dollars (Homes 20) | `research/20` section 4, S2 table rows |
| 41 | round4(29B / 29A); 0 when 29A is 0 or less (Homes 20); at most 1 in scope | S1 line 41 |
| 42, 47, 49 | round(line 40 x line 41) (Homes 20); no credits | S1 lines 42 to 49 |

No property tax deduction or credit, no New Jersey EITC, child tax credit, care credit, or credit for tax paid to other jurisdictions on this return (`research/20` section 5, S3). `nj_total_tax` = line 49.

## 10. Withholding and balances

Applied per return to the people on it, for each jurisdiction.

| Case | joint | single, hoh | separate |
|---|---|---|---|
| The return's entries null for a jurisdiction | both spouses' entries null: assumed, `*_withheld` = max(0, that jurisdiction's tax); for federal max(0, `fed_total_tax` - `fed_addl_medicare_withheld`). So a negative tax shows as a refund. The page labels the balance "assumed" only in this case | the filer's entry null: the same assumption on the return | that spouse's entry null: the same assumption on that spouse's return |
| An entry is a number | nulls count as 0; `*_withheld` = round(sum of both entries, raw cents) | round(entry) | round(that spouse's entry) |
| No New York return (NJ home) | `ny_withheld` and `ny_balance` 0 | same | same, per return |
| `fed_balance` | `fed_total_tax` - `fed_withheld` - `fed_addl_medicare_withheld` - `fed_excess_ss_credit` (positive = owed, negative = refund; the last term is 0 when the key is absent, and carries cents, section 17.5) | same, per return | same, per return |
| `ny_balance`, `nyc_balance`, `yonkers_balance`, `nj_balance` | that jurisdiction's tax - reported `*_withheld` | same, per return | same, per return |

By jurisdiction:

| Jurisdiction | Tax | Withheld | Balance |
|---|---|---|---|
| New York State | `ny_tax` (IT-203 or IT-201) | the table above; at a NY home the return always has a New York return | `ny_tax` - `ny_withheld` |
| New York City | `nyc_tax` (0 outside a NYC home) | the table above with `nyc_tax` | `nyc_tax` - `nyc_withheld` |
| Yonkers | `yonkers_tax` = `yonkers_surcharge` + `yonkers_earnings_tax` | the table above with `yonkers_tax` | `yonkers_tax` - `yonkers_withheld` |
| New Jersey | `nj_total_tax` (NJ-1040 or NJ-1040NR) | the table above. NY home with no NJ-1040NR on the return: round(sum of entries), nulls 0, so a number entered is refunded (Homes 22) | `nj_total_tax` - `nj_withheld` |

The asymmetry is on purpose (Homes 22): at a NJ home, New York withholding with no New York worker is shown as 0 (section 8A); at a NY home, New Jersey withholding with no New Jersey worker is refunded and warned (section 3 check 19). City and Yonkers withholding entered at a home or on a return with no such tax is refunded (`research/16` S1: file "to claim a refund of any New York State, New York City, or Yonkers income taxes withheld"), with the warnings of section 3 checks 17 and 18.

The page labels a separate household balance "assumed" when it is assumed on either return. For separate the page sends each spouse's own withholding (for joint it puts household totals on `spouses[0]`).

## 11. Outputs

Result: `{ filingStatus, home, values: {...}, warnings: [strings], detail }`, plus `returns` for separate, plus `withholdingPlan` only when the helper is requested (section 16.9). `filingStatus` is the status used after section 3 check 0; `home` is the home used after check 0b. The engine's `detail` holds free-form intermediate form lines for audit; the reference need not return it, except `detail.pairChoice` for separate (below). All amounts are whole dollars except `ny_income_pct`, `nj_nr_income_pct` and `effective_rate` (fractions, 4 decimals) and the cent amounts of section 17.6 (`fed_excess_ss_credit`, `_a`, `_b`, and `fed_balance` when the credit has cents). Booleans are marked. Every key exists at every home; the "NJ home value" or "NY home value" columns below say what it holds there.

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
| `fed_excess_ss_credit`, `fed_excess_ss_credit_a`, `fed_excess_ss_credit_b` | Schedule 3 line 11, per return and per person, in cents; present only when a box is entered; placed after `fed_withheld`, before `fed_balance` (section 17.6) |

Payroll (suffix `_a`, `_b` per spouse): `ss`, `medicare` (1.45% only), `ny_sdi`, `ny_pfl`, `nj_ui` (unemployment + workforce), `nj_tdi`, `nj_fli`. `payroll_total` = sum of all of these (excludes Additional Medicare).

New York (NJ home: IT-203): `ny_federal_agi`, `ny_source_income`, `ny_deduction`, `ny_itemizes` (bool), `ny_exemptions`, `ny_taxable_income`, `ny_tax_before_credits` (resident-basis tax including recapture), `ny_credits`, `ny_base_tax`, `ny_income_pct` (4 decimals), `ny_tax`, `ny_withheld`, `ny_balance`.

New Jersey (NJ home: NJ-1040): `nj_gross_income` (line 29), `nj_exemptions`, `nj_property_deduction`, `nj_uses_property_deduction` (bool), `nj_taxable_income` (line 42), `nj_tax_before_credits` (line 43), `nj_coj_credit`, `nj_property_credit`, `nj_ctc`, `nj_eitc`, `nj_care_credit`, `nj_total_tax` (after all credits, may be negative), `nj_withheld`, `nj_balance`.

Existing keys at a NY home:

| Key | NY home value |
|---|---|
| `ny_federal_agi` | IT-201 line 19 |
| `ny_source_income` | IT-201 line 33 (all income New York taxes) |
| `ny_deduction`, `ny_itemizes`, `ny_exemptions`, `ny_taxable_income` | IT-201 lines 34, 34 choice, 36, 38 |
| `ny_tax_before_credits` | IT-201 line 39 |
| `ny_credits` | nonrefundable credits used: line 39 - line 44 |
| `ny_base_tax` | IT-201 line 46 |
| `ny_income_pct` | null |
| `ny_tax`, `ny_withheld`, `ny_balance` | sections 8B and 10 |
| `ny_source_wages_a`, `_b` | each person's federal wages if working, else 0 (display only) |
| `nj_gross_income`, `nj_exemptions`, `nj_taxable_income`, `nj_tax_before_credits`, `nj_total_tax` | NJ-1040NR lines 29A, 30, 39, 40, 49; 0 without an NJ-1040NR. `nj_tax_before_credits` is the tax on income from everywhere before the New Jersey share (line 40); the page labels it so |
| `nj_wages_a`, `nj_wages_b` | each person's wages as New Jersey measures them, any work state (display only) |
| `nj_property_deduction`, `nj_coj_credit`, `nj_property_credit`, `nj_ctc`, `nj_eitc`, `nj_care_credit` | 0 |
| `nj_uses_property_deduction` | false |
| `nj_income_taxed_by_ny` | 0 |

Home keys (whole dollars unless noted):

| Key | Meaning | NJ home value |
|---|---|---|
| `ny_household_credit` | IT-201 line 40, capped at line 39 (section 8B) | 0 (the IT-203 credit stays inside `ny_credits`) |
| `ny_resident_credit` | IT-201 line 41 (IT-112-R line 34) | 0 |
| `ny_income_taxed_by_nj` | IT-112-R line 22 column B; 0 without IT-112-R | 0 |
| `ny_escc` | IT-201 line 63 | 0 |
| `ny_care_credit` | IT-201 line 64 state part | 0 |
| `ny_eitc` | IT-201 line 65 | 0 |
| `nj_nr_source_income` | NJ-1040NR line 29B | 0 |
| `nj_nr_income_pct` | NJ-1040NR line 41, fraction, 4 decimals; null without an NJ-1040NR and for a separate household | null |
| `nyc_taxable_income`, `nyc_tax_before_credits`, `nyc_household_credit`, `nyc_base_tax` | lines 47, 47a, 48, 54 | 0 |
| `nyc_school_credit` | line 69 + line 69a | 0 |
| `nyc_eitc`, `nyc_care_credit`, `nyc_elimination_credit` | line 70, line 64 city part, line 70a | 0 |
| `nyc_tax`, `nyc_withheld`, `nyc_balance` | sections 8D and 10 | `nyc_tax` 0; withheld and balance per section 10 (0 when nothing entered) |
| `yonkers_surcharge` | IT-201 line 55 | 0 |
| `yonkers_wages_a`, `yonkers_wages_b` | Y-203 line 3b per person; 0 if not a Yonkers worker (display only) | same rule |
| `yonkers_earnings_tax` | the return's Y-203 total after the cap (IT-201 line 56 or IT-203 line 53) | 0 without a Yonkers worker |
| `yonkers_tax`, `yonkers_withheld`, `yonkers_balance` | section 10 | 0 without a Yonkers worker or entries |

Income by state and pre-tax amounts:

| Key | Meaning | Rounding |
|---|---|---|
| `fed_wages_a`, `fed_wages_b` | Each spouse's federal wages (box 1, plus line 26 for the FSA spouse) | round(own raw amount); display only |
| `ny_source_wages_a`, `ny_source_wages_b` | Wages NY taxes as NY source; at a NJ home 0 unless that spouse works in NY | round(own raw amount); display only |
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
| `total_tax` | `fed_total_tax` + `payroll_total` + `ny_tax` + `nyc_tax` + `yonkers_tax` + `nj_total_tax` | whole dollars |
| `gross_income` | Salaries + all investment income | round(raw sum) |
| `effective_rate` | `total_tax` / `gross_income`; 0 if gross is 0 | fraction, 4 decimals |
| `take_home` | `gross_income` - `total_tax` - all 401(k), health premium, health FSA, HSA and dependent care FSA amounts (after clamps) | whole dollars |
| `donation_savings` | `total_tax` with donations = 0, minus `total_tax`; may be negative (a donation can shrink a credit NJ piggybacks on) | whole dollars |

One-person statuses: `values` has every key above with the same meaning for one person. Every `_b` key (`ss_b`, `medicare_b`, `ny_sdi_b`, `ny_pfl_b`, `nj_ui_b`, `nj_tdi_b`, `nj_fli_b`, `fed_wages_b`, `ny_source_wages_b`, `nj_wages_b`, `hsa_b`, `health_fsa_b`, `yonkers_wages_b`, and `fed_excess_ss_credit_b` when present) is 0.

Separate:

- `returns`: array of two objects, `returns[0]` for Spouse 1 and `returns[1]` for Spouse 2. Each is `{ spouse: 0 or 1, values: {...} }` where `values` has every key of a one-person result for that spouse's returns. Per-spouse keys keep the household suffix: in `returns[0].values` the `_a` keys hold Spouse 1's amounts and every `_b` key is 0; in `returns[1].values` the reverse. `payroll_total`, `total_tax`, `gross_income`, `take_home`, `effective_rate`, `donation_savings` are that return's (section 5 rounding; `donation_savings` from the same household rerun, per return).
- `values` (household):

| Keys | Household value |
|---|---|
| Every amount key not listed below, whole-dollar or cents (all `fed_`, `ny_`, `nyc_`, `yonkers_`, `nj_` amounts, payroll keys, `nj_income_taxed_by_ny`, `investment_income`, `hsa_total`, `health_fsa_total`, per-spouse display keys) | returns[0] + returns[1] |
| `gross_income` | round(raw salaries + raw investment inputs), the joint formula, so it equals the joint value for the same input |
| `total_tax` | `fed_total_tax` + `payroll_total` + `ny_tax` + `nyc_tax` + `yonkers_tax` + `nj_total_tax` of the household values |
| `take_home`, `effective_rate`, `donation_savings` | the joint formulas on the household values (`donation_savings` = household `total_tax` with donations 0 minus household `total_tax`) |
| `fed_itemizes` | same on both returns (pair rule), that value |
| `ny_itemizes`, `nj_uses_property_deduction` | true if true on either return |
| `ny_income_pct`, `nj_nr_income_pct` | null (the percentage belongs to one return; it is shown per return) |

- `warnings`: one list for the household; each string once.
- `detail`: the parts for each return under `detail.returns[0]`, `detail.returns[1]`, plus `detail.pairChoice: { federal: "standard" or "itemize", ny: "standard", "itemize" or null }` and `iterations`. At a NY home `pairChoice.ny` is the state plus city plus Yonkers choice. At a NY home each return's detail holds `it201`, `it112r`, `nyc`, `yonkers` and `nj1040nr` parts in place of `ny` and `nj`.

Page (`tax-calculator.html`): sections Federal income tax, Payroll taxes (per spouse), New York, New York City, Yonkers, New Jersey, Totals, Refund / balance due per jurisdiction (New York City and Yonkers shown only when not 0); the line "Your donations lowered total tax by $X"; the provisional 2026 notes; the Not covered note; and a "Where your income is taxed" table with rows Spouse 1 salary, Spouse 2 salary, Investment income (tagged with the work state, and Yonkers for a Yonkers job), columns Federal / New York / New York City / Yonkers / New Jersey (the New Jersey column at a NY home shows only New Jersey wages), plus the line "Taxed by both states" naming the state that gives the credit (New Jersey at a NJ home, New York at a NY home).

Page by status and home:

- A question "Where do you live?" with the four homes (all year), and "How do you file?" with the four statuses. One-person statuses hide Spouse 2 fields and the Spouse 2 rows of "Where your income is taxed". The head of household hint text is in `research/14` implementation notes ("Head of household hint and questions").
- A "This job is in Yonkers" checkbox under a New York job (not offered at a Yonkers home). New York City and Yonkers withholding fields appear only when the home or a Yonkers job makes that tax apply (Homes 3).
- Dependents: the "Under 6" group is sent at age 3. At a NY home the page also asks how many of the children under 6 are 4 or 5, and sends those at age 4, so the Empire State child credit and the city care credit see the age 4 split. Both ages are inside the New Jersey child tax credit age (5 or under) and the federal and care age tests, so NJ-home results do not depend on it (Homes 30).
- A note next to the interest field at a NY home: interest from United States Treasury bonds is counted like bank interest (Homes 2).
- Separate shows two columns, the allocation inputs (one investment share, and property tax, mortgage and donation shares, each half by default, with a note that the official rule is "what you alone paid" and that New Jersey property tax is always half each), per-spouse withholding, and the comparison "Filing jointly or separately: which costs less", made by calling `computeTaxes` twice with the same input and `filingStatus` "joint" and "separate" and comparing household `total_tax` (payroll is identical in both).
- Who claims each dependent (separate): the page tries every split of the dependents between the two spouses, sending an explicit `claimedBy` per dependent, and shows the cheapest; the engine called on its own uses the default claimant (section 2).
- Each engine warning needs a `WARNING_REWRITES` and a `WARNING_KINDS` entry.

## 12. Options

| Option | Values | Default (missing) | Effect |
|---|---|---|---|
| `ny2026CharityUsesFederalFloor` | true, false | false (the page sends false) | 2026 only: true applies the federal 0.5% floor to NY IT-196 line 16 (on IT-203, IT-201 and the resident basis of section 8E.3). No effect in 2025 |
| `niitStateTaxAllocation` | "prorate", "none" | "prorate" | Form 8960 line 9b allocation (section 6) |

No other options exist. Both apply to every return of every status at every home (`niitStateTaxAllocation` per return's Form 8960; `ny2026CharityUsesFederalFloor` per return's IT-196 line 16, using that return's federal floor).

## 13. Invariants

These hold per return, except the joint spouse swap, which applies to joint only (for one-person statuses a swap changes the filer; separate has its own, below).

- Joint spouse swap: swapping spouse A and B (all per-spouse inputs including `hsa`, `age55`, `workInYonkers` and withholding, and `dcfsa.spouse`) leaves every household-level value identical.
- HSA inputs of 0 for both spouses give the same results as omitting them.
- At a NJ home, `ny_source_wages_x` is 0 for a spouse who does not work in NY.
- Withholding "assumed" never produces a positive balance due.

Filing status invariants:

1. Joint stays joint: for every input without `filingStatus` or with "joint", `values` and `warnings` are the joint results of this spec; every joint generated household and vector recorded before filing statuses were added gives the same result. `filingStatus: "joint"` and a missing key give identical results.
2. One-person ignores Spouse 2: any `spouses[1]` content (including invalid numbers), `dcfsa.spouse`, `allocation` and `claimedBy` leave a single or hoh result unchanged.
3. Separate swap symmetry: swapping `spouses[0]` and `spouses[1]` (with every per-spouse key, including `workInYonkers` and all withholding), replacing every share s with 1 - s, flipping every `claimedBy`, `dcfsa.spouse` and `allocation.childcareSpouse` swaps `returns[0]` and `returns[1]` (with `_a` and `_b` keys exchanged) and leaves every household value identical. Holds when every `claimedBy` and `allocation.childcareSpouse` is given explicitly (the defaults break exact ties toward Spouse 1).
4. Separate household sums: every key in the first row of the section 11 separate household table equals returns[0] + returns[1].
5. Separate gross income: household `gross_income` equals the joint result's `gross_income` for the same input; household payroll keys equal the joint result's.
6. Separate pair rule: both returns have the same `fed_itemizes`; when both spouses have a New York return, both have the same `ny_itemizes`.
7. Rate identities (unit level, every year): Tax Table and rate-schedule tax (Form 1040 line 16 without the Qualified Dividends and Capital Gain Tax Worksheet) for single equals separate for every taxable income below the separate 37% start (375,800 / 384,350) (`research/14` Table 1, Tax Table columns identical, S4 rows); with that worksheet the identity holds only for taxable income at most the separate line 13 amount (300,000 / 306,850), because line 13 differs above it (`research/14` Table 4); AMT is not covered by this identity (exemption and 28% start differ, 14.1); New Jersey tax for single equals separate for every line 42 (`research/15` C1); New Jersey tax for hoh equals joint for every line 42 (`research/15` C1); New York tax for single equals separate for every NYAGI and taxable income (`research/16` S1, S3).
8. Single equals one separate return (identity useful as a test). Take a separate household at a NJ home where Spouse 2 has workState "none", salary 0, no withholding entries, every share is 1 (all investment, mortgage and donations on Spouse 1), no dependents, no dependent care FSA, no childcare, Spouse 1 Medicare wages at most 125,000, NJ wages and investment income such that return A's AGI is at most 125,000 and its federal earned income is above the single no-child EIC end (19,104 / 19,540), federal and New York both standard (return A's Schedule A line 17 below the federal standard deduction and its IT-196 line 49 below 8,000, so the federal pair rule and the single rule both pick standard), and no property tax (property tax halves only in New Jersey). Then `returns[0].values` equals the single result for Spouse 1 on every `fed_`, `nj_` and payroll key. Reason: the single and separate brackets, standard deductions, QDCG lines 6, Tax Table columns, New Jersey Table A, thresholds and exemptions are equal below those amounts (`research/14` Tables 1 to 4, 10; `research/15` sections 2 to 4). New York values also match when the New York household credit is 0 for both (single federal AGI over 28,000 and separate combined AGI over 32,000).
9. Hoh with no dependents still uses hoh amounts and carries the section 3 check 16 warning.

Home invariants:

1. NJ home unchanged: for every input with `home` missing or "NJ", no `workInYonkers` exactly `true`, and no number in `withheld.nyc` or `withheld.yonkers`, every key of the NJ-home `values` recorded before homes were added is identical, `warnings` are identical, and every home key has its NJ-home value from section 11 (every existing generated household, every vector). The only allowed changes are those of the federal and state loop rule (Homes 25).
2. `home: "NJ"` and a missing `home` give identical results.
3. No New Jersey return at a NY home without a New Jersey worker: every `nj_` amount except `nj_withheld`, `nj_balance`, `nj_wages_a` and `nj_wages_b` is 0, `nj_nr_income_pct` is null, `ny_resident_credit` is 0.
4. Resident credit bounds: `ny_resident_credit` is at most `nj_total_tax` of the same return and at most IT-201 line 39 - line 40.
5. City and Yonkers zeros: `nyc_tax` and every `nyc_` amount except withheld and balance are 0 unless home is NYC; `yonkers_surcharge` is 0 unless home is Yonkers; `yonkers_earnings_tax` is 0 at a Yonkers home and when no person is a Yonkers worker.
6. Federal independence: with every jurisdiction's withholding entered as a number on every return, every `fed_` value is identical for the four homes.
7. Same state, different city: with all withholding entered, for joint and one-person statuses (separate: only when `detail.pairChoice.ny` is the same at the homes compared, because the pair rule also weighs city and Yonkers tax), NYS home, NYC home and Yonkers home give identical `ny_` values (all IT-201 lines and `ny_tax`); NYS and NYC homes give identical `yonkers_` values.
8. Payroll keys depend only on `workState` and pay inputs, never on `home` or `workInYonkers`.
9. Yonkers earnings tax: each person's Y-203 line 6 is at most 0.5% of that person's Yonkers wages, rounded half up (Form Y-203 is per person), and 0 for every person whose Yonkers wages are at most 3,000. A joint return's total may exceed 0.5% of the combined Yonkers wages by 1 dollar (Homes 29).
10. `nj_nr_income_pct` is between 0 and 1; NJ-1040NR line 29A equals the NJ-1040 line 29 the same return would have at a NJ home.
11. NY home, joint swap: swapping spouses (all per-person inputs including `workInYonkers` and withholding) leaves every household value identical.
12. NY home, separate swap: filing status invariant 3, with the new per-person keys swapped.
13. Refundable credits: `ny_tax` can be below 0 only when `ny_escc` + `ny_care_credit` + `ny_eitc` exceed IT-201 line 46. New York City tax after the household credit and the elimination credit (line 54 minus line 70a) is never below 0; the total `nyc_tax` can be below 0 because the city care part, the school tax credits, the city earned income credit and the elimination credit are refundable (Homes 29).
14. NJ home, Yonkers on: when every New York worker on the return is a Yonkers worker, `nj_coj_credit` = min(line 43, limit on L1, `ny_tax` + `yonkers_earnings_tax`).
15. NY home, per return: `ny_tax` + `nyc_tax` + `yonkers_tax` = IT-201 line 62 - (lines 63 + 64 + 65 + 69 + 69a + 70 + 70a), and line 62 = line 46 + line 54 + line 55 + line 56.

Payroll contribution checks (added 2026-12-18, 20.8.12 part C; they read existing `PARAMS` only, in exact integer cents: a rate is an integer over 1,000,000 and cents = floor((rate_ppm x dollars x 100 + 500,000) / 1,000,000)):

- PC1 (vectors, both builds). For 2025 and 2026: cents(`njUiRate` x `njUiBase`) + cents(`njWfRate` x `njUiBase`) equals the printed Form NJ-2450 line 3 column A (184.02, 190.40); cents(`njTdiRate` x `njTdiFliBase`) equals column B (380.42, 325.09); cents(`njFliRate` x `njTdiFliBase`) equals column C (545.82, 393.53) (`research/02` section 3, `research/33` E29, E34, E35). 2027 has no printed form yet: no vector until it is.
- PC2 (vectors, both builds). `nyPflMax` equals cents(`nyPflRate` x AWW x 52) with the New York State average weekly wage AWW, a test constant quoted from the sources, not `PARAMS`: 1,757.19 (2025, 354.53), 1,833.63 (2026, 411.91), 1,922.25 (2027, 451.81) (`research/02` section 4, `research/34` Y35, Y36, Y61). `nyDblAnnualMax` equals 52 x 0.60 = 31.20 every year (WCL 209, `research/34` Y25).
- PC3 (comparison harness, both builds). Caps, every household and return: per person `ny_sdi` <= roundHalfUp(`nyDblAnnualMax`), `ny_pfl` <= roundHalfUp(`nyPflMax`), `nj_ui` <= roundHalfUp(cents(`njUiRate` x `njUiBase`) + cents(`njWfRate` x `njUiBase`)), `nj_tdi` <= roundHalfUp(cents(`njTdiRate` x `njTdiFliBase`)), `nj_fli` <= roundHalfUp(cents(`njFliRate` x `njTdiFliBase`)); with gross salary at or above the base (New York paid family leave: `nyPflMax` / `nyPflRate`; New York disability: 6,240; New Jersey: the base) each equals its cap.
- PC4 (comparison harness, both builds). Work state: a person with work state "NJ" has `ny_sdi` = `ny_pfl` = 0; "NY" has `nj_ui` = `nj_tdi` = `nj_fli` = 0; "none" has every payroll key 0.

Social Security box invariants: section 17.7.

Fixed vectors from the research (exact expected values): `research/14` worked examples 1 to 13; `research/15` test cases 1 to 14; `research/16` worked numbers (2025 rows; 2026 rows are derived and only pin the chosen method); the three 2025 households of `research/22` (hand-prepared, not official) on every form line they list; the four 2025 households of `research/23` (hand-prepared, not official) for every line they list; the two 2025 households of `research/28` (New Jersey home, one spouse paid in Yonkers and one elsewhere in New York State: two NJ-COJ schedules; and the same household with Yonkers pay of 28,000); a NY home with one child aged 4 in 2025 (IT-213 line 4 = 330 before the phase-out); `research/18` worked examples A to I (I under its reading 1, the one the statute's wording and the State Comptroller's report support, section 8B.4); `research/19` worked checks 1 to 14; `research/20` the joint, single-below-100,000 and threshold examples (whole-dollar line 42: 4,185 and 1,781) and the booklet row 39,875 = 628; `research/16` worked number "Yonkers, wages 25,000 = 120".

## 14. Year parameters

Every year-specific number lives in `PARAMS[year]` in `src/engine.js` (the reference keeps its own table), each with a comment naming its research file section. Groups:

| Group | Contents |
|---|---|
| `fed` | Brackets, tax computation worksheet, Tax Table limit, standard deduction, child tax credit and ACTC amounts, SALT cap and phase-down, charity percentage limits, 2026 itemized limitation, Form 2441 values, dependent care FSA limit ($5,000 / $7,500), EIC tables, AMT, capital gain worksheet, NIIT and Additional Medicare rates |
| `payroll` | Social Security wage base and rate, Medicare, NY disability and family leave, NJ unemployment, workforce, disability and family leave rates and wage bases |
| `ny` | Rate schedule, Tax Table limit ($65,000), recapture worksheets ($107,650 threshold), standard deduction, NY EIC rate, household credit, IT-216 tables (2025), the 2026 606(c-2) credit (`care`), Empire State child credit (`escc`), IT-112-R decimals, itemized deduction rules, the floor-option and provisional flags |
| `nj` | Rate schedule, Tax Table limit, personal exemption, property tax maximum, no-tax threshold ($20,000), child tax credit age and tiers, EITC rate (40%), childcare credit tiers, NJ-COJ decimals (7), NJ-1040NR line 41 decimals |
| `nyc` | New York City rate schedules, Tax Table limit and bands, household credit tables, school tax credits, earned income credit rates, care credit table, elimination credit thresholds and limits, provisional flag |
| `yonkers` | Surcharge rate, earnings tax rate, exclusion bands, provisional flag |
| `limits` | 401(k) elective deferral limit, dependent care FSA limit |
| `hsa` | Self-only 4,300 / 4,400, family 8,550 / 8,750 (2025 / 2026), catch-up 1,000 |
| `healthFsaLimit` | 2025 $3,300 (Rev. Proc. 2024-40 sec. 3.16), 2026 $3,400 (Rev. Proc. 2025-32 sec. 4.15) |

Every status-dependent amount is a parameter keyed by year and status: `PARAMS[year].fed.byStatus`, `PARAMS[year].ny.byStatus`, `PARAMS[year].nj.byStatus`, `PARAMS[year].nyc.byStatus`, each with keys `joint`, `single`, `hoh`, `separate`. The `joint` entries hold the joint values listed in the group table above. Rule flags (for example `eicAllowed`, `careCreditAllowed`, `njCtcAllowed`, `spouseExemption`, `saltHalveAfterWorksheet`, `form2441Line19`) live in the same objects. Code never compares the year, compares the status only to choose the number of returns and the pair rule, and compares the home only to choose which returns to build. The tables below give the three other statuses; "as joint" means the same value as the joint parameter.

"P" in a table below marks a 2026 value that rests on statute, a withholding publication, or a derived figure, and so carries a provisional flag (`PARAMS[2026].ny.provisional`, `PARAMS[2026].nyc.provisional`, `PARAMS[2026].yonkers.provisional`, all true; 2025 false). The calculation warns once, when the flag is true and the part is computed: `New York City Y tax is provisional: Y forms not yet published.` and `Yonkers Y tax is provisional: Y forms not yet published.`, where Y is the four-digit tax year being computed (so for 2026 the text is `New York City 2026 tax is provisional: 2026 forms not yet published.` and `Yonkers 2026 tax is provisional: 2026 forms not yet published.`, unchanged; for 2027 it names 2027). The same holds for the New York State IT-203 warning (section 8A). Next year 24. For New York State the calculation warns only on an IT-203 (section 8A); no New York State provisional warning is emitted for IT-201, where the page carries the note (Homes 28).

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

Rate schedules (over: base + rate on the excess). Published bases. `research/16` S1 p.40, S8 p.10, S9, section 2.2. The same schedules, worksheets and amounts serve IT-203 and IT-201 (section 14.5).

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
| Tax Table base method | published bases | published bases | published bases | `research/16` S3; 2026 uses the 2026 published schedule bases (section 8A) |
| Standard deduction | 8,000 | 11,200 | 8,000 | `research/16` S1 p.19, S8 p.2 |
| Dependent exemption | 1,000 | 1,000 | 1,000 | `research/16` S1 p.19, S8 p.3 |
| Household credit table | 1 | 2 (joint table) | 3 | `research/16` S1 p.20 |
| Household size | none | dependents + 1 | dependents on both returns + 2 | same |
| IT-196 line 40 / line 41 threshold | 340,700 | 374,800 | 204,400 | `research/16` S4 p.18; 2026 reuses the 2025 values (section 8A) |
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

No status-dependent payroll parameter. `payroll.ssMaxTax` (10,918.20 / 11,439.00), the yearly maximum Social Security tax per person, sits next to the wage base (section 17.4). HSA limits do not depend on status; a one-person status reads the same `hsa.selfOnly` / `hsa.family` / `hsa.catchUp` values (`research/14` S18).

### 14.5 New York resident (IT-201)

Rate schedules, Tax Table method, worksheets, standard deductions, dependent exemption, IT-196 thresholds, household credit tables 1 to 3 and IT-216 2025 tables: the `ny` parameters of section 14.2 (`research/18` sections 2, 3, 4.1 confirm every value; the IT-201-I 2025 prints the same values as the IT-203-I 2025; the 2026 rate schedules, worksheet constants, standard deductions and exemption match the published 2026 IT-2105-I, `research/16` S8; 2026 values P, since no 2026 IT-201-I exists).

| Parameter | 2025 | 2026 | Source |
|---|---|---|---|
| `escc.youngChild` (aged 3 or younger) | 1,000 | 1,000 | `research/18` S6, S16 (A), (B), S25 |
| `escc.olderChild` (4 to 16) | 330 | 500 | `research/18` S6, S7, S16 (B), S20, S25 (Department page, updated March 10, 2026; not P) |
| `escc.threshold` joint / single / hoh / separate | 110,000 / 75,000 / 75,000 / 55,000 | same | `research/18` S6 line 7, S16 (C), S25 |
| `escc.rate` (per dollar over, in 1,000 steps) | 0.0165 | 0.0165 | `research/18` S6 line 8, S16 (C) "sixteen dollars and fifty cents" |
| `eitcRate` | 0.30 | 0.30 (P, statute "thereafter") | `research/18` S8, S20 |
| `care.standalone` | false | true | `research/18` S17 606(c)(1) "before January first, two thousand twenty-six", (c-2) |
| `care.caps` 1 / 2 / 3 / 4 / 5+ | (IT-216 tables) | 3,000 / 6,000 / 7,500 / 8,500 / 9,000 (P) | `research/18` S17 (D)(iii) |
| `care.maxPct` / `care.startAgi` | n/a | 0.55 / 15,000 (P) | S17 (E) |
| `care.phasePerDollar` | n/a | 0.0000025 (P) | S17 (E) "twenty-five hundred thousandths of a percentage point for each dollar"; State Comptroller SFY 2027 Executive Budget report p.13 Figure 11 (section 8B.4) |
| `care.floorPct` | n/a | 0.04 (P) | S17 (E) |
| `care.highStart` / `care.highPerThousand` | n/a | 750,000 / 20 (P) | S17 (3) |

### 14.6 IT-112-R

| Parameter | 2025 | 2026 | Source |
|---|---|---|---|
| Line 26 decimals | 4 | 4 (P, no 2026 form) | `research/18` S13 line 26 |

### 14.7 New Jersey nonresident (NJ-1040NR)

All from the `nj` parameters by status (schedules, Tax Table method and limit, exemptions, `noTaxGrossThreshold` 20,000 joint and hoh / 10,000 single and separate). Same in 2025 and 2026, both published (`research/20` S1, S2, section 4; not P).

| Parameter | 2025 | 2026 | Source |
|---|---|---|---|
| Line 41 decimals | 4 | 4 | `research/20` S1, S2 line 41 |

### 14.8 Yonkers

| Parameter | 2025 | 2026 | Source |
|---|---|---|---|
| `yonkers.surchargeRate` | 0.1675 | 0.1675 (P) | `research/19` S1 line 55 n, S20; 2026 S21 (withholding tables), statute cap 19.25% through 2027 S19 (Homes 19) |
| `yonkers.earningsRate` | 0.005 | 0.005 (P) | `research/19` S23 line 6, S20, S22; 2026 S21 "has not changed"; `research/16` S20 (Homes 19) |
| `yonkers.exclusion` (line 3b at most: exclusion) | 10,000: 3,000; 20,000: 2,000; 30,000: 1,000; above: 0 | same (P) | `research/19` S22, S23; `research/16` S7, S20 (2026 withholding bands) |

### 14.9 New York City

Rate schedules (over: base + rate on the excess). 2025 published; 2026 = 2025 by statute (P, Homes 16): Tax Law 1304 Table A applies "For taxable years beginning after two thousand sixteen" and 1304-B adds 14% before 2030 (2.7% x 1.14 = 3.078%); the city's own local law was not read. `research/19` S1 p.40, S10, S11, A1.

| Over | single and separate | Over | joint | Over | hoh |
|---|---|---|---|---|---|
| 0 | 3.078% | 0 | 3.078% | 0 | 3.078% |
| 12,000 | 369 + 3.762% | 21,600 | 665 + 3.762% | 14,400 | 443 + 3.762% |
| 25,000 | 858 + 3.819% | 45,000 | 1,545 + 3.819% | 30,000 | 1,030 + 3.819% |
| 50,000 | 1,813 + 3.876% | 90,000 | 3,264 + 3.876% | 60,000 | 2,176 + 3.876% |

| Parameter | 2025 | 2026 | Source |
|---|---|---|---|
| Tax Table limit (line 47 under) | 65,000 | 65,000 (P) | `research/19` S1 line 47a, S2 |
| Table bands | [0,18), [18,25), [25,50), [50,100), then 50 wide | same (P) | `research/19` S2 |

Household credit (`research/19` S1 tables 4 to 6, A2a; 2026 same by statute 1310(d), S12, P). Bands are "over / not over"; federal AGI of 0 or less is in the first band.

| Table | Federal AGI band | Amount |
|---|---|---|
| 4 (single) | at most 10,000 / over 10,000 to 12,500 / over 12,500 | 15 / 10 / 0 |
| 5 (joint, hoh) | at most 15,000 / to 17,500 / to 20,000 / to 22,500 / over 22,500 | 30 / 25 / 15 / 10 / 0 per person in the household |

Table 6 (separate; combined federal AGI; household size 1 to 7, then per person over 7; use the printed values):

| Combined federal AGI | 1 | 2 | 3 | 4 | 5 | 6 | 7 | each over 7 |
|---|---|---|---|---|---|---|---|---|
| at most 15,000 | 15 | 30 | 45 | 60 | 75 | 90 | 105 | 15 |
| over 15,000 to 17,500 | 13 | 25 | 38 | 50 | 63 | 75 | 88 | 13 |
| over 17,500 to 20,000 | 8 | 15 | 23 | 30 | 38 | 45 | 53 | 8 |
| over 20,000 to 22,500 | 5 | 10 | 15 | 20 | 25 | 30 | 35 | 5 |
| over 22,500 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

School tax credits (`research/19` S1 lines 69, 69a, A2b, A2c; 2026 same, P, Homes 16):

| Parameter | single, separate | joint | hoh |
|---|---|---|---|
| Fixed amount (federal AGI at most 250,000) | 63 | 125 | 63 |
| Rate reduction T1 / base | 12,000 / 21 | 21,600 / 37 | 14,400 / 25 |
| Rates (first band / above) | 0.00171 / 0.00228 | same | same |
| Rate reduction eligibility: line 47 at most, and income (federal AGI) at most | 500,000 and 500,000 | same | same |

City earned income credit rate by IT-201 line 33 (`research/19` S3 rate table, A2d; 2026 same by statute 1310(f), P). "Ramp" rows: rate = start rate - round4((line 33 - k) x 0.00002).

| Line 33 at least | under | Rate |
|---|---|---|
| (any) | 5,000 | 0.30 |
| 5,000 | 7,500 | 0.30 - round4((line 33 - 4,999) x 0.00002) |
| 7,500 | 15,000 | 0.25 |
| 15,000 | 17,500 | 0.25 - round4((line 33 - 14,999) x 0.00002) |
| 17,500 | 20,000 | 0.20 |
| 20,000 | 22,500 | 0.20 - round4((line 33 - 19,999) x 0.00002) |
| 22,500 | 40,000 | 0.15 |
| 40,000 | 42,500 | 0.15 - round4((line 33 - 39,999) x 0.00002) |
| 42,500 | | 0.10 |

City care credit percentage by federal AGI (`research/19` S4 limitation table, A2e; 2026 P, Homes 16): at most 25,000: 0.750; over 25,000 to 30,000 in 200-wide bands ("over / not over"): band k = 0 to 24 (over 25,000 + 200k, not over 25,200 + 200k): 0.735 - 0.030 x k (last band 0.015); over 30,000: 0. Child age: under 4.

Income tax elimination credit thresholds (`research/19` S5 line 2, S8 (B); 2026 from (B)(iii) CPI indexing, derived, P, Homes 17):

| Dependents | joint 2025 | single, hoh, separate 2025 | joint 2026 | single, hoh, separate 2026 |
|---|---|---|---|---|
| 1 | 36,789 | 31,503 | 37,765 | 32,339 |
| 2 | 46,350 | 36,824 | 47,580 | 37,801 |
| 3 | 54,545 | 46,512 | 55,992 | 47,746 |
| 4 | 61,071 | 53,711 | 62,691 | 55,136 |
| 5 | 68,403 | 59,928 | 70,218 | 61,518 |
| 6 | 75,204 | 65,712 | 77,199 | 67,455 |
| 7 | 91,902 (7 or more) | 74,565 | 94,340 | 76,543 |
| 8 or more | 91,902 | 88,361 | 94,340 | 90,705 |

2026 values: `research/19` A2f derived cents, rounded half up to whole dollars. Rechecked 2026-12-10: BLS CPI-U all items (series CUUR0000SA0), average September 2024 to August 2025 = 319.205 over September 2023 to August 2024 = 310.955, increase 2.6531%; every value above is the 2025 value x 1.0265312 rounded half up (Tax Law 1310(h)(1)(B)(iii), (3)(A)). The statute names no rounding. Other elimination parameters (both years): investment income limit 10,000, phase-out width 5,000 (`research/19` S5, S8).

### 14.10 Which 2026 values are provisional

| Part | 2026 basis | Flag |
|---|---|---|
| IT-203 and IT-201 rates, worksheets, Tax Table method, standard deduction, exemption, household credit, IT-196 thresholds | statute and the 2026 IT-2105-I; IT-196 line 40 thresholds unknown (`docs/decisions.md` Open questions) | P |
| Empire State child credit | statute and the Department's 2026 web page | not P by itself; shown under the New York provisional note with the rest of IT-201 |
| IT-215 | statute | P |
| 606(c-2) care credit | statute only, no 2026 form; phase-down rate settled by the statute's wording (section 8B.4) | P |
| IT-112-R | statute (Tax Law 620), no 2026 form | P |
| New York City rates, table, household, school, EIC, care percentage | statute plus assumed unchanged city local law; school credits and care table not read for 2026 | P (Homes 16) |
| Elimination credit thresholds | derived from CPI, not published | P (Homes 17) |
| Yonkers surcharge and earnings tax | 2026 withholding publication | P (Homes 19) |
| NJ-1040NR | published 2026 form and instructions | not P |

## 15. Files and verification

- `src/engine.js`: pure function, no DOM, loads in Node and the browser.
- `tax-calculator.html`: one self-contained file, engine inlined, no network requests, recalculates on every input change.
- `tests/`: fixed vectors, differential tests, UI checks.
- Verification: the Python reference is written from research only (never reads `engine.js`); differential runs over boundary and random households, disagreements settled against the primary source; fixed vectors (tax table rows, NY worksheets, NJ GIT-3W examples, research worked cases, every NJ MFJ table row); external oracles per `research/06`; +/- $1 pins at every bracket edge, table limit, wage base and phase-out start; headless browser check of the page. Results and limits: `docs/verification.md`.

Filing statuses add:

- Vectors: every worked example and test case cited in section 13; every Tax Table row of the federal single, hoh and separate columns (`research/14` S4, S8), the NJ "1 or 3" column (`research/15` C1), and the 2025 NY single/separate and hoh columns (`research/16` S3); NY household credit tables 1 and 3 at every row edge; the three `research/22` households as fixed vectors for every form line they list.
- Differential generator: named sets per status (single, hoh, separate: allocation shares at 0, 0.5, 1 and random; dependents split both ways; one and two New York returns; FSA spouse with and without a claimed child under 13), plus +/- $1 pins at each status threshold (separate SALT 250,000 / 252,500 and floor points 350,000 / 353,833.33; AMT add-back zero points; Additional Medicare and NIIT 125,000 and 200,000; NJ 10,000; NY household credit 28,000 and 32,000; Form 2441 75,000 and 103,000). Every joint set must give identical results (filing status invariant 1).
- Outside tools (`research/21` section 6): PolicyEngine-US 2.201.4 or later and Tax-Calculator for federal by status (both years); PolicyEngine and OpenTaxSolver (2025) for NJ-1040 by status and Schedule NJ-COJ; each separate return checked on its own allocated inputs. No tool checks IT-203 by status or the separate split; those need hand-prepared returns (`research/21` section 5 list items 1 and 8).
- Blind hand-prepared returns: at least one single, one hoh and one separate household per year, including a separate household with one New York return and one with two.

Homes add:

- Vectors: the fixed vectors of section 13; every row of the 2025 New York City Tax Table (3 columns, `research/19` S2); New York City household credit tables 4 to 6, the city care table and the city EIC rate table at every row edge; Y-203 exclusion edges (10,000, 20,000, 30,000 and +1); the 2026 NJ-1040NR table rows read in `research/20` S2.
- Differential generator: named sets `home-ny-*`, `home-nyc-*`, `home-yonkers-*` (all statuses, work state mixes including New Jersey work, Yonkers workers), `nj-yonkers-*` (NJ home with one or two Yonkers workers, both one and two NJ-COJ schedules), `home-unknown`, `mfs-unsettled-*` (separate households near a flipping pair choice) and the `home-nyc-*-school-agi-pin` sets (federal AGI around 500,000 with line 47 at most 500,000), plus +/- $1 pins at: New York City line 47 65,000; school credit 250,000 and 500,000; city care 25,000, 30,000; city EIC ramp edges; elimination thresholds and threshold + 5,000; Empire State child credit thresholds and each 1,000 step; 606(c-2) 15,000, 219,000, 750,000; Yonkers 3b edges; NJ-1040NR 10,000 and 20,000. Every NJ-home set must give identical results (home invariant 1).
- Outside tools (`research/21` section 6, `research/26`): PolicyEngine-US 2.201.4 or later for IT-201 by status, New York City tax and credits, the Yonkers surcharge (its negative surcharges are a tool defect) and the Yonkers earnings tax above $30,000; OpenTaxSolver 2025 for IT-201 and New York City lines 47a, 48, 69, 69a. No tool checks IT-112-R, NJ-1040NR, the Yonkers earnings tax for New Jersey residents or at $30,000 or less, or NJ-COJ with Yonkers; those rest on hand-prepared returns (`research/23`, `research/28`) and the two implementations (`research/21` section 5 items 2, 3, 5, 6).
- Blind hand-prepared returns: per year at least one NYS-home joint household with a New Jersey worker (IT-201, IT-112-R, NJ-1040NR), one NYC-home household with children (city credits including the elimination credit), one Yonkers-home household with refundable credits above the state tax, and one NJ-home household with a Yonkers worker and another New York worker (two NJ-COJ schedules).
- Export format: the `home` field takes "NY", "NYC" and "Yonkers"; the fields `you.workInYonkers`, `spouse.workInYonkers`, `withheld.nyc`, `withheld.yonkers` and `dependents.age4to5` are added. Rules and versions in `docs/export-format.md`.

Withholding helper adds:

- Vectors: `research/32` cases 1 to 13 (10a to 10c included) end to end, every key of `withholdingPlan`; section 16.12 cases 1, 1b and 2 end to end and at the helper stage; section 16.12 cases 3 to 11 at the helper stage; the Pub 505 outside check. Cases 1 and 2 also pin the engine's year tax (26,340; 10,666; 13,176; 4,861; 3,175), and each `research/32` case lists its engine values; if the engine's tax changes, the helper expectations are recomputed by the same steps.
- Differential generator: sets `plan-none` (no paystub, and `paystub` given as `{}`, `[]`, a string, all-blank entries, unknown keys only, and `withholdingPlan.extraShareA` alone in and out of range), `plan-joint-grid`, `plan-single-grid`, `plan-hoh-grid`, `plan-separate-grid` (every home and work state), `plan-joint-share` (`extraShareA` null, 0, 1, random with up to 4 decimals, 0.5 with equal and unequal pay), `plan-partial` (one required entry blank, per-check blank with `checksLeft` 0 and 1, unknown frequency, non-number strings, booleans in number fields, negatives, counts above the bound or fractional, a working spouse without a paystub, `workState` "none" with a paystub), `plan-edges` (m = 0, 1, 27, 53; `remaining` -1, 0, 1; the Step 3 cap boundary; both people capped at 0; the half-pay and exceeds-pay boundaries to the cent; penalty boundaries; New Jersey refundable credits; negative T; `extraShareA` with 5 decimals at a round4 half; per-paycheck entries up to 1e15 dollars), `plan-yonkers`, `plan-cross` and `plan-fuzz`. `node tests/diff/run.js --sets plan-` runs only these.
- Property checks (both builds): invariants 1 to 8 and 10 of section 16.11 on every generated household.
- Outside check: the Pub 505 Worksheet 1-5 example ($4,459 over 49 paydays is $91, `research/29` 2a, W7 page 5). No outside tool computes a withholding plan for New York or New Jersey (`research/29` section 7); the IRS Tax Withholding Estimator follows Worksheet 1-5 for federal (W11) and is usable only for a manual spot check of a federal Step 4(c) amount.
- Page: `tests/ui.test.js` and `tests/e2e.test.js` type section 16.12 cases 1, 2 and 6 and `research/32` cases 3, 10a and 13 into the page and compare every shown number and warning.

## 16. Withholding helper

The page calls it the W-4 helper. Given optional pay stub entries, it says for each tax and each return what to add on Form W-4, IT-2104 or NJ-W4, or what to pay directly, per person, so that the year ends owing nothing, plus a penalty-free figure. It is Publication 505 Worksheet 1-5 (`research/29` 2a, W7 page 18) applied to every tax (`research/30` Design A). It never simulates an employer's payroll tables (Helper 1).

**Page (changed 2026-12-16, Catch-up removed):** the page no longer shows this helper for the rest of the selected year. The closed "Optional: fix the rest of <Y> too" fold (20.8.5), its pay stub boxes and its result are gone, and the page never sends `spouses[i].paystub` (so the current-year call has no `withholdingPlan` output). Everything in this section stays in both builds and their tests: the engine still computes the plan whenever a caller sends pay stub entries, and the plan for next year (sections 18 to 21) still uses section 16's terms, codes and wording. The 16.14 notes now apply to the page only where 18.11, 20.8 and 21 reuse them.

Sources: `research/29` (forms and methods; source ids W1 to W14, N1 to N13, J1 to J7), `research/30` (design options), `research/31` (review of both, which corrects them where they differ), `research/32` (official text for the last checks, source ids P1 to P20, and 13 hand-worked households). "Helper n" names the entry "2026-12-13: Helper n" in `docs/decisions.md`.

### 16.1 Scope

- Covered: tax years 2025 and 2026; every filing status and home of this spec; pay every week, every two weeks, twice a month or every month.
- 2027 is used only as the year of the next-year plan, which runs these same rules on a whole year (section 18; Helper 7 superseded). It is not offered as a tax year on the page.
- Not covered: bonuses and other pay outside the regular paycheck (a person can count a bonus's expected withholding only by folding it into "withheld so far"); a second job for one person (`research/30` "Income that changes during the year"); quarterly, semiannual and daily pay; IT-2104 and NJ-W4 allowance changes (Helper 4); any change to the existing inputs or outputs (section 16.6); the six topics of section 16.13.

### 16.2 Terms

These apply literally in both builds.

- **JSON object**: a non-null object that is not an array (Python: a `dict`).
- **Number**: a finite JSON number. A boolean is never a number (Python: `bool` is excluded although it subclasses `int`). A string, array, object, `NaN` or an infinity is "not a number".
- **Blank**: the key is missing, or its value is `null` or the empty string `""`. Any other value, including `" "`, is not blank.
- **Whole number**: a number with no fractional part (4 and 4.0 are whole).
- **Spouse tag**: "Spouse 1" or "Spouse 2" (a one-person status uses "Spouse 1", as section 3).
- **Return**: a return of the existing calculation (one for joint, single and head of household; two for separate, section 1).
- **Tax j**: one of five, `fed`, `ny` (New York State), `nyc`, `yonkers`, `nj`, always taken in that order where an order matters.
- **Cents** (decided 2026-12-13, Helper 20 reading h): a money entry becomes whole cents from the number's shortest decimal string (the shortest string that reads back as the same number: JavaScript `String(x)`, Python `repr(x)`, so `Decimal(str(x))`), rounded half up to the cent, exactly. 0.125 becomes 13 cents; 1e15 becomes 100,000,000,000,000,000 cents.
- **Exact integer arithmetic** (Helper 19): every helper amount is an integer: cents from the cleaned inputs through section 16.7.2 step 1, whole dollars after. Integers have any size; no step may lose precision or fail to finish, however large a valid input is (a per-paycheck entry of 1e15 dollars is valid and gives the exact result). "a / b" with "floor" or "ceil" means the exact quotient rounded down or up; all operands are 0 or more unless a step says otherwise, so floor is truncation. No floating point decides a result. JavaScript uses `BigInt`. An output that exceeds the safe integer range is reported as a plain JSON number, the nearest representable value of the exact result; two builds agree when both report that same value.

### 16.3 Inputs

All keys are optional (Helper 8). Each person enters their own pay stub in every filing status (unlike `withheld`, which for joint holds the household total on `spouses[0]`).

| Key | Type | Default when blank | Meaning |
|---|---|---|---|
| `spouses[i].paystub` | JSON object | absent | This person's pay stub entries |
| `spouses[i].paystub.frequency` | "weekly", "biweekly", "semimonthly", "monthly" | not usable | How often paid: every week, every two weeks, twice a month, every month |
| `spouses[i].paystub.checksLeft` | whole number | not usable | Regular paychecks still to come this year, after the latest pay stub |
| `spouses[i].paystub.checksBeforeChange` | whole number | 0 | Of `checksLeft`, how many are paid before a new form could take effect |
| `spouses[i].paystub.payPerCheck` | money | not usable | Gross pay on each remaining paycheck |
| `spouses[i].paystub.withheldToDate.fed` / `.ny` / `.nyc` / `.yonkers` / `.nj` | money | blank | Income tax withheld so far this year (the stub's year-to-date column), per tax |
| `spouses[i].paystub.withheldPerCheck.fed` / `.ny` / `.nyc` / `.yonkers` / `.nj` | money | blank | Income tax withheld on the latest regular paycheck, per tax |
| `withholdingPlan.extraShareA` | number, 0 to 1 | null (split by pay) | Joint only: Spouse 1's share of each extra amount. 1: all on Spouse 1. 0: all on Spouse 2. Between: that share (Helper 3) |

- The 14 **stub entries** are `frequency`, `checksLeft`, `checksBeforeChange`, `payPerCheck` and the ten withheld amounts. When `withheldToDate` (or `withheldPerCheck`) is not a JSON object, its five entries are blank, with no warning.
- A `paystub` is **absent** when it is blank, is not a JSON object, or all 14 stub entries are blank; otherwise it is **given**. Other keys are ignored. A missing `spouses[i]` has an absent paystub.
- The people on a return: joint, `spouses[0]` and `spouses[1]` on the one return; single and head of household, `spouses[0]` only, and `spouses[1]` is never read, never validated, never warned about (filing status invariant 2); separate, `spouses[r]` alone on return r.
- `withholdingPlan.extraShareA` is read only for joint. The existing validation (section 3, including check 1) never reads `paystub` or `withholdingPlan`.
- These figures come straight off a pay stub (`research/30` Design A inputs table; `research/29` 2b, W10: "Your most recent paystubs"). Export fields: `docs/export-format.md`.

### 16.4 Validation, clamps, defaults and partial input

The helper runs after `computeTaxes` has finished (section 16.7). It reads the cleaned values: filing status after section 3 check 0, home after check 0b, `workState` and `salary` after check 5 (`workState` "none" means salary 0), and the Yonkers worker flag after check 5b. Helper warnings go into `withholdingPlan.warnings`, never into the existing `warnings`. Exact strings: section 16.9.4 (codes PW1 to PW12); `<tag>` is the spouse tag, `<tax>` the tax name of section 16.9.4.

**Helper requested**: at least one person on the household's returns has a given paystub (a person with `workState` "none" counts). If not, the result has no `withholdingPlan` key, nothing below runs, and no helper warning is produced, whatever `extraShareA` holds.

Per person on a return whose paystub is given, in this order (a person whose paystub is absent skips V1 to V7):

| # | Check | Action |
|---|---|---|
| V1 | `workState` is "none" | The paystub is ignored: PW1. Nothing else runs for this person; the person is not active and does not make the return incomplete |
| V2 | `frequency` | Blank: not usable, no warning. Not blank and not exactly one of the four strings (case-sensitive; any non-string included): not usable, PW3 |
| V3 | `checksLeft` (only when `frequency` is usable) | Blank: not usable, no warning. Not a number: not usable, PW6 with label `<tag> paychecks left`. A number v: if v < 0 use 0; else if not whole use floor(v); then if above M (section 16.10, for the frequency) use M. If the value used differs from v: PW4 once, with M and the value used |
| V4 | `checksBeforeChange` (only when `frequency` and `checksLeft` are usable) | Blank: 0, no warning. Not a number: 0, PW6 with label `<tag> paychecks before the change`. A number v: if v < 0 use 0; else if not whole use floor(v); then if above n (`checksLeft` after V3) use n. If the value used differs from v: PW5 once, with the value used |
| V5 | `payPerCheck` | Blank: not usable, no warning. Not a number: not usable, PW6 with label `<tag> pay per paycheck`. Negative: 0, PW7 with the same label. Then cents |
| V6 | Each of the ten withheld entries, in the order `withheldToDate` fed, ny, nyc, yonkers, nj, then `withheldPerCheck` the same | Blank stays blank. Not a number: blank, PW6 with label `<tag> <tax> withheld so far` or `<tag> <tax> withheld per paycheck`. Negative: 0, PW7 with that label. Then cents |
| V7 | The person is not active (V1 does not apply) | PW2, once |

A person is **active** when V1 does not apply and `frequency`, `checksLeft` and `payPerCheck` are all usable. For an active person: n = `checksLeft` after V3; b = `checksBeforeChange` after V4; **effective checks** m = n - b (the paychecks after the change, 0 <= m <= n); N = Table 3 periods per year for the frequency (section 16.10); p = `payPerCheck` in cents. A person who is not active has m = 0 wherever an output shows it.

Household check (only when the helper is requested and the status is joint):

| # | Check | Action |
|---|---|---|
| V8 | `withholdingPlan.extraShareA` | `withholdingPlan` not a JSON object, or `extraShareA` blank or not a number: null (split by pay), no warning. Below 0: 0, PW9 with v = 0. Above 1: 1, PW9 with v = 1. Then a = round4(share) x 10,000, an integer from 0 to 10,000. round4 is applied to the number's shortest decimal string (as "Cents", section 16.2), half up (decided 2026-12-13, Helper 20 reading e): 0.12345 gives a = 1,235 |

Return status (one per return, first match):

| Status | When |
|---|---|
| `NO_INPUT` | No person on the return has a given paystub, not counting V1 persons. So a return whose only given paystub belongs to a person with `workState` "none" is `NO_INPUT` (Helper 20 reading b) |
| `INCOMPLETE` | Some person on the return has a given paystub, V1 does not apply, and is not active (PW2 already fired); or some person on the return with `workState` "NY" or "NJ" and `salary` above 0 has an absent paystub (Helper 11) |
| `READY` | Otherwise |

PW8 (decided 2026-12-13, Helper 20 reading a): on every return that is not `NO_INPUT`, PW8 fires once for each person with `salary` above 0 (so `workState` "NY" or "NJ") whose paystub is absent, even when another person on the return already made it `INCOMPLETE`. A person with `workState` "NY" or "NJ", `salary` 0 and an absent paystub is simply not active and gets no PW8; their taxes are not counted in any projection.

**Partial entries** (only on a `READY` return): for an active person and a tax j that is **required** for that person (section 16.5), the plan for j on that return is `MISSING_INPUT` when that person's `withheldToDate.j` is blank, or when `withheldPerCheck.j` is blank and n > 0. PW10 once per person and tax. Every other blank entry counts as 0: an optional tax, a tax that is neither, and `withheldPerCheck.j` when n = 0 (it multiplies nothing). An entry given for a tax that is neither required nor optional for the person still counts (it was withheld, so the return refunds it, as section 10 does for city and Yonkers withholding entered with no such tax).

### 16.5 Which taxes and form lines apply to which person

For an active person (V1 removes `workState` "none"). "Yonkers worker" is as section 1.

| Tax | Required (the employer must withhold it) | Optional (an employer may withhold it; blank = 0) | Form line for extra withholding |
|---|---|---|---|
| `fed` | every active person | | W-4 Step 4(c) to increase, Step 3 to decrease (`research/29` 1a W1; 2a W7 page 18; `research/31` section 6) |
| `ny` | `workState` "NY", every home: a nonresident working all days in New York is withheld on all wages (`research/29` 4c, N11 part I); a resident on all wages (N11 part F) | NY, NYC or Yonkers home and `workState` "NJ": an out-of-state employer is "not required to withhold" but may agree to (`research/31` 2.2, NYS-50 part 3-B) | IT-2104 line 3 "New York State amount", only when `workState` "NY" (`research/29` 4a, N1; `research/31` section 6: part 3-P has no residence condition). None for `workState` "NJ" (Helper 13) |
| `nyc` | NYC home and `workState` "NY": "All wages paid to a New York City resident are also subject to New York City income tax withholding" (N11 part G) | NYC home and `workState` "NJ" (NYS-50 part 3-B, as `ny`) | IT-2104 line 4 "New York City amount", only NYC home and `workState` "NY" (N1; `research/31` section 6: residents only). None for `workState` "NJ" (Helper 13) |
| `yonkers` | Yonkers home and `workState` "NY" (resident withholding, 16.75% of the state amount, N7, N11 part H); a Yonkers worker (nonresident earnings tax, N11 part J) | Yonkers home and `workState` "NJ" (NYS-50 part 3-B, as `ny`) | IT-2104 line 5 "Yonkers amount", only Yonkers home and `workState` "NY" (N1; IT-2104-I "Yonkers residents (line 5)", `research/31` section 5 item 4). A line 3 extra does not raise it, so a Yonkers resident's Yonkers shortfall goes on line 5 by itself (Helper 14). None for a Yonkers worker (Helper 13) |
| `nj` | `workState` "NJ", every home: New Jersey withholds from residents and from nonresidents working in New Jersey (`research/29` 5c, J2 page 8; `research/31` 2.2) | NJ home and `workState` "NY": the employer "is not obligated" when New York's withholding is at least New Jersey's and may withhold by "agreement in writing" (`research/31` 2.1, J2 pages 8, 10) | NJ-W4 line 5 "Additional amount you want deducted from each pay", only when `workState` "NJ" (`research/29` 5a, J1; J2 page 10 "Any additional amount listed on line 5 of the Form NJ-W4"). None for `workState` "NY" (Helper 13) |

Every form line belongs to a required tax; an optional tax never has a line. NJ-165 plays no part: it is only for Pennsylvania residents and military spouses (`research/29` 5c, J4).

The same rules per home and job (R = required, O = optional, blank = neither; then the line, or the reason code used when the return has no line for that tax):

| Home | Job | `fed` | `ny` | `nyc` | `yonkers` | `nj` |
|---|---|---|---|---|---|---|
| NJ | New York | R, W4 | R, IT2104_LINE3 | | | O, no line (`OUT_OF_STATE_EMPLOYER`) |
| NJ | New York, in Yonkers | R, W4 | R, IT2104_LINE3 | | R, no line (`ASK_EMPLOYER_YONKERS`) | O, no line (`OUT_OF_STATE_EMPLOYER`) |
| NJ | New Jersey | R, W4 | | | | R, NJW4_LINE5 |
| NY | New York | R, W4 | R, IT2104_LINE3 | | | |
| NY | New York, in Yonkers | R, W4 | R, IT2104_LINE3 | | R, no line (`ASK_EMPLOYER_YONKERS`) | |
| NY | New Jersey | R, W4 | O, no line (`OUT_OF_STATE_EMPLOYER`) | | | R, NJW4_LINE5 |
| NYC | New York | R, W4 | R, IT2104_LINE3 | R, IT2104_LINE4 | | |
| NYC | New York, in Yonkers | R, W4 | R, IT2104_LINE3 | R, IT2104_LINE4 | R, no line (`ASK_EMPLOYER_YONKERS`) | |
| NYC | New Jersey | R, W4 | O, no line (`OUT_OF_STATE_EMPLOYER`) | O, no line (`OUT_OF_STATE_EMPLOYER`) | | R, NJW4_LINE5 |
| Yonkers | New York (in Yonkers or not: no earnings tax for residents) | R, W4 | R, IT2104_LINE3 | | R, IT2104_LINE5 | |
| Yonkers | New Jersey | R, W4 | O, no line (`OUT_OF_STATE_EMPLOYER`) | | O, no line (`OUT_OF_STATE_EMPLOYER`) | R, NJW4_LINE5 |
| any | none | ignored (V1) | | | | |

"W4" is `W4_STEP4C` for an increase and `W4_STEP3` for a decrease. By status: joint puts both people's rows on the one return; single and head of household use `spouses[0]`'s row; separate gives each spouse's row its own return. A tax is **applicable** to a return when some active person on it has the tax as required or optional.

### 16.6 Relation to the existing inputs and outputs

- The helper never reads or changes `spouses[i].withheld.*`. Those keep their meaning (yearly totals for the household from the last pay stubs, `docs/export-format.md`; sections 2 and 10).
- The existing balances (`fed_balance`, `ny_balance`, `nyc_balance`, `yonkers_balance`, `nj_balance`, per return for separate) keep using `withheld.*` exactly as section 10 says. The helper never changes them, nor `values`, `warnings`, `returns`, `filingStatus`, `home` (section 16.11 invariants 1 and 2). `detail` is in neither contract.
- `salary` stays the whole year's gross pay. The helper does not check it against the pay stub (`research/30` "Income that changes during the year": the person enters pay to date plus pay per paycheck times paychecks left as the year's salary).
- The helper reads the year's tax from the finished result (section 16.7.1). Through the federal and state loop (section 1, L1), federal tax for an itemizer depends on `withheld.*` where entered, else on the computed state tax. With `withheld.*` blank the loop already assumes the state tax paid equals the year's tax, which is what the helper aims for. The helper does not rerun the calculation with its own projection.

### 16.7 Computation

Runs once, after the existing result is final (after the `donation_savings` rerun; the helper never runs inside that rerun and does not read `donation_savings`). Per return with status `READY`, for each tax j in order. For a return not `READY`, every tax plan and `penalty_free` are null.

#### 16.7.1 Tax to cover, per return (whole dollars)

From the return's `values` (joint and one-person: `values`; separate: `returns[r].values`). A value the helper reads that is missing counts as 0 (decided 2026-12-13, Helper 20 reading g).

| Tax | T (tax to cover) | Reason |
|---|---|---|
| `fed` | `fed_total_tax` - `fed_addl_medicare_withheld` - F, where F = floor(`fed_excess_ss_credit` in cents / 100), 0 when the key is absent (section 17.8, SS 10) | Helper 16. The existing `fed_balance` formula (section 10) with `fed_withheld` left out; section 16.7.2 puts the projection in its place. Additional Medicare withholding enters here and only here: the stub's federal income tax line excludes it (`research/31` 2.5: "Pay stubs show it inside Medicare, not inside federal income tax"), the person never adds it to "withheld so far", and the helper never adds it to the projection |
| `ny` | `ny_tax` | |
| `nyc` | `nyc_tax` | |
| `yonkers` | `yonkers_tax` | |
| `nj` | `nj_total_tax` | the balance the engine reports (`nj_balance` = `nj_total_tax` - `nj_withheld`), so refundable credits are already in T |

T can be negative (refundable credits); the steps below handle that like any other value.

#### 16.7.2 Projected withholding and the amount left (Worksheet 1-5 lines 2 to 5)

For each tax j and each active person on the return: W_td = withheld so far, W_pc = withheld per paycheck (cents; blank = 0 except where "Partial entries" makes the plan `MISSING_INPUT`).

1. Projected, cents: P = sum over active people on the return of (W_td + W_pc x n). (Worksheet 1-5 line 4: "Add lines 2, 3a, and 3b"; line 3a "multiply the amount of federal income tax now being withheld each payday by the number of paydays remaining", `research/29` 2a, W7 page 18.) Every remaining paycheck counts, including those before the change. P >= 0.
2. `projected_withheld` = floor((P + 50) / 100): P rounded half up to whole dollars. This is the rounding section 10 applies to an entered withholding, so a person who copies the projection into `withheld.*` sees the same balance.
3. `remaining` = T - `projected_withheld`. Whole dollars, signed: above 0 is a shortfall S = `remaining`; below 0 is an excess X = -`remaining` (line 5).

Status for the tax, first match:

| # | Status | When |
|---|---|---|
| 1 | `MISSING_INPUT` | "Partial entries" (section 16.4) |
| 2 | `NOT_APPLICABLE` | the tax is not applicable to the return (section 16.5), T = 0 and P = 0, with P in cents (Helper 20 reading c). So a tax that is not applicable, with T = 0 and P from 1 to 49 cents, has `projected_withheld` 0 and `remaining` 0 and is `BALANCED` |
| 3 | `BALANCED` | `remaining` = 0 |
| 4 | shortfall statuses | `remaining` > 0: sections 16.7.3 to 16.7.5 |
| 5 | excess statuses | `remaining` < 0: section 16.7.6 for `fed`, 16.7.7 for the others |

A tax that is not applicable but has T or P above 0 is not `NOT_APPLICABLE`; it runs rows 3 to 5 like any other (an entry withheld for a tax nobody owes is a refund, `OVER_WITHHELD` with reason `NONE`).

#### 16.7.3 Who can take the extra

Eligible people E for tax j: active people on the return who have a form line for j (section 16.5) and m > 0, in spouse index order.

#### 16.7.4 The split

Used for a shortfall S and an excess X alike; D is S or X (whole dollars, above 0). The result is d_i, each person's part, with d_i = 0 for every person not in E (Helper 3).

- E has one person: that person gets d = D (the share option has no effect).
- E has two people (joint only): weights. If a is null (V8): w_1 = p_1 x n_1 and w_2 = p_2 x n_2 (cents per paycheck times all paychecks left, "pay for the rest of the year"); if both are 0, w_1 = w_2 = 1. If a is a number: w_1 = a, w_2 = 10,000 - a.
- The "smaller" person has the smaller weight; equal weights: Spouse 1. With W = w_1 + w_2: d_small = floor((2 x D x w_small + W) / (2 x W)) (D x w_small / W rounded half up to a whole dollar, exact). d_other = D - d_small. So d_1 + d_2 = D exactly. A weight of 0 gives that person 0.

A share option that names a person not in E (no line for that tax, or m = 0) has no effect: E has one person and that person gets D. This follows Pub 505: "You can apply the amount on Worksheet 1-5, line 5, to only one job or divide it between the jobs any way you wish. For each job ... divide that amount by the number of paydays remaining" (`research/29` 2a, W7 page 5).

#### 16.7.5 Shortfall (`remaining` > 0)

- **E not empty**: status `INCREASE`, reason `NONE`. Split S into s_i. For each person in E: `extra_per_check` e_i = ceil(s_i / m_i) = floor((s_i + m_i - 1) / m_i); e_i = 0 when s_i = 0 (Helper 9). The line is `W4_STEP4C` for `fed` ("Add the amount, if any, on Step 4(c) of your previous Form W-4 to the amount on line 6", W7 page 18), `IT2104_LINE3`, `IT2104_LINE4` or `IT2104_LINE5` for `ny`, `nyc`, `yonkers`, `NJW4_LINE5` for `nj`, shown only when e_i > 0. Each tax has its own line: a Yonkers resident's `ny` extra goes on line 3 and the `yonkers` extra on line 5, each from its own shortfall (Helper 14). The output is an amount to add to whatever is on that line now, never a fixed total (`research/31` M4, Pub 15 page 26: "an employee may specify a dollar amount to be withheld each pay period in addition to the amount of withholding based on filing status"). `extra_total` = sum of e_i x m_i. `balance_after` = `remaining` - `extra_total` (0 or a small refund).
- **E empty, and some active person on the return has a form line for j** (every such person has m = 0): status `PAY_DIRECTLY_TOO_LATE`, reason `TOO_LATE` (Helper 5).
- **E empty, and no active person on the return has a form line for j**: status `PAY_DIRECTLY_NO_LINE` (Helper 13), reason, first match: `ASK_EMPLOYER_YONKERS` when j is `yonkers` and an active person on the return is a Yonkers worker; `OUT_OF_STATE_EMPLOYER` when j is optional for an active person on the return; otherwise `NO_JOB_FOR_TAX` (no active person on the return has a job that withholds this tax; for example New York tax at a NJ home whose only New York worker has no stub and no salary).
- Both pay-directly statuses: `direct_payment` = S, `due_date` = the tax's last estimated payment due date for the year (section 16.10; `nyc` and `yonkers` use the New York date), `extra_total` 0, `balance_after` 0. Direct payment is the estimated tax payment (1040-ES, IT-2105, NJ-1040-ES; `research/30` hard case 7; IT-2105 named in NYS-50 part 3-B, `research/31` 2.2; NJ-1040-ES vouchers, `research/31` 2.1). Pub 505: "You can't give your employer a payment to cover federal income tax withholding on salaries and wages for past pay periods or a payment for estimated tax" (`research/29` 2a, W7 page 5).

#### 16.7.6 Federal excess (`fed`, `remaining` < 0)

Pub 505 decrease: "Add the amount, if any, on Step 3 of your previous Form W-4 to the product of line 6 of Worksheet 1-5 multiplied by the total number of paydays in 2026 and enter the result on Step 3 of your new Form W-4" (`research/29` 2a, W7 page 18; confirmed `research/31` section 6). Pub 505 gives this for withholding "figured based on a 2026 Form W-4" (`research/31` 2.4); the helper does not test that condition, the page states it (Helper 15). The employer divides Step 3 by Table 3's count each pay period and floors the result at 0 per period (Worksheet 1A lines 3b, 3c, `research/29` 1c, W3 page 10), so the helper multiplies by N (Helper 10). The helper takes the person's current federal withholding per paycheck W_pc as the most Step 3 can remove per paycheck; it cannot see a Step 4(c) amount already on the form, which Step 3 does not reduce (page note, section 16.14).

- **E empty** (every active person has m = 0): status `OVER_WITHHELD`, reason `TOO_LATE`, every per-person number 0, `balance_after` = `remaining`.
- **E not empty**: split X into x_i. For each person in E with x_i > 0 (W_pc in cents, blank 0):
  - not capped when x_i x 100 <= W_pc x m_i: `step3_add` = floor(x_i x N_i / m_i);
  - capped otherwise (the cut is more than the whole current withholding, which Step 3 cannot go below, line 3c): `step3_add` = floor(W_pc x N_i / 100), which is 0 when W_pc is 0;
  - applied_i = floor(`step3_add` x m_i / N_i) whole dollars: what the entry removes over the m_i paychecks.
- Status, first match: the sum of `step3_add` over the people is 0 (nothing can be cut): `OVER_WITHHELD`, reason `NONE`, `over_per_check` = floor(x_i / m_i) for each person in E, `step3_add` 0, `balance_after` = `remaining`. Some person in E with x_i > 0 is capped: `DECREASE_STEP3_CAPPED`. Otherwise `DECREASE_STEP3`. Both decrease statuses: reason `NONE`, line `W4_STEP3` for each person with `step3_add` > 0, `balance_after` = `remaining` + sum of applied_i (0 or a small refund when nobody is capped; larger when capped).

#### 16.7.7 New York and New Jersey excess (`ny`, `nyc`, `yonkers`, `nj`, `remaining` < 0)

Status `OVER_WITHHELD`, no form entry and never a count of extra allowances (Helper 4; IT-2104 has no dollar decrease line, `research/30` "Accuracy limits"; allowances need a certified entitlement, `research/31` 1.2). `balance_after` = `remaining`.

- E empty: every per-person number 0; reason `TOO_LATE` when some active person on the return has a form line for j, else `NONE`.
- E not empty: reason `NONE`; split X into x_i; `over_per_check` = floor(x_i / m_i) for each person in E.

#### 16.7.8 Per-person fields

Every tax plan lists every person of `ReturnPlan.people` (section 16.9.1), in that order. Fields not set by the steps above are 0. `checks` is m for an active person, 0 otherwise. `share` is d_i (s_i or x_i) for a person in E, 0 otherwise. `line` is the line of section 16.7.5 when `extra_per_check` > 0, `W4_STEP3` when `step3_add` > 0, and "NONE" in every other case (also with `over_per_check` > 0).

#### 16.7.9 Large-extra warnings (Helper 6)

Per active person on a `READY` return: E_sum = sum over the five tax plans of that person's `extra_per_check` (whole dollars; 0 for a plan that is not `INCREASE`); W_sum = sum of that person's five `withheldPerCheck` amounts in cents, blank 0. W_sum includes the entries for taxes the person neither owes nor may have withheld (decided 2026-12-13, Helper 20 reading f). Only when E_sum > 0, first match:

1. E_sum x 100 + W_sum > p: PW12 (the extra plus what each paycheck already withholds for income tax is more than the gross pay; an employer cannot withhold more than it pays, `research/32` CHECK 9).
2. E_sum x 100 x 100 > 50 x p: PW11 (more than half of the gross pay per paycheck; `research/30` decision 7).

The 50 is the module constant `HELPER_EXTRA_WARN_PERCENT`. Neither warning changes any amount: the extra is never capped at the pay (Helper 2).

### 16.8 Penalty-free amount

Per `READY` return, three figures (whole dollars, 0 or more): the least extra withholding, on top of the projection, that avoids the underpayment penalty by this year's figures alone (Helper 2). A figure is null when a tax plan it reads is `MISSING_INPUT` (`fed` reads the `fed` plan; `ny` reads `ny`, `nyc` and `yonkers`; `nj` reads `nj`), or when a parameter it uses is null.

General form, with T_p the tax shown on the penalty form, paid the withholding the form counts, pct and floor from section 16.10 (all integers):

1. required = ceil(T_p x pct / 100) = floor((T_p x pct + 99) / 100) when T_p > 0; 0 when T_p <= 0.
2. by_percent = max(0, required - paid).
3. by_small = max(0, T_p - paid - floor + 1) (the balance after withholding must be "less than" the floor).
4. figure = min(by_percent, by_small).

| Figure | T_p | paid | pct | floor | Source |
|---|---|---|---|---|---|
| `penalty_free.fed` | `fed_total_tax` | fed `projected_withheld` + `fed_addl_medicare_withheld` + F (section 16.7.1; Form 2210 line 6 includes Schedule 3 line 11, section 17.8) | `fedSafeHarbourPercent` | `fedNoPenaltyBelow` | Form 2210 line 4 "Current year tax. Combine lines 1, 2, and 3" = Form 1040 line 22 + Schedule 2 lines 11 and 12 - refundable credits, which is `fed_total_tax`; line 6 "Withholding taxes" = Form 1040 line 25d, which includes the Additional Medicare Tax withheld (line 25c); line 5 "Multiply line 4 by 90%"; lines 4 and 7 "If less than $1,000, stop" (`research/32` CHECK 2, P1, P2, P4, P5; 2026 draft P3 the same) |
| `penalty_free.ny` (one combined figure, Helper 12) | `ny_tax` + `nyc_tax` + `yonkers_tax` | sum of the three `projected_withheld` | `nySafeHarbourPercent` | `nyNoPenaltyBelowPerTax` x k | IT-2105.9 line 12 "Current year tax (subtract line 11 from line 1)" (tax after the refundable credits of lines 2 to 10, which is the sum of the three keys, home invariant 15), line 13 "Multiply line 12 by 90%", line 14 withholding "from Form IT-201, lines 72, 73, and 74", line 15 "less than $300"; IT-2105.9-I line 15 "Multiply line e by $300" (`research/31` 1.1; `research/32` CHECK 2, P11, P12) |
| `penalty_free.nj` | `nj_total_tax` + `nj_property_credit` + `nj_eitc` + `nj_care_credit` + `nj_ctc` | nj `projected_withheld` + the same four credits | `njSafeHarbourPercent` | `njNoPenaltyBelow` | NJ-2210 line 1 "Tax (line 50, Form NJ-1040)", the tax before the refundable credits; line 2 "the total of lines 55, 56, 58, 59, 60, 61, 62, 63, 64, and 65" (withholding, property tax credit, earned income credit, ..., care credit, child tax credit); line 3 "If less than $400"; line 4a "Multiply the amount on line 1 by .80 (80%)". NJ-2210NR the same with NJ-1040NR line 47, which has no refundable credit in scope (the four credit keys are 0 at a NY home) (`research/32` CHECK 2, P6 to P10; Helper 17) |

For the federal figure, Additional Medicare withholding is part of "paid" because it is part of the tax (`fed_total_tax` includes Form 8959, section 11) and counts as withholding (`research/31` 2.5, Pub 505 page 24). This is the same single count as section 16.7.1: T_p - paid = fed `remaining` (Helper 16). For New Jersey the four credits sit on both sides, so T_p - paid = nj `remaining`, but the 80% applies to the larger line 50 amount.

k = the number of New York taxes the return is subject to (the IT-2105.9-I line 15 worksheet lines a to d; MCTMT is out of scope), counted from the people on the return:

- New York State when the return has a New York return: at a NY home always; at a NJ home when some person on the return has `workState` "NY" (as section 1), whatever that person's paystub or salary (decided 2026-12-13, Helper 20 reading d).
- New York City at a NYC home.
- Yonkers at a Yonkers home, or when a person on the return is a Yonkers worker (Helper 12).

k = 0 makes the floor 0; then T_p is 0 as well (no New York return, no city or Yonkers tax), so the figure is 0.

`penalty_free.provisional` (boolean) = `PARAMS[year].withholding.safeHarbourProvisional`: true for 2026, because the 2026 Form 2210 is only an early release draft and its instructions and the 2026 IT-2105.9 and IT-2105.9-I are not published (`research/32` section 1); the 2026 New Jersey values are confirmed by the 2026 NJ-2210 and NJ-2210NR (Helper 18).

Each figure is at most the shortfall of the same tax or taxes (by_small < T_p - paid + 1), so it never exceeds owing nothing. The figure holds for withholding, which counts as paid evenly over the year (`research/29` 3a W9 page 4; 3b N12; 3c J5 line 6). An estimated payment counts on its date, and "The penalty is figured separately for each installment due date" (W9 page 1); so for a pay-directly status the page says an earlier-quarter penalty may still apply (`research/30` hard case 7).

### 16.9 Outputs

#### 16.9.1 Where

`result.withholdingPlan` exists only when the helper is requested (section 16.4). Shape:

```
withholdingPlan: {
  returns: [ ReturnPlan, ... ],   // one per return; index r as the existing result (separate: r = spouse index)
  warnings: [ strings ]           // a set: each string at most once, order not part of the contract
}
ReturnPlan: {
  status: "READY" | "INCOMPLETE" | "NO_INPUT",
  people: [ spouse indices on the return ],   // joint [0, 1]; single, hoh [0]; separate [r]
  fed: TaxPlan | null, ny: TaxPlan | null, nyc: TaxPlan | null, yonkers: TaxPlan | null, nj: TaxPlan | null,
  penalty_free: { fed: int | null, ny: int | null, nj: int | null, provisional: bool } | null
}
```

Every key shown is always present (a value may be null as shown). Tests compare `warnings` as sets of strings.

#### 16.9.2 TaxPlan

| Key | Type | Meaning |
|---|---|---|
| `status` | string, section 16.9.3 | |
| `reason` | string, section 16.9.3 | why no form entry |
| `tax` | int | T (section 16.7.1), for every status |
| `projected_withheld` | int or null | section 16.7.2 step 2; null for `MISSING_INPUT` |
| `remaining` | int or null | T - `projected_withheld`; positive owed, negative refund, before any change; null for `MISSING_INPUT` |
| `extra_total` | int | sum of `extra_per_check` x effective checks; 0 unless `INCREASE` |
| `direct_payment` | int | amount to pay directly; 0 unless a pay-directly status |
| `due_date` | string "YYYY-MM-DD" or null | section 16.10 date for a pay-directly status; null otherwise |
| `balance_after` | int or null | expected balance after the entries (or payment); null for `MISSING_INPUT`; `remaining` for `NOT_APPLICABLE`, `BALANCED` and `OVER_WITHHELD` |
| `people` | array, one per person in `ReturnPlan.people`, same order | PersonPlan |

PersonPlan:

| Key | Type | Meaning |
|---|---|---|
| `spouse` | 0 or 1 | |
| `line` | string | "W4_STEP4C", "W4_STEP3", "IT2104_LINE3", "IT2104_LINE4", "IT2104_LINE5", "NJW4_LINE5", "NONE" (section 16.7.8) |
| `share` | int | d_i of section 16.7.4 (s_i or x_i), else 0 |
| `checks` | int | effective checks m (0 for a person not active) |
| `extra_per_check` | int | e_i (section 16.7.5), else 0 |
| `step3_add` | int | section 16.7.6, else 0 |
| `over_per_check` | int | sections 16.7.6 and 16.7.7, else 0 |

`MISSING_INPUT`: `projected_withheld`, `remaining`, `balance_after` null; every other number 0 (`tax` is T, `checks` is m); `line` "NONE". All amounts are whole dollars. No other key is part of the contract.

#### 16.9.3 Status and reason codes

Fixed lists; code never builds a decision from free text.

| Code | Level | Meaning |
|---|---|---|
| `READY`, `INCOMPLETE`, `NO_INPUT` | return | section 16.4 |
| `MISSING_INPUT` | tax | a required stub entry is blank |
| `NOT_APPLICABLE` | tax | the tax does not concern this return |
| `BALANCED` | tax | projection equals the tax |
| `INCREASE` | tax | extra per paycheck on a form line |
| `PAY_DIRECTLY_TOO_LATE` | tax | a form line exists but no paycheck is left after a change |
| `PAY_DIRECTLY_NO_LINE` | tax | no form line for this tax for anyone on the return |
| `DECREASE_STEP3` | tax (`fed` only) | Step 3 entry |
| `DECREASE_STEP3_CAPPED` | tax (`fed` only) | Step 3 entry that brings at least one person's federal withholding to 0; a refund remains |
| `OVER_WITHHELD` | tax | refund; amount per paycheck shown where a person can take it, no form entry |

Reason codes: `NONE` (an entry was given, or nothing to do), `TOO_LATE` (a line exists but no paycheck is left after a change), `OUT_OF_STATE_EMPLOYER` (the person's only employer is in the other state and need not withhold this tax; pay directly), `ASK_EMPLOYER_YONKERS` (Yonkers nonresident earnings tax; no form line is stated; ask the employer or pay directly), `NO_JOB_FOR_TAX` (no active person on the return has a job that withholds this tax; pay directly). `MISSING_INPUT`, `NOT_APPLICABLE`, `BALANCED`, `INCREASE` and `DECREASE_*` always carry `NONE`; `OVER_WITHHELD` carries `NONE` or `TOO_LATE`.

#### 16.9.4 Warnings (exact strings)

Tax names: `fed` "federal", `ny` "New York State", `nyc` "New York City", `yonkers` "Yonkers", `nj` "New Jersey". `<M>` and `<v>` are plain integers (no separators); `<v>` for PW9 is 0 or 1.

| Code | Fires | String |
|---|---|---|
| PW1 | V1 | `<tag> has no job; pay stub entries ignored.` |
| PW2 | V7 | `<tag> withholding plan needs pay frequency, paychecks left and pay per paycheck.` |
| PW3 | V2 | `<tag> pay frequency is not known; use weekly, biweekly, semimonthly or monthly.` |
| PW4 | V3 | `<tag> paychecks left must be a whole number from 0 to <M>; set to <v>.` |
| PW5 | V4 | `<tag> paychecks before the change must be a whole number from 0 to paychecks left; set to <v>.` |
| PW6 | V3 to V6 | `<label> is not a number; left blank.` |
| PW7 | V5, V6 | `<label> was negative; set to 0.` |
| PW8 | return status | `<tag> works but has no pay stub entries; the withholding plan for this return is incomplete.` |
| PW9 | V8 | `withholdingPlan.extraShareA must be between 0 and 1; set to <v>.` |
| PW10 | partial entries | `<tag> <tax> withheld so far and withheld per paycheck are both needed.` |
| PW11 | section 16.7.9 | `<tag> extra withholding is more than half of each paycheck.` |
| PW12 | section 16.7.9 | `<tag> extra withholding plus what is already withheld is more than each paycheck; an employer cannot withhold more than the pay, so pay the rest directly.` |

The page rewrites each into plain words (`WARNING_REWRITES`), as section 11 requires.

### 16.10 Year parameters

Group `PARAMS[year].withholding`; code never compares the year (hard rule 4). The large-extra share (50%) is the module constant `HELPER_EXTRA_WARN_PERCENT = 50`, citing `research/30` decision 7 (a page choice, the same every year).

| Key | 2025 | 2026 | Source |
|---|---|---|---|
| `periodsPerYear.weekly` / `.biweekly` / `.semimonthly` / `.monthly` (N) | 52 / 26 / 24 / 12 | 52 / 26 / 24 / 12 | `research/29` 1c and 6: Pub 15-T Table 3 "Monthly Semimonthly Biweekly Weekly ... 12 24 26 52" (W3 page 10; W4 page 9 "the same lines"); NYS-50-T-Y Table P (N7 page 25) agrees |
| `maxChecksLeft.weekly` / `.biweekly` / `.semimonthly` / `.monthly` (M) | 53 / 27 / 24 / 12 | 53 / 27 / 24 / 12 | Helper 10; `research/32` CHECK 6 (a 365 or 366 day year holds at most 53 weekly and 27 biweekly paydays; twice a month and monthly are fixed) |
| `safeHarbourProvisional` | false | true | Helper 18; `research/32` section 1: 2026 Form 2210 draft only (P3), 2026 IT-2105.9 and IT-2105.9-I not published (404 on 2026-12-13) |
| `fedSafeHarbourPercent` | 90 | 90 | 2025: Form 2210 line 5 "Multiply line 4 by 90% (0.90)" (`research/32` P1); W9 page 1 "90% of your 2025 tax". 2026: draft Form 2210 (2026) line 5 the same (P3); W7 page 24 "90% of your total expected tax for 2026" (`research/29` 3a) |
| `fedNoPenaltyBelow` | 1000 | 1000 | 2025: Form 2210 lines 4 and 7 "If less than $1,000, stop" (P1); W9 pages 1, 2. 2026: draft Form 2210 (2026) the same (P3); W7 page 21 "at least $1,000" |
| `fedLastDueDate` | "2026-01-15" | "2027-01-15" | Form 1040-ES (2025) page 3 "4th payment ... Jan. 15, 2026"; (2026) page 5 "Jan. 15, 2027" (`research/32` CHECK 3, P13, P14); W7 page 25 |
| `nySafeHarbourPercent` | 90 | 90 | 2025: IT-2105.9 line 13 "Multiply line 12 by 90% (.90)" (P11); N12. 2026: N13 "at least 90%" (`research/29` 3b) |
| `nyNoPenaltyBelowPerTax` | 300 | 300 | 2025: IT-2105.9 line 15 "less than $300" and IT-2105.9-I "Multiply line e by $300" (`research/31` 1.1; P11, P12); 2026: N13 "at least $300 of either New York State, New York City, or Yonkers tax" (estimate requirement). Used once on the combined New York figure (Helper 12) |
| `nyLastDueDate` (also New York City and Yonkers) | "2026-01-15" | "2027-01-15" | IT-2105-I (2025) page 1 "January 15, 2026"; IT-2105 (2025) "Calendar-year filer due dates: ... January 15, 2026"; IT-2105-I (2026) and IT-2105 (2026) "January 15, 2027" (`research/32` CHECK 3, P15, P16) |
| `njSafeHarbourPercent` | 80 | 80 | NJ-2210 (2025) line 4a ".80 (80%)" and page 3 "at least 80% of your 2025 tax liability" (J5; P6); NJ-2210 (2026) the same with "2026" (P7) |
| `njNoPenaltyBelow` | 400 | 400 | NJ-2210 (2025) line 3 "If less than $400" (J5; P6); NJ-2210 (2026) line 3 the same (P7); NJ-2210NR both years the same (P8, P9) |
| `njLastDueDate` | "2026-01-15" | "2027-01-15" | NJ-2210 (2025) "(D) Jan 15, 2026" (J5; P6); NJ-1040-ES (2026) "JANUARY 15, 2027" (J6; P17) and NJ-2210 (2026) "(D) Jan 15, 2027" (P7) |

None of the four January dates falls on a weekend or holiday (2026-01-15 is a Thursday, 2027-01-15 a Friday); the forms print dates already shifted ("June 16, 2025"), so the parameter is the printed date. If a future year leaves a parameter unknown it is null: a null due date gives `due_date` null, and a null percent or floor gives a null `penalty_free` figure.

### 16.11 Invariants

1. **No helper input, no change.** With every person's `paystub` absent (any `withholdingPlan`, including an out-of-range `extraShareA`), the result has no `withholdingPlan` key and is byte-identical to the result without the helper: every existing vector and generated household (Helper 8).
2. **Helper never changes existing outputs.** For every input, `filingStatus`, `home`, `values`, `warnings`, `returns` are identical with and without the helper keys.
3. **Split sums.** For `INCREASE`, `DECREASE_*` and `OVER_WITHHELD` with E not empty: the sum of `share` over the people equals |`remaining`| exactly.
4. **Increase covers the shortfall.** For `INCREASE`: 0 <= `extra_total` - `remaining` <= sum over people with `share` > 0 of (`checks` - 1). So `balance_after` is between -(that sum) and 0.
5. **Decrease never causes owing.** For `DECREASE_*`: `remaining` <= `balance_after` <= 0. For each person with `step3_add` > 0: applied <= `share`; if not capped, `share` - applied < 1 + `checks` / N (below 2.04 for every frequency, as `checks` <= M <= N + 1).
6. **Whole dollars, signs.** Every amount is an integer; `extra_per_check`, `step3_add`, `over_per_check`, `extra_total`, `direct_payment`, `share`, `checks` and every `penalty_free` figure are 0 or more.
7. **Pay directly covers it.** For a pay-directly status, `direct_payment` = `remaining` > 0, `balance_after` = 0 and `due_date` is the year's date for that tax.
8. **No line where none is supported.** No PersonPlan has `NJW4_LINE5` for a person with `workState` "NY"; `IT2104_LINE3`, `IT2104_LINE4` or `IT2104_LINE5` for a person with `workState` "NJ"; `IT2104_LINE4` outside a NYC home; `IT2104_LINE5` outside a Yonkers home, so never for a Yonkers worker (Helper 13). No output names an allowance (Helper 4). `line` is not "NONE" exactly when `extra_per_check` > 0 or `step3_add` > 0.
9. **Additional Medicare once.** fed `remaining` equals the existing `fed_balance` the engine would report with `fed_withheld` = `projected_withheld`, rounded up to a whole dollar (equal when `fed_excess_ss_credit` is absent or whole; Helper 16, section 17.8).
10. **Penalty-free bounds.** `penalty_free.fed` <= max(0, fed `remaining`); `penalty_free.ny` <= max(0, sum of the ny, nyc, yonkers `remaining`); `penalty_free.nj` <= max(0, nj `remaining`).
11. **Joint swap.** Swapping `spouses[0]` and `spouses[1]` (every per-person key including `paystub`) and replacing `extraShareA` s by 1 - s swaps every PersonPlan's numbers between the two people (each keeps its `spouse` index), leaves every return-level and tax-level value identical, and swaps "Spouse 1" and "Spouse 2" in every warning string. Holds when `extraShareA` is null or has at most 4 decimals, and the two weights of section 16.7.4 differ for every split (an exact tie goes to Spouse 1, as filing status invariant 3).
12. **Separate stands alone.** Each return's plan depends only on its own spouse's entries and its own `returns[r].values`; `extraShareA` has no effect and produces no warning.
13. **One-person ignores Spouse 2.** `spouses[1]` (its `paystub` included) has no effect on the plan or its warnings for single and head of household.
14. **End to end.** For a tax with status `INCREASE` on a return where neither federal nor New York itemizes (`fed_itemizes` and `ny_itemizes` false, so the year's tax does not depend on withholding entries), entering `withheld` for that tax as `projected_withheld` + `extra_total` (household total on `spouses[0]` for joint, the spouse's own for separate, other jurisdictions blank) gives an existing balance equal to `balance_after` (`research/30` "How to verify").

### 16.12 Fixed test cases

Two sets.

- **Whole households**: `research/32` section 3, cases 1 to 13 (10a to 10c included): input, the engine's year tax, and every expected output key, worked by hand under these rules before either build existed. `research/32` section 4 compares them with the cases below.
- **Helper stage alone**: the cases below. Both builds expose the stage (`_internal.planWithholding` in the engine, `plan_withholding` in the reference). It takes the year, filing status, home, the cleaned people (`workState`, `salary`, Yonkers worker flag, raw `paystub`), the raw `withholdingPlan`, and per return the eleven values `fed_total_tax`, `fed_addl_medicare_withheld`, `fed_excess_ss_credit` (absent: 0, section 17.8), `ny_tax`, `nyc_tax`, `yonkers_tax`, `nj_total_tax`, `nj_property_credit`, `nj_eitc`, `nj_care_credit`, `nj_ctc`; it returns what `withholdingPlan` would hold.

In the cases below the four New Jersey credits are 0 and the reason is `NONE` unless stated. Cases 1 and 2 are the `research/30` worked examples as whole households (the year's tax from the engine, as `research/30` reports it; `research/31` section 4 reproduced every input figure). Blank entries are omitted. NYC and Yonkers plans not mentioned are `NOT_APPLICABLE` with zeros. All 2026 (so `penalty_free.provisional` true) unless stated.

**Case 1: New Jersey couple, both working in New York (`research/30` worked example 1).** Joint, NJ home. Spouse 1 salary 119,999.88, NY, `biweekly` (N 26), `checksLeft` 6, `payPerCheck` 4,615.38, fed so far 7,723.00, per check 386.15, ny 4,743.60 / 237.18. Spouse 2 salary 79,999.92, NY, `semimonthly` (N 24), `checksLeft` 6, `payPerCheck` 3,333.33, fed 3,929.94 / 218.33, ny 2,794.86 / 155.27. No `withheld.*`. Year's tax: `fed_total_tax` 26,340, `fed_addl_medicare_withheld` 0, `ny_tax` 10,666, `nj_total_tax` 0 (credit for New York tax 8,570 equals the tax 8,570).

- Federal: P = 772,300 + 6 x 38,615 + 392,994 + 6 x 21,833 = 1,527,982 cents; `projected_withheld` = floor(1,528,032 / 100) = 15,280; `remaining` 11,060. Weights w_1 = 461,538 x 6 = 2,769,228, w_2 = 333,333 x 6 = 1,999,998, W = 4,769,226; smaller is Spouse 2: d_2 = floor((2 x 11,060 x 1,999,998 + 4,769,226) / 9,538,452) = floor(44,244,725,016 / 9,538,452) = 4,638; d_1 = 6,422. e_1 = ceil(6,422 / 6) = 1,071; e_2 = ceil(4,638 / 6) = 773. `extra_total` = 6,426 + 4,638 = 11,064; `balance_after` -4.
- New York State: P = 474,360 + 6 x 23,718 + 279,486 + 6 x 15,527 = 989,316; `projected_withheld` 9,893; `remaining` 773. d_2 = floor(3,096,766,134 / 9,538,452) = 324; d_1 = 449. e_1 = 75; e_2 = 54. `extra_total` 774; `balance_after` -1.
- New Jersey: optional for both, blank = 0; T 0, P 0, but applicable: `BALANCED`. (With New Jersey tax left it would be `PAY_DIRECTLY_NO_LINE` with `OUT_OF_STATE_EMPLOYER`.)
- All 6 paychecks count as after the change (`checksBeforeChange` 0), as `research/30` did; `research/31` section 3 notes the 30-day rule may cost one or two of them.
- Penalty-free: fed required = ceil(26,340 x 90 / 100) = 23,706; by_percent 8,426; by_small = 26,340 - 15,280 - 1,000 + 1 = 10,061; figure 8,426. ny: T_p 10,666, paid 9,893, k 1; required 9,600 < 9,893: 0. nj 0. Large extra: Spouse 1 E_sum 1,146: 11,460,000 <= 50 x 461,538 and 114,600 + 38,615 + 23,718 <= 461,538; Spouse 2 E_sum 827: 8,270,000 <= 50 x 333,333 and 82,700 + 21,833 + 15,527 <= 333,333: no warning.

| Tax | status | tax | projected | remaining | extra_total | balance_after | Spouse 1 (line, share, checks, extra) | Spouse 2 |
|---|---|---|---|---|---|---|---|---|
| fed | INCREASE | 26,340 | 15,280 | 11,060 | 11,064 | -4 | W4_STEP4C, 6,422, 6, 1,071 | W4_STEP4C, 4,638, 6, 773 |
| ny | INCREASE | 10,666 | 9,893 | 773 | 774 | -1 | IT2104_LINE3, 449, 6, 75 | IT2104_LINE3, 324, 6, 54 |
| nj | BALANCED | 0 | 0 | 0 | 0 | 0 | NONE, 0, 6, 0 | NONE, 0, 6, 0 |

`penalty_free` { fed 8,426, ny 0, nj 0 }. Warnings: none.

**Case 1b**: case 1 with `extraShareA` 1 (the `research/30` layout, all on the higher paying job). a = 10,000; w_2 = 0, so Spouse 1 gets all: fed e_1 = ceil(11,060 / 6) = 1,844 (`extra_total` 11,064, `balance_after` -4), ny e_1 = ceil(773 / 6) = 129 (`extra_total` 774, `balance_after` -1); Spouse 2 all 0 with line "NONE" and `checks` 6. These match `research/30` ("W-4 Step 4(c): 0 + 1,844", "IT-2104 line 3: 129").

**Case 2: New York City single filer after a raise (`research/30` worked example 2).** Single, NYC home. Salary 99,999.96, NY, `semimonthly`, `checksLeft` 6, `payPerCheck` 4,583.33; fed 9,327.48 / 640.42, ny 3,540.60 / 231.30, nyc 2,686.44 / 172.86. Year's tax: fed 13,176 (Additional Medicare 0), ny 4,861, nyc 3,175.

- fed: P = 932,748 + 6 x 64,042 = 1,317,000; projected 13,170; remaining 6; e = 1; `INCREASE`, `extra_total` 6, `balance_after` 0.
- ny: P = 354,060 + 6 x 23,130 = 492,840; projected 4,928; remaining -67; `OVER_WITHHELD`, `over_per_check` floor(67 / 6) = 11, share 67, `balance_after` -67.
- nyc: P = 268,644 + 6 x 17,286 = 372,360; projected 3,724; remaining -549; `OVER_WITHHELD`, `over_per_check` 91, share 549, `balance_after` -549.
- nj: `NOT_APPLICABLE`.
- Penalty-free: fed by_small = 13,176 - 13,170 - 999 < 0: 0. ny (combined): T_p 8,036, paid 8,652, k 2; T_p - paid = -616: 0. nj 0. No warnings. No allowance count is given for either New York refund (Helper 4; `research/30` had found about 52 city allowances would be needed).

**Case 3: refund with a Step 3 entry.** Single, NJ home, works NJ, `biweekly` (N 26), `checksLeft` 10, `payPerCheck` 3,000; fed 6,400.00 / 400.00; nj 1,500.00 / 60.00. Values: `fed_total_tax` 9,000, Additional Medicare 0, `nj_total_tax` 2,000.

- fed: P = 1,040,000; projected 10,400; remaining -1,400. x = 1,400, m = 10; 140,000 <= 400,000, not capped. `step3_add` = floor(1,400 x 26 / 10) = 3,640; applied = floor(3,640 x 10 / 26) = 1,400. `DECREASE_STEP3`, line W4_STEP3, `balance_after` 0.
- nj: P = 210,000; projected 2,100; remaining -100; `OVER_WITHHELD`, `over_per_check` 10, `balance_after` -100.
- ny: `NOT_APPLICABLE`. Penalty-free: all 0.

**Case 3b (capped)**: case 3 with fed 9,600.00 / 50.00. P = 1,010,000; projected 10,100; remaining -1,100; 110,000 > 50,000, capped: `step3_add` = floor(5,000 x 26 / 100) = 1,300; applied = floor(1,300 x 10 / 26) = 500. `DECREASE_STEP3_CAPPED`, `balance_after` -600.

**Case 3c (nothing to cut)**: case 3 with fed 10,400.00 / 0.00. P = 1,040,000; remaining -1,400; capped with `step3_add` 0; the sum is 0: `OVER_WITHHELD`, reason `NONE`, `over_per_check` 140, line NONE, `balance_after` -1,400.

**Case 4: married filing separately, NY home, Spouse 1 works NY, Spouse 2 works NJ.**

- Return A (Spouse 1, `monthly`, N 12, `checksLeft` 3, `payPerCheck` 5,000; fed 4,000 / 300; ny 1,500 / 150). Values: `fed_total_tax` 5,000, Additional Medicare 0, `ny_tax` 2,000, `nj_total_tax` 0. fed: projected 4,900; remaining 100; e = 34; `extra_total` 102; `balance_after` -2. ny: projected 1,950; remaining 50; e = 17, IT2104_LINE3; `extra_total` 51; `balance_after` -1. nj `NOT_APPLICABLE`. Penalty-free all 0.
- Return B (Spouse 2, `weekly`, N 52, `checksLeft` 4, `checksBeforeChange` 1, so m = 3, `payPerCheck` 1,500; fed 2,400 / 50; nj 1,600 / 30; ny blank). Values: `fed_total_tax` 3,000, `ny_tax` 200 (after the credit for New Jersey tax), `nj_total_tax` 1,800. fed: projected 2,600; remaining 400; e = 134; `extra_total` 402; `balance_after` -2. nj: projected 1,720; remaining 80; e = 27, NJW4_LINE5; `extra_total` 81; `balance_after` -1. ny: optional for Spouse 2, no line: projected 0, remaining 200, `PAY_DIRECTLY_NO_LINE`, `OUT_OF_STATE_EMPLOYER`, `direct_payment` 200, `due_date` "2027-01-15", `balance_after` 0. Penalty-free all 0.
- `extraShareA` has no effect on either return (invariant 12).

**Case 5: New Jersey resident working in New Jersey, joint, Spouse 2 not working.** Spouse 1 NJ, `semimonthly` (N 24), `checksLeft` 8, `checksBeforeChange` 2 (m = 6), `payPerCheck` 6,000; fed 7,000.40 / 300.00; nj 2,200.00 / 90.00. Spouse 2 `workState` "none", no paystub. Values: `fed_total_tax` 12,000, Additional Medicare 0, `nj_total_tax` 3,000.

- fed: P = 940,040; projected floor(940,090 / 100) = 9,400; remaining 2,600; only Spouse 1 eligible: e = 434; `extra_total` 2,604; `balance_after` -4. Spouse 2: line NONE, checks 0.
- nj: P = 292,000; projected 2,920; remaining 80; e = 14; `extra_total` 84; `balance_after` -4. ny `NOT_APPLICABLE`.
- Penalty-free fed: required 10,800; by_percent 1,400; by_small 1,601; figure 1,400. nj 0. ny 0. Large extra: 448 per check, no warning.

**Case 6: New York City resident, large extra.** Single, NYC home, works NY, `monthly` (N 12), `checksLeft` 2, `payPerCheck` 4,000; fed 15,000 / 900; ny 3,800 / 300; nyc 2,300 / 200. Values: `fed_total_tax` 20,000, Additional Medicare 0, `ny_tax` 5,000, `nyc_tax` 3,000.

- fed: projected 16,800; remaining 3,200; e = 1,600 (W4_STEP4C); `balance_after` 0. ny: projected 4,400; remaining 600; e = 300 (IT2104_LINE3). nyc: projected 2,700; remaining 300; e = 150 (IT2104_LINE4).
- Large extra: E_sum 2,050. Exceeds-pay: 205,000 + 90,000 + 30,000 + 20,000 = 345,000 <= 400,000, no. Half-pay: 20,500,000 > 20,000,000: warning `Spouse 1 extra withholding is more than half of each paycheck.`
- Penalty-free fed: required 18,000; by_percent 1,200; by_small 2,201; figure 1,200. ny: T_p 8,000, paid 7,100, k 2 (floor 600); required 7,200; by_percent 100; by_small 301; figure 100. nj 0.

**Case 7: Yonkers job for a New Jersey resident.** Single, NJ home, works NY, `workInYonkers` true, `biweekly` (N 26), `checksLeft` 5, `payPerCheck` 2,500; fed 6,500 / 300; ny 2,400 / 110; yonkers 180 / 10; nj blank. Values: `fed_total_tax` 8,000, Additional Medicare 0, `ny_tax` 3,000, `yonkers_tax` 250, `nj_total_tax` 30.

- fed: projected 8,000; `BALANCED`. ny: projected 2,950; remaining 50; e = 10 (IT2104_LINE3).
- yonkers: required (Yonkers worker), projected 230; remaining 20; no line: `PAY_DIRECTLY_NO_LINE`, `ASK_EMPLOYER_YONKERS`, `direct_payment` 20, `due_date` "2027-01-15".
- nj: optional, projected 0, remaining 30; `PAY_DIRECTLY_NO_LINE`, `OUT_OF_STATE_EMPLOYER`, `direct_payment` 30, `due_date` "2027-01-15".
- Penalty-free: fed 0; ny combined T_p 3,250, paid 3,180, k 2: 0; nj 0.

**Case 8: zero paychecks left.** Joint, NJ home. Spouse 1 NY, `biweekly`, `checksLeft` 0, `payPerCheck` 5,000; fed 18,000 / 600; ny 6,100 / 250. Spouse 2 NJ, `monthly`, `checksLeft` 0, `payPerCheck` 4,000; fed 9,000 / 700; nj 2,000 / 100. Values: `fed_total_tax` 30,000, Additional Medicare 0, `ny_tax` 6,000, `nj_total_tax` 2,500.

- fed: projected 27,000; remaining 3,000; both have a W-4 line but m = 0: `PAY_DIRECTLY_TOO_LATE`, `TOO_LATE`, `direct_payment` 3,000, `due_date` "2027-01-15", `balance_after` 0.
- ny: projected 6,100; remaining -100; E empty, Spouse 1 has a line: `OVER_WITHHELD`, `TOO_LATE`, `over_per_check` 0, `balance_after` -100.
- nj: projected 2,000; remaining 500; line only for Spouse 2, m = 0: `PAY_DIRECTLY_TOO_LATE`, `TOO_LATE`, `direct_payment` 500.
- Penalty-free: fed 0 (required 27,000 = paid); nj 0 (required 2,000 = paid); ny 0. Every person: checks 0, every amount 0, line NONE. The same with every "per check" entry blank (n = 0).

**Case 9: no helper input.** Any existing vector with no `paystub`: no `withholdingPlan` key; output byte-identical (invariant 1). Also with `withholdingPlan.extraShareA` 0.3 (and 2) alone, and with `paystub: {}`, `paystub: []`, `paystub: {"frequency": ""}` and `paystub: {"unknownKey": 5}` on both people.

**Case 10: Yonkers resident, state and Yonkers each on their own line.** Single, Yonkers home, works NY, `monthly` (N 12), `checksLeft` 4, `payPerCheck` 5,000; fed 10,000 / 500; ny 2,800 / 250; yonkers 500 / 40. Values: `fed_total_tax` 12,000, Additional Medicare 0, `ny_tax` 4,000, `yonkers_tax` 700.

- fed: projected 12,000; `BALANCED`. ny: projected 3,800; remaining 200; e = 50 (IT2104_LINE3). yonkers: projected 660; remaining 40; e = 10 (IT2104_LINE5). The line 3 extra does not reduce the Yonkers figure (Helper 14).
- Penalty-free: ny combined T_p 4,700, paid 4,460, k 2: 0. fed 0, nj 0.

**Case 11: New Jersey refundable credit in the penalty test.** Joint, NJ home, both NJ (stage level). Values: `nj_total_tax` 2,883, `nj_care_credit` 420, other credits 0; New Jersey P = 184,500. nj remaining 1,038. T_p = 3,303; paid = 2,265; required = ceil(3,303 x 80 / 100) = 2,643; by_percent 378; by_small 639; `penalty_free.nj` 378 (whole household: `research/32` case 13).

**Outside check.** Pub 505: "$4,459 ÷ 49 remaining paydays" gives "$91" (`research/29` 2a, W7 page 5): one eligible person, remaining 4,459, m 49: e = 91, `extra_total` 4,459, `balance_after` 0.

### 16.13 What the helper does not cover

From `research/31` section 3 (Helper 21). None changes a computation; each is a page note near the helper.

| # | Topic | Official text (`research/31` section 3) | What the page says |
|---|---|---|---|
| M1 | Two employers in one year and Social Security | Pub 505 (2026) page 24: "you will have excess social security or tier 1 railroad retirement tax withholding for 2026 only if your wages and compensation from two or more employers are more than $184,500" | "Extra Social Security from two or more employers counts in the plan only if you entered it under Less common situations." (section 17.8 counts it when entered) |
| M2 | Additional Medicare Tax restarts at each employer | Pub 15 (2026) page 30: "You're required to begin withholding Additional Medicare Tax in the pay period in which you pay wages in excess of $200,000 to an employee" | "With two employers in one year, each starts the extra 0.9% Medicare withholding only above $200,000 of its own pay, so the calculator may count more of it as already withheld than your stubs show." |
| M3 | New Jersey withholding wages differ from federal | NJ-WT page 6: subject to withholding: "Employee contributions to retirement plans other than a 401(k) in the year they are made", "401(k) contributions that exceed the federal limit" | Nothing for the plan (it works from the stub). The page says: "Use the New Jersey amounts on your stub as shown; they can be figured on different pay than the federal ones." |
| M4 | Withholding cannot be a fixed amount, only an addition | Pub 15 (2026) page 26: "Your employees may not base their withholding amounts on a fixed dollar amount or percentage. However, an employee may specify a dollar amount to be withheld each pay period in addition" | Every number is shown as "add $X to line Y", never as a total to withhold (section 16.7.5) |
| M5 | Claiming exempt | Form W-4 (2026) page 2: "You will need to submit a new Form W-4 by February 16, 2027"; Pub 15 (2026) page 27: "an employee must give you a new Form W-4 by February 15" | The plan never suggests "exempt". If the person asks: "Exempt is only for people who owed no federal income tax last year and expect to owe none this year; it is not a way to lower withholding." |
| M6 | Years with 27 biweekly or 53 weekly paydays | Pub 505 (2026) page 18 multiplies by "the total number of paydays in 2026"; Pub 15-T Worksheet 1A divides Step 3 by Table 3's count ("Biweekly ... 26") | Covered by Helper 10: the person enters the paychecks actually left (up to 27 or 53) and Step 3 uses Table 3's count, which is what the employer divides by |

### 16.14 Page notes (not rules)

What the page shows around the helper. These are not part of either build's contract. Since section 18 the helper's main view is the plan for next year; the notes below described the catch-up for the rest of the selected year, which the page no longer shows (2026-12-16, 20.8.5). They stay for the wording the plan for next year reuses. Section 18.11 says which of them also apply to the next-year plan and which change.

- Per working person, in plain words: how often you are paid; how many paychecks are left this year; for each tax shown on the stub, the amount taken out so far this year and on the latest paycheck. Show only the taxes of section 16.5 for that person (required and optional). In one closed fold, "Fine-tune" (it shows how many of its boxes hold an entry, and opens when one of them has a problem): gross pay per paycheck, how many of the paychecks come before a new form could start, and, joint, who takes the extra. A blank pay per paycheck is sent as the yearly salary divided by `periodsPerYear` (section 16.10), in whole cents rounded half up; the box, the saved data and the export file stay blank (decisions 2026-12-14, "W-4 helper form simplified"). Whole numbers only for the two counts, up to the bound of section 16.10.
- Under "What this helper does not cover": "In years with 27 every-two-weeks or 53 weekly paydays, enter the paychecks you will actually get." (Helper 10.)
- Next to "paychecks before a new form could start": "Blank means 0."; under the folded "How this is figured": "A new form must start by the first payroll period ending 30 or more days after your employer gets it", with the quote "begin withholding no later than the start of the first payroll period ending on or after the 30th day from the date when you received the replacement Form W-4" (`research/29` 1e, W5 page 26; Helper 5).
- Shown per person and tax: "on Form Z, line Y, add $X per paycheck to what is there now, for N paychecks", and for pay-directly statuses "Pay $X directly by <date> with an estimated payment (form)". Folded under "How this is figured": the tax for the year, what is on track to be taken out, the remaining refund or amount owed, and the pay-directly reason in plain words (too late in the year; "this form has no line for it, ask your employer or pay directly"; or, for `NO_JOB_FOR_TAX`, "no job here withholds this tax"). For New York and New Jersey over-withholding: "About $X too much is taken out of each paycheck; you get it back when you file."
- For an `INCREASE` or `DECREASE_*` result, the January note (shown): "In January, give your employer a new form again. These amounts are too high for a whole year" (`research/29` 2a, W7 page 18: "The later in the year you change your Form W-4, the more important it is that you submit a new form the following January.").
- Federal Step 3: "Add $X to what is there now. Leave Step 4(c) as it is." and "If your W-4 is from before <year>, fill in a new <year> W-4 the same way and add the amount on Step 3." (Helper 15.) Then, once: "The amount to add is not what the credits for your dependents are worth: it goes on top of whatever Step 3 already holds, so that the remaining paychecks take out less." Reason (New forms 14): Step 3 is named "dependents and other credits" (20.8.2 S7), and `step3_add` is floor(x_i x N_i / m_i) (16.7.6), an amount set by the excess x_i and the paychecks left, which the employer spreads over the year's N_i paychecks (Pub 15-T, 16.7.6), so adding it lowers each remaining paycheck; it is not computed from the dependents. If capped: "This only brings federal withholding to zero; if Step 4(c) has an amount, lower it first." For a federal `OVER_WITHHELD` with a person in E: "No federal income tax is taken out of your paychecks now, so a new form cannot lower it."
- Never a total amount to withhold, only an amount added to the line (`research/31` M4). Never more allowances on IT-2104 or NJ-W4 to cut withholding (Helper 4): "You get the extra back when you file. Their allowances follow the form worksheets, not the refund."
- Penalty-free note (folded under "How this is figured", with the notes on employer agreement, January payments, the 2026 forms and the assumption below): "Withholding at least $X more avoids a penalty. To owe nothing, use the amounts above." The New York note is one figure for state, city and Yonkers together (Helper 12). For a pay-directly status: "A payment made in January counts only from that date; a penalty for earlier in the year may still apply." For 2026 add: "The 2026 federal and New York penalty forms are not out yet, so this uses the rules published so far." (Helper 18.)
- Next to a January due date (optional): federal "You don't have to make the payment due January 15 if you file your return by February 2, 2026 (2025 tax) or February 1, 2027 (2026 tax) and pay the entire balance due"; New York "If you file your New York return on or before January 31 and pay the full balance, you do not have to make the January 15 payment" (`research/32` CHECK 3, P13 to P15).
- New York and New Jersey dollar lines work only by agreement with the employer ("under special agreement with your employer", `research/29` 4a N1; "An agreement in writing", 5b J2 page 10).
- Reason `OUT_OF_STATE_EMPLOYER`, New Jersey tax at a New York job: "Your New York employer does not have to withhold New Jersey tax. Ask it to, or pay New Jersey directly with an estimated payment (NJ-1040-ES)." New York, New York City or Yonkers tax at a New Jersey job: "Your New Jersey employer does not have to withhold New York tax. Ask it to, or pay New York directly with an estimated payment (IT-2105)." (Helper 13.)
- Reason `ASK_EMPLOYER_YONKERS`: "No form line covers Yonkers tax for people who work there but live elsewhere. Ask your employer to withhold more, or pay it directly with an estimated payment (IT-2105)." (Helper 13.)
- A Yonkers resident: "Extra on line 3 does not raise the Yonkers amount; the Yonkers extra goes on line 5." (Helper 14.)
- Always: "Assumes each remaining paycheck withholds what the latest one did."
- Offer, by button only, to copy the projected totals into "taxes already paid" (`research/30` decision 2, recommended; not decided by the owner, so the page only offers it).
- Each helper warning needs a `WARNING_REWRITES` and `WARNING_KINDS` entry (section 11).

## 17. Extra Social Security from two or more employers

One optional money box per person: the Social Security taken out of that person's pay for the whole year, all employers added together (Form W-2 box 4 of every employer, summed). From it the federal return gets the credit for "Excess social security and tier 1 RRTA tax withheld", Schedule 3 line 11 (`research/33` A1). Blank changes nothing.

Sources: `research/33` (source ids E1 to E50, worked examples F1 to F10, open questions Q1 to Q11). "SS n" names the entry "2026-12-14: SS n" in `docs/decisions.md`.

### 17.1 Scope

- Covered: tax years 2025 and 2026; every filing status and home; the federal credit only (SS 2).
- Not computed, listed on the page as not counted (section 17.10): New Jersey's credit for unemployment, disability and family leave contributions taken by two or more employers (Form NJ-2450, NJ-1040 lines 59 to 61, NJ-1040NR lines 53 to 55, `research/33` B1); anything for New York, where nothing is claimed on the return (`research/33` C1 to C3); an amount one employer took above the maximum (`research/33` A2); Social Security owed at filing on tips, on group-term life insurance or as a worker treated as a contractor (`research/33` A3).
- Medicare needs nothing: it has no wage limit, so there is no excess credit, and Additional Medicare withholding is already counted per person (section 6; `research/33` A5).

### 17.2 Input

| Key | Type | Default when blank | Meaning |
|---|---|---|---|
| `spouses[i].socialSecurityWithheld` | money, number or null | blank | Social Security taken out of this person's pay for the year, every employer added (W-2 box 4 summed), counting at most the year's maximum (`ssMaxTax`) from any one employer (SS 4) |

- It is per person in every filing status (like `paystub`, unlike `withheld`, which for joint holds the household total on `spouses[0]`).
- **Blank**, **Number** and **Cents** are the terms of section 16.2: blank is a missing key, `null` or `""`; a number is a finite JSON number and never a boolean; a money number becomes whole cents from its shortest decimal string, rounded half up.
- **Given**: after check S1 of section 17.3, the entry is a number. A negative entry (set to 0) and an entry of 0 are given; a blank entry and a non-number (treated as blank) are not.
- The people on a return are those of section 16.3: joint both spouses, single and head of household `spouses[0]` only (`spouses[1]` is never read, never validated, never warned about), separate `spouses[r]` alone on return r.
- `workState`, `salary` and every other input are not read to decide the credit (SS 5). A person with `workState` "none" and a given entry gets the credit the entry gives, like anyone else. Their own figure S of section 17.3 is 0, so note S2 fires when 100 cents < E < M and note S3 fires whenever E > M (case 23).

### 17.3 Checks and warnings

Three checks join section 3. Check 1 does not apply to this key; check S1 replaces it. S1 runs right after check 1. S2 and S3 run after every other check (they read the clamped wages), S2 first. Each runs over the people on the household's returns (section 17.2), in spouse index order. S2 and S3 look only at a person whose entry is given after S1; a person with a blank entry gets neither. Every string goes into the one household `warnings` list (each string once, compared as a set, section 3), for married filing separately too: a return has no warnings list of its own. No check here changes a number except S1's cleaning.

| # | Condition | Action | Warning |
|---|---|---|---|
| S1 | Entry not blank and not a number (a string such as `"500"` or `" "`, a boolean, an array, an object) | Treated as blank: not given | W1 |
| S1 | A number below 0 | Set to 0: given, E = 0 | W2 |
| S1 | Any other number | Kept: given, E = its Cents value. No cap however large (section 17.5 "Large entries") | none |
| S2 | Given, 0 < E < M and \|E - S\| > T | Numbers unchanged | W3 |
| S3 | Given, E > M and M - S > T | Numbers unchanged | W4 |

Terms, all exact integers in cents:

- E: the person's cleaned entry, in cents by the Cents rule (section 17.2).
- M: `ssMaxTax` of the year in cents (section 17.4): 1,091,820 (2025), 1,143,900 (2026).
- T: `SS_CHECK_TOLERANCE_CENTS` = 100.
- S: the calculator's own Social Security figure for the person. First w0 = the person's Social Security wages of section 4 (after every clamp of section 3) times 100, rounded half up to a whole number in exact decimal arithmetic (no rounding happens when every money input has at most two decimals). Then w = min(w0, `ssBase` x 100). Then S = floor((62 x w + 500) / 1000), which is 6.2% of w rounded half up to the cent. A person with `workState` "none" has salary 0 after check 5, so w = 0 and S = 0. S equals the per-person Social Security cent amount in Schedule 8812 line 21 (section 6) whenever the wages are whole cents.

**Exact warning strings.** Defined here and nowhere else; both builds produce them byte for byte, and section 17.11 quotes them only as examples.

| Id | Check | String |
|---|---|---|
| W1 | S1, not a number | `<Spouse tag> Social Security withheld is not a number; left blank.` |
| W2 | S1, negative | `<Spouse tag> Social Security withheld was negative; set to 0.` |
| W3 | S2, first check note | `<Spouse tag> Social Security withheld ($<E>) differs from the $<S> figured from the salary entered; check box 4 of each W-2.` |
| W4 | S3, second check note | `<Spouse tag> Social Security withheld ($<E>) is more than the $<S> figured from the salary entered; the salary may leave out a job.` |

Fill-ins:

- `<Spouse tag>`: `Spouse 1` for `spouses[0]`, `Spouse 2` for `spouses[1]`, in every status. A one-person status only ever produces `Spouse 1` (it never reads `spouses[1]`). For married filing separately the tag is the spouse whose entry is checked, which is the spouse of the return that person is on.
- `<E>` and `<S>`: the cent amount c (never negative) written as the decimal digits of floor(c / 100) with no sign, thousands separator, leading zero or exponent (0 is `0`), then `.`, then c mod 100 as exactly two digits. So 1,050,000 is `10500.00`, 0 is `0.00`, 607,701 is `6077.01`, and 100,000,000,000,000,000 is `1000000000000000.00`.

**The two check notes.**

- S2 (first note, SS 7): the entry is above 0, below the maximum, and differs from the calculator's own figure by more than T. Meaning: a W-2 may be left out of the total, another box copied, or a typing slip. Nothing is owed or credited for it below the maximum (SS 7).
- S3 (second note, SS 13): the entry is above the maximum, so a credit is given, and the calculator's own figure is below the maximum by more than T. Meaning: more Social Security was taken out than the salary entered here can explain, so the salary probably leaves out a job. The salary should be the yearly total from all jobs, because it also sets the income tax. The credit is still given in full from the entry (SS 5).
- S2 and S3 never fire together for the same person: S2 needs E < M and S3 needs E > M, and one E cannot be both. Neither fires at E = M, and neither fires for E = 0. In one household both can fire, each for a different person.

`SS_CHECK_TOLERANCE_CENTS = 100` is a module constant (a page choice, the same every year, like `HELPER_EXTRA_WARN_PERCENT`), shared by S2 and S3. Reason (SS 7): an employer rounds each paycheck's Social Security to the cent, so a correct box 4 can differ from 6.2% of the year's wages by at most half a cent per paycheck (`research/33` F7, Q5); two weekly-paid jobs are 106 paychecks, at most 53 cents. $1.00 never flags a correct entry from pay rounding, and flags the errors that matter. At the boundary, a difference of exactly T does not fire; T + 1 cent does (cases 18 and 22).

### 17.4 Year parameter

Stored next to the wage base, in `PARAMS[year].payroll` (hard rule 4: code never compares the year).

| Key | 2025 | 2026 | Source |
|---|---|---|---|
| `ssMaxTax` (dollars, cents kept; used in cents: 1,091,820 / 1,143,900) | 10918.20 | 11439.00 | 2025: `research/33` E22 (IW2-25) "For 2025, the amount should not exceed $10,918.20 ($176,100 × 6.2%)"; E7 (I1040-25) "You can take a credit on this line for the amount withheld in excess of $10,918.20". 2026: E23 (IW2-26) "For 2026, the amount should not exceed $11,439 ($184,500 × 6.2%)"; E13 (P15-26) "The social security wage base limit is $184,500"; E21 (F8919-26) line 7 "$184,500"; E8 (I1040-26D, draft) "in excess of $11,439.00" |

A vector checks `ssMaxTax` = `ssBase` x 6.2% to the cent in both years (176,100 x 0.062 = 10,918.20; 184,500 x 0.062 = 11,439.00, `research/33` A1). Not provisional: the 2026 maximum is printed in final 2026 documents (E13, E21, E23); only the 2026 line instruction text (E8) is a draft.

### 17.5 Computation

All in exact integer cents (section 16.2 "Exact integer arithmetic"; JavaScript `BigInt` where a value can pass 2^53).

1. Per person with a given entry E: `credit_i` = max(0, E - M) cents. Per person with a blank entry: 0. Each person is figured on their own, never pooled across spouses (`research/33` E7 "Figure this amount separately for you and your spouse"; E9 "you and your spouse must figure any excess ... separately").
2. Per return: C = the sum of `credit_i` over the people on the return (joint: both spouses, the two amounts added on the one Schedule 3 line 11, `research/33` Q4 reading; one-person statuses: `spouses[0]`; separate: that spouse alone, SS 9).
3. `fed_balance` of the return, in cents: B = 100 x (`fed_total_tax` - `fed_withheld` - `fed_addl_medicare_withheld`) - C. So:

```
fed_balance = fed_total_tax - fed_withheld - fed_addl_medicare_withheld - fed_excess_ss_credit
```

positive = owed, negative = refund, exact to the cent. `fed_withheld` keeps its section 10 meaning in every case, including the assumed case (blank federal withholding: `fed_withheld` = max(0, `fed_total_tax` - `fed_addl_medicare_withheld`)); the credit is a payment of its own, so with withholding assumed the federal balance becomes a refund of exactly C, and the page still labels it "assumed".

Nothing else reads the credit: it is not a tax, not withholding of income tax, not a state amount, not in Schedule A line 5a or any state line, not in the federal and state loop, and not in the `donation_savings` rerun's `total_tax` (it is computed there too, identically, and changes nothing in `total_tax`). Research: Schedule 3 Part II "Other Payments and Refundable Credits" line 11 to line 15 to Form 1040 line 31, line 32 (2026: 32a, 32c), line 33 "total payments"; line 24 (2026: 24c) total tax unchanged (`research/33` A4, E1 to E4).

**Reporting a cent amount** (SS 14). A value held in cents c, an exact integer of any size, is reported as a JSON number. The rule applies to every cent amount section 17 reports: `fed_excess_ss_credit`, `fed_excess_ss_credit_a`, `fed_excess_ss_credit_b` and `fed_balance`, per return and for the household.

- **Whole dollars** (c a multiple of 100): n = c / 100, an exact integer. When |n| is at most 2^53 it is reported as that integer, exactly as today (a credit of 0 or a whole-dollar balance is `500`, never `500.0`). When |n| is above 2^53 the reported value is the IEEE double nearest to n, round half to even: JavaScript `Number(n)` of the `BigInt` n, Python `float(n)` of the integer n (both round that way). Each language writes that double its own way (JavaScript `1e+307` or `100000000000000000000`, Python `1e+307` or `1e+20`); the value is what must agree, not the text.
- **Not whole dollars**: the reported value is the IEEE double nearest to the exact rational value c / 100, round half to even, for every integer c of any size. One way to get it in each language, with no overflow and no double rounding: JavaScript `Number(s)`, where s is the decimal string of c with a decimal point inserted two digits from the right (pad with leading zeros as needed, keep the sign: 7 cents is `"0.07"`, -29,994 is `"-299.94"`); Python true division of the integers, `c / 100` (integer true division is correctly rounded and does not overflow when the quotient fits in a double), or `float(s)` of the same string. The conversion of a long digit string in JavaScript must be correctly rounded; V8, which runs the page and the tests, rounds it correctly at any length.
- **Too large for a double** (SS 16): all section 17 arithmetic stays exact in integer cents. When the exact value to report (c / 100) is larger in magnitude than the largest finite IEEE double (1.7976931348623157e308), or would round to an infinity, the reported value is the largest finite double with the sign of c (JavaScript `Number.MAX_VALUE`, Python `sys.float_info.max`). No reported value in section 17 is ever an infinity or NaN, and neither build may throw. Where 17.8 takes the helper's C from the reported double, it uses this saturated value. Only a sum can get there: a joint return with two huge entries, the household sum for married filing separately, or a huge credit plus a huge `fed_withheld` in `fed_balance` (cases 27 to 29). JavaScript `Number(s)` gives `Infinity` and Python `c / 100` raises for such a c, so each build checks the magnitude before converting.
- For |c| below 2^53 this is exactly what `Number(c) / 100` (JavaScript) and `float(c) / 100` (Python) give (c is then exact as a double and the division is correctly rounded), so no value of that size changes. Those operations are not used: once c is above the largest double (about 1.8e308 cents, an entry above about 1.8e306 dollars), JavaScript `Number(c)` is `Infinity` and Python `float(c)` raises (cases 25 and 26).
- **Comparison is numeric**: two builds agree when they report the same double (an integer up to 2^53 and the double of the same value are the same number).
- **Finite**: each person's credit is at most their entry, and every entry is a finite double of dollars, so `fed_excess_ss_credit_a`, `fed_excess_ss_credit_b`, and the credit of a return with one person on it, always report a finite double (case 26: the largest double). A sum of two such values (the joint credit, a separate household sum) or a `fed_balance` that adds a very large credit to a very large `fed_withheld` can exceed the largest double; it then reports the largest double with its sign (the bullet "Too large for a double", cases 27 to 29).

**Large entries** (SS 11). The engine never caps the entry. An entry of 1e15 dollars gives E = 100,000,000,000,000,000 cents and a credit of 99,999,999,998,856,100 cents (2026), so a federal refund of about a quadrillion dollars; that is the arithmetic of the rule. The credit is a whole number of dollars there, 999,999,999,988,561, below 2^53, so it is reported as that integer (case 19). Entries up to the largest double are kept too: an entry of 1e307 dollars gives E = 10^309 cents and an entry of 1.7976931348623157e308 dollars gives E of 311 digits, both far above the largest double, and the credit and `fed_balance` are still reported as finite doubles by the rule above (cases 25 and 26). No cleaning warning fires; note S2 cannot fire (E > M), and note S3 fires only when the person's own figure S is more than T below M (case 19: salary 200,000, S = M, no note). Three or more employers can legally give an entry of two or three times the maximum, so no smaller cap is defensible from the text.

### 17.6 Outputs

New keys, in `values` and, for separate, in each `returns[r].values`:

| Key | Meaning | Rounding |
|---|---|---|
| `fed_excess_ss_credit` | C of the return: Schedule 3 line 11, "Excess social security and tier 1 RRTA tax withheld" | cents, reported per section 17.5 |
| `fed_excess_ss_credit_a`, `fed_excess_ss_credit_b` | each person's `credit_i` (`_a` Spouse 1, `_b` Spouse 2) | cents, reported per section 17.5 |

- **Present only when used** (SS 1, confirmed). Let P be the people on the household's returns (section 17.2). The three keys exist if and only if at least one person in P has a given entry after S1. Counts: any number, including 0 and a negative entry set to 0 (then the keys exist with value 0). Does not count: a missing key, `null`, `""`, and any non-number (blank after S1, with warning W1).
- Where they exist: always all three together. Joint and one-person statuses: in `values`. Separate: in `values` and in both `returns[0].values` and `returns[1].values`, even when only one spouse has a given entry; the return of the spouse without one then holds `fed_excess_ss_credit` 0, `_a` 0, `_b` 0. Example, separate with only Spouse 2 given (case 24): `returns[0].values` has credit 0, `_a` 0, `_b` 0; `returns[1].values` has credit C_b, `_a` 0, `_b` C_b; `values` has credit C_b, `_a` 0, `_b` C_b.
- Single and head of household: P is `spouses[0]` alone. An entry in `spouses[1].socialSecurityWithheld`, of any value, is never read, so it never makes the keys exist and never warns (case 17, invariant 9).
- With no given entry in P, none of the three keys exists anywhere, so the result is byte-identical to the result without the feature, apart from any W1 warning (invariant 1 below).
- **Key order.** In `values`, the three keys come right after `fed_withheld` and before `fed_balance`, in the order `fed_excess_ss_credit`, `fed_excess_ss_credit_a`, `fed_excess_ss_credit_b` (computation order: `fed_balance` reads them). The comparison harness `ORDER` puts them there too.
- One-person statuses: `fed_excess_ss_credit_b` is 0 (section 11). Separate: in `returns[0].values` the `_a` key holds Spouse 1's amount and `_b` is 0; in `returns[1].values` the reverse.
- Separate household values: `fed_excess_ss_credit`, `_a`, `_b` and `fed_balance` are returns[0] + returns[1], added in cents and reported per section 17.5 (section 11 household sums).
- `fed_balance` (per return and household) changes by the formula of section 17.5 and may now carry cents. Section 11's "All amounts are whole dollars except" list gains `fed_balance` (when C is not whole) and the three new keys.

### 17.7 Unchanged outputs (invariants the harness checks)

1. **Blank, no change.** With every person's `socialSecurityWithheld` blank (missing, `null`, `""`), the result has none of the three keys, no new warning, and is byte-identical: `filingStatus`, `home`, `values`, `warnings`, `returns`, `withholdingPlan`, on every existing vector and generated household.
2. **Only the federal balance moves.** For every input X, let X0 be X with every `socialSecurityWithheld` removed. Then every key of `values` and of each `returns[r].values` other than `fed_balance` and the three new keys is identical in X and X0. In particular unchanged: `fed_total_tax`, `fed_withheld`, `fed_addl_medicare_withheld`, every other `fed_` key, `ss_a`, `ss_b`, every payroll key, `payroll_total`, `total_tax`, `gross_income`, `take_home`, `effective_rate`, `donation_savings`, every `ny_`, `nyc_`, `yonkers_` and `nj_` key (balances and withheld included), `filingStatus`, `home`, `detail.pairChoice`.
3. **Exact shift.** In cents, `fed_balance`(X) = `fed_balance`(X0) - `fed_excess_ss_credit`(X) (0 when the key does not exist), per return and for the household. It is checked on the exact cent values of section 17.5, and on the reported values it holds exactly whenever every value involved is below 2^53 cents in magnitude; above that each reported double is only correctly rounded (or saturated, SS 16), so the shift between reported values is not required to be exact.
4. **Warnings.** `warnings`(X) = `warnings`(X0) plus only W1 to W4 strings (section 17.3).
5. **Per person, never pooled.** In household `values`, `fed_excess_ss_credit_a` = max(0, E_a - M) and `_b` = max(0, E_b - M), where a person not given or not in P counts 0; in `returns[r].values` the key of the other spouse is 0 (section 17.6). `fed_excess_ss_credit` = `_a` + `_b` in the same values. Each is 0 or more.
6. **No effect at or below the maximum.** If every given entry is at most M, every credit key that exists is 0, and the result equals X0 except for the three keys (they exist, all 0, when some person in P has a given entry) and W1 to W3 warnings (W4 needs E > M).
7. **Independence.** The credit keys do not depend on `home`, `filingStatus` (beyond which people are on which return), `workState`, `salary` or any other input.
8. **Joint swap.** Swapping the spouses (with `socialSecurityWithheld`) exchanges `_a` and `_b` and leaves every household value identical, `fed_excess_ss_credit` and `fed_balance` included. Separate swap: filing status invariant 3 with this key swapped.
9. **One-person ignores Spouse 2.** Any `spouses[1].socialSecurityWithheld`, including invalid values, leaves a single or head of household result unchanged (no key, no warning from it).
10. **Separate sums.** Household `fed_excess_ss_credit`, `_a`, `_b`, `fed_balance` = returns[0] + returns[1] in cents.
11. **Helper** (SS 15). Everything in `withholdingPlan` outside the `fed` plan of each return and `penalty_free.fed` is identical in X and X0, except that warnings PW11 and PW12 may appear, disappear or change their amounts (one may replace the other). Reason: those two warnings add up each person's `extra_per_check` across all five tax plans, the federal one included (section 16.7.9), so a change in the federal extra can change them.
12. **One note per person at most.** No `warnings` list holds both a W3 and a W4 string with the same spouse tag (S2 needs E < M, S3 needs E > M).

### 17.8 Withholding helper (section 16)

For the federal underpayment penalty the credit counts as withholding: Form 2210 line 6 "Withholding taxes" includes "Schedule 3 (Form 1040), line 11", and "For withheld federal income tax and excess social security or tier 1 RRTA, you are considered to have paid one-fourth of these amounts on each payment due date" (`research/33` A6, E19 PDF pages 3 and 4; 2026 provisional, Publication 505 (2026) E11 "includes excess social security and tier 1 railroad retirement tax you expect to be withheld"). It is a payment that has already happened (or will by year end) and is not on the pay stub's federal income tax line, so it belongs with Additional Medicare withholding: subtracted in the tax to cover, added to "paid", never added to the projection.

The helper works in whole dollars after section 16.7.2 step 1 (Helper 9, 19). The helper uses the credit rounded down to whole dollars, F = floor(C / 100), where C is the return's `fed_excess_ss_credit` in whole cents; it never uses C itself (SS 10, confirmed). Rounding down never shrinks a shortfall and never enlarges a cut, so the plan still ends owing nothing and a Step 3 decrease still never causes owing. C is read from `fed_excess_ss_credit` through the Cents rule (section 16.2); a missing key counts as 0 (Helper 20 reading g). For a credit too large to report exactly (section 17.5, cases 25 and 26), C here is the Cents value of the reported double, not the exact cents of section 17.5, and for a credit above the largest double it is the Cents value of the saturated largest double (SS 16, case 27); both builds read the same double, so they get the same F. Cases H1 to H3 show it: C = 186,000 gives F = 1,860; C = 55,155 gives F = 551 (55 cents dropped); C = 300,000 gives F = 3,000.

Changed formulas:

| Where | Today | With the credit |
|---|---|---|
| 16.7.1, `fed` T | `fed_total_tax` - `fed_addl_medicare_withheld` | `fed_total_tax` - `fed_addl_medicare_withheld` - F |
| 16.8, `penalty_free.fed` paid | fed `projected_withheld` + `fed_addl_medicare_withheld` | fed `projected_withheld` + `fed_addl_medicare_withheld` + F |
| 16.8, `penalty_free.fed` T_p | `fed_total_tax` | unchanged (Form 2210 line 4 is total tax) |
| 16.11 invariant 9 | fed `remaining` = the `fed_balance` with `fed_withheld` = `projected_withheld` | fed `remaining` = ceil of that `fed_balance` (equal when C is whole dollars) |
| 16.12 stage inputs | ten values per return | eleven: the ten plus `fed_excess_ss_credit` |

So T_p - paid = fed `remaining` still holds (Helper 16), and invariant 10 (`penalty_free.fed` <= max(0, fed `remaining`)) still holds. No `ny` or `nj` plan or figure changes. Section 16.13 M1 changes its page note (section 17.10).

### 17.9 Export

Format stays 1; fields only added (`docs/export-format.md`).

| Field | Type | Meaning | Default |
|---|---|---|---|
| `you.socialSecurityWithheld` / `spouse.socialSecurityWithheld` | money | Social Security taken out of that person's pay for the year, all employers added (W-2 box 4 summed), at most the year's maximum from any one employer. Per person in every filing status. `0` is written when typed | empty (not entered) |

The page sends `spouses[i].socialSecurityWithheld` only when the box is filled and shown (section 17.10); single and head of household send only `you`'s. A value kept for a hidden box stays in the file and is never sent.

### 17.10 Page

A new section on the "Taxes already paid" tab, after "Tax already taken out" and before the W-4 helper, folded by default (not in `ALWAYS_OPEN_SECTIONS`), titled **Less common situations**. It holds one box per person on the return whose work is not "none" (one box for single and head of household). Money is shown with cents in this section and in the credit line.

Texts (exact). Since 2026-12-21 (SS 13) the open section shows, per person, only the person's heading (`You`, `Your spouse`, only when two people are on the return), the label and the money box; no group heading, no hint above or under the boxes, no notes under them. A person on the return who does not work shows the heading and the line `<You are / Your spouse is> marked Not working. Nothing to enter.` in place of the box.

- Label, you: `Social Security taken out of your pay, all employers combined`
- Label, spouse: `Social Security taken out of your spouse's pay, all employers combined`
- Results, federal refund or amount owed: when `fed_excess_ss_credit` > 0, a line `Extra Social Security coming back: $X` (with cents), and for joint with both persons' amounts above 0, `You: $A. Your spouse: $B.` The federal balance is shown with cents when it is not a whole number of dollars.
- `WARNING_REWRITES`, one per engine string W1 to W4 of section 17.3, each with a `WARNING_KINDS` entry pointing at the box of the person the engine string's spouse tag names. In the texts, `Spouse 1` gives "you" and "your", `Spouse 2` gives "your spouse" and "your spouse's"; `$E` and `$S` are the engine's `<E>` and `<S>` shown as page money with cents (`$10,500.00`).
  - W3 (first check note): `The Social Security you entered for <you / your spouse> ($E) is different from the $S the calculator works out from <your / your spouse's> salary, so check that you added up what every employer took out.`
  - W4 (second check note): `The Social Security you entered for <you / your spouse> ($E) is more than the $S the calculator works out from <your / your spouse's> salary, so if <you / your spouse> had more than one job, enter the total pay from all jobs as the salary.`
  - A W3 or W4 note confirmed in saved data or a file in its wording before 2026-12-21 (SS 13) is read as the same note in the wording above, so the confirmation carries over and is written back in the new wording.
  - W2 (negative): `Social Security taken out cannot be below zero, so it is counted as 0.`
  - W1 (not a number): `The Social Security amount is not a number, so it is left blank.`
- "What this does not cover" (`NOT_COVERED`): the item `More than one employer per spouse (extra Social Security taken out by a second employer comes back when you file and is not counted here)` is replaced by these five:
  - `More than one employer per spouse, apart from extra Social Security (enter total pay from all jobs as the salary)`
  - `New Jersey unemployment, disability and family leave over the yearly maximum from two or more employers (it comes back on your New Jersey return)`
  - `New York disability and paid family leave taken out by two employers (not refunded on your return; ask your employers to share the disability amount)`
  - `Extra Social Security or Medicare taken out by one employer (ask it to pay you back; it does not come back on your return)`
  - `Social Security and Medicare owed on tips, on life insurance your employer could not collect it on, or on pay from a job that wrongly treated you as a contractor`
- W-4 helper, "What this helper does not cover" (section 16.13 M1): the first item becomes `Extra Social Security from two or more employers counts only if entered under Less common situations.`

### 17.11 Worked cases

Computed by hand from the rules above; F1 to F10 recomputed from `research/33` section 5, not copied (every result agrees with it). M = 1,091,820 cents (2025) or 1,143,900 cents (2026). "Before" is the same input with the box blank. Amounts in dollars unless marked cents.

Cases 1 to 29 check sections 17.3 to 17.6. Their inputs are the year, the filing status, the entries, each person's salary, work state and pre-tax amounts (these give S), and, where a case gives them, `fed_total_tax`, `fed_withheld` and `fed_addl_medicare_withheld` as the values the rest of the household produces; `fed_balance` before = `fed_total_tax` - `fed_withheld` - `fed_addl_medicare_withheld` (section 10). A vector may build any household that produces those values. Defaults when a case does not say: every person with a given entry works, has salary 200,000 and no pre-tax amounts, so their Social Security wages are above the base and S = M; then no note fires for an entry at or above M. A case lists every warning from section 17.3 that fires; none listed means none fires. H1 to H3 use the helper stage (section 16.12) on the cases named there.

| # | Year, status | Inputs | Steps | Result |
|---|---|---|---|---|
| 1 (F1) | 2025 single, salary 190,000 (two jobs, all in the salary) | E = 11,780.00 (6,200.00 + 5,580.00) | 1,178,000 - 1,091,820 = 86,180 cents. Check (190,000 - 176,100) x 0.062 = 861.80. E > M and S = M: no note | credit 861.80 |
| 2 (F2) | 2026 single, NY job, salary 140,000 | E = 8,680.00 (4,960.00 + 3,720.00) | 868,000 < 1,143,900: credit 0. S = floor((62 x 14,000,000 + 500) / 1000) = 868,000; \|E - S\| = 0: no note | keys present, all 0; every other key as before |
| 3 (F3) | 2026 single | E = 13,299.00 (11,439.00 + 1,860.00) | 1,329,900 - 1,143,900 = 186,000 | credit 1,860.00 |
| 4 (F4) | 2025 single, salary 185,000 (three jobs, all in the salary) | E = 11,470.00 (4,340.00 + 4,030.00 + 3,100.00) | 1,147,000 - 1,091,820 = 55,180. Check (185,000 - 176,100) x 0.062 = 551.80. S = M: no note | credit 551.80 |
| 5 (F5) | 2026 joint; Spouse 1 NY 220,000, Spouse 2 NJ 60,000 | E_a = 13,640.00 (7,440.00 + 6,200.00), E_b = 3,720.00 | a: 1,364,000 - 1,143,900 = 220,100. b: 372,000 < M: 0; S_b = floor((62 x 6,000,000 + 500) / 1000) = 372,000, no note. S_a = M (220,000 above the base): no note for a. C = 220,100 + 0. Pooling (1,736,000 - 1,143,900 = 592,100, 5,921.00) is never used | `_a` 2,201.00, `_b` 0, credit 2,201.00 |
| 6 (F6) | 2025 single | E = 10,918.20 (6,200.00 + 4,718.20) | 1,091,820 - 1,091,820 = 0 ("in excess of", E7). E = M: no note | credit 0 |
| 7 (F7) | 2025 and 2026 single; `fed_total_tax` 5,000, `fed_withheld` 4,700, Additional Medicare withheld 0 | 2025 E = 10,918.26 (6,200.00 + 4,718.26); 2026 E = 11,439.06 (6,200.00 + 5,239.06) | 1,091,826 - 1,091,820 = 6; 1,143,906 - 1,143,900 = 6. B = 100 x 300 - 6 = 29,994 | credit 0.06; `fed_balance` 300 before, 299.94 after (both years) |
| 8 (F8) | 2026 single, NY job, salary 190,000 | E = 10,500.00 (6,000.00 + 4,500.00) | credit 0. w = min(19,000,000, 18,450,000); S = floor((62 x 18,450,000 + 500) / 1000) = 1,143,900. 0 < E < M and \|1,050,000 - 1,143,900\| = 93,900 > 100: note. The shortfall is the employers' (E13 page 42) | credit 0; warning `Spouse 1 Social Security withheld ($10500.00) differs from the $11439.00 figured from the salary entered; check box 4 of each W-2.` |
| 9 (F9) | 2026 single, one employer, box 4 11,600.00 | The help text says count at most 11,439.00 from one employer: E = 11,439.00 | 1,143,900 - 1,143,900 = 0; E = M: no note. (Entered as 11,600.00 against the help text, the engine gives 16,100 cents, 161.00: it cannot see employers, SS 4) | credit 0 |
| 10 (F10) | 2025 single; employer 1 box 4 11,000.00, employer 2 2,000.00 | Help text: min(11,000.00, 10,918.20) + 2,000.00, E = 12,918.20 | 1,291,820 - 1,091,820 = 200,000. Reading 1 of Q1 (cap each employer, then claim) gives 2,000.00, which this rule follows; reading 2 (no credit once one employer is over) would give 0.00 (SS 4). Entered raw as 13,000.00: 208,180, 2,081.80, the 81.80 wrongly claimed | credit 2,000.00 |
| 11 | 2026 separate. Return 0: `fed_total_tax` 30,000, `fed_withheld` 31,000, Additional Medicare 0. Return 1: 20,000, 18,500, 0 | E_a = 12,000.00, E_b = 12,439.00 | Return 0: C = 1,200,000 - 1,143,900 = 56,100; B = 100 x (-1,000) - 56,100 = -156,100. Return 1: C = 100,000; B = 150,000 - 100,000 = 50,000 (a multiple of 100: reported 500). Household: C = 156,100; B = -106,100 | returns[0]: credit 561.00, `_a` 561.00, `_b` 0, `fed_balance` -1,561.00 (was -1,000). returns[1]: credit 1,000.00, `_a` 0, `_b` 1,000.00, `fed_balance` 500 (was 1,500). Household: credit 1,561.00, `fed_balance` -1,061.00 (was 500) |
| 12 (refund grows) | 2025 joint; `fed_total_tax` 40,000, `fed_withheld` 42,000, Additional Medicare 0 | E_a = 11,780.00, E_b blank | C = 86,180 + 0; B = 100 x (-2,000) - 86,180 = -286,180 | credit 861.80, `_a` 861.80, `_b` 0; `fed_balance` -2,000 before, -2,861.80 after |
| 13 (owed shrinks) | 2026 joint; `fed_total_tax` 50,000, `fed_withheld` 45,000, `fed_addl_medicare_withheld` 180 | E_a = 13,640.00, E_b blank | C = 220,100; B = 100 x (50,000 - 45,000 - 180) - 220,100 = 482,000 - 220,100 = 261,900 | `fed_balance` 4,820 before, 2,619.00 after; `total_tax`, `fed_total_tax`, `ss_a`, `payroll_total`, `take_home` unchanged |
| 14 (owed becomes refund) | 2026 single; `fed_total_tax` 25,000, `fed_withheld` 24,000, Additional Medicare 0 | E = 13,299.00 | C = 186,000; B = 100,000 - 186,000 = -86,000 | `fed_balance` 1,000 before, -860 after (a multiple of 100: reported -860) |
| 15 (assumed withholding) | 2025 single; `withheld.fed` blank; `fed_total_tax` 12,000, Additional Medicare 0 | E = 11,470.00 | `fed_withheld` assumed = max(0, 12,000 - 0) = 12,000 (unchanged). C = 55,180; B = 0 - 55,180 | `fed_balance` 0 before, -551.80 after, still labeled "assumed" |
| 16 (blank and cleaning) | any | (a) key missing, `null` or `""` for every person; (b) E = 0; (c) E = -50; (d) E = "abc", `" "`, `"500"` or `true`, nobody else entered | (a) no key: invariant 1. (b) given, credit 0. (c) S1: set to 0, given. (d) S1: blank | (a) byte-identical. (b) keys present, all 0, nothing else changes. (c) as (b) plus `Spouse 1 Social Security withheld was negative; set to 0.` (d) no keys; only `Spouse 1 Social Security withheld is not a number; left blank.` added |
| 17 (one person) | 2026 single | `spouses[0]` blank, `spouses[1].socialSecurityWithheld` 20,000 (or "x") | `spouses[1]` is never read | byte-identical to the result without it: no keys, no warning |
| 18 (tolerance) | 2025 single, NY job, salary 100,000, health premiums 2,000 | (a) E = 6,077.00; (b) E = 6,077.01; (c) E = 5,580.00 (only one of two W-2s added) | Social Security wages 98,000: S = floor((62 x 9,800,000 + 500) / 1000) = 607,600. (a) \|607,700 - 607,600\| = 100, not more than 100: no note. (b) 101 > 100: note. (c) 49,600 > 100: note. Credit 0 in all three | (a) no warning. (b) `Spouse 1 Social Security withheld ($6077.01) differs from the $6076.00 figured from the salary entered; check box 4 of each W-2.` (c) the same with `$5580.00` |
| 19 (large entry) | 2026 single, salary 200,000; `fed_total_tax` 10,000, `fed_withheld` 10,000, Additional Medicare 0 | E = 1e15 | E = 100,000,000,000,000,000 cents; C = 99,999,999,998,856,100 (exact integers); B = -C. No cap. E > M, S = M: no note. C is a multiple of 100 and C / 100 = 999,999,999,988,561 is below 2^53 | credit 999,999,999,988,561 and `fed_balance` -999,999,999,988,561, reported as exact integers (section 17.5) |
| 20 (second note fires) | 2025 single, NY job, salary 100,000 (one of two jobs), no pre-tax amounts | E = 11,780.00 (as case 1) | 1,178,000 - 1,091,820 = 86,180. S = floor((62 x 10,000,000 + 500) / 1000) = 620,000. E > M and M - S = 471,820 > 100: note S3. S2 cannot fire (E > M) | credit 861.80; warning `Spouse 1 Social Security withheld ($11780.00) is more than the $6200.00 figured from the salary entered; the salary may leave out a job.` |
| 21 (second note, salary at or above the base) | 2026 single, no pre-tax amounts; (a) salary 184,500 (the base); (b) salary 250,000 | E = 13,299.00 | Credit 1,329,900 - 1,143,900 = 186,000 in both. (a) w = 18,450,000; S = floor((62 x 18,450,000 + 500) / 1000) = 1,143,900 = M; M - S = 0: no note. (b) w = min(25,000,000, 18,450,000) = 18,450,000; S = M: no note | credit 1,860.00 in both; no warning |
| 22 (second note, tolerance) | 2025 single, no pre-tax amounts; (a) salary 176,083.87; (b) salary 176,083.79 | E = 11,000.00 | Credit 1,100,000 - 1,091,820 = 8,180 in both. (a) w = 17,608,387; 62 x w + 500 = 1,091,720,494; S = 1,091,720; M - S = 100, not more than 100: no note. (b) w = 17,608,379; 62 x w + 500 = 1,091,719,998; S = 1,091,719; M - S = 101 > 100: note | credit 81.80 in both. (a) no warning. (b) `Spouse 1 Social Security withheld ($11000.00) is more than the $10917.19 figured from the salary entered; the salary may leave out a job.` |
| 23 (not working) | 2026 single, `workState` "none", salary 0 | (a) E = 12,000.00; (b) E = 500.00 | S = 0 (w = 0). (a) credit 1,200,000 - 1,143,900 = 56,100 (SS 5: work state not read); E > M and M - 0 = 1,143,900 > 100: note S3. (b) 50,000 < M: credit 0; 0 < E < M and \|50,000 - 0\| > 100: note S2 | (a) credit 561.00; `Spouse 1 Social Security withheld ($12000.00) is more than the $0.00 figured from the salary entered; the salary may leave out a job.` (b) keys present, all 0; `Spouse 1 Social Security withheld ($500.00) differs from the $0.00 figured from the salary entered; check box 4 of each W-2.` |
| 24 (separate, one entry) | 2026 separate, return values as case 11 | E_a blank, E_b = 12,439.00 | Spouse 1 has no entry: no check. Return 0: C = 0; B = -100,000 (unchanged). Return 1: C = 1,243,900 - 1,143,900 = 100,000; B = 150,000 - 100,000 = 50,000. Household: C = 100,000; B = -100,000 + 50,000 = -50,000 | keys in all three places (section 17.6). returns[0]: credit 0, `_a` 0, `_b` 0, `fed_balance` -1,000. returns[1]: credit 1,000, `_a` 0, `_b` 1,000, `fed_balance` 500. Household: credit 1,000, `_a` 0, `_b` 1,000, `fed_balance` -500 (was 500) |
| 25 (very large entry) | 2025 single, salary 200,000; `fed_total_tax` 10,000, `fed_withheld` 10,000, Additional Medicare 0 | E = 1e307 | E = 10^309 cents (Cents of `"1e+307"`, exact). C = 10^309 - 1,091,820, a 309-digit integer: 302 nines followed by 8908180. C mod 100 = 80: not whole dollars. B = 100 x 0 - C = -C. Exact C / 100 = 10^307 - 10,918.20; the nearest double is 1e307 (doubles near 1e307 are about 2e291 apart). The old operation fails here: `Number(C)` is `Infinity`, `float(C)` raises. E > M, S = M: no note | credit 1e307 (JSON `1e+307`), `fed_balance` -1e307 (`-1e+307`) |
| 26 (entry at the largest double) | 2025 single, salary 200,000; `fed_total_tax` 10,000, `fed_withheld` 10,000, Additional Medicare 0 | E = 1.7976931348623157e308 | E = 17,976,931,348,623,157 x 10^294 cents (Cents of `"1.7976931348623157e+308"`, exact, 311 digits). C = E - 1,091,820, a 311-digit integer: 17976931348623156, then 287 nines, then 8908180. C mod 100 = 80. B = -C. The nearest double to C / 100 is the largest double, finite. E > M, S = M: no note | credit 1.7976931348623157e308 (JSON `1.7976931348623157e+308`), `fed_balance` -1.7976931348623157e308 |
| 27 (joint sum above the largest double) | 2025 joint, both salaries 200,000; `fed_total_tax` 10,000, `fed_withheld` 10,000, Additional Medicare 0 | E_a = E_b = 1.7976931348623157e308 | Each person: C_i = E - 1,091,820, the 311-digit integer of case 26 (17976931348623156, then 287 nines, then 8908180). C = C_a + C_b = 2 x C_i, a 311-digit integer: 35953862697246313, then 287 nines, then 7816360. C / 100 is about 3.6e308, above the largest double: saturates (SS 16). B = 100 x 0 - C = -C: saturates negative. E > M, S = M: no note | `_a` and `_b` each 1.7976931348623157e308 (their own nearest double, as case 26); credit 1.7976931348623157e308 (saturated); `fed_balance` -1.7976931348623157e308 (saturated) |
| 28 (separate household sum above the largest double) | 2025 separate, both salaries 200,000; each return `fed_total_tax` 10,000, `fed_withheld` 10,000, Additional Medicare 0 | E_a = E_b = 1.7976931348623157e308 | Each return: C = the 311-digit C_i of case 27, B = -C_i; both report as their nearest double, the largest double (not saturated). Household: C = C_i + C_i = the 311-digit sum of case 27, B = -C: both saturate (SS 16). E > M, S = M: no note | returns[0]: credit and `_a` 1.7976931348623157e308, `_b` 0, `fed_balance` -1.7976931348623157e308. returns[1]: the same with `_a` 0 and `_b` 1.7976931348623157e308. Household: credit, `_a`, `_b` 1.7976931348623157e308, `fed_balance` -1.7976931348623157e308 (credit and balance saturated) |
| 29 (balance above the largest double) | 2025 single, salary 200,000; `fed_total_tax` 10,000, `fed_withheld` 1.7976931348623157e308, Additional Medicare 0 | E = 1.7976931348623157e308 | C = the 311-digit C_i of case 27: reports the largest double. Before: 100 x (10,000 - W), W = 17,976,931,348,623,157 x 10^292 dollars, is -(17976931348623156, then 288 nines, then 000000), reported -1.7976931348623157e308 (nearest double, finite). After: B = 100 x (10,000 - W) - C, a 311-digit integer: -(35953862697246313, then 287 nines, then 7908180), about -3.6e308: saturates negative (SS 16). E > M, S = M: no note | credit 1.7976931348623157e308; `fed_balance` -1.7976931348623157e308 before and after (after saturated) |

Cases 25 and 26 were worked with exact Python integers (run 2026-12-14; runs of nines shortened as `9{n}`):

```python
import re
M = 1091820                                       # 2025 ssMaxTax, cents
for E in (10**309, 17976931348623157 * 10**294):  # Cents of 1e307 and of 1.7976931348623157e308
    C = E - M                                     # credit, cents; fed_balance B = -C
    s = re.sub(r'(9)\1{9,}', lambda m: '9{%d}' % len(m.group()), str(C))
    print(len(str(C)), 'digits:', s, '| C % 100 =', C % 100, '| C / 100 =', repr(C / 100), '| -C / 100 =', repr(-C / 100))
```

```
309 digits: 9{302}8908180 | C % 100 = 80 | C / 100 = 1e+307 | -C / 100 = -1e+307
311 digits: 179769313486231569{287}8908180 | C % 100 = 80 | C / 100 = 1.7976931348623157e+308 | -C / 100 = -1.7976931348623157e+308
```

In Node, `Number(s)` of the case 25 and 26 strings of section 17.5 gives `1e+307` and `1.7976931348623157e+308` too, and `Number(C) / 100` gives `Infinity` for both.

Cases 27 to 29 were worked the same way (run 2026-12-14). `rep` is section 17.5 with SS 16: compare |c / 100| with the largest double as exact fractions first, then divide:

```python
import re, sys
from fractions import Fraction
MAXD = sys.float_info.max
def rep(c):
    if abs(Fraction(c, 100)) > Fraction(MAXD): return MAXD if c > 0 else -MAXD
    return c / 100
def sh(c): return re.sub(r'(9)\1{9,}', lambda m: '9{%d}' % len(m.group()), str(c))
M = 1091820                                       # 2025 ssMaxTax, cents
E = 17976931348623157 * 10**294                   # Cents of 1.7976931348623157e308
C = E - M                                         # one person's credit, cents
print('C_person', sh(C), '| C % 100 =', C % 100, '| reported', repr(rep(C)))
S = 2 * C                                         # joint credit; separate household sum
print('sum 2C', len(str(S)), 'digits:', sh(S), '| above max double:', Fraction(S, 100) > Fraction(MAXD), '| reported', repr(rep(S)))
try: S / 100
except OverflowError as e: print('2C / 100 raises', e)
B = 100 * (10000 - 10000) - S
print('joint/household fed_balance', sh(B), '| reported', repr(rep(B)))
print('separate return fed_balance', sh(-C), '| reported', repr(rep(-C)))
W = 17976931348623157 * 10**292                   # case 29 fed_withheld, dollars
B3 = 100 * (10000 - W - 0) - C
print('case29 before', sh(100*(10000-W)), 'reported', repr(rep(100*(10000-W))))
print('case29 B', len(str(abs(B3))), 'digits:', sh(B3), '| reported', repr(rep(B3)))
```

```
C_person 179769313486231569{287}8908180 | C % 100 = 80 | reported 1.7976931348623157e+308
sum 2C 311 digits: 359538626972463139{287}7816360 | above max double: True | reported 1.7976931348623157e+308
2C / 100 raises integer division result too large for a float
joint/household fed_balance -359538626972463139{287}7816360 | reported -1.7976931348623157e+308
separate return fed_balance -179769313486231569{287}8908180 | reported -1.7976931348623157e+308
case29 before -179769313486231569{288}000000 reported -1.7976931348623157e+308
case29 B 311 digits: -359538626972463139{287}7908180 | reported -1.7976931348623157e+308
```

Helper cases (2026, section 16.12 inputs plus the credit). They run the helper stage alone, which returns only `withholdingPlan`; the notes of section 17.3 are not part of them. Each shows F = floor(C / 100) (section 17.8).

**H1 (refund, larger Step 3): section 16.12 case 3 with E = 13,299.00.** Single, NJ home, works NJ, `biweekly` (N 26), `checksLeft` 10, `payPerCheck` 3,000; fed 6,400.00 / 400.00; nj 1,500.00 / 60.00. Values: `fed_total_tax` 9,000, Additional Medicare 0, `nj_total_tax` 2,000, `fed_excess_ss_credit` 1,860 (C = 186,000).

- F = floor(186,000 / 100) = 1,860. T = 9,000 - 0 - 1,860 = 7,140. P = 640,000 + 10 x 40,000 = 1,040,000; projected 10,400; `remaining` = 7,140 - 10,400 = -3,260 (case 3 without the credit: -1,400).
- x = 3,260, m = 10: 326,000 <= 40,000 x 10 = 400,000, not capped. `step3_add` = floor(3,260 x 26 / 10) = floor(8,476.0) = 8,476; applied = floor(8,476 x 10 / 26) = floor(84,760 / 26) = 3,260. `DECREASE_STEP3`, W4_STEP3, `balance_after` 0 (case 3: `step3_add` 3,640).
- Penalty-free fed: T_p 9,000; paid = 10,400 + 0 + 1,860 = 12,260; required = ceil(9,000 x 90 / 100) = 8,100; by_percent 0: figure 0. nj as case 3 (`OVER_WITHHELD`, -100). Invariant 9: `fed_balance` with `fed_withheld` 10,400 = 9,000 - 10,400 - 0 - 1,860 = -3,260; ceil -3,260 = `remaining`.

**H2 (shortfall shrinks, credit with cents): section 16.12 case 5 with E_a = 11,990.55.** Joint, NJ home; Spouse 1 NJ, `semimonthly` (N 24), `checksLeft` 8, `checksBeforeChange` 2 (m = 6), `payPerCheck` 6,000; fed 7,000.40 / 300.00; nj 2,200.00 / 90.00. Spouse 2 `workState` "none". Values: `fed_total_tax` 12,000, Additional Medicare 0, `nj_total_tax` 3,000, `fed_excess_ss_credit` 551.55 (C = 1,199,055 - 1,143,900 = 55,155).

- F = floor(55,155 / 100) = 551. T = 12,000 - 0 - 551 = 11,449. P = 700,040 + 8 x 30,000 = 940,040; projected = floor(940,090 / 100) = 9,400; `remaining` = 2,049 (case 5: 2,600).
- Only Spouse 1 in E: e = ceil(2,049 / 6) = floor(2,054 / 6) = 342; `extra_total` 2,052; `balance_after` -3 (case 5: e 434, `extra_total` 2,604).
- Penalty-free fed: required = ceil(12,000 x 90 / 100) = 10,800; paid = 9,400 + 0 + 551 = 9,951; by_percent 849; by_small = 12,000 - 9,951 - 1,000 + 1 = 1,050; figure 849 (case 5: 1,400). T_p - paid = 2,049 = `remaining`. Invariant 9: `fed_balance` with `fed_withheld` 9,400 = 12,000 - 9,400 - 551.55 = 2,048.45; ceil = 2,049.
- nj unchanged (e = 14). Large extra: E_sum = 342 + 14 = 356; 35,600 + 39,000 <= 600,000 and 3,560,000 <= 30,000,000: no warning.

**H3 (pay directly becomes balanced, both spouses): section 16.12 case 8 with E_a = E_b = 12,939.00.** Joint, NJ home, zero paychecks left. Values: `fed_total_tax` 30,000, Additional Medicare 0, `ny_tax` 6,000, `nj_total_tax` 2,500, `fed_excess_ss_credit` 3,000 (C = 150,000 + 150,000 = 300,000).

- F = floor(300,000 / 100) = 3,000. T = 30,000 - 0 - 3,000 = 27,000. P = 1,800,000 + 900,000 = 2,700,000 (n = 0); projected 27,000; `remaining` 0: `BALANCED`, reason `NONE`, `balance_after` 0 (case 8: `PAY_DIRECTLY_TOO_LATE`, `direct_payment` 3,000).
- Penalty-free fed: T_p 30,000; paid = 27,000 + 0 + 3,000 = 30,000; required 27,000; by_percent 0: figure 0.
- ny (`OVER_WITHHELD`, `TOO_LATE`, -100) and nj (`PAY_DIRECTLY_TOO_LATE`, 500) unchanged: the credit is federal only.

### 17.12 Verification

- Vectors (both builds): every case of section 17.11; `ssMaxTax` = `ssBase` x 6.2% to the cent for 2025 and 2026; H1 to H3 at the helper stage (section 16.12).
- Differential generator, a new seed so existing sets keep identical inputs: sets `ssx-none` (key missing, `null`, `""` on every person: byte-identical, invariant 1), `ssx-grid` (every status and home; entries at M - 1 cent, M, M + 1 cent, 2M, 3M, and the case 1 to 10 amounts), `ssx-check` (note S2: entries at S, S +/- 100 and +/- 101 cents, 0, M - 1 cent; note S3: entries at M + 1 cent and 2M with salaries giving M - S of 0, 100, 101 and more, salaries at, just below and above the wage base; `workState` "none" with entries below, at and above M), `ssx-clean` (negatives, strings, booleans, objects, `NaN` written as a string, cents with a third decimal at a half), `ssx-large` (1e9, 1e13, 1e15, 1e300), `ssx-helper` (the helper sets of section 15 with entries added). Every invariant of section 17.7 is checked as a property on every generated household.
- Page: `tests/ui.test.js` and `tests/e2e.test.js` type cases 1, 5, 8, 11 and 20 into the page and compare the credit line, the federal balance with cents, and the text of both check notes (cases 8 and 20).
- No outside tool is required to agree: the credit is one subtraction per person. PolicyEngine-US and OpenTaxSolver may be used for a manual spot check only.

## 18. Next-year plan

The W-4 helper's main view becomes a plan for the year after the selected tax year: what to put on Form W-4, IT-2104 or NJ-W4 now so that next year ends owing nothing, from two entries per person taken off the latest pay stub. The catch-up for the rest of the selected year (section 16 as the page uses it today) stays, in a closed section under the plan. The owner's words: "I feel like I want the w4 helper for next year, not this tax year so that I can update my witholdings" and "the w4 helper is very complicated. can we simplify it a lot?".

The plan needs no new helper rule: it is section 16 run unchanged on a whole year, in a second `computeTaxes` call that the page makes with the next year (section 18.3). Everything new here is what the page sends to that call (18.4, 18.5), the year's figures (18.10) and the page (18.11).

Sources: `research/29` to `research/32` (as section 16), `research/34` (2027 figures and forms; source ids Y1 to Y60). "Next year n" names the entry "2026-12-14: Next year n" in `docs/decisions.md`.

### 18.1 Scope

- Covered: the year Y + 1, where Y is the tax year selected on the page, whenever `PARAMS[Y + 1]` exists; every filing status and home of this spec; the four pay frequencies of section 16.1. With the years of this spec that is a plan for 2026 when 2025 is selected and a plan for 2027 when 2026 is selected. The page never compares years (hard rule 4): it adds 1 and looks the result up in `PARAMS`.
- 2027 is not a selectable tax year (Next year 5): `SUPPORTED_YEARS` stays 2025 and 2026, and 2027 is used only by this plan. It becomes selectable through the roadmap item, not here.
- Not covered, beyond section 16.13: a change of income, family or deductions between the two years (the plan assumes none, 18.11 rule P2); a child moving to an older age group next year (Next year 17; the page says so, 18.11 P2); extra Social Security from two employers next year (18.4 rule I4); last year's tax as a penalty-free route (18.8, Next year 16; listed in `docs/roadmap.md`); changes to the employers' withholding tables in January (Next year 19; the page says to check again after the first paycheck of Y + 1, 18.11 P2).

### 18.2 Terms

- **Y**: the selected tax year. **Y + 1**: the plan year.
- **Current-year call**: the `computeTaxes` call the page makes today for year Y. **Next-year call**: the second call, for year Y + 1 (18.3).
- **N**: `PARAMS[Y + 1].withholding.periodsPerYear` for the person's frequency (Pub 15-T Table 3 count, section 16.10). **M**: `PARAMS[Y + 1].withholding.maxChecksLeft` for the frequency.
- **Shared boxes** (one set per person, used by both the plan and the catch-up): how often paid; per tax, income tax taken out of the latest regular paycheck; in Fine-tune, gross pay per paycheck and, joint, who takes the extra.
- **Next-year box** (one per person, in Fine-tune): paychecks next year paid before the new form starts.
- **Catch-up boxes** (one set per person, inside the closed catch-up section): paychecks left this year; per tax, taken out so far this year; in that section's own Fine-tune, paychecks this year before a new form starts.
- "Shown taxes" of a person: the taxes the page shows for that person, which are the required and optional taxes of section 16.5 (the page's `w4Roles`).

### 18.3 Two calls, no new output key (Next year 6)

1. The current-year call is unchanged, with one change to when it gets a pay stub (rule 18.5 C1). Its result, the export file and every existing key keep their meaning.
2. The page builds the next-year input (18.4) and calls `computeTaxes` on it. It reads only `withholdingPlan` from that result (and nothing else from it, rule P9).
3. Neither build gains a function, a key or a branch for the plan. Both builds gain `PARAMS[Y + 1]` (18.10), which they need anyway to accept `year` Y + 1.
4. Reason this is the simpler and safer of the two ways: putting the plan inside the engine's result would add a key (`nextYearPlan` or similar) to `result`, make the engine compute two years in one call, and make the current-year result depend on the next year's `PARAMS`; section 16.11 invariant 1 ("No helper input, no change") would need a new exception. The second call adds no key, keeps every current-year output byte-identical, and is compared between the two builds by the existing harness like any other year (section 15). What it does not get from the two-build comparison is the page's own step of building the input; 18.4 fixes that step exactly, and the page tests check it (18.13 N8, N9).

### 18.4 The next-year input

Built from the input the current-year call sends for the same page state (call it X, with `year` Y), before any helper key is added. The next-year input X' is X with these changes, in this order, and nothing else:

| # | Rule | Reason |
|---|---|---|
| I1 | `year` = Y + 1 | the plan year |
| I2 | `spouses[0].paystub`, `spouses[1].paystub` and `withholdingPlan` removed | X' gets the next-year stubs of 18.5 instead |
| I3 | Every `spouses[i].withheld` removed (all five taxes blank) | Those are year Y totals. Blank makes section 10 assume the year's tax was withheld, which is what the plan aims for, and is the case section 16.6 already describes: "With `withheld.*` blank the loop already assumes the state tax paid equals the year's tax" |
| I4 | Every `spouses[i].socialSecurityWithheld` removed | It is year Y's amount, set against year Y's maximum (section 17.4). Leaving it out can only raise the federal tax to cover (section 17.8: the credit lowers T), so the plan can only take out more, never less. The page says so (18.11 P11) |
| I5 | Every other key copied as it is (since 2026-12-16 the copy of `donations`, `dcfsa.amount` and each person's `k401`, `healthFsa` and `hsa` is the default, and the sliders of 20.8.9 replace it, 20.3 rule I9), including every `dependents[i].age` and `student`, `spouses[i].age55`, `options`, and for married filing separately every `claimedBy` and `allocation` value exactly as X sends them | Next year 4: next year's income and household equal what is entered now. For separate filers X already carries an explicit `claimedBy` per dependent (section 2; the page's split search fills it); X' keeps that split and the page does not search again. A different split next year can only be chosen when filing, and choosing the cheaper one then can only lower the tax |

Then 18.5 adds the stubs and the share. Ages are not raised by one: the page sends one representative age per age group (`src/page.html` `DEP_GROUPS`: under 6 as 3, 6 to 12 as 9, 13 to 16 as 14, and so on), so it cannot tell which children cross an age test next year. Such children are not modelled; the page says so in the assumption line (18.11 P2, Next year 17).

### 18.5 The next-year stubs

For each person on the household's returns whose `workState` is "NY" or "NJ" (the page's `w4People`): the person **has a next-year entry** when how often paid is chosen, or any of the person's shown per-paycheck boxes, the pay per paycheck box or the next-year box holds an entry. Only then does X' get `spouses[i].paystub`, built as follows (keys left out are blank):

| Key | Value |
|---|---|
| `frequency` | the chosen frequency; left out when none is chosen |
| `checksLeft` | N for that frequency (18.7); left out when no frequency is chosen |
| `checksBeforeChange` | the next-year box as a whole number when it holds one; else left out (0) |
| `payPerCheck` | the pay per paycheck box when it holds an amount; when it is blank, the salary divided by N in whole cents rounded half up, exactly as section 16.14 and the decision "W-4 helper form simplified" do it, with N from `PARAMS[Y + 1]`; left out when there is no salary or no frequency |
| `withheldToDate.j` | 0 for every shown tax j |
| `withheldPerCheck.j` | the latest-paycheck box for every shown tax j that holds an amount; left out when blank |

- Every `withheldToDate` entry is 0, not blank, so section 16.4 "Partial entries" makes a required tax `MISSING_INPUT` exactly when its latest-paycheck box is blank (n = N > 0), and never because of "so far".
- `withholdingPlan.extraShareA`: the same share the current-year call would send (section 16.14, the shared "who takes the extra"), only for joint with two people in `w4People` (when it is sent: 18.11 P16).
- A person with no next-year entry has no stub in X'. Section 16.4 then decides as for any absent stub: `NO_INPUT` when nobody has one, or `INCOMPLETE` with PW8 when a working person with salary above 0 has none.

**C1. Current-year stub (change to the catch-up).** The current-year call gets `spouses[i].paystub` only when at least one of that person's catch-up boxes holds an entry; since 20.8.5 S22a, how often paid alone does not count. It is then built as today from the catch-up boxes and the shared boxes. So filling in the plan alone never adds a `withholdingPlan` key to the current-year result (section 16.11 invariant 1 holds for it unchanged).

### 18.6 Section 16 on a whole year: step by step (answer to "can the plan reuse section 16 exactly")

The next-year call runs section 16 on year Y + 1 with, per active person, n = N, b = the next-year box (0 when blank), m = N - b, every `withheldToDate` 0, `withheldPerCheck` the typed amounts. Each step behaves correctly for a whole year with no change:

| Step | Whole-year behavior | Paragraph relied on |
|---|---|---|
| Helper requested | requested when some person has a next-year entry; otherwise no `withholdingPlan` key and the page shows the empty form | 16.4 "Helper requested" |
| V1 | the page never sends a stub for `workState` "none" (only `w4People`); PW1 can come only from a hand-made input | 16.4 V1 |
| V2 | as typed; blank leaves the person not active (PW2) | 16.4 V2, V7 |
| V3 and the cap M | n = N and N <= M for every frequency, so V3 never clamps and PW4 never fires for a page-built stub | 16.4 V3; 16.10 `maxChecksLeft`; 18.10 must keep N <= M |
| V4 | 0, or the next-year box; above N it is clamped to N with PW5, as today | 16.4 V4 |
| V5 | typed, or salary / N in whole cents | 16.4 V5; 16.14 |
| V6 | to-date entries are 0 (given); per-check entries as typed | 16.4 V6 |
| V7, return status, PW8 | unchanged | 16.4 |
| V8 share | unchanged | 16.4 V8 |
| Partial entries | a blank latest-paycheck box for a required tax gives `MISSING_INPUT` and PW10; the page words PW10 for the plan (18.11 P10) | 16.4 "Partial entries" |
| Required and optional taxes, form lines | the same table: it depends on home, work state and Yonkers job only, not on the year | 16.5 |
| Tax to cover T | from the next-year result's `values` (year Y + 1 figures), with `fed_addl_medicare_withheld` from Y + 1 rules and no Social Security credit (F = 0, rule I4) | 16.7.1; 17.8 |
| Projection | P = sum of (0 + W_pc x N): Worksheet 1-5 line 3a "multiply the amount ... now being withheld each payday by the number of paydays remaining", with every payday of the year remaining | 16.7.2 step 1 (`research/29` 2a, W7 page 18) |
| Rounding | unchanged: cents to whole dollars half up once, then whole dollars | 16.2, 16.7.2 step 2 |
| Split between a couple | weights p x n = pay for the whole year, as Helper 3 intends ("pay for the rest of the year") | 16.7.4 |
| Increase | e = ceil(s / m) over the N - b paychecks after the new form starts | 16.7.5 |
| Too late | only when b = N (m = 0): every paycheck of the year comes before the form starts. Never otherwise | 16.7.5 |
| Pay directly, no line | unchanged; `due_date` is the year Y + 1 date from 18.10, null while unpublished, and the page words it (18.11 P7) | 16.7.5; 16.10 last paragraph |
| Federal decrease (Step 3) | with b = 0, `step3_add` = floor(x x N / N) = x and applied = x, so a decrease that is not capped ends at exactly 0 (18.13 N6). With b > 0 the existing formula already spreads the cut over m paychecks. Pub 505's multiplier "the total number of paydays" is read as Table 3's N, as Helper 10 rules | 16.7.6; Helper 10 |
| New York and New Jersey excess | unchanged: `over_per_check` = floor(x / m), no form entry | 16.7.7; Helper 4 |
| Large-extra warnings | unchanged | 16.7.9 |
| Penalty-free figure | unchanged formula, with year Y + 1 figures, this year only (Helper 2); `penalty_free.provisional` from `PARAMS[Y + 1]` | 16.8; 18.8 |
| "Give a new form again in January" note | not shown in the plan: the amounts are already spread over the whole year, so the reason quoted in 16.14 (amounts "too high for a whole year") does not hold. The catch-up's own note changes (18.11 P13) | 16.14; `research/29` 2a, W7 page 18 |
| "Projected for the year" | `projected_withheld` is what the latest paycheck's amounts add up to over the whole next year; shown only under "How this is figured", never with the copy button (18.11 P12) | 16.7.2; 16.14 |
| Outputs, codes, warnings | unchanged keys and strings; the page rewrites PW2, PW5 and PW10 its own way in the plan (18.11 P10) | 16.9 |
| Invariants 1 to 14 | hold on the next-year call as on any call (18.13 N1) | 16.11 |

Result: no new helper logic. The builds need only `PARAMS[Y + 1]`.

### 18.7 Paychecks in the year (Next year 8)

Regular paydays in 2027, by the calendar (2027 has 365 days and starts on a Friday; checked with Python `datetime` on 2026-12-14):

| Frequency | Paydays in 2027 | When the larger count happens |
|---|---|---|
| Every week | 52 or 53 | 53 only when paid on Fridays (Friday is the one weekday that occurs 53 times) |
| Every two weeks | 26 or 27 | 27 only when a payday falls on Friday, January 1, 2027 (then the 27th is Friday, December 31, 2027); a first payday on any of January 2 to 14 gives 26 |
| Twice a month | 24 | fixed |
| Every month | 12 | fixed |

Whether a payday on January 1 is paid that day or moved is the employer's practice; the page cannot see it.

What the rules already say: the person enters the paychecks actually left, up to M = 53, 27, 24, 12 (section 16.10 `maxChecksLeft`, Helper 10, `research/32` CHECK 6: "a year has 365 or 366 days, so at most 53 paydays seven days apart and 27 fourteen days apart"), and the Step 3 decrease multiplies by Table 3's N, not by the count in the year (16.7.6; 16.13 M6; Pub 15-T Worksheet 1A divides Step 3 by N, `research/29` 1c, W3 page 10).

Rule for the plan: `checksLeft` = N (52, 26, 24, 12 as Table 3 gives them for Y + 1), with no box for it. Reason: under the two stated assumptions (18.11 P2), a 53rd or 27th paycheck withholds once more what every paycheck withholds after the change, which is 0 or more (for an increase W_pc + e; for a decrease the employer's per-paycheck cut never takes withholding below 0, Pub 15-T Worksheet 1A lines 3b and 3c, `research/29` 1c, W3 page 10, as section 16.7.6 says). So planning N when N + 1 come ends with a refund of about one paycheck's withholding, never an amount owed. Planning N + 1 when only N come would leave one paycheck's withholding owed. The page says so in one line (18.11 P8). There is no box for a 27th or 53rd paycheck; the standard counts are used (Next year 18).

### 18.8 Penalty-free figure for next year

Rule: section 16.8 unchanged, run on the next-year call. Every value comes from year Y + 1: T_p and "paid" from the next-year result and plan, `fedSafeHarbourPercent`, `fedNoPenaltyBelow`, `nySafeHarbourPercent`, `nyNoPenaltyBelowPerTax`, `njSafeHarbourPercent`, `njNoPenaltyBelow` and `safeHarbourProvisional` from `PARAMS[Y + 1].withholding` (18.10). Nothing comes from the year Y calculation. A figure is null while a Y + 1 parameter it uses is null (16.8).

This is Helper 2 as decided: the figure uses this year's tax only, which "can only make the figure larger, never wrongly safe", because each test is "the smaller of" a this-year amount and a last-year amount (`research/32` P1, Form 2210 line 9 "Enter the smaller of line 5 or line 8").

The plan is the first place where last year's route becomes possible without new inputs: next year's "last year" is the selected year Y, which the page has just computed. What that route would take, from the texts in the repository (all for 2025 or 2026; none for 2027):

| Test | From the year Y calculation | From year Y + 1 | Text in the repository |
|---|---|---|---|
| Federal | the tax shown on the year Y return; year Y AGI (`fed_agi`) against $150,000, $75,000 if the Y + 1 status is separate, choosing 100% or 110% | this year's 90% amount, withholding, the $1,000 floor | W9 page 1 "100% of your 2024 tax", "If your adjusted gross income (AGI) for 2024 was more than $150,000 ($75,000 if your 2025 filing status is married filing separately), substitute 110%"; W7 page 24 the same for 2026 with 2025 (`research/29` 3a) |
| New York (state, city, Yonkers together) | the New York tax shown on the year Y return; New York AGI against $150,000 ($75,000 separate) | this year's 90% amount, withholding, the $300 x k floor | N12 "100% of the tax shown on the 2024 return (110% of that amount if ... the New York adjusted gross income ... shown on that return is more than $150,000 [$75,000 if married filing separately for 2025])"; N13 the same for 2026 (`research/29` 3b) |
| New Jersey | the year Y "tax liability", with no 110% step | this year's 80% amount, withholding and the four credits, the $400 floor | J5 page 3 "80% of your 2025 tax liability (line 50, Form NJ-1040) or 100% of your 2024 tax liability, provided your 2024 New Jersey Income Tax return covered a full 12-month period" (`research/29` 3c) |

Ruled (Next year 16): the figure uses year Y + 1 values only, as Helper 2; there is no "last year's tax" route in this step, and the route stays listed in `docs/roadmap.md`. What a later step would need, since the repository does not settle it: the 2027 Form 2210 and its instructions, the 2027 IT-2105 and IT-2105.9 and the 2027 NJ-2210 are not published (`research/34` section 7.7, Y15 to Y17, Y33); the text of Form 2210 line 8 (the prior-year amount) is not quoted anywhere in the repository; which engine key is "the tax shown on the year Y return" for New York and New Jersey, and which is "New York adjusted gross income" at a New Jersey home (IT-203), is not established; and the year Y figure is the calculator's estimate from the entries, not the filed return the forms name.

### 18.9 Form lines and their wording

- The line codes do not change (`W4_STEP4C`, `W4_STEP3`, `IT2104_LINE3`, `IT2104_LINE4`, `IT2104_LINE5`, `NJW4_LINE5`; 16.9.2).
- Form W-4: the 2027 form is an early release draft that renames Step 3 from "Claim Dependent and Other Credits" (2026, final) to "Credits", adds a Credits Worksheet that feeds Step 3, and words Step 2, Step 4(c) and Step 5 as in 2026 (`research/34` section 2.5, Y6 against Y7). So the page never prints a step's heading as it stands on one edition. Changed by New forms 14 (owner: "label the step boxes if possible to reduce confusion"): each line is named by its step or line number followed by a few plain words true of both the 2026 final and the 2027 draft, the names of 20.8.2 S7 (for example "Step 3, dependents and other credits", which fits the 2026 heading "Claim Dependent and Other Credits" and the 2027 "Credits" with the same 3(a) children and 3(b) other dependents). While the Y + 1 Form W-4 is a draft, "Form W-4 for <Y + 1> is a draft" is an item of the provisional list (18.10 `provisionalItems`).
- IT-2104: the 2027 edition is posted at the current-forms address (`research/35` item 8, which corrects `research/34` Y28; Simple plan 13); only the IT-2104-I instructions PDF is still the 2026 edition, which is provisional item 22. Lines 3, 4, 5 read "additional withholding per pay period under special agreement with your employer" (`research/34` section 4.1, Y27, Y28). The page prints the line numbers of the posted form.
- NJ-W4: still the "(1-21)" edition, line 5 (`research/34` section 5, Y41). No provisional item.
- Federal Step 3 (Next year 20): the plan shows no Step 3 entry for Y + 1. Section 16.14's rule for older forms ("If your W-4 is from before <year>, fill in a new <year> W-4 the same way and add the amount on Step 3", Helper 15) rests on Pub 505 (2026), which gives the decrease method for withholding "figured based on a 2026 Form W-4" (`research/31` 2.4; W7 page 18), and on Pub 15-T (2026) Worksheet 1A, which reads Step 3 of a "Form W-4 for 2020 or later" (`research/29` 1c, W3 page 10). Applied to a plan for 2027 it would need one of two claims that no file in the repository supports: that a 2026 Form W-4 handed in now still sets 2027 withholding and that Pub 505's decrease method carries into 2027 (no 2027 Pub 505 is published, `research/34` Y18; `research/34` quotes Pub 15-T (2027) only for line 1g and Table 3, not for which editions Worksheet 1A reads), or that filling the 2027 draft form "the same way" gives the same Step 3 (it does not: Step 3(a) is $2,300 per child on the 2027 draft against $2,200 on the 2026 form, and a new Credits Worksheet feeds Step 3, `research/34` 2.5). So the smallest safe rule is 18.11 P15: Step 4(c) increases are shown as in section 16.14 (Step 4(c) is worded the same on the 2026 final form and the 2027 draft, `research/34` 2.5), and a federal decrease is shown as an amount too much taken out, with the Step 3 route marked as not shown for Y + 1. The engine's outputs do not change: `W4_STEP3`, `step3_add` and the decrease statuses are computed as section 16 says; only the page leaves the Step 3 entry out. "Form W-4 for 2027 is a draft" is item 21 of `provisionalItems`.

### 18.10 Year 2027 figures

`PARAMS[2027]`, written from `research/34` section 7 (round 2, 2026-12-14). One row per figure, in the order and with the key names of `PARAMS[2026]`, as `research/34` section 7 lists them. Every value is copied from `research/34`; nothing here comes from another source. Source ids Y1 to Y60 are `research/34`'s.

Status, one per row:

- **final**: a 2027 publication or a 2027 amount in law (`research/34` "final", including "final (confirmed raw)").
- **unchanged by law**: the statute read for 2027 has no change and no indexing (`research/34` "unchanged by law").
- **worked out from law**: `research/34` "not published (derivable)": the 2027 document that prints it does not exist yet, and the value follows from final figures by the one-line derivation given.
- **carried over from 2026**: `research/34` "not published" with no derivation, or "not verified". The 2026 value is used. The last column names the item of `provisionalItems` (below) that lists it on the page.

Where a row says "as 2026" the value is exactly the `PARAMS[2026]` value named in `research/34`'s "2026 in PARAMS" column.

#### 18.10.1 `fed`, every status

| Key | 2027 | Status | Source | Derivation or provisional item |
|---|---|---|---|---|
| `tableLimit` | 100,000 | carried over from 2026 | none | item 1 |
| `ctcPerChild` | 2,300 | final | Y1 3.05 | |
| `actcMaxPerChild` | 1,800 | final | Y1 3.05 | |
| `ctcAgeLimit` | 17 | unchanged by law | Y44 24(c)(1); Y6 Step 3(a) | |
| `odcPerDependent` | 500 | unchanged by law | Y44 24(h)(4)(A); Y6 Step 3(b) | |
| `ctcPhaseoutStep`, `ctcPhaseoutRate` | 1,000, 0.05 | unchanged by law | Y44 24(b)(1) | |
| `actcEarnedFloor`, `actcEarnedRate` | 2,500, 0.15 | unchanged by law | Y44 24(d)(1)(B)(i), 24(h)(6) | |
| `actcPartIIBThreshold` | 5,400 | worked out from law | Y44 24(d)(1)(B)(ii); Y1 3.05 | 3 x 1,800 = 5,400 (three or more children times the refundable maximum, as 5,100 = 3 x 1,700 in 2025, `research/34` 9.2) |
| `saltPhaseRate` | 0.30 | unchanged by law | Y11 sec. 70120 | |
| `charityPctLimit` | 0.60 | unchanged by law | Y11 sec. 70425(b) | |
| `charityFloorRate` | 0.005 | unchanged by law | Y11 sec. 70425 | |
| `itemizedLimitation.rate` | 0.054 | carried over from 2026 | Y11 sec. 70111 | item 2 |
| `care` `basePoints`, `s1Start`, `s1Width`, `s1MaxPoints` | 50, 15,000, 2,000, 15 | unchanged by law | Y11 sec. 70405 | |
| `care` `expenseCap1`, `expenseCap2` | 3,000, 6,000 | unchanged by law | Y45 21(c); Y6 line 12b | |
| `care.childAgeLimit` | 13 | unchanged by law | Y45 21(b)(1)(A) | |
| `dcfsaLimit` | 7,500 | unchanged by law | Y11 sec. 70404 | |
| `eic.creditPct` | 0.0765, 0.34, 0.40, 0.45 | unchanged by law | Y48 32(b)(1); Y6 line 3d | |
| `eic.phaseoutPct` | 0.0765, 0.1598, 0.2106, 0.2106 | unchanged by law | Y48 32(b)(1); Y6 line 3k | |
| `eic.maxCredit` (0, 1, 2, 3+ children) | 685, 4,573, 7,552, 8,496 | final | Y1 3.06 | |
| `eic.earnedAmount` | 8,960, 13,450, 18,880, 18,880 | final | Y1 3.06 | |
| `eic.investmentLimit` | 12,600 | final | Y1 3.06(2) | |
| `eic.band` | 50 | carried over from 2026 | none | item 3 |
| `amt.phaseoutRate` | 0.50 | unchanged by law | Y11 sec. 70107(c) | |
| `amtRemovesItemizedLimitation` | true | unchanged by law | Y47 56(b)(1)(E) | |
| `niitRate` | 0.038 | unchanged by law | Y12, Y13 | |
| `addlMedicareRate` | 0.009 | unchanged by law | Y14 | |
| `addlMedicareWithholdThreshold` | 200,000 | unchanged by law | Y49 3102(f)(1); Y9 p. 29 | |

#### 18.10.2 `fed.byStatus`

| Key | 2027 | Status | Source | Derivation or provisional item |
|---|---|---|---|---|
| `brackets`, joint (over / base) | 0 / 0; 25,600 / 2,560; 104,050 / 11,974; 218,250 / 37,098; 416,650 / 84,714; 529,100 / 120,698; 793,650 / 213,290.50 | final | Y1 Table 1 | |
| `brackets`, single | 0 / 0; 12,800 / 1,280; 52,025 / 5,987; 109,125 / 18,549; 208,325 / 42,357; 264,550 / 60,349; 661,375 / 199,237.75 | final | Y1 Table 3 | |
| `brackets`, head of household | 0 / 0; 18,250 / 1,825; 69,650 / 7,993; 109,100 / 16,672; 208,300 / 40,480; 264,550 / 58,480; 661,350 / 197,360 | final | Y1 Table 2 | |
| `brackets`, separate | as single to 264,550 / 60,349; then 396,825 / 106,645.25 | final | Y1 Table 4 | |
| `tcw`, joint (upTo / rate / sub) | 104,050 / 0.12 / 512; 218,250 / 0.22 / 10,917; 416,650 / 0.24 / 15,282; 529,100 / 0.32 / 48,614; 793,650 / 0.35 / 64,487; above / 0.37 / 80,360 | worked out from law | Y1 | sub = rate x bracket start - bracket base (for example 0.22 x 104,050 - 11,974 = 10,917) |
| `tcw`, single | 109,125 / 0.22 / 5,458.50; 208,325 / 0.24 / 7,641; 264,550 / 0.32 / 24,307; 661,375 / 0.35 / 32,243.50; above / 0.37 / 45,471 | worked out from law | Y1 | as joint (0.22 x 52,025 - 5,987 = 5,458.50) |
| `tcw`, head of household | 109,100 / 0.22 / 7,330; 208,300 / 0.24 / 9,512; 264,550 / 0.32 / 26,176; 661,350 / 0.35 / 34,112.50; above / 0.37 / 47,339.50 | worked out from law | Y1 | as joint (0.22 x 69,650 - 7,993 = 7,330) |
| `tcw`, separate | as single to 264,550; 396,825 / 0.35 / 32,243.50; above / 0.37 / 40,180 | worked out from law | Y1 | as joint (0.37 x 396,825 - 106,645.25 = 40,180) |
| `stdDeduction` | joint 33,200; single and separate 16,600; head of household 24,925 | final | Y1 3.15 | |
| `ctcPhaseoutThreshold` | joint 400,000; others 200,000 | unchanged by law | Y44 24(h)(3); Y6 Step 3; Y11 sec. 70104(a) | |
| `saltCap` | 40,804, every status | final | Y11 sec. 70120; Y6 line 6b | |
| `saltThreshold` | joint, single, head of household 510,050; separate 255,025 | final | Y11 sec. 70120; Y6 line 6b | |
| `saltFloor` | 10,000 | unchanged by law | Y11 164(b)(7)(B)(iii) | |
| `saltHalveAfterWorksheet` | separate true, others false | carried over from 2026 | none | item 4 |
| `nonItemizerCharityMax` | joint 2,000; others 1,000 | unchanged by law | Y11 sec. 70424; Y6 line 12 | |
| `itemizedLimitation.threshold` | joint 793,650; single 661,375; head of household 661,350; separate 396,825 | final | Y11 sec. 70111 with Y1 Tables 1 to 4; Y6 line 9 | |
| `care` `s2Start` / `s2Width` | joint 150,000 / 4,000; others 75,000 / 2,000 | unchanged by law | Y11 sec. 70405 | |
| `careCreditAllowed`, `form2441Line5`, `form2441Line19` | as 2026 (separate: not allowed, line 19 the other spouse's) | unchanged by law | Y45 21(e)(2), 21(e)(4), 21(d)(1)(B) | |
| `dcfsaExclusion` | joint, single, head of household 7,500; separate 3,750 | unchanged by law | Y11 sec. 70404 | |
| `eicAllowed` | separate false, others true | unchanged by law | Y48 32(d)(1), 32(d)(2)(B) | |
| `eic.phaseoutStart`, joint | 18,730, 32,170, 32,170, 32,170 | final | Y1 3.06 | |
| `eic.phaseoutEnd`, joint | 27,684, 60,787, 68,029, 72,512 | final | Y1 3.06 | |
| `eic.phaseoutStart`, others | 11,210, 24,660, 24,660, 24,660 | final | Y1 3.06 | |
| `eic.phaseoutEnd`, others | 20,164, 53,277, 60,519, 65,002 | final | Y1 3.06 | |
| `amt.exemption` | joint 144,700; single and head of household 93,000; separate 72,350 | final | Y1 3.11 | |
| `amt.phaseoutStart` | joint 1,031,900; others 515,950 | final | Y1 3.11 | |
| `amt.breakpoint` | separate 126,250; others 252,500 | final | Y1 3.11 | |
| `amt.sub28` | separate 2,525; others 5,050 | worked out from law | Y1 3.11 | 2% x 252,500 = 5,050; 2% x 126,250 = 2,525 |
| `amt.addBackZeroPoint`, separate | 660,650 | final | Y1 3.11 | |
| `qdcgt` (zeroMax / fifteenMax) | joint 102,100 / 633,600; single 51,050 / 563,200; head of household 68,350 / 598,400; separate 51,050 / 316,800 | final | Y1 3.03 | |
| `niitThreshold` | joint 250,000; single and head of household 200,000; separate 125,000 | unchanged by law | Y12, Y13 | |
| `addlMedicareThreshold` | the same split as `niitThreshold` | unchanged by law | Y14 | |

#### 18.10.3 `payroll`, `limits`, `hsa`, `healthFsaLimit`

| Key | 2027 | Status | Source | Derivation or provisional item |
|---|---|---|---|---|
| `payroll.ssRate` | 0.062 | unchanged by law | Y49 3101(a); Y9 p. 29 | |
| `payroll.ssBase` | 192,300 | final | Y10 | |
| `payroll.ssMaxTax` | 11,922.60 | worked out from law | Y10 x Y9 | 192,300 x 6.2% = 11,922.60 |
| `payroll.medicareRate` | 0.0145 | unchanged by law | Y49 3101(b)(1); Y9 pp. 3, 29 | |
| `payroll.nyDblRate`, `nyDblAnnualMax` | 0.005, 31.20 (60 cents a week, as 2026) | unchanged by law | Y25, Y26 | |
| `payroll.nyPflRate` | 0.00452 | final | Y35, Y36 | |
| `payroll.nyPflMax` | 451.81 | final | Y35, Y36 | |
| `payroll.njUiRate` | 0.003825 | final | Y37 | |
| `payroll.njWfRate` | 0.000425 | final | Y37 | |
| `payroll.njUiBase` | 46,400 | final | Y37 (proposed in Y38) | |
| `payroll.njTdiRate` | 0.0024 | final | Y37 | |
| `payroll.njFliRate` | 0.0024 | final | Y37 | |
| `payroll.njTdiFliBase` | 177,100 | final | Y37 (proposed in Y38) | |
| `limits.k401` | 25,500 | final | Y3, Y4 | |
| `limits.dcfsa` | 7,500 | unchanged by law | Y11 sec. 70404 | |
| `hsa.selfOnly` | 4,500 | final | Y5 3.01(1) | |
| `hsa.family` | 9,000 | final | Y5 3.01(1) | |
| `hsa.catchUp` | 1,000 | unchanged by law | Y46 223(b)(3)(B) | |
| `healthFsaLimit` | 3,500 | final | Y1 3.16 | |

#### 18.10.4 `ny`

| Key | 2027 | Status | Source | Derivation or provisional item |
|---|---|---|---|---|
| `tableTiLimit` | 65,000 | carried over from 2026 | none | item 5 |
| `worksheetAgi`, `phaseInWidth`, `ws6Agi`, `ws6Rate` | 107,650, 50,000, 25,000,000, 0.109 | final | Y55 Part B sec. 8, 601(d-6); Y20 | |
| `dependentExemption` | 1,000 | unchanged by law | Y23 | |
| `eicRate` | 0.30 | unchanged by law | Y21 606(d) | |
| `care` (606(c-2): `standalone` true, `caps` 3,000 / 6,000 / 7,500 / 8,500 / 9,000, `childAgeLimit` 13, `maxPct` 0.55, `startAgi` 15,000, `phasePerDollar` 0.0000025, `floorPct` 0.04, `highStart` 750,000, `highPerThousand` 20, `highStep` 1,000) | as 2026 | unchanged by law | Y54 Part A sec. 2 (quoted in `research/34` 9.3) | |
| `itemized.peaseRate`, `itemized.peaseMaxShare` | 0.03, 0.80 | carried over from 2026 | none | item 6 |
| `giftsFollowFederalFloorOption` | true | carried over from 2026 | none | item 7 |
| `escc` `youngChild` (`youngMaxAge` 3), `olderChild` (`olderMaxAge` 16) | 1,000, 500 | final | Y55 Part C sec. 2, 606(c-1)(1-a)(B); Y21; Y34 | |
| `escc.rate`, `escc.agiStep` | 0.0165, 1,000 | final | Y55 Part C sec. 2, 606(c-1)(1-a)(C) | |
| `escc.threshold` (byStatus) | joint 110,000; single and head of household 75,000; separate 55,000 | final | Y55 Part C sec. 2, 606(c-1)(1-a)(C) | |
| `it112rDecimals` | 4 | carried over from 2026 | none | item 8 |
| `schedule`, joint (over / base / rate) | 0 / 0 / 3.80%; 17,150 / 652 / 4.30%; 23,600 / 929 / 5.05%; 27,900 / 1,146 / 5.30%; 161,550 / 8,229 / 5.80%; 323,200 / 17,605 / 6.85%; 2,155,350 / 143,107 / 9.65%; 5,000,000 / 417,616 / 10.30%; 25,000,000 / 2,477,616 / 10.90% | final | Y55 Part B sec. 2, 601(a)(1)(B)(viii); Y20 | |
| `schedule`, single and separate | 0 / 0 / 3.80%; 8,500 / 323 / 4.30%; 11,700 / 461 / 5.05%; 13,900 / 572 / 5.30%; 80,650 / 4,110 / 5.80%; 215,400 / 11,926 / 6.85%; 1,077,550 / 70,983 / 9.65%; 5,000,000 / 449,499 / 10.30%; 25,000,000 / 2,509,499 / 10.90% | final | Y55 Part B sec. 6, 601(c)(1)(B)(viii); Y20 | |
| `schedule`, head of household | 0 / 0 / 3.80%; 12,800 / 486 / 4.30%; 17,650 / 695 / 5.05%; 20,900 / 859 / 5.30%; 107,650 / 5,457 / 5.80%; 269,300 / 14,833 / 6.85%; 1,616,450 / 107,113 / 9.65%; 5,000,000 / 433,626 / 10.30%; 25,000,000 / 2,493,626 / 10.90% | final | Y55 Part B sec. 4, 601(b)(1)(B)(viii); Y20 | |
| `tableUsesPublishedBases`, `wsFirstNumber` | as 2026 (joint false / 1; single and separate true / 7; head of household true / 12) | carried over from 2026 | none | item 5 |
| `ws1.flatRate` | joint 0.053; single, separate, head of household 0.058 | final | Y55 601(d-6)(1)(A)(iv), (2)(A)(iv), (3)(A)(iv) | |
| `ws1` `start`, `stop`, `tiMax` | 107,650, 157,650; `tiMax` joint 161,550, single and separate 215,400, head of household 269,300 | final | Y55 601(d-6) | |
| `wsHigh`, joint (tiOver = agiOver: rb / ib) | 161,550: 333 / 808; 323,200: 1,141 / 3,393; 2,155,350: 4,534 / 60,350; 5,000,000: 64,884 / 32,500 | final | Y55 601(d-6)(1)(A)(i) | |
| `wsHigh`, single and separate | 215,400: 568 / 2,261; 1,077,550: 2,829 / 30,172; 5,000,000: 33,001 / 32,500 | final | Y55 601(d-6)(3)(A)(i) | |
| `wsHigh`, head of household | 269,300: 787 / 2,827; 1,616,450: 3,614 / 45,260; 5,000,000: 48,874 / 32,500 | final | Y55 601(d-6)(2)(A)(i) | |
| `stdDeduction` | joint 16,050; single and separate 8,000; head of household 11,200 | unchanged by law | Y22 | |
| `householdCredit` (every status, with `householdSizePlus` and `householdCreditUsesBothSpouses`) | the 2025 tables, as 2026 | carried over from 2026 | Y54, Y60 | item 9 |
| `itemized.peaseThreshold`, `itemized.ws3Threshold` (every status) | as 2026 | carried over from 2026 | none | item 6 |
| `it216Allowed`, `it216Line7` | as 2026 (separate false) | unchanged by law | Y54 Part A sec. 2, 606(c-2)(2)(A) | |

#### 18.10.5 `nyc`, `yonkers`

| Key | 2027 | Status | Source | Derivation or provisional item |
|---|---|---|---|---|
| `nyc` `schedule` (every status) | as 2026: 2.7% / 3.3% / 3.35% / 3.4% plus the 14% additional tax (section 14.9 table) | unchanged by law | Y24 1304(a)(1)(A) | |
| `nyc` `tableLimit`, `tableFirstBands`, `tableBand` | 65,000, [0, 18, 25, 50, 100], 50 | carried over from 2026 | none | item 10 |
| `nyc` school credit (`schoolFixed`, `schoolFixedAgiMax`, `schoolRateLow`, `schoolRateHigh`, `schoolRateT1`, `schoolRateBase`, `schoolRateMaxTi`, `schoolRateAgiMax`) | as 2026 (section 14.9) | carried over from 2026 | Y54 | item 11 |
| `nyc` `eicRampRate`, `eicRates` | as 2026 | carried over from 2026 | Y54 | item 12 |
| `nyc` `careChildAgeLimit`, `careTable` | 4; the 2025 table | carried over from 2026 (age 4 confirmed by Y54 Part A sec. 4; the table not seen) | Y54 Part A sec. 4 | item 13 |
| `nyc` `elimInvestmentLimit`, `elimWidth` | 10,000, 5,000 | carried over from 2026 | none | item 14 |
| `nyc` `elimThresholds` (joint; single, head of household, separate) | as 2026 (section 14.9; indexed each year, so known to be stale) | carried over from 2026 | none | item 14 |
| `nyc` `householdCredit` | the 2025 tables, as 2026 | carried over from 2026 | none | item 15 |
| `yonkers.surchargeRate` | 0.1675 | final | Y31; Y56 Tax Law 1321(a); Y57 | |
| `yonkers.earningsRate` | 0.005 | final | Y31 | |
| `yonkers.exclusion` | 10,000: 3,000; 20,000: 2,000; 30,000: 1,000 | final | Y31 | |

#### 18.10.6 `nj`

| Key | 2027 | Status | Source | Derivation or provisional item |
|---|---|---|---|---|
| `schedule` (Table A and Table B, every status) | as 2026 (section 14.3) | unchanged by law | Y58 N.J.S.54A:2-1 a.(7), b.(7) | |
| `tableLimit`, `tableBand` | 100,000, 50 | carried over from 2026 | none | item 16 |
| `personalExemption`, `dependentExemption`, `collegeExemption`, `collegeAgeLimit` | 1,000, 1,500, 1,000, 22 | unchanged by law | Y58 N.J.S.54A:3-1, 54A:3-1.1 | |
| `ctcMaxAge`, `ctcTiers` | 5; 30,000: 1,250; 40,000: 1,000; 50,000: 750; 60,000: 500; 80,000: 250 | final | Y58 C.54A:4-17.1 a. | |
| `eitcRate` | 0.40 | unchanged by law | Y58 C.54A:4-7 a.(2)(l) | |
| `careTiers` | the 2025 tiers, as 2026 | unchanged by law | Y58 C.54A:4-17 a. | |
| `cojDecimals`, `nrIncomePctDecimals` | 7, 4 | carried over from 2026 | none | item 17 |

#### 18.10.7 `withholding`

| Key | 2027 | Status | Source | Derivation or provisional item |
|---|---|---|---|---|
| `periodsPerYear` | weekly 52, biweekly 26, semimonthly 24, monthly 12 | final | Y8 Table 3 | |
| `maxChecksLeft` | weekly 53, biweekly 27, semimonthly 24, monthly 12 | unchanged by law (a calendar rule, `research/32` CHECK 6) | `cal 2027` | N <= M for every frequency (52 <= 53, 26 <= 27, 24 <= 24, 12 <= 12), as 18.6 requires |
| `safeHarbourProvisional` | true | carried over from 2026 | none | item 19 |
| `fedSafeHarbourPercent`, `fedNoPenaltyBelow` | 90, 1,000 | unchanged by law | Y50 6654(d)(1)(B)(i), 6654(e)(1) | |
| `fedLastDueDate` | 2028-01-18 | worked out from law | Y50 6654(c)(2); Y51; Y52; `cal 1 2028` | January 15, 2028 is a Saturday, the 16th a Sunday and the 17th the third Monday of January (a District of Columbia holiday), so IRC 7503 moves it to Tuesday, January 18, 2028 (`research/34` 9.2) |
| `nySafeHarbourPercent`, `nyNoPenaltyBelowPerTax` | 90, 300 | carried over from 2026 | Y33 | item 19 |
| `nyLastDueDate` | null | carried over from 2026 in status only: no 2027 value, and the 2026 date (2027-01-15) is not carried (Next year 21) | Y33 | item 20 |
| `njSafeHarbourPercent`, `njNoPenaltyBelow` | 80, 400 | carried over from 2026 | none | item 19 |
| `njLastDueDate` | 2028-01-18 | final | Y40 voucher 4 "JANUARY 18, 2028" | |

#### 18.10.8 Keys with no `research/34` row

`research/34` section 7 has no row for the keys below. Each is filled as stated, with its basis; none is a new figure.

| Key | 2027 | Basis |
|---|---|---|
| `fed.byStatus.*.care.s2MaxPoints` | 15 (every status) | worked out from law: Y11 sec. 70405 as quoted in `research/34` 2.3: "reduced (but not below 35 percent)" then "further reduced (but not below 20 percent)", so the second step removes at most 35 - 20 = 15 points |
| `fed.byStatus.*.amt.addBackZeroPoint`, joint, single, head of household | null | not a figure: the add-back exists only on a separate return (section 6 by-status table); null as in 2026 |
| `ny.provisional`, `nyc.provisional`, `yonkers.provisional` | true | section 14's "P" rule: the 2027 New York values rest on statute and withholding publications, and the 2027 IT-201 and IT-203 instructions, IT-196, Y-203 instructions and New York City credit forms are not published (`research/34` 4.4, 7.4, 7.5). These flags only drive the existing provisional warnings, which name the year computed: `New York City 2027 tax is provisional: 2027 forms not yet published.`, `Yonkers 2027 tax is provisional: 2027 forms not yet published.` and `Provisional: NY 2027 forms not yet published; NY 2027 computed from enacted law.` (section 14 "P" rule, 8A; Next year 24). The minimum tax warning of section 6 keeps "the IRS draft 2026 Form 6251" in 2027. They get no list item |
| `nj.byStatus.*.spouseExemption` | joint true, others false | unchanged by law: Y58 N.J.S.54A:3-1 (b) 1. "For the taxpayer's spouse ... who does not file separately - $1,000.00" (`research/34` 9.4) |
| `nj.byStatus.*` `noTaxGrossThreshold`, `filingThreshold`, `propertyTaxFraction`, `propertyTaxMax`, `propertyTaxCredit`, `propertyBenefitMin`, `ctcAllowed` | as 2026 (section 14.3) | carried over from 2026: no 2027 New Jersey instructions (`research/34` section 5 "not yet published: the 2027 NJ-1040 instructions"), and `research/34` did not read N.J.S.54A:2-4 or 54A:3A-17 for 2027. Item 18 |

#### 18.10.9 Counts

Rows of 18.10.1 to 18.10.7 (the rows of `research/34` section 7, 138 in all, some printed together above): final 62, unchanged by law 44, worked out from law 8, carried over from 2026 24 (the 18 not published and not derivable, and the 6 not verified; one of the 24, `nyLastDueDate`, is null, not the 2026 date). Plus the five rows of 18.10.8.

#### 18.10.10 `provisionalItems`

`PARAMS[2027].provisionalItems` is exactly this array of strings, in this order (the page shows them verbatim, 18.11 P4; neither build's output reads them):

1. "Federal tax table: where it stops ($100,000 of taxable income)"
2. "Federal limit on itemized deductions at the highest incomes: the worksheet rate (5.4%)"
3. "Federal earned income credit table: the $50 steps"
4. "Federal state and local tax deduction for married couples filing separately: how its limit is halved"
5. "New York tax table: where it stops ($65,000 of taxable income) and how its rows are figured"
6. "New York itemized deductions at higher incomes: the income limits and rates"
7. "New York charitable gifts: the option to apply the federal 0.5% floor"
8. "New York credit for tax paid to New Jersey: decimal places of the income share"
9. "New York household credit"
10. "New York City tax table: where it stops ($65,000 of taxable income) and its rows"
11. "New York City school tax credit"
12. "New York City earned income credit"
13. "New York City child care credit table"
14. "New York City income tax elimination credit: income limits, investment income limit and phase-out"
15. "New York City household credit"
16. "New Jersey tax table: where it stops ($100,000 of taxable income) and its $50 rows"
17. "New Jersey decimal places: credit for tax paid to other states, and the nonresident income share"
18. "New Jersey no-tax income limits, property tax deduction and credit amounts, and who can take the child tax credit"
19. "Penalty-free amounts: the 2027 penalty forms are not published (New York 90% and $300 per tax, New Jersey 80% and $400)"
20. "New York's last 2027 estimated payment date (no date is shown until it is published)"
21. "Form W-4 for 2027 is a draft"
22. "IT-2104-I instructions PDF for 2027 not published; the 2027 form and its web instructions are used"

Item 23 is added by 20.7 and item 24 by New forms 16 (21.3.1). State allowances 6 adds item 25 (21.3.5): "Form NJ-W4 wage chart for 2027 not published; the chart on the 1-21 form is used". The IT-2104 worksheet figures add no item: the 2027 form and web instructions are final (H1, H2).

Near zero 1 (2026-12-16) adds no item: the new Step 3 reads `fed_ctc_nonrefundable` and `fed_actc` (21.3.1 step 8), which use `ctcPerChild` (final), `ctcPhaseoutStep`, `ctcPhaseoutRate`, `ctcPhaseoutThreshold`, `actcMaxPerChild` (final) and the other `actc` rows (unchanged by law or worked out from law), and the Additional Medicare amounts (`addlMedicareRate`, `addlMedicareWithholdThreshold`, `addlMedicareThreshold`, unchanged by law); where the credit is limited by the tax, the tax rows it reads are already listed (items 1 and 2). Item 24 of New forms 16 stays for the printed amounts. Items 1 to 20 cover every "carried over from 2026" row (last column of the tables, and 18.10.8). Items 21 and 22 are the forms of 18.9. When a 2027 publication replaces a carried-over value, its row changes status and its item is removed in the same change; when every row of an item is replaced, the item goes.

#### 18.10.11 The year check and the existing years

- Section 2: `year` is 2025, 2026 or 2027. Both builds accept exactly the years that have a `PARAMS` entry; any other year throws, as for an unknown year today, with the message `year must be 2025, 2026 or 2027`. Neither build compares the year (hard rule 4): 2027 is accepted because `PARAMS[2027]` exists.
- The page does not offer 2027: `SUPPORTED_YEARS` stays 2025 and 2026 (Next year 5, 18.1). The only call with `year` 2027 is the next-year call of 18.3.
- 2025 and 2026 stay byte-identical: adding `PARAMS[2027]` changes no 2025 or 2026 value and no code path, so every 2025 and 2026 result (`values`, `warnings`, `returns`, `withholdingPlan`, `detail.pairChoice`), every export file and every saved page state is byte for byte what it is today. Checked by the existing vectors and comparison sets, which must pass unchanged; only new 2027 vectors and sets are added (18.13). The thrown message for an unknown year is the one output that changes, and only for years that are rejected.
- Section 14 gains a 2027 column only through this subsection: section 14's tables keep 2025 and 2026, and 18.10 is the 2027 table.

### 18.11 Page

The helper, in this order:

| # | Rule |
|---|---|
| P1 | Heading "Plan for <Y + 1>". Per working person (`w4People`): a box labelled "How often paid", then one line "Income tax on your latest paycheck" ("on your spouse's latest paycheck" for the spouse) and, per shown tax, a box labelled with the tax name alone: "Federal", "New York State", "New York City", "Yonkers", "New Jersey". Each box's accessible name (`aria-label`) carries the full meaning per person: "How often are you paid?" / "How often is your spouse paid?" and "<tax> income tax on your latest paycheck" / "on your spouse's latest paycheck". Nothing else is visible. One closed Fine-tune fold, as section 16.14 describes it (count of boxes with an entry; opens when one of its boxes has a problem), holding: pay per paycheck (hint: salary / N), "Paychecks in <Y + 1> paid before your new form starts" (blank means 0; whole number up to N) and, joint, who takes the extra |
| P2 | Two lines, always shown under the form: "Assumes <Y + 1> looks like what you entered for <Y>." and "Assumes each paycheck takes out what your latest one did. Check again after your first <Y + 1> paycheck." Years computed, never written in. Two sentences sit in folds: "A child who moves into an older age group in <Y + 1> is not counted that way." is an item of "What this plan does not cover" (P11), and "Employers change their tables in January." is an item of "How this is figured" (Next year 4, 17, 19, 25) |
| P3 | The plan per person and tax, worded as section 16.14 (add $X to line Y, pay directly, too much taken out), with the changes below; federal decreases as P15. An increase line names no paycheck count, since it covers the whole year: "<person>: <form line>: add $X per paycheck to what is there now.", for example "You: Form W-4, Step 4(c): add $22 per paycheck to what is there now." ("to what is there now" stays: it keeps an existing amount from being overwritten). The count per person (`checks`) is shown under "How this is figured" with that tax's figures: "Paychecks with the extra: <n>" (a couple: "you <n>, your spouse <n>"). The tax headings carry no status tag; each block's line says what to do. The catch-up keeps the section 16.14 wording, counts and tags included (Next year 25) |
| P4 | Provisional mark: when `PARAMS[Y + 1].provisionalItems` is not empty, the heading reads "Plan for <Y + 1> (provisional)" and one closed fold under it, "Not yet published for <Y + 1>", lists every item verbatim and ends "These use the <Y> amounts until the <Y + 1> ones are published." The penalty-free note's provisional sentence of 16.14 uses Y + 1 when `penalty_free.provisional` is true |
| P5 | Cannot be computed: when `PARAMS[Y + 1]` does not exist, or the next-year call throws, the plan area shows only "A plan for <Y + 1> is not available in this version." and the form stays usable for the catch-up. When the result has no `withholdingPlan` (no next-year entry), the form shows with no plan |
| P6 | A return that is `INCOMPLETE` lists what is missing, as the page does today, but only the plan's boxes (how often paid, the latest-paycheck boxes, pay per paycheck when there is no salary). It never asks for paychecks left or so far |
| P7 | Pay directly (`PAY_DIRECTLY_NO_LINE`, or `PAY_DIRECTLY_TOO_LATE` when the next-year box equals N): "Pay $X directly with estimated payments (<form>) during <Y + 1>." When `due_date` is not null, add "The last payment is due <date>." When it is null, no date is printed (the page must not fall back to "January 15"). Always add: "A payment counts from the day it is made, so paying it all at the end may still bring a penalty for earlier in the year." (`research/29` 3a, W9 page 1: "The penalty is figured separately for each installment due date"; the same file's summary of the three penalty forms: "an estimated payment counts on the day it is made"; section 16.8 last paragraph) |
| P8 | Under "How this is figured": "Counts <N> paychecks in <Y + 1>. If you get one more (27 every two weeks or 53 weekly), you get a little back." (18.7). When the two people of a couple have different counts, the sentence names each: "Counts <N_1> paychecks in <Y + 1> for you and <N_2> for your spouse." (Next year 26, reading 2) |
| P9 | From the next-year result the page shows only `withholdingPlan`. Its `values`, `warnings` and balances are never shown; the current-year result keeps every other part of the page |
| P10 | Plan warnings: PW2 "<person>: choose how often you are paid" (and "enter pay per paycheck" when that is what is missing); PW5 "<person>: paychecks before your new form starts can be at most <N>; <v> was used." (for the spouse: "Your spouse: paychecks before the new form starts can be at most <N>; <v> was used.", Next year 26, reading 5); PW10 "<person>: enter the <tax> income tax on your latest paycheck (0 if none)." Every other PW string is rewritten as section 16.9.4 and 16.14 say. Each points at the plan's box, never at a catch-up box |
| P11 | Notes from 16.13 and 16.14 that apply unchanged: M2 to M5; the employer agreement for New York and New Jersey lines; `OUT_OF_STATE_EMPLOYER` and `ASK_EMPLOYER_YONKERS` texts; the Yonkers line 5 note; "never a total"; never allowances. M1 changes to: "Extra Social Security from two employers next year is not counted, so the plan may take out a little more than needed." (rule I4). "What this plan does not cover" also lists the age-group sentence of P2 as its first item. M6's note is replaced by P8. The two federal Step 3 notes of 16.14 (the "Add $X to what is there now" and "If your W-4 is from before <year>" lines, and the capped line) are replaced by P15. Not shown in the plan: the January note (18.6), "Assumes each remaining paycheck withholds what the latest one did" (replaced by P2), and the copy button |
| P12 | "Projected for the year" for the plan is shown only folded, worded "On track to be taken out in <Y + 1>", never with a copy button |
| P13 | Catch-up section: closed by default, labelled "Catch up for the rest of <Y>", placed under the plan. It holds the catch-up boxes and its own Fine-tune (paychecks this year before a new form starts) and uses the shared boxes from the plan's form. Its result keeps every section 16.14 note, the projected line and the button "Copy these into Tax already taken out" (the button belongs to the catch-up only: its amounts are year Y totals). The January note changes to: "In January, give your employer a new form again with the amounts of the plan for <Y + 1> above." When no plan for Y + 1 can be worked out (P5), it keeps the section 16.14 wording: "In January, give your employer a new form again. These amounts are too high for a whole year." (Next year 26, reading 4). Reason: both plans state an amount to add to what is on the line now, and the plan for Y + 1 starts from the latest paycheck before any catch-up change |
| P14 | Saved data and export: the next-year box is new, saved per year with the selected year Y's entries like every other box, and exported as `you.nextYear.checksBeforeChange` / `spouse.nextYear.checksBeforeChange` (whole number; empty means 0); format stays 1, field added only (`docs/export-format.md` gets the row when the page is built). No other field is added: the shared boxes keep their existing fields (`paystub.frequency`, `paystub.payPerCheck`, `paystub.withheldPerCheck.*`, `withholdingPlan.extraShareA`) and the catch-up keeps `paystub.checksLeft`, `paystub.checksBeforeChange`, `paystub.withheldToDate.*`. `STORAGE_VERSION` stays 3 (older saved data simply has no value for the new box) |
| P15 | Federal decrease (Next year 20). For a federal plan with status `DECREASE_STEP3` or `DECREASE_STEP3_CAPPED`, the page shows no Step 3 amount. It shows, per person with `share` above 0: "<person>: about $<x_i> more than needed will be taken out in <Y + 1>." (person "You" or "Your spouse"), then once in the block: "You get it back when you file." Once under the plan: "How to lower federal withholding with Step 3 of Form W-4 is not shown for <Y + 1>: the <Y + 1> form is a draft and the IRS has not published its <Y + 1> instructions for it." The part after "not shown for <Y + 1>" is given only while `PARAMS[Y + 1].provisionalItems` is not empty; otherwise the note ends "is not shown for <Y + 1>." (Next year 26, reading 1). x_i is the person's `share`. `step3_add` is never shown in the plan. Increases (`W4_STEP4C`) are shown as P3 says. The catch-up keeps every section 16.14 note unchanged, including the Step 3 notes with `<year>` = Y |
| P16 | "Who takes the extra" goes into the next-year input (`withholdingPlan.extraShareA`, 18.5) only when at least one person has a next-year stub in X'. With no next-year entry X' carries no `withholdingPlan` key, so the share box alone never starts a plan (Next year 26, reading 3) |

### 18.12 Relation to sections 16 and 17

- Section 16 is unchanged; 18.5 C1 changes only when the page sends a current-year stub.
- Section 17 is unchanged; the next-year call never carries `socialSecurityWithheld` (rule I4), so its plan has F = 0.

### 18.13 Invariants

N1 to N7 are checked by the comparison harness on generated next-year households: inputs of section 2 with `year` Y + 1, no `withheld`, no `socialSecurityWithheld`, and stubs of the 18.5 shape (`checksLeft` = N, every shown `withheldToDate` 0, `checksBeforeChange` blank or 0 to N with values 0, 1, 2, N - 1, N, `withheldPerCheck` from 0 to above pay, some required boxes blank). N8 and N9 are page tests.

1. **N1. Section 16 holds.** Every invariant of section 16.11 holds on every next-year household, in both builds, and the two builds agree on every key.
2. **N2. Projection is a whole year.** For every tax that is not `MISSING_INPUT`: `projected_withheld` = floor((sum over active people of `withheldPerCheck` in cents x N + 50) / 100).
3. **N3. Never too late before the last paycheck.** When every active person has `checksBeforeChange` < N, no plan has status `PAY_DIRECTLY_TOO_LATE` and no plan has reason `TOO_LATE`.
4. **N4. No clamp warning on the count.** PW4 never fires for a stub with `checksLeft` = N.
5. **N5. Increase over the year.** For `INCREASE` with every person in E at `checks` = N: `extra_total` = sum of `extra_per_check` x N, and 0 <= `extra_total` - `remaining` <= sum over people with `share` > 0 of (N - 1).
6. **N6. A whole-year decrease is exact.** For `DECREASE_STEP3` with every person in E at `checks` = N: each person's `step3_add` = `share`, and `balance_after` = 0.
7. **N7. Joint swap and separate.** 16.11 invariants 11 and 12 on next-year households (included in N1; listed because the generator must include joint pairs with different frequencies).
8. **N8. The input the page builds** (page test). For every page state in the test set: X' equals X with exactly the changes of 18.4 and 18.5, key by key; the next-year box never appears in X; no catch-up box appears in X'.
9. **N9. The plan never moves the current year** (page test). Filling, changing or clearing any shared box or the next-year box, with every catch-up box blank, leaves the current-year input X, and so its result, byte-identical; with every catch-up box blank X has no `paystub` and no `withholdingPlan`.
10. **N10. Existing years unchanged.** Every 2025 and 2026 vector and comparison set passes unchanged with `PARAMS[2027]` added (18.10.11); 2027 adds vectors (the cases of 18.14) and sets, and removes none.

### 18.14 Worked cases

Two kinds, all for tax year 2027 with the values of 18.10. Case 0 is the page's input step. Cases 1 to 9 are next-year households worked end to end: the 2027 return from the entries, the payroll amounts, then the plan of section 16 with N = `periodsPerYear` of 18.10.7 (52, 26, 24, 12). Cases R1 to R7 are plain 2027 returns with no pay stub, for the figures of 18.10. Every number was worked twice, by two separate scripts written from this section and sections 4 to 16 (2026-12-14), and both agree to the cent.

Common to every case unless stated: no pre-tax deductions, no donations, no property tax, no mortgage interest, no investment income, no dependents; `checksLeft` = N and every shown `withheldToDate` 0 (18.5); `checksBeforeChange` blank (0); share blank (split by pay); reasons `NONE`; New York City and Yonkers plans `NOT_APPLICABLE` with zeros; the four New Jersey refundable credits 0. Itemized deductions are below the standard deduction (federal and New York) unless stated: federal SALT line 5a is the state income tax of the return plus the state payroll contributions of section 7 (New Jersey UI, WF, TDI and FLI; New York disability and family leave), rounded. Due dates (18.10.7): federal and New Jersey 2028-01-18; New York null (no date printed, P7). Every penalty-free figure is provisional (`safeHarbourProvisional`, 18.10.10 item 19). Penalty-free figures are section 16.8: federal required = ceil(T x 90 / 100), by_small = T - paid - 1,000 + 1; New York required = ceil(T x 90 / 100), by_small = T - paid - 300 x k + 1; New Jersey required = ceil(T x 80 / 100), by_small = T - paid - 400 + 1; figure = min(max(0, required - paid), max(0, by_small)); paid = `projected_withheld`.

Payroll (section 7, 2027 rates of 18.10.3) for a salary S below the bases: Social Security 6.2% x S; Medicare 1.45% x S; at a New Jersey job UI and WF 0.425% of min(S, 46,400) (197.20 at 46,400 or more), TDI and FLI 0.24% each of min(S, 177,100) (425.04 at 177,100 or more); at a New York job disability 31.20 (S of 6,240 or more) and family leave min(0.452% x S, 451.81).

**Case 0: building the next-year input (page).** Y = 2026, joint, NJ home. Spouse 1: NY, salary 104,000, `withheld.fed` 15,000, `socialSecurityWithheld` 7,000; shared boxes: every two weeks, federal latest 500.00, New York latest 220.00, New Jersey latest blank; catch-up boxes: paychecks left 1, federal so far 12,500. Spouse 2: NJ, salary 72,000; every twice a month, federal 300.00, New Jersey 90.00; next-year box 1. Two dependents in "6 to 12". Share blank.

- X (current year) is as today, with Spouse 1's stub (a catch-up box has an entry) and no stub for Spouse 2 (no catch-up box). Its `withholdingPlan` return is `INCOMPLETE` with PW8 for Spouse 2.
- X' = X with `year` 2027; both `withheld` and Spouse 1's `socialSecurityWithheld` removed; dependents unchanged (two at age 9); `spouses[0].paystub` = { frequency "biweekly", checksLeft 26, payPerCheck 4,000 (104,000 / 26), withheldToDate { fed 0, ny 0, nj 0 }, withheldPerCheck { fed 500, ny 220 } }; `spouses[1].paystub` = { frequency "semimonthly", checksLeft 24, checksBeforeChange 1, payPerCheck 3,000 (72,000 / 24), withheldToDate { fed 0, nj 0 }, withheldPerCheck { fed 300, nj 90 } }; no `withholdingPlan` key (share blank). Spouse 1's New Jersey (optional at a NJ home) is 0 to date and blank per paycheck, which counts as 0. Case 2 is the 2027 result of X'.

**Case 1: single, NJ home, New Jersey job.** Salary 78,000, every two weeks (N 26, pay 3,000); latest fed 250.00, nj 80.00.

- Federal: AGI 78,000; taxable income 78,000 - 16,600 = 61,400. Tax Table row 61,400 to 61,450, midpoint 61,425: 5,987 + 22% x (61,425 - 52,025) = 8,055.00. AMT income (Form 6251 line 2a adds back the standard deduction, section 6) 61,400 + 16,600 = 78,000, below the exemption 93,000: no AMT. `fed_total_tax` 8,055. SALT 5a 3,352 (2,780 + 571.60) < 16,600.
- New Jersey: line 29 78,000; exemption 1,000; taxable 77,000. Table row 77,000 to 77,050, midpoint 77,025: 6.37% x 77,025 - 2,126.25 = 2,780.2425, so 2,780. `nj_total_tax` 2,780.
- Payroll: Social Security 4,836.00, Medicare 1,131.00, UI and WF 197.20, TDI 187.20, FLI 187.20.
- Plan fed: P = 25,000 x 26 = 650,000; projected 6,500; remaining 1,555; e = ceil(1,555 / 26) = 60, W4_STEP4C; `extra_total` 1,560; `balance_after` -5.
- Plan nj: P = 8,000 x 26 = 208,000; projected 2,080; remaining 700; e = ceil(700 / 26) = 27, NJW4_LINE5; `extra_total` 702; `balance_after` -2. ny `NOT_APPLICABLE`.
- Large extra: E_sum 87; no warning. Penalty-free fed: required 7,250, required - paid 750, by_small 8,055 - 6,500 - 999 = 556: 556. nj: required 2,224, 144, by_small 301: 144. ny 0.

**Case 2: joint, NJ home, two jobs in two states (case 0's X').** Spouse 1 NY, salary 104,000, every two weeks (N 26, pay 4,000); fed 500.00, ny 220.00, nj blank. Spouse 2 NJ, salary 72,000, twice a month (N 24, pay 3,000); fed 300.00, nj 90.00; next-year box 1 (m = 23). Two children, age 9.

- Federal: AGI 176,000; taxable 176,000 - 33,200 = 142,800. Tax Computation Worksheet: 22% x 142,800 - 10,917 = 20,499. AMT income 142,800 + 33,200 = 176,000; 176,000 - 144,700 = 31,300 x 26% = 8,138 < 20,499: no AMT. Child tax credit 2 x 2,300 = 4,600 (AGI below 400,000). `fed_total_tax` 15,899. SALT 5a 8,774 < 33,200.
- New York (IT-203): New York AGI 176,000; taxable 176,000 - 16,050 - 2 x 1,000 = 157,950. First worksheet: New York AGI above 157,650 and taxable income at most 161,550: round(5.30% x 157,950 = 8,371.35) = 8,371. Income percentage round4(104,000 / 176,000) = 0.5909. Empire State child credit: 2 x 500 = 1,000 less 1.65% x (176,000 - 110,000) = 1,089: 0. `ny_tax` round(8,371 x 0.5909 = 4,946.42) = 4,946.
- New Jersey: line 29 176,000; exemptions 1,000 + 1,000 + 2 x 1,500 = 5,000; taxable 171,000; Table B: 6.37% x 171,000 - 4,042.50 = 6,850.20, so 6,850. NJ-COJ: line 1 104,000, line 2 176,000, ratio 0.5909091; limit round(6,850 x 0.5909091) = 4,048; New York tax 4,946; credit 4,048. `nj_total_tax` 2,802.
- Payroll: Spouse 1 Social Security 6,448.00, Medicare 1,508.00, disability 31.20, family leave 451.81 (0.452% x 104,000 = 470.08, capped). Spouse 2 Social Security 4,464.00, Medicare 1,044.00, UI and WF 197.20, TDI 172.80, FLI 172.80.
- Plan fed: P = 50,000 x 26 + 30,000 x 24 = 2,020,000; projected 20,200; remaining -4,301; x = 4,301. Weights w_1 = 400,000 x 26 = 10,400,000, w_2 = 300,000 x 24 = 7,200,000, W = 17,600,000; smaller Spouse 2: d_2 = floor((2 x 4,301 x 7,200,000 + 17,600,000) / 35,200,000) = floor(61,952,000,000 / 35,200,000) = 1,760; d_1 = 2,541. Spouse 1 (m 26): 254,100 <= 50,000 x 26, not capped; `step3_add` = floor(2,541 x 26 / 26) = 2,541, applied 2,541. Spouse 2 (m 23): 176,000 <= 30,000 x 23, not capped; `step3_add` = floor(1,760 x 24 / 23) = 1,836, applied floor(1,836 x 23 / 24) = 1,759. `DECREASE_STEP3`, W4_STEP3; `balance_after` -4,301 + 4,300 = -1. The page shows P15 (no Step 3 amount): "about $2,541" for Spouse 1 and "about $1,760" for Spouse 2.
- Plan ny: P = 22,000 x 26 = 572,000; projected 5,720; remaining -774; `OVER_WITHHELD`, `over_per_check` floor(774 / 26) = 29, `balance_after` -774.
- Plan nj: optional for Spouse 1 (blank = 0, no line), required for Spouse 2; P = 9,000 x 24 = 216,000; projected 2,160; remaining 642; E = Spouse 2: e = ceil(642 / 23) = 28, NJW4_LINE5; `extra_total` 644; `balance_after` -2.
- Penalty-free: fed 0, ny 0 (remaining below 0). nj: required ceil(2,241.6) = 2,242, 82; by_small 2,802 - 2,160 - 399 = 243: 82.

**Case 3: married filing separately, New York State home, Spouse 1 works NY, Spouse 2 works NJ.** No dependents; `extraShareA` has no effect (16.11 invariant 12).

- Return A, Spouse 1: salary 72,000, every month (N 12, pay 6,000); fed 500.00, ny 300.00. New York (IT-201): taxable 72,000 - 8,000 = 64,000; table band 64,000 to 64,050, midpoint 64,025: 572 + 5.30% x 50,125 = 3,228.625, so 3,229 = `ny_tax`. Federal: taxable 72,000 - 16,600 = 55,400; Tax Table midpoint 55,425: 5,987 + 22% x 3,400 = 6,735 = `fed_total_tax`. `nj_total_tax` 0. Payroll: Social Security 4,464.00, Medicare 1,044.00, disability 31.20, family leave 325.44.
  - Plan fed: P 600,000; projected 6,000; remaining 735; e = ceil(735 / 12) = 62; `extra_total` 744; `balance_after` -9. ny: P 360,000; projected 3,600; remaining -371; `OVER_WITHHELD`, `over_per_check` 30. nj `NOT_APPLICABLE`. Penalty-free fed: required 6,062, 62; by_small 6,735 - 6,000 - 999 < 0: 0. ny 0.
- Return B, Spouse 2: salary 78,000, every week (N 52, pay 1,500), next-year box 2 (m = 50); fed 150.00, nj 40.00, ny blank. New Jersey (NJ-1040NR): line 29 column A and B 78,000; taxable 77,000; tax 2,780 (as case 1); line 41 round4(78,000 / 78,000) = 1.0000; `nj_total_tax` 2,780. New York (IT-201): taxable 78,000 - 8,000 = 70,000; schedule 572 + 5.30% x 56,100 = 3,545.30, so 3,545. IT-112-R: line 24 2,780, line 26 1.0000, line 27 3,545, credit 2,780. `ny_tax` 765. Federal: taxable 61,400, 8,055 (as case 1). Payroll as case 1.
  - Plan fed: P = 15,000 x 52 = 780,000; projected 7,800; remaining 255; e = ceil(255 / 50) = 6; `extra_total` 300; `balance_after` -45. nj: P = 208,000; projected 2,080; remaining 700; e = ceil(700 / 50) = 14; `extra_total` 700; `balance_after` 0. ny: optional, no line: projected 0, remaining 765, `PAY_DIRECTLY_NO_LINE`, `OUT_OF_STATE_EMPLOYER`, `direct_payment` 765, `due_date` null.
  - Penalty-free: fed 0 (by_small 255 - 999 < 0). ny: required 689, by_small 765 - 0 - 300 + 1 = 466: 466. nj 144 (as case 1).
- Pair choice (section 1, separate): federal, both itemizing gives 9,595 + 10,794 = 20,389 against 6,735 + 8,055 = 14,790 with the standard deduction: standard on both. New York: the itemized amounts (payroll contributions only, 357 and 572) are below 8,000: standard on both.

**Case 4: single, New York City home, New York job.** Salary 120,000, twice a month (N 24, pay 5,000); fed 600.00, ny 260.00, nyc 180.00.

- New York: taxable 120,000 - 8,000 = 112,000. First worksheet (New York AGI 120,000 between 107,650 and 157,650): line 3 = 5.80% x 112,000 = 6,496; line 4 (schedule) 4,110 + 5.80% x 31,350 = 5,928.30; line 5 567.70; line 7 round4((120,000 - 107,650) / 50,000) = 0.2470; tax 5,928.30 + 567.70 x 0.2470 = 6,068.5219, so 6,069 = `ny_tax`.
- New York City: schedule 1,813 + 3.876% x 62,000 = 4,216.12, so 4,216; school credit fixed 63; rate reduction round(21 + 0.00228 x (112,000 - 12,000)) = 249. `nyc_tax` 3,904.
- Federal: taxable 120,000 - 16,600 = 103,400; worksheet 22% x 103,400 - 5,458.50 = 17,289.50, so 17,290. AMT: 103,400 + 16,600 = 120,000 - 93,000 = 27,000 x 26% = 7,020 < 17,290. `fed_total_tax` 17,290. SALT 5a 10,456 < 16,600.
- Payroll: Social Security 7,440.00, Medicare 1,740.00, disability 31.20, family leave 451.81.
- Plan fed: P = 60,000 x 24 = 1,440,000; projected 14,400; remaining 2,890; e = ceil(2,890 / 24) = 121; `extra_total` 2,904; `balance_after` -14. ny: P 624,000; projected 6,240; remaining -171; `OVER_WITHHELD`, `over_per_check` 7. nyc: P 432,000; projected 4,320; remaining -416; `OVER_WITHHELD`, `over_per_check` 17.
- Penalty-free fed: required 15,561, 1,161; by_small 17,290 - 14,400 - 999 = 1,891: 1,161. ny (one figure, Helper 12): T_p 9,973, paid 10,560: 0. nj 0.

**Case 5: nothing withheld on the latest paycheck.** Single, NJ home, New York job, salary 48,000, `interest` 4,000, every month (N 12, pay 4,000); fed 0.00, ny 0.00, nj blank.

- Federal: AGI 52,000; taxable 35,400; Tax Table midpoint 35,425: 1,280 + 12% x 22,625 = 3,995 = `fed_total_tax`.
- New York (IT-203): taxable 52,000 - 8,000 = 44,000; table band midpoint 44,025: 572 + 5.30% x 30,125 = 2,168.625, so 2,169; income percentage round4(48,000 / 52,000) = 0.9231; `ny_tax` round(2,002.20) = 2,002.
- New Jersey: line 29 52,000; taxable 51,000; Table row midpoint 51,025: 5.525% x 51,025 - 1,492.50 = 1,326.63, so 1,327. NJ-COJ: ratio 48,000 / 52,000 = 0.9230769; limit round(1,224.92) = 1,225; credit 1,225. `nj_total_tax` 102.
- Payroll: Social Security 2,976.00, Medicare 696.00, disability 31.20, family leave 216.96.
- Plan fed: projected 0; remaining 3,995; e = ceil(3,995 / 12) = 333; `extra_total` 3,996; `balance_after` -1. ny: e = ceil(2,002 / 12) = 167 (IT2104_LINE3); `extra_total` 2,004; `balance_after` -2. nj: optional, no line: `PAY_DIRECTLY_NO_LINE`, `OUT_OF_STATE_EMPLOYER`, `direct_payment` 102, `due_date` 2028-01-18.
- Large extra: E_sum 500; 5,000,000 <= 50 x 400,000: no warning. Penalty-free fed: required 3,596, by_small 3,995 - 999 = 2,996: 2,996. ny: required 1,802, by_small 2,002 - 299 = 1,703: 1,703. nj: by_small 102 - 399 < 0: 0.
- **5b**: the same with the federal latest-paycheck box blank: fed is `MISSING_INPUT` (required, `withheldPerCheck` blank and n = 12 > 0), PW10 `Spouse 1 federal withheld so far and withheld per paycheck are both needed.`, which the page shows as P10 says; `penalty_free.fed` null. ny and nj as above.

**Case 6: already taking out too much.** Single, NJ home, New Jersey job, salary 91,000, every two weeks (N 26, pay 3,500); fed 500.00, nj 160.00.

- Federal: taxable 74,400; Tax Table midpoint 74,425: 5,987 + 22% x 22,400 = 10,915 = `fed_total_tax`. New Jersey: taxable 90,000; Table row midpoint 90,025: 6.37% x 90,025 - 2,126.25 = 3,608.3425, so 3,608 = `nj_total_tax`. Payroll: Social Security 5,642.00, Medicare 1,319.50, UI and WF 197.20, TDI 218.40, FLI 218.40.
- Plan fed: P 1,300,000; projected 13,000; remaining -2,085. x = 2,085, m = 26: 208,500 <= 50,000 x 26, not capped; `step3_add` = floor(2,085 x 26 / 26) = 2,085; applied 2,085; `DECREASE_STEP3`, W4_STEP3, `balance_after` 0 (N6). Page: P15, "about $2,085".
- Plan nj: P 416,000; projected 4,160; remaining -552; `OVER_WITHHELD`, `over_per_check` 21. Penalty-free all 0.
- **6b (capped, by the share choice)**: joint, NJ home, both NJ, both every two weeks (N 26). Spouse 1 salary 52,000 (pay 2,000), fed 20.00, nj 40.00; Spouse 2 salary 104,000 (pay 4,000), fed 800.00, nj 180.00; `extraShareA` 1 (a = 10,000).
  - Federal: taxable 156,000 - 33,200 = 122,800; 22% x 122,800 - 10,917 = 16,099 = `fed_total_tax`. New Jersey: taxable 154,000; Table B 6.37% x 154,000 - 4,042.50 = 5,767.30, so 5,767 = `nj_total_tax`. Payroll: Spouse 1 Social Security 3,224.00, Medicare 754.00, UI and WF 197.20, TDI 124.80, FLI 124.80; Spouse 2 6,448.00, 1,508.00, 197.20, 249.60, 249.60.
  - Plan fed: P = (2,000 + 80,000) x 26 = 2,132,000; projected 21,320; remaining -5,221. w_1 = 10,000, w_2 = 0; d_2 = floor((0 + 10,000) / 20,000) = 0; d_1 = 5,221. Spouse 1: 522,100 > 2,000 x 26 = 52,000, capped: `step3_add` = floor(2,000 x 26 / 100) = 520; applied floor(520 x 26 / 26) = 520. `DECREASE_STEP3_CAPPED`, `balance_after` -4,701; Spouse 2 line NONE, share 0.
  - Plan nj: P = (4,000 + 18,000) x 26 = 572,000; projected 5,720; remaining 47; d_1 = 47, d_2 = 0; e_1 = ceil(47 / 26) = 2; `extra_total` 52; `balance_after` -5. Penalty-free nj: required 4,614 < 5,720: 0.

**Case 7: a year with 27 paydays.** Case 1's person with fed 300.00 and nj 70.00, paid on Fridays every two weeks from January 1, 2027, so 27 paychecks come (18.7) while the plan counts N = 26.

- Plan fed: P 780,000; projected 7,800; remaining 255; e = ceil(255 / 26) = 10; `extra_total` 260; `balance_after` -5. nj: P 182,000; projected 1,820; remaining 960; e = ceil(960 / 26) = 37; `extra_total` 962; `balance_after` -2.
- Penalty-free fed 0 (by_small 255 - 999 < 0; required 7,250 < 7,800). nj: required 2,224 - 1,820 = 404, by_small 2,780 - 1,820 - 399 = 561: 404.
- What 27 paychecks give under the two assumptions (outside both builds, for the page note P8): federal 27 x (300 + 10) = 8,370 against 8,055, a refund of 315 = 5 + 310 (one paycheck's withholding); New Jersey 27 x (70 + 37) = 2,889 against 2,780, a refund of 109 = 2 + 107.

**Case 8: a person with no job.** Joint, NJ home. Spouse 1 NY, salary 130,000, every two weeks (N 26, pay 5,000); fed 500.00, ny 250.00. Spouse 2 `workState` "none": the page shows no boxes and sends no stub.

- New York (IT-203): taxable 130,000 - 16,050 = 113,950. First worksheet: line 3 = 5.30% x 113,950 = 6,039.35; line 4 = 1,146 + 5.30% x 86,050 = 5,706.65; line 5 332.70; line 7 round4(22,350 / 50,000) = 0.4470; 5,706.65 + 332.70 x 0.4470 = 5,855.3669, so 5,855. Income percentage 1.0000. `ny_tax` 5,855.
- New Jersey: taxable 130,000 - 2,000 = 128,000; Table B 5.525% x 128,000 - 2,775 = 4,297. NJ-COJ ratio 1.0000000, limit 4,297, credit 4,297. `nj_total_tax` 0.
- Federal: taxable 96,800; Tax Table midpoint 96,825: 2,560 + 12% x 71,225 = 11,107 = `fed_total_tax`. Payroll: Social Security 8,060.00, Medicare 1,885.00, disability 31.20, family leave 451.81.
- Return `READY` (Spouse 2 has no job, so no PW8). Plan fed: P 1,300,000; projected 13,000; remaining -1,893; E = Spouse 1; 189,300 <= 50,000 x 26, not capped; `step3_add` 1,893; `DECREASE_STEP3`, `balance_after` 0. Spouse 2: checks 0, line NONE.
- Plan ny: P 650,000; projected 6,500; remaining -645; `OVER_WITHHELD`, `over_per_check` 24. nj: optional for Spouse 1, T 0, P 0, applicable: `BALANCED`. Penalty-free all 0.
- Hand-made input with `spouses[1].paystub` {"frequency": "weekly"}: PW1 `Spouse 2 has no job; pay stub entries ignored.`; every number the same.

**Case 9: every paycheck of the year before the new form.** Case 1 with the next-year box 26: m = 0. fed: remaining 1,555, `PAY_DIRECTLY_TOO_LATE`, `TOO_LATE`, `direct_payment` 1,555, `due_date` 2028-01-18. nj: `PAY_DIRECTLY_TOO_LATE`, `direct_payment` 700, `due_date` 2028-01-18. Penalty-free as case 1 (556, 144). The box above 26 (for example 30) gives the same plan and PW5 with v = 26.

**Plain 2027 returns.** No pay stub, no withholding entered. Each row tests one figure of 18.10.

- **R1. Single, NJ home, NJ job, salary 68,625 (federal bracket edge).** Federal taxable 68,625 - 16,600 = 52,025, the first dollar of the 22% bracket; Tax Table row 52,000 to 52,050, midpoint 52,025 = 5,987 exactly; `fed_total_tax` 5,987. New Jersey taxable 67,625; row 67,600 to 67,650, midpoint 67,625: 5.525% x 67,625 - 1,492.50 = 2,243.78125, so 2,244. Payroll: Social Security 4,254.75, Medicare 995.06, UI and WF 197.20, TDI 164.70, FLI 164.70.
- **R2. Joint, NJ home, both NJ, salaries 100,000 and 37,250 (joint standard deduction and bracket edge).** Federal taxable 137,250 - 33,200 = 104,050, the joint 22% edge; worksheet 12% x 104,050 - 512 = 11,974 (the bracket base). New Jersey taxable 135,250; Table B 5.525% x 135,250 - 2,775 = 4,697.5625, so 4,698. Payroll: Spouse 1 Social Security 6,200.00, Medicare 1,450.00, UI and WF 197.20, TDI 240.00, FLI 240.00; Spouse 2 2,309.50, 540.13, 158.31, 89.40, 89.40.
- **R3. Head of household, New York State home, NY job, salary 94,575, children 9 and 14 (child tax credit, head of household edge, Empire State child credit).** Federal taxable 94,575 - 24,925 = 69,650, the head of household 22% edge; Tax Table row 69,650 to 69,700, midpoint 69,675: 7,993 + 22% x 25 = 7,998.50, so 7,999; child tax credit 2 x 2,300 = 4,600; `fed_total_tax` 3,399. New York taxable 94,575 - 11,200 - 2,000 = 81,375; schedule 859 + 5.30% x 60,475 = 4,064.175, so 4,064 (New York AGI below 107,650: no worksheet). Empire State child credit: 2 x 500 = 1,000; AGI 94,000 (rounded down to 1,000) - 75,000 = 19,000 x 1.65% = 313.50, rounded 314; credit 686. `ny_tax` 3,378. Payroll: Social Security 5,863.65, Medicare 1,371.34, disability 31.20, family leave 427.48.
- **R4. Married filing separately, NJ home, Spouse 1 NJ 413,425, Spouse 2 NJ 40,000 (separate edge, SALT threshold, Additional Medicare).**
  - Return A: federal taxable 413,425 - 16,600 = 396,825, the separate 37% edge; worksheet 35% x 396,825 - 32,243.50 = 106,645.25, so 106,645 (37% x 396,825 - 40,180 gives the same). SALT: 5a = 24,145 + 1,047.28 = 25,192; line 6 = 413,425 - 255,025 = 158,400; line 7 47,520; line 8 = 40,804 - 47,520 < 0; line 9 10,000; halved 5,000; itemized 5,000 < 16,600. AMT: 396,825 + 16,600 = 413,425, below the phase-out start 515,950 and the add-back zero point 660,650; 413,425 - 72,350 = 341,075; 28% x 341,075 - 2,525 = 92,976 < 106,645. Additional Medicare: 0.9% x (413,425 - 125,000) = 2,595.825, so 2,596; withheld 0.9% x (413,425 - 200,000) = 1,920.825, so 1,921. `fed_total_tax` 109,241. New Jersey taxable 412,425; Table A 6.37% x 412,425 - 2,126.25 = 24,145.2225, so 24,145. Payroll: Social Security 11,922.60 (wage limit 192,300), Medicare 5,994.66, UI and WF 197.20, TDI 425.04, FLI 425.04.
  - Return B: federal taxable 23,400; Tax Table midpoint 23,425: 1,280 + 12% x 10,625 = 2,555. New Jersey taxable 39,000; row midpoint 39,025: 3.5% x 39,025 - 682.50 = 683.375, so 683. Payroll: Social Security 2,480.00, Medicare 580.00, UI and WF 170.00, TDI 96.00, FLI 96.00.
  - Pair choice: both itemizing gives 110,937 + 2,596 + 4,421 = 117,954 against 109,241 + 2,555 = 111,796: standard on both.
- **R5. Single, NJ home, NJ job, salary 195,000 (Social Security wage limit).** Social Security 6.2% x 192,300 = 11,922.60; Medicare 2,827.50; UI and WF 197.20; TDI 425.04; FLI 425.04. Federal taxable 178,400; worksheet 24% x 178,400 - 7,641 = 35,175. AMT: 178,400 + 16,600 = 195,000 - 93,000 = 102,000 x 26% = 26,520 < 35,175. SALT 5a 11,279 < 16,600. New Jersey taxable 194,000; Table A 6.37% x 194,000 - 2,126.25 = 10,231.55, so 10,232.
- **R6. Joint, NJ home, both NJ, salaries 330,000 and 270,000, `mortgageInterest` 30,000 (SALT cap and threshold, joint).** New Jersey taxable 598,000; Table B 8.97% x 598,000 - 17,042.50 = 36,598.10, so 36,598. SALT: 5a = round(36,598 + 2,094.56) = 38,693; line 6 = 600,000 - 510,050 = 89,950; line 7 26,985; line 8 = 40,804 - 26,985 = 13,819; line 9 = max(13,819, 10,000) = 13,819; 5e 13,819. Itemized 43,819 > 33,200. Taxable 556,181; worksheet 35% x 556,181 - 64,487 = 130,176.35, so 130,176. AGI 600,000 at most 793,650: no itemized limitation. AMT: 556,181 + 13,819 = 570,000 - 144,700 = 425,300; 28% x 425,300 - 5,050 = 114,034 < 130,176. Additional Medicare 0.9% x (600,000 - 250,000) = 3,150; withheld 1,170 + 630 = 1,800. `fed_total_tax` 133,326. Payroll each: Social Security 11,922.60, UI and WF 197.20, TDI 425.04, FLI 425.04; Medicare 4,785.00 and 3,915.00.
- **R7. Joint, New York City home, both NY, salaries 60,000 and 40,000.** Federal taxable 66,800; Tax Table midpoint 66,825: 2,560 + 12% x 41,225 = 7,507. New York taxable 100,000 - 16,050 = 83,950; schedule 1,146 + 5.30% x 56,050 = 4,116.65, so 4,117 (New York AGI below 107,650). New York City schedule 1,545 + 3.819% x 38,950 = 3,032.5005, so 3,033; school credit fixed 125; rate reduction round(37 + 0.00228 x (83,950 - 21,600)) = 179; `nyc_tax` 2,729. Payroll: Spouse 1 Social Security 3,720.00, Medicare 870.00, disability 31.20, family leave 271.20; Spouse 2 2,480.00, 580.00, 31.20, 180.80.

**Invariants on these cases (18.13).** N2: every projection above is the whole-year sum at N. N3: no case with every `checksBeforeChange` below N is too late (cases 1 to 8); case 9 has it equal to N. N4: `checksLeft` = N everywhere, no PW4. N5: cases 1, 3A, 4 and 5 have 0 <= `extra_total` - `remaining` <= people x (N - 1) (5 and 2 of 25; 9 of 11; 14 of 23; 1 and 2 of 11). N6: cases 6 and 8 have `step3_add` = share and `balance_after` 0; case 2 is not covered by N6 (Spouse 2 has m = 23). 16.11 invariant 10: every figure is 0 where `remaining` <= 0 (cases 2 fed and ny, 4 ny, 6, 8).

### 18.15 Rulings on the open questions (2026-12-14)

Every question this section held is ruled; none blocks a build. What stays open is in `docs/roadmap.md`.

| # | Question | Ruling | Where |
|---|---|---|---|
| 1 | Last year's tax in the penalty-free figure | Year Y + 1 values only, as Helper 2. No "last year's tax" route in this step; it stays on the roadmap | 18.8; Next year 16 |
| 2 | Children who change age group next year | Not modelled. The assumption line on the page says so | 18.4, 18.11 P2; Next year 17 |
| 3 | A box for paychecks in the year | No box for a 27th or 53rd paycheck; the Table 3 counts are used | 18.7; Next year 18 |
| 4 | Next year's pay tables | "Each paycheck takes out what the latest one did" is approximate, because employers' tables change in January. The page says to check again after the first January paycheck. Making 2027 a selectable tax year (so the catch-up can re-plan from a 2027 paycheck) is a roadmap item | 18.11 P2; Next year 19 |
| 5 | Federal Step 3 for next year | Step numbers only. Section 16.14's rule for older forms cannot be applied to a 2027 plan without a claim no file supports, so the smallest safe rule applies: Step 4(c) increases are shown, a federal decrease is shown as an amount too much taken out, and the Step 3 route is marked as not shown for Y + 1. The 2027 draft Form W-4 is in the provisional list | 18.9, 18.11 P15, 18.10.10 item 21; Next year 20 |
| 6 | Unpublished due dates | Where `research/34` works a date out from law it is used with status "worked out from law" (`fedLastDueDate` 2028-01-18). New Jersey's 2028-01-18 is final. Where nothing fixes a date it is null and no date is printed (`nyLastDueDate`) | 18.10.7, 18.11 P7; Next year 21 |
| 7 | 2027 in the page's tax-year selector | Not in this step | 18.1, 18.10.11; Next year 22 |

## 19. Employer withholding per paycheck

Pure functions that give the income tax an employer takes out of one regular paycheck, by the method each tax's employer publication states, for tax years 2026 and 2027: federal Pub 15-T Worksheet 1A, New York State, New York City and Yonkers by NYS-50-T Methods 2, 3 and 7, New Jersey by the NJ-WT percentage method. Both builds implement them from this text alone. This section defines the functions, their wage base and their figures; how the W-4 helper uses them (the plan and the page) is a later step and not part of it. No existing output, key or rule changes.

Sources: `research/35` (source ids K1 to K24; the quotes this section relies on are in its sections A and E). "Paycheck n" names the entry "2026-12-15: Paycheck n" in `docs/decisions.md`.

### 19.1 Scope

- Covered: tax years 2026 and 2027; regular wages paid every week, every two weeks, twice a month or every month (N = 52, 26, 24, 12, Pub 15-T Table 3, K1 page 10); a Form W-4 for 2020 or later; IT-2104 and IT-2104.1; NJ-W4.
- Not covered: supplemental pay (bonuses) and its flat-rate methods; daily, quarterly, semiannual and annual pay; a Form W-4 from 2019 or earlier (Worksheet 1A lines 1j to 1l); the optional wage-bracket and dollar-to-dollar tables (Method 1 and the weekly table "for net taxable weekly wages paid up to $600", which an employer "may" use; the exact methods are the ones every employer may use for every wage, K11); the employer options to round wages to the dollar (K1 page 9; K22 page 24 "Wage amounts may be rounded to the nearest dollar"); exempt status on any form; Social Security, Medicare and state payroll contributions (section 7).

### 19.2 Terms and arithmetic

- Every money amount is an integer number of **cents**, 0 or more. Every result is in cents. "Section 16.2 Exact integer arithmetic" applies: integers of any size, no floating point.
- **roundHalfUp(n, d)** for integers n >= 0 and d > 0 is floor((2 x n + d) / (2 x d)): n / d rounded to the nearest integer, a half rounded up. Every rounding in this section is this one, applied exactly where a step says so and nowhere else.
- Rates are integers in a stated unit: federal in whole percent (r = 22 means 22%), New York in ten-thousandths (r = 744 means .0744, as column 4 prints it), New Jersey in thousandths (r = 61 means 6.1%), Yonkers resident 1,675 ten-thousandths (16.75%), Yonkers nonresident 5 thousandths (0.50%).
- **N**: pay periods per year, one of 52, 26, 24, 12. **year**: 2026 or 2027.
- **Percent entries** (IT-2104.1) are integers in hundredths of a percent, 0 to 10,000 (40% is 4,000).
- **Allowances** are whole numbers, 0 or more.
- Inputs are clean: the caller passes values in these ranges (the later step that uses the functions does the cleaning). What a function does outside them is not specified and not tested.
- A table row is chosen by the row's own words: federal and New York "at least column 1 but less than column 2" (K1 page 10 line 2b; K11 and K14 column headings "At least / But less than"); New Jersey "Over / But Not Over" (K23 headings); Yonkers nonresident "at least column 1 and less than column 2" (K13 Method 7 step 1). So the row is the last one whose lower edge is at most the amount (federal, New York, Yonkers nonresident) or below the amount (New Jersey).

### 19.3 Withholding wages per tax (the wage base)

The functions take the paycheck's withholding wages for the tax, w. From a paycheck's gross pay g and that paycheck's pre-tax deductions (cents, 0 or more), named after the existing per-person inputs of section 2: k (`k401`), h (`healthPremiums`), f (`healthFsa`), s (`hsa`), d (`dcfsa.amount`, only on the paycheck of the `dcfsa.spouse` person, as section 4):

| Tax | w | Source |
|---|---|---|
| Federal | max(0, g - k - h - f - s - d) | 401(k): income tax withholding "Generally exempt, but see section 402(g) for limitation" (K6 page 52). Cafeteria plan "If employee chooses a nontaxable benefit, the treatment is the same as if the benefit was provided outside the plan" (K6 page 48); "Accident and health benefits" exempt from income tax withholding, dependent care assistance exempt up to $7,500, cafeteria plan "including an FSA" (K9 pages 4, 6). HSA "made under a salary reduction arrangement in a section 125 cafeteria plan aren't wages and aren't subject to employment taxes or withholding" (K6 page 21) |
| New York State, New York City, Yonkers (resident and nonresident) | the federal w | "Compensation that is considered as wages for federal income tax withholding purposes ... is generally considered wages for purposes of withholding New York State income tax, New York City income tax, Yonkers resident tax surcharge, and Yonkers nonresident earnings tax" (K15 part E); K15's table: 401(k) "No, unless subject to federal income tax withholding", cafeteria plans "No, if the employee chooses a qualified benefit and it is not subject to federal income tax withholding", dependent care "No, unless federal income tax withholding is required" |
| New Jersey | max(0, g - k) | "401(k) contributions up to the federal limit" are not subject; "Amounts an employee takes out of cafeteria plans even if the employee elects to receive benefits rather than cash" are subject (K22 page 6). This is section 4's NJ wages (gross minus 401(k)), the base of the New Jersey return |

- These are the same reductions as section 4's box 1 and NJ wages columns. The 401(k) amount is the one after section 3's clamps (at most the yearly limit), so section 402(g) is respected.
- **Per-paycheck amounts from yearly inputs**: a yearly amount a (cents) spread over N paychecks is roundHalfUp(a, N), the rule section 18.5 uses for pay per paycheck. Which yearly amounts the helper spreads, and over which paychecks, is for the later step.
- Example: biweekly gross 4,000.00 with 401(k) 300.00, health premiums 100.00, health FSA 50.00, HSA 75.00, no dependent care FSA: federal and New York w = 4,000.00 - 300.00 - 100.00 - 50.00 - 75.00 = 3,475.00; New Jersey w = 4,000.00 - 300.00 = 3,700.00. A yearly 401(k) of 7,800.00 at N = 26 is roundHalfUp(780,000, 26) = 30,000 cents = 300.00 per paycheck; a yearly HSA of 1,000.00 is roundHalfUp(100,000, 26) = floor(200,026 / 52) = 3,846 cents = 38.46.

### 19.4 Federal: `fedPaycheck`

`fedPaycheck(year, w, N, status, box, step3, step4a, step4b, step4c, roundToDollar)` returns cents.

- `status` is the Form W-4 Step 1(c) box: "joint" for "Married filing jointly or Qualifying surviving spouse", "single" for "Single or Married filing separately", "hoh" for "Head of household" (K4 page 1; K5 the same). `box` is true when Step 2(c) is checked. `step3`, `step4a`, `step4b`, `step4c`: the amounts on Steps 3, 4(a), 4(b), 4(c), 0 when blank. `roundToDollar` false unless stated.
- Steps, each named after its Worksheet 1A line (K1 page 10, quoted in `research/35` A1; the same lines in K3):

1. Line 1c = w x N. Line 1e = line 1c + `step4a`. Line 1g = 0 when `box`, else `fed.line1g[status]` (19.11.1). Line 1h = `step4b` + line 1g. Line 1i = max(0, line 1e - line 1h) ("If zero or less, enter -0-"). All in cents.
2. Row: in the year's table for `status` (the "Form W-4, Step 2, Checkbox" column when `box`, else "Standard withholding"), the last row whose "at least" amount A (cents) is at most line 1i. Its tentative amount C (cents) and rate r (percent).
3. G = C x 100 + (line 1i - A) x r. G is line 2g in hundredths of a cent; line 2h (line 2g / N) is G / (100 x N) cents, kept exact.
4. X = max(0, G - `step3` x 100) + `step4c` x 100 x N. This is line 4b x N x 10,000 with line 3b = `step3` / N and line 3c = max(0, line 2h - line 3b) ("If zero or less, enter -0-"), all exact.
5. Result = roundHalfUp(X, 100 x N) cents. With `roundToDollar`: roundHalfUp(X, 10,000 x N) x 100 ("You may also round the tax for the pay period to the nearest dollar ... dropping amounts under 50 cents and increasing amounts from 50 to 99 cents to the next dollar", K1 page 9).

Rounding rule (Paycheck 1): Pub 15-T shows no cent rounding for lines 2h, 3b and 3c, so they are kept exact and only the amount to withhold (line 4b) is rounded, once, to the cent. Its only stated rounding is the optional whole-dollar one of step 5 (Open point 1).

### 19.5 New York State: `nysPaycheck`

`nysPaycheck(year, w, N, status, allowances, line3, nyPercent)` returns two amounts in cents: `base` (the table amount) and `total` = `base` + `line3`.

- `status` from the IT-2104 box: "single" for "Single or Head of household" and for "Married, but withhold at higher single rate"; "married" for "Married" (K16; the higher single rate box uses the single tables by its own words, Paycheck 4 and Open point 3). `allowances`: IT-2104 line 1. `line3`: IT-2104 line 3 ("additional withholding per pay period under special agreement with your employer", K16; added after the table, K15 part P: "figure the amount that you would have withheld based on the number of exemptions claimed, then add the additional amount requested to this figure"). `nyPercent`: the IT-2104.1 Part 1 percentage for a nonresident, 10,000 (100%) otherwise.

1. Wages for New York: v = roundHalfUp(w x `nyPercent`, 10,000). IT-2104.1: "You must withhold the applicable amount of New York State ... tax from wages (or from the percentage of wages shown above)" (K19). The cent rounding of the product is not stated (Open point 4).
2. Net wages: net = v - (B + `allowances` x C), with B the Table B deduction for `status` and N and C the Table C value of one exemption for N (19.11.2). For 10 or fewer exemptions the publication reads the sum from Table A, "If there are more than 10 exemptions, multiply the number by the exemption amount in Table C above and add it to the deduction amount from Table B" (K11 Method 2 step 1); Table A equals B + n x C in every cell for n = 0 to 10 (checked cell by cell in K11, 2026-12-15), so one formula serves every count.
3. If net <= 0: `base` = 0 (line 1 starts at 0; nothing is taxed).
4. **Method 3** when net >= S (the "Method 3 from" amount of 19.11.3 for `status` and N, the lower edge of the table's last line, which reads "Use Method 3 Top Income Tax Rates Method") or when net x N >= T (`nys.method3Threshold`: 107,755,000 cents single, 215,535,000 married; "If the annualized amount of net wages is at least $1,077,550 [$2,155,350 married], then you must use Method 3", K11). Then:
   - A = max(net x N, T) ("If this annualized amount is less than the minimum amount on line 1, use the line 1 minimum as annualized net wages", K11 Method 3 step 1; this happens only when the first condition alone holds).
   - r = the Method 3 rate of the last line whose "at least" amount is at most A (19.11.3).
   - `base` = roundHalfUp(A x r, 10,000 x N) ("Multiply the amount of annualized net wages from Step 1 by the decimal in Column 3", "Divide the amount from Step 3 by the number of pay periods in the year", K11 Method 3 steps 3, 4).
5. **Method 2** otherwise: the last line of the table for `year`, `status` and N whose column 1 (cents) is at most net; its column 4 rate r and column 5 amount E (cents). `base` = E + roundHalfUp((net - column 1) x r, 10,000) (K11 Method 2 steps 2 to 5; column 3 equals column 1 on every line).

Why both Method 3 conditions (Paycheck 2): the table line and the annualized note disagree by a few dollars of net wages, in both directions (biweekly single: the table sends 41,444 to Method 3, while 41,444 x 26 = 1,077,544 is below 1,077,550; semimonthly single: 44,898 x 24 = 1,077,552, so net wages from 44,897.92 to 44,897.99 are at least 1,077,550 annualized but still on line 10). Both are instructions to use Method 3, and Method 3's "line 1 minimum" exists exactly for the first case. Neither text says to stay on Method 2 when the other condition holds.

Cent rounding (Paycheck 3): step 5 rounds the product of step 4 to the nearest cent, half up. No New York publication states a cent rule. Every example in K11 (eight), K12 (eight, including $2,250 x 0.0425 = $95.625 shown as $95.63, a half rounded up) and K13 Method 7 ($275 x 0.0050 = $1.375 shown as $1.38) rounds this way. Two 2026 State examples (K14) and two 2027 Yonkers examples (K13) print other cents; they are listed in 19.13 with their arithmetic. Method 3 has no example; the same rounding is applied to its result (Open point 2).

### 19.6 New York City: `nycPaycheck`

`nycPaycheck(year, w, N, status, allowances, line4)` returns `base` and `total` = `base` + `line4`.

- `status` as 19.5; `allowances`: IT-2104 line 2 (city allowances, K16); `line4`: IT-2104 line 4.
- Steps 2, 3 and 5 of 19.5 with the New York City Table B (19.11.2), the same Table C, and the New York City Method 2 table (19.11.4). No allocation step: city withholding applies to residents ("All wages paid to a New York City resident are also subject to New York City income tax withholding", section 16.5). No Method 3: the city tables have no such line; the last line has no upper edge (K12).

### 19.7 Yonkers resident: `yonkersResidentPaycheck`

`yonkersResidentPaycheck(year, w, N, status, allowances, line5)` returns `stateBase`, `base` and `total` = `base` + `line5`.

1. `stateBase` = the `base` of `nysPaycheck(year, w, N, status, allowances, 0, 10,000)`: Method 2 or 3 as 19.5, with IT-2104 line 1 ("Total number of allowances you are claiming for New York State and Yonkers", K16) and never line 3.
2. `base` = roundHalfUp(`stateBase` x 1,675, 10,000). K13 Method 2 step 5: "add the result from Step 4 to the amount in Column 5. Multiply the result by 16.75% (0.1675)"; Method 3 step 4: "Divide the amount from Step 3 by the number of pay periods in the year. Multiply the result by 16.75% (0.1675)"; K15 part H: "multiplying the New York State withholding amount by 16.75% (0.1675)". K13's examples multiply the state amount already rounded to the cent ("$7.80 x .1675 = $1.31").
3. `line5`: IT-2104 line 5 "Yonkers amount", added last. The state line 3 never enters (section 16.5, Helper 14).

### 19.8 Yonkers nonresident: `yonkersNonresidentPaycheck`

`yonkersNonresidentPaycheck(w, N, yonkersPercent)` returns cents. The same for 2026 and 2027 ("The Yonkers nonresident earnings tax rate has not changed", K13; K14 the same rows).

1. Wages in Yonkers: v = roundHalfUp(w x `yonkersPercent`, 10,000), with `yonkersPercent` the IT-2104.1 Part 3 percentage ("I estimate that % of my services during the year will be performed within Yonkers", K19), 10,000 when all work is in Yonkers.
2. Line: the last line of the 19.11.5 table for N whose column 1 (cents) is at most v. Line 1: result 0 ("If the wages are found on line 1, there is no withholding").
3. Otherwise result = roundHalfUp((v - E) x 5, 1,000), E the line's exemption amount in cents ("Subtract the column 3 exemption amount ... Multiply the result of Step 2 by 0.50% (0.0050)", K13 Method 7). Method 7 is the exact calculation method; Method 8 (annualized) is another allowed method and may differ by a cent or more near the edges (Open point 5).

### 19.9 New Jersey: `njPaycheck`

`njPaycheck(w, N, rate, allowances, line5)` returns `base` and `total` = `base` + `line5`. The same for 2026 and 2027 (19.11.6 status).

- `rate`: one of "A" to "E". From the NJ-W4: "Withhold at Rate A If Box 1 or 3 on Line 2 (Filing Status) is checked / Withhold at Rate B If Box 2, 4 or 5 is checked and Line 3 is blank / Withhold at Rate Selected If employee completes Line 3" (K22 page 24). `allowances`: NJ-W4 line 4. `line5`: NJ-W4 line 5 "Additional amount you want deducted from each pay" (K21; K22 page 10 "Any additional amount listed on line 5").

1. x = w - `allowances` x V, V the allowance value for N (19.11.6) ("Multiply the proper withholding allowance ... by the number of exemptions claimed ... Subtract this amount from the wages for the period to determine wages subject to withholding", K22 page 24).
2. If x <= 0: `base` = 0.
3. Otherwise the last row of the rate table for `rate` and N whose "Over" amount O (cents) is below x; its base amount E (cents) and rate r (thousandths). `base` = E + roundHalfUp((x - O) x r, 1,000) (K23: "The amount of income tax to be withheld is: [E] + [r]% Of Excess Over [O]").

Cent rounding (Paycheck 3): K22 does not state one. Its six worked examples (K22 page 25, printed as an image, read 2026-12-15) round each product to the nearest cent ($280.80 x 1.5% = 4.212 shown as $4.21; $381.40 x 2.7% = 10.2978 shown as $10.30); they use an older table edition (a third line of $11.54 + 3.9% over $673 and $15.28 + 6.1% over $769, where K23 prints $15.29) and contain no half cent.

### 19.10 New Jersey resident at a New York employer: `njAtNewYorkEmployer`

`njAtNewYorkEmployer(njBase, nysBase, nysTotal)` returns cents: the New Jersey tax a New York employer takes out for a New Jersey resident who works only in New York, given the `base` of `njPaycheck` (line 5 left out) and the `base` and `total` of `nysPaycheck` for the same paycheck.

1. When `nysBase` >= `njBase`: 0. K22 page 8: "You are not obligated to withhold New Jersey Income Tax if a New Jersey resident meets all three of the following: Employed totally outside New Jersey; Subject to the withholding tax of that state; and The withholdings required by that state equal or exceed the withholdings required for New Jersey." "Required" is read as the table amount before any IT-2104 line 3 agreement.
2. Otherwise: max(0, `njBase` - `nysTotal`). K22 page 8: "If ... the other state's withholding tax rate is lower than New Jersey's, you must withhold New Jersey taxes in addition to the other state to offset the employee's resident income tax liability"; K22 page 10: "the amount of New Jersey Income Tax you withhold should be reduced by the amount of Income Tax you withhold for other states" (what the employer actually withholds, line 3 included).

Only New York State tax is subtracted: New York City tax does not apply to a nonresident and the Yonkers nonresident earnings tax is a city tax, not tax "for other states" (Open point 7). No NJ-W4 line 5 at a New York employer (research 31 2.1; section 16.5). Whether a New York-only employer follows K22 at all is Open point 6: K22 is written to employers that withhold New Jersey tax, and no New York source says a New York employer must. Where the function applies: under the 2027 tables, at 0 allowances, Rate A against the New York single tables, New Jersey's amount is higher at pay of about $5,000 to $12,000 a year, $205,000 to $225,000 and $622,000 and up (biweekly, tested in $500 steps) (`research/35` B5.4); elsewhere the result is 0.

### 19.11 Parameters

Group `PARAMS[year].paycheck` in both builds (hard rule 4: every year difference is a value here). Each value carries its source id in a comment. Status words as section 18.10: **final** (a publication for that year), **carried over from 2026, not published** (no edition for 2027; the 2026 value is used).

| Group | 2026 | 2027 | 2027 status |
|---|---|---|---|
| `fed.line1g` (joint; single and hoh) | 1,290,000; 860,000 cents ($12,900; $8,600, K3 page 10) | the same (K1 page 10) | final (K1 is the 2027 edition at the final path, still carrying IRS proof marks; every number equals the draft K2) |
| `fed.tables` | 19.11.1 (K3 page 12) | 19.11.1 (K1 page 12) | final |
| `nys.tableB`, `nys.tableC`, `nyc.tableB`, `nyc.tableC` | 19.11.2 (K14) | 19.11.2 (K11, K12) | final; identical to 2026 |
| `nys.method2`, `nys.method3Start` | 19.11.3 (K14) | 19.11.3 (K11) | final |
| `nys.method3Threshold`, `nys.method3Rates` | single 1,077,550, married 2,155,350; .1045 from the threshold, .1110 from 5,000,000, .1170 from 25,000,000 (K14 page 22) | the same (K11) | final |
| `nyc.method2` | 19.11.4 (K14) | 19.11.4 (K12) | final; identical to 2026 |
| `yonkers.residentRate` | .1675 (K14) | .1675 (K13) | final |
| `yonkers.nonresidentRate`, `yonkers.nonresidentLines` | .0050; 19.11.5 (K14) | the same (K13) | final |
| `nj.allowance`, `nj.rates` | 19.11.6 (K22 page 24; K23) | the same | carried over from 2026, not published: the tables in force are "Applicable to Wages, Salaries, and Commissions Paid on and after October 1, 2020" (K23) and no 2027 edition exists (`research/35` A3). When the later step shows a result built on them, `provisionalItems` (18.10.10) needs an item for it |

Amounts in the tables below are in dollars as the publications print them; the builds store cents.

#### 19.11.1 Federal annual tables (Worksheet 1A, "at least: tentative amount + rate")

| Year | Step 1(c) status | Column | Rows | Source |
|---|---|---|---|---|
| 2026 | Married filing jointly | standard | 0: 0 + 0%; 19,300: 0 + 10%; 44,100: 2,480 + 12%; 120,100: 11,600 + 22%; 230,700: 35,932 + 24%; 422,850: 82,048 + 32%; 531,750: 116,896 + 35%; 788,000: 206,583.50 + 37% | K3 page 12 |
| 2026 | Married filing jointly | Step 2 box checked | 0: 0 + 0%; 16,100: 0 + 10%; 28,500: 1,240 + 12%; 66,500: 5,800 + 22%; 121,800: 17,966 + 24%; 217,875: 41,024 + 32%; 272,325: 58,448 + 35%; 400,450: 103,291.75 + 37% | K3 page 12 |
| 2026 | Single or married filing separately | standard | 0: 0 + 0%; 7,500: 0 + 10%; 19,900: 1,240 + 12%; 57,900: 5,800 + 22%; 113,200: 17,966 + 24%; 209,275: 41,024 + 32%; 263,725: 58,448 + 35%; 648,100: 192,979.25 + 37% | K3 page 12 |
| 2026 | Single or married filing separately | Step 2 box checked | 0: 0 + 0%; 8,050: 0 + 10%; 14,250: 620 + 12%; 33,250: 2,900 + 22%; 60,900: 8,983 + 24%; 108,938: 20,512 + 32%; 136,163: 29,224 + 35%; 328,350: 96,489.63 + 37% | K3 page 12 |
| 2026 | Head of household | standard | 0: 0 + 0%; 15,550: 0 + 10%; 33,250: 1,770 + 12%; 83,000: 7,740 + 22%; 121,250: 16,155 + 24%; 217,300: 39,207 + 32%; 271,750: 56,631 + 35%; 656,150: 191,171 + 37% | K3 page 12 |
| 2026 | Head of household | Step 2 box checked | 0: 0 + 0%; 12,075: 0 + 10%; 20,925: 885 + 12%; 45,800: 3,870 + 22%; 64,925: 8,077.50 + 24%; 112,950: 19,603.50 + 32%; 140,175: 28,315.50 + 35%; 332,375: 95,585.50 + 37% | K3 page 12 |
| 2027 | Married filing jointly | standard | 0: 0 + 0%; 20,300: 0 + 10%; 45,900: 2,560 + 12%; 124,350: 11,974 + 22%; 238,550: 37,098 + 24%; 436,950: 84,714 + 32%; 549,400: 120,698 + 35%; 813,950: 213,290.50 + 37% | K1 page 12 |
| 2027 | Married filing jointly | Step 2 box checked | 0: 0 + 0%; 16,600: 0 + 10%; 29,400: 1,280 + 12%; 68,625: 5,987 + 22%; 125,725: 18,549 + 24%; 224,925: 42,357 + 32%; 281,150: 60,349 + 35%; 413,425: 106,645.25 + 37% | K1 page 12 |
| 2027 | Single or married filing separately | standard | 0: 0 + 0%; 8,000: 0 + 10%; 20,800: 1,280 + 12%; 60,025: 5,987 + 22%; 117,125: 18,549 + 24%; 216,325: 42,357 + 32%; 272,550: 60,349 + 35%; 669,375: 199,237.75 + 37% | K1 page 12 |
| 2027 | Single or married filing separately | Step 2 box checked | 0: 0 + 0%; 8,300: 0 + 10%; 14,700: 640 + 12%; 34,313: 2,993.50 + 22%; 62,863: 9,274.50 + 24%; 112,463: 21,178.50 + 32%; 140,575: 30,174.50 + 35%; 338,988: 99,618.88 + 37% | K1 page 12 |
| 2027 | Head of household | standard | 0: 0 + 0%; 16,325: 0 + 10%; 34,575: 1,825 + 12%; 85,975: 7,993 + 22%; 125,425: 16,672 + 24%; 224,625: 40,480 + 32%; 280,875: 58,480 + 35%; 677,675: 197,360 + 37% | K1 page 12 |
| 2027 | Head of household | Step 2 box checked | 0: 0 + 0%; 12,463: 0 + 10%; 21,588: 912.50 + 12%; 47,288: 3,996.50 + 22%; 67,013: 8,336 + 24%; 116,613: 20,240 + 32%; 144,738: 29,240 + 35%; 343,138: 98,680 + 37% | K1 page 12 |

#### 19.11.2 New York deductions and exemptions (Tables B and C)

Per pay period, single / married. The same in 2026 (K14) and 2027 (K11, K12).

| N | State Table B | City Table B | Table C, one exemption (state and city) |
|---|---|---|---|
| 52 | 142.30 / 152.90 | 96.15 / 105.75 | 19.25 |
| 26 | 284.60 / 305.80 | 192.30 / 211.50 | 38.50 |
| 24 | 308.35 / 331.25 | 208.35 / 229.15 | 41.65 |
| 12 | 616.70 / 662.50 | 416.70 / 458.30 | 83.30 |

#### 19.11.3 New York State Method 2 tables ("column 1: column 4, column 5"; then the Method 3 start)

Column 3 equals column 1 on every line and column 2 is the next line's column 1; the last line's column 2 is the Method 3 start. 2026 from K14 (pages 17 and 19), 2027 from K11. The line edges are the same in both years; columns 4 and 5 differ.

| Year | Status | Pay period | Lines |
|---|---|---|---|
| 2026 | single | weekly | 0: 0.0390, 0.00; 163: 0.0440, 6.38; 225: 0.0515, 9.08; 267: 0.0540, 11.27; 1,551: 0.0590, 80.58; 1,862: 0.0703, 98.90; 2,070: 0.0753, 113.58; 3,032: 0.0640, 186.02; 4,142: 0.1144, 257.10; 5,104: 0.0735, 367.13; Method 3 from 20,722 |
| 2026 | single | biweekly | 0: 0.0390, 0.00; 327: 0.0440, 12.77; 450: 0.0515, 18.15; 535: 0.0540, 22.54; 3,102: 0.0590, 161.15; 3,723: 0.0703, 197.81; 4,140: 0.0753, 227.15; 6,063: 0.0640, 372.04; 8,285: 0.1144, 514.19; 10,208: 0.0735, 734.27; Method 3 from 41,444 |
| 2026 | single | semimonthly | 0: 0.0390, 0.00; 354: 0.0440, 13.83; 488: 0.0515, 19.67; 579: 0.0540, 24.42; 3,360: 0.0590, 174.58; 4,033: 0.0703, 214.29; 4,485: 0.0753, 246.08; 6,569: 0.0640, 403.04; 8,975: 0.1144, 557.04; 11,058: 0.0735, 795.46; Method 3 from 44,898 |
| 2026 | single | monthly | 0: 0.0390, 0.00; 708: 0.0440, 27.67; 975: 0.0515, 39.33; 1,158: 0.0540, 48.83; 6,721: 0.0590, 349.17; 8,067: 0.0703, 428.58; 8,971: 0.0753, 492.17; 13,138: 0.0640, 806.08; 17,950: 0.1144, 1,114.08; 22,117: 0.0735, 1,590.92; Method 3 from 89,796 |
| 2026 | married | weekly | 0: 0.0390, 0.00; 163: 0.0440, 6.38; 225: 0.0515, 9.08; 267: 0.0540, 11.27; 1,551: 0.0590, 80.58; 1,862: 0.0657, 98.90; 2,070: 0.0707, 112.60; 3,032: 0.0801, 180.54; 4,068: 0.0640, 263.62; 6,215: 0.1349, 401.04; 7,177: 0.0735, 530.77; 20,722: 0.0765, 1,526.33; Method 3 from 41,449 |
| 2026 | married | biweekly | 0: 0.0390, 0.00; 327: 0.0440, 12.77; 450: 0.0515, 18.15; 535: 0.0540, 22.54; 3,102: 0.0590, 161.15; 3,723: 0.0657, 197.81; 4,140: 0.0707, 225.19; 6,063: 0.0801, 361.08; 8,137: 0.0640, 527.23; 12,431: 0.1349, 802.08; 14,354: 0.0735, 1,061.54; 41,444: 0.0765, 3,052.65; Method 3 from 82,898 |
| 2026 | married | semimonthly | 0: 0.0390, 0.00; 354: 0.0440, 13.83; 488: 0.0515, 19.67; 579: 0.0540, 24.42; 3,360: 0.0590, 174.58; 4,033: 0.0657, 214.29; 4,485: 0.0707, 243.96; 6,569: 0.0801, 391.17; 8,815: 0.0640, 571.17; 13,467: 0.1349, 868.92; 15,550: 0.0735, 1,150.00; 44,898: 0.0765, 3,307.04; Method 3 from 89,806 |
| 2026 | married | monthly | 0: 0.0390, 0.00; 708: 0.0440, 27.67; 975: 0.0515, 39.33; 1,158: 0.0540, 48.83; 6,721: 0.0590, 349.17; 8,067: 0.0657, 428.58; 8,971: 0.0707, 487.92; 13,138: 0.0801, 782.33; 17,629: 0.0640, 1,142.33; 26,933: 0.1349, 1,737.83; 31,100: 0.0735, 2,300.00; 89,796: 0.0765, 6,614.08; Method 3 from 179,613 |
| 2027 | single | weekly | 0: 0.0380, 0.00; 163: 0.0430, 6.21; 225: 0.0505, 8.87; 267: 0.0530, 11.00; 1,551: 0.0580, 79.02; 1,862: 0.0694, 97.04; 2,070: 0.0744, 111.52; 3,032: 0.0630, 183.02; 4,142: 0.1187, 252.98; 5,104: 0.0735, 367.13; Method 3 from 20,722 |
| 2027 | single | biweekly | 0: 0.0380, 0.00; 327: 0.0430, 12.42; 450: 0.0505, 17.73; 535: 0.0530, 22.00; 3,102: 0.0580, 158.04; 3,723: 0.0694, 194.08; 4,140: 0.0744, 223.04; 6,063: 0.0630, 366.04; 8,285: 0.1187, 505.96; 10,208: 0.0735, 734.27; Method 3 from 41,444 |
| 2027 | single | semimonthly | 0: 0.0380, 0.00; 354: 0.0430, 13.46; 488: 0.0505, 19.21; 579: 0.0530, 23.83; 3,360: 0.0580, 171.21; 4,033: 0.0694, 210.25; 4,485: 0.0744, 241.63; 6,569: 0.0630, 396.54; 8,975: 0.1187, 548.13; 11,058: 0.0735, 795.46; Method 3 from 44,898 |
| 2027 | single | monthly | 0: 0.0380, 0.00; 708: 0.0430, 26.92; 975: 0.0505, 38.42; 1,158: 0.0530, 47.67; 6,721: 0.0580, 342.42; 8,067: 0.0694, 420.50; 8,971: 0.0744, 483.25; 13,138: 0.0630, 793.08; 17,950: 0.1187, 1,096.25; 22,117: 0.0735, 1,590.92; Method 3 from 89,796 |
| 2027 | married | weekly | 0: 0.0380, 0.00; 163: 0.0430, 6.21; 225: 0.0505, 8.87; 267: 0.0530, 11.00; 1,551: 0.0580, 79.02; 1,862: 0.0647, 97.04; 2,070: 0.0697, 110.54; 3,032: 0.0792, 177.52; 4,068: 0.0630, 259.56; 6,215: 0.1414, 394.83; 7,177: 0.0735, 530.75; 20,722: 0.0765, 1,526.33; Method 3 from 41,449 |
| 2027 | married | biweekly | 0: 0.0380, 0.00; 327: 0.0430, 12.42; 450: 0.0505, 17.73; 535: 0.0530, 22.00; 3,102: 0.0580, 158.04; 3,723: 0.0647, 194.08; 4,140: 0.0697, 221.08; 6,063: 0.0792, 355.04; 8,137: 0.0630, 519.12; 12,431: 0.1414, 789.65; 14,354: 0.0735, 1,061.50; 41,444: 0.0765, 3,052.65; Method 3 from 82,898 |
| 2027 | married | semimonthly | 0: 0.0380, 0.00; 354: 0.0430, 13.46; 488: 0.0505, 19.21; 579: 0.0530, 23.83; 3,360: 0.0580, 171.21; 4,033: 0.0647, 210.25; 4,485: 0.0697, 239.50; 6,569: 0.0792, 384.63; 8,815: 0.0630, 562.38; 13,467: 0.1414, 855.46; 15,550: 0.0735, 1,149.96; 44,898: 0.0765, 3,307.04; Method 3 from 89,806 |
| 2027 | married | monthly | 0: 0.0380, 0.00; 708: 0.0430, 26.92; 975: 0.0505, 38.42; 1,158: 0.0530, 47.67; 6,721: 0.0580, 342.42; 8,067: 0.0647, 420.50; 8,971: 0.0697, 479.00; 13,138: 0.0792, 769.25; 17,629: 0.0630, 1,124.75; 26,933: 0.1414, 1,710.92; 31,100: 0.0735, 2,299.92; 89,796: 0.0765, 6,614.08; Method 3 from 179,613 |

#### 19.11.4 New York City Method 2 tables

The same for 2026 (K14) and 2027 (K12), and the same for single and married (only Table B differs). The last line has no upper edge.

| Pay period | Lines ("column 1: column 4, column 5") |
|---|---|
| weekly | 0: 0.0205, 0.00; 154: 0.0280, 3.15; 167: 0.0325, 3.54; 288: 0.0395, 7.46; 481: 0.0415, 15.06; 1,154: 0.0425, 43.00 |
| biweekly | 0: 0.0205, 0.00; 308: 0.0280, 6.31; 334: 0.0325, 7.08; 577: 0.0395, 14.92; 962: 0.0415, 30.12; 2,308: 0.0425, 86.00 |
| semimonthly | 0: 0.0205, 0.00; 333: 0.0280, 6.83; 362: 0.0325, 7.67; 625: 0.0395, 16.17; 1,042: 0.0415, 32.63; 2,500: 0.0425, 93.17 |
| monthly | 0: 0.0205, 0.00; 667: 0.0280, 13.67; 725: 0.0325, 15.33; 1,250: 0.0395, 32.33; 2,083: 0.0415, 65.25; 5,000: 0.0425, 186.33 |

#### 19.11.5 Yonkers nonresident, Method 7 ("at least: exemption amount")

The same for 2026 (K14) and 2027 (K13).

| Pay period | Lines |
|---|---|
| weekly | 0: no tax; 77: 58; 192: 38; 385: 19; 577: 0 |
| biweekly | 0: no tax; 154: 115; 385: 77; 769: 38; 1,154: 0 |
| semimonthly | 0: no tax; 167: 125; 417: 83; 833: 42; 1,250: 0 |
| monthly | 0: no tax; 333: 250; 833: 167; 1,667: 83; 2,500: 0 |

#### 19.11.6 New Jersey (K22 page 24; K23)

Allowance value per pay period: weekly 19.20, biweekly 38.40, semimonthly 41.60, monthly 83.30. Rate tables, "Over: base amount + rate of the excess over":

| Rate | Pay period | Rows |
|---|---|---|
| A | weekly | 0: 0.00 + 1.5%; 385: 5.77 + 2%; 673: 11.54 + 3.9%; 769: 15.29 + 6.1%; 1,442: 56.35 + 7%; 9,615: 628.46 + 9.9%; 19,231: 1,580.38 + 11.8% |
| A | biweekly | 0: 0.00 + 1.5%; 769: 12.00 + 2%; 1,346: 23.00 + 3.9%; 1,538: 31.00 + 6.1%; 2,885: 113.00 + 7%; 19,231: 1,257.00 + 9.9%; 38,462: 3,161.00 + 11.8% |
| A | semimonthly | 0: 0.00 + 1.5%; 833: 13.00 + 2%; 1,458: 25.00 + 3.9%; 1,667: 33.00 + 6.1%; 3,125: 122.00 + 7%; 20,833: 1,362.00 + 9.9%; 41,667: 3,424.00 + 11.8% |
| A | monthly | 0: 0.00 + 1.5%; 1,667: 25.00 + 2%; 2,917: 50.00 + 3.9%; 3,333: 66.00 + 6.1%; 6,250: 244.00 + 7%; 41,667: 2,723.00 + 9.9%; 83,333: 6,848.00 + 11.8% |
| B | weekly | 0: 0.00 + 1.5%; 385: 5.77 + 2%; 962: 17.31 + 2.7%; 1,346: 27.69 + 3.9%; 1,538: 35.19 + 6.1%; 2,885: 117.31 + 7%; 9,615: 588.46 + 9.9%; 19,231: 1,540.38 + 11.8% |
| B | biweekly | 0: 0.00 + 1.5%; 769: 12.00 + 2%; 1,923: 35.00 + 2.7%; 2,692: 55.00 + 3.9%; 3,077: 70.00 + 6.1%; 5,769: 235.00 + 7%; 19,231: 1,177.00 + 9.9%; 38,462: 3,081.00 + 11.8% |
| B | semimonthly | 0: 0.00 + 1.5%; 833: 12.50 + 2%; 2,083: 37.50 + 2.7%; 2,917: 59.99 + 3.9%; 3,333: 76.25 + 6.1%; 6,250: 254.19 + 7%; 20,833: 1,275.00 + 9.9%; 41,667: 3,338.00 + 11.8% |
| B | monthly | 0: 0.00 + 1.5%; 1,667: 25.00 + 2%; 4,167: 75.00 + 2.7%; 5,833: 120.00 + 3.9%; 6,667: 153.00 + 6.1%; 12,500: 508.00 + 7%; 41,667: 2,550.00 + 9.9%; 83,333: 6,675.00 + 11.8% |
| C | weekly | 0: 0.00 + 1.5%; 385: 5.77 + 2.3%; 769: 14.62 + 2.8%; 962: 20.00 + 3.5%; 1,154: 26.73 + 5.6%; 2,885: 123.65 + 6.6%; 9,615: 567.88 + 9.9%; 19,231: 1,519.81 + 11.8% |
| C | biweekly | 0: 0.00 + 1.5%; 769: 11.54 + 2.3%; 1,538: 29.23 + 2.8%; 1,923: 40.00 + 3.5%; 2,308: 53.46 + 5.6%; 5,769: 247.31 + 6.6%; 19,231: 1,135.77 + 9.9%; 38,462: 3,039.62 + 11.8% |
| C | semimonthly | 0: 0.00 + 1.5%; 833: 12.50 + 2.3%; 1,667: 31.67 + 2.8%; 2,083: 43.33 + 3.5%; 2,500: 57.92 + 5.6%; 6,250: 267.92 + 6.6%; 20,833: 1,230.42 + 9.9%; 41,667: 3,292.92 + 11.8% |
| C | monthly | 0: 0.00 + 1.5%; 1,667: 25.00 + 2.3%; 3,333: 63.33 + 2.8%; 4,167: 86.67 + 3.5%; 5,000: 115.83 + 5.6%; 12,500: 535.85 + 6.6%; 41,667: 2,460.83 + 9.9%; 83,333: 6,585.83 + 11.8% |
| D | weekly | 0: 0.00 + 1.5%; 385: 5.77 + 2.7%; 769: 16.15 + 3.4%; 962: 22.69 + 4.3%; 1,154: 30.96 + 5.6%; 2,885: 127.88 + 6.5%; 9,615: 565.38 + 9.9%; 19,231: 1,517.31 + 11.8% |
| D | biweekly | 0: 0.00 + 1.5%; 769: 11.54 + 2.7%; 1,538: 32.31 + 3.4%; 1,923: 45.38 + 4.3%; 2,308: 61.92 + 5.6%; 5,769: 255.77 + 6.5%; 19,231: 1,130.77 + 9.9%; 38,462: 3,034.62 + 11.8% |
| D | semimonthly | 0: 0.00 + 1.5%; 833: 12.50 + 2.7%; 1,667: 35.00 + 3.4%; 2,083: 49.17 + 4.3%; 2,500: 67.08 + 5.6%; 6,250: 277.08 + 6.5%; 20,833: 1,225.00 + 9.9%; 41,667: 3,287.50 + 11.8% |
| D | monthly | 0: 0.00 + 1.5%; 1,667: 25.00 + 2.7%; 3,333: 70.00 + 3.4%; 4,167: 98.33 + 4.3%; 5,000: 134.17 + 5.6%; 12,500: 554.17 + 6.5%; 41,667: 2,450.00 + 9.9%; 83,333: 6,575.00 + 11.8% |
| E | weekly | 0: 0.00 + 1.5%; 385: 5.77 + 2%; 673: 11.54 + 5.8%; 1,923: 84.04 + 6.5%; 9,615: 584.04 + 9.9%; 19,231: 1,535.96 + 11.8% |
| E | biweekly | 0: 0.00 + 1.5%; 769: 12.00 + 2%; 1,346: 23.00 + 5.8%; 3,846: 168.00 + 6.5%; 19,231: 1,168.00 + 9.9%; 38,462: 3,072.00 + 11.8% |
| E | semimonthly | 0: 0.00 + 1.5%; 833: 13.00 + 2%; 1,458: 25.00 + 5.8%; 4,167: 182.00 + 6.5%; 20,833: 1,265.00 + 9.9%; 41,667: 3,328.00 + 11.8% |
| E | monthly | 0: 0.00 + 1.5%; 1,667: 25.00 + 2%; 2,917: 50.00 + 5.8%; 8,333: 364.00 + 6.5%; 41,667: 2,531.00 + 9.9%; 83,333: 6,656.00 + 11.8% |

### 19.12 Worked cases

Every case was computed twice on 2026-12-15 by two separate scripts: one in the integer form of this section (cents, roundHalfUp), one in decimal dollars with each rounding done by "quantize to the cent, half up"; both agree to the cent on every case. Where a publication prints the same case, its figure is named. A third check is shown per tax: the annual table (or Method 8) applied to the yearly amount, divided by N; it differs only by the per-period tables' own rounding.

#### 19.12.1 Federal

- **F1. 2027, single, standard, biweekly, w 2,307.69, Steps 3 and 4 blank.** 1c = 2,307.69 x 26 = 59,999.94; 1e = 59,999.94; 1g = 8,600; 1h = 8,600; 1i = 51,399.94. Row 20,800: 1,280 + 12%. 2e = 30,599.94; 2f = 3,671.9928; 2g = 4,951.9928; 2h = 4,951.9928 / 26 = 190.4612...; 3c = 190.4612...; 4b = 190.46. Integer form: G = 128,000 x 100 + (5,139,994 - 2,080,000) x 12 = 49,519,928; X = 49,519,928; roundHalfUp(49,519,928, 2,600) = floor(99,042,456 / 5,200) = 19,046: **190.46**. Check: 190.46 x 26 = 4,951.96 against 4,951.99 (`research/35` B1.5 example 1 gives 190.46).
- **F2. 2027, joint, standard, twice a month, w 5,000.00, Step 3 4,600, Step 4(c) 50.** 1c = 120,000; 1g = 12,900; 1i = 107,100. Row 45,900: 2,560 + 12%. 2g = 2,560 + 61,200 x 12% = 9,904; 2h = 412.6667; 3b = 4,600 / 24 = 191.6667; 3c = 221.00; 4b = 221.00 + 50 = **271.00**. Integer form: G = 99,040,000; X = 99,040,000 - 46,000,000 + 5,000 x 100 x 24 = 65,040,000; roundHalfUp(65,040,000, 2,400) = 27,100. Check: (9,904 - 4,600) / 24 + 50 = 271.00 (`research/35` B1.5 example 2: 271.00).
- **F3. 2027, joint, Step 2 box, monthly, w 15,000.00, Step 4(b) 10,000.** 1c = 180,000; 1g = 0; 1h = 10,000; 1i = 170,000. Checkbox row 125,725: 18,549 + 24%. 2g = 18,549 + 44,275 x 24% = 29,175; 2h = **2,431.25**. Integer form: X = 291,750,000; roundHalfUp(291,750,000, 1,200) = 243,125 (`research/35` B1.5 example 3: 2,431.25).
- **F4. 2026, head of household, standard, weekly, w 300.00 (low pay).** 1c = 15,600; 1g = 8,600; 1i = 7,000, below 15,550: row 0: 0 + 0%. 2g = 0; **0.00**.
- **F5. 2026, head of household, Step 2 box, weekly, w 1,000.00, Step 4(a) 2,000.** 1c = 52,000; 1e = 54,000; 1g = 0; 1i = 54,000. Checkbox row 45,800: 3,870 + 22%. 2g = 3,870 + 8,200 x 22% = 5,674; 2h = 5,674 / 52 = 109.1154; **109.12**. Integer form: X = 56,740,000; floor((113,480,000 + 5,200) / 10,400) = 10,912.
- **F6. 2027, single, Step 2 box, biweekly, w 40,000.00 (high pay).** 1c = 1,040,000; 1i = 1,040,000. Checkbox row 338,988: 99,618.88 + 37%. 2g = 99,618.88 + 701,012 x 37% = 358,993.32; 2h = 13,807.4354; **13,807.44**. With `roundToDollar`: roundHalfUp(3,589,933,200, 260,000) = 13,807, so **13,807.00**. Check: 13,807.44 x 26 = 358,993.44 against 358,993.32.
- **F7. 2027, single, standard, biweekly, w 1,000.00, Step 3 4,400, Step 4(c) 20 (Step 3 larger than the tax).** 1i = 26,000 - 8,600 = 17,400. Row 8,000: 0 + 10%. 2g = 940; 2h = 36.1538; 3b = 169.2308; 3c = 0 ("If zero or less, enter -0-"); 4b = 0 + 20 = **20.00**. Integer form: max(0, 9,400,000 - 44,000,000) = 0; X = 20 x 100 x 100 x 26 = 5,200,000; roundHalfUp(5,200,000, 2,600) = 2,000.
- **F8. F1 in 2026.** 1i = 51,399.94. Row 19,900: 1,240 + 12%. 2g = 1,240 + 31,499.94 x 12% = 5,019.9928; 2h = 193.0766; **193.08** (`research/35` B1.5 example 1: W = 193.08). 2027 minus 2026: -2.62, as `research/35` B1.4 shows at 60,000 single.

#### 19.12.2 New York State

- **N1. 2027, single, 1 allowance, twice a month, w 5,000.00, line 3 0.** v = 5,000.00; net = 5,000.00 - (308.35 + 41.65) = 4,650.00. Method 3? 4,650.00 < 44,898 and 4,650.00 x 24 = 111,600 < 1,077,550: no. Line 7 (4,485: .0744, 241.63): 165.00 x .0744 = 12.276, roundHalfUp 12.28; `base` = 241.63 + 12.28 = **253.91** = K11 Example 2. Check: annual table on 111,600 = 6,092.88, / 24 = 253.87.
- **N1b. N1 in 2026.** Line 7 (4,485: .0753, 246.08): 165.00 x .0753 = 12.4245, 12.42; **258.50**. K14 prints 12.43 and 258.51 (19.13 dispute 1). Check: annual 6,203.44 / 24 = 258.48.
- **N2. 2027, married, 2 allowances, biweekly, w 3,000.00, line 3 15.00.** net = 3,000.00 - (305.80 + 2 x 38.50) = 2,617.20. Line 4 (535: .0530, 22.00): 2,082.20 x .0530 = 110.3566, 110.36; `base` 132.36; `total` = 132.36 + 15.00 = **147.36**. Check: annual on 68,047.20 = 3,441.80, / 26 = 132.38.
- **N3. 2027, single, 0 allowances, weekly, w 140.00 (low pay).** net = 140.00 - 142.30 = -2.30 <= 0: **0.00**.
- **N4. 2027, New Jersey resident, IT-2104.1 40%, single, 1 allowance, biweekly, w 4,000.00.** v = roundHalfUp(400,000 x 4,000, 10,000) = 160,000 cents = 1,600.00; net = 1,600.00 - 323.10 = 1,276.90. Line 4 (535: .0530, 22.00): 741.90 x .0530 = 39.3207, 39.32; **61.32**. Check: annual on 33,199.40 = 1,594.87, / 26 = 61.34.
- **N5. 2027, single, 0 allowances, biweekly, w 45,000.00 (Method 3).** net = 44,715.40 >= 41,444: Method 3. A = max(44,715.40 x 26 = 1,162,600.40, 1,077,550) = 1,162,600.40; below 5,000,000: .1045. 1,162,600.40 x .1045 = 121,491.7418; / 26 = 4,672.7593; **4,672.76**. Integer form: roundHalfUp(116,260,040 x 1,045, 260,000) = floor(242,983,743,600 / 520,000) = 467,276. (Method 2 alone would give 734.27 + 34,507.40 x .0735 = 3,270.56.)
- **N6. 2026, "Married, but withhold at higher single rate" (single tables), 3 allowances, monthly, w 12,500.00.** net = 12,500.00 - (616.70 + 3 x 83.30) = 11,633.40. Line 7 (8,971: .0753, 492.17): 2,662.40 x .0753 = 200.47872, 200.48; **692.65**. Check: annual on 139,600.80 = 8,311.90, / 12 = 692.66.
- **N7. 2027, single, 1 allowance, twice a month, w 45,247.95 (Method 3 by the annualized note alone).** net = 45,247.95 - 350.00 = 44,897.95, below the line 10 edge 44,898, but 44,897.95 x 24 = 1,077,550.80 >= 1,077,550: Method 3. A = 1,077,550.80; x .1045 = 112,604.0586; / 24 = 4,691.8358; **4,691.84**. (Method 2 would give 795.46 + 33,839.95 x .0735 = 3,282.70.)
- **N8. 2027, single, 1 allowance, biweekly, w 41,750.00 (just below Method 3).** net = 41,750.00 - 323.10 = 41,426.90 < 41,444, and x 26 = 1,077,099.40 < 1,077,550: Method 2, line 10 (10,208: .0735, 734.27): 31,218.90 x .0735 = 2,294.58915, 2,294.59; **3,028.86**. Check: annual on 1,077,099.40 = 78,750.91, / 26 = 3,028.88.
- **N9. 2027, single, 1 allowance, biweekly, w 41,767.20 (Method 3 by the table line, line 1 minimum).** net = 41,444.10 >= 41,444: Method 3. net x 26 = 1,077,546.60 < 1,077,550, so A = 1,077,550 (the line 1 minimum); x .1045 = 112,603.975; / 26 = 4,330.9221; **4,330.92**.
- **N10. N2 in 2026.** Line 4 (535: .0540, 22.54): 2,082.20 x .0540 = 112.4388, 112.44; `base` 134.98; `total` **149.98**. 2027 minus 2026: -2.62 a paycheck.

#### 19.12.3 New York City

- **C1. 2027, single, 1 allowance (line 2), twice a month, w 5,000.00.** net = 5,000.00 - (208.35 + 41.65) = 4,750.00. Line 6 (2,500: .0425, 93.17): 2,250.00 x .0425 = 95.625, a half: 95.63; **188.80** = K12 Example 2. Check: annual on 114,000 = 4,531.00, / 24 = 188.79.
- **C2. 2027, married, 3 allowances, monthly, w 50,000.00.** net = 50,000.00 - (458.30 + 249.90) = 49,291.80. Line 6 (5,000: .0425, 186.33): 44,291.80 x .0425 = 1,882.4015, 1,882.40; **2,068.73** = K12 Example 3 (married).
- **C3. 2027, single, 0 allowances, biweekly, w 150.00 (low pay).** net = 150.00 - 192.30 = -42.30: **0.00**.
- **C4. 2027, married, 2 allowances, weekly, w 1,200.00, line 4 10.00.** net = 1,200.00 - (105.75 + 38.50) = 1,055.75. Line 5 (481: .0415, 15.06): 574.75 x .0415 = 23.852125, 23.85; `base` 38.91; `total` **48.91**. Check: annual on 54,899 = 2,023.81, / 52 = 38.92.
- **C5. 2026 and 2027, single, 0 allowances, biweekly, w 3,000.00.** net = 2,807.70. Line 6 (2,308: .0425, 86.00): 499.70 x .0425 = 21.23725, 21.24; **107.24** both years (tables identical).
- **C6. 2027, single, 0 allowances, monthly, w 100,000.00 (high pay).** net = 99,583.30. Line 6: 94,583.30 x .0425 = 4,019.79025, 4,019.79; **4,206.12**. Check: annual on 1,194,999.60 = 50,473.48, / 12 = 4,206.12.

#### 19.12.4 Yonkers resident

- **Y1. 2027, single, 1 allowance, twice a month, w 5,000.00.** `stateBase` 253.91 (N1); 253.91 x .1675 = 42.529925, **42.53** = K13 Example 2.
- **Y2. 2027, married, 3 allowances, monthly, w 50,000.00.** `stateBase`: net 49,087.60; line 11 (31,100: .0735, 2,299.92): 17,987.60 x .0735 = 1,322.0886, 1,322.09; 3,622.01 (= K11 married Example 3). x .1675 = 606.686675, **606.69** = K13.
- **Y3. 2027, single, 0 allowances, weekly, w 140.00, line 5 5.00 (low pay).** `stateBase` 0 (N3); `base` 0; `total` **5.00**.
- **Y4. 2026, single, 0 allowances, biweekly, w 3,000.00.** net = 3,000.00 - 284.60 = 2,715.40; 2026 line 4 (535: .0540, 22.54): 2,180.40 x .0540 = 117.7416, 117.74; `stateBase` 140.28; x .1675 = 23.4969, **23.50**.
- **Y4b. Y4 in 2027.** Line 4 (535: .0530, 22.00): 2,180.40 x .0530 = 115.5612, 115.56; `stateBase` 137.56; x .1675 = 23.0413, **23.04**.
- **Y5. 2027, single, 0 allowances, biweekly, w 45,000.00 (Method 3).** `stateBase` 4,672.76 (N5); x .1675 = 782.6873, **782.69**.
- **Y6. 2027, married, 1 allowance, biweekly, w 2,500.00, IT-2104 line 3 10.00, line 5 7.50.** net = 2,500.00 - 344.30 = 2,155.70; line 4 (535: .0530, 22.00): 1,620.70 x .0530 = 85.8971, 85.90; `stateBase` 107.90 (line 3 not in it); x .1675 = 18.07325, 18.07; `total` = 18.07 + 7.50 = **25.57**.

#### 19.12.5 Yonkers nonresident

Check per case: Method 8 (K13, annualized) gives the same to the cent where shown.

- **R1. Weekly, w 75.00.** Line 1 (below 77): **0.00** (K13 Example 1).
- **R2. Weekly, w 200.00.** Line 3 (192, exemption 38): 162.00 x .0050 = 0.81, **0.81** (K13 Example 2). Method 8: (10,400 - 2,000) x .005 / 52 = 0.8077, 0.81.
- **R3. Twice a month, w 400.00.** Line 2 (167, 125): 275.00 x .0050 = 1.375, a half: **1.38** (K13 Example 3).
- **R4. Biweekly, w 1,000.00.** Line 4 (769, 38): 962.00 x .0050 = **4.81**. Method 8: (26,000 - 1,000) x .005 / 26 = 4.8077, 4.81.
- **R5. Monthly, w 10,000.00 (high pay).** Line 5 (2,500, 0): **50.00**. Method 8: 50.00.
- **R6. Biweekly, w 3,000.00, IT-2104.1 Yonkers 50% (5,000).** v = 1,500.00; line 5: **7.50**.
- **R7. Biweekly, w 153.99 (low pay).** Line 1: **0.00**.
- **R8. Biweekly, w 154.00.** Line 2 (154, 115): 39.00 x .0050 = 0.195, a half: **0.20**.

#### 19.12.6 New Jersey

- **J1. Rate A, 0 allowances, biweekly, w 2,307.69.** x = 2,307.69; row over 1,538: 31.00 + 6.1%: 769.69 x .061 = 46.95109, 46.95; **77.95** (`research/35` B5.3 example 1). Check: annual Rate A on 59,999.94 = 2,014.99634, / 26 = 77.50 (the biweekly table's own rounding: its 1,538 edge is 39,988 a year, not 40,000).
- **J2. Rate B, 2 allowances, biweekly, w 4,615.38.** x = 4,615.38 - 76.80 = 4,538.58; row over 3,077: 70.00 + 6.1%: 1,461.58 x .061 = 89.15638, 89.16; **159.16** (`research/35` B5.3 example 2).
- **J3. Rate A, 16 allowances, biweekly, w 600.00, line 5 10.00 (low pay).** x = 600.00 - 614.40 < 0: `base` 0; `total` **10.00**.
- **J4. Rate C, 1 allowance, twice a month, w 5,000.00.** x = 4,958.40; row over 2,500: 57.92 + 5.6%: 2,458.40 x .056 = 137.6704, 137.67; **195.59**. Check: annual Rate C on 119,001.60 = 4,694.09, / 24 = 195.59.
- **J5. Rate D, 3 allowances, monthly, w 8,000.00.** x = 8,000.00 - 249.90 = 7,750.10; row over 5,000: 134.17 + 5.6%: 2,750.10 x .056 = 154.0056, 154.01; **288.18**. Check: annual Rate D on 93,001.20 = 3,458.07, / 12 = 288.17.
- **J6. Rate E, 0 allowances, weekly, w 1,500.00, line 5 25.00.** row over 673: 11.54 + 5.8%: 827.00 x .058 = 47.966, 47.97; `base` 59.51; `total` **84.51**. Check: annual Rate E on 78,000 = 3,094.00, / 52 = 59.50.
- **J7. Rate B, 2 allowances, biweekly, w 40,000.00 (high pay).** x = 39,923.20; row over 38,462: 3,081.00 + 11.8%: 1,461.20 x .118 = 172.4216, 172.42; **3,253.42**. Check: annual on 1,038,003.20 = 84,584.38, / 26 = 3,253.25.
- **J8. Rate A, 0 allowances, biweekly, w 769.00 (row edge).** 769.00 is not over 769: first row, 769.00 x .015 = 11.535, a half: **11.54**.
- **J9. Rate A, 0 allowances, biweekly, w 769.01.** Over 769: 12.00 + 2.0% x 0.01 = 12.0002, 12.00; **12.00**.

#### 19.12.7 New Jersey resident at a New York employer (2027, single, 0 allowances, Rate A, biweekly)

- **X1. w 5,000.00.** `nysBase`: net 4,715.40, line 7 (4,140: .0744, 223.04): 575.40 x .0744 = 42.80976, 42.81; 265.85. `njBase`: over 2,885: 113.00 + 7%: 2,115.00 x .07 = 148.05; 261.05. 265.85 >= 261.05: **0.00**.
- **X2. w 8,269.23 (215,000 a year).** `nysBase`: net 7,984.63, line 8 (6,063: .0630, 366.04): 1,921.63 x .0630 = 121.06269, 121.06; 487.10. `njBase`: 113.00 + 5,384.23 x .07 = 376.8961, 376.90; 489.90. 487.10 < 489.90: max(0, 489.90 - 487.10) = **2.80**.
- **X3. X2 with IT-2104 line 3 20.00.** `nysTotal` 507.10; `nysBase` still 487.10 < 489.90; max(0, 489.90 - 507.10) = **0.00**.

### 19.13 Open points and disputed examples

Open points (none blocks a build; each names what it affects and what would settle it):

1. **Federal cents.** Pub 15-T states only the optional dollar rounding; whether an employer rounds lines 2h, 3b or 3c to the cent before line 4b is not stated. Affects every federal result by at most 1 cent. Settles: an IRS statement or a Pub 15-T worked example with cents.
2. **New York Method 3 cents and the Yonkers order.** No Method 3 example exists (K11, K14); the half-up cent rule of the Method 2 examples is applied to the Method 3 result, and the Yonkers resident amount is 16.75% of that rounded state amount. Affects at most 1 cent, only where Method 3 applies (19.5 step 4): net wages of about $1,077,550 a year single and $2,155,350 married or more. Settles: a Method 3 example in a future NYS-50-T.
3. **"Married, but withhold at higher single rate" and Table B.** The box's words say single rates; no employer text found says whether the single Table B deduction also applies (search of tax.ny.gov on 2026-12-15 found only the IT-2104-I text quoted in `research/35` E3). The rule uses the single deduction too. Affects only people who check that box: married Table B is 21.20 higher biweekly (305.80 against 284.60), so an employer using it would withhold 21.20 times the line's rate less, $0.81 to $2.52 per biweekly paycheck. Settles: an NYS-50-T or NYS-50 statement.
4. **Cents of the IT-2104.1 product.** Wages times the percentage is rounded half up to the cent; not stated. Affects only nonresidents with a percentage below 100% and wages times percentage not a whole cent, by at most a cent of wages (less than a cent of tax). Settles: an NYS-50 statement.
5. **Yonkers nonresident Method 7 against Method 8.** Both are allowed (K13); they differ near the exclusion edges (for example biweekly 385.00: Method 7 gives (385 - 77) x .005 = 1.54, Method 8 gives (10,010 - 2,000) x .005 / 26 = 1.54; at 384.99 Method 7 gives 1.35 and Method 8 1.54). The function uses Method 7, the exact calculation method. Affects Yonkers nonresidents paid under about $30,000 a year. Settles: knowing the employer's method (not knowable from a pay stub).
6. **New Jersey tax at a New York-only employer.** K22 binds employers that withhold New Jersey tax; no New York source says a New York employer withholds it (`research/35` B5.4, D8). Affects New Jersey residents working only in New York in the pay ranges named in 19.10. Settles: an NJ Division of Taxation statement for out-of-state employers.
7. **Which New York amounts reduce the New Jersey amount.** 19.10 subtracts only New York State withholding. Whether a New Jersey resident's Yonkers nonresident earnings tax also counts as tax "for other states" is not stated. Affects only a New Jersey resident at a Yonkers job in those pay ranges, by the Yonkers amount (0.50% of wages). Settles: an NJ statement.
8. **New Jersey cafeteria plans.** K22 lists both "Amounts an employee takes out of cafeteria plans even if the employee elects to receive benefits rather than cash" (subject) and "Cafeteria plans that require a portion of the employee's benefit dollars be used to purchase certain benefits" (not subject). The rule follows the return (section 4: only 401(k) reduces New Jersey wages). Affects people with health premiums, health FSA or HSA through payroll at employers that treat their plan as the second kind: New Jersey withholding is then computed on less pay. HSA (section 223) and health FSA are not named in K22. Settles: an NJ statement on section 125 plans and HSAs for withholding.
9. **New York dependent care limit.** K15 prints $5,000 for dependent care assistance against $7,500 federal (K9). The rule follows the federal wage (K15 part E, "unless federal income tax withholding is required"). Affects only dependent care FSA amounts above $5,000 a year, at New York jobs.
10. **New Jersey 2027.** No 2027 NJ-WT or tables (19.11 status); the 2020 tables are used.

Disputed publication examples (each printed figure against the rule; the rule follows the other examples):

1. K14 (2026 NYS, page 16) single Example 2: "$165.00 x 0.0753 ... = $12.43", total $258.51. Exact 12.4245, nearest cent 12.42, total 258.50 (N1b). K14 single Example 4 "$107.85 x 0.0640 = $6.90" (6.9024) rounds to the nearest cent, not up, so rounding up does not explain 12.43.
2. K14 married Example 2 (page 18): "$58.80 x 0.070 ... = $4.15", total $248.11. The table's column 4 is .0707: 4.15716, nearest cent 4.16, total 248.12; with the printed .070 it would be 4.12.
3. K13 (2027 Yonkers) single Example 2: "$165.00 x .0744 ... = $12.27" (K11's own example prints $12.28), total $253.90; times .1675 both give 42.53, so the final figure agrees.
4. K13 single Example 3: "$3,576.63 x .1675 = $599.08". Exact 599.085525, nearest cent 599.09. Example 4 "$43.39 x .1675 = $7.27" (7.267825) rounds to the nearest cent, so truncation does not explain 599.08.

### 19.14 Relation to other sections

- Nothing reads these functions yet. Sections 16 to 18 are unchanged; every existing output is byte-identical.
- The functions use no input key directly; 19.3 names how the existing keys of section 2 map to their wage base, for the later step.

## 20. Plan for next year, simple view

The plan for next year becomes its own navigation item with two questions per person, a one-line headline and a list of form fields with what to write in each. It replaces the page behaviour of section 18.11 and the next-year stubs of 18.5 (20.1 lists exactly what is replaced and what stays). Two routes give next year's withholding, chosen per return and per tax: the **simple route** takes the income tax taken out in the selected year Y, which the page already collects ("Tax already taken out"), and is allowed only while pay is unchanged; the **exact route** applies the employer methods of section 19 to the person's current form entries at next year's pay. The owner's words: "Do not make any assumptions. Back everything with concrete data. Accuracy is the most important thing." and the page must be simple, with uncommon things folded away. The layout and wording style are the owner-approved mock (`.claude/output/tax-calc/w4-helper-simple-mock.html` in the owner's workspace; its dollar amounts are samples).

Sources: sections 16, 18, 19; `research/35` (source ids K1 to K24; form field wording in its section C). "Simple plan n" names the entry "2026-12-15: Simple plan n" in `docs/decisions.md`. Section 21 adds a button that fills the forms boxes with new forms worked out by the page; its changes to 20.8 are marked "changed by section 21".

### 20.1 What this replaces in section 18, and what stays

| Rule of section 18 | Now |
|---|---|
| 18.1 scope, 18.2 terms Y and Y + 1, next-year call | stay. The terms "shared boxes", "next-year box" and "catch-up boxes" of 18.2 are replaced by 20.8: every pay stub box now belongs to the catch-up |
| 18.3 two calls | stays (the page still makes a second `computeTaxes` call with `year` Y + 1). Its "no new output key" part is replaced: the next-year call gains the input `spouses[i].nextYear` and the output `nextYearPlan` (20.3, 20.6), because the route choice and the field values are new rules that both builds must compute and compare (Simple plan 1) |
| 18.4 the next-year input, rules I1 to I5 | stay, with I2 changed and two rules added (20.3) |
| 18.5 the next-year stubs | replaced: the page sends no `paystub` on the next-year call. 18.5 C1 (the current-year call gets a stub only from catch-up boxes) stays, with "catch-up boxes" as 20.8 defines them |
| 18.6 section 16 on a whole year | no longer used by the page. Section 16 itself is unchanged and the engine still runs it for any input with a `paystub` |
| 18.7 paychecks in the year (`checksLeft` = N, no box) | replaced by Question 2 (20.2.2) |
| 18.8 penalty-free figure for next year | not shown: the new plan aims at owing nothing. Section 16.8 is unchanged and the catch-up still shows its figure |
| 18.9 form lines and wording | stays (W-4 lines named by step number, with the plain words of S7 since New forms 14). The Step 3 ruling stays with its reason narrowed (20.5.7) |
| 18.10 year 2027 figures | stays. `provisionalItems` gains item 23 (20.9) |
| 18.11 P1, P2, P3, P6, P8, P10, P12, P14 | replaced by 20.8 |
| 18.11 P4 (provisional mark), P5 (plan cannot be computed), P7 (pay directly wording), P9 (only the plan is read from the next-year result) | stay; P9 now reads `nextYearPlan` |
| 18.11 P11 (notes) | the notes on employer agreement, `OUT_OF_STATE_EMPLOYER`, `ASK_EMPLOYER_YONKERS`, "never a total" and "never allowances" stay inside "More"; the others are replaced by 20.8.6 |
| 18.11 P13 (catch-up) | stayed as 20.8.5: moved, renamed, January note changed; removed from the page 2026-12-16 (20.8.5) |
| 18.11 P15 (federal decrease) | stays for a federal refund that the plan cannot lower (20.8.4); a federal decrease by lowering Step 4(c) is new (20.5.4) |
| 18.11 P16 (share only with a stub) | replaced: the share goes to the next-year call whenever it holds a value (20.3 rule I7) |
| 18.12 to 18.15 | stay as the record of section 18. 18.13 N1 to N7 still hold for any next-year input with stubs; N8 and N9 are replaced by 20.10 NP1 and NP2 |

### 20.2 The two questions

#### 20.2.1 Question 1: expected pay next year (per working person)

- Asked for each person in `w4People` (on the household's returns, `workState` "NY" or "NJ"). It sets that person's `salary` in the next-year input (20.3 rule I6) and nothing else.
- Default: this year's `salary` as the current-year call sends it. The person's pay is **unchanged** when next year's `salary` equals this year's in cents (20.4.2).
- Every other entry, including health premiums, investments and dependents, is copied unchanged (18.4 I5). Donations, 401(k), health FSA, HSA and the dependent care FSA are copied too, as the default of their own sliders (20.8.9, 20.3 rule I9; Donations slider 1, Pre-tax sliders 1). There is no bonus input and no Social Security wage input on the page: Social Security, Medicare and the state payroll amounts are computed from `salary` (section 7), so they follow the new pay with no extra rule. Reason this is the smallest exact rule (Simple plan 3): the calculator has one job per person (`workState`, section 2; a second job for one person is outside section 16.1), so "pay" is one number per person, and the other entries are amounts in dollars, not percentages of pay; scaling them would be a guess. The page says so in "What this plan does not cover" (20.8.6).

#### 20.2.2 Question 2: paychecks next year (per working person)

"How many paychecks will you get in <Y + 1>?", a plain whole-number box, 1 to 366. Blank until typed.

| Paychecks P | Table count N (section 19) | Pay frequency |
|---|---|---|
| 12 | 12 | every month |
| 24 | 24 | twice a month |
| 26 | 26 | every two weeks |
| 27 | 26 | every two weeks, a year with one extra payday |
| 52 | 52 | every week |
| 53 | 52 | every week, a year with one extra payday |
| any other whole number 1 to 366 | none | not one of the four frequencies of section 19 |

- 27 and 53 (Simple plan 4): Pub 15-T Table 3 gives only 12, 24, 26 and 52 (`research/35` A1 line 1b), so an employer figures each paycheck with N = 26 or 52 and pays one more paycheck in such a year (18.7: 2027 has 27 every-two-weeks paydays only when one falls on Friday, January 1, and 53 weekly paydays only when paid on Fridays). Two weeks and one week are the only spacings that give 27 and 53 paychecks in a 365 or 366 day year (`research/32` CHECK 6, as section 16.10 `maxChecksLeft`), so 27 means every two weeks and 53 means every week. The number typed is used as the count: a person who types 27 gets 27 paychecks of withholding (exact route) and the change is spread over 27 (both routes). Unlike 18.7, nothing is assumed: the person states the count.
- Any other number: the simple route only divides by it (20.5.2), so it works; the exact route needs one of the four section 19 frequencies, so it is not covered (`PAYCHECKS_NOT_COVERED`, 20.4.3).

### 20.3 The next-year input

The next-year input X' is built by 18.4 rules I1 to I5, with I2 changed and rules I6 to I9 added, in this order:

| # | Rule |
|---|---|
| I2 (changed) | `spouses[0].paystub`, `spouses[1].paystub` and `withholdingPlan` removed. The page builds no next-year stub (18.5 is replaced) |
| I6 | For each person in `w4People` whose Question 1 box holds an amount: `spouses[i].salary` = that amount. Otherwise `salary` stays as X sends it |
| I7 | (Superseded by 20.8.12, Advanced removed.) Joint, with two people in `w4People`, when the "who takes the extra" box (20.8.3) holds a value: `withholdingPlan` = { `extraShareA`: that value }, exactly as the current-year call would send it (section 16.14). Otherwise no `withholdingPlan` key. Section 16 still produces no `withholdingPlan` output for it, because X' has no `paystub` (16.4 "Helper requested") |
| I8 | For each person on the household's returns (joint: both; single and head of household: `spouses[0]`; separate: both), `spouses[i].nextYear` = the object below. Keys whose box is blank are left out |
| I9 | (Extended by 20.8.11 OS3b: `spouses[i].healthPremiums` = the yearly amount from the per-paycheck health plans box. Changed by 20.8.11 OS3d for the dependent care FSA: shown whenever a person is in the plan; when this year's FSA person is not in the plan, an untouched box leaves `dcfsa` as X sends it and a typed amount also sets `dcfsa.spouse` to the plan's working person.) For each amount of 20.8.9 that is shown: its value V (20.8.9 A3) replaces the copy. Donations: `donations` = V. Dependent care FSA: `dcfsa.amount` = V (`dcfsa.spouse` as X sends it). Per person i: `spouses[i].k401`, `spouses[i].healthFsa`, `spouses[i].hsa` = V. An amount that is not shown stays as X sends it |

`spouses[i].nextYear` (Simple plan 1, 2):

| Key | Type | From the page |
|---|---|---|
| `priorSalary` | money | this year's `salary` as X sends it |
| `priorWithheld.fed`, `.ny`, `.nyc`, `.yonkers`, `.nj` | money or blank | exactly `spouses[i].withheld` as X sends it (so for joint the household total sits on `spouses[0]` and every `spouses[1]` entry is blank; for separate each spouse's own; section 2) |
| `paychecks` | whole number | Question 2 (working people only) |
| `w4.status` | "single", "joint", "hoh" | Form W-4 Step 1(c): "Single or Married filing separately", "Married filing jointly or Qualifying surviving spouse", "Head of household" (19.4; K4 page 1) |
| `w4.step2` | boolean | Step 2(c) box checked |
| `w4.step3`, `w4.step4a`, `w4.step4b`, `w4.step4c` | money | Steps 3, 4(a), 4(b), 4(c) |
| `it2104.status` | "single", "married", "higherSingle" | IT-2104 boxes "Single or Head of household", "Married", "Married, but withhold at higher single rate" (`research/35` C2) |
| `it2104.line1`, `it2104.line2` | whole number | IT-2104 lines 1 and 2 (allowances) |
| `it2104.line3`, `it2104.line4`, `it2104.line5` | money | IT-2104 lines 3, 4, 5 |
| `it2104.nyPercent`, `it2104.yonkersPercent` | number, 0 to 100 | IT-2104.1 Part 1 and Part 3 percentages (K19) |
| `njw4.filingBox` | whole number 1 to 5 | NJ-W4 line 2, the box checked (`research/35` C3) |
| `njw4.rate` | "A", "B", "C", "D", "E" | NJ-W4 line 3 letter |
| `njw4.line4` | whole number | NJ-W4 line 4 (allowances) |
| `njw4.line5` | money | NJ-W4 line 5 |
| `otherStateTax` | "no", "yes" | the other-state question of 20.8.2 |
| `nyFlat.on`, `.percent`, `.percentDecimals`, `.priorWithheld`, `.priorPreTax` | 22.2 (since 20.8.11 OS13 the page sends only `on`, `percentDecimals` 2 and `priorPreTax`) | the fixed-percent option for New York State tax, `workState` "NY" only, sent only while the person's switch is on "A fixed percent of pay" (added by section 22; switch since 2026-12-17) |

The current-year call X never carries `nextYear`, and X' never carries `paystub` (18.5 C1 and rule I2).

### 20.4 Engine: cleaning, pay, routes

Runs in `computeTaxes` once, after the result is final (after the `donation_savings` rerun and after section 16), like section 16.7. It reads the cleaned people (`workState`, `salary` after section 3 checks 1 and 5, Yonkers worker flag, and the yearly pre-tax amounts after every section 3 check: `k401`, `healthPremiums`, `healthFsa`, `hsa`, and the dependent care FSA on the `dcfsa.spouse` person, the amounts section 4 subtracts for box 1 wages; in the plan year these are the values of 20.3 rule I9), the raw `nextYear` objects, the raw `withholdingPlan`, and per return the values of 16.7.1. Terms of section 16.2 apply (JSON object, number, blank, whole number, cents, exact integer arithmetic); roundHalfUp is as 19.2.

**Plan requested**: some person on the household's returns has a `nextYear` that is a JSON object. If not, the result has no `nextYearPlan` key and nothing below runs. A `nextYear` on `spouses[1]` for single and head of household is never read.

#### 20.4.1 Cleaning

Per person on the returns whose `nextYear` is a JSON object; `<tag>` is the spouse tag; `<path>` is the key path inside `nextYear` (for example `w4.step4c`). A group (`priorWithheld`, `w4`, `it2104`, `njw4`) that is not a JSON object has every entry blank.

| Kind | Keys | Rule |
|---|---|---|
| prior money | `priorSalary`, each `priorWithheld.*` | blank: blank. Not a number: blank, NW1. Negative: 0, NW2. Then cents |
| paychecks | `paychecks` | blank: blank. Not a number, not whole, below 1 or above 366: blank, NW3 |
| form money | `w4.step3`, `w4.step4a`, `w4.step4b`, `w4.step4c`, `it2104.line3`, `.line4`, `.line5`, `njw4.line5` | blank: 0 (an empty form line). A number 0 or more: cents. Anything else: the form is **invalid**, NW4 |
| form count | `it2104.line1`, `.line2`, `njw4.line4` | blank: 0. A whole number 0 or more: used. Anything else: invalid, NW4 |
| form percent | `it2104.nyPercent`, `.yonkersPercent` | blank: 10,000 (100%; with no IT-2104.1 the employer withholds on all wages, K19 "from wages (or from the percentage of wages shown above)"). A number 0 to 100: round to 2 decimals half up from its shortest decimal string (as "Cents", 16.2) and store in hundredths of a percent (19.2). Anything else: invalid, NW4 |
| form choice | `w4.status`, `it2104.status`, `njw4.rate`, `otherStateTax` | blank: not chosen. Exactly one of the listed strings (case-sensitive): used. Anything else (for example "Single", "no ", `true`, 7): chosen but invalid, NW4 |
| form choice | `njw4.filingBox` | blank: not chosen. A whole number 1 to 5: used. Anything else (for example 7, "1", 1.5): chosen but invalid, NW4 |
| form box | `w4.step2` | blank or `false`: not checked. `true`: checked. Anything else: invalid, NW4 |

An invalid entry is never clamped or guessed: a clamp would be a form entry the person did not make (Simple plan 2). The **forms** are four: `w4`, `it2104` (with the two percentages), `njw4`, and `otherStateTax`. An invalid entry makes only its own form invalid. Only a blank choice is "not chosen" (Simple plan 15): a choice that is present but not one of the listed values was chosen and is invalid, so it fails 20.4.3 check 5 (`FORM_ENTRY_INVALID`), never check 3 (`FORMS_MISSING`). A group that is not a JSON object (for example `w4` = 7) has every entry blank, as above: its choices are not chosen and nothing in it is invalid.

Household (joint only, people on the return with two working people): `withholdingPlan.extraShareA` is cleaned exactly as 16.4 V8 (a = round4(share) x 10,000, or null), with NW5 in place of PW9.

#### 20.4.2 Pay unchanged

A person on a return has **pay unchanged** when: `workState` is "none"; or `nextYear` is a JSON object, `priorSalary` is not blank after cleaning, and `priorSalary` in cents equals `salary` in cents (after section 3 checks 1 and 5). Every other person has **pay changed** (a working person with no `nextYear` or a blank `priorSalary` counts as changed: unknown is not unchanged).

#### 20.4.3 Who must supply what, per tax

For each return r and tax j (order `fed`, `ny`, `nyc`, `yonkers`, `nj`). Changed by section 22: `ny` on a return with a person whose fixed-percent option is on is planned by 22.5 (routes, flat checks, projection and the percent to set); every other tax, and `ny` on every other return, as below.

- T_j: the tax to cover, exactly 16.7.1 on the next-year result's values (`fed_excess_ss_credit` is absent because of 18.4 I4, so F = 0).
- **Applicable**: some working person on r has j as required or optional (section 16.5). Not applicable and T_j = 0: status `NOT_APPLICABLE`, nothing else is computed for j: every number of the TaxNext is 0 (or null where 20.6 says null), and every FieldNext in its `people` has line "NONE", `share` 0, `paychecks` 0, `add` 0, `current` and `write` null, whatever the person entered for Question 2 (Simple plan 14).
- The people who must supply something for the exact route: every working person on r for whom j is required or optional ("R/O people"). A working person for whom j is neither contributes 0 and needs nothing for j.

**Exact route available** for j on r when every R/O person passes all checks below. `exactBlockedBy` and `exactBlockedSpouse` come from the first failure found this way (Simple plan 16): take the R/O people in spouse index order; for each, run the checks in the order of the table; the first person who fails any check is `exactBlockedSpouse`, and that person's first failing check is `exactBlockedBy`. A later person is not looked at, even when that person fails a lower-numbered check. Check 1 does not depend on the person, so it fails for the first R/O person and `exactBlockedSpouse` is then null (20.6).

| # | Code | Fails when |
|---|---|---|
| 1 | `NO_TABLES` | `PARAMS[year].paycheck` does not exist (section 19 covers 2026 and 2027) |
| 2 | `PAYCHECKS_MISSING` | the person's `paychecks` is blank (or `nextYear` is absent) |
| 3 | `FORMS_MISSING` | the form j needs for this person is not chosen (blank, 20.4.1): `fed`: `w4.status`; `ny`, `nyc`, `yonkers` required (a `workState` "NY" person, resident or Yonkers worker): `it2104.status`; `nj` required (`workState` "NJ"): both `njw4.rate` and `njw4.filingBox` not chosen; an optional tax (16.5 "O"): `otherStateTax`. A choice that is present but invalid is chosen and passes this check |
| 4 | `PAYCHECKS_NOT_COVERED` | `paychecks` is not 12, 24, 26, 27, 52 or 53 |
| 5 | `FORM_ENTRY_INVALID` | that form is invalid (20.4.1) |
| 6 | `OTHER_STATE_TAX_TAKEN_OUT` | j is optional for the person and `otherStateTax` is "yes" |
| 7 | `YONKERS_LOW_PAY` | j is `yonkers`, the person is a Yonkers worker, and v (20.5.1) is below the edge of the last line of 19.11.5 for N (weekly 577.00, every two weeks 1,154.00, twice a month 1,250.00, monthly 2,500.00) |

This order is the one every worked case of 20.11 needs: case 5 (paychecks blank and no forms: `PAYCHECKS_MISSING`, check 2 before 3), case 14 (paychecks 10 with no NJ-W4: `FORMS_MISSING` for New Jersey, check 3 before 4; with a W-4: `PAYCHECKS_NOT_COVERED` for federal), case 10 (only Spouse 2 fails, `FORMS_MISSING`, spouse 1), cases 3b, 15a, 15b, 15c and 18 (one person, one failure). No worked case has two people who both fail; the person-first order is fixed here for them.

A tax with no R/O person (applicable only through T_j, for example New Jersey tax on investment income when nobody works) passes vacuously; its exact projection is 0.

**Simple route available** for j on r when every person on r has pay unchanged and the return's prior withheld amount for j is not blank. The return's prior amount: joint, single and head of household `spouses[0].nextYear.priorWithheld.j`; separate `spouses[r].nextYear.priorWithheld.j`. Otherwise `simpleBlockedBy` is, first match: `PAY_CHANGED` (some person on r has pay changed), `PRIOR_WITHHELD_BLANK`.

**Route**: `EXACT` when available; else `SIMPLE` when available; else `NONE` and status `NO_PLAN`. Both blocked-by keys are reported whatever the route (null when that route is available), so the page can say what to fill in. Reason the exact route wins (Simple plan 5): it uses next year's tables and pay; the simple route assumes next year takes out what this year did.

Why a joint couple needs both people on the same route for a tax (Simple plan 6): for joint, "Tax already taken out" is one household total (section 2; `docs/export-format.md` `withheld`), and nothing on the page says how much of it came from each person. Splitting it by pay would be a guess: withholding is not proportional to pay (progressive tables, different forms). So when one spouse's pay changes, the exact route needs both spouses' forms for every tax both have; the page says so (20.8.4). Section 16.7.4's share rule is still used, but only to divide a shortfall or excess between people, which Pub 505 leaves to the person ("divide it between the jobs any way you wish", 16.7.4), never to divide a withheld total.

### 20.5 Engine: next year's withholding and the advice

#### 20.5.1 Exact route: per paycheck, per person

For an R/O person i on the exact route: P_i = `paychecks`, N_i = the table count of 20.2.2. From `salary` S (cents) and the yearly pre-tax amounts a_k (k401), a_h (health premiums), a_f (health FSA), a_s (HSA), a_d (dependent care FSA, this person only): g = roundHalfUp(S, P_i); k = roundHalfUp(a_k, P_i), and h, f, s, d the same way. The yearly amounts are spread over the paychecks actually paid, P_i (19.3 leaves "over which paychecks" to this step; Simple plan 4). Wage bases (19.3): w_fed = max(0, g - k - h - f - s - d); w_nj = max(0, g - k).

Per tax, the amount per paycheck x_ij (cents) is the smallest of the readings listed; `gap_ij` is the largest minus the smallest (0 with one reading). "Two readings, use the smaller" (Simple plan 7): where a publication allows an employer two ways, the plan counts the one that takes out less, so the plan can only leave a refund, never an amount owed, and the page states the most it can be (20.6 `readingGap`).

| Tax, person | Readings |
|---|---|
| `fed` (every working person) | `fedPaycheck(year, w_fed, N_i, w4.status, w4.step2, w4.step3, w4.step4a, w4.step4b, w4.step4c, false)` and the same with `roundToDollar` true (K1 page 9: rounding to the dollar is the employer's option) |
| `ny`, `workState` "NY" | `nysPaycheck(year, w_fed, N_i, st, it2104.line1, it2104.line3, pct).total`, with st "married" for "married", else "single"; pct = `it2104.nyPercent` at a NJ home (a nonresident, K19), 10,000 at a NY home. For "higherSingle" a second reading: 19.5 with the married Table B in step 2 and every other step as "single" (open point 19.13 item 3) |
| `nyc`, NYC home and `workState` "NY" | `nycPaycheck(year, w_fed, N_i, st, it2104.line2, it2104.line4).total`; for "higherSingle" also the reading with the married city Table B |
| `yonkers`, Yonkers home and `workState` "NY" | `yonkersResidentPaycheck(year, w_fed, N_i, st, it2104.line1, it2104.line5).total`; for "higherSingle" also the reading whose `stateBase` uses the married Table B |
| `yonkers`, Yonkers worker | `yonkersNonresidentPaycheck(w_fed, N_i, it2104.yonkersPercent)` (only on the last line, check 7 of 20.4.3, where Methods 7 and 8 agree, open point 19.13 item 5). v = roundHalfUp(w_fed x `yonkersPercent`, 10,000) |
| `nj`, `workState` "NJ" | `njPaycheck(w_nj, N_i, rt, njw4.line4, njw4.line5).total`, rt = `njw4.rate` when chosen, else "A" for `filingBox` 1 or 3 and "B" for 2, 4 or 5 (K22 page 24). When h + f + s + d > 0, also the reading with wages max(0, w_nj - h - f - s - d) (open point 19.13 item 8: an employer whose cafeteria plan is of the "not subject" kind) |
| any optional tax (16.5 "O") | 0 (`otherStateTax` "no": the person says the employer takes none out) |

The person's yearly withholding for j is x_ij x P_i cents. A person whose pay per paycheck is spread with roundHalfUp gets P_i x g, which differs from S by less than P_i / 2 cents; T_j is from S.

**x_ij(v)**: the same smallest reading with the person's change line for j (20.5.2: `w4.step4c`, `it2104.line3`, `.line4`, `.line5` or `njw4.line5`) set to v cents and every other entry as entered; x_ij = x_ij(c_i). Every advised change is predicted by calling the section 19 functions again with the new line, under every reading, never by adding or subtracting the change from x_ij (Simple plan 17). Where the two agree is proved, so a build may use either: every New York and New Jersey line is added after all rounding (19.5 `total` = `base` + `line3`, 19.6 + `line4`, 19.7 + `line5`, 19.9 + `line5`), on every reading, so x_ij(v) = x_ij(c_i) + (v - c_i) for every v. Federal Step 4(c) enters X before the rounding (19.4 step 4: + `step4c` x 100 x N). The reading without dollar rounding is roundHalfUp(X, 100 x N), which moves by exactly v - c_i; the dollar reading moves by exactly v - c_i only when v - c_i is a multiple of 100 (a whole number of dollars shifts X by a multiple of 10,000 x N). So x_ij(v) = x_ij(c_i) + (v - c_i) whenever v - c_i is a whole number of dollars, and can differ otherwise. Both readings are nondecreasing in v and are 0 or more (19.4: line 1i and line 3c "If zero or less, enter -0-", X >= 0), so for a change of d >= 0 cents, x_ij(c_i) - x_ij(c_i - d) lies between 100 x floor(d / 100) and 100 x ceil(d / 100).

#### 20.5.2 Projection and balance

- Exact route: C_j = sum over R/O people of x_ij x P_i (cents). Simple route: C_j = the return's prior amount for j (cents).
- `projected` = floor((C_j + 50) / 100) (whole dollars, half up, as 16.7.2 step 2). `balance` = T_j - `projected`: what is owed (above 0) or comes back (below 0) if nothing changes.
- E_j, the people who can take a change for j: working people on r who have the form line of j (16.5: `fed` Step 4(c) for every working person; `ny` IT-2104 line 3 for `workState` "NY"; `nyc` line 4 at a NYC home and "NY"; `yonkers` line 5 at a Yonkers home and "NY"; `nj` NJ-W4 line 5 for `workState` "NJ"), in spouse index order. The line value now, c_i (cents): `w4.step4c`, `it2104.line3`, `.line4`, `.line5`, `njw4.line5` (exact route only).
- `tolerance` = sum over people in E_j with `paychecks` not blank of (P_i - 1); 0 when there are none. It is the largest refund an increase can leave (16.11 invariant 4), used for "about even" (20.5.6).
- `readingGap` = ceil(sum over R/O people of gap_ij x P_i / 100) whole dollars on the exact route; 0 on the simple route.

#### 20.5.3 Shortfall (`balance` > 0)

1. E_j empty: status `PAY_DIRECTLY`, reason first match `ASK_EMPLOYER_YONKERS` (j is `yonkers` and a Yonkers worker is on r), `OUT_OF_STATE_EMPLOYER` (j is optional for a working person on r), `NO_JOB_FOR_TAX`. `directPayment` = `balance`, `dueDate` = the Y + 1 last due date of 16.10 (`nyc` and `yonkers` use New York's; null stays null, 18.11 P7), `balanceAfter` 0.
2. Some person in E_j has `paychecks` blank: status `NEED_PAYCHECKS` (only possible on the simple route), `balanceAfter` null.
3. Otherwise `INCREASE`: split `balance` between the people of E_j by 16.7.4, with weights w_i = `salary` in cents of X' (next year's pay for the whole year), or a from `extraShareA` when not null. e_i = ceil(s_i / P_i) whole dollars (rounded up so rounding never leaves an amount owed; 0 when s_i = 0). `balanceAfter` = `balance` - sum of e_i x P_i (between -`tolerance` and 0). Simple route: the person's `add` = e_i ("what is there now + $e_i"). Exact route: `current` = c_i, `write` = c_i + 100 x e_i ("write $X"). A person with e_i = 0 has line "NONE".
   - Exact route, the same `balanceAfter` by the rule of 20.5.1: the change 100 x e_i is a whole number of dollars, so x_ij(`write`) = x_ij + 100 x e_i on every line and every reading; the new C_j is C_j + 100 x sum of e_i x P_i, a multiple of 100 more, so the new `projected` is `projected` + sum of e_i x P_i exactly, and T_j - new `projected` = `balance` - sum of e_i x P_i.
   - Simple route: no form value is known, so nothing can be called again. The formula assumes the employer takes out exactly e_i more a paycheck, which every line does for a whole-dollar addition on every reading (20.5.1).

#### 20.5.4 Excess (`balance` < 0), x = -`balance`

- Simple route: status `OVER_WITHHELD`, reason `SIMPLE_VIEW`, `balanceAfter` = `balance`. No field is lowered: the simple route does not know what is on each line now, and "what is there now - $X" could ask for a line below 0 (Simple plan 8).
- Exact route: E'_j = the people of E_j with c_i > 0. Empty: `OVER_WITHHELD`, reason `NO_EXTRA_ON_FORM`. Otherwise (Simple plan 17):
  1. Split x between E'_j by 16.7.4 (same weights) into x_i. The cut per paycheck cut_i = min(c_i, 100 x floor(x_i / P_i)) cents (rounded down so it never cuts too much; never below 0 on the line).
  2. The drop per paycheck D_i = x_ij - x_ij(c_i - cut_i) cents, by calling the section 19 functions again (20.5.1). D_i = cut_i whenever cut_i is a whole number of dollars or the line is not federal; a federal cut to 0 of an amount with cents (cut_i = c_i) can drop by more or less than cut_i under the dollar reading. A person with D_i = 0 gets cut_i = 0 (writing the new value would change nothing).
  3. C'_j = C_j - sum of D_i x P_i, which is the exact-route C_j of 20.5.2 recomputed with every `write` on its line; it is 0 or more because every reading is.
  4. `balanceAfter` = T_j - floor((C'_j + 50) / 100). When it equals `balance` (every cut_i is 0, or the drop does not move the whole-dollar projection): `OVER_WITHHELD`, reason `UNDER_A_DOLLAR`, `balanceAfter` = `balance`, no field. Otherwise `DECREASE`: for each person with cut_i > 0, `current` = c_i, `write` = c_i - cut_i.
  - Bounds (proved, not a separate check): D_i >= 0, so `balanceAfter` >= `balance`. D_i <= 100 x ceil(cut_i / 100) (20.5.1) <= 100 x floor(x_i / P_i), because cut_i is either that whole-dollar amount or c_i below it; so sum of D_i x P_i <= 100 x sum of x_i = 100 x x, the new `projected` is at least `projected` - x = T_j, and `balanceAfter` <= 0. The change never leaves an amount owed, and the drop counted is the one under the smallest reading, so `balanceAfter` is the largest refund an employer's method can leave.
  - Why not subtract the cut (the earlier text, `balanceAfter` = T_j - floor((C_j - sum of cut_i x P_i + 50) / 100)): when the dollar reading is the smallest, a cut with cents is not what the employer's method takes off. With no tax before Step 4(c) and Step 4(c) 3.23, the dollar reading withholds 3.00; cutting 3.23 left -0.23 a paycheck, a negative amount withheld that no employer's method can give (19.4: line 1i and line 3c stop at 0, Worksheet 1A line 4b is never below 0). A floor at 0 would fix only that case: in case 17 of 20.11 a Step 4(c) cut of 407.78 takes 408.00 off under the dollar reading, with no negative amount anywhere. Recomputing is the only rule that gives what the employer's method gives (20.11 cases 16 and 17).
- Federal: the line lowered is Step 4(c). Lowering an amount the person entered on Step 4(c) is exact by the employer's method ("Employers will increase withholding by the per pay period tax amount in Step 4(c)", K1 page 4; `research/35` C1.3, "mechanically exact, not an IRS-described route"); the plan never adds a Step 3 amount (20.5.7).
- New York and New Jersey: only lines 3, 4, 5 and NJ-W4 line 5 are lowered, never allowances raised (Helper 4; `research/35` C2, C3: allowances need entitlement). This stays for copied current forms. The button's new forms (21.3.3, 21.3.4) are different: the page writes every box of a new form, the allowances up to the worksheet count the form states as the entitlement and the rate letter from the form's own chart, and the plan then works out the extra amounts against them; the engine still never returns an allowance or letter change.

#### 20.5.5 `balance` = 0

Status `BALANCED`, `balanceAfter` 0.

#### 20.5.6 Headline (household)

Over every return and every tax that is not `NOT_APPLICABLE`:

- Some tax is `NO_PLAN`: kind `INCOMPLETE`, `owe` 0, `back` 0, `after` null.
- Otherwise `owe` = sum of max(0, `balance`), `back` = sum of max(0, -`balance`). Kind, first match: `OWE` when `owe` > 0; `REFUND` when some tax has -`balance` > its `tolerance`; else `EVEN`. Reason for the threshold (Simple plan 9): a refund no larger than `tolerance` is what the plan's own whole-dollar rounding leaves after an increase, so calling it "about even" matches what the plan can do; any amount owed, even $1, counts, because the plan can always add $1 a paycheck.
- `after` (what the changes lead to): null when some tax is `NEED_PAYCHECKS`. Otherwise `afterBack` = sum of max(0, -`balanceAfter`) over the taxes with -`balanceAfter` > `tolerance`; `after` = "EVEN" when `afterBack` = 0, else "REFUND".

#### 20.5.7 Federal Step 3 for next year (18.9 re-read)

The plan shows no Step 3 amount for Y + 1; the ruling of 18.9 and Next year 20 stands with its reason narrowed (Simple plan 10). `research/35` C1.4 answers one of 18.9's two missing claims: Pub 15 (2027 draft) "A Form W-4 for 2026 or earlier years remains in effect for 2027" (K6 page 27) and Pub 15-T (2027) "This method works for Forms W-4 for all prior, current, and future years" (K1 page 10). The other still has no source: the only text that tells a person to put a decrease amount on Step 3 is Pub 505 for withholding "figured based on a 2026 Form W-4", no 2027 Pub 505 exists (K8's draft slot is the 2026 edition; K10 lists no 2027 item), and the 2027 draft Form W-4 frames Step 3 as "Credits" with a Credits Worksheet (K4). Lowering an existing Step 4(c) amount needs neither claim (20.5.4), so it is shown.

Stays after `research/38` (Near zero 3). The new sources do not give the missing claim: Pub 505's decrease route is still the 2026 edition for a change "remaining in 2026" (V3 page 18), and the Estimator's "$0 refund" Step 3 is stated for the current year ("Check your withholding every January", V8; "you currently can't use this tool to estimate withholding on future income", V7; `research/38` section 9 item 4). So the plan still never adds to the Step 3 of a copied current form. How this differs from the button's Step 3 (21.3.1 steps 8 to 11): the button writes a new form whose every box it fills; its Step 3 is the credits entry the form asks for (Q1 page 2, V1 page 4), never more than the child tax credit and credit for other dependents the return expects (V10 (b)(2)(iv) "Any credit under section 24(a) that the employee reasonably expects to be able to claim"), and the balance only caps it. A decrease on a copied form would be sized to any excess, whatever its cause, which is the method that lacks a 2027 source.

#### 20.5.8 Large-extra warnings

Per working person with an `INCREASE` share on some tax: E_sum = sum over the five taxes of e_i (whole dollars); g = roundHalfUp(`salary` cents, P_i). First match, only when E_sum > 0: (1) every tax of the person's return that is applicable to the person is on the exact route, and E_sum x 100 + sum over those taxes of x_ij > g: NW7; (2) E_sum x 100 x 100 > `HELPER_EXTRA_WARN_PERCENT` x g: NW6. Neither changes an amount (Helper 6).

### 20.6 Output: `nextYearPlan`

Present on the next-year result exactly when the plan is requested (20.4). Every key shown is always present.

```
nextYearPlan: {
  returns: [ ReturnNext, ... ],            // one per return, index as the existing result
  persons: [ PersonNext | null, PersonNext | null ],   // by spouse index; null for a person not on the returns
  headline: { kind: "OWE" | "REFUND" | "EVEN" | "INCOMPLETE", owe: int, back: int,
              after: "EVEN" | "REFUND" | null, afterBack: int },
  warnings: [ strings ]                    // a set, as 16.9.1
}
PersonNext: { payChanged: bool, paychecks: int | null, tableN: 12 | 24 | 26 | 52 | null }
ReturnNext: { people: [ spouse indices ], fed: TaxNext, ny: TaxNext, nyc: TaxNext, yonkers: TaxNext, nj: TaxNext }
```

`afterBack` is 0 when `after` is not "REFUND". `tableN` is null unless `paychecks` is one of the six covered counts.

Changed by section 22 (22.6): on a return with a person whose fixed-percent option is on, its `ny` TaxNext gains `flatBlockedBy` and `flatBlockedSpouse`, `route` may be `FLAT`, `reason` may be `UNDER_A_STEP`, and that person's FieldNext gains `flat` and may have line `NY_FLAT_PERCENT`; on a return with a blank percent (22.5.3 step 6d) an `OVER_WITHHELD` may have `balanceAfter` below `balance`, and a `BALANCED` may carry a percent to set. With the option off nowhere, every key is as below (22.7 NF1).

TaxNext:

| Key | Type | Meaning |
|---|---|---|
| `status` | string | `NOT_APPLICABLE`, `NO_PLAN`, `BALANCED`, `INCREASE`, `DECREASE`, `OVER_WITHHELD`, `PAY_DIRECTLY`, `NEED_PAYCHECKS` |
| `reason` | string | `PAY_DIRECTLY`: `OUT_OF_STATE_EMPLOYER`, `ASK_EMPLOYER_YONKERS`, `NO_JOB_FOR_TAX`. `OVER_WITHHELD`: `SIMPLE_VIEW`, `NO_EXTRA_ON_FORM`, `UNDER_A_DOLLAR` (no cut the plan may make lowers the whole-dollar projection, 20.5.4 step 4). Every other status: `NONE` |
| `route` | string | `EXACT`, `SIMPLE`, `NONE` (`NONE` for `NOT_APPLICABLE` and `NO_PLAN`) |
| `exactBlockedBy` | string or null | 20.4.3 codes; null when the exact route is available or the tax is `NOT_APPLICABLE` |
| `exactBlockedSpouse` | 0, 1 or null | the person the code is about; null with a null code or `NO_TABLES` |
| `simpleBlockedBy` | string or null | `PAY_CHANGED`, `PRIOR_WITHHELD_BLANK`; null when available or `NOT_APPLICABLE` |
| `tax` | int | T_j |
| `projected`, `balance` | int or null | 20.5.2; null for `NOT_APPLICABLE` and `NO_PLAN` |
| `balanceAfter` | int or null | 20.5.3 to 20.5.5; `balance` for `OVER_WITHHELD`; 0 for `PAY_DIRECTLY` and `BALANCED`; null for `NOT_APPLICABLE`, `NO_PLAN`, `NEED_PAYCHECKS` |
| `tolerance`, `readingGap`, `directPayment` | int | 20.5.2, 20.5.3; 0 where not set |
| `dueDate` | string or null | `PAY_DIRECTLY` only |
| `people` | array, one per person of `ReturnNext.people`, same order | FieldNext |

FieldNext: `spouse` (0 or 1); `line` (`W4_STEP4C`, `IT2104_LINE3`, `IT2104_LINE4`, `IT2104_LINE5`, `NJW4_LINE5`, or `NONE`: not "NONE" exactly when `add` > 0 or `write` is not null); `share` (s_i or x_i of the split whenever 20.5.3 or 20.5.4 made one, including `UNDER_A_DOLLAR` and a person whose cut_i became 0 in 20.5.4 step 2; else 0); `paychecks` (P_i, 0 when blank or not working, and 0 in every row of a `NOT_APPLICABLE` tax); `add` (int, simple-route increase, else 0); `current`, `write` (int cents or null: exact-route `INCREASE` or `DECREASE` for a person with e_i > 0 or final cut_i > 0, else null). Every other amount is whole dollars.

Warnings (exact strings; the page rewrites each, section 11):

| Code | Fires | String |
|---|---|---|
| NW1 | 20.4.1 | `<tag> next-year <path> is not a number; left blank.` |
| NW2 | 20.4.1 | `<tag> next-year <path> was negative; set to 0.` |
| NW3 | 20.4.1 | `<tag> next-year paychecks must be a whole number from 1 to 366; left blank.` |
| NW4 | 20.4.1 | `<tag> next-year <path> is not valid; that form is not used.` |
| NW5 | 20.4.1 | `withholdingPlan.extraShareA must be between 0 and 1; set to <v>.` (the PW9 string) |
| NW6 | 20.5.8 | `<tag> extra withholding is more than half of each paycheck.` (the PW11 string) |
| NW7 | 20.5.8 | `<tag> extra withholding plus what is already withheld is more than each paycheck; an employer cannot withhold more than the pay, so pay the rest directly.` (the PW12 string) |

### 20.7 Parameters

- `PARAMS[2027].provisionalItems` gains, after item 22, item 23: "New Jersey withholding tables for 2027 not published; the tables in use since October 1, 2020 are used" (section 19.11 status of `nj.allowance` and `nj.rates`; K23; `research/35` A3). It is shown whatever the route, like every item (18.11 P4).
- `PARAMS[year].paycheck.samePayTakesOutLess` (page only; no build output reads it): `true` for 2027, the direction of the simple route's error at the same pay and the same forms. Source: federal, every 2027 table threshold is higher at the same rates, so the 2027 amount is lower at every adjusted annual wage above the first bracket (`research/35` answer 1, B1.4); New York State, 2027 rates fell and brackets did not move (answer 2, B2.4: lower by $0.43 to $24.28 a paycheck in the tested grid); New York City, Yonkers nonresident and New Jersey, the same tables (answers 3 to 5). 2026: `null` (no research compares 2026 with 2025 paychecks). Note on New York: on the two recapture lines (single line 9, married line 10) the 2027 amount is above 2026 by at most a few cents at the top of the line (biweekly single 2027 505.96 + 1,922.99 x .1187 = 734.22 against 2026 514.19 + 1,922.99 x .1144 = 734.18); the page wording says "can take out slightly less", not "always".

### 20.8 Page

#### 20.8.1 Placement and heading

| # | Rule |
|---|---|
| S1 | Its own navigation item "Plan for next year", after "Full breakdown" (`CATEGORIES` gains an entry after `full`). Before it, a divider "<Y> ends here". The W-4 helper section leaves "Taxes already paid" |
| S2 | Heading "Plan for <Y + 1>", with " (provisional)" and the closed "Not yet published for <Y + 1>" list exactly as 18.11 P4 (the list now includes item 23). Under it: "Two questions. Uses everything you already entered." P5 of 18.11 applies (no `PARAMS[Y + 1]` or a thrown next-year call: "A plan for <Y + 1> is not available in this version."; the catch-up that stayed usable then was removed from the page 2026-12-16, 20.8.5) |
| S3 | (Superseded by 20.8.11, OS19.) Order on the page: Question 1, Question 2, "Your forms" (closed; titled "For an exact plan: copy from your current forms" before section 21, changed by section 21, 21.5 L1), "Optional: fix the rest of <Y> too" (closed; removed 2026-12-16, 20.8.5), "Your plan for <Y + 1>" (the result), "More" (closed). Each question and form shows one row per person in `w4People` ("You", "Spouse"; one-person statuses "You" only); nothing for a person with `workState` "none" Changed by 20.8.10 K1 (Shorter plan step): Question 1, Question 2, the button "Work it out for me" with its hint and "Clear", "Your plan for <Y + 1>" (with the closed "Compare with <Y>" section inside it where 20.8.8 places it, when CY1 shows it), "More", then "Your forms" last. |

#### 20.8.2 Questions and forms

| # | Rule |
|---|---|
| S4 | (Partly superseded by 20.8.11, OS19.) Question 1: "Do you expect your pay to change in <Y + 1>?" Per person: a slider with a minus and a plus button and a box "<Y + 1> pay" for the exact figure. The slider runs from -40% to +40% of this year's salary in steps of 1%; position k gives pay = salary + sign(k) x 500 x roundHalfUp(abs(k) x salary, 50,000) dollars (the change rounded to $500, as the mock); the buttons move k by one. Typing a figure sets the pay to it exactly and moves the slider to the nearest whole percent, held to -40 to 40. Shown beside it: "No change" when the pay equals this year's salary, else "+$X (+Y%)" or "-$X (-Y%)", X the dollar change and Y = 100 x abs(change) / salary rounded half up to one decimal. With a salary of 0 the slider is not shown, only the box. The box is saved only when it differs from this year's salary; a value equal to it is cleared. Hint under both people: "Slide, tap + and -, or type the exact figure." Changed by 20.8.10 K6: this hint is the only one under Question 1 (the donations slider has none, A5), and from 600 px wide the change and the box sit on the slider's line. |
| S5 | (Superseded by 20.8.11, OS19.) Question 2: "How many paychecks will you get in <Y + 1>?" One whole-number box per person, 1 to 366. Hint: "12 monthly, 24 twice a month, 26 every two weeks, 52 weekly. 27 or 53 if <Y + 1> has one extra payday." |
| S6 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) (Partly superseded by 20.8.11, OS19.) "For an exact plan: copy from your current forms", closed, one block per person. It opens by itself when that person's pay is moved away from this year's (and stays as the person leaves it after that). Intro: "Needed when your pay changes. Copy each form as it is now, before any change for the rest of <Y>, and leave a box empty if its line is empty." Blocks per person, only those that apply: Form W-4 (every working person); Form IT-2104 (`workState` "NY"); Form NJ-W4 (`workState` "NJ"); one other-state question (below). Changed by section 21 (21.5): the section is titled "Your forms" with a sub-line, the button "Work it out for me", its hint and "Clear" sit at its top, and the intro becomes "Copying instead? ..."; the auto-open rule stays Changed by 20.8.10 K1 and K7: "Your forms" is the last part of the step, below the result, and its one sub-line carries the copying intro. |
| S7 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) Each form is one grid under its heading ("Form W-4", "Form IT-2104", "Form NJ-W4"): four columns wide, two on a phone; every label sits above its box as the line number on one line and its plain words under it (wrapping on a phone, never cut short), and the boxes of a row line up at the bottom; status choices span two columns. A line's printed words that the label leaves out go in the box as placeholder text and in its title; a shortened choice keeps the form's full words as its title. A couple's two blocks are stacked, each under a "You" / "Spouse" bar. Form W-4 boxes (name = number, then words; New forms 14, from `research/35` C1 and `research/36` 2.1 to 2.3, words true of the 2026 form and the 2027 draft): "Step 1(c), filing status" ("Check your anticipated filing status") with the three status words of 20.3, shown as "Single or separate", "Married jointly", "Head of household"; "Step 2(c), only two jobs" ("If there are only two jobs total, you may check this box") Not checked / Checked; "Step 3, dependents and other credits" (2026 "Claim Dependent and Other Credits", 2027 "Credits", both with 3(a) children and 3(b) other dependents); "Step 4(a), other income"; "Step 4(b), deductions"; "Step 4(c), extra withholding" ("Extra withholding", both editions). Form IT-2104 (`research/35` C2): "Status" with the three status boxes ("Single or head of household", "Married", "Married, single rate" for "Married, but withhold at higher single rate"); "Line 1, allowances"; "Line 3, extra state amount" (title "New York State amount"); at a NYC home also "Line 2, city allowances" and "Line 4, extra city amount" (title "New York City amount"); at a Yonkers home also "Line 5, extra Yonkers amount" (lines 3 to 5 are "additional withholding per pay period"); at a NJ home "IT-2104.1 Part 1, share of work in New York State" (placeholder "100, all in New York State"; title "Form IT-2104.1, Part 1: percent of your work in New York State. Blank means all."); for a Yonkers worker "IT-2104.1 Part 3, share of work in Yonkers" (placeholder "100, all in Yonkers"; title likewise) (K19 "% of my services ... performed within"). Form NJ-W4 (`research/35` C3): "Line 2, filing status" with the five filing boxes, shown as "1. Single", "2. Married, joint", "3. Married, separate", "4. Head of household", "5. Surviving partner", each titled with the form's words (`research/35` C3); "Line 3, rate letter" None, A, B, C, D, E; "Line 4, allowances"; "Line 5, extra amount" (title "Additional amount you want deducted from each pay"). The same names are used in S10 and 21.6 R5, so a line has one name everywhere Changed by 20.8.10 K3 and K4: a label is the line number and its words on one line, wrapping only when it does not fit, with no empty second line kept; the boxes of a row still line up at the bottom. From 900 px wide a couple's two blocks sit side by side, each grid two columns wide. |
| S8 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) Other-state question, a two-answer choice No / Yes, blank until answered. NJ home and `workState` "NY": "Does your New York employer take New Jersey tax out of your pay?" New York home (NY, NYC, Yonkers) and `workState` "NJ": "Does your New Jersey employer take New York tax out of your pay?" (one answer for every New York tax that is optional for the person, 16.5). Hint: "Look for it on your pay stub." Reason (Simple plan 11): no source says how much a New York-only employer takes out for New Jersey (open point 19.13 item 6), and the household's withheld total cannot show whose employer took it (20.4.3); "No" is a fact the person reads off the stub, and the error if the employer starts taking some out next year can only give a refund |

#### 20.8.3 Result

| # | Rule |
|---|---|
| S9 | (Changed by 20.8.8: the headline sentence is now S29, the small line under the table; the big answer S27 leads the result.) Title "Your plan for <Y + 1>". Headline by `headline.kind`: `OWE` "If you change nothing, you would owe about $<owe> for <Y + 1>."; when `back` > 0 too, one sentence that names the taxes: "If you change nothing, you would owe about $<owe> in <taxes with `balance` > 0> tax for <Y + 1> and get about $<back> of <taxes with `balance` < 0> tax back." (names in tax order, mid-sentence form: "federal", "New York State", "New York City", "Yonkers", "New Jersey"; joined "A, B and C"). `REFUND` "If you change nothing, you would get about $<back> back for <Y + 1>." `EVEN` "If you change nothing, you would come out about even for <Y + 1>." `INCOMPLETE`: no headline; "To see your plan for <Y + 1>, fill in:" and the list of S12. Then by `headline.after`: "EVEN" with some field to change or pay directly: "Make these changes and you come out about even."; "REFUND": "After these changes you would still get about $<afterBack> back." (with "of <taxes with -`balanceAfter` > `tolerance`> tax" before "back" when the headline names the taxes) Nothing to change at all: "You can leave your forms alone." In "new" forms mode the headline is 21.6 R1 to R3's (changed by section 21) |
| S10 | (Changed by 20.8.8 S30: laid out as rows.) "What to write on each form, per paycheck:" Then per person in `w4People` ("You", "Spouse"): one entry per FieldNext with line not "NONE", in tax order, each with three parts: the form ("Form W-4 (federal)", "Form IT-2104 (New York)", "Form NJ-W4 (New Jersey)"), the field by its S7 name (`W4_STEP4C` "Step 4(c), extra withholding"; `IT2104_LINE3` "Line 3, extra state amount"; `IT2104_LINE4` "Line 4, extra city amount"; `IT2104_LINE5` "Line 5, extra Yonkers amount"; `NJW4_LINE5` "Line 5, extra amount"; `research/35` C1 to C3; New forms 14), and the value: simple route "what is there now + $<add>", exact route "write $<write>" (dollars; cents shown only when `write` is not a whole dollar). A person with no entry: "Nothing to change." In "new" forms mode replaced by the entries list of 21.6 R4 to R8 (changed by section 21) |
| S11 | (Changed by 20.8.8 S32: these lines are now in "More", except `NEED_PAYCHECKS`, which joins the fill-in list of S27.) Per tax, under the people, only where it applies: `PAY_DIRECTLY` the 18.11 P7 text, with the reason's note of 16.14 (out-of-state employer, Yonkers). `OVER_WITHHELD` by reason: `SIMPLE_VIEW` "<Tax>: to take out about $<-balance> less, copy your current forms below."; `NO_EXTRA_ON_FORM` "<Tax>: your form has no extra amount to lower, so the $<-balance> comes back when you file."; `UNDER_A_DOLLAR` "<Tax>: the $<-balance> is too small to change per paycheck, so it comes back when you file."; and for `fed`, the Step 3 note of 18.11 P15. `DECREASE` with `balanceAfter` below -`tolerance`: "<Tax>: this lowers the extra to $0; about $<-balanceAfter> more than needed is still taken out." `NEED_PAYCHECKS`: "Enter how many paychecks <person> will get in <Y + 1>." In "new" forms mode `NO_EXTRA_ON_FORM` reads as 21.6 R9 (changed by section 21) |
| S12 | `NO_PLAN`, per tax, from the two blocked-by codes (person named by `exactBlockedSpouse`, "you" or "your spouse"): `simpleBlockedBy` `PAY_CHANGED` with `exactBlockedBy` `FORMS_MISSING`: "<Tax>: copy <person's> <form> into "Your forms" below."; for a tax with the other-state question instead of a form: "<Tax>: under "Your forms" below, say whether <person's> <state> employer takes <Tax> tax out of <your / that> pay." (joint: when that person's pay did not change, add "The tax already taken out is one total for both of you, so each of you needs the form.") `PAYCHECKS_MISSING`: "Enter how many paychecks <person> will get." `PAYCHECKS_NOT_COVERED`: "The exact plan works for 12, 24, 26 or 52 paychecks (27 or 53 in a year with an extra payday)." `FORM_ENTRY_INVALID`: "Check <person's> <form>; one entry is not valid." `OTHER_STATE_TAX_TAKEN_OUT`: "<Tax> for <person> is not covered when pay changes: no rule says how much a <state> employer takes out for <Tax>." `YONKERS_LOW_PAY`: "Yonkers tax is not covered below about $30,000 a year of Yonkers pay: employers may figure it two ways that differ there." `NO_TABLES`: "The exact plan is not available for <Y + 1>." `simpleBlockedBy` `PRIOR_WITHHELD_BLANK` (pay unchanged): "<Tax>: enter the <Tax> income tax taken out in <Y> under "Tax already taken out", or copy your forms into "Your forms" below." Section 21 renamed the section in these texts from "For an exact plan" to "Your forms"; "new" forms mode uses 21.6 R10 (changed by section 21) |
| S13 | (Superseded by 20.8.12, Advanced removed.) Who takes the extra (joint, two people in `w4People`): one choice under the people, "Split by pay", "All on you", "All on your spouse" or a percentage, the existing `withholdingPlan.extraShareA` box (section 16.14) moved here; shown only when some tax has two people with a share above 0, or the box holds a value. (The catch-up that also read it was removed from the page 2026-12-16, 20.8.5.) |
| S14 | Warnings: NW1 to NW7 rewritten in plain words and pointed at the plan's own boxes (section 11, `WARNING_REWRITES`, `WARNING_KINDS`) |

#### 20.8.4 Lines that state the routes' limits (only when they apply)

(Changed by 20.8.8 S32: every line below is now listed under "Notes on this plan" in "More"; none stays under the result.) Under the result, the lines of S11 and the large-extra warnings (S14), then S15 or S16, then the first sentence of S21, in that order; at most three are shown and the rest go first in "How this was figured" under "More" (S24), followed by S17, S19, S20 and the second sentence of S21.

| # | When | Text |
|---|---|---|
| S15 | some tax on the simple route, `samePayTakesOutLess` true | "Based on the tax taken out in <Y>. New <Y + 1> tables can take out slightly less at the same pay, so you could owe a little; copy your current forms below for an exact number." |
| S16 | some tax on the simple route, `samePayTakesOutLess` null | "Based on the tax taken out in <Y>. <Y + 1> paychecks can take out more or less at the same pay; copy your current forms below for an exact number." |
| S17 | some tax on the simple route | "If you got 27 paychecks every two weeks or 53 weekly in <Y> and get one fewer in <Y + 1>, about one paycheck's tax less is taken out." (the count of <Y> is not asked) |
| S18 | under "Tax already taken out" (section `sec-withheld`), replacing the hint "Year to date, from your last pay stubs." | "For all of <Y>: the year-to-date amounts on your last <Y> pay stub, or your W-2. The plan for <Y + 1> uses these." (Simple plan 12: the simple route needs full-year amounts; an amount for part of the year makes the plan ask for more than needed, which comes back as a refund) |
| S19 | some tax on the exact route with `readingGap` > 0 | "Employers can figure <tax names> tax in slightly different ways. The plan uses the way that takes out less, so you may get up to about $<sum of readingGap> back." (the two ways: rounding to the dollar, the IT-2104 "higher single rate" box, New Jersey pre-tax benefit plans; named here, not on the page) |
| S20 | some tax on the exact route | "Your employer may round cents differently; this can change the year by about $1 for each tax." (open points 19.13 items 1, 2, 4: at most 1 cent a paycheck, under $1 over 53 paychecks) |
| S21 | some field to change | "Give the new forms to your employer before your first <Y + 1> paycheck. A form for next year does not change this year's pay (Pub 15 2027 draft, K6 page 27), and an employer must start it by the first pay period ending 30 days after getting it (section 16.14)." |

#### 20.8.5 "Optional: fix the rest of <Y> too" (removed from the page 2026-12-16)

**Removed (Catch-up removed, 2026-12-16).** The owner asked to remove this section to keep the page simple. The page no longer shows the fold, its pay stub boxes (how often paid, paychecks left, per tax so far and on the latest paycheck, pay per paycheck, paychecks before a new form starts), its result, its copy button or its notes; no hint, warning, check or "More" note points at them; and the page never sends `spouses[i].paystub` or, for the current year, `withholdingPlan` (18.5 C1 no longer applies on the page). The section summary of "Plan for next year" reads only the plan for next year. The pay stub entries in saved data and in export files are kept as they are: they load without error, stay in saved data and are written to the export file unchanged (20.8.7, `docs/export-format.md`), but are never shown or sent. Section 16 stays in the engine and its tests. Rows S22 to S23 below are the rules as they were, kept for the record:

| # | Rule |
|---|---|
| S22 | (Removed 2026-12-16, see above.) The catch-up of section 16 as 18.11 P13 describes it, unchanged in its computation, moved into this closed section and renamed. Hint: "Fill this in to also see what to change now so <Y> comes out even." It holds every pay stub box: how often paid, paychecks left, per tax so far and on the latest paycheck, and its Fine-tune (pay per paycheck, paychecks before a new form starts). These are the **catch-up boxes**; 18.5 C1 sends a current-year stub only when one of them holds an entry (S22a). Every section 16.14 note, the projected line and the copy button stay |
| S22a | (Removed 2026-12-16.) How often paid alone is never an entry of this section (Pay stub warning 1). A person's section is **started** when some catch-up box other than how often paid holds an entry for that person. Only for a started person: the current-year call gets `spouses[i].paystub` (18.5 C1), so only then can the result and the helper's warnings (PW2 and the rest of 16.9.4) show for that person; and only a started person's boxes are counted in the closed title, "Optional: fix the rest of <Y> too (<n> boxes filled in)", where n counts every filled catch-up box of the started people, how often paid included (no count when nobody has started). A lone how often paid stays in its box, in saved data and in the export file (`paystub.frequency`) exactly as before, and is sent with the stub once the person fills another catch-up box. The other catch-up boxes all count: none has a default (the pay per paycheck figure from the salary is placeholder text, never a value), and no control sets one; a carried-over amount in the latest-paycheck or pay per paycheck box is a typed number the person sees in this section |
| S23 | (Removed 2026-12-16.) Its January note becomes: "In January, take this extra back off and make the changes of the plan for <Y + 1> above." (the simple route says "what is there now + $X" about the line before any catch-up change; the exact route's "write $X" is a whole value and needs no undo). With no plan (S2, P5): section 16.14's "In January, give your employer a new form again. These amounts are too high for a whole year." |

#### 20.8.6 "More" (closed)

| # | Rule |
|---|---|
| S24 | (Superseded by 20.8.12, Advanced removed.) (Changed by 20.8.8 S32: the notes it took from 20.8.4 are now under "Notes on this plan", above it.) "How this was figured": per return and tax not `NOT_APPLICABLE`: "<Tax>: tax for <Y + 1> $<tax>; on track to be taken out $<projected> (from your forms / from the tax taken out in <Y>); paychecks <P> (a couple: you <P_1>, your spouse <P_2>)." Then the notes 20.8.4 moves here (lines past the first three, S17, S19, S20, the second sentence of S21) when they apply, and "Each paycheck is your <Y + 1> pay divided by your paychecks; 401(k), health and other amounts taken from pay are spread the same way." In "new" forms mode the notes M1 to M4 of 21.7 follow (changed by section 21) |
| S24a | (Superseded by 20.8.12, Advanced removed.) **One fixed amount per paycheck** (New forms 15). In "How this was figured", after S24's per-tax lines and in both forms modes, one line per return r and tax j in `ny`, `nyc`, `yonkers`, `nj` (that order) when all hold: j is not `NOT_APPLICABLE`; T = TaxNext `tax` > 0; E_j (20.5.2) has exactly one person i; and that person's FieldNext `paychecks` P > 0 (20.6: 0 when Question 2 is blank). Text: "<Tax>: if your payroll lets you set one fixed amount per paycheck in place of the usual amount, $<ceil(T / P)> a paycheck covers the year ($<T> over <P> paychecks, rounded up)." <Tax> by S9's names; amounts in whole dollars (T is whole dollars, 20.6), so ceil(T / P) x P >= T and the year is covered, by less than one dollar a paycheck more than T. Then, once, when at least one such line shows: "A fixed amount does not follow a raise or a bonus; change it when your pay changes." Not for `fed`: Form W-4 has no entry that replaces the computed amount with a fixed one (its only dollar entry per paycheck, Step 4(c), is added to it, 20.5.1). Not when E_j has two people: the household tax T cannot be divided between two fixed amounts without a rule the plan does not have (the 16.7.4 split is of an extra amount, not of the whole tax). Not when E_j is empty (nobody has a form for j; the tax is paid directly) or P is 0. Arithmetic on `nextYearPlan` values the page already reads; no engine change. A person for whom j is optional and whose employer takes some out (`otherStateTax` "yes") is not counted: the line then covers the year on its own, and anything that employer also takes out comes back |
| S25 | (Superseded by 20.8.12, Advanced removed.) "Not yet published for <Y + 1>": the list of S2 (also shown under the heading) |
| S26 | (Superseded by 20.8.12, Advanced removed.) "What this plan does not cover": "A child who moves into an older age group in <Y + 1>." (18.11 P2); "Extra Social Security from two employers in <Y + 1>; the plan may take out a little more than needed." (18.4 I4); "Other amounts you entered (401(k), health, investments and the rest) are taken to stay the same in <Y + 1>."; "Bonuses and other pay outside the regular paycheck."; "A second job for one person."; "Paychecks paid before your new form starts."; "Yonkers tax for Yonkers pay below about $30,000 a year, on the exact plan."; "The New Jersey tax a New York employer takes out, when it takes some."; "New York's limit for dependent care money, if your employer uses it: it can only take out more, which comes back." (open point 19.13 item 9); and the 16.13 notes M2 to M5 and the 16.14 notes on employer agreement, out-of-state employers, Yonkers, "never a total" and never allowances, as 18.11 P11 lists them |

#### 20.8.7 Saved data and export

- New boxes are saved per year with the selected year Y's entries and exported under `you.nextYear` and `spouse.nextYear` (`docs/export-format.md`): `pay`, `paychecks`, `w4.*`, `it2104.*`, `njw4.*`, `otherStateTax`. Format stays 1; fields are only added; `STORAGE_VERSION` stays 3. `priorSalary` and `priorWithheld` are not saved: they are this year's `salary` and `withheld`.
- Old files and old saved data load unchanged. `nextYear.checksBeforeChange` (18.11 P14) is kept in the file and in saved data and restored, but no longer sent (the plan counts every paycheck; S26). The pay stub fields (`paystub.frequency`, `paystub.payPerCheck`, `paystub.withheldPerCheck.*`, `paystub.checksLeft`, `paystub.checksBeforeChange`, `paystub.withheldToDate.*`) keep their meaning and fed only the catch-up; since the catch-up was removed (2026-12-16, 20.8.5) they are kept in saved data and in the file, restored and written again unchanged, but never shown or sent. `withholdingPlan.extraShareA` keeps its meaning and feeds the plan for next year (S13, 20.3 I7).
- Changed 2026-12-18 (20.8.11 OS8, Preview 3): `you.nextYear.formsMode` is written as `"new"` (as before) or as `"current"` when no box B5 empties holds an entry, never as `"auto"`; in "auto" mode the form boxes are not written. So every file written before keeps its bytes.
- Added 2026-12-18 (20.8.11 OS3b): `you.nextYear.healthPerPaycheck` and `spouse.nextYear.healthPerPaycheck`, the typed per-paycheck health plans figure, written only while typed; format stays 1, `STORAGE_VERSION` stays 3.
- Added 2026-12-16 (20.8.9): each amount box of 20.8.9 is saved per year with Y's entries, only while it differs from its default, and exported as `nextYear.donations`, `nextYear.dcfsa.amount`, `you.nextYear.k401`, `you.nextYear.healthFsa`, `you.nextYear.hsa` and the same three under `spouse.nextYear` (`docs/export-format.md`). Format stays 1; `STORAGE_VERSION` stays 3. Old files and old saved data have none, so every amount starts at its default.
- Changed by section 21 (21.8): the forms mode is saved per year and exported as `you.nextYear.formsMode` (`"current"` or `"new"`, written only when "new", never sent to the engine); format stays 1.

#### 20.8.8 Simpler result (Simpler result 1 to 7)

Added 2026-12-16. The owner: "the plan for 2027 is still too long. it needs to be simpler. it needs to be clear what my tax refund/owed will be in 2028 with the generated numbers". The layout is the owner-approved mock (`.claude/output/tax-calc/simple-plan-result-mock.html` in the owner's workspace; its numbers are invented). Page only: no engine change, no new input or output key, the export format and the input sent are unchanged. Every number below is read from `nextYearPlan` (20.6) or is a sum of its whole-dollar amounts. It changes S9, S10, S11, 20.8.4, S24 and, in "new" forms mode, R2, R4, R8, R9, R11, R13 (each row is marked). S12, R1, R10, R12 (what to fill in) are unchanged and stay in view. The pay questions (S4, S5, the sliders with their buttons and exact pay boxes) are unchanged and stay in view; the result follows every change to them at once (Simpler result 7).

Order under "Your plan for <Y + 1>": R12 (when it applies), the big answer (S27) or the fill-in list (S12, R1), the table (S28), the line about changing nothing (S29), the short form list (S30) with "Show every box" (S31), R8, S13, and then "More" (S32, S24 to S26). Since 20.8.10 K5, R8 shares one line with S30's last sentence; "Your forms" follows "More" (K1). Changed by section 23: the closed section "Compare with <Y>: what your forms probably looked like" (CY2) sits after R8 and before S13, when CY1 shows it.

| # | Rule |
|---|---|
| S27 | (Label, amount words and place of the sentence superseded by 20.8.11 OS4; shown-when condition widened by OS9a.) **The big answer.** Shown exactly when every tax that is not `NOT_APPLICABLE` has `balanceAfter` not null (no `NO_PLAN`, no `NEED_PAYCHECKS`) and, in "new" mode, R1 does not stop the result. Otherwise no big answer, no table: the fill-in list of S12 (or R1) shows as today, with the `NEED_PAYCHECKS` lines of S11 ("Enter how many paychecks <person> will get in <Y + 1>.") added to it, under "To see your plan for <Y + 1>, fill in:". For each return r: A_r = sum of `balanceAfter` over r's taxes (whole dollars; above 0 owed, below 0 comes back); P = sum of `directPayment` over every `PAY_DIRECTLY` tax of every return. **Label**: "new" mode "When you file your <Y + 1> taxes in <Y + 2>, with the forms below"; "current" mode with some field to change (S10) or P > 0 "When you file your <Y + 1> taxes in <Y + 2>, after these changes"; "current" mode with neither "When you file your <Y + 1> taxes in <Y + 2>, with your forms as they are". Married filing separately: "When you each file ..." and the same endings. **Amount**: A = 0 "About $0"; A < 0 "About $<-A> back"; A > 0 "About $<A> owed". One amount for joint, single and head of household; for married filing separately one line per return, "Your return: About ..." then "Your spouse's return: About ..." (two returns are filed and paid separately, so their amounts are never added). **Sentence**, one, over all returns: a prefix when P > 0, "After you pay $<P> of <names> tax directly during <Y + 1>, " (<names> the `PAY_DIRECTLY` taxes, S9's mid-sentence names joined as S9), then the first that applies: some A_r > 0 "you would pay what is owed when you file."; every A_r = 0 "you would neither owe nor get money back."; `headline.after` "REFUND" "more <names> tax is taken out of pay than needed; the notes below say why." (Near zero 5: for federal in "new" mode, R9 says why: extra Medicare, credits paid back, or Step 3 at its limit. State allowances 2 and 5: for New York and New Jersey in "new" mode too: the worksheet count, the job taking out no tax, one more allowance leaving tax to pay, or line 4.) (<names> the taxes with -`balanceAfter` > `tolerance`, as R2); otherwise "this is as close to even as whole dollars per paycheck allow." (every refund is within its `tolerance`, 20.5.6), except on a return with the fixed-percent option, where 22.8 P13 picks the words by where the refunds come from. The first letter is a capital. |
| S27a | Why `balanceAfter`: it is the outcome after every change the plan lists (20.6: after the `write` or `add` of 20.5.3, after the cut of 20.5.4, 0 after the direct payment of a `PAY_DIRECTLY` tax), so it is what the person sees at filing with the listed forms and payments. In "new" mode the listed entries carry every `write` (R6), so the forms below are the forms counted (R3). Why the exact sum and not `headline.after` alone: `headline.after` calls a refund up to `tolerance` "even"; the big answer shows the sum, so it is never "$0" while a tax still comes back, and the sentence says the refund is the smallest whole-dollar amounts per paycheck can reach. By 20.5.3 to 20.5.5 `balanceAfter` is never above 0, so "owed" does not occur with today's rules; the wording exists so the page can never show "$0" or "back" for a sum above 0. |
| S28 | **The table**, under the big answer, one row per tax that is not `NOT_APPLICABLE`, in tax order, named as S9's capitalized names ("Federal", "New York State", "New York City", "Yonkers", "New Jersey"). Columns: "Tax" (the name; for a `PAY_DIRECTLY` tax a second line "Pay $<directPayment> directly"); "Tax for <Y + 1>" = the shown tax S (S28b; `tax` before 2026-12-16); "Taken out of pay" = S - `balanceAfter` - `directPayment`; "In <Y + 2>" = `balanceAfter`, shown "$0", "$<-balanceAfter> back" or "$<balanceAfter> owed". A last row "Total" adds each column; its "In <Y + 2>" cell is A_r, the big answer. Married filing separately: the rows of each return under a row "Your return" or "Your spouse's return", each with its own "Total" row, and no total across returns. Whole dollars. Proof that "Taken out of pay" is what the forms take out after the changes: `INCREASE` (20.5.3) new `projected` = `projected` + sum of e_i x P_i = T - `balanceAfter`; `DECREASE` (20.5.4) `balanceAfter` = T - new `projected`; `OVER_WITHHELD` `balanceAfter` = `balance` = T - `projected`; `BALANCED` `projected` = T; `PAY_DIRECTLY` `balanceAfter` 0 and `directPayment` = `balance` = T - `projected`. So with S = `tax` the column is the new `projected` in every case, 0 or more, and each row reads tax = taken out of pay + paid directly + in <Y + 2>. |
| S28b | **The shown tax S** (Plan tax 1, 2026-12-16): the same figure the full breakdown shows for that tax, read from the values of the next-year call (18.3) for return r (`returns[r].values` for married filing separately, else `values`): federal `fed_total_tax`; New York State `ny_tax`; New York City `nyc_tax`; Yonkers `yonkers_tax`; New Jersey `nj_total_tax`, each rounded half up to whole dollars. For the four state and local taxes S equals `tax` (20.6). For federal, `tax` is `fed_total_tax` - `fed_addl_medicare_withheld` - the extra Social Security credit (section 17; always 0 next year, 18.4 I4), so S - `tax` = the extra Medicare tax an employer takes out of pay plus that credit, D >= 0. "Taken out of pay" stays S - `balanceAfter` - `directPayment`, so it is the new `projected` + D: it now includes the extra Medicare tax taken out of pay, and every row still reads tax = taken out of pay + paid directly + in <Y + 2>. The "Total" row adds the shown cells, so it adds up the same way. The big answer, the "In <Y + 2>" column, the sentence and every form box are unchanged (`balanceAfter`, `directPayment` and the FieldNext values are read as before). When D > 0 for some row, "Notes on this plan" in "More" (S32) gets one line: "Federal: the tax here is the full federal income tax, as in the full breakdown; taken out of pay includes about $<D> of extra Medicare tax, which an employer must take out of pay above $<`PARAMS[Y + 1].fed.addlMedicareWithholdThreshold`>." (summed over returns; when the credit part is not 0 the words "and the credit for extra Social Security" follow "extra Medicare tax"). Under the table, one line in both forms modes: "The tax here is figured with <Y + 1> rules on the pay you expect in <Y + 1>, so it can differ from the <Y> amounts in the full breakdown." Reason: the owner compared the plan's federal tax with the full breakdown and found them different in kind; the plan's `tax` is what the forms must cover, while the reader expects the tax itself. |
| S29 | (Moved to "Notes on this plan" by 20.8.11 OS4.) **If nothing changed.** One small line under the table (or under the fill-in list): "current" mode, when `headline.kind` is not `INCOMPLETE`: S9's headline sentence, unchanged ("If you change nothing, you would owe about $<owe> for <Y + 1>." and the other forms of S9). Not in "new" mode: the boxes then hold the new forms, so what the current forms would give is not known (R3). |
| S30 | (Partly superseded by 20.8.11, OS19.) **The short form list.** "current" mode: "What to write on each form, per paycheck:" and S10's entries, unchanged in content, one row per entry: the form name once per form, then the field name and the value, the value in bold. "new" mode: "Hand in new forms with these entries:" and, per person and per form in R4's order, only the entries with a real value: a status or filing box that is chosen (W-4 Step 1(c), IT-2104 "Status", NJ-W4 line 2); Step 2(c) when checked; an NJ-W4 rate letter when chosen; an allowance line above 0; a money line above $0 (R6 applied); and an extra-amount line whose FieldNext has `write` not null, shown even at $0. The extra-amount lines (W-4 Step 4(c), IT-2104 lines 3, 4, 5, NJ-W4 line 5) are bold, "$<n> per paycheck". IT-2104.1 is listed only when a percent box is below 100 (R7's "your own entry" text). Labels and values are R5's. Under a person's Form W-4, R14's sentence when it applies. Under the list, once, when some entry was left out: "Boxes not listed stay empty or 0. "Show every box" lists them all." Changed by 20.8.10 K5: with two people in `w4People`, "new" mode shows one table with a column per person (K5). |
| S31 | (Superseded by 20.8.12, Advanced removed.) (Partly superseded by 20.8.11, OS19.) **"Show every box"**, "new" mode only: a closed fold under the short list holding the full list of R4 to R7 exactly as before (every entry shown, R4's Step 3 text for the other form, R7). Closed by default; its open state is kept while the page is open, like the other folds. Nothing of R4 to R7 is lost. |
| S32 | (Superseded by 20.8.12, Advanced removed.) (Partly superseded by 20.8.11, OS19.) **Into "More".** Every line of 20.8.4 (S11's lines except `NEED_PAYCHECKS`, the large-extra warnings of S14, S15 or S16, S17, S19, S20, both sentences of S21), R9 (S11 in "new" mode) and R13 are listed first in "More", under the heading "Notes on this plan", in 20.8.4's order; the three-line limit of 20.8.4 no longer applies (nothing of 20.8.4 stays under the result). Then S24's "How this was figured" without the notes S24 moved there (they are now under "Notes on this plan"), S24a, 21.7 M1 to M5, S25 and S26 as before. "More" keeps its short title and is closed by default. In "new" mode with R1 stopping the result, "Notes on this plan" holds R13 only (as before, no route lines show under an unfinished result). |
| S33 | Phone width (360 px): the big answer, the table and the short list fit without sideways scrolling; the table's tax names wrap and its amounts do not. |
| S34 | **State allowances and the rate letter** (State allowances 1 to 6, "new" mode). The short list (S30) shows IT-2104 lines 1 and 2 when above 0 ("Line 1, allowances: <n>") and the NJ-W4 letter when chosen ("Line 3, rate letter: <letter>"), as S30 already says for allowance lines and letters. R15's sentence (more than 14 allowances) stays in view under that person's IT-2104 entries in the short list, because it tells the person what the employer will do with the form; it is also under the same entries in "Show every box". R9's New York and New Jersey sentences (the worksheet gives none; at most <W>; the job takes out no tax; one more would leave tax to pay; line 4 left at 0) are in "Notes on this plan" with the rest of R9 (S32), and the sentence of S27 names "More" for them. Notes M6 and M7 are in "How this was figured" after M5 (S32). When W = 0 for a tax that comes back, the big answer and the table are unchanged; only R9's sentence (a) says why. |

#### 20.8.9 Amounts besides pay (Donations slider 1, Pre-tax sliders 1)

**Changed by 20.8.11 (2026-12-18):** no sliders; donations, health FSA and HSA are tight boxes in view (OS3, OS3b), the 401(k) and dependent care FSA in "Details" (OS12 (b)); A2, A3, A6 and the pre-tax texts of A5 stay. When the dependent care FSA is shown and whose pay it comes from in X': OS3d (One-screen plan 24).

Five amounts the person can set for <Y + 1>, each built like Question 1's slider (S4): a slider with a minus and a plus button, the change beside it ("No change", or "+$X" / "-$X" with "(+Y%)" / "(-Y%)" when the default is above 0, as S4), a box "<Y + 1>" for the exact figure, and a hint under it. The result follows every move.

| # | Rule |
|---|---|
| A1 | (Partly superseded by 20.8.11, OS19; when the dependent care FSA is shown, and its person, by OS3d.) **Which amounts, where, whose.** Donations: one slider for the household (the page has one donations entry, `donations`; for married filing separately it is split by the donations share, which X' copies), under Question 1's hint, titled "Donations you expect to give in <Y + 1>". Then one closed fold "Other amounts that change in <Y + 1>", with " (N changed)" added when N of its shown amounts differ from their defaults, holding in this order: "401(k) contributions in <Y + 1>" (per person, `spouses[i].k401`), "Health FSA in <Y + 1>" (per person, `spouses[i].healthFsa`), "Dependent care FSA in <Y + 1>" (household, `dcfsa.amount`, on the `dcfsa.spouse` person), "HSA from paycheck in <Y + 1>" (per person, `spouses[i].hsa`). Per person rows are labeled "You" and "Spouse" as Question 1. Shown: donations whenever Question 1 is; a per person amount for each person in `w4People`; the dependent care FSA when its person (`dcfsa.spouse`, 0 for one-person statuses) is in `w4People`. The fold is hidden when none of its amounts is shown. Its open state is saved like the other folds; a problem on one of its boxes opens it, as S6 does for the forms |
| A2 | **Default and limit.** Two kinds, by what section 3 does with an amount above its limit. Used as entered (section 3 only warns): the 401(k) and the health FSA. Clamped (section 3 lowers it to the limit): the dependent care FSA and the HSA. Default D: the amount as X sends it; for a clamped amount, held to the limit L. An amount used as entered keeps this year's entry unchanged as D even above L, so with no box touched X' equals what 18.4 I5's copy gave before this section existed (the engine gives its own next-year warning for it, as for any entry above the limit). Top M: L for a clamped amount, max(L, the amount as X sends it) for an amount used as entered. L comes from `PARAMS[Y + 1]` by the engine's rule (section 3): 401(k) `limits.k401`; health FSA `healthFsaLimit`; dependent care FSA `fed.dcfsaLimit` (the clamp of section 3); HSA `hsa.selfOnly` for self-only coverage, else `hsa.family`, plus `hsa.catchUp` when the person is 55 or older (`age55`). For the HSA of a couple with family coverage the slider allows the family limit to each person; the engine then divides it as section 3 says. Donations have no limit. None of these four limits is a carried-over figure in 18.10.3 (`limits.k401`, `hsa.*` and `healthFsaLimit` are final, `fed.dcfsaLimit` unchanged by law), so no provisional mark is shown; a limit later listed in `provisionalItems` would be marked with the plan's existing provisional wording (S2) |
| A3 | **Value.** The box holds an amount only when it differs from D; typing D, or sliding to D, clears it. Value V: the box's amount, held to M, when the box holds an amount of 0 or more; else D. A box that is not an amount gets the usual check "This is not an amount. Enter a number like 12,500." and V = D |
| A4 | (Superseded by 20.8.11, OS19.) **Slider range.** From 0 to M in steps of $50 (a layout choice: every limit of 2026 and 2027 is a whole multiple of 50; an M above L is this year's entry, which may fall between steps, and the slider then reaches it at its end). Donations: from 0 to the scale of the current-year donations slider without its income part, `donationScale(max(D, V), 0)`: the larger of $10,000 and twice the amount rounded up to a round figure, in that scale's steps (a layout choice; the percent steps of S4 do not work from a default of 0). The buttons move the value to the next step down or up; the slider shows V, held to its end |
| A5 | (Partly superseded by 20.8.11, OS19.) **Hint.** Each pre-tax amount: "Up to $L in <Y + 1>." When the typed amount is above M and M is L: "Up to $L in <Y + 1>, so $L is used." When the typed amount is above M and M is above L: "$M, this year's amount, is the most here and is used. It is above the usual <Y + 1> limit of $L and is used as entered." Otherwise, when V is above L (an amount used as entered, from its default or typed): "$V is above the usual <Y + 1> limit of $L and is used as entered." Donations: "Slide, tap + and -, or type the exact figure." Changed by 20.8.10 K6: donations get no hint of their own; S4's hint, right above, already says it. |
| A6 | **Use.** V goes into X' by 20.3 rule I9, so the big answer, the table, "Work it out for me" (21.3.1, which builds from X') and every plan number follow it. This year's input and result never change |

#### 20.8.10 Shorter plan step (Shorter plan step 1 to 8)

**Superseded by 20.8.11 (2026-12-18)** for the order, the short list, slider hints, the sub-line and the heights (K1, K5 to K8); K2 to K4 stay.

Added 2026-12-17. The audit household (2026, joint, New Jersey home, two New York jobs at $115,000 and $105,000, $14,000 federal and $5,200 New York State taken out, 26 and 24 paychecks, both other-state answers "no", then "Work it out for me") gave a step 4,013 px tall at 1280 px wide and 5,524 px at 390 px, with the big answer 2,600 px and 3,707 px below the step's top: the answer was below every form box. Owner ruling 2026-12-17: condensing must not hide inputs; the answer moves up instead. Page only: nothing sent, saved or exported changes. Reasons and measurements in `docs/decisions.md` "2026-12-17: Shorter plan step".

| # | Rule |
|---|---|
| K1 | (Superseded by 20.8.11, OS19.) **Order.** Question 1, its sliders and the amounts of 20.8.9, Question 2, then the button "Work it out for me" with "Clear" and its hint (21.5 L2), then "Your plan for <Y + 1>" (20.8.8's order, the closed "Compare with <Y>" section (CY2) included when CY1 shows it), "More", and "Your forms" last. "Your forms" keeps every rule of S6 and 21.5: it opens when a person's pay is moved, when the button is pressed (B1), when a box gets a check message, when a fill-in line names one of its boxes, and on loading a fixed percent (22.8 P1); the page never closes it. Nothing is folded that was open before, so every input stays as reachable as before. Every page text that pointed to "Your forms" "above" says "below" (S11, S12, S15, S16, R10). Measured: the big answer's top is 779 px below the step's top at 1280 wide (2,600 before) and 1,066 px at 390 wide (3,707 before) |
| K2 | **Full breakdown, "All the numbers".** The table of every amount per tax starts in a closed fold "Show the table: every amount, tax by tax" under the card's heading, like "More numbers"; its open state is saved like the other result folds. The local tables and "More numbers" are unchanged |
| K3 | **Box labels (S7, B4).** A label is the line number and its words on one line, wrapping only when the line does not fit; no empty second line is reserved. The boxes of a row still line up at the bottom (each cell takes its row's height and the label takes the room above the box). The "suggested" tag sits beside the box's name, at the right end of the label line, with room kept for it, at every width |
| K4 | **A couple's forms.** From 900 px wide the "You" and "Spouse" blocks of "Your forms" sit side by side, each form grid two columns wide; below that they are stacked as before |
| K5 | (Superseded by 20.8.11, OS19.) **The short list for two people (S30, R8).** With two people in `w4People`, "new" mode shows one table: a column "You" and a column "Spouse", a heading row per form in R4's order (the fixed percent of 22.9 first, as "Your payroll (New York State tax)"), then one row per entry that is real (S30) for at least one person; a person whose form does not show that box gets "-", and a shown box that is not real shows its value as listed ("empty", "0", "$0"). The extra-amount rows say ", per paycheck" in the name and the amount alone in each cell, in bold. Notes for one person (R14's Step 3 sentence, the over-14 note, 22.9's Form IT-2104 sentence, R7's own-entry percent lines) are rows across the table that start "You:" or "Spouse:". Under the table one line: R8's sentence, then, when some entry was left out, "Boxes not listed stay empty or 0. "Show every box" lists them all." One person: unchanged |
| K6 | (Superseded by 20.8.11, OS19.) **Slider hints.** Question 1 keeps its hint (S4); the donations slider has none (A5). From 600 px wide each slider row is one line: the name, the slider, the change and the box |
| K7 | (Superseded by 20.8.11, OS19.) **"Your forms" sub-line.** "Copy each form as it is now, before any change for the rest of <Y>, leaving a box empty if its line is empty, or let the page work out new ones." It replaces L1's sub-line and L3's intro |
| K8 | (Superseded by 20.8.11, OS19.) **What stays.** No input or result is removed; the big answer, the per-tax table and the pay sliders are in view as before; folds are `details` and `summary` (keyboard and screen reader as before); the phone layout has nothing past the right edge. Page test: for the audit household after the press, the big answer's top is within 1,100 px of the step's top at 1280 wide and 1,500 px at 390 wide, and the step is shorter than 3,707 px and 5,119 px (its height before this section) |

#### 20.8.11 The plan step in one screen (One-screen plan 1 to 13; Preview 3, One-screen plan 14 to 19)

Added 2026-12-18. The owner, after choosing "A fixed percent of pay" and seeing empty Form IT-2104 boxes, an optional "Percent taken out in <Y>" box and no percent for <Y + 1>: "this page is still way too long. Can we just have the summary of the tax and how much I would get back or owe in 2028, and put all the details in a concise manner in a foldable section (so I can see the details if I want to, but don't give me too many details)? Give me high level, such as: 'This is how much you get for dependents, and this is how much you get for, etc.' I don't want anything optional, like 2026 numbers. We can remove those optional things because we can pull them from the other screens. I only want to see the fields that I need to fill out in my withholdings, in my employer's payroll configuration." Then: "for income changes, I changed my mind. Let's put a simple box with the number from 2026, and I could change it. It should show ± percentage, but keep the visual space very tight. Also, in terms of donations, do the same thing, very tight." And: "I also want to be able to update my monthly health deductions in case they will go up in 2027. make sure we have a box for total health deductions like medical, dental, vision. and show an FSA and HSA box separately prefilled and aware of the new max values", then "make the medical deductions per pay period instead of per month". His payroll's New York screen has Filing Status, Exemption 1 (allowances), Amount Type (Flat Percentage), Amount $ and Percentage % with two decimals. "One-screen plan n" names the entry "2026-12-18: One-screen plan n" in `docs/decisions.md`. These rules replace the older rows listed in OS19; each older row carries a "Superseded by 20.8.11" mark and keeps its text for the record. The owner reviews a mock of this layout before it is built; the rules may change after that review.

**Preview 3 (2026-12-18, One-screen plan 14 to 19).** The owner approved the mock "Preview 3" (`.claude/output/tax-calc/simpler-plan-step-mock.html` in the owner's workspace), with the words: "I'm trying to make this extremely simple and easy to read", "I don't want anything optional", "I only want to see the fields that I need to fill out in my withholdings, in my employer's payroll configuration", "remove the 'provisional' tag". The rows OS1 to OS8, OS11, OS12, OS15 to OS17 and the page tests below are written to it; where a row changed, it says "(Preview 3)". The mock is the authority for the words in view, their order, the density and what is and is not on screen.

**What does not change.** No engine change: no function, `PARAMS` value, input key, output key or warning of either build changes, and the comparison harness, NY1 to NY10 and NF1 to NF8 are unchanged. What the page sends changes in three places only: for a fixed-percent person it no longer sends `nyFlat.percent` or `nyFlat.priorWithheld` and always sends `nyFlat.percentDecimals` 2, which 22.3 already accepts with a blank percent (OS13); 20.3 rule I9 now also replaces `spouses[i].healthPremiums` in X' (OS3b); and a dependent care FSA amount typed while this year's FSA person is not in the plan goes to the plan's working person (`dcfsa.spouse` in X', OS3d). Every rule of 20.4 to 20.7, 21.3, 21.3.1 to 21.3.5, 21.4 B1 to B3, B6, B8, B10, 21.6 R5 to R7, R9, R10, R13 to R15, 21.7, 22.3 to 22.7, 22.9 and section 23's figures holds as written; OS1 to OS18 say where things show, when the button's routine runs, and the one case (OS9a) where the answer shows with a tax not yet counted.

| # | Rule |
|---|---|
| OS1 | **What is in view, top to bottom, and nothing else** (Preview 3). The heading "Plan for <Y + 1>" alone: no provisional mark, no "Not yet published" list and no sub-line in view (the list is in "Advanced", S25, One-screen plan 15). Then: (1) **the questions** (OS2, OS3); (2) **the answer** (OS4) or, when it cannot be shown yet, the fill-in list (OS9); then at most one **attention line** (OS11); (3) **"What to enter in your payroll"** (OS5 to OS7); (4) one closed fold **"Details"** (OS12). No other heading, hint, note, button, fold or box is in the step's view with "Details" closed. No box has helper text under it, except the one short line of OS3c for an amount above its max. With no plan (S2, 18.11 P5) the step shows the heading and P5's sentence only |
| OS2 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) **The questions** (Preview 3) are only the ones no other screen answers for <Y + 1> and the page cannot work out: per person in `w4People`, "Pay, a year" and "Paychecks, a year", then a headed group "Deductions from your pay in <Y + 1>" (the spouse: "Deductions from your spouse's pay in <Y + 1>") with "401(k), a year", "Health plans, per paycheck", "Health FSA, a year" and "HSA, a year"; then once for the household, under the name "Both of you", "Donations, a year" (shown whenever a pay row is, 20.8.9 A1) and "Dependent care FSA, a year" (shown whenever Donations is, OS3d). One-person statuses: no person name and no "Both of you": the household rows follow the person's rows. Every box is editable and prefilled from this year's entries (S4, A2, OS3b) and changes only the next-year input (20.3 I6, I9), so nothing has to be typed but the paychecks (Question 2 has no default, 20.2.2; check 2 of 20.4.3); the forms are worked out (OS8); this year's New York State tax comes from "Tax already taken out" (OS13). Three answers can still be needed and are asked inside "What to enter in your payroll", where the payroll field they belong to is (OS6): the New York payroll's way of taking out tax (section 22's switch, default "New York's tables"), the other-state question of S8 only when 21.4 B10 cannot settle it, and the IT-2104 filing status for married filing separately (21.3 leaves it to the person, 21.9 item 1). "Who takes the extra" (S13) is in "Advanced" |
| OS3 | **Tight rows** (Preview 3). Each person's rows form one column: the name ("You", "Spouse"), then one row per box: the label (its name, then the unit in muted text: "Pay, *a year*", "Health plans, *per paycheck*"), the box, its change tag (OS3a), and a muted note (OS3b: the max, or the yearly total of the health plans box). The group heading "Deductions from ..." is a small line of its own. **Headings** (One-screen plan 25): each name, "You", "Spouse" and "Both of you", is a level-3 heading drawn as the same shaded full-width band as the person bars of "What to enter in your payroll" (OS5), with a little space above it, in both color themes; "Deductions from ..." is a level-4 heading in smaller type under it. **Fit** (One-screen plan 26): the four parts of a row (label, box, tag, note) are each as wide as their content and packed to the start; when a person's column is too narrow for a row on one line, the label and the note wrap at their spaces inside that column (a number is never cut or split), so no text, tag or box of one column touches the other column or runs past the step, at any width (checked in headless Chrome at 1280, 1100, 1024, 900, 768, 390 and 360 px, light and dark, with a $1,250,000 pay, a $514.17 per paycheck health plans box with 26 paychecks, tag "+123.2%" and an OS3c line). From 940 px wide the two people's columns sit side by side and "Both of you" spans both, its two rows on one line; below that everything is one column (the payroll groups of OS5 go three to a line from 700 px). (Corrected 2026-12-18: this row said 700 px; the page and its tests use 940 px, One-screen plan 36.) "Paychecks, a year" is S5's whole-number box (1 to 366, blank until typed) with no tag and no note. No sliders, no minus and plus buttons, no paychecks hint, no other hint anywhere in the step (S4's and A4's sliders, S5's hint and A5's donations hint are gone). **Box values** (every box but the health plans box, which OS3b defines): a box shows its default D when nothing is saved (pay: this year's `salary` as X sends it; donations: `donations` as X sends it; 401(k), health FSA, HSA and dependent care FSA: A2's D), formatted as the page's other money boxes. The value V and what is saved are S4's and A3's rules unchanged: the box is saved (`nextYear.pay`, `nextYear.donations`, `nextYear.k401`, `nextYear.healthFsa`, `nextYear.hsa`, `nextYear.dcfsa.amount`) only while its amount differs from D; typing D clears the saved value; a box emptied by the person shows D again when it loses focus and clears the saved value; a box the page filled follows D when D changes (this year's entry edited on another step); a box that is not an amount gets the usual check "This is not an amount. Enter a number like 12,500." and V = D; the pay goes into X' by 20.3 I6, the other amounts by I9 (donations have no limit, A2) |
| OS3a | **The change tag** (Preview 3 changes only the words for D = 0), beside each pay, health plans, 401(k), health FSA, HSA, donations and dependent care FSA box, updated on every keystroke (the tag is not delayed by OS10). From D and V in cents (for the health plans box, the yearly amounts of OS3b): V = D: "same as <Y>". D > 0 and V different: t = roundHalfUp(1,000 x abs(V - D), D) tenths of a percent, in exact integer arithmetic (roundHalfUp as 19.2); text "+" when V > D, "-" (hyphen) when V < D, then floor(t / 10), ".", t mod 10, "%", with no thousands separator (examples: D $115,000, V $119,600: "+4.0%"; V $112,125: "-2.5%"; V $115,001: "+0.0%", the change rounds to 0.0 but is not 0). D = 0 (blank counts as 0) and V > 0: "new". For a pre-tax amount, D and V are A2's and A3's (D held to the limit for a clamped amount; V held to M). The tag is muted text in the box's row (a rise and a fall may be tinted, never color alone: the sign carries it) and part of the box's accessible description |
| OS3b | **The deductions from pay for <Y + 1>** (Preview 3: the 401(k) joins them in view, and the notes read "max $<L>"), per person in `w4People`. (1) **"Health plans, per paycheck"** (medical, dental and vision; the accessible name says so): a money box in dollars and cents per paycheck, giving a new next-year yearly amount for `spouses[i].healthPremiums`. This year's entry H (cents) is `healthPremiums` as X sends it (the current-year box `sN-health`, "Health insurance premiums", "Your pre-tax share", a yearly amount, section 2). P = the person's Question 2 answer when it is a whole number from 1 to 366, else none. **Prefill** (nothing typed): with P, the box shows roundHalfUp(H, P) cents as dollars and cents (roundHalfUp as 19.2); with no P, the box shows nothing and is not editable, with the muted placeholder "after paychecks" and the note "$<H / 100> a year" (whole dollars when H is). **Typed**: an amount of 0 or more is the person's per-paycheck figure c (cents, two decimals as "Cents", 16.2); a typed amount equal to the shown prefill counts as untouched and clears the saved figure; an emptied box shows the prefill again when it loses focus; not an amount: the usual check and the box counts as untouched. **Yearly amount** V (cents): untouched: V = H exactly (not the rounded prefill times P, so with nothing typed X' carries this year's entry and nothing moves); typed with P: V = c x P (integer cents); typed with no P (paychecks emptied after typing): V = H and the note reads "enter paychecks to count this". Sent by 20.3 I9 as `spouses[i].healthPremiums` = V / 100 dollars (an exact two-decimal number, as every money input; untouched, the value X sends, unchanged). Beside the box: its tag (OS3a, comparing V with H) and the muted note "$<V / 100> a year" (whole dollars when V is, else two decimals). Changing P keeps a typed c (V follows it) and re-derives an untouched prefill. No monthly figure is shown anywhere. **Limits**: none. Section 3 has no limit for health premiums (check 1, negative to 0; check 7, the pre-tax amounts reduced in a set order to fit the salary, health premiums second), and the next-year call applies both to X' as to any year's input (20.4 reads the yearly pre-tax amounts "after every section 3 check; in the plan year these are the values of 20.3 rule I9"). **Saved and exported**: the typed figure c, not the yearly product, under the new optional fields `you.nextYear.healthPerPaycheck` and `spouse.nextYear.healthPerPaycheck` (dollars with two decimals), written only while the box is typed (not untouched); added only, nothing renamed or removed, format stays 1, `STORAGE_VERSION` stays 3; old files and saved data have none, so the box starts untouched. (2) **"401(k), a year"**, (3) **"Health FSA, a year"** and (4) **"HSA, a year"**, and for the household **"Dependent care FSA, a year"**: the yearly next-year amounts of 20.8.9 (`spouses[i].k401`, `spouses[i].healthFsa`, `spouses[i].hsa`, `dcfsa.amount`) moved from the closed fold into view, with A2's D, L and M, A3's V, A6 and their saved fields unchanged. The muted note beside each: "max $<L>" (whole dollars, thousands separators), L by A2: 401(k) `PARAMS[Y + 1].limits.k401`; dependent care FSA `PARAMS[Y + 1].fed.dcfsaLimit`; health FSA `PARAMS[Y + 1].healthFsaLimit`; HSA `PARAMS[Y + 1].hsa.selfOnly` when `hsaCoverage` is "self", else `hsa.family` (section 2: any value other than "self" is family), plus `hsa.catchUp` when the person's `age55` is exactly `true`, the engine's rule of section 3 check 4 (for a couple with family coverage the engine then divides the one family limit between the two, section 3; the note shows the family limit to each). **OS3c, above the max**: the note stays, and one short plain line spans the row under it with A5's existing words and behavior per amount, kept exactly: the 401(k) and the health FSA are used as entered (section 3 only warns; the page's plain words for section 3 checks 5 and 6), "$<V> is above the usual <Y + 1> limit of $<L> and is used as entered." (A5's other sentence, "$<M>, this year's amount, is the most here ...", belonged to the slider's top M and is gone with it: a typed 401(k) or health FSA is used as entered at any amount); the HSA and the dependent care FSA are held to the max (section 3 clamps them), "Up to $<L> in <Y + 1>, so $<L> is used." when the typed amount is above M. No line otherwise. **I9 extended**: 20.3 rule I9 gains `spouses[i].healthPremiums` = V / 100 as above, for each person in `w4People`; a person not shown keeps the value X sends. Not changed: 22.2 `priorPreTax` and section 23 (CY7) keep reading this year's amounts from X |
| OS3d | **The dependent care FSA box and whose pay it comes from** (One-screen plan 24). "Dependent care FSA, a year" is shown whenever at least one person is in `w4People`, the same condition as "Donations, a year", whoever this year's FSA runs through. Its default D, limit L (`PARAMS[Y + 1].fed.dcfsaLimit`), value V, tag, note "max $<L>", OS3c line and saved field (`nextYear.dcfsa.amount`) are A2, A3, OS3a and OS3b unchanged. Let d be this year's FSA person, `dcfsa.spouse` as X sends it (0 for single and head of household, section 2), and O the plan's FSA person: d when d is in `w4People`; otherwise the one person in `w4People` (with two people in `w4People` d is always one of them, so this case has exactly one). X' gets, by 20.3 I9: (1) d in `w4People`: `dcfsa.amount` = V and `dcfsa.spouse` as X sends it, as before. (2) d not in `w4People`, box untouched (it holds no amount, A3): `dcfsa` exactly as X sends it (18.4 I5's copy: this year's amount, not held to L, on d), so every household that had the box hidden before this row gets a byte-identical X'. (3) d not in `w4People`, an amount typed in the box (A3: one that differs from D): `dcfsa.amount` = V and `dcfsa.spouse` = O. Only a typed amount moves the FSA; typing D back, or emptying the box, returns to (2). This year's entries (`dcfsa-amount`, "Whose paycheck it comes from") and X are never changed, and nothing new is saved or exported: O is worked out again on every load. 22.2 `priorPreTax` and section 23 (CY7) keep reading d from X. **Engine, no change**: an FSA on a person with no pay has its pay treated as 0 (section 3 check 5) and is reduced to 0 by check 7 (warning "<Spouse tag> pre-tax amounts exceed salary ..."); this year that is already a page problem on that person ("Paycheck deductions for <person> are more than the salary.", section 3 check 7's page check), and the next-year call's own `warnings` are never shown (only `nextYearPlan.warnings`, 18.11 P10), so case (2) adds no message. In case (3) the FSA sits on a working person; for a joint couple with one person not working, Form 2441's earned income limit (the other spouse's earned income is 0, section 6) makes it taxable wages on line 26 while it still lowers Social Security and Medicare wages; that is the engine's existing rule and the plan follows it with no new message |
| OS4 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) **The answer** (Preview 3): the big answer and the per-tax table, nothing else. Shown exactly when S27 shows it (every tax not `NOT_APPLICABLE` has `balanceAfter` not null and, in "new" or "auto" mode, R1 does not stop the result), or as OS9a allows. **Big answer** (replaces S27's label and amount; A_r and the sums are S27's): a label line "When you file for <Y + 1> in <Y + 2>" and under it the amount in large type, A = 0 "about even", A < 0 "about $<-A> back", A > 0 "about $<A> to pay". Married filing separately: "When you each file for <Y + 1> in <Y + 2>" then "Your return: about ..." and "Your spouse's return: about ..." (never added, as S27). The element keeps `#nx-headline` and its `data-kind` (`EVEN`, `BACK`, `OWED`). From 600 px wide the table sits beside the big answer. **Table** (S28 with S28b, changed by Preview 3): one row per tax, its name with a small colored mark; columns "Tax for <Y + 1>", "Taken out of pay" and "Result" (the name column's heading is for screen readers only); "Result" reads "$0", "$<n> back" or "$<n> to pay"; no "Total" row (the big answer is the total, A_r); married filing separately keeps a "Your return" / "Your spouse's return" row over each return's rows. Every cell is S28's and S28b's number, so each row still reads tax = taken out of pay + paid directly + result. Moved out of view, first under "Notes on this plan" in "Advanced" (OS12 (c)), in this order: S27's sentence (with P13's wording), S28b's line "The tax here is figured with <Y + 1> rules ...", and in "current" mode S29's line (or P7's line in its place) |
| OS5 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) **"What to enter in your payroll"** (Preview 3), in "auto" and "new" mode (OS8): a heading with that text, then one block per person in `w4People`, stacked, each under a "You" / "Spouse" bar (no bar for one person). In each block the groups sit side by side, three to a line from 700 px wide, stacked below it, in this order, each only where the person has it: "Federal" with "Form W-4" in muted text (every working person); "New York State" (`workState` "NY"; its form name gives way to the switch of OS6 (a)); "New York City" with "Form IT-2104" (NYC home, `workState` "NY"); "Yonkers" with "Form IT-2104" (Yonkers home, `workState` "NY"); "New Jersey" with "Form NJ-W4" (`workState` "NJ"); then the other-state group of OS6 (c) when it is shown. Each group lists the fields of OS7 as rows "<field> <value>", the label left in muted text and the value right in bold, so the eye goes from the payroll screen's field to the value; a value can be selected with one click to copy it. **Values** are the shown entries: the box values after the routine (OS8) with 21.6 R6 applied (a FieldNext `write` of the shown result replaces its box's value), so every value listed is the one the shown plan counted; money in whole dollars with "$" (cents only when not a whole dollar, R6), counts as numbers ("0" for 0). No muted line under a group or under the blocks: the fields a plain form leaves empty are simply not listed (One-screen plan 16), and R15's sentence and R8's reason are in "Notes on this plan". In "current" mode the heading is "What to change in your payroll" and each group lists only S10's entries (field as OS7 names it, value S10's: "what is there now + $<add>" or "$<write>") and P5's percent; a person with none: "Nothing to change." |
| OS6 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) **The three answers asked inside the payroll blocks.** (a) **New York's way** (section 22's switch, the same saved field `nyFlat.on`, P1's meaning unchanged): in the "New York State" group's heading line, per person with `workState` "NY", a small two-answer control "New York's tables" / "A fixed percent of pay" under the group's name, its accessible group name "How <your / your spouse's> payroll takes out New York State tax"; "New York's tables" selected whenever nothing saved says otherwise; the page never moves it. Changing it reruns the routine (OS8). No hint or line under it (P1's hint and P3's line are removed; P4 stays in "Notes on this plan"). (b) **IT-2104 filing status for married filing separately**: the "Filing status" row of that person's New York State group is a three-answer control with R5's three IT-2104 status words, blank until picked, always a control (it is the person's choice, 21.3). (c) **The other-state question** (S8, Preview 3), the question in small muted text with a small two-answer control Yes / No beside it, in the person's block, in a group headed "New Jersey" (a `workState` "NY" person at a NJ home: "Does your New York employer take New Jersey tax out of your pay?") or "New York" (a `workState` "NJ" person at a NY, NYC or Yonkers home: "Does your New Jersey employer take New York tax out of your pay?"), blank until answered. Shown in "auto" and "new" mode exactly when 21.4 B10 gives case (3) for that person (the routine cannot settle it), whatever the box holds, so a given answer can be changed; in "current" mode whenever S8 shows it. Until it is answered the group shows the question only; answered "No", the group adds one muted line "Nothing to enter for <New Jersey / New York>."; while it is blank, and the answer says the taxes it covers are not counted yet (OS9a). When B10 settles it, the group is not in view; its answer and R13's basis are in "Advanced" |
| OS7 | **Every field a payroll setup asks for, per form** (Preview 3: the labels are the plain words a payroll screen uses, without form line numbers; the form and line of each are in this table and on "Your forms"). Rows, in this order (value words as listed; "Extra per paycheck" and the percent bold like every value): |

| Group | Row (field; the form line it is) | Value | Box |
|---|---|---|---|
| Federal | Filing status (Step 1(c)) | "Single or married filing separately", "Married filing jointly", "Head of household" | `w4.status` |
| Federal | Two jobs box (Step 2(c)) | "Not checked", "Checked" | `w4.step2` |
| Federal | Dependents amount (Step 3) | "$<n>", "$0" at 0 | `w4.step3` |
| Federal | Other income (Step 4(a)), Deductions (Step 4(b)) | rows only when the box holds an amount above 0 (an edit in "new" mode) | `w4.step4a`, `w4.step4b` |
| Federal | Extra per paycheck (Step 4(c)) | "$<n>", "$0" at 0 | `w4.step4c` |
| New York State, tables | Filing status | R5's IT-2104 words; at a NYC or Yonkers home followed by "(also for New York City)" or "(also for Yonkers)"; married filing separately: OS6 (b) | `it2104.status` |
| New York State, tables | Allowances (line 1) | the number; at a Yonkers home followed by "(also for Yonkers)" | `it2104.line1` |
| New York State, tables | Extra per paycheck (line 3) | "$<n>" | `it2104.line3` |
| New York State, tables | Share of work in New York State (IT-2104.1) | "<p>%"; a row only when the box is below 100 (R7) | `it2104.nyPercent` |
| New York State, fixed percent | Flat percentage | P5's value: `percentWrite` with exactly 2 decimals and "%" (for example "5.34%") | none (FieldNext `flat`) |
| New York City | Allowances (line 2) | the number | `it2104.line2` |
| New York City | Extra per paycheck (line 4) | "$<n>" | `it2104.line4` |
| Yonkers, Yonkers home | Extra per paycheck (line 5) | "$<n>" | `it2104.line5` |
| Yonkers, worker elsewhere | Share of work in Yonkers (IT-2104.1) | "<p>%"; the group shows only when the box is below 100 | `it2104.yonkersPercent` |
| New Jersey | Filing status (line 2) | R5's five box words without the box number ("Single", "Married, joint", "Married, separate", "Head of household", "Surviving partner") | `njw4.filingBox` |
| New Jersey | Rate letter (line 3) | the letter, or "none" (the rate then follows the filing status: A for boxes 1 and 3, B for 2, 4, 5; 19.9) | `njw4.rate` |
| New Jersey | Allowances (line 4) | the number | `njw4.line4` |
| New Jersey | Extra per paycheck (line 5) | "$<n>" | `njw4.line5` |

For a fixed-percent person (22.9 B11): at a NJ or NY home the New York State group has only the percent row; at a NYC home the New York City group starts with "Filing status" (the status B11 writes) and its line 2 and line 4 rows; at a Yonkers home the Yonkers group lists "Filing status", "Allowances (line 1)" ("0") and line 5. Every form a person has shows every row of its group, at 0 too, so the list can be copied field by field.

| # | Rule |
|---|---|
| OS8 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) **The routine runs by itself.** The forms mode (21.2 F1) gains a third value, "auto" (Preview 3 changes what is written, One-screen plan 17). `formsMode` is written to saved data and the file only when the loading rule below would not give it back: "new" always (as before), "current" only when no box 21.4 B5 empties holds an entry, "auto" never (it is what a year with no such entry loads as). So a year saved in "auto" or with copied forms writes exactly the fields it wrote before this section, and every existing file exports to the same bytes. Format stays 1, no field renamed or removed; a page from before 2026-12-18 reads `"current"` with its own rule ("current"). **"auto"** (the default): the boxes hold the routine's entries and the routine runs by itself. **"new"**: the boxes hold new forms that the routine no longer refills (21.2 to 21.6 as written; R6 lists any `write`). **"current"**: the boxes hold the person's copied current forms (sections 20 and 21 as written). **Loading** saved data or a file: `"auto"`, `"new"`, `"current"` as saved; missing or any other value: "current" when some box 21.4 B5 empties holds an entry (copied forms saved before 2026-12-18), else "auto". **The routine** is 21.4 B1 to B3 exactly (B1's plain entries, B10, Step 3 by 21.3.1, IT-2104 lines 1 and 2 by 21.3.3, the NJ-W4 letter by 21.3.4, then B2 and the repeat of B3 up to 20 calls after B2), with three differences: no "suggested" tags are set (B4: in "auto" every box is the page's), "Your forms" is not opened (B1), and no question is asked (B9). It runs on entering "auto", and in "auto" on every recalculation whose **routine key** changed: the current-year input X and the next-year input X' with every box B5 empties left out (so the pay, paychecks, health amounts, donations, 401(k) and dependent care FSA, the switch, the other-state answers, the separate IT-2104 status, "who takes the extra" and every entry of the other steps). The shown result is the last call of B3. B6 holds: with a required answer missing, B1 still writes the plain entries and the result shows the fill-in list (OS9) or, for an unanswered other-state question, OS9a's answer. B8 holds: with no plan, no routine. **Leaving "auto"**: editing any form box under "Advanced" sets "new" (the typed value and every other box are kept; the routine stops; the attention line of OS11 (b) shows). **In "Advanced"** (OS12 (c)), the two-answer choice "Forms: Worked out by the page" / "Copy my current forms" replaces the button "Work it out for me", its hint and "Clear" (L2, B5): "Worked out by the page" from "new" runs the routine and sets "auto" with no question; from "current" asks B9's question when some B5 box holds an entry ("Replace" runs the routine and sets "auto"; "Keep mine" changes nothing). "Copy my current forms" runs B5 (empties the boxes, the other-state answer only while the routine filled it) and sets "current". Saved: in "new" and "current" mode every box as written, like a typed value (21.8); in "auto" mode the boxes B5 empties are not saved or exported, because the routine writes them again from the saved entries on every load (One-screen plan 17) |
| OS9 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) **While a required answer is missing** (other than OS9a's case). In place of the big answer and the table: "To see your plan for <Y + 1>, fill in:" and the lines of S27's fill-in list (S12, S11's `NEED_PAYCHECKS`; in "auto" and "new" mode R1 with R10's texts; P8 for a flat person), each a link that focuses the box it names: an in-view box (paychecks, OS6 controls) directly; a box inside "Details" by opening "Details" and the fold that holds it. In R10, "under "Your forms" below" reads "under "Advanced"" and "Press Clear to plan from your current forms instead." reads "Choose "Copy my current forms" under "Advanced" to plan from your current forms instead.". "What to enter in your payroll" then shows its OS6 controls and, in place of field rows, one muted line "Your payroll entries show here once the lines above are filled in." No empty form box is in view at any time |
| OS9a | **An unanswered other-state question does not hide the answer** (changes S27's condition and R1 for this one case). Call a tax **waiting on the question** when it is not `NOT_APPLICABLE`, its `balanceAfter` is null (or, in "auto" and "new" mode, it is off the exact route, R1: a New Jersey job's own withholding gives the tax a simple-route figure, which R1 does not show), its `exactBlockedBy` is `FORMS_MISSING`, the person named by `exactBlockedSpouse` has the tax as optional (16.5 "O") and that person's other-state answer is blank (20.4.3 check 3 for an optional tax). When every tax whose `balanceAfter` is null (in "auto" and "new" mode: every tax R1 lists) is waiting on the question, and no other line of OS9 applies, the answer shows: the big answer and its sums (A_r, P) over the other taxes only; the table with the waiting tax's row reading "not counted yet" in the "Result" cell and "-" in its other cells (the table has no "Total" row since Preview 3, OS4); and directly under the big answer one line, in view and part of the answer: "<Taxes> not counted yet: answer whether <your / your spouse's> <New York / New Jersey> employer takes <New Jersey / New York> tax out of your pay, under "What to enter in your payroll"." (<Taxes> S9's capitalized names of the waiting taxes, joined as S9; two people waiting: "your and your spouse's employers ... out of your pay"). The waiting person's other groups list their fields as usual (every other tax is on its own route, 20.4.3 is per tax). Why this is safe: the numbers shown are exactly the plan's for the counted taxes, each tax's route and balance depend only on its own forms (21.3.3 "Order"), and the line says what is left out |
| OS10 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) **Cost and timing.** Next-year `computeTaxes` calls per run of the routine, at most: 1 (the call on X'_0, 21.3.1 steps 3, 8, 9; 21.3.3 V) + per return r the Step 3 search (0 when K_r <= A_r, else at most 1 + ceil(log2(U_r - A_r / 100 + 1)), 16 for U_r up to $32,767, 21.3.1 step 11) + per return max(min(W1_r, Z1_r), min(W2_r, Z2_r)) (21.3.3 steps 17 and 18; lines 1 and 2 share calls) + 3 per return (21.3.4 step 21) + 1 (B2) + 20 (B3's cap; at most 9 are needed, B3). The two returns of married filing separately may share each call, as 21.3.1 and 21.3.3 allow. The display probes of R9 (d), M5 and M6 (`nxStep3IsMost`, `nxProbe`) and section 23's rows are only read inside "Advanced"; they are computed when "Advanced" (or "Compare with <Y>") is open, never on a run with it closed. Measured 2026-12-18: one next-year call takes about 0.05 ms in Node on a joint two-job household; the audit household needs 1 + 0 + 0 + 0 + 1 + at most 9 calls (no dependents, so K_r = 0; at a NJ home the IT-2104 worksheet gives W1 = 0; no NJ-W4). Z1_r is about the carrier's yearly pay / $1,000 + 1 (23.10), so the IT-2104 scan dominates only for a large worksheet count W on a large pay (about 1,000 calls at $1,000,000 with W >= 1,000, about 50 ms at that rate); this is small enough to run on every change, so no run-on-release rule is needed (there are no sliders). **Debounce**: typing in a text box anywhere on the page delays the routine and the plan until 300 ms after the last keystroke; a `change` event (focus leaves the box, Enter, a radio, select or check box) runs them at once and cancels a pending delay. While a run is pending the shown answer stays as it was, with `aria-busy="true"` on the answer region. A recalculation whose routine key (OS8) did not change makes no next-year call for the routine |
| OS11 | (Superseded by 20.8.12, Advanced removed.) **The attention line** (Preview 3: "More" is now "Advanced"). Under the answer (or under the fill-in list), in view, at most one line, the first that applies: (a) a check message on a box inside "Details": "<box name>: <check text>" (box name as S7 or OS7; check text as the page gives it today); (b) "new" mode: "You changed an entry under "Advanced", so the page no longer works out your entries by itself." with the action "Work them out again" (runs the routine and sets "auto", replacing the edits); (c) R12's line ("new" mode); (d) a plan warning of S14 (NW1 to NW7, rewritten as today) that points at a box inside "Details". When more apply, the line ends " (<n> more under "Advanced")" and every one is listed first under "Notes on this plan". Each line carries a button "Show" (for (b) the button is "Work them out again") that opens "Details", "Advanced" and the fold holding the box and moves focus to the box. The page never opens a fold by itself: "Your forms" no longer opens on a pay change, a press, a check message, a fill-in line or a loaded fixed percent (S6, L4, K1, P1's rule are superseded). A check message on an in-view box shows under that box as today, not here |
| OS12 | (Part (c) superseded by 20.8.12, Advanced removed; (a) and (b) stay.) **"Details"** (Preview 3), one closed `details`, summary "Details". Its open state, and that of every fold inside it, is kept while the page is open and is not saved (it starts closed on every load). Contents, in order, and nothing else: **(a) "How the <Y + 1> tax adds up"** (a small heading, not a fold), a two-column table, label left and amount right, of at most the lines below, each from the shown next-year call's values (joint, single, head of household `values`; married filing separately one block per return from `returns[r].values`, headed "Your return" and "Your spouse's return"), whole dollars; a line whose amount is 0 is left out except lines 1, 1b and 6. These are the output keys of section 11 used; no other is read, and no line is added for a key that is not in section 11's lists: |

| Line | Text | Keys |
|---|---|---|
| 1 | "Pay" $<P> (a couple: "Pay, both of you") | P = sum of `spouses[i].salary` in X' over the people on the return (an input the page built, not an output key) |
| 1b | "Pay after deductions taken out before tax" $<fed_wages> | `fed_wages` |
| 2 | not itemizing: "Standard deduction" -$<fed_std_deduction>, the label followed by ", with $<fed_charity_deduction> donations" when that is above 0; itemizing (`fed_itemizes` true): "Itemized deductions" -$<fed_itemized_total>, likewise ", with $<fed_charity_deduction> donations" | `fed_itemizes`, `fed_std_deduction`, `fed_itemized_total`, `fed_charity_deduction` |
| 3 | "Federal tax before credits" $<fed_regular_tax + fed_amt> | `fed_regular_tax`, `fed_amt` |
| 4 | "For your dependents" -$<fed_ctc_nonrefundable + fed_actc> | `fed_ctc_nonrefundable`, `fed_actc` (the keys K_r of 21.3.1 step 8 reads) |
| 5 | "Other federal credits" -$<fed_care_credit + fed_eitc> | `fed_care_credit`, `fed_eitc` |
| 5a | "Investment income and extra Medicare tax" +$<fed_niit + fed_addl_medicare> | `fed_niit`, `fed_addl_medicare` |
| 6 | "Federal tax" $<fed_total_tax> (a total line, set off by a rule above it) | `fed_total_tax` (S28b's federal S) |
| 7 | one line per other tax that has a row in the table (S28), in table order: "New York State tax" $<ny_tax>, "New York City tax" $<nyc_tax>, "Yonkers tax" $<yonkers_tax>, "New Jersey tax" $<nj_total_tax> | `ny_tax`, `nyc_tax`, `yonkers_tax`, `nj_total_tax` (S28b's S) |

Lines 3 to 6 add up as section 6's "Total tax" formula, except when nonrefundable credits exceed line 3 (the formula floors that part at 0); the page shows the lines as they are and adds no line for the difference. **(b)** one muted sentence, only when `PARAMS[Y + 1].provisionalItems` is not empty (18.10): "Some <Y + 1> figures are not published yet; the page uses the <Y> ones for those." **(c) one small closed fold "Advanced"** (was "More"; Preview 3), holding everything else, unchanged, in this order: the forms choice of OS8; "Your forms" (S6 to S8 boxes, K3, K4, unchanged; sub-line in "auto" mode "Worked out by the page. Changing any box stops the page from working them out by itself.", in "new" mode "Worked out by the page and changed by you.", in "current" mode K7's sub-line); in "new" mode the tags of B4; S13 (who takes the extra); "Show every box" (S31, in "auto" and "new" mode); "Compare with <Y>" (section 23, CY1's condition unchanged); "Notes on this plan" (S32's list, starting with OS4's moved lines and the lines of OS11, then R15's sentence and R8's reason (OS5), then the rounding line of OS13); "How this was figured" (S24, S24a, 21.7 M1 to M7); S25, its heading "Not yet published for <Y + 1>" with no provisional mark (2026-12-18, One-screen plan 23); S26. The fold "Change what you expect in <Y + 1>" of the first version of this section does not exist: its 401(k) and dependent care FSA rows are in view (OS2). Nothing in "Advanced" changes behavior except as OS8, OS11 and OS13 say.

| # | Rule |
|---|---|
| OS13 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) **No optional box for the fixed percent.** 22.8 P2's two boxes ("Percent taken out in <Y> (optional)" and "New York State tax taken out of <your / your spouse's> pay in <Y> (optional)") and P3's line are removed from the page. For a person whose switch is on "A fixed percent of pay" the page sends `nyFlat` = { `on`: true, `percentDecimals`: 2, `priorPreTax` } and nothing else (22.2; 22.3 reads a blank percent with `percentDecimals` 2 as d = 2, step δ = 100, two decimals, because payroll screens take two decimals; the owner's shows 5.34). This year's New York State tax W is then 22.4.1 rule 2 (the "Tax already taken out" amount, when the person is the only one on the return with `ny` required or optional) or blank, and the base is 22.4.3's pay base. P12 (the two-decimal hint and its extra call) no longer applies: the plan's percent already has two decimals. One line in "Notes on this plan", per flat person with `percentWrite` not null: "New York State for <you / your spouse>: <q>% has two decimals. If your payroll takes only one, enter <q1>%, rounded up, so no tax is left to pay." with q1 = ceil(q / 1,000) x 1,000 millionths written with one decimal (q1 = q: "... enter <q1>%, the same."). **Saved data and files**: a saved or imported `nyFlat.percent`, `nyFlat.percentDecimals` or `nyFlat.priorWithheld` loads without error, is kept in saved data, is written to the export file unchanged, and is never shown or sent (the treatment 20.8.5 gives the pay stub entries); `nyFlat.on` keeps its meaning. Format stays 1, `STORAGE_VERSION` stays 3, no field renamed or removed. **What it changes in 22.5.1** (proved from the rules, no engine change): `FLAT_ENTRY_INVALID` cannot occur (no percent is sent and 2 is a valid `percentDecimals`); `FLAT_BASE_UNKNOWN` occurs only on the pay base (next year's pay after amounts taken out before tax is $0; P8's pay-base line); `FLAT_WITHHELD_ABOVE_TOTAL` cannot occur (check 5 needs the table part on the simple route, which needs a table person with `ny` required or optional on the return, and then 22.4.1 rule 2 fails, so W is blank and check 5a fails first); `FLAT_ABOVE_ALL_PAY` can occur as before. `FLAT_WITHHELD_NEEDED` (check 5a) needs the table part on the simple route, that is, the table part's exact route blocked: in "auto" and "new" mode the table people's forms are the routine's, so that happens only when the table part fails a check of 20.4.3 that the routine does not fill (paychecks blank or not covered, `OTHER_STATE_TAX_TAKEN_OUT`, `YONKERS_LOW_PAY`, the separate IT-2104 status not picked, `NO_TABLES`); the tax is then `NO_PLAN` and R1 shows R10's line for the table part's `exactBlockedBy`, which is the one thing to fix (fixing it puts the table part on the exact route, where check 5a is not run). So in "auto" and "new" mode no line for check 5a is shown. In "current" mode check 5a can show; P8's line for it becomes: "New York State: copy <the other person's> Form IT-2104 under "Advanced". The tax already taken out is one total for both of you, so the page cannot tell how much of it was <person's>." |
| OS14 | **Married filing separately**: one big answer line per return (OS4), the table per return (S28), one block per person in "What to enter in your payroll" from that person's own return, "Details" (a) one block per return, the routine per return as 21.3.1 and 21.3.3 say. Nothing is added across returns |
| OS15 | **Phone** (Preview 3; the question columns are one column below 940 px wide and the payroll groups below 700 px, checked at 390 and 360): each box row is one line, label, box and tag (the label wraps; the muted note goes under the row when it does not fit). The "Both of you" rows one line each. The answer: the big answer above the table (the table as S33: tax names wrap, amounts never do). Payroll groups stacked, "You" first; a field row keeps its value on one line (never wrapped or cut) and wraps its label. Nothing past the right edge at 360 px |
| OS16 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) **Keyboard and screen reader.** "Details" and "Advanced" are `details` with a `summary` (Enter and Space toggle; the summary reads its title and open state). The two- and three-answer controls of OS6 and the forms choice of OS8 are a `fieldset` with a `legend` (visually hidden where the group heading or the question shows) holding native radio inputs with visible labels (arrow keys move, Tab enters and leaves the group). Every box has a `label` whose accessible name includes the person ("You, pay, a year"); the tag and the muted note are its `aria-describedby`. The answer region has `role="status"` and `aria-live="polite"` and announces the big answer once after each finished run (not on each keystroke); `aria-busy` as OS10. The attention line's action is a `button` |
| OS17 | **Heights** (limits raised by 24.7 SP6) (Preview 3, measured on the built page 2026-12-18, One-screen plan 18). For the audit household of 20.8.10 (typed in, no button, other-state answers blank), with "Details" closed, the plan step from the top of its heading to the bottom of the "Details" summary is at most 940 px tall at 1280 px wide and at most 2,000 px at 390 px wide, and the big answer's top is at most 380 px and 885 px below the heading's top. These are the heights measured on the built page in headless Chrome (892 and 1,903 px; answer 363 and 845 px; with the band headings of One-screen plan 25, up from 882 and 1,866 px, answer 353 and 829 px; the mock measured 926 and 1,920 px) plus about 5% for font differences between machines. Row count at 1280 px: the heading; the two people's columns side by side, 8 lines each (name, pay, paychecks, the group line, four deductions), and "Both of you" with its one line; the answer (big answer beside a 4-line table); the payroll heading; per person a bar and a line of three groups (Federal 4 rows, New York State with its switch and 3 rows, New Jersey with the other-state question); the "Details" summary |
| OS18 | **The rest of the page.** The full breakdown, the other steps and their folds are unchanged. The divider "<Y> ends here" and S1 stay. The current-year health premiums, health FSA and HSA boxes on their own step are unchanged; the deductions of OS3b change only X' |

**Page tests** (NP11 to NP22; NP1 to NP10 still hold, NP5 and NP6 as OS13 changes them):

- **NP11. Nothing optional in view** (Preview 3). For the audit household, for a fixed-percent person at a NJ home, for a NYC home couple and for married filing separately: with "Details" closed, the only inputs in the step are the OS2 boxes and the OS6 controls (each only where OS6 shows it); no visible text contains "optional" or "provisional"; no form box and no "Work it out for me" button is in view; no slider exists in the step; no helper text under a box but OS3c's line. With "Details" open and "Advanced" closed, still no visible text in the step contains "provisional" (One-screen plan 23).
- **NP12. The routine by itself.** For the audit household and every worked case of 21.11, typing the questions with no press gives, after the debounce, the boxes NP3 requires after a press in the same state, and every OS7 row with its box value, R6 applied; changing pay, paychecks, a health amount, donations, a pre-tax amount, the switch or an other-state answer reruns it; a recalculation with an unchanged routine key makes no next-year call.
- **NP13. Calls and debounce.** (The "0 while "Advanced" is closed" clause superseded by 20.8.12.) Counting `computeTaxes` calls with `year` Y + 1 per run: never above OS10's bound for the run's inputs, at most 11 for the audit household, and 0 while "Advanced" is closed for the display probes and section 23; with fake timers, five keystrokes 100 ms apart in the pay box make exactly one run, 300 ms after the last, and a `change` event runs at once.
- **NP14. Modes.** (Superseded by 20.8.12, NP24.) Loading `"new"`, `"current"`, a missing value with every B5 box empty (gives "auto") and a missing value with a copied box (gives "current"); editing a box in "Advanced" in "auto" sets "new", keeps the edit and shows OS11 (b); "Work them out again" sets "auto" and restores NP12's boxes; "Copy my current forms" empties the B5 boxes and sets "current"; back to "Worked out by the page" with entries asks B9's question; `formsMode` is never in X or X'; a year in "auto" saves and exports no form box and no `formsMode`, and "current" is written only with every B5 box empty.
- **NP15. Fixed percent input.** With the switch on "A fixed percent of pay", X' carries `nyFlat` exactly { `on`: true, `percentDecimals`: 2, `priorPreTax` } whatever the saved data holds; saved data and an imported file with `percent`, `percentDecimals` and `priorWithheld` keep them, write them back to the export unchanged, and never send or show them; the percent row shows two decimals and the rounding line of OS13; switching to "New York's tables" gives X' byte-identical to before the switch was moved.
- **NP16. Tags.** OS3a's four examples and "new" for D = 0, V > 0, on the pay, donations, health plans and a 401(k) box, updated on every keystroke without a run; every pre-tax box shows "max $<L>" from `PARAMS[Y + 1]`, and an amount above it shows OS3c's line with A5's words (used as entered for the 401(k) and health FSA, held to the max for the HSA and dependent care FSA).
- **NP17. Details lines.** For the audit household and one itemizing household with dependents, line by line equal to OS12 (a)'s keys from the shown next-year values; a 0 line other than 1 and 6 is absent.
- **NP18. Answer and fields.** The big answer reads OS4's words for a refund, an amount to pay and 0, and per return for separate; the table equals S28 without the "Total" row, with "Result" words; every person's block lists exactly OS7's rows for that person's forms, in order, at 0 too, with no muted line.
- **NP19. Heights and layout.** OS17's four limits in headless Chrome; no sideways scroll at 360, 390 and 1280; at 1280 the two people's question columns side by side and each person's payroll groups three to a line; at 390 one column.
- **NP20. Attention and keyboard.** (The attention part superseded by 20.8.12; the keyboard part stays.) A check message on a box in "Advanced" shows OS11 (a) under the answer and "Show" opens "Details" and "Advanced" and focuses the box; no fold opens by itself; the folds toggle with Enter and Space; the OS6 controls move with the arrow keys; the answer region announces once per finished run.
- **NP21. Health amounts and the waiting question.** Health plans: this year's $3,000 a year with 26 paychecks shows 115.38 and "$3,000 a year", and with nothing typed X' carries `healthPremiums` 3000 exactly (not 26 x 115.38 = 2,999.88); with paychecks blank the box shows nothing, is not editable, and the note reads "$3,000 a year"; typing 130.00 sends 3380 (26 x 13,000 cents), tag "+12.7%", note "$3,380 a year", saves and exports `healthPerPaycheck` 130 and no yearly figure; changing paychecks to 24 keeps 130.00 and sends 3120; with 130.00 typed and paychecks then emptied, X' carries 3000 and the note reads "enter paychecks to count this"; typing back the prefill clears the saved field; no text in the step says "month". Health FSA and HSA start at this year's amounts and show `PARAMS[Y + 1].healthFsaLimit` and the HSA limit by OS3b for self-only, family and `age55` true; an HSA above the max is used at the max, a health FSA above it as entered with A5's words; `priorPreTax` is unchanged by row 2. For the audit household with the other-state answers blank: the big answer shows over federal and New York State, the New Jersey row reads "not counted yet" and is out of the total, OS9a's line shows, and answering "No" for both shows the full answer.
- **NP22. The dependent care FSA box** (OS3d). Joint, one person not working and this year's FSA person (picked, or the default "You") that person, the other working: the box shows, with this year's amount held to L, tag "same as <Y>" and "max $<`PARAMS[Y + 1].fed.dcfsaLimit`>"; untouched, X' is byte-identical to the input built with I9 leaving `dcfsa` as X sends it, and the same holds for every saved household in the existing export fixtures; a typed amount sends `dcfsa.amount` = V and `dcfsa.spouse` = the working person, and typing D back returns to the copy; this year's `dcfsa-spouse` and X are unchanged and `priorPreTax` keeps the FSA on this year's person. Married filing separately: the same, the typed FSA on the working person's return. Single and head of household: the box shows whenever the person works and `dcfsa.spouse` stays 0. In headless Chrome at 1280, 768, 390 and 360 px, for joint (one person not working), single, head of household and married filing separately at a New York home, the row is visible whenever a person works.

**OS19. Older rules this replaces** (each row keeps its text with a "Superseded by 20.8.11" mark):

| Rule | What replaces it |
|---|---|
| S2's sub-line; S3; K1 (order) | OS1 |
| S4 (slider, buttons, change text, hint); 20.2.1's "own sliders" | OS3, OS3a; the default and what is saved stay |
| S5's hint | OS3's muted line |
| S6's and L4's auto-open; K1's opening list; P1's auto-open on load | OS11: the page never opens a fold by itself |
| S27's label and amount wording, its sentence's place, its shown-when condition for OS9a's case; R1 for OS9a's case; S29's place | OS4, OS9a (the sentence and S29 move to "Notes on this plan") |
| S30, K5 (the short list and the two-person table); R8's place | OS5 to OS7; R8's reason as OS5's muted line |
| S31's place, S32's place, CY2's place | OS12 (c): inside "Advanced", in "Details" |
| A1's donations slider place; the fold "Other amounts that change in <Y + 1>" and its health FSA and HSA rows; A4 (slider ranges); A5's donations hint; K6 | OS3, OS3b, OS12 (b); A2, A3, A5's pre-tax texts, A6 stay |
| 20.3 I9 (amounts it replaces); 20.8.7 (saved next-year amounts) | OS3b adds `healthPremiums` (from the per-paycheck box) and the saved field `healthPerPaycheck` |
| A1's shown-when for the dependent care FSA ("when its person is in `w4People`"); 20.3 I9's "`dcfsa.spouse` as X sends it" | OS3d (One-screen plan 24) |
| K7 (sub-line) in "auto" and "new" mode | OS12 (c) |
| K8 (heights and the answer's position) | OS17 |
| L2 and the button, its hint and "Clear"; B5 as a link; B9's trigger | OS8's choice in "Advanced" |
| B1's "Open Your forms"; B4 in "auto"; B7 ("not refilled by themselves") in "auto" | OS8 (B7 stays in "new" mode) |
| 21.2 F1 to F3 (two modes; "Clear" sets "current"); 21.8's "Written only when "new"" | OS8 (three values, all written) |
| P1's place, labels and hint | OS6 (a) |
| P2, P3 | OS13 (removed) |
| P5's place | OS7's percent row; P5's value rule stays |
| P7's and P14's "type it under "Your forms"" sentences | OS13: the boxes are gone; those sentences end before them |
| P8's `FLAT_WITHHELD_NEEDED` text | OS13 |
| P9's own-base lines; P11's boxes; P12 | OS13 |
| CY18's own box and "the percent you typed"; 23.10's "sliders" | OS13 (W by 22.4.1 rule 2 only; no typed-percent mark); "boxes" |
| (Preview 3) OS1's provisional mark and list under the heading; OS3's row 1 and row 2 layout and labels; OS3a's "no <Y> amount"; OS5's side-by-side blocks, muted lines and labels with line numbers; OS12 (b) "Change what you expect in <Y + 1>"; "More" | OS1, OS3, OS3a, OS5, OS7, OS12 as written above; "Advanced" |
| (Preview 3) S28's "Total" row and "In <Y + 2>" column heading | OS4 ("Result"; the big answer is the total) |
| (Preview 3) 21.8 and the first OS8's "every mode written" and "routine values written back" | OS8 (written only when loading would not give it back; no form box saved in "auto") |

#### 20.8.12 "Advanced" removed, a new "Advanced" for the rest of <Y + 1>, and the payroll contributions line (One-screen plan 27 to 36)

Added 2026-12-18. The owner: "I think we can remove everything under the 'advanced' section as it does not serve any purpose." Then: "create a new 'advanced' area where you can enter tax taken so far and how many paychecks remain. keep it very simple", for the plan year <Y + 1> ("2027" with 2026 selected). The same day: "I'm trying to make this extremely simple and easy to read", "I don't want anything optional", "don't give me too many details". "One-screen plan n" names the entry "2026-12-18: One-screen plan n" in `docs/decisions.md`. Rows superseded here keep their text with a "Superseded by 20.8.12" mark; section 23 is removed from the page and keeps its text.

**What does not change.** No engine change: no function, `PARAMS` value, input key, output key or warning of either build changes, and `tests/reference/` and `tests/diff/` are untouched. The "current"-forms routes stay in the engine and its tests (the simple route of 20.4.3, the exact route with any form entries, `SIMPLE_VIEW`, `NO_EXTRA_ON_FORM` on copied forms, `FLAT_WITHHELD_NEEDED`), unused by the page. Export format stays 1 and `STORAGE_VERSION` 3; fields are only added (part B), none renamed or removed.

##### Part A. Everything under the old "Advanced" is removed (Advanced removed, AR1 to AR8)

What leaves the page, and nothing else: the forms choice ("Worked out by the page" / "Copy my current forms") and B9's question; "Your forms" with every form box (W-4, IT-2104, IT-2104.1, NJ-W4), its sub-lines and the "suggested" tags; "Who takes the extra"; "Show every box"; "Compare with <Y>" (section 23); "Notes on this plan"; "How this was figured"; the list "Not yet published for <Y + 1>" (the muted sentence of OS12 (b) stays); "What this plan does not cover"; and the attention line under the answer with its "Show" and "Work them out again" buttons (OS11; A4 below shows no item of it can still occur). What stays exactly as it is: the questions (OS2, OS3, OS3a to OS3d), the answer (OS4, OS9, OS9a), "What to enter in your payroll" in "auto" wording (OS5 to OS7), "Details" (a) and (b), OS13's input rule, OS14 to OS16, OS18, the routine (21.4 B1 to B3, B6, B8, B10; 21.3; 22.9) and every engine rule.

| # | Rule |
|---|---|
| AR1 | **One plan mode.** The page has one mode, the automatic one (OS8 "auto"): the routine fills every form entry on every recalculation whose routine key changed, and the listed entries are always the routine's. There is no "new" and no "current" mode, no forms choice and no form box on the page. The values the routine works with are page state that is never shown, never saved and never exported |
| AR2 | **Kept entries.** On loading saved data or importing a file, for each year: `you.nextYear.formsMode` and every form field 21.4 B5 empties (`w4.status`, `w4.step2`, `w4.step3`, `w4.step4a`, `w4.step4b`, `w4.step4c`, `it2104.status` except at married filing separately, `it2104.line1` to `.line5`, `it2104.nyPercent`, `it2104.yonkersPercent`, `njw4.filingBox`, `njw4.rate`, `njw4.line4`, `njw4.line5`, under `you.nextYear` and `spouse.nextYear`) are **kept entries**: they load without error, are kept, are written back to saved data and to the export file by the rule the page wrote them with before this section (OS8: in a year that loads as "new" or "current" every one as read, and `formsMode` "new", or "current" only with every B5 box empty; in a year that loads as "auto" none), and are never shown or sent. So every file and saved year written before exports to the same bytes. An other-state answer is live (OS6 (c)) except one that 21.4 B10 settles in a year with kept forms: that one is kept as read too (it is not in view, so the person cannot change it). `nextYear.nyFlat.on` and `it2104.status` at married filing separately stay live. The routine runs for every year on its own values, never the kept ones. Same treatment as the pay stub entries (20.8.5) and the hidden fixed-percent entries (OS13) |
| AR3 | **"Who takes the extra".** `withholdingPlan.extraShareA` in saved data or a file is a kept entry by AR2's rule: loaded, kept, written back unchanged, never shown, never sent. 20.3 I7 is superseded: the next-year input never carries `withholdingPlan`, so every split of 16.7.4 and 20.5.3 is by pay. NW5 and PW9 can no longer occur |
| AR4 | **Export and storage.** No field renamed or removed; format stays 1; `STORAGE_VERSION` stays 3 (hard rule 9). `docs/export-format.md` says of `formsMode`, the form fields and `extraShareA`: since 2026-12-18 the page no longer shows or sends it; a file with it imports without error, and the page keeps it and writes it back unchanged |
| AR5 | **Import review.** When an imported year holds a kept entry of AR2 or AR3 that the page writes back (a year that loads as "new" or "current", or a share), the review screen adds one plain line for that year: "<Y>: forms you copied or changed are kept in the file but not used. The page works out every payroll entry itself." With only the share: "<Y>: who takes the extra is kept in the file but not used. The page works out every payroll entry itself." With both: "<Y>: forms you copied or changed, and who takes the extra, are kept in the file but not used. The page works out every payroll entry itself." Loading from saved data shows nothing (there is no review screen there) |
| AR6 | **Engine: no change** (as above) |
| AR7 | **Fill-in texts** (OS9 and R10 in place of their "Advanced" texts). `FORMS_MISSING` for an IT-2104 status (married filing separately): "<Tax>: pick <your / your spouse's> New York filing status under "What to enter in your payroll". The page cannot tell which fits married filing separately."; `PAYCHECKS_MISSING`: unchanged; `PAYCHECKS_NOT_COVERED`: "The page works for 12, 24, 26 or 52 paychecks a year (27 or 53 in a year with an extra payday)." (a link to the person's paychecks box). The sentence "Choose "Copy my current forms" under "Advanced" to plan from your current forms instead." is gone. `OTHER_STATE_TAX_TAKEN_OUT` and `YONKERS_LOW_PAY` go by AR8. `FORMS_MISSING` for another form, `FORM_ENTRY_INVALID` and `NO_TABLES` cannot occur (A4) |
| AR8 | **A tax the page cannot plan does not hide the answer** (extends OS9a; owner's choice). A tax R1 lists whose `exactBlockedBy` is `OTHER_STATE_TAX_TAKEN_OUT` or `YONKERS_LOW_PAY` (on the shown call; a flat person's table part included) is shown as OS9a shows a waiting tax: the big answer and its sums over the other taxes, its table row "not counted" in "Result" and "-" in the other cells, and one line under the big answer: `OTHER_STATE_TAX_TAKEN_OUT`: "<Taxes> not counted: the page has no rule for how much a <New York / New Jersey> employer takes out for <New Jersey / New York> tax."; `YONKERS_LOW_PAY`: "Yonkers tax not counted: below about $30,000 a year of Yonkers pay, employers may figure it in two ways that differ." Safe for OS9a's reason: each tax's route and balance read only its own forms (21.3.3 "Order"). When OS9a's waiting taxes and AR8's taxes are both present, both lines show, OS9a's first |

**A3. Notes the page keeps** (in "Details", between (a) "How the <Y + 1> tax adds up" with its payroll line (part C) and (b) the muted sentence, plain muted text, in this order, each only when its condition holds; each reads values the page already has):

| # | When | Text | Replaces |
|---|---|---|---|
| N1 | two people in `w4People` | "Enter these in both of your payrolls: they are worked out together." | R8's reason |
| N2 | some tax not `NOT_APPLICABLE` has -`balanceAfter` > its `tolerance`, or some tax has `readingGap` > 0 | First sentence, only with the first condition: "About $<x> more than needed is taken out for <names> tax, which these entries do not lower; it comes back when you file." (x = sum of -`balanceAfter` over those taxes, <names> joined as S9). Second, only with the second condition: "Your employer's way of figuring <names2> tax can take out up to about $<g> more." (g = sum of `readingGap`, <names2> the taxes with `readingGap` > 0) | S27's "notes below say why" sentence, R9, S11's over-withheld lines, P9's lines, S19 |
| N3 | some flat person with `percentWrite` not null | "New York State: the page works out <your / your spouse's> percent on <Y + 1> pay after 401(k) and other amounts taken out before tax, as New York's tables do. It does not say whether your employer may use a percent." then, when q1 is not q: "If your payroll takes only one decimal, enter <q1>%." (q1 as OS13). One line per flat person | P4, P14, OS13's rounding line |
| N4 | R15's condition | R15's sentence unchanged | R15 |

Dropped with no replacement (none changes a number shown): S28b's two lines, S21, S20, M1 to M7, R13, R14, S24a, S26, P9's own-base and pay-base figures. The table's pay-directly line carries its date in view: "Pay $<directPayment> directly by <Month D, YYYY>" when `dueDate` is not null, else "Pay $<directPayment> directly" (changes S28's second line).

**A4. Every OS11 item, and why none can occur any more.** (a) A check message on a form box: no form box exists, and the routine writes only valid values (plain entries are listed choices and 0, Step 3 a whole-dollar amount of 0 or more, lines 1 and 2 whole numbers of 0 or more, a letter from the chart or none, 100 in each IT-2104.1 box, B2 and B3 whole dollars of 0 or more). (a) on the other-state answer B10 settles: never typed. (a) on "Who takes the extra": gone (AR3). (b) "new" mode: gone (AR1). (c) R12: already superseded. (d) NW4 on a form path: the routine's values are valid; NW5 and PW9: no share is sent. NW1 and NW2 on `priorSalary` and `priorWithheld.*` point at this year's boxes on other steps and show there; NW3, NW6 and NW7 show under the in-view pay or paychecks box, unchanged. OS9's fill-in links into "Details": the IT-2104 status at separate and the other-state answer are in view (OS6 (b), (c)); `PAYCHECKS_NOT_COVERED` links to the paychecks box; `NO_TABLES` cannot occur (<Y + 1> is 2026 or 2027, both have `PARAMS[...].paycheck`). P8 `FLAT_WITHHELD_NEEDED`: OS13 proves it is not shown in "auto". So the attention line and its element (`#nx-attn`) are removed. The page still never opens a fold by itself.

##### Part B. The new "Advanced": the rest of <Y + 1> (Rest of year, RY1 to RY13)

Section 16 runs on the next-year call as it is (engine lines 4346 to 4361: `planWithholding` runs on the call's own year whenever some `spouses[i].paystub` is given; `PARAMS[2026].withholding` and `PARAMS[2027].withholding` exist, 18.10.7). Adding `paystub` changes nothing else: `planNextYear` reads `nextYear`, not `paystub`, and 16.11 invariants 1 and 2 keep `values`, `warnings`, `returns` identical (checked on the worked cases below: `nextYearPlan` and `values` byte-identical with and without the stubs).

| # | Rule |
|---|---|
| RY1 | **Place and words.** A closed `details`, the last line inside "Details" (after (b)), summary "Advanced: partway through <Y + 1>"; while some box of the area holds an entry the summary ends " (in use)" when RY3 applies it and " (not finished)" otherwise. Open state kept while the page is open, never saved; the page never opens it by itself. Inside, in order and nothing else: one muted line "Partway through <Y + 1>? From your latest pay stub:"; then per person in `w4People`, as OS3 lays the people out (side by side from 940 px wide, stacked below; one person, no name; a name is OS3's band heading "You" / "Spouse"), the rows "Paychecks left, *in <Y + 1>*" then one box per tax the person's employer must take out (16.5 "R"), in tax order: "Federal income tax, *so far*" (every working person), "New York State income tax, *so far*" (`workState` "NY"), "New York City income tax, *so far*" (NYC home and "NY"), "Yonkers tax, *so far*" (Yonkers home and "NY", or a Yonkers worker), "New Jersey income tax, *so far*" (`workState` "NJ"); then the lines of RY8 when they apply; then one muted line "Count only paychecks after your payroll change starts. Each one is counted as your <Y + 1> pay divided by your paychecks a year." Accessible names "You, paychecks left in <Y + 1>", "You, federal income tax so far" (the spouse: "Your spouse, ..."). No tag, no note, no other text. No box for an optional tax (16.5 "O"): the plan counts one only with the other-state answer "No" (a "Yes" is AR8's "not counted"), which means the employer takes none, so so far = 0 and per paycheck = 0, what section 16 does with a blank optional entry |
| RY2 | **Checks.** "Paychecks left": a whole number from 0 to P (P = the person's "Paychecks, a year"), else "Enter a whole number from 0 to <P>." under the box (P blank: "Enter your paychecks a year first."). A so-far box: an amount of 0 or more, else "This is not an amount. Enter a number like 12,500." A box with a check message counts as holding an entry but is not sent |
| RY3 | **When it runs.** The area is **in use** when some box of it holds an entry. It is **applied** when it is in use and all hold: the answer is shown with no tax "not counted" or "not counted yet" (OS4; not OS9, OS9a or AR8); every person in `w4People` has a valid "Paychecks left"; no box of the area has a check message; every so-far box shown is filled; RY4's conditions hold. Not in use: nothing is added anywhere (RY11). In use but not applied: the plan shows as without the area, and the area shows RY8's lines |
| RY4 | **Exactness.** The page works out each remaining paycheck's amount x_ij (cents) itself, by 20.5.1's table and with the `_internal` paycheck functions, from the shown call's input X' and the listed entries (OS5's values). This equals the engine's x_ij when the pre-tax amounts in X' are the ones the engine uses after section 3: they differ only where section 3 reduces an amount after the page's own limits (A2 already holds the dependent care FSA and each HSA to their limits): (a) a person's pre-tax amounts above the salary (check 7), (b) a couple's two HSA amounts together above the family limit (check 4), (c) an HSA for a person whose <Y + 1> pay is 0 (check 3). Conditions: (1) none of (a) to (c) applies to X'; (2) **run check**: for every tax on route `EXACT` in the shown call, floor((sum over R/O people of x_ij x P_i + 50) / 100) equals its `projected` (20.5.2). The page has no second reading for IT-2104 "Married, single rate" (`higherSingle`, 20.5.1's table); such a person passes only when (2) holds. (2) can otherwise fail only through a page fault and turns it into a refusal, never a wrong figure |
| RY5 | **The catch-up call.** When applied: one more next-year call on the shown call's X' with, for every person in `w4People`, `spouses[i].paystub` = { `frequency` (12 "monthly", 24 "semimonthly", 26 and 27 "biweekly", 52 and 53 "weekly"), `checksLeft` m (the box), `payPerCheck` roundHalfUp(S, P) cents as dollars (S the person's `salary` in X'), `withheldToDate` { j: the so-far box } and `withheldPerCheck` { j: x_ij / 100 } for each tax j of the person's boxes } and nothing else (no `checksBeforeChange`, no `withholdingPlan`). On a return with a flat person (OS6 (a) on "A fixed percent of pay") no stub on that return carries `ny`; RY9 plans New York State there and PW10 for it is ignored. The page reads only `withholdingPlan` from this call. The area's entries are never sent under `nextYear` |
| RY6 | **The values, per return r and tax j**, from `withholdingPlan.returns[r][j]` and the listed entries; c_i is person i's listed change line for j (Step 4(c), IT-2104 line 3, 4 or 5, NJ-W4 line 5), whole dollars. **`INCREASE`**: each person with `extra_per_check` e_i > 0 gets the line value c_i + e_i; `balanceAfter` = `balance_after` (exact: a whole-dollar change moves every reading by exactly that amount, 20.5.1). **Excess** (`DECREASE_STEP3`, `DECREASE_STEP3_CAPPED`, `OVER_WITHHELD`): `step3_add` is never read or shown (20.5.7); for each person with c_i > 0, m_i > 0 and `share` s_i > 0: cut_i = min(c_i, floor(s_i / m_i)) whole dollars, line value c_i - cut_i; `balanceAfter` = `remaining` + sum of cut_i x m_i (so `balanceAfter` <= 0). **`BALANCED`**: 0. **`PAY_DIRECTLY_TOO_LATE`, `PAY_DIRECTLY_NO_LINE`**: `directPayment` = `direct_payment`, `dueDate` = `due_date`, `balanceAfter` 0. **`NOT_APPLICABLE`**: no row. Every other listed entry stays as listed |
| RY7 | **What changes in view when applied.** (1) The big answer's label reads "When you file for <Y + 1> in <Y + 2>, counting what was taken out so far"; A_r = sum of RY6's `balanceAfter` (RY9's for a flat return's `ny`). (2) The table: "Tax for <Y + 1>" unchanged; "Taken out of pay" = tax - `balanceAfter` - `directPayment`; "Result" from `balanceAfter`; the pay-directly line as A3. (3) Directly above the payroll blocks, one line: one person "For your remaining <m> paychecks in <Y + 1>, with every field set as listed:"; two people "For your remaining <m_0> paychecks and your spouse's remaining <m_1> in <Y + 1>, with every field set as listed:" ("paycheck" when 1). (4) The list is OS7's with every change line replaced by RY6's value and a flat person's percent by RY9's; a person with m = 0: "No paychecks left in <Y + 1>, so nothing to enter." in place of the rows. (5) Only when some tax is paid directly in RY6 or RY9: one line under the big answer, "A payment made in January counts only from that date; a penalty for earlier in <Y + 1> may still apply." (6) N2 reads RY6's `balanceAfter` with tolerance = sum over people in E of (m_i - 1) and `readingGap` 0 |
| RY8 | **Lines inside the area**, under the boxes, each only when it applies, in this order. A person with no "Paychecks left": "Enter <your / your spouse's> paychecks left in <Y + 1>." A person with a blank so-far box: "Enter <your / your spouse's> <Tax> income tax so far." ("Yonkers tax so far"). The answer not complete: "This works once the plan above is complete." RY4 (1): "The page cannot work out the rest of <Y + 1> when <amounts taken out before tax are more than <your / your spouse's> pay / your two HSA amounts together are above the family limit / an HSA is entered for <you / your spouse> with no <Y + 1> pay>." RY4 (2): "The page cannot work out the rest of <Y + 1> for these entries." PW11 for a person: "The extra for <you / your spouse> is more than half of each paycheck. Paying part of it directly may be easier."; PW12: "The extra for <you / your spouse> plus the tax already taken out is more than each paycheck. An employer cannot take out more than the pay, so pay the rest directly with an estimated payment." PW1 to PW10 and the others cannot occur or are covered above: only `w4People` get a stub, `frequency` is one of the four words, `checksLeft` is within 0 to M, every money value is 0 or more, every required entry is given |
| RY9 | **A fixed percent of pay for New York State** (a page rule in 22.5.3's exact-integer style; no engine change). For a return r whose shown `ny` has a flat person and is not `NO_PLAN`: T = the shown `ny` `tax`; D = sum over people on r of their "New York State income tax so far" (cents); C_t = sum over table R/O people of x_i,ny x m_i (their line 3 stays as listed, 22.5.2); G = 100 x T - D - C_t cents. One flat person: G_1 = G; two (joint): when G > 0, ceil(G / 100) whole dollars split by 16.7.4 with weights g x m, G_i = 100 x s_i; when G <= 0 every G_i = 0. Per flat person, w_i = the per-paycheck New York wage base (20.5.1 w_fed): G_i <= 0: q_i = 0; else m_i = 0 or w_i = 0: the part is paid directly (`directPayment` += ceil(G_i / 100), `dueDate` = `PARAMS[Y + 1].withholding.nyLastDueDate`); else t_i = ceil(G_i / m_i), k_i = ceil((2 t_i - 1) x 1,000,000 / (200 w_i)), q_i = 100 k_i millionths; above 1,000,000 the part is paid directly as above. f_i(q) = roundHalfUp(q x w_i, 1,000,000) cents. `balanceAfter` = T - floor((D + C_t + sum of m_i f_i(q_i) + 50) / 100) - `directPayment` (<= 0). Shown with 2 decimals in the "Flat percentage" row; N3 uses this q |
| RY10 | **The routine.** Its routine key leaves the area's boxes out, so typing in the area makes no routine call, only RY5's one call. The area never writes a form value: the listed entries stay the full-year plan, and RY6 and RY9 change only what is shown while applied |
| RY11 | **Blank changes nothing.** With no box of the area holding an entry, X and X' are byte-identical to the page without the area, the number of next-year calls is the same, no `paystub` key is sent, and every shown text and number of the step is the same; the only new DOM is the closed summary line at the end of "Details" |
| RY12 | **Saved data and export.** Saved per year with the selected year's entries and exported as `you.nextYear.paychecksLeft`, `you.nextYear.takenOutSoFar.fed`, `.ny`, `.nyc`, `.yonkers`, `.nj`, and the same under `spouse.nextYear`, written only while typed (`0` written when typed). Added fields only; format 1; `STORAGE_VERSION` 3; old files and saved data have none, so the area starts blank. The old `paystub.checksLeft` and `paystub.withheldToDate.*` mean the rest of the selected year and stay kept entries (20.8.5); giving them a <Y + 1> meaning would change what old files mean |
| RY13 | **Cost and heights.** One more next-year call per run while applied; typing in the area waits 300 ms like every text box (OS10). With "Details" closed the step does not grow (OS17's limits unchanged). Open, measured on the built page plus about 5% (NP28) |

**Worked cases** (2026 selected, plan for 2027; made-up households). Confirmed 2026-12-18 with the page's own routine in the fake DOM of `tests/ui.test.js` (the draft emulated the routine for New Jersey homes without dependents) and the engine's `withholdingPlan`: every listed entry and figure below holds as drafted; no number differed.

- **RY-A. One person, behind.** Single, NJ home, New York job, $120,000, 26 paychecks, $17,000 federal and $6,500 New York State taken out in 2026, other-state answer "No". Plan: federal tax $17,290, listed Step 4(c) $1; New York State tax $6,069, line 3 $0, line 1 0. Per paycheck at the listed entries: federal 665.98, New York State 237.23 (x 26: 17,315 and 6,168 = `projected`). Area: 10 left, federal so far $10,400, New York State $4,300. Federal: 10,400 + 6,659.80, projected 17,060, `remaining` 230, `INCREASE`, e = 23: "Extra per paycheck" $24; `balanceAfter` 0. New York State: projected 6,672, `remaining` -603, `OVER_WITHHELD`, c = 0, nothing to cut; `balanceAfter` -603. In view: "For your remaining 10 paychecks in 2027, with every field set as listed:"; big answer "about $603 back"; table Federal $17,290 / $17,290 / $0, New York State $6,069 / $6,672 / $603 back, New Jersey $0 / $0 / $0; N2 "About $603 more than needed is taken out for New York State tax, which these entries do not lower; it comes back when you file."
- **RY-A2. Ahead on federal.** RY-A with $12,600 and $4,700. Federal: projected 19,260, `remaining` -1,970 (`DECREASE_STEP3`, `step3_add` 5,122 not shown); cut min(1, floor(1,970 / 10)) = 1: Step 4(c) $0; `balanceAfter` -1,960. New York State `remaining` -1,003, nothing to cut. Big answer "about $2,963 back".
- **RY-A3. No paychecks left.** RY-A with 0 left, $15,800 and $5,900. Federal `PAY_DIRECTLY_TOO_LATE` $1,490 due 2028-01-18; New York State $169, due date null. Block: "No paychecks left in 2027, so nothing to enter."; table "Pay $1,490 directly by January 18, 2028" and "Pay $169 directly"; big answer "about even"; the penalty line shows.
- **RY-B. The audit household, behind.** Joint, NJ home, New York jobs $115,000 (26) and $105,000 (24), $14,000 federal and $5,200 New York State taken out in 2026, answers "No". Plan: federal $30,179, New York State $11,829; listed You Step 4(c) $257, line 3 $22; Spouse $254, $21. Per paycheck You 614.85 and 241.59, Spouse 591.67 and 231.95. Area: You 10 left, $9,000, $3,300; Spouse 9, $7,600, $2,900. Federal projected 28,074, `remaining` 2,105, shares 1,114 and 991, e 112 and 111: Step 4(c) You $369, Spouse $365, `balanceAfter` -14. New York State projected 10,703, `remaining` 1,126, e 60 and 59: line 3 $82 and $80, `balanceAfter` -5. Line: "For your remaining 10 paychecks and your spouse's remaining 9 in 2027, with every field set as listed:"; big answer "about $19 back"; N1 shows.
- **RY-B2. Ahead on federal.** RY-B with You $11,500 and $3,700, Spouse $9,800 and $3,300. Federal `remaining` -2,595, shares 1,373 and 1,222; cuts min(257, 137) = 137 and min(254, 135) = 135: Step 4(c) You $120, Spouse $119; `balanceAfter` -2,595 + 1,370 + 1,215 = -10. New York State `remaining` 326, e 18 each: line 3 $40 and $39, `balanceAfter` -16. Big answer "about $26 back".
- **RY-C. Fixed percent.** Single, NJ home, New York job, $100,000, 26 paychecks, switch on "A fixed percent of pay", $12,000 and $5,000 taken out in 2026. Plan: New York State $4,768, "Flat percentage" 4.77%; federal $12,895, Step 4(c) $1, 496.75 a paycheck. Area: 8 left, $8,000 federal, $3,300 New York State. Federal: projected 11,974, `remaining` 921, e 116: Step 4(c) $117, `balanceAfter` -7. New York State (RY9): G = 146,800; w = 384,615; t = 18,350; k = 478, "4.78%"; f = 18,385 (4.77% gives 18,346 < 18,350); taken out 477,080, `balanceAfter` -3. Big answer "about $10 back"; N3 ends "If your payroll takes only one decimal, enter 4.8%."
- **RY-D. Blank area.** RY-A with no area entry: the next-year call's whole result is byte-identical, no `withholdingPlan` key, the same number of calls.

##### Part C. Payroll contributions in the plan, and two notes in the Full breakdown (Payroll line, PL1 to PL3, PN1, PN2)

From the audit of 2026-12-18 (gap 1 in a simpler form, gaps 2 and 3): every employee contribution is already computed for 2025 to 2027 and matches the official text; the plan step never showed next year's.

| # | Rule |
|---|---|
| PL1 | **One line in "How the <Y + 1> tax adds up"**, after line 7, per block (per return for married filing separately): "Also taken out of pay for <what>: $<X>", X = the sum over the people on the return of `ny_sdi`, `ny_pfl`, `nj_ui`, `nj_tdi`, `nj_fli` (both suffixes) from the shown next-year call's values, whole dollars as computed (no new rounding). <what> is "unemployment, disability and family leave" when some `nj_ui` on the return is above 0, else "disability and family leave". Left out when X is 0. Social Security and Medicare are not in it (no state contribution) |
| PL2 | Nothing else moves: the answer, the table, the payroll list and every engine call are unchanged; the line reads only the call already made |
| PL3 | (Partly superseded by 20.8.13 for a joint return with two people: the per-person table of PP1 replaces the line there.) Plain words, no table, no per-person split (One-screen plan 34) |
| PN1 | In the Full breakdown under "Paycheck taxes", after "Taken out of each paycheck.", when some person works in New York: "New York takes nothing from your pay for unemployment; your employer pays it. Some New York employers also pay the disability amount for you." |
| PN2 | Same place, when some person works in New Jersey: "If two or more New Jersey employers each took out the full yearly amount, the extra comes back on your New Jersey return. Enter your total pay from all jobs; the amounts here are what you pay in the end." |

Data checks (section 13 PC1 and PC2 for `tests/vectors.test.js` and `tests/reference/test_ref.py`; PC3 and PC4 for the comparison harness, each build's worker reading only this text): see section 13.

**Page tests** (NP23 to NP34; NP1 to NP22 still hold except as marked superseded):

- **NP23. Removed means gone.** With "Details" open, no visible text in the step says "Your forms", "Copy my current forms", "Worked out by the page", "Show every box", "Compare with", "Notes on this plan", "How this was figured", "Not yet published", "What this plan does not cover" or "Who takes the extra"; no form box, share box or attention line exists in view; X' never carries `withholdingPlan`.
- **NP24. Kept entries.** Saved data and files in "new", "current", "auto" and with no `formsMode`, with copied boxes, a share and B10-settled answers: each loads, the plan is the routine's (X' equals the one built with no kept entry), and saving or exporting writes back the same bytes; every existing export fixture still imports and exports byte-identical.
- **NP25. Import review** shows AR5's line exactly for a year with kept forms, a share or both, and none otherwise.
- **NP26. Not counted** (AR8): an other-state answer "Yes" and a Yonkers worker below the last line show the answer with the row "not counted" and AR8's line; AR7's texts for the separate status and uncovered paychecks.
- **NP27. Notes** N1 to N4 by their conditions, in order, inside "Details"; the dated pay-directly line.
- **NP28. The area's layout.** Closed by default, the last line inside "Details", only RY1's boxes; the step's height with "Details" closed unchanged; in headless Chrome at 1280, 1024, 768, 390 and 360 px in both themes nothing leaves the step or overlaps with the area open and filled; its open height within its measured limits.
- **NP29. Blank changes nothing** (RY11): for every export fixture and the audit household, X, X', the count and bytes of every next-year call and the step's text equal the page with the area untouched.
- **NP30. The catch-up input** (RY5): exactly the `paystub` keys, no `withholdingPlan`, no `ny` on a flat return, nothing new under `nextYear`, X unchanged.
- **NP31. Worked cases** RY-A to RY-D: every listed value, the line above the list, the big answer's label and amount, every table cell, N1 to N3 where shown, the penalty line only in RY-A3; RY-C's percent 4.78%.
- **NP32. Exactness and refusals** (RY4, RY8): the run check holds on every worked case of 20.11, 21.11 and 22.11 with a stub; pre-tax amounts above the pay, a family HSA pair above the limit and an HSA with no pay give RY8's line and no numbers; each RY8 line by its cause; a check message stops the area, never the plan.
- **NP33. Saved and exported** (RY12): round trip per year, written only while typed, old files load blank, old `paystub` fields still kept and never shown in the area.
- **NP34. Payroll line and notes** (PL1, PN1, PN2): the line equals the sum of the five keys for the audit's cases C1 to C4 (`payroll-contributions-audit`), with "unemployment" only with a New Jersey worker, absent at 0; PN1 and PN2 by work state.

**Superseded by 20.8.12** (each keeps its text with the mark): OS11; OS12 (c); NP13's "0 while "Advanced" is closed" clause; NP14; NP20; S13; S24; S24a; S25 (except OS12 (b)'s sentence); S26; S31; S32; 20.3 I7; 21.2 F1 to F4; 21.4 B4, B5, B7, B9; 21.5 L1 to L5; 21.6 R4, R7's list form, R8's place, R9, R11, R13, R15's place; 21.7 M1 to M7; 21.8; 22.8 P4, P7, P9, P10, P13, P14 (their texts survive only as N3); section 23 entirely. Parts of rows: OS2's last sentence; OS4's "Moved out of view" sentence; OS5's "current" mode paragraph and every "new" mode mention; OS6 (c)'s "current" mode and "Advanced" clauses; OS8's "new" and "current" values, "Leaving auto", "In Advanced" and its loading rule (now AR1, AR2); OS9's two R10 rewordings (AR7); OS10's sentence on display probes and section 23; OS13's "current" mode sentence and its rounding line's place (N3); OS16's mention of "Advanced" (now RY1's area) and of the forms choice; S6 to S8's boxes (S8's question stays as OS6 (c)); 20.8.7's `formsMode` bullet (AR2). Still used: R1, R5, R6, R10's texts as AR7 amends them, 22.8 P1, P5, P6, P8, P11, 22.9.

#### 20.8.13 Per person on a joint return (Per person 1 to 3)

Layout, signs and notes since 2026-12-28: section 26.

Added 2026-12-21. The owner: "In the details of the next year's calculations, can you do the breakdown of taxes per person?" "Per person n" names the entry "2026-12-21: Per person n" in `docs/decisions.md`. Page only: no engine change, no new input or output key, nothing new sent, saved or exported (format 1, `STORAGE_VERSION` 3). Every number is a per-person value the shown next-year call already returns, or exact integer arithmetic on such values and on the section 19 paycheck functions the page already calls for RY4; no household figure is divided by a ratio. PL1 to PL3 hold for every block this section does not change.

| # | Rule |
|---|---|
| PP1 | **Where.** In "How the <Y + 1> tax adds up" (OS12 (a)), directly under a block's table, only when the block's return has two people (joint; not single, head of household or married filing separately, whose blocks are already one person each): a second compact table, the same small type as the block's table, with a header row (an empty first cell, read "Amount" by screen readers, then "You" and "Spouse", the page's names of OS3) and one row per line of PP2 that has a nonzero amount for some person, label left, one amount per person right, whole dollars. Under it one muted line: "Income tax on a joint return is worked out for both of you together, so it has no amount per person." With this table shown, PL1's line "Also taken out of pay for ..." is not shown for that block (the table carries it); every other block keeps PL1's line unchanged. Inside the closed "Details", so the step's height with "Details" closed does not change (OS17) |
| PP2 | **The lines, in this order**, from the shown next-year call (its `values` for the return and its input X'), person i with suffix `_a` (You) or `_b` (Spouse): (1) "Pay": `spouses[i].salary` in X', rounded to whole dollars as line 1 of OS12 (a) (an input the page built). (2) "Taken out before tax": that rounded pay minus `fed_wages_a` / `fed_wages_b` (the person's federal wages after 401(k), health plans, FSAs and HSA as the call counted them; section 11). (3) "Social Security and Medicare": `ss_` + `medicare_`. The engine returns the extra Medicare taken out of pay (`fed_addl_medicare_withheld`) only for the return, not per person, so it is not in this line; when it is above 0, one muted line under the table: "Also taken out of pay: $<fed_addl_medicare_withheld> of extra Medicare tax for the two of you together." (4) "Disability, family leave and unemployment" when some `nj_ui_` of the return is above 0, else "Disability and family leave": `ny_sdi_` + `ny_pfl_` + `nj_ui_` + `nj_tdi_` + `nj_fli_` (PL1's five keys, per person; the two people's sums add up to PL1's X exactly). (5) One line per tax of the answer table (OS4) for the return, in table order, "<Tax> taken out of pay" with RY1's names ("Federal income tax", "New York State income tax", "New York City income tax", "Yonkers tax", "New Jersey income tax"), by PP3; left out when PP3 gives no amounts. Lines (1) to (4) are each person's own engine figure; line (5) is the plan's own per-person withholding |
| PP3 | **Income tax taken out, per person.** For a tax j of the table whose row shows numbers (not "not counted" or "not counted yet", OS9a, AR8; `balanceAfter` not null) and whose route is `EXACT` or `FLAT`, each person's amount in cents, c_i: **without the "Advanced" area applied** (RY3): a person with j as required (16.5 "R") and no fixed percent: x_ij(v_i) x P_i, x_ij by 20.5.1's table at the listed entries of X' (the page's `nxyPerCheck`, as RY4), v_i the person's change line moved to the FieldNext `write` when the plan has one, P_i the person's paychecks; a fixed-percent person for `ny`: the FieldNext's `flat.takenOutAfter` (the engine's per-person cents, 22.6); a person with j optional (16.5 "O", answered "No") or not on j: 0. **With the area applied** (RY7): so-far_ij (the person's box, 0 for an optional tax) + x_ij(v_i) x m_i, v_i the line value RY6 shows; a fixed-percent person for `ny`: so-far + m_i x f_i(q_i) of RY9. **Check (Per person 2)**: let K = the table's "Taken out of pay" cell for j (`nxTakenOut`: tax - `balanceAfter` - `directPayment`), less `fed_addl_medicare_withheld` for `fed` (PP2 (3)). The amounts are shown only when floor((c_0 + c_1 + 50) / 100) = K; otherwise line (5) for j is left out (it can fail only through a page fault, as RY4 (2); the simple route has one household amount and is never split). **Whole dollars that add up**: d_i = floor(c_i / 100); the L = K - d_0 - d_1 dollars left (0, 1 or 2) go one each to the people with the largest remainder c_i mod 100, "You" first on a tie. So each shown amount is its exact cents rounded down or up, and the two add up to K to the dollar; for `fed`, they add up to the cell less the extra Medicare of PP2 (3), which that line states |
| PP4 | **Layout.** Amounts never wrap (one line each); a label wraps inside its cell. Nothing leaves the step at 390 px or wider in light and dark (checked in headless Chrome at 1280, 390 and 360 px with a $1,250,000 pay). "Details" stays closed on every load (OS12) |

Measured heights (NP28, RY13): the audit household is joint, so its open "Details" now holds this table; the limits of NP28 are the heights measured on the built page with it, plus about 5% (Per person 3): measured 2026-12-21 at 1,596 px (1280 wide) and 3,042 px (390 wide), up from 1,432 and 2,813, so the limits are 1,676 and 3,194 px. (Raised by 20.8.14, Take-home 4.)

**Page tests** (NP35 to NP37):

- **NP35. Values.** For a joint two-earner household at a New Jersey home with a New York job and a New Jersey job, a 401(k), health plans, a health FSA and an HSA: every amount of lines (1) to (4) equals PP2's keys of the shown next-year call; the two people's line (4) add up to PL1's X; each income tax line follows PP3 and its two amounts add up to the table's cell (federal: less `fed_addl_medicare_withheld`); a household with pay above $200,000 shows the extra Medicare line; with the area applied (RY-B), the income tax lines follow PP3's applied rule and add up to the applied table.
- **NP36. Where.** The table shows only for a joint return with two people; PL1's line is then absent for that block; single, head of household and married filing separately keep PL1's line unchanged and show no table; a line whose amounts are all 0 is absent.
- **NP37. Layout.** PP4 in headless Chrome, light and dark; the step's height with "Details" closed unchanged (OS17).

#### 20.8.14 Take-home pay per paycheck (Take-home 1 to 4)

Layout, signs and notes since 2026-12-28: section 26.

Added 2026-12-22. The owner: "in the details of next year, could you estimate the 'take home pay' for each person per paycheck". "Take-home n" names the entry "2026-12-22: Take-home n" in `docs/decisions.md`. Page only: no engine change, no new input or output key, nothing new sent, saved or exported (format 1, `STORAGE_VERSION` 3). The figure is a typical <Y + 1> paycheck with the payroll entries the page lists, before any yearly maximum is reached. Every number is an input of the shown next-year call (X'), a `PARAMS[Y + 1]` value, a per-person value the plan already has, or exact integer arithmetic on the section 19 paycheck functions the page already calls (RY4, PP3); no rate is the page's own. roundHalfUp(n, d) is 19.2's; a rate r is used as the integer R = r x 1,000,000 (as section 13's payroll checks), so r x a cents is roundHalfUp(R x a, 1,000,000).

| # | Rule |
|---|---|
| TH1 | **Where and shape** (Take-home 1). In "How the <Y + 1> tax adds up" (OS12 (a)), in every block (one per return), directly after the block's own lines: after the block's table and PL1's line, or, on a joint return with two people, after the per-person table of PP1 and its muted lines. A compact table in the same small type, a header row with the first cell "Each paycheck" and one column per person of the return in `w4People` (a person who does not work has no column): on a joint return the page's names "You" / "Spouse" (OS3); on a one-person return and in each block of married filing separately one column whose header is read "Amount" by screen readers only. Rows TH3 (1) to (6); each amount to the cent. Then the muted lines of TH5. Only when TH2 holds; otherwise the block has no table and no TH5 line. Inside the closed "Details", so the step's height with "Details" closed does not change (OS17). A per-paycheck table is used, not one row under the yearly table, because the yearly rows cannot explain a per-paycheck figure (a yearly line divided by the paychecks is not what one paycheck carries once a cap, a per-week limit or the employer's per-paycheck tax tables apply), and the figure must equal the lines shown above it |
| TH2 | **When.** All hold: the answer shows (OS4, the page's `nxShownReady`); no tax of the return reads "not counted" or "not counted yet" (OS9a, AR8), because an employer may then take out an amount the page does not know; every tax of the return that is not `NOT_APPLICABLE` has `balanceAfter` not null and route `EXACT` or `FLAT`; each person in the table has <Y + 1> paychecks P one of 12, 24, 26, 27, 52, 53 (20.5.1's table); RY4 (1) does not apply to X' (section 3 would reduce a pre-tax amount, so the page's per-paycheck amounts would not be the engine's); and for every tax of the return, PP3's per-person cents (with the area applied, RY7's) round to the answer table's cell as PP3's check says (for a one-person return, the same check with the other person at 0). The last condition can fail only through a page fault, as RY4 (2) |
| TH3 | **The lines, per person i, in cents.** P = the person's paychecks a year; N = 20.5.1's pay periods for P (26 for 27, 52 for 53); a(v) = roundHalfUp(100 x v, P) for a yearly amount v of X' in dollars (20.5.1's per-paycheck amounts). (1) **"Pay"**: g = a(`salary`). (2) **"Taken out before tax"**: a(`k401`) + a(`healthPremiums`) + a(`healthFsa`) + a(`hsa`) + (a(`dcfsa.amount`) when i is the dependent care FSA person: `dcfsa.spouse` of X', person 0 on a one-person return), each amount spread evenly over the paychecks as the next-year input counts it (the health plans box per paycheck gives `healthPremiums` = c x P, so a(`healthPremiums`) = c exactly, OS3b). (3) **"Social Security and Medicare"**: w = max(0, g - a(`healthPremiums`) - a(`healthFsa`) - a(`hsa`) - the person's dependent care FSA part) (section 4: these reduce Social Security and Medicare wages, a 401(k) does not); roundHalfUp(`ssRate` x 10^6 x min(w, 100 x `payroll.ssBase`), 10^6) + roundHalfUp(`medicareRate` x 10^6 x w, 10^6). Per-paycheck rule: Publication 15 (`research/34` Y9 page 29: "the social security tax rate is 6.2% (amount withheld) ... The tax rate for Medicare is 1.45% (amount withheld)"; `research/33` E13: "Stop collecting the employee share of social security tax when their wages ... reach" the base), so each paycheck carries the rate on its own wages until the base; the extra Medicare tax is not in a typical paycheck (it starts above `fed.addlMedicareWithholdThreshold` of the year's wages, Y9 page 29, TH5 (a)). (4) **"Disability and family leave"** ("Disability, family leave and unemployment" when some person in the table works in New Jersey): `workState` "NY": min(roundHalfUp(`nyDblRate` x 10^6 x g, 10^6), roundHalfUp(100 x `nyDblAnnualMax`, N)) + min(roundHalfUp(`nyPflRate` x 10^6 x g, 10^6), 100 x `nyPflMax`). Disability: `research/34` Y25, Workers' Compensation Law 209(3)(a), "one-half of one per centum of the employee's wages ... but not in excess of sixty cents per week"; `nyDblAnnualMax` is 52 weekly caps (`research/02` open item 4), so the cap per paycheck is 60 cents times 52 / N weeks: 60 cents weekly, $1.20 biweekly, and $1.30 semimonthly and $2.60 monthly, where 52 / 24 and 52 / 12 weeks per paycheck are the page's reading (no quoted source says how many weeks a semimonthly or monthly paycheck covers). Paid family leave: `research/34` Y35 and Y36, "0.452% of an employee's wages each pay period", on gross wages (section 4). `workState` "NJ": **an even spread**: roundHalfUp(U, P), U = the person's yearly New Jersey contributions in cents by section 7 with `PARAMS[Y + 1].payroll` (roundHalfUp(`njUiRate` x 10^6 x 100 x min(`salary`, `njUiBase`), 10^6) + the same with `njWfRate` + the same with `njTdiRate` and with `njFliRate` on min(`salary`, `njTdiFliBase`)), the amounts the engine rounds to whole dollars as `nj_ui_`, `nj_tdi_`, `nj_fli_` (`nj_ui_` holds the workforce part). Why: `research/34` Y37 gives only the worker rates and the taxable wage bases, and no quoted source states a per-paycheck rule for New Jersey, so the yearly amount is spread evenly over the paychecks (Take-home 2). (5) **"Income tax"**: the sum over every tax j that person i's employer takes out (16.5 "R") of one paycheck's amount: without the "Advanced" area applied (RY3), x_ij(v_i) by 20.5.1 at the listed entries of X' (the page's `nxyPerCheck`, as PP3), v_i the change line moved to the FieldNext `write` when the plan has one; a fixed-percent person for `ny`: f_i(q) = roundHalfUp(q x w_i, 10^6), q = the FieldNext's `flat.percentWrite` and w_i the per-paycheck New York wage base of 20.5.1 (RY9's f_i; 22.5.3 applies the percent to each paycheck's base). With the area applied (RY7): x_ij(v_i) with v_i the line value RY6 shows, and f_i(q_i) with RY9's q_i. An optional tax (16.5 "O", answered "No") is 0: the employer takes none (RY1). (6) **"Take-home pay"** (bold, set off by a rule above it, as OS12 (a) line 6): (1) - (2) - (3) - (4) - (5), exact cents. Lines (2) to (5) are left out when 0 for every person in the table; (1) and (6) always show. **Cents** (Take-home 3): every amount is shown to the cent ("$4,423.08"): a paycheck is paid to the cent, every line is a cent amount, and (6) equals (1) less the lines shown exactly; the yearly tables above stay in whole dollars |
| TH4 | **Typical paycheck.** A paycheck before any yearly maximum: (3) caps the wages at `ssBase` and (4) caps paid family leave at `nyPflMax` only for a single paycheck that is above them by itself. The New Jersey even spread already counts its wage bases over the year |
| TH5 | **Two muted lines, one sentence each, only when true.** (a) Per block, when some person in the table reaches a point during <Y + 1> where later paychecks differ: the person's Social Security wages for the year (100 x (`salary` - `healthPremiums` - `healthFsa` - `hsa`) in X', less the person's dependent care FSA, cents) above 100 x `ssBase`; a New York worker's roundHalfUp(`nyPflRate` x 10^6 x 100 x `salary`, 10^6) above 100 x `nyPflMax`; or those Social Security wages above 100 x `fed.addlMedicareWithholdThreshold` (the extra Medicare tax starts). Text: "Later paychecks in <Y + 1> change for <you / your spouse / both of you> once <a yearly maximum is reached / extra Medicare tax starts / a yearly maximum is reached or extra Medicare tax starts>." On a one-person return and in a married filing separately block: "Later paychecks in <Y + 1> change once <...>." (b) Once in "Details", after the last table of TH1: "Amounts your employer takes out after tax, such as Roth contributions or insurance paid after tax, are not counted." No other text |
| TH6 | **Layout.** Amounts never wrap; a label wraps inside its cell. Nothing leaves the step at 1280, 390 and 360 px in light and dark (headless Chrome, with a $1,250,000 pay). "Details" stays closed on every load. The open "Details" grows by this table; the measured limits of NP28 are raised as Take-home 4 records |

Measured heights (NP28, RY13; Take-home 4): the audit household with "Details" and the area open measured 2026-12-22 on the built page before this section at 1,596 px (1280 wide) and 3,042 px (390 wide), and with the take-home table at 1,817 and 3,366 px; the limits of NP28 are those plus about 5%: 1,908 and 3,534 px (were 1,676 and 3,194).

**Page tests** (NP38 to NP40):

- **NP38. Values.** For a joint two-earner household (a New York job and a New Jersey job, New Jersey home, pre-tax amounts), a single person at a New York home, a fixed-percent New York person, a person above the Social Security wage base, a joint household with a spouse who does not work, married filing separately, and the "Advanced" area applied (RY-B): each line equals a recomputation in the test from X', `PARAMS[Y + 1]` and the engine's section 19 paycheck functions by TH3, and (6) equals (1) minus every shown line.
- **NP39. Where and lines.** No column for a person who does not work; a table per return for separate; TH5 (a) exactly by its condition and with its words; TH5 (b) once when a table shows; no table while a tax reads "not counted yet".
- **NP40. Layout.** TH6 in headless Chrome, light and dark; the step's height with "Details" closed unchanged (OS17).

### 20.9 Section 19 open points: who is affected and what the plan does

| Open point (19.13) | Who | What the plan does |
|---|---|---|
| 1 Federal cents | every exact-route federal amount, at most 1 cent a paycheck | stated tolerance (S20) |
| 2 New York Method 3 cents and Yonkers order | New York net wages of about $1,077,550 a year single, $2,155,350 married or more, at most 1 cent | stated tolerance (S20) |
| 3 "Married, but withhold at higher single rate" | people who check that IT-2104 box (K17 tells couples with combined wages under $107,650 to check it) | covered: both Table B readings, the smaller used, `readingGap` stated (20.5.1, S19) |
| 4 IT-2104.1 product cents | nonresidents with a percentage below 100, under 1 cent of tax | stated tolerance (S20) |
| 5 Yonkers Method 7 against 8 | Yonkers workers paid below the last line (about $30,000 a year) | exact route not covered (`YONKERS_LOW_PAY`); the simple route applies while pay is unchanged (S12) |
| 6 New Jersey tax at a New York employer | New Jersey residents working in New York | the other-state question (S8): "No" counts 0, exact while the employer keeps taking none, and a later start can only give a refund; "Yes" is not covered on the exact route (`OTHER_STATE_TAX_TAKEN_OUT`) and falls back to the simple route while pay is unchanged. Deriving it from this year's New Jersey amount is exact only when nobody on the return has New Jersey as a required tax; for the default household (joint, New Jersey home, one New York job and one New Jersey job) the total cannot show whose employer took it, so the question is used instead (Simple plan 11). The button answers it from this year's amount only where that is certain (21.4 B10) |
| 7 Which New York amounts reduce New Jersey | New Jersey residents at a Yonkers job whose employer takes out New Jersey tax | inside point 6's "Yes": not covered |
| 8 New Jersey cafeteria plans | New Jersey workers with health premiums, health FSA, HSA or dependent care FSA through pay | covered: both wage readings, the smaller used, `readingGap` stated |
| 9 New York dependent care limit | New York workers with a dependent care FSA above $5,000 | federal wage used; an employer that uses the $5,000 limit takes out more, which only gives a refund; S26 says so |
| 10 New Jersey 2027 tables | every exact-route New Jersey amount for 2027 | provisional item 23 (20.7) |

### 20.10 Invariants

NY1 to NY9 are checked by the comparison harness on generated next-year households (section 2 inputs with `year` Y + 1, no `withheld`, no `socialSecurityWithheld`, `nextYear` on every person on the returns with: `priorSalary` equal or not to `salary`; `priorWithheld` blank, 0 or amounts; `paychecks` blank, each covered count and other values; forms blank, partial, complete and invalid; every status choice; line amounts 0, small and large). NP1 and NP2 are page tests. Section 21 adds NY10 and the page tests NP3, NP4 (21.10). Section 22 adds NF1 to NF8, the set `plan-nyflat` and the page tests NP5, NP6 (22.7), and reads NY3 and NY6 as 22.7 item 9 says. Section 23 adds NP7 to NP10; 20.8.11 adds NP11 to NP21.

1. **NY1. No input, no change.** With no `nextYear` on any person, the result has no `nextYearPlan` key and is byte-identical to the result without the plan.
2. **NY2. The plan never moves other outputs.** `filingStatus`, `home`, `values`, `warnings`, `returns` and `withholdingPlan` are identical with and without every `nextYear` key.
3. **NY3. Routes.** `EXACT` only when every R/O person passes 20.4.3 checks 1 to 7; `SIMPLE` only when every person on the return has pay unchanged and the prior amount is not blank; `SIMPLE` never when `EXACT` is available.
4. **NY4. Increase covers the shortfall.** For `INCREASE`: -`tolerance` <= `balanceAfter` <= 0 and the sum of `share` equals `balance`.
5. **NY5. Decrease never causes owing.** For `DECREASE`: `balance` < `balanceAfter` <= 0; every `write` is 0 or more and below `current`. (20.5.4 proves `balanceAfter` <= 0 and makes `balanceAfter` = `balance` an `OVER_WITHHELD`.)
6. **NY6. Write it and recompute.** For an exact-route `INCREASE` or `DECREASE` of tax j on return r: in the input, set the change line of j of every person whose FieldNext line is not "NONE" to `write` (cents, as a number of dollars with two decimals), change nothing else, and run again. Then that tax is again on route `EXACT`, its `tax` is unchanged, and its `balance` equals this run's `balanceAfter` exactly (no tolerance). Proof: the forms enter no return value, so T_j is unchanged; a valid amount stays valid, so every check of 20.4.3 still passes; the rerun's x_ij are x_ij(`write`) under the same readings, which are exactly the values 20.5.3 and 20.5.4 used (20.5.3 by the whole-dollar rule of 20.5.1, 20.5.4 by calling the functions again), so the rerun's C_j is C'_j and its `projected` is the one `balanceAfter` was built from. The simple route is excluded: it has no form value to write (`add` is "what is there now + $X"), so there is nothing to run again; its `balanceAfter` rests on the whole-dollar rule of 20.5.1, which NY4 and the section 19 comparison cover.
7. **NY7. Exact projection.** On the exact route, `projected` = floor((sum over R/O people of the smallest reading x P_i + 50) / 100), each reading as section 19 computes it.
8. **NY8. Joint swap and separate.** Swapping the two people (every per-person key including `nextYear`) and `extraShareA` s with 1 - s swaps every FieldNext's numbers and `exactBlockedSpouse`, and leaves every tax-level and headline value identical, under the conditions of 16.11 invariant 11. For separate, each return depends only on its own spouse.
9. **NY9. Simple projection.** On the simple route, `projected` = the prior amount in cents rounded half up to whole dollars.
10. **NP1. The input the page builds.** X' equals X with exactly the changes of 18.4 I1 to I5 (I2 as changed) and I6 to I9; no catch-up box appears in X'.
11. **NP2. The plan never moves the current year.** Filling, changing or clearing either question, any form box or the other-state answer leaves the current-year input X, and its result, byte-identical.

### 20.11 Worked cases

All for Y = 2026 (plan year 2027) except case 16 (plan year 2026), at stage level like 16.12: both builds expose the stage (`_internal.planNextYear` in the engine, `plan_next_year` in the reference), taking the year, filing status, home, the cleaned people (`workState`, `salary`, Yonkers worker flag, the five yearly pre-tax amounts), the raw `nextYear` per person, the raw `withholdingPlan`, and per return the values of 16.7.1. The tax values are the 2027 returns worked in 18.14 (named per case), so every case is also a whole household. Common: no pre-tax deductions; Additional Medicare withheld 0; `fed_excess_ss_credit` absent; New York City and Yonkers `NOT_APPLICABLE`; share blank (split by pay); forms not named are blank (not chosen); `priorSalary` equals `salary` unless a raise or cut is stated; every `NOT_APPLICABLE` tax has `paychecks` 0 in each of its `people` rows, whatever Question 2 holds (20.4.3; in case 1, ny, nyc and yonkers rows show 0, not 26). Every per-paycheck amount comes from section 19 with the 2027 tables of 19.11; "fed a / b" is the federal amount without and with dollar rounding.

Page strings below that name "For an exact plan" read "Your forms" since section 21 (S12); no number changes. Section 21.11 reuses cases 3, 6 and 10b for the button.

Every number was computed twice on 2026-12-15 by two separate scripts: one in integer cents as 19.2 and this section write it, one in decimal dollars with each rounding done by quantizing half up to the cent; both agree to the cent on every case.

**Case 1: simple route, increase.** Single, NJ home, New Jersey job, salary 78,000 (18.14 case 1: fed T 8,055, nj T 2,780). Prior withheld fed 6,500, nj 2,080; paychecks 26; no forms.

- fed: exact blocked `FORMS_MISSING` (spouse 0); simple. projected 6,500; balance 1,555; E = you; e = ceil(1,555 / 26) = 60; `add` 60; balanceAfter 1,555 - 1,560 = -5; tolerance 25.
- nj: simple; projected 2,080; balance 700; e = ceil(700 / 26) = 27; balanceAfter -2.
- Headline `OWE`, owe 2,255, back 0, after "EVEN". Page: "You: Form W-4 (federal), Step 4(c), "Extra withholding": what is there now + $60"; NJ-W4 line 5: "what is there now + $27". The same figures as 18.14 case 1, worked there by section 16 from the latest paycheck (250 x 26 = 6,500; 80 x 26 = 2,080).

**Case 2: simple route, refund.** Single, NJ home, New Jersey job, salary 91,000 (18.14 case 6: fed 10,915, nj 3,608). Prior fed 13,000, nj 4,160; paychecks 26.

- fed: balance 10,915 - 13,000 = -2,085: `OVER_WITHHELD`, `SIMPLE_VIEW`, balanceAfter -2,085. nj: -552, the same.
- Headline `REFUND`, back 2,637 (2,085 > 25), after "REFUND", afterBack 2,637. Page: S11 `SIMPLE_VIEW` ("to take out about $<-balance> less, copy your current forms below") and the P15 Step 3 note for federal.

**Case 3: exact route, increase on Form W-4 and IT-2104; New Jersey not taken out.** Single, NJ home, New York job, salary 48,000, interest 4,000 (18.14 case 5: fed 3,995, ny 2,002, nj 102). Paychecks 12 (N 12); W-4 "single", nothing else; IT-2104 "single", lines blank, `nyPercent` blank (100%); `otherStateTax` "no". Prior fed 3,600, ny 1,900, nj 0 (not used: the exact route wins).

- g = 4,000.00; w_fed = 4,000.00. fed: 1c 48,000; 1i 39,400; row 20,800: 1,280 + 12% x 18,600 = 3,512; / 12 = 292.6667: a = 292.67, b = 293.00; x = 292.67. C = 292.67 x 12 = 3,512.04; projected 3,512; balance 483; e = ceil(483 / 12) = 41; `current` 0, `write` 4,100 cents ("write $41"); balanceAfter 483 - 492 = -9; readingGap ceil(0.33 x 12 = 3.96) = 4.
- ny: net 4,000.00 - 616.70 = 3,383.30; line 4 (1,158: .0530, 47.67): 2,225.30 x .0530 = 117.9409, 117.94; 165.61. C = 1,987.32; projected 1,987; balance 15; e = ceil(15 / 12) = 2; "write $2" on line 3; balanceAfter -9.
- nj: optional, "no": 0. projected 0; balance 102; E empty (no NJ-W4 line at a New York job): `PAY_DIRECTLY`, `OUT_OF_STATE_EMPLOYER`, directPayment 102, dueDate "2028-01-18".
- Headline `OWE`, owe 600, after "EVEN".
- **3b**: `otherStateTax` "yes", prior nj 60. nj: exact blocked `OTHER_STATE_TAX_TAKEN_OUT` (spouse 0); simple (pay unchanged): projected 60; balance 42; `PAY_DIRECTLY`, `OUT_OF_STATE_EMPLOYER`, directPayment 42. fed and ny as case 3.

**Case 4: exact route, decrease on Form W-4 and NJ-W4.** Single, NJ home, New Jersey job, salary 91,000 (fed 10,915, nj 3,608, 18.14 case 6). Paychecks 26; W-4 "single", Step 4(c) 100; NJ-W4 box 1 (Rate A), line 5 30.

- g = w = 3,500.00. fed: 1i 91,000 - 8,600 = 82,400; row 60,025: 5,987 + 22% x 22,375 = 10,909.50; / 26 = 419.5962; + 100: a = 519.60, b = 520.00. C = 13,509.60; projected 13,510; balance -2,595. E' = you (c 10,000 cents); cut = min(10,000, 100 x floor(2,595 / 26) = 9,900) = 9,900; `write` 100 ("write $1" on Step 4(c)); C after = 1,350,960 - 9,900 x 26 = 1,093,560 cents; balanceAfter 10,915 - 10,936 = -21 (within tolerance 25). `DECREASE`. readingGap ceil(0.40 x 26 = 10.40) = 11.
- nj: over 2,885: 113.00 + 7% x 615.00 = 156.05; + 30 = 186.05. C = 4,837.30; projected 4,837; balance -1,229; cut = min(3,000, 100 x floor(1,229 / 26) = 4,700) = 3,000; `write` 0; C after 405,730; balanceAfter 3,608 - 4,057 = -449. `DECREASE`.
- Headline `REFUND`, back 3,824, after "REFUND", afterBack 449 (federal -21 is within 25). Page S11: "New Jersey: this lowers the extra to $0; about $449 more than needed is still taken out."

**Case 5: a raise with no forms.** Case 1's person, `priorSalary` 78,000, Question 1 91,000 (so `salary` 91,000; values of 18.14 case 6). No forms.

- fed and nj: `NO_PLAN`, exactBlockedBy `PAYCHECKS_MISSING` when Question 2 is blank, `FORMS_MISSING` with paychecks 26; simpleBlockedBy `PAY_CHANGED`. Headline `INCOMPLETE`. Page S12: "Federal: copy your Form W-4 into "For an exact plan" above." and the same for NJ-W4.

**Case 6: the raise with forms.** Case 5 with paychecks 26, W-4 "single", NJ-W4 box 1.

- fed: a = 419.60, b = 420.00; C = 10,909.60; projected 10,910; balance 5; e = ceil(5 / 26) = 1; "write $1"; balanceAfter -21; readingGap 11.
- nj: 156.05 x 26 = 4,057.30; projected 4,057; balance -449; no line 5 amount: `OVER_WITHHELD`, `NO_EXTRA_ON_FORM`.
- Headline `OWE`, owe 5, back 449: "...owe about $5 in federal tax for 2027 and get about $449 of New Jersey tax back." after "REFUND", afterBack 449.

**Case 7: a pay cut.** Case 1's person, `priorSalary` 78,000, Question 1 68,625 (18.14 R1: fed 5,987, nj 2,244). Paychecks 26; W-4 "single", Step 4(c) 50; NJ-W4 box 1 and line 3 letter "B" (rate B).

- g = roundHalfUp(6,862,500, 26) = 263,942 cents = 2,639.42. fed: 1c 68,624.92; 1i 60,024.92 (below 60,025: row 20,800); 1,280 + 12% x 39,224.92 = 5,986.9904; / 26 = 230.2689; + 50: a = 280.27, b = 280.00; x = 280.00 (the dollar reading is the smaller here). C = 7,280.00; balance -1,293; cut = min(5,000, 100 x floor(1,293 / 26) = 4,900) = 4,900; "write $1"; balanceAfter 5,987 - 6,006 = -19. readingGap ceil(0.27 x 26 = 7.02) = 8.
- nj: Rate B over 1,923: 35.00 + 2.7% x 716.42 = 19.34334, 19.34; 54.34. C = 1,412.84; projected 1,413; balance 831; e = 32; "write $32"; balanceAfter -1.
- Headline `OWE`, owe 831, back 1,293, after "EVEN".

**Case 8: New York City, IT-2104 lines 3 and 4.** Single, NYC home, New York job, salary 120,000 (18.14 case 4: fed 17,290, ny 6,069, nyc 3,904). Paychecks 24; W-4 "single"; IT-2104 "single", line 1 1, line 2 1, line 3 20.

- w = 5,000.00. fed: a = 720.40, b = 720.00; C = 17,280.00; balance 10; e = 1, "write $1"; balanceAfter -14; readingGap 10.
- ny: 253.91 (19.12 N1) + 20 = 273.91; C = 6,573.84; projected 6,574; balance -505; cut = min(2,000, 100 x floor(505 / 24) = 2,100) = 2,000; "write $0" on line 3; balanceAfter 6,069 - 6,094 = -25 (tolerance 23: after "REFUND").
- nyc: 188.80 (19.12 C1); C = 4,531.20; projected 4,531; balance -627; line 4 blank: `OVER_WITHHELD`, `NO_EXTRA_ON_FORM`.
- Headline `OWE`, owe 10, back 1,132, after "REFUND", afterBack 25 + 627 = 652.

**Case 9: joint couple, both simple, split by pay.** Joint, NJ home (18.14 case 2: fed 15,899, ny 4,946, nj 2,802). Spouse 1 New York job, salary 104,000, paychecks 26; Spouse 2 New Jersey job, salary 72,000, paychecks 24. Prior withheld (household, on Spouse 1) fed 14,000, ny 5,720, nj 2,160.

- fed: balance 1,899; E both; weights 10,400,000 and 7,200,000; d_2 = floor((2 x 1,899 x 7,200,000 + 17,600,000) / 35,200,000) = 777; d_1 = 1,122. e_1 = ceil(1,122 / 26) = 44; e_2 = ceil(777 / 24) = 33; balanceAfter 1,899 - 1,144 - 792 = -37; tolerance 25 + 23 = 48.
- ny: balance -774, `OVER_WITHHELD` `SIMPLE_VIEW`. nj: E = Spouse 2 (Spouse 1 has no NJ-W4 line); e = ceil(642 / 24) = 27; balanceAfter -6.
- Headline `OWE`, owe 2,541, back 774, after "REFUND", afterBack 774.

**Case 10: joint couple, one raise with forms, the other unchanged without forms.** Case 9's household with Spouse 1's `priorSalary` 100,000 and Question 1 104,000 (so the values are 18.14 case 2's). Spouse 1: paychecks 26, W-4 "joint", Step 3 4,600; IT-2104 "married", line 1 2, `nyPercent` blank; `otherStateTax` "no". Spouse 2: paychecks 24, no forms.

- fed: exact blocked `FORMS_MISSING`, spouse 1 (Spouse 2); simple blocked `PAY_CHANGED`: `NO_PLAN`. Page: "Federal: copy your spouse's Form W-4 into "For an exact plan" above. The tax already taken out is one total for both of you, so each of you needs the form."
- ny: R/O people Spouse 1 only: exact. net 4,000.00 - (305.80 + 77.00) = 3,617.20; line 5 (3,102: .0580, 158.04): 515.20 x .0580 = 29.8816, 29.88; 187.92. C = 4,885.92; projected 4,886; balance 60; e = 3, "write $3" on line 3; balanceAfter -18.
- nj: R/O people both (optional for Spouse 1, required for Spouse 2); Spouse 2's NJ-W4 not chosen: `NO_PLAN`, `FORMS_MISSING`, spouse 1.
- Headline `INCOMPLETE`.
- **10b**: Spouse 2 adds W-4 "joint" and NJ-W4 box 2 (Rate B), line 4 2. fed: Spouse 1 w 4,000.00: 1c 104,000; 1i 91,100; row 45,900: 2,560 + 12% x 45,200 = 7,984; X = 7,984 - 4,600 = 3,384; / 26 = 130.1538: a = 130.15, b = 130.00. Spouse 2 w 3,000.00: 1c 72,000; 1i 59,100; row 45,900: 2,560 + 12% x 13,200 = 4,144; / 24 = 172.6667: a = 172.67, b = 173.00. C = 130.00 x 26 + 172.67 x 24 = 3,380.00 + 4,144.08 = 7,524.08; projected 7,524; balance 8,375 (both W-4s on "joint" without the Step 2 box, each job figured as the only one). Split: d_2 = floor((2 x 8,375 x 7,200,000 + 17,600,000) / 35,200,000) = 3,426; d_1 = 4,949; e_1 = ceil(4,949 / 26) = 191, e_2 = ceil(3,426 / 24) = 143; "write $191" and "write $143" on Step 4(c); balanceAfter 8,375 - 4,966 - 3,432 = -23; readingGap ceil(0.15 x 26 + 0.33 x 24 = 11.82) = 12. ny as case 10. nj: Spouse 2 x = 3,000.00 - 2 x 41.60 = 2,916.80; Rate B twice a month over 2,083: 37.50 + 2.7% x 833.80 = 22.5126, 22.51; 60.01; Spouse 1 0. C = 1,440.24; projected 1,440; balance 1,362; E = Spouse 2; e = ceil(1,362 / 24) = 57; balanceAfter -6. Headline `OWE`, owe 9,797, after "EVEN". Large extra: Spouse 1 E_sum 194, exact on every tax, 19,400 + 13,000 + 18,792 + 0 = 51,192 <= 400,000 and 1,940,000 <= 50 x 400,000; Spouse 2 E_sum 200, 20,000 + 17,267 + 6,001 <= 300,000 and 2,000,000 <= 15,000,000: no warning.

**Case 11: married filing separately, one simple and one exact.** NY home (18.14 case 3). Return A, Spouse 1: New York job, salary 72,000 (fed 6,735, ny 3,229), paychecks 12, prior (own) fed 6,000, ny 3,600, no forms. Return B, Spouse 2: New Jersey job, salary 78,000 (fed 8,055, ny 765, nj 2,780), paychecks 52, W-4 "single", NJ-W4 box 3 (Rate A), `otherStateTax` "no".

- Return A, simple: fed balance 735, e = ceil(735 / 12) = 62, balanceAfter -9. ny balance -371, `OVER_WITHHELD` `SIMPLE_VIEW`.
- Return B, exact: w = 1,500.00. fed: 1c 78,000; 1i 69,400; 5,987 + 22% x 9,375 = 8,049.50; / 52 = 154.7981: a = 154.80, b = 155.00; C = 8,049.60; projected 8,050; balance 5; e = 1; balanceAfter -47 (tolerance 51); readingGap ceil(0.20 x 52 = 10.40) = 11. nj: weekly Rate A over 1,442: 56.35 + 7% x 58.00 = 60.41; C = 3,141.32; projected 3,141; balance -361; `OVER_WITHHELD` `NO_EXTRA_ON_FORM`. ny: optional, "no": 0; balance 765; `PAY_DIRECTLY`, `OUT_OF_STATE_EMPLOYER`, directPayment 765, dueDate null (18.10.7: no 2027 New York date; P7 prints none).
- Headline (both returns): owe 735 + 5 + 765 = 1,505, back 371 + 361 = 732: `OWE`; after "REFUND", afterBack 732.

**Case 12: "Married, but withhold at higher single rate".** Joint, NJ home (18.14 case 8: fed 11,107, ny 5,855, nj 0). Spouse 1 New York job, salary 130,000, paychecks 26, W-4 "joint", IT-2104 "higherSingle", line 1 blank, `otherStateTax` "no"; Spouse 2 `workState` "none".

- w = 5,000.00. fed: 1i 130,000 - 12,900 = 117,100; 2,560 + 12% x 71,200 = 11,104; / 26 = 427.0769: a = 427.08, b = 427.00; C = 11,102.00; balance 5; e = 1; readingGap ceil(0.08 x 26 = 2.08) = 3.
- ny: reading A (single Table B 284.60): net 4,715.40; line 7 (4,140: .0744, 223.04): 575.40 x .0744 = 42.80976, 42.81; 265.85 (as 19.12 X1). Reading B (married Table B 305.80, single lines): net 4,694.20; 554.20 x .0744 = 41.23248, 41.23; 264.27. x = 264.27; C = 6,871.02; projected 6,871; balance -1,016; line 3 blank: `OVER_WITHHELD`, `NO_EXTRA_ON_FORM`; readingGap ceil(1.58 x 26 = 41.08) = 42.
- nj: optional for Spouse 1, "no": 0; T 0, applicable: `BALANCED`.
- Headline `OWE`, owe 5, back 1,016. Page S19 with $45 (3 + 42).

**Case 13: 27 paychecks.** Case 1's person with paychecks 27.

- Simple: fed e = ceil(1,555 / 27) = 58, balanceAfter 1,555 - 1,566 = -11 (tolerance 26). nj e = ceil(700 / 27) = 26, balanceAfter -2.
- Exact (W-4 "single", NJ-W4 box 1; N 26): g = roundHalfUp(7,800,000, 27) = 288,889 cents = 2,888.89. fed: 1c 75,111.14; 1i 66,511.14; 5,987 + 22% x 6,486.14 = 7,413.9508; / 26 = 285.1520: a = 285.15, b = 285.00; C = 285.00 x 27 = 7,695.00; balance 360; e = ceil(360 / 27) = 14; "write $14"; balanceAfter -18; readingGap ceil(0.15 x 27 = 4.05) = 5. nj: 113.00 + 7% x 3.89 = 113.2723, 113.27; C = 3,058.29; projected 3,058; balance -278; `OVER_WITHHELD` `NO_EXTRA_ON_FORM`.

**Case 14: a count outside the four frequencies.** Case 1's person with paychecks 10 and W-4 "single": fed exact blocked `PAYCHECKS_NOT_COVERED` (spouse 0); simple (pay unchanged): e = ceil(1,555 / 10) = 156, balanceAfter -5. nj: exact blocked `FORMS_MISSING`; simple: e = 70, balanceAfter 0.

**Case 15: statuses only.**

- 15a, Yonkers low pay: single, NJ home, Yonkers worker, salary 20,000, paychecks 26, IT-2104 "single": v = roundHalfUp(2,000,000, 26) = 76,923 cents = 769.23, below 1,154.00: yonkers exact blocked `YONKERS_LOW_PAY`; with pay unchanged and a prior Yonkers amount, `SIMPLE`; with pay changed, `NO_PLAN`.
- 15b, an invalid entry: case 6 with `w4.step4c` "abc": NW4 `Spouse 1 next-year w4.step4c is not valid; that form is not used.`; fed `NO_PLAN`, exactBlockedBy `FORM_ENTRY_INVALID`; nj as case 6.
- 15c, prior blank: case 1 with `priorWithheld.nj` blank: nj `NO_PLAN`, exactBlockedBy `FORMS_MISSING`, simpleBlockedBy `PRIOR_WITHHELD_BLANK`; headline `INCOMPLETE`.
- 15d, no plan input: any 2027 input without `nextYear`: no `nextYearPlan` key (NY1).

**Case 16: a federal cut to $0 where the dollar reading is the smaller (Simple plan 17).** Plan year 2026 (`year` 2026, 2026 tables of 19.11). Single, NJ home, New Jersey job, salary 17,978.20, dependent care FSA 5,000 on this person; paychecks 26; W-4 "single", Step 4(c) 3.23; NJ-W4 box 1. Federal T: AGI 12,978.20, taxable 0, tax 0; EIC (no child, 2026: maximum 664, phase-out from 10,860 at 7.65%): table band 12,950 to 13,000, midpoint 12,975: 664 - 7.65% x 2,115 = 502.2025, so 502; `fed_total_tax` -502, T -502. Only fed is worked here; the New Jersey line and the headline are not part of this case.

- g = roundHalfUp(1,797,820, 26) = 69,147 cents; d = roundHalfUp(500,000, 26) = 19,231; w_fed = 49,916 = 499.16. 1c 12,978.16; 1i 4,378.16, below 7,500: row 0, G = 0. Integer form: X = 323 x 100 x 26 = 839,800; a = roundHalfUp(839,800, 2,600) = floor(1,682,200 / 5,200) = 323; b = roundHalfUp(839,800, 260,000) x 100 = floor(1,939,600 / 520,000) x 100 = 300. x = 300 (3.00). C = 7,800 cents; projected 78; balance -502 - 78 = -580.
- E' = you (c 323); cut = min(323, 100 x floor(580 / 26) = 2,200) = 323; `write` 0. Step 4(c) 0: a = 0, b = 0, so D = 300 - 0 = 300 (not 323). C' = 7,800 - 300 x 26 = 0; balanceAfter = -502 - floor(50 / 100) = **-502**. `DECREASE`; readingGap ceil(0.23 x 26 = 5.98) = 6; tolerance 25. Page S11: "Federal: this lowers the extra to $0; about $502 more than needed is still taken out."
- Second way (decimal dollars): line 4b = 0 + 3.23 = 3.23, to the dollar 3; after the change 0 and 0; 78.00 - 3.00 x 26 = 0.00; -502 - 0 = -502.
- The earlier text gave C' = 7,800 - 323 x 26 = -598 cents, a negative amount withheld, and -502 - floor(-548 / 100) = -496 (rounded toward zero instead: -497). Neither is what the employer's method gives.

**Case 17: a federal cut to $0 of an amount with cents (NY6).** Case 4 with W-4 "single", Step 2 box checked, Step 4(c) 407.78; NJ-W4 box 1, line 5 30 as case 4 (fed T 10,915, nj T 3,608).

- w = 3,500.00. fed: 1c 91,000; 1g 0; 1i 91,000. Checkbox row 62,863: 9,274.50 + 24% x 28,137 = 16,027.38. Integer form: G = 92,745,000 + 2,813,700 x 24 = 160,273,800; X = 160,273,800 + 40,778 x 100 x 26 = 266,296,600; a = roundHalfUp(266,296,600, 2,600) = floor(532,595,800 / 5,200) = 102,422; b = floor(532,853,200 / 520,000) x 100 = 102,400. x = 1,024.00; C = 26,624.00; projected 26,624; balance 10,915 - 26,624 = -15,709; readingGap ceil(0.22 x 26 = 5.72) = 6.
- cut = min(40,778, 100 x floor(15,709 / 26) = 60,400) = 40,778; `write` 0. Step 4(c) 0: X = 160,273,800; a = floor(320,550,200 / 5,200) = 61,644; b = floor(320,807,600 / 520,000) x 100 = 61,600; x = 616.00. D = 102,400 - 61,600 = 40,800 (408.00, more than the 407.78 cut). C' = 2,662,400 - 40,800 x 26 = 1,601,600; balanceAfter = 10,915 - 16,016 = **-5,101**. `DECREASE`. Running again with Step 4(c) 0 gives balance 10,915 - 616.00 x 26 = -5,101 (NY6).
- Second way (decimal dollars): 2h = 16,027.38 / 26 = 616.4377; with 407.78: 1,024.2177, to the dollar 1,024; with 0: 616.4377, to the dollar 616; 26 x (1,024 - 616) = 10,608; 26,624 - 10,608 = 16,016.
- The earlier text gave 10,915 - floor((2,662,400 - 40,778 x 26 + 50) / 100) = 10,915 - 16,022 = -5,107, which the rerun does not reproduce.
- nj as case 4: `DECREASE`, `write` 0, balanceAfter -449 (a New Jersey line 5 is added after rounding, so D = cut = 3,000).
- Headline `REFUND`, back 15,709 + 1,229 = 16,938, after "REFUND", afterBack 5,101 + 449 = 5,550. Page S11: "Federal: this lowers the extra to $0; about $5,101 more than needed is still taken out."

**Case 18: a choice that is present but not a listed value (Simple plan 15, 16).** Case 1 with paychecks 26 and `w4.status` "Single" (capital S).

- NW4 `Spouse 1 next-year w4.status is not valid; that form is not used.` fed: check 3 passes (the status is chosen), check 5 fails: exactBlockedBy `FORM_ENTRY_INVALID` (spouse 0); the simple route is available, so `SIMPLE` with every number as case 1. nj: exactBlockedBy `FORMS_MISSING`, `SIMPLE` as case 1.
- **18b**: the same with paychecks 10. fed: check 3 passes, check 4 fails first: exactBlockedBy `PAYCHECKS_NOT_COVERED` (spouse 0); simple as case 14: e = 156, balanceAfter -5. nj: `FORMS_MISSING` (check 3 before 4); simple: e = 70, balanceAfter 0.

Existing cases 1 to 15 keep every value: each of their decreases (cases 4, 7, 8, and nj in case 4) cuts a whole number of dollars or a line added after rounding, so D_i = cut_i (20.5.1), and their increases add whole dollars.

## 21. New forms worked out by the page

A button in the plan for next year fills the forms boxes with new forms for each working person, so the person no longer has to copy every entry of their current Form W-4, IT-2104 and NJ-W4 (20.8.2 S6, S7). The owner's words: "can we add a button to fill out the w4 form with suggested values?" and "I don't need a real form. I just want you to calculate the answers instead of me". The page fills a **plain new form** per person (21.3) and then the extra amounts the plan already computes on the exact route (20.5.3 `write`). The layout is the owner-approved mock (`.claude/output/tax-calc/fill-forms-button-mock.html` in the owner's workspace; its numbers are samples and it shows boxes the real page hides; the real page fills only boxes it shows).

Sources: section 20; `research/36` (source ids M1 to M11, its answer table rows 1 to 8 and its "Not established" list, section 6); `research/37` (Form W-4 Step 3, source ids Q1 to Q3; added by New forms 16); `research/38` (lowering withholding on a new form, source ids V1 to V24; added by Near zero 1); `research/39` (the IT-2104 worksheet and the NJ-W4 wage chart, source ids H1 to H6; added by State allowances 1). "New forms n" names the entry "2026-12-15: New forms n" in `docs/decisions.md`, "Near zero n" the entry "2026-12-16: Near zero n", "State allowances n" the entry "2026-12-16: State allowances n".

### 21.1 What changes and what stays

- No engine change (New forms 1). No new input key, output key or warning; `computeTaxes`, `nextYearPlan`, NY1 to NY9 and every worked case of 20.11 are unchanged. Changed by New forms 16: both builds gain the data group `PARAMS[year].paycheck.fed.w4Step3` (21.3.2) and item 24 of `PARAMS[2027].provisionalItems`; no function of either build reads the group (the page and the comparison harness do), so no output changes. The button is page behavior: it writes values into boxes the page already has and reads FieldNext `write` values the engine already returns. Every number the page then shows comes from the exact route, which both builds compute and the comparison harness compares; NY10 (21.10) makes the harness check what the button relies on. Near zero 1 to 6 (2026-12-16) change only what the button writes into Step 3 (21.3.1 steps 8 to 11) and the page texts R9, R14, M5: no engine change, no new `PARAMS` value, input key, output key or warning; the new Step 3 reads only existing output keys of the next-year call.
- State allowances 1 to 6 (2026-12-16) change what the button writes into Form IT-2104 lines 1 and 2 (21.3.3) and Form NJ-W4 line 3 (21.3.4), and the page texts R9, R15, M6, M7 (M3 stays). Still no engine change: no new input key, output key or warning, and no function of either build changes. Both builds gain the data groups `PARAMS[year].paycheck.ny.it2104Worksheet` and `PARAMS[year].paycheck.nj.wageChart` (21.3.5) and item 25 of `PARAMS[2027].provisionalItems`; no function of either build reads them (the page and the comparison harness do, like `fed.w4Step3`), so no output changes. The search reads only existing output keys of the next-year call and the inputs the page already sends. The section 19 functions are unchanged: `nysPaycheck`, `nycPaycheck` and `yonkersResidentPaycheck` already take any allowance count (19.5 step 2), and `njPaycheck` already takes Rates A to E (19.9).
- The page sends the same next-year input X' it sends today (20.3); the forms mode of 21.2 is never sent (NP1).
- Section 20's page rules stay, with the changes marked "changed by section 21" in 20.8 (S3, S6, S9 to S12, S24, 20.8.7). 20.8.8 (2026-12-16) changes the result layout of both modes again.

### 21.2 Forms mode

| # | Rule |
|---|---|
| F1 | (Superseded by 20.8.12, Advanced removed.) (Partly superseded by 20.8.11, OS19.) The **forms mode** is one saved value per selected year Y, for the household: "current" (the default, and today's behavior: the boxes hold the person's current forms) or "new" (the boxes hold new forms the person will hand in) (New forms 4) |
| F2 | (Superseded by 20.8.12, Advanced removed.) (Superseded by 20.8.11, OS19.) Pressing "Work it out for me" sets it to "new" (21.4). "Clear" sets it to "current" and empties the boxes of 21.4 B5 |
| F3 | (Superseded by 20.8.12, Advanced removed.) (Superseded by 20.8.11, OS19.) Editing any box in "new" mode keeps the mode and removes that box's "suggested" tag. Nothing else sets the mode |
| F4 | (Superseded by 20.8.12, Advanced removed.) The mode changes only wording and layout of the result (21.6) and the notes in "More" (21.7). It never changes the input sent, so the plan's numbers depend only on what the boxes hold |

### 21.3 The plain new form per person

For each person in `w4People`, only for forms the page shows for that person (Form W-4 for every working person, Form IT-2104 for `workState` "NY", Form NJ-W4 for `workState` "NJ"; IT-2104 line 2 and line 4 only at a NYC home and line 5 only at a Yonkers home, as S7). The column is the household's filing status (New forms 2).

| Form, line | joint | single | head of household | married filing separately | Source |
|---|---|---|---|---|---|
| W-4 Step 1(c) | "Married filing jointly or Qualifying surviving spouse" (`joint`) | "Single or Married filing separately" (`single`) | "Head of household" (`hoh`) | "Single or Married filing separately" (`single`) | `research/36` answer 1; M1 page 2, M2 page 1 |
| W-4 Step 2(c) box | not checked | not checked | not checked | not checked | answer 2; M1 pages 2 and 4, M3 page 3 |
| W-4 Step 3 (changed by New forms 16 and Near zero 1) | 21.3.1 (S_r of step 11) on the form that carries it; 0 on the other person's form | 21.3.1 | 21.3.1 | 21.3.1, each person's own return | `research/37` answers a to c; Q1 pages 2 and 4, Q2 pages 1 and 2; `research/38` answer 1 (V10 (b)(2)(iv), V7) |
| W-4 Steps 4(a), 4(b), 4(c) | 0 | 0 | 0 | 0 | answer 3; M1 pages 2 and 4, M3 page 3, M5 pages 4 and 7 |
| IT-2104 status | "Married" (`married`) | "Single or Head of household" (`single`) | "Single or Head of household" (`single`) | not chosen: the person picks it | answer 4a; M6, M7 |
| IT-2104 lines 1 and 2 (allowances) (changed by State allowances 1) | 21.3.3 (n1_r, n2_r of steps 16 and 17) on the form that carries them; 0 on the other person's form; 0 written as "0" | 21.3.3 | 21.3.3 | 21.3.3, each person's own return | answer 4b; M6, M7 "If you want more tax withheld, you may claim fewer allowances"; `research/39` 2.1, 2.2 (H1, H2 "Do not claim more total allowances than you are entitled to") |
| IT-2104 lines 3, 4, 5 | 0 | 0 | 0 | 0 | answer 4c; M6, M9 part P |
| NJ-W4 line 2 | box 2 | box 1 | box 4 | box 3 | answer 5; M10 page 1 |
| NJ-W4 line 3 letter (changed by State allowances 4) | 21.3.4 (a letter only at a New Jersey home, when it takes out less without leaving tax to pay); otherwise none | none | 21.3.4 | none | answer 5; M10 page 1, M11 page 24 (Rate A for boxes 1 and 3, Rate B for 2, 4, 5); `research/39` 5.1 (H4 Instruction A, H6) |
| NJ-W4 line 4 (allowances) | 0 | 0 | 0 | 0 | answer 5; M10 page 1 (not established that fewer than entitled is allowed; 21.9 item 4). Kept by State allowances 5: what an allowance may stand for has no official text (`research/39` 5.2; 21.9 item 14) |
| NJ-W4 line 5 | 0 | 0 | 0 | 0 | answer 5; M10 page 1, M11 page 10 |

- Never chosen by the button: the IT-2104 box "Married, but withhold at higher single rate". M7 says couples both working with combined wages under $107,650 "should each" mark it; that is advice for accuracy, and the extra amount on line 3 does the same job, as M7's own advice for $107,650 or more shows ("enter the additional withholding amount on line 3"). It also keeps the open point 19.13 item 3 (two Table B readings) out of the button's forms.
- **The IT-2104.1 percent boxes** (New forms 12): "IT-2104.1, Part 1" (shown at a NJ home with `workState` "NY") and "IT-2104.1, Part 3" (shown for a Yonkers worker), S7. Every shown percent box gets 100 on every press, whatever it held, a value the person typed included, and carries the "suggested" tag (changed by New forms 17; owner: "it should fill out every single form item including IT-2104.1 part 1". First written as: an empty box gets 100 and a typed value is kept, which left a typed 0 in place and put the whole New York tax on Line 3). A person whose work really is partly done elsewhere edits the box after the press (F3), and the result then lists the entry as theirs (21.6 R7). Why 100: the page counts all pay from a New York job as New York pay and all pay from a Yonkers job as Yonkers pay (the "Not covered" rows "Days-worked-from-home allocation" and "Yonkers job partly outside Yonkers"; Homes 4), so 100 is the one entry that agrees with the tax the page computes; and with no IT-2104.1 on file the employer withholds on all wages (M9 part I; answer 6), which is what 100 means. Leaving the box empty after a press looked as if the button had skipped it.
- **Proof that 100 changes no number.** The two boxes reach the engine only as `it2104.nyPercent` and `it2104.yonkersPercent` of X' (20.3; an empty box is left out, I8). 20.4.1 cleans them: blank gives 10,000 (100%); the number 100 is "a number 0 to 100", rounded to 2 decimals (100.00) and stored in hundredths of a percent, 10,000. Every later rule reads only the cleaned value (20.5.1 `ny` pct, `yonkers` v; 19.5 step 1, 19.8 step 1), and 100 is valid, so no check of 20.4.3 changes (check 3 reads the status only, check 5 sees no invalid entry). So every FieldNext, TaxNext and the headline of `nextYearPlan` are identical with the box empty and with 100, and this year's input X does not contain the boxes at all (NP1). X' itself differs by the one key `nyPercent: 100` (or `yonkersPercent: 100`), which the engine reads as blank.
- The other-state question (S8) is answered by the button wherever this year's "Tax already taken out" amount settles it, replacing any answer, the person's own included (21.4 B10, New forms 13, changed by New forms 17); otherwise an answer the person chose is kept and an empty one is left for the person.
- Never touched by the button (facts only the person knows, or the person's own choice): Question 1 (pay), Question 2 (paychecks), an other-state answer the person chose where B10 gives no certain answer, the IT-2104 status the person picked for married filing separately (21.4 B1), and "who takes the extra" (S13). Boxes the page hides are neither filled nor emptied.
- Why each entry is allowed (New forms 2): every plain entry is one the form or its instructions let an employee make (`research/36` section 5), and each one either matches the return or takes out more, never less, than the entry it leaves out. Step 3 (New forms 16) is at least the amount the form's own printed Step 3 rule gives for the dependents on the return (21.3.1 step 5), a statement the form itself asks for; above it (Near zero 1, steps 8 to 11) it is at most the child tax credit and credit for other dependents the return the page computes expects, which the regulation lets an employee count ("Any credit under section 24(a) that the employee reasonably expects to be able to claim", `research/38` V10 (b)(2)(iv)), so it is a statement with a reasonable basis (V14, V3 page 9). The civil penalties cover only statements that "reduce the amount of tax withheld" (M5 page 9) or decrease it (M6, M8); leaving Step 2(c) and Step 4(a) empty is covered by the form's own "Your privacy" text, which names Step 4(c) as the alternative (M1 page 4; answer 8). IT-2104 lines 1 and 2 (State allowances 1) are at most the count the form's worksheet gives, which the instructions make the limit ("Do not claim more total allowances than you are entitled to", H2) and below which any count is allowed ("you may claim fewer allowances", H2); the certificate covers exactly that ("I certify that I am entitled to the number of withholding allowances claimed on this certificate", H1). The NJ-W4 letter (State allowances 4) is the one the form's own chart gives for the person's wages (H4), a method the form leaves to the person's choice.

#### 21.3.1 Form W-4 Step 3 (New forms 16)

Added by New forms 16 (owner: "the w4 dependents box is coming out to $0 when it should be much greater"; the owner decides the button fills Step 3 with the amount the form asks for, from the dependents already entered on the page). Step 3 of the plain form holds the amount the form's printed Step 3 rule gives for next year's return, from the dependents as the next-year call sees them, for the edition of Form W-4 the plan is for (year Y + 1). The rule, word for word the same on the 2026 form and the 2027 draft except the amount per child (`research/37` answer a; Q1 page 2, Q2 page 1): "If your total income will be $200,000 or less ($400,000 or less if married filing jointly): (a) Multiply the number of qualifying children under age 17 by $2,300 [2026: $2,200] ... (b) Multiply the number of other dependents by $500".

Per return r of the next-year call (joint, single, head of household: the one return; separate: return A of Spouse 1, return B of Spouse 2), with G = `PARAMS[Y + 1].paycheck.fed.w4Step3` (21.3.2):

1. **Dependents on r**: section 2 "How each status reads" `dependents`: joint, single and head of household every entered dependent; separate the dependents whose `claimedBy` names r (X' carries the explicit `claimedBy` X sends, 18.4 I5; a missing one goes by the default claimant rule of section 2). Ages are those X' sends, unchanged from X (18.4 I5).
2. **Counts**: n_c = dependents on r whose `age` is below G.`childAgeLimit`; n_o = every other dependent on r. `student` is not read. The form's words (`research/37` answer c, Q1 page 4, Q2 page 2): a qualifying child is "under age 17 as of December 31, must be your dependent who generally lives with you for more than half the year, and must have the required social security number"; other dependents are those "for whom a child tax credit can't be claimed, such as an older child or a qualifying relative". The page asks nothing about living arrangements or social security numbers and its return already assumes both for these credits; its split is the one section 2's table uses for the federal child tax credit ("under 17") and the credit for other dependents ("every other dependent").
3. **Total income** I_r: `fed_agi` of r in the next-year result (joint, single, head of household `values.fed_agi`; separate `returns[r].values.fed_agi`), whole dollars. Why: the form does not define "total income" (`research/37` section 6 item 1). Form 1040 line 9 is "total income" and AGI (line 11) is line 9 less the line 10 adjustments; no input of section 2 is a line 10 adjustment (self-employment and the other adjustment items are not inputs and capital losses are not covered, section 1 "Not covered"; pre-tax payroll amounts are already left out of box 1 wages, section 4), so on this page `fed_agi` is line 9. Investment income is in it, as in line 9. By NY2 `values` and `returns` do not depend on any `nextYear` key, so every next-year call for the same household gives the same I_r, whatever its form entries.
4. **Income limit** L_r = G.`incomeLimit[s]`, s the household's filing status (`joint`; `single`, `hoh`, `separate`).
5. **Amount** A_r (cents) = n_c x G.`perChild` + n_o x G.`perOtherDependent` when I_r x 100 <= L_r; 0 when I_r x 100 > L_r (neither edition gives a Step 3(a) or 3(b) amount above the limit, `research/37` section 2). A_r is a whole number of dollars.
6. **Which form carries it** ("Complete Steps 3-4(b) on Form W-4 for only ONE of these jobs. Leave those steps blank for the other jobs. (Your withholding will be most accurate if you complete Steps 3-4(b) on the Form W-4 for the highest paying job.)", `research/37` answer b; Q1 page 2, Q2 page 1):
   - Single and head of household: the filer (`spouses[0]`).
   - Joint: with one person in `w4People`, that person; with two, the person with the higher `salary` of X' (next year's pay, 20.3 I6, in cents), the form's "highest paying job"; equal pay: "You" (`spouses[0]`). The other person's Step 3 is 0.
   - Married filing separately: each person in `w4People` carries A_r of their own return, with the dependents on that return. The form supports this: the "only ONE" sentence covers "these jobs" of Step 2, which are the jobs of a person who "hold[s] more than one job at a time" or of a couple "married filing jointly" who both work (Q1 pages 2 and 4); a spouse filing separately with one job is in neither case. The form's limit for this status is $200,000 (only "married filing jointly" has $400,000), and its Credits Worksheet warns only that a separate filer "may not be eligible for certain credits"; the child tax credit and the credit for other dependents are not among the credits a separate return loses (section 6, "same, own claimed dependents").
   - Every person in `w4People` who does not carry A_r gets Step 3 = 0.
7. **Printed amount**: A_r is the amount the form prints (steps 1 to 5). Until Near zero 1 it was written as it stands; since then step 11 decides what is written, and A_r is its lower end.
8. (Extended by 24.6: plus `fed_scholarship_credit`.) **Expected credit** K_r (cents) = 100 x (`fed_ctc_nonrefundable` + `fed_actc`) of r in the next-year result (joint, single, head of household `values`; separate `returns[r].values`), both whole dollars (section 11): the child tax credit and credit for other dependents the return uses after the income phase-out of section 6 (Schedule 8812), the part that lowers the tax and the refundable part. By NY2 it does not depend on any `nextYear` key, so every next-year call for the household gives the same K_r. No other credit is counted (Near zero 2): not `fed_care_credit`, not `fed_eitc`, not `fed_excess_ss_credit`.
9. **Extra Medicare kept back** M_r (whole dollars) = max(0, `fed_addl_medicare_withheld` - `fed_addl_medicare`) of r: the Additional Medicare Tax employers take out above what the return owes. 16.7.1 counts it in the federal T (`fed_total_tax` - `fed_addl_medicare_withheld`), so the federal `balance` already includes it as money back; step 11 keeps it out of Step 3 (Near zero 4).
10. **Probe calls.** X'_0 = X' with every box as 21.4 B1 leaves it before Step 3 (the plain entries of 21.3, every change line 0, the percent boxes 100, the other-state answers of B10) (since State allowances 1, every IT-2104 allowance 0 and no NJ-W4 letter: 21.3.3 and 21.3.4 fill them after Step 3, and the federal balance does not read them, 21.3.3 "Order") and every Step 3 box at its A_r on the form that carries it (step 6), 0 on the others. For a whole number of dollars v, b_r(v) = `nextYearPlan.returns[r].fed.balance` of the next-year call on X'_0 with the carrier's `w4.step3` = v, every other box as in X'_0. b_r(v) reads only the Forms W-4 of the people on r (20.5.1, 20.5.2), so for married filing separately the other return's Step 3 does not change it. b_r is nondecreasing in v: Step 3 enters only `fedPaycheck` step 4, X = max(0, G - `step3` x 100) + ..., which does not rise when v rises; both readings round a value that does not rise, the plan takes the smaller of two values that do not rise, so C_j and `projected` do not rise and `balance` = T_j - `projected` does not fall (T_j is fixed, NY2).
11. **Written amount** S_r (whole dollars), with U_r = max(A_r, K_r) / 100:
    - S_r = A_r / 100 when the carrier's federal tax is not on route `EXACT` in the call on X'_0, or when b_r(A_r / 100) > -M_r. (A needed extra, or an excess no larger than the extra Medicare, stays as before: the printed amount, and Step 4(c) covers any shortfall.)
    - Otherwise S_r = the largest whole number v with A_r / 100 <= v <= U_r and b_r(v) <= -M_r. It exists (v = A_r / 100 qualifies) and is unique; by the monotone b_r every v below it qualifies and every v above it up to U_r does not.
    - Written into the carrier's Step 3 box (`w4.step3`) in whole dollars by 21.4 B1; every other person's Step 3 is 0. When `PARAMS[Y + 1].paycheck` does not exist, Step 3 is 0 (the plan is then not on the exact route, 20.4.3 check 1, and R1 shows no entries).
    - Any search that returns this S_r is allowed (Near zero 3). Halving the interval needs at most 1 + ceil(log2(U_r - A_r / 100 + 1)) calls per return, 16 for U_r up to $32,767; the two returns of married filing separately can share each call, because each b_r reads only its own people.

What S_r gives (Near zero 1 to 4):
- At or below the income limit, A_r is kept even when it is more than K_r (a credit partly unusable, or a refundable part limited by earned income): the form prints it, and Step 4(c) is worked out against the form as entered, so the year still comes out even (21.11 case N10). When K_r > A_r and the forms take out too much, S_r rises toward K_r as above the limit.
- Above the limit (A_r = 0), S_r is 0 when the forms already need an extra (b_r(0) > 0) or take out no more than the extra Medicare (b_r(0) > -M_r): Step 3 would only make Step 4(c) larger by the same amount (`research/38` V7: Steps 3 and 4(c) "could be combined into one net amount"). Otherwise S_r is the expected credit K_r, or less when K_r would leave tax to pay.
- Never more than U_r = max(A_r, K_r) / 100: above the printed amount the regulation's limit is the credit the employee "reasonably expects to be able to claim" (V10 (b)(2)(iv)) and the certificate "shall in no event exceed the amount to which the employee is entitled" (V13 3402(f)(2)(A)); never so much that the federal balance rises above -M_r: the IRS Estimator sizes Step 3 for "a $0 refund" and warns "Entering a value higher than what the estimator recommends in step 3 may cause you to owe taxes" (V7).
- After S_r is written, the federal tax of r is not an `INCREASE` in B2's call whenever S_r > A_r / 100 (b_r(S_r) <= -M_r <= 0 with every change line 0, so it is `BALANCED` or `OVER_WITHHELD` `NO_EXTRA_ON_FORM`): Step 3 never turns into a larger Step 4(c).
- The zero floor: when the carrier's own federal withholding before Step 4(c) is used up (Worksheet 1A line 3c "If zero or less, enter -0-", 19.4 step 4), a larger Step 3 lowers nothing more, b_r stops moving, and S_r reaches U_r with money still coming back. Step 3 still goes on the carrier's form only: "Complete Steps 3-4(b) on Form W-4 for only ONE of these jobs" (`research/37` answer b), and the regulation adds that an employee "must follow the instructions to the Form W-4" (V9 (e)(4)), so the rest is never moved to the other spouse's form. R9 says what comes back.

**Other credits are not added** (kept by Near zero 2: the federal regulation counts the child tax credit as "Any credit under section 24(a) that the employee reasonably expects to be able to claim" (V10 (b)(2)(iv)), with no cap but the reasonable expectation; every other credit is an "estimated" item whose amount "In no event shall ... exceed" last year's filed return plus "determinable additional amounts" (V9 (e)(1)), and the page has no filed return and no rule for those amounts, `research/38` section 9 item 3). The 2026 form adds "the amount for other credits" to 3(a) + 3(b); the 2027 draft adds only 3(a) + 3(b) "If you do not expect to claim any other credits", and otherwise sends the person to the Credits Worksheet, whose line 2 is 3(a) + 3(b) and whose line 16 adds amounts 0 or more (Q1 pages 4 and 6). The button enters 3(a) + 3(b) only, so its entry is at most what either edition allows, and it takes out the same or more, never less (Worksheet 1A: Step 3 is subtracted, `research/37` answer d). Every other credit of the return (the care credit, the earned income credit) is already in the federal tax the plan covers (`fed_total_tax`, section 6 "Total tax"; 16.7.1), so the exact route's Step 4(c) amount is figured with them and the year still comes out even. A sentence that lets a person enter less than the worksheet's line 16 is not established (`research/37` section 6 item 2; 21.9 item 6). Since Near zero 1 the same reasoning covers an S_r below K_r: the Estimator says "You may enter multiples of $500 up to the amount recommended by the estimator" (V7), so less than the full amount is allowed, and less takes out more, never less.

**Why this does not conflict with 20.5.7** (which stays). 20.5.7 is about a *decrease amount*: the plan never adds to the Step 3 of a person's copied current form to lower withholding, because the only text for that method is Pub 505 for withholding "figured based on a 2026 Form W-4" and no 2027 source exists. The button's Step 3 is the credits entry of a new form, and its amount is the one the form itself prints for its own edition, for the dependents on the return (Q1 page 2 for 2027, Q2 page 1 for 2026). Up to A_r it does not depend on any balance, excess or paycheck count. Above A_r (Near zero 1) it depends on the balance, but only as an upper limit on a credit the return expects (steps 8 to 11): it is never more than K_r, it is never sized to an excess that has another cause (extra Medicare, refundable credits, other credits), and it is worked out only on a new form whose every other box the button writes; a copied current form gets no Step 3 advice at all; the engine still never returns a `W4_STEP3` line or a `step3_add` for the plan (20.5.4, 18.11 P15); and the employer applies whatever Step 3 holds as Worksheet 1A lines 3a to 3c (Pub 15-T 2027: "Employers use the amount on this line as an annual reduction in the amount of withholding", `research/37` answer d), which is `fedPaycheck` step 4 (19.4). The plan then works out Step 4(c) against the form as entered, Step 3 included (20.5.1), so a Step 3 amount larger than the credits turn out to be is covered by Step 4(c), never left owing.

**Provisional.** The 2027 values come from the early release draft (Q1). `PARAMS[2027].provisionalItems` gains, after item 23 (20.7), item 24: "Form W-4 for 2027, Step 3: the amounts per child and per other dependent and the income limit are from the draft form". It is shown as every item is (18.11 P4) and goes when the final 2027 form confirms the four values of 21.3.2.

#### 21.3.2 Parameters (New forms 16)

Group `PARAMS[year].paycheck.fed.w4Step3`, in both builds, data only (hard rule 4: the page never compares years, it reads `PARAMS[Y + 1]`). The builds store cents, as 19.11. Read by the page (`TaxEngine.PARAMS`) and by the comparison harness (21.10); no function of either build reads it.

| Key | 2026 | 2027 | Source | 2027 status |
|---|---|---|---|---|
| `perChild` | 220,000 ($2,200) | 230,000 ($2,300) | 2026: Q2 (K5) page 1 "Multiply the number of qualifying children under age 17 by $2,200"; 2027: Q1 (K4) page 2 "by $2,300" | draft form, provisional item 24 |
| `perOtherDependent` | 50,000 ($500) | 50,000 ($500) | Q2 page 1, Q1 page 2 "Multiply the number of other dependents by $500" | draft form, item 24 |
| `childAgeLimit` | 17 | 17 | Q2 page 1, Q1 page 2 "under age 17"; Q1 page 4 "under age 17 as of December 31" | draft form, item 24 |
| `incomeLimit` | `joint` 40,000,000 ($400,000); `single`, `hoh`, `separate` 20,000,000 ($200,000) | the same | Q2 page 1, Q1 page 2 "If your total income will be $200,000 or less ($400,000 or less if married filing jointly)" | draft form, item 24 |

2026 is the final form (the plan for 2026, when 2025 is selected). The 2027 `perChild` equals `fed.ctcPerChild` (18.10.1) and the age equals `ctcAgeLimit`, but these keys hold what the form prints, not the law, so they are kept apart.

#### 21.3.3 Form IT-2104 lines 1 and 2 (State allowances 1 to 3)

Added by State allowances 1 (owner: the button wrote 0 allowances and the result said "About $2,281 back ... More New York State tax is taken out of pay than needed"; "the button should figure out tax form values for everything", each tax as close to zero as the form lawfully allows). The worksheet in the instructions gives the count a person is entitled to; any whole number from 0 to that count may be written, and no more: "Calculate the number of withholding allowances you want to claim in Part 1 and Part 4 of the worksheet. If you want more tax withheld, you may claim fewer allowances." and "If the higher wage-earning spouse claims all the allowances the couple is entitled to, and the lower wage-earning spouse claims zero allowances, your withholding will better match your total tax liability. Do not claim more total allowances than you are entitled to." (`research/39` 2.2; H2, the 2027 web instructions; H3, the 2026 PDF, has the same words). The form itself: "I certify that I am entitled to the number of withholding allowances claimed on this certificate." (H1). The aim is the one of 21.3.1 steps 7 to 11: the largest entry that leaves the tax's next-year balance with no tax to pay.

Per return r of the next-year call (joint, single, head of household: the one return; separate: return A of Spouse 1, return B of Spouse 2), with s the household's filing status (`joint`, `single`, `hoh`, `separate`), G = `PARAMS[Y + 1].paycheck.ny.it2104Worksheet` (21.3.5), and V the values of r in the next-year call on X'_0 of 21.3.1 step 10 (joint, single, head of household `values`; separate `returns[r].values`). By NY2, V does not depend on any `nextYear` key, so every next-year call of the press gives the same V, whatever its form entries. Every count below is a whole number, 0 or more.

12. **Worksheet lines** (H2 "Part 1", "Part 2", "Part 4"; the line words are quoted in `research/39` 2.1; why each reading, `research/39` section 3):

    | Line | The form's words | Value on the page |
    |---|---|---|
    | 6 | "Enter the number of dependents that you will claim on your state return (do not include yourself or, if married, your spouse)" | the number of dependents on r (21.3.1 step 1) |
    | 7 | "College tuition credit" ("enter 1 for each credit you expect to claim on your state return") | 0: the credit is not covered (section 1) and the page computes none (21.9 item 17) |
    | 8 | "New York State household credit" (enter 1) | G.`perSmallCredit` when V.`ny_household_credit` > 0, else 0 |
    | 9 | "Real property tax credit" (enter 1) | 0: IT-214 is not covered (section 1; 21.9 item 17) |
    | 10 | "Child and dependent care credit" ("enter 3 for each credit you expect to claim on your state return") | G.`perLargeCredit` when V.`ny_care_credit` > 0, else 0 |
    | 11 | "Earned income credit" (enter 3) | G.`perLargeCredit` when V.`ny_eitc` > 0, else 0 |
    | 12 | "Empire State child credit" (enter 3) | G.`perLargeCredit` when V.`ny_escc` > 0, else 0 |
    | 13 | "New York City school tax credit: If you expect to be a resident of New York City for any part of the tax year, enter 2." | G.`nycSchool` when `home` is "NYC", else 0 (the household lives at its home all year, section 1) |
    | 14 | "Other credits (see instructions)." | 0 (21.9 item 16) |
    | 15 | "Head of household status and only one job: If applicable, enter 2." | G.`hohOneJob` when s is `hoh` (every person has one job, 20.2.1), else 0 |
    | 16 | "Enter an estimate of your federal adjustments to income ... Divide this estimate by $1,000. Drop any fraction" | 0: no input of section 2 is a federal adjustment to income (21.3.1 step 3) |
    | 17 | "If you expect to be a covered employee of an employer who elected to pay the employer compensation expense tax ... enter the number from line 28" | 0: the page has no input for it and computes no credit for it (21.9 item 18) |
    | 18 | "If you expect to itemize deductions on your state tax return, complete Part 2 and enter the number from line 23. All others enter 0." Line 22 "Subtract line 21 from line 20 (if line 21 is larger than line 20, enter 0 ...)"; line 23 "Divide line 22 by $1,000. Drop any fraction" | when V.`ny_itemizes` is true: floor(max(0, V.`ny_deduction` x 100 - G.`stdDeductionTable`[s]) / G.`unit`); else 0 |
    | 19 | "Add lines 6 through 18. Enter the result here and on line 1 of Form IT-2104." | L6 + L7 + ... + L18 |
    | 31 | line 29 "Enter the amount from line 6"; line 30 "Add lines 15 through 18"; line 31 "Add lines 29 and 30. Enter the result here and on line 2 of Form IT-2104" | L6 + L15 + L16 + L17 + L18 |

    Line 18 reads `ny_deduction` because it is the larger of the New York standard deduction and the IT-196 total, and `ny_itemizes` is true exactly when the IT-196 total is the larger (section 8), so when it is true `ny_deduction` is the IT-196 amount line 20 asks for ("enter the amount from line 49"). G.`stdDeductionTable` is the worksheet's own table for the federal filing status ("Based on your federal filing status, enter the applicable amount from the standard deduction table"), not the law's standard deduction, as 21.3.2 keeps the W-4's printed figures apart from the law. The row "Single (can be claimed as a dependent) $3,100" never applies: being someone else's dependent is not covered (section 1). Lines 8, 10, 11 and 12 ("for each credit you expect to claim on your state return") read the next-year return the page computes; on a New York nonresident return (a New Jersey home) every one of these keys is 0 (section 11 table), so these lines are 0 there with no separate rule.

13. **Nonwage reduction** ("If you have more than $1,000 of income from sources other than wages (such as self-employment income, interest, dividends, or alimony received) and do not make estimated tax payments for that income, reduce the number of allowances claimed on line 1 and line 2 (if applicable) of the form by one for each $1,000 of nonwage income.", H2): q_r (cents) = `interest` + `ordDividends` + `stGains` + `ltGains` of r as section 2 assigns them after its checks (joint, single, head of household the household amounts; separate each amount split by `allocation.investmentShareA` by section 2's allocation rule, rounded half up to the cent on its own). `qualDividends` is not added: it is part of `ordDividends` (section 2). R_r = floor(q_r / G.`nonwageUnit`) when q_r > G.`nonwageThreshold`, else 0. The condition "do not make estimated tax payments for that income" holds on the page: the plan never assumes estimated payments (20.5.3 pays a shortfall through the forms or directly). Whether it applies to a nonresident's investment income, which New York does not tax, is 21.9 item 15; the reduction is applied (fewer allowances, always allowed).

14. **Worksheet count** ("If you calculate a negative number of allowances (less than zero) ... enter 0", H2): W1_r = max(0, L19 - R_r). At a NYC home W2_r = max(0, L31 - R_r); at any other home there is no line 2 (the box is shown only at a NYC home, S7).

15. **Who carries the count** (H2 "Married couples with both spouses working", quoted above; the same rule as 21.3.1 step 6):
    - Changed by section 22 (22.9 B12): for line 1, a person whose fixed-percent option is on is never the carrier; line 2 keeps the rule below.
    - Single and head of household: the filer, when `workState` is "NY".
    - Joint: among the people on r with `workState` "NY" (the only ones with a Form IT-2104, S7), the one with the higher `salary` of X' (next year's pay, 20.3 I6); equal pay: `spouses[0]`. With one such person, that person. The other person's lines 1 and 2 are 0.
    - Married filing separately: each person with `workState` "NY" carries the count of their own return, once that person has picked the IT-2104 status (21.3 leaves it not chosen; until then the New York taxes are not on the exact route, 20.4.3 check 3, and steps 17 and 18 give 0).
    - Nobody on r with `workState` "NY": no IT-2104 on r; nothing to write.

16. **Where more allowances stop mattering.** For the carrier with P = `paychecks` and N its table count (20.2.2), g = roundHalfUp(`salary` x 100, P) cents (the carrier's gross pay per paycheck, 20.5.1), Z1_r = ceil(g / C1) and Z2_r = ceil(g / C2), C1 = `PARAMS[Y + 1].paycheck.nys.tableC[N]` and C2 = `PARAMS[Y + 1].paycheck.nyc.tableC[N]` (the value of one allowance per paycheck, 19.11.2). Proof that a count a >= Z1_r gives the same New York State and Yonkers amounts as Z1_r: the wage base w_fed <= g (20.5.1, every pre-tax amount is 0 or more), the New York wages v = roundHalfUp(w_fed x pct, 10,000) <= w_fed (pct <= 10,000), so net = v - (B + a x C1) <= g - a x C1 <= 0 for every Table B value B >= 0, and 19.5 step 3 gives `base` 0 on every reading (the "higherSingle" readings included); `yonkersResidentPaycheck` reads the same `stateBase` (19.7). The same holds for line 2 and `nycPaycheck` with C2 (19.6). So every probe with a >= Z1_r gives the balances of Z1_r. A count above Z1_r claims allowances that change no paycheck; fewer is always allowed (H2 "you may claim fewer"), and above 14 the employer must send the form to the state (H2 "Claiming more than 14 allowances"), so the search stops at Z1_r (State allowances 3). When N does not exist (Question 2 blank or not a covered count), the tax is not on the exact route and steps 17 and 18 give 0.

17. **Line 1 written**, n1_r. Probe calls: for whole numbers a and c, ny_r(a), yk_r(a) and nyc_r(c) are `nextYearPlan.returns[r].ny.balance`, `.yonkers.balance` and `.nyc.balance` of the next-year call on X'_0 with Step 3 at S_r (21.3.1 step 11), the carrier's `it2104.line1` = a and `it2104.line2` = c, and every other box as in X'_0 (allowances 0, no NJ-W4 letter, every change line 0). ny_r and yk_r read only line 1 and nyc_r only line 2 (20.5.1: line 1 enters `nysPaycheck` and `yonkersResidentPaycheck`, line 2 only `nycPaycheck`); none reads a Form W-4 or NJ-W4 entry, and T_j is fixed (NY2). So a and c may be probed in the same call, and in the same calls as 21.3.1's Step 3 probes.
    - n1_r = 0 when r has no carrier, W1_r = 0, or the New York State tax of r (and at a Yonkers home also its Yonkers tax) is not on route `EXACT` in the call on X'_0.
    - Otherwise n1_r = the largest whole number a with 0 <= a <= min(W1_r, Z1_r), ny_r(a) <= 0 and, at a Yonkers home, yk_r(a) <= 0. When no a qualifies (ny_r(0) > 0 or yk_r(0) > 0: the plain form takes out too little), n1_r = 0 and B2 puts the shortfall on line 3 (or line 5) as before.
    - Not monotone. The New York tables print column 5 amounts rounded to the cent, so the amount taken out is not always nondecreasing in wages: on `nysPaycheck` and `nycPaycheck` for 2027 at 0 allowances (every N, wages in $1 then $10 steps up to $120,000 a paycheck) there are 16 places where one more step of wages takes out 1 to 12 cents less (State, single, twice a month, wages $6,877.00 to $6,878.00: $396.65 to $396.58; City, single, every two weeks, wages $769.00 to $770.00: $14.97 to $14.95; `research/39` section 3). So ny_r may step down by a dollar as a rises, and a halving search can miss the largest a. The builds test a = min(W1_r, Z1_r), then one less, down to the first that qualifies, stopping after a = 1: a = 0 is never probed, because n1_r is 0 whether or not it qualifies. So a count of 0 (min(W1_r, Z1_r) = 0) makes no probe call, and the scan makes at most min(W1_r, Z1_r) probe calls per return. Any other search is allowed only with a proof that it returns the same n1_r (as Near zero 3 allows for Step 3).

18. **Line 2 written** (NYC home only), n2_r: as step 17 with W2_r, Z2_r, nyc_r and the New York City tax's route, and no Yonkers condition. Both n1_r and n2_r go into the carrier's IT-2104 "Line 1, allowances" and "Line 2, allowances" boxes as whole numbers by 21.4 B1 (0 written as "0", R5); every other person's lines 1 and 2 are 0.

What n1_r and n2_r give (State allowances 1 and 2):
- After the press the New York taxes of r are not an `INCREASE` because of the allowances: B2's call has n1_r and n2_r in the boxes with every change line 0, and ny_r(n1_r) <= 0, yk_r(n1_r) <= 0, nyc_r(n2_r) <= 0, so each such tax is `BALANCED` or `OVER_WITHHELD` `NO_EXTRA_ON_FORM` and the plan writes no line 3, 4 or 5 for it. When n is 0 with a shortfall, B2 writes the extra exactly as before.
- What still comes back is less than one more allowance is worth, or the whole refund when n = W ("the form allows no more") or n = Z (the job then takes out no tax at all). R9 says which (21.6).
- At a Yonkers home one line 1 count serves both taxes, so it stops at whichever of the two would first leave tax to pay.
- Joint at a New Jersey home with one New York job and one New Jersey job: only the New York job's form carries allowances; the New Jersey job's NJ-W4 is 21.3.4.
- In "current" mode (copied current forms) nothing changes: the plan never advises raising allowances on a copied form (20.5.4 "never allowances raised" stays). The worksheet count is worked out only when the button is pressed (21.4 B1) and read in the texts of "new" mode (21.6 R9, R15; 21.7 M6).

**Order of the steps, and why it does not change the result.** The press fills, in this order: Step 3 (21.3.1 steps 7 to 11), IT-2104 lines 1 and 2 (steps 12 to 18), the NJ-W4 letter (21.3.4 steps 19 to 23). Each search reads only one tax's balance, and each balance reads only its own form's boxes: `fed` only Forms W-4 (20.5.1 `fedPaycheck`); `ny`, `nyc` and `yonkers` only IT-2104 entries and the IT-2104.1 percents (`nysPaycheck`, `nycPaycheck`, `yonkersResidentPaycheck`, `yonkersNonresidentPaycheck`); `nj` only NJ-W4 entries (`njPaycheck`); every optional tax counts 0 on the exact route (`otherStateTax` "no"; "yes" is never exact, 20.4.3 check 6). Every T_j and every worksheet line come from `values`, which no `nextYear` key moves (NY2). New Jersey's credit for tax paid to New York (Schedule NJ-COJ) is figured from the New York tax on the return, not from what is withheld, so New York allowances do not move the New Jersey balance. So the Step 3 a search finds does not depend on the IT-2104 or NJ-W4 boxes, and the reverse; any order gives the same boxes. The order above is fixed only so both builds and the harness describe the same calls.

**Real-world note, kept as open points.** At a New Jersey home a New York employer whose New York amount falls below the New Jersey amount "must withhold New Jersey taxes in addition" (NJ-WT, K22 page 8; 19.10). The plan counts 0 for that optional tax (`otherStateTax` "no") and 19.13 items 6 and 7 cover it. More New York allowances lower the New York amount and make that case more likely; the page already says New Jersey tax may be due directly.

**Alternative recorded, not chosen** (21.9 item 19): write n + 1 when n < min(W, Z) and let B2 add a small line 3 extra, which gets within `tolerance` of zero instead of within one allowance. Not chosen: line 3 works only "under special agreement with your employer" (H1; note M1), so a form that needs no line 3 is the one that does not depend on the employer.

#### 21.3.4 Form NJ-W4 line 3, the rate letter (State allowances 4 and 5)

Added by State allowances 4. The form gives the letter from a printed chart for line 2 boxes 2, 4 and 5; using it is the person's choice ("If you have chosen to use the wage chart below, enter the appropriate letter."; "If you have chosen this method, enter the "letter" of the withholding rate table on Line 3 of the NJ-W4.", H4) and the state's advice for two earners ("an employee should use the wage chart on the form to determine the rate to use when calculating State withholding amounts", H6). The chart "is designed to increase withholdings on your wages, if these wages will be taxed at a higher rate due to inclusion of other wages or income on your NJ-1040 return" (H4), but on rows with high own wages Rates C, D and E take out less than Rate B (annual tables, H4 page 2: Rate C is below Rate B above $232,500, Rate D above $260,000, Rate E above $454,000; `research/39` 5.3). So the letter is a lawful way for a high earner whose cell is C, D or E to take out less. Per return r, with H = `PARAMS[Y + 1].paycheck.nj.wageChart` (21.3.5), for each person p on r with a Form NJ-W4 (`workState` "NJ"):

19. **When it applies**: the household's home is "NJ" (the chart speaks of the NJ-1040; a New York home files the NJ-1040NR, 21.9 item 21), the line 2 box written by 21.3 is 2 or 4 (the button never writes box 5), and the New Jersey tax of r is on route `EXACT` in the call on X'_0. Otherwise p's line 3 stays blank.
20. **The cell.** Two readings of "your wages" and "the total for all other wages (including your spouse's/civil union partner's wages)" (H4 "HOW TO USE THE CHART" steps 1 to 4), in cents: (a) gross pay: Y = `salary` x 100 of p in X', O = the sum of `salary` x 100 of every other person on r; (b) New Jersey wages: the same with each amount max(0, `salary` x 100 - `k401` x 100) of that person as X' sends it (19.3's New Jersey w, yearly). Row: the band of H.`bands` whose range holds Y; column: the band whose range holds O. An amount in no band (cents between two printed bands, for example $10,000.50) gives no cell. The letter is H.`cells`[row][column] when both readings give a cell and the same letter; otherwise there is no letter (21.9 item 22). A letter "B" is the same as no letter for boxes 2 and 4 ("If you do not complete Line 3, you will be withheld at Rate B", H4), so it is treated as no letter. Head of household (box 4) has one person on r, so O = 0 on both readings: the column is the first band (0 to 10,000), and the first letter of every row of H.`cells` is "B" (21.3.5), so the cell is "B" and no letter is written, whatever the person's own wages. The same holds on any return whose other wages are $0 (one person on r, or a joint couple whose other person's `salary` in X' is 0).
21. **Candidates**: blank (no letter) and, when step 20 gives a letter other than B, that letter. For a couple with two NJ-W4s, the up to four combinations. Each is probed with the next-year call on X'_0 with Step 3, IT-2104 lines 1 and 2 as written by 21.3.1 and 21.3.3 (any values: they do not move it, 21.3.3 "Order"), reading nj_r = `nextYearPlan.returns[r].nj.balance`. The all-blank combination is the call of 21.3.3 itself, so at most 3 more calls per return.
22. **Written**: every NJ-W4 of r blank when nj_r(all blank) >= 0 (a shortfall or even: B2 puts the extra on line 5 as before). Otherwise the combination with the largest nj_r that is still <= 0; ties go to the combination with fewer letters, then to the one with blank on `spouses[1]`. The all-blank combination always qualifies here, so one always exists.
23. Written into p's "Line 3, rate letter" box (`njw4.rate`) by 21.4 B1; R5 lists it as "Line 3, rate letter: <letter>" in place of "no letter"; it carries the "suggested" tag (B4).

**Line 4 stays 0 (State allowances 5).** Searched again in H4, H5, H6 for a worksheet, a count, what an allowance stands for, a cap or a reporting threshold: none (`research/39` 5.2). The only official text ties allowances to "personal exemptions" (H5 page 10, "Do not use the federal W-4 to calculate New Jersey withholdings because employees cannot claim personal exemptions on the federal form") without saying which, or whether a working couple may each claim their own or must split one set; the statute (N.J.S.A. 54A:7-1) could not be read from an official source. So the button writes 0 on line 4 (fewer allowances take out more, and only a decrease carries a penalty risk) and uses the letter and line 5. R9 says so when New Jersey tax still comes back (21.9 item 14). Line 6 is never "EXEMPT" (19.1: exempt status is not covered).

#### 21.3.5 Parameters (State allowances 6)

Two data groups in both builds (hard rule 4: the page never compares years, it reads `PARAMS[Y + 1]`). The builds store cents, as 19.11. Read by the page (`TaxEngine.PARAMS`) and by the comparison harness (21.10); no function of either build reads them, so the engine stays a pure tax function and no output changes. Each value carries its source id in a comment.

`PARAMS[year].paycheck.ny.it2104Worksheet`:

| Key | 2026 | 2027 | Source (2027: H2; 2026: H3 page 4) | 2027 status |
|---|---|---|---|---|
| `perSmallCredit` | 1 | 1 | "For lines 7, 8, and 9, enter 1 for each credit you expect to claim on your state return." | final |
| `perLargeCredit` | 3 | 3 | "For lines 10, 11, and 12, enter 3 for each credit you expect to claim on your state return." | final |
| `nycSchool` | 2 | 2 | line 13 "If you expect to be a resident of New York City for any part of the tax year, enter 2." | final |
| `hohOneJob` | 2 | 2 | line 15 "Head of household status and only one job: If applicable, enter 2." | final |
| `unit` | 100,000 ($1,000) | 100,000 | lines 16 and 23 "Divide ... by $1,000. Drop any fraction" | final |
| `stdDeductionTable` | `joint` 1,605,000; `single` 800,000; `hoh` 1,120,000; `separate` 800,000 | the same | "Standard deduction table": "Married filing jointly $16,050", "Single (cannot be claimed as a dependent) $8,000", "Head of household $11,200", "Married filing separate returns $8,000" | final |
| `nonwageThreshold` | 100,000 ($1,000) | 100,000 | "If you have more than $1,000 of income from sources other than wages" | final |
| `nonwageUnit` | 100,000 ($1,000) | 100,000 | "by one for each $1,000 of nonwage income" | final |
| `copyAbove` | 14 | 14 | "If you claim more than 14 allowances, your employer must send a copy of your Form IT-2104 to the New York State Tax Department." | final |

The 2027 form and its web instructions are final (H1 "Tax Year 2027", H2 "revised for tax years beginning on or after January 1, 2027"); the 2026 PDF (H3) has the same values (`research/39` section 11). No provisional item. `stdDeductionTable` holds what the worksheet prints, not `ny.byStatus.*.stdDeduction` (the law's figure), so the two are kept apart even where they agree.

`PARAMS[year].paycheck.nj.wageChart` (H4 page 1, Instruction A, "WAGE CHART"):

- `bands`: ten ranges in cents, the same for rows ("YOUR WAGES") and columns ("Total of All Other Wages"), each `[min, max]` with both ends included, `max` null for the last: `[0, 1000000]`, `[1000100, 2000000]`, `[2000100, 3000000]`, `[3000100, 4000000]`, `[4000100, 5000000]`, `[5000100, 6000000]`, `[6000100, 7000000]`, `[7000100, 8000000]`, `[8000100, 9000000]`, `[9000001, null]`. The chart prints "0 / 10,000", "10,001 / 20,000", ... "80,001 / 90,000" and "OVER 90,000", so each printed lower edge after the first is a whole dollar ($10,001 is 1,000,100 cents) and "OVER 90,000" starts above $90,000 (9,000,001 cents).
- `cells`: ten strings of ten letters, row by row (own wages band 0 to 9), letter by letter (other wages band 0 to 9), as printed:

| Row (your wages) | `cells` |
|---|---|
| 0 to 10,000 | "BBBBBBBBBB" |
| 10,001 to 20,000 | "BBBBCCCCCC" |
| 20,001 to 30,000 | "BBBAADDDDD" |
| 30,001 to 40,000 | "BBAAAAAEEE" |
| 40,001 to 50,000 | "BCAAAAAEEE" |
| 50,001 to 60,000 | "BCDAAAEEEE" |
| 60,001 to 70,000 | "BCDAAEEEEE" |
| 70,001 to 80,000 | "BCDEEEEEEE" |
| 80,001 to 90,000 | "BCDEEEEEEE" |
| over 90,000 | "BCDEEEEEEE" |

2026: H4 (the 1-21 form, the edition in force). 2027: carried over from 2026, not published (no newer NJ-W4); `PARAMS[2027].provisionalItems` gains item 25 (18.10.10). The Rates A to E themselves are `nj.rates` (19.11.6), unchanged.

### 21.4 Pressing "Work it out for me"

| # | Rule |
|---|---|
| B1 | (In "auto" mode runs by itself without opening "Your forms" or asking, 20.8.11 OS8.) Step 1. Write the plain entries of 21.3 into every box they name, replacing whatever the boxes held (copied entries included, after B9's question; the page keeps no copy of them). The one exception is the IT-2104 status 21.3 leaves not chosen (married filing separately): a status the person picked stays, so a second press after picking it fills the New York lines; a status that still carries the tag of an earlier press is emptied (New forms 11). The IT-2104.1 percent boxes the page shows for the person (21.3) get 100, whatever they held (New forms 17; first written: only when empty or tagged). Form W-4 Step 3 gets the amount of 21.3.1, a value the person typed included (New forms 16): to read I_r the page first makes the next-year call (20.3) on X' as the boxes stand and reads only `values.fed_agi` (separate: `returns[r].values.fed_agi`); by NY2 that value does not depend on the boxes, so it is the I_r of the calls of B2 and B3. Since Near zero 1 Step 3 is written last in step 1, after every other box of step 1 and the answers of B10: the same call gives K_r and M_r (21.3.1 steps 8, 9), then the probe calls of 21.3.1 step 10 on those boxes give S_r (step 11). The probes read only boxes step 1 has just written, so a second press gives the same S_r. Since State allowances 1, after Step 3 and in this order: IT-2104 lines 1 and 2 of each carrier by 21.3.3 (from the same call's values, then its probe calls, which may share calls with Step 3's), and the NJ-W4 line 3 letter by 21.3.4 (at most 3 more calls per return); a typed value in these boxes is replaced, as for Step 3. The order does not change any box (21.3.3 "Order"), and a second press gives the same boxes. Set the forms mode to "new". Open "Your forms" (New forms 3) Since 20.8.10 K1 the button sits above the result, outside "Your forms", and the result is placed above "Your forms"; the press still opens it and nothing is folded closed (owner ruling 2026-12-17). |
| B2 | Step 2. Run the next-year call (20.3). For every return, every tax and every FieldNext with `write` not null, put `write` into the box of person `spouse` that its `line` names (table below), in dollars. On plain entries every change line is 0, so no tax is `DECREASE` and every `write` is 100 x e_i, a whole number of dollars (21.10 step 1): the box gets the whole number with no cents |
| B3 | Run the next-year call again. Changed by New forms 18: while that call gives some FieldNext with `write` not null, put each such `write` into its box as B2 does and run again, at most 20 calls after B2's; show the last call's result (21.6). The steps run in one go on one press; the person sees only the end state. Why: by NY10 item 3 the call after B2 can be a `DECREASE` (two people with a `write` for one tax), whose `write` is $1 or more below the box; showing it beside the box made the result list a different amount than the box held, and a second press repeated the same pair (owner report: Step 4(c) $127 in the box, $126 a paycheck in the result). Copying it in ends the mismatch. It ends: every repeat after B2 copies only `DECREASE` writes (no call after B2 has an exact-route `INCREASE`, NY10 item 4, and copying a `DECREASE` write is NY6's rerun again, so the same argument applies to every later call), each lowers the projection by at least $1 (20.5.4: cut_i >= 100 cents, D_i = cut_i), and `balance` stays between -`tolerance` and 0 (20.5.4's bound), so the repeats stop once no person's share reaches a whole dollar a paycheck. The cap only bounds the work: for 12 to 53 paychecks per person `tolerance` is at most 104 and each repeat lowers the refund by at least the smaller paycheck count (12), so at most 9 repeats are needed; a cap reached leaves the last `write` listed in place of the box value (R6), as before. Every box value written is one a `write` of the plan gave, so it is a whole number of dollars, 0 or more |
| B4 | (Superseded by 20.8.12, Advanced removed.) (Partly superseded by 20.8.11, OS19.) Every box written in B1 or B2 shows a "suggested" tag under the box (not beside the label, so the one-line labels of S7 keep their full width on a phone). Editing a box removes its tag (F3). The IT-2104 status for married filing separately, which B1 leaves not chosen (21.3), gets no tag: the person picks it. Every IT-2104.1 percent box B1 fills (all of them, New forms 17) and Form W-4 Step 3 (New forms 16) get the tag, and so do IT-2104 lines 1 and 2 and the NJ-W4 line 3 letter (State allowances 1, 4), at 0 and blank included. An other-state answer B10 fills gets the tag under its box; one B10 keeps (case 3, the person's own answer) gets none Changed by 20.8.10 K3: the tag sits beside the box's name, at the right end of the label line, and the label leaves room for it. |
| B5 | (Superseded by 20.8.12, Advanced removed.) (Partly superseded by 20.8.11, OS19.) "Clear" (shown only in "new" mode) empties every box B1 and B2 fill for every person, the IT-2104.1 percent boxes and Form W-4 Step 3 included, except the other-state answer, which it empties only while it carries the "suggested" tag: without the tag it is an answer the person gave that B10 kept (changed by New forms 17; first written: the percent boxes too only while tagged). Then it removes every tag and sets the forms mode to "current". Clear does not read tags for the percent boxes, so after a reload (tags are not saved, 21.8) it empties them too |
| B6 | With Question 2 blank for some working person, B1 still writes the plain entries; that person's taxes are not on the exact route, B2 writes nothing for them, and the existing message "Enter how many paychecks <person> will get." shows (S12, 21.6 R10) |
| B7 | (Superseded by 20.8.12, Advanced removed.) (Partly superseded by 20.8.11, OS19.) The boxes are not refilled by themselves. When the person later changes pay, paychecks, the filing status or anything else, the boxes keep their values and the result lists the plan's `write` wherever the plan still gives one (21.6 R6); pressing the button again starts over from B1. A changed filing status is the one change the result cannot absorb, so the page says to press again (21.6 R12) (New forms 10). A Step 3 amount that no longer matches the dependents, the pay order of a couple, the income limit or (Near zero 1) the expected credit keeps the plan right: Step 4(c)'s `write` is worked out with Step 3 as the box holds it (20.5.1), so the result still comes out even; pressing again refreshes it (New forms 16). The same holds for IT-2104 lines 1 and 2 and the NJ-W4 letter (State allowances 1, 4): the extra amounts are worked out against them as the boxes hold them, and pressing again refreshes them |
| B8 | The button is not shown when the plan is not available (S2, 18.11 P5) |
| B9 | (Superseded by 20.8.12, Advanced removed.) (Partly superseded by 20.8.11, OS19.) Pressing in "current" mode while some box B5 would empty already holds an entry (a percent box counts since New forms 17, which makes B1 replace it; an other-state answer never counts: in "current" mode it has no tag, so B5 keeps it, and B10 replaces it only with an answer this year's amount proves) first asks "Replace the entries you copied with new forms worked out by the page?" with two answers: "Replace" runs B1 to B3; "Keep mine" changes nothing. In "new" mode, or when every such box is empty, the press runs B1 to B3 without asking (New forms 9) |
| B10 | **The other-state question** (S8), in step 1, for each person in `w4People` to whom the page shows it, whatever the answer holds (changed by New forms 17; first written: only an empty or still-tagged answer, and an answer the person chose was never changed). Cases (1) and (2) below replace the answer, the person's own included. In case (3) an answer the person chose (no tag) is kept, an answer still carrying the tag of an earlier press is emptied, and an empty one stays empty: the answer is then the person's to give. Let r be the person's return and, for each tax j that is optional for the person (16.5 "O": `nj` at a NJ home with `workState` "NY"; at a NY, NYC or Yonkers home with `workState` "NJ", `ny` and the home's `nyc` or `yonkers`), W_j the return's "Tax already taken out" amount for j in year Y, the value sent as `priorWithheld.j` (20.3 I8 from X: joint, single and head of household the household box; separate the person's own box; blank when empty or not shown). (1) **"No"** when W_j = 0 for every such j. (2) **"Yes"** when, for some such j, W_j > 0, nobody on r has j required, and the person is the only one on r with j optional. (3) Otherwise the button gives no answer (what the box keeps is said above), and R10 asks for an empty one. A filled answer gets the "suggested" tag (B4) and its basis is listed (R13). The answer is filled before step 2, so the exact route reads it (New forms 13) |

Proof of B10 (New forms 13). W_j is the yearly total of j taken out of pay this year by the employers of the people on r (16.6: "yearly totals for the household from the last pay stubs"; separate: the person's own return's). By 16.5 only the employer of a person on r with j required or optional takes j out of that person's pay; a person who does not work, or has j as neither, contributes 0 (20.4.3).

- Case (1). W_j = 0 is a sum of amounts 0 or more, so every employer's part is 0, the person's employer's included. With every optional j at 0 the employer took no tax the question asks about, so "No" is what the person would read off the stub (S8 hint). For the New York question one answer covers every optional New York tax (S8), so every one of them must be 0; one 0 beside an empty box is not enough, because the empty one may hold the amount.
- Case (2). With nobody on r having j required and one person with j optional, that person's employer is the only one on r that can take j out, so W_j > 0 came from it: it takes some j out, and the answer is "Yes". For the New York question one such j is enough, since taking out any of New York State, New York City or Yonkers tax is "New York tax".
- Case (3) holds every other case, none of them certain: a blank W_j (nothing known); W_j > 0 with someone on r having j required (the default household: joint, NJ home, one New York job and one New Jersey job, where the New Jersey total cannot show whose employer took it, 20.9 item 6); W_j > 0 with two people on r having j optional (a joint couple at a NJ home both working in New York: either employer could have taken it); and for the New York question, some optional New York tax at 0 and another blank with no tax meeting (2).
- Replacing the person's own answer in cases (1) and (2) (New forms 17): the answer is then proved by the amount the person entered for this year, so a different answer would contradict the person's own entry; in case (3) nothing is proved and the person's answer stands.
- The answer describes the employer as it is this year; S8 already reads it as next year's (its reason: a "No" that turns out wrong can only give a refund, and "Yes" is never on the exact route, check 6 of 20.4.3), so B10 adds no assumption S8 does not make.

| FieldNext `line` | Box (S7) |
|---|---|
| `W4_STEP4C` | Form W-4 "Step 4(c)" (`w4.step4c`) |
| `IT2104_LINE3` | Form IT-2104 "Line 3" (`it2104.line3`) |
| `IT2104_LINE4` | Form IT-2104 "Line 4" (`it2104.line4`), shown at a NYC home |
| `IT2104_LINE5` | Form IT-2104 "Line 5" (`it2104.line5`), shown at a Yonkers home |
| `NJW4_LINE5` | Form NJ-W4 "Line 5" (`njw4.line5`) |

Every person in E_j has the form line of j (20.5.2), so the box always exists on the page.

### 21.5 Section "Your forms" (changes S3 and S6)

| # | Rule |
|---|---|
| L1 | (Superseded by 20.8.12, Advanced removed.) The closed section "For an exact plan: copy from your current forms" becomes "Your forms", with the sub-line "Copy from your current forms, or let the page work out new ones." under the title. Its place in S3's order is unchanged. Every page text that names the old title names "Your forms" instead (S12) (New forms 6) Changed by 20.8.10 K1 and K7: its place is last in the step, and the sub-line is K7's. |
| L2 | (Superseded by 20.8.12, Advanced removed.) (Superseded by 20.8.11, OS19.) At its top: the button "Work it out for me", the "Clear" link beside it (B5), and the hint "Fills every box with entries for new forms that make <Y + 1> come out even. Change any box afterwards." Changed by 20.8.10 K1: the button, "Clear" and the hint sit above the result, under Question 2, outside "Your forms". |
| L3 | (Superseded by 20.8.12, Advanced removed.) Then the intro, replacing S6's: "Copying instead? Copy each form as it is now, before any change for the rest of <Y>, and leave a box empty if its line is empty." Then the person blocks, forms and other-state question of S6 to S8, unchanged Changed by 20.8.10 K7: the intro is no longer a line of its own; it joins the sub-line. |
| L4 | (Superseded by 20.8.12, Advanced removed.) (Superseded by 20.8.11, OS19.) S6's rule that the section opens by itself when a person's pay is moved stays. Pressing the button also opens it (B1) |
| L5 | (Superseded by 20.8.12, Advanced removed.) Phone width: the "suggested" tag sits under its box (B4); no label is cut short Changed by 20.8.10 K3: the tag sits beside the box's name at every width; the label wraps before it. |

### 21.6 Result in "new" mode

In "current" mode S9 to S12 are unchanged. In "new" mode (New forms 5):

| # | Rule |
|---|---|
| R1 | (Except an unanswered other-state question, 20.8.11 OS9a.) **Not all on the exact route.** When some tax that is not `NOT_APPLICABLE` has route other than `EXACT`, the plain forms cannot be worked out for it: no headline and no entries are shown. Instead: "Before the page can finish your new forms:" and, per such tax, the message of R10 for its `exactBlockedBy` (person named by `exactBlockedSpouse`). Reason: the simple route projects from the tax taken out under the current forms, and a new form replaces them, so its numbers do not describe the new forms (New forms 5). Route `FLAT` (section 22) counts as `EXACT` here (22.9 B14) |
| R2 | (Replaced by 20.8.8 S27: the big answer, label "with the forms below".) **Headline**, when every tax that is not `NOT_APPLICABLE` is on route `EXACT`. Let pay = the sum of `directPayment` over the `PAY_DIRECTLY` taxes. pay > 0: "With these new forms you would still owe about $<pay> for <Y + 1>, which has to be paid directly." then by `headline.after`: "EVEN" "Pay it as shown below and you come out about even."; "REFUND" "Pay it as shown below, and you would still get about $<afterBack> of <taxes> tax back." pay = 0: "EVEN" "With these new forms you come out about even for <Y + 1>."; "REFUND" "With these new forms you would get about $<afterBack> of <taxes> tax back for <Y + 1>." <taxes>: the taxes with -`balanceAfter` > `tolerance`, named and joined as S9 |
| R3 | Why the headline reads `after` and not `kind`: the entries of R5 carry every `write` the plan still gives, so the person hands in the state after the changes. With no box edited after the press, NY10 shows the second call has no `INCREASE` on the exact route (a tax on another route shows no amounts, R1), every owed amount is a `PAY_DIRECTLY` tax, and `owe` = pay. After an edit (for example a lowered Step 4(c)) the plan may give an `INCREASE` again; R2 then still describes the forms as listed |
| R4 | (Superseded by 20.8.12, Advanced removed.) (Changed by 20.8.8 S30 and S31: the short list shows first; this full list is under "Show every box".) Then "Hand in new forms with these entries:" and, per person in `w4People` ("You", "Spouse"), per form the page shows for that person in the order Form W-4 (federal), Form IT-2104 (New York), Form NJ-W4 (New Jersey): the form name and one line listing every entry the page shows for that form, in S7's order, each as "<label>: <value>", joined by " · ". Step 3 (New forms 16): on the form that carries it (21.3.1 step 6) "Step 3, dependents and other credits: $<n>" (R5; "empty" at 0); for joint with two people in `w4People`, on the other person's form, while its Step 3 box is 0 or empty: "Step 3, dependents and other credits: empty (it goes on only one form in a household, the higher-paid job)" |
| R5 | Labels are S7's names, number then words ("Step 1(c), filing status" to "Step 4(c), extra withholding"; IT-2104 "Status", "Line 1, allowances" to "Line 5, extra Yonkers amount"; NJ-W4 "Line 2, filing status" to "Line 5, extra amount"; New forms 14). Values: a choice in the form's full printed words (W-4 the three of 20.3; IT-2104 "Single or Head of household", "Married", "Married, but withhold at higher single rate"; NJ-W4 "box 1, Single", "box 2, Married/Civil Union Couple Joint", "box 3, Married/Civil Union Partner Separate", "box 4, Head of Household", "box 5, Qualifying Widow(er)/Surviving Civil Union Partner"; M10 page 1), or "not chosen"; the Step 2(c) box "checked" or "not checked"; the NJ-W4 letter, or "no letter"; an allowance line (IT-2104 lines 1 and 2, NJ-W4 line 4) its number, 0 written as "0" (`research/36` 3.2: "Writing "0" (the form's own note) avoids the question"); an extra-amount line (W-4 Step 4(c), IT-2104 lines 3, 4, 5, NJ-W4 line 5) "$<n> per paycheck"; W-4 Steps 3, 4(a), 4(b) "$<n>"; a money line of 0 "empty" |
| R6 | Where a FieldNext of the shown result has `write` not null, its box's value is replaced by `write` (dollars; cents only when not a whole dollar). Only the values change, never which entries are listed |
| R7 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) **Form IT-2104.1**, for a person for whom the page shows a percent box (21.3), after that person's other forms. A box that is empty or reads 100 (after 20.4.1's rounding, 10,000) counts as 100. Every shown box 100: one entry, "Form IT-2104.1: not needed. All pay from this job counts as <place> pay on this page.", <place> "New York" (Part 1 only), "Yonkers" (Part 3 only) or "New York pay and as Yonkers" (both). Otherwise one entry per shown part, in the order Part 1, Part 3 (since New forms 17 a press always writes 100, so a value below 100 is one the person typed after the press, F3; the "(your own entry)" text is kept for that case): below 100, "Form IT-2104.1, Part <n>: <p>% (your own entry). This page still counts all pay from this job as <New York or Yonkers> income, so <the extra amount (Part 1) or the amount to pay (Part 3)> may be more than you need."; at 100, "Form IT-2104.1, Part <n>: 100%. All pay from this job counts as <New York or Yonkers> pay on this page." <p> is the box as typed, without a trailing "%". Every word is backed: the "Not covered" rows (all pay from a New York job is New York source; a Yonkers job counts all its wages as Yonkers wages, Homes 4) are why 100 agrees with the tax the page computes; with no IT-2104.1 the employer withholds on all wages (M9 part I, answer 6), so at 100 the form is not needed; below 100 the employer takes out tax on less pay (K19 "from the percentage of wages shown above"), while the tax the page computes is on all of it, so the plan's amount may be more than the return needs. A Yonkers worker who lives elsewhere has no IT-2104 line for Yonkers (Helper 13), so Part 3 names the amount to pay. A value that is not valid never reaches this list (R1, `FORM_ENTRY_INVALID`) (New forms 12) |
| R8 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) (Place superseded by 20.8.11 OS5.) (Stays in view under the short list, 20.8.8.) Under the entries: "Hand in every form listed, for both of you: the entries are worked out together." (joint and separate with two people in `w4People`). Reason: the plain Form W-4 leaves Step 2(c) unchecked on both jobs, and the form says the box "must also be checked on the Form W-4 for the other job" (M1 page 4); handing in only one person's forms would mix two methods, which the plan does not model (`research/36` 2.2) Changed by 20.8.10 K5: the sentence opens the one line under the short list, followed by S30's "Boxes not listed ..." sentence when that applies. |
| R9 | (Superseded by 20.8.12, Advanced removed.) (Moved into "More" by 20.8.8 S32.) S11 per tax, with one change: `OVER_WITHHELD` `NO_EXTRA_ON_FORM` reads "<Tax>: the new form already takes out about $<-balance> more than needed, which comes back when you file. Copying your current forms instead, or claiming other credits or allowances on the new form, is your own choice, which the page cannot work out for you." ("other credits" since New forms 16: the new form's Step 3 already holds the credits for the dependents, 21.3.1.) **Federal** (changed by Near zero 5), with x = -`balance` and A_r, K_r, M_r, S_r, U_r of 21.3.1 for the return: "Federal: the new forms already take out about $<x> more than needed, which comes back when you file." (when the return's federal `projected` = 0 instead: "Federal: about $<x> comes back when you file.") then each sentence that applies, in this order: (a) m = min(M_r, x) > 0: "About $<m> of it is extra Medicare tax that an employer must take out of pay above $200,000 even when your return owes less of it; you cannot ask the employer to stop, so it comes back when you file."; (b) the return's federal `projected` = 0: "The new forms take out no federal income tax at all, so nothing more can come off; the rest is credits paid to you when you file."; otherwise (c) U_r > 0 and S_r = U_r: "Step 3 already holds all the credits for your dependents that this page expects for <Y + 1>, so it cannot go higher."; or (d) A_r / 100 < S_r < U_r: "One dollar more on Step 3 would leave tax to pay when you file."; then always "Claiming other credits on the new form is your own choice, which the page cannot work out for you." Married filing separately: "Federal, your return:" or "Federal, your spouse's return:" in place of "Federal:". Backed: (a) V5 page 2 "You can't ask your employer to stop Additional Medicare Tax withholding if it is required to withhold it", V6 "You will claim credit for any withheld Additional Medicare Tax against the total tax liability shown on your individual income tax return", V12 "regardless of the employee's filing status" (`research/38` section 4); (b) Worksheet 1A line 3c stops at 0 (19.4 step 4), and a T_j below what is taken out is refundable credits (16.7.1 "T can be negative"); (c), (d) 21.3.1 step 11. Every other S11 text stays (`PAY_DIRECTLY` with its notes, `UNDER_A_DOLLAR`, the federal Step 3 note of 18.11 P15, `DECREASE` below -`tolerance`). At display time the page reads the amount the Step 3 box holds, which can differ from the button's amount after the person edits pay or the box (21.4 B7); the two sentences that call the amount the most possible (sentence (d) here and M5's "the most that leaves no tax to pay") show only when one more next-year call confirms that one dollar more on Step 3 would leave tax to pay. **New York** (State allowances 2): for New York State, New York City and, at a Yonkers home, Yonkers, when the tax of r is `OVER_WITHHELD` `NO_EXTRA_ON_FORM` and r has a carrier (21.3.3 step 15), with x = -`balance`, b the carrier's box (line 1 for New York State and Yonkers, line 2 for New York City, as shown), W and Z of 21.3.3 steps 14 and 16 for that line (worked out at display time from the shown call's values and X', which no box moves, NY2), <Tax> S9's name: the first that applies, in place of the S11 sentence: (a) W = 0: "<Tax>: the form's worksheet gives you no allowances, so about $<x> more than needed is taken out and comes back when you file."; (b) b = W > 0: "<Tax>: the form lets you claim at most <W> <allowance / allowances>, and with <it / all of them> about $<x> more than needed is still taken out; it comes back when you file." ("it" when W = 1); (c) b = Z < W: "<Tax>: with <b> allowances <your / your spouse's> New York job takes out no <Tax> tax, so more allowances would change nothing; about $<x> comes back when you file."; (d) b < min(W, Z) and one more next-year call with b + 1 in the carrier's box gives that line's condition of 21.3.3 step 17 or 18 not met (some tax it serves left to pay): "<Tax>: one more allowance would leave tax to pay when you file, so about $<x> comes back."; otherwise (an edited box) the S11 sentence above. After (a) or (b): "Allowances for other credits on the form's worksheet are your own choice, which the page cannot work out for you." (21.9 item 16). Backed: (a), (b) H2 "Do not claim more total allowances than you are entitled to"; (c) 21.3.3 step 16; (d) 21.3.3 step 17. **New Jersey** (State allowances 5): when the New Jersey tax of r is `OVER_WITHHELD` `NO_EXTRA_ON_FORM` and every NJ-W4 line 4 on r is 0 or empty: "New Jersey: the new form already takes out about $<x> more than needed, which comes back when you file. The form does not say how many allowances you may claim, so the page leaves line 4 at 0." (H4, H5, H6; `research/39` 5.2; 21.9 item 14); with a line 4 above 0 the S11 sentence above. Married filing separately: "<Tax>, your return:" or "<Tax>, your spouse's return:" as for federal |
| R15 | (Partly superseded by 20.8.12, Advanced removed: see its last paragraph.) **More than 14 allowances** (State allowances 3). Under a person's Form IT-2104 entries, in the short list (20.8.8 S30) and in "Show every box" (R4), "new" mode only, when line 1 or line 2 holds more than `PARAMS[Y + 1].paycheck.ny.it2104Worksheet.copyAbove` (14): "This form claims more than 14 allowances, so your employer must send a copy to New York State, which may ask you to show you are entitled to them." Backed: "If you claim more than 14 allowances, your employer must send a copy of your Form IT-2104 to the New York State Tax Department. You may then be asked to verify your allowances." (H2 "Claiming more than 14 allowances"); the form's employer box A "Employee claimed more than 14 exemption allowances for New York State" (H1). By 21.3.3 step 16 the button writes more than 14 only when fewer would leave money coming back that one more allowance can lower |
| R10 | S12 texts by `exactBlockedBy`, used by R1: `FORMS_MISSING` for an IT-2104 status: "<Tax>: pick the status on <person's> Form IT-2104 under "Your forms" below. The page cannot tell which box fits married filing separately." (21.9 item 1); for any other form not chosen (a box the person emptied): "<Tax>: fill in <person's> <form> under "Your forms" below."; for the other-state question: S12's text with "Your forms". `PAYCHECKS_MISSING`: "Enter how many paychecks <person> will get." `FORM_ENTRY_INVALID`: S12's text. `PAYCHECKS_NOT_COVERED`, `OTHER_STATE_TAX_TAKEN_OUT`, `YONKERS_LOW_PAY`, `NO_TABLES`: S12's text, then "The page cannot work out new forms for this. Press Clear to plan from your current forms instead." S12's joint sentence ("The tax already taken out is one total ...") is not shown: in "new" mode every person's forms are filled |
| R11 | (Superseded by 20.8.12, Advanced removed.) (Changed by 20.8.8 S32: 20.8.4 and S21 are in "More".) S13 (who takes the extra), S14 (warnings), 20.8.4 (lines that state the routes' limits; S15 to S17 cannot apply, since every tax is exact when the result shows) and S21 stay |
| R12 | (Superseded by 20.8.11, OS8 and OS19: in "auto" mode the routine reruns on a status change; in "new" mode the box is kept and the result lists the plan's `write` (R6); the line below is no longer shown.) **Filing status changed.** Above R1 or R2: when, for some person in `w4People`, a status box the page shows (W-4 Step 1(c), IT-2104 "Status", NJ-W4 line 2) still has its "suggested" tag and its value is not the plain entry of 21.3 for the household's current filing status: "Your filing status changed. Press "Work it out for me" again." Pay or paycheck changes need no such line: the result already lists the plan's new amount in place of the box value (R6). The tags are not saved (21.8), so after a reload the line does not show (New forms 10) |
| R13 | (Superseded by 20.8.12, Advanced removed.) (Moved into "More" by 20.8.8 S32.) **Where an other-state answer came from.** For each answer B10 filled that still carries its tag, one line under that person's forms (R4), or under R1's list when the result stops there. "No": "<Place> tax taken out by <whose> <Emp> employer: none, from the $0 you entered under Tax already taken out." When the question covers more than one tax (a NY home at NYC or Yonkers with a New Jersey job), "you entered" is followed by " for <names>", the taxes of B10 case (1) by S9's names joined with " and " (for example "for New York State and New York City"). "Yes": "<Place> tax taken out by <whose> <Emp> employer: yes. You entered $<W_j> for <name> under Tax already taken out, and only this job can have <name> tax taken out.", j the first tax in the order `ny`, `nyc`, `yonkers`, `nj` that meets case (2). <Place> "New Jersey" or "New York" and <Emp> "New York" or "New Jersey", as S8's question; <whose> "your", or "your spouse's" for Spouse. "Tax already taken out" is the title of the section the amount was typed in (New forms 13) |
| R14 | **Why Form W-4 Step 3 is empty** (replaced by New forms 16; first written: "Step 3 is empty on purpose: the federal tax this plan covers already counts the credits for the dependents you entered on this page, ..."). Under the Form W-4 entries of a person who carries Step 3 (21.3.1 step 6), only when Step 3 is listed "empty", one sentence, the first that applies: (1) no dependent on the person's return (21.3.1 step 1): joint, single and head of household "Step 3 is empty because no dependents are entered on this page."; married filing separately "Step 3 is empty because no dependents entered on this page are claimed on <your / your spouse's> return."; (2) (changed by Near zero 6) I_r x 100 > L_r and K_r = 0: "Step 3 is empty because at the $<I_r> of total income this page expects for <Y + 1>, the credits for your dependents shrink to $0."; (3) I_r x 100 > L_r, K_r > 0 and, in the shown result, some person on r has a Form W-4 Step 4(c) box above 0 or a federal FieldNext with `write` not null: "Step 3 is empty because your forms need an extra amount on Step 4(c) to cover your federal tax; putting the $<K_r / 100> of credits this page expects for your dependents on Step 3 would only make that extra larger by the same amount."; (4) I_r x 100 > L_r, K_r > 0, otherwise: "Step 3 is empty because your forms take out no more federal income tax than needed; what comes back is extra Medicare tax, which Step 3 is not for." (<L_r> in dollars, "$400,000" or "$200,000"; <I_r> the whole-dollar `fed_agi` of 21.3.1 step 3). First written (New forms 16) for every income above the limit: "Step 3 is empty because the form fills it in only when total income is $<L_r> or less, and this page expects $<I_r> for <Y + 1>." Backed: (1) n_c = n_o = 0 gives A_r = 0 and K_r = 0; (2) K_r = 0 gives U_r = 0; (3) S_r = 0 above the limit with K_r > 0 means b_r(0) > -M_r (21.3.1 step 11), and a Step 4(c) amount means the balance before it was above 0; (4) the other case of b_r(0) > -M_r is -M_r < b_r(0) <= 0, so the only excess is the extra Medicare (`research/38` section 3: offsetting it with Step 3 is not established). The sentence reads only the dependents, I_r, K_r and the boxes and plan as shown, not tags (tags are not saved, 21.8), so it is the same after a reload; when neither applies (the person emptied a box the rule would fill) no sentence shows. The 18.11 P15 note that lowering federal withholding with Step 3 is not shown for Y + 1 stays (20.5.7; 21.3.1 says why the two do not conflict) |

### 21.7 Notes in "More" in "new" mode

**Superseded by 20.8.12 (Advanced removed):** none of these notes is shown.

Added to "How this was figured" (S24), after the notes 20.8.4 moves there, only in "new" mode and only when they apply (New forms 7):

| # | When | Text | Source |
|---|---|---|---|
| M1 | (Superseded by 20.8.12, Advanced removed.) some person has Form IT-2104 | "A New York employer takes out the extra amount on Form IT-2104 lines 3, 4 and 5 only by agreement with you: the form calls it extra withholding "under special agreement with your employer". If yours says no, pay that part directly." | M6; M9 part P ("If you agree to withhold an additional amount"); answer 4c |
| M2 | (Superseded by 20.8.12, Advanced removed.) two people in `w4People` with Form W-4 | "Your new Forms W-4 leave the Step 2(c) box unchecked. If you or your spouse expect a raise of more than $10,000 in regular wages (not a bonus) at a second job, and too little would be taken out, the federal rules say to give your employer a new Form W-4 within 10 days after the change." | M5 page 4: "you are required to furnish a new Form W-4 to your employer within 10 days after the date of the change", bullet "You or your spouse expect a raise of more than $10,000 in regular wages (not a bonus) at a second or third job, and the Form W-4, Step 2(c), checkbox is not selected on your Forms W-4."; answer 2 |
| M3 | (Superseded by 20.8.12, Advanced removed.) some person has Form NJ-W4 | "Your new Form NJ-W4 claims 0 allowances on line 4. The form does not forbid 0, and fewer allowances take out more, not less. The form has no sentence that says you may claim fewer than you are entitled to, so if you want to claim yours, enter them on line 4 and the plan works out the rest." | M10 page 1 ("Entering a number on this line will decrease the amount of withholding"); answer 5; 21.9 item 4 |
| M6 | (Superseded by 20.8.12, Advanced removed.) (State allowances 1) per carrier (21.3.3 step 15) whose line 1 or line 2 holds the button's count above 0 | "Form IT-2104 line <1 / 2> for <you / your spouse>: <b> <allowance / allowances>. The form's worksheet gives <W>: <the worksheet lines that are not 0, in words, joined by ", ">." then, the first that applies: b = W: nothing more; b = Z < W: "With <b> <your / your spouse's> New York job takes out no <New York State / New York City> tax, so the page claims no more." ("your spouse's" when the carrier is `spouses[1]` of a couple, joint or separate, as in the opening "for <you / your spouse>"); otherwise "The page claims <b>, the most that leaves no tax to pay when you file." For joint with two people with Form IT-2104, then: "They go on the higher-paid job's form; the other form claims 0." Words per line: line 6 "<L6> <dependent / dependents>"; 8 "1 for the household credit"; 10 "3 for the child and dependent care credit"; 11 "3 for the earned income credit"; 12 "3 for the Empire State child credit"; 13 "2 for the New York City school tax credit"; 15 "2 for head of household with one job"; 18 "<L18> for itemized deductions above $<stdDeductionTable[s] / 100>"; then R_r > 0 "minus <R_r> for $<q_r / 100> of interest, dividends and gains". Line 2 lists only lines 6, 15 and 18 and the reduction. The sentence shows only when b equals the count the button would write for the shown input (the same check as R9 (d)) | H2 "Calculations", "Married couples with both spouses working", "Income from sources other than wages"; 21.3.3 |
| M7 | (Superseded by 20.8.12, Advanced removed.) (State allowances 4) per person p whose NJ-W4 line 3 box holds exactly the letter of 21.3.4 step 20 for p in the shown input (home "NJ", line 2 box 2 or 4, both readings in a printed cell with the same letter, not "B"); any other box value, blank included, shows no M7 | "Form NJ-W4 line 3 for <you / your spouse>: rate <letter>, from the form's wage chart for $<Y / 100> of <your / your spouse's> wages and $<O / 100> of other wages in the household. With it less New Jersey tax is taken out of your pay, and the year still ends with no tax to pay; leaving line 3 empty uses rate B." Y and O are step 20's reading (a), gross pay: p's `salary` x 100 in X' and the sum of every other person's on r (shown with cents only when not whole dollars). "your spouse" / "your spouse's" when p is `spouses[1]` of a couple, joint or separate | H4 Instruction A, "HOW TO USE THE CHART"; H6; 21.3.4 |
| M4 | (Superseded by 20.8.12, Advanced removed.) always in "new" mode | "A new form replaces the one your employer has. For Form W-4, federal rules say a new form replaces the old one and a form for next year starts next year. For Form IT-2104 and Form NJ-W4, the state rules say nothing about when a new form starts or that it replaces every line of the old one, so ask your employer to confirm that your old form stops applying." | M4 page 27 (printed 26) ("If an employee gives you a Form W-4 that replaces an existing Form W-4"; "A Form W-4 that makes a change for the next calendar year won't take effect in the current calendar year"), M5 page 6; answer 7; 21.9 items 3, 5, 7 |
| M5 | (Superseded by 20.8.12, Advanced removed.) (New forms 16) per person who carries Step 3 (21.3.1 step 6) with at least one dependent on the return | "Form W-4 Step 3 for <you / your spouse>: <n_c> <child / children> under 17 at $<perChild> each and <n_o> other <dependent / dependents> at $<perOtherDependent> each, from the dependents entered on this page, as Step 3 of the <Y + 1> form counts them. The form gives these amounts only when total income is $<L_r> or less; this page expects $<I_r>." For joint with two people in `w4People`, then: "It goes on <your / your spouse's> form, the higher-paid job, and the other form leaves Step 3 empty." Then always: "The form also lets you add other credits to Step 3. The page leaves them out: Step 4(c) is worked out against your tax after every credit, so <Y + 1> still comes out even." Amounts in whole dollars from `PARAMS[Y + 1].paycheck.fed.w4Step3`; n_c, n_o, I_r, L_r as 21.3.1. Changed by Near zero 6: the text above is for I_r x 100 <= L_r. When I_r x 100 > L_r and S_r > 0, instead: "Form W-4 Step 3 for <you / your spouse>: $<S_r>. The form prints amounts for <n_c> <child / children> under 17 and <n_o> other <dependent / dependents> only when total income is $<L_r> or less, and this page expects $<I_r> for <Y + 1>. Above that the credits for these dependents get smaller but do not stop: this page expects $<K_r / 100> of them on your <Y + 1> return, and federal rules let you count on Step 3 the credits you reasonably expect to claim." then "The page puts all of it on Step 3." when S_r = K_r / 100, else "The page puts $<S_r> of it on Step 3, the most that leaves no tax to pay when you file." then the joint sentence above, then "Other credits, such as the credit for child care, are left out of Step 3." Source: V10 (b)(2)(iv) "Any credit under section 24(a) that the employee reasonably expects to be able to claim", V7 (`research/38` answer 1). When I_r x 100 > L_r and S_r = 0, M5 does not show; R14 says why Step 3 is empty. The limit that a child who moves into an older age group in <Y + 1> is not covered stays in "What this plan does not cover" (S26, 18.11 P2), unchanged | `research/37` answers a to c (Q1 pages 2, 4, 6; Q2 pages 1, 2); 21.3.1 "Other credits are not added"; above the limit `research/38` V10, V7 |

### 21.8 Saved data and export (changes 20.8.7)

**Superseded by 20.8.12 (AR2):** the page no longer shows or sends these fields; it keeps them and writes them back unchanged.

- (Changed by 20.8.11 OS8: three values `"auto"`, `"new"`, `"current"`; `"new"` always written, `"current"` only with every B5 box empty, `"auto"` never; missing loads as OS8 says.) `formsMode`: saved per year with the selected year Y's entries, and exported as `you.nextYear.formsMode`, `"current"` or `"new"` (one value for the household; `spouse.nextYear.formsMode` is never written or read). Written only when "new". Missing, or any other value: "current". Format stays 1; `STORAGE_VERSION` stays 3; old files and old saved data load as "current" (New forms 4). It is never sent to the engine: 20.3's "the other `nextYear` fields go to `spouses[i].nextYear`" leaves it out. `docs/export-format.md` lists it.
- The "suggested" tags are not saved: after a reload in "new" mode every box shows as saved, without tags. An IT-2104.1 percent of 100 the button wrote is saved and exported as the number 100 (`it2104.nyPercent`, `.yonkersPercent`, as typed values are); it reads back as an untagged box with the same plan as an empty box (21.3); a later press writes 100 again and Clear empties it (B1, B5, changed by New forms 17). The Step 3 amount the button wrote is saved and exported as `w4.step3`, like a typed amount (New forms 16).

### 21.9 Open points

Every item `research/36` section 6 lists as not established that touches this feature (New forms 8):

| # | Not established | What the page does |
|---|---|---|
| 1 | The IT-2104 status box for married filing separately when not legally separated (3.1) | The button leaves it not chosen; the plan says to pick it (R10); a second press keeps the pick and fills the New York lines (B1) |
| 2 | What an employer does with a blank IT-2104 line 1 or 2 on a filed form (3.2) | The button writes 0 and the list shows "0", never "empty" (R5) |
| 3 | When a new IT-2104 must be put into effect, and that it replaces the old one in full (3.5) | Note M4; S21's timing sentence stays |
| 4 | A New Jersey sentence allowing fewer allowances than entitled on NJ-W4 line 4 (4.3) | The button writes 0 (not forbidden; takes out more); note M3 says so and how to claim them |
| 5 | What an employer does with no NJ-W4, when a new NJ-W4 takes effect, and that it replaces the old one in full (4.4) | The button always gives a complete NJ-W4 (box, letter, lines 4 and 5), so "no NJ-W4" does not arise; note M4 covers the rest |
| 6 | A federal sentence saying in so many words that an entitled person may leave Step 3 empty (2.3), or enter less than the Credits Worksheet's line 16 (`research/37` section 6 item 2) | Since Near zero 1 the Estimator's "You may enter multiples of $500 up to the amount recommended by the estimator" (`research/38` V7) supports entering less than the full credit; the rest of this row stands. Changed by New forms 16: the button enters the Step 3(a) and 3(b) amounts for the dependents on the return (21.3.1), so the question now touches only other credits, which it leaves out: Step 3 is optional ("ONLY if they apply to you", M1 page 2), leaving credits out takes out more (M5 page 7), and the $500 penalty covers only reductions (M5 page 9). Note M5 and R9 tell the person that adding other credits is their own choice. Also not established: what "total income" means (`research/37` section 6 item 1); the page reads `fed_agi` (21.3.1 step 3) |
| 7 | A federal sentence that the new W-4 cancels every entry of the old one, line by line (2.4) | Note M4 says "replaces", the source's word |
| 8 | Employer treatment of "Married, but withhold at higher single rate" (research 35 E3) | The button never chooses that box (21.3). A person who chooses it gets 20.5.1's two readings |

Added by Near zero 1 to 6, from `research/38` section 9:

| # | Not established | What the page does |
|---|---|---|
| 9 | Whether Step 3 may be sized to offset Additional Medicare Tax taken out but not owed (`research/38` section 9 items 1, 2) | Never: S_r keeps b_r at or below -M_r (21.3.1 step 11), so that amount comes back at filing; R9 (a) says so |
| 10 | Whether the "estimated" cap of 31.3402(m)-1(e)(1) (last year's filed return plus "determinable additional amounts") applies to credits other than the child tax credit (`research/38` section 9 item 3) | The care credit, the earned income credit and every other credit stay out of Step 3 (Near zero 2); they are already in the federal tax the plan covers |
| 11 | Whether the IRS Estimator's "$0 refund" Step 3 method, and Pub 505's decrease route, are stated for a form for a year not yet begun (`research/38` section 9 item 4) | Used only as a ceiling on the section 24 credit (21.3.1 step 11), never to size Step 3 beyond K_r; 20.5.7 stays for copied forms |
| 12 | IRC 3402 and 6682 read from an unofficial mirror (`research/38` section 9 item 9) | Cited for rules only; the regulation (V10, V11) and Pub 505 (V3) carry the same limits |
| 13 | New York: a way to ask for less than the tables give at the worksheet count; New Jersey: what a line 4 allowance may stand for and how many (`research/38` section 9 items 5 to 7) | Changed by State allowances 1: New York now has a rule up to the worksheet count (21.3.3); asking for less than the tables give at that count stays not established (the page goes no further than the count). New Jersey line 4 is item 14 |

Added by State allowances 1 to 6, from `research/39` section 10 (questions Q1 to Q10 there). Each takes the cautious default (the lower count, or no letter); no question is asked of the person:

| # | Not established | What the page does |
|---|---|---|
| 14 | New Jersey: what an NJ-W4 line 4 allowance may stand for (each NJ-1040 personal exemption: self, spouse, each dependent?) and how a working couple divides them; no official text in H4, H5, H6, and the statute was not readable from an official source (Q1) | Line 4 stays 0 (21.3.4); the letter and line 5 are used; R9 and M3 say so |
| 15 | New York: whether the "income from sources other than wages" reduction applies to a nonresident's interest and dividends, which New York does not tax; the instruction names no exception (Q2) | The reduction is applied (fewer allowances, always allowed), 21.3.3 step 13 |
| 16 | New York line 14: whether a credit the return computes but the worksheet does not list (the resident credit for tax paid to New Jersey, `ny_resident_credit`; the New York City credits) counts as "credits other than the credits listed in the worksheet"; the instruction's only example is "an investment tax credit" (Q3) | Line 14 = 0; R9 says other credits are the person's choice |
| 17 | Lines 7 and 9 (college tuition credit, real property tax credit): the page does not cover these credits (Q4) | 0 |
| 18 | Line 17 (employer compensation expense program): the page has no input and computes no credit for it (Q5) | 0 |
| 19 | Whether to claim one allowance more than the largest count with no tax to pay and let line 3 add a small extra, so the year ends within `tolerance` (needs the employer's agreement for line 3) (Q6) | The largest count with no tax to pay (21.3.3 "Alternative recorded") |
| 20 | Exempt certificates (NJ-W4 line 6 "EXEMPT", IT-2104-E) for very low pay; "taxable nonwage income" is not defined on the NJ-W4 (Q7) | Never written (19.1) |
| 21 | Whether the NJ-W4 wage chart may be used by a New York resident with a New Jersey job (NJ-1040NR); the chart speaks of the NJ-1040 only (Q8) | No letter at a New York home (21.3.4 step 19) |
| 22 | NJ-W4 chart: whether "your wages" means gross pay or New Jersey wages (after 401(k)), and where an amount with cents between two printed bands falls (Q9) | Both readings must give a band and the same letter, else no letter (21.3.4 step 20) |
| 23 | Whether the IT-2104 worksheet applies unchanged to a nonresident (IT-203 filer); it names no exception and the form's note sends every married filer to it (Q10) | Applied as printed |
| 24 | Joint couples with two New York jobs: when the higher-paid job's count reaches the point where it takes out no tax (Z, 21.3.3 step 16) and money still comes back, whether the rest of the worksheet count may go on the other spouse's form (the total would still be at most W; H2 calls one form carrying all "better", not required) | Not split: the other form claims 0, as H2 advises |

The two page choices first left open for the owner are ruled: B9 asks before replacing copied entries (New forms 9), and R12 says when a changed filing status needs a new press (New forms 10).

### 21.10 Invariant NY10

**NY10. New forms leave nothing to owe through the forms.** Checked by the comparison harness, in both builds, on generated next-year households as 20.10 describes, each in two calls:

- Call 1: X' with every person's forms set to the plain entries of 21.3 for the household's filing status, home and `workState` (boxes the page hides left out), Form W-4 Step 3 included (New forms 16): the harness builds it by 21.3.1 from the generated input (`dependents` with `age` and `claimedBy`, `filingStatus`, `salary` after I6, `w4People`) and its own build's `PARAMS[Y + 1].paycheck.fed.w4Step3`, with I_r read from a call 0 on the same X' (any form entries; NY2 makes I_r independent of them), so the harness needs one result value besides inputs and `PARAMS`. Generated households include dependents (none, children only, others only, both; joint, single, head of household and separate with both `claimedBy` values) and incomes on both sides of each limit, at the limit and $1 above. Question 2, the IT-2104.1 percentages, `otherStateTax` and `extraShareA` generated as 20.10 does. A blank percentage stands for the 100 the button writes into an empty box (21.3): 20.4.1 cleans blank and 100 to the same 10,000, so the harness needs no separate draw for it. For married filing separately also run with IT-2104 status "single" and "married" (21.3 leaves it blank).
- Call 2: call 1's input with, for every FieldNext of call 1 whose `write` is not null, the change line of its `line` (21.4 table) for person `spouse` set to `write` (dollars with two decimals); nothing else changed.

Then, for every return r and every tax j:

1. Call 1 has no `DECREASE` and no `UNDER_A_DOLLAR`: every exact-route excess is `OVER_WITHHELD` `NO_EXTRA_ON_FORM`. Every non-null `write` of call 1 is a multiple of 100.
2. A tax that is not an exact-route `INCREASE` in call 1 (every other status, and an `INCREASE` on route `SIMPLE`, which has an `add` and no `write`) has an identical TaxNext in call 2 (every key).
3. A tax that is `INCREASE` on route `EXACT` in call 1 has, in call 2: route `EXACT`, `tax` unchanged, `balance` = call 1's `balanceAfter`, -`tolerance` <= `balance` <= 0, and status `BALANCED` (`balance` = 0), `OVER_WITHHELD` `UNDER_A_DOLLAR`, or `DECREASE`. `DECREASE` only when two people of the return have a non-null `write` for j in call 1; then `balance` < `balanceAfter` <= 0.
4. Call 2 has no `INCREASE` on route `EXACT`. (An `INCREASE` on route `SIMPLE` repeats unchanged by item 2; in "new" mode the page shows no amounts for a tax that is not on the exact route, 21.6.)
5. When every tax of call 1 that is not `NOT_APPLICABLE` is on route `EXACT` with status other than `PAY_DIRECTLY` (on the exact route `NO_PLAN` and `NEED_PAYCHECKS` cannot occur), call 2's `headline.owe` is 0 and its `kind` is `EVEN` or `REFUND`, never `OWE`.

Proof (New forms 3):

- Step 1. On plain entries every change line (`w4.step4c`, `it2104.line3`, `.line4`, `.line5`, `njw4.line5`) is 0, so c_i = 0 for every person and E'_j is empty for every tax (20.5.4): an exact-route excess is `NO_EXTRA_ON_FORM`, never `DECREASE` or `UNDER_A_DOLLAR`. So every `write` comes from 20.5.3 step 3: `write` = c_i + 100 x e_i = 100 x e_i.
- Step 2. Each change line is read by exactly one tax (20.5.1 table: Step 4(c) only by `fed`; IT-2104 line 3 only by `ny`; line 4 only by `nyc`; line 5 only by the Yonkers resident reading; NJ-W4 line 5 only by `nj`). The forms enter no return value (NY2), so every T_j is unchanged; the weights (next year's `salary`, `extraShareA`), E_j, every P_i and every `tolerance` are unchanged; and every check of 20.4.3 gives the same result (a whole-dollar amount 0 or more is a valid form entry). So a tax with no `write` in call 1, which is every tax that is not an exact-route `INCREASE` (a simple-route `INCREASE` gives an `add`, never a `write`, 20.5.3), reads identical inputs in call 2 and has an identical TaxNext.
- Step 3. For an exact-route `INCREASE`, call 2 is NY6's rerun exactly (every line with a `write` set to it, nothing else), so call 2 is on route `EXACT` with `balance` = call 1's `balanceAfter`, and by NY4 -`tolerance` <= `balance` <= 0. With `balance` = 0 the status is `BALANCED` (20.5.5). With `balance` < 0 let x = -`balance`. In call 2, E'_j is the people with c_i = `write` > 0, that is the people with e_i > 0 in call 1; at least one, because call 1's shares add up to its `balance` > 0 (16.7.4). Two cases:
  - One such person i. Every other person k of E_j had e_k = 0, which happens only when s_k = 0, so x = e_i x P_i - s_i, and since e_i = ceil(s_i / P_i), 0 < x <= P_i - 1. 20.5.4 step 1 gives x_i = x (16.7.4: one person gets all of it) and cut_i = min(c_i, 100 x floor(x / P_i)) = 0, so step 4 gives `OVER_WITHHELD` `UNDER_A_DOLLAR` with `balanceAfter` = `balance`. This holds for every tax with one person on the return, and for a couple when only one of them got a `write` for j.
  - Two such people. 20.5.4 splits x again by the weights of 16.7.4, not by what each person's rounding up left, so one person's part x_i can be P_i or more. Then cut_i = min(c_i, 100 x floor(x_i / P_i)) >= 100, a whole number of dollars (c_i is), so D_i = cut_i (20.5.1), the projection falls by sum of cut_i x P_i / 100 >= 1 dollar, `balanceAfter` > `balance`, and the status is `DECREASE`, with `balanceAfter` <= 0 by 20.5.4's bound. Split arithmetic only (not a whole household): joint, equal weights, P_1 = 52, P_2 = 12, call 1 `balance` 106: s_2 = floor((2 x 106 x w + 2w) / 4w) = 53 (16.7.4, Spouse 1 is the "smaller" on a tie, the same value), s_1 = 53; e_1 = ceil(53 / 52) = 2, e_2 = ceil(53 / 12) = 5; `balanceAfter` = 106 - 104 - 60 = -58 (`tolerance` 51 + 11 = 62). Call 2: x = 58, split 29 and 29; cut_1 = min(200, 100 x floor(29 / 52)) = 0, cut_2 = min(500, 100 x floor(29 / 12)) = 200; the projection falls by 2 x 12 = 24 dollars, `balanceAfter` -34: `DECREASE` with `write` 300 cents for Spouse 2. So the set "`BALANCED` or `UNDER_A_DOLLAR`" holds for one person per tax, and two people add `DECREASE`.
- Step 4. By steps 2 and 3 no tax is `INCREASE` on route `EXACT` in call 2: a tax on route `EXACT` in call 2 was on route `EXACT` in call 1 (step 2 and step 3 keep the route), and neither step leaves it `INCREASE`.
- Step 5. `owe` = sum of max(0, `balance`) (20.5.6). Under the condition of item 5, every tax not `NOT_APPLICABLE` is, in call 1, `BALANCED`, `INCREASE` or `OVER_WITHHELD` `NO_EXTRA_ON_FORM` (step 1). In call 2 the first and last keep `balance` 0 and below 0 (step 2), and an `INCREASE` has `balance` <= 0 (step 3). So `owe` = 0 and `kind` is not `OWE`.

**NY10 with a Step 3 amount** (New forms 16): NY10 holds as worded; no item changes. Step 3 is not a change line, so step 1 (every change line 0 on plain entries, c_i = 0, `write` = 100 x e_i) is unchanged. Step 3 is a valid form money entry (a whole number of dollars, 0 or more, 20.4.1), so every check of 20.4.3 passes as before and step 2 holds; it enters no return value (NY2), so T_j is unchanged. Step 3 changes only `fedPaycheck`'s X before Step 4(c) is added: X = max(0, G - `step3` x 100) + `step4c` x 100 x N (19.4 step 4). Step 4(c) is added after the max, so both readings still move by exactly v - c_i for a whole-dollar change of Step 4(c) (20.5.1: roundHalfUp(X, 100 x N) moves by v - c_i; the dollar reading by v - c_i when v - c_i is a multiple of 100), and step 3 of the proof (NY6's rerun) holds for both readings. The two edge cases:
- Step 3 so large that the federal amount before Step 4(c) is 0 (G <= `step3` x 100, Worksheet 1A line 3c "If zero or less, enter -0-"): x_i = 0 on both readings with Step 4(c) at 0, and with Step 4(c) at v, X = v x 100 x N, so both readings give exactly v (roundHalfUp(v x 100 x N, 100 x N) = v; roundHalfUp(v x 100 x N, 10,000 x N) x 100 = v for v a multiple of 100). Linear in v from 0, so step 3 holds. If T_j > 0 the tax is an `INCREASE` with C_j = 0 for that person; if T_j <= 0 (refundable credits, 16.7.1 "T can be negative") the balance is 0 or below with every c_i = 0, so it is `BALANCED` or `OVER_WITHHELD` `NO_EXTRA_ON_FORM` (step 1), and items 1, 2 and 5 hold.
- `fedPaycheck`'s two readings (dollar rounding or not): with a Step 3 amount the amount before Step 4(c) is still one X rounded once, so the readings still differ by at most 50 cents a paycheck and the plan still takes the smaller (20.5.1); every step of the proof holds for each reading separately, and nothing in NY10 reads `readingGap`.
So no wording changes; only call 1's plain entries now include Step 3, stated above.

**NY10 with Step 3 above the printed amount** (Near zero 1 to 3): NY10 items 1 to 5 hold as worded, because the proof above holds for any Step 3 that is a whole number of dollars, 0 or more, and S_r is one. The harness builds call 1's Step 3 by 21.3.1 steps 1 to 11 with its own build: call 0 gives I_r, K_r and M_r; the probe calls on X'_0 give S_r (any search; the harness may halve the interval). It then checks, in both builds, for every return r with a carrier:

6. A_r / 100 <= S_r <= max(A_r / 100, U_r), and S_r = A_r / 100 when call 1's federal route for r is not `EXACT`.
7. S_r > A_r / 100 only when the call on X'_0 (Step 3 at A_r / 100) has federal `balance` <= -M_r; then call 1 (Step 3 at S_r) has federal `balance` <= -M_r, and its federal status is `BALANCED` or `OVER_WITHHELD` `NO_EXTRA_ON_FORM` (never `INCREASE`).
8. S_r is the largest: S_r = U_r, or the call on X'_0 with Step 3 at S_r + 1 has federal `balance` > -M_r (when S_r > A_r / 100; when S_r = A_r / 100 because the call on X'_0 already had `balance` > -M_r, item 7 is that check).
9. The two builds give the same S_r (each from its own outputs; their `fed_ctc_nonrefundable`, `fed_actc`, `fed_addl_medicare`, `fed_addl_medicare_withheld` and `nextYearPlan` already agree key by key, so a difference here is a difference in the search).

The generated households of NY10 add, for this: every status with children above the limit by $1, $1,000, $24,000 and enough to remove the credit; dependents enough that K_r is above what the carrier's withholding before Step 4(c) can absorb (the zero floor); joint couples with Additional Medicare taken out above what is owed (one earner above $200,000 with household pay below $250,000, and above it); and hand-worked 21.11 cases N5 to N10 as fixed cases. The existing Step 3 check of NY10 (call 1 built by 21.3.1 with its own build's `w4Step3`) is the same check, extended to steps 8 to 11.

New forms 18 still holds: S_r is fixed before B2 (21.4 B1), every later call reads it unchanged, and by item 7 the federal tax has no `write` in B2 when S_r > A_r / 100, so the repeats of B3 are the same as before for every other tax.

**NY10 with state allowances and the rate letter** (State allowances 1 to 6): NY10 items 1 to 9 hold as worded. IT-2104 lines 1 and 2 and the NJ-W4 letter are not change lines, so step 1 of the proof (every change line 0, c_i = 0, `write` = 100 x e_i) is unchanged. A whole number of allowances, 0 or more, and a letter "A" to "E" are valid form entries (20.4.1), so every check of 20.4.3 passes as before and step 2 holds; they enter no return value (NY2), so every T_j is unchanged. They change only the amount before the change line: every New York and New Jersey change line is added after all rounding on every reading (20.5.1: 19.5 `total` = `base` + `line3`, 19.6 + `line4`, 19.7 + `line5`, 19.9 + `line5`), so x_ij(v) = x_ij(c_i) + (v - c_i) still holds and step 3 (NY6's rerun) holds. Items 6 to 9 read only federal balances, which no state box moves (21.3.3 "Order"). The harness builds call 1's IT-2104 lines 1 and 2 by 21.3.3 steps 12 to 18 and its NJ-W4 letters by 21.3.4 steps 19 to 23, each build from its own outputs and its own `PARAMS[Y + 1].paycheck.ny.it2104Worksheet`, `.nj.wageChart` and `.nys.tableC`, `.nyc.tableC`: call 0 gives the values V of each return; the probe calls on X'_0 (Step 3 at S_r) give n1_r, n2_r and the letters (the down scan of 21.3.3 step 17, which the harness must use or match). It then checks, in both builds, for every return r:

10. **Worksheet count.** Both builds give the same W1_r and, at a NYC home, W2_r (each from its own `ny_household_credit`, `ny_care_credit`, `ny_eitc`, `ny_escc`, `ny_itemizes`, `ny_deduction`, which already agree key by key, and from the generated inputs, so a difference here is a difference in the worksheet), and the same carrier (21.3.3 step 15) and the same Z1_r, Z2_r.
11. **Within the limit.** 0 <= n1_r <= min(W1_r, Z1_r) and 0 <= n2_r <= min(W2_r, Z2_r); every other person's lines 1 and 2 are 0; n1_r = 0 when the New York State tax of r (and at a Yonkers home its Yonkers tax) is not on route `EXACT` in the call on X'_0, n2_r = 0 when the New York City tax is not.
12. **No tax to pay.** When n1_r > 0: call 1 (every box as written, every change line 0) has New York State `balance` <= 0 and, at a Yonkers home, Yonkers `balance` <= 0, each `BALANCED` or `OVER_WITHHELD` `NO_EXTRA_ON_FORM` (never `INCREASE`); the same for New York City when n2_r > 0.
13. **The largest.** n1_r = min(W1_r, Z1_r), or the call on X'_0 with line 1 at n1_r + 1 has New York State `balance` > 0 or (Yonkers home) Yonkers `balance` > 0; when n1_r = 0 because the call with line 1 at 0 already leaves tax to pay, item 12 does not apply and that call is the check. The same for n2_r. And Z is where more changes nothing: the call with line 1 at Z1_r + 1 gives the same New York State and Yonkers balances as at Z1_r (21.3.3 step 16), checked whenever Z1_r < W1_r; the same for line 2.
14. **The letter.** Every written letter is the cell of 21.3.4 step 20 for that person (both readings agree; never "B"); no letter unless the home is "NJ", the box is 2 or 4 and the New Jersey tax is on route `EXACT`; no letter when the all-blank call has New Jersey `balance` >= 0; otherwise the written combination has New Jersey `balance` <= 0 and no other candidate of step 21 has a larger `balance` that is still <= 0 (ties as step 22).
15. **Same boxes.** The two builds write the same n1_r, n2_r and letters, and NY10 items 1 to 5 hold on call 1 and call 2 with these boxes.

Harness set `nynew-state` (both builds compute the worksheet count, the written allowances and the letters independently, each from its own outputs and `PARAMS`, then items 10 to 15): New York jobs at every home (NJ, NY, NYC, Yonkers) and every status, separate with IT-2104 status "single" and "married"; dependents 0 to 8 with ages on both sides of 13 and 17; child care costs that give and do not give each New York credit (`ny_care_credit`, `ny_eitc`, `ny_escc`, `ny_household_credit` above 0 and 0); itemizing households with `ny_deduction` at the worksheet table amount and $1, $999, $1,000 and $1,001 above it; investment income of $0, $1,000, $1,000.01, $1,999.99 and $2,000 (the reduction edges) and enough to make W negative; counts above 14; pay low enough that Z is below W (the zero floor) and high enough for Method 3; paychecks 12, 24, 26, 27, 52, 53 and an uncovered count; New Jersey jobs at a New Jersey home with box 2 and 4, own and other wages at each chart edge ($10,000, $10,000.01, $10,000.99, $10,001, $90,000, $90,000.01), with and without 401(k) (the two readings), and own wages above $232,500, $260,000 and $454,000 (where C, D and E take out less than B); joint couples with two NJ-W4s (four combinations). Hand-worked cases N12 to N19 (21.11) are fixed cases of the set (`nynew-state-cases`).

What the page does with a `DECREASE` in call 2 (changed by New forms 18): it copies the `write` into the box and runs again, until a call gives no `write` (21.4 B3), so the boxes and the listed entries hold the same amounts and the result is the plan of the boxes as they stand. Pressing again gives the same boxes: B1 starts over from the same plain entries and the repeats are the same calls. The harness checks call 1 and call 2 only; every later call is call 2's rule again on call 2's output.

Page tests (as NP1, NP2):

- **NP3. The button's entries.** After a press, every box the page shows for a person holds 21.3's entry or, for a change line, the last `write` of 21.4 B2 and B3 (the call 1 `write` unless a later call lowered it, New forms 18); after a press with no edit the shown plan has no `write` at all, so every listed entry equals its box, and a second press leaves every box as it was; Form W-4 Step 3 holds the 21.3.1 amount (S_r of step 11 since Near zero 1), equal to the one the harness builds for the same input (New forms 16); every shown IT-2104.1 percent box holds 100, whatever it held before (New forms 17); IT-2104 lines 1 and 2 hold n1_r and n2_r of 21.3.3 and the NJ-W4 letter that of 21.3.4, equal to the ones the harness builds for the same input (State allowances 1, 4); boxes the button does not touch (21.3) and hidden boxes are unchanged; the forms mode is "new"; every written box shows "suggested". The next-year plan with a percent box at 100 is identical to the plan with it empty, and this year's input is identical.
- **NP4. Mode and Clear.** Editing a box in "new" mode keeps "new" and removes only that box's tag. "Clear" empties exactly the boxes of NP3, the percent boxes and Step 3 included (an other-state answer only while it carries its tag, 21.4 B5), removes every tag and sets "current". NP1 and NP2 hold in both modes (the mode is never in X' or X).

### 21.11 Worked cases

From 20.11 cases whose forms are already plain entries (or differ only in lines the federal amount does not read), so every number of call 1 is the case's own. Each was computed by hand from the per-paycheck amounts printed in 20.11; integer and decimal results agree. Every other combination is left to the harness (NY10), because 20.11 does not print the table lines a plain entry would need (for example IT-2104 with 0 allowances in case 10b). Since New forms 16 a plain W-4 carries the Step 3 of 21.3.1; N1 and N2 have no dependents (18.14's common rule), so their Step 3 stays 0, and N3 now carries 4,600 (Near zero 1: I = 176,000 <= 400,000 so A = 4,600, and call 1's federal `balance` 8,375 > -M, so S = A = 4,600 by 21.3.1 step 11). Step 3 with dependents on other households (separate returns, other dependents, incomes near the limits) was left to the harness, because no 20.11 case prints the paycheck lines for it. Since Near zero 1 the cases N5 to N10 work the federal Step 3 for those households from 19.4 and the next-year values, federal only (every other tax is unchanged by Step 3, NY10 step 2). All are New Jersey home, New Jersey jobs, plain entries, 2027; K_r, M_r, T and `fed_agi` are the next-year call's own values, and every paycheck amount below is 19.4 worked by hand (the reading without dollar rounding is "a", with it "b"; the plan takes the smaller, 20.5.1).

**Case N1 (20.11 case 3): one tax to pay directly.** Single, NJ home, New York job, salary 48,000, interest 4,000; paychecks 12; `otherStateTax` "no"; Part 1 percent blank (the button writes 100, which cleans to the same 10,000, 21.3). Plain entries: W-4 "single", Step 2(c) not checked, Steps 3 to 4(c) 0 (Step 3: no dependents, so n_c = n_o = 0 and A = 0, 21.3.1); IT-2104 "single", line 1 0, line 3 0. These are case 3's entries (a blank line is 0, 20.4.1).

- Call 1 = case 3: fed `INCREASE`, `write` 4,100; ny `INCREASE`, `write` 200; nj `PAY_DIRECTLY` 102. B2: Step 4(c) 41, Line 3 2.
- Call 2, fed: a = 292.67 + 41 = 333.67, b = 293.00 + 41 = 334.00; C = 333.67 x 12 = 4,004.04; projected 4,004; balance 3,995 - 4,004 = -9 (case 3's `balanceAfter`); E' = you (c 4,100), x = 9 = 41 x 12 - 483 <= 11; cut = min(4,100, 100 x floor(9 / 12)) = 0: `OVER_WITHHELD` `UNDER_A_DOLLAR`, balanceAfter -9.
- ny: 165.61 + 2 = 167.61; C = 2,011.32; projected 2,011; balance -9: `UNDER_A_DOLLAR`. nj unchanged: `PAY_DIRECTLY` 102.
- Headline: owe 102 (only the payment), back 18, kind `OWE`, after "EVEN" (9 <= 11 on both). Page (R2): "With these new forms you would still owe about $102 for 2027, which has to be paid directly. Pay it as shown below and you come out about even." Entries for "You": Form W-4 (federal) "Step 1(c), filing status: Single or Married filing separately · Step 2(c), only two jobs: not checked · Step 3, dependents and other credits: empty · Step 4(a), other income: empty · Step 4(b), deductions: empty · Step 4(c), extra withholding: $41 per paycheck"; Form IT-2104 (New York) "Status: Single or Head of household · Line 1, allowances: 0 · Line 3, extra state amount: $2 per paycheck"; Form IT-2104.1 "not needed" (R7, the box holds 100). Under the Form W-4 entries (R14, case 1): "Step 3 is empty because no dependents are entered on this page." Item 5 of NY10 does not apply (nj is `PAY_DIRECTLY`), and the headline shows why it is excluded.

**Case N2 (20.11 case 6): New Jersey already over.** Single, NJ home, New Jersey job, raise to 91,000; paychecks 26. Plain entries: W-4 "single", the rest 0; NJ-W4 box 1, no letter, line 4 0, line 5 0 (case 6's entries).

- Call 1 = case 6: fed `INCREASE`, `write` 100; nj `OVER_WITHHELD` `NO_EXTRA_ON_FORM`, balance -449. B2: Step 4(c) 1.
- Call 2, fed: a = 419.60 + 1 = 420.60, b = 421.00; C = 10,935.60; projected 10,936; balance 10,915 - 10,936 = -21; x = 21 = 26 - 5 <= 25: `UNDER_A_DOLLAR`. nj identical: -449, `NO_EXTRA_ON_FORM`.
- Headline: owe 0, back 470, kind `REFUND`, after "REFUND", afterBack 449 (21 <= 25). Page: "With these new forms you would get about $449 of New Jersey tax back for 2027." and R9's New Jersey line (every NJ-W4 line 4 on the return is 0; State allowances 5): "New Jersey: the new form already takes out about $449 more than needed, which comes back when you file. The form does not say how many allowances you may claim, so the page leaves line 4 at 0." No rate letter: box 1 is not 2 or 4 (21.3.4 step 19). Form NJ-W4 (New Jersey): "Line 2, filing status: box 1, Single · Line 3, rate letter: no letter · Line 4, allowances: 0 · Line 5, extra amount: empty".

**Case N3 (20.11 case 10b, federal only): Step 3 on the higher-paid spouse, both raised by the button** (rewritten by New forms 16; first written with Step 3 0 on both forms, call 1 balance 3,773). Joint, NJ home, 18.14 case 2's 2027 return: two children, age 9; `fed_agi` 176,000; fed T 15,899. Spouse 1 Question 1 104,000, paychecks 26; Spouse 2 salary 72,000, paychecks 24.

- Step 3 (21.3.1): dependents on the return 2; n_c = 2 (9 < 17), n_o = 0; I = 176,000 <= 400,000 (joint limit); A = 2 x 2,300 + 0 x 500 = 4,600 dollars (`PARAMS[2027].paycheck.fed.w4Step3`). Carrier: Spouse 1, salary 104,000 > 72,000. Plain W-4 for both: "joint", Step 2(c) not checked, Step 4(a), 4(b), 4(c) 0; Step 3 4,600 on Spouse 1, 0 on Spouse 2. These are exactly case 10b's federal entries (Spouse 1 "joint" with Step 3 4,600, Spouse 2 "joint"), so call 1's federal numbers are case 10b's.
- Call 1 = case 10b, fed: Spouse 1 X = 7,984 - 4,600 = 3,384; / 26 = 130.1538: a = 130.15, b = 130.00. Spouse 2: a = 172.67, b = 173.00. C = 130.00 x 26 + 172.67 x 24 = 3,380.00 + 4,144.08 = 7,524.08; projected 7,524; balance 8,375. d_2 = 3,426, d_1 = 4,949; e_1 = 191, e_2 = 143; `write` 19,100 and 14,300; balanceAfter -23; tolerance 25 + 23 = 48. B2: Step 4(c) 191 and 143.
- Call 2: Spouse 1 130.1538 + 191 = 321.1538: a = 321.15, b = 321.00; Spouse 2 172.6667 + 143 = 315.6667: a = 315.67, b = 316.00. C = 321.00 x 26 + 315.67 x 24 = 8,346.00 + 7,576.08 = 15,922.08; projected 15,922; balance 15,899 - 15,922 = -23 (call 1's balanceAfter). E' both (c 19,100 and 14,300); x = 23: d_2 = floor((2 x 23 x 7,200,000 + 17,600,000) / 35,200,000) = floor(348,800,000 / 35,200,000) = 9, d_1 = 14; cuts min(19,100, 100 x floor(14 / 26)) = 0 and min(14,300, 100 x floor(9 / 24)) = 0: `OVER_WITHHELD` `UNDER_A_DOLLAR`, balanceAfter -23 (23 <= 48: about even).
- Page, federal entries. You: "Step 1(c), filing status: Married filing jointly or Qualifying surviving spouse · Step 2(c), only two jobs: not checked · Step 3, dependents and other credits: $4,600 · Step 4(a), other income: empty · Step 4(b), deductions: empty · Step 4(c), extra withholding: $191 per paycheck". Spouse: "... · Step 3, dependents and other credits: empty (it goes on only one form in a household, the higher-paid job) · ... · Step 4(c), extra withholding: $143 per paycheck". Note M5: "Form W-4 Step 3 for you: 2 children under 17 at $2,300 each and 0 other dependents at $500 each, from the dependents entered on this page, as Step 3 of the 2027 form counts them. The form gives these amounts only when total income is $400,000 or less; this page expects $176,000." "It goes on your form, the higher-paid job, and the other form leaves Step 3 empty." then the other-credits sentence.
- Against the old N3 (Step 3 0, `write` 8,600 and 6,500): call 2 has the same total 15,922.08 and the same balance -23. Step 3 takes 4,602 a year off Spouse 1's amount before Step 4(c) (307.00 to 130.00 a paycheck, x 26), and the larger writes put the same 4,602 back on Step 4(c) ((191 - 86) x 26 + (143 - 65) x 24 = 2,730 + 1,872).

**Case N4 (Step 3 entry only): income above the limit.** 18.14 case R6 (joint, NJ home, both NJ, salaries 330,000 and 270,000, `fed_agi` 600,000) with one dependent age 9 added. Only the Step 3 entry is worked; the rest is left to the harness. n_c = 1, n_o = 0; I = 600,000 > 400,000, so A = 0 (21.3.1 step 5). Carrier: Spouse 1 (330,000 > 270,000). Since Near zero 1: K = 0 (the phase-out of section 6 takes 50 x ceil(200,000 / 1,000) = 10,000 off a credit of 2,300, so the credit is 0), U = 0, S = 0. Both forms: Step 3 0. You: "Step 3, dependents and other credits: empty", and under it (R14, case 2, changed by Near zero 6): "Step 3 is empty because at the $600,000 of total income this page expects for 2027, the credits for your dependents shrink to $0." Spouse: "Step 3, dependents and other credits: empty (it goes on only one form in a household, the higher-paid job)". Adding the dependent does not move `fed_agi` (dependents enter no income line), so I is R6's own.

**Case N5 (Near zero 1): seven children, one earner at $424,000.** The owner's audit case. Joint, Spouse 1 Question 1 424,000, paychecks 26; Spouse 2 not working (not in `w4People`); seven dependents age 9. Next-year values: `fed_agi` 424,000; `fed_regular_tax` 78,510; `fed_ctc_nonrefundable` 14,900; `fed_actc` 0; `fed_addl_medicare` 1,566; `fed_addl_medicare_withheld` 2,016; `fed_total_tax` 65,176; T = 65,176 - 2,016 = 63,160 (16.7.1).

- 21.3.1: n_c = 7, n_o = 0; I = 424,000 > 400,000, so A = 0. K = 14,900 (7 x 2,300 = 16,100, less 50 x ceil(24,000 / 1,000) = 1,200). M = 2,016 - 1,566 = 450 (0.9% of 424,000 - 200,000 taken out; 0.9% of 424,000 - 250,000 owed). U = 14,900. Carrier: Spouse 1.
- Paycheck (19.4, joint, standard): w = roundHalfUp(42,400,000, 26) = 1,630,769 cents; line 1c 423,999.94; 1g 12,900; 1i 411,099.94; row 238,550: 37,098 + 24%; 2g = 37,098 + 172,549.94 x 24% = 78,509.9856.
- b(0): 2h = 3,019.6148; a 3,019.61, b 3,020.00; 3,019.61 x 26 = 78,509.86, projected 78,510; b(0) = 63,160 - 78,510 = -15,350 <= -450, so the search runs.
- b(14,900): 2g - 14,900 = 63,609.9856; / 26 = 2,446.5379; a 2,446.54, b 2,447.00; 2,446.54 x 26 = 63,610.04, projected 63,610; b = 63,160 - 63,610 = -450 <= -450. So S = U = 14,900.
- Call 1 (Step 3 14,900, every change line 0): federal `OVER_WITHHELD` `NO_EXTRA_ON_FORM`, `balance` -450, `tolerance` 25, no `write`. New Jersey is not touched by Step 3: `OVER_WITHHELD` `NO_EXTRA_ON_FORM`, -3,120. Big answer: "About $3,570 back" (-450 - 3,120). Before Near zero 1 (Step 3 0): federal -15,350, big answer "About $18,470 back".
- Page: short list "Step 3, dependents and other credits: $14,900". M5: "Form W-4 Step 3 for you: $14,900. The form prints amounts for 7 children under 17 and 0 other dependents only when total income is $400,000 or less, and this page expects $424,000 for 2027. Above that the credits for these dependents get smaller but do not stop: this page expects $14,900 of them on your 2027 return, and federal rules let you count on Step 3 the credits you reasonably expect to claim. The page puts all of it on Step 3. Other credits, such as the credit for child care, are left out of Step 3." R9: "Federal: the new forms already take out about $450 more than needed, which comes back when you file. About $450 of it is extra Medicare tax that an employer must take out of pay above $200,000 even when your return owes less of it; you cannot ask the employer to stop, so it comes back when you file. Step 3 already holds all the credits for your dependents that this page expects for 2027, so it cannot go higher. Claiming other credits on the new form is your own choice, which the page cannot work out for you."

**Case N6 (Near zero 1): just below the limit.** N5 with Question 1 399,000. Values: `fed_agi` 399,000; `fed_ctc_nonrefundable` 16,100; `fed_actc` 0; `fed_addl_medicare` 1,341; withheld 1,791; `fed_total_tax` 57,751; T = 55,960. A = 7 x 2,300 = 16,100 (399,000 <= 400,000); K = 16,100; M = 450; U = 16,100. w = 1,534,615; 1c 398,999.90; 1i 386,099.90; 2g = 37,098 + 147,549.90 x 24% = 72,509.976. b(16,100): 56,409.976 / 26 = 2,169.6145; a 2,169.61, b 2,170.00; x 26 = 56,409.86, projected 56,410; b = -450 <= -450, and U = A, so S = 16,100: the printed amount, as before Near zero 1. Federal -450 (`NO_EXTRA_ON_FORM`); R9 sentences (a) and (c).

**Case N7 (Near zero 1): just above the limit.** N5 with Question 1 401,000. Values: `fed_agi` 401,000; `fed_ctc_nonrefundable` 16,050; `fed_actc` 0; `fed_addl_medicare` 1,359; withheld 1,809; `fed_total_tax` 58,299; T = 56,490. A = 0; K = 16,100 - 50 x ceil(1,000 / 1,000) = 16,050; M = 450; U = 16,050. w = 1,542,308; 1c 401,000.08; 1i 388,100.08; 2g = 37,098 + 149,550.08 x 24% = 72,990.0192. b(0): 2,807.3084; a 2,807.31, b 2,807.00; the smaller x 26 = 72,982; b(0) = -16,492 (before Near zero 1 the refund). b(16,050): 56,940.0192 / 26 = 2,190.0007; a 2,190.00, b 2,190.00; 56,940; b = -450. S = 16,050. So $1 of income across the limit moves Step 3 from 16,100 to 16,050, not to 0, and the federal outcome stays -450 on both sides.

**Case N8 (Near zero 1): the search stops below the credit.** Joint, one earner, Question 1 401,000, paychecks 26, two dependents age 9. Values: `fed_ctc_nonrefundable` 4,550; `fed_actc` 0; `fed_total_tax` 69,799; withheld Additional Medicare 1,809, owed 1,359; T = 67,990. A = 0; K = 4,600 - 50 = 4,550; M = 450. 2g = 72,990.0192 (N7). b(0) = 67,990 - 72,982 = -4,992. b(4,545): 68,445.0192 / 26 = 2,632.5007; a 2,632.50, b 2,633.00; 2,632.50 x 26 = 68,445.00; b = -455 <= -450. b(4,546): 68,444.0192 / 26 = 2,632.4623; a 2,632.46, b 2,632.00 (dollar rounding drops the 0.46); 2,632.00 x 26 = 68,432; b = -442 > -450. So S = 4,545 < K. R9: "Federal: the new forms already take out about $455 more than needed, ..." then (a) with $450, then (d) "One dollar more on Step 3 would leave tax to pay when you file." M5 ends "The page puts $4,545 of it on Step 3, the most that leaves no tax to pay when you file."

**Case N9 (Near zero 1): two earners, an extra is needed.** Joint; Spouse 1 Question 1 380,000, Spouse 2 30,000, paychecks 26 each; three dependents age 9. Values: `fed_agi` 410,000; `fed_ctc_nonrefundable` 6,400; `fed_actc` 0; `fed_addl_medicare` 1,440; withheld 1,620; `fed_total_tax` 70,190; T = 68,570. A = 0; K = 6,900 - 50 x 10 = 6,400; M = 180. Carrier Spouse 1 (380,000 > 30,000). Spouse 1: w = 1,461,538; 1c 379,999.88; 1i 367,099.88; 2g = 37,098 + 128,549.88 x 24% = 67,949.9712; / 26 = 2,613.4604; a 2,613.46, b 2,613.00. Spouse 2: w = 115,385; 1c 30,000.10; 1i 17,100.10 below 20,300, so 0. Projected 2,613.00 x 26 = 67,938; b(0) = 68,570 - 67,938 = 632 > -180, so S = A = 0 (Step 3 would only make Step 4(c) larger). B2: `INCREASE` 632, split 586 and 46 (16.7.4), e = 23 and 2, `write` 2,300 and 200 cents, `balanceAfter` 632 - 650 = -18 (`tolerance` 50). Page: both Step 3 empty; under Spouse 1's Form W-4, R14 case 3: "Step 3 is empty because your forms need an extra amount on Step 4(c) to cover your federal tax; putting the $6,400 of credits this page expects for your dependents on Step 3 would only make that extra larger by the same amount." Spouse 2: R4's "empty (it goes on only one form in a household, the higher-paid job)".

**Case N10 (Near zero 1): married filing separately.** Spouse 1 Question 1 230,000 claims two dependents (ages 9 and 5); Spouse 2 Question 1 60,000 claims one (age 12); paychecks 26 each; W-4 "single". Return A: `fed_agi` 230,000; `fed_ctc_nonrefundable` 3,100; `fed_actc` 0; `fed_addl_medicare` 945 (separate threshold 125,000); withheld 270; `fed_total_tax` 41,826; T = 41,556. A = 0 (230,000 > 200,000); K = 4,600 - 50 x 30 = 3,100; M = max(0, 270 - 945) = 0. w = 884,615; 1c 229,999.90; 1g 8,600; 1i 221,399.90; row 216,325: 42,357 + 32%; 2g = 43,980.968. b(0): 1,691.5757; a 1,691.58, b 1,692.00; 43,981.08, projected 43,981; b(0) = -2,425. b(2,419): 41,561.968 / 26 = 1,598.5372; a 1,598.54, b 1,599.00; 41,562.04; b = -6 <= 0. b(2,420): 1,598.4988; a 1,598.50, b 1,598.00; 1,598.00 x 26 = 41,548; b = 8 > 0. S_A = 2,419; federal A `OVER_WITHHELD` `NO_EXTRA_ON_FORM` -6, within `tolerance` 25. Return B: `fed_agi` 60,000; `fed_ctc_nonrefundable` 2,300; `fed_total_tax` 2,655; T = 2,655; A = 2,300 = K; M = 0. w = 230,769; 1c 59,999.94; 1i 51,399.94; row 20,800: 1,280 + 12%; 2g = 4,951.9928; with Step 3 2,300: 2,651.9928 / 26 = 101.9997; a 102.00, b 102.00; projected 2,652; b(2,300) = 3 > 0, so S_B = A = 2,300 and B2 writes Step 4(c) $1 (e = ceil(3 / 26) = 1; `balanceAfter` -23). Each return is searched on its own (21.3.1 step 10); Spouse 2's Step 3 does not move return A.

**Case N11 (Near zero 1): credit partly refundable, printed amount kept.** Head of household, Question 1 40,000, paychecks 26, four dependents age 9. Values: `fed_agi` 40,000; `fed_regular_tax` 1,508; `fed_ctc_nonrefundable` 1,508; `fed_actc` 5,625; `fed_eitc` 5,260; `fed_total_tax` -10,885; T = -10,885; M = 0. A = 4 x 2,300 = 9,200 (40,000 <= 200,000); K = 1,508 + 5,625 = 7,133 < A; U = 9,200. w = 153,846; 1c 39,999.96; 1g 8,600; 1i 31,399.96; row 16,325: 0 + 10%; 2g = 1,507.496; with Step 3 9,200, line 3c = 0, so nothing is taken out; projected 0; b(9,200) = -10,885 <= 0, and the search interval is [9,200, 9,200], so S = 9,200: the printed amount, as before Near zero 1. R9: "Federal: about $10,885 comes back when you file. The new forms take out no federal income tax at all, so nothing more can come off; the rest is credits paid to you when you file. Claiming other credits on the new form is your own choice, which the page cannot work out for you." (No sentence (a): M = 0; (c) and (d) are not reached after (b).)

**Cases N12 to N19 (State allowances 1 to 6): the state boxes.** From `research/39` section 9, recomputed from this text. All 2027, every working person paid every two weeks (paychecks 26, N = 26, so C1 = C2 = 3,850 cents, `PARAMS[2027].paycheck.nys.tableC[26]` and `nyc.tableC[26]`), plain entries of 21.3, `otherStateTax` "no" where the question shows, every change line 0. V is the next-year call's values for the return; g = roundHalfUp(`salary` x 100, 26). Worksheet lines are listed as L6 to L18 in order (L6, L7, L8, L9, L10, L11, L12, L13, L14, L15, L16, L17, L18); "ny(a)" is the New York State `balance` of the probe call with the carrier's line 1 at a (21.3.3 step 17), and likewise "nyc(c)", "yk(a)", "nj(...)". Federal Step 3 does not move any of these balances (21.3.3 "Order"). Each balance was read from `src/engine.js` (2026-12-16) with only the named box changed; the worksheet, Z, the search and the written values were worked by hand from 21.3.3 to 21.3.5. Every case N12 to N19 holds with `options.ny2026CharityUsesFederalFloor` false, the value the page sends (section 12). In 2027 the option still takes effect (`giftsFollowFederalFloorOption` carried over, 18.10.4, provisional item 7), so with true the New York IT-196 line 16 of a household with donations (N13) could change `ny_deduction`, line 18 and the New York balances. Cases N5 to N11 need no such statement: they enter no donations and work only federal values, which the option does not reach. People are named as in N5 to N11: Spouse 1 is `spouses[0]` ("you" in the page's texts), Spouse 2 is `spouses[1]` ("your spouse"); a single or head of household filer is Spouse 1.

**Case N12: no allowances to claim.** Single, NJ home, New York job 120,000. V: `ny_household_credit`, `ny_care_credit`, `ny_eitc`, `ny_escc` 0 (nonresident return), `ny_itemizes` false (`ny_deduction` 8,000). Lines: 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0; L19 0; q 0, R 0; W1 = 0. Carrier: Spouse 1 (the filer); g = 461,538, Z1 = ceil(461,538 / 3,850) = 120. n1 = 0 (W1 = 0, no probe). ny(0) = -99: `OVER_WITHHELD` `NO_EXTRA_ON_FORM`. Written: line 1 "0". R9 (a): "New York State: the form's worksheet gives you no allowances, so about $99 more than needed is taken out and comes back when you file. Allowances for other credits on the form's worksheet are your own choice, which the page cannot work out for you." No M6.

**Case N13: itemized deductions, more than 14, the search stops below W.** Joint, NJ home; Spouse 1 New York job 150,000, Spouse 2 New Jersey job 60,000; children 5 and 10; property tax 14,000, mortgage interest 22,000, donations 3,000, child care 6,000. V: every New York credit 0 (nonresident return); `ny_itemizes` true, `ny_deduction` 37,050. Lines: 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 21 (L18 = floor((3,705,000 - 1,605,000) / 100,000) = 21); L19 23; R 0; W1 = 23. Carrier: Spouse 1, the only New York job; g = 576,923, Z1 = 150. Scan from min(23, 150) = 23: ny(23) = +522, ..., ny(16) = +34, ny(15) = -36 qualifies (9 calls). Also ny(0) = -1,082, ny(14) = -106. Written: Spouse 1 line 1 "15", Spouse 2 has no IT-2104. New York State -36, `OVER_WITHHELD` `NO_EXTRA_ON_FORM`. R9 (d): "New York State: one more allowance would leave tax to pay when you file, so about $36 comes back." R15 under Spouse 1's IT-2104 entries: "This form claims more than 14 allowances, so your employer must send a copy to New York State, which may ask you to show you are entitled to them." M6: "Form IT-2104 line 1 for you: 15 allowances. The form's worksheet gives 23: 2 dependents, 21 for itemized deductions above $16,050. The page claims 15, the most that leaves no tax to pay when you file." NJ-W4 (Spouse 2, box 2): the cell is row 50,001 to 60,000, column over 90,000: "E" (both readings, no 401(k)); nj(all blank) = +1,141 >= 0, so no letter (step 22) and B2 puts the shortfall on line 5 as before. (nj(E) = +273, not used.)

**Case N14: the rate letter.** Joint, NJ home, both New Jersey jobs, Spouse 1 300,000, Spouse 2 15,000, one child 8. No IT-2104. Cells (step 20): Spouse 1 row over 90,000 ("BCDEEEEEEE"), column 10,001 to 20,000 (index 1): "C"; Spouse 2 row 10,001 to 20,000 ("BBBBCCCCCC"), column over 90,000 (index 9): "C"; both readings agree (no 401(k)). Probes nj(Spouse 1, Spouse 2): (blank, blank) -1,035; (C, blank) -755; (blank, C) -1,035; (C, C) -755. The all-blank balance is below 0, so the largest that is <= 0 wins: -755, tied between (C, blank) and (C, C); fewer letters: (C, blank). Written: Spouse 1 line 3 "C", Spouse 2 no letter. New Jersey -755, `OVER_WITHHELD` `NO_EXTRA_ON_FORM`. R9: "New Jersey: the new form already takes out about $755 more than needed, which comes back when you file. The form does not say how many allowances you may claim, so the page leaves line 4 at 0." M7 (you): "Form NJ-W4 line 3 for you: rate C, from the form's wage chart for $300,000 of your wages and $15,000 of other wages in the household. With it less New Jersey tax is taken out of your pay, and the year still ends with no tax to pay; leaving line 3 empty uses rate B."

**Case N15: New York City, the full count on both lines.** Joint, NYC home; Spouse 1 New York job 95,000, Spouse 2 not working; children 2 and 8; child care 10,000. V: `ny_escc` 1,500; `ny_household_credit`, `ny_care_credit`, `ny_eitc` 0; `ny_itemizes` false. Lines: 2, 0, 0, 0, 0, 0, 3, 2, 0, 0, 0, 0, 0; L19 7; L31 = 2 + 0 + 0 + 0 + 0 = 2; R 0; W1 = 7, W2 = 2. Carrier Spouse 1; g = 365,385, Z1 = Z2 = 95. ny(7) = -1,831 qualifies at once; nyc(2) = -927 qualifies at once (one shared call). Written: line 1 "7", line 2 "2". Before (0 and 0): -2,234 and -1,012. R9 (b): "New York State: the form lets you claim at most 7 allowances, and with all of them about $1,831 more than needed is still taken out; it comes back when you file." and "New York City: the form lets you claim at most 2 allowances, and with all of them about $927 more than needed is still taken out; it comes back when you file.", each followed by the other-credits sentence. M6: "Form IT-2104 line 1 for you: 7 allowances. The form's worksheet gives 7: 2 dependents, 3 for the Empire State child credit, 2 for the New York City school tax credit." and "Form IT-2104 line 2 for you: 2 allowances. The form's worksheet gives 2: 2 dependents."

**Case N16: Yonkers, one count for two taxes.** Head of household, Yonkers home, New York job 60,000, one child 6, child care 5,000. V: `ny_care_credit` 1,313, `ny_escc` 500, `ny_household_credit` and `ny_eitc` 0, `ny_itemizes` false. Lines: 1, 0, 0, 0, 3, 0, 3, 0, 0, 2, 0, 0, 0; L19 9; R 0; W1 = 9. g = 230,769, Z1 = 60. ny(9) = -1,672 and yk(9) = -280, both <= 0: n1 = 9 (1 call). Before: -2,150 and -360. Written: line 1 "9". R9 (b) for New York State ($1,672) and for Yonkers ("Yonkers: the form lets you claim at most 9 allowances, and with all of them about $280 more than needed is still taken out; it comes back when you file."). M6: "Form IT-2104 line 1 for you: 9 allowances. The form's worksheet gives 9: 1 dependent, 3 for the child and dependent care credit, 3 for the Empire State child credit, 2 for head of household with one job."

**Case N17: married filing separately, each return on its own.** NY home; Spouse 1 New York job 100,000 claims the child (age 7); Spouse 2 New York job 50,000; both picked IT-2104 "Married" after the first press. Return A: V has every New York credit 0 and `ny_itemizes` false; lines 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0; W1 = 1; carrier Spouse 1, g = 384,615, Z1 = 100; ny(1) = -2 qualifies: n1 = 1 (before: -60). R9 (b): "New York State, your return: the form lets you claim at most 1 allowance, and with it about $2 more than needed is still taken out; it comes back when you file." M6: "Form IT-2104 line 1 for you: 1 allowance. The form's worksheet gives 1: 1 dependent." Return B: every line 0, W1 = 0, n1 = 0; ny(0) = 0, `BALANCED`, no sentence. Spouse 1's line 1 does not move return B (each return's balance reads only its own people, 20.5.2).

**Case N18: the nonwage reduction leaves no allowance.** Joint, NY home; Spouse 1 New York job 130,000, Spouse 2 New Jersey job 50,000; interest 3,500. V: every listed credit 0, `ny_itemizes` false, `ny_resident_credit` 2,049 (line 14 stays 0, 21.9 item 16). Lines all 0; L19 0; q = 350,000 > 100,000, R = floor(350,000 / 100,000) = 3; W1 = max(0, 0 - 3) = 0. n1 = 0; ny(0) = +458, `INCREASE`: B2 writes line 3 as before. NJ-W4 (Spouse 2): New York home, so no letter (step 19); New Jersey +1,139: line 5 as before.

**Case N19: two New York jobs, the higher-paid form carries the count.** Joint, NJ home; Spouse 1 New York job 180,000, Spouse 2 New York job 90,000; children 3, 9, 12; child care 12,000, property tax 16,000, mortgage interest 30,000. V: every New York credit 0; `ny_itemizes` true, `ny_deduction` 34,500. Lines: 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 18 (floor(1,845,000 / 100,000)); L19 21; R 0; W1 = 21. Carrier Spouse 1 (180,000 > 90,000); g = 692,308, Z1 = 180. Scan from 21: ny(21) = +523, ..., ny(14) = +32, ny(13) = -47 qualifies (9 calls); ny(0) = -1,078. Written: Spouse 1 line 1 "13", Spouse 2 line 1 "0". R9 (d) with $47. M6: "Form IT-2104 line 1 for you: 13 allowances. The form's worksheet gives 21: 3 dependents, 18 for itemized deductions above $16,050. The page claims 13, the most that leaves no tax to pay when you file. They go on the higher-paid job's form; the other form claims 0." (Part 5's chart in H2 would ask this couple for a line 3 extra; the plan's own line 3 `write` does that job, and with 13 allowances none is needed.)

## 22. New York State tax as a fixed percent of pay

Added 2026-12-17. Some payrolls do not use New York's tables for a person: the person sets a fixed percent of pay as New York State tax (the owner set 5.5% this year). Sections 20 and 21 assume the tables and Form IT-2104, so for such a person the plan shows a New York State refund the person will not get and gives no percent to enter. This section adds a per-person option to the plan for next year: "My payroll takes a fixed percent of my pay for New York State tax". With it on, the plan works out the percent to set for <Y + 1> so New York State tax ends at about zero, rounded up so no tax is left to pay. With it off, nothing changes (invariant NF1).

**Owner ruling 2026-12-17 (Flat percent 8).** The option is a visible switch per person, not a closed fold with a check box: "New York State tax is taken out of <your / your spouse's> pay by:" with the answers "New York's tables and Form IT-2104" (the default) and "A fixed percent of pay" (22.8 P1). The page never picks the answer. Nothing has to be typed: with the second answer the plan gives the percent to set for <Y + 1> at once. This year's percent and the person's own New York State tax for <Y> are optional; they only make the result closer. Without this year's percent the plan applies the percent to next year's pay after the amounts taken out before tax, the pay New York's own tables use (22.4.3). The rules for a typed percent with this year's tax known are unchanged.

Sources: sections 16, 19, 20, 21; `research/40` (source ids F1 to F5). "Flat percent n" names the entry "2026-12-17: Flat percent n" in `docs/decisions.md`. No number of this section comes from a source: the option uses the person's own entries and the tax the next-year call already computes. `research/40` settles only what the page may say about the arrangement (22.8 P4): no official New York source names a percent of pay chosen by the employee as a withholding method; another method than the tables needs the Tax Department's permission "in special situations" (F1 part P; F5, 20 NYCRR 171.4(a)).

### 22.1 What changes and what stays

- Engine (both builds): one new optional input object per person, `spouses[i].nextYear.nyFlat` (22.2), read only by `planNextYear` (section 20), and new output keys on `nextYearPlan` that exist only when some person has the option on (22.6). Why in the engine (Flat percent 1): the option changes the plan's New York State "taken out" figure, its balance and the big answer, so both builds must compute it and the comparison harness must compare it; a page-only overlay would contradict `nextYearPlan`. Cleaning is in 22.3, inside the plan's own cleaning step (20.4.1), not in `prepare`: `prepare` never reads `nextYear` (NY1, NY2 rest on that), and the option must not be able to move any output outside `nextYearPlan`.
- Only the tax `ny` (New York State) changes, and only on a return with a person whose option is on. New York City and Yonkers keep their existing rules (sections 19, 20): `nyc` from the city tables with IT-2104 status, line 2 and line 4; `yonkers` from the State table with IT-2104 status, line 1 and line 5 (19.7). Reason: the city has its own tables (NYS-50-T-NYC); for Yonkers, F1 lets an employer take 16.75% of "the New York State withholding amount", which for such a payroll might be the percent amount, but no source says so; the existing rule is kept and the point is open (22.10 item 3).
- Federal and New Jersey: unchanged.
- No `PARAMS` value, no year comparison.

### 22.2 Input

`spouses[i].nextYear.nyFlat`, a JSON object, read only for a person on the returns with `workState` "NY" (20.4: per person on the returns). For any other person it is never read.

| Key | Type | From the page |
|---|---|---|
| `on` | boolean | the switch of 22.8 P1 is on "A fixed percent of pay". The option is **on** exactly when `on` is `true`; anything else (missing, `false`, "yes", 1) is off, and then no other key of `nyFlat` is read and no warning is given |
| `percent` | number, 0 to 100 | optional. Not sent by the page since 2026-12-18 (20.8.11 OS13); the engine rule stays. "Percent taken out in <Y>": the percent the payroll used for New York State tax in Y. Left out when the box is empty |
| `percentDecimals` | whole number, 0 to 4 | Since 2026-12-18 the page always sends 2 with an empty percent (20.8.11 OS13). how many digits the person typed after the decimal point, trailing zeros included ("5.50" gives 2, "5.5" gives 1, "6" gives 0). Left out when the percent box is empty; the only call that sends it with an empty percent box is the two-decimal hint call of P12 |
| `priorWithheld` | money | optional. Not sent by the page since 2026-12-18 (20.8.11 OS13); the engine rule stays. "New York State tax taken out of <your / your spouse's> pay in <Y>", shown only when 22.4.1 rule 2 cannot apply. Left out when blank |
| `priorPreTax` | money | this year's amounts taken from this person's pay before tax, as X sends them: `k401` + `healthPremiums` + `healthFsa` + `hsa`, plus `dcfsa.amount` when this person is the `dcfsa.spouse` person (for single and head of household, `spouses[0]`); a missing amount counts 0. The page fills it like `priorSalary` (20.3 I8); it is never a box |

The page sends `nyFlat` only while the switch is on "A fixed percent of pay" (`on: true`, `priorPreTax`, and the keys whose boxes hold a value). Rule I8 of 20.3 gains: "for a person with `workState` "NY" whose switch is on "A fixed percent of pay", `nextYear.nyFlat` as above".

### 22.3 Cleaning (adds to 20.4.1)

Per person whose option is on. `<path>` in the warnings is `nyFlat.percent`, `nyFlat.percentDecimals`, `nyFlat.priorWithheld` or `nyFlat.priorPreTax`.

| Key | Rule |
|---|---|
| `percent` | blank: blank. A number from 0 to 100 whose shortest decimal string has at most 4 digits after the point: p = that value x 10,000 exactly, a whole number from 0 to 1,000,000 (millionths of pay; 5.5% is 55,000, 100% is 1,000,000), read from the shortest decimal string as "Cents" (16.2), never through binary arithmetic. Anything else (above 100, below 0, more than 4 decimals, not a number): **invalid**, NW4 |
| `percentDecimals` | `percent` not blank: blank gives d = the number of digits after the point in the shortest decimal string of `percent` (0 when invalid); a whole number from 0 to 4 that is at least that count gives d; anything else: invalid, NW4. `percent` blank (added 2026-12-17, Flat percent 8): blank gives d = 1; a whole number from 0 to 4 gives d; anything else: invalid, NW4 |
| `priorWithheld` | as "prior money" (20.4.1): blank stays blank, not a number gives blank and NW1, negative gives 0 and NW2; then cents, W_own |
| `priorPreTax` | as "prior money"; blank counts 0; cents, A0 |

The **step** is δ = 10^(4 - d) millionths (d = 1: δ = 1,000, one tenth of a percent; d = 2: δ = 100; d = 0: δ = 10,000).

A person whose option is on is a **flat person**; the others are **table people**. A flat person whose `percent` is blank after cleaning is a **blank-percent** flat person; one with a `percent` that is not blank (valid or invalid) has a **typed** percent. A blank percent is not an error (Flat percent 8).

### 22.4 The pay the percent applies to

#### 22.4.1 This year's New York State tax taken out of the flat person's pay, W (cents)

First that applies:

1. W_own (22.3) when not blank.
2. The return's prior amount for `ny` (20.4.3: joint, single and head of household `spouses[0].nextYear.priorWithheld.ny`; separate the person's own), when it is not blank and the flat person is the only person on the return for whom `ny` is required or optional (16.5). Proof that this is the person's own amount: by 16.5 only the employer of a person with `ny` required or optional takes New York State tax out of that person's pay, and the box is the yearly total for the return (16.6), so with one such person the total is that person's.
3. Otherwise blank. For example a joint couple with two New York jobs, or a New York home where the spouse works in New Jersey (`ny` optional for the spouse): the household total cannot show whose employer took how much (20.4.3, Simple plan 6), and splitting it by pay would be a guess. Changed 2026-12-17 (Flat percent 8): a blank W is no longer an error (`FLAT_WITHHELD_MISSING` is retired, 22.5.1). The person's base then comes from 22.4.3; W is needed only when the table part is on the simple route (check 5a).

#### 22.4.2 Next year's base from the person's own entries, B' (cents)

Applies to a flat person with a typed percent whose W is not blank (the **own base**); every other flat person has the **pay base** of 22.4.3. The page does not guess what pay the payroll applies the percent to. This year's base is what the person's own entries prove: W divided by the percent. It is carried to next year by the change in the person's pay. Two readings of "pay", because the payroll may apply the percent to gross pay or to pay after the amounts taken out before tax:

- S = `priorSalary` x 100, S' = `salary` x 100 of X' (cents; 20.3 I6).
- w = max(0, S - A0); w' = max(0, S' - a_k - a_h - a_f - a_s - a_d), the yearly form of 20.5.1's w_fed, with the next-year amounts as cleaned (20.4 reads them after every section 3 check; in the plan year they are the values of 20.3 I9). This is the New York paycheck wage base (19.3, 20.5.1: `nysPaycheck` reads w_fed).
- Pay reading, when S > 0: B_pay = floor(W x 1,000,000 x S' / (p x S)).
- Wage reading, when w > 0: B_wage = floor(W x 1,000,000 x w' / (p x w)).
- B' = the smaller of the readings that exist; `baseGap` = the larger minus the smaller (0 with one reading). Rounded down and the smaller taken (Flat percent 3): a smaller base gives a higher percent, so whichever the payroll uses, the year does not end with tax to pay.
- `priorBase` = floor(W x 1,000,000 / p), this year's base, shown in the notes.

With pay and the amounts before tax unchanged (S' = S, w' = w), B_pay = B_wage = `priorBase`.

`A0` counts this year's amounts as X sends them (22.2), before any section 3 clamp. A clamped amount above its limit makes w smaller than the wage the employer used, which makes B_wage larger; the smaller reading is then the pay reading, so the error can only raise the percent. Stated, not a separate check.

The own base keeps check 4 of 22.5.1 exactly as before (p = 0, W = 0, `priorSalary` blank, no reading, or B' = 0 gives `FLAT_BASE_UNKNOWN`).

#### 22.4.3 Next year's base without this year's percent and tax: the pay base (added 2026-12-17, Flat percent 8)

For a blank-percent flat person, and for a typed percent whose W is blank: B' = w' of 22.4.2 (next year's `salary` in cents minus next year's amounts taken out before tax, each as cleaned; the New York paycheck wage base of 19.3 and 20.5.1, `nysPaycheck` reads w_fed). `baseGap` 0; `priorBase` null. B' = 0 gives `FLAT_BASE_UNKNOWN` (check 4).

Reason (Flat percent 8): it is the pay New York's own withholding rules apply to, the same base the table route already uses for this person's employer. When the person types this year's percent and W is known, the own base of 22.4.2 proves the base from the person's own entries and is used instead.

#### 22.4.4 What this year's arrangement takes out next year, N (cents; added 2026-12-17)

Per flat person, the amount the person's current percent takes out of next year's pay, and the output key `nowKnown`:

- Typed percent (own base or pay base): N = F(p) (22.4.5) on the person's B'. `nowKnown` true.
- Blank percent, W not blank, `priorSalary` not blank, and w > 0 (w of 22.4.2, this year's pay after the amounts taken out before tax): N = floor(W x w' / w). A fixed percent scales exactly with its base, so the same unknown percent takes out W x w' / w next year; rounded down. `nowKnown` true.
- Blank percent otherwise: N = 0, `nowKnown` false. The plan still gives the percent to set (22.5.3); only the "if you change nothing" figure is unknown, and the page does not state it (22.8 P7).

N replaces F_i(p_i) of 22.5.2 and 22.5.3 for every flat person; for an own base N = F(p) is exactly the earlier F_i(p_i), so every case and invariant written before 2026-12-17 reads the same.

#### 22.4.5 Amount taken out at a percent q

F(q) = roundHalfUp(q x B', 1,000,000) cents = floor((2 x q x B' + 1,000,000) / 2,000,000), for whole q from 0 to 1,000,000. F is nondecreasing in q and F(0) = 0. It is the yearly amount; an employer that rounds each paycheck to the cent can differ by less than half a cent a paycheck (S20 already states "about $1 for each tax").

With pay unchanged (own base), F(p) is this year's W or 1 cent less: `priorBase` x p > W x 1,000,000 - p >= (W - 1) x 1,000,000, and `priorBase` x p <= W x 1,000,000. With a blank percent and w' = w, N = W exactly.

### 22.5 The plan for `ny` on a return with a flat person (changes 20.4.3 and 20.5)

For a return r with at least one flat person, the tax `ny` is planned by this section; every other tax of r, and `ny` on a return with no flat person, by section 20 unchanged.

#### 22.5.1 Routes and checks

- The R/O people of 20.4.3 for `ny` are the **table** R/O people only. 20.4.3's exact-route checks run over them as written; with none, the exact route is available vacuously.
- The simple route for the table part: available when every table person on r has pay unchanged (20.4.2) and the return's prior amount for `ny` is not blank. The flat people's pay does not count (their part is scaled, 22.4.2).
- **Flat checks**, per flat person in spouse index order, in this order; the first person who fails is `flatBlockedSpouse`, that person's first failing check is `flatBlockedBy` (person-first, as 20.4.3):

| # | Code | Fails when |
|---|---|---|
| 1 | `FLAT_PERCENT_MISSING` | retired 2026-12-17 (Flat percent 8): never raised; a blank percent uses the pay base |
| 2 | `FLAT_ENTRY_INVALID` | `percent` or `percentDecimals` is invalid (22.3) |
| 3 | `FLAT_WITHHELD_MISSING` | retired 2026-12-17 (Flat percent 8): never raised; a blank W uses the pay base, or check 5a |
| 4 | `FLAT_BASE_UNKNOWN` | own base (22.4.2): p = 0, W = 0, `priorSalary` blank, no reading exists (S = 0 and w = 0), or B' = 0. Pay base (22.4.3): B' = 0 |
| 5a | `FLAT_WITHHELD_NEEDED` | (added 2026-12-17; checked after 2 and 4 pass for everyone) the table part is on the simple route and some flat person's W is blank; `flatBlockedSpouse` = the first such flat person in spouse index order. The table part's prior total cannot be separated from that person's part (22.5.2 C_table) |
| 5 | `FLAT_WITHHELD_ABOVE_TOTAL` | (return-level, checked after 2, 4 and 5a pass; `flatBlockedSpouse` null) the table part is on the simple route and the sum of the flat people's W is above the return's prior amount for `ny` in cents |
| 6 | `FLAT_ABOVE_ALL_PAY` | (after 22.5.3) some q_i is above 1,000,000; `flatBlockedSpouse` that person |

The order is 2, 4 (per person, person-first), then 5a, 5, 6. The two retired codes keep their rows and their names so an output saved before 2026-12-17 still reads; no build raises them (22.6). When can 5a happen: W is blank only when rule 2 of 22.4.1 fails, so on a return whose table part is on the simple route some table person also has `ny` required or optional (joint only: single and head of household have one person, separate one per return). The person can enter that one amount, or copy the table person's Form IT-2104 to put the table part on the exact route, which needs no W.

- **Route**: when some flat check fails: `NONE`, status `NO_PLAN`. Otherwise, when r has no table R/O person for `ny`: `FLAT`. Otherwise the table part's route by 20.4.3 (`EXACT` when available, else `SIMPLE` when available, else `NONE` and `NO_PLAN` with `flatBlockedBy` null). `exactBlockedBy`, `exactBlockedSpouse`, `simpleBlockedBy` are reported for the table part as 20.4.3 says, and null when r has no table R/O person.

#### 22.5.2 Projection and balance

- C_table (cents): `EXACT`: the sum over table R/O people of x_ij x P_i (20.5.1). `SIMPLE`: the return's prior amount in cents minus the sum of the flat people's W (check 5a makes every W known, check 5 makes the difference 0 or more). `FLAT`: 0.
- C = C_table + sum over flat people of N_i (22.4.4; N_i = F_i(p_i) for a typed percent). `projected` = floor((C + 50) / 100); `balance` = T - `projected` (T as 20.4.3).
- With nothing changed, the flat people keep this year's percent, so when every flat person of r has `nowKnown` true, `projected` is the "if you change nothing" figure (S29, `headline`). When some flat person has `nowKnown` false, N_i = 0 for that person, `projected` and `balance` count only the rest, and the page does not state the figure (22.8 P7); the engine still computes `headline` from `balance` as 20.5.6 says.
- E for `ny` (who takes the change) = the flat people of r, in spouse index order. Table people's IT-2104 line 3 is not changed on such a return (Flat percent 4): a percent moves both up and down with no floor of 0 on an extra amount, so one place takes the whole change.
- `tolerance` = ceil(sum over flat people of ceil(δ_i x B'_i / 1,000,000) / 100) whole dollars: the most one step of each percent can leave coming back (22.7 NF2).
- `readingGap`: as 20.5.2 for the table part on `EXACT`, else 0. The flat base gap is reported per person (`baseGap`, 22.6).

#### 22.5.3 The percent to set

A return r is a **blank-percent return** when some flat person of r has a blank percent. Every rule below holds for every return; the words "blank-percent return" mark the only places where such a return differs (Flat percent 8: a blank-percent person always gets a percent to set, because the page does not know the one in use).

1. `balance` = 0 and r is not a blank-percent return: status `BALANCED`, `balanceAfter` 0, every flat person's `percentWrite` null, `target` null. (A blank-percent return with `balance` 0 goes on to step 2.)
2. Split `balance` between the flat people. `balance` = 0: every s_i = 0. One flat person: s = `balance`. Two (joint only): split |`balance`| by 16.7.4 with the weights of 20.5.3 (next year's `salary` in cents of X', or a from `extraShareA`), and give each part the sign of `balance`. So the shares add up to `balance` exactly.
3. Per flat person i: the target G_i = N_i + 100 x s_i cents (what this year's arrangement takes out next year, 22.4.4, plus the person's share of the change). For a typed percent N_i = F_i(p_i), as before.
4. The percent: k_i = 0 when G_i <= 0; otherwise k_i = ceil((2 x G_i - 1) x 1,000,000 / (2 x δ_i x B'_i)), in exact integer arithmetic. q_i = k_i x δ_i. This is the smallest whole multiple of the step with F_i(q_i) >= G_i: roundHalfUp(y) >= G exactly when y >= G - 1/2, so F_i(k δ) >= G_i exactly when 2 x k x δ x B' >= (2G - 1) x 1,000,000. Rounded up to the person's own precision (a blank percent: one tenth of a percent, d = 1), so no tax is left to pay (Flat percent 2). q_i above 1,000,000: check 6.
5. C_q = C_table + sum of F_i(q_i); a_q = T - floor((C_q + 50) / 100).
6. Status and `balanceAfter`, first that applies:
   a. `balance` > 0: `INCREASE`, `balanceAfter` = a_q.
   b. `balance` < 0 and a_q > `balance`: `DECREASE`, `balanceAfter` = a_q.
   c. Not a blank-percent return (here `balance` < 0 and a_q <= `balance`: no percent moved the whole-dollar projection): `OVER_WITHHELD`, reason `UNDER_A_STEP`, `balanceAfter` = `balance`, every `percentWrite` null. Unchanged from before 2026-12-17.
   d. A blank-percent return (here `balance` <= 0 and a_q <= `balance`): every typed flat person keeps p_i (`percentWrite` null) and every blank-percent person gets q_i. C_k = C_table + sum over typed flat people of N_i + sum over blank-percent people of F_i(q_i); `balanceAfter` = T - floor((C_k + 50) / 100). Status `BALANCED` (reason `NONE`) when `balanceAfter` = 0; otherwise `OVER_WITHHELD`, reason `UNDER_A_STEP`. Here `balanceAfter` <= a_q <= `balance` <= 0. Proof: for a typed person s_i <= 0, so G_i <= N_i = F_i(p_i); p_i is a whole multiple of δ_i (p has at most d decimals), so the smallest multiple q_i with F_i(q_i) >= G_i is at most p_i, and F_i(q_i) <= F_i(p_i) = N_i; so C_k >= C_q. So `balanceAfter` can be below `balance`: the page does not know the percent in use, so it cannot leave it as it is, and the smallest step that covers the tax can take out a little more than the estimate of now.
7. `percentWrite`: a typed percent: q_i when the status is `INCREASE` or `DECREASE` and q_i is different from p_i, else null (unchanged). A blank percent: q_i whenever the status is not `NO_PLAN` (there is no p to compare with). The FieldNext `line` is `NY_FLAT_PERCENT` exactly when `percentWrite` is not null, else "NONE". `takenOutAfter` = F_i(`percentWrite`) when it is not null, else `takenOutNow`.

So in every case `balanceAfter` = T - floor((C'' + 50) / 100) with C'' = C_table + sum over flat people of (F_i(`percentWrite`_i) when not null, else N_i): the outcome of exactly the percents the page lists. In steps a and b this is C_q (a typed person with q_i = p_i has F_i(q_i) = N_i); in step c it is C (`balanceAfter` = `balance`); in step d it is C_k.

Bounds (proved, checked as NF2): F_i(q_i) >= G_i, so C_q >= C + 100 x `balance`, the new projection is at least `projected` + `balance` = T, and a_q <= 0; in step d, C_k >= C_q, so `balanceAfter` <= 0 too. For a person with k_i >= 1, F_i(q_i - δ_i) < G_i and F_i(q_i) <= F_i(q_i - δ_i) + ceil(δ_i B'_i / 1,000,000) (floor(a + b) <= floor(a) + ceil(b)), so F_i(q_i) - G_i <= ceil(δ_i B'_i / 1,000,000) - 1; adding the half-dollar rounding of `projected`, -a_q <= `tolerance`. This bounds `balanceAfter` in steps a and b, and in step d when every flat person of r has a blank percent (then C_k = C_q). A person with k_i = 0 (G_i <= 0: the table job or the other person already takes out more than the tax) can leave more coming back; the percent cannot go below 0. In step a every G_i >= 0 and a person with k_i = 0 has G_i = 0 = F_i(0), so the bound holds with no condition.

### 22.6 Output (adds to 20.6)

Only on a return with a flat person, and only on its `ny` TaxNext:

| Key | Where | Meaning |
|---|---|---|
| `route` | TaxNext | gains the value `FLAT` (22.5.1) |
| `reason` | TaxNext | gains `UNDER_A_STEP` for `OVER_WITHHELD` |
| `balanceAfter` | TaxNext | as 20.6, except `OVER_WITHHELD` `UNDER_A_STEP` and `BALANCED` on a blank-percent return, where it is 22.5.3 step 6d's (0 for `BALANCED`; for `OVER_WITHHELD` at most `balance`, not always equal to it) |
| `flatBlockedBy` | TaxNext, `ny`, a return with a flat person | the code of 22.5.1, or null. Built since 2026-12-17: `FLAT_ENTRY_INVALID`, `FLAT_BASE_UNKNOWN`, `FLAT_WITHHELD_NEEDED`, `FLAT_WITHHELD_ABOVE_TOTAL`, `FLAT_ABOVE_ALL_PAY`. `FLAT_PERCENT_MISSING` and `FLAT_WITHHELD_MISSING` are retired: no build gives them, and they stay listed here and in 22.5.1 so an output saved before 2026-12-17 still reads; the page has no line for them (22.8 P8) |
| `flatBlockedSpouse` | same | 0, 1 or null |
| `line` | FieldNext | gains `NY_FLAT_PERCENT` |
| `flat` | FieldNext of a flat person in that `ny` TaxNext | the object below |

`flat`: `percentNow` (p, or null when blank or invalid); `decimals` (d, or null when invalid; 1 for a blank percent unless `percentDecimals` was sent, 22.3); `step` (δ, or null); `priorWithheld` (W cents, or null); `priorBase` (cents, own base only; null for the pay base or when not found); `base` (B' cents, or null); `baseGap` (cents, 0 when one reading, the pay base, or blocked); `nowKnown` (boolean, added 2026-12-17, 22.4.4: true for a typed percent; for a blank percent true exactly when W, `priorSalary` and w > 0 make N known; it does not depend on the route or on blocking); `takenOutNow` (N cents, 22.4.4; null when blocked or when `nowKnown` is false); `target` (G cents, or null when blocked or when 22.5.3 step 1 applied); `percentWrite` (q or null, 22.5.3 step 7); `takenOutAfter` (F(q) cents when `percentWrite` is not null, else `takenOutNow`). Every key is present on every `flat` object, `nowKnown` included.

The existing FieldNext keys of a flat person in `ny`: `share` s_i (0 when no split was made; on a tax with status `NO_PLAN` (for example a return blocked by check 6, `FLAT_ABOVE_ALL_PAY`), `share` is 0 for every person, whether or not step 2 of 22.5.3 made a split), `paychecks` as 20.6, `add` 0, `current` and `write` null. `write` stays null, so 21.4 B2 and B3 never write a box for a flat person's `ny` (the percent has no form box). `headline` is computed by 20.5.6 unchanged from `balance`, `balanceAfter` and `tolerance`. NW6 and NW7 (20.5.8) do not count a flat person's `ny` (no e_i).

New warning strings: none (NW1, NW2, NW4 carry the new paths; `nyFlat.percentDecimals` with a blank percent gives NW4 when it is not a whole number from 0 to 4).

### 22.7 Invariants (comparison harness, both builds)

Restated 2026-12-17 so each holds with blank percents (Flat percent 8); every statement about a typed percent with W known reads as before.

1. **NF1. Off changes nothing.** For every generated next-year input in which no person with `workState` "NY" on the returns has `nyFlat.on` exactly `true`, the result is byte-identical to the result of the same input with every `nyFlat` key removed. So a household without the option, or with the switch on "New York's tables and Form IT-2104", sees no change in any output, the plan included.
2. **NF2. Covered, within one step.** For `ny` with a flat person and status not `NO_PLAN`: `balanceAfter` <= 0. `INCREASE`: -`tolerance` <= `balanceAfter` <= 0. `DECREASE`: `balance` < `balanceAfter` <= 0, and -`balanceAfter` <= `tolerance` when every flat person has k_i >= 1. `BALANCED`: `balanceAfter` = 0. `OVER_WITHHELD` `UNDER_A_STEP`: `balanceAfter` = `balance` < 0 when no flat person of the return has a blank percent; otherwise `balanceAfter` <= `balance` <= 0, and -`balanceAfter` <= `tolerance` when every flat person of the return has a blank percent and k_i >= 1 (22.5.3 bounds). k_i >= 1 exactly when `target` > 0 (22.5.3 step 4).
3. **NF3. Smallest percent.** For every flat person with `percentWrite` not null: `takenOutAfter` >= `target`, and, when `percentWrite` >= `step`, F(`percentWrite` - `step`) < `target`, F computed from `base`. For a blank percent, `percentWrite` is not null exactly when the status is not `NO_PLAN`.
4. **NF4. Monotone.** On generated pairs that differ in one entry: a higher next-year tax T (more pay or less deduction on the same household, with N and C_table unchanged) never gives a lower q_i, for a typed and a blank percent alike; a higher typed `percent` with the same known W never gives a lower q_i (a higher percent proves a smaller base); with W blank the pay base does not depend on the typed percent, and the whole-dollar rounding of the scaled tax can lower q_i by one step, so the check with W blank is only that q_i moves by at most one step; F is nondecreasing in q.
5. **NF5. Nothing changed, same amount.** Own base with `salary` = `priorSalary` and w' = w: `base` = `priorBase` and `takenOutNow` is W or W - 1 cents. Blank percent with W known and w' = w > 0: `base` = w and `takenOutNow` = W exactly.
6. **NF6. Swap and separate.** NY8 holds with `nyFlat` swapped with the rest of `nextYear`; for separate each return depends only on its own spouse.
7. **NF7. Other taxes untouched.** Every TaxNext other than `ny` of a return with a flat person is identical to the same input with the option off.
8. **NF8. Typing the given percent back** (added 2026-12-17). On a return whose flat people all have a blank percent and a blank W, with `ny` not `NO_PLAN`: set each flat person's `percent` to its `percentWrite` (as a number with `decimals` digits after the point) and `percentDecimals` to `decimals`, change nothing else, and run again. Then `ny` is not `NO_PLAN`, its `tax` is unchanged, every flat person has the same `base`, and its `balance` equals this run's `balanceAfter` exactly, so its status is never `INCREASE`. Proof: `nyFlat` enters no return value, so T and C_table are unchanged (the table part's route and checks do not read `nyFlat`); a typed percent with W blank has the pay base (22.4.3), the same B' = w', so check 4 passes as before, check 5a fails only if it failed before, check 5 needs every W known and is not reached when 5a passes on a simple table part, and q <= 1,000,000 passes check 6; N_i = F_i(q_i), so the rerun's C is C_table + sum of F_i(q_i), which is this run's C'' (22.5.3: every flat person had `percentWrite` = q_i), and its `projected` is the one `balanceAfter` was built from. What is not claimed: that the rerun gives the same `percentWrite` (with s_i <= 0 a typed q can step down by one δ when the whole-dollar rounding allows it), nor anything when W is known (the rerun then has the own base, a different B').
9. NY1 to NY9 hold as written, with NY3 reading "`EXACT` or `SIMPLE` for the table part" and NY6 excluding `ny` on a return with a flat person (no form line to write). NY10 runs on households without `nyFlat` (unchanged).

**Harness set `plan-nyflat`** (described in words, as the other plan sets): generated next-year households of every status and home with one or two New York jobs; per New York worker the option on or off; `percent` blank, 0, whole, 1 to 4 decimals, 100, and invalid (101, -1, 5 decimals, a string); `percentDecimals` blank, matching, larger, smaller than the typed decimals, and with a blank percent blank, 0 to 4 and invalid (5, 1.5, "2"); `priorWithheld` blank, 0, small, large; the household `priorWithheld.ny` blank, below and above the flat people's W; with a blank percent both W known (the own box, and the household total through 22.4.1 rule 2) and W unknown (two New York jobs on a joint return, a New York home with a spouse working in New Jersey), `priorSalary` blank and 0; one typed and one blank percent on one joint return; pay unchanged, raised, cut, and next year's pay 0; pre-tax amounts unchanged and changed; table people with complete forms (exact table part), without forms with pay unchanged (simple table part, so check 5a and check 5 both occur), and with pay changed. Both builds compute `nextYearPlan`; the harness compares every key, `flat` (with `nowKnown`) and `flatBlockedBy` included, and checks NF1 to NF8 in both builds (NF1 by running each household again with the option removed and with `on` false; NF8 by the rerun it describes).

Page tests (NP5, NP6): the input the page builds carries `nyFlat` only while the switch is on "A fixed percent of pay", with `percent` and `priorWithheld` only when their boxes hold a value, `percentDecimals` from the typed text (left out with an empty percent box), and `priorPreTax` from X; switching back to "New York's tables and Form IT-2104" gives X' byte-identical to before the switch was moved.

### 22.8 Page

| # | Rule |
|---|---|
| P1 | (Partly superseded by 20.8.11, OS19.) **The switch** (rewritten 2026-12-17, owner ruling, Flat percent 8; replaces the closed "Less common" fold and its check box, which are gone). For each person in `w4People` with `workState` "NY", in that person's part of "Your forms" (20.8.2 S6), in plain view (in no fold of its own), directly above that person's Form IT-2104: a two-answer choice with the label "New York State tax is taken out of <your / your spouse's> pay by:" ("your" for "You", "your spouse's" for "Spouse") and the answers "New York's tables and Form IT-2104" and "A fixed percent of pay", laid out like the other-state question (S8) and as wide on a phone. The first answer is selected whenever nothing saved says otherwise; the page never moves the switch by itself (not on a press of "Work it out for me", not from any entry). Hint under it: "Most payrolls use New York's tables. Pick a fixed percent only if your payroll takes a percent of pay that you set." `nyFlat.on` is `true` exactly while the second answer is selected (22.2). "Your forms" opens by itself when saved data or a file loads with the second answer for some person (as S6's rule for moved pay); the page never closes it |
| P2 | (Superseded by 20.8.11, OS19.) **Its boxes**, shown under the switch while "A fixed percent of pay" is selected, both optional: "Percent taken out in <Y> (optional)" (placeholder "for example 5.5"; hint "Not needed. Type the percent your payroll used for New York State tax in <Y>, with the same decimals, for a closer result."). And, only when 22.4.1 rule 2 cannot apply: "New York State tax taken out of <your / your spouse's> pay in <Y> (optional)" (hint "Not needed in most cases. Your own pay only, from your last <Y> pay stub or your W-2; it makes the result closer."). An empty box is never a problem and never opens anything. A box that is not a number gets the usual check text |
| P3 | (Superseded by 20.8.11, OS19.) **What the switch does**, one line under the boxes while the second answer is selected: "The page works out the percent to set for <Y + 1> so your New York State tax comes out about even. New York City and Yonkers tax still follow Form IT-2104." (the second sentence only at a NYC or Yonkers home) |
| P4 | (Superseded by 20.8.12, Advanced removed.) **What the page does not claim** (Flat percent 5), in "More" under "Notes on this plan", whenever a flat person exists: "New York's own way to take out New York State tax is its tables with Form IT-2104; an employer needs the Tax Department's permission to use another method. The percent is what your payroll offers. The page only works out the percent that covers your tax; it does not say whether your employer may use it." Backed: F1 part P, F5 (`research/40` sections 2 and 5) |
| P5 | (Place superseded by 20.8.11 OS7; value rule stays.) **Short list** (20.8.8 S30), both forms modes, per flat person with FieldNext `line` `NY_FLAT_PERCENT`, as its own group before that person's Form IT-2104: group name "Your payroll (New York State tax)"; field "Percent of pay for <Y + 1>"; value, bold, "<q>%" then, only when `percentNow` is not null, " (now <p>%)". With a blank percent the value is "<q>%" alone (for example "5.6%"): there is no "now" to show. <q> and <p> written with exactly d decimals ("5.70%", not "5.7%", when d = 2; a blank percent has d = 1). In "current" mode S10's list gets the same entry; the person's "Nothing to change." shows only when no entry exists |
| P6 | **The table** (S28) and **big answer** (S27): unchanged, except the last sentence of S27 as P13 says. The New York State row reads `tax`, "Taken out of pay" = S - `balanceAfter` - `directPayment` (the percent's amount after the change, F(q) rounded with the table part), and "In <Y + 2>" = `balanceAfter`, exactly like other rows. With a blank percent this holds in every status, `OVER_WITHHELD` and `BALANCED` included: `balanceAfter` is always T minus the projection of exactly the listed percents (22.5.3, C''), so the column is still that projection |
| P7 | (Superseded by 20.8.12, Advanced removed.) (Its last sentence, "type it under "Your forms" to see this.", is dropped: the box is gone, 20.8.11 OS13.) **If nothing changed** (S29): it reads `balance`, which keeps this year's percent, when every `flat` object of every `ny` has `nowKnown` true (unchanged). Changed 2026-12-17: when some `flat` object has `nowKnown` false, S29's line is not shown (its sums would count that person's percent as taking out nothing) and in its place, in the same spot and style, the page shows: "What changing nothing would give is not shown. The page does not know the percent <your / your spouse's> payroll takes out now for New York State tax; type it under "Your forms" to see this." (two such people: "... the percent your payrolls take out now ..."). Typing the percent always makes `nowKnown` true (22.4.4). In "new" mode S29 is not shown anyway |
| P8 | (`FLAT_WITHHELD_NEEDED` text replaced by 20.8.11 OS13; `FLAT_ENTRY_INVALID`, own-base `FLAT_BASE_UNKNOWN` and `FLAT_WITHHELD_ABOVE_TOTAL` cannot occur from the page, OS13.) **Fill-in list** (S12, and R10 in "new" mode), when `ny` is `NO_PLAN` with `flatBlockedBy` not null, one line, <person> named by `flatBlockedSpouse` ("you" / "your spouse"; "your" / "your spouse's"). The lines for the retired codes `FLAT_PERCENT_MISSING` and `FLAT_WITHHELD_MISSING` are removed (2026-12-17): no build gives them. `FLAT_ENTRY_INVALID` "New York State: check the percent for <person>; enter a number from 0 to 100 with at most 4 decimals, or leave it empty."; `FLAT_WITHHELD_NEEDED` (joint only, 22.5.1 check 5a) "New York State: enter the New York State tax taken out of <person's> pay in <Y> under "Your forms", or copy <the other person's> Form IT-2104 there. The tax already taken out is one total for both of you, so the page cannot tell how much was <person's>." (<the other person's> is "your spouse's" or "your", the table person of the return); `FLAT_BASE_UNKNOWN`, own base (the `flat` object has `percentNow` and `priorWithheld` not null) "New York State: the percent and the tax you entered for <person> in <Y> do not show what pay the percent applies to. Check both, or empty the percent box."; pay base (any other `flat` object) "New York State: <person's> <Y + 1> pay after amounts taken out before tax is $0, so there is no pay for a percent to apply to."; `FLAT_WITHHELD_ABOVE_TOTAL` "New York State: the tax you entered for your payroll's percent is more than the total under "Tax already taken out". Check both."; `FLAT_ABOVE_ALL_PAY` "New York State: the percent needed for <person> would be above 100. Check this year's percent and the tax taken out." |
| P9 | (Superseded by 20.8.12, Advanced removed.) (Own-base lines cannot occur from the page since 20.8.11 OS13.) **Notes on this plan** (S32), per flat person with `ny` not `NO_PLAN`. Own base (`priorBase` not null): "New York State for <you / your spouse>: <p>% took out $<W / 100> in <Y>, so your payroll applies it to about $<priorBase / 100> of pay. For <Y + 1> that is about $<base / 100>." Pay base (added 2026-12-17): "New York State for <you / your spouse>: your <Y + 1> pay after 401(k) and other amounts taken out before tax is about $<base / 100>." then, with a typed percent, "<p>% of it takes out about $<takenOutNow / 100>."; with a blank percent and `nowKnown` true, "In <Y> your payroll took out $<W / 100>; the same percent takes out about $<takenOutNow / 100> of it." Then, in every case, when `percentWrite` is not null, "<q>% of it takes out about $<takenOutAfter / 100>." (amounts in whole dollars, rounded half up). When `baseGap` > 0: "The page does not know if your payroll applies the percent to all of your pay or to pay after 401(k) and other amounts taken out before tax. It uses the smaller, so you may get up to about $<ceil(q x baseGap / 100,000,000)> more back." (q = `percentWrite`, or `percentNow` when null). Once, whenever a flat person on the own base exists: "This assumes your payroll used the same percent for all of <Y>; if it changed during the year, the pay it applies to is off by the same share." For a typed percent, when d < 4 and -`balanceAfter` > 0 for `ny`: "The percent is rounded up to <d> <decimal / decimals> so no tax is left to pay. If your payroll takes more decimals, type this year's percent with them for a closer result." (for d = 0: "rounded up to a whole percent"); for a person on the pay base P14 says it instead. `OVER_WITHHELD` `UNDER_A_STEP`: "New York State: the $<-balanceAfter> is less than one step of your percent, so it comes back when you file." (`balanceAfter` = `balance` with typed percents, so the amount reads as before; on a blank-percent return it is the refund with the listed percent) `DECREASE` with `balanceAfter` below -`tolerance`: "New York State: this lowers your percent to 0; about $<-balanceAfter> more than needed is still taken out." Then P4 |
| P10 | (Superseded by 20.8.12, Advanced removed.) **How this was figured** (S24): for a `ny` on route `FLAT` the source words read "(from your payroll's percent)"; on a table route with a flat person, "(from your forms and your payroll's percent)" or "(from the tax taken out in <Y> and your payroll's percent)" |
| P11 | (Boxes removed; the saved fields are kept and never sent, 20.8.11 OS13.) **Saved data and export** (adds to 20.8.7; unchanged in format by the switch, 2026-12-17). The switch, the percent as typed and the per-person tax box are saved per year with Y's entries and exported as `you.nextYear.nyFlat.on` (`true` for "A fixed percent of pay", written only when `true`), `.percent`, `.percentDecimals` and `.priorWithheld`, and the same under `spouse.nextYear` (`docs/export-format.md`). No field is renamed, removed or added; format stays 1; `STORAGE_VERSION` stays 3. An existing file or saved data with `on: true` loads with the switch on "A fixed percent of pay"; without it, on "New York's tables and Form IT-2104". `priorPreTax` is never saved (it is this year's entries, as `priorSalary`). Old files and old saved data have no `nyFlat`, so the switch starts on the tables and nothing changes (NF1). Switching back to the tables keeps the percent and tax in saved data and in the file, and sends nothing. An empty optional box is saved as nothing, as before |
| P12 | (Superseded by 20.8.11, OS19.) **Two-decimal hint** (owner ruling 2026-12-17). When the result shows the big answer (S27) and some flat person with `percentWrite` not null has d < 2 (a typed percent with fewer than 2 decimals, or a blank percent, d = 1), the page makes one more next-year call: the same X' with `percentDecimals` 2 for every such person (sent with an empty percent box too, 22.3). When that call's `ny` for the return has some `percentWrite` not null (for typed percents only this means `INCREASE` or `DECREASE`, as before) and its -`balanceAfter` is below the plan's, one sentence under the big answer: one such person: "If your payroll accepts two decimals, <q2>% leaves about $<b2> coming back." (<q2> that call's `percentWrite` with 2 decimals, <b2> = max(0, -`balanceAfter`) of that call's `ny`; at <b2> = 0: "... <q2>% comes out about even."); two: "If your payrolls accept two decimals, <q2a>% for you and <q2b>% for your spouse leave about $<b2> coming back." (or "... come out about even."). Otherwise no sentence. Example: case 22 typed "5" gives "If your payroll accepts two decimals, 6.12% leaves about $14 coming back." |
| P13 | (Superseded by 20.8.12, Advanced removed.) **Why it is not exactly even** (changes the last case of S27's sentence). Where S27 would say "this is as close to even as whole dollars per paycheck allow.", the page looks at each tax with `balanceAfter` below 0. A percent refund: the `ny` of a return with a flat person (some FieldNext with `flat`); every change on it goes to the percent (22.5.2), so what is left is the percent's rounding step (status `OVER_WITHHELD` reason `UNDER_A_STEP`, or an `INCREASE` or `DECREASE` within one step). A whole-dollar refund: any other tax. Only percent refunds: "this is as close to even as the percent's decimals allow."; both kinds: "this is as close to even as whole dollars per paycheck and the percent's decimals allow."; only whole-dollar refunds: unchanged. With the option off nowhere there is no percent refund, so every existing case reads as before (NF1) |
| P14 | (Superseded by 20.8.12, Advanced removed.) (The sentences that send the person to type this year's percent or tax under "Your forms" are dropped: the boxes are gone, 20.8.11 OS13; d is 2.) **What the page assumes without this year's figures** (added 2026-12-17, Flat percent 8), in "More" under "Notes on this plan", per flat person on the pay base with `ny` not `NO_PLAN`, after that person's P9 lines. Blank percent: "New York State for <you / your spouse>: without this year's percent, the page assumes your payroll applies the percent to your pay after 401(k) and other amounts taken out before tax, as New York's tables do. It rounds the percent up to <d> <decimal / decimals> so no tax is left to pay. Typing this year's percent under "Your forms" makes the result closer." (d = 1: "one decimal"; d = 2 only in the hint call, which shows no notes). Typed percent with W blank: "New York State for <you / your spouse>: without the New York State tax taken out of your pay in <Y>, the page assumes your payroll applies the percent to your pay after 401(k) and other amounts taken out before tax, as New York's tables do. Typing that amount under "Your forms" makes the result closer." (that last sentence when the box is shown, 22.4.1 rule 2 cannot apply; otherwise it reads "Entering your New York State tax under "Tax already taken out" makes the result closer."). P4 stays as it is and follows |

### 22.9 "Work it out for me" (changes 21.3, 21.3.3, 21.4, 21.6)

| # | Rule |
|---|---|
| B11 | **Form IT-2104 of a flat person.** The percent replaces the table and the form's allowances for New York State tax, so the button writes no New York State entry for that person: line 1 and line 3 are emptied, except at a Yonkers home, where line 1 gets 0 (the Yonkers amount is still figured from the State table, 19.7) and line 5 is worked out as before. The status box: at a NYC or Yonkers home written by 21.3 as before (the city and Yonkers tables need it); at a NJ or NY home emptied. Line 2 and line 4 (NYC home) as 21.3 and 21.3.3. The IT-2104.1 boxes as 21.3 (100; no number moves, 21.3) |
| B12 | **No State allowance search for a flat person** (21.3.3). Step 15 picks the line 1 carrier among the table people with `workState` "NY" only; with none, n1_r is not searched (every flat person's line 1 is as B11 says). Step 18 (line 2, NYC home) keeps its carrier rule over every person with `workState` "NY", flat or not: the city tax keeps its tables. With a table carrier on a return that also has a flat person, step 17 runs as written with "on route `EXACT`" read as the table part's route (22.5.1), and ny_r(a) is that call's `ny` `balance`, which counts the flat person at this year's percent (22.5.2). So the table carrier claims the most allowances that leave no State tax to pay with the percent unchanged, and the plan then works out the new percent against those allowances (a refund it cannot remove shows as `DECREASE` or `UNDER_A_STEP`) |
| B13 | **The list in "new" mode** (R4, R5, S30): for a flat person at a NJ or NY home, in place of the Form IT-2104 entries, one sentence: "Form IT-2104: no New York State entries. Your payroll's percent replaces the tables and the form's allowances for New York State tax." At a NYC or Yonkers home the same sentence ends "...for New York State tax; the lines below are for New York City tax." (or "Yonkers tax"), followed by the entries B11 writes. P5's entry comes first |
| B14 | **R1** reads route `FLAT` like `EXACT`. B2 and B3 are unchanged: a flat person's `ny` FieldNext has `write` null, so no box is written for it and the repeat loop does not count it |
| B15 | NY10 is checked on households without `nyFlat` (22.7 item 9) |

**With a blank percent** (checked 2026-12-17, Flat percent 8): B11 to B15 hold unchanged in substance. B11, B13 and B14 read only whether the switch is on "A fixed percent of pay", never the percent. The button never moves the switch and never fills the two optional boxes. In B12, ny_r(a) is that call's `ny` `balance`, which counts each flat person at N_i (22.4.4): this year's percent, or this year's tax scaled to next year's pay. When `nowKnown` is false, N_i = 0, so the table carrier claims the most allowances with which the table job alone leaves no State tax to pay, and the percent then covers whatever is left: 0% when nothing is left (k_i = 0, G_i <= 0, 22.5.3 step 4), with `balanceAfter` <= 0 as always. Typing this year's percent puts it back to "with the percent unchanged". Check 5a needs the table part on the simple route; in "new" mode R1 already stops the result whenever a tax is off the exact route (for example Question 2 blank, B6), so 5a changes nothing there. B2 and B3 still write nothing for a flat person (`write` null).

### 22.10 Open points

1. Whether a given employer has the Tax Department's permission for its percent method (`research/40` section 6 item 1). The page does not judge it (P4).
2. The pay the payroll applies the percent to: derived from the person's entries; the smaller of two readings for next year (22.4.2, `baseGap` stated).
3. The Yonkers resident amount under such a payroll: kept on the State table (22.1); F1 allows 16.75% "of the New York State withholding amount", which for this payroll might be the percent amount. A Yonkers resident with the option may see Yonkers tax differ by the gap between the two.
4. A percent changed during Y: the derived base is off by the same share (P9 note).
5. Without this year's percent (or without this year's tax for a typed percent), the pay the payroll applies the percent to is assumed to be pay after the amounts taken out before tax, as New York's tables use (22.4.3, Flat percent 8). A payroll that applies it to gross pay takes out more, which comes back; one that applies it to a smaller amount than New York's tables take out less, which can leave tax to pay (case 25 against case 19: the same entries with 5.5% typed prove a base of $198,000 and give 5.7%, the blank percent assumes $200,000 and gives 5.6%). P14 tells the person that typing this year's percent makes the result closer.

### 22.11 Worked cases (numbered after 20.11's)

All 2027 (Y = 2026), invented round figures. T is `ny_tax` of the next-year call (16.7.1), read from `src/engine.js` (2026-12-17) for the household as stated; everything after T is worked by hand from 22.4 and 22.5 in exact integers. Cents unless "$".

**Case 19: one New York job, pay unchanged.** Single, NJ home, New York job, `salary` and `priorSalary` 200,000, no amounts before tax (A0 = 0). Option on, `percent` 5.5 (p = 55,000, d = 1, δ = 1,000). "Tax already taken out" New York 10,890, so W = 1,089,000 by 22.4.1 rule 2. T = 11,136. B_pay = B_wage = floor(1,089,000 x 1,000,000 / 55,000) = 19,800,000 = `priorBase` = B'. F(p) = 1,089,000; `projected` 10,890; `balance` 246. G = 1,089,000 + 24,600 = 1,113,600. k = ceil(2,227,199,000,000 / 39,600,000,000) = 57, q = 57,000 (5.7%). F(q) = 1,128,600; F(56,000) = 1,108,800 < G. `balanceAfter` = 11,136 - 11,286 = -150; `tolerance` = ceil(19,800 / 100) = 198. Status `INCREASE`, route `FLAT`. Page: short list "Your payroll (New York State tax) · Percent of pay for 2027: **5.7%** (now 5.5%)"; table row New York State: tax $11,136, taken out of pay $11,286, in 2028 "$150 back"; the New York State part of S29's headline is the `balance` of 246 owed. P9: "New York State for you: 5.5% took out $10,890 in 2026, so your payroll applies it to about $198,000 of pay. For 2027 that is about $198,000. 5.7% of it takes out about $11,286." and the rounding note "The percent is rounded up to 1 decimal so no tax is left to pay. ..."

**Case 20: a raise.** Case 19 with `salary` 220,000. T = 12,296. B_pay = B_wage = floor(1,089,000 x 1,000,000 x 22,000,000 / (55,000 x 20,000,000)) = 21,780,000. F(p) = 1,197,900; `projected` 11,979; `balance` 317; G = 1,229,600; k = 57, q = 5.7%; F(q) = 1,241,460 (F(5.6%) = 1,219,680 < G). `balanceAfter` = 12,296 - 12,415 = -119; `tolerance` 218. `INCREASE`.

**Case 21: two decimals, and the two readings differ.** Single, NJ home, New York job; this year `salary` 200,000 with `k401` 10,000 (A0 = 1,000,000, w = 19,000,000); next year `salary` 210,000, `k401` 10,000 (w' = 20,000,000). `percent` 5.25 (p = 52,500, d = 2, δ = 100); W = 997,500. T = 11,136. B_pay = floor(997,500 x 10^6 x 21,000,000 / (52,500 x 20,000,000)) = 19,950,000; B_wage = floor(997,500 x 10^6 x 20,000,000 / (52,500 x 19,000,000)) = 20,000,000; B' = 19,950,000, `baseGap` 50,000. F(p) = 1,047,375; `projected` 10,474; `balance` 662; G = 1,113,575; k = ceil(2,227,149,000,000 / 3,990,000,000) = 559, q = 55,900 (5.59%). F(q) = 1,115,205; F(5.58%) = 1,113,210 < G. `balanceAfter` = 11,136 - 11,152 = -16; `tolerance` = ceil(1,995 / 100) = 20. Value shown "5.59% (now 5.25%)". P9 gap note: ceil(55,900 x 50,000 / 100,000,000) = 28: "... so you may get up to about $28 more back."

**Case 22: a joint couple, one New York job on the percent, one on the tables.** Joint, NJ home. Spouse 1 New York job 150,000, option on, `percent` 5 (p = 50,000, d = 0, δ = 10,000), own `priorWithheld` 7,200 (W = 720,000; rule 2 cannot apply: both have `ny` required). Spouse 2 New York job 100,000, paychecks 26, IT-2104 "married", line 1 0, `nyPercent` blank; W-4 "joint". Pay unchanged. T = 13,569. Table part on `EXACT`: Spouse 2's `nysPaycheck(2027, 384,615, 26, "married", 0, 0, 10,000).total` = 18,346 (from `src/engine.js`), so C_table = 476,996. Spouse 1: B' = 14,400,000; F(p) = 720,000. C = 1,196,996; `projected` 11,970; `balance` 1,599. E = Spouse 1 only, s = 1,599; G = 879,900; k = ceil(1,759,799,000,000 / 288,000,000,000) = 7, q = 70,000 (7%). F(q) = 1,008,000; F(6%) = 864,000 < G. C' = 1,484,996; `balanceAfter` = 13,569 - 14,850 = -1,281; `tolerance` = ceil(144,000 / 100) = 1,440. `INCREASE`, route `EXACT`; Spouse 2's line 3 stays as it is. The same couple with the percent typed "5.00" (d = 2, δ = 100): k = 612, q = 6.12%, F(q) = 881,280 (F(6.11%) = 879,840 < G), `balanceAfter` = 13,569 - 13,583 = -14, `tolerance` 15. This is why the rounding note of P9 tells the person to type the decimals the payroll takes.

**Case 23: this year's tax for that person is missing** (rewritten 2026-12-17, Flat percent 8; before, both households below were `NO_PLAN` with the retired `FLAT_WITHHELD_MISSING`). Case 22 without Spouse 1's own `priorWithheld` (household New York total 12,000 entered). Rule 2 does not apply (Spouse 2 also has `ny` required), so W is blank and Spouse 1 has the pay base: B' = w' = 15,000,000 (no amounts before tax), `nowKnown` true, N = F(50,000) = floor((2 x 50,000 x 15,000,000 + 1,000,000) / 2,000,000) = 750,000. Table part `EXACT`, C_table = 476,996 (case 22). C = 1,226,996; `projected` = floor(1,227,046 / 100) = 12,270; `balance` = 13,569 - 12,270 = 1,299. s = 1,299; G = 750,000 + 129,900 = 879,900; k = ceil(1,759,799,000,000 / (2 x 10,000 x 15,000,000) = 300,000,000,000) = 6, q = 60,000 (6%). F(q) = 900,000; F(5%) = 750,000 < G. C'' = 1,376,996; `balanceAfter` = 13,569 - 13,770 = -201; `tolerance` = ceil(150,000 / 100) = 1,500. `INCREASE`, route `EXACT`, every blocked-by key null. `flat`: `percentNow` 50,000, `decimals` 0, `step` 10,000, `priorWithheld` null, `priorBase` null, `base` 15,000,000, `baseGap` 0, `nowKnown` true, `takenOutNow` 750,000, `target` 879,900, `percentWrite` 60,000, `takenOutAfter` 900,000. Short list "6% (now 5%)"; P14's typed-percent note with "Typing that amount under "Your forms" makes the result closer." Single (case 19) with "Tax already taken out" New York blank: W blank, B' = 20,000,000, N = F(55,000) = 1,100,000, `projected` 11,000, `balance` 136, G = 1,113,600, k = ceil(2,227,199,000,000 / 40,000,000,000) = 56, q = 56,000 (5.6%), F(q) = 1,120,000 (F(5.5%) = 1,100,000 < G), `balanceAfter` = 11,136 - 11,200 = -64, `tolerance` 200, `INCREASE`, route `FLAT`; the P14 note ends "Entering your New York State tax under "Tax already taken out" makes the result closer."

**Case 24: too high a percent, lowered.** Case 19 with `percent` 7 (d = 0, δ = 10,000) and New York taken out 13,860 (W = 1,386,000). B' = 19,800,000; F(p) = 1,386,000; `projected` 13,860; `balance` = 11,136 - 13,860 = -2,724. s = -2,724; G = 1,113,600; k = ceil(2,227,199,000,000 / 396,000,000,000) = 6, q = 60,000 (6%). F(q) = 1,188,000; F(5%) = 990,000 < G. `balanceAfter` = 11,136 - 11,880 = -744 > -2,724: `DECREASE`; `tolerance` 1,980. Value "6% (now 7%)"; rounding note shown (d = 0: "rounded up to a whole percent").

#### 22.11.1 Worked cases with a blank percent (added 2026-12-17, Flat percent 8)

Same conventions. T values are the ones cases 19 to 22 read from the engine for the same next-year households (single NJ home, New York job: 11,136 for `salary` 200,000 with no amounts before tax and for `salary` 210,000 with `k401` 10,000, both 200,000 of wages; joint NJ home, New York jobs 150,000 and 100,000: 13,569), and Spouse 2's table amount 18,346 a paycheck is case 22's; `nyFlat` moves no return value, so T does not depend on it. Every flat person below has `on` true and no `percent` (blank percent, d = 1, δ = 1,000) unless stated. Each number was worked twice: by the formulas of 22.4 and 22.5, and by a separate count (the smallest q found by stepping 0.1% at a time with exact fractions, the split as D x w_small / W rounded half up). Unless stated, every TaxNext has `reason` "NONE", `exactBlockedBy`, `exactBlockedSpouse`, `simpleBlockedBy`, `flatBlockedBy`, `flatBlockedSpouse` null, `readingGap` 0, `directPayment` 0, `dueDate` null, and every flat person's FieldNext has `add` 0, `current` and `write` null. F(q) = floor((2 x q x B' + 1,000,000) / 2,000,000).

**Case 25: blank percent, this year's tax known, pay unchanged.** Case 19 with no `percent`: single, NJ home, New York job, `salary` and `priorSalary` 200,000, no amounts before tax (`priorPreTax` 0), `paychecks` blank, "Tax already taken out" New York 10,890 (W = 1,089,000 by 22.4.1 rule 2). T = 11,136. Pay base: w = w' = 20,000,000 = B'. N = floor(1,089,000 x 20,000,000 / 20,000,000) = 1,089,000 (`nowKnown` true). C = 1,089,000; `projected` = floor(1,089,050 / 100) = 10,890; `balance` = 246. s = 246; G = 1,089,000 + 24,600 = 1,113,600; k = ceil(2,227,199,000,000 / (2 x 1,000 x 20,000,000) = 40,000,000,000) = ceil(55.68) = 56; q = 56,000 (5.6%). F(q) = 1,120,000; F(55,000) = 1,100,000 < G. Step 6a: `INCREASE`; C'' = 1,120,000, `balanceAfter` = 11,136 - 11,200 = -64. `tolerance` = ceil(ceil(1,000 x 20,000,000 / 1,000,000) / 100) = ceil(20,000 / 100) = 200.
TaxNext `ny`: `status` `INCREASE`, `route` `FLAT`, `tax` 11,136, `projected` 10,890, `balance` 246, `balanceAfter` -64, `tolerance` 200; `people` [spouse 0: `line` `NY_FLAT_PERCENT`, `share` 246, `paychecks` 0]. `flat`: `percentNow` null, `decimals` 1, `step` 1,000, `priorWithheld` 1,089,000, `priorBase` null, `base` 20,000,000, `baseGap` 0, `nowKnown` true, `takenOutNow` 1,089,000, `target` 1,113,600, `percentWrite` 56,000, `takenOutAfter` 1,120,000.
Page: short list "Percent of pay for 2027: **5.6%**" (no "now"); S29 as before (the New York State part is 246 owed); P9 "New York State for you: your 2027 pay after 401(k) and other amounts taken out before tax is about $200,000. In 2026 your payroll took out $10,890; the same percent takes out about $10,890 of it. 5.6% of it takes out about $11,200."; P14's blank-percent note ("one decimal"). Against case 19: typing 5.5 proves a base of $198,000 and gives 5.7% (22.10 item 5).

**Case 26: blank percent, a raise, and less taken out before tax.** Single, NJ home, New York job. This year `salary` 200,000, `k401` 15,000 (`priorPreTax` 15,000, A0 = 1,500,000), "Tax already taken out" New York 10,890 (W = 1,089,000). Next year `salary` 210,000, `k401` 10,000. T = 11,136. w = 20,000,000 - 1,500,000 = 18,500,000; w' = 21,000,000 - 1,000,000 = 20,000,000 = B'. N = floor(1,089,000 x 20,000,000 / 18,500,000) = floor(1,177,297.29...) = 1,177,297 (`nowKnown` true). `projected` = floor(1,177,347 / 100) = 11,773; `balance` = 11,136 - 11,773 = -637. s = -637; G = 1,177,297 - 63,700 = 1,113,597; k = ceil(2,227,193,000,000 / 40,000,000,000) = ceil(55.68) = 56; q = 56,000. F(q) = 1,120,000; F(55,000) = 1,100,000 < G. a_q = 11,136 - 11,200 = -64 > -637: step 6b, `DECREASE`, `balanceAfter` -64; `tolerance` 200.
TaxNext `ny`: `status` `DECREASE`, `route` `FLAT`, `tax` 11,136, `projected` 11,773, `balance` -637, `balanceAfter` -64, `tolerance` 200; `people` [spouse 0: `line` `NY_FLAT_PERCENT`, `share` -637, `paychecks` 0]. `flat`: `percentNow` null, `decimals` 1, `step` 1,000, `priorWithheld` 1,089,000, `priorBase` null, `base` 20,000,000, `baseGap` 0, `nowKnown` true, `takenOutNow` 1,177,297, `target` 1,113,597, `percentWrite` 56,000, `takenOutAfter` 1,120,000. Page: "**5.6%**"; S29 says about $637 back for New York State.

**Case 27: blank percents, this year's tax unknown (joint, two New York jobs, both on a percent).** Joint, NJ home. Spouse 1 New York job, `salary` and `priorSalary` 150,000, `paychecks` 26; Spouse 2 New York job, `salary` and `priorSalary` 100,000, `paychecks` 26; no amounts before tax; household "Tax already taken out" New York 12,000; both switches on "A fixed percent of pay", both optional boxes empty. Rule 2 cannot apply (two people with `ny` required), so both W are blank: N_1 = N_2 = 0, `nowKnown` false for both. No table person: route `FLAT` (the household 12,000 is not read). B'_1 = 15,000,000, B'_2 = 10,000,000. T = 13,569. C = 0; `projected` 0; `balance` 13,569. Split (16.7.4, weights 15,000,000 and 10,000,000, Spouse 2 the smaller): d_2 = floor((2 x 13,569 x 10,000,000 + 25,000,000) / 50,000,000) = floor(271,405,000,000 / 50,000,000) = 5,428; d_1 = 8,141. G_1 = 814,100; k_1 = ceil(1,628,199,000,000 / 30,000,000,000) = ceil(54.27) = 55; q_1 = 55,000; F = 825,000 (F(5.4%) = 810,000 < G_1). G_2 = 542,800; k_2 = ceil(1,085,599,000,000 / 20,000,000,000) = ceil(54.28) = 55; q_2 = 55,000; F = 550,000 (F(5.4%) = 540,000 < G_2). Step 6a `INCREASE`; C'' = 1,375,000, `balanceAfter` = 13,569 - 13,750 = -181. `tolerance` = ceil((15,000 + 10,000) / 100) = 250.
TaxNext `ny`: `status` `INCREASE`, `route` `FLAT`, `tax` 13,569, `projected` 0, `balance` 13,569, `balanceAfter` -181, `tolerance` 250; `people` [spouse 0: `line` `NY_FLAT_PERCENT`, `share` 8,141, `paychecks` 26; spouse 1: `line` `NY_FLAT_PERCENT`, `share` 5,428, `paychecks` 26]. `flat` (spouse 0): `percentNow` null, `decimals` 1, `step` 1,000, `priorWithheld` null, `priorBase` null, `base` 15,000,000, `baseGap` 0, `nowKnown` false, `takenOutNow` null, `target` 814,100, `percentWrite` 55,000, `takenOutAfter` 825,000. `flat` (spouse 1): the same with `base` 10,000,000, `target` 542,800, `takenOutAfter` 550,000.
Page: "**5.5%**" for each; the big answer counts -181 for New York State; S29 is replaced by P7's line "... the percent your payrolls take out now ..."; no "(now ...)".

**Case 28: one typed, one blank (joint, both on a percent).** Case 27 with Spouse 1 `percent` 5 and own `priorWithheld` 7,200 (as case 22: own base, p = 50,000, d = 0, δ = 10,000, W = 720,000, B' = 14,400,000, N_1 = F(50,000) = 720,000); Spouse 2 blank, W blank (N_2 = 0, `nowKnown` false, B'_2 = 10,000,000). C = 720,000; `projected` 7,200; `balance` = 13,569 - 7,200 = 6,369. Split: d_2 = floor((2 x 6,369 x 10,000,000 + 25,000,000) / 50,000,000) = floor(127,405,000,000 / 50,000,000) = 2,548; d_1 = 3,821. G_1 = 720,000 + 382,100 = 1,102,100; k_1 = ceil(2,204,199,000,000 / (2 x 10,000 x 14,400,000) = 288,000,000,000) = ceil(7.65) = 8; q_1 = 80,000 (8%); F = 1,152,000 (F(7%) = 1,008,000 < G_1). G_2 = 254,800; k_2 = ceil(509,599,000,000 / 20,000,000,000) = ceil(25.48) = 26; q_2 = 26,000 (2.6%); F = 260,000 (F(2.5%) = 250,000 < G_2). Step 6a `INCREASE`; C'' = 1,412,000; `balanceAfter` = 13,569 - 14,120 = -551. `tolerance` = ceil((144,000 + 10,000) / 100) = 1,540.
TaxNext `ny`: `status` `INCREASE`, `route` `FLAT`, `tax` 13,569, `projected` 7,200, `balance` 6,369, `balanceAfter` -551, `tolerance` 1,540; `people` [spouse 0: `line` `NY_FLAT_PERCENT`, `share` 3,821, `paychecks` 26; spouse 1: `line` `NY_FLAT_PERCENT`, `share` 2,548, `paychecks` 26]. `flat` (spouse 0): `percentNow` 50,000, `decimals` 0, `step` 10,000, `priorWithheld` 720,000, `priorBase` 14,400,000, `base` 14,400,000, `baseGap` 0, `nowKnown` true, `takenOutNow` 720,000, `target` 1,102,100, `percentWrite` 80,000, `takenOutAfter` 1,152,000. `flat` (spouse 1): `percentNow` null, `decimals` 1, `step` 1,000, `priorWithheld` null, `priorBase` null, `base` 10,000,000, `baseGap` 0, `nowKnown` false, `takenOutNow` null, `target` 254,800, `percentWrite` 26,000, `takenOutAfter` 260,000.
Page: "8% (now 5%)" for you, "2.6%" for your spouse; S29 replaced by P7's line naming "your spouse's payroll". The low 2.6% is the split by pay of what this year's 5% does not cover; the split is the existing rule (16.7.4), and the person may move it with "who takes the extra" (S13).

**Case 29: a blank percent next to a table job on the exact route.** Case 22 with Spouse 1's `percent` and own `priorWithheld` empty: joint, NJ home; Spouse 1 New York job 150,000 unchanged, `paychecks` blank, switch on "A fixed percent of pay"; Spouse 2 New York job 100,000 unchanged, `paychecks` 26, IT-2104 "married", line 1 0, W-4 "joint"; household New York 12,000. Spouse 1: W blank (rule 2 cannot apply), B' = 15,000,000, N = 0, `nowKnown` false. Table part `EXACT` (Spouse 2 passes every check), C_table = 18,346 x 26 = 476,996; the simple route is also available (both pay unchanged, household amount entered), so `simpleBlockedBy` null. T = 13,569. C = 476,996; `projected` = floor(477,046 / 100) = 4,770; `balance` = 8,799. E = Spouse 1 only, s = 8,799; G = 879,900; k = ceil(1,759,799,000,000 / 30,000,000,000) = ceil(58.66) = 59; q = 59,000 (5.9%); F = 885,000 (F(5.8%) = 870,000 < G). Step 6a `INCREASE`; C'' = 476,996 + 885,000 = 1,361,996; `balanceAfter` = 13,569 - 13,620 = -51. `tolerance` = ceil(15,000 / 100) = 150.
TaxNext `ny`: `status` `INCREASE`, `route` `EXACT`, `tax` 13,569, `projected` 4,770, `balance` 8,799, `balanceAfter` -51, `tolerance` 150, `readingGap` 0 (Spouse 2 "married", one reading); `people` [spouse 0: `line` `NY_FLAT_PERCENT`, `share` 8,799, `paychecks` 0; spouse 1: `line` "NONE", `share` 0, `paychecks` 26, `add` 0, `current` null, `write` null, no `flat`]. `flat` (spouse 0): `percentNow` null, `decimals` 1, `step` 1,000, `priorWithheld` null, `priorBase` null, `base` 15,000,000, `baseGap` 0, `nowKnown` false, `takenOutNow` null, `target` 879,900, `percentWrite` 59,000, `takenOutAfter` 885,000.
Two variants. (a) Spouse 1 types own `priorWithheld` 7,200 (W = 720,000, still blank percent): N = floor(720,000 x 15,000,000 / 15,000,000) = 720,000, `nowKnown` true; C = 1,196,996, `projected` 11,970, `balance` 1,599, G = 879,900, the same q = 59,000, `balanceAfter` -51, `INCREASE`; S29 now shows. (b) Spouse 2 without Form IT-2104 (table part: `exactBlockedBy` `FORMS_MISSING`, `exactBlockedSpouse` 1; simple available, `simpleBlockedBy` null, so the table part is `SIMPLE`): check 5a, `status` `NO_PLAN`, `route` `NONE`, `flatBlockedBy` `FLAT_WITHHELD_NEEDED`, `flatBlockedSpouse` 0, `projected`, `balance`, `balanceAfter` null, every `share` 0; fill-in line "New York State: enter the New York State tax taken out of your pay in 2026 under "Your forms", or copy your spouse's Form IT-2104 there. The tax already taken out is one total for both of you, so the page cannot tell how much was yours." With (a)'s 7,200 entered as well: C_table = 1,200,000 - 720,000 = 480,000, N = 720,000, `projected` 12,000, `balance` 1,569, G = 876,900, k = ceil(1,753,799,000,000 / 30,000,000,000) = 59, q = 5.9%, `balanceAfter` = 13,569 - floor((480,000 + 885,000 + 50) / 100) = 13,569 - 13,650 = -81, `INCREASE`, route `SIMPLE`.

**Case 30: a refund under one step, and `balance` 0.** Case 26 with this year's `k401` 5,000 (`priorPreTax` 5,000, A0 = 500,000, w = 19,500,000); everything else as case 26 (W = 1,089,000, B' = w' = 20,000,000, T = 11,136). N = floor(1,089,000 x 20,000,000 / 19,500,000) = floor(1,116,923.07...) = 1,116,923 (`nowKnown` true). `projected` = floor(1,116,973 / 100) = 11,169; `balance` = -33. G = 1,116,923 - 3,300 = 1,113,623; k = ceil(2,227,245,000,000 / 40,000,000,000) = ceil(55.68) = 56; q = 56,000; F = 1,120,000 (F(5.5%) = 1,100,000 < G: 5.5% would leave 11,136 - 11,000 = 136 owed). a_q = -64 <= -33: not 6a, not 6b; a blank-percent return, so step 6d: C_k = 1,120,000, `balanceAfter` = -64, not 0: `OVER_WITHHELD`, `reason` `UNDER_A_STEP`. `tolerance` 200.
TaxNext `ny`: `status` `OVER_WITHHELD`, `reason` `UNDER_A_STEP`, `route` `FLAT`, `tax` 11,136, `projected` 11,169, `balance` -33, `balanceAfter` -64, `tolerance` 200; `people` [spouse 0: `line` `NY_FLAT_PERCENT`, `share` -33, `paychecks` 0]. `flat`: `percentNow` null, `decimals` 1, `step` 1,000, `priorWithheld` 1,089,000, `priorBase` null, `base` 20,000,000, `baseGap` 0, `nowKnown` true, `takenOutNow` 1,116,923, `target` 1,113,623, `percentWrite` 56,000, `takenOutAfter` 1,120,000.
Page: short list "**5.6%**" (a percent is always given with a blank percent); table "Taken out of pay" $11,200, "In 2028" "$64 back"; P9 "New York State: the $64 is less than one step of your percent, so it comes back when you file."; P13 "as close to even as the percent's decimals allow". The refund with 5.6% ($64) is above the estimate of now ($33): the page does not know the percent in use, and the next step down leaves tax to pay.
`balance` 0: case 25 with "Tax already taken out" New York 11,136 (W = 1,113,600): N = 1,113,600, `projected` 11,136, `balance` 0. A blank-percent return skips step 1: every s = 0, G = 1,113,600, k = 56, q = 56,000, a_q = -64; step 6d: `balanceAfter` -64, `OVER_WITHHELD` `UNDER_A_STEP`, `share` 0, `target` 1,113,600, `percentWrite` 56,000, `takenOutAfter` 1,120,000. With a typed 5.6% instead (own base B' = floor(1,113,600 x 1,000,000 / 56,000) = 19,885,714, N = F(56,000) = 1,113,600, `balance` 0) step 1 gives `BALANCED`, `balanceAfter` 0, `percentWrite` null, `target` null, as before.

## 23. Compare with this year: what your forms probably looked like

**Removed from the page 2026-12-18 (20.8.12, Advanced removed).** The text below is kept for the record; nothing in it is shown, computed or tested by the page. It had no engine part.

Added 2026-12-17. The owner: "If possible can you guess what my 2026 withholdings looked like based on the numbers and point out where it might be different/changing for 2027." A closed section in the result of the plan for next year that lists, per tax, the form setups that would have taken out the amount the person entered for the selected year Y under "Tax already taken out", and next to each one the <Y + 1> entry the plan gives for the same box. "This year's forms n" names the entry "2026-12-17: This year's forms n" in `docs/decisions.md`.

The page can never know the person's real forms. Every row is "a setup that would have taken out what you entered", never a statement of fact; when several setups match, they are listed side by side; every assumption is said on the page in plain words (CY4). Every figure comes from the section 19 functions with Y's tables (`PARAMS[Y].paycheck`) and the person's own entries; no number from anywhere else.

### 23.1 What changes and what stays

- Page behavior only (This year's forms 1), like the button of section 21: the page calls the section 19 functions of `_internal` (`fedPaycheck`, `nysPaycheck`, `nycPaycheck`, `yonkersResidentPaycheck`, `yonkersNonresidentPaycheck`, `njPaycheck`) with `PARAMS[Y].paycheck`. No engine function changes; no new `PARAMS` value, input key, output key or warning; the input sent (X and X') is unchanged (NP7).
- It reads, and never changes: this year's input X (salaries, pre-tax amounts, `withheld.*`, filing status, home, dependents), the Question 2 answers (paychecks), the switch of 22.8 P1 and its two boxes, this year's result (`values`, `returns`) for the marks of CY15 and CY17, and the shown next-year result (`nextYearPlan`, the boxes of "Your forms") for the <Y + 1> column (CY26).
- Saved data and export: nothing new. Every figure is derived. The fold's open state is kept while the page is open, like the other folds (S31), and is not saved.

### 23.2 Where and when it shows

| # | Rule |
|---|---|
| CY1 | **Shown** exactly when `PARAMS[Y].paycheck` exists (2026 today; not for 2025) and the result shows the big answer (20.8.8 S27). Otherwise the section is not on the page, with no line in its place (This year's forms 1) |
| CY2 | (Partly superseded by 20.8.11, OS19: the section sits in "More".) **Place and title.** Closed by default, under the short form list (S30), "Show every box" (S31) and R8, above S13 and "More". Title: "Compare with <Y>: what your forms probably looked like" |
| CY3 | **Opening lines** inside, in this order: "A guess, not your real forms. Each row is a way your forms could have been filled in that takes out about what you entered for <Y> under "Tax already taken out". The page cannot know which one you had." Then "What this assumes:" and the list of CY4, then one block per tax (CY27), then the nested fold "Details" (CY28) |
| CY4 | **Assumptions, in plain view inside the section** (none folded, This year's forms 2). Always: (1) "<Y> had the same number of paychecks as you entered for <Y + 1>: <P> (a couple: you <P_1>, your spouse <P_2>)."; (2) "Your pay was the same on every paycheck: your <Y> pay divided by your paychecks. The same for 401(k), health and other amounts taken from pay before tax."; (3) "Your forms did not change during <Y>."; (4) "Each form's filing status matches your return, and every form line not named in a row was empty or 0."; (5) "Your employer figured each paycheck to the cent by the published method, without rounding to the dollar." Only when it applies: (6) NJ home and some person with `workState` "NY": "All the work at <your / your spouse's> New York job was done in New York State (no Form IT-2104.1)."; (7) a Yonkers worker: "All the work at <your / your spouse's> Yonkers job was done in Yonkers."; (8) some tax j with E_rj (23.3) not blank and a person on r for whom j is optional (16.5 "O"): "<Place> tax: <your / your spouse's> <Emp> employer took none out." (<Place>, <Emp> as R13); (9) some person with `workState` "NJ" and health premiums, health FSA, HSA or a dependent care FSA above 0: "New Jersey tax was figured on pay after 401(k) only, as the New Jersey return counts it." |

### 23.3 Inputs, per return and tax

Per return r of this year's result (joint, single, head of household: the one return; separate: return A of Spouse 1, return B of Spouse 2) and tax j in `fed`, `ny`, `nyc`, `yonkers`, `nj` that is applicable to r (16.5):

- **CY5.** **The amount entered**, E_rj (cents): the return's prior amount for j, exactly 20.4.3's (joint, single and head of household `spouses[0].nextYear.priorWithheld.j`; separate the person's own), which is the "Tax already taken out" box for Y (20.3 I8). Blank: CY29 (1). An amount of 0 is an amount.
- **CY6.** **The people for j**, Q_rj: the working people on r for whom j is required (16.5 "R"), in spouse index order. A person for whom j is optional contributes 0 (assumption CY4 (8); This year's forms 11). Q_rj empty and E_rj > 0: CY29 (4).
- **CY7.** **Per person i in Q_rj**: S_i = `salary` x 100 as X sends it; the yearly pre-tax amounts a_k (`k401`), a_h (`healthPremiums`), a_f (`healthFsa`), a_s (`hsa`) and a_d (`dcfsa.amount`, only on the `dcfsa.spouse` person; for single and head of household `spouses[0]`), each x 100 as X sends it (the amounts 22.2 `priorPreTax` adds, kept apart because the New Jersey wage base subtracts only 401(k), 19.3; This year's forms 3). P_i = the person's Question 2 answer (the plan's paychecks, assumption CY4 (1)); N_i = its table count (20.2.2). Not covered: CY29 (2).
- **CY8.** **Per paycheck**, as 20.5.1: g = roundHalfUp(S_i, P_i); k, h, f, s, d the same from each yearly amount; w_fed = max(0, g - k - h - f - s - d); w_nj = max(0, g - k).
- **CY9.** **A setup** gives every form line of every person in Q_rj. Its **yearly amount** C (cents) = the sum over i in Q_rj of x_i x P_i, x_i the section 19 amount per paycheck for person i with that setup's lines (`roundToDollar` false, This year's forms 5). Shown in whole dollars, floor((C + 50) / 100). Its **gap** = C - E_rj cents; shown as "about $<floor((|gap| + 50) / 100)> more" or "... less", or "about the same" when that rounds to 0.
- **CY10.** **The carrier** c (the one person whose solved entry is searched; 21.3's rule, This year's forms 4): with one person in Q_rj, that person; with two (joint), the one with the higher S_i, equal pay `spouses[0]`. Every other person in Q_rj keeps the plain entries of the setup (21.3's plain form: Step 3 and Step 4(c) 0; IT-2104 lines 1 to 5 0; NJ-W4 no letter, lines 4 and 5 0). The carrier uses this year's pay, not next year's (the plan's carrier, 21.3.1 step 6, uses X' pay); when the two differ the <Y + 1> column names the form each entry is on.
- **CY11.** **Match tolerance** τ_rj (cents) = 100 x the sum over Q_rj of P_i: one dollar a paycheck per person. A setup **matches** when its shown gap in whole dollars, floor((|gap| + 50) / 100), is at most τ_rj / 100, so the words on the page never contradict each other (This year's forms 7).

### 23.4 Federal (Form W-4)

- **CY12.** **Status**: 21.3's Step 1(c) for the household (joint "joint"; single and married filing separately "single"; head of household "hoh").
- **CY13.** **The Step 2(c) settings tried** (This year's forms 6). Joint with two people in Q_rj: "not checked on both forms" and "checked on both forms". Every other return: "not checked" only. The form's words: "Complete this step if you (1) hold more than one job at a time, or (2) are married filing jointly and your spouse also works" and "(c) If there are only two jobs total, you may check this box. Do the same on Form W-4 for the other job." (`research/36` 2.2, M1 page 2; M1 page 4 "The box must also be checked on the Form W-4 for the other job"). A person filing single, head of household or married filing separately has one job on this page (20.2.1), so neither case of Step 2 holds and the box is not an option for them; a box checked on only one of a couple's two forms is not what the form says to do, so it is not tried.
- **CY14.** **Per setting**, B = the yearly amount with Step 3 and Step 4(c) 0 on every form.
  - E <= B (the forms took out less than this setting's plain amount): **Step 3 on the carrier**, the largest whole number of dollars v from 0 to U with yearly amount C(v) >= E, where C(v) is the yearly amount with the carrier's `step3` = 100 x v cents. C(v) is nonincreasing in v (21.3.1 step 10: Step 3 enters `fedPaycheck` only as X = max(0, G - `step3` x 100) + ...). Search by halving [0, U]: at most 1 + ceil(log2(U + 1)) calls of `fedPaycheck` per person. U = ceil(N_c x (x0 + 1) / 100) dollars, x0 the carrier's amount per paycheck at Step 3 0 (cents): x0 = roundHalfUp(G, 100 N_c) > G / (100 N_c) - 1, so 100 x U x 100 >= G and the carrier's amount at v = U is 0 (19.4 step 4); no larger v changes anything. v = 0 when C(0) = B >= E and C(1) < E. When C(U) >= E (the other job alone took out more than E), the row reads "<your / your spouse's> job takes out nothing (Step 3 $<U> or more)".
  - E > B: **Step 4(c) on the carrier**, e = ceil((E - B) / (100 x P_c)) whole dollars, the smallest with C >= E. Exact: Step 4(c) enters X before the rounding as `step4c` x 100 x N (19.4 step 4), so on the reading without dollar rounding a whole-dollar e adds exactly 100 x e cents a paycheck (20.5.1), and C = B + 100 x e x P_c.
  - Gap and match: CY9 and CY11. Both rules give C >= E, the closest amount not below the entry (pinned by the owner's brief).
- **CY15.** **Mark** (This year's forms 9): a Step 3 v above U_Y = max(A_Y, K_Y) / 100 dollars, where A_Y is 21.3.1 steps 1 to 5 for this year's return r (Y's dependents and `fed_agi`, `PARAMS[Y].paycheck.fed.w4Step3`) and K_Y = 100 x (`fed_ctc_nonrefundable` + `fed_actc`) of r in this year's result. The row stays, with the words "more than Step 3 holds for your dependents ($<U_Y>); the rest would have to be other credits, or deductions on Step 4(b)". Step 4(b) is named because Worksheet 1A subtracts it from wages (19.4 step 1), which also lowers withholding; the page does not try it.
- **CY16.** **Rows**: one per setting, the setting needing no solved entry (v = 0 and e = 0) first, then the one with the smaller solved entry in dollars a year (100 x v against 100 x e x P_c), ties "not checked" first. Labels: "Two jobs box not checked<, Step 3 $<v> / , Step 4(c) $<e> a paycheck> on <your / your spouse's> form" and "Two jobs box checked on both forms<...>"; one-job returns: "Form W-4 as plain<, Step 3 $<v> / , Step 4(c) $<e> a paycheck>".

### 23.5 New York State (Form IT-2104): two readings, side by side

Shown when `ny` is applicable to r and E is not blank. Both readings are listed (section 22's switch offers both, This year's forms 10).

- **CY17.** **Reading (a), the tables.** Statuses tried: joint and married filing separately "Married" and "Married, but withhold at higher single rate" (the single tables and single Table B, Paycheck 4; 19.13 item 3 is the other Table B reading, not tried); single and head of household "Single or Head of household". Every person in Q_rj on the same status. pct = 10,000 (assumption CY4 (6)).
  - a0 = the yearly amount with line 1 = 0 and line 3 = 0 on every form.
  - E <= a0: **line 1 on the carrier**: every whole a from 0 to Z, Z = ceil(g_c / C_c) with C_c = `PARAMS[Y].paycheck.nys.tableC[N_c]` (21.3.3 step 16: from Z on, the carrier's State amount is 0 and more allowances change nothing). Pick the a with the smallest |gap|, ties the smaller a (more taken out). Every a is computed: the amount is not always monotone in allowances at the cent (21.3.3 step 17), so no halving. At most Z + 1 calls per status; since P_c x C_c is about $1,000 for every N (52 x 19.25, 26 x 38.50, 24 x 41.65, 12 x 83.30), Z is about S_c / $1,000 + 1 (500 for $500,000 a year).
  - E > a0: **line 3 on the carrier** with line 1 = 0: e = ceil((E - a0) / (100 x P_c)) whole dollars; exact, because line 3 is added after all rounding (19.5 `total`). This row replaces the line 1 row of that status (the line 1 row would be 0 allowances with a gap of the whole difference).
  - **Mark** (This year's forms 9): a above W_Y, the worksheet count of 21.3.3 steps 12 to 14 for this year's return r with G = `PARAMS[Y].paycheck.ny.it2104Worksheet` and V = this year's values of r: "more allowances than the form's worksheet gives you (<W_Y>)". The worksheet is not used as the bound: the person may have claimed any count, and the worksheet's lines 7, 9, 14 and 17 are 0 on this page (21.9 items 16 to 18).
  - Rows: one per status, "Married, <a> allowances on <your / your spouse's> form" or "Married, Line 3 $<e> a paycheck on <...> form"; "on <...> form" is left out with one person.
- **CY18.** (Since 20.8.11 OS13: W_i only by 22.4.1 rule 2, there is no own box, and the "the percent you typed" mark never shows.) **Reading (b), a fixed percent of pay**, per person i in Q_rj whose own amount W_i is known by 22.4.1 rules 1 and 2 (the own box `nyFlat.priorWithheld` when the switch is on and the box holds an amount; else E when i is the only person on r with `ny` required or optional). Two bases, the two readings of 22.4.2 for this year: after pre-tax w_i = max(0, S_i - a_k - a_h - a_f - a_s - a_d) and total pay S_i (cents). For each base b > 0: h = roundHalfUp(W_i x 10,000, b) hundredths of a percent; F = roundHalfUp(100 x h x b, 1,000,000) cents (22.4.5 with q = 100 x h millionths); gap F - W_i; match as CY11 with τ = 100 x P_i. h above 10,000 reads "above 100%, not possible". Rows: "<h / 100>% of pay after amounts taken out before tax ($<w_i / 100>)" and "<h / 100>% of total pay ($<S_i / 100>)", two decimals each. When the person typed this year's percent (22.2) and it equals h / 100 to two decimals: "the percent you typed" after the row's label. W_i unknown (for example a joint couple with two New York jobs and no own box): one line "Fixed percent: the <Y> New York State amount is one total for both of you, so the page cannot check a percent for each of you." and no (b) rows.
- **CY19.** **Order**: when some person in Q_rj has the switch on "A fixed percent of pay", reading (b) first; otherwise (a) first. The other reading is always listed.

### 23.6 New York City and Yonkers

- **CY20.** **New York City** (NYC home, Q_rj the people with `workState` "NY"): as CY17 with `nycPaycheck`, line 2 (count) and line 4 (extra), Z with `PARAMS[Y].paycheck.nyc.tableC`, the same statuses, W_Y = line 31 of 21.3.3 step 14. No reading (b): the city has its own tables (22.1).
- **CY21.** **Yonkers resident** (Yonkers home, `workState` "NY"): as CY17 with `yonkersResidentPaycheck`, line 1 (count) and line 5 (extra). Line 1 is one entry for New York State and Yonkers (19.7); when the Yonkers row's count differs from the New York State row's count for the same status, the Yonkers row adds "line 1 is one entry for New York State and Yonkers; the two taxes point to different counts".
- **CY22.** **Yonkers worker** (no Yonkers line, 16.5): one row "Yonkers tax as the employer's method gives it (no form entry)", `yonkersNonresidentPaycheck`(w_fed, N_i, 10,000, Y) x P_i summed (assumption CY4 (7)), with its gap and match. Below the last line of 19.11.5 (about $30,000 a year of Yonkers pay) the Details fold adds "Employers may use another method at this pay, which can differ by a few dollars a year." (19.13 item 5).

### 23.7 New Jersey (Form NJ-W4)

- **CY23.** **Line 2 box**: 21.3's plain box (joint 2, single 1, head of household 4, separate 3). No letter means Rate A for boxes 1 and 3 and Rate B for 2 and 4 (19.9; K22 page 24).
- **CY24.** **Candidates on the carrier**: "no letter (rate <A / B>)" and the letters A to E, the letter equal to the no-letter rate left out (it takes out the same), so five candidates. Every other person in Q_rj: no letter. Lines 4 and 5 are 0 (This year's forms 12). Wages w_nj (assumption CY4 (9); the second reading of 20.5.1 for New Jersey is not tried). At most 5 calls of `njPaycheck` per person.
- **CY25.** **Rows**: the candidate with the smallest |gap|, ties no letter first, then A to E. When E is above every candidate's yearly amount, a second row: no letter with line 5 e = ceil((E - C_none) / (100 x P_c)) whole dollars (exact, line 5 is added after rounding, 19.9). Every candidate's amount is in the Details fold.

### 23.8 Compared with the plan for <Y + 1>

- **CY26.** **The <Y + 1> entry** of a box is the value the plan lists for it, read from the boxes of "Your forms" as the shown next-year call used them, with R6 applied (a FieldNext `write` replaces its box's value), in both forms modes. Per box: Step 2(c) "checked" or "not checked"; Step 3 and Step 4(c), IT-2104 lines 3, 4, 5 and NJ-W4 line 5 in dollars; IT-2104 status and lines 1 and 2; NJ-W4 letter ("no letter (rate <A / B>)"); for a flat person the percent of P5 (`percentWrite`, or the typed percent when `percentWrite` is null; a blank percent with `percentWrite` null reads "the percent you have now"). In "current" mode on route `SIMPLE` the plan knows no box value: a change line reads "as now, plus $<add> a paycheck" when `add` > 0, else "as now", and every other box "as now".
  - **"What changes"** names, in S7's box names, each box of the row's setup whose <Y + 1> entry differs from the row's value, with whose form it is on: for example "The two jobs box is not checked in the <Y + 1> plan", "Step 4(c) goes from $651 to $365 on your form, and from $0 to $292 on your spouse's", "Step 3 goes from about $21,000 to $4,000", "the <Y + 1> plan uses Married with 0 allowances", "the percent goes from 5.50% to 5.6%". "as now" entries are never called a change. No difference: "Same entries".
- **CY27.** **Per tax, the block**: the tax name (S9's capitalized names; married filing separately "<Tax>, your return" / "<Tax>, your spouse's return"), "You entered $<E / 100> for <Y>.", the small table of CY28's columns with at most 4 rows, then one line: some row matches: "<n> of these <match / matches> what you entered, within $<τ / 100>." (one row: "This matches what you entered, within $<τ / 100>."); none matches: "None of these comes within $<τ / 100> of what you entered. The closest, <row label>, takes out about $<|gap|> <more / less>. Your forms probably had other entries, or changed during <Y>." A marked row (CY15, CY17) counts as a match when its gap is within τ; its mark stays.
- **CY28.** **Table columns**: "Way the forms could have been filled in" (the row label), "Would have taken out in <Y>" (whole dollars), "Compared with what you entered" (the gap words of CY9, then "matches" when within τ), "<Y + 1> plan" (CY26's entries for the boxes the row names), "What changes" (CY26). The nested fold "Details" (closed) holds per row the amount per paycheck per person, the Step 3 search bound U, the worksheet count W_Y and what it counted (M6's words), every New Jersey candidate's amount and the Yonkers method note.

### 23.9 When nothing can be said

- **CY29.** One plain line per tax in place of its block, first that applies:
  - (1) E blank: "<Tax>: no <Y> amount entered under "Tax already taken out", so there is nothing to compare."
  - (2) Some person in Q_rj with P_i blank, or not one of 12, 24, 26, 27, 52, 53: "<Tax>: the page needs <your / your spouse's> paychecks as 12, 24, 26 or 52 (27 or 53 with an extra payday) to work out the <Y> forms."
  - (3) Every person in Q_rj with S_i = 0: "<Tax>: no <Y> pay entered for this job."
  - (4) Q_rj empty and E > 0: "<Tax>: the $<E / 100> was taken out by an employer that does not have to take <Tax> tax out, and no form line sets how much."

`PARAMS[Y].paycheck` missing: the section is not shown (CY1).

### 23.10 Performance and exactness

- Every amount is integer cents through the section 19 functions; the yearly amount is the per-paycheck amount times P_i (20.5.1), shown rounded half up to whole dollars only at the end. Percents in hundredths of a percent, exact integer arithmetic (16.2).
- Calls per return, at most: federal 2 settings x (2 + ceil(log2(U + 1))) per person in Q_rj (U about the carrier's yearly federal amount in dollars, so about 24 at $10,000,000 a year); New York State, New York City, Yonkers each 2 statuses x (Z + 2) per person; New Jersey 6 per person (5 candidates and the line 5 row). Every bound is stated where its search is.
- The rows depend only on X, the paychecks answers, the switch and its boxes, and `PARAMS[Y]`: the page recomputes them only when one of those changes, never on a change of the <Y + 1> boxes (20.8.11 OS3; sliders before 2026-12-18), which change only X'. The <Y + 1> column is re-read from the shown result on every update.

### 23.11 Page tests

- **NP7. Nothing sent, nothing saved.** Opening, closing or showing the section leaves X, X', saved data and the export file byte-identical; with the section's results computed or not, every number of the plan is the same.
- **NP8. Shown only when it can be.** The section is on the page exactly when `PARAMS[Y].paycheck` exists and the big answer shows (CY1); for each applicable tax the block or exactly one CY29 line shows.
- **NP9. The figures.** For each worked case of 23.12 the page shows every listed row, amount, gap, match word, <Y + 1> entry and change text exactly; each row's "Would have taken out" equals the sum over its people of the section 19 function at that row's lines times P_i, recomputed in the test from `_internal` with `PARAMS[Y].paycheck`; every searched entry is the one CY14, CY17 or CY25 defines (the test checks v + 1 or a ± 1 against the rule).
- **NP10. Layout.** At 360 px the section and its tables fit without sideways scrolling (as S33): the table's labels wrap, amounts do not.

### 23.12 Worked cases (numbered after 22.11's)

All Y = 2026, plan year 2027, invented households, pay unchanged in 2027 and no other entries. Computed on 2026-12-17 with a throwaway script that calls `_internal` of `src/engine.js` (section 19 functions, `PARAMS[2026].paycheck`; the 2027 plan from `computeTaxes`); integers in cents. Dollar figures are cents / 100.

**Case 31: two New York jobs, "checked on both" matches; New York State on two readings.** Joint, NY home; Spouse 1 New York job 150,000, Spouse 2 New York job 120,000, `paychecks` 26 each; no pre-tax amounts, no dependents. Tax already taken out: federal 42,304; New York State 14,454. Forms mode "new" after "Work it out for me" (2027 plan: both W-4 "Married filing jointly", two jobs box not checked, Step 3 empty, Step 4(c) $365 and $292; both IT-2104 "Married", line 1 0, line 3 $12 and $9; that call: federal `balanceAfter` -24, New York State -19). Per paycheck g = 5,769.23 and 4,615.38; carrier Spouse 1; τ = $52.
- Federal. Checked on both: 951.31 + 675.77 a paycheck; B = 42,304.08; E <= B; U = ceil(26 x 95,132 / 100) = 24,735; halving (14 calls) gives v = 0 (C(1) < E). Gap 0.08: "about the same", matches. Not checked: 590.00 + 386.15; B = 25,379.90 < E; e = ceil((4,230,400 - 2,537,990) / 2,600) = 651; C = (1,241.00 + 386.15) x 26 = 42,305.90; gap 1.90, "about $2 more", matches. Rows in order: "Two jobs box checked on both forms" $42,304, about the same, matches; 2027 "not checked on both; Step 4(c) $365 (you), $292 (your spouse)"; changes "The two jobs box is not checked in the 2027 plan. Step 4(c) goes from $0 to $365 on your form, and from $0 to $292 on your spouse's". Then "Two jobs box not checked, Step 4(c) $651 a paycheck on your form" $42,306, about $2 more, matches; changes "Step 4(c) goes from $651 to $365 on your form, and from $0 to $292 on your spouse's". Line: "2 of these match what you entered, within $52."
- New York State, reading (a) first (no switch on). Married: a0 = (318.76 + 237.18) x 26 = 14,454.44 >= E; scan a = 0 to Z = ceil(576,923 / 3,850) = 150; closest a = 0, gap 0.44, about the same, matches; 2027 "Married, line 1 0, line 3 $12 (you), $9 (your spouse)"; changes "Line 3 goes from $0 to $12 on your form, and from $0 to $9 on your spouse's". Married, higher single rate: a0 = (328.40 + 241.52) x 26 = 14,817.92; closest a = 5 on Spouse 1: (313.91 + 241.52) x 26 = 14,441.18, gap -12.82, "about $13 less", matches (a = 4 gives 14,516.32, +62.32; a = 6 gives 14,365.78, -88.22), marked "more allowances than the form's worksheet gives you (0)" (W_Y = 0: no dependents, no household credit, no itemizing, not NYC, not head of household); changes "The 2027 plan uses Married with 0 allowances. Line 3 goes from $0 to $12 on your form, and from $0 to $9 on your spouse's". Reading (b): two people with `ny` required and no own box, so the one line "Fixed percent: the 2026 New York State amount is one total for both of you, ...". Line: "2 of these match what you entered, within $52."

**Case 32: one job with an extra amount.** Single, NY home, New York job 90,000, 401(k) 6,000, health premiums 2,400, `paychecks` 24. Tax already taken out: federal 10,321.92; New York State 3,842. "Current" mode, the person copied W-4 "Single or Married filing separately", Step 4(c) 50, and IT-2104 "Single or Head of household", line 1 0 (2027 plan: federal `DECREASE`, Step 4(c) `current` 5,000 `write` 100, `balanceAfter` -9; New York State `OVER_WITHHELD` `NO_EXTRA_ON_FORM` -32). Per paycheck g = 3,750.00, w_fed = 3,750.00 - 250.00 - 100.00 = 3,400.00; τ = $24.
- Federal: one job, so only "not checked" (CY13). B = 380.08 x 24 = 9,121.92 < E; e = ceil(120,000 / 2,400) = 50; C = 430.08 x 24 = 10,321.92, gap 0. Row "Form W-4 as plain, Step 4(c) $50 a paycheck" $10,322, about the same, matches; 2027 "Step 4(c) $1"; changes "Step 4(c) goes from $50 to $1". Line: "This matches what you entered, within $24."
- New York State (a): a0 = 160.10 x 24 = 3,842.40 >= E; Z = ceil(375,000 / 4,165) = 91; closest a = 0, gap 0.40, matches; 2027 "Single or Head of household, line 1 0, line 3 $0"; "Same entries". Reading (b), W = E (the only New York person): after pre-tax base 81,600: h = roundHalfUp(384,200 x 10,000, 8,160,000) = 471 (4.71%), F = roundHalfUp(47,100 x 8,160,000, 1,000,000) = 384,336, gap +1.36, matches; total pay 90,000: h = 427 (4.27%), F = 384,300, gap +1.00, matches; 2027 entry "the tables (no percent)"; changes "The 2027 plan uses New York's tables and Form IT-2104".

**Case 33: a fixed percent on two bases, and the tables only past the worksheet.** Single, NJ home, New York job 200,000, 401(k) 20,000, `paychecks` 26; switch on "A fixed percent of pay", percent and own box empty. Tax already taken out: New York State 9,900; federal blank. "Current" mode with W-4 "Single or Married filing separately" copied and the other-state answer "No" (2027 plan: New York State route `FLAT`, `percentWrite` 56,000, `takenOutAfter` 1,008,000, `tax` 9,976, `balanceAfter` -104). Per paycheck g = 7,692.31, w_fed = 6,923.08; τ = $26.
- Federal: CY29 (1), "Federal: no 2026 amount entered under "Tax already taken out", so there is nothing to compare."
- New York State, reading (b) first (switch on). W = 990,000 (rule 2). After pre-tax 180,000: h = 550 (5.50%), F = 990,000, gap 0, matches; total pay 200,000: h = 495 (4.95%), F = 990,000, gap 0, matches. 2027 "5.6%" for both rows; changes "The percent goes from 5.50% to 5.6%" (first row) and "The 2027 plan sets 5.6% of pay after amounts taken out before tax" (second row). Reading (a), single: a0 = 408.87 x 26 = 10,630.62 >= E; Z = 200; closest a = 11: 381.77 x 26 = 9,926.02, gap +26.02, "about $26 more", matches ($26 is within $26; 10 gives +89.98, 12 gives -38.20), marked "more allowances than the form's worksheet gives you (0)" (W_Y = 0); 2027 "a fixed percent, 5.6%"; changes "The 2027 plan uses a fixed percent of pay". Line: "3 of these match what you entered, within $26."

**Case 34: a New Jersey rate letter.** Joint, NJ home; Spouse 1 New Jersey job 120,000, Spouse 2 New Jersey job 60,000, `paychecks` 26 each. Tax already taken out: New Jersey 5,929; federal blank. "Current" mode with both W-4 "joint" and both NJ-W4 box 2, Spouse 1 rate C, Spouse 2 no letter, lines 4 and 5 0 copied (2027 plan: New Jersey `INCREASE`, line 5 `write` 3,600 and 1,800, `balanceAfter` -38). Box 2: no letter is rate B. Carrier Spouse 1; τ = $52. Yearly amounts with Spouse 2 at rate B (45.39 a paycheck): no letter (B) 5,439.98 (gap -489.02), A 7,267.52 (+1,338.52), C 5,929.56 (+0.56), D 6,149.52 (+220.52), E 6,848.40 (+919.40). Row "Rate C on your form" (182.67 a paycheck) $5,930, about $1 more, matches; 2027 "rate C (you), no letter (your spouse); line 5 $36 (you), $18 (your spouse)"; changes "Line 5 goes from $0 to $36 on your form, and from $0 to $18 on your spouse's". Federal: CY29 (1).

**Case 35: no setup comes close.** Single, NJ home, New Jersey job 70,000, `paychecks` 26. Tax already taken out: New Jersey 1,200; federal blank. "Current" mode, NJ-W4 box 1, no letter, lines 4 and 5 0 copied (2027 plan: New Jersey `OVER_WITHHELD` `NO_EXTRA_ON_FORM`, `projected` 2,637, `balance` -316). Box 1: no letter is rate A. τ = $26. Candidates: no letter (A) 101.41 a paycheck, 2,636.66 (+1,436.66); B 55.01, 1,430.26 (+230.26); C 74.98, 1,949.48 (+749.48); D 83.44, 2,169.44 (+969.44); E 101.09, 2,628.34 (+1,428.34). E is below every candidate, so no line 5 row. Row "Rate B" $1,430, about $230 more; 2027 "no letter (rate A)"; changes "The forms you copied for 2027 have no rate letter (rate A)". Line: "None of these comes within $26 of what you entered. The closest, Rate B, takes out about $230 more. Your forms probably had other entries, or changed during 2026." The page does not try line 4 (CY24). Federal: CY29 (1).

## 24. Federal scholarship credit

Law: IRC 25F; proposed 26 CFR 1.25F-2 (REG-117199-25, IRB 2026-48), which taxpayers "may rely on ... for qualified contributions made on or after January 1, 2027". Quotes: `research/11` section 1. "Scholarship n" names the entry of 2026-12-28 in `docs/decisions.md`.

### 24.1 Parameter

`PARAMS[year].fed.scholarshipCreditMax`: null for 2025 and 2026 (the law starts with taxable years ending after December 31, 2026), 1700 for 2027. It is final (statute, not indexed) and adds no provisional item.

### 24.2 Input and checks

`spouses[i].scholarshipGift`, dollars, default 0. Missing, null and "" are 0. Read by the general numeric rule of section 3 row 1 (negative: 0 with its usual warning, naming the amount `<Spouse tag> scholarship gift`). One-person statuses never read `spouses[1]`'s. A person with no job may have one. After cleaning, for each person read, in order Spouse 1, Spouse 2, when the amount is above 0:

| # | Condition | Effect, exact warning |
|---|---|---|
| SG1 | `scholarshipCreditMax` is null | counted as 0. `<Spouse tag> scholarship gift is not counted: the federal scholarship credit starts in 2027.` |
| SG2 | amount above `scholarshipCreditMax` | counted as the maximum. `<Spouse tag> scholarship gift above $1,700; only $1,700 counts for the federal scholarship credit.` (the maximum with thousands separators) |

g_i is the amount counted, in exact cents. `<Spouse tag>` is "Spouse 1" or "Spouse 2" as in section 3. These warnings come after every existing warning of the input checks of section 3 and before any warning raised while the returns are computed.

### 24.3 Credit

Per return r, with the people on it: G_r = round(sum of g_i) in whole dollars (1.25F-2(a)(2): joint filers "are treated as separate taxpayers", so each has an own maximum and one spouse's gift never uses the other's).

`fed_scholarship_credit` = min(G_r, max(0, line 18 - care credit allowed - child and dependent credit used)).

- Line 18 is regular tax plus AMT (1.25F-2(a)(1): "against the tax imposed ... by sections 1 and 55(a)"). It never lowers the 3.8% tax or the Additional Medicare Tax.
- It comes after the credits of sections 21 and 24 (1.25F-2(d)), so it never changes `fed_care_credit`, `fed_ctc_nonrefundable` or `fed_actc`.
- Line 22 = max(0, line 18 - care credit allowed - child and dependent credit used - `fed_scholarship_credit`), and `fed_total_tax` follows by section 6.
- Not refundable. What is left over carries forward up to five years; it is not computed.
- No state credit is assumed for the gift (25F(b)(2) would lower the credit).
- The gift is never a deduction: 1.25F-2(f), an amount that may be carried forward counts as allowed. It is not added to `donations`, federal, New York or New Jersey. Whether New York would allow it as an itemized deduction is open; not counting it is the cautious choice (Scholarship 4).
- For the itemize-or-not choice of any status and the pair rule of separate returns, the credit is part of the tax compared, as the other credits are.
- The donation rerun behind `donation_savings` keeps the gift.

### 24.4 Outputs

`fed_scholarship_credit` (whole dollars) in `values` and in each `returns[r].values`, only when at least one person read has a cleaned `scholarshipGift` above 0 (before SG1 and SG2). Then every return has the key, 0 where there is no credit. Household value for separate: the sum. With no such person the result is byte-identical to the result without the key. Nothing else is added; `take_home` keeps its formula, so it rises by the credit and does not subtract the gift (section 25 does).

### 24.5 Invariants

1. Blank, 0 or missing: result byte-identical to the input without the key.
2. 2025 and 2026: every value identical, `fed_scholarship_credit` 0, only SG1 added.
3. Without the itemize choice changing, `fed_total_tax` falls by exactly `fed_scholarship_credit`; `total_tax` by the same; every New York, New York City, Yonkers, New Jersey and payroll value is identical.
4. 0 <= credit <= number of people on the return x maximum.
5. Joint swap: swapping the spouses leaves every household value identical.
6. The federal balance of `nextYearPlan` (section 20) and of `withholdingPlan` (section 16) moves only through `fed_total_tax`.

### 24.6 Form W-4

The plan's Step 4(c) amounts follow the lower federal tax with no new rule. Lowering a voluntary extra amount needs no entitlement. When Step 4(c) is already 0 and too much is still taken out, 21.3.1 step 8 changes: K_r = 100 x (`fed_ctc_nonrefundable` + `fed_actc` + `fed_scholarship_credit`), the last 0 when absent. Steps 9 to 11 stay, so Step 3 never goes past what brings the federal balance to minus the extra Medicare.

This is one exception to "Other credits are not added" (Near zero 2). 26 CFR 31.3402(m)-1(e)(1) allows a credit not on last year's return only as a "determinable additional amount": "payments already made during the estimation year" or "binding obligations to make payments". The gift is one identifiable payment, so the page states that condition (24.7 SP4). The child credits are used first: the scholarship part of Step 3 is max(0, S_r - max(A_r, K0_r) / 100), K0_r being K_r without it.

### 24.7 Page

| # | Rule |
|---|---|
| SP1 | Two amounts more in 20.8.9: the scholarship gift a year, per person, `spouses[i].scholarshipGift`, default 0, clamped kind (A2) with L = `PARAMS[Y + 1].fed.scholarshipCreditMax`. In the household group after Donations and the dependent care FSA: "Your scholarship gift", then "Spouse's scholarship gift". No change tag at 0. Shown whenever Donations is and L is not null; the spouse's for joint and separate, whether or not that person works. X' gets the key only when V is above 0 |
| SP2 | While a shown amount is above 0, under the rows: "For the federal scholarship credit. Counts only if the organization is on the IRS list of approved scholarship organizations when you give. Put anything above $1,700 under Donations, and do not enter the same dollars twice." With a spouse row also: "Each of you must make your own gift." |
| SP3 | "How the <Y + 1> tax adds up" gets the row "Scholarship credit" after "For your dependents" |
| SP4 | When a Step 3 entry holds a scholarship part above 0, under that person's Form W-4 rows: "The dependents amount (Step 3) counts $X of your scholarship credit. Hand in this form only after you have given the money or made a binding commitment to give it." |
| SP6 | The two rows make the step taller, so the limits of OS17 are now 968 and 2,126 px (step) and 408 and 1,011 px (answer) at 1280 and 390 px wide, and those of NP28 are 2,055 and 3,824 px: measured on the built page 2026-12-28 (922, 2,025, 389, 963, 1,957, 3,642) plus about 5% |
| SP5 | Saved and exported as every 20.8.9 amount: `you.nextYear.scholarshipGift`, `spouse.nextYear.scholarshipGift`; format stays 1, `STORAGE_VERSION` 3 |

### 24.8 Cases

All 2027, NJ home, New York jobs, no other entries unless given. "Falls by" compares with the same input without gifts.

| # | Input | Result |
|---|---|---|
| 1 | joint, 150,000 and 100,000, gifts 1,700 and 1,700 | credit 3,400; `fed_total_tax` and `total_tax` fall by 3,400; state values identical |
| 2 | joint, same pay, gifts 3,400 and 0 | SG2 for Spouse 1; credit 1,700 |
| 3 | joint, 250,000 and no job, gifts 1,700 and 1,700 | credit 3,400 |
| 4 | single, 100,000, gift 1,000.50 | credit 1,001 |
| 5 | single, `spouses[1].scholarshipGift` 1,700 only | byte-identical to no gift |
| 6 | separate, 150,000 and 100,000, gifts 1,700 and 500 | credits 1,700 and 500; household 2,200 |
| 7 | single, 22,000, gift 1,700 | credit = `fed_regular_tax` (less than 1,700); `fed_total_tax` 0 |
| 8 | joint, 60,000 and no job, two children under 17, gifts 1,700 and 1,700 | the child credit uses all the tax: credit 0; every other value identical |
| 9 | 2026 joint, gift 1,700 | SG1; credit 0; every other value identical |
| 10 | joint, gift -5 | the usual negative warning; no key |

## 25. Money to spend

A page total, worked out from existing outputs; neither build has it (Scholarship 5).

Money to spend = `take_home` + health FSA + dependent care FSA - donations - scholarship gifts counted for the credit (24.2 g_i). This is the owner's formula: pay after every tax, plus the two spending accounts, counted as spent in full, less everything given away: `donations` as entered, and the scholarship gifts, whose credit is already in `take_home`. `take_home` (section 11) is already after the 401(k), health premiums and HSA; none of them is added back; the line of MS4 says so.

| # | Rule |
|---|---|
| MS1 | Rows: "Take-home pay" ("Take-home, with investment income" when there is any), "Health FSA" and "Dependent care FSA" (each only when above 0), "Donations" and "Scholarship gifts" ("Scholarship gift" for one person; each negative, only when above 0), "Money to spend, a year". Whole dollars; the total is the sum of the rows shown |
| MS2 | This year: in "Where the tax goes", after the total tax. Next year: in "Details", once for the household, inside the first row of section 26, from the next-year call. Married filing separately: household amounts |
| MS3 | Amounts are the ones the calculation used. Health FSA is `health_fsa_total`. The dependent care FSA (at most `PARAMS[year].fed.dcfsaLimit`) is kept only as far as its person's pay reaches after the 401(k): the reverse of the cutting order of section 3 check 7 |
| MS4 | One small line under the table, always: "Counted: pay and investment income after all taxes, health FSA and dependent care FSA, less donations. Not counted: 401(k), HSA and health premiums." |

## 26. Where the money goes: three sections under the payroll list

Changed 2026-12-28 (Three sections), the same day: the outer "Details" is gone. The owner: "Rather than put each section into details, move each section into their own collapsible unit." Under "What to enter in your payroll" stand three folds: "Where your $<`gross_income`> goes in <Y + 1>" (DB1 to DB3, then DB7's notes), "Your pay, line by line" (DB4) and "Already partway through <Y + 1>?" (DB6). Where this file says "Details" for these parts, read these sections.

Added 2026-12-28 (Details bar). The owner picked option C of three mocks ("go with option C") and dropped its notes ("remove the "good to know" section as it doesn't really provide any value"). Page only: no engine change, no new input or output key, nothing new sent, saved or exported. It replaces the layout of "Details" in 20.8.11 OS12, 20.8.12 A3 and PL1, 20.8.13 PP1, 20.8.14 TH1 and TH5, and 25 MS2; the amounts keep the rules of those sections. H is the next-year call's household values, X' its input.

| # | Rule |
|---|---|
| DB1 | **Heading and bar.** The fold "Where your $<`gross_income`> goes in <Y + 1>", with the money to spend of section 25 in view while closed; inside, one bar with a piece for each row of DB2 above 0, in that order, as wide as its share. Rows below 0 (a refund larger than the tax) have no piece. Each piece is a button that opens its row and closes the others, with the row's name and amount as its label |
| DB2 | **Rows**, each a fold showing its color, name, amount and share of `gross_income` to one decimal: (1) "Take-home and FSAs" ("Take-home" with no FSA): `take_home` + health FSA + dependent care FSA of section 25, before donations. (2) "Federal tax": `fed_total_tax`. (3) "State taxes" ("State and city taxes" with a New York City or Yonkers amount): `ny_tax` + `nyc_tax` + `yonkers_tax` + `nj_total_tax`. (4) "Paycheck taxes": `payroll_total`. (5) The amounts set aside, named by what there is ("401(k), health premiums and HSA"): what is left of `gross_income`. (1) always shows; the others when not 0. The five add up to `gross_income` exactly |
| DB3 | **Inside a row.** (1) the table and small line of section 25. (2) per return, OS12 (a)'s federal lines from "Pay after deductions taken out before tax" to "Federal tax". (3) per return, each state or city tax of the plan or not 0; New Jersey reads "New Jersey tax, after the credit for New York tax" when `nj_coj_credit` is above 0, New York State likewise when `ny_resident_credit` is above 0. (4) Social Security and Medicare; disability, family leave and, with a New Jersey worker, unemployment. (5) 401(k): each person's amount, at most the pay; HSA: `hsa_total`; health premiums: the rest (with no premiums entered, the rest goes to the 401(k), or else the HSA). Married filing separately names each return above its lines in (2) and (3) |
| DB4 | **"Your pay, line by line"**, the second section, its take-home per paycheck in view while closed. A switch "Each paycheck" / "Whole year" picks TH3's table or PP2's; "Each paycheck" first. With only one of the two there is no switch; with neither, no fold. Amounts taken out are shown with a minus. PP2's extra Medicare tax: DB10 |
| DB10 | **The yearly table's last line.** "Take-home pay" per person: the pay less every line above it. It is what the paychecks add up to, so it differs from the household's `take_home` by what is owed or comes back at filing. PP2's extra Medicare tax is a line per person, "Extra Medicare tax": `addlMedicareRate` on the pay after health plans, FSAs and HSA above `addlMedicareWithholdThreshold`, whole dollars by PP3's rounding that add up to `fed_addl_medicare_withheld`; if they do not add up, PP2's sentence shows instead. No last line while a tax is not counted or an amount per person is not known |
| DB11 | **Icons.** Each section has one in front of its name: a pie chart, a banknote, a heart ("Your giving") and a calendar. They are decoration: hidden from screen readers |
| DB12 | **Switching moves nothing** (2026-12-28; the owner: "when I switch between "each paycheck" and "whole year" the text seems to jump awkwardly"). Both views have the same lines with the same names in the same order: each paycheck shows a line per income tax in place of TH3 (5)'s one line (its cents added up as before), and PP2 (5)'s names lose "taken out of pay". "Extra Medicare tax" (DB10), which only the year can have, comes last before the take-home. Both have the same column widths and start at the same height, and the section keeps the height of the taller view. The buttons of a switch have one font weight, picked or not |
| DB5 | **Whole dollars per paycheck.** TH3 is worked out in cents as before and shown in whole dollars that add up: pay and take-home are rounded half up; each line between is rounded down, and the dollars left go to the largest cents first (the upper line on a tie) |
| DB6 | **Partway through the year** (RY1) is the third section: "Already partway through <Y + 1>?", with "in use" or "not finished" at the right once something is typed |
| DB7 | **Notes.** Gone: N1, N2's second sentence, TH5 (a) and (b), PP1's muted line, PL1's line, and the sentence that some <Y + 1> figures are not published. Kept, as plain lines at the end of the first section and only for the households they concern: N2's first sentence (why too much is taken out), N3 (the percent to enter with one decimal) and N4 (New York must get a copy of the form) |
| DB8 | **Open and closed.** The three sections start closed on every load. Inside the first one its row (1) is open and the rest closed. Kept while the page is open, never saved |
| DB9 | **Height.** Measured on 2026-12-28, limits about 5% above. All three sections closed (OS17's step): 1,047 px at 1280 wide and 2,156 at 390, limits 1,100 and 2,264 (922 and 2,025 with the one closed "Details"). All three open (NP28): 1,826 and 3,274, limits 1,917 and 3,438 |

**Page tests.** DBT1: the rows add up to `gross_income` and every inner table to its row, for each status and home, with investment income, a refund larger than the tax, pre-tax amounts above the pay, and all three set-aside amounts. DBT2: DB5's dollars add up and are within a dollar of the cents. DBT3: the notes of DB7. DBT4, headless Chrome: a piece opens its row, the switch, nothing outside the step at 1280, 390 and 360, light and dark.

## 27. Your giving

Added 2026-12-28. The owner: "what percentage-wise am I giving to donations after taxes, including the scholarship gifts? So that would be total take-home plus health FSA plus dependent care FSA plus 401(k)s [...] Subtracting all of the estimated tax on the 401(k)". Page only; for next year and, since the same day ("can we add the donations percentage on the breakdown as well for the current tax year"), for the selected year.

| # | Rule |
|---|---|
| GV1 | After-tax income = `take_home` + health FSA + dependent care FSA (section 25) + K - T. K: the 401(k) amounts, each at most its person's pay (DB3 (5)). T, the estimated tax on the 401(k): `total_tax` of the same next-year input with every `k401` 0 (and no `nextYear`), less `total_tax` of the shown call; a full calculation, so brackets, credits and state taxes are counted; 0 with no 401(k) |
| GV2 | Given = `donations` as entered + scholarship gifts counted for the credit (24.2). It is the full amount given, not less the tax it saves; the tax it saves is in `take_home`. Share = given / after-tax income, to one decimal |
| GV3 | A section "Your giving" after "Your pay, line by line", with the share in view while closed; closed on every load (DB8). Rows: section 25's take-home and FSA rows, "401(k)", "Estimated tax on the 401(k)" (negative), "After-tax income"; "Donations", "Scholarship gifts", "Total given"; "Share of your after-tax income". Rows at 0 are left out. One small line says what the estimated tax is and that the HSA and health premiums are not counted |
| GV5 | This year: the same section in "Where the tax goes", after the money to spend, from this year's own amounts (no scholarship gifts before 2027). Its open state is saved like the other folds of that step |
| GV4 | No section when nothing is given, or when the after-tax income is not above 0 |

**Page tests.** GVT1: every row and the share against a direct engine call, for joint, separate and single, with and without a 401(k); no section with nothing given.

## 28. Next year's investment income

Added 2026-12-28. The owner: "Can we add the investment income boxes to the next year rather than guessing from the previous year?" Page only; it extends 20.8.9 and 20.3 rule I9. Before, 18.4 I5 copied the five amounts unseen.

| # | Rule |
|---|---|
| IV1 | Five household amounts more in 20.8.9, under the small heading "Investment income in <Y + 1>" at the end of the household group: "Interest", "Dividends", "Qualified dividends", "Short-term profits", "Long-term profits". Shown whenever Donations is |
| IV2 | Default D: this year's entry (`interest`, `ordDividends`, `qualDividends`, `stGains`, `ltGains`). No limit. Tag, saving and an emptied box as OS3 and OS3a. V replaces the copy in X' (I9). Filing separately, this year's `investmentShareA` splits them |
| IV3 | "Qualified dividends" is part of the dividends, so D and V are held to the V of "Dividends". The box shows no max. Its tag compares with this year's entry, so it changes when lower dividends pull it down. A typed amount above: "More than your dividends, so $X is used." |
| IV4 | This year's input and result never change |
| IV6 | **Height.** The rows make the step taller. Limits (measured on 2026-12-28 plus about 5%), 1280 and 390 px wide: with section 29's rows too: OS17 step 1,274 and 2,590 (1,217 and 2,455), big answer 582 and 1,313 (558 and 1,238); NP28 2,092 and 3,764 (1,996 and 3,573). They replace DB9's |
| IV5 | Saved per year and exported as `nextYear.interest`, `nextYear.ordDividends`, `nextYear.qualDividends`, `nextYear.stGains`, `nextYear.ltGains`, only while different from D. Format stays 1 |

**Page tests.** IVT1: untouched, X' as before; each typed amount in X' and in the result, this year unchanged; the qualified part held to the dividends; separate, single; saved, exported and read back.

## 29. Next year's children, dependents and childcare

Added 2026-12-28. The owner: "For children and dependents, can we ask a minimal amount of questions in terms of the changes and in terms of childcare costs let's add one input box. Everything else seems like it either won't change or marginally affects the taxes, so let's skip." Page only; it extends 20.3 rule I9. Before, 18.4 I5 copied the dependents with this year's ages. Still copied unseen: filing status, home, jobs' states, property tax, mortgage interest, HSA coverage, the 55-or-older box and the shares of filing separately.

| # | Rule |
|---|---|
| KD1 | Heading "Children and dependents in <Y + 1>", between the scholarship note and section 28, hidden when nothing under it shows. First "Childcare, a year": an amount of 20.8.9 with `childcare` as default, no limit; shown with Donations when this year's is above 0, something is typed, a dependent is under `PARAMS[Y + 1].fed.care.childAgeLimit`, or a new baby is counted |
| KD2 | Then one question, "Any of these in <Y + 1>?" (the owner: "can we consolidate those questions"), with a button per change: "New baby"; "A child turns 4" (New York homes) or "A child turns 6" (New Jersey home); "A child turns 13"; "A child turns 17"; "No longer a dependent". A tap counts one more, up to n, then none again; n is the dependents it can count: the page's group before that age; for the last, everyone 17 or older; 3 for babies. Counted 1 with n above 1: the name and "(1 of <n>)"; above 1: "2 turn 17", "2 new babies". **A button shows only when it matters**: `total_tax` of X' with its count 0 differs by $100 or more from that with its count n (1 for babies), the other counts as they are; or it is counted already. So "A child turns 13" shows only with childcare that counts, and none shows where income leaves no credit |
| KD3 | Applied to X' oldest first, so nobody moves twice: no longer dependents (students 22 or 23, then 17 or 18 not in college, then college 17 to 21, then other dependents) leave; the others take the age of the page's next group (17, 14, 9, or 4), not a student, keeping `claimedBy`; babies are added at the end at the "Under 6" age, with no `claimedBy` (section 2's default claimant). Form W-4 Step 3 and the state form entries follow, as they are built from X' |
| KD4 | A saved or imported count above n: n is used, and the entry is kept. The counts are hidden inputs; anything but a whole number is 0. The question is hidden when it has no button. While typing waits (OS10) nothing is worked out: the buttons stay as they were until the pause ends |
| KD5 | Saved per year and exported as `nextYear.childcare` and `nextYear.family.turning4`, `.turning6`, `.turning13`, `.turning17`, `.noLongerDependents`, `.newBabies`. Format stays 1. This year's input and result never change |

**Page tests.** KDT1: which questions show, by home, childcare and income; every answer together, joint and separate, against a direct engine call; a child turning 17 costs $1,800 of 2027 federal credit; the taps, the limits, save and read back.
