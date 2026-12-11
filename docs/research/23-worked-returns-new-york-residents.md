# 23. Hand-worked returns: New York City, New York State, Yonkers and New Jersey homes (tax year 2025)

Prepared 2026-12-10 for the review of the New York residents draft (since folded into `docs/spec.md`).

**These are hand-prepared returns, not official figures.** Every state and local line was worked from the official 2025 forms and instructions listed below; federal lines follow the already-reviewed federal rules (`docs/spec.md`, including its filing-status rules in sections 6 and 14.1, `research/01`, `research/14`) and were computed line by line. A short script was used only as a calculator; it is not part of the repo. The returns were worked from the forms first and then compared with the draft's rules (last section of each part). Use them as test anchors, never as a source for `PARAMS`.

Households:

| Household | Status | Home | Work | Returns |
|---|---|---|---|---|
| (a) | single, one child age 2 | New York City | New York | 1040, IT-201 with city lines, IT-213, IT-215, IT-216, IT-270 |
| (b) | married filing jointly, children 3 and 8, itemizing | New York State outside both cities | one spouse New Jersey, one New York | 1040, IT-201, IT-196, IT-112-R, IT-213, IT-215, IT-216, NJ-1040NR |
| (c) | head of household, children 5 and 12 | Yonkers | New York City | 1040, IT-201 with Yonkers surcharge, IT-196, IT-213, IT-216 |
| (d) | married filing jointly, child 10 | New Jersey | one spouse at a Yonkers job, one New Jersey | 1040, IT-203, Y-203, NJ-1040 with Schedule NJ-COJ |

Common assumptions (as `research/22`): age 25 to 64, nobody is anyone's dependent, one employer each, withholding left blank (so the state and local income tax that feeds federal Schedule A line 5a is the computed tax of each jurisdiction, floored at 0, plus the employee state payroll contributions), options at their defaults, `niitStateTaxAllocation` "prorate". Rounding: each form line whole dollars, half up (IT-201-I p.2 "Increase amounts that are 50 cents or more to the next dollar"); worksheet lines keep cents; ratios at 4 decimals where the form says so.

Payroll (2025 engine parameters, `research/22` header): Social Security 6.2% to 176,100; Medicare 1.45%; NY disability 31.20 flat; NY paid family leave 0.388% of gross, maximum 354.53; NJ unemployment plus workforce 0.425% of the first 43,300; NJ disability 0.23% and family leave 0.33% of the first 165,400. Contributions follow the work state.

Sources (all 2025 unless noted):
- IT-201 and IT-201-I: https://www.tax.ny.gov/pdf/2025/inc/it201_2025_fill_in.pdf, https://www.tax.ny.gov/pdf/2025/inc/it201i_2025.pdf
- New York State and New York City Tax Tables: https://www.tax.ny.gov/pit/file/tax-tables/it201i-2025.htm
- IT-196 and IT-196-I: https://www.tax.ny.gov/pdf/2025/inc/it196_2025_fill_in.pdf, .../it196i_2025.pdf
- IT-112-R and IT-112-R-I: https://www.tax.ny.gov/pdf/2025/inc/it112r_2025_fill_in.pdf, .../it112ri_2025.pdf
- IT-213 and IT-213-I: https://www.tax.ny.gov/pdf/2025/inc/it213_2025_fill_in.pdf, .../it213i_2025.pdf
- IT-215 and IT-215-I: https://www.tax.ny.gov/pdf/2025/inc/it215_2025_fill_in.pdf, .../it215i_2025.pdf
- IT-216 and IT-216-I: https://www.tax.ny.gov/pdf/2025/inc/it216_2025_fill_in.pdf, .../it216i_2025.pdf
- IT-270 and IT-270-I: https://www.tax.ny.gov/pdf/2025/inc/it270_2025_fill_in.pdf, .../it270i_2025.pdf
- Y-203 and Y-203-I: https://www.tax.ny.gov/pdf/2025/inc/y203_2025_fill_in.pdf, .../y203i_2025.pdf
- IT-203-I: https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf
- NJ-1040NR and instructions: https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040nr.pdf, .../2025/1040nri.pdf
- NJ-1040 instructions (Schedule NJ-COJ): https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf
- GIT-3W (January 2026): https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git3w.pdf

# Part 1: households (a) and (c)

## Household (a): single, New York City (Brooklyn) resident, one child age 2, 2025

Inputs: filing status single (as given; a single parent who keeps up a home for a qualifying child would normally qualify for head of household, but the household is worked as single); lives in New York City all year; works in New York, not in Yonkers. Salary 36,000; 401(k) 1,000; no health premiums; interest 200; one child age 2 at year end (qualifying child, not a student); childcare paid 6,000 for the child; no dependent care FSA; renter (property tax 0, mortgage 0); cash donations 300.

Wages: box 1 = 36,000 - 1,000 = 35,000. Social Security and Medicare wages 36,000. Payroll: Social Security 2,232.00, Medicare 522.00, NY disability 31.20, NY family leave 0.388% x 36,000 = 139.68 (below the 354.53 maximum). `payroll_total` = 2,232 + 522 + 31 + 140 = 2,925.

### Federal Form 1040 (single)

- Line 1z 35,000; line 2b 200; line 11 AGI 35,200.
- Schedule A (for the comparison only): 5a = `ny_tax` floored at 0 (computed -1,195, so 0) + `nyc_tax` 283 + 31.20 + 139.68 = 453.88, 454; 5b 0; line 11 gifts 300; line 17 = 754. Standard deduction 15,750 is larger: standard. Stable on the first pass (no state amount can lift itemized above 15,750).
- Line 15 taxable income = 35,200 - 15,750 = 19,450. Tax Table single row 19,450 to 19,500 (midpoint 19,475: 1,192.50 + 12% x 7,550 = 2,098.50) = 2,099. Line 16 = 2,099.
- Form 2441: line 2 one qualifying person (age 2), expenses 6,000; line 3 = 3,000 (one qualifying person); line 4 earned income 35,000; line 5 = 35,000; line 6 = 3,000; line 7 AGI 35,200; line 8 decimal (over 35,000, not over 37,000) .24; line 9 = 720; line 10 tax limit 2,099; line 11 credit 720.
- Schedule 8812: 1 child under 17 x 2,200 = 2,200; AGI below 200,000, no reduction. Credit Limit Worksheet A: 2,099 - 720 = 1,379. Line 14 nonrefundable credit 1,379. Line 16a = 2,200 - 1,379 = 821; line 16b = 1 x 1,700; line 17 = 821; line 19 = 35,000 - 2,500 = 32,500; line 20 = 4,875; line 27 additional child tax credit 821.
- EIC (one child, single): investment income 200 (at most 11,950). Worksheet A line 1 earned income 35,000: Table row 35,000 to 35,050 = 2,462. Line 3 AGI 35,200 differs and is not less than 23,350: Table row 35,200 to 35,250 = 2,430. Smaller: EIC 2,430.
- Form 6251: line 4 = 19,450, below the 88,100 exemption: no AMT. Forms 8959 and 8960: 0.
- `fed_total_tax` = 2,099 - 720 - 1,379 - 821 - 2,430 = -3,251.

