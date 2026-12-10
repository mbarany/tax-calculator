# Questions for the New York residents draft

Each item matches an `[OPEN n]` mark in `docs/spec-new-york-residents-draft.md`. The draft already follows the recommendation, so nothing is blocked; a different answer changes only the rows that carry the mark. Items 1 to 4 were owner decisions (answered 2026-12-10, below). Items 5 on are technical readings. Item 5 was settled in review (2026-12-10); item 26 was added in review.

## Owner decisions

Answered by the owner on 2026-12-10: the recommended option for each of items 1 to 4.

| Item | Decision |
|---|---|
| 1 | (a) The New Jersey return uses the federal filing status |
| 2 | (a) No separate Treasury interest field yet; the page carries a note that all interest is treated as taxable by New York |
| 3 | (a) New York City and Yonkers withholding boxes show only when they apply |
| 4 | (a) All pay from a Yonkers job counts as Yonkers pay |

### 1. When only one spouse works in New Jersey, should the New Jersey return be joint or separate?

- Options: (a) file the New Jersey nonresident return with the same status as the federal return (joint for a married couple filing jointly); (b) let New Jersey be filed separately for the working spouse only, which the law allows for nonresidents and which can cost less.
- Recommended: (a), because it is the common, simple case, matches the household's federal choice, and needs no second comparison. Option (b) can be added later as a choice.
- Size: New Jersey tax on the working spouse's wages times the change in the income percentage. A joint return taxes all household income at the joint rate and then keeps the New Jersey share; separate taxes only the working spouse's income at the single rate. Differences of tens to a few hundred dollars a year in typical cases; can go either way.
- Research: `research/20` section 6, S5 54A:8-3.1 b.

### 2. Should interest from U.S. Treasury bonds and other states' municipal bonds be handled?

