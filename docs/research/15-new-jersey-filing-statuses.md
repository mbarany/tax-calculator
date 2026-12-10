# 15. New Jersey resident return (NJ-1040) by filing status: Single, Head of household, Married filing separately (with joint for comparison), Tax Years 2025 and 2026

Researched 2026-12-10. Every quote below was fetched in this session from the URL given with it (client sent a generic user agent, no personal data). Where something could not be fetched or found, the text says "not found" and what was tried. Nothing is filled in from memory.

Abbreviations used only in this file's tables: S = Single (NJ status 1), MFJ = Married/CU couple, filing joint return (status 2), MFS = Married/CU partner, filing separate return (status 3), HOH = Head of household (status 4). "Official" = the number is printed in a quoted official text. "Arith" = my arithmetic from official inputs. "Computed check" = my program run over the official tax table text (section C1).

## Answer

1. **Status choice.** New Jersey status must match the federal status (S1, S2, S5). Exceptions that matter: civil union partners must use a married status even if federally single (S5); a resident married to a full-year nonresident may file MFS in New Jersey even when filing a joint federal return (S1, S5). New Jersey has no own head of household test: it is "the requirements to file as head of household for federal purposes" (S1, S13), plus a nonresident alien exception (S5, S13).
2. **Rates.** Two schedules only. Table A: Single and MFS. Table B: MFJ, HOH and Qualifying widow(er). Same in 2025 and 2026 (S1, S2, S13). Tax Table below $100,000 of line 42, schedule at $100,000 and above; the table has two columns, "1 or 3" and "2, 4, or 5" (S1, S2). The "1 or 3" column equals Table A at each row's midpoint, rounded half-up, on all 2,000 rows in both years (C1); the MFJ/HOH column has the known 100 off-by-one rows between $70,000 and $80,000 (C1), so HOH inherits that quirk.
3. **No-tax threshold.** Line 29 gross income of $10,000 or less for Single and MFS, $20,000 or less for MFJ, HOH and Qualifying widow(er), both years (S1, S2, S7, S13). MFS has its own subsection in the statute (54A:2-4 c), also $10,000.
4. **Exemptions.** $1,000 self for every status; $1,000 spouse only on a joint return; $1,500 per dependent child and per other dependent who "qualifies as your dependent for federal tax purposes"; $1,000 extra per dependent college student under 22 (S1, S2, S7, S16). So the parent who claims a child federally claims the child in New Jersey; New Jersey has no own split rule (not found).
5. **Property tax.** Eligibility needs line 29 above the status threshold ($10,000 S/MFS, $20,000 HOH/MFJ) (S1, S8). Deduction up to $15,000, credit $50, for S, HOH, MFJ. MFS who shared the main home: line 40a is one-half of the taxes, the cap is $7,500 and the credit and the compare-step threshold are $25 (S1, S2, S6). The line 56 text and the statute say $25 for any MFS, the worksheets say $25 only when the spouses shared the main home: a conflict (open question 1).
6. **NJ-COJ.** No step depends on status except that the tax on line 7 uses the filer's own table and Worksheet I uses $25 instead of $50 for MFS sharing a home (S1, S4).
7. **Family credits.** NJEITC 40% of the federal credit for every status; MFS only with a qualifying child who lived with the filer more than half the year and living apart from the spouse the last six months (S1, S2); the statute itself still says a married claimant must file jointly unless HOH (S17), so the instructions are more generous than the statute text (open question 3). NJ child tax credit: Single, HOH, MFJ eligible, MFS not (S1, S2, S9, S11); same $80,000 limit and same per-child amounts for every status; 2026 amounts raised by P.L.2026, c.26 (S11). NJ child and dependent care credit: same percentage bands and $150,000 limit for every status (S10, S12); MFS only when the federal rules allow it (S1, S12).
8. **Wages, interest, dividends, gains.** No status-dependent rule found on lines 15 to 19 in either booklet (section 8). Status-dependent amounts that exist but are outside the calculator's scope: pension exclusion ($100,000 / $75,000 / $50,000), special exclusion ($6,000 / $3,000), shared responsibility payment threshold, Wounded Warrior caregivers limit (section 9).
9. **2026.** The Division's 2026 NJ-1040 booklet and form are published (S1, S3). The only 2026 change found that touches these items is the higher NJ child tax credit (S11). No enacted 2026 change to rates, thresholds, exemptions or the property tax benefit was found (S18); several introduced bills would change them from 2027 or later (S13 to S17).

## Sources and verbatim quotes

### S1. 2026 NJ-1040 Instructions booklet (I-2026)

https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf (page headers read "2026 Form NJ-1040"; due date "April 15, 2027"). Page numbers below are booklet page numbers.

**Filing threshold (page 3, "Do You Have to File a New Jersey Income Tax Return?")**

> "You are required to file a return if – your filing status is: and your gross income from everywhere for the entire year was more than the filing threshold: Single / Married/CU partner, filing separate return $10,000 / Married/CU couple, filing joint return / Head of household / Qualifying widow(er)/surviving CU partner $20,000"

**Filing status (page 6, "Lines 1–5 – Filing Status")**

> "In general, you must use the same filing status as you do for federal purposes. Fill in only one oval."

> "Single. Your filing status is single if you were not married or a partner in a civil union on the last day of the tax year, and you do not qualify to file head of household or qualifying widow(er)/surviving CU partner."

> "Married/Civil Union Couples. If you are married and file a joint federal return, you must also file a joint New Jersey return. If you file separate federal returns, you must also file separate State returns. However, if you are a partner in a civil union, your filing status for New Jersey may not match your federal filing status."

> "If one spouse was a nonresident during the entire tax year and the other spouse was a resident during any part of the tax year, the resident can file a separate New Jersey return. The resident calculates income and exemptions as if a federal married, filing separate return had been filed. You have the option of filing a joint return, but in that case, your joint income would be taxed as if you both were residents."

> "Note: You can file jointly or separately only if you were married or a partner in a civil union on the last day of the tax year."

> "Head of Household. You can use this filing status if you meet the requirements to file as head of household for federal purposes. Visit the IRS website at irs.gov for more information."

> "Qualifying Widow(er)/Surviving CU Partner. You can use this filing status if your spouse died in 2024 or 2025 and you meet the requirements to file as Qualifying Surviving Spouse for federal purposes."

> "Civil Unions. Partners in a civil union must file their New Jersey Income Tax returns using the same filing statuses as spouses under New Jersey Gross Income Tax Law. If you are a partner in a civil union, your New Jersey filing status may not match your federal filing status. For more information, see GIT-4, Filing Status."

**Exemptions (pages 6 and 7)**

> "Line 6 – Regular Exemptions You can claim a $1,000 exemption for yourself and your spouse/CU partner (if filing a joint return) or your domestic partner."

> "Note: The domestic partnership must be registered in New Jersey by the last day of the tax year. You can only claim your domestic partner if they do not file a New Jersey return."

> "Line 7 – Senior 65+ You can claim a $1,000 exemption if you were 65 or older on the last day of the tax year (born in 1961 or earlier). If you are filing jointly, your spouse can take a $1,000 exemption if they were 65 or older on the last day of the tax year."

> "Line 8 – Blind or Disabled You can claim a $1,000 exemption if you were blind or disabled on the last day of the tax year. If you are filing jointly, your spouse can take a $1,000 exemption if they were blind or disabled on the last day of the tax year."

> "Line 9 – Veteran Exemptions You can claim a $6,000 exemption if you are a military veteran ... If you are filing jointly, your spouse can also take this exemption if they are a military veteran who meets the requirements."

> "Line 10 – Qualified Dependent Children You can claim a $1,500 exemption for each child who qualifies as your dependent for federal tax purposes."

> "Line 11 – Other Dependents You can claim a $1,500 exemption for each other dependent who qualifies as your dependent for federal tax purposes."

> "Line 12 – Dependents Attending Colleges You can claim an additional $1,000 exemption for each dependent student if all the requirements below are met. You cannot claim this exemption for yourself, your spouse, or your domestic partner. • Student must be claimed as a dependent on line 10 or 11. • Student must be under age 22 on the last day of the tax year (born 2005 or later). • Student must attend full-time. ... • You must have paid one-half or more of the tuition and maintenance costs for the student."

> "Line 13 – Total Exemption Amount Add the amounts on lines 6 through 12 and enter the total."

**Rounding (page 4)**

> "Round amounts of 50 cents or more up to the next whole dollar. For example, $26.78 becomes $27.00. Round amounts of less than 50 cents down to the next whole dollar. For example, $13.45 becomes $13.00. Round the total, not the amounts used to calculate the total."

**Line 29 and the filing threshold (page 20)**

> "Line 29 – New Jersey Gross Income Subtract line 28c from line 27 and enter the result. If zero or less, make no entry. Required to file a return You are required to file a return if your income on line 29 is more than the filing threshold: • $20,000 Married filing jointly, Head of Household, or Qualified Widow(er); • $10,000 Single or married/CU partner filing separate return."

