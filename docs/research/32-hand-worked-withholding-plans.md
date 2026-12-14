# 32. Hand-worked withholding plans and the official text behind the helper's open checks

Prepared 2026-12-13 for the withholding helper draft (since folded into `docs/spec.md` section 16) (the withholding helper rules). Two parts:

1. Official text that settles the draft's open checks (CHECK 2, 3, 6, 7, 9). Every document was fetched on 2026-12-13 into a fresh folder and read from its text (pypdf, plain extraction mode); fill-in field formats were read from the PDF form fields.
2. Thirteen households worked by hand under the final rules of the draft (sections 3 to 9 as revised on 2026-12-13), for both builders to use as fixed tests. The year's tax comes from the existing engine; everything after that is arithmetic shown here. These cases were worked before the draft's own section 12 cases were read; section 4 compares the two.

## 1. Official text for the open checks

### Sources fetched

| Id | Document | URL | Edition shown |
|---|---|---|---|
| P1 | Form 2210 (2025) | https://www.irs.gov/pub/irs-pdf/f2210.pdf | "Form 2210 (2025) Created 10/21/25" |
| P2 | Instructions for Form 2210 (2025) | https://www.irs.gov/pub/irs-pdf/i2210.pdf | "2025", proof "17-Feb-2026" |
| P3 | Form 2210 (2026), early release draft | https://www.irs.gov/pub/irs-dft/f2210--dft.pdf | "Caution: DRAFT - NOT FOR FILING" (dash normalized), "Form 2210 (2026) Created 4/16/26" |
| P4 | Form 1040 (2025) | https://www.irs.gov/pub/irs-prior/f1040--2025.pdf | 2025 |
| P5 | Schedule 2 (Form 1040) (2025) | https://www.irs.gov/pub/irs-prior/f1040s2--2025.pdf | 2025 |
| P6 | NJ-2210 (2025) with instructions | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/2210.pdf | 2025 (same as `research/29` J5) |
| P7 | NJ-2210 (2026) with instructions | https://www.nj.gov/treasury/taxation/pdf/current/2210.pdf | "NJ-2210 2026" |
| P8 | NJ-2210NR (2025) | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/2210nr.pdf | "NJ-2210NR 2025" |
| P9 | NJ-2210NR (2026) | https://www.nj.gov/treasury/taxation/pdf/current/2210nr.pdf | "NJ-2210NR 2026" |
| P10 | NJ-1040 (2026) | https://www.nj.gov/treasury/taxation/pdf/current/1040.pdf | "2026 NJ-1040" |
| P11 | IT-2105.9 (2025) | https://www.tax.ny.gov/pdf/2025/inc/it2105_9_2025_fill_in.pdf | 2025 |
| P12 | IT-2105.9-I (2025) | https://www.tax.ny.gov/pdf/2025/inc/it2105_9i_2025.pdf | 2025 (`research/29` N12) |
| P13 | Form 1040-ES (2025) | https://www.irs.gov/pub/irs-prior/f1040es--2025.pdf | 2025 |
| P14 | Form 1040-ES (2026) | https://www.irs.gov/pub/irs-pdf/f1040es.pdf | 2026 (`research/29` W14) |
| P15 | IT-2105 (2025) and IT-2105-I (2025) | https://www.tax.ny.gov/pdf/2025/inc/it2105_2025_fill_in.pdf, https://www.tax.ny.gov/pdf/2025/inc/it2105i_2025.pdf | "IT-2105-I (2025)" |
| P16 | IT-2105 (2026) and IT-2105-I (2026) | https://www.tax.ny.gov/pdf/2026/inc/it2105_2026_fill_in.pdf, https://www.tax.ny.gov/pdf/2026/inc/it2105i_2026.pdf | "IT-2105-I (2026)" (`research/29` N13) |
| P17 | NJ-1040-ES (2026), archived | http://web.archive.org/web/20260411000809/https://www.nj.gov/treasury/taxation/pdf/current/1040es.pdf | 2026 (`research/29` J6) |
| P18 | Form W-4 (2026) | https://www.irs.gov/pub/irs-pdf/fw4.pdf | "Form W-4 (2026) Created 12/8/25" (`research/29` W1) |
| P19 | Form IT-2104 (2026), fill-in | https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf | `research/29` N1 |
| P20 | Form NJ-W4 (1-21) | https://www.nj.gov/treasury/taxation/pdf/current/njw4.pdf | `research/29` J1 |

Not published on 2026-12-13 (HTTP 404): https://www.irs.gov/pub/irs-prior/f2210--2026.pdf, https://www.irs.gov/pub/irs-prior/i2210--2026.pdf, https://www.tax.ny.gov/pdf/2026/inc/it2105_9i_2026.pdf, https://www.tax.ny.gov/pdf/2026/inc/it2105_9_2026_fill_in.pdf. The New York "current forms" copies (https://www.tax.ny.gov/pdf/current_forms/it/it2105_9i.pdf and `it2105_9_fill_in.pdf`) are byte-identical to the 2025 editions (P11, P12). The IRS draft instructions at https://www.irs.gov/pub/irs-dft/i2210--dft.pdf are still the 2025 instructions ("2025 Instructions for Form 2210", "90% of your 2025 tax"). New since `research/31` section 5 item 1: the 2026 NJ-2210 and NJ-2210NR are now posted (P7, P9) at the `current` path; the `tgi-ee/2026/2210.pdf` path still returns 404.

### CHECK 2: what "tax" and "paid" mean in each penalty test

Federal (P1 page 1, Part I):

- "1 Enter your 2025 tax after credits from Form 1040, 1040-SR, or 1040-NR, line 22."
- "2 Other taxes, including self-employment tax and, if applicable, Additional Medicare Tax and/or Net Investment Income Tax (see instructions)"
- "3 Other payments and refundable credits (see instructions)"
- "4 Current year tax. Combine lines 1, 2, and 3. If less than $1,000, stop; you don't owe a penalty."
- "5 Multiply line 4 by 90% (0.90)"
- "6 Withholding taxes. Don't include estimated tax payments. See instructions"
- "7 Subtract line 6 from line 4. If less than $1,000, stop; you don't owe a penalty."
- "9 Required annual payment. Enter the smaller of line 5 or line 8"

P2 page 2, Line 2: "Enter the total of the following amounts" ... "Schedule 2 (Form 1040): Line 4, ... Line 11, Line 12, ...". P5 page 1: "11 Additional Medicare Tax. Attach Form 8959", "12 Net investment income tax. Attach Form 8960". P2 page 3, Line 3: "Include refundable credits and the refundable portions of other credits you took on your current year tax return here. Those may include, for example: • Earned income credit; • Additional child tax credit; ...". P2 page 3, Line 6: "Include the taxes withheld shown on the following lines. • Form 1040 or 1040-SR, line 25d." P4 page 2: "22 Subtract line 21 from line 18", "c Other forms (see instructions) ... 25c", "d Add lines 25a through 25c ... 25d" (Additional Medicare Tax withheld, Form 8959, is reported on line 25c).

2026: P3 (draft, Created 4/16/26) Part I has the same lines 1, 2, 4 to 9 with the same "$1,000" and "90% (0.90)"; line 3 is renamed "Refundable credits and other adjustments (see instructions)". The final 2026 form and instructions are not published.

Result: Form 2210 line 4 = Form 1040 line 22 (regular tax plus AMT minus nonrefundable credits) + Additional Medicare Tax + net investment income tax - earned income credit - additional child tax credit. That is exactly `fed_total_tax` (`docs/spec.md` section 6: "regular tax + AMT - nonrefundable credits (floored at 0) + NIIT + Additional Medicare - ACTC - EIC"); the engine has no other refundable credit. Line 6 includes the Additional Medicare Tax withheld (line 25c), so "paid" = federal income tax withheld + `fed_addl_medicare_withheld`. The 90% applies to the tax after refundable credits.