### New York IT-201 (filing status 1, single; item H one dependent)

| Line | Amount | Form text and working |
|---|---|---|
| 1 | 35,000 | Wages (Form 1040 line 1z) |
| 2 | 200 | Taxable interest |
| 3 to 16 | 0 | |
| 17 | 35,200 | "Add lines 1 through 11 and 13 through 16" |
| 18 | 0 | 401(k) is already out of box 1 |
| 19 | 35,200 | Federal AGI |
| 20 to 23 | 0 | |
| 24 | 35,200 | "Add lines 19 through 23" |
| 25 to 31, 32 | 0 | |
| 33 | 35,200 | New York AGI |
| 34 | 8,000 | Standard (single, item C No). IT-196: lines 5 and 41 cancel (income taxes are "A. State and local income taxes ... from Form IT-196, line 5", IT-196-I line 41); lines 6, 10 are 0; line 16 gifts 300; line 49 = 300. "enter the larger of the Standard or Itemized deduction" (IT-201-I p.11): 8,000 |
| 35 | 27,200 | 35,200 - 8,000 |
| 36 | 1,000 | "multiply the number of dependents listed in item H by 1,000" |
| 37, 38 | 26,200 | "Subtract line 36 from line 35 ... Enter this amount on both line 37 and line 38" |
| 39 | 1,278 | "Is line 33 ... $107,650 or less? If Yes, find your New York State tax using the 2025 New York State Tax Table" (line 38 under 65,000). Table row 26,200 to 26,250, single column: 1,278 (check: 600 + 5.5% x (26,225 - 13,900) = 1,277.88) |
| 40 | 0 | Household credit table 1 (single): federal AGI "28,000 ... No credit is allowed" |
| 41 to 43 | 0 | No other-state tax |
| 44 | 1,278 | |
| 45 | 0 | |
| 46 | 1,278 | Total New York State taxes |
| 47 | 26,200 | "enter the line 38 amount on line 47" (no Charitable Gifts Trust Fund gift) |
| 47a | 905 | "Is line 47 ... less than $65,000? If Yes, find your New York City resident tax using the 2025 New York City Tax Table". Row 26,200 to 26,250, single column: 905 (check: 858 + 3.819% x 1,225 = 904.78) |
| 48 | 0 | NYC household credit table 4 (single): "12,500 ... No credit is allowed" |
| 49 | 905 | 47a - 48 |
| 50, 51 | 0 | |
| 52 | 905 | |
| 53 | 0 | |
| 54 | 905 | |
| 54a to 54e | 0 | No self-employment |
| 55, 56, 57 | 0 | Not a Yonkers resident, no Yonkers wages |
| 58 | 905 | "add lines 54 and 54e through 57" |
| 59, 60 | 0 | Sales or use tax out of scope |
| 61 | 2,183 | "add lines 46, 58, 59, and 60" = 1,278 + 905 |
| 62 | 2,183 | |
| 63 | 1,000 | IT-213 below |
| 64 | 744 | IT-216 line 25 = line 14 744 + line 24 0 (below) |
| 65 | 729 | IT-215 line 16 (below) |
| 69 | 63 | "filing status 1, 3, or 4 ... $250,000 or less $ 63" (Table 1, 12 months); income = line 19, no IRA distributions |
| 69a | 53 | Single schedule: "12,000 500,000 $ 21 plus 0.228% of the excess over $12,000" on NYC taxable income 26,200: 21 + 32.376 = 53.38 |
| 70 | 365 | IT-215 Worksheet C (below) |
| 70a | 141 | IT-270 (below) |

IT-213 (Empire State child credit): line 1 "Number of qualifying children under age 4" = 1; line 2 = 1,000; line 3 = 0; line 4 = 0; line 5 = 1,000; line 6 "federal adjusted gross income rounded down to the nearest $1,000" = 35,000; line 7 (less than 75,000) = 0; line 8 = 0; line 9 = 1,000.

IT-216 (2025): line 3 one qualifying person; line 3a 6,000; line 5 "smallest of line 3a ... 3,000 if one qualifying person" = 3,000; line 6 earned income 35,000; line 7 (not joint) 35,000; line 8 = 3,000; line 9 = IT-201 line 19 35,200; line 10 "Table for line 10": over 35,000, not over 37,000, .24; line 11 = 720; line 12 = 720; line 13 New York AGI 35,200, limitation table row "35,000 - 35,200 1.033" (35,200 is not over 35,200); line 14 = 720 x 1.033 = 743.76, 744. New York City part: Worksheet 2 caution "If your FAGI is over $30,000 ... stop; you do not qualify": line 24 = 0. Line 25 = 744.

IT-215: line 1 yes; line 2 investment income 200, not over 11,950; line 10 federal EIC 2,430; line 11 .30; line 12 = 729. Worksheet B: line 1 IT-201 line 39 1,278; line 2 resident credit 0; line 5 = 1,278. Line 13 = 1,278; line 14 household credit (IT-201 line 40) 0; line 15 = 0; line 16 = 729. NYC EIC Worksheet C: NYAGI 35,200 is in "$22,500 $40,000 Skip lines 2-5 .15"; line 1 = 2,430; line 2 = .15; line 3 = 364.50, 365 (IT-215 line 27, IT-201 line 70).

IT-270 (income tax elimination credit): A one dependent, yes; B line 54 905, not zero; C threshold "Married filing separate return, Single or Head of household ... 1 $31,503", AGI 35,200 exceeds it by 3,697, not more than 5,000; D investment income 200; E no. Line 1 = 35,200; line 2 = 31,503; line 3 = 3,697; line 4 = 1,303; line 5 "rounded to the fourth decimal place" = 0.2606; line 6 = 905; line 7 = 0; line 8 = 365; line 9 = 365; line 10 = 540; line 11 = 540 x 0.2606 = 140.72, 141.

