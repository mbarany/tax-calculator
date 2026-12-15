# 35. Employer withholding methods for 2027 and the exact form fields

Research for the W-4 helper's plan for next year (`docs/spec.md` sections 16 and 18). All sources were fetched on 2026-12-15. Quotes are verbatim; page numbers are PDF page numbers (the page of the file, counting any IRS draft cover sheet) unless a printed page is named. Arithmetic in sections B and the examples was run in exact decimal arithmetic on the tables quoted here (scripts in the session scratchpad, not in the repository); every table row used is quoted in section A.

## Answer in brief

1. **Federal.** 2027 withholding at the same pay and the same Form W-4 is lower than 2026 at every adjusted annual wage above the first bracket, because every 2027 table threshold is higher (K1 page 12). Biweekly, no adjustments: from $0.00 (joint, $20,000 a year) to $5.23 a paycheck ($60,000 to $100,000 joint) and $111.33 a paycheck ($1,000,000 joint). So 2026 withholding does not carry over exactly. The change cannot be worked out from W (2026 withholding), P0, P1 and pay frequency alone: the employer reads Step 1(c), the Step 2 box, Steps 3, 4(a), 4(b) and 4(c) (K1 page 10), and two different forms give the same W at P0 but different withholding at P1 (example in B1.3). The minimum extra facts are the Step 1(c) status, the Step 2 box, and the Step 3, 4(a), 4(b), 4(c) amounts (or that they are blank).
2. **New York State.** 2027 rates fell (Chapter 59 of the Laws of 2025, K11); brackets did not move. Same pay and same IT-2104: lower by $0.43 to $24.28 a paycheck in the tested grid (table in B2.4). The change needs the IT-2104 status box, line 1 allowances and line 3. Line 3 is a constant per paycheck; allowances are not (B2.3).
3. **New York City.** Every 2027 table equals 2026 (all four pay frequencies, both statuses, checked cell by cell). Same pay and same IT-2104: 2027 equals 2026 exactly. A pay change still needs the status box and line 2 allowances.
4. **Yonkers.** Resident: 16.75% of the New York State amount before any line 3 extra (K13), so it falls with the state tables. Nonresident: 0.50% of wages less a fixed exclusion that is $0 at biweekly wages of $1,154 or more; unchanged from 2026; no form entry changes it except the IT-2104.1 Yonkers percentage.
5. **New Jersey.** No 2027 tables are published; the tables in force say "Applicable to Wages, Salaries, and Commissions Paid on and after October 1, 2020" (K23). Same pay and same NJ-W4: 2027 equals 2026. A pay change needs the rate letter (from NJ-W4 line 2 or line 3), line 4 allowances and line 5. An employer outside New Jersey need not withhold New Jersey tax when the other state's withholding is at least as large (K22 page 8); under the 2027 New York tables this test now fails for a single filer at 0 allowances at biweekly pay of about $205,000 to $225,000 a year, where it held in 2026 (B5.4).
6. **Form fields.** Increase: W-4 Step 4(c); IT-2104 lines 3, 4, 5; NJ-W4 line 5 (and fewer allowances on IT-2104 line 1 or 2 or NJ-W4 line 4). Decrease: W-4 Step 3 is the only route the IRS describes (Pub 505 2026 edition, for a 2026 form); lowering Step 4(c) is not described as a route in any document fetched, though the employer's method makes its effect exact. IT-2104 and NJ-W4 allowance increases need entitlement (certification text quoted in C), so the exact state decrease route is lowering an existing line 3, 4, 5 or NJ-W4 line 5 amount.
7. **Spec 18.9 re-check.** One of its two reasons is now answered: Pub 15 (2027, draft) says a 2026 or earlier Form W-4 "remains in effect for 2027", and Pub 15-T (2027) says Worksheet 1A "works for Forms W-4 for all prior, current, and future years". The other still holds: no 2027 Pub 505 exists (draft slot is the 2026 edition), so the instruction to put a decrease amount on Step 3 for 2027 has no 2027 source. The ruling stands, with the reason narrowed (C1.4).
8. **Correction to research 34 (Y28).** The IT-2104 fill-in PDF at the current-forms path is now the 2027 form (PDF title "Form IT-2104 Employee's Withholding Allowance Certificate Tax Year 2027", modified 2026-11-05; forms index lists "IT-2104 (Fill-in) (2027)"), and the IT-2104-I web page is the 2027 edition ("Updated: October 7, 2026"). The year-path PDFs still return 404. The IT-2104-I PDF is still the 2026 edition.

## 1. Sources (K1 to K24)