New Jersey resident (P6 page 1, Part I): "1. 2025 Tax (line 50, Form NJ-1040)", "2. Enter the total of lines 55, 56, 58, 59, 60, 61, 62, 63, 64, and 65, Form NJ-1040", "3. Subtract line 2 from line 1 (If less than $400, do not complete the rest of this form)", "4a. Multiply the amount on line 1 by .80 (80%)". P6 page 3, Line 6: "tax withheld includes the amount of New Jersey Tax Withheld (line 55, Form NJ-1040), Property Tax Credit (line 56, Form NJ-1040), New Jersey Earned Income Tax Credit (line 58, Form NJ-1040), Excess NJ UI/WF/SWF Withheld (line 59 ...), ... Child and Dependent Care Credit (line 64, NJ-1040), and New Jersey Child Tax Credit (line 65, NJ-1040)". P7 (2026) has the same lines 1 to 4a ("1. 2026 Tax (line 50, Form NJ-1040)", "If less than $400", ".80 (80%)") and page 3 "equal to at least 80% of your 2026 tax liability (line 50, Form NJ-1040)". P10 page 3: "50. Balance of Tax After Credits", "55. Total NJ Income Tax Withheld", "56. Property Tax Credit", "58. New Jersey Earned Income Tax Credit", "64. Child and Dependent Care Credit", "65. New Jersey Child Tax Credit".

New Jersey nonresident (P8 page 1; P9 the same for 2026): "1. 2025 Tax (line 47, Form NJ-1040NR)", "2. Enter the total of lines 50, 52, 53, 54, 55 and 56, Form NJ-1040NR", "3. Subtract line 2 from line 1 (If less than $400, do not complete the rest of this form)", "4a. Multiply the amount on line 1 by .80 (80%)". The NJ-1040NR has no refundable credit in this calculator's scope (`docs/spec.md` section 9B).

Result: the New Jersey 80% applies to line 50 (NJ-1040NR line 47), the tax BEFORE the refundable credits, and the refundable credits count as paid. In engine keys (`src/engine.js` `njReturn`: `total = L[54] - L[56] - L[58] - L[64] - L[65]`, `L[54] = L[50]`): line 50 = `nj_total_tax` + `nj_property_credit` + `nj_eitc` + `nj_care_credit` + `nj_ctc`; paid = New Jersey withholding + the same four credits. At a NY home those four keys are 0 (`docs/spec.md` section 11), so line 1 = `nj_total_tax`. The excess payroll lines (59 to 61) are outside scope (one employer per person). The draft's earlier reading (80% of `nj_total_tax`) is wrong whenever a refundable credit is above 0; case 13 below shows a 462 versus 378 difference.

New York (P11 page 1): "1 Total tax from your 2025 return before withholding and estimated tax payments", lines 2 to 10 the refundable credits "(from Form IT-201, line 63)" to "line 70a" and "line 71", "12 Current year tax (subtract line 11 from line 1)", "13 Multiply line 12 by 90% (.90)", "14 Income taxes withheld (from Form IT-201, lines 72, 73, and 74 ...)", "15 Subtract line 14 from line 12. If the result is less than $300, do not complete the rest of this form". P12 page 2, Line 1 worksheet: "Total tax from 2025 Form IT-201, line 61; Form IT-203, line 58" less sales or use tax and voluntary contributions. P12 page 2, Line 15: "e) Add lines a through d", "f) Multiply line e by $300", "If line 15 is less than line f, stop; do not complete the rest of this form. If line 15 is more than line f, continue with line 16."

Result: IT-2105.9 line 12 is the combined New York State, New York City and Yonkers tax after the refundable credits, which is `ny_tax` + `nyc_tax` + `yonkers_tax` (`docs/spec.md` section 13 home invariant 15). The 90% applies to that amount. Line 15 equal to line f is not covered by either sentence; the helper treats only "less than" as safe, which can only make the shown figure larger.

### CHECK 3: last estimated payment due dates

| Tax, year | Official text | Date used |
|---|---|---|
| Federal 2025 | P13 page 3: "4th payment ................. Jan. 15, 2026*"; "If any payment date falls on a Saturday, Sunday, or legal holiday, use the next business day." | 2026-01-15 (a Thursday, no shift) |
| Federal 2026 | P14 page 5: "4th payment ................. Jan. 15, 2027*" | 2027-01-15 (a Friday, no shift) |
| New York 2025 (state, city, Yonkers) | P15: IT-2105-I (2025) page 1 "pay it in four equal installments on April 15, June 16, September 15, 2025, and January 15, 2026"; IT-2105 (2025) page 1 "Calendar-year filer due dates: April 15, 2025; June 16, 2025; September 15, 2025; and January 15, 2026" | 2026-01-15 |
| New York 2026 | P16: IT-2105-I (2026) page 1 "April 15, June 15, September 15, 2026, and January 15, 2027"; IT-2105 (2026) page 1 the same dates | 2027-01-15 |
| New Jersey 2025 | P6 page 1 "Payment Due Dates ... (D) Jan 15, 2026" | 2026-01-15 |
| New Jersey 2026 | P17 voucher 4 "JANUARY 15, 2027"; P7 page 1 "(D) Jan 15, 2027" | 2027-01-15 |

The printed dates already carry the weekend shifts (June 16, 2025 is the shifted Sunday June 15). None of the four January dates falls on a weekend or holiday. Page notes worth adding (not a computation): P13 page 3 "You don't have to make the payment due January 15, 2026, if you file your 2025 tax return by February 2, 2026, and pay the entire balance due with your return" (P14 page 5: "by February 1, 2027"); P15 IT-2105-I (2025) page 1 "If you file your 2025 New York State income tax return on or before January 31, 2026, and pay the full balance of tax due, you do not have to make any payment which would otherwise be due on January 15, 2026."

### CHECK 6: years with 27 biweekly or 53 weekly paydays

No document reconciles Pub 505's "multiplied by the total number of paydays in 2026" with Pub 15-T Worksheet 1A, which divides Step 3 by Table 3's count (`research/31` M6). The rule needs no calendar:

- The person enters the paychecks actually left. Upper bound per frequency: weekly 53, biweekly 27, semimonthly 24, monthly 12. Arithmetic, not a tax figure: a year has 365 or 366 days, so at most 53 paydays seven days apart and 27 fourteen days apart; twice a month and monthly are fixed at 24 and 12. So a person in a 27-payday year can enter 27 before the first paycheck, or 26 after it.
- Step 3 uses Table 3's count N (52, 26, 24, 12). Pub 15-T Worksheet 1A divides the Step 3 amount by N each pay period (`research/29` 1c, W3 page 10), so a Step 3 entry of r x N lowers each remaining paycheck by r whatever the number of paydays in the year. This is the employer's arithmetic; Pub 505's "total number of paydays" multiplier would cut 27/26 too much in a 27-payday year.
- The page says: "Count the paychecks you will actually get. In some years there are 27 every-two-weeks or 53 weekly paydays."

### CHECK 7: cents or whole dollars on the form lines

