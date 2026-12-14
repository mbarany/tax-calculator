# 30. W-4 helper: design options

Prepared 2026-12-12. The question: how could the page tell each person what to put on Form W-4 (federal), IT-2104 (New York State, New York City, Yonkers) and NJ-W4 (New Jersey) so that the year ends near zero owed, including when income changes during the year? Every rule cited here is quoted, with its URL and page, in `research/29` (source ids W1 to W14, N1 to N13, J1 to J7). This file adds no new official numbers. Sizes are rough estimates, marked as such.

## Answer in brief

- **Recommend design A ("balance only") first.** It uses the IRS's own mid-year method (Publication 505 Worksheet 1-5, W7 page 18) for every tax the page already computes: the year's tax from the existing engine, minus withholding to date, minus withholding still to come at today's rate, divided by paychecks left. Its inputs come straight off a pay stub, so it needs no employer tables and is right whatever method the employer uses.
- **Design B ("simulate the employer")** computes each paycheck's withholding from the forms (Pub 15-T Worksheet 1A, NYS-50-T, NJ tables). It can answer "what if I check the Step 2 box" but needs the forms' current entries and the employer's method, and has many more numbers to keep per year.
- **Design C (hybrid)**: A for the answer, B's federal part only as a check of the user's per-paycheck number and to offer the Step 2 checkbox for next year. Recommended as the second step, if the owner wants it.
- Income changes are handled by keeping `salary` as the whole-year total and adding new, optional pay-stub fields (year to date plus per paycheck times paychecks left). No existing field changes meaning; the export format only gains fields.
- Today (2026-12-12) a new form most likely misses 2026 (a new W-4 is due to take effect only "no later than the start of the first payroll period ending on or after the 30th day", W5 page 26). For the rest of 2026 the useful answer is an estimated payment by January 15, 2027. The helper's real use is next year, which needs 2027 support in the calculator (2027 withholding documents are already posted: `research/29` "Sources").

## What the page has today (from `docs/spec.md` and `docs/export-format.md`)

