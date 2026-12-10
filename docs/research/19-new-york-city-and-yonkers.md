# 19. New York City and Yonkers: resident city tax, city credits, Yonkers surcharge, Yonkers nonresident earnings tax

Researched 2026-12-10. Every quote below was fetched in this session from the URL given next to it, unless a row says
"not found". Scope: full-year residents of New York City or of Yonkers filing the New York State resident return IT-201,
tax years 2025 and 2026, filing statuses Single, Married filing jointly (MFJ), Married filing separately (MFS) and Head of
household (HOH); plus the Yonkers nonresident earnings tax for anyone who works in Yonkers. The New York State part of
IT-201 (state rates, state credits, resident credit arithmetic) is covered by another research file and is only used
here where a city line takes a state line as input.

## Answer

- **New York City taxable income equals New York State taxable income** for a full-year city resident (IT-201 line 47 =
  line 38), unless the filer gave to the New York Charitable Gifts Trust Fund and itemized it (out of scope) [S1].
- **New York City rates** (2025, published): 3.078%, 3.762%, 3.819%, 3.876% in four brackets whose thresholds depend on
  filing status (Single and MFS share one schedule; MFJ; HOH). **No recapture and no flat-rate rule**: the city schedule is
  a plain bracket schedule at every income [S1]. Below $65,000 of city taxable income the NYC Tax Table must be used; it
  is reproduced exactly (1,302 rows x 3 columns, 0 mismatches) by "tax on the midpoint of the $50 band using the published
  whole-dollar schedule bases, rounded half up" [S2]. **2026**: no 2026 form, instructions or table is published (all
  2026 URLs returned HTTP 404 on 2026-12-10). The rates are fixed by statute with no end date (Tax Law 1304(a) base table
  times the 14% additional tax that Tax Law 1304-B authorizes through tax years beginning before 2030), so 2026 = 2025
  [S10, S11]. The city's own local law (Administrative Code 11-1701 and 11-1704.1) could not be fetched (Cloudflare 403).
- **City credits in scope** (2025 amounts; 2026 by statute where stated):
  - NYC household credit (nonrefundable, IT-201 line 48): Single up to $15 (FAGI $12,500 or less); MFJ / HOH $30 down to
    $10 per person (FAGI $22,500 or less); MFS half amounts on combined FAGI [S1, S12].
  - NYC school tax credit, fixed amount (refundable, line 69): $63 (Single, MFS, HOH), $125 (MFJ), only if "income"
    (FAGI minus IRA distributions) is $250,000 or less and the filer cannot be claimed as a dependent [S1].
  - NYC school tax credit, rate reduction amount (refundable, line 69a): 0.171% up to the first threshold, then a base
    plus 0.228%; only if NYC taxable income is $500,000 or less [S1, S6].
  - NYC earned income credit (refundable, line 70): 30% / 25% / 20% / 15% / 10% of the **federal** earned income credit
    by New York AGI band, with $2,500 phase-down ramps between bands (in force for tax years after 2021) [S3, S12].
  - NYC child and dependent care credit (refundable for full-year residents, inside line 64): up to 75% of the state
    credit attributable to children **under 4**, only if FAGI is $30,000 or less [S4, S6]. For 2026 the base becomes the
    new state credit under Tax Law 606(c-2) [S9].
  - **NEW: NYC income tax elimination credit** (IT-270, line 70a), tax years beginning on or after 2025-01-01: wipes out
    the city tax left after other city credits for filers who claim at least one dependent, have FAGI at or below a
    threshold by status and number of dependents (phase-out over the next $5,000), investment income $10,000 or less, and
    no pass-through entity tax credit [S5, S7, S8]. The 2026 thresholds are CPI-indexed by the Commissioner and are not
    published (derived values below, unverified).
- **The New York resident credit for tax paid to another state (New Jersey) does not reduce New York City tax.** Tax Law
  620 allows it "against the tax otherwise due under this article" (Article 22, the state tax); the Department says it is
  "a nonrefundable resident credit against your New York State tax"; it sits on IT-201 line 41, inside the state tax
  block; and Tax Law 1310 (city credits) has no such credit [S13, S14, S15, S12]. It **does** indirectly reduce the Yonkers
  resident surcharge, because the surcharge is 16.75% of IT-201 line 46, which is after line 41 [S1].
- **MCTMT is not owed by employees on wages**: it is "imposed on employers and individuals" (self-employed), and "An
  employer cannot deduct from the wages or compensation of an employee any amount" of it [S16, S17, S18]. No separate New
  York City payroll tax on employees was found (see section A4 for what was checked).
- **Yonkers resident surcharge**: 16.75% of "net state tax", computed on the IT-201 Yonkers worksheet as line 46 minus
  refundable state credits (and the NYC school credits line, which is zero for a Yonkers resident) minus the STAR
  reconciliation amount [S1, S19]. 2026: statute authorizes the surcharge through tax years beginning before 2028 at up
  to 19.25%; the 16.75% rate is confirmed for 2026 only by the 2026 Yonkers withholding tables [S20, S21].
- **Yonkers nonresident earnings tax**: 0.5% of Yonkers-earned wages (plus self-employment earnings) after an exclusion
  of $3,000 / $2,000 / $1,000 when Yonkers earnings are up to $10,000 / $20,000 / $30,000, none above $30,000; one Y-203
  per spouse; lands on IT-201 line 56 or IT-203 line 53 [S22, S23, S24]. Applies to every non-Yonkers-resident who earns
  wages there: other New York residents including New York City residents (who then owe both the NYC resident tax and the
  Yonkers earnings tax, with no credit between them), and New Jersey residents. **Capped** at what the person would owe as
  a Yonkers resident [S23].
- **New Jersey gives its residents credit for the Yonkers earnings tax**: a "jurisdiction" for Schedule NJ-COJ includes "a
  political subdivision (e.g., county or municipality) of any state other than New Jersey"; when New York State and Yonkers
  tax the same wages, the two taxes are added in box 9a of one Schedule NJ-COJ; when they tax different amounts, two
  schedules are needed [S25, S26].
- **Withholding labels**: NYC and Yonkers withholding come from W-2 boxes 18 to 20 (locality name "NYC" or "Yonkers") and go
  to IT-201 lines 73 and 74 (IT-203 lines 63 and 64) [S27].

## Sources and verbatim quotes

Fetch method: PDFs downloaded with curl (generic user agent) and converted to text with macOS PDFKit; HTML pages with
curl. **nysenate.gov statute pages are behind a Cloudflare challenge** that blocks direct download (HTTP 403); they were read
through the WebFetch tool, which only returns excerpts of up to 125 characters, so statute quotes below are excerpts as
returned by that tool, not full sections. NYC Administrative Code (codelibrary.amlegal.com) returned 403 to both methods;
public.leginfo.state.ny.us did not connect.

### S1. IT-201-I (2025), Instructions for Form IT-201

https://www.tax.ny.gov/pdf/2025/inc/it201i_2025.pdf (41 pages; identical bytes at https://www.tax.ny.gov/pdf/current_forms/it/it201i.pdf)

Line 47:
> "Line 47: New York City taxable income (NYC full-year residents only; part-year residents, see line 50)"
> "Did you contribute to the New York Charitable Gifts Trust Fund in one or more of the following accounts: • Health
> Charitable Account; or • Elementary and Secondary Education Account; and did you claim an itemized deduction for that
> contribution on Form IT-196?"
> "• If No, enter the line 38 amount on line 47. • If Yes, complete the Line 47 worksheet below."
> Line 47 worksheet: "1 New York adjusted gross income (Form IT-201, line 33) ... 2 Amount of contributions to Charitable
> Gifts Trust Fund accounts ... 3 New York City adjusted gross income, add lines 1 and 2 ... 4 Enter your itemized deduction
> amount (Form IT-201, line 34) ... 5 Subtract line 4 from line 3 ... 6 Dependent exemptions (Form IT-201, line 36) ...
> 7 New York City taxable income. Subtract line 6 from line 5. Enter here and on Form IT-201, line 47"

Line 47a:
> "Is line 47 (your New York City taxable income) less than $65,000? • If Yes, find your New York City resident tax using
> the 2025 New York City Tax Table. Enter the tax on line 47a. • If No, find your New York City resident tax using the New
> York City tax rate schedule below. Enter the tax on line 47a."
> "Joint returns If you are married and filing a joint New York State return and only one of you was a resident of New
> York City for all of 2025, do not enter an amount here. See the instructions for line 51."

Page 40, "How to calculate your 2025 New York City tax":
> "NYC taxable income is less than $65,000 (line 47) NYC tax table"
> "NYC taxable income is $65,000 or more (line 47) NYC tax rate schedule"

New York City tax rate schedule (page 40), verbatim rows:
> "Married filing jointly and qualifying surviving spouse – filing status  and  If line 47 is: over but not over The
> tax is: $ 0 $ 21,600 3.078% of line 47 / 21,600 45,000 $ 665 plus 3.762% of the excess over $ 21,600 / 45,000 90,000.
> 1,545 plus 3.819% [of the excess over] 45,000 / 90,000 ... 3,264 plus 3.876% [of the excess over] 90,000"
> "Single and married filing separately – filing status  and  ... $ 0 $ 12,000 3.078% of line 47 / 12,000 25,000 $ 369
> plus 3.762% of the excess over $ 12,000 / 25,000 50,000. 858 plus 3.819% [of the excess over] 25,000 / 50,000 ... 1,813
> plus 3.876% [of the excess over] 50,000"
> "Head of household – filing status  ... $ 0 $ 14,400 3.078% of line 47 / 14,400 30,000 $ 443 plus 3.762% of the excess
> over $ 14,400 / 30,000 60,000. 1,030 plus 3.819% [of the excess over] 30,000 / 60,000 ... 2,176 plus 3.876% [of the excess
> over] 60,000"

(The "of the excess over" words for rows 3 and 4 are printed as ditto marks '' '' in the PDF, with the amounts 45,000 /
90,000, 25,000 / 50,000, 30,000 / 60,000 in the last column. Bracket text in [ ] restores the ditto marks.)

By contrast, the state tax has the recapture worksheets (page 39: "Tax computation worksheet 16 If your New York adjusted
gross income (line 33) is more than $25,000,000 ... Multiply line 1 by 10.9%"). The city section has no worksheet, no
NYAGI condition and no flat rate.

Line 48, NYC household credit:
> "If you marked the Yes box at item C on the front of Form IT-201, you do not qualify for this credit and should go to
> line 49. If you marked No, use the appropriate table (4, 5, or 6) and accompanying notes to determine the amount to
> enter on line 48."
> "• Filing status  only (Single): Use New York City household credit table 4. • Filing status , , and : Use New
> York City household credit table 5. • Filing status  only (Married filing separate return): Use New York City
> household credit table 6."

(The status numbers are printed as boxed digits that do not survive text extraction. From the table headings: table 4 is
"Filing status  only (Single)", table 6 is "Filing status  only (Married filing separate return)", so table 5 covers
MFJ, HOH and qualifying surviving spouse; tax.ny.gov's NYC credits page S6 confirms "Married filing jointly / Head of
household with qualifying person / Qualifying surviving spouse".)

Table 4 (Single):
> "If your federal adjusted gross income (see Note 1) is: Over but not over enter on Form IT-201, line 48: $ (see Note 2)
> ... $ 10,000 ... $ 15 / 10,000 ... 12,500 ... 10 / 12,500 ... No credit is allowed; do not make an entry on Form IT-201,
> line 48."

Table 5 (MFJ, HOH, qualifying surviving spouse):
> "And the number of dependents listed on Form IT-201, item H, plus one for you (and one for your spouse if Married filing
> joint return) is: 1 2 3 4 5 6 7 over 7 (see Note 3)"
> "$ (see Note 2) ... $15,000 $30 60 90 120 150 180 210 30"
> "15,000 ... 17,500* 25 50 75 100 125 150 175 25"
> "17,500 ... 20,000* 15 30 45 60 75 90 105 15"
> "20,000 ... 22,500* 10 20 30 40 50 60 70 10"
> "22,500 ... No credit is allowed; do not make an entry on Form IT-201, line 48."

Table 6 (MFS):
> "If your federal adjusted gross income (see Note 4) total from both returns is: ... And the number of dependents (from
> both returns) listed on Form IT-201, item H (Form IT-203, item I) plus one for you and one for your spouse is:"
> "$ (see Note 2) ... $15,000 $15 30 45 60 75 90 105 15"
> "15,000 ... 17,500* 13 25 38 50 63 75 88 13"
> "17,500 ... 20,000* 8 15 23 30 38 45 53 8"
> "20,000 ... 22,500* 5 10 15 20 25 30 35 5"
> "22,500 ... No credit is allowed; do not make an entry on Form IT-201, line 48."

Notes (printed as five notes in order):
> Note 1: "For most taxpayers, federal adjusted gross income is the amount from Form IT-201, line 19. However, if on Form
> IT-201 you entered special condition code A6 (for Build America Bond interest), your federal adjusted gross income is the
> line 19 amount minus any Build America Bond interest that was included in the line 19 amount."
> Note 2: "This amount could be 0 or a negative amount."
> Note 3: "For each individual over 7, add the amount in this column to the column 7 amount."
> Note 4: "For most taxpayers, federal adjusted gross income is the amount from Form IT-201, line 19 (or Form IT-203, line
> 19, Federal amount column). ... If your spouse was not required to file a New York State return, use your spouse's
> federal adjusted gross income as reported on their federal return (minus any Build America Bond interest included in
> that amount)."
> Note 5: "The credit amounts have been rounded."