- W-4 (P18 page 1): "(c) Extra withholding. Enter any additional tax you want withheld each pay period . . 4(c) $"; "Enter the total here . . 3 $". No instruction about cents; the fill-in fields carry no number format.
- IT-2104 (P19 page 1): "Use lines 3, 4, and 5 to have additional withholding per pay period under special agreement with your employer." The fill-in fields `line 3`, `line 4`, `line 5` are formatted `AFNumber_Format(2, 1, 0, 0, "", false)`, two decimals.
- NJ-W4 (P20 page 1): "5. Additional amount you want deducted from each pay ... $". Its fill-in field (`5_2`, at the line 5 position) is formatted `AFNumber_Format(2, 0, 0, 0, "", true)`, two decimals.
- Pub 15-T: "You may also round the tax for the pay period to the nearest dollar" (`research/29` 1c, W3 page 9).

Result: every line accepts cents, and none requires them, so a whole-dollar entry is valid on all of them. Whole dollars are kept: the extra is rounded up (so "owe nothing" holds) and a Step 3 entry rounded down (so a decrease never leaves an amount owed). A whole-dollar extra also survives an employer who rounds each paycheck's withholding to the dollar: round(t + e) = round(t) + e for whole e.

### CHECK 9: extra larger than the paycheck

Nothing found again (searched P18, Pub 15 (2026), Pub 15-T (2026), Pub 505 (2026), NYS-50 and NJ-WT for "not enough", "insufficient", "exceed", "more than the wages": `research/31` section 5 item 9 and this fetch). No rule sets an order between federal and state withholding when pay runs out. The helper keeps the full amounts (owner target O2) and warns: the owner's half-of-pay warning (D2), and a second warning, replacing it, when the extra plus what each paycheck already withholds for the five income taxes is more than the gross pay per paycheck, since an employer cannot withhold more than it pays.

## 2. How the cases are worked

Each case lists the input, the year's tax from the engine (one `node -e` call on the household without paystubs; `values` do not depend on the paystub, draft invariant 2), then the helper by the draft's section 7 and 8 steps. Notation: P = projected withholding in cents = sum of (withheld so far + withheld per paycheck x paychecks left n); projected = floor((P + 50) / 100); remaining = T - projected; m = n - paychecks before the change; N = Table 3 count. Split (two eligible people): weights w = cents per paycheck x n (or a = share x 10,000 and 10,000 - a), the smaller weight gets floor((2 x D x w_small + W) / (2 x W)). Increase e = ceil(share / m). Step 3 uncapped when x x 100 <= W_pc x m: floor(x x N / m), else floor(W_pc x N / 100); applied = floor(step3 x m / N). Over per paycheck = floor(x / m). Penalty figure = min(max(0, ceil(T_p x pct / 100) - paid), max(0, T_p - paid - floor + 1)), 0 when T_p <= 0.

Engine call used for every case (input shown per case, `values` keys listed):

```
node -e "const r=require('./src/engine.js').computeTaxes(INPUT); console.log(r.values)"
```

Expected output tables: one row per tax plan with `status`, `reason`, `tax`, `projected_withheld`, `remaining`, `extra_total`, `direct_payment`, `due_date`, `balance_after`; then each person as (`line`, `share`, `checks`, `extra_per_check`, `step3_add`, `over_per_check`). `spouse` is the person's index. Unlisted taxes are `NOT_APPLICABLE` with `tax` 0, `projected_withheld` 0, `remaining` 0, every other number 0, `due_date` null, reason NONE, and each person (NONE, 0, m, 0, 0, 0). Money entries in the inputs are dollars; `paystub` keys as the draft section 3.

## 3. The cases

### Case 1: NJ home, joint, 2025, both work in New York, split by pay

Input: `{year:2025, filingStatus:"joint", home:"NJ", spouses:[{workState:"NY", salary:150000, paystub:{frequency:"biweekly", checksLeft:8, payPerCheck:5769.23, withheldToDate:{fed:15400, ny:6300}, withheldPerCheck:{fed:850, ny:350}}}, {workState:"NY", salary:90000, paystub:{frequency:"semimonthly", checksLeft:8, checksBeforeChange:2, payPerCheck:3750, withheldToDate:{fed:5800, ny:2900}, withheldPerCheck:{fed:360, ny:180}}}]}`.

Engine: `fed_total_tax` 35,734, `fed_addl_medicare_withheld` 0, `ny_tax` 13,437, `nyc_tax` 0, `yonkers_tax` 0, `nj_total_tax` 0, New Jersey credits 0.

People: Spouse 1 n 8, m 8, p 576,923, N 26. Spouse 2 n 8, m 6, p 375,000, N 24. Weights w_1 = 576,923 x 8 = 4,615,384; w_2 = 375,000 x 8 = 3,000,000; W = 7,615,384; Spouse 2 is smaller.

- fed: P = 1,540,000 + 8 x 85,000 + 580,000 + 8 x 36,000 = 3,088,000; projected 30,880; remaining 35,734 - 30,880 = 4,854. d_2 = floor((2 x 4,854 x 3,000,000 + 7,615,384) / 15,230,768) = floor(29,131,615,384 / 15,230,768) = 1,912; d_1 = 2,942. e_1 = ceil(2,942 / 8) = 368; e_2 = ceil(1,912 / 6) = 319. `extra_total` = 2,944 + 1,914 = 4,858; `balance_after` = -4.
- ny: P = 630,000 + 280,000 + 290,000 + 144,000 = 1,344,000; projected 13,440; remaining -3. Both have IT-2104 line 3 and m > 0: split X = 3: d_2 = floor((18,000,000 + 7,615,384) / 15,230,768) = 1; d_1 = 2. Over per paycheck floor(2 / 8) = 0, floor(1 / 6) = 0. `OVER_WITHHELD`, `balance_after` -3.
- nj: optional for both (NJ home, New York jobs), blanks are 0: T 0, P 0: `BALANCED`.
- Penalty: fed required = ceil(35,734 x 90 / 100) = ceil(32,160.6) = 32,161; by_percent 1,281; by_small 4,854 - 999 = 3,855; figure 1,281. ny: k 1, T_p 13,437, paid 13,440: 0. nj: T_p 0: 0. Not provisional (2025).
- Large extra: Spouse 1 368 x 10,000 = 3,680,000 <= 50 x 576,923; Spouse 2 3,190,000 <= 18,750,000. Exceeds-pay: 36,800 + 85,000 + 35,000 = 156,800 <= 576,923; 31,900 + 36,000 + 18,000 <= 375,000. No warnings.

| Tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 | Spouse 2 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| fed | INCREASE | NONE | 35,734 | 30,880 | 4,854 | 4,858 | 0 | null | -4 | W4_STEP4C, 2,942, 8, 368, 0, 0 | W4_STEP4C, 1,912, 6, 319, 0, 0 |
| ny | OVER_WITHHELD | NONE | 13,437 | 13,440 | -3 | 0 | 0 | null | -3 | NONE, 2, 8, 0, 0, 0 | NONE, 1, 6, 0, 0, 0 |
| nj | BALANCED | NONE | 0 | 0 | 0 | 0 | 0 | null | 0 | NONE, 0, 8, 0, 0, 0 | NONE, 0, 6, 0, 0, 0 |

Return `READY`, people [0, 1]; `penalty_free` {fed 1,281, ny 0, nj 0, provisional false}; warnings [].

### Case 2: NJ home, joint, 2026, one New York job and one New Jersey job, custom share 0.25

Input: `{year:2026, filingStatus:"joint", home:"NJ", withholdingPlan:{extraShareA:0.25}, spouses:[{workState:"NY", salary:130000, paystub:{frequency:"weekly", checksLeft:10, payPerCheck:2500, withheldToDate:{fed:18000, ny:5600}, withheldPerCheck:{fed:400, ny:125}}}, {workState:"NJ", salary:70000, paystub:{frequency:"biweekly", checksLeft:5, checksBeforeChange:1, payPerCheck:2692.31, withheldToDate:{fed:4400, nj:1900}, withheldPerCheck:{fed:210, nj:85}}}]}`.

