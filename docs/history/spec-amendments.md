> **Historical record. Not the current rules.** The current rules are in `docs/spec.md`.
> This is the original working text: a base followed by 12 amendments, later ones winning. It is kept because comments in `src/engine.js`, `tests/reference/ref.py` and the tests cite it as "AMENDMENT N item M". It still describes tax year 2024, which was removed on 2026-12-10, and paths in it may be out of date.

# NJ-resident / NY-worker tax calculator: build spec

Numbers and rules come ONLY from the research files in `research/01..08-*.md` (each figure there has a source URL and quote). Never use a figure from memory. If a needed figure is missing or marked UNVERIFIED there, stop and report it; do not guess.

## Scope (as first decided)

- Married filing jointly, both spouses full-year New Jersey residents, New York nonresidents.
- Tax years 2025 and 2026, year switch. 2026 New York is computed from enacted law and shown with a "provisional: NY 2026 forms not yet published" note.
- Income: W-2 salary per spouse (each spouse works in NY, works in NJ, or has no job), plus interest, ordinary dividends, qualified dividends, short-term gains, long-term gains (gains only, inputs cannot be negative).
- Kids/dependents, cash charitable donations, property tax, mortgage interest, 401(k) and pre-tax benefits, childcare costs.
- Payroll taxes included. Shows total tax owed AND refund / balance due per jurisdiction (withholding inputs).
- Out of scope (say so in a "Not covered" note on the page): filing separately, part-year residents, self-employment, capital losses, age 65+ rules, tips/overtime/car-loan deductions, Yonkers, days-worked-from-home allocation (all wages from a NY employer are treated as New York source), multiple employers per spouse, non-cash donations and donor-advised-fund gifts, donation carryovers, medical deductions, NJ college/529 deductions, private disability/family-leave plans.

## Inputs

Year: 2025 | 2026.

Per spouse (A, B):
- Work state: NY | NJ | none. Gross annual salary.
- Pre-tax traditional 401(k); pre-tax health premiums (section 125); HSA through payroll.
- Withheld during the year: federal income tax, NY income tax, NJ income tax. Each optional; blank means "assume withholding equals the tax owed" (then refund/balance shows 0 for that jurisdiction and is labelled as assumed).

