# Roadmap: wider coverage

**Status.** Filing statuses for New Jersey residents (phase 1) are done in `docs/spec.md`, the engine and the Python reference; the page part is in progress. Everything else on this page is planned, not built. The calculator today covers only what `docs/spec.md` describes.

## Target coverage

| Choice | Today | Planned |
|---|---|---|
| Where the household lives | New Jersey | New Jersey, New York State (outside the two cities), New York City, Yonkers |
| Where each person works | New York, New Jersey, not working | Same, plus Yonkers as a work location |
| Filing status | Single, married filing jointly, married filing separately, head of household | Same |
| Tax years | 2025, 2026 | Same |

## New rules needed

Each gets research with quoted official sources before any rule text or code (see `CLAUDE.md` hard rules).

| Area | Rules | State |
|---|---|---|
| Federal, by filing status | Brackets, standard deduction, capital gain rate thresholds, child credit phase-outs, AMT; Additional Medicare and NIIT thresholds; SALT cap (half when filing separately); earned income credit and care credit (unavailable when filing separately while living together); dependent care FSA limit (half when filing separately); HSA rules for single filers | done |
| New Jersey, by filing status | Rate tables, exemptions, the no-tax threshold ($10,000 for single and separate filers), property tax benefit split | done |
| Married filing separately | Two full returns per household; whose income and deductions are whose (investments, property tax, mortgage, donations, children); the rule that both itemize or neither | done |
| New York resident return (new) | Rate tables and high-income recapture worksheets by status, standard and itemized deductions, household credit, child credit, earned income credit, care credit as a resident | next (phase 2 draft) |
| New York City resident tax (new) | City rates, city household credit, school tax credit, city earned income credit | next (phase 2 draft) |
| Yonkers (new) | Resident surcharge on state tax; earnings tax on nonresidents who work in Yonkers | next (phase 2 draft) |
| New Jersey nonresident return (new) | For a New York resident working in New Jersey | next (phase 2 draft) |
| New York credit for tax paid to New Jersey (new) | The mirror of the New Jersey credit for tax paid to New York | next (phase 2 draft) |

## Next phase: where the household lives (draft)

| File | What |
|---|---|
| `docs/spec-new-york-residents-draft.md` | Draft delta to `docs/spec.md`: a home location (New Jersey, New York State, New York City, Yonkers) and a Yonkers work location |
| `docs/spec-new-york-residents-questions.md` | Open items behind the draft; owner decisions 1 to 4 answered 2026-12-10 |
| `docs/research/23-worked-returns-new-york-residents.md` | Four hand-worked 2025 returns used as test anchors |

The draft merges New York residents, New York City and Yonkers into one phase (phases 2 and 3 below).

## Known gap in today's scope: Yonkers earnings tax

The Yonkers nonresident earnings tax applies to anyone who works in Yonkers, New Jersey residents included. Today's calculator has no Yonkers work location, so a New Jersey resident working in Yonkers gets no Yonkers tax. It was kept out of the filing status phase (`docs/decisions.md` 2026-12-10 entry 1) and is in the next-phase draft. Research file 03 section 7 covers New York City and Yonkers for nonresidents; files 16 (section 7) and 19 (section B2) cover the Yonkers earnings tax in full.

## Code structure change

The engine builds one return (joint, single, head of household) or two (separate), each with a federal, New York nonresident and New Jersey resident part, and reads every status amount from `PARAMS[year].{fed,ny,nj}.byStatus` (`docs/architecture.md`). For the next phase it becomes parts chosen by the inputs:

- federal (by filing status)
- a resident return for the home state
- a nonresident return per work state
- a credit for tax paid to the other state
- city taxes
- payroll by work state

Both independent implementations (engine and Python reference) get the same restructure. Every existing generated household must give identical results afterwards; that is the safety net.

## Research done

All research is quoted official text with URLs, fetched 2026-12-10.

