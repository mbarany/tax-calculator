# 25. The 2026 alternative minimum tax and the new itemized deduction limitation

Independent check of the claim in research 24 (section "2026 AMT and the itemized limitation"). All sources retrieved 2026-12-10.

## Verdict

(b) The statute requires the add-back, and the IRS draft 2026 Form 6251, followed line by line, gives the other result.

- IRC 56(b)(1)(E) says "Section 68 shall not apply" when figuring alternative minimum taxable income (AMTI). Public Law 119-21 rewrote section 68 for tax years beginning after 2025 but did not touch 56(b)(1). The cross-reference therefore reaches the new 2/37 limitation.
- The draft 2026 Form 6251 starts line 1b from Form 1040 line 14, which holds itemized deductions after the limitation (Schedule A line 18). Line 2a adds back only the taxes, at their full amount before the limitation. No line and no instruction removes the limitation. A filer who follows the draft literally keeps the limitation in AMTI, so AMTI is too high by the amount of the limitation.
- The draft's line 3 ("Other adjustments, including ...") is an open-ended list. It gives a filer a place to enter the adjustment, but the instructions never mention it. Research 24 called the draft "silent, not contrary". That holds for the instructions. The arithmetic of the form, though, produces the higher AMTI. That is why this verdict is (b) and not (a).
- 2025 is unaffected: the old section 68 was switched off for 2018 to 2025, and the new one starts with 2026.

Confidence: 90%. Basis: the plain statutory text at two codifications, the enacting act's text, and the identical pre-2018 IRS treatment of the same sentence (2017 Form 6251 line 6). The confidence would drop if any of these turns up: a Joint Committee on Taxation (JCT) explanation, an IRS notice, or the final 2026 Form 6251 or its instructions saying that the 1990 cross-reference reaches only the old limit (the one that phased out with income). It would also drop if a technical correction amended 56(b)(1)(E). I could not read the JCT general explanation, so that one stays unchecked (see item 6).

## Rule for the calculator (2026 and later, itemizers only)

Let `R` = the section 68 reduction = (Itemized Deduction Worksheet line 1, the total before the limitation) minus (Schedule A line 18). R equals worksheet line 8.

1. Form 6251 lines 1a and 1b: as printed. Line 1b = Form 1040 line 11b minus (line 14 minus Schedule 1-A line 43). This line already holds the after-limitation deductions.
2. Line 2a: Schedule A line 7, the full taxes before any limitation. Do not reduce it by any share of R.
3. Line 3: include **minus R** (a negative adjustment), alongside the other line 3 items.
4. Line 4 then equals AGI minus (itemized deductions before the limitation minus taxes) plus the other adjustments. Taxes are added back once, R is removed once, and nothing is counted twice. This works because R is a reduction of the total. It is not assigned to any category, so line 2a never "contains" part of R.
5. Line 4 married-filing-separately add-back: apply it after step 3, to the corrected line 4.
6. Non-itemizers (standard deduction): R = 0, and nothing changes.
7. 2025 and earlier years from 2018: R = 0 by statute, and nothing changes.

Algebra check: as the form is drafted, AMTI = AGI − (D − R) + T, where D is itemized deductions before the limitation and T is taxes. The statute wants AMTI = AGI − (D − T). The difference is exactly R.

Size of the effect: the tentative minimum tax falls by R × the marginal AMT rate on the ordinary part of AMTI. That rate is 26% or 28%, and it becomes 1.5 times that inside the exemption phase-out range, because each dollar of AMTI also removes 50 cents of exemption. If the ordinary part of the taxable excess is zero, the change runs through the capital gain part of Part III instead. Research 24 says the effect is "26% or 28%". That holds outside the phase-out range and is incomplete inside it.

### Worked example (single, 2026, round numbers)

AGI 1,000,000, all wages. No QBI or Schedule 1-A deductions. Schedule A: taxes (line 7) 10,000, because the SALT cap is phased down to its 10,000 floor at this income. Mortgage interest on the main home 30,000. Charity after the 0.5% floor 15,000.

