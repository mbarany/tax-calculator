# Tax calculator rules (current)

The contract that both implementations must follow exactly: the JavaScript engine (`src/engine.js`, `computeTaxes(input) -> result`) and the Python reference (`tests/reference/ref.py`). Every figure comes from the research files (`research/01` to `research/28`), each with a source and quote; never use a figure from memory. If a needed figure is missing or marked UNVERIFIED in research, stop and report it. Choices and their reasons are logged in `docs/decisions.md`; "Homes n" below names the entry "2026-12-10: Homes n" there.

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

## 1. Scope and what is not covered

Covered:

- Filing statuses married filing jointly, single, head of household, married filing separately. Every person on the household's returns lives all year in the same home: New Jersey, New York State outside New York City and Yonkers, New York City (all five boroughs, `research/19` A5), or Yonkers. Age 25 to 64, not claimable as anyone's dependent.
- Married filing separately: the spouses lived together all year in one main home they both maintained (`research/17` scope). So neither spouse is "considered unmarried" (`research/14` S19, S24 7703(b); `research/17` S1, S17). That assumption switches off, on every separate return: head of household, the federal earned income credit and New Jersey's (`research/14` S27 32(d); `research/15` S1 line 58), the federal child and dependent care credit and New Jersey's and New York's IT-216 and 606(c-2) credits (`research/14` S12, S25 21(e); `research/15` S1 line 64; `research/16` S6; `research/18` S17 (c-2)(1)(A)), and the full dependent care FSA exclusion, which drops to the separate-return limit measured against the other spouse's earned income (`research/14` S12 Part III, S25 129). New Jersey's "same main home" halving applies (`research/15` S1 line 40a).
- New Jersey filing status equals the federal status, on the resident NJ-1040 (`research/15` S1, S5) and on the nonresident NJ-1040NR (Homes 1; `research/20` section 6). New York filing status equals the federal status, on IT-203 and IT-201: joint = status 2, single = 1, separate = 3, head of household = 4 (`research/16` S1 item A, S13 651(b); `research/18` S1 item A).
- Tax years 2025 and 2026. New York, New York City and Yonkers 2026 are computed from enacted law and withholding publications and shown as provisional (section 14.10).
- W-2 salary per person (each person works in NY, works in NJ, or has no job). One employer per person. A New York job means all work is physically done in New York; a New Jersey job means all work is physically done in New Jersey (`research/20` section 2b). A New York job may be marked as located in Yonkers: all wages from it are Yonkers wages, with no split by days (Homes 4).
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
| Part-year residents, self-employment, capital losses, tips / overtime / car-loan deductions, multiple employers per person, non-cash and donor-advised-fund gifts, donation carryovers, medical deductions, NJ college / 529 deductions, private disability or family-leave plans | |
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
| Excess New Jersey payroll contributions from two or more employers (NJ-1040NR lines 53 to 55) | one employer per person |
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
| 1 | Any numeric input negative | set to 0, warn. Also applies to `withheld.nyc` and `withheld.yonkers`; their warnings name them `<Spouse tag> New York City withholding` and `<Spouse tag> Yonkers withholding` |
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

