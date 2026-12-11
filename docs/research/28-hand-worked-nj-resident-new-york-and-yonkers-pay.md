# 28. Hand-worked return: New Jersey home, one spouse paid in Yonkers, one paid elsewhere in New York State (tax year 2025)

Prepared 2026-12-10. No outside calculator checks a New Jersey resident household with both Yonkers pay and other New York State pay. This file is one more return for that case, worked by hand from the official 2025 forms and instructions (fetched again on 2026-12-10, URLs below), and only then compared with the calculation (last part). Same method and conventions as `research/23`: a short script was used only as a calculator; each form line is whole dollars, half up; worksheet lines keep cents; ratios are rounded where the form says so. Use it as a test anchor, never as a source for `PARAMS`.

## Household

- 2025, married filing jointly, home New Jersey, all year.
- Person A works in New York at a job in Yonkers (`workInYonkers` true), salary 140,000.
- Person B works in New York State outside Yonkers and New York City, salary 95,000.
- Two children, ages 6 and 9. Interest 3,000. Standard deduction federally. No 401(k), health premiums, FSA, HSA, childcare, donations, property tax, rent, mortgage, dividends or gains; withholding left blank.
- Second check (Part 3): the same household with person A's salary 28,000.

## Sources (fetched 2026-12-10; all returned the 2025 PDF)

- Y-203: https://www.tax.ny.gov/pdf/2025/inc/y203_2025_fill_in.pdf
- Y-203-I: https://www.tax.ny.gov/pdf/2025/inc/y203i_2025.pdf
- IT-203: https://www.tax.ny.gov/pdf/2025/inc/it203_2025_fill_in.pdf
- IT-203-I: https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf
- IT-201-I (Yonkers worksheet and the resident tax computation used for the Yonkers limit): https://www.tax.ny.gov/pdf/2025/inc/it201i_2025.pdf
- IT-196-I: https://www.tax.ny.gov/pdf/2025/inc/it196i_2025.pdf
- IT-213-I: https://www.tax.ny.gov/pdf/2025/inc/it213i_2025.pdf
- NJ-1040 instructions (Schedule NJ-COJ, rate schedules): https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf
- GIT-3W (January 2026): https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git3w.pdf
- Form 1040 and instructions (2025): https://www.irs.gov/pub/irs-pdf/f1040.pdf, https://www.irs.gov/pub/irs-pdf/i1040gi.pdf
- Schedule 8812 instructions (2025): https://www.irs.gov/pub/irs-pdf/i1040s8.pdf
- Form 6251 and instructions (2025): https://www.irs.gov/pub/irs-pdf/f6251.pdf, https://www.irs.gov/pub/irs-pdf/i6251.pdf

Not fetched: Form IT-213 itself (only its instructions were read; the credit is worked from the instruction text: 0 in Part 1, 396 in Part 3). Payroll taxes are not a form; they use the 2025 engine parameters already verified in `research/02` and listed in the `research/23` header (Social Security 6.2% to 176,100; Medicare 1.45%; NY disability 31.20; NY paid family leave 0.388% to 354.53).

# Part 1: the forms, worked by hand

## Wages

No pre-tax deductions, so for each person federal wages (W-2 box 1) = Social Security and Medicare wages = New York wages = New Jersey wages = salary: A 140,000, B 95,000.

## Federal Form 1040 (married filing jointly)

