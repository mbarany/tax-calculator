# 34. Tax year 2027: which figures and withholding forms are published (federal, New York State, New York City, Yonkers, New Jersey)

Prepared 2026-12-14 for the withholding helper (W-4 helper): can it plan withholding for tax year 2027 now, so new Form W-4, IT-2104 and NJ-W4 can be handed in before January? Round 2 (same day, section 9) read the statute text behind every "not verified" row and re-checked the New York quotes against raw bill text; the verdict, counts and section 7 statuses below are the Round 2 result. Every document below was fetched on 2026-12-14 into a fresh folder. PDFs were read from their text (pypdf 7.3.1, plain extraction); HTML pages were stripped of tags. In quotes, line-break hyphens are removed and em and en dashes are written as hyphens; nothing else is changed. No number here comes from memory, a blog, or a calculator. Arithmetic done here (sums, products, derived worksheet constants) is marked "derived" and shows its inputs.

Two fetch limits, stated once:

- ssa.gov refused every request (HTTP 403 for https://www.ssa.gov/oact/cola/cbb.html, https://www.ssa.gov/news/en/cola/factsheets/2027.html, https://www.ssa.gov/news/en/press/releases/2026-10-14.html, https://www.ssa.gov/news/press/factsheets/colafacts2027.pdf). The Social Security Administration's own notice in the Federal Register (Y10) was fetched instead; it is the agency's official publication of the same determination.
- nysenate.gov refused direct download (HTTP 403 for https://www.nysenate.gov/legislation/laws/TAX/601). Its New York statute pages (Y20 to Y26) were read in round 1 through a page-to-text fetch tool that returns an extract written by a small model, not the raw page. Round 2 re-checked the tax law 601 schedules and recapture tables and the Empire State child credit character for character against the raw text of the enacted 2025 budget bill (Y55), and read the 2026 child and dependent care credit in the raw text of the enacted 2026 budget bill (Y54): all confirmed, none corrected (section 9.3). The other round 1 New York quotes (sections 614, 616, 606(d), 1304, Workers' Compensation Law 209) could not be re-fetched raw and are still one step removed from the page.

## Verdict

**No. Tax year 2027 still cannot be added with every figure sourced, but the gap is now narrow.** Every federal figure is final, fixed by statute, or waiting only on a 2027 form that prints a number derivable today. New York State's rates, recapture tables, Empire State child credit and new care credit are confirmed from raw enacted bill text. New Jersey's rates, exemptions, child credit (enhanced amounts written into law for 2026, 2027 and 2028), earned income credit and care credit are confirmed from the Legislature's own statute file. What is still missing:

1. **Federal, not yet published:** the 2027 Form 1040 instructions (Tax Table limit and bands, the Earned Income Credit Table band), the 2027 Schedule A worksheet rate for the itemized-deduction limit (5.4% in 2026), and how the 2027 Schedule A handles the separate filer's SALT halving. Derivable today from final figures and statute: the Tax Computation Worksheet, the Form 6251 28% subtraction, the Schedule 8812 Part II-B amount (3 x $1,800 = $5,400), the maximum Social Security tax ($11,922.60) and the last estimated payment date (January 18, 2028). The penalty safe harbour (90%) and $1,000 floor are in IRC 6654 and do not change.
2. **New York State, not yet published:** the 2027 IT-201 and IT-203 instructions (tax table limit, itemized deduction mechanics, IT-112-R decimals), the 2027 IT-2104, and the 2027 IT-2105 (safe harbour 90%, $300 floor, last due date). **Not verified:** the household credit (Tax Law 606(b)). The 2026 budget bill does not amend 606(b), but the statute page itself could not be fetched raw and four other 2026 revisions of section 606 were not traced to their chapters.
3. **New York City, not verified or not published:** household, school, earned income and care credit tables and the elimination-credit investment limit (the statute pages, Tax Law 1310 and the city's Administrative Code, could not be fetched raw), and the 2027 elimination thresholds (indexed each year). The care credit's under-4 age rule and its new link to the state's 606(c-2) credit are confirmed (Y54 Part A section 4). Yonkers: the 16.75% surcharge is authorized by state law for taxable years before 2028 (Y56, chapter 159 of 2025) and is the rate the 2027 withholding method uses (Y31).
4. **New Jersey, not yet published:** the 2027 NJ-1040 instructions (Tax Table limit and band, decimals) and the 2027 NJ-2210 (80%, $400).

Round 1 figures that changed: none of the figures changed. One round 1 statement was incomplete: the Division of Taxation's 2026 law list (Y39) does not mention P.L.2026, c.26, which amended the New Jersey child tax credit statute; the statute as now compiled sets the higher amounts "In taxable years 2026, 2027, and 2028" (section 9.4). What c.26 changed relative to the earlier text was not read (the chapter law itself was not fetched).

When these normally appear, from dates printed on documents fetched for this file or earlier research: the 2026 Form 1040 instructions were a draft dated Nov 24, 2026 (research 33, E8), so the 2027 ones should not be expected before late 2027; the 2026 Form 2210 draft says "Created 4/16/26" (Y17), so a 2027 draft is likely around spring 2027; the New York IT-2104 for 2026 is the posted edition in December 2026 (Y27), so the 2027 edition has not followed the 2027 withholding tables, which were posted first. The exact publication dates for 2027 are not known from any fetched document.

**What this means for planning 2027 withholding now.** Everything the federal side of the helper needs to project a 2027 return for a wage household is final or derivable from final figures (brackets, standard deduction, child credit, capital gain thresholds, minimum tax, SALT cap, Social Security base), and Publication 15-T 2027 (the employer method) is final. New York's 2027 rates and recapture amounts are in law and New Jersey's payroll and income tax figures are in law or posted. The gaps that would change a plan are the New York household credit and New York City credit tables (low incomes only), the New York State and New York City tax table mechanics, and the New York and New Jersey 2027 penalty-rule forms. A 2027 plan made today has to say which figures are carried from 2026 (the list at the end of section 9).

## Counts (the table in section 7)

Section 7 has 138 rows, one per figure or group of figures from one source (a figure that differs by filing status gets one row per status group). Round 1 counts in brackets.

| Status | Rows |
|---|---|
| final (published by the agency for 2027, or a 2027 amount in law) | 62 (61) |
| draft (only in a 2027 draft document) | 0 (9) |
| unchanged by law (statute read on 2026-12-14 has no 2027 change) | 44 (21) |
| not published (the 2027 document that holds it does not exist yet; 8 of these are derivable from final figures and statute) | 26 (26) |
| not verified (no 2027 source and the statute could not be fetched) | 6 (21) |

## 1. Sources fetched on 2026-12-14

Ids Y1 to Y60 are this file's source ids (Y44 to Y60 added in round 2, table below). All are listed in `docs/sources.md` under "Tax year 2027".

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

Round 2 sources (fetched 2026-12-14; HTML stripped of tags, PDFs read with pypdf 7.3.1, line-number gutters and underscore runs that mark new text in New York bills removed from quotes):

| Id | Document | URL | Edition shown |
|---|---|---|---|
| Y44 | 26 U.S.C. 24 (child tax credit), Office of the Law Revision Counsel | https://uscode.house.gov/us/usc/t26/s24/ | "Text contains those laws in effect through Public Law 119-154 (December 2, 2026)" (same line on Y45 to Y52) |
| Y45 | 26 U.S.C. 21 (dependent care credit) | https://uscode.house.gov/us/usc/t26/s21/ | as Y44 |
| Y46 | 26 U.S.C. 223 (health savings accounts) | https://uscode.house.gov/us/usc/t26/s223/ | as Y44 |
| Y47 | 26 U.S.C. 56 (minimum tax adjustments) and 26 U.S.C. 68 (itemized deduction limit) | https://uscode.house.gov/us/usc/t26/s56/ ; https://uscode.house.gov/us/usc/t26/s68/ | as Y44 |
| Y48 | 26 U.S.C. 32 (earned income credit) | https://uscode.house.gov/us/usc/t26/s32/ | as Y44 |
| Y49 | 26 U.S.C. 3101 and 3102 (employee Social Security and Medicare tax, withholding) | https://uscode.house.gov/us/usc/t26/s3101/ ; https://uscode.house.gov/us/usc/t26/s3102/ | as Y44 |
| Y50 | 26 U.S.C. 6654 (estimated tax penalty) | https://uscode.house.gov/us/usc/t26/s6654/ | as Y44 |
| Y51 | 26 U.S.C. 7503 (weekend and holiday rule) | https://uscode.house.gov/us/usc/t26/s7503/ | as Y44 |
| Y52 | D.C. Code 28-2701 (District holidays), Council of the District of Columbia | https://code.dccouncil.gov/us/dc/council/code/sections/28-2701 | current page |
| Y53 | 5 U.S.C. 6103 (federal legal public holidays; for comparison only, IRC 7503 refers to District of Columbia holidays) | https://uscode.house.gov/us/usc/t5/s6103/ | as Y44 |
| Y54 | New York S.9009-C / A.10009-C, 2026 revenue budget bill, enacted print | https://assembly.state.ny.us/2026budget/2026_bills/enacted/A10009c.pdf ; status https://nyassembly.gov/leg/?default_fld=&leg_video=&bn=A10009&term=2025&Actions=Y | "S. 9009--C A. 10009--C", "LBD12674-05-6", 117 pages; status page "05/28/2026 SIGNED CHAP.59" (chapter 59 of the laws of 2026) |
| Y55 | New York S.3009-C / A.3009-C, 2025 revenue budget bill, enacted print | https://assembly.state.ny.us/2025budget/bills2025/enacted/A3009C.pdf ; status https://nyassembly.gov/leg/?default_fld=&leg_video=&bn=A03009&term=2025&Actions=Y | "S. 3009--C A. 3009--C"; status page "05/09/2025 signed chap.59" (chapter 59 of the laws of 2025) |
| Y56 | New York S436 / A5318 (Yonkers surcharge authorization), bill page with text and actions | https://nyassembly.gov/leg/?default_fld=&leg_video=&bn=S00436&term=2025&Summary=Y&Actions=Y&Text=Y ; text also https://legislation.nysenate.gov/pdf/bills/2025/S436 | "SUBSTITUTED BY A5318"; "06/26/2025 signed chap.159" |
| Y57 | NY Department of Taxation and Finance, TSB-M-14(4)I, "Increase in the Rate of the Yonkers Resident Income Tax Surcharge" | https://www.tax.ny.gov/pdf/memos/income/m14_4i.pdf | "June 27, 2014" |
| Y58 | New Jersey Legislature, statutes in plain text (STATUTES-TEXT.zip, file STATUTES.TXT) | https://pub.njleg.gov/statutes/STATUTES-TEXT.zip (directory https://pub.njleg.gov/statutes/) | directory date "12/12/2026"; file header "(UPDATED THROUGH P.L.2026, c.90, and J.R.2)" |
| Y59 | New Jersey Legislature bill history service, S3311 and A5121 (2026 session) | https://www.njleg.state.nj.us/api/billDetail/billHistory/S3311/2026 ; https://www.njleg.state.nj.us/api/billDetail/billHistory/A5121/2026 | JSON, read 2026-12-14 |
| Y60 | nysenate.gov Tax Law 606 page, read through the page-to-text fetch tool (locator only, not quoted as law) | https://www.nysenate.gov/legislation/laws/TAX/606 | revision list "2026-10-23 (currently viewing), 2026-09-04, 2026-06-05, 2026-05-29, 2026-01-09, 2025-07-11, ..." |

Y39 was re-fetched in round 2: "Last Updated: Wednesday, 12/02/26"; its "2026 Tax Law Summaries" still list only P.L. 2025, c.264 and P.L. 2025, c.215.

Tried in round 2 and not usable: uscode.house.gov legacy links `view.xhtml?req=granuleid:USC-prelim-title26-section24...` (HTTP 404; the site says it "is currently operating in a temporary format"; the `/us/usc/t26/s<n>/` paths above work); nysenate.gov law pages (HTTP 403 again); the Senate's Open Legislation service https://legislation.nysenate.gov/api/3/laws/TAX/601 (HTTP 401, needs a key); the Legislative Bill Drafting Commission's laws site public.leginfo.state.ny.us (https timed out; http loads but each section needs a browser session and returns the navigation page); the New Jersey statutes search gateway lis.njleg.state.nj.us (query returned "Unresolved Link"; the plain-text statute file Y58 was used instead); the Yonkers city code on ecode360.com (HTTP 403); the New York City Administrative Code on codelibrary.amlegal.com (HTTP 403 browser check).

Tried and not usable in round 1: the four ssa.gov URLs above (HTTP 403); https://www.tax.ny.gov/forms/current-forms/it/it2104.htm (404); https://www.nj.gov/treasury/taxation/childtaxcredit.shtml, eitc.shtml, childdependentcare.shtml (404; the child credit and care pages moved to Y43; no New Jersey earned income credit page was found).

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
5. New Jersey 2027: rates, exemptions, earned income credit and care credit unchanged by law, child tax credit amounts written into law for 2027 (round 2, section 9.4); payroll rates and bases published; NJ-W4 and NJ-WT unchanged; NJ-1040-ES 2027 published.

## 7. Every `PARAMS` figure: 2026 value, 2027 value, status

Status words: **final** (agency's 2027 publication or a 2027 amount in law), **draft** (only in a 2027 draft), **unchanged by law** (statute read today has no 2027 change and no indexing), **not published** (the 2027 document that holds it does not exist yet; "derivable" says the value follows from final figures), **not verified** (no 2027 source and the statute was not fetched).

### 7.1 `fed`, every status

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| tableLimit (Tax Table up to) | 100,000 | not known | not published (2027 Form 1040 instructions) | none |
| ctcPerChild | 2,200 | 2,300 | final | Y1 3.05 |
| actcMaxPerChild | 1,700 | 1,800 | final | Y1 3.05 |
| ctcAgeLimit | 17 | 17 | unchanged by law (round 1: draft) | Y44 24(c)(1); Y6 Step 3(a) |
| odcPerDependent | 500 | 500 | unchanged by law (round 1: draft) | Y44 24(h)(4)(A), not indexed by 24(i); Y6 Step 3(b) |
| ctcPhaseoutStep, ctcPhaseoutRate | 1,000, 0.05 | 1,000, 0.05 ($50 per $1,000) | unchanged by law (round 1: not verified) | Y44 24(b)(1) |
| actcEarnedFloor, actcEarnedRate | 2,500, 0.15 | 2,500, 0.15 | unchanged by law (round 1: not verified) | Y44 24(d)(1)(B)(i), 24(h)(6) |
| actcPartIIBThreshold | 5,100 | derivable: 5,400 (3 x 1,800) | not published (derivable; 2027 Schedule 8812) (round 1: not verified) | Y44 24(d)(1)(B)(ii); Y1 3.05 |
| saltPhaseRate | 0.30 | 0.30 | unchanged by law | Y11 sec. 70120 |
| charityPctLimit | 0.60 | 0.60 | unchanged by law | Y11 sec. 70425(b) |
| charityFloorRate | 0.005 | 0.005 | unchanged by law | Y11 sec. 70425 |
| itemizedLimitation.rate (worksheet) | 0.054 | not known (statute 2/37; draft W-4 uses 94%) | not published (2027 Schedule A instructions) | Y11 sec. 70111 |
| care basePoints, s1Start, s1Width, s1MaxPoints | 50, 15,000, 2,000, 15 | same | unchanged by law | Y11 sec. 70405 |
| care expenseCap1, expenseCap2 | 3,000, 6,000 | 3,000, 6,000 | unchanged by law (round 1: draft) | Y45 21(c); Y6 line 12b |
| care childAgeLimit | 13 | 13 | unchanged by law (round 1: not verified) | Y45 21(b)(1)(A) |
| dcfsaLimit | 7,500 | 7,500 | unchanged by law | Y11 sec. 70404 |
| eic creditPct | .0765, .34, .40, .45 | same | unchanged by law (round 1: draft) | Y48 32(b)(1); Y6 line 3d |
| eic phaseoutPct | .0765, .1598, .2106, .2106 | same | unchanged by law (round 1: draft) | Y48 32(b)(1); Y6 line 3k |
| eic maxCredit (0, 1, 2, 3+ children) | 664, 4,427, 7,316, 8,231 | 685, 4,573, 7,552, 8,496 | final | Y1 3.06 |
| eic earnedAmount | 8,680, 13,020, 18,290, 18,290 | 8,960, 13,450, 18,880, 18,880 | final | Y1 3.06 |
| eic investmentLimit | 12,200 | 12,600 | final | Y1 3.06(2) |
| eic band (EIC Table) | 50 | not known | not published | none |
| amt.phaseoutRate | 0.50 | 0.50 | unchanged by law | Y11 sec. 70107(c) |
| amtRemovesItemizedLimitation | true | true | unchanged by law (round 1: not verified) | Y47 56(b)(1)(E) |
| niitRate | 0.038 | 0.038 | unchanged by law | Y12, Y13 |
| addlMedicareRate | 0.009 | 0.009 | unchanged by law | Y14 |
| addlMedicareWithholdThreshold | 200,000 | 200,000 | unchanged by law (round 1: draft) | Y49 3102(f)(1); Y9 p. 29 |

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
| ctcPhaseoutThreshold, joint / others | 400,000 / 200,000 | 400,000 / 200,000 | unchanged by law (round 1: draft) | Y44 24(h)(3); Y6 Step 3; Y11 sec. 70104(a) |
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
| careCreditAllowed, form2441Line5, form2441Line19 | flags | same flags (joint return required; married: lesser of the two earned incomes) | unchanged by law (round 1: not verified) | Y45 21(e)(2), 21(e)(4), 21(d)(1)(B) |
| dcfsaExclusion, joint, single, head of household / separate | 7,500 / 3,750 | 7,500 / 3,750 | unchanged by law | Y11 sec. 70404 |
| eicAllowed (separate false) | flags | same flags | unchanged by law (round 1: not verified) | Y48 32(d)(1), 32(d)(2)(B) |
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
| ssRate | 0.062 | 0.062 | unchanged by law (round 1: draft) | Y49 3101(a); Y9 p. 29 |
| ssBase | 184,500 | 192,300 | final | Y10 |
| ssMaxTax | 11,439.00 | derivable: 11,922.60 | not published (derivable) | Y10 x Y9 |
| medicareRate | 0.0145 | 0.0145 | unchanged by law (round 1: draft) | Y49 3101(b)(1); Y9 pp. 3, 29 |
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
| hsa.catchUp | 1,000 | 1,000 | unchanged by law (round 1: not verified) | Y46 223(b)(3)(B), not in the 223(g) indexing list |
| healthFsaLimit | 3,400 | 3,500 | final | Y1 3.16 |

### 7.4 `ny`

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| tableTiLimit | 65,000 | not known | not published (2027 IT-201-I) | none |
| worksheetAgi, phaseInWidth, ws6Agi, ws6Rate | 107,650, 50,000, 25,000,000, 0.109 | same | final (confirmed raw) | Y55 Part B sec. 8, 601(d-6); Y20 |
| dependentExemption | 1,000 | 1,000 | unchanged by law | Y23 |
| eicRate | 0.30 | 0.30 | unchanged by law | Y21 606(d) |
| care (606(c-2) caps, percentages, high-income reduction) | as in PARAMS | same ("For taxable years beginning on or after January first, two thousand twenty-six", no end year, no indexing) | unchanged by law (round 1: not verified) | Y54 Part A sec. 2 |
| itemized peaseRate, peaseMaxShare | 0.03, 0.80 | not known | not published (2027 IT-196) | none |
| giftsFollowFederalFloorOption | true | not known | not published | none |
| escc youngChild, olderChild, ages | 1,000 (to 3), 500 (4 to 16) | same | final (confirmed raw) | Y55 Part C sec. 2, 606(c-1)(1-a)(B); Y21; Y34 |
| escc rate, agiStep | 0.0165, 1,000 | same | final (confirmed raw) | Y55 Part C sec. 2, 606(c-1)(1-a)(C) |
| escc threshold joint / single and head of household / separate | 110,000 / 75,000 / 55,000 | same | final (confirmed raw) | Y55 Part C sec. 2, 606(c-1)(1-a)(C) |
| it112rDecimals | 4 | not known | not published (2027 IT-112-R) | none |
| schedule, joint | 3.90% ... (601(a)(1)(B)(vii)) | 3.80% to 17,150; 652 + 4.30%; 929 + 5.05%; 1,146 + 5.30%; 8,229 + 5.80%; 17,605 + 6.85%; 143,107 + 9.65%; 417,616 + 10.30%; 2,477,616 + 10.90% | final (confirmed raw) | Y55 Part B sec. 2, 601(a)(1)(B)(viii); Y20 |
| schedule, single and separate | 3.90% ... | 3.80% to 8,500; 323; 461; 572; 4,110; 11,926; 70,983; 449,499; 2,509,499 (rates as joint) | final (confirmed raw) | Y55 Part B sec. 6, 601(c)(1)(B)(viii); Y20 |
| schedule, head of household | 3.90% ... | 3.80% to 12,800; 486; 695; 859; 5,457; 14,833; 107,113; 433,626; 2,493,626 | final (confirmed raw) | Y55 Part B sec. 4, 601(b)(1)(B)(viii); Y20 |
| tableUsesPublishedBases, wsFirstNumber | flags | not known | not published (2027 IT-201-I) | none |
| ws1 flatRate, joint / single and head of household | 0.054 / 0.059 | 0.053 / 0.058 | final (confirmed raw) | Y55 601(d-6)(1)(A)(iv), (2)(A)(iv), (3)(A)(iv) |
| ws1 start, stop, tiMax | 107,650, 157,650, 161,550 / 215,400 / 269,300 | same | final (confirmed raw) | Y55 601(d-6) |
| wsHigh, joint (rb / ib) | 333/807, 1,140/3,071, 4,211/60,350, 64,561/32,500 | 333/808, 1,141/3,393, 4,534/60,350, 64,884/32,500 | final (confirmed raw) | Y55 601(d-6)(1)(A)(i) |
| wsHigh, single and separate | 567/2,047, 2,614/30,172, 32,786/32,500 | 568/2,261, 2,829/30,172, 33,001/32,500 | final (confirmed raw) | Y55 601(d-6)(3)(A)(i) |
| wsHigh, head of household | 787/2,559, 3,346/45,260, 48,606/32,500 | 787/2,827, 3,614/45,260, 48,874/32,500 | final (confirmed raw) | Y55 601(d-6)(2)(A)(i) |
| stdDeduction joint / single and separate / head of household | 16,050 / 8,000 / 11,200 | same | unchanged by law | Y22 |
| householdCredit (tables, every status) | 2025 tables | not known | not verified (606(b) not fetched raw; Y54 does not amend it) | Y54, Y60 |
| itemized peaseThreshold, ws3Threshold (every status) | as in PARAMS | not known | not published (2027 IT-196) | none |
| it216Allowed, it216Line7 | flags | same flags (606(c-2): separate filers only under IRC 21(e)(4); line 7 unused) | unchanged by law (round 1: not verified) | Y54 Part A sec. 2, 606(c-2)(2)(A) |

### 7.5 `nyc`, `yonkers`

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| nyc schedule (all statuses) | 2.7% / 3.3% / 3.35% / 3.4% | same | unchanged by law | Y24 1304(a)(1)(A) |
| nyc tableLimit, tableFirstBands, tableBand | 65,000, [0, 18, 25, 50, 100], 50 | not known | not published (2027 IT-201-I) | none |
| nyc school credit (fixed amounts, rates, AGI limits) | as in PARAMS | not known | not verified (Tax Law 1310 not fetched raw; Y54 does not amend it) | Y54 |
| nyc eicRampRate, eicRates | as in PARAMS | not known | not verified (Tax Law 1310(f) not fetched raw; Y54 does not amend it) | Y54 |
| nyc careChildAgeLimit, careTable | 4, 2025 table | age 4 confirmed; base is now the state credit under 606(c) and (c-2); table not seen | not verified (table) | Y54 Part A sec. 4 |
| nyc elimInvestmentLimit, elimWidth | 10,000, 5,000 | not known | not verified (Tax Law 1310 not fetched raw) | none |
| nyc elimThresholds (joint, single) | indexed 2026 values | not known | not published (indexed each year) | none |
| nyc householdCredit | 2025 tables | not known | not verified (Tax Law 1310 not fetched raw) | none |
| yonkers surchargeRate | 0.1675 | 0.1675 | final (2027 withholding method; state authorization runs through 2027; rate set by city local law, text not fetched) | Y31; Y56 Tax Law 1321(a); Y57 |
| yonkers earningsRate | 0.005 | 0.005 | final | Y31 |
| yonkers exclusion bands | 10,000 / 3,000; 20,000 / 2,000; 30,000 / 1,000 | same | final | Y31 |

### 7.6 `nj`

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| schedules (Table A and B, every status) | 2025 tables | same ("for taxable years beginning on or after January 1, 2020") | unchanged by law (round 1: not verified) | Y58 N.J.S.54A:2-1 a.(7), b.(7) |
| tableLimit, tableBand | 100,000, 50 | not known | not published (2027 NJ-1040 instructions) | none |
| personalExemption, dependentExemption, collegeExemption, collegeAgeLimit | 1,000, 1,500, 1,000, 22 | same | unchanged by law (round 1: not verified) | Y58 N.J.S.54A:3-1, 54A:3-1.1 |
| ctcMaxAge, ctcTiers | 5; 1,250 / 1,000 / 750 / 500 / 250 | 5; 1,250 / 1,000 / 750 / 500 / 250 | final (2027 amounts in law) (round 1: not verified) | Y58 C.54A:4-17.1 a. |
| eitcRate | 0.40 | 0.40 | unchanged by law (round 1: not verified) | Y58 C.54A:4-7 a.(2)(l) |
| careTiers | 2025 tiers | same | unchanged by law (round 1: not verified) | Y58 C.54A:4-17 a. |
| cojDecimals, nrIncomePctDecimals | 7, 4 | not known | not published (2027 forms) | none |

### 7.7 `withholding`

| Figure | 2026 in PARAMS | 2027 | Status | Source |
|---|---|---|---|---|
| periodsPerYear (weekly 52, biweekly 26, semimonthly 24, monthly 12) | same | same | final | Y8 Table 3 |
| maxChecksLeft (53, 27, 24, 12) | same | same (2027 begins on a Friday; 53 Fridays fit the 53 cap) | unchanged (calendar rule, research 32 CHECK 6) | `cal 2027` |
| safeHarbourProvisional | true | true until the three 2027 penalty forms appear | not published (the flag follows the three forms) | none |
| fedSafeHarbourPercent, fedNoPenaltyBelow | 90, 1,000 | 90, 1,000 | unchanged by law (round 1: not published) | Y50 6654(d)(1)(B)(i), 6654(e)(1) |
| fedLastDueDate | 2027-01-15 | derivable: 2028-01-18 | not published (derivable; 2027 Form 1040-ES) | Y50 6654(c)(2); Y51; Y52; `cal 1 2028` |
| nySafeHarbourPercent, nyNoPenaltyBelowPerTax | 90, 300 | not known | not published (2027 IT-2105) | Y33 |
| nyLastDueDate | 2027-01-15 | not known | not published (2027 IT-2105) | Y33 |
| njSafeHarbourPercent, njNoPenaltyBelow | 80, 400 | not known | not published (2027 NJ-2210) | none |
| njLastDueDate | 2027-01-15 | 2028-01-18 | final | Y40 voucher 4 "JANUARY 18, 2028" |

Row tally (each row above counted once, 138 rows): final 62, draft 0, unchanged by law 44 (one of them, maxChecksLeft, is a calendar rule, not a statute), not published 26 (8 derivable), not verified 6. Round 1: final 61, draft 9, unchanged by law 21, not published 26, not verified 21.

## 8. Open questions

1. New York household credit (Tax Law 606(b)): read the statute raw. nysenate.gov returns HTTP 403 to a plain client, the Senate's Open Legislation service needs a key, and the drafting commission's site needs a browser session. With a key, https://legislation.nysenate.gov/api/3/laws/TAX/606 would serve it. Also trace the 2026-01-09, 2026-06-05, 2026-09-04 and 2026-10-23 revisions of section 606 (Y60) to their chapters.
2. New York City credits (Tax Law 1310, cited by research 19, and Administrative Code 11-1706): same access problem; the 2027 IT-201 instructions will print the tables.
3. New York City elimination thresholds for 2027: read the indexing rule (research 19 A2f and its source S8) raw and fetch the consumer price index figures it names (research 19 A2f used 2025 x 1.0265312 for 2026).
4. The New York quotes for sections 614, 616, 606(d), 1304 and Workers' Compensation Law 209 (Y21 to Y25) are still the fetch tool's extract; re-read them raw when the access in item 1 works. What the 2026-06-12 revision of section 1304 changed is still not known.
5. New Jersey: the statute file Y58 is "UPDATED THROUGH P.L.2026, c.90". Before building 2027, check that no later 2026 chapter amends N.J.S.54A:2-1, 54A:3-1, C.54A:4-7, C.54A:4-17 or C.54A:4-17.1.

## 9. Round 2 (2026-12-14)

Quotes in this section are copied from the raw text of Y44 to Y59 (curly apostrophes and quotation marks written straight; New York bill line numbers and the underscores that mark new matter removed). No figure from round 1 turned out wrong.

### 9.1 Rows whose status changed

| Row (section 7) | Round 1 | Round 2 | Why |
|---|---|---|---|
| ctcAgeLimit | draft | unchanged by law | IRC 24(c)(1) (9.2) |
| odcPerDependent | draft | unchanged by law | IRC 24(h)(4)(A); not in the 24(i) indexing list |
| ctcPhaseoutStep, ctcPhaseoutRate | not verified | unchanged by law | IRC 24(b)(1) |
| actcEarnedFloor, actcEarnedRate | not verified | unchanged by law | IRC 24(d)(1)(B)(i), 24(h)(6) |
| actcPartIIBThreshold | not verified | not published (derivable 5,400) | rule fixed by IRC 24(d)(1)(B)(ii); the dollar amount is the 2027 Schedule 8812's |
| care expenseCap1, expenseCap2 | draft | unchanged by law | IRC 21(c) |
| care childAgeLimit | not verified | unchanged by law | IRC 21(b)(1)(A) |
| eic creditPct, eic phaseoutPct (2 rows) | draft | unchanged by law | IRC 32(b)(1) |
| amtRemovesItemizedLimitation | not verified | unchanged by law | IRC 56(b)(1)(E) |
| addlMedicareWithholdThreshold | draft | unchanged by law | IRC 3102(f)(1) |
| ctcPhaseoutThreshold | draft | unchanged by law | IRC 24(h)(3) |
| careCreditAllowed, form2441Line5, form2441Line19 | not verified | unchanged by law | IRC 21(e)(2), 21(e)(4), 21(d)(1)(B) |
| eicAllowed | not verified | unchanged by law | IRC 32(d) |
| ssRate, medicareRate (2 rows) | draft | unchanged by law | IRC 3101(a), 3101(b)(1) |
| hsa.catchUp | not verified | unchanged by law | IRC 223(b)(3)(B); 223(g) does not index it |
| ny care (606(c-2)) | not verified | unchanged by law | 2026 budget bill Part A (Y54), 9.3 |
| it216Allowed, it216Line7 | not verified | unchanged by law | 606(c-2)(2)(A) (Y54) |
| nj schedules | not verified | unchanged by law | N.J.S.54A:2-1 (Y58), 9.4 |
| nj exemptions | not verified | unchanged by law | N.J.S.54A:3-1, 54A:3-1.1 (Y58) |
| nj ctcMaxAge, ctcTiers | not verified | final | C.54A:4-17.1 sets the 2027 amounts (Y58) |
| nj eitcRate | not verified | unchanged by law | C.54A:4-7 (Y58) |
| nj careTiers | not verified | unchanged by law | C.54A:4-17 (Y58) |
| fedSafeHarbourPercent, fedNoPenaltyBelow | not published | unchanged by law | IRC 6654(d)(1)(B)(i), 6654(e)(1) |

Rows still not verified (6): New York household credit; New York City school credit, earned income credit, care credit table, elimination-credit investment limit and width, household credit. What was tried is in section 1 ("Tried in round 2") and section 8.

New York rows re-checked character for character and confirmed, status unchanged ("final (confirmed raw)" in 7.4): the three 2027 rate schedules, ws1 flat rates and limits, the three wsHigh tables, worksheetAgi / phaseInWidth / ws6Agi / ws6Rate, and the three Empire State child credit rows. Not re-checked raw (statuses kept from round 1): New York standard deduction (614), dependent exemption (616), earned income credit rate (606(d)), New York City rate schedule (1304), disability contribution (Workers' Compensation Law 209).

### 9.2 Federal statute text (Y44 to Y53)

Every page says "Text contains those laws in effect through Public Law 119-154 (December 2, 2026)".

- 24(b)(1): "The amount of the credit allowable under subsection (a) shall be reduced (but not below zero) by $50 for each $1,000 (or fraction thereof) by which the taxpayer's modified adjusted gross income exceeds the threshold amount."
- 24(c)(1): "The term "qualifying child" means a qualifying child of the taxpayer (as defined in section 152(c)) who has not attained age 17."
- 24(d)(1)(B): "(i) 15 percent of so much of the taxpayer's earned income (within the meaning of section 32) which is taken into account in computing taxable income for the taxable year as exceeds $3,000, or (ii) in the case of a taxpayer with 3 or more qualifying children, the excess (if any) of- (I) the taxpayer's social security taxes for the taxable year, over (II) the credit allowed under section 32 for the taxable year."
- 24(h)(1): "In the case of a taxable year beginning after December 31, 2017, this section shall be applied as provided in paragraphs (2) through (7)." 24(h)(3): "the threshold amount shall be $400,000 in the case of a joint return ($200,000 in any other case)." 24(h)(4)(A): "shall be increased by $500 for each dependent of the taxpayer (as defined in section 152) other than a qualifying child described in subsection (c)." 24(h)(6): "Subsection (d)(1)(B)(i) shall be applied by substituting "$2,500" for "$3,000"."
- 24(i) indexes only "the $1,400 amount in subsection (h)(5)" and "the $2,200 amount in subsection (h)(2)".
- Part II-B, derived: Schedule 8812 asks "On line 16b, is the amount $5,100 or more?" (research 01 sec 3, 2025 form), where line 16b is the number of qualifying children times the refundable maximum; 5,100 = 3 x 1,700, the statute's "3 or more qualifying children". For 2027: 3 x 1,800 (Y1 3.05) = 5,400. The 2027 Schedule 8812 that prints it is not published.
- 21(b)(1)(A): "a dependent of the taxpayer (as defined in section 152(a)(1)) who has not attained age 13,". 21(c): "(1) $3,000 if there is 1 qualifying individual with respect to the taxpayer for such taxable year, or (2) $6,000 if there are 2 or more qualifying individuals". Section 21 has no inflation adjustment clause (searched "Inflation" and "cost-of-living": no hit). 21(d)(1)(B): "in the case of an individual who is married at the close of such year, the lesser of such individual's earned income or the earned income of his spouse for such year." 21(e)(2): "If the taxpayer is married at the close of the taxable year, the credit shall be allowed under subsection (a) only if the taxpayer and his spouse file a joint return for the taxable year." 21(e)(4) is the living-apart exception.
- 223(b)(3)(B) table: "2009 and thereafter $1,000." 223(g)(1): "Each dollar amount in subsections (b)(2), (c)(2)(A), and in the case of taxable years beginning after 2026, (c)(1)(E)(ii)(II) shall be increased"; (b)(3) is not listed.
- 56(b): "In determining the amount of the alternative minimum taxable income of any taxpayer (other than a corporation), the following treatment shall apply"; 56(b)(1)(E): "Section 68 not applicable Section 68 shall not apply." 68(a) reads as quoted from Y11 in 2.3 ("reduced by 2/37 of the lesser of").
- 32(b)(1) table: "1 qualifying child 34 15.98"; "2 qualifying children 40 21.06"; "3 or more qualifying children 45 21.06"; "No qualifying children 7.65 7.65". 32(d)(1): "In the case of an individual who is married, this section shall apply only if a joint return is filed for the taxable year under section 6013." 32(d)(2)(B) treats a separated spouse living apart as unmarried; the calculator's separate status assumes the couple lived together, as in 2026.
- 3101(a): "a tax equal to 6.2 percent of the wages". 3101(b)(1): "a tax equal to 1.45 percent of the wages". 3102(f)(1): "subsection (a) shall only apply to the extent to which the taxpayer receives wages from the employer in excess of $200,000".
- 6654(d)(1)(B)(i): "90 percent of the tax shown on the return for the taxable year (or, if no return is filed, 90 percent of the tax for such year)". 6654(e)(1): "No addition to tax shall be imposed under subsection (a) for any taxable year if the tax shown on the return for such taxable year (or, if no return is filed, the tax), reduced by the credit allowable under section 31, is less than $1,000." 6654(c)(2) table: "4th January 15 of the following taxable year."
- Last 2027 installment, derived: 7503: "When the last day prescribed under authority of the internal revenue laws for performing any act falls on Saturday, Sunday, or a legal holiday, the performance of such act shall be considered timely if it is performed on the next succeeding day which is not a Saturday, Sunday, or a legal holiday. ... the term "legal holiday" means a legal holiday in the District of Columbia". D.C. Code 28-2701 (Y52): "Dr. Martin Luther King, Jr.'s Birthday, the third Monday in January". `cal 1 2028`: January 15 is a Saturday, 16 a Sunday, 17 the third Monday (3, 10, 17). So the date is Tuesday, January 18, 2028. The 2027 Form 1040-ES that prints it is not published.

### 9.3 New York (Y54 to Y57)

**2026 budget bill (Y54, chapter 59 of 2026, signed 05/28/2026).** Sections of Tax Law 606 it amends: (c)(1), new (c-2) (Part A); (n), (n-2) (farm credits); (eee) (real property credit); new (uuu) "for tax year two thousand twenty-six". The text contains no amendment of 606(b), (c-1) or (d), and the strings "section 601", "section 1304" and "section 1310" do not occur. The nysenate.gov revision list for 606 (Y60, locator only) shows 2026 revisions dated 2026-01-09, 2026-05-29, 2026-06-05, 2026-09-04 and 2026-10-23; 2026-05-29 follows this bill's signing. The other four were not traced.

- 606(c)(1) as amended: "For taxable years beginning before January first, two thousand twenty-six, a taxpayer shall be allowed a credit as provided herein equal to the applicable percentage of the credit allowable under section twenty-one".
- 606(c-2)(1): "For taxable years beginning on or after January first, two thousand twenty-six, an eligible taxpayer shall be allowed a credit". (2)(A)(ii): "is not a resident married individual filing a separate return unless such individual meets the conditions in paragraph four of subdivision (e) of section twenty-one of the internal revenue code." (2)(B): "under the age of thirteen at the close of the taxable year". (2)(D)(iii): "a. three thousand dollars, in the case of an eligible taxpayer with one qualifying individual; b. six thousand dollars, ... two qualifying individuals; c. seven thousand five hundred dollars, ... three qualifying individuals; d. eight thousand five hundred dollars, ... four qualifying individuals; and e. nine thousand dollars, in the case of an eligible taxpayer with five or more qualifying individuals." Expenses may not exceed "in the case of a married eligible taxpayer filing a joint return, the lesser of the earned income of each spouse determined separately." (2)(E): "(i) fifty-five percent in the case of an eligible taxpayer with a New York adjusted gross income ... of fifteen thousand dollars or less; or (ii) fifty-five percent reduced by twenty-five hundred thousandths of a percentage point for each dollar of an eligible taxpayer's New York adjusted gross income ... in excess of fifteen thousand dollars. Provided, however, that the applicable percentage for an eligible taxpayer shall not be reduced below four percent." (3): "the credit allowed under this subsection shall be reduced by twenty dollars for each one thousand dollars by which the eligible taxpayer's New York adjusted gross income ... exceeds seven hundred fifty thousand dollars." No end year and no indexing. These match `PARAMS[2026].ny.care` (caps 3,000 to 9,000, 0.55, 15,000, 0.0000025 per dollar, floor 0.04, 750,000, 20 per 1,000, age 13).
- Administrative Code 11-1706(e)(1) opening (Part A sec. 4): "a taxpayer shall be allowed a credit as provided herein equal to the applicable percentage of the credit allowed under subsections (c) and (c-2) of section six hundred six of the tax law with respect to qualifying individuals ... who have not attained the age of four as of the end of the taxable year. The applicable percentage shall be determined as follows:". The table that follows is not in the bill.

**2025 budget bill (Y55, chapter 59 of 2025, signed 05/09/2025), compared character for character with section 4.2.** Part B sec. 2, 601(a)(1)(B)(viii): "For taxable years beginning after two thousand twenty-six and before two thousand thirty-three the following rates shall apply:" then "Not over $17,150 3.80% of the New York taxable income"; "Over $17,150 but not over $23,600 $652 plus 4.30% of excess over $17,150"; "Over $23,600 but not over $27,900 $929 plus 5.05% of excess over $23,600"; "Over $27,900 but not over $161,550 $1,146 plus 5.30% of excess over $27,900"; "Over $161,550 but not over $323,200 $8,229 plus 5.80% of excess over $161,550"; "Over $323,200 but not over $2,155,350 $17,605 plus 6.85% of excess over $323,200"; "Over $2,155,350 but not over $5,000,000 $143,107 plus 9.65% of excess over $2,155,350"; "Over $5,000,000 but not over $25,000,000 $417,616 plus 10.30% of excess over $5,000,000"; "Over $25,000,000 $2,477,616 plus 10.90% of excess over $25,000,000" (the PDF prints the two-line cells side by side; the cells are joined here in reading order). Part B sec. 4, (b)(viii): 12,800 / 3.80%; $486 / 4.30%; over 17,650 $695 / 5.05%; over 20,900 $859 / 5.30%; over 107,650 $5,457 / 5.80%; over 269,300 $14,833 / 6.85%; over 1,616,450 $107,113 / 9.65%; over 5,000,000 $433,626 / 10.30%; over 25,000,000 $2,493,626 / 10.90%. Part B sec. 6, (c)(viii): 8,500 / 3.80%; $323 / 4.30%; over 11,700 $461 / 5.05%; over 13,900 $572 / 5.30%; over 80,650 $4,110 / 5.80%; over 215,400 $11,926 / 6.85%; over 1,077,550 $70,983 / 9.65%; over 5,000,000 $449,499 / 10.30%; over 25,000,000 $2,509,499 / 10.90%. (d-6): "for taxable years beginning on or after two thousand twenty-seven and before two thousand thirty-three"; joint table "$27,900 $161,550 $0 $333"; "$161,550 $323,200 $333 $808"; "$323,200 $2,155,350 $1,141 $3,393"; "$2,155,350 $5,000,000 $4,534 $60,350"; "$5,000,000 $25,000,000 $64,884 $32,500"; head of household "$107,650 $269,300 $0 $787"; "$269,300 $1,616,450 $787 $2,827"; "$1,616,450 $5,000,000 $3,614 $45,260"; "$5,000,000 $25,000,000 $48,874 $32,500"; single and separate "$80,650 $215,400 $0 $568"; "$215,400 $1,077,550 $568 $2,261"; "$1,077,550 $5,000,000 $2,829 $30,172"; "$5,000,000 $25,000,000 $33,001 $32,500"; low-income rates "5.30 percent" (joint, under $27,900), "5.80 percent" (head of household under $107,650; single under $80,650); top "10.90 percent" over "twenty-five million dollars"; phase-in "the lesser of fifty thousand dollars or the applicable amount" over "fifty thousand dollars". Every figure matches section 4.2; nothing corrected. One detail not in section 4.2: in (d-6)(3) the first band's applicable amount is "New York adjusted gross income minus $107,650", the same start as `ws1.start`.
- Part C sec. 2, 606(c-1)(1-a)(B): "For taxable years beginning on and after January first, two thousand twenty-six, and before January first, two thousand twenty-eight, a resident taxpayer shall be allowed a credit as provided herein, equal to the sum of: (i) one thousand dollars times the number of qualifying children of the taxpayer aged three or younger, and (ii) five hundred dollars times the number of qualifying children of the taxpayer who have attained age four and not yet attained age seventeen." (C): "reduced (but not below zero) by sixteen dollars and fifty cents for each one thousand dollars by which the taxpayer's federal adjusted gross income exceeds the threshold amount", thresholds as in section 4.3. Matches round 1.
- Citation note: Y29 attributes the rate cut to "Chapter 59 of the Laws of 2025 (Part A)"; the enacted bill's title puts it in "Part B" ("providing for a middle-class tax cut and extending the temporary personal income tax high income surcharge (Part B)"); Part A is the inflation refund credit. The figures are unaffected.

**Yonkers.** Y56, Tax Law 1321(a) as amended by chapter 159 of 2025: "for taxable years beginning after nineteen hundred eighty-three and before two thousand [twenty-six] twenty-eight, a city income tax surcharge on residents of such city at a rate not to exceed nineteen and one-quarter percent of the net state tax" (brackets mark the old words). Y57: "Effective for tax year 2014, the rate of the Yonkers resident income tax surcharge has increased from 15% to 16.75% of the net state tax." The city's local law itself was not fetched (ecode360.com HTTP 403); the 2027 rate of 16.75% rests on Y31 and Y57.

### 9.4 New Jersey (Y58, Y59)

Y58 header: "NEW JERSEY GENERAL AND PERMANENT STATUTES (UPDATED THROUGH P.L.2026, c.90, and J.R.2)".

- 54A:2-1 a. (joint, head of household, surviving spouse), "(7) for taxable years beginning on or after January 1, 2020": "Not over $20,000.00 1.400% of taxable income"; "Over $20,000.00 but not over $50,000.00 $280.00 plus 1.750% of the excess over $20,000.00"; "Over $50,000.00 but not over $70,000.00 $805.00 plus 2.450%"; "Over $70,000.00 but not over $80,000.00 $1,295.50 plus 3.500%"; "Over $80,000.00 but not over $150,000.00 $1,645.00 plus 5.525%"; "Over $150,000.00 but not over $500,000.00 $5,512.50 plus 6.370%"; "Over $500,000.00 but not over $1,000,000.00 $27,807.50 plus 8.970%"; "Over $1,000,000.00 $72,657.50 plus 10.750% of the excess over $1,000,000.00". b. (separate, unmarried, estates), "(7) for taxable years beginning on or after January 1, 2020": "Not over $20,000.00 1.400%"; over 20,000 "$280.00 plus 1.750%"; over 35,000 "$542.50 plus 3.500%"; over 40,000 "$717.50 plus 5.525%"; over 75,000 "$2,651.25 plus 6.370%"; over 500,000 "$29,723.75 plus 8.970%"; "Over $1,000,000.00 $74,573.75 plus 10.750%". History: "amended ... 2018, c.45, s.10; 2020, c.94, s.1." Derived check against the subtraction form in `PARAMS`: joint 0.0175 x 20,000 - 280 = 70; 0.0245 x 50,000 - 805 = 420; 0.035 x 70,000 - 1,295.50 = 1,154.50; 0.05525 x 80,000 - 1,645 = 2,775; 0.0637 x 150,000 - 5,512.50 = 4,042.50; 0.0897 x 500,000 - 27,807.50 = 17,042.50; 0.1075 x 1,000,000 - 72,657.50 = 34,842.50; single 70; 0.035 x 35,000 - 542.50 = 682.50; 0.05525 x 40,000 - 717.50 = 1,492.50; 0.0637 x 75,000 - 2,651.25 = 2,126.25; 0.0897 x 500,000 - 29,723.75 = 15,126.25; 0.1075 x 1,000,000 - 74,573.75 = 32,926.25. All equal the `PARAMS` subtraction amounts.
- 54A:3-1: "(a) ... a personal exemption of $1,000.00"; "(b) 1. For the taxpayer's spouse, or domestic partner ... who does not file separately - $1,000.00"; "2. For each dependent who qualifies as a dependent of the taxpayer during the taxable year for federal income tax purposes - $1,500.00". History ends "2019, c.146." 54A:3-1.1: "$1,000.00 for each dependent under the age of 22 years who is attending an accredited post-secondary institution of higher education on a full time basis".
- C.54A:4-17.1: "for each child who has not attained the age of six years as of the close of the taxable year"; "In taxable years 2026, 2027, and 2028, the credit shall be in the following amounts: ... $30,000 or under $1,250; over $30,000 but not over $40,000 $1,000; over $40,000 but not over $50,000 $750; over $50,000 but not over $60,000 $500; over $60,000 but not over $80,000 $250". History: "L.2022, c.24; amended 2023, c.72; 2026, c.26." P.L.2026, c.26 is not in the Division's 2026 law list (Y39, re-fetched, "Last Updated: Wednesday, 12/02/26").
- C.54A:4-7 a.(2): "(l) 40% for taxable years beginning on or after January 1, 2020." History ends "2021, c.130."
- C.54A:4-17 a.: "Not over $30,000 50% of federal credit; over $30,000 but not over $60,000 40% ...; over $60,000 but not over $90,000 30% ...; over $90,000 but not over $120,000 20% ...; over $120,000 but not over $150,000 10% of federal credit." History: "L.2018, c.45, s.5; amended 2021, c.308."
- Y59: S3311 "2/5/2026", "Introduced in the Senate, Referred to Senate Budget and Appropriations Committee" (only entry); A5121 "5/18/2026", "Introduced, Referred to Assembly State and Local Government Committee" (only entry). Neither is law.
- Not traced this round: the NJ-2210's 80% and $400 tests. N.J.S.54A:9-6(d)(1)(C) has "80% of the tax for the taxable year" only for the annualized installment method, so the form row stays not published.

### 9.5 Rows not published: carry-over value and whether law fixes 2027

| Row | If built today | Law fixes 2027? |
|---|---|---|
| fed tableLimit | carry 100,000 | no (Form 1040 instructions) |
| fed itemizedLimitation.rate | carry 0.054 | the rule yes (IRC 68(a), 2/37), the worksheet rate no |
| fed eic band | carry 50 | no (EIC Table) |
| fed tcw joint, single, head of household, separate (4 rows) | not carried | yes: derived in 7.2 from Y1 brackets |
| fed saltHalveAfterWorksheet | carry flags | no (Schedule A instructions) |
| fed amt.sub28 | not carried | yes: 2% x 252,500 = 5,050; 2% x 126,250 = 2,525 |
| fed actcPartIIBThreshold | not carried | yes: 3 x 1,800 = 5,400 (9.2) |
| payroll ssMaxTax | not carried | yes: 192,300 x 6.2% = 11,922.60 |
| ny tableTiLimit | carry 65,000 | no (IT-201 instructions) |
| ny itemized peaseRate, peaseMaxShare | carry 0.03, 0.80 (themselves the 2025 values) | not read (the New York itemized deduction statute was not fetched) |
| ny giftsFollowFederalFloorOption | carry true | not read |
| ny it112rDecimals | carry 4 | no (form) |
| ny tableUsesPublishedBases, wsFirstNumber | carry flags | no (instructions layout) |
| ny itemized peaseThreshold, ws3Threshold | carry 2026 values | not read |
| nyc tableLimit, tableFirstBands, tableBand | carry 65,000, [0, 18, 25, 50, 100], 50 | no (instructions) |
| nyc elimThresholds | carry 2026 values, known to be stale (indexed upward each year) | yes by an index rule, not derived this round (8.3) |
| nj tableLimit, tableBand | carry 100,000, 50 | no (instructions) |
| nj cojDecimals, nrIncomePctDecimals | carry 7, 4 | no (forms) |
| withholding safeHarbourProvisional | keep true | no (follows the forms) |
| withholding fedLastDueDate | not carried | yes: 2028-01-18 (9.2) |
| withholding nySafeHarbourPercent, nyNoPenaltyBelowPerTax | carry 90, 300 | not read (the New York estimated tax penalty statute was not fetched) |
| withholding nyLastDueDate | carry nothing usable: 2027-01-15 is the 2026 year's date | not read; January 15, 2028 is a Saturday |
| withholding njSafeHarbourPercent, njNoPenaltyBelow | carry 80, 400 | not traced (9.4) |

### Carried over from 2026 if built today

1. fed tableLimit: 100,000.
2. fed itemizedLimitation.rate: 0.054.
3. fed eic band: 50.
4. fed saltHalveAfterWorksheet: separate true, others false.
5. ny tableTiLimit: 65,000.
6. ny itemized peaseRate, peaseMaxShare: 0.03, 0.80.
7. ny giftsFollowFederalFloorOption: true.
8. ny it112rDecimals: 4.
9. ny tableUsesPublishedBases, wsFirstNumber: 2026 flags.
10. ny itemized peaseThreshold, ws3Threshold: 2026 values per status.
11. ny householdCredit: the 2025 tables (not verified).
12. nyc tableLimit, tableFirstBands, tableBand: 65,000, [0, 18, 25, 50, 100], 50.
13. nyc school credit amounts, rates and limits: 2026 values (not verified).
14. nyc eicRampRate, eicRates: 2026 values (not verified).
15. nyc careTable: the 2025 table (not verified; age 4 confirmed).
16. nyc elimInvestmentLimit, elimWidth: 10,000, 5,000 (not verified).
17. nyc elimThresholds: 2026 values (stale; indexed each year).
18. nyc householdCredit: the 2025 tables (not verified).
19. nj tableLimit, tableBand: 100,000, 50.
20. nj cojDecimals, nrIncomePctDecimals: 7, 4.
21. withholding safeHarbourProvisional: true.
22. withholding nySafeHarbourPercent, nyNoPenaltyBelowPerTax: 90, 300.
23. withholding nyLastDueDate: no 2027 value; the 2026 date does not carry.
24. withholding njSafeHarbourPercent, njNoPenaltyBelow: 80, 400.

## 10. Round 3 (2026-12-18): payroll contribution checks

Fetched 2026-12-18 for the payroll contributions audit (`docs/spec.md` 20.8.12 part C and section 13 PC1 to PC4). Two pages refused curl and were read through the page-to-text fetch tool.

| Id | Document | URL | Quote |
|---|---|---|---|
| Y61 | NY Paid Family Leave, "2027 Updates" (fetch tool) | https://paidfamilyleave.ny.gov/2027 | "For 2027, employees will contribute 0.452% of their gross wages per pay period" ... "with a maximum annual contribution of $451.81." "The maximum employee contribution for each covered employer in 2027 is $451.81." "For 2027, the NYSAWW is $1,922.25" |
| Y62 | NY Department of Labor, Household Employers Guide for Unemployment Insurance (IA 318D) | https://forms.labor.ny.gov/UI/IA318D.pdf | "No Deductions from the Employee's Pay The law forbids you to deduct any part of your Unemployment Insurance contribution from an employee's pay." |
| Y63 | NJ Department of Labor, employer handbook, disability and family leave (fetch tool) | https://nj.gov/labor/ea/help/employer_handbook/tdi-fli.shtml | "The cost to the worker for the private plan cannot be more than it would be under State Plan." |

Check of Y61: 1,922.25 x 52 = 99,957.00; x 0.00452 = 451.81 (the stored `nyPflMax`). The NJ Department of Labor rate page (NJDOL-RATES, re-read the same day) lists "0.003825 0.0024 0.000425 0.0024 January 1, 2027 to December 31, 2027" and the wage bases "$46,400" and "$177,100", as Y37.