| Id | Document | Edition | URL |
|---|---|---|---|
| K1 | IRS Publication 15-T, Federal Income Tax Withholding Methods | "For use in 2027" (same file as R34 Y8). Pages carry IRS proof marks ("Draft □ Ok to Print", "13:54 - 8-Dec-2026"); every number in it equals K2 (all decimal and thousands figures compared) | https://www.irs.gov/pub/irs-pdf/p15t.pdf |
| K2 | Publication 15-T, draft slot | 2027 early release draft | https://www.irs.gov/pub/irs-dft/p15t--dft.pdf |
| K3 | Publication 15-T (2026) | 2026 | https://www.irs.gov/pub/irs-prior/p15t--2026.pdf |
| K4 | Form W-4 (2027), early release draft ("Created 12/9/26") | 2027 draft (R34 Y6) | https://www.irs.gov/pub/irs-dft/fw4--dft.pdf |
| K5 | Form W-4 (2026) ("Created 12/8/25") | 2026 final (R34 Y7) | https://www.irs.gov/pub/irs-pdf/fw4.pdf |
| K6 | Publication 15 (2027), early release draft | 2027 draft (R34 Y9) | https://www.irs.gov/pub/irs-dft/p15--dft.pdf |
| K7 | Publication 15 (2026) | 2026 | https://www.irs.gov/pub/irs-pdf/p15.pdf |
| K8 | Publication 505 (2026); the draft slot is also the 2026 edition | 2026 | https://www.irs.gov/pub/irs-pdf/p505.pdf, https://www.irs.gov/pub/irs-dft/p505--dft.pdf |
| K9 | Publication 15-B (2026) | 2026 | https://www.irs.gov/pub/irs-pdf/p15b.pdf |
| K10 | IRS "About" pages for Form W-4, Pub 15-T, Pub 505 (recent developments) | current | https://www.irs.gov/forms-pubs/about-form-w-4, https://www.irs.gov/forms-pubs/about-publication-15-t, https://www.irs.gov/forms-pubs/about-publication-505 |
| K11 | NYS-50-T-NYS, New York State Withholding Tax Tables and Methods, web edition | 1/27 (R34 Y29) | https://www.tax.ny.gov/forms/publications/wt/nys50-t-nys.htm |
| K12 | NYS-50-T-NYC, web edition | 1/27 (R34 Y30) | https://www.tax.ny.gov/forms/publications/wt/nys50-t-nyc.htm |
| K13 | NYS-50-T-Y, web edition | 1/27 (R34 Y31) | https://www.tax.ny.gov/forms/publications/wt/nys50-t-y.htm |
| K14 | NYS-50-T PDFs (comparison, 2026 tables) | 1/26 (R34 Y32) | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf, ..._nyc.pdf, ..._y.pdf |
| K15 | NYS-50, Employer's Guide ("2026 Form NYS-50", "Updated: November 3, 2026") | 2026 | https://www.tax.ny.gov/forms/publications/wt/nys50.htm |
| K16 | IT-2104 fill-in, current forms path | 2027 (PDF title "Tax Year 2027") | https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf |
| K17 | IT-2104-I web page ("2027 Form IT-2104-I", "Updated: October 7, 2026") | 2027 | https://www.tax.ny.gov/forms/current-forms/it/it2104i.htm |
| K18 | IT-2104-I PDF, current and 2026 paths (identical files) | 2026 | https://www.tax.ny.gov/pdf/current_forms/it/it2104i.pdf, https://www.tax.ny.gov/pdf/2026/inc/it2104i_2026.pdf |
| K19 | IT-2104.1, Certificate of Nonresidence and Allocation of Withholding Tax | 12/24 | https://www.tax.ny.gov/pdf/current_forms/it/it2104_1_fill_in.pdf |
| K20 | NY withholding forms index ("Withholding tax forms 2026–2027") | current (R34 Y27) | https://www.tax.ny.gov/forms/withholding_cur_forms.htm |
| K21 | NJ-W4 | (1-21) (R34 Y41) | https://www.nj.gov/treasury/taxation/pdf/current/njw4.pdf |
| K22 | NJ-WT, New Jersey Income Tax Withholding Instructions | September 2025 (R34 Y42) | https://www.nj.gov/treasury/taxation/pdf/current/njwt.pdf |
| K23 | New Jersey Withholding Rate Tables | "on and after October 1, 2020" | https://www.nj.gov/treasury/taxation/pdf/withholdingtables.pdf |
| K24 | NJ-165, Employee's Certificate of Nonresidence in New Jersey | current | https://www.nj.gov/treasury/taxation/pdf/current/nj165.pdf |

Tried and not usable (HTTP 404 on 2026-12-15): https://www.tax.ny.gov/pdf/2027/inc/it2104_2027_fill_in.pdf, https://www.tax.ny.gov/pdf/2027/inc/it2104i_2027.pdf, https://www.tax.ny.gov/r/it2104i-2027 (the link printed on K16), https://www.nj.gov/treasury/taxation/businesses/withholding/index.shtml, https://www.nj.gov/treasury/taxation/employer-withholding.shtml.

## A. Employer withholding methods for 2027

### A1. Federal: Pub 15-T (2027) Worksheet 1A

Status: 2027 document published (K1). Fallback to 2026 not needed; K3 is used only for comparison.

Which W-4s the method reads, K1 page 10: "If you're an employer with an automated payroll system, use Worksheet 1A and the Percentage Method tables in this section to figure federal income tax withholding. This method works for Forms W-4 for all prior, current, and future years. This method also works for any amount of wages." K3 page 10 has the same sentence.

Worksheet 1A, K1 page 10 (2020 or later Form W-4), verbatim lines:

- "1a Enter the employee's total taxable wages this payroll period"
- "1b Enter the number of pay periods you have per year (see Table 3)" (Table 3: Semiannually 2, Quarterly 4, Monthly 12, Semimonthly 24, Biweekly 26, Weekly 52, Daily 260)
- "1c Multiply the amount on line 1a by the number on line 1b"
- "1d Enter the amount from Step 4(a) of the employee's Form W-4"
- "1e Add lines 1c and 1d"
- "1f Enter the amount from Step 4(b) of the employee's Form W-4"
- "1g If the box in Step 2 of Form W-4 is checked, enter -0-. If the box is not checked, enter $12,900 if the taxpayer is married filing jointly or $8,600 otherwise"
- "1h Add lines 1f and 1g"; line 1i, the Adjusted Annual Wage Amount, is line 1e minus line 1h, not below zero.
- Step 2 looks up line 1i in the annual table for the Step 1(c) status (standard or Step 2 checkbox column) and divides by line 1b; Step 3 subtracts Step 3 of the W-4 divided by line 1b, not below zero; Step 4 adds Step 4(c).

Every W-4 input the method reads: Step 1(c) filing status, Step 2 checkbox, Step 3 amount, Step 4(a), Step 4(b), Step 4(c) (and the exempt line). How the employer uses them, K1 page 4: "Step 3. Employers use the amount on this line as an annual reduction in the amount of withholding"; "Steps 4(a) and 4(b). Employers increase the annual amount of wages" (4(a)) and reduce it (4(b)); "Step 4(c). Employers will increase withholding by the per pay period tax amount in Step 4(c)." Step 2, K1 page 3: "If the employee checks the box in Step 2, the employer figures withholding from the 'Form W-4, Step 2, Checkbox' column". Rounding, K1 page 9: rounding to the nearest dollar is optional, and if used must be used consistently.

2027 annual tables, K1 page 12, "Standard withholding" columns (adjusted annual wage at least, tentative tax at that point, rate):

| Status | Rows |
|---|---|
| Married filing jointly | $0 0%; $20,300 $0 10%; $45,900 $2,560 12%; $124,350 $11,974 22%; $238,550 $37,098 24%; $436,950 $84,714 32%; $549,400 $120,698 35%; $813,950 $213,290.50 37% |
| Single or married filing separately | $0 0%; $8,000 $0 10%; $20,800 $1,280 12%; $60,025 $5,987 22%; $117,125 $18,549 24%; $216,325 $42,357 32%; $272,550 $60,349 35%; $669,375 $199,237.75 37% |
| Head of household | $0 0%; $16,325 $0 10%; $34,575 $1,825 12%; $85,975 $7,993 22%; $125,425 $16,672 24%; $224,625 $40,480 32%; $280,875 $58,480 35%; $677,675 $197,360 37% |

2027 "Form W-4, Step 2, Checkbox" columns:

| Status | Rows |
|---|---|
| Married filing jointly | $0 0%; $16,600 10%; $29,400 $1,280; $68,625 $5,987; $125,725 $18,549; $224,925 $42,357; $281,150 $60,349; $413,425 $106,645.25 |
| Single or married filing separately | $0 0%; $8,300 10%; $14,700 $640; $34,313 $2,993.50; $62,863 $9,274.50; $112,463 $21,178.50; $140,575 $30,174.50; $338,988 $99,618.88 |
| Head of household | $0 0%; $12,463 10%; $21,588 $912.50; $47,288 $3,996.50; $67,013 $8,336; $116,613 $20,240; $144,738 $29,240; $343,138 $98,680 |

