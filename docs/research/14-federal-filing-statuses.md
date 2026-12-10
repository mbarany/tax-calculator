# 14. Federal rules by filing status: Single, Head of household, Married filing separately (2025 and 2026)

Researched 2026-12-10. Every quote below was fetched in this session (curl with a generic client, PDFs converted to text with pypdf) from the URL given with its source number. Quotes are verbatim except: line breaks and hyphenation removed, and the em dash of the original written as " - " (house rule: no em dashes). Joint (MFJ) values are repeated only for comparison; their full treatment stays in files 01, 05, 07, 08, 09 and 12.

Abbreviations used only in tables: S = Single, HoH = Head of household, MFS = Married filing separately, MFJ = Married filing jointly. "Arith" = my arithmetic from quoted inputs. "Verified" = reproduced by script against every row of an official table this session.

## Answer

1. **Rates.** Four separate rate schedules (S1 Tables 2 to 4 for 2025, S2 section 4.01 for 2026). Single and MFS are identical up to the 35% bracket; MFS's 37% bracket starts at half the joint amount ($375,800 in 2025, $384,350 in 2026), not at the single amount ($626,350, $640,600). HoH has its own breakpoints at every level. The $100,000 Tax Table rule is the same for every status; the Tax Computation Worksheet has one section per status (A Single, B MFJ, C MFS, D HoH). All 2,062 rows of the 2025 and 2026 Tax Tables, in all four columns, equal round-half-up(rate schedule at the row midpoint): 0 mismatches (verified this session).
2. **Standard deduction.** 2025 after Public Law 119-21: S $15,750, HoH $23,625, MFS $15,750, MFJ $31,500 (the $15,000 / $22,500 / $15,000 / $30,000 in Rev. Proc. 2024-40 were removed). 2026: S $16,100, HoH $24,150, MFS $16,100, MFJ $32,200. MFS: standard deduction is **zero** if the other spouse itemizes.
3. **Itemized.** SALT cap for MFS is half: $20,000 (2025) / $20,200 (2026), phase-down threshold half ($250,000 / $252,500), floor half ($5,000). The worksheet reduces the full $40,000 by 30% of the excess over the half threshold, floors at $10,000, **then halves**, so for MFS the cap falls 15 cents per dollar and reaches $5,000 at MAGI $350,000 (2025) or about $353,833 (2026). Single and HoH use the full joint-sized cap ($40,000 / $40,400) and threshold ($500,000 / $505,000). Mortgage debt limit for MFS: $375,000 (post-2017 debt). 2026 top-bracket limitation (5.4% reduction) starts at S/HoH $640,600, MFS $384,350, MFJ $768,700. 2026 non-itemizer cash donation deduction: $1,000 for S, HoH, MFS; $2,000 MFJ. 0.5% floor and 60% cash limit do not vary by status.
4. **Child tax credit.** $2,200 per child, $500 other dependent, refundable up to $1,700 per child, in both years and all statuses. Phase-out starts at $400,000 MFJ, $200,000 every other status (including MFS and HoH). When parents file separately, only one parent can claim a given child (tiebreaker: longer residence, then higher AGI).
5. **Child and dependent care.** MFS generally cannot take the credit, unless "considered unmarried" (lived apart the last 6 months, home was qualifying person's main home over half the year, paid over half the cost of the home). Expense caps $3,000 / $6,000 for everyone. Single, HoH and qualifying MFS use only their own earned income as the earned income limit. Dependent care FSA exclusion: $5,000 (2025) / $7,500 (2026); $2,500 / $3,750 for MFS who must use the spouse's earned income. 2026 credit percentage: 50% falling to 35% for all, then to 20% using $2,000 steps over $75,000 (non-joint) instead of $4,000 steps over $150,000 (joint); 20% floor reached above $103,000 non-joint vs $206,000 joint.
6. **Earned income credit.** Single and HoH share one set of parameters (lower phase-out thresholds than joint). MFS is barred except under the separated-spouse rule, which **requires a qualifying child** living with the filer over half the year; a qualifying MFS filer uses the Single/HoH column.
7. **AMT.** Exemption: Single and HoH $88,100 (2025) / $90,100 (2026); MFS $68,500 / $70,100; MFJ $137,000 / $140,200. Phase-out start: S/HoH and MFS $626,350 (2025), $500,000 (2026); MFJ $1,252,700 / $1,000,000. Phase-out rate 25% (2025), 50% (2026). 28% rate starts at $239,100 / $244,500 for every status except MFS ($119,550 / $122,250). MFS also adds an extra amount to AMTI above the exemption-zero point.
8. **NIIT and Additional Medicare Tax.** Statutory, not indexed: $250,000 MFJ, $125,000 MFS, $200,000 Single and HoH. Employers withhold 0.9% only on wages over $200,000 from that employer regardless of status; Form 8959 credits what was withheld against the status-based liability.
9. **HSA.** Limits are per person and coverage type ($4,300 / $8,550 in 2025, $4,400 / $8,750 in 2026). Spouses with only self-only coverage each keep their own self-only limit. If either spouse has family coverage, both are treated as family and one family limit is split (equally unless they agree otherwise). Filing separately does not change this.
10. **Head of household** needs all of: unmarried or "considered unmarried" on December 31, paid more than half the cost of keeping up the home, and a qualifying person lived there more than half the year (a dependent parent need not live there).
11. **2026 basis.** Rates, standard deduction, capital gain breakpoints, AMT amounts, EIC amounts, CTC amounts: final Rev. Proc. 2025-32. Tax Table and Tax Computation Worksheet: Publication 1040 (2026) as posted on irs-pdf (proof dated 1-Dec-2026). Form 1040 (2026) and Schedule 8812 (2026) forms: final. SALT worksheet, 0.5% floor worksheet, 5.4% limitation worksheet, Form 2441 percentage table and FSA limit, Form 6251 and its MFS add-back, Form 8959, Form 8960 instructions, Form 8889 instructions: IRS **drafts**, each backed by statute text quoted below. Detail in "2026 basis by item".

## Sources and verbatim quotes

### S1. Rev. Proc. 2024-40 (2025 inflation adjustments, before Public Law 119-21)
https://www.irs.gov/pub/irs-drop/rp-24-40.pdf

Section 2.01 Tax Rate Tables (table headers and the four individual tables; the PDF prints Table 1 and Table 2 side by side, then Table 3 and Table 4):

> "TABLE 2 - Section 1(j)(2)(B) - Heads of Households ... If Taxable Income Is: The Tax Is: Not over $17,000 10% of the taxable income Over $17,000 but not over $64,850 $1,700 plus 12% of the excess over $17,000 Over $64,850 but not over $103,350 $7,442 plus 22% of the excess over $64,850 Over $103,350 but not over $197,300 $15,912 plus 24% of the excess over $103,350 Over $197,300 but not over $250,500 $38,460 plus 32% of the excess over $197,300 Over $250,500 but not over $626,350 $55,484 plus 35% of the excess over $250,500 Over $626,350 $187,031.50 plus 37% of the excess over $626,350"

> "TABLE 3 - Section 1(j)(2)(C) - Unmarried Individuals (other than Surviving Spouses and Heads of Households) ... Not over $11,925 10% of the taxable income Over $11,925 but not over $48,475 $1,192.50 plus 12% of the excess over $11,925 Over $48,475 but not over $103,350 $5,578.50 plus 22% of the excess over $48,475 Over $103,350 but not over $197,300 $17,651 plus 24% of the excess over $103,350 Over $197,300 but not over $250,525 $40,199 plus 32% of the excess over $197,300 Over $250,525 but not over $626,350 $57,231 plus 35% of the excess over $250,525 Over $626,350 $188,769.75 plus 37% of the excess over $626,350"

> "TABLE 4 - Section 1(j)(2)(D) - Married Individuals Filing Separate Returns ... Not over $11,925 10% of the taxable income Over $11,925 but not over $48,475 $1,192.50 plus 12% of the excess over $11,925 Over $48,475 but not over $103,350 $ 5,578.50 plus 22% of the excess over $48,475 Over $103,350 but not over $197,300 $17,651 plus 24% of the excess over $103,350 Over $197,300 but not over $250,525 $40,199 plus 32% of the excess over $197,300 Over $250,525 but not over $375,800 $57,231 plus 35% of the excess over $250,525 Over $375,800 $101,077.25 plus 37% of the excess over $375,800"

> (Table 1, joint, for comparison) "Not over $23,850 10% ... Over $23,850 but not over $96,950 ... Over $96,950 but not over $206,700 ... Over $206,700 but not over $394,600 ... Over $394,600 but not over $501,050 ... Over $501,050 but not over $751,600 ... Over $751,600 $202,154.50 plus 37% of the excess over $751,600"

Section 2.03:

> "Filing Status Maximum Zero Rate Amount Maximum15% Rate Amount Married Individuals Filing Joint Returns and Surviving Spouse $96,700 $600,050 Married Individuals Filing Separate Returns $48,350 $300,000 Heads of Household $64,750 $566,700 All Other Individuals $48,350 $533,400"

Section 2.05: "For taxable years beginning in 2025, the amount used in § 24(d)(1)(A) to determine the amount of credit under § 24 that may be refundable is $1,700."

Section 2.06 (earned income credit):

> "The threshold phaseout amounts and the completed phaseout amounts shown in the table below for taxpayers with all other filing statuses also apply to married taxpayers who are not filing a joint return and satisfy the special rules for separated spouses in § 32(d)."

> "Item One Two Three or More None Earned Income Amount $12,730 $17,880 $17,880 $8,490 Maximum Amount of Credit $4,328 $7,152 $8,046 $649 Threshold Phaseout Amount (Married Filing Jointly) $30,470 $30,470 $30,470 $17,730 Completed Phaseout Amount (Married Filing Jointly) $57,554 $64,430 $68,675 $26,214 Threshold Phaseout Amount (All other filing statuses) $23,350 $23,350 $23,350 $10,620 Completed Phaseout Amount (All other filing statuses) $50,434 $57,310 $61,555 $19,104"

> "the earned income tax credit is not allowed under § 32(i) if the aggregate amount of certain investment income exceeds $11,950."

Section 2.11 (AMT):

> "Joint Returns or Surviving Spouses $137,000 Unmarried Individuals (other than Surviving Spouses) $88,100 Married Individuals Filing Separate Returns $68,500 Estates and Trusts $30,700"

> "under § 55(b)(1), the excess taxable income above which the 28 percent tax rate applies is: Married Individuals Filing Separate Returns $119,550 All Other Taxpayers $239,100"

> "Threshold Phaseout Amount Complete Phaseout Amount Joint Returns or Surviving Spouses $1,252,700 $1,800,700 Unmarried Individuals (other than Surviving Spouses) $626,350 $978,750 Married Individuals Filing Separate Returns $626,350 $900,350"

Section 2.15(1) (removed by S2, kept here so nobody uses it): "Married Individuals Filing Joint Returns and Surviving Spouses (§ 1(j)(2)(A)) $30,000 Heads of Households (§ 1(j)(2)(B)) $22,500 Unmarried Individuals ... $15,000 Married Individuals Filing Separate Returns (§ 1(j)(2)(D)) $15,000"

Section 2.16: "the dollar limitation under § 125(i) on voluntary employee salary reductions for contributions to health flexible spending arrangements is $3,300."

### S2. Rev. Proc. 2025-32 (2026 inflation adjustments; modifies 2025 for Public Law 119-21)
https://www.irs.gov/pub/irs-drop/rp-25-32.pdf

Section 2.03: "the OBBBA amends § 24(h)(2) to provide that the maximum amount of child tax credit is $2,200 for any taxable year beginning in 2025."

Section 3.01 (2025 standard deduction, replaces S1 section 2.15(1)):

> "Section 63(c)(7) as amended by the OBBBA provides the standard deduction amounts under § 63(c)(2) for any taxable year beginning in 2025 as follows: ... Married Individuals Filing Joint Returns and Surviving Spouses (§ 1(j)(2)(A)) $31,500 Heads of Households (§ 1(j)(2)(B)) $23,625 Unmarried Individuals (other than Surviving Spouses and Heads of Households) (§ 1(j)(2)(C)) $15,750 Married Individuals Filing Separate Returns (§ 1(j)(2)(D)) $15,750 Accordingly, section 2.15(1) of Rev. Proc. 2024-40 is removed."

Section 4.01 (2026 tables; same side-by-side layout as S1):

> HoH: "Not over $17,700 10% of the taxable income Over $17,700 but not over $67,450 $1,770 plus 12% of the excess over $17,700 Over $67,450 but not over $105,700 $7,740 plus 22% of the excess over $67,450 Over $105,700 but not over $201,750 $16,155 plus 24% of the excess over $105,700 Over $201,750 but not over $256,200 $39,207 plus 32% of the excess over $201,750 Over $256,200 but not over $640,600 $56,631 plus 35% of the excess over $256,200 Over $640,600 $191,171 plus 37% of the excess over $640,600"

> Single (Table 3): "Not over $12,400 10% of the taxable income Over $12,400 but not over $50,400 $1,240 plus 12% of the excess over $12,400 Over $50,400 but not over $105,700 $5,800 plus 22% of the excess over $50,400 Over $105,700 but not over $201,775 $17,966 plus 24% of the excess over $105,700 Over $201,775 but not over $256,225 $41,024 plus 32% of the excess over $201,775 Over $256,225 but not over $640,600 $58,448 plus 35% of the excess over $256,225 Over $640,600 $192,979.25 plus 37% of the excess over $640,600"

> MFS (Table 4): "Not over $12,400 10% ... Over $12,400 but not over $50,400 $1,240 plus 12% ... Over $50,400 but not over $105,700 $5,800 plus 22% ... Over $105,700 but not over $201,775 $17,966 plus 24% of the excess over $105,700 Over $201,775 but not over $256,225 $41,024 plus 32% of the excess over $201,775 Over $256,225 but not over $384,350 $58,448 plus 35% of the excess over $256,225 Over $384,350 $103,291.75 plus 37% of the excess over $384,350"

> MFJ (Table 1): "Not over $24,800 ... Over $24,800 but not over $100,800 ... Over $100,800 but not over $211,400 ... Over $211,400 but not over $403,550 ... Over $403,550 but not over $512,450 ... Over $512,450 but not over $768,700 ... Over $768,700 $206,583.50 plus 37% of the excess over $768,700"

Section 4.03: "Married Individuals Filing Joint Returns and Surviving Spouse $98,900 $613,700 Married Individuals Filing Separate Returns $49,450 $306,850 Heads of Household $66,200 $579,600 All Other Individuals $49,450 $545,500"

Section 4.05: "the maximum amount of the credit allowed under § 24(a) is $2,200." "the amount used in § 24(d)(1)(A) to determine the amount of the credit under § 24 that may be refundable is $1,700."

Section 4.06: same sentence on separated spouses as S1, and "Earned Income Amount $13,020 $18,290 $18,290 $8,680 Maximum Amount of Credit $4,427 $7,316 $8,231 $664 Threshold Phaseout Amount (Married Filing Jointly) $31,160 $31,160 $31,160 $18,140 Completed Phaseout Amount (Married Filing Jointly) $58,863 $65,899 $70,244 $26,820 Threshold Phaseout Amount (All other filing statuses) $23,890 $23,890 $23,890 $10,860 Completed Phaseout Amount (All other filing statuses) $51,593 $58,629 $62,974 $19,540"; "investment income exceeds $12,200."

Section 4.10 (AMT): "Joint Returns or Surviving Spouses $140,200 Unmarried Individuals (other than Surviving Spouses) $90,100 Married Individuals Filing Separate Returns $70,100"; "Married Individuals Filing Separate Returns $122,250 All Other Taxpayers $244,500"; "Joint Returns or Surviving Spouses $1,000,000 $1,280,400 Unmarried Individuals (other than Surviving Spouses) $500,000 $680,200 Married Individuals Filing Separate Returns $500,000 $640,200"

Section 2.07: "Section 55(d)(4)(B) as amended provides that the $1,000,000 amount described in § 55(d)(4)(A)(ii)(I) is not adjusted for inflation for any taxable year beginning before January 1, 2027."

Section 4.14: "Married Individuals Filing Joint Returns and Surviving Spouses (§ 1(j)(2)(A)) $32,200 Heads of Households (§ 1(j)(2)(B)) $24,150 Unmarried Individuals (other than Surviving Spouses and Heads of Households) (§ 1(j)(2)(C)) $16,100 Married Individuals Filing Separate Returns (§ 1(j)(2)(D)) $16,100"

Section 4.15: "the dollar limitation under § 125(i) on voluntary employee salary reductions for contributions to health flexible spending arrangements is $3,400."

### S3. Public Law 119-21 (July 4, 2025), enrolled text
https://www.congress.gov/119/plaws/publ21/PLAW-119publ21.pdf

Sec. 70107 (AMT): "(c) MODIFICATION OF PHASEOUT AMOUNT.-Section 55(d)(4)(A)(ii) is amended ... by adding at the end the following new subclause: '(IV) by substituting '50 percent' for '25 percent', and'. (d) EFFECTIVE DATE.-The amendments made by this section shall apply to taxable years beginning after December 31, 2025."

Sec. 70111 (limitation on tax benefit of itemized deductions): "the amount of the itemized deductions otherwise allowable for the taxable year (determined without regard to this section) shall be reduced by 2/37 of the lesser of- '(1) such amount of itemized deductions, or '(2) so much of the taxable income of the taxpayer for the taxable year (determined without regard to this section and increased by such amount of itemized deductions) as exceeds the dollar amount at which the 37 percent rate bracket under section 1 begins with respect to the taxpayer." Effective "taxable years beginning after December 31, 2025."

Sec. 70404: "Section 129(a)(2)(A) is amended by striking '$5,000 ($2,500' and inserting '$7,500 ($3,750'. (b) EFFECTIVE DATE.-The amendment made by this section shall apply to taxable years beginning after December 31, 2025."

Sec. 70405: "'(2) APPLICABLE PERCENTAGE DEFINED.-For purposes of paragraph (1), the term 'applicable percentage' means 50 percent- '(A) reduced (but not below 35 percent) by 1 percentage point for each $2,000 or fraction thereof by which the taxpayer's adjusted gross income for the taxable year exceeds $15,000, and '(B) further reduced (but not below 20 percent) by 1 percentage point for each $2,000 ($4,000 in the case of a joint return) or fraction thereof by which the taxpayer's adjusted gross income for the taxable year exceeds $75,000 ($150,000 in the case of a joint return).'" Effective after December 31, 2025.

Sec. 70424: "Section 170(p) is amended- (1) by striking '$300 ($600' and inserting '$1,000 ($2,000', and (2) by striking 'beginning in 2021'. (b) EFFECTIVE DATE.-The amendments made by this section shall apply to taxable years beginning after December 31, 2025."

Sec. 70425: "'(I) 0.5-PERCENT FLOOR.-Any charitable contribution otherwise allowable (without regard to this subparagraph) as a deduction under this section shall be allowed only to the extent that the aggregate of such contributions exceeds 0.5 percent of the taxpayer's contribution base for the taxable year."

### S4. Instructions for Form 1040 (2025), final (proof dated 25-Feb-2026; includes 2025 Tax Table, Tax Computation Worksheet, EIC Table)
https://www.irs.gov/pub/irs-pdf/i1040gi.pdf

Line 16, tax method:

> "Tax Table or Tax Computation Worksheet. If your taxable income is less than $100,000, you must use the Tax Table, later in these instructions, to figure your tax. Be sure you use the correct column. If your taxable income is $100,000 or more, use the Tax Computation Worksheet right after the Tax Table."

What's New: "Standard deduction amount increased. For 2025, the standard deduction amount has been increased for all filers. The amounts are: • $15,750-Single or Married filing separately. • $31,500-Married filing jointly or Qualifying surviving spouse. • $23,625-Head of household."

Line 12b / standard deduction exception: "If your filing status is married filing separately and your spouse itemizes deductions, check the box on line 12b." "Exception 2-Spouse itemizes on a separate return. Line 12b. If you checked the box on line 12b, your standard deduction is zero, even if you were born before January 2, 1961, or were blind."

Filing status, MFS: "If you are married and file a separate return, you generally report only your own income, deductions, and credits. Generally, you are responsible only for the tax on your own income. Different rules apply to people in community property states; see Pub. 555." "if you file a separate return, you can't take the deduction for qualified tips, the deduction for qualified overtime, the enhanced senior deduction, the student loan interest deduction, or the education credits, and you will only be able to take the earned income credit and child and dependent care credit in very limited circumstances. You also can't take the standard deduction if your spouse itemizes deductions."

Filing status, HoH: "You can check the 'Head of household' box ... if you are unmarried and provide a home for certain other persons. You are considered unmarried for this purpose if any of the following applies. • You were legally separated according to your state law under a decree of divorce or separate maintenance at the end of 2025. But if, at the end of 2025, your divorce wasn't final (an interlocutory decree), you are considered married. • You are married but lived apart from your spouse for the last 6 months of 2025 and you meet the other rules under Married persons who live apart, later. • You are married and your spouse was a nonresident alien at any time during the year and the election to treat the alien spouse as a resident alien is not made." "Check the 'Head of household' box only if you are unmarried (or considered unmarried) and either Test 1 or Test 2 applies. Test 1. You paid over half the cost of keeping up a home that was the main home for all of 2025 of your parent whom you can claim as a dependent, except under a multiple support agreement ... Your parent didn't have to live with you. Test 2. You paid over half the cost of keeping up a home in which you lived and in which one of the following also lived for more than half of the year ... 1. Any person whom you can claim as a dependent. But don't include: a. Your child whom you claim as your dependent because of the rule for Children of divorced or separated parents ...; b. Any person who is your dependent only because the person lived with you for all of 2025; or c. Any person you claimed as a dependent under a multiple support agreement ... 2. Your unmarried qualifying child who isn't your dependent. 3. Your married qualifying child who isn't your dependent only because you can be claimed as a dependent on someone else's 2025 return. 4. Your qualifying child who, even though you are the custodial parent, isn't your dependent because of the rule for Children of divorced or separated parents".

"Married persons who live apart. Even if you weren't divorced or legally separated at the end of 2025, you are considered unmarried if all of the following apply. • You lived apart from your spouse for the last 6 months of 2025. Temporary absences for special circumstances, such as for business, medical care, school, or military service, count as time lived in the home. • You file a separate return from your spouse. • You paid over half the cost of keeping up your home for 2025. • Your home was the main home of your child, stepchild, or foster child for more than half of 2025".

Qualified Dividends and Capital Gain Tax Worksheet, line 6: "$48,350 if single or married filing separately, $96,700 if married filing jointly or qualifying surviving spouse, $64,750 if head of household." Line 13: "$533,400 if single, $300,000 if married filing separately, $600,050 if married filing jointly or qualifying surviving spouse, $566,700 if head of household." Lines 22 and 24: "If the amount on line 5 is less than $100,000, use the Tax Table to figure the tax. If the amount on line 5 is $100,000 or more, use the Tax Computation Worksheet". Line 25: "Tax on all taxable income. Enter the smaller of line 23 or line 24."

2025 Tax Computation Worksheet - Line 16 (columns: (a) line 15, (b) multiplication amount, (c) (a) x (b), (d) subtraction amount, tax = (c) minus (d)):

> "Section A - Use if your filing status is Single. ... At least $100,000 but not over $103,350 x 22% (0.22) $ 5,086.00 / Over $103,350 but not over $197,300 x 24% (0.24) $ 7,153.00 / Over $197,300 but not over $250,525 x 32% (0.32) $ 22,937.00 / Over $250,525 but not over $626,350 x 35% (0.35) $ 30,452.75 / Over $626,350 x 37% (0.37) $ 42,979.75"

> "Section B - Use if your filing status is Married filing jointly or Qualifying surviving spouse. ... At least $100,000 but not over $206,700 x 22% $ 10,172.00 / Over $206,700 but not over $394,600 x 24% $ 14,306.00 / Over $394,600 but not over $501,050 x 32% $ 45,874.00 / Over $501,050 but not over $751,600 x 35% $ 60,905.50 / Over $751,600 x 37% $ 75,937.50"

> "Section C - Use if your filing status is Married filing separately. ... At least $100,000 but not over $103,350 x 22% (0.22) $ 5,086.00 / Over $103,350 but not over $197,300 x 24% (0.24) $ 7,153.00 / Over $197,300 but not over $250,525 x 32% (0.32) $ 22,937.00 / Over $250,525 but not over $375,800 x 35% (0.35) $ 30,452.75 / Over $375,800 x 37% (0.37) $ 37,968.75"

> "Section D - Use if your filing status is Head of household. ... At least $100,000 but not over $103,350 x 22% (0.22) $ 6,825.00 / Over $103,350 but not over $197,300 x 24% (0.24) $ 8,892.00 / Over $197,300 but not over $250,500 x 32% (0.32) $ 24,676.00 / Over $250,500 but not over $626,350 x 35% (0.35) $ 32,191.00 / Over $626,350 x 37% (0.37) $ 44,718.00"

Tax Table column order (header): "Single Married filing jointly * Married filing separately Head of a household". Rows read this session: "20,000 20,050 2,165 2,003 2,165 2,063"; "25,250 25,300 2,795 2,556 2,795 2,693"; "40,000 40,050 4,565 4,326 4,565 4,463"; "50,000 50,050 5,920 5,526 5,920 5,663"; "60,000 60,050 8,120 6,726 8,120 6,863"; "75,000 75,050 11,420 8,526 11,420 9,681"; "99,950 100,000 16,909 11,823 16,909 15,170".

EIC Table: column header "Single, head of household, or qualifying surviving spouse★ and you have- ... Married filing jointly and you have- 0 1 2 3 0 1 2 3" and footnote "★ Use this column if your filing status is married filing separately and you qualify to claim the EIC. See the instructions for line 27a." Rows: "20,000 20,050 0 4,328 7,152 8,046 473 4,328 7,152 8,046"; "30,000 30,050 0 3,261 5,746 6,640 0 4,328 7,152 8,046".

Line 27a, separated spouses: "Special rule for separated spouses. If you are married, but not filing a joint return, had a qualifying child who lived with you in the United States for more than half of 2025, and either of the following apply, you can claim the EIC if: • You lived apart from your spouse for the last 6 months of 2025, or • You are legally separated according to your state law under a written separation agreement or a decree of separate maintenance and you didn't live in the same household as your spouse at the end of 2025."

"Qualifying child of more than one person. Even if a child meets the conditions to be the qualifying child of more than one person, only one person can claim the child as a qualifying child for all of the following tax benefits ... 1. Child tax credit, credit for other dependents, and additional child tax credit (lines 19 and 28). 2. Head of household filing status. 3. Credit for child and dependent care expenses (Schedule 3, line 2)."

Schedule 2 line 12 (NIIT filing trigger): "See Form 8960 and its instructions if the amount on Form 1040, 1040-SR, or 1040-NR, line 11b, is more than: • $125,000 if married filing separately, • $250,000 if married filing jointly or qualifying surviving spouse, or • $200,000 if single or head of household."

### S5. Form 1040 (2025), final
https://www.irs.gov/pub/irs-prior/f1040--2025.pdf

> "12a Someone can claim You as a dependent Your spouse as a dependent b Spouse itemizes on a separate return c You were a dual-status alien ... Standard deduction for- • Single or Married filing separately, $15,750 • Married filing jointly or Qualifying surviving spouse, $31,500 • Head of household, $23,625"

### S6. Form 1040 (2026), final ("Created 11/17/26")
https://www.irs.gov/pub/irs-pdf/f1040.pdf

> "12b Spouse itemizes on a separate return ... Standard deduction for- • Single or Married filing separately, $16,100 • Married filing jointly or Qualifying surviving spouse, $32,200 • Head of household, $24,150"; "12f Charitable contribution deduction for non-itemizers (see instructions)"; "14 Add lines 12e, 12f, 13a, and 13b".

Note: this irs-pdf URL is the one `docs/sources.md` lists as F1040-25. It now serves the 2026 form. The 2025 form is at the irs-prior URL (S5).

### S7. Instructions for Form 1040 (2026), DRAFT
https://www.irs.gov/pub/irs-dft/i1040gi--dft.pdf

Line 16 text is the same as S4 ("If your taxable income is less than $100,000, you must use the Tax Table ... If your taxable income is $100,000 or more, use the Tax Computation Worksheet").

Line 12f: "If you elect not to itemize deductions on Schedule A, you (or you and your spouse if filing jointly) may be able to take a charitable contribution deduction for cash contributions made in 2026. Enter the total amount of your contributions on line 12f. Don't enter more than $1,000 ($2,000 if married filing jointly)." What's New: "The maximum deduction is $1,000 ($2,000 for married filing jointly) with certain other limitations."

Qualified Dividends and Capital Gain Tax Worksheet: line 6 "$49,450 if single or married filing separately, $98,900 if married filing jointly or qualifying surviving spouse, $66,200 if head of household." Line 13 "$545,500 if single, $306,850 if married filing separately, $613,700 if married filing jointly or qualifying surviving spouse, $579,600 if head of household."

### S8. Publication 1040 (2026), Tax Table, Tax Computation Worksheet and EIC Table (proof dated 1-Dec-2026, posted on irs-pdf)
https://www.irs.gov/pub/irs-pdf/i1040tt.pdf

> "2026 Tax Computation Worksheet - Line 16 ... Section A - Use if your filing status is Single. ... At least $100,000 but not over $105,700 x 22% (0.22) $ 5,288.00 / Over $105,700 but not over $201,775 x 24% (0.24) $ 7,402.00 / Over $201,775 but not over $256,225 x 32% (0.32) $ 23,544.00 / Over $256,225 but not over $640,600 x 35% (0.35) $ 31,230.75 / Over $640,600 x 37% (0.37) $ 44,042.75"

> "Section B - ... Married filing jointly or Qualifying surviving spouse ... At least $100,000 but not over $100,800 x 12% (0.12) $ 496.00 / Over $100,800 but not over $211,400 x 22% $ 10,576.00 / Over $211,400 but not over $403,550 x 24% $ 14,804.00 / Over $403,550 but not over $512,450 x 32% $ 47,088.00 / Over $512,450 but not over $768,700 x 35% $ 62,461.50 / Over $768,700 x 37% $ 77,835.50"

> "Section C - Use if your filing status is Married filing separately. ... At least $100,000 but not over $105,700 x 22% (0.22) $ 5,288.00 / Over $105,700 but not over $201,775 x 24% (0.24) $ 7,402.00 / Over $201,775 but not over $256,225 x 32% (0.32) $ 23,544.00 / Over $256,225 but not over $384,350 x 35% (0.35) $ 31,230.75 / Over $384,350 x 37% (0.37) $ 38,917.75"

> "Section D - Use if your filing status is Head of household. ... At least $100,000 but not over $105,700 x 22% (0.22) $ 7,099.00 / Over $105,700 but not over $201,750 x 24% (0.24) $ 9,213.00 / Over $201,750 but not over $256,200 x 32% (0.32) $ 25,353.00 / Over $256,200 but not over $640,600 x 35% (0.35) $ 33,039.00 / Over $640,600 x 37% (0.37) $ 45,851.00"

Tax Table rows: "20,000 20,050 2,155 2,003 2,155 2,049"; "25,250 25,300 2,785 2,537 2,785 2,679"; "50,000 50,050 5,755 5,507 5,755 5,649"; "75,000 75,050 11,218 8,507 11,218 9,407"; "99,950 100,000 16,707 11,501 16,707 14,896". EIC rows: "20,000 20,050 0 4,427 7,316 8,231 520 4,427 7,316 8,231"; "30,000 30,050 0 3,447 6,024 6,939 0 4,427 7,316 8,231". The same rows appear in S7 (draft).

### S9. Instructions for Schedule A (2025), final (proof 8-Dec-2025)
https://www.irs.gov/pub/irs-pdf/i1040sca.pdf

What's New: "The overall limit on the deduction for state and local income, sales, and property taxes has increased to $40,000 ($20,000 if married filing separately). The overall limit is reduced if your modified adjusted gross income is more than $500,000 ($250,000 if married filing separately) but will not be reduced below $10,000 ($5,000 if married filing separately)."

Line 5e: "If Form 1040 or 1040-SR, line 11b is equal to or less than $500,000 ($250,000 if married filing separately), and you didn't complete Form 2555 or Form 4563, or you didn't exclude income from Puerto Rico, enter the smaller of line 5d or $40,000 ($20,000 if married filing separately). If Form 1040 or 1040-SR, line 11b is more than $500,000 ($250,000 if married filing separately) ... complete the State and Local Tax Deduction Worksheet".

State and Local Tax Deduction Worksheet:

> "If the amount on Schedule A, line 5d is $10,000 ($5,000 if married filing separately) or less, enter the amount from Schedule A, line 5d on Schedule A, line 5e. ... 1. Is the amount on Schedule A, line 5d more than $10,000 ($5,000 if married filing separately)? ... Yes. Enter $40,000 ... 1. 2. Enter the amount from Form 1040 or 1040-SR, line 11b ... 5. Enter $500,000 ($250,000 if married filing separately) ... 6. Is the amount on line 4 more than the amount on line 5? No. Skip lines 7 and 8 and enter the amount from line 1 on line 9. Yes. Subtract line 5 from line 4 ... 7. Multiply line 6 by 30% (0.30) ... 8. Subtract line 7 from line 1 ... 9. Enter the larger of the amount on line 8 or $10,000 ... 10. State and local tax deduction. Enter the smaller of the amount on line 9 (half the amount on line 9 if married filing separately) or the amount from Schedule A, line 5d here and on Schedule A, line 5e"

Mortgage: "For qualifying debt taken out on or before December 15, 2017, you can only deduct home mortgage interest on up to $1,000,000 ($500,000 if you are married filing separately) of that debt." "For qualifying debt taken out after December 15, 2017, you can only deduct home mortgage interest on up to $750,000 ($375,000 if you are married filing separately) of that debt."

Joint expenses: "If you and your spouse paid expenses jointly and are filing separate returns for 2025, see Pub. 504 to figure the portion of joint expenses that you can claim as itemized deductions."

### S10. Instructions for Schedule A (2026), DRAFT
https://www.irs.gov/pub/irs-dft/i1040sca--dft.pdf

SALT: "has increased to $40,400 ($20,200 if married filing separately). The overall limit is reduced if your modified adjusted gross income is more than $505,000 ($252,500 if married filing separately)". Worksheet: same 10 lines as S9 with "Yes. Enter $40,400", "5. Enter $505,000 ($252,500 if married filing separately)", "7. Multiply line 6 by 30% (0.30)", "9. Enter the larger of the amount on line 8 or $10,000", "10. ... Enter the smaller of the amount on line 9 (half the amount on line 9 if married filing separately) or the amount from Schedule A, line 5d".

Mortgage: "deduct home mortgage interest on up to $750,000 ($375,000 if you are married filing separately) of that debt."

Line 15: "Beginning in 2026, you can only deduct the amount of your total charitable contributions that are more than 0.5% of your adjusted gross income." "Charitable Contribution Limitation Worksheet - Line 15 1. Enter the amount from Schedule A, line 11 ... 2. ... line 12 ... 3. ... line 14 ... 4. Add lines 1, 2, and 3 ... 5. Enter the amount from Form 1040 or 1040-SR, line 11b ... 6. Multiply line 5 by 0.5% (0.005). This is your 0.5% floor ... 7. Subtract line 6 from line 4. Enter the amount here and on Schedule A, line 15. If zero or less, enter -0-".

Line 18: "Your itemized deductions will be reduced by 5.4% of the lesser of (1) your total itemized deductions or (2) the amount your taxable income, plus your itemized deductions, that is more than the following amounts. • $768,700 if married filing jointly or qualifying surviving spouse. • $640,600 if head of household or single. • $384,350 if married filing separately."

> "Itemized Deduction Worksheet - Line 18 1. Enter the total of the amounts from Schedule A, lines 4, 7, 10, 15, 16, and 17z ... 2. Enter the amount from Form 1040 or 1040-SR, line 11b ... 3. Enter the total of the amounts from Form 1040 or 1040-SR, lines 13a and 13b ... 4. Subtract line 3 from line 2 ... 5. Enter $768,700 if married filing jointly or qualifying surviving spouse; $640,600 if head of household or single; $384,350 if married filing separately ... 6. Is the amount on line 4 more than the amount on line 5? No. Your deduction is not limited. ... Yes. Subtract line 5 from line 4 ... 7. Enter the smaller of line 1 or line 6 ... 8. Multiply line 7 by 5.4% (0.054) ... 9. Total itemized deductions. Subtract line 8 from line 1."

What's New (draft wording, MFS amount only): "Limit on overall itemized deductions. If the amount on Form 1040 or 1040-SR, line 11b (minus the amounts on lines 13a and 13b) is more than $384,350 your itemized deductions may be limited."

Mortgage insurance premiums (2026 only, not computed by the calculator): "3. Enter $100,000 ($50,000 if married filing separately) ... 5. Divide line 4 by $10,000 ($5,000 if married filing separately)."

### S11. Schedule 8812 (2025) and (2026), both final
2025: https://www.irs.gov/pub/irs-prior/f1040s8--2025.pdf ; 2026 ("Created 8/18/26"): https://www.irs.gov/pub/irs-pdf/f1040s8.pdf

Identical text in both years:

> "5 Multiply line 4 by $2,200 ... 7 Multiply line 6 by $500 ... 8 Add lines 5 and 7 ... 9 Enter the amount shown below for your filing status. • Married filing jointly-$400,000 • All other filing statuses-$200,000 ... 10 Subtract line 9 from line 3. • If zero or less, enter -0-. • If more than zero and not a multiple of $1,000, enter the next multiple of $1,000. ... 11 Multiply line 10 by 5% (0.05)"

> "Number of qualifying children under age 17 with the required social security number: x $1,700." "19 Is the amount on line 18a more than $2,500? ... Yes. Subtract $2,500 from the amount on line 18a. ... 20 Multiply the amount on line 19 by 15% (0.15)"

### S12. Form 2441 (2025) and Instructions (2025), final
Form: https://www.irs.gov/pub/irs-pdf/f2441.pdf ; Instructions (proof 25-Aug-2025): https://www.irs.gov/pub/irs-pdf/i2441.pdf

Form: "A You can't claim a credit for child and dependent care expenses if your filing status is married filing separately unless you meet the requirements listed in the instructions under Married Persons Filing Separately. If you meet these requirements, check this box". "3 Add the amounts in column (d) of line 2. Don't enter more than $3,000 if you had one qualifying person or $6,000 if you had two or more persons." "4 Enter your earned income. ... 5 If married filing jointly, enter your spouse's earned income (if you or your spouse was a student or was disabled, see the instructions); all others, enter the amount from line 4 ... 6 Enter the smallest of line 3, 4, or 5. ... 7 Enter the amount from Form 1040, 1040-SR, or 1040-NR, line 11a".

Line 8 table (one table for every status): "$0-15,000 .35 / 15,000-17,000 .34 / 17,000-19,000 .33 / 19,000-21,000 .32 / 21,000-23,000 .31 / 23,000-25,000 .30 / $25,000-27,000 .29 / 27,000-29,000 .28 / 29,000-31,000 .27 / 31,000-33,000 .26 / 33,000-35,000 .25 / 35,000-37,000 .24 / $37,000-39,000 .23 / 39,000-41,000 .22 / 41,000-43,000 .21 / 43,000-No limit .20".

Part III: "19 Enter the amount shown below that applies to you. • If married filing jointly, enter your spouse's earned income ... • If married filing separately, see instructions. • All others, enter the amount from line 18." "21 Enter $5,000 ($2,500 if married filing separately and you were required to enter your spouse's earned income on line 19). However, don't enter more than the maximum amount allowed under your dependent care plan." "27 Enter $3,000 ($6,000 if two or more qualifying persons)".

Instructions: "You can take the credit or the exclusion if all five of the following apply. 1. Your filing status may be single, head of household, qualifying surviving spouse, or married filing jointly. If your filing status is married filing separately, see Married Persons Filing Separately, later."

> "Married Persons Filing Separately Generally, married persons must file a joint return to claim the credit. If your filing status is married filing separately and all of the following apply, you are considered unmarried for purposes of claiming the credit on Form 2441. • You lived apart from your spouse during the last 6 months of 2025. • Your home was the qualifying person's main home for more than half of 2025. • You paid more than half of the cost of keeping up that home for 2025. If you meet all of the requirements to be treated as unmarried and meet items 2 through 5 listed earlier, you can generally take the credit or the exclusion. If you don't meet all of the requirements to be treated as unmarried, you can't generally take the credit. However, you can generally take the exclusion if you meet items 2 through 5."

> "Line 19 If your filing status is married filing separately, see Married Persons Filing Separately, earlier. Are you considered unmarried under that rule? Yes. Enter your earned income (from line 18) on line 19. No. Enter your spouse's earned income on line 19."

> "Line 21 ... For 2025, the maximum amount that can be excluded from your income through a dependent care assistance program is $5,000 ($2,500 if married filing separately)."

### S13. Form 2441 (2026) DRAFT ("Created 4/30/26") and Instructions (2026) DRAFT
Form: https://www.irs.gov/pub/irs-dft/f2441--dft.pdf ; Instructions: https://www.irs.gov/pub/irs-dft/i2441--dft.pdf

Form: "8 Enter on line 8 the decimal amount that applies to the amount on line 7. See instructions for the" (table moved to the instructions); "21 Enter $7,500 ($3,750 if married filing separately and you were required to enter your spouse's earned income on line 19)."; lines 3 and 27 keep "$3,000" / "$6,000".

Instructions, What's New: "For 2026, the percentage used to figure the credit ranges from 50% to 20%, compared to 35% to 20% for 2025. Different phaseout thresholds apply for joint filers and other filers. For 2026, the 20% minimum percentage doesn't apply until adjusted gross income exceeds $206,000 for joint filers and $103,000 for other filers."

Line 8, "2026 Phaseout Schedule", two columns ("If your filing status is married filing jointly and line 7 is..." / "If your filing status is any other filing status and line 7 is..."):

> "$0 - $15,000 .50 $0 - $15,000 .50 / 15,000 - 17,000 .49 15,000 - 17,000 .49 / 17,000 - 19,000 .48 ... / 41,000 - 43,000 .36 41,000 - 43,000 .36 / 43,000 - 150,000 .35 43,000 - 75,000 .35 / 150,000 - 154,000 .34 75,000 - 77,000 .34 / 154,000 - 158,000 .33 77,000 - 79,000 .33 / 158,000 - 162,000 .32 79,000 - 81,000 .32 / 162,000 - 166,000 .31 81,000 - 83,000 .31 / 166,000 - 170,000 .30 83,000 - 85,000 .30 / 170,000 - 174,000 .29 85,000 - 87,000 .29 / 174,000 - 178,000 .28 87,000 - 89,000 .28 / 178,000 - 182,000 .27 89,000 - 91,000 .27 / 182,000 - 186,000 .26 91,000 - 93,000 .26 / 186,000 - 190,000 .25 93,000 - 95,000 .25 / 190,000 - 194,000 .24 95,000 - 97,000 .24 / 194,000 - 198,000 .23 97,000 - 99,000 .23 / 198,000 - 202,000 .22 99,000 - 101,000 .22 / 202,000 - 206,000 .21 101,000 - 103,000 .21 / 206,000 - No limit .20 103,000 - No limit .20"

(Rows 19,000 to 41,000 step .01 per $2,000 identically in both columns: .47 at 19,000-21,000 down to .37 at 39,000-41,000.)

Married persons filing separately: same three bullets as S12 with "2026". Line 21: "The maximum amount is increased to $7,500 (previously $5,000). For married employees filing separate returns who are required to enter their spouse's earned income on line 19, the maximum amount is increased to $3,750 (previously $2,500)."

### S14. Form 6251 (2025) and Instructions (2025), final
Form: https://www.irs.gov/pub/irs-pdf/f6251.pdf ; Instructions (proof 8-Jan-2026): https://www.irs.gov/pub/irs-pdf/i6251.pdf

Form: "4 Alternative minimum taxable income. Combine lines 1b through 3. (If married filing separately and line 4 is more than $900,350, see instructions.)" "5 Exemption. IF your filing status is... AND line 4 is not over... THEN enter on line 5... Single or head of household $626,350 $88,100 Married filing jointly or qualifying surviving spouse 1,252,700 137,000 Married filing separately 626,350 68,500". Line 7: "All others: If line 6 is $239,100 or less ($119,550 or less if married filing separately), multiply line 6 by 26% (0.26). Otherwise, multiply line 6 by 28% (0.28) and subtract $4,782 ($2,391 if married filing separately) from the result." Part III line 19: "$96,700 if married filing jointly or qualifying surviving spouse, • $48,350 if single or married filing separately, or • $64,750 if head of household." Line 25: "$533,400 if single, • $300,000 if married filing separately, • $600,050 if married filing jointly or qualifying surviving spouse, or • $566,700 if head of household."

Instructions, line 4: "If your filing status is married filing separately and line 4 is more than $900,350, you must include an additional amount on line 4. If line 4 is $1,174,350 or more, include an additional $68,500. Otherwise, include 25% of the excess of the amount on line 4 over $900,350. For example, if the amount on line 4 is $920,350, enter $925,350 instead-the additional $5,000 is 25% of $20,000 ($920,350 minus $900,350)."

Exemption Worksheet - Line 5: "Note: If Form 6251, line 4, is equal to or more than $978,750 if single or head of household, $1,800,700 if married filing jointly or qualifying surviving spouse, or $900,350 if married filing separately, your exemption is zero. ... 1. Enter $88,100 if single or head of household; $137,000 if married filing jointly or qualifying surviving spouse; or $68,500 if married filing separately ... 2. Enter your alternative minimum taxable income (AMTI) from Form 6251, line 4 ... 3. Enter $626,350 if single or head of household; $1,252,700 if married filing jointly or qualifying surviving spouse; or $626,350 if married filing separately ... 4. Subtract line 3 from line 2. If zero or less, enter -0- ... 5. Multiply line 4 by 25% (0.25) ... 6. Subtract line 5 from line 1. If zero or less, enter -0-."

### S15. Form 6251 (2026) DRAFT ("Created 5/26/26") and Instructions (2026) DRAFT
Form: https://www.irs.gov/pub/irs-dft/f6251--dft.pdf ; Instructions: https://www.irs.gov/pub/irs-dft/i6251--dft.pdf

Form: "(If married filing separately and line 4 is more than $640,200, see instructions.)" "Single or head of household $ 500,000 $ 90,100 Married filing jointly or qualifying surviving spouse 1,000,000 140,200 Married filing separately 500,000 70,100". Line 7: "If line 6 is $244,500 or less ($122,250 or less if married filing separately), multiply line 6 by 26% (0.26). Otherwise, multiply line 6 by 28% (0.28) and subtract $4,890 ($2,445 if married filing separately) from the result." Part III line 19: "$98,900 if married filing jointly or qualifying surviving spouse, • $49,450 if single or married filing separately, or • $66,200 if head of household." Line 25: "$545,500 if single, • $306,850 if married filing separately, • $613,700 if married filing jointly or qualifying surviving spouse, or • $579,600 if head of household."

Instructions, line 4: "If your filing status is married filing separately and line 4 is more than $640,200, you must include an additional amount on line 4. If line 4 is $780,400 or more, include an additional $70,100. Otherwise, include 50% of the excess of the amount on line 4 over $640,200. For example, if the amount on line 4 is $660,200, enter $670,200 instead-the additional $10,000 is 50% of $20,000 ($660,200 minus $640,200)."

Exemption Worksheet: "Note: If Form 6251, line 4, is equal to or more than $680,200 if single or head of household, $1,280,400 if married filing jointly or qualifying surviving spouse, or $640,200 if married filing separately, your exemption is zero. ... 1. Enter $90,100 if single or head of household; $140,200 if married filing jointly or qualifying surviving spouse; or $70,100 if married filing separately ... 3. Enter $500,000 if single or head of household; $1,000,000 if married filing jointly or qualifying surviving spouse; or $500,000 if married filing separately ... 5. Multiply line 4 by 50% (0.50) ... 6. Subtract line 5 from line 1. If zero or less, enter -0-."

### S16. Form 8959 (2025) final, Instructions (2025) final, Form 8959 (2026) DRAFT
Form 2025 ("Created 4/30/25"): https://www.irs.gov/pub/irs-pdf/f8959.pdf ; Instructions (proof 7-Aug-2025): https://www.irs.gov/pub/irs-pdf/i8959.pdf ; Form 2026 DRAFT ("Created 5/27/26"): https://www.irs.gov/pub/irs-dft/f8959--dft.pdf

Form (both years): "5 Enter the following amount for your filing status: Married filing jointly $250,000 Married filing separately $125,000 Single, Head of household, or Qualifying surviving spouse $200,000 6 Subtract line 5 from line 4. If zero or less, enter -0- 7 Additional Medicare Tax on Medicare wages. Multiply line 6 by 0.9% (0.009)." Part V: "19 Medicare tax withheld from Form W-2, box 6. ... 20 Enter the amount from line 1 ... 21 Multiply line 20 by 1.45% (0.0145). This is your regular Medicare tax withholding on Medicare wages ... 22 Subtract line 21 from line 19. If zero or less, enter -0-. This is your Additional Medicare Tax withholding on Medicare wages ... 24 Total Additional Medicare Tax withholding. Add lines 22 and 23. Also include this amount with federal income tax withholding on Form 1040, 1040-SR, or 1040-NR, line 25c".

Instructions: "Your employer is responsible for withholding the 0.9% Additional Medicare Tax on your Medicare wages or RRTA compensation paid in excess of $200,000 in a calendar year." "Note: The threshold amounts below aren't indexed for inflation. Filing status Threshold amount Married filing jointly $250,000 Married filing separately $125,000 Single $200,000 Head of household $200,000 Qualifying surviving spouse $200,000". "Example 4. Don, who is married and files married filing separately, has $150,000 in self-employment income and $200,000 in wages. Don's wages don't exceed $200,000. Therefore, Don's employer didn't withhold Additional Medicare Tax. However, Don is liable for Additional Medicare Tax on $75,000 of wages ($200,000 in wages minus the $125,000 threshold for a married filing separately return)." Line 19: "If you are filing a joint return, include your spouse's Medicare tax withheld."

### S17. Form 8960 (2026) final, Instructions for Form 8960 (2025) final and (2026) DRAFT
Form 2026: https://www.irs.gov/pub/irs-pdf/f8960.pdf ; Instructions 2025 (proof 4-Feb-2026): https://www.irs.gov/pub/irs-pdf/i8960.pdf ; Instructions 2026 DRAFT: https://www.irs.gov/pub/irs-dft/i8960--dft.pdf

Form: "13 Modified adjusted gross income (see instructions) ... 14 Threshold based on filing status (see instructions) ... 15 Subtract line 14 from line 13. If zero or less, enter -0- ... 16 Enter the smaller of line 12 or line 15 ... 17 Net investment income tax for individuals. Multiply line 16 by 3.8% (0.038)."

Instructions (2025, and identical rows in the 2026 draft): "Filing status Threshold amount Married filing jointly $250,000 Qualifying surviving spouse $250,000 Married filing separately $125,000 Single or Head of household $200,000".

### S18. HSA: Rev. Proc. 2024-25, Rev. Proc. 2025-19, Instructions for Form 8889 (2025) final and (2026) DRAFT, Publication 969 (2025)
RP 2024-25: https://www.irs.gov/pub/irs-drop/rp-24-25.pdf ; RP 2025-19: https://www.irs.gov/pub/irs-drop/rp-25-19.pdf ; I8889 2025 (proof 25-Nov-2025): https://www.irs.gov/pub/irs-pdf/i8889.pdf ; I8889 2026 DRAFT: https://www.irs.gov/pub/irs-dft/i8889--dft.pdf ; Pub. 969 (2025): https://www.irs.gov/pub/irs-pdf/p969.pdf

RP 2024-25: "For calendar year 2025, the annual limitation on deductions under § 223(b)(2)(A) for an individual with self-only coverage under a high deductible health plan is $4,300. For calendar year 2025, the annual limitation on deductions under § 223(b)(2)(B) for an individual with family coverage under a high deductible health plan is $8,550."

RP 2025-19: "For calendar year 2026, the annual limitation on deductions under § 223(b)(2)(A) for an individual with self-only coverage under a high deductible health plan is $4,400. For calendar year 2026, the annual limitation on deductions under § 223(b)(2)(B) for an individual with family coverage under a high deductible health plan is $8,750."

I8889 (2025): "If both you and your spouse have HSAs, complete lines 1 through 13 as instructed on the form. However, if you and your spouse are both eligible individuals and either of you has an HDHP with family coverage, you both are treated as having only the family coverage plan. Disregard any plans with self-only coverage. Complete a separate Form 8889 for each spouse." Line 1: "If you and your spouse are considered covered by a family HDHP, you are considered covered by a family HDHP regardless of whether you file jointly or separately." Line 6: "Spouses who have separate HSAs and had family coverage under an HDHP at any time during 2025 ... If you are treated as having family coverage for each month, divide the amount on line 5 equally between you and your spouse, unless you both agree on a different allocation (such as allocating nothing to one spouse). Enter your allocable share on line 6." Line 3 item 3: "enter $4,300 for a self-only HDHP or $8,550 for a family HDHP on line 3." The 2026 draft has the same text with "enter $4,400 for a self-only HDHP or $8,750 for" and the same "regardless of whether you file jointly or separately" and "divide the amount on line 5 equally between you" wording.

Pub. 969: "Each spouse who is an eligible individual who wants an HSA must open a separate HSA. You can't have a joint HSA." "Rules for married people. If either spouse has family HDHP coverage, both spouses are treated as having family HDHP coverage. If each spouse has family coverage under a separate plan, the contribution limit for 2025 is $8,550. ... After that reduction, the contribution limit is split equally between the spouses unless you agree on a different division. Caution: The rules for married people apply only if both spouses are eligible individuals."

### S19. Publication 501 (2025)
https://www.irs.gov/pub/irs-pdf/p501.pdf

MFS special rules: "1. Your tax rate is generally higher than on a joint return. 2. Your exemption amount for figuring the alternative minimum tax is half that allowed on a joint return. 3. You can't take the credit for child and dependent care expenses in most cases, and the amount you can exclude from income under an employer's dependent care assistance program is limited to $2,500 (instead of $5,000 on a joint return). However, if you are legally separated or living apart from your spouse, you may be able to file a separate return and still take the credit. ... 4. You can't take the earned income credit unless you have a qualifying child and meet certain other requirements. ... 9. The following credits and deductions are reduced at income levels half those for a joint return. a. The child tax credit and the credit for other dependents. ... 10. Your capital loss deduction limit is $1,500 (instead of $3,000 on a joint return). 11. If your spouse itemizes deductions, you can't claim the standard deduction. If you can claim the standard deduction, your basic standard deduction is half the amount allowed on a joint return."

"Persons not eligible for the standard deduction. Your standard deduction is zero and you should itemize any deductions you have if: 1. Your filing status is married filing separately, and your spouse itemizes deductions on their return".

"The head of household filing status allows you to choose the standard deduction even if your spouse chooses to itemize deductions."

Head of Household: "You may be able to file as head of household if you meet all the following requirements. 1. You are unmarried or considered unmarried on the last day of the year. ... 2. You paid more than half the cost of keeping up a home for the year. 3. A qualifying person lived with you in the home for more than half the year (except for temporary absences, such as school). However, if the qualifying person is your dependent parent, your dependent parent doesn't have to live with you."

Considered Unmarried: "You are considered unmarried on the last day of the tax year if you meet all the following tests. 1. You file a separate return. A separate return includes a return claiming married filing separately, single, or head of household filing status. 2. You paid more than half the cost of keeping up your home for the tax year. 3. Your spouse didn't live in your home during the last 6 months of the tax year. Your spouse is considered to live in your home even if your spouse is temporarily absent due to special circumstances. ... 4. Your home was the main home of your child, stepchild, or foster child for more than half the year. ... 5. You must be able to claim the child as a dependent. However, you meet this test if you can't claim the child as a dependent only because the noncustodial parent can claim the child". "You may be considered unmarried for the purpose of using head of household status but not for other purposes, such as claiming the EIC. Different tests apply depending on the tax benefit you claim."

Keeping Up a Home: "Include in the cost of keeping up a home expenses such as rent, mortgage interest, real estate taxes, insurance on the home, repairs, utilities, and food eaten in the home. Costs you don't include. Don't include the cost of clothing, education, medical treatment, vacations, life insurance, or transportation. Also don't include the value of your services or those of a member of your household." Worksheet 1: "If the total amount you paid is more than the amount others paid, you meet the requirement of paying more than half the cost of keeping up the home."

Table 4 (who is a qualifying person): "qualifying child (such as a son, daughter, or grandchild who lived with you more than half the year and meets certain other tests) / the child is single / a qualifying person, whether or not the child meets the citizen or resident test. / the child is married and you can claim the child as a dependent / a qualifying person. / ... qualifying relative who is your father or mother / you can claim your parent as a dependent / a qualifying person. ... qualifying relative other than your father or mother ... your relative lived with you more than half the year, and your relative is related to you in one of the ways listed under Relatives who don't have to live with you, later, and you can claim your relative as a dependent / a qualifying person." Footnote 1: "A person can't qualify more than one taxpayer to use the head of household filing status for the year."

Tiebreaker: "If the parents don't file a joint return together but both parents claim the child as a qualifying child, the IRS will treat the child as the qualifying child of the parent with whom the child lived for the longer period of time during the year. If the child lived with each parent for the same amount of time, the IRS will treat the child as the qualifying child of the parent who had the higher AGI for the year." "The other person can't take any of these benefits based on this qualifying child. In other words, you and the other person can't agree to divide these tax benefits between you."

Example 6 (separated parents, still married, lived together until August 1): "Your spouse agrees to let you treat your child as a qualifying child. This means, if your spouse doesn't claim your child as a qualifying child, you can claim this child as a qualifying child for the child tax credit and the exclusion for dependent care benefits ... However, you can't claim head of household filing status because you and your spouse didn't live apart for the last 6 months of the year. As a result, your filing status is married filing separately. You can't claim the earned income credit ... You also can't take the credit for child and dependent care expenses because your fling status is married filing separately and you and your spouse didn't live apart for the last 6 months of 2025."

### S20. Publication 503 (2025)
https://www.irs.gov/pub/irs-pdf/p503.pdf

"Married and living apart. You aren't considered married and are eligible to take the credit if all the following apply. 1. You file a return apart from your spouse. 2. Your home is the home of a qualifying person for more than half the year. 3. You pay more than half the cost of keeping up your home for the year. 4. Your spouse doesn't live in your home for the last 6 months of the year."

"Earned Income Limit The amount of work-related expenses you use to figure your credit can't be more than: 1. Your earned income for the year if you are single at the end of the year, or 2. The smaller of your or your spouse's earned income for the year if you are married at the end of the year." "Separated spouse. If you are legally separated or married and living apart from your spouse (as described under What's Your Filing Status, earlier), you aren't considered married for purposes of the earned income limit. Use only your income in figuring the earned income limit."

"The maximum amount is $5,000 ($2,500 if married filing separately)."

### S21. Publication 504 (2025)
https://www.irs.gov/pub/irs-pdf/p504.pdf

"Itemized deductions. If you and your spouse file separate returns and one of you itemizes deductions, the other spouse can't use the standard deduction and should also itemize deductions."

Table 1, Itemized Deductions on Separate Returns ("Caution: If you live in a community property state, these rules don't apply."): "state income tax / file a separate state income tax return / the state income tax you alone paid during the year." "file a joint state income tax return and you and your spouse are jointly and individually liable for the full amount of the state income tax / the state income tax you alone paid during the year." "file a joint state income tax return and you're liable for only your own share of state income tax / the smaller of: • the state income tax you alone paid during the year; or • the total state income tax you and your spouse paid during the year multiplied by the following fraction. The numerator is your gross income and the denominator is your combined gross income." "property tax / paid the tax on property held as tenants by the entirety / the property tax you alone paid." "mortgage interest / paid the interest on a qualified home held as tenants by the entirety / the mortgage interest you alone paid."

### S22. Publication 596 (2026), posted on irs-pdf (proof 2-Dec-2026)
https://www.irs.gov/pub/irs-pdf/p596.pdf

"Your adjusted gross income (AGI) must be less than: • $62,974 ($70,244 for married filing jointly) if you have three or more qualifying children who have valid SSNs, • $58,629 ($65,899 for married filing jointly) if you have two qualifying children who have valid SSNs, • $51,593 ($58,863 for married filing jointly) if you have one qualifying child who has a valid SSN, or • $19,540 ($26,820 for married filing jointly) if you don't have a qualifying child who has a valid SSN."

"Rule 3 - If You Are Separated From Your Spouse and Not Filing a Joint Return, You Must Meet Certain Rules. If you are married, you must usually file a joint return to claim the EIC. However, there is a special rule for separated spouses. Special rule for separated spouses. You can claim the EIC if you are married, not filing a joint return, had a qualifying child who lived with you for more than half of 2026, and either of the following apply. • You lived apart from your spouse for the last 6 months of 2026, or • You are legally separated according to your state law under a written separation agreement or a decree of separate maintenance and you didn't live in the same household as your spouse at the end of 2026."

"Rule 6 - Your Investment Income Must Be $12,200 or Less". EIC table footnote: "★ Use this column if your filing status is married filing separately and you qualify to claim the EIC."

### S23. Publication 936 (2025)
https://www.irs.gov/pub/irs-pdf/p936.pdf

"You can deduct home mortgage interest on the first $750,000 ($375,000 if married filing separately) of indebtedness. However, higher limitations ($1 million ($500,000 if married filing separately)) apply if you are deducting mortgage interest from indebtedness incurred before December 16, 2017." "Separate returns. If you're married filing separately and you and your spouse own more than one home, you can each take into account only one home as a qualified home. However, if you both consent in writing, then one spouse can take both the main home and a second home into account."

### S24. 26 U.S.C. 2(b) and 7703(b) (Cornell LII, current text)
https://www.law.cornell.edu/uscode/text/26/2 ; https://www.law.cornell.edu/uscode/text/26/7703

2(b)(1): "an individual shall be considered a head of a household if, and only if, such individual is not married at the close of his taxable year, is not a surviving spouse (as defined in subsection (a)), and either- (A) maintains as his home a household which constitutes for more than one-half of such taxable year the principal place of abode, as a member of such household, of- (i) a qualifying child of the individual (as defined in section 152(c), determined without regard to section 152(e)), but not if such child- (I) is married at the close of the taxpayer's taxable year, and (II) is not a dependent of such individual by reason of section 152(b)(2) or 152(b)(3), or both, or (ii) any other person who is a dependent of the taxpayer, if the taxpayer is entitled to a deduction for the taxable year for such person under section 151, or (B) maintains a household which constitutes for such taxable year the principal place of abode of the father or mother of the taxpayer, if the taxpayer is entitled to a deduction for the taxable year for such father or mother under section 151. For purposes of this paragraph, an individual shall be considered as maintaining a household only if over half of the cost of maintaining the household during the taxable year is furnished by such individual."

7703(b): "if- (1) an individual who is married (within the meaning of subsection (a)) and who files a separate return maintains as his home a household which constitutes for more than one-half of the taxable year the principal place of abode of a child (within the meaning of section 152(f)(1)) with respect to whom such individual is entitled to a deduction for the taxable year under section 151 (or would be so entitled but for section 152(e)), (2) such individual furnishes over one-half of the cost of maintaining such household during the taxable year, and (3) during the last 6 months of the taxable year, such individual's spouse is not a member of such household, such individual shall not be considered as married."

### S25. 26 U.S.C. 21(e) and 129 (Cornell LII, current text)
https://www.law.cornell.edu/uscode/text/26/21 ; https://www.law.cornell.edu/uscode/text/26/129

21(e)(2): "If the taxpayer is married at the close of the taxable year, the credit shall be allowed under subsection (a) only if the taxpayer and his spouse file a joint return for the taxable year." 21(e)(3): "An individual legally separated from his spouse under a decree of divorce or of separate maintenance shall not be considered as married." 21(e)(4): "If- (A) an individual who is married and who files a separate return- (i) maintains as his home a household which constitutes for more than one-half of the taxable year the principal place of abode of a qualifying individual, and (ii) ..." (remainder not quoted; S12 and S20 state the three tests).

129(a)(2)(A): "The amount which may be excluded under paragraph (1) for dependent care assistance with respect to dependent care services provided during a taxable year shall not exceed $7,500 ($3,750 in the case of a separate return by a married individual)." 129(a)(2)(C): "For purposes of this paragraph, marital status shall be determined under the rules of paragraphs (3) and (4) of section 21(e)." 129(b)(1): "(A) in the case of an employee who is not married at the close of such taxable year, the earned income of such employee for such taxable year, or (B) in the case of an employee who is married at the close of such taxable year, the lesser of- (i) the earned income of such employee for such taxable year, or (ii) the earned income of the spouse of such employee for such taxable year."

### S26. 26 U.S.C. 24 (Cornell LII, current text)
https://www.law.cornell.edu/uscode/text/26/24

24(h)(2): "Subsection (a) shall be applied by substituting '$2,200' for '$1,000'." 24(h)(3): "In lieu of the amount determined under subsection (b)(2), the threshold amount shall be $400,000 in the case of a joint return ($200,000 in any other case)." 24(h)(4)(A): "The credit determined under subsection (a) (after the application of paragraph (2)) shall be increased by $500 for each dependent of the taxpayer (as defined in section 152) other than a qualifying child described in subsection (c)." 24(b)(2) (base rule replaced by (h)(3)): "(A) $110,000 in the case of a joint return, (B) $75,000 in the case of an individual who is not married, and (C) $55,000 in the case of a married individual filing a separate return. For purposes of this paragraph, marital status shall be determined under section 7703."

### S27. 26 U.S.C. 32 (Cornell LII, current text)
https://www.law.cornell.edu/uscode/text/26/32

32(b)(1): "1 qualifying child 34 15.98 / 2 qualifying children 40 21.06 / 3 or more qualifying children 45 21.06 / No qualifying children 7.65 7.65" (credit percentage, phaseout percentage).

32(d)(1): "In the case of an individual who is married, this section shall apply only if a joint return is filed for the taxable year under section 6013." 32(d)(2)(A): "Except as provided in subparagraph (B), marital status shall be determined under section 7703(a)." 32(d)(2)(B): "An individual shall not be treated as married if such individual- (i) is married (as determined under section 7703(a)) and does not file a joint return for the taxable year, (ii) resides with a qualifying child of the individual for more than one-half of such taxable year, and (iii)(I) during the last 6 months of such taxable year, does not have the same principal place of abode as the individual's spouse, or (II) has a decree, instrument, or agreement (other than a decree of divorce) described in section 121(d)(3)(C) with respect to the individual's spouse and is not a member of the same household with the individual's spouse by the end of the taxable year."

### S28. 26 U.S.C. 55(d) (Cornell LII, current text)
https://www.law.cornell.edu/uscode/text/26/55

55(d)(1): "(B) $50,600 in the case of an individual who- (i) is not a married individual, and (ii) is not a surviving spouse, (C) 50 percent of the dollar amount applicable under subparagraph (A) in the case of a married individual who files a separate return". 55(d)(2): "In the case of a taxpayer described in paragraph (1)(C), alternative minimum taxable income shall be increased by the lesser of (i) 25 percent of the excess of alternative minimum taxable income (determined without regard to this sentence) over the minimum amount of such income (as so determined) for which the exemption amount under paragraph (1)(C) is zero, or (ii) such exemption amount (determined without regard to this paragraph)." 55(d)(4)(A)(ii): "(I) by substituting '$1,000,000' for '$150,000' in subparagraph (A), (II) by substituting '50 percent of the dollar amount applicable under subparagraph (A)' for '$112,500' in subparagraph (B), ... (IV) by substituting '50 percent' for '25 percent'". (Cornell shows the amended (d)(4) text; S3 sec. 70107(d) makes (IV) effective for years after 2025.)

### S29. 26 U.S.C. 63(c)(6) and (c)(7) (Cornell LII, current text)
https://www.law.cornell.edu/uscode/text/26/63

63(c)(6): "In the case of- (A) a married individual filing a separate return where either spouse itemizes deductions, ... the standard deduction shall be zero" (list item quoted: "a married individual filing a separate return where either spouse itemizes deductions,"). 63(c)(7) notes: "Pub. L. 119-21, § 70102(b)(1), substituted '$23,625' for '$18,000'." "Pub. L. 119-21, § 70102(b)(2), substituted '$15,750' for '$12,000'."

### S30. 26 U.S.C. 163(h), 164(b)(6)-(7), 170(b)(1)(G) and 170(p) (Cornell LII, current text)
https://www.law.cornell.edu/uscode/text/26/163 ; https://www.law.cornell.edu/uscode/text/26/164 ; https://www.law.cornell.edu/uscode/text/26/170

163(h)(3)(F): "Subparagraph (B)(ii) shall be applied by substituting '$750,000 ($375,000' for '$1,000,000 ($500,000'." (S3 sec. 70108 removed the "before January 1, 2026" end date.)

164(b)(6)(B): "the aggregate amount of taxes taken into account under paragraphs (1), (2), and (3) of subsection (a) and paragraph (5) of this subsection for any taxable year shall not exceed the applicable limitation amount (half the applicable limitation amount in the case of a married individual filing a separate return)." 164(b)(7)(A): "(i) in the case of any taxable year beginning in calendar year 2025, $40,000, (ii) in the case of any taxable year beginning in calendar year 2026, $40,400". 164(b)(7)(B)(i): "the applicable limitation amount shall be reduced by 30 percent of the excess (if any) of the taxpayer's modified adjusted gross income over the threshold amount (half the threshold amount in the case of a married individual filing a separate return)." (ii): "(I) in the case of any taxable year beginning in calendar year 2025, $500,000, (II) in the case of any taxable year beginning in calendar year 2026, $505,000". (iii): "The reduction under clause (i) shall not result in the applicable limitation amount being less than $10,000." (iv): "the term 'modified adjusted gross income' means adjusted gross income increased by any amount excluded from gross income under section 911, 931, or 933."

170(b)(1)(G)(i): "any contribution of cash to an organization described in subparagraph (A) shall be allowed as a deduction under subsection (a) to the extent that the aggregate of such contributions does not exceed the excess of- (I) 60 percent of the taxpayer's contribution base for the taxable year, over (II) the aggregate amount of contributions taken into account under subparagraph (A) for such taxable year." 170(p): "if the individual does not elect to itemize deductions for such taxable year, the deduction under this section shall be equal to the deduction, not in excess of [$]1,000 ($2,000 in the case of a joint return), which would be determined under this section if the only charitable contributions taken into account in determining such deduction were contributions made in cash during such taxable year" (Cornell renders the first amount without the dollar sign; S3 sec. 70424 has "$1,000 ($2,000").

### S31. 26 U.S.C. 223(b)(5) (Cornell LII, current text)
https://www.law.cornell.edu/uscode/text/26/223

"In the case of individuals who are married to each other, if either spouse has family coverage- (A) both spouses shall be treated as having only such family coverage (and if such spouses each have family coverage under different plans, as having the family coverage with the lowest annual deductible), and (B) the limitation under paragraph (1) (after the application of subparagraph (A) and without regard to any additional contribution amount under paragraph (3))- (i) shall be reduced by the aggregate amount paid to Archer MSAs of such spouses for the taxable year, and (ii) after such reduction, shall be divided equally between them unless they agree on a different division."

### S32. 26 U.S.C. 1411(b), 3101(b)(2), 3102(f) (Cornell LII, current text)
https://www.law.cornell.edu/uscode/text/26/1411 ; https://www.law.cornell.edu/uscode/text/26/3101 ; https://www.law.cornell.edu/uscode/text/26/3102

1411(b): "(1) in the case of a taxpayer making a joint return under section 6013 or a surviving spouse (as defined in section 2(a)), $250,000, (2) in the case of a married taxpayer (as defined in section 7703) filing a separate return, ½ of the dollar amount determined under paragraph (1), and (3) in any other case, $200,000."

3101(b)(2): "a tax equal to 0.9 percent of wages which are received with respect to employment ... and which are in excess of- (A) in the case of a joint return, $250,000, (B) in the case of a married taxpayer (as defined in section 7703) filing a separate return, ½ of the dollar amount determined under subparagraph (A), and (C) in any other case, $200,000."

3102(f)(1): "In the case of any tax imposed by section 3101(b)(2), subsection (a) shall only apply to the extent to which the taxpayer receives wages from the employer in excess of $200,000, and the employer may disregard the amount of wages received by such taxpayer's spouse." (2): "To the extent that the amount of any tax imposed by section 3101(b)(2) is not collected by the employer, such tax shall be paid by the employee."

## Per-topic tables

Cells cite source numbers. "same" = same as the cell to its left.

### Table 1. Tax rate schedules (taxable income where each rate starts; "over")

| Rate | S 2025 | HoH 2025 | MFS 2025 | MFJ 2025 | S 2026 | HoH 2026 | MFS 2026 | MFJ 2026 |
|---|---|---|---|---|---|---|---|---|
| 10% | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 12% | 11,925 | 17,000 | 11,925 | 23,850 | 12,400 | 17,700 | 12,400 | 24,800 |
| 22% | 48,475 | 64,850 | 48,475 | 96,950 | 50,400 | 67,450 | 50,400 | 100,800 |
| 24% | 103,350 | 103,350 | 103,350 | 206,700 | 105,700 | 105,700 | 105,700 | 211,400 |
| 32% | 197,300 | 197,300 | 197,300 | 394,600 | 201,775 | 201,750 | 201,775 | 403,550 |
| 35% | 250,525 | 250,500 | 250,525 | 501,050 | 256,225 | 256,200 | 256,225 | 512,450 |
| 37% | 626,350 | 626,350 | 375,800 | 751,600 | 640,600 | 640,600 | 384,350 | 768,700 |
| Source | S1 T3 | S1 T2 | S1 T4 | S1 T1 | S2 T3 | S2 T2 | S2 T4 | S2 T1 |

Base tax at each start (from S1, S2, for a step-function implementation): S 2025: 0; 1,192.50; 5,578.50; 17,651; 40,199; 57,231; 188,769.75. HoH 2025: 0; 1,700; 7,442; 15,912; 38,460; 55,484; 187,031.50. MFS 2025: as single to 57,231, then 101,077.25. S 2026: 0; 1,240; 5,800; 17,966; 41,024; 58,448; 192,979.25. HoH 2026: 0; 1,770; 7,740; 16,155; 39,207; 56,631; 191,171. MFS 2026: as single to 58,448, then 103,291.75. Arith check: every base equals the cumulative tax at the bracket start (all 42 non-joint bases, 2025 and 2026, recomputed by script this session, 0 differences).

### Table 2. Tax Table and Tax Computation Worksheet

| Item | S | HoH | MFS | MFJ | Source |
|---|---|---|---|---|---|
| Tax Table used when | taxable income < 100,000 | same | same | same | S4 line 16, S7 |
| Tax Table column | "Single" | "Head of a household" | "Married filing separately" | "Married filing jointly" | S4, S8 headers |
| TCW section | A | D | C | B | S4, S8 |
| 2025 TCW rows (rate: subtraction) | 22%: 5,086.00; 24%: 7,153.00; 32%: 22,937.00; 35%: 30,452.75; 37%: 42,979.75 | 22%: 6,825.00; 24%: 8,892.00; 32%: 24,676.00; 35%: 32,191.00; 37%: 44,718.00 | 22%: 5,086.00; 24%: 7,153.00; 32%: 22,937.00; 35%: 30,452.75; 37%: 37,968.75 | 22%: 10,172.00; 24%: 14,306.00; 32%: 45,874.00; 35%: 60,905.50; 37%: 75,937.50 | S4 |
| 2026 TCW rows | 22%: 5,288.00; 24%: 7,402.00; 32%: 23,544.00; 35%: 31,230.75; 37%: 44,042.75 | 22%: 7,099.00; 24%: 9,213.00; 32%: 25,353.00; 35%: 33,039.00; 37%: 45,851.00 | 22%: 5,288.00; 24%: 7,402.00; 32%: 23,544.00; 35%: 31,230.75; 37%: 38,917.75 | 12%: 496.00 (100,000 to 100,800); 22%: 10,576.00; 24%: 14,804.00; 32%: 47,088.00; 35%: 62,461.50; 37%: 77,835.50 | S8 |
| Table construction | round half up of schedule at row midpoint | same | same | same | Verified: 2025 (S4) and 2026 (S8, and S7 draft) all 2,062 rows x 4 columns, 0 mismatches |

Arith: every TCW row equals rate x income minus subtraction = schedule tax at both ends of the row (all 41 rows, both years, checked by script at the first and last dollar of each row, 0 differences).

### Table 3. Standard deduction

| Item | S | HoH | MFS | MFJ | Source |
|---|---|---|---|---|---|
| 2025 (as enacted by Public Law 119-21) | 15,750 | 23,625 | 15,750 | 31,500 | S2 sec 3.01, S4, S5, S29 |
| 2025 (pre-law, removed, do not use) | 15,000 | 22,500 | 15,000 | 30,000 | S1 sec 2.15(1) |
| 2026 | 16,100 | 24,150 | 16,100 | 32,200 | S2 sec 4.14, S6 |
| Zero when | n/a | never because of spouse (HoH may take standard even if spouse itemizes) | other spouse itemizes on a separate return (Form 1040 line 12b) | n/a | S4, S19, S29 |

### Table 4. Qualified Dividends and Capital Gain Tax Worksheet (and Form 6251 Part III lines 19 and 25)

| Line | S 2025 | HoH 2025 | MFS 2025 | MFJ 2025 | S 2026 | HoH 2026 | MFS 2026 | MFJ 2026 |
|---|---|---|---|---|---|---|---|---|
| Line 6 (0% top) | 48,350 | 64,750 | 48,350 | 96,700 | 49,450 | 66,200 | 49,450 | 98,900 |
| Line 13 (15% top) | 533,400 | 566,700 | 300,000 | 600,050 | 545,500 | 579,600 | 306,850 | 613,700 |
| Source | S1, S4, S14 | S1, S4, S14 | S1, S4, S14 | S1, S4, S14 | S2, S7 (draft), S15 (draft) | same | same | same |

### Table 5. Itemized deductions

| Item | S | HoH | MFS | MFJ | Source |
|---|---|---|---|---|---|
| SALT cap 2025 before phase-down | 40,000 | 40,000 | 20,000 | 40,000 | S9, S30 |
| SALT phase-down threshold 2025 (MAGI over) | 500,000 | 500,000 | 250,000 | 500,000 | S9, S30 |
| SALT floor 2025 | 10,000 | 10,000 | 5,000 | 10,000 | S9, S30 |
| SALT cap 2026 / threshold / floor | 40,400 / 505,000 / 10,000 | same | 20,200 / 252,500 / 5,000 | 40,400 / 505,000 / 10,000 | S10 (draft), S30 |
| Phase-down rate | 30% of excess | 30% | 30% of excess applied to the full amount, then halved (net 15%) | 30% | S9, S10 worksheet lines 7 to 10; S30 |
| MAGI where floor is reached | 600,000 (2025); 605,000 (2026) | same | 350,000 (2025); 353,833.33 (2026) | 600,000; 605,000 | Arith |
| Mortgage debt limit, post-12/15/2017 debt | 750,000 | 750,000 | 375,000 | 750,000 | S9, S10, S23, S30 |
| Mortgage debt limit, older debt | 1,000,000 | 1,000,000 | 500,000 | 1,000,000 | S9, S23 |
| Cash gifts to public charities limit | 60% of AGI | same | same (own AGI) | same | S30 |
| Must itemize if spouse itemizes | n/a | no | yes | n/a | S19, S21, S29 |
| Joint payments on a separate return | n/a | n/a | only what that spouse alone paid (property tax, mortgage interest on property held as tenants by the entirety; state tax rules in S21) | n/a | S21 |
| 2026 0.5% of AGI floor on gifts (itemizers) | 0.5% of own AGI | same | same | same | S3, S10 (draft) |
| 2026 non-itemizer cash gift deduction cap | 1,000 | 1,000 | 1,000 | 2,000 | S3, S7 (draft), S30; line on S6 (final) |
| 2026 limitation start (taxable income plus itemized over) | 640,600 | 640,600 | 384,350 | 768,700 | S10 (draft); equals 37% start in S2 per S3 |
| 2026 limitation rate | 5.4% (statute 2/37) | same | same | same | S3, S10 |
| 2025 limitation | none | none | none | none | S3 effective date |

### Table 6. Child tax credit, other dependents, additional child tax credit

| Item | S | HoH | MFS | MFJ | Source |
|---|---|---|---|---|---|
| Per qualifying child (2025, 2026) | 2,200 | 2,200 | 2,200 | 2,200 | S2, S11, S26 |
| Per other dependent | 500 | 500 | 500 | 500 | S11, S26 |
| Phase-out starts (modified AGI over) | 200,000 | 200,000 | 200,000 | 400,000 | S11 line 9, S26 |
| Reduction | 5% of excess rounded up to next 1,000 | same | same | same | S11 |
| Refundable cap per child | 1,700 | 1,700 | 1,700 | 1,700 | S1, S2, S11 |
| Refundable earned income floor and rate | 2,500, 15% | same | same | same | S11 |
| Who claims a shared child | n/a | the HoH (custodial) parent unless the tiebreaker says otherwise | one spouse only; if both claim, longer residence, then higher AGI | both together | S4, S19 |

### Table 7. Child and dependent care credit (Form 2441) and dependent care FSA

| Item | S | HoH | MFS | MFJ | Source |
|---|---|---|---|---|---|
| Credit allowed | yes | yes | only if considered unmarried (3 tests) | yes | S12, S13, S20, S25 |
| Expense cap | 3,000 / 6,000 | same | same | same | S12, S13 |
| Earned income limit (line 5) | own | own | own (only qualifying MFS can claim) | smaller of the two | S12 form line 5, S20 |
| 2025 percentage | 35% at AGI to 15,000, minus 1 point per 2,000 (or part), 20% over 43,000 | same | same | same | S12 |
| 2026 percentage | 50% to 15,000; minus 1 point per 2,000 to 35% at 43,000 to 75,000; minus 1 point per 2,000 over 75,000; 20% over 103,000 | same | same (if eligible) | 35% from 43,000 to 150,000; minus 1 point per 4,000 over 150,000; 20% over 206,000 | S3, S13 (draft) |
| FSA exclusion 2025 | 5,000 | 5,000 | 2,500 if not considered unmarried; 5,000 if considered unmarried | 5,000 | S12, S19, S20, S25 |
| FSA exclusion 2026 | 7,500 | 7,500 | 3,750 / 7,500 (same split) | 7,500 | S3, S13, S25 |
| FSA earned income limit (Part III line 19) | own (line 18) | own | spouse's earned income if not considered unmarried; own if considered unmarried | spouse's | S12, S25 |

### Table 8. Earned income credit

| Item (children 0 / 1 / 2 / 3+) | S and HoH 2025 | MFS 2025 | MFJ 2025 | S and HoH 2026 | MFS 2026 | MFJ 2026 | Source |
|---|---|---|---|---|---|---|---|
| Allowed | yes | only separated-spouse rule, needs a qualifying child (0-child: never) | yes | yes | same rule | yes | S4, S22, S27 |
| Credit rate % | 7.65 / 34 / 40 / 45 | same as S | same | same | same | same | S27 |
| Phase-out rate % | 7.65 / 15.98 / 21.06 / 21.06 | same as S | same | same | same | same | S27 |
| Earned income amount | 8,490 / 12,730 / 17,880 / 17,880 | same as S | same | 8,680 / 13,020 / 18,290 / 18,290 | same as S | same | S1, S2 |
| Maximum credit | 649 / 4,328 / 7,152 / 8,046 | same as S | same | 664 / 4,427 / 7,316 / 8,231 | same as S | same | S1, S2 |
| Phase-out starts | 10,620 / 23,350 / 23,350 / 23,350 | same as S | 17,730 / 30,470 x3 | 10,860 / 23,890 x3 | same as S | 18,140 / 31,160 x3 | S1, S2 |
| Phase-out complete | 19,104 / 50,434 / 57,310 / 61,555 | same as S | 26,214 / 57,554 / 64,430 / 68,675 | 19,540 / 51,593 / 58,629 / 62,974 | same as S | 26,820 / 58,863 / 65,899 / 70,244 | S1, S2, S22 |
| Investment income limit | 11,950 | 11,950 | 11,950 | 12,200 | 12,200 | 12,200 | S1, S2, S22 |
| EIC Table column | "Single, head of household, or qualifying surviving spouse" | same column (★) | "Married filing jointly" | same | same | same | S4, S8, S22 |
| Table reproduction | Verified: every $50-wide row of the 2025 (1,365 rows) and 2026 (1,396 rows) EIC Table, all 8 columns, 0 mismatches using the rule in Implementation notes | | | | | | S4, S8 |

### Table 9. Alternative minimum tax

| Item | S and HoH 2025 | MFS 2025 | MFJ 2025 | S and HoH 2026 | MFS 2026 | MFJ 2026 | Source |
|---|---|---|---|---|---|---|---|
| Exemption | 88,100 | 68,500 | 137,000 | 90,100 | 70,100 | 140,200 | S1, S2, S14, S15 |
| Phase-out starts (AMTI over) | 626,350 | 626,350 | 1,252,700 | 500,000 | 500,000 | 1,000,000 | same |
| Phase-out rate | 25% | 25% | 25% | 50% | 50% | 50% | S3, S14, S15, S28 |
| Exemption zero at | 978,750 | 900,350 | 1,800,700 | 680,200 | 640,200 | 1,280,400 | S1, S2, S14, S15 |
| MFS extra AMTI | n/a | lesser of 25% x (AMTI - 900,350) or 68,500; full at 1,174,350 | n/a | n/a | lesser of 50% x (AMTI - 640,200) or 70,100; full at 780,400 | n/a | S14, S15 (draft), S28 |
| 28% starts (line 6 over) | 239,100 | 119,550 | 239,100 | 244,500 | 122,250 | 244,500 | S1, S2, S14, S15 |
| 28% subtraction | 4,782 | 2,391 | 4,782 | 4,890 | 2,445 | 4,890 | S14, S15 |
| Part III lines 19 / 25 | Table 4 | Table 4 | Table 4 | Table 4 | Table 4 | Table 4 | S14, S15 |

### Table 10. Net investment income tax and Additional Medicare Tax (both years, not indexed)

| Item | S | HoH | MFS | MFJ | Source |
|---|---|---|---|---|---|
| NIIT threshold (MAGI over) | 200,000 | 200,000 | 125,000 | 250,000 | S4 Sch 2 line 12, S17, S32 |
| Additional Medicare threshold (Medicare wages over) | 200,000 | 200,000 | 125,000 | 250,000 | S16, S32 |
| Employer withholding trigger | 200,000 of wages from that employer | same | same | same (spouse's wages ignored) | S16, S32 3102(f) |
| Liability measured on | own wages | own wages | own wages | both spouses' wages | S16 |

### Table 11. HSA (per person)

| Item | Single or HoH | Married, each self-only | Married, either has family | Filing separately | Source |
|---|---|---|---|---|---|
| 2025 limit | 4,300 self-only / 8,550 family | each 4,300 | one 8,550 shared, split equally unless agreed | no change ("regardless of whether you file jointly or separately") | S18, S31 |
| 2026 limit | 4,400 / 8,750 | each 4,400 | one 8,750 shared | no change | S18 (RP final; 8889 draft) |
| Separate accounts | own | each own | each own | each own | S18 Pub 969 |

### 2026 basis by item

| Item | Basis |
|---|---|
| Rate schedules, standard deduction, QDCG thresholds, AMT amounts, EIC amounts, CTC amounts, health FSA | Final revenue procedure (S2) |
| Tax Table and TCW | Publication 1040 (2026) on irs-pdf, proof 1-Dec-2026 (S8); same rows in the draft instructions (S7) |
| Form 1040 lines (12b, 12e, 12f, 14) and standard deduction amounts printed on the form | Final form (S6) |
| Non-itemizer gift cap $1,000 / $2,000 | Statute (S3, S30) and draft instructions (S7); the final form line has no amount |
| Schedule 8812 | Final form (S11); instructions draft only (not needed) |
| SALT 2026 amounts and worksheet | Statute (S30) plus draft Schedule A instructions (S10) |
| 0.5% floor, 5.4% limitation and its per-status starts | Statute (S3) plus draft Schedule A instructions (S10); starts also equal the final 37% bracket starts (S2) |
| Form 2441 2026 table, FSA $7,500 / $3,750 | Statute (S3, S25) plus draft form and instructions (S13) |
| Form 6251 2026 including MFS add-back 640,200 / 780,400 | Final RP (S2) and statute (S3, S28) plus draft form and instructions (S15) |
| Form 8959 2026 | Statute (S32) plus draft form (S16); 2025 final form shows the same amounts |
| Form 8960 2026 | Final form (S17) plus statute (S32); threshold table in draft instructions |
| HSA 2026 | Final RP 2025-19 (S18) plus statute (S31); Form 8889 instructions draft |
| EIC 2026 rules | Final Pub 596 (2026) (S22) and final RP (S2) |
| Mortgage limits 2026 | Statute (S3 sec. 70108, S30) plus draft Schedule A instructions (S10) |

## Implementation notes

Order of computation for one return. For MFS, run this once per spouse with that spouse's own items (S4: "you generally report only your own income, deductions, and credits"), then couple the two returns where marked.

1. **Status inputs.** `status` in {single, hoh, mfs, mfj}. For mfs also: `livedApartLast6Months`, `legallySeparatedWrittenAgreement`, `paidOverHalfHomeCost`, `qualifyingChildLivedOverHalfYear` (drives 2441 credit, FSA limit, EIC). Do not offer qualifying surviving spouse (not researched here).
2. **Wages and AGI.** Unchanged per person (spec section 4). MFS: only that spouse's box 1 and that spouse's investment income (non-community-property states; S4 points community property to Pub. 555, not fetched).
3. **Standard deduction.** Table 3. MFS: if the other spouse itemizes, standard = 0 (S29). So for MFS decide itemizing jointly: either both itemize or both take standard; compare total tax of both returns under both choices (S19: "You both must use the same method of claiming deductions").
4. **Schedule A.**
   a. Line 5d = state and local taxes paid by this filer. MFS: only amounts that spouse alone paid (S21 Table 1); for a joint state return with joint and several liability, the state income tax that spouse alone paid.
   b. Line 5e: if 5d <= floor (10,000; MFS 5,000) enter 5d. Else worksheet: L1 = 40,000 (2026: 40,400) for every status; L4 = AGI (no foreign exclusions here); L5 = 500,000 (2026: 505,000), MFS half; L6 = max(0, L4 - L5); L7 = 30% x L6; L8 = L1 - L7; L9 = max(L8, 10,000); L10 = min(L9, 5d) for S, HoH, MFJ and min(L9 / 2, 5d) for MFS. Keep the 30% product in cents; the 2026 MFS threshold (252,500) and halving can create cents. Rounding: see open question 3.
   c. Mortgage interest: cap principal at 750,000 (MFS 375,000) of post-2017 debt (spec already treats interest as an input; the cap matters only if the calculator ever asks for loan balance).
   d. Gifts: 60% of this return's AGI; 2026 0.5% floor on this return's AGI (S10 worksheet, keep cents, round result).
   e. 2026 line 18 limitation: L4 = AGI (no 13a/13b in scope); L5 = 768,700 MFJ, 640,600 S and HoH, 384,350 MFS; if L4 > L5: L7 = min(L1, L4 - L5); L8 = 5.4% x L7; L9 = L1 - L8.
   f. Itemize when itemized > standard (spec), except MFS coupling in step 3.
5. **2026 non-itemizer gift deduction** (line 12f): min(cash gifts to public charities, 1,000; MFJ 2,000). Only for a return that does not itemize. MFS whose spouse itemizes: see open question 1.
6. **Taxable income** = AGI - (standard or itemized) - line 12f (2026), floor 0.
7. **Regular tax.** If qualified dividends or long-term gains: QDCG worksheet with Table 4 thresholds by status; lines 22 and 24 use the Tax Table if their amount < 100,000, else the TCW section for that status; keep cents; round only line 25 half up (existing spec rule). Else: taxable income < 100,000 uses the Tax Table: rows 0-5, 5-15, 15-25, then $25 rows to 3,000, then $50 rows to 100,000 (row edges verified for all four columns this session); tax = round half up of the status schedule at the row midpoint. 100,000 or more: TCW section for the status (rate x TI - subtraction, cents kept, then whole dollars per spec rounding).
8. **AMT (Form 6251).** Line 4 AMTI as today. MFS only: if line 4 > zero-exemption point (900,350 in 2025; 640,200 in 2026) add min(rate x (line 4 - point), exemption) where rate is 25% (2025) / 50% (2026). Exemption worksheet with Table 9 values; line 5 = max(0, exemption - rate x max(0, line 4 - phase-out start)). Line 6 = line 4 - line 5. Line 7: 26% up to 239,100 / 244,500 (MFS 119,550 / 122,250), else 28% x line 6 - 4,782 / 4,890 (MFS 2,391 / 2,445). Part III with Table 4 thresholds. HoH uses the Single row everywhere on Form 6251.
   Correction (2026-12-10): not everywhere. Head of household has its own amounts on Form 6251 Part III lines 19 and 25 (the Table 4 head of household thresholds: 64,750 / 566,700 in 2025, 66,200 / 579,600 in 2026; S14, S15). The Single row applies to the exemption, phase-out and 28% amounts only.
9. **Child tax credit (Schedule 8812).** Line 9 = 400,000 MFJ else 200,000. Line 10 = excess rounded up to next 1,000. Line 11 = 5%. Everything else unchanged. MFS: each child counted on exactly one spouse's return (tiebreaker or agreement, S19); dependent count inputs must be split per spouse.
10. **Form 2441.** Eligible if status in {single, hoh, mfj}, or mfs with all three "considered unmarried" tests (S12). Line 5 = line 4 (own earned income) for every status except MFJ. Line 8 percentage: 2025 one table for all (S12). 2026: non-joint column of S13 (step 2,000 over 75,000; 20% over 103,000) for S, HoH and eligible MFS; joint column for MFJ. Rule: pct = 50 - min(15, ceil(max(0, AGI - 15,000) / 2,000)) and then minus ceil(max(0, AGI - 75,000) / 2,000) for non-joint (ceil(max(0, AGI - 150,000) / 4,000) for joint), floor 20 (S3 "or fraction thereof"; checked by script against all 62 rows of both S13 columns, 0 mismatches). Part III line 21: 5,000 (2026: 7,500), but 2,500 (2026: 3,750) for MFS not considered unmarried; line 19 = spouse's earned income for MFS not considered unmarried, own otherwise. An ineligible MFS spouse still runs Part III for the FSA exclusion (S12: "you can generally take the exclusion").
11. **EIC.** Status gate: S, HoH, MFJ allowed; MFS only with 32(d)(2)(B): a qualifying child lived with the filer over half the year and (spouse lived elsewhere the last 6 months, or legally separated under a written agreement and not in the same household at year end). Qualifying MFS and HoH use the Single parameters (S1, S2). Table rule (verified): credit = round half up of min(rate x row midpoint, maximum) - phase-out rate x max(0, midpoint - start), except a row strictly containing the earned income amount or the phase-out start shows the maximum (same rule as file 09; reproduced for all non-joint columns this session). Investment income limit same for every status.
12. **NIIT (Form 8960).** Line 14 = 250,000 MFJ, 125,000 MFS, 200,000 S and HoH. Line 9b proration unchanged (per return).
13. **Additional Medicare (Form 8959).** Line 5 = 250,000 MFJ, 125,000 MFS, 200,000 S and HoH; line 7 = 0.9% x max(0, Medicare wages on this return - line 5). Withholding (Part V line 22) = 0.9% of each employee's Medicare wages over 200,000 per employer, whatever the status (S32 3102(f)); it is a payment, credited with income tax withholding (line 24 to Form 1040 line 25c). Schedule 8812 line 21 (3+ children) uses line 7 and this return's own withholding.
14. **HSA.** No status change. If either spouse has family coverage, enforce one family limit across both spouses' payroll HSA (split chosen by the user; default equal). Each self-only spouse keeps a separate self-only limit.
15. **Total tax** formula unchanged per return. For MFS show both returns and their sum; comparing with MFJ is the reason most users would choose MFS.

Head of household hint and questions (plain words, from S4, S19, S24):

- Hint: "You can use Head of household if, on December 31, you were unmarried (or married but your spouse did not live in your home for the last 6 months of the year), you paid more than half the cost of running your home, and a child or other relative you support lived with you for more than half the year."
- Questions the page can ask: (1) Were you married on December 31? (2) If married: did your spouse live in your home at any time in the last 6 months of the year? (3) Did you pay more than half of rent or mortgage interest, property tax, home insurance, repairs, utilities and food eaten at home? (4) Did a child (son, daughter, stepchild, foster child, grandchild, sibling) who you can claim live with you more than half the year? If married and living apart, the person must be your child, stepchild or foster child who you can claim (or could claim but for the other parent's release). (5) Or: did you pay more than half the cost of a home where your parent lived all year and you can claim the parent?
- Warn: a married person who qualifies as Head of household is still "married" for the earned income credit unless the separated-spouse test is also met (S19 "not for other purposes, such as claiming the EIC"; S27 uses 7703(a)). In practice the HoH living-apart tests usually satisfy it (child over half the year plus spouse elsewhere the last 6 months), but the calculator should test the EIC rule on its own inputs.

Worked examples (Arith from quoted inputs; table cells quoted):

| # | Case | Result |
|---|---|---|
| 1 | 2025 Single, TI 60,000, qualified dividends 20,000 | QDCG: L5 40,000; L6 48,350; L9 8,350 at 0%; L12 11,650; L13 533,400; L17 11,650; L18 1,747.50; L22 Table row 40,000-40,050 Single = 4,565 (S4); L23 6,312.50; L24 Table row 60,000-60,050 Single = 8,120 (S4); L25 = 6,313 |
| 2 | 2025 HoH, TI 50,020 | Table row 50,000-50,050 HoH = 5,663 (S4); midpoint 50,025: 1,700 + 12% x 33,025 = 5,663.00 |
| 3 | 2025 MFS, MAGI 300,000, SALT paid 30,000 | L1 40,000; L6 50,000; L7 15,000; L8 25,000; L9 25,000; L10 min(12,500, 30,000) = 12,500. Statute: half of (40,000 - 30% x 50,000) = 12,500 |
| 4 | 2026 MFS, MAGI 300,000, SALT paid 30,000 | L1 40,400; L6 47,500; L7 14,250; L8 26,150; L10 min(13,075, 30,000) = 13,075 |
| 5 | 2025 MFS, MAGI 400,000, SALT paid 30,000 | L8 = 40,000 - 45,000 < 10,000, L9 10,000, L10 = 5,000 |
| 6 | 2025 Single, MAGI 550,000, SALT paid 45,000 | L8 = 40,000 - 15,000 = 25,000; L10 = 25,000 |
| 7 | 2026 MFS, AGI 500,000, itemized 40,000 | L6 = 500,000 - 384,350 = 115,650; L7 = 40,000; L8 = 2,160; line 18 = 37,840 |
| 8 | 2026 MFS, AMTI 700,000 | add-back min(50% x 59,800, 70,100) = 29,900; line 4 = 729,900; exemption 0; line 7 = 28% x 729,900 - 2,445 = 201,927 |
| 9 | 2026 Single, AMTI 600,000 | exemption 90,100 - 50% x 100,000 = 40,100; line 6 559,900; line 7 = 28% x 559,900 - 4,890 = 151,882 |
| 10 | 2025 MFS (and Single) one employer, Medicare wages 210,000 | Withheld 0.9% x 10,000 = 90 in both cases. Liability MFS 0.9% x 85,000 = 765 (owes 675 more); Single 90 (owes 0) |
| 11 | 2025 Single, AGI 230,000, two children | 2 x 2,200 = 4,400; line 10 30,000; line 11 1,500; credit before tax limit 2,900. MFJ same AGI: no reduction |
| 12 | 2026 HoH vs MFJ, AGI 90,000, two children, expenses 6,000 | HoH 27% (89,000-91,000 non-joint row) = 1,620; MFJ 35% = 2,100. 2025 both 20% = 1,200 |
| 13 | 2025 HoH, one child, earned income = AGI 30,020 | EIC Table row 30,000-30,050 Single/HoH 1 child = 3,261 (S4); midpoint: 4,328 - 15.98% x 6,675 = 3,261.33 |

## Open questions and unverified items

1. **MFS whose spouse itemizes, 2026 non-itemizer gift deduction.** 170(p) allows the deduction "if the individual does not elect to itemize". An MFS filer whose spouse itemizes has a zero standard deduction and "should itemize" (S19, S21), but no fetched text says whether that filer may decline to itemize and still take line 12f. Not found in S6, S7, S10 or S19. Recommended: treat the MFS pair as both itemizing or both not (S19 "You both must use the same method"), so line 12f applies only when both take the standard deduction; flag as unresolved.
2. **2026 draft wording.** S10's What's New names only the MFS threshold ($384,350) for the 5.4% limitation; the line 18 text and worksheet give all three. Treat the worksheet as controlling.
3. **Rounding of MFS SALT line 10.** "Half the amount on line 9" can end in .50 (and the 2026 threshold creates cents). The Schedule A instructions do not say how to round. Spec rule (whole dollars, half up per form line) would apply; not confirmed by IRS text.
4. **Community property states.** Not researched (Pub. 555 not fetched). Irrelevant for New Jersey and New York residents.
5. **Qualifying surviving spouse.** Not researched; uses the joint schedule per S1 and S4, but its eligibility tests were not fetched.
6. **Form 2441 2026 table** is in draft instructions only; it matches the statute exactly (S3) for every row.
7. **AMT 2026 MFS add-back** constants (640,200, 780,400, 50%) appear only in the draft instructions; they follow from S2 and S28 (zero point 500,000 + 70,100 / 0.5 = 640,200; 640,200 + 70,100 / 0.5 = 780,400). Arith matches.
8. **Pub. 501 (2026), 503 (2026), 504 (2026), 936 (2026)** were not available; the 2025 editions were used for rules that the statute shows unchanged.
9. **Cornell 170(p)** prints "not in excess of 1,000" without the dollar sign; the enacted text (S3) has "$1,000 ($2,000". Use S3.
10. **docs/sources.md F1040-25** (https://www.irs.gov/pub/irs-pdf/f1040.pdf) now returns the 2026 form ("Created 11/17/26"); likewise F8960 now returns the 2026 form and P596 the 2026 edition. The 2025 versions are at the irs-prior URLs listed below. Whoever next edits sources.md should repoint them; this file did not change sources.md.
11. **Status-dependent items found but out of the calculator's current scope** (from S4, S10, S19): capital loss limit 1,500 MFS vs 3,000 others; Schedule 1-A tips, overtime and senior deductions not allowed for MFS; student loan interest and education credits not allowed for MFS; 2026 mortgage insurance premium phase-out (100,000; MFS 50,000, steps of 10,000; MFS 5,000); Social Security benefit taxation (MFS living together); additional standard deduction for age 65 or blind (2,000 / 2,050 unmarried vs 1,600 / 1,650 married; S1, S2). None needed unless scope grows.
12. **State side.** New York and New Jersey status rules are not covered here (see file 15 for New Jersey).

## New sources

| Short id | Issuer | Title | Year | URL |
|---|---|---|---|---|
| F1040-25P | IRS | Form 1040 (2025), prior-year copy | 2025 | https://www.irs.gov/pub/irs-prior/f1040--2025.pdf |
| F1040-26 | IRS | Form 1040 (2026), final, "Created 11/17/26" | 2026 | https://www.irs.gov/pub/irs-pdf/f1040.pdf |
| F8959-26D | IRS | Form 8959 (2026) DRAFT, "Created 5/27/26" | 2026 | https://www.irs.gov/pub/irs-dft/f8959--dft.pdf |
| F8960-25P | IRS | Form 8960 (2025), prior-year copy | 2025 | https://www.irs.gov/pub/irs-prior/f8960--2025.pdf |
| F8960-26 | IRS | Form 8960 (2026), final | 2026 | https://www.irs.gov/pub/irs-pdf/f8960.pdf |
| P501-25 | IRS | Publication 501 (2025), Dependents, Standard Deduction, and Filing Information | 2025 | https://www.irs.gov/pub/irs-pdf/p501.pdf |
| P503-25 | IRS | Publication 503 (2025), Child and Dependent Care Expenses | 2025 | https://www.irs.gov/pub/irs-pdf/p503.pdf |
| P504-25 | IRS | Publication 504 (2025), Divorced or Separated Individuals | 2025 | https://www.irs.gov/pub/irs-pdf/p504.pdf |
| P596-26 | IRS | Publication 596 (2026), Earned Income Credit (proof 2-Dec-2026) | 2026 | https://www.irs.gov/pub/irs-pdf/p596.pdf |
| P596-25P | IRS | Publication 596 (2025), prior-year copy (downloaded, not quoted) | 2025 | https://www.irs.gov/pub/irs-prior/p596--2025.pdf |
| P936-25 | IRS | Publication 936 (2025), Home Mortgage Interest Deduction | 2025 | https://www.irs.gov/pub/irs-pdf/p936.pdf |
| IRC2 | Cornell LII copy of statute | 26 U.S.C. 2, definitions including head of household | current text | https://www.law.cornell.edu/uscode/text/26/2 |
| IRC24 | Cornell LII copy of statute | 26 U.S.C. 24, child tax credit | current text | https://www.law.cornell.edu/uscode/text/26/24 |
| IRC55 | Cornell LII copy of statute | 26 U.S.C. 55, alternative minimum tax | current text | https://www.law.cornell.edu/uscode/text/26/55 |
| IRC163 | Cornell LII copy of statute | 26 U.S.C. 163, interest (qualified residence interest) | current text | https://www.law.cornell.edu/uscode/text/26/163 |
| IRC1411 | Cornell LII copy of statute | 26 U.S.C. 1411, net investment income tax | current text | https://www.law.cornell.edu/uscode/text/26/1411 |
| IRC3101 | Cornell LII copy of statute | 26 U.S.C. 3101, employee Medicare tax including Additional Medicare Tax | current text | https://www.law.cornell.edu/uscode/text/26/3101 |
| IRC3102 | Cornell LII copy of statute | 26 U.S.C. 3102, employer withholding (3102(f)) | current text | https://www.law.cornell.edu/uscode/text/26/3102 |
| IRC7703 | Cornell LII copy of statute | 26 U.S.C. 7703, determination of marital status | current text | https://www.law.cornell.edu/uscode/text/26/7703 |

Already listed in `docs/sources.md` and used here: RP24-40, RP25-32, PL119-21, I1040-25, I1040-26D, P1040-26, ISA-25, ISA-26D, S8812-25, S8812-26, F2441-25, F2441-26D, I2441-25/I2441-26D, F6251-25, I6251-25, F6251-26D/I6251-26D, F8959-25, I8959, I8960-25/I8960-26D, I8889-25/I8889-26D, RP24-25/RP25-19, P969, IRC21, IRC32, IRC63, IRC129, IRC164, IRC170, IRC223.
