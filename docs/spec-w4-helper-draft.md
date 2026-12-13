# Withholding helper rules (draft)

Draft of the rules for the withholding helper (the page calls it the W-4 helper). Once settled, sections 3 to 11 move into `docs/spec.md` as a new section and the decisions into `docs/decisions.md`. Both implementations build to this text: the JavaScript engine (`src/engine.js`) and the Python reference (`tests/reference/ref.py`). Every rule cites `research/29` (withholding forms, safe harbours, source ids W1 to W14, N1 to N13, J1 to J7), `research/30` (design options) or `research/31` (the review of both, which corrects them where they differ) by section. A rule marked `[CHECK n]` rests on something still not verified after `research/31`; section 17 lists each one and what settles it. Rulings the orchestrator made from `research/31` are marked R1 to R9 (section 2).

How to read the rules: the conventions of `docs/spec.md` (intro and section 5) apply. "Spouse tag" is "Spouse 1" or "Spouse 2". "Return" is a return of the existing calculation: one for joint, single and head of household, two for separate (`docs/spec.md` section 1). "Tax" (j) is one of five: `fed`, `ny` (New York State), `nyc`, `yonkers`, `nj`. Money inside the helper is kept in whole cents (integers) until the step that says otherwise; every division is integer arithmetic with the rounding named at that step, so no floating point decides a result.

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
17. Checks for the orchestrator
18. Open questions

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
| C1 | Penalty-free amount uses only this year's tax (90% federal and New York, 80% New Jersey, and the small-balance thresholds). No prior-year input | The safe harbour is "the smaller of" this-year and prior-year amounts (`research/29` 3a W9 page 1; 3b N12; 3c J5 page 3). Leaving out the prior-year route can only make the shown figure larger than the true minimum, never smaller, so the note is never wrongly "safe". The prior-year route needs last year's tax per jurisdiction and last year's AGI (the 110% switch above $150,000, $75,000 separate, W9 page 1, N12): at least three new inputs per return that nothing else on the page uses, for a figure the owner wants only as a note |
| C2 | "Too late" is decided by a count the person enters (paychecks still to come before a new form takes effect), not by a date. The engine has no date input | A new W-4 takes effect "no later than the start of the first payroll period ending on or after the 30th day" (`research/29` 1e, W5 page 26; confirmed `research/31` section 3, Pub 505 (2026) page 6), but an employer may apply it sooner (`research/30` hard case 7), and only the person knows their pay dates |
| C3 | The extra is rounded up to a whole dollar per paycheck; a decrease is rounded down | Rounding up meets "owe nothing" (O2); rounding down never makes a decrease cause an amount owed. `research/30` "Not verified": rounding up is a page choice; Pub 505 gives none (`research/29` 2a: "Publication 505 does not say how to round the line 6 amount") `[CHECK 7]` |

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
| R9 | 2026 penalty instructions not published (2026 Form 2210 instructions, IT-2105.9-I, NJ-2210 all return 404 on 2026-12-12): the 2026 safe-harbour parameters carry a provisional flag and the page note says so | `research/31` section 5 item 1 | sections 8, 9, 10, 14 |

## 3. Inputs

All new keys are optional. Names follow the existing input style (`docs/spec.md` section 2; camelCase inside `spouses[i]`, a household object like `allocation`). Each person enters their own pay stub in every filing status (unlike the existing `withheld`, which for joint holds the household total on `spouses[0]`).