(Rates in the checkbox columns run 10, 12, 22, 24, 32, 35, 37% as in the standard columns.)

2026 tables for comparison, K3 page 12: standard joint $19,300; $44,100 $2,480; $120,100 $11,600; $230,700 $35,932; $422,850 $82,048; $531,750 $116,896; $788,000 $206,583.50. Standard single $7,500; $19,900 $1,240; $57,900 $5,800; $113,200 $17,966; $209,275 $41,024; $263,725 $58,448; $648,100 $192,979.25. Standard head of household $15,550; $33,250 $1,770; $83,000 $7,740; $121,250 $16,155; $217,300 $39,207; $271,750 $56,631; $656,150 $191,171. Checkbox joint $16,100; $28,500 $1,240; $66,500 $5,800; $121,800 $17,966; $217,875 $41,024; $272,325 $58,448; $400,450 $103,291.75. Checkbox single $8,050; $14,250 $620; $33,250 $2,900; $60,900 $8,983; $108,938 $20,512; $136,163 $29,224; $328,350 $96,489.63. Checkbox head of household $12,075; $20,925 $885; $45,800 $3,870; $64,925 $8,077.50; $112,950 $19,603.50; $140,175 $28,315.50; $332,375 $95,585.50. Line 1g ($12,900 / $8,600) is the same in K3 and K1.

When a form takes effect, K6 page 27 (2027 draft): "Effective date of Form W-4. A Form W-4 for 2026 or earlier years remains in effect for 2027 unless the employee gives you a 2027 Form W-4." and "A Form W-4 that makes a change for the next calendar year won't take effect in the current calendar year." K7 page 26 says the same for 2026 ("A Form W-4 for 2025 or earlier years remains in effect for 2026"). K1 page 4: "Tip: At the beginning of each year, consider reminding employees to submit a new Form W-4 if they made a mid-year change ... may be underwithheld or overwithheld once their Form W-4 is applied to the next full calendar year." K6 page 28: "Your employees may not base their withholding amounts on a fixed dollar amount or percentage. However, an employee may specify a dollar amount to be withheld each pay period in addition to the amount of withholding based on filing status and other information reported on Form W-4."

K10 recent developments: Form W-4 page lists only a 10-SEPT-2025 item; Pub 15-T page says "None at this time"; Pub 505 page lists only a 29-JULY-2026 item.

### A2. New York State, New York City and Yonkers: NYS-50-T (1/27)

Status: 2027 web editions published (K11 to K13); the PDFs are still 1/26 (K14).

Why 2027 changed, K11: "General changes for 2027 The 2027 New York State (NYS) personal income tax rate schedules have been revised to reflect certain income tax rate reductions enacted under Chapter 59 of the Laws of 2025 (Part A). Accordingly, effective for payrolls made on or after January 1, 2027, employers must use the revised withholding tax tables and methods in this publication". And: "Employers should encourage employees who completed a Form IT-2104 prior to January 1, 2027, using the worksheet to calculate withholding allowances, or the charts in Part 5 or Part 6 to calculate an additional dollar amount of New York State withholding, to complete a 2027 Form IT-2104".

Method 2, Exact Calculation Method, K11 Step 1: "If the number of exemptions claimed is ten or fewer, locate the total exemption and deduction amount in Table A above, according to the payroll period and marital status claimed. (If there are more than 10 exemptions, multiply the number by the exemption amount in Table C above and add it to the deduction amount from Table B.) Subtract the total exemption and deduction amount from the wages to get net wages." The remaining steps find the line where net wages are at least column 1 and less than column 2, subtract column 3, multiply by column 4 and add column 5. Method 3 (annualized, with recapture) is named for the top incomes; the IT-2104-I chart uses $1,077,550 single and $2,155,350 married as the band edge (K17). Not worked here.

Allowance value: K11 Table C "Based on a full year exemption of $1,000": weekly $19.25, biweekly $38.50, semimonthly $41.65, monthly $83.30, annual $1,000. Table B deduction: weekly single $142.30 / married $152.90; biweekly $284.60 / $305.80; semimonthly $308.35 / $331.25; monthly $616.70 / $662.50; annual $7,400 / $7,950. Table A is B plus n times C (for example semimonthly single 1 exemption $350.00; married 3 exemptions $456.20). Tables A to C are identical to the 2026 PDF.

Annual Method 2 table, K11, single (column 4 rate, column 5 amount): .038 / 0; .043 / 323; .0505 / 461; .053 / 572; .058 / 4,109; .0694 / 5,046; .0744 / 5,799; .063 / 9,517; .1187 / 13,155; .0735 / 19,091. Married lines 6 to 12: .0647 / 5,046; .0697 / 5,748; .0792 / 9,231; .063 / 13,497; .1414 / 20,531; .0735 / 27,599; .0765 / 79,369. 2026 (K14) single: .039 / 0; .044 / 332; .0515 / 472; .054 / 586; .059 / 4,190; .0703 / 5,143; .0753 / 5,906; .064 / 9,673; .1144 / 13,369; .0735 / 19,091; married lines 6 to 12: .0657 / 5,143; .0707 / 5,855; .0801 / 9,388; .064 / 13,708; .1349 / 20,854; .0735 / 27,600; .0765 / 79,369. Line boundaries (columns 1 to 3) are identical between the years for every pay period (compared by script over weekly, biweekly, semimonthly, monthly, daily and annual). Biweekly single column 1: 0, 327, 450, 535, 3,102, 3,723, 4,140, 6,063, 8,285, 10,208.

Worked example from the publications (check of the method): semimonthly $5,000, single, 1 exemption. K11: "$165.00 × .0744 (from Column 4, line 7) = $12.28. $12.28 + $241.63 (from Column 5, line 7) = $253.91." K14 (2026): "$165.00 x 0.0753 ... = $12.43. ... $12.43 + $246.08 ... = $258.51." Exact arithmetic gives $12.4245, so the 2026 example rounds its intermediate up; the cents rule is not stated. Difference $4.60 per the publications, $4.59 exact.

New York City, K12: same method with its own tables. Table B: weekly single $96.15 / married $105.75; biweekly $192.30 / $211.50; semimonthly $208.35 / $229.15; monthly $416.70 / $458.30; annual $5,000 / $5,500. Table C $1,000 a year as for the state. Every Method 2 table equals 2026 cell for cell (script compare, and 0 differences in 18,000+ wage, frequency, status and allowance combinations). K12 has no "changes for 2027" section.