Item C (front of the form):
> "If you can be claimed as a dependent on another taxpayer's federal return, you must mark an X in the Yes box. You must
> mark the Yes box even if the other taxpayer did not claim you as a dependent."

Line 50 and line 51 (part-year and split households, out of scope):
> "Line 50: Part-year New York City resident tax If you were a New York City resident for only part of 2025, complete Form
> IT-360.1, Change of City Resident Status. Enter the tax amount on line 50 and submit Form IT-360.1 with your return."
> "If one spouse was a resident of New York City and the other a nonresident for all of 2025, calculate on a separate sheet
> the New York City resident tax on the New York State taxable income of the city resident as if you had filed separate
> federal returns reduced by the New York City household credit (if applicable). Transfer the amount from your separate
> sheet to line 51."

Line 53:
> "Can you claim the New York City unincorporated business tax (UBT) credit, the New York City accumulation distribution
> credit, or the part-year resident nonrefundable New York City child and dependent care credit? ... If No, go to line 54."

Lines 54a to 54e (MCTMT, self-employed only):
> "The metropolitan commuter transportation mobility tax (MCTMT) is imposed on self-employed individuals with net earnings
> from self-employment allocated to Metropolitan Commuter Transportation District (MCTD)."

Line 55, Yonkers resident income tax surcharge:
> "If you were a resident of Yonkers, did you enter an amount that is more than 0 on line 46? • If No, go to line 56. • If
> Yes, complete the Yonkers worksheet below and enter the amount from line o on line 55."
> "Yonkers worksheet a Amount from line 46 ... b Amount from Form IT-213, Claim for Empire State Child Credit, line 9 ...
> c Amount from Form IT-214, Claim for Real Property Tax Credit, line 20 ... d Amount from Form IT-216, Claim for Child and
> Dependent Care Credit, line 14 (New York filing status  taxpayers, see instructions for Form IT-216) ... e Amount from
> Form IT-215, Claim for Earned Income Credit, line 16 (New York filing status  taxpayers transfer the amount from Form
> IT-215, line 17) ... f Amount from Form IT-209, Claim for Noncustodial Parent New York State Earned Income Credit, line
> 32 or, if an amount is entered on line 42, the larger of line 32 or line 42 ... g If you elected to claim the college
> tuition credit, the amount from Form IT-272, Claim for College Tuition Credit or Itemized Deduction, line 5 or 7,
> whichever applies ... h Total from lines 69 and 69a from Form IT-201. ... i Amount from Form IT-201-ATT, Other Tax
> Credits and Taxes, line 13 ... j Add lines b through i ... k STAR reconciliation amount (Form IT-119, line 3) ... l
> Subtract line k from line j ... m Subtract line l from line a ... n Yonkers resident tax rate (16.75%) ... o Multiply
> line m by line n. Enter this amount on Form IT-201, line 55 ... 0.1675"
> "If you are filing jointly (filing status ) and only one spouse was a Yonkers resident and the other spouse was a
> Yonkers nonresident for all of 2025: 1. Enter special condition code Y1 on Form IT-201, Item G. 2. Calculate on a
> separate sheet the Yonkers resident income tax surcharge on the New York State tax of the Yonkers resident as if you had
> filed separate federal returns."

Line 56:
> "Line 56: Yonkers nonresident earnings tax If you were not a resident of Yonkers, did you earn wages there? • If No, go
> to line 57. • If Yes, complete Form Y-203, Yonkers Nonresident Earnings Tax Return. Enter the amount of tax on line 56
> and submit Form Y-203 with your return."

Line 57:
> "If you were a resident of Yonkers for only part of 2025, complete Form IT-360.1, Change of City Resident Status. Enter
> the tax amount on line 57 and submit Form IT-360.1 with your return."

Line 64 (NYC part):
> "If you are a New York City resident and your federal adjusted gross income* is $30,000 or less, and you have a
> qualifying child under four years of age as of December 31, 2025, review the instructions for Form IT-216 to see if you
> qualify to claim the New York City child and dependent care credit."

Line 69, NYC school tax credit (fixed amount):
> "If you are a New York City resident or part-year resident and marked the Yes box at item C on the front of Form IT-201
> indicating that you can be claimed as a dependent on another taxpayer's federal return, or your income (see below) is
> more than $250,000, you do not qualify for this credit. Go to line 69a."
> "Table 1 - Full-year New York City residents: ... – Single, filing status , or – Married filing separate return,
> filing status , or – Head of household, filing status  $250,000 or less $ 63 / – Married filing joint return, filing
> status  – Qualifying surviving spouse, filing status  $250,000 or less $125 / *The statutory credit amounts have been
> rounded."
> "Income, for purposes of determining your New York City school tax credit, means your federal adjusted gross income from
> Form IT-201, line 19, minus distributions from an individual retirement account and an individual retirement annuity,
> from Form IT-201, line 9, if they were included in your federal adjusted gross income."

Line 69a, NYC school tax credit (rate reduction amount):
> "If you are a New York City resident or part-year resident and you marked Yes at item C on the front of Form IT-201
> indicating that you can be claimed as a dependent on another taxpayer's federal return, or your income (see below) is
> more than $500,000, you do not qualify to claim this credit. Go to line 70."
> "If you are a New York City resident or part-year resident and marked No at item C on the front of Form IT-201, use your
> New York City taxable income (see below) to calculate your credit."
> "All others: • If you were a city resident for all of 2025, use the amount from Form IT-201, line 47."
> "Calculation of NYC school tax credit (rate reduction amount) for married filing jointly  and qualifying surviving
> spouse  If city taxable income is: over but not over The credit is: $ 0 $ 21,600 0.171% of taxable income / 21,600
> 500,000 $ 37 plus 0.228% of the excess over $21,600"
> "... for single  and married filing separately  ... $ 0 $ 12,000 0.171% of taxable income / 12,000 500,000 $ 21 plus
> 0.228% of the excess over $12,000"
> "... for head of household  ... $ 0 $ 14,400 0.171% of taxable income / 14,400 500,000 $ 25 plus 0.228% of the excess
> over $14,400"

Line 70, NYC earned income credit:
> "Did you claim the federal earned income credit for 2025 on your federal return, or could you have claimed it based on
> your federal adjusted gross income? • If No, you do not qualify to claim this credit. Go to line 71. • If Yes, review the
> instructions for Form IT-215 ... If you qualify, complete either Form IT-215 or Form IT-209, and transfer the amount from
> either Form IT-215 or Form IT-209 to Form IT-201, line 70."

Line 70a:
> "Line 70a: New York City income tax elimination credit Review the instructions for Form IT-270, New York City Income Tax
> Elimination Credit, to see if you qualify for this credit. If you qualify, complete Form IT-270 and transfer the credit
> amount from Form IT-270 to Form IT-201, line 70a."

Lines 72 to 74:
> "Enter on the appropriate line your total New York State, New York City, and Yonkers tax withheld from any of the
> following: • Form IT-2, Summary of W-2 Statements ..."

Rounding (page 2):
> "When you enter amounts on your return, enter whole dollar amounts only. This includes amounts on any credit forms,
> schedules, or other forms you submit with your New York State return." "Drop amounts that are less than 50 cents. ...
> Increase amounts that are 50 cents or more to the next dollar. For example, $2.50 becomes $3."

Credit forms reminder (page 2):
> "To claim a tax credit (with the exception of the household credit and New York City school tax credit), you must
> complete and submit the appropriate credit form."

Line 41 (state block):
> "Line 41: Resident credit Did you have income from sources outside New York State and pay income tax to another state, a
> local government of another state, the District of Columbia, or to a province of Canada? ... If Yes, complete Form
> IT-112-R, New York State Resident Credit ..."

Residence definitions for Yonkers (page 5): "If you meet the definition of a Yonkers resident or part-year resident, see
line 55: Yonkers resident income tax surcharge or line 57 ... to the Yonkers nonresident earnings tax. See line 56".

### S1b. Form IT-201 (2025)

https://www.tax.ny.gov/pdf/2025/inc/it201_2025_fill_in.pdf (form id 201001250094; the current-forms path
https://www.tax.ny.gov/pdf/current_forms/it/it201_fill_in.pdf serves the same 2025 form: "For the full year January 1,
2025, through December 31, 2025")

> "47 NYC taxable income ... 47a NYC resident tax on line 47 amount ... 48 NYC household credit ... 49 Subtract line 48 from
> line 47a (if line 48 is more than line 47a, enter 0) ... 50 Part-year NYC resident tax (Form IT-360.1) ... 51 Other NYC
> taxes (Form IT-201-ATT, line 34) ... 52 Add lines 49, 50, and 51 ... 53 NYC nonrefundable credits (Form IT-201-ATT, line
> 10) ... 54 Subtract line 53 from line 52 (if line 53 is more than line 52, enter 0)"
> "54e Total MCTMT (add lines 54c and 54d) ... 55 Yonkers resident income tax surcharge ... 56 Yonkers nonresident earnings
> tax (Form Y-203) ... 57 Part-year Yonkers resident income tax surcharge (Form IT-360.1) 58 Total New York City and Yonkers
> taxes / surcharges and MCTMT (add lines 54 and 54e through 57)"
> "61 Total New York State, New York City, Yonkers, and sales or use taxes, MCTMT, and voluntary contributions (add lines
> 46, 58, 59, and 60)"
> "64 NYS/NYC child and dependent care credit ... 69 NYC school tax credit (fixed amount) (also complete F on page 1) 69a
> NYC school tax credit (rate reduction amount) ... 70 NYC earned income credit ... 70a NYC income tax elimination credit
> ... 72 Total New York State tax withheld ... 73 Total New York City tax withheld ... 74 Total Yonkers tax withheld ... 76
> Total payments (add lines 63 through 75)"
> "40 NYS household credit ... 41 Resident credit ... 42 Other NYS nonrefundable credits (Form IT-201-ATT, line 7) ... 43 Add
> lines 40, 41, and 42 ... 44 Subtract line 43 from line 39 (if line 43 is more than line 39, enter 0) ... 45 Net other NYS
> taxes (Form IT-201-ATT, line 30) ... 46 Total New York State taxes (add lines 44 and 45)"

### S2. 2025 New York City Tax Table (IT-201 filers), HTML edition

https://www.tax.ny.gov/pit/file/tax-tables/it201i-2025.htm (page "Updated: November 18, 2025"); index page
https://www.tax.ny.gov/pit/file/tax-tables/2025.htm

> "New York City Tax Table Example: A married couple are filing a joint return on Form IT-201. Their taxable income on
> line 47 is $38,275. First, they find the 38,250 - 38,300 income line. Next, they find the column for Married filing
> jointly and read down the column. The amount shown where the income line and filing status column meet is $1,292. This is
> the tax amount they must write on Form IT-201, line 47a."
> Column heads: "If your taxable income is: | And you are: | At least | But less than | Single or Married filing separately |
> Married filing jointly* | Head of a household | Your New York City tax is:" and "*This column must also be used by a
> qualifying surviving spouse"
> First rows: "0 | 18 | 0 | 0 | 0 | 18 | 25 | 1 | 1 | 1 | 25 | 50 | 1 | 1 | 1 | 50 | 100 | 2 | 2 | 2 | 100 | 150 | 4 | 4 | 4"
> Last row: "64,950 | 65,000 | 2,393 | 2,308 | 2,369 | 65,000 or more: | $65,000 or more - compute your New York City tax using
> New York City tax rate schedule."

From the index page:
> "Your NYC taxable income is less than $65,000 (line 47) | NYC tax table | Your NYC taxable income is $65,000 or more (line
> 47) | NYC tax rate schedule | You are a part-year NYC resident | Form IT-360.1 and its instructions"
> "Yonkers full year resident | See Form IT-201 instructions for line 55 | Yonkers nonresident and had earnings in Yonkers |
> Use Form Y-203 and its instructions | Yonkers part-year resident | Use Form IT-360.1 and its instructions"

**Table reproduction check (this session):** all 1,302 rows of the NYC table were parsed and compared with
`round_half_up( base + rate x (midpoint - bracket_floor) )` using the published whole-dollar bases from S1 (369, 858,
1,813 / 665, 1,545, 3,264 / 443, 1,030, 2,176). Result: **0 mismatches** in all three columns. Using unrounded cumulative
bracket sums instead (for example 369.36 instead of 369) gives 353 / 132 / 152 mismatches (Single / MFJ / HOH), so the
table is built from the published rounded bases. Spot checks: Single row 12,200-12,250 = 377 (369 + 0.03762 x 225 =
377.46); Single row 64,950-65,000 = 2,393 (1,813 + 0.03876 x 14,975 = 2,393.43); MFJ example 38,275 = 1,292.

### S3. IT-215 (2025) and IT-215-I (2025), Claim for Earned Income Credit (New York State and New York City)

