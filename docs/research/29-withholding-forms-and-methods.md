# 29. Withholding forms and employer withholding methods (federal, New York State, New York City, Yonkers, New Jersey), tax years 2025 and 2026

Prepared 2026-12-12 for the "W-4 helper" idea (design options in `research/30`). Every document below was fetched fresh on 2026-12-12 and read from its text (pypdf 7.3.1 in `tests/oracles/.venv`). Quotes are verbatim; a quote split across a page break is joined. No number here comes from memory, a blog or a calculator. Machine-readable transcriptions of the tables this file relies on are in `tests/oracle-data/withholding-fed-15t-2025.json`, `withholding-fed-15t-2026.json`, `withholding-ny-2025-2026.json` and `withholding-nj-2025-2026.json` (each names its source URL and page).

## Answer in brief

- **Federal.** The employer turns a 2020-or-later Form W-4 into withholding with Publication 15-T Worksheet 1A: annualize the period's wages, add Step 4(a), subtract Step 4(b) and a fixed 12,900 (joint) or 8,600 (other) unless the Step 2 box is checked, look up the annual table for the Step 1(c) status (a second set of tables when the Step 2 box is checked), divide by pay periods, subtract Step 3 divided by pay periods (not below zero), add Step 4(c). Same structure and the same 12,900 / 8,600 in 2025 and 2026; the tables differ by year. A bonus paid separately may be withheld at a flat 22% (37% above 1 million).
- **Mid-year, the IRS's own method** is Publication 505 Worksheet 1-5: projected tax minus (withheld to date + per-payday withholding times paydays left), divided by paydays left, goes on Step 4(c) (more) or, times all paydays in the year, on Step 3 (less). The Tax Withholding Estimator works the same way (its FAQ, quoted). A new W-4 takes effect "no later than the start of the first payroll period ending on or after the 30th day".
- **Penalty safe harbours.** Federal: 90% of this year's tax or 100% of last year's (110% above 150,000 AGI), no penalty under 1,000; withholding counts as paid evenly over the four due dates. New York: 90% / 100% / 110%, no penalty under 300 per tax; withholding counts as equal installments. New Jersey: 80% of this year or 100% of last year, nothing under 400; withholding counts as paid evenly.
- **New York.** Form IT-2104 has allowances (line 1 state and Yonkers, line 2 city) and dollar amounts per pay period (line 3 state, line 4 city, line 5 Yonkers), the latter "under special agreement with your employer". Employers use NYS-50-T-NYS / -NYC / -Y (exact calculation method with an annual schedule). Yonkers resident withholding is 16.75% of the state amount; Yonkers nonresident withholding is 0.50% after an exclusion. A nonresident working all days in New York is withheld on all wages (IT-2104.1 allocates otherwise).
- **New Jersey.** Form NJ-W4: status (Rate A for single and separate, Rate B otherwise), line 3 wage-chart letter A to E, line 4 allowances (1,000 each a year), line 5 extra per pay. Employers use the percentage tables in force since October 1, 2020. **Form NJ-165 is not about New York**: it is only for Pennsylvania residents and military spouses. The rule for a New Jersey resident working in New York is in NJ-WT: the employer need not withhold New Jersey tax when the person works totally outside New Jersey and the other state's withholding equals or exceeds New Jersey's.
- **2026 documents.** Every withholding document for 2026 exists (W-4 2026, Pub 15-T 2026, Pub 15 2026, Pub 505 2026, IT-2104 and IT-2104-I 2026, NYS-50-T 2026 editions, NJ-W4, NJ tables, NJ-1040-ES 2026). Not yet published: the 2026 Form 2210 instructions, the 2026 IT-2105.9 instructions and the 2026 NJ-2210 (all are filed with the 2026 return); the 2025 editions are quoted instead. The 2027 Pub 15-T, the 2027 NYS-50-T-NYS web edition and the 2027 NJ-1040-ES are already posted.
- **Outside checks.** No installed outside tool computes employer withholding by the official methods (PolicyEngine-US 2.201.4 uses return tax schedules as a stand-in, quoted below). The official worked examples in Pub 15, Pub 505, NYS-50-T and the NJ-W4 rate tables are the available checks. `python-taxes` 0.7.0 implements Pub 15-T for 2023 to 2025 by its own description, not 2026, and was not run.

## Sources (fetched 2026-12-12)

| Id | Document | URL | Edition seen |
|---|---|---|---|
| W1 | Form W-4 (2026) | https://www.irs.gov/pub/irs-pdf/fw4.pdf (identical bytes at https://www.irs.gov/pub/irs-prior/fw4--2026.pdf) | "Form W-4 (2026) Created 12/8/25", 5 pages |
| W2 | Form W-4 (2025) | https://www.irs.gov/pub/irs-prior/fw4--2025.pdf | 2025, 4 pages |
| W3 | Publication 15-T (2026) | https://www.irs.gov/pub/irs-prior/p15t--2026.pdf | "For use in 2026", "Dec 3, 2025" |
| W4 | Publication 15-T (2025) | https://www.irs.gov/pub/irs-prior/p15t--2025.pdf | "For use in 2025", proof "9-Dec-2024" |
| W5 | Publication 15 (2026) | https://www.irs.gov/pub/irs-pdf/p15.pdf (identical at irs-prior/p15--2026.pdf) | "For use in 2026" |
| W6 | Publication 15 (2025) | https://www.irs.gov/pub/irs-prior/p15--2025.pdf | "For use in 2025" |
| W7 | Publication 505 (2026) | https://www.irs.gov/pub/irs-pdf/p505.pdf (identical at irs-prior/p505--2026.pdf) | "For use in 2026", proof 31-Mar-2026 |
| W8 | Publication 505 (2025) | https://www.irs.gov/pub/irs-prior/p505--2025.pdf | "For use in 2025", proof 12-Mar-2025 |
| W9 | Instructions for Form 2210 (2025) | https://www.irs.gov/pub/irs-pdf/i2210.pdf | 2025, "Feb 17, 2026" (2026 edition not yet published) |
| W10 | IRS Tax Withholding Estimator page | https://www.irs.gov/individuals/tax-withholding-estimator | read 2026-12-12 |
| W11 | IRS Tax Withholding Estimator FAQs | https://www.irs.gov/individuals/tax-withholding-estimator-faqs | read 2026-12-12 |
| W12 | IRS "How to update withholding to account for tax law changes for 2025" | https://www.irs.gov/forms-pubs/how-to-update-withholding-to-account-for-tax-law-changes-for-2025 | dated 10-SEPT-2025 on the About Form W-4 page |
| W13 | IRS news "Tax Withholding Estimator now reflects changes under the Working Families Tax Cuts" | https://www.irs.gov/newsroom/tax-withholding-estimator-now-reflects-changes-under-working-families-tax-cuts | March 18, 2026 |
| W14 | Form 1040-ES (2026) | https://www.irs.gov/pub/irs-pdf/f1040es.pdf | 2026 |
| N1 | Form IT-2104 (2026) | https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf | links "it2104i-2026" |
| N2 | IT-2104-I (2026) | https://www.tax.ny.gov/pdf/2026/inc/it2104i_2026.pdf (identical to current_forms/it/it2104i.pdf) | "IT-2104-I (2026)", 10 pages |
| N3 | Form IT-2104 (2025) and IT-2104-I (2025) | https://www.tax.ny.gov/pdf/2025/inc/it2104_2025_fill_in.pdf, https://www.tax.ny.gov/pdf/2025/inc/it2104i_2025.pdf | 2025 |
| N4 | IT-2104.1 | https://www.tax.ny.gov/pdf/current_forms/it/it2104_1_fill_in.pdf | (12/24) |
| N5 | NYS-50-T-NYS (1/26) | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf | "Effective January 1, 2026 – December 31, 2026" |
| N6 | NYS-50-T-NYC (1/26) | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nyc.pdf | same |
| N7 | NYS-50-T-Y (1/26) | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_y.pdf | same |
| N8 | NYS-50-T-NYS in force in 2025 (archived) | http://web.archive.org/web/20250612092540/https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf | "Effective January 1, 2022" |
| N9 | NYS-50-T-NYC in force in 2025 (archived) | http://web.archive.org/web/20250612092542/https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nyc.pdf | "(1/18) Effective January 1, 2018" |
| N10 | NYS-50-T-Y in force in 2025 (archived) | http://web.archive.org/web/20250612092549/https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_y.pdf | "Effective January 1, 2022" |
| N11 | NYS-50 Employer's Guide (web edition) | https://www.tax.ny.gov/forms/publications/wt/nys50.htm | "2025 Form NYS-50" |
| N12 | IT-2105.9-I (2025) | https://www.tax.ny.gov/pdf/2025/inc/it2105_9i_2025.pdf (current_forms copy identical; 2026 edition not yet published) | 2025 |
| N13 | IT-2105-I (2026) | https://www.tax.ny.gov/pdf/2026/inc/it2105i_2026.pdf | 2026 |
| J1 | Form NJ-W4 | https://www.nj.gov/treasury/taxation/pdf/current/njw4.pdf (the archived copy of 2025-05-26 is byte-identical) | (1-21) |
| J2 | NJ-WT New Jersey Income Tax Withholding Instructions | https://www.nj.gov/treasury/taxation/pdf/current/njwt.pdf | "September 2025" |
| J3 | NJ Tables for Percentage Method of Withholding | https://www.nj.gov/treasury/taxation/pdf/withholdingtables.pdf (linked from J2 page 24) | "Applicable to Wages, Salaries, and Commissions Paid on and after October 1, 2020" |
| J4 | Form NJ-165 | https://www.nj.gov/treasury/taxation/pdf/current/nj165.pdf | (9-19) |
| J5 | NJ-2210 (2025) with instructions | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/2210.pdf | 2025 (2026 edition not yet published) |
| J6 | NJ-1040-ES (2026), archived | http://web.archive.org/web/20260411000809/https://www.nj.gov/treasury/taxation/pdf/current/1040es.pdf | 2026 (the live URL now serves 2027) |
| J7 | NJ-WT edition in force before September 2025 (archived) | http://web.archive.org/web/20250526023423/https://www.nj.gov/treasury/taxation/pdf/current/njwt.pdf | revision history ends February 2024 |