| Key | Type | Default when missing | Meaning |
|---|---|---|---|
| `spouses[i].paystub` | object or null | absent | This person's pay stub entries. Absent when null, missing, not an object, or an object in which every key below is blank |
| `spouses[i].paystub.frequency` | "weekly", "biweekly", "semimonthly", "monthly" | blank | How often paid: every week, every two weeks, twice a month, every month |
| `spouses[i].paystub.checksLeft` | integer | blank | Regular paychecks still to come this year, after the latest pay stub |
| `spouses[i].paystub.checksBeforeChange` | integer | 0 | Of `checksLeft`, how many will be paid before a new form could take effect |
| `spouses[i].paystub.payPerCheck` | money | blank | Gross pay on each remaining paycheck |
| `spouses[i].paystub.withheldToDate.fed` / `.ny` / `.nyc` / `.yonkers` / `.nj` | money or null | blank | Income tax withheld so far this year (the stub's year-to-date column), per tax |
| `spouses[i].paystub.withheldPerCheck.fed` / `.ny` / `.nyc` / `.yonkers` / `.nj` | money or null | blank | Income tax withheld on the latest regular paycheck, per tax |
| `withholdingPlan.extraShareA` | number, 0 to 1, or null | null | Joint only: Spouse 1's share of each extra amount. Null: split by pay (section 7.4). 1: all on Spouse 1. 0: all on Spouse 2. Anything between: that share |

Blank means null, missing or the empty string. A value counts as a number only when it is a JSON number (a string, boolean, array or object is "not a number"). Money is any non-negative number; it is turned into whole cents by rounding half up to the cent (the existing `cents` rule) on entry. These figures come straight off a pay stub (`research/30` Design A inputs table; `research/29` 2b, W10: "Your most recent paystubs").

How the statuses read them: joint, both people of the one return; single and head of household, `spouses[0]` only, `spouses[1]` ignored entirely (as `docs/spec.md` filing status invariant 2); separate, each spouse's entries belong to that spouse's own return. `withholdingPlan.extraShareA` is read only for joint.

## 4. Validation, clamps, defaults and partial input

The helper runs after `computeTaxes` has finished (section 7.1). It reads the existing cleaned values: filing status after `docs/spec.md` section 3 check 0, home after check 0b, `workState` and `salary` after check 5, `workInYonkers` after check 5b. All helper warnings go into `withholdingPlan.warnings` (never into the existing `warnings`). Exact strings are in section 9.4; `<tag>` is the spouse tag, `<tax>` the tax name of section 9.4.

Helper requested: at least one person on the household's returns (section 3 "How the statuses read them") has a paystub that is not absent. If not requested, the result has no `withholdingPlan` key and nothing below runs.

Per person on a return, in this order:

| # | Check | Action |
|---|---|---|
| H1 | `workState` is "none" and paystub not absent | ignore the paystub, warning H1. The person is not active and does not make the return incomplete |
| H2 | `frequency` blank | person not active |
| H3 | `frequency` not blank and not one of the four strings (exact, case-sensitive) | person not active, warning H3 |
| H4 | `checksLeft` blank, or not a number | person not active; not a number also warns H7 with label `<tag> paychecks left` |
| H5 | `checksLeft` a number: N = periods per year for the frequency (section 10). Below 0: 0. Not a whole number: rounded down. Above N: N (a 27th or 53rd payday is not covered, section 15). Each change warns H5 with the value used | |
| H6 | `checksBeforeChange` blank: 0. Not a number: 0 with warning H7. Otherwise below 0: 0; not whole: rounded down; above `checksLeft` (after H5): `checksLeft`. Each change warns H6 | |
| H7 | `payPerCheck` blank, or not a number | person not active; not a number also warns H7 with label `<tag> pay per paycheck`. Negative: 0 with warning H8 |
| H8 | Each `withheldToDate.j`, `withheldPerCheck.j` | blank stays blank; not a number: blank with warning H7 (labels `<tag> <tax> withheld so far`, `<tag> <tax> withheld per paycheck`); negative: 0 with warning H8 |
| H9 | Paystub not absent and the person is not active after H2 to H7 (except H1) | warning H2 (once per person) |

A person is **active** when H1 does not apply and `frequency`, `checksLeft` and `payPerCheck` are all usable after H2 to H7. For an active person: n = `checksLeft`, b = `checksBeforeChange`, **effective checks** m = n - b (paychecks after the change), N = periods per year, p = `payPerCheck` in cents.

Household check:

| # | Check | Action |
|---|---|---|
| H10 | `withholdingPlan.extraShareA` (joint only) | blank or not a number: null (split by pay), no warning. Below 0 or above 1: clamp to 0 or 1, warning H10. Then round half up to 4 decimals (round4) and keep as an integer weight a = share x 10,000 (0 to 10,000) |

Return status (one per return, in this order):

| Status | When |
|---|---|
| `NO_INPUT` | No person on the return has a paystub that is not absent (H1 persons count as absent here) |
| `INCOMPLETE` | Some person on the return has a paystub that is not absent but is not active; or a person on the return with `workState` "NY" or "NJ" and `salary` above 0 is not active (warning H9 for that person) |
| `READY` | Otherwise |

Partial entries for one tax: for an active person, the tax j is **required** or **optional** for that person (section 5). If j is required and either of the person's two entries for j is blank, the tax plan for j on that return has status `MISSING_INPUT` (warning H11 once per person and tax). If j is optional or neither, a blank entry counts as 0. An entry given for a tax that is neither required nor optional is still counted (it was withheld, so the return refunds it, as `docs/spec.md` section 10 does for city and Yonkers withholding entered with no such tax).

## 5. Which taxes and form lines apply to which person

For an active person with `workState` "NY" or "NJ" (H1 removes "none"). "Yonkers worker" is as `docs/spec.md` section 1 (a New York job in Yonkers, home not Yonkers).

| Tax | Required (the employer must withhold it) | Optional (an employer may withhold it; blank = 0) | Form line for extra withholding |
|---|---|---|---|
| `fed` | every working person | | W-4 Step 4(c) to increase, Step 3 to decrease (`research/29` 1a W1; 2a W7 page 18; `research/31` section 6) |
| `ny` | `workState` "NY", every home: a nonresident working all days in New York is withheld on all wages (`research/29` 4c, N11 part I); a resident on all wages (N11 part F) | NY home and `workState` "NJ": an out-of-state employer "not required to withhold" but may agree to (`research/31` 2.2, NYS-50 part 3-B) | IT-2104 line 3 "New York State amount", only when `workState` "NY" (`research/29` 4a, N1; `research/31` section 6: part 3-P has no residence condition). None for `workState` "NJ" (R3) |
| `nyc` | NYC home and `workState` "NY": "All wages paid to a New York City resident are also subject to New York City income tax withholding" (N11 part G) | NYC home and `workState` "NJ" (NYS-50 part 3-B, as `ny`) | IT-2104 line 4 "New York City amount", only NYC home and `workState` "NY" (N1; `research/31` section 6: residents only). None for `workState` "NJ" (R3) |
| `yonkers` | Yonkers home and `workState` "NY" (resident withholding, 16.75% of the state amount, N7, N11 part H); a Yonkers worker (nonresident earnings tax, N11 part J) | Yonkers home and `workState` "NJ" (NYS-50 part 3-B, as `ny`) | IT-2104 line 5 "Yonkers amount", only Yonkers home and `workState` "NY" (N1; IT-2104-I "Yonkers residents (line 5)", `research/31` section 5 item 4). A line 3 extra does not raise it, so a Yonkers resident's Yonkers shortfall goes on line 5 by itself (R4). None for a Yonkers worker (R3) |
| `nj` | `workState` "NJ", every home: New Jersey withholds from residents and from nonresidents working in New Jersey (`research/29` 5c, J2 page 8; `research/31` 2.2) | NJ home and `workState` "NY": the employer "is not obligated" when New York's withholding is at least New Jersey's and may withhold by "agreement in writing" (`research/31` 2.1, J2 pages 8, 10) | NJ-W4 line 5 "additional withholdings you want deducted from each pay", only when `workState` "NJ" (`research/29` 5a, J1; J2 page 10 "Any additional amount listed on line 5 of the Form NJ-W4"). None for `workState` "NY" (R3) |

NJ-165 plays no part: it is only for Pennsylvania residents and military spouses (`research/29` 5c, J4).

Why a person has no line for a tax that concerns them (used for the reason code of section 7.5), first match:

| Reason code | When |
|---|---|
| `ASK_EMPLOYER_YONKERS` | tax `yonkers` and the person is a Yonkers worker |
| `OUT_OF_STATE_EMPLOYER` | every other case: `ny`, `nyc`, `yonkers` for a person with `workState` "NJ"; `nj` for a person with `workState` "NY" |

A tax plan for j on a return is **not applicable** when no person on the return has j as required or optional, the return's tax for j (section 7.1) is 0, and every entry for j on the return is blank or 0.

## 6. Relation to the existing inputs and outputs

- The helper never reads or changes `spouses[i].withheld.*`. Those keep their meaning ("Yearly totals for the household from the last pay stubs", `docs/export-format.md`; `docs/spec.md` sections 2 and 10).
- The existing balances (`fed_balance`, `ny_balance`, `nyc_balance`, `yonkers_balance`, `nj_balance`, and per return for separate) keep using `withheld.*` exactly as `docs/spec.md` section 10 says. The helper never changes them, nor `values`, `warnings`, `returns`, `filingStatus`, `home` (section 11 invariants 1 and 2).
- `salary` stays the whole year's gross pay. The helper does not check it against the pay stub (`research/30` "Income that changes during the year": the person enters pay to date plus pay per paycheck times paychecks left as the year's salary).
- The helper reads the year's tax from the finished result (section 7.1). Through the federal and state loop (`docs/spec.md` section 1, L1), federal tax for an itemizer depends on `withheld.*` where entered, else on the computed state tax. With `withheld.*` blank, the loop already assumes the state tax paid equals the year's tax, which is what the helper aims for. The helper does not rerun the calculation with its own projection.

