# 18. New York State resident return (Form IT-201), tax years 2025 and 2026, all four filing statuses

Researched 2026-12-10. Every quote below was fetched in this session (PDFs downloaded with a generic client and their text extracted locally, web pages read through a fetch tool) from the URL given in the source list. Nothing is filled in from memory or from earlier research files; where an earlier file (03) found the same thing, it was re-fetched here.

Scope: a full-year New York State resident living outside New York City and Yonkers, filing status Single (1), Married filing jointly (2), Married filing separately (3) or Head of household (4) (the form's status numbers; Qualifying surviving spouse (5) is out of scope but shares status 2's numbers almost everywhere). Inputs: wages after payroll deductions, interest, ordinary and qualified dividends, long-term capital gains, property tax, mortgage interest, cash gifts, childcare costs, children and other dependents by age. New York City and Yonkers resident taxes, public-employee items, college tuition, and part-year residence are out of scope.

## Answer

1. **Flow.** IT-201 starts from federal adjusted gross income (line 19, same numbers as the federal return). For the in-scope inputs no New York addition or subtraction applies to a private employee's 401(k), cafeteria plan (health premiums, health FSA, dependent care FSA) or HSA amounts: the only 401(k)-type addition is for public 414(h) plans, and the only cafeteria-plan addition is for New York City public employers [S2, S14]. One subtraction can apply to the investment inputs: interest on U.S. government bonds is subtracted (line 28) [S2]. New York AGI (line 33) less the larger of standard or itemized deduction (line 34), less $1,000 per dependent (line 36), is taxable income (line 38) [S1, S2]. Qualified dividends and long-term gains have no special New York rate; they are taxed in line 38 like wages [S1].
2. **Deductions.** Standard deduction 2025: Single $8,000 (Single who can be claimed as a dependent $3,100), MFJ $16,050, MFS $8,000, HOH $11,200 [S2]. The statute has frozen these at the 2017 inflation-adjusted amounts, so 2026 is the same (statute evidence only; no 2026 form) [S21]. Itemized deductions follow IT-196: pre-2018 federal rules, no cap on property tax, income taxes entered then taken out, an overall limitation when federal AGI is over $408,850 MFJ / $374,800 HOH / $340,700 Single / $204,400 MFS (2025), then a New York cut of 25% to 50% (or to 50% / 25% of gifts only) above New York AGI of $100,000 (Single, MFS), $150,000 (HOH), $200,000 (MFJ) [S5, S22]. Take the larger of the two. A married couple filing separately must both itemize or both take the standard deduction [S2, S5].
3. **Tax.** 2025 and 2026 rate schedules for all statuses are quoted in full below; the 2026 rates come from Chapter 59 of the Laws of 2025 (rates cut in the first five brackets) [S1-S2, S16]. Tax table if New York AGI is $107,650 or less and taxable income under $65,000; rate schedule if New York AGI is $107,650 or less and taxable income $65,000 or more; tax computation worksheets (benefit recapture) if New York AGI is over $107,650 [S2]. 2025 worksheets 1 to 16 are quoted line by line; 2026 constants come from the enacted statute (section 601(d-5)) because no 2026 form exists [S16]. Correction (2026-12-10): the 2026 worksheets are printed in the 2026 IT-2105-I; see the correction note in 3.3.
4. **Credits.** Household credit (line 40, nonrefundable, three tables by status). Resident credit for tax paid to New Jersey (line 41, IT-112-R, nonrefundable). Empire State child credit (IT-213, refundable): 2025 $1,000 per child under 4 plus $330 per child 4 to 16; 2026 and 2027 $1,000 and $500; reduced $16.50 per $1,000 of federal AGI over $110,000 MFJ, $75,000 Single and HOH, $55,000 MFS [S6, S7, S16, S25]. Earned income credit (IT-215, refundable for residents): 30% of the federal credit minus part of the household credit [S8, S9, S20]. Child and dependent care credit (IT-216, refundable for residents): **2025 uses the old federal-linked IT-216 tables; for 2026 the law was replaced by a new stand-alone credit, Tax Law 606(c-2), enacted as Chapter 59 of the Laws of 2026 (signed May 28, 2026)**: 55% of capped expenses at New York AGI up to $15,000, phased down to a 4% floor, further reduced above $750,000 [S17, S18, S20]. College tuition credit and the 2025 inflation refund are out of scope.
5. **Resident credit for tax paid to New Jersey (IT-112-R).** Credit = lesser of (a) New Jersey tax imposed, after New Jersey credits, and (b) (New York tax minus household credit) times (New Jersey-source income / New York AGI, rounded to 4 decimals, not capped at 1). It is then limited to the tax left after the household credit [S12, S13, S23]. Only compensation for services physically performed in New Jersey (and other New Jersey-source income under New York's own sourcing rules) counts; interest and dividends never count [S13, S30]. Nonrefundable. New Jersey has a reciprocal wage agreement with Pennsylvania only; none with New York was found [S31].
6. **Payroll.** New York disability and paid family leave follow where the person works, not where they live: a New York resident working in New Jersey pays New Jersey contributions, not New York ones [S33, S37]. The existing payroll rules by work state can be reused unchanged.
7. **One spouse a New York resident, the other not:** out of scope. Official rule: they file separate New York returns, or may elect one joint IT-201 taxing both as full-year residents [S2].
8. **2026 status:** no 2026 IT-201, IT-201-I, tax table, IT-196, IT-213, IT-215, IT-216 or IT-112-R is published (all HTTP 404 on 2026-12-10). 2026 numbers below come from enacted statute text.

## Sources and verbatim quotes

### S1. Form IT-201 (2025), Resident Income Tax Return
https://www.tax.ny.gov/pdf/2025/inc/it201_2025_fill_in.pdf

> "A Filing status (mark an X in one box): Single / Married filing joint return / Married filing separate return / Head of household (with qualifying person) / Qualifying surviving spouse"

> "17 Add lines 1 through 11 and 13 through 16 ... 19 Federal adjusted gross income (subtract line 18 from line 17)"

> "New York additions 20 Interest income on state and local bonds and obligations (but not those of NYS or its local governments) 21 Public employee 414(h) retirement contributions from your wage and tax statements ... 22 New York's 529 college savings program distributions ... 23 Other (Form IT-225, line 9) ... 24 Add lines 19 through 23"

> "New York subtractions 25 Taxable refunds, credits, or offsets of state and local income taxes (from line 4) 26 Pensions of NYS and local governments and the federal government 27 Taxable amount of Social Security benefits (from line 15) ... 28 Interest income on U.S. government bonds ... 29 Pension and annuity income exclusion ... 30 New York's 529 college savings program deduction/earnings. 31 Other (Form IT-225, line 18) ... 32 Add lines 25 through 31 ... 33 New York adjusted gross income (subtract line 32 from line 24)"

> "34 Enter your standard deduction or your itemized deduction (from Form IT-196) ... 35 Subtract line 34 from line 33 (if line 34 is more than line 33, enter 0) ... 36 Dependent exemption amount (multiply the number of dependents listed in item H by 1,000) ... 37 Taxable income (subtract line 36 from line 35)"

> "38 Taxable income (from line 37 on page 2) ... 39 NYS tax on line 38 amount ... 40 NYS household credit ... 41 Resident credit ... 42 Other NYS nonrefundable credits (Form IT-201-ATT, line 7) ... 43 Add lines 40, 41, and 42 ... 44 Subtract line 43 from line 39 (if line 43 is more than line 39, enter 0) ... 45 Net other NYS taxes (Form IT-201-ATT, line 30) ... 46 Total New York State taxes (add lines 44 and 45)"

> "59 Sales or use tax (do not leave blank) ... 61 Total New York State, New York City, Yonkers, and sales or use taxes, MCTMT, and voluntary contributions (add lines 46, 58, 59, and 60)"

> "Payments and refundable credits 63 Empire State child credit ... 64 NYS/NYC child and dependent care credit ... 65 NYS earned income credit (EIC) ... 66 NYS noncustodial parent EIC ... 67 Real property tax credit ... 68 College tuition credit ... 72 Total New York State tax withheld ... 76 Total payments (add lines 63 through 75)"

> "C Can you be claimed as a dependent on another taxpayer's federal return?"

Line 3 is "Ordinary dividends" and line 7 "Capital gain or loss"; nothing on the form computes a separate tax on qualified dividends or long-term gains. The only New York tax on income is "NYS tax on line 38 amount".

### S2. Instructions for Form IT-201 (2025), IT-201-I
https://www.tax.ny.gov/pdf/2025/inc/it201i_2025.pdf

Rounding (page 2):
> "When you enter amounts on your return, enter whole dollar amounts only. This includes amounts on any credit forms, schedules, or other forms you submit with your New York State return."
> "Drop amounts that are less than 50 cents. For example, $1.39 becomes $1. Increase amounts that are 50 cents or more to the next dollar. For example, $2.50 becomes $3."

Who must file (page 3):
> "You did not have to file a federal return but your federal adjusted gross income for 2025 plus New York additions was more than $4,000 ($3,100 if you are single and can be claimed as a dependent on another taxpayer's federal return)."

Spouses with different residence (page 3):
> "If one of you was a New York State resident and the other was a nonresident or part-year resident, you must each file a separate New York return. The resident must use Form IT-201. The nonresident or part-year resident, if required to file a New York State return, must use Form IT-203. However, if you both choose to file a joint New York State return, use Form IT-201 and both spouses' income will be taxed as full-year residents of New York State."

Item A (pages 4-5):
> "In most cases, you must use the same filing status you used on your federal return. If you did not have to file a federal return, use the filing status you would have used if you had filed."
> "One spouse is a New York State resident and the other is a nonresident or part-year resident. In this case, you must either: - file separate New York returns using filing status [3]; or - file jointly, as if you both were New York State residents, using filing status [2]."
(The status numbers are box images in the PDF; the text extracts them as blanks. The numbering follows the form order in S1.)

Item H (page 6):
> "Enter the required information for each dependent you claimed on federal Form 1040. Also enter the required information for any dependent you were entitled to claim on your federal return but chose not to"

Lines 1-19 (page 7):
> "The amount entered on line 1 (wages, salaries, tips, etc.) should be the same as the amount reported on federal Form 1040, line 1z."
> "Your New York adjusted gross income is your federal adjusted gross income after certain New York additions and New York subtractions (modifications)."

Line 20 (page 7):
> "Do you have interest income from state and local bonds and obligations from states other than New York State or its local governments? If No, go to line 21."

Line 21 (page 8):
> "Are you a public employee of New York State or its local governments? If No, go to line 22."
> "Do not enter contributions to a § 401(k) deferred arrangement, § 403(b) annuity, or § 457 deferred compensation plan."

Line 28 (page 9):
> "Did you include interest income from U.S. government bonds or other U.S. government obligations on lines 2, 6, or 11? If No, go to line 29. If Yes, enter the amount of interest income you earned from bonds or other obligations of the U.S. government."

Line 34 (pages 10-11):
> "4. For a greater tax benefit, enter the larger of the Standard or Itemized deduction on line 34 and mark an X in the appropriate box, Standard or Itemized."
> "If you are married and filing separate returns (filing status [3]), both of you must take the standard deduction unless both of you choose to itemize deductions on your New York returns."
> "New York State standard deduction table ... Single and you marked item C Yes ... $ 3,100 / Single and you marked item C No ... 8,000 / Married filing joint return ... 16,050 / Married filing separate return ... 8,000 / Head of household (with qualifying person) ... 11,200 / Qualifying surviving spouse ... 16,050"

Line 36 (page 11):
> "The value of each New York State dependent exemption is $1,000."

Lines 37-38 (page 11):
> "Subtract line 36 from line 35. The result is your taxable income. Enter this amount on both line 37 and line 38. If line 36 is more than line 35, leave line 37 and line 38 blank."

Line 39 (page 12):
> "Is line 33 (your New York adjusted gross income) $107,650 or less? If Yes, find your New York State tax using the 2025 New York State Tax Table (visit www.tax.ny.gov and search: table); or if line 38 is $65,000 or more, use the New York State tax rate schedule below. Enter the tax due on line 39. If No, see Tax computation – New York adjusted gross income of more than $107,650 below."

Line 40 household credit (pages 12-13):
> "If you marked the Yes box at item C on the front of Form IT-201, you do not qualify for this credit."
> "Filing status [1] only (Single): Use New York State household credit table 1. Filing status [2], [4], and [5]: Use New York State household credit table 2. Filing status [3] only (Married filing separate return): Use New York State household credit table 3." (status numbers are images; table 2 by elimination is MFJ, HOH, QSS)
> "New York State household credit table 1 Filing status [1] only (Single) If your federal adjusted gross income (see Note 1) is over: but not over enter on Form IT-201, line 40: $ (see Note 2) ... $ 5,000 ... $75 5,000 ... 6,000 ... 60 6,000 ... 7,000 ... 50 7,000 ... 20,000 ... 45 20,000 ... 25,000 ... 40 25,000 ... 28,000 ... 20 28,000 ... No credit is allowed"
> "New York State household credit table 2 ... And the number of dependents listed on Form IT-201, item H, plus one for you (and one for your spouse if Married filing joint return) is: ... $ 5,000 $90 105 120 135 150 165 180 15 / 5,000 ... 6,000 75 90 105 120 135 150 165 15 / 6,000 ... 7,000 65 80 95 110 125 140 155 15 / 7,000 ... 20,000 60 75 90 105 120 135 150 15 / 20,000 .. 22,000 60 70 80 90 100 110 120 10 / 22,000 .. 25,000 50 60 70 80 90 100 110 10 / 25,000 .. 28,000 40 45 50 55 60 65 70 5 / 28,000 .. 32,000 20 25 30 35 40 45 50 5 / 32,000 .. No credit is allowed"
> "If your federal adjusted gross income (see Note 4) total from both returns is: New York State household credit table 3 (see Note 5) Filing status [3] only (Married filing separate return) And the number of dependents (from both returns) listed on Form IT-201, item H (Form IT-203, item I) plus one for you and one for your spouse is: ... $ 5,000 $45 53 60 68 75 83 90 8 / 5,000 ... 6,000 38 45 53 60 68 75 83 8 / 6,000 ... 7,000 33 40 48 55 63 70 78 8 / 7,000 ... 20,000 30 38 45 53 60 68 75 8 / 20,000 ... 22,000 30 35 40 45 50 55 60 5 / 22,000 ... 25,000 25 30 35 40 45 50 55 5 / 25,000 ... 28,000 20 23 25 28 30 33 35 3 / 28,000 ... 32,000 10 13 15 18 20 23 25 3 / 32,000 ... No credit is allowed"
> Note 1: "For most taxpayers, federal adjusted gross income is the amount from Form IT-201, line 19." Note 2: "This amount could be 0 or a negative amount." Note 3: "For each individual over 7, add the amount in this column to the column 7 amount." Note 4: "... If your spouse was not required to file a New York State return, use your spouse's federal adjusted gross income as reported on their federal return". Note 5: "The credit amounts have been rounded."

Line 41 (page 13):
> "Did you have income from sources outside New York State and pay income tax to another state ...? If Yes, complete Form IT-112-R, New York State Resident Credit ... Enter the total amount of resident credit on line 41"

Line 59 sales and use tax chart (page 18), keyed on federal AGI, not on filing status:
> "If your federal adjusted gross income (line 19) is: Enter on line 59: up to $15,000* ... $ 3 $ 15,001 - $ 30,000 ... 6 30,001 - 50,000 ... 10 50,001 - 75,000 ... 15 75,001 - 100,000 ... 18 100,001 - 150,000 ... 26 150,001 - 200,000 ... 34 200,001 and greater ... 0.0175% (0.000175) of income, or $125, whichever amount is smaller"
> "If you do not owe any sales or use tax, you must enter 0 on line 59."

Lines 63-65 (page 19):
> "Line 63: Empire State child credit Do you have at least one qualifying child? (A qualifying child must be less than 17 years old on December 31st of the tax year.)"
> "Line 64 ... Would you qualify to claim the federal child and dependent care credit for 2025 (whether or not you actually claimed it)? If No, you do not qualify for this credit."
> "Line 65 ... Did you claim the federal earned income credit for 2025 on your federal income tax return, or could you have claimed it based on your federal adjusted gross income?"
> "you cannot claim both the New York State EIC and the noncustodial EIC."

Rate schedules (page 33), all quoted in section 3 below, for example:
> "Married filing jointly and qualifying surviving spouse – filing status [2] and [5] ... $ 0 $ 17,150 4% of line 38 / 17,150 23,600 $ 686 plus 4.5% of the excess over $17,150 / 23,600 27,900 976 plus 5.25% / 27,900 161,550 1,202 plus 5.5% / 161,550 323,200 8,553 plus 6% / 323,200 2,155,350 18,252 plus 6.85% / 2,155,350 5,000,000 143,754 plus 9.65% / 5,000,000 25,000,000 418,263 plus 10.3% / 25,000,000 ... 2,478,263 plus 10.9%"
> "Single and married filing separately – filing status [1] and [3] ... $ 0 $ 8,500 4% of line 38 / 8,500 11,700 $ 340 plus 4.5% of the excess over $8,500 / 11,700 13,900 484 plus 5.25% / 13,900 80,650 600 plus 5.5% / 80,650 215,400 4,271 plus 6% / 215,400 1,077,550 12,356 plus 6.85% / 1,077,550 5,000,000 71,413 plus 9.65% / 5,000,000 25,000,000 449,929 plus 10.3% / 25,000,000 ... 2,509,929 plus 10.9%"
> "Head of household – filing status [4] ... $ 0 $ 12,800 4% of line 38 / 12,800 17,650 $ 512 plus 4.5% of the excess over $12,800 / 17,650 20,900 730 plus 5.25% / 20,900 107,650 901 plus 5.5% / 107,650 269,300 5,672 plus 6% / 269,300 1,616,450 15,371 plus 6.85% / 1,616,450 5,000,000 107,651 plus 9.65% / 5,000,000 25,000,000 434,163 plus 10.3% / 25,000,000 ... 2,494,163 plus 10.9%"

Tax computation worksheets (pages 34-39), quoted in section 3, for example worksheet 1:
> "If your New York adjusted gross income (line 33) is more than $107,650, but not more than $25,000,000, and your taxable income (line 38) is $161,550 or less, then you must calculate your tax using this worksheet. 1 Enter your New York adjusted gross income from line 33 ... 2 Enter your taxable income from line 38 ... 3 Multiply line 2 by 5.5% (0.055) (Stop: If the line 1 amount is $157,650 or more, skip lines 4 through 8 and enter the line 3 amount on line 9) ... 4 Enter your New York State tax on the line 2 amount from the New York State tax rate schedule ... 5 Subtract line 4 from line 3 ... 6 Enter the excess of line 1 over $107,650 ... 7 Divide line 6 by $50,000 and round the result to the fourth decimal place ... 8 Multiply line 5 by line 7 ... 9 Add lines 4 and 8 ... Enter here and on line 39."
> Worksheet 2: "... more than $161,550, but not more than $25,000,000, and your taxable income (line 38) is more than $161,550 but not more than $323,200 ... 3 Enter your New York State tax on the line 2 amount from the New York State tax rate schedule ... 4 Recapture Base amount ... 333 5 Incremental Benefit amount ... 807 6 Enter the excess of line 1 over $161,550 ... 7 Enter the lesser of line 6 or $50,000 ... 8 Divide line 7 by $50,000 and round the result to the fourth decimal place ... 9 Multiply line 5 by line 8 ... 10 Add lines 3, 4, and 9"

### S3. 2025 New York State Tax Table for Form IT-201
https://www.tax.ny.gov/pit/file/tax-tables/it201i-2025.htm

> "If your New York adjusted gross income, Form IT-201, line 33 is more than $107,650, you cannot use these tables."
> "Example: A married couple are filing a joint return on Form IT-201. Their taxable income on line 38 is $38,275. First, they find the 38,250 - 38,300 income line. Next, they find the column for Married filing jointly and read down the column. The amount shown where the income line and filing status column meet is $1,773."
> Column headings: "At least But less than Single or Married filing separately Married filing jointly* Head of a household"
> First rows: "$0 $13 $0 $0 $0 / 13 25 1 1 1 / 25 50 2 2 2 / 50 100 3 3 3 / 100 150 5 5 5"; last row: "64,950 65,000 3,409 3,241 3,325"; another row: "11,950 12,000 498 479 479".

### S4. Form IT-196 (2025)
https://www.tax.ny.gov/pdf/2025/inc/it196_2025_fill_in.pdf

> "5 State and local (Mark an X in only one box) a Income taxes - or - b General sales tax ... 6 State and local real estate taxes ... 7 State and local personal property taxes ... 8 Other taxes ... 9 Add lines 5 through 8"
> "10 Home mortgage interest and points reported to you on federal Form 1098 ... 15 Add lines 10 through 14"
> "16 Gifts by cash or check ... 16a Qualified contributions included in line 16 ... 17 Other than by cash or check ... 18 Carryover from prior year ... 19 Add lines 16, 17, and 18"
> "Is Form IT-201 or IT-203, line 19, over $204,400? ... If No, your deduction is not limited. Add the amounts in the far right column for lines 4 through 39 and enter the amount on line 40."
> "41 State, local, and foreign income taxes (or general sales tax, if applicable), and other subtraction adjustments ... 42 Subtract line 41 from line 40 ... 44 Addition adjustments ... 45 Add lines 42, 43, and 44 ... 46 Itemized deduction adjustment ... 47 Itemized deduction after adjustment ... 48 College tuition itemized deduction (Form IT-201 filers only ...) ... 49 New York State itemized deduction (add lines 47 and 48; enter on Form IT-201, line 34 ...)"
> "3 Multiply line 2 by 10% (0.10)" (medical floor; medical is not an in-scope input)

### S5. Instructions for Form IT-196 (2025)
https://www.tax.ny.gov/pdf/2025/inc/it196i_2025.pdf

> "You can choose to itemize your deductions for New York State income tax purposes whether or not you itemized your deductions on your federal income tax return."
> "If you are married and filing separate New York State income tax returns, both of you must take the standard deduction unless both of you elect to itemize deductions on your New York State returns."
> Table 1 (separate returns): "state income tax file any other separate state income tax return, the state income tax you alone paid during the year." / "property tax paid the tax on property held as tenants by the entirety, the property tax you alone paid." / "mortgage interest paid the interest on a qualified home held as tenants by the entirety, the mortgage interest you alone paid."
> "For federal income tax purposes, the deduction for state and local taxes is generally limited to $40,000 ($20,000 if married filing separately). ... Your New York State itemized deduction for state and local taxes you paid is not subject to this federal limit"
> "you must reduce the amount of real estate taxes reported on line 6 by the total amount of credit claimed and rebate received."
> "If you did not claim an itemized deduction for taxes you paid on your federal income tax return, calculate the amounts to enter on lines 5 through 8 of Form IT-196 as if you had, using the 2017 instructions for federal Schedule A."
> "Your New York itemized deduction for the total interest you paid on line 15 is calculated using the federal rules that applied to tax year 2017."
> "... used the proceeds for purposes other than to buy, build, or improve your home, and all of these mortgages totaled over $100,000 at any time during 2025. The limit is $50,000 if married filing separately."
> "... used the proceeds to buy, build, or improve your home, and these mortgages plus any mortgages you took out on or before October 13, 1987, totaled over $1 million at any time during 2025. The limit is $500,000 if married filing separately."
> Line 16: "If you claimed an itemized deduction for gifts to charity by cash or check on your federal income tax return, enter the amount from federal Schedule A, line 11. If you did not claim an itemized deduction for gifts to charity on your federal income tax return, calculate the amount to enter on line 16 of Form IT-196 as if you had, using the 2025 instructions for federal Schedule A."
> Line 40: "Complete the Line 40, Total itemized deductions worksheet below to calculate the amount to enter on line 40 if the amount on Form IT-201, line 19 or IT-203, line 19 (Federal amount column), is over: • $408,850 if married filing jointly or qualifying surviving spouse; • $374,800 if head of household; • $340,700 if single; or • $204,400 if married filing separately."
> "1 Enter the total amounts from Form IT-196, lines 4, 9, 15, 19, 20, 28, and 39 ... 2 Enter the total amounts from Form IT-196, lines 4, 14, 16a, 20, 29, 30, and 37 ... 3 Is the amount on line 2 less than the amount on line 1? If No, stop here. ... If Yes, subtract line 2 from line 1 ... 4 Multiply line 3 by 80% (.80) ... 5 Enter the amount from Form IT-201, line 19 ... 6 Enter $408,850 if married filing jointly or qualifying surviving spouse; $374,800 if head of household; $340,700 if single; or $204,400 if married filing separately ... 7 Is the amount on line 6 less than the amount on line 5? If No, stop here. ... If Yes, subtract line 6 from line 5 ... 8 Multiply line 7 by 3% (.03) ... 9 Enter the smaller of line 4 or line 8 ... 10 Total itemized deductions. Subtract line 9 from line 1."
> "For the purposes of this section (instructions for lines 41 through 49), any reference to the IRC means the IRC as it existed before the 2018 federal law changes (Public Law 115-97, Tax Cuts and Jobs Act)."
> Line 41: "A. State and local income taxes (or general sales tax, if applicable) from Form IT-196, line 5 and any foreign income taxes included on line 8."
> "If the amount on Form IT-201, line 19 ... is more than the applicable amount in Table 1 below based on your filing status, you must complete Worksheet 2 below." Table 1: "Single ... $ 340,700 Married filing joint return [2], or qualifying surviving spouse [5] ... 408,850 Married filing separate return [3] ... Head of household [4] ... 204,400 374,800"
> Worksheet 2: "1 Enter amount from line 9 of Line 40, Total itemized deduction worksheet ... 2 Enter amount from line 3 of Line 40, Total itemized deductions worksheet ... 3 Divide line 1 by line 2 and round to the fourth decimal place ... 4 Amount of subtraction adjustment A ... 5 Amount of subtraction adjustments B and C ... 6 Add line 4 and line 5 ... 7 Multiply line 6 by line 3 ... 8 Subtract line 7 from line 6 ... 9 Enter the amount of subtraction adjustments D and E ... 10 Enter the amount from Worksheet 1, line 5 ... 11 Add lines 8, 9, and 10. Enter the total on Form IT-196, line 41"
> Line 46: "If your New York Adjusted Gross Income (NYAGI) (Form IT-201, line 33 or Form IT-203, line 32) is: • $100,000 or less, leave line 46 blank and go to line 47; • more than $100,000 but not more than $475,000, fill in Worksheet 3 below; • more than $475,000 but not more than $525,000, fill in Worksheet 4 below; • more than $525,000 but not more than $1,000,000, enter 50% (.50) of line 45 on line 46; • more than $1,000,000, leave line 46 blank and go to line 47."
> Worksheet 3: "1 NYAGI ... 2 Filing status [1] or [3] enter $100,000 or filing status [4] enter $150,000, or filing status [2] or [5] enter $200,000 ... 3 Subtract line 2 from line 1. (If line 2 is more than line 1, leave line 46 blank. Do not continue with this worksheet.) ... 4 Enter the lesser of line 3 or $50,000 ... 5 Divide line 4 by $50,000 and round to the fourth decimal place ... 6 Enter 25% (.25) of line 45 ... 7 Multiply line 5 by line 6"
> Worksheet 4: "1 Enter the excess of NYAGI over $475,000 (cannot exceed $50,000) ... 2 Divide line 1 by $50,000 and round to the fourth decimal place ... 3 Enter 25% (.25) of line 45 ... 4 Multiply line 2 by line 3 ... 5 Add lines 3 and 4"
> Line 47: "• $100,000 or less, enter the amount from line 45; • more than $100,000 but not more than $1,000,000, subtract line 46 from line 45; • more than $1,000,000, but not more than $10,000,000, enter 50% of line 19; • more than $10,000,000, enter 25% of line 19."
> Line 49: "If you are married and filing separate returns (filing status [3]), both of you must take the standard deduction unless both of you elect to itemize deductions on your New York returns"

(The status numbers in worksheet 3 are box images in the PDF; the dollar amounts per status were confirmed against Tax Law 615(f) in S22.)

### S6. Form IT-213 (2025), Claim for Empire State Child Credit
https://www.tax.ny.gov/pdf/2025/inc/it213_2025_fill_in.pdf

> "1 Number of qualifying children under age 4 ... 2 Multiply line 1 by 1,000 ... 3 Number of qualifying children at least 4 years old but under age 17 ... 4 Multiply line 3 by 330 ... 5 Add lines 2 and 4 ... 6 Enter your federal adjusted gross income rounded down to the nearest $1,000 (see instructions) ... 7 Is the amount on line 6 less than the amount for your filing status?: Married filing a joint return - $110,000 Single, head of household or qualifying surviving spouse - $75,000 Married filing a separate return - $55,000 If yes, enter 0 If no, subtract the amount for your filing status from line 6 and enter the result ... 8 Multiply line 7 by 1.65% (.0165) ... 9 Subtract line 8 from line 5. This is your Empire State child credit"

### S7. Instructions for Form IT-213 (2025)
https://www.tax.ny.gov/pdf/2025/inc/it213i_2025.pdf

> "For tax year 2025 New York State has decoupled from the federal child tax credit. The New York State credit is now $1,000 for each qualifying child under four years old and $330 for each qualifying child at least age 4 but less than 17 years old, subject to income limitations."
> "The Empire State child credit is available to full year residents who have at least one qualifying child."
> Qualifying child: "is your child, sibling, stepsibling, or a descendant of any such individual ...", "lived with you for more than half the year", "is under 17 years old on December 31", "did not provide over half of their own support", "is a citizen or national of the United States or an individual with an individual taxpayer identification number"
> "If the parents of the qualifying child are not filing a joint return, the child is considered the qualifying child of the parent that the child lived with for the longest amount of time during the year."
> "The credit amount will be reduced by $16.50 for every $1,000 your federal adjusted gross income exceeds the income threshold for your filing status"
> "If you do not use the full amount of the credit against your tax liability this year, you may request a refund or apply the overpayment to next year's tax."
> "Line 6: Round down the amount from Form IT-201, line 19 to the nearest $1,000. If the amount is zero or less, enter 0. For example, decrease $35,999 to $35,000."
> "Line 9: Enter this amount on Form IT-201, line 63. Note: If the amount is zero or less, you are not eligible to claim the Empire State child credit."

### S8. Form IT-215 (2025), Claim for Earned Income Credit
https://www.tax.ny.gov/pdf/2025/inc/it215_2025_fill_in.pdf

> "1 Did you claim the federal earned income credit? If No, stop; you do not qualify for these credits. 2 Is your investment income (see instructions) greater than $11,950? If Yes, stop"
> "3 Is your federal filing status Married filing separate and do you meet the requirements to be considered unmarried for the purposes of the earned income credit?"
> "9 Enter your federal adjusted gross income (from Form IT-201, line 19 ...) 10 Amount of federal EIC claimed (from federal Form 1040, line 27a) 11 New York State earned income credit (NYS EIC) rate 30% (.30) 12 Tentative NYS EIC (multiply line 10 by line 11 ...) ... 13 Enter the amount from Worksheet B, line 5 ... 14 New York State household credit (from Form IT-201, line 40 ...) 15 Enter the smaller of line 13 or line 14 16 Allowable New York State earned income credit (subtract line 15 from line 12 ...)"
> "Worksheet B 1 New York State tax (from Form IT-201, line 39 ...) 2 Resident credit (see instructions) 3 Accumulation distribution credit (see instructions) 4 Add lines 2 and 3 5 Subtract line 4 from line 1 (if line 4 is more than line 1, enter 0). Enter here and on line 13"

### S9. Instructions for Form IT-215 (2025)
https://www.tax.ny.gov/pdf/2025/inc/it215i_2025.pdf

> "Generally, if you claimed the federal earned income tax credit, you qualify for the New York State earned income credit (EIC)."
> "You may qualify for the noncustodial parent New York State earned income credit instead of the New York State EIC if you: • are a full-year New York State resident, • are a noncustodial parent, and • pay child support through a New York State Support Collection Unit."
> "Line 2: If your investment income is more than $11,950, you cannot claim the New York State and New York City EIC."
> "Line 16: ... Residents: Enter the amount on Form IT-201, Resident Income Tax Return, line 65."
> "Line 2 [Worksheet B]: Enter the amount from Form IT-112-R, New York State Resident Credit, line 30"
> "You and your spouse may agree to split the total amount on line 16 however you choose" (line 17, only for joint federal filers required to file separate New York returns)

### S10. Form IT-216 (2025), Claim for Child and Dependent Care Credit
https://www.tax.ny.gov/pdf/2025/inc/it216_2025_fill_in.pdf

> "1 Is your New York State filing status Married filing separate return, and did you check box A on your federal Form 2441"
> "3a Total of line 3, column C amounts ... 3b Enter the amount from Worksheet 1, line 16, if applicable"
> "5 Enter the smallest of: – line 3a above; or – line 3b above; or – 3,000 if one qualifying person, 6,000 if two qualifying persons, 7,500 if three qualifying persons, 8,500 if four qualifying persons, or 9,000 if five or more qualifying persons"
> "6 Enter your earned income ... 7 If your filing status is Married filing joint return, enter your spouse's earned income; all others, enter the amount from line 6 ... 8 Enter the smallest of line 5, 6, or 7. (If the amount is zero or less, enter 0.) 9 Enter the amount from Form IT-201, line 19 ... 10 Enter the decimal amount that applies to the amount on line 9 from the Table for line 10 in the instr. 11 Multiply line 8 by the decimal amount on line 10"
> "13 Enter your New York adjusted gross income (Form IT-201 filers, line 33 ...) Use the New York State child and dependent care credit limitation table in the instructions to determine the decimal to be entered on this line 14 Multiply line 12 by the decimal amount on line 13. This is your New York State child and dependent care credit"
> "25 Add lines 14 and 24; also enter this amount on Form IT-201, line 64."

### S11. Instructions for Form IT-216 (2025)
https://www.tax.ny.gov/pdf/2025/inc/it216i_2025.pdf

> "If you qualify to claim the federal child and dependent care credit, you can claim the New York State credit (whether you actually claim the federal credit or not)."
> "Married persons filing separate federal and New York State returns – If your filing status is Married filing separate return and all of the following apply, you are considered unmarried for purposes of calculating the child and dependent care credit: • you lived apart from your spouse during the last six months of the tax year; and • the qualifying person lived in your home more than half of the tax year; and • you provided over half the cost of keeping up your home. ... If you do not meet all the requirements to be treated as unmarried, you generally cannot claim the credit."
> "the credit must be claimed on the return of the spouse with the lower taxable income (calculated without regard to the credit)." (joint federal, separate New York returns because one spouse is a nonresident)
> "Also, expenses paid through a dependent care account are not qualified expenses."
> Worksheet 1: "11 Enter $5,000 ($2,500 if married filing separately and you were required to enter your spouse's earned income on line 9) plus any amount entered on line 2 ... 12 Enter $3,000 if one qualifying person, $6,000 if two qualifying persons, $7,500 if three qualifying persons, $8,500 if four qualifying persons, and $9,000 if five or more qualifying persons ... 13 Enter the smaller of line 10 or 11 ... 14 Subtract line 13 from line 12. If zero or less, stop; you cannot take the credit ... 15 Enter the qualified expenses you incurred and paid in 2025, less any amount in line 13 above ... 16 Enter the smaller of line 14 or 15. Also, enter this amount on Form IT-216, line 3b"
> "Earned income – Generally, this is your wages, salaries, tips, and other taxable employee compensation. This is the amount shown on Form IT-201, line 1 ..."
> "If your spouse is a student or disabled during the tax year, they are treated as having earned income. The earned income for each month is considered to be at least $250 if there is one qualifying person in your home, or at least $500 if there are two or more."
> "If either the line 6 or line 7 amount is zero or less, stop."
> "Table for line 10 If line 9 is – Over But not over Decimal amount is $ – 15,000 * .35 15,000 – 17,000 .34 17,000 – 19,000 .33 19,000 – 21,000 .32 21,000 – 23,000 .31 23,000 – 25,000 .30 25,000 – 27,000 .29 27,000 – 29,000 .28 29,000 – 31,000 .27 31,000 – 33,000 .26 33,000 – 35,000 .25 35,000 – 37,000 .24 37,000 – 39,000 .23 39,000 – 41,000 .22 41,000 – 43,000 .21 43,000 – No limit .20"
> "Line 13 – The New York State child and dependent care credit depends on the amount of your New York adjusted gross income."
> "Residents: Enter the line 14 amount on Form IT-201, line 64."
> Limitation table (page 7), "New York State child and dependent care credit limitation table If your New York adjusted gross income is - Over But not over Enter on line 13 $ - 25,000* 1.100 ..." through "65,000 150,000 0.600 / 150,000 No Limit 0.200". Every row is transcribed in section 4.4.

### S12. Form IT-112-R (2025), New York State Resident Credit
https://www.tax.ny.gov/pdf/2025/inc/it112r_2025_fill_in.pdf

> "Tax Law – Section 620"
> "A Amount reported on New York State return B Amount sourced to and taxed by other taxing authority"
> "18 Federal adjusted gross income (subtract line 17 from line 16) 19 New York State adjustments (see instructions) 20 New York State adjusted gross income (see instructions) 21 Capital gain portion of lump-sum distributions (see instr.) 22 Add lines 20 and 21"
> "24a Taxpayer, including amounts paid on a group (composite) return for the taxpayer ... 24b Entity on behalf of the taxpayer that were substantially similar to New York State's pass-through entity tax ... 24 Total income tax imposed (add lines 24a and 24b) 25 New York State tax payable (see instructions) 26 Divide line 22, column B, by line 22, column A (round to the fourth decimal place; see instructions) 27 Multiply line 25 by line 26 28 Enter amount from line 24 or line 27, whichever is less ... 30 Add lines 28 and 29"
> "Part 3 – Application of Credit 31 Tax due before credits (see instructions) 32 Other credits that you applied before this credit (see instructions) 33 Subtract line 32 from line 31 34 Enter the amount from line 30 or line 33, whichever is less"

### S13. Instructions for Form IT-112-R (2025)
https://www.tax.ny.gov/pdf/2025/inc/it112ri_2025.pdf

> "This credit is allowable only for the portion of the tax that applies to income sourced to and taxed by the other taxing authority while you were a New York State resident."
> "You may not claim a credit for tax paid to the other taxing authority on any amount of income, gain, loss, or deduction arising from interest or dividends from intangible assets unless it is received from an asset connected with a trade or business conducted in the other taxing authority."
> "If you marked filing status [3] Married filing separate return on Form IT-201 ... and if only one spouse paid tax to another taxing authority, the credit must be calculated and claimed on that spouse's separate return. The spouse who did not have tax payable to the other taxing authority cannot claim any part of the credit."
> "Residents and part-year residents: Do not enter in column A or B any income that is taxable to the other taxing authority but not taxable to New York State."
> "Column A: ... If you marked filing status [2] Married filing joint, include in column A the amounts for both spouses, even if the income of only one spouse was sourced to and taxed by the other taxing authority."
> "Column B: Calculate the amount of credit on an adjusted gross income basis. The amount of an item sourced to and taxed by the other jurisdiction that you must enter in column B is the gross amount minus applicable expenses and losses which would be deductible in calculating federal adjusted gross income. ... In column B, enter any federal adjustments to income allowed by the other taxing jurisdiction."
> "Line 20 New York adjusted gross income: In column A, the net New York State adjustment on line 19 must be added to or subtracted from federal adjusted gross income on line 18. In column B, enter the amount from line 18, column B."
> "Line 24 The amount of income tax imposed is the amount of income tax you calculated on your return for the other taxing authority minus any credits allowed against this tax. Do not include use tax or the tax on income that is taxed by the other taxing authority but is not taxed by New York State. Do not enter tax withheld, estimated tax payments, or payments of balances due on this line."
> "Line 25 ... Form IT-201 and Form IT-205 filers: Complete the following worksheet. ... a Enter New York State tax from Form IT-201, line 39, plus the tax from Form IT-230, Part 2, line 2 ... b Enter your New York State household credit, if any, from Form IT-201, line 40 ... c New York State tax payable (subtract line b from line a). Enter this amount on line 25."
> "Line 26: Round to the fourth decimal place. For example, if the amount on line 22 in column B was $12,000 and the amount on line 22 in column A was $36,000, the result would be 0.3333. ... If the amount on line 22 in column B is more than the amount on line 22 in column A, the result will be more than 1.0000. For example, if the amounts used were $25,000 divided by $15,000, the result would be 1.6667."
> "Line 28: The resident credit may not decrease the amount of New York State tax you owe to an amount less than would have been due if the income sourced to and taxed by other jurisdictions was excluded from your New York State income."
> "Line 31 Form IT-201 filers: Enter the tax from Form IT-201, line 39, plus any amount from Form IT-201-ATT, Other Tax Credits and Taxes, line 21."
> "Line 32: If you are applying any credits against the tax before this credit, enter those amounts here. Apply credits in the following order: 1. household credit 2. any credits that cannot be carried over or refunded 3. any credits that can be carried over for a limited duration 4. any credits that can be carried over for an unlimited duration 5. refundable credits"
> "Line 34: Enter the line 34 amount on Form IT-201, line 41"
> Dual residency: "You cannot claim this credit if: • you are a resident of New York State for personal income tax purposes, and • a resident of another state for income tax purposes under its law, and • the other state allows a credit against its tax for the total resident tax paid to New York State."

### S14. Instructions for Form IT-225 (2025), New York State Modifications
https://www.tax.ny.gov/pdf/2025/inc/it225i_2025.pdf

> "A-101: New York City flexible benefits program (IRC 125) If any federal Form W-2 wage and tax statement shows that an amount was deducted or deferred from your salary under a flexible benefits program established by New York City or certain other New York City public employers on your or a decedent's behalf, then enter that amount."
> "Do not enter contributions to an IRC § 401(k) deferred arrangement, IRC § 403(b) annuity, or IRC § 457 deferred compensation plan."

The full list of addition codes (A-101 to A-121, A-201 to A-224, A-301 to A-304, EA-901) was read; none concerns health savings accounts, health premiums, health FSAs, or dependent care assistance of a private employee.

### S15. Instructions for Form IT-214 (2025), Real property tax credit
https://www.tax.ny.gov/pdf/2025/inc/it214i_2025.pdf

> "The real property tax credit may be available to New York State residents who have federal adjusted gross income (FAGI) of $18,000 or less, and pay real property taxes or rent for their residences, or both."
> "The current market value of all real property you owned, such as houses, garages, and land, was $85,000 or less."

### S16. Chapter 59 of the Laws of 2025, budget revenue bill S.3009-C / A.3009-C (enacted text)
https://legislation.nysenate.gov/pdf/bills/2025/A3009C (identical PDF at .../S3009C)

Part B, section 1, Tax Law 601(a)(1)(B)(vii), married filing jointly, 2026:
> "Over $2,155,350 but not over $143,430 plus 9.65% of excess $5,000,000 over $2,155,350 / Over $5,000,000 but not over $417,939 plus 10.30% of excess $25,000,000 over $5,000,000 / Over $25,000,000 $2,477,939 plus 10.90% of excess over $25,000,000"
(the earlier 2026 rows were quoted in research file 03 from the same document and are tabulated in section 3.1; they were re-read here: "Not over $17,150 3.90% ... $669 plus 4.40% ... $953 plus 5.15% ... $1,174 plus 5.40% ... $8,391 plus 5.90% ... $17,928 plus 6.85%")

Part B, section 3, Tax Law 601(b)(1)(B)(vi) and (vii), head of household:
> "(vi) For taxable years beginning in two thousand twenty-three and before two thousand [twenty-eight] twenty-six the following rates shall apply: ... Not over $12,800 4% ... Over $107,650 but not over $269,300 $5,672 plus 6.00% ..."
> "(vii) For taxable years beginning after two thousand twenty-five and before two thousand twenty-seven ... Not over $12,800 3.90% of the New York taxable income / Over $12,800 but not over $17,650 $499 plus 4.40% of excess over $12,800 / Over $17,650 but not over $20,900 $712 plus 5.15% of excess over $17,650 / Over $20,900 but not over $107,650 $879 plus 5.40% of excess over $20,900 / Over $107,650 but not over $269,300 $5,564 plus 5.90% of excess over $107,650 / Over $269,300 but not over $1,616,450 $15,101 plus 6.85% of excess over $269,300 / Over $1,616,450 but not over $5,000,000 $107,381 plus 9.65% of excess over $1,616,450 / Over $5,000,000 but not over $25,000,000 $433,894 plus 10.30% of excess over $5,000,000 / Over $25,000,000 $2,493,894 plus 10.90% of excess over $25,000,000"

Part B, section 5, Tax Law 601(c)(1)(B)(vii), single and married filing separately (subsection (c) covers "unmarried individuals, married individuals filing separate returns and estates and trusts"):
> "Not over $8,500 3.90% of the New York taxable income / Over $8,500 but not over $11,700 $332 plus 4.40% of excess over $8,500 / Over $11,700 but not over $13,900 $473 plus 5.15% of excess over $11,700 / Over $13,900 but not over $80,650 $586 plus 5.40% of excess over $13,900 / Over $80,650 but not over $215,400 $4,191 plus 5.90% of excess over $80,650 / Over $215,400 but not over $1,077,550 $12,141 plus 6.85% of excess over $215,400 / Over $1,077,550 but not over $5,000,000 $71,198 plus 9.65% of excess over $1,077,550 / Over $5,000,000 but not over $25,000,000 $449,714 plus 10.30% of excess over $5,000,000 / Over $25,000,000 $2,509,714 plus 10.90% of excess over $25,000,000"

Part B, sections 2, 4, 6: clauses (viii) "For taxable years beginning after two thousand twenty-six and before two thousand thirty-three" (3.80%, 4.30%, 5.05%, 5.30%, 5.80% ...) and (ix) after 2032. Not used for 2025 or 2026.

Part B, section 7 (d-4 limited to 2023-2025):
> "for taxable years beginning on or after two thousand twenty-three and before two thousand [twenty-eight] twenty-six, there is hereby imposed a supplemental tax"

Part B, section 8, new Tax Law 601(d-5), 2026:
> "(d-5) Alternative tax table benefit recapture. ... for taxable years beginning on or after two thousand twenty-six and before two thousand twenty-seven, there is hereby imposed a supplemental tax in addition to the tax imposed under subsections (a), (b) and (c) of this section for the purpose of recapturing the benefit of the tax tables contained in such subsections."
> "(1) For resident married individuals filing joint returns and resident surviving spouses: (A) If New York adjusted gross income is greater than $107,650, but not over $25,000,000: (i) the recapture base and incremental benefit shall be determined by New York taxable income as follows: Greater than Not over Recapture Base Incremental Benefit $27,900 $161,550 $0 $333 / $161,550 $323,200 $333 $807 / $323,200 $2,155,350 $1,140 $3,071 / $2,155,350 $5,000,000 $4,211 $60,350 / $5,000,000 $25,000,000 $64,561 $32,500"
> "(ii) the applicable amount ... $27,900 $161,550 New York adjusted gross income minus $107,650 / $161,550 $323,200 New York adjusted gross income minus $161,550 / $323,200 $2,155,350 New York adjusted gross income minus $323,200 / $2,155,350 $5,000,000 New York adjusted gross income minus $2,155,350 / $5,000,000 $25,000,000 New York adjusted gross income minus $5,000,000"
> "(iii) the phase-in fraction shall be a fraction, the numerator of which shall be the lesser of fifty thousand dollars or the applicable amount and the denominator of which shall be fifty thousand dollars; and (iv) the supplemental tax due shall equal the sum of the recapture base and the product of (i) the incremental benefit and (ii) the phase-in fraction. Provided, however, that if the New York taxable income of the taxpayer is less than twenty-seven thousand nine hundred dollars, the supplemental tax shall equal the difference between the product of 5.40 percent and New York taxable income and the tax table computation on the New York taxable income set forth in paragraph one of subsection (a) of this section, multiplied by a fraction, the numerator of which is the lesser of fifty thousand dollars or New York adjusted gross income minus one hundred seven thousand six hundred fifty dollars, and the denominator of which is fifty thousand dollars."
> "(B) If New York adjusted gross income is greater than twenty-five million dollars, the supplemental tax due shall equal the difference between the product of 10.90 percent and New York taxable income and the tax table computation on the New York taxable income set forth in paragraph one of subsection (a) of this section."
> "(2) For resident heads of households: ... $107,650 $269,300 $0 $787 / $269,300 $1,616,450 $787 $2,559 / $1,616,450 $5,000,000 $3,346 $45,260 / $5,000,000 $25,000,000 $48,606 $32,500" ; applicable amounts "$107,650 $269,300 New York adjusted gross income minus $107,650 / $269,300 $1,616,450 New York adjusted gross income minus $269,300 / $1,616,450 $5,000,000 New York adjusted gross income minus $1,616,450 / $5,000,000 $25,000,000 New York adjusted gross income minus $5,000,000" ; "Provided, however, that if the New York taxable income of the taxpayer is less than one hundred seven thousand six hundred fifty dollars, the supplemental tax shall equal the difference between the product of 5.90 percent and New York taxable income and the tax table computation on the New York taxable income set forth in paragraph one of subsection (b) of this section, multiplied by a fraction, the numerator of which is the lesser of fifty thousand dollars or New York adjusted gross income minus one hundred seven thousand six hundred fifty dollars" ; "(B) ... 10.90 percent ... subsection (b)"
> "(3) For resident unmarried individuals, resident married individuals filing separate returns and resident estates and trusts: ... $80,650 $215,400 $0 $567 / $215,400 $1,077,550 $567 $2,047 / $1,077,550 $5,000,000 $2,614 $30,172 / $5,000,000 $25,000,000 $32,786 $32,500" ; applicable amounts "$80,650 $215,400 New York adjusted gross income minus $107,650 / $215,400 $1,077,550 New York adjusted gross income minus $215,400 / $1,077,550 $5,000,000 New York adjusted gross income minus $1,077,550 / $5,000,000 $25,000,000 New York adjusted gross income minus $5,000,000" ; "Provided, however, that if the New York taxable income of the taxpayer is less than eighty thousand six hundred fifty dollars, the supplemental tax shall equal the difference between the product of 5.90 percent and New York taxable income and the tax table computation on the New York taxable income set forth in paragraph one of subsection (c) of this section, multiplied by a fraction, the numerator of which is the lesser of fifty thousand dollars or New York adjusted gross income minus one hundred seven thousand six hundred fifty dollars" ; "(B) ... 10.90 percent ... subsection (c)"

Part C, Empire State child credit, Tax Law 606(c-1)(1-a):
> "(A) For taxable years beginning on and after January first, two thousand twenty-five, and before January first, two thousand twenty-six, a resident taxpayer shall be allowed a credit as provided herein, equal to the sum of: (i) one thousand dollars times the number of qualifying children of the taxpayer aged three or younger, and (ii) three hundred thirty dollars times the number of qualifying children of the taxpayer who have attained age four and not yet attained age seventeen."
> "(B) For taxable years beginning on and after January first, two thousand twenty-six, and before January first, two thousand twenty-eight, a resident taxpayer shall be allowed a credit as provided herein, equal to the sum of: (i) one thousand dollars times the number of qualifying children of the taxpayer aged three or younger, and (ii) five hundred dollars times the number of qualifying children of the taxpayer who have attained age four and not yet attained age seventeen."
> "(C) The amount of the credit allowable under subparagraphs (A) and (B) of this paragraph shall be reduced (but not below zero) by sixteen dollars and fifty cents for each one thousand dollars by which the taxpayer's federal adjusted gross income exceeds the threshold amount. ... (i) one hundred ten thousand dollars in the case of married taxpayers filing jointly; (ii) seventy-five thousand dollars in the case of a taxpayer filing as single, head of household, or qualified surving spouse; and (iii) fifty-five thousand dollars in the case of a married taxpayer filing a separate return."
> "(ii) If the parents claiming any qualifying child do not file a joint return together, such child shall be treated as the qualifying child of: (I) the parent with whom the child resided for the longest period of time during the taxable year, or (II) if the child resides with both parents for the same amount of time during such taxable year, the parent with the highest federal adjusted gross income"

### S17. Chapter 59 of the Laws of 2026, budget revenue bill S.9009-C / A.10009-C (enacted text)
https://legislation.nysenate.gov/pdf/bills/2025/A10009C (identical PDF at .../S9009C)

Title: "AN ACT to amend the tax law and the administrative code of the city of New York, in relation to enhancing and reforming the child and dependent care credit (Part A); to amend the tax law, in relation to excluding certain tips earned from New York adjusted gross income (Part B); to amend the tax law, in relation to retaining the deductibility of certain charitable contributions (Part C)"

Part A, section 1 (old credit limited to years before 2026):
> "(1) A For taxable years beginning before January first, two thousand twenty-six, a taxpayer shall be allowed a credit as provided herein equal to the applicable percentage of the credit allowable under section twenty-one of the internal revenue code"

Part A, section 2, new Tax Law 606(c-2):
> "(c-2) New York state child and dependent care credit. (1) For taxable years beginning on or after January first, two thousand twenty-six, an eligible taxpayer shall be allowed a credit as provided herein to enable the eligible taxpayer to be gainfully employed or a full-time student at an educational institution for any period of the taxable year. If the amount of the credit allowed under this subsection for any taxable year shall exceed the eligible taxpayer's tax for such year, the excess shall be treated as an overpayment of tax to be credited or refunded ... provided, however, that no interest shall be paid thereon."
> "(A) "Eligible taxpayer" shall mean a resident individual as defined in paragraph one of subsection (b) of section six hundred five of this article who, during the taxable year: (i) is not a dependent of another taxpayer pursuant to section one hundred fifty-two of the internal revenue code; and (ii) is not a resident married individual filing a separate return unless such individual meets the conditions in paragraph four of subdivision (e) of section twenty-one of the internal revenue code. Provided, however, where married individuals file a joint federal return, but are required to determine their New York taxes separately ... the credit allowed pursuant to this subsection may only be applied against the tax imposed on the spouse with the lower New York adjusted gross income."
> "(B) "Qualifying individual" shall mean an individual who: (i) is under the age of thirteen at the close of the taxable year or is physically or mentally incapable of caring for themselves during the taxable year; (ii) resides with the eligible taxpayer for more than one-half of the taxable year; and (iii) is claimed as a dependent pursuant to section one hundred fifty-two of the internal revenue code, or could otherwise be claimed as a dependent."
> "(C) "Earned income" shall mean the wages, salaries, tips and other employee compensation, and those items of gross income which are includible in the computation of net earnings from self-employment."
> "(D) (i) "Qualifying expenses" shall mean the sum of the amount incurred and paid in the taxable year directly by an eligible taxpayer for: a. services provided in and about the eligible taxpayer's residence to provide care for any qualifying individual, including such expenses for the room and board of any such caregiver; and b. non-overnight services provided outside of the eligible taxpayer's residence to provide care for any qualifying individual; provided, however, that amounts incurred or paid for which the primary purpose is educational shall not be included."
> "(ii) Provided, however, "qualifying expenses" shall not include: a. any amounts paid whereby the taxpayer receives reimbursement or are paid from funds provided by a government entity, dependent care account, or other third party"
> "(iii) ... an eligible taxpayer's qualifying expenses shall not exceed: a. three thousand dollars, in the case of an eligible taxpayer with one qualifying individual; b. six thousand dollars, ... two qualifying individuals; c. seven thousand five hundred dollars, ... three qualifying individuals; d. eight thousand five hundred dollars, ... four qualifying individuals; and e. nine thousand dollars, ... five or more qualifying individuals. Provided, further, that an eligible taxpayer's qualifying expenses shall not exceed such eligible taxpayer's earned income ..., or in the case of a married eligible taxpayer filing a joint return, the lesser of the earned income of each spouse determined separately."
> "(E) "Applicable percentage" shall mean: (i) fifty-five percent in the case of an eligible taxpayer with a New York adjusted gross income determined pursuant to section six hundred twelve of this article of fifteen thousand dollars or less; or (ii) fifty-five percent reduced by twenty-five hundred thousandths of a percentage point for each dollar of an eligible taxpayer's New York adjusted gross income determined pursuant to section six hundred twelve of this article in excess of fifteen thousand dollars. Provided, however, that the applicable percentage for an eligible taxpayer shall not be reduced below four percent."
> "(3) The amount of the credit allowed to an eligible taxpayer under this subsection shall be the product of the eligible taxpayer's qualifying expenses ... and the applicable percentage .... Provided, however, the credit allowed under this subsection shall be reduced by twenty dollars for each one thousand dollars by which the eligible taxpayer's New York adjusted gross income determined pursuant to section six hundred twelve of this article exceeds seven hundred fifty thousand dollars."
> "(5) Any references to the internal revenue code in this subsection shall be to the internal revenue code as it existed prior to January first, two thousand twenty-five."
> "§ 5. This act shall take effect immediately."

Part B: "(48) For taxable years beginning on or after January first, two thousand twenty-six, an amount of up to twenty-five thousand dollars to the extent allowed as a federal deduction pursuant to section two hundred twenty-four of the internal revenue code." (tips subtraction; out of scope)
Part C, Tax Law 615(g), effective "taxable years beginning on or after January 1, 2026": keeps the 50% (New York AGI over $1,000,000) and 25% (over $10,000,000) charitable rules and adds paragraph (3) on organizations whose federal exemption is revoked.

Searched the whole bill text for amendments to sections 601, 606(b), 606(c-1), 606(d), 614 and 616: none (the only Article 22 amendments are 606(c) and new (c-2), 606(n), (n-2), (eee), 612(b) and (c), 615(g), 697(e)).

### S18. NY Senate bill page S9009-C (status)
https://www.nysenate.gov/legislation/bills/2025/S9009/amendment/C

> "Current Bill Status - Signed by Governor"
> Actions: "signed chap.59" (May 28, 2026)

### S19. NY Tax Law section 601 (current text, NY Senate)
https://www.nysenate.gov/legislation/laws/TAX/601

> "Viewing most recent revision (from 2025-07-11)."
The (d-5) text shown matches S16 (heads of household: "$107,650 - $269,300 ... $0 ... $787"; "$269,300 - $1,616,450 ... $787 ... $2,559"; unmarried and separate: "$80,650 - $215,400 ... $0 ... $567"). The fetch tool returned the (d-5) tables as a summary, not verbatim; the verbatim text used is the enacted bill (S16).

### S20. NY Tax Law section 606 (current text, NY Senate)
https://www.nysenate.gov/legislation/laws/TAX/606

> "Viewing most recent revision (from 2026-10-23)"
> (d) earned income credit: "(vii) thirty percent for taxable years beginning in two thousand three and thereafter." / "(ii) reduced by the credit permitted under subsection (b) of this section." / residents: "shall pay as an overpayment, without interest, the amount of such excess."
> (b) household credit: "shall be permitted one-half the credit otherwise allowed his or her household." (husband or wife required to file a separate New York return)
> (c-2): "For taxable years beginning on or after January first, two thousand twenty-six, an eligible taxpayer" ... "(i) fifty-five percent in the case of an eligible taxpayer" ... "the applicable percentage for an eligible taxpayer shall not be reduced below four percent."
> (c-1)(1-a)(B): "(i) one thousand dollars times the number of qualifying children of the taxpayer aged three or younger" / "(ii) five hundred dollars times the number of qualifying children of the taxpayer who have attained age four"

### S21. NY Tax Law section 614 (standard deduction)
https://www.nysenate.gov/legislation/laws/TAX/614

> "Viewing most recent revision (from 2018-04-27)"
> (f): "shall be the amounts set forth in this section adjusted by the cost of living adjustment" (the adjustment refers to section 601-a for tax years 2013 through 2017 only)
> Base amounts in the text: (a) unmarried "shall be seven thousand five hundred dollars"; (b) joint and surviving spouse "shall be fifteen thousand dollars"; (c) head of household "shall be ten thousand five hundred dollars"; (d) separate "seven thousand five hundred dollars"; (e) dependent filer "shall be three thousand dollars".
(The fetch tool paraphrased the surrounding sentences; the short quoted fragments are verbatim.)

### S22. NY Tax Law section 615 (itemized deduction)
https://www.nysenate.gov/legislation/laws/TAX/615

> "Viewing most recent revision (from 2026-06-05)" (revision list: 2026-06-05, 2024-05-03, 2019-04-19, 2018-04-27, ...)
> (a): "as such deductions existed immediately prior to the enactment of Public Law 115-97"
> (c)(1): "or income taxes imposed by this state or any other taxing jurisdiction"
> (f)(1)(A) unmarried and separate: "the excess of such individual's New York adjusted gross income over one hundred thousand dollars"
> (f)(1)(B) joint: "the excess of such individual's New York adjusted gross income over two hundred thousand dollars"
> (f)(1)(C) head of household: "the excess of such individual's New York adjusted gross income over one hundred fifty thousand dollars"
> (f)(2): "the excess of such individual's New York adjusted gross income over four hundred seventy-five thousand dollars"
> (g)(1): "for taxable years beginning in two thousand nine or after two thousand twenty-four" (50% of charitable deduction over $1,000,000)
> (g)(2): "for taxable years beginning after two thousand nine and ending before two thousand thirty" (25% over $10,000,000)
No text mentioning 2026 or 2027 was found in the current section.

### S23. NY Tax Law section 620 (resident credit)
https://www.nysenate.gov/legislation/laws/TAX/620

> "Viewing most recent revision (from 2021-04-23)" (as reported by the fetch tool)
> (a): "A resident shall be allowed a credit against the tax otherwise due under this article" ... "for any income tax imposed on such individual for the taxable year by another state of the United States"
> (c)(1): "shall not exceed the percentage of the tax otherwise due under this article determined by dividing"
> (c)(2): "The credit under this section shall not reduce the tax otherwise due under this article" ... "to an amount less than would have been due if the income subject to taxation by such other jurisdiction were excluded"

### S24. NY Tax Law section 616 (dependent exemption)
https://www.nysenate.gov/legislation/laws/TAX/616

> "a resident individual shall be allowed a New York exemption of one thousand dollars for each exemption" ("taxable years beginning after nineteen hundred eighty-seven")
> "Viewing most recent revision (from 2014-09-22)"

### S25. NY Tax Department, Empire State child credit page
https://www.tax.ny.gov/pit/credits/empire_state_child_credit.htm

> "Updated: March 10, 2026"
> 2026 and 2027: "$1,000 per qualifying child under four years old; plus" "$500 per qualifying child at least age four but less than 17 years old."
> "The credit amount is reduced by $16.50 for every $1,000"
> "$110,000 for a married filing joint return;" "$75,000 for a single, head of household, or qualifying surviving spouse return;" "$55,000 for a married filing separate return."
> "if you are a full-year New York State resident and have at least one qualifying child less than 17 years old"
> "This refundable credit provides support to eligible families."

### S26. NY Tax Department, Child and dependent care credit page
https://www.tax.ny.gov/pit/credits/child_and_dependent_care_credit.htm

> "Updated: November 5, 2025"
> "full-year residents" ... "fully refundable" / "nonresidents" ... "nonrefundable" / "part-year residents" ... "partially refundable" (the page joins each pair with a long dash, left out here)
The page does not mention the 2026 credit.

### S27. NYS-50-T-NYS (1/26), withholding tables effective January 1, 2026
https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf

> "NYS-50-T-NYS (1/26) New York State Withholding Tax Tables and Methods Effective January 1, 2026 – December 31, 2026"
> "... income tax rate schedules have been revised to reflect certain income tax rate reductions enacted under Chapter 59 of the Laws of 2025 (Part A)."
(In the bill text the rate cut is Part B; Part A is the inflation refund. The publication's "Part A" looks like an error.)

### S28. FY 2027 Executive Budget, revenue bill memorandum in support
https://www.nyassembly.gov/2026budget/2026_bills/executive/rev_memo.pdf

> "This bill would decouple the current Child and Dependent Care credit from the federal tax code counterpart and create a standalone New York child and dependent care credit under Tax Law § 606(c-2). The reformed refundable credit would provide a greater benefit to families and reduce complexity in claiming the credit. Eligibility for the credit would be limited to full-year New York residents."
> "All Funds revenue will be reduced by $65 million annually beginning in FY 2028."

### S29. Governor's FY 2027 Executive Budget highlights (January 20, 2026)
https://www.governor.ny.gov/news/governor-hochul-unveils-highlights-fiscal-year-2027-executive-budget-stronger-safer-more

> "Enhance and reform the Child and Dependent Care Credit," "providing 230,000 filers with an average increase in benefit of $576"

### S30. NY Tax Department advisory opinion TSB-A-02(4)I (July 24, 2002), quoting 20 NYCRR 120.4
https://www.tax.ny.gov/pdf/advisory_opinions/income/a02_4i.pdf

> "Section 120.4(d) of the Income Tax Regulations provides, in part: "Income derived from sources within" another state ... is construed so as to accord with the definition of the term "derived from or connected with New York State sources" ... Thus, the resident credit against ordinary tax is allowable for income tax imposed by another jurisdiction upon compensation for personal services performed in the other jurisdiction, income from a business, trade or profession carrie[d on in the other jurisdiction]"
> "120.4(c) of the Income Tax Regulations provides, in part: The "income tax imposed by the other jurisdiction" means the total income tax payable thereto for the taxable year, exclusive of ... any interest or penalties. No resident credit is allowable if no tax is actually due to the other jurisdiction"

### S31. NJ Division of Taxation, PA/NJ Reciprocal Income Tax Agreement page
https://nj.gov/treasury/taxation/njit25.shtml

> Title: "NJ Division of Taxation - Income Tax - PA/NJ Reciprocal Income Tax Agreement"
> "Compensation paid to Pennsylvania residents employed in New Jersey is not subject to New Jersey Income Tax"
> "Similarly, New Jersey residents are not subject to Pennsylvania income tax either."
The page names no other state.

### S32. NJ Division of Taxation, Convenience of the Employer Sourcing Rule FAQ (last updated 10/30/25)
https://nj.gov/treasury/taxation/conveniencerulefaq.shtml

> "is sourced to the employer's location in New Jersey if the employee is working from an out-of-state location"
> "was enacted for tax years beginning on and after January 1, 2023."
> "nonresident employees working for a New Jersey employer who are residents of states that also impose a similar test" (the page names Delaware, Nebraska and New York)

### S33. NY Paid Family Leave, information for out-of-state employers
https://paidfamilyleave.ny.gov/out-state-employers

> "it does not matter where the employer is headquartered or where the employee lives."
> "does not need to cover employees who live in New York State but work outside of New York State"
> "An employee who usually works outside New York State but occasionally comes into New York State for work" ... "is likely not considered a New York State employee."
> "If you have one or more employees in employment in New York State for 30 or more days in a calendar year" (then disability and Paid Family Leave coverage is required)

### S34. NY Paid Family Leave 2025 rates
https://paidfamilyleave.ny.gov/2025

> "employees will contribute 0.388% of their gross wages per pay period" / "a maximum annual contribution of $354.53" / "For 2025, the NYSAWW is $1,757.19"

### S35. NY Paid Family Leave 2026 rates
https://paidfamilyleave.ny.gov/2026

> "employees will contribute 0.432 % of their gross wages per pay period" / "a maximum annual contribution of $411.91" / "the NYSAWW is $1,833.63"

### S36. NY Workers' Compensation Board, disability benefits for employees
https://www.wcb.ny.gov/content/main/DisabilityBenefits/employee-disability-benefits.jsp

> "calculated at the rate of one half of one percent of your wages, but no more than 60 cents a week"

### S37. NJ Department of Labor, Employer Handbook, taxes and wages (liability)
https://www.nj.gov/labor/ea/help/employer_handbook/taxes_wages.shtml?open=liability_contributions

> "Service is reportable to the state in which it is localized"
> "if the service is localized in one state, it is unnecessary to apply any other test"
> "services are reportable to the state in which the employee resides" (the last test)
> Employers subject to the unemployment law are "also subject to the provisions of the New Jersey Temporary Disability Benefits Law."

### S38. NY Tax Department, 2026-27 Executive Budget tax expenditure proposals
https://www.tax.ny.gov/data/stats/ter/fiscal-year27/executive-budget-tax-expenditure-proposals.htm

> "would replace the current child and dependent care credit with a new New York State child and dependent care credit"
> "Eligibility for the credit would be limited to full-year New York residents."

### S39. Availability checks for 2026 forms (HTTP status, 2026-12-10, generic client)

| URL | Status |
|---|---|
| https://www.tax.ny.gov/pdf/2026/inc/it201_2026_fill_in.pdf | 404 |
| https://www.tax.ny.gov/pdf/2026/inc/it201i_2026.pdf | 404 |
| https://www.tax.ny.gov/pdf/2026/inc/it196_2026_fill_in.pdf | 404 |
| https://www.tax.ny.gov/pdf/2026/inc/it196i_2026.pdf | 404 |
| https://www.tax.ny.gov/pdf/2026/inc/it213_2026_fill_in.pdf | 404 |
| https://www.tax.ny.gov/pdf/2026/inc/it213i_2026.pdf | 404 |
| https://www.tax.ny.gov/pdf/2026/inc/it216_2026_fill_in.pdf | 404 |
| https://www.tax.ny.gov/pdf/2026/inc/it112r_2026_fill_in.pdf | 404 |
| https://www.tax.ny.gov/pit/file/tax-tables/2026.htm | 404 |
| https://www.tax.ny.gov/pit/file/tax-tables/it201i-2026.htm | 404 |
| https://www.tax.ny.gov/legal/2026/pit-corp-changes.htm | 404 (no 2026 law-change summary found) |

### Also read, nothing in scope

- NY notice N-26-1 (https://www.tax.ny.gov/forms/n-notices/n-26-1.htm), "June 16, 2026", "Updated: August 3, 2026": covers only depreciation of qualified production property and research expenditures ("The 2026-2027 New York State Budget decoupled from federal accelerated depreciation"). Nothing on wages, payroll exclusions, interest, dividends or gains.

---

## 1. IT-201 line flow from federal AGI to the total, for the in-scope inputs

Line numbers are the 2025 form (S1). 2026 line numbers are not published.

| Line | What | In-scope content | Source |
|---|---|---|---|
| 1 | Wages | Federal Form 1040 line 1z (W-2 box 1: already net of 401(k) deferrals, cafeteria-plan health premiums, health FSA, HSA through payroll, dependent care FSA up to the federal exclusion) | S2 lines 1-19 |
| 2 | Taxable interest | Federal amount | S1 |
| 3 | Ordinary dividends | Federal amount (qualified dividends are inside it; no separate New York treatment) | S1 |
| 7 | Capital gain or loss | Federal Schedule D amount | S1 |
| 17 | Total | Add lines 1-11 and 13-16 | S1 |
| 18 | Federal adjustments | Federal adjustments (an HSA contribution made outside payroll would be here, as on the federal return) | S1 |
| 19 | Federal AGI | 17 minus 18. "Do not leave line 19 blank." | S1, S2 |
| 20 | Addition: other states' municipal bond interest | Only if the household has tax-exempt interest from non-New York bonds. Not a calculator input today: treat as 0 | S2 |
| 21 | Addition: public 414(h) | Public employees only. 401(k), 403(b), 457 are never added | S2, S14 |
| 22 | Addition: New York 529 nonqualified withdrawal | Not in scope | S2 |
| 23 | Other additions (IT-225) | None applies to a private employee's cafeteria plan, HSA, or dependent care amounts. The cafeteria-plan addition A-101 is for New York City public employers only | S14 |
| 24 | 19 + 20 to 23 | | S1 |
| 25 | Subtraction: taxable state refunds | Not in scope (no refund input) | S1, S2 |
| 28 | Subtraction: U.S. government bond interest | **Applies** if any of the interest input is Treasury or other U.S. obligation interest. The calculator's interest input does not say; see open questions | S2 |
| 29-31 | Pension exclusion, 529 deduction, other | Not in scope | S2 |
| 32 | Total subtractions | | S1 |
| 33 | New York AGI | 24 minus 32 | S1 |
| 34 | Standard or itemized deduction | Larger of standard (section 2.1) and IT-196 line 49 (section 2.2); married filing separately: both itemize or both standard | S2 |
| 35 | 33 minus 34, not below 0 | | S1 |
| 36 | Dependent exemption | $1,000 x number of dependents in item H (every federal dependent, children and others, any age) | S1, S2, S24 |
| 37 / 38 | Taxable income | 35 minus 36; if 36 is more than 35, leave blank (that is, 0) | S2 |
| 39 | New York State tax | Table, rate schedule, or tax computation worksheet (section 3) | S2 |
| 40 | Household credit | Section 4.1; 0 if item C is Yes | S2 |
| 41 | Resident credit | IT-112-R line 34 (section 5) | S2, S13 |
| 42 | Other nonrefundable credits | None in scope (0) | S2 |
| 43 | 40 + 41 + 42 | | S1 |
| 44 | 39 minus 43, not below 0 | | S1 |
| 45 | Net other New York State taxes | None in scope (0) | S1 |
| 46 | Total New York State taxes | 44 + 45 | S1 |
| 47-58 | New York City, Yonkers, MCTMT | Out of scope (0 for a resident outside both cities with no self-employment) | S1 |
| 59 | Sales or use tax | Chart by federal AGI, or 0. Not an income tax; the calculator should leave it out and say so | S2 |
| 61 | Total | 46 + 58 + 59 + 60 | S1 |
| 63 | Empire State child credit (refundable) | Section 4.2 | S1, S7 |
| 64 | Child and dependent care credit (refundable for full-year residents) | Section 4.4 | S1, S11, S26, S17 |
| 65 | Earned income credit (refundable for residents) | Section 4.3 | S1, S9, S20 |
| 67 | Real property tax credit | Federal AGI $18,000 or less and property market value $85,000 or less; needs inputs the calculator does not have. Out of scope, state it | S15 |
| 68 | College tuition credit | Out of scope | S2 |
| 72 | New York State tax withheld | Not computed by the calculator | S1 |

Result for the calculator: New York State income tax after credits = line 46 minus lines 63 + 64 + 65 (can be negative, which is a refund of refundable credits).

## 2. Deductions and exemptions

### 2.1 Standard deduction and dependent exemption

| Item | Single | MFJ | MFS | HOH | Source |
|---|---|---|---|---|---|
| Standard deduction 2025 | $8,000 ($3,100 if item C Yes) | $16,050 | $8,000 | $11,200 | S2 |
| Standard deduction 2026 | $8,000 ($3,100 if item C Yes) | $16,050 | $8,000 | $11,200 | S21 (statute frozen at 2017 inflation adjustment, last revised 2018-04-27; no amendment in S17). No 2026 form |
| Dependent exemption, 2025 and 2026 | $1,000 per dependent | same | same | same | S2, S24 (statute last revised 2014-09-22) |
| Exemption for the filer or spouse | none | none | none | none | S1 (only "dependents listed in item H") |
| Who is a dependent | every dependent claimed, or that could be claimed, on the federal return | same | each spouse's own federal dependents | same | S2 item H |

### 2.2 Itemized deduction (IT-196) for a resident, 2025

| Line | Rule | Single | MFJ | MFS | HOH | Source |
|---|---|---|---|---|---|---|
| 5 | State and local income taxes (or sales tax) paid, entered here and removed on line 41 | yes | yes | own share | yes | S4, S5 |
| 6 | Real estate taxes, no cap | yes | yes | own share (tenants by the entirety: what you alone paid) | yes | S5 |
| 9 | Lines 5 to 8 | | | | | S4 |
| 10-15 | Mortgage interest, 2017 rules. Acquisition debt limit | $1,000,000 | $1,000,000 | $500,000 | $1,000,000 | S5 |
| 10-15 | Home equity debt limit | $100,000 | $100,000 | $50,000 | $100,000 | S5 |
| 16-19 | Gifts: amounts from federal Schedule A lines 11-13 (or as if itemizing with 2025 federal Schedule A instructions) | | | | | S5 |
| 40 | Overall limitation applies if federal AGI (IT-201 line 19) is over | $340,700 | $408,850 | $204,400 | $374,800 | S5 |
| 41 | Subtract income taxes (adjustment A), reduced by worksheet 2 if federal AGI is over the same threshold | $340,700 | $408,850 | $204,400 | $374,800 | S5 |
| 46 | Worksheet 3 start (New York AGI over this, phase-in over the next $50,000, 25% of line 45) | $100,000 | $200,000 | $100,000 | $150,000 | S5, S22 |
| 46 | New York AGI $475,000 to $525,000: worksheet 4 (25% plus a second 25% phased in) | same all statuses | | | | S5 |
| 46 | New York AGI $525,000 to $1,000,000: 50% of line 45 | same all statuses | | | | S5 |
| 47 | New York AGI over $1,000,000 to $10,000,000: 50% of line 19 (gifts) only; over $10,000,000: 25% of line 19 | same all statuses | | | | S5, S22 |
| 49 | Itemized deduction (47 + 48; 48 is college tuition, out of scope) | | | | | S4 |
| Choice | Larger of standard and line 49; married filing separately: both itemize or both take the standard deduction | | | | | S2, S5 |
| Federal choice | New York itemizing does not depend on federal itemizing | | | | | S5 |

2026: no 2026 IT-196 or instructions (S39). Statute evidence: 615(a) still points to the pre-2018 code, 615(f) thresholds are fixed dollar amounts ($100,000 / $200,000 / $150,000 / $475,000), 615(g) 50% and 25% rules continue for 2026 (S22, S17 Part C). **The 2026 line 40 overall-limitation thresholds (2025: $408,850 / $374,800 / $340,700 / $204,400) were not found** (no 2026 form; the statute text read does not state them).

## 3. Tax

### 3.1 Rate schedules

2025 from S2 (page 33). 2026 from S16 (601(a), (b), (c) clause (vii), "For taxable years beginning after two thousand twenty-five and before two thousand twenty-seven"), confirmed by S27 and S19. Brackets do not change between years; rates and bases do. Use the published bases; do not recompute them (the 2026 statute bases are not a strict rounding of the cumulative sums: for example MFJ at $2,155,350 the sum is 143,430.825 and the statute says $143,430; HOH at $20,900 the sum is 879.975 and the statute says $879; my arithmetic).

**Married filing jointly (and qualifying surviving spouse)**

| Over | Not over | 2025 [S2] | 2026 [S16] |
|---|---|---|---|
| 0 | 17,150 | 4% | 3.90% |
| 17,150 | 23,600 | 686 + 4.5% over 17,150 | 669 + 4.40% |
| 23,600 | 27,900 | 976 + 5.25% over 23,600 | 953 + 5.15% |
| 27,900 | 161,550 | 1,202 + 5.5% over 27,900 | 1,174 + 5.40% |
| 161,550 | 323,200 | 8,553 + 6% over 161,550 | 8,391 + 5.90% |
| 323,200 | 2,155,350 | 18,252 + 6.85% over 323,200 | 17,928 + 6.85% |
| 2,155,350 | 5,000,000 | 143,754 + 9.65% | 143,430 + 9.65% |
| 5,000,000 | 25,000,000 | 418,263 + 10.3% | 417,939 + 10.30% |
| 25,000,000 | | 2,478,263 + 10.9% | 2,477,939 + 10.90% |

**Single and married filing separately (same schedule)**

| Over | Not over | 2025 [S2] | 2026 [S16] |
|---|---|---|---|
| 0 | 8,500 | 4% | 3.90% |
| 8,500 | 11,700 | 340 + 4.5% over 8,500 | 332 + 4.40% |
| 11,700 | 13,900 | 484 + 5.25% over 11,700 | 473 + 5.15% |
| 13,900 | 80,650 | 600 + 5.5% over 13,900 | 586 + 5.40% |
| 80,650 | 215,400 | 4,271 + 6% over 80,650 | 4,191 + 5.90% |
| 215,400 | 1,077,550 | 12,356 + 6.85% over 215,400 | 12,141 + 6.85% |
| 1,077,550 | 5,000,000 | 71,413 + 9.65% | 71,198 + 9.65% |
| 5,000,000 | 25,000,000 | 449,929 + 10.3% | 449,714 + 10.30% |
| 25,000,000 | | 2,509,929 + 10.9% | 2,509,714 + 10.90% |

**Head of household**

| Over | Not over | 2025 [S2] | 2026 [S16] |
|---|---|---|---|
| 0 | 12,800 | 4% | 3.90% |
| 12,800 | 17,650 | 512 + 4.5% over 12,800 | 499 + 4.40% |
| 17,650 | 20,900 | 730 + 5.25% over 17,650 | 712 + 5.15% |
| 20,900 | 107,650 | 901 + 5.5% over 20,900 | 879 + 5.40% |
| 107,650 | 269,300 | 5,672 + 6% over 107,650 | 5,564 + 5.90% |
| 269,300 | 1,616,450 | 15,371 + 6.85% over 269,300 | 15,101 + 6.85% |
| 1,616,450 | 5,000,000 | 107,651 + 9.65% | 107,381 + 9.65% |
| 5,000,000 | 25,000,000 | 434,163 + 10.3% | 433,894 + 10.30% |
| 25,000,000 | | 2,494,163 + 10.9% | 2,493,894 + 10.90% |

### 3.2 Which method gives line 39

| Condition | Method | 2025 | 2026 | Source |
|---|---|---|---|---|
| New York AGI (line 33) $107,650 or less and taxable income (line 38) under $65,000 | Tax table | published (S3) | **not published**; derived method in 3.4 | S2, S3 |
| New York AGI $107,650 or less and taxable income $65,000 or more | Rate schedule | 3.1 | 3.1 | S2 |
| New York AGI more than $107,650 | Tax computation worksheet for the status (even when taxable income is under $65,000; the worksheets use the rate schedule, never the table) | 3.3 | 3.3 (derived from statute; correction 2026-12-10: published in the 2026 IT-2105-I, see 3.3) | S2, S16 |

### 3.3 Tax computation worksheets (benefit recapture)

Two worksheet shapes (S2 pages 34-39):

- **Flat-rate worksheet** (WS 1, 7, 12): L1 New York AGI; L2 taxable income; L3 = L2 x flat rate ("Stop: If the line 1 amount is $157,650 or more, skip lines 4 through 8 and enter the line 3 amount on line 9"); L4 = rate-schedule tax on L2; L5 = L3 - L4; L6 = L1 - 107,650; L7 = L6 / 50,000 rounded to 4 decimals; L8 = L5 x L7; L9 = L4 + L8.
- **Band worksheet** (WS 2-5, 8-10, 13-15): L1 New York AGI; L2 taxable income; L3 = rate-schedule tax on L2; L4 recapture base; L5 incremental benefit; L6 = L1 - band threshold; L7 = lesser of L6 or 50,000; L8 = L7 / 50,000 rounded to 4 decimals; L9 = L5 x L8; L10 = L3 + L4 + L9.
- **Top worksheet** (WS 6, 11, 16): New York AGI over $25,000,000: tax = taxable income x 10.9%.

Every band worksheet applies only when New York AGI is over the band threshold and not over $25,000,000 (S2: for example "If your New York adjusted gross income (line 33) is more than $323,200, but not more than $25,000,000, and your taxable income (line 38) is more than $323,200 but not more than $2,155,350").

**2025 (published, S2)**

| Status | WS | Taxable income range | Flat rate or threshold (L6) | Recapture base | Incremental benefit |
|---|---|---|---|---|---|
| MFJ | 1 | up to 161,550 | flat 5.5%; L6 over 107,650; stop at AGI 157,650 | | |
| MFJ | 2 | 161,550 to 323,200 | 161,550 | 333 | 807 |
| MFJ | 3 | 323,200 to 2,155,350 | 323,200 | 1,140 | 2,747 |
| MFJ | 4 | 2,155,350 to 5,000,000 | 2,155,350 | 3,887 | 60,350 |
| MFJ | 5 | over 5,000,000 | 5,000,000 | 64,237 | 32,500 |
| MFJ | 6 | AGI over 25,000,000 | TI x 10.9% | | |
| Single, MFS | 7 | up to 215,400 | flat 6%; L6 over 107,650; stop at AGI 157,650 | | |
| Single, MFS | 8 | 215,400 to 1,077,550 | 215,400 | 568 | 1,831 |
| Single, MFS | 9 | 1,077,550 to 5,000,000 | 1,077,550 | 2,399 | 30,172 |
| Single, MFS | 10 | over 5,000,000 | 5,000,000 | 32,571 | 32,500 |
| Single, MFS | 11 | AGI over 25,000,000 | TI x 10.9% | | |
| HOH | 12 | up to 269,300 | flat 6%; L6 over 107,650; stop at AGI 157,650 | | |
| HOH | 13 | 269,300 to 1,616,450 | 269,300 | 787 | 2,289 |
| HOH | 14 | 1,616,450 to 5,000,000 | 1,616,450 | 3,076 | 45,261 |
| HOH | 15 | over 5,000,000 | 5,000,000 | 48,337 | 32,500 |
| HOH | 16 | AGI over 25,000,000 | TI x 10.9% | | |

**2026 (statute 601(d-5), S16; no 2026 form, worksheet layout derived by analogy)**

Correction (2026-12-10): the 2026 worksheets are published, not derived. The 2026 IT-2105-I (`research/16` S8) prints them. `tests/audit/parameter-audit-2026-12-10.md` (rows N4 and N6, finding 1) confirmed first-hand the joint worksheets: worksheet 1 at 5.40% for taxable income of 161,550 or less with the stop at NY AGI 157,650, and worksheets 2 to 5 at 333 / 807, 1,140 / 3,071, 4,211 / 60,350, 64,561 / 32,500. The same document prints worksheets 7 to 16 for single, separate and head of household with the values in this table (`research/16` S8; not part of the audit's first-hand read). Only the 2026 tax table (3.4) is still unpublished and derived.

| Status | Derived WS | Taxable income range | Flat rate (from the statute's low-income proviso) or threshold | Recapture base | Incremental benefit |
|---|---|---|---|---|---|
| MFJ | 1 | up to 161,550 | flat 5.40% (statute: 5.40% below TI 27,900; RB 0, IB 333 from 27,900 to 161,550; applicable amount AGI - 107,650) | 0 | 333 |
| MFJ | 2 | 161,550 to 323,200 | 161,550 | 333 | 807 |
| MFJ | 3 | 323,200 to 2,155,350 | 323,200 | 1,140 | 3,071 |
| MFJ | 4 | 2,155,350 to 5,000,000 | 2,155,350 | 4,211 | 60,350 |
| MFJ | 5 | 5,000,000 to 25,000,000 | 5,000,000 | 64,561 | 32,500 |
| MFJ | 6 | AGI over 25,000,000 | TI x 10.90% | | |
| Single, MFS | 7 | up to 215,400 | flat 5.90% (statute: 5.90% below TI 80,650; RB 0, IB 567 from 80,650 to 215,400; applicable amount AGI - 107,650) | 0 | 567 |
| Single, MFS | 8 | 215,400 to 1,077,550 | 215,400 | 567 | 2,047 |
| Single, MFS | 9 | 1,077,550 to 5,000,000 | 1,077,550 | 2,614 | 30,172 |
| Single, MFS | 10 | 5,000,000 to 25,000,000 | 5,000,000 | 32,786 | 32,500 |
| Single, MFS | 11 | AGI over 25,000,000 | TI x 10.90% | | |
| HOH | 12 | up to 269,300 | flat 5.90% (statute: 5.90% below TI 107,650; RB 0, IB 787 from 107,650 to 269,300; applicable amount AGI - 107,650) | 0 | 787 |
| HOH | 13 | 269,300 to 1,616,450 | 269,300 | 787 | 2,559 |
| HOH | 14 | 1,616,450 to 5,000,000 | 1,616,450 | 3,346 | 45,260 |
| HOH | 15 | 5,000,000 to 25,000,000 | 5,000,000 | 48,606 | 32,500 |
| HOH | 16 | AGI over 25,000,000 | TI x 10.90% | | |

Consistency checks (my arithmetic; each incremental benefit equals the top-rate tax at the band floor minus schedule tax minus recapture base):
- 2026 Single WS8: 6.85% x 215,400 = 14,754.90; minus 12,141 minus 567 = 2,046.90, matches 2,047. WS9: 9.65% x 1,077,550 = 103,983.58; minus 71,198 minus 2,614 = 30,171.58, matches 30,172. WS10: 515,000 - 449,714 - 32,786 = 32,500.
- 2026 HOH WS13: 6.85% x 269,300 = 18,447.05; minus 15,101 minus 787 = 2,559.05, matches 2,559. WS14: 9.65% x 1,616,450 = 155,987.43; minus 107,381 minus 3,346 = 45,260.43, matches 45,260.
- 2026 MFJ WS4: 9.65% x 2,155,350 = 207,991.28; minus 143,430 minus 4,211 = 60,350.28, matches 60,350.
- Flat-rate band: 2026 Single at TI 80,650: 5.90% x 80,650 - 4,191 = 567.35 (statute IB 567). 2026 HOH at 107,650: 6,351.35 - 5,564 = 787.35 (statute 787). 2026 MFJ at 27,900: 5.40% x 27,900 - 1,174 = 332.60 (statute 333). 2025 Single at 80,650: 6% x 80,650 - 4,271 = 568 (form WS8 base 568). So the flat-rate worksheet differs from the statute's fixed incremental benefit by under $0.50 x phase-in fraction.

### 3.4 Tax table

| Item | 2025 | 2026 | Source |
|---|---|---|---|
| Rows | $0-13, 13-25, 25-50, 50-100, then $50 rows to $65,000 (1,302 rows) | not published | S3 (all 1,302 rows parsed) |
| Columns | Single or MFS; MFJ (also qualifying surviving spouse); HOH | | S3 |
| How the published 2025 cells are built (my check against every row) | Single/MFS column: tax at the row midpoint using the published schedule bases ($600 at 13,900), round half up: 0 mismatches. HOH column: same method: 0 mismatches. MFJ column: tax at the midpoint using unrounded cumulative bracket amounts (976.25 at 23,600, not 976), round half up: 0 mismatches; with the published base it gives 22 mismatches, all in 23,600 to 27,900 | not verifiable | S3 |
| Row 11,950 to 12,000 | 498 / 479 / 479 | | S3 |
| Row 64,950 to 65,000 | 3,409 / 3,241 / 3,325 | | S3 |
| Official example | MFJ TI 38,275: row 38,250-38,300: $1,773 | | S3 |

Recommendation: for 2025, use the published table (embed it or use the per-column method above, which reproduces every cell). For 2026, use the same per-column method with 2026 rates and bases, mark it derived, and replace with the official 2026 table when published.

## 4. Credits

### 4.1 Household credit (IT-201 line 40), nonrefundable

| Item | Single | MFJ | MFS | HOH | Source |
|---|---|---|---|---|---|
| Table | 1 | 2 | 3 | 2 | S2 |
| Income measure | federal AGI (line 19) | federal AGI | federal AGI **total from both spouses' returns** | federal AGI | S2 |
| Household size | n/a | dependents + 2 | dependents from both returns + 2 | dependents + 1 | S2 |
| No credit if federal AGI over | $28,000 | $32,000 | $32,000 (combined) | $32,000 | S2 |
| Not allowed if | item C Yes (can be claimed as a dependent) | same | same | same | S2 |
| 2026 | statute 606(b) not amended by S17; no 2026 form | | | | S17, S20 |

Table 1 (Single): FAGI up to 5,000: $75; 5,000-6,000: 60; 6,000-7,000: 50; 7,000-20,000: 45; 20,000-25,000: 40; 25,000-28,000: 20; over 28,000: 0 [S2].

Table 2 (MFJ, HOH), household size 1 to 7, then each extra person:

| FAGI over | not over | 1 | 2 | 3 | 4 | 5 | 6 | 7 | each over 7 |
|---|---|---|---|---|---|---|---|---|---|
| (any, incl. 0 or negative) | 5,000 | 90 | 105 | 120 | 135 | 150 | 165 | 180 | 15 |
| 5,000 | 6,000 | 75 | 90 | 105 | 120 | 135 | 150 | 165 | 15 |
| 6,000 | 7,000 | 65 | 80 | 95 | 110 | 125 | 140 | 155 | 15 |
| 7,000 | 20,000 | 60 | 75 | 90 | 105 | 120 | 135 | 150 | 15 |
| 20,000 | 22,000 | 60 | 70 | 80 | 90 | 100 | 110 | 120 | 10 |
| 22,000 | 25,000 | 50 | 60 | 70 | 80 | 90 | 100 | 110 | 10 |
| 25,000 | 28,000 | 40 | 45 | 50 | 55 | 60 | 65 | 70 | 5 |
| 28,000 | 32,000 | 20 | 25 | 30 | 35 | 40 | 45 | 50 | 5 |
| 32,000 | | 0 | | | | | | | |

Table 3 (MFS, combined FAGI, combined household):

| FAGI over | not over | 1 | 2 | 3 | 4 | 5 | 6 | 7 | each over 7 |
|---|---|---|---|---|---|---|---|---|---|
| | 5,000 | 45 | 53 | 60 | 68 | 75 | 83 | 90 | 8 |
| 5,000 | 6,000 | 38 | 45 | 53 | 60 | 68 | 75 | 83 | 8 |
| 6,000 | 7,000 | 33 | 40 | 48 | 55 | 63 | 70 | 78 | 8 |
| 7,000 | 20,000 | 30 | 38 | 45 | 53 | 60 | 68 | 75 | 8 |
| 20,000 | 22,000 | 30 | 35 | 40 | 45 | 50 | 55 | 60 | 5 |
| 22,000 | 25,000 | 25 | 30 | 35 | 40 | 45 | 50 | 55 | 5 |
| 25,000 | 28,000 | 20 | 23 | 25 | 28 | 30 | 33 | 35 | 3 |
| 28,000 | 32,000 | 10 | 13 | 15 | 18 | 20 | 23 | 25 | 3 |
| 32,000 | | 0 | | | | | | | |

Statutory basis for the MFS halving: 606(b) "one-half the credit otherwise allowed his or her household" [S20]; table 3 values are table 2 halved and rounded ("The credit amounts have been rounded" [S2]).

### 4.2 Empire State child credit (IT-213, IT-201 line 63), refundable, full-year residents only

| Item | Single | MFJ | MFS | HOH | Source |
|---|---|---|---|---|---|
| Per child under 4, 2025 | $1,000 | $1,000 | $1,000 | $1,000 | S6, S7, S16 |
| Per child 4 to 16, 2025 | $330 | $330 | $330 | $330 | S6, S7, S16 |
| Per child under 4, 2026 (and 2027) | $1,000 | $1,000 | $1,000 | $1,000 | S16, S20, S25 |
| Per child 4 to 16, 2026 (and 2027) | $500 | $500 | $500 | $500 | S16, S20, S25 |
| Phase-out threshold (federal AGI) | $75,000 | $110,000 | $55,000 | $75,000 | S6, S16, S25 |
| Reduction | $16.50 per $1,000 over threshold (form: federal AGI rounded down to $1,000, excess x 1.65%) | same | same | same | S6, S7 |
| Refundable | yes | yes | yes | yes | S7, S25 |
| Age test | under 17 on December 31; "aged three or younger" for the $1,000 | | | | S2, S16 |
| Child of parents filing separately | child of the parent it lived with longest; tie: higher federal AGI | | | | S7, S16 |

### 4.3 Earned income credit (IT-215, IT-201 line 65), refundable for residents

| Item | Single | MFJ | MFS | HOH | Source |
|---|---|---|---|---|---|
| Eligibility | claimed (or could claim) the federal earned income credit; investment income $11,950 or less (2025 form) | same | only if treated as unmarried for the federal credit (IT-215 line 3) | same | S8, S9 |
| Rate | 30% of federal credit | same | same | same | S8, S20 |
| Reduction | minus the smaller of (New York tax line 39 minus resident credit) and household credit | same | same | same | S8, S20 |
| Refundable | yes (excess paid "as an overpayment, without interest") | | | | S20, S1 line 65 |
| 2026 | 30% rate is statutory "thereafter"; no 2026 form; the 2026 investment income limit follows the federal one | | | | S20 |
| Noncustodial parent EIC (IT-209) | out of scope (requires child support paid through a New York support collection unit; cannot be combined with the regular EIC) | | | | S2, S9 |

### 4.4 Child and dependent care credit (IT-201 line 64), refundable for full-year residents

**2025 (IT-216, S10, S11):**

| Item | Single | MFJ | MFS | HOH |
|---|---|---|---|---|
| Who | qualifies for the federal credit | same | only if treated as unmarried (lived apart last six months etc.); otherwise "generally cannot claim the credit" | same |
| Expense cap (line 5) | $3,000 / $6,000 / $7,500 / $8,500 / $9,000 for 1 / 2 / 3 / 4 / 5+ persons | same | same | same |
| Dependent care FSA | Worksheet 1: cap reduced by excluded benefits; excluded benefit limit $5,000 ($2,500 MFS when spouse's earned income used) | same | same | same |
| Earned income limit | own | lesser of the two spouses | own (if unmarried rule) | own |
| Line 10 decimal by federal AGI | .35 up to 15,000, minus .01 per $2,000 band, .20 over 43,000 | same | same | same |
| Line 13 decimal by New York AGI | limitation table below | same | same | same |
| Credit | line 8 x line 10 x line 13 | | | |

Limitation table (S11 page 7), New York AGI "Over / But not over / decimal" (each row's lower bound is the previous row's upper bound):

- up to 25,000: 1.100
- 25,000 to 40,000 in $200 rows: 1.099, 1.098, 1.097, 1.095, 1.094, 1.093, 1.091, 1.090, 1.089, 1.087, 1.086, 1.085, 1.083, 1.082, 1.081, 1.079, 1.078, 1.077, 1.075, 1.074, 1.073, 1.071, 1.070, 1.069, 1.067 (to 30,000), 1.066, 1.065, 1.063, 1.062, 1.061, 1.059, 1.058, 1.057, 1.055, 1.054, 1.053, 1.051 (to 32,400), 1.050, 1.049, 1.047, 1.046, 1.045, 1.043, 1.042, 1.041, 1.039, 1.038, 1.037, 1.035, 1.034 (to 35,000), 1.033, 1.031, 1.030, 1.029, 1.027, 1.026, 1.025, 1.023, 1.022, 1.021, 1.019, 1.018, 1.017, 1.015, 1.014, 1.013, 1.011, 1.010, 1.009, 1.007, 1.006, 1.005, 1.003, 1.002, 1.001 (to 40,000)
- 40,000 to 50,000: 1.000
- 50,000 to 55,000 in $200 rows: 1.162, 1.150, 1.137, 1.125, 1.112, 1.099, 1.088, 1.075, 1.062, 1.050, 1.037, 1.025, 1.013, 1.000, 0.987, 0.975, 0.963, 0.950, 0.938, 0.925, 0.912, 0.901, 0.888, 0.875, 0.863
- 55,000 to 60,000 in $200 rows: 0.927, 0.913, 0.900, 0.886, 0.872, 0.859, 0.845, 0.831, 0.819, 0.805, 0.791, 0.778, 0.764, 0.750, 0.737, 0.723, 0.709, 0.696, 0.682, 0.668, 0.656, 0.642, 0.628, 0.615, 0.601
- 60,000 to 65,000 in $200 rows: 1.070, 1.047, 1.022, 0.996, 0.973, 0.947, 0.922, 0.899, 0.873, 0.848, 0.824, 0.799, 0.773, 0.750, 0.724, 0.699, 0.676, 0.650, 0.625, 0.601, 0.576, 0.550, 0.527, 0.502, 0.476
- 65,000 to 150,000: 0.600
- over 150,000: 0.200

(Text extracted from the PDF and paired upper-bound/decimal by script; the printed table is laid out in columns, so check row order against the PDF before coding.)

**2026 (new Tax Law 606(c-2), S17, signed as Chapter 59 of the Laws of 2026 [S18]; no 2026 IT-216 or instructions published):**

| Item | Single | MFJ | MFS | HOH | Source |
|---|---|---|---|---|---|
| Who | full-year resident, not someone else's dependent | same | not eligible unless IRC 21(e)(4) is met (lived apart last six months, maintains home for the child) | same | S17 |
| Qualifying individual | under 13 at year end, or incapable of self-care; lives with filer over half the year; is or could be a dependent | | | | S17 |
| Qualifying expenses | care in the home (including caregiver room and board) and non-overnight care outside; not primarily educational; **not amounts paid from a dependent care account**, reimbursed, or government paid | | | | S17 |
| Expense cap | $3,000 / $6,000 / $7,500 / $8,500 / $9,000 for 1 / 2 / 3 / 4 / 5+ | same | same | same | S17 |
| Earned income cap | own earned income | lesser of the two spouses' earned income | own | own | S17 |
| Applicable percentage | 55% if New York AGI $15,000 or less; then reduced "by twenty-five hundred thousandths of a percentage point for each dollar" over $15,000; floor 4% | same | same | same | S17 (reading of the phase-down rate is an open question, see below) |
| High-income reduction | credit minus $20 per $1,000 of New York AGI over $750,000 | same | same | same | S17 |
| Refundable | yes, no interest | | | | S17 |
| Code reference | IRC as it existed before January 1, 2025 | | | | S17 |

### 4.5 Out of scope, stated

| Item | Why | Source |
|---|---|---|
| College tuition credit (IT-272, line 68) and itemized deduction (IT-196 line 48) | no tuition input | S2 |
| Inflation refund (2025, checks mailed fall 2025) | not a return credit; if received and included in federal AGI it is subtracted on line 25 | S2 |
| Real property tax credit (IT-214, line 67) | federal AGI $18,000 or less and property value $85,000 or less; needs inputs not collected | S15 |
| Noncustodial parent EIC (IT-209) | child support through a state collection unit | S9 |
| New York City school tax credits, city EIC, city child care credit | city residents only | S2, S11 |

## 5. Resident credit for tax paid to New Jersey (IT-112-R)

### 5.1 Rules

| Item | Rule | Source |
|---|---|---|
| Who | full-year resident with income "sourced to and taxed by" another state | S13, S23 |
| What income counts (column B) | New Jersey-source income as New York defines source: "compensation for personal services performed in the other jurisdiction", business carried on there, property there. Interest and dividends from intangibles never count. Gains on stock never count (intangible) | S13, S30 |
| Wages measure | gross amount minus expenses deductible for federal AGI, plus federal adjustments the other state allows ("adjusted gross income basis"). Read: the federal box 1 wages for the days physically worked in New Jersey | S13 |
| Income NJ taxes but NY does not | not entered | S13 |
| Column A | all IT-201 amounts, both spouses on a joint return | S13 |
| Line 22 col A | New York AGI (federal AGI plus New York adjustments) | S12, S13 |
| Line 24 | New Jersey income tax imposed for the year after New Jersey credits (not withholding) | S13, S30 |
| Line 25 | IT-201 line 39 minus household credit (line 40) | S13 |
| Line 26 | col B line 22 / col A line 22, rounded to 4 decimals, can exceed 1.0000 | S13 |
| Line 27 | line 25 x line 26 | S12 |
| Line 28 | lesser of line 24 and line 27 | S12 |
| Line 31-34 | line 31 = IT-201 line 39 (plus IT-201-ATT line 21, 0 here); line 32 = credits applied first (household credit first); line 34 = lesser of line 30 and line 31 - 32 | S12, S13 |
| Refundable | no (line 41, nonrefundable section; "may not decrease the amount of New York State tax you owe" below the excluded-income tax) | S1, S13 |
| Ordering | household credit, then credits that cannot be carried over or refunded (resident credit is in this group), then carryover credits, then refundable credits | S13 |
| MFS | claimed only on the return of the spouse who paid New Jersey tax | S13 |
| Interaction with EIC | EIC Worksheet B subtracts the resident credit from New York tax before comparing with the household credit | S8, S9 |
| Reciprocity | New Jersey's reciprocal wage agreement is with Pennsylvania; no New York-New Jersey agreement found | S31 |
| New Jersey convenience rule | since 2023 New Jersey taxes a New York resident's remote work days for a New Jersey employer as New Jersey wages, because New York has a similar rule | S32 |

## 6. Payroll contributions by work location (New York resident)

| Works in | Contributions | Source |
|---|---|---|
| New York | New York disability (0.5% of wages, at most $0.60 a week) and paid family leave (2025: 0.388%, max $354.53; 2026: 0.432%, max $411.91) | S33, S34, S35, S36 |
| New Jersey (services localized in New Jersey) | New Jersey UI / WF / SWF / TDI / FLI under the existing New Jersey rules; no New York disability or paid family leave ("does not need to cover employees who live in New York State but work outside of New York State") | S33, S37 |
| Does not work | none | |

Residence is the last New Jersey test (S37) and does not matter for New York (S33), so the existing per-work-state payroll rules apply unchanged to a New York resident.

## 7. Only one spouse a New York resident (out of scope)

Official rule (S2 pages 3-4): when one spouse is a full-year New York resident and the other a nonresident or part-year resident, and they file a joint federal return, they must file separate New York returns (resident on IT-201 as married filing separately, the other spouse on IT-203 if required), or they may both choose one joint IT-201, in which case both spouses' income is taxed as if both were full-year residents. Item H is then completed as if separate federal returns were filed. Credits with special rules for this case: the 2025 child care credit goes on the return of the spouse with lower taxable income (S11); the 2026 credit applies only against the tax of the spouse with lower New York AGI (S17); the EIC may be split as the spouses choose (S9); the household credit table 3 uses both spouses' federal AGI (S2).

## 8. Other IT-201 amounts that depend on filing status (line-by-line sweep of IT-201-I)

| Item | Status dependence | In scope? | Source |
|---|---|---|---|
| Who must file: federal AGI plus additions over $4,000 if no federal return ($3,100 single dependent) | Single dependent differs | yes, for messaging only | S2 |
| Standard deduction $3,100 for a Single filer who can be claimed as a dependent | Single, item C Yes | yes if the page allows "can be claimed as a dependent"; otherwise state assumption item C No | S2 |
| Household credit not allowed when item C is Yes | all | same | S2 |
| New York 529 deduction cap $5,000 / $10,000 MFJ (line 30) | MFJ doubles | no input | S2 |
| Pension exclusion $20,000 per spouse | per person | out of scope | S2 |
| Sales and use tax chart (line 59) | none (federal AGI only) | leave out | S2 |
| New York City and Yonkers lines | many | out of scope | S2 |
| IT-196 mortgage limits $500,000 / $50,000 for MFS | MFS | yes | S5 |
| IT-196 line 40 and 41 thresholds | all four | yes | S5 |
| IT-196 line 46 worksheet 3 start | Single/MFS $100,000, HOH $150,000, MFJ $200,000 | yes | S5, S22 |
| IT-216 Worksheet 1 excluded benefit limit $5,000 / $2,500 MFS (2025) | MFS | yes | S11 |
| IT-215 line 17 split (joint federal, separate New York) | MFS from a joint federal return | out of scope (section 7) | S9 |
| Resident credit claimed by the spouse who paid | MFS | yes | S13 |

No other IT-201 line in scope was found to depend on filing status.

## Implementation notes (computation order, exact steps and rounding)

All amounts are whole dollars on every return line, rounded half up ("Increase amounts that are 50 cents or more to the next dollar") [S2]. Ratios and phase-in fractions are rounded to 4 decimals where the form says so. Worksheet intermediate lines are not stated to be rounded; see open question 6.

1. **Federal AGI** (line 19) from the federal computation for the same filing status.
2. **New York AGI** (line 33) = federal AGI + additions (0 in scope) - subtractions (U.S. government bond interest only, if the interest input is flagged as such; else 0).
3. **Standard deduction** by status and year (2.1).
4. **Itemized deduction** (IT-196), in this order:
   1. line 9 = state and local income taxes paid during the year (withholding and estimates for New York and New Jersey, as on a pre-2018 Schedule A) + real estate tax (no cap).
   2. line 15 = deductible mortgage interest under 2017 limits ($1,000,000 / $100,000, MFS $500,000 / $50,000).
   3. line 19 = cash gifts as allowed on federal Schedule A line 11 for the year (or as if itemizing).
   4. line 40: if federal AGI is at or below the status threshold ($340,700 S / $408,850 MFJ / $204,400 MFS / $374,800 HOH for 2025), line 40 = lines 9 + 15 + 19 (+ other lines, 0 here). Otherwise: L1 = that total; L2 = lines 4, 14, 16a, 20, 29, 30, 37 (0 here unless investment interest); if L2 is not less than L1, no limit; L3 = L1 - L2; L4 = 0.80 x L3; L7 = federal AGI - threshold; L8 = 0.03 x L7; L9 = smaller of L4, L8; line 40 = L1 - L9.
   5. line 41: if federal AGI is at or below the threshold, line 41 = income taxes from line 5. Otherwise worksheet 2: ratio = round4(L9 / L3); line 41 = income taxes - income taxes x ratio (adjustments B to F are 0 in scope).
   6. line 42 = line 40 - line 41; line 45 = line 42 (+ 0).
   7. line 46 by New York AGI: up to 100,000: 0; 100,000 < AGI <= 475,000: round4(min(max(AGI - status start, 0), 50,000) / 50,000) x 0.25 x line 45, with start $100,000 Single/MFS, $150,000 HOH, $200,000 MFJ; 475,000 < AGI <= 525,000: 0.25 x line 45 + round4(min(AGI - 475,000, 50,000) / 50,000) x 0.25 x line 45; 525,000 < AGI <= 1,000,000: 0.50 x line 45.
   8. line 47: AGI up to 100,000: line 45; up to 1,000,000: line 45 - line 46; up to 10,000,000: 0.50 x line 19; above: 0.25 x line 19.
   9. line 49 = line 47.
5. **Deduction used** = larger of standard and line 49. MFS: both spouses itemize or both take the standard deduction; with two separate returns in the calculator, compare (sum of both standard) with (sum of both itemized) or follow the user's choice; see open question 4.
6. **Taxable income** = max(0, AGI - deduction) - $1,000 x dependents, floor 0.
7. **Line 39 tax:** if AGI <= 107,650 and TI < 65,000: table (3.4); if AGI <= 107,650 and TI >= 65,000: schedule; if AGI > 25,000,000: TI x 10.9%; else the status worksheet (3.3) with the rate-schedule tax (never the table) in L3/L4, fraction rounded to 4 decimals; round the final worksheet line to whole dollars.
8. **Household credit** (line 40) by status table; MFS uses combined federal AGI and combined household.
9. **Resident credit** (line 41): IT-112-R as in 5.1: L25 = line 39 - line 40; L26 = round4(NJ-source col B / NY AGI col A); L27 = round(L25 x L26); L28 = min(NJ tax imposed, L27); L34 = min(L28, line 39 - line 40).
10. **Line 44** = max(0, line 39 - line 40 - line 41); line 46 = line 44.
11. **Refundable credits** (computed independently of line 44, each paid in full even if it exceeds tax):
    - Empire State child credit: base = 1,000 x children under 4 + (330 in 2025, 500 in 2026) x children 4 to 16; L6 = floor(federal AGI / 1,000) x 1,000 (0 if negative); L7 = max(0, L6 - threshold); L8 = round(L7 x 0.0165); credit = max(0, base - L8).
    - EIC: tentative = round(0.30 x federal EIC); WS-B L5 = max(0, line 39 - resident credit); L15 = min(WS-B L5, household credit); credit = max(0, tentative - L15) (form says "subtract"; a negative result is not claimable).
    - Child care: 2025 IT-216 (cap, Worksheet 1 for FSA, earned income, line 10 decimal by federal AGI, line 13 decimal by New York AGI, each product rounded); 2026 (c-2) (cap, FSA-paid expenses excluded but cap not reduced, earned income, percentage by New York AGI, minus $20 per $1,000 over $750,000, floor 0).
12. **New York State tax after credits** = line 46 - (63 + 64 + 65).

## Worked examples (my arithmetic from the sources above; useful as test vectors)

**A. Single, 2025 and 2026, New York AGI $120,000, taxable income $112,000 (flat-rate worksheet, partial phase-in).**
- 2025 WS7: L3 = 112,000 x 0.06 = 6,720; L4 = 4,271 + 0.06 x 31,350 = 6,152; L5 = 568; L6 = 12,350; L7 = 0.2470; L8 = 140.296; L9 = 6,292.296 -> **$6,292**.
- 2026 derived WS7: L3 = 112,000 x 0.059 = 6,608; L4 = 4,191 + 0.059 x 31,350 = 6,040.65; L5 = 567.35; L7 = 0.2470; L8 = 140.135; L9 = 6,180.785 -> **$6,181**. Statute form: 6,040.65 + 0 + 567 x 0.2470 = 6,180.70 -> $6,181 (same).

**B. Single, New York AGI $250,000, taxable income $242,000 (band worksheet).**
- 2025 WS8: L3 = 12,356 + 0.0685 x 26,600 = 14,178.10; L4 568; L5 1,831; L6 = 34,600; L8 = 0.6920; L9 = 1,267.052; L10 = 16,013.152 -> **$16,013**.
- 2026: L3 = 12,141 + 1,822.10 = 13,963.10; RB 567; IB 2,047 x 0.6920 = 1,416.524; total 15,946.624 -> **$15,947**.

**C. Head of household, New York AGI $300,000, taxable income $288,800.**
- 2025 WS13: L3 = 15,371 + 0.0685 x 19,500 = 16,706.75; RB 787; L6 = 30,700; L8 = 0.6140; L9 = 2,289 x 0.6140 = 1,405.446; total 18,899.196 -> **$18,899**.
- 2026: L3 = 15,101 + 1,335.75 = 16,436.75; RB 787; IB 2,559 x 0.6140 = 1,571.226; total 18,794.976 -> **$18,795**.

**D. Head of household, New York AGI $90,000, taxable income $78,800 (rate schedule, TI >= 65,000).**
- 2025: 901 + 0.055 x 57,900 = 4,085.50 -> **$4,086**. 2026: 879 + 0.054 x 57,900 = 4,005.60 -> **$4,006**.

**E. MFJ, 2025, federal AGI = New York AGI $30,000, 2 dependents, federal EIC $3,000 (hypothetical federal figure).**
- TI = 30,000 - 16,050 - 2,000 = 11,950 -> table row 11,950-12,000 MFJ = **$479** [S3].
- Household credit: table 2, FAGI 28,000-32,000, household 4 -> **$35**. Line 44 = 444.
- EIC: tentative 900; WS-B L5 = 479 (no resident credit); L15 = min(479, 35) = 35; EIC = **$865** (refundable).

**F. Empire State child credit, MFJ, federal AGI $123,456, children aged 2 and 8.**
- 2025: base 1,000 + 330 = 1,330; L6 = 123,000; L7 = 13,000; L8 = 214.50 -> 215 (whole dollars); credit **$1,115**.
- 2026: base 1,500; credit **$1,285**. (Without line rounding the 2026 result would be 1,285.50 -> 1,286; see open question 6.)

**G. Resident credit, Single, 2025, New York resident working entirely in New Jersey, wages $100,000, no other income, standard deduction; New Jersey tax imposed $3,500 (hypothetical: the New Jersey nonresident computation is not part of this file).**
- New York AGI 100,000; TI 92,000; line 39 = 4,271 + 0.06 x 11,350 = 4,952 (schedule); household credit 0.
- L25 = 4,952; L26 = 100,000 / 100,000 = 1.0000; L27 = 4,952; L28 = min(3,500, 4,952) = 3,500; L34 = min(3,500, 4,952) = **$3,500**. Line 44 = 1,452.
- Same person with $40,000 of interest added: New York AGI 140,000 -> worksheet 7 applies (AGI over 107,650), TI 132,000: L3 = 7,920; L4 = 4,271 + 0.06 x 51,350 = 7,352; L5 = 568; L7 = round4(32,350 / 50,000) = 0.6470; L8 = 367.496; tax 7,719.496 -> 7,719. L26 = 100,000 / 140,000 = 0.7143; L27 = 7,719 x 0.7143 = 5,513.68 -> 5,514; credit = min(3,500, 5,514) = 3,500.

**H. Itemized, Single, 2025, federal AGI = New York AGI $400,000; income taxes paid $12,000, property tax $15,000, mortgage interest $20,000, cash gifts $5,000.**
- line 40 worksheet: L1 = 52,000; L2 = 0; L3 = 52,000; L4 = 41,600; L7 = 400,000 - 340,700 = 59,300; L8 = 1,779; L9 = 1,779; line 40 = 50,221.
- line 41 worksheet 2: L3 = round4(1,779 / 52,000) = 0.0342; L4 = 12,000; L7 = 410.40; L8 = 11,589.60 -> line 41 = 11,590.
- line 42 = 38,631 = line 45. Worksheet 3: L3 = 300,000; L4 = 50,000; L5 = 1.0000; L6 = 9,657.75; line 46 = 9,658. Line 47 = 28,973 > standard 8,000 -> itemize **$28,973**.

**I. 2026 child and dependent care credit, MFJ, one child, $5,000 paid (none through an FSA), earned incomes $40,000 and $10,000.**
- Qualifying expenses = min(5,000, 3,000, 10,000) = 3,000.
- Reading 1 (0.00025 percentage point per dollar): New York AGI 50,000 -> 55% - 0.00025 x 35,000 = 46.25% -> credit 1,387.50 -> $1,388. At New York AGI 200,000 -> 55% - 46.25 points = 8.75% -> $262.50 -> $263. Floor 4% reached at AGI 219,000.
- Reading 2 (0.0025 percentage point per dollar): 55% - 87.5 points, floor 4% from AGI 35,400 -> $120 at either income.
- Same household 2025 IT-216 at federal AGI = New York AGI 50,000: line 8 = 3,000; line 10 = .20; line 11 = 600; line 13 = 1.000 (40,000-50,000); credit $600.

## Open questions and unverified items

1. **2026 forms are not published** (S39). Everything in the 2026 columns comes from statute (S16, S17, S20-S24) or Tax Department web pages (S25, S27). Not verified for 2026: line numbers, the tax table and its construction, the worksheet layout (flat-rate shortcut with 5.40% / 5.90% and the $157,650 stop), IT-196 line 40 thresholds, IT-216 layout for the new credit, the EIC investment income limit, and the household credit tables (statute unchanged).
2. **2026 child care credit phase-down rate.** The statute says "fifty-five percent reduced by twenty-five hundred thousandths of a percentage point for each dollar ... in excess of fifteen thousand dollars" (S17). Reading 1: 25 hundred-thousandths = 0.00025 point per dollar (0.25 point per $1,000; floor 4% at New York AGI $219,000). Reading 2: 0.0025 point per dollar (floor at $35,400). The Governor's figure "230,000 filers with an average increase in benefit of $576" (S29) and "greater benefit to families" (S28) fit reading 1 (under reading 2 a family at $65,000 to $150,000 would drop from 2025's 0.20 x 0.600 = 12% to 4%). Not resolved by an official worked example; a law-firm summary found by search (not official, not used as a source) states 0.0025. Recommendation: implement reading 1 behind a PARAMS value, flag it, and confirm against the 2026 IT-216-I when published.
3. **2026 child care credit details not in statute:** rounding of the percentage, whether the $20 per $1,000 reduction uses whole thousands (round down like IT-213) or a pro rata amount, whether a student or disabled spouse is deemed to have earned income (the 2025 rule; (c-2)(2)(C) does not say so), and how dependent care FSA benefits interact (the statute excludes FSA-paid expenses from qualifying expenses but does not reduce the cap, unlike 2025 Worksheet 1). Not found.
4. **Married filing separately in the calculator:** the both-itemize rule binds two returns. The calculator must either compute both spouses together and choose the cheaper joint choice, or ask. Also household credit table 3 needs both spouses' federal AGI and dependents. No official guidance on "which choice is cheaper"; the rule only forbids mixing.
5. **U.S. government interest:** the interest input does not say whether any of it is Treasury interest (subtracted on line 28) or other states' municipal interest (added on line 20). Decide: assume all bank interest (no modification) and say so on the page, or add an input.
6. **Rounding inside worksheets and credit forms.** Return lines and "any credit forms, schedules, or other forms you submit" are whole dollars (S2). Kept worksheets (tax computation worksheets, IT-196 line 40 and line 41 worksheets) do not say. Test cases above keep cents inside worksheets and round the line that goes on the return; IT-213 line 8 and IT-112-R line 27 are rounded because they are lines on submitted forms. Can move results by $1.
7. **Tax table construction differs by column (2025).** Single/MFS and HOH columns use the published schedule bases; the MFJ column uses unrounded cumulative amounts (differs in the 23,600 to 27,900 band). Verified for every 2025 row; the 2026 method is unknown. (Research file 03 found the MFJ part and noted the other columns did not reproduce; the explanation above is new.)
8. **New Jersey convenience rule and the New York resident credit.** New Jersey taxes a New York resident's remote work days for a New Jersey employer (S32). New York allows the credit only for income derived from New Jersey sources under New York's own source rules (S30), which for wages means services "performed in the other jurisdiction". Whether New York grants a credit for New Jersey tax on days physically worked at a New York home for a New Jersey employer was **not found** in an official source (searched tax.ny.gov advisory opinions; only TSB-A-02(4)I on gambling winnings was read). Recommendation: column B = wages for days physically worked in New Jersey; warn when the user works from a New York home for a New Jersey employer.
9. **Column B wage measure.** IT-112-R-I says column B is on an "adjusted gross income basis" with "federal adjustments to income allowed by the other taxing jurisdiction". New Jersey's own wage base differs from federal box 1 (for example HSA and some cafeteria amounts). Whether column B uses the federal measure or New Jersey's is not spelled out; recommended reading: federal box 1 wages allocated to New Jersey days.
10. **Tax Law 606 revision dated 2026-10-23 and 615 revision dated 2026-06-05** (S20, S22): what changed was not identified. The 615 change matches S17 Part C (2026 budget). For 606, S17 adds (c-2); a later October 2026 change, if any, was not found.
11. **Tax Law 612 (New York AGI modifications)** was not fetched; the no-addition finding rests on IT-201-I and IT-225-I (S2, S14).
12. **2026 charitable deduction** (IT-196 line 16 copies federal Schedule A line 11): how the 2026 federal changes flow in awaits the 2026 IT-196-I. Not found.
13. **Exact 2026 tables for the household credit:** statute unchanged (no amendment in S17); the dollar tables themselves were not read in the statute (fetch tool could not reach that part of the 422,000-character page).

## New sources

| Id | Issued by | Title | Tax year | URL |
|---|---|---|---|---|
| IT201-25 | NY Dept. of Taxation and Finance | Form IT-201 (2025), Resident Income Tax Return | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it201_2025_fill_in.pdf |
| IT201I-25 | NY Dept. of Taxation and Finance | Instructions for Form IT-201 (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it201i_2025.pdf |
| NYTT201-25 | NY Dept. of Taxation and Finance | 2025 New York State Tax Table for Form IT-201 | 2025 | https://www.tax.ny.gov/pit/file/tax-tables/it201i-2025.htm |
| IT213-25 | NY Dept. of Taxation and Finance | Form IT-213 (2025), Empire State child credit | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it213_2025_fill_in.pdf |
| IT112R-25 | NY Dept. of Taxation and Finance | Form IT-112-R (2025), New York State resident credit | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it112r_2025_fill_in.pdf |
| IT112RI-25 | NY Dept. of Taxation and Finance | Instructions for Form IT-112-R (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it112ri_2025.pdf |
| IT225I-25 | NY Dept. of Taxation and Finance | Instructions for Form IT-225 (2025), New York modifications | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it225i_2025.pdf |
| IT214I-25 | NY Dept. of Taxation and Finance | Instructions for Form IT-214 (2025), real property tax credit | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it214i_2025.pdf |
| NY-CH59-26 | NY Senate | Chapter 59, Laws of 2026 (A10009C / S9009C), budget revenue bill text | 2026 | https://legislation.nysenate.gov/pdf/bills/2025/A10009C |
| NY-S9009C | NY Senate | Bill page S9009-C, status "Signed by Governor", chap. 59 | 2026 | https://www.nysenate.gov/legislation/bills/2025/S9009/amendment/C |
| NYTL620 | NY Senate | NY Tax Law section 620 (resident credit) | current text | https://www.nysenate.gov/legislation/laws/TAX/620 |
| NY-ESCC | NY Dept. of Taxation and Finance | Empire State child credit page (updated March 10, 2026) | 2025, 2026, 2027 | https://www.tax.ny.gov/pit/credits/empire_state_child_credit.htm |
| NY-REVMEMO27 | NY Division of the Budget (via NY Assembly) | FY 2027 Executive Budget revenue bill memorandum in support | 2026 | https://www.nyassembly.gov/2026budget/2026_bills/executive/rev_memo.pdf |
| NY-GOV-FY27 | NY Governor's Office | FY 2027 Executive Budget highlights (January 20, 2026) | 2026 | https://www.governor.ny.gov/news/governor-hochul-unveils-highlights-fiscal-year-2027-executive-budget-stronger-safer-more |
| TSB-A-02(4)I | NY Dept. of Taxation and Finance | Advisory opinion TSB-A-02(4)I (July 24, 2002), resident credit and 20 NYCRR 120.4 | current | https://www.tax.ny.gov/pdf/advisory_opinions/income/a02_4i.pdf |
| NJIT25 | NJ Division of Taxation | PA/NJ Reciprocal Income Tax Agreement page | current | https://nj.gov/treasury/taxation/njit25.shtml |
| NJ-CONV-FAQ | NJ Division of Taxation | Convenience of the Employer Sourcing Rule FAQ (last updated 10/30/25) | 2023 onward | https://nj.gov/treasury/taxation/conveniencerulefaq.shtml |
| NY-PFL-OOS | NY Paid Family Leave | Information for out-of-state employers | current | https://paidfamilyleave.ny.gov/out-state-employers |
| NY-PFL-25 / NY-PFL-26 | NY Paid Family Leave | 2025 and 2026 rates pages | 2025, 2026 | https://paidfamilyleave.ny.gov/2025 , https://paidfamilyleave.ny.gov/2026 |
| WCB-DBL | NY Workers' Compensation Board | Disability benefits for employees | current | https://www.wcb.ny.gov/content/main/DisabilityBenefits/employee-disability-benefits.jsp |

Already listed in `docs/sources.md` and re-fetched here: IT196-25, IT-196-I, IT213I-25, IT215-25 / IT215I-25, IT-216 / IT-216-I, NY-CH59-25, NYTL601, NYTL606, NYTL614, NYTL615, NYTL616, NY-CDCC, NY-TER27, NYS50TNYS, NJ-EH, N-26-1.