Also read: https://www.irs.gov/forms-pubs/about-form-w-4, https://www.irs.gov/forms-pubs/about-publication-15-t ("Recent developments: None at this time"), https://www.irs.gov/pub/irs-pdf/p15t.pdf (now the 2027 edition: "For use in 2027", proof "8-Dec-2026"), https://www.tax.ny.gov/forms/publications/wt/nys50-t-nys.htm (now "Effective January 1, 2027 – December 31, 2027 NYS-50-T-NYS (1/27)"), https://www.nj.gov/treasury/taxation/pdf/current/1040es.pdf (now 2027).

## 1. Federal Form W-4 and how the employer uses it

### 1a. Form W-4 (2026), every step (W1)

- Step 1(c), page 1: three boxes, "Single or Married filing separately", "Married filing jointly or Qualifying surviving spouse", "Head of household (Check only if you're unmarried and pay more than half the costs of keeping up a home for yourself and a qualifying individual.)". Page 2: "Step 1(c). Check your anticipated filing status. This will determine the standard deduction and tax rates used to compute your withholding."
- Page 1 tip: "Consider using the estimator at www.irs.gov/W4App to determine the most accurate withholding for the rest of the year if you: are completing this form after the beginning of the year; expect to work only part of the year; or have changes during the year in your marital status, number of jobs for you (and/or your spouse if married filing jointly), dependents, other income (not from jobs), deductions, or credits. Have your most recent pay stub(s) from this year available when using the estimator."
- Step 2, page 1: "Complete this step if you (1) hold more than one job at a time, or (2) are married filing jointly and your spouse also works. The correct amount of withholding depends on income earned from all of these jobs. Do only one of the following. (a) Use the estimator at www.irs.gov/W4App for the most accurate withholding for this step (and Steps 3–4). If you or your spouse have self-employment income, use this option; or (b) Use the Multiple Jobs Worksheet on page 3 and enter the result in Step 4(c) below; or (c) If there are only two jobs total, you may check this box. Do the same on Form W-4 for the other job. This option is generally more accurate than Step 2(b) if pay at the lower paying job is more than half of the pay at the higher paying job. Otherwise, Step 2(b) is more accurate" and "Complete Steps 3–4(b) on Form W-4 for only ONE of these jobs. Leave those steps blank for the other jobs. (Your withholding will be most accurate if you complete Steps 3–4(b) on the Form W-4 for the highest paying job.)"
- Step 2, page 2: "If the box is checked, the standard deduction and tax brackets will be cut in half for each job to calculate withholding. This option is accurate for jobs with similar pay; otherwise, more tax than necessary may be withheld, and this extra amount of tax withheld will be larger the greater the difference in pay is between the two jobs."
- Step 3, page 1: "If your total income will be $200,000 or less ($400,000 or less if married filing jointly): (a) Multiply the number of qualifying children under age 17 by $2,200 ... (b) Multiply the number of other dependents by $500 ... Add the amounts from Steps 3(a) and 3(b), plus the amount for other credits." Page 2: "You can also include other tax credits for which you are eligible in this step ... Including these credits will increase your paycheck and reduce the amount of any refund".
- Step 4(a), page 1: "Other income (not from jobs). If you want tax withheld for other income you expect this year that won't have withholding, enter the amount of other income here. This may include interest, dividends, and retirement income".
- Step 4(b), page 1: "Deductions. Use the Deductions Worksheet on page 4 to determine the amount of deductions you may claim, which will reduce your withholding. (If you skip this line, your withholding will be based on the standard deduction.)" Page 2: "This includes both itemized deductions and other deductions such as for qualified tips, overtime compensation, and passenger vehicle loan interest; student loan interest; IRAs; and seniors."
- Step 4(c), page 1: "Extra withholding. Enter any additional tax you want withheld each pay period". Page 2: "Enter in this step any additional tax you want withheld from your pay each pay period, including any amounts from the Multiple Jobs Worksheet, line 4."
- Exempt, page 1 (a checkbox new in 2026): "I claim exemption from withholding for 2026, and I certify that I meet both of the conditions for exemption for 2026." Page 2: "you had no federal income tax liability in 2025 and you expect to have no federal income tax liability in 2026 ... You will need to submit a new Form W-4 by February 16, 2027." W3 page 1 (What's New): "The 2026 Form W-4 was also updated to add a new checkbox below Step 4(c) for an employee to claim exemption from federal income tax withholding. Previously, the employee wrote "Exempt" below Step 4(c)."
- Privacy, page 2: "if you have concerns with providing the information asked for in Step 4(a), you may enter an additional amount you want withheld per pay period in Step 4(c) as an alternative."
- Multiple Jobs Worksheet, page 3: line 1 "Two jobs ... find the amount from the appropriate table on page 5. Using the "Higher Paying Job" row and the "Lower Paying Job" column"; lines 2a to 2c for three jobs; "3 Enter the number of pay periods per year for the highest paying job. For example, if that job pays weekly, enter 52; if it pays every other week, enter 26; if it pays monthly, enter 12, etc."; "4 Divide the annual amount on line 1 or line 2c by the number of pay periods on line 3. Enter this amount here and in Step 4(c) of Form W-4 for the highest paying job". Note on page 3: "If more than one job has annual wages of more than $120,000 or there are more than three jobs, see Pub. 505 for additional tables". The page 5 tables (three statuses, higher job rows to "$525,000 and over" joint and "$450,000 and over" single and head of household, lower job columns to "$110,000 - 120,000") were read but are not transcribed here: the helper designs in `research/30` do not use them.
- Deductions Worksheet (2026), page 4, the lines added by Public Law 119-21: "1 Deductions for qualified tips, overtime compensation, and passenger vehicle loan interest" (1a tips "up to $25,000", 1b overtime "up to $12,500 ($25,000 if married filing jointly)", 1c car loan interest "up to $10,000", each with income limits), "3 Seniors age 65 or older ... a Enter $6,000 if you are age 65 or older", "6b State and local taxes. If your total income is less than $505,000 ($252,500 if married filing separately), enter state and local taxes paid up to $40,400 ($20,200 if married filing separately)", "6d Gifts to charities. Enter contributions in excess of 0.5% (0.005) of your total income", "8 Limitation on itemized deductions ... 9 Enter: $768,700 if you're married filing jointly ... $640,600 if you're single or head of household ... $384,350 if you're married filing separately ... 10 ... multiply line 7 by 94% (0.94)", "11 Standard deduction. Enter: $32,200 if you're married filing jointly ... $24,150 if you're head of household ... $16,100 if you're single or married filing separately", "12 Cash gifts to charities. If you take the standard deduction, enter cash contributions up to $1,000 ($2,000 if married filing jointly)", "15 Add lines 2, 4, 5, and 14. Enter the result here and in Step 4(b) of Form W-4".

### 1b. Form W-4 (2025) differences (W2)

Same steps. Step 3: "Multiply the number of qualifying children under age 17 by $2,000". Deductions Worksheet (page 3) has five lines only: "1 Enter an estimate of your 2025 itemized deductions ... state and local taxes (up to $10,000)", "2 Enter: $30,000 if you're married filing jointly ... $22,500 if you're head of household ... $15,000 if you're single or married filing separately", "3 ... subtract line 2 from line 1", "4 ... student loan interest, deductible IRA contributions, and certain other adjustments", "5 Add lines 3 and 4". No exempt checkbox ("submit a new Form W-4 by February 17, 2026"). The 2025 form was printed before Public Law 119-21; the IRS did not reissue it. W12: "If you are an employee and want to account for these deductions in the income tax withheld from the remainder of your paychecks in 2025, you must submit to your employer a new 2025 Form W-4. You may account for these deductions and update your withholding: Manually by using the deductions worksheet PDF and inputting the result in Step 4(b) of the 2025 Form W-4; or Consulting a tax professional." and "you can use either the TWE or the worksheet, but not both".

### 1c. Publication 15-T: Worksheet 1A, percentage method for automated payroll (W3 page 10, tables page 12; W4 page 9, tables page 11)

Worksheet 1A (2026, page 10), verbatim lines:

- "Table 3 Semiannually Quarterly Monthly Semimonthly Biweekly Weekly Daily / 2 4 12 24 26 52 260"
- "1a Enter the employee's total taxable wages this payroll period"; "1b Enter the number of pay periods you have per year (see Table 3)"; "1c Multiply the amount on line 1a by the number on line 1b"
- "If the employee HAS submitted a Form W-4 for 2020 or later, figure the Adjusted Annual Wage Amount as follows. 1d Enter the amount from Step 4(a) of the employee's Form W-4; 1e Add lines 1c and 1d; 1f Enter the amount from Step 4(b) of the employee's Form W-4; 1g If the box in Step 2 of Form W-4 is checked, enter -0-. If the box is not checked, enter $12,900 if the taxpayer is married filing jointly or $8,600 otherwise; 1h Add lines 1f and 1g; 1i Subtract line 1h from line 1e. If zero or less, enter -0-. This is the Adjusted Annual Wage Amount"
- (Pre-2020 W-4: "1k Multiply line 1j by $4,300")
- "2b Find the row in the appropriate Annual Percentage Method table in which the amount on line 2a is at least the amount in column A but less than the amount in column B, then enter here the amount from column A of that row; 2c Enter the amount from column C of that row; 2d Enter the percentage from column D of that row; 2e Subtract line 2b from line 2a; 2f Multiply the amount on line 2e by the percentage on line 2d; 2g Add lines 2c and 2f; 2h Divide the amount on line 2g by the number of pay periods on line 1b. This is the Tentative Withholding Amount"
- "3a If the employee's Form W-4 is from 2020 or later, enter the amount from Step 3 of that form; 3b Divide the amount on line 3a by the number of pay periods on line 1b; 3c Subtract line 3b from line 2h. If zero or less, enter -0-"
- "4a Enter the additional amount to withhold from the employee's Form W-4 (Step 4(c) of the 2020 or later form ...); 4b Add lines 3c and 4a. This is the amount to withhold from the employee's wages this pay period"

The 2025 Worksheet 1A (W4 page 9) has the same lines and the same amounts: "enter $12,900 if the taxpayer is married filing jointly or $8,600 otherwise" (line 1g), "Multiply line 1j by $4,300" (1k).

How each W-4 line enters (from the worksheet above): 1(c) picks the table (joint, single or separate, head of household); the Step 2 box picks the checkbox table and sets line 1g to 0; Step 3 is an annual amount divided by pay periods and subtracted, floored at 0 (line 3c); Step 4(a) is added to annualized wages (1d); Step 4(b) is subtracted (1f); Step 4(c) is added per period after the floor (4a). Step 2(b) has no line of its own: its result goes on Step 4(c) (W1).

Annual tables, STANDARD schedules (used when the Step 2 box is not checked), 2026 (W3 page 12), columns A (at least), B (less than), C (tentative amount), D (percentage), E (of the excess over):

| Status | Rows |
|---|---|
| Joint | "$0 $19,300 $0.00 0%"; "$19,300 $44,100 $0.00 10% $19,300"; "$44,100 $120,100 $2,480.00 12% $44,100"; "$120,100 $230,700 $11,600.00 22% $120,100"; "$230,700 $422,850 $35,932.00 24% $230,700"; "$422,850 $531,750 $82,048.00 32% $422,850"; "$531,750 $788,000 $116,896.00 35% $531,750"; "$788,000 $206,583.50 37% $788,000" |
| Single or separate | "$0 $7,500 $0.00 0%"; "$7,500 $19,900 $0.00 10%"; "$19,900 $57,900 $1,240.00 12%"; "$57,900 $113,200 $5,800.00 22%"; "$113,200 $209,275 $17,966.00 24%"; "$209,275 $263,725 $41,024.00 32%"; "$263,725 $648,100 $58,448.00 35%"; "$648,100 $192,979.25 37%" |
| Head of household | "$0 $15,550"; "$15,550 $33,250 $0.00 10%"; "$33,250 $83,000 $1,770.00 12%"; "$83,000 $121,250 $7,740.00 22%"; "$121,250 $217,300 $16,155.00 24%"; "$217,300 $271,750 $39,207.00 32%"; "$271,750 $656,150 $56,631.00 35%"; "$656,150 $191,171.00 37%" |

The Step 2 checkbox schedules (2026) start at "$0 $16,100" joint, "$0 $8,050" single or separate, "$0 $12,075" head of household, with every amount about half (for example joint "$66,500 $121,800 $5,800.00 22% $66,500"). 2025 standard schedules (W4 page 11): joint starts "$0 $17,100 ... $17,100 $40,950 $0.00 10% ... $40,950 $114,050 $2,385.00 12% ... $114,050 $223,800 $11,157.00 22%"; single "$0 $6,400 ... $6,400 $18,325 ... 10% ... $18,325 $54,875 $1,192.50 12% ... $54,875 $109,750 $5,578.50 22%". All rows of both years and both schedule sets are in `tests/oracle-data/withholding-fed-15t-2025.json` and `-2026.json`.

Arithmetic note (not an official statement): the 0% band ends equal the year's standard deduction minus line 1g: 2026 joint 32,200 - 12,900 = 19,300, single 16,100 - 8,600 = 7,500; 2025 joint 30,000 - 12,900 = 17,100, single 15,000 - 8,600 = 6,400. The 2025 tables therefore use the pre-Public Law 119-21 standard deduction (15,000 / 30,000), while the 2025 return uses the later amounts; the 2025 tables were not reissued (About Publication 15-T: "Recent developments None at this time"; W12 above).

Wage bracket method (W3 section 2, Worksheet 2, page 13): the same Step 4(a), 4(b), 3 and 4(c) entries, divided per pay period ("1d Divide the amount on line 1c by the number of pay periods on line 1b", "1g Divide the amount on line 1f by the number of pay periods"), then a lookup; "These Wage Bracket Method tables cover a limited amount of annual wages (generally, less than $100,000)". The bracket tables were not transcribed.

Rounding (W3 page 9; W4 page 8 the same): "To figure the income tax to withhold, you may reduce the last digit of the wages to zero, or figure the wages to the nearest dollar. You may also round the tax for the pay period to the nearest dollar. If rounding is used, it must be used consistently. Withheld tax amounts should be rounded to the nearest whole dollar by dropping amounts under 50 cents and increasing amounts from 50 to 99 cents to the next dollar."

Alternative methods (W3 section 6, page 66): "Annualized wages ... Average estimated wages ... Cumulative wages. An employee may ask you, in writing, to withhold tax on cumulative wages. If you agree to do so, and you've paid the employee for the same kind of payroll period (weekly, biweekly, etc.) since the beginning of the year, you may figure the tax as follows. Add the wages you've paid the employee for the current calendar year to the current payroll period amount. Divide this amount by the number of payroll periods so far this year, including the current period. Figure the withholding on this amount, and multiply the withholding by the number of payroll periods so far this year, including the current period. Subtract the total tax already deducted and withheld during the calendar year from the total amount of tax calculated. The excess is the amount to withhold for the current payroll period." and the part-year method ("no more than 245 days").

### 1d. Supplemental wages (bonus) (W5 pages 23 to 25; W6 pages 22 to 23 the same)

- "Supplemental wages are wage payments to an employee that aren't regular wages. They include, but aren't limited to, bonuses, commissions, overtime pay ..."
- "If a supplemental wage payment, together with other supplemental wage payments made to the employee during the calendar year, exceeds $1 million, the excess is subject to withholding at 37% (or the highest rate of income tax for the year). Withhold using the 37% rate without regard to the employee's Form W-4."
- "Supplemental wages combined with regular wages. If you pay supplemental wages with regular wages but don't specify the amount of each, withhold federal income tax as if the total were a single payment for a regular payroll period."
- "1. If you withheld income tax from an employee's regular wages in the current or immediately preceding calendar year, you can use one of the following methods for the supplemental wages. a. Withhold a flat 22% (no other percentage allowed). b. ... add the supplemental wages to the concurrently paid regular wages and withhold federal income tax as if the total were a single payment for a regular payroll period ... Subtract the tax already withheld or to be withheld from the regular wages. Withhold the remaining tax from the supplemental wages." "2. If you didn't withhold income tax from the employee's regular wages in the current or immediately preceding calendar year, use method 1b."
- Example 3 (W5 page 24): "you elect to use the flat rate method of withholding on the bonus. You withhold 22% of $1,000, or $220".

Which method an employer uses is the employer's choice; the employee cannot pick it. So a bonus's withholding is known exactly only from the pay stub.

### 1e. When a new W-4 takes effect (W5 page 26; W6 page 25; W7 page 6)

W5: "If an employee gives you a Form W-4 that replaces an existing Form W-4, begin withholding no later than the start of the first payroll period ending on or after the 30th day from the date when you received the replacement Form W-4." "A Form W-4 that makes a change for the next calendar year won't take effect in the current calendar year." W7 page 6 says the same to employees ("When Will Your New Form W-4 Go Into Effect?").

## 2. What the IRS recommends for mid-year changes

### 2a. Publication 505 (2026), chapter 1 (W7 pages 4 to 6 and 18)

- Must furnish a new W-4 (page 4): "you are required to furnish a new Form W-4 to your employer within 10 days after the date of the change" when withholding will not cover the year's tax and, among others, "You or your spouse start another job, and you chose to use the Multiple Jobs Worksheet or the Tax Withholding Estimator", "You or your spouse expect a raise of more than $10,000 in regular wages (not a bonus) at a second or third job, and the Form W-4, Step 2(c), checkbox is not selected", "Your deductions decrease by more than $2,300".
- How to check (page 5): "1. Fill out Worksheet 1-3 to project your total federal income tax liability for 2026. 2. Fill out Worksheet 1-5 to project your total federal withholding for 2026 and compare that with your projected tax liability from Worksheet 1-3. If you are not having the correct amount of tax withheld, line 6 of Worksheet 1-5 will show you how to adjust the amount withheld each payday."
- Two jobs (page 5): "You can apply the amount on Worksheet 1-5, line 5, to only one job or divide it between the jobs any way you wish. For each job, determine the extra amount that you want to apply to that job and divide that amount by the number of paydays remaining in 2026 for that job. This will give you the additional amount to enter on the Form W-4 you will file for that job."
- Worked example (page 5): "Your spouse works in a factory, earns $68,000 a year, and has 49 pay periods left. ... Line 5 of Worksheet 1-5 shows that you will owe an additional $4,459 after subtracting your withholding for the year. ... your spouse enters $91 ($4,459 ÷ 49 remaining paydays) on their Form W-4 in Step 4(c)." (The 2025 edition, W8 page 4, has the same example.)
- Note (page 5): "You can't give your employer a payment to cover federal income tax withholding on salaries and wages for past pay periods or a payment for estimated tax."
- Cumulative Wage Method (page 7): "If you change your withholding during the year, too much or too little tax may have been withheld for the period before you made the change. You may be able to compensate for this if your employer agrees to use the cumulative wage withholding method for the rest of the year. You must ask your employer in writing to use this method. To be eligible, your payroll periods (weekly, biweekly, etc.) must have been the same since the beginning of the year."

Worksheet 1-5, "Projected Withholding for 2026" (W7 page 18), verbatim:

> "Note: If Married filing jointly, enter combined amounts. 1. Enter your projected tax for 2026 from Worksheet 1-3, line 11. 2. Enter your total federal income tax withheld to date in 2026 from all sources of income. (For wages, you should be able to find the withholding-to-date on your last pay slip or statement.) 3. Enter the federal tax withholding you expect for the rest of 2026. a. For each source of wages, multiply the amount of federal income tax now being withheld each payday by the number of paydays remaining in the year and enter the combined amount for all jobs. b. For all other sources of recurring taxable income, multiply the withholding amount by the remaining number of times the income is expected. ... 4. Add lines 2, 3a, and 3b. This is your projected withholding for 2026. 5. Compare the amounts on lines 1 and 4. If line 1 is more than line 4, subtract line 4 from line 1. You need to increase your withholding. ... If line 4 is more than line 1, subtract line 1 from line 4. You may want to decrease your withholding. ... 6. Divide line 5 by the number of paydays (or other withholding events) remaining in 2026 and enter the result. This is the additional amount you should use to either increase or decrease the amount you have withheld from each remaining payday (or other withholding event)."

Line 6 instructions for a 2020-or-later W-4 (W7 page 18):

> "How do you increase your withholding? ... Complete your new 2026 Form W-4 through Step 4(b) in the same way you completed your previous Form W-4. Add the amount, if any, on Step 4(c) of your previous Form W-4 to the amount on line 6 of Worksheet 1-5 above and enter the result on Step 4(c) of your new Form W-4."
>
> "How do you decrease your withholding? Complete Steps 1, 2(c), 4(a), 4(b), and 4(c) in the same way as you completed your previous Form W-4. Add the amount, if any, on Step 3 of your previous Form W-4 to the product of line 6 of Worksheet 1-5 multiplied by the total number of paydays in 2026 and enter the result on Step 3 of your new Form W-4."
>
> "If you make a mid-year change to your withholding, you should complete and give to your employer a new Form W-4 in January. The later in the year you change your Form W-4, the more important it is that you submit a new form the following January."

The decrease rule multiplies by the total paydays in the year because Step 3 is an annual amount that Worksheet 1A divides by all pay periods (section 1c line 3b). For a pre-2020 W-4 the page gives conversions ("enter $10,600 (the equivalent of 2 allowances) on Step 4(a)" single, "$15,900" married, "$5,300" per allowance on Step 4(b)). The 2025 edition (W8 page 17) has the same Worksheet 1-5 for 2025.

Publication 505 does not say how to round the line 6 amount.

### 2b. The Tax Withholding Estimator (W10, W11, W13)

- What it asks for (W10): "Your most recent paystubs for your jobs, pensions, or annuities"; "Your spouse's most recent paystubs ... (if you think you'll file jointly)"; "This should take about 25 minutes"; "Your information won't be saved or shared with the IRS."
- How it projects withholding (W11): "For jobs you currently hold - The estimator calculates your expected tax withholding by: First, multiplying the estimated number of pay periods for the year by the amount withheld per pay period. Next, adding the results to the year-to-date withholding. Finally, adding any estimated tax payments or other taxes paid for other sources of income." This is Worksheet 1-5.
- Limits (W11): "No, you currently can't use this tool to estimate withholding on future income." (asked about a job not started yet); "Forms W-4 and W-4P do not address Social Security or Medicare taxes ... However, the estimator does account for additional Medicare tax".
- Which lines it fills (W11): "There's no need to use more than two of these four steps on the W-4 and W-4P. If steps 4(a) and 4(b) don't apply, then the W-4 may need only one number (on either step 3 or step 4(c))." "When an individual or couple holds multiples jobs at once, the amounts needed on steps 3, 4(a), 4(b), and 4(c) should go on the W-4 or W-4P associated with the highest-paying job ... The W-4s for all other jobs ... should have zeros (or blank) for these four steps". "The estimator uses step 3 to reduce your withholding when you are withholding too much tax. It determines the yearly amount to put on step 3 that will result in a $0 refund." "You may enter multiples of $500 up to the amount recommended by the estimator ... Entering a value higher than what the estimator recommends in step 3 may cause you to owe taxes".
- The estimator's exact question list (pay frequency, end date) could not be read: the tool is an interactive web application and was not opened (it would also mean typing data into an outside service). Only the two pages above were read.
- Timing (W13, March 18, 2026): "The IRS Tax Withholding Estimator now reflects changes to credits and deductions under the Working Families Tax Cuts."

## 3. Underpayment penalty safe harbours

### 3a. Federal (W9 pages 1, 2 and 4; W7 pages 21, 24, 25)

- W9 page 1: "In general, you may owe the penalty for 2025 if the total of your withholding and timely estimated tax payments didn't equal at least the smaller of: 1. 90% of your 2025 tax, or 2. 100% of your 2024 tax. Your 2024 tax return must cover a 12-month period." "Higher income taxpayers. If your adjusted gross income (AGI) for 2024 was more than $150,000 ($75,000 if your 2025 filing status is married filing separately), substitute 110% for 100% in (2) above." "The penalty is figured separately for each installment due date. Therefore, you may owe the penalty for an earlier due date even if you paid enough tax later to make up the underpayment."
- Exceptions (W9 pages 1 and 2): "The total tax shown on your 2025 return minus the amount of tax you paid through withholding is less than $1,000."
- Withholding timing (W9 page 4): "For withheld federal income tax and excess social security or tier 1 RRTA, you are considered to have paid one-fourth of these amounts on each payment due date unless you can show otherwise." "If you treat withholding as paid on the dates it was actually withheld for estimated tax purposes, you must check box D in Part II".
- 2026 rules as stated in W7 (page 24): "The total amount you must pay is the smaller of: 1. 90% of your total expected tax for 2026, or 2. 100% of the total tax shown on your 2025 return." "If your AGI for 2025 was more than $150,000 ($75,000 if your filing status for 2026 is Married filing separately), substitute 110% for 100% in (2) above." Page 21: "you must pay estimated tax for 2026 if both of the following apply. 1. You expect to owe at least $1,000 in tax for 2026 after subtracting your withholding and tax credits."
- 2026 due dates (W7 page 25): "Jan. 1 – March 31 .... April 15 April 15, 2026; April 1 – May 31 ...... June 15 June 15, 2026; June 1 – Aug. 31 ..... Sept. 15 Sept. 15, 2026; Sept. 1 – Dec. 31 ..... Jan. 15, next year Jan. 15, 2027". "January payment. If you file your 2026 Form 1040 or 1040-SR by January 31, 2027, and pay the rest of the tax you owe, you don't need to make the payment due on January 15, 2027." "Saturday, Sunday, holiday rule ... the payment will be on time if you make it on the next day that isn't a Saturday, Sunday, or a holiday."

### 3b. New York (N12 page 1 and 2; N13 page 1)

- N12 (2025): "In general, you may owe the penalty for 2025 if you did not pay at least the smaller of: 90% (66⅔% for farmers and fishermen) of the amount of tax shown on your 2025 return; or 100% of the tax shown on the 2024 return (110% of that amount if you are not a farmer or a fisherman and the New York adjusted gross income ... shown on that return is more than $150,000 [$75,000 if married filing separately for 2025]) ... or 90% of the tax computed by annualizing the taxable income".
- N12: "Income taxes withheld from your salary, pension, etc., are considered payments of estimated tax in equal installments on the four installment dates, unless you prove otherwise."
- N12: "No penalty will be due if: 1) the tax due (after deducting tax withheld) is less than $300. If you are subject to more than one of the following taxes [New York State, New York City, Yonkers, or metropolitan commuter transportation mobility tax (MCTMT)], see the instructions for line 15"; page 2 worksheet: "Multiply line e by $300" (one per tax).
- N13 (2026): "Generally you must pay estimated income tax if you expect to owe, after subtracting your withholding ... and credits, at least $300 of either New York State, New York City, or Yonkers tax for 2026." "To avoid a penalty ... the total amount of your New York State, New York City, Yonkers, and MCTMT paid must be: at least 90% ... of the amount of tax shown on your 2026 return ... or 100% of the tax shown on your 2025 return (110% of that amount if ... [NYAGI] ... is more than $150,000". Due dates (page 1): "equal installments on April 15, June 15, September 15, 2026, and January 15, 2027"; "If the requirement is met after: ... August 31 January 15, 2027".

### 3c. New Jersey (J5 pages 1 and 3; J6)

- J5 instructions page 3: "You may owe interest if you did not make estimated payments, including withholdings (see line 6), equal to at least 80% of your 2025 tax liability (line 50, Form NJ-1040) or 100% of your 2024 tax liability, provided your 2024 New Jersey Income Tax return covered a full 12-month period."
- J5 form line 3: "Subtract line 2 from line 1 (If less than $400, do not complete the rest of this form)".
- J5 line 6: "The total amount of tax withheld is considered to have been paid evenly (one-fourth of total amount) on each payment due date, unless you can show otherwise."
- J5 due dates for 2025: "April 15, 2025 / June 16, 2025 / Sept 15, 2025 / Jan 15, 2026". J6 (2026 vouchers): "APRIL 15, 2026", "JUNE 15, 2026", "SEPTEMBER 15, 2026", "JANUARY 15, 2027".
- New Jersey calls the charge interest, not a penalty (J5).

Common to all three: withholding is treated as paid evenly through the year unless the person shows otherwise, while an estimated payment counts on the day it is made. So extra withholding late in the year also covers the earlier installments; a late estimated payment does not.

## 4. New York: IT-2104, IT-2104.1 and the NYS-50-T methods

### 4a. Form IT-2104 (2026) lines (N1)

"Are you a resident of New York City ...? Yes No"; "Are you a resident of Yonkers? Yes No"; status boxes "Single or Head of household", "Married", "Married, but withhold at higher single rate"; "1 Total number of allowances you are claiming for New York State and Yonkers, if applicable (from line 19, if using worksheet)"; "2 Total number of allowances for New York City (from line 31, if using worksheet)"; "Use lines 3, 4, and 5 to have additional withholding per pay period under special agreement with your employer. 3 New York State amount 4 New York City amount 5 Yonkers amount". Note on the form: "Single taxpayers with one job and zero dependents, enter 0 on lines 1 and 2 (if applicable). Married taxpayers with or without dependents, heads of household or taxpayers that expect to itemize deductions or claim tax credits, or both, complete the worksheet in the instructions." The 2025 form (N3) has the same lines ("Use lines 3, 4, and 5 below to have additional withholding per pay period under special agreement with your employer").

The employer may decline: N11 part P: "If you agree to withhold an additional amount, figure the amount that you would have withheld based on the number of exemptions claimed, then add the additional amount requested to this figure."

There is no line to claim exemption: N2 page 3: "You cannot use Form IT-2104 to claim exemption from withholding" (IT-2104-E instead).

### 4b. IT-2104-I (2026) worksheet and charts (N2)

- Page 1: "Changes effective beginning 2026. Form IT-2104-I has been revised for tax years beginning on or after January 1, 2026. If you previously filed Form IT-2104 prior to January 1, 2026 and used the worksheet or charts, you should complete a new 2026 Form IT-2104".
- Worksheet Part 1 (page 4): "6 Enter the number of dependents"; "7 College tuition credit ... 8 New York State household credit ... 9 Real property tax credit" (1 each); "10 Child and dependent care credit 11 Earned income credit 12 Empire State child credit" (3 each); "13 New York City school tax credit: If you expect to be a resident of New York City for any part of the tax year, enter 2"; "14 Other credits"; "15 Head of household status and only one job: if applicable, enter 2"; "16 ... federal adjustments to income ... Divide this estimate by $1,000"; "18 If you expect to itemize deductions ... complete Part 2"; "19 Add lines 6 through 18. Enter the result here and on line 1 of Form IT-2104". Part 2: "21 Based on your federal filing status, enter the applicable amount from the standard deduction table ... 23 Divide line 22 by $1,000". Part 4: "29 Enter the amount from line 6 ... 30 Add lines 15 through 18 ... 31 Add lines 29 and 30. Enter the result here and on line 2". Standard deduction table: "Single (cannot be claimed as a dependent) $8,000 ... Married filing jointly $16,050 ... Head of household $11,200 ... Married filing separate returns $8,000".
- Two earners (page 2): "If the higher wage-earning spouse claims all the allowances the couple is entitled to, and the lower wage-earning spouse claims zero allowances, your withholding will better match your total tax liability." "If your combined wages are: less than $107,650, you should each mark an X in the Married, but withhold at higher single rate box ... and divide the total number of allowances ... $107,650 or more, use the charts in Part 5 and enter the additional withholding amount on line 3 of Form IT-2104".
- Single or head of household with two or more jobs (page 2): "combined wages from all your jobs are under $107,650, reduce the number of allowances by seven on line 1 and line 2 ... between $107,650 and $2,263,265, use the charts in Part 6 and enter the additional withholding amount from the chart on line 3".
- Other credits (page 2): "Divide the amount of the expected credit by the number indicated" (59, 68, 96, 100 or 110 by status and New York adjusted gross income; married "Less than $323,200 59"). Example: "The investment tax credit will be $160. Divide the expected credit by 59. 160/59 = 2.7119. The additional withholding allowance would be 3."
- Nonwage income (page 2): "If you have more than $1,000 of income from sources other than wages ... reduce the number of allowances ... by one for each $1,000 of nonwage income."
- Negative allowances (page 3): "an additional $1.85 of tax withheld per week" (state, line 3), "an additional $0.80 of tax withheld per week" (city, line 4), "Yonkers residents (line 5): an additional 16.75% (0.1675) of the New York State amount".
- Weekly basis (pages 3, 5, 8): "The additional amounts provided in these instructions or calculated using the charts in Part 5 or Part 6 are accurate for a weekly payroll. Therefore, if you are not paid on a weekly basis, you will need to adjust the amounts that you calculate. For example, if you are paid biweekly, you must double the amounts you calculated."
- Part 5 charts (pages 5 to 7): "These charts are only for married couples with both spouses working or married couples with one spouse working more than one job, and whose combined wages are between $107,650 and $2,263,265. Only one spouse should request the additional withholding. ... withholding will be most accurate if the additional withholding is calculated on the highest paying job." Part 6 (pages 8 to 10): single or head of household with more than one job. Rows are "Higher earner's wages" ranges, columns are combined-wage ranges. The charts are not transcribed: the text extraction loses which column a cell belongs to in rows with blanks (for example "$53,800 $75,299 $11 $16"), so a correct transcription needs the page layout. Not needed for the designs in `research/30`.
- The 2025 IT-2104-I (N3) uses the same thresholds ($107,650; $1.85, $0.80, 16.75%; standard deduction table $8,000 / $16,050 / $11,200) but says "Changes effective beginning 2023".

### 4c. IT-2104.1 (N4) and nonresident withholding (N11)

- N4 Part 1: "I certify that I am not a resident of New York State ... I estimate that % of my services during the year will be performed within New York State and subject to New York State withholding tax." Part 3: Yonkers, same with "% of my services ... within Yonkers". "Employer: You must withhold the applicable amount of New York State, New York City, or Yonkers tax from wages (or from the percentage of wages shown above) paid to employees who file this certificate."
- N11 part I: "New York State personal income tax must be deducted and withheld on wages paid to New York State nonresident employees for services performed in New York State. If a nonresident employee performs all services in New York State, the tax must be withheld from all wages paid." "If a New York State nonresident employee performs services partly in the state, only wages for services inside the state are subject to withholding".
- So a New Jersey resident working every day in New York has New York tax withheld by the same tables as a resident, on all wages. The IT-203 tax is figured differently (income percentage), so withholding and the nonresident tax can differ even for a full-year New York worker.
- N11 part G: New York City withholding is for city residents ("All wages paid to a New York City resident are also subject to New York City income tax withholding"); there is no city tax on nonresidents' wages to withhold.
- N11 part F and P (New York resident working elsewhere): "All wages paid to a resident of New York State are subject to New York State income tax withholding, even when earned outside New York State." "To avoid double withholding, the amount of New York State income tax that would otherwise be required to be withheld from wages paid to a New York State resident should be reduced by the amount of income tax required to be withheld according to the laws of other states ... This applies to withholding of New York State tax on residents only."
- N11 (front matter): "If an employee submits a federal Form W-4 to an employer for tax year 2020 or later, and the employee does not file Form IT-2104, the employer may use zero as the number of allowances."

### 4d. NYS-50-T-NYS (1/26), New York State (N5)

- Page 3: "The 2026 New York State personal income tax rate schedules have been revised to reflect certain income tax rate reductions enacted under Chapter 59 of the Laws of 2025 (Part A). Accordingly, effective for payrolls made on or after January 1, 2026, employers must use the revised withholding tax tables and methods in this publication".
- Supplemental (page 3): "a. Withhold at the New York State supplemental rate of 11.70% (0.1170). b. Add the supplemental and regular wages for the most recent payroll period this year. Then figure the income tax withholding as if the total were a single payment. Subtract the tax already withheld from the regular wages. Withhold the remaining tax from the supplemental wages."
- Method II steps (page 16): "Step 1 ... locate the total exemption and deduction amount in table A on page 14, according to the payroll period and marital status claimed. ... Subtract the total exemption and deduction amount from the wages to get net wages. ... Note: If the annualized amount of net wages is at least $1,077,550 [married: $2,155,350], then you must use Method III ... Step 3 ... subtract the amount in column 3 from the net wages. Step 4 ... multiply the result from Step 3 by the amount in column 4. Step 5 ... add the result from Step 4 to the amount in column 5. The resulting sum is the amount to withhold from wages."
- Table A (page 14), annual: "Annual Single 7,400 8,400 9,400 ... Married 7,950 8,950 9,950 ..." (0, 1, 2 ... exemptions); per period, 0 exemptions: weekly single 142.30 / married 152.90; biweekly 284.60 / 305.80; semimonthly 308.35 / 331.25; monthly 616.70 / 662.50. Table C: one exemption "Weekly 19.25 Biweekly 38.50 Semimonthly 41.65 Monthly 83.30 Annual 1,000".
- Annual schedules (pages 17 and 19), single: "1 $0 $8,500 $0 0.0390 $0 / 2 8,500 11,700 8,500 0.0440 332.00 / 3 11,700 13,900 11,700 0.0515 472.00 / 4 13,900 80,650 13,900 0.0540 586.00 / 5 80,650 96,800 80,650 0.0590 4,190.00 / 6 96,800 107,650 96,800 0.0703 5,143.00 / 7 107,650 157,650 107,650 0.0753 5,906.00 / 8 157,650 215,400 157,650 0.0640 9,673.00 / 9 215,400 265,400 215,400 0.1144 13,369.00 / 10 265,400 1,077,550 265,400 0.0735 19,091.00"; married lines 6 onward: "6 96,800 107,650 96,800 0.0657 5,143.00 / 7 107,650 157,650 107,650 0.0707 5,855.00 / 8 157,650 211,550 157,650 0.0801 9,388.00 / 9 211,550 323,200 211,550 0.0640 13,708.00 / 10 323,200 373,200 323,200 0.1349 20,854.00 / 11 373,200 1,077,550 373,200 0.0735 27,600.00 / 12 1,077,550 2,155,350 1,077,550 0.0765 79,369.00". Per-period tables (weekly, biweekly, semimonthly, monthly, daily) are on the same pages; the semimonthly and biweekly lines used in `research/30` are quoted there.
- Method III (page 22): annualized net wages times "0.1045" (from $1,077,550 single, $2,155,350 married, to $5,000,000), "0.1110" (to $25,000,000), "0.1170" above; "Divide the amount from Step 3 by the number of pay periods".
- Worked example (page 16): "Semimonthly payroll, $5,000 gross wages, single, 1 exemption 1. Amount from table A on page 14 is $350.00 ... $5,000 wages - $350.00 = $4,650.00 net wages. ... line 7 ... 3. $4,650.00 - $4,485 = $165.00 4. $165.00 x 0.0753 = $12.43. 5. $12.43 + $246.08 = $258.51. Withhold this amount." The publication rounds step 4 to cents.
- 2025 (N8, "Effective January 1, 2022"): same Table A and examples; annual schedule single "$0 $8,500 $0 0.0400 $0 ... 13,900 80,650 13,900 0.0585 600.00 ... 265,400 1,077,550 265,400 0.0735 19,085.00"; supplemental "11.70% (.1170)". All rows in `withholding-ny-2025-2026.json`.
- The "Married, but withhold at higher single rate" box is not mentioned in NYS-50-T-NYS or in the parts of NYS-50 read. That the employer then uses the single tables is the plain meaning of the box but is not stated in a document read here.

### 4e. NYS-50-T-NYC (1/26), New York City (N6)

- Supplemental (page 3): "Withhold at the New York City supplemental rate of 4.25% (0.0425)".
- Table A (page 24): "Annual Single 5,000 6,000 7,000 ... Married 5,500 6,500 7,500 ..."; 0 exemptions semimonthly single 208.35, married 229.15; biweekly 192.30 / 211.50; weekly 96.15 / 105.75; monthly 416.70 / 458.30.
- Annual schedule, single and married the same (pages 25, 26): "1 $0 $8,000 $0 0.0205 $0 / 2 8,000 8,700 8,000 0.0280 164.00 / 3 8,700 15,000 8,700 0.0325 184.00 / 4 15,000 25,000 15,000 0.0395 388.00 / 5 25,000 60,000 25,000 0.0415 783.00 / 6 60,000 ... 60,000 0.0425 2,236.00". Semimonthly: "1 $0 $333 $0 0.0205 $0 / 2 333 362 333 0.0280 6.83 / 3 362 625 362 0.0325 7.67 / 4 625 1,042 625 0.0395 16.17 / 5 1,042 2,500 1,042 0.0415 32.63 / 6 2,500 ... 2,500 0.0425 93.17".
- Worked example (page 27): "Semimonthly payroll, $5,000 gross wages, single, 1 exemption 1. Amount from table A on page 24 is $250 ... 3. $4,750 - $2,500 = $2,250. 4. $2,250 x 0.0425 = $95.63. 5. $95.63 + $93.17 = $188.80."
- 2025 (N9, "Effective January 1, 2018"): the same annual schedule and the same 4.25% supplemental rate (text compared line by line on 2026-12-12; only wording differs).

### 4f. NYS-50-T-Y (1/26), Yonkers (N7)

- Page 3: "The Yonkers nonresident earnings tax rate has not changed." Supplemental: "Yonkers resident 1.95975% (0.0195975) Yonkers nonresident 0.50% (0.0050)".
- Resident surcharge: Method II step 5: "add the result from Step 4 to the amount in column 5. Multiply the result by 16.75% (0.1675)." N11 part H: "You may figure the withholding amount by simply multiplying the New York State withholding amount by 16.75% (0.1675)".
- Nonresident earnings tax, Method VIII (page 25): "Step 1 Multiply gross wages for the payroll period by the number of payroll periods in the year, as found in table P ... Daily Weekly Biweekly Semimonthly Monthly 260 52 26 24 12"; annual schedule: "$0 $3,999.99 No tax withheld / 3,999.99 10,000 $3,000 / 10,000 20,000 2,000 / 20,000 30,000 1,000 / 30,000 ... 0" (exclusion), "Step 4 Multiply the result from Step 3 by the tax rate, which is 0.50% (0.0050). Step 5 Divide the result from Step 4 by the number of payroll periods". Method VII (page 24) gives the same per period (for example semimonthly "167 417 $125").
- N11 part J: "An employee who is not a Yonkers resident but performs services for you in Yonkers must complete and give you Form IT-2104.1, certifying Yonkers nonresidency. ... If a Yonkers nonresident employee performs services partly in Yonkers, only wages for services performed inside Yonkers are subject to withholding".
- Whether IT-2104 line 5 ("Yonkers amount") also adds to the nonresident earnings tax is not stated in the documents read (IT-2104-I mentions line 5 only for "Yonkers residents").

## 5. New Jersey: NJ-W4, the withholding tables, and who withholds for whom

### 5a. Form NJ-W4 (1-21) (J1), the same in 2025 and 2026

- Line 2 statuses 1 to 5. "If you checked Box 1 (Single) or Box 3 (Married/Civil Union Partner Separate) you will be withheld at Rate A." "If you have checked Box 2 (Married/Civil Union Couple Joint), Box 4 (Head of Household) or Box 5 ... and either your spouse/civil union partner works or you have more than one job or more than one source of income and the combined total of all wages is greater than $50,000, see instruction A below. If you do not complete Line 3, you will be withheld at Rate B."
- "Line 3 If you have chosen to use the wage chart below, enter the appropriate letter." "Line 4 Enter the number of allowances you are claiming. Entering a number on this line will decrease the amount of withholding and could result in an underpayment on your return." "Line 5 Enter the amount of additional withholdings you want deducted from each pay." Line 6 "EXEMPT" if wages plus nonwage income will be "$10,000 or less" (single, separate) or "$20,000 or less" (joint, head of household, widow(er)).
- Instruction A: "This chart is designed to increase withholdings on your wages, if these wages will be taxed at a higher rate due to inclusion of other wages or income on your NJ-1040 return. It is not intended to provide withholding for other income or wages. If you need additional withholdings for other income or wages, use Line 5 on the NJ-W4." The wage chart has rows "YOUR WAGES" and columns "Total of All Other Wages", cells A to E (for example row "OVER 90,000": "B C D E E E E E E E").
- Page 2: annual rate tables A to E (the same as J3's annual tables), "ANNUAL PAYROLL PERIOD (Allowance $1,000)", for example Rate B: "$ 0 $ 20,000 1.5% ... $ 20,000 $ 50,000 $ 300.00 + 2.0% ... $ 50,000 $ 70,000 $ 900.00 + 2.7% ... $ 70,000 $ 80,000 $ 1,440.00 + 3.9% ... $ 80,000 $ 150,000 $ 1,830.00 + 6.1% ... $ 150,000 $ 500,000 $ 6,100.00 + 7.0% ... $ 500,000 $ 1,000,000 $ 30,600.00 + 9.9% ... $ 1,000,000 $ 80,100.00 + 11.8%". All five in `withholding-nj-2025-2026.json`.

### 5b. NJ-WT (September 2025) and the tables (J2, J3)

- Which table (J2 page 24): "Withhold at Rate A If Box 1 or 3 on Line 2 (Filing Status) is checked / Withhold at Rate B If Box 2, 4 or 5 is checked and Line 3 is blank / Withhold at Rate Selected If employee completes Line 3".
- Allowance (J2 page 24): "Weekly $19.20 Biweekly $38.40 Semimonthly $41.60 Monthly $83.30 Quarterly $250 Semiannual $500 Annual $1,000 Daily or Miscellaneous $2.70". "1. Multiply the proper withholding allowance (above table) by the number of exemptions claimed by the employee; 2. Subtract this amount from the wages for the period to determine wages subject to withholding; and 3. Refer to the New Jersey Withholding Rate Tables to determine the withholding amount. Wage amounts may be rounded to the nearest dollar for these calculations."
- J3 heading: "TABLES FOR PERCENTAGE METHOD OF WITHHOLDING Applicable to Wages, Salaries, and Commissions Paid on and after October 1, 2020", so one set serves 2025 and 2026. Example, Rate A biweekly: "$ 0 $ 769 1.5% ... $ 769 $ 1,346 $ 12.00 + 2.0% ... $ 2,885 $ 19,231 $ 113.00 + 7.0%". The NJ-WT pages that should show the tables (24, 25) carry them as an image; J3 is the text source.
- Calculating (J2 page 10): "Calculate the amount to withhold using: The withholding tables or methods in this guide; The rate selected by the employee on Form NJ-W4; The withholding exemptions from Form NJ-W4; The employee's filing status from Form NJ-W4; Any additional amount listed on line 5 of the Form NJ-W4." "An agreement in writing may be made between the employer and employee to have additional amounts of New Jersey tax withheld."
- Supplemental (J2 page 11): "If the supplemental wages are paid at the same time as regular wages: Total the employee's regular wage and supplemental wages and withhold at the appropriate rate based on the combined payment. If the supplemental wages are paid at a different time: Withhold from the supplemental wages without any exemption allowances your employee takes on the NJ-W4." (No flat rate.)
- If too little withheld (J2 page 12): "If you do not withhold enough, or withhold less than what your employee requested, you should inform the employee and withhold additional tax on later payments to make up the difference."

### 5c. New Jersey resident working in New York, and the reverse

- J2 page 8, "Residents Working in Another State": "You are not obligated to withhold New Jersey Income Tax if a New Jersey resident meets all three of the following: Employed totally outside New Jersey; Subject to the withholding tax of that state; and The withholdings required by that state equal or exceed the withholdings required for New Jersey. If the employee works only part of the time out of state or the other state's withholding tax rate is lower than New Jersey's, you must withhold New Jersey taxes in addition to the other state to offset the employee's resident income tax liability."
- J2 page 10, "Resident Employees Working in Multiple States": "To avoid withholding too much from your employee, the amount of New Jersey Income Tax you withhold should be reduced by the amount of Income Tax you withhold for other states".
- J2 page 8, "Nonresident Employees": "You must withhold New Jersey tax from compensation paid to nonresident employees working in New Jersey. If a nonresident employee works inside and outside New Jersey, only the compensation paid for work performed in New Jersey is subject to New Jersey withholding. For tax year 2023 forward, New Jersey employers can establish a "convenience of the employer test" for nonresident income sourcing."
- J4, Form NJ-165 "Employee's Certificate of Nonresidence In New Jersey", has exactly two sections: "Pennsylvania Residents ... pursuant to a reciprocal agreement existing between that State and the State of New Jersey, I claim exemption from withholding of New Jersey Gross Income Tax" and "Military Spouses". J2 page 8: "New Jersey and Pennsylvania have a reciprocal agreement." There is no New York reciprocity in any document read; NJ-165 does not apply to New York residents or New Jersey residents working in New York.
- For a New York resident working in New Jersey: the New Jersey employer withholds New Jersey tax (J2 page 8); New York says its resident's New York withholding "should be reduced by the amount of income tax required to be withheld according to the laws of other states" (N11 part P). Whether an employer with no New York presence must withhold New York tax at all is not covered by the parts of NYS-50 read.

## 6. Pay frequencies and the number of pay periods each method assumes

| Method | Periods per year as stated |
|---|---|
| Pub 15-T Worksheet 1A, Table 3 (W3 page 10) | semiannually 2, quarterly 4, monthly 12, semimonthly 24, biweekly 26, weekly 52, daily 260 |
| Pub 15-T Worksheet 2, Table 5 (W3 page 13) | monthly 12, semimonthly 24, biweekly 26, weekly 52, daily 260 |
| W-4 Multiple Jobs Worksheet line 3 (W1 page 3) | "if that job pays weekly, enter 52; if it pays every other week, enter 26; if it pays monthly, enter 12, etc." |
| NYS-50-T-Y Table P (N7 page 25) | daily 260, weekly 52, biweekly 26, semimonthly 24, monthly 12; NYS Method III "for example, 52, 26, 24, 12" (N5 page 22) |
| NYS-50-T conversion (N5 page 23) | other periods converted by factors ("quarterly is 3 times the monthly, 28-day is 2 times the biweekly") |
| NJ-WT allowance table (J2 page 24) | weekly, biweekly, semimonthly, monthly, quarterly, semiannual, annual, daily or miscellaneous; no period count stated |

None of the documents read says what to do in a year with 27 biweekly or 53 weekly pay dates. Pub 505 line 6 counts actual "paydays remaining", which handles it for a helper that asks for paychecks left.

## 7. Outside tools that could check a withholding computation

| Tool | Version read | What it does for withholding | How verified |
|---|---|---|---|
| PolicyEngine-US | 2.201.4 (installed in `tests/oracles/.venv`) | No Pub 15-T or NYS-50-T or NJ-WT method. `ny_withheld_income_tax` is "agi ... standard_deduction = p.deductions.standard.amount["SINGLE"] ... return p.main.single.calc(reduced_agi)"; `nj_withheld_income_tax` applies the return's single rates after one exemption; `spm_unit_paycheck_withholdings` adds "employee_payroll_tax", "state_withheld_income_tax", "income_tax_before_credits". A stand-in for return tax, not employer withholding. Not usable. | Source files read: `variables/gov/states/ny/tax/income/ny_withheld_income_tax.py`, `.../nj/.../nj_withheld_income_tax.py`, `variables/household/income/spm_unit/spm_unit_paycheck_withholdings.py` |
| PSL Tax-Calculator | 6.8.5 installed (research/21 names 6.9.1) | No withholding computation; `withhold` appears only in comments about refundable credit lines in `calcfunctions.py`. | grep of the installed package |
| OpenTaxSolver via tenforty | 2025.14 installed | Return forms only (form JSON files mention withholding as an input line). | grep of the installed package |
| python-taxes | 0.7.0 on PyPI (uploaded 2025-10-14), MIT | Its PyPI description: "A Python library for calculating US Social Security, Medicare, and Federal Income taxes." and "The library supports Social Security, Medicare, and Federal Income taxes for tax years 2023 to 2025." No 2026, no New York or New Jersey. Not installed or run. | PyPI JSON metadata read; source repository https://github.com/stacynoland/python-taxes not read |
| IRS Tax Withholding Estimator | web app | Implements Worksheet 1-5 per its FAQ; federal only; not scriptable without automating a government web form and typing a household into it. Manual spot checks only. | W10, W11 |
| Official worked examples | | Pub 15 (2026) supplemental Examples 2 to 4 (monthly wage bracket, $65, $179, $419); Pub 505 Worksheet 1-5 example ($4,459 / 49 = $91); NYS-50-T-NYS examples (pages 16, 18); NYS-50-T-NYC examples (page 27); NYS-50-T-Y examples (pages 24, 25); NJ-W4 annual rate tables. These are the best independent checks for a withholding builder. | quoted above |

## Claims and sources

| # | Rule | Where quoted |
|---|---|---|
| 1 | W-4 2026 Step 3 child amount $2,200; 2025 $2,000 | W1 p1; W2 p1 |
| 2 | Step 2(c) box halves standard deduction and brackets; both jobs must check it | W1 p2 |
| 3 | Steps 3 to 4(b) on one W-4 only, best on the highest paying job | W1 p1, p3; W11 |
| 4 | Step 4(c) is extra tax per pay period | W1 p1, p2 |
| 5 | 2026 exempt checkbox; 2025 had none | W1 p1, p2; W3 p1 |
| 6 | Worksheet 1A lines 1a to 4b; line 1g 12,900 / 8,600; same in 2025 | W3 p10; W4 p9 |
| 7 | Annual percentage tables 2026 and 2025 | W3 p12; W4 p11; JSON files |
| 8 | Rounding to the dollar is optional, consistent if used | W3 p9; W4 p8 |
| 9 | Cumulative wage method on written request | W3 p66; W7 p7 |
| 10 | Supplemental wages: flat 22%, 37% above 1 million, or aggregate | W5 p23 to 25; W6 p22 |
| 11 | New W-4 effective by the first payroll period ending on or after the 30th day | W5 p26; W6 p25; W7 p6 |
| 12 | Worksheet 1-5 steps and line 6 (increase: Step 4(c); decrease: Step 3 times all paydays) | W7 p18; W8 p17 |
| 13 | Amount may go on one job or be split; divide by paydays left for that job | W7 p5 |
| 14 | Estimator projects withholding as per-period amount times periods plus year to date; cannot handle future jobs | W11 |
| 15 | 2025 W-4 and 15-T not reissued after Public Law 119-21; deductions worksheet route for 2025 | W12; About Pub 15-T page |
| 16 | Federal safe harbour 90% / 100% / 110% above 150,000; under 1,000 no penalty | W9 p1, p2; W7 p21, p24 |
| 17 | Federal withholding treated as one fourth on each due date | W9 p4 |
| 18 | 2026 federal estimated due dates; January payment rule | W7 p25 |
| 19 | New York safe harbour 90% / 100% / 110%; under 300 per tax; withholding in equal installments | N12 p1, p2; N13 p1 |
| 20 | New York 2026 estimated due dates | N13 p1 |
| 21 | New Jersey 80% / 100%; under 400; withholding paid evenly | J5 p1, p3 |
| 22 | New Jersey 2026 estimated due dates | J6 |
| 23 | IT-2104 lines 1 to 5; lines 3 to 5 per pay period by special agreement | N1; N3; N11 part P |
| 24 | IT-2104-I two-earner rule, $107,650 threshold, Part 5 and 6 charts weekly | N2 p2, p3, p5, p8 |
| 25 | IT-2104-I other credits converted to allowances by dividing by 59, 68, 96, 100, 110 | N2 p2 |
| 26 | No IT-2104 allowances: employer may use 0 | N2 p1; N11 |
| 27 | NYS Method II steps, Table A, annual schedules 2026 and 2025, Method III | N5 p14 to 22; N8 |
| 28 | NYS supplemental 11.70%; NYC 4.25%; Yonkers 1.95975% / 0.50% | N5 p3; N6 p3; N7 p3 |
| 29 | NYC Table A and schedule; unchanged from 2018 edition | N6 p24 to 27; N9 |
| 30 | Yonkers resident = 16.75% of state withholding; nonresident 0.50% after exclusion | N7 p16, p24, p25; N11 parts H, J |
| 31 | Nonresident of New York: withhold on wages for New York services; all wages if all services there | N11 part I; N4 |
| 32 | New York resident's New York withholding reduced by other states' withholding | N11 part P |
| 33 | NJ-W4 lines 2 to 6, Rate A / B, wage chart A to E | J1 p1; J2 p24 |
| 34 | NJ allowance values; percentage tables since October 1, 2020 | J2 p24; J3 |
| 35 | NJ supplemental: combine, or withhold without allowances | J2 p11 |
| 36 | NJ resident working totally outside NJ: no NJ withholding if the other state's withholding is at least NJ's | J2 p8 |
| 37 | NJ-165 is for Pennsylvania residents and military spouses only | J4; J2 p8, p9 |
| 38 | Pay periods per year by method | W3 p10, p13; W1 p3; N7 p25; J2 p24 |
| 39 | Outside tools' withholding coverage | section 7 |

## Could not be verified

1. The 2026 Form 2210 instructions, the 2026 IT-2105.9 instructions and the 2026 NJ-2210 are not published yet (the current URLs serve 2025). The 2026 safe-harbour percentages above come from Publication 505 (2026) and IT-2105-I (2026); New Jersey's 2026 percentages are taken from the 2025 NJ-2210 only.
2. The IRS Tax Withholding Estimator's own question list (pay frequency, job end date) was not read: it is an interactive application and was not opened.
3. How a New York employer treats "Married, but withhold at higher single rate" (presumably the single tables): not stated in the documents read.
4. Whether IT-2104 line 5 adds to Yonkers nonresident earnings tax withholding: not stated.
5. Whether a New Jersey employer of a New York resident must withhold New York tax, and whether a New York employer of a New Jersey resident will withhold New Jersey tax on request (beyond the NJ-WT "agreement in writing" sentence): not stated in the documents read.
6. IT-2104-I Part 5 and Part 6 charts: read but not transcribed (column alignment is lost in the text).
7. The Pub 15-T wage bracket tables (sections 2 to 5) and the W-4 page 5 Multiple Jobs tables: read, not transcribed.
8. How NYS-50-T column 5 amounts are built (they are not exact continuations of the line above; see the JSON note). The printed numbers are used.
9. What happens when the extra withholding wanted exceeds the paycheck (no document read sets a limit or an order).
10. Years with 27 biweekly or 53 weekly paydays: no rule found.
11. The 2025 NJ-WT edition in force before September 2025 (J7) was fetched; its tables section was not compared page by page, but J3 states its tables apply from October 1, 2020.
12. `python-taxes` was not run and its source was not read.

## New sources

W1 to W14, N1 to N13 and J1 to J7 above are new to the project. The four `tests/oracle-data/withholding-*.json` files are new transcriptions (federal tables with a continuity note; New York with a column 5 note).
