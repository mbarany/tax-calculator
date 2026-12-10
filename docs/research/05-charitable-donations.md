# 05 - Charitable donations: federal, New York (IT-203 / IT-196), New Jersey (NJ-1040)

Scope: married filing jointly (MFJ), NJ residents with NY-source W-2 wages, tax years 2025 and 2026. Researched 2026-12-09.
Every rule below comes from a primary source downloaded and read in this session. Quotes are verbatim, sometimes trimmed with "...". Anything I could not confirm is listed under UNVERIFIED.

## Summary for the calculator

- **2025 federal:** a donation reduces tax only if the couple itemizes on Schedule A and total itemized deductions beat the $31,500 standard deduction. Cash gifts to public charities are limited to 60% of AGI. There is no deduction for non-itemizers in 2025.
- **2026 federal:** there are three new rules.
  - Non-itemizers get a cash-only deduction of up to $2,000 (MFJ) on Form 1040 line 12f. It is taken below AGI and does not change AGI.
  - Itemizers lose the first 0.5% of AGI of their donations (the floor).
  - When taxable income plus itemized deductions exceeds $768,700 (MFJ), itemized deductions are cut by 2/37 of the lesser of total itemized deductions or that excess. This caps each deducted dollar at a 35% benefit.
- **NY (nonresident, IT-203):** NY lets a couple itemize on IT-196 even if they took the federal standard deduction. The charitable amount follows the federal Schedule A lines. The high-income cutbacks are:
  - NYAGI over $200,000 (MFJ): up to 25% of itemized deductions disallowed.
  - NYAGI over $475,000 to $525,000: up to 50% disallowed.
  - NYAGI over $1M: only 50% of the charitable deduction survives, and every other itemized deduction is zero.
  - NYAGI over $10M: only 25% of the charitable deduction survives.

  The deduction lowers the "base tax" on all income, and NY then multiplies that base tax by the NY-source income percentage.
- **NJ:** no charitable deduction under the Gross Income Tax, and no donation-linked credit for individuals. The only exception is a deduction for donating New Jersey land for conservation (out of scope for a cash donation input).

---

## FEDERAL

### F1. Itemizing requirement, AGI percentage limits, carryover

| Item | 2025 | 2026 | Source | Verbatim quote |
|---|---|---|---|---|
| Must itemize to deduct donations | Yes. No non-itemizer deduction exists for 2025: section 170(p) applied only to "taxable year beginning in 2021" until Pub. L. 119-21 removed that phrase for years after 2025. | No. Itemizers use Schedule A. Non-itemizers can use the new section 170(p) deduction (see F2). | https://www.irs.gov/pub/irs-pdf/p526.pdf (Pub 526 for 2025); https://www.law.cornell.edu/uscode/text/26/170 (amendment notes) | Pub 526 (2025): "Generally, to deduct a charitable contribution, you must itemize deductions on Schedule A (Form 1040)." Cornell note: "Pub. L. 119-21, § 70424(a), in introductory provisions, struck out "beginning in 2021" after "In the case of any taxable year" and substituted "$1,000 ($2,000" for "$300 ($600"." |
| Cash to public charities (the organizations listed in 170(b)(1)(A)) | 60% of AGI ("contribution base") | 60% of AGI, now permanent. The amended 170(b)(1)(G)(i) has no end date. The old text ran "after December 31, 2017, and before January 1, 2026". | https://www.law.cornell.edu/uscode/text/26/170 ; https://www.congress.gov/119/plaws/publ21/PLAW-119publ21.htm (sec. 70425(b)) | 170(b)(1)(G)(i) as amended: "For taxable years beginning after December 31, 2017, any contribution of cash to an organization described in subparagraph (A) shall be allowed ... to the extent that the aggregate of such contributions does not exceed the excess of (I) 60 percent of the taxpayer's contribution base for the taxable year, over (II) the aggregate amount of contributions taken into account under subparagraph (A)". |
| Definition of contribution base | AGI, computed without any NOL carryback | Same | Cornell 26 USC 170(b)(1)(H) | "the term "contribution base" means adjusted gross income (computed without regard to any net operating loss carryback to the taxable year under section 172)." |
| Non-cash gifts to public charities | 50% of AGI, minus cash gifts that fall under the 60% limit | Same | Pub 526 (2025) p. 24; 170(b)(1)(A) | Pub 526: "your deduction for the noncash contributions is limited to 50% of your AGI minus your cash contributions subject to the 60% limit." |
| Capital gain property at fair market value, given to public charities | 30% of AGI | Same | 170(b)(1)(C)(i) | "shall not exceed 30 percent of the taxpayer's contribution base for such year." |
| Gifts to most private foundations (and gifts "for the use of" a charity) | 30% of AGI (lesser of 30%, or 50% minus gifts to public charities) | Same rule. The 2026 text also counts cash under the 60% category when computing the 50% headroom. | 170(b)(1)(B) | "shall be allowed to the extent that the aggregate of such contributions does not exceed the lesser of (i) 30 percent of the taxpayer's contribution base ..., or (ii) the excess of 50 percent of the taxpayer's contribution base ... over (I) the amount ... allowable under subparagraph (A) ... and subparagraph (G), reduced by (II) so much of the contributions taken into account under subparagraph (G) as does not exceed 10 percent of the taxpayer's contribution base." |
| Capital gain property given to private foundations | 20% of AGI | Same | 170(b)(1)(D)(i); Pub 526 p. 25 | "(I) 20 percent of the taxpayer's contribution base for the taxable year, or (II) the excess of 30 percent ..." |
| Carryover of amounts above the limits | 5 years (15 years for conservation gifts) | Same, plus floor-disallowed amounts in limited cases (see F3) | 170(d)(1)(A); Pub 526 p. 28 | Pub 526: "you may be able to deduct the excess in each of the next 5 years until it is used up, but not beyond that time." |

