# 24. Outside-tool differences left unexplained after the filing-status run (2026-12-10)

Every row that `tests/oracles/results.md` listed as unexplained after the 2026-12-10 run (21 engine rows, 10 tool-only rows, the household credit table 3 cells and the MS042 finding), worked by hand from the official text. Households come from `tests/oracles/scenarios.py`; engine values from `src/engine.js` on branch `filing-statuses`; tool values from `tests/oracles/out/`. Verdicts:

- (A) the project's rule is wrong: 1 finding (2026 AMT and the itemized limitation), rows SG124 `fed_amt` and `fed_total_tax`, and the joint household S47 shows the same error.
- (B) the outside tool is wrong or models something else: 19 engine rows and all 10 tool-only rows (9 causes). Each now has a diagnosis in `tests/oracles/diagnoses.py`.
- (C) both acceptable or undecidable: 2 findings (MS042 negative New York deduction, household credit on a zero-pay New York return), no tax effect in either.

After the rerun, `results.md` section 0 lists only the (A) rows (SG124 and S47, 4 rows) plus the two (C) findings, which `compare.py` prints as text.

Update after the engine followed the (A) rule: section 0 lists no engine row. The last row, S47 `fed_amt` 4,398 against PE 4,393, is worked in "S47 after the fix" below; the two (C) notes now state the decision and a tax effect of 0.

## Row 6 (A). 2026 alternative minimum tax keeps the itemized limitation

Households: 2026 SG124 (single; salary 200,000, long-term gain 800,000, property tax 15,000, mortgage interest 10,000) and 2026 S47 (joint; same cause, its earlier diagnosis "PE's AMT disagrees" was wrong). Tool-only rows HH136 and SG124 (PE against Tax-Calculator) have the same cause.

Engine: `fed_amt` 13,624. PE 13,343. Tax-Calculator 13,624 (equals the engine, same mistake).

Hand Form 6251, SG124:
- Federal AGI 1,000,000. Schedule A: SALT 10,000 (the 2026 cap floor), mortgage interest 10,000, line 17 = 20,000. The 2026 itemized limitation cuts line 18 to 18,920 (5.4% x 20,000 = 1,080). Taxable income 981,080, regular tax 177,836.
- The engine's line 4 = taxable income + Schedule A line 7 = 981,080 + 10,000 = 991,080. That leaves the 1,080 limitation inside alternative minimum taxable income.
- By statute the limitation does not apply to the alternative minimum tax, so line 4 = 1,000,000 - 10,000 mortgage interest = 990,000. The exemption is 0 (90,100 - 50% x (990,000 - 500,000) is below 0).
- Part III: line 17 = 990,000 - 800,000 = 190,000; line 18 = 26% x 190,000 = 49,400. Lines 19 to 34 do not change (line 20 and 27 use regular-tax taxable income 981,080 - 800,000 = 181,080): line 31 = 15% x 364,420 = 54,663; line 34 = 20% x 435,580 = 87,116. Line 38 = 191,179; line 39 = 28% x 990,000 - 4,890 = 272,310; line 40 = 191,179.
- AMT = 191,179 - 177,836 = 13,343, which is PE's value. The engine's 13,624 is 26% x 1,080 = 281 too high.

Joint, S47 (salary 1,000,000, dividends 120,000, gains 500,000, gifts 300,000, property tax 30,000): limitation 16,303; the engine's tentative minimum tax is 28% x 16,303 = 4,565 too high (engine AMT 8,963, hand 4,398; PE 4,393 because PE's own regular tax uses the 2/37 rate, a separate documented difference).

Official text:
- IRC 56(b)(1)(E), https://www.law.cornell.edu/uscode/text/26/56 (source IRC56): "(E) Section 68 not applicable. Section 68 shall not apply."
- Draft 2026 Form 6251 instructions, line 2a, https://www.irs.gov/pub/irs-dft/i6251--dft.pdf (F6251-26D / I6251-26D): "Enter the amount of all taxes from Schedule A (Form 1040), line 7 ... If you aren't filing Schedule A (Form 1040), then enter the standard deduction amount". The draft form and its line 3 list have no item for the section 68 reduction (searched "section 68", "itemized deduction": none). The final 2026 Form 6251 is not published (www.irs.gov/pub/irs-pdf/f6251.pdf is still the 2025 form on 2026-12-10). Research 09 open question 6 already flagged this gap.

