# Investment income (interest, dividends, capital gains and losses), NIIT and AMT: MFJ, NJ residents with NY wages, tax years 2025 and 2026

Researched 2026-12-09. Builds on files 01 to 06 in this folder (not repeated here). Every figure and rule below was read this session from a primary document downloaded and converted to text (PDF via pypdf, HTML stripped), or fetched page. Quotes are verbatim from that text with line-break hyphenation removed. "DRAFT" marks a 2026 IRS early-release draft; each such 2026 figure is cross-checked against Rev. Proc. 2025-32 where one exists. Out of scope: 25% unrecaptured section 1250 gain and 28% collectibles / section 1202 gain (Schedule D lines 18 and 19, which route the return to the Schedule D Tax Worksheet), Form 4952 investment-interest election, Form 2555, kiddie tax, wash sales, NJ partnership/S corp items.

## Source list (all fetched 2026-12-09)

| Key | Document | URL |
|---|---|---|
| RP24-40 | Rev. Proc. 2024-40 (2025 inflation adjustments) | https://www.irs.gov/pub/irs-drop/rp-24-40.pdf |
| RP25-32 | Rev. Proc. 2025-32 (2026 inflation adjustments) | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| I1040-25 | Instructions for Form 1040 (2025), final, proof stamp 25-Feb-2026 | https://www.irs.gov/pub/irs-pdf/i1040gi.pdf (byte-identical to https://www.irs.gov/pub/irs-prior/i1040gi--2025.pdf) |
| I1040-26D | Instructions for Form 1040 (2026), DRAFT | https://www.irs.gov/pub/irs-dft/i1040gi--dft.pdf |
| FSD-25 | Schedule D (Form 1040) 2025 | https://www.irs.gov/pub/irs-pdf/f1040sd.pdf |
| ISD-25 | Instructions for Schedule D (2025), proof 11-Dec-2025 | https://www.irs.gov/pub/irs-pdf/i1040sd.pdf |
| ISD-26D | Instructions for Schedule D (2026), DRAFT | https://www.irs.gov/pub/irs-dft/i1040sd--dft.pdf |
| F8960 | Form 8960 (2026), "Created 6/1/26" | https://www.irs.gov/pub/irs-pdf/f8960.pdf |
| I8960-25 | Instructions for Form 8960 (2025), proof 4-Feb-2026 | https://www.irs.gov/pub/irs-pdf/i8960.pdf |
| I8960-26D | Instructions for Form 8960 (2026), DRAFT | https://www.irs.gov/pub/irs-dft/i8960--dft.pdf |
| F6251-25 / I6251-25 | Form 6251 (2025) "Created 9/17/25" and instructions | https://www.irs.gov/pub/irs-pdf/f6251.pdf , https://www.irs.gov/pub/irs-pdf/i6251.pdf |
| F6251-26D / I6251-26D | Form 6251 (2026) DRAFT "Created 5/26/26" and instructions DRAFT | https://www.irs.gov/pub/irs-dft/f6251--dft.pdf , https://www.irs.gov/pub/irs-dft/i6251--dft.pdf |
| S1A-26 | Schedule 1-A (2026) | https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf |
| S8812-26 | Schedule 8812 (2026) "Created 8/18/26" | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf |
| ISA-25 / ISA-26D | Instructions for Schedule A 2025 / 2026 DRAFT | https://www.irs.gov/pub/irs-pdf/i1040sca.pdf , https://www.irs.gov/pub/irs-dft/i1040sca--dft.pdf |
| P526 | Publication 526 (2025) | https://www.irs.gov/pub/irs-pdf/p526.pdf |
| P596 | Publication 596 (2026), proof 2-Dec-2026 | https://www.irs.gov/pub/irs-pdf/p596.pdf |
| I8959 | Instructions for Form 8959 (2025) | https://www.irs.gov/pub/irs-pdf/i8959.pdf |
| IRC | 26 U.S.C. 55, 1211, 1212, 1222, 1411, 32 (Cornell LII) | https://www.law.cornell.edu/uscode/text/26/1411 (and /55, /1211, /1212, /1222, /32) |
| IT-203-I | NY IT-203 instructions (2025) | https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf |
| IT-203 | NY IT-203 form (2025) | https://www.tax.ny.gov/pdf/2025/inc/it203_2025_fill_in.pdf |
| NYTL631 / NYTL612 | NY Tax Law 631 (latest revision 2019-04-19), 612 | https://www.nysenate.gov/legislation/laws/TAX/631 , https://www.nysenate.gov/legislation/laws/TAX/612 |
| NJI-25 / NJI-26 | NJ-1040 instructions 2025 / 2026 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf , https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf |
| NJIT9 | NJ Division of Taxation "Capital Gains" page, last updated 03/31/26 | https://www.nj.gov/treasury/taxation/njit9.shtml |
| GIT-5 | NJ GIT-5 Nontaxable Investment Income (January 2026) | https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git5.pdf |
| GIT-3W | NJ GIT-3W Credit for Income Taxes Paid to Other Jurisdictions (Wage Income), January 2026 | https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git3w.pdf |

