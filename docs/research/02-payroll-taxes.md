# Payroll taxes (non-income-tax withholding): NJ-resident married couple, NY and/or NJ work location, tax years 2025 and 2026

Researched 2026-12-09. Every figure below was read from a page or PDF fetched in this session. Quotes are verbatim from the fetched source (some PDF quotes were extracted locally from the fetched file with macOS PDFKit). Where a value is computed (rate x wage base), the row says "computed" and the inputs are sourced.

Bottom line for the calculator:

- Federal FICA is per person. Social Security stops at the wage base per employee; Medicare has no cap.
- Additional Medicare Tax liability is computed on the joint return against $250,000 of COMBINED Medicare wages (Form 8959), while employers withhold 0.9% only on each employee's wages above $200,000. The difference is settled on Form 1040.
- State payroll contributions follow WORK location, not residence: an NJ resident working in NY pays NY DBL + NY PFL and no NJ UI/WF/SWF/TDI/FLI; the spouse working in NJ pays the NJ set.
- No employee-side local payroll tax exists in this scenario: MCTMT, Newark and Jersey City payroll taxes are employer taxes that may not be withheld from wages (Newark withholding ban not verified, see UNVERIFIED).

---

## 1. Social Security (OASDI), employee share

| Item | 2025 value | 2026 value | Source URL | Verbatim quote |
|---|---|---|---|---|
| Employee rate | 6.2% | 6.2% | 2025: https://www.irs.gov/pub/irs-prior/p15--2025.pdf ; 2026: https://www.irs.gov/publications/p15 | 2025: "The rate of social security tax on taxable wages is 6.2% each for the employer and employee." 2026: "The rate of social security tax on taxable wages is 6.2% each for the employer and employee." |
| Wage base | $176,100 | $184,500 | 2025: https://www.irs.gov/pub/irs-prior/p15--2025.pdf (also 2026 Pub 15 Table 3); 2026: https://www.irs.gov/publications/p15 and https://www.irs.gov/taxtopics/tc751 | 2025: "The social security wage base limit is $176,100." / Pub 15 (2026) Table 3: "2025 - social security \| $176,100 \| 12.4%" (source dash replaced with a hyphen). 2026: "The social security wage base limit is $184,500." Topic 751: "For earnings in 2026, this base limit is $184,500." |
| Max employee SS tax per employee (computed) | $10,918.20 (176,100 x 6.2%) | $11,439.00 (184,500 x 6.2%) | computed from rows above | n/a |
| Per person, not per couple | Yes | Yes | https://www.irs.gov/taxtopics/tc608 | "If you're filing a joint return, you and your spouse must figure any excess Social Security tax" separately. |
| Multiple employers, excess SS | Credit on income tax return | Same | https://www.irs.gov/taxtopics/tc608 | "you may be able to claim the excess as a credit against your income tax on your income tax return." |