Why the statute wins: the draft form is silent, not contrary; line 1b starts from taxable income, which is after the limitation, and nothing on the draft takes it out again. Before 2018 the form carried this exact adjustment for the old section 68 limitation, so the absence is a gap in the draft, not a rule.

Rule in `docs/spec.md` (section 6 Federal rules table, row "AMT (Form 6251)"): "Line 2a = Schedule A line 7 before the 2026 limitation; the non-itemizer charity amount is not added back".

Correct rule: add "When the return itemizes and the itemized limitation reduced Schedule A (worksheet line 1 minus Schedule A line 18 above 0; corrected 2026-12-10, see the note below), add that reduction on line 3, so line 4 is figured from the itemized deductions before the limitation (IRC 56(b)(1)(E))." Applies to every status, before the separate-return line 4 add-back. Record in `docs/decisions.md`; recheck when the final 2026 Form 6251 is published.

Dollar effect: AMT falls by 26% or 28% of the limitation, never below 0. SG124 -281, S47 -4,565. Joint is affected (S47). Only 2026 (no limitation in 2025). Only itemizers above the limitation start (taxable income plus itemized deductions over 768,700 joint, 640,600 single) who owe AMT.

Correction, 2026-12-10 (from `research/25`): the reduction R is Itemized Deduction Worksheet line 1 (the total before the limitation) minus Schedule A line 18, not "line 17 minus line 18", and it goes on Form 6251 line 3 as minus R (line 2a stays the full Schedule A line 7). The size is 26% or 28% of R outside the exemption phase-out and 1.5 times that inside it. The draft form, followed line by line, keeps R in alternative minimum taxable income, so it is not only silent. The rule as adopted is `docs/spec.md` section 6, row "AMT and the itemized limitation", and `docs/decisions.md` 2026-12-10.

## Row 3 (B). Child tax credit split, Tax-Calculator

Households: SG057 2025 and 2026 (single, 38,000 New Jersey wages, one child aged 5, childcare 3,000), HH162 2026 (head of household, 76,000 New York, three children, childcare 4,000), HH057 2026 (head of household, as SG057).

Hand Schedule 8812 with Credit Limit Worksheet A (line 1 = Form 1040 line 18; line 2 subtracts Schedule 3 line 2, the child care credit, so the care credit is taken first):

| Household | Regular tax (Tax Table) | Care credit (Form 2441) | Nonrefundable = min(credit, tax - care) | Refundable (line 27) |
|---|---|---|---|---|
| SG057 2025 | 2,435 | 3,000 x 23% = 690 (35 - ceil(23,000 / 2,000) = 23) | min(2,200, 1,745) = 1,745 | min(2,200 - 1,745, 1,700, 15% x 35,500) = 455 |
| SG057 2026 | 2,383 | 3,000 x 38% = 1,140 (50 - 12) | min(2,200, 1,243) = 1,243 | 957 |
| HH057 2026 | 1,388 | 1,140 | min(2,200, 248) = 248 | 1,700 (per-child limit) |
| HH162 2026 | 5,871 | 4,000 x 34% = 1,360 (35 - ceil(1,000 / 2,000)) | min(6,600, 4,511) = 4,511 | 2,089 |

Every engine value equals the hand value. Tax-Calculator differs because of two known tool faults that add up: its regular tax is the rate formula on the exact income, 3 or 3.50 below the official Tax Table row (known bug 1, file 06), and its care credit uses fractional phase-down steps (it runs with exact=0: `calcfunctions.py` F2441 "if exact == 1: steps = math.ceil(steps_fractional) else: steps = steps_fractional"), so it gives 23.5% / 38.5% / 34.5% instead of 23% / 38% / 34% (705, 1,155, 1,380). Tax-Calculator's nonrefundable credit = its tax minus its care credit (2,431.50 - 705 = 1,726.50 for SG057 2025), 18 to 23 below.

