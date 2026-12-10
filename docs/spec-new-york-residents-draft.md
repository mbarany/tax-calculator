# Tax calculator rules: where the household lives (DRAFT delta to `docs/spec.md`)

Status: draft for review. Nothing here is built. This file is the complete delta that adds a home location (New Jersey, New York State outside New York City and Yonkers, New York City, Yonkers) and a Yonkers work location to the rules in `docs/spec.md`, which since 2026-12-10 include the filing statuses single, head of household and married filing separately (called "the filing-status rules" below; the choices behind them are the 2026-12-10 entries in `docs/decisions.md`). It follows the same section numbers so it can be merged section by section. Where a section is not repeated here, it applies unchanged to every home.

How to read it:

- "NJ home" means `home` "NJ" or missing: today's rules plus the filing-status rules. Results must not change by a cent unless a new input key is used (section 13 invariant 1).
- "NY home" means `home` "NY", "NYC" or "Yonkers". "NYC home" and "Yonkers home" name one city. "NYS home" means `home` "NY" (New York State outside both cities).
- "Return" has the meaning of the filing-status rules: one set of returns for the people on it. Joint and one-person statuses build one return; separate builds two.
- "Yonkers worker" means a person with `workState` "NY" and `workInYonkers` exactly `true` (section 3).
- Citations: `research/18 S13` means research file 18, source S13. `research/19 S1 line 55` names the quoted line.
- `[OPEN n]` marks a rule recommended here where the research is silent, contradictory, rests on unpublished 2026 forms, or allows two readings. Item n is in `docs/spec-new-york-residents-questions.md`. Items 1 to 4 need the owner; items 5 on are technical.
- Amounts are whole dollars, rounded half up, unless a row says otherwise. "round" means that rule; "round4" means round half up to 4 decimals.

## Contents

1. Scope and what is not covered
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

Covered (adds to `docs/spec.md` section 1):