Calculator rule: each employer withholds 6.2% up to the wage base on wages it pays (Pub 15 2025: "Stop collecting the employee social security tax when their wages and tips for tax year 2025 reach $176,100"). True liability per spouse = 6.2% x min(sum of that spouse's SS wages across employers, base). Excess withheld per spouse (only possible with 2+ employers) is a refundable credit on Form 1040. Never pool the two spouses.

## 2. Medicare and Additional Medicare Tax

| Item | 2025 value | 2026 value | Source URL | Verbatim quote |
|---|---|---|---|---|
| Employee Medicare rate | 1.45% | 1.45% | 2025: https://www.irs.gov/pub/irs-prior/p15--2025.pdf ; 2026: https://www.irs.gov/publications/p15 | 2025: "The Medicare tax rate is 1.45% each for the employee and employer, unchanged from 2024. There is no wage base limit for Medicare tax." 2026: "The Medicare tax rate is 1.45% each for the employee and employer, unchanged from 2025." |
| Medicare wage base | None | None | https://www.irs.gov/taxtopics/tc751 | "no wage base limit for Medicare tax." |
| Additional Medicare Tax rate | 0.9% | 0.9% | 2025 Form 8959: https://www.irs.gov/pub/irs-pdf/f8959.pdf ; https://www.irs.gov/taxtopics/tc560 | Form 8959 line 7: "Multiply line 6 by 0.9% (0.009)." Topic 560: "A 0.9% Additional Medicare tax applies to Medicare wages" |
| Liability threshold, MFJ | $250,000 | $250,000 | 2025 Form 8959 line 5; Topic 560 (current page) https://www.irs.gov/taxtopics/tc560 | Form 8959 line 5: "Married filing jointly . . . $250,000". Topic 560: "$250,000 for married filing jointly;" |
| Liability threshold, MFS / other | $125,000 / $200,000 | $125,000 / $200,000 | same | "$125,000 for married filing separately; and" "$200,000 for all other taxpayers." |
| Joint return combines both spouses' wages | Yes | Yes | https://www.irs.gov/instructions/i8959 | Line 1: "If you are filing a joint return, also include your spouse's wages and tips." Example 5: "Neither Erin nor Frank has wages that exceed $200,000," ... "their combined $325,000 in wages exceeds the $250,000 threshold for joint filers." |
| Employer withholding threshold | $200,000 per employee per employer, regardless of filing status | Same | 2025: https://www.irs.gov/pub/irs-prior/p15--2025.pdf ; 2026: https://www.irs.gov/publications/p15 ; https://www.irs.gov/taxtopics/tc751 | Pub 15: "you must withhold a 0.9% Additional Medicare Tax from wages you pay to an employee in excess of $200,000 in a calendar year." Topic 751: "Employers are responsible for withholding the 0.9% Additional Medicare tax on an individual's wages paid in excess of $200,000 in a calendar year, without regard to filing status." |
| Employer does not combine spouses | n/a | n/a | https://www.irs.gov/businesses/small-businesses-self-employed/questions-and-answers-for-the-additional-medicare-tax | "An employer does not combine wages it pays to two employees." Withholding is "without regard to the individual's filing status or wages paid by another employer." |
| Underwithholding is owed | Yes | Yes | https://www.irs.gov/instructions/i8959 | "To the extent Additional Medicare Tax isn't withheld by your employer, you must pay the tax." |
| No employer match | n/a | n/a | https://www.irs.gov/publications/p15 | "Additional Medicare Tax is only imposed on the employee. There is no employer share of Additional Medicare Tax." |

True liability method (2025 Form 8959, verbatim line text extracted from the fetched PDF):

- Line 1 "Medicare wages and tips from Form W-2, box 5" (both spouses on a joint return), lines 2-3 unreported tips / Form 8919 wages, line 4 "Add lines 1 through 3".
- Line 5 threshold ($250,000 MFJ). Line 6 "Subtract line 5 from line 4. If zero or less, enter -0-". Line 7 "Multiply line 6 by 0.9% (0.009)".
- Part V reconciliation: line 19 "Medicare tax withheld from Form W-2, box 6", line 20 = line 1, line 21 "Multiply line 20 by 1.45% (0.0145)", line 22 "Subtract line 21 from line 19 ... This is your Additional Medicare Tax withholding on Medicare wages", line 24 goes "with federal income tax withholding on Form 1040, 1040-SR, or 1040-NR, line 25c".

So: AMT_liability = 0.9% x max(0, MedicareWages_spouse1 + MedicareWages_spouse2 - 250,000). AMT_withheld = sum over each W-2 of 0.9% x max(0, that employer's Medicare wages - 200,000). Liability goes on Schedule 2 line 11; withholding goes on Form 1040 line 25c. Net = liability - withheld (can be negative = refund through withholding).

Medicare wages (box 5) differ from gross pay: 401(k) deferrals are in box 5, Section 125 cafeteria-plan deductions are not. The calculator must use Medicare wages, not gross salary.

## 3. New Jersey employee contributions (employee working in NJ)

Rates are calendar-year worker rates; wage bases are calendar-year. Source page: https://www.nj.gov/labor/ea/employer-services/rate-info/ (fetched; the fetch tool restated the rate table, the 2026 rows were: "Worker ... U.I. 0.003825; D.I. 0.0019; W.F./S.W.F. 0.000425; F.L.I. 0.0023"; 2025: "U.I. 0.003825; D.I. 0.0023; W.F./S.W.F. 0.000425; F.L.I. 0.0033").

| Item | 2025 value | 2026 value | Source URL | Verbatim quote |
|---|---|---|---|---|
| UI worker rate | 0.3825% (0.003825) | 0.3825% (0.003825) | https://www.nj.gov/labor/ea/employer-services/rate-info/ | Worker row "U.I. 0.003825" (both years) |
| WF/SWF worker rate | 0.0425% (0.000425) | 0.0425% (0.000425) | same | Worker row "W.F./S.W.F. 0.000425" (both years) |
| UI + WF/SWF taxable wage base | $43,300 | $44,800 | same; https://www.nj.gov/labor/lwdhome/press/2025/20251229_newbenefitrates2026.shtml | Press release: the UI taxable wage base "increases to $44,800 in 2026 from $43,300 in 2025." |
| UI annual max (computed) | $165.62 | $171.36 | computed | 43,300 x 0.003825 = 165.6225; 44,800 x 0.003825 = 171.36 |
| WF/SWF annual max (computed) | $18.40 | $19.04 | computed | 43,300 x 0.000425 = 18.4025; 44,800 x 0.000425 = 19.04 |
| UI/WF/SWF combined annual max (official) | $184.02 | $190.40 | 2025: https://www.nj.gov/treasury/taxation/pdf/help/2025-update-handout.pdf ; 2026: https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf and https://www.nj.gov/treasury/taxation/pdf/current/2450.pdf | 2025: "For 2025, the maximum employee unemployment insurance/workforce development partnership fund/supplemental workforce fund contribution was $184.02." 2026 NJ-1040 instructions: "UI/WF/SWF – $190.40" |
| TDI (DI) worker rate | 0.23% (0.0023) | 0.19% (0.0019) | https://www.nj.gov/labor/ea/employer-services/rate-info/ | Worker row "D.I. 0.0023" (2025), "D.I. 0.0019" (2026) |
| FLI worker rate | 0.33% (0.0033) | 0.23% (0.0023) | same | Worker row "F.L.I. 0.0033" (2025), "F.L.I. 0.0023" (2026) |
| TDI + FLI worker taxable wage base | $165,400 | $171,100 | same; https://www.nj.gov/labor/lwdhome/press/2025/20251229_newbenefitrates2026.shtml | Press release: TDI/FLI (workers only) wage base "increases to $171,100 in 2026 from $165,400 in 2025." |
| TDI annual max | $380.42 | $325.09 | 2025 handout; 2026 NJ-1040 instructions | 2025: "The maximum employee disability insurance contribution was $380.42." 2026: "DI – $325.09" |
| FLI annual max | $545.82 | $393.53 | same | 2025: "The maximum employee family leave insurance contribution was $545.82." 2026: "FLI – $393.53" |
| Total NJ employee max | $1,110.26 | $909.02 | computed from the three official maxima | 184.02 + 380.42 + 545.82; 190.40 + 325.09 + 393.53 |

Note from the 2025 handout: "The rate for NJ disability insurance contributions was reinstated in 2025 after being 0 for Tax Years 2023 & 2024."

## 4. New York employee contributions (employee working in NY)

| Item | 2025 value | 2026 value | Source URL | Verbatim quote |
|---|---|---|---|---|
| DBL employee rate | 0.5% of wages | 0.5% of wages | https://www.wcb.ny.gov/content/main/DisabilityBenefits/employee-disability-benefits.jsp | "calculated at the rate of one half of one percent of your wages" |
| DBL weekly cap | $0.60/week | $0.60/week | same | "no more than 60 cents a week." |
| DBL annual max (computed) | $31.20 | $31.20 | computed, 0.60 x 52 | n/a (cap reached once weekly wages reach $120) |
| DBL max weekly benefit (context) | $170 | $170 | same | "currently $170 per week" |
| PFL employee rate | 0.388% | 0.432% | 2025: https://paidfamilyleave.ny.gov/2025 ; 2026: https://paidfamilyleave.ny.gov/2026 | 2025: "employees will contribute 0.388% of their gross wages per pay period." 2026: "employees will contribute 0.432 % of their gross wages per pay period." |
| NY State Average Weekly Wage (NYSAWW) | $1,757.19 | $1,833.63 | same | 2025: "$1,757.19"; 2026: "the NYSAWW of $1,833.63 (about $95,300 a year) or more" |
| PFL annualized wage cap (computed) | $91,373.88 | $95,348.76 | computed, NYSAWW x 52 | ties to the official annual max below |
| PFL annual max | $354.53 | $411.91 | same | 2025: "$354.53"; 2026: "with a maximum annual contribution of $411.91." |
| NY total employee max | $385.73 | $443.11 | computed | 31.20 + 354.53; 31.20 + 411.91 |

NY disability law changes 2026 or later: none enacted that I could find. Bill S172B (https://www.nysenate.gov/legislation/bills/2025/S172B) would raise the employee DBL contribution cap to $2.20/week starting 2027 and to a formula from 2030, and raise benefits from 2027. Status on the fetched page: passed Senate June 4, 2026, "In Assembly Committee". Not law. The WCB page still states the 60-cent cap and $170 max benefit. Treat as a watch item for 2027.

## 5. Which state's contributions apply (work location, not residence)

| Item | 2025 | 2026 | Source URL | Verbatim quote |
|---|---|---|---|---|
| NY PFL follows work location | Same | Same | https://paidfamilyleave.ny.gov/out-state-employers | "it does not matter where the employer is headquartered or where the employee lives." / "Paid Family Leave is a benefit for people who work in New York State." / covers employers with "one or more employees in employment in New York State for 30 or more days in a calendar year" |
| Occasional NY work does not trigger NY | Same | Same | same | an employee who usually works outside NY but sometimes comes in "is likely not considered a New York State employee." |
| NJ coverage test order (UI, and the DI/FLI/WF built on it) | Same | Same | https://www.nj.gov/labor/ea/help/employer_handbook/taxes_wages.shtml?open=liability_contributions | "Service is reportable to the state in which it is localized." If localized in one state "it is unnecessary to apply any other test." Residence is the last test: "If coverage cannot be determined by any of the above tests, it is necessary to apply the test of residence." |

Conclusion: NJ resident working in NY for a NY employer, all services in NY: NY DBL + NY PFL; no NJ UI/WF/SWF/TDI/FLI (services localized in NY, residence test never reached). Spouse working in NJ: NJ UI/WF/SWF/TDI/FLI; no NY. Mixed-location workers (hybrid, part of the week at home in NJ) are the hard case, see Ambiguities.

## 6. NJ credit for excess UI/WF/SWF, DI, FLI (Form NJ-2450)

- Only with two or more employers. 2026 NJ-1040 instructions (https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf): "If you had two or more employers and you contributed more than the maximum amount ... you may be able to take credit for the excess withheld." Credits go on 2026 NJ-1040 lines 59 (UI/WF/SWF), 60 (DI), 61 (FLI) from NJ-2450 lines 4-6.
- Single employer over-withheld: "If you had only one employer, you must contact that employer for the refund of any amount that was overwithheld. Do not complete Form NJ-2450."
- Per spouse: https://www.nj.gov/treasury/taxation/njit16.shtml says "you must complete separate forms for each of you."
- W-2 must show the employer NJ ID: "Your claim will be denied if your W-2s do not include this information."
- 2026 form text (https://www.nj.gov/treasury/taxation/pdf/current/2450.pdf): "I hereby apply for a credit for worker contributions deducted in excess of $190.40 for NJ UI/WF/SWF and/or in excess of $325.09 for NJ Disability Insurance and/or in excess of $393.53 for NJ Family Leave Insurance".
- NY has no equivalent in scope here: the DBL cap is per employer week; WCB guidance (search summary only) says multiple employers may be asked to prorate. PFL over-contribution across two NY employers: not researched, see UNVERIFIED.

## 7. Federal deductibility of these employee contributions

| Item | 2025 | 2026 | Source URL | Verbatim quote |
|---|---|---|---|---|
| NJ/NY disability (TDI, DBL) | Deductible as state income tax on Schedule A line 5a (itemizers only) | Same rule (2026 Schedule A instructions not fetched) | https://www.irs.gov/instructions/i1040sca (2025) | "Mandatory contributions you made to the California, New Jersey, or New York Nonoccupational Disability Benefit Fund;" |
| NJ UI (and WF/SWF as part of UI) | Deductible, line 5a | Same | same | "Mandatory contributions to the Alaska, California, New Jersey, or Pennsylvania state unemployment fund." |
| Family leave (NJ FLI, NY PFL) | Deductible, line 5a | Same | same; https://www.irs.gov/irb/2025-07_IRB (Rev. Rul. 2025-4) | Sch. A: "Mandatory contributions to state family leave programs, such as the New Jersey Family Leave Insurance (FLI) program". Rev. Rul. 2025-4: employee contributions are "employee payments of State income tax" and the employee "may deduct these amounts under § 164(a)(3)"; "effective for payments made on or after January 1, 2025." |
| SALT cap (MFJ) | $40,000, reduced when MAGI over $500,000, floor $10,000 | UNVERIFIED (see below) | https://www.irs.gov/instructions/i1040sca | limit "has increased to $40,000 ($20,000 if married filing separately)"; applies when line 11b "is more than $500,000"; "will not be reduced below $10,000" |
| NY PFL withheld after tax, reported W-2 box 14 | Yes | Yes | https://www.tax.ny.gov/pit/file/paid_family_leave.htm | premiums come "from your after-tax wages"; reported "as state disability insurance taxes withheld." |

Federal FICA (SS, Medicare, Additional Medicare) employee share is not deductible; I did not fetch a source stating that explicitly (UNVERIFIED as a citation, standard rule).

## 8. Local payroll-type taxes

| Item | 2025 | 2026 | Source URL | Verbatim quote |
|---|---|---|---|---|
| MCTMT (NY metro commuter district) | Employer / self-employed only; cannot be withheld from employee | Same | https://www.tax.ny.gov/bus/mctmt/ ; https://www.tax.ny.gov/forms/current-forms/mta/mta305i.htm (rev. 1/26) | "imposed on certain employers and self-employed individuals"; "An employer may not deduct any amount of MCTMT from the wages or compensation of an employee." |
| Jersey City payroll tax | Employer, 1% of gross payroll; no employee withholding | Same | https://www.jerseycitynj.gov/cityhall/finance/taxes/payrolltaxfaq | "all employers located within Jersey City are subject to a 1% tax on their gross payroll." / "No Employer shall deduct or withhold any amount from the remuneration payable to an Employee..." |
| Newark payroll tax | Employer tax (enabling law); withholding ban not verified | Same | https://pub.njleg.gov/Bills/2016/A4000/3723_I1.HTM (enabling bill text, general municipal) | a municipality may "impose and collect an employer payroll tax for general municipal purposes" at "a rate of up to 1% of the employer's payroll." |
| NYC | No employee payroll tax found in scope; NYC income tax applies only to NYC residents (out of scope here, income tax) | n/a | not researched | n/a |

Calculator: zero employee-side local payroll lines.

---

## UNVERIFIED

1. ssa.gov primary pages (cbb.html, COLA fact sheets, FAQ KA-02387) returned HTTP 403 to the fetch tool every time; www-origin.ssa.gov timed out. The SS wage bases are instead confirmed from IRS Pub 15 (2025 PDF and 2026 HTML) and Topic 751, which are primary IRS sources.
2. 2026 Form 8959 and 2026 Form 8959 instructions were not fetched (the fetched form and instructions are 2025). The 2026 thresholds rely on Topic 560 (current page, no year label) and Pub 15 (2026) for the $200,000 withholding rule. Thresholds are statutory and unchanged, but no fetched page said "not indexed" verbatim.
3. 2026 SALT cap amount and phase-down threshold (2026 Schedule A instructions not fetched). Do not hard-code a 2026 figure until read from the 2026 instructions.
4. Newark payroll tax: the Newark ordinance (ecode360) returned 403 and newarknj.gov failed (403 / TLS error). The ban on withholding it from employees is not confirmed from a fetched source. The fetched NJ bill is general municipal enabling text, not Newark's ordinance.
5. NY DBL being optional for the employer to collect ("allowed, but not required") came only from a search summary of WCB material, not a fetched page.
6. NY PFL across two NY employers in one year (combined over the annual max): no fetched source on refund or credit.
7. The NJ rate page quotes are the fetch tool's tabular restatement of the page, not raw HTML; all four 2025 and 2026 maxima tie out exactly to the Treasury figures, which cross-checks them.
8. Non-deductibility of employee FICA: standard rule, not cited from a fetched page.

## AMBIGUITIES / DECISIONS THE CALCULATOR AUTHOR MUST MAKE

1. Wage definitions differ by line. SS and Medicare use W-2 boxes 3 and 5 (pre-tax 401(k) included, Section 125 excluded). NJ UI/TDI/FLI and NY PFL have their own wage definitions (NY PFL says "gross wages"). Decide whether the calculator takes one gross number or separate box 1/3/5/state-wage inputs. Recommended: separate inputs with gross as the default.
2. Hybrid workers (NJ resident, NY employer, works some days from home in NJ): NJ's localization / base-of-operations tests can put coverage in either state; NY PFL says occasional NY work is "likely not" NY employment. The calculator cannot decide this; take an explicit "state of payroll contributions" input per job.
3. NJ private plans: NJ allows employer private TDI/FLI plans with different employee costs; NY DBL/PFL are often insured with employer-paid premiums above the employee share. Model the state-plan maximum as the default and allow override.
4. NY DBL weeks: annual max $31.20 assumes 52 weekly-cap periods. Biweekly or semimonthly payroll or a 53-week year shifts the amount by cents to about $31.80. Recommended: 0.60 x 52 unless pay frequency is supplied.
5. Rounding: employers compute per pay period and round per paycheck; the official annual maxima above are rate x base rounded to cents. Use annual formulas, round to cents at the end.
6. Additional Medicare Tax: report both "withheld" (per employer, $200k) and "true liability" (joint, $250k) and the balance due on the 1040. If the couple ever files separately, the threshold is $125,000 each.
7. Multiple employers: SS excess (federal credit) and NJ excess (NJ-2450 credit) are computed per spouse; need a per-job input list, not one wage per spouse.
8. Mid-year job moves between NY and NJ: each state's base applies to wages paid under that state's coverage by that employer; NJ maxima are per employer (credit only through NJ-2450 across employers).
9. 2027: watch NY S172B (DBL contribution cap to $2.20/week) and NJ 2027 rates already on the NJ rate page (not researched).

## TEST CASES

Assumptions for all cases: W-2 gross = SS wages = Medicare wages = state wages (no pre-tax deductions), one employer per job, state plans (no private plans), 52 weeks, MFJ. Amounts annual.

### Case A, tax year 2026: Spouse 1 works in NY, $250,000. Spouse 2 works in NJ, $80,000.

| Line | Spouse 1 (NY) | Spouse 2 (NJ) |
|---|---|---|
| Social Security 6.2% | min(250,000, 184,500) x 6.2% = 11,439.00 | 80,000 x 6.2% = 4,960.00 |
| Medicare 1.45% | 250,000 x 1.45% = 3,625.00 | 80,000 x 1.45% = 1,160.00 |
| Additional Medicare withheld | (250,000 - 200,000) x 0.9% = 450.00 | 0.00 |
| NY DBL | 0.60 x 52 = 31.20 | n/a |
| NY PFL 0.432% | capped: 411.91 | n/a |
| NJ UI 0.3825% | n/a | 44,800 x 0.003825 = 171.36 |
| NJ WF/SWF 0.0425% | n/a | 44,800 x 0.000425 = 19.04 |
| NJ TDI 0.19% | n/a | 80,000 x 0.0019 = 152.00 |
| NJ FLI 0.23% | n/a | 80,000 x 0.0023 = 184.00 |
| Total withheld | 15,957.11 | 6,646.40 |

Additional Medicare true liability (Form 8959): (250,000 + 80,000 - 250,000) x 0.9% = 720.00. Withheld 450.00. Balance owed on Form 1040: 270.00.
Household total payroll tax liability: 15,957.11 + 6,646.40 + 270.00 = 22,873.51.

### Case B, tax year 2025: same couple and wages.

| Line | Spouse 1 (NY) | Spouse 2 (NJ) |
|---|---|---|
| Social Security 6.2% | min(250,000, 176,100) x 6.2% = 10,918.20 | 4,960.00 |
| Medicare 1.45% | 3,625.00 | 1,160.00 |
| Additional Medicare withheld | 450.00 | 0.00 |
| NY DBL | 31.20 | n/a |
| NY PFL 0.388% | capped: 354.53 | n/a |
| NJ UI | n/a | 43,300 x 0.003825 = 165.62 |
| NJ WF/SWF | n/a | 43,300 x 0.000425 = 18.40 |
| NJ TDI 0.23% | n/a | 80,000 x 0.0023 = 184.00 |
| NJ FLI 0.33% | n/a | 80,000 x 0.0033 = 264.00 |
| Total withheld | 15,378.93 | 6,752.02 |

Additional Medicare liability 720.00, withheld 450.00, owed 270.00. Household total: 15,378.93 + 6,752.02 + 270.00 = 22,400.95.

### Case C, tax year 2026: both work in NY, $180,000 each.

| Line | Each spouse | Couple |
|---|---|---|
| Social Security | 180,000 x 6.2% = 11,160.00 (under 184,500) | 22,320.00 |
| Medicare | 180,000 x 1.45% = 2,610.00 | 5,220.00 |
| Additional Medicare withheld | 0.00 (under 200,000 each) | 0.00 |
| NY DBL | 31.20 | 62.40 |
| NY PFL | capped: 411.91 | 823.82 |
| Total withheld | 14,213.11 | 28,426.22 |

Additional Medicare liability: (360,000 - 250,000) x 0.9% = 990.00, none withheld, all 990.00 owed with the 1040 (underpayment-penalty planning item). Household total: 29,416.22.

### Case D, tax year 2026: one spouse, two NJ employers, $100,000 each (other spouse ignored).

| Line | Employer 1 | Employer 2 | Withheld | True max | Excess, credited where |
|---|---|---|---|---|---|
| Social Security | 6,200.00 | 6,200.00 | 12,400.00 | 11,439.00 | 961.00, Form 1040 credit |
| Medicare | 1,450.00 | 1,450.00 | 2,900.00 | no cap | 0 |
| Additional Medicare withheld | 0 | 0 | 0 | depends on joint wages | n/a |
| NJ UI + WF/SWF | 190.40 | 190.40 | 380.80 | 190.40 | 190.40, NJ-1040 line 59 via NJ-2450 |
| NJ TDI | 190.00 | 190.00 | 380.00 | 325.09 | 54.91, NJ-1040 line 60 |
| NJ FLI | 230.00 | 230.00 | 460.00 | 393.53 | 66.47, NJ-1040 line 61 |