- Options: (a) treat all interest as ordinary bank interest, taxed by New York (today's input has one interest amount); (b) add an input for Treasury interest (New York does not tax it) and one for other states' municipal bond interest (New York taxes it).
- Recommended: (a) for now, with a note on the page, because it needs new inputs and the federal side already treats interest as one amount.
- Size: New York and city tax on the Treasury interest, roughly 6% to 10% of it (about $60 to $100 per $1,000).
- Research: `research/18` section 1, S2 lines 20 to 32.

### 3. Should the New York City and Yonkers withholding boxes always show, or only when they apply?

- Options: (a) show them only when the home is New York City or Yonkers, or a job is in Yonkers; (b) always show them.
- Recommended: (a), because most households never see these taxes; withholding entered for a city the household does not live in is refunded and warned about either way.
- Size: no tax difference; page layout only.
- Research: `research/19` S27.

### 4. Is it fine to treat every dollar from a Yonkers job as earned in Yonkers?

- Options: (a) yes, a job marked as in Yonkers counts all its pay; (b) add a days-worked split for jobs partly outside Yonkers (Form Y-203 Schedule A).
- Recommended: (a), the same simplification the calculator already uses for New York and New Jersey jobs.
- Size: 0.5% of the pay earned outside Yonkers, at most about $5 per $1,000.
- Research: `research/19` S23; `research/16` S7.

## Technical readings

### 5. 2026 New York child care credit: how fast does the 55% rate fall? (settled in review, 2026-12-10)

- The 2026 statute lowers 55% "by" an amount per dollar of income above $15,000; research found two readings of the printed figure.
- Options: (a) 0.0000025 per dollar (the rate reaches its 4% floor at $219,000); (b) 0.000025 per dollar (floor at $35,400).
- Settled: (a). The enacted text (https://legislation.nysenate.gov/pdf/bills/2025/A10009C) reads "fifty-five percent reduced by twenty-five hundred thousandths of a percentage point for each dollar ... in excess of fifteen thousand dollars ... shall not be reduced below four percent": 25/100,000 of a percentage point is 0.0000025 as a fraction; (b) would need "twenty-five ten-thousandths". The State Comptroller's SFY 2027 Executive Budget report, p.13 Figure 11 (https://www.osc.ny.gov/files/reports/pdf/sfy-2027-executive-budget-report.pdf), says "55 percent of care expenses phased down to 4 percent for incomes of $219,000 or more" and its table (52.5% at $25,000, 33.8% at $100,000, 8.8% at $200,000) matches (a) only. The value stays provisional (P) only because no 2026 form exists. No `[OPEN 5]` mark remains in the draft.
- Size: up to 51% of capped expenses, at most $4,590 (51% of $9,000). At $50,000 income and $6,000 of expenses: about $2,775 under (a) against $240 under (b).
- Research: `research/18` S17 (c-2)(E), worked example I.

### 6. 2026 New York child care credit: the smaller details

- Settled by the statute text: money paid from a dependent care account is left out ((D)(ii) "paid from funds provided by a government entity, dependent care account"); separate filers are barred unless they meet IRC 21(e)(4) (out of scope: spouses live together).
- Unsettled until the 2026 form: the earned income cap for a joint return (draft: the lower earner, with no amount assumed for a spouse who does not work); whether the $20 high-income reduction steps per full $1,000 (draft: yes); rounding (draft: whole dollars on the credit).
- Recommended: the draft's choices, the federal credit's pattern in each case.
- Size: a spouse with no earnings makes the credit 0 under the draft; otherwise under $20 per step and a few dollars of rounding.
- Research: `research/18` S17 (C), (D), (3).

### 7. What wage figure goes on the Yonkers nonresident return?

- Options: (a) federal wages (W-2 box 1); (b) the Yonkers local wages box, which can include pre-tax 401(k) amounts.
- Recommended: (a), because the form asks for wages "as reported for federal purposes" in its line 1 and box 1 is what the calculator already builds.
- Size: 0.5% of 401(k) and similar pre-tax amounts, at most about $120 a person in 2025.
- Research: `research/19` S23, open question on the wage base; `research/16` S7.

### 8. Can the Yonkers resident surcharge go below zero?

- When refundable New York credits are larger than the New York tax, the worksheet line it is based on goes negative.
- Options: (a) floor at 0; (b) carry the negative amount as a Yonkers refund.
- Recommended: (a), because the form describes a surcharge on tax and no instruction pays it back; one outside tool goes negative and research classes that as a tool defect.
- Size: 16.75% of refundable credits above the tax, up to a few hundred dollars for a family with several young children.
- Research: `research/19` S1 line 55, B1, implementation note 8; `research/21` section 6.

### 9. How is the cap on the Yonkers nonresident tax applied on a joint return?

- The form limits the earnings tax to what the person would owe as a Yonkers resident.
- Options: (a) add both spouses' earnings tax, then cap at the return's resident surcharge; (b) cap each spouse separately.
- Recommended: (a), because the resident surcharge is figured on the joint return as a whole.
- Review 2026-12-10: still open. The limit is applied on each person's Form Y-203 line 6 ("you cannot file a joint Yonkers nonresident earnings tax return", Y-203-I 2025), while the resident surcharge is one figure for a joint return; no official example covers a couple.
- Size: only matters when the cap binds, which is low New York tax with Yonkers wages; tens of dollars.
- Research: `research/19` S23 "Limitation on tax", B2.

### 10. Does the Yonkers cap apply to a New Jersey resident, and how is it figured?

- A New Jersey resident files a nonresident New York return, so the "tax as a resident" figure has to be built.
- Options: (a) apply the cap, using the resident-basis New York tax the calculator already computes for the nonresident return; (b) no cap for New Jersey residents.
- Recommended: (a), because the form's limitation names no residence condition and the figures already exist.
- Review 2026-12-10: (a) confirmed by Tax Law 1340 model local law section 2(c) ("In no event shall a taxpayer be subject to the tax under this local law in an amount greater than he would be required to pay if he were a resident of the city and subject to a city income tax surcharge") and Y-203-I 2025 p.2 ("Use the instructions for Form IT-201 to figure your tax liability as a Yonkers resident"); neither sets a state-residence condition.
- Still open within (a): the draft's resident basis sets the New York resident credit (IT-201 line 41) to 0. A resident couple with a New Jersey worker would claim it, which lowers the cap. Example: hand-worked household (d) in `research/23` has a cap of 1,097 under the draft and 769 with the credit (neither binds on its 400 of tax). Options: (a1) line 41 = 0, as drafted (simple; can only make the cap higher, so the Yonkers tax can be overstated when the cap binds); (a2) build a hypothetical NJ-1040NR and IT-112-R for the resident basis. Recommended: (a1) for now, since the cap binds only at low New York tax.
- Size: bounded by the earnings tax itself, $0 to about $200 at low and middle incomes.
- Research: `research/19` S23, B2; `research/16` S7, section 7.

### 11. How does the New Jersey credit split income taxed by both New York and Yonkers?

- New Jersey wants one credit schedule per group of income taxed by the same set of places. When only part of the New York income is Yonkers income, there are two groups.
- Options: (a) two schedules, with New York tax shared out by each group's share of New York wages; (b) one schedule with New York tax plus Yonkers tax on all New York income.
- Recommended: (a), as the New Jersey instructions show in their two-place example.
- Review 2026-12-10: (a) confirmed (NJ-1040-I 2025 pp.32-33 "complete a separate Schedule NJ-COJ for each amount"; GIT-3W Example 9). The proration now follows GIT-3W p.7 ("divide the amount of income on line 1 by the total amount of income taxed by that jurisdiction"), applied once per schedule and jurisdiction. Still open: whether the Yonkers-taxed income is measured before the Y-203 exclusion (draft: before; GIT-3W measures "before deducting personal exemptions", and the exclusion works like one). Size: up to 3,000 of wages moved between the schedules, only for Yonkers wages of 30,000 or less.
- Size: the New Jersey credit can change by the Yonkers tax amount at most, usually under $100.
- Research: `research/19` S25, S26, B3 (GIT-3W example 9).

### 12. What income goes in the New Jersey column of New York's resident credit form?

- Options: (a) federal wages earned in New Jersey; (b) New Jersey's wage figure, which adds some pre-tax benefits.
- Recommended: (a), because the form excludes income taxed by the other state but not by New York.
- Size: the New York credit moves by New York's rate times the difference, a few dollars to tens of dollars.
- Research: `research/18` S13, S30.

### 13. Edge readings on the resident credit form and the New York earned income credit

- New York's earned income credit worksheet subtracts the resident credit "from Form IT-112-R line 30" (before the final limit) rather than the amount finally used. The draft follows the printed line. With no New York income (column A 0) the ratio is set to 0.
- Recommended: the printed lines.
- Size: only when the final limit binds; a few dollars to tens of dollars.
- Research: `research/18` S9, S12, S13.

### 14. Separate filers living in New York: how is the itemize-or-not choice made?

- New York requires both spouses to itemize if either does.
- Options: (a) try both ways for the pair and pick the lower total of state, city and Yonkers tax; (b) follow whatever each federal return did.
- Recommended: (a), because New York's rule is about New York returns and the city tax uses the same deduction.
- Size: the difference between New York deductions, times 6% to 10%; up to hundreds of dollars.
- Research: `research/18` S2 line 34, S5; `research/16` S15.

### 15. New York City care credit: the young-child share

- The worksheet takes the share of care EXPENSES paid for children under 4 (IT-216 line 23 over line 3a, IT-216-I Worksheet 2 line 4, rounded to 4 decimals), not the share of children. The calculator has one childcare total.
- Options: (a) assume expenses are split equally among the return's children under 13, so the share is children under 4 over children under 13 (as drafted); (b) add an input for the part of childcare paid for children under 4.
- Recommended: (a) for now, because it needs no new input; the 4-decimal rounding is the form's.
- Size: up to the whole city credit when the split is uneven (for example federal AGI 25,000, state credit 1,000, all expenses for a 2-year-old and none for an 8-year-old: 750 by the form, 375 by (a)); only households with federal AGI of 30,000 or less and a child under 4.
- Research: `research/19` S4 Worksheet 2.

### 16. 2026 New York City values not yet published

- City rates and tax table are fixed by state law; the school credits, the care credit table and the earned income credit rate are assumed unchanged from 2025.
- Recommended: use 2025 values, marked provisional.
- Review 2026-12-10: the rates have a statute basis (Tax Law 1304 Table A "For taxable years beginning after two thousand sixteen", 1304-B adds 14% before 2030; 2.7% x 1.14 = 3.078%). No 2026 IT-201-I, IT-216-I or IT-270 is published (all 404 on tax.ny.gov).
- Size: unknown until the 2026 forms; small if any change follows the usual pattern.
- Research: `research/19` S9 to S12, A1.

### 17. 2026 New York City income tax elimination credit thresholds

- The law indexes them to inflation; the city has not published them. The draft derives them and rounds to whole dollars.
- Recommended: the derived values, marked provisional.
- Review 2026-12-10: recomputed from BLS CPI-U all items (series CUUR0000SA0): average September 2024 to August 2025 = 319.205, September 2023 to August 2024 = 310.955, increase 2.6531%. All 15 draft values equal the 2025 value x 1.0265312 rounded half up. The statute gives no rounding; that choice is the draft's.
- Size: the rounding choice moves a threshold by at most $1 (truncating lowers five values by $1); rounding the increase to 2.7% would raise all 15 by $16 to $43. Separately, the 2026 thresholds are $834 to $2,438 above 2025, so using 2025 values would be the larger error.
- Research: `research/19` S8 (B)(iii), A2f.

### 18. New York City credits for separate filers, and the elimination credit base

- For the school tax credit and the elimination credit the draft uses each spouse's own income and own dependents; the forms do not say otherwise. The elimination credit is figured on city tax after the city care and earned income credits, as the form's lines do; the law's text could be read as before them.
- Recommended: the form's order and each return on its own.
- Size: at most the school credit ($63) per return, and up to the elimination credit's value for families at a threshold.
- Research: `research/19` S1 line 69, S5 lines 6 to 10, S8.

### 19. 2026 Yonkers rates

- The 2026 surcharge and earnings tax rates come from the 2026 withholding publication; the 2026 return forms are not out.
- Recommended: 16.75% and 0.5%, marked provisional.
- Size: none if they hold.
- Research: `research/19` S19, S20, S21; `research/16` S20.

### 20. New Jersey nonresident tax: table or schedule, and rounding of the final tax

- Options: use the New Jersey tax table below $100,000 (as the resident return does) and round the prorated tax to whole dollars; or the rate schedule and cents.
- Recommended: table and whole dollars, which reproduce the booklet's worked examples.
- Size: a few dollars.
- Research: `research/20` section 4, S1, S2.

### 21. Rounding inside the new New York worksheets

- The forms do not always say. The draft keeps cents inside a worksheet and rounds each line entered on a form, as the calculator already does for the nonresident return.
- Recommended: the draft's rule.
- Size: $1 to $2 per return.
- Research: `research/16` implementation note 6; `research/18` open question 6.

### 22. New Jersey withholding with no New Jersey return

- A New York household with no New Jersey job that enters New Jersey withholding: the draft refunds it in full and warns (section 3 check 19).
- Recommended: refund, with the balance shown.
- Note: this differs from today's rule at a New Jersey home, where New York withholding with no New York worker is shown as 0 (`docs/spec.md` section 8). Kept on purpose: at a NY home a New Jersey return could be due to a mistake in the work state, and showing the refund makes the entry visible.
- Size: the amount entered.
- Research: `research/20` section 1.

### 23. State and local taxes on the federal return when withholding is left blank

- The draft uses the computed tax for that place, after refundable credits, floored at 0.
- Recommended: as drafted; it matches today's rule for New York and New Jersey.
- Size: federal tax on the refundable credits, at most a few hundred dollars and only for itemizers.
- Research: `research/18` S4 line 5; `research/19` S27.

### 24. Unknown home value and a Yonkers job outside New York

- The draft falls back to New Jersey with a warning, and ignores the Yonkers mark when the job is not in New York, with a warning.
- Recommended: as drafted; it keeps old saved files valid.
- Size: none for valid input.
- Research: none (input handling).

### 25. Will the federal and state loop still settle?

- The New York home adds city and Yonkers taxes to the loop, and separate filers now try both deduction choices each pass.
- Recommended: today's limit and stop rule; test non-convergence with the new generated sets before raising it.
- Size: none if it settles.
- Research: `docs/spec.md` section 6.

### 26. New York credit for New Jersey tax: removing the tax on income New York does not tax

- IT-112-R line 24 must leave out "the tax on income that is taxed by the other taxing authority but is not taxed by New York State" (IT-112-R-I 2025 p.2). New Jersey taxes health premiums, health FSA, payroll HSA and dependent care FSA amounts that New York does not. The instructions give no method for a New York resident; the only method they print is a ratio for dual residents ("Divide the amount from column B, line 22 by the total income on the other state's return. Multiply the result by the total income tax imposed").
- Options: (a) New Jersey tax x (New York's measure of the New Jersey wages / NJ-1040NR line 29 column B), capped at 1 (as drafted); (b) the full New Jersey tax.
- Recommended: (a), because (b) breaks the instruction whenever such amounts exist, and (a) is the instructions' own ratio method.
- Size: New Jersey's share of the excluded amounts, for example about 10% of the New Jersey tax when 10% of New Jersey wages are such amounts; only when the New Jersey tax is the smaller limit on the credit, which is common.
- Research: `research/18` S13; IT-112-R-I 2025 line 24 (https://www.tax.ny.gov/pdf/2025/inc/it112ri_2025.pdf).
