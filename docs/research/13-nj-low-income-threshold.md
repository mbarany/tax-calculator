# 13. NJ low-income threshold: NJ-1040 tax is zero when gross income is at or below $20,000 (MFJ)

Researched 2026-12-09. Every quote below was fetched in this session from the URL given next to it.

## Answer

Yes. For tax years 2024, 2025 and 2026, a married couple filing jointly whose New Jersey gross income
(NJ-1040 line 29) is **$20,000 or less** is not subject to New Jersey gross income tax. Tax is 0 even when
taxable income (line 42) is positive. **Exactly $20,000 is not taxed** ("or less" in the statute, "at or below"
in the instructions). $20,001 is taxed on the full Tax Table amount (no phase-in), so there is a cliff.

The calculator's current behavior (gross 12,000, exemptions 2,000, taxable 10,000, tax 140) is wrong. PolicyEngine-US
and OpenTaxSolver are right to put 0. Whichever of them taxes exactly $20,000 is wrong.

## Sources and verbatim quotes

### S1. Statute N.J.S.A. 54A:2-4 ("Minimum taxable income")

Justia (law.justia.com) returned HTTP 403 to automated access; casetext returned 410. The copy used is the
current-law text as reproduced by the NJ Legislature in bills that amend 54A:2-4 (official legislature
publication; unchanged current-law text appears neither bracketed nor underlined, and the section ends with
"(cf: P.L.1999, c.260, s.1)", the last amendment):

- S3311 (222nd Legislature, introduced February 5, 2026): https://pub.njleg.gov/Bills/2026/S3500/3311_I1.HTM
- S4930 (221st Legislature, introduced December 4, 2025): https://pub.njleg.gov/Bills/2024/S5000/4930_I1.HTM

Both bills are "As introduced" only (not law) and would change the thresholds only for taxable years beginning on
or after January 1, 2027. They do not affect 2024 to 2026. In the raw HTML, the words "but before January 1, 2027; and"
and item (6) are inside `<u>` tags (new matter), so the current-law text is the remainder.

Current-law text, as reproduced (bill amendments stripped):

> "54A:2-4. Minimum taxable income. Notwithstanding any other provisions of this act, a taxpayer shall not be
> subject to tax under this act if:"

> "a. The taxpayer is filing as an unmarried individual, an estate or trust, with a gross income of ...
> (3) $10,000 or less for taxable years beginning on or after January 1, 1999"

> "b. The taxpayer is determining tax pursuant to subsection a. of N.J.S.54A:2-1, or is a married couple filing a
> joint return, with a gross income of ... (5) $20,000 or less for taxable years beginning on or after January 1, 2001"

> "c. The taxpayer is a married person filing separately with a gross income of ... (5) $10,000 or less for taxable
> years beginning on or after January 1, 2001"

> "In the case of a nonresident, gross income shall mean gross income which such nonresident would have reported
> if he had been a resident."

Subsection a. of 54A:2-1 (same bill text) is the joint / head of household / surviving spouse rate table:

> "a. For married individuals filing a joint return and individuals filing as head of household or as surviving
> spouse for federal income tax purposes:"

So $20,000: married filing jointly, head of household, surviving spouse. $10,000: single, married filing separately,
estates and trusts. The measure is **gross income**, not taxable income.

The S3311 sponsor statement also summarizes current law (secondary, not the statute itself):

> "No tax is due under current law for single filers, married separate filers, estates, or trusts with not more
> than $10,000 in taxable income, or married joint filers with taxable income not more than $20,000."

Note: this statement says "taxable income", but the statute text says "gross income". The statute controls.

54A:8-3.1 (filing requirement) was not fetched; the filing threshold is quoted from the instructions instead (S3).

### S2. NJ Division of Taxation, Gross Income Tax Overview

https://www.nj.gov/treasury/taxation/git_over.shtml

> "Filing Threshold Filers with income of $10,000 or less for the entire year (single filers, married persons
> filing separately, and estates and trusts), and $20,000 or less for the entire year (married couples filing
> jointly, heads of household, and surviving spouses) pay no tax."

This is the only official text found that says "pay no tax" in plain words.

### S3. NJ-1040 instruction booklets (identical wording in all three years unless noted)

- TY2024: https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2024/1040i.pdf
- TY2025: https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf
- TY2026: https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf (cover reads "New Jersey Resident Return NJ-1040 2026")

Each quote below was located in all three booklets by text search (same wording, same amounts); quotes are from the 2026 booklet.

**"Do You Have to File a New Jersey Income Tax Return?" (booklet page 3)**

> "You are required to file a return if – your filing status is: and your gross income from everywhere for the
> entire year was more than the filing threshold: Single / Married/CU partner, filing separate return $10,000 /
> Married/CU couple, filing joint return / Head of household / Qualifying widow(er)/surviving CU partner $20,000"

> "Also file a return if – • You had New Jersey Income Tax withheld and are due a refund. • You paid New Jersey
> estimated taxes for 2026 and are due a refund. • You are eligible for a New Jersey Earned Income Tax Credit or
> other credit and are due a refund."

