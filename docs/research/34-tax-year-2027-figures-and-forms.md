# 34. Tax year 2027: which figures and withholding forms are published (federal, New York State, New York City, Yonkers, New Jersey)

Prepared 2026-12-14 for the withholding helper (W-4 helper): can it plan withholding for tax year 2027 now, so new Form W-4, IT-2104 and NJ-W4 can be handed in before January? Every document below was fetched on 2026-12-14 into a fresh folder. PDFs were read from their text (pypdf 7.3.1, plain extraction); HTML pages were stripped of tags. In quotes, line-break hyphens are removed and em and en dashes are written as hyphens; nothing else is changed. No number here comes from memory, a blog, or a calculator. Arithmetic done here (sums, products, derived worksheet constants) is marked "derived" and shows its inputs.

Two fetch limits, stated once:

- ssa.gov refused every request (HTTP 403 for https://www.ssa.gov/oact/cola/cbb.html, https://www.ssa.gov/news/en/cola/factsheets/2027.html, https://www.ssa.gov/news/en/press/releases/2026-10-14.html, https://www.ssa.gov/news/press/factsheets/colafacts2027.pdf). The Social Security Administration's own notice in the Federal Register (Y10) was fetched instead; it is the agency's official publication of the same determination.
- nysenate.gov refused direct download (HTTP 403 for https://www.nysenate.gov/legislation/laws/TAX/601). Its New York statute pages (Y20 to Y26) were read through a page-to-text fetch tool that returns an extract written by a small model, not the raw page. Every bracket base and recapture amount from those pages was re-checked by arithmetic here (section 4.2) and all agree, and the 2026 clause read the same way matches the 2026 schedule already in `PARAMS` exactly. Still, those quotes are one step removed from the page: before any of them goes into code, copy them again from the page by hand.

## Verdict

**No. Tax year 2027 cannot be added now with every figure sourced.** Federal income tax and payroll figures are almost all final (the IRS inflation revenue procedure for 2027 and the Social Security wage base are out), New York's 2027 rate schedules are in law and New York's 2027 withholding tables are posted, and New Jersey's 2027 payroll contribution rates and wage bases are posted. What is missing:

1. **Federal, not yet published:** the 2027 Form 1040 instructions (Tax Table and its $100,000 limit and $50 bands, the printed Tax Computation Worksheet, the Earned Income Credit Table), the 2027 Schedule A worksheet rate used for the itemized-deduction limit (5.4% in 2026), the 2027 Form 6251 (the 28% subtraction amount, derivable), the 2027 Form 2210 (penalty safe harbour 90%, $1,000 floor) and the 2027 Form 1040-ES (last estimated payment date: January 15, 2028 is a Saturday, so the printed date will differ). The 2027 Form W-4 is a draft (created 12/9/26); Publication 15-T for 2027 is final.
2. **Federal, not verified (the statute text was not fetched and no 2027 IRS document states it):** child tax credit age limit 17 and the $1,000 / 5% phase-out step, the refundable child credit's $2,500 earned-income floor, 15% rate and the Part II-B threshold, the credit for other dependents ($500; shown only on the draft W-4), the care credit's child age 13, the HSA catch-up $1,000, and the rule that the alternative minimum tax ignores the itemized-deduction limit.
3. **New York State, not yet published:** the 2027 IT-201 and IT-203 instructions (tax table limit $65,000, household credit tables, itemized deduction mechanics, IT-216 and IT-112-R line rules), the 2027 Form IT-2104 and IT-2104-I (the posted form is the 2026 edition), and the 2027 IT-2105 (safe harbour 90%, $300 floor, last due date). Not verified: the household credit (Tax Law 606(b)); Tax Law 606 was amended five times in 2026 and those changes were not read in full.
4. **New York City and Yonkers, not yet published or verified:** New York City household, school, earned income and care credit tables for 2027 and the 2027 elimination-credit thresholds (these move with inflation). The Yonkers surcharge rate of 16.75% is shown only in the 2027 withholding publication, not in a 2027 return document.
5. **New Jersey, not verified:** the 2027 rate schedules, exemptions, child tax credit tiers, earned income credit rate and care credit tiers. The Division of Taxation's list of 2026 tax laws shows no income tax rate change (Y34), but the statute itself was not fetched (njleg.state.nj.us is not on the allowed list) and the 2027 NJ-1040 instructions are not published. The 2027 NJ-2210 (80% safe harbour, $400 floor) is not published.

When these normally appear, from dates printed on documents fetched for this file or earlier research: the 2026 Form 1040 instructions were a draft dated Nov 24, 2026 (research 33, E8), so the 2027 ones should not be expected before late 2027; the 2026 Form 2210 draft says "Created 4/16/26" (Y17), so a 2027 draft is likely around spring 2027; the New York IT-2104 for 2026 is the posted edition in December 2026 (Y27), so the 2027 edition has not followed the 2027 withholding tables, which were posted first. The exact publication dates for 2027 are not known from any fetched document.

**What this means for planning 2027 withholding now.** Everything the federal side of the helper needs to project a 2027 return for a wage household is final or derivable from final figures (brackets, standard deduction, child credit, capital gain thresholds, minimum tax, SALT cap, Social Security base), and Publication 15-T 2027 (the employer method) is final. New York's 2027 rates and recapture amounts are in law and New Jersey's payroll figures are posted. The gaps that would change a plan are the New Jersey tax figures (not verified), the New York household and New York City credit tables (low incomes only), and the three 2027 penalty-rule documents. A 2027 plan made today has to say which figures are carried from 2026 unverified.

## Counts (the table in section 7)

Section 7 has 138 rows, one per figure or group of figures from one source (a figure that differs by filing status gets one row per status group).

| Status | Rows |
|---|---|
| final (published by the agency for 2027, or a 2027 amount in law) | 61 |
| draft (only in a 2027 draft document) | 9 |
| unchanged by law (statute read on 2026-12-14 has no 2027 change) | 21 |
| not published (the 2027 document that holds it does not exist yet; 6 of these are derivable from final figures) | 26 |
| not verified (no 2027 source fetched; statute not fetched) | 21 |

## 1. Sources fetched on 2026-12-14

Ids Y1 to Y43 are this file's source ids. None is in `docs/sources.md` yet.

| Id | Document | URL | Edition shown |
|---|---|---|---|
| Y1 | Rev. Proc. 2026-35 (2027 inflation adjustments) | https://www.irs.gov/pub/irs-drop/rp-26-35.pdf | "Rev. Proc. 2026-35"; section 4.01 "applies to taxable years beginning in 2027" |
| Y2 | IRS news release IR-2026-133 | https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts | "IR-2026-133, Nov. 5, 2026" |
| Y3 | Notice 2026-66 (2027 retirement plan limits) | https://www.irs.gov/pub/irs-drop/n-26-66.pdf | 2027 |
| Y4 | IRS news release IR-2026-136 | https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500 | "IR-2026-136, Nov. 12, 2026" |
| Y5 | Rev. Proc. 2026-24 (2027 HSA limits) | https://www.irs.gov/pub/irs-drop/rp-26-24.pdf | "Rev. Proc.2026-24", calendar year 2027 |
| Y6 | Form W-4 (2027), early release draft | https://www.irs.gov/pub/irs-dft/fw4--dft.pdf | "DRAFT - DO NOT FILE", "Form W-4 (2027) Created 12/9/26", 9 pages |
| Y7 | Form W-4 (2026), final (comparison) | https://www.irs.gov/pub/irs-pdf/fw4.pdf | "Form W-4 (2026) Created 12/8/25" |
| Y8 | Publication 15-T (2027), final | https://www.irs.gov/pub/irs-pdf/p15t.pdf | "For use in 2027", "Dec 2, 2026", proof "8-Dec-2026" |
| Y9 | Publication 15 (2027), early release draft | https://www.irs.gov/pub/irs-dft/p15--dft.pdf | "Publication 15 (2027)", "Dec 8, 2026", "DRAFT" |
| Y10 | SSA, "Cost-of-Living Increase and Other Determinations for 2027", 91 FR 67380, FR Doc 2026-21796 | https://www.federalregister.gov/documents/full_text/text/2026/10/26/2026-21796.txt | "Monday, October 26, 2026" |
| Y11 | Public Law 119-21 (enrolled text) | https://www.congress.gov/119/plaws/publ21/PLAW-119publ21.htm | "Public Law 119-21", July 4, 2025 |
| Y12 | IRS Topic no. 559, Net investment income tax | https://www.irs.gov/taxtopics/tc559 | "Page Last Reviewed or Updated: 24-Sep-2026" |
| Y13 | IRS Questions and answers on the net investment income tax | https://www.irs.gov/newsroom/questions-and-answers-on-the-net-investment-income-tax | read 2026-12-14 |
| Y14 | IRS Questions and answers for the Additional Medicare Tax | https://www.irs.gov/businesses/small-businesses-self-employed/questions-and-answers-for-the-additional-medicare-tax | "Page Last Reviewed or Updated: 25-Oct-2026" |
| Y15 | Form 1040-ES, current file | https://www.irs.gov/pub/irs-pdf/f1040es.pdf | "Form 1040-ES (2026)" (no 2027 edition) |
| Y16 | Form 1040-ES, draft slot | https://www.irs.gov/pub/irs-dft/f1040es--dft.pdf | "Form 1040-ES (2018)" (stale; no 2027 draft) |
| Y17 | Form 2210, draft slot | https://www.irs.gov/pub/irs-dft/f2210--dft.pdf | "Form 2210 (2026) Created 4/16/26" (no 2027 draft) |
| Y18 | Publication 505, draft slot | https://www.irs.gov/pub/irs-dft/p505--dft.pdf | "Publication 505 (2026)" (no 2027 draft) |
| Y19 | Instructions for Forms W-2 and W-3, draft slot | https://www.irs.gov/pub/irs-dft/iw2w3--dft.pdf | "(2026)" (no 2027 draft) |
| Y20 | NY Tax Law section 601 (rates, recapture) | https://www.nysenate.gov/legislation/laws/TAX/601 | "Viewing most recent revision (from 2025-07-11)" (via fetch tool, see top) |
| Y21 | NY Tax Law section 606 (credits) | https://www.nysenate.gov/legislation/laws/TAX/606 | "Viewing most recent revision (from 2026-10-23)" (via fetch tool) |
| Y22 | NY Tax Law section 614 (standard deduction) | https://www.nysenate.gov/legislation/laws/TAX/614 | "Viewing most recent revision (from 2018-04-27)" (via fetch tool) |
| Y23 | NY Tax Law section 616 (dependent exemption) | https://www.nysenate.gov/legislation/laws/TAX/616 | "Viewing most recent revision (from 2014-09-22)" (via fetch tool) |
| Y24 | NY Tax Law section 1304 (New York City rates) | https://www.nysenate.gov/legislation/laws/TAX/1304 | "Viewing most recent revision (from 2026-06-12)" (via fetch tool) |
| Y25 | NY Workers' Compensation Law section 209 | https://www.nysenate.gov/legislation/laws/WKC/209 | "Viewing most recent revision (from 2016-04-08)" (via fetch tool) |
| Y26 | NY Senate bill S172B (disability contribution) | https://www.nysenate.gov/legislation/bills/2025/S172B | "Current Bill Status - In Assembly Committee" (via fetch tool) |
| Y27 | NY withholding forms index | https://www.tax.ny.gov/forms/withholding_cur_forms.htm | lists "IT-2104 (Fill-in) (2026)" |
| Y28 | NY IT-2104, current fill-in, and IT-2104-I web page | https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf ; https://www.tax.ny.gov/forms/current-forms/it/it2104i.htm | form footer link "it2104i-2026"; page title "2026 Form IT-2104-I" |
| Y29 | NYS-50-T-NYS (1/27), web edition | https://www.tax.ny.gov/forms/publications/wt/nys50-t-nys.htm | "Effective January 1, 2027 - December 31, 2027", "(1/27)" |
| Y30 | NYS-50-T-NYC (1/27), web edition | https://www.tax.ny.gov/forms/publications/wt/nys50-t-nyc.htm | "Effective January 1, 2027 - December 31, 2027", "(1/27)" |
| Y31 | NYS-50-T-Y (1/27), web edition | https://www.tax.ny.gov/forms/publications/wt/nys50-t-y.htm | "Effective January 1, 2027 - December 31, 2027", "(1/27)" |
| Y32 | NYS-50-T PDFs (still the 1/26 editions) | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf (and nys50_t_nyc.pdf, nys50_t_y.pdf) | "(1/26)" |
| Y33 | NY IT-2105 and IT-2105-I, current files | https://www.tax.ny.gov/pdf/current_forms/it/it2105_fill_in.pdf ; https://www.tax.ny.gov/pdf/current_forms/it/it2105i.pdf | 2026 ("January 15, 2027" last date) |
| Y34 | NY Tax Department, recent legislation (FY 2027 tax expenditure report) | https://www.tax.ny.gov/data/stats/ter/fiscal-year27/recent-legislation.htm | "Updated: February 18, 2026" |
| Y35 | NY DFS, Decision on PFL premium rate for coverage beginning January 1, 2027 | https://www.dfs.ny.gov/apps-and-licensing/health-insurers/pfl-rate-decision-2027-page | "Dated: August 31, 2026" |
| Y36 | NY WCB, Employee Notice of PFL Deduction for 2027; WCB press release | https://www.wcb.ny.gov/content/main/forms/PFLDocs/pfl-pay-deduction-notice-2027.pdf ; https://www.wcb.ny.gov/content/main/PressRe/paid-family-leave-2027.jsp | 2027; release "December 2, 2026" |
| Y37 | NJ Department of Labor, Division of Employer Accounts, rate information | https://www.nj.gov/labor/ea/employer-services/rate-info/ | 2027 and 2026 tables on the page |
| Y38 | NJ Register, 58 N.J.R. 1978(a), rule proposal (2027 wage bases) | https://nj.gov/labor/assets/PDFs/Legal%20Notices/Notices%20of%20Proposal/58%20N.J.R.%201978_a_.pdf | "VOLUME 58, ISSUE 17, SEPTEMBER 8, 2026" |
| Y39 | NJ Division of Taxation, Tax Law Summaries | https://www.nj.gov/treasury/taxation/newlegislation.shtml | "2026 Tax Law Summaries" section |
| Y40 | NJ-1040-ES (2027) | https://www.nj.gov/treasury/taxation/pdf/current/1040es.pdf | vouchers "2027" |
| Y41 | NJ-W4 | https://www.nj.gov/treasury/taxation/pdf/current/njw4.pdf | "(1-21)" |
| Y42 | NJ-WT, New Jersey Income Tax Withholding Instructions | https://www.nj.gov/treasury/taxation/pdf/current/njwt.pdf | "September 2025" |
| Y43 | NJ Division of Taxation, Child Tax Credit page; Child and Dependent Care Credit page | https://www.nj.gov/treasury/taxation/individuals/childtaxcredit.shtml ; https://www.nj.gov/treasury/taxation/depcarecred.shtml | both "Last Updated: Monday, 12/07/26" |

Tried and not usable: the four ssa.gov URLs above (HTTP 403); https://www.tax.ny.gov/forms/current-forms/it/it2104.htm (404); https://www.nj.gov/treasury/taxation/childtaxcredit.shtml, eitc.shtml, childdependentcare.shtml (404; the child credit and care pages moved to Y43; no New Jersey earned income credit page was found).

## 2. Federal

### 2.1 Is the 2027 revenue procedure published? Yes: Rev. Proc. 2026-35 (Y1)

- Y2: "IR-2026-133, Nov. 5, 2026 ... The Internal Revenue Service today announced the tax year 2027 annual inflation adjustments for almost 70 tax provisions ... Revenue Procedure 2026-35 PDF provides details about these annual adjustments."
- Y1 section 4.01: "this revenue procedure applies to taxable years beginning in 2027."
- One oddity in Y1 section 1, quoted as printed: "This revenue procedure sets forth inflation-adjusted items for 2027 for various Code provisions as in effect on [Release Date, 2026]. ... If amendments to the Code are enacted for 2027 after [Release Date, 2026], taxpayers should consult additional guidance". The bracket placeholder was left in the posted PDF. It does not change any figure.

**Brackets (Y1 section 3.01).** Joint (Table 1): "Not over $25,600 10% of the taxable income"; "Over $25,600 but not over $104,050 $2,560.00 plus 12% of the excess over $25,600"; "Over $104,050 but not over $218,250 $11,974.00 plus 22%"; "Over $218,250 but not over $416,650 $37,098.00 plus 24%"; "Over $416,650 but not over $529,100 $84,714.00 plus 32%"; "Over $529,100 but not over $793,650 $120,698.00 plus 35%"; "Over $793,650 $213,290.50 plus 37%".
Heads of household (Table 2): "Not over $18,250 10%"; over $18,250 "$1,825.00 plus 12%"; over $69,650 "$7,993.00 plus 22%"; over $109,100 "$16,672.00 plus 24%"; over $208,300 "$40,480.00 plus 32%"; over $264,550 "$58,480.00 plus 35%"; "Over $661,350 $197,360.00 plus 37%".
Unmarried (Table 3): "Not over $12,800 10%"; over $12,800 "$1,280.00 plus 12%"; over $52,025 "$5,987.00 plus 22%"; over $109,125 "$18,549.00 plus 24%"; over $208,325 "$42,357.00 plus 32%"; over $264,550 "$60,349.00 plus 35%"; "Over $661,375 $199,237.75 plus 37%".
Married filing separately (Table 4): the same as Table 3 up to the 35% row, then "Over $264,550 but not over $396,825 $60,349.00 plus 35%"; "Over $396,825 $106,645.25 plus 37%".
Check (derived): rebuilding every base from the bracket starts and rates gives exactly the printed bases for all four tables.

**Capital gain thresholds (Y1 section 3.03):** "Married Individuals Filing Joint Returns and Surviving Spouse $102,100 $633,600"; "Married Individuals Filing Separate Returns $51,050 $316,800"; "Heads of Households $68,350 $598,400"; "All Other Individuals $51,050 $563,200".

**Child tax credit (Y1 section 3.05):** "the maximum amount of the credit allowed under § 24(a) is $2,300"; "the amount used in § 24(d)(1)(A) to determine the amount of the credit under § 24 that may be refundable is $1,800."

**Earned income credit (Y1 section 3.06):** columns are one child / two / three or more / none. "Earned Income Amount $13,450 $18,880 $18,880 $8,960"; "Maximum Amount of Credit $4,573 $7,552 $8,496 $685"; "Threshold Phaseout Amount (Married Filing Jointly) $32,170 $32,170 $32,170 $18,730"; "Completed Phaseout Amount (Married Filing Jointly) $60,787 $68,029 $72,512 $27,684"; "Threshold Phaseout Amount (All other filing statuses) $24,660 $24,660 $24,660 $11,210"; "Completed Phaseout Amount (All other filing statuses) $53,277 $60,519 $65,002 $20,164". Section 3.06(2): "the earned income tax credit is not allowed under § 32(i) if the aggregate amount of certain investment income exceeds $12,600."
The credit and phase-out percentages are statutory (IRC 32(b)(1), not fetched); the 2027 draft W-4 Credits Worksheet (Y6, lines 3d and 3k) prints them: "7.65% (0.0765) if you have no qualifying children; 34% (0.34) ... one; 40% (0.40) ... two; 45% (0.45) if you have three or more" and "7.65% ... no qualifying children; 15.98% (0.1598) ... one; 21.06% (0.2106) if you have two or more".

**Minimum tax (Y1 section 3.11):** "Joint Returns or Surviving Spouses $144,700; Unmarried Individuals (other than Surviving Spouses) $93,000; Married Individuals Filing Separate Returns $72,350". 28% rate: "Married Individuals Filing Separate Returns $126,250; All Other Taxpayers $252,500". Phase-out: "Joint Returns or Surviving Spouses $1,031,900 $1,321,300"; "Unmarried Individuals (other than Surviving Spouses) $515,950 $701,950"; "Married Individuals Filing Separate Returns $515,950 $660,650".
Derived: the 28% subtraction on Form 6251 (2026 `sub28` 4,890 = 2% of 244,500) would be 2% x 252,500 = 5,050 and 2% x 126,250 = 2,525; the 2027 Form 6251 that prints them is not published. The separate filer's add-back zero point (2026 `addBackZeroPoint` 640,200) is 515,950 + 72,350 / 0.5 = 660,650, which is the complete phase-out amount Y1 prints for separate filers.

**Standard deduction (Y1 section 3.15):** "Married Individuals Filing Joint Returns and Surviving Spouses (§ 1(j)(2)(A)) $33,200"; "Heads of Households (§ 1(j)(2)(B)) $24,925"; "Unmarried Individuals (other than Surviving Spouses and Heads of Households) (§ 1(j)(2)(C)) $16,600"; "Married Individuals Filing Separate Returns (§ 1(j)(2)(D)) $16,600".

**Health FSA (Y1 section 3.16):** "the dollar limitation under § 125(i) on voluntary employee salary reductions for contributions to health flexible spending arrangements is $3,500."

### 2.2 Retirement and health accounts

- 401(k) (Y3): "The limitation under section 402(g)(1) on the exclusion for elective deferrals described in section 402(g)(3) ... is increased from $24,500 to $25,500." Catch-up: "increased from $8,000 to $8,500"; ages 60 to 63: "increases from $11,250 to $11,750". IRA (Y3): "The deductible amount under section 219(b)(5)(A) ... remains $7,500." Y4: "IR-2026-136, Nov. 12, 2026".
- HSA (Y5 section 3.01(1)): "For calendar year 2027, the annual limitation on deductions under section 223(b)(2)(A) for an individual with self-only coverage under a high deductible health plan is $4,500. For calendar year 2027, the annual limitation on deductions under § 223(b)(2)(B) for an individual with family coverage ... is $9,000." The $1,000 catch-up (IRC 223(b)(3)(B)) is not in Y5 and the statute was not fetched: not verified.
- Dependent care FSA (Y11, P.L. 119-21 sec. 70404): "Section 129(a)(2)(A) is amended by striking ``$5,000 ($2,500'' and inserting ``$7,500 ($3,750''." Effective "taxable years beginning after December 31, 2025". Not indexed: $7,500 ($3,750 separate) in 2027 by law.

### 2.3 Figures set by statute, not by the revenue procedure (Y11 unless noted)

- **SALT cap and threshold.** Sec. 70120, IRC 164(b)(7)(A): "the term `applicable limitation amount' means-- (i) in the case of any taxable year beginning in calendar year 2025, $40,000, (ii) in the case of any taxable year beginning in calendar year 2026, $40,400, (iii) in the case of any taxable year beginning after calendar year 2026 and before 2030, 101 percent of the dollar amount in effect under this subparagraph for taxable years beginning in the preceding calendar year". 164(b)(7)(B)(ii): threshold "(II) in the case of any taxable year beginning in calendar year 2026, $505,000, and (III) in the case of any taxable year beginning after calendar year 2026, 101 percent of the dollar amount in effect ... for taxable years beginning in the preceding calendar year." Reduction "by 30 percent of the excess"; "(iii) ... shall not result in the applicable limitation amount being less than $10,000." Derived: 40,400 x 1.01 = 40,804; 505,000 x 1.01 = 510,050. The IRS prints both in the 2027 draft W-4 (Y6, Deductions Worksheet line 6b): "If your total income is less than $510,050 ($255,025 if married filing separately), enter state and local taxes paid up to $40,804 ($20,402 if married filing separately)". Rev. Proc. 2026-35 does not list them (statutory, not under section 1(f)).
- **Itemized deduction limit.** Sec. 70111, IRC 68(a): reduced "by 2/37 of the lesser of-- (1) such amount of itemized deductions, or (2) so much of the taxable income ... as exceeds the dollar amount at which the 37 percent rate bracket under section 1 begins with respect to the taxpayer." So the 2027 start is the 37% start in Y1: 793,650 joint, 661,375 single, 661,350 head of household, 396,825 separate. The draft W-4 line 9 (Y6) prints the same four amounts. The 5.4% rate in `PARAMS` comes from the IRS Schedule A worksheet, whose 2027 edition is not published (the draft W-4 line 10 uses 94%, a simplification for withholding).
- **Charity.** Sec. 70424, IRC 170(p): "by striking ``$300 ($600'' and inserting ``$1,000 ($2,000''", effective after 2025, no end year. Sec. 70425, IRC 170(b)(1)(I): "allowed only to the extent that the aggregate of such contributions exceeds 0.5 percent of the taxpayer's contribution base". Sec. 70425(b), IRC 170(b)(1)(G)(i): "For taxable years beginning after December 31, 2017, any contribution of cash ... shall be allowed ... to the extent that the aggregate of such contributions does not exceed the excess of-- (I) 60 percent of the taxpayer's contribution base".
- **Care credit percentages.** Sec. 70405, IRC 21(a)(2): "50 percent-- (A) reduced (but not below 35 percent) by 1 percentage point for each $2,000 or fraction thereof by which the taxpayer's adjusted gross income for the taxable year exceeds $15,000, and (B) further reduced (but not below 20 percent) by 1 percentage point for each $2,000 ($4,000 in the case of a joint return) or fraction thereof by which the taxpayer's adjusted gross income for the taxable year exceeds $75,000 ($150,000 in the case of a joint return)." Not indexed. Expense caps $3,000 / $6,000 appear in the draft W-4 (Y6 line 12b: "Enter $3,000 if you have one qualifying child or dependent. Enter $6,000 if you have two or more"); the statute for them was not fetched.
- **Minimum tax phase-out rate.** Sec. 70107(c): "by substituting `50 percent' for `25 percent'", effective after 2025, no end year.
- **Child tax credit permanence.** Sec. 70104(a): section 24(h)(1) amended "by striking ``, and before January 1, 2026''", so the 24(h) rules (including the 24(h)(3) phase-out threshold) have no end year. The 2027 draft W-4 Step 3 (Y6): "If your total income will be $200,000 or less ($400,000 or less if married filing jointly)" and "(b) Multiply the number of other dependents by $500". The 24(h)(3) text and the $1,000 / 5% phase-out step (IRC 24(b)(1)) were not fetched; the $2,500 earned-income floor and 15% rate of the refundable part (IRC 24(d), 24(h)(6)) were not fetched.
- **Net investment income tax.** Y12: "$250,000 for married filing jointly or qualifying surviving spouse; $125,000 for married filing separately; $200,000 for single or head of household", rate "3.8 percent". Y13: "Taxpayers should be aware that these threshold amounts are not indexed for inflation."
- **Additional Medicare tax.** Y14: "The rate is 0.9 percent." Thresholds: "Married filing jointly $250,000; Married filing separate $125,000; Single $200,000". Withholding threshold, Y9 (draft Pub 15 2027) page 29: "you must withhold a 0.9% Additional Medicare Tax from wages you pay to an employee in excess of $200,000 in a calendar year."

### 2.4 Social Security and Medicare for 2027 (Y10, Y9)

- Y10: "The Old-Age, Survivors, and Disability Insurance (OASDI) contribution and benefit base will be $192,300 for remuneration paid in 2027 and self-employment income earned in tax years beginning in 2027." Computation: "Multiplying the 1994 OASDI contribution and benefit base ($60,600) by the ratio of the national average wage index for 2025 ($72,800.33 as determined above) to that for 1992 ($22,935.42) produces $192,353.14. We round this amount to $192,300."
- Y9 (draft) page 29: "For 2027, the social security tax rate is 6.2% (amount withheld) each for the employer and employee (12.4% total). The social security wage base limit is $192,300. The tax rate for Medicare is 1.45% (amount withheld) each for the employee and employer (2.9% total). There is no wage base limit for Medicare tax". Page 3: "The Medicare tax rate is 1.45% each for the employee and employer, unchanged from 2026."
- Derived: maximum Social Security tax 192,300 x 6.2% = 11,922.60. No 2027 IRS document printing it was found (the 2027 W-2 instructions and 2027 Form 1040 instructions are not published; Y19 is still 2026).

### 2.5 Federal withholding for 2027

- **Form W-4 (2027): draft.** Y6 page 1 of the draft: "Caution: DRAFT-NOT FOR FILING ... This is an early release draft". Form footer: "Form W-4 (2027) Created 12/9/26". The final 2026 form (Y7) is still the file at irs-pdf/fw4.pdf.
- **Publication 15-T (2027): final.** Y8 cover "Publication 15-T ... For use in 2027", "Publication 15-T (2027) Catalog Number 32112B Dec 2, 2026". Worksheet 1A line 1g is unchanged from 2026: "If the box in Step 2 of Form W-4 is checked, enter -0-. If the box is not checked, enter $12,900 if the taxpayer is married filing jointly or $8,600 otherwise". Table 3 pay periods: "Semiannually Quarterly Monthly Semimonthly Biweekly Weekly Daily 2 4 12 24 26 52 260". Y8 page 4 already refers to the 2027 form: "Step 3 of 2027 Form W-4. ... The 2027 Instructions for Form W-4 indicate that an employee can include other tax credits for which they are eligible in Step 3".
- **Publication 15 (2027): draft** (Y9, "DRAFT", dated "Dec 8, 2026").
- **Changes to the steps and line names, 2027 draft against 2026 final:**
  - Step 3 heading: 2026 "Claim Dependent and Other Credits"; 2027 draft "Credits".
  - Step 3(a): 2026 "Multiply the number of qualifying children under age 17 by $2,200"; 2027 draft "by $2,300". Step 3(b) "$500" both years.
  - Step 3 total: 2026 "Add the amounts from Steps 3(a) and 3(b), plus the amount for other credits. Enter the total here"; 2027 draft "If you do not expect to claim any other credits, add the amounts from Steps 3(a) and 3(b) and enter the total here. Otherwise, use the Credits Worksheet on pages 5 and 6". The Credits Worksheet is new (lines 1 to 16: child and other-dependent credits, earned income credit, federal scholarship credit, foreign tax credit, education credits, care credit, adoption credit, other credits; "16 Add lines 2, 4, 6, 7, 9, 11, 13, 14, and 15. Enter the result here and in Step 3 of Form W-4").
  - Step 4(a): 2026 "This may include interest, dividends, and retirement income"; 2027 draft "This may include self-employment, interest, dividends, and retirement income". The draft adds a "Self-employment" paragraph pointing to the Form 1040-ES worksheet.
  - Step 4(b) Deductions Worksheet: same 15 lines, same line 15 ("Add lines 2, 4, 5, and 14. Enter the result here and in Step 4(b) of Form W-4"), amounts updated for 2027 (line 6b SALT $40,804 / $510,050, line 9 the 37% starts, line 11 "$33,200 ... $24,925 ... $16,600"). It moves from page 4 to page 7 (the draft has 9 pages, including a blank page).
  - Step 2 options (a), (b), (c), Step 4(c), the "Exempt from withholding" checkbox and Step 5 are worded the same. Exempt certificate: "I claim exemption from withholding for 2027 ... I understand I will need to submit a new Form W-4 for 2028"; instructions: "You will need to submit a new Form W-4 by February 15, 2028."
- **Penalty rules and due dates for 2027: not published.** The current Form 1040-ES is the 2026 edition (Y15) and the draft slot holds a 2018 file (Y16); the Form 2210 draft slot holds the 2026 draft (Y17); the Publication 505 draft slot holds 2026 (Y18). Calendar check (`cal 1 2028`): January 15, 2028 is a Saturday, so the federal fourth payment date for 2027 will not be printed as January 15, 2028.

## 3. Social Security and Medicare

See section 2.4.

## 4. New York State, New York City, Yonkers

### 4.1 2027 withholding documents

- **NYS-50-T-NYS, -NYC, -Y (1/27): published as web editions** (Y29, Y30, Y31), each "Effective January 1, 2027 - December 31, 2027" and "(1/27)". The PDF links still serve the 1/26 editions (Y32). Y29: "The 2027 New York State (NYS) personal income tax rate schedules have been revised to reflect certain income tax rate reductions enacted under Chapter 59 of the Laws of 2025 (Part A). Accordingly, effective for payrolls made on or after January 1, 2027, employers must use the revised withholding tax tables and methods in this publication". Supplemental rates: Y29 "11.70% (0.1170)"; Y30 "4.25% (0.0425)"; Y31 "Yonkers resident: 1.95975% (0.0195975)", "Yonkers nonresident: 0.50% (0.0050)".
- **Yonkers (Y31):** "The Yonkers nonresident earnings tax rate has not changed." Resident method: "Multiply the result by 16.75% (0.1675). Withhold the resulting product from wages." Nonresident: "The Yonkers nonresident earnings tax rate is 0.50% (0.0050)"; annualized exclusion: over $3,999.99 to $10,000 "$3,000"; $10,000 to $20,000 "2,000"; $20,000 to $30,000 "1,000"; over $30,000 "0"; "Withholding is not required for annualized pay that is less than $4,000."
- **IT-2104 (2027): not published.** Y27 lists "IT-2104 (Fill-in) (2026)"; the fill-in PDF's footer link is "www.tax.ny.gov/r/it2104i-2026"; the IT-2104-I web page is titled "2026 Form IT-2104-I". Y29 already tells employers to have employees "complete a 2027 Form IT-2104", so it is expected but not posted. Line layout of the posted (2026) form: lines 1 and 2 allowances, lines 3, 4, 5 "additional withholding per pay period under special agreement with your employer".
- **IT-2105 (2027): not published.** Y33 is the 2026 edition: "Calendar-year filer due dates: April 15, 2026; June 15, 2026; September 15, 2026; and January 15, 2027."

### 4.2 New York State rates in law for 2027 (Y20, Tax Law 601, via fetch tool)

Clause (a)(1)(B)(viii), joint: "(viii) For taxable years beginning after two thousand twenty-six and before two thousand thirty-three the following rates shall apply": "Not over $17,150 3.80%"; "Over $17,150 but not over $23,600 $652 plus 4.30% of excess over $17,150"; "Over $23,600 but not over $27,900 $929 plus 5.05%"; "Over $27,900 but not over $161,550 $1,146 plus 5.30%"; "Over $161,550 but not over $323,200 $8,229 plus 5.80%"; "Over $323,200 but not over $2,155,350 $17,605 plus 6.85%"; "Over $2,155,350 but not over $5,000,000 $143,107 plus 9.65%"; "Over $5,000,000 but not over $25,000,000 $417,616 plus 10.30%"; "Over $25,000,000 $2,477,616 plus 10.90%".
Clause (b)(viii), head of household, same years: "Not over $12,800 3.80%"; over $12,800 "$486 plus 4.30%"; over $17,650 "$695 plus 5.05%"; over $20,900 "$859 plus 5.30%"; over $107,650 "$5,457 plus 5.80%"; over $269,300 "$14,833 plus 6.85%"; over $1,616,450 "$107,113 plus 9.65%"; over $5,000,000 "$433,626 plus 10.30%"; over $25,000,000 "$2,493,626 plus 10.90%".
Clause (c)(viii), unmarried and married filing separately, same years: "Not over $8,500 3.80%"; over $8,500 "$323 plus 4.30%"; over $11,700 "$461 plus 5.05%"; over $13,900 "$572 plus 5.30%"; over $80,650 "$4,110 plus 5.80%"; over $215,400 "$11,926 plus 6.85%"; over $1,077,550 "$70,983 plus 9.65%"; over $5,000,000 "$449,499 plus 10.30%"; over $25,000,000 "$2,509,499 plus 10.90%".
Checks: (1) clause (vii) "after two thousand twenty-five and before two thousand twenty-seven", read the same way, gives exactly the 2026 joint schedule in `PARAMS` (17,150 / 669 / 4.40% ... 2,477,939), so the tool read the right clauses; (2) derived: every base above equals the previous base plus the previous band times its rate, rounded to the dollar (for example single: 8,500 x 3.8% = 323; 323 + 3,200 x 4.3% = 460.6, printed 461; joint 17,150 x 3.8% = 651.7, printed 652). The page shows "Viewing most recent revision (from 2025-07-11)": no 2026 amendment to section 601.
Y34 (the Department's summary): "The personal income tax rates for certain brackets are permanently reduced gradually over two years beginning in tax year 2026. The temporary high income personal income tax rates are extended for five years through 2032."

**Recapture (tax table benefit) for 2027: subdivision (d-6)** (Y20), "for taxable years beginning on or after two thousand twenty-seven and before two thousand thirty-three". Subdivision (d-5), which `PARAMS[2026]` uses, covers only "taxable years beginning on or after two thousand twenty-six and before two thousand twenty-seven".
- (d-6)(1) joint, "New York adjusted gross income is greater than $107,650, but not over $25,000,000": taxable income $27,900 to $161,550 base $0, increment $333; $161,550 to $323,200 base $333, increment $808; $323,200 to $2,155,350 base $1,141, increment $3,393; $2,155,350 to $5,000,000 base $4,534, increment $60,350; $5,000,000 to $25,000,000 base $64,884, increment $32,500. Phase-in: lesser of $50,000 or the applicable amount, over $50,000. Taxable income under $27,900: rate 5.30 percent. Over $25,000,000 AGI: 10.90 percent.
- (d-6)(2) head of household: $107,650 to $269,300 base $0, increment $787; $269,300 to $1,616,450 base $787, increment $2,827; $1,616,450 to $5,000,000 base $3,614, increment $45,260; $5,000,000 to $25,000,000 base $48,874, increment $32,500. Under $107,650: 5.80 percent.
- (d-6)(3) single and separate: $80,650 to $215,400 base $0, increment $568; $215,400 to $1,077,550 base $568, increment $2,261; $1,077,550 to $5,000,000 base $2,829, increment $30,172; $5,000,000 to $25,000,000 base $33,001, increment $32,500. Under $80,650: 5.80 percent.
- Derived checks: each base is the previous base plus the previous increment (333 + 808 = 1,141; 1,141 + 3,393 = 4,534; 4,534 + 60,350 = 64,884; 787 + 2,827 = 3,614; 568 + 2,261 = 2,829; 2,829 + 30,172 = 33,001). Joint first increment: 5.30% x 161,550 = 8,562.15 less table tax 8,229 = 333. Joint 323,200: 5.80% x 323,200 = 18,745.60 less 17,605 = 1,140.60, printed base 1,141.
- In `PARAMS` terms (derived from the above, not printed on a 2027 form): `ws1.flatRate` 0.053 joint, 0.058 single and head of household; `wsHigh` joint {161,550: 333 / 808}, {323,200: 1,141 / 3,393}, {2,155,350: 4,534 / 60,350}, {5,000,000: 64,884 / 32,500}; single {215,400: 568 / 2,261}, {1,077,550: 2,829 / 30,172}, {5,000,000: 33,001 / 32,500}; head of household {269,300: 787 / 2,827}, {1,616,450: 3,614 / 45,260}, {5,000,000: 48,874 / 32,500}. `ws1.start` 107,650, `stop` 157,650, `tiMax` 161,550 / 215,400 / 269,300, `phaseInWidth` 50,000, `ws6Agi` 25,000,000, `ws6Rate` 0.109 are the same as 2026.

### 4.3 Other New York State figures

- Standard deduction (Y22): section 614 "Viewing most recent revision (from 2018-04-27)"; no amendment since. Unchanged by law (the dollar amounts in `PARAMS`, 16,050 / 8,000 / 11,200, are the indexed amounts printed on the forms; the 2027 forms are not published).
- Dependent exemption (Y23): "a New York exemption of one thousand dollars for each exemption for which he is entitled to a deduction", for "taxable years beginning after nineteen hundred eighty-seven"; last revision 2014-09-22.
- Earned income credit (Y21): "(vii) thirty percent for taxable years beginning in two thousand three and thereafter."
- Empire State child credit (Y21, 606(c-1)(1-a)(B)), "for taxable years beginning on and after January first, two thousand twenty-six, and before January first, two thousand twenty-eight": "(i) one thousand dollars times the number of qualifying children of the taxpayer aged three or younger"; "(ii) five hundred dollars times the number of qualifying children of the taxpayer who have attained age four"; "reduced (but not below zero) by sixteen dollars and fifty cents for each one thousand dollars"; thresholds "one hundred ten thousand dollars in the case of married taxpayers filing jointly", "seventy-five thousand dollars in the case of a taxpayer filing as single, head of household, or qualified surving spouse", "fifty-five thousand dollars in the case of a married taxpayer filing a separate return". Y34: "The credit for children aged four to sixteen is $330 per child in 2025 and $500 per child in 2026 and 2027."
- Care credit 606(c-2) (Y21): "For taxable years beginning on or after January first, two thousand twenty-six"; no text naming 2027. Read only in part (the tool covered the first 100,000 of 422,418 characters of section 606).
- Section 606 revisions (Y21): "Viewing most recent revision (from 2026-10-23)", with 2026 revisions dated 2026-01-09, 2026-05-29, 2026-06-05, 2026-09-04, 2026-10-23. What those 2026 changes were was not established; the household credit (606(b)) and the rest of 606 were not read for 2027. This is why those rows are "not verified".
- Disability (Y25): Workers' Compensation Law 209(3)(a): "one-half of one per centum of the employee's wages ... but not in excess of sixty cents per week"; last revision 2016-04-08. The bill to raise it (Y26, S172B) shows "Current Bill Status - In Assembly Committee", "Jun 04, 2026" passed Senate; not law. Unchanged by law.
- Paid family leave (Y35): "The 2027 Paid Family Leave rate will be set at 0.452% of an employee's wages each pay period up to and not to exceed an annual maximum employee contribution of $451.81." "Dated: August 31, 2026". Y36: "The 2027 payroll contribution is 0.452% of an employee's wages each pay period and is capped at an annual maximum of $451.81."

### 4.4 New York City and Yonkers in law

- New York City rates (Y24, Tax Law 1304(a)(1)(A)): "For taxable years beginning after two thousand sixteen": "Not over $21,600 2.7%"; "Over $21,600 but not over $45,000 $583 plus 3.3% of excess over $21,600"; "Over $45,000 but not over $90,000 $1,355 plus 3.35%"; "Over $90,000 $2,863 plus 3.4%". No end year. The page shows a revision "from 2026-06-12"; subdivision (b) now has tables "For taxable years beginning after two thousand twenty-nine" (joint: "Not over $21,600 1.18% ..."), which do not reach 2027. What the 2026 revision changed beyond that was not established. The 2027 NYS-50-T-NYC (Y30) does not state a rate change.
- Yonkers: see 4.1 (withholding publication only; the 2027 IT-201 and Y-203 instructions are not published).
- New York City credits for 2027 (household, school, earned income, care, elimination thresholds): no 2027 source fetched. The elimination thresholds move with inflation each year (research 19, A2f); not published.

## 5. New Jersey

- **Income tax rates and brackets for 2027: not verified.** The statute (N.J.S.A. 54A:2-1) was not fetched (the Legislature's site is not on the allowed list). Indirect evidence: the Division of Taxation's "2026 Tax Law Summaries" (Y39) list two laws signed in 2026, neither about income tax rates ("Allows Businesses to Receive Regulation and Incentive Information that Affects Business via Email ... Citation: P.L. 2025, c.264 ... Effective: January 1, 2027" and "Imposes Excise Tax on Sale of Intoxicating Hemp Beverages ... P.L. 2025, c.215"). A web search pointed to two 2026 bills that would change rates for 2027 (a flat tax, S3311, and higher top rates, A5121); no official page fetched here shows either enacted.
- **Child tax credit, care credit (Y43):** both pages "Last Updated: Monday, 12/07/26"; the child credit page shows tables for "Tax Year 2026" back to 2022 and none for 2027; the care page shows "Tax Year 2021-2025 ... 40% of federal credit" and "Information on how to claim the 2026 Child and Dependent Care Credit can be found on page 44 of the NJ-1040 Instructions". No 2027 figures. No earned income credit page was found.
- **Payroll for 2027 (Y37), final as posted by the Department of Labor:** worker rates "U.I. 0.003825, D.I. 0.0024, W.F./S.W.F. 0.000425, F.L.I 0.0024", period "January 1, 2027 to December 31, 2027". 2026 on the same page: "0.003825, 0.0019, 0.000425, 0.0023" (matches `PARAMS[2026]`). Wage bases: "2027 Taxable Wage Base (UI and WF/SWF - workers and employers, TDI - employers): $46,400"; "2027 Taxable Wage Base (TDI, FLI - workers only): $177,100" (2026: $44,800 and $171,100, matching `PARAMS[2026]`). The wage bases were proposed in the New Jersey Register on September 8, 2026 (Y38: "The new taxable wage base would be $ 46,400 for contributions pursuant to the Unemployment Compensation Law and $ 177,100 for contributions to" the disability fund); no notice of adoption was fetched, but the Department's rate page states them for 2027 without qualification. (The posted HTML of Y37 contains a stray sentence above the 2027 table, "Here's the cleaned-up HTML with all table cells consistently centered both horizontally and vertically", left from the page's editing; the numbers in the table cells were read from the raw HTML.)
  Derived maximums: disability and family leave each 177,100 x 0.24% = 425.04; unemployment 46,400 x 0.3825% = 177.48; workforce 46,400 x 0.0425% = 19.72.
- **Withholding forms:** NJ-W4 is still "(1-21)" (Y41), NJ-WT is "September 2025" (Y42); neither names a 2027 change. **NJ-1040-ES (2027) is published** (Y40): vouchers "APRIL 15, 2027", "JUNE 15, 2027", "SEPTEMBER 15, 2027", "JANUARY 18, 2028". The 2027 NJ-2210 (80% and $400 rules) is not published.

## 6. Answers to the questions asked

1. Federal 2027 revenue procedure: published (Rev. Proc. 2026-35, IR-2026-133 of Nov. 5, 2026). Figures in 2.1; statutory figures in 2.3.
2. Social Security wage base 2027: $192,300 (Y10, SSA's Federal Register notice); Medicare 1.45%, no base (Y9 draft); Additional Medicare 0.9% over $200,000 withholding, $250,000 / $125,000 / $200,000 on the return (Y14, Y9).
3. 2027 Form W-4: draft (created 12/9/26). Publication 15-T 2027: final (Dec 2, 2026). Changes in 2.5: Step 3 renamed "Credits", a new Credits Worksheet feeds Step 3, Step 4(a) mentions self-employment; Steps 2, 4(b), 4(c) and the Deductions Worksheet line numbers are the same.
4. New York 2027: rates and recapture in law (601(a)(1)(B)(viii), (b)(viii), (c)(viii), (d-6)); standard deduction and dependent exemption unchanged by law; Empire State child credit set by law for 2026 and 2027; NYS-50-T-NYS, -NYC, -Y (1/27) published as web pages; IT-2104 2027 not published.
5. New Jersey 2027: rates not verified (no change found in the Division's 2026 law list; statute not fetched); payroll rates and bases published; NJ-W4 and NJ-WT unchanged; NJ-1040-ES 2027 published.

## 7. Every `PARAMS` figure: 2026 value, 2027 value, status

Status words: **final** (agency's 2027 publication or a 2027 amount in law), **draft** (only in a 2027 draft), **unchanged by law** (statute read today has no 2027 change and no indexing), **not published** (the 2027 document that holds it does not exist yet; "derivable" says the value follows from final figures), **not verified** (no 2027 source and the statute was not fetched).

### 7.1 `fed`, every status

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| tableLimit (Tax Table up to) | 100,000 | not known | not published (2027 Form 1040 instructions) | none |
| ctcPerChild | 2,200 | 2,300 | final | Y1 3.05 |
| actcMaxPerChild | 1,700 | 1,800 | final | Y1 3.05 |
| ctcAgeLimit | 17 | 17 on the draft W-4 | draft | Y6 Step 3(a) |
| odcPerDependent | 500 | 500 on the draft W-4 | draft | Y6 Step 3(b) |
| ctcPhaseoutStep, ctcPhaseoutRate | 1,000, 0.05 | not known | not verified | none |
| actcEarnedFloor, actcEarnedRate | 2,500, 0.15 | not known | not verified | none |
| actcPartIIBThreshold | 5,100 | not known | not verified | none |
| saltPhaseRate | 0.30 | 0.30 | unchanged by law | Y11 sec. 70120 |
| charityPctLimit | 0.60 | 0.60 | unchanged by law | Y11 sec. 70425(b) |
| charityFloorRate | 0.005 | 0.005 | unchanged by law | Y11 sec. 70425 |
| itemizedLimitation.rate (worksheet) | 0.054 | not known (statute 2/37; draft W-4 uses 94%) | not published (2027 Schedule A instructions) | Y11 sec. 70111 |
| care basePoints, s1Start, s1Width, s1MaxPoints | 50, 15,000, 2,000, 15 | same | unchanged by law | Y11 sec. 70405 |
| care expenseCap1, expenseCap2 | 3,000, 6,000 | 3,000, 6,000 on the draft W-4 | draft | Y6 line 12b |
| care childAgeLimit | 13 | not known | not verified | none |
| dcfsaLimit | 7,500 | 7,500 | unchanged by law | Y11 sec. 70404 |
| eic creditPct | .0765, .34, .40, .45 | same on the draft W-4 | draft | Y6 line 3d |
| eic phaseoutPct | .0765, .1598, .2106, .2106 | same on the draft W-4 | draft | Y6 line 3k |
| eic maxCredit (0, 1, 2, 3+ children) | 664, 4,427, 7,316, 8,231 | 685, 4,573, 7,552, 8,496 | final | Y1 3.06 |
| eic earnedAmount | 8,680, 13,020, 18,290, 18,290 | 8,960, 13,450, 18,880, 18,880 | final | Y1 3.06 |
| eic investmentLimit | 12,200 | 12,600 | final | Y1 3.06(2) |
| eic band (EIC Table) | 50 | not known | not published | none |
| amt.phaseoutRate | 0.50 | 0.50 | unchanged by law | Y11 sec. 70107(c) |
| amtRemovesItemizedLimitation | true | not known | not verified | none |
| niitRate | 0.038 | 0.038 | unchanged by law | Y12, Y13 |
| addlMedicareRate | 0.009 | 0.009 | unchanged by law | Y14 |
| addlMedicareWithholdThreshold | 200,000 | 200,000 | draft | Y9 p. 29 |

### 7.2 `fed.byStatus`

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| brackets, joint (starts / bases) | 24,800 ... 768,700 | 25,600 / 2,560; 104,050 / 11,974; 218,250 / 37,098; 416,650 / 84,714; 529,100 / 120,698; 793,650 / 213,290.50 | final | Y1 Table 1 |
| brackets, single | 12,400 ... 640,600 | 12,800 / 1,280; 52,025 / 5,987; 109,125 / 18,549; 208,325 / 42,357; 264,550 / 60,349; 661,375 / 199,237.75 | final | Y1 Table 3 |
| brackets, head of household | 17,700 ... 640,600 | 18,250 / 1,825; 69,650 / 7,993; 109,100 / 16,672; 208,300 / 40,480; 264,550 / 58,480; 661,350 / 197,360 | final | Y1 Table 2 |
| brackets, separate | 12,400 ... 384,350 | as single to 264,550; 396,825 / 106,645.25 | final | Y1 Table 4 |
| tcw, joint (upTo / rate / sub) | 100,800 / .12 / 496 ... | derivable: 104,050 / .12 / 512; 218,250 / .22 / 10,917; 416,650 / .24 / 15,282; 529,100 / .32 / 48,614; 793,650 / .35 / 64,487; above / .37 / 80,360 | not published (derivable) | Y1 |
| tcw, single | 105,700 / .22 / 5,288 ... | derivable: 109,125 / .22 / 5,458.50; 208,325 / .24 / 7,641; 264,550 / .32 / 24,307; 661,375 / .35 / 32,243.50; above / .37 / 45,471 | not published (derivable) | Y1 |
| tcw, head of household | 105,700 / .22 / 7,099 ... | derivable: 109,100 / .22 / 7,330; 208,300 / .24 / 9,512; 264,550 / .32 / 26,176; 661,350 / .35 / 34,112.50; above / .37 / 47,339.50 | not published (derivable) | Y1 |
| tcw, separate | 105,700 / .22 / 5,288 ... | derivable: as single to 264,550; 396,825 / .35 / 32,243.50; above / .37 / 40,180 | not published (derivable) | Y1 |
| stdDeduction, joint | 32,200 | 33,200 | final | Y1 3.15 |
| stdDeduction, single and separate | 16,100 | 16,600 | final | Y1 3.15 |
| stdDeduction, head of household | 24,150 | 24,925 | final | Y1 3.15 |
| ctcPhaseoutThreshold, joint / others | 400,000 / 200,000 | 400,000 / 200,000 on the draft W-4 | draft | Y6 Step 3; Y11 sec. 70104(a) |
| saltCap, every status | 40,400 | 40,804 (draft W-4 prints it) | final | Y11 sec. 70120; Y6 line 6b |
| saltThreshold, joint / single / head of household | 505,000 | 510,050 | final | Y11 sec. 70120; Y6 line 6b |
| saltThreshold, separate | 252,500 | 255,025 | final | Y11 sec. 70120 (half); Y6 line 6b |
| saltFloor | 10,000 | 10,000 | unchanged by law | Y11 164(b)(7)(B)(iii) |
| saltHalveAfterWorksheet (separate true) | flags | not known | not published (2027 Schedule A instructions) | none |
| nonItemizerCharityMax, joint / others | 2,000 / 1,000 | 2,000 / 1,000 | unchanged by law | Y11 sec. 70424; Y6 line 12 |
| itemizedLimitation.threshold, joint | 768,700 | 793,650 | final | Y11 sec. 70111 with Y1 Table 1; Y6 line 9 |
| itemizedLimitation.threshold, single | 640,600 | 661,375 | final | same, Y1 Table 3 |
| itemizedLimitation.threshold, head of household | 640,600 | 661,350 | final | same, Y1 Table 2 |
| itemizedLimitation.threshold, separate | 384,350 | 396,825 | final | same, Y1 Table 4 |
| care s2Start / s2Width, joint / others | 150,000 / 4,000; 75,000 / 2,000 | same | unchanged by law | Y11 sec. 70405 |
| careCreditAllowed, form2441Line5, form2441Line19 | flags | not known | not verified | none |
| dcfsaExclusion, joint, single, head of household / separate | 7,500 / 3,750 | 7,500 / 3,750 | unchanged by law | Y11 sec. 70404 |
| eicAllowed (separate false) | flags | not known | not verified | none |
| eic phaseoutStart, joint | 18,140, 31,160 x3 | 18,730, 32,170, 32,170, 32,170 | final | Y1 3.06 |
| eic phaseoutEnd, joint | 26,820, 58,863, 65,899, 70,244 | 27,684, 60,787, 68,029, 72,512 | final | Y1 3.06 |
| eic phaseoutStart, others | 10,860, 23,890 x3 | 11,210, 24,660, 24,660, 24,660 | final | Y1 3.06 |
| eic phaseoutEnd, others | 19,540, 51,593, 58,629, 62,974 | 20,164, 53,277, 60,519, 65,002 | final | Y1 3.06 |
| amt.exemption, joint / single and head of household / separate | 140,200 / 90,100 / 70,100 | 144,700 / 93,000 / 72,350 | final | Y1 3.11 |
| amt.phaseoutStart, joint / others | 1,000,000 / 500,000 | 1,031,900 / 515,950 | final | Y1 3.11 |
| amt.breakpoint, separate / others | 122,250 / 244,500 | 126,250 / 252,500 | final | Y1 3.11 |
| amt.sub28, separate / others | 2,445 / 4,890 | derivable: 2,525 / 5,050 | not published (derivable; 2027 Form 6251) | Y1 3.11 |
| amt.addBackZeroPoint, separate | 640,200 | 660,650 | final | Y1 3.11 (complete phase-out, separate) |
| qdcgt, joint | 98,900 / 613,700 | 102,100 / 633,600 | final | Y1 3.03 |
| qdcgt, single | 49,450 / 545,500 | 51,050 / 563,200 | final | Y1 3.03 |
| qdcgt, head of household | 66,200 / 579,600 | 68,350 / 598,400 | final | Y1 3.03 |
| qdcgt, separate | 49,450 / 306,850 | 51,050 / 316,800 | final | Y1 3.03 |
| niitThreshold, joint / single and head of household / separate | 250,000 / 200,000 / 125,000 | same | unchanged by law | Y12, Y13 |
| addlMedicareThreshold, same split | 250,000 / 200,000 / 125,000 | same | unchanged by law | Y14 |

### 7.3 `payroll`, `limits`, `hsa`, `healthFsaLimit`

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| ssRate | 0.062 | 0.062 | draft | Y9 p. 29 |
| ssBase | 184,500 | 192,300 | final | Y10 |
| ssMaxTax | 11,439.00 | derivable: 11,922.60 | not published (derivable) | Y10 x Y9 |
| medicareRate | 0.0145 | 0.0145 | draft | Y9 pp. 3, 29 |
| nyDblRate, nyDblAnnualMax | 0.005, 31.20 | 0.005, 60 cents a week | unchanged by law | Y25, Y26 |
| nyPflRate | 0.00432 | 0.00452 | final | Y35, Y36 |
| nyPflMax | 411.91 | 451.81 | final | Y35, Y36 |
| njUiRate | 0.003825 | 0.003825 | final | Y37 |
| njWfRate | 0.000425 | 0.000425 | final | Y37 |
| njUiBase | 44,800 | 46,400 | final | Y37 (proposed in Y38) |
| njTdiRate | 0.0019 | 0.0024 | final | Y37 |
| njFliRate | 0.0023 | 0.0024 | final | Y37 |
| njTdiFliBase | 171,100 | 177,100 | final | Y37 (proposed in Y38) |
| limits.k401 | 24,500 | 25,500 | final | Y3, Y4 |
| limits.dcfsa | 7,500 | 7,500 | unchanged by law | Y11 sec. 70404 |
| hsa.selfOnly | 4,400 | 4,500 | final | Y5 3.01(1) |
| hsa.family | 8,750 | 9,000 | final | Y5 3.01(1) |
| hsa.catchUp | 1,000 | not known | not verified | none |
| healthFsaLimit | 3,400 | 3,500 | final | Y1 3.16 |

### 7.4 `ny`

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| tableTiLimit | 65,000 | not known | not published (2027 IT-201-I) | none |
| worksheetAgi, phaseInWidth, ws6Agi, ws6Rate | 107,650, 50,000, 25,000,000, 0.109 | same | final | Y20 (d-6) |
| dependentExemption | 1,000 | 1,000 | unchanged by law | Y23 |
| eicRate | 0.30 | 0.30 | unchanged by law | Y21 606(d) |
| care (606(c-2) caps, percentages, high-income reduction) | as in PARAMS | no 2027-specific text found | not verified (section read in part) | Y21 |
| itemized peaseRate, peaseMaxShare | 0.03, 0.80 | not known | not published (2027 IT-196) | none |
| giftsFollowFederalFloorOption | true | not known | not published | none |
| escc youngChild, olderChild, ages | 1,000 (to 3), 500 (4 to 16) | same | final | Y21 606(c-1)(1-a)(B); Y34 |
| escc rate, agiStep | 0.0165, 1,000 | same | final | Y21 606(c-1)(1-a)(C) |
| escc threshold joint / single and head of household / separate | 110,000 / 75,000 / 55,000 | same | final | Y21 606(c-1)(1-a)(C) |
| it112rDecimals | 4 | not known | not published (2027 IT-112-R) | none |
| schedule, joint | 3.90% ... (601(a)(1)(B)(vii)) | 3.80% to 17,150; 652 + 4.30%; 929 + 5.05%; 1,146 + 5.30%; 8,229 + 5.80%; 17,605 + 6.85%; 143,107 + 9.65%; 417,616 + 10.30%; 2,477,616 + 10.90% | final | Y20 (a)(1)(B)(viii) |
| schedule, single and separate | 3.90% ... | 3.80% to 8,500; 323; 461; 572; 4,110; 11,926; 70,983; 449,499; 2,509,499 (rates as joint) | final | Y20 (c)(viii) |
| schedule, head of household | 3.90% ... | 3.80% to 12,800; 486; 695; 859; 5,457; 14,833; 107,113; 433,626; 2,493,626 | final | Y20 (b)(viii) |
| tableUsesPublishedBases, wsFirstNumber | flags | not known | not published (2027 IT-201-I) | none |
| ws1 flatRate, joint / single and head of household | 0.054 / 0.059 | 0.053 / 0.058 | final | Y20 (d-6)(1)(iv), (2)(iv), (3)(iv) |
| ws1 start, stop, tiMax | 107,650, 157,650, 161,550 / 215,400 / 269,300 | same | final | Y20 (d-6) |
| wsHigh, joint (rb / ib) | 333/807, 1,140/3,071, 4,211/60,350, 64,561/32,500 | 333/808, 1,141/3,393, 4,534/60,350, 64,884/32,500 | final | Y20 (d-6)(1) |
| wsHigh, single and separate | 567/2,047, 2,614/30,172, 32,786/32,500 | 568/2,261, 2,829/30,172, 33,001/32,500 | final | Y20 (d-6)(3) |
| wsHigh, head of household | 787/2,559, 3,346/45,260, 48,606/32,500 | 787/2,827, 3,614/45,260, 48,874/32,500 | final | Y20 (d-6)(2) |
| stdDeduction joint / single and separate / head of household | 16,050 / 8,000 / 11,200 | same | unchanged by law | Y22 |
| householdCredit (tables, every status) | 2025 tables | not known | not verified | none |
| itemized peaseThreshold, ws3Threshold (every status) | as in PARAMS | not known | not published (2027 IT-196) | none |
| it216Allowed, it216Line7 | flags | not known | not verified | Y21 (read in part) |

### 7.5 `nyc`, `yonkers`

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| nyc schedule (all statuses) | 2.7% / 3.3% / 3.35% / 3.4% | same | unchanged by law | Y24 1304(a)(1)(A) |
| nyc tableLimit, tableFirstBands, tableBand | 65,000, [0, 18, 25, 50, 100], 50 | not known | not published (2027 IT-201-I) | none |
| nyc school credit (fixed amounts, rates, AGI limits) | as in PARAMS | not known | not verified | none |
| nyc eicRampRate, eicRates | as in PARAMS | not known | not verified | none |
| nyc careChildAgeLimit, careTable | 4, 2025 table | not known | not verified | none |
| nyc elimInvestmentLimit, elimWidth | 10,000, 5,000 | not known | not verified | none |
| nyc elimThresholds (joint, single) | indexed 2026 values | not known | not published (indexed each year) | none |
| nyc householdCredit | 2025 tables | not known | not verified | none |
| yonkers surchargeRate | 0.1675 | 0.1675 in the 2027 withholding method | final (withholding publication only) | Y31 |
| yonkers earningsRate | 0.005 | 0.005 | final | Y31 |
| yonkers exclusion bands | 10,000 / 3,000; 20,000 / 2,000; 30,000 / 1,000 | same | final | Y31 |

### 7.6 `nj`

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| schedules (Table A and B, every status) | 2025 tables | not known | not verified (no change in Y39; statute not fetched) | Y39 |
| tableLimit, tableBand | 100,000, 50 | not known | not published (2027 NJ-1040 instructions) | none |
| personalExemption, dependentExemption, collegeExemption, collegeAgeLimit | 1,000, 1,500, 1,000, 22 | not known | not verified | none |
| ctcMaxAge, ctcTiers | 5; 1,250 / 1,000 / 750 / 500 / 250 | not known | not verified (Y43 has 2026 only) | Y43 |
| eitcRate | 0.40 | not known | not verified | none |
| careTiers | 2025 tiers | not known | not verified (Y43 has "2021-2025" only) | Y43 |
| cojDecimals, nrIncomePctDecimals | 7, 4 | not known | not published (2027 forms) | none |

### 7.7 `withholding`

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| periodsPerYear (weekly 52, biweekly 26, semimonthly 24, monthly 12) | same | same | final | Y8 Table 3 |
| maxChecksLeft (53, 27, 24, 12) | same | same (2027 begins on a Friday; 53 Fridays fit the 53 cap) | unchanged (calendar rule, research 32 CHECK 6) | `cal 2027` |
| safeHarbourProvisional | true | true until the three 2027 penalty forms appear | not published (the flag follows the three forms) | none |
| fedSafeHarbourPercent, fedNoPenaltyBelow | 90, 1,000 | not known | not published (2027 Form 2210, 1040-ES) | Y15, Y16, Y17 |
| fedLastDueDate | 2027-01-15 | not known (January 15, 2028 is a Saturday) | not published (2027 Form 1040-ES) | Y15, Y16 |
| nySafeHarbourPercent, nyNoPenaltyBelowPerTax | 90, 300 | not known | not published (2027 IT-2105) | Y33 |
| nyLastDueDate | 2027-01-15 | not known | not published (2027 IT-2105) | Y33 |
| njSafeHarbourPercent, njNoPenaltyBelow | 80, 400 | not known | not published (2027 NJ-2210) | none |
| njLastDueDate | 2027-01-15 | 2028-01-18 | final | Y40 voucher 4 "JANUARY 18, 2028" |

Row tally (each row above counted once, 138 rows): final 61, draft 9, unchanged by law 21 (one of them, maxChecksLeft, is a calendar rule, not a statute), not published 26, not verified 21.

## 8. Open questions

1. What did the five 2026 revisions of NY Tax Law 606 change? Read the full section (and the 2026 session laws) before trusting the household credit, care credit and IT-216 rules for 2027.
2. What did the 2026-06-12 revision of Tax Law 1304 change besides the tables for years after 2029?
3. New Jersey: fetch N.J.S.A. 54A:2-1, 54A:3-1 and the credit sections from an official source the project accepts, or wait for the 2027 NJ-1040 instructions. Confirm that neither S3311 nor A5121 was enacted.
4. Federal: fetch IRC 24, 21(b)/(c), 223(b)(3) and 56(b)(1)(E) text (or wait for the 2027 Schedule 8812, Form 2441, Form 8889 and Form 6251) for the rows marked not verified.
5. Re-copy the New York statute quotes (Y20 to Y26) directly from the pages; the fetch tool's extracts were checked by arithmetic but not compared character by character.
