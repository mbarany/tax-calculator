# Architecture

How the code fits together. Names below are functions and variables in the files named; search for them rather than relying on line numbers.

## Data flow

```
form fields --gatherInput()--> engine input --TaxEngine.computeTaxes()--> { values, warnings, detail, withholdingPlan? }
                                                                            |
              renderResults(), breakdownCard()  <---------------------------+
              allChecks(): page checks + engine warnings rewritten to plain words, linked to fields
```

`recalc()` in `src/page.html` runs on every change: `gatherInput()`, then `computeTaxes(input)`, plus two extra runs for comparisons (without donations when donations are entered, without the HSA when an HSA is entered). Then it renders, builds the list of checks, updates tab status, and saves state.

## Engine (`src/engine.js`)

### Contract

- Entry: `computeTaxes(input)` returns `{ filingStatus, home, values, warnings, detail }`, plus `returns` (one entry per spouse) for married filing separately, plus `withholdingPlan` only when some person entered pay stub entries, plus `nextYearPlan` only when some person on the returns has a `nextYear` object. Pure: no DOM, no I/O, no dependencies, no clock.
- Exports: `module.exports` (Node) and `globalThis.TaxEngine` (browser), each `{ computeTaxes, PARAMS, _internal }`. `_internal` exposes table and worksheet helpers (`fedTableTax`, `njTax`, `nyLine38`, `eicTable`, ...) so tests can check them against official tables, and `planWithholding` and `HELPER_EXTRA_WARN_PERCENT` so tests can run the withholding helper on its own.
- Unsupported year: throws `Error('year must be 2025, 2026 or 2027')`. The accepted years are the keys of `PARAMS`; the code never compares the year. 2027 is used only by the plan for next year (`docs/spec.md` 18.10, section 20). Bad numbers do not throw: they become 0 with a warning.
- The full input and output lists are in `docs/spec.md` (Inputs, Outputs).

