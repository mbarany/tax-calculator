# 37. Form W-4 Step 3 on a new form worked out by the page

Research for the "Work it out for me" button (`docs/spec.md` section 21): what Step 3 ("dependents and other credits") of a new Form W-4 must hold for the dependents entered on the page, on which form of a household it goes, and how the employer applies it. Owner report: "the w4 dependents box is coming out to $0 when it should be much greater".

All sources were fetched again on 2026-12-15 from irs.gov. Q1 and Q2 are the same files as research 35 K4 and K5; Q3 is the web edition of research 35 K1. Quotes are verbatim; page numbers are PDF page numbers (counting the draft cover sheet), with the printed page where it differs. Text was read from the PDF content streams; dots of leader lines are shortened to "...".

## Answer table

| # | Question | Answer | Sources |
|---|---|---|---|
| a | The printed Step 3 rule, 2026 form and 2027 draft | Both: "If your total income will be $200,000 or less ($400,000 or less if married filing jointly)", then (a) qualifying children under age 17 times an amount, (b) other dependents times $500. Per child: 2026 $2,200, 2027 draft $2,300. What may be added: 2026 "Add the amounts from Steps 3(a) and 3(b), plus the amount for other credits"; 2027 draft "If you do not expect to claim any other credits, add the amounts from Steps 3(a) and 3(b) and enter the total here. Otherwise, use the Credits Worksheet on pages 5 and 6". The worksheet's line 1a and 1b are the Step 3(a) and 3(b) amounts; line 16 adds other credits to them. Neither edition prints an amount for income above the limit, and neither defines "total income" | Q1 p2, p4, p6; Q2 p1, p2 |
| b | Which form carries Step 3 | Both: "Complete Steps 3-4(b) on Form W-4 for only ONE of these jobs. Leave those steps blank for the other jobs. (Your withholding will be most accurate if you complete Steps 3-4(b) on the Form W-4 for the highest paying job.)" "These jobs" are those of Step 2: a person with more than one job, or a couple filing jointly who both work | Q1 p2, p4; Q2 p1 |
| c | Who counts | Child: "under age 17 as of December 31, must be your dependent who generally lives with you for more than half the year, and must have the required social security number". Other dependents: those "for whom a child tax credit can't be claimed, such as an older child or a qualifying relative" | Q1 p4; Q2 p2 |
| d | How the employer applies a Step 3 amount (Pub 15-T 2027) | "Employers use the amount on this line as an annual reduction in the amount of withholding"; Worksheet 1A lines 3a to 3c: Step 3 divided by the pay periods, subtracted from line 2h, "If zero or less, enter -0-". This is `fedPaycheck` step 4 (`docs/spec.md` 19.4) exactly | Q3 |

## 1. Sources (Q1 to Q3)

| Id | Research 35 id | Document | Edition | URL |
|---|---|---|---|---|
| Q1 | K4 | Form W-4 (2027), early release draft ("Form W-4 (2027) Created 12/9/26"; cover "Caution: DRAFT--NOT FOR FILING") | 2027 draft | https://www.irs.gov/pub/irs-dft/fw4--dft.pdf |
| Q2 | K5 | Form W-4 (2026) | 2026 final | https://www.irs.gov/pub/irs-pdf/fw4.pdf |
| Q3 | K1 (web edition) | Publication 15-T (2027), Federal Income Tax Withholding Methods, "For use in 2027" | 2027 | https://www.irs.gov/publications/p15t |

## 2. The Step 3 line (question a)

Q1 page 2 (form page 1): "Step 3: Credits If your total income will be $200,000 or less ($400,000 or less if married filing jointly): (a) Multiply the number of qualifying children under age 17 by $2,300 ... 3(a) $ (b) Multiply the number of other dependents by $500 .. 3(b) $ If you do not expect to claim any other credits, add the amounts from Steps 3(a) and 3(b) and enter the total here. Otherwise, use the Credits Worksheet on pages 5 and 6 3 $"

Q2 page 1: "Step 3: Claim Dependent and Other Credits If your total income will be $200,000 or less ($400,000 or less if married filing jointly): (a) Multiply the number of qualifying children under age 17 by $2,200 ... 3(a) $ (b) Multiply the number of other dependents by $500 ... 3(b) $". The total line, as `research/29` 1a quotes it from the same file (W1): "Add the amounts from Steps 3(a) and 3(b), plus the amount for other credits."

Q1 page 4 (printed 3), Specific Instructions: "If you do not expect to claim other tax credits this year, add the amounts from Steps 3(a) and 3(b) and enter the total in Step 3. If you expect to claim other tax credits this year, such as the foreign tax credit, education tax credits, or the federal scholarship tax credit for certain contributions to scholarship-granting organizations, use the Credits Worksheet on pages 5 and 6. Enter in Step 3 the amount from the Credits Worksheet, line 16. Including credits will increase your paycheck and reduce the amount of any refund you may receive when you file your tax return."

Q2 page 2: "You can also include other tax credits for which you are eligible in this step, such as the foreign tax credit and the education tax credits. To do so, add an estimate of the amount for the year to your credits for dependents and enter the total amount in Step 3."