### F2. NEW deduction for non-itemizers (section 170(p))

| Item | 2025 | 2026 | Source | Verbatim quote |
|---|---|---|---|---|
| Statute | Not available (the old section 170(p) covered 2021 only) | 26 USC 170(p), amended by Pub. L. 119-21 sec. 70424. Applies to "taxable years beginning after December 31, 2025". | https://www.law.cornell.edu/uscode/text/26/170 ; https://www.congress.gov/119/plaws/publ21/PLAW-119publ21.htm | "(p) Special rule for taxpayers who do not elect to itemize deductions. In the case of any taxable year, if the individual does not elect to itemize deductions for such taxable year, the deduction under this section shall be equal to the deduction, not in excess of [$]1,000 ($2,000 in the case of a joint return), which would be determined under this section if the only charitable contributions taken into account in determining such deduction were contributions made in cash during such taxable year (determined without regard to subsections (b)(1)(G)(ii), (b)(1)(I), and (d)(1)) to an organization described in section 170(b)(1)(A) and not (1) to an organization described in section 509(a)(3), or (2) for the establishment of a new, or maintenance of an existing, donor advised fund (as defined in section 4966(d)(2))." Pub. L. 119-21 sec. 70424 text: "by striking "$300 ($600" and inserting "$1,000 ($2,000"". |
| MFJ amount | n/a | Up to $2,000 | same | "$2,000 in the case of a joint return" |
| Cash only? | n/a | Yes, cash made during the year. No carryovers, and the 0.5% floor does not apply. | Draft 2026 Form 1040 instructions, line 12f: https://www.irs.gov/pub/irs-dft/i1040gi--dft.pdf | "Also, contributions of noncash property and contributions carried forward from prior years don't qualify for this deduction." |
| Organizations excluded | n/a | Supporting organizations (509(a)(3)), donor-advised funds, and anything that is not a 170(b)(1)(A) public charity (so private non-operating foundations are out) | 170(p); draft 1040 instructions | "A deduction can't be taken for a contribution to an organization described in section 509(a)(3) or for the establishment of a new, or maintenance of an existing, donor-advised fund." |
| Above or below the line? | n/a | Below the line. It does NOT reduce AGI. It is subtracted from AGI in computing taxable income, alongside the standard deduction: section 63(b)(4) and 2026 Form 1040 line 12f, which sits after line 11a/11b (AGI). | https://www.law.cornell.edu/uscode/text/26/63 ; https://www.irs.gov/pub/irs-pdf/f1040.pdf (2026 Form 1040) | 63(b): "In the case of an individual who does not elect to itemize his deductions for the taxable year, ... the term "taxable income" means adjusted gross income, minus (1) the standard deduction, ... (4) the deduction provided in section 170(p)". 2026 Form 1040: "12e Standard deduction or itemized deductions (from Schedule A) ... 12f Charitable contribution deduction for non-itemizers (see instructions) ... 15 Subtract line 14 from line 11b ... This is your taxable income". |
| Can it be combined with itemizing? | n/a | No | Draft 2026 Schedule A instructions (line 19 tip): https://www.irs.gov/pub/irs-dft/i1040sca--dft.pdf | "You can only claim that deduction if you don't elect to itemize your deductions." |

### F3. NEW 0.5% floor for itemizers (section 170(b)(1)(I), 170(d)(1)(C))

| Item | 2025 | 2026 | Source | Verbatim quote |
|---|---|---|---|---|
| Floor | None | Donations are deductible only above 0.5% of AGI. Applies to "taxable years beginning after December 31, 2025" (Pub. L. 119-21 sec. 70425(c)). | Cornell 26 USC 170(b)(1)(I); PLAW-119publ21 sec. 70425 | "Any charitable contribution otherwise allowable (without regard to this subparagraph) as a deduction under this section shall be allowed only to the extent that the aggregate of such contributions exceeds 0.5 percent of the taxpayer's contribution base for the taxable year." |
| Ordering against the percentage categories | n/a | The floor consumes categories in this order: (D) 20% capital gain to private foundations, (C) 30% capital gain, (B) 30% other, (E) conservation, (A) 50% public charity, and (G) 60% cash last. Cash to public charities is therefore hit last. | 170(b)(1)(I)(i)-(vi) | "(i) first, by taking into account charitable contributions to which subparagraph (D) applies ... (v) fifth, ... subparagraph (A) ... and (vi) sixth, by taking into account charitable contributions to which subparagraph (G) applies to the extent thereof." |
| Ordering against the percentage limits | n/a | The floor applies to contributions "otherwise allowable (without regard to this subparagraph)". So apply the percentage limits first, then the floor. In the common case (gifts below 60% of AGI), deduction = total gifts - 0.5% of AGI, not below zero. | 170(b)(1)(I) text above; draft Schedule A worksheet | Draft 2026 Schedule A instructions, Charitable Contribution Limitation Worksheet: "4. Add lines 1, 2, and 3 [cash, noncash, carryover] ... 5. Enter the amount from Form 1040 or 1040-SR, line 11b ... 6. Multiply line 5 by 0.5% (0.005). This is your 0.5% floor ... 7. Subtract line 6 from line 4. ... If zero or less, enter -0-." |
| Carryover of the amount disallowed by the floor | n/a | Generally lost. It carries forward only if that year's gifts also exceed a percentage limit (so some carryover exists anyway). In that case the disallowed amount is added to the carryover. | 170(d)(1)(C); draft Schedule A instructions line 15 | 170(d)(1)(C)(i): "the applicable carryover rule shall be applied by increasing the excess determined under such applicable carryover rule for the contribution year ... by the amount attributable to the charitable contributions to which such rule applies which is not allowed as a deduction for the contribution year by reason of subsection (b)(1)(I)." IRS draft: "Contributions disallowed by the 0.5% floor are permanently lost, unless your contributions for this year exceed other deduction limitation amounts." |
| Where on the form | n/a | Draft 2026 Schedule A: line 11 cash, line 12 noncash, line 13 = worksheet result, line 14 carryover, line 15 total. The draft instructions number the result as line 15 (see AMBIGUITIES). | https://www.irs.gov/pub/irs-dft/f1040sa--dft.pdf | "13 Enter the amount from line 6 of the Charitable Contribution Limitation Worksheet ... 14 Carryover from prior year ... 15 Add lines 13 and 14" |

