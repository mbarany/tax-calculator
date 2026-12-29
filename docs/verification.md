# Verification

How the numbers are checked, what the checks found, and what no check can reach. Tax years 2025 and 2026, and tax year 2027 for the plan for next year only (not selectable; 25 of its figures carried over from 2026 and listed on the page as provisional); homes in New Jersey, New York State, New York City and Yonkers.

## Methods

| Method | Where | What it checks |
|---|---|---|
| Two independent implementations | `src/engine.js` (JavaScript) and `tests/reference/ref.py` (Python, Decimal arithmetic), built by different workers from `docs/spec.md` and the research, without reading each other | Every output key agrees on seeded generated households (`tests/diff/`) |
| Research test cases | `tests/vectors.test.js`, `tests/reference/test_ref.py` | Each implementation reproduces the worked examples and official rows quoted in `docs/research/` |
| Exhaustive official tables | `tests/vectors.test.js`, `tests/oracles/check_tables.js`, data in `tests/oracle-data/` | Every dollar of the IRS Tax Table, NJ Tax Table, NY Tax Table, EIC Table and IT-216 tables against the engine's functions |
| Source audit | `tests/audit/parameter-audit.md`, `tests/audit/parameter-audit-recheck.md`, `tests/audit/parameter-audit-2026-12-10.md` | Every PARAMS value compared with an official document fetched again for the audit; research quotes were not trusted. The 2026-12-10 audit compared every 2026 joint value with research files 14 to 20 |
| Outside calculators | `tests/oracles/` (`results.md`) | Same households run through OpenTaxSolver (via the `tenforty` package; 2025 only), PolicyEngine-US, and PSL Tax-Calculator (federal only); every difference classified. New York homes: `results.md` section H and `research/26` |
| Blind hand-prepared returns | `tests/audit/blind-returns.md`; `research/22`, `research/23`, `research/28` | Households prepared line by line from the official forms before reading the engine, then compared |
| Page checks | `tests/ui.test.js`, `tests/e2e.test.js` | The page sends the right input and shows the engine's numbers |

## Latest results

Household and test totals change whenever a year or input is added or removed. Read them from the source, not from this page:

- Engine vs reference agreement: `tests/diff/report.md` (overall, per year, per generator set).
- Research cases: the summary line printed by `node tests/vectors.test.js` and `python3 tests/reference/test_ref.py`.
- Page: the summary line of `node tests/ui.test.js` and `node tests/e2e.test.js`.

Expected state: zero failures in every suite, zero mismatching households in the differential report, and only the documented disputes and expected failures listed below.

Recorded results per year (from the files named; these rows do not depend on other years):

| Check | 2025 | 2026 | Source |
|---|---|---|---|
| IRS Tax Table, every $1 from 0 to 99,999 | 100,000 of 100,000 exact | 100,000 of 100,000 exact | `tests/oracles/results.md` section 1 |
| NJ Tax Table, every $1 from 0 to 99,999 | 100,000 of 100,000 exact | 100,000 of 100,000 exact | same |
| NY Tax Table, every $1 from 0 to 64,999 | 65,000 of 65,000 exact | no 2026 table published | same |
| EIC Table MFJ, every $1, 0 to 3 children | 274,812 of 274,812 exact | 281,012 of 281,012 exact | same |
| PolicyEngine-US, 152 households | 4,457 of 4,877 lines exact (91.4%) | 4,323 of 4,778 (90.5%) | same, section 2a |
| Tax-Calculator, 152 households | 1,772 of 2,003 (88.5%) | 1,743 of 2,003 (87.0%) | same |
| OpenTaxSolver, 152 households | 2,138 of 2,247 (95.1%) | not available for 2026 | same |
| Official table or hand worksheet lines | 1,243 of 1,243 | 1,144 of 1,144 | same |
| Source audit, PARAMS rows | 22 of 22 confirmed (spot checks plus HSA) | 33 of 40 confirmed, 7 could not be confirmed (New York, no 2026 forms) | `tests/audit/parameter-audit-recheck.md` Summary |
| Source audit 2026-12-10, joint values | 24 of 24 spot checks match | 54 rows: 46 match, 4 New York values now confirmed, 4 New York values still unconfirmed, 0 differ | `tests/audit/parameter-audit-2026-12-10.md` Result |
| Blind returns, 4 households, 228 lines | 221 exact; 7 left: three $1 rounding, four SALT lines with no tax effect | 201 exact; 27 left, mostly from the New York 0.5% donation floor, which the calculator no longer applies by default (see Disputes) | `tests/audit/blind-returns.md` Result |

Every outside-tool difference is explained in `tests/oracles/results.md` sections 3 to 5: a known tool limitation or bug, a documented rule choice, or a consequence of one of those. The one "possible engine error" class in that run, New Jersey tax below the $20,000 gross income threshold, was fixed afterwards (`docs/decisions.md`, New Jersey $20,000 no-tax threshold; `docs/research/13-nj-low-income-threshold.md`). The outside-tool run has not been repeated since that fix.

## Filing statuses (single, head of household, married filing separately)

State in the repo on 2026-12-10:

| Check | Result | Source |
|---|---|---|
| Engine vs reference, all sets | 78,117 of 78,117 households agree on every key (joint 28,617, unknown status 300, single 16,400, head of household 16,400, separate 16,400); six status invariants hold on every household in both implementations | `tests/diff/report.md` |
| Joint households from before filing statuses | 28,317 of 28,317 agree (inputs byte-identical to the previous run) | same |
| Single and head of household sets | every household agrees (16,400 each) | same, per-set counts |
| Filing status invariants 1 to 6 | hold in both implementations (for example 16,400 of 16,400 separate households for the sum and pair rules) | same, "Filing-status invariants" |
| Official tables by status | `tests/vectors.test.js` checks every row of the IRS Tax Table single, head of household and separate columns and the NJ "1 or 3" and "2, 4, or 5" columns (both years), the 2025 NY single/separate and head of household columns, the EIC table by status and NY household credit tables 1 to 3, from `tests/oracle-data/*-status-*.json`. Run of 2026-12-10: 2,529 passed, 0 failed, 3 documented disputes | `tests/vectors.test.js` |
| Hand-worked returns | three 2025 households (single; head of household, two children; separate, one child) reproduced on every listed form line, in both implementations | `docs/research/22-worked-returns-filing-statuses.md`, `tests/vectors.test.js`, `tests/reference/test_ref.py` |
| Outside tools | run against the engine for every status (2026-12-10). Every difference is explained (`research/24`); `results.md` section 0 lists no engine row since the engine follows the 2026 alternative minimum tax rule in `docs/spec.md` section 6 (see the section below). Tool against tool: no unexplained difference. Joint results unchanged | `tests/oracles/results.md` sections 0, 0b, 5; `research/24`, `research/25` |

### Outside-tool differences after the filing-status run (`research/24`, `research/25`)

Every difference left unexplained after the 2026-12-10 run was worked by hand from the official text (`docs/research/24-outside-differences-filing-statuses.md`):

- 2026 alternative minimum tax and the itemized limitation (one rule finding). PolicyEngine-US applies IRC 56(b)(1)(E) and takes the limitation out of alternative minimum taxable income; Tax-Calculator keeps it in (`research/25` section 7). The rule is now `docs/spec.md` section 6, row "AMT and the itemized limitation" (`docs/decisions.md` 2026-12-10), so the engine is expected to equal PolicyEngine-US on this line and differ from Tax-Calculator by 26% or 28% of the reduction (1.5 times that inside the exemption phase-out); `tests/oracles/diagnoses.py` gives that Tax-Calculator difference as the tool keeping the limitation in. Households: SG124 (single) -281, S47 (joint) -4,565. The earlier diagnosis that blamed PolicyEngine-US for household S47 ("PE's AMT disagrees") was wrong; PolicyEngine-US had the right answer. With the engine on the rule, S47 differs from PolicyEngine-US by 5 dollars of AMT, worked by hand on Form 6251: both tentative minimum taxes are 318,978 (AMT income 1,620,000 - (301,900 - 10,000) = 1,328,100, exemption 0, Part III 28% x 728,100 - 4,890 + 20% x 600,000), and line 10, the regular tax, is 314,580 in the engine (5.4% limitation) and 314,585 in PolicyEngine-US (statutory 2/37, Rule choices below), so AMT is 4,398 against 4,393. The federal total's -113 is that +5, the regular tax -5 and the Form 8960 line 9b choice -113.
- New York household credit on a separate return with no New York pay. The 8 official Table 3 cells that differ (combined federal AGI 1, split 1 / 0, Spouse 2 works in New York with no pay) show 0 on that return because a New York return with federal amount or New York source income 0 or less reports 0 on every line but the income lines (`docs/spec.md` section 8 introduction and household credit row). Tax effect 0: that return's allocated New York tax is 0 whatever the credit, and the credit is not refundable (`research/24` row 2).
- New York itemized deduction of minus 1 dollar on a separate return. Under the both-itemize rule, IT-196 line 42 can come out at -1 because line 41 is rounded from a four-decimal ratio and the form has no floor at 0 on line 42 (2025 household MS042, Spouse 2). The engine follows the form. Tax effect 0 (`research/24` row 1).
- 19 engine rows and 10 tool-only rows: the outside tool is wrong or models something else, each with a diagnosis in `tests/oracles/diagnoses.py` (`research/24` rows 3 to 8).

## New York homes (New York State, New York City, Yonkers) and Yonkers jobs

State in the repo on 2026-12-10. Rules: `docs/spec.md`; choices: `docs/decisions.md` "Homes" entries.

