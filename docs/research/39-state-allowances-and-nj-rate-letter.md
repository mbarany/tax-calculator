# 39. State allowances and the New Jersey rate letter on the button's new forms

Research for the "Work it out for me" button of the plan for next year (`docs/spec.md` section 21, rules 21.3.3 to 21.3.5, decision "2026-12-16: State allowances"). Today the button writes 0 allowances on Form IT-2104 lines 1 and 2 and no rate letter on Form NJ-W4, so a New York State refund stays (owner report: "About $2,281 back ... More New York State tax is taken out of pay than needed"). Questions: (1) what the IT-2104 worksheet counts, line by line, against the page's inputs; (2) the legal limit on the count; (3) what the NJ-W4 says about line 4 allowances and the line 3 wage chart.

All sources were fetched on 2026-12-16 from the official sites. Quotes are verbatim. Source ids H1 to H6 are this file's; each is the same document as an earlier row of `docs/sources.md` (H1 = K16, H2 = K17, H3 = K18, H4 = K21, H5 = K22, H6 = V24). Section 9 (worked examples) was computed from `src/engine.js` with a scratch script; its numbers are test anchors, never a source for `PARAMS`.

## Answer in brief

| Form box | Before | Rule (`docs/spec.md`) | Established? |
|---|---|---|---|
| IT-2104 line 1 (New York State and Yonkers allowances) | 0 | the largest count from 0 to the worksheet count that leaves no State (and, at a Yonkers home, no Yonkers) tax to pay | yes: any count from 0 to the worksheet's is allowed (section 2.2) |
| IT-2104 line 2 (New York City allowances) | 0 | the same with the worksheet's line 31 | yes |
| NJ-W4 line 3 letter | none | the wage chart's letter at a New Jersey home when it takes out less without leaving tax to pay | yes for the chart (section 5.1); its use for a lower amount is the person's choice the form allows |
| NJ-W4 line 4 allowances | 0 | 0 | no: what an allowance may stand for has no official text (section 5.2, Q1) |
| Exempt certificates (IT-2104-E, NJ-W4 line 6) | not written | not written | out of scope (`docs/spec.md` 19.1) |

## 1. Sources (fetched 2026-12-16 from the official sites)

| Id | Earlier id | Document | Edition | URL |
|---|---|---|---|---|
| H1 | K16, V16 | Form IT-2104, Employee's Withholding Allowance Certificate (PDF title "Form IT-2104 Employee's Withholding Allowance Certificate Tax Year 2027"; footer link "www.tax.ny.gov/r/it2104i-2027") | 2027, final | https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf |
| H2 | K17, V17 | IT-2104-I web page, "2027 Form IT-2104-I, Instructions for Form IT-2104" ("Form IT-2104-I has been revised for tax years beginning on or after January 1, 2027"; "Updated: October 7, 2026") | 2027, final | https://www.tax.ny.gov/forms/current-forms/it/it2104i.htm |
| H3 | K18 | IT-2104-I (2026) PDF ("IT-2104-I (2026) Page 4 of 10") | 2026 | https://www.tax.ny.gov/pdf/2026/inc/it2104i_2026.pdf |
| H4 | K21, V22 | Form NJ-W4 "(1-21) Employee's Withholding Allowance Certificate" | 1-21, current (no newer) | https://www.nj.gov/treasury/taxation/pdf/current/njw4.pdf |
| H5 | K22, V23 | NJ-WT, New Jersey Income Tax Withholding Instructions ("NJ-WT September 2025") | September 2025 | https://www.nj.gov/treasury/taxation/pdf/current/njwt.pdf |
| H6 | V24 | NJ Division of Taxation, "Form W-4 and NJ-W-4" ("Last Updated: Wednesday, 05/28/25") | current web | https://www.nj.gov/treasury/taxation/njit29.shtml |

Also used: `research/38` V16 to V24 (the same documents, fetched the same day), `research/35` K11 to K23, spec sections 2, 19, 20, 21.

Tried and not usable: N.J.S.A. 54A:7-1 at the New Jersey Legislature (the statutes search app at lis.njleg.state.nj.us serves no fetchable section text; www.njleg.state.nj.us/statutes returns 404); Justia's copy returns 403. Search snippets of unofficial mirrors (Justia, counselstack) carry the sentence "An employee shall be entitled to the equivalent of the same number of New Jersey withholding exemptions as the number of withholding exemptions to which he is entitled for Federal income tax withholding purposes". That is not an official source and is not used for any rule; it is recorded only because it explains why the entitlement stays open (Q1). N.J.A.C. 18:35-7 was not found at an official free source (as `research/38` section 1).