**Property tax deduction/credit (pages 24 to 30)**

> "Married, Filing Separately. If you and your spouse file separate returns, the combined deduction amounts cannot exceed the amounts shown on page 24." (This sits under lines 37a to 37c, the college deductions, page 25.)

Eligibility (page 25):

> "• Your income on line 29 is more than the filing threshold amount for your filing status (see page 3). If you (and/or your spouse if filing jointly) were 65 or older or blind or disabled on the last day of the tax year and you were not required to file a return, see "Seniors or Blind/Disabled Persons Not Required to File Form NJ-1040" below."

> "Seniors or Blind/Disabled Persons Not Required to File Form NJ-1040 If you (or your spouse if filing jointly) were 65 or older or blind or disabled on the last day of the tax year, and your income on line 29 is $20,000 or less ($10,000 if filing status is single or married/CU partner, filing separate return), and you met the eligibility requirements, you qualify for a Property Tax Credit."

Line 40a (page 26):

> "Homeowners Enter the amount of property taxes due and paid to the municipality on your main home for 2026. Married, Filing Separately. If you and your spouse file separate returns but maintained the same main home, enter on line 40a only one-half of the property taxes (one-half of 18% of rent) due and paid."

Worksheet G, line 10 (page 27):

> "10. Add line 4 and line 9. Enter the total here and on line 40a, Form NJ-1040. If your filing status is married/CU partner, filing separate return and both you and your spouse maintained the same main home, use one-half of this amount when completing line 40a."

Worksheet G column b (page 26): "Enter the share (percentage) of this property you (and your spouse) owned."

Line 41 (page 28):

> "Line 41 – Property Tax Deduction If you met the eligibility requirements on page 25, you can take either a Property Tax Deduction of up to $15,000 ($7,500 if you and your spouse file separate returns but maintained the same main home) or a Property Tax Credit."

> "There are two ways to determine whether you will get a greater benefit by taking a deduction on line 41 or a credit on line 56. If you: • Are not claiming a credit for taxes paid to other jurisdictions, complete Worksheet H; • Are claiming a credit for taxes paid to other jurisdictions, first complete lines 1 and 2 of Worksheet H. Then complete Schedule NJ-COJ and Worksheet I."

Worksheet H (page 29), full text of the status-dependent lines:

> "2. Property Tax Deduction. Is the amount on line 1 of this worksheet $15,000 or more ($7,500 or more if you and your spouse file separate returns but maintained the same main home)? Yes. Enter $15,000 ($7,500 if you and your spouse file separate returns but maintained the same main home). No. Enter the amount from line 1."

> "3. Taxable Income (From line 39 of Form NJ-1040) ... 4. Property Tax Deduction (From line 2 above) ... [Column B] – 0 – ... 5. New Jersey Taxable Income (Subtract line 4 from line 3) ... 6. Tax on line 5 amount (From Tax Table or Tax Rate Schedules) ... 7. Subtract line 6, column A from line 6, column B"

> "8. Is the line 7 amount $50 or more ($25 if you and your spouse file separate returns but maintained the same main home)? ... Yes. The Property Tax Deduction is more beneficial for you. ... Line 41 Line 4, column A; Line 42 Line 5, column A; Line 43 Line 6, column A; Line 56 Make no entry. No. The Property Tax Credit is more beneficial for you. ... Line 41 Make no entry; Line 42 Line 5, column B; Line 43 Line 6, column B; Line 56 $50 ($25 if you and your spouse file separate returns but maintained the same main home)."

Worksheet H instructions (page 30):

> "Line 2: Property Tax Deduction Enter the amount from line 1 or $15,000, whichever is less. Also enter this amount on line 4, column A. Note: If you and your spouse file separate returns but maintained the same main home, enter the amount from line 1 or $7,500, whichever is less."

> "Lines 7 and 8: Deduction/Credit Determination ... If the amount on line 7 is $50 or more ($25 if you and your spouse file separate returns but maintained the same main home), you will receive a greater benefit by taking the Property Tax Deduction. If the amount on line 7 is less than $50 ($25 if you and your spouse file separate returns but maintained the same main home), you will receive a greater benefit by taking the Property Tax Credit."

Line 43 (page 31):

> "Line 43 – Tax on Amount on Line 42 If the income on line 42 is less than $100,000, use the Tax Table on page 54. Otherwise, calculate the tax by using the Tax Rate Schedules on page 63. Use the correct column or schedule for your filing status. Enter the tax on line 43."

> "Line 44 ... The credit on line 44 cannot be more than your tax on line 43."

Schedule NJ-COJ instructions (pages 33 and 34):

> "Line 2 – Income Subject to Tax by New Jersey Enter the amount of income reported on line 29, Form NJ-1040."

> "Line 3 – Maximum Allowable Credit Percentage Divide line 1 by line 2 and enter the percentage on line 3. Carry your results to seven decimal places, rounding up if the seventh place is 5 or more. Since line 1 cannot be more than line 2, the result will be 100% or less."

> "Line 8 – Allowable Credit For each column, multiply the amount on line 7 by the percentage on line 3 and enter the result."

> "Income From New York. In general, the amount on line 1 must reflect the "New York State Amount" actually taxed by New York from the New York IT-203."

Worksheet I (page 34):

> "5. Is the line 4 amount $50 or more ($25 if you and your spouse file separate returns but maintained the same main home)?" and, in the "No" branch, "Line 56 $50 ($25 if you and your spouse file separate returns but maintained the same main home)."

Line 53c (page 37):

> "If your income on line 29 is $20,000 or less ($10,000 if your filing status is single or married/CU partner filing separate return), you do not owe a shared responsibility payment. Do not complete line 53c."

Line 56 (page 41):

> "Line 56 – Property Tax Credit If you met the eligibility requirements on page 25 and you receive a greater benefit from the Property Tax Credit, enter $50 ($25 if married, filing separately). Do not claim a credit if you claimed the Property Tax Deduction on line 41 or your income is under the filing threshold."

Line 58 NJEITC (pages 42 and 43):

> "The NJEITC is 40% of the federal EIC. If you claimed and were allowed a federal earned income credit (EIC), enter 40% of your federal EIC amount."

> "Did you meet the following requirements during 2026? • You did not have a qualifying child; and • You were at least 18 years old on the last day of the tax year; and • You met all federal EIC requirements except the age requirement; and • You are not listed as a dependent on another tax return. If so, enter $266 on line 58."

> "Married, Filing Separately. If you are married and you are not filing a joint return, you can claim the NJEITC only if you had a qualifying child who lived with you for more than half of 2026, and you lived apart from your spouse for the last six months of 2026."

Line 62 (page 43), out of scope, quoted for completeness of status-dependent amounts:

> "You are eligible for this credit if you provided care for a relative who is a qualifying armed services member and your gross income was $100,000 or less (married, filing joint; head of household; qualifying widow(er)) or $50,000 or less (single; married, filing separate)."

Worksheet J (page 43):

> "1. Enter your federal credit for child and dependent care expenses ... 2. Enter your taxable income from line 42, NJ-1040 If blank, enter zero ... 3. Enter the percentage below based on the amount on line 2 If line 2 is Enter % $30,000 or less 50% Over $30,000 but not over $60,000 40% Over $60,000 but not over $90,000 30% Over $90,000 but not over $120,000 20% Over $120,000 but not over $150,000 10% Over $150,000 not eligible ... 4. Multiply line 1 by the percentage on line 3. Also enter this amount on line 64, NJ-1040."

Line 64 (page 44):

> "Civil Union Couples. If you are filing a joint New Jersey return and one or both of you are allowed a federal credit for child and dependent care expenses, you may also be able to receive a New Jersey Child and Dependent Care Credit. If your filing status is married, filing separately, you are only eligible for the credit if you meet certain exceptions for federal purposes."

Line 65 (page 44):

> "Line 65 – New Jersey Child Tax Credit If your taxable income is $80,000 or less, you are eligible for a credit for each dependent who is age 5 or younger on the last day of the tax year. If your filing status is married filing separately, you are not eligible for this credit. The New Jersey Child Tax Credit increased for Tax Year 2026."

> "1. Enter your taxable income from line 42, NJ-1040. If blank, enter zero. 2. If line 1 is: Enter: $30,000 or less $ 1,250 Over Not over $30,000 $40,000 $ 1,000 $40,000 $50,000 $ 750 $50,000 $60,000 $ 500 $60,000 $80,000 $ 250 3. Enter the number of dependents claimed on lines 10 and 11, NJ-1040 who were age 5 or younger on the last day of the tax year (born 2021 or later). ... 4. Multiply line 2 by line 3."

Pension exclusion (page 20), out of scope, quoted because it is status-dependent:

