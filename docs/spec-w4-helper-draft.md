# Withholding helper rules (draft)

Draft of the rules for the withholding helper (the page calls it the W-4 helper). Once settled, sections 3 to 11 move into `docs/spec.md` as a new section and the decisions into `docs/decisions.md`. Both implementations build to this text: the JavaScript engine (`src/engine.js`) and the Python reference (`tests/reference/ref.py`). Every rule cites `research/29` (withholding forms, safe harbours, source ids W1 to W14, N1 to N13, J1 to J7), `research/30` (design options), `research/31` (the review of both, which corrects them where they differ) or `research/32` (official text for the checks this draft had open, source ids P1 to P20, and thirteen hand-worked households) by section. Rulings the orchestrator made from `research/31` are marked R1 to R9 (section 2). Every `[CHECK n]` of the first draft is settled (section 17); section 19 is the review log.

How to read the rules: the conventions of `docs/spec.md` (intro and section 5) apply. "Spouse tag" is "Spouse 1" or "Spouse 2" (a one-person status uses "Spouse 1", as `docs/spec.md` section 3). "Return" is a return of the existing calculation: one for joint, single and head of household, two for separate (`docs/spec.md` section 1). "Tax" j is one of five: `fed`, `ny` (New York State), `nyc`, `yonkers`, `nj`, always taken in that order where an order matters.

Terms used throughout (both builders must apply them literally):

- **JSON object**: a non-null object that is not an array (Python: a `dict`).
- **Number**: a finite JSON number. A boolean is never a number (Python: `bool` is excluded although it subclasses `int`); a string, array, object, `NaN` or an infinity is "not a number".
- **Blank**: the key is missing, or its value is `null` or the empty string `""`. Any other value, including `" "`, is not blank.
- **Whole number**: a number with no fractional part (4 and 4.0 are whole).
- **Cents**: a money entry is turned into whole cents by rounding half up to the cent of its decimal value, the engine's existing `cents` rule (`docs/spec.md` "round", applied to 2 decimals; Python `Decimal(str(x))`).
- **Integer arithmetic**: inside the helper every amount is an integer (cents until section 7.2 step 2, whole dollars after). "a / b" with a word "floor" or "ceil" means the exact quotient rounded down or up; all operands are 0 or more unless a step says otherwise, so floor is truncation. No floating point decides a result. The JavaScript build must use `BigInt` (or another exact method) for the split product of section 7.4, which can exceed 2^53; every other product stays below 2^53 for any input the page accepts.

## Contents

1. Purpose and scope
2. Decisions this draft rests on
3. Inputs
4. Validation, clamps, defaults and partial input
5. Which taxes and form lines apply to which person
6. Relation to the existing inputs and outputs
7. Computation
8. Penalty-free amount
9. Outputs
10. Year parameters
11. Invariants
12. Fixed test cases
13. Export format
14. Page notes (not rules)
15. What the helper does not cover
16. Verification plan
17. Checks (all settled)
18. Open questions
19. Review log

## 1. Purpose and scope

For each tax and each return, the helper takes the year's tax from the existing calculation, subtracts what will have been withheld (withheld so far plus the current per-paycheck withholding times paychecks left), and spreads what is left over the paychecks left, as a form entry per person. This is Publication 505 Worksheet 1-5 (`research/29` 2a, W7 page 18) applied to every tax (`research/30` "Design A"). The helper never simulates an employer's payroll tables.

Covered: tax years 2025 and 2026; every filing status and home of `docs/spec.md`; pay frequencies weekly, every two weeks, twice a month, monthly.