Household:
- Dependent care FSA amount (and which spouse's payroll).
- Children/dependents: a list; each has age at Dec 31 and, when age >= 17, a "full-time college student under 22" checkbox. Age drives: child tax credit (<17), other-dependent credit, childcare credit (<13), NJ child tax credit (<=5), NJ dependent exemptions. All assumed to have valid SSNs (noted on page).
- Childcare expenses paid.
- Interest, ordinary dividends, qualified dividends (<= ordinary), short-term gains, long-term gains.
- Cash donations to public charities. Property tax paid on NJ home. Mortgage interest.

## Wage definitions (per spouse)

- Federal box 1 wages = gross - 401(k) - health premiums - HSA - dependent care FSA.
- Social Security / Medicare wages = gross - health premiums - HSA - dependent care FSA.
- NY wages = federal box 1. NY-source only for a spouse whose work state is NY.
- NJ wages = per research 04 and 08 (401(k) excluded; section 125 items included; HSA per file 08).

## Computation fidelity rules

1. Follow the actual form flow line by line (1040, Schedules A / 8812 / 2441 / 8959 / 8960 / 6251, EIC; IT-203, IT-196, IT-216; NJ-1040, Schedule NJ-COJ, Worksheet I). Whole-dollar rounding, half-up, on every form line, as a filed return would.
2. Emulate the official tax tables where the forms require them (federal taxable income < $100,000; NY < $65,000; NJ < $100,000) using the midpoint rule the research verified row by row; rate schedules / computation worksheets above.
3. NY: base tax as a full-year resident on total income (including the recapture worksheets above $107,650 NY AGI), credits, then income percentage rounded to 4 decimals, no cap.
4. NJ: credit for tax paid to NY via Schedule NJ-COJ (numerator = income NY actually taxed, capped at NJ amount; 7-decimal ratio; lesser of limit and NY tax), with Worksheet I choosing property tax deduction vs $50 credit.
5. Federal: choose the larger of standard and itemized (2026: after 0.5% charitable floor and the top-bracket reduction using the IRS worksheet 5.4%; standard side includes the up-to-$2,000 non-itemizer donation deduction). SALT = state income tax withheld (inputs, or computed NY + NJ liability when blank) + employee state payroll contributions + property tax, subject to the cap and phase-down.
6. Include AMT, net investment income tax, Additional Medicare (true joint liability vs amount withheld), child tax credit incl. refundable part, EITC, childcare credits (federal, NY, NJ), NJ child tax credit.
7. Payroll: Social Security, Medicare per spouse; NY disability and paid family leave for a NY worker; NJ unemployment / workforce / disability / family leave for an NJ worker.
8. Every year-specific number lives in one `PARAMS[year]` object with a comment naming the research file section it came from.

## Outputs

Line-by-line sections: Federal income tax, Payroll taxes (per spouse), New York, New Jersey, then Totals (total tax, effective rate on gross income, take-home pay) and Refund / balance due per jurisdiction. Plus one line "Your donations lowered total tax by $X" computed by re-running the engine with donations = 0 (captures the NY -> NJ credit knock-on).

## Architecture

- `src/engine.js`: pure function `computeTaxes(input) -> result` (no DOM), loadable in Node and in the browser.
- `tax-calculator.html`: the deliverable. One self-contained file, engine inlined, no network requests, plain and simple UI, recalculates on every input change.
- `tests/`: fixed vectors, differential tests, UI checks.

## Verification

1. Independent reference implementation in Python, written by a different agent from the research files only (never sees engine.js). Differential run over boundary scenarios plus several thousand random households; every disagreement is adjudicated against the primary source.
2. Official fixed vectors: tax table rows, NY worksheets, NJ GIT-3W examples, the worked test cases in each research file.
3. External oracles for the lines they cover (research 06): OpenTaxSolver 2025 (federal, NJ incl. NY credit, NY resident-basis tax), PolicyEngine and Tax-Calculator (federal, payroll, both years).
4. Threshold pins at exact value and +/- $1 for every bracket edge, table limit, wage base, phase-out start.
5. Page check in a headless browser: displayed numbers equal engine output; rounding, formatting, empty and extreme inputs.

## Engine contract (engine.js and the Python reference must both implement exactly this)

Input (JSON):
```
{ "year": 2025 | 2026,
  "spouses": [ { "workState": "NY"|"NJ"|"none", "salary": n, "k401": n, "healthPremiums": n, "hsa": n,
                 "withheld": { "fed": n|null, "ny": n|null, "nj": n|null } }, {..spouse B..} ],
  "dcfsa": { "amount": n, "spouse": 0|1 },
  "dependents": [ { "age": int, "student": bool } ],
  "childcare": n, "interest": n, "ordDividends": n, "qualDividends": n, "stGains": n, "ltGains": n,
  "donations": n, "propertyTax": n, "mortgageInterest": n,
  "options": { "njTaxesHsa": true, "ny2026CharityUsesFederalFloor": true, "niitStateTaxAllocation": "prorate"|"none" } }
```
`withheld` null = blank = assume withheld equals that jurisdiction's tax (balance 0). For the federal SALT deduction, state income tax paid = sum of NY and NJ withheld, each replaced by the computed liability (floored at 0) when blank. Option defaults are as shown; `niitStateTaxAllocation: "prorate"` = Form 8960 line 9b gets deducted state income tax x (net investment income / AGI); "none" = 0.

Output: `{ values: {flat map below}, warnings: [strings] }`. All amounts whole dollars except `ny_income_pct` (4 decimals) and `effective_rate` (4 decimals, fraction).

- Federal: fed_wages, fed_agi, fed_std_deduction (2026: includes the non-itemizer donation amount), fed_salt_deduction, fed_charity_deduction, fed_itemized_total (after all limits), fed_itemizes (bool), fed_taxable_income, fed_regular_tax (Form 1040 line 16), fed_amt, fed_care_credit, fed_ctc_nonrefundable (child tax credit + other-dependent credit actually used), fed_actc, fed_eitc, fed_niit, fed_addl_medicare, fed_addl_medicare_withheld (0.9% of each spouse's Medicare wages over $200,000), fed_total_tax (= regular tax + AMT - nonrefundable credits, floored at 0, + NIIT + Additional Medicare - ACTC - EITC; may be negative), fed_withheld, fed_balance (= fed_total_tax - fed_withheld - fed_addl_medicare_withheld; positive = owed, negative = refund).
- Payroll, per spouse suffix _a / _b: ss, medicare (1.45% only), ny_sdi, ny_pfl, nj_ui (unemployment + workforce combined), nj_tdi, nj_fli. Then payroll_total (sum of all of these; excludes Additional Medicare).
- New York: ny_federal_agi, ny_source_income, ny_deduction, ny_itemizes (bool), ny_exemptions, ny_taxable_income, ny_tax_before_credits (resident-basis tax incl. recapture), ny_credits, ny_base_tax, ny_income_pct, ny_tax, ny_withheld, ny_balance. If neither spouse works in NY, every ny_ amount is 0.
- New Jersey: nj_gross_income, nj_exemptions, nj_property_deduction, nj_uses_property_deduction (bool), nj_taxable_income, nj_tax_before_credits, nj_coj_credit, nj_property_credit, nj_ctc, nj_eitc, nj_care_credit, nj_total_tax (after all credits, may be negative), nj_withheld, nj_balance.
- Totals: total_tax (= fed_total_tax + payroll_total + ny_tax + nj_total_tax), gross_income (salaries + all investment income), effective_rate (= total_tax / gross_income, 0 if gross is 0), take_home (= gross_income - total_tax - all 401(k), health premium, HSA and dependent care FSA amounts), donation_savings (= total_tax with donations set to 0, minus total_tax).

Validation (add a warning string, then clamp): negative inputs -> 0; qualDividends > ordDividends -> clamp; k401, hsa, dcfsa above the legal limits in research 08 -> warn only; pre-tax amounts exceeding salary -> clamp so wages are not negative; donations above 60% of federal AGI -> clamp to the limit and warn (carryovers not modelled).

## AMENDMENT 1 (overrides anything above that conflicts)

1. HSA is removed entirely (owner's decision: New Jersey's treatment is unverified). No `hsa` input field, no `njTaxesHsa` option, no HSA in any wage formula. Add "health savings account (HSA) contributions" to the page's Not covered list.
2. Options are now exactly `{ "ny2026CharityUsesFederalFloor": true, "niitStateTaxAllocation": "prorate" }` (both confirmed by the owner as the defaults).
3. `ny_income_pct` is a fraction rounded to 4 decimals (0.5714 means 57.14%).
4. Withholding blanks: for each jurisdiction, if BOTH spouses' fields are null the withholding is "assumed" (equals the tax, balance 0); if at least one is a number, nulls count as 0. The page labels a balance "assumed" only in the both-blank case.
5. The engine also returns `detail` (free-form intermediate form lines for audit). The reference implementation need not.
6. Income tagged by state (owner's request). New output keys in `values`, whole dollars:
   - `fed_wages_a`, `fed_wages_b`: each spouse's federal taxable wages (box 1).
   - `ny_source_wages_a`, `ny_source_wages_b`: wages New York taxes as New York source (0 unless that spouse works in NY).
   - `nj_wages_a`, `nj_wages_b`: wages as New Jersey measures them (NJ taxes all of a resident's wages wherever earned).
   - `investment_income`: total interest + ordinary dividends + short-term + long-term gains (taxed by federal and New Jersey; not New York source, but it raises the New York base tax and lowers the New York income percentage).
   - `nj_income_taxed_by_ny`: the Schedule NJ-COJ numerator (income taxed by both states, on which New Jersey gives the credit).
   The page shows a "Where your income is taxed" table: one row per income item (Spouse 1 salary, Spouse 2 salary, Investment income), tagged with the work state, and columns Federal / New York / New Jersey showing the amount each one taxes, plus a line "Taxed by both states (New Jersey credits the New York tax on this): $X".

## AMENDMENT 2 (contract clarifications after the two implementations were compared)

1. `fed_charity_deduction` = the donation amount actually deducted: the Schedule A charity line when itemizing; otherwise the 2026 non-itemizer amount; otherwise 0.
2. `fed_salt_deduction` and `fed_itemized_total` are reported as Schedule A computes them even when the standard deduction is used. Itemize only when itemized is strictly greater than the standard deduction.
3. Assumed withholding (both spouses blank) = max(0, that jurisdiction's tax; for federal: fed_total_tax - fed_addl_medicare_withheld). So a negative tax from refundable credits shows as a refund, not 0.
4. A spouse with workState "none" has salary treated as 0, with a warning.
5. `fed_wages_a` + `fed_wages_b` = `fed_wages`.
6. `ny_credits` = credits actually used against the New York base tax (line 38 minus line 44).
7. Research file 09 (when present) is authoritative for the EIC table rule, IT-216, IT-215, household credit, payroll wage bases, Form 6251 line 2a, Form 2441 Part III, Form 8960 line 9b, and NJ property tax eligibility. Interpolated or derived stand-ins for those must be replaced by the file 09 rules.

## AMENDMENT 3 (after research file 09)

1. Implement research file 09 exactly and remove every interpolated or derived stand-in: EIC by the verified table rule and Worksheet A lookup with the statutory percentages (qualifying child: under 19, or under 24 and student); NY IT-216 line 10 and line 13 tables (use tests/oracle-data/it216-2025.json content, embedded in the code); NY IT-215 line 16 (floor at 0) and the full household credit table; Form 6251 line 2a = Schedule A line 7 before the 2026 limitation, non-itemizer charity not added back; IT-196 line 5 / line 41 per file 09 item 7; Form 8960 line 9b allocates the post-cap deducted state income tax (2026: per the worksheet described in file 09); NJ property tax eligibility and Worksheet H / I per item 9; Form 2441 Part III per item 10.
2. Both spouses are assumed to be age 25 to 64 (the page says so under Not covered). So a couple with no qualifying child can get the federal EIC, and then the NJ flat no-child EITC amount ($260 / $266) applies whenever the federal EIC is greater than 0.
3. Dependent care FSA above the statutory limit ($5,000 for 2025, $7,500 for 2026) is clamped to the limit with a warning. Social Security / Medicare wages and box 1 exclude the (clamped) FSA; any Part III taxable benefits (line 26) are added on Form 1040 line 1e and included in fed_wages (attributed to the dcfsa spouse for fed_wages_a/b), not in Social Security / Medicare wages.
4. State payroll contributions: NJ unemployment / workforce / disability / family leave use gross salary (file 09 item 4: 401(k), section 125 and dependent care reductions all count as wages). NY paid family leave uses gross salary ("gross wages"). NY disability is the flat weekly cap.

## AMENDMENT 4 (adjudication of the first engine-vs-reference comparison)

Rounding and totals
1. Inputs may carry cents. Form lines that are a total of several amounts round the TOTAL half-up, never the parts (federal and NJ instructions). Specifically: Schedule A line 5a rounds the sum of state income tax paid plus state payroll contributions once; NJ line 19 net gains = round(short-term + long-term); `investment_income` = round(raw sum of the four investment inputs); `gross_income` = round(raw salaries + raw investment inputs); each jurisdiction's `*_withheld` = round(sum of both spouses' entries) and `*_balance` = that jurisdiction's tax minus the reported `*_withheld`.
2. Wages per spouse: `fed_wages` = round(raw joint box 1 total + Form 2441 line 26). `fed_wages_a` = round(spouse A's raw share); `fed_wages_b` = `fed_wages` - `fed_wages_a`. `ny_source_wages_x` = `fed_wages_x` when spouse x works in NY, else 0. The NY-column total therefore never exceeds the federal-column wages.
3. Qualified Dividends and Capital Gain Tax Worksheet: keep cents on every line; a line that uses the Tax Table (amount under $100,000) takes the whole-dollar table value; only the final result (line 25) is rounded half-up (research 07 sec 1).
4. Schedule A gifts: round the donation line to whole dollars first; the 2026 0.5% floor worksheet keeps cents and its result is rounded half-up.

Dependent care FSA
5. FSA above qualified childcare expenses is treated as FORFEITED (Form 2441 line 14), with a warning "Dependent care FSA above your childcare costs is treated as forfeited". If there is no child under 13, qualified expenses are 0, so the whole FSA is forfeited (warning). The FSA still reduces box 1 and Social Security / Medicare wages (it was withheld from pay). Line 26 taxable benefits can then only arise from the earned-income limit.
6. Line 26 taxable benefits belong to the FSA spouse: included in that spouse's `fed_wages_x`, and New York source when that spouse works in NY.
7. Earned income for federal Form 2441 = each spouse's box 1 wages without line 1e (research 08). For NY IT-216 = that spouse's IT-203 line 1 share, which includes line 1e (research 09 sec 2). EIC and Schedule 8812 earned income = Form 1040 line 1z.

Input clamps
8. When pre-tax amounts exceed a spouse's salary, reduce in this order until they fit: health premiums, then dependent care FSA, then 401(k). Warn.

Reporting
9. Reaffirmed: AMENDMENT 2 items 1 (fed_charity_deduction = amount actually deducted), 3 (assumed withholding floored at 0), 5.
10. `donation_savings` may be negative in rare cases (a donation can shrink a credit that New Jersey piggybacks on); report the true number.

## AMENDMENT 5 (replaces AMENDMENT 4 item 2 and AMENDMENT 2 item 5; makes results identical when the spouses are swapped)

1. Every wage form line is the half-up rounding of the RAW (cents) sum of the amounts that belong on it. Never derive one spouse's figure by subtracting from a rounded total.
   - Federal line 1z `fed_wages` = round(raw box 1 of both spouses + Form 2441 line 26).
   - IT-203 line 1 New York column (`ny_source_income` wage part) = round(raw sum of the box 1 wages, plus line 26 if theirs, of the spouses who work in NY).
   - NJ-1040 line 15 = round(raw sum of both spouses' NJ wages).
   - Schedule NJ-COJ line 1 `nj_income_taxed_by_ny` = min(the IT-203 New York column wage amount above, round(raw sum of the NJ wages of the spouses who work in NY)).
2. The per-spouse display keys `fed_wages_a/b`, `ny_source_wages_a/b`, `nj_wages_a/b` are each round(that spouse's own raw amount). They are display only, are not used in any tax computation, and may differ from the form-line totals by $1.
3. Required property: swapping spouse A and B (and dcfsa.spouse) leaves every household-level value identical.

## AMENDMENT 6 (findings of the direct source audit, tests/audit/parameter-audit.md; overrides earlier text)

1. NJ Tax Table, taxable income $70,000 to $80,000: the published table cells follow the cumulative brackets (tax = 1,295 + 3.5% of the excess over 70,000, i.e. 3.5% x midpoint - 1,155), not the printed rate-schedule subtraction of 1,154.50. Example: the 70,100 to 70,150 row is 1,299. Table cells in every other band are unchanged. Both years. The whole MFJ column of the NJ Tax Table must be reproduced exactly; test every row against the official table (2025 instructions: nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf; 2026: nj.gov/treasury/taxation/pdf/current/1040i.pdf, tax table pages), fetching and parsing it yourself.
2. NJ earned income tax credit (NJ-1040 line 58) = 40% of the federal EIC, rounded half-up, in every case. The flat $260 / $266 amount is only for filers who fail the federal age test, which cannot happen here (both spouses are assumed 25 to 64). This replaces AMENDMENT 3 item 2's NJ flat amount; remove it.
3. Form 2441 Part II lines 4 and 5 (earned income for the credit) = each spouse's share of Form 1040 line 1z: box 1 wages plus Form 2441 line 26 taxable benefits for the FSA spouse (instructions: "The amount shown on Form 1040 ... line 1z"). Part III lines 18 and 19 keep using box 1 wages (line 26 is not yet known there). This replaces AMENDMENT 4 item 7's federal rule; the IT-216 rule is unchanged.
4. Schedule 8812 Part II-B (3 or more children): the Additional Medicare component is Form 8959 line 7 (the tax) and the subtraction uses the Additional Medicare withheld, exactly as the Schedule 8812 instructions' worksheet lines read (research 01 sec 3 / the form text).

## AMENDMENT 7 (Schedule 8812 line 21 rounding)

Schedule 8812 line 21 (Social Security and Medicare taxes, 3-or-more-children method): compute each spouse's Social Security tax and Medicare tax as a W-2 would show them, each rounded half-up to the CENT (6.2% x Social Security wages up to the wage base; 1.45% x Medicare wages plus 0.9% of that spouse's Medicare wages over $200,000 as the amount withheld in box 6). Line 21 = half-up whole-dollar rounding of the single total: the four cent amounts, plus Form 8959 line 7, minus Additional Medicare withheld, per the worksheet. No per-spouse whole-dollar rounding inside line 21.

## AMENDMENT 8 (tax year 2024 and HSA through payroll; overrides earlier text)

Tax year 2024
1. Year is 2024 | 2025 | 2026. 2024 values and rules: research file 10.

HSA (research file 12). Scope decided 2026-12-09: employee contributions made through payroll (cafeteria plan) only. Employer contributions and contributions made directly outside payroll are NOT modeled (New Jersey and New York treatment of those is not settled by an official source); the page says so.
2. New inputs: `spouses[i].hsa` (number >= 0, that spouse's own payroll HSA contributions for the year; missing = 0), `spouses[i].age55` (bool, age 55 or older at year end; missing = false), and top-level `hsaCoverage`: "family" | "self" (missing = "family"). "family" = the couple is covered by a family high-deductible plan; "self" = each contributing spouse has self-only coverage.
3. Limits per year (research 12 Table A): self-only 4,150 / 4,300 / 4,400; family 8,300 / 8,550 / 8,750 (2024 / 2025 / 2026); catch-up 1,000 per spouse with age55, usable only by that spouse.
4. Legal-limit clamp, run first, before the salary clamp. A spouse with workState "none" or salary 0 has hsa forced to 0 (warn if it was > 0). Let c_i = entered hsa, k_i = min(c_i, 1000) if age55 else 0, b_i = c_i - k_i.
   - "self": allowed_i = min(c_i, selfLimit + (age55 ? 1000 : 0)).
   - "family": if b_A + b_B <= familyLimit, allowed_i = c_i. Otherwise b_i' = b_i x familyLimit / (b_A + b_B), rounded half-up to the cent, and allowed_i = k_i + b_i'.
   - Any reduction adds one warning naming the limit and saying the excess is not counted, that an excess left in the account is taxable and owes a 6% excise tax, and that the limit also counts employer contributions, which this calculator does not include. The excise is not computed.
5. Salary clamp (replaces AMENDMENT 4 item 8): when a spouse's pre-tax amounts exceed salary, reduce in this order until they fit: payroll HSA, then health premiums, then dependent care FSA, then 401(k). Warn.
6. Wage bases, per spouse, with h = that spouse's HSA after both clamps:
   - Federal box 1 = gross - 401(k) - health premiums - h - dependent care FSA.
   - Social Security and Medicare wages (and Additional Medicare wages) = gross - health premiums - h - dependent care FSA.
   - New York: follows box 1 (NY-source for a NY worker), so h reduces it. NY disability and paid family leave: unchanged (gross wages).
   - New Jersey wages (NJ-1040 line 15): h is NOT excluded; NJ wages are computed exactly as before this amendment, as if h were ordinary salary. NJ unemployment/workforce, disability and family leave: unchanged (gross salary).
   - Schedule NJ-COJ: no new rule. The AMENDMENT 5 formula min(IT-203 NY column wages, NJ wages of NY workers) already keeps h out of line 1 and in line 2.
   - Every definition built on box 1 or line 1z (earned income for EIC, Schedule 8812, Form 2441, IT-216, AGI, etc.) uses the reduced box 1 with no other change.
7. All AMENDMENT 5 rounding rules apply: wage form lines round the raw (cents) sum; swapping the spouses (including hsa and age55) leaves every household-level value identical.
8. New output keys: `hsa_a`, `hsa_b` (each spouse's counted HSA after clamps, half-up whole dollars, display only) and `hsa_total` (round of the raw sum). With hsa 0 for both spouses every existing output is byte-identical to before this amendment, for all three years.
9. Clarifications to item 4 (override it where they differ):
   - Family proportional split must never count more than familyLimit in basic contributions. Compute the share of the spouse with the SMALLER b_i as b_i x familyLimit / (b_A + b_B), rounded half-up to the cent; the other spouse's share is familyLimit minus that. If b_A = b_B, each share is familyLimit / 2. (Example 2025, b = 4,300 and 6,644: smaller share 3,359.38, larger share 5,190.62, total 8,550.00.)
   - A spouse forced to 0 (not working or salary 0) uses none of the family limit.
   - Warnings: "self" coverage emits one warning per reduced spouse; "family" emits one per household.
   - `hsaCoverage` other than "self" is treated as "family"; `age55` counts only when exactly true.
10. Student flag: `dependents[i].student` counts at any age (the NJ $1,000 dependent-student exemption has no minimum age: under 22, full-time, research 04). The page still offers it only for its college groups. This overrides the Inputs line "when age >= 17".

## AMENDMENT 9 (New Jersey no-tax threshold; research file 13; overrides earlier text)

1. All three years: when NJ gross income (NJ-1040 line 29, `nj_gross_income`) is $20,000 or less, the NJ tax on line 43 is 0 even when taxable income is positive (N.J.S.A. 54A:2-4, "$20,000 or less"; exactly 20,000 is not taxed, 20,001 pays the full Tax Table amount). `nj_tax_before_credits` = 0.
2. The credit for tax paid to New York (`nj_coj_credit`) is then 0 (it cannot exceed line 43).
3. Refundable credits are unaffected: NJ earned income credit, NJ child tax credit, NJ child and dependent care credit are computed exactly as before and can make `nj_total_tax` negative.
4. Property tax: the deduction and the $50 credit require line 29 MORE than 20,000 (both spouses are under 65, so the senior exception never applies). At 20,000 or less: `nj_property_deduction` = 0, `nj_uses_property_deduction` = false, `nj_property_credit` = 0. Confirm the existing eligibility test uses "more than 20,000" on line 29 and fix it if not.
5. `nj_taxable_income` is still reported as computed (line 42). Everything downstream of NJ tax (federal and NY itemized state-tax amounts, the investment surtax allocation) uses the corrected NJ tax.

## AMENDMENT 10 (New York 2026 donations; replaces AMENDMENT 1 item 2's default)

Default changed 2026-12-09: the page now sends `options.ny2026CharityUsesFederalFloor: false`. New York's 2026 itemized deduction for gifts (IT-196 line 16) is the full cash donation subject to New York's existing limits, with NO 0.5% federal floor (NY Tax Law 615(a) freezes itemized deductions at pre-Pub. L. 115-97 federal law; IT-196 line 16 copies federal Schedule A line 11, which is before the floor; research 05). The option stays in the contract; both implementations must support true and false, and a missing option means false. 2024 and 2025 are unaffected by the option. Still unconfirmed by a 2026 New York form (none published).

## AMENDMENT 11 (health FSA through payroll; overrides earlier text)

1. New input `spouses[i].healthFsa` (number, missing = 0, negative -> 0 with the usual warning). It is the employee's own salary reduction into a health flexible spending account for the year. Employer money, carryovers and forfeited balances are not modelled.
2. Legal limit, per spouse (each employee has their own limit, it is not a household limit): 2024 $3,200 (Rev. Proc. 2023-34 sec. 3.16), 2025 $3,300 (Rev. Proc. 2024-40 sec. 3.16), 2026 $3,400 (Rev. Proc. 2025-32 sec. 4.15). Store as `PARAMS[year].healthFsaLimit`. Above the limit: clamp to the limit and add the warning `<Spouse tag> health FSA above the <year> limit of $<limit>; clamped to the limit.` (same spouse tag and number format as the existing dependent care FSA warning). The legal-limit clamp runs before the salary clamp.
3. Tax treatment is identical to `healthPremiums` in every place:
   - Federal box 1 = gross - 401(k) - health premiums - health FSA - HSA - dependent care FSA.
   - Social Security, Medicare and Additional Medicare wages = gross - health premiums - health FSA - HSA - dependent care FSA.
   - New York source wages follow box 1 (health FSA reduces them).
   - New Jersey wages are NOT reduced by health FSA (TB-39(R) example 2).
   - NJ and NY state payroll contribution bases are unchanged (gross salary), as for health premiums.
4. Salary clamp order (replaces AMENDMENT 8 item 5): payroll HSA, then health premiums, then health FSA, then dependent care FSA, then 401(k). Same warning as today.
5. `take_home` also subtracts the (clamped) health FSA amounts. New outputs `health_fsa_a`, `health_fsa_b`, `health_fsa_total` (after both clamps), mirroring `hsa_a`, `hsa_b`, `hsa_total`.
6. If the household total of clamped health FSA is more than 0 and the household total of clamped payroll HSA is more than 0, add exactly one warning (numbers unchanged): `Health FSA and HSA both entered: a general-purpose health FSA normally blocks HSA contributions for both spouses; only a limited-purpose FSA allows both.`
7. Swapping the spouses still leaves every household-level value identical.
8. Dependent care FSA input is unchanged (`dcfsa: {amount, spouse}`).

## AMENDMENT 12 (health FSA limit is per plan year, not per calendar year; replaces AMENDMENT 11 item 2's clamp)

Reason: the section 125(i) limit applies to each plan year. A plan year that is not the calendar year (for example July to June, or a short plan year) can legitimately put more than one plan-year limit of salary reductions into one calendar year, and the W-2 reflects what was actually withheld.

1. `healthFsa` above `PARAMS[year].healthFsaLimit` is NOT clamped. The amount entered is used (still subject to the negative -> 0 rule and the salary clamp).
2. Above the limit, add this warning instead of the old one (numbers unchanged): `<Spouse tag> health FSA above the <year> plan-year limit of $<limit>; used as entered.`
3. Everything else in AMENDMENT 11 stands (treatment, salary clamp order, outputs, the health FSA plus HSA warning, swap symmetry). `health_fsa_*` outputs are the amounts after the salary clamp only.