| Check | Result | Source |
|---|---|---|
| Engine vs reference, all sets | 186,772 of 186,772 households agree on every line (2025: 92,394; 2026: 94,378); 0 crashes. Married filing separately loop set: 2,175 of 2,175 agree, and both builds give the did-not-settle warning on the same 91 | `tests/diff/report.md` |
| Generated sets for homes | `home-ny-*`, `home-nyc-*`, `home-yonkers-*` (each status: pin, grid, itemize, fuzz; separate also alloc), `nj-yonkers-*` (New Jersey home with a Yonkers job), `home-unknown`, `mfs-unsettled-*` (separate households near a flipping pair choice) and `home-nyc-*-school-agi-pin` (federal AGI around 500,000 with city taxable income at most 500,000) | `tests/diff/gen.js`, `tests/diff/report.md` per-set counts |
| Households from before New York homes | 82,091 of 82,091 agree. These are expected to agree with each other in both builds; the loop rule (`docs/spec.md` section 1, L1 to L8) is the only rule allowed to change their results | `tests/diff/report.md` |
| Loop rule effect on existing results | measured once with both builds' own pass functions on 186,706 generated households: identical results whatever the pass limit. Of 141,445 joint, single and head of household households, 23 lose the warning and 3 move by $1; of 45,261 separate households, 132 did not settle before, 33 of them change total tax (172 lower to 534 higher) and 39 lose the warning | `research/27` section 5; `docs/decisions.md` Homes 25 |
| Official tables, 2025 | New York State and New York City tax tables (every row, start and end minus 1, 4 statuses): 2,604 of 2,604 each; the table data against the official IT-201-I page: 1,302 rows each, 0 mismatches; New York State household tables 1 to 3 and New York City tables 4 to 6 at every row edge: all equal; city earned income credit rate table 126 of 126; city care limitation table 158 of 158; IT-270 thresholds 144 of 144; Y-203 exclusion table 15 of 15 | `tests/oracles/check_tables.js`, `research/26` section 3 |
| School tax credit edges (lines 69 and 69a) | first run: 15 of 18 per status; the 3 failing edges were the missing income test, now the rule (`docs/decisions.md` Homes 27). Rerun after the fix: 18 of 18 for each of the four statuses | `tests/oracles/check_tables.js` section 6c, `research/26` section 5 |
| Outside tools, first run | see the table below; nothing unexplained; one calculator rule wrong (the school credit income test, since fixed) and three 2026 items that cannot be decided | `tests/oracles/results.md` section H, `research/26` |
| Outside tools, rerun after the rulings | 196,679 comparisons of the calculator with a tool, an official table or a hand line; 24,140 differ: 23,650 are a proven tool error, 490 cannot be decided until New York publishes its 2026 forms, 0 are a calculator error and 0 are unexplained. The 5 rows where OpenTaxSolver still gives the school credit above 500,000 of income are a tool error (its code tests line 47 only; PolicyEngine and the hand line give 0). 10,038 tool against tool comparisons, 0 unexplained | `tests/oracles/results.md` section H |
| Hand-worked returns | `research/23`: four 2025 households (New York City single with a child; New York State joint with a New Jersey worker; Yonkers head of household; New Jersey home joint with a Yonkers worker): every listed line equal in both builds. `research/28`: a 2025 New Jersey home joint household with Yonkers pay and other New York pay (two Schedules NJ-COJ), and the same household with Yonkers pay of 28,000: 0 difference on all 84 lines compared, engine and reference equal on all 107 output keys | `tests/vectors.test.js`, `tests/reference/test_ref.py` (research 23); `research/28` Part 2 |

Outside tools, first run (2026-12-10, before the school credit fix; `research/26` section 4). Agree = whole-dollar equality; explained = the tool is wrong or models something else, with the tool's code or the official form quoted:

| Year | Home | Compared | Agree | Explained | Calculator wrong | Cannot be decided |
|---|---|---|---|---|---|---|
| 2025 | New York State | 31,470 | 28,169 | 3,301 | 0 | 0 |
| 2025 | New York City | 40,939 | 36,623 | 4,301 | 15 | 0 |
| 2025 | Yonkers | 31,790 | 28,467 | 3,323 | 0 | 0 |
| 2025 | New Jersey, Yonkers job | 8,098 | 7,291 | 807 | 0 | 0 |
| 2026 | New York State | 24,060 | 20,582 | 3,353 | 0 | 125 |
| 2026 | New York City | 29,418 | 24,931 | 4,259 | 10 | 218 |
| 2026 | Yonkers | 24,339 | 20,702 | 3,490 | 0 | 147 |
| 2026 | New Jersey, Yonkers job | 6,565 | 5,760 | 805 | 0 | 0 |

Tool against tool: 10,038 comparisons, 2,670 differ, all diagnosed. The households (`tests/oracles/scenarios.py`): 1,564 a year added to the 625 New Jersey home ones, 2,189 a year (`research/26` section 1). Comparisons left out on purpose, each with its reason, are in `results.md` section H6 (for example PolicyEngine-US negative Yonkers surcharges, 399 rows).

The three 2026 items that cannot be decided (`research/26` section 6; `docs/decisions.md` Open questions): New York gifts and the federal 0.5% floor; the IT-196 line 40 threshold; the federal itemized limitation rate (5.4% against 2/37, 1 to 4 dollars).

## Withholding helper (the W-4 helper)

State in the repo on 2026-12-13. Rules: `docs/spec.md` section 16; choices: `docs/decisions.md` "Helper" entries.

No outside calculator computes a withholding plan: none takes pay stub entries and returns what to put on Form W-4, IT-2104 or NJ-W4 for federal, New York and New Jersey together (`research/29` section 7). The IRS Tax Withholding Estimator follows the same Publication 505 worksheet for federal only and is an interactive tool, so it was not run (`research/31` section 5 item 2). The evidence is therefore the official worksheets and form instructions quoted in `research/29`, the independent review of that research (`research/31`), the hand-worked households (`research/32`) and the two builds. The helper does not simulate employer payroll (`docs/decisions.md` Helper 1), so nothing here checks what an employer's payroll system would actually withhold.

| Check | Result | Source |
|---|---|---|
| Engine vs reference, all sets | 214,540 of 214,540 generated households agree on every key. 27,768 are helper households (sets `plan-*`): 27,768 of 27,768 agree on the whole `withholdingPlan` (warnings compared as a set), 0 threw. The other 186,772 are unchanged and neither build gives them a `withholdingPlan` key | `tests/diff/report.md` (summary line "Withholding helper (sets plan-*)" and section "Withholding helper") |
| Helper invariants (spec section 16.11) | hold on both builds: 1 (no helper input, no `withholdingPlan` key) 188,772 of 188,772 (the 186,772 above plus the 2,000 of `plan-none`); 2 (existing outputs unchanged with the helper keys removed) 27,768 of 27,768; 3 (split sums) 60,566 of 60,566; 4 (increase covers the shortfall) 20,917 of 20,917; 5 (decrease never causes owing) 5,951 of 5,951; 6 (whole dollars, signs) 114,930 of 114,930; 7 (pay directly covers it) 8,811 of 8,811; 8 (no line where none is supported) 114,930 of 114,930; 10 (penalty-free bounds) 22,986 of 22,986. Invariants 9 and 11 to 14 are not run on generated households | `tests/diff/report.md` section "Withholding helper invariants" |
| Exact arithmetic at any size | per-paycheck entries up to 1e15 dollars are in the generated sets; both builds agree. Before the ruling, the JavaScript build lost 1 to 3 dollars at 1e13 and did not return at 1e15 | `docs/decisions.md` Helper 19 |
| Hand-worked households | `research/32` cases 1 to 13 (10a to 10c included), worked from the official text before either build existed, with every key of `withholdingPlan` and the engine's year tax: pass in both builds | `tests/vectors.test.js`, `tests/reference/test_ref.py` |
| Fixed stage cases | spec section 16.12 cases 1 to 11 (with 1b, 3b, 3c) and the Publication 505 example ($4,459 over 49 paydays is $91): pass in both builds. Cases 1 and 2 are the `research/30` worked examples, reproduced independently in `research/31` section 4 | same |
| Withholding tables in the research | 1,024 table cells (federal 491, New York 338, New Jersey 193) compared with the official text: 0 mismatches. 399 quoted fragments of `research/29` found in the official text | `research/31` "Result in brief" and section 7 |
| Year parameters | every `PARAMS[year].withholding` value quotes its official line (spec section 16.10). The 2026 federal and New York penalty values are provisional: the 2026 Form 2210 is only a draft and the 2026 IT-2105.9 is not published | `research/32` section 1; `docs/decisions.md` Helper 18 |