Form: https://www.tax.ny.gov/pdf/2025/inc/it215_2025_fill_in.pdf ; instructions:
https://www.tax.ny.gov/pdf/2025/inc/it215i_2025.pdf

Form:
> "1 Did you claim the federal earned income credit? If No, stop; you do not qualify for these credits. ... 2 Is your
> investment income (see instructions) greater than $11,950? If Yes, stop; you do not qualify for these credits."
> "10 Amount of federal EIC claimed (from federal Form 1040, line 27a)"
> "New York City earned income credit (full-year and part-year New York City residents) 27 Enter the amount from Worksheet
> C, here and on Form IT-201, line 70, or Form IT-203-ATT, line 11."

Instructions:
> "If you were a full-year or part-year resident of New York City, you also qualify for the New York City EIC. You may
> qualify for the New York City EIC even if you do not qualify for the New York State EIC."
> "NYC EIC rate worksheet 1. Enter the amount from Form IT-201, line 33 or Form IT-203, line 32, New York adjusted gross
> income ... 2. Enter the appropriate dollar amount from the NYC EIC rate table below for your NYAGI (if applicable) ... 3.
> Subtract line 2 from line 1 ... 4. Multiply line 3 by .00002 (round the result to four decimal places) ... 5. Enter the
> decimal from the NYC EIC rate table (if applicable) ... 6. Subtract line 4 from line 5 or enter the decimal from the NYC
> EIC rate table. Also enter on Worksheet C, line 2 ... Note: Lines 2-5 may be blank for certain income ranges."
> "Worksheet C New York City earned income credit 1 Enter the amount from Form IT-215, line 10 ... 2 Enter the decimal
> from line 6 of the NYC EIC rate Worksheet ... 3 Allowable NYC EIC (multiply line 1 by line 2)"
> "4 If your New York City filing status is Married filing separate return, the NYC EIC credit on line 3 above can be
> divided between spouses in any manner you wish."
> "NYC EIC rate table If your NYAGI is (IT-201 filers line 33/IT-203 filers line 32) Line 2 amount Line 5 amount Line 6
> amount Equal to or over But under"
> "$5,000 Skip lines 2-5 .30" [under $5,000]
> "$5,000 $7,500 $4,999 .30"
> "$7,500 $15,000 Skip lines 2-5 .25"
> "$15,000 $17,500 $14,999 .25"
> "$17,500 $20,000 Skip lines 2-5 .20"
> "$20,000 $22,500 $19,999 .20"
> "$22,500 $40,000 Skip lines 2-5 .15"
> "$40,000 $42,500 $39,999 .15"
> "$42,500 Skip lines 2-5 .10"

### S4. IT-216 (2025) and IT-216-I (2025), Claim for Child and Dependent Care Credit

Form: https://www.tax.ny.gov/pdf/2025/inc/it216_2025_fill_in.pdf ; instructions:
https://www.tax.ny.gov/pdf/2025/inc/it216i_2025.pdf

> "The New York City child and dependent care credit can be as much as 75% of the New York State child and dependent care
> credit, depending on the amount of your federal adjusted gross income (FAGI)."
> "To qualify for the New York City child and dependent care credit you must: – qualify to claim the New York State child
> and dependent care credit; – have paid qualified expenses for a qualifying person who was under age four on December 31;
> – have FAGI of $30,000 or less (see Note below); and – have been a full-year or part-year resident of New York City."
> "Married persons not required to file a federal return – If you and your spouse are not required to file a federal
> income tax return, the New York City child and dependent care credit is allowed only if you file a joint New York State
> income tax return."
> "Worksheet 2 – New York City child and dependent care credit ... Caution: If your FAGI is over $30,000 ... or you have no
> children under 4 years old, stop ... 1 Amount from line 14 on Form IT-216 ... 2 Amount from line 23 on Form IT-216 ... 3
> Amount from line 3a on Form IT-216 ... 4 Divide line 2 by line 3 (round the result to the fourth decimal place). This
> amount cannot exceed 100% (1.0000). ... 5 Multiply line 1 by line 4. ... 6 Enter decimal amount as shown in the New York
> City child and dependent care credit limitation table on the bottom of page 7 ... 7 Multiply line 5 by line 6. ...
> Full-year New York City residents: Enter the line 7 amount on Form IT-216, line 24."
> Form: "23 Enter the portion of the total expenses from line 3a that was paid for children under 4 years old ... 24
> Refundable New York City child and dependent care credit (from Worksheet 2, line 7 or line 13) ... 25 Add lines 14 and
> 24; also enter this amount on Form IT-201, line 64."
> Limitation table (page 7): "$ - 25,000** 0.750 / 25,000 - 25,200 0.735 / 25,200 - 25,400 0.705 / 25,400 - 25,600 0.675 /
> 25,600 - 25,800 0.645 / 25,800 - 26,000 0.615 / 26,000 - 26,200 0.585 / 26,200 - 26,400 0.555 / 26,400 - 26,600 0.525 /
> 26,600 - 26,800 0.495 / 26,800 - 27,000 0.465 / 27,000 - 27,200 0.435 / 27,200 - 27,400 0.405 / 27,400 - 27,600 0.375 /
> 27,600 - 27,800 0.345 / 27,800 - 28,000 0.315 / 28,000 - 28,200 0.285 / 28,200 - 28,400 0.255 / 28,400 - 28,600 0.225 /
> 28,600 - 28,800 0.195 / 28,800 - 29,000 0.165 / 29,000 - 29,200 0.135 / 29,200 - 29,400 0.105 / 29,400 - 29,600 0.075 /
> 29,600 - 29,800 0.045 / 29,800 - 30,000 0.015 / 30,000 No Limit 0.000"
> "** This may be any amount up to $25,000, including zero or a negative amount."

(Rows are "Over / But not over / Enter on Worksheet 2, line 6". The PDF lays the 26 rows out in four column blocks; the
row order above was reassembled from the extracted text, every value read from it.)

### S5. IT-270 and IT-270-I (tax year 2025), New York City Income Tax Elimination Credit

Form: https://www.tax.ny.gov/pdf/current_forms/it/it270_fill_in.pdf (form id 270001250094, a 2025 form) ;
instructions: https://www.tax.ny.gov/pdf/current_forms/it/it270i.pdf (same file at
https://www.tax.ny.gov/pdf/2025/inc/it270i_2025.pdf)

Form:
> "Tax Law – Section 1310(h)"
> "A Are you claiming at least one dependent on Form IT-201, item H or Form IT-203, item I? ... If No, stop; you do not
> qualify for this credit."
> "B Is the amount on your Form IT-201, line 54 or Form IT-203, line 52(a) zero? ... If Yes, stop"
> "C Does your federal adjusted gross income (Form IT-201, line 19 ...) exceed your applicable income threshold by more
> than $5,000? ... If Yes, stop"
> "D Is your investment income greater than $10,000? ... If Yes, stop"
> "E Are you claiming New York City or New York State pass-through entity tax credit (NYC or NYS PTET)? ... If Yes, stop"
> "1 Federal adjusted gross income ... 2 Enter your applicable income threshold amount based on your filing status and
> number of dependents (see instructions) ... 3 Is the amount on line 1 less than or equal to line 2? If yes, enter 0 If
> no, subtract line 2 from line 1 and enter the result If the result is more than $5,000, stop; you do not qualify for this
> credit. 4 Subtract line 3 from $5,000 and enter the result ... 5 Divide line 4 by 5,000 and enter the percentage (as a
> decimal rounded to the fourth decimal place) ... 6 Enter the amount from Form IT-201, line 54 or Form IT-203, line 52(a)
> ... 7 Refundable NYC child and dependent care credit (from Form IT-216, line 24 or 28) ... 8 NYC earned income credit
> (from Form IT-215, line 27 or Form IT-209, line 45) ... 9 Add lines 7 and 8 ... 10 Subtract line 9 from line 6 (see
> instructions) ... 11 NYC Income Tax Elimination credit (multiply line 10 by line 5; see instructions)"

Instructions:
> "For tax years beginning on or after January 1, 2025, the New York City Income Tax Elimination credit may be available
> to you if: • you are a full-year or part-year resident of New York City (NYC), • you claimed one or more dependents on
> Form IT-201, item H or Form IT-203, item I, • you did not claim NYC or New York State pass-through entity tax (PTET)
> credit, • your federal adjusted gross income (FAGI) is no more than $5,000 above your applicable income thresholds based
> on the number of dependents claimed and your filing status, and • your investment income is $10,000 or less."
> "Line D: ... For most taxpayers, investment income is the total amount of the following: • taxable interest income (from
> federal Form 1040, line 2b); • tax-exempt interest income (from federal Form 1040, line 2a); • ordinary dividends income
> (from federal Form 1040, line 3b); and • capital gains net income from federal Form 1040, line 7a (if more than zero)."
> "Line 2: Income thresholds table Married filing joint return or Qualifying surviving spouse [/] Married filing separate
> return, Single or Head of household Number of dependents Income threshold ... 1 $36,789 1 $31,503 / 2 $46,350 2 $36,824 /
> 3 $54,545 3 $46,512 / 4 $61,071 4 $53,711 / 5 $68,403 5 $59,928 / 6 $75,204 6 $65,712 / 7 or more $91,902 7 $74,565 / 8
> or more $88,361"
> "Line 10: If the amount is 0 or less, you are not eligible to claim New York City income tax elimination credit. Do not
> complete this form or submit it with your return."
> "Line 11: Enter the amount from line 11 on Form IT-201, line 70a, or Form IT-203, line 60b."

### S6. tax.ny.gov "New York City credits" page

https://tax.ny.gov/pit/credits/new_york_city_credits.htm ("Updated: December 16, 2025")

> NYC child and dependent care credit: "You are entitled to this refundable credit if you: were a full-year or
> part-year* New York City resident, paid child-care expenses for at least one child who was under age four on December
> 31, had federal adjusted gross income of $30,000 or less, and qualified to claim the New York State child and dependent
> care credit." "The credit can be as much as 75% of the New York State credit."
> NYC EIC: "You are entitled to this refundable credit if you: were a full-year or part-year New York City resident, and
> claimed the federal earned income credit." "The credit ranges from 10% to 30% of the federal earned income credit based
> on a taxpayer's New York adjusted gross income."
> NYC household credit: "You are entitled to this non-refundable credit if you: were a full-year or part-year New York City
> resident, cannot be claimed as a dependent on another taxpayer's federal income tax return, and meet the income
> limitations for your filing status below" ... "Single | $12,500 or less | up to $15" ... "Married filing jointly / Head of
> household with qualifying person / Qualifying surviving spouse | $22,500 or less | based on the number of dependents"
> NYC school tax credit (fixed amount): "You are entitled to this refundable credit if you: were a full-year or part-year
> New York City resident, cannot be claimed as a dependent on another taxpayer's federal income tax return, and had income
> of $250,000 or less." "Married persons filing a joint return and qualifying surviving spouse: up to $125 All other
> taxpayers: up to $63"
> NYC school tax credit (rate reduction amount): "You are entitled to this refundable credit if you: were a full-year or
> part-year New York City resident, cannot be claimed as a dependent on another taxpayer's federal income tax return, and
> had New York City taxable income of $500,000 or less." "The credit is a percentage of your New York City taxable income."

The page lists these NYC credits only: Central Business District toll credit (a state credit, out of scope), child and
dependent care, EIC, household, NYC PTET, school tax (fixed), school tax (rate reduction), income tax elimination,
unincorporated business tax. No credit for taxes paid to another state is listed.

### S7. tax.ny.gov "New York City income tax elimination credit" page

https://www.tax.ny.gov/pit/credits/new-york-city-income-tax-elimination-credit.htm ("Updated: December 10, 2025")

> "Full credit: If your FAGI is less than or equal to your income threshold, you qualify for full credit equal to the tax
> due reduced by the applicable credits." "Partial credit: If your FAGI is not more than $5,000 above your income
> threshold, you may qualify for partial credit." "Note: You cannot claim this credit if your FAGI is more than $5,000 above
> your income threshold."

### S8. Chapter 59 of the Laws of 2025 (S.3009-C / A.3009-C), Part W

https://legislation.nysenate.gov/pdf/bills/2025/A3009C (chapter linkage per the Department's summary S8b)