| Step | Amount |
|---|---|
| Itemized before limitation, worksheet line 1 (D) | 55,000 |
| Worksheet line 4: AGI minus 13a and 13b | 1,000,000 |
| Over 640,600 (line 6) | 359,400 |
| Smaller of 55,000 and 359,400 (line 7) | 55,000 |
| R = 5.4% x 55,000 (IRS worksheet rate; 2/37 gives 2,972.97) | 2,970 |
| Schedule A line 18 = Form 1040 line 12e | 52,030 |
| Form 6251 line 1b = 1,000,000 − 52,030 | 947,970 |
| Line 2a taxes | +10,000 |
| Line 3 section 68 adjustment | −2,970 |
| Line 4 AMTI (correct) | 955,000 = 1,000,000 − (55,000 − 10,000) |
| Line 4 AMTI if the draft form is followed literally | 957,970 |

The exemption is fully phased out, so the tentative minimum tax is 28% x 2,970 = 831.60 lower. Whether AMT itself falls depends on regular tax. With all wages, regular tax exceeds the tentative minimum tax and AMT is 0 either way. With a large long-term gain, as in household SG124 from research 24, AMT is owed and falls by the full rate x R.

## Evidence

### 1. Current text of 26 U.S.C. 56(b)(1)

Office of the Law Revision Counsel, https://uscode.house.gov/us/usc/t26/s56 (the site is in a "temporary format"; the old `view.xhtml?req=granuleid:...` URLs return 404). Banner: "The United States Code Online is current through Public Law 119-154 (December 2, 2026)."

> (b) Adjustments applicable to individuals. In determining the amount of the alternative minimum taxable income of any taxpayer (other than a corporation), the following treatment shall apply (in lieu of the treatment applicable for purposes of computing the regular tax):
> (1) Limitation on deductions
> (A) In general. No deduction shall be allowed (i) for any miscellaneous itemized deduction (as defined in section 67(b)), or (ii) for any taxes described in paragraph (1), (2), or (3) of section 164(a) or clause (ii) of section 164(b)(5)(A). Clause (ii) shall not apply to any amount allowable in computing adjusted gross income.
> (B) Interest. In determining the amount allowable as a deduction for interest, subsections (d) and (h) of section 163 shall apply, except that (i) in lieu of the exception under section 163(h)(2)(D), the term "personal interest" shall not include any qualified housing interest (as defined in subsection (e)), (ii) interest on any specified private activity bond ... shall be treated as includible in gross income (or as deductible) for purposes of applying section 163(d), (iii) in lieu of the exception under section 163(d)(3)(B)(i), the term "investment interest" shall not include any qualified housing interest (as defined in subsection (e)), and (iv) the adjustments of this section and sections 57 and 58 shall apply in determining net investment income under section 163(d).
> (C) Treatment of certain recoveries. No recovery of any tax to which subparagraph (A)(ii) applied shall be included in gross income for purposes of determining alternative minimum taxable income.
> (D) Standard deduction and deduction for personal exemptions not allowed. The standard deduction under section 63(c), the deduction for personal exemptions under section 151, and the deduction under section 642(b) shall not be allowed.
> (E) Section 68 not applicable. Section 68 shall not apply.

The OLRC source credit ends: "Pub. L. 116-94, div. Q, title I, § 103(b), Dec. 20, 2019, 133 Stat. 3228; Pub. L. 119-21, title VII, §§ 70203(d)(1), 70302(b)(3), 70430(b), July 4, 2025, 139 Stat. 179, 192, 239." No law after 119-21, through 119-154, amended section 56.

Cross-check, Cornell LII, https://www.law.cornell.edu/uscode/text/26/56: identical text for (A) to (E), including "(E) Section 68 not applicable. Section 68 shall not apply." The LII page prints no "current through" line. Its source credit and amendment notes end at Pub. L. 119-21, the same as OLRC.

History of the subparagraph (LII amendment notes):
- Added in 1990 as (F): "1990, Subsec. (b)(1)(F). Pub. L. 101-508, § 11103(b), added subpar. (F)." That was the same section of the same act that created section 68 ("Added Pub. L. 101-508, title XI, § 11103(a)", OLRC source credit for section 68). Effective for tax years beginning after Dec. 31, 1990.
- Relettered (E) in 2019: "2019, Subsec. (b)(1)(B) to (F). Pub. L. 116-94 redesignated subpars. (C) to (F) as (B) to (E), respectively, and struck out former subpar. (B)." The text was not changed.
- Pub. L. 119-21 amended 56(a)(3), (b)(2) and (e)(1)(B) only. LII notes: "Subsec. (a)(3). Pub. L. 119-21, § 70430(b) ...", "Subsec. (b)(2)(A). Pub. L. 119-21, § 70302(b)(3)(A)(i) ...", "Subsec. (b)(2)(C) ...", "Subsec. (e)(1)(B). Pub. L. 119-21, § 70203(d)(1) ...". Nothing touched (b)(1).

