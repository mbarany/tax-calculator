# Roadmap: wider coverage

**Status: planned, not built.** Nothing on this page exists in the code. The calculator today covers only what `docs/spec.md` describes.

## Target coverage

| Choice | Today | Planned |
|---|---|---|
| Where the household lives | New Jersey | New Jersey, New York State (outside the two cities), New York City, Yonkers |
| Where each person works | New York, New Jersey, not working | Same, plus Yonkers as a work location |
| Filing status | Married filing jointly | Single, married filing jointly, married filing separately, head of household |
| Tax years | 2025, 2026 | Same |

## New rules needed

Each gets research with quoted official sources before any rule text or code (see `CLAUDE.md` hard rules).

| Area | Rules |
|---|---|
| Federal, by filing status | Brackets, standard deduction, capital gain rate thresholds, child credit phase-outs, AMT; Additional Medicare and NIIT thresholds; SALT cap (half when filing separately); earned income credit and care credit (mostly unavailable when filing separately); dependent care FSA limit (half when filing separately); HSA rules for single filers |
| New Jersey, by filing status | Rate tables, exemptions, the no-tax threshold ($10,000 for single and separate filers), property tax benefit split |
| New York resident return (new) | Rate tables and high-income recapture worksheets by status, standard and itemized deductions, household credit, child credit, earned income credit, care credit as a resident |
| New York City resident tax (new) | City rates, city household credit, school tax credit, city earned income credit |
| Yonkers (new) | Resident surcharge on state tax; earnings tax on nonresidents who work in Yonkers |
| New Jersey nonresident return (new) | For a New York resident working in New Jersey |
| New York credit for tax paid to New Jersey (new) | The mirror of today's New Jersey credit for tax paid to New York |
| Married filing separately | Two full returns per household; a way to say whose income and deductions are whose (investments, property tax, mortgage, donations, children); the rule that both itemize or neither |

## Known gap in today's scope: Yonkers earnings tax

The Yonkers nonresident earnings tax applies to anyone who works in Yonkers, New Jersey residents included. Today's calculator has no Yonkers work location, so a New Jersey resident working in Yonkers gets no Yonkers tax. Research file 03 section 7 covers New York City and Yonkers for nonresidents.

## Code structure change

Today the calculation is one path: federal, New York nonresident, New Jersey resident. It becomes parts chosen by the inputs:

- federal (by filing status)
- a resident return for the home state
- a nonresident return per work state
- a credit for tax paid to the other state
- city taxes
- payroll by work state

Both independent implementations (engine and Python reference) get the same restructure. Every existing generated household must give identical results afterwards; that is the safety net.

## Checking

- The outside tools already used (PolicyEngine-US, Tax-Calculator, OpenTaxSolver) cover New York resident returns, New York City tax and all filing statuses, so these parts can be checked better than today's New York nonresident part.
- No outside tool checks the New Jersey nonresident return, the cross-state credits or Yonkers. Those rely on the two implementations plus blind hand-prepared returns.
- New York has no 2026 forms yet, so 2026 New York resident results start at the same lower confidence as today's 2026 New York results (`docs/verification.md`).

## Phases

Each phase ships on its own and follows the same routine: research with quoted sources, rules text, two independent implementations, comparison on generated households, outside tools, blind returns, then the page.

| Phase | What | Size |
|---|---|---|
| 0 | Repository, hosting, agent docs, export and import. No calculation change | Small to medium |
| 1 | Filing statuses for New Jersey residents: single, head of household, then married filing separately with a "joint or separate, which is cheaper" comparison | Large (separate filing is most of it) |
| 2 | New York State residents working in New York or New Jersey | Large |
| 3 | New York City and Yonkers, including the Yonkers earnings tax for commuters | Medium |

## Page changes

- A first question: "Where do you live?" and "How do you file?". Single hides the spouse.
- "Where the tax goes" and the full breakdown show only the taxes that apply.
- Married filing separately shows two columns and the joint comparison.
- Saved browser data moves to a new storage version with a one-time upgrade of existing entries.
- The export format is designed to carry filing status and home state from its first version, defaulting to today's values, so old export files stay valid (`docs/export-format.md`).

## Out of scope

- Spouses living in different states, moving during the year, part-year residents.
- States other than New York and New Jersey.
- Self-employment, rental income, stock compensation.