> "Filing Status: $0 – $100,000 [income on line 27] ... Married/CU couple, filing joint return $100,000 50% of line 20a 25% of line 20a; Single / Head of household / Qualifying widow(er)/surviving CU partner $75,000 37.5% of line 20a 18.75% of line 20a; Married/CU partner, filing separate return $50,000 25% of line 20a 12.5% of line 20a" (columns: $0 to $100,000, $100,001 to $125,000, $125,001 to $150,000)

> "If you qualify, you can claim $6,000 (married, filing joint; head of household; qualifying widow(er)) or $3,000 (single; married, filing separate)." (Special Exclusion, line 28b)

**Tax Table (page 54)**

> "Use this table if your New Jersey taxable income on line 42 is less than $100,000. If your taxable income is $100,000 or more, you must use the Tax Rate Schedules on page 63."

> "*Filing Status: 1-Single; 2-Married/CU couple, filing joint return; 3-Married/CU partner, filing separate return; 4-Head of household; or 5-Qualifying widow(er)/surviving CU partner. Use the correct number for your filing status." (the booklet prints a long dash after each number; shown here as a hyphen)

Column headers: "At Least", "But Less Than", "1 or 3", "2, 4, or 5". Example row: "39,850 39,900 713 628".

**Tax Rate Schedules (page 63)**, verbatim layout as extracted:

> "FILING STATUS: Single Table A Married/CU partner, filing separate return ... If Taxable Income (Line 42) is: Over But not over ... $ 0 $ 20,000 .014 = – $ 0 = / $ 20,000 $ 35,000 .0175 = – $ 70.00 = / $ 35,000 $ 40,000 .035 = – $ 682.50 = / $ 40,000 $ 75,000 .05525 = – $ 1,492.50 = / $ 75,000 $ 500,000 .0637 = – $ 2,126.25 = / $ 500,000 $ 1,000,000 .0897 = – $ 15,126.25 = / $ 1,000,000 and over .1075 = – $ 32,926.25 ="

> "FILING STATUS: Married/CU couple, filing joint return Table B Head of household Qualifying widow(er)/surviving CU partner ... $ 0 $ 20,000 .014 = – $ 0 = / $ 20,000 $ 50,000 .0175 = – $ 70.00 = / $ 50,000 $ 70,000 .0245 = – $ 420.00 = / $ 70,000 $ 80,000 .035 = – $ 1,154.50 = / $ 80,000 $ 150,000 .05525 = – $ 2,775.00 = / $ 150,000 $ 500,000 .0637 = – $ 4,042.50 = / $ 500,000 $ 1,000,000 .0897 = – $ 17,042.50 = / $ 1,000,000 and over .1075 = – $ 34,842.50 ="

### S2. 2025 NJ-1040 Instructions booklet (I-2025)

https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf

Every S1 quote above was searched for in the 2025 booklet. Same wording, same amounts, same page numbers, except:

- Qualifying widow(er): "if your spouse died in 2023 or 2024".
- Senior: "(born in 1960 or earlier)". College student: "(born 2004 or later)".
- NJEITC no-child amount: "If so, enter $260 on line 58." MFS paragraph: "... more than half of 2025, and you lived apart from your spouse for the last six months of 2025."
- Line 65 table:

> "2. If line 1 is: Enter $30,000 or less $1,000 Over Not over $30,000 $40,000 $ 800 $40,000 $50,000 $ 600 $50,000 $60,000 $ 400 $60,000 $80,000 $ 200" and "(born 2020 or later)". The 2025 line 65 text has the same sentence "If your filing status is married filing separately, you are not eligible for this credit." and no "increased" sentence.

- Tax Rate Schedules page 63: identical rates and subtraction amounts for Table A and Table B (the 2025 page shows blank fill-in lines; numbers identical).
- Worksheets H and I: a line-by-line diff of the 2025 and 2026 pages (year digits masked) shows only layout differences (line breaks, blank fill-in rules). All amounts and the "$7,500" / "$25 ... same main home" wording are identical.
- Worksheet J: identical bands and percentages.
- Filing threshold page 3, line 29, line 53c, line 56, property tax eligibility and line 40a MFS text: identical.

### S3. NJ-1040 form (F-2025, F-2026)

https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040.pdf and https://www.nj.gov/treasury/taxation/pdf/current/1040.pdf

2026 form, page 1:

> "Filing Status Fill in only one. 1. Single 2. Married/CU Couple, filing joint return 3. Married/CU Partner, filing separate return Enter spouse's/CU partner's SSN 4. Head of Household 5. Qualifying Widow(er)/Surviving CU Partner"

> "6. Regular ... Self Spouse/CU Partner Domestic Partner ... x $1,000 = ... 10. Qualified Dependent Children ... x $1,500 = ... 11. Other Dependents ... x $1,500 = ... 12. Dependents Attending Colleges (See instructions) ... x $1,000 = ... 13. Total Exemption Amount (Add totals from the lines at 6 through 12)"

The 2025 form has the same lines and multipliers. Searching both forms for "separ", "half" and "$25" finds only the status 3 line and the alimony lines: the form itself prints no status-dependent amount.

### S4. Schedule NJ-COJ (COJ-2025, COJ-2026)

https://www.nj.gov/treasury/taxation/pdf/current/schedulenjcoj.pdf (2026), https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/schedulenjcoj.pdf (2025)

> "2. Income subject to tax by New Jersey (From line 29, NJ-1040) ... 3. Maximum allowable credit percentage. Divide line 1 by line 2. ... 4. Taxable Income (From line 39, Form NJ-1040) ... 5. ... Property Tax Deduction. Enter the amount from Worksheet H, line 2. ... 6. New Jersey Taxable Income (Subtract line 5 from line 4) ... 7. Tax on line 6 amount (From Tax Table or Tax Rate Schedules) ... 8. Allowable Credit (Multiply line 7 by line 3) ... 9. ... Credit Allowed. Enter the lesser of line 8 or box 9a. This amount cannot exceed your New Jersey tax on line 43."

> "10. Did you (or your spouse/CU partner, if filing jointly) telecommute in New Jersey for an out-of-State employer?" (2026 only)

No other mention of filing status or spouses on either year's schedule.

### S5. GIT-4, Filing Status (January 2026)

https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git4.pdf ("The forms and amounts referred to in this Bulletin are those for Tax Year 2025.")

> "Your New Jersey filing status must match your federal filing status unless you meet an exception or have a special circumstance."

> "If you do not submit a federal return, you still must follow federal filing status guidelines when completing your State return."

> "Civil Unions (CU) In New Jersey, if you are a civil union couple – even if legally sanctioned in another state – you must file your return as either Married/Civil Union Filing Jointly or Married/Civil Union Filing Separately. You must do so even if the IRS does not recognize your marriage. You cannot use the single filing status, even if you do so federally."

> "If you and your spouse reside in different states for the entire year and only one of you lives in New Jersey, the resident spouse can file a resident return using the filing status Married/Civil Union Filing Separately, even if you are filing a joint federal tax return. The resident spouse calculates income and exemptions as if they filed a separate federal return."

> "Nonresident aliens If you are a nonresident alien who meets the federal requirements to file as head of household but cannot use that status federally, you may still file as head of household on your return."

> "Domestic partner If you were a member of a domestic partnership in New Jersey, you are not considered married for tax purposes and must use the same filing status for New Jersey that you used for federal purposes."

> "Amending your filing status You must first amend the filing status on your federal return before amending your New Jersey return."

### S6. GIT-3W, Credit for Income Taxes Paid to Other Jurisdictions (Wage Income), January 2026

https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git3w.pdf

Its reproduced Worksheet H and Worksheet I carry the same "($7,500 or more if you and your spouse file separate returns but maintained the same main home)" and "$50 ($25 if you and your spouse file separate returns but maintained the same main home)" wording. Searching the bulletin for "joint", "separate return", "separately" and "spouse" finds no other rule for separate filers; all worked examples are joint filers.

### S7. Division of Taxation, Gross Income Tax Overview (Last Updated 03/18/26)

https://www.nj.gov/treasury/taxation/git_over.shtml

> "Filing Threshold Filers with income of $10,000 or less for the entire year (single filers, married persons filing separately, and estates and trusts), and $20,000 or less for the entire year (married couples filing jointly, heads of household, and surviving spouses) pay no tax."

> "Exemptions Taxpayer, $1,000. Taxpayer's spouse/civil union partner or domestic partner who does not file separately, $1,000. Taxpayer 65 years old or more, additional $1,000; same for spouse/civil union partner age 65 or older who does not file separately. Blind or totally disabled taxpayer, additional $1,000; same for blind or totally disabled spouse/civil union partner who does not file separately. ... Taxpayer's dependent, $1,500. Taxpayer's dependent under age 22 and attending college full-time, additional $1,000."

### S8. Division of Taxation, Property Tax Deduction/Credit for Homeowners and Tenants (Last Updated 12/02/26)

https://www.nj.gov/treasury/taxation/njit35.shtml