### 2. Public Law 119-21, section 70111, and conforming amendments

Act text: https://www.govinfo.gov/content/pkg/PLAW-119publ21/html/PLAW-119publ21.htm (the same file is at https://www.congress.gov/119/plaws/publ21/PLAW-119publ21.htm):

> SEC. 70111. LIMITATION ON TAX BENEFIT OF ITEMIZED DEDUCTIONS.
> (a) In General.--Section 68 is amended to read as follows:
> "(a) In General.--In the case of an individual, the amount of the itemized deductions otherwise allowable for the taxable year (determined without regard to this section) shall be reduced by 2/37 of the lesser of--
> "(1) such amount of itemized deductions, or
> "(2) so much of the taxable income of the taxpayer for the taxable year (determined without regard to this section and increased by such amount of itemized deductions) as exceeds the dollar amount at which the 37 percent rate bracket under section 1 begins with respect to the taxpayer.
> "(b) Coordination With Other Limitations.--This section shall be applied after the application of any other limitation on the allowance of any itemized deduction.".
> (b) Limitation Not Applicable to Determination of Deduction for Qualified Business Income.--
> (1) In general.--Section 199A(e)(1) is amended by inserting "without regard to section 68 and" after "shall be computed".
> (2) Patrons of specified agricultural and horticultural cooperatives.--Section 199A(g)(2)(B) is amended by inserting "section 68 or" after "without regard to".
> (c) Effective Date.--The amendments made by this section shall apply to taxable years beginning after December 31, 2025.

Those two section 199A edits are the only conforming amendments in section 70111. A search of the whole act text finds section 68 only in section 70111. The act's amendments to section 56 are at 56(e)(1)(B) (section 70203), 56(b)(2) (section 70302, "AMT adjustment.--Section 56(b)(2) is amended"), and 56(a)(3) (section 70430). Section 56(b)(1) is left alone. The act amended section 56 in three places in the same bill and wrote a section 68 carve-out for section 199A, yet it left the existing "Section 68 shall not apply" in place. That is consistent with the AMT carve-out continuing.

Later laws: OLRC is current through Pub. L. 119-154 (Dec. 2, 2026). The source credits of both sections 56 and 68 end at Pub. L. 119-21, so no later 2025 or 2026 law (technical corrections included) amended either section.

### 3. Current text of section 68

OLRC, https://uscode.house.gov/us/usc/t26/s68 ("Text contains those laws in effect through Public Law 119-154 (December 2, 2026)"). The section now has only subsections (a) and (b), with the text quoted above. There are no subsections (c) to (f). The amendment note reads: "2025, Pub. L. 119-21 amended section generally. Prior to amendment, section consisted of subsecs. (a) to (f) relating, respectively, to general rule, applicable amount, exception for certain itemized deductions, coordination with other limitations, exception for estates and trusts, and this section not applying to any taxable year beginning after Dec. 31, 2017, and before Jan. 1, 2026." The effective-date note is "shall apply to taxable years beginning after December 31, 2025." The new section says nothing about the AMT. Its only coordination rule is (b), which orders it after other limits. LII, https://www.law.cornell.edu/uscode/text/26/68, matches.

### 4. IRS Form 6251, 2026 draft, 2025 final, and 2017

Draft 2026 Form 6251, https://www.irs.gov/pub/irs-dft/f6251--dft.pdf, footer "Cat. No. 13600G Form 6251 (2026) Created 5/26/26" (PDF dated 2026-05-28):

> 1a Subtract Schedule 1-A (Form 1040), line 43, from Form 1040, 1040-SR, or 1040-NR, line 14
> 1b Subtract line 1a from Form 1040, 1040-SR, or 1040-NR, line 11b (if less than zero, enter as a negative amount)
> 2a If filing Schedule A (Form 1040), enter the taxes from Schedule A, line 7; otherwise, enter the amount from Form 1040 or 1040-SR, line 12e
> 3 Other adjustments, including income-based related adjustments

