# Roadmap: wider coverage

**Status.** Filing statuses (phase 1) and homes in New York State, New York City and Yonkers, with Yonkers jobs (phases 2 and 3), are done in `docs/spec.md`, the engine, the Python reference and the page. The withholding helper (phase 4, `docs/spec.md` section 16) and the optional box for extra Social Security taken out by two or more employers (phase 5, `docs/spec.md` section 17) are done in the rules, the engine, the Python reference and the page. So is the plan for next year (phase 6, `docs/spec.md` sections 18 to 20): its own last step, two questions per person, and what to write on each form, from this year's withholding while pay is unchanged or from the copied forms by each employer's method per paycheck (section 19); tax year 2027 is in both builds for it only (24 of its figures carried over from 2026 and listed on the page as provisional). A person whose payroll takes a fixed percent of pay for New York State tax picks it on a switch in plain view, with nothing to type, and the plan gives the percent to set (`docs/spec.md` section 22, `research/40`). The result also has a closed "Compare with <Y>" section that guesses what this year's forms probably looked like (`docs/spec.md` section 23), and the step puts the answer above the forms (`docs/spec.md` 20.8.10). The catch-up for the rest of the selected year stays in the engine but was removed from the page on 2026-12-16 to keep the page simple (`docs/decisions.md` Catch-up removed). The calculator covers only what `docs/spec.md` describes. The ideas at the end of this page are not built.

## Coverage

| Choice | Covered |
|---|---|
| Where the household lives | New Jersey, New York State (outside the two cities), New York City, Yonkers |
| Where each person works | New York (optionally at a Yonkers job), New Jersey, not working |
| Filing status | Married filing jointly, single, head of household, married filing separately |
| Tax years | 2025, 2026 (2027 only for the next-year plan, `docs/spec.md` 18.10; not selectable) |

## Rules added

Each rests on research with quoted official sources (see `CLAUDE.md` hard rules).