> "PART W Section 1. Section 1310 of the tax law is amended by adding a new subsection (h) to read as follows: (h) Credit
> for certain taxpayers with incomes below certain thresholds. (1) Notwithstanding any other provision of law to the
> contrary, for taxable years beginning on or after January first, two thousand twenty-five, a credit shall be allowed to a
> taxpayer against the tax imposed pursuant to the authority of this article in an amount equal to the tax otherwise due
> under this article for such taxable year, reduced by all the credits permitted by this article for such taxable year, if:
> (A) such taxpayer is entitled to a deduction for such taxable year under subsection (c) of section one hundred fifty-one
> of the internal revenue code;"
> "(B) ... (i) for city taxpayers who filed a resident income tax return as married taxpayers filing jointly or a qualified
> surviving spouse: If the number of dependents is: Income no greater than: 1 $36,789 2 $46,350 3 $54,545 4 $61,071 5
> $68,403 6 $75,204 7 or more $91,902"
> "(ii) for city taxpayers who filed a resident income tax return as a single taxpayer, married taxpayer filing a separate
> return, or head of household: ... 1 $31,503 2 $36,824 3 $46,512 4 $53,711 5 $59,928 6 $65,712 7 $74,565 8 or more $88,361"
> "(iii) for any taxable year beginning on or after January first, two thousand twenty-six, the commissioner shall multiply
> the amounts in this subparagraph by one plus the cost-of-living adjustment, which shall be the percentage by which the
> consumer price index for the preceding calendar year exceeds the consumer price index for calendar year two thousand
> twenty-four;"
> "(C) such taxpayer is not allowed a credit pursuant to: (i) subsection (a) of section eight hundred sixty-three of this
> chapter ...; or (ii) subsection (a) of section eight hundred seventy of this chapter ...; and (D) such taxpayer does not
> report disqualified income in excess of ten thousand dollars in the taxable year, as defined in subsection (i) of
> section thirty-two of the internal revenue code."
> "(2) Where the income of a taxpayer exceeds the amount indicated in subparagraph (B) ... by five thousand dollars or less
> ... a credit shall be allowed in the amount determined by multiplying: (A) the tax otherwise due under this article for
> such taxable year reduced by all the credits permitted by this article for such taxable year by (B) a fraction the
> numerator of which is five thousand dollars minus the amount by which such income exceeds the amount indicated in
> subparagraph (B) of paragraph one of this subsection and the denominator of which is five thousand dollars."
> "(3) ... (A) "Consumer price index" means the most recent consumer price index for all-urban consumers published by the
> United States department of labor. The consumer price index for any calendar year shall be the average of the consumer
> price index as of the close of the twelve-month period ending on August thirty-first of such calendar year. (B) "Income"
> means federal adjusted gross income for the taxable year."
> "§ 2. Section 11-1706 of the administrative code of the city of New York is amended by adding a new subdivision (h)"
> [same text for the city code]
> "§ 3. This act shall take effect immediately and shall apply to taxable years beginning on or after January 1, 2025."

### S8b. tax.ny.gov "Summary of 2025 corporation tax and personal income tax changes"

https://www.tax.ny.gov/legal/2025/pit-corp-changes.htm

> "New York City income tax elimination credit (Article 30) For tax years beginning on or after January 1, 2025, a new
> credit is available to eligible full-year or part-year New York City residents. The credit may reduce or eliminate New
> York City personal income tax liability." "[Part W of Chapter 59 of the Laws of 2025; Tax Law § 1310(h); Administrative
> Code of the City of New York §11-1706(h)]"

### S9. Chapter 59 of the Laws of 2026 budget revenue bill (S.9009-C / A.10009-C), Part A

https://legislation.nysenate.gov/pdf/bills/2025/A10009C (identical bytes at .../S9009C). Bill text dated "January 21,
2026", printed "LBD12674-05-6". **That it was enacted as Chapter 59 of the Laws of 2026 was not confirmed from an official
page** (the WebSearch result summaries from law firms say it was signed May 28, 2026; nysenate bill status needs an API
key). The quotes are from the final "C" print.

> Title: "AN ACT to amend the tax law and the administrative code of the city of New York, in relation to enhancing and
> reforming the child and dependent care credit (Part A)"
> § 1 amends Tax Law 606(c)(1): "For taxable years beginning before January first, two thousand twenty-six, a taxpayer
> shall be allowed a credit as provided herein equal to the applicable percentage of the credit allowable under section
> twenty-one of the internal revenue code"
> New 606(c-2): "years beginning on or after January first, two thousand twenty-six, an eligible taxpayer shall be allowed a
> credit as provided herein ... If the amount of the credit allowed under this subsection for any taxable year shall exceed
> the eligible taxpayer's tax for such year, the excess shall be treated as an overpayment of tax to be credited or
> refunded"
> "§ 4. The opening paragraph of paragraph 1 of subdivision (e) of section 11-1706 of the administrative code of the city
> of New York, as added by chapter 484 of the laws of 2007, is amended to read as follows: For taxable years beginning on or
> after January first, two thousand seven, a taxpayer shall be allowed a credit as provided herein equal to the applicable
> percentage of the credit allowed under [subsection] subsections (c) and (c-2) of section six hundred six of the tax law
> with respect to qualifying individuals as defined in paragraph one of subsection (b) of section twenty-one of the
> internal revenue code (without regard to whether the taxpayer in fact claimed the credit under such section twenty-one for
> the taxable year) who are dependents of the taxpayer and who have not attained the age of four as of the end of the
> taxable year. The applicable percentage shall be determined as follows:"
> "§ 5. This act shall take effect immediately."

(The PDF prints new matter underlined and deleted matter in brackets; text extraction loses the underline. "[subsection]"
is deleted; "subsections" and "and (c-2)" are new.) The rest of 11-1706(e) (the applicable percentage table) is not in the
bill, so it is unchanged by Part A, but its text was not read (Administrative Code blocked).

A text search of the 2026 bill found no amendment to Tax Law 1304, 1304-B, 1310, 1321 to 1323 or 1340, and no other
amendment to Administrative Code 11-17xx. Searches: "1304", "1310", "thirteen hundred", "11-17", "yonkers", "additional
tax".

### S10. Tax Law 1304 (city rate of tax), via WebFetch

https://www.nysenate.gov/legislation/laws/TAX/1304 (page shows most recent revision 2026-06-12; excerpt tool only)

> "(1) Resident married individuals filing joint returns and resident surviving spouses."
> "(A) For taxable years beginning after two thousand sixteen:"
> MFJ: "Not over $21,600 2.7% of the city taxable income" / "Over $21,600 but not $583 plus 3.3% of excess over $45,000 over
> $21,600" / "Over $45,000 but not $1,355 plus 3.35% of excess over $90,000 over $45,000" / "Over $90,000 $2,863 plus 3.4%
> of excess over $90,000"
> HOH: "Not over $14,400 2.7% of the city taxable income" / "Over $14,400 but not $389 plus 3.3% of excess over $30,000 over
> $14,400" / "Over $30,000 but not $904 plus 3.35% of excess over $60,000 over $30,000" / "Over $60,000 $1,909 plus 3.4% of
> excess over $60,000"
> Single / MFS: "Not over $12,000 2.7% of the city taxable income" / "Over $12,000 but not $324 plus 3.3% of excess over
> $25,000 over $12,000" / "Over $25,000 but not $753 plus 3.35% of excess over $50,000 over $25,000" / "Over $50,000 $1,591
> plus 3.4% of excess over $50,000"

