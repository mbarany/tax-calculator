# 09 - EITC tables and implementation gaps (MFJ, NJ residents, NY and/or NJ W-2 wages, 2025 and 2026)

All sources fetched 2026-12-09 in this session. Quotes are verbatim from the fetched text (PDF text extraction; table spacing normalized). "DERIVED" marks my own computation or reading, not a source statement.

## Headline findings

1. **Federal EIC table rule found, 0 mismatches.** Every cell of the 2025 and 2026 EIC Tables (MFJ and single columns, 0/1/2/3 children, including the asterisk footnote cells) is reproduced by: credit at the band midpoint, round half up, except that a band strictly containing the earned income amount or the threshold phaseout amount shows the maximum credit. MFJ: 5,496 cells (2025) and 5,620 cells (2026), 0 mismatches each; all statuses: 10,992 and 11,240 cells, 0 mismatches. Oracle JSON saved.
2. **2026 EIC table source is a proof.** Publication 1040 (2026) at irs.gov/pub/irs-pdf/i1040tt.pdf carries a proof header dated 1-Dec-2026. Numbers match Rev. Proc. 2025-32 exactly via the rule above.
3. **IT-216 limitation table parsed in full (154 bands).** Line 13 decimal is keyed on NY AGI (IT-203 line 32), line 10 decimal on federal AGI (IT-203 line 19). Oracle JSON saved.
4. **IT-215 for a nonresident:** NYS EIC = 30% of federal EIC minus the smaller of (IT-203 line 38 tax) or (household credit). Goes on IT-203 line 43, before the income percentage. Nonrefundable for a full-year nonresident.
5. **NJ payroll wages include 401(k) deferrals and cafeteria-plan salary reductions** (NJ Employer Handbook). NY PFL and DBL: "gross wages" / "every form of remuneration", no explicit 401(k) or section 125 statement found (UNVERIFIED).
6. **2026 Form 6251 line 2a = Schedule A line 7 (before the IRC 68 reduction, which is applied at Schedule A line 18).** IRC 56(b)(1)(E): "Section 68 shall not apply." The draft form has no line that adds back the rest of the IRC 68 reduction. Non-itemizer charitable deduction (Form 1040 line 12f) is NOT added back: line 2a takes only line 12e.
7. **NJ no-child EITC:** flat $260 (2025) / $266 (2026), age 18 or older on the last day of the year, no maximum age, all other federal EIC rules must be met.
8. **IT-196 line 41 subtracts the full (uncapped) state and local income taxes from IT-196 line 5** = federal Schedule A line 5a; reduced by Worksheet 2 ratio only if federal AGI > $408,850 (MFJ).
9. **Form 8960 line 9b:** allocate taxes "properly deducted on your return", i.e. post-SALT-cap; 2026 adds a Section 68 worksheet.
10. **NJ property tax deduction/credit:** income on line 29 must exceed the filing threshold ($20,000 for MFJ); Worksheet H without COJ, Worksheet H lines 1-2 then Schedule NJ-COJ and Worksheet I with COJ. Same both years.
11. **Form 2441 Part III:** exclusion = smaller of (benefits used, expenses, each spouse's earned income) and $5,000 (2025) / $7,500 (2026). Excluded benefits reduce the $3,000/$6,000 Part II limit dollar for dollar. Taxable benefits go to Form 1040 line 1e. Employers put only the excess over the statutory limit in W-2 boxes 1, 3, 5.

## Source list

| Id | Document | URL |
|---|---|---|
| RP24-40 | Rev. Proc. 2024-40 (2025 inflation adjustments), sec. .06 | https://www.irs.gov/pub/irs-drop/rp-24-40.pdf |
| RP25-32 | Rev. Proc. 2025-32 (2026 inflation adjustments), sec. .06 | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| IRC32 | 26 U.S.C. 32 | https://www.law.cornell.edu/uscode/text/26/32 |
| IRC152 | 26 U.S.C. 152 | https://www.law.cornell.edu/uscode/text/26/152 |
| IRC56 | 26 U.S.C. 56 (notes show Pub. L. 119-21 amendments) | https://www.law.cornell.edu/uscode/text/26/56 |
| I1040-25 | 2025 Form 1040 instructions (EIC Worksheet A p.46, EIC Table pp.49-60; proof fileid cycle08, 25-Feb-2026) | https://www.irs.gov/pub/irs-pdf/i1040gi.pdf |
| P1040-26 | Publication 1040 (2026), Tax and EIC Tables (proof cycle04, 1-Dec-2026) | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf |
| F1040-26D | 2026 Form 1040 DRAFT | https://www.irs.gov/pub/irs-dft/f1040--dft.pdf |
| I1040-26D | 2026 Form 1040 instructions DRAFT | https://www.irs.gov/pub/irs-dft/i1040gi--dft.pdf |
| FSA-26D / ISA-26D | 2026 Schedule A DRAFT and instructions | https://www.irs.gov/pub/irs-dft/f1040sa--dft.pdf , https://www.irs.gov/pub/irs-dft/i1040sca--dft.pdf |
| F6251-26D / I6251-26D | 2026 Form 6251 and instructions DRAFT | https://www.irs.gov/pub/irs-dft/f6251--dft.pdf , https://www.irs.gov/pub/irs-dft/i6251--dft.pdf |
| I8960-25 / I8960-26D | Form 8960 instructions 2025 / 2026 DRAFT | https://www.irs.gov/pub/irs-pdf/i8960.pdf , https://www.irs.gov/pub/irs-dft/i8960--dft.pdf |
| F2441-25 / I2441-25 | Form 2441 (2025) and instructions | https://www.irs.gov/pub/irs-pdf/f2441.pdf , https://www.irs.gov/pub/irs-pdf/i2441.pdf |
| F2441-26D / I2441-26D | Form 2441 (2026) and instructions DRAFT | https://www.irs.gov/pub/irs-dft/f2441--dft.pdf , https://www.irs.gov/pub/irs-dft/i2441--dft.pdf |
| P15B-25 / P15B-26 | Publication 15-B for 2025 / for 2026 | https://www.irs.gov/pub/irs-prior/p15b--2025.pdf , https://www.irs.gov/pub/irs-pdf/p15b.pdf |
| IT216-25 / IT216I-25 | IT-216 (2025) form and instructions | https://www.tax.ny.gov/pdf/2025/inc/it216_2025_fill_in.pdf , https://www.tax.ny.gov/pdf/2025/inc/it216i_2025.pdf |
| IT215-25 / IT215I-25 | IT-215 (2025) form and instructions | https://www.tax.ny.gov/pdf/2025/inc/it215_2025_fill_in.pdf , https://www.tax.ny.gov/pdf/2025/inc/it215i_2025.pdf |
| IT203I-25 | IT-203-I (2025) pp.19-21 | https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf |
| IT196-25 / IT196I-25 | IT-196 (2025) form and instructions | https://www.tax.ny.gov/pdf/2025/inc/it196_2025_fill_in.pdf , https://www.tax.ny.gov/pdf/2025/inc/it196i_2025.pdf |
| PFL-COST / PFL-26 | NY PFL Cost and Deductions; 2026 updates | https://paidfamilyleave.ny.gov/cost , https://paidfamilyleave.ny.gov/2026 (via WebFetch; curl got 403) |
| WCB-DBL | WCB employee disability benefits page | https://www.wcb.ny.gov/content/main/DisabilityBenefits/employee-disability-benefits.jsp |
| NYCRR357.1 / 355.9 | 12 NYCRR 357.1 (Wages defined), 355.9 (PFL definitions) | https://www.law.cornell.edu/regulations/new-york/12-NYCRR-357.1 , https://www.law.cornell.edu/regulations/new-york/12-NYCRR-355.9 |
| NJ-EH | NJ Employer Handbook, Taxes and Wages | https://www.nj.gov/labor/ea/help/employer_handbook/taxes_wages.shtml |
| NJ1040I-25 / NJ1040I-26 | NJ-1040 instructions 2025 / 2026 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf , https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf |

---

## 1. Federal Earned Income Credit (MFJ)

### 1a. Parameters

| Item | 0 children 2025 / 2026 | 1 child 2025 / 2026 | 2 children 2025 / 2026 | 3+ children 2025 / 2026 | Source |
|---|---|---|---|---|---|
| Credit percentage | 7.65% | 34% | 40% | 45% | IRC32 (b)(1) (statutory, not indexed) |
| Phaseout percentage | 7.65% | 15.98% | 21.06% | 21.06% | IRC32 (b)(1) |
| Earned income amount | 8,490 / 8,680 | 12,730 / 13,020 | 17,880 / 18,290 | 17,880 / 18,290 | RP24-40, RP25-32 |
| Maximum credit | 649 / 664 | 4,328 / 4,427 | 7,152 / 7,316 | 8,046 / 8,231 | same |
| Threshold phaseout (MFJ) | 17,730 / 18,140 | 30,470 / 31,160 | 30,470 / 31,160 | 30,470 / 31,160 | same |
| Completed phaseout (MFJ) | 26,214 / 26,820 | 57,554 / 58,863 | 64,430 / 65,899 | 68,675 / 70,244 | same |
| Threshold phaseout (single/HOH, for reference) | 10,620 / 10,860 | 23,350 / 23,890 | 23,350 / 23,890 | 23,350 / 23,890 | same |
| Investment income limit | 11,950 / 12,200 | same | same | same | same |

Quotes:
- IRC32 (b)(1) table: "1 qualifying child 34 15.98 / 2 qualifying children 40 21.06 / 3 or more qualifying children 45 21.06 / No qualifying children 7.65 7.65".
- RP24-40: "Earned Income Amount $12,730 $17,880 $17,880 $8,490 / Maximum Amount of Credit $4,328 $7,152 $8,046 $649 / Threshold Phaseout Amount (Married Filing Jointly) $30,470 $30,470 $30,470 $17,730 / Completed Phaseout Amount (Married Filing Jointly) $57,554 $64,430 $68,675 $26,214" (columns One, Two, Three or More, None). "(2) Excessive Investment Income. For taxable years beginning in 2025, the earned income tax credit is not allowed under § 32(i) if the aggregate amount of certain investment income exceeds $11,950."
- RP25-32: "Earned Income Amount $13,020 $18,290 $18,290 $8,680 / Maximum Amount of Credit $4,427 $7,316 $8,231 $664 / Threshold Phaseout Amount (Married Filing Jointly) $31,160 $31,160 $31,160 $18,140 / Completed Phaseout Amount (Married Filing Jointly) $58,863 $65,899 $70,244 $26,820" ... "not allowed under § 32(i) if the aggregate amount of certain investment income exceeds $12,200."
- Both: "The 'threshold phaseout amount' is the amount of adjusted gross income (or, if greater, earned income) above which the maximum amount of the credit begins to phase out."

### 1b. EIC Table convention (filed-return amount)

Lookup procedure, EIC Worksheet A (I1040-25 p.46), MFJ:
1. Line 1 = earned income. Line 2 = table lookup of line 1.
2. Line 3 = AGI ("Enter the amount from Form 1040 or 1040-SR, line 11b").
3. Line 4: "Are the amounts on lines 3 and 1 the same? Yes. Skip line 5; enter the amount from line 2 on line 6."
4. Line 5 (if not the same): "1 or more qualifying children who have valid SSNs, is the amount on line 3 less than $23,350 ($30,470 if married filing jointly)?" ("No qualifying children ... less than $10,620 ($17,730 if married filing jointly)?") "Yes. Leave line 5 blank; enter the amount from line 2 on line 6. No. Look up the amount on line 3 in the EIC Table".
5. Line 6: "Look at the amounts on lines 5 and 2. Then, enter the smaller amount on line 6."

Implementation: EIC = lookup(earned) if AGI == earned or AGI < MFJ threshold; else min(lookup(earned), lookup(AGI)). 2026 uses the same structure with $18,140 / $31,160 (thresholds from RP25-32; the 2026 Worksheet A text itself is UNVERIFIED, see below).

Table semantics (I1040-25 pp.49-60, P1040-26 p.16 onward):
- Rows are "At least / But less than", $50 wide; first row is "1 50". Columns: single/HOH/QSS 0,1,2,3 then MFJ 0,1,2,3.
- Footnote cells near the completed phaseout amount. Verbatim, 2025 MFJ 3 children: "* If the amount you are looking up from the worksheet is at least $68,650 but less than $68,675, and you have three qualifying children who have valid SSNs, your credit is $3. If the amount you are looking up from the worksheet is $68,675 or more, and you have three qualifying children who have valid SSNs, you can't take the credit."
- Footnote cells parsed (MFJ): 2025: 0 kids 26,200-26,214 -> $1; 1 kid 57,550-57,554 -> $0; 2 kids 64,400-64,430 -> $3; 3 kids 68,650-68,675 -> $3. 2026: 0 kids 26,800-26,820 -> $1; 1 kid 58,850-58,863 -> $1; 2 kids 65,850-65,899 -> $5; 3 kids 70,200-70,244 -> $5.

**Reproducing rule (DERIVED, verified against every cell):**
```
m = (at_least + less_than) / 2        # first band [1,50) uses m = 25; footnote sub-band [lo, split) uses (lo+split)/2
if at_least < earned_income_amount < less_than or at_least < threshold < less_than:
    credit = max_credit
else:
    credit = round_half_up( min(credit_pct * m, max_credit) - phaseout_pct * max(0, m - threshold) ), floored at 0
```
Result: 2025 MFJ 5,496 cells, 0 mismatches; all 10,992 cells, 0 mismatches. 2026 MFJ 5,620 cells, 0 mismatches; all 11,240 cells, 0 mismatches. Banker's rounding gives 127/130 MFJ mismatches; floor gives 1,591/1,643, so round half up is the convention. The strict inequality matters: single 2025 band 23,350-23,400 starts exactly at the threshold and shows 4,324 (phased), not 4,328.

Oracle files:
- tests/oracle-data/eic-2025.json (1,374 rows, 1 to 68,700)
- tests/oracle-data/eic-2026.json (1,405 rows, 1 to 70,250)
Format: `meta` (source, lookup rule, footnote rule) and `rows[] {at_least, less_than, single_hoh_qss[4], mfj[4]}`; a footnote cell is `{footnote, split_at, credit_below_split, credit_at_or_above_split: 0}`.

### 1c. Qualifying child age and no-child rules

| Rule | Text | Source |
|---|---|---|
| Child age | "has not attained the age of 19 as of the close of the calendar year ... or (ii) is a student who has not attained the age of 24 as of the close of such calendar year" and "younger than the taxpayer" | IRC152 (c)(3)(A) |
| Disabled | "In the case of an individual who is permanently and totally disabled ... at any time during such calendar year, the requirements of subparagraph (A) shall be treated as met" | IRC152 (c)(3)(B) |
| EIC uses 152(c) | "a qualifying child of the taxpayer (as defined in section 152(c), determined without regard to paragraph (1)(D) thereof and section 152(e))" (no support test) | IRC32 (c)(3)(A) |
| Instructions wording | "Under age 19 at the end of 2025 and younger than you (or your spouse if filing jointly) or Under age 24 at the end of 2025, a full-time student ... or Any age and permanently and totally disabled" | I1040-25 Rule 8 |
| No child, age | "such individual (or, if the individual is married, either the individual or the individual's spouse) has attained age 25 but not attained age 65 before the close of the taxable year" | IRC32 (c)(1)(A)(ii)(II) |
| No child, instructions | "Were you, or your spouse if filing a joint return, at least age 25 but under age 65 at the end of 2025? (Check 'Yes' if you, or your spouse if filing a joint return, were born after December 31, 1960, and before January 2, 2001.)" | I1040-25 Step 4 |
| No child, other | principal abode in U.S. more than half the year; not a dependent of another taxpayer | IRC32 (c)(1)(A)(ii)(I), (III) |
| 2021-only rules | 32(n) (age 19, no max age, 15.3%) applied only "after December 31, 2020, and before January 1, 2022"; not in force | IRC32 (n) |

---

## 2. NY IT-216 (2025): child and dependent care credit

| Item | 2025 | Source | Quote |
|---|---|---|---|
| Expense caps (line 5) | 1 person 3,000; 2: 6,000; 3: 7,500; 4: 8,500; 5+: 9,000 | IT216-25 line 5 | "3,000 if one qualifying person, 6,000 if two qualifying persons, 7,500 if three qualifying persons, 8,500 if four qualifying persons, or 9,000 if five or more qualifying persons" |
| Line 10 key | federal AGI, IT-203 line 19 Federal column | IT216-25 line 9 | "Enter the amount from Form IT-201, line 19 or IT-203, line 19, Federal amount column" |
| Line 10 table | .35 up to 15,000, minus .01 per $2,000 band, .20 over 43,000 | IT216I-25 p.5 | "$ - 15,000 * .35 ... 43,000 - No limit .20"; "* This may be any amount up to $15,000, including zero or a negative amount." |
| Line 13 key | NY AGI | IT216I-25 p.5 | "Form IT-203 filers - amount from line 32 of Form IT-203." |
| Line 13 table | 154 bands, verbatim in JSON. Anchors: <=25,000 1.100; 40,000-50,000 1.000; 50,000-50,200 1.162; 55,000-55,200 0.927; 60,000-60,200 1.070; 64,800-65,000 0.476; 65,000-150,000 0.600; over 150,000 0.200 | IT216I-25 p.7 | "65,000 - 150,000 0.600 / 150,000 - No Limit 0.200"; "* This may be any amount up to $25,000, including zero or a negative amount." |
| Where it goes | IT-203 line 41 | IT216I-25 p.5 | "Nonresidents: Enter the line 14 amount on Form IT-203, line 41." |
| Earned income | IT-203 line 1 Federal column (wages), less clergy/foreign exclusions | IT216I-25 p.2 | "This is the amount shown on Form IT-201, line 1, or Form IT-203, line 1, Federal amount column" |

Band semantics: "Over" exclusive, "But not over" inclusive (column headers "Over / But not over").

Full line flow, full-year nonresident, MFJ:
- L3a = total qualified expenses (column C). L3b = Worksheet 1 line 16 if dependent care benefits were received (Worksheet 1: L7 = min(benefits net of forfeits, expenses); L10 = min(L7, your earned, spouse earned); L11 = $5,000 (plan max); L12 = 3,000/6,000/7,500/8,500/9,000 by persons; L13 = min(L10, L11); L14 = L12 - L13 (if <= 0, no credit); L15 = expenses paid less L13; L16 = min(L14, L15)).
- L5 = smallest of L3a, L3b (if used), cap by persons.
- L6 = your earned income; L7 = spouse's earned income (MFJ).
- L8 = smallest of L5, L6, L7 ("If the amount is zero or less, enter 0.").
- L9 = FAGI; L10 = decimal (Table for line 10); L11 = L8 x L10; L12 = L11.
- L13 = decimal from limitation table keyed on NYAGI (IT-203 line 32).
- L14 = L12 x L13, whole dollars -> IT-203 line 41. Lines 15-22 are part-year only.
- On IT-203: line 42 = line 40 - line 41 (floor 0), before the income percentage (file 03).

Oracle file: tests/oracle-data/it216-2025.json (`line10_table` 16 bands, `limitation_table` 154 bands, `expense_caps`, `flow`). Decimals kept as strings.

---

## 3. NY IT-215 (2025) for a full-year nonresident, and household credit

| Line | Content | Source quote |
|---|---|---|
| 1-2 | Claimed federal EIC; investment income not over $11,950 | "Is your investment income (see instructions) greater than $11,950? If Yes, stop" |
| 10 | Federal EIC | "Amount of federal EIC claimed (from federal Form 1040, line 27a)" |
| 11 | 30% | "New York State earned income credit (NYS EIC) rate 30% (.30)" |
| 12 | Tentative NYS EIC = L10 x 0.30 | "Tentative NYS EIC (multiply line 10 by line 11 ...)"; IT215I: "This amount represents your New York State EIC before subtracting the amount of household credit allowed." |
| WS B 1 | NYS tax | "New York State tax (from Form IT-201, line 39, or Form IT-203, line 38)" |
| WS B 2 | Resident credit (IT-112-R line 30 / IT-112-C); DERIVED 0 for a full-year nonresident | IT215I: "Line 2: Enter the amount from Form IT-112-R, New York State Resident Credit, line 30" |
| WS B 3 | Accumulation distribution credit (0 for this couple) | |
| WS B 4, 5 | L4 = L2 + L3; L5 = L1 - L4, floor 0 | "Subtract line 4 from line 1 (if line 4 is more than line 1, enter 0). Enter here and on line 13" |
| 13 | WS B line 5 | "Enter the amount from Worksheet B, line 5" |
| 14 | Household credit | "New York State household credit (from Form IT-201, line 40, or Form IT-203, line 39)" |
| 15 | min(L13, L14) | "Enter the smaller of line 13 or line 14" |
| 16 | L12 - L15 -> IT-203 line 43 | "Allowable New York State earned income credit (subtract line 15 from line 12 ...)"; IT215I: "Nonresidents: Enter the amount on Form IT-203, Nonresident and Part-Year Resident Income Tax Return, line 43." |
| 18-26 | Part-year residents only | "Lines 18 through 26 apply only to part-year New York State residents" |

IT-203 effect: line 44 base tax = line 42 - line 43, floor 0, then x income percentage (line 45). So for a full-year nonresident the NYS EIC is nonrefundable and effectively prorated. DERIVED: if line 15 exceeds line 12, line 16 would be negative; the instructions do not say to floor it, treat as 0.

**NYS household credit, MFJ (IT-203-I p.20, "household credit table 2", filing statuses 2, 4, 5).** Key: federal AGI (IT-203 line 19 Federal column). Household size = dependents on item I + 2.

| FAGI over | But not over | 1 | 2 | 3 | 4 | 5 | 6 | 7 | each over 7 |
|---|---|---|---|---|---|---|---|---|---|
| (Note 2) | 5,000 | 90 | 105 | 120 | 135 | 150 | 165 | 180 | 15 |
| 5,000 | 6,000 | 75 | 90 | 105 | 120 | 135 | 150 | 165 | 15 |
| 6,000 | 7,000 | 65 | 80 | 95 | 110 | 125 | 140 | 155 | 15 |
| 7,000 | 20,000 | 60 | 75 | 90 | 105 | 120 | 135 | 150 | 15 |
| 20,000 | 22,000 | 60 | 70 | 80 | 90 | 100 | 110 | 120 | 10 |
| 22,000 | 25,000 | 50 | 60 | 70 | 80 | 90 | 100 | 110 | 10 |
| 25,000 | 28,000 | 40 | 45 | 50 | 55 | 60 | 65 | 70 | 5 |
| 28,000 | 32,000 | 20 | 25 | 30 | 35 | 40 | 45 | 50 | 5 |
| 32,000 | | No credit | | | | | | | |

Quotes: "32,000 ... No credit is allowed; do not make an entry on Form IT-203, line 39." "Note 2 This amount could be 0 or a negative amount." "Note 3 For each individual over 7, add the amount in this column to the column 7 amount." "If you marked the Yes box at item C on the front of Form IT-203, you do not qualify for this credit." Header: "And the number of dependents listed on Form IT-203, item I, plus one for you (and one for your spouse if Married filing joint return) is:". (Size 1 cannot occur for MFJ; listed for completeness.)

---

## 4. Wage base for state payroll contributions

| Item | Rule | Source | Quote |
|---|---|---|---|
| NY PFL base | "gross wages" per pay period, capped by annual max | PFL-26, PFL-COST | 2026: "employees will contribute 0.432 % of their gross wages per pay period, with a maximum annual contribution of $411.91." 2025: "employees contribute 0.388% of their gross wages per pay period, with a maximum annual contribution of $354.53." "Commissions and bonuses are considered wages for PFL purposes." "Paid Family Leave contributions are deducted from employees' after-tax wages." |
| NY DBL/PFL regulation definition | every form of remuneration, direct or indirect | NYCRR357.1 | "(a) Wages mean the money rate at which employment with a covered employer is recompensed under the contract of hiring and includes every form of remuneration for employment paid by the employer to his employee, whether paid directly or indirectly, including salaries, commissions, bonuses and the reasonable money value of board, rent, housing, lodging or similar advantage received." |
| NY PFL definition (benefit side) | wages per 357.1; for PFL "shall not include the cash value of benefits, the receipt of which by an employee is not subject to the New York State personal income tax" | NYCRR355.9 (a)(19) | quoted text |
| NY DBL | 0.5% of wages, max $0.60/week | WCB-DBL | "Your contribution is calculated at the rate of one half of one percent of your wages, but no more than 60 cents a week (WCL §209)." The cap binds at $120/week, so the wage definition does not matter in practice. |
| NJ UI/WF/SWF, TDI, FLI: wages | every form of remuneration | NJ-EH | "The term 'wages' as used in this section means every form of remuneration you pay to your employees, either directly or indirectly, including salaries (vacation pay, holiday pay, back pay awards), commissions, tips, and bonuses." |
| NJ: 401(k) deferrals | INCLUDED | NJ-EH | "Employee payments to IRA or other deferred compensation plans that are withheld from gross remuneration." and "Employer contributions to employees' cash or deferred arrangements under Internal Revenue Code Section 401(k), to the extent that the employee could have elected to receive cash in lieu of making contributions." (listed under "The following types of remuneration are also considered wages") |
| NJ: section 125 cafeteria plan | INCLUDED to the extent cash was available | NJ-EH | "Employer contributions to a cafeteria plan arrangement pursuant to Section 125 of the Internal Revenue Code is taxable remuneration to the extent that the employee could have elected to receive cash in lieu of the employer making the contribution." |
| NJ: dependent care FSA | INCLUDED (salary reduction) | NJ-EH | "If a Dependent Care Assistance program is financed by an employee's voluntary salary reduction, remuneration will be that amount the employee could have received in lieu of making the contribution." |
| NJ wage base basis | UI and employer DI: 28 x SAWW; worker DI and FLI: 107 x SAWW | NJ-EH | "As of 01/01/2020, the amounts taxable for UI and Employer DI were 28 times the statewide average weekly wage ... while the amounts taxable for Worker DI and FLI were 107 times the statewide average weekly wage" |

Implementation (DERIVED): NJ base = gross pay before 401(k) and before section 125 pre-tax premiums (approximately W-2 box 1 + 401(k) deferrals + section 125 salary reductions; equals box 5 plus 125 amounts when no other exclusions). NY PFL: use gross pay before deductions (see UNVERIFIED).

---

## 5. Form 6251 line 2a in 2026

| Question | Answer | Source | Quote |
|---|---|---|---|
| Line 2a text | Schedule A line 7 if itemizing, else line 12e | F6251-26D | "2a If filing Schedule A (Form 1040), enter the taxes from Schedule A, line 7; otherwise, enter the amount from Form 1040 or 1040-SR, line 12e" |
| Instruction | same | I6251-26D | "Enter the amount of all taxes from Schedule A (Form 1040), line 7 ... If you aren't filing Schedule A (Form 1040), then enter the standard deduction amount that you reported on Form 1040 or 1040-SR, line 12e." |
| Where IRC 68 cuts | Schedule A line 18 (total), not line 7 | FSA-26D; ISA-26D | Line 7: "Add lines 5e and 6". Line 18: "Yes. Your deductions may be limited. See the Itemized Deductions Worksheet in the instructions to figure the amount to enter". ISA: "Your itemized deductions will be reduced by 5.4% of the lesser of (1) your total itemized deductions or (2) the amount your taxable income, plus your itemized deductions, that is more than ... $768,700 if married filing jointly" |
| So line 2a is | **before** the IRC 68 reduction (line 7 is the post-SALT-cap, pre-section-68 taxes) | DERIVED from the above | |
| Statute | AMT ignores section 68 entirely | IRC56 (b)(1)(E) | "Section 68 not applicable. Section 68 shall not apply." |
| Residual reduction | The draft form/instructions have no line restoring the IRC 68 reduction on non-tax itemized deductions; line 3 "Other Adjustments" list does not mention section 68 | I6251-26D line 3 | (absence; searched "section 68", "5.4%", "line 18": no hits) |
| Non-itemizer charitable (line 12f) | **Not added back.** 12f is a separate line; 2a takes only 12e | F1040-26D; F6251-26D | 1040: "12e Standard deduction or itemized deductions (from Schedule A)"; "12f Charitable contribution deduction for non-itemizers (see instructions)"; "14 Add lines 12e, 12f, 13a, and 13b". Statute disallows only "The standard deduction under section 63(c)" (IRC56 (b)(1)(D)) |
| 12f cap | $1,000 / $2,000 MFJ | I1040-26D | "Don't enter more than $1,000 ($2,000 if married filing jointly)." |

DERIVED line math: 6251 line 1a = Form 1040 line 14 - Schedule 1-A line 43; line 1b = line 11b - line 1a. For a non-itemizer this leaves 12f (and 13a other than the senior deduction, and 13b) deducted in AMTI.

---

## 6. NJ EITC with no qualifying child

| Item | 2025 | 2026 | Source | Quote |
|---|---|---|---|---|
| General | 40% of federal EIC | same | NJ1040I-25/26 line 58 | "The NJEITC is 40% of the federal EIC." |
| No-child amount | $260 flat | $266 flat | same | "If so, enter $260 on line 58." / "If so, enter $266 on line 58." |
| Conditions | no qualifying child; age 18+ on last day of the year; all other federal EIC rules; not a dependent | same | same | "You did not have a qualifying child; and You were at least 18 years old on the last day of the tax year; and You met all federal EIC requirements except the age requirement; and You are not listed as a dependent on another tax return." |
| Age | 18 minimum, no maximum | same | same | "If you were at least 18 years old, you may be eligible for an NJEITC even if you did not meet the age requirement for a federal EIC. The maximum age limit has been eliminated." |

DERIVED: $260 = round(0.40 x $649); $266 = round(0.40 x $664), i.e. 40% of the federal no-child maximum. The instructions say "enter $260", not 40% of the table amount; whether a couple in the federal phaseout range gets the full $260 is ambiguous (see UNVERIFIED). Who uses this path: a couple with no qualifying child where neither spouse is 25-64 (for example both under 25, or both 65+). A couple that qualifies federally uses 40% of the actual federal EIC.

---

## 7. IT-196 (2025) line 5 and line 41

| Item | Rule | Source | Quote |
|---|---|---|---|
| Line 5 | State and local income taxes (or sales tax), from federal Schedule A line 5a, i.e. the amount before the federal $40,000 cap | IT196I-25 p.2 | "If, on your federal income tax return, you claimed an itemized deduction for state and local taxes you paid, enter the applicable amounts from federal Schedule A, lines 5a, 5b, and 5c." "Your New York State itemized deduction for state and local taxes you paid is not subject to this federal limit" |
| Line 5, federal non-itemizer | compute as under 2017 rules | IT196I-25 p.2 | "If you did not claim an itemized deduction for taxes you paid on your federal income tax return, calculate the amounts to enter on lines 5 through 8 of Form IT-196 as if you had, using the 2017 instructions for federal Schedule A." |
| Line 41 adjustment A | the line 5 income taxes (+ foreign income taxes on line 8) | IT196I-25 p.19 | "A. State and local income taxes (or general sales tax, if applicable) from Form IT-196, line 5 and any foreign income taxes included on line 8." |
| AGI <= $408,850 (MFJ) | line 41 = sum of adjustments | IT196I-25 p.19 | "If the amount on Form IT-201, line 19 or IT-203, line 19 (Federal amount column) is equal to or less than the applicable amount in Table 1 below based on your filing status, enter the total of your subtraction adjustments on line 41." |
| AGI > $408,850 | Worksheet 2 | IT196I-25 p.19 | "1 Enter amount from line 9 of Line 40, Total itemized deduction worksheet ... 2 Enter amount from line 3 of Line 40 ... 3 Divide line 1 by line 2 and round to the fourth decimal place 4 Amount of subtraction adjustment A ... 6 Add line 4 and line 5 7 Multiply line 6 by line 3 8 Subtract line 7 from line 6 ... 11 Add lines 8, 9, and 10. Enter the total on Form IT-196, line 41." |
| Line 40 worksheet | L1 = lines 4, 9, 15, 19, 20, 28, 39; L2 = lines 4, 14, 16a, 20, 29, 30, 37; L3 = L1 - L2; L4 = 80% x L3; L7 = AGI - 408,850; L8 = 3% x L7; L9 = min(L4, L8); L10 = L1 - L9 | IT196I-25 p.18 | worksheet text (unchanged from file 03) |

DERIVED: for this couple, adjustment A = NY income tax withheld/paid + NJ income tax paid (+ NJ TDI/FLI and NY DBL/PFL if they are on federal 5a; file 02 says they are deductible on 5a). Net effect: the state income tax deduction is fully removed (or removed x (1 - L9/L3) above the threshold).

---

## 8. Form 8960 line 9b

| Item | 2025 | 2026 | Source | Quote |
|---|---|---|---|---|
| What to include | income taxes, real property taxes, personal property taxes attributable to NII | same | I8960-25, I8960-26D | "Include state, local, and foreign income taxes you paid for the tax year that are attributable to NII." |
| Cap reference | SALT cap applies | same | same | 2025: "Total taxes may be limited under section 164(b)(6) if the expense is not associated with a trade or business or with a section 212 activity for the production of income." |
| Must be deducted | yes: only taxes "properly deducted" on the return | same | I8960-25 "Reasonable method allocations" | "Certain taxes under section 164(a) reported as itemized deductions, if properly deducted on your return when calculating your U.S. regular income tax. ... Total tax deductions may be limited under section 164(b)(6)" |
| Method | any reasonable method | same | same | "You can determine the portion of your state, local, and foreign income taxes ... allocable to NII using any reasonable method." |
| Section 68 | suspended for 2025 | applies; use Section 68 worksheet | I8960-25; I8960-26D | 2025: "The overall limitation on itemized deductions is suspended for tax year 2025 under section 68." 2026: "Beginning in 2026, your deduction for state, local, and foreign income taxes may be limited if your taxable income is more than the threshold amount. Use the Lines 9 and 10 Section 68 Limitation Worksheet" |
| 2026 worksheet | L9 = 5.4% x min(TI + itemized - 768,700, itemized); L10 = allocable / total itemized; L11 = L9 x L10; L12 = allocable - L11 | | I8960-26D | "9. Multiply line 8 by 5.4% (0.054). This is your total reduction in itemized deductions under section 68." "10. Divide line 6 by line 7. Enter the result as a decimal (rounded to at least three places)." |

Answer: the amount to allocate is the tax actually deducted (post-SALT-cap, and in 2026 post-section-68 via the worksheet). Non-itemizers: 0. The instruction says "properly deducted"; it does not prescribe how the cap is spread between income and property taxes (DERIVED recommendation: allocable = Schedule A line 7 (or 5e) x share that is income tax x NII / AGI, documented as a choice).

---

## 9. NJ property tax deduction/credit eligibility

| Item | 2025 | 2026 | Source | Quote |
|---|---|---|---|---|
| Income condition | NJ-1040 line 29 more than the filing threshold | same | NJ1040I-25/26 p.25 | "Your income on line 29 is more than the filing threshold amount for your filing status (see page 3)." |
| Filing threshold MFJ | gross income more than $20,000 ($10,000 single / MFS) | same | p.3 | "your gross income from everywhere for the entire year was more than the filing threshold: Single / Married/CU partner, filing separate return $10,000 / Married/CU couple, filing joint return / Head of household / Qualifying widow(er)/surviving CU partner $20,000" |
| Senior/disabled exception | 65+/blind/disabled with line 29 <= $20,000 still qualify for the credit | same | p.25 | "If you (or your spouse if filing jointly) were 65 or older or blind or disabled on the last day of the tax year, and your income on line 29 is $20,000 or less ($10,000 if filing status is single or married/CU partner, filing separate return), and you met the eligibility requirements, you qualify for a Property Tax Credit." |
| Other conditions | NJ domicile and main home; home subject to property tax (directly or via rent); kitchen/bath access in multi-unit rentals; owned multi-unit max 4 units | same | p.25 | "You were domiciled and maintained a main home as a homeowner or tenant in New Jersey during 2025" ("during 2026") |
| Worksheet choice | no COJ: Worksheet H; with COJ: Worksheet H lines 1-2, then Schedule NJ-COJ and Worksheet I | same | p.30 | "Are not claiming a credit for taxes paid to other jurisdictions, complete Worksheet H; Are claiming a credit for taxes paid to other jurisdictions, first complete lines 1 and 2 of Worksheet H. Then complete Schedule NJ-COJ and Worksheet I." |
| Cap | deduction up to $15,000 or $50 credit | same | p.30 | "you can take either a Property Tax Deduction of up to $15,000 ($7,500 if you and your spouse file separate returns but maintained the same main home) or a Property Tax Credit." |
| ANCHOR / Stay NJ | not in the 2025 text at this spot; 2026 adds "Do not subtract" note | | NJ1040I-26 p.25 | "ANCHOR and Stay NJ Recipients. Do not subtract the amount of ANCHOR and Stay NJ benefits received from the amount of property taxes (18% of rent) you enter on line 40a." |

The only textual differences between 2025 and 2026 on page 25 are the year, a page reference, and the ANCHOR/Stay NJ note (diffed).

---

## 10. Form 2441 Part III, dependent care benefits

| Line | 2025 | 2026 DRAFT | Quote (2025 unless noted) |
|---|---|---|---|
| 12 | benefits received (W-2 box 10), excluding amounts already in box 1 | same | "Amounts you received as an employee should be shown in box 10 of your Form(s) W-2. Don't include amounts reported as wages in box 1 of Form(s) W-2." |
| 13 | grace-period carryover from prior year used this year | same | "Enter the amount, if any, you carried over from 2024 and used in 2025 during the grace period." |
| 14 | forfeited or carried forward (negative) | same | "Enter the amount, if any, you forfeited or carried forward to 2026." |
| 15 | 12 + 13 - 14 | same | "Add the amounts on lines 12 and 13 and subtract from that total the amount on line 14." (I2441-25) |
| 16 | qualified expenses incurred this year | same | "Enter the total of all qualified expenses incurred in 2025 ... It doesn't matter when the expenses were paid." (I2441-25) |
| 17 | min(15, 16) | same | "Enter the smaller of line 15 or 16" |
| 18, 19 | your earned income; spouse's earned income (MFJ) | same | "If married filing jointly, enter your spouse's earned income" |
| 20 | min(17, 18, 19), floor 0 | same | "Enter the smallest of line 17, 18, or 19. If zero or less, enter -0-" |
| 21 | **$5,000** ($2,500 MFS) or plan max if lower | **$7,500** ($3,750 MFS) | 2025: "Enter $5,000 ($2,500 if married filing separately ...). However, don't enter more than the maximum amount allowed under your dependent care plan." 2026: "Enter $7,500 ($3,750 if married filing separately ...)" |
| 22 | sole proprietorship/partnership benefits (0 for W-2 couple) | same | "No. Enter -0-." |
| 23 | 15 - 22 | same | "Subtract line 22 from line 15" |
| 24 | deductible benefits: min(20, 21, 22) (0 for W-2) | same | "Deductible benefits. Enter the smallest of line 20, 21, or 22." |
| 25 | **excluded benefits** = min(20, 21) when line 22 is No | same | "Excluded benefits. If you checked 'No' on line 22, enter the smaller of line 20 or line 21. Otherwise, subtract line 24 from the smaller of line 20 or line 21." |
| 26 | **taxable benefits** = 23 - 25, floor 0 -> Form 1040 line 1e | same | "Taxable benefits. Subtract line 25 from line 23. If zero or less, enter -0-. Also, enter this amount on Form 1040, 1040-SR, or 1040-NR, line 1e" |
| 27 | $3,000 / $6,000 (two or more) | same | "Enter $3,000 ($6,000 if two or more qualifying persons)" |
| 28 | 24 + 25 | same | "Add lines 24 and 25" |
| 29 | 27 - 28; if <= 0 no current-year credit | same | "Subtract line 28 from line 27. If zero or less, stop. You can't take the credit." |
| 30 | expenses (line 2 col d) excluding those paid with benefits | same | "Don't include in column (d) any benefits shown on line 28 above." |
| 31 | min(29, 30) -> Part II line 3 | same | "Enter the smaller of line 29 or 30. Also, enter this amount on line 3 on page 1 of this form" |

Other quotes:
- Expense limit reduction: I2441-26D: "If you exclude or deduct dependent care benefits from income, you can't use the expenses paid with those benefits to figure the credit ... Also, the $3,000 or $6,000 limit used to figure the credit is reduced by the amount you excluded or deducted. For 2026, the maximum dependent care assistance exclusion is $7,500. ... if you exclude or deduct the full $7,500, you can't take the credit because $7,500 is more than the $3,000 or $6,000 limit on line 27."
- 2026 change: I2441-26D: "Beginning in 2026, employers may increase the maximum amount that can be excluded ... The maximum amount is increased to $7,500 (previously $5,000). For certain married employees filing separate returns, the maximum amount is increased to $3,750 (previously $2,500)."
- Form 1040 line 1e: I1040-25: "Enter the total of your taxable dependent care benefits from Form 2441, line 26." F1040-26D: "1e Taxable dependent care benefits from Form 2441, line 26".
- W-2 (employer side): P15B-25: "Report the value of all dependent care assistance you provide to an employee under a DCAP in box 10 of the employee's Form W-2. Include any amounts you can't exclude from the employee's wages in boxes 1, 3, and 5. Report in box 10 both the nontaxable portion of assistance (up to $5,000) and any assistance above that amount that is taxable to the employee." P15B-26: same with "(up to $7,500)". Employer exclusion test: "You can exclude the value of benefits ... if you reasonably believe that the employee can exclude the benefits from gross income." P15B-26 example: FSA $7,000 + on-site care $700 -> "Boxes 1, 3, and 5 should include $200 (the amount in excess of the nontaxable assistance)".

Answer (DERIVED from the quotes): benefits above the statutory limit ($5,000 / $7,500) are put in W-2 boxes 1, 3 and 5 by the employer (so they bear FICA and are excluded from Form 2441 line 12). Benefits within the limit but above actual expenses or above the lower-earning spouse's earned income stay out of boxes 1/3/5 and are taxed only through Form 2441 line 26 -> Form 1040 line 1e (income tax only, no FICA). Forfeited amounts never reach the employee and are backed out on line 14.

---

## UNVERIFIED

1. **2026 EIC Worksheet A wording** (line references 11b, MFJ thresholds $18,140 / $31,160). Only the 2026 table (Pub 1040 proof) and RP25-32 were read; I did not open the 2026 draft Form 1040 instructions' EIC section. Structure assumed unchanged.
2. **2026 EIC table is a proof** (header "1-Dec-2026", cycle04). Reproduces RP25-32 exactly, so a change in the final print is unlikely.
3. **NY Tax Law 606(c) formula for the IT-216 limitation table.** nysenate.gov returned HTTP 403 (web page) and 401 (API needs key). Table is verbatim from IT-216-I; no closed-form formula derived.
4. **NY PFL / DBL treatment of 401(k) deferrals and section 125 premiums.** paidfamilyleave.ny.gov (via WebFetch) says only "gross wages"; dfs.ny.gov and paidfamilyleave.ny.gov return 403 to curl; 12 NYCRR 357.1 says "every form of remuneration ... directly or indirectly" without naming 401(k) or 125. Recommended: base = gross pay before both (consistent with "gross wages" and 357.1), flagged as an assumption. DBL is irrelevant in practice (cap binds at $120/week).
5. **NJ no-child EITC in the phaseout range:** instructions say "enter $260" with "met all federal EIC requirements except the age requirement". Whether that means a flat $260 regardless of the would-be federal amount, or 40% of the would-be federal amount capped at $260, is not stated. Literal reading: flat $260 / $266 if the couple's income would qualify (under $26,214 / $26,820 MFJ).
6. **2026 Form 6251 and the IRC 68 reduction on non-tax itemized deductions:** statute (56(b)(1)(E)) says section 68 does not apply for AMT, but the 2026 draft form/instructions contain no adjustment line for it. Possible outcomes: final instructions add a line 3 item, or the IRS treats line 2a (pre-68 line 7) as the only correction. Only matters above $768,700 of TI + itemized.
7. **IT-215 line 16 negative result:** no instruction text found saying "if zero or less enter 0".
8. **Form 8960 line 9b split of the SALT cap** between income tax and property tax: "any reasonable method"; no IRS formula.
9. **2026 NY forms (IT-196, IT-215, IT-216, household credit)** not published (file 03); 2025 values only.

---

## TEST CASES

### EIC table lookups (MFJ, amount = the worksheet lookup amount; verified against the parsed tables)

| Year | Children | Amount | Row | Credit | Why it is a useful test |
|---|---|---|---|---|---|
| 2025 | 0 | 10,000 | 10,000-10,050 | 649 | plateau, MFJ above the 8,490 earned income amount |
| 2025 | 1 | 12,740 | 12,700-12,750 | 4,328 | band contains earned income amount 12,730: max override |
| 2025 | 2 | 30,480 | 30,450-30,500 | 7,152 | band contains threshold 30,470: max override |
| 2025 | 3 | 45,025 | 45,000-45,050 | 4,981 | 8,046 - 0.2106 x (45,025 - 30,470) = 4,980.72 |
| 2025 | 1 | 57,552 | footnote ** | 0 | sub-band 57,550-57,554 is $0 |
| 2025 | 2 | 64,410 | footnote * | 3 | sub-band 64,400-64,430 |
| 2025 | 3 | 68,674 | footnote * | 3 | last dollar before 68,675 |
| 2025 | 3 | 68,675 | | 0 | completed phaseout |
| 2025 | 0 | 26,205 | footnote * | 1 | 0-child sub-band 26,200-26,214 |
| 2026 | 0 | 10,000 | 10,000-10,050 | 664 | plateau |
| 2026 | 1 | 13,030 | 13,000-13,050 | 4,427 | band contains 13,020 (formula also caps) |
| 2026 | 2 | 31,170 | 31,150-31,200 | 7,316 | band contains threshold 31,160 |
| 2026 | 3 | 45,025 | 45,000-45,050 | 5,311 | 8,231 - 0.2106 x 13,865 = 5,311.03 |
| 2026 | 1 | 58,855 | footnote ** | 1 | sub-band 58,850-58,863 |
| 2026 | 2 | 65,870 | footnote ** | 5 | sub-band 65,850-65,899 |
| 2026 | 3 | 70,243 | footnote * | 5 | sub-band 70,200-70,244 |
| 2026 | 2 | 65,899 | | 0 | completed phaseout |

Worksheet A combination (2 children, earned income 40,000, AGI 41,000):
- 2025: line 2 = lookup(40,000) = 5,140; AGI 41,000 >= 30,470 so line 5 = lookup(41,000) = 4,929; **EIC 4,929**. NJ EITC 40% = 1,971.60 (NJ rounding not checked this session). NY IT-215 line 12 = 0.30 x 4,929 = 1,478.70 -> 1,479 (IT-215 is "Whole dollars only").
- 2026: lookup(40,000) = 5,449; lookup(41,000) = 5,238; **EIC 5,238**.
(Rows verified in the PDF text: 2025 "40,000 40,050 ... 5,140 ..." and "41,000 41,050 ... 4,929 ..."; 2026 "... 5,449 ..." and "... 5,238 ...".)

### IT-216 (2025), MFJ, full-year nonresident

| # | Inputs | Flow | Line 14 (IT-203 line 41) |
|---|---|---|---|
| A | 2 children, expenses 10,000, earned 60,000 / 40,000, FAGI 100,000, NYAGI 100,000 | L5 = min(10,000, 6,000) = 6,000; L8 6,000; L10 .20; L11 1,200; L13 0.600 | **720** |
| B | 1 child, expenses 4,000, earned 30,000 / 22,100, FAGI = NYAGI = 52,100 | L5 3,000; L8 3,000; L10 .20; L11 600; L13 1.025 (52,000-52,200) | **615** |
| C | 3 children, expenses 9,000, FAGI = NYAGI = 200,000 | L5 7,500; L11 1,500; L13 0.200 | **300** |
| D | 2 children, expenses 12,000, FSA 5,000, earned 80,000 / 60,000, NYAGI 140,000 | WS1: L7 5,000; L10 5,000; L11 5,000; L12 6,000; L13 5,000; L14 1,000; L15 7,000; L16 1,000 -> L3b 1,000. L5 = min(12,000, 1,000, 6,000) = 1,000; L11 200; L13 0.600 | **120** |

Then IT-203: line 42 = max(0, line 40 - line 41); base tax x income percentage.

### Form 2441 Part III

2025, MFJ, 2 children, W-2 box 10 = 5,000, expenses 12,000, earned 80,000 / 60,000, AGI 140,000:
L12 5,000; L15 5,000; L16 12,000; L17 5,000; L18 80,000; L19 60,000; L20 5,000; L21 5,000; L22 0; L23 5,000; L24 0; L25 5,000; L26 0 (1040 line 1e = 0); L27 6,000; L28 5,000; L29 1,000; L30 7,000; L31 1,000 -> Part II line 3 = 1,000; line 6 = 1,000; line 8 .20 (2025 table, AGI over 43,000); credit before tax limit **200**.

2025, benefits above expenses: box 10 = 5,000, expenses 3,000, 1 child: L17 3,000; L20 3,000; L25 3,000; L23 5,000; **L26 2,000 -> Form 1040 line 1e**; W-2 boxes 1/3/5 unchanged (employer excluded the full 5,000). L27 3,000; L28 3,000; L29 0 -> no credit.

2026, MFJ, 2 children, box 10 = 7,500, expenses 12,000, earned 80,000 / 60,000: L20 7,500; L21 7,500; L25 7,500; L26 0; L27 6,000; L28 7,500; **L29 negative -> no credit**. If the employer had provided 8,000, P15B-26 puts 500 in boxes 1, 3 and 5; line 12 then excludes that 500 ("Don't include amounts reported as wages in box 1").