| Line | Amount | Working |
|---|---|---|
| 1a, 1z wages | 235,000 | 140,000 + 95,000 |
| 2b taxable interest | 3,000 | |
| 9 total income | 238,000 | |
| 11 (11a, 11b) AGI | 238,000 | no adjustments |
| 12e standard deduction | 31,500 | i1040gi 2025 Standard Deduction Chart: "Married filing jointly ... under 65 (both spouses) ... $31,500" |
| 14 | 31,500 | |
| 15 taxable income | 206,500 | 238,000 - 31,500 |
| 16 tax | 35,258 | taxable income 100,000 or more, so the Tax Computation Worksheet, Section B: "At least $100,000 but not over $206,700 ... × 22% (0.22) ... $ 10,172.00". 206,500 x 0.22 = 45,430.00; - 10,172.00 = 35,258.00 |
| 19 child tax credit (Schedule 8812) | 4,400 | two qualifying children under 17: 2 x 2,200 (i1040s8: "The maximum amount of CTC for each qualifying child increased to $2,200"); phase-out starts at "Married filing jointly -$400,000", MAGI 238,000 is below; tax 35,258 is above 4,400, so the full credit is used |
| 22 | 30,858 | 35,258 - 4,400 |
| 23 other taxes | 0 | see below |
| 24 total tax | 30,858 | |