(Row text is as the tool returned it, with the PDF's two-column wrap; read "Over $21,600 but not over $45,000: $583 plus
3.3% of excess over $21,600".) The tool reported that Table A has no end date: its only time language is "For taxable years
beginning after two thousand sixteen". What the 2026-06-12 revision changed was not identified.

Arithmetic check (mine): 2.7 x 1.14 = 3.078; 3.3 x 1.14 = 3.762; 3.35 x 1.14 = 3.819; 3.4 x 1.14 = 3.876. These equal the
published 2025 rates (S1), so the published schedule is the 1304(a) base rate plus the 14% additional tax (S11). The
published dollar bases (369 / 858 / 1,813 etc.) are the cumulative sums of the published combined rates, rounded (for
example 12,000 x 3.078% + 13,000 x 3.762% + 25,000 x 3.819% = 1,813.17 to 1,813), not 1.14 x the statutory base (1.14 x
1,591 = 1,813.74 would round to 1,814).

### S11. Tax Law 1304-B (additional tax), via WebFetch

https://www.nysenate.gov/legislation/laws/TAX/1304-B (most recent revision 2026-06-12)

> "(a) (1) In addition to any other taxes authorized by this article,"
> "any city imposing such taxes is hereby authorized and empowered to adopt and amend local laws imposing in any such city"
> "for each taxable year beginning after nineteen hundred ninety but before two thousand thirty,"
> "an additional tax on the city taxable income of every city resident individual, estate and trust,"
> "(ii) for each taxable year beginning after nineteen hundred ninety-eight, at the rate of fourteen percent"
> "of the tax for such taxable year determined pursuant to such section thirteen hundred four."

This is an authorization; the city imposes the tax by its own local law (Administrative Code 11-1704.1), which was not
read. Evidence that the city imposes it for 2025 is the published 2025 schedule (S1). For 2026 no published schedule
exists; the conclusion "2026 = 2025" rests on the statute having no change and on the city local law being assumed
unchanged.

### S12. Tax Law 1310 (city credits), via WebFetch

https://www.nysenate.gov/legislation/laws/TAX/1310 (most recent revision 2025-05-16, so no 2026 amendment)

Subsections as listed by the tool: "(a) Credit to trust beneficiary receiving accumulation distribution", "(b) Credit for
tax withheld", "(c) Credit relating to net capital gain" (1987 only), "(d) Household credit", "(e) State school tax
reduction credit" (years "after 1997 and ending before 2016") and a second "(e) Credit for city of New York unincorporated
business tax paid", "(f) Earned income tax credit", "(g) Credit for city pass-through entity tax", "(h) Credit for certain
taxpayers with incomes below certain thresholds". No credit for income tax paid to another state.

(d) household credit: paragraph (1) applies to taxable years "beginning after nineteen hundred eighty-six"; the current
column is headed "beginning after 1995" with no end year. Rows returned (MFJ / HOH / surviving spouse, per exemption):
"Not over $12,500 $30", "Over $12,500 but not over $15,000 $30", "Over $15,000 but not over $17,500 $25", "Over $17,500 but
not over $20,000 $15", "Over $20,000 but not over $22,500 $10"; unmarried: "Not over $7,500 $15", "Over $7,500 but not over
$10,000 $15", "Over $10,000 but not over $12,500 $10". Separate returns: "a husband or wife who is required to file a
separate city income tax return shall be permitted one-half the credit".

(f) earned income credit (as returned): "thirty percent, where the taxpayer's adjusted gross income for such taxable year
is less than $5,000;" "twenty-five percent, where the taxpayer's adjusted gross income for such taxable year is equal to
or greater than $7,500" "twenty percent, where the taxpayer's adjusted gross income for such taxable year is equal to or
greater than $17,500" "fifteen percent, where the taxpayer's adjusted gross income for such taxable year is equal to or
greater than $22,500" "ten percent where the taxpayer's adjusted gross income for such taxable year is equal to or greater
than $42,500." Years: "for taxable years beginning after two thousand twenty-one". Phase-down bands: the base percentage
reduced by "the product of two-tenths of a percentage point (0.002)" [per $100, per the form's .00002 per dollar].
Refund: "If the credit exceeds the tax as so reduced, the taxpayer may receive," ... "shall pay as an overpayment, without
interest, the amount of such excess."

(h): "for any taxable year beginning on or after January first, two thousand twenty-six, the commissioner shall multiply"
"the amounts in this subparagraph by one plus the cost-of-living adjustment."

### S13. Tax Law 620 (resident credit), via WebFetch

https://www.nysenate.gov/legislation/laws/TAX/620 (most recent revision 2021-04-23)

> "A resident shall be allowed a credit against the tax otherwise due under this article"

The tool reported no mention of city taxes or Article 30 in the section. Section 620 is in Article 22 (state personal
income tax); the city tax is imposed under Article 30.

### S14. IT-112-R-I (2025), Instructions for Form IT-112-R, New York State Resident Credit

https://www.tax.ny.gov/pdf/2025/inc/it112ri_2025.pdf ; form https://www.tax.ny.gov/pdf/2025/inc/it112r_2025_fill_in.pdf

> "You may claim the resident credit against your New York State tax using Form IT-112-R if you had income sourced to and
> taxed by another state, a local government within another state, or the District of Columbia"
> Form: "25 New York State tax payable (see instructions)"

A text search of both the form and the instructions for "city" returned 0 matches.

### S15. tax.ny.gov "Nonresident and part-year resident FAQs" and "Resident Credit" pages

https://www.tax.ny.gov/pit/file/nonresident-faqs.htm ; https://www.tax.ny.gov/pit/credits/resident_credit.htm

> "If you were a full-year or part-year resident of New York State and you had income sourced to and taxed by another
> state you may claim a nonrefundable resident credit against your New York State tax."
> "As a resident, you pay state tax (and city tax if a New York City or Yonkers resident) on all your income no matter
> where it is earned. As a nonresident, you only pay tax on New York source income ... If you are a nonresident, you are
> not liable for New York City personal income tax but may be subject to Yonkers nonresident earning tax if your income is
> sourced to the city of Yonkers."
> "All city residents' income, no matter where it is earned, is subject to New York City personal income tax."
> "Nonresidents of Yonkers may be subject to the Yonkers nonresident earnings tax if they: earn wages or carry on a trade
> or business there; or are a member of a partnership that carries on a trade or business there."

### S16. Tax Law 801 and 802 (MCTMT), via WebFetch

https://www.nysenate.gov/legislation/laws/TAX/801 (revision 2025-05-16): "a tax is hereby imposed on employers and
individuals as follows:"

https://www.nysenate.gov/legislation/laws/TAX/802 (revision 2014-09-22): "§ 802. Pass through of tax prohibited." "An
employer cannot deduct from the wages or compensation of an employee any amount" "that represents all or any portion of
the tax imposed on the employer under this article."

### S17. MTA-305-I, Instructions for Form MTA-305 (current)

https://www.tax.ny.gov/forms/current-forms/mta/mta305i.htm

> "The MCTMT is imposed on an employer's payroll expense for all covered employees. ... An employer may not deduct any
> amount of MCTMT from the wages or compensation of an employee."

### S18. tax.ny.gov MCTMT pages

https://www.tax.ny.gov/bus/mctmt/default.htm ; https://www.tax.ny.gov/bus/mctmt/emp.htm

> "The metropolitan commuter transportation mobility tax (MCTMT) is imposed on certain employers and self-employed
> individuals engaging in business within the Metropolitan Commuter Transportation District (MCTD)."
> Zones: "Zone 1 includes the counties of New York (Manhattan), Bronx, Kings (Brooklyn), Queens, and Richmond (Staten
> Island). Zone 2 includes the counties of Rockland, Nassau, Suffolk, Orange, Putnam, Dutchess, and Westchester."

S8b adds, for self-employed only: "For tax years beginning on or after January 1, 2026, the MCTMT rates on net earnings
from self-employment ... 0.60% ... Zone 1, if such earnings exceed $150,000 ... 0.34% ... Zone 2, if such earnings exceed
$150,000". Not used (self-employment is out of scope).

### S19. Tax Law 1321 and 1323 (Yonkers resident surcharge, Article 30-A), via WebFetch

https://www.nysenate.gov/legislation/laws/TAX/1321 (revision 2025-07-04):
> "a city income tax surcharge on residents of such city at a rate not to exceed nineteen and one-quarter percent"
> "of the net state tax as defined in section thirteen hundred twenty-three of this article"
> "any city in this state having a population of more than one hundred eighty thousand" "but less than two hundred fifteen
> thousand inhabitants"
> "for taxable years beginning after nineteen hundred eighty-three and before two thousand twenty-eight"

https://www.nysenate.gov/legislation/laws/TAX/1323 (revision 2014-09-22):
> "§ 1323. Net state tax." "The net state tax of a city resident individual, estate or trust shall mean the sum of all of
> the taxes" "imposed on such individual, estate or trust under article twenty-two of this chapter for the taxable year"
> "less the applicable credits (other than the credit for tax withheld)" "allowed to such individual, estate or trust under
> such article for the taxable year."

Article 30-A section list (https://www.nysenate.gov/legislation/laws/TAX/A30-A): 1320 Short title; 1321 Authority to
impose city income tax surcharge; 1322 Persons subject; 1323 Net state tax; 1325 City resident and city nonresident
defined; 1326 Returns and liabilities; 1327 Change of resident status during year; 1329 Withholding; 1330 Credit for tax
withheld; 1331 Enforcement; 1332 Administration; 1333 Deposit and disposition of revenues.

### S20. TSB-M-14(4)I, Increase in the Rate of the Yonkers Resident Income Tax Surcharge (June 27, 2014)

https://www.tax.ny.gov/pdf/memos/income/m14_4i.pdf

> "Effective for tax year 2014, the rate of the Yonkers resident income tax surcharge has increased from 15% to 16.75% of
> the net state tax."
> "The net state tax of a city resident means the sum of all taxes imposed on the individual, estate, or trust under
> Article 22 of the Tax Law (personal income tax) for the tax year, less the applicable credits (excluding credit for tax
> withheld) allowed for the tax year."
> "Note: The Yonkers nonresident earnings tax rate was not changed and will continue to be imposed at a rate of .5% on
> wages and net earnings from self-employment."

### S21. NYS-50-T-Y (1/26), Yonkers Withholding Tax Tables and Methods, effective January 1, 2026

https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_y.pdf

> "Effective January 1, 2026 – December 31, 2026"
> "The Yonkers nonresident earnings tax rate has not changed."
> "Yonkers resident ... 1.95975% (0.0195975) Yonkers nonresident ... 0.50% (0.0050)" [supplemental wage rates]
> "Multiply the result by 16.75% (0.1675)." [exact calculation method for the resident surcharge]

This is the only 2026 official text found that states the Yonkers rates in force for 2026. It is a withholding publication,
not the return. The Yonkers City Code (section 15-111 per search snippets) was not fetched.

### S22. Tax Law 1340 (Yonkers nonresident earnings tax, Article 30-B), via WebFetch

https://www.nysenate.gov/legislation/laws/TAX/1340 (revision 2025-07-04)

> "A tax is hereby imposed at a rate not to exceed one-half of one percent on the wages"
> "on the wages earned, and net earnings from self-employment, within the city," "of every nonresident individual, estate
> and trust."
> Exclusions: "Not Over $10,000 $3,000" "Over $10,000 But Not Over $20,000 $2,000" "Over $20,000 But Not Over $30,000
> $1,000" "Over $30,000 NONE"
> "any city having a population of more than one hundred ninety thousand but less than two hundred fifteen thousand"

The tool reported that 1340 states no end year (unlike 1321). Article 30-B sections: 1340 Authorization to impose tax;
1341 Withholding requirement; 1342 Administrative provisions; 1343 Deposit and disposition of revenues.

### S23. Y-203 (2025) and Y-203-I (2025), Yonkers Nonresident Earnings Tax Return

Form: https://www.tax.ny.gov/pdf/2025/inc/y203_2025_fill_in.pdf ; instructions:
https://www.tax.ny.gov/pdf/2025/inc/y203i_2025.pdf

Form:
> "1 Gross wages and other employee compensation (see instructions; if claiming an allocation, include amount from line
> 22) ... 2 Net earnings from self-employment ... 3 Add lines 1 and 2 ... 3a START-UP NY wages ... 3b Subtract line 3a from
> line 3 ... 4 Allowable exclusion (see instructions; use Exclusion table below) ... 5 Taxable amount (subtract line 4 from
> line 3b; if line 4 is more than line 3b, enter 0) ... 6 Total nonresident earnings tax (multiply line 5 by 0.5% [0.005]).
> Enter the line 6 amount on Form IT-201, line 56, or Form IT-203, line 53."
> "* If the total of wages and net earnings (amount from line 3b) exceeds $30,000 for the year, there is no exclusion
> amount."
> "Exclusion table (for line 4) Number of months of Yonkers nonresidence or short tax year If line 3b (total wages and net
> earnings)* is: over $0 but not over $10,000 / over $10,000 but not over $20,000 / over $20,000 but not over $30,000
> Exclusion amount is: 12 $3,000 $2,000 $1,000" (rows 11 down to 1 month prorate the amounts, for example "6 1,500 1,000
> 500").
> Schedule A: "7 Total days ... 13 Total nonworking days ... 14 Total days worked in year at this job ... 15 Total days
> included in line 14 worked outside of Yonkers ... 16 Enter number of days worked at home included in line 15 amount ...
> 17 Subtract line 16 from line 15 ... 18 Days worked in Yonkers (subtract line 17 from line 14) ... 19 Enter number of
> days from line 14 above ... 20 Divide line 18 by line 19; round the result to the fourth decimal place ... 21 Gross wages
> and other employee compensation to be allocated ... 22 Yonkers allocated wage and salary income (multiply line 20 by line
> 21). Include this amount on line 1."

Instructions:
> "You must file Form Y-203, Yonkers Nonresident Earnings Tax Return, if you file or are required to file a New York State
> return, and you are a nonresident of Yonkers who earns wages or carries on a trade or business there"
> "If you and your spouse are both subject to the Yonkers nonresident earnings tax, you each must file a separate Form
> Y-203 and submit it with your New York State return. If you file a joint New York State return, combine your Yonkers
> nonresident earnings tax from each Form Y-203 and enter the total on your New York State return."
> "Wages as defined under section 3401(a) of the Internal Revenue Code (IRC) include all payments ... Wages also include the
> following: – The amount of 414(h) contributions shown on your federal Form W-2 ..."
> "Line 4 Allowable exclusion – ... You are allowed an exclusion against the total amount of wages and net earnings from
> self-employment allocated to Yonkers (line 3b amount)."
> "Line 6 ... Figure the tax by multiplying the amount on line 5 by the rate of 0.5% (0.005)."
> "Limitation on tax As a Yonkers nonresident, you do not have to pay a higher tax than you would if you were a Yonkers
> resident. Use the instructions for Form IT-201 to figure your tax liability as a Yonkers resident. ... If your Yonkers
> resident income tax surcharge is less than your Yonkers nonresident earnings tax, submit a separate schedule with Form
> Y-203 showing your calculation. Enter the Yonkers resident income tax surcharge on line 6 of Form Y-203."
> "Any allowance for days worked outside Yonkers must be based upon the performance of services which, because of necessity
> (not convenience) of the employer, obligate the employee to out-of-Yonkers duties in the service of their employer."
> "normal work days spent at home are considered days worked in Yonkers ... Under this rule, days worked at home are
> considered Yonkers work days only if the employee's assigned or primary work location is at an established office or
> other bona fide place of business of the employer (a bona fide employer office) in Yonkers."

### S24. IT-203-I (2025), line 53

https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf ; form https://www.tax.ny.gov/pdf/2025/inc/it203_2025_fill_in.pdf

> "Line 53: Yonkers nonresident earnings tax Did you earn wages or conduct a trade or business in Yonkers either as an
> individual or as a member of a partnership? • If No, go to line 54. • If Yes, complete Form Y-203, Yonkers Nonresident
> Earnings Tax Return. Enter the amount of tax on line 53 and submit Form Y-203 with your return."
> Form: "55 Total New York City and Yonkers taxes / surcharges and MCTMT (add lines 52a, and 52f through 54)"

### S25. GIT-3W (January 2026), Credit for Income Taxes Paid to Other Jurisdictions (Wage Income), NJ Division of Taxation

https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git3w.pdf

> "Jurisdiction This is any state of the United States other than New Jersey, a political subdivision (e.g., county or
> municipality) of any state other than New Jersey, or the District of Columbia."
> "Income Actually Taxed by Another Jurisdiction Generally, this is the income sourced to the other jurisdiction, after any
> adjustments allowed by the other jurisdiction but before deducting personal exemptions and standard or itemized
> deductions."
> "Two or more jurisdictions (i.e., a state and political subdivision(s) therein – such as counties or municipalities) tax
> the same income. For example, when both a state and a city within that state tax the same income, you may have to
> complete and enclose a separate Schedule NJ-COJ for each jurisdiction."
> Example #4: "Income only can be reported once on line 1, Schedule NJ-COJ. Even though the one individual paid tax to two
> jurisdictions, they complete only one Schedule NJ-COJ to calculate their credit. The total tax paid to both the state and
> the city, $1,735, is compared to line 8, Schedule NJ-COJ to determine the credit."
> Example #9: "They must complete two separate Schedule NJ-COJs: one for the amount of income that was taxed by both the
> other state and city, and one for the amount of income taxed only by the city (excess income). The total credit allowed
> is the sum of the two separate Schedule NJ-COJ calculations." "The tax actually paid to both the state and the city on
> $20,000 is $1,690 ($1,600 paid to the state + $90 paid to the city). They calculate the tax paid to the city on $20,000 as
> follows: $135 × ($20,000 ÷ $30,000) = $90."

### S26. NJ-1040 instructions, 2025 and 2026, Schedule NJ-COJ

2025: https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf ; 2026:
https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf (same wording found in both by text search; quotes from 2025)

> "Line 44 – Credit for Income Taxes Paid to Other Jurisdictions (COJ) ... If you complete more than one Schedule NJ-COJ,
> add the credits from each schedule and enter the total. The credit on line 44 cannot be more than your tax on line 43."
> "Same Income Taxed by More Than One Jurisdiction. If you pay tax to two jurisdictions on the same income, and the
> jurisdictions tax the same amount of income, complete only one Schedule NJ-COJ. Example: You have wages that are taxed by
> both city A and state B. Both the city and the state tax the full amount of your wages. Complete one Schedule NJ-COJ,
> reporting the full amount of wages. However, if the jurisdictions tax different amounts of income, complete a separate
> Schedule NJ-COJ for each amount. On the first schedule, include the income amount taxed by both jurisdictions. On the
> second schedule, include only the difference in the two amounts."
> "Line 9 – Credit for Taxes Paid to Other Jurisdiction Box 9a: Enter the income or wage tax paid to the other jurisdiction
> on the income shown on line 1." "For each column, enter on line 9 the lesser of line 8 or the amount in box 9a."

### S27. IT-2 (2025), Summary of W-2 Statements

https://www.tax.ny.gov/pdf/2025/inc/it2_2025_fill_in.pdf

> "Boxes 18 through 20 (NYC or Yonkers only) – Complete the locality boxes 18 through 20 only for NYC or Yonkers (or both)
> wages and withholding, if reported on federal Form W-2. Do not enter locality information from any other state. If
> applicable, enter in the Locality a boxes the local wages, income tax, and locality name (write NYC for New York City or
> Yonkers for Yonkers) from Form W-2. To report both localities, enter the other local wages, income tax, and locality
> name (NYC or Yonkers) in the Locality b boxes."
> "NYC tax withheld – Include on Form IT-201, line 73; Form IT-203, line 63; or Form IT-205, line 35."
> "Yonkers tax withheld – Include on Form IT-201, line 74; Form IT-203, line 64; or Form IT-205, line 36."
> Record layout: "Box 18 Local wages, tips, etc. Box 19 Local income tax withheld ... Box 20 Locality name"

