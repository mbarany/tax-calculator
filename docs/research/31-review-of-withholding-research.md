# 31. Adversarial review of research 29 (withholding forms and methods) and 30 (W-4 helper design options)

Prepared 2026-12-12. Every official document named in `research/29` "Sources" was fetched again on 2026-12-12 into a fresh folder and read from its text (pypdf 7.3.1 in `tests/oracles/.venv`, both the plain and the layout extraction mode; web pages stripped of markup). The three archived New York 2025 tables (N8, N9, N10) were refetched from the Wayback Machine. Not refetched: J7 (older NJ-WT, archive rate limit; it is not used for any number). Added for this review: Form IT-2105.9 (2025) itself (https://www.tax.ny.gov/pdf/2025/inc/it2105_9_2025_fill_in.pdf) and the current Pub 15-T and NYS-50-T-NYS web edition (to confirm the 2027 claims). This file does not change `research/29`, `research/30` or any code.

## Result in brief

- **Tables: 1,024 cells compared, 0 mismatches.** Every row of every table in the four `tests/oracle-data/withholding-*.json` files matches the official text (federal 491, New York 338, New Jersey 193, method and count below).
- **Quoted rules in 29: 399 quoted fragments checked by script, all found** in the official text after the 60 that the script could not match were read by hand (they were list items joined with ";" or "/", or table rows; none was a misquote). Page numbers checked for every federal and New Jersey rule and for the New York ones used by the helper.
- **Wrong (2):** the New York "under $300 per tax" rule (it is one combined test across state, city and Yonkers, and so is the 90% / 100% / 110% test); Design A's advice to add New York and New Jersey allowances when over-withheld (both forms make the employee certify entitlement, under penalty).
- **Unsupported (5):** NJ-W4 line 5 at a New York-only employer; IT-2104 lines 3 and 4 at a New Jersey-only employer of a New York resident; "a state change moves" Yonkers resident withholding; Pub 505's line 6 instructions described as covering any 2020-or-later W-4 (the 2026 text says "a 2026 Form W-4"); "Line 2 withholding" without saying whether Additional Medicare Tax withholding is included (double-count risk in the helper).
- **Hand-worked examples:** every figure in both examples of `research/30` reproduced independently (per-paycheck withholding, year totals, engine balances, per-paycheck extras).
- **"Could not verify" list:** item 5 half settled (New York side, quoted below), item 4 narrowed (no text limits line 5 to residents, none extends it to nonresidents); the rest still open.
- **Missing topics (6):** excess Social Security with two employers, the two-jobs rule for Additional Medicare Tax, New Jersey withholding wages differing from federal, Pub 15's "no fixed dollar amount" rule, the exempt deadline mismatch (February 15 vs 16), and the 27-payday arithmetic gap between Pub 505 and Pub 15-T.

## 1. Wrong

### 1.1 New York's $300 test and safe harbour are combined across state, city and Yonkers, not per tax

`research/29` section 3b and "Answer in brief": "no penalty under 300 per tax"; `research/30` Recommendation 2: "$300 per New York tax". The official form applies one test to the combined amount:

- Form IT-2105.9 (2025), Part 1: "1 Total tax from your 2025 return before withholding and estimated tax payments", "13 Multiply line 12 by 90% (.90)", "14 Income taxes withheld (from Form IT-201, lines 72, 73, and 74; Form IT-203, lines 62, 63, and 64 ...)", "15 Subtract line 14 from line 12. If the result is less than $300, do not complete the rest of this form" (https://www.tax.ny.gov/pdf/2025/inc/it2105_9_2025_fill_in.pdf, page 1). IT-201 lines 72 to 74 are the state, city and Yonkers withholding, so line 14 is their sum.
- IT-2105.9-I (2025), line 15: "If this line is $300 or more and you are subject to more than one of the following taxes (New York State, New York City, Yonkers, or MCTMT), complete the following worksheet ... e) Add lines a through d ... f) Multiply line e by $300 ... If line 15 is less than line f, stop" (N12 page 2).
- IT-2105-I (2026), page 1: "the total amount of your New York State, New York City, Yonkers, and MCTMT paid must be: at least 90% ... or 100% of the tax shown on your 2025 return" (N13).

Consequence: a New York City resident short 500 of state tax and over-withheld 300 of city tax has a combined shortfall of 200, under 2 × 300 = 600: no penalty. Read per tax, the helper would wrongly warn about the state. The helper must net the state, city and Yonkers balances and compare with $300 times the number of those taxes the person is subject to, and apply the 90% / 100% / 110% test to the combined tax.

### 1.2 Design A's "extra allowances" for over-withholding are not backed by the forms

`research/30` Design A outputs: "IT-2104 lines 1 and 2 (only when over-withheld): a count of extra allowances" and "NJ-W4 line 4 (only when over-withheld): extra allowances". Both forms make the employee certify entitlement:

- Form IT-2104 (2026): "I certify that I am entitled to the number of withholding allowances claimed on this certificate." and "Penalty – A penalty of $500 may be imposed for any false statement you make that decreases the amount of money you have withheld from your wages." (N1). Entitlement is fixed by the worksheet: "19 Add lines 6 through 18. Enter the result here and on line 1 of Form IT-2104" (N2 page 4).
- Form NJ-W4 (1-21), line 7: "Under penalties of perjury, I certify that I am entitled to the number of withholding allowances claimed on this certificate" (J1 page 1). No NJ document read says how the number is figured.

Only the federal form has an official mid-year decrease route (Pub 505 Worksheet 1-5, Step 3, W7 page 18). `research/30` itself reached this in worked example 2 ("nothing in it supports 52") but kept the generic outputs in the Design A table, Hard case 3 and Decision 5. The helper should show New York and New Jersey over-withholding as a refund only, or point to the IT-2104 worksheet (the count it gives, not a count sized to the refund). Decision 5's option "the New York and New Jersey allowance counts" should be dropped.

## 2. Unsupported

### 2.1 NJ-W4 line 5 for a New Jersey resident whose only employer is in New York

Design A gives "NJ-W4 line 5: shortfall ÷ paychecks left" with no residence or employer condition; Hard case 4 only skips it under $400. What the documents say:

- NJ-WT (September 2025) page 8: "You are not obligated to withhold New Jersey Income Tax if a New Jersey resident meets all three of the following: Employed totally outside New Jersey; Subject to the withholding tax of that state; and The withholdings required by that state equal or exceed the withholdings required for New Jersey." Also page 8: "If you employ New Jersey residents working in New Jersey, you must register, file, and pay New Jersey employer withholdings."
- NJ-WT page 10: "An agreement in writing may be made between the employer and employee to have additional amounts of New Jersey tax withheld."
- No document read (NJ-WT, NJ-W4, NJ-1040-ES vouchers) says an employer outside New Jersey must accept an NJ-W4 or open a New Jersey withholding account. Searched NJ-WT for "New York", "out-of-state", "voluntar", "courtesy": no hits.

So for this person the only supported routes are an estimated payment (NJ-1040-ES vouchers, J6) or asking the employer whether it withholds New Jersey tax. The page must not present NJ-W4 line 5 as the answer for a New York-only job. (The household in worked example 1 has a New Jersey balance of 0, so the example does not hit this.)

### 2.2 IT-2104 lines 3 and 4 for a New York resident whose employer is only in New Jersey

Design A gives IT-2104 line 3 (and line 4 for a New York City resident) to any New York shortfall. NYS-50 (web edition, "2025 Form NYS-50"), part 3-B: "Out-of-state employers who are not incorporated or licensed under New York State law and do not maintain an office or transact business in New York State are not required to withhold New York State, New York City, or Yonkers income taxes on the wages of employees who reside in New York State. However, if an out-of-state employer agrees to withhold New York State, New York City, or Yonkers income taxes for the convenience of the employee(s), the employer is then subject to New York State withholding requirements as outlined in this publication. If the employer does not withhold New York State, New York City, or Yonkers income taxes, the employee may be required to make estimated payments of such income taxes using Form IT-2105" (https://www.tax.ny.gov/forms/publications/wt/nys50.htm).

So for a New York home with a New Jersey job: New Jersey withholds (NJ-WT page 8 "You must withhold New Jersey tax from compensation paid to nonresident employees working in New Jersey"; page 10 the employer must use "Any additional amount listed on line 5 of the Form NJ-W4"), and the New York shortfall goes to IT-2105 unless the employer already withholds New York tax. If it does, New York withholding is reduced by the other state's (NYS-50 part 3-P, quoted in `research/29`).

### 2.3 "A state change moves it too" (Yonkers resident withholding)

`research/30` Hard case 5: "Yonkers resident withholding is 16.75% of the state amount (N7; N11 part H), so a state change moves it too". True for allowance changes, not for a line 3 dollar amount. NYS-50 part 3-P: "If you agree to withhold an additional amount, figure the amount that you would have withheld based on the number of exemptions claimed, then add the additional amount requested to this figure." NYS-50-T-Y (1/26) Method II step 5: "add the result from Step 4 to the amount in column 5. Multiply the result by 16.75% (0.1675)" (page 16 onward), that is, the table amount before any extra. A line 3 extra therefore does not raise Yonkers withholding; the Yonkers shortfall needs its own line 5 amount. The sentence should say "an allowance change moves it too; a line 3 amount does not".

### 2.4 Pub 505 line 6 instructions "for a 2020-or-later W-4"

`research/29` section 2a: "Line 6 instructions for a 2020-or-later W-4 (W7 page 18)". The 2026 heading reads: "Instructions for line 6—If your withholding to date was figured based on a 2026 Form W-4." The 2025 edition reads "based on a 2025 Form W-4" (W8 page 17). The other heading is "2019 (or earlier)". Pub 505 does not address a 2020 to 2024 form. Pub 15-T Worksheet 1A treats all of them alike ("If the employee HAS submitted a Form W-4 for 2020 or later", W3 page 10), so the arithmetic is the same, but the wording in 29 should quote the edition's own words and say the extension to older 2020-or-later forms is by Worksheet 1A, not Pub 505.

### 2.5 Additional Medicare Tax withholding: counted once, not twice

`research/30` Hard case 12: "The helper adds it to projected federal withholding." The engine already does: `docs/spec.md` section 10, "`fed_balance` | `fed_total_tax` - `fed_withheld` - `fed_addl_medicare_withheld`". If the helper both adds it to its projection and writes that projection into `withheld.fed` (Decision 2), the engine subtracts it a second time. The official basis for counting it at all is Pub 505 (2026) page 24, estimated tax worksheet line 13: "It also includes Additional Medicare Tax you expect to be withheld from your wages or compensation" (W7, chapter 2). Pay stubs show it inside Medicare, not inside federal income tax, so the stub's "federal withheld" excludes it. The spec for the helper must state one place where it is added.

## 3. Missing (topics a careful preparer would expect)

| # | Topic | Official text | What the helper must do |
|---|---|---|---|
| M1 | Excess Social Security with two employers in one year (a job change mid-year, `research/30` "Job ended or starts later" row) | Pub 15 (2026) page 2: "The social security wage base limit is $184,500." Pub 505 (2026) page 24: "you will have excess social security or tier 1 railroad retirement tax withholding for 2026 only if your wages and compensation from two or more employers are more than $184,500." and it counts as withholding for estimated tax | The engine assumes one employer per person. Either refuse a job change above the wage base or say the excess comes back on the return and is not in the helper's numbers |
| M2 | Additional Medicare Tax restarts at each employer | Pub 15 (2026) page 30: "You're required to begin withholding Additional Medicare Tax in the pay period in which you pay wages in excess of $200,000 to an employee" | With a job change, the engine's 0.9% over 200,000 per person overstates what was withheld; same treatment as M1 |
| M3 | New Jersey withholding wages are not federal wages | NJ-WT page 6: subject to withholding: "Employee contributions to retirement plans other than a 401(k) in the year they are made", "401(k) contributions that exceed the federal limit" | Design A is unaffected (stub based); Design B or C must not reuse federal taxable wages for New Jersey |
| M4 | Withholding cannot be a fixed amount, only an addition | Pub 15 (2026) page 26: "Your employees may not base their withholding amounts on a fixed dollar amount or percentage. However, an employee may specify a dollar amount to be withheld each pay period in addition to the amount of withholding based on filing status and other information reported on Form W-4." | Confirms Step 4(c) as the route; the page must never suggest "withhold X total" |
| M5 | Exempt deadline | Form W-4 (2026) page 2: "You will need to submit a new Form W-4 by February 16, 2027." Pub 15 (2026) page 27: "To continue to be exempt from withholding, an employee must give you a new Form W-4 by February 15." | The helper should never suggest "exempt" (it is a statement about having no liability, not a withholding tool); if mentioned, quote the form, and note Pub 15 says February 15 |
| M6 | 27 biweekly or 53 weekly paydays, decrease route | Pub 505 (2026) page 18: Step 3 gets line 6 "multiplied by the total number of paydays in 2026"; Pub 15-T (2026) Worksheet 1A divides Step 3 by "the number of pay periods you have per year (see Table 3)", Table 3 "Biweekly ... 26" | In a 27-payday year the employer divides by 26, so the reduction runs about 1/26 larger than intended. No document reconciles the two; the helper should use the person's actual payday count (as Pub 505 says) and say a small refund or balance may remain |

Already covered in 29 or 30 and confirmed: bonus flat 22% / 37% over 1 million (Pub 15 (2026) pages 23 to 25), the 30-day rule (Pub 15 (2026) page 26; Pub 505 (2026) page 6: "no later than the start of the first payroll period ending on or after the 30th day after the day on which you give your employer your revised Form W-4"), pre-tax deductions for Design B, 200,000 Additional Medicare threshold per employer, exempt checkbox.

Also worth a line in 30, worked example 1: with 6 biweekly paychecks left (12 weeks) the 30-day rule can cost the first one or two; the example counts all 6 although Design A's own field note says to count only those after the form takes effect.

## 4. Independent hand-working of the two examples in `research/30`

Done from the official tables before reading 30's arithmetic (only the household lines were read first). Tools: `src/engine.js` `computeTaxes` for the year tax; Pub 15-T (2026) Worksheet 1A and page 12 tables; NYS-50-T-NYS (1/26) Table A page 14 and per-period Tables II-B and II-C pages 17 and 19; NYS-50-T-NYC (1/26) Table A page 24 and semimonthly table page 25.

| Figure | Mine | `research/30` |
|---|---|---|
| Ex. 1 federal per paycheck, you / spouse | 386.15 / 218.33 | 386.15 / 218.33 |
| Ex. 1 New York per paycheck, you (biweekly married line 7) / spouse (semimonthly married line 4) | 237.18 / 155.27 | 237.18 / 155.27 |
| Ex. 1 projected year withholding, federal / New York | 15,279.82 / 9,893.16 | 15,279.82 / 9,893.16 |
| Ex. 1 engine tax, federal / New York / New Jersey after credit | 26,340 / 10,666 / 0 (NJ 8,570 before the 8,570 credit) | same |
| Ex. 1 engine balance with that withholding, federal / New York | 11,060 / 773 | same |
| Ex. 1 extra per paycheck (6 left), federal / New York | 1,843.36 / 128.81 | 1,843.36 (1,844) / 128.81 (129) |
| Ex. 1 New Jersey Rate B check, you / spouse | 4,270 / 1,830 annual | same |
| Ex. 1 both check Step 2 box | 675.77 × 26 + 365.42 × 24 = 26,340.10 | same |
| Ex. 2 year's pay | 99,999.96 | same |
| Ex. 2 federal per paycheck old / new | 457.08 / 640.42 | same |
| Ex. 2 New York State old / new | 179.40 / 231.30 | same |
| Ex. 2 New York City old / new | 137.44 / 172.86 | same |
| Ex. 2 projected federal / state / city | 13,170.00 / 4,928.40 / 3,723.60 | same |
| Ex. 2 engine tax federal / state / city | 13,176 / 4,861 / 3,175 | same |
| Ex. 2 engine balances | +6 / −67 / −549 | same |
| Ex. 2 city allowances needed | 548.60 ÷ (6 × 1.77) = 51.7 | about 52 |

One cross-check found: using the annual schedule instead of the per-period table gives New York 237.15 and 155.25 (2 to 3 cents lower). 30 uses the per-period tables, which is what Method II step 2 says ("Locate the table on page 19 for the appropriate payroll period"). No figure differs. Note on example 2: by 1.1 above, the New York result is one combined balance of 4,861 + 3,175 − 4,928.40 − 3,723.60 = −616.00 (refund), not two separate ones.

## 5. The "Could not be verified" list in `research/29`, tried once more

| # | Item | Result |
|---|---|---|
| 1 | 2026 Form 2210 instructions, IT-2105.9-I, NJ-2210 | Still open. https://www.irs.gov/pub/irs-prior/i2210--2026.pdf, https://www.tax.ny.gov/pdf/2026/inc/it2105_9i_2026.pdf and https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2026/2210.pdf all return 404 on 2026-12-12. Helper: label 2026 thresholds as from Pub 505 (2026), IT-2105-I (2026) and the 2025 NJ-2210 |
| 2 | Estimator question list | Still open (interactive application; not opened, to avoid typing a household into an outside service). The FAQ confirms the projection: "Your expected amount of taxes that will be withheld for the remainder of the year if you don't change your current withholding amount" (W11) |
| 3 | "Married, but withhold at higher single rate" | Still open. Searched NYS-50 (web), NYS-50-T-NYS (1/26), IT-2104-I (2026): the box is named only in IT-2104-I's two-earner rule; no text says which table the employer uses. Helper (A): not needed. B: must not assume |
| 4 | IT-2104 line 5 for a Yonkers nonresident | Narrowed, not settled. NYS-50 part 3-P: "An additional withholding amount may be requested for New York State, New York City, or Yonkers (or any combination of these), by an employee/payee trying to avoid under withholding ... lines 3 through 5 of their Form IT-2104" (no residence condition). But IT-2104-I (2026) page 3 names line 5 only as "Yonkers residents (line 5)", and NYS-50-T-Y (1/26) page 3 speaks only of "an additional dollar amount of Yonkers resident withholding". Helper: keep "ask your employer"; the Y-203 shortfall can always go on IT-2105 |
| 5 | New Jersey employer of a New York resident; New York employer of a New Jersey resident | Half settled. New York side: NYS-50 part 3-B (quoted in 2.2): an out-of-state employer with no New York office or business need not withhold New York, may agree to, otherwise IT-2105. New Jersey side: still open (2.1). Helper: estimated payment, or "ask your employer", never a form line it cannot be sure the employer will honour |
| 6 | IT-2104-I Part 5 and 6 charts | Still open; not needed for A |
| 7 | Pub 15-T wage bracket tables, W-4 page 5 tables | Still open; not needed for A |
| 8 | How NYS-50-T column 5 is built | Still open. Confirmed the printed values only (2026 single line 2: 332.00 printed against 8,500 × 0.0390 = 331.50). Use as printed |
| 9 | Extra withholding larger than the paycheck | Still open. Searched Pub 15 (2026), Pub 15-T (2026), Pub 505 (2026), NYS-50, NJ-WT for "not enough", "insufficient", "wages aren't sufficient": nothing. NJ-WT page 12 only covers under-withholding ("withhold additional tax on later payments to make up the difference"). Decision 7's threshold remains a page choice |
| 10 | 27 or 53 paydays | Still open; see M6 for the one arithmetic consequence |
| 11 | Older NJ-WT (J7) | Not refetched (Wayback rate limit). The tables document states "Applicable to Wages, Salaries, and Commissions Paid on and after October 1, 2020" (J3, refetched) |
| 12 | python-taxes | Not an official source; not pursued |

## 6. Design A: does each form line accept the entry? (per the form's own instructions)

| Line | Text | Residents | Nonresidents |
|---|---|---|---|
| W-4 Step 4(c) | "Extra withholding. Enter any additional tax you want withheld each pay period" (W1 page 1); Pub 505 line 6 "enter the result on Step 4(c) of your new Form W-4" (W7 page 18) | Yes | Yes (federal) |
| W-4 Step 3 (decrease) | Pub 505 (2026) page 18: "Add the amount, if any, on Step 3 of your previous Form W-4 to the product of line 6 of Worksheet 1-5 multiplied by the total number of paydays in 2026" | Yes | Yes |
| IT-2104 line 3 | "Use lines 3, 4, and 5 to have additional withholding per pay period under special agreement with your employer" (N1); "If you agree to withhold an additional amount" (NYS-50 part 3-P) | Yes, if the employer agrees and withholds New York at all (2.2) | Yes for a New York employer (part 3-P has no residence condition); a New Jersey resident working all days in New York is withheld on all wages (part 3-I) |
| IT-2104 line 4 | same | New York City residents only (city withholding is for residents, part 3-G) | Not applicable: NYS-50: "Full-year New York City nonresident – ... the employer is not required to report any New York City wages" |
| IT-2104 line 5 | same | Yonkers residents: yes; a line 3 extra does not raise it (2.3) | Open (5, item 4) |
| IT-2104 lines 1, 2 (decrease) | certification, $500 penalty | No (1.2) | No |
| NJ-W4 line 5 | "Enter the amount of additional withholdings you want deducted from each pay" (J1); employer must use it: "Calculate the amount to withhold using ... Any additional amount listed on line 5 of the Form NJ-W4" (J2 page 10) | Yes at an employer that withholds New Jersey; not supported at a New York-only employer (2.1) | Yes for a New York resident working in New Jersey (J2 page 8, nonresident withholding) |
| NJ-W4 line 4 (decrease) | certification under penalties of perjury | No (1.2) | No |

## 7. Confirmed (checked and correct)

Tables, counted by script unless marked "by eye" (cells = rows × columns, plus each scalar):

| Source | Compared against | Cells | Mismatches |
|---|---|---|---|
| `withholding-fed-15t-2026.json`, `-2025.json`: 3 statuses × 2 schedules × 8 rows × 5 columns × 2 years | Pub 15-T (2026) page 12, (2025) page 11 | 480 | 0 |
| Same files: periods per year (7), line 1g 12,900 / 8,600 / 0, line 1k 4,300 | Worksheet 1A, W3 page 10 and W4 page 9 ("enter $12,900 if the taxpayer is married filing jointly or $8,600 otherwise"; "Multiply line 1j by $4,300"; Table 3 "2 4 12 24 26 52 260") | 11 | 0 |
| `withholding-ny-2025-2026.json` NYS annual single and married, 2026 | NYS-50-T-NYS (1/26) pages 17, 19 | 110 | 0 |
| Same, 2025 | Archived NYS-50-T-NYS (1/22) pages 17, 19 (layout mode; 95 by script, 15 by eye where the line number fused with the first number) | 110 | 0 |
| NYS 2026 Table A per period and annual, Table C | N5 page 14 | 22 | 0 |
| NYC annual schedule (one set for 2025 and 2026), single and married | NYS-50-T-NYC (1/26) pages 25, 26 and (1/18) pages 25, 26 (row 6 by eye) | 60 | 0 |
| NYC Table A per period and annual | N6 page 24 | 12 | 0 |
| Yonkers exclusion schedule, rates, Table P | NYS-50-T-Y (1/26) page 25 and (1/22) page 25 (layout mode) | 24 | 0 |
| NYS and NYC supplemental rates | N5, N6 page 3 | 2 | 0 |
| `withholding-nj-2025-2026.json` annual Rates A to E (37 rows × 5) | NJ-W4 (1-21) page 2; spot rows against J3 | 185 | 0 |
| NJ allowance values | NJ-WT page 24 | 8 | 0 |
| **Total** | | **1,024** | **0** |

Small gaps in the JSON (not errors): no `yonkers.2025` key although the file name says 2025 and 2026 (the 2025 Yonkers nonresident schedule and rates are identical, checked above); `nys.2025` has no Table A or supplemental rate as data, only in its note (values identical, checked).

Rules and numbers in `research/29` confirmed with page: W-4 (2026) Step 3 $2,200 / $500 and $200,000 / $400,000, the Deductions Worksheet amounts (25,000; 12,500 / 25,000; 10,000; 6,000; 505,000 / 252,500; 40,400 / 20,200; 0.5%; 768,700 / 640,600 / 384,350; 94%; 32,200 / 24,150 / 16,100; 1,000 / 2,000), exempt checkbox, "February 16, 2027", the 120,000 Pub 505 note; W-4 (2025) $2,000, 30,000 / 22,500 / 15,000, "February 17, 2026"; Pub 15-T rounding (page 9); Pub 15 supplemental 22% / 37% / Examples 2 to 4 ($65, $179, $114, $220, $419, $240; pages 24, 25); 30-day rule (Pub 15 page 26; 2025 page 25); Pub 505 Worksheet 1-5 text (page 18), the $4,459 ÷ 49 = $91 example (page 5; 2025 page 4), the pre-2020 conversions $10,600 / $15,900 / $5,300; Form 2210 instructions (2025) 90% / 100% / 110% above $150,000 ($75,000 separate), $1,000, one-fourth on each date (pages 1, 2, 4); Pub 505 (2026) pages 21, 24, 25 (due dates, January payment rule); IT-2105.9-I and IT-2105-I quotes; NJ-2210 (2025) 80% / 100% / $400 / one-fourth / due dates incl. "June 16, 2025"; NJ-1040-ES (2026) voucher dates; IT-2104 (2026 and 2025) lines 1 to 5; IT-2104-I (2026) $107,650, $2,263,265, $1.85 / $0.80 / 16.75%, weekly-basis note, standard deduction table $8,000 / $16,050 / $11,200 / $8,000, worksheet lines 6 to 19 and 29 to 31, "Changes effective beginning 2026"; IT-2104.1 text; NYS-50 parts 3-F, G, H, I, J, P; NYS-50-T-NYS example $258.51, NYS-50-T-NYC example $188.80, Yonkers examples and Method VII "167 417 $125"; NYS-50-T editions and effective dates (2026 tables "Effective January 1, 2026 – December 31, 2026"; NYC 2025 "(1/18) Effective January 1, 2018"; Yonkers and state 2025 "Effective January 1, 2022"); NJ-W4 lines 2 to 6, wage chart row "OVER 90,000" "B C D E E E E E E E", exempt $10,000 / $20,000; NJ-WT pages 8, 10, 11, 12, 24 (J3 Rate A biweekly rows "$ 769 $ 1,346 $ 12.00 + 2.0%" and "$ 2,885 $ 19,231 $ 113.00 + 7.0%"); NJ-165 sections; the 2027 editions now posted (Pub 15-T "For use in 2027", "8-Dec-2026"; NYS-50-T-NYS web "Effective January 1, 2027 – December 31, 2027").

Minor wording only (no effect): W13's title is "Tax Withholding Estimator now reflects changes under Working Families Tax Cuts" (29 adds "the"). The 2025 IT-2104-I divides other credits by 60 for the lowest band, not 59 ("Divide the expected credit by 60. 160/60 = 2.6667", N3 page 2); 29's claim 25 cites only the 2026 edition, so it is right as written, but the sentence "The 2025 IT-2104-I (N3) uses the same thresholds" should add that exception if a builder reuses it.

## 8. What `research/30` should change before a spec is written

1. Replace "$300 per New York tax" with the combined test (1.1), and apply 90% / 100% / 110% to the combined New York tax.
2. Drop the New York and New Jersey allowance outputs for over-withholding (1.2); show the refund.
3. Route by home and job state (2.1, 2.2): New Jersey home with a New York-only job: New Jersey shortfall goes to NJ-1040-ES or "ask your employer". New York home with a New Jersey-only job: New York shortfall goes to IT-2105 unless the stub already shows New York withholding.
4. Fix the Yonkers sentence (2.3) and decide in the spec where Additional Medicare withholding is added (2.5).
5. Add M1 and M2 to the "Job ended or starts later" row, and M6 to the over-withholding rule.