### F4. NEW cap on the tax benefit of itemized deductions (section 68 as amended)

| Item | 2025 | 2026 | Source | Verbatim quote |
|---|---|---|---|---|
| Rule | None. The old section 68 ("Pease") was suspended for 2018-2025. | Itemized deductions are reduced by 2/37 of the lesser of (1) total itemized deductions, or (2) taxable income (computed without section 68) plus itemized deductions, minus the start of the 37% bracket. Applies to "taxable years beginning after December 31, 2025". | https://www.law.cornell.edu/uscode/text/26/68 ; PLAW-119publ21 sec. 70111 | "the amount of the itemized deductions otherwise allowable for the taxable year (determined without regard to this section) shall be reduced by 2/37 of the lesser of (1) such amount of itemized deductions, or (2) so much of the taxable income of the taxpayer for the taxable year (determined without regard to this section and increased by such amount of itemized deductions) as exceeds the dollar amount at which the 37 percent rate bracket under section 1 begins with respect to the taxpayer." |
| Ordering | n/a | Applied last, after every other limit (SALT cap, 0.5% floor, percentage limits) | 68(b) | "This section shall be applied after the application of any other limitation on the allowance of any itemized deduction." |
| MFJ threshold (start of 37% bracket) | n/a (37% bracket starts at $751,600) | $768,700 | Rev. Proc. 2025-32 sec. 4.01 Table 1: https://www.irs.gov/pub/irs-drop/rp-25-32.pdf ; draft Schedule A instructions | "• $768,700 if married filing jointly or qualifying surviving spouse." |
| IRS worksheet form | n/a | IRS uses 5.4% as the multiplier (2/37 = 0.054054...). Test value for (2): Form 1040 line 11b minus lines 13a and 13b (Schedule 1-A deductions and the qualified business income deduction). | Draft Schedule A instructions, "Itemized Deduction Worksheet - Line 18" | "1. Enter the total of the amounts from Schedule A, lines 4, 7, 10, 15, 16, and 17z ... 4. Subtract line 3 from line 2 ... 5. Enter $768,700 if married filing jointly ... 6. ... Subtract line 5 from line 4 ... 7. Enter the smaller of line 1 or line 6 ... 8. Multiply line 7 by 5.4% (0.054) ... 9. Total itemized deductions. Subtract line 8 from line 1." |
| Effect on a donation | n/a | For a couple fully in the reduced range, each $1 of donation that survives the floor adds $35/37 of deduction, worth 37% x 35/37 = 35 cents of tax | derived from 68(a) | (arithmetic, see Example D) |

### F5. Itemize vs standard, the SALT cap, brackets (inputs the calculator needs)