Checks behind line 23 and the deduction choice:
- Earned income credit: 0. i1040gi: "2 children ... is the amount on Form 1040 ... line 11b, less than" the two-child limit; the three-child limit is "$61,555 ($68,675 if married filing jointly)", and AGI 238,000 is far above either.
- Additional Medicare tax (Form 8959): 0. Medicare wages 235,000, below the 250,000 joint threshold (i1040gi: "$250,000 if married filing jointly").
- Net investment income tax (Form 8960): 0. MAGI 238,000, below 250,000.
- AMT (Form 6251, 2025): line 1b = line 11b - line 1a = 238,000 - 31,500 = 206,500; line 2a "If filing Schedule A ... otherwise, enter the amount from Form 1040 ... line 12e" = 31,500; line 4 = 238,000. Exemption (i6251 What's New) "$137,000 if married filing jointly", phase-out from "$1,252,700": line 5 = 137,000; line 6 = 101,000; line 7 = 101,000 x 26% = 26,260 (26% applies to "the first $239,100"). Regular tax 35,258 is higher, so AMT 0.
- Itemizing does not pay: the only itemized item is state and local taxes. Schedule A line 5a would be NY 13,031 + Yonkers 700 + NJ 136 (below) + NY disability and family leave 771.46 = 14,638; below 31,500 even before any cap. Standard deduction, so no state amount feeds back into the federal return and no second pass is needed.

## Payroll (engine parameters, not a form)

| | Person A | Person B |
|---|---|---|
| Social Security 6.2% | 8,680.00 | 5,890.00 |
| Medicare 1.45% | 2,030.00 | 1,377.50 |
| NY disability | 31.20 | 31.20 |
| NY paid family leave 0.388%, max 354.53 | 354.53 (543.20 capped) | 354.53 (368.60 capped) |

Total 18,748.96 (18,749 rounded once; 18,750 if each item is rounded first).

## New York IT-203 (status 2, both columns)

| Line | Federal column | New York column | Working |
|---|---|---|---|
| 1 wages | 235,000 | 235,000 | both people work only in New York State |
| 2 interest | 3,000 | 0 | IT-203-I line 2 NY column: "Enter that part of the federal amount that you received as a nonresident from a business, trade, profession, or occupation carried on in New York State"; bank interest is not |
| 17, 19, 31 | 238,000 | 235,000 | no New York additions or subtractions |
| 32 | 238,000 | | |
| 33 standard deduction | 16,050 | | IT-203-I table: "Married filing joint return ... 16,050". IT-196 itemized: the only item is state and local income tax on line 5, which IT-196-I line 41 subtracts again ("A. State and local income taxes ... from Form IT-196, line 5"), so line 49 = 0. Larger is the standard deduction |
| 34 | 221,950 | | 238,000 - 16,050 |
| 35 dependent exemption | 2,000 | | IT-203-I: "The value of each New York State dependent exemption is $1,000" x 2 |
| 36, 37 taxable income | 219,950 | | |
| 38 tax | 13,197 | | see worksheet below |
| 39 household credit | 0 | | table 2, joint: "32,000 ... No credit is allowed" (federal AGI 238,000) |
| 40 | 13,197 | | |
| 41 child care credit | 0 | | no care expenses |
| 42 | 13,197 | | |
| 43 earned income credit | 0 | | no federal credit possible (above) |
| 44 base tax | 13,197 | | |
| 45 income percentage | 0.9874 | | IT-203-I: "divide the amount from line 31 in the New York State amount column by the amount from line 31 in the Federal amount column ... Round the result to the fourth decimal place". 235,000 / 238,000 = 0.98739..., 0.9874 |
| 46 allocated tax | 13,031 | | 13,197 x 0.9874 = 13,030.7178 |
| 47 to 50 | 13,031 | | no nonrefundable credits, no other taxes |
| 53 Yonkers nonresident earnings tax | 700 | | Y-203 below. IT-203-I line 53: "complete Form Y-203 ... Enter the amount of tax on line 53" |
| 55 | 700 | | |

Line 38. IT-203-I: "Is line 32 (your New York adjusted gross income) $107,650 or less? ... If No, see Tax computation". Joint, line 32 238,000 and line 37 219,950: "Tax computation worksheet 2. If your New York adjusted gross income (line 32) is more than $161,550, but not more than $25,000,000, and your taxable income (line 37) is more than $161,550 but not more than $323,200".
1. 238,000
2. 219,950
3. Rate schedule, joint: "161,550 323,200 8,553 plus 6%" of the excess over 161,550: 8,553 + 0.06 x 58,400 = 12,057.00
4. "Recapture Base amount ... 333"
5. "Incremental Benefit amount ... 807"
6. 238,000 - 161,550 = 76,450
7. lesser of line 6 or 50,000: 50,000
8. 50,000 / 50,000 = 1.0000
9. 807 x 1.0000 = 807
10. 12,057 + 333 + 807 = 13,197. Line 38 = 13,197 (equal to 6% of 219,950, the full recapture).

The Empire State child credit is not on IT-203 (IT-213-I: "available to full year residents").

## Yonkers Form Y-203 (person A only)

Person B has no Yonkers wages and files no Y-203 (Y-203-I "Who must file": "a nonresident of Yonkers who earns wages ... there").

| Line | Amount | Working |
|---|---|---|
| 1 gross wages | 140,000 | Y-203-I: wages "as defined under section 3401(a)"; whole job in Yonkers, no Schedule A allocation; no 414(h) or New York City section 125 add-back |
| 2 self-employment | 0 | |
| 3, 3b | 140,000 | no START-UP NY wages |
| 4 exclusion | 0 | Y-203 Exclusion table footnote: "If the total of wages and net earnings (amount from line 3b) exceeds $30,000 for the year, there is no exclusion amount" |
| 5 | 140,000 | |
| 6 tax | 700 | "multiply line 5 by 0.5% [0.005]": 140,000 x 0.005 |

Limitation (Y-203-I "Limitation on tax"): "As a Yonkers nonresident, you do not have to pay a higher tax than you would if you were a Yonkers resident. Use the instructions for Form IT-201 to figure your tax liability as a Yonkers resident." The couple as Yonkers residents, IT-201:
- Line 19/33 federal AGI 238,000, no New York changes. Line 34 standard 16,050, line 36 dependents 2,000, line 38 taxable 219,950.
- Line 39: IT-201-I "Tax computation worksheet 2" has the same thresholds and constants ("Recapture Base amount ... 333", "Incremental Benefit amount ... 807"): 13,197.
- Line 40 household credit 0 (table 2, same limit). Line 41 resident credit 0: as New York residents, both people's wages are New York wages and nothing is taxed by New Jersey, so there is no IT-112-R credit. (The draft's simplification of setting line 41 to 0 [OPEN 10] therefore gives the same value here.)
- Line 46 = 13,197.
- IT-201-I Yonkers worksheet: "a Amount from line 46" 13,197; "b Amount from Form IT-213 ... line 9": IT-213-I "$330 per qualifying child at least four years old but less than 17 years old ... reduced by $16.50 for every $1,000 your federal adjusted gross income exceeds the income threshold ... married filing joint return - $110,000": 660 - 16.50 x 128 = 660 - 2,112, below 0, so 0. d (IT-216) 0, e (IT-215) 0, others 0. m = 13,197. "n Yonkers resident tax rate (16.75%) ... 0.1675". o = 13,197 x 0.1675 = 2,210.4975, 2,210.
- 2,210 is above 700, so the limit does not apply. Line 6 stays 700. Yonkers tax = 700.