Yonkers, K13: resident, Method 2 Step 5: "Following across on the same line, add the result from Step 4 to the amount in Column 5. Multiply the result by 16.75% (0.1675). Withhold the resulting product from wages." K15 part H: "You may figure the withholding amount by simply multiplying the New York State withholding amount by 16.75% (0.1675)". Nonresident, K13: "Yonkers nonresident: 0.50% (0.0050)"; "The Yonkers nonresident earnings tax rate has not changed"; Method 7: "This method applies the tax rate of 0.50% (0.0050) to the wages remaining after the allowed exclusion is subtracted." Biweekly Table 2-B: under $154 no tax; $154 to $385 exclusion $115; $385 to $769 $77; $769 to $1,154 $38; $1,154 or more $0. Same rows in K14 (Table II-B).

IT-2104 entries the employer reads (K15 part P): "deducted in accordance with the employee's allowance certificate (New York State Form IT-2104 ... or Form IT-2104.1), and the approved withholding tables and methods". From K16: the status box (Single or Head of household; Married; Married, but withhold at higher single rate), line 1 (state and Yonkers allowances), line 2 (city allowances), lines 3, 4, 5 (extra amounts), and the city and Yonkers residence questions; from K19 the nonresident allocation percentage. K15 part P: "If you agree to withhold an additional amount, figure the amount that you would have withheld based on the number of exemptions claimed, then add the additional amount requested to this figure." K15 part Q: with a 2020 or later W-4 and no IT-2104 "the employer may use zero as the number of allowances."

New Jersey resident at a New York employer: K15 part I, "New York State personal income tax must be deducted and withheld on wages paid to New York State nonresident employees for services performed in New York State"; with work partly outside, the IT-2104.1 percentage sets the allocated share. K19: "I estimate that % of my services during the year will be performed within New York State".

### A3. New Jersey: NJ-WT percentage method

Status: no 2027 document. Latest are K22 (September 2025) and K23 ("Applicable to Wages, Salaries, and Commissions Paid on and after October 1, 2020"). Used as the 2027 method with that stated.

K22 page 24: "Withhold at Rate A If Box 1 or 3 on Line 2 (Filing Status) is checked / Withhold at Rate B If Box 2, 4 or 5 is checked and Line 3 is blank / Withhold at Rate Selected If employee completes Line 3". Allowance values: "Weekly $19.20 Biweekly $38.40 Semimonthly $41.60 Monthly $83.30 Quarterly $250 Semiannual $500 Annual $1,000". Method: "1. Multiply the proper withholding allowance (above table) by the number of exemptions claimed by the employee; 2. Subtract this amount from the wages for the period to determine wages subject to withholding; and 3. Refer to the New Jersey Withholding Rate Tables to determine the withholding amount. Wage amounts may be rounded to the nearest dollar for these calculations."

K22 page 10, what the employer reads: "The withholding tables or methods in this guide; The rate selected by the employee on Form NJ-W4; The withholding exemptions from Form NJ-W4; The employee's filing status from Form NJ-W4; Any additional amount listed on line 5 of the Form NJ-W4." and "An agreement in writing may be made between the employer and employee to have additional amounts of New Jersey tax withheld."

K23 rate tables (over, base, rate), biweekly, used in the examples:

- Rate A: $0 1.5%; $769 $12.00 + 2.0%; $1,346 $23.00 + 3.9%; $1,538 $31.00 + 6.1%; $2,885 $113.00 + 7.0%; $19,231 $1,257.00 + 9.9%; $38,462 $3,161.00 + 11.8%.
- Rate B: $0 1.5%; $769 $12.00 + 2.0%; $1,923 $35.00 + 2.7%; $2,692 $55.00 + 3.9%; $3,077 $70.00 + 6.1%; $5,769 $235.00 + 7.0%; $19,231 $1,177.00 + 9.9%; $38,462 $3,081.00 + 11.8%.
- Annual Rate A: $0 1.5%; $20,000 $300 + 2.0%; $35,000 $600 + 3.9%; $40,000 $795 + 6.1%; $75,000 $2,930 + 7.0%; $500,000 $32,680 + 9.9%; $1,000,000 $82,180 + 11.8%.
- Rates C, D and E are on K23 pages 2 to 4 in the same format; not used in the examples.

NJ resident with a New York employer, K22 page 8: "You are not obligated to withhold New Jersey Income Tax if a New Jersey resident meets all three of the following: Employed totally outside New Jersey; Subject to the withholding tax of that state; and The withholdings required by that state equal or exceed the withholdings required for New Jersey. If the employee works only part of the time out of state or the other state's withholding tax rate is lower than New Jersey's, you must withhold New Jersey taxes in addition to the other state to offset the employee's resident income tax liability." K22 page 10: "To avoid withholding too much from your employee, the amount of New Jersey Income Tax you withhold should be reduced by the amount of Income Tax you withhold for other states". Research 31 (2.1) already found NJ-W4 line 5 unsupported at a New York-only employer; nothing fetched today changes that. K24 (NJ-165) covers Pennsylvania residents ("I hereby declare, under penalties of perjury, that I am a resident of the State of Pennsylvania") and does not apply to this household.

### A4. Wage base for withholding

Federal (K6, 2027 draft; K9, 2026):

- 401(k), K6 page 52, Table "Elective employee contributions and deferrals to a plan containing a qualified cash or deferred compensation arrangement (401(k))": income tax withholding "Generally exempt, but see section 402(g) for limitation."; Social Security and Medicare "Taxable. Taxable."
- Cafeteria plan, K6 page 48: "If employee chooses a nontaxable benefit, the treatment is the same as if the benefit was provided outside the plan." Health premiums: K9 page 6 Table 2-1 lists "Accident and health benefits" as exempt from income tax withholding; dependent care assistance exempt up to $7,500; K9 page 4 cafeteria plan "including an FSA".
- HSA, K6 page 21: "HSA contributions made under a salary reduction arrangement in a section 125 cafeteria plan aren't wages and aren't subject to employment taxes or withholding." Payroll deductions to an HSA outside a cafeteria plan are not excluded by that sentence.

New York (K15):

- Part E: "Compensation that is considered as wages for federal income tax withholding purposes ... is generally considered wages for purposes of withholding New York State income tax, New York City income tax, Yonkers resident tax surcharge, and Yonkers nonresident earnings tax unless an allocation or exception is specifically required".
- Table: 401(k) "No, unless subject to federal income tax withholding."; "Public employee 414(h) retirement contributions ... Yes"; cafeteria plans "No, if the employee chooses a qualified benefit and it is not subject to federal income tax withholding. Yes, if the employee chooses cash."; "Dependent care assistance (limited to $5,000; $2,500 if married filing separately) ... No, unless federal income tax withholding is required." (K15 still prints $5,000, against $7,500 federal in K9; not resolved here.) HSA is not listed; part E makes it follow federal.

