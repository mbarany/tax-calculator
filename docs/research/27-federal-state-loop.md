# 27. The federal and state loop: why the two builds still differ, and an exact rule

Date: 2026-12-10. Branch `new-york-residents`. Scope: the fixed-point loop of `docs/spec.md` section 3 step 3 and section 6 ("Federal and state loop"), the order table and stop rule of the New York residents draft (since folded into `docs/spec.md`) section 1, and ruling 3 of that draft's "Orchestrator rulings after the two builds were compared".

## Answer in three lines

1. All 4 remaining mismatches come from the loop, not from a tax rule: the loop has no fixed point (a 1 dollar rounding two-cycle, a pair choice that flips, or a New York tax cliff), and the two builds report different passes of the same cycle. The reference departs from the written order (its federal return reads the previous pass's state taxes, the draft says "this pass"); the rules are silent on which pass of a cycle to report, so even with the order fixed the answer would depend on the iteration limit's parity.
2. The "reference warns on 102, engine on 0" figure is a harness artifact: `tests/diff/run.js` counts only the reference's wording. The engine warns on the same 102 households (its wording is "Federal / state interaction did not converge."). The values agree on 101 of 102 by parity luck: both limits are even.
3. Proposed rule (section "Rule text" below): carry an exact tuple between passes, stop on the first repeat of that tuple (a cycle), report the lowest-tax pass of a cycle that agrees within a dollar, and for separate filers whose cycle does not, solve each fixed pair-choice combination and report the lowest-tax self-consistent one. Prototyped on both builds' own form functions: identical results on all 186,706 generated households, independent of the limit. Joint, single and head of household: 141,422 of 141,445 unchanged, 23 lose a spurious warning, 3 move by 1 dollar.

## How this was measured

Instrumented copies of both implementations (`src/engine.js` and `tests/reference/ref.py` copied to a scratch folder outside the repository and patched only to record each pass and to let a replacement loop drive their own pass functions; neither file in the repository was edited). Households: every scenario of `tests/diff/gen.js` `generate()` (186,706: 45,261 married filing separately, 141,445 joint, single and head of household, including unknown statuses that fall back to joint). The traces below use whole dollars; "5a" is federal Schedule A line 5a of a return, which IT-196 line 5 also reads.

What each build does today:

| | Engine (`src/engine.js` `computeCore`) | Reference (`tests/reference/ref.py` `_compute_one`, `_compute_separate`) |
|---|---|---|
| Limit | 50 free passes, then up to 50 frozen passes (separate) | 60 free passes, then up to 60 frozen passes (separate) |
| Start | tax paid = withholding entered, computed taxes 0; care credit 0 | same, except joint and one-person start the care credit at the tentative credit (draft says 0; no effect seen) |
| Federal step of pass k reads | state taxes of pass k (draft step 5: "this pass") | state taxes of pass k-1 |
| Stop test, free phase | per return: NY tax, NJ tax, federal tax, care credit, line 5a (plus city and Yonkers taxes at a NY home), both choices | per return: the four tax-paid amounts (joint also the care credit) |
| Stop test, frozen phase | per return: 5a, its parts, care credit, federal tax, NY pair tax, in cents | per return: line 5a total, in cents |
| Not settled | reports the last pass run | reports the last pass run (separate) or pass 60 (joint) |

The one-pass lag in the reference is the root difference: both builds compute the same sequence of state taxes c(1), c(2), ..., but at pass k the engine's federal return reads c(k) and the reference's reads c(k-1). At a fixed point that makes no difference. In a cycle it shifts the federal half of each reported pass by one phase.

## 1. The four mismatches

### 1a. #95805, New York State home, separate, 2025: rounding two-cycle

Spouse B (New York job, AGI about 236,000) itemizes; New York tax alternates 11,693 / 11,694 and line 5a 12,079 / 12,080 for ever. Pair choices never change (itemize / itemize).

| Pass | Engine: NY tax, 5a read by federal, SALT | Reference: NY tax, 5a read by federal, SALT |
|---|---|---|
| 1 | 11,699, 12,085, 19,522 | 11,699, 386 (start value), 7,823 |
| 2 | 11,693, 12,079, 19,516 | 11,693, 12,085, 19,522 |
| 3 | 11,694, 12,080, 19,517 | 11,694, 12,079, 19,516 |
| ... | alternates | alternates |
| reported | pass 100: 11,693, 12,079, 19,516 | pass 120: 11,693, 12,080, 19,517 |

First divergence: pass 1, where the reference's federal return reads the starting values instead of this pass's state tax. Cause: update order (reference departs from draft step 5) combined with a cycle the rules do not say how to report. Both reported passes are inconsistent by 1 dollar somewhere (engine: IT-196 line 5 read 12,080 while the federal 5a is 12,079; reference: federal 5a 12,080 while New York tax is 11,693). Difference: 1 dollar of SALT, 0 dollars of tax.

### 1b. #102106, New York City home, joint, 2025: rounding two-cycle (not the withholding sum)

Withholding with cents (NJ 1,736.58, Yonkers 111.27) is added in raw cents and rounded once by both builds: their 5a sequences are identical (25,198, 25,160, 25,159, 25,160, ...). Ruling 2 is not the cause.

| Pass | Engine: NY tax, 5a read by federal, federal tax | Reference: NY tax, 5a read by federal, federal tax |
|---|---|---|
| 1 | 5,089, 25,198, 88,383 | 5,089, 3,154 (start), 95,438 |
| 2 | 5,064, 25,160, 88,395 | 5,064, 25,198, 88,383 |
| 3 | 5,063, 25,159, 88,396 | 5,063, 25,160, 88,395 |
| reported | pass 50: 5,064, 25,160, 88,395 | pass 60: 5,064, 25,159, 88,396 |

Cause: same lag, plus the joint rule ("solve to a fixed point", `docs/spec.md` section 6) has no limit, no stop tuple and no rule for a loop that does not settle; ruling 3 covers separate filers only. Reference departs on order; the rule is silent on reporting. Difference 1 dollar of total tax.

### 1c. #128385, Yonkers home, separate, 2025: no fixed point at all (New York tax cliff)

Pair choices stay itemize / itemize from pass 2 on, yet line 5a of spouse A alternates 16,133 / 16,741 (608 dollars). The New York tax of spouse A jumps 521 dollars when New York taxable income passes 215,400 (separate-return tax computation worksheet): at 5a = 16,105 taxable income is 215,400 and tax 12,924; at 16,106 it is 215,402 and tax 13,445; the New York itemized deduction also moves by 1 to 2 dollars in the other direction as 5a grows. Mapping 5a to the next pass's 5a (choices itemize / itemize): 15,000 to 16,091 gives 16,742; 16,092 to 16,105 gives 16,133; 16,106 to 16,155 gives 16,741; 16,156 to 18,000 gives 16,133. No 5a maps to itself, so with these choices no consistent pair of returns exists.

| Pass | Engine: NY tax, Yonkers, 5a read by federal, federal tax | Reference: same |
|---|---|---|
| 1 | 13,463, 2,255, 16,762, 34,346 (choice itemize) | 13,463, 2,255, 1,044, 39,145 (choice standard) |
| 2 | 12,924, 2,165, 16,133, 34,547 | 12,924, 2,165, 16,762, 34,346 |
| 3 | 13,445, 2,252, 16,741, 34,353 | 13,445, 2,252, 16,133, 34,547 |
| reported | pass 100: 12,924, 2,165, 16,133, 34,547 | pass 120: 12,924, 2,165, 16,741, 34,353 |

Cause: lag plus silence. The reference's reported pass mixes the low-phase New York tax with the high-phase federal SALT, so it is 194 dollars below the engine. Ruling 3's evidence sentence ("with the choices fixed the values settle") is false here: the frozen phase cycles for all 50 or 60 extra passes. Not the "pair choice flips" cause ruling 3 names.

### 1d. #186637, New York State home, separate, 2026: both pair choices flip

| Pass | Engine: choices (federal / NY), A 5a, A NY tax, federal total | Reference: choices, A 5a read by federal, A NY tax, federal total |
|---|---|---|
| 1 | itemize / standard, 13,927, 13,484, 345,628 | standard / standard, 443, 13,484, 345,630 |
| 2 | standard / itemize, 13,152, 12,709, 345,630 | itemize / itemize, 13,927, 12,709, 345,628 |
| ... | alternates | alternates |
| pass N | 50: standard / itemize, frozen | 60: itemize / itemize, frozen |
| reported | pass 52 settles: federal standard, NY itemize, total tax 461,618 | pass 62 settles: federal itemize, NY itemize, total tax 461,683 |

The federal choice depends on line 5a and line 5a depends on the New York choice, so the two choices chase each other. Because of the lag the two builds pair the choices differently (engine: federal chosen on this pass's 5a; reference: on last pass's), freeze different combinations at pass N and settle at different fixed points 65 dollars apart. Each is self-consistent; neither is the cheapest consistent combination (federal itemize with New York standard settles at 461,533). Reference departs on order; ruling 3's "keep the choices as pass N made them" makes the answer depend on N's parity.

## 2. The warning on 102 households of the loop stress set

- Both builds warn on exactly the same 102 of the 2,175 `mfs-unsettled-*` households (and on the same 132 of all 45,261 separate households, and the same 23 joint, single and head of household households). `tests/diff/run.js` line 512 counts the string `state-tax / federal fixed point did not converge`, which only the reference emits; the engine emits `Federal / state interaction did not converge.` (rewritten for the page in `src/page.html`). Warning wording is not compared because these are not "new" warnings in `NEW_WARNING`. The engine does not settle where the reference does not; it decides the same thing and words it differently.
- Why 101 of 102 still agree on values: in the stress set 96 households flip only the New York choice (the federal choice stays put), 1 flips both (1d) and 5 are rounding cycles with constant choices. Each build freezes the New York choice made at its pass N; that choice reads c(N-1), and N is even in both (50 and 60), so both freeze the same New York choice and, with an unchanging federal choice, settle at the same fixed point (87 households) or keep cycling by 1 to 2 dollars of 5a that never reaches a federal value because the SALT cap binds (14 households). Same fixed point, reached by luck of parity.

Traced example, #185835 (New York State home, 2026): federal choice itemize every pass; New York choice alternates standard / itemize; spouse A 5a alternates 23,048 / 22,499. Engine pass 50 and reference pass 60 both make New York itemize; both freeze it and settle at 5a 22,500 (A) and 23,755 (B), New York tax 22,057 and 3,791. With an odd limit both would freeze New York standard instead.

Evidence that agreement is luck: the reference run with a limit of 61 instead of 60 differs from itself on 97 of the 102 households, by up to 542 dollars of total tax.

## 3. The mathematics, measured

One pass maps the carried state taxes (and care credit) c(k-1) to c(k). Rounding to whole dollars makes the map a step function, the separate pair rules make it switch between branches, and New York's worksheet makes it jump. A deterministic map on a finite set always ends in a cycle; the question is only its length and how far apart its passes are.

Joint, single and head of household (141,445 generated households):

| Behaviour | Joint | Single | Head of household |
|---|---|---|---|
| Settles (cycle of one pass) | 55,604 | 42,897 | 42,921 |
| Rounding two-cycle | 10 | 10 | 3 |

Passes until the carried values repeat (the stop pass): 1 pass 46,558; 2 passes 85,139; 3 passes 8,535; 4 passes 1,206; 5 passes 7. Never more than 5. Every non-settling one-return household is a two-cycle whose carried values move by at most 1 dollar; household total tax across the cycle moves by 0 to 2 dollars. So the one-return map is not always convergent, but it never needs more than 5 passes and its only failure is a 1 dollar rounding two-cycle (21 of 23 at New York homes, 10 of them New York City; 2 at New Jersey homes).

Married filing separately (45,261 generated households): 45,129 settle; 132 do not:

| Kind | Count | Cycle length | Spread of household total tax across the cycle |
|---|---|---|---|
| Rounding two-cycle, choices constant | 34 | 2 | 1 to 2 dollars |
| Pair choice flips, carried values still within 1 dollar | 5 | 2 | 1 dollar |
| Pair choice flips | 92 | 2 (91), 3 (1) | 1 dollar median, 543 maximum |
| No fixed point with constant choices (New York cliff, 1c) | 1 | 2 | 414 dollars |

Spread over all 132: at most 1 dollar 111; 2 dollars 8; 3 to 10 dollars 0; 11 to 100 dollars 3; 101 to 500 dollars 8; 501 to 1,000 dollars 2; maximum 543. Longest transient 4 passes, longest cycle 3, so at most 5 passes until a repeat. The earlier note that most non-settling separate households are 1 dollar rounding cycles holds over the whole generated set by spread (111 of 132 within 1 dollar), but by mechanism most of them (97) involve a flipping New York choice whose two cases differ by about a dollar; the stress set is built in that region.

## 4. Proposed rule and why it is defensible

Design points:

- The carried tuple is the whole state of the loop: a pass reads nothing else from earlier passes, so equal tuples mean equal futures. Stopping on the first repeat of the tuple finds the cycle exactly, with no limit and no parity in the answer.
- Federal reads this pass's state taxes (as the draft already says); state returns read last pass's 5a and care credit (as the draft already says). This is only written more precisely.
- Choosing within a cycle by lowest household tax is deterministic and favours the taxpayer among equally valid answers.
- In a cycle whose carried values agree within 1 dollar, every reported pass is a set of returns that is consistent to within 1 dollar: every federal line reads exactly the state taxes the same pass shows, and the only cross-form copies that read the previous pass (IT-196 line 5 and the New Jersey care credit) differ from what the same pass shows by at most 1 dollar per jurisdiction (measured at most 2 dollars on line 5a's total). On the official forms line 5a is tax actually paid during the year, so the circularity only exists because the calculator assumes blank withholding equals the computed tax; a 1 dollar residue is within that assumption. No warning is needed.
- When separate filers' pair choices chase each other, the law allows either both-standard or both-itemize on each return set; the per-pass "lower tax" comparison is a calculator rule that fails because it holds line 5a fixed. Solving each fixed combination gives consistent return sets (any of them could be filed); reporting the lowest-tax one is what a preparer would pick. It still departs from the per-pass comparison, so the warning stays.
- When no combination settles (no consistent return set exists, as in 1c for itemize / itemize), report the lowest-tax pass of the cycle and warn.

### Rule text (ready to paste)

Replace in `docs/spec.md` section 3 step 3 the sentences from "Stop when a pass reproduces" to "follows the same rule on its own.", the section 6 row "Federal and state loop", in the New York residents draft (since folded into `docs/spec.md`) section 1 the paragraphs "Values that read a later step ..." and "NJ home: today's order and today's stop rule ... [OPEN 25]", and ruling 3, with:

> **Federal and state loop (every filing status, every home).**
>
> L1. Carried values. For each return, in this order: New York State, New Jersey, New York City and Yonkers income tax paid, then the federal child and dependent care credit allowed (Form 2441 line 11). Tax paid for a jurisdiction is the withholding entered for the people on the return, added in raw cents, when any of their entries for it is not blank; otherwise the computed tax of that jurisdiction on this return, floored at 0. Married filing separately: return A's five values, then return B's. Every value is kept in cents.
>
> L2. Starting values c(0): withholding entered where not blank; 0 for every computed tax and for the care credit.
>
> L3. Pass k reads c(k-1) and produces c(k), in this order: (a) the state and local returns (order table steps 2 to 4), with Schedule A line 5a as read by IT-196 line 5 equal to the return's four tax-paid values of c(k-1) plus its state payroll contributions, added in cents and rounded half up once, and the New Jersey care credit reading the care credit of c(k-1); separate: the New York pair choice of this pass is made here; (b) the four tax-paid values of c(k) from the taxes of step (a); (c) the federal returns (step 5) with Schedule A line 5a computed the same way from c(k); separate: the federal pair choice of this pass is made here; (d) the care credit of c(k) from step (c). Nothing else passes from one pass to the next: every other value and every pair choice is recomputed in each pass, except where L6 fixes the choices.
>
> L4. Stop. After pass k, if c(k) is equal in every element, in cents, to an earlier c(j), stop. Passes j+1 to k are the cycle. j = k-1 means the loop settled.
>
> L5. A cycle agrees within a dollar when, for every element of the carried values, the largest and smallest value over the passes of the cycle differ by at most 1.00. Such a cycle reports one of its passes: the one with the lowest household `total_tax`; equal: the lowest sum of `fed_total_tax`; equal: the earliest pass. No warning.
>
> L6. Any other cycle. Joint, single and head of household: report the pass chosen as in L5 and add the did-not-converge warning. Married filing separately: for each pair-choice combination, in the order federal standard then federal itemize, and within each, New York standard then New York itemize (the New York part only when both spouses have a New York return; at a New York home it is the state plus city plus Yonkers choice), run L2 to L4 again from c(0) with both pair choices fixed to that combination. A combination qualifies when its cycle agrees within a dollar. Report, among the passes of every qualifying cycle, the pass with the lowest household `total_tax`; equal: the lowest sum of `fed_total_tax`; equal: the earlier combination in the order above, then the earliest pass. If no combination qualifies, report the pass of the first cycle chosen as in L5. Add the did-not-converge warning once in both cases.
>
> L7. Limit. Each run of L2 to L4 stops after 100 passes if no repeat has occurred; it then reports pass 100 and adds the warning. (Generated households repeat by pass 5 at the latest; the limit only guards against an unforeseen case and does not change any answer below it.)
>
> L8. The `donation_savings` rerun follows L1 to L7 on its own. `detail.iterations` is not part of the contract; `detail.pairChoice` is the choices of the reported pass.

Also needed outside the rule text: `tests/diff/run.js` should count each build's own did-not-converge wording (or both builds should emit one agreed string), so the warning comparison means something.

### Prototype result

A replacement loop following L1 to L8 was run inside each build, driving that build's own pass pieces (the engine's `runPass`, which already uses the L3 order; the reference's `Return.ny`, `nj`, `nj_nr_view`, `guesses` and `fed`, called in the L3 order):

| Check | Result |
|---|---|
| The 4 mismatches | identical in every value key; warnings identical (2 of 4: 1c and 1d) |
| The 102 stress households that warn today | identical; 92 warn, 10 settle within a dollar without a warning |
| All 186,706 generated households | identical in every value key, including `returns[j]`; warnings identical (93) |
| Limit 6 instead of 100 (engine, 45,261 separate households) | identical |
| Engine prototype with limit 50 against reference prototype with limit 51 (102 stress households) | identical |
| Today's reference, limit 60 against limit 61 (same 102) | 97 differ, up to 542 dollars |

What the proposal reports for the four mismatches (household `total_tax`): 1a 60,133 (both builds today 60,133); 1b 160,007 (engine 160,007, reference 160,008); 1c 64,804, the consistent combination federal itemize with New York standard (engine 64,270 and reference 64,076 were inconsistent passes of a cycle with no fixed point); 1d 461,533, federal itemize with New York standard (engine 461,618, reference 461,683). Stage-2 work is small: at most 17 passes per household in total over the generated set.

## 5. What the proposal changes for existing statuses

| Status | Generated households | Unchanged in every value and warning | Changed |
|---|---|---|---|
| Joint, single, head of household | 141,445 | 141,421 | 23 lose the warning (all 1 dollar rounding cycles); of these 2 move by 1 dollar (#105524 single New York City home: New York deduction +1, New York City tax -1; #107904 head of household New York City home: New York tax -1). 1 settled household (#104861) changes `donation_savings` by 1 dollar because its rerun is a rounding cycle. |
| Married filing separately | 45,261 | 45,128 settled unchanged | 1 settled household (#129526) changes `donation_savings` (2 to 0) through its rerun; of the 132 that do not settle, 39 lose the warning (within a dollar) and 93 keep it; household `total_tax` moves in 33 of 132, from 172 dollars lower to 534 dollars higher (the higher ones replace an inconsistent pass with a consistent return set) |

Every household that settles today is unchanged to the cent: the first repeat of the carried tuple is the fixed point today's stop test finds, and both builds already used the L3 order for the values they report at a fixed point. The target "nothing changes for joint, single and head of household" is met except for the 23 households that today hit the limit, where the change is the removed warning and 3 one-dollar moves.

## Out of scope, one line each

- The per-pass pair rule can, even in households that settle, land on a fixed point that is not the cheapest consistent combination (1d shows the mechanism); not measured over the settled households.
- The reference starts the joint and one-person care credit at the tentative credit instead of 0 (draft section 1); no generated household is affected.