## 7. Computation

Runs once per return with status `READY`, after the existing result is final (after the `donation_savings` rerun, which it does not read). For a return not `READY` every tax plan and `penalty_free` are null.

### 7.1 Tax to cover, per return (whole dollars)

From the return's `values` (joint and one-person: `values`; separate: `returns[r].values`):

| Tax | T (tax to cover) | Reason |
|---|---|---|
| `fed` | `fed_total_tax` - `fed_addl_medicare_withheld` | R6. This is the existing `fed_balance` formula (`docs/spec.md` section 10: `fed_total_tax` - `fed_withheld` - `fed_addl_medicare_withheld`) with `fed_withheld` left out; section 7.2 puts the projection in its place. Additional Medicare withholding enters here and only here: the stub's federal income tax line excludes it (`research/31` 2.5: "Pay stubs show it inside Medicare, not inside federal income tax"), the person never adds it to "withheld so far", and the helper never adds it to the projection |
| `ny` | `ny_tax` | |
| `nyc` | `nyc_tax` | |
| `yonkers` | `yonkers_tax` | |
| `nj` | `nj_total_tax` | |

T can be negative (refundable credits); the steps below handle that like any other value.

### 7.2 Projected withholding and the amount left (Worksheet 1-5 lines 2 to 5)

For each tax j and each active person on the return: W_td = withheld so far, W_pc = withheld per paycheck (cents; blank = 0 per section 4).

1. Projected, cents: P = sum over active people of (W_td + W_pc x n). Integer, exact. (Worksheet 1-5 line 4: "Add lines 2, 3a, and 3b"; line 3a "multiply the amount of federal income tax now being withheld each payday by the number of paydays remaining", `research/29` 2a, W7 page 18.) Every remaining paycheck counts here, including those before the change.
2. `projected_withheld` = round half up of P to whole dollars, computed as floor((P + 50) / 100). This is the rounding `docs/spec.md` section 10 applies to an entered withholding, so a person who copies the projection into `withheld.*` sees the same balance.
3. `remaining` = T - `projected_withheld`. Whole dollars, signed: above 0 is a shortfall S, below 0 is an excess X = -`remaining` (line 5).

Status for the tax, first match:

| Status | When |
|---|---|
| `MISSING_INPUT` | section 4 "Partial entries" |
| `NOT_APPLICABLE` | section 5 last paragraph |
| `BALANCED` | `remaining` = 0 |
| shortfall statuses | `remaining` > 0: section 7.3 to 7.5 |
| excess statuses | `remaining` < 0: sections 7.6 and 7.7 |

`MISSING_INPUT` and `NOT_APPLICABLE` carry null and 0 values as section 9 says; `BALANCED` carries zeros.

### 7.3 Who can take the extra

Eligible people E for tax j: active people on the return who have a form line for j (section 5) and m > 0. Order: by spouse index.

### 7.4 The split (joint, two eligible people)

Used for a shortfall S and for an excess X alike; D below is S or X (a whole dollar amount above 0).

- E has one person: that person gets D.
- E has two people (joint only): weights. If `extraShareA` is null: w_A = p_A x n_A and w_B = p_B x n_B (cents times all paychecks left, "pay for the rest of the year", O3); if both are 0, w_A = w_B = 1. If `extraShareA` is a number: w_A = a, w_B = 10,000 - a (section 4 H10). If one weight is 0 the other person gets all of D.
- The "smaller" person is the one with the smaller weight; equal weights: Spouse 1. With W = w_A + w_B: d_small = floor((2 x D x w_small + W) / (2 x W)) (D x w_small / W rounded half up to a whole dollar). d_other = D - d_small. So d_A + d_B = D exactly.
- A custom share or "all on one person" that names a person not in E (no line for that tax, or m = 0): that person's part goes to the other eligible person; with nobody eligible, section 7.5.

This follows Pub 505: "You can apply the amount on Worksheet 1-5, line 5, to only one job or divide it between the jobs any way you wish. For each job ... divide that amount by the number of paydays remaining" (`research/29` 2a, W7 page 5).

### 7.5 Shortfall (`remaining` > 0)

- E not empty: status `INCREASE`, reason `NONE`. Split S (section 7.4) into s_i. For each eligible person: `extra_per_check` e_i = ceil(s_i / m_i) = floor((s_i + m_i - 1) / m_i) whole dollars; e_i = 0 when s_i = 0. Line: W-4 Step 4(c) for `fed` ("Add the amount, if any, on Step 4(c) of your previous Form W-4 to the amount on line 6", W7 page 18), IT-2104 line 3, 4 or 5, NJ-W4 line 5 (section 5). Each tax has its own line: a Yonkers resident's `ny` extra goes on line 3 and the `yonkers` extra on line 5, each from its own shortfall (R4). The output is the amount to add to whatever is on that line now; it is always an addition, never a fixed total (`research/31` M4, Pub 15 page 26: "an employee may specify a dollar amount to be withheld each pay period in addition to the amount of withholding based on filing status"). `extra_total` = sum of e_i x m_i. `balance_after` = `remaining` - `extra_total` (0 or a small refund).
- E empty and at least one active person on the return has a form line for j (all with m = 0): status `PAY_DIRECTLY_TOO_LATE`, reason `TOO_LATE` (D1).
- E empty and nobody on the return has a form line for j: status `PAY_DIRECTLY_NO_LINE` (R3). Reason: `ASK_EMPLOYER_YONKERS` when j is `yonkers` and a person on the return is a Yonkers worker; otherwise `OUT_OF_STATE_EMPLOYER` (section 5).
- For both pay-directly statuses: `direct_payment` = S, `due_date` = the tax's last estimated payment due date for the year (section 10), `balance_after` = 0. Direct payment is the estimated tax payment (1040-ES, IT-2105, NJ-1040-ES; `research/30` hard case 7; IT-2105 named in NYS-50 part 3-B, `research/31` 2.2; NJ-1040-ES vouchers, `research/31` 2.1). Pub 505: "You can't give your employer a payment to cover federal income tax withholding on salaries and wages for past pay periods or a payment for estimated tax" (`research/29` 2a, W7 page 5).

### 7.6 Federal excess (`fed`, `remaining` < 0)

Pub 505 decrease: "Add the amount, if any, on Step 3 of your previous Form W-4 to the product of line 6 of Worksheet 1-5 multiplied by the total number of paydays in 2026 and enter the result on Step 3 of your new Form W-4" (`research/29` 2a, W7 page 18; confirmed `research/31` section 6). Pub 505 gives this for withholding "figured based on a 2026 Form W-4" (`research/31` 2.4); the helper does not test that condition, the page states it (R5, section 14). Step 3 is divided by all pay periods and the result is floored at 0 per period (Worksheet 1A lines 3b, 3c, `research/29` 1c, W3 page 10).