Run order: joint and one-person statuses 0, 0b, 1 to 5, 5b, 6 to 12 (16 for hoh), then 17 to 19. Separate: 0, 0b, 1 to 5, 5b, 6 to 11, 13, 14, 15, Allocation (below), default claimants (section 2), 12 per return, then 17 to 19.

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
| AMT (Form 6251) | Line 2a = Schedule A line 7 before the 2026 limitation; the non-itemizer charity amount is not added back |
| AMT and the itemized limitation | Flag `PARAMS[year].fed.amtRemovesItemizedLimitation` (true in 2026; false in 2025, where no limitation exists). When true and the return itemizes: R = the itemized limitation reduction on this return (itemized deductions before the limitation minus Schedule A line 18, raw cents, 0 or more); Form 6251 line 3 = -R, so AMT income = line 1 + line 2a - R (then the separate line 4 add-back). Line 2a stays the full Schedule A line 7, so taxes are added back once and R is removed once. Non-itemizers: no adjustment. Basis: IRC 56(b)(1)(E) "Section 68 shall not apply"; the IRS draft 2026 Form 6251 has no line for it and, followed literally, keeps R in AMT income, so the flag is provisional until the final form (`research/25`). Warning, once per return, when the flag is true, the return itemizes, R > 0 and the tentative minimum tax computed WITHOUT the adjustment (line 3 = 0) exceeds the regular tax it is compared with: `AMT left out the itemized deduction limitation of $<R rounded>, as the law says; the IRS draft 2026 Form 6251 has no line for this and would give a higher tax.` Applies to every filing status, joint included. |
| NIIT (Form 8960) | Line 9b, option "prorate": the post-cap deducted state income tax x (net investment income / AGI) (2026 per the worksheet in `research/09`); "state income tax" here is the line 5a income-tax part above, local taxes included. Option "none": 0 |
| Additional Medicare (Form 8959) | True joint liability; credited against the amount withheld, 0.9% of each spouse's Medicare wages over $200,000 |
| Child tax credit (Schedule 8812) | Child tax credit + other-dependent credit, refundable part (ACTC). Earned income = Form 1040 line 1z |
| Schedule 8812 Part II-B (3+ children) | Additional Medicare component = Form 8959 line 7 (the tax); the subtraction uses Additional Medicare withheld (`research/01` sec 3) |
| Schedule 8812 line 21 | Per spouse, as a W-2 shows them, each rounded half-up to the cent: Social Security tax (6.2% of wages up to the wage base) and Medicare withheld (1.45% of Medicare wages + 0.9% of that spouse's Medicare wages over $200,000). Line 21 = round(the four cent amounts + Form 8959 line 7 - Additional Medicare withheld). No per-spouse whole-dollar rounding |
| EIC | Verified table rule and Worksheet A lookup with the statutory percentages (`research/09`). Couples with no qualifying child can qualify. Earned income = line 1z |
| Form 2441 Part III | Per `research/09` item 10. Lines 18 and 19 use each spouse's box 1 wages (line 26 not yet known). Line 14 = forfeited amount |
| Form 2441 Part II lines 4 and 5 | Each spouse's share of line 1z: box 1 plus line 26 for the FSA spouse |
| Total tax | `fed_total_tax` = regular tax + AMT - nonrefundable credits (floored at 0) + NIIT + Additional Medicare - ACTC - EIC. May be negative |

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
| 2026 | Provisional; the engine warns `Provisional: NY 2026 forms not yet published; NY 2026 computed from enacted law.` and the page shows "provisional: NY 2026 forms not yet published" |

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
| `fed_balance` | `fed_total_tax` - `fed_withheld` - `fed_addl_medicare_withheld` (positive = owed, negative = refund) | same, per return | same, per return |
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

Result: `{ filingStatus, home, values: {...}, warnings: [strings], detail }`, plus `returns` for separate. `filingStatus` is the status used after section 3 check 0; `home` is the home used after check 0b. The engine's `detail` holds free-form intermediate form lines for audit; the reference need not return it, except `detail.pairChoice` for separate (below). All amounts are whole dollars except `ny_income_pct`, `nj_nr_income_pct` and `effective_rate` (fractions, 4 decimals). Booleans are marked. Every key exists at every home; the "NJ home value" or "NY home value" columns below say what it holds there.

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

One-person statuses: `values` has every key above with the same meaning for one person. Every `_b` key (`ss_b`, `medicare_b`, `ny_sdi_b`, `ny_pfl_b`, `nj_ui_b`, `nj_tdi_b`, `nj_fli_b`, `fed_wages_b`, `ny_source_wages_b`, `nj_wages_b`, `hsa_b`, `health_fsa_b`, `yonkers_wages_b`) is 0.

Separate:

- `returns`: array of two objects, `returns[0]` for Spouse 1 and `returns[1]` for Spouse 2. Each is `{ spouse: 0 or 1, values: {...} }` where `values` has every key of a one-person result for that spouse's returns. Per-spouse keys keep the household suffix: in `returns[0].values` the `_a` keys hold Spouse 1's amounts and every `_b` key is 0; in `returns[1].values` the reverse. `payroll_total`, `total_tax`, `gross_income`, `take_home`, `effective_rate`, `donation_savings` are that return's (section 5 rounding; `donation_savings` from the same household rerun, per return).
- `values` (household):

| Keys | Household value |
|---|---|
| Every whole-dollar amount key not listed below (all `fed_`, `ny_`, `nyc_`, `yonkers_`, `nj_` amounts, payroll keys, `nj_income_taxed_by_ny`, `investment_income`, `hsa_total`, `health_fsa_total`, per-spouse display keys) | returns[0] + returns[1] |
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

"P" in a table below marks a 2026 value that rests on statute, a withholding publication, or a derived figure, and so carries a provisional flag (`PARAMS[2026].ny.provisional`, `PARAMS[2026].nyc.provisional`, `PARAMS[2026].yonkers.provisional`, all true; 2025 false). The calculation warns once, when the flag is true and the part is computed: `New York City 2026 tax is provisional: 2026 forms not yet published.` and `Yonkers 2026 tax is provisional: 2026 forms not yet published.` For New York State the calculation warns only on an IT-203 (section 8A); no New York State provisional warning is emitted for IT-201, where the page carries the note (Homes 28).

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

No status-dependent payroll parameter. HSA limits do not depend on status; a one-person status reads the same `hsa.selfOnly` / `hsa.family` / `hsa.catchUp` values (`research/14` S18).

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