## New Jersey NJ-1040 (joint) with two Schedules NJ-COJ

| Line | Amount | Working |
|---|---|---|
| 15 wages | 235,000 | |
| 16a interest | 3,000 | |
| 27, 29 gross income | 238,000 | |
| 6 regular exemptions | 2,000 | "a $1,000 exemption for yourself and your spouse" |
| 10 dependent children | 3,000 | "a $1,500 exemption for each child who qualifies as your dependent for federal tax purposes" x 2 |
| 13, 30, 38 | 5,000 | |
| 39 taxable income | 233,000 | 238,000 - 5,000 |
| 40a, 41 property tax, deduction | 0 | no property tax or rent paid, so the eligibility requirement "Your main home ... was subject to property taxes that were paid either as actual property taxes or through rent" is not met; only column B of each Schedule NJ-COJ is completed ("If you are claiming a credit for taxes paid to another jurisdiction but you are not eligible for a Property Tax Deduction or Credit, only complete column B of Schedule NJ-COJ") |
| 42 | 233,000 | |
| 43 tax | 10,800 | Rate Schedule Table B (joint), "$ 150,000 $ 500,000 ... .0637 ... – $ 4,042.50": 233,000 x 0.0637 = 14,842.10; - 4,042.50 = 10,799.60 |

How many schedules, and what goes on each. New York State taxes 235,000 of the couple's wages (IT-203 New York column); Yonkers taxes 140,000 (Y-203 line 5). The two jurisdictions tax different amounts, so NJ-1040-I p.32: "if the jurisdictions tax different amounts of income, complete a separate Schedule NJ-COJ for each amount. On the first schedule, include the income amount taxed by both jurisdictions. On the second schedule, include only the difference in the two amounts." Yonkers counts as a jurisdiction (GIT-3W p.4: "a political subdivision (e.g., county or municipality) of any state other than New Jersey"). Each schedule's box 9a carries only the tax on its own line 1 amount: GIT-3W p.7 "To prorate the tax paid to the other jurisdiction, divide the amount of income on line 1 by the total amount of income taxed by that jurisdiction. Apply the resulting percentage to the total tax paid to the other jurisdiction", and "If the same income was taxed by both a state and a jurisdiction within that state, the actual tax paid is the total tax paid to the state plus the tax paid to the jurisdiction on that income". GIT-3W Example 9 is the same shape with the city taxing more than the state; here the state taxes more, so the second schedule is for New York State alone.

So the two schedules are "New York State and Yonkers" (person A's 140,000) and "New York State" (person B's 95,000), not one for New York State and one for Yonkers: a separate Yonkers-only schedule would report person A's wages twice (GIT-3W p.5: "You can report income only once on the Schedule NJ-COJ").

New York State tax actually paid = IT-203 line 50 = 13,031 on 235,000.
- On 140,000: 13,031 x 140,000 / 235,000 = 7,763.15, 7,763.
- On 95,000: 13,031 x 95,000 / 235,000 = 5,267.85, 5,268.

Income limit for line 1 (NJ-1040-I p.32 criteria): each item is taxed by both New Jersey and the other jurisdiction, "properly taxed", and "The amount of each item of income taxed by the other jurisdiction cannot be more than the amount of that item of income taxed by New Jersey". New Jersey taxes 140,000 of A's wages and 95,000 of B's; the other jurisdictions tax the same amounts; interest is excluded ("Interest ... unless ... derived from a business ..."). Line 1 total 235,000 is below line 2, 238,000.