- Input `spouses[i].salary`: "Gross annual salary" (spec section 2); export `you.salary`: "Yearly salary before deductions".
- Input `spouses[i].withheld.fed/.ny/.nj/.nyc/.yonkers`; export `withheld.*`: "Yearly totals for the household from the last pay stubs" (joint: on `spouses[0]`; separate: also `spouse.withheld.*`).
- Output `fed_balance`, `ny_balance`, `nyc_balance`, `yonkers_balance`, `nj_balance` = tax minus withholding, positive means owed (spec section 10); `fed_addl_medicare_withheld`.
- So the engine already does the hard half (the year's tax). A helper needs only what has been and will be withheld, and the paychecks left.

## Design A: balance only (the Publication 505 method)

**Official method.** Pub 505 Worksheet 1-5 (W7 page 18): "1. Enter your projected tax for 2026 ... 2. Enter your total federal income tax withheld to date ... 3a. For each source of wages, multiply the amount of federal income tax now being withheld each payday by the number of paydays remaining ... 4. Add lines 2, 3a, and 3b ... 5. ... subtract ... 6. Divide line 5 by the number of paydays ... remaining". Increase: line 6 added to the previous Step 4(c). Decrease: "line 6 ... multiplied by the total number of paydays in 2026" added to Step 3. The IRS estimator projects withholding the same way (W11). For New York and New Jersey no document read gives a mid-year worksheet; the same arithmetic is applied to their dollar lines (IT-2104 lines 3 to 5 "additional withholding per pay period", N1; NJ-W4 line 5 "additional withholdings you want deducted from each pay", J1). That transfer is a design choice, not an official New York or New Jersey method, and is stated as such on the page.

**Inputs, per working person** (all optional; nothing changes until they are filled):

| Input | From |
|---|---|
| How often paid: weekly, every two weeks, twice a month, monthly | pay stub |
| Paychecks left this year | the person (calendar) |
| Pay to date (gross) and pay per paycheck now | pay stub |
| Withheld to date, per tax shown on the stub (federal, New York State, New York City, Yonkers, New Jersey) | pay stub |
| Withheld per paycheck now, per tax | pay stub |
| Optional: a bonus still to come and its expected withholding | the person |

**Outputs, per person and form line:**

| Form | Line | Number |
|---|---|---|
| W-4 | Step 4(c) | previous 4(c) + shortfall ÷ paychecks left (shortfall placed on the jobs the owner chooses, see decision 3) |
| W-4 | Step 3 (only when over-withheld) | previous Step 3 + (excess ÷ paychecks left) × all paychecks in the year (W7 page 18) |
| IT-2104 | line 3 (state), line 4 (city), line 5 (Yonkers) | shortfall ÷ paychecks left, per pay period, "under special agreement with your employer" (N1) |
| IT-2104 | lines 1 and 2 (only when over-withheld) | a count of extra allowances; each adds Table C's one-exemption amount to the period's deduction (N5 page 14), see "Refunds" |
| NJ-W4 | line 5 | shortfall ÷ paychecks left |
| NJ-W4 | line 4 (only when over-withheld) | extra allowances, each worth the NJ-WT per-period value (J2 page 24) |
| Any | estimated payment | when too few paychecks remain for a new form to take effect: the shortfall, by January 15 of next year (W7 page 25; N13; J6) |

Plus, for each tax: projected year withholding, the projected balance, and the safe-harbour minimum (decision 4).

**Accuracy limits.**
- Assumes each remaining paycheck withholds what the latest one did. A raise not yet in the paycheck, a bonus, or a mid-year W-4 change makes that wrong unless entered (the optional bonus row).
- Assumes the new form takes effect for every paycheck counted as left. With the 30-day rule (W5 page 26) the person must count only the paychecks after the form takes effect; the page should say so next to the field.
- The year's tax comes from the engine, so it carries every limit of the engine (`docs/verification.md`); 2026 New York values are provisional (`docs/decisions.md`).
- Over-withholding in New York cannot be reduced by a dollar amount: IT-2104 has no dollar decrease line, only allowances (N1). The page can only give a whole number of allowances, so a refund remains.

**How to verify.**
- Pub 505 example as a test vector: "$4,459 ÷ 49 remaining paydays" gives "$91" (W7 page 5).
- Both implementations (engine and `tests/reference/ref.py`) compute the same new keys from `docs/spec.md`, checked by `tests/diff/`.
- The two worked examples below, as fixed vectors.
- End-to-end: setting `withheld.*` to the projected total plus the new per-paycheck amount times paychecks left must give a balance within the rounding of 0 (checked below for both examples with the engine).

**Rough size (estimate).** Spec section and decisions: 1 day. Engine: about 150 lines (one pure function over existing outputs, no PARAMS changes apart from pay periods per year). Reference: the same. Page: one collapsible section per person, about 300 lines with plain-words text and warning rewrites. Tests: vectors plus diff generator plus e2e, about 300 lines.

## Design B: simulate the employer

**Official method.** Federal: Pub 15-T Worksheet 1A, annual percentage tables (W3 pages 10 and 12; W4 pages 9 and 11), supplemental flat 22% (W5 page 24). New York State: NYS-50-T-NYS Method II, Table A and the per-period or annual schedule (N5 pages 14 to 19), Method III above 1,077,550 / 2,155,350. New York City: NYS-50-T-NYC (N6 pages 24 to 27). Yonkers: 16.75% of the state amount for residents; 0.50% after the exclusion for nonresidents (N7 pages 16, 24, 25). New Jersey: NJ-WT allowance values and the Rate A to E tables (J2 page 24; J3). Tables transcribed in `tests/oracle-data/withholding-*.json`.

**Inputs, per working person:** everything in A except the per-paycheck withheld amounts, plus the current form entries:

| Form | Fields |
|---|---|
| W-4 | Step 1(c) status, Step 2 box, Step 3, Step 4(a), 4(b), 4(c), form year (2019 or earlier uses other lines) |
| IT-2104 | status box (single or head of household, married, married at the higher single rate), line 1 and line 2 allowances, lines 3 to 5 |
| NJ-W4 | line 2 status, line 3 letter, line 4 allowances, line 5 |
| IT-2104.1 | percentage of services in New York State and in Yonkers (nonresidents working partly elsewhere) |

**Outputs:** per paycheck withholding for each tax under the current forms (to compare with the pay stub), the year's projected withholding, and the same new-form numbers as A. Also what-ifs A cannot answer: "both check the Step 2 box", "use IT-2104 Part 5" (needs the charts, not transcribed, `research/29` item 6), "NJ-W4 rate letter C instead of B".

**Accuracy limits.**
- The employer picks the method (percentage or wage bracket, rounding to the dollar or not, flat 22% or aggregate for bonuses; W3 pages 9 and 13; W5 page 24). B reproduces one choice; pay stubs may differ by cents each period or, for bonuses, by much more.
- New York's "married, but withhold at higher single rate" mapping and Yonkers line 5 for nonresidents are not stated in the documents (`research/29` unverified items 3, 4).
- NYS-50-T column 5 amounts are printed, not derivable (JSON note), so the tables must be stored per pay period or as printed annual lines, every year.
- 401(k), health premiums and other pre-tax amounts change federal and state taxable wages differently per paycheck; B must take "taxable wages this period", not gross.
- Every year adds about 60 table rows per jurisdiction to PARAMS, each needing a quote and an audit line (hard rule 1).

**How to verify.** Official worked examples: NYS-50-T-NYS "$12.43 + $246.08 = $258.51" (N5 page 16); NYS-50-T-NYC "$95.63 + $93.17 = $188.80" (N6 page 27); Pub 15 bonus examples (W5 page 24). Continuity checks in the JSON files. `python-taxes` 0.7.0 covers 2023 to 2025 federal only by its own description (not run). The IRS estimator by hand.

**Rough size (estimate).** PARAMS for federal, New York State, City, Yonkers and New Jersey withholding tables: about 400 lines per year with comments. Engine and reference: about 400 lines each. Page: three form panels per person, about 600 lines. Tests: about 600 lines plus audit entries. Three to four times A.

## Design C: hybrid

A computes the answer. B's federal part only (Worksheet 1A, one table per status, two sets) is added to:
1. check the per-paycheck federal amount typed from the stub against the W-4 entries ("your stub shows 386.15; the W-4 you described gives 386.15"), and
2. offer the Step 2 checkbox comparison for next year's W-4 for two-earner couples.

New York and New Jersey stay on A. Size (estimate): A plus about 120 lines of PARAMS a year and about 150 lines of engine and reference each.

## Income that changes during the year (all designs)

Principle: no existing input changes meaning. `salary` stays "Gross annual salary" for the whole year. The helper adds new fields and, at most, offers to fill `salary` and `withheld.*` when the person asks.

| Situation | How it is entered | What the engine sees |
|---|---|---|
| Raise from a date | pay to date (from the stub) + new pay per paycheck × paychecks left | `salary` = that sum (the person accepts the "use this as the year's salary" button, or types it) |
| Bonus still to come | optional bonus amount and its expected withholding per tax | added to the year's pay and to projected withholding |
| Job ended or starts later | paychecks left = 0, or the new job as that person's rest-of-year pay | the same sum |
| A second job for one person | not supported by the page today (one job per person); outside the helper's scope | |
| Withholding already changed mid-year | the per-paycheck numbers from the newest stub | projected = to date + new per paycheck × left |

Proposed new export fields (format stays 1, added fields only, `docs/export-format.md` rule 2), per person, all optional, default empty:

| Field | Type | Meaning |
|---|---|---|
| `you.paystub.frequency` | `"weekly"`, `"biweekly"`, `"semimonthly"`, `"monthly"` | How often paid (52, 26, 24, 12 per year, W3 page 10) |
| `you.paystub.checksLeft` | integer | Paychecks still to come this year, counting only those after a new form would take effect |
| `you.paystub.payToDate` | money | Gross pay so far this year |
| `you.paystub.payPerCheck` | money | Gross pay on each remaining paycheck |
| `you.paystub.bonusLeft` | money | A bonus still to come |
| `you.paystub.withheldToDate.fed`, `.ny`, `.nyc`, `.yonkers`, `.nj` | money | Year-to-date withholding on the stub |
| `you.paystub.withheldPerCheck.fed`, `.ny`, `.nyc`, `.yonkers`, `.nj` | money | Withholding on the latest regular paycheck |
| `you.paystub.bonusWithheld.fed`, ... | money | Expected withholding on the bonus |
| `you.paystub.w4.*`, `.it2104.*`, `.njw4.*` | | Design B or C only: the form entries listed above |

The same under `spouse.`. `withheld.*` keeps its meaning (yearly total). Projected total = `withheldToDate` + `withheldPerCheck` × `checksLeft` + `bonusWithheld`; whether this fills `withheld.*` automatically is decision 2. For a joint return the household `withheld.*` is the sum of both people's projections (it sits on `spouses[0]`, spec section 2).

## Hard cases, each with its official rule

1. **Two earners.** Federal: Step 2 on both W-4s, or Step 2(b) result in 4(c) of the highest paying job, or both check the box (W1 page 1); the extra from Worksheet 1-5 can go on one job or be split (W7 page 5); the estimator puts all of it on the highest paying job (W11). New York: combined wages of $107,650 or more use Part 5 and line 3, "Only one spouse should request the additional withholding" (N2 pages 2 and 5). New Jersey: the NJ-W4 wage chart picks a rate letter for "the inclusion of other wages" (J1). Design A puts the shortfall on one job per decision 3.
2. **Married filing separately.** Each spouse has their own return (`returns` per spouse in the engine) and their own balance; W-4 Step 1(c) "Single or Married filing separately" uses the single tables (W1; W3 page 12); NJ-W4 box 3 means Rate A (J1). The helper works per return and uses `spouse.withheld.*` (export format). Federal safe harbour threshold is $75,000 AGI for the 110% rule (W9 page 1).
3. **Refunds (over-withheld).** Federal: Step 3 grows by the excess per remaining payday times all paydays in the year (W7 page 18); the estimator offers Step 3 in multiples of $500 (W11). New York: only allowances; an extra allowance reduces a twice-monthly paycheck's deduction base by 41.65 (Table C, N5 page 14), so the tax by 41.65 × the line's rate (for example 41.65 × 0.0425 = 1.77 a paycheck for the city). New Jersey: line 4 allowances, 41.60 a twice-monthly paycheck each (J2 page 24). The page should show the count and the refund that remains.
4. **Living in New Jersey, working in New York.** New York withholds on all wages when all work is in New York (N11 part I). New Jersey need not withhold if the person works "totally outside New Jersey" and New York's withholding "equal or exceed[s]" New Jersey's; otherwise New Jersey withholds "in addition" (J2 page 8). NJ-165 does not apply (J4). The New Jersey balance after the credit for New York tax is usually 0 or small; the helper should show it but not ask for NJ-W4 changes when it is under the $400 no-interest line (J5).
5. **New York City and Yonkers.** IT-2104 line 2 (city allowances), line 4 (city extra), line 5 (Yonkers extra) (N1). Yonkers resident withholding is 16.75% of the state amount (N7; N11 part H), so a state change moves it too; design A sees that only from the next stub. Yonkers nonresident earnings tax is 0.50% after an exclusion (N7 page 25); whether line 5 applies to it is not stated (`research/29` item 4), so the page should say "ask your employer".
6. **Non-working spouse.** No form for them. Joint: W-4 Step 2 does not apply (it is for two jobs or a working spouse, W1); IT-2104 married with the worksheet; NJ-W4 box 2 with Rate B. All extra goes on the working spouse.
7. **Few paychecks left.** A new form takes effect "no later than the start of the first payroll period ending on or after the 30th day" (W5 page 26); the employer may apply it sooner. Count only paychecks after that. When none remain: estimated payment (1040-ES, IT-2105, NJ-1040-ES) by January 15 (W7 page 25; N13; J6). Withholding counts as paid evenly over the year (W9 page 4; N12; J5) but an estimated payment counts on its date, so a late estimated payment can still leave an earlier-quarter penalty that extra withholding would not; and you "can't give your employer a payment to cover federal income tax withholding ... for past pay periods" (W7 page 5).
8. **December.** Federal: "If you file your 2026 Form 1040 ... by January 31, 2027, and pay the rest of the tax you owe, you don't need to make the payment due on January 15, 2027" (W7 page 25). After a mid-year change, "give to your employer a new Form W-4 in January" (W7 page 18), because a 4(c) sized for six paychecks is far too much for a full year. The helper must say this whenever it gives a mid-year number.
9. **2026 forms not published.** All 2026 withholding documents exist (`research/29`). Not published: 2026 Form 2210 instructions, IT-2105.9-I and NJ-2210 (safe harbours quoted from Pub 505 2026, IT-2105-I 2026 and the 2025 NJ-2210), and several 2026 New York return forms (`docs/decisions.md`), so the 2026 New York tax and therefore the New York shortfall are provisional. The helper inherits the existing "provisional" warning.
10. **Next year's forms.** A form handed in now for 2027 is figured with 2027 tables; the calculator supports 2025 and 2026 only. A 2027 helper needs 2027 added (`docs/how-to/add-a-year.md`); the 2027 Pub 15-T is posted, most 2027 return values are not.
11. **Bonuses.** Federal flat 22% or aggregate, 37% above $1 million (W5 pages 23 and 24); New York State 11.70%, City 4.25%, Yonkers 1.95975% / 0.50% (N5, N6, N7 page 3); New Jersey has no flat rate (J2 page 11). The employer chooses, so design A asks for the bonus's expected withholding rather than guessing.
12. **Additional Medicare Tax.** Employers withhold 0.9% over $200,000 per job whatever the W-4 says; the engine already has `fed_addl_medicare_withheld`. The helper adds it to projected federal withholding.
13. **Extra larger than the paycheck.** No document read sets an order or a limit (`research/29` item 9). The page should warn when the per-paycheck extra plus current withholding exceeds a set share of pay per paycheck (owner decision 7).

## Worked example 1: New Jersey couple, both working in New York (2026)

Household: joint, home New Jersey. You: $120,000 a year, paid every two weeks (26). Spouse: $80,000 a year, paid twice a month (24). Both W-4s: Step 1(c) married filing jointly, Step 2 box not checked, Steps 3 and 4 blank. Both IT-2104s: married, 0 allowances. No NJ-W4 withholding (all work in New York). The date: you have had 20 paychecks with 6 left; your spouse 18 with 6 left. All work days in New York.

Per-paycheck pay: 120,000 ÷ 26 = 4,615.38; 80,000 ÷ 24 = 3,333.33 (to the cent).

**Design B: what each paycheck withholds now** (in A these numbers come off the stub; B computes them).

Federal, Worksheet 1A (W3 page 10), joint standard table (W3 page 12):
- You: 1c = 4,615.38 × 26 = 119,999.88; 1g = 12,900; 1i = 107,099.88. Row "$44,100 $120,100 $2,480.00 12%": 2,480 + 0.12 × (107,099.88 − 44,100) = 10,039.99; ÷ 26 = **386.15**.
- Spouse: 1c = 3,333.33 × 24 = 79,999.92; 1i = 67,099.92; 2,480 + 0.12 × (67,099.92 − 44,100) = 5,239.99; ÷ 24 = **218.33**.

New York State, Method II, married (N5 Table A page 14: "Biweekly ... Married 305.80", "Semimonthly ... Married 331.25"):
- You, biweekly married line (N5 page 19): "7 4,140 6,063 4,140 0.0707 225.19". 4,615.38 − 305.80 = 4,309.58; (4,309.58 − 4,140) × 0.0707 = 11.99; + 225.19 = **237.18**.
- Spouse, semimonthly married line (N5 page 19): "4 579 3,360 579 0.0540 24.42". 3,333.33 − 331.25 = 3,002.08; (3,002.08 − 579) × 0.0540 = 130.85; + 24.42 = **155.27**.

New Jersey check (J2 page 8: no New Jersey withholding needed when New York's equals or exceeds it). NJ-W4 box 2 with line 3 blank is Rate B (J2 page 24); Rate B annual (J1 page 2): you 1,830 + 6.1% × (120,000 − 80,000) = 4,270 against New York 237.18 × 26 = 6,166.68; spouse 1,830 + 6.1% × 0 = 1,830 against 155.27 × 24 = 3,726.48. Both exceed, so no New Jersey withholding is required.

**Design A: the helper's numbers.**

| Line | Federal | New York State |
|---|---|---|
| 1. Year's tax (this calculator, 2026, joint, $199,999.80 wages) | 26,340 | 10,666 (provisional) |
| 2. Withheld to date: you 20 × 386.15 + spouse 18 × 218.33 | 7,723.00 + 3,929.94 = 11,652.94 | 20 × 237.18 + 18 × 155.27 = 4,743.60 + 2,794.86 = 7,538.46 |
| 3a. Still to come: 6 × (386.15 + 218.33) | 3,626.88 | 6 × (237.18 + 155.27) = 2,354.70 |
| 4. Projected withholding | 15,279.82 | 9,893.16 |
| 5. Shortfall | 26,340 − 15,279.82 = 11,060.18 | 10,666 − 9,893.16 = 772.84 |
| 6. Per remaining paycheck (6) | 1,843.36, rounded up to **1,844** | 128.81, rounded up to **129** |
| Form line (all on your job, the higher paying one) | W-4 Step 4(c): 0 + 1,844 | IT-2104 line 3: 129 |

Federal year tax by hand: taxable income 199,999.80 − 32,200 = 167,799.80, which the engine rounds to 167,800; joint schedule (`research/14`): 11,600 + 22% × (167,800 − 100,800) = 26,340. New York's 10,666 is the engine's IT-203 result (not hand-checked here; 2026 New York forms not published).

Check with the engine (`computeTaxes`, 2026, joint, New Jersey home, salaries 119,999.88 and 79,999.92): with federal withheld 15,279.82 the federal balance is 11,060 and with New York withheld 9,893.16 the New York balance is 773, matching line 5. Adding 6 × 1,844 = 11,064 gives a refund of about 4; adding 6 × 129 = 774 gives a refund of about 1. New Jersey: tax 8,570 before credits, credit for New York tax 8,570, balance 0, so nothing to change.

Your paycheck after the change: federal 386.15 + 1,844 = 2,230.15 and New York 237.18 + 129 = 366.18 out of 4,615.38 gross, before Social Security, Medicare and New York disability and family leave. Pub 505's January note applies: in January the 4(c) of 1,844 must come off.

**Design B what-if: both check the Step 2 box.** Checkbox joint table (W3 page 12) row "$66,500 $121,800 $5,800.00 22%", line 1g = 0: you 5,800 + 0.22 × (119,999.88 − 66,500) = 17,569.97, ÷ 26 = 675.77; spouse 5,800 + 0.22 × (79,999.92 − 66,500) = 8,769.98, ÷ 24 = 365.42. Full year: 675.77 × 26 + 365.42 × 24 = 26,340.10 against the tax of 26,340. So for next year, checking the box on both W-4s (instead of any 4(c)) would withhold the right amount for this couple, as W1 page 2 says it does for "jobs with similar pay". This is the kind of answer only B or C gives.

## Worked example 2: New York City single filer with a mid-year raise (2026)

You: single, New York City home, paid twice a month (24). Pay $90,000 a year (3,750.00 a paycheck) for the first 12 paychecks, then a raise to $110,000 (4,583.33). W-4: single, nothing else. IT-2104: single, 0 allowances on lines 1 and 2. The date: 18 paychecks paid (12 old, 6 new), 6 left.

Year's pay: 12 × 3,750.00 + 12 × 4,583.33 = 45,000.00 + 54,999.96 = **99,999.96**. This is what goes in `salary` (pay to date 72,499.98 + 6 × 4,583.33), not 110,000.

**Design B: per paycheck withholding before and after the raise.**

Federal, single standard table (W3 page 12), 1g = 8,600:
- Old: 3,750.00 × 24 = 90,000; 1i = 81,400; row "$57,900 $113,200 $5,800.00 22%": 5,800 + 0.22 × 23,500 = 10,970; ÷ 24 = **457.08**.
- New: 4,583.33 × 24 = 109,999.92; 1i = 101,399.92; 5,800 + 0.22 × 43,499.92 = 15,369.98; ÷ 24 = **640.42**.

New York State, semimonthly single (N5 page 17), Table A single 308.35:
- Old: 3,750.00 − 308.35 = 3,441.65; line "5 3,360 4,033 3,360 0.0590 174.58": 81.65 × 0.0590 = 4.82; + 174.58 = **179.40**.
- New: 4,583.33 − 308.35 = 4,274.98; line "6 4,033 4,485 4,033 0.0703 214.29": 241.98 × 0.0703 = 17.01; + 214.29 = **231.30**.

New York City, semimonthly (N6 page 25), Table A single 208.35 (N6 page 24):
- Old: 3,750.00 − 208.35 = 3,541.65; line "6 2,500 ... 2,500 0.0425 93.17": 1,041.65 × 0.0425 = 44.27; + 93.17 = **137.44**.
- New: 4,583.33 − 208.35 = 4,374.98; 1,874.98 × 0.0425 = 79.69; + 93.17 = **172.86**.

**Design A: the helper's numbers.**

| Line | Federal | New York State | New York City |
|---|---|---|---|
| 1. Year's tax (this calculator, 2026, single, NYC, $99,999.96) | 13,176 | 4,861 (provisional) | 3,175 (provisional) |
| 2. Withheld to date: 12 × old + 6 × new | 5,484.96 + 3,842.52 = 9,327.48 | 2,152.80 + 1,387.80 = 3,540.60 | 1,649.28 + 1,037.16 = 2,686.44 |
| 3a. Still to come: 6 × new | 3,842.52 | 1,387.80 | 1,037.16 |
| 4. Projected | 13,170.00 | 4,928.40 | 3,723.60 |
| 5. Balance (tax − projected) | owes 6.00 | refund 67.40 | refund 548.60 |
| Form change | none: owing under $1,000 has no penalty (W9 pages 1 and 2) | none practical (see below) | none practical (see below) |

Federal year tax: taxable 99,999.96 − 16,100 = 83,899.96, rounded 83,900; 2026 Tax Table row "83,900 83,950" single 13,176 (`tests/oracle-data/fed-table-status-2026.json`). The engine gives federal balance 6, New York −67 and New York City −549 with these withholdings (checked 2026-12-12).

Why no New York change: IT-2104 has no dollar decrease (N1). Each extra allowance lowers a twice-monthly paycheck's state withholding by about 41.65 × 0.0703 = 2.93 and the city's by 41.65 × 0.0425 = 1.77. To return 548.60 of city tax over 6 paychecks would need 548.60 ÷ (6 × 1.77) = about 52 city allowances; the IT-2104 worksheet ties allowances to dependents, credits and deductions (N2 page 4), and nothing in it supports 52. So the helper reports the refund and suggests reviewing line 2 for next year. The raise by itself did not create a federal problem: the percentage method re-annualizes each paycheck, so the new paychecks withhold at the higher rate (W3 page 10, line 1c).

What A needs from the person here: pay to date 72,499.98, pay per paycheck 4,583.33, 6 paychecks left, withheld to date (9,327.48 / 3,540.60 / 2,686.44) and per paycheck (640.42 / 231.30 / 172.86). All are on the 18th pay stub. B needs instead the W-4 and IT-2104 entries plus the date of the raise.

## Recommendation

1. Build design A for federal, New York State, New York City, Yonkers and New Jersey, as an optional "Plan the rest of the year" section per working person. It needs no new tables, uses only the engine's balances and the stub, and follows the IRS's published mid-year method.
2. Show the safe-harbour minimum next to each shortfall, so a person can see when no change is needed (under $1,000 federal, $300 per New York tax, $400 New Jersey).
3. Say plainly when the date makes a new form too late and give the estimated payment instead, and always add the January reset note.
4. Consider design C (federal Worksheet 1A only) after A ships, mainly for the Step 2 checkbox comparison, which pays off for two-earner couples (example 1).
5. Do not build design B's New York and New Jersey parts: high upkeep per year, unstated mappings, and A gives the same answer from the stub.

## Decisions for the owner

1. Which design first?
   - A: balance only, all taxes.
   - C: A plus the federal paycheck check.
   - B: full employer simulation.
   - Recommended: A, because it is exact from the pay stub and needs no new yearly tables.
2. Should the helper fill the "taxes already paid" boxes with its projected totals?
   - Yes, automatically.
   - Only when the person presses a button.
   - Never; show its numbers separately.
   - Recommended: only on a button press, because those boxes keep their meaning and an old saved file then behaves as before.
3. For a couple, where does the extra withholding go?
   - All on the higher paying job.
   - Split by pay.
   - Let the person choose, defaulting to the higher paying job.
   - Recommended: let the person choose with the higher paying job as default, because the IRS estimator does that and Pub 505 allows any split.
4. What should the helper aim for?
   - Owe nothing and get nothing back.
   - Just enough to avoid a penalty (needs last year's tax).
   - Recommended: owe nothing, and show the penalty-free minimum as information, because the minimum needs last year's return, which the page does not have.
5. When the person is over-withheld, what should the page show?
   - The federal Step 3 amount and the New York and New Jersey allowance counts.
   - Only "you will get a refund of X".
   - Recommended: both the amounts and the refund that remains, because only the federal form can reduce withholding by a dollar amount.
6. When too few paychecks are left for a new form to take effect, what should the page do?
   - Show an estimated payment by January 15 instead.
   - Show the form change anyway.
   - Recommended: the estimated payment, because a form that takes effect after the last paycheck changes nothing.
7. Should the page warn when the extra withholding is a large share of a paycheck?
   - Yes, above half of gross pay per paycheck.
   - No warning.
   - Recommended: yes at half, because no official rule covers it and a paycheck can run out (the threshold is a page choice, not a tax rule).
8. Should next year's forms be in scope (which needs 2027 in the calculator)?
   - Yes, add 2027 as part of this work.
   - No, the helper covers the current year only for now.
   - Recommended: current year only for now, because most 2027 return values are not published yet.

## Not verified

- No official New York or New Jersey mid-year worksheet was found; design A applies the Pub 505 arithmetic to their per-pay-period dollar lines (stated as a design choice).
- The Pub 505 line 6 amount has no stated rounding; rounding up to the dollar is a page choice.
- Whether employers honour IT-2104 lines 3 to 5 is the employer's choice ("under special agreement", N1).
- The worked examples' per-paycheck figures use cents throughout (Worksheet 1A without the optional dollar rounding, W3 page 9); a pay stub from an employer who rounds will differ by up to 50 cents a paycheck.
- The 2026 New York and New York City year taxes used in the examples are the engine's provisional values.
- The examples are hypothetical households built for this file, not taken from an official source; only their table lookups are official.