### S28. NYS-50-T-NYC (1/26), New York City Withholding Tax Tables, effective January 1, 2026

https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nyc.pdf

> "Effective January 1, 2026 – December 31, 2026"

Its annual withholding schedule (2.05% to 4.25%) is a withholding approximation, not the city tax rate schedule, and is
not used for the tax.

### S29. U.S. Bureau of Labor Statistics, CPI-U, U.S. city average, all items, not seasonally adjusted (series CUUR0000SA0)

https://api.bls.gov/publicAPI/v1/timeseries/data/ (POST, series CUUR0000SA0, 2023 to 2025)

Monthly values returned: 2023-09 307.789, 2023-10 307.671, 2023-11 307.051, 2023-12 306.746, 2024-01 308.417, 2024-02
310.326, 2024-03 312.332, 2024-04 313.548, 2024-05 314.069, 2024-06 314.175, 2024-07 314.540, 2024-08 314.796, 2024-09
315.301, 2024-10 315.664, 2024-11 315.493, 2024-12 315.605, 2025-01 317.671, 2025-02 319.082, 2025-03 319.799, 2025-04
320.795, 2025-05 321.465, 2025-06 322.561, 2025-07 323.048, 2025-08 323.976. Used only for the derived (unpublished) 2026
elimination credit thresholds in section A2f.

## A. New York City resident income tax

### A1. What it is computed on, rate schedules, table versus schedule

| Item | Single | MFJ | MFS | HOH | Years | Source |
|---|---|---|---|---|---|---|
| Tax base | IT-201 line 47 = line 38 (NYS taxable income) | same | same | same | 2025 published; 2026 assumed same procedure (no 2026 form) | S1 line 47 |
| Bracket 1 | 0 to 12,000: 3.078% | 0 to 21,600: 3.078% | 0 to 12,000: 3.078% | 0 to 14,400: 3.078% | 2025 published; 2026 by statute | S1 p.40; S10, S11 |
| Bracket 2 | 369 + 3.762% over 12,000 (to 25,000) | 665 + 3.762% over 21,600 (to 45,000) | as Single | 443 + 3.762% over 14,400 (to 30,000) | same | S1 p.40 |
| Bracket 3 | 858 + 3.819% over 25,000 (to 50,000) | 1,545 + 3.819% over 45,000 (to 90,000) | as Single | 1,030 + 3.819% over 30,000 (to 60,000) | same | S1 p.40 |
| Bracket 4 | 1,813 + 3.876% over 50,000 | 3,264 + 3.876% over 90,000 | as Single | 2,176 + 3.876% over 60,000 | same | S1 p.40 |
| Statutory base rates (1304(a), before the 14% additional tax) | 2.7 / 3.3 / 3.35 / 3.4% | same | same | same | "after two thousand sixteen", no end | S10 |
| Additional tax | 14% of the 1304 tax | same | same | same | authorized for years beginning before 2030 | S11 |
| Table or schedule | Table if line 47 < 65,000; schedule if 65,000 or more | same | same | same | 2025; 2026 no table published | S1, S2 |
| Table column | "Single or Married filing separately" | "Married filing jointly*" | Single column | "Head of a household" | 2025 | S2 |
| Recapture / flat rate | None (city section has no worksheet and no AGI test) | None | None | None | 2025 | S1 |
| 2026 published? | No form, instructions or table (HTTP 404 on 2026-12-10 for it201i_2026.pdf, it201_2026_fill_in.pdf, tax-tables/2026.htm, html-instructions/2026/it/it201i-2026.htm) | | | | | this session |

Note: the NYC "MFJ" schedule is for filing status MFJ and qualifying surviving spouse; the NYS household credit and city
household credit treat HOH with MFJ (table 5), but the city rate schedule gives HOH its own brackets.

### A2. New York City credits within scope

#### A2a. NYC household credit (IT-201 line 48; nonrefundable: line 49 = line 47a minus line 48, not below 0)

| Item | Single | MFJ | MFS | HOH | Source |
|---|---|---|---|---|---|
| Table | 4 | 5 | 6 | 5 | S1 |
| Disqualified if item C (can be claimed as a dependent) is Yes | yes | yes | yes | yes | S1, S6 |
| Income measure | FAGI (IT-201 line 19) | FAGI | FAGI total from both spouses' returns | FAGI | S1 notes 1, 4 |
| Count | n/a | dependents (item H) + 2 | dependents from both returns + 2 | dependents + 1 | S1 table 5, 6 |
| FAGI not over 10,000 (Single) / 15,000 (others) | $15 | $30 x count | $15 x count | $30 x count | S1 |
| 10,000 to 12,500 (Single) / 15,000 to 17,500 | $10 | $25 x count | 13, 25, 38, 50, 63, 75, 88 (+13 each over 7) | $25 x count | S1 |
| 17,500 to 20,000 | none (Single cutoff 12,500) | $15 x count | 8, 15, 23, 30, 38, 45, 53 (+8) | $15 x count | S1 |
| 20,000 to 22,500 | none | $10 x count | 5, 10, 15, 20, 25, 30, 35 (+5) | $10 x count | S1 |
| Over the cutoff | 0 above 12,500 | 0 above 22,500 | 0 above 22,500 | 0 above 22,500 | S1 |
| 2026 | Statute 1310(d) "beginning after 1995" column, no end year; same amounts | | | | S12 |

Table 5 is printed as columns 1 to 7 plus "over 7"; it is exactly (per-person amount) x count. Table 6 is half of table 5,
rounded as printed (S1 note 5: "The credit amounts have been rounded."); use the printed values, not half of table 5
computed (for example 12.5 is printed as 13, 37.5 as 38).

Band edges: rows are "Over / but not over", so FAGI exactly 15,000 gets the first row, and FAGI zero or negative is in the
first row (note 2).

#### A2b. NYC school tax credit, fixed amount (IT-201 line 69; refundable, it is in the payments block lines 63 to 76)

| Item | Single | MFJ | MFS | HOH | Years | Source |
|---|---|---|---|---|---|---|
| Amount (full-year resident) | $63 | $125 | $63 | $63 | 2025 | S1, S6 |
| Income limit | "income" (FAGI line 19 minus IRA distributions line 9) $250,000 or less | same | same | same | 2025 | S1 |
| Item C Yes | no credit | no credit | no credit | no credit | 2025 | S1, S6 |
| 2026 | Not found in a 2026 publication; the statutory basis (Administrative Code) was not read. Tax Law 1310(e) "State school tax reduction credit" covers years ending before 2016 only. | | | | | S12 |

The $63 is a rounded statutory $62.50 (S1 "The statutory credit amounts have been rounded"; S12 lists "$62.50" and "$125"
for 2009 to 2015).

#### A2c. NYC school tax credit, rate reduction amount (IT-201 line 69a; refundable)

| Item | Single | MFJ | MFS | HOH | Years | Source |
|---|---|---|---|---|---|---|
| First band | 0.171% of NYC taxable income up to 12,000 | 0.171% up to 21,600 | as Single | 0.171% up to 14,400 | 2025 | S1 |
| Second band | $21 + 0.228% of excess over 12,000, up to 500,000 | $37 + 0.228% over 21,600 | as Single | $25 + 0.228% over 14,400 | 2025 | S1 |
| Eligibility | NYC taxable income (line 47) $500,000 or less; item C No | same | same | same | 2025 | S1, S6 |
| 2026 | Not found in a 2026 publication; statute not read | | | | | |

Check: 0.171% x 12,000 = 20.52 (printed base 21); x 21,600 = 36.94 (37); x 14,400 = 24.62 (25).

#### A2d. NYC earned income credit (IT-215 Worksheet C, IT-201 line 70; refundable)

| NYAGI (IT-201 line 33) | Rate | Years | Source |
|---|---|---|---|
| under 5,000 | 0.30 | 2025; 2026 by statute (1310(f) "after two thousand twenty-one", 1310 not revised since 2025-05-16) | S3, S12 |
| 5,000 to under 7,500 | 0.30 minus round4((NYAGI - 4,999) x 0.00002) | same | S3 |
| 7,500 to under 15,000 | 0.25 | same | S3 |
| 15,000 to under 17,500 | 0.25 minus round4((NYAGI - 14,999) x 0.00002) | same | S3 |
| 17,500 to under 20,000 | 0.20 | same | S3 |
| 20,000 to under 22,500 | 0.20 minus round4((NYAGI - 19,999) x 0.00002) | same | S3 |
| 22,500 to under 40,000 | 0.15 | same | S3 |
| 40,000 to under 42,500 | 0.15 minus round4((NYAGI - 39,999) x 0.00002) | same | S3 |
| 42,500 and over | 0.10 | same | S3 |

| Item | Single | MFJ | MFS | HOH | Source |
|---|---|---|---|---|---|
| Base | federal EIC claimed (Form 1040 line 27a) | same | same (federal MFS EIC only under the separated-spouse rule, IT-215 line 3) | same | S3 |
| Gate | federal EIC claimed; investment income not over $11,950 (2025 form) | same | same | same | S3 |
| Reduced by NYS household credit? | No (that reduction is in the state EIC, lines 13 to 16; Worksheet C uses line 10 directly) | | | | S3 |
| MFS split | n/a | n/a | "can be divided between spouses in any manner you wish" | n/a | S3 |

The "income" measure is New York AGI, not FAGI. The investment income gate equals the federal EIC limit; the 2026 value is
whatever the federal 2026 limit is (federal research file), not checked here.

#### A2e. NYC child and dependent care credit (IT-216 Worksheet 2, line 24, inside IT-201 line 64; refundable for full-year residents)

| Item | Single | MFJ | MFS | HOH | Years | Source |
|---|---|---|---|---|---|---|
| Child age | under 4 on December 31 | same | same | same | 2025; 2026 statute keeps "have not attained the age of four" | S4, S9 |
| FAGI limit | $30,000 or less | same | same | same | 2025 | S4, S6 |
| Base | NYS credit (IT-216 line 14) x (expenses for under-4 children / all expenses, round 4 decimals, max 1.0000) | same | same | same | 2025 | S4 |
| Percentage | 0.750 at FAGI up to 25,000; then 0.735, 0.705, ... minus 0.030 per $200 band; 0.015 for 29,800 to 30,000; 0 above | same | same | same | 2025 | S4 |
| MFS | allowed if the NYS credit is allowed (federal MFS rules) | | | | | S4 |
| 2026 base | applicable percentage of the state credit "under subsections (c) and (c-2)" (for 2026 that is the new (c-2) credit, since (c) is limited to years before 2026) | | | | 2026 | S9 |
| 2026 percentage table | not read (Administrative Code 11-1706(e) blocked; Part A did not amend it) | | | | | |

#### A2f. NYC income tax elimination credit (IT-270, IT-201 line 70a), new for 2025

| Dependents | MFJ (and qualifying surviving spouse) 2025 | Single, MFS, HOH 2025 | MFJ 2026 derived (unpublished) | Single, MFS, HOH 2026 derived (unpublished) |
|---|---|---|---|---|
| 1 | 36,789 | 31,503 | 37,765.06 | 32,338.81 |
| 2 | 46,350 | 36,824 | 47,579.72 | 37,800.98 |
| 3 | 54,545 | 46,512 | 55,992.14 | 47,746.02 |
| 4 | 61,071 | 53,711 | 62,691.29 | 55,136.02 |
| 5 | 68,403 | 59,928 | 70,217.81 | 61,517.96 |
| 6 | 75,204 | 65,712 | 77,199.25 | 67,455.42 |
| 7 | 91,902 ("7 or more") | 74,565 | 94,340.27 | 76,543.30 |
| 8 or more | 91,902 | 88,361 ("8 or more") | 94,340.27 | 90,705.32 |

Sources: 2025 columns S5, S8 (identical in the law and the instructions). 2026 columns are my arithmetic, **not
published**: 2025 amount x (1 + COLA), COLA = (average CPI-U September 2024 to August 2025 = 319.2050) / (average
September 2023 to August 2024 = 310.9550) - 1 = 0.026531 (S29, S8 (3)(A)). The law does not say how to round the adjusted
thresholds; values are shown to the cent.

| Item | All statuses | Source |
|---|---|---|
| Must claim at least one dependent (item H) | yes; law: "entitled to a deduction ... under subsection (c) of section one hundred fifty-one" | S5, S8 |
| Investment income limit | $10,000 (fixed in law; not the federal EIC limit) | S5, S8 |
| No NYC or NYS PTET credit | yes | S5, S8 |
| Full credit | FAGI at or below threshold: credit = line 54 minus NYC care credit (IT-216 line 24) minus NYC EIC | S5 |
| Partial credit | FAGI over threshold by up to $5,000: (5,000 - excess) / 5,000, rounded to 4 decimals, times the same base | S5 |
| No credit | FAGI more than $5,000 over threshold; or line 54 = 0; or line 10 of IT-270 is 0 or less | S5 |
| Refundable? | Entered in the payments block (line 70a, lines 63 to 76 are payments). It cannot exceed the city tax left after the NYC care credit and NYC EIC, so it never creates a refund on its own | S1b, S5 |

#### A2g. Other city credits (out of scope, named only)