| Piece | Research file | Used |
|---|---|---|
| Federal by filing status | `docs/research/14-federal-filing-statuses.md` | in `docs/spec.md` |
| New Jersey resident by filing status | `docs/research/15-new-jersey-filing-statuses.md` | in `docs/spec.md` |
| New York nonresident by filing status | `docs/research/16-new-york-nonresident-filing-statuses.md` | in `docs/spec.md` |
| Married filing separately: whose income and deductions are whose | `docs/research/17-married-filing-separately-allocation.md` | in `docs/spec.md` |
| Hand-worked returns, single, head of household, separate | `docs/research/22-worked-returns-filing-statuses.md` | test anchors |
| New York State resident return, New York credit for tax paid to New Jersey | `docs/research/18-new-york-resident.md` | next-phase draft |
| New York City resident tax, Yonkers surcharge and earnings tax | `docs/research/19-new-york-city-and-yonkers.md` | next-phase draft |
| New Jersey nonresident return | `docs/research/20-new-jersey-nonresident.md` | next-phase draft |
| Which outside tools can check each piece | `docs/research/21-outside-checkers-for-wider-coverage.md` | both |
| Hand-worked returns, New York, New York City and Yonkers homes | `docs/research/23-worked-returns-new-york-residents.md` | next-phase test anchors |

## Checking

- Outside tools (research file 21): PolicyEngine-US 2.201.4 checks federal, New Jersey resident and New York resident tax by every status, New York City tax and credits, and partly Yonkers and state payroll, for 2025 and 2026. OpenTaxSolver checks 2025 only. Tax-Calculator checks federal only. The oracle venv's PolicyEngine-US 2.188.0 needs an upgrade for the city, Yonkers and payroll parts.
- New York has no 2026 forms yet, so 2026 New York resident results start at the same lower confidence as today's 2026 New York results (`docs/verification.md`).

No outside tool checks these pieces; they rely on the two implementations plus blind hand-prepared returns (research file 21, section 5):

1. New York nonresident return for single, head of household and married filing separately (built; `docs/verification.md`).
2. New Jersey nonresident return, every status, both years (only the official 2026 tax table rows and the income percentage rule can be checked mechanically).
3. New York credit for tax paid to New Jersey, every status, both years.
4. New Jersey credit for tax paid to New York in 2026, every status.
5. Yonkers earnings tax for New Jersey residents, and for anyone with Yonkers wages of $30,000 or less or a days-based split.
6. Yonkers resident surcharge when refundable credits exceed the state tax; every surcharge result rests on one tool.
7. State payroll for people who work in the other state.
8. Married filing separately splitting rules (built; `docs/verification.md`).
9. Everything New York for 2026 beyond PolicyEngine's parameter files.

## Phases

Each phase ships on its own and follows the same routine: research with quoted sources, rules text, two independent implementations, comparison on generated households, outside tools, blind returns, then the page.

| Phase | What | Size | State |
|---|---|---|---|
| 0 | Repository, hosting, agent docs, export and import. No calculation change | Small to medium | done |
| 1 | Filing statuses for New Jersey residents: single, head of household, then married filing separately with a "joint or separate, which is cheaper" comparison | Large (separate filing is most of it) | rules, engine and reference done; page in progress; outside-tool run against the engine pending |
| 2 | New York State residents working in New York or New Jersey | Large | next: draft rules |
| 3 | New York City and Yonkers, including the Yonkers earnings tax for commuters | Medium | next: in the same draft as phase 2 |

## Page changes

- A first question: "Where do you live?" and "How do you file?". Single hides the spouse.
- "Where the tax goes" and the full breakdown show only the taxes that apply.
- Married filing separately shows two columns and the joint comparison (`docs/spec.md` section 11).
- Saved browser data moves to a new storage version with a one-time upgrade of existing entries.
- The export format is designed to carry filing status and home state from its first version, defaulting to today's values, so old export files stay valid (`docs/export-format.md`).

## Out of scope

- Spouses living in different states, moving during the year, part-year residents.
- States other than New York and New Jersey.
- Self-employment, rental income, stock compensation.