**Schedule NJ-COJ 1: "New York State and Yonkers", code 99** (column B only)

| Line | Amount | Working |
|---|---|---|
| 1 | 140,000 | person A's wages, taxed by New York State, Yonkers and New Jersey |
| 2 | 238,000 | NJ-1040 line 29 |
| 3 | 58.82353% | 140,000 / 238,000 = 0.588235294...; "Carry your results to seven decimal places, rounding up if the seventh place is 5 or more": 0.5882353 |
| 4, 6 | 233,000 | line 39, no property tax deduction |
| 7 | 10,800 | equals NJ-1040 line 43, as the instructions require when only column B is completed |
| 8 proportional limit | 6,353 | 10,800 x 0.5882353 = 6,352.94 |
| 9a tax paid | 8,463 | New York State 7,763 + Yonkers 700 (the Yonkers tax is on exactly this 140,000, so it is not prorated) |
| 9 credit | 6,353 | "the lesser of line 8 or the amount in box 9a" |

**Schedule NJ-COJ 2: "New York State", code 32** (column B only)

| Line | Amount | Working |
|---|---|---|
| 1 | 95,000 | the difference: 235,000 taxed by New York State - 140,000 already on schedule 1 |
| 2 | 238,000 | |
| 3 | 39.91597% | 95,000 / 238,000 = 0.399159663..., 0.3991597 |
| 4, 6 | 233,000 | |
| 7 | 10,800 | |
| 8 proportional limit | 4,311 | 10,800 x 0.3991597 = 4,310.92 |
| 9a tax paid | 5,268 | New York State tax on 95,000 |
| 9 credit | 4,311 | lesser of 4,311 and 5,268 |

| NJ-1040 line | Amount | Working |
|---|---|---|
| 44 credit | 10,664 | "If you complete more than one Schedule NJ-COJ, add the credits from each schedule and enter the total. The credit on line 44 cannot be more than your tax on line 43": 6,353 + 4,311 = 10,664, below 10,800. Jurisdiction code 99 ("If you are claiming a credit for more than one jurisdiction, use the code for 'Multiple Jurisdictions'") |
| 45 balance | 136 | 10,800 - 10,664 |
| 56 property tax credit | 0 | not eligible (above) |
| 65 NJ child tax credit | 0 | "a credit for each dependent who is age 5 or younger"; the children are 6 and 9 (and taxable income is above "$80,000 or less") |
| NJ earned income credit | 0 | no federal earned income credit |
| NJ total tax | 136 | |

