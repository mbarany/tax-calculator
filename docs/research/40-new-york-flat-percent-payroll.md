# 40. New York State tax as a fixed percent of pay: what New York says

Research for the plan for next year's "my payroll takes a fixed percent of my pay for New York State tax" option (`docs/spec.md` section 22, decision "2026-12-17: Flat percent"). The owner's employer does not use New York's withholding tables for him: its payroll lets him set a fixed percent of pay as his New York State tax (5.5% this year). The question here is only what the official New York sources say about withholding by a method other than the tables. The arithmetic of the option is in the spec; it needs no number from a source.

All sources were fetched on 2026-12-17 from tax.ny.gov. Quotes are verbatim (F5 is read from the PDF's text layer; spaces the layer inserts inside words are removed). Source ids F1 to F5 are this file's.

## Answer in brief

| Question | Answer | Established? |
|---|---|---|
| Does New York name a fixed percent of pay, chosen by the employee, as a withholding method? | No. The regulation lists three methods (wage bracket table, exact calculation, top income tax rates), all applied with the employee's Form IT-2104 | yes: no source names it (sections 2, 3) |
| May an employer use another method? | Only "in special situations", after applying to the Tax Department "for permission to use another method" | yes (F1 part P; F5, 20 NYCRR 171.4(a) as amended) |
| Is "any method that gives substantially the same amount" allowed, as some federal rules allow? | No such sentence was found in NYS-50, NYS-50-T-NYS or the 171.4(a) text. The only "substantially equal" words are the law's general duty: withhold "so far as practical, an amount substantially equal to the tax reasonably estimated to be due" | the general duty yes (F1 quoting Tax Law 671(a)(1)); a "substantially the same" method rule: not found |
| May an employee ask for more than the tables? | Yes, as a fixed dollar amount on IT-2104 lines 3 to 5, by written agreement with the employer, added to the table amount | yes (F1 part P; F4 via `research/36` M6) |
| Is the owner's arrangement an official method? | Not shown by any source. It is either a method the Department permitted for that employer (nothing public says so) or the employer's own practice | not established |

So the page must not call the fixed percent an official or approved method. It says the percent is what the person's payroll offers and that the page only does the arithmetic (spec 22.8).

## 1. Sources (fetched 2026-12-17)

| Id | Earlier id | Document | Edition | URL |
|---|---|---|---|---|
| F1 | K15, M9, V18 | Publication NYS-50, "Employer's Guide to Unemployment Insurance, Wage Reporting, and Withholding Tax (Revised December 2026)", web edition, footer "NYS-50 (12/26)", "Updated: November 3, 2026" | 12/26 | https://www.tax.ny.gov/forms/publications/wt/nys50.htm |
| F2 | K11, Y29, V19 | Publication NYS-50-T-NYS, "New York State Withholding Tax Tables and Methods Revised 1/27", "Effective January 1, 2027 – December 31, 2027", "Updated: November 6, 2026" | 1/27 | https://www.tax.ny.gov/forms/publications/wt/nys50-t-nys.htm |
| F3 | K17, H2 | "2027 Form IT-2104-I, Instructions for Form IT-2104", web page, "Updated: October 7, 2026" | 2027 | https://www.tax.ny.gov/forms/current-forms/it/it2104i.htm |
| F4 | K16, M6, H1 | Form IT-2104 fill-in, PDF title "Form IT-2104 Employee's Withholding Allowance Certificate Tax Year 2027" | 2027 | https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf |
| F5 | | Department of Taxation and Finance rulemaking text (September 2021) amending 20 NYCRR 171.4(a) and replacing Appendix 10, "applicable for compensation paid on or after January 1, 2022" | 2021 rule, in force from 2022 | https://www.tax.ny.gov/pdf/rulemaking/sep2721/withholding/text.pdf |

Tried and not usable: the codified text of 20 NYCRR Part 171 from the official compilation (the Department's site does not post it; the copies found, Cornell LII and Justia, are not official). F5 is the Department's own text of the 171.4(a) amendment; later amendments of 171.4 that it does not show were not looked for in an official source. New York Tax Law 671 at nysenate.gov was not fetched (HTTP 403 on 2026-12-16, `docs/sources.md` "Checked and not published"); F1's quote of 671(a)(1) is used. F4's text layer could not be read by the scratch extractor (its fonts are encoded); its line 3 to 5 wording is the one `research/36` M6 quoted from the same document on 2026-12-15.

## 2. What the employer must use

F1, "Withholding amounts to deduct": "The New York State, New York City, and Yonkers withholding tax tables and methods are revised as needed to reflect tax law updates. To ensure accuracy in withholding amounts of an employee, employers must use the withholding tax tables and methods that are in effect for the payroll period of the wages."

F1, part P "Determining withholding tax": "New York State, New York City, and Yonkers income tax withholding will be deducted in accordance with the employee's allowance certificate (New York State Form IT-2104, Employee's Withholding Allowance Certificate, or Form IT-2104.1), and the approved withholding tables and methods in effect for the payroll date as provided for in publications: Publication NYS-50-T-NYS ... Publication NYS-50-T-NYC ... Publication NYS-50-T-Y". Then: "A written agreement may be made between you and your employee to have additional amounts of tax withheld (see Additional withholding requested on Form IT-2104 for details)." and "In special situations, you may apply to the Tax Department for permission to use another method."

F5, 20 NYCRR 171.4(a) as amended: "(a) General. The amount of New York State personal income tax to be deducted and withheld by an employer must be determined in accordance with one of the following withholding methods: Method I Wage Bracket Table Method Method II Exact Calculation Method Method III Top Income Tax Rates Method In case of special situations, however, an employer may apply to the Commissioner of Taxation and Finance for permission to use another method. The wage bracket table method, the exact calculation method, and the top income tax rates method are set out in Appendix 10 of this Title".

F2, "General changes for 2027": "effective for payrolls made on or after January 1, 2027, employers must use the revised withholding tax tables and methods in this publication to calculate the amount of New York State taxes to be withheld from employees." F2 holds Method 1 (tables, ending "Use Method 2, Exact Calculation Method below.") and Method 2 ("Method 2: Exact Calculation Method, Single, Instructions and Examples"), and a heading "Applicable to Methods 2 and 3, Exact Calculation Method, and Top Income Tax Rates Method". No other regular-wage method is described.

F1, "Employer's responsibility for withholding": "New York State Tax Law requires that employers withhold from their employees, so far as practical, an amount substantially equal to the tax reasonably estimated to be due from the amount of the wages included in the employees' New York adjusted gross income or New York source income [New York State Tax Law § 671(a)(1)]." This is the duty the methods carry out; neither F1 nor F5 turns it into a permission to use any method that gives a similar amount.

The only fixed rate F2 and F5 name is for supplemental wages paid separately (F2: "Withhold at the New York State supplemental rate of 11.70% (0.1170)"), a payment that is not the regular paycheck. It is not a percent the employee chooses.

## 3. What the employee may ask for

F1, "Additional withholding requested on Form IT-2104": "An additional withholding amount may be requested for New York State, New York City, or Yonkers (or any combination of these), by an employee/payee trying to avoid under withholding. The employee/payee makes the request by entering a specific dollar amount on lines 3 through 5 of their Form IT-2104. If you agree to withhold an additional amount, figure the amount that you would have withheld based on the number of exemptions claimed, then add the additional amount requested to this figure. Withhold the total amount from wages."

F4 (wording as `research/36` M6): "Use lines 3, 4, and 5 to have additional withholding per pay period under special agreement with your employer."

F3: "Form IT-2104 is completed by you, as an employee, and given to your employer to instruct them how much New York State (and New York City and Yonkers) tax to withhold from your pay"; "To ask your employer to withhold an additional amount each pay period, complete lines 3, 4, and 5 on Form IT-2104, as applicable."

So the employee's own levers are allowances and a dollar amount added to the table amount. None of F1 to F5 describes an employee choosing a percent of pay that replaces the table amount.

## 4. Yonkers and New York City with a fixed State percent

F1: "The Yonkers resident tax surcharge is equal to 16.75% (0.1675) of the New York State tax. You may figure the withholding amount by simply multiplying the New York State withholding amount by 16.75% (0.1675), rather than using the other methods explained in part P, Determining withholding tax." So an employer may figure a Yonkers resident's amount from the State amount it withholds. With a fixed State percent in place of the table, nothing says whether the employer then takes 16.75% of the percent amount or still figures Yonkers from the State table. The spec keeps the Yonkers amount on its existing rule (from the State table with the person's IT-2104 line 1, 19.7) and lists this as an open point (22.10 item 3). New York City has its own tables (NYS-50-T-NYC); nothing ties it to the State amount, so it keeps its existing rule.

## 5. What this means for the page

1. The page may not say the fixed percent is an official, approved or allowed New York method: no source says so, and F1 and F5 say another method needs the Department's permission "in special situations".
2. The page may say what the person reports: their payroll takes a fixed percent for New York State tax. The arithmetic (the percent that covers next year's tax) needs no source beyond the person's own entries and the tax the page already computes.
3. One honest line is due: New York's own method is its tables with Form IT-2104, and a different method needs the Tax Department's permission (F1 part P, F5). The page does not judge whether the person's employer has it.
4. Withholding too little has no employee penalty in these sources beyond tax due at filing; the plan aims at no tax to pay, so the option only ever rounds the percent up (spec 22.5).

## 6. Not established

1. Whether the owner's employer has the Tax Department's permission for its percent method (private; nothing public).
2. What pay the payroll applies the percent to (gross pay, or pay after 401(k) and other amounts taken out before tax). The spec derives the amount from the person's own entries and, for next year, takes the smaller of the two readings (22.4).
3. How such a payroll figures the Yonkers resident amount (section 4).
4. Whether the codified 20 NYCRR 171.4(a) has changed since F5 (no official codified text fetched).