| Area | Rules | State |
|---|---|---|
| Federal, by filing status | Brackets, standard deduction, capital gain rate thresholds, child credit phase-outs, AMT; Additional Medicare and NIIT thresholds; SALT cap (half when filing separately); earned income credit and care credit (unavailable when filing separately while living together); dependent care FSA limit (half when filing separately); HSA rules for single filers | done |
| New Jersey, by filing status | Rate tables, exemptions, the no-tax threshold ($10,000 for single and separate filers), property tax benefit split | done |
| Married filing separately | Two full returns per household; whose income and deductions are whose (investments, property tax, mortgage, donations, children); the rule that both itemize or neither | done |
| New York resident return | IT-201: rate tables and high-income recapture worksheets by status, standard and itemized deductions, household credit, Empire State child credit, earned income credit, care credit (IT-216 in 2025, Tax Law 606(c-2) in 2026) | done |
| New York City resident tax | City rates and Tax Table, household credit, school tax credits, city earned income credit, city care credit, income tax elimination credit (IT-270) | done |
| Yonkers | Resident surcharge on state tax; earnings tax (Form Y-203) on nonresidents who work in Yonkers, New Jersey residents included, with its cap; New Jersey's credit for it (two Schedules NJ-COJ when only part of the New York pay is Yonkers pay) | done |
| New Jersey nonresident return | NJ-1040NR for a New York resident working in New Jersey | done |
| New York credit for tax paid to New Jersey | IT-112-R, the mirror of the New Jersey credit for tax paid to New York | done |
| Federal and state loop | One rule for every home and status (`docs/spec.md` section 1, rules L1 to L8) | done |
| Extra Social Security from two or more employers | One optional box per person; the federal credit for Social Security taken out above the year's maximum, refundable, lowering only the federal balance (`docs/spec.md` section 17). What it leaves out is under Ideas not built | done |
| Withholding helper (the W-4 helper) | From optional pay stub entries, per tax and person: what to add on Form W-4, IT-2104 or NJ-W4, or what to pay directly and by when, so the year ends owing nothing; plus the least extra that avoids the underpayment penalty (`docs/spec.md` section 16) | done in the engine; removed from the page 2026-12-16 |
| Plan for next year, first version | Section 16 run on the whole next year from the latest paycheck (`docs/spec.md` section 18; decisions Next year 1 to 26); 2027 figures from `research/34` | replaced on the page by section 20; section 18 stays as the record |
| Employer withholding per paycheck | Pub 15-T Worksheet 1A, NYS-50-T-NYS Method 2 and 3, NYS-50-T-NYC, NYS-50-T-Y, NJ-WT, in exact cents for 2026 and 2027 (`docs/spec.md` section 19; decisions Paycheck 1 to 7; `research/35`) | done |
| New forms worked out by the page | "Work it out for me" in "Your forms": plain entries every form allows plus the extra amount per paycheck, so next year comes out even; Form W-4 Step 3 from the dependents (`PARAMS[year].paycheck.fed.w4Step3`), raised toward the child tax credit the return expects when the forms take out too much federal tax, including above the form's income limit (Near zero 1 to 6, `research/38`), 100 in every IT-2104.1 percent box, IT-2104 lines 1 and 2 from the form's worksheet up to where each New York tax is even and the NJ-W4 rate letter from the form's wage chart (State allowances 1 to 6, `research/39`, data groups `paycheck.ny.it2104Worksheet` and `paycheck.nj.wageChart`); the result lists every entry of each new form (`docs/spec.md` section 21; decisions New forms 1 to 17; `research/36`, `research/37`). The points `research/36` and `research/38` and `research/39` could not establish are listed in 21.9 (items 1 to 24) with what the page does about each | done (Near zero: page and harness items NY10 6 to 9; State allowances: the two data groups in both builds, the page search and texts, harness items NY10 10 to 15 with set `nynew-state`; `docs/verification.md`); 21.9 open, New Jersey line 4 allowances among them (item 14, below) |
| Plan for next year, simple view | Its own step: expected pay and paychecks per person; the simple route (this year's withholding, pay unchanged) or the exact route (current forms copied, section 19 at next year's pay); one box per form field with what to write (`docs/spec.md` section 20; decisions Simple plan 1 to 18) | done |
| New York State tax as a fixed percent of pay | A per-person option in the plan for next year for a payroll that takes a fixed percent of pay in place of New York's tables: the plan gives the percent to set for the next year, rounded up to the person's own decimals, so New York State tax ends at about zero; New York City and Yonkers keep Form IT-2104 (`docs/spec.md` section 22; decisions Flat percent 1 to 8; `research/40`). Since 2026-12-17 a visible switch per person; this year's percent and tax are optional. New York's own text names no such method; the page says the percent is what the payroll offers | built
| Compare with this year's forms | A closed section in the plan's result: setups of this year's forms that would have taken out about what was entered under "Tax already taken out", from the section 19 functions with this year's tables, and what changes for next year; page only (`docs/spec.md` section 23; decisions This year's forms) | built |
| Shorter plan step | The answer above "Your forms", one short-list table for a couple, the forms side by side on a wide screen, one slider hint, the "All the numbers" table folded; no input hidden (`docs/spec.md` 20.8.10; decisions Shorter plan step) | built, then replaced by the one-screen plan |
| One-screen plan step | Tight boxes in place of the sliders, with a change tag and the next year's maximum; health plans per paycheck; the routine runs by itself; the answer per tax and "What to enter in your payroll" in view, everything else in one closed "Details"; the fixed percent given to two decimals with nothing to type (`docs/spec.md` 20.8.11; decisions One-screen plan 1 to 19) | built |

## Code structure

The engine builds one return (joint, single, head of household) or two (separate). `STATUS_LAYOUT` chooses the returns and `HOME_LAYOUT` chooses each return's state and local parts: federal; New York nonresident and New Jersey resident at a New Jersey home; New York resident (with city and Yonkers lines), New Jersey nonresident and the New York credit at a New York home; Form Y-203 for a Yonkers job; payroll by work state. Status amounts come from `PARAMS[year].{fed,ny,nj,nyc}.byStatus` (`docs/architecture.md`). Both implementations have the same structure. Every New Jersey home household generated before the homes were added gives the same result as before, except where the loop rule changed it (`docs/decisions.md` Homes 25).

## Research used

All research is quoted official text with URLs (`docs/research/INDEX.md`).

| Piece | Research file |
|---|---|
| Federal by filing status | `docs/research/14-federal-filing-statuses.md` |
| New Jersey resident by filing status | `docs/research/15-new-jersey-filing-statuses.md` |
| New York nonresident by filing status | `docs/research/16-new-york-nonresident-filing-statuses.md` |
| Married filing separately: whose income and deductions are whose | `docs/research/17-married-filing-separately-allocation.md` |
| New York State resident return, New York credit for tax paid to New Jersey | `docs/research/18-new-york-resident.md` |
| New York City resident tax, Yonkers surcharge and earnings tax | `docs/research/19-new-york-city-and-yonkers.md` |
| New Jersey nonresident return | `docs/research/20-new-jersey-nonresident.md` |
| Which outside tools can check each piece | `docs/research/21-outside-checkers-for-wider-coverage.md` |
| Hand-worked returns, single, head of household, separate | `docs/research/22-worked-returns-filing-statuses.md` |
| Hand-worked returns, New York, New York City and Yonkers homes | `docs/research/23-worked-returns-new-york-residents.md` |
| Outside-tool differences for New York homes | `docs/research/26-outside-differences-new-york-homes.md` |
| The federal and state loop | `docs/research/27-federal-state-loop.md` |
| Hand-worked return, New Jersey home with Yonkers pay and other New York pay | `docs/research/28-hand-worked-nj-resident-new-york-and-yonkers-pay.md` |
| Withholding forms, employer methods and penalty rules | `docs/research/29-withholding-forms-and-methods.md` |
| Withholding helper design options | `docs/research/30-w4-helper-design-options.md` |
| Review of the withholding research | `docs/research/31-review-of-withholding-research.md` |
| Hand-worked withholding plans | `docs/research/32-hand-worked-withholding-plans.md` |
| Extra Social Security and state payroll amounts with two or more employers | `docs/research/33-extra-social-security-and-payroll-tax-with-two-employers.md` |
| Tax year 2027 figures and forms | `docs/research/34-tax-year-2027-figures-and-forms.md` |
| Employer withholding methods and form fields | `docs/research/35-employer-withholding-methods-and-form-fields.md` |
| Plain new forms | `docs/research/36-plain-new-forms.md` |
| Form W-4 Step 3 on a new form | `docs/research/37-w4-step-3-on-a-new-form.md` |
| Lowering withholding on a new form (federal Step 3 credits, Additional Medicare, New York and New Jersey allowances) | `docs/research/38-lowering-withholding.md` |
| State allowances and the NJ-W4 rate letter on the button's new forms | `docs/research/39-state-allowances-and-nj-rate-letter.md` |
| New York State tax as a fixed percent of pay (what New York says about methods other than the tables) | `docs/research/40-new-york-flat-percent-payroll.md` |

## Checking

What is checked and what no outside tool reaches is in `docs/verification.md`. In short: PolicyEngine-US, OpenTaxSolver (2025) and Tax-Calculator (federal) check most lines; NJ-1040NR, IT-112-R, the Yonkers earnings tax for New Jersey residents and Schedule NJ-COJ with Yonkers rest on hand-worked returns and the two implementations. New York, New York City and Yonkers 2026 values stay provisional until the 2026 forms are published (`docs/decisions.md` Open questions).

## Phases

Each phase followed the same routine: research with quoted sources, rules text, two independent implementations, comparison on generated households, outside tools, hand-worked returns, then the page.

| Phase | What | State |
|---|---|---|
| 0 | Repository, hosting, agent docs, export and import. No calculation change | done |
| 1 | Filing statuses: single, head of household, married filing separately with a "joint or separate, which is cheaper" comparison | done |
| 2 | New York State residents working in New York or New Jersey | done |
| 3 | New York City and Yonkers, including the Yonkers earnings tax for commuters | done (built with phase 2) |
| 4 | Withholding helper: what to change on the withholding forms for the rest of the year. No outside tool computes a plan, so the comparison with outside tools is replaced by the review of the research (`research/31`) | done |
| 5 | Extra Social Security from two or more employers: one box per person and the federal credit (`research/33`). No outside calculator was run for it; see `docs/verification.md` | done |
| 6 | Plan for next year: tax year 2027 figures (`research/34`), employer withholding per paycheck (`research/35`), the simple view as its own step. No outside tool computes it; see `docs/verification.md` | done |

## Ideas not built

| Idea | Why it is not built yet |
|---|---|
| Unused scholarship credit from an earlier year | It carries forward up to five years (`docs/spec.md` 24.3), but the page has no prior return; matters only when the federal tax is below the credit |
| New Jersey NJ-W4 allowances in place of 0 | Not established what an allowance may stand for (each personal exemption?) or how a working couple divides them (`research/38` 6.1, `research/39` 5.2); 21.9 item 14. The button writes 0 and says so. Settles: an official New Jersey text (the NJ-W4 instructions, NJ-WT, or N.J.S.A. 54A:7-1 read at an official source) |
| New York IT-2104 worksheet lines the page cannot fill | Lines 7, 9, 14, 16 and 17 are 0 (credits and adjustments the page does not compute, the employer compensation expense program), which claims fewer; whether credits the return computes but the worksheet does not list count on line 14 (21.9 items 16 to 18). Settles: a New York statement on line 14, or page inputs for those credits |
| New York nonwage reduction and the worksheet for a nonresident | Applied as printed to a nonresident's investment income, which New York does not tax (21.9 items 15, 23). Settles: a New York statement for IT-203 filers |
| A couple's IT-2104 count split across both forms | When the higher-paid job reaches zero New York withholding and money still comes back, the rest is not moved to the other form (21.9 item 24) |
| NJ-W4 wage chart at a New York home, and its wage readings | No letter at a New York home; no letter unless gross pay and New Jersey wages land in the same printed cell (21.9 items 21, 22). Settles: a New Jersey statement on the chart for NJ-1040NR filers and on "your wages" |
| One allowance more with a small line 3 extra | Would end within `tolerance` of zero, but line 3 needs the employer's agreement (21.9 item 19); an owner choice |
| Exempt certificates (IT-2104-E, NJ-W4 line 6) | Not covered (19.1; 21.9 item 20) |
| New Jersey's credit for extra unemployment, disability and family leave amounts from two or more employers (Form NJ-2450) | Researched (`research/33` B1 to B4) but left out by the owner's choice (`docs/decisions.md` SS 2): it needs three more boxes per person (one per contribution), and the amount at stake is small: the three yearly maxima add to $1,110.26 per person for 2025 and $909.02 for 2026 (`research/33` B2), and the research examples give back between $28.48 and $269.78 (N1 to N6) |
| Anything for New York disability or paid family leave taken by two employers | Nothing is claimed on the New York return: disability is settled between the employers, and no refund route for paid family leave was found (`research/33` C1 to C3) |
| Extra Social Security taken out by a single employer | It does not come back on the tax return: the employer pays it back, or the person claims it with Form 843 (`research/33` A2). The page says so and does not count it |
| Social Security owed at filing on tips, on group-term life insurance, or as a worker treated as a contractor | Uncollected tax (W-2 box 12 codes A, B, M, N), Form 8919 and Form 4137 are outside the page's wage-earner scope (`research/33` A3); the page lists them as not covered |
| A "work it out from my W-2" helper | The page asks for salary and pre-tax amounts; a helper would derive them from W-2 boxes |
| Simulating employer payroll in the catch-up for the rest of the year | The plan for next year now runs each employer's method (section 19), but the catch-up still spreads what is owed over the paychecks left from the stub figures (`docs/decisions.md` Helper 1); the same functions could check those figures |
| Employer HSA money (and HSA contributions made outside payroll) | New Jersey and New York treatment is not settled by an official source (`docs/decisions.md` Open questions) |
| New York's 85% credit for donations to state funds (Charitable Gifts Trust Fund) | Out of scope today (`docs/spec.md` section 1, not covered) |
| A separate field for U.S. Treasury interest | New York does not tax it; today all interest is treated as taxed by New York and the page says so (`docs/decisions.md` Homes 2) |
| Make 2027 a selectable tax year, with a catch-up that re-plans from the first 2027 paycheck | Employers change their tables in January, so the simple route of the plan is approximate (`docs/decisions.md` Next year 19). Selecting 2027 would let the catch-up start from a real 2027 paycheck. Waits for the carried-over 2027 figures (`docs/spec.md` 18.10, 24 rows) and the 2027 New York forms |
| Last year's tax as a penalty-free route in the next-year plan | Ruled out for now (`docs/decisions.md` Next year 16): the 2027 Form 2210, IT-2105.9 and NJ-2210 are not published, the prior-year line text is not in the repository, and the selected year's tax is an estimate (`docs/spec.md` 18.8) |
| Children who move to an older age group next year | The page sends one age per age group and cannot tell who crosses an age test (`docs/decisions.md` Next year 17); it would need each child's birth year |
| Federal Step 3 (lowering withholding) in the next-year plan, on copied current forms | Not shown for 2027 (`docs/decisions.md` Next year 20, kept by Near zero 3). Needs the 2027 Publication 505 (or the final 2027 Form W-4 instructions) saying how a decrease is entered for 2027. New forms from the button already carry the expected child credits in Step 3 (Near zero 1) |
| Federal Step 3 offset for extra Medicare taken out but not owed; other credits (child care, earned income) in Step 3 | Not established (`research/38` section 9 items 1 to 3; `docs/spec.md` 21.9 items 9, 10). Settles: an IRS statement on Additional Medicare withholding in the Estimator or Pub 505, and on the 31.3402(m)-1(e)(1) cap |
| New York's last 2027 estimated payment date | Null until the 2027 IT-2105 is published (`docs/decisions.md` Next year 21) |
| Exact plan for Yonkers pay below about $30,000 a year | Employers may use Method 7 or Method 8 and they differ there (`docs/spec.md` 19.13 item 5); the plan falls back to the simple route while pay is unchanged. Settles: a New York statement on which method to expect |
| Exact plan when a New York employer takes out New Jersey tax | No source says how much (19.13 items 6 and 7); "Yes" to the other-state question falls back to the simple route. Settles: a New Jersey Division of Taxation statement for out-of-state employers |
| One reading where employers differ | The IT-2104 "higher single rate" box and New Jersey pre-tax benefit plans each have two readings (19.13 items 3 and 8); the plan uses the one that takes out less and says how much may come back. Settles: a New York or New Jersey employer statement |
| Employer cents | Federal line rounding, New York Method 3 cents and the IT-2104.1 product (19.13 items 1, 2, 4): at most about $1 a year per tax, stated on the page. Settles: an IRS or New York worked example with cents |
| New York's $5,000 dependent care limit | The plan uses the federal $7,500 wage rule; an employer that uses $5,000 takes out more, which comes back (19.13 item 9) |
| New Jersey 2027 withholding tables | Not published; the tables in use since October 1, 2020 are used and listed as provisional item 23 (19.13 item 10, `docs/spec.md` 20.7) |
| Replace the 2027 values carried over from 2026 | 24 rows of `docs/spec.md` 18.10, the New Jersey status amounts of 18.10.8 and the NJ-W4 wage chart (21.3.5, item 25), each listed on the page through `provisionalItems`; each waits for its 2027 form or instructions (`research/34` section 7) |

## Out of scope

- Spouses living in different states, moving during the year, part-year residents.
- States other than New York and New Jersey.
- Self-employment, rental income, stock compensation.