Sections 4, 6, 7 and 8 of the working draft held the proposed rules; they are now `docs/spec.md` 21.3.3 to 21.3.5, 21.6 and 21.7 and are not repeated here, so the section numbers below skip them.

## 2. New York, Form IT-2104: what the form and instructions say

### 2.1 The worksheet, line by line (H2; the 2026 PDF H3 page 4 has the same lines, the same weights and the same standard deduction table)

Part 1 (line 1 of the form, "withholding allowances for New York State and Yonkers"):

- "6. Enter the number of dependents that you will claim on your state return (do not include yourself or, if married, your spouse)."
- "For lines 7, 8, and 9, enter 1 for each credit you expect to claim on your state return." "7. College tuition credit" "8. New York State household credit" "9. Real property tax credit"
- "For lines 10, 11, and 12, enter 3 for each credit you expect to claim on your state return." "10. Child and dependent care credit" "11. Earned income credit" "12. Empire State child credit"
- "13. New York City school tax credit: If you expect to be a resident of New York City for any part of the tax year, enter 2."
- "14. Other credits (see instructions)."
- "15. Head of household status and only one job: If applicable, enter 2."
- "16. Enter an estimate of your federal adjustments to income, such as deductible IRA contributions you will make for the tax year. Total estimate $ . Divide this estimate by $1,000. Drop any fraction and enter the number"
- "17. If you expect to be a covered employee of an employer who elected to pay the employer compensation expense tax in 2027, complete Part 3 and enter the number from line 28"
- "18. If you expect to itemize deductions on your state tax return, complete Part 2 and enter the number from line 23. All others enter 0."
- "19. Add lines 6 through 18. Enter the result here and on line 1 of Form IT-2104. If you have more than one job, or if you and your spouse both work, see instructions for Taxpayers with more than one job or Married couples with both spouses working."

Part 2: "20. Enter your estimated New York itemized deductions for the tax year (see Form IT-196 and its instructions; enter the amount from line 49)"; "21. Based on your federal filing status, enter the applicable amount from the standard deduction table"; "22. Subtract line 21 from line 20 (if line 21 is larger than line 20, enter 0 here and on line 18)"; "23. Divide line 22 by $1,000. Drop any fraction and enter the result here and on line 18". Standard deduction table: "Single (cannot be claimed as a dependent) $8,000", "Single (can be claimed as a dependent) $3,100", "Married filing jointly $16,050", "Qualifying surviving spouse $16,050", "Head of household $11,200", "Married filing separate returns $8,000".

Part 3 (line 17): "24. Expected annual wages and compensation from electing employer in 2027"; "25. Line 24 minus $40,000 (if zero or less, stop)"; "26. Line 25 multiplied by 0.05"; "27. Line 26 multiplied by 0.935"; "28. Divide line 27 by 65. Drop any fraction".

Part 4 (line 2 of the form, New York City): "29. Enter the amount from line 6"; "30. Add lines 15 through 18 and enter total here"; "31. Add lines 29 and 30. Enter the result here and on line 2 of Form IT-2104".

Part 5 (married, both working, combined wages $107,650 to $2,263,265) and Part 6 (single or head of household with more than one job) are charts of "additional withholding amount" for "line 3"; they never change the allowance count.

Adjustments to the count stated outside the worksheet (H2, "Claiming the correct number of withholding allowances"):

- "Income from sources other than wages: If you have more than $1,000 of income from sources other than wages (such as self-employment income, interest, dividends, or alimony received) and do not make estimated tax payments for that income, reduce the number of allowances claimed on line 1 and line 2 (if applicable) of the form by one for each $1,000 of nonwage income. If you calculate a negative number of allowances (less than zero), see Claiming negative allowances."
- "Claiming negative allowances: If you use the worksheet and calculate a negative number of allowances (less than zero) on lines 1 or 2 of Form IT-2104 and your employer cannot accommodate negative allowances, enter 0 and see Additional withholding amounts."
- "Dependents: If you are a dependent of another taxpayer and expect to earn more than $3,100, you should reduce your withholding allowances by one for each $1,000 of income over $2,500." (Not on the page: spec section 1 "Not covered", "being someone else's dependent".)
- "Single or head of household taxpayers with two or more jobs ... reduce the number of allowances by seven" (not on the page: one job per person, spec 20.2.1).
- "Claiming other credits: If you will be eligible to claim any credits other than the credits listed in the worksheet, such as an investment tax credit, you may claim additional allowances as follows: Find your filing status and your New York adjusted gross income (NYAGI) in the chart below. Divide the amount of the expected credit by the number indicated. ... Enter the result (rounded to the nearest whole number) on line 14 of the worksheet." Divisors 58, 68, 96, 100, 110 by NYAGI band.