New Jersey (K22 page 6):

- Subject: "Employee contributions to retirement plans other than a 401(k) in the year they are made"; "401(k) contributions that exceed the federal limit"; "Amounts an employee takes out of cafeteria plans even if the employee elects to receive benefits rather than cash".
- Not subject: "401(k) contributions up to the federal limit"; "Cafeteria plans that require a portion of the employee's benefit dollars be used to purchase certain benefits (commonly a minimum level of medical, life insurance, and/or long-term disability coverage)"; "Medical Savings Account (IRC Section 220, Archer MSA) contributions excludable for federal purposes".
- HSA (section 223) and health FSA are not named in K22. Research 12 covers New Jersey HSA treatment on the return; the withholding base is unverified here.

## B. Can the 2027 change be computed from W, P0, P1 and pay frequency alone?

No, for federal, New York State, New York City, Yonkers resident and New Jersey. Yes for Yonkers nonresident (at full-time pay above the last exclusion line). Details per tax.

General shape. Each method is withholding = T(wages minus offset) plus constant, floored at 0, where T is the period table. A constant per paycheck cancels out of the change from P0 to P1; an offset (an amount taken off wages before the table) does not, because it decides which table row applies. So the change from P0 to P1 is exact from the marginal rate alone only while both P0 and P1 (after the offset) fall on the same row of the same schedule and no floor is hit. The year change (2026 tables to 2027 tables) depends on the row too.

### B1. Federal

B1.1 Constants and schedule changers. Constant per paycheck: Step 4(c) (added after the table) and Step 3 (subtracted after the table, but floored: "not below zero"; it is a constant only while the tentative withholding stays above Step 3 divided by periods). Offsets: Step 4(a) and Step 4(b) (annual wage adjustments before the table). Schedule changers: Step 1(c) status and the Step 2 box (the box also drops line 1g to 0).

B1.2 Minimum extra facts: Step 1(c) status, Step 2 box, and Steps 3, 4(a), 4(b), 4(c) (or "all blank"). With all four blank and status and box known, the adjusted annual wage is the table's inverse of W times periods, so the remaining year-change is exact. If any of Steps 3, 4(a), 4(b), 4(c) is unknown, W at one pay cannot separate an offset from a constant.

B1.3 Ambiguity example (2026 tables, single, standard, biweekly, P0 = $52,000): form A, Steps 3 and 4 blank: $156.15. Form B, Step 4(b) $20,000 and Step 4(c) $92.30: $63.85 + $92.30 = $156.15. Same W. At P1 = $78,000: A $320.38, B $276.15 (difference $44.23 a paycheck); at P1 = $104,000: A $540.38, B $463.45 (difference $76.93).

B1.4 Same pay, same form, 2027 minus 2026 per biweekly paycheck (Steps 3 and 4 blank):

| Annual pay | Joint | Joint, box | Single | Single, box | Head of household | Head, box |
|---|---|---|---|---|---|---|
| 20,000 | 0.00 | -1.92 | -1.92 | -1.30 | 0.00 | -1.49 |
| 40,000 | -3.85 | -2.62 | -2.62 | -5.39 | -2.98 | -2.01 |
| 60,000 | -5.23 | -2.62 | -2.62 | -5.39 | -4.00 | -7.73 |
| 100,000 | -5.23 | -10.79 | -10.79 | -6.91 | -15.44 | -9.33 |
| 150,000 | -21.58 | -13.81 | -13.81 | -22.84 | -18.66 | -25.87 |
| 300,000 | -27.62 | -45.68 | -45.68 | -22.84 | -51.72 | -25.87 |
| 500,000 | -71.00 | -55.66 | -45.69 | -31.03 | -51.72 | -34.15 |
| 1,000,000 | -111.33 | -55.67 | -62.05 | -31.04 | -68.28 | -34.14 |

So 2026 withholding does not carry over: the 2027 employer takes out less at the same pay (never more in this grid), by about $0 to $111 a biweekly paycheck. Using W as the 2027 withholding overstates 2027 withholding by that amount times 26.

B1.5 Worked examples (2027 tables, exact cents, no rounding option):

1. Single, standard, Steps 3 and 4 blank, biweekly, $60,000 to $66,000. Adjusted wage 2026 $51,400: tax $5,020, W = $193.08. 2027 at $60,000: $4,952 / 26 = $190.46. 2027 at $66,000: adjusted $57,400, tax $5,672, $218.15. Change against W: +$25.07 a paycheck; marginal-rate shortcut (12% of $230.77) gives $27.69, wrong by the table shift.
2. Joint, standard, Step 3 $4,600, Step 4(c) $50, semimonthly, $120,000 unchanged. Adjusted $107,100: 2026 tax $10,040, W = 10,040/24 − 4,600/24 + 50 = $276.67. 2027 tax $9,904: $271.00. Change −$5.67 a paycheck with no pay change.
3. Joint, Step 2 box, Step 4(b) $10,000, monthly, $150,000 to $180,000. 2026 adjusted $140,000: tax $22,334, W = $1,861.17. 2027 at $150,000: $21,975 / 12 = $1,831.25. 2027 at $180,000: adjusted $170,000, tax $29,175, $2,431.25. Change +$570.08 a paycheck.

### B2. New York State

B2.1 Constants and schedule changers. Constant: line 3 (K15 part P adds it after the table). Offset: line 1 allowances ($1,000 a year each, Table C). Schedule changer: the status box (Married uses the married tables; Single or Head of household and "Married, but withhold at higher single rate" both use the single tables; K17 says married couples with combined wages under $107,650 "should each mark an X in the Married, but withhold at higher single rate box"). Also the IT-2104.1 allocation percentage for a nonresident (multiplies the wages).

B2.2 Minimum extra facts: status box, line 1, line 3; for a New Jersey resident, the IT-2104.1 New York percentage if not 100%.

B2.3 Derivation from W and P0: with line 3 known to be 0, status and allowances are often identifiable from exact cents (biweekly $80,000: single 0 to 14 allowances give $144.44, $142.36, ..., $115.33; married give $143.29, ..., $114.18; no collision in that list). With line 3 unknown it fails: single 0 allowances, line 3 $0 gives $144.44 (2026); single 7 allowances, line 3 $14.56 gives $144.44 too. 2027 at the same pay: $141.64 against $141.91 (differ $0.27, because the 2027 rate change acts on net wages); at $120,000: $237.23 against $232.12 (differ $5.11, rows crossed). For a Yonkers resident, line 3 is recoverable: Yonkers withholding is 16.75% of the state amount before line 3 (K13; research 31 2.3), so line 3 = state withholding minus Yonkers withholding / 0.1675.

