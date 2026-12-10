# 16. New York nonresident return (IT-203) for Single, Head of household and Married filing separately, next to Married filing jointly, tax years 2025 and 2026

Researched 2026-12-10. Every quote below was fetched in this session from the URL given with its source. PDFs were downloaded with a plain client and read as extracted text; where the text extraction dropped the circled filing-status numbers (the IT-203 forms print them as glyphs), the page was rendered to an image and read (marked "page image"). Statute text is from the New York Senate's official PDF of each section (`legislation.nysenate.gov/pdf/laws/TAX<nnn>/`), except where marked "WebFetch excerpt": the nysenate.gov HTML pages refuse plain clients (HTTP 403), so a fetch tool was used, and it returns short excerpts (about 125 characters each), shown as returned.

Status codes used below (IT-203 item A, read from the 2025 form): 1 Single, 2 Married filing joint return, 3 Married filing separate return, 4 Head of household (with qualifying person), 5 Qualifying surviving spouse. Columns in the tables: S = Single, HOH = Head of household, MFS = Married filing separately, MFJ = Married filing jointly.

## Answer

1. **Filing status follows the federal return** (S1 Item A; S13 651(b)). For two New Jersey residents: a joint federal return means a joint IT-203 (status 2) even when only one spouse has New York income; that spouse alone signs and attaches IT-203-C, and the Federal amount column holds the joint federal income (S1). A separate federal return means separate New York returns (status 3), each with its own Federal amount column (S13 651(b)(1); S1 "calculate the Federal amount column as if you had filed a separate federal return"). A married couple filing jointly federally cannot choose separate New York returns except in the "whereabouts unknown" or "objective evidence of alienation" cases (S1). New York has no head of household definition of its own: the status is the federal one (S1 "same filing status you used on your federal return"; S19 607(a) terms have their federal meaning).
2. **Rates.** 2025 and 2026 schedules for all three statuses are confirmed from the enacted statute (S9 Chapter 59 of 2025, Part B) and, for 2026, from the Tax Department's own published 2026 IT-2105-I (S8). 2026 cuts the four lowest rates by 0.10 point and the 6.00% rate to 5.90%; brackets do not move. The tax computation (recapture) worksheets for 2026 are now **published** for every status in the 2026 IT-2105-I (S8), so earlier research's "derived by analogy" 2026 worksheets (file 03 sec 3.2) are now official for MFJ and newly official for Single/MFS (worksheets 7 to 11) and HOH (worksheets 12 to 16).
3. **Standard deduction** 2025 and 2026: Single 8,000 (3,100 if the filer can be claimed as someone's dependent), MFS 8,000, HOH 11,200, MFJ 16,050 (S1, S8). Dependent exemption 1,000 per dependent for every status in both years (S1, S8, S16). Separate filers both itemize or both take the standard deduction (S1, S4; statute S15 615(b)(1) limits this to spouses "both of whom are required to file"). IT-196 status-dependent amounts (2025): overall limitation starts at federal AGI 340,700 S / 374,800 HOH / 204,400 MFS / 408,850 MFJ; the NYAGI adjustment (line 46, worksheet 3) starts at 100,000 S and MFS / 150,000 HOH / 200,000 MFJ; MFS mortgage limits 500,000 acquisition and 50,000 home equity (S4, S15). 2026 IT-196 is not published.
4. **Household credit**: table 1 for Single, table 2 for MFJ, HOH and surviving spouse (household size = dependents + 1, + 1 more for a joint return), table 3 for MFS (half of table 2, based on both spouses' combined federal AGI and both returns' dependents) (S1 page image; S16 606(b)). Not allowed if the filer can be claimed as a dependent (item C). No credit above federal AGI 28,000 (Single) or 32,000 (others). Same statute for 2026; no 2026 form.
5. **IT-216 (child care)**: 2025 available to nonresidents; MFS filers only if "considered unmarried" (lived apart the last six months etc.); for any status other than MFJ, line 7 repeats the filer's own earned income; dependent care benefit exclusion 5,000 (2,500 MFS) (S6). **2026: none for a nonresident** in any status: 606(c) ends before 2026 and the new 606(c-2) credit is for residents only (S16, S10 Part A). **IT-215 (earned income credit)**: 30% of the federal credit minus the household credit, both years (S16 606(d)); an MFS filer qualifies only if the federal credit was allowed (IT-215 line 3 asks whether the MFS filer meets the federal "considered unmarried" test) (S5). No New York-only status rule beyond that.
6. **Income percentage**: same formula for every status, each return's own line 31 columns, rounded to 4 decimals, no cap (S1).
7. **Yonkers nonresident earnings tax**: 0.5% of Yonkers-earned wages and self-employment earnings after an exclusion (3,000 / 2,000 / 1,000 / 0 by wage band, prorated by months), computed per person on Form Y-203 in every filing status, added to IT-203 line 53; joint filers add both spouses' Y-203 amounts (S7, S20). 2026 rate unchanged (S20); 2026 Y-203 not published. **New York City** has no tax on nonresidents' wages since July 1, 1999 (S22, S23). **MCTMT** is on employers and the self-employed; employers may not deduct it from wages (S24, S25, S1).
8. **Other status-dependent IT-203 items in scope**: the nonresident filing requirement compares Federal-column NYAGI with the filer's own standard deduction (S1, S13 651(a)(3)); the New York capital loss limit is 3,000 (1,500 MFS) (S1; not used, the calculator has no losses); the tax table has one "Single or Married filing separately" column, one MFJ column and one HOH column (S3).
9. **Still not published (checked 2026-12-10, HTTP 404):** 2026 IT-203-I, IT-203 form, IT-201-I, IT-196-I, IT-216-I, Y-203-I and the 2026 tax table page (S26). The 2026 IT-2105-I (S8) is published and is the only 2026 form-level source.

## Sources and verbatim quotes

### S1. Instructions for Form IT-203 (2025), IT-203-I

https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf (47 pages)

Who must file (p.3):
> "You must file Form IT-203 if you meet any of the following conditions: • You have income from a New York State source (see Nonresidents: New York source income) and your New York adjusted gross income (Federal amount column) is more than your New York State standard deduction. Complete Form IT-203, lines 1 through 31 and compare the line 31 Federal amount to your standard deduction from the New York State standard deduction table. • You want to claim a refund of any New York State, New York City, or Yonkers income taxes withheld from your pay or from your unemployment insurance benefit payments."

Rounding (p.2):
> "Drop amounts that are less than 50 cents. For example, $1.39 becomes $1." / "Increase amounts that are 50 cents or more to the next dollar. For example, $2.50 becomes $3."

Item A, filing status (p.6):
> "In most cases, you must use the same filing status you used on your federal return. If you did not have to file a federal return, use the filing status you would have used if you had filed."

> "The only exceptions are for certain married couples filing a joint federal return in the following situations: • both spouses are nonresidents and both have New York source income, • one spouse is a part-year resident and the other is a nonresident with New York source income, or • both spouses are part-year residents. In these cases, you must file a joint New York State return using filing status [2]. Both spouses must sign the return and will generally be jointly and individually liable for the entire tax, penalty, or interest due."

> "If you meet one of the preceding three conditions but are unable to file a joint New York return because: • the address or whereabouts of your spouse is unknown, you can demonstrate that reasonable efforts have been made to locate your spouse, and good cause exists for the failure to file a joint New York return; or • your spouse refuses to sign a joint New York return, reasonable efforts have been made to have your spouse sign a joint return, there exists objective evidence of alienation from your spouse such as judicial order of protection, legal separation under a decree of divorce or separate maintenance, or living apart for the twelve months immediately preceding application to file a separate return or commencement of an action for divorce or commencement of certain family court proceedings, and good cause exists for the failure to file a joint New York return, you may file a separate New York return using filing status [3]."

> "If you filed a joint federal return and: • both spouses are nonresidents but only one has New York source income, or • one spouse is a part-year resident and the other is a nonresident with no New York source income, you must file a joint New York State return using filing status [2] and include in the Federal amount column the joint income as reported on your federal income tax return. However, only the spouse with New York source income (or the part-year resident spouse) should sign Form IT-203. That spouse must also complete Form IT-203-C (see Other forms you may have to file), and submit it with your Form IT-203. In this case, any refund or notice of tax, penalty, or interest due will be issued only in the name of the spouse required to sign Form IT-203."

(The circled status numbers are lost in text extraction; "[2]" and "[3]" are read from the sentence content: "joint" and "separate". The 2025 form lists the boxes in the order Single, Married filing joint return, Married filing separate return, Head of household, Qualifying surviving spouse, S2.)

Item C (p.6):
> "If you can be claimed as a dependent on another taxpayer's federal return, you must mark an X in the Yes box. You must mark the Yes box even if the other taxpayer did not claim you as a dependent."

Item I (p.8):
> "Note: If you are married filing a joint federal return but are required to file separate returns for New York State, complete item I as if you filed separate federal returns."

Federal amount column (p.8):
> "Enter the amount reported on your federal return for each item of income or adjustment."
> "If you file a joint federal return but must file a separate return for New York State, calculate the Federal amount column as if you had filed a separate federal return."

New York State amount column (p.8):
> "Nonresidents Enter all the income included in the Federal amount column that you received from New York State sources."

Capital loss limit (line 7 instructions, p.10):
> "If you have a net capital loss for New York State purposes the loss is limited to $3,000 ($1,500 if you are married and filing separately) on your New York State return."

Line 31 (p.19):
> "If the amount on line 31 in either the Federal amount column or the New York State amount column is zero or less, skip lines 32 through 44; enter 0 on line 45; and continue on line 47."

Line 33 (p.19):
> "3. Compare the Form IT-196, line 49 amount to your New York standard deduction amount from the standard deduction table. 4. For a greater tax benefit, enter the larger of these amounts on line 33"
> "• If you are married and filing separate returns (filing status [3]), both of you must take the standard deduction unless both of you choose to itemize deductions on your New York returns."

New York State standard deduction table (p.19):
> "Single and you marked item C Yes ....................... $ 3,100 / Single and you marked item C No . ......................... 8,000 / Married filing joint return ......................................... 16,050 / Married filing separate return . ................................. 8,000 / Head of household (with qualifying person) ........... 11,200 / Qualifying surviving spouse. .................................... 16,050"

Line 35 (p.19):
> "The value of each New York State dependent exemption is $1,000."

Line 38 (p.19):
> "Is line 32 (your New York adjusted gross income) $107,650 or less? • If Yes, find your New York State tax using the 2025 New York State Tax Table (visit www.tax.ny.gov and search: table); or if line 37 is $65,000 or more, use the New York State tax rate schedule below. Enter the tax due on line 38. • If No, see Tax computation – New York adjusted gross income of more than $107,650 below."

Line 39, household credit (p.20; status numbers read from the page image):
> "If you marked the Yes box at item C on the front of Form IT-203, you do not qualify for this credit. Continue with line 40."
> "• Filing status ① only (Single): Use New York State household credit table 1. • Filing status ②, ④, and ⑤: Use New York State household credit table 2. • Filing status ③ only (Married filing separate return): Use New York State household credit table 3."

Table 1, "Filing status ① only (Single)":
> "$ (see Note 2) ... $ 5,000 ... $75 / 5,000 ... 6,000 ... 60 / 6,000 ... 7,000 ... 50 / 7,000 ... 20,000 ... 45 / 20,000 ... 25,000 ... 40 / 25,000 ... 28,000 ... 20 / 28,000 ... No credit is allowed; do not make an entry on Form IT-203, line 39."

Table 2, "Filing status ②, ④ and ⑤", heading:
> "And the number of dependents listed on Form IT-203, item I, plus one for you (and one for your spouse if Married filing joint return) is:"
Rows (columns 1 to 7, then "over 7 (see Note 3)"):
> "$ (see Note 2) ... $ 5,000 $90 105 120 135 150 165 180 15 / 5,000 ... 6,000 75 90 105 120 135 150 165 15 / 6,000 ... 7,000 65 80 95 110 125 140 155 15 / 7,000 ... 20,000 60 75 90 105 120 135 150 15 / 20,000 ... 22,000 60 70 80 90 100 110 120 10 / 22,000 ... 25,000 50 60 70 80 90 100 110 10 / 25,000 ... 28,000 40 45 50 55 60 65 70 5 / 28,000 ... 32,000 20 25 30 35 40 45 50 5 / 32,000 ... No credit is allowed"

Table 3, "Filing status ③ only (Married filing separate return)", heading:
> "If your federal adjusted gross income (see Note 4) total from both returns is: And the number of dependents (from both returns) listed on Form IT-203, item I (Form IT-201, item H) plus one for you and one for your spouse is:"
Rows:
> "$ (see Note 2) ... $ 5,000 $45 53 60 68 75 83 90 8 / 5,000 ... 6,000 38 45 53 60 68 75 83 8 / 6,000 ... 7,000 33 40 48 55 63 70 78 8 / 7,000 ... 20,000 30 38 45 53 60 68 75 8 / 20,000 ... 22,000 30 35 40 45 50 55 60 5 / 22,000 ... 25,000 25 30 35 40 45 50 55 5 / 25,000 ... 28,000 20 23 25 28 30 33 35 3 / 28,000 ... 32,000 10 13 15 18 20 23 25 3 / 32,000 ... No credit is allowed"

Notes (p.21; text extraction lists the five note labels and then five paragraphs; the mapping below follows that order and the content):
> Note 1: "For most taxpayers, federal adjusted gross income is the amount from Form IT-203, line 19, Federal amount column."
> Note 2: "This amount could be 0 or a negative amount."
> Note 3: "For each individual over 7, add the amount in this column to the column 7 amount."
> Note 4: "For most taxpayers, federal adjusted gross income is the amount from Form IT-203, line 19, Federal amount column (or Form IT-201, line 19). ... If your spouse was not required to file a New York State return, use your spouse's federal adjusted gross income as reported on their federal return (minus any Build America Bond interest included in that amount)."
> Note 5: "The credit amounts have been rounded."

Line 41 (p.21):
> "Would you qualify to claim the federal child and dependent care credit for 2025 based on your federal adjusted gross income (whether or not you actually claimed it)? • If No, you do not qualify for this credit. Go to line 42. • If Yes, complete Form IT-216"

Line 43 (p.21):
> "Did you claim the federal earned income credit for 2025 on your federal income tax return or could you have claimed it based on your federal adjusted gross income? • If No, you do not qualify for this credit."

Line 45 (p.21):
> "To calculate your income percentage, divide the amount from line 31 in the New York State amount column by the amount from line 31 in the Federal amount column. ... Round the result to the fourth decimal place. For example, if the amounts used were $12,000 divided by $36,000, the result would be 0.3333. Enter this decimal on line 45; do not convert to a percentage."
> "If the amount on line 31 in the New York State amount column is more than the amount on line 31 in the Federal amount column, the income percentage will be more than 100%."

MCTMT (p.22):
> "The metropolitan commuter transportation mobility tax (MCTMT) is imposed on self-employed individuals with net earnings from self- employment allocated to Metropolitan Commuter Transportation District (MCTD)."
> "If an individual's net earnings from self-employment allocated to either zone exceed $50,000 for the tax year, then you are subject to the MCTMT. The $50,000 threshold is calculated on an individual basis, even if you file a joint income tax return."

Line 53 (p.24):
> "Line 53: Yonkers nonresident earnings tax Did you earn wages or conduct a trade or business in Yonkers either as an individual or as a member of a partnership? • If No, go to line 54. • If Yes, complete Form Y-203, Yonkers Nonresident Earnings Tax Return. Enter the amount of tax on line 53 and submit Form Y-203 with your return."

Lines 62 to 64 heading:
> "Lines 62, 63, and 64: Total New York State, New York City, and Yonkers tax withheld"

U.S. nonresident noncitizens (p.39):
> "If you must file a New York return and you checked the married filing status on federal Form 1040NR, you must calculate your New York State tax as married filing separately and mark an X in box 3 at item A"

Method table (p.39):
> "NYS adjusted gross income is $107,650 or less (line 32) ... NYS taxable income is less than $65,000 (line 37) NYS tax table / NYS taxable income is $65,000 or more (line 37) NYS tax rate schedule / NYS adjusted gross income is more than $107,650 (line 32) NYS tax computation"

Rate schedules (p.40):
> "Single and married filing separately – filing status [1] and [3] ... $ 0 $ 8,500 ... 4% of line 37 / $ 340 plus 4.5% of the excess over $8,500 / 484 plus 5.25% [over 11,700] / 600 plus 5.5% [over 13,900] / 4,271 plus 6% [over 80,650] / 12,356 plus 6.85% [over 215,400] / 71,413 plus 9.65% [over 1,077,550] / 449,929 plus 10.3% [over 5,000,000] / 2,509,929 plus 10.9% [over 25,000,000]"
> "Head of household – filing status [4] ... $ 0 $ 12,800 ... 4% of line 37 / $ 512 plus 4.5% of the excess over $12,800 / 730 plus 5.25% [over 17,650] / 901 plus 5.5% [over 20,900] / 5,672 plus 6% [over 107,650] / 15,371 plus 6.85% [over 269,300] / 107,651 plus 9.65% [over 1,616,450] / 434,163 plus 10.3% [over 5,000,000] / 2,494,163 plus 10.9% [over 25,000,000]"
(The bracket column is extracted separately from the amounts; the "over" amounts in brackets are the bracket edges printed in the same table, "$ 0 $ 8,500 8,500 11,700 11,700 13,900 13,900 80,650 80,650 215,400 215,400 1,077,550 1,077,550 5,000,000 5,000,000 25,000,000 25,000,000" and "$ 0 $ 12,800 12,800 17,650 17,650 20,900 20,900 107,650 107,650 269,300 269,300 1,616,450 1,616,450 5,000,000 5,000,000 25,000,000 25,000,000". They match the statute, S9.)

Tax computation worksheets 7 to 16 (pp.43 to 46). Worksheet 7 (Single and MFS):
> "If your New York adjusted gross income (line 32) is more than $107,650, but not more than $25,000,000, and your taxable income (line 37) is $215,400 or less, then you must calculate your tax using this worksheet. 1 Enter your New York adjusted gross income from line 32 ... 2 Enter your taxable income from line 37 ... 3 Multiply line 2 by 6% (0.06) (Stop: If the line 1 amount is $157,650 or more, skip lines 4 through 8 and enter the line 3 amount on line 9) ... 4 Enter your New York State tax on the line 2 amount from the New York State tax rate schedule ... 5 Subtract line 4 from line 3 ... 6 Enter the excess of line 1 over $107,650 ... 7 Divide line 6 by $50,000 and round the result to the fourth decimal place ... 8 Multiply line 5 by line 7 ... 9 Add lines 4 and 8 ... Enter here and on line 38."

Worksheet 8 (Single and MFS):
> "If your New York adjusted gross income (line 32) is more than $215,400, but not more than $25,000,000, and your taxable income (line 37) is more than $215,400, but not more than $1,077,550 ... 3 Enter your New York State tax on the line 2 amount from the New York State tax rate schedule ... 4 Recapture Base amount ... 5 Incremental Benefit amount ... 5 1,831 / 6 Enter the excess of line 1 over $215,400 / 7 Enter the lesser of line 6 or $50,000 / 8 Divide line 7 by $50,000 and round the result to the fourth decimal place / 9 Multiply line 5 by line 8 / 10 Add lines 3, 4, and 9"
(The line 4 amount "568" is extracted out of place, after the worksheet; it matches the statute row in S12.)

Worksheet 9: "more than $1,077,550 ... not more than $5,000,000 ... 4 Recapture Base amount ... 4 2,399 / 5 Incremental Benefit amount ... 5 30,172". Worksheet 10: "more than $5,000,000 ... 5 Incremental Benefit amount ... 5 32,500" with recapture base "32,571" (extracted out of place). Worksheet 11: "If your New York adjusted gross income (line 32) is more than $25,000,000 ... 2 Multiply line 1 by 10.9% (0.109)".

Worksheet 12 (Head of household):
> "If your New York adjusted gross income (line 32) is more than $107,650, but not more than $25,000,000, and your taxable income (line 37) is $269,300 or less, then you must calculate your tax using this worksheet. ... 3 Multiply line 2 by 6% (0.06) (Stop: If the line 1 amount is $157,650 or more, skip lines 4 through 8 and enter the line 3 amount on line 9) ... 6 Enter the excess of line 1 over $107,650 ... 7 Divide line 6 by $50,000 and round the result to the fourth decimal place"
Worksheet 13: "more than $269,300 ... not more than $1,616,450 ... 4 Recapture Base amount ... 4 787 / 5 Incremental Benefit amount ... 5 2,289 / 6 Enter the excess of line 1 over $269,300". Worksheet 14: "more than $1,616,450 ... not more than $5,000,000 ... 4 3,076 / 5 45,261 / 6 Enter the excess of line 1 over $1,616,450". Worksheet 15: "more than $5,000,000 ... 4 48,337 / 5 32,500 / 6 Enter the excess of line 1 over $5,000,000". Worksheet 16: "more than $25,000,000 ... Multiply line 1 by 10.9% (0.109)".

### S2. Form IT-203 (2025)

https://www.tax.ny.gov/pdf/2025/inc/it203_2025_fill_in.pdf

> "A Filing status (mark an X in one box): Single / Married filing joint return (enter both spouses' Social Security numbers above) / Married filing separate return (enter both spouses' Social Security numbers above) / Head of household (with qualifying person) / Qualifying surviving spouse"
> "40 Subtract line 39 from line 38 (if line 39 is more than line 38, enter 0)" / "42 Subtract line 41 from line 40 (if line 41 is more than line 40, enter 0)" / "44 Base tax (subtract line 43 from line 42; if line 43 is more than line 42, enter 0)" / "46 Allocated New York State tax (multiply line 44 by the decimal on line 45)"
> "(4) Did you or your spouse work in Yonkers while not living in Yonkers for any part of 2025?"

### S3. 2025 New York State Tax Table for Form IT-203

https://www.tax.ny.gov/pit/file/tax-tables/it203i-2025.htm

> "If your New York adjusted gross income, Form IT-203, line 32 is more than $107,650, you cannot use these tables."
> "If your taxable income is: And you are: At least But less than Single or Married filing separately Married filing jointly* Head of a household Your New York State tax is:"
> "*This column must also be used by a qualifying surviving spouse"

Rows read from the page (at least, less than, Single or MFS, MFJ, HOH): "13,900 13,950 601 557 563"; "17,650 17,700 808 710 731"; "23,600 23,650 1,135 978 1,051"; "30,000 30,050 1,487 1,319 1,403"; "60,000 60,050 3,137 2,969 3,053"; "64,950 65,000 3,409 3,241 3,325".

Reproduction check (my computation, script kept outside the repo): all 1,302 rows parsed (bands 0-13, 13-25, 25-50, 50-100, then 50 wide to 65,000).
- Single or MFS column: tax at the band midpoint using the **published schedule bases** (340, 484, 600, 4,271), rounded half up: **0 mismatches**. Using unrounded running sums instead (599.50 at 13,900): 510 mismatches.
- HOH column: midpoint with the **published bases** (512, 730, 901, 5,672): **0 mismatches**. Unrounded running sums (730.25 at 17,650): 17 mismatches.
- MFJ column: midpoint with **unrounded running sums** (976.25 at 23,600): 0 mismatches. Published base 976: 22 mismatches (matches file 03).

### S4. Instructions for Form IT-196 (2025)

https://www.tax.ny.gov/pdf/2025/inc/it196i_2025.pdf

p.1:
> "Married filing separate returns If you and your spouse paid expenses jointly and are filing separate New York State income tax returns for 2025, see Table 1, New York State itemized deductions on separate New York State income tax returns, below, to calculate the portion of joint expenses you can claim as an itemized deduction. If you are married and filing separate New York State income tax returns, both of you must take the standard deduction unless both of you elect to itemize deductions on your New York State returns."

Table 1 rows (p.1):
> "state income tax ... file any other separate state income tax return, the state income tax you alone paid during the year."
> "property tax paid the tax on property held as tenants by the entirety, the property tax you alone paid."
> "mortgage interest paid the interest on a qualified home held as tenants by the entirety, the mortgage interest you alone paid."
> "medical expenses paid with funds deposited in a joint checking account in which you and your spouse have an equal interest, half of the total medical expenses, subject to certain limits, unless you can show that you alone paid the expenses."

Taxes (p.2):
> "For federal income tax purposes, the deduction for state and local taxes is generally limited to $40,000 ($20,000 if married filing separately). ... Your New York State itemized deduction for state and local taxes you paid is not subject to this federal limit and you can deduct foreign taxes paid on real estate."

Mortgage interest limits (p.2):
> "all of these mortgages totaled over $100,000 at any time during 2025. The limit is $50,000 if married filing separately." / "totaled over $1 million at any time during 2025. The limit is $500,000 if married filing separately."

Line 40 (p.18):
> "Complete the Line 40, Total itemized deductions worksheet below to calculate the amount to enter on line 40 if the amount on Form IT-201, line 19 or IT-203, line 19 (Federal amount column), is over: • $408,850 if married filing jointly or qualifying surviving spouse; • $374,800 if head of household; • $340,700 if single; or • $204,400 if married filing separately."
> "1 Enter the total amounts from Form IT-196, lines 4, 9, 15, 19, 20, 28, and 39 ... 2 Enter the total amounts from Form IT-196, lines 4, 14, 16a, 20, 29, 30, and 37 ... 3 Is the amount on line 2 less than the amount on line 1? If No, stop here. ... If Yes, subtract line 2 from line 1 ... 4 Multiply line 3 by 80% (.80) ... 5 Enter the amount from Form IT-201, line 19 or IT-203, line 19 (Federal amount column) ... 6 Enter $408,850 if married filing jointly or qualifying surviving spouse; $374,800 if head of household; $340,700 if single; or $204,400 if married filing separately ... 8 Multiply line 7 by 3% (.03) ... 9 Enter the smaller of line 4 or line 8 ... 10 Total itemized deductions. Subtract line 9 from line 1."

Line 41, Table 1 (p.19; amounts extracted in this order): "Single ... $ 340,700 / Married filing joint return, or qualifying surviving spouse ... 408,850 / Married filing separate return ... Head of household (with qualifying person) ... 204,400 / 374,800". Worksheet 2: "3 Divide line 1 by line 2 and round to the fourth decimal place".

Line 46 (p.20; status numbers from the page image):
> "$100,000 or less, leave line 46 blank and go to line 47; • more than $100,000 but not more than $475,000, fill in Worksheet 3 below; • more than $475,000 but not more than $525,000, fill in Worksheet 4 below; • more than $525,000 but not more than $1,000,000, enter 50% (.50) of line 45 on line 46; • more than $1,000,000, leave line 46 blank and go to line 47."
> Worksheet 3: "1 NYAGI (from Form IT-201, line 33 or Form IT-203, line 32 ... 2 Filing status ① or ③ enter $100,000 or filing status ④ enter $150,000, or filing status ② or ⑤ enter $200,000 ... 3 Subtract line 2 from line 1. (If line 2 is more than line 1, leave line 46 blank. Do not continue with this worksheet.) ... 4 Enter the lesser of line 3 or $50,000 ... 5 Divide line 4 by $50,000 and round to the fourth decimal place ... 6 Enter 25% (.25) of line 45 ... 7 Multiply line 5 by line 6"
> Worksheet 4: "1 Enter the excess of NYAGI over $475,000 (cannot exceed $50,000) ... 2 Divide line 1 by $50,000 and round to the fourth decimal place ... 3 Enter 25% (.25) of line 45 ... 4 Multiply line 2 by line 3 ... 5 Add lines 3 and 4"

Line 47 (p.21):
> "$100,000 or less, enter the amount from line 45; • more than $100,000 but not more than $1,000,000, subtract line 46 from line 45; • more than $1,000,000, but not more than $10,000,000, enter 50% of line 19; • more than $10,000,000, enter 25% of line 19."

Line 49 (p.21):
> "If you are married and filing separate returns (filing status [3]), both of you must take the standard deduction unless both of you elect to itemize deductions on your New York returns"

### S5. Form IT-215 (2025) and instructions IT-215-I (2025)

https://www.tax.ny.gov/pdf/2025/inc/it215_2025_fill_in.pdf , https://www.tax.ny.gov/pdf/2025/inc/it215i_2025.pdf

Form:
> "1 Did you claim the federal earned income credit? If No, stop; you do not qualify for these credits."
> "2 Is your investment income (see instructions) greater than $11,950? If Yes, stop; you do not qualify for these credits."
> "3 Is your federal filing status Married filing separate and do you meet the requirements to be considered unmarried for the purposes of the earned income credit?"
> "9 Enter your federal adjusted gross income (from Form IT-201, line 19, or Form IT-203, line 19, Federal amount column) ... 10 Amount of federal EIC claimed (from federal Form 1040, line 27a) ... 11 New York State earned income credit (NYS EIC) rate 30% (.30) ... 12 Tentative NYS EIC (multiply line 10 by line 11 ...)"
> "14 New York State household credit (from Form IT-201, line 40, or Form IT-203, line 39) ... 15 Enter the smaller of line 13 or line 14 ... 16 Allowable New York State earned income credit (subtract line 15 from line 12; see instructions) ... 17 Complete only if you filed your federal return as Married filing joint, but are required to file your New York State return as Married filing separate return"

Instructions:
> "Generally, if you claimed the federal earned income tax credit, you qualify for the New York State earned income credit (EIC)."
> "Nonresidents: Enter the amount on Form IT-203, Nonresident and Part-Year Resident Income Tax Return, line 43."
> "Line 17: Complete this line only if you filed a joint federal return but are required to file separate New York State returns. ... You and your spouse may agree to split the total amount on line 16 however you choose, but the combined amount of both spouses' New York State credits cannot exceed the amount on line 16."
No separate instruction text for form line 3 was found in IT-215-I (searched "Line 3"; the only "Line 3" is in Worksheet B).

### S6. Form IT-216 (2025) and instructions IT-216-I (2025)

https://www.tax.ny.gov/pdf/2025/inc/it216_2025_fill_in.pdf , https://www.tax.ny.gov/pdf/2025/inc/it216i_2025.pdf

Who qualifies (IT-216-I p.1):
> "1. Your filing status is Single, Head of household, Qualifying surviving spouse, or Married filing joint return. However, see special rule for Married persons filing separate federal and New York State returns below."
> "Married persons filing separate federal and New York State returns – If your filing status is Married filing separate return and all of the following apply, you are considered unmarried for purposes of calculating the child and dependent care credit: • you lived apart from your spouse during the last six months of the tax year; and • the qualifying person lived in your home more than half of the tax year; and • you provided over half the cost of keeping up your home. If you meet all the requirements to be treated as unmarried and meet items 2 through 4 above, you generally can claim the credit. If you do not meet all the requirements to be treated as unmarried, you generally cannot claim the credit."
> "Married persons filing joint federal returns, but required to file separate New York State returns – If you and your spouse file jointly for federal purposes, but are required to file separate New York State returns because one spouse is a resident and the other spouse is either a nonresident or part-year resident, you may still claim the credit. However, the credit must be claimed on the return of the spouse with the lower taxable income (calculated without regard to the credit)."

Form:
> "1 Is your New York State filing status Married filing separate return, and did you check box A on your federal Form 2441, Child and Dependent Care Expenses? (If yes, see instructions)"
> "5 Enter the smallest of: – line 3a above; or – line 3b above; or – 3,000 if one qualifying person, 6,000 if two qualifying persons, 7,500 if three qualifying persons, 8,500 if four qualifying persons, or 9,000 if five or more qualifying persons"
> "6 Enter your earned income (see instructions) ... 7 If your filing status is Married filing joint return, enter your spouse's earned income; all others, enter the amount from line 6 (see instructions) ... 8 Enter the smallest of line 5, 6, or 7. (If the amount is zero or less, enter 0.) ... 9 Enter the amount from Form IT-201, line 19 or IT-203, line 19, Federal amount column"
> "13 Enter your New York adjusted gross income (Form IT-201 filers, line 33; Form IT-203 filers, line 32)"

Instructions, lines 6 and 7 (p.5):
> "Enter only your earned income on line 6 (do not include your spouse's). If your filing status is Married filing joint return, enter your spouse's earned income on line 7. If you are using any other filing status, enter the amount from line 6 on line 7. If either the line 6 or line 7 amount is zero or less, stop."

Worksheet 1, dependent care benefits (p.4):
> "Line 9 – If your filing status is married filing separately, see Married persons filing separate federal and New York State returns on page 1. Are you considered unmarried under that rule? If Yes, enter your earned income (from line 8) on line 9. Enter $5,000 plus any amount entered on line 2 on line 11. If No, enter your spouse's earned income on line 9. ... Enter $2,500 plus any amount entered on line 2 on line 11."
> "Line 11 - Enter the maximum amount that can be excluded for the year under your dependent care plan. The maximum amount that can be excluded from your income through a dependent care assistance program is $5,000 ($2,500 if married filing separately)."

Line 10 table (p.5) and the line 13 limitation table (p.7) carry no filing-status columns: "Table for line 10 If line 9 is – ... 15,000 * .35 ... 43,000 – No limit .20"; "New York State child and dependent care credit limitation table If your New York adjusted gross income is - ... 25,000* 1.100".
> "Nonresidents: Enter the line 14 amount on Form IT-203, line 41."

### S7. Form Y-203 (2025) and instructions Y-203-I (2025)

https://www.tax.ny.gov/pdf/2025/inc/y203_2025_fill_in.pdf , https://www.tax.ny.gov/pdf/2025/inc/y203i_2025.pdf

Form:
> "1 Gross wages and other employee compensation (see instructions; if claiming an allocation, include amount from line 22) ... 2 Net earnings from self-employment ... 3 Add lines 1 and 2 ... 3a START-UP NY wages ... 3b Subtract line 3a from line 3 ... 4 Allowable exclusion (see instructions; use Exclusion table below) ... 5 Taxable amount (subtract line 4 from line 3b; if line 4 is more than line 3b, enter 0) ... 6 Total nonresident earnings tax (multiply line 5 by 0.5% [0.005]). Enter the line 6 amount on Form IT-201, line 56, or Form IT-203, line 53."
> "If the total of wages and net earnings (amount from line 3b) exceeds $30,000 for the year, there is no exclusion amount."
Exclusion table:
> "Number of months of Yonkers nonresidence or short tax year / If line 3b (total wages and net earnings)* is: over $0 but not over $10,000 / over $10,000 but not over $20,000 / over $20,000 but not over $30,000 / Exclusion amount is: ... 12 $3,000 $2,000 $1,000 / 11 2,750 1,833 917 / 10 2,500 1,667 833 / 9 2,250 1,500 750 / 8 2,000 1,333 667 / 7 1,750 1,167 583 / 6 1,500 1,000 500 / 5 1,250 833 417 / 4 1,000 667 333 / 3 750 500 250 / 2 500 333 167 / 1 250 167 83"
Schedule A: "20 Divide line 18 by line 19; round the result to the fourth decimal place ... 22 Yonkers allocated wage and salary income (multiply line 20 by line 21)."

Instructions:
> "You must file Form Y-203, Yonkers Nonresident Earnings Tax Return, if you file or are required to file a New York State return, and you are a nonresident of Yonkers who earns wages or carries on a trade or business there, or are a member of a partnership that carries on a trade or business there."
> "If you and your spouse are both subject to the Yonkers nonresident earnings tax, you each must file a separate Form Y-203 and submit it with your New York State return. If you file a joint New York State return, combine your Yonkers nonresident earnings tax from each Form Y-203 and enter the total on your New York State return."
> "If you are married, you cannot file a joint Yonkers nonresident earnings tax return. If you each have taxable earnings, you each must use a separate Form Y-203 to calculate your tax."
> "Wages as defined under section 3401(a) of the Internal Revenue Code (IRC) include all payments, and the cash value of all payments made in any form other than cash, for services performed by an employee for an employer. Wages also include the following: – The amount of 414(h) contributions shown on your federal Form W-2 ... – The IRC 125 amount(s) shown on your federal Form W-2 wage and tax statement(s), that was deducted or deferred from your salary (section 612(b)(31) of the Tax Law) under a flexible benefits program established on your behalf by the city of New York and certain other New York City public employers"
> "Line 1 Gross wages – Enter the amount of your wages (see Definitions on the front page) earned in Yonkers."
> "Line 4 Allowable exclusion – ... If you changed your residence to or from Yonkers during your taxable year or had a taxable period of less than one year, you must prorate your allowable exclusion. To do this, count any period of more than one-half month as a full month; do not count any period of one-half month or less."
> "Line 6 Total nonresident earnings tax – ... Figure the tax by multiplying the amount on line 5 by the rate of 0.5% (0.005)."
> "Limitation on tax As a Yonkers nonresident, you do not have to pay a higher tax than you would if you were a Yonkers resident."
> "Enter on your New York State return the total Yonkers nonresident earnings tax withheld by all your employers."
> Schedule A (p.3): "normal work days spent at home are considered days worked in Yonkers ... days worked at home are considered Yonkers work days only if the employee's assigned or primary work location is at an established office or other bona fide place of business of the employer (a bona fide employer office) in Yonkers."

### S8. Instructions for Form IT-2105 (2026), Estimated Tax Payment Voucher for Individuals

https://www.tax.ny.gov/pdf/2026/inc/it2105i_2026.pdf (14 pages, HTTP 200 on 2026-12-10; cover and every page headed "IT-2105-I (2026)")

> "Nonresidents and part-year residents – Compute your estimated 2026 NYAGI as if you were a New York State resident, including income from sources both in and out of New York State."
Standard deduction table (p.2):
> "Single and you can be claimed as a dependent on another taxpayer's federal return ... $ 3,100 / Single and you cannot be claimed as a dependent on another taxpayer's federal return ... Married filing joint return ... Married filing separate return ... Head of household (with qualifying person) ... Qualifying surviving spouse ... 8,000 / 16,050 / 8,000 / 11,200 / 16,050"
> "Line 4 – Multiply $1,000 by the number of dependents that you can claim in 2026. Exemptions are not allowed for yourself and, if married, your spouse."
> "If your NYAGI is $107,650 or less, compute your New York State tax on the amount on line 5 using the New York State tax rates on page 10 of these instructions." / "If your NYAGI is more than $107,650, compute your New York State tax on the amount on line 5 using the correct tax computation worksheet within your filing status."
Worksheet 1 (MFJ): "3. Multiply line 2 by 5.40% (0.0540) (Stop: If the line 1 amount is $157,650 or more, skip lines 4 through 8 and enter the line 3 amount on line 9)". Worksheets 2 to 5 amounts: "333 / 807", "1,140 / 3,071", "4,211 / 60,350", "64,561 / 32,500".
Worksheet 7 (Single and MFS):
> "If your NYAGI is more than $107,650, but not more than $25,000,000, and your taxable income is $215,400 or less, then you must compute your tax using this worksheet. ... 3. Multiply line 2 by 5.90% (0.0590) (Stop: If the line 1 amount is $157,650 or more, skip lies 4 through 8 and enter the line 3 amount on line 9) ... 6. Enter the excess of line 1 over $107,650 ... 7. Divide line 6 by $50,000 and round the result to the fourth decimal place"
Worksheet 8: "If your NYAGI is more than $215,400, but not more than $25,000,000, and your taxable income is more than $215,400 but not more than $1,077,550 ... 6. Enter the excess of line 1 over $215,400 ... 567 / 2,047". Worksheet 9: "more than $1,077,550 ... 6. Enter the excess of line 1 over $1,077,550 ... 2,614 / 30,172". Worksheet 10: "more than $5,000,000 ... 32,786 / 32,500". Worksheet 11: "If your NYAGI is more than $25,000,000 ... Multiply line 1 by 10.9% (0.109)."
Worksheet 12 (HOH):
> "If your NYAGI is more than $107,650, but not more than $25,000,000, and your taxable income is $269,300 or less ... 3. Multiply line 2 by 5.90% (0.0590) (Stop: If the line 1 amount is $157,650 or more, skip lines 4 through 8 and enter the line 3 amount on line 9)"
Worksheet 13: "more than $269,300 ... not more than $1,616,450 ... 787 / 2,559". Worksheet 14: "more than $1,616,450 ... not more than $5,000,000 ... 3,346 / 45,260". Worksheet 15: "more than $5,000,000 ... 48,606 / 32,500". Worksheet 16: "more than $25,000,000 ... 10.9% (0.109)".
New York State tax rates (p.10):
> "Single and married filing separately ... $ 0 $8,500 ... 3.90% of line 5 / $ 332 plus 4.40% of the excess over $8,500 / 473 plus 5.15% [11,700] / 586 plus 5.40% [13,900] / 4,191 plus 5.90% [80,650] / 12,141 plus 6.85% [215,400] / 71,198 plus 9.65% [1,077,550] / 449,714 plus 10.3% [5,000,000] / 2,509,714 plus 10.9% [25,000,000]"
> "Head of household ... $ 0 $12,800 ... 3.90% of line 5 / $ 499 plus 4.40% of the excess over $12,800 / 712 plus 5.15% [17,650] / 879 plus 5.40% [20,900] / 5,564 plus 5.90% [107,650] / 15,101 plus 6.85% [269,300] / 107,381 plus 9.65% [1,616,450] / 433,894 plus 10.3% [5,000,000] / 2,493,894 plus 10.9% [25,000,000]"
> "Married filing jointly and qualifying surviving spouse ... 3.90% of line 5 / $ 669 plus 4.40% ... 953 plus 5.15% ... 1,174 plus 5.40% ... 8,391 plus 5.90% ... 17,928 plus 6.85% ... 143,430 plus 9.65% ... 417,939 plus 10.3% ... 2,477,939 plus 10.9%"
(Brackets in square brackets are the "over" edges printed in the same table, extracted in a separate run as in S1.)
Line 14 (p.8):
> "Nonresidents and part-year residents – Nonresidents and part-year residents enter any estimated child and dependent care credit, household credit, and earned income credit as if you were a New York State resident. Nonresidents and part-year residents must reduce the earned income credit allowed by the household credit allowed. These credits may not exceed your tax liability."
Line 15 (p.8): "d. Multiply line c by NYAGI from New York sources / Total NYAGI from all sources".
Yonkers (p.8):
> "Line 22a – The current rate for Yonkers is 16.75% (.1675). If you are a Yonkers resident, multiply the New York State amount on line 21 by 16.75% (.1675) and enter the result on line 22a." / "Line 22b – If you have earnings subject to the Yonkers nonresident earnings tax, complete Form Y‑203, Yonkers Nonresident Earnings Tax Return, and transfer the amount of tax computed to line 22b."
> "Line 25 – Enter 100% of the tax shown on your 2025 return (110% [1.1] of that amount if you are not a farmer or fisherman and the NYAGI (or net earnings from self-employment allocated to the MCTD) shown on that return is more than $150,000 [$75,000 if married filing separately for 2026])."

### S9. Chapter 59 of the Laws of 2025 (S.3009-C / A.3009-C), Part B

https://legislation.nysenate.gov/pdf/bills/2025/A3009C

601(c) clause (vi) (single and MFS, 2023 to 2025) and (vii) (2026):
> "(vi) For taxable years beginning in two thousand twenty-three and before two thousand [twenty-eight] twenty-six the following rates shall apply: ... Not over $8,500 4% of the New York taxable income / Over $8,500 but not over $11,700 $340 plus 4.5% of excess over $8,500 / Over $11,700 but not over $13,900 $484 plus 5.25% of excess over $11,700 / Over $13,900 but not over $80,650 $600 plus 5.50% of excess over $13,900 / Over $80,650 but not over $215,400 $4,271 plus 6.00% of excess over $80,650 / Over $215,400 but not over $1,077,550 $12,356 plus 6.85% of excess over $215,400 / Over $1,077,550 but not over $5,000,000 $71,413 plus 9.65% of excess over $1,077,550 / Over $5,000,000 but not over $25,000,000 $449,929 plus 10.30% of excess over $5,000,000 / Over $25,000,000 $2,509,929 plus 10.90% of excess over $25,000,000"
> "(vii) For taxable years beginning after two thousand twenty-five and before two thousand twenty-seven the following rates shall apply: ... Not over $8,500 3.90% of the New York taxable income / Over $8,500 but not over $11,700 $332 plus 4.40% of excess over $8,500 / Over $11,700 but not over $13,900 $473 plus 5.15% of excess over $11,700 / Over $13,900 but not over $80,650 $586 plus 5.40% of excess over $13,900 / Over $80,650 but not over $215,400 $4,191 plus 5.90% of excess over $80,650 / Over $215,400 but not over $1,077,550 $12,141 plus 6.85% of excess over $215,400 / Over $1,077,550 but not over $5,000,000 $71,198 plus 9.65% of excess over $1,077,550 / Over $5,000,000 but not over $25,000,000 $449,714 plus 10.30% of excess over $5,000,000 / Over $25,000,000 $2,509,714 plus 10.90% of excess over $25,000,000"
601(b) (heads of households) clause (vi) and (vii):
> "(vi) ... Not over $12,800 4% ... Over $12,800 but not over $17,650 $512 plus 4.5% of excess over $12,800 / Over $17,650 but not over $20,900 $730 plus 5.25% of excess over $17,650 / Over $20,900 but not over $107,650 $901 plus 5.5% of excess over $20,900 / Over $107,650 but not over $269,300 $5,672 plus 6.00% of excess over $107,650 / Over $269,300 but not over $1,616,450 $15,371 plus 6.85% of excess over $269,300 / Over $1,616,450 but not over $5,000,000 $107,651 plus 9.65% of excess over $1,616,450 / Over $5,000,000 but not over $25,000,000 $434,163 plus 10.30% of excess over $5,000,000 / Over $25,000,000 $2,494,163 plus 10.90% of excess over $25,000,000"
> "(vii) ... Not over $12,800 3.90% of the New York taxable income / Over $12,800 but not over $17,650 $499 plus 4.40% of excess over $12,800 / Over $17,650 but not over $20,900 $712 plus 5.15% of excess over $17,650 / Over $20,900 but not over $107,650 $879 plus 5.40% of excess over $20,900 / Over $107,650 but not over $269,300 $5,564 plus 5.90% of excess over $107,650 / Over $269,300 but not over $1,616,450 $15,101 plus 6.85% of excess over $269,300 / Over $1,616,450 but not over $5,000,000 $107,381 plus 9.65% of excess over $1,616,450 / Over $5,000,000 but not over $25,000,000 $433,894 plus 10.30% of excess over $5,000,000 / Over $25,000,000 $2,493,894 plus 10.90% of excess over $25,000,000"
601(a) (MFJ) 2026: "Not over $17,150 3.90% ... $669 plus 4.40% ... $953 plus 5.15% ... $1,174 plus 5.40% ... $8,391 plus 5.90% ... $17,928 plus 6.85% ... $143,430 plus 9.65% ... $417,939 plus 10.30% ... $2,477,939 plus 10.90%" (full quote in file 03 sec 2).
Section 7 (end of (d-4)): "for taxable years beginning on or after two thousand twenty-three and before two thousand [twenty-eight] twenty-six". Section 8 adds (d-5) for 2026; its text is quoted from the codified statute in S12.

### S10. Chapter 59 of the Laws of 2026 (S.9009-C / A.10009-C), Parts A, B and C

https://legislation.nysenate.gov/pdf/bills/2025/A10009C (identical PDF at .../S9009C, both 352,863 bytes)

Title: "AN ACT to amend the tax law and the administrative code of the city of New York, in relation to enhancing and reforming the child and dependent care credit (Part A); to amend the tax law, in relation to excluding certain tips earned from New York adjusted gross income (Part B); to amend the tax law, in relation to retaining the deductibility of certain charitable contributions (Part C)".
Part A section 1 (606(c)(1)): "(1) [A] For taxable years beginning before January first, two thousand twenty-six, a taxpayer shall be allowed a credit as provided herein equal to the applicable percentage of the credit allowable under section twenty-one of the internal revenue code".
Part A section 2 (606(c-2)): "(c-2) New York state child and dependent care credit. (1) For taxable years beginning on or after January first, two thousand twenty-six, an eligible taxpayer shall be allowed a credit ... (2) For the purposes of this subsection: (A) "Eligible taxpayer" shall mean a resident individual as defined in paragraph one of subsection (b) of section six hundred five of this article who, during the taxable year: (i) is not a dependent of another taxpayer pursuant to section one hundred fifty-two of the internal revenue code; and (ii) is not a resident married individual filing a separate return unless such individual meets the conditions in paragraph four of subdivision (e) of section twenty-one of the internal revenue code."
Part A section 5: "This act shall take effect immediately."
Part B: "(48) For taxable years beginning on or after January first, two thousand twenty-six, an amount of up to twenty-five thousand dollars to the extent allowed as a federal deduction pursuant to section two hundred twenty-four of the internal revenue code." (tips; out of scope)
Part C section 2: "This act shall take effect immediately and shall apply to taxable years beginning on or after January 1, 2026." (615(g) charitable deduction; amended text in S15.)
A search of the bill text for amendments to Tax Law 601, 614, 616, 606(b) and 606(d) found none (sections amended in Part A to Part JJ that touch 606 are (c), (c-2), (n), (n-2) and (eee); 612(b) and (c); 615(g)).

### S11. Bill status page, S.9009-C (WebFetch excerpt)

https://www.nysenate.gov/legislation/bills/2025/S9009/amendment/C
> "Current Bill Status - Signed by Governor" / actions table, May 28, 2026: "signed chap.59"

### S12. New York Tax Law section 601, official PDF (current text)

https://legislation.nysenate.gov/pdf/laws/TAX601/

> "(b) Resident heads of households. There is hereby imposed for each taxable year on the New York taxable income of every resident head of a household a tax determined in accordance with the following tables:"
> "(c) Resident unmarried individuals, resident married individuals filing separate returns and resident estates and trusts. There is hereby imposed for each taxable year on the New York taxable income of every resident individual who is not a married individual who makes a single return jointly with his spouse under subsection (b) of section six hundred fifty-one or a resident head of a household or a resident surviving spouse"
(d-4), 2023 to 2025:
> "(d-4) Alternative tax table benefit recapture. Notwithstanding the provisions of subsection (d), (d-1), (d-2) or (d-3) of this section, for taxable years beginning on or after two thousand twenty-three and before two thousand twenty-six, there is hereby imposed a supplemental tax"
> "(2) For resident heads of households: (A) If New York adjusted gross income is greater than $107,650, but not over $25,000,000: (i) ... Greater than Not over Recapture Base Incremental Benefit / $107,650 $269,300 $0 $787 / $269,300 $1,616,450 $787 $2,289 / $1,616,450 $5,000,000 $3,076 $45,261 / $5,000,000 $25,000,000 $48,337 $32,500 / (ii) ... $107,650 $269,300 New York adjusted gross income minus $107,650 / $269,300 $1,616,450 New York adjusted gross income minus $269,300 / $1,616,450 $5,000,000 New York adjusted gross income minus $1,616,450 / $5,000,000 $25,000,000 New York adjusted gross income minus $5,000,000"
> "Provided, however, that if the New York taxable income of the taxpayer is less than one hundred seven thousand six hundred fifty dollars, the supplemental tax shall equal the difference between the product of 6.00 percent and New York taxable income and the tax table computation on the New York taxable income set forth in paragraph one of subsection (b) of this section, multiplied by a fraction, the numerator of which is the lesser of fifty thousand dollars or New York adjusted gross income minus one hundred seven thousand six hundred fifty dollars, and the denominator of which is fifty thousand dollars."
> "(3) For resident unmarried individuals, resident married individuals filing separate returns and resident estates and trusts: ... $80,650 $215,400 $0 $568 / $215,400 $1,077,550 $568 $1,831 / $1,077,550 $5,000,000 $2,399 $30,172 / $5,000,000 $25,000,000 $32,571 $32,500 / (ii) ... $80,650 $215,400 New York adjusted gross income minus $107,650 / $215,400 $1,077,550 New York adjusted gross income minus $215,400 / $1,077,550 $5,000,000 New York adjusted gross income minus $1,077,550 / $5,000,000 $25,000,000 New York adjusted gross income minus $5,000,000"
> "Provided, however, that if the New York taxable income of the taxpayer is less than eighty thousand six hundred fifty dollars, the supplemental tax shall equal the difference between the product of 6.00 percent and New York taxable income and the tax table computation on the New York taxable income set forth in paragraph one of subsection (c) of this section, multiplied by a fraction, the numerator of which is the lesser of fifty thousand dollars or New York adjusted gross income minus one hundred seven thousand six hundred fifty dollars"
> "(iii) the phase-in fraction shall be a fraction, the numerator of which shall be the lesser of fifty thousand dollars or the applicable amount and the denominator of which shall be fifty thousand dollars; and (iv) the supplemental tax due shall equal the sum of the recapture base and the product of (i) the incremental benefit and (ii) the phase-in fraction."
> "(B) If New York adjusted gross income is greater than twenty-five million dollars, the supplemental tax due shall equal the difference between the product of 10.90 percent and New York taxable income and the tax table computation"
(d-5), 2026:
> "(d-5) Alternative tax table benefit recapture. Notwithstanding the provisions of subsection (d), (d-1), (d-2), (d-3), (d-4), (d-6) or (d-7) of this section, for taxable years beginning on or after two thousand twenty-six and before two thousand twenty-seven, there is hereby imposed a supplemental tax"
> "(2) For resident heads of households: ... $107,650 $269,300 $0 $787 / $269,300 $1,616,450 $787 $2,559 / $1,616,450 $5,000,000 $3,346 $45,260 / $5,000,000 $25,000,000 $48,606 $32,500" ... "the supplemental tax shall equal the difference between the product of 5.90 percent and New York taxable income and the tax table computation on the New York taxable income set forth in paragraph one of subsection (b)"
> "(3) For resident unmarried individuals, resident married individuals filing separate returns and resident estates and trusts: ... $80,650 $215,400 $0 $567 / $215,400 $1,077,550 $567 $2,047 / $1,077,550 $5,000,000 $2,614 $30,172 / $5,000,000 $25,000,000 $32,786 $32,500" ... "if the New York taxable income of the taxpayer is less than eighty thousand six hundred fifty dollars, the supplemental tax shall equal the difference between the product of 5.90 percent and New York taxable income and the tax table computation"
Applicable amounts in (d-5)(2) and (3) are the same as in (d-4) (read in the same PDF).
WebFetch of the HTML page (https://www.nysenate.gov/legislation/laws/TAX/601) returned "Latest revision date: 2025-07-11" and the same (d-4) rows.

### S13. New York Tax Law section 651, official PDF (current text)

https://legislation.nysenate.gov/pdf/laws/TAX651/

> "(3) every nonresident or part-year resident individual having New York source income for the taxable year, determined under part III of this article, and having New York adjusted gross income for the taxable year, determined under part II of this article, in excess of the taxpayer's New York standard deduction"
> "(b) Husband and wife. (1) If the federal income tax liability of husband or wife is determined on a separate federal return, their New York income tax liabilities and returns shall be separate. (2) If the federal income tax liabilities of husband and wife (other than a husband and wife described in paragraph four of this subsection) are determined on a joint federal return, they shall file a joint New York income tax return, and their tax liabilities shall be joint and several except as provided in paragraph six of this subsection"

### S14. New York Tax Law section 614, official PDF (current text)

https://legislation.nysenate.gov/pdf/laws/TAX614/

> "(a) Unmarried individual. For taxable years beginning after nineteen hundred ninety-six, the New York standard deduction of a resident individual who is not married nor the head of a household nor a surviving spouse nor an individual who is claimed as a dependent by another New York state taxpayer shall be seven thousand five hundred dollars"
> "(c) Head of household. For taxable years beginning after nineteen hundred ninety-six, the New York standard deduction of an individual who is a head of household shall be ten thousand five hundred dollars"
> "(d) Married individuals filing separately. For taxable years beginning after two thousand five, the New York standard deduction of a married individual filing a separate return shall be seven thousand five hundred dollars"
> "(e) Standard deduction of a dependent individual. For taxable years beginning after nineteen hundred ninety-six, the New York standard deduction of a resident individual whose federal exemption amount is zero shall be three thousand dollars"
> "(f) Adjusted standard deduction. For taxable years beginning after two thousand seventeen, the standard deductions set forth in this section shall be the amounts set forth in this section adjusted by the cost of living adjustment prescribed in section six hundred one-a of this part for tax years two thousand thirteen through two thousand seventeen."
(The statute's base amounts are 7,500 / 15,000 / 10,500 / 7,500 / 3,000; the published amounts after (f) are 8,000 / 16,050 / 11,200 / 8,000 / 3,100, S1, S8. Section 601-a was not fetched; the published amounts are used.)

### S15. New York Tax Law section 615, official PDF (current text)

https://legislation.nysenate.gov/pdf/laws/TAX615/

> "(b) Husband and wife. (1) A husband and wife, both of whom are required to file returns under this article, shall be allowed New York itemized deductions only if both elect to take New York itemized deductions. (2) The total of the New York itemized deductions of a husband and wife whose federal taxable income is determined on a joint return, but whose New York taxable incomes are required to be determined separately, shall be divided between them as if their federal taxable incomes had been determined separately."
> "(f) ... (1) An amount equal to the New York itemized deduction otherwise allowable under subsection (a) of this section, multiplied by a percentage, such percentage to be determined by multiplying, ... for taxable years beginning after nineteen hundred eighty-eight, twenty-five percent, by a fraction, (A) in the case of an unmarried individual or married individual filing a separate return, the numerator of which is the lesser of fifty thousand dollars or the excess of such individual's New York adjusted gross income over one hundred thousand dollars and the denominator of which is fifty thousand dollars; (B) in the case of a married individual filing a joint return or a surviving spouse, the numerator of which is the lesser of fifty thousand dollars or the excess of such individual's New York adjusted gross income over two hundred thousand dollars and the denominator of which is fifty thousand dollars; (C) in the case of a head of household, the numerator of which is the lesser of fifty thousand dollars or the excess of such individual's New York adjusted gross income over one hundred fifty thousand dollars and the denominator of which is fifty thousand dollars. (2) ... twenty-five percent, by a fraction, the numerator of which is the lesser of fifty thousand dollars or the excess of such individual's New York adjusted gross income over four hundred seventy-five thousand dollars and the denominator of which is fifty thousand dollars."
> "(g) ... With respect to an individual whose New York adjusted gross income is over one million dollars, the New York itemized deduction shall be an amount equal to fifty percent of any charitable contribution deduction ... for taxable years beginning in two thousand nine or after two thousand twenty-four. (2) With respect to an individual whose New York adjusted gross income is over ten million dollars, the New York itemized deduction shall be an amount equal to twenty-five percent ... for taxable years beginning after two thousand nine and ending before two thousand thirty."
WebFetch of the HTML page returned "Viewing most recent revision (from 2026-06-05)".

### S16. New York Tax Law section 606, official PDF (current text)

https://legislation.nysenate.gov/pdf/laws/TAX606/ (WebFetch of the HTML page: "Viewing most recent revision (from 2026-10-23)")

Household credit:
> "(b) Household credit. (1) A household credit shall be allowed against the tax determined under subsections (a) through (d) of section six hundred one of this article. The credit, computed as described in paragraph two of this subsection, shall not exceed the tax determined under subsections (a) through (d) of section six hundred one for the taxable year, reduced by the credits permitted under sections six hundred twenty and six hundred twenty-one of this article."
> "(2) (A) For any individual who is not married nor the head of a household nor a surviving spouse, the amount of the credit allowed pursuant to this subsection for taxable years beginning on or after January first, nineteen hundred eighty-six shall be determined in accordance with the following table: If household gross income is The credit shall be Not over $5,000 $75.00 / Over $5,000 but not over $6,000 60.00 / Over $6,000 but not over $7,000 50.00 / Over $7,000 but not over $20,000 45.00 / Over $20,000 but not over $25,000 40.00 / Over $25,000 but not over $28,000 20.00"
> "(B) For any husband and wife, head of a household, or surviving spouse, ... Not over $5,000 ... $90.00 plus an amount equal to $15.00 multiplied by a number which is one less than the number of exemptions for which the taxpayer (or in the case of a husband and wife, taxpayers) is entitled to a deduction for the taxable year for federal income tax purposes under subsections (b) and (c) of section one hundred fifty-one of the internal revenue code / Over $5,000 but not over $6,000 $75.00 plus such an amount / Over $6,000 but not over $7,000 $65.00 plus such an amount / Over $7,000 but not over $20,000 $60.00 plus such an amount / Over $20,000 but not over $22,000 $60.00 plus an amount equal to $10.00 multiplied by a number which is one less than the number of exemptions ... / Over $22,000 but not over $25,000 ... $50.00 plus such an amount / Over $25,000 but not over $28,000 ... $40.00 plus an amount equal to $5.00 multiplied by a number which is one less than the number of exemptions ... / Over $28,000 but not over $32,000 $20.00 plus such an amount"
> "(3) ... (B) "Household" means a husband and wife, a head of household, a surviving spouse, or an individual who is not married nor the head of a household nor a surviving spouse nor a taxpayer with respect to whom a deduction under subsection (c) of section one hundred fifty-one of the internal revenue code is allowable to another taxpayer for the taxable year. (C) "Household gross income of a husband and wife" shall be the aggregate of their federal adjusted gross incomes for the taxable year irrespective of whether joint or separate New York income tax returns are filed. Provided, however, that a husband or wife who is required to file a separate New York income tax return shall be permitted one-half the credit otherwise allowed his or her household, except as limited by paragraph one of this subsection."
Child care:
> "(c) ... (1) For taxable years beginning before January first, two thousand twenty-six, a taxpayer shall be allowed a credit as provided herein equal to the applicable percentage of the credit allowable under section twenty-one of the internal revenue code"
> "(5) In the case of a husband and wife who file a joint federal return, but who are required to determine their New York taxes separately, the credit allowed pursuant to this subsection may only be applied against the tax imposed on the spouse with the lower taxable income, computed without regard to such credit."
> "(c-2) New York state child and dependent care credit. (1) For taxable years beginning on or after January first, two thousand twenty-six" (eligible taxpayer "a resident individual", as in S10)
Earned income credit:
> "(d) Earned income credit. (1) General. A taxpayer shall be allowed a credit as provided herein equal to (i) the applicable percentage of the earned income credit allowed under section thirty-two of the internal revenue code for the same taxable year, (ii) reduced by the credit permitted under subsection (b) of this section. The applicable percentage shall be ... (vii) thirty percent for taxable years beginning in two thousand three and thereafter."
> "(3) Nonresidents. In the case of a nonresident taxpayer, the credit under this subsection shall be allowed against the tax determined under subsections (a) through (d) of section six hundred one. The amount of the credit shall not exceed the tax determined under such subsections for the taxable year reduced by the credits permitted under subsections (b), (c) and (m) of this section."
> "(5) Husband and wife. In the case of a husband and wife who file a joint federal return but who are required to determine their New York taxes separately, the credit allowed pursuant to this subsection may be applied against the tax of either or divided between them as they may elect."

### S17. New York Tax Law section 616, official PDF (current text)

https://legislation.nysenate.gov/pdf/laws/TAX616/
> "(a) General. For taxable years beginning after nineteen hundred eighty-seven, a resident individual shall be allowed a New York exemption of one thousand dollars for each exemption for which he is entitled to a deduction for the taxable year under section one hundred fifty-one(c) of the Internal Revenue Code"
> "(b) Husband and wife. If the New York income taxes of a husband and wife are required to be separately determined but their federal income tax is determined on a joint return, each of them shall be separately entitled to the New York exemptions under subsection (a) of this section to which each would be separately entitled for the taxable year if their federal income taxes had been determined on separate returns."

### S18. (number not used)

### S19. New York Tax Law section 607(a) (WebFetch excerpt)

https://www.nysenate.gov/legislation/laws/TAX/607 (an official PDF, https://legislation.nysenate.gov/pdf/laws/TAX607/, was downloaded, 1 page, but not quoted from)
> "Any term used in this article shall have the same meaning as when used in a comparable context in the laws" / "of the United States relating to federal income taxes, unless a different meaning is clearly required"

### S20. Publication NYS-50-T-Y (1/26), Yonkers withholding tables, effective January 1, 2026

https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_y.pdf
> "Effective January 1, 2026 – December 31, 2026"
> "The Yonkers nonresident earnings tax rate has not changed."
> "Yonkers nonresident ............................. 0.50% (0.0050)"
> Method VIII: "The Yonkers nonresident earnings tax rate is .50% Withholding is not required for annualized pay that is less than $4,000. ... 2 3,999.99 10,000 $3,000 / 3 10,000 20,000 2,000 / 4 20,000 30,000 1,000 / 5 30,000 .................... 0"
> Method VII: "This method is for employees residing outside Yonkers who earn wages in Yonkers paid by an employer maintaining an office or transacting business within New York State. This method applies the tax rate of 0.50% (0.0050) to the wages remaining after the allowed exclusion is subtracted."

### S21. Yonkers City law section 15-116, "Imposition of tax; exclusion" (WebFetch excerpt)

https://www.nysenate.gov/legislation/laws/YTS/15-116 (revision date shown 2014-09-22)
> "A tax is hereby imposed at a rate of 1/4 of 1%" ... "on the wages earned, and net earnings from self-employment," ... "within the City of Yonkers of every nonresident, individual, estate and trust."
> Exclusion as returned by the fetch tool (paraphrase, not a quote): totals up to 10,000: 3,000; over 10,000 to 20,000: 2,000; over 20,000 to 30,000: 1,000; over 30,000: none; "shall be applied pro rata against wages and net earnings from self-employment."
This database text conflicts with the Tax Department's 0.5% (S7, S20); see Open questions.

### S22. TSB-M-99(4)I, with insert added April 7, 2023

https://www.tax.ny.gov/pdf/memos/income/m99_4i.pdf
> "The New York City nonresident earnings tax was eliminated for New York State nonresidents on or after July 1, 1999 as the result of a New York State Court of Appeals decision. Accordingly, this TSB-M cannot be relied upon for issues related to the nonresident earnings tax on or after July 1, 1999."
> "[See City of New York, et al., v. State of New York, et al., NY Court of Appeals, 94 NY2d 577, 709 NYS2d 122; Chapter 5 of the Laws of 1999.]"

### S23. TSB-M-99(6.2)I

https://www.tax.ny.gov/pdf/memos/income/m99_6_2i.pdf
> "As a result of a recent New York State Court of Appeals decision, the city of New York nonresident earnings tax has been eliminated for New York State nonresidents on or after July1, 1999. Prior to the decision, legislation enacted in 1999 eliminated the tax only for New York State residents. Consequently, the nonresident earnings tax has been completely eliminated for all city of New York nonresidents on or after July 1, 1999"

### S24. Publication 420, Guide to the MCTMT (with insert added July 21, 2023)

https://www.tax.ny.gov/pdf/publications/mctmt/pub420.pdf
> Insert: "As a result of recent law changes, the information in this publication relating to the computation of metropolitan commuter transportation mobility tax (MCTMT) is out of date and cannot be relied upon by: • Employers for tax quarters beginning on or after July 1, 2023, and • Self-employed individuals for taxable years beginning on or after January 1, 2023."
> "The MCTMT is imposed on certain employers and individuals engaging in business within the metropolitan commuter transportation district (MCTD)."
> "Prohibition from deducting MCTMT from employees' wages or compensation ... An employer is prohibited from deducting from the wages or compensation of an employee any amount that represents all or any portion of MCTMT that the employer is required to pay."

### S25. Tax Department MCTMT page (WebFetch excerpt)

https://www.tax.ny.gov/bus/mctmt/
> "is imposed on certain employers and self-employed individuals engaging in business"

### S26. 2026 documents checked and not published (2026-12-10)

HTTP 404: https://www.tax.ny.gov/pdf/2026/inc/it203i_2026.pdf , https://www.tax.ny.gov/pdf/2026/inc/it203_2026_fill_in.pdf , https://www.tax.ny.gov/pdf/2026/inc/it201i_2026.pdf , https://www.tax.ny.gov/pdf/2026/inc/it196i_2026.pdf , https://www.tax.ny.gov/pdf/2026/inc/it216i_2026.pdf , https://www.tax.ny.gov/pdf/2026/inc/y203i_2026.pdf , https://www.tax.ny.gov/pit/file/tax-tables/2026.htm .
HTTP 200: https://www.tax.ny.gov/pdf/2026/inc/it2105i_2026.pdf (S8).

## 1. Which New York filing status

| Item | S | HOH | MFS | MFJ | Source |
|---|---|---|---|---|---|
| NY status, 2025 | 1 if federal single | 4 if federal head of household | 3 if federal MFS | 2 if federal MFJ | S1 Item A, S13 651(b) |
| NY status, 2026 | same rule (statute 651(b) and 607(a) unchanged; no 2026 IT-203-I) | same | same | same | S13, S19, S26 |
| Head of household definition | n/a | the federal one: "same filing status you used on your federal return"; terms have their federal meaning; no separate NY test found in IT-203-I or 601(b) | n/a | n/a | S1, S12, S19 |
| Couple filing jointly federally, both NJ residents, only one has NY income | n/a | n/a | not allowed (except whereabouts unknown or alienation cases) | must file joint IT-203; Federal column = joint federal income; only the NY-income spouse signs and files IT-203-C | S1 |
| Couple filing separately federally | n/a | n/a | separate NY returns required; each Federal column is that spouse's own federal return | n/a | S13 651(b)(1), S1 |
| Who must file (each return) | NY source income and Federal-column NYAGI over 8,000 (3,100 if a dependent), or to get withholding back | over 11,200 | over 8,000, per spouse | over 16,050 | S1, S13 651(a)(3) |
| MFS spouse with no NY source income | n/a | n/a | no IT-203 required (no NY source income), unless claiming a refund of NY withholding | n/a | S1, S13 |
| Dependents counted | own federal dependents | own | own federal dependents (joint federal but separate NY: as if separate federal returns) | both | S1 Item I, S17 616(b) |

## 2. Tax rate schedules, method choice, worksheets

### 2.1 Method choice (all statuses)

| Condition | 2025 | 2026 | Source |
|---|---|---|---|
| NYAGI (line 32) 107,650 or less and taxable income under 65,000 | tax table (one column for S and MFS, one MFJ, one HOH) | table not published; IT-2105-I says use the rates | S1 p.39, S3, S8 p.3, S26 |
| NYAGI 107,650 or less and taxable income 65,000 or more | rate schedule of the status | same | S1, S8 |
| NYAGI over 107,650 | tax computation worksheets of the status | same, 2026 worksheets published in IT-2105-I | S1 pp.41-46, S8 pp.3-7 |

### 2.2 Rate schedules (taxable income over / not over: base + rate on the excess)

Single and MFS (status 1 and 3):

| Over | Not over | 2025 | 2026 | Source |
|---|---|---|---|---|
| 0 | 8,500 | 4% | 3.90% | S1 p.40, S9 (vi)/(vii), S8 p.10 |
| 8,500 | 11,700 | 340 + 4.5% | 332 + 4.40% | same |
| 11,700 | 13,900 | 484 + 5.25% | 473 + 5.15% | same |
| 13,900 | 80,650 | 600 + 5.5% | 586 + 5.40% | same |
| 80,650 | 215,400 | 4,271 + 6% | 4,191 + 5.90% | same |
| 215,400 | 1,077,550 | 12,356 + 6.85% | 12,141 + 6.85% | same |
| 1,077,550 | 5,000,000 | 71,413 + 9.65% | 71,198 + 9.65% | same |
| 5,000,000 | 25,000,000 | 449,929 + 10.3% | 449,714 + 10.3% | same |
| 25,000,000 | | 2,509,929 + 10.9% | 2,509,714 + 10.9% | same |

Head of household (status 4):

| Over | Not over | 2025 | 2026 | Source |
|---|---|---|---|---|
| 0 | 12,800 | 4% | 3.90% | S1 p.40, S9 601(b) (vi)/(vii), S8 p.10 |
| 12,800 | 17,650 | 512 + 4.5% | 499 + 4.40% | same |
| 17,650 | 20,900 | 730 + 5.25% | 712 + 5.15% | same |
| 20,900 | 107,650 | 901 + 5.5% | 879 + 5.40% | same |
| 107,650 | 269,300 | 5,672 + 6% | 5,564 + 5.90% | same |
| 269,300 | 1,616,450 | 15,371 + 6.85% | 15,101 + 6.85% | same |
| 1,616,450 | 5,000,000 | 107,651 + 9.65% | 107,381 + 9.65% | same |
| 5,000,000 | 25,000,000 | 434,163 + 10.3% | 433,894 + 10.3% | same |
| 25,000,000 | | 2,494,163 + 10.9% | 2,493,894 + 10.9% | same |

MFJ (status 2, also 5): unchanged from file 03 sec 2; 2026 also confirmed by S8 p.10 (3.90% / 669 + 4.40% / 953 + 5.15% / 1,174 + 5.40% / 8,391 + 5.90% / 17,928 + 6.85% / 143,430 + 9.65% / 417,939 + 10.3% / 2,477,939 + 10.9%, edges 17,150 / 23,600 / 27,900 / 161,550 / 323,200 / 2,155,350 / 5,000,000 / 25,000,000).

No 2026-session law changed these: the 2026 budget act amends neither 601 nor the (d-5) worksheets (S10), and the 601 page shows its latest revision as 2025-07-11 (S12).

### 2.3 Tax computation worksheets (NYAGI over 107,650)

"First worksheet" means WS1 (MFJ), WS7 (S, MFS), WS12 (HOH): L3 = TI x flat rate; if NYAGI 157,650 or more, tax = L3; else tax = schedule(TI) + (L3 - schedule(TI)) x round4((NYAGI - 107,650) / 50,000). "RB worksheet" means: tax = schedule(TI) + RB + IB x round4(min(NYAGI - start, 50,000) / 50,000).

Single and MFS:

| Worksheet | Applies when | 2025 | 2026 | Source |
|---|---|---|---|---|
| 7 (first) | NYAGI > 107,650 and <= 25,000,000; TI <= 215,400 | flat 6%; stop at NYAGI >= 157,650; excess over 107,650 | flat 5.90%; same stop and excess | S1 p.43, S8 p.4; statute S12 (d-4)(3), (d-5)(3) |
| 8 | NYAGI > 215,400 and <= 25,000,000; TI > 215,400 and <= 1,077,550 | RB 568, IB 1,831, excess over 215,400 | RB 567, IB 2,047 | S1, S8, S12 |
| 9 | NYAGI > 1,077,550; TI > 1,077,550 and <= 5,000,000 | RB 2,399, IB 30,172, excess over 1,077,550 | RB 2,614, IB 30,172 | S1, S8, S12 |
| 10 | NYAGI > 5,000,000; TI > 5,000,000 | RB 32,571, IB 32,500, excess over 5,000,000 | RB 32,786, IB 32,500 | S1, S8, S12 |
| 11 | NYAGI > 25,000,000 | TI x 10.9% | TI x 10.9% | S1, S8 |

Head of household:

| Worksheet | Applies when | 2025 | 2026 | Source |
|---|---|---|---|---|
| 12 (first) | NYAGI > 107,650 and <= 25,000,000; TI <= 269,300 | flat 6%; stop at NYAGI >= 157,650; excess over 107,650 | flat 5.90% | S1 p.45, S8 p.6, S12 (d-4)(2), (d-5)(2) |
| 13 | NYAGI > 269,300; TI > 269,300 and <= 1,616,450 | RB 787, IB 2,289, excess over 269,300 | RB 787, IB 2,559 | S1, S8, S12 |
| 14 | NYAGI > 1,616,450; TI > 1,616,450 and <= 5,000,000 | RB 3,076, IB 45,261, excess over 1,616,450 | RB 3,346, IB 45,260 | S1, S8, S12 |
| 15 | NYAGI > 5,000,000; TI > 5,000,000 | RB 48,337, IB 32,500 | RB 48,606, IB 32,500 | S1, S8, S12 |
| 16 | NYAGI > 25,000,000 | TI x 10.9% | TI x 10.9% | S1, S8 |

MFJ (WS1 to WS6): as in file 03 sec 3, with 2026 now confirmed by S8: WS1 5.40%, WS2 RB 333 / IB 807, WS3 1,140 / 3,071, WS4 4,211 / 60,350, WS5 64,561 / 32,500, WS6 10.9%.

Consistency checks (my arithmetic from the published bases): S 2025 WS8 RB = 6% x 215,400 - 12,356 = 568.00; IB = 6.85% x 215,400 - 12,356 - 568 = 1,830.90, rounds to 1,831. S 2026 RB: 5.90% x 215,400 - 12,141 = 567.60, but the statute and form print 567 (not rounded half up; see Open questions); IB = 14,754.90 - 12,141 - 567 = 2,046.90, rounds to 2,047. HOH 2025 WS14 IB: 9.65% x 1,616,450 - 107,651 - 3,076 = 45,260.43, while statute and form print 45,261 (and RB of WS15 = 3,076 + 45,261 = 48,337 = 9.65% x 5,000,000 - 434,163, so the published numbers are self-consistent). Follow the printed numbers.

## 3. Deductions and exemptions

| Item | S | HOH | MFS | MFJ | Year | Source |
|---|---|---|---|---|---|---|
| Standard deduction | 8,000 (3,100 if item C Yes) | 11,200 | 8,000 | 16,050 | 2025 | S1 p.19 |
| Standard deduction | 8,000 (3,100 if can be claimed as a dependent) | 11,200 | 8,000 | 16,050 | 2026 | S8 p.2; statute S14 unchanged since 2018 revision |
| Proration for a nonresident | none: full deduction from Federal-column NYAGI | same | same | same | both | S2 line 34, file 03 sec 4 |
| Dependent exemption | 1,000 x dependents | same | same (own dependents) | same | 2025, 2026 | S1 p.19, S8 p.3, S17 |
| Exemption for filer or spouse | none | none | none | none | both | S8 p.3 "Exemptions are not allowed for yourself and, if married, your spouse." |
| Both spouses itemize or both standard | n/a | n/a | yes per instructions; statute: only when both spouses are "required to file returns under this article" | n/a | 2025 (2026 statute same) | S1 p.19, S4 p.1 and line 49, S15 615(b)(1) |
| Splitting jointly paid items | n/a | n/a | state income tax, property tax, mortgage interest: the amount "you alone paid"; medical from a joint account: half | n/a | 2025 | S4 Table 1 |
| SALT cap in NY itemized | none | none | none (federal MFS cap 20,000 does not apply) | none | 2025 | S4 p.2 |
| Mortgage interest debt limits | 1,000,000 / 100,000 | same | 500,000 / 50,000 | 1,000,000 / 100,000 | 2025 | S4 p.2 |
| IT-196 line 40 overall limit starts at federal AGI (IT-203 line 19) over | 340,700 | 374,800 | 204,400 | 408,850 | 2025; 2026 not published | S4 p.18 |
| Line 40 reduction | lesser of 80% of (line 1 - line 2) or 3% of (AGI - threshold) | same | same | same | 2025 | S4 p.18 |
| Line 41 worksheet 2 threshold (same as line 40) | 340,700 | 374,800 | 204,400 | 408,850 | 2025 | S4 p.19 |
| Line 46 worksheet 3 starts at NYAGI over | 100,000 | 150,000 | 100,000 | 200,000 | 2025; statute 615(f)(1) same for 2026 | S4 p.20 page image; S15 |
| Line 46 worksheet 4 (NYAGI 475,001 to 525,000) | 25% x line 45 + round4(min(NYAGI - 475,000, 50,000)/50,000) x 25% x line 45 | same | same | same | 2025; 615(f)(2) | S4, S15 |
| Line 46, NYAGI 525,001 to 1,000,000 | 50% of line 45 | same | same | same | 2025 | S4 |
| Line 47, NYAGI over 1,000,000 / over 10,000,000 | 50% / 25% of line 19 (gifts) | same | same | same | 2025; 615(g) 2026 same thresholds | S4 p.21, S15 |

Note on line 46 worksheet 3: the 2025 page applies worksheet 3 to "more than $100,000 but not more than $475,000" for every status, then compares NYAGI with the status amount on its line 2; for MFJ and HOH, NYAGI between 100,001 and the status amount gives "leave line 46 blank" (S4).

## 4. Household credit (IT-203 line 39)

| Item | S | HOH | MFS | MFJ | Source |
|---|---|---|---|---|---|
| Table | 1 | 2 | 3 | 2 | S1 p.20 page image |
| Income measure | own federal AGI (IT-203 line 19 Federal column) | own federal AGI | both spouses' federal AGI added ("total from both returns"); a spouse who files no NY return uses their federal AGI | joint federal AGI | S1 Notes 1, 4; S16 606(b)(3)(C) |
| Household size column | none (flat amounts) | dependents + 1 | dependents on both returns + 2 | dependents + 2 | S1 table headings; S16 "one less than the number of exemptions" |
| Over 7 people | n/a | add the "over 7" column per extra person | same (table 3 "over 7" column) | same | S1 Note 3 |
| No credit when federal AGI is over | 28,000 | 32,000 | 32,000 (combined) | 32,000 | S1, S16 |
| Not allowed when | item C Yes (can be claimed as a dependent) | same | same | same | S1 p.20; S16 606(b)(3)(B) |
| Cap | not more than line 38 tax (line 40 floors at 0) | same | same | same | S16 606(b)(1), S2 |
| 2026 | same statute; no amendment in Chapter 59 of 2026; no 2026 form | same | same | same | S16, S10, S26 |

Table values: S1 quotes above. Table 3 is table 2 halved and rounded ("The credit amounts have been rounded", S1 Note 5; S16 "one-half the credit otherwise allowed his or her household"): for example 105 / 2 = 52.50 printed as 53, 165 / 2 = 82.50 printed as 83, 15 / 2 = 7.50 printed as 8, 5 / 2 = 2.50 printed as 3. Use the printed table, not a formula.

## 5. IT-216 (child care) and IT-215 (earned income credit)

| Item | S | HOH | MFS | MFJ | Year | Source |
|---|---|---|---|---|---|---|
| IT-216 available to a full-year nonresident | yes | yes | only if "considered unmarried" (lived apart last 6 months, qualifying person lived in the home over half the year, paid over half the home cost; IT-216 line 1 = federal Form 2441 box A) | yes | 2025 | S6 |
| IT-216 line 7 (second earned income) | own earned income again | own earned income again | own earned income again (status 3 is not "Married filing joint return") | spouse's earned income | 2025 | S6 form and instructions |
| Line 5 caps | 3,000 / 6,000 / 7,500 / 8,500 / 9,000 by number of qualifying persons | same | same | same | 2025 | S6 |
| Line 9 income for line 10 table | own IT-203 line 19 Federal column | same | own (separate federal) | joint | 2025 | S6 |
| Line 10 and line 13 tables | one table, no status columns | same | same | same | 2025 | S6 |
| Worksheet 1 dependent care benefit maximum | 5,000 | 5,000 | 2,500 (5,000 if considered unmarried) | 5,000 | 2025 | S6 |
| IT-216 for a full-year nonresident | none | none | none | none | 2026 | S16 606(c)(1) "before January first, two thousand twenty-six"; S10 606(c-2) "a resident individual" |
| IT-215 base | 30% x federal EIC claimed (IT-215 line 1: must have claimed the federal credit) | same | same, and IT-215 line 3 asks whether the federal MFS filer meets the federal "considered unmarried" test | same | 2025 | S5 |
| IT-215 rate | 30% | 30% | 30% | 30% | 2026 | S16 606(d)(1) "thirty percent for taxable years beginning in two thousand three and thereafter" |
| IT-215 reduction | minus the smaller of Worksheet B line 5 and the household credit (line 39) | same | same (own half credit from table 3) | same | 2025 | S5; S16 606(d)(1)(ii) |
| IT-215 investment income limit | 11,950 | same | same | same | 2025 | S5 |
| Where it goes, cap | IT-203 line 43, cannot exceed line 42; nonrefundable for a full-year nonresident | same | same | same | 2025, 2026 statute | S5, S16 606(d)(3), S2 |

The 2026 IT-2105-I line 14 says nonresidents "enter any estimated child and dependent care credit, household credit, and earned income credit as if you were a New York State resident" (S8). That is estimated-tax guidance; the statute (S16, S10) gives a 2026 child care credit only to residents. See Open questions.

## 6. Income percentage, allocation and rounding

| Item | S | HOH | MFS | MFJ | Source |
|---|---|---|---|---|---|
| Formula | line 31 NY column / line 31 Federal column of this return | same | same, each spouse's own return | joint return | S1 p.21 |
| Rounding | 4 decimals, entered as a decimal | same | same | same | S1 |
| Cap | none (can exceed 1.0000) | same | same | same | S1 |
| Zero or less in either column | 0 (skip lines 32 to 44) | same | same | same | S1 p.19, p.21 |
| Credits on lines 39, 41, 43 | before the percentage | same | same | same | S2 lines 38 to 46 |
| Whole-dollar lines | every line, half up (drop under 50 cents, raise 50 cents or more) | same | same | same | S1 p.2 |

No difference in the allocation steps by status was found; the only differences are what goes into each column (own separate federal amounts for MFS, S1 p.8).

## 7. Yonkers, New York City, MCTMT

| Item | S | HOH | MFS | MFJ | Year | Source |
|---|---|---|---|---|---|---|
| Who owes the Yonkers nonresident earnings tax | a Yonkers nonresident (includes a New Jersey resident) who earns wages or does business in Yonkers and files or must file a NY return | same | same | same | 2025 | S7, S1 line 53 |
| Rate | 0.5% | same | same | same | 2025 | S7 |
| Rate | 0.50% ("has not changed") | same | same | same | 2026 | S20 |
| Unit | per person, own Y-203 | same | each spouse own Y-203, own IT-203 | each spouse own Y-203; amounts added on the joint IT-203 line 53 | 2025 | S7 |
| Exclusion (12 months) | line 3b <= 10,000: 3,000; <= 20,000: 2,000; <= 30,000: 1,000; over 30,000: 0 | same | same | per spouse | 2025 (2026 Y-203 not published; 2026 withholding method uses the same 3,000 / 2,000 / 1,000 / 0 bands) | S7, S20 |
| Base | Yonkers wages (IRC 3401(a) wages, plus 414(h) and certain NYC section 125 amounts) allocated to Yonkers days + Yonkers self-employment earnings - START-UP NY wages | same | same | same | 2025 | S7 |
| Where | IT-203 line 53 (tax), line 64 (Yonkers withholding) | same | same | same | 2025 | S1, S7 |
| Resident cap | not more than the Yonkers resident surcharge would be | same | same | same | 2025 | S7 |
| NYC tax on a NYS nonresident's wages | none since July 1, 1999 | same | same | same | both | S22, S23 |
| MCTMT on an employee's wages | none: imposed on employers and the self-employed; employer may not deduct it from wages | same | same | same | both (Pub 420 insert says its rates and computations are out of date; the prohibition text was not superseded by anything found) | S24, S25, S1 p.22 |

## 8. Other status-dependent IT-203 items in scope

| Item | Rule | Source |
|---|---|---|
| Filing requirement | Federal-column NYAGI over the filer's own standard deduction (8,000 / 11,200 / 8,000 / 16,050), with NY source income | S1 p.3, S13 |
| Tax table column | "Single or Married filing separately" shares one column; HOH and MFJ have their own | S3 |
| Capital loss limit (NY column) | 3,000; 1,500 MFS (not used: calculator has no losses) | S1 |
| Estimated tax safe harbor (not computed) | 110% rule above NYAGI 150,000 (75,000 MFS) | S8 p.8, S7 |
| IT-203-C | needed when filing jointly and only one spouse has NY source income | S1 |
| Item C (dependent of another) | standard deduction 3,100 for Single; no household credit | S1 |
| NYC household credit, NYC school tax credit, NYC EIC | residents and part-year residents of NYC only; do not apply | file 03 sec 6, S1 |

No other status-dependent amount on IT-203 lines 1 to 64 within the calculator's scope was found by reading the 2025 IT-203-I line instructions (search terms used on the full text: "filing status", "separate", "single", "head of household", "married").

## Implementation notes (order of computation, per IT-203 return)

1. **Status and returns.** Federal MFJ: one IT-203, status 2. Federal MFS: one IT-203 per spouse who has NY source income (or wants NY withholding back), status 3, each from its own separate federal return. Federal Single: status 1. Federal head of household: status 4. (Qualifying surviving spouse, status 5, uses the MFJ numbers everywhere; out of scope.)
2. **Columns.** Federal column = that return's federal amounts (S1 p.8). NY column = NY-source amounts of the person(s) on that return. Line 31 both columns; if either is 0 or less, base tax lines are skipped and line 45 = 0.
3. **Line 32** = line 31 Federal column. **Line 33**: standard by status (section 3 table) vs IT-196 line 49 by status; take the larger (S1). For MFS returns where both spouses file NY returns, both must make the same choice (S1, S4); the statute applies this only when both spouses are required to file (S15); see Open questions for the one-NY-return case.
4. **IT-196 status amounts:** line 40 worksheet threshold by status (2025: 340,700 / 374,800 / 204,400 / 408,850; uses federal AGI); line 46 worksheet 3 line 2 by status (100,000 S and MFS / 150,000 HOH / 200,000 MFJ), fraction round4; worksheet 4 and higher bands same for all statuses. Separate filers split jointly paid property tax and mortgage interest by who paid (S4 Table 1).
5. **Lines 34 to 37:** 34 = max(0, 32 - 33); 35 = 1,000 x dependents on this return; 37 = 34 - 35 (blank, i.e. 0, if negative).
6. **Line 38:**
   - If NYAGI <= 107,650 and TI < 65,000: tax table. 2025 emulation: tax at the band midpoint, rounded half up; for the Single/MFS and HOH columns use the **published schedule bases** (340, 484, 600, 4,271; 512, 730, 901, 5,672); for MFJ use unrounded running sums (S3 check). 2026: no table; same method assumed with 2026 published bases (Open questions).
   - Else if NYAGI <= 107,650: rate schedule of the status, rounded half up.
   - Else worksheets of the status (section 2.3). First worksheet: L3 = TI x flat (6% S/HOH/MFS 2025, 5.90% 2026; MFJ 5.5% / 5.40%); if NYAGI >= 157,650 then line 38 = round(L3); else L4 = schedule(TI) with cents, L5 = L3 - L4, L7 = round4((NYAGI - 107,650)/50,000), line 38 = round(L4 + L5 x L7). RB worksheets: L3 = schedule(TI), L7 = min(NYAGI - start, 50,000), L8 = round4(L7/50,000), line 38 = round(L3 + RB + IB x L8). Worksheet selection is by TI band, with the NYAGI condition also stated; NYAGI > 25,000,000: TI x 10.9%.
   - Rounding inside worksheets: only "round the result to the fourth decimal place" is printed (S1, S8); keep cents elsewhere and round line 38 once (as file 03 decided for MFJ).
7. **Line 39 household credit:** 0 if item C; table by status (1 S, 2 MFJ/HOH, 3 MFS); income = this return's line 19 Federal column (MFS: plus the other spouse's federal AGI); size = dependents + 1 (HOH), + 2 (MFJ, and MFS counting both returns' dependents). Line 40 = max(0, 38 - 39).
8. **Line 41 IT-216:** 2025 only. MFS: 0 unless considered unmarried. Line 7 = spouse's earned income only for MFJ; otherwise own earned income. Worksheet 1 cap 5,000 (2,500 MFS not considered unmarried). Line 42 = max(0, 40 - 41). 2026: 0 for every status.
9. **Line 43 IT-215:** 30% x federal EIC (federal status rules decide whether an MFS filer has one), whole dollars; minus min(household credit, Worksheet B line 5) (file 09 sec 3); floor 0; line 44 = max(0, 42 - 43).
10. **Line 45** = round4(line 31 NY / line 31 Federal), no cap. **Line 46** = round(44 x 45).
11. **Line 53 Yonkers** (if in scope): per person: wages allocated to Yonkers days (Schedule A ratio round4) + self-employment earnings - START-UP NY wages = 3b; exclusion from the 12-month row by 3b band; tax = round(max(0, 3b - exclusion) x 0.005). MFJ: add both spouses' amounts. Yonkers withholding goes to line 64.

### Worked numbers (my arithmetic from the quoted rules; cents kept, line 38 rounded half up)

| Case | 2025 | 2026 |
|---|---|---|
| S or MFS, tax table row 30,000 to 30,050 | 1,487 (published row, S3) | 1,457 (midpoint 30,025: 586 + 5.40% x 16,125 = 1,456.75; derived, table unpublished) |
| HOH, tax table row 60,000 to 60,050 | 3,053 (published row, S3) | 2,992 (879 + 5.40% x 39,125 = 2,991.75; derived) |
| S or MFS, NYAGI 100,000, TI 92,000 (schedule) | 4,271 + 6% x 11,350 = 4,952 | 4,191 + 5.90% x 11,350 = 4,860.65, 4,861 |
| HOH, NYAGI 90,000, TI 78,800 (schedule) | 901 + 5.5% x 57,900 = 4,085.50, 4,086 | 879 + 5.40% x 57,900 = 4,005.60, 4,006 |
| S or MFS, NYAGI 130,000, TI 122,000 (WS7) | L3 7,320.00; L4 6,752.00; L5 568.00; L7 0.4470; 7,005.90, 7,006 | L3 7,198.00; L4 6,630.65; L5 567.35; L7 0.4470; 6,884.26, 6,884 |
| S or MFS, NYAGI 170,000, TI 162,000 (WS7, stop rule) | 6% x 162,000 = 9,720 | 5.90% x 162,000 = 9,558 |
| S or MFS, NYAGI 250,000, TI 242,000 (WS8) | 14,178.10 + 568 + 1,831 x 0.6920 = 16,013.15, 16,013 | 13,963.10 + 567 + 2,047 x 0.6920 = 15,946.62, 15,947 |
| HOH, NYAGI 120,000, TI 108,800 (WS12) | L3 6,528.00; L4 5,741.00; L5 787.00; L7 0.2470; 5,935.39, 5,935 | L3 6,419.20; L4 5,631.85; L5 787.35; L7 0.2470; 5,826.33, 5,826 |
| HOH, NYAGI 200,000, TI 188,800 (WS12, stop rule) | 11,328 | 11,139.20, 11,139 |
| HOH, NYAGI 300,000, TI 288,800 (WS13) | 16,706.75 + 787 + 2,289 x 0.6140 = 18,899.20, 18,899 | 16,436.75 + 787 + 2,559 x 0.6140 = 18,794.98, 18,795 |
| MFS household credit, combined federal AGI 21,000, 1 dependent (size 3) | 40 (table 3) | same table (statute unchanged) |
| Yonkers, 12 months, Yonkers wages 25,000 | (25,000 - 1,000) x 0.5% = 120 | 120 if the 2026 Y-203 keeps the 2025 table |

## Open questions and unverified items

1. **2026 tax table** (TI under 65,000, NYAGI 107,650 or less) is not published (S26). The 2025 table is reproduced exactly by "published bases at the midpoint" for Single/MFS and HOH but by "unrounded running sums" for MFJ (S3). For 2026 the same per-column method is assumed, not verified. 2026 published bases with fractions behind them: S/MFS 332 (exact 331.50), 473 (472.30), 586 (585.60), 4,191 (4,190.50); HOH 499 (499.20), 712 (712.60), 879 (879.98); MFJ 669 (668.85), 953 (952.65), 1,174 (1,174.10). Whichever method the Department uses can move a 2026 table cell by $1.
2. **2026 first-worksheet constant vs statute.** The 2026 form's first worksheets compute (5.90% x TI - schedule) x fraction, which is 567.35 (S/MFS, TI 80,650 to 215,400) and 787.35 (HOH, TI 107,650 to 269,300) times the fraction, while statute (d-5) says incremental benefit 567 and 787 (S12). 2026 MFJ: 332.60 vs 333 (file 03). Follow the published worksheet (S8). At most about $0.35 before rounding.
3. **615(b)(1) vs instructions.** The statute requires both spouses to itemize only when "both of whom are required to file returns under this article" (S15); the instructions state it without that condition (S1, S4). For two New Jersey residents filing separately where only one has NY source income, the other spouse files no NY return; whether the first spouse may then itemize alone is not stated in official text found. Recommended: let that spouse choose freely, and warn.
4. **2026 IT-196 line 40 thresholds** (2025: 340,700 / 374,800 / 204,400 / 408,850) not published for 2026; their statutory derivation was not found (same gap as file 03 item 3).
5. **2026 household credit, IT-215, IT-216 forms** not published. Household credit and IT-215 rate rest on unamended statute (S16, S10). The 2026 IT-2105-I tells nonresidents to estimate the child care credit "as if you were a New York State resident" (S8), which conflicts with 606(c)(1) ending before 2026 and 606(c-2) being resident-only (S16, S10). Statute controls: 0 for a 2026 nonresident. Confirm when the 2026 IT-216-I appears.
6. **IT-215 line 3** (MFS "considered unmarried") has no line instruction text in IT-215-I (S5). Taken to mean: a federal MFS filer has a NY EIC only when the federal EIC was allowed (the NY credit is a percentage of the federal credit "allowed", S16).
7. **Household credit notes mapping.** Notes 1 to 5 on IT-203-I p.21 were read in extraction order (labels first, then paragraphs); the page image of p.21 was not read for this part. Content makes the mapping unambiguous except Note 2 ("could be 0 or a negative amount") and Note 5 ("rounded").
8. **Yonkers rate in the city law database.** The nysenate.gov text of Yonkers law 15-116 (revision 2014-09-22) shows "1/4 of 1%" (S21), while the 2025 Y-203, Y-203-I and the 2026 withholding publication use 0.5% and say the rate "has not changed" (S7, S20). The later city amendment raising the rate was not found. Recommended: 0.5% per the Tax Department, which administers the tax.
9. **Yonkers wage base.** Y-203 uses wages under IRC 3401(a) plus listed add-backs (414(h), certain NYC section 125 plans) (S7). Whether 3401(a) wages exclude 401(k) deferrals and private-employer section 125 health premiums (making the base equal to W-2 box 1 for this calculator's inputs) was not checked against an official source.
10. **2026 Y-203 exclusion table** not published; the 2026 withholding annualized method uses the same 3,000 / 2,000 / 1,000 / 0 bands (S20), which is strong but indirect evidence.
11. **MCTMT employee statement.** Pub 420's insert says its rates and computations are out of date (S24); the prohibition on deducting MCTMT from wages is quoted from that publication and was not re-found in current statute text (Tax Law 802 was not fetched).
12. **Head of household.** No New York-specific definition found; IT-203-I and 601(b) rely on the federal status (S1, S12, S19 607(a) via WebFetch excerpt only).
13. **Standard deduction derivation.** 614(f) indexes 7,500 / 15,000 / 10,500 / 7,500 / 3,000 by section 601-a for 2013 to 2017 (S14); 601-a was not fetched. The 8,000 / 16,050 / 11,200 / 8,000 / 3,100 amounts come from the 2025 IT-203-I and 2026 IT-2105-I.
14. **Statute excerpts via WebFetch** (S11, S19, S21, S25) are short excerpts returned by a fetch tool, not the full text; S12 to S17 are from the official PDFs and are complete for the parts quoted.

## New sources

| Id | Issuer | Title | Tax year | URL |
|---|---|---|---|---|
| IT2105I-26 | NY Dept. of Taxation and Finance | Instructions for Form IT-2105 (2026), estimated tax; 2026 rate schedules, standard deductions, tax computation worksheets 1 to 16 | 2026 | https://www.tax.ny.gov/pdf/2026/inc/it2105i_2026.pdf |
| NY-CH59-26 | NY Senate | Chapter 59, Laws of 2026 (S.9009-C / A.10009-C), revenue budget bill; Part A child care credit, Part C charitable deduction | 2026 | https://legislation.nysenate.gov/pdf/bills/2025/A10009C |
| NY-S9009C-STATUS | NY Senate | Bill status page, S.9009-C (signed May 28, 2026, chapter 59) | 2026 | https://www.nysenate.gov/legislation/bills/2025/S9009/amendment/C |
| NYTL601-PDF | NY Senate | NY Tax Law section 601, official PDF (rates, (d-4), (d-5)) | current text | https://legislation.nysenate.gov/pdf/laws/TAX601/ |
| NYTL614-PDF | NY Senate | NY Tax Law section 614, official PDF (standard deduction) | current text | https://legislation.nysenate.gov/pdf/laws/TAX614/ |
| NYTL616-PDF | NY Senate | NY Tax Law section 616, official PDF (dependent exemption) | current text | https://legislation.nysenate.gov/pdf/laws/TAX616/ |
| NYTL651 | NY Senate | NY Tax Law section 651, official PDF (who files; husband and wife returns) | current text | https://legislation.nysenate.gov/pdf/laws/TAX651/ |
| NYTL607 | NY Senate | NY Tax Law section 607 (terms have federal meaning) | current text | https://www.nysenate.gov/legislation/laws/TAX/607 |
| YONK15-116 | NY Senate (Yonkers city law database) | Yonkers law section 15-116, imposition of nonresident earnings tax; exclusion | current text | https://www.nysenate.gov/legislation/laws/YTS/15-116 |
| PUB420 | NY Dept. of Taxation and Finance | Publication 420, Guide to the MCTMT (with 2023 insert) | current | https://www.tax.ny.gov/pdf/publications/mctmt/pub420.pdf |

Already listed in `docs/sources.md` and used here: IT-203-I, IT-203, NYTT25, IT-196-I, IT215-25 / IT215I-25, IT-216 / IT-216-I, Y203-25, Y203I-25, NY-CH59-25, NYTL606 / 612 / 615 (official PDF path), NYS50TY, TSB-M-99(4)I, TSB-M-99(6.2)I, MCTMT.