### 2.2 The legal limit (question 3)

- H1: "I certify that I am entitled to the number of withholding allowances claimed on this certificate." "Penalty – A penalty of $500 may be imposed for any false statement you make that decreases the amount of money you have withheld from your wages."
- H1 note: "Single taxpayers with one job and zero dependents, enter 0 on lines 1 and 2 (if applicable). Married taxpayers with or without dependents, heads of household or taxpayers that expect to itemize deductions or claim tax credits, or both, complete the worksheet in the instructions."
- H2 "Calculations": "Calculate the number of withholding allowances you want to claim in Part 1 and Part 4 of the worksheet. If you want more tax withheld, you may claim fewer allowances."
- H2 "If you have more than one job": "Be sure to claim only the total number of allowances that you are entitled to."
- H2 "Married couples with both spouses working": "If the higher wage-earning spouse claims all the allowances the couple is entitled to, and the lower wage-earning spouse claims zero allowances, your withholding will better match your total tax liability. Do not claim more total allowances than you are entitled to."
- H2 "Allowances you may not claim": "You may not claim a withholding allowance for yourself or, if married, your spouse."
- H2 "Claiming more than 14 allowances": "If you claim more than 14 allowances, your employer must send a copy of your Form IT-2104 to the New York State Tax Department. You may then be asked to verify your allowances. The Tax Department will review your certificate and notify your employer of any adjustments that must be made to either the filing status or number of withholding allowances permitted, or both."

So: any whole number from 0 to the worksheet count W is allowed ("you may claim fewer"); more than W is not ("Do not claim more total allowances than you are entitled to"); a couple's total is at most one W, best all on the higher earner. More than 14 is allowed but sends a copy to the state. Settled.

### 2.3 What one allowance does (unchanged, spec 19.5 step 2, 19.6, 19.7)

Each line 1 allowance takes the Table C value ($1,000 a year) off New York State wages before the Method 2 or 3 table, and so also lowers the Yonkers resident amount (16.75% of the state amount, 19.7). Each line 2 allowance does the same for New York City (19.6). Line 1 never moves the city amount and line 2 never moves the state amount. For a nonresident the allowance comes off the New York share of wages (19.5 step 1, then step 2). No new engine function.

## 3. Each worksheet line against the page's inputs (question 2)

Per return r of the next-year call (the result of the call on X'_0 of 21.3.1 step 10; joint, single, head of household `values`; separate `returns[r].values`). Every key below already exists; by NY2 none depends on a `nextYear` key, so every probe call gives the same W.

| Line | Rule on the page | Reads | New question? |
|---|---|---|---|
| 6 | number of dependents on r (21.3.1 step 1: joint, single, hoh every dependent; separate those claimed on r) | `dependents`, `claimedBy` | no |
| 7 college tuition credit | 0 | the credit is "Not covered" (spec section 1) and the page computes none | no (Q4) |
| 8 household credit | 1 when `ny_household_credit` > 0, else 0 | `ny_household_credit` | no |
| 9 real property tax credit | 0 | IT-214 is "Not covered" (spec section 1) | no (Q4) |
| 10 child and dependent care credit | 3 when `ny_care_credit` > 0, else 0 | `ny_care_credit` | no |
| 11 earned income credit | 3 when `ny_eitc` > 0, else 0 | `ny_eitc` | no |
| 12 Empire State child credit | 3 when `ny_escc` > 0, else 0 | `ny_escc` | no |
| 13 New York City school tax credit | 2 when `home` is "NYC", else 0 (the line asks only about residence; the household lives at its home all year, spec section 1) | `home` | no |
| 14 other credits | 0 (Q3) | | no |
| 15 head of household, one job | 2 when the filing status is "hoh" (every person has one job, 20.2.1), else 0 | `filingStatus` | no |
| 16 federal adjustments | 0: no input of section 2 is an adjustment to income (21.3.1 step 3) | | no |
| 17 compensation expense program | 0: the page computes no credit for it and has no input for it | | no (Q5) |
| 18 itemized | when `ny_itemizes` is true: floor((`ny_deduction` - D_s) / 1,000), else 0; D_s the worksheet's table amount for the federal filing status (joint 16,050; single 8,000; hoh 11,200; separate 8,000) | `ny_itemizes`, `ny_deduction` | no |
| 19 | sum of lines 6 to 18 | | |
| 31 (NYC) | line 6 + lines 15 to 18 | | |
| nonwage reduction R | when q > 1,000: floor(q / 1,000), else 0; q = the return's `interest` + `ordDividends` + `stGains` + `ltGains` (joint, single, hoh: household amounts; separate: times the return's investment share, as section 2 splits them) | investment inputs | no |