Engine: `fed_total_tax` 26,340, Additional Medicare 0, `ny_tax` 6,933, `nj_total_tax` 2,999, New Jersey credits 0.

People: Spouse 1 n 10, m 10, N 52, p 250,000. Spouse 2 n 5, m 4, N 26, p 269,231. Share a = 2,500: w_1 = 2,500, w_2 = 7,500, W = 10,000; Spouse 1 smaller.

- fed: P = 1,800,000 + 400,000 + 440,000 + 105,000 = 2,745,000; projected 27,450; remaining -1,110. d_1 = floor((2 x 1,110 x 2,500 + 10,000) / 20,000) = floor(5,560,000 / 20,000) = 278; d_2 = 832. Spouse 1: 27,800 <= 40,000 x 10, uncapped, step3 = floor(278 x 52 / 10) = floor(1,445.6) = 1,445, applied floor(1,445 x 10 / 52) = floor(277.88) = 277. Spouse 2: 83,200 <= 21,000 x 4 = 84,000, uncapped, step3 = floor(832 x 26 / 4) = 5,408, applied floor(5,408 x 4 / 26) = 832. `DECREASE_STEP3`; `balance_after` = -1,110 + 277 + 832 = -1.
- ny: Spouse 1 required, Spouse 2 (New Jersey job at a NJ home) neither, blanks 0. P = 560,000 + 125,000 = 685,000; projected 6,850; remaining 83. Eligible: Spouse 1 only, so the share does not apply: d_1 = 83, e_1 = ceil(83 / 10) = 9, `extra_total` 90, `balance_after` -7.
- nj: Spouse 1 optional (blank 0), Spouse 2 required. P = 190,000 + 5 x 8,500 = 232,500; projected 2,325; remaining 674. Eligible: Spouse 2 only (NJ-W4 line 5): e_2 = ceil(674 / 4) = 169; `extra_total` 676; `balance_after` -2.
- Penalty: fed paid 27,450 > T: 0. ny: k 1, required ceil(6,239.7) = 6,240 <= 6,850: 0. nj: T_p 2,999, paid 2,325, required ceil(2,399.2) = 2,400, by_percent 75, by_small 674 - 399 = 275: 75. Provisional true.
- Large extra: Spouse 1 9 x 10,000 <= 50 x 250,000; Spouse 2 1,690,000 <= 13,461,550. No warnings.

| Tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 | Spouse 2 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| fed | DECREASE_STEP3 | NONE | 26,340 | 27,450 | -1,110 | 0 | 0 | null | -1 | W4_STEP3, 278, 10, 0, 1,445, 0 | W4_STEP3, 832, 4, 0, 5,408, 0 |
| ny | INCREASE | NONE | 6,933 | 6,850 | 83 | 90 | 0 | null | -7 | IT2104_LINE3, 83, 10, 9, 0, 0 | NONE, 0, 4, 0, 0, 0 |
| nj | INCREASE | NONE | 2,999 | 2,325 | 674 | 676 | 0 | null | -2 | NONE, 0, 10, 0, 0, 0 | NJW4_LINE5, 674, 4, 169, 0, 0 |

`penalty_free` {fed 0, ny 0, nj 75, provisional true}; warnings [].

### Case 3: NJ home, single, 2026, New York job, New Jersey tax left (no NJ-W4 line)

Input: `{year:2026, filingStatus:"single", home:"NJ", interest:40000, spouses:[{workState:"NY", salary:95000, paystub:{frequency:"semimonthly", checksLeft:4, checksBeforeChange:1, payPerCheck:3958.33, withheldToDate:{fed:12600, ny:4000}, withheldPerCheck:{fed:600, ny:190}}}]}`.

Engine: `fed_total_tax` 21,134, Additional Medicare 0, `ny_tax` 5,092, `nj_total_tax` 1,899, credits 0.

n 4, m 3, p 395,833.

- fed: P = 1,260,000 + 240,000 = 1,500,000; projected 15,000; remaining 6,134; e = ceil(6,134 / 3) = 2,045; `extra_total` 6,135; `balance_after` -1.
- ny: P = 400,000 + 76,000 = 476,000; projected 4,760; remaining 332; e = ceil(332 / 3) = 111; `extra_total` 333; `balance_after` -1.
- nj: optional (blank 0), P 0, remaining 1,899. Nobody has a New Jersey line; the tax is optional for an active person: `PAY_DIRECTLY_NO_LINE`, reason `OUT_OF_STATE_EMPLOYER`, `direct_payment` 1,899, `due_date` "2027-01-15", `balance_after` 0.
- Penalty: fed required ceil(19,020.6) = 19,021, by_percent 4,021, by_small 6,134 - 999 = 5,135: 4,021. ny: required ceil(4,582.8) = 4,583 <= 4,760: 0. nj: required ceil(1,519.2) = 1,520, by_small 1,899 - 399 = 1,500: 1,500. Provisional true.
- Large extra: 2,045 + 111 = 2,156; 21,560,000 > 50 x 395,833 = 19,791,650: half-pay warning. Exceeds-pay: 215,600 + 60,000 + 19,000 = 294,600 <= 395,833: no.

| Tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 |
|---|---|---|---|---|---|---|---|---|---|---|
| fed | INCREASE | NONE | 21,134 | 15,000 | 6,134 | 6,135 | 0 | null | -1 | W4_STEP4C, 6,134, 3, 2,045, 0, 0 |
| ny | INCREASE | NONE | 5,092 | 4,760 | 332 | 333 | 0 | null | -1 | IT2104_LINE3, 332, 3, 111, 0, 0 |
| nj | PAY_DIRECTLY_NO_LINE | OUT_OF_STATE_EMPLOYER | 1,899 | 0 | 1,899 | 0 | 1,899 | "2027-01-15" | 0 | NONE, 0, 3, 0, 0, 0 |

People [0]; `penalty_free` {fed 4,021, ny 0, nj 1,500, provisional true}; warnings [`Spouse 1 extra withholding is more than half of each paycheck.`].

### Case 4: NY home, head of household, 2025, New Jersey job: capped Step 3, New York paid directly

Input: `{year:2025, filingStatus:"hoh", home:"NY", dependents:[{age:8}], spouses:[{workState:"NJ", salary:85000, paystub:{frequency:"biweekly", checksLeft:6, checksBeforeChange:2, payPerCheck:3269.23, withheldToDate:{fed:6200, nj:1500}, withheldPerCheck:{fed:300, nj:70}}}]}`.

Engine: `fed_total_tax` 4,825, Additional Medicare 0, `ny_tax` 1,806, `nyc_tax` 0, `yonkers_tax` 0, `nj_total_tax` 1,785 (NJ-1040NR), credits 0.

n 6, m 4, N 26.

- fed: P = 620,000 + 180,000 = 800,000; projected 8,000; remaining -3,175. x = 3,175: 317,500 > 30,000 x 4 = 120,000, capped: step3 = floor(30,000 x 26 / 100) = 7,800; applied floor(7,800 x 4 / 26) = 1,200. `DECREASE_STEP3_CAPPED`; `balance_after` -1,975.
- ny: optional (New Jersey employer of a New York resident), blank 0; remaining 1,806; no line for anyone: `PAY_DIRECTLY_NO_LINE`, `OUT_OF_STATE_EMPLOYER`, `direct_payment` 1,806, `due_date` "2026-01-15".
- nj: required. P = 150,000 + 42,000 = 192,000; projected 1,920; remaining -135; eligible Spouse 1: over per paycheck floor(135 / 4) = 33; `OVER_WITHHELD`, `balance_after` -135.
- Penalty: fed 0 (paid 8,000). ny: k 1 (NY home), T_p 1,806, paid 0, required ceil(1,625.4) = 1,626, by_small 1,806 - 300 + 1 = 1,507: 1,507. nj: paid 1,920 >= 1,785: 0. Not provisional.

| Tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 |
|---|---|---|---|---|---|---|---|---|---|---|
| fed | DECREASE_STEP3_CAPPED | NONE | 4,825 | 8,000 | -3,175 | 0 | 0 | null | -1,975 | W4_STEP3, 3,175, 4, 0, 7,800, 0 |
| ny | PAY_DIRECTLY_NO_LINE | OUT_OF_STATE_EMPLOYER | 1,806 | 0 | 1,806 | 0 | 1,806 | "2026-01-15" | 0 | NONE, 0, 4, 0, 0, 0 |
| nj | OVER_WITHHELD | NONE | 1,785 | 1,920 | -135 | 0 | 0 | null | -135 | NONE, 135, 4, 0, 0, 33 |

`nyc`, `yonkers` NOT_APPLICABLE. `penalty_free` {fed 0, ny 1,507, nj 0, provisional false}; warnings [].

### Case 5: NYC home, single, 2026: state short, city over, combined penalty test

Input: `{year:2026, filingStatus:"single", home:"NYC", spouses:[{workState:"NY", salary:120000, paystub:{frequency:"monthly", checksLeft:3, checksBeforeChange:1, payPerCheck:10000, withheldToDate:{fed:14100, ny:4500, nyc:3300}, withheldPerCheck:{fed:1150, ny:500, nyc:280}}}]}`.

Engine: `fed_total_tax` 17,570, Additional Medicare 0, `ny_tax` 6,181, `nyc_tax` 3,904.

n 3, m 2, N 12, p 1,000,000.

- fed: P = 1,410,000 + 345,000 = 1,755,000; projected 17,550; remaining 20; e = 10; `extra_total` 20; `balance_after` 0.
- ny: P = 450,000 + 150,000 = 600,000; projected 6,000; remaining 181; e = ceil(181 / 2) = 91 (IT-2104 line 3); `extra_total` 182; `balance_after` -1.
- nyc: P = 330,000 + 84,000 = 414,000; projected 4,140; remaining -236; over per paycheck floor(236 / 2) = 118; `OVER_WITHHELD`.
- Penalty: fed required ceil(15,813.0) = 15,813 <= 17,550: 0. ny combined: k 2 (state, city), T_p 6,181 + 3,904 = 10,085, paid 6,000 + 4,140 = 10,140: 0, although the state plan alone is 181 short (`research/31` 1.1).
- Large extra: 101 x 10,000 <= 50 x 1,000,000. No warnings.

| Tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 |
|---|---|---|---|---|---|---|---|---|---|---|
| fed | INCREASE | NONE | 17,570 | 17,550 | 20 | 20 | 0 | null | 0 | W4_STEP4C, 20, 2, 10, 0, 0 |
| ny | INCREASE | NONE | 6,181 | 6,000 | 181 | 182 | 0 | null | -1 | IT2104_LINE3, 181, 2, 91, 0, 0 |
| nyc | OVER_WITHHELD | NONE | 3,904 | 4,140 | -236 | 0 | 0 | null | -236 | NONE, 236, 2, 0, 0, 118 |

`yonkers`, `nj` NOT_APPLICABLE. `penalty_free` {fed 0, ny 0, nj 0, provisional true}; warnings [].

### Case 6: Yonkers home, joint, 2026, all on Spouse 1: state and Yonkers each on their own line

Input: `{year:2026, filingStatus:"joint", home:"Yonkers", withholdingPlan:{extraShareA:1}, spouses:[{workState:"NY", salary:160000, paystub:{frequency:"biweekly", checksLeft:7, payPerCheck:6153.85, withheldToDate:{fed:19000, ny:7000, yonkers:1150}, withheldPerCheck:{fed:900, ny:380, yonkers:63}}}, {workState:"NY", salary:60000, paystub:{frequency:"weekly", checksLeft:14, checksBeforeChange:2, payPerCheck:1153.85, withheldToDate:{fed:3300, ny:1700, yonkers:280}, withheldPerCheck:{fed:85, ny:45, yonkers:7.50}}}]}`.

Engine: `fed_total_tax` 30,740, Additional Medicare 0, `ny_tax` 12,033, `yonkers_tax` 2,016.

Spouse 1 n 7, m 7, N 26. Spouse 2 n 14, m 12, N 52. Share a = 10,000: w_1 = 10,000, w_2 = 0; Spouse 2 smaller: d_2 = floor((0 + 10,000) / 20,000) = 0.

- fed: P = 1,900,000 + 630,000 + 330,000 + 119,000 = 2,979,000; projected 29,790; remaining 950; d_1 = 950; e_1 = ceil(950 / 7) = 136; `extra_total` 952; `balance_after` -2. Spouse 2: share 0, no entry, line NONE.
- ny: P = 700,000 + 266,000 + 170,000 + 63,000 = 1,199,000; projected 11,990; remaining 43; e_1 = ceil(43 / 7) = 7 on IT-2104 line 3; `extra_total` 49; `balance_after` -6.
- yonkers: P = 115,000 + 44,100 + 28,000 + 10,500 = 197,600; projected 1,976; remaining 40; e_1 = ceil(40 / 7) = 6 on IT-2104 line 5, from its own shortfall (the line 3 extra does not raise Yonkers withholding, R4); `extra_total` 42; `balance_after` -2.
- Penalty: fed required ceil(27,666.0) = 27,666 <= 29,790: 0. ny combined: k 2 (state, Yonkers), T_p 14,049, paid 13,966, required ceil(12,644.1) = 12,645: 0. Provisional true.
- Large extra: Spouse 1 149 x 10,000 <= 50 x 615,385. No warnings.

| Tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 | Spouse 2 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| fed | INCREASE | NONE | 30,740 | 29,790 | 950 | 952 | 0 | null | -2 | W4_STEP4C, 950, 7, 136, 0, 0 | NONE, 0, 12, 0, 0, 0 |
| ny | INCREASE | NONE | 12,033 | 11,990 | 43 | 49 | 0 | null | -6 | IT2104_LINE3, 43, 7, 7, 0, 0 | NONE, 0, 12, 0, 0, 0 |
| yonkers | INCREASE | NONE | 2,016 | 1,976 | 40 | 42 | 0 | null | -2 | IT2104_LINE5, 40, 7, 6, 0, 0 | NONE, 0, 12, 0, 0, 0 |

`nyc`, `nj` NOT_APPLICABLE. `penalty_free` {fed 0, ny 0, nj 0, provisional true}; warnings [].

### Case 7: NJ home, joint, 2025, Yonkers job for Spouse 1, Spouse 2 not working

Input: `{year:2025, filingStatus:"joint", home:"NJ", spouses:[{workState:"NY", workInYonkers:true, salary:110000, paystub:{frequency:"semimonthly", checksLeft:6, checksBeforeChange:1, payPerCheck:4583.33, withheldToDate:{fed:6000, ny:3600, yonkers:300}, withheldPerCheck:{fed:400, ny:200, yonkers:20}}}, {workState:"none", paystub:{frequency:"weekly"}}]}`.

Engine: `fed_total_tax` 8,946, Additional Medicare 0, `ny_tax` 4,850, `yonkers_tax` 550, `nj_total_tax` 0.

