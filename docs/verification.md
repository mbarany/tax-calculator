# Verification

How the numbers are checked, what the checks found, and what no check can reach. Tax years 2025 and 2026.

## Methods

| Method | Where | What it checks |
|---|---|---|
| Two independent implementations | `src/engine.js` (JavaScript) and `tests/reference/ref.py` (Python, Decimal arithmetic), built by different workers from `docs/spec.md` and the research, without reading each other | Every output key agrees on seeded generated households (`tests/diff/`) |
| Research test cases | `tests/vectors.test.js`, `tests/reference/test_ref.py` | Each implementation reproduces the worked examples and official rows quoted in `docs/research/` |
| Exhaustive official tables | `tests/vectors.test.js`, `tests/oracles/check_tables.js`, data in `tests/oracle-data/` | Every dollar of the IRS Tax Table, NJ Tax Table, NY Tax Table, EIC Table and IT-216 tables against the engine's functions |
| Source audit | `tests/audit/parameter-audit.md`, `tests/audit/parameter-audit-recheck.md` | Every PARAMS value compared with an official document fetched again for the audit; research quotes were not trusted |
| Outside calculators | `tests/oracles/` (`results.md`) | Same households run through OpenTaxSolver (via the `tenforty` package; 2025 only), PolicyEngine-US, and PSL Tax-Calculator (federal only); every difference classified |
| Blind hand-prepared returns | `tests/audit/blind-returns.md` | Four households per year prepared line by line from the official forms before reading the engine, then compared |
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
| Blind returns, 4 households, 228 lines | 221 exact; 7 left: three $1 rounding, four SALT lines with no tax effect | 201 exact; 27 left, mostly from the New York 0.5% donation floor, which the calculator no longer applies by default (see Disputes) | `tests/audit/blind-returns.md` Result |

Every outside-tool difference is explained in `tests/oracles/results.md` sections 3 to 5: a known tool limitation or bug, a documented rule choice, or a consequence of one of those. The one "possible engine error" class in that run, New Jersey tax below the $20,000 gross income threshold, was fixed afterwards (`docs/decisions.md`, New Jersey $20,000 no-tax threshold; `docs/research/13-nj-low-income-threshold.md`). The outside-tool run has not been repeated since that fix.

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

## What no outside tool can check

These rest only on the two independent implementations, the research quotes and the blind returns:

- The New York nonresident allocation (IT-203 income percentage) and the New York source wages it uses. No tool models a New York nonresident return.
- The New Jersey credit for tax paid to New York (Schedule NJ-COJ). OpenTaxSolver checks it for 2025 only; nothing checks it for 2026.
- State payroll contributions: NY disability and paid family leave, NJ UI, WF, TDI and FLI.
- New York 2026. New York has published no 2026 IT-203, IT-203-I, IT-196, IT-216 or tax tables (HTTP 404 on 2026-12-09, `docs/sources.md`). 2026 New York values come from enacted law and withholding tables mapped onto the 2025 forms. The engine flags them (`PARAMS[2026].ny.provisional` adds a "Provisional" warning); the page hides that warning (`WARNING_REWRITES`).
- The HSA legal-limit clamp and family split: no outside-tool household exceeds the limit.

## Confidence by year

This is a judgement, not a measurement: the chance that a household inside the covered scope gets every displayed total within a few dollars of a correctly prepared return.

| Year | Part | Confidence | What would lower it |
|---|---|---|---|
| 2025 | All parts | 97% | A rule misread the same way by both implementations (both build from the same research); a case outside the generated sets |
| 2026 | Federal and New Jersey | 93% | Federal values from IRS draft forms (Form 6251, Schedule A, Form 2441, Form 8960, 1040 instructions) changing when final; NJ-COJ unchecked by any tool for 2026 |
| 2026 | New York | 80% | New York's 2026 forms, tables or credit worksheets differing from the 2025 layout the engine assumes; the donation floor decision going the other way |

What would raise 2026 New York: the 2026 IT-203-I, tax tables, IT-196-I and IT-216-I. When they are published, rerun the source audit for New York and the outside-tool comparison, and set `PARAMS[2026].ny.provisional` to false if everything matches.