Why each reading:

- Lines 8, 10 to 12 "for each credit you expect to claim on your state return": the expectation is the next-year return the page computes. For a New Jersey home the New York return is the nonresident one, where the engine computes none of these credits (they are 0 when there is no IT-201, engine `v.ny_household_credit = it201 ? ... : 0`), so these lines are 0 there without any separate residence rule.
- Line 18: `ny_deduction` is the larger of the New York standard deduction and the IT-196 total when `ny_itemizes` is true (engine `L[33] = Math.max(N.stdDeduction, it196.deduction); d.itemizes = it196.deduction > N.stdDeduction`), so it is the IT-196 line 49 amount the worksheet asks for exactly when the return itemizes. D_s is the worksheet's own table (read from the new `PARAMS` group, 21.3.6), not the law's standard deduction, as 21.3.2 keeps the W-4's printed figures apart from the law's. The "Single (can be claimed as a dependent) $3,100" row never applies (being a dependent is not covered).
- Nonwage reduction: "such as ... interest, dividends" is the instruction's own list; capital gains are income "from sources other than wages" and are inputs; `qualDividends` is part of `ordDividends` (section 2), so it is not added again. "do not make estimated tax payments for that income": the plan for next year never assumes estimated payments (20.5.3 pays a shortfall through the forms or directly after the year), so the condition holds on the page. Q2 asks whether it applies to a nonresident's investment income, which New York does not tax.
- Line 14: Q3. Leaving it 0 is always allowed: "If you want more tax withheld, you may claim fewer allowances" (H2).

**W per return**: W1_r = max(0, line 19 - R); W2_r = max(0, line 31 - R) at a NYC home, else no line 2 (the box is shown only at a NYC home, S7). "reduce the number of allowances claimed on line 1 and line 2 (if applicable) ... by one for each $1,000" and "If you calculate a negative number ... enter 0" (H2).

New questions for the person: none. Every line either reads an existing input or output, or is 0 because the page does not cover the item (lines 7, 9, 16, 17), and 0 claims fewer, which the form allows.

## 5. New Jersey, Form NJ-W4

### 5.1 What the form and guides say

- Line 2: "If you checked Box 1 (Single) or Box 3 (Married/Civil Union Partner Separate) you will be withheld at Rate A." "Note: If you have checked Box 2 (Married/Civil Union Couple Joint), Box 4 (Head of Household) or Box 5 (Qualifying Widow(er) Surviving Civil Union Partner) and either your spouse/civil union partner works or you have more than one job or more than one source of income and the combined total of all wages is greater than $50,000, see instruction A below. If you do not complete Line 3, you will be withheld at Rate B." (H4 page 1)
- Line 3: "If you have chosen to use the wage chart below, enter the appropriate letter." Instruction A: "This chart is designed to increase withholdings on your wages, if these wages will be taxed at a higher rate due to inclusion of other wages or income on your NJ-1040 return. It is not intended to provide withholding for other income or wages. If you need additional withholdings for other income or wages, use Line 5 on the NJ-W4." "This Wage Chart applies to taxpayers who are married/civil union couple filing jointly, heads of households, or qualifying widow(er)/surviving civil union partner. Single individuals or married/civil union partners filing separate returns do not need to use this chart. If you have indicated filing status #2, 4 or 5 on the above NJ-W4 and your taxable income is greater than $50,000, you should strongly consider using the Wage Chart." "HOW TO USE THE CHART 1) Find the amount of your wages in the left-hand column. 2) Find the amount of the total for all other wages (including your spouse's/civil union partner's wages) along the top row. 3) Follow along the row that contains your wages until you come to the column that contains the other wages. 4) This meeting point indicates the Withholding Table that best reflects your income situation. 5) If you have chosen this method, enter the "letter" of the withholding rate table on Line 3 of the NJ-W4." (H4 page 1)
- H6: "When an employee has more than one job, or if spouses/civil union partners are both wage earners, the combined incomes may be taxed at a higher rate. In cases like these, an employee should use the wage chart on the form to determine the rate to use when calculating State withholding amounts when filing Form NJ-W4."
- The chart (H4 page 1), rows "YOUR WAGES", columns "Total of All Other Wages", bands 0-10,000, 10,001-20,000, 20,001-30,000, 30,001-40,000, 40,001-50,000, 50,001-60,000, 60,001-70,000, 70,001-80,000, 80,001-90,000, OVER 90,000 (both axes):