| Input key | Meaning |
|---|---|
| `year` | 2025, 2026 or 2027 (2027 only from the page's plan for next year) |
| `filingStatus` | `joint` (default), `single`, `hoh`, `separate`; anything else is joint with a warning |
| `home` | `NJ` (default), `NY` (New York State outside the two cities), `NYC`, `Yonkers`; matched exactly; anything else is New Jersey with a warning |
| `spouses[0..1]` | `workState` (`NY`, `NJ`, `none`), `salary`, `k401`, `healthPremiums`, `healthFsa`, `hsa`, `age55`, `workInYonkers` (counts only when exactly `true` with `workState` `NY`), `withheld: { fed, ny, nj, nyc, yonkers }` (null = not entered) |
| `hsaCoverage` | `self` or `family` |
| `dcfsa` | `{ amount, spouse }` (spouse index 0 or 1) |
| `dependents` | list of `{ age, student, claimedBy }` (`claimedBy` 0 or 1, separate only) |
| `childcare`, `interest`, `ordDividends`, `qualDividends`, `stGains`, `ltGains`, `donations`, `propertyTax`, `mortgageInterest` | household amounts |
| `allocation` | separate only: `investmentShareA`, `propertyTaxShareA`, `mortgageShareA`, `donationShareA` (Spouse 1's share, 0 to 1), `childcareSpouse` |
| `options` | `ny2026CharityUsesFederalFloor` (only `true` turns it on), `niitStateTaxAllocation` (`prorate` or `none`) |
| `spouses[i].paystub` | withholding helper, optional: `frequency`, `checksLeft`, `checksBeforeChange`, `payPerCheck`, `withheldToDate` and `withheldPerCheck` (each `{ fed, ny, nyc, yonkers, nj }`). Each person's own, in every filing status (`docs/spec.md` section 16.3) |
| `withholdingPlan` | withholding helper, optional: `extraShareA` (joint: Spouse 1's share of each extra, 0 to 1; blank splits by pay) |
| `spouses[i].nextYear` | plan for next year, optional: `priorSalary`, `priorWithheld` (this year's salary and income tax taken out), `paychecks`, `w4.*`, `it2104.*`, `njw4.*` (the current forms as copied), `otherStateTax`, `nyFlat` (`on`, `percent`, `percentDecimals`, `priorWithheld`, `priorPreTax`: the payroll takes a fixed percent of pay for New York State tax, `docs/spec.md` 22.2). Sent by the page only on the year + 1 call (`docs/spec.md` 20.3) |
| `spouses[i].socialSecurityWithheld` | optional money: the Social Security taken out of that person's pay for the year, all employers added (W-2 box 4 summed). Each person's own in every filing status; single and head of household never read `spouses[1]`'s. Blank (missing, `null`, `""`) changes nothing (`docs/spec.md` section 17.2) |
| `spouses[i].scholarshipGift` | optional money: that person's gift to an approved scholarship organization, for the federal credit (`PARAMS[year].fed.scholarshipCreditMax`, null before 2027). Read by `scholarshipChecks`; the credit is taken after the child credits, and `fed_scholarship_credit` exists only when someone has an entry (`docs/spec.md` section 24). The page sends it only in the next-year call |

| Output | Shape |
|---|---|
| `filingStatus` | the status used |
| `home` | the home used |
| `values` | flat object of numbers and booleans, keys prefixed `fed_`, `ny_`, `nyc_`, `yonkers_`, `nj_`, payroll keys suffixed `_a` / `_b` per spouse, totals (`total_tax`, `take_home`, `effective_rate`, `donation_savings`, ...). For separate: household values, mostly the sum of the two returns. `fed_excess_ss_credit`, `fed_excess_ss_credit_a`, `fed_excess_ss_credit_b` (the extra Social Security credit, per person and added) exist only when someone on the returns gave a `socialSecurityWithheld` entry, sit right before `fed_balance`, and may carry cents, as may `fed_balance` then (`docs/spec.md` sections 17.5 and 17.6) |
| `returns` | separate only: `[{ spouse, values }, ...]`, each spouse's own return with the same keys as a one-person result |
| `warnings` | list of English strings, each once. The page matches them by text (see Page), so changing a warning's wording needs a page change too |
| `withholdingPlan` | only when the helper is requested: `{ returns: [ReturnPlan], warnings }`. Per return a status (`READY`, `INCOMPLETE`, `NO_INPUT`), a plan per tax (`fed`, `ny`, `nyc`, `yonkers`, `nj`: status, reason, amounts, and per person the form line and amount per paycheck) and `penalty_free`. Its warnings are separate from `warnings`. Shape: `docs/spec.md` section 16.9 |
| `nextYearPlan` | only on a call with `nextYear` entries: `{ returns: [ReturnNext], persons, headline, warnings }`. Per return and tax a status (`BALANCED`, `INCREASE`, `DECREASE`, `OVER_WITHHELD`, `PAY_DIRECTLY`, `NO_PLAN`, ...), the route (`SIMPLE` from this year's withholding while pay is unchanged, `EXACT` from the copied forms by the employer methods of section 19, `FLAT` when every New York State job on the return takes a fixed percent, section 22) and per person the form field and what to write. Shape: `docs/spec.md` 20.6 |
| `detail` | worked lines per part: `year`, `iterations`, `wages`, `payroll`, `federal`, `stateIncomeTaxPaid`, and `hsa` when an HSA was entered. New Jersey home: `ny` (IT-203), `nj` (NJ-1040 with its Schedule NJ-COJ), and `yonkers` (`residentBasis`, `y203`) when the return has a Yonkers worker. New York home: `it201`, `it112r`, `nyc`, `yonkers`, `nj1040nr`. For separate: `returns[0..1]` with those parts per return and `pairChoice` (federal and New York both-itemize-or-neither choice; at a New York home the New York choice weighs state, city and Yonkers tax). `iterations` is not part of the contract |

### Inside

| Function | Job |
|---|---|
| `roundHalfUp`, `cents`, `r4`, `r7` | the one rounding rule (half up, sign-symmetric, tolerant of float noise) |
| `STATUS_LAYOUT` | per status: the people on each return (one return, or two for separate), whether Spouse 2 is dropped, whether the both-itemize-or-neither pair rule applies. The only place the code looks at the status itself |
| `HOME_LAYOUT`, `DEFAULT_HOME` | per home (`NJ`, `NY`, `NYC`, `Yonkers`): flags `nyResident`, `njResident`, `nycResident`, `yonkersResident` and the credit form (`NJ-COJ` or `IT-112-R`). The only place the code looks at the home itself; `DEFAULT_HOME` is `NJ` |
| `statusParams(year, status)` | one status's view of a year: each group in `STATUS_GROUPS` (`fed`, `ny`, `nj`, `nyc`) with `byStatus[status]` laid over the common values (`overlayStatus`). `yonkers` has no `byStatus` |
| `prepare(input, warn)` | picks `PARAMS[year]` and the status, cleans every number (`num`), applies limits and clamps, including the pre-tax salary clamp (order: HSA, health premiums, health FSA, dependent care FSA, 401(k)) and the HSA legal limit (`hsaLegalClamp`); `prepareSeparate` splits shared amounts and dependents between the two returns; `localWithholdingChecks` warns about city, Yonkers and New Jersey withholding that is all refunded |
| `buildReturn`, `nyReturn`, `njReturn`, `fedReturn`, `pairChoose` | one return's people and amounts, then its New York, New Jersey and federal parts (by home); `pairChoose` runs both deduction choices for a separate pair and keeps the cheaper |
| `taxPaidParts`, `statePaid` | state and local income tax paid on a return (withholding, or the computed tax when blank), read by Schedule A line 5a and IT-196 line 5 |
| `computeCore(input)` | wages and payroll per person, the returns of the status, then the federal and state loop over all returns (`docs/spec.md` section 1, rules L1 to L8): `runPass` runs one pass, `carried` holds the values passed between passes (four taxes paid and the federal care credit per return, in cents), `runLoop` stops at the first repeated state, `withinDollar` and `lowestTax` pick the pass to report; separate households whose cycle is wider rerun each pair-choice combination fixed. Limit `ITERATION_LIMIT` (100); `computeTaxesWithLimit(input, limit)` is for tests only. `returnValues`, `returnDetail` and `householdValues` build the output |
| `cleanSocialSecurityWithheld`, `socialSecurityNotes`, `excessSocialSecurityCents`, `reportCents` | the extra Social Security credit (`docs/spec.md` section 17): `prepare` cleans each entry (warnings W1, W2); `computeCore` adds the two check notes (W3, W4, tolerance `SS_CHECK_TOLERANCE_CENTS`); `returnValues` computes each person's credit in exact `BigInt` cents against `PARAMS[year].payroll.ssMaxTax`, subtracts it from `fed_balance` and adds the three keys; `computeCore` adds the two separate returns in cents. `reportCents` turns cents into the reported number (nearest double, the largest double when beyond it). Nothing else reads the credit; `planWithholding` counts it, rounded down to whole dollars, as federal withholding |
| `computeTaxes(input)` | `computeCore`, then reruns with `donations: 0` to fill `donation_savings`, then runs `planWithholding` and `planNextYear` once each on the final result (never inside the rerun) and adds `withholdingPlan` and `nextYearPlan` when they return one |
| `planNextYear(args)` | the plan for next year (`docs/spec.md` 20.4 to 20.6): cleans each person's `nextYear`, picks the route per return and tax, works out next year's withholding (simple: this year's amounts; exact: the paycheck functions below at next year's pay), the field values and the headline. Exact `BigInt` cents like `planWithholding`. Never changes any other output. A return with a fixed-percent person runs `planFlatNy` for `ny` instead (`docs/spec.md` 22.4, 22.5: the pay the percent applies to from this year's tax and percent, the smallest percent at the typed precision that covers the target, checks 1 to 6 as `flatBlockedBy`); New York City and Yonkers are unchanged |
| `fedPaycheck`, `nysPaycheck`, `nycPaycheck`, `yonkersResidentPaycheck`, `yonkersNonresidentPaycheck`, `njPaycheck`, `njAtNewYorkEmployer`, `paycheckWithholdingWages`, `paycheckShare` | the employer withholding methods per paycheck (`docs/spec.md` section 19): Pub 15-T Worksheet 1A, NYS-50-T-NYS Method 2 or 3, NYS-50-T-NYC, NYS-50-T-Y, NJ-WT, in exact cents from `PARAMS[year].paycheck`; exposed in `_internal` for the comparison |
| `planWithholding(args)` | the withholding helper (`docs/spec.md` section 16): takes the year, status, home, the cleaned people (`workState`, `salary`, Yonkers worker flag) with their raw `paystub`, the raw `withholdingPlan`, and each return's `values`; returns the plan or null. Reads the status only through `STATUS_LAYOUT` and the home only through `HOME_LAYOUT` (`helperRole` picks required, optional and form line per tax). Every amount is a `BigInt` (cents, then whole dollars; `toCentsInt`, `floorDiv`, `ceilDiv`, `helperSplit`, `penaltyFigure`), converted to a number only when stored. Never changes `values`, `warnings` or `returns` |
| `fedTax`, `fedTableTax`, `fedTcw`, `qdcgtWorksheet`, `saltLimit`, `eicTable`, `amt2628` | federal forms and tables |
| `nyLine38`, `nyTableTax`, `nyHouseholdCredit`, `nyItemized`, `nyIncomePct`, `nyCareLine10`, `nyCareDecimal` | New York IT-203, IT-196, IT-215, IT-216 |
| `njTax`, `njCumulativeTax`, `njCojSchedule`, `njPropertyAndCoj`, `njCojWithYonkers`, `tierLookup` | New Jersey NJ-1040, Schedule NJ-COJ (one or two schedules with Yonkers tax), Worksheet I, credit tiers |
| `nyResidentReturn`, `esccCredit`, `it215Resident`, `nyResidentCare`, `nyCare2026`, `it112r` | New York resident IT-201, IT-213, IT-215, IT-216 (2025) and Tax Law 606(c-2) (2026), IT-112-R |
| `nycReturn`, `nycTax`, `nycSchedule`, `nycTableMidpoint`, `nycEicRate`, `nycElimThreshold`, `nycElimination` | New York City lines of IT-201, the city credits and IT-270 |
| `yonkersSurchargeOf`, `yonkersEarnings`, `yonkersResidentBasisCap` | Yonkers resident surcharge, Form Y-203, and its cap (from the resident basis at a New Jersey home) |
| `njNonresidentReturn` | New Jersey nonresident NJ-1040NR |

### PARAMS

`PARAMS[year]` holds every year-specific number. Each value carries a comment with the research file (`R01` = `docs/research/01-*.md`) and a source id from `docs/sources.md`.

| Group | Contents |
|---|---|
| `fed` | brackets, Tax Computation Worksheet rows (`tcw`), Tax Table limit, standard deduction, child credits and phase-out, ACTC, SALT cap and phase-down (`saltCap`, `saltThreshold`, `saltPhaseRate`, `saltFloor`), charity limits and floor, `itemizedLimitation`, `care` (care credit), `dcfsaLimit`, `eic`, `amt`, `qdcgt`, NIIT and Additional Medicare thresholds |
| `payroll` | Social Security rate and base, `ssMaxTax` (the year's maximum Social Security tax, 10,918.20 for 2025 and 11,439.00 for 2026; the extra credit starts above it), Medicare, NY disability (`nyDbl*`) and paid family leave (`nyPfl*`), NJ UI, WF, TDI, FLI rates and bases |
| `ny` | rate `schedule`, table and worksheet limits (`tableTiLimit`, `worksheetAgi`, `ws1`, `wsHigh`, ...), standard deduction, dependent exemption, EITC rate, `householdCredit`, `care` (IT-216 2025; `care.standalone` and the 606(c-2) values for 2026), `escc` (Empire State child credit), `it112rDecimals`, `itemized`, `giftsFollowFederalFloorOption`, `provisional` |
| `nj` | rate `schedule`, table limits, exemptions, property tax deduction and credit, `filingThreshold`, `noTaxGrossThreshold`, child credit tiers, EITC rate, `careTiers`, `cojDecimals` |
| `nyc` | New York City rate schedules, Tax Table limit and bands, household credit tables, school credits (`schoolFixed`, `schoolRate*`, `schoolFixedAgiMax`, `schoolRateAgiMax`), earned income credit rates, care table (`careTable`, `careChildAgeLimit`), elimination credit (`elimThresholds`, `elimInvestmentLimit`, `elimWidth`), `provisional` |
| `yonkers` | `surchargeRate`, `earningsRate`, `exclusion` bands, `provisional` (no `byStatus`) |
| `limits` | `k401` and `dcfsa` legal limits (warnings) |
| `hsa` | `selfOnly`, `family`, `catchUp` |
| `healthFsaLimit` | per-employee plan-year limit (warning only) |
| `paycheck` | employer withholding per paycheck (2026 and 2027; `docs/spec.md` 19.11): `fed` (`line1g`, Worksheet 1A `tables`), `nys` (Table B and C, Method 2 lines, Method 3 start, threshold and rates), `nyc`, `yonkers`, `nj`; tables identical in both years are one shared object. `samePayTakesOutLess` (page only, 20.7): `true` for 2027, `null` for 2026. `fed.w4Step3` (21.3.2, data only, read by the page and the comparison harness): `perChild`, `perOtherDependent`, `childAgeLimit`, `incomeLimit` by status, in cents. `ny.it2104Worksheet` and `nj.wageChart` (21.3.5, data only, the same readers): the Form IT-2104 worksheet figures (`perSmallCredit`, `perLargeCredit`, `nycSchool`, `hohOneJob`, `unit`, `stdDeductionTable` by status, `nonwageThreshold`, `nonwageUnit`, `copyAbove`) and the Form NJ-W4 wage chart (`bands` in cents, `cells` row by row); each year has its own `nj` group holding the shared Rate A to E tables and its own chart |
| `withholding` | withholding helper: `periodsPerYear` and `maxChecksLeft` per pay frequency, `safeHarbourProvisional`, `fedSafeHarbourPercent`, `fedNoPenaltyBelow`, `fedLastDueDate`, `nySafeHarbourPercent`, `nyNoPenaltyBelowPerTax`, `nyLastDueDate`, `njSafeHarbourPercent`, `njNoPenaltyBelow`, `njLastDueDate` (`docs/spec.md` section 16.10) |

Filing statuses: `fed`, `ny`, `nj` and `nyc` each have a `byStatus` object with keys `joint`, `single`, `hoh`, `separate`, holding every status-dependent amount and rule flag (for example `eicAllowed`, `careCreditAllowed`, `saltHalveAfterWorksheet`). The engine reads them through `statusParams`. For older callers (the page's `njNoTaxLine`, table checks, tests) the joint values are also copied to group level, so `PARAMS[y].fed.brackets` still means the joint brackets.

Rules for PARAMS:
- A difference between years is a value or a flag here. Code never compares the year to a number. A rule that exists in one year only gets a flag or a null (for example `ny.giftsFollowFederalFloorOption`, `ny.provisional`).
- A difference between filing statuses is a value or a flag in `byStatus`. Code compares the status only to choose the returns and the pair rule (`STATUS_LAYOUT`).
- A difference between homes is a flag in `HOME_LAYOUT`. Code compares the home only there, to choose which returns to build.
- When a table is identical across years, the later year points at the earlier one after the object literal (for example `PARAMS[2026].nj.schedule = PARAMS[2025].nj.schedule`). The research must say the table is unchanged.
- Constants that are not year-specific (`EIC_CHILD_AGE_LIMIT`, `EIC_STUDENT_AGE_LIMIT`, `HELPER_EXTRA_WARN_PERCENT`, `SS_CHECK_TOLERANCE_CENTS`) sit outside PARAMS with their citation.

## Build (`build.js`)

1. Reads `src/page.html` and checks it holds exactly one `/*__ENGINE__*/` marker.
2. Reads `src/engine.js` (or `src/engine.stub.js` when `ENGINE=stub` is set or the engine file is missing). Escapes any `</script`.
3. Wraps the engine in a function with a fake `module` object and sets `globalThis.TaxEngine` from its exports.
4. Replaces the one `<!--__BUILD__-->` marker in the footer with "Built YYYY-MM-DD from <short commit>" (UTC date; commit from `BUILD_SHA`, then `GITHUB_SHA`, then `git rev-parse HEAD`, linked to the commit on GitHub; ", with local changes" when tracked files differ; ", local build" with no commit). `BUILD_DATE` and `BUILD_SHA` fix it for tests; a value that is not plain hex or a real date stops the build.
5. Writes `tax-calculator.html`. Also exported as `build()` for the tests, which build before they run.

The output has no external references: inline CSS, inline JS, no fonts, images or requests.

## Page (`src/page.html`)

One `<script id="engine-script">` (the inlined engine) and one `<script id="ui-script">` (the page logic, an IIFE).

### Years

| Name | Role |
|---|---|
| `SUPPORTED_YEARS` | the years offered (`[2025, 2026]`); the year menu lists them newest first, the newest is the default. 2027 is not offered: the plan for next year uses `PARAMS[year + 1]` when it exists (`w4NextParams`, `w4NextYear`) |
| `engineOptions()` | the `options` object sent with every engine call (fixed values, see `docs/spec.md` Options) |
| `njNoTaxLine()` | reads `TaxEngine.PARAMS[year].nj.noTaxGrossThreshold` to explain a zero New Jersey tax. The page reads year numbers from the engine's PARAMS, never its own copy |
| `updateCopyOffer()` | when the selected year is empty and another year has data, offers "Copy your entries from <year>" |

### Tabs and sections

| Name | Role |
|---|---|
| `CATEGORIES` | the seven steps in order: About you (`about`: where you live and filing status, section `sec-about`), Income, Family, Expenses and deductions, Taxes already paid, Full breakdown, then after a "<year> ends here" divider Plan for next year (`next`, section `sec-w4`, no result card). Each input step lists its collapsible `SECTIONS`; its footer button goes to the next step |
| `DEFAULT_TAB`, `RETURNING_TAB` | a first visit starts on About you; saved data starts on its saved tab, or on Income when the saved tab cannot be read |
| `SECTION_OF_FIELD` | the section (and so the step) of each field, used by the "go to" links of the check list; `home` and `filing-status` focus the picked radio button |
| `fitTabs` | the step bar takes the widest form that fits without a cut label or sideways scroll: full labels, short labels (`fit-short`), then icons with the current step's label (`fit-icons`). Measured on load, on resize, on each step change and status change, so wider fonts and warning marks never cut a label |
| `choiceGroupHtml`, `syncChoiceHints` | the two four-way choices (where you live, filing status): one compact row of radio buttons writing a hidden saved field, with only the picked choice's hint shown under the row |
| Folds | each input section's one-line summary shows only while the section is folded. Detail behind a result sits in a closed `<details>` with a `data-open-key`, its open state saved under `results`: the tax rows (`row-*`), "How this is figured" (`w4-how`: the catch-up's figures, penalty floor and method notes; the action lines stay shown), "What this helper does not cover" (`w4-limits`); on Plan for next year: "Details" (`nx-details`) and inside it "Advanced" (`nx-more`) and "Your forms" (`nx-forms`), none opening by itself (since 2026-12-18 they open only when the person opens them or follows a "Show" or "go to" link, and their state is kept while the page is open, not saved), "Not yet published for <year + 1>" (`w4-provisional`, inside "Advanced"), "Optional: fix the rest of <year> too" (`w4-catchup`, holding every pay stub box) with its "Fine-tune" (`w4-catchup-fine`: pay per paycheck, paychecks before a new form starts) and "More" (`nx-more`: how the plan was figured, notes past the first three, what it does not cover); the donation "Details" (`donations`), the HSA "By tax" (`hsa`), "More numbers" (`more-numbers`: the $0 lines, donation and HSA amounts, paycheck taxes per person), "Each return" (`each-return` on Full breakdown, `returns` on Income, filing separately) and "What this does not cover" (`notes`) |

### Inputs to engine keys

`gatherInput()` builds the engine input from field ids. Spouse fields are prefixed `s0-` (you) and `s1-` (your spouse). The page sends `filingStatus` only when it is not joint, so joint input is the same as before filing statuses. What the page must show per status is in `docs/spec.md` section 11.

| Field id | Engine key |
|---|---|
| `home` (radio) | `home`, sent only when it is not `NJ` (so New Jersey input is the same as before homes) |
| `s0-work`, `s1-work` | `spouses[i].workState` (anything but `NY`/`NJ` becomes `none`) |
| `s0-yonkers`, `s1-yonkers` ("This job is in Yonkers") | `workInYonkers: true`, only for a New York job and not at a Yonkers home |
| `sN-salary`, `sN-k401`, `sN-health`, `sN-healthfsa` | `salary`, `k401`, `healthPremiums`, `healthFsa` |
| `sN-hsa`, `sN-age55` | `hsa`, `age55` (sent only for someone who works) |
| `wh-fed`, `wh-ny`, `wh-nyc`, `wh-yonkers`, `wh-nj` (separate: also `sp-wh-*`) | withholding: household totals on `spouses[0].withheld` (spouse 2 gets null), or each spouse's own for separate. `withholdingApplies` sends null for a jurisdiction that cannot apply; the city and Yonkers fields are shown only when that tax can apply |
| `hsa-coverage` | `hsaCoverage` |
| `dcfsa-amount`, `dcfsa-spouse` | `dcfsa.amount`, `dcfsa.spouse` |
| `DEP_GROUPS` count fields, `AGE45` (`dep-4-5`, New York home only) | `dependents` via `dependentsFromCounts`: each count expands to that many `{ age, student }` entries at the group's age. "Under 6" is sent at age 3; at a New York home the children counted as 4 or 5 are sent at age 4 instead |
| `s0-ssw`, `s1-ssw` (section `sec-ss`, "Less common situations" on the "Taxes already paid" tab, folded by default) | `spouses[i].socialSecurityWithheld`, each person's own, sent only while the box is shown (the person's work is not "none"; single and head of household show only `s0-ssw`) and holds an amount. `SS_IDS` lists them; since SS 13 the open section shows only each person's heading, label and box (no hint, no notes). A credit above 0 adds the line "Extra Social Security coming back" to the federal balance (`docs/spec.md` section 17.10) |
| `sN-ps-freq`, `sN-ps-left`, `sN-ps-before`, `sN-ps-pay`, `sN-ps-td-*`, `sN-ps-pc-*` and `sN-ps-next` (the removed catch-up's pay stub boxes: hidden inputs from `w4KeptHtml`, kept so saved data and export files load, stay saved and are written back unchanged; never shown, checked or sent, `docs/spec.md` 20.8.5, Catch-up removed 2026-12-16), `w4-share` (who takes the extra; a hidden input since 2026-12-18, kept and written back, never shown or sent, `docs/spec.md` 20.8.12 AR3) | nothing: neither input gets `paystub` from these boxes or `withholdingPlan` (20.3 I7 is superseded) |
| `nxa-don`, `sN-nxa-k401`, `sN-nxa-hfsa`, `nxa-dcfsa`, `sN-nxa-hsa` (`NXA_IDS`; tight boxes in view since 2026-12-18, `docs/spec.md` 20.8.11 OS3: each with `-tag` (the change against the default, `nxTagText`), `-note` ("max $<L>") and `-over` (OS3c)) | next year only: `nxaState` gives each amount's default (this year's; the dependent care FSA and HSA held to the `PARAMS[Y + 1]` limit, the 401(k) and health FSA unchanged) and value (the HSA and dependent care FSA held to the limit; the 401(k) and health FSA used as entered); `w4NextInput` puts the value into the second input (`docs/spec.md` 20.8.9, 20.3 rule I9). The box shows the default while untouched (`nxShowDefault`, `nxDefShown`; `nxBoxRaw` reads '' then); saved only when it differs from the default |
| `sN-nx-pay`, `sN-nx-paychecks`, `sN-nx-w4-*`, `sN-nx-it-*`, `sN-nx-nj-*`, `sN-nx-other` (`NX_IDS`; pay and paychecks in view, the forms in `nx-forms` under "Details" > "Advanced"), `sN-nx-hpp` (health plans per paycheck, OS3b: prefilled from this year's `healthPremiums` over the paychecks, `nxHpp` gives the yearly amount, saved as `nextYear.healthPerPaycheck` only while typed) | next year only: `w4NextInput` builds the second input (`docs/spec.md` 20.3: year + 1, no `withheld`, no `paystub`, no `socialSecurityWithheld`, `salary` from Question 1 when it differs, `withholdingPlan.extraShareA` from `w4-share`, `spouses[i].nextYear` from `nxPersonInput`); `w4NextRun` sends it to `computeTaxes` and the page reads its `nextYearPlan` (`w4NextNow`) and, for the table's "Tax for <Y + 1>" column only, each next-year return's `values` (`fed_total_tax`, `ny_tax`, `nyc_tax`, `yonkers_tax`, `nj_total_tax`, the full breakdown's keys; `nxShownTax`, spec 20.8.8 S28b). This year's input never carries them |
| `nxa-int`, `nxa-odiv`, `nxa-qdiv`, `nxa-stg`, `nxa-ltg` (plan step, under "Investment income in <Y + 1>") | `interest`, `ordDividends`, `qualDividends`, `stGains`, `ltGains` of the next-year call only (`docs/spec.md` section 28; `NXA_KINDS[].input` names the key) |
| `nxa-care`, `nxk-4`, `nxk-6`, `nxk-13`, `nxk-17`, `nxk-gone`, `nxk-baby` (plan step, under "Children and dependents in <Y + 1>"; `NXK_KINDS`) | `childcare` and `dependents` of the next-year call only (`docs/spec.md` section 29): `nxkApply` moves the counted ones; the counts are hidden inputs set by the buttons `<id>-b` (`nxkTap`); `nxkList` shows a button only when its answer changes `total_tax` by $100 or more (`NXK_MIN_TAX`) |
| `s0-nxa-sgo`, `s1-nxa-sgo` (plan step, with Donations; shown for a spouse who does not work too) | `spouses[i].scholarshipGift` of the next-year call only (`docs/spec.md` 24.7) |
| `sN-nx-flat` (hidden check box written by the radios `sN-pp-how-tables` / `sN-pp-how-flat` in that person's New York State group of "What to enter in your payroll"), `sN-nx-flat-pct`, `sN-nx-flat-wh` (hidden inputs since 2026-12-18: kept so saved data and files load and are written back, never shown or sent) | next year only (`docs/spec.md` 22.8 as changed by 20.8.11 OS13): `nxFlatInput` sends `nyFlat` = { `on`, `percentDecimals` 2, `priorPreTax` } while "A fixed percent of pay" is picked, `priorPreTax` from this year's 401(k), health premiums, health FSA, HSA and the owner's dependent care FSA. The payroll group lists "Flat percentage" with the plan's `percentWrite` at two decimals; the notes P9 and P4 and the rounding line are in "Notes on this plan"; the fill-in lines per `flatBlockedBy` (`nxFlatBlockedText`, P8). `nxFlatHintRun` returns nothing (the plan already has two decimals) |
| `sN-nxy-left`, `sN-nxy-{fed,ny,nyc,yonkers,nj}` (the "Already partway through <Y + 1>?" area `nx-rest`, the last of the three sections; `docs/spec.md` 20.8.12 part B) | next year only, never under `nextYear`: while every box shown is filled and valid and the answer is complete (`nxRestRun`), the page works out each remaining paycheck's amount with the `_internal` paycheck functions (`nxyPerCheck`, checked against each exact tax's `projected`), makes one more next-year call with `spouses[i].paystub` and reads only its `withholdingPlan`; RY6 and RY9 (`nxyFlat`) give the shown plan (`nxRestNow.nx`), which the answer, the table, the payroll list and the notes read. Saved as text; exported as `nextYear.paychecksLeft` and `nextYear.takenOutSoFar.*`. Not in `nxRoutineKey`, so typing there runs no routine |
| `nx-mode` (hidden select; since 2026-12-18 only the kept forms mode of the loaded year, `nxKeptMode`, while `nxMode` is always `auto`: `docs/spec.md` 20.8.12 AR1, AR2. `nxKeepForms` moves the loaded form boxes into `nxKept` and empties them for the routine; `nxSaveRules` writes the kept values back by OS8's rule. The forms choice, `nxPress`, `nx-replace-dialog` and the "new" mode below were removed with the old "Advanced") | New forms (`docs/spec.md` section 21 and 20.8.11 OS8): in "auto" mode `nxAutoRun` runs the routine (`nxRoutine`, 21.4 B1 to B3 with no tags, no fold opened and no question) on every recalculation whose `nxRoutineKey` changed; editing a form box sets "new"; "Worked out by the page" (`nxPress`) asks first in `nx-replace-dialog` when copied entries would be replaced, then `nxFill` writes the plain entries of 21.3, 100 into every shown IT-2104.1 percent box, the other-state answer where this year's "Tax already taken out" proves it (`nxOtherFromWithheld`, 21.4 B10, replacing the person's own), then, last in step 1, Form W-4 Step 3: `nxStep3Plan` gives the printed amount A (21.3.1: dependents on each return, next year's `fed_agi`, `PARAMS[Y + 1].paycheck.fed.w4Step3`; one form per joint couple) and per return (`byReturn`) the expected child credits K (`fed_ctc_nonrefundable` + `fed_actc`) and the extra Medicare M; `nxStep3Search` raises it by halving from A toward max(A, K) to the most that keeps the federal `balance` at or below -M (Near zero 1 to 3; next-year calls on copies of the input, never the boxes; at most 1 + ceil(log2(U - A + 1)) calls, the two separate returns sharing each; none when K is not above A), then IT-2104 lines 1 and 2 and the NJ-W4 line 3 letter (State allowances 1 to 6): `nxStatePlan` works out per return, from the same call's values and the input, the worksheet lines, the nonwage reduction, the count W, the carrier (the higher-paid New York job of the return) and Z (from Z allowances the job takes out no tax), and the wage chart cell per New Jersey worker (gross pay and New Jersey wages must give the same letter, B is none); `nxStateSearch` scans each line down from min(W, Z) to the first count whose call leaves no tax to pay (the New York tables are not monotone, so no halving; the lines share calls; at most min(W, Z) calls per line) and probes the letter combinations (at most 3 calls), keeping the one with the largest New Jersey balance still at or below 0; then the `write` values of a next-year call into the boxes, repeated until a call gives no `write` (at most `NX_FILL_REPEATS`, 20; New forms 18), and sets `nx-mode` to `new`; "Clear" (`nxClearForms`) empties them (the other-state answer only while tagged) and sets it back. `w4NextRun` keeps `nxStep3Plan` of the shown result as `step3`, read by the Step 3 lines of the result (R4, R14), note M5 and the federal note of R9 (`nxFedOverText`, Near zero 5); those take S as the carrier's Step 3 box, and claim it is the most (R9 (d), M5) only after one call with S + 1 (`nxStep3IsMost`). It also keeps `nxStatePlan` of the shown result as `state`, read by the New York and New Jersey notes of R9 (`nxNyOverText`, `nxNjOverText`), the more-than-14 line R15 under the IT-2104 entries (`nxOver14Html`) and notes M6 and M7 (`nxStateNotes`); a box is called the most, or the button's count, only after one call with one allowance more (`nxProbe`, kept per shown result). Box names (number, then words) come from `NX_NAMES`, used by the boxes, the "new" list and S10. The "suggested" tags live only in memory (`nxSuggested`). `nx-mode` is saved per year and exported as `you.nextYear.formsMode`, never sent to the engine; it changes only the wording of the result (`nxNewResultHtml`). The result in both modes (`docs/spec.md` 20.8.8): `nxBigHtml` (the big answer, `#nx-headline`, `data-kind` `EVEN`, `BACK` or `OWED`), `nxTableHtml` (`#nx-sum`, cells `data-nx-cell="<return>.<tax>.<column>"`), `nxNothingHtml` (S9's sentence, "current" mode only), the short list (`nxShortFormsHtml` in "new" mode for one person, rows `data-nx-short`; `nxShortPairHtml` for two, one table `#nx-pair` with a column per person, cells `data-nx-short`, notes as rows starting "You:" or "Spouse:", and one line `#nx-left` with R8, 20.8.10 K5; S10 rows in "current" mode), the closed "Compare with <Y>" section in its own part `cy-box` (`cyHtml`, `docs/spec.md` section 23: the section 19 functions of `_internal` with `PARAMS[Y].paycheck`, rows cached by `cyKey`, its two folds `cy` and `cy-details` kept open only while the page is open, never saved) and `nx-every` ("Show every box", the full R4 to R7 list, `data-nx-entry`); `nxFillHtml` when no result exists. Every note (`nxNoteLines`) is in `nx-more` under "Notes on this plan" |
| Plan sections (`docs/spec.md` section 26; there is no outer "Details") | In `nx-units`: `nxAddsHtml` writes `nx-adds` with two folds: `nx-money` (the bar `nx-money-bar` and its rows `nx-m-{mine,fed,state,payroll,aside}` from `nxMoneyRows`, then the kept notes) and `nx-m-pay` (`nxPayFoldHtml`: the take-home table and, on a joint return, the yearly table behind a switch, `nxPayView`) and, with something given, `nx-m-give` (`givingHtml`, section 27: one more engine call with no 401(k); the full breakdown shows the same as `give` for the selected year); the fold `nx-rest` follows. Folds are in `NX_UNSAVED_FOLDS`: page state, never saved; `nx-m-mine` starts open. `onNxAddsClick` handles the bar and the switch |
| Plan step layout (`docs/spec.md` 20.8.11, One-screen plan, Preview 3; replaces 20.8.10's) | Order in `sec-w4`: `nx-head` (the heading alone), `nx-ask` (each person's column `sN-nx-col` of tight rows, side by side from 940 px, then `nx-both` for donations and the dependent care FSA), `nx-result-panel` (`nx-result`: the big answer and the per-tax table `nx-sum`, or the fill-in list; `nx-attn`, one attention line), `nx-pay` ("What to enter in your payroll": per person `sN-pp-block` with the groups `sN-pp-{fed,ny,nyc,yk,nj,oth}`, three to a line from 700 px, `syncNxPayroll` / `nxPayGroups`), then `nx-details` ("Details", closed): `nx-adds` ("How the <Y + 1> tax adds up", `nxAddsHtml`, with the payroll contributions line PL1 and the notes N1 to N4 of `nxKeptNotes`; on a joint return with two people `nxPerPersonHtml` replaces PL1's line with the per-person table `table.nx-pp`, rows `data-nx-pp-row`, `docs/spec.md` 20.8.13: each person's own `values` keys, and each income tax taken out from `nxPpFull` (the `nxyPerCheck` paycheck amounts times the paychecks, or a fixed-percent person's `takenOutAfter`) or, with the area applied, `nxRestNow.perPerson`, shown only when the cents round to the answer table's cell and rounded by `nxPpDollars` so the two add up to it; under every block `nxTakeHomeHtml` adds the take-home table `table.nx-tk`, rows `data-nx-tk-row`, `docs/spec.md` 20.8.14: `nxTakeHome` works out one paycheck per working person in exact cents from `nxyPay`, `PARAMS[Y + 1].payroll` and `nxyPerCheck` (or, with the area applied, `nxRestNow.perCheck`), with the muted lines `data-nx-tk-later` and `#nx-tk-after`) and `nx-rest` ("Advanced: partway through <Y + 1>", closed; `syncNxRest`). Since 2026-12-18 (`docs/spec.md` 20.8.12) the old "Advanced" (`nx-more`: the forms choice, `nx-forms`, the share choice, `nx-every-box`, `cy-box`, `nx-more-body`) and `nx-attn` are gone; the line `nx-rest-line` sits above `nx-pay` while the area applies. Typing delays the routine and the plan 300 ms (`nxRecalcSoon`, `aria-busy` on `nx-result`); a change runs them at once. In Full breakdown the "All the numbers" table folds as `all-table` |
| `childcare`, `interest` (at a New York home with the `interest-ny-note` note on Treasury interest), `ord-div`, `qual-div`, `st-gains`, `lt-gains`, `donations`, `property-tax`, `mortgage` | the household amount keys |

Field lists used by save, restore and "nothing entered" checks: `MONEY_IDS`, `CHECK_IDS`, `SELECT_OPTIONS` / `SELECT_DEFAULTS`, `DEP_GROUPS`, combined in `FIELD_IDS`.

### Saved state

Stored in `localStorage` under `STORAGE_KEY = 'nj-ny-tax-calculator'`, written by `saveState()` from `snapshot()`:

```
{ version: 3,            // STORAGE_VERSION
  year: 2026,            // year shown
  tab: "...",            // selected tab
  open: { id: true },    // open input sections
  results: { id: true }, // open result folds (data-open-key)
  years: {
    "2025": { "<field id>": "<text as typed>", ..., confirmed: [ { kind, field, text } ] },
    "2026": { ... } } }
```

- Field values are saved as the typed strings; checkboxes as `"true"` or `""`. `confirmed` is left out when empty.
- The extra Social Security boxes `s0-ssw` and `s1-ssw` are in `MONEY_IDS`, so they are saved per year like every other field. Older saved data simply has no value for them, so `STORAGE_VERSION` stayed 3.
- `readSaved()` upgrades old data one step at a time through `STORAGE_UPGRADES` (`migrateV1`: per-person withholding to household totals; `migrateV2`: one set of fields to per-year fields). Anything unreadable is discarded (`forgetState()`).
- Saved years not in `SUPPORTED_YEARS` (such as 2024) are kept in `otherSavedYears` and written back untouched, never shown.
- "Clear <year> data" in the menu removes one year only.
- The export file format is separate from this storage format: see `docs/export-format.md`.

### Warnings and checks

| Piece | Job |
|---|---|
| `pageChecks(input, v)` | the page's own checks (not a number, negative, salary with no job, deductions above salary, withholding out of range, childcare with no child). Levels: `problem` ("Needs a fix") or `caution` ("Check this") |
| `WARNING_REWRITES` + `plainWarning(w)` | regex list that turns each engine warning into plain words; a rewrite that returns null hides it (the 2026 New York "provisional" note). Then `NY`/`NJ` are spelled out and amounts get commas |
| `WARNING_KINDS` + `warningMeta(w)` | maps each engine warning to a kind and the field id it points at |
| `allChecks(input, v, warnings)` | page checks first; an engine warning of a kind the page already reported is dropped; the rest are added as `caution`. Each check gets a `key` |
| `confirmBox`, `setConfirmed`, `pruneConfirmed` | a "Check this" note has a checkbox "I checked this, it is right". Confirmed keys (kind, field, full text) are saved per year in `years[y].confirmed`; a confirmed note turns muted and stops counting as open. A changed note text is a new key, so it comes back. "Needs a fix" items cannot be confirmed |

Adding an engine warning means adding a `WARNING_REWRITES` entry (plain words) and a `WARNING_KINDS` entry (field link), and a ui test for both.

## Tests

| Layer | Files | Catches | Time |
|---|---|---|---|
| Vectors | `tests/vectors.test.js` | engine differs from a worked example or official table row in the research; documented disputes are printed, not failed | < 1 s |
| Reference unit tests | `tests/reference/test_ref.py` | Python reference differs from the same kind of cases; `XFAIL` = research example shown wrong, with the reason | about 1 s |
| Differential | `tests/diff/gen.js` (seeded households in named sets: boundary, grid, fuzz, hsa-*, nj-low-*, ny10-*, hfsa-*, amt-limit-*, per filing status fs-single-*, fs-hoh-*, fs-separate-*, fs-unknown, fs-joint-explicit, and per home home-ny-*, home-nyc-*, home-yonkers-*, nj-yonkers-*, home-unknown, mfs-unsettled-*, home-nyc-*-school-agi-pin, and for the withholding helper plan-*, then for the extra Social Security box ssx-*, then for tax year 2027 and the plan for next year nextyear-2027-* and nextyear-plan-*, then for the simple plan nyplan-*, each generated after the earlier ones with its own seed), `run.js`, `ref_runner.py`, `diagnoses.js` | any output key where engine and reference disagree (every key of `withholdingPlan` and `nextYearPlan` too, warnings as a set), and the section 19 paycheck functions called directly on seeded arguments (exact cents), grouped by first differing key and root cause; checks every invariant group on both sides (filing status, home, helper, extra Social Security, the New Jersey no-tax threshold, the New York 2026 gift floor option reruns, the engine invariants); writes `report.md` and `mismatches.json`. `node tests/diff/run.js --sets plan-` runs only the sets whose name starts with a given prefix (comma-separated list allowed); scenario ids are renumbered for that run and the report says it is partial. Exits 1 on any mismatching scenario, any crash, NaN, non-integer amount or missing key, and any invariant failure on either side (report section "Invariant gate"; engine invariants 3b, 7a and 7b fail only on an exception no known rule explains) | slow (largest suite) |
| Outside tools | `tests/oracles/` (`run_all.sh`, `check_tables.js`, `compare.py`, `status_checks.py`, `home_checks.py`, `home_diagnoses.py`, `results.md`) | engine vs every dollar of official IRS, NJ, NY, New York City, EIC, IT-216, IT-270 and Y-203 tables, and vs OpenTaxSolver, PolicyEngine-US, Tax-Calculator on fixed households, per filing status (separate returns one by one) and per home (`results.md` section H) | about 70 min, needs a Python venv; not in npm scripts |
| Official table data | `tests/oracle-data/*.json`, `tests/reference/nj_table_*.json`, `tests/oracles/data/official_tables.json` | extracted official tables the tests compare against | data |
| Source audit | `tests/audit/*.md` | PARAMS values checked against freshly fetched official documents; blind hand-prepared returns | manual |
| UI | `tests/ui.test.js` | page logic in Node `vm` with a fake document (input mapping, rewrites, saved state, migrations), plus headless Chrome layout checks at desktop and phone widths | about 10 s, needs Chrome |
| End to end | `tests/e2e.test.js` | types households into the real built page in headless Chrome and compares every displayed number with the engine and the Python reference | slow, needs Chrome |
| Screenshots | `tests/screenshots/` | reference images of the page | n/a |

`tests/diff/gen.js` reads `PARAMS` from the engine only to place households at thresholds; the expected values always come from the two implementations.

### Comparison in shards

`node tests/diff/run.js` can split its work so several machines run it at once:

- `--shard i/n [--out <dir>]` runs the engine and the reference for every scenario whose index is i-1 modulo n, plus every rerun built from them (invariant and option reruns), and writes `<dir>/shard-i-of-n.ndjson` (default `tests/diff/shards/`). It writes no report.
- `--assemble <dir>` reads all n shard files and runs the full comparison with each result answered from the files, in the same order, so `report.md` and the exit code are the same as a normal run. Only the donation rerun runs live. It stops if a file is missing, the files come from different shard counts, a file was made by other code or another scenario list (a fingerprint of `run.js`, `engine.js`, `ref.py`, `ref_runner.py`, `--sets` and the scenarios), or a result is missing or unused. Pass the same `--sets` to the shards and the assemble step.

## Continuous integration (`.github/workflows/ci.yml`)

One run per push, on every branch; there is no pull request run. A newer push to the same branch cancels the run in progress, except on `main`.

| Job | Runs when | What |
|---|---|---|
| Detect changes | always | Lists the changed files (on `main`: what the push added; elsewhere: everything the branch adds on top of `main`). `code` is false only when every file is docs (`docs/`, `tests/screenshots/`, any `.md` except `docs/export-format.md`, which the page tests read, `LICENSE`, `.gitignore`). `engine` is false when every file is docs or page-only (`src/page.html`, `tests/ui.test.js`, `tests/e2e.test.js`, `tests/ui-fixtures/`, `tests/export-fixtures/`). Any doubt (no base, a failed diff, an empty list) counts as a code and engine change |
| Vectors and reference, Page tests, End-to-end (headless Chrome) | `code` | `node build.js`, then `node tests/vectors.test.js && python3 tests/reference/test_ref.py`, `node tests/ui.test.js`, `node tests/e2e.test.js` (Node 26, Python 3.14) |
| Comparison shard 1 of 4 to 4 of 4 | `engine` | `node tests/diff/run.js --shard i/4 --out shards`, each uploading its shard file |
| Engine vs reference comparison | `engine`, after the four shards | `node tests/diff/run.js --assemble shards`; uploads `report.md` and `mismatches.json` even when it fails |
| Final check | always | Passes only when change detection succeeded and every other job either passed or was skipped because change detection asked for it: docs only (everything skipped) or page only (shards and comparison skipped) |

`Final check` is the one check to mark as required: it is the only job whose result covers every other.

## Directory map

```
build.js                  inlines the engine into the page
tax-calculator.html       build output (the deliverable)
src/engine.js             tax engine and PARAMS
src/engine.stub.js        fake engine for page work before engine keys exist
src/page.html             page template with the /*__ENGINE__*/ marker
tests/vectors.test.js     engine fixed cases
tests/reference/          independent Python implementation (ref.py) and its tests
tests/diff/               engine vs reference on generated households
tests/oracles/            outside tools and exhaustive official-table checks
tests/oracle-data/        extracted official tables (EIC, IT-216, NJ Tax Table, tax table columns by filing status, NY household credit, 2025 IT-201 tax tables, New York City and Yonkers credit tables, employer withholding tables checked in research 31)
tests/audit/              source audits and blind returns
tests/ui.test.js          page logic and layout
tests/e2e.test.js         real-browser end-to-end
tests/screenshots/        page screenshots
docs/                     see docs/INDEX.md
.github/workflows/ci.yml  CI: change detection, checks, comparison shards, Final check
```