B2.4 Same pay, same IT-2104 (0 allowances, line 3 $0), 2027 minus 2026 per paycheck:

| Annual pay | Weekly S / M | Biweekly S / M | Semimonthly S / M | Monthly S / M |
|---|---|---|---|---|
| 30,000 | -0.44 / -0.43 | -0.87 / -0.85 | -0.95 / -0.93 | -1.89 / -1.84 |
| 75,000 | -1.30 / -1.29 | -2.60 / -2.59 | -2.82 / -2.81 | -5.64 / -5.59 |
| 150,000 | -2.67 / -2.72 | -5.32 / -5.44 | -5.77 / -5.90 | -11.54 / -11.78 |
| 200,000 | -3.67 / -3.62 | -7.34 / -7.23 | -7.95 / -7.83 | -15.92 / -15.66 |
| 300,000 | 0.00 / -5.61 | 0.00 / -11.20 | 0.00 / -12.14 | 0.00 / -24.28 |
| 500,000 | 0.00 / -0.02 | 0.00 / -0.04 | 0.00 / -0.04 | 0.00 / -0.08 |

(S single tables, M married. Zero at the top single rows because the 10th line, .0735 / 19,091, is the same in both years.)

B2.5 Worked examples:

1. Single, 0 allowances, biweekly, $60,000 to $66,000: W 2026 $102.90; 2027 at $60,000 $100.87; 2027 at $66,000 $113.10; change +$10.20.
2. Married, 2 allowances, semimonthly, $120,000 unchanged: W $251.06; 2027 $246.50; change −$4.56.
3. Married, but withhold at higher single rate (single tables), 1 allowance, monthly, $150,000 to $180,000: W $705.19; 2027 at $150,000 $693.73; at $180,000 $866.29; change +$161.10.

### B3. New York City

Same structure as B2 with line 2 (offset), line 4 (constant) and the status box. Tables unchanged, so with pay unchanged 2027 equals 2026 exactly. Examples (same households as B2.5, line 2 equal to line 1): (1) $77.99, then $87.62 at $66,000, +$9.63; (2) $186.14 unchanged, $0.00; (3) $483.83, then $590.08 at $180,000, +$106.25.

### B4. Yonkers

Resident: 16.75% of B2 before line 3; line 5 is the constant; the same facts as B2 (minus line 3). Examples (B2.5 households): (1) $17.24 in 2026, $18.94 in 2027 at $66,000; (2) $42.05 to $41.29 at unchanged pay; (3) $118.12 to $145.10. Nonresident: 0.50% of (wages minus exclusion), exclusion $0 from $1,154 biweekly ($30,004 a year); above that the change is exactly 0.005 × (P1 − P0) / periods and 2027 equals 2026; examples: biweekly $60,000: $11.54 both years; $66,000: $12.69; weekly $200 (K13 Example 2): ($200 − $38) × 0.005 = $0.81. Extra fact: the IT-2104.1 Yonkers percentage if work is partly outside Yonkers.

### B5. New Jersey

B5.1 Constants and schedule changers. Constant: line 5. Offset: line 4 allowances. Schedule changer: rate letter (Rate A for line 2 box 1 or 3; Rate B for box 2, 4 or 5 with line 3 blank; the line 3 letter otherwise).

B5.2 Minimum extra facts: the rate letter actually used (line 2 box and line 3), line 4, line 5; and for a New Jersey resident paid by a New York employer, whether the employer withholds New Jersey tax at all and whether it reduces it by the New York amount (K22 page 10), which no form shows.

B5.3 With pay unchanged 2027 equals 2026 (same tables). Examples, biweekly:

1. Rate A, 0 allowances, $60,000 to $66,000: $77.95, then $92.03; +$14.08.
2. Rate B, 2 allowances, $120,000 unchanged: $159.16 both years.
3. Rate B, 0 allowances, $150,000 to $180,000: $235.02, then $315.79; +$80.77.

B5.4 The K22 page 8 test under 2027 tables (biweekly, 0 allowances, New Jersey Rate A against New York State single tables; Rate B against married; pay in $500 steps from $5,000 to $1,000,000): New Jersey's table amount is higher than New York's at single $5,000 to $12,000 and $622,000 and up in 2026; in 2027 also at $205,000 to $225,000. Married: $5,000 to $12,500 (2026) or $13,000 (2027), and $725,000 and up. Where New Jersey is higher, K22 page 8 says a New Jersey employer "must withhold New Jersey taxes in addition to the other state". Whether a New York-only employer does this is not stated in any New York source fetched (K15 part P only covers New York residents).

## C. Exact form fields

### C1. Federal Form W-4

Fields, K4 (2027 draft) page 2 and K5 (2026) page 1, identical wording on Step 4(c): "(c) Extra withholding. Enter any additional tax you want withheld each pay period . . 4(c) $". Step 3, K4: "(a) Multiply the number of qualifying children under age 17 by $2,300 ... 3(a) $ (b) Multiply the number of other dependents by $500 . . 3(b) $ If you do not expect to claim any other credits, add the amounts from Steps 3(a) and 3(b) and enter the total here. Otherwise, use the Credits Worksheet on pages 5 and 6 3 $". K5: "$2,200" for 3(a).

C1.1 Increase: Step 4(c). K4 page 5: "Step 4(c). Enter in this step any additional tax you want withheld from your pay each pay period, including any amounts from the Multiple Jobs Worksheet, line 4. Entering an amount here will reduce your paycheck and will either increase your refund or reduce any amount of tax that you owe." K8 page 18 (2026 edition), for withholding "figured based on a 2026 Form W-4": "Complete your new 2026 Form W-4 through Step 4(b) in the same way you completed your previous Form W-4. Add the amount, if any, on Step 4(c) of your previous Form W-4 to the amount on line 6 of Worksheet 1-5 above and enter the result on Step 4(c) of your new Form W-4." Exact per K1 page 4 (added per pay period). Other increase routes the form defines: Step 2 box, a Step 4(a) amount, lowering Step 3 or 4(b); none is described as an adjustment route.

C1.2 Decrease: Step 3. K8 page 18: "How do you decrease your withholding? Complete Steps 1, 2(c), 4(a), 4(b), and 4(c) in the same way as you completed your previous Form W-4. Add the amount, if any, on Step 3 of your previous Form W-4 to the product of line 6 of Worksheet 1-5 multiplied by the total number of paydays in 2026 and enter the result on Step 3 of your new Form W-4." Exact per K1 page 4 while not floored at zero.