NYC UBT credit, NYC accumulation distribution credit, NYC PTET credit, Central Business District toll credit (state credit
for Congestion Relief Zone residents, needs toll inputs) [S1, S6]. Not modeled.

### A3. The New York resident credit for tax paid to New Jersey does not reduce city tax

| Point | Evidence |
|---|---|
| The resident credit is a credit against the state (Article 22) tax | Tax Law 620: "A resident shall be allowed a credit against the tax otherwise due under this article" [S13] |
| The Department describes it as against state tax | "a nonrefundable resident credit against your New York State tax" [S15]; "You may claim the resident credit against your New York State tax using Form IT-112-R" [S14] |
| Form placement | IT-201 line 41 is subtracted from line 39 (NYS tax) only; the city block starts at line 47 from line 38 [S1b] |
| The city credit list has no such credit | Tax Law 1310 subsections (a) to (h) as listed [S12]; tax.ny.gov NYC credits page [S6] |
| No city reference on the credit form | 0 matches for "city" in IT-112-R and IT-112-R-I (2025) [S14] |
| Consequence for Yonkers | The Yonkers surcharge base (IT-201 line 46) is computed after line 41, so the resident credit lowers the Yonkers surcharge by 16.75% of the credit [S1] |

Not found: a sentence in an official document that says in words "the resident credit cannot be applied against New York
City tax". The conclusion rests on the statute, the form layout and the credit lists above.

### A4. MCTMT and city payroll tax on employees

| Item | 2025 | 2026 | Source |
|---|---|---|---|
| MCTMT on employee wages | Not owed by employees; employer tax on payroll, and an employer "cannot deduct from the wages or compensation of an employee" any of it | same (802 revised 2014) | S16, S17, S18 |
| MCTMT on IT-201 | Lines 54a to 54e: self-employed only, net earnings over $50,000 (2025) per zone | 2026 self-employed threshold $150,000 (S8b); out of scope | S1, S8b |
| NYC payroll tax on employees | None found | None found | see below |

What was checked for "no NYC payroll tax on employees": the IT-201 city block lists only the resident tax, part-year tax,
other NYC taxes (UBT-type, IT-201-ATT), MCTMT, and the Yonkers items [S1b]; the Department's FAQ says nonresidents "are not
liable for New York City personal income tax" [S15]; the NYC nonresident earnings tax was eliminated from July 1, 1999
(research file 03 section 7, TSB-M-99(4)I); NYC withholding publication NYS-50-T-NYC covers only the city personal income
tax [S28]. I did not search the NYC Department of Finance site or the Administrative Code (blocked) for every payroll levy,
so this is "none found", not a proof of absence.

### A5. Part-year city residents and moves

Out of scope. Part-year New York City or Yonkers residents (including moves between a borough and outside the city, or into
or out of Yonkers) use **Form IT-360.1, Change of City Resident Status**, and enter the tax on IT-201 line 50 (NYC) or line
57 (Yonkers) [S1]. A move between two boroughs does not change city residence (all five boroughs are the city, S1b item E:
"NYC (this includes the Bronx, Brooklyn, Manhattan, Queens, and Staten Island)"). Married couples where only one spouse is
a city resident use the separate-sheet rule on line 51 (S1), also out of scope.

## B. Yonkers

### B1. Yonkers resident income tax surcharge (IT-201 line 55)

