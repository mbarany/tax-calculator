# CLAUDE.md

A single-page tax estimate for households living all year in New Jersey, New York State, New York City or Yonkers, filing jointly, single, head of household or married filing separately, each person working in New York (optionally at a Yonkers job), in New Jersey, or not working. Tax years 2025 and 2026 on the page. Tax year 2027 exists in both builds only for the plan for next year and is not selectable; 25 of its figures are carried over from 2026 and listed on the page as provisional (`docs/spec.md` 18.10). Joint and a New Jersey home are the defaults. It computes federal income tax and payroll taxes (Social Security, Medicare, NY disability and paid family leave, NJ UI/WF/TDI/FLI) and, by home: New Jersey home: New York nonresident tax (IT-203) and New Jersey resident tax (NJ-1040, with the credit for tax paid to New York and Yonkers); New York home: New York resident tax (IT-201) with the New York City tax or the Yonkers surcharge, New Jersey nonresident tax (NJ-1040NR) and New York's credit for it (IT-112-R). A Yonkers job adds the Yonkers earnings tax (Y-203) at any home but Yonkers. The last step, "Plan for next year" (`docs/spec.md` section 20), asks each working person's expected pay and paychecks next year and says, per form field, what to write on Form W-4, IT-2104 or NJ-W4, or what to pay directly, so next year ends owing nothing: from this year's tax taken out while pay is unchanged, or, when the person copies their current forms, from each employer's withholding method per paycheck (`docs/spec.md` section 19). A "Work it out for me" button at the top of its forms fills every form box: plain entries, Form W-4 Step 3 from the dependents entered (on one form per joint couple, the higher-paid job; when the plain forms take out too much federal tax, raised up to the child credits the next-year return expects, to the most that leaves the federal balance at or below minus the extra Medicare, found by repeated next-year calls, `docs/spec.md` 21.3.1 steps 7 to 11), Form IT-2104 lines 1 and 2 from the form's worksheet count, on the higher-paid New York job, down to the most allowances that leave no New York tax to pay (`docs/spec.md` 21.3.3 steps 12 to 18), the Form NJ-W4 line 3 rate letter from the form's wage chart at a New Jersey home when it takes out less without leaving tax to pay (21.3.4 steps 19 to 23; line 4 stays 0), 100 in every IT-2104.1 percent box, plus the extra amount per paycheck (copied in again until the plan asks for no further change, New forms 18) (`docs/spec.md` section 21). The result, in both forms modes (`docs/spec.md` 20.8.8), opens with one big answer for what is owed or comes back when the next year is filed with the listed forms and direct payments (the sum of the plan's `balanceAfter`; one per return for married filing separately), a small table per tax (tax, taken out of pay, outcome) with a total, one line on what changing nothing would give, and a short list of only the entries to write (every box under a closed "Show every box"); every note is in the closed "More". The pay sliders stay in view and the result follows them; a donations slider sits under them and the four pre-tax amounts (401(k), health FSA, dependent care FSA, HSA) have sliders in a closed fold "Other amounts that change in <Y + 1>", each starting at this year's entry (the dependent care FSA and HSA held to the `PARAMS[Y + 1]` limit as the engine clamps them; the 401(k) and health FSA, which the engine uses as entered, unchanged even above it) and changing only the next-year input (`docs/spec.md` 20.8.9, 20.3 rule I9). It is page behavior; the only engine changes are the per-year data groups `PARAMS[year].paycheck.fed.w4Step3` (the form's Step 3 amounts and income limit), `.ny.it2104Worksheet` (the IT-2104 worksheet figures) and `.nj.wageChart` (the NJ-W4 wage chart), which the page and the comparison harness read and no engine function does. The engine still has the catch-up for the rest of the selected year from pay stub entries (`docs/spec.md` section 16), but since 2026-12-16 the page no longer shows it: saved and exported pay stub entries load, are kept and are written back, and are never sent (`docs/spec.md` 20.8.5). An optional box per person, under "Less common situations" on the "Taxes already paid" tab, takes the Social Security taken out by all employers added together and gives the federal credit for the part above the year's maximum, which moves only the federal balance (`docs/spec.md` section 17). The deliverable is one HTML file, `tax-calculator.html`, built from `src/`. It is an estimate, not tax advice.

## Commands

| Command | What it does | Time |
|---|---|---|
| `node build.js` | Inlines `src/engine.js` into `src/page.html`, stamps the build date and commit in the footer, writes `tax-calculator.html` | instant |
| `node tests/vectors.test.js` | Engine against fixed cases from the research and official tables | < 1 s |
| `python3 tests/reference/test_ref.py` | Python reference against the same kind of cases | about 1 s |
| `node tests/diff/run.js` | Engine vs Python reference on hundreds of thousands of seeded households; writes `tests/diff/report.md`. `--sets plan-` (comma-separated prefixes) runs only the named sets. CI splits it: `--shard i/n --out <dir>` runs both sides for one slice of the households, `--assemble <dir>` runs the full comparison on all n slices (same report). Exits 1 on any mismatch, crash or invariant failure | slow |
| `node tests/ui.test.js` | Page logic in a fake DOM plus headless Chrome layout checks (needs Chrome) | about 10 s |
| `node tests/e2e.test.js` | Types households into the real page in headless Chrome, compares every shown number | slow |
| `npm run build`, `npm run test:fast`, `npm run test:slow`, `npm test` | `test:fast` = vectors + reference + ui; `test:slow` = diff + e2e; `test` = both | |

Outside-tool checks (`tests/oracles/run_all.sh`, about 70 minutes, needs a Python venv) are not in the npm scripts; see `tests/oracles/README.md`.

## Architecture in brief

- `src/engine.js`: pure function `computeTaxes(input) -> { filingStatus, home, values, warnings, detail }` (plus `returns` per spouse for married filing separately, and `withholdingPlan` when pay stub entries are given). No DOM, no dependencies. Exposed as `module.exports` and `globalThis.TaxEngine` (with `PARAMS` and `_internal` helpers for tests).
- `PARAMS[year]`: every year-specific number, grouped `fed`, `payroll`, `ny`, `nj`, `nyc` (New York City), `yonkers`, `limits`, `hsa`, `healthFsaLimit`, `withholding` (the helper's pay periods, penalty percentages and floors, due dates), `paycheck` (employer withholding tables per paycheck, 2026 and 2027, `samePayTakesOutLess`, `fed.w4Step3`, the Form W-4 Step 3 amounts, `ny.it2104Worksheet`, the Form IT-2104 worksheet figures, and `nj.wageChart`, the Form NJ-W4 wage chart, the three groups the page's button uses). `payroll.ssMaxTax` is the year's maximum Social Security tax, the line above which the extra comes back. Each value has a comment citing a research file and source id. Status-dependent amounts and rule flags live in `PARAMS[year].{fed,ny,nj,nyc}.byStatus` (`joint`, `single`, `hoh`, `separate`); joint values are also copied to group level for older callers.
- `prepare(input, warn)` cleans and clamps input (negatives to 0, limits, the pre-tax salary clamp); `STATUS_LAYOUT` decides the returns (one, or two for separate); `HOME_LAYOUT` decides which state and local returns each has (`DEFAULT_HOME` is `NJ`); `computeCore` builds each return and runs the federal and state loop over all of them (`docs/spec.md` section 1, rules L1 to L8; separate: the both-itemize-or-neither pair rules); `computeTaxes` adds `donation_savings` by rerunning without donations, then runs `planWithholding` (the catch-up, section 16; the page no longer sends its input) and `planNextYear` (the plan for next year, section 20, from `spouses[i].nextYear`; output `nextYearPlan`) once each on the final result (exact `BigInt` cents; neither changes the existing outputs). The section 19 paycheck functions (`fedPaycheck`, `nysPaycheck`, `nycPaycheck`, `yonkersResidentPaycheck`, `yonkersNonresidentPaycheck`, `njPaycheck`) are in `_internal`. `spouses[i].socialSecurityWithheld` (optional, per person) is cleaned in `prepare`; `returnValues` subtracts the credit from `fed_balance` in exact cents and adds `fed_excess_ss_credit`, `_a`, `_b` only when someone on the returns gave an entry; nothing else reads it except the helper, which counts it as federal withholding.
- Rule 4 below extends to statuses and homes: a status difference is a value or flag in `byStatus`, compared only in `STATUS_LAYOUT`; a home difference is a flag in `HOME_LAYOUT`, the only place the code looks at the home.
- `build.js`: replaces the one `/*__ENGINE__*/` marker in `src/page.html` with the engine wrapped in a function. `ENGINE=stub` uses `src/engine.stub.js` instead. Also replaces the one `<!--__BUILD__-->` marker with the build date and commit link (`BUILD_DATE`, `BUILD_SHA` override; checked as a date and as hex).
- Plan for next year (`docs/spec.md` section 20): the page makes a second `computeTaxes` call with `year` + 1, built by `w4NextInput` from the current input (withholding and pay stubs removed, `spouses[i].nextYear` added from the two questions and the copied forms), and reads only its `nextYearPlan`. The year check accepts any year that has a `PARAMS` entry; the exact route needs `PARAMS[year + 1].paycheck`.
- `src/page.html`: the form and results. `CATEGORIES` lists the steps; "Plan for next year" (`next`, section `sec-w4`) is last, after a "<year> ends here" divider. `gatherInput()` maps fields to engine keys; `SUPPORTED_YEARS` lists the selectable years (2025, 2026; 2027 is not one); state is saved per year in `localStorage` (key `nj-ny-tax-calculator`, `STORAGE_VERSION` 3). Engine warnings are rewritten to plain words (`WARNING_REWRITES`) and linked to fields (`WARNING_KINDS`).
- `tests/reference/ref.py`: a second, independent implementation of the same rules in Python (Decimal arithmetic).

Test layers and what each proves:

| Layer | Proves |
|---|---|
| `tests/vectors.test.js`, `tests/reference/test_ref.py` | Each implementation reproduces the worked examples and official rows quoted in the research |
| `tests/diff/` | The two implementations agree on every output key for generated households (boundaries, grids, fuzz), and every invariant holds in both |
| `tests/oracles/` | Agreement with official tables (every dollar) and with OpenTaxSolver, PolicyEngine-US, Tax-Calculator |
| `tests/audit/` | Every PARAMS value was checked against a freshly fetched official document; blind hand-prepared returns match |
| `tests/ui.test.js`, `tests/e2e.test.js` | The page sends the right input and shows the engine's numbers, correctly formatted, on desktop and phone |

Full detail: `docs/architecture.md`.

## Hard rules

1. **Accuracy first.** Every number in code must trace to a quoted official source listed in `docs/sources.md` (with its quote in `docs/research/`). No number from memory, a blog, or a calculator. Reason: the page is only useful if it is right.
2. **Rules first, then code.** Change `docs/spec.md` before changing the engine or the reference. Record the why in `docs/decisions.md`. Reason: two implementations must build to the same written rule.
3. **Two independent implementations.** Whoever edits `src/engine.js` must not read `tests/reference/ref.py`, and the reverse. Use separate workers that read only `docs/spec.md` and the research. Reason: agreement only means something if neither copied the other.
4. **No year comparisons in code.** Every difference between years is a value or a flag in `PARAMS` (for example `saltThreshold`, `giftsFollowFederalFloorOption`). Never write `if (year === 2026)`. Reason: adding or removing a year must be a data change.
5. **Never delete, skip or weaken a test to get green.** Fix the cause. A disputed official value is listed as a documented dispute with its arithmetic, not dropped.
6. **Plain words on the page.** No tax jargon or abbreviations in user text, no em dashes. Engine warnings are rewritten in `src/page.html` before they are shown.
7. **One self-contained file.** `tax-calculator.html` has no dependencies and makes no network requests. Inline CSS and JS only.
8. **User data never leaves the browser.** Only `localStorage` and files the user exports. No analytics.
9. **Export format never breaks.** The format version is an integer that only goes up by one. Fields are only added, never renamed or removed. See `docs/export-format.md`.
10. **Commits:** one-line message, no Claude co-author line, no AI signature.

## Where to look

| Question | Open |
|---|---|
| What docs exist, in what order to read them | `docs/INDEX.md` |
| What exactly must the calculation do | `docs/spec.md` |
| Why a rule is the way it is, open questions | `docs/decisions.md` |
| How the code fits together, state shape, test layers | `docs/architecture.md` |
| Where a number comes from | `src/engine.js` comment id, then `docs/sources.md`, then `docs/research/INDEX.md` |
| How sure are we, what is not checked | `docs/verification.md` |
| Adding or removing a tax year | `docs/how-to/add-a-year.md` |
| Adding an input field | `docs/how-to/add-an-input.md` |
| Export and import file format | `docs/export-format.md` |
| Wider coverage: done and next | `docs/roadmap.md` |

Do not read the research files whole (about 1.2 MB). Use `docs/research/INDEX.md` to pick the file and heading.