> "Your gross income is more than $20,000 ($10,000 if filing status is single or married/CU partner, filing separate return), or you (and/ or your spouse/civil union partner if filing jointly) were 65 or older or blind or disabled on the last day of the tax year."

> "Deduction The property tax deduction reduces your taxable income. You can deduct your property taxes paid or $15,000, whichever is less."

> "Credit ... The benefit is a refundable credit of $50."

> "File Separate Returns but Maintain Same Principal Residence. If you and your spouse/civil union partner file separate returns but maintain the same principal residence, only one-half of the property taxes (or one-half of 18% of rent) due and paid can be used when calculating the property tax deduction or credit."

The page does not state the $7,500 cap or the $25 credit; those come from S1, S2, S6, S14, S15.

### S9. Division of Taxation, Child Tax Credit page

https://www.nj.gov/treasury/taxation/individuals/childtaxcredit.shtml

> "The credit amount can be up to $1,250 for each dependent child age 5 or younger that is claimed on Form NJ-1040."

> "Eligibility Requirements for the Child Tax Credit ... You must be allowed to claim the child as a deduction for the tax year for federal income tax purposes; The child must be age 5 or younger by the end of the tax year; You must have taxable income of $80,000 or less; You cannot have a filing status of married filing separately. You must file as: Single; Married/civil union couple filing joint; Head of household; or Qualifying widow(er)/surviving civil union partner."

> "Tax Year 2026 If the taxable income is: The credit per child is: $30,000 or less $1,250 Over $30,000 but not over $40,000 $1,000 Over $40,000 but not over $50,000 $750 Over $50,000 but not over $60,000 $500 Over $60,000 but not over $80,000 $250"

> "Tax Year 2025 ... $30,000 or less $1,000 Over $30,000 but not over $40,000 $800 Over $40,000 but not over $50,000 $600 Over $50,000 but not over $60,000 $400 Over $60,000 but not over $80,000 $200"

### S10. Division of Taxation, Child and Dependent Care Credit page (Last Updated 12/07/26)

https://www.nj.gov/treasury/taxation/depcarecred.shtml

> "Information on how to claim the 2026 Child and Dependent Care Credit can be found on page 44 of the NJ-1040 Instructions."

> "Taxpayers may be able to claim the New Jersey Child and Dependent Care Credit if they: Paid expenses for the care of one or more qualifying individuals so that they are able to work or actively look for work; Are allowed the federal child and dependent care credit; and Have New Jersey taxable income of $150,000 or less."

> "Tax Year 2021-2025 If NJ taxable income is: Amount of the NJ credit is: Not over $30,000 50% of federal credit over $30,000 but not over $60,000 40% of federal credit over $60,000 but not over $90,000 30% of federal credit over $90,000 but not over $120,000 20% of federal credit over $120,000 but not over $150,000 10% of federal credit"

The page has no separate 2026 table; the 2026 booklet's Worksheet J (S1) has the same bands.

### S11. P.L.2026, c.26 (S4531), approved June 30, 2026: N.J.S.A. 54A:4-17.1 (NJ child tax credit)

https://pub.njleg.gov/Bills/2026/PL26/26_.HTM

> "1. a. A resident taxpayer with New Jersey taxable income of $80,000 or less shall be allowed a credit ... for each child who has not attained the age of six years as of the close of the taxable year and for which the taxpayer is allowed a deduction under N.J.S.54A:3-1."

> "Except in taxable years 2026, 2027, and 2028, the credit shall be in the following amounts: ... $30,000 or under $1,000 over $30,000 but not over $40,000 $800 over $40,000 but not over $50,000 $600 over $50,000 but not over $60,000 $400 over $60,000 but not over $80,000 $200"

> "In taxable years 2026, 2027, and 2028, the credit shall be in the following amounts: ... $30,000 or under $1,250 over $30,000 but not over $40,000 $1,000 over $40,000 but not over $50,000 $750 over $50,000 but not over $60,000 $500 over $60,000 but not over $80,000 $250"

> "The income limit set forth in this section shall apply to taxpayers of any filing status."

> "c. If the amount of the credit allowed pursuant to this section exceeds the amount of tax otherwise due ... after all other credits and deductions, the amount of excess shall be treated as a refundable overpayment."

> "d. To qualify for the credit allowed pursuant to this section, a taxpayer shall file a joint return if the taxpayer is married, except for a taxpayer who files as a head of household or surviving spouse for federal income tax purposes for the taxable year."

> "2. This act shall take effect immediately and apply to taxable years beginning on and after January 1, 2026."

### S12. P.L.2021, c.308, approved December 3, 2021: N.J.S.A. 54A:4-17 (NJ child and dependent care credit)

https://pub.njleg.gov/bills/2020/PL21/308_.HTM

> "5. a. A resident taxpayer with New Jersey taxable income of $150,000 or less who is allowed a credit for expenses for household and dependent care services for federal income tax purposes pursuant to section 21 of the Internal Revenue Code (26 U.S.C. s.21) shall be allowed a credit ... equal to a percentage of the credit allowed the taxpayer for federal income tax purposes for the taxable year, according to the following schedule: NJ taxable income is: Amount of NJ credit is: Not over $30,000 50% of federal credit over $30,000 but not over $60,000 40% of federal credit over $60,000 but not over $90,000 30% of federal credit over $90,000 but not over $120,000 20% of federal credit over $120,000 but not over $150,000 10% of federal credit. The $150,000 income limit set forth in this subsection shall apply to taxpayers of any filing status."

> "b. If the amount of the credit allowed pursuant to this section exceeds the amount of gross income tax otherwise due ... the amount of excess shall be treated as a refundable overpayment."

> "c. Married couples shall file a joint return in order to claim the credit provided by this section. A taxpayer eligible to receive a credit pursuant to paragraph (3) or (4) of subsection (e) of section 21 of the federal Internal Revenue Code (26 U.S.C. s.21) shall be eligible for the credit provided by this section, provided the taxpayer satisfies the income limit set forth in subsection a. of this section."

### S13. N.J.S.A. 54A:2-1 and 54A:2-4, current-law text as reproduced in Senate Bill 3311 (introduced February 5, 2026)

https://pub.njleg.gov/Bills/2026/S3500/3311_I1.HTM

S3311 is an introduced bill, not law; it would change rates and thresholds only "to taxable years beginning on or after January 1, 2027". In its HTML the new matter is inside `<u>` tags (checked: "but before January 1, 2027" and the new items (8) and (6) are underlined); the text below is current law with that new matter removed. Codified-statute sites were not used: law.justia.com and codes.findlaw.com returned HTTP 403 to this client.

> "54A:2-1. Imposition of tax. There is hereby imposed a tax ... determined in accordance with the following tables with respect to taxpayers' taxable income: a. For married individuals filing a joint return and individuals filing as head of household or as surviving spouse for federal income tax purposes: ... (7) for taxable years beginning on or after January 1, 2020: ... Not over $20,000.00 1.400% of taxable income; Over $20,000.00 but not over $50,000.00 $280.00 plus 1.750% of the excess over $20,000.00; Over $50,000.00 but not over $70,000.00 $805.00 plus 2.450% of the excess over $50,000.00; Over $70,000.00 but not over $80,000.00 $1,295.50 plus 3.500% of the excess over $70,000.00; Over $80,000.00 but not over $150,000.00 $1,645.00 plus 5.525% of the excess over $80,000.00; Over $150,000.00 but not over $500,000.00 $5,512.50 plus 6.370% of the excess over $150,000.00; Over $500,000.00 but not over $1,000,000.00 $27,807.50 plus 8.970% of the excess over $500,000.00; Over $1,000,000.00 $72,657.50 plus 10.750% of the excess over $1,000,000.00"

> "b. For married individuals filing separately, unmarried individuals other than individuals filing as head of household or as a surviving spouse for federal income tax purposes, and estates and trusts: ... (7) for taxable years beginning on or after January 1, 2020: ... Not over $20,000.00 1.400% of taxable income; Over $20,000.00 but not over $35,000.00 $280.00 plus 1.750% of the excess over $20,000.00; Over $35,000.00 but not over $40,000.00 $542.50 plus 3.500% of the excess over $35,000.00; Over $40,000.00 but not over $75,000.00 $717.50 plus 5.525% of the excess over $40,000.00; Over $75,000.00 but not over $500,000.00 $2,651.25 plus 6.370% of the excess over $75,000.00; Over $500,000.00 but not over $1,000,000.00 $29,723.75 plus 8.970% of the excess over $500,000.00; Over $1,000,000.00 $74,573.75 plus 10.750% of the excess over $1,000,000.00"

> "c. For the purposes of this section, an individual who would be eligible to file as a head of household for federal income tax purposes but for the fact that such taxpayer is a nonresident alien, shall determine tax pursuant to subsection a. of this section."

> "(cf: P.L.2020, c.94, s.1)"