Run state on 2026-12-13: `node tests/vectors.test.js` 3,665 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` 5,606 passed, 0 failed, 6 expected failures. `node tests/diff/run.js --sets plan-` reruns only the helper sets.

## Extra Social Security from two or more employers

State in the repo on 2026-12-14. Rules: `docs/spec.md` section 17; choices: `docs/decisions.md` SS 1 to SS 16; research: `research/33`.

No outside calculator was used for this credit. It is one subtraction per person (the amount taken out, all employers added, minus the year's maximum Social Security tax, never below 0), and spec 17.12 asks no outside tool to agree; nothing in `tests/oracles/` or `tests/audit/` touches it. The evidence instead is: the official text quoted in `research/33` (source ids E1 to E50: Form 1040, Schedule 3 and their instructions, Topic 608, the Form W-2 instructions, Publication 15, Publication 505, Form 2210, Form 8919, and the New Jersey and New York documents for the parts left out), the research's 17 worked examples (federal F1 to F10, with F7 worked for both years, and New Jersey N1 to N6), the 29 worked cases of spec 17.11 plus helper cases H1 to H3, both computed by hand, and the two independent builds compared on generated households.

| Check | Result | Source |
|---|---|---|
| Year parameter | `PARAMS[year].payroll.ssMaxTax` is 10,918.20 (2025) and 11,439.00 (2026), each quoted from a final IRS document; a vector checks it equals the wage base times 6.2% to the cent in both years | `docs/spec.md` 17.4, `tests/vectors.test.js`, `tests/reference/test_ref.py` |
| Worked cases | spec 17.11 cases 1 to 24 by name, cases 25 to 29 (entries up to the largest double, sums past it) as the SS 14 and SS 16 checks, and H1 to H3 at the helper stage: pass in both builds. Cases 1 to 10 are `research/33` F1 to F10 recomputed, not copied | same |
| Engine vs reference, sets `ssx-*` | 21,572 of 21,572 agree on every key, 0 crashes: ssx-cases 71 of 71, ssx-none 512 of 512, ssx-grid 5,376 of 5,376, ssx-check 2,688 of 2,688, ssx-clean 1,152 of 1,152, ssx-large 768 of 768 (entries from 1e9 dollars up to the largest double, 1.7976931348623157e308), ssx-helper 3,000 of 3,000, ssx-fuzz 8,000 of 8,000, ssx-cases-large 5 of 5 (spec cases 25 to 29) | `tests/diff/report.md` summary line "Extra Social Security" |
| Households from before the box | 214,540 of 214,540 agree (inputs byte-identical to the previous run); whole run 236,112 of 236,112 agree, 0 crashes, NaN, non-integer amounts or missing keys | same, summary |
| Invariants of spec 17.7 | hold on every household checked, in both builds, with the same counts: 1 (blank changes nothing) 1,734; 2 (only the federal balance moves) 21,572; 3 (exact shift of `fed_balance`) 21,572; 4 (only warnings W1 to W4 added) 43,144; 5 (per person, never pooled) 17,676; 6 (no effect at or below the maximum) 11,016; 7 (independent of home, work state and salary) 5,393; 8 (joint swap) 2,836; 9 (single and head of household ignore Spouse 2) 6,943; 10 (separate sums) 4,966; 11 (helper changes only the federal plan) 2,856; 12 (at most one check note per person) 21,572; key presence 236,112 | `tests/diff/report.md` section "Extra Social Security invariants" |
| Page | `tests/ui.test.js` (input mapping, save and restore, export and import, the notes in plain words linked to the right box) and `tests/e2e.test.js` (types spec cases into the real page and compares the credit line, the federal balance with cents and both check notes) | `tests/ui.test.js`, `tests/e2e.test.js` |

Provisional: the 2026 Form 1040 line instruction for this credit comes from the draft 2026 instructions (`research/33` E8); the 2026 maximum itself is printed in final 2026 documents (E13, E21, E23). Recheck the line text when the final 2026 Form 1040 instructions are posted (`docs/decisions.md` Open questions). The 2026 Form 2210 treatment the helper uses is provisional too (Helper 18).

Not fetched: the Social Security Administration's contribution and benefit base page (https://www.ssa.gov/oact/cola/cbb.html) and its 2026 fact sheet returned HTTP 403 to the fetch tools, so no Social Security Administration text is quoted; the wage bases come from IRS documents only (`research/33` sections 1 and 7). The final 2026 Form 1040 instructions and the 2026 Form 2210 and its instructions returned 404.

Run state on 2026-12-14: `node tests/vectors.test.js` 5,001 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` 6,633 passed, 0 failed, 6 expected failures; `node tests/ui.test.js` 202 passed, 0 failed; `node tests/e2e.test.js` 165 passed, 0 failed (two runs in a row on a quiet machine; earlier runs made while another process was rebuilding `tax-calculator.html` each failed one or two different checks on the footer, the build line or the export download, and are not counted).

## Tax year 2027 and the next-year plan

State in the repo on 2026-12-14. Rules: `docs/spec.md` section 18.

| Check | Result | Source |
|---|---|---|
| Generated sets | `nextyear-*`, seed 20371214, appended after every earlier set (the first 236,112 scenarios are unchanged). `nextyear-2027-*`: the spec 18.14 R cases, the first boundary set run on 2027, bracket edges per status and home, the state and local tax threshold, the Social Security wage limit, the New Jersey wage bases and the New York disability and family leave maximums at -1 / at / +1, a status x home x job x income grid from 0 to 30,000,000, children in each page age group, itemizers, Social Security box entries, withholding, and fuzz. `nextyear-plan-*`: next-year inputs built exactly as spec 18.4 and 18.5 say (every withheld-so-far 0, paychecks left = the standard count, latest-paycheck amounts 0, blank, near the tax, over-withheld; next-year box blank, 0, 1, 2, N - 1, N, above N), plan years 2027 and 2026, spec 18.14 cases 0 to 9; `nextyear-plan-bad`: malformed stubs | `tests/diff/gen.js`, `tests/diff/report.md` |
| Engine vs reference, sets `nextyear-*` | 23,547 of 23,547 agree on every key (22,325 with year 2027), 0 crashes; whole run 259,659 of 259,659 | `tests/diff/report.md` section "Tax year 2027 and the next-year plan" |
| Invariants N2 to N7 (spec 18.13), both builds | N2 (whole-year projection) 43,919; N3 (never too late below N) 8,462; N4 (no clamp warning at N) 11,605; N5 (whole-year increase) 5,775; N6 (whole-year federal decrease) 1,731; N7 joint swap 2,362, separate share ignored 2,552, separate spouse alone 1,568. All hold. N1 is section 16.11 on every next-year household with a stub plus full agreement; N8 and N9 are page tests | `tests/diff/report.md` section "Next-year invariants" |
| N10, 2025 and 2026 unchanged | The first 236,112 scenarios: inputs byte-identical to `origin/main` 505859a's generator, and the current engine's full results (detail included) byte-identical to `origin/main` 505859a's engine (one-off check). Every run then checks each earlier set's input and engine hashes against `tests/diff/baseline-2025-2026.json` (written by `tests/diff/baseline.js` from that engine): 127 of 127 sets match. Engine only: the reference's 2026 output changed on purpose (it now gives the New York State provisional note) | `tests/diff/baseline.js`, `tests/diff/report.md` |