Results:
- `ny_tax` = 1,278 - 1,000 - 744 - 729 = -1,195.
- `nyc_tax` = 905 - 0 (city care) - 63 - 53 - 365 - 141 = 283.
- `yonkers_tax` = 0; `nj_total_tax` = 0.
- Check against the form: line 62 2,183 less refundable credits on lines 63 to 70a (1,000 + 744 + 729 + 63 + 53 + 365 + 141 = 3,095) = -912 = -1,195 + 283.

Totals: `total_tax` = -3,251 + 2,925 - 1,195 + 283 + 0 + 0 = -1,238.

## Household (c): head of household, Yonkers resident working in New York City, two children, 2025

Inputs: filing status head of household; lives in Yonkers all year; works in New York City (a New York job not in Yonkers, `workInYonkers` false). Salary 95,000; 401(k) 6,000; health premiums 2,400; interest 800; children age 5 and 12 at year end (qualifying children, not students); childcare paid 4,000 for the 5-year-old; no FSA; property tax 7,500; mortgage interest 9,000; cash donations 1,500.

Wages: box 1 = 95,000 - 6,000 - 2,400 = 86,600. Social Security and Medicare wages 92,600. Payroll: Social Security 5,741.20, Medicare 1,342.70, NY disability 31.20, NY family leave 0.388% x 95,000 = 368.60, capped 354.53. `payroll_total` = 5,741 + 1,343 + 31 + 355 = 7,470.

### Federal Form 1040 (head of household)

- Line 1z 86,600; line 2b 800; line 11 AGI 87,400.
- Schedule A: 5a = `ny_tax` 2,517 + `yonkers_tax` 422 + 31.20 + 354.53 = 3,324.73, 3,325; 5b 7,500; 5d = 5e = 10,825 (under the cap); 8a 9,000; line 11 gifts 1,500; line 17 = 21,325. Standard deduction 23,625 is larger: standard. Stable on the first pass.
- Line 15 taxable income = 87,400 - 23,625 = 63,775. Tax Table head of household row 63,750 to 63,800 (midpoint 63,775: 1,700 + 12% x 46,775 = 7,313.00) = 7,313.
- Form 2441: two qualifying persons (ages 5 and 12, both under 13; I2441-25 p.4 "$6,000 if you have two or more qualifying persons even if you only incurred expenses for just one of them", `research/08`); line 3 = 4,000; lines 4, 5 = 86,600; line 6 = 4,000; line 8 decimal (over 43,000) .20; line 9 = 800; line 11 credit 800.
- Schedule 8812: 2 x 2,200 = 4,400; AGI below 200,000. Credit Limit Worksheet A: 7,313 - 800 = 6,513, so 4,400 used in full; additional child tax credit 0.
- EIC: AGI 87,400 is above the two-child completed phaseout: 0.
- Form 6251: line 4 = 63,775, below 88,100: no AMT. Forms 8959, 8960: 0.
- `fed_total_tax` = 7,313 - 800 - 4,400 = 2,113.

### New York IT-201 (filing status 4, head of household; item H two dependents; Yonkers resident, not a New York City resident)

| Line | Amount | Form text and working |
|---|---|---|
| 1 | 86,600 | Wages |
| 2 | 800 | Interest |
| 17 | 87,400 | |
| 18 | 0 | |
| 19 | 87,400 | Federal AGI |
| 24 | 87,400 | |
| 32 | 0 | |
| 33 | 87,400 | New York AGI |
| 34 | 18,000 | Itemized, from IT-196 below (larger than the head of household standard deduction 11,200) |
| 35 | 69,400 | 87,400 - 18,000 |
| 36 | 2,000 | 2 dependents x 1,000 |
| 37, 38 | 67,400 | |
| 39 | 3,459 | Line 33 not over 107,650 and line 38 "$65,000 or more, use the New York State tax rate schedule". Head of household: "20,900 107,650 901 plus 5.5% of the excess over $20,900": 901 + 5.5% x 46,500 = 3,458.50, 3,459 |
| 40 | 0 | Household credit table 2 (status 4), household size 3: "32,000 ... No credit is allowed" |
| 41 to 43 | 0 | |
| 44 | 3,459 | |
| 45 | 0 | |
| 46 | 3,459 | |
| 47 to 54 | 0 | Not a New York City resident (IT-201-I line 47 "NYC full-year residents only"); New York City has no tax on nonresident wages |
| 54a to 54e | 0 | |
| 55 | 422 | Yonkers worksheet below ("If you were a resident of Yonkers, did you enter an amount that is more than 0 on line 46? ... If Yes, complete the Yonkers worksheet") |
| 56 | 0 | Line 56 is for "not a resident of Yonkers" |
| 57 | 0 | |
| 58 | 422 | |
| 59, 60 | 0 | |
| 61 | 3,881 | 3,459 + 422 |
| 62 | 3,881 | |
| 63 | 462 | IT-213 |
| 64 | 480 | IT-216 line 25 = line 14 480 + line 24 0 |
| 65 | 0 | No federal EIC (IT-215 line 1 "If No, stop") |
| 69, 69a, 70, 70a | 0 | New York City residents only |

IT-196: line 5 income taxes (entered and then removed on line 41, item A); line 6 real estate taxes 7,500 (no federal cap on the New York deduction: "Your New York State itemized deduction for state and local taxes you paid is not subject to this federal limit"); line 9 = line 5 + 7,500; line 10 mortgage interest 9,000; line 15 = 9,000; line 16 gifts 1,500; line 19 = 1,500; line 40 = line 5 + 18,000 (federal AGI not over 374,800 for head of household, so no Line 40 worksheet limit); line 41 = line 5; line 42 = 18,000; lines 43, 44 = 0; line 45 = 18,000; line 46 = 0 (New York AGI not over 100,000); line 47 = 18,000; line 48 = 0; line 49 = 18,000.

IT-213: line 1 = 0; line 2 = 0; line 3 "at least 4 years old but under age 17" = 2; line 4 = 660; line 5 = 660; line 6 = 87,000 (rounded down); line 7 = 87,000 - 75,000 = 12,000; line 8 = 12,000 x 1.65% = 198; line 9 = 462.