Not found: no 2026 NY IT-203-I (https://www.tax.ny.gov/pdf/2026/inc/it203i_2026.pdf returned 404 again today). No NJ GIT-9 at .../git9.pdf (404); the NJIT9 web page is the Division's capital gains guidance.

---

## FEDERAL

### 1. Qualified dividends and long-term capital gain rates (MFJ)

| Item | 2025 | 2026 | Source URL | Verbatim quote |
|---|---|---|---|---|
| 0% rate ends (max zero rate amount), MFJ | $96,700 | $98,900 | RP24-40 sec. 3.03; RP25-32 sec. 4.03 | 2025: "Married Individuals Filing Joint Returns and Surviving Spouse $96,700 $600,050". 2026: "Married Individuals Filing Joint Returns and Surviving Spouse $98,900 $613,700" |
| 15% rate ends (max 15% rate amount), MFJ | $600,050 | $613,700 | same | same |
| 20% | above those amounts | same | I1040-25 QDCGT line 21 | "21. Multiply line 20 by 20% (0.20)" |
| Thresholds measured on | TAXABLE income (Form 1040 line 15), gains stacked on top of ordinary income | same | I1040-25 QDCGT lines 1, 6, 7 | "1. Enter the amount from Form 1040 or 1040-SR, line 15" / "7. Enter the smaller of line 1 or line 6" |
| Same numbers on the worksheet | yes | yes (DRAFT) | I1040-25 p.38; I1040-26D p.41 | 2025: "$96,700 if married filing jointly or qualifying surviving spouse" / "$600,050 if married filing jointly". 2026 DRAFT: "$98,900 if married filing jointly or qualifying surviving spouse" / "$613,700 if married filing jointly or qualifying surviving spouse" |
| Qualified dividends | Form 1040 line 3a (subset of ordinary dividends line 3b); 1099-DIV box 1b | same | I1040-25 line 3a | "Qualified dividends are also included in the ordinary dividend total required to be shown on line 3b. ... Generally, these dividends are shown in box 1b of Form(s) 1099-DIV." |
| Holding period exclusion | stock held less than 61 days in 121-day window around ex-dividend date is not qualified | same | I1040-25 line 3a | "Dividends you received on any share of stock that you held for less than 61 days during the 121-day period that began 60 days before the ex-dividend date." |
| Long-term vs short-term | long term = held more than 1 year | same (statute) | IRC 1222 | "The term 'long-term capital gain' means gain from the sale or exchange of a capital asset held for more than 1 year" |
| Net capital gain (taxed at preferential rate) | net LTCG minus net STCL; net STCG is ordinary income | same | IRC 1222(11) | "The term 'net capital gain' means the excess of the net long-term capital gain for the taxable year over the net short-term capital loss for such year." |
| When QDCGT applies | qualified dividends on 3a, or capital gain distributions on 7a without Schedule D, or Schedule D lines 15 and 16 both > 0, and Schedule D lines 18/19 zero | same (DRAFT) | I1040-25 line 16; FSD-25 line 20 | "You reported qualified dividends on Form 1040 or 1040-SR, line 3a. • You don't have to file Schedule D and you reported capital gain distributions on Form 1040 or 1040-SR, line 7a. • You are filing Schedule D, and Schedule D, lines 15 and 16, are both more than zero." / FSD-25: "Are lines 18 and 19 both zero or blank and you are not filing Form 4952? Yes. Complete the Qualified Dividends and Capital Gain Tax Worksheet" |
| Out of scope | 25% / 28% gains -> Schedule D Tax Worksheet | | ISD-25 | "Complete this worksheet only if line 18 or line 19 of Schedule D is more than zero and lines 15 and 16 of Schedule D are gains" |

#### Qualified Dividends and Capital Gain Tax Worksheet (QDCGT), Form 1040 line 16. Text identical in 2025 final and 2026 DRAFT except the dollar amounts on lines 6 and 13.

Source: I1040-25 p.38 and I1040-26D p.41. Verbatim line text (abridged only by dropping the Form 2555 clauses):

1. "Enter the amount from Form 1040 or 1040-SR, line 15" (taxable income).
2. "Enter the amount from Form 1040 or 1040-SR, line 3a" (qualified dividends).
3. "Are you filing Schedule D? Yes. Enter the smaller of line 15 or line 16 of Schedule D. If either line 15 or line 16 is blank or a loss, enter -0-. No. Enter the amount from Form 1040 or 1040-SR, line 7a."
4. "Add lines 2 and 3"
5. "Subtract line 4 from line 1. If zero or less, enter -0-" (ordinary taxable income)
6. 2025: "$96,700 if married filing jointly"; 2026 DRAFT: "$98,900 if married filing jointly"
7. "Enter the smaller of line 1 or line 6"
8. "Enter the smaller of line 5 or line 7"
9. "Subtract line 8 from line 7. This amount is taxed at 0%"
10. "Enter the smaller of line 1 or line 4"
11. "Enter the amount from line 9"
12. "Subtract line 11 from line 10"
13. 2025: "$600,050 if married filing jointly"; 2026 DRAFT: "$613,700 if married filing jointly"
14. "Enter the smaller of line 1 or line 13"
15. "Add lines 5 and 9"
16. "Subtract line 15 from line 14. If zero or less, enter -0-"
17. "Enter the smaller of line 12 or line 16"
18. "Multiply line 17 by 15% (0.15)"
19. "Add lines 9 and 17"
20. "Subtract line 19 from line 10"
21. "Multiply line 20 by 20% (0.20)"
22. "Figure the tax on the amount on line 5. If the amount on line 5 is less than $100,000, use the Tax Table to figure the tax. If the amount on line 5 is $100,000 or more, use the Tax Computation Worksheet"
23. "Add lines 18, 21, and 22"
24. "Figure the tax on the amount on line 1. If the amount on line 1 is less than $100,000, use the Tax Table to figure the tax. If the amount on line 1 is $100,000 or more, use the Tax Computation Worksheet"
25. "Tax on all taxable income. Enter the smaller of line 23 or line 24. Also include this amount on the entry space on Form 1040 or 1040-SR, line 16."

Tax Table interaction and rounding:
- Lines 22 and 24 each pick Table vs Tax Computation Worksheet independently by their own amount; a return can use the Table for line 22 (ordinary part under $100,000) and the TCW for line 24. The Table is the $50-band midpoint table documented in file 01 (whole dollars). Lines 18 and 21 can carry cents (15% or 20% of a whole-dollar amount).
- No rounding instruction inside the worksheet. The general rule (file 01, I1040-25 "Rounding Off to Whole Dollars": "include cents when adding the amounts and round off only the total") supports keeping cents on 18 and 21 and rounding line 23/25 half-up. See AMBIGUITIES 1.
- Line 24 is a ceiling: line 25 is never more than regular-schedule tax on all income.

### 2. Capital gains and losses: netting, $3,000 limit, carryover

| Item | 2025 | 2026 | Source URL | Verbatim quote |
|---|---|---|---|---|
| Netting | Schedule D line 7 = net short-term; line 15 = net long-term; line 16 = line 7 + line 15 | same | FSD-25 | "16 Combine lines 7 and 15 and enter the result" |
| Loss limit against other income | lesser of net loss or $3,000 (MFJ; $1,500 MFS) | same (statute, not indexed; draft repeats it) | IRC 1211(b); FSD-25 line 21; ISD-26D | Statute: "losses from sales or exchanges of capital assets shall be allowed only to the extent of the gains from such sales or exchanges, plus (if such losses exceed such gains) the lower of (1) $3,000 ($1,500 in the case of a married individual filing a separate return), or (2) the excess of such losses over such gains." FSD-25: "If line 16 is a loss, enter here and on Form 1040 ... line 7a, the smaller of: The loss on line 16; or ($3,000)". ISD-26D: "You can deduct capital losses up to the amount of your capital gains plus $3,000 ($1,500 if married filing separately)." |
| Loss year and qualified dividends | QDCGT still used if there are qualified dividends; Schedule D line 3 entry is 0 | same | FSD-25 line 22; QDCGT line 3 | "Do you have qualified dividends on Form 1040 ... line 3a? Yes. Complete the Qualified Dividends and Capital Gain Tax Worksheet" / "If either line 15 or line 16 is blank or a loss, enter -0-." |
| Carryover character | excess net ST loss carries as ST; excess net LT loss carries as LT; the $3,000 used counts as ST gain first | same | IRC 1212(b) | "(A) the excess of the net short-term capital loss over the net long-term capital gain for such year shall be a short-term capital loss in the succeeding taxable year, and (B) the excess of the net long-term capital loss over the net short-term capital gain ... shall be a long-term capital loss in the succeeding taxable year." / "(2) ... there shall be treated as a short-term capital gain in the taxable year an amount equal to the lesser of (i) the amount allowed for the taxable year under paragraph (1) or (2) of section 1211(b), or (ii) the adjusted taxable income" |
| Carryover worksheet | ISD-25 Capital Loss Carryover Worksheet, 13 lines (below) | 2026 draft has the same worksheet "from 2025 to 2026" | ISD-25; ISD-26D | "Use this worksheet to figure your capital loss carryovers from 2025 to 2026 if your 2025 Schedule D, line 21, is a loss" |

Carryover worksheet (ISD-25, prior year = PY): 1 = PY Form 1040 line 15 (may be negative); 2 = PY Schedule D line 21 loss as positive; 3 = max(0, 1 + 2); 4 = min(2, 3); 5 = PY line 7 loss as positive (else 0 and skip to 9); 6 = PY line 15 gain (else 0); 7 = 4 + 6; 8 = ST carryover = max(0, 5 - 7), to Schedule D line 6; 9 = PY line 15 loss as positive; 10 = PY line 7 gain (else 0); 11 = max(0, 4 - 5); 12 = 10 + 11; 13 = LT carryover = max(0, 9 - 12), to Schedule D line 14. Verbatim: "8. Short-term capital loss carryover for 2025. Subtract line 7 from line 5. If zero or less, enter -0-." / "13. Long-term capital loss carryover for 2025. Subtract line 12 from line 9."

### 3. Net Investment Income Tax (Form 8960)

| Item | 2025 | 2026 | Source URL | Verbatim quote |
|---|---|---|---|---|
| Rate and base | 3.8% of lesser of NII or (MAGI - threshold) | same | IRC 1411(a)(1) | "a tax equal to 3.8 percent of the lesser of (A) net investment income for such taxable year, or (B) the excess (if any) of (i) the modified adjusted gross income for such taxable year, over (ii) the threshold amount." |
| MFJ threshold | $250,000 | $250,000 | IRC 1411(b)(1); I8960-26D line 14 | "in the case of a taxpayer making a joint return under section 6013 or a surviving spouse ... $250,000". DRAFT: "Married filing jointly $250,000" |
| Indexed? | No. 1411 contains no inflation-adjustment provision (text searched for "inflation", "cost-of-living", "adjusted for": 0 hits). Only the estates/trusts threshold references a bracket | same | IRC 1411 | 1411(b) gives fixed dollars only; contrast 1411(a)(2)(B)(ii) for trusts: "the dollar amount at which the highest tax bracket in section 1(e) begins" |
| MAGI | AGI (plus foreign earned income exclusion, CFC/PFIC rules): for this couple MAGI = AGI | same | I8960-25 line 13 | "If you didn't exclude any amounts from your gross income under section 911 and you don't own an interest in a CFC or PFIC, your MAGI is your AGI as reported on Form 1040 or 1040-SR." |
| NII components for this couple | line 1 taxable interest (1040 line 2b); line 2 ordinary dividends (1040 line 3b, includes qualified); line 5a net gain (1040 line 7a + Schedule 1 line 4) | same | F8960; I8960-25 | "Form 1040 or 1040-SR, line 2b." / "Form 1040 or 1040-SR, line 3b." / "Form 1040 or 1040-SR, line 7a, and Schedule 1 (Form 1040), line 4." |
| Capital loss in NII | Line 5a takes 1040 line 7a, which is already capped at -$3,000; line 12 "If zero or less, enter -0-" | same | F8960 lines 5a, 12 | "12 Net investment income. Subtract Part II, line 11, from Part I, line 8. ... If zero or less, enter -0-" |
| Wages | not NII | same | IRC 1411(c)(1) | NII is "gross income from interest, dividends, annuities, royalties, and rents ... other gross income derived from a trade or business described in paragraph (2) ... net gain ... attributable to the disposition of property" (wages are not in the list) |
| Line 9b state income tax deduction | itemizers may subtract the portion of state/local income tax (and property tax) allocable to NII, any reasonable method, subject to the SALT cap | same; 2026 also subject to IRC 68 worksheet | I8960-25 line 9b; I8960-26D | "Include state, local, and foreign income taxes you paid for the tax year that are attributable to NII." / "You can determine the portion ... allocable to NII using any reasonable method." / "Certain taxes under section 164(a) reported as itemized deductions, if properly deducted on your return". 2026 DRAFT: "Beginning in 2026, your deduction for state, local, and foreign income taxes may be limited if your taxable income is more than the threshold amount." |
| Tax-exempt interest | not NII (not in gross income) | same | IRC 1411(c)(1)(A)(i) | "gross income from interest" |

Form 8960 line flow (F8960): 1 interest; 2 ordinary dividends; 5a net gain/loss; 5d = 5a + 5b + 5c; 8 = 1 + 2 + 3 + 4c + 5d + 6 + 7; 9b allocable state taxes; 11 = 9d + 10; 12 = max(0, 8 - 11); 13 MAGI; 14 $250,000; 15 = max(0, 13 - 14); 16 = min(12, 15); 17 = 16 x 3.8% ("Multiply line 16 by 3.8% (0.038)").

### 4. Alternative Minimum Tax (Form 6251) for this couple

| Item | 2025 | 2026 | Source URL | Verbatim quote |
|---|---|---|---|---|
| Line 1a | Form 1040 line 14 minus Schedule 1-A senior deduction (2025 S1A line 37) | Form 1040 line 14 minus Schedule 1-A line 43 (senior deduction) | F6251-25; F6251-26D; S1A-26 | 2025: "1a Subtract Schedule 1-A (Form 1040), line 37, from Form 1040, 1040-SR, or 1040-NR, line 14". 2026 DRAFT: "1a Subtract Schedule 1-A (Form 1040), line 43, from Form 1040 ... line 14". S1A-26: "43 Enhanced deduction for seniors. Add lines 42a and 42b" |
| Line 1b | AGI minus line 1a (= taxable income + senior deduction) | same | F6251-25 | "b Subtract line 1a from Form 1040, 1040-SR, or 1040-NR, line 11b (if less than zero, enter as a negative amount)" |
| Senior deduction is ADDED BACK (corrects file 01, which says it is not) | yes | yes | I6251-25 What's New | "The deduction is treated as a personal exemption that is added back to alternative minimum taxable income as an adjustment under section 56(b)(5)(D). Accordingly, line 1 has been revised and split into two parts" |
| Tips/overtime/car-loan deductions | remain deducted (only line 37/43 is removed in 1a) | same | F6251 line 1a | (same quote) |
| Line 2a | itemizers: Schedule A line 7 taxes (post-cap SALT); non-itemizers: standard deduction (line 12e) | same | F6251-25; I6251-25 | "If filing Schedule A (Form 1040), enter the taxes from Schedule A, line 7; otherwise, enter the amount from Form 1040 or 1040-SR, line 12e" |
| Line 2b | minus state tax refund included in income | same | F6251-25 | "b Tax refund from Schedule 1 (Form 1040), line 1 or line 8z" |
| Line 2g (investors) | private activity bond interest exempt from regular tax is ADDED | same | F6251-25 | "g Interest from specified private activity bonds exempt from the regular tax" |
| Line 4 AMTI | sum of lines 1b to 3 | same | F6251-25 | "4 Alternative minimum taxable income. Combine lines 1b through 3." |
| Exemption MFJ | $137,000 | $140,200 | RP24-40 sec. 3.11; RP25-32 sec. 4.10 | 2025: "Joint Returns or Surviving Spouses $137,000". 2026: "Joint Returns or Surviving Spouses $140,200" |
| Phaseout start / complete MFJ | $1,252,700 / $1,800,700 | $1,000,000 / $1,280,400 | same | 2025: "Joint Returns or Surviving Spouses $1,252,700 $1,800,700". 2026: "Joint Returns or Surviving Spouses $1,000,000 $1,280,400" |
| Exemption worksheet | exemption - 25% x (AMTI - 1,252,700), floor 0 | exemption - 50% x (AMTI - 1,000,000), floor 0 | I6251-25; I6251-26D | 2025: "5. Multiply line 4 by 25% (0.25) 6. Subtract line 5 from line 1. If zero or less, enter -0-." 2026 DRAFT: "5. Multiply line 4 by 50% (0.50)" |
| 26% / 28% break | $239,100 (28% minus $4,782) | $244,500 (28% minus $4,890) | RP24-40; RP25-32; F6251 line 7 | 2025: "All Other Taxpayers $239,100"; form: "multiply line 6 by 28% (0.28) and subtract $4,782". 2026: "All Other Taxpayers $244,500"; DRAFT form: "subtract $4,890" |
| Capital gains keep 0/15/20 in AMT | Part III required when QD on 3a or gains on lines 15 and 16 | same | F6251 line 7; IRC 55(b)(3) | "If you reported capital gain distributions directly on Form 1040 ... line 7; you reported qualified dividends on Form 1040 or 1040-SR, line 3a; or you had a gain on both lines 15 and 16 of Schedule D ... complete Part III". Statute: "The amount determined under the first sentence of paragraph (1)(A) shall not exceed the sum of ..." 0/15/20 percent of adjusted net capital gain |
| Line 10 (regular tax compared) | Form 1040 line 16 + Schedule 2 line 1z - Schedule 3 line 1 (foreign tax credit) | same | F6251-25 | "Add Form 1040 or 1040-SR, line 16 (minus any tax from Form 4972), and Schedule 2 (Form 1040), line 1z. Subtract from the result Schedule 3 (Form 1040), line 1" |
| Line 11 | AMT = max(0, line 9 - line 10) | same | F6251-25 | "11 AMT. Subtract line 10 from line 9. If zero or less, enter -0-." |

Full line flow for a W-2 + portfolio couple (lines 2c to 2t and 3 are zero except 2g):
1. L1a = Form 1040 line 14 - senior deduction. L1b = AGI - L1a.
2. L2a = Schedule A line 7 (itemizing) or standard deduction. L2b = -(taxable state refund). L2g = private activity bond interest.
3. L4 = AMTI. L5 = exemption via worksheet. L6 = max(0, L4 - L5); if 0, L7 = L9 = L11 = 0.
4. L7: no QD/gains: 26% of L6 up to the break, else 28% x L6 - subtraction. With QD/gains: Part III, verbatim structure (F6251-25 page 2, identical in 2026 DRAFT apart from amounts):
   - 12 = L6. 13 = QDCGT line 4 (QD + net capital gain, regular-tax figure). 14 = Schedule D line 19 (0 here). 15 = line 13 ("If you did not complete a Schedule D Tax Worksheet ... enter the amount from line 13"). 16 = min(12, 15). 17 = 12 - 16. 18 = 26%/28% formula on 17.
   - 19 = $96,700 (2025) / $98,900 (2026). 20 = QDCGT line 5 "(as figured for the regular tax)". 21 = max(0, 19 - 20). 22 = min(12, 13). 23 = min(21, 22) "taxed at 0%". 24 = 22 - 23.
   - 25 = $600,050 / $613,700. 26 = line 21. 27 = QDCGT line 5. 28 = 26 + 27. 29 = max(0, 25 - 28). 30 = min(24, 29). 31 = 30 x 15%. 32 = 23 + 30.
   - "If lines 32 and 12 are the same, skip lines 33 through 37 and go to line 38." 33 = 22 - 32. 34 = 33 x 20%. Lines 35-37 (25% gain) skipped when line 14 is 0.
   - 38 = 18 + 31 + 34 (+ 37). 39 = 26%/28% formula on line 12. 40 = min(38, 39) -> line 7.
5. L9 = L7 - L8 (AMT foreign tax credit, 0 here). L10 = regular tax per above. L11 = max(0, L9 - L10).

Note: Part III lines 20 and 27 use the REGULAR-tax ordinary income (QDCGT line 5), not AMT figures.

#### When can AMT exceed regular tax for this couple? (DERIVED, my computation, not an IRS statement)

Method: script `<research working folder>/inv/calc/grid.py` and `grid2.py` implementing file 01 brackets, Tax Table, SALT cap phase-down, 2026 IRC 68 (5.4%), QDCGT and Form 6251 above. State and local taxes paid assumed $80,000 so the cap always binds; wages stepped in $1,000 increments to $3M; no senior deduction, no private activity bond interest.

| Scenario | 2025 result | 2026 result |
|---|---|---|
| Wages only, itemizing SALT at the cap ($40,000 / $40,400), other itemized 0 or $30,000 | AMT never applies. Closest approach: wages $435,000 (other 0): regular $80,526 vs tentative minimum $78,658, margin $1,868 | AMT never applies. Closest: wages $444,000: regular $82,064 vs TMT $80,174, margin $1,890 |
| Same, other itemized $100,000 | never; closest margin $3,236 at wages $500,000 | never; closest margin $3,446 at wages $505,000 |
| Why it never crosses (reasoning) | Above MAGI $500,000 the SALT cap phases down 30 cents per dollar to $10,000, which shrinks the add-back exactly where the 26/28% AMT rate would otherwise catch up; below that the $137,000 exemption is large relative to a $40,000 add-back | same with $505,000 threshold; the 2026 exemption phaseout at $1,000,000 AMTI only bites once SALT is back at $10,000 |
| Large long-term gains (standard deduction, since SALT is at the $10,000 floor) | AMT appears only when AGI reaches about $1.33M to $1.67M (e.g. wages $300,000 + LTCG $1,075,000: AMT $196; wages $400,000 + LTCG $930,000: AMT $135) | appears from about AGI $1.05M to $1.22M (e.g. wages $300,000 + LTCG $765,000: AMT $530; wages $400,000 + LTCG $645,000: AMT $686; LTCG only $1,220,000: AMT $400) |
| Cause in the gains case | exemption phaseout (25%) adds a hidden marginal rate on the ordinary slice once AMTI > $1,252,700 | 50% phaseout from $1,000,000, so AMT starts much lower than 2025 |

Implication: the calculator must still implement Form 6251 (cheap), because (a) a 65+ spouse's senior deduction is added back, (b) private activity bond interest is added, (c) very large gains years trigger AMT, especially in 2026.

### 5. How investment income moves other federal items already researched

| Item | 2025 | 2026 | Source URL | Verbatim quote |
|---|---|---|---|---|
| CTC/ODC phaseout ($400,000) | measured on AGI, so interest/dividends/gains raise it and a $3,000 net loss lowers it | same | S8812-26 line 1 | "1 Enter the amount from line 11b of your Form 1040, 1040-SR, or 1040-NR" |
| SALT cap phase-down | MAGI = AGI (+ foreign exclusions): gains count. $100,000 of gains over $500,000 MAGI cuts the cap by $30,000 | same at $505,000 | ISA-25 SALT worksheet | "2. Enter the amount from Form 1040 or 1040-SR, line 11b" |
| Charitable AGI ceilings | 60% (cash to public charities) of AGI; investment income raises the ceiling | same; plus 2026 floor of 0.5% of AGI, which investment income raises | P526; ISA-26D | "generally limited to no more than 60% of your AGI" / "Beginning in 2026, you can only deduct charitable contributions that are more than 0.5% of your adjusted gross income." |
| Medical floor | 7.5% of AGI (file 01): investment income raises the floor | same | file 01 (ISA-25 quote there) | |
| EITC investment income limit | $11,950 | $12,200 | RP24-40 sec. 3.06(2); RP25-32; P596 | 2025: "the earned income tax credit is not allowed under § 32(i) if the aggregate amount of certain investment income exceeds $11,950." 2026 P596: "You can't claim the EIC unless your investment income is $12,200 or less." |
| EITC investment income definition | taxable interest, TAX-EXEMPT interest, dividends, capital gain net income (1040 line 7a if positive), net rents/royalties, passive income | same | IRC 32(i)(2); P596 Worksheet 1 | Statute: "(A) interest or dividends to the extent includible in gross income ... (B) interest ... which is exempt from tax ... (D) the capital gain net income". P596: "5. Enter the amount from Form 1040 or 1040-SR, line 7a. If the amount on that line is a loss, enter -0-" |
| Additional Medicare Tax (0.9%) | wages (and SE income, RRTA) only; investment income never counts; MFJ $250,000 not indexed | same | I8959 | "Additional Medicare Tax applies to your Medicare wages, Railroad Retirement Tax Act (RRTA) compensation, and self-employment income above a threshold amount." / "amounts below aren't indexed for inflation. ... Married filing jointly $250,000" |
| NIIT vs Additional Medicare | separate taxes: wages feed 8959, investment income feeds 8960; both share $250,000 MFJ but on different bases (wages vs MAGI) | same | I8959; IRC 1411 | (above) |
| Schedule 1-A senior / tips / overtime / car loan | MAGI-based phaseouts (file 01): investment income reduces them | same | S1A-26 line 37 "Enter the amount from line 3" (MAGI) | |
| Tax Table vs TCW | Table only below $100,000 of the amount being taxed, inside QDCGT lines 22/24 | same | I1040-25 QDCGT | (quoted in section 1) |

---

## NEW YORK (nonresident, IT-203)

### 6. Investment income on IT-203

| Item | 2025 | 2026 | Source URL | Verbatim quote |
|---|---|---|---|---|
| Preferential rate for gains/qualified dividends | None. Capital gains and dividends are part of federal AGI, which is the starting point of NY AGI; NY tax is the single rate schedule / recapture worksheet applied to line 37 taxable income (file 03). No separate NY capital gain or qualified dividend rate appears anywhere in IT-203-I | 2026 rates from statute (file 03); no 2026 form | NYTL612(a); IT-203; IT-203-I | 612(a): "The New York adjusted gross income of a resident individual means his federal adjusted gross income as defined in the laws of the United States for the taxable year, with the modifications specified in this section." |
| Federal column, lines 2 / 3 / 7 | interest, ordinary dividends, capital gain or loss exactly as on the federal return (line 7 already limited to -$3,000) | same (2026 form unpublished) | IT-203-I lines 2, 3, 7 | "Federal amount column Enter the amount you reported on your federal return." |
| NY column, interest and dividends | only if from a business carried on in NY | same | IT-203-I lines 2, 3 | "New York State amount column Enter that part of the federal amount that you received as a nonresident from a business, trade, profession, or occupation carried on in New York State." |
| NY column, capital gains | only NY-source transactions (NY real or tangible property, NY co-op shares, entities 50%+ NY real property); a NY-column net loss is limited to $3,000 | same | IT-203-I line 7 | "Enter your New York capital gain or loss as a nonresident. To calculate this amount, use a copy of federal Schedule D (Form 1040) as a worksheet, and the federal provisions for calculating capital gains and losses only for transactions that were from New York sources." / "Capital gains and losses from New York State sources (New York State amount column) include: capital gains or losses derived from real or tangible personal property located within New York State" |
| Statute: intangibles of a nonresident are not NY source | Stocks, bonds, bank interest of a NJ resident: NY column = 0 | same (statute latest revision 2019-04-19) | NYTL631(b)(2) | "Income from intangible personal property, including annuities, dividends, interest, and gains from the disposition of intangible personal property, shall constitute income derived from New York sources only to the extent that such income is from property employed in a business, trade, profession, or occupation carried on in this state" |
| NJ's own reading of the same rule | NY bank interest and NY-company dividends are not NY-taxable for a nonresident | | GIT-3W p.10 | "Items such as interest earned from a New York bank account or dividends paid by a New York corporation are not taxable in New York unless such income is from property used as part of trade, business, profession, or occupation carried on in that state." |
| Effect on NY tax | Federal-column NYAGI rises (base tax computed as if resident on ALL income, and can move the couple out of the tax table and into recapture worksheets, file 03); income percentage = NY column / Federal column falls. Net: allocated tax rises whenever the base tax's average rate rises. A federal-column capital loss lowers the denominator, and the percentage can exceed 1.0000 (no cap, file 03) | same | IT-203 lines 31, 45 | "45 Income percentage ... Round result to 4 decimal places" (file 03) |
| Addition: other states' municipal bond interest (line 20) | federally exempt interest on non-NY munis (incl. tax-exempt bond funds) is ADDED in the Federal column; NY column only if NY-business related | same | IT-203-I line 20; IT-203 | "enter any such interest income that you received or that was credited to you during 2025 that was not included in your federal adjusted gross income. This includes interest income on: state and local bonds, interest and dividend income from tax-exempt bond mutual funds" / "Do not make this addition for any period you were a nonresident unless the addition is attributable to a business ... carried on in New York State." |
| Subtraction: US government obligation interest (line 27) | Treasury interest (and qualifying fund dividends meeting the 50% asset test each quarter) subtracted in the Federal column | same | IT-203-I line 27 | "enter in the Federal amount column and, if applicable, the New York State amount column the amount of interest income you earned from bonds or other obligations of the U.S. government. Dividends you received from a regulated investment company (mutual fund) that invests in obligations of the U.S. government and meet the 50% asset requirement each quarter qualify for this subtraction." |
| Statutory basis of 20/27 | 612(b)(1) addition, 612(c)(1) subtraction | | NYTL612 | "Interest income on obligations of any state other than this state, or of a political subdivision of any such other state ... to the extent not properly includible in federal adjusted gross income" / "Interest income on obligations of the United States and its possessions to the extent includible in gross income for federal income tax purposes" |
| NY municipal bond interest | not added (line 20 covers only other states' bonds) | | IT-203 line 20 | "Interest income on state and local bonds and obligations (but not those of New York State or its localities)" |

---

## NEW JERSEY (resident, NJ-1040)

### 7. Categories of investment income

| Item | 2025 | 2026 | Source URL | Verbatim quote |
|---|---|---|---|---|
| Interest (line 16a) | all taxable interest, any source, incl. other states' munis | identical text | NJI-25, NJI-26 line 16a | "Enter all of your taxable interest from sources both inside and outside New Jersey." / list includes "Obligations of states and their political subdivisions, other than New Jersey" |
| Tax-exempt interest (line 16b) | reported, not taxed (not in line 27) | same | NJI-26 lines 16b, 27 | "Enter all of your tax-exempt interest, including the exempt portion of a distribution from a New Jersey qualified investment fund." / line 27 "Add lines 15, 16a, 17 through 20a, and 21 through 26" (file 04) |
| Dividends (line 17) | all taxable dividends; no qualified/ordinary distinction (neither year's instructions mention qualified dividends: 0 text hits) | same | NJI-25, NJI-26 line 17 | "The total taxable dividends received, regardless of where earned, must be reported." |
| Capital gain distributions | NOT on line 17; Schedule NJ-DOP line 2 (gains category) | same | NJI-26 line 17 | "Capital Gains Distributions. Do not report capital gains distributions you received from mutual funds or other regulated investment companies on this line. Report this income on line 2, Schedule NJ-DOP." |
| Gains (line 19 via Schedule NJ-DOP) | NJ-DOP line 1 transactions + line 2 cap gain distributions + line 3 other, netted; loss = blank | same | NJI-25, NJI-26 line 19 and NJ-DOP | "Line 4: Net Gains Enter the total of the amounts listed on line 1, column f and lines 2 and 3, netting gains with losses. ... If the netted amount is a loss, enter zero here and make no entry on line 19, Form NJ-1040." |
| Short vs long term | no distinction, no preferential rate (one rate table on line 42, file 04) | same | NJIT9 (updated 03/31/26) | "New Jersey does not differentiate between short-term and long-term capital gains." / "If you are a New Jersey resident, all of your capital gains, except gains from the sale of exempt obligations, are subject to tax." |
| Losses across categories | not allowed; no negative entries | same (identical text both years) | NJI-25, NJI-26 "Reporting Losses" | "You cannot report a loss on your NJ-1040 (e.g., in parentheses or as a negative number); You can net losses with gains in the same category of income. ... You cannot apply a net loss in one category of income against income or gains in a different category on your NJ-1040. For example, you cannot subtract gambling losses from your wages" |
| Carryover | none | same | NJI-26; NJIT9 | "No carryback or carryover of losses is allowed when reporting income on your NJ-1040." / "Capital gains and losses must be reported in the year they are realized." |
| Federal $3,000 limit | does not apply: a net gains-category loss is simply lost (blank line 19); within the category, losses offset gains without limit | same | (follows from the two quotes above) | |
| Basis | federal basis (exceptions for partnership, S corp, rental) | same | NJIT9 | "The basis to be used for calculating gain or loss is the cost or adjusted basis used for federal income tax purposes." |
| Exempt: US obligations and NJ munis | interest and gains exempt; losses on them not deductible | same | NJI-26 exempt list; GIT-5 (Jan 2026) | "Interest and capital gains from (1) obligations of the State of New Jersey or any of its political subdivisions; or (2) direct federal obligations exempt under law, such as U.S. Savings Bonds and Treasury Bills, Notes, and Bonds" / GIT-5: "You also cannot deduct losses from sales of exempt bonds when calculating net gains or losses on Schedule NJ-DOP" |
| Mutual fund federal-interest dividends | exempt regardless of 80% qualified-fund status | same | GIT-5 | "distributions that are attributed to interest earned on federal debt obligations are not taxable regardless of whether they are held by a qualified investment fund." |
| Other states' munis | taxable to NJ (federally exempt) | same | GIT-5 | "Interest and gains you receive from debt obligations of other states and local governments are taxed by New Jersey" |

### 8. Investment income in Schedule NJ-COJ

| Item | 2025 | 2026 | Source URL | Verbatim quote |
|---|---|---|---|---|
| Line 1 (income taxed by NY) excludes portfolio income | interest, dividends and securities gains are not in line 1 | same text both years | NJI-25, NJI-26 COJ line 1 | "Do not include on line 1: ... Interest, dividends, gains on sales of securities, and other income from intangible personal property (savings accounts, stocks, bonds) unless (1) the income was derived from a business, trade, or profession carried on in the other jurisdiction, or (2) you are required to file a resident return with both New Jersey and the other jurisdiction" |
| Line 2 includes it | line 2 = NJ-1040 line 29, which includes lines 16a, 17, 19 | same | GIT-3W Example 1 | "The amount from line 2, Schedule NJ-COJ, is taken directly from line 29 of the New Jersey resident return (Form NJ-1040). This is your New Jersey gross income before personal exemptions and deductions." (table lists "Interest", "Dividends", "Gains") |
| Not properly taxed by NY | a nonresident's portfolio income cannot be credited | | GIT-3W | "A nonresident's personal income from interest, dividends, or gains from intangible personal property is not properly taxable by another jurisdiction." |
| Official worked example of exactly this pattern | MFJ, one spouse NY $65,000, other NJ $35,000, interest 100, dividends 50, gains 340: line 29 100,490, line 1 65,000, ratio 64.6831% | | GIT-3W Example 6 | "Although only the first individual's salary is subject to tax by New York, they must determine their New York tax liability as if they were New York residents. ... Determining the tax liability of a nonresident in this manner may result in an increase in the average tax rate for income derived from the other jurisdiction. However, it does not affect the amount of income actually being taxed by the other jurisdiction." |
| Example 10 | portfolio income excluded from line 1 | | GIT-3W Example 10 | "Since the interest, dividends, and capital gains were not derived from a business, trade, or profession carried on in the other jurisdiction, they do not report that income to the other jurisdiction and do not include that income on line 1, Schedule NJ-COJ." |

Net effect: investment income raises NJ line 43 tax and the COJ denominator but not the numerator, so the credit ratio falls and NJ collects tax on the investment income at roughly the NJ marginal rate. Box 9a (NY tax) rises too because of NY base-tax effects, but the credit is the lesser of line 8 and box 9a, so for most NY commuters the line 8 limit binds and the extra NY tax is not credited (test case a).

### 9. NJ thresholds that investment income moves (from file 04, unchanged amounts)

| Item | Measured on | Effect | Source |
|---|---|---|---|
| Medical deduction floor 2% | line 29 (gross income) | higher floor | NJI-26 Worksheet F: "Enter line 29, Form NJ-1040 x .02" |
| NJ Child Tax Credit ($80,000) | line 42 taxable income | can lose eligibility / drop a tier | NJI-26: "If your taxable income is $80,000 or less, you are eligible for a credit for each dependent who is age 5 or younger" |
| Child and dependent care credit (not eligible over $150,000) | line 42 | tier changes | file 04 Worksheet J |
| College affordability deductions | gross income $200,000 or less | can lose deductions | file 04 |
| NJ EITC (40% of federal) | follows federal EIC, so the federal investment income limit ($11,950 / $12,200) knocks out NJEITC too | | file 04; RP quotes above |
| Filing threshold $20,000 MFJ | line 29 | | file 04 |

---

## UNVERIFIED

1. 2026 QDCGT, Schedule D carryover worksheet, Form 6251 and Form 8960 instructions are DRAFTS. Every 2026 dollar figure in them matches RP25-32 (98,900; 613,700; 140,200; 1,000,000; 1,280,400; 244,500) or the statute (250,000; 3,000). Line numbering could still change in final 2026 forms.
2. NY 2026: no 2026 IT-203 / IT-203-I is published (404). The 2026 NY test-case numbers use enacted 2026 rates and recapture constants mapped onto 2025 worksheet layout (file 03, derived).
3. NY Tax Law 631(b)(2) and 612 quotes came through a page-summarizing fetch (direct download returned HTTP 403); wording matches the IT-203-I and GIT-3W statements, but treat the exact statute punctuation as unverified.
4. NJ "qualified dividends taxed like ordinary dividends": no NJ text says so explicitly; it follows from line 17 ("total taxable dividends ... must be reported") and a single rate table, and the instructions contain zero mentions of qualified dividends.
5. NIIT line 9b allocation of state income taxes: the IRS allows "any reasonable method" and gives no formula; the pro-rata method in test case (c) is my choice, not an IRS-prescribed figure.
6. AMT crossover findings in section 4 are my computation over a grid (wages in $1,000 steps, SALT paid $80,000, no senior deduction, no private activity bond interest, no credits). Not an IRS statement. The 2026 IRC 68 add-back interaction (Form 6251 line 2a takes Schedule A line 7 before or after the section 68 reduction) was not confirmed; it only matters above $768,700 of taxable-plus-itemized income.
7. Whether 2026 Form 6251 line 2a for an itemizer subject to IRC 68 uses pre- or post-reduction taxes: not stated in the fetched draft text.

## AMBIGUITIES / DECISIONS THE CALCULATOR AUTHOR MUST MAKE

1. QDCGT rounding: keep cents on lines 18 and 21, take Table values (whole dollars) for lines 22/24 under $100,000 and TCW with cents at $100,000+, round line 23 and line 25 half-up. Alternative (round every line) moves the result by at most $1.
2. Inputs needed: taxable interest (1099-INT box 1 + 3), tax-exempt interest split into NJ-muni / other-state-muni / private-activity (AMT), US Treasury interest (NY subtraction, NJ exempt), ordinary dividends (1099-DIV 1a), qualified dividends (1b), capital gain distributions (2a, NJ gains category), net ST and LT gain/loss, prior-year ST and LT carryovers, US-government share of fund dividends, and whether any gain is NY-source (real estate, co-op) to populate the NY column.
3. NIIT line 9b: implement the state-tax allocation (recommended: state and local income taxes actually deducted on Schedule A, times NII / AGI) with an off switch; with the standard deduction 9b is 0. Using 0 overstates NIIT slightly and matches simpler software.
4. NJ category netting: compute NJ gains category independently of federal (no $3,000 cap, no carryover, exempt bonds removed, capital gain distributions included). A federal carryover must NOT reduce NJ gains.
5. NY income percentage with capital losses: denominator uses Federal-column NYAGI including the -$3,000; percentage may exceed 1.0000 (case d). Do not clamp.
6. NJ COJ box 9a vs line 8: always compute both; with investment income line 8 usually binds.
7. Senior deduction: add it back on Form 6251 line 1a/1b (file 01 says otherwise and should be corrected).
8. AMT: implement Part III whenever QD or net capital gain exists, even though AMT is rare for this profile; 2026 AMT risk is mainly large-gain years with AGI above roughly $1.05M.
9. Capital loss carryover state: the federal carryover feeds next year's federal Schedule D lines 6 and 14 and NY Federal column only (NY column only for NY-source losses); NJ has none. Decide whether the calculator persists carryovers between the 2025 and 2026 runs (recommended: 2026 run takes 2025 carryover output as input).
10. EITC: compute investment income per P596 Worksheet 1 (includes tax-exempt interest) before allowing EIC / NJEITC.

## TEST CASES

All MFJ, no dependents, full-year NJ residents, no property tax deduction, no Section 125 add-backs (NJ wages = federal box 1), whole-dollar NJ/NY lines, half-up rounding. Federal computed with the scripts in `<research working folder>/inv/calc/` (fed.py, state.py); Tax Table function reproduces file 01's published rows (2025: 88,500 -> 10,146; 99,950 -> 11,823; 2026: 87,800 -> 10,043; 99,950 -> 11,501). All results DERIVED from the cited rules (no IRS/NY/NJ worked example exists for these inputs).

### (a) Wages $150,000 (one spouse, all days in NY) + qualified dividends $10,000 + long-term gain $20,000

Federal 2025: AGI 180,000; standard deduction 31,500; TI 148,500.
QDCGT: L1 148,500; L2 10,000; L3 20,000; L4 30,000; L5 118,500; L6 96,700; L7 96,700; L8 96,700; L9 0; L10 30,000; L11 0; L12 30,000; L13 600,050; L14 148,500; L15 118,500; L16 30,000; L17 30,000; L18 4,500.00; L19 30,000; L20 0; L21 0; L22 TCW 118,500 x 0.22 - 10,172 = 15,898.00; L23 20,398; L24 148,500 x 0.22 - 10,172 = 22,498; **L25 = 20,398**.
NIIT: MAGI 180,000 < 250,000 -> 0. AMT: L1b 148,500; L2a 31,500; L4 180,000; L5 137,000; L6 43,000; Part III: 12 43,000; 13 30,000; 16 30,000; 17 13,000; 18 3,380; 19 96,700; 20 118,500; 21 0; 22 30,000; 23 0; 24 30,000; 25 600,050; 27 118,500; 29 481,550; 30 30,000; 31 4,500; 32 30,000 (33 = 0); 38 7,880; 39 11,180; 40 7,880. L9 7,880 < L10 20,398 -> **AMT 0**.

Federal 2026: TI 180,000 - 32,200 = 147,800. QDCGT: L5 117,800; L6 98,900; L7 98,900; L8 98,900; L9 0; L16 30,000; L17 30,000; L18 4,500; L22 117,800 x 0.22 - 10,576 = 15,340; L23 19,840; L24 147,800 x 0.22 - 10,576 = 21,940; **L25 = 19,840**. AMT: L4 180,000; L5 140,200; L6 39,800; Part III L17 9,800; L18 2,548; L31 4,500; L38 7,048; L39 10,348; L40 7,048 < 19,840 -> **AMT 0**. NIIT 0.

NY 2025: line 31 Federal 180,000, NY 150,000; line 33 16,050; line 37 TI 163,950. NYAGI > 161,550 and TI > 161,550 -> WS2: L3 schedule 8,553 + 6% x 2,400 = 8,697.00; L4 RB 333; L5 IB 807; L6 18,450; L7 18,450; L8 0.3690; L9 297.783; L10 9,327.783 -> line 38 **9,328**. Line 45 = 150,000 / 180,000 = 0.8333. Line 46 = 9,328 x 0.8333 = 7,773.02 -> **7,773**.
  Baseline without investment income (for comparison): NYAGI 150,000, TI 133,950, WS1 partial (L7 0.8470) -> 7,316; percentage 1.0000 -> 7,316. Investment income adds $457 of NY tax although none of it is NY source.
NY 2026 (derived): WS2 L3 8,391 + 5.9% x 2,400 = 8,532.60; + 333 + 807 x 0.3690 = 9,163.383 -> 9,163; x 0.8333 = 7,635.53 -> **7,636** (baseline 7,182).

NJ (2025 and 2026 identical): line 15 150,000; 16a 0; 17 10,000; 19 20,000; line 29 180,000; line 30 2,000; line 39/42 178,000; line 43 = 178,000 x .0637 - 4,042.50 = 7,296.10 -> 7,296.
COJ: line 1 150,000; line 2 180,000; line 3 0.8333333; line 7 7,296; line 8 6,079.9998 -> 6,080; box 9a 7,773 (2025) / 7,636 (2026); line 9 = **6,080**; line 45 = **1,216**.
  Baseline without investment income: line 29 150,000, line 42 148,000, tax 148,000 x .05525 - 2,775 = 5,402; credit 5,402 (ratio 1.0, NY 7,316); NJ due 0. So the $30,000 of investment income produces $1,216 NJ tax (4.05%, the effective NJ rate at that level), and NY's extra $457 is not credited.

### (b) Taxable income under $100,000, qualified dividends partly in the 0% zone (2025) and fully in it (2026)

Wages $110,000 (all NY days) + qualified dividends $20,000. AGI 130,000.
Federal 2025: TI 98,500. QDCGT: L1 98,500; L2 20,000; L3 0; L4 20,000; L5 78,500; L6 96,700; L7 96,700; L8 78,500; **L9 18,200 at 0%**; L10 20,000; L11 18,200; L12 1,800; L13 600,050; L14 98,500; L15 96,700; L16 1,800; L17 1,800; L18 270.00; L19 20,000; L20 0; L21 0; L22 Tax Table row 78,500-78,550 = 8,946 (midpoint 78,525: 2,385 + 12% x 54,675 = 8,946.00); L23 9,216; L24 Tax Table row 98,500-98,550 = 11,504; **L25 = 9,216**. AMT: L4 130,000 < exemption 137,000 -> 0. NIIT 0.
Federal 2026: TI 97,800. L5 77,800; L6 98,900; L7 97,800; L8 77,800; **L9 20,000 (all at 0%)**; L12 0; L16 0; L17 0; L18 0; L22 Tax Table row 77,800-77,850 = 8,843 (midpoint 77,825: 2,480 + 12% x 53,025 = 8,843.00); L23 8,843; L24 Table 97,800 row = 11,243; **L25 = 8,843**. AMT 0 (130,000 < 140,200).
NY 2025: Federal NYAGI 130,000, NY 110,000; TI 113,950; WS1 (NYAGI < 157,650): L3 6,267.25; L4 5,934.75; L5 332.50; L6 22,350; L7 0.4470; L8 148.6275; L9 6,083.3775 -> 6,083; line 45 0.8462; line 46 5,147.43 -> **5,147**. (Without the dividends: NYAGI 110,000 would also use WS1.) 2026 (derived): L3 6,153.30; L4 5,820.70; L9 5,969.3722 -> 5,969; x 0.8462 -> **5,051**.
NJ (both years): line 29 130,000; line 42 128,000; tax 128,000 x .05525 - 2,775 = 4,297.00; COJ line 3 0.8461538; line 8 3,635.92 -> 3,636; box 9a 5,147 / 5,051; credit **3,636**; NJ due **661**.

### (c) Wages $400,000 (all NY) + long-term gain $100,000, itemizing, NIIT applies

Stipulated: state and local income taxes paid in the year $38,000 (no property tax, renters), charitable cash $7,000. AGI 500,000.
Federal 2025: SALT cap: MAGI 500,000 not over 500,000 -> cap 40,000; SALT 38,000; itemized 45,000 > 31,500. TI 455,000.
QDCGT: L4 100,000; L5 355,000; L6 96,700; L7 96,700; L8 96,700; L9 0; L10 100,000; L12 100,000; L13 600,050; L14 455,000; L15 355,000; L16 100,000; L17 100,000; L18 15,000; L20 0; L22 355,000 x 0.24 - 14,306 = 70,894; L23 85,894; L24 455,000 x 0.32 - 45,874 = 99,726; **L25 = 85,894**.
AMT: L1b 455,000; L2a 38,000; L4 493,000; L5 137,000; L6 356,000; Part III: 13 100,000; 16 100,000; 17 256,000; 18 256,000 x 0.28 - 4,782 = 66,898; 20 355,000; 21 0; 23 0; 24 100,000; 27 355,000; 29 245,050; 30 100,000; 31 15,000; 38 81,898; 39 94,898; 40 81,898. 81,898 < 85,894 -> **AMT 0** (margin $3,996).
NIIT: line 2/5a: NII 100,000; MAGI 500,000; line 15 = 250,000; line 16 = 100,000; **NIIT 3,800.00**. With a line 9b allocation of 38,000 x 100,000 / 500,000 = 7,600: NII 92,400 -> 3,511.20 (see AMBIGUITIES 3).
Additional Medicare (Form 8959, wages only): (400,000 - 250,000) x 0.9% = 1,350 (gain excluded).
Federal 2026: charitable floor 0.5% x 500,000 = 2,500 -> 4,500 deductible; SALT cap 40,400 (MAGI under 505,000); itemized 42,500 > 32,200; TI 457,500. QDCGT: L5 357,500; L6 98,900; L9 0; L17 100,000; L18 15,000; L22 357,500 x 0.24 - 14,804 = 70,996; L23 85,996; L24 457,500 x 0.32 - 47,088 = 99,312; **L25 = 85,996**. AMT: L4 495,500; L5 140,200; L6 355,300; L17 255,300; L18 255,300 x 0.28 - 4,890 = 66,594; L31 15,000; L38 81,594; L39 94,594; L40 81,594 < 85,996 -> **AMT 0**. NIIT 3,800 (or 3,511.20 with 9b).
NY (2025 and derived 2026 give the same): Federal NYAGI 500,000, NY 400,000; NY standard deduction (NY itemized would be charitable only, since state income tax is not deductible in NY, file 03); TI 483,950; WS3: 2025 L3 18,252 + 6.85% x 160,750 = 29,263.375, + RB 1,140 + IB 2,747 x 1.0000 = 33,150.375; 2026 L3 28,939.375 + 1,140 + 3,071 = 33,150.375; line 38 **33,150** both years; line 45 0.8000; line 46 **26,520**.
NJ (both years): line 15 400,000; 19 100,000; line 29 500,000; line 42 498,000; tax 498,000 x .0637 - 4,042.50 = 27,680.10 -> 27,680; COJ line 3 0.8000000; line 8 22,144; box 9a 26,520; credit **22,144**; NJ due **5,536**.

### (d) Net capital loss $10,000 (ST -4,000, LT -6,000) with wages $120,000 (all NY)

Federal 2025: Schedule D line 7 (4,000); line 15 (6,000); line 16 (10,000); line 21 (3,000) -> Form 1040 line 7a -3,000. AGI 117,000; TI 85,500; tax Table **9,786**; no QDCGT (no QD, no gain); AMT 0 (117,000 < 137,000); NIIT 0 (MAGI < 250,000; NII would be 0 anyway).
Carryover to 2026 (ISD-25 worksheet): L1 85,500; L2 3,000; L3 88,500; L4 3,000; L5 4,000; L6 0; L7 3,000; **L8 ST carryover 1,000**; L9 6,000; L10 0; L11 max(0, 3,000 - 4,000) = 0; L12 0; **L13 LT carryover 6,000**. Total 7,000 = 10,000 - 3,000, ST used first per IRC 1212(b)(2).
Federal 2026 (same facts in 2026, ignoring the 2025 carryover): TI 117,000 - 32,200 = 84,800; tax Table **9,683**.
NY 2025: line 7 Federal column -3,000, NY column 0 (intangible, not NY source); Federal NYAGI 117,000; NY column 120,000; TI 100,950; WS1: L3 5,552.25; L4 5,219.75; L5 332.50; L6 9,350; L7 0.1870; L8 62.1775; L9 5,281.9275 -> 5,282; **line 45 = 120,000 / 117,000 = 1.0256 (over 100%, not capped)**; line 46 5,417.22 -> **5,417**. 2026 (derived): L9 5,180.8962 -> 5,181; x 1.0256 = **5,314**.
NJ (both years): Schedule NJ-DOP line 4 = (10,000) -> enter 0 there, **line 19 blank**; the loss does not touch wages and is not carried forward. Line 29 120,000 (federal AGI is 117,000); line 42 118,000; tax 118,000 x .05525 - 2,775 = 3,744.50 -> 3,745; COJ line 1 120,000; line 2 120,000; line 3 1.0000000; line 8 3,745; box 9a 5,417 / 5,314; credit **3,745**; NJ due **0**.
Federal vs NJ in one line: federal deducts $3,000 now and carries $7,000 (ST 1,000, LT 6,000); NJ deducts nothing now and nothing later; NY uses the -3,000 only in the Federal column, which pushes its income percentage above 1.