Run state on 2026-12-14, after the plan for next year and its wording pass: `node tests/vectors.test.js` 5,508 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` 7,091 passed, 0 failed, 6 expected failures; `node tests/ui.test.js` 221 passed, 0 failed; `node tests/e2e.test.js` 169 passed, 0 failed (on a quiet machine; a run made while `tests/screenshots/take.js` was rebuilding `tax-calculator.html` failed the footer and build line checks and is not counted). The comparison was not rerun for the wording pass, which changes only the page; its last full run is the 259,659 of 259,659 above.

No 2027 earned income credit table exists in `tests/oracle-data`, so the EIC oracle checks run for 2025 and 2026 only. The provisional notes (New York State, New York City, Yonkers) are compared as exact strings with the year in them; until 2026-12-14 the harness held a pattern for the city and Yonkers notes with "2026" written in and none for the New York State note.

## Plan for next year, simple view, and employer withholding per paycheck

State in the repo on 2026-12-15. Rules: `docs/spec.md` sections 19 (employer methods per paycheck) and 20 (the plan); choices: `docs/decisions.md` "Paycheck" and "Simple plan" entries; research: `research/35`.

No outside calculator takes a person's current W-4, IT-2104 and NJ-W4 and next year's pay and returns what to write on each, so the evidence is the official employer tables and worksheets quoted in `research/35`, the worked cases of spec 20.11, and the two builds.

| Check | Result | Source |
|---|---|---|
| Engine vs reference, whole run | 307,625 of 307,625 generated households agree on every key, 0 crashes, every invariant holds; 64,577 of 64,577 with year 2027 (run of 2026-12-16 with the `nynew-*` sets below, Form W-4 Step 3 by 21.3.1 steps 1 to 11 and the state boxes by 21.3.3 and 21.3.4 included). The run before the state boxes, 306,697 of 306,697, took 3 minutes 46 seconds on one machine | `tests/diff/report.md` header |
| Sets `nyplan-*` | 31,095 of 31,095 agree on every key, the whole `nextYearPlan` included | same, line "Plan for next year, simple view" |
| Section 19 functions called directly | 520,000 of 520,000 calls agree exactly in cents (seed 20391215) | same, line "Section 19 functions" |
| Page | `tests/ui.test.js` (the two questions, the forms, every page text of 20.8, the big answer and the table of 20.8.8 worked from the engine's `nextYearPlan` in every case (back, about even, owed, paid directly, both forms modes, separate filing, incomplete), each table column adding up to its total, the short list against "Show every box", the sliders moving the result, save and export) and `tests/e2e.test.js` (types three households into the real page, compares every shown plan number with the engine, checks the form grid at 360, 390, 768 and 1280 wide) | `tests/ui.test.js`, `tests/e2e.test.js` |

Run state on 2026-12-15, after the page wording pass (Simple plan 18): `node tests/vectors.test.js` 6,451 passed, 0 failed, 3 documented disputes; `node tests/ui.test.js` 226 passed, 0 failed; `node tests/e2e.test.js` 172 passed, 0 failed (one of five runs had one failure that did not repeat, made while another process was running).

## New forms worked out by the page

State in the repo on 2026-12-16. Rules: `docs/spec.md` section 21 (no engine change; the button fills the plain new form of 21.3, copies each `write` onto its box by the table of 21.4 and runs the plan again, until no `write` is left, New forms 18); invariant NY10 (21.10, items 1 to 15); worked cases N1 to N19 (21.11). Since New forms 16 the plain Form W-4 carries Step 3 (21.3.1) and both builds hold `PARAMS[year].paycheck.fed.w4Step3` and provisional item 24. Since Near zero 1 Step 3 is raised above the printed amount A_r, up to U_r = max(A_r, K_r), while the federal balance stays at or below -M_r (21.3.1 steps 8 to 11). Since State allowances 1 to 6 the button also writes Form IT-2104 lines 1 and 2 from the form's worksheet, down to the most allowances that leave no New York tax to pay (21.3.3), and the Form NJ-W4 line 3 rate letter from the form's wage chart (21.3.4); both builds hold `PARAMS[year].paycheck.ny.it2104Worksheet` and `.nj.wageChart` and provisional item 25. NJ-W4 line 4 stays 0: what a New Jersey allowance may stand for is not established (21.9 item 14, `research/39` 5.2).

NY10 proves what the button relies on: with every form at the plain entries, the first call gives only whole-dollar extra amounts and never lowers one, every tax without a `write` is identical in the second call, and every tax that had a `write` ends in the second call at its first-call `balanceAfter` (within the tolerance, never owing, `DECREASE` only when two people both wrote on it), so a household whose taxes are all on the exact route and none paid directly owes nothing through the forms. The harness builds the plain entries in its own code from the 21.3 table (`tests/diff/gen.js` `nnPlain`), not from the page, and Step 3 by 21.3.1 steps 1 to 11 (`nnStep3`, `nnSearchInit`, `nnSearchRun`) for each build from that build's own `w4Step3`, its own call 0 (`fed_agi`, `fed_ctc_nonrefundable` + `fed_actc`, `fed_addl_medicare_withheld` - `fed_addl_medicare`) and its own probe calls: the carrier's Step 3 at A_r, then halving [A_r, U_r] for the largest v with `nextYearPlan.returns[r].fed.balance` <= -M_r. The reference's probes of all households run together, one reference run per round; in CI each shard runs its households' rounds and records every probe result, and the assembling job replays the same search from the records.

| Check | Result | Source |
|---|---|---|
| Sets `nynew-*` (seed 20401215): 15,350 households across every filing status, home and job pair, the six covered paycheck counts plus others and blank, pay same, up and down, other-state answer no, yes and blank, couples with paychecks 52 and 12 and other pairs, separate filers with IT-2104 status not chosen, "single" and "married"; `nynew-dep` (930): 0 to 8 dependents of ages around 17, pay at each income limit -$1,000, -$1, at, +$1, +$1,000 for every status, joint equal pay and either spouse paid more, separate with `claimedBy` on each spouse, split and missing, head of household, low pay with 6 to 8 children | Call 1: 15,350 of 15,350 agree on every key. Call 2 (each `write` on its box): 15,350 of 15,350 agree on every key | `tests/diff/report.md`, section "New forms worked out by the page" |
| Form W-4 Step 3 (21.3.1), both builds | 15,350 of 15,350: each build's own Step 3 gives exactly the scenario's call 1. Reached: Step 3 above 0 on 9,011 returns; income at the limit, $1 below and $1 above for every status; joint equal pay 30, Spouse 1 paid more 1,660, Spouse 2 paid more 1,574; separate default claimant 79; Step 3 taking the federal amount before Step 4(c) to 0 on 2,051 returns | same |
| Step 3 data and provisional list | `w4Step3` 2026 and 2027 equal in both builds (none for 2025); `provisionalItems` 2027 equal, 24 items | same, "Form W-4 Step 3 data"; `tests/reference/test_ref.py` checks the values against 21.3.2 |
| NY10 items 1, 2, 3 and 5, both builds | 15,350, 15,350, 8,906 and 4,823 of as many hold; item 3 reached `BALANCED` 314, `UNDER_A_DOLLAR` 12,095 and `DECREASE` with two people writing 1,285 times | same |
| NY10 item 4 ("call 2 has no `INCREASE` on route `EXACT`"), both builds | 15,350 of 15,350 hold. As first worded ("call 2 has no `INCREASE`") it failed on 926 households, all one cause: a tax on the simple route with `INCREASE` in call 1 has an `add` and no `write`, so call 2 repeats it unchanged. Items 2 and 4 of 21.10 were reworded to say so; neither build changed | same |
| Worked cases N1 to N4 (harness) | Every value 21.11 prints matches in both builds (call 1, call 2, headline, `fed_agi`, and the boxes: Step 3 $0, $0, $4,600 and $0, Step 4(c) $41, $1, $191 and $143, IT-2104 line 3 $2; N4 Step 3 $0 on both forms at income 600,000). N3's call 1 `readingGap` 12 is worked from 21.11's printed readings by 20.6 | same |
| Sets `nynew-*` after Near zero 1 (2026-12-16) | 15,943 households (the 15,350 above, `nynew-cases` N5 to N11, and `nynew-credit` 586, seed 20401216: income at each status's limit -$1,000, -$1, at, +$1, +$1,000, +$24,000 and enough above that the credit is gone, one and two earners, plan years 2027 and 2026; joint couples with Additional Medicare taken out above what is owed; other statuses above $200,000; credits partly refundable at low pay; income above the limit from interest with low pay; 0 to 8 dependents of both kinds, every home). Call 1 and call 2: 15,943 of 15,943 agree on every key. Form W-4 Step 3: each build's own search gives the scenario's call 1 on 15,943 of 15,943; 10,972 probe calls per build | `tests/diff/report.md`, section "New forms worked out by the page" |
| NY10 items 6 to 9, both builds | Item 6: 14,916 of 14,916 households with a carried Step 3 hold (1,027 have no Form W-4 to carry it). Item 7: 789 of 789 households with Step 3 raised hold. Item 8: 14,916 of 14,916. Item 9 (both builds find the same Step 3): 15,943 of 15,943. Reached (engine, returns): raised below U 661 (33 with M > 0), raised to U 146 (14 with M > 0), at U with money still back beyond M 83, kept at A below K because the forms need an extra 356 or the route is not exact 345, printed amount above K kept 509 | same |
| State form boxes (21.3.3, 21.3.4), set `nynew-state` (seed 20401217) | 920 generated households plus `nynew-state-cases` N12 to N19, 928 in all: New York jobs at every home and status (separate with IT-2104 status not chosen, "single" and "married"), 0 to 8 dependents, each New York credit on and off, itemized deductions at the worksheet table amount + $0, $1, $999, $1,000, $1,001, investment income at the reduction edges, counts above 14, pay with Z below W, every paycheck count; New Jersey jobs at a New Jersey home with own and other wages at every pair of chart edges, own wages above $232,500, $260,000 and $454,000, 401(k) amounts that move one reading, two NJ-W4s. On every one of the 16,871 `nynew-*` households each build works its own worksheet count, carrier, Z, down scan and letters from its own outputs and `PARAMS`, and the result is exactly the scenario's call 1 input: 16,871 of 16,871 in both builds; 29,687 state allowance and letter calls per build | `tests/diff/report.md`, section "New forms worked out by the page" |
| NY10 items 10 to 15, both builds | Item 10 (same worksheet count, carrier and Z) 16,871 of 16,871; item 11 (within the limit) 16,871; item 12 (no tax to pay, returns with a count above 0) 4,919; item 13 (the largest, returns with a down scan) 6,216; item 14 (the letter, returns with a Form NJ-W4) 6,438; item 15 (same boxes) 16,871. All hold in both builds | same |
| Worked cases N12 to N19 | Every value the cases print matches in both builds (N12 7 of 7, N13 12, N14 10, N15 9, N16 8, N17 10, N18 6, N19 10) | same, "Worked cases N12 to N19" |
| Worked cases N5 to N11 | Harness: every value the cases print matches in both builds (Step 3 $14,900, $16,100, $16,050, $4,545, $0 and $0, $2,419 and $2,300, $9,200; next-year values; federal tax, projection, balance and status; N9's and N10's writes). `tests/reference/test_ref.py`: the 19.4 paycheck readings a and b at every printed probe point, the next-year values, b_r(v) at every printed v, and S_r from the search run on the reference, 44 checks | same; `tests/reference/test_ref.py` "Spec 21.11 N5 to N11" |
| Page, Near zero 1 to 6 (2026-12-16) | `tests/ui.test.js`: cases N5 to N11 through the real button with the spec's numbers (Step 3 $14,900, $16,100, $16,050, $4,545, $0 and $0, $2,419 and $2,300, $9,200; K and M per return; federal balance and status; N9's and N10's Step 4(c) writes; N5's big answer "About $3,570 back", $18,470 with Step 3 at 0), the texts of R9 (sentences a to d), R14 (cases 2 to 4) and M5 word for word, a second press changing nothing, the pay slider across $400,000 and pressing again (16,100, then 15,900 above, then 16,100), the shown plan equal to the engine's on the boxes, and the probe calls within 1 + ceil(log2(U - A + 1)) (N5: 15 probes, 20 engine calls per press, about 4 ms in Node). `tests/e2e.test.js`: case N5 typed into the real page, Step 3 checked against a search run in the test itself (largest amount checked with one dollar more), every listed entry, the big answer, the table and the R9 and M5 texts; a second press in Chrome: same boxes, 20 engine calls, 3 ms; no sideways scroll at 360 and 1280. Run state on 2026-12-16: `node tests/ui.test.js` 262 passed, 0 failed; `node tests/e2e.test.js` 181 passed, 0 failed | `tests/ui.test.js` "near zero"; `tests/e2e.test.js` "near zero, case N5" |
| Page, Plan tax 1, Catch-up removed, Donations slider 1, Pre-tax sliders 1 (2026-12-16) | `tests/ui.test.js`: the table's "Tax for <Y + 1>" equals the next-year `fed_total_tax` and state keys for three households, rows and totals add up, the extra Medicare note; the catch-up fold and its boxes are gone, old saved data and old files with pay stub entries load, send nothing and export the entries back; the donations and pre-tax sliders start at this year's entries (the dependent care FSA and HSA held to the `PARAMS[2027]` limits; a 401(k) and a health FSA above the limit unchanged, so with no slider touched the next-year input equals the copy of every entry, and their sliders run to the larger of the limit and the entry), change only their own next-year key, give the engine's plan, count in the fold title, survive a reload and round-trip through export and import (`format-1-plan-amounts.json`). `tests/e2e.test.js`: the donations slider moved by keyboard, the health FSA dragged to the 2027 limit and a 401(k) typed, each plan equal to a direct engine call; no sideways scroll at 1280 and 360 with the fold open. Run state on 2026-12-16: `node tests/vectors.test.js` 6,456 passed, 0 failed, 3 documented disputes; `node tests/ui.test.js` 254 passed, 0 failed; `node tests/e2e.test.js` 174 passed, 0 failed | `tests/ui.test.js` "plan tax 1", "catch-up removed", "amounts 20.8.9"; `tests/e2e.test.js` "amounts 20.8.9" |

Run state on 2026-12-16, with the state form boxes: `node tests/vectors.test.js` 6,468 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` 8,136 passed, 0 failed, 6 expected failures; `node tests/ui.test.js` 264 passed, 0 failed; `node tests/e2e.test.js` 176 passed, 0 failed; `node tests/diff/run.js` 307,625 of 307,625 households agree, every invariant holds; `nynew-*` 16,871 households, with NY10 items 10 to 15 (the state rules) checked on all of them.