| Your wages \ other | 0-10,000 | 10,001-20,000 | 20,001-30,000 | 30,001-40,000 | 40,001-50,000 | 50,001-60,000 | 60,001-70,000 | 70,001-80,000 | 80,001-90,000 | over 90,000 |
|---|---|---|---|---|---|---|---|---|---|---|
| 0-10,000 | B | B | B | B | B | B | B | B | B | B |
| 10,001-20,000 | B | B | B | B | C | C | C | C | C | C |
| 20,001-30,000 | B | B | B | A | A | D | D | D | D | D |
| 30,001-40,000 | B | B | A | A | A | A | A | E | E | E |
| 40,001-50,000 | B | C | A | A | A | A | A | E | E | E |
| 50,001-60,000 | B | C | D | A | A | A | E | E | E | E |
| 60,001-70,000 | B | C | D | A | A | E | E | E | E | E |
| 70,001-80,000 | B | C | D | E | E | E | E | E | E | E |
| 80,001-90,000 | B | C | D | E | E | E | E | E | E | E |
| over 90,000 | B | C | D | E | E | E | E | E | E | E |

- Line 4: "Enter the number of allowances you are claiming. Entering a number on this line will decrease the amount of withholding and could result in an underpayment on your return." Line 7: "Under penalties of perjury, I certify that I am entitled to the number of withholding allowances claimed on this certificate or entitled to claim exempt status." (H4 page 1)
- H5 page 10: "Do not use the federal W-4 to calculate New Jersey withholdings because employees cannot claim personal exemptions on the federal form." "Calculate the amount to withhold using: ... The rate selected by the employee on Form NJ-W4; The withholding exemptions from Form NJ-W4; The employee's filing status from Form NJ-W4; Any additional amount listed on line 5 of the Form NJ-W4." "An agreement in writing may be made between the employer and employee to have additional amounts of New Jersey tax withheld."
- Line 6: "Enter "EXEMPT" ... if you meet one of the following conditions: Your filing status is SINGLE or MARRIED/CIVIL UNION PARTNER SEPARATE and your wages plus your taxable nonwage income will be $10,000 or less for the current year. Your filing status is MARRIED/CIVIL UNION COUPLE JOINT, and your wages combined with your spouse's/civil union partner's wages plus your taxable nonwage income will be $20,000 or less for the current year. Your filing status is HEAD OF HOUSEHOLD or QUALIFYING WIDOW(ER)/SURVIVING CIVIL UNION PARTNER and your wages plus your taxable nonwage income will be $20,000 or less for the current year. Your exemption is good for ONE year only." (H4 page 1)

### 5.2 Line 4 allowances: entitlement tried again, not settled

Searched H4, H5, H6 for a worksheet, a count, a list of what an allowance stands for, a cap or a reporting threshold: none. The only official text ties allowances to "personal exemptions" (H5 page 10) without saying which, or whether a working couple may each claim their own or must split one set. The statute (N.J.S.A. 54A:7-1) could not be read from an official source (section 1); the unofficial text found ties the count to the federal "withholding exemptions", which the federal form no longer has since 2020, so even that text would not give a number. Missing: an official sentence saying what a New Jersey allowance may stand for and how a couple divides them. What the button can still do lawfully: write 0 (claiming fewer takes out more, and only a decrease carries a penalty risk), use the wage chart letter (5.3), and line 5 for a shortfall. Unchanged: 21.3 writes 0; note M3 stays.

### 5.3 Line 3 letter (rule: `docs/spec.md` 21.3.4)

The form gives the letter by a printed chart for boxes 2, 4 and 5; using it is the person's choice ("If you have chosen", H4) and the state's advice for two earners (H6). The chart is "designed to increase withholdings", but on rows with high own wages Rates C, D and E take out less than Rate B: annual tables (H4 page 2), at $300,000 of own wages Rate B is 6,100 + 7% x 150,000 = $16,600 and Rate C is 6,430 + 6.6% x 150,000 = $16,330; Rate C is below Rate B above $232,500 (B 6,100 + 7% over 150,000 against C 6,430 + 6.6% over 150,000), Rate D above $260,000, Rate E above $454,000. So the letter is a lawful way to take out less for a high earner whose cell is C, D or E.

Per person p with a Form NJ-W4 (`workState` "NJ"); these are steps 19 to 23 of the spec, as first drafted:

1. **Applies** only when: the household's home is "NJ" (the chart describes wages "taxed at a higher rate due to inclusion of other wages or income on your NJ-1040 return"; a New York home files the NJ-1040NR, Q8), and the line 2 box of 21.3 is 2 or 4 (the button never writes box 5).
2. **The cell**: own wages Y_p and other wages O_p in whole dollars, read twice: (a) gross pay, Y_p = `salary` of p in X', O_p = the sum of `salary` of every other person on the return; (b) New Jersey wages, the same with each `salary` less that person's `k401` (19.3's New Jersey w, yearly). Row and column: the band whose printed range contains the amount; an amount above 10,000 x k and below 10,000 x k + 1 (cents inside a gap between printed bands) has no band. When either reading has no band, or the two readings give different letters, the cell is "none" (Q9).
3. **Candidates**: blank (no letter, Rate B) and, when the cell is a letter other than B, that letter. For a couple with two NJ-W4s, the up to four combinations. Each is probed with the next-year call on X'_0 with every allowance and Step 3 as 21.3.1 and 21.3.3 wrote them, reading nj_r = `nextYearPlan.returns[r].nj.balance` (New Jersey withholding reads only NJ-W4 entries, 20.5.1).
4. **Written**: blank when nj_r(blank) >= 0 (a shortfall or even: line 5 covers it, as today). Otherwise the candidate with the largest nj_r that is still <= 0; ties go to the combination with fewer letters, then to blank on `spouses[1]`. When no candidate other than blank qualifies, blank.
5. The letter gets the "suggested" tag (B4); R5 lists it as "Line 3, rate letter: <letter>" in place of "no letter".

Every other NJ-W4 box: line 2 and line 5 as today; line 4 stays 0 (5.2); line 6 never "EXEMPT" (Q7).

### 5.4 A New York home with a New Jersey job, and NJ-165

The person files the NJ-1040NR (spec section 2, "`workState` "NJ" at a NY home"). The NJ-W4 is filled as today; line 3 stays blank by 21.3.4 step 19 (Q8). NJ-165 plays no part: "NJ-165 plays no part: it is only for Pennsylvania residents and military spouses" (spec 16.5) and H5 page 8 ("You are not required to withhold on compensation paid to Pennsylvania residents working in New Jersey if they file an Employee's Certificate of Nonresidence in New Jersey (Form NJ-165)").

## 9. Worked examples (2027 plan year, every paycheck every two weeks, 26 paychecks; plain forms first)

Worksheet lines are computed by hand from section 2. Balances come from `src/engine.js` (branch `fill-state-form-boxes`, 2026-12-16) run from a scratch script with the plain forms of 21.3 and only the named box changed; "balance" is `nextYearPlan.returns[r].<tax>.balance`, below 0 = money back. Federal Step 3 is left at 0 in these runs (it does not move the state balances, section 6).

### Example 1. New Jersey home, single, New York job $120,000, nothing else

| Line | Value | Why |
|---|---|---|
| 6 | 0 | no dependents |
| 7 to 12 | 0 | nonresident return: every New York credit is 0 |
| 13 | 0 | not a NYC home |
| 14, 16, 17 | 0 | section 3 |
| 15 | 0 | single |
| 18 | 0 | `ny_itemizes` false (`ny_deduction` 8,000) |
| 19 | 0 | |
| R | 0 | no investment income |
| W1 | 0 | |

Written: line 1 = 0. New York State balance at 0 allowances: -99. Page: "New York State: the form's worksheet gives you no allowances, so about $99 more than needed is taken out and comes back when you file." New Jersey: balanced (no New Jersey job).

### Example 2. New Jersey home, joint, Spouse 1 New York job $150,000, Spouse 2 New Jersey job $60,000, children 5 and 10, property tax $14,000, mortgage interest $22,000, donations $3,000, child care $6,000

| Line | Value | Why |
|---|---|---|
| 6 | 2 | two dependents |
| 7 to 12 | 0 | nonresident return |
| 13 | 0 | |
| 15 | 0 | joint |
| 18 | 21 | `ny_itemizes` true, `ny_deduction` 37,050; line 22 = 37,050 - 16,050 = 21,000; line 23 = 21 |
| 19 | 23 | |
| R | 0 | |
| W1 | 23 | carried by Spouse 1, the only New York job |

New York State balance by line 1: a = 0: -1,082; 14: -106; 15: -36; 16: +34; 23: +522. Written: line 1 = 15 (balance -36). More than 14: the employer-copy sentence shows. New Jersey (Spouse 2): blank letter gives +1,141 (a shortfall), so the letter is not tried and B2 puts the shortfall on line 5 as today. (The cell would be row 50,001-60,000, column over 90,000: E.)

### Example 3. New Jersey home, joint, both New Jersey jobs, Spouse 1 $300,000, Spouse 2 $15,000, one child 8

No IT-2104. NJ-W4 letter, 21.3.4: Spouse 1 row over 90,000, column 10,001-20,000: C (both readings, no 401(k)). Spouse 2 row 10,001-20,000, column over 90,000: C.

| Letters (Spouse 1, Spouse 2) | New Jersey balance |
|---|---|
| blank, blank | -1,035 |
| C, blank | -755 |
| blank, C | -1,035 |
| C, C | -755 |

Written: Spouse 1 "C", Spouse 2 blank (the tie at -755 goes to fewer letters). Page: "New Jersey: the new form already takes out about $755 more than needed, which comes back when you file. The form does not say how many allowances you may claim, so the page leaves line 4 at 0."

### Example 4. New York City home, joint, Spouse 1 New York job $95,000, Spouse 2 not working, children 2 and 8, child care $10,000

| Line | Value | Why |
|---|---|---|
| 6 | 2 | |
| 8 | 0 | `ny_household_credit` 0 |
| 10 | 0 | `ny_care_credit` 0 |
| 11 | 0 | `ny_eitc` 0 |
| 12 | 3 | `ny_escc` 1,500 |
| 13 | 2 | NYC home |
| 15, 18 | 0 | joint; `ny_itemizes` false |
| 19 | 7 | |
| 31 | 2 | line 6 + lines 15 to 18 |
| W1, W2 | 7, 2 | |

New York State by line 1: 0: -2,234; 7: -1,831. New York City by line 2: 0: -1,012; 2: -927. Written: line 1 = 7, line 2 = 2. Page: "New York State: the form lets you claim at most 7 allowances, and with all of them about $1,831 more than needed is still taken out; it comes back when you file." and the same for New York City with 2 and $927.

### Example 5. Yonkers home, head of household, New York job $60,000, one child 6, child care $5,000

| Line | Value | Why |
|---|---|---|
| 6 | 1 | |
| 10 | 3 | `ny_care_credit` 1,313 |
| 12 | 3 | `ny_escc` 500 |
| 8, 11 | 0 | |
| 15 | 2 | head of household, one job |
| 18 | 0 | |
| 19 | 9 | |
| W1 | 9 | line 1 serves State and Yonkers |

By line 1 (State / Yonkers): 0: -2,150 / -360; 9: -1,672 / -280. Written: line 1 = 9. Page: the "at most 9 allowances" sentence for New York State ($1,672) and for Yonkers ($280).

### Example 6. New York home (outside NYC and Yonkers), married filing separately, Spouse 1 New York job $100,000 claims the child (7), Spouse 2 New York job $50,000; both picked "Married" on Form IT-2104 after the first press

Return A (Spouse 1): line 6 = 1, every credit 0 (all of `ny_household_credit`, `ny_care_credit`, `ny_eitc`, `ny_escc` are 0 on return A), line 18 = 0, W1 = 1. By line 1: 0: -60; 1: -2. Written: 1.
Return B (Spouse 2): every line 0, W1 = 0. Balance at 0: 0 (balanced). Written: 0.

### Example 7. New York home, joint, Spouse 1 New York job $130,000, Spouse 2 New Jersey job $50,000, interest $3,500

| Line | Value | Why |
|---|---|---|
| 6 to 13, 15 to 18 | 0 | no dependents; every listed credit 0; joint; not itemizing |
| 14 | 0 | the return has `ny_resident_credit` 2,049 (credit for tax paid to New Jersey); whether it counts on line 14 is Q3 |
| 19 | 0 | |
| R | 3 | q = 3,500 > 1,000; floor(3,500 / 1,000) |
| W1 | max(0, 0 - 3) = 0 | |

New York State balance at 0: +458 (a shortfall), so line 1 = 0 and B2 writes line 3 as today. New Jersey (Spouse 2, NJ-1040NR): no letter (New York home, 21.3.4 step 19); balance +1,139, line 5 as today.

### Example 8. New Jersey home, joint, both New York jobs, Spouse 1 $180,000, Spouse 2 $90,000, children 3, 9, 12, child care $12,000, property tax $16,000, mortgage interest $30,000

| Line | Value | Why |
|---|---|---|
| 6 | 3 | |
| 7 to 12 | 0 | nonresident return |
| 18 | 18 | `ny_deduction` 34,500; 34,500 - 16,050 = 18,450; floor = 18 |
| 19 | 21 | |
| W1 | 21 | Spouse 1, the higher-paid New York job; Spouse 2 line 1 = 0 |

New York State by Spouse 1's line 1: 0: -1,078; 13: -47; 14: +32; 21: +523. Written: Spouse 1 line 1 = 13, Spouse 2 = 0. (Part 5's chart would ask this couple for a line 3 extra; the plan's own line 3 `write` already does that job, and with 13 allowances no line 3 extra is needed.)


## 10. Open points (none guessed; the rule takes the lower count or no letter in each)

| # | Question | What the rule does meanwhile |
|---|---|---|
| Q1 | New Jersey: what may an NJ-W4 line 4 allowance stand for (each NJ-1040 personal exemption: self, spouse, each dependent?), and how does a working couple divide them? No official text found (H4, H5, H6); the statute was not readable from an official source | line 4 stays 0; the letter and line 5 are used |
| Q2 | New York: does the "income from sources other than wages" reduction apply to a nonresident's interest and dividends, which New York does not tax? The instruction names no exception | the reduction is applied (fewer allowances, always allowed) |
| Q3 | New York line 14: does a credit the return computes but the worksheet does not list (the resident credit for tax paid to New Jersey, `ny_resident_credit`; the New York City credits) count as "credits other than the credits listed in the worksheet"? The instruction's only example is "an investment tax credit" | line 14 = 0 |
| Q4 | Lines 7 and 9 (college tuition, real property tax credit): the page does not cover these credits. Should the page ever ask about them, or stay with 0? | 0 |
| Q5 | Line 17 (employer compensation expense program): the page has no input and computes no credit for it. Same question as Q4 | 0 |
| Q6 | Owner choice: stop at the largest n that leaves no tax to pay (the rule), or claim one more allowance and let line 3 add a small extra so the year ends within `tolerance` (needs the employer's agreement for line 3)? | largest n with no tax to pay |
| Q7 | Exempt certificates (NJ-W4 line 6 "EXEMPT", IT-2104-E): spec 19.1 does not cover exempt status, and "taxable nonwage income" is not defined on the NJ-W4. Should the page model them for very low pay? | never written |
| Q8 | NJ-W4 wage chart for a New York resident with a New Jersey job (NJ-1040NR): the chart speaks of the NJ-1040 only. May it be used? | no letter at a New York home |
| Q9 | NJ-W4 chart: are "your wages" gross pay or New Jersey wages (after 401(k)), and where does an amount with cents between two printed bands fall? | both readings must agree and land in a printed band, else no letter |
| Q10 | Does the IT-2104 worksheet apply unchanged to a nonresident (IT-203 filer)? It names no exception and the form's note sends every married filer to it | applied as printed |

## 11. Checked again (2026-12-16, second fetch)

The load-bearing quotes were fetched again the same day and found verbatim:

- H2 (web page, "Updated: October 7, 2026"; "revised for tax years beginning on or after January 1, 2027"): every worksheet line of section 2.1 (lines 6 to 31, the standard deduction table), "If you want more tax withheld, you may claim fewer allowances.", "Do not claim more total allowances than you are entitled to.", the nonwage reduction ("reduce the number of allowances claimed on line 1 and line 2 (if applicable) of the form by one for each $1,000 of nonwage income"), "enter 0 and see Additional withholding amounts", and "If you claim more than 14 allowances, your employer must send a copy of your Form IT-2104 to the New York State Tax Department."
- H1 (PDF title "Form IT-2104 Employee's Withholding Allowance Certificate Tax Year 2027", page rendered): line 1 "Total number of allowances you are claiming for New York State and Yonkers, if applicable (from line 19, if using worksheet)", line 2 "(from line 31, if using worksheet)", "I certify that I am entitled to the number of withholding allowances claimed on this certificate.", the $500 penalty sentence, and employer box A "Employee claimed more than 14 exemption allowances for New York State".
- H3 (2026 PDF): the same worksheet weights ("enter 1 for each credit", "enter 3 for each credit", "enter 2"), the same standard deduction table amounts ($8,000, $16,050, $11,200, $3,100), the same nonwage sentence and "Do not claim more total allowances than you are entitled to". The PDF's line numbers are drawn apart from the line text, so the line numbers of the 2026 worksheet were read from the 2027 web edition, whose text is the same.
- H4 (NJ-W4 "(1-21)", page 1 rendered): the wage chart of section 5.1, every cell as printed (rows "YOUR WAGES" 0-10,000 to "OVER 90,000", columns "Total of All Other Wages" 0-10,000 to "OVER 90,000"), Instruction A, "HOW TO USE THE CHART" steps 1 to 5, and lines 3 and 4.