Spouse 2: `workState` "none" with a paystub that is not absent: ignored, no-job warning; not active, does not make the return incomplete (salary 0). Spouse 1: n 6, m 5.

- fed: P = 600,000 + 240,000 = 840,000; projected 8,400; remaining 546; e = ceil(546 / 5) = 110; `extra_total` 550; `balance_after` -4.
- ny: P = 360,000 + 120,000 = 480,000; projected 4,800; remaining 50; e = 10; `extra_total` 50; `balance_after` 0.
- yonkers: required (Yonkers worker), P = 30,000 + 12,000 = 42,000; projected 420; remaining 130; no line for the nonresident earnings tax: `PAY_DIRECTLY_NO_LINE`, `ASK_EMPLOYER_YONKERS`, `direct_payment` 130, `due_date` "2026-01-15".
- nj: optional, blank: `BALANCED`.
- Penalty: fed required ceil(8,051.4) = 8,052 <= 8,400: 0. ny combined: k 2 (state, Yonkers worker), T_p 5,400, paid 5,220, required ceil(4,860.0) = 4,860: 0. Not provisional.

| Tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 | Spouse 2 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| fed | INCREASE | NONE | 8,946 | 8,400 | 546 | 550 | 0 | null | -4 | W4_STEP4C, 546, 5, 110, 0, 0 | NONE, 0, 0, 0, 0, 0 |
| ny | INCREASE | NONE | 4,850 | 4,800 | 50 | 50 | 0 | null | 0 | IT2104_LINE3, 50, 5, 10, 0, 0 | NONE, 0, 0, 0, 0, 0 |
| yonkers | PAY_DIRECTLY_NO_LINE | ASK_EMPLOYER_YONKERS | 550 | 420 | 130 | 0 | 130 | "2026-01-15" | 0 | NONE, 0, 5, 0, 0, 0 | NONE, 0, 0, 0, 0, 0 |
| nj | BALANCED | NONE | 0 | 0 | 0 | 0 | 0 | null | 0 | NONE, 0, 5, 0, 0, 0 | NONE, 0, 0, 0, 0, 0 |

`nyc` NOT_APPLICABLE. `penalty_free` {fed 0, ny 0, nj 0, provisional false}; warnings [`Spouse 2 has no job; pay stub entries ignored.`].

### Case 8: NY home, married filing separately, 2026, only Spouse 1 enters a stub

Input: `{year:2026, filingStatus:"separate", home:"NY", spouses:[{workState:"NY", salary:140000, paystub:{frequency:"biweekly", checksLeft:4, payPerCheck:5384.62, withheldToDate:{fed:17800, ny:6200}, withheldPerCheck:{fed:780, ny:300}}}, {workState:"NJ", salary:60000}]}`.

Engine: `returns[0].values` `fed_total_tax` 22,469, Additional Medicare withheld 0, `ny_tax` 7,588, `nj_total_tax` 0. (`returns[1]`: 5,023 / 876 / 1,769, not used.) Existing warning unchanged: `Spouse 1 owes Additional Medicare Tax that the employer did not withhold (separate-return threshold $125,000).`

Return 0 (people [0], n 4, m 4):

- fed: P = 1,780,000 + 312,000 = 2,092,000; projected 20,920; remaining 1,549; e = ceil(1,549 / 4) = 388; `extra_total` 1,552; `balance_after` -3.
- ny: P = 620,000 + 120,000 = 740,000; projected 7,400; remaining 188; e = 47; `extra_total` 188; `balance_after` 0.
- Penalty: fed required ceil(20,222.1) = 20,223 <= 20,920: 0. ny: k 1, required ceil(6,829.2) = 6,830: 0. nj 0.

Return 1 (people [1]): Spouse 2 has no paystub: `NO_INPUT`, every tax plan null, `penalty_free` null, no incomplete warning (a return with no stub at all is not incomplete).

| Tax (return 0) | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 |
|---|---|---|---|---|---|---|---|---|---|---|
| fed | INCREASE | NONE | 22,469 | 20,920 | 1,549 | 1,552 | 0 | null | -3 | W4_STEP4C, 1,549, 4, 388, 0, 0 |
| ny | INCREASE | NONE | 7,588 | 7,400 | 188 | 188 | 0 | null | 0 | IT2104_LINE3, 188, 4, 47, 0, 0 |

Return 0: `nyc`, `yonkers`, `nj` NOT_APPLICABLE; `penalty_free` {fed 0, ny 0, nj 0, provisional true}. Return 1: {status `NO_INPUT`, people [1], all five plans null, `penalty_free` null}. Helper warnings [].

### Case 9: NJ home, single, 2025, no paychecks left

Input: `{year:2025, filingStatus:"single", home:"NJ", spouses:[{workState:"NJ", salary:75000, paystub:{frequency:"weekly", checksLeft:0, payPerCheck:1442.31, withheldToDate:{fed:7400, nj:2200}}}]}`.

Engine: `fed_total_tax` 7,955, Additional Medicare 0, `nj_total_tax` 2,597.

n 0, m 0. With n = 0 a blank "withheld per paycheck" counts as 0 (it multiplies nothing), so neither plan is `MISSING_INPUT`.

- fed: P = 740,000; projected 7,400; remaining 555; the person has a W-4 line but m = 0: `PAY_DIRECTLY_TOO_LATE`, `TOO_LATE`, `direct_payment` 555, `due_date` "2026-01-15".
- nj: P = 220,000; projected 2,200; remaining 397; NJ-W4 line, m = 0: `PAY_DIRECTLY_TOO_LATE`, `TOO_LATE`, 397, "2026-01-15".
- Penalty: fed required ceil(7,159.5) = 7,160 <= 7,400: 0. nj required ceil(2,077.6) = 2,078 <= 2,200: 0.

| Tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 |
|---|---|---|---|---|---|---|---|---|---|---|
| fed | PAY_DIRECTLY_TOO_LATE | TOO_LATE | 7,955 | 7,400 | 555 | 0 | 555 | "2026-01-15" | 0 | NONE, 0, 0, 0, 0, 0 |
| nj | PAY_DIRECTLY_TOO_LATE | TOO_LATE | 2,597 | 2,200 | 397 | 0 | 397 | "2026-01-15" | 0 | NONE, 0, 0, 0, 0, 0 |

`ny`, `nyc`, `yonkers` NOT_APPLICABLE. `penalty_free` {fed 0, ny 0, nj 0, provisional false}; warnings [].

### Case 10: NYC home, joint, 2025, partial and out-of-range input

10a. Input: `{year:2025, filingStatus:"joint", home:"NYC", withholdingPlan:{extraShareA:1.7}, spouses:[{workState:"NY", salary:100000, paystub:{frequency:"semimonthly", checksLeft:30.7, checksBeforeChange:"2", payPerCheck:4166.67, withheldToDate:{fed:2000, ny:800, nyc:400}, withheldPerCheck:{fed:300, ny:160}}}, {workState:"none"}]}`.

Engine: `fed_total_tax` 7,746, Additional Medicare 0, `ny_tax` 4,285, `nyc_tax` 2,729.

Checks: share 1.7 above 1, set to 1, warning (joint, helper requested). `checksLeft` 30.7: not whole, floor 30; above the semimonthly bound 24: 24; one warning with the value used. `checksBeforeChange` "2" is a string: not a number, 0, warning. n 24, m 24, N 24. City "withheld per paycheck" blank while n > 0 and the city tax is required: city plan `MISSING_INPUT`, warning.