**Line 29 – New Jersey Gross Income**

> "Subtract line 28c from line 27 and enter the result. If zero or less, make no entry."

> "Required to file a return You are required to file a return if your income on line 29 is more than the filing
> threshold: • $20,000 Married filing jointly, Head of Household, or Qualified Widow(er); • $10,000 Single or
> married/CU partner filing separate return."

> "Not required to file a return You are not required to file a return if your income is at or below the filing
> threshold. However, you still need to file if you: • Had New Jersey Income Tax withheld; • Paid estimated taxes
> or had a credit from the prior year; or • Are eligible for a New Jersey Earned Income Tax Credit or other credit
> and are due a refund."

> "Part-Year Residents. If your income for the entire year was equal to or less than the filing threshold amount
> and you are filing to get a refund, you must enclose a copy of your federal return."

**Line 43 – Tax.** The instructions do NOT say to enter zero for filers at or below the threshold. They only say:

> "Line 43 – Tax on Amount on Line 42 If the income on line 42 is less than $100,000, use the Tax Table on page 54.
> Otherwise, calculate the tax by using the Tax Rate Schedules on page 63."

The zero comes from the statute (S1) and the Division overview (S2). See open question 1.

**Line 44 – Credit for taxes paid to other jurisdictions**

> "The credit on line 44 cannot be more than your tax on line 43."

**Line 53c – Shared responsibility payment** (same threshold, worded "or less" / "at or below")

> "If your income on line 29 is $20,000 or less ($10,000 if your filing status is single or married/CU partner
> filing separate return), you do not owe a shared responsibility payment. Do not complete line 53c."

> "If your income on line 29 (part-year residents use income for the entire year) is at or below the filing
> threshold (see page 3), you do not owe a shared responsibility payment."

**Property Tax Deduction / Credit, eligibility requirements**

> "• Your income on line 29 is more than the filing threshold amount for your filing status (see page 3). If you
> (and/or your spouse if filing jointly) were 65 or older or blind or disabled on the last day of the tax year and
> you were not required to file a return, see "Seniors or Blind/Disabled Persons Not Required to File Form NJ-1040" below."

> "Seniors or Blind/Disabled Persons Not Required to File Form NJ-1040 If you (or your spouse if filing jointly)
> were 65 or older or blind or disabled on the last day of the tax year, and your income on line 29 is $20,000 or
> less ($10,000 if filing status is single or married/CU partner, filing separate return), and you met the
> eligibility requirements, you qualify for a Property Tax Credit."

**Line 56 – Property Tax Credit**

> "If you met the eligibility requirements on page 25 and you receive a greater benefit from the Property Tax
> Credit, enter $50 ($25 if married, filing separately). Do not claim a credit if you claimed the Property Tax
> Deduction on line 41 or your income is under the filing threshold."

**Line 58 – NJ Earned Income Tax Credit** (no threshold condition in the text)

> "This is a credit for certain taxpayers who work and have earned income. It reduces the amount of tax you owe
> and can give you a refund. The NJEITC is 40% of the federal EIC."

No-child amount: "$253" (2024), "$260" (2025), "$266" (2026) ("If so, enter $266 on line 58.").

**Line 64 – Child and Dependent Care Credit** (no threshold condition). Worksheet J: "Enter your taxable income
from line 42, NJ-1040 If blank, enter zero", "$30,000 or less 50%".

**Line 65 – NJ Child Tax Credit** (no threshold condition)

> "If your taxable income is $80,000 or less, you are eligible for a credit for each dependent who is age 5 or
> younger on the last day of the tax year."

Per-child amount at taxable income "$30,000 or less": $1,000 (2024 and 2025 booklets), $1,250 (2026 booklet,
"The New Jersey Child Tax Credit increased for Tax Year 2026.").

**Lines 66 to 68** (how withholding and credits come back)

> "Line 66 – Total Withholdings, Credits, and Payments Add lines 55 through 65 and enter the total."

> "Line 68 – Overpayment Amount If line 66 is more than line 54, you have an overpayment. Subtract line 54 from
> line 66 and enter the result."

**Exemptions** (used in the test cases): "You can claim a $1,000 exemption for yourself and your spouse/CU partner
(if filing a joint return)"; "You can claim a $1,500 exemption for each child who qualifies".

**Tax Table rows (MFJ column "2, 4, or 5"; identical in 2024, 2025 and 2026):**
10,000-10,050: 140; 8,000-8,050: 112; 14,000-14,050: 196; 17,950-18,000: 252; 18,000-18,050: 252.

## Same amounts in all three years?