> "54A:2-4. Minimum taxable income. Notwithstanding any other provisions of this act, a taxpayer shall not be subject to tax under this act if: a. The taxpayer is filing as an unmarried individual, an estate or trust, with a gross income of: ... (3) $10,000 or less for taxable years beginning on or after January 1, 1999 ... b. The taxpayer is determining tax pursuant to subsection a. of N.J.S.54A:2-1, or is a married couple filing a joint return, with a gross income of: ... (5) $20,000 or less for taxable years beginning on or after January 1, 2001 ... c. The taxpayer is a married person filing separately with a gross income of: ... (5) $10,000 or less for taxable years beginning on or after January 1, 2001 ... In the case of a nonresident, gross income shall mean gross income which such nonresident would have reported if he had been a resident." "(cf: P.L.1999, c.260, s.1)"

Arith check of Table A against the statute: 1.75% x 15,000 = 262.50, 280 + 262.50 = 542.50; 542.50 + 3.5% x 5,000 = 717.50; 717.50 + 5.525% x 35,000 = 2,651.25; 2,651.25 + 6.37% x 425,000 = 29,723.75; 29,723.75 + 8.97% x 500,000 = 74,573.75. All agree with the statute and with the booklet's subtraction amounts (for example 0.05525 x 40,000 - 1,492.50 = 717.50). Table A has no internal inconsistency. Table B: 805 + 2.45% x 20,000 = 1,295.00, but the statute's next bracket starts at $1,295.50, which matches the booklet's subtraction amount 1,154.50 (0.035 x 70,000 - 1,154.50 = 1,295.50). See C1 for how the official Tax Table resolves this.

### S14. N.J.S.A. 54A:3A-17 and 54A:3A-18 (property tax deduction), current-law text as reproduced in Senate Bill 3261 (introduced February 2, 2026)

https://pub.njleg.gov/Bills/2026/S3500/3261_I1.HTM ("Increases maximum gross income tax deduction for homestead property taxes paid to $25,000"; "As introduced"). Bracketed text is the current-law matter the bill would delete.

> "3. a. A resident taxpayer under the "New Jersey Gross Income Tax Act," N.J.S.54A:1-1 et seq., shall be allowed a deduction from gross income for the amount of property tax credit, as defined in section 1 of P.L.2018, c.11 (C.54:4-66.6), plus property taxes paid by the resident taxpayer, the total of which shall not exceed [ $15,000 ] $25,000, subject to the limitations of subsection f. of this section."

> "d. If title to a homestead is held by a husband and wife who own the homestead as tenants by the entirety, or if that husband and wife are both residential shareholders of a cooperative or mutual housing corporation and occupy the same homestead therein, and who elect to file separate income tax returns pursuant to the "New Jersey Gross Income Tax Act," N.J.S.54A:1-1 et seq., that husband and wife shall each be entitled to one-half of the deduction for property taxes for which they may be jointly eligible pursuant to this section." "(cf: P.L.2024, c.88, s.22)"

> "4. a. A resident taxpayer whose homestead is a unit of residential rental property shall be allowed a deduction from gross income for that portion of the rent constituting property taxes not in excess of [ $15,000 ] $25,000 ... b. A husband and wife who elect to file separate income tax returns pursuant to the "New Jersey Gross Income Tax Act," N.J.S.54A:1-1 et seq., shall each be entitled to one-half of the property tax deduction allowed pursuant to this section." "(cf: P.L.2018, c.45, s.2)"

The same 54A:3A-17 d. and 54A:3A-18 b. wording also appears in S222 (2020 session), https://pub.njleg.gov/bills/2020/S0500/222_I1.HTM, and in the original P.L.1996, c.60, https://pub.njleg.gov/bills/9697/PL96/60_.htm (both fetched; used only to confirm the wording is long-standing).

### S15. N.J.S.A. 54A:3A-20 (property tax credit), current-law text as reproduced in Senate Bill 1759 (pre-filed for the 2026 session)

https://pub.njleg.gov/Bills/2026/S2000/1759_I1.HTM ("increases property tax credit option for certain individuals"; "Introduced Pending Technical Review by Legislative Counsel")

> "6. a. (1) Notwithstanding any provision of this act to the contrary, commencing with the taxpayer's taxable year beginning on or after January 1, 1996: (a) a taxpayer; or (b) a resident of this State who is 65 years of age or older at the close of the taxable year or who is allowed to claim a personal deduction as a blind or disabled taxpayer pursuant to subsection b. of N.J.S.54A:3-1 but who, pursuant to N.J.S.54A:2-4, is not subject to tax; and, who paid property taxes or rent constituting property taxes on a homestead during the calendar year may elect to take a credit instead of the deduction provided pursuant to section 3, 4, or 5 in the amount of [ $50 ] $250"

> "b. A husband and wife who elect to file separate income tax returns pursuant to the "New Jersey Gross Income Tax Act," N.J.S.54A:1-1 et seq., shall each be entitled to one-half of the credit allowed pursuant to subsection a. of this section." "(cf: P.L.1996, c.60, s.6)"

### S16. N.J.S.A. 54A:3-1 (personal exemptions), current-law text as reproduced in Assembly Bill 5308 (introduced June 23, 2026)

https://pub.njleg.gov/Bills/2026/A5500/5308_I1.HTM ("Increases gross income tax deduction available to veterans from $6,000 to $9,000"; "As introduced")

> "(a) Taxpayer. Each taxpayer shall be allowed a personal exemption of $1,000.00 which may be taken as a deduction from his New Jersey gross income. (b) Additional exemptions. ... 1. For the taxpayer's spouse, or domestic partner as defined in section 3 of P.L.2003, c.246 (C.26:8A-3), who does not file separately - $1,000.00. 2. For each dependent who qualifies as a dependent of the taxpayer during the taxable year for federal income tax purposes - $1,500.00. 3. Taxpayer 65 years of age or over at the close of the taxable year - $1,000.00. 4. Taxpayer's spouse 65 years of age or over at the close of the taxable year - $1,000.00. 5. Blind or disabled taxpayer - $1,000.00. 6. Blind or disabled spouse - $1,000.00. 7. Taxpayer who is a veteran ... - [ $6,000 ] $9,000" "(cf: P.L.2019, c.146, s.1)"

The $1,000 dependent college student exemption is not in this section's text as reproduced; its rule is quoted from S1 (line 12) and S7.

### S17. N.J.S.A. 54A:4-7 (NJ earned income tax credit), current-law text as reproduced in Assembly Bill 2243 (pre-filed for the 2026 session)

https://pub.njleg.gov/Bills/2026/A2500/2243_I1.HTM ("allow taxpayers who are victims of domestic abuse to claim credit with filing status of married filing separately"; "Introduced Pending Technical Review by Legislative Counsel"). In the HTML, "(a)" and the whole of subparagraph "(b)" are inside `<u>` tags (new matter); current law is the rest.

> "a. (1) A resident individual who is eligible for a credit under section 32 of the federal Internal Revenue Code of 1986 (26 U.S.C. s.32) shall be allowed a credit for the taxable year equal to a percentage ... of the federal earned income tax credit that would be allowed to the individual or the married individuals filing a joint return under section 32 ..."

> "(l) 40% for taxable years beginning on or after January 1, 2020."

> "(3) To qualify for the New Jersey earned income tax credit, if the claimant is married, except for a claimant who files as a head of household or surviving spouse for federal income tax purposes for the taxable year, the claimant shall file a joint return or claim for the credit."

> "c. ... If the credit exceeds the amount of tax otherwise due, that amount of excess shall be an overpayment for the purposes of N.J.S.54A:9-7" "(cf: P.L.2021, c.130, s.1)"

### S18. Division of Taxation, Tax Law Summaries (Last Updated 12/02/26) and Latest News (Last Updated 06/26/26)

https://nj.gov/treasury/taxation/newlegislation.shtml and https://www.nj.gov/treasury/taxation/whatsnew.shtml

The "2026 Tax Law Summaries" list two laws: P.L.2025, c.264 (business e-mail notices) and P.L.2025, c.215 (hemp beverage excise). The "2025 Tax Law Summaries" list no change to Gross Income Tax rates, thresholds, exemptions or the property tax benefit; the one Gross Income Tax item is P.L.2025, c.67 (qualified small business stock gains excluded from 2026). The news list has no Gross Income Tax filing status item. P.L.2026, c.26 (S11) is not on the summaries page as fetched; it was found on the Legislature site.

### C1. Computed check of the official Tax Table (my program, official input)

Input: the text of booklet pages 54 to 62 of S1 and S2 (extracted from the PDFs fetched above). Parsed 2,000 rows (at least $0 to less than $100,000, $50 wide) per year.