- E empty: status `OVER_WITHHELD`, reason `TOO_LATE` when some person has a line, no entry, `balance_after` = `remaining`.
- E not empty: split X (section 7.4) into x_i. For each eligible person with x_i > 0, compare the per-paycheck cut x_i / m_i with the current federal withholding per paycheck W_pc (cents):
  - x_i x 100 <= W_pc x m_i: `step3_add` = floor(x_i x N_i / m_i).
  - otherwise (the cut is more than the whole current withholding, which Step 3 cannot go below, line 3c): `step3_add` = floor(W_pc x N_i / 100), and the person is capped.
  - applied_i = floor(`step3_add` x m_i / N_i) whole dollars: what the entry removes over the m_i paychecks.
- Status `DECREASE_STEP3`, or `DECREASE_STEP3_CAPPED` when any person is capped. `balance_after` = `remaining` + sum of applied_i (0 or a small refund left; larger when capped).

### 7.7 New York and New Jersey excess (`ny`, `nyc`, `yonkers`, `nj`, `remaining` < 0)

Status `OVER_WITHHELD`, no form entry and never a count of extra allowances (O4, R2; IT-2104 has no dollar decrease line, `research/30` "Accuracy limits"; allowances need a certified entitlement, `research/31` 1.2). E empty: nothing per person, reason `TOO_LATE` when some person has a line, else `NONE`. E not empty: split X (section 7.4) into x_i; `over_per_check` = floor(x_i / m_i) whole dollars. `balance_after` = `remaining`.

### 7.8 Per-person fields when not used

For every person on the return, every tax plan lists the person (section 9.2). Fields not set by the steps above are 0 and `line` is "NONE".

### 7.9 Large-extra warning (D2)

Per active person: E_sum = sum over the five tax plans of that person's `extra_per_check`. Warn H12 when E_sum x 100 x 100 > 50 x p (more than 50% of gross pay per paycheck; `research/30` decision 7; `research/29` "Could not be verified" item 9: no rule sets a limit or an order `[CHECK 9]`). The extra is never capped at the pay.

## 8. Penalty-free amount

Per `READY` return, three figures (whole dollars, 0 or more): the least extra withholding, on top of the projection, that avoids the underpayment penalty by this year's figures alone (C1). Null when any tax plan it reads is `MISSING_INPUT`.

General form, with T_p the tax shown, paid the projected payments, pct and floor from section 10:

1. required = ceil(T_p x pct / 100), integer arithmetic: floor((T_p x pct + 99) / 100) for T_p >= 0.
2. by_percent = max(0, required - paid).
3. by_small = max(0, T_p - paid - floor + 1) (the balance after withholding must be "less than" the floor).
4. figure = min(by_percent, by_small). If T_p <= 0: 0.

| Figure | T_p | paid | pct | floor | Source |
|---|---|---|---|---|---|
| `penalty_free.fed` | `fed_total_tax` `[CHECK 2]` | fed `projected_withheld` + `fed_addl_medicare_withheld` | `fedSafeHarbourPercent` | `fedNoPenaltyBelow` | `research/29` 3a: "90% of your 2025 tax"; "less than $1,000" (W9 pages 1, 2); 2026 W7 pages 21, 24 |
| `penalty_free.ny` (one combined figure, R1) | `ny_tax` + `nyc_tax` + `yonkers_tax` | sum of the three `projected_withheld` | `nySafeHarbourPercent` | `nyNoPenaltyBelowPerTax` x k | `research/31` 1.1: IT-2105.9 (2025) line 1 "Total tax from your 2025 return before withholding", line 13 "Multiply line 12 by 90% (.90)", line 14 withholding "from Form IT-201, lines 72, 73, and 74" (state, city and Yonkers), line 15 "If the result is less than $300"; IT-2105.9-I line 15 "Multiply line e by $300" |
| `penalty_free.nj` | `nj_total_tax` | nj `projected_withheld` | `njSafeHarbourPercent` | `njNoPenaltyBelow` | `research/29` 3c: "at least 80% of your 2025 tax liability"; line 3 "If less than $400" (J5) `[CHECK 2]` |

For the federal figure, Additional Medicare withholding is part of "paid" because it is part of the tax (`fed_total_tax` includes Form 8959, `docs/spec.md` section 11) and counts as withholding (`research/31` 2.5, Pub 505 page 24). This is the same single count as section 7.1: T_p - paid = fed `remaining`.

k = the number of New York taxes the return is subject to (the IT-2105.9-I line 15 worksheet lines a to d, of which MCTMT is out of scope): New York State when the return has a New York return (IT-203 or IT-201); New York City at a NYC home; Yonkers when the return has a Yonkers home or a Yonkers worker (R1).

`penalty_free.provisional` (boolean) = `PARAMS[year].withholding.safeHarbourProvisional`: true for 2026, because the 2026 Form 2210 instructions, IT-2105.9-I and NJ-2210 are not published (all return 404 on 2026-12-12, `research/31` section 5 item 1); the 2026 figures rest on Pub 505 (2026), IT-2105-I (2026) and the 2025 NJ-2210 (R9).

Each figure is at most the shortfall of the same tax or taxes (`by_small` < T_p - paid), so it never exceeds owing nothing. The figure holds for withholding, which counts as paid evenly over the year (`research/29` 3a W9 page 4; 3b N12; 3c J5 line 6). An estimated payment counts on its date, and "The penalty is figured separately for each installment due date" (W9 page 1); so for a pay-directly status the page says an earlier-quarter penalty may still apply (`research/30` hard case 7).

## 9. Outputs

### 9.1 Where

`result.withholdingPlan` exists only when the helper is requested (section 4). Shape:

```
withholdingPlan: {
  returns: [ ReturnPlan, ... ],   // one per return; index r as the existing result (separate: r = spouse index)
  warnings: [ strings ]           // compared as a sorted list, each string once
}
ReturnPlan: {
  status: "READY" | "INCOMPLETE" | "NO_INPUT",
  people: [ spouse indices on the return ],   // joint [0, 1]; single, hoh [0]; separate [r]
  fed: TaxPlan | null, ny: TaxPlan | null, nyc: TaxPlan | null, yonkers: TaxPlan | null, nj: TaxPlan | null,
  penalty_free: { fed: int | null, ny: int | null, nj: int | null, provisional: bool } | null
}
```

### 9.2 TaxPlan