- fed: P = 200,000 + 24 x 30,000 = 920,000; projected 9,200; remaining -1,454; 145,400 <= 30,000 x 24, uncapped: step3 = floor(1,454 x 24 / 24) = 1,454, applied 1,454; `DECREASE_STEP3`, `balance_after` 0.
- ny: P = 80,000 + 384,000 = 464,000; projected 4,640; remaining -355; over per paycheck floor(355 / 24) = 14; `OVER_WITHHELD`.
- nyc: `MISSING_INPUT`: `tax` 2,729, `projected_withheld`, `remaining`, `balance_after` null, other numbers 0.
- Penalty: fed 0 (paid 9,200). ny: null (reads the city plan, which is `MISSING_INPUT`). nj: 0.

| Tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 | Spouse 2 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| fed | DECREASE_STEP3 | NONE | 7,746 | 9,200 | -1,454 | 0 | 0 | null | 0 | W4_STEP3, 1,454, 24, 0, 1,454, 0 | NONE, 0, 0, 0, 0, 0 |
| ny | OVER_WITHHELD | NONE | 4,285 | 4,640 | -355 | 0 | 0 | null | -355 | NONE, 355, 24, 0, 0, 14 | NONE, 0, 0, 0, 0, 0 |
| nyc | MISSING_INPUT | NONE | 2,729 | null | null | 0 | 0 | null | null | NONE, 0, 24, 0, 0, 0 | NONE, 0, 0, 0, 0, 0 |

`yonkers`, `nj` NOT_APPLICABLE. `penalty_free` {fed 0, ny null, nj 0, provisional false}. Warnings (any order): `withholdingPlan.extraShareA must be between 0 and 1; set to 1.`, `Spouse 1 paychecks left must be a whole number from 0 to 24; set to 24.`, `Spouse 1 paychecks before the change is not a number; left blank.`, `Spouse 1 New York City withheld so far and withheld per paycheck are both needed.`

10b. As 10a, but Spouse 2 is `{workState:"NY", salary:40000, paystub:{frequency:"biweekly", checksLeft:10, payPerCheck:"1538.46"}}`. Engine (not used by the plan): `fed_total_tax` 13,698, `ny_tax` 6,700, `nyc_tax` 4,185. Spouse 2's pay per paycheck is a string: not a number, so Spouse 2 is not active. Return `INCOMPLETE`: every plan null, `penalty_free` null. Warnings: the share warning and Spouse 1's two input warnings of 10a (paychecks left, paychecks before the change; the missing-entry warning fires only on a `READY` return), plus `Spouse 2 pay per paycheck is not a number; left blank.` and `Spouse 2 withholding plan needs pay frequency, paychecks left and pay per paycheck.`

10c. As 10b, but Spouse 2 has no `paystub`. Return `INCOMPLETE`; warnings: the share warning, Spouse 1's two input warnings, plus `Spouse 2 works but has no pay stub entries; the withholding plan for this return is incomplete.`

### Case 11: NJ home, head of household, 2026, refund with Step 3 capped and New Jersey refundable credits

Input: `{year:2026, filingStatus:"hoh", home:"NJ", dependents:[{age:4},{age:9}], spouses:[{workState:"NJ", salary:50000, paystub:{frequency:"weekly", checksLeft:4, payPerCheck:961.54, withheldToDate:{fed:2400, nj:600}, withheldPerCheck:{fed:50, nj:12}}}]}`.

Engine: `fed_total_tax` -3,461, Additional Medicare 0, `nj_total_tax` -740, `nj_property_credit` 0, `nj_eitc` 725, `nj_ctc` 750, `nj_care_credit` 0.

n 4, m 4, N 52.

- fed: P = 240,000 + 20,000 = 260,000; projected 2,600; remaining -3,461 - 2,600 = -6,061. 606,100 > 5,000 x 4, capped: step3 = floor(5,000 x 52 / 100) = 2,600; applied floor(2,600 x 4 / 52) = 200; `DECREASE_STEP3_CAPPED`, `balance_after` -5,861.
- nj: P = 60,000 + 4,800 = 64,800; projected 648; remaining -740 - 648 = -1,388; over per paycheck floor(1,388 / 4) = 347; `OVER_WITHHELD`.
- Penalty: fed T_p -3,461: 0. nj: line 50 = -740 + 0 + 725 + 750 + 0 = 735; paid = 648 + 1,475 = 2,123; required ceil(588.0) = 588: 0.

| Tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 |
|---|---|---|---|---|---|---|---|---|---|---|
| fed | DECREASE_STEP3_CAPPED | NONE | -3,461 | 2,600 | -6,061 | 0 | 0 | null | -5,861 | W4_STEP3, 6,061, 4, 0, 2,600, 0 |
| nj | OVER_WITHHELD | NONE | -740 | 648 | -1,388 | 0 | 0 | null | -1,388 | NONE, 1,388, 4, 0, 0, 347 |

`ny`, `nyc`, `yonkers` NOT_APPLICABLE. `penalty_free` {fed 0, ny 0, nj 0, provisional true}; warnings [].

### Case 12: NJ home, married filing separately, 2025, one New Jersey job and one New York job

Input: `{year:2025, filingStatus:"separate", home:"NJ", withholdingPlan:{extraShareA:0.3}, spouses:[{workState:"NJ", salary:90000, paystub:{frequency:"biweekly", checksLeft:3, checksBeforeChange:1, payPerCheck:3461.54, withheldToDate:{fed:9900, nj:3500}, withheldPerCheck:{fed:420, nj:140}}}, {workState:"NY", salary:70000, paystub:{frequency:"monthly", checksLeft:2, payPerCheck:5833.33, withheldToDate:{fed:5900, ny:2700}, withheldPerCheck:{fed:480, ny:230}}}]}`.

Engine: `returns[0].values` `fed_total_tax` 11,255, `nj_total_tax` 3,545, `ny_tax` 0; `returns[1].values` `fed_total_tax` 6,855, `ny_tax` 3,247, `nj_total_tax` 0; Additional Medicare 0; credits 0.

`extraShareA` is read only for joint: no effect, no warning.

Return 0 (Spouse 1, n 3, m 2, N 26):

- fed: P = 990,000 + 126,000 = 1,116,000; projected 11,160; remaining 95; e = ceil(95 / 2) = 48; `extra_total` 96; `balance_after` -1.
- nj: P = 350,000 + 42,000 = 392,000; projected 3,920; remaining -375; over per paycheck floor(375 / 2) = 187; `OVER_WITHHELD`.
- ny: Spouse 1's New Jersey job at a NJ home: neither, T 0, nothing entered: `NOT_APPLICABLE`.
- Penalty: fed required ceil(10,129.5) = 10,130 <= 11,160: 0; nj 0; ny 0 (k 0, T_p 0).

Return 1 (Spouse 2, n 2, m 2, N 12):

- fed: P = 590,000 + 96,000 = 686,000; projected 6,860; remaining -5; 500 <= 48,000 x 2, uncapped: step3 = floor(5 x 12 / 2) = 30; applied floor(30 x 2 / 12) = 5; `DECREASE_STEP3`, `balance_after` 0.
- ny: P = 270,000 + 46,000 = 316,000; projected 3,160; remaining 87; e = 44; `extra_total` 88; `balance_after` -1.
- nj: optional (NJ home, New York job), blank: T 0, P 0: `BALANCED`.
- Penalty: fed 0; ny: k 1, required ceil(2,922.3) = 2,923 <= 3,160: 0; nj 0.