- Every person on the household's returns lives all year in the same home: New Jersey (today), New York State outside New York City and Yonkers, New York City (all five boroughs, `research/19` A5), or Yonkers. All four filing statuses, tax years 2025 and 2026.
- Each person works in New York, in New Jersey, or does not work (today). A New York job may be marked as located in Yonkers: all wages from it are Yonkers wages (no split by days) [OPEN 4].
- A New York job means all work is physically done in New York; a New Jersey job means all work is physically done in New Jersey (today's meaning, now also used for New York residents working in New Jersey; `research/20` section 2b).

Returns built (in addition to the federal return(s) and payroll, which are unchanged):

| Home | New York | New York City | Yonkers | New Jersey |
|---|---|---|---|---|
| NJ | IT-203 per the filing-status rules (when a person on the return works in New York), plus Y-203 for each Yonkers worker, added to IT-203 line 53 | none | Y-203 only | NJ-1040 per return (today), with Schedule NJ-COJ crediting New York and Yonkers tax (section 9A) |
| NY | IT-201 per return, always (section 8B), with IT-112-R when the return has an NJ-1040NR | none | Y-203 for each Yonkers worker, on IT-201 line 56 | NJ-1040NR per return that has a person working in New Jersey (section 9B) |
| NYC | IT-201 as NY home | IT-201 lines 47 to 54 and the city credits, per return (section 8D) | Y-203 for each Yonkers worker, on IT-201 line 56 | as NY home |
| Yonkers | IT-201 as NY home | none | resident surcharge, IT-201 line 55, per return; no Y-203 (residents do not owe it) | as NY home |

Separate filers at a NY home: one IT-201 per spouse, always, even for a spouse with no income; one NJ-1040NR per spouse who works in New Jersey; Y-203 per Yonkers worker on that worker's own return.

Order of computation per pass of the fixed-point loop (`docs/spec.md` section 6 "Federal and state loop"; separate: both returns in one loop as in `docs/spec.md` section 1):

| Step | NJ home | NY home |
|---|---|---|
| 1 | Federal return(s): every federal line that does not read a state or local tax or federal tax (AGI, EIC, Form 2441 expense lines and line 26, Schedule A line 11). The Form 2441 credit allowed is a step 5 value | same |
| 2 | IT-203 (today and the filing-status rules) | NJ-1040NR (section 9B). It reads no other return |
| 3 | Y-203 for each Yonkers worker and the cap (section 8E.2), which reads step 2 and the resident-basis credits of section 8E.3 | IT-201 lines 1 to 40, then IT-112-R (reads step 2 and IT-201 lines 33, 39, 40), then lines 41 to 46, then lines 63 to 65 (IT-215 reads IT-112-R line 30) (section 8B, 8C). Separate: the New York pair rule (section 8B) runs both cases for both returns through step 4, then chooses |
| 4 | NJ-1040 with Schedule NJ-COJ (reads steps 2 and 3) | NYC home: city lines (section 8D). Yonkers home: surcharge (section 8E.1). Then Y-203 and its cap (section 8E.2) |
| 5 | Federal Schedule A, tax and credits, reading the state and local taxes of this pass for any blank jurisdiction (section 6) | same |

Values that read a later step use the previous pass, as today: IT-196 line 5 reads the previous pass's state and local income taxes for a blank jurisdiction (first pass: withholding entered, computed taxes 0); the New Jersey care credit reads the previous pass's federal care credit (first pass 0).

NJ home: today's order and today's stop rule exactly (same values compared, same iteration limit), with the step 3 values added only when the return has a Yonkers worker. NY home: stop when a pass reproduces, per return, `ny_tax`, `nyc_tax`, `yonkers_tax`, `nj_total_tax`, `fed_total_tax`, the federal care credit allowed, Schedule A line 5a and (separate) both pair choices of the previous pass. Iteration limit and non-convergence handling as today and the filing-status rules [OPEN 25]. `detail.iterations` is not part of the contract.

Not covered (update the page's "Not covered" note):

| Item | Note |
|---|---|
| Spouses with different homes, part-year residents, moving during the year (including between a city and the rest of the state) | one home for the whole household all year (`research/19` A5; `research/18` section 7) |
| Yonkers job partly outside Yonkers, Yonkers days allocation (Y-203 Schedule A), START-UP NY wages, Yonkers self-employment | a Yonkers job counts all its wages as Yonkers wages [OPEN 4] |
| New York resident working from home for a New Jersey employer (New Jersey's convenience rule) | a New Jersey job means all work physically in New Jersey (`research/20` S8, open question 5; `research/18` open question 8) |
| Interest on U.S. Treasury bonds (subtracted by New York) and other states' municipal bond interest (added by New York) | all interest is treated as ordinary bank interest taxed by New York [OPEN 2] |
| New York real property tax credit (IT-214), STAR credit and reconciliation, college tuition credit, noncustodial parent credit, sales and use tax line, New York City unincorporated business tax and pass-through entity tax credits, MCTMT (self-employed only), Charitable Gifts Trust Fund | `research/18` sections 1 and 4.5; `research/19` A2g, A4 |
| Excess New Jersey payroll contributions from two or more employers (NJ-1040NR lines 53 to 55) | one employer per person, as today |
| Being someone else's dependent (New York item C) | assumed No, as today |

Remove "Yonkers" from the first row of today's Not covered table and the row "Yonkers nonresident earnings tax" from the filing-status rules' table.

## 2. Inputs

New keys. Every existing key keeps its type and default.

| Key | Type | Default when missing | Meaning |
|---|---|---|---|
| `home` | "NJ", "NY", "NYC", "Yonkers" | "NJ" | Where the household lives all year. "NY" means New York State outside New York City and Yonkers. Matched exactly, case-sensitive ("nyc" is unknown). Any other value: "NJ", with warning (section 3 check 0b) [OPEN 24] |
| `spouses[i].workInYonkers` | bool | false | The New York job is located in Yonkers. Counts only when exactly `true` and `workState` is "NY" |
| `spouses[i].withheld.nyc` | number or null | null | New York City income tax withheld (W-2 box 19, locality "NYC", `research/19` S27) |
| `spouses[i].withheld.yonkers` | number or null | null | Yonkers income tax withheld (W-2 box 19, locality "Yonkers", `research/19` S27) |

Changed meaning of existing keys:

| Key | NJ home | NY home |
|---|---|---|
| `propertyTax` | property tax paid on the New Jersey home (today) | property tax paid on the New York home, after any New York STAR credit or property tax rebate received (IT-196 line 6 is reduced by them, `research/18` S5) |
| `spouses[i].withheld.ny` | New York State tax withheld (today) | same |
| `spouses[i].withheld.nj` | New Jersey tax withheld (today) | same, from the New Jersey job |
| `spouses[i].workState` "NJ" | works in New Jersey (today) | works in New Jersey: files NJ-1040NR |

Rows added to the dependent age table of `docs/spec.md` section 2 (age at December 31):

| Rule | Who counts |
|---|---|
| Empire State child credit, 1,000 amount | 3 or younger ("under 4", IT-213 lines 1, 2) |
| Empire State child credit, older amount | 4 to 16 (IT-213 lines 3, 4) |
| New York City care credit young-child share | under 4 |
| 2026 New York care credit (606(c-2)) | under 13 |

The page's "Under 6" group sends age 3, which is inside the new age 4 test, so the page must split it (section 11 Page).

How each status reads the new keys: as the filing-status rules read `withheld` (joint: household; one-person: `spouses[0]` only; separate: each spouse's own). `spouses[1].workInYonkers` is ignored for one-person statuses like every `spouses[1]` key.

## 3. Validation and clamps

Same order and checks as today and the filing-status rules, with these additions:

| # | Check | Action |
|---|---|---|
| 0b (new, after check 0) | `home` not one of the four values | use "NJ", warn `Unknown home "<value>"; New Jersey used.` [OPEN 24] |
| 1 | Negatives | also applies to `withheld.nyc` and `withheld.yonkers` |
| 5b (new, after check 5) | `workInYonkers` exactly `true` and `workState` not "NY" | ignore it, warn `<Spouse tag> has a Yonkers job marked but does not work in New York; ignored.` [OPEN 24] |
| 17 (new) | NYC home is false and any `withheld.nyc` above 0 | warn once `New York City tax withheld, but the household does not live in New York City; it is all refunded.` Numbers unchanged |
| 18 (new) | Any `withheld.yonkers` above 0 on a return with no Yonkers tax (not a Yonkers home and no Yonkers worker on that return) | warn once `Yonkers tax withheld, but nobody on this return owes Yonkers tax; it is all refunded.` Numbers unchanged |
| 19 (new, last) | NY home, any `withheld.nj` above 0 on a return with no NJ-1040NR | warn once `New Jersey tax withheld, but nobody on this return works in New Jersey; it is all refunded.` Numbers unchanged [OPEN 22] |

`workInYonkers` at a Yonkers home is valid and has no effect (residents owe the surcharge, not the earnings tax; `research/19` implementation note 9). No warning.

Existing warnings at a NY home: today's `NY withholding entered but neither spouse works in NY; NY amounts shown as 0.` never fires (every NY-home return has an IT-201). The filing-status rules' separate-filer warning reads, at a NY home, `Filing separately while living together: no earned income credit and no child and dependent care credit.` (no New Jersey child tax credit exists on an NJ-1040NR). Every other warning is unchanged.

## 4. Wage definitions

Unchanged per person (`docs/spec.md` section 4; `research/18` S2 line 1, S14: no New York addition for a private employee's 401(k), section 125 items or payroll HSA; `research/20` section 2a: NJ-1040NR uses today's New Jersey wage). Named wage measures used below, per person, after all clamps:

| Measure | Definition | Used by |
|---|---|---|
| Federal wages | box 1 plus Form 2441 line 26 for the dependent care FSA spouse (today's `fed_wages_x` raw amount) | IT-201 line 1, IT-112-R column B, Y-203 line 1, earned income for New York care credits |
| NY source wages | NJ home: today. NY home: federal wages of every person who works (a resident is taxed on all wages) | display key, IT-203 (NJ home only) |
| NJ wages | gross minus 401(k) (today) | NJ-1040, NJ-1040NR column A, Schedule NJ-COJ |
| Yonkers wages | federal wages of a Yonkers worker at a home other than Yonkers; else 0 [OPEN 7] | Y-203 line 1 |

## 5. General rounding rules

Same rules. New lines:

| Line | Value per return |
|---|---|
| IT-201 line 1 | Form 1040 line 1z of the return (same number) |
| IT-201 lines 19, 33 | federal AGI (`fed_agi` of the return); line 33 = line 19 (no in-scope addition or subtraction, `research/18` section 1, [OPEN 2]) |
| IT-112-R line 22 column B | round(raw federal wages of the return's people who work in New Jersey) |
| Y-203 line 1 (per person) | round(raw Yonkers wages) |
| NJ-1040NR column A lines 15, 16, 17, 19 | built exactly as NJ-1040 lines 15, 16a, 17, 19 of today's resident return for the people and income on the return, so line 29 column A equals the resident line 29 for the same people (`research/20` section 2) |
| NJ-1040NR line 15 column B | round(raw NJ wages of the return's people who work in New Jersey) |
| Schedule NJ-COJ Yonkers lines (NJ home) | section 9A |

Worksheet rule for every new worksheet (IT-201 tax computation worksheets, IT-196 worksheets, IT-213, IT-215, IT-216, IT-270, IT-112-R, Y-203, NYC care credit Worksheet 2, Yonkers worksheet): keep cents inside a worksheet; round to whole dollars each line the form says to enter on the return or on a filed credit form line; ratios round4 where the form says so. This is today's IT-203 rule (`research/16` implementation note 6; `research/18` open question 6) [OPEN 21].

## 6. Federal rules

Forms and rules unchanged for every home (`research/18` Answer 1: New York starts from federal AGI). One definition changes:

| Topic | Rule |
|---|---|
| State and local income tax paid (the income-tax part of Schedule A line 5a and of IT-196 line 5; both lines still add the people's employee state payroll contributions and round the total once, as today, `docs/spec.md` section 5) | Per return: NY withheld + NYC withheld + Yonkers withheld + NJ withheld of the people on the return. A jurisdiction whose entries are all null on that return uses its computed tax floored at 0: New York `ny_tax`, New York City `nyc_tax`, Yonkers `yonkers_tax`, New Jersey `nj_total_tax` (NJ-1040 or NJ-1040NR) [OPEN 23]. The new jurisdictions are local income taxes and belong on line 5a (`research/19` S27, A3 consequence; `research/18` S4 line 5) |
| NIIT line 9b, option "prorate" | "state income tax" in the formula means the line 5a income-tax part above, local taxes included |
| Federal and state loop | adds the new returns (section 1 order) |

With every jurisdiction's withholding entered as a number, federal results do not depend on `home` (section 13 invariant 6).

Separate filers: the filing-status rules' federal pair rule stands. No New York or New Jersey amount at a NY home reads the federal itemizing choice (IT-196 line 16 copies Schedule A line 11 whatever the choice, `research/18` S5), so comparing federal tax alone is still complete.

## 7. Payroll rules

Unchanged. Contributions follow `workState`, never `home`: a New York resident working in New Jersey pays New Jersey unemployment, workforce, disability and family leave, and no New York disability or paid family leave; a New Jersey job's coverage does not depend on residence (`research/18` S33, S37, section 6; `research/20` S5 43:21-19 (i)(2), (5), 43:21-27 (b), S18, section 7). `workInYonkers` has no payroll effect. No New York City or MCTMT payroll tax is withheld from employees (`research/19` S16, S17, A4).

## 8. New York rules

### 8A. Nonresident return IT-203 (NJ home)

Unchanged (today and the filing-status rules), plus IT-203 line 53: the return's Yonkers earnings tax (section 8E.2) for Yonkers workers on the return (`research/16` S1 line 53, S7, section 7; `research/19` S24). Line 53 is reported as `yonkers_earnings_tax`, not inside `ny_tax`.

### 8B. Resident return IT-201 (NY home)

Every NY-home return has an IT-201. Status numbers and status amounts as `docs/spec.md` section 8 (`research/18` S1 item A). Each line, in order:

| Line | Rule | Source |
|---|---|---|
| 1 | Form 1040 line 1z of the return | `research/18` S2 lines 1-19 |
| 19 | federal AGI of the return | `research/18` S1 |
| 20 to 32 | 0 (no in-scope addition or subtraction) [OPEN 2] | `research/18` section 1, S14 |
| 33 New York AGI | line 19 | `research/18` S1 |
| 34 deduction | larger of the status standard deduction and IT-196 line 49, ties and IT-196 exactly as today's IT-203 (IT-196 lines 5 to 49, `docs/spec.md` section 8, with line 5 per section 6 above). Separate: the New York pair rule below | `research/18` S2 line 34, S4, S5, section 2.2 |
| 35 | max(0, line 33 - line 34) | `research/18` S1 |
| 36 | 1,000 x dependents on the return | `research/18` S1, S24 |
| 37, 38 taxable income | max(0, line 35 - line 36), the same number on both lines (form: "Enter this amount on both line 37 and line 38") | `research/18` S2 lines 37-38 |
| 39 tax | today's IT-203 base-tax method for the status (Tax Table emulation, rate schedule, or tax computation worksheets, chosen by line 33 and line 38 in place of IT-203 lines 32 and 37). Same function, same parameters, same 2026 choices | `research/18` S2 line 39, section 3; `research/16` section 2 |
| 40 household credit | min(table amount, line 39); table by status, income and household size exactly as the IT-203 household credit of the filing-status rules (Table 1 single, Table 2 joint and hoh, Table 3 separate on combined federal AGI of both spouses and dependents on both returns + 2) | `research/18` S2 line 40, section 4.1 |
| 41 resident credit | IT-112-R line 34 (section 8C); 0 when the return has no NJ-1040NR | `research/18` S2 line 41, S13 |
| 42 | 0 | `research/18` section 1 |
| 43 | line 40 + line 41 | IT-201 line 43 "Add lines 40, 41, and 42" |
| 44 | max(0, line 39 - line 43) | `research/18` S1 |
| 46 | line 44 (line 45 is 0) | `research/18` S1 |
| 63 Empire State child credit | section 8B.1 | `research/18` S6, S7, S16, S25 |
| 64 state child and dependent care credit | 2025: section 8B.3; 2026: section 8B.4 | `research/18` S10, S11, S17 |
| 65 earned income credit | section 8B.2 | `research/18` S8, S9, S20 |

`ny_tax` (NY home) = line 46 - line 63 - line 64 (state part) - line 65. May be negative (refundable credits, `research/18` section 1 "Result for the calculator").

Line 40 (and city line 48) is entered on the form at the full table amount, and lines 44 and 49 floor at 0 ("if line 43 is more than line 39, enter 0"). The draft caps line 40 at line 39 and line 48 at line 47a instead; every result is the same (IT-112-R line 25, IT-215 line 15 and IT-270 read only values that the cap leaves unchanged), and `ny_household_credit` / `nyc_household_credit` report the capped amount.

Remaining IT-201 lines (2025 IT-201 pages 3 and 4, checked line by line). Lines 2 to 18 are not built (nothing reads them; IT-112-R uses the totals). Lines that are 0 in scope: 42, 45, 50, 51, 53, 54a to 54e (MCTMT, self-employment only), 57, 59 (sales and use tax, "do not leave blank": 0), 60, 66, 67, 68, 71, 75. Derived lines: 49 = max(0, 47a - 48); 52 = 49; 54 = 52; 58 = 54 + 55 + 56 (form: "add lines 54 and 54e through 57"); 61 = 62 = 46 + 58; lines 63, 64, 65, 69, 69a, 70, 70a are all in the payments block (refundable in full; line 76 "add lines 63 through 75"); lines 72 to 74 are the withholding of section 10. The split into `ny_tax`, `nyc_tax` and `yonkers_tax` is a presentation of line 62 less the refundable credits (section 13 invariant 15).

New York pair rule (separate, NY home): both spouses always have an IT-201, so the both-itemize-or-neither rule always applies (`research/18` S2 line 34, S5; `research/16` S15) [OPEN 14]. Each pass computes both returns twice, (a) both standard, (b) both itemize (IT-196 line 49 each, even when smaller), each case carried through sections 8B to 8E for both returns. Choose the case with the lower sum over both returns of `ny_tax` + `nyc_tax` + `yonkers_tax`. Equal: (a). Independent of the federal choice [OPEN 14].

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

Separate: each return counts its own claimed children, threshold 55,000 (`research/18` S16 (C)(iii)). NJ home: 0 (full-year residents only, `research/18` S7, S25).

#### 8B.2 Earned income credit (IT-215), refundable

L12 = round(0.30 x federal EIC of the return); Worksheet B line 5 = max(0, line 39 - IT-112-R line 30); L15 = min(Worksheet B line 5, line 40); credit = max(0, L12 - L15) (`research/18` S8, S9 "Enter the amount from Form IT-112-R ... line 30", section 4.3) [OPEN 13]. Federal EIC 0 (including every separate return, filing-status rules) gives 0. The investment income gate is the federal one (`research/18` S8 line 2). Refundable in full (`research/18` S20).

#### 8B.3 Child and dependent care credit, 2025 (IT-216), refundable

Today's IT-216 computation (`docs/spec.md` section 8, by status: separate 0, one-person line 7 = own earned income), with line 9 = IT-201 line 19 and line 13 = IT-201 line 33; earned income = each person's federal wages (`research/18` S10, S11 "the amount shown on Form IT-201, line 1"). Line 14 is IT-201 line 64 (state part) and is paid in full (`research/18` S26 "full-year residents ... fully refundable").

#### 8B.4 Child and dependent care credit, 2026 (Tax Law 606(c-2)), refundable

Applies when `PARAMS[year].ny.care.standalone` is true (2026). NJ home: 0 (resident only, as today).

| Step | Rule | Source |
|---|---|---|
| Eligible | NY home, status not separate (separate filers here are not "considered unmarried") | `research/18` S17 (c-2)(1)(A) |
| Qualifying individuals | dependents on the return under 13 | S17 (B) |
| Expenses | E = max(0, `childcare` on the return - dependent care FSA amount after clamps); amounts paid from a dependent care account are excluded (statute text: "paid from funds provided by a government entity, dependent care account") | S17 (D)(ii) |
| Cap | min(E, cap by count: 3,000 / 6,000 / 7,500 / 8,500 / 9,000 for 1 / 2 / 3 / 4 / 5+), then not above earned income: one person's federal wages; joint: the lesser of the two spouses' federal wages. No earned income deemed for a non-working spouse [OPEN 6] | S17 (D)(iii), (C) |
| Percentage | p = max(0.04, 0.55 - 0.0000025 x max(0, line 33 - 15,000)), not rounded [OPEN 6]. The statute says "twenty-five hundred thousandths of a percentage point for each dollar", that is 0.00025 points = 0.0000025 as a fraction; the State Comptroller's SFY 2027 Executive Budget report, p.13 Figure 11, states "phased down to 4 percent for incomes of $219,000 or more" (https://www.osc.ny.gov/files/reports/pdf/sfy-2027-executive-budget-report.pdf), which only this reading gives | S17 (E) |
| Credit before reduction | round(capped expenses x p) | S17 (3) |
| High-income reduction | 20 x floor(max(0, line 33 - 750,000) / 1,000) [OPEN 6] | S17 (3) |
| Credit | max(0, credit before reduction - high-income reduction) | |

No dependent under 13: 0.

### 8C. Resident credit for tax paid to New Jersey (IT-112-R)

Computed on an IT-201 whose return has an NJ-1040NR (section 9B). Separate: only on the return of the spouse who files the NJ-1040NR (`research/18` S13). Whole dollars.

| Line | Rule | Source |
|---|---|---|
| 22 column A | IT-201 line 33 | `research/18` S12, S13 line 20 |
| 22 column B | round(raw federal wages of the return's people who work in New Jersey). Interest, dividends and gains never count. Section 125 amounts New Jersey taxes but New York does not are left out because the measure is federal wages [OPEN 12] | `research/18` S13 "Do not enter in column A or B any income that is taxable to the other taxing authority but not taxable to New York State", S30 |
| 24 | New Jersey tax imposed after New Jersey credits, less the New Jersey tax on income New York does not tax: round(L47 x min(1, line 22 column B / NJ-1040NR line 29 column B)), L47 = NJ-1040NR line 47 of the return (`nj_total_tax`, at least 0); L47 when line 29 column B is 0. This removes the New Jersey tax on New Jersey wages New York does not tax (health premiums, health FSA, payroll HSA, dependent care FSA) [OPEN 26] | `research/18` S13 line 24; IT-112-R-I 2025 p.2 line 24: "Do not include use tax or the tax on income that is taxed by the other taxing authority but is not taxed by New York State" (https://www.tax.ny.gov/pdf/2025/inc/it112ri_2025.pdf) |
| 25 | IT-201 line 39 - line 40 | S13 line 25 |
| 26 | round4(column B / column A); 0 when column A is 0 [OPEN 13]; not capped at 1 | S13 line 26 |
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
| 47a tax | line 47 under 65,000: Tax Table emulation; else round(schedule(line 47)). Schedule by status (single and separate share one; joint; hoh), published whole-dollar bases (section 14.5). No worksheet, no recapture, no AGI test | `research/19` S1 line 47a, p.40, S2 |
| Tax Table emulation | bands [0, 18), [18, 25), [25, 50), [50, 100), then 50 wide ("at least / but less than") up to 65,000; tax = round(schedule(band midpoint)), midpoint = (band start + band end) / 2, published bases. Reproduces all 1,302 rows x 3 columns of the 2025 table | `research/19` S2 reproduction check, implementation note 2 |
| 48 household credit | min(table amount, line 47a). Table 4 single (federal AGI), table 5 joint and hoh (federal AGI; size = dependents + 2 joint, + 1 hoh), table 6 separate (federal AGI of both spouses, dependents on both returns + 2) | `research/19` S1 line 48, A2a |
| 49, 52, 54 | line 54 = max(0, line 47a - line 48) (lines 50, 51, 53 are 0) | `research/19` S1b, implementation note 4 |
| 69 school tax credit, fixed | 63 (single, hoh, separate) or 125 (joint) when federal AGI of the return is at most 250,000, else 0 (the form's "income" is federal AGI minus taxable IRA distributions; no IRA input, so federal AGI). Separate: own federal AGI [OPEN 18] | `research/19` S1 line 69, A2b |
| 69a school tax credit, rate reduction | when line 47 at most 500,000: line 47 at most T1: round(0.00171 x line 47); else round(base + 0.00228 x (line 47 - T1)); T1 / base by status (section 14.5). Else 0 | `research/19` S1 line 69a, A2c |
| 70 city earned income credit | round(federal EIC x rate(IT-201 line 33)), rate per section 14.5; 0 when federal EIC is 0 | `research/19` S3, A2d |
| 64 city part (IT-216 line 24), 2025 | when federal AGI at most 30,000 and the return has a dependent under 4 and a state care credit above 0: L4 = round4(min(1, E4 / E)), E = IT-216 line 3a (total expenses), E4 = IT-216 line 23 ("the portion of the total expenses from line 3a that was paid for children under 4 years old"; IT-216-I Worksheet 2 line 4 "Divide line 2 by line 3"). The input holds one childcare total, so expenses are assumed split equally among the return's dependents under 13: E4 / E = dependents under 4 / dependents under 13 [OPEN 15]; L5 = state credit (IT-216 line 14) x L4, cents kept; L7 = round(L5 x pct(federal AGI)), pct per section 14.5; else 0 | `research/19` S4 Worksheet 2, A2e |
| 64 city part, 2026 | same steps with the 2026 state credit (section 8B.4) as L1, same percentage table [OPEN 16] | `research/19` S9 |
| 70a income tax elimination credit | section 8D.1 | `research/19` S5, S7, S8 |

`nyc_tax` = line 54 - line 64 city part - line 69 - line 69a - line 70 - line 70a. May be negative.

The New York resident credit (IT-112-R) never applies to any city line (`research/19` A3). A city resident who works in Yonkers also owes the Yonkers earnings tax, with no credit between the two (`research/19` B3).

#### 8D.1 Income tax elimination credit (IT-270)

| Step | Rule | Source |
|---|---|---|
| Gates | at least one dependent on the return; `investment_income` of the return at most 10,000; line 54 above 0; otherwise 0 | `research/19` S5 lines A to E, S8 (D) |
| Threshold | by table (joint table; single, hoh and separate table) and number of dependents on the return, section 14.5. Separate: own return's federal AGI and dependents [OPEN 18] | S5 line 2, S8 (B) |
| Excess | max(0, federal AGI - threshold); above 5,000: credit 0 | S5 line 3 |
| Fraction | round4((5,000 - excess) / 5,000) | S5 line 5 |
| Base | line 54 - line 64 city part - line 70; at most 0: credit 0 [OPEN 18] | S5 lines 6 to 10 |
| Credit | round(base x fraction) | S5 line 11 |

### 8E. Yonkers

#### 8E.1 Resident surcharge (Yonkers home, IT-201 line 55)

Per return. m = IT-201 line 46 - line 63 - line 64 (state part) - line 65 (worksheet lines c, f, g, h, i, k are 0 in scope; h is 0 because a Yonkers resident is not a city resident). Line 55 = round(max(0, m) x `yonkers.surchargeRate`) when line 46 is above 0, else 0 [OPEN 8] (`research/19` S1 line 55, B1, implementation note 8). The New York resident credit lowers it through line 46.

#### 8E.2 Nonresident earnings tax (Form Y-203)

For each Yonkers worker at a home other than Yonkers, on that person's return (`research/19` S23, B2; `research/16` S7):

| Line | Rule |
|---|---|
| 1, 3, 3b | round(raw Yonkers wages) |
| 4 exclusion (12 months) | line 3b at most 10,000: 3,000; at most 20,000: 2,000; at most 30,000: 1,000; above 30,000: 0 |
| 5 | max(0, line 3b - line 4) |
| 6 | round(line 5 x `yonkers.earningsRate`) |

Return total before the cap: sum of line 6 over the return's Yonkers workers (joint: both spouses' Y-203 added, `research/19` S23). Cap: the return's Yonkers earnings tax = min(that sum, C), where C is the surcharge the return would owe as Yonkers residents [OPEN 9]:

| Home | C |
|---|---|
| NY, NYC | the section 8E.1 formula applied to this return's own IT-201 (h = 0) |
| NJ | the section 8E.1 formula applied to the resident-basis IT-201 of section 8E.3 [OPEN 10] |

When the cap reduces the tax, warn `Yonkers earnings tax reduced to $<amount>, the most a Yonkers resident would pay.` (`research/19` S23 "Limitation on tax").

#### 8E.3 Resident-basis IT-201 for the Yonkers cap (NJ home only) [OPEN 10]

Built from values the NJ-home return already has, on the same federal return and the same IT-196:

| Line | Value |
|---|---|
| 33 | federal AGI of the return (IT-203 line 32 federal column; no New York adjustment in scope). Read by 8B.4 in 2026 |
| 39 | `ny_tax_before_credits` of the return (today's IT-203 resident-basis tax; the same function as IT-201 line 39) |
| 40 | the IT-203 household credit of the return (same table, same cap) |
| 41 | 0. A simplification [OPEN 10]: a resident couple with a New Jersey worker would claim IT-112-R here, so this can only make C higher, never lower (Y-203-I 2025 p.2: "Use the instructions for Form IT-201 to figure your tax liability as a Yonkers resident") |
| 46 | max(0, line 39 - line 40) |
| 63 | section 8B.1 on the return, as if a NY home |
| 64 | 2025: the IT-216 credit of the return (same value as today's); 2026: section 8B.4 as if a NY home |
| 65 | section 8B.2 with IT-112-R line 30 = 0 (same value as today's IT-215 credit) |

The "NJ home: 0" rules of sections 8B.1 and 8B.4 do not apply inside this resident basis.

## 9. New Jersey rules

### 9A. Resident return NJ-1040 (NJ home)

Unchanged, except Schedule NJ-COJ when the return's Yonkers earnings tax (section 8E.2, after the cap) is above 0. New Jersey credits the Yonkers earnings tax: Yonkers is "a political subdivision ... of any state other than New Jersey" (`research/19` S25, B3; S26 "Same Income Taxed by More Than One Jurisdiction").

Let W_NY = today's IT-203 New York column wage amount of the return, L1 = today's NJ-COJ line 1 (`docs/spec.md` section 5), Y = the return's Yonkers earnings tax, T = `ny_tax` of the return.

| Item | Rule |
|---|---|
| Yonkers-taxed income | L1Y = min(round(raw federal wages of the return's Yonkers workers), round(raw NJ wages of the return's Yonkers workers)). Measured before the Y-203 exclusion [OPEN 11]. W_Y = round(raw federal wages of the return's Yonkers workers) |
| New York tax on that income | TY = round(T x L1Y / W_NY); 0 when W_NY is 0 (GIT-3W p.7: "divide the amount of income on line 1 by the total amount of income taxed by that jurisdiction. Apply the resulting percentage to the total tax paid") [OPEN 11] |
| Schedule 1 (income taxed by New York and Yonkers) | line 1 = L1Y; box 9a = TY + round(Y x L1Y / W_Y) (0 for the Yonkers part when W_Y is 0) |
| Schedule 2 (income taxed by New York only) | only when L1 - L1Y above 0: line 1 = L1 - L1Y; box 9a = round(T x (L1 - L1Y) / W_NY), 0 when W_NY is 0 |
| Each schedule | today's NJ-COJ steps on its own line 1 (ratio to line 29 at 7 decimals, limit from line 43, credit = lesser of limit and box 9a). Box 9a is final as given above: today's box 9a proration step (line 1 below the income the other state taxed) is not applied again. T is used as computed (unfloored), as today. Both schedules are computed in both Worksheet I columns, as today's single schedule is |
| `nj_coj_credit` | min(line 43, sum of the schedules' credits) |
| `nj_income_taxed_by_ny` | L1 (unchanged meaning) |

When every New York worker on the return is a Yonkers worker, Schedule 2 does not exist and Schedule 1 is today's schedule with Y added to box 9a (NJ-1040-I 2025: "If you pay tax to two jurisdictions on the same income, and the jurisdictions tax the same amount of income, complete only one Schedule NJ-COJ"). With Y = 0 the rule is today's single schedule. The two-schedule split follows NJ-1040-I 2025 pp.32-33 ("complete a separate Schedule NJ-COJ for each amount") and GIT-3W Example 9 (one schedule for income taxed by both, one for the excess); GIT-3W p.4 counts "a political subdivision (e.g., county or municipality) of any state other than New Jersey" as a jurisdiction.

### 9B. Nonresident return NJ-1040NR (NY home)

One NJ-1040NR per return that has a person with `workState` "NJ". Status: the federal status [OPEN 1]. Separate: one per spouse who works in New Jersey, status 3, own income only; the other spouse files none (`research/20` S5 54A:8-3.1 b., section 6). No return: every `nj_` amount 0 and `nj_uses_property_deduction` false; `nj_withheld` and `nj_balance` per section 10.

| Line | Rule | Source |
|---|---|---|
| 15 to 19 column A | section 5 (NJ wages of every person on the return, wherever they work; interest; ordinary dividends; gains, 0 if negative) | `research/20` S1 line 15, section 2, 2a |
| 15 column B | section 5 (NJ wages of the return's New Jersey workers). Lines 16, 17, 19 column B: 0 | `research/20` S1 lines 16, 17, 19, S5 54A:5-8 |
| 29A, 29B | sum of the column's lines | `research/20` S1 line 29 |
| No-tax threshold | 29A at most the status threshold (10,000 single and separate; 20,000 joint and hoh, the resident `noTaxGrossThreshold`): lines 39, 40, 42 = 0 | `research/20` section 1, S5 54A:2-4 |
| 30, 38 exemptions | the resident NJ-1040 exemption amount for the status and the return's people and dependents (1,000 self, 1,000 spouse on a joint return, 1,500 per dependent, 1,000 per dependent student) | `research/20` section 3, S5 54A:3-1 |
| 39 | max(0, 29A - line 38) | S1 line 39 |
| 40 | the New Jersey resident tax function for the status (Tax Table emulation below 100,000 including the 70,000 to 80,000 correction in the "2, 4, or 5" column; rate schedule at 100,000 and above), whole dollars [OPEN 20] | `research/20` section 4, S2 table rows |
| 41 | round4(29B / 29A); at most 1 in scope | S1 line 41 |
| 42, 47, 49 | round(line 40 x line 41) [OPEN 20]; no credits | S1 lines 42 to 49 |

No property tax deduction or credit, no New Jersey EITC, child tax credit, care credit, or credit for tax paid to other jurisdictions on this return (`research/20` section 5, S3). `nj_total_tax` = line 49.

## 10. Withholding and balances

`docs/spec.md` section 10 and the filing-status rules, per return, with two new jurisdictions:

| Jurisdiction | Tax | Withheld | Balance |
|---|---|---|---|
| New York State | `ny_tax` (IT-203 or IT-201) | today's rule; at a NY home the return always has a New York return | `ny_tax` - `ny_withheld` |
| New York City | `nyc_tax` (0 outside a NYC home) | all entries on the return null: assumed max(0, `nyc_tax`); else round(sum of entries) | `nyc_tax` - `nyc_withheld` |
| Yonkers | `yonkers_tax` = `yonkers_surcharge` + `yonkers_earnings_tax` | same rule with `yonkers_tax` | `yonkers_tax` - `yonkers_withheld` |
| New Jersey | `nj_total_tax` (NJ-1040 or NJ-1040NR) | today's rule. NY home with no NJ-1040NR on the return: round(sum of entries), nulls 0, so a number entered is refunded [OPEN 22] | `nj_total_tax` - `nj_withheld` |

Asymmetry kept on purpose [OPEN 22]: at a NJ home, New York withholding with no New York worker is shown as 0 (today, `docs/spec.md` section 8); at a NY home, New Jersey withholding with no New Jersey worker is refunded and warned (section 3 check 19).

City and Yonkers withholding entered at a home with no such tax is refunded (`research/16` S1: file "to claim a refund of any New York State, New York City, or Yonkers income taxes withheld"). The page labels a balance "assumed" per jurisdiction as today.

## 11. Outputs

Result gains top-level `home` (next to `filingStatus`, not in `values`): the home used after section 3 check 0b. Every existing key keeps its meaning at a NJ home. Separate households: each new amount key is in the "returns[0] + returns[1]" row of the filing-status rules' household table, except the fractions noted.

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
| `nj_wages_a`, `nj_wages_b` | unchanged (each person's wages as New Jersey measures them, any work state; display only) |
| `nj_property_deduction`, `nj_coj_credit`, `nj_property_credit`, `nj_ctc`, `nj_eitc`, `nj_care_credit` | 0 |
| `nj_uses_property_deduction` | false |
| `nj_income_taxed_by_ny` | 0 |

New keys (whole dollars unless noted):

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
| `yonkers_wages_a`, `yonkers_wages_b` | Y-203 line 3b per person; 0 if not a Yonkers worker or Yonkers home (display only) | same rule |
| `yonkers_earnings_tax` | the return's Y-203 total after the cap (IT-201 line 56 or IT-203 line 53) | 0 without a Yonkers worker |
| `yonkers_tax`, `yonkers_withheld`, `yonkers_balance` | section 10 | 0 without a Yonkers worker or entries |

Totals:

| Key | Change |
|---|---|
| `total_tax` | `fed_total_tax` + `payroll_total` + `ny_tax` + `nyc_tax` + `yonkers_tax` + `nj_total_tax` |
| `take_home`, `effective_rate`, `donation_savings`, `gross_income` | today's formulas (they read `total_tax`) |

`detail` adds free-form `it201`, `it112r`, `nyc`, `yonkers`, `nj1040nr` parts, and `pairChoice.ny` for a separate NY-home household.

Page (summary): first question "Where do you live?" with the four homes; the dependent group "Under 6" splits into "Under 4" (sends age 2) and "4 or 5" (sends age 4), both inside today's New Jersey child tax credit age (5 or under) and the federal and care age tests, so NJ-home results do not change, while the Empire State child credit and the city care credit see the age 4 split (section 2); a "This job is in Yonkers" checkbox under a New York job; city and Yonkers withholding fields only when the home or a Yonkers job makes them relevant [OPEN 3]; result sections New York City and Yonkers shown only when not 0; the "Where your income is taxed" table gains New York City and Yonkers columns; the New Jersey column at a NY home shows only New Jersey wages; the line "Taxed by both states" names the state that gives the credit (New York at a NY home). Each new warning needs a `WARNING_REWRITES` and a `WARNING_KINDS` entry.

## 12. Options

Unchanged. `ny2026CharityUsesFederalFloor` also applies to IT-196 line 16 of an IT-201 and of the section 8E.3 resident basis. `niitStateTaxAllocation` per section 6.

## 13. Invariants

Existing invariants hold per return; `ny_source_wages_x` is 0 for a person who does not work in New York at a NJ home only. New:

1. NJ home unchanged: for every input with `home` missing or "NJ", no `workInYonkers` exactly `true`, and no number in `withheld.nyc` or `withheld.yonkers`, every key of today's (and the filing-status rules') `values` is identical, `warnings` are identical, and every new key has its NJ-home value from section 11 (every existing generated household, every vector).
2. `home: "NJ"` and a missing `home` give identical results.
3. No New Jersey return at a NY home without a New Jersey worker: every `nj_` amount except `nj_withheld`, `nj_balance`, `nj_wages_a` and `nj_wages_b` is 0, `nj_nr_income_pct` is null, `ny_resident_credit` is 0.
4. Resident credit bounds: `ny_resident_credit` is at most `nj_total_tax` of the same return and at most IT-201 line 39 - line 40.
5. City and Yonkers zeros: `nyc_tax` and every `nyc_` amount except withheld and balance are 0 unless home is NYC; `yonkers_surcharge` is 0 unless home is Yonkers; `yonkers_earnings_tax` is 0 at a Yonkers home and when no person is a Yonkers worker.
6. Federal independence: with every jurisdiction's withholding entered as a number on every return, every `fed_` value is identical for the four homes.
7. Same state, different city: with all withholding entered, for joint and one-person statuses (separate: only when `detail.pairChoice.ny` is the same at the homes compared, because the pair rule also weighs city and Yonkers tax), NYS home, NYC home and Yonkers home give identical `ny_` values (all IT-201 lines and `ny_tax`); NYS and NYC homes give identical `yonkers_` values.
8. Payroll keys depend only on `workState` and pay inputs, never on `home` or `workInYonkers`.
9. Yonkers earnings tax at most 0.5% of the return's Yonkers wages, and 0 for every person whose Yonkers wages are at most 3,000.
10. `nj_nr_income_pct` is between 0 and 1; NJ-1040NR line 29A equals the NJ-1040 line 29 the same return would have at a NJ home.
11. NY home, joint swap: swapping spouses (all per-person inputs including `workInYonkers` and withholding) leaves every household value identical.
12. NY home, separate swap: the filing-status rules' invariant 3, with the new per-person keys swapped.
13. Refundable credits: `ny_tax` can be below 0 only when `ny_escc` + `ny_care_credit` + `ny_eitc` exceed IT-201 line 46; `nyc_tax` can be below 0 only through lines 64, 69, 69a, 70.
14. NJ home, Yonkers on: when every New York worker on the return is a Yonkers worker, `nj_coj_credit` = min(line 43, limit on L1, `ny_tax` + `yonkers_earnings_tax`).
15. NY home, per return: `ny_tax` + `nyc_tax` + `yonkers_tax` = IT-201 line 62 - (lines 63 + 64 + 65 + 69 + 69a + 70 + 70a), and line 62 = line 46 + line 54 + line 55 + line 56.

Fixed vectors from the research (exact expected values): the four 2025 households of `research/23` (hand-prepared, not official) for every line they list; a NY home with one child aged 4 in 2025 (IT-213 line 4 = 330 before the phase-out); `research/18` worked examples A to I (I under its reading 1, the one the statute's wording and the State Comptroller's report support, section 8B.4); `research/19` worked checks 1 to 14; `research/20` the joint, single-below-100,000 and threshold examples (whole-dollar line 42: 4,185 and 1,781) and the booklet row 39,875 = 628; `research/16` worked number "Yonkers, wages 25,000 = 120".

## 14. Year parameters

Every new amount lives in `PARAMS[year]`, keyed by status where it differs (`byStatus` with `joint`, `single`, `hoh`, `separate`, as the filing-status rules). New groups `nyc` and `yonkers`; New York resident amounts join `ny`; NJ-1040NR reuses `nj`. Code never compares the year and compares `home` only to choose which returns to build. "P" in a table marks a 2026 value that rests on statute, a withholding publication, or a derived figure, and so carries the provisional flag (`PARAMS[2026].ny.provisional`, new `PARAMS[2026].nyc.provisional`, new `PARAMS[2026].yonkers.provisional`, all true; 2025 false). With a flag true and the part computed, warn once: today's New York 2026 provisional warning for IT-201 (same text as for IT-203), `New York City 2026 tax is provisional: 2026 forms not yet published.`, `Yonkers 2026 tax is provisional: 2026 forms not yet published.`

### 14.1 New York resident (IT-201)

Rate schedules, Tax Table method, worksheets, standard deductions, dependent exemption, IT-196 thresholds, household credit tables 1 to 3 and IT-216 2025 tables: the existing `ny` parameters of `docs/spec.md` section 14.2, unchanged (`research/18` sections 2, 3, 4.1 confirm every value; the IT-201-I 2025 prints the same values as the IT-203-I 2025; the 2026 rate schedules, worksheet constants, standard deductions and exemption match the published 2026 IT-2105-I, `research/16` S8; 2026 values P as today, since no 2026 IT-201-I exists).

| Parameter | 2025 | 2026 | Source |
|---|---|---|---|
| `escc.youngChild` (aged 3 or younger) | 1,000 | 1,000 | `research/18` S6, S16 (A), (B), S25 |
| `escc.olderChild` (4 to 16) | 330 | 500 | `research/18` S6, S7, S16 (B), S20, S25 (Department page, updated March 10, 2026; not P) |
| `escc.threshold` joint / single / hoh / separate | 110,000 / 75,000 / 75,000 / 55,000 | same | `research/18` S6 line 7, S16 (C), S25 |
| `escc.rate` (per dollar over, in 1,000 steps) | 0.0165 | 0.0165 | `research/18` S6 line 8, S16 (C) "sixteen dollars and fifty cents" |
| `eitcRate` | 0.30 | 0.30 (P, statute "thereafter") | `research/18` S8, S20 |
| `care.standalone` | false | true | `research/18` S17 606(c)(1) "before January first, two thousand twenty-six", (c-2) |
| `care.caps` 1 / 2 / 3 / 4 / 5+ | (IT-216 tables, today) | 3,000 / 6,000 / 7,500 / 8,500 / 9,000 (P) | `research/18` S17 (D)(iii) |
| `care.maxPct` / `care.startAgi` | n/a | 0.55 / 15,000 (P) | S17 (E) |
| `care.phasePerDollar` | n/a | 0.0000025 (P) | S17 (E) "twenty-five hundred thousandths of a percentage point for each dollar"; State Comptroller SFY 2027 Executive Budget report p.13 Figure 11 (section 8B.4) |
| `care.floorPct` | n/a | 0.04 (P) | S17 (E) |
| `care.highStart` / `care.highPerThousand` | n/a | 750,000 / 20 (P) | S17 (3) |

### 14.2 IT-112-R

| Parameter | 2025 | 2026 | Source |
|---|---|---|---|
| Line 26 decimals | 4 | 4 (P, no 2026 form) | `research/18` S13 line 26 |

### 14.3 New Jersey nonresident (NJ-1040NR)

All from the existing `nj` parameters by status (schedules, Tax Table method and limit, exemptions, `noTaxGrossThreshold` 20,000 joint and hoh / 10,000 single and separate). Same in 2025 and 2026, both published (`research/20` S1, S2, section 4; not P).

| Parameter | 2025 | 2026 | Source |
|---|---|---|---|
| Line 41 decimals | 4 | 4 | `research/20` S1, S2 line 41 |

### 14.4 Yonkers

| Parameter | 2025 | 2026 | Source |
|---|---|---|---|
| `yonkers.surchargeRate` | 0.1675 | 0.1675 (P) | `research/19` S1 line 55 n, S20; 2026 S21 (withholding tables), statute cap 19.25% through 2027 S19 [OPEN 19] |
| `yonkers.earningsRate` | 0.005 | 0.005 (P) | `research/19` S23 line 6, S20, S22; 2026 S21 "has not changed"; `research/16` S20 [OPEN 19] |
| `yonkers.exclusion` (line 3b at most: exclusion) | 10,000: 3,000; 20,000: 2,000; 30,000: 1,000; above: 0 | same (P) | `research/19` S22, S23; `research/16` S7, S20 (2026 withholding bands) |

### 14.5 New York City

Rate schedules (over: base + rate on the excess). 2025 published; 2026 = 2025 by statute (P) [OPEN 16]: Tax Law 1304 Table A applies "For taxable years beginning after two thousand sixteen" and 1304-B adds 14% before 2030 (2.7% x 1.14 = 3.078%); the city's own local law was not read. `research/19` S1 p.40, S10, S11, A1.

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

School tax credits (`research/19` S1 lines 69, 69a, A2b, A2c; 2026 same, P [OPEN 16]):

| Parameter | single, separate | joint | hoh |
|---|---|---|---|
| Fixed amount (federal AGI at most 250,000) | 63 | 125 | 63 |
| Rate reduction T1 / base | 12,000 / 21 | 21,600 / 37 | 14,400 / 25 |
| Rates (first band / above) | 0.00171 / 0.00228 | same | same |
| Eligibility (line 47 at most) | 500,000 | 500,000 | 500,000 |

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

City care credit percentage by federal AGI (`research/19` S4 limitation table, A2e; 2026 P [OPEN 16]): at most 25,000: 0.750; over 25,000 to 30,000 in 200-wide bands ("over / not over"): band k = 0 to 24 (over 25,000 + 200k, not over 25,200 + 200k): 0.735 - 0.030 x k (last band 0.015); over 30,000: 0. Child age: under 4.

Income tax elimination credit thresholds (`research/19` S5 line 2, S8 (B); 2026 from (B)(iii) CPI indexing, derived, P [OPEN 17]):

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

2026 values: `research/19` A2f derived cents, rounded half up to whole dollars [OPEN 17]. Rechecked 2026-12-10: BLS CPI-U all items (series CUUR0000SA0), average September 2024 to August 2025 = 319.205 over September 2023 to August 2024 = 310.955, increase 2.6531%; every value above is the 2025 value x 1.0265312 rounded half up (Tax Law 1310(h)(1)(B)(iii), (3)(A)). The statute names no rounding. Other elimination parameters (both years): investment income limit 10,000, phase-out width 5,000 (`research/19` S5, S8).

### 14.6 Which 2026 values are provisional

| Part | 2026 basis | Flag |
|---|---|---|
| IT-201 rates, worksheets, Tax Table method, standard deduction, exemption, household credit, IT-196 thresholds | statute and the 2026 IT-2105-I; IT-196 line 40 thresholds unknown (`docs/decisions.md` 2026-12-10 entry 10 and Open questions) | P (as today) |
| Empire State child credit | statute and the Department's 2026 web page | not P by itself; shown under the New York provisional note with the rest of IT-201 |
| IT-215 | statute | P |
| 606(c-2) care credit | statute only, no 2026 form; phase-down rate settled by the statute's wording (section 8B.4) | P |
| IT-112-R | statute (Tax Law 620), no 2026 form | P |
| New York City rates, table, household, school, EIC, care percentage | statute plus assumed unchanged city local law; school credits and care table not read for 2026 | P [OPEN 16] |
| Elimination credit thresholds | derived from CPI, not published | P [OPEN 17] |
| Yonkers surcharge and earnings tax | 2026 withholding publication | P [OPEN 19] |
| NJ-1040NR | published 2026 form and instructions | not P |

## 15. Files and verification

Same files. Additions:

- Vectors: section 13 fixed vectors; every row of the 2025 NYC Tax Table (3 columns, `research/19` S2); NYC household credit tables 4 to 6, NYC care table and EIC rate table at every row edge; Y-203 exclusion edges (10,000, 20,000, 30,000 and +1); the 2026 NJ-1040NR table rows read in `research/20` S2.
- Differential generator: new named sets `home-ny`, `home-nyc`, `home-yonkers` (all statuses, workState mixes including New Jersey work, Yonkers workers), `nj-yonkers` (NJ home with one or two Yonkers workers, both one and two NJ-COJ schedules), plus +/- $1 pins at: NYC line 47 65,000; school credit 250,000 and 500,000; NYC care 25,000, 30,000; NYC EIC ramp edges; elimination thresholds and threshold + 5,000; Empire State child credit thresholds and each 1,000 step; 606(c-2) 15,000, 219,000, 750,000; Yonkers 3b edges; NJ-1040NR 10,000 and 20,000. Every existing set must give identical results (invariant 1).
- Outside tools (`research/21` section 6): PolicyEngine-US 2.201.4 or later for IT-201 by status, NYC tax and credits, the Yonkers surcharge (classify its negative surcharges as a tool defect) and the Yonkers earnings tax above $30,000 for New York residents; OpenTaxSolver 2025 for IT-201 and NYC lines 47a, 48, 69, 69a. No tool checks IT-112-R, NJ-1040NR, the Yonkers earnings tax for New Jersey residents or under $30,000, or NJ-COJ with Yonkers; those need hand-prepared returns (`research/21` section 5 items 2, 3, 5, 6).
- Blind hand-prepared returns: per year at least one NYS-home joint household with a New Jersey worker (IT-201, IT-112-R, NJ-1040NR), one NYC-home household with children (city credits including the elimination credit), one Yonkers-home household with refundable credits above the state tax, and one NJ-home household with a Yonkers worker and a New York City worker (two NJ-COJ schedules).
- Export format (`docs/export-format.md` rules, format version up by one): extends the existing `home` field to `"NY"`, `"NYC"`, `"Yonkers"` (older pages refuse such a year, as the format already says); adds `you.workInYonkers` and `spouse.workInYonkers` (only `true` written), `withheld.nyc` and `withheld.yonkers` (money, same shape and placement as today's `withheld.ny`), and `dependents.under4` and `dependents.age4to5`. `dependents.under6` keeps its meaning on import (imported as "Under 4", so NJ-home results of old files do not change); the page no longer writes it. Missing new fields mean today's values, so old files stay valid.
- Docs: every new source goes in `docs/sources.md` and every decision (each closed or recommended `[OPEN n]`) in `docs/decisions.md` (CLAUDE.md hard rules 1 and 2).

## Review log

Adversarial review, 2026-12-10. Scope: every parameter in sections 8 to 9 and 14 against the cited research, then against freshly fetched official documents; every procedural rule against the quoted form text and, where thin, the 2025 forms themselves; a line-by-line walk of IT-201 lines 1 to 76; completeness against `docs/spec.md` and the filing-status rules at each home; the four riskiest items; four 2025 households worked by hand from the forms (`research/23`).

Numbers: every value in sections 8, 9 and 14 and every reused `ny` and `nj` parameter matches its research source (about 460 values counting table cells). Re-opened at the official URL: about 415 values across both years and all four statuses, including all three New York household credit tables, every 2025 and 2026 rate schedule base and worksheet constant (2026 against the published IT-2105-I), standard deductions, IT-196 thresholds, IT-216 tables, Empire State child credit amounts and thresholds, every New York City schedule bracket, household table 4 to 6 cell, school, earned income and care credit value, the 15 elimination thresholds, the Yonkers rates and exclusion bands, the NJ-1040NR thresholds, exemptions and booklet examples; all 1,302 rows x 3 columns of the 2025 New York City Tax Table rebuilt by the draft's rule (0 mismatches); the 2025 NJ-1040NR table equals the resident table on all 2,000 rows. Mismatches: none. The 2026 elimination thresholds were recomputed from BLS CPI-U and all match. Not verifiable: every 2026 IT-201-family form, IT-216-I, IT-270 and Y-203-I still returns 404.

Hand-worked households (`research/23`): (a) single New York City parent, (b) joint New York State home with a New Jersey worker, (c) head of household in Yonkers working in New York City, (d) joint New Jersey home with a Yonkers worker. The draft's rules reproduce every form line of all four, before and after the changes below.

Changes:

1. Section 8C line 24 (error). The draft used the full NJ-1040NR tax. IT-112-R-I 2025 p.2 line 24: "Do not include use tax or the tax on income that is taxed by the other taxing authority but is not taxed by New York State." New Jersey taxes health premiums, health FSA, payroll HSA and dependent care FSA amounts that New York does not, and line 24 is often the smaller limit, so the credit was overstated. Line 24 now prorates the New Jersey tax by line 22 column B over NJ-1040NR line 29 column B, capped at 1; the method is a reading, new `[OPEN 26]`.
2. Section 8D line 64 city part (error in substance). IT-216-I Worksheet 2 line 4 divides expenses for children under 4 (IT-216 line 23) by total expenses (line 3a), not children. The row now states the form's ratio and that the child-count ratio is an assumption of equal expenses per child under 13, because the input has one childcare total. `[OPEN 15]` reframed; its size is up to the whole city credit, not "under $1".
3. Sections 2, 11 and 15, dependent ages (gap that changes results). The page's "Under 6" group sends age 3 for children aged 4 and 5, which gave them the 1,000 Empire State child credit amount instead of 330 (2025) or 500 (2026) and counted them in the city care share. The group splits into "Under 4" and "4 or 5"; age rows added; export fields `dependents.under4`, `dependents.age4to5` added, `dependents.under6` kept for import; fixed vector for a 4-year-old added.
4. Section 1 order table (ambiguity). "IT-201 through line 46, then IT-112-R" could not be built: line 46 depends on line 41, which is IT-112-R line 34, and IT-112-R reads IT-201 lines 33, 39, 40. Now lines 1 to 40, IT-112-R, lines 41 to 46, then 63 to 65. Also stated: Form 2441's credit allowed and IT-196 line 5 read the previous pass, as today; the NJ home keeps today's order and stop rule exactly (protects invariant 1 when the loop hits its limit); the NY-home stop values are named; separate pair cases run through step 4.
5. Section 13 invariant 7 (error). False for separate filers: the pair rule also weighs city and Yonkers tax, so the chosen deduction can differ between homes. Limited to joint and one-person statuses, or separate with the same pair choice.
6. Section 13 invariant 3 (error). Contradicted section 10, which refunds New Jersey withholding entered at a NY home with no New Jersey return. `nj_withheld`, `nj_balance`, `nj_wages_a`, `nj_wages_b` excluded.
7. Section 6 (ambiguity, risk to invariant 1). "The same amount on IT-196 line 5" could be read as dropping state payroll contributions from IT-196 line 5. Now says both lines still add them and round once, as today.
8. Section 9A (ambiguity). Today's NJ-COJ step prorates box 9a again when line 1 is below the income New York taxed, which would prorate New York tax twice; GIT-3W p.7 prorates once. Box 9a amounts are now final; each jurisdiction's tax is prorated by GIT-3W's rule ("divide the amount of income on line 1 by the total amount of income taxed by that jurisdiction"); guards added for zero wages, unfloored `ny_tax`, and both Worksheet I columns. Same results as before in scope (L1Y and L1 equal the federal wage amounts), with sources quoted (NJ-1040-I pp.32-33, GIT-3W pp.4, 7, Example 9).
9. Section 8B (gap). IT-201 lines 43 to 76 walked line by line: lines 37 and 43 added; lines that are 0 and the derived lines 49, 52, 54, 58, 61, 62 listed; the household credit display (form enters the full table amount, the draft caps it; same results) stated; new invariant 15 ties `ny_tax` + `nyc_tax` + `yonkers_tax` to line 62 less refundable credits.
10. Section 8E.3 (gap). Line 33 was missing though section 8B.4 reads it in 2026; added. Stated that the "NJ home: 0" rules of 8B.1 and 8B.4 do not apply inside the resident basis, and that line 41 = 0 is a simplification that can only raise the cap (household (d): 1,097 against 769 with the credit; `[OPEN 10]` updated).
11. Section 3 (gap). Checks 18 and 19 warn for Yonkers and New Jersey withholding that is refunded in full, matching check 17; today's "NY withholding entered but neither spouse works in NY" warning never fires at a NY home; the separate-filer warning drops the New Jersey child tax credit clause at a NY home.
12. Section 8B.4 and 14 (`[OPEN 5]` closed). The statute reads "twenty-five hundred thousandths of a percentage point for each dollar" (0.0000025 as a fraction); the State Comptroller's SFY 2027 Executive Budget report, p.13 Figure 11, says "phased down to 4 percent for incomes of $219,000 or more". Value unchanged, still provisional only because no 2026 form exists. `[OPEN 6]` narrowed: the dependent care account exclusion is in the statute.
13. Smaller wording: `home` matched exactly and case-sensitive; `home` is top-level in the result; `nj_wages_x` and `nj_tax_before_credits` at a NY home stated; 8B.1 line 6 and line 8 rounding cite IT-213-I and IT-201-I p.2; 8D line 69 "income" is federal AGI less IRA distributions (none in scope); 14.1 cites the published 2026 IT-2105-I; 14.5 gives the statute basis of the 2026 city rates and the CPI recomputation of the elimination thresholds; section 15 names the export fields (`home` is extended, not added) and the `docs/sources.md` and `docs/decisions.md` updates.

Questions file: item 5 marked settled; items 6, 9, 10, 11, 15, 16, 17, 22 updated with the review's evidence; item 26 added. Still open after review: items 1 to 4 (owner), 6, 7, 8, 9, 10 (line 41 in the resident basis), 11 (exclusion before or after), 12, 13, 14, 15 (equal-split assumption), 16 to 26.

### Orchestrator rulings after the two builds were compared (2026-12-10)

These are rules. Both implementations follow them exactly.

1. 2026 New York child and dependent care credit (Tax Law 606(c-2)): the cost inputs are whole dollars, as on IT-216. Round half up the qualifying expenses and the dependent care FSA amounts to whole dollars before any cap or rate is applied. Evidence: 7 of 184,531 generated households differed by 1 dollar; no 2026 form exists; IT-216 enters whole dollars.
2. Withholding with cents: amounts that feed one form line are added in raw cents and rounded once (`docs/spec.md` section 5 and section 6). This covers New York State, New York City and Yonkers withholding feeding federal Schedule A line 5a.
3. Loop that does not settle, married filing separately, every home (this replaces the "exactly one more pass" rule of `docs/spec.md` section 3 step 3): let N be the iteration limit. If pass N does not reproduce pass N-1, keep every pair choice (federal, New York, and at a New York home the state plus city plus Yonkers choice) exactly as pass N made it, then keep running passes with those choices fixed until a pass reproduces the previous pass on the stop key, or until N further passes have run. Report the last pass run. Add the did-not-converge warning once in either case. The stop key is the tuple of every rounded tax and deduction value that one return's computation reads from another computation in the next pass (state and local taxes paid for federal Schedule A, the federal amounts each state return reads, the other spouse's values that the pair and household credit rules read); two passes match when every element is equal after rounding to cents. The `donation_savings` rerun follows the same rule on its own. Joint and one-person returns keep their existing rule. Evidence: 46 new generated households did not settle and the two builds stopped at different points, up to 608 dollars apart; the cause is a pair choice that flips each pass, and with the choices fixed the values settle.
4. Invariant 9: the Yonkers nonresident earnings tax is at most 0.5% of that PERSON's Yonkers wages, rounded half up, per person (Form Y-203 is per person); a joint return's total may exceed 0.5% of the combined wages by 1 dollar.
5. Invariant 13, city part: New York City tax after the household credit (line 54 minus line 70a) is never below 0; the total `nyc_tax` can be below 0 because the school tax credit and the elimination credit are refundable.
6. Warning order is not part of the contract; tests compare warnings as a sorted list. New-input warning labels: "<tag> New York City withholding" and "<tag> Yonkers withholding". Unknown home: warn with the value shown by its string form and use New Jersey; null or missing home is New Jersey with no warning.
7. NJ-1040NR line 41 is 0 when line 29 column A is 0 or less; IT-112-R line 26 is 0 when column A is 0 or less.
8. No New York State 2026 provisional warning is emitted by the calculation for IT-201 (the page carries that note, as today); only the New York City and Yonkers provisional warnings of section 14 are emitted.
9. New York City elimination credit investment income limit: use the form's own lines (taxable interest, ordinary dividends, and capital gain net income if more than zero), each rounded as its form line, not the `investment_income` display value.
10. A New Jersey home with New York City or Yonkers withholding entered: the amounts count as state and local taxes paid on federal Schedule A line 5a (literal section 6) and are refunded on the balance lines with the warning the draft gives.
11. Married filing separately at a New Jersey home with a Yonkers job: the New York pair rule still compares New York State tax only.
12. Ruling 3 is withdrawn. The federal and state loop, for every home and every filing status, follows the rule text in `docs/research/27-federal-state-loop.md` (section with the proposed rule), which is the contract: the per-return state carried between passes, the starting values, the fixed order inside a pass (state returns read the previous pass, federal returns read this pass), stopping at the first repeated state, reporting the lowest-tax pass of a cycle that stays within 1 dollar with no warning, and for married filing separately rerunning each pair-choice combination fixed when the cycle is wider, with the did-not-converge warning. Evidence: both builds agreed only because their limits (50 and 60) were both even; with the rule, both builds' own pass functions give identical results on all 186,706 generated households whatever the limit. Known effect on existing results: of 141,445 generated joint, single and head of household cases, 23 lose the warning and 3 move by 1 dollar; of 45,261 separate cases, 132 did not settle before, 33 of them change total tax (172 lower to 534 higher) and 39 lose the warning.
13. New York City school tax credit, rate reduction part (IT-201 line 69a): it is 0 when the return's income is above 500,000, and also 0 when line 47 is above 500,000. "Income" is the same amount line 69 uses: the return's federal AGI (IT-201 line 19; the form subtracts taxable IRA distributions, which the calculator has no input for). Married filing separately: each spouse's own federal AGI. Income of exactly 500,000 still gets the credit. This replaces the line 47 only test in the section 8 table row for line 69a. Source: IT-201-I 2025, line 69a, "or your income (see below) is more than $500,000, you do not qualify to claim this credit"; evidence in `docs/research/26-outside-differences-new-york-homes.md` (item A). Effect: up to about 1,134 of city tax for a return with federal AGI above 500,000 and line 47 at most 500,000.