- 2025 and 2026 tables are identical row by row, both columns.
- Column "1 or 3" (Single, MFS): every one of the 2,000 rows equals Table A applied to the row midpoint (row start + 25; the first row $0 to $50 uses 25), rounded half-up to whole dollars. 0 mismatches in each year. No midpoint produces an exact 50-cent tie, so half-up and other tie rules give the same table.
- Column "2, 4, or 5" (MFJ, HOH, Qualifying widow(er)): 100 rows differ from Table B at the midpoint, all between $70,000 and $80,000 (first 70,100: table 1,299, formula 1,300; last 79,950: table 1,644, formula 1,645). This is the anomaly already handled for MFJ in `docs/spec.md` section 9 and applies unchanged to HOH because HOH uses the same column.
- Sample official rows (2025 and 2026 identical), as (column "1 or 3", column "2, 4, or 5"): 8,000: (112, 112); 9,000: (126, 126); 9,950: (140, 140); 11,000: (154, 154); 16,500: (231, 231); 17,000: (238, 238); 20,000: (280, 280); 35,000: (543, 543); 40,000: (719, 630); 45,000: (995, 718); 46,000: (1,050, 735); 60,000: (1,824, 1,051); 65,000: (2,100, 1,173); 70,000: (2,376, 1,296); 72,500: (2,515, 1,383); 75,000: (2,653, 1,471); 80,000: (2,971, 1,646); 99,950: (4,242, 2,749).

## Tables by topic

Cells cite the source number. "same" means the 2025 and 2026 values are equal; where they differ both are given.

### 1. Which status to use

| Item | Single | Head of household | Married filing separately | Married filing jointly |
|---|---|---|---|---|
| Rule, 2025 and 2026 | Federal Single; and not married or in a civil union on Dec 31 (S1, S2) | Federal head of household rules (S1, S2, S13 a.) | Required if federal returns are separate (S1, S2) | Required if federal return is joint (S1, S2) |
| Exceptions (same both years) | Civil union partner cannot use Single even if federally single (S5) | Nonresident alien who meets federal head of household rules may use it (S5, S13 c.) | NJ resident married to a full-year nonresident may file MFS even with a joint federal return (S1, S5); civil union partners may differ from federal (S1, S5) | Same mixed-residency case may file jointly, then joint income is taxed as if both were residents (S1, S5) |
| New Jersey's own head of household definition | n/a | None found; NJ uses the federal test (S1, S5, S13). Not found: any NJ-specific HOH definition (searched S1, S2, S5, S7) | n/a | n/a |

### 2. Tax computation

| Item | Single | Head of household | Married filing separately | Married filing jointly |
|---|---|---|---|---|
| Rate schedule (2025 = 2026) | Table A (S1, S2, S13 b.) | Table B (S1, S2, S13 a.) | Table A (S1, S2, S13 b.) | Table B (S1, S2, S13 a.) |
| Tax Table column | "1 or 3" (S1, S2) | "2, 4, or 5" (S1, S2) | "1 or 3" (S1, S2) | "2, 4, or 5" (S1, S2) |
| Table vs schedule switch | Table if line 42 under $100,000; schedule at $100,000 or more (S1, S2) | same | same | same |
| Table cell rule | Table A at row midpoint, half-up, all rows (C1) | Table B at row midpoint except 100 rows $70,000 to $80,000 (C1) | as Single (C1) | as HOH (C1) |
| Table A brackets | 1.4% to 20,000; 1.75% to 35,000; 3.5% to 40,000; 5.525% to 75,000; 6.37% to 500,000; 8.97% to 1,000,000; 10.75% above (S1, S2, S13) | n/a | same as Single | n/a |
| Table B brackets | n/a | 1.4% to 20,000; 1.75% to 50,000; 2.45% to 70,000; 3.5% to 80,000; 5.525% to 150,000; 6.37% to 500,000; 8.97% to 1,000,000; 10.75% above (S1, S2, S13) | n/a | same as HOH |
| Rounding | Whole dollars, 50 cents up (S1, S2) | same | same | same |

### 3. Filing and no-tax thresholds (line 29 gross income, 2025 = 2026)

| Item | Single | Head of household | Married filing separately | Married filing jointly |
|---|---|---|---|---|
| No tax if line 29 is | $10,000 or less (S7, S13 a.) | $20,000 or less (S7, S13 b. via 2-1 a.) | $10,000 or less (S7, S13 c.) | $20,000 or less (S7, S13 b.) |
| Must file if line 29 is more than | $10,000 (S1, S2) | $20,000 (S1, S2) | $10,000 (S1, S2) | $20,000 (S1, S2) |
| Shared responsibility payment not owed at or below (out of scope) | $10,000 (S1, S2) | $20,000 (S1, S2) | $10,000 (S1, S2) | $20,000 (S1, S2) |

### 4. Exemptions (2025 = 2026)

| Item | Single | Head of household | Married filing separately | Married filing jointly |
|---|---|---|---|---|
| Self | $1,000 (S1, S3, S16) | $1,000 (S1, S3, S16) | $1,000 (S1, S3, S16) | $1,000 (S1, S3, S16) |
| Spouse | none (no spouse) | none | none: "(if filing a joint return)" (S1); statute "who does not file separately" (S16); see open question 2 | $1,000 (S1, S16) |
| Each dependent child, each other dependent | $1,500 if your federal dependent (S1, S16) | same | same | same |
| Dependent college student under 22, full-time, you paid half or more | +$1,000 (S1, S7) | same | same | same |
| Who claims a child when spouses file separately | n/a | n/a | The spouse for whom the child "qualifies as your dependent for federal tax purposes" (S1 lines 10, 11; S16 item 2). Not found: any NJ-only split rule | n/a |
| Senior, blind/disabled, veteran for the spouse (out of scope) | n/a | n/a | Not on a separate return (S1 "If you are filing jointly, your spouse can..."; S7 "who does not file separately") | Allowed (S1) |

### 5. Property tax deduction or credit (homeowner; renters out of scope)

| Item | Single | Head of household | Married filing separately, shared main home | Married filing separately, did not share | Married filing jointly |
|---|---|---|---|---|---|
| Eligible only if line 29 more than | $10,000 (S1, S2, S8) | $20,000 (S1, S2, S8) | $10,000 (S1, S2, S8) | $10,000 (S1, S2, S8) | $20,000 (S1, S2, S8) |
| Line 40a | taxes due and paid on main home (S1) | same | one-half of the taxes (S1, S2, S8) | full own share (S1; open question 1) | taxes due and paid (S1) |
| Deduction cap (line 41, Worksheet H line 2) | $15,000 (S1, S2, S8, S14) | $15,000 | $7,500 (S1, S2, S6) | $15,000 per worksheet text (S1); see open question 1 | $15,000 |
| Credit (line 56) | $50 (S1, S2, S8, S15) | $50 | $25 (S1, S2, S6, S15) | worksheets say $50, line 56 text and statute say $25 (S1, S15); open question 1 | $50 |
| Worksheet H line 8 / Worksheet I line 5 compare amount | $50 (S1, S2) | $50 | $25 (S1, S2, S6) | $50 per worksheet text (S1) | $50 |
| Same in 2025 and 2026 | yes (S2 diff) | yes | yes | yes | yes |

### 6. Credit for tax paid to other jurisdictions (Schedule NJ-COJ)