## New York State tax as a fixed percent of pay

State in the repo on 2026-12-17. Rules: `docs/spec.md` section 22; choices: `docs/decisions.md` Flat percent 1 to 8; research: `research/40`. No outside tool takes a payroll's fixed percent, so the evidence is the worked cases of spec 22.11 and the two builds.

| Check | Result | Source |
|---|---|---|
| Set `plan-nyflat` (seed 20421217) | 8,808 of 8,808 generated households agree on every key, `flat` and `flatBlockedBy` included; every status and home, one or two New York jobs, the option on and off, percents blank, 0, whole, 1 to 4 decimals, 100 and invalid; every route, status and blocked code of 22.5 reached in both builds | `tests/diff/report.md`, section "New York State tax as a fixed percent of pay" |
| Invariants NF1 to NF7, both builds | All hold (NF1 with the option removed and with it set to false, NF4 on raised pay and raised percents, NF6 by swapping the spouses); NY1 to NY9 also run on this set | same |
| Worked cases 19 to 24 | Every value spec 22.11 prints matches in both builds | same |
| Page | `tests/ui.test.js`: the switch in plain view and its two optional boxes (P1 to P3, switching back sends the same input as never picking it), the input sent only while "A fixed percent of pay" is picked, cases 19 to 30 through the page (blank percents: "5.6%" with no "now", the line that replaces "If you change nothing", the pay base notes, P14, the two-decimal hint, case 30's refund under one step) (the short list, the table row, the notes, the two-decimal hint, every blocked fill-in line), the big answer naming the percent's decimals (22.8 P13), the button leaving a flat person no New York State entry, save and export. `tests/e2e.test.js`: cases 19 and 22 typed into the real page, and case 25 with the switch picked and nothing typed, every shown number the engine's | `tests/ui.test.js`, `tests/e2e.test.js` |

Run state on 2026-12-17: `node tests/vectors.test.js` 9,178 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` 8,598 passed, 0 failed, 6 expected failures; `node tests/ui.test.js` 276 passed, 0 failed; `node tests/e2e.test.js` 178 passed, 0 failed; `node tests/diff/run.js` 316,433 of 316,433 households agree, every invariant holds.

## Compare with this year, and the shorter plan step (page only)

"Compare with <Y>" was removed from the page on 2026-12-18 (`docs/spec.md` 20.8.12); its tests are listed under "Removed with the old Advanced area" below.

State in the repo on 2026-12-17. Rules: `docs/spec.md` section 23 and 20.8.10; choices: `docs/decisions.md` This year's forms and Shorter plan step. Neither changes what the engine returns or what is sent, saved or exported, so the comparison harness has nothing new to compare.

| Check | Result | Source |
|---|---|---|
| Compare with <Y> | `tests/ui.test.js`: CY2 to CY4, worked cases 31 to 35 and page rules NP7 to NP10, each shown amount recomputed from the engine's `_internal` paycheck functions; `tests/e2e.test.js`: case 34 typed into the real page. Case 35 adds a Form W-4 status so the plan has its big answer (CY1); its New Jersey figures are unchanged | `tests/ui.test.js`, `tests/e2e.test.js` |
| Shorter plan step | `tests/ui.test.js` in headless Chrome, the audit household after the press: the big answer 779 px below the step's top at 1280 wide (2,600 before) and 1,066 px at 390 wide (3,707 before); the step 2,733 px and 4,733 px (3,707 and 5,119 before); "Your forms" open, below the result; nothing past the right edge; the couple side by side wide and stacked on a phone. `tests/e2e.test.js`: the grid boxes line up at the bottom at 360, 390, 768 and 1280 wide | same |

Run state on 2026-12-17, after the payroll switch, the compare section and the shorter step: `node tests/vectors.test.js` 13,912 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` passes with its expected failures; `node tests/ui.test.js` 294 passed, 0 failed; `node tests/e2e.test.js` 180 passed, 0 failed.

## The one-screen plan step (page only)

State in the repo on 2026-12-18. Rules: `docs/spec.md` 20.8.11 (OS1 to OS19, OS3d, NP11 to NP22); choices: `docs/decisions.md` One-screen plan and One-screen plan, Preview 3. The engine is unchanged; the page now writes the routine's form entries in "auto" mode and adds `healthPerPaycheck` per person to the export (fields only added, `docs/export-format.md`).

| Check | Result | Source |
|---|---|---|
| Height (OS17) | `tests/ui.test.js` in headless Chrome, the audit household with blank other-state answers: the step from its heading to "Details" 892 px at 1280 wide and 1,903 px at 390 wide (limits 940 and 2,000); the big answer 363 px and 845 px below the heading (limits 380 and 885). Before the band headings (One-screen plan 25): 882 px and 1,866 px, the answer 353 px and 829 px. With the answers given: 854 px and 1,824 px. Before this change (20.8.10, after the press): 2,733 px and 4,733 px, the answer 779 px and 1,066 px down | `tests/ui.test.js` |
| Nothing optional in view (NP11), the routine by itself (NP12), call count and delay (NP13), Advanced edits (NP14), payroll rows (NP15), maximums (NP16), unsaved folds (NP17), old saved data (NP18), no sideways scroll at 360 (NP19), the waiting line (NP20), the fixed percent with nothing typed (NP21) | each a fake-DOM or Chrome test | `tests/ui.test.js` |
| Dependent care FSA box (OS3d, NP22) | fake DOM: shown when this year's FSA person does not work and the other does (hidden before), untouched sent as this year's entry, a typed amount on the working person, typing the default back returns to the copy, `priorPreTax` unchanged, separate, single and head of household; the next-year input of all 26 export fixture years byte-identical to before (sha-256 recorded in `tests/ui-fixtures/next-input-before-dcfsa-box.json`; none of them had the box hidden). Chrome: the row on screen at 1280, 768, 390 and 360 for joint, single, head of household and separate at a New York home | `tests/ui.test.js` NP22 |
| Band headings, long values (One-screen plan 25, 26) | Chrome: "You", "Spouse" and "Both of you" are level-3 headings with the payroll band, the deductions line a level-4 heading; with a $1,250,000 pay, $514.17 health plans per paycheck ($13,368.42 a year), "+123.2%" and an over-the-max line, no text or box leaves its column or meets the other column at 1280, 1100, 1024, 900, 768, 390 and 360, light and dark (before the fix the yearly note ran into the other column at 1280, 1100 and 1024) | `tests/ui.test.js` |
| Real page | the audit household read without pressing anything; pay, a health plan per paycheck and donations edited; a fixed percent read to two decimals; saved data from before the change in each old mode reloaded to the same input | `tests/e2e.test.js` |
| Export fixtures | every fixture loads and gives the same results; the plan expectations of 4 fixtures (`next-year`, `ny-flat`, `plan-amounts`, `plan-next-year`) changed only as OS8 (the routine fills the boxes in "auto" mode) and OS13 (no typed percent is sent) require | `tests/ui.test.js` fixtures test |

Run state on 2026-12-18: `node tests/vectors.test.js` 13,912 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` passes with its expected failures; `node tests/ui.test.js` 305 passed, 0 failed; `node tests/e2e.test.js` 184 passed, 0 failed (after One-screen plan 23, no "(provisional)" on the list heading in "Advanced"). After One-screen plan 24 to 26: `node tests/vectors.test.js` 13,912 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` 9,237 passed, 0 failed, 6 expected failures; `node tests/ui.test.js` 312 passed, 0 failed; `node tests/e2e.test.js` 184 passed, 0 failed (one earlier run failed the export round trip once, the known download timing failure, and passed on the rerun).

## "Advanced" removed, the rest of <Y + 1>, the payroll contributions line (page only)

State in the repo on 2026-12-18. Rules: `docs/spec.md` 20.8.12 (AR1 to AR8, RY1 to RY13, PL1 to PL3, PN1, PN2, NP23 to NP34) and section 13 PC1 to PC4; choices: `docs/decisions.md` One-screen plan 27 to 36. The engine and the reference are unchanged; `tests/reference/test_ref.py` gains PC1 and PC2, `tests/diff/` gains PC3 and PC4 (`node tests/diff/run.js`: 322,748 of 322,748 households agree, every invariant holds).

| Check | Result | Source |
|---|---|---|
| Stored payroll rates (PC1, PC2) | Form NJ-2450 line 3 columns A, B, C for 2025 and 2026 and the New York paid family leave and disability maximums for 2025 to 2027 recomputed from the stored rates in exact integer cents: all 12 match in both builds (the reference adds 13 checks, 9,237 to 9,250 passed) | `tests/vectors.test.js`, `tests/reference/test_ref.py` |
| Payroll caps and work state (PC3, PC4), both builds | each build with its own stored figures; the whole run, 322,748 households, 0 failures on either side: cap on every key of every return 322,748; at the cap with gross salary at or above the base, New York disability 188,755, paid family leave 117,298, New Jersey unemployment 101,429, disability 61,313, family leave 61,313; work state "NJ" 146,457, "NY" 199,843, "none" 94,660 | `tests/diff/report.md` section "Payroll contribution invariants" |
| Kept entries (NP24) | every export fixture imports and exports to the bytes the page wrote before the change (`tests/ui-fixtures/export-bytes-before-advanced-removed.json`) | `tests/ui.test.js` |
| Worked cases RY-A to RY-D (NP31) | every listed value, line, label, table cell and note through the page; RY-A also typed into the real page | `tests/ui.test.js`, `tests/e2e.test.js` |
| Blank area (NP29), catch-up input (NP30), refusals (NP32), saved and exported (NP33), payroll line and notes (NP34), import line (NP25), not counted (NP26), notes (NP27), removed means gone (NP23) | all pass | `tests/ui.test.js` |
| Layout and height (NP28) | Chrome, light and dark, 1280, 1024, 768, 390 and 360: nothing leaves the step or overlaps with "Details" and the area open and filled. Step with "Details" closed unchanged (892 px at 1280, 1,899 at 390); open and filled 1,432 and 2,813 (limits 1,505 and 2,955) | `tests/ui.test.js` |
| Export round trip in the browser | was flaky: Chrome creates the download empty under its final name before renaming the partial file over it, and the test read it at once. The test now waits for bytes and no partial file: 20 of 20 consecutive passes | `tests/e2e.test.js` |
| Expectation changes | X' and the plan of `format-1-new-forms`, `format-1-ny-flat` and `format-1-plan-next-year` now carry the routine's entries (AR2); `format-1-w4-all-boxes` and `format-1-w4-couple-shortfall` send no share (AR3); the pay-directly cell carries its date (A3) | `tests/export-fixtures/`, `tests/ui-fixtures/` |

### Removed with the old Advanced area (owner ruling 2026-12-18)

31 tests, each testing only a removed feature (the forms choice and its modes, "Your forms", "Show every box", "Notes on this plan", the attention line, "Compare with <Y>"); any assertion that still held was moved into a surviving or new test.

- `tests/ui.test.js`: plan for next year: a couple in "current" mode on the simple route: the big answer, the table, what to change in the payroll, and S15, S17 and S21 under "Advanced" (OS4, OS5, OS12)
- `tests/ui.test.js`: plan for next year: a couple in "current" mode on the exact route after a raise writes whole values in the payroll list, with S19 and S20 under "Advanced"
- `tests/ui.test.js`: plan for next year: over-withheld lines, the Step 3 note while 2027 is provisional, and nothing to change, in "current" mode (OS4, OS5)
- `tests/ui.test.js`: plan for next year: copied forms saved per year, exported under nextYear, imported back to the same input and the same bytes (OS8 "current")
- `tests/ui.test.js`: new forms OS8 and OS12: the forms choice under "Advanced" replaces the button and Clear; "Your forms" is inside it; tags sit beside each box name (K3)
- `tests/ui.test.js`: new forms R5 and OS7: every value form in full words under "Show every box" and in the payroll words; cents only when the box has them; NJ-W4 boxes 1 to 5
- `tests/ui.test.js`: new forms NP14: an edit under "Advanced" sets "new", keeps every box and drops only that tag; "Copy my current forms" empties exactly the filled boxes and sets "current"
- `tests/ui.test.js`: new forms B9 and NP14: from "Copy my current forms" with entries, "Worked out by the page" asks first; Keep mine changes nothing; Replace sets "auto"; from "new" no question
- `tests/ui.test.js`: simpler result S31 and OS7: "Show every box" under "Advanced" holds every entry; the payroll list holds every field of each form, at 0 too, with the same values
- `tests/ui.test.js`: simpler result S32 and OS12: every note is in "Advanced" under "Notes on this plan", written only while it is open; what to fill in stays in view
- `tests/ui.test.js`: new forms 15: one fixed amount per paycheck in "Advanced" for a state or local tax with one person on its form line
- `tests/ui.test.js`: new forms 21.8 and OS8: "auto" saves and exports no form box and no mode; "new" is exported as you.nextYear.formsMode; "current" only with every box empty
- `tests/ui.test.js`: new forms OS8: old files and old saved data load as "current" when they hold copied forms, else "auto", and give what they gave before
- `tests/ui.test.js`: fixtures: format-1-new-forms.json imports in "new" mode with the routine's entries and exports to the same bytes
- `tests/ui.test.js`: new forms 16 and 17: the routine replaces a typed Step 3 and a typed percentage; "Copy my current forms" empties both; export then import keeps the amount
- `tests/ui.test.js`: compare with this year CY2 to CY4 with OS12 (c): closed, inside "Advanced" after "Show every box" and before the notes; only while "Details" and "Advanced" are open; the opening lines and every assumption
- `tests/ui.test.js`: compare with this year NP10: the section and its tables, opened, fit at 360 and 1280 px without sideways scrolling; amounts do not wrap
- `tests/ui.test.js`: compare with this year NP7: nothing sent or saved changes; the fold's state is kept while the page is open, never saved; rows only recompute on their inputs (the pay box, OS13)
- `tests/ui.test.js`: compare with this year NP8: only with paycheck tables and the big answer; each tax gets its block or exactly one plain line
- `tests/ui.test.js`: compare with this year NP9: every amount is the section 19 functions times the paychecks, every searched entry is the rule's
- `tests/ui.test.js`: compare with this year case 31: two New York jobs, "checked on both" matches; New York State on two readings; the routine's entries in the 2027 column
- `tests/ui.test.js`: compare with this year case 32: one job with an extra amount; "current" mode (copied forms); New York State reading (b) on two bases
- `tests/ui.test.js`: compare with this year case 33: a fixed percent on two bases first, and the tables only past the worksheet; the plan's percent with two decimals (OS13)
- `tests/ui.test.js`: compare with this year case 34: a New Jersey rate letter; federal has no amount
- `tests/ui.test.js`: compare with this year case 35: no setup comes close; the closest is named
- `tests/ui.test.js`: NP14 (OS8): modes load, save and export as written; an edit under "Advanced" sets "new"; the two choices
- `tests/ui.test.js`: NP20 (OS11): a check message on a box under "Advanced" shows one line with "Show", which opens the folds
- `tests/ui.test.js`: fixed percent 22.8 P13: the sentence names the percent's decimals for a refund left by the percent; the old words stay with the option off; a note under "Advanced" (OS4)
- `tests/e2e.test.js`: 2026 New Jersey couple, pay unchanged, current forms: one payroll row per field, what is there now + $X
- `tests/e2e.test.js`: 2026 New Jersey couple after a raise typed in the tight pay box (+6.7%), forms copied: write $X
- `tests/e2e.test.js`: compare with this year case 34: typed into the page, the section opens under the result and shows the New Jersey row the section 19 functions give

Run state on 2026-12-18: `node tests/vectors.test.js` 13,924 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` passes with its expected failures; `node tests/ui.test.js` 299 passed, 0 failed; `node tests/e2e.test.js` 182 passed, 0 failed.

## Per person on a joint return (page only)

State in the repo on 2026-12-21. Rules: `docs/spec.md` 20.8.13 (PP1 to PP4, NP35 to NP37); choices: `docs/decisions.md` Per person 1 to 3. The engine and the reference are unchanged.

| Check | Result | Source |
|---|---|---|
| Values (NP35) | three joint households (two earners at a New Jersey home with a New York and a New Jersey job and pre-tax amounts; both above $200,000, with the extra Medicare line; a fixed-percent person): pay, taken out before tax, Social Security and Medicare, and disability and family leave equal each person's keys of the next-year call; each income tax line's cents, worked in the test from the section 19 functions (or the engine's `takenOutAfter`), round to the answer table's cell, and the two shown dollars add up to it, each within a dollar of its cents. RY-B with the area applied: the same against the applied table. Typed into the real page in Chrome against a direct engine call, with no sideways scroll at 1280 and 390 | `tests/ui.test.js`, `tests/e2e.test.js` |
| Where (NP36) | single, head of household and married filing separately show PL1's line as before and no table; joint with one earner shows the table with no all-zero line | `tests/ui.test.js` |
| Layout (NP37, NP28) | Chrome, light and dark, 1280, 390 and 360 with $1,250,000 pay: every cell inside the step, amounts on one line, "Details" starts closed. Step with "Details" closed unchanged (896 px at 1280, 1,903 at 390). NP28 open and filled: 1,596 and 3,042 px (limits 1,676 and 3,194; 1,432 and 2,813 before the table) | `tests/ui.test.js` |
| Expectation changes | NP17 reads the block's own table only; NP34 reads the per-person row for the two joint cases (C1, C3), whose two amounts add up to the same sum | `tests/ui.test.js` |

Run state on 2026-12-21: `node tests/vectors.test.js` 13,924 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` 9,250 passed, 0 failed, 6 expected failures; `node tests/ui.test.js` 304 passed, 0 failed (299 before); `node tests/e2e.test.js` 183 passed, 0 failed (182 before).

## Comparison exit rules and the New Jersey no-tax threshold check

Since 2026-12-14 `node tests/diff/run.js` fails (exit 1) on any mismatching household, any crash, NaN, non-integer amount or missing key, and any invariant failure on either side (report section "Invariant gate"). Before, it failed only when the run itself crashed, so a disagreement or a broken invariant passed and showed only in the report (`docs/decisions.md` 2026-12-14).

Making invariant failures count exposed one wrong check. The New Jersey no-tax threshold invariant used 20,000 for every filing status, added the two separate returns together and also ran at New York homes, where the New Jersey return is the NJ-1040NR with other line definitions. Before the correction 6,149 of 73,188 households failed it on both sides, every one outside the rule it checks: the check was wrong, not the builds, since both builds follow the threshold for the filing status on each New Jersey resident return. After the correction (New Jersey homes only, each return on its own, 20,000 joint and head of household, 10,000 single and separate): 20,942 of 20,942 hold on both sides, 19,192 of them from the earlier sets (`tests/diff/report.md`, NJ no-tax threshold section).

## What no outside tool can check

These rest only on the two independent implementations, the research quotes and the blind returns:

- What an employer takes out of each paycheck (spec section 19) and so the plan for next year's exact route. No tool runs Pub 15-T, NYS-50-T or NJ-WT on a person's forms. Behind it: the official tables in `research/35`, spec 20.11 by hand, and the two builds.
- The New York nonresident allocation (IT-203 income percentage) and the New York source wages it uses, for every filing status. No tool models a New York nonresident return.
- The married filing separately split: which income and deductions belong to whom (shares, claimants, childcare return), the both-itemize-or-neither pair rules, and the New York household credit on combined income. Tools check each separate return only on inputs already split.
- The New Jersey credit for tax paid to New York (Schedule NJ-COJ). OpenTaxSolver checks it for 2025 only; nothing checks it for 2026, for any status.
- The New Jersey nonresident return NJ-1040NR (New York home with a New Jersey job). No tool has it. Behind it: `research/23` household (b) by hand, the booklet examples in `research/20`, and the two builds.
- New York's resident credit IT-112-R and IT-201 line 41. No tool has it. Behind it: `research/23` household (b) (resident credit 3,963) and the two builds.
- The Yonkers earnings tax (Form Y-203) for a New Jersey resident, and its cap at the tax a Yonkers resident would pay. PolicyEngine-US gives 0 for a New Jersey household and has no cap; it checks Y-203 line 6 only above 30,000 of Yonkers wages, run as a New York resident. Behind it: `research/23` household (d), `research/28` (including Yonkers pay of 28,000, where the exclusion applies and the cap is computed but does not bind), the exclusion table edges in `check_tables.js`, and the two builds. No case where the cap binds has been worked by hand.
- Schedule NJ-COJ with Yonkers tax (one or two schedules). OpenTaxSolver takes box 9a as an input and has one schedule; PolicyEngine-US has no NJ-COJ. Behind it: `research/23` household (d) (one schedule), `research/28` (two schedules, 0 difference on every line), and the two builds.
- The Yonkers resident surcharge on a return with an NJ-1040NR (line 46 after the resident credit). Behind it: the IT-201 line 46 check of `research/23` household (b), and the two builds.
- State payroll contributions: NY disability and paid family leave, NJ UI, WF, TDI and FLI.
- New York 2026. New York has published no 2026 IT-203, IT-203-I, IT-196, IT-216 or tax tables (HTTP 404 on 2026-12-09 and 2026-12-10, `docs/sources.md`). Four joint values formerly unconfirmed are now confirmed (`tests/audit/parameter-audit-2026-12-10.md`): the first worksheet (5.40%, taxable income 161,550 or less) and the standard deduction 16,050 by the published 2026 IT-2105-I (estimated tax instructions), and the IT-196 line 46 and 47 bands and the household credit table by statute. Four remain unconfirmed: the tax table limit and method (65,000), the IT-196 overall limitation (408,850, 3%, 80%), the donation floor option, and the provisional flag. For single, separate and head of household the 2026 tax table method and the IT-196 line 40 thresholds (2025 values reused) are also unconfirmed. The engine flags 2026 New York (`provisional` adds a "Provisional" warning); the page hides that warning (`WARNING_REWRITES`).
- 2026 federal amounts that come only from IRS draft forms (separate SALT worksheet, Form 2441 non-joint table, itemized limitation starts, separate AMT amounts, Form 8959 and 8960 thresholds) until the final forms are published.
- The HSA legal-limit clamp and family split: no outside-tool household exceeds the limit.
- The withholding helper, every part of it (section above). Behind it: the official worksheets quoted in `research/29`, the review in `research/31`, the 13 hand-worked households of `research/32`, and the two builds.
- The extra Social Security credit (section above). Behind it: the IRS text quoted in `research/33`, the worked cases of spec 17.11 and the two builds.

## Documented disputes and expected failures

These are reported by the suites on every run and do not fail them. They exist because an official example or a research note is wrong, and the engine follows the governing rule instead.

| Case | Where | Engine | Printed value | Why the engine is kept |
|---|---|---|---|---|
| NJ GIT-3W Example 5, Schedule NJ-COJ line 8 (two states) and line 44 | `tests/vectors.test.js` (3 documented disputes), `tests/reference/test_ref.py` (3 XFAIL) | 1,224 / 921 / 2,145 | 1,223 / 920 / 2,143 | The example truncates; Examples 4, 9 and 10 round half up and the NJ-1040 instructions say round |
| Research 05 case F-170p-CAP, federal tax | `test_ref.py` XFAIL | 5,063 | 5,060 | The research used the rate formula; the IRS Tax Table row (required below $100,000) gives 5,063 |
| Research 09 IT-216 case B, lines 13 and 14 | `test_ref.py` XFAIL | 1.037, 622 | 1.025, 615 | The research read the wrong band; the IT-216-I table row 52,000 to 52,200 is 1.037 |

Rule choices where outside tools differ on purpose (from `tests/oracles/results.md` section 5):

| Choice | Effect |
|---|---|
| 2026 itemized deduction reduction uses the IRS worksheet rate (5.4%), not the statute's 2/37 | $2 to $29 of deduction in a few high-income households |
| Form 8960 line 9b: state income tax is prorated to investment income (option `niitStateTaxAllocation`) | NIIT $8 to $119 lower than tools that use 0 |
| Itemize only when itemized deductions exceed the standard deduction | Misses a rare AMT case where electing to itemize is cheaper |
| Total federal tax adds whole-dollar form lines | $1 differences against tools that add cents |
| New York 2026 donations are not reduced by the federal 0.5% floor (option `ny2026CharityUsesFederalFloor`, default false) | Unconfirmed until New York publishes 2026 forms (`docs/decisions.md` Open questions) |

## Confidence by year

This is a judgement, not a measurement: the chance that a household inside the covered scope gets every displayed total within a few dollars of a correctly prepared return.

| Year | Part | Confidence | What would lower it |
|---|---|---|---|
| 2025 | All parts | 97% | A rule misread the same way by both implementations (both build from the same research); a case outside the generated sets |
| 2026 | Federal and New Jersey | 93% | Federal values from IRS draft forms (Form 6251, Schedule A, Form 2441, Form 8960, 1040 instructions) changing when final; NJ-COJ unchecked by any tool for 2026 |
| 2026 | New York | 80% | New York's 2026 forms, tables or credit worksheets differing from the 2025 layout the engine assumes; the donation floor decision going the other way |
| 2025 and 2026 | New York homes: NJ-1040NR, IT-112-R, Yonkers earnings tax for New Jersey residents, NJ-COJ with Yonkers | lower than the rest of the year's figure | No outside tool checks them; they rest on hand-worked returns and the two builds. 2026 city and Yonkers values are provisional (`docs/spec.md` section 14.10) |
| 2025 and 2026 | Extra Social Security credit | as the federal balance it adjusts, when the entry is the true W-2 box 4 total | The amount comes from the person, not from the salary; the two check notes flag only a gap of more than $1.00 from the calculator's own figure. 2026 line text from a draft |
| 2027 | Plan for next year | lower than 2026; no number given | 25 of the 2027 figures are carried over from 2026 (`docs/spec.md` 18.10, listed on the page as provisional); no outside tool or official table checks 2027; the plan assumes next year looks like this year and that each paycheck takes out what the latest one did, while employers change their tables in January |
| 2025 and 2026 | Withholding helper | as the year's tax it starts from, for the arithmetic of the plan; the plan is only as good as the pay stub entries | It assumes each remaining paycheck withholds what the latest one did and does not simulate employer payroll; no outside tool checks it; 2026 penalty-free figures are provisional |

What would raise 2026 New York: the 2026 IT-203-I, IT-201-I, tax tables, IT-196-I, IT-216-I, IT-270 and Y-203-I. When they are published, rerun the source audit for New York and the outside-tool comparison, and set `PARAMS[2026].ny.provisional` to false if everything matches.

## Less common situations, label and box only (SS 13, page only)

State in the repo on 2026-12-21. Rules: `docs/spec.md` 17.10; choice: `docs/decisions.md` SS 13. The engine and the reference are unchanged.

| Check | Result | Source |
|---|---|---|
| Fold content | new test "per person only the heading, the label and the box, nothing else (SS 13)": the open fold's shown text is exactly the two headings, the two labels and the two boxes; single shows no heading and no spouse box | `tests/ui.test.js` |
| Layout | Chrome, light and dark: the two boxes on one line at 1280 (labels of different length), the spouse's box below at 390 | `tests/ui.test.js` "Less common situations open with a credit at 1280 and 390" |
| Old confirmations | a W3 or W4 note confirmed in the old wording (`format-1-extra-social-security.json`) still counts as confirmed and exports in the new wording; the two recorded "before" exports of that file now hold the new wording | `tests/ui.test.js` fixture tests, `tests/ui-fixtures/` |
| Removed with the text | no whole test removed. Assertions removed from "Less common situations: ... exact texts": the group heading, "Most people leave this blank.", the "Fill this in only if" hint, the hint under each box and its year's maximum, the five notes. The plain-words tests (`tests/ui.test.js` "no form names, form numbers or boxes in any input label or hint", `tests/e2e.test.js` "input labels and hints use everyday words") no longer let "Add box 4 of every W-2 form" and "Form 843" through in this fold; they now allow no form word there | `tests/ui.test.js`, `tests/e2e.test.js` |

Run state on 2026-12-21: `node tests/vectors.test.js` 13,924 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` passes with its 6 expected failures; `node tests/ui.test.js` 305 passed, 0 failed (304 before); `node tests/e2e.test.js` 183 passed, 0 failed (183 before).

## Take-home pay per paycheck (page only)

State in the repo on 2026-12-22. Rules: `docs/spec.md` 20.8.14 (TH1 to TH6, NP38 to NP40); choices: `docs/decisions.md` Take-home 1 to 4. The engine and the reference are unchanged.

| Check | Result | Source |
|---|---|---|
| Values (NP38) | joint two earners (New York job and New Jersey job, New Jersey home, pre-tax amounts), single at a New York home, a fixed-percent New York person, a person above the Social Security wage base, joint with a spouse who does not work, married filing separately (both returns) and RY-B with the "Advanced" area applied: every line, to the cent, equals the test's own recomputation by TH3 from X', `PARAMS[2027]` and the section 19 functions, and take-home equals pay less the lines shown. Typed into the real page in Chrome (the two-earner household of NP35) against the same recomputation | `tests/ui.test.js`, `tests/e2e.test.js` |
| Where and lines (NP39) | no column for a person who does not work; one table per return for separate; the later-paychecks line by its condition and words (you, both of you, a one-person return; none for a New Jersey worker below the Social Security base or a New York worker at $80,000); the after-tax line once; no table while New Jersey tax is "not counted yet" | `tests/ui.test.js` |
| Layout (NP40, NP28) | Chrome, light and dark, 1280, 390 and 360 with $1,250,000 pay: every cell inside the step, amounts on one line, "Details" starts closed. Step with "Details" closed unchanged (896 px at 1280, 1,903 at 390). NP28 open and filled: 1,817 and 3,366 px (limits 1,908 and 3,534; 1,596 and 3,042 before the table) | `tests/ui.test.js` |
| Not from a quoted per-paycheck rule | New Jersey unemployment, workforce, disability and family leave: the yearly amount spread evenly (Take-home 2); New York disability cap for semimonthly and monthly pay: 52 / 24 and 52 / 12 weeks a paycheck | `docs/spec.md` 20.8.14 TH3 (4) |

Run state on 2026-12-22: `node tests/vectors.test.js` 13,924 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` 9,250 passed, 0 failed, 6 expected failures; `node tests/ui.test.js` 310 passed, 0 failed (305 before); `node tests/e2e.test.js` 183 passed, 0 failed (183 before; the per-person test now also checks the take-home table).

## Federal scholarship credit and money to spend

State in the repo on 2026-12-28. Rules: `docs/spec.md` sections 24 and 25; choices: `docs/decisions.md` Scholarship credit and money to spend. Sources read: `research/11` section 1 (proposed § 1.25F-2) and 26 CFR 31.3402(m)-1(e)(1).

| Check | Result | Source |
|---|---|---|
| Engine and reference written apart | the reference was written from the spec by a worker that did not open the engine; both give the ten cases of 24.8 | `tests/vectors.test.js`, `tests/reference/test_ref.py` |
| Engine vs reference, sets `sgx-*` | 3,610 of 3,610 agree on every key and on the SG1 and SG2 warnings (all statuses and homes, 2025 to 2027, tax below the credit, gifts around the maximum and in odd cents). Every earlier scenario still agrees | `tests/diff/report.md` "Federal scholarship credit" |
| Page | the two boxes, the maximum, the note, federal tax and Step 4(c) falling by about the credit, Step 3 rising when no extra is left with nothing owed after it and the condition shown, saved and exported; a spouse who does not work; each filing status | `tests/ui.test.js` "scholarship credit" |
| Money to spend | both tables add up to take-home plus health FSA plus dependent care FSA less all donations; 401(k), premiums and HSA stay out; pre-tax amounts above the pay count only as far as the calculation kept them; the line under the table | `tests/ui.test.js` "money to spend" |
| Not checked | outside tools (`tests/oracles/`): none was run for this credit. The rules are proposed regulations, which taxpayers may rely on until final ones are published. The 2027 Form 8525 is not published | |

Run state on 2026-12-28: `node tests/vectors.test.js` 14,557 passed, 0 failed, 3 documented disputes; `python3 tests/reference/test_ref.py` 10,163 passed, 0 failed, 6 expected failures; `node tests/ui.test.js` 314 passed, 0 failed (310 before); `node tests/e2e.test.js` 183 passed, 0 failed.

## Details bar (page only)

State in the repo on 2026-12-28. Rules: `docs/spec.md` section 26; choices: `docs/decisions.md` Details bar. The engine and the reference are unchanged.

| Check | Result | Source |
|---|---|---|
| Amounts | nine households (every status, New Jersey, New York, New York City and Yonkers homes, a refund larger than the tax, pre-tax amounts above the pay, investments): the rows add up to the whole income and every inner table to its row | `tests/ui.test.js` DBT1; one couple typed into the real page, `tests/e2e.test.js` "per person on a joint return" |
| Whole dollars per paycheck | the exact cents still equal the recomputation of 20.8.14; the dollars shown add up and are within a dollar of the cents | `tests/ui.test.js` NP38, DBT2 |
| Notes | the removed notes never show; N2 to N4 by their conditions | `tests/ui.test.js` NP27, DBT3 |
| Use and layout | headless Chrome, light and dark, 1280, 390 and 360 with $1,250,000 pay: a piece opens its row and closes the others, the switch, nothing outside the step, amounts on one line | `tests/ui.test.js` NP37, NP40, DBT4 |
| Bar colors | adjacent pieces tell apart with color blindness and have 3:1 contrast, light and dark; each row also has its name and amount | palette check run by hand on 2026-12-28 |

Run state on 2026-12-28: `node tests/vectors.test.js` 14,557 passed, 0 failed, 3 documented disputes; `node tests/ui.test.js` 316 tests and `node tests/e2e.test.js` 183 tests, all passing (the last four after a change to the tests only, rerun by themselves).

## Three sections in place of "Details" (page only)

State in the repo on 2026-12-28. Rules: `docs/spec.md` section 26; choices: `docs/decisions.md` Three sections. No amount, input or saved field changed. New checks in `tests/ui.test.js`: no outer "Details"; the pay section stands beside the first one; the closed first section shows the money to spend; the three stay open while typing (NP28); heights by DB9. In `tests/e2e.test.js` the helper that opens every fold to fill boxes leaves the result sections alone, because an opened one is remembered.

"Your giving" (`docs/spec.md` section 27): `tests/ui.test.js` GVT1 checks every row and the share against a direct engine call with nothing in the 401(k), for joint, separate and single, with and without a 401(k).

Run state on 2026-12-28: `node tests/ui.test.js` 318 passed, 0 failed; `node tests/e2e.test.js` 183 passed, 0 failed. The engine and the reference are unchanged.

## Yearly total, icons, giving this year (page only)

State in the repo on 2026-12-28. Rules: `docs/spec.md` 26 DB10 and DB11, 27 GV5. The engine and the reference are unchanged.

| Check | Result | Source |
|---|---|---|
| Yearly take-home line | the pay less every line; with what is owed or comes back at filing it gives the household take-home; absent while a tax is not counted; the extra Medicare tax per person from each one's own wages, adding up to the return | `tests/ui.test.js` NP35, NP39 |
| Giving this year | the share for 2025 and 2026 against a direct engine call with nothing in the 401(k); no section without donations; the rest of the breakdown as recorded | `tests/ui.test.js` GVT1 and the fixture test |
| Icons and arrows | at the left and right edges at 1280, 390 and 360, light and dark | `tests/ui.test.js` NP37 |

Run state on 2026-12-28: `node tests/ui.test.js` 318 passed, 0 failed; `node tests/e2e.test.js` 183 passed, 0 failed (two spacing rules added after, with the layout tests rerun).

## Next year's investment income, children and childcare (page only)

State in the repo on 2026-12-28. Rules: `docs/spec.md` sections 28 and 29. The engine and the reference are unchanged.

| Check | Result | Source |
|---|---|---|
| Investment income | untouched, the next-year input as before; each amount's tax equals a direct engine call; the qualified part held to the dividends; joint, separate and single | `tests/ui.test.js` IVT1 |
| Family changes and childcare | which buttons show, by home, childcare and income, against the engine's tax both ways with the $100 floor; every change together, joint and separate, against a direct engine call; a child turning 17 costs $1,800 of federal credit; nothing worked out while typing | `tests/ui.test.js` KDT1, NP13 |
| Old files | every export fixture gives the same bytes, inputs and results | `tests/ui.test.js` fixture tests |

Run state on 2026-12-28: `node tests/ui.test.js` 320 passed, 0 failed; `node tests/e2e.test.js` 183 passed, 0 failed.

## The two pay views stay in place (page only)

State in the repo on 2026-12-29. Rules: `docs/spec.md` 26 DB12. The engine and the reference are unchanged.

| Check | Result | Source |
|---|---|---|
| Switching moves nothing | every shared line, the columns, the text style, the switch and the section below at the same place in both views, at 1280, 390 and 360, light and dark, with the extra Medicare tax in the year | `tests/ui.test.js` NP37 |
| Each paycheck, per tax | every tax line in cents against a recomputation from the section 19 functions; the lines still add up to the take-home | `tests/ui.test.js` NP38, `tests/e2e.test.js` |

Run state on 2026-12-29: `node tests/ui.test.js` 320 passed, 0 failed; `node tests/e2e.test.js` 183 passed, 0 failed.
