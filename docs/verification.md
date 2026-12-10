# Verification

How the numbers are checked, what the checks found, and what no check can reach. Tax years 2025 and 2026.

## Methods

| Method | Where | What it checks |
|---|---|---|
| Two independent implementations | `src/engine.js` (JavaScript) and `tests/reference/ref.py` (Python, Decimal arithmetic), built by different workers from `docs/spec.md` and the research, without reading each other | Every output key agrees on seeded generated households (`tests/diff/`) |
| Research test cases | `tests/vectors.test.js`, `tests/reference/test_ref.py` | Each implementation reproduces the worked examples and official rows quoted in `docs/research/` |
| Exhaustive official tables | `tests/vectors.test.js`, `tests/oracles/check_tables.js`, data in `tests/oracle-data/` | Every dollar of the IRS Tax Table, NJ Tax Table, NY Tax Table, EIC Table and IT-216 tables against the engine's functions |
| Source audit | `tests/audit/parameter-audit.md`, `tests/audit/parameter-audit-recheck.md`, `tests/audit/parameter-audit-2026-12-10.md` | Every PARAMS value compared with an official document fetched again for the audit; research quotes were not trusted. The 2026-12-10 audit compared every 2026 joint value with research files 14 to 20 |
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

## What no outside tool can check

These rest only on the two independent implementations, the research quotes and the blind returns:

- The New York nonresident allocation (IT-203 income percentage) and the New York source wages it uses, for every filing status. No tool models a New York nonresident return.
- The married filing separately split: which income and deductions belong to whom (shares, claimants, childcare return), the both-itemize-or-neither pair rules, and the New York household credit on combined income. Tools check each separate return only on inputs already split.
- The New Jersey credit for tax paid to New York (Schedule NJ-COJ). OpenTaxSolver checks it for 2025 only; nothing checks it for 2026, for any status.
- State payroll contributions: NY disability and paid family leave, NJ UI, WF, TDI and FLI.
- New York 2026. New York has published no 2026 IT-203, IT-203-I, IT-196, IT-216 or tax tables (HTTP 404 on 2026-12-09 and 2026-12-10, `docs/sources.md`). Four joint values formerly unconfirmed are now confirmed (`tests/audit/parameter-audit-2026-12-10.md`): the first worksheet (5.40%, taxable income 161,550 or less) and the standard deduction 16,050 by the published 2026 IT-2105-I (estimated tax instructions), and the IT-196 line 46 and 47 bands and the household credit table by statute. Four remain unconfirmed: the tax table limit and method (65,000), the IT-196 overall limitation (408,850, 3%, 80%), the donation floor option, and the provisional flag. For single, separate and head of household the 2026 tax table method and the IT-196 line 40 thresholds (2025 values reused) are also unconfirmed. The engine flags 2026 New York (`provisional` adds a "Provisional" warning); the page hides that warning (`WARNING_REWRITES`).
- 2026 federal amounts that come only from IRS draft forms (separate SALT worksheet, Form 2441 non-joint table, itemized limitation starts, separate AMT amounts, Form 8959 and 8960 thresholds) until the final forms are published.
- The HSA legal-limit clamp and family split: no outside-tool household exceeds the limit.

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

What would raise 2026 New York: the 2026 IT-203-I, tax tables, IT-196-I and IT-216-I. When they are published, rerun the source audit for New York and the outside-tool comparison, and set `PARAMS[2026].ny.provisional` to false if everything matches.