| Item | Single | Head of household | Married filing separately | Married filing jointly |
|---|---|---|---|---|
| Line 1 | that filer's income actually taxed by NY ("New York State Amount") (S1) | same | only this spouse's income on this return (follows from line 2 = this return's line 29, S1, S4); NY return status is a New York question, not researched here | both spouses (S1) |
| Line 2 | this return's line 29 (S1, S4) | same | same | same |
| Line 3 ratio | 7 decimals, round up if 7th place is 5 or more [as printed] (S1, S2) | same | same | same |
| Line 7 tax | Table A or "1 or 3" column (S1, S4) | Table B or "2, 4, or 5" | Table A or "1 or 3" | Table B or "2, 4, or 5" |
| Worksheet I compare amount | $50 (S1) | $50 | $25 if shared main home (S1, S6) | $50 |
| Any other status step | none found (S1, S4, S6) | none | none | none |

### 7. Family credits

| Item | Year | Single | Head of household | Married filing separately | Married filing jointly |
|---|---|---|---|---|---|
| NJEITC | 2025, 2026 | 40% of federal EIC (S1, S2, S17) | 40% (S1, S2, S17) | 40% of federal EIC only if a qualifying child lived with you over half the year and you lived apart from your spouse the last six months (S1, S2); statute text requires a joint return (S17), open question 3 | 40% (S1, S2, S17) |
| NJEITC with no qualifying child, age 18+, only failing the federal age test | 2025 | $260 (S2) | $260 (S2) | not available (MFS rule needs a qualifying child, S2) | $260 (S2) |
| same | 2026 | $266 (S1) | $266 (S1) | not available (S1) | $266 (S1) |
| NJ child tax credit eligible? | both | yes (S1, S2, S9, S11) | yes (S1, S2, S9, S11) | no (S1, S2, S9, S11) | yes |
| NJ CTC taxable income limit | both | $80,000, any status (S11) | same | n/a | same |
| NJ CTC per child, line 42 $30,000 or less / 30,001-40,000 / 40,001-50,000 / 50,001-60,000 / 60,001-80,000 | 2025 | 1,000 / 800 / 600 / 400 / 200 (S2, S9, S11) | same | 0 | same |
| same | 2026 | 1,250 / 1,000 / 750 / 500 / 250 (S1, S9, S11) | same | 0 | same |
| NJ CTC child age | both | 5 or younger on Dec 31 (S1, S2, S11); born 2020 or later (2025), 2021 or later (2026) | same | n/a | same |
| NJ CTC refundable | both | yes (S11 c.) | yes | n/a | yes |
| NJ care credit bands of federal credit, line 42 $30,000 or less / to 60,000 / to 90,000 / to 120,000 / to 150,000 / over 150,000 | both | 50 / 40 / 30 / 20 / 10 / 0 percent (S1, S2, S10, S12) | same | same bands if eligible | same |
| NJ care credit income cap | both | $150,000, any status (S12) | same | same | same |
| NJ care credit status rule | both | follows federal credit (S10, S12) | same | only if federal law allows the credit to a separate filer, IRC 21(e)(4) living apart (S1, S12) | joint return (S12) |
| NJ care credit refundable | both | yes (S12 b.) | yes | yes | yes |

### 8. Income and deductions in scope

| Item | Single | Head of household | Married filing separately | Married filing jointly |
|---|---|---|---|---|
| Wages (line 15): 401(k) out, section 125 / FSA / HSA in | no status rule found (S1, S2 line 15 text searched for "filing status", "joint", "separate", "single", "head of") | same | each spouse reports only own W-2 (follows from separate returns) | both |
| Interest, dividends, gains (lines 16a to 19) | no status rule found (same search) | same | same | same |
| Net loss in a category | no status rule; never below zero, no cross-category netting (S1 "Reporting Losses") | same | same | same |
| Medical (out of scope) | 2% of line 29, no status rule (S1 Worksheet F) | same | same | same |
| College deductions (out of scope) | gross income $200,000 or less (S1) | same | combined caps across both spouses (S1) | same |

### 9. Other status-dependent amounts on the NJ-1040 (all outside today's scope)

| Item | Single | Head of household | Married filing separately | Married filing jointly |
|---|---|---|---|---|
| Pension exclusion, line 27 up to $100,000 (S1, S2) | $75,000 | $75,000 | $50,000 | $100,000 |
| Pension exclusion, $100,001 to $125,000 / $125,001 to $150,000 (S1, S2) | 37.5% / 18.75% of line 20a | same as Single | 25% / 12.5% | 50% / 25% |
| Special retirement exclusion (S1, S2) | $3,000 | $6,000 | $3,000 | $6,000 |
| Wounded Warrior caregivers credit gross income limit (S1, S2) | $50,000 | $100,000 | $50,000 | $100,000 |
| Shared responsibility payment threshold (S1, S2) | $10,000 | $20,000 | $10,000 | $20,000 |

Line-by-line search of both booklets for "filing status", "single", "head of household", "separate", "joint" and "$25" found no other status-dependent amount among lines the calculator computes.

## Implementation notes (order of computation per return)

For Single and HOH: one NJ-1040 per household. For MFS: two NJ-1040s, one per spouse, each with only that spouse's wages, investment income, withholding, dependents and share of property tax.

1. **Status.** NJ status = federal status (S1, S5). The calculator should not let New Jersey status differ from federal status, since both spouses are full-year residents and civil unions are out of scope.
2. **Line 15 wages, lines 16a to 19 investment income, line 29.** Same rules as today (`docs/spec.md` sections 4 and 5), applied per return. For MFS, each spouse's own amounts only. Line 29 = round(raw total), whole dollars, half-up (S1 rounding).
3. **Line 13 exemptions.** 1,000 (self) + (MFJ only: 1,000 spouse) + 1,500 x dependents claimed on this return + 1,000 x dependent students under 22 on this return. MFS: no spouse exemption. Children on an MFS return: those the spouse claims as dependents on the federal return; the calculator needs an input saying which spouse claims each child.
4. **No-tax threshold.** threshold = 20,000 for MFJ, HOH (and Qualifying widow(er)); 10,000 for Single and MFS. If line 29 <= threshold: line 43 = 0, line 44 = 0, property tax deduction 0 and credit 0 (spouses assumed under 65 and not blind). Refundable credits (NJEITC, NJ CTC, care credit) still apply.
5. **Line 39** = line 29 - line 38 (line 38 = exemptions in scope).
6. **Property tax (only if line 29 > threshold).**
   - Line 40a: Single, HOH, MFJ: property tax paid on the main home. MFS who shared the main home: one-half of the property tax paid (the calculator's single property tax input is the household's tax), so line 40a = round(propertyTax / 2) per spouse. Rounding of the half to whole dollars follows the general rule; the booklet gives no special rule (Arith).
   - Worksheet H line 2: min(line 40a, cap), cap = 15,000; MFS sharing a home: 7,500.
   - Column A: tax(line 39 - line 2); column B: tax(line 39). Use the filer's own table column or schedule.
   - Compare amount C = 50; MFS sharing a home: 25. If column B tax - column A tax >= C: deduction (line 41 = line 2, line 42 = line 39 - line 2, line 43 = column A tax, line 56 = 0). Else: credit (line 41 = 0, line 42 = line 39, line 43 = column B tax, line 56 = C).
   - With a COJ credit, use Worksheet I instead: compare (tax A - COJ credit A) with (tax B - COJ credit B) and the same C.
7. **Line 43.** If line 42 < 100,000: Tax Table emulation. Single and MFS: round half-up of (Table A rate x row midpoint - Table A subtraction), where row start = floor(line 42 / 50) x 50 and midpoint = start + 25 (first row: 25); verified on all 2,000 rows (C1), so the MFJ $70,000 to $80,000 correction is not needed for Table A. HOH: exactly the MFJ rule, including that correction. At 100,000 or more: schedule (rate x line 42 - subtraction), rounded half-up to whole dollars.
8. **Line 44 (NJ-COJ).** Line 1 = income of this return actually taxed by New York, capped at line 2; line 2 = this return's line 29; ratio carried to 7 decimals; line 7 uses this return's status table; credit = min(line 8, NY tax of this return), never above line 43. No other status-dependent step.
9. **Line 58 NJEITC.** 40% of this return's federal EIC, rounded half-up. MFS: the federal EIC on an MFS return is allowed only under the federal separated-spouse rule, and NJ requires the same (child lived with the filer more than half the year, spouses lived apart the last six months); unless the calculator models that input, MFS NJEITC = 0. The no-child flat amount ($260 for 2025, $266 for 2026) is never available to MFS.
10. **Line 64 care credit.** Federal care credit of this return x band percentage on this return's line 42; 0 above 150,000; refundable. MFS: equals 0 unless the federal credit was allowed on the separate return (federal living-apart rule).
11. **Line 65 NJ CTC.** MFS: 0. Others: if line 42 <= 80,000, per-child amount by line 42 band x number of dependents on lines 10 and 11 of this return age 5 or under; amounts from PARAMS per year (2025: 1,000/800/600/400/200; 2026: 1,250/1,000/750/500/250). Same limit for every status.
12. **Total.** Line 45 = line 43 - line 44; refundable credits on lines 56, 58, 64, 65 are added with withholding on line 66 and can create a refund (as today).

Rule 4 of `CLAUDE.md` (no year comparisons in code) is satisfied: every status difference above is a value keyed by status, and every year difference (CTC amounts, no-child NJEITC amount, birth-year cutoffs) is already a PARAMS value.

### Test cases (all amounts both years unless stated; NJ residents, under 65)

| # | Status | Line 29 | Exemptions | Property tax (line 40a) | Result | Basis |
|---|---|---|---|---|---|---|
| 1 | Single | 46,000 | 1,000 | 0 | line 42 = 45,000, line 43 = 995 | Official row 45,000 col "1 or 3" (C1); Arith 45,025 x 0.05525 - 1,492.50 = 995.13 |
| 2 | HOH, one child age 8 | 47,500 | 1,000 + 1,500 = 2,500 | 0 | line 42 = 45,000, line 43 = 718 | Official row col "2, 4, or 5" (C1) |
| 3 | MFS | 10,000 | 1,000 | 0 | line 43 = 0 | Official threshold (S13 c., S7) |
| 4 | MFS | 10,001 | 1,000 | 0 | line 42 = 9,001, line 43 = 126 | Official row 9,000 (C1) |
| 5 | Single | 18,000 | 1,000 | 0 | line 42 = 17,000, line 43 = 238 | Official row (C1); above $10,000 threshold |
| 6 | HOH, one child | 18,000 | 2,500 | 0 | line 43 = 0 (line 42 = 15,500 still reported) | Official $20,000 threshold (S13 b., S7) |
| 7 | Single | 12,000 | 1,000 | 3,000 | col A tax(8,000) = 112, col B tax(11,000) = 154, difference 42 < 50: credit; line 42 = 11,000, line 43 = 154, line 56 = 50 | Official rows (C1), S1 Worksheet H |
| 8 | MFS sharing home, household property tax 6,000 | 12,000 | 1,000 | 3,000 (half of 6,000) | difference 42 >= 25: deduction; line 41 = 3,000, line 42 = 8,000, line 43 = 112, line 56 = 0 | Official rows (C1), S1 Worksheet H MFS amounts |
| 9 | MFS sharing home, household property tax 20,000 | 81,000 | 1,000 | 10,000 | line 2 = 7,500; col A tax(72,500) = 2,515, col B tax(80,000) = 2,971, difference 456: deduction 7,500, line 43 = 2,515 | Official rows (C1), S1 $7,500 cap |
| 10 | HOH, same incomes as #9 but one child, property tax 20,000 | 82,500 | 2,500 | 20,000 | line 2 = 15,000; col A tax(65,000) = 1,173, col B tax(80,000) = 1,646, difference 473: deduction; line 42 = 65,000, line 43 = 1,173 (a Single filer at line 42 = 65,000 would owe 2,100) | S1 cap; official rows 65,000 = (2,100, 1,173) and 80,000 (C1) |
| 11 | MFS, two children age 3, line 42 25,000 | | | | NJ CTC = 0 | S1, S9, S11 |
| 12 | Single, one child age 3 claimed, line 42 25,000 (2026) | | | | NJ CTC = 1,250 (2025: 1,000) | S1, S2, S11 |
| 13 | HOH, line 42 = 80,000, one child age 4 (2026) | | | | NJ CTC = 250 (2025: 200) | S1, S11: "over $60,000 but not over $80,000" |
| 14 | MFS, no qualifying child, meets all other EIC tests (2026) | | | | NJEITC = 0 (no $266) | S1 MFS paragraph |

## Open questions and unverified items

1. **MFS spouses who did not share a main home.** The worksheets (S1 Worksheet H lines 2 and 8, Worksheet I line 5, line 41 text, line 40a text; S6) apply $7,500 and $25 only "if you and your spouse file separate returns but maintained the same main home". The line 56 text says "$25 if married, filing separately" without that condition (S1, S2), and the credit statute 54A:3A-20 b. halves the credit for every husband and wife filing separately (S15). The deduction statutes halve only for owners holding the home as tenants by the entirety or co-op shareholders occupying the same homestead (54A:3A-17 d.) and for every separately filing couple who rent (54A:3A-18 b.) (S14). For the calculator's case (one shared home) all sources agree: half the tax, $7,500, $25. For spouses living apart the sources disagree on the credit; recommend not supporting that case (assume a shared home when MFS) and saying so on the page.
2. **Spouse exemption on an MFS return when the other spouse files no return.** The statute allows a spouse exemption for a spouse "who does not file separately" (S16) and the overview page repeats this (S7); the booklet allows the spouse exemption only "if filing a joint return" (S1). In the calculator both MFS spouses file, so the spouse exemption is 0 on both returns either way.
3. **NJEITC for MFS.** The booklet allows MFS with a qualifying child and spouses living apart the last six months (S1, S2), matching the federal separated-spouse rule. The current statute text (54A:4-7 a.(3)) says a married claimant "shall file a joint return or claim for the credit" unless HOH or surviving spouse (S17). Whether a later law or the "claim for the credit" wording reconciles the two was not found. Recommend computing NJEITC for MFS as 40% of the federal credit actually allowed on that MFS return (0 unless the federal separated-spouse inputs exist), which matches the booklet.
4. **Care credit for MFS.** The statute (S12 c.) cites IRC 21(e)(3) and (4); the federal text of section 21(e)(4) was not fetched in this session (federal research is file 01 and 08). The rule "NJ follows whether the federal credit was allowed on that return" is my reading of S12 and S1, not a quoted NJ example.
5. **Codified statutes not fetched directly.** law.justia.com and codes.findlaw.com returned HTTP 403. Statute text comes from the Legislature's reproductions inside introduced bills (S13 to S17). Each bill's "cf:" line names the last amending law; no later amendment was checked beyond the Division's tax law summaries (S18) and the 2026 booklet.
6. **Bills that would change these items.** S3311 (flat tax, thresholds $37,500 / $75,000), S3261 (deduction cap $25,000), S1759 (credit $250), A2426 (credit $200, seen only in search results, not fetched), A5308 (veteran exemption), A2243 (NJEITC for MFS abuse victims). All introduced; S3311 and A5308 would start in 2027; S3261 would apply "to taxable years ending after the date of" enactment. Status beyond "introduced" was not checked. None is reflected in the published 2026 booklet.
7. **Division NJEITC eligibility page.** https://www.nj.gov/treasury/taxation/individuals/eitc/eligibility.shtml returned HTTP 404; not found under that address. The booklet text (S1, S2) and the statute (S17) were used instead.
8. **Care credit page has no 2026 table** (S10 heading "Tax Year 2021-2025"); the 2026 booklet's Worksheet J (S1) has identical bands, and the statute has no end date (S12).
9. **HOH and the Table B $70,000 to $80,000 anomaly.** The statute's own bracket start of $1,295.50 (S13) agrees with the printed schedule's 1,154.50 subtraction, while the official Tax Table rows follow 1,295 (C1, existing spec). The spec's choice (match the table) carries over to HOH; noted here because it is now a statute-versus-table question, not only a schedule-versus-table one.
10. **Exact-$10,000 and exact-$20,000 edge.** As in research file 13: statute "or less", so exactly the threshold pays no tax; property tax eligibility needs "more than" the threshold (S1, S8).
11. **New York side of an MFS household.** Whether New York requires the same separate status on IT-203, and how NY tax is split between the two NJ-COJs, is a New York question not researched here.

## New sources

| Id | Issuer | Title | Year | URL |
|---|---|---|---|---|
| GIT-4 | NJ Division of Taxation | GIT-4 Filing Status (January 2026) | 2025 | https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git4.pdf |
| NJ-PTD | NJ Division of Taxation | Property Tax Deduction/Credit for Homeowners and Tenants page (Last Updated 12/02/26) | current | https://www.nj.gov/treasury/taxation/njit35.shtml |
| NJ-CTC | NJ Division of Taxation | Child Tax Credit page (2026 and prior year amounts, MFS rule) | current | https://www.nj.gov/treasury/taxation/individuals/childtaxcredit.shtml |
| PL2026-c26 | NJ Legislature | P.L.2026, c.26 (S4531), child tax credit for 2026 to 2028, approved June 30, 2026 | 2026 | https://pub.njleg.gov/Bills/2026/PL26/26_.HTM |
| S3311 | NJ Legislature | Senate Bill 3311 (2026 session), introduced; current text of N.J.S.A. 54A:2-1 and 54A:2-4 | n/a | https://pub.njleg.gov/Bills/2026/S3500/3311_I1.HTM |
| S3261 | NJ Legislature | Senate Bill 3261 (2026 session), introduced; current text of N.J.S.A. 54A:3A-17 and 54A:3A-18 | n/a | https://pub.njleg.gov/Bills/2026/S3500/3261_I1.HTM |
| S1759 | NJ Legislature | Senate Bill 1759 (2026 session), pre-filed; current text of N.J.S.A. 54A:3A-20 | n/a | https://pub.njleg.gov/Bills/2026/S2000/1759_I1.HTM |
| A5308 | NJ Legislature | Assembly Bill 5308 (2026 session), introduced; current text of N.J.S.A. 54A:3-1 | n/a | https://pub.njleg.gov/Bills/2026/A5500/5308_I1.HTM |
| A2243 | NJ Legislature | Assembly Bill 2243 (2026 session), pre-filed; current text of N.J.S.A. 54A:4-7 | n/a | https://pub.njleg.gov/Bills/2026/A2500/2243_I1.HTM |
| S222-2020 | NJ Legislature | Senate Bill 222 (2020 session), introduced; earlier text of 54A:3A-17 and 3A-18 | n/a | https://pub.njleg.gov/bills/2020/S0500/222_I1.HTM |
| PL1996-c60 | NJ Legislature | P.L.1996, c.60, Property Tax Deduction Act | n/a | https://pub.njleg.gov/bills/9697/PL96/60_.htm |
| NJ-TAXLAW | NJ Division of Taxation | Tax Law Summaries page (Last Updated 12/02/26) | current | https://nj.gov/treasury/taxation/newlegislation.shtml |

Already listed in `docs/sources.md` and used here: I-2025, I-2026, F-2025 / F-2026, COJ-2025 / COJ-2026, GIT-3W, NJ-GIT-OVER, NJ-CDCC, NJ-PL2021c308, NJ-WHATSNEW.