Both schedules were limited by line 8 (the New Jersey rate is lower than New York's on this income), so the Yonkers tax did not change the New Jersey credit here: schedule 1's box 9a was already above its limit before the 700 was added (7,763 > 6,353).

## Totals, hand-worked

| Item | Amount |
|---|---|
| Federal total tax | 30,858 |
| Payroll | 18,748.96 |
| New York State (IT-203 line 46) | 13,031 |
| Yonkers (Y-203 line 6, IT-203 line 53) | 700 |
| New Jersey | 136 |
| Total | 63,473.96 (63,474) |

# Part 3 (hand-worked before Part 2's comparison): person A's salary 28,000, Y-203 only

Same household, person A's salary 28,000 (inside the exclusion bands). Federal AGI = 28,000 + 95,000 + 3,000 = 126,000.

**Y-203 (person A)**

| Line | Amount | Working |
|---|---|---|
| 1, 3, 3b | 28,000 | |
| 4 exclusion | 1,000 | Exclusion table, 12 months: "over $20,000 but not over $30,000 ... 12 ... $1,000" |
| 5 | 27,000 | "subtract line 4 from line 3b" |
| 6 | 135 | 27,000 x 0.005 |

Limitation, the couple as Yonkers residents on IT-201:
- Federal AGI 126,000; line 34 standard 16,050; dependents 2,000; line 38 taxable 107,950.
- Line 39: NYAGI over 107,650 and taxable income not over 161,550, so "Tax computation worksheet 1" (joint): line 3 = 107,950 x 0.055 = 5,937.25 (line 1 below 157,650, so continue); line 4 rate schedule "27,900 161,550 1,202 plus 5.5%": 1,202 + 0.055 x 80,050 = 5,604.75; line 5 = 332.50; line 6 = 126,000 - 107,650 = 18,350; line 7 = 18,350 / 50,000 = 0.3670; line 8 = 332.50 x 0.3670 = 122.03; line 9 = 5,726.78. Line 39 = 5,727.
- Line 40 household credit 0 (AGI above 32,000). Line 41 0 (no New Jersey wages as residents). Line 46 = 5,727.
- Yonkers worksheet line b, IT-213: IT-213-I line 6 "Round down the amount from Form IT-201, line 19 to the nearest $1,000": 126,000; reduction 16.50 x (126,000 - 110,000) / 1,000 = 264; credit 660 - 264 = 396. Lines d, e 0. m = 5,727 - 396 = 5,331. o = 5,331 x 0.1675 = 892.94, 893.
- 893 is above 135: the limit does not apply. Yonkers tax = 135.

# Part 2: comparison with the calculation

Written after Parts 1 and 3 were final. Engine: `require('./src/engine.js').computeTaxes(input)` on branch `new-york-residents` at commit 197fc67, input

```js
{ year: 2025, filingStatus: 'joint', home: 'NJ',
  spouses: [{ workState: 'NY', workInYonkers: true, salary: 140000 }, { workState: 'NY', salary: 95000 }],
  dependents: [{ age: 6 }, { age: 9 }], interest: 3000 }
```

(salary 28,000 for Part 3). Python reference: `tests/reference/ref.py` `compute(inp)` on the same input; it matches the engine on all 107 output keys in both households, with no warnings from either.

**Result: 0 difference on all 84 lines compared (71 in Part 1, 13 in Part 3).** The `detail` rows come from `detail.yonkers` and `detail.nj.propertyAndCoj.columnB.schedules`.

## Part 1 household

| Line | Engine key | Hand | Engine | Difference |
|---|---|---|---|---|
| 1040 line 1z wages | `fed_wages` | 235000 | 235000 | 0 |
| 1040 line 11 AGI | `fed_agi` | 238000 | 238000 | 0 |
| 1040 line 12e standard deduction | `fed_std_deduction` | 31500 | 31500 | 0 |
| Schedule A 5a (not used) | `fed_salt_deduction` | 14638 | 14638 | 0 |
| itemizes | `fed_itemizes` | no | no | 0 |
| 1040 line 15 taxable income | `fed_taxable_income` | 206500 | 206500 | 0 |
| 1040 line 16 tax | `fed_regular_tax` | 35258 | 35258 | 0 |
| Form 6251 AMT | `fed_amt` | 0 | 0 | 0 |
| Schedule 8812 CTC | `fed_ctc_nonrefundable` | 4400 | 4400 | 0 |
| additional CTC | `fed_actc` | 0 | 0 | 0 |
| EIC | `fed_eitc` | 0 | 0 | 0 |
| Form 8960 | `fed_niit` | 0 | 0 | 0 |
| Form 8959 | `fed_addl_medicare` | 0 | 0 | 0 |
| 1040 line 24 total tax | `fed_total_tax` | 30858 | 30858 | 0 |
| A Social Security | `ss_a` | 8680 | 8680 | 0 |
| A Medicare | `medicare_a` | 2030 | 2030 | 0 |
| A NY disability | `ny_sdi_a` | 31 | 31 | 0 |
| A NY family leave | `ny_pfl_a` | 355 | 355 | 0 |
| B Social Security | `ss_b` | 5890 | 5890 | 0 |
| B Medicare | `medicare_b` | 1378 | 1378 | 0 |
| B NY disability | `ny_sdi_b` | 31 | 31 | 0 |
| B NY family leave | `ny_pfl_b` | 355 | 355 | 0 |
| payroll total (items rounded first, as `research/23`) | `payroll_total` | 18750 | 18750 | 0 |
| IT-203 line 32 | `ny_federal_agi` | 238000 | 238000 | 0 |
| IT-203 line 31 NY column | `ny_source_income` | 235000 | 235000 | 0 |
| IT-203 line 33 | `ny_deduction` | 16050 | 16050 | 0 |
| IT-203 line 35 | `ny_exemptions` | 2000 | 2000 | 0 |
| IT-203 line 37 | `ny_taxable_income` | 219950 | 219950 | 0 |
| IT-203 line 38 | `ny_tax_before_credits` | 13197 | 13197 | 0 |
| IT-203 line 39 | `ny_household_credit` | 0 | 0 | 0 |
| IT-203 lines 41, 43 | `ny_credits` | 0 | 0 | 0 |
| IT-203 line 44 | `ny_base_tax` | 13197 | 13197 | 0 |
| IT-203 line 45 | `ny_income_pct` | 0.9874 | 0.9874 | 0 |
| IT-203 line 46 | `ny_tax` | 13031 | 13031 | 0 |
| Y-203 line 1 (A) | `yonkers_wages_a` | 140000 | 140000 | 0 |
| Y-203 line 4 (A) | detail | 0 | 0 | 0 |
| Y-203 line 5 (A) | detail | 140000 | 140000 | 0 |
| Y-203 line 6 (A) | detail | 700 | 700 | 0 |
| Yonkers-resident IT-201 line 39 | detail | 13197 | 13197 | 0 |
| Yonkers-resident IT-201 line 41 | detail | 0 | 0 | 0 |
| Yonkers-resident IT-201 line 46 | detail | 13197 | 13197 | 0 |
| Yonkers-resident IT-213 (worksheet b) | detail | 0 | 0 | 0 |
| Yonkers limit (worksheet line o) | detail | 2210 | 2210 | 0 |
| IT-203 line 53 | `yonkers_earnings_tax` | 700 | 700 | 0 |
| Yonkers total | `yonkers_tax` | 700 | 700 | 0 |
| NJ-1040 line 15, A | `nj_wages_a` | 140000 | 140000 | 0 |
| NJ-1040 line 15, B | `nj_wages_b` | 95000 | 95000 | 0 |
| NJ-1040 line 29 | `nj_gross_income` | 238000 | 238000 | 0 |
| NJ-1040 line 30 | `nj_exemptions` | 5000 | 5000 | 0 |
| NJ-1040 lines 39, 42 | `nj_taxable_income` | 233000 | 233000 | 0 |
| NJ-1040 line 41 | `nj_property_deduction` | 0 | 0 | 0 |
| NJ-1040 line 43 | `nj_tax_before_credits` | 10800 | 10800 | 0 |
| NJ-COJ 1 line 1 | detail | 140000 | 140000 | 0 |
| NJ-COJ 1 line 3 | detail | 0.5882353 | 0.5882353 | 0 |
| NJ-COJ 1 line 7 | detail | 10800 | 10800 | 0 |
| NJ-COJ 1 line 8 | detail | 6353 | 6353 | 0 |
| NJ-COJ 1 box 9a | detail | 8463 | 8463 | 0 |
| NJ-COJ 1 line 9 | detail | 6353 | 6353 | 0 |
| NJ-COJ 2 line 1 | detail | 95000 | 95000 | 0 |
| NJ-COJ 2 line 3 | detail | 0.3991597 | 0.3991597 | 0 |
| NJ-COJ 2 line 7 | detail | 10800 | 10800 | 0 |
| NJ-COJ 2 line 8 | detail | 4311 | 4311 | 0 |
| NJ-COJ 2 box 9a | detail | 5268 | 5268 | 0 |
| NJ-COJ 2 line 9 | detail | 4311 | 4311 | 0 |
| NJ-COJ line 1, both schedules | `nj_income_taxed_by_ny` | 235000 | 235000 | 0 |
| NJ-1040 line 44 | `nj_coj_credit` | 10664 | 10664 | 0 |
| NJ-1040 line 56 | `nj_property_credit` | 0 | 0 | 0 |
| NJ child tax credit | `nj_ctc` | 0 | 0 | 0 |
| NJ earned income credit | `nj_eitc` | 0 | 0 | 0 |
| NJ total tax | `nj_total_tax` | 136 | 136 | 0 |
| total tax | `total_tax` | 63475 | 63475 | 0 |

Not compared: the withholding and balance keys (withholding was left blank, so the engine assumes withholding equal to each tax and every balance is 0, by `docs/spec.md` section 10), and display keys with no form line (`gross_income`, `investment_income`, `effective_rate`, `take_home`, `donation_savings`, the HSA and FSA keys, and the New York City and New Jersey nonresident keys, all 0 or null at this home).

The one place where the hand total depends on a convention: payroll is not a form line. Summed in raw cents it is 18,748.96 (total tax 63,473.96, 63,474); the engine, like `research/23`, rounds each payroll item to whole dollars and adds them (`docs/spec.md` section 11: payroll keys are whole dollars and `payroll_total` = "sum of all of these"), giving 18,750 and 63,475. No official form decides this; it is a display rule, not a difference in any tax.

## Part 3 (salary 28,000)

| Line | Engine key | Hand | Engine | Difference |
|---|---|---|---|---|
| Y-203 lines 1, 3 | `yonkers_wages_a` | 28000 | 28000 | 0 |
| Y-203 line 3b | detail | 28000 | 28000 | 0 |
| Y-203 line 4 | detail | 1000 | 1000 | 0 |
| Y-203 line 5 | detail | 27000 | 27000 | 0 |
| Y-203 line 6 | detail | 135 | 135 | 0 |
| Yonkers-resident federal AGI (IT-201 line 33) | detail | 126000 | 126000 | 0 |
| Yonkers-resident IT-201 line 39 | detail | 5727 | 5727 | 0 |
| Yonkers-resident IT-201 line 46 | detail | 5727 | 5727 | 0 |
| Yonkers-resident IT-213 (worksheet b) | detail | 396 | 396 | 0 |
| Yonkers limit (line o) | detail | 893 | 893 | 0 |
| limit applied | detail | no | no | 0 |
| IT-203 line 53 | `yonkers_earnings_tax` | 135 | 135 | 0 |
| Yonkers total | `yonkers_tax` | 135 | 135 | 0 |

## Observations

1. The two-schedule split is the official one. NJ-1040-I p.32 ("On the first schedule, include the income amount taxed by both jurisdictions. On the second schedule, include only the difference in the two amounts") gives "New York State and Yonkers" on 140,000 and "New York State" on 95,000. The engine builds exactly these (the New York residents draft (since folded into `docs/spec.md`) section 9A, Schedules 1 and 2), with each box 9a prorated once by GIT-3W p.7's rule.
2. Neither open question of the draft changes this household. `[OPEN 10]` (resident credit set to 0 in the Yonkers limit): a Yonkers-resident couple here has no New Jersey income, so the resident credit really is 0. `[OPEN 11]` (Yonkers-taxed income measured before the Y-203 exclusion): the exclusion is 0 at 140,000.
3. Part 3 does reach `[OPEN 11]` on the New Jersey side, outside the Y-203-only scope asked for. The engine puts 28,000 on schedule 1 (before the 1,000 exclusion); measured after the exclusion it would be 27,000 on schedule 1 and 96,000 on schedule 2. Both schedules are limited by line 8 either way (3,910 x 28,000 / 126,000 = 869 and 3,910 x 95,000 / 126,000 = 2,948, against 3,910 x 27,000 / 126,000 = 838 and 3,910 x 96,000 / 126,000 = 2,979), so the total credit is 3,817 under both readings. The reading can still move the credit by a dollar of rounding, or more where box 9a is the smaller amount; it stays open.