| Item | 2025 | 2026 | Source | Verbatim quote |
|---|---|---|---|---|
| MFJ standard deduction | $31,500 (raised by Pub. L. 119-21 from Rev. Proc. 2024-40's $30,000) | $32,200 | 2025 Form 1040 instructions: https://www.irs.gov/pub/irs-pdf/i1040gi.pdf ; Rev. Proc. 2025-32 sec. 3 and 4.14 | i1040 (2025): "• $31,500-Married filing jointly or Qualifying surviving spouse." RP 2025-32 sec. 3 also restates 2025 as "$31,500" and says "section 2.15(1) of Rev. Proc. 2024-40 is removed". RP 2025-32 sec. 4.14: "Married Individuals Filing Joint Returns and Surviving Spouses (§ 1(j)(2)(A)) $32,200" |
| SALT cap (MFJ) | $40,000, reduced by 30% of modified AGI over $500,000, but never below $10,000 | $40,400, reduced by 30% of modified AGI over $505,000, never below $10,000 | 2025 Schedule A instructions: https://www.irs.gov/pub/irs-pdf/i1040sca.pdf ; draft 2026 Schedule A instructions; PLAW-119publ21 sec. 70120 (164(b)(7)) | 2025: "has increased to $40,000 ... reduced if your modified adjusted gross income is more than $500,000 ... but will not be reduced below $10,000". 2026 draft: "has increased to $40,400 ... more than $505,000 ... will not be reduced below $10,000". Worksheet: "7. Multiply line 6 by 30% (0.30)". |
| Itemize decision | Itemize if Schedule A total > $31,500 | Itemize if Schedule A total (after the floor and section 68) > $32,200 + the 170(p) amount the couple would get as non-itemizers (up to $2,000) | 2025 Schedule A instructions; draft 2026 Schedule A instructions line 19 tip | 2025: "In most cases, your federal income tax will be less if you take the larger of your itemized deductions or your standard deduction." 2026 draft: "Be sure to consider the charitable contribution deduction for non-itemizers on Form 1040 or 1040-SR, line 12f, when deciding whether to itemize." |
| Value of a donation | Donation deduction only "counts" for the part of total itemized that exceeds $31,500 | The benefit equals max(itemized total with donation, 32,200 + 170(p) amount) minus max(itemized total without donation, 32,200 + 170(p) amount without donation). | derived | (see examples) |
| MFJ brackets (taxable income) | 10% to $23,850; 12% to $96,950; 22% to $206,700; 24% to $394,600; 32% to $501,050; 35% to $751,600; 37% above | 10% to $24,800; 12% to $100,800; 22% to $211,400; 24% to $403,550; 32% to $512,450; 35% to $768,700; 37% above | Rev. Proc. 2024-40 sec. 3.01 Table 1: https://www.irs.gov/pub/irs-drop/rp-24-40.pdf ; Rev. Proc. 2025-32 sec. 4.01 Table 1 | 2025: "Over $751,600 $202,154.50 plus 37% of the excess over $751,600". 2026: "Over $768,700 $206,583.50 plus 37% of the excess over $768,700". |

### F6. Substantiation
Out of scope. Gifts of $250 or more need a written acknowledgment, and non-cash gifts over $500 need Form 8283. The 2025 Schedule A line 11 and 12 captions say: "If you made any gift of $250 or more, see instructions ... You must attach Form 8283 if over $500".

---

## NEW YORK (nonresident, IT-203 + IT-196)

| Item | 2025 | 2026 | Source | Verbatim quote |
|---|---|---|---|---|
| Which federal rules NY follows | NY itemized deductions are "freestanding" and follow the federal Internal Revenue Code as it stood just before Pub. L. 115-97 (TCJA). For charitable lines 16-18, though, IT-196 tells filers to copy federal Schedule A lines 11-13, or to compute them "as if" using the 2025 federal Schedule A instructions. | No 2026 IT-196 has been published yet (tax.ny.gov 2026 URLs returned 404 on 2026-12-09). The statute's pre-TCJA freeze would not import the 2026 floor or the non-itemizer deduction (see below). | NY Tax Law 615(a): https://www.nysenate.gov/legislation/laws/TAX/615 ; IT-196-I (2025): https://www.tax.ny.gov/pdf/2025/inc/it196i_2025.pdf ; NY tax expenditure report: https://www.tax.ny.gov/data/stats/ter/fiscal-year27/personal-income-tax.htm | 615(a): "as such deductions existed immediately prior to the enactment of Public Law 115-97". Tax expenditure report: "New York itemized deductions are freestanding and represent federal law as it existed for tax year 2017." IT-196-I line 16: "If you claimed an itemized deduction for gifts to charity by cash or check on your federal income tax return, enter the amount from federal Schedule A, line 11. If you did not ..., calculate the amount to enter on line 16 of Form IT-196 as if you had, using the 2025 instructions for federal Schedule A." |
| Does NY adopt the 2026 federal 0.5% floor? | n/a | No NY guidance found. Under 615(a) the answer should be no (the floor is a post-TCJA IRC change). The 2026 federal Schedule A line 11 is the gross cash amount before the floor, so copying line 11 also carries no floor. Treat as UNVERIFIED until the 2026 IT-196-I is published. | 615(a); draft 2026 federal Schedule A | see above |
| Does NY adopt the 170(p) non-itemizer deduction? | n/a | No mechanism exists. NY's standard deduction is a flat table amount ($16,050 MFJ for 2025), and IT-196 has no line for a non-itemizer gift. UNVERIFIED for 2026. | IT-203-I (2025): https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf | Standard deduction table: "Married filing joint return ... 16,050" |
| NY decoupling from Pub. L. 119-21 | The 2026-27 NY budget decoupled only from the depreciation for "qualified production property" and from research and experimental expenditures. No charitable item. A separate 2026-27 proposal keeps the NY deduction for gifts to groups whose 501(c)(3) status the IRS revokes for reasons unrelated to their mission. | same | N-26-1: https://www.tax.ny.gov/forms/n-notices/n-26-1.htm ; https://www.tax.ny.gov/data/stats/ter/fiscal-year27/executive-budget-tax-expenditure-proposals.htm | N-26-1: "The 2026-2027 New York State Budget decoupled from federal accelerated depreciation for qualified production property and from the federal treatment of research and experimental expenditures". Proposal: "This proposal would retain the state deductibility of certain charitable contributions to entities that lose their Internal Revenue Code §501(c)(3) federal tax-exempt status." |
| Percentage limits NY uses | Ambiguous. 615(a) freezes the IRC before TCJA, which had a 50% cash limit. NY's own expenditure report and the line 16 instruction (copy federal Schedule A) point to 60%. Matters only if donations exceed 50% of AGI. | same (UNVERIFIED) | expenditure report | "Taxpayers may subtract from federal adjusted gross income contributions made to qualified organizations, up to a limit of 60 percent of their adjusted gross income." |
| Lines | IT-196 line 16 cash, 17 non-cash, 18 carryover, 19 = add lines 16, 17, 18. Line 40 total (with the old "Pease" worksheet). Line 41 subtracts state/local income taxes. Line 45 = 42+43+44. Line 46 high-income adjustment. Line 47 after adjustment. Line 49 goes to IT-203 line 33. | expect same | IT-196 (2025): https://www.tax.ny.gov/pdf/2025/inc/it196_2025_fill_in.pdf | "19 Add lines 16, 17, and 18"; "49 New York State itemized deduction (add lines 47 and 48; enter on Form IT-201, line 34 or Form IT-203, line 33)" |
| Old federal "Pease" limit (line 40 worksheet) | Applies if federal AGI (IT-203 line 19, Federal column) > $408,850 MFJ. Reduction = smaller of 80% x (line 1 - line 2) or 3% x (AGI - $408,850). Line 1 includes charity (line 19); line 2 does not (except line 16a). | 2026 threshold not published | IT-196-I (2025) p. 18 | "6 Enter $408,850 if married filing jointly ... 8 Multiply line 7 by 3% (.03) 9 Enter the smaller of line 4 or line 8 10 Total itemized deductions. Subtract line 9 from line 1." |
| High-income reduction, NYAGI $100,000-$475,000 (Worksheet 3) | For MFJ the threshold is $200,000. Line 46 = min(NYAGI - 200,000, 50,000) / 50,000 x 25% x line 45. | expect same | IT-196-I (2025) p. 20 (filing-status numbers read from the rendered page image) | "2 Filing status ① or ③ enter $100,000 or filing status ④ enter $150,000, or filing status ② or ⑤ enter $200,000 ... 4 Enter the lesser of line 3 or $50,000 5 Divide line 4 by $50,000 and round to the fourth decimal place ... 6 Enter 25% (.25) of line 45 7 Multiply line 5 by line 6." |
| NYAGI $475,000-$525,000 (Worksheet 4) | Line 46 = 25% x line 45 + [min(NYAGI - 475,000, 50,000) / 50,000] x 25% x line 45 | expect same | IT-196-I (2025) p. 20 | "1 Enter the excess of NYAGI over $475,000 (cannot exceed $50,000) 2 Divide line 1 by $50,000 ... 3 Enter 25% (.25) of line 45 4 Multiply line 2 by line 3 5 Add lines 3 and 4" |
| NYAGI $525,000-$1,000,000 | Line 46 = 50% x line 45 | expect same | IT-196-I (2025) p. 20 | "more than $525,000 but not more than $1,000,000, enter 50% (.50) of line 45 on line 46" |
| NYAGI over $1M up to $10M | Line 47 = 50% of line 19 (charity only; every other itemized deduction drops to zero) | Same. Statute 615(g)(1) covers years "after two thousand twenty-four". | IT-196-I (2025) p. 21; 615(g)(1) | IT-196-I: "more than $1,000,000, but not more than $10,000,000, enter 50% of line 19". 615(g)(1): "With respect to an individual whose New York adjusted gross income is over one million dollars, the New York itemized deduction shall be an amount equal to fifty percent of any charitable contribution deduction allowed under section one hundred seventy ... for taxable years beginning in two thousand nine or after two thousand twenty-four." |
| NYAGI over $10M | Line 47 = 25% of line 19 | Same (statute runs to years "ending before two thousand thirty") | IT-196-I (2025) p. 21; 615(g)(2) | "more than $10,000,000, enter 25% of line 19." 615(g)(2): "over ten million dollars, the New York itemized deduction shall be an amount equal to twenty-five percent of any charitable contribution deduction ... ending before two thousand thirty." |
| NYAGI for a nonresident | NYAGI used in lines 46-47 = IT-203 line 32 = line 31 Federal amount column (all-source income, not just NY income) | expect same | IT-203 (2025): https://www.tax.ny.gov/pdf/2025/inc/it203_2025_fill_in.pdf | "32 Enter the amount from line 31, Federal amount column" |
| How the deduction reaches a nonresident's tax | IT-203 line 33 (deduction) lowers taxable income and the "base tax" on all income. Allocated NY tax = base tax x income percentage (NY-source NYAGI / federal-column NYAGI). So the donation's NY value = (base tax drop) x income percentage. | expect same | IT-203 (2025) lines 44-46; IT-203-I line 45 | "44 Base tax ... 46 Allocated New York State tax (multiply line 44 by the decimal on line 45)". IT-203-I: "To calculate your income percentage, divide the amount from line 31 in the New York State amount column by the amount from line 31 in the Federal amount column." |
| Non-NY charities allowed for a nonresident? | Yes, in my reading. IT-196 is titled "Resident, Nonresident, and Part-Year Resident Itemized Deductions". The charitable lines copy the federal Schedule A amount with no NY-location test, and NY's limits reference "any charitable contribution deduction allowed under section one hundred seventy". No source says this outright (see UNVERIFIED). | same | IT-196-I (2025) title and line 16; 615(g) | see above |
| Itemize on NY while taking the federal standard deduction? | Yes | expect same | NY tax expenditure report; IT-196-I line 16 | "Taxpayers may itemize deductions on their state returns irrespective of actions taken on their federal returns." IT-196-I: "If you did not claim an itemized deduction for gifts to charity on your federal income tax return, calculate the amount ... as if you had". |
| NY itemize vs standard | Take the larger of IT-196 line 49 and the NY standard deduction ($16,050 MFJ in 2025) | 2026 standard deduction not checked | IT-203-I (2025) line 33 | "For a greater tax benefit, enter the larger of these amounts on line 33". |
| NY SALT treatment (affects whether NY itemizing wins) | NY subtracts state and local income taxes (line 41, item A). Property taxes are not capped for NY. | expect same | IT-196-I (2025) p. 2, 19 | "Your New York State itemized deduction for state and local taxes you paid is not subject to this federal limit". Line 41 A: "State and local income taxes (or general sales tax, if applicable) from Form IT-196, line 5". |

---

## NEW JERSEY (NJ-1040)

| Item | 2025 | 2026 | Source | Verbatim quote |
|---|---|---|---|---|
| Charitable deduction under the Gross Income Tax | None | None | NJ Division of Taxation, "OBBBA charitable contribution deduction" (last updated 12/01/25): https://www.nj.gov/treasury/taxation/cbt/obbba-charitable-contribution-deduction.shtml | Under the Gross Income Tax Act "there is no provision similar to the Federal Internal Revenue Code allowing charitable deductions." "Therefore, there are no changes for Gross Income Tax purposes." |
| Deductions NJ does allow (lines 30-37c) | Exemptions, medical (>2% of gross income), alimony, qualified conservation contribution of NJ land, Health Enterprise Zone, alternative business calculation, organ/bone marrow donation expenses, NJBEST / NJCLASS / tuition. No cash-donation line. | same list | 2025 NJ-1040 instructions: https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf ; 2026: https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf | Line 33: "Enter any qualified contribution you made of real property (land) in New Jersey for conservation purposes (e.g., protection of natural habitat, farmland, forest, or open space). The deduction is the amount of the contribution allowed as a deduction in calculating your taxable income for federal purposes." |
| Return check-off "Charitable Contributions" lines 70-77 | These are voluntary gifts of the refund, not deductions | same | same | "The amount you donate will reduce your refund or increase your balance due." |
| Credits tied to donations for individuals | None found. NJ-1040 credits are: COJ (taxes paid to other jurisdictions), Sheltered Workshop, Gold Star Family Counseling, employer of organ donor, property tax credit, EITC, child and dependent care, child tax credit, Wounded Warrior Caregivers. | same | 2025 NJ-1040 instructions lines 44-49, 56-65 | (credit headings as listed) |
| P.L. 2018, c.11 | A property-tax law, not an income-tax deduction. Towns, counties and school districts could set up "charitable funds", and a donation earns a property tax credit of 90% of the gift (C.54:4-66.9). It also amended the NJ property tax deduction (C.54A:3A-17) to count that credit as property tax paid. No income-tax charitable deduction. I did not check whether any local fund is active today. | same (statute status not re-verified) | https://pub.njleg.gov/bills/2018/PL18/11_.HTM | "The credit shall be equal to 90 percent of the amount of local charitable donations contributed on behalf of the owners specified local real property to a charitable fund established pursuant to section 2 of P.L.2018, c.11". C.54A:3A-17: "shall be allowed a deduction from gross income for the amount of property tax credit as defined in section 1 of P.L.2018, c.11 ... plus property taxes". |

Calculator rule for NJ: a cash donation changes NJ tax by $0. One indirect effect exists: the NJ credit for taxes paid to NY depends on NY tax, so a lower NY tax lowers the NJ credit. See AMBIGUITIES.

---

## Worked federal examples: $10,000 cash gift to a public charity (not a DAF), MFJ, W-2 only

Shared assumptions: AGI = W-2 wages, no Schedule 1-A or qualified business income deduction, no other credits, no AMT. Tax comes from the Rev. Proc. rate tables above. All taxable incomes are over $100,000, so the rate schedule applies, not the tax table. "Other itemized" means SALT after the cap plus mortgage interest.

Tax functions:
- 2025: T25(x) = for x in ($96,950, $206,700]: 11,157 + 22%(x - 96,950); in ($206,700, $394,600]: 35,302 + 24%(x - 206,700); over $751,600: 202,154.50 + 37%(x - 751,600).
- 2026: T26(x) = for x in ($100,800, $211,400]: 11,600 + 22%(x - 100,800); in ($211,400, $403,550]: 35,932 + 24%(x - 211,400); over $768,700: 206,583.50 + 37%(x - 768,700).

### Example A: standard-deduction couple
AGI $150,000. Other itemized $14,000.

2025:
1. Without the gift: itemized 14,000 < std 31,500, so take the standard deduction. TI = 150,000 - 31,500 = 118,500. Tax = 11,157 + 0.22 x 21,550 = 15,898.
2. With the gift: itemized = 14,000 + 10,000 = 24,000 < 31,500, so still standard. TI = 118,500. Tax = 15,898.
3. **Saving: $0.**

2026:
1. Without: itemized 14,000 vs 32,200 + 0 → standard. TI = 117,800. Tax = 11,600 + 0.22 x 17,000 = 15,340.
2. With: floor = 0.5% x 150,000 = 750. Itemized option = 14,000 + (10,000 - 750) = 23,250. Non-itemizer option = 32,200 + min(10,000, 2,000) = 34,200. Take the non-itemizer option. TI = 150,000 - 34,200 = 115,800 (AGI stays 150,000). Tax = 11,600 + 0.22 x 15,000 = 14,900.
3. **Saving: $440** (= 2,000 x 22%).

### Example B: already itemizing well above the standard deduction
AGI $300,000. SALT paid $45,000; capped at $40,000 (2025) / $40,400 (2026), with modified AGI under the phase-down threshold. Mortgage interest $15,000.

2025:
1. Without: itemized = 40,000 + 15,000 = 55,000 > 31,500. TI = 245,000. Tax = 35,302 + 0.24 x 38,300 = 44,494.
2. With: itemized 65,000. TI = 235,000. Tax = 35,302 + 0.24 x 28,300 = 42,094.
3. **Saving: $2,400** (= 10,000 x 24%).

2026:
1. Without: itemized = 40,400 + 15,000 = 55,400 > 32,200. TI = 244,600. Tax = 35,932 + 0.24 x 33,200 = 43,900.
2. With: floor = 0.5% x 300,000 = 1,500. Allowed gift = 8,500. Itemized = 63,900. Section 68 test: 300,000 < 768,700, so no cut. This beats 32,200 + 2,000. TI = 236,100. Tax = 35,932 + 0.24 x 24,700 = 41,860.
3. **Saving: $2,040** (= 8,500 x 24%).

### Example C: at the boundary
AGI $200,000. Other itemized $28,000: under the standard deduction alone, over it with the gift.

2025:
1. Without: 28,000 < 31,500 → standard. TI = 168,500. Tax = 11,157 + 0.22 x 71,550 = 26,898.
2. With: itemized 38,000 > 31,500 → itemize. TI = 162,000. Tax = 11,157 + 0.22 x 65,050 = 25,468.
3. **Saving: $1,430**. Only 6,500 of the 10,000 counts: 38,000 - 31,500 = 6,500, x 22%.

2026:
1. Without: standard 32,200 (no gift, so 170(p) = 0). TI = 167,800. Tax = 11,600 + 0.22 x 67,000 = 26,340.
2. With: floor = 1,000. Itemized = 28,000 + 9,000 = 37,000. Non-itemizer option = 34,200. Itemize (37,000). TI = 163,000. Tax = 11,600 + 0.22 x 62,200 = 25,284.
3. **Saving: $1,056** (= (37,000 - 32,200) x 22% = 4,800 x 22%).
   - Break-even check: itemizing wins only when other itemized + (gift - 0.5% AGI) > 32,200 + min(cash gift, 2,000).

### Example D: top bracket
AGI $1,200,000. SALT paid $60,000. Mortgage interest $30,000.

2025:
1. SALT cap = max(10,000, 40,000 - 30% x (1,200,000 - 500,000)) = max(10,000, -170,000) = 10,000. Other itemized = 40,000.
2. Without: TI = 1,160,000. Tax = 202,154.50 + 0.37 x 408,400 = 353,262.50.
3. With: itemized 50,000. TI = 1,150,000. Tax = 202,154.50 + 0.37 x 398,400 = 349,562.50.
4. **Saving: $3,700** (= 10,000 x 37%).

2026:
1. SALT cap = max(10,000, 40,400 - 30% x (1,200,000 - 505,000)) = 10,000. Other itemized = 40,000.
2. Without the gift:
   - Section 68 line (2) = (1,200,000 - 40,000) + 40,000 - 768,700 = 431,300.
   - Lesser of 40,000 and 431,300 = 40,000.
   - Cut = 2/37 x 40,000 = 2,162.16, so itemized = 37,837.84.
   - TI = 1,162,162.16. Tax = 206,583.50 + 0.37 x 393,462.16 = 352,164.50.
3. With the gift:
   - Floor = 0.5% x 1,200,000 = 6,000, so the allowed gift = 4,000 and itemized before section 68 = 44,000.
   - Cut = 2/37 x min(44,000, 431,300) = 2,378.38, so itemized = 41,621.62. This beats 34,200, so itemize.
   - TI = 1,158,378.38. Tax = 206,583.50 + 0.37 x 389,678.38 = 350,764.50.
4. **Saving: $1,400.00** (= 4,000 x 35/37 x 37% = 4,000 x 35%).
   - Using the IRS 5.4% worksheet instead of 2/37: cuts are 2,160 and 2,376, tax 352,163.70 vs 350,763.62, saving $1,400.08.

| Example | 2025 saving | 2026 saving | Why 2026 differs |
|---|---|---|---|
| A standard | $0 | $440 | $2,000 non-itemizer deduction |
| B itemizer | $2,400 | $2,040 | 0.5% floor ($1,500) lost |
| C boundary | $1,430 | $1,056 | higher standard deduction + $1,000 floor |
| D top bracket | $3,700 | $1,400 | $6,000 floor + 2/37 cut (35% effective rate) |

---

## UNVERIFIED

1. NY 2026 treatment (no 2026 IT-196 or IT-196-I published as of 2026-12-09; tax.ny.gov 2026 paths returned 404). Not confirmed:
   - that NY ignores the 0.5% floor and has no non-itemizer deduction;
   - the 2026 NY Pease threshold (2025: $408,850 MFJ);
   - the 2026 NY standard deduction.
2. That a nonresident may deduct gifts to non-NY charities. The conclusion comes from the absence of any location test in IT-196-I and 615(g); no source states it outright.
3. Whether NY applies the pre-TCJA 50% cash limit or the federal 60% limit (sources conflict; see AMBIGUITIES).
4. Federal AMT interaction: not researched.
5. Whether any NJ municipality still runs a P.L. 2018, c.11 charitable fund, and how the federal deduction treats such gifts. IRS rules on state tax credits for charitable gifts were not fetched.
6. The 2026 IRS documents used are drafts (Schedule A, Schedule A instructions, Form 1040 instructions, `irs-dft`), except Form 1040 (2026) from `irs-pdf`, which carries no draft marking. Final versions may renumber lines.
7. The final 2026 Pub. 526 was not reviewed. A draft exists at https://www.irs.gov/pub/irs-dft/p526--dft.pdf; it was downloaded but not read for this report.

## AMBIGUITIES / DECISIONS THE CALCULATOR AUTHOR MUST MAKE

1. **Section 68 precision:** use the exact 2/37 (statute) or the IRS 5.4% (draft worksheet). Recommend 2/37 for the engine and a test that accepts a cent-level difference. Pick one and document it.
2. **The 0.5% floor and carryovers:** the draft worksheet includes the prior-year carryover in the total before subtracting the floor. The draft form and draft instructions also disagree on line numbers (form line 13 says "line 6 of the worksheet", which is the floor itself; the instructions call the result line 15). If the calculator has no carryover input, deduction = max(0, min(gifts, percentage limits) - 0.5% x AGI).
3. **Floor-disallowed carryover:** only relevant when gifts exceed a percentage limit (over 60% of AGI for cash). Recommend: cap the donation input at 60% of AGI or warn, and do not model carryovers.
4. **2026 itemize decision:** compare final itemized (after the floor and section 68) against standard + min(eligible cash gift, 2,000). Ask the user whether the cash went to a DAF or a supporting organization. Those gifts are excluded from 170(p) but still count when itemizing.
5. **NY charitable percentage limit:** 50% (statute freeze before TCJA) or 60% (NY expenditure report, federal line copy). Only matters above 50% of AGI. Recommend 60% with a note.
6. **NY 2026:** until the 2026 IT-196-I exists, recommend the 2025 NY mechanics with the gross gift (no floor) and the 2025 dollar thresholds, flagged as provisional.
7. **NY value for a nonresident:**
   - The deduction lowers base tax computed on all income, then scales by the income percentage.
   - For NYAGI over $107,650, the NY tax computation worksheets (recapture of lower brackets) also apply. Model the full base-tax function. Do not use a marginal-rate shortcut.
8. **NJ indirect effect:** the NJ credit for taxes paid to NY (Schedule NJ-COJ) is capped by NY tax and by the NJ tax on that income. A donation that lowers NY tax can lower the NJ credit and raise NJ tax. The calculator must run the full NY then NJ chain, not just add the federal and NY savings.
9. **SALT input:** the NY nonresident tax and NJ resident tax enter federal Schedule A line 5a. A donation that changes NY or NJ tax could change federal SALT in a later year (paid basis), not the same year. Recommend ignoring this.

## TEST CASES

Federal (MFJ, $10,000 cash to a public charity, inputs as in the examples):

| ID | Year | AGI | Other itemized (after SALT cap) | Gift | Expected deduction used | Expected TI | Expected tax | Expected saving vs no gift |
|---|---|---|---|---|---|---|---|---|
| F-A25 | 2025 | 150,000 | 14,000 | 10,000 | std 31,500 | 118,500 | 15,898.00 | 0 |
| F-A26 | 2026 | 150,000 | 14,000 | 10,000 | std 32,200 + 170(p) 2,000 | 115,800 | 14,900.00 | 440.00 |
| F-A26-DAF | 2026 | 150,000 | 14,000 | 10,000 to DAF | std 32,200 + 0 | 117,800 | 15,340.00 | 0 |
| F-B25 | 2025 | 300,000 | 55,000 | 10,000 | itemized 65,000 | 235,000 | 42,094.00 | 2,400.00 |
| F-B26 | 2026 | 300,000 | 55,400 | 10,000 | itemized 63,900 (floor 1,500) | 236,100 | 41,860.00 | 2,040.00 |
| F-C25 | 2025 | 200,000 | 28,000 | 10,000 | itemized 38,000 | 162,000 | 25,468.00 | 1,430.00 |
| F-C26 | 2026 | 200,000 | 28,000 | 10,000 | itemized 37,000 (floor 1,000) | 163,000 | 25,284.00 | 1,056.00 |
| F-D25 | 2025 | 1,200,000 | 40,000 | 10,000 | itemized 50,000 | 1,150,000 | 349,562.50 | 3,700.00 |
| F-D26 | 2026 | 1,200,000 | 40,000 | 10,000 | itemized 41,621.62 (floor 6,000; section 68 cut 2,378.38) | 1,158,378.38 | 350,764.50 | 1,400.00 (1,400.08 with 5.4%) |
| F-FLOOR | 2026 | 200,000 | 50,000 | 1,000 | itemized 50,000 (gift fully under the 1,000 floor) | 150,000 | same as no gift | 0 |
| F-170p-CAP | 2026 | 80,000 | 0 | 1,500 cash | std 32,200 + 1,500 | 46,300 | 2,480 + 12% x 21,500 = 5,060.00 (rate-schedule value; the IRS tax table for taxable income under $100,000 uses $50 bands and may differ by a few dollars) | 1,500 x 12% = 180.00 |

NY IT-196 deduction-line tests (2025, MFJ, NYAGI = federal-column NYAGI, couple already itemizing in NY; the gift raises IT-196 line 19 and line 45 by 10,000):

| ID | NYAGI | Expected line 46 rule | Expected change in line 47 from a 10,000 gift |
|---|---|---|---|
| NY-1 | 180,000 | none (under 200,000 MFJ) | +10,000 |
| NY-2 | 300,000 | Worksheet 3: min(100,000, 50,000)/50,000 = 1.0000; 25% of line 45 | +7,500 |
| NY-3 | 225,000 | Worksheet 3: 25,000/50,000 = 0.5000; 12.5% | +8,750 |
| NY-4 | 500,000 | Worksheet 4: 25% + (25,000/50,000) x 25% = 37.5% | +6,250 (also check the line 40 old-Pease worksheet, since federal AGI > 408,850) |
| NY-5 | 700,000 | 50% of line 45 | +5,000 (plus line 40 old-Pease effect) |
| NY-6 | 1,200,000 | line 47 = 50% of line 19 | +5,000 (all non-charity itemized = 0) |
| NY-7 | 12,000,000 | line 47 = 25% of line 19 | +2,500 |
| NY-8 | any | federal standard deduction taken | NY itemized still allowed; compare line 49 vs 16,050 |

NJ:

| ID | Year | Input | Expected |
|---|---|---|---|
| NJ-1 | 2025, 2026 | any cash donation | NJ taxable income unchanged; NJ tax changes only through the credit for taxes paid to NY |