| Return, tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Person |
|---|---|---|---|---|---|---|---|---|---|---|
| 0 fed | INCREASE | NONE | 11,255 | 11,160 | 95 | 96 | 0 | null | -1 | spouse 0: W4_STEP4C, 95, 2, 48, 0, 0 |
| 0 nj | OVER_WITHHELD | NONE | 3,545 | 3,920 | -375 | 0 | 0 | null | -375 | spouse 0: NONE, 375, 2, 0, 0, 187 |
| 0 ny | NOT_APPLICABLE | NONE | 0 | 0 | 0 | 0 | 0 | null | 0 | spouse 0: NONE, 0, 2, 0, 0, 0 |
| 1 fed | DECREASE_STEP3 | NONE | 6,855 | 6,860 | -5 | 0 | 0 | null | 0 | spouse 1: W4_STEP3, 5, 2, 0, 30, 0 |
| 1 ny | INCREASE | NONE | 3,247 | 3,160 | 87 | 88 | 0 | null | -1 | spouse 1: IT2104_LINE3, 87, 2, 44, 0, 0 |
| 1 nj | BALANCED | NONE | 0 | 0 | 0 | 0 | 0 | null | 0 | spouse 1: NONE, 0, 2, 0, 0, 0 |

Both returns: `nyc`, `yonkers` NOT_APPLICABLE; `penalty_free` {fed 0, ny 0, nj 0, provisional false}. Warnings [].

### Case 13: NJ home, joint, 2026, both New Jersey jobs, all on Spouse 2, extra above the paycheck, New Jersey care credit

Input: `{year:2026, filingStatus:"joint", home:"NJ", dependents:[{age:2},{age:7}], childcare:8000, withholdingPlan:{extraShareA:0}, spouses:[{workState:"NJ", salary:90000, paystub:{frequency:"biweekly", checksLeft:3, payPerCheck:3461.54, withheldToDate:{fed:2900, nj:1500}, withheldPerCheck:{fed:110, nj:60}}}, {workState:"NJ", salary:25000, paystub:{frequency:"weekly", checksLeft:3, checksBeforeChange:1, payPerCheck:480.77, withheldToDate:{fed:100, nj:150}, withheldPerCheck:{fed:0, nj:5}}}]}`.

Engine: `fed_total_tax` 2,943, Additional Medicare 0, `nj_total_tax` 2,883, `nj_property_credit` 0, `nj_eitc` 0, `nj_ctc` 0, `nj_care_credit` 420.

Spouse 1 n 3, m 3, N 26. Spouse 2 n 3, m 2, N 52, p 48,077. Share a = 0: w_1 = 0, w_2 = 10,000; Spouse 1 smaller, d_1 = floor(10,000 / 20,000) = 0.

- fed: P = 290,000 + 33,000 + 10,000 + 0 = 333,000; projected 3,330; remaining -387; d_2 = 387. Spouse 1 has x 0: no entry. Spouse 2: 38,700 > 0 x 2, capped: step3 = floor(0 x 52 / 100) = 0. The sum of Step 3 entries is 0, so nothing can be cut: `OVER_WITHHELD`, reason NONE; over per paycheck Spouse 2 floor(387 / 2) = 193; `balance_after` -387.
- nj: P = 150,000 + 18,000 + 15,000 + 1,500 = 184,500; projected 1,845; remaining 1,038; d_2 = 1,038; e_2 = ceil(1,038 / 2) = 519; `extra_total` 1,038; `balance_after` 0.
- Penalty: fed 0. nj: line 50 = 2,883 + 420 = 3,303; paid = 1,845 + 420 = 2,265; required ceil(3,303 x 80 / 100) = ceil(2,642.4) = 2,643; by_percent 378; by_small 1,038 - 399 = 639; figure 378. (Reading 80% of `nj_total_tax` instead, as the draft did, gives ceil(2,306.4) - 1,845 = 462: wrong, P6 line 4a multiplies line 1, the tax before the refundable credit.)
- Exceeds-pay, Spouse 2: extra 519; 51,900 + 0 + 500 = 52,400 > 48,077: the exceeds-pay warning (it replaces the half-pay warning). Spouse 1: no extra.

| Tax | status | reason | tax | projected | remaining | extra_total | direct | due | balance_after | Spouse 1 | Spouse 2 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| fed | OVER_WITHHELD | NONE | 2,943 | 3,330 | -387 | 0 | 0 | null | -387 | NONE, 0, 3, 0, 0, 0 | NONE, 387, 2, 0, 0, 193 |
| nj | INCREASE | NONE | 2,883 | 1,845 | 1,038 | 1,038 | 0 | null | 0 | NONE, 0, 3, 0, 0, 0 | NJW4_LINE5, 1,038, 2, 519, 0, 0 |

`ny`, `nyc`, `yonkers` NOT_APPLICABLE. `penalty_free` {fed 0, ny 0, nj 378, provisional true}; warnings [`Spouse 2 extra withholding plus what is already withheld is more than each paycheck; an employer cannot withhold more than the pay, so pay the rest directly.`].

### Coverage

| Topic | Cases |
|---|---|
| Homes NJ / NY / NYC / Yonkers | 1, 2, 3, 7, 9, 11, 12, 13 / 4, 8 / 5, 10 / 6 |
| Statuses joint / single / hoh / separate | 1, 2, 6, 7, 10, 13 / 3, 5, 9 / 4, 11 / 8, 12 |
| Years 2025 / 2026 | 1, 4, 7, 9, 10, 12 / 2, 3, 5, 6, 8, 11, 13 |
| Shortfall, excess, balanced | most / 1, 2, 4, 5, 10, 11, 12, 13 / 1, 7, 12 |
| Custom share, all on one person | 2 / 6 (Spouse 1), 13 (Spouse 2) |
| No paychecks left, paychecks before the change | 9 / 1, 2, 3, 4, 5, 6, 7, 12, 13 |
| Out-of-state employer (no line) | 3 (New Jersey tax, New York job), 4 (New York tax, New Jersey job) |
| Yonkers resident, Yonkers job for a NJ resident | 6, 7 |
| Partial or invalid input, incomplete return, no-input return | 10a, 10b, 10c, 8 |
| Step 3 capped, nothing to cut | 4, 11 / 13 |
| Combined New York penalty test | 5, 6, 7 |
| New Jersey refundable credits in the penalty test | 11, 13 |
| Half-pay warning, exceeds-pay warning, no-job warning | 3 / 13 / 7 |

## 4. Comparison with the draft's own cases

The draft's section 12 cases 1, 1b, 2 to 8 and 10, and the Pub 505 outside check, were recomputed after the cases above were done. Every number in them is right under the rules they state (case 1 split 4,638.07 rounds to 4,638; case 5 projected floor(940,090 / 100) = 9,400; case 6 2,050 x 10,000 > 20,000,000; case 8 required ceil(27,000) equals paid). Under the revised rules they change only where a rule changed:

- New Jersey penalty: none of the draft's cases has a New Jersey refundable credit, so their `penalty_free.nj` values stand; the stage-level cases must now pass the four credit keys as 0.
- `tax` is now T under `MISSING_INPUT` too (no draft case has that status).
- Case 6 (large extra): the new exceeds-pay test is 205,000 + 90,000 + 30,000 + 20,000 = 345,000 <= 400,000 cents, so only the half-pay warning fires, as the draft says.
- Case 8 (zero paychecks left) enters "withheld per paycheck" amounts; under the revised rule they would also be optional, which changes nothing there.

No case in the draft had a wrong number. The errors found were in rules, not arithmetic: the New Jersey penalty base (CHECK 2), the uncapped Step 3 bound in invariant 5 (stated as N / m + 1; the true bound is 1 + m / N), and the joint-swap invariant, which did not say that warning strings swap their spouse tags.