Lines 2b to 2t list refunds, investment interest, depletion, net operating losses, private activity bond interest, qualified small business stock, incentive stock options, estates and trusts, disposition of property, depreciation, passive activities, loss limitations, circulation, long-term contracts, mining, research, installment sales and intangible drilling. None covers section 68.

Draft 2026 Instructions for Form 6251, https://www.irs.gov/pub/irs-dft/i6251--dft.pdf, dated "Nov 19, 2026" (PDF modified 2026-11-25):
- Line 1: "Line 1a. Enter on Form 6251, line 1a, the difference between line 14 of your Form 1040, 1040-SR, or 1040-NR, and line 43 of your Schedule 1-A (Form 1040). Line 1b. Enter on Form 6251, line 1b, the difference between line 1a of Form 6251 and line 11b of your Form 1040, 1040-SR, or 1040-NR."
- Line 2a: "Enter the amount of all taxes from Schedule A (Form 1040), line 7, except any generation-skipping transfer taxes on income distributions. If you aren't filing Schedule A (Form 1040), then enter the standard deduction amount that you reported on Form 1040 or 1040-SR, line 12e."
- Line 3: "Enter on line 3 the total of any other adjustments that apply to you, including the following." The list covers pre-1987 depreciation, pollution control facilities, tax shelter farm activities, charitable contributions of certain property, the business interest limitation, mortgage interest, net qualified disaster loss and related adjustments. The section 68 limitation is not on it.
- What's New covers the exemption and phase-out changes, the 26% bracket, and disaster losses. Reminders covers the seniors deduction, which it treats as an exemption under 56(b)(1)(D). Neither mentions section 68 or the itemized limitation. The text contains no "section 68", "2/37" or "overall limit" string.

Draft 2026 Form 1040, https://www.irs.gov/pub/irs-dft/f1040--dft.pdf ("Created 8/19/26"): "12e Standard deduction or itemized deductions (from Schedule A)", "13a Additional deductions from Schedule 1-A, line 44", "13b Qualified business income deduction", "14 Add lines 12e, 12f, 13a, and 13b", "15 ... This is your taxable income." Line 12e is Schedule A line 18, which is after the limitation (item 5). So Form 6251 line 1b starts after the limitation, and the draft takes nothing out again.

Final 2025 Form 6251, https://www.irs.gov/pub/irs-pdf/f6251.pdf (PDF title "2025 Form 6251", created 2026-01-07), has the same lines 1a, 1b and 2a ("Subtract Schedule 1-A (Form 1040), line 37, from ... line 14"). irs.gov/pub/irs-pdf/f6251.pdf and i6251.pdf are still the 2025 revisions on 2026-12-10. The final 2026 form is not out.

Pre-2018 treatment of the same sentence. 2017 Form 6251, https://www.irs.gov/pub/irs-prior/f6251--2017.pdf:

> 1 If filing Schedule A (Form 1040), enter the amount from Form 1040, line 41, and go to line 2. ...
> 3 Taxes from Schedule A (Form 1040), line 9
> 6 If Form 1040, line 38, is $156,900 or less, enter -0-. Otherwise, see instructions . . . 6 ( )

2017 Instructions, https://www.irs.gov/pub/irs-prior/i6251--2017.pdf:

> Line 6. Overall Limit on Itemized Deductions. If Form 1040, line 38, is over $261,500 ($287,650 if head of household; $313,800 if married filing jointly or qualifying widow(er); or $156,900 if married filing separately), enter the amount from line 9 of the Itemized Deductions Worksheet in the Instructions for Schedule A (Form 1040). Enter it as a negative amount.

2017 Schedule A instructions, https://www.irs.gov/pub/irs-prior/i1040sca--2017.pdf, Itemized Deductions Worksheet: "9. Enter the smaller of line 4 or line 8" and "10. Total itemized deductions. Subtract line 9 from line 1. Enter the result here and on Schedule A, line 29." So 2017 line 6 was exactly the reduction, entered as a negative, while line 3 added back the taxes in full. This is the same structure as the rule above. In 2017, line 1 (Form 1040 line 41) was after the limitation, just as 2026 line 1b is.

### 5. Draft 2026 Schedule A and instructions

Draft 2026 Schedule A, https://www.irs.gov/pub/irs-dft/f1040sa--dft.pdf, "Schedule A (Form 1040) 2026 Created 12/9/26":