Official text: I8812-25 Credit Limit Worksheet A, https://www.irs.gov/pub/irs-prior/i1040s8--2025.pdf: "1. Enter the amount from line 18 of your Form 1040 ... 2. Add the following amounts (if applicable) from: Schedule 3, line 1 ... line 2 ...". IRC 21(a)(2) as amended by P.L. 119-21 sec. 70405 (research 14 S3): "reduced ... by 1 percentage point for each $2,000 or fraction thereof ... further reduced ... by 1 percentage point for each $2,000 ($4,000 in the case of a joint return) or fraction thereof". The 2025 statute (research 08): "1 percentage point for each $2,000 (or fraction thereof)".

Diagnosis added: `TC_CTC_BOTH` (checks that Tax-Calculator's nonrefundable credit equals its own tax minus its own care credit, and that the engine's equals the hand Credit Limit Worksheet A).

## Row 4 (B). PolicyEngine New York tax, 2026

Engine values checked against the published 2026 worksheets, IT-2105-I (2026), https://www.tax.ny.gov/pdf/2026/inc/it2105i_2026.pdf (research 16 S8). The engine's 2026 single and head of household schedules, flat rates (5.90%) and worksheet limits equal S8 (research 16 section 2.3).

HH109 (head of household, NYAGI 280,500, taxable income 269,300) and SG097 (single, NYAGI 223,400, taxable income 215,400): taxable income sits exactly at the top of the first worksheet. Worksheet 12: "If your NYAGI is more than $107,650, but not more than $25,000,000, and your taxable income is $269,300 or less ... (Stop: If the line 1 amount is $157,650 or more, skip lines 4 through 8 and enter the line 3 amount on line 9)". Worksheet 7 says the same with $215,400.
- HH109: 269,300 x 5.90% = 15,888.70, line 38 = 15,889 (engine). PE uses worksheet 13: 15,101.83 + 787 + 2,559 x 0.224 = 16,462.04.
- SG097: 215,400 x 5.90% = 12,708.60, line 38 = 12,709 (engine). PE uses worksheet 8: 12,140.35 + 567 + 2,047 x 0.16 = 13,034.87.
Cause: PE looks up the worksheet bands with a lower-inclusive bracket (`ny_supplemental_tax_recapture_base.py`, `p.single.calc(taxable_income)` without right=True), the same fault already diagnosed for 2025 (`PE_NY_EDGE`). Diagnosis added: `PE_NY_EDGE26`.

HH025 (head of household, NYAGI 110,000, taxable income 97,800). Worksheet 12: line 3 = 97,800 x 5.90% = 5,770.20; line 4 = rate schedule 879 + 5.40% x (97,800 - 20,900) = 5,031.60; line 5 = 738.60; line 7 = round4(2,350 / 50,000) = 0.0470; line 8 = 34.71; line 9 = 5,066.31, line 38 = 5,066 (engine). PE: `ny_main_income_tax` 5,032.58 (unrounded bracket bases: 879.975 against the published 879) plus `ny_supplemental_tax` 36.99 = 787 x 0.047. PE's parameter `supplemental/incremental_benefit/head_of_household.yaml` holds a fixed 787 for every taxable income up to 269,300; 787 equals line 3 minus line 4 only once taxable income is in the 5.90% bracket (over 107,650). Below it the published worksheet gives less. Diagnosis added: `PE_NY_WS1`. Out of scope note: the same fixed amount exists in PE for 2025, where it hides inside the existing 2 dollar "unrounded formula" diagnosis.

## Row 5 (B). PolicyEngine New Jersey taxable income 2,000 lower

Households: HH150 2026 (head of household, 70,000 New York wages, health FSA 3,400, one child) and SG138 2026 (single, same pay and FSA). Also 2025 HH150 and SG138 (1,900), which earlier rules had covered by another path.