Yes for the threshold: $20,000 (MFJ, HOH, surviving spouse) and $10,000 (single, MFS) in the statute ("on or after
January 1, 2001", no end date in current law) and in the 2024, 2025 and 2026 booklets. Amounts that do differ by
year: NJ CTC per child ($1,000 / $1,000 / $1,250 at the lowest band) and no-child NJEITC ($253 / $260 / $266).

## Rule for a programmer

```
threshold = 20_000 if status in {MFJ, HOH, QW} else 10_000      # single, MFS: 10_000
nj_gross  = line_29                                             # before exemptions and deductions
if nj_gross <= threshold:                                       # exactly 20_000 => exempt
    line_43 = 0          # even if line_42 (taxable income) > 0
    line_44 = 0          # COJ credit is capped at line 43
    line_53c = 0         # no shared responsibility payment
    property_tax_deduction = 0
    property_tax_credit = 50 if (taxpayer or spouse 65+/blind/disabled on Dec 31) and other PTC rules met else 0
else:
    line_43 = TaxTable(line_42) if line_42 < 100_000 else RateSchedule(line_42)
# Unchanged by the threshold: NJEITC (line 58), dependent care (line 64), NJ CTC (line 65),
# withholding (line 55), excess UI/DI/FLI (59-61). Refund = line 66 - line 54.
```

Notes:
- The test is on line 29 (NJ gross income: income after the line 28c retirement exclusions, before exemptions,
  medical, property tax and other deductions). Official text: statute "gross income"; booklet "income on line 29".
- Part-year residents: compare income "for the entire year", per the booklet quotes above.
- Credits on lines 55 to 65 are added together and compared with line 54, so with tax 0 every credit on those lines
  comes back as refund. (Arithmetic from the line 66 and 68 text; I did not fetch the credit statutes that make each
  one refundable.)

## Test cases (MFJ, NJ resident, all three years unless noted)

"Official" = number appears in official text quoted above. "Arith" = my arithmetic from official inputs.

| # | Line 29 gross | Exemptions | Line 42 taxable | Table tax (what calc does now) | Correct line 43 | Basis |
|---|---|---|---|---|---|---|
| 1 | 12,000 | 2,000 | 10,000 | 140 (Official, table row) | **0** | Official: 12,000 <= 20,000 (S1, S2) |
| 2 | 19,999 | 2,000 | 17,999 | 252 (Official, table row 17,950-18,000) | **0** | Official threshold; Arith subtraction |
| 3 | 20,000 | 2,000 | 18,000 | 252 (Official, row 18,000-18,050) | **0** | Official: "$20,000 or less" / "at or below" |
| 4 | 20,001 | 2,000 | 18,001 | 252 (Official, row 18,000-18,050) | **252** | Official: above threshold, Tax Table applies |
| 5 | 19,000, two children age 5 or under, NJ withholding W, federal EIC E | 2,000 + 2x1,500 = 5,000 | 14,000 | 196 | **0** | Official threshold; Arith exemptions |
| 6 | 20,001, same family as #5 | 5,000 | 15,001 | (row 15,000-15,050, not read) | Table amount for 15,001 | Official rule; table row not extracted |
| 7 | 18,000, spouse earns 10,000 wages in NY, NY tax paid T > 0, NJ withholding W | 2,000 | 16,000 | (row not read) | **0**; line 44 = **0** | Official: line 44 "cannot be more than your tax on line 43" |
| 8 | 12,000, one spouse 65+, eligible homeowner | 3,000 (2,000 + 1,000 senior) | 9,000 | (row not read) | **0**; line 56 = **50** (PTC), line 41 = 0 | Official: senior PTC text; Arith exemptions |
| 9 | 12,000, both under 65, eligible renter | 2,000 | 10,000 | 140 | **0**; line 41 = 0, line 56 = **0** | Official: "more than the filing threshold" eligibility |

Expected refunds (Arith from line 66 minus line 54, with line 54 = 0):
- #1 to #3, #7: refund = W (all NJ withholding).
- #5: refund = W + 0.4 x E (NJEITC) + 2 x CTC per child. CTC per child at taxable 14,000: 1,000 (2024, 2025),
  1,250 (2026). So 2026: W + 0.4E + 2,500; 2024/2025: W + 0.4E + 2,000. E itself is a federal figure not computed here.
- #8: refund = W + 50.
- #7 NY side: the NY nonresident return is unaffected; the NJ credit simply has no NJ tax to offset.

## Open questions

1. The NJ-1040 booklets never say "enter 0 on line 43" for filers at or below the threshold; the line 43 text says
   to use the Tax Table. Zero rests on the statute and the Division overview page. Whether NJ e-file / NJ Online
   Filing forces line 43 to 0 was not checked.
2. Line 56 says no credit if income "is under the filing threshold", while the eligibility list says income must be
   "more than the filing threshold" (non-seniors) and the senior rule says "$20,000 or less". At exactly $20,000 a
   non-senior fails "more than", so no deduction or credit; I treat the eligibility list as controlling. Official
   text does not resolve the "under" wording directly.
3. Statute text came from the Legislature's bill reproductions, not a codified-statute site (Justia 403, casetext
   410). The NJ Legislature statutes database was not fetched.
4. 54A:8-3.1 (filing requirement) and the refundability statutes for NJEITC, NJ CTC and the dependent care credit
   were not fetched.
5. Tax Table rows for 15,000-15,050 and 16,000-16,050 were not extracted; cases #6 and #7 give the rule, not the number.
6. S3311 (2026 session) would raise thresholds to $75,000 / $37,500 from tax year 2027. Introduced only; status not checked.