Q1 page 6 (printed 5), "Step 3--Credits Worksheet": "If you are married filing separately, you may not be eligible for certain credits." "1 Child tax credit and credit for other dependents (See Pub. 501.) a Child tax credit. Enter the amount you would have entered in Step 3(a) of Form W-4 ... 1a" "b Credit for other dependents. Enter the amount you would have entered in Step 3(b) of Form W-4 1b" "2 Add lines 1a and 1b. Enter the result here ... 2". Line 3 (earned income credit), line 12 (child and dependent care credit) and others follow; "16 Add lines 2, 4, 6, 7, 9, 11, 13, 14, and 15. Enter the result here and in Step 3 of Form W-4". Every added line is an amount 0 or more, so line 16 is at least line 2.

How the two editions differ, exactly: (1) per qualifying child $2,200 (2026) against $2,300 (2027 draft); (2) the heading "Claim Dependent and Other Credits" against "Credits"; (3) the 2026 total line adds "the amount for other credits" directly, while the 2027 draft adds 3(a) and 3(b) only when no other credit is expected and otherwise sends the person to the new Credits Worksheet, whose line 2 is the same 3(a) + 3(b). The income condition, the age 17, the $500 per other dependent and the "only ONE" sentence are word for word the same.

"Total income" is not defined on either edition (searched Q1 and Q2 for "total income": the Step 3 condition, Credits Worksheet line 3g "Enter your estimated total income for the year. If married filing jointly, include your spouse's estimated total income", and income tests on other worksheet lines; no definition). Neither edition says what to enter in 3(a) or 3(b) above the income limit; the Step 3 lines are given only under the condition.

## 3. Which form (question b)

Q1 page 2, at the end of Step 2: "Complete Steps 3-4(b) on Form W-4 for only ONE of these jobs. Leave those steps blank for the other jobs. (Your withholding will be most accurate if you complete Steps 3-4(b) on the Form W-4 for the highest paying job.)" Q2 page 1: the same words.

Q1 page 4 (printed 3): "!CAUTION Multiple jobs. Complete Steps 3 through 4(b) on only one Form W-4. Withholding will be most accurate if you do this on the Form W-4 for the highest paying job." Q2 page 2 the same.

What "these jobs" are, Q1 page 2: "Step 2: Multiple Jobs or Spouse Works Complete this step if you (1) hold more than one job at a time, or (2) are married filing jointly and your spouse also works." Q1 page 4: "Step 2. Use this step if you (1) have more than one job at the same time, or (2) are married filing jointly and you and your spouse both work. Submit a separate Form W-4 for each job."

So for a joint couple who both work, one form in the household carries Step 3, best the highest paying job. A person filing separately with one job is in neither case of Step 2, so nothing links that person's form to the spouse's form; the person's own form carries the person's own Step 3, and the income limit is $200,000 (only "married filing jointly" gets $400,000). The Credits Worksheet warns that a separate filer "may not be eligible for certain credits"; the child tax credit and the credit for other dependents are not among the credits a separate return loses (`docs/spec.md` section 6, "same, own claimed dependents").

## 4. Who counts (question c)

Q1 page 4 (printed 3), Q2 page 2, the same words: "To qualify for the child tax credit, the child must be under age 17 as of December 31, must be your dependent who generally lives with you for more than half the year, and must have the required social security number. You (and/or your spouse if married filing jointly) must have the required social security number to claim certain credits. You may be able to claim a credit for other dependents for whom a child tax credit can't be claimed, such as an older child or a qualifying relative."

Against the page's inputs (`docs/spec.md` section 2): every entered dependent is a dependent of the return that claims it (joint, single, head of household: the household's; separate: the return named by `claimedBy`, or the default claimant). The page asks no question about living arrangements or social security numbers; the return the page computes already assumes both for the child tax credit and the credit for other dependents. A dependent with age under 17 is a qualifying child; every other dependent is an other dependent. This is the same split section 2's table uses for the federal credits ("under 17"; "every other dependent").

## 5. How the employer applies Step 3 (question d)

Q3, heading "Form W-4", the "Step 3." paragraph: "Employers use the amount on this line as an annual reduction in the amount of withholding." and "Employers should use the amount that the employee entered as the total in Step 3 of Form W-4 even if it is not equal to the sum of any amounts entered on the left in Step 3 because the total may include other tax credits."

Q3, Worksheet 1A (heading "1. Percentage Method Tables for Automated Payroll Systems and Withholding on Periodic Payments of Pensions and Annuities"): "3a If the employee's Form W-4 is from 2020 or later, enter the amount from Step 3 of that form; otherwise, enter -0-"; "3b Divide the amount on line 3a by the number of pay periods on line 1b"; "3c Subtract line 3b from line 2h. If zero or less, enter -0-".

Q3, heading "Electronic Substitute to Form W-4": "an electronic Form W-4 system can't restrict Step 3 to dollar increments based on the number of qualifying children or dependents the employee may claim for purposes of the child tax credit or credit for other dependents. The 2027 Instructions for Form W-4 indicate that an employee can include other tax credits for which they are eligible in Step 3 by adding an estimate of the credit amount for the year to the credits for dependents and entering the total amount."

These are the lines `docs/spec.md` 19.4 step 4 computes (X = max(0, G - `step3` x 100) + ...; line 3b = `step3` / N, line 3c = max(0, line 2h - line 3b)), so 19.4 holds for 2027 as written.

## 6. Not established

1. What "total income" in the Step 3 condition means (no definition on Q1 or Q2).
2. A sentence that lets a person enter in Step 3 less than the Credits Worksheet's line 16 when other credits are expected (the same gap as `research/36` section 6 item 6).