Hand NJ-1040: line 29 = 70,000 (the FSA stays in New Jersey wages: TB-39(R), https://nj.gov/treasury/taxation/pdf/pubs/tb/tb39r.pdf, example 2 "Bob's full salary, without reduction, is subject to tax"); exemptions 1,000 + 1,500 = 2,500 (HH150) or 1,000 (SG138); line 42 = 67,500 / 69,000 (engine).

PE subtracts `nj_medical_expense_deduction` = 3,400 - 2% x 70,000 = 2,000. The harness passes the health FSA as `pre_tax_health_insurance_premiums` (PE has no FSA input), and `nj_medical_expense_deduction.py` adds those premiums to medical expenses ("New Jersey includes salary-reduction cafeteria-plan premiums in taxable wages (TB-39(R)), so these employee-paid premiums also qualify for the medical expense deduction"). An FSA salary reduction is not itself a medical expense, and medical deductions are outside the spec scope (spec section 1 scope table: "medical deductions"). NJ-1040-I Worksheet F (research 04 section 4): "You can only deduct expenses that are more than 2% of your gross income". Diagnosis added: `MED_FSA`.

## Row 7 (B). One-dollar rows

MS041 2025 Spouse 2 (separate, both itemize New York; federal AGI 343,000). IT-196 line 40 worksheet: line 1 = 57,843, line 9 = min(80% x 57,843, 3% x (343,000 - 204,400)) = 4,158, line 40 = 53,685. Worksheet 2: line 3 = round4(4,158 / 57,843) = 0.0719; line 7 = 21,843 x 0.0719 = 1,570.51; line 41 = 20,272; line 42 = 33,413; line 46 = 25% x 33,413 = 8,353.25, so 8,353; line 49 = 25,060 (engine). PE keeps cents (line 7 1,570.51, line 49 25,059.38, rounds to 25,059). Whole dollars are required on form lines: IT-203-I 2025, https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf, "Entering whole dollar amounts ... This includes amounts on any credit forms, schedules, or other forms ... Drop amounts that are less than 50 cents". Even with cents kept inside the worksheet, line 41 = 20,272.49 enters as 20,272 and the result is 25,060. New York taxable income follows. Diagnosis added: `PE_NY_CENTS196`.

HH147 2025 (head of household, 15,000 New Jersey wages, property tax 4,000). NJ gross income 15,000 is at or below the 20,000 threshold, so line 43 = 0; the only credit is the New Jersey earned income credit = 40% x federal EIC. Federal EIC from the official EIC Table = 312 (the engine matches every table cell, results section 1), so 124.80, rounds to 125, total -125. PE's EIC is its formula on the exact income, 313.93, so 125.57 and total -125.57 (rounds to -126). The total-line rule now also reads PE's threshold-row diagnosis worded "at or below the filing threshold".

OpenTaxSolver New York, MS130 Spouse 2, MS068 Spouse 1, MS077 Spouse 1 (2025 separate). Worksheet 7, MS068: NYAGI 140,000, taxable income 132,000; line 3 = 7,920; line 4 = 4,271 + 6% x 51,350 = 7,352; line 5 = 568; line 7 = 0.6470; line 8 = 367.496; line 9 = 7,719.496, so 7,719 (engine and PE). MS130: NYAGI 152,500, taxable 144,500, line 9 = 8,611.496, so 8,611. Probe of tenforty (Single and Married/Sep, wages 140,000 and 152,500, no other income): OpenTaxSolver returns line 39 = 7,719.5 and 8,611.5, one decimal, so the harness's half-up rounding goes up. Official: 7,719 and 8,611 ("Drop amounts that are less than 50 cents"). Diagnosis added: `OTS_NY_TENTH`.

## Row 8 (B). MS127 2026 Spouse 2, Tax-Calculator SALT 0

Spouse 2 has no pay and no investment share (federal AGI 0), property tax share 6,500 and mortgage share 5,500. Hand Schedule A: line 5b = 6,500, line 5d = 6,500, cap 20,200, line 5e = 6,500 (the engine). Tax-Calculator's forced-itemize run reports `c18300` 0. Cause (`taxcalc/calculator.py`, `_calc_one_year`): "tied = np.logical_and(np.absolute(item_taxes - std_taxes) < tie_tol, std_taxes > 0.)" and "itemizing = np.where(tied, item > std, item_taxes < std_taxes)", then the Schedule A components are zeroed when not itemizing. With tax 0 both ways it treats the return as not itemizing. Rerun with 1 dollar of interest: `c18300` 6,500. No tax effect. Diagnosis added: `TC_ZERO_AGI`.

## Row 6, tool-only rows (B). HH136 and SG124, PE against Tax-Calculator

Both tools itemize (HH136 elects to, the engine does not, a documented difference). Tax-Calculator's limitation `c21060 - c04470` = 1,081.08 stays in its alternative minimum taxable income; 26% x 1,081.08 = 281, the whole difference. Per row 6, PE is right and Tax-Calculator is wrong. Diagnosis added: `TC_AMT68`.

## Row 1 (C). Negative New York itemized deduction, 2025 MS042 Spouse 2

Spouse 2: federal AGI 392,000 (separate; above the 204,400 line 40 threshold), itemized items are only the income taxes on IT-196 line 5 = 26,208. Line 40 worksheet: line 9 = min(80% x 26,208, 3% x 187,600) = 5,628, line 40 = 20,580. Worksheet 2: line 3 = round4(5,628 / 26,208) = 0.2147 (exact 0.214743...); line 7 = 26,208 x 0.2147 = 5,626.86, so 5,627; line 8 = line 41 = 20,581. Line 42 = 20,580 - 20,581 = -1, line 49 = -1, New York taxable income 392,001.

Official text: Form IT-196 (2025), https://www.tax.ny.gov/pdf/2025/inc/it196_2025_fill_in.pdf, line 42 "Subtract line 41 from line 40 (see instructions)". IT-196-I (2025), https://www.tax.ny.gov/pdf/2025/inc/it196i_2025.pdf: "Line 42 Subtract line 41 from line 40 and enter the result. If you made no entry on line 41, enter the amount from line 40 on line 42." Neither the form nor the instructions floor line 42 at 0 (other IT-196 lines say "If zero or less, enter 0"; line 42 does not). The -1 comes only from the four-decimal rounding the worksheet itself requires; with the exact ratio line 41 = line 40.

Verdict (C): the engine follows the form literally; a floor at 0 is what the arithmetic intends but no official text says so. Tax effect here 0 (worksheet 8 line 10 is 26,852.17 at 392,001 and 26,852.10 at 392,000, both 26,852). The gap is at most 0.00005 x worksheet 2 line 6 plus 1 dollar of taxable income. Optional rule if wanted: "IT-196 line 42 = max(0, line 40 - line 41)". Joint uses the same worksheet but chooses the larger of the standard deduction and line 49, so a negative amount can reach line 33 only under the separate both-itemize pair rule; joint is not affected.

## Row 2 (C). Household credit on a separate return with no pay, table 3 cells

Cells: combined federal AGI 1, Spouse 2 workState "NY" with salary 0. The engine puts 0 on that return's line 39; the spec section 8 row says "each New York return gets the Table 3 amount". Tax effect is exactly 0 in every case:
- A New York return here has New York-source income only from wages (investment income of a nonresident is not New York income), so with no pay IT-203 line 31 New York column is 0, line 45 is 0 and line 46 "Allocated New York State tax (multiply line 44 by the decimal on line 45)" is 0 whatever line 39 is.
- Line 40 "Subtract line 39 from line 38 (if line 39 is more than line 38, enter 0)": the credit is not refundable.
- Line 39 also reduces the IT-215 credit, but a separate filer has no federal EIC, so IT-215 is 0.
Checked by running the engine with Spouse 2 workState "NY" and "none" (salary 0; interest 0, 5,000 and 40,000 on Spouse 2): every `ny_`, `nj_`, `fed_` total and `total_tax` is identical. Verdict (C): no tax effect; the engine differs from the spec wording on a line that changes nothing. If line 39 is displayed, the spec text wins for display only.

## S47 after the fix: AMT 4,398 against PolicyEngine-US 4,393 (B, the 5 dollars is the regular tax)

2026 joint, Form 6251 by hand (amounts from `research/07`, RP25-32 sec. 4.03 and 4.10, and `docs/spec.md` section 14: exemption 140,200, phase-out from 1,000,000 at 50%, 28% over 244,500 less 4,890; Part III line 19 98,900, line 25 613,700):
- AGI 1,620,000. Schedule A line 7 = 10,000 (SALT floor), gifts 300,000 - 0.5% x 1,620,000 = 291,900, worksheet line 1 = 301,900. Limitation R = 5.4% x 301,900 = 16,302.60; line 18 = 285,597.40, so 285,597; taxable income 1,334,403.
- Line 1b 1,334,403; line 2a +10,000; line 3 -16,302.60; line 4 = 1,328,100.40, whole dollars 1,328,100 (= 1,620,000 - (301,900 - 10,000) exactly, so the rounding of R cannot move it).
- Exemption: 140,200 - 50% x (1,328,100 - 1,000,000) = 140,200 - 164,050, below 0, so 0. Line 6 = 1,328,100.
- Part III: line 13 = 600,000 (qualified dividends 100,000 + long-term gain 500,000); line 17 = 728,100; line 18 = 28% x 728,100 - 4,890 = 198,978; line 21 = max(0, 98,900 - 734,403) = 0; line 29 = max(0, 613,700 - 734,403) = 0, so lines 30 and 31 = 0; line 33 = 600,000, line 34 = 20% = 120,000. Line 38 = 318,978; line 39 = 28% x 1,328,100 - 4,890 = 366,978; line 40 = line 7 = line 9 = 318,978.
- Line 10 (F6251-25: "Add Form 1040 or 1040-SR, line 16 ... Subtract from the result Schedule 3 (Form 1040), line 1"; `research/07`) = regular tax. Engine: Qualified Dividends and Capital Gain Tax Worksheet line 22 = 194,579.55 on 734,403, line 23 = 314,579.55, line 25 = 314,580. AMT = 318,978 - 314,580 = 4,398, the engine.

PolicyEngine-US 2.201.4 (same inputs, Schedule A line 5a 137,923): `itemized_taxable_income_deductions_reduction` 16,318.92 (2/37), `taxable_income` 1,334,418.88, `amt_income` 1,328,100, `amt_exemption` 0, `amt_base_tax` 366,978, `amt_tax_including_cg` 318,978, `regular_tax_before_credits` 314,585.13, `alternative_minimum_tax` 4,392.88. Its tentative minimum tax equals the hand form to the dollar; the whole 5 dollars is line 10, PE's regular tax 5.13 higher because its limitation uses the statutory 2/37 instead of the IRS worksheet 5.4% (the documented rate choice, row `fed_taxable_income`). Done the form's way with 2/37, taxable income is 1,334,419 and line 25 = 314,579.55 + 35% x 16 = 314,585.15, so 314,585 and AMT 4,393: PE's cents do not matter here. Verdict: not an engine error; the engine is right under the spec's 5.4% rule.

Federal total -113 (engine 349,175, PE 349,288) = regular tax -5 (rate choice) + AMT +5 (this row) + Form 8960 line 9b -113 (spec option `niitStateTaxAllocation` prorate, NIIT 23,447 against 23,560). Diagnosis added: `AMT_LINE10` (`amt_line10_rule`: both owe AMT and the AMT difference is minus the same tool's regular-tax difference within 1 dollar).

## Diagnoses added or changed (`tests/oracles/diagnoses.py`)

`AMT68_D` (marks the (A) rows unexplained, S47 relabelled from the old PE-is-wrong text), `TC_AMT68`, `TC_CTC_BOTH`, `PE_NY_EDGE26`, `PE_NY_WS1`, `MED_FSA`, `PE_NY_CENTS196` (plus the New York taxable income consequence), `TC_ZERO_AGI`, `OTS_NY_TENTH`, and the New Jersey total rule now also reads the "at or below the filing threshold" wording.