> 18 Is the amount on Form 1040 or 1040-SR, line 11b, minus the amounts on lines 13a and 13b of that form, more than $384,350? No. Your deductions are not limited. Add the amounts in far-right column for lines 4 through 17z. Also enter this amount on Form 1040 or 1040-SR, line 12e. Yes. Your deductions may be limited. See the Itemized Deductions Worksheet in the instructions to figure the amount to enter.

Line 17 is now "Other itemized deductions" (17a to 17k, total 17z). Line 18 is the total after the limitation. No Schedule A line shows the total before the limitation; that total is worksheet line 1. Research 24's rule says "line 17 minus line 18", which is wrong for this draft. It should read "Itemized Deduction Worksheet line 1 minus Schedule A line 18 (= worksheet line 8)".

Draft 2026 Instructions for Schedule A, https://www.irs.gov/pub/irs-dft/i1040sca--dft.pdf, dated "Dec 8, 2026":

> Line 18. Your itemized deductions will be reduced by 5.4% of the lesser of (1) your total itemized deductions or (2) the amount your taxable income, plus your itemized deductions, that is more than the following amounts. • $768,700 if married filing jointly or qualifying surviving spouse. • $640,600 if head of household or single. • $384,350 if married filing separately. The limitation will be applied after any other applicable limitations on your itemized deductions and will not apply when figuring any qualified business income deduction.

Worksheet: "1. Enter the total of the amounts from Schedule A, lines 4, 7, 10, 15, 16, and 17z ... 7. Enter the smaller of line 1 or line 6 ... 8. Multiply line 7 by 5.4% (0.054) ... 9. Total itemized deductions. Subtract line 8 from line 1. Enter the result here and on Schedule A, line 18." Neither the form nor the instructions mentions AMT, Form 6251 or alternative minimum tax. A side note: the IRS uses 5.4%, while the statute says 2/37 (5.4054%). The engine follows the IRS rate (`src/engine.js` line 489, `rate: 0.054`).

### 6. JCT, CRS and IRS guidance

- CRS Insight IN12686, "The 2/37ths Limitation on Itemized Deductions", April 30, 2026, https://www.everycrsreport.com/reports/IN12686.html: no mention of the alternative minimum tax (searched "minimum", "AMT", "alternative", "section 56": none).
- JCT General Explanation of Public Law 119-21 (JCS-1-26, released May 28, 2026, per https://kpmg.com/us/en/taxnewsflash/news/2026/05/tnf-jct-general-explanation-of-one-big-beautiful-bill-bluebook.html): jct.gov returned HTTP 403 to this session, so I could not read it. Its treatment of section 70111 and the AMT is **unverified**. This is the main open check.
- IRS: no notice or FAQ found on the interaction. The draft forms above are the only IRS material, and they are silent.

### 7. Secondary: PolicyEngine-US and Tax-Calculator

Versions installed in `tests/oracles/.venv`: policyengine_us 2.201.4, taxcalc 6.8.5.

- PolicyEngine-US applies the add-back. `policyengine_us/variables/gov/irs/tax/federal_income/alternative_minimum_tax/income/amt_income_before_separate_addition.py` lines 59 to 72: "Section 68 does not apply to AMTI (26 U.S.C. 56(b)(1)(E), formerly (F)), so the itemized deduction reduction in line 1 comes back out (2017 line 6)", subtracting `itemized_taxable_income_deductions_reduction` when the unit itemizes.
- Tax-Calculator does not. In `taxcalc/calcfunctions.py` lines 1470 to 1476, the OBBBA reduction (`ID_reduction_rate`) is subtracted from `c04470`. The AMT block at lines 2652 to 2658 adds back SALT (`c18300`) and undoes only the old limit that phased out with income (`- c21040  # Pease undone for AMT`). Nothing restores the OBBBA reduction, so it stays in `c62100` (Form 6251 line 4).

## What would change this

- The final 2026 Form 6251 or its instructions adding a line or an instruction for the adjustment would move the verdict to (a). An explicit IRS statement that the limitation stays in AMTI would conflict with the statute, and the calculator would then have to choose which to follow.
- The JCT general explanation (JCS-1-26) addressing 56(b)(1)(E), or a technical correction amending it.
- Recheck when the final 2026 Form 6251 and instructions are posted (irs.gov/pub/irs-pdf/f6251.pdf, i6251.pdf).