| Key | Type | Meaning |
|---|---|---|
| `status` | string, section 9.3 | |
| `reason` | string, section 9.3 | why no form entry: "NONE", "TOO_LATE", "OUT_OF_STATE_EMPLOYER", "ASK_EMPLOYER_YONKERS" |
| `tax` | int or null | T (section 7.1) |
| `projected_withheld` | int or null | section 7.2 step 2 |
| `remaining` | int or null | T - `projected_withheld`; positive owed, negative refund, before any change |
| `extra_total` | int | sum of `extra_per_check` x effective checks; 0 unless `INCREASE` |
| `direct_payment` | int | amount to pay directly; 0 unless a pay-directly status |
| `due_date` | string "YYYY-MM-DD" or null | section 10 date for a pay-directly status (null when the parameter is null); else null |
| `balance_after` | int or null | expected balance after the entries (or payment) |
| `people` | array, one per person in `ReturnPlan.people`, same order | PersonPlan |

PersonPlan:

| Key | Type | Meaning |
|---|---|---|
| `spouse` | 0 or 1 | |
| `line` | string, fixed list | "W4_STEP4C", "W4_STEP3", "IT2104_LINE3", "IT2104_LINE4", "IT2104_LINE5", "NJW4_LINE5", "NONE". The line this person's entry goes on this time; "NONE" when no entry (also for `over_per_check`) |
| `share` | int | d_i of section 7.4 (s_i or x_i), else 0 |
| `checks` | int | effective checks m (0 for a person not active) |
| `extra_per_check` | int | e_i (section 7.5), else 0 |
| `step3_add` | int | section 7.6, else 0 |
| `over_per_check` | int | section 7.7, else 0 |

`MISSING_INPUT`: `tax`, `projected_withheld`, `remaining`, `balance_after` null; every other number 0; `line` "NONE". `NOT_APPLICABLE` and `BALANCED`: numbers 0 (with `tax`, `projected_withheld`, `remaining` as computed), `balance_after` = `remaining`.

All amounts are whole dollars (integers). No other key is part of the contract.

### 9.3 Status codes (fixed list; code never builds a decision from free text)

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
| `OVER_WITHHELD` | tax | refund; amount per paycheck shown, no form entry |