C1.3 Lowering Step 4(c): no document fetched describes it as a decrease route; K8's decrease instruction keeps Step 4(c) "in the same way". Its effect is exact by K1 page 4 (the employer adds whatever Step 4(c) holds), as long as the reduction is not more than the amount already there. Status: mechanically exact, not an IRS-described route.

C1.4 Re-check of spec 18.9 / P15. The spec's first missing claim was that a 2026 Form W-4 still sets 2027 withholding and that Worksheet 1A reads it: now supported by K6 page 27 (draft) and K1 page 10 (final location). The second, that Pub 505's decrease method carries into 2027: still not supported; K8's draft slot holds the 2026 edition and K10 shows no 2027 item. The 2027 draft W-4 (K4) frames Step 3 as "Credits" with a Credits Worksheet and does not describe entering an extra decrease amount. So the ruling "Step 3 route not shown for 2027" stands; its first reason can be dropped.

### C2. IT-2104 (2027, K16)

Fields verbatim: "1 Total number of allowances you are claiming for New York State and Yonkers, if applicable (from line 19, if using worksheet)"; "2 Total number of allowances for New York City (from line 31, if using worksheet)"; "Use lines 3, 4, and 5 to have additional withholding per pay period under special agreement with your employer. 3 New York State amount 4 New York City amount 5 Yonkers amount"; boxes "Single or Head of household", "Married", "Married, but withhold at higher single rate". Certification: "I certify that I am entitled to the number of withholding allowances claimed on this certificate." "Penalty – A penalty of $500 may be imposed for any false statement you make that decreases the amount of money you have withheld from your wages." "Remember to review this form once a year and update it if needed."

Increase: lines 3, 4, 5 (constant per paycheck, K15 part P); K17: "If you want more tax withheld, you may claim fewer allowances." Negative allowances, K17: "New York State (line 3): an additional $1.85 of tax withheld per week; New York City (line 4): an additional $0.80 of tax withheld per week; Yonkers residents (line 5): an additional 16.75% (0.1675) of the New York State amount"; "if you are paid biweekly, you must double the amounts you calculated."

Decrease: lowering an existing line 3, 4 or 5 amount (exact). More allowances only up to entitlement (certification above; research 31 1.2). K17 2027 thresholds: $107,650 and $2,263,265 (charts in Parts 5 and 6, weekly amounts).

IT-2104.1 (K19): Part 1 "I estimate that % of my services during the year will be performed within New York State"; Part 3 the same for Yonkers. "A penalty of $500 may be imposed for furnishing false information that decreases the withholding amount." Not an adjustment route; it sets the base.

### C3. NJ-W4 (1-21, K21)

Fields verbatim: "2. Filing Status: (Check only one box) 1. Single 2. Married/Civil Union Couple Joint 3. Married/Civil Union Partner Separate 4. Head of Household 5. Qualifying Widow(er)/Surviving Civil Union Partner"; "3. If you have chosen to use the chart from instruction A, enter the appropriate letter here"; "4. Total number of allowances you are claiming (see instructions)"; "5. Additional amount you want deducted from each pay"; "7. Under penalties of perjury, I certify that I am entitled to the number of withholding allowances claimed on this certificate or entitled to claim exempt status."

Instructions: "Line 4 Enter the number of allowances you are claiming. Entering a number on this line will decrease the amount of withholding and could result in an underpayment on your return." "Line 5 Enter the amount of additional withholdings you want deducted from each pay." Instruction A: "This chart is designed to increase withholdings on your wages ... If you need additional withholdings for other income or wages, use Line 5 on the NJ-W4." "NOTE: If your income situation substantially increases (or decreases) in the future, you should resubmit a revised NJ-W4 to your employer."

Increase: line 5 (exact constant); line 3 letter from the wage chart (changes the schedule); fewer allowances. Decrease: lowering an existing line 5 (exact); a different line 3 letter only as the wage chart gives it; more allowances only up to entitlement.

## D. Open questions and unverified items

1. W, the full-year 2026 withholding, includes supplemental pay (bonuses at flat rates), mid-year form changes and raises; a per-paycheck W from the latest stub avoids that but is still subject to B1 to B5.
2. Federal 2027 Pub 505 not published (K8 draft slot is 2026). Spec 18.9 Step 3 ruling stands for that reason only.
3. K1 at the final URL carries IRS proof marks; numbers equal the draft slot K2. Not known whether a clean reprint will follow.
4. W-4 2027 is a draft (K4); Pub 15 2027 is a draft (K6).
5. New York cents rule for Method 2 intermediates not stated (2026 example rounds $12.4245 to $12.43). Closed by the publications' other examples (E2): nearest cent, half up; the 2026 figure is a dispute.
6. NYS-50 (K15) prints the dependent care limit as $5,000 against $7,500 federal (K9); not resolved.
7. New Jersey: no 2027 NJ-WT or tables; HSA and health FSA withholding base not named in K22; the "Amounts an employee takes out of cafeteria plans" line and the "Cafeteria plans that require..." line are not reconciled here.
8. Whether a New York-only employer withholds New Jersey tax for a New Jersey resident where New Jersey's table amount is higher (B5.4) is not answered by any source fetched.
9. NYS Method 3 (top incomes) not worked. Closed: K11 and K14 print it in full (E1).
10. URLs that failed: listed under section 1.

## E. Follow-up for `docs/spec.md` section 19 (2026-12-15)

Read again from the files fetched for this research (K11 to K14, K19, K22, K23), plus one search; no new document. Section 19 of the spec rests on these quotes.

E1. **Method 3 (top incomes).** K11: "Method 3: Top Income Tax Rates Method, Single and Married Instructions. Step 1: Using the net wage amount as calculated in Step 1 of Method 2, determine annualized wages by multiplying the net wage amount by the number of payroll periods in the year (for example, 52, 26, 24, 12). Note: If this annualized amount is less than the minimum amount on line 1, use the line 1 minimum as annualized net wages. Step 2: Locate the table below for the appropriate marital status. Find the line on which annualized net wages from Step 1 fall between the amounts in Columns 1 and 2. Step 3: Multiply the amount of annualized net wages from Step 1 by the decimal in Column 3. Step 4: Divide the amount from Step 3 by the number of pay periods in the year. This is the amount to withhold from wages." Single table: $1,077,550 to $5,000,000 0.1045; 5,000,000 to 25,000,000 0.1110; 25,000,000 and over 0.1170. Married: the same from $2,155,350. K14 page 22 (2026) prints the same steps and the same six numbers. Method 2 notes: "If the annualized amount of net wages is at least $1,077,550 [married $2,155,350], then you must use Method 3"; each table's last line reads "Use Method 3 Top Income Tax Rates Method" from column 1 of 20,722 / 41,444 / 44,898 / 89,796 (single weekly, biweekly, semimonthly, monthly) and 41,449 / 82,898 / 89,806 / 179,613 (married), the same in K14 ("11 $41,444 & over Use Method III", page 17). Yonkers, K13: "Step 4: Divide the amount from Step 3 by the number of pay periods in the year. Multiply the result by 16.75% (0.1675). Withhold the resulting product from wages." New York City (K12) has no Method 3. Note the two edges differ: 41,444 x 26 = 1,077,544 but 44,898 x 24 = 1,077,552.