| Item | Single | MFJ | MFS | HOH | Years | Source |
|---|---|---|---|---|---|---|
| Rate | 16.75% | 16.75% | 16.75% | 16.75% | 2025 (form); 2026 (withholding tables only) | S1, S20, S21 |
| Statutory cap and term | up to 19.25%; taxable years beginning before 2028 | same | same | same | 2025, 2026 covered | S19 |
| Base | worksheet line m = line 46 minus (lines b..i minus line k) | same | same (each spouse's own return) | same | 2025 | S1 |
| Trigger | resident of Yonkers and line 46 > 0 | same | same | same | 2025 | S1 |

Worksheet lines (S1), with what each is in this calculator's scope:

| Line | Content | In scope? |
|---|---|---|
| a | IT-201 line 46 = NYS tax (line 39) minus household credit (40), resident credit (41), other nonrefundable credits (42), not below 0, plus net other NYS taxes (45) | yes |
| b | Empire State child credit (IT-213 line 9) | yes (children) |
| c | Real property tax credit (IT-214 line 20) | no (not an input) |
| d | NYS child and dependent care credit (IT-216 line 14) | yes |
| e | NYS earned income credit (IT-215 line 16, or line 17 for MFS with joint federal) | yes |
| f | Noncustodial parent EIC (IT-209) | no |
| g | College tuition credit (IT-272) | no |
| h | IT-201 lines 69 and 69a (NYC school tax credits) | always 0 for a Yonkers resident (not a NYC resident) |
| i | IT-201-ATT line 13 (other refundable credits) | no |
| j | b + ... + i | |
| k | STAR reconciliation amount (IT-119 line 3) | no |
| l | j - k | |
| m | a - l | |
| n | 0.1675 | |
| o | m x n, to IT-201 line 55 | |

The worksheet has no "if less than zero enter 0" on line m (see open question 3).

### B2. Yonkers nonresident earnings tax (Form Y-203)

| Item | Value | Years | Source |
|---|---|---|---|
| Rate | 0.5% of line 5 | 2025 form; 2026: "The Yonkers nonresident earnings tax rate has not changed" (withholding pub); statute cap 0.5%, no end year reported | S23, S21, S22 |
| Who owes | Every nonresident of Yonkers with wages earned (or self-employment carried on) in Yonkers: New York State residents outside Yonkers, New York City residents, New Jersey and other nonresidents of New York State | 2025 | S23, S15, S1 line 56, S24 |
| Filing link | Filed with IT-201 (line 56) or IT-203 (line 53); "if you file or are required to file a New York State return" | 2025 | S23, S24 |
| Per person | One Y-203 per spouse; MFJ adds the two taxes on the state return | 2025 | S23 |
| Line 1 wages | Yonkers-earned wages per IRC 3401(a), including 414(h) contributions; allocated with Schedule A if worked partly outside Yonkers | 2025 | S23 |
| Exclusion (12 months) | line 3b not over 10,000: $3,000; over 10,000 to 20,000: $2,000; over 20,000 to 30,000: $1,000; over 30,000: none | 2025; statute same table | S23, S22 |
| Exclusion measure | line 3b = Yonkers wages + Yonkers self-employment earnings - START-UP NY wages (not total wages everywhere) | 2025 | S23 |
| Line 5 | line 3b - exclusion, not below 0 | 2025 | S23 |
| Cap | not more than the Yonkers resident surcharge the person would owe if a Yonkers resident | 2025 | S23 |
| Allocation | Schedule A day ratio (days worked in Yonkers / days worked, rounded to 4 decimals) x wages; convenience-of-employer rule as for New York State | 2025 | S23 |
| Not required to file | if no NYS return is required, full-year nonresident, wages only, and Yonkers wages not over $3,000 or one employer withheld correctly | 2025 | S23 |
| IT-201 / IT-203 line | IT-201 line 56; IT-203 line 53 | 2025 | S1, S23, S24 |

Allocation is simple in form (it is the same day-count structure as IT-203-B Schedule A), but it needs per-job day counts and
the convenience-of-employer test. Recommendation: in scope only as a direct input "wages earned in Yonkers" per person, with
the day schedule out of scope, matching how research file 03 handled New York State allocation.

### B3. New York City resident working in Yonkers, and New Jersey credit for the Yonkers tax

| Question | Answer | Source |
|---|---|---|
| Does a NYC resident with Yonkers wages owe the Yonkers earnings tax? | Yes. A NYC resident is not a Yonkers resident; IT-201 line 56 applies to anyone "not a resident of Yonkers" who earned wages there | S1, S23 |
| Does that person also owe the NYC resident tax on the same wages? | Yes, on all income ("All city residents' income, no matter where it is earned") | S15, S1 |
| Any credit between them? | None found: Tax Law 1310 and the NYC credits page list no credit for Yonkers tax; the state resident credit covers only taxes of "another state, a local government within another state" | S12, S6, S14 |
| Does New Jersey credit the Yonkers earnings tax for an NJ resident? | Yes: Yonkers is "a political subdivision (e.g., county or municipality) of any state other than New Jersey" | S25 |
| How on Schedule NJ-COJ | Same income taxed by New York State and Yonkers: one schedule, box 9a = NY tax + Yonkers tax on the line 1 income; different amounts: two schedules (both-taxed amount, then the excess taxed by one only) | S25, S26 |
| Effect | The credit is the lesser of line 8 (NJ tax x line 1 / NJ gross income) and box 9a, so adding the Yonkers tax raises the credit only when the New York tax alone is below line 8 | S26 |

## C. Withholding inputs (labels only)

| Input | W-2 box | Goes to | Source |
|---|---|---|---|
| New York State tax withheld | box 17 (state "NY") | IT-201 line 72 / IT-203 line 62 | S27 |
| New York City tax withheld | box 19 with box 20 locality "NYC" (local wages box 18) | IT-201 line 73 / IT-203 line 63 | S27 |
| Yonkers tax withheld (resident surcharge or nonresident earnings tax) | box 19 with box 20 locality "Yonkers" | IT-201 line 74 / IT-203 line 64 | S27 |

A W-2 can carry both localities (Locality a and b) [S27]. Withholding is a payment; it does not change any tax line.

## Implementation notes (computation order; whole dollars per S1 rounding rule: under 50 cents down, 50 cents or more up)

New York City full-year resident, per return (MFS: each spouse's own return):

1. `nyc_ti = NYS line 38` (taxable income after the NY standard or itemized deduction and $1,000 per dependent). No
   Charitable Gifts Trust Fund input, so no worksheet.
2. `line47a`:
   - if `nyc_ti < 65,000`: table value = `round_half_up(sched(mid))` where `mid` is the midpoint of the table band that
     contains `nyc_ti` and `sched` uses the published whole-dollar bases (369 / 858 / 1,813; 665 / 1,545 / 3,264; 443 /
     1,030 / 2,176). Bands: [0,18), [18,25), [25,50), [50,100), then $50 bands "At least / But less than" up to 65,000.
     Verified 2025, 0 mismatches in 3,906 cells. 2026: same method assumed (no table published).
   - else: `round_half_up(sched(nyc_ti))`, same bases. Status columns: Single and MFS use the Single schedule; MFJ (and
     qualifying surviving spouse) the MFJ schedule; HOH its own.
   - No recapture, no flat rate, no AGI condition.
3. `line48` household credit from tables 4 / 5 / 6 using FAGI (IT-201 line 19); 0 if the filer can be claimed as a
   dependent. MFS uses combined FAGI of both spouses and the printed half amounts.
4. `line49 = max(0, line47a - line48)`; `line52 = line49` (lines 50, 51 out of scope); `line53 = 0` (no UBT or
   accumulation distributions in scope); `line54 = max(0, line52 - line53)`.
5. Refundable NYC credits:
   - `line69` = 63 (Single, MFS, HOH) or 125 (MFJ) if `FAGI - IRA distributions <= 250,000` and not a dependent.
   - `line69a`: if `nyc_ti <= 500,000` and not a dependent: `nyc_ti <= T1 ? 0.00171 x nyc_ti : base + 0.00228 x (nyc_ti -
     T1)` with (T1, base) = (12,000, 21) Single/MFS, (21,600, 37) MFJ, (14,400, 25) HOH; round to whole dollars.
   - NYC EIC = round(federal EIC x rate(NYAGI)), rate per A2d; the ramp term `round4((NYAGI - k) x 0.00002)` is rounded to
     4 decimals before subtracting.
   - NYC care credit (2025) = round(NYS care credit x round4(min(1, under4_expenses / all_expenses)) x pct(FAGI)), pct per
     A2e, 0 if FAGI > 30,000 or no child under 4. 2026: base is the new state credit under 606(c-2); percentage table
     assumed unchanged (unverified).
   - Elimination credit: if dependents >= 1, investment income <= 10,000, `line54 > 0`: `excess = max(0, FAGI -
     threshold(status, dependents))`; if `excess > 5,000` then 0; `pct = round4((5,000 - excess) / 5,000)`; `base =
     line54 - NYC care credit (refundable part) - NYC EIC`; if `base <= 0` then 0; credit = round(base x pct).
6. City total in tax: `line58 = line54 (+ line55 or line56 for Yonkers items)`; all NYC refundable credits go to payments
   (lines 64 part, 69, 69a, 70, 70a), not netted against line 54 except inside the elimination credit formula.
7. Do not apply the NYS resident credit (IT-112-R) to any city line.

Yonkers full-year resident (IT-201):

8. After the state return is final through line 46: `m = line46 - (ESCC + NYS care credit + NYS EIC)` for in-scope items
   (lines c, f, g, i, k are 0 in scope; h is 0 for a Yonkers resident). `line55 = round(m x 0.1675)` when `line46 > 0`;
   if `line46 <= 0`, line 55 is not completed (0). Negative `m` with positive line 46: see open question 3.
9. Yonkers residents do not compute the Y-203 earnings tax on their own Yonkers wages (they are residents).

Anyone not resident in Yonkers with Yonkers wages (per person, not per return):

10. `y3b = yonkers_wages` (in-scope: wages only, no START-UP NY, no self-employment).
11. `excl = 3,000 if y3b <= 10,000; 2,000 if y3b <= 20,000; 1,000 if y3b <= 30,000; else 0` (12 months).
12. `y5 = max(0, y3b - excl)`; `tax = round(y5 x 0.005)`.
13. Cap: `tax = min(tax, Yonkers surcharge the person would owe as a Yonkers resident)` (S23). For a New York State resident
    this is 16.75% of their own net state tax computed as in step 8. For a New Jersey resident it needs a full resident-style
    IT-201 computation (see open question 4).
14. MFJ: sum the two spouses' Y-203 taxes onto IT-201 line 56 or IT-203 line 53.
15. NJ resident: add the Yonkers tax to box 9a of the Schedule NJ-COJ that carries the same wages (one schedule if New York
    State and Yonkers tax the same wage amount, otherwise split as in GIT-3W example 9).

## Worked checks (official or arithmetic from official inputs)

| # | Case | Expected | Basis |
|---|---|---|---|
| 1 | MFJ 2025, NYC taxable income 38,275 | line 47a = 1,292 | Official (S2 example) |
| 2 | Single 2025, NYC TI 64,960 | 2,393 | Official table row 64,950-65,000 (S2) |
| 3 | MFJ 2025, NYC TI 64,960 / HOH 64,960 | 2,308 / 2,369 | Official table row (S2) |
| 4 | Single 2025, NYC TI 100,000 | 1,813 + 0.03876 x 50,000 = 3,751 | Arith from S1 schedule |
| 5 | MFJ 2025, FAGI 16,000, 2 dependents | household credit = 25 x 4 = 100 | Official table 5 row 15,000-17,500, column 4 |
| 6 | MFS 2025, combined FAGI 16,000, 2 dependents | 50 | Official table 6 row 15,000-17,500, column 4 |
| 7 | MFJ 2025, NYC TI 100,000 | school rate reduction = 37 + 0.00228 x 78,400 = 215.75, 216 | Arith from S1 |
| 8 | NYAGI 16,000, federal EIC 4,000 | rate = 0.25 - round4(1,001 x 0.00002 = 0.02002) = 0.25 - 0.0200 = 0.23; NYC EIC = 920 | Arith from S3 |
| 9 | FAGI 25,100, NYS care credit 1,000, all expenses for children under 4 | NYC care = 1,000 x 1.0000 x 0.735 = 735 | Arith from S4 |
| 10 | MFJ 2025, 2 dependents, FAGI 48,000, line 54 = 1,200, no NYC EIC or care credit | excess 1,650; pct = 3,350 / 5,000 = 0.6700; credit = 804 | Arith from S5 |
| 11 | Yonkers resident, line 46 = 2,000, NYS EIC 300, ESCC 330 | m = 1,370; line 55 = round(229.475) = 229 | Arith from S1 worksheet |
| 12 | Nonresident, Yonkers wages 25,000 | exclusion 1,000; tax = 120 | Arith from S23 |
| 13 | Nonresident, Yonkers wages 30,000 / 30,001 | 145 / round(150.005) = 150 | Arith from S23 (exclusion stops "over $30,000") |
| 14 | Nonresident, Yonkers wages 2,500 | exclusion 3,000; tax 0 | Arith from S23 |

## Open questions and unverified items

1. **No 2026 New York forms.** As of 2026-12-10, every 2026 path tried returned HTTP 404: it201_2026_fill_in.pdf,
   it201i_2026.pdf, it215(i)_2026, it216(i)_2026, it270(i)_2026, it360_1(i)_2026, y203(i)_2026, it2_2026_fill_in.pdf,
   tax-tables/2026.htm, html-instructions/2026/it/it201i-2026.htm, legal/2026/pit-changes.htm. The current-forms page is
   "Updated: July 8, 2025" and serves the 2025 IT-201. Everything in the 2026 columns is from statute, the 2026 budget bill
   text, or 2026 withholding publications.
2. **2026 city rates rest on statute plus an assumed city local law.** Tax Law 1304(a) Table A has no end date and 1304-B
   authorizes the 14% additional tax for years beginning before 2030, but Administrative Code 11-1701 and 11-1704.1 (the
   city's own imposition) could not be fetched (403). The 1304 and 1304-B pages show a 2026-06-12 revision whose content was
   not identified; the 2026 revenue bill text does not touch either section.
3. **Negative Yonkers worksheet line m.** The worksheet does not say "if zero or less, enter 0" on line m, and line 55 is a
   tax line. Recommended: floor line 55 at 0 (a surcharge on net state tax), but no official text says so.
4. **Yonkers earnings tax cap for New Jersey residents.** Y-203-I caps the tax at the resident surcharge "Use the
   instructions for Form IT-201 to figure your tax liability as a Yonkers resident". For an NJ resident that means a
   hypothetical IT-201. Unclear whether the hypothetical includes the resident credit for tax paid to New Jersey (line 41)
   and refundable credits. Recommended: compute the hypothetical IT-201 Yonkers worksheet with the same inputs, including
   line 41 as if the NJ tax were "another state" tax; flag the result. For a typical earner the cap does not bind (0.5% of
   wages is far below 16.75% of state tax), but it binds for low-income families whose refundable state credits wipe out
   net state tax.
5. **Elimination credit base differs between law and form.** Law: "the tax otherwise due under this article ... reduced by
   all the credits permitted by this article". Form IT-270: line 54 minus only the NYC care credit and NYC EIC; the NYC
   school tax credits (lines 69, 69a) are not subtracted. Recommended: follow the form (it is how returns are processed),
   note the difference.
6. **2026 elimination credit thresholds are not published.** The derived values in A2f assume CPI-U U.S. city average,
   not seasonally adjusted, and do not apply any rounding (the law states none). The Department may round (for example to
   the dollar) when it publishes the 2026 IT-270-I.
7. **Elimination credit dependent test.** Law: "entitled to a deduction ... under subsection (c) of section one hundred
   fifty-one" (the federal dependency exemption, whose amount is zero through 2025 and permanently under current federal
   law); form: "claiming at least one dependent on Form IT-201, item H". Recommended: use "at least one dependent listed".
8. **MFS and the elimination credit thresholds.** The law groups MFS with Single and HOH. Whether each MFS spouse uses only
   their own dependents and own FAGI is not stated beyond "your FAGI" and "dependents claimed". Recommended: per return.
9. **School tax credit (both parts) and household credit for 2026.** The household credit is in Tax Law 1310(d) with no end
   year (S12). The school tax credits' current legal basis (Administrative Code, and state law funding) was not read; the
   2026 amounts are assumed equal to 2025.
10. **NYC care credit 2026 percentage table and FAGI limit.** Administrative Code 11-1706(e) beyond its amended opening
    paragraph was not read. Assumed unchanged.
11. **NYC EIC for MFS.** Federal EIC for MFS exists only under the separated-spouse rule; IT-215 lets an MFS couple divide
    the NYC EIC "in any manner". Not modeled beyond giving each MFS return its own federal EIC.
12. **Chapter number of the 2026 budget bill.** That S.9009-C / A.10009-C became Chapter 59 of the Laws of 2026 comes only
    from non-official summaries seen in search results; the bill text itself was read.
13. **School tax credit "income" for MFS.** "your income" for the $250,000 test is not defined per spouse for MFS.
    Recommended: the filer's own FAGI minus own IRA distributions.
14. **NJ-COJ "income actually taxed" by Yonkers.** Whether the Y-203 exclusion ($1,000 to $3,000) reduces the income
    "actually taxed" by Yonkers (making it a different amount from the New York wages, which would force two schedules) or
    is like an exemption ("before deducting personal exemptions") is not stated. Recommended: treat line 3b (before the
    exclusion) as the Yonkers-taxed income, so one schedule when it equals the NY-source wages.
15. **Statute quotes are excerpts.** All nysenate.gov text came through a tool limited to 125-character excerpts; the
    exact full section text of 620, 801, 802, 1304, 1304-B, 1310, 1321, 1323 and 1340 was not reproduced.
16. **NYC payroll tax on employees**: "none found" (section A4), not proven absent.

## New sources

| Id | Issued by | Title | Tax year | URL |
|---|---|---|---|---|
| IT201-25 | NY Dept. of Taxation and Finance | Form IT-201 (2025), resident return | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it201_2025_fill_in.pdf |
| IT201I-25 | NY Dept. of Taxation and Finance | Instructions for Form IT-201 (2025), incl. NYC rate schedule p.40 and Yonkers worksheet | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it201i_2025.pdf |
| NYCTT25 | NY Dept. of Taxation and Finance | 2025 New York City Tax Table (IT-201 filers), HTML | 2025 | https://www.tax.ny.gov/pit/file/tax-tables/it201i-2025.htm |
| IT215I-25 | NY Dept. of Taxation and Finance | Instructions for Form IT-215 (2025), NYC EIC Worksheet C and rate table | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it215i_2025.pdf |
| IT216I-25 | NY Dept. of Taxation and Finance | Instructions for Form IT-216 (2025), NYC care credit Worksheet 2 and limitation table | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it216i_2025.pdf |
| IT270-25 | NY Dept. of Taxation and Finance | Form IT-270, NYC Income Tax Elimination Credit (2025) | 2025 | https://www.tax.ny.gov/pdf/current_forms/it/it270_fill_in.pdf |
| IT270I-25 | NY Dept. of Taxation and Finance | Instructions for Form IT-270 (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it270i_2025.pdf |
| NYC-ELIM-WEB | NY Dept. of Taxation and Finance | New York City income tax elimination credit (web page) | 2025 | https://www.tax.ny.gov/pit/credits/new-york-city-income-tax-elimination-credit.htm |
| NYC-CREDITS-WEB | NY Dept. of Taxation and Finance | New York City credits (web page) | current | https://tax.ny.gov/pit/credits/new_york_city_credits.htm |
| NY-PITCHG-25 | NY Dept. of Taxation and Finance | Summary of 2025 corporation tax and personal income tax changes | 2025 | https://www.tax.ny.gov/legal/2025/pit-corp-changes.htm |
| NY-CH59-26 | NY Legislature | S.9009-C / A.10009-C (2026 budget revenue bill), Part A | 2026 | https://legislation.nysenate.gov/pdf/bills/2025/A10009C |
| NYTL620 | NY Senate (statute) | Tax Law 620, resident credit | current text | https://www.nysenate.gov/legislation/laws/TAX/620 |
| NYTL802 | NY Senate (statute) | Tax Law 801 and 802, MCTMT imposition and pass-through ban | current text | https://www.nysenate.gov/legislation/laws/TAX/802 |
| NYTL1304 | NY Senate (statute) | Tax Law 1304, city rate of tax | current text | https://www.nysenate.gov/legislation/laws/TAX/1304 |
| NYTL1304B | NY Senate (statute) | Tax Law 1304-B, city additional tax | current text | https://www.nysenate.gov/legislation/laws/TAX/1304-B |
| NYTL1310 | NY Senate (statute) | Tax Law 1310, city credits | current text | https://www.nysenate.gov/legislation/laws/TAX/1310 |
| NYTL1321 | NY Senate (statute) | Tax Law 1321 and 1323, Yonkers resident surcharge and net state tax | current text | https://www.nysenate.gov/legislation/laws/TAX/1321 |
| NYTL1340 | NY Senate (statute) | Tax Law 1340, Yonkers nonresident earnings tax | current text | https://www.nysenate.gov/legislation/laws/TAX/1340 |
| TSB-M-14(4)I | NY Dept. of Taxation and Finance | Increase in the Rate of the Yonkers Resident Income Tax Surcharge | 2014 onward | https://www.tax.ny.gov/pdf/memos/income/m14_4i.pdf |
| IT112RI-25 | NY Dept. of Taxation and Finance | Instructions for Form IT-112-R (2025) and form | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it112ri_2025.pdf |
| NY-NR-FAQ | NY Dept. of Taxation and Finance | Nonresident and part-year resident FAQs | current | https://www.tax.ny.gov/pit/file/nonresident-faqs.htm |
| NY-RESCRED-WEB | NY Dept. of Taxation and Finance | Resident Credit (web page) | current | https://www.tax.ny.gov/pit/credits/resident_credit.htm |
| IT2-25 | NY Dept. of Taxation and Finance | Form IT-2 (2025), Summary of W-2 Statements | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it2_2025_fill_in.pdf |
| IT203-25 | NY Dept. of Taxation and Finance | Form IT-203 (2025) and IT-203-I line 53 (already listed as IT-203 / IT-203-I) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf |
| NYS50TNYC | NY Dept. of Taxation and Finance | NYS-50-T-NYC (1/26), New York City withholding tables | 2026 | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nyc.pdf |
| BLS-CPIU | U.S. Bureau of Labor Statistics | CPI-U, U.S. city average, all items, NSA (CUUR0000SA0), API | 2023 to 2025 | https://api.bls.gov/publicAPI/v1/timeseries/data/ |

Already in `docs/sources.md` and re-fetched for this file: Y203-25, Y203I-25, IT215-25, IT-216, NYS50TY, MTA-305-I,
MCTMT, GIT-3W, I-2025, I-2026, NY-CH59-25 (A3009C), NYTT25-IDX.