Not covered: 2027 (owner default); bonuses and other pay outside the regular paycheck (the person can count a bonus's expected withholding only by folding it into "withheld so far"); a second job for one person (`research/30` "Income that changes during the year"); quarterly, semiannual and daily pay; IT-2104 and NJ-W4 allowance changes (owner decision 4, R2); any change to the existing inputs or outputs (section 6); and the six topics of section 15.

## 2. Decisions this draft rests on

Owner decisions (final):

| # | Decision | Where it shows |
|---|---|---|
| O1 | Method: balance only (`research/30` Design A), per tax: year's tax from the existing calculation, minus withheld so far, minus current per-paycheck withholding times paychecks left, spread over paychecks left. No payroll table simulation | section 7 |
| O2 | Target: owe nothing. The penalty-free amount is a separate figure for a page note | sections 7, 8 |
| O3 | Joint: the extra is split between the two people in proportion to their pay for the rest of the year; an option puts it all on one named person or gives a custom share. Separate: each return stands alone | sections 3, 7.4 |
| O4 | Too much withheld: federal Step 3 entry by the Publication 505 Worksheet 1-5 decrease method where it works; New York and New Jersey: only the amount per paycheck that is over-withheld, no form entries | sections 7.6, 7.7 |

Owner defaults (stated as decided):

| # | Default | Where it shows |
|---|---|---|
| D1 | No paychecks left after a new form could take effect: no form entry, an amount to pay directly with the official last estimated payment due date | section 7.5 |
| D2 | A warning when the extra per paycheck exceeds a stated share of that paycheck's pay. The share is one half (`research/30` decision 7, recommended; a page choice, not a tax rule) | section 7.9 |
| D3 | No 2027 support | section 1 |
| D4 | All new inputs optional. With none given, every existing output is byte-identical to today | section 11 invariant 1 |

Choices made in this draft (each with its reason; listed again in the report to the owner):

| # | Choice | Reason |
|---|---|---|
| C1 | Penalty-free amount uses only this year's tax (90% federal and New York, 80% New Jersey, and the small-balance thresholds). No prior-year input | The safe harbour is "the smaller of" this-year and prior-year amounts (`research/29` 3a W9 page 1; 3b N12; 3c J5 page 3; Form 2210 line 9 "Enter the smaller of line 5 or line 8", `research/32` P1). Leaving out the prior-year route can only make the shown figure larger than the true minimum, never smaller, so the note is never wrongly "safe". The prior-year route needs last year's tax per jurisdiction and last year's AGI (the 110% switch above $150,000, $75,000 separate, W9 page 1, N12): at least three new inputs per return that nothing else on the page uses, for a figure the owner wants only as a note |
| C2 | "Too late" is decided by a count the person enters (paychecks still to come before a new form takes effect), not by a date. The engine has no date input | A new W-4 takes effect "no later than the start of the first payroll period ending on or after the 30th day" (`research/29` 1e, W5 page 26; confirmed `research/31` section 3, Pub 505 (2026) page 6), but an employer may apply it sooner (`research/30` hard case 7), and only the person knows their pay dates |
| C3 | Form entries are whole dollars: the extra is rounded up per paycheck; a Step 3 entry and every "applied" amount are rounded down | Every line accepts cents and none requires them (`research/32` CHECK 7: W-4 has no number format; IT-2104 lines 3 to 5 and NJ-W4 line 5 are two-decimal fill-in fields), so whole dollars are valid entries. Rounding up meets "owe nothing" (O2); rounding down never makes a decrease cause an amount owed. A whole-dollar extra also survives an employer who rounds each paycheck to the dollar (Pub 15-T "You may also round the tax for the pay period to the nearest dollar", `research/29` 1c, W3 page 9) |
| C4 | Paychecks left are the count the person enters, up to 53 weekly, 27 every two weeks, 24 twice a month, 12 monthly; Step 3 divides and multiplies by Table 3's count (52, 26, 24, 12) | `research/32` CHECK 6: a year has at most 53 weekly or 27 biweekly paydays (calendar arithmetic); Pub 15-T Worksheet 1A divides Step 3 by Table 3's count each period (`research/29` 1c, W3 page 10), so Step 3 = cut per paycheck x Table 3 count lowers each remaining paycheck by exactly the cut whatever the number of paydays |
| C5 | Extra larger than what a paycheck can bear: amounts are never capped; a second warning fires when the extra plus the current income tax withholding is more than the gross pay per paycheck | `research/32` CHECK 9: no official rule sets a limit or an order (`research/29` item 9, `research/31` section 5 item 9); capping would break O2, so the page warns and says to pay the rest directly |
| C6 | Joint return where a working person has no complete stub: the whole return is `INCOMPLETE` (no plan) | The projection is a sum over both people (Worksheet 1-5 line 4 adds all withholding); without one person's stub any shortfall figure would be wrong |

Orchestrator rulings from the review (`research/31`), written in as decided rules:

| # | Ruling | Source | Where it shows |
|---|---|---|---|
| R1 | New York penalty-free figure: one combined test over New York State, New York City and Yonkers tax; floor $300 times the number of those taxes; percentages on the combined amount. Not per tax | `research/31` 1.1: IT-2105.9 (2025) "13 Multiply line 12 by 90% (.90)", "14 Income taxes withheld (from Form IT-201, lines 72, 73, and 74 ...)", "15 Subtract line 14 from line 12. If the result is less than $300, do not complete the rest of this form"; IT-2105.9-I line 15 "Multiply line e by $300"; IT-2105-I (2026) "the total amount of your New York State, New York City, Yonkers, and MCTMT paid" | section 8 |
| R2 | Over-withheld: never extra allowances on IT-2104 or NJ-W4. Only the federal Step 3 entry lowers withholding; New York and New Jersey report the over-withheld amount only | `research/31` 1.2: IT-2104 "I certify that I am entitled to the number of withholding allowances claimed" and "A penalty of $500 may be imposed"; NJ-W4 line 7 "Under penalties of perjury, I certify that I am entitled to the number of withholding allowances" | section 7.7 |
| R3 | No form line where the official text does not support one. New Jersey resident whose only employer is in New York: no NJ-W4 line, pay directly (NJ-1040-ES). New York resident whose only employer is in New Jersey: no IT-2104 line, pay directly (IT-2105). Yonkers nonresident earnings tax: no IT-2104 line 5, reason "ask your employer" | `research/31` 2.1: NJ-WT page 8 "You are not obligated to withhold New Jersey Income Tax if a New Jersey resident meets all three ..."; page 10 "An agreement in writing may be made"; no document says an out-of-state employer must accept an NJ-W4. 2.2: NYS-50 part 3-B "Out-of-state employers who are not incorporated or licensed under New York State law and do not maintain an office or transact business in New York State are not required to withhold New York State, New York City, or Yonkers income taxes ... the employee may be required to make estimated payments of such income taxes using Form IT-2105". Section 5 item 4: IT-2104-I names line 5 only for "Yonkers residents (line 5)" | sections 5, 7.5 |
| R4 | Yonkers resident: an extra on IT-2104 line 3 does not raise Yonkers withholding; the Yonkers shortfall goes on line 5 by itself | `research/31` 2.3: NYS-50 part 3-P "figure the amount that you would have withheld based on the number of exemptions claimed, then add the additional amount requested to this figure"; NYS-50-T-Y Method II step 5 "Multiply the result by 16.75% (0.1675)" (the table amount before any extra) | sections 5, 7.5 |
| R5 | The Pub 505 Step 3 decrease method applies as its current text says (withholding figured on a current-year Form W-4). The condition is a page note, not a computed test | `research/31` 2.4: "Instructions for line 6 - If your withholding to date was figured based on a 2026 Form W-4" (2025 edition: "a 2025 Form W-4") | sections 7.6, 14 |
| R6 | Additional Medicare Tax is counted once. The federal remaining amount starts from the engine's existing federal balance formula; the helper never adds Additional Medicare withholding to its projection | `research/31` 2.5; Pub 505 (2026) page 24: "It also includes Additional Medicare Tax you expect to be withheld from your wages"; `docs/spec.md` section 10 `fed_balance` | sections 7.1, 8 |
| R7 | New York outputs stay per tax (each form line is per tax); only the penalty-free note uses the combined rule | orchestrator | sections 7, 8, 9 |
| R8 | A section listing what the helper does not cover: two employers and Social Security, Additional Medicare restarting per employer, New Jersey withholding wages differing from federal, years with 27 or 53 paydays, claiming exempt, fixed-amount withholding | `research/31` section 3, M1 to M6 | section 15 |
| R9 | 2026 penalty instructions not all published: the 2026 safe-harbour parameters carry a provisional flag and the page note says which | `research/31` section 5 item 1; updated 2026-12-13 by `research/32` section 1: the 2026 NJ-2210 and NJ-2210NR are now published (P7, P9); the 2026 Form 2210 exists only as an early release draft (P3) and its instructions and the 2026 IT-2105.9 and IT-2105.9-I are not published | sections 8, 9, 10, 14 |

## 3. Inputs

All new keys are optional. Names follow the existing input style (`docs/spec.md` section 2; camelCase inside `spouses[i]`, a household object like `allocation`). Each person enters their own pay stub in every filing status (unlike the existing `withheld`, which for joint holds the household total on `spouses[0]`).

| Key | Type | Default when blank | Meaning |
|---|---|---|---|
| `spouses[i].paystub` | JSON object | absent | This person's pay stub entries |
| `spouses[i].paystub.frequency` | "weekly", "biweekly", "semimonthly", "monthly" | not usable | How often paid: every week, every two weeks, twice a month, every month |
| `spouses[i].paystub.checksLeft` | whole number | not usable | Regular paychecks still to come this year, after the latest pay stub |
| `spouses[i].paystub.checksBeforeChange` | whole number | 0 | Of `checksLeft`, how many will be paid before a new form could take effect |
| `spouses[i].paystub.payPerCheck` | money | not usable | Gross pay on each remaining paycheck |
| `spouses[i].paystub.withheldToDate.fed` / `.ny` / `.nyc` / `.yonkers` / `.nj` | money | blank | Income tax withheld so far this year (the stub's year-to-date column), per tax |
| `spouses[i].paystub.withheldPerCheck.fed` / `.ny` / `.nyc` / `.yonkers` / `.nj` | money | blank | Income tax withheld on the latest regular paycheck, per tax |
| `withholdingPlan.extraShareA` | number, 0 to 1 | null (split by pay) | Joint only: Spouse 1's share of each extra amount. 1: all on Spouse 1. 0: all on Spouse 2. Anything between: that share |

The 14 **stub entries** are `frequency`, `checksLeft`, `checksBeforeChange`, `payPerCheck` and the ten withheld amounts. When `withheldToDate` (or `withheldPerCheck`) is not a JSON object, its five entries are blank (no warning). A `paystub` is **absent** when it is blank, is not a JSON object, or every one of its 14 stub entries is blank; otherwise it is **given**. Keys other than these are ignored. Money is any number; it is turned into cents on entry (section 4). These figures come straight off a pay stub (`research/30` Design A inputs table; `research/29` 2b, W10: "Your most recent paystubs").

How the statuses read them (the "people on a return"): joint, `spouses[0]` and `spouses[1]` on the one return; single and head of household, `spouses[0]` only, `spouses[1]` ignored entirely: never read, never validated, no warning (as `docs/spec.md` filing status invariant 2); separate, `spouses[r]` alone on return r. A missing `spouses[i]` has an absent paystub. `withholdingPlan.extraShareA` is read only for joint. The existing validation (`docs/spec.md` section 3, including check 1 "Any numeric input negative") never reads `paystub` or `withholdingPlan`.

## 4. Validation, clamps, defaults and partial input

The helper runs after `computeTaxes` has finished (section 7). It reads the existing cleaned values: filing status after `docs/spec.md` section 3 check 0, home after check 0b, `workState` and `salary` after check 5 (`workState` "none" means salary 0), and the Yonkers worker flag after check 5b. All helper warnings go into `withholdingPlan.warnings`, never into the existing `warnings`. Exact strings are in section 9.4 (codes PW1 to PW12); `<tag>` is the spouse tag, `<tax>` the tax name of section 9.4.

**Helper requested**: at least one person on the household's returns has a given paystub (a person with `workState` "none" counts). If not requested, the result has no `withholdingPlan` key, nothing below runs, and no helper warning is produced, whatever `extraShareA` holds.

Per person on a return whose paystub is given, in this order (a person whose paystub is absent skips V1 to V7):

| # | Check | Action |
|---|---|---|
| V1 | `workState` is "none" | The paystub is ignored: PW1. Nothing else runs for this person; the person is not active and does not make the return incomplete |
| V2 | `frequency` | Blank: not usable, no warning. Not blank and not exactly one of the four strings (case-sensitive; any non-string included): not usable, PW3 |
| V3 | `checksLeft` (runs only when `frequency` is usable) | Blank: not usable, no warning. Not a number: not usable, PW6 with label `<tag> paychecks left`. A number v: if v < 0 use 0; else if v is not whole use floor(v); then if above M (the bound of section 10 for the frequency) use M. If the value used differs from v: PW4 once, with M and the value used |
| V4 | `checksBeforeChange` (runs only when `frequency` and `checksLeft` are usable) | Blank: 0, no warning. Not a number: 0, PW6 with label `<tag> paychecks before the change`. A number v: if v < 0 use 0; else if not whole use floor(v); then if above n (`checksLeft` after V3) use n. If the value used differs from v: PW5 once, with the value used |
| V5 | `payPerCheck` | Blank: not usable, no warning. Not a number: not usable, PW6 with label `<tag> pay per paycheck`. Negative: 0, PW7 with the same label. Then cents |
| V6 | Each of the ten withheld entries, in the order `withheldToDate` fed, ny, nyc, yonkers, nj, then `withheldPerCheck` the same | Blank stays blank. Not a number: blank, PW6 with label `<tag> <tax> withheld so far` or `<tag> <tax> withheld per paycheck`. Negative: 0, PW7 with that label. Then cents |
| V7 | The person is not active (V1 does not apply) | PW2, once |

A person is **active** when V1 does not apply and `frequency`, `checksLeft` and `payPerCheck` are all usable. For an active person: n = `checksLeft` after V3, b = `checksBeforeChange` after V4, **effective checks** m = n - b (the paychecks after the change; 0 <= m <= n), N = Table 3 periods per year for the frequency (section 10), p = `payPerCheck` in cents. A person who is not active has m = 0 wherever an output shows it.

Household check (only when the helper is requested and the status is joint):

| # | Check | Action |
|---|---|---|
| V8 | `withholdingPlan.extraShareA` | `withholdingPlan` not a JSON object, or `extraShareA` blank or not a number: null (split by pay), no warning. Below 0: 0, PW9 with v = 0. Above 1: 1, PW9 with v = 1. Then a = round4(share) x 10,000, an integer from 0 to 10,000 (round4 is `docs/spec.md`'s round half up to 4 decimals) |

Return status (one per return, first match):

| Status | When |
|---|---|
| `NO_INPUT` | No person on the return has a given paystub, not counting V1 persons |
| `INCOMPLETE` | Some person on the return has a given paystub, V1 does not apply, and is not active (PW2 already fired); or some person on the return with `workState` "NY" or "NJ" and `salary` above 0 has an absent paystub: PW8 for that person |
| `READY` | Otherwise |

A person with `workState` "NY" or "NJ" and `salary` 0 and an absent paystub is simply not active; their taxes are not counted in any projection.

**Partial entries** (only on a `READY` return): for an active person and a tax j that is **required** for that person (section 5), the plan for j on that return is `MISSING_INPUT` when that person's `withheldToDate.j` is blank, or when `withheldPerCheck.j` is blank and n > 0. PW10 once per person and tax. Every other blank entry counts as 0: an optional tax, a tax that is neither, and `withheldPerCheck.j` when n = 0 (it multiplies nothing). An entry given for a tax that is neither required nor optional for the person is still counted (it was withheld, so the return refunds it, as `docs/spec.md` section 10 does for city and Yonkers withholding entered with no such tax).

## 5. Which taxes and form lines apply to which person

For an active person (V1 removes `workState` "none"). "Yonkers worker" is as `docs/spec.md` section 1 (`workState` "NY", `workInYonkers` exactly `true`, home not Yonkers).

| Tax | Required (the employer must withhold it) | Optional (an employer may withhold it; blank = 0) | Form line for extra withholding |
|---|---|---|---|
| `fed` | every active person | | W-4 Step 4(c) to increase, Step 3 to decrease (`research/29` 1a W1; 2a W7 page 18; `research/31` section 6) |
| `ny` | `workState` "NY", every home: a nonresident working all days in New York is withheld on all wages (`research/29` 4c, N11 part I); a resident on all wages (N11 part F) | NY, NYC or Yonkers home and `workState` "NJ": an out-of-state employer is "not required to withhold" but may agree to (`research/31` 2.2, NYS-50 part 3-B) | IT-2104 line 3 "New York State amount", only when `workState` "NY" (`research/29` 4a, N1; `research/31` section 6: part 3-P has no residence condition). None for `workState` "NJ" (R3) |
| `nyc` | NYC home and `workState` "NY": "All wages paid to a New York City resident are also subject to New York City income tax withholding" (N11 part G) | NYC home and `workState` "NJ" (NYS-50 part 3-B, as `ny`) | IT-2104 line 4 "New York City amount", only NYC home and `workState` "NY" (N1; `research/31` section 6: residents only). None for `workState` "NJ" (R3) |
| `yonkers` | Yonkers home and `workState` "NY" (resident withholding, 16.75% of the state amount, N7, N11 part H); a Yonkers worker (nonresident earnings tax, N11 part J) | Yonkers home and `workState` "NJ" (NYS-50 part 3-B, as `ny`) | IT-2104 line 5 "Yonkers amount", only Yonkers home and `workState` "NY" (N1; IT-2104-I "Yonkers residents (line 5)", `research/31` section 5 item 4). A line 3 extra does not raise it, so a Yonkers resident's Yonkers shortfall goes on line 5 by itself (R4). None for a Yonkers worker (R3) |
| `nj` | `workState` "NJ", every home: New Jersey withholds from residents and from nonresidents working in New Jersey (`research/29` 5c, J2 page 8; `research/31` 2.2) | NJ home and `workState` "NY": the employer "is not obligated" when New York's withholding is at least New Jersey's and may withhold by "agreement in writing" (`research/31` 2.1, J2 pages 8, 10) | NJ-W4 line 5 "Additional amount you want deducted from each pay", only when `workState` "NJ" (`research/29` 5a, J1; J2 page 10 "Any additional amount listed on line 5 of the Form NJ-W4"). None for `workState` "NY" (R3) |

Every form line belongs to a required tax; an optional tax never has a line.

NJ-165 plays no part: it is only for Pennsylvania residents and military spouses (`research/29` 5c, J4).

The same rules as one table, per active person (R = required, O = optional, blank = neither; the line, or the reason code used when the person's return has no line for a required or optional tax):

| Home | Job | `fed` | `ny` | `nyc` | `yonkers` | `nj` |
|---|---|---|---|---|---|---|
| NJ | New York | R, W4 | R, IT2104_LINE3 | | | O, no line (`OUT_OF_STATE_EMPLOYER`) |
| NJ | New York, in Yonkers | R, W4 | R, IT2104_LINE3 | | R, no line (`ASK_EMPLOYER_YONKERS`) | O, no line (`OUT_OF_STATE_EMPLOYER`) |
| NJ | New Jersey | R, W4 | | | | R, NJW4_LINE5 |
| NY | New York | R, W4 | R, IT2104_LINE3 | | | |
| NY | New York, in Yonkers | R, W4 | R, IT2104_LINE3 | | R, no line (`ASK_EMPLOYER_YONKERS`) | |
| NY | New Jersey | R, W4 | O, no line (`OUT_OF_STATE_EMPLOYER`) | | | R, NJW4_LINE5 |
| NYC | New York | R, W4 | R, IT2104_LINE3 | R, IT2104_LINE4 | | |
| NYC | New York, in Yonkers | R, W4 | R, IT2104_LINE3 | R, IT2104_LINE4 | R, no line (`ASK_EMPLOYER_YONKERS`) | |
| NYC | New Jersey | R, W4 | O, no line (`OUT_OF_STATE_EMPLOYER`) | O, no line (`OUT_OF_STATE_EMPLOYER`) | | R, NJW4_LINE5 |
| Yonkers | New York (in Yonkers or not: no earnings tax for residents) | R, W4 | R, IT2104_LINE3 | | R, IT2104_LINE5 | |
| Yonkers | New Jersey | R, W4 | O, no line (`OUT_OF_STATE_EMPLOYER`) | | O, no line (`OUT_OF_STATE_EMPLOYER`) | R, NJW4_LINE5 |
| any | none | ignored (V1) | | | | |

"W4" is `W4_STEP4C` for an increase and `W4_STEP3` for a decrease. By status: joint puts both people's rows on the one return; single and head of household use `spouses[0]`'s row; separate gives each spouse's row its own return. A tax is **applicable** to a return when some active person on it has the tax as required or optional.

## 6. Relation to the existing inputs and outputs

- The helper never reads or changes `spouses[i].withheld.*`. Those keep their meaning ("Yearly totals for the household from the last pay stubs", `docs/export-format.md`; `docs/spec.md` sections 2 and 10).
- The existing balances (`fed_balance`, `ny_balance`, `nyc_balance`, `yonkers_balance`, `nj_balance`, and per return for separate) keep using `withheld.*` exactly as `docs/spec.md` section 10 says. The helper never changes them, nor `values`, `warnings`, `returns`, `filingStatus`, `home` (section 11 invariants 1 and 2). `detail` is not part of either contract.
- `salary` stays the whole year's gross pay. The helper does not check it against the pay stub (`research/30` "Income that changes during the year": the person enters pay to date plus pay per paycheck times paychecks left as the year's salary).
- The helper reads the year's tax from the finished result (section 7.1). Through the federal and state loop (`docs/spec.md` section 1, L1), federal tax for an itemizer depends on `withheld.*` where entered, else on the computed state tax. With `withheld.*` blank, the loop already assumes the state tax paid equals the year's tax, which is what the helper aims for. The helper does not rerun the calculation with its own projection.

## 7. Computation

Runs once, after the existing result is final (after the `donation_savings` rerun; the helper never runs inside that rerun and does not read `donation_savings`). Per return with status `READY`, for each tax j in the order `fed`, `ny`, `nyc`, `yonkers`, `nj`. For a return not `READY`, every tax plan and `penalty_free` are null.

### 7.1 Tax to cover, per return (whole dollars)

From the return's `values` (joint and one-person: `values`; separate: `returns[r].values`):

| Tax | T (tax to cover) | Reason |
|---|---|---|
| `fed` | `fed_total_tax` - `fed_addl_medicare_withheld` | R6. This is the existing `fed_balance` formula (`docs/spec.md` section 10: `fed_total_tax` - `fed_withheld` - `fed_addl_medicare_withheld`) with `fed_withheld` left out; section 7.2 puts the projection in its place. Additional Medicare withholding enters here and only here: the stub's federal income tax line excludes it (`research/31` 2.5: "Pay stubs show it inside Medicare, not inside federal income tax"), the person never adds it to "withheld so far", and the helper never adds it to the projection |
| `ny` | `ny_tax` | |
| `nyc` | `nyc_tax` | |
| `yonkers` | `yonkers_tax` | |
| `nj` | `nj_total_tax` | the balance the engine reports (`nj_balance` = `nj_total_tax` - `nj_withheld`), so refundable credits are already in T |

T can be negative (refundable credits); the steps below handle that like any other value.

### 7.2 Projected withholding and the amount left (Worksheet 1-5 lines 2 to 5)

For each tax j and each active person on the return: W_td = withheld so far, W_pc = withheld per paycheck (cents; blank = 0 except where section 4 "Partial entries" makes the plan `MISSING_INPUT`).

1. Projected, cents: P = sum over active people on the return of (W_td + W_pc x n). (Worksheet 1-5 line 4: "Add lines 2, 3a, and 3b"; line 3a "multiply the amount of federal income tax now being withheld each payday by the number of paydays remaining", `research/29` 2a, W7 page 18.) Every remaining paycheck counts here, including those before the change. P >= 0.
2. `projected_withheld` = floor((P + 50) / 100), P rounded half up to whole dollars. This is the rounding `docs/spec.md` section 10 applies to an entered withholding, so a person who copies the projection into `withheld.*` sees the same balance.
3. `remaining` = T - `projected_withheld`. Whole dollars, signed: above 0 is a shortfall S = `remaining`, below 0 is an excess X = -`remaining` (line 5).

Status for the tax, first match:

| # | Status | When |
|---|---|---|
| 1 | `MISSING_INPUT` | section 4 "Partial entries" |
| 2 | `NOT_APPLICABLE` | the tax is not applicable to the return (section 5), T = 0 and P = 0 |
| 3 | `BALANCED` | `remaining` = 0 |
| 4 | shortfall statuses | `remaining` > 0: sections 7.3 to 7.5 |
| 5 | excess statuses | `remaining` < 0: section 7.6 for `fed`, 7.7 for the others |

A tax that is not applicable but has T or P above 0 is not `NOT_APPLICABLE`; it runs rows 3 to 5 like any other (an entry withheld for a tax nobody owes is a refund, `OVER_WITHHELD` with reason `NONE`).

### 7.3 Who can take the extra

Eligible people E for tax j: active people on the return who have a form line for j (section 5) and m > 0, in spouse index order.

### 7.4 The split (two eligible people)

Used for a shortfall S and for an excess X alike; D below is S or X (a whole dollar amount above 0). The result is d_i, each person's part, with d_i = 0 for every person not in E.

- E has one person: that person gets d = D (the share option has no effect).
- E has two people (joint only): weights. If a is null (section 4 V8): w_1 = p_1 x n_1 and w_2 = p_2 x n_2 (cents per paycheck times all paychecks left, "pay for the rest of the year", O3); if both are 0, w_1 = w_2 = 1. If a is a number: w_1 = a, w_2 = 10,000 - a.
- The "smaller" person is the one with the smaller weight; equal weights: Spouse 1. With W = w_1 + w_2: d_small = floor((2 x D x w_small + W) / (2 x W)) (D x w_small / W rounded half up to a whole dollar; exact integers, `BigInt` in JavaScript). d_other = D - d_small. So d_1 + d_2 = D exactly. A weight of 0 gives that person d = 0.

A share option that names a person not in E (no line for that tax, or m = 0) has no effect: E has one person and that person gets D. This follows Pub 505: "You can apply the amount on Worksheet 1-5, line 5, to only one job or divide it between the jobs any way you wish. For each job ... divide that amount by the number of paydays remaining" (`research/29` 2a, W7 page 5).

### 7.5 Shortfall (`remaining` > 0)

- **E not empty**: status `INCREASE`, reason `NONE`. Split S (section 7.4) into s_i. For each person in E: `extra_per_check` e_i = ceil(s_i / m_i) = floor((s_i + m_i - 1) / m_i); e_i = 0 when s_i = 0. The line is `W4_STEP4C` for `fed` ("Add the amount, if any, on Step 4(c) of your previous Form W-4 to the amount on line 6", W7 page 18), `IT2104_LINE3`, `IT2104_LINE4` or `IT2104_LINE5` for `ny`, `nyc`, `yonkers`, `NJW4_LINE5` for `nj`, and is shown only when e_i > 0. Each tax has its own line: a Yonkers resident's `ny` extra goes on line 3 and the `yonkers` extra on line 5, each from its own shortfall (R4). The output is the amount to add to whatever is on that line now; it is always an addition, never a fixed total (`research/31` M4, Pub 15 page 26: "an employee may specify a dollar amount to be withheld each pay period in addition to the amount of withholding based on filing status"). `extra_total` = sum of e_i x m_i. `balance_after` = `remaining` - `extra_total` (0 or a small refund).
- **E empty, and some active person on the return has a form line for j** (so every such person has m = 0): status `PAY_DIRECTLY_TOO_LATE`, reason `TOO_LATE` (D1).
- **E empty, and no active person on the return has a form line for j**: status `PAY_DIRECTLY_NO_LINE` (R3), reason, first match: `ASK_EMPLOYER_YONKERS` when j is `yonkers` and an active person on the return is a Yonkers worker; `OUT_OF_STATE_EMPLOYER` when j is optional for an active person on the return; otherwise `NO_JOB_FOR_TAX` (no active person on the return has a job that withholds this tax, for example New York tax at a NJ home whose only New York worker has no stub and no salary).
- For both pay-directly statuses: `direct_payment` = S, `due_date` = the tax's last estimated payment due date for the year (section 10; `nyc` and `yonkers` use the New York date), `extra_total` 0, `balance_after` = 0. Direct payment is the estimated tax payment (1040-ES, IT-2105, NJ-1040-ES; `research/30` hard case 7; IT-2105 named in NYS-50 part 3-B, `research/31` 2.2; NJ-1040-ES vouchers, `research/31` 2.1). Pub 505: "You can't give your employer a payment to cover federal income tax withholding on salaries and wages for past pay periods or a payment for estimated tax" (`research/29` 2a, W7 page 5).

### 7.6 Federal excess (`fed`, `remaining` < 0)

Pub 505 decrease: "Add the amount, if any, on Step 3 of your previous Form W-4 to the product of line 6 of Worksheet 1-5 multiplied by the total number of paydays in 2026 and enter the result on Step 3 of your new Form W-4" (`research/29` 2a, W7 page 18; confirmed `research/31` section 6). Pub 505 gives this for withholding "figured based on a 2026 Form W-4" (`research/31` 2.4); the helper does not test that condition, the page states it (R5, section 14). The employer divides Step 3 by Table 3's count each pay period and floors the result at 0 per period (Worksheet 1A lines 3b, 3c, `research/29` 1c, W3 page 10), so the helper multiplies by N (C4). The helper takes the person's current federal withholding per paycheck W_pc as the most Step 3 can remove per paycheck; it cannot see a Step 4(c) amount already on the form, which Step 3 does not reduce (page note, section 14).

- **E empty** (every active person has m = 0): status `OVER_WITHHELD`, reason `TOO_LATE`, every per-person number 0, `balance_after` = `remaining`.
- **E not empty**: split X (section 7.4) into x_i. For each person in E with x_i > 0 (W_pc in cents, blank 0):
  - not capped when x_i x 100 <= W_pc x m_i: `step3_add` = floor(x_i x N_i / m_i);
  - capped otherwise (the cut is more than the whole current withholding, which Step 3 cannot go below, line 3c): `step3_add` = floor(W_pc x N_i / 100), which is 0 when W_pc is 0;
  - applied_i = floor(`step3_add` x m_i / N_i) whole dollars: what the entry removes over the m_i paychecks.
- Status, first match: the sum of `step3_add` over the people is 0 (nothing can be cut): `OVER_WITHHELD`, reason `NONE`, `over_per_check` = floor(x_i / m_i) for each person in E, `step3_add` 0, `balance_after` = `remaining`. Some person in E with x_i > 0 is capped: `DECREASE_STEP3_CAPPED`. Otherwise `DECREASE_STEP3`. For both decrease statuses: reason `NONE`, line `W4_STEP3` for each person with `step3_add` > 0, `balance_after` = `remaining` + sum of applied_i (0 or a small refund when nobody is capped; larger when capped).

### 7.7 New York and New Jersey excess (`ny`, `nyc`, `yonkers`, `nj`, `remaining` < 0)

Status `OVER_WITHHELD`, no form entry and never a count of extra allowances (O4, R2; IT-2104 has no dollar decrease line, `research/30` "Accuracy limits"; allowances need a certified entitlement, `research/31` 1.2). `balance_after` = `remaining`.

- E empty: every per-person number 0; reason `TOO_LATE` when some active person on the return has a form line for j, else `NONE`.
- E not empty: reason `NONE`; split X (section 7.4) into x_i; `over_per_check` = floor(x_i / m_i) for each person in E.

### 7.8 Per-person fields

Every tax plan lists every person of `ReturnPlan.people` (section 9.2), in that order. Fields not set by the steps above are 0; `checks` is m for an active person and 0 otherwise; `share` is d_i (s_i or x_i) for a person in E and 0 otherwise; `line` is the line of section 7.5 when `extra_per_check` > 0, `W4_STEP3` when `step3_add` > 0, and "NONE" in every other case (also with `over_per_check` > 0).

### 7.9 Large-extra warnings (D2, C5)

Per active person on a `READY` return: E_sum = sum over the five tax plans of that person's `extra_per_check` (whole dollars; 0 for a null or non-`INCREASE` plan); W_sum = sum of that person's five `withheldPerCheck` amounts in cents (blank 0). Only when E_sum > 0, first match:

1. E_sum x 100 + W_sum > p: PW12 (the extra plus what each paycheck already withholds for income tax is more than the gross pay; an employer cannot withhold more than it pays, `research/32` CHECK 9).
2. E_sum x 100 x 100 > 50 x p: PW11 (more than half of the gross pay per paycheck; `research/30` decision 7).

The 50 is the module constant `HELPER_EXTRA_WARN_PERCENT`. Neither warning changes any amount: the extra is never capped at the pay (O2).

## 8. Penalty-free amount

Per `READY` return, three figures (whole dollars, 0 or more): the least extra withholding, on top of the projection, that avoids the underpayment penalty by this year's figures alone (C1). A figure is null when any tax plan it reads is `MISSING_INPUT` (`fed` reads the `fed` plan; `ny` reads `ny`, `nyc` and `yonkers`; `nj` reads `nj`), or when a parameter it uses is null.

General form, with T_p the tax shown on the penalty form, paid the withholding the form counts, pct and floor from section 10 (all integers):

1. required = ceil(T_p x pct / 100) = floor((T_p x pct + 99) / 100) when T_p > 0; 0 when T_p <= 0.
2. by_percent = max(0, required - paid).
3. by_small = max(0, T_p - paid - floor + 1) (the balance after withholding must be "less than" the floor).
4. figure = min(by_percent, by_small).

| Figure | T_p | paid | pct | floor | Source |
|---|---|---|---|---|---|
| `penalty_free.fed` | `fed_total_tax` | fed `projected_withheld` + `fed_addl_medicare_withheld` | `fedSafeHarbourPercent` | `fedNoPenaltyBelow` | Form 2210 line 4 "Current year tax. Combine lines 1, 2, and 3" = Form 1040 line 22 + Schedule 2 lines 11 and 12 (Additional Medicare Tax, net investment income tax) - refundable credits, which is `fed_total_tax`; line 6 "Withholding taxes" = Form 1040 line 25d, which includes the Additional Medicare Tax withheld (line 25c); line 5 "Multiply line 4 by 90%"; lines 4 and 7 "If less than $1,000, stop" (`research/32` CHECK 2, P1, P2, P4, P5; 2026 draft P3 the same) |
| `penalty_free.ny` (one combined figure, R1) | `ny_tax` + `nyc_tax` + `yonkers_tax` | sum of the three `projected_withheld` | `nySafeHarbourPercent` | `nyNoPenaltyBelowPerTax` x k | IT-2105.9 line 12 "Current year tax (subtract line 11 from line 1)" (tax after the refundable credits of lines 2 to 10, which is the sum of the three keys, `docs/spec.md` home invariant 15), line 13 "Multiply line 12 by 90%", line 14 withholding "from Form IT-201, lines 72, 73, and 74", line 15 "less than $300"; IT-2105.9-I line 15 "Multiply line e by $300" (`research/31` 1.1; `research/32` CHECK 2, P11, P12) |
| `penalty_free.nj` | `nj_total_tax` + `nj_property_credit` + `nj_eitc` + `nj_care_credit` + `nj_ctc` | nj `projected_withheld` + `nj_property_credit` + `nj_eitc` + `nj_care_credit` + `nj_ctc` | `njSafeHarbourPercent` | `njNoPenaltyBelow` | NJ-2210 line 1 "Tax (line 50, Form NJ-1040)", the tax before the refundable credits; line 2 "the total of lines 55, 56, 58, 59, 60, 61, 62, 63, 64, and 65" (withholding, property tax credit, earned income credit, ..., care credit, child tax credit); line 3 "If less than $400"; line 4a "Multiply the amount on line 1 by .80 (80%)". NJ-2210NR the same with NJ-1040NR line 47, which has no refundable credit in scope (the four credit keys are 0 at a NY home) (`research/32` CHECK 2, P6 to P10) |

For the federal figure, Additional Medicare withholding is part of "paid" because it is part of the tax (`fed_total_tax` includes Form 8959, `docs/spec.md` section 11) and counts as withholding (`research/31` 2.5, Pub 505 page 24). This is the same single count as section 7.1: T_p - paid = fed `remaining`. For New Jersey the four credits sit on both sides, so T_p - paid = nj `remaining`, but the 80% applies to the larger line 50 amount.

k = the number of New York taxes the return is subject to (the IT-2105.9-I line 15 worksheet lines a to d, of which MCTMT is out of scope), counted from the people on the return whatever their stub: New York State when the return has a New York return (NY home: always; NJ home: some person on the return has `workState` "NY", as `docs/spec.md` section 1); New York City at a NYC home; Yonkers at a Yonkers home or when a person on the return is a Yonkers worker (R1). k = 0 makes the floor 0; then T_p is 0 as well (no New York return, no city or Yonkers tax), so the figure is 0.

`penalty_free.provisional` (boolean) = `PARAMS[year].withholding.safeHarbourProvisional`: true for 2026, because the 2026 Form 2210 is only an early release draft and its instructions, the 2026 IT-2105.9 and IT-2105.9-I are not published (`research/32` section 1); the 2026 New Jersey values are confirmed by the 2026 NJ-2210 and NJ-2210NR (R9).

Each figure is at most the shortfall of the same tax or taxes (`by_small` < T_p - paid + 1), so it never exceeds owing nothing. The figure holds for withholding, which counts as paid evenly over the year (`research/29` 3a W9 page 4; 3b N12; 3c J5 line 6). An estimated payment counts on its date, and "The penalty is figured separately for each installment due date" (W9 page 1); so for a pay-directly status the page says an earlier-quarter penalty may still apply (`research/30` hard case 7).

## 9. Outputs

### 9.1 Where

`result.withholdingPlan` exists only when the helper is requested (section 4). Shape:

```
withholdingPlan: {
  returns: [ ReturnPlan, ... ],   // one per return; index r as the existing result (separate: r = spouse index)
  warnings: [ strings ]           // a set: each string at most once, order not part of the contract
}
ReturnPlan: {
  status: "READY" | "INCOMPLETE" | "NO_INPUT",
  people: [ spouse indices on the return ],   // joint [0, 1]; single, hoh [0]; separate [r]
  fed: TaxPlan | null, ny: TaxPlan | null, nyc: TaxPlan | null, yonkers: TaxPlan | null, nj: TaxPlan | null,
  penalty_free: { fed: int | null, ny: int | null, nj: int | null, provisional: bool } | null
}
```

Every key shown is always present (a value may be null as shown). Tests compare `warnings` as sets of strings.

### 9.2 TaxPlan

| Key | Type | Meaning |
|---|---|---|
| `status` | string, section 9.3 | |
| `reason` | string, section 9.3 | why no form entry |
| `tax` | int | T (section 7.1), for every status |
| `projected_withheld` | int or null | section 7.2 step 2; null for `MISSING_INPUT` |
| `remaining` | int or null | T - `projected_withheld`; positive owed, negative refund, before any change; null for `MISSING_INPUT` |
| `extra_total` | int | sum of `extra_per_check` x effective checks; 0 unless `INCREASE` |
| `direct_payment` | int | amount to pay directly; 0 unless a pay-directly status |
| `due_date` | string "YYYY-MM-DD" or null | section 10 date for a pay-directly status; null otherwise |
| `balance_after` | int or null | expected balance after the entries (or payment); null for `MISSING_INPUT`; `remaining` for `NOT_APPLICABLE`, `BALANCED` and `OVER_WITHHELD` |
| `people` | array, one per person in `ReturnPlan.people`, same order | PersonPlan |

PersonPlan:

| Key | Type | Meaning |
|---|---|---|
| `spouse` | 0 or 1 | |
| `line` | string, fixed list | "W4_STEP4C", "W4_STEP3", "IT2104_LINE3", "IT2104_LINE4", "IT2104_LINE5", "NJW4_LINE5", "NONE" (section 7.8) |
| `share` | int | d_i of section 7.4 (s_i or x_i), else 0 |
| `checks` | int | effective checks m (0 for a person not active) |
| `extra_per_check` | int | e_i (section 7.5), else 0 |
| `step3_add` | int | section 7.6, else 0 |
| `over_per_check` | int | sections 7.6 and 7.7, else 0 |

`MISSING_INPUT`: `projected_withheld`, `remaining`, `balance_after` null; every other number 0 (`tax` is T, `checks` is m); `line` "NONE". All amounts are whole dollars (integers). No other key is part of the contract.

### 9.3 Status and reason codes (fixed lists; code never builds a decision from free text)

| Code | Level | Meaning |
|---|---|---|
| `READY`, `INCOMPLETE`, `NO_INPUT` | return | section 4 |
| `MISSING_INPUT` | tax | a required stub entry is blank |
| `NOT_APPLICABLE` | tax | the tax does not concern this return |
| `BALANCED` | tax | projection equals the tax |
| `INCREASE` | tax | extra per paycheck on a form line |
| `PAY_DIRECTLY_TOO_LATE` | tax | form line exists but no paycheck is left after a change |
| `PAY_DIRECTLY_NO_LINE` | tax | no form line for this tax for anyone on the return |
| `DECREASE_STEP3` | tax (`fed` only) | Step 3 entry |
| `DECREASE_STEP3_CAPPED` | tax (`fed` only) | Step 3 entry that brings at least one person's federal withholding to 0; a refund remains |
| `OVER_WITHHELD` | tax | refund; amount per paycheck shown where a person can take it, no form entry |

Reason codes: `NONE` (an entry was given, or nothing to do), `TOO_LATE` (a line exists but no paycheck is left after a change), `OUT_OF_STATE_EMPLOYER` (the person's only employer is in the other state and need not withhold this tax; pay directly), `ASK_EMPLOYER_YONKERS` (Yonkers nonresident earnings tax; no form line is stated; ask the employer or pay directly), `NO_JOB_FOR_TAX` (no active person on the return has a job that withholds this tax; pay directly). `MISSING_INPUT`, `NOT_APPLICABLE`, `BALANCED`, `INCREASE` and `DECREASE_*` always carry `NONE`; `OVER_WITHHELD` carries `NONE` or `TOO_LATE`.

### 9.4 Warnings (exact strings)

Tax names: `fed` "federal", `ny` "New York State", `nyc` "New York City", `yonkers` "Yonkers", `nj` "New Jersey". `<M>` and `<v>` are written as plain integers (no separators); `<v>` for PW9 is 0 or 1.

| Code | Fires | String |
|---|---|---|
| PW1 | V1 | `<tag> has no job; pay stub entries ignored.` |
| PW2 | V7 | `<tag> withholding plan needs pay frequency, paychecks left and pay per paycheck.` |
| PW3 | V2 | `<tag> pay frequency is not known; use weekly, biweekly, semimonthly or monthly.` |
| PW4 | V3 | `<tag> paychecks left must be a whole number from 0 to <M>; set to <v>.` |
| PW5 | V4 | `<tag> paychecks before the change must be a whole number from 0 to paychecks left; set to <v>.` |
| PW6 | V3 to V6 | `<label> is not a number; left blank.` |
| PW7 | V5, V6 | `<label> was negative; set to 0.` |
| PW8 | return status | `<tag> works but has no pay stub entries; the withholding plan for this return is incomplete.` |
| PW9 | V8 | `withholdingPlan.extraShareA must be between 0 and 1; set to <v>.` |
| PW10 | partial entries | `<tag> <tax> withheld so far and withheld per paycheck are both needed.` |
| PW11 | section 7.9 | `<tag> extra withholding is more than half of each paycheck.` |
| PW12 | section 7.9 | `<tag> extra withholding plus what is already withheld is more than each paycheck; an employer cannot withhold more than the pay, so pay the rest directly.` |

The page rewrites each into plain words (`WARNING_REWRITES`), as `docs/spec.md` section 11 requires.

## 10. Year parameters

New group `PARAMS[year].withholding`; code never compares the year (hard rule 4). The large-extra share (50%) is a module constant `HELPER_EXTRA_WARN_PERCENT = 50` with a comment citing `research/30` decision 7 (a page choice, the same every year).

| Key | 2025 | 2026 | Source |
|---|---|---|---|
| `periodsPerYear.weekly` / `.biweekly` / `.semimonthly` / `.monthly` (N) | 52 / 26 / 24 / 12 | 52 / 26 / 24 / 12 | `research/29` 1c and 6: Pub 15-T Table 3 "Monthly Semimonthly Biweekly Weekly ... 12 24 26 52" (W3 page 10; W4 page 9 "the same lines"); NYS-50-T-Y Table P (N7 page 25) agrees |
| `maxChecksLeft.weekly` / `.biweekly` / `.semimonthly` / `.monthly` (M) | 53 / 27 / 24 / 12 | 53 / 27 / 24 / 12 | C4; `research/32` CHECK 6 (a 365 or 366 day year holds at most 53 weekly and 27 biweekly paydays; twice a month and monthly are fixed) |
| `safeHarbourProvisional` | false | true | R9; `research/32` section 1: 2026 Form 2210 draft only (P3), 2026 IT-2105.9 and IT-2105.9-I not published (404 on 2026-12-13) |
| `fedSafeHarbourPercent` | 90 | 90 | 2025: Form 2210 line 5 "Multiply line 4 by 90% (0.90)" (`research/32` P1); W9 page 1 "90% of your 2025 tax". 2026: draft Form 2210 (2026) line 5 the same (P3); W7 page 24 "90% of your total expected tax for 2026" (`research/29` 3a) |
| `fedNoPenaltyBelow` | 1000 | 1000 | 2025: Form 2210 lines 4 and 7 "If less than $1,000, stop" (P1); W9 pages 1, 2. 2026: draft Form 2210 (2026) the same (P3); W7 page 21 "at least $1,000" |
| `fedLastDueDate` | "2026-01-15" | "2027-01-15" | Form 1040-ES (2025) page 3 "4th payment ... Jan. 15, 2026"; (2026) page 5 "Jan. 15, 2027" (`research/32` CHECK 3, P13, P14); W7 page 25 |
| `nySafeHarbourPercent` | 90 | 90 | 2025: IT-2105.9 line 13 "Multiply line 12 by 90% (.90)" (P11); N12. 2026: N13 "at least 90%" (`research/29` 3b) |
| `nyNoPenaltyBelowPerTax` | 300 | 300 | 2025: IT-2105.9 line 15 "less than $300" and IT-2105.9-I "Multiply line e by $300" (`research/31` 1.1; P11, P12); 2026: N13 "at least $300 of either New York State, New York City, or Yonkers tax" (estimate requirement). Used once on the combined New York figure (R1) |
| `nyLastDueDate` (also New York City and Yonkers) | "2026-01-15" | "2027-01-15" | IT-2105-I (2025) page 1 "January 15, 2026"; IT-2105 (2025) "Calendar-year filer due dates: ... January 15, 2026"; IT-2105-I (2026) and IT-2105 (2026) "January 15, 2027" (`research/32` CHECK 3, P15, P16) |
| `njSafeHarbourPercent` | 80 | 80 | NJ-2210 (2025) line 4a ".80 (80%)" and page 3 "at least 80% of your 2025 tax liability" (J5; P6); NJ-2210 (2026) the same with "2026" (P7) |
| `njNoPenaltyBelow` | 400 | 400 | NJ-2210 (2025) line 3 "If less than $400" (J5; P6); NJ-2210 (2026) line 3 the same (P7); NJ-2210NR both years the same (P8, P9) |
| `njLastDueDate` | "2026-01-15" | "2027-01-15" | NJ-2210 (2025) "(D) Jan 15, 2026" (J5; P6); NJ-1040-ES (2026) "JANUARY 15, 2027" (J6; P17) and NJ-2210 (2026) "(D) Jan 15, 2027" (P7) |

None of the four January dates falls on a weekend or holiday (2026-01-15 is a Thursday, 2027-01-15 a Friday); the forms print dates already shifted ("June 16, 2025"), so the parameter is the printed date. Every parameter is set; if a future year leaves one unknown it is null, a null due date gives `due_date` null and a null percent or floor gives a null `penalty_free` figure.

## 11. Invariants

1. **No helper input, no change.** With every person's `paystub` absent (any `withholdingPlan`, including an out-of-range `extraShareA`), the result has no `withholdingPlan` key and is byte-identical to the result under `docs/spec.md` today: every existing vector and generated household. (Checked on today's engine on 2026-12-13: `paystub` and `withholdingPlan` keys, including a negative `payPerCheck` and `extraShareA` 2, leave `values` and `warnings` unchanged; `research/32` section 4.)
2. **Helper never changes existing outputs.** For every input, `filingStatus`, `home`, `values`, `warnings`, `returns` are identical with and without the helper keys.
3. **Split sums.** For `INCREASE`, `DECREASE_*` and `OVER_WITHHELD` with E not empty: the sum of `share` over the people equals |`remaining`| exactly.
4. **Increase covers the shortfall.** For `INCREASE`: 0 <= `extra_total` - `remaining` <= sum over people with `share` > 0 of (`checks` - 1). So `balance_after` is between -(that sum) and 0.
5. **Decrease never causes owing.** For `DECREASE_*`: `remaining` <= `balance_after` <= 0. For each person with `step3_add` > 0: applied <= `share`; if not capped, `share` - applied < 1 + `checks` / N (below 2.04 for every frequency, as `checks` <= M <= N + 1).
6. **Whole dollars, signs.** Every amount is an integer; `extra_per_check`, `step3_add`, `over_per_check`, `extra_total`, `direct_payment`, `share`, `checks` and every `penalty_free` figure are 0 or more.
7. **Pay directly covers it.** For a pay-directly status, `direct_payment` = `remaining` > 0, `balance_after` = 0 and `due_date` is the year's date for that tax.
8. **No line where none is supported.** No PersonPlan has line `NJW4_LINE5` for a person with `workState` "NY"; `IT2104_LINE3`, `IT2104_LINE4` or `IT2104_LINE5` for a person with `workState` "NJ"; `IT2104_LINE4` outside a NYC home; `IT2104_LINE5` outside a Yonkers home (so never for a Yonkers worker) (R3). No output names an allowance (R2). `line` is not "NONE" exactly when `extra_per_check` > 0 or `step3_add` > 0.
9. **Additional Medicare once.** fed `remaining` equals the existing `fed_balance` the engine would report with `fed_withheld` = `projected_withheld` (R6).
10. **Penalty-free bounds.** `penalty_free.fed` <= max(0, fed `remaining`); `penalty_free.ny` <= max(0, sum of the ny, nyc, yonkers `remaining`); `penalty_free.nj` <= max(0, nj `remaining`).
11. **Joint swap.** Swapping `spouses[0]` and `spouses[1]` (every per-person key including `paystub`) and replacing `extraShareA` s by 1 - s swaps every PersonPlan's numbers between the two people (each keeps its `spouse` index), leaves every return-level and tax-level value identical, and swaps "Spouse 1" and "Spouse 2" in every warning string. Holds when `extraShareA` is null or has at most 4 decimals, and the two weights of section 7.4 differ for every split (an exact tie goes to Spouse 1, as `docs/spec.md` filing status invariant 3).
12. **Separate stands alone.** Each return's plan depends only on its own spouse's entries and its own `returns[r].values`; `extraShareA` has no effect and produces no warning.
13. **One-person ignores Spouse 2.** `spouses[1]` (its `paystub` included) has no effect on the plan or its warnings for single and head of household.
14. **End to end.** For a tax with status `INCREASE` on a return where neither federal nor New York itemizes (`fed_itemizes` and `ny_itemizes` false, so the year's tax does not depend on withholding entries), entering `withheld` for that tax as `projected_withheld` + `extra_total` (household total on `spouses[0]` for joint, the spouse's own for separate, other jurisdictions left blank) gives an existing balance equal to `balance_after` (`research/30` "How to verify").

## 12. Fixed test cases

Two sets. The whole-household cases are `research/32` cases 1 to 13 (including 10a to 10c): input, the engine's year tax, and every expected output key, hand-worked under these rules. The cases below test the helper stage alone: both implementations expose it (`_internal.planWithholding` in the engine, `plan_withholding` in the reference) taking the year, filing status, home, the cleaned people (`workState`, `salary`, Yonkers worker flag, raw `paystub`), the raw `withholdingPlan`, and per return the ten values `fed_total_tax`, `fed_addl_medicare_withheld`, `ny_tax`, `nyc_tax`, `yonkers_tax`, `nj_total_tax`, `nj_property_credit`, `nj_eitc`, `nj_care_credit`, `nj_ctc`; it returns what `withholdingPlan` would hold. In the cases below the four New Jersey credits are 0 and the reason is `NONE` unless stated. Cases 1 and 2 are the `research/30` worked examples as whole households (the year's tax from the engine, as `research/30` reports it, checked 2026-12-12; `research/31` section 4 reproduced every input figure). "Blank" entries are omitted. NYC and Yonkers plans not mentioned are `NOT_APPLICABLE` with zeros. All years 2026 (so `penalty_free.provisional` true) unless stated.

### Case 1: New Jersey couple, both working in New York (`research/30` worked example 1)

Joint, NJ home, 2026. Spouse 1 salary 119,999.88, NY, `biweekly` (N 26), `checksLeft` 6, `payPerCheck` 4,615.38, fed so far 7,723.00 per check 386.15, ny so far 4,743.60 per check 237.18. Spouse 2 salary 79,999.92, NY, `semimonthly` (N 24), `checksLeft` 6, `payPerCheck` 3,333.33, fed 3,929.94 / 218.33, ny 2,794.86 / 155.27. No `withheld.*`. Year's tax (`research/30`): `fed_total_tax` 26,340, `fed_addl_medicare_withheld` 0, `ny_tax` 10,666, `nj_total_tax` 0 (credit for New York tax 8,570 equals the tax 8,570).

Federal: P = 772,300 + 6 x 38,615 + 392,994 + 6 x 21,833 = 772,300 + 231,690 + 392,994 + 130,998 = 1,527,982 cents; `projected_withheld` = floor(1,528,032 / 100) = 15,280; `remaining` = 26,340 - 15,280 = 11,060. Weights w_1 = 461,538 x 6 = 2,769,228, w_2 = 333,333 x 6 = 1,999,998, W = 4,769,226; smaller is Spouse 2: d_2 = floor((2 x 11,060 x 1,999,998 + 4,769,226) / 9,538,452) = floor(44,244,725,016 / 9,538,452) = 4,638 (11,060 x 0.41935... = 4,638.06); d_1 = 6,422. e_1 = ceil(6,422 / 6) = 1,071; e_2 = ceil(4,638 / 6) = 773. `extra_total` = 6,426 + 4,638 = 11,064; `balance_after` = -4.

New York State: P = 474,360 + 6 x 23,718 + 279,486 + 6 x 15,527 = 474,360 + 142,308 + 279,486 + 93,162 = 989,316; `projected_withheld` 9,893; `remaining` = 773. d_2 = floor((2 x 773 x 1,999,998 + 4,769,226) / 9,538,452) = floor(3,096,766,134 / 9,538,452) = 324 (324.16); d_1 = 449. e_1 = ceil(449 / 6) = 75; e_2 = ceil(324 / 6) = 54. `extra_total` 450 + 324 = 774; `balance_after` -1.

New Jersey: optional for both (NJ home, New York jobs), blank = 0; T 0, P 0: `BALANCED`. (Had New Jersey tax remained, it would be `PAY_DIRECTLY_NO_LINE` with reason `OUT_OF_STATE_EMPLOYER`, R3.)

The case counts all 6 paychecks as after the change (`checksBeforeChange` 0), as `research/30` did; `research/31` section 3 notes the 30-day rule may cost one or two of them, which the person would enter as `checksBeforeChange`.

Penalty-free: fed required = ceil(26,340 x 90 / 100) = 23,706; by_percent = 23,706 - 15,280 = 8,426; by_small = 26,340 - 15,280 - 1,000 + 1 = 10,061; figure 8,426. ny: T_p 10,666, paid 9,893, k 1; required = ceil(9,599.4) = 9,600 < 9,893: 0. nj: T_p 0: 0. Large extra: Spouse 1 1,071 + 75 = 1,146; 11,460,000 <= 50 x 461,538 and 114,600 + 38,615 + 23,718 <= 461,538; Spouse 2 827; 8,270,000 <= 50 x 333,333 and 82,700 + 21,833 + 15,527 <= 333,333: no warning.

| Tax | status | tax | projected | remaining | extra_total | balance_after | Spouse 1 (line, share, checks, extra) | Spouse 2 |
|---|---|---|---|---|---|---|---|---|
| fed | INCREASE | 26,340 | 15,280 | 11,060 | 11,064 | -4 | W4_STEP4C, 6,422, 6, 1,071 | W4_STEP4C, 4,638, 6, 773 |
| ny | INCREASE | 10,666 | 9,893 | 773 | 774 | -1 | IT2104_LINE3, 449, 6, 75 | IT2104_LINE3, 324, 6, 54 |
| nj | BALANCED | 0 | 0 | 0 | 0 | 0 | NONE, 0, 6, 0 | NONE, 0, 6, 0 |

`penalty_free` { fed 8,426, ny 0, nj 0 }. Warnings: none.

Case 1b: the same with `extraShareA` 1 (the `research/30` layout, all on the higher paying job). a = 10,000; w_2 = 0, so Spouse 1 gets all: fed e_1 = ceil(11,060 / 6) = 1,844 (`extra_total` 11,064, `balance_after` -4), ny e_1 = ceil(773 / 6) = 129 (`extra_total` 774, `balance_after` -1); Spouse 2 all 0 with line "NONE" and `checks` 6. These match `research/30` ("W-4 Step 4(c): 0 + 1,844", "IT-2104 line 3: 129").

### Case 2: New York City single filer after a raise (`research/30` worked example 2)

Single, NYC home, 2026. Salary 99,999.96, NY, `semimonthly`, `checksLeft` 6, `payPerCheck` 4,583.33; fed 9,327.48 / 640.42, ny 3,540.60 / 231.30, nyc 2,686.44 / 172.86. Year's tax (`research/30`): fed 13,176 (Additional Medicare 0), ny 4,861, nyc 3,175.

- fed: P = 932,748 + 6 x 64,042 = 1,317,000; projected 13,170; remaining 6; e = ceil(6 / 6) = 1; `INCREASE`, `extra_total` 6, `balance_after` 0.
- ny: P = 354,060 + 6 x 23,130 = 492,840; projected 4,928; remaining -67; `OVER_WITHHELD`, `over_per_check` floor(67 / 6) = 11, share 67, `balance_after` -67.
- nyc: P = 268,644 + 6 x 17,286 = 372,360; projected 3,724; remaining -549; `OVER_WITHHELD`, `over_per_check` floor(549 / 6) = 91, share 549, `balance_after` -549.
- nj: `NOT_APPLICABLE`.
- Penalty-free: fed by_small = 13,176 - 13,170 - 999 < 0: 0. ny (combined, R1): T_p = 4,861 + 3,175 = 8,036, paid 4,928 + 3,724 = 8,652, k 2; T_p - paid = -616 (the combined refund `research/31` section 4 computes): 0. nj 0. No warnings.
- The New York outputs stay per tax (R7): the state plan shows a 67 refund and the city plan a 549 refund; no allowance count is given for either (R2; `research/30` had found about 52 city allowances would be needed).

### Case 3: refund with a Step 3 entry

Single, NJ home, works NJ, `biweekly` (N 26), `checksLeft` 10, `payPerCheck` 3,000. fed 6,400.00 / 400.00; nj 1,500.00 / 60.00. Values: fed_total_tax 9,000, Additional Medicare 0, nj_total_tax 2,000.

- fed: P = 640,000 + 10 x 40,000 = 1,040,000; projected 10,400; remaining -1,400. x = 1,400, m = 10; 140,000 <= 40,000 x 10 = 400,000, not capped. `step3_add` = floor(1,400 x 26 / 10) = 3,640; applied = floor(3,640 x 10 / 26) = 1,400. `DECREASE_STEP3`, line W4_STEP3, `balance_after` 0.
- nj: P = 150,000 + 10 x 6,000 = 210,000; projected 2,100; remaining -100; `OVER_WITHHELD`, `over_per_check` floor(100 / 10) = 10, `balance_after` -100.
- ny: `NOT_APPLICABLE`. Penalty-free: all 0.

Case 3b (capped): the same with fed 9,600.00 / 50.00. P = 960,000 + 50,000 = 1,010,000; projected 10,100; remaining -1,100; 110,000 > 5,000 x 10 = 50,000, capped: `step3_add` = floor(5,000 x 26 / 100) = 1,300; applied = floor(1,300 x 10 / 26) = 500. `DECREASE_STEP3_CAPPED`, `balance_after` = -1,100 + 500 = -600.

Case 3c (nothing to cut): the same with fed 10,400.00 / 0.00. P = 1,040,000; remaining -1,400; capped with `step3_add` = floor(0 x 26 / 100) = 0; the sum is 0: `OVER_WITHHELD`, reason `NONE`, `over_per_check` floor(1,400 / 10) = 140, line NONE, `balance_after` -1,400.

### Case 4: married filing separately, NY home, Spouse 1 works NY, Spouse 2 works NJ

Return A (Spouse 1, `monthly`, N 12, `checksLeft` 3, `payPerCheck` 5,000; fed 4,000 / 300; ny 1,500 / 150). Values: fed_total_tax 5,000, Additional Medicare 0, ny_tax 2,000, nj_total_tax 0.

- fed: P = 400,000 + 90,000 = 490,000; projected 4,900; remaining 100; e = ceil(100 / 3) = 34; `extra_total` 102; `balance_after` -2.
- ny: P = 150,000 + 45,000 = 195,000; projected 1,950; remaining 50; e = ceil(50 / 3) = 17, line IT2104_LINE3; `extra_total` 51; `balance_after` -1.
- nj: `NOT_APPLICABLE`. Penalty-free fed: 5,000 - 4,900 - 999 < 0: 0; ny 0; nj 0.

Return B (Spouse 2, `weekly`, N 52, `checksLeft` 4, `checksBeforeChange` 1, so m = 3, `payPerCheck` 1,500; fed 2,400 / 50; nj 1,600 / 30; ny blank). Values: fed_total_tax 3,000, ny_tax 200 (after the credit for New Jersey tax), nj_total_tax 1,800.

- fed: P = 240,000 + 4 x 5,000 = 260,000; projected 2,600; remaining 400; e = ceil(400 / 3) = 134; `extra_total` 402; `balance_after` -2.
- nj: P = 160,000 + 4 x 3,000 = 172,000; projected 1,720; remaining 80; e = ceil(80 / 3) = 27, line NJW4_LINE5; `extra_total` 81; `balance_after` -1.
- ny: optional for Spouse 2 (blank = 0), no line (R3, NYS-50 part 3-B): projected 0, remaining 200, `PAY_DIRECTLY_NO_LINE`, reason `OUT_OF_STATE_EMPLOYER`, `direct_payment` 200, `due_date` "2027-01-15", `balance_after` 0.
- Penalty-free: fed 3,000 - 2,600 - 999 < 0: 0; ny 200 - 0 - 299 < 0: 0; nj 1,800 - 1,720 - 399 < 0: 0.
- `extraShareA` has no effect on either return (invariant 12).

### Case 5: New Jersey resident working in New Jersey, joint, Spouse 2 not working

Joint, NJ home. Spouse 1 NJ, `semimonthly` (N 24), `checksLeft` 8, `checksBeforeChange` 2 (m = 6), `payPerCheck` 6,000; fed 7,000.40 / 300.00; nj 2,200.00 / 90.00. Spouse 2 `workState` "none", no paystub. Values: fed_total_tax 12,000, Additional Medicare 0, nj_total_tax 3,000.

- fed: P = 700,040 + 8 x 30,000 = 940,040; projected floor(940,090 / 100) = 9,400; remaining 2,600. Only Spouse 1 eligible: e = ceil(2,600 / 6) = 434; `extra_total` 2,604; `balance_after` -4. Spouse 2: line NONE, checks 0.
- nj: P = 220,000 + 8 x 9,000 = 292,000; projected 2,920; remaining 80; e = ceil(80 / 6) = 14; `extra_total` 84; `balance_after` -4.
- ny: `NOT_APPLICABLE`.
- Penalty-free fed: required = 10,800; by_percent 1,400; by_small 12,000 - 9,400 - 999 = 1,601; figure 1,400. nj: 3,000 - 2,920 - 399 < 0: 0. ny 0. Large extra: 434 + 14 = 448 <= 3,000: none.

### Case 6: New York City resident, large extra

Single, NYC home, works NY, `monthly` (N 12), `checksLeft` 2, `payPerCheck` 4,000; fed 15,000 / 900; ny 3,800 / 300; nyc 2,300 / 200. Values: fed_total_tax 20,000, Additional Medicare 0, ny_tax 5,000, nyc_tax 3,000.

- fed: projected 15,000 + 1,800 = 16,800; remaining 3,200; e = 1,600 (W4_STEP4C); `balance_after` 0.
- ny: projected 3,800 + 600 = 4,400; remaining 600; e = 300 (IT2104_LINE3); `balance_after` 0.
- nyc: projected 2,300 + 400 = 2,700; remaining 300; e = 150 (IT2104_LINE4); `balance_after` 0.
- Large extra: E_sum = 1,600 + 300 + 150 = 2,050. Exceeds-pay test: 205,000 + 90,000 + 30,000 + 20,000 = 345,000 <= 400,000, no. Half-pay test: 2,050 x 10,000 = 20,500,000 > 50 x 400,000 = 20,000,000: warning `Spouse 1 extra withholding is more than half of each paycheck.`
- Penalty-free fed: required 18,000; by_percent 1,200; by_small 20,000 - 16,800 - 999 = 2,201; figure 1,200. ny: T_p 8,000, paid 7,100, k 2 (floor 600); required 7,200; by_percent 100; by_small 8,000 - 7,100 - 599 = 301; figure 100. nj 0.

### Case 7: Yonkers job for a New Jersey resident

Single, NJ home, works NY, `workInYonkers` true, `biweekly` (N 26), `checksLeft` 5, `payPerCheck` 2,500; fed 6,500 / 300; ny 2,400 / 110; yonkers 180 / 10; nj blank. Values: fed_total_tax 8,000, Additional Medicare 0, ny_tax 3,000, yonkers_tax 250, nj_total_tax 30 (a small New Jersey tax left after the credit for New York and Yonkers tax).

- fed: projected 6,500 + 1,500 = 8,000; remaining 0: `BALANCED`.
- ny: projected 2,400 + 550 = 2,950; remaining 50; e = 10 (IT2104_LINE3); `balance_after` 0.
- yonkers: required (Yonkers worker), projected 180 + 50 = 230; remaining 20; no line for the nonresident earnings tax (R3): `PAY_DIRECTLY_NO_LINE`, reason `ASK_EMPLOYER_YONKERS`, `direct_payment` 20, `due_date` "2027-01-15".
- nj: optional (blank = 0), projected 0, remaining 30; no NJ-W4 line at a New York-only employer (R3): `PAY_DIRECTLY_NO_LINE`, reason `OUT_OF_STATE_EMPLOYER`, `direct_payment` 30, `due_date` "2027-01-15", `balance_after` 0.
- Penalty-free: fed 0; ny (combined): T_p 3,250, paid 3,180, k 2 (floor 600): 3,250 - 3,180 - 599 < 0: 0; nj: 30 - 0 - 399 < 0: 0.

### Case 8: zero paychecks left

Joint, NJ home. Spouse 1 NY, `biweekly`, `checksLeft` 0, `payPerCheck` 5,000; fed 18,000 / 600; ny 6,100 / 250. Spouse 2 NJ, `monthly`, `checksLeft` 0, `payPerCheck` 4,000; fed 9,000 / 700; nj 2,000 / 100. Values: fed_total_tax 30,000, Additional Medicare 0, ny_tax 6,000, nj_total_tax 2,500.

- fed: projected 27,000; remaining 3,000; both have a W-4 line but m = 0: `PAY_DIRECTLY_TOO_LATE`, reason `TOO_LATE`, `direct_payment` 3,000, `due_date` "2027-01-15", `balance_after` 0.
- ny: projected 6,100 (Spouse 2 neither required nor optional, blank = 0); remaining -100; E empty, Spouse 1 has a line: `OVER_WITHHELD`, reason `TOO_LATE`, `over_per_check` 0, `balance_after` -100.
- nj: projected 2,000 (Spouse 1 optional, blank = 0); remaining 500; line only for Spouse 2, m = 0: `PAY_DIRECTLY_TOO_LATE`, reason `TOO_LATE`, `direct_payment` 500, `due_date` "2027-01-15".
- Penalty-free: fed required 27,000 = paid: 0. nj required = ceil(2,500 x 80 / 100) = 2,000 = paid: 0. ny 0. Every person: checks 0, all per-person amounts 0, line NONE.
- The same results with every "per check" entry left blank (n = 0, section 4 "Partial entries").

### Case 9: no helper input

Any existing vector with no `paystub`: no `withholdingPlan` key; output byte-identical (invariant 1). Also with `withholdingPlan.extraShareA` 0.3 (and 2) alone, with `paystub: {}`, `paystub: []`, `paystub: {"frequency": ""}` and `paystub: {"unknownKey": 5}` on both people.

### Case 10: Yonkers resident, state and Yonkers each on their own line (R4)

Single, Yonkers home, works NY, `monthly` (N 12), `checksLeft` 4, `payPerCheck` 5,000; fed 10,000 / 500; ny 2,800 / 250; yonkers 500 / 40. Values: fed_total_tax 12,000, Additional Medicare 0, ny_tax 4,000, yonkers_tax 700.

- fed: projected 10,000 + 2,000 = 12,000; `BALANCED`.
- ny: projected 2,800 + 1,000 = 3,800; remaining 200; e = 50 (IT2104_LINE3); `balance_after` 0.
- yonkers: projected 500 + 160 = 660; remaining 40; e = 10 (IT2104_LINE5); `balance_after` 0. The line 3 extra of 50 does not raise Yonkers withholding (R4), so the Yonkers figure is not reduced by 16.75% of it.
- Penalty-free: ny combined T_p 4,700, paid 4,460, k 2 (floor 600): 4,700 - 4,460 - 599 < 0: 0. fed 0, nj 0.

### Case 11: New Jersey refundable credit in the penalty test

Joint, NJ home, both NJ (stage level). Values: nj_total_tax 2,883, nj_care_credit 420, other credits 0; New Jersey projected 1,845 (any stub entries giving P = 184,500). nj remaining 1,038. Penalty: T_p = 2,883 + 420 = 3,303; paid = 1,845 + 420 = 2,265; required = ceil(3,303 x 80 / 100) = 2,643; by_percent 378; by_small 1,038 - 399 = 639; `penalty_free.nj` 378. (Whole household: `research/32` case 13.)

### Outside check

Pub 505 example: "$4,459 ÷ 49 remaining paydays" gives "$91" (`research/29` 2a, W7 page 5): one eligible person, remaining 4,459, m 49: e = ceil(4,459 / 49) = 91, `extra_total` 4,459, `balance_after` 0.

## 13. Export format

Format stays 1; only optional fields are added (`docs/export-format.md` rules 1 to 3). Empty fields are left out. Each is the calculation's own input name (rule 4).

| Field | Type | Meaning | Default |
|---|---|---|---|
| `you.paystub.frequency` / `spouse.paystub.frequency` | "weekly", "biweekly", "semimonthly", "monthly" | How often paid | empty |
| `you.paystub.checksLeft` / `spouse.` | integer | Paychecks still to come this year | empty |
| `you.paystub.checksBeforeChange` / `spouse.` | integer | Of those, how many come before a new form could take effect | empty (0) |
| `you.paystub.payPerCheck` / `spouse.` | money | Gross pay per remaining paycheck | empty |
| `you.paystub.withheldToDate.fed`, `.ny`, `.nyc`, `.yonkers`, `.nj` / `spouse.` | money | Withheld so far this year, from the latest pay stub | empty |
| `you.paystub.withheldPerCheck.fed`, `.ny`, `.nyc`, `.yonkers`, `.nj` / `spouse.` | money | Withheld on the latest regular paycheck | empty |
| `withholdingPlan.extraShareA` | number, 0 to 1 | Your share of extra withholding (joint); the page shows it as a choice "by pay", "all on you", "all on your spouse" or a percentage | empty (by pay) |

`paystub` entries are each person's own in every filing status (unlike `withheld`). A file without them imports exactly as before; a page from before them skips them as unknown fields and lists them (export-format "Import").

## 14. Page notes (not rules)

- A collapsed section per working person: "Plan the rest of the year". Asks, in plain words: how often you are paid; how many paychecks are left this year; how many of those come before a new form could start; gross pay per paycheck; for each tax shown on the stub, the amount taken out so far this year and on the latest paycheck. Show only the taxes of section 5 for that person (required and optional ones). The page offers whole numbers only for the two counts, up to the bound of section 10.
- Next to "paychecks left": "Count the paychecks you will actually get. In some years there are 27 every-two-weeks or 53 weekly paydays." (C4.)
- Next to "paychecks before a new form could start": "Your employer has up to about 30 days to use a new form" with the quote "begin withholding no later than the start of the first payroll period ending on or after the 30th day from the date when you received the replacement Form W-4" (`research/29` 1e, W5 page 26).
- Show per person and tax: "Add $X to line Y of form Z", the remaining refund or amount owed, and for pay-directly statuses "Pay $X directly by <date>" with the reason in plain words (too late in the year; "this form has no line for it, ask your employer or pay directly"; or, for `NO_JOB_FOR_TAX`, "no job here withholds this tax"). For New York and New Jersey over-withholding: "About $X too much is taken out of each paycheck; you get it back when you file."
- For an `INCREASE` or `DECREASE_*` result add the January note: "In January, give your employer a new form again: an amount sized for the last few paychecks of this year is far too much for a whole year" (`research/29` 2a, W7 page 18: "The later in the year you change your Form W-4, the more important it is that you submit a new form the following January.").
- Federal Step 3: "Add $X to the amount on Step 3 now (0 if blank). Leave Step 4(c) as it is. This is the IRS method when your current W-4 is a <year> form; if your W-4 is from an earlier year, fill in a new <year> W-4 the same way and add $X on Step 3." (R5: Pub 505 "If your withholding to date was figured based on a 2026 Form W-4", `research/31` 2.4.) If capped: "This only brings federal withholding to zero; if Step 4(c) has an amount, lower it first." For a federal `OVER_WITHHELD` with a person in E: "No federal income tax is taken out of your paychecks now, so a new form cannot lower it; you get it back when you file."
- Never suggest a total amount to withhold, only an amount added to the line (`research/31` M4). Never suggest more allowances on IT-2104 or NJ-W4 to cut withholding (R2): "You get the extra back when you file. Allowances on the New York and New Jersey forms follow their worksheets, not the refund."
- Penalty-free note: "Paying at least $X more through withholding is enough to avoid a penalty. To owe nothing, use the amounts above." The New York note is one figure for state, city and Yonkers together (R1). For a pay-directly status: "A payment made in January counts only from that date; a penalty for earlier in the year may still apply." For 2026 add: "The 2026 federal and New York penalty forms are not out yet; this uses this year's IRS and New York rules as published so far." (R9)
- Next to a January due date (optional): federal "You don't have to make the payment due January 15 if you file your return by February 2, 2026 (2025 tax) or February 1, 2027 (2026 tax) and pay the entire balance due"; New York "If you file your New York return on or before January 31 and pay the full balance, you do not have to make the January 15 payment" (`research/32` CHECK 3, P13 to P15).
- New York and New Jersey dollar lines work only by agreement with the employer ("under special agreement with your employer", `research/29` 4a N1; "An agreement in writing", 5b J2 page 10).
- Reason `OUT_OF_STATE_EMPLOYER`, New Jersey tax at a New York job: "Your employer is in New York and does not have to withhold New Jersey tax. It may agree to; otherwise pay New Jersey directly with an estimated payment (NJ-1040-ES)." New York, New York City or Yonkers tax at a New Jersey job: "Your employer is in New Jersey and does not have to withhold New York tax. It may agree to; otherwise pay New York directly with an estimated payment (IT-2105)." (R3; NYS-50 part 3-B, NJ-WT pages 8 and 10, `research/31` 2.1, 2.2.)
- Reason `ASK_EMPLOYER_YONKERS`: "No form line is set out for the Yonkers tax on people who work in Yonkers but live elsewhere. Ask your employer whether it will withhold more, or pay it directly with an estimated payment (IT-2105)." (R3; `research/31` section 5 item 4.)
- A Yonkers resident: "Extra on line 3 does not raise the Yonkers amount; the Yonkers extra goes on line 5." (R4)
- Always: "This is an estimate from the numbers you entered. It assumes each remaining paycheck withholds what the latest one did."
- Offer, by button only, to copy the projected totals into "taxes already paid" (`research/30` decision 2, recommended; not decided by the owner, so the page only offers it).
- Each helper warning needs a `WARNING_REWRITES` and `WARNING_KINDS` entry (`docs/spec.md` section 11).

## 15. What the helper does not cover

From `research/31` section 3 (R8). None changes a computation; each is a page note near the helper.

| # | Topic | Official text (`research/31` section 3) | What the page says |
|---|---|---|---|
| M1 | Two employers in one year and Social Security | Pub 505 (2026) page 24: "you will have excess social security or tier 1 railroad retirement tax withholding for 2026 only if your wages and compensation from two or more employers are more than $184,500" | "If you changed jobs this year and earned more than $184,500 in total, some Social Security tax may come back to you when you file. The plan does not count it." |
| M2 | Additional Medicare Tax restarts at each employer | Pub 15 (2026) page 30: "You're required to begin withholding Additional Medicare Tax in the pay period in which you pay wages in excess of $200,000 to an employee" | "With two employers in one year, each starts the extra 0.9% Medicare withholding only above $200,000 of its own pay, so the calculator may count more of it as already withheld than your stubs show." |
| M3 | New Jersey withholding wages differ from federal | NJ-WT page 6: subject to withholding: "Employee contributions to retirement plans other than a 401(k) in the year they are made", "401(k) contributions that exceed the federal limit" | Nothing for the plan (it works from the stub). The page says: "Use the New Jersey amounts on your stub as shown; they can be figured on different pay than the federal ones." |
| M4 | Withholding cannot be a fixed amount, only an addition | Pub 15 (2026) page 26: "Your employees may not base their withholding amounts on a fixed dollar amount or percentage. However, an employee may specify a dollar amount to be withheld each pay period in addition" | Every number is shown as "add $X to line Y", never as a total to withhold (section 7.5) |
| M5 | Claiming exempt | Form W-4 (2026) page 2: "You will need to submit a new Form W-4 by February 16, 2027"; Pub 15 (2026) page 27: "an employee must give you a new Form W-4 by February 15" | The plan never suggests "exempt". If the person asks: "Exempt is only for people who owed no federal income tax last year and expect to owe none this year; it is not a way to lower withholding." |
| M6 | Years with 27 biweekly or 53 weekly paydays | Pub 505 (2026) page 18 multiplies by "the total number of paydays in 2026"; Pub 15-T Worksheet 1A divides Step 3 by Table 3's count ("Biweekly ... 26") | Covered by C4: the person enters the paychecks actually left (up to 27 or 53) and Step 3 uses Table 3's count, which is what the employer divides by. The page note of section 14 asks for the actual count |

## 16. Verification plan

- Fixed vectors (`tests/vectors.test.js`, `tests/reference/test_ref.py`): `research/32` cases 1 to 13 end to end (whole household, every key of `withholdingPlan`); section 12 cases 1, 1b, 2 end to end and at stage level; section 12 cases 3 to 11 at stage level; the Pub 505 outside check. Cases 1 and 2 of section 12 also pin the engine's year tax (26,340; 10,666; 13,176; 4,861; 3,175), and each `research/32` case lists its engine values; if the engine's tax changes, recompute the helper expectations by the same steps.
- Differential (`tests/diff/`): both builds compare every key of `withholdingPlan` (warnings as sets), and `values`, `warnings` unchanged, on generated households. Generator sets:
  - `plan-none`: every existing set with no paystub (invariant 1), and with `paystub` `{}`, `[]`, `"x"`, all-blank entries, unknown keys only, and `withholdingPlan.extraShareA` alone (in and out of range).
  - `plan-joint-*`: both people working, every home, work-state mix (NY, NY in Yonkers, NJ) and frequency pair; `extraShareA` null, 0, 1, random with up to 4 decimals, 0.5 with equal and unequal pay; shortfall, excess, zero; pay per paycheck up to 10,000,000 dollars (the split product above 2^53).
  - `plan-separate-*` and `plan-single-*`, `plan-hoh-*`: every home and work state.
  - `plan-partial-*`: one required entry blank, per-check blank with `checksLeft` 0 and 1, optional entries blank, unknown frequency (strings of other case, numbers, booleans), non-number strings, booleans in number fields, negatives, `checksLeft` above M, fractional, `checksBeforeChange` above `checksLeft`, one working spouse without a paystub, a working spouse with salary 0 without a paystub, `workState` "none" with a paystub.
  - `plan-edges`: m = 0 and 1; m = M = N + 1 (27, 53); remaining -1, 0, 1; x_i x 100 equal to W_pc x m_i (cap boundary); W_pc 0 with an excess; both people capped at 0; the half-pay boundary (E_sum x 200 equal to p and +1 cent) and the exceeds-pay boundary (E_sum x 100 + W_sum equal to p and +1 cent); penalty boundaries (T_p - paid = floor - 1, floor, floor + 1; required - paid = -1, 0, 1); New Jersey refundable credits above 0; negative T; `extraShareA` with 5 decimals at a round4 half.
  - `plan-yonkers-*`, `plan-cross-*`: Yonkers workers at every home but Yonkers, Yonkers residents, NJ-home NY workers with and without NJ entries, NY-home NJ workers with and without NY entries.
- Property checks (both builds): invariants 3 to 13 on every generated household; invariant 14 by rerunning `computeTaxes` with `withheld` filled from the plan for households where neither federal nor New York itemizes.
- Outside checks: Pub 505 Worksheet 1-5 example ($4,459 / 49 = $91, W7 page 5). No outside tool computes the Worksheet 1-5 result for New York or New Jersey (`research/29` section 7); the IRS Tax Withholding Estimator implements Worksheet 1-5 for federal (W11) and can be used for manual spot checks of the federal Step 4(c) only.
- Page tests: `tests/ui.test.js` and `tests/e2e.test.js` type section 12 cases 1, 2 and 6 and `research/32` cases 3, 10a and 13 into the page and compare every shown number and warning text.

## 17. Checks (all settled)

Settled by `research/31` and the rulings in the first draft: the 2026 safe-harbour values (provisional flag, R9); the New York count of taxes k (IT-2105.9-I line 15 worksheet, R1); the Yonkers nonresident line 5 (no line, R3); the cross-state employer cases (no line, R3); a line 3 extra and Yonkers resident withholding (R4). Numbers 1, 4, 5 and 8 were retired earlier. Settled on 2026-12-13 from official text (`research/32` section 1):

| Check | Question | Settlement |
|---|---|---|
| CHECK 2 | What "tax" and "paid" are in the federal and New Jersey penalty tests | Federal: Form 2210 line 4 is `fed_total_tax` exactly; paid includes Additional Medicare withheld (line 25d). New Jersey: line 1 is NJ-1040 line 50, the tax before the refundable credits, and line 2 counts the credits as paid; the first draft's base was wrong whenever a New Jersey refundable credit is above 0 (fixed in section 8; `research/32` case 13: 378, not 462). New York confirmed: line 12 is the sum of the three tax keys |
| CHECK 3 | 2025 federal and New York last due dates | "Jan. 15, 2026" (Form 1040-ES 2025 page 3) and "January 15, 2026" (IT-2105-I 2025 page 1, IT-2105 2025); both 2026 dates re-confirmed; no weekend or holiday shift applies |
| CHECK 6 | 27 or 53 paydays | C4: count entered up to 53 / 27 / 24 / 12; Step 3 uses Table 3's count, which is what the employer divides by, so the cut per paycheck is exact in any year |
| CHECK 7 | Cents or whole dollars on the form lines | All lines accept cents (IT-2104 and NJ-W4 two-decimal fields; W-4 unformatted), none requires them; whole dollars kept (C3), up for an extra and down for a decrease |
| CHECK 9 | Extra larger than the paycheck | No official rule; never capped; PW12 when extra plus current withholding exceeds gross pay per paycheck, PW11 (half of pay) otherwise (C5) |

## 18. Open questions

None blocks building. For the owner to confirm (each already decided in the text, cheap to change before the page ships):

1. The exceeds-pay warning (C5) is new: a second warning beside the owner's half-of-pay one, worded to say "pay the rest directly".
2. A joint return where one working spouse has no complete stub shows no plan at all (C6), rather than a plan for the other spouse alone.

## 19. Review log

Adversarial review of 2026-12-13. Each change and why:

1. Terms section added (JSON object, number, blank, whole number, cents, integer arithmetic, `BigInt` for the split product). Before, booleans in Python, arrays as "objects", `NaN`, `" "`, and a split product above 2^53 (pay 10,000,000 x 53 checks x a large balance) could each give the two builds different results.
2. Absent paystub defined over the 14 stub entries, with a non-object `withheldToDate` counting as blank; unknown keys ignored. Before, "every key below is blank" did not say what a nested object or an unknown key counted as.
3. Check and warning numbering separated (checks V1 to V8, warnings PW1 to PW12). Before, check H9 issued warning H2 and warning H9 was a different string, so "warning H9" was ambiguous.
4. V3 and V4 ordering fixed: one warning per field with the final value; V3 runs only with a usable frequency (its bound depends on it); V4 only with a usable `checksLeft`. Before, multiple clamps on one value ("each change warns") could give one or two warnings.
5. PW3 no longer echoes the entered value. "By its string form" differs between JavaScript and Python for 7.0, `true` and objects.
6. `checksLeft` bound raised from N to M (53 / 27 / 24 / 12) and Step 3 tied to Table 3's count (CHECK 6, C4). Before, a person with 27 paydays left was clamped to 26 with a warning, and the plan spread the shortfall over one paycheck too few.
7. Blank "withheld per paycheck" with no paychecks left now counts as 0 instead of making the plan `MISSING_INPUT` (it multiplies nothing).
8. `PW10` (missing entry) fires only on a `READY` return; before, it was unclear whether an `INCOMPLETE` return also produced it.
9. `NOT_APPLICABLE` defined with "applicable" (section 5) and P = 0; a non-applicable tax with an amount runs the normal steps. Shortfall with no line and no optional holder gets a new reason `NO_JOB_FOR_TAX`; before, it fell to `OUT_OF_STATE_EMPLOYER`, which would tell a New Jersey resident with no New York job that their employer is in New York.
10. Federal excess where nothing can be cut (every eligible person's current federal withholding is 0, or every `step3_add` rounds to 0) is `OVER_WITHHELD` with `over_per_check`, not `DECREASE_STEP3_CAPPED` with a Step 3 entry of 0. Case 3c added; `research/32` case 13 hits it.
11. `line` rule made exact (section 7.8): shown only when an amount goes on it. Before, a person in E with a share of 0 (for example `extraShareA` 1) had no stated line.
12. Penalty-free New Jersey base corrected (CHECK 2): T_p is NJ-1040 line 50 (`nj_total_tax` plus the four refundable credits) and the credits count as paid. Stage-level input now carries the four credit keys.
13. Penalty figures: null rule per figure stated; `k` counted from the people on the return whatever their stub; required defined as 0 for T_p <= 0.
14. `tax` is now T for every status (before, null for `MISSING_INPUT`, while the value was known). `balance_after` for `OVER_WITHHELD` stated.
15. Warnings compared as sets; order and duplicates are not part of the contract (JavaScript and Python sort non-ASCII strings differently).
16. Large-extra warning: only when E_sum > 0; second warning PW12 for extra plus current withholding above gross pay (CHECK 9, C5); PW12 replaces PW11.
17. Invariant 5 bound corrected: an uncapped person's shortfall from the Step 3 entry is below 1 + m / N, not N / m + 1 (that was looser and, for m > N, not the right shape). Invariant 8 (now) adds `IT2104_LINE4` outside NYC and `IT2104_LINE5` outside Yonkers, and the line-iff-amount rule. Invariant 11 (joint swap) now says the warnings swap their spouse tags; before, it claimed identical return-level output while the warning strings name the spouse. Invariant 14 (end to end) names both itemizing flags. Invariants renumbered (7b, 7c became 8, 9).
18. Invariant 1 made checkable: the existing validation never reads `paystub` or `withholdingPlan`; verified on today's engine (a negative `payPerCheck` and `extraShareA` 2 leave `values` and `warnings` unchanged). The helper never runs inside the `donation_savings` rerun.
19. Full home x job table added to section 5, with the status mapping; every line now belongs to a required tax (checked row by row).
20. Year parameters: 2025 due dates confirmed; 2026 New Jersey values confirmed (no longer "taken from the 2025 NJ-2210"); federal 2026 now also cites the 2026 draft Form 2210; the provisional page note names only federal and New York.
21. Fixed cases: order 9 before 10; cases 3c (nothing to cut) and 11 (New Jersey credit in the penalty) added; case 6 shows the exceeds-pay test; case 8 notes the blank per-check rule; case 1's large-extra check written in the cents form the rule uses. `research/32` adds 13 whole-household cases worked independently before the draft's cases were read; every number in the draft's own cases was right under its rules (`research/32` section 4).
22. Choices C4 to C6 and the review findings added to section 2; section 17 shows every check settled; section 18 lists the two items for the owner.

Each CHECK and how it was settled: see section 17 (sources and quotes in `research/32` section 1).

Still provisional: the 2026 federal safe-harbour values (only the early release draft of the 2026 Form 2210, P3, is published) and the 2026 New York values (IT-2105.9 and IT-2105.9-I for 2026 not published; IT-2105-I (2026) is). Both are flagged by `safeHarbourProvisional` and the page note.

### Orchestrator rulings after the two builds were compared (2026-12-13)

1. Exact arithmetic. Every helper amount is computed in whole cents with exact integers of any size, from the cleaned inputs to the last output. No step may lose precision or fail to finish, however large a valid input is (a per-paycheck entry of 1e15 dollars is valid and must give the exact result). Evidence: the JavaScript build lost 1 to 3 dollars on `projected_withheld` when a per-paycheck entry was 1e13 (cents sum above 2^53) and did not return at 1e15; the Python build was exact. Outputs that exceed the safe integer range are still reported as plain numbers, as the nearest representable value of the exact result; the comparison treats two builds as equal when both report that same value.