E2. **Cents.** No NYS-50-T or NYS-50 sentence states a cent rule (searched for "round", "nearest", "cent" in K11 to K15). The examples:
- K11 (2027): "$36.95 × .0430 ... = $1.59" (1.58885); "$165.00 × .0744 ... = $12.28" (12.276); "$27,016.40 × .0735 ... = $1,985.71" (1,985.7054); "$107.85 × .0630 ... = $6.79" (6.79455); married "$7.10 × .0430 ... = $0.31", "$58.80 × .0697 ... = $4.10" (4.09836), "$17,987.60 × .0735 ... = $1,322.09", "$105.70 × .0792 ... = $8.37" (8.37144). All nearest cent.
- K12 (2027): "$2,250 × 0.0425 (from Column 4, line 6) = $95.63" (exactly 95.625, a half, rounded up); "$79.10 × 0.0325 ... = $2.57", "$44,333.40 × 0.0425 ... = $1,884.17", "$492.05 × 0.0425 ... = $20.91", "$50.25 × 0.0325 ... = $1.63", "$2,145.90 × 0.0425 ... = $91.20", "$44,291.80 × 0.0425 ... = $1,882.40", "$490.15 × 0.0425 ... = $20.83". All nearest cent.
- K13 Method 7: "Step 3: $275 × 0.0050 = $1.38" (1.375, a half, up); "$162 × 0.0050 = $0.81".
- K13 resident: "$7.80 × .1675 = $1.31", "$43.39 × .1675 = $7.27" (7.267825), "$6.52 × .1675 = $1.09", "$243.60 × .1675 = $40.80", "$3,622.01 × .1675 = $606.69" (606.686675): nearest cent. Disputes: "$165.00 × .0744 ... = $12.27" (K11's own example prints $12.28) and "$3,576.63 × .1675 = $599.08" (599.085525).
- K14 (2026), pages 16 and 18: "$36.95 x 0.0440 ... = $1.63" (1.6258), "$107.85 x 0.0640 ... = $6.90" (6.9024), "$7.10 x 0.0440 ... = $0.31", "$105.70 x 0.0801 ... = $8.47" (8.46657), "$27,016.40 x 0.0735 ... = $1,985.71", "$17,987.60 x 0.0735 ... = $1,322.09": nearest cent. Disputes: "$165.00 x 0.0753 ... = $12.43" (12.4245) and "$58.80 x 0.070 (from column 4, line 7) = $4.15" (the table's column 4 is .0707: 4.15716).
- K22 page 25 (NJ-WT, "Examples of Percentage Method Calculations", printed as an image; read from the page rendered on 2026-12-15): Rate A weekly, one allowance: wages $300.00, $700.00, $1,200.00; "Amount subject to withholding" 280.80, 680.80, 1,180.80; withholding $4.21 (280.80 x 1.5% = 4.212), $11.84 (11.54 + .30, 7.80 x 3.9% = 0.3042), $40.40 (15.28 + 25.12, 411.80 x 6.1% = 25.1198). Rate B weekly, three allowances: $375.00, $950.00, $1,400.00; 317.40, 892.40, 1,342.40; $4.76 (4.761), $15.93 (5.76 + 10.17, 508.40 x 2.0% = 10.168), $27.60 (17.30 + 10.30, 381.40 x 2.7% = 10.2978). Nearest cent each time. The brackets in these examples ($384, $961, $5.76, $15.28, $17.30) are an older edition than K23 (K23 weekly: 385, 962, 5.77, 15.29, 17.31).
- Federal: K1 page 9 "Rounding" (quoted in A1 in part): "To figure the income tax to withhold, you may reduce the last digit of the wages to zero, or figure the wages to the nearest dollar. You may also round the tax for the pay period to the nearest dollar. If rounding is used, it must be used consistently. Withheld tax amounts should be rounded to the nearest whole dollar by dropping amounts under 50 cents and increasing amounts from 50 to 99 cents to the next dollar." No cent rule for lines 2h, 3b, 3c.

E3. **"Married, but withhold at higher single rate".** No employer-side text in K11 to K15 (searched "higher single"). A search of tax.ny.gov on 2026-12-15 ("withhold at higher single rate" employer single withholding table IT-2104) returned only IT-2104 and IT-2104-I pages; K17's only use is "you should each mark an X in the Married, but withhold at higher single rate box". Whether the employer applies the single Table B deduction is not stated.

E4. **Tables A, B, C.** K11 Table A equals Table B plus n times Table C in every cell for n = 0 to 10 and every pay period (for example semimonthly single 3: 308.35 + 3 x 41.65 = 433.30; monthly married 5: 662.50 + 5 x 83.30 = 1,079.00); K12 the same with the city Table B. Method 2 column headings: "At least", "But less than" (K11, K14); column 3 equals column 1 on every line of every table (script check over all four pay periods, both statuses, both years, state and city).

E5. **Yonkers nonresident Method 7** (K13): "This method applies the tax rate of 0.50% (0.0050) to the wages remaining after the allowed exclusion is subtracted." "Step 1: Find the proper table ... Find the line on which the amount of gross wages is equal to at least column 1 and less than column 2. If the wages are found on line 1, there is no withholding". Tables 2-A to 2-D (weekly, biweekly, semimonthly, monthly): line edges and exemption amounts as quoted in A2 for biweekly, and weekly 0 / 77 / 192 / 385 / 577 with 58 / 38 / 19 / 0; semimonthly 0 / 167 / 417 / 833 / 1,250 with 125 / 83 / 42 / 0; monthly 0 / 333 / 833 / 1,667 / 2,500 with 250 / 167 / 83 / 0. Method 8 (annualized) is also given: "This is the recommended method when the pay is steady".

E6. **IT-2104.1 allocation** (K19): "Employer: You must withhold the applicable amount of New York State, New York City, or Yonkers tax from wages (or from the percentage of wages shown above) paid to employees who file this certificate." So the percentage applies to wages before the tables. The cent rounding of wages times the percentage is not stated.

E7. **New Jersey rate tables** (K23), all five rates for weekly, biweekly, semimonthly and monthly pay, read by script from the PDF text and checked: each row's "Of Excess Over" equals its "Over"; each base amount is within $0.81 of the previous row continued to the edge (the per-period tables are rounded). Spec 19.11.6 prints every row.
