# 22. Hand-worked returns: single, head of household, married filing separately (tax year 2025)

Prepared 2026-12-10 for the review of the filing-status rules, then a draft and now part of `docs/spec.md` (sections 1 to 14; choices in `docs/decisions.md`, 2026-12-10 entries).

**These are hand-prepared returns, not official figures.** Every line was worked from the official form text quoted in `research/14` (federal), `research/15` (New Jersey), `research/16` (New York), `research/17` (separate-return split), `research/04` and `research/09` (form lines today's spec already uses). A short script was used only as a calculator; it is not part of the repo. The returns were worked from the forms first and then compared with the draft's rules (last section). Use them as test anchors for the filing-status work, never as a source for `PARAMS`.

Common assumptions (the draft's scope): full-year New Jersey residents, New York nonresidents, age 25 to 64, nobody is anyone's dependent, one employer each, withholding left blank (so the state income tax that feeds federal Schedule A line 5a is the computed New York and New Jersey tax, `docs/spec.md` section 6), every dollar of New York wages is New York source, options at their defaults (`niitStateTaxAllocation` "prorate"). Rounding: each form line whole dollars, half up; worksheet lines keep cents as the form allows (`docs/spec.md` section 5).

Payroll (not status dependent, 2025 engine parameters): Social Security 6.2% to 176,100; Medicare 1.45%; NY disability 31.20 flat; NY paid family leave 0.388% of gross, maximum 354.53; NJ unemployment plus workforce 0.425% of the first 43,300; NJ disability 0.23% and family leave 0.33% of the first 165,400.

## Household 1: single, 2025

Inputs: salary 95,000 (works in NY); 401(k) 9,000; health premiums 2,400; interest 1,250.40; ordinary dividends 3,000 (qualified 2,000); short-term gains 500; long-term gains 4,000; property tax 8,500; mortgage interest 9,800; cash donations 2,500; no dependents.

Wages: box 1 = 95,000 - 9,000 - 2,400 = 83,600. Social Security and Medicare wages 92,600. NJ wages 95,000 - 9,000 = 86,000. Payroll: Social Security 5,741.20, Medicare 1,342.70, NY disability 31.20, NY family leave 354.53 (0.388% x 95,000 = 368.60, capped).

New York IT-203 (status 1)
- Federal column: wages 83,600, interest 1,250, dividends 3,000, capital gain 4,500; line 19 = line 31 = 92,350. NY column line 31 = 83,600.
- IT-196: property tax 8,500 + mortgage 9,800 + gifts 2,500 = 20,800 (line 5 income taxes are added and removed again on line 41; federal AGI below 340,700, so no line 40 limit; NYAGI 92,350 is not over 100,000, so no line 46). Line 33 = larger of 20,800 and 8,000 = 20,800.
- Line 37 taxable income = 92,350 - 20,800 = 71,550. NYAGI at most 107,650 and taxable income 65,000 or more: rate schedule. 600 + 5.5% x (71,550 - 13,900) = 3,770.75, line 38 = 3,771 (IT-203-I p.40, single schedule).
- Line 39 household credit: Table 1, federal AGI over 28,000: 0. Line 44 = 3,771.
- Line 45 = 83,600 / 92,350 = 0.9053. Line 46 `ny_tax` = 3,771 x 0.9053 = 3,413.89, 3,414.

New Jersey NJ-1040 (single)
- Line 15 = 86,000; line 16a 1,250; line 18 3,000; line 19 4,500; line 29 = 94,750 (over the 10,000 threshold).
- Line 38 exemptions 1,000; line 39 = 93,750. Line 40a = 8,500; Worksheet H line 2 = min(8,500, 15,000) = 8,500.
- Schedule NJ-COJ: line 1 = min(83,600, 86,000) = 83,600; line 2 = 94,750; line 3 = 0.8823219. Column A: line 6 = 85,250, line 7 Tax Table "1 or 3" row 85,250 to 85,300: 6.37% x 85,275 - 2,126.25 = 3,305.77, 3,306; line 8 = 2,917; line 9 = min(2,917, 3,414) = 2,917. Column B: line 6 = 93,750, line 7 = 6.37% x 93,775 - 2,126.25 = 3,847.22, 3,847; line 8 = 3,394; line 9 = 3,394.
- Worksheet I: (3,847 - 3,394) - (3,306 - 2,917) = 453 - 389 = 64, at least 50: deduction. Line 41 = 8,500, line 42 = 85,250, line 43 = 3,306, line 44 = 2,917, line 56 = 0. `nj_total_tax` = 389.

Federal Form 1040 (single)
- Line 1z 83,600; 2b 1,250; 3b 3,000; 7 4,500; line 11 AGI 92,350.
- Schedule A: 5a = 3,414 + 389 + 385.73 = 4,188.73, 4,189; 5b 8,500; 5d 12,689; AGI not over 500,000 and 5d under 40,000: 5e 12,689. Line 8a 9,800; line 11 2,500 (under 60% of AGI). Line 17 = 24,989, more than 15,750: itemize.
- Line 15 taxable income = 92,350 - 24,989 = 67,361.
- Qualified Dividends and Capital Gain Tax Worksheet: L1 67,361; L2 2,000; L3 4,000; L4 6,000; L5 61,361; L6 48,350; L7 48,350; L8 48,350; L9 0; L10 6,000; L11 0; L12 6,000; L13 533,400; L14 67,361; L15 61,361; L16 6,000; L17 6,000; L18 900.00; L19 6,000; L20 0; L21 0; L22 Tax Table single row 61,350 to 61,400 (midpoint 61,375: 5,578.50 + 22% x 12,900 = 8,416.50) = 8,417; L23 9,317.00; L24 Table row 67,350 to 67,400 = 9,737; L25 = 9,317. Line 16 = 9,317.
- Form 6251: line 4 = 67,361 + 12,689 = 80,050, below the 88,100 exemption: no AMT.
- Form 8960: modified AGI below 200,000: 0. Form 8959: Medicare wages below 200,000: 0.
- `fed_total_tax` = 9,317.

Totals: payroll 7,470 (5,741 + 1,343 + 31 + 355); `total_tax` = 9,317 + 7,470 + 3,414 + 389 = 20,590.

## Household 2: head of household with two children, 2025

Inputs: salary 88,000 (works in NY); 401(k) 8,000; health premiums 3,600; interest 640; ordinary dividends 1,800 (qualified 1,200); long-term gains 2,500; property tax 9,600; mortgage interest 11,000; cash donations 1,500; dependents age 4 and age 10 (not students); no childcare entered.

Wages: box 1 = 76,400. Social Security and Medicare wages 84,400. NJ wages 80,000. Payroll: Social Security 5,232.80, Medicare 1,223.80, NY disability 31.20, NY family leave 341.44.

New York IT-203 (status 4)
- Federal column line 31 = 76,400 + 640 + 1,800 + 2,500 = 81,340. NY column 76,400.
- IT-196: 9,600 + 11,000 + 1,500 = 22,100 (no line 40 or 46 adjustment). Line 33 = larger of 22,100 and 11,200 = 22,100.
- Line 35 dependent exemptions 2 x 1,000. Line 37 = 81,340 - 22,100 - 2,000 = 57,240: Tax Table, head of household column. Row 57,200 to 57,250, midpoint 57,225: 901 + 5.5% x 36,325 = 2,898.88, line 38 = 2,899 (published bases, `research/16` S3).
- Line 39 household credit: Table 2, federal AGI over 32,000: 0.
- Line 45 = 76,400 / 81,340 = 0.9393. `ny_tax` = 2,899 x 0.9393 = 2,723.03, 2,723.

New Jersey NJ-1040 (head of household)
- Line 29 = 80,000 + 640 + 1,800 + 2,500 = 84,940 (over 20,000). Exemptions 1,000 + 2 x 1,500 = 4,000. Line 39 = 80,940. Line 40a 9,600; Worksheet H line 2 = 9,600.
- NJ-COJ: line 1 = min(76,400, 80,000) = 76,400; line 3 = 76,400 / 84,940 = 0.8994584. Column A: line 6 = 71,340; line 7 column "2, 4, or 5" row 71,300 to 71,350 with the 70,000 to 80,000 rule: 1,295 + 3.5% x 1,325 = 1,341.38, 1,341; line 8 = 1,206; line 9 = 1,206. Column B: line 6 = 80,940; Table B 5.525% x 80,925 - 2,775 = 1,696.11, 1,696; line 8 = 1,525; line 9 = 1,525.
- Worksheet I: (1,696 - 1,525) - (1,341 - 1,206) = 171 - 135 = 36, less than 50: credit. Line 41 = 0, line 42 = 80,940, line 43 = 1,696, line 44 = 1,525, line 56 = 50.
- Line 65 NJ child tax credit: line 42 is 80,940, over 80,000: 0 (the age 4 child would have given 200 at line 42 up to 80,000).
- `nj_total_tax` = 1,696 - 1,525 - 50 = 121.

Federal Form 1040 (head of household)
- AGI = 76,400 + 640 + 1,800 + 2,500 = 81,340.
- Schedule A: 5a = 2,723 + 121 + 372.64 = 3,216.64, 3,217; 5b 9,600; 5d = 5e = 12,817; 8a 11,000; gifts 1,500; line 17 = 25,317, more than 23,625: itemize.
- Taxable income = 56,023. QDCG worksheet: L1 56,023; L4 3,700; L5 52,323; L6 64,750; L7 56,023; L8 52,323; L9 3,700 (all at 0%); L10 3,700; L12 0; L17 0; L22 head of household Table row 52,300 to 52,350 (midpoint 52,325: 1,700 + 12% x 35,325 = 5,939.00) = 5,939; L24 row 56,000 to 56,050 = 6,383; L25 = 5,939.
- Form 6251: line 4 = 56,023 + 12,817 = 68,840, below 88,100: no AMT.
- Schedule 8812: 2 children under 17 x 2,200 = 4,400; line 9 200,000; line 10 0; credit 4,400, all usable against 5,939. Refundable part 0.
- EIC: AGI 81,340 is above the two-child completion 57,310: 0. Form 2441: no expenses.
- `fed_total_tax` = 5,939 - 4,400 = 1,539.

Totals: payroll 6,829; `total_tax` = 1,539 + 6,829 + 2,723 + 121 = 11,212.

## Household 3: married filing separately, one child, 2025

Inputs: Spouse 1 salary 145,000 (works in NY), 401(k) 20,000, health premiums 4,800, dependent care FSA 5,000 through Spouse 1's payroll; Spouse 2 salary 62,000 (works in NJ), 401(k) 4,000. One child age 6 claimed by Spouse 1; childcare 9,000 (on Spouse 1's return). Joint investment accounts split half each: interest 2,400, ordinary dividends 5,000 (qualified 4,000), short-term gains 1,000, long-term gains 8,000. Property tax 14,000, mortgage interest 20,000, cash donations 6,000, each split half each for federal and New York; New Jersey line 40a is one-half of the property tax on each return (shared main home). Each return therefore has interest 1,200, dividends 2,500 (qualified 2,000), short-term 500, long-term 4,000, property tax 7,000, mortgage 10,000, gifts 3,000.

### Spouse 1 (return A)

Wages: box 1 = 145,000 - 20,000 - 4,800 - 5,000 = 115,200. Social Security and Medicare wages 135,200. NJ wages 125,000. Payroll: Social Security 8,382.40, Medicare 1,960.40, NY disability 31.20, NY family leave 354.53.

Form 2441 Part III (`research/14` S12; `research/17` S9): line 12 = 5,000; line 14 = 0 (childcare 9,000 covers the FSA); line 15 = 5,000; line 16 = 9,000; line 17 = 5,000; line 18 = 115,200; line 19 = Spouse 2's earned income 58,000 (separate return, not considered unmarried); line 20 = 5,000; line 21 = 2,500; line 25 = 2,500; line 26 = 2,500 taxable. Part II credit: not allowed (married filing separately, lived together): 0.

Federal AGI: line 1z = 115,200 + 2,500 = 117,700; plus 1,200 + 2,500 + 4,500 = 125,900.

New York IT-203 (status 3; Spouse 2 has no New York source income and files no IT-203)
- Federal column line 31 = 125,900. NY column = 117,700 (box 1 plus line 26).
- IT-196: 7,000 + 10,000 + 3,000 = 20,000. Line 46 Worksheet 3 (NYAGI over 100,000): L3 25,900; L4 25,900; L5 0.5180; L6 25% x 20,000 = 5,000; L7 = 2,590. Line 49 = 17,410. Spouse 2 is not required to file, so Spouse 1 may take the larger: 17,410 (draft `[OPEN 6]`).
- Line 35: 1,000. Line 37 = 125,900 - 17,410 - 1,000 = 107,490.
- NYAGI over 107,650 and taxable income at most 215,400: worksheet 7. L3 = 6% x 107,490 = 6,449.40; L4 = 4,271 + 6% x 26,840 = 5,881.40; L5 = 568.00; L6 = 18,250; L7 = 0.3650; L8 = 207.32; L9 = 6,088.72; line 38 = 6,089.
- Line 39 household credit: Table 3, federal AGI of both returns 125,900 + 66,200 = 192,100, over 32,000: 0.
- Line 45 = 117,700 / 125,900 = 0.9349. `ny_tax` = 6,089 x 0.9349 = 5,692.61, 5,693.

New Jersey NJ-1040 (married, filing separate return)
- Line 29 = 125,000 + 1,200 + 2,500 + 4,500 = 133,200. Exemptions 1,000 + 1,500 = 2,500 (no spouse exemption). Line 39 = 130,700. Line 40a = 7,000; Worksheet H line 2 = min(7,000, 7,500) = 7,000.
- NJ-COJ: line 1 = min(117,700, 125,000) = 117,700; line 3 = 0.8836336. Column A: line 6 = 123,700, Table A 6.37% x 123,700 - 2,126.25 = 5,753.44, 5,753; line 8 = 5,084; line 9 = 5,084. Column B: line 6 = 130,700, 6,199.34, 6,199; line 8 = 5,478; line 9 = 5,478.
- Worksheet I: (6,199 - 5,478) - (5,753 - 5,084) = 721 - 669 = 52, at least 25: deduction. Line 42 = 123,700, line 43 = 5,753, line 44 = 5,084. NJ child tax credit and care credit: not allowed on a separate return. `nj_total_tax` = 669.

### Spouse 2 (return B)

Wages: box 1 = 58,000; Social Security and Medicare wages 62,000; NJ wages 58,000. Payroll: Social Security 3,844.00, Medicare 899.00, NJ unemployment and workforce 184.03, NJ disability 142.60, NJ family leave 204.60. AGI = 58,000 + 1,200 + 2,500 + 4,500 = 66,200.

New Jersey: line 29 = 66,200; exemption 1,000; line 39 = 65,200; line 40a 7,000. No NJ-COJ: Worksheet H. Column A tax(58,200): row 58,200 to 58,250, 5.525% x 58,225 - 1,492.50 = 1,724.43, 1,724. Column B tax(65,200): 2,111. Difference 387, at least 25: deduction. Line 42 = 58,200, line 43 = 1,724. `nj_total_tax` = 1,724. No New York return.

### Federal pair (both itemize or both standard)

| Line | Spouse 1, both standard | Spouse 2, both standard | Spouse 1, both itemize | Spouse 2, both itemize |
|---|---|---|---|---|
| Schedule A 5a | 5,693 + 669 + 385.73 = 6,748 | 1,724 + 531.23 = 2,255 | 6,748 | 2,255 |
| 5b, 5d, 5e (AGI below 250,000; 5d below 20,000) | 7,000; 13,748; 13,748 | 7,000; 9,255; 9,255 | same | same |
| Line 17 (with 8a 10,000 and gifts 3,000) | 26,748 | 22,255 | 26,748 | 22,255 |
| Deduction used | 15,750 | 15,750 | 26,748 | 22,255 |
| Taxable income | 110,150 | 50,450 | 99,152 | 43,945 |
| QDCG L5 / L22 | 104,150 / TCW section C 24% x 104,150 - 7,153 = 17,843.00 | 44,450 / Table 5,099 | 93,152 / Table 15,413 | 37,945 / Table 4,313 |
| QDCG L9 (0%), L17, L18 | 0; 6,000; 900.00 | 3,900; 2,100; 315.00 | 0; 6,000; 900.00 | 6,000; 0; 0 |
| Line 16 (QDCG L25) | 18,743 | 5,414 | 16,313 | 4,313 |
| Form 6251 tentative minimum tax (exemption 68,500) | 14,264 | below exemption | 10,884 | below exemption |
| Schedule 8812 (one child, AGI below 200,000) | 2,200 | 0 | 2,200 | 0 |
| Form 8959 line 7: 0.9% x (135,200 - 125,000) | 92 (withheld 0) | 0 | 92 | 0 |
| Form 8960: NII 8,200, line 9b, line 15 = 125,900 - 125,000 = 900 | 9b 0; 3.8% x 900 = 34 | 0 | 9b = 13,748 x (6,748 / 13,748) x 8,200 / 125,900 = 440; 3.8% x 900 = 34 | 0 |
| `fed_total_tax` | 18,743 - 2,200 + 34 + 92 = 16,669 | 5,414 | 16,313 - 2,200 + 34 + 92 = 14,239 | 4,313 |
| Pair total | 22,083 | | 18,552 | |

Both itemize gives the lower total (18,552), so both returns itemize: Spouse 1 `fed_total_tax` 14,239, Spouse 2 4,313.

Totals: Spouse 1 payroll 10,728 (8,382 + 1,960 + 31 + 355), `total_tax` = 14,239 + 10,728 + 5,693 + 669 = 31,329. Spouse 2 payroll 5,275 (3,844 + 899 + 184 + 143 + 205), `total_tax` = 4,313 + 5,275 + 0 + 1,724 = 11,312. Household `total_tax` 42,641.

## Comparison with the draft's rules

Each household was then run through the filing-status rules, now `docs/spec.md` sections 2 to 11 and 14, by hand, line by line. Result: **no difference on any line** in any of the three households. The lines that exercise a status rule, and the draft rule that reproduces them:

| Household | Line | Draft rule |
|---|---|---|
| 1 | NY rate schedule at taxable income 71,550 | section 8 method choice, 14.2 single schedule |
| 1 | NJ column "1 or 3", Worksheet I compare 50 | section 9, 14.3 |
| 1 | federal Tax Table single column, QDCG line 6 48,350 | section 6, 14.1 |
| 2 | NY head of household table with published bases, household Table 2 | section 8, 14.2 |
| 2 | NJ column "2, 4, or 5" with the 70,000 to 80,000 rule, threshold 20,000, exemptions 4,000 | section 9, 14.3 |
| 2 | federal standard 23,625 versus itemized 25,317; QDCG line 6 64,750; child tax credit threshold 200,000 | section 6, 14.1 |
| 3 | Form 2441 Part III line 19 = other spouse's earned income, line 21 = 2,500, line 26 = 2,500 | section 6 Form 2441 Part III, 14.1 |
| 3 | IT-196 line 46 Worksheet 3 line 2 = 100,000; worksheet 7 | section 8, 14.2 |
| 3 | one New York return, larger New York deduction (`[OPEN 6]`), household Table 3 on both AGIs | section 8 |
| 3 | NJ half property tax, cap 7,500, compare 25, no spouse exemption, COJ on Spouse 1 only | section 9, 14.3 |
| 3 | federal pair rule picks both itemize; Additional Medicare 125,000 threshold; NIIT 125,000 | section 6 pair rule, 14.1 |

Draft warnings these households should carry: household 3, the dependent care FSA above 2,500 warning for Spouse 1, the "Filing separately while living together" warning, and the Additional Medicare warning for Spouse 1 (92 owed, 0 withheld).

Observation (not a draft error, recorded as `docs/decisions.md` 2026-12-10 entry 17, "New Jersey property tax choice follows Worksheets H and I"): in household 2 the New Jersey Worksheet I picks the property tax credit (difference 36 below 50), which leaves line 42 at 80,940 and loses the 200 NJ child tax credit that the deduction (line 42 = 71,340) would have kept. Taking the deduction would give `nj_total_tax` = 1,341 - 1,206 - 200 = -65 instead of 121.