IT-216 (2025): line 3 two qualifying persons ("It is possible to have no expenses for a qualifying person. You should enter 0 for qualifying persons with no expenses", IT-216-I line 3); line 3a 4,000; line 5 "smallest of ... line 3a ... 6,000 if two qualifying persons" = 4,000; line 6 = 86,600; line 7 = 86,600; line 8 = 4,000; line 9 = 87,400; line 10 (over 43,000) .20; line 11 = 800; line 12 = 800; line 13 New York AGI 87,400, limitation table row "65,000 - 150,000 0.600"; line 14 = 480. Line 24 = 0 (not a city resident). Line 25 = 480.

IT-215: line 1 No (no federal EIC): 0.

Yonkers worksheet (IT-201-I p.17): a line 46 3,459; b IT-213 line 9 462; c 0; d "Amount from Form IT-216, Claim for Child and Dependent Care Credit, line 14" 480; e IT-215 line 16 0; f, g 0; h "Total from lines 69 and 69a" 0; i 0; j = 942; k 0; l = 942; m = 3,459 - 942 = 2,517; n 0.1675; o = 2,517 x 0.1675 = 421.60, 422.

Results:
- `ny_tax` = 3,459 - 462 - 480 - 0 = 2,517.
- `yonkers_tax` = `yonkers_surcharge` 422 + `yonkers_earnings_tax` 0 = 422.
- `nyc_tax` = 0; `nj_total_tax` = 0.

Totals: `total_tax` = 2,113 + 7,470 + 2,517 + 0 + 422 + 0 = 12,522.


## Comparison with the draft's rules, households (a) and (c)

Each household was run by hand through the New York residents draft (since folded into `docs/spec.md`) (sections 1, 4 to 6, 8B, 8B.1 to 8B.3, 8D, 8D.1, 8E.1, 10, 11, 14) on top of `docs/spec.md` and the filing-statuses draft. Result: **no different number on any line** of either household. Lines that exercise a draft rule:

| Household | Line | Draft rule | Form and draft agree |
|---|---|---|---|
| a | IT-201 line 39 1,278 | 8B line 39, today's Tax Table emulation (midpoint, published bases) | yes |
| a | line 40 0, NYC line 48 0 | 8B line 40 Table 1; 8D line 48 table 4 | yes |
| a | NYC line 47a 905 | 8D Tax Table emulation, band 26,200 to 26,250 | yes |
| a | line 63 1,000 | 8B.1 ("aged 3 or younger" equals the form's "under age 4" at year end) | yes |
| a | line 64 744 | 8B.3 with line 13 = IT-201 line 33; "over / not over" row at 35,200 | yes |
| a | line 65 729 | 8B.2, L15 = min(1,278, 0) | yes |
| a | lines 69 63, 69a 53 | 8D, 14.5 | yes |
| a | line 70 365 | 8D, rate 0.15, round(364.50) half up | yes |
| a | line 70a 141 | 8D.1, base = line 54 - city care - line 70 (school credits not subtracted, as IT-270 lines 6 to 10) | yes |
| a | city care part 0 | 8D line 64 city part, AGI over 30,000 | yes |
| a | Schedule A 5a 454 | section 6, each jurisdiction floored separately (NY -1,195 to 0, NYC 283) | not form-determined; standard deduction either way |
| c | line 34 18,000 | 8B line 34 with IT-196 unchanged | yes |
| c | line 39 3,459 | 8B line 39, rate schedule at line 38 65,000 or more | yes |
| c | lines 63 462, 64 480 | 8B.1, 8B.3 (two qualifying persons, cap 6,000) | yes |
| c | line 55 422 | 8E.1, m = line 46 - 63 - 64 state part - 65 | yes |
| c | NYC lines 0, no Y-203 | section 1 table, 8D, 8E.2 | yes |

Wording points found while doing this (no number changes in these households):

1. AMBIGUITY (cosmetic), draft 8B table rows 35 to 38: the row "38 taxable income = max(0, line 35 - line 36)" skips line 37. Form: "Subtract line 36 from line 35. The result is your taxable income. Enter this amount on both line 37 and line 38. If line 36 is more than line 35, leave line 37 and line 38 blank." Proposed wording: "37, 38 taxable income: max(0, line 35 - line 36), the same number on both lines". Same result either way.
2. Rule not exercised by (a) or (c), noted because it is a form difference: draft 8D row "64 city part (IT-216 line 24), 2025" sets L4 = round4(min(1, dependents under 4 / dependents under 13)). IT-216-I Worksheet 2 line 4 divides "Amount from line 23 on Form IT-216" by "Amount from line 3a on Form IT-216", and line 23 is "the portion of the total expenses from line 3a that was paid for children under 4 years old". The form ratio is of expenses, not of children (`research/19` A2e also says "expenses for under-4 children / all expenses"). Example: FAGI 25,000, one child age 2 with expenses 3,000 and one child age 8 with expenses 0, state credit 1,000: form L4 = 1.0000, city credit 750; draft L4 = 0.5000, city credit 375. The calculator has one `childcare` total, so the draft needs to say the count ratio is a stand-in for the expense split (or add an input); `[OPEN 15]` today covers only the rounding.

# Part 2: households (b) and (d)

## Household (b): married filing jointly, New York State home outside New York City and Yonkers, one spouse works in New Jersey, 2025

Inputs: home "NY". Spouse A works in New Jersey: salary 110,000, 401(k) 8,000. Spouse B works in New York (not Yonkers): salary 70,000, 401(k) 3,000, health premiums 3,000. Dependents age 3 and age 8 (not students); childcare 6,000, all paid for the 3-year-old; no dependent care FSA. Interest 1,500; ordinary dividends 2,000 (qualified 1,500); long-term gains 3,000. Property tax 14,000 (no STAR credit or rebate); mortgage interest 16,000; cash donations 4,000.

Wages:
- Spouse A: box 1 = 110,000 - 8,000 = 102,000. Social Security and Medicare wages 110,000. NJ wages 102,000.
- Spouse B: box 1 = 70,000 - 3,000 - 3,000 = 64,000. Social Security and Medicare wages 67,000. NJ wages 70,000 - 3,000 = 67,000 (health premiums stay in for New Jersey).

Payroll:
- Spouse A (New Jersey job): Social Security 6,820.00, Medicare 1,595.00, NJ unemployment and workforce 184.03, NJ disability 253.00, NJ family leave 363.00. No New York disability or family leave.
- Spouse B (New York job): Social Security 4,154.00, Medicare 971.50, NY disability 31.20, NY family leave 271.60.
- `payroll_total` = 6,820 + 1,595 + 184 + 253 + 363 + 4,154 + 972 + 31 + 272 = 14,644.

### NJ-1040NR (status 2, joint)

The form has Column A "Amount of Gross Income (Everywhere)" and Column B "Amount From New Jersey Sources".

- Line 15 column A = 102,000 + 67,000 = 169,000. Instructions, line 15 column A: "Enter the total of State wages ... from all employment both inside and outside New Jersey ... If you were employed outside New Jersey, you may need to adjust your wages to reflect New Jersey tax law. For example, if you had a Section 125 cafeteria plan that is taxable for New Jersey purposes but is not included in box 16 of your W-2, you must add that amount back into your State wages." So Spouse B's 3,000 premiums are added back; 401(k) stays out ("contributions to retirement plans (other than 401(k) Plans) are included").
- Line 15 column B = 102,000 (Spouse A's New Jersey wages).
- Line 16 interest 1,500, line 17 dividends 2,000, line 19 net gains 3,000 in column A; column B 0 (intangible income of a nonresident not connected with a New Jersey business).
- Line 29 column A = 175,500; column B = 102,000.
- Line 30 exemptions: line 13a = 2 (yourself, spouse) x 1,000 + line 13b = 2 (qualified dependent children) x 1,500 = 5,000. Instructions line 30: "From line 13a ___ x $1,000 ... From line 13b ___ x $1,500". Line 38 = 5,000.
- Line 39 = 175,500 - 5,000 = 170,500 ("Subtract line 38 from line 29, column A").
- Line 40: 100,000 or more, rate schedule Table B (joint): 170,500 x .0637 - 4,042.50 = 6,818.35, 6,818.
- Line 41 = 102,000 / 175,500 = 0.58119..., 0.5812. Instructions: "Divide the amount on line 29, column B by the amount on line 29, column A. Carry your result to four decimal places ... if the amounts used were $20,000 ... divided by $30,000 ... the result would be 66.67% or .6667" (the example rounds; truncation would give .6666).
- Line 42 = 6,818 x 0.5812 = 3,962.62, 3,963. Lines 43 to 46 0; line 47 = line 49 = 3,963. `nj_total_tax` = 3,963.

### IT-201 (status 2) with IT-196

- Line 1 wages 166,000; line 2 interest 1,500; line 3 dividends 2,000; line 7 capital gain 3,000; line 17 = line 19 federal AGI = 172,500. No additions or subtractions; line 33 New York AGI = 172,500.
- IT-196: line 5 = federal Schedule A line 5a = 8,064 (IT-196-I "Lines 5 through 7 ... enter the applicable amounts from federal Schedule A, lines 5a, 5b, and 5c"); line 6 = 14,000 (no federal cap on the New York form: "Your New York State itemized deduction for state and local taxes you paid is not subject to this federal limit"); line 9 = 22,064; line 10 = 16,000; line 15 = 16,000; line 16 = 4,000; line 19 = 4,000. Line 40: line 19 of IT-201 is not over 408,850 (joint), so not limited: 42,064. Line 41 = 8,064 (subtraction A, "State and local income taxes ... from Form IT-196, line 5"; AGI not over Table 1's 408,850, so the plain total). Line 42 = 34,000. Line 46: Worksheet 3 line 2 for status 2 is 200,000 and NYAGI 172,500 is below it ("If line 2 is more than line 1, leave line 46 blank"). Line 47 = 34,000. Line 49 = 34,000.
- Line 34 = 34,000 (more than the 16,050 joint standard deduction; itemizing wins for New York).
- Line 35 = 138,500. Line 36 = 2 x 1,000 = 2,000. Line 37 = line 38 = 136,500.
- Line 39: NYAGI over 107,650 and line 38 not over 161,550: joint Tax computation worksheet 1 (IT-201-I p.34). "Multiply line 2 by 5.5% (0.055) (Stop: If the line 1 amount is $157,650 or more, skip lines 4 through 8 and enter the line 3 amount on line 9)". 136,500 x 0.055 = 7,507.50; line 39 = 7,508.
- Line 40 household credit: Table 2, federal AGI far above the last band: 0.
- Line 41 resident credit = IT-112-R line 34 = 3,963 (below).
- Line 42 0; line 44 = 7,508 - 0 - 3,963 = 3,545; line 46 = 3,545.

### IT-112-R (New Jersey)

- Part 1 column A (IT-112-R-I: "If you marked filing status Married filing joint, include in column A the amounts for both spouses"): line 1 166,000, line 2 1,500, line 3 2,000, line 7 3,000, line 18 = line 20 = line 22 = 172,500.
- Column B: line 1 = 102,000 (Spouse A's wages taxed by New Jersey; New Jersey and federal measures agree because Spouse A has no section 125 amount). Lines 2, 3, 7 column B = 0: "Do not enter in column B any amount of income ... from interest or dividends from intangible assets unless it is received from an asset connected with a trade or business conducted in the other taxing authority." Line 22 column B = 102,000.
- Line 24 = 3,963 ("the amount of income tax you calculated on your return for the other taxing authority minus any credits allowed against this tax").
- Line 25 worksheet: a = IT-201 line 39 7,508; b = line 40 0; c = 7,508.
- Line 26 = 102,000 / 172,500 = 0.59130..., 0.5913.
- Line 27 = 7,508 x 0.5913 = 4,439.48, 4,439.
- Line 28 = lesser of 3,963 and 4,439 = 3,963. Line 30 = 3,963.
- Line 31 = 7,508; line 32 = 0 (household credit first, IT-112-R-I line 32 ordering); line 33 = 7,508; line 34 = 3,963, to IT-201 line 41.

### IT-213 Empire State child credit (IT-201 line 63)

- Line 1 "Number of qualifying children under age 4" = 1; line 2 = 1,000. Line 3 "at least 4 years old but under age 17" = 1; line 4 = 330. Line 5 = 1,330.
- Line 6 = 172,500 rounded down to 172,000 (IT-213-I "Round down the amount from Form IT-201, line 19 to the nearest $1,000").
- Line 7 = 172,000 - 110,000 = 62,000. Line 8 = 62,000 x 1.65% = 1,023. Line 9 = 307.

### IT-215 (IT-201 line 65)

Federal earned income credit is 0 (AGI 172,500), so 0.

### IT-216 child and dependent care credit (IT-201 line 64)

- Line 3 = 2 qualifying persons (both under 13). Column C: 6,000 for the 3-year-old, 0 for the 8-year-old (IT-216-I line 3 column C: "It is possible to have no expenses for a qualifying person. You should enter 0 for qualifying persons with no expenses"). Line 3a = 6,000.
- Line 5 = smallest of 6,000 and "6,000 if two qualifying persons" = 6,000. Line 6 = 102,000 (Spouse A), line 7 = 64,000 (Spouse B); line 8 = 6,000.
- Line 9 = 172,500; line 10 table "43,000 - No limit .20"; line 11 = 1,200.
- Line 12 = 1,200; line 13 New York AGI 172,500, table row "150,000 - No Limit 0.200"; line 14 = 240. Not a New York City resident: line 25 = 240 to IT-201 line 64.

### New York result

`ny_tax` = line 46 - line 63 - line 64 - line 65 = 3,545 - 307 - 240 - 0 = 2,998.

### Federal Form 1040 (joint)

- Line 1z 166,000; 2b 1,500; 3a 1,500 / 3b 2,000; 7 3,000; line 11 AGI 172,500.
- Schedule A: 5a = `ny_tax` 2,998 + `nj_total_tax` 3,963 + state payroll contributions 1,102.83 (184.03 + 253 + 363 + 31.20 + 271.60) = 8,063.83, 8,064. 5b 14,000. 5d 22,064. Modified AGI below 500,000: 5e = min(22,064, 40,000) = 22,064. Line 8a 16,000; line 11 4,000 (below 60% of AGI). Line 17 = 42,064, more than the 31,500 joint standard deduction: itemize.
- Line 15 = 172,500 - 42,064 = 130,436.
- Qualified Dividends and Capital Gain Tax Worksheet: L1 130,436; L2 1,500; L3 3,000; L4 4,500; L5 125,936; L6 96,700; L7 96,700; L8 96,700; L9 0; L10 4,500; L11 0; L12 4,500; L13 600,050; L14 130,436; L15 125,936; L16 4,500; L17 4,500; L18 675.00; L19 4,500; L20 0; L21 0; L22 tax on 125,936 (Tax Computation Worksheet, 22%: 125,936 x 0.22 - 10,172.00 = 17,533.92); L23 18,208.92; L24 tax on 130,436 = 18,523.92; L25 18,208.92. Line 16 = 18,209.
- Form 6251: line 4 = 130,436 + 22,064 = 152,500; exemption 137,000; tentative minimum tax about 26% x 11,000 + 15% x 4,500 = 3,535, below 18,209: no AMT.
- Form 2441: two qualifying persons, limit 6,000, expenses 6,000, both spouses' earned income above it; AGI over 43,000: 20%; credit 1,200.
- Schedule 8812: 2 x 2,200 = 4,400, AGI below 400,000, fully usable. Refundable part 0.
- EIC 0. Form 8960: modified AGI below 250,000: 0. Form 8959: no Medicare wages over 200,000: 0.
- `fed_total_tax` = 18,209 - 1,200 - 4,400 = 12,609.

Fixed point: no New York or New Jersey line reads the federal return here (IT-196 line 5 is removed again on line 41; NJ-1040NR reads no other return), so the second pass reproduces the first.

### Totals, household (b)

| Item | Amount |
|---|---|
| `fed_total_tax` | 12,609 |
| `payroll_total` | 14,644 |
| `ny_tax` | 2,998 |
| `nyc_tax`, `yonkers_tax` | 0, 0 |
| `nj_total_tax` | 3,963 |
| `total_tax` | 34,214 |

Other draft output keys: `ny_deduction` 34,000 (itemized), `ny_taxable_income` 136,500, `ny_tax_before_credits` 7,508, `ny_resident_credit` 3,963, `ny_credits` 3,963, `ny_base_tax` 3,545, `ny_income_taxed_by_nj` 102,000, `ny_escc` 307, `ny_care_credit` 240, `ny_eitc` 0, `nj_gross_income` 175,500, `nj_nr_source_income` 102,000, `nj_exemptions` 5,000, `nj_taxable_income` 170,500, `nj_tax_before_credits` 6,818, `nj_nr_income_pct` 0.5812.

## Household (d): married filing jointly, New Jersey home, one spouse works at a Yonkers job, 2025

Inputs: home "NJ". Spouse A works in New York at a job located in Yonkers (`workInYonkers` true): salary 85,000, 401(k) 5,000. Spouse B works in New Jersey: salary 60,000, 401(k) 2,000. One dependent age 10. Interest 500. Property tax 11,000. No mortgage, donations or childcare.

Wages:
- Spouse A: box 1 80,000; Social Security and Medicare wages 85,000; NY source wages 80,000; NJ wages 80,000.
- Spouse B: box 1 58,000; Social Security and Medicare wages 60,000; NJ wages 58,000.

Payroll:
- Spouse A: Social Security 5,270.00, Medicare 1,232.50, NY disability 31.20, NY family leave 329.80.
- Spouse B: Social Security 3,720.00, Medicare 870.00, NJ unemployment and workforce 184.03, NJ disability 138.00, NJ family leave 198.00.
- `payroll_total` = 5,270 + 1,233 + 31 + 330 + 3,720 + 870 + 184 + 138 + 198 = 11,974.

### IT-203 (status 2)

- Federal column: wages 138,000, interest 500, line 19 = line 31 (federal AGI) = 138,500. New York column: wages 80,000; line 31 = 80,000.
- IT-196: line 5 = 6,787 (computed as if itemizing federally, IT-196-I: "If you did not claim an itemized deduction for taxes you paid on your federal income tax return, calculate the amounts ... as if you had"), line 6 11,000, line 9 = line 40 = 17,787, line 41 = 6,787, line 42 = 11,000, line 46 blank (NYAGI below 200,000), line 49 = 11,000. Line 33 = larger of 11,000 and the 16,050 standard deduction: standard 16,050.
- Line 35 dependent exemption 1,000. Line 37 = 138,500 - 16,050 - 1,000 = 121,450.
- Line 38: NYAGI over 107,650, line 37 not over 161,550: joint worksheet 1. L3 = 121,450 x 0.055 = 6,679.75; L4 = 1,202 + 5.5% x (121,450 - 27,900) = 6,347.25; L5 = 332.50; L6 = 30,850; L7 = 30,850 / 50,000 = 0.6170; L8 = 205.15; L9 = 6,552.40; line 38 = 6,552.
- Line 39 household credit 0; IT-215 0 (no federal EIC); IT-216 0 (no expenses); line 44 = 6,552.
- Line 45 = 80,000 / 138,500 = 0.5776. Line 46 = 6,552 x 0.5776 = 3,784.44, 3,784. `ny_tax` = 3,784.
- Line 53 Yonkers nonresident earnings tax = 400 (Y-203 below). IT-203-I line 53: "Did you earn wages ... in Yonkers ...? If Yes, complete Form Y-203 ... Enter the amount of tax on line 53".

### Y-203 (Spouse A)

- Line 1 "Gross wages and other employee compensation": wages "as defined under section 3401(a)" (Y-203-I Definitions), which for a private employee excludes the 401(k) deferral; the listed add-backs are only 414(h) and New York City public employer section 125 plans. Line 1 = 80,000 (whole job in Yonkers, no Schedule A allocation).
- Line 2 0; line 3 = line 3b = 80,000.
- Line 4: exclusion table, 12 months, "If the total of wages and net earnings (amount from line 3b) exceeds $30,000 for the year, there is no exclusion amount": 0.
- Line 5 = 80,000; line 6 = 80,000 x 0.005 = 400.
- Limitation on tax (Y-203-I): "As a Yonkers nonresident, you do not have to pay a higher tax than you would if you were a Yonkers resident. Use the instructions for Form IT-201 to figure your tax liability as a Yonkers resident." A New Jersey resident therefore figures the IT-201 Yonkers worksheet (IT-201-I line 55: a = line 46, minus IT-213, IT-216 line 14, IT-215 and other credits, times 16.75%) on an IT-201 drawn up as if the couple lived in Yonkers:
  - Without a New York resident credit for Spouse B's New Jersey wages (the draft's section 8E.3): line 39 6,552, line 40 0, line 41 0, line 46 6,552, IT-213 0 (330 - 1.65% x 28,000 = 330 - 462, below 0), IT-216 0, IT-215 0; m = 6,552; surcharge = 6,552 x 0.1675 = 1,097.46, 1,097.
  - With the resident credit a Yonkers resident couple would claim for tax paid to New Jersey on Spouse B's 58,000 (NJ-1040NR: 135,000 taxable, tax 4,684, income percentage 58,000 / 138,500 = 0.4188, 1,962; IT-112-R line 27 = 6,552 x 0.4188 = 2,744, credit 1,962): line 46 = 4,590; surcharge = 768.83, 769.
  - Either way the resident surcharge is above 400, so the limitation does not apply. Line 6 stays 400. `yonkers_earnings_tax` = 400.

### NJ-1040 (joint) with Schedule NJ-COJ

- Line 15 = 80,000 + 58,000 = 138,000; line 16a 500; line 29 = 138,500 (over 20,000).
- Line 30 to 38 exemptions = 2 x 1,000 + 1 x 1,500 = 3,500. Line 39 = 135,000.
- Line 40a = 11,000. Worksheet H line 1 11,000; line 2 = 11,000 (below 15,000); "STOP if you are claiming a credit for taxes paid to other jurisdictions".
- How many schedules: NJ-1040 instructions, "Same Income Taxed by More Than One Jurisdiction. If you pay tax to two jurisdictions on the same income, and the jurisdictions tax the same amount of income, complete only one Schedule NJ-COJ. Example: You have wages that are taxed by both city A and state B. Both the city and the state tax the full amount of your wages. Complete one Schedule NJ-COJ, reporting the full amount of wages." Yonkers qualifies as a jurisdiction: GIT-3W "Jurisdiction ... This is any state of the United States other than New Jersey, a political subdivision (e.g., county or municipality) of any state other than New Jersey, or the District of Columbia." New York taxes 80,000 of Spouse A's wages (IT-203 New York column) and Yonkers taxes the same 80,000 (Y-203 line 5), so one schedule, as in GIT-3W Example 4 ("The total tax paid to both the state and the city, $1,735, is compared to line 8, Schedule NJ-COJ").
- Schedule NJ-COJ, jurisdiction "New York State and Yonkers", code 99 (Multiple Jurisdictions): line 1 = min(80,000 taxed, 80,000 NJ wages) = 80,000; line 2 = 138,500; line 3 = 0.5776173.
  - Column A (property tax deduction): line 6 = 135,000 - 11,000 = 124,000; line 7 = 124,000 x .05525 - 2,775 = 4,076.00; line 8 = 4,076 x 0.5776173 = 2,354.37, 2,354; box 9a = 3,784 + 400 = 4,184; line 9 = 2,354.
  - Column B (no deduction): line 6 = 135,000; line 7 = 4,683.75, 4,684; line 8 = 2,705.56, 2,706; line 9 = 2,706.
- Worksheet I: (4,684 - 2,706) - (4,076 - 2,354) = 1,978 - 1,722 = 256, at least 50: deduction. Line 41 = 11,000, line 42 = 124,000, line 43 = 4,076, line 44 = 2,354, line 56 0.
- NJ child tax credit: child age 10, above 5: 0. NJ EITC, care credit 0.
- `nj_total_tax` = 4,076 - 2,354 = 1,722. The Yonkers tax raises box 9a but the credit is limited by line 8, so it changes nothing here.

### Federal Form 1040 (joint)

- AGI = 138,000 + 500 = 138,500.
- Schedule A: 5a = 3,784 + 400 + 1,722 + 881.03 (31.20 + 329.80 + 184.03 + 138 + 198) = 6,787.03, 6,787; 5b 11,000; 5d = 5e = 17,787; line 17 = 17,787, below 31,500: standard deduction.
- Taxable income 107,000; no qualified dividends or gains: Tax Computation Worksheet 107,000 x 0.22 - 10,172.00 = 13,368.
- Form 6251 line 4 = 107,000, below the 137,000 exemption: no AMT.
- Schedule 8812: one child under 17, 2,200. EIC 0. Forms 8959, 8960: 0.
- `fed_total_tax` = 13,368 - 2,200 = 11,168.

Fixed point: the federal return uses the standard deduction and IT-196 is not used, so the state results do not move on a second pass.

### Totals, household (d)

| Item | Amount |
|---|---|
| `fed_total_tax` | 11,168 |
| `payroll_total` | 11,974 |
| `ny_tax` | 3,784 |
| `yonkers_earnings_tax` = `yonkers_tax` | 400 |
| `nj_total_tax` | 1,722 |
| `total_tax` | 29,048 |

Other keys: `ny_tax_before_credits` 6,552, `ny_income_pct` 0.5776, `yonkers_wages_a` 80,000, `nj_coj_credit` 2,354, `nj_income_taxed_by_ny` 80,000, `nj_property_deduction` 11,000, `nj_uses_property_deduction` true.


## Comparison with the draft's rules, households (b) and (d)

Both households were then run through the New York residents draft (since folded into `docs/spec.md`) (on top of `docs/spec.md`, which now includes the filing-status rules) by hand, line by line. Result: **no difference on any line** in either household. The lines that exercise a new rule, and the draft rule that reproduces them:

| Household | Line | Hand-prepared | Draft | Draft rule |
|---|---|---|---|---|
| b | NJ-1040NR line 15 A / B | 169,000 / 102,000 | same | 5, 9B (NJ wages = gross minus 401(k), premiums added back) |
| b | NJ-1040NR lines 29A, 30, 39, 40 | 175,500, 5,000, 170,500, 6,818 | same | 9B |
| b | NJ-1040NR line 41, 42 | 0.5812, 3,963 | same | 9B round4 |
| b | IT-196 line 49, IT-201 line 34 | 34,000 itemized | same | 8B line 34 |
| b | IT-201 line 39 | 7,508 (worksheet 1 flat 5.5%) | same | 8B line 39 |
| b | IT-112-R lines 22A, 22B, 24 to 34 | 172,500, 102,000, 3,963, 7,508, 0.5913, 4,439, 3,963 | same | 8C |
| b | IT-201 lines 44, 46 | 3,545 | same | 8B |
| b | IT-213 | 307 | same | 8B.1 |
| b | IT-216 lines 5, 10, 13, 14 | 6,000, .20, 0.200, 240 | same | 8B.3 |
| b | `ny_tax` | 2,998 | same | 8B |
| b | Schedule A 5a | 8,064 | same | 6 |
| d | Y-203 lines 1, 4, 6 | 80,000, 0, 400 | same | 4 Yonkers wages, 8E.2 |
| d | Yonkers cap C | 1,097 (or 769, see below) | 1,097 | 8E.2, 8E.3 |
| d | NJ-COJ schedules | one, line 1 80,000, box 9a 4,184 | Schedule 1 only (L1Y = L1 = 80,000, TY = T), box 9a 4,184 | 9A |
| d | Worksheet I, `nj_total_tax` | 256, 1,722 | same | 9A, today |
| d | Schedule A 5a | 6,787 (standard deduction used) | same | 6 |

Observations (no number differs in these households, listed for the review):

1. OPEN, not exercised: section 8E.3 sets the resident-basis IT-201 line 41 to 0 for the Yonkers cap [OPEN 10]. Y-203-I says "Use the instructions for Form IT-201 to figure your tax liability as a Yonkers resident"; a Yonkers resident couple with a New Jersey worker would claim the IT-112-R credit (IT-112-R-I: "You may claim the resident credit ... if you had income sourced to and taxed by another state ... and you were a full-year ... resident of New York State"). In household (d) that gives C = 769 instead of 1,097; both are above 400, so the cap does not bind. A household where the cap binds would make the two readings give different Yonkers tax. Proposed wording if the owner prefers the fuller reading: "line 41 = the IT-112-R credit the return would have at a NY home (section 8C, with the NJ-1040NR of section 9B for the return's New Jersey workers)". If line 41 = 0 is kept, the draft should say it is a simplification that can only overstate the cap (never understate the tax).
2. OK-confirmed: NJ-1040NR line 41 is rounded, not truncated. "Carry your result to four decimal places" alone is ambiguous, but the instruction's example (20,000 / 30,000 = ".6667") rounds. In household (b) truncation would give 0.5811 and line 42 = 3,962 instead of 3,963; the draft's round4 is right.
3. OK-confirmed: IT-216 line 5 and Form 2441 line 3 use the 6,000 two-person limit even though all 6,000 was paid for one child (IT-216-I line 3: "It is possible to have no expenses for a qualifying person. You should enter 0"). The draft's count of dependents under 13 reproduces this.
4. OK-confirmed: one Schedule NJ-COJ when New York and Yonkers tax the same wage amount (NJ-1040 instructions "Same Income Taxed by More Than One Jurisdiction"; GIT-3W Example 4). The draft's Schedule 2 exists only when L1 - L1Y is above 0, which matches.
5. OPEN, not exercised: the draft measures Yonkers-taxed income before the Y-203 exclusion [OPEN 11]. GIT-3W defines income actually taxed as "after any adjustments allowed by the other jurisdiction but before deducting personal exemptions and standard or itemized deductions"; whether the Y-203 exclusion (up to 3,000 for Yonkers wages of 30,000 or less) is an "adjustment" or an exemption-like deduction is not settled by the text read. Household (d) has wages above 30,000, exclusion 0, so both readings give 80,000.
6. Note (not a draft difference): Schedule A line 5a at a NY home uses `ny_tax` after the refundable IT-213 and IT-216 credits (2,998), not IT-201 line 46 (3,545). This follows the assumed-withholding convention of `docs/spec.md` section 10 (assumed withheld = `ny_tax`), so it is consistent; with line 46 instead, household (b) federal tax would be about 0.22 x 547 = 120 lower.

# After the review's changes to the draft

The review of 2026-12-10 changed the draft (its "Review log"). None of the changes alters a line of these four households:
- IT-112-R line 24 now removes New Jersey tax on income New York does not tax. Household (b): line 22 column B 102,000 / NJ-1040NR line 29 column B 102,000 = 1, so line 24 stays 3,963.
- New York City care credit share: not reached ((a) has federal AGI over 30,000).
- Schedule NJ-COJ proration per GIT-3W: household (d) has one schedule with L1Y = L1 = 80,000, so box 9a stays 3,784 + 400 = 4,184.
- Dependent age split at 4: no child aged 4 or 5 in these households.