Reason codes (tax level, fixed list): `NONE` (an entry was given, or nothing to do), `TOO_LATE` (a line exists but no paycheck is left after a change), `OUT_OF_STATE_EMPLOYER` (the person's only employer is in the other state and need not withhold this tax; pay directly), `ASK_EMPLOYER_YONKERS` (Yonkers nonresident earnings tax; no form line is stated; ask the employer or pay directly). `MISSING_INPUT`, `NOT_APPLICABLE`, `BALANCED`, `INCREASE` and `DECREASE_*` always carry `NONE`.

### 9.4 Warnings (exact strings)

Tax names: `fed` "federal", `ny` "New York State", `nyc` "New York City", `yonkers` "Yonkers", `nj` "New Jersey".

| # | String |
|---|---|
| H1 | `<tag> has no job; pay stub entries ignored.` |
| H2 | `<tag> withholding plan needs pay frequency, paychecks left and pay per paycheck.` |
| H3 | `<tag> pay frequency "<value>" is not known; use weekly, biweekly, semimonthly or monthly.` (value by its string form) |
| H5 | `<tag> paychecks left must be a whole number from 0 to <N>; set to <v>.` |
| H6 | `<tag> paychecks before the change must be a whole number from 0 to paychecks left; set to <v>.` |
| H7 | `<label> is not a number; left blank.` (H6's "not a number" case also uses this string, label `<tag> paychecks before the change`, and sets 0) |
| H8 | `<label> was negative; set to 0.` |
| H9 | `<tag> works but has no complete pay stub entries; the withholding plan for this return is incomplete.` |
| H10 | `withholdingPlan.extraShareA must be between 0 and 1; set to <v>.` |
| H11 | `<tag> <tax> withheld so far and withheld per paycheck are both needed.` |
| H12 | `<tag> extra withholding is more than half of each paycheck.` |

H9 replaces H2 for a working person with no paystub at all (one warning per person). Numbers in strings are written as plain integers (`<N>`, `<v>`); `<v>` for H10 is 0 or 1. The page rewrites each into plain words (`WARNING_REWRITES`), as `docs/spec.md` section 11 requires.

## 10. Year parameters

New group `PARAMS[year].withholding`; code never compares the year (hard rule 4). The large-extra share (50%) is a module constant `HELPER_EXTRA_WARN_PERCENT = 50` with a comment citing `research/30` decision 7 (a page choice, the same every year).

| Key | 2025 | 2026 | Source |
|---|---|---|---|
| `periodsPerYear.weekly` / `.biweekly` / `.semimonthly` / `.monthly` | 52 / 26 / 24 / 12 | 52 / 26 / 24 / 12 | `research/29` 1c and 6: Pub 15-T Table 3 "Monthly Semimonthly Biweekly Weekly ... 12 24 26 52" (W3 page 10; W4 page 9 "the same lines"); NYS-50-T-Y Table P (N7 page 25) agrees |
| `safeHarbourProvisional` | false | true | R9: the 2026 penalty instructions are not published (`research/31` section 5 item 1); every 2026 safe-harbour value below rests on Pub 505 (2026), IT-2105-I (2026) or the 2025 NJ-2210 |
| `fedSafeHarbourPercent` | 90 | 90 | 2025: W9 page 1 "90% of your 2025 tax"; 2026: W7 page 24 "90% of your total expected tax for 2026" (`research/29` 3a) |
| `fedNoPenaltyBelow` | 1000 | 1000 | 2025: W9 pages 1, 2 "less than $1,000"; 2026: W7 page 21 "at least $1,000" (estimated tax requirement; provisional) |
| `fedLastDueDate` | "2026-01-15" `[CHECK 3]` | "2027-01-15" | 2026: W7 page 25 "Jan. 15, 2027" (`research/29` 3a). 2025: not quoted in `research/29` |
| `nySafeHarbourPercent` | 90 | 90 | 2025: N12 "90% ... of the amount of tax shown"; 2026: N13 "at least 90%" (`research/29` 3b) |
| `nyNoPenaltyBelowPerTax` | 300 | 300 | 2025: IT-2105.9 line 15 "less than $300" and IT-2105.9-I "Multiply line e by $300" (`research/31` 1.1); 2026: N13 "at least $300 of either New York State, New York City, or Yonkers tax" (estimate requirement; provisional). Used once on the combined New York figure (R1) |
| `nyLastDueDate` (also New York City and Yonkers) | "2026-01-15" `[CHECK 3]` | "2027-01-15" | 2026: N13 "January 15, 2027" (`research/29` 3b). 2025: not quoted |
| `njSafeHarbourPercent` | 80 | 80 | J5 page 3 "at least 80% of your 2025 tax liability"; 2026 taken from the 2025 NJ-2210 (`research/29` 3c; provisional) |
| `njNoPenaltyBelow` | 400 | 400 | J5 line 3 "If less than $400"; 2026 as 2025 (provisional) |
| `njLastDueDate` | "2026-01-15" | "2027-01-15" | 2025: J5 "Jan 15, 2026"; 2026: J6 "JANUARY 15, 2027" (`research/29` 3c) |

A parameter the review cannot quote is set to null; a null due date gives `due_date` null, a null percent or floor gives a null `penalty_free` figure. Pay-period counts are the counts employers divide by (Worksheet 1A line 3b, Table 3), so Step 3 uses them; a year with an extra pay date is not covered (section 15) `[CHECK 6]`.

## 11. Invariants

1. **No helper input, no change.** With every `spouses[i].paystub` absent (any `withholdingPlan.extraShareA`), the result has no `withholdingPlan` key and is byte-identical to the result under `docs/spec.md` today: every existing vector and generated household.
2. **Helper never changes existing outputs.** For every input, `filingStatus`, `home`, `values`, `warnings`, `returns` are identical with and without the helper keys.
3. **Split sums.** For `INCREASE`, `DECREASE_*` and `OVER_WITHHELD` with E not empty: the sum of `share` over the people equals S or X exactly.
4. **Increase covers the shortfall.** For `INCREASE`: 0 <= `extra_total` - `remaining` <= sum over people with `share` > 0 of (`checks` - 1). So `balance_after` is between -(that sum) and 0.
5. **Decrease never causes owing.** For `DECREASE_*`: `remaining` <= `balance_after` <= 0, and -`balance_after` = X - sum of applied_i. For an uncapped person, 0 <= x_i - applied_i < N_i / m_i + 1.
6. **Whole dollars, signs.** Every amount is an integer; `extra_per_check`, `step3_add`, `over_per_check`, `extra_total`, `direct_payment`, `share`, `checks` and every `penalty_free` figure are 0 or more.
7. **Pay directly covers it.** For a pay-directly status, `direct_payment` = `remaining` and `balance_after` = 0.
7b. **No line where none is supported.** No PersonPlan has line "NJW4_LINE5" for a person with `workState` "NY", "IT2104_LINE3", "IT2104_LINE4" or "IT2104_LINE5" for a person with `workState` "NJ", or "IT2104_LINE5" for a Yonkers worker (R3). No output ever names an allowance (R2).
7c. **Additional Medicare once.** fed `remaining` equals the existing `fed_balance` the engine would report with `fed_withheld` = `projected_withheld` (R6).
8. **Penalty-free bounds.** `penalty_free.fed` <= max(0, fed `remaining`); `penalty_free.ny` <= max(0, sum of the ny, nyc, yonkers `remaining`); `penalty_free.nj` <= max(0, nj `remaining`).
9. **Joint swap.** Swapping `spouses[0]` and `spouses[1]` (every per-person key including `paystub`) and replacing `extraShareA` s by 1 - s swaps every PersonPlan's numbers between the two people and leaves every return-level and tax-level number identical. Holds when `extraShareA` is null or has at most 4 decimals and the two weights of section 7.4 differ (an exact tie goes to Spouse 1, as `docs/spec.md` filing status invariant 3).
10. **Separate stands alone.** Each return's plan depends only on its own spouse's entries and its own `returns[r].values`; `extraShareA` has no effect.
11. **One-person ignores Spouse 2.** `spouses[1].paystub` has no effect for single and head of household.
12. **End to end.** For a tax with status `INCREASE` where the year's tax does not depend on withholding (no itemized state tax deduction), entering `withheld` for that tax as `projected_withheld` + `extra_total` (household total for joint, the spouse's own for separate) gives an existing balance equal to `balance_after` (`research/30` "How to verify").

## 12. Fixed test cases

Recomputed under the `research/31` rulings R1 to R9 (`research/31` section 4 reproduced every input figure of cases 1 and 2). Every tax plan below has reason `NONE` unless stated, and `penalty_free.provisional` is true (all cases are 2026). Cases 1 and 2 are the `research/30` worked examples as whole households (the year's tax from the engine, as `research/30` reports it, checked 2026-12-12). Cases 3 to 10 test the helper stage alone: both implementations expose it (`_internal.planWithholding` in the engine, `plan_withholding` in the reference) taking the year, filing status, home, the cleaned people (`workState`, `salary`, `workInYonkers`, `paystub`), `extraShareA`, and per return the six values of section 7.1. "Blank" entries are omitted. NYC and Yonkers plans not mentioned are `NOT_APPLICABLE` with zeros. All years 2026 unless stated.

### Case 1: New Jersey couple, both working in New York (`research/30` worked example 1)

Joint, NJ home, 2026. Spouse 1 salary 119,999.88, NY, `biweekly` (N 26), `checksLeft` 6, `payPerCheck` 4,615.38, fed so far 7,723.00 per check 386.15, ny so far 4,743.60 per check 237.18. Spouse 2 salary 79,999.92, NY, `semimonthly` (N 24), `checksLeft` 6, `payPerCheck` 3,333.33, fed 3,929.94 / 218.33, ny 2,794.86 / 155.27. No `withheld.*`. Year's tax (`research/30`): `fed_total_tax` 26,340, `fed_addl_medicare_withheld` 0, `ny_tax` 10,666, `nj_total_tax` 0 (credit for New York tax 8,570 equals the tax 8,570).

Federal: P = 772,300 + 6 x 38,615 + 392,994 + 6 x 21,833 = 772,300 + 231,690 + 392,994 + 130,998 = 1,527,982 cents; `projected_withheld` = floor(1,528,032 / 100) = 15,280; `remaining` = 26,340 - 15,280 = 11,060. Weights w_A = 461,538 x 6 = 2,769,228, w_B = 333,333 x 6 = 1,999,998, W = 4,769,226; smaller is Spouse 2: d_B = floor((2 x 11,060 x 1,999,998 + 4,769,226) / 9,538,452) = floor(44,244,725,016 / 9,538,452) = 4,638 (11,060 x 0.41935... = 4,638.06); d_A = 6,422. e_A = ceil(6,422 / 6) = 1,071; e_B = ceil(4,638 / 6) = 773. `extra_total` = 6,426 + 4,638 = 11,064; `balance_after` = -4.

New York State: P = 474,360 + 6 x 23,718 + 279,486 + 6 x 15,527 = 474,360 + 142,308 + 279,486 + 93,162 = 989,316; `projected_withheld` 9,893; `remaining` = 773. d_B = floor((2 x 773 x 1,999,998 + 4,769,226) / 9,538,452) = floor(3,096,766,134 / 9,538,452) = 324 (324.16); d_A = 449. e_A = ceil(449 / 6) = 75; e_B = ceil(324 / 6) = 54. `extra_total` 450 + 324 = 774; `balance_after` -1.

New Jersey: optional for both (NJ home, New York jobs), blank = 0; T 0, P 0: `BALANCED`. (Had New Jersey tax remained, it would be `PAY_DIRECTLY_NO_LINE` with reason `OUT_OF_STATE_EMPLOYER`, R3.)

The case counts all 6 paychecks as after the change (`checksBeforeChange` 0), as `research/30` did; `research/31` section 3 notes the 30-day rule may cost one or two of them, which the person would enter as `checksBeforeChange`.

Penalty-free: fed required = ceil(26,340 x 90 / 100) = 23,706; by_percent = 23,706 - 15,280 = 8,426; by_small = 26,340 - 15,280 - 1,000 + 1 = 10,061; figure 8,426. ny: T_p 10,666, paid 9,893, k 1; required = ceil(9,599.4) = 9,600 < 9,893: 0. nj: T_p 0: 0. Large-extra: Spouse 1 1,071 + 75 = 1,146 <= 2,307.69; Spouse 2 773 + 54 = 827 <= 1,666.67: no warning.

| Tax | status | tax | projected | remaining | extra_total | balance_after | Spouse 1 (line, share, checks, extra) | Spouse 2 |
|---|---|---|---|---|---|---|---|---|
| fed | INCREASE | 26,340 | 15,280 | 11,060 | 11,064 | -4 | W4_STEP4C, 6,422, 6, 1,071 | W4_STEP4C, 4,638, 6, 773 |
| ny | INCREASE | 10,666 | 9,893 | 773 | 774 | -1 | IT2104_LINE3, 449, 6, 75 | IT2104_LINE3, 324, 6, 54 |
| nj | BALANCED | 0 | 0 | 0 | 0 | 0 | NONE, 0, 6, 0 | NONE, 0, 6, 0 |

`penalty_free` { fed 8,426, ny 0, nj 0 }. Warnings: none.

Case 1b: the same with `extraShareA` 1 (the `research/30` layout, all on the higher paying job). a = 10,000; w_B = 0, so Spouse 1 gets all: fed e_A = ceil(11,060 / 6) = 1,844 (`extra_total` 11,064, `balance_after` -4), ny e_A = ceil(773 / 6) = 129 (`extra_total` 774, `balance_after` -1); Spouse 2 all 0 with line "NONE". These match `research/30` ("W-4 Step 4(c): 0 + 1,844", "IT-2104 line 3: 129").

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
- `extraShareA` has no effect on either return (invariant 10).

### Case 5: New Jersey resident working in New Jersey, joint, Spouse 2 not working

Joint, NJ home. Spouse 1 NJ, `semimonthly` (N 24), `checksLeft` 8, `checksBeforeChange` 2 (m = 6), `payPerCheck` 6,000; fed 7,000.40 / 300.00; nj 2,200.00 / 90.00. Spouse 2 `workState` "none", no paystub. Values: fed_total_tax 12,000, Additional Medicare 0, nj_total_tax 3,000.

- fed: P = 700,040 + 8 x 30,000 = 940,040; projected floor(940,090 / 100) = 9,400; remaining 2,600. Only Spouse 1 eligible: e = ceil(2,600 / 6) = 434; `extra_total` 2,604; `balance_after` -4. Spouse 2: line NONE, checks 0.
- nj: P = 220,000 + 8 x 9,000 = 292,000; projected 2,920; remaining 80; e = ceil(80 / 6) = 14; `extra_total` 84; `balance_after` -4.
- ny: `NOT_APPLICABLE`.
- Penalty-free fed: required = 10,800; by_percent 1,400; by_small 12,000 - 9,400 - 999 = 1,601; figure 1,400. nj: 3,000 - 2,920 - 399 < 0: 0. ny 0. Large-extra: 434 + 14 = 448 <= 3,000: none.

### Case 6: New York City resident, large extra

Single, NYC home, works NY, `monthly` (N 12), `checksLeft` 2, `payPerCheck` 4,000; fed 15,000 / 900; ny 3,800 / 300; nyc 2,300 / 200. Values: fed_total_tax 20,000, Additional Medicare 0, ny_tax 5,000, nyc_tax 3,000.

- fed: projected 15,000 + 1,800 = 16,800; remaining 3,200; e = 1,600 (W4_STEP4C); `balance_after` 0.
- ny: projected 3,800 + 600 = 4,400; remaining 600; e = 300 (IT2104_LINE3); `balance_after` 0.
- nyc: projected 2,300 + 400 = 2,700; remaining 300; e = 150 (IT2104_LINE4); `balance_after` 0.
- Large-extra: 1,600 + 300 + 150 = 2,050; 2,050 x 10,000 = 20,500,000 > 50 x 400,000 = 20,000,000: warning `Spouse 1 extra withholding is more than half of each paycheck.`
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

### Case 10: Yonkers resident, state and Yonkers each on their own line (R4)

Single, Yonkers home, works NY, `monthly` (N 12), `checksLeft` 4, `payPerCheck` 5,000; fed 10,000 / 500; ny 2,800 / 250; yonkers 500 / 40. Values: fed_total_tax 12,000, Additional Medicare 0, ny_tax 4,000, yonkers_tax 700.

- fed: projected 10,000 + 2,000 = 12,000; `BALANCED`.
- ny: projected 2,800 + 1,000 = 3,800; remaining 200; e = 50 (IT2104_LINE3); `balance_after` 0.
- yonkers: projected 500 + 160 = 660; remaining 40; e = 10 (IT2104_LINE5); `balance_after` 0. The line 3 extra of 50 does not raise Yonkers withholding (R4), so the Yonkers figure is not reduced by 16.75% of it.
- Penalty-free: ny combined T_p 4,700, paid 4,460, k 2 (floor 600): 4,700 - 4,460 - 599 < 0: 0. fed 0, nj 0.

### Case 9: no helper input

Any existing vector with no `paystub`: no `withholdingPlan` key; output byte-identical (invariant 1). Also with `withholdingPlan.extraShareA` 0.3 alone, and with `paystub: {}` on both people.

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

- A collapsed section per working person: "Plan the rest of the year". Asks, in plain words: how often you are paid; how many paychecks are left this year; how many of those come before a new form could start; gross pay per paycheck; for each tax shown on the stub, the amount taken out so far this year and on the latest paycheck. Show only the taxes of section 5 for that person (required and optional ones).
- Next to "paychecks before a new form could start": "Your employer has up to about 30 days to use a new form" with the quote "begin withholding no later than the start of the first payroll period ending on or after the 30th day from the date when you received the replacement Form W-4" (`research/29` 1e, W5 page 26).
- Show per person and tax: "Add $X to line Y of form Z", the remaining refund or amount owed, and for pay-directly statuses "Pay $X directly by <date>" with the reason in plain words (too late in the year; or "this form has no line for it, ask your employer or pay directly"). For New York and New Jersey over-withholding: "About $X too much is taken out of each paycheck; you get it back when you file."
- For an `INCREASE` or `DECREASE_*` result add the January note: "In January, give your employer a new form again: an amount sized for the last few paychecks of this year is far too much for a whole year" (`research/29` 2a, W7 page 18: "The later in the year you change your Form W-4, the more important it is that you submit a new form the following January.").
- Federal Step 3: "Add $X to the amount on Step 3 now (0 if blank). Leave Step 4(c) as it is. This is the IRS method when your current W-4 is a <year> form; if your W-4 is from an earlier year, fill in a new <year> W-4 the same way and add $X on Step 3." (R5: Pub 505 "If your withholding to date was figured based on a 2026 Form W-4", `research/31` 2.4.) If capped: "This only brings federal withholding to zero; if Step 4(c) has an amount, lower it first."
- Never suggest a total amount to withhold, only an amount added to the line (`research/31` M4). Never suggest more allowances on IT-2104 or NJ-W4 to cut withholding (R2): "You get the extra back when you file. Allowances on the New York and New Jersey forms follow their worksheets, not the refund."
- Penalty-free note: "Paying at least $X more through withholding is enough to avoid a penalty. To owe nothing, use the amounts above." The New York note is one figure for state, city and Yonkers together (R1). For a pay-directly status: "A payment made in January counts only from that date; a penalty for earlier in the year may still apply." For 2026 add: "The 2026 penalty instructions are not out yet; this uses this year's IRS, New York and last year's New Jersey rules." (R9)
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
| M6 | Years with 27 biweekly or 53 weekly paydays | Pub 505 (2026) page 18 multiplies by "the total number of paydays in 2026"; Pub 15-T Worksheet 1A divides Step 3 by Table 3's count ("Biweekly ... 26") | Paychecks left are capped at 26 or 52 (section 4 H5) and Step 3 uses 26 or 52. The page says: "In a year with an extra payday a small refund or amount owed may remain." `[CHECK 6]` |

## 16. Verification plan

- Fixed vectors (`tests/vectors.test.js`, `tests/reference/test_ref.py`): cases 1, 1b, 2 end to end (whole household) and at stage level; cases 3 to 10 at stage level; the Pub 505 outside check. Expected values as section 12. Cases 1 and 2 also pin the engine's year tax (26,340; 10,666; 13,176; 4,861; 3,175); if the engine's tax changes, recompute the helper expectations by the same steps.
- Differential (`tests/diff/`): both builds compare every key of `withholdingPlan` (and `values`, `warnings` unchanged) on generated households. Generator sets:
  - `plan-none`: every existing set with no paystub (invariant 1) and with `paystub: {}` and `extraShareA` alone.
  - `plan-joint-*`: both people working, every home, work-state mix and frequency pair; `extraShareA` null, 0, 1, random with up to 4 decimals, 0.5 with equal and unequal pay; shortfall, excess, zero.
  - `plan-separate-*` and `plan-single-*`, `plan-hoh-*`: every home and work state.
  - `plan-partial-*`: one required entry blank, optional entries blank, unknown frequency, non-number strings, negatives, `checksLeft` above N, fractional, `checksBeforeChange` above `checksLeft`, one working spouse without a paystub.
  - `plan-edges`: m = 0 and 1; remaining -1, 0, 1; x_i x 100 equal to W_pc x m_i (cap boundary); the large-extra boundary (E_sum x 200 equal to p and +1 cent); penalty boundaries (T_p - paid = floor - 1, floor, floor + 1; required - paid = -1, 0, 1).
  - `plan-yonkers-*`, `plan-cross-*`: Yonkers workers, Yonkers residents, NJ-home NY workers with and without NJ entries, NY-home NJ workers with and without NY entries.
- Property checks (both builds): invariants 3 to 11 (with 7b and 7c) on every generated household; invariant 12 by rerunning `computeTaxes` with `withheld` filled from the plan for non-itemizing households.
- Outside checks: Pub 505 Worksheet 1-5 example ($4,459 / 49 = $91, W7 page 5). No outside tool computes the Worksheet 1-5 result for New York or New Jersey (`research/29` section 7); the IRS Tax Withholding Estimator implements Worksheet 1-5 for federal (W11) and can be used for manual spot checks of the federal Step 4(c) only.
- Page tests: `tests/ui.test.js` and `tests/e2e.test.js` type the cases 1, 2 and 6 into the page and compare every shown number and warning text.

## 17. Checks for the orchestrator

Settled by `research/31` and the rulings, so no longer checks: the 2026 safe-harbour values (now a provisional flag, R9); the New York count of taxes k (IT-2105.9-I line 15 worksheet, R1); the Yonkers nonresident line 5 (no line, R3); the cross-state employer cases (no line, R3); a line 3 extra and Yonkers resident withholding (R4). Numbers 4, 5 and 8 are retired so the remaining tags keep their numbers.

| Check | Rule that rests on it | Depends on |
|---|---|---|
| `[CHECK 2]` | What "tax" means in the federal and New Jersey penalty tests: federal "tax" taken as `fed_total_tax`; New Jersey NJ-2210 line 1 and line 2 taken as tax and withholding | Not quoted in `research/29` or `research/31` (only the percentages, floors and the New York lines are). Needs Form 2210 Part I lines 1 to 9 and NJ-2210 lines 1 and 2 |
| `[CHECK 3]` | 2025 federal and New York last estimated due dates "2026-01-15" | Not quoted in `research/29` or `research/31` (2026 federal, 2026 New York and both New Jersey years are). Needs Form 1040-ES (2025) and IT-2105 (2025) |
| `[CHECK 6]` | `checksLeft` clamped to the table count N; Step 3 uses N | `research/29` item 10, still open in `research/31` (section 5 item 10, M6: Pub 505 and Pub 15-T disagree in a 27-payday year) |
| `[CHECK 7]` | Form entries in whole dollars (up for extra, down for Step 3) | No form instruction in `research/29` or `research/31` says whether W-4 Step 3 and 4(c), IT-2104 lines 3 to 5 or NJ-W4 line 5 take cents; Pub 15-T lets employers round withholding to whole dollars (`research/29` 1c, W3 page 9) |
| `[CHECK 9]` | No cap when the extra exceeds the paycheck; warning only | `research/29` item 9, still open in `research/31` section 5 item 9 ("Decision 7's threshold remains a page choice") |

## 18. Open questions

None needed for the owner. The four owner decisions, four defaults and nine rulings are implemented as stated; the choices C1 to C3 in section 2 are where this draft had to pick, each with its reason.
