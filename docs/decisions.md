# Decisions log

Choices behind `docs/spec.md`, newest first. Research files are under `research/`.

## Open questions

- **New York 2026 donations and the federal 0.5% floor.** Default: floor not applied (`ny2026CharityUsesFederalFloor: false`), based on Tax Law 615(a) and IT-196 line 16 copying federal Schedule A line 11. Unconfirmed: New York has published no 2026 forms (`research/05`).
- **New York 2026 in general.** Computed from enacted law and shown as provisional until the 2026 IT-203, IT-196 and IT-216 are published. Per `tests/audit/parameter-audit-2026-12-10.md`, four joint 2026 values formerly unconfirmed are now confirmed: the first worksheet (5.40%, taxable income 161,550 or less; IT-2105-I 2026), the standard deduction 16,050, the IT-196 line 46 and 47 bands (200,000; 475,000 / 525,000; 1,000,000 and 10,000,000 gift rules; statute), and the household credit table (statute). Four remain unconfirmed: the tax table limit and method (65,000, no 2026 table), the IT-196 overall limitation (408,850, 3%, 80%), the donation floor option (default off), and the provisional flag (kept on).
- **New York 2026 tax tables for single, separate and head of household.** Not published; emulated with the 2026 published schedule bases (2026-12-10 entry 8). Replace when the tables appear.
- **New York 2026 IT-196 itemized limitation thresholds for every status.** Not published; the 2025 values are reused (340,700 single, 374,800 head of household, 204,400 separate, 408,850 joint) (2026-12-10 entry 10).
- **2026 federal amounts from IRS draft forms.** The separate-return SALT worksheet amounts, the 2026 Form 2441 non-joint percentage table, the 2026 itemized limitation starts, the separate AMT add-back (640,200, 50%) and 28% amounts, and the Form 8959 and 8960 2026 thresholds come from draft forms (2026-12-10 entry 15). Recheck when the final forms are published.
- **2026 alternative minimum tax and the itemized limitation.** The calculator follows the statute (IRC 56(b)(1)(E)) and leaves the limitation out of alternative minimum taxable income; the IRS draft 2026 Form 6251 has no line for it (2026-12-10 entry "Alternative minimum tax leaves out the 2026 itemized limitation"). Recheck when the final 2026 Form 6251 and its instructions are posted (irs.gov/pub/irs-pdf/f6251.pdf, i6251.pdf), and read the Joint Committee on Taxation general explanation (JCS-1-26) if it becomes reachable. If the final form keeps the limitation in, set `amtRemovesItemizedLimitation` to false or record a dispute.
- **HSA money outside payroll.** New Jersey and New York treatment of employer HSA contributions and of contributions made directly (outside payroll) is not settled by an official source, so neither is modelled (`research/12`).

## 2026-12-10: Alternative minimum tax leaves out the 2026 itemized limitation

Choice: follow the statute, not the IRS draft 2026 Form 6251. When a return itemizes, Form 6251 line 3 gets minus R, where R = Itemized Deduction Worksheet line 1 (the total before the limitation) minus Schedule A line 18; line 2a stays the full Schedule A line 7. Flag `PARAMS[year].fed.amtRemovesItemizedLimitation` (true in 2026, false in 2025, where no limitation exists), and a warning when the tentative minimum tax without the adjustment would exceed the regular tax (`docs/spec.md` section 6, row "AMT and the itemized limitation"). Reason: IRC 56(b)(1)(E) says "Section 68 shall not apply" to alternative minimum taxable income, Public Law 119-21 rewrote section 68 without touching that sentence, and the 2017 Form 6251 carried the same adjustment for the old limitation (line 6). The draft 2026 form starts from taxable income after the limitation and adds back only the taxes, so followed line by line it keeps R in; its instructions say nothing either way. PolicyEngine-US applies the rule; Tax-Calculator does not. Size: the tentative minimum tax falls by 26% or 28% of R, and by 1.5 times that inside the exemption phase-out; AMT falls by that much when it is owed, never below 0. Examples from `research/24`: household SG124 (single) -281, household S47 (joint) -4,565. Applies to every filing status, joint included, and only to 2026 itemizers above the limitation start who owe AMT. Research: `research/25` (verdict, rule, evidence 1 to 7; confidence 90%), `research/24` row 6 (as corrected by 25). Unresolved until the final 2026 Form 6251 is posted (Open questions).

## 2026-12-10: Filing statuses single, head of household and married filing separately

`docs/spec.md` now covers four filing statuses for New Jersey residents; joint results are unchanged. The 17 entries below are the choices made while writing those rules (owner decisions 1 to 4, technical readings 5 to 17). Each took the recommended option. Hand-worked returns in `research/22` reproduce every form line under these rules.

## 2026-12-10: 1. Yonkers earnings tax stays out of the filing status phase

Choice: not covered; stays on the "Not covered" list until the New York City and Yonkers phase. Reason: it does not depend on filing status, needs a new work location and a days-worked split, and no outside tool checks it for New Jersey residents. Size: 0.5% of Yonkers wages after a $0 to $3,000 exclusion per person ($120 a year on $25,000, $400 on $80,000). Research: `research/16` S7, S20, S21, section 7; `research/21` section 5 item 5.

## 2026-12-10: 2. Who claims each child when filing separately

Choice: the page tries every split of the dependents and shows the cheapest; the engine called on its own gives each unassigned child to the spouse with the higher preliminary AGI (tie: Spouse 1). Reason: spouses may choose who claims each child, and the fallback follows the IRS tie rule. Size: usually under $100 a child; up to $2,200 a child near the $200,000 child credit phase-out, about $1,000 to $3,500 when the FSA spouse ends up with no child under 13. Research: `research/17` S2, S17 152(c)(4), proposal Q4; `research/14` S19.

## 2026-12-10: 3. Joint-account property tax, mortgage interest and donations split half each

Choice: half each by default, with a share field per item; the page says the official rule is "what you alone paid". New Jersey property tax is always half each by law. Reason: no IRS or New York text splits a joint-account payment; half each matches the one similar rule (medical bills). Size: the amount moved times the gap between the spouses' rates; $10,000 of property tax between 22% and 35% is about $1,300. Research: `research/17` answer rows 4 and 6, S1 Table 1, S26; `research/14` S21; `research/15` S1 line 40a.

## 2026-12-10: 4. One investment income share for all types

Choice: one percentage for interest, dividends and gains, default half each. Reason: most households hold joint accounts; five fields add work for few users. Size: the income moved times the rate gap; larger near the $125,000 separate investment income tax threshold. Research: `research/17` answer row 3, S3, S4, S20, proposal Q1.

## 2026-12-10: 5. Separate SALT halving rounds once

Choice: keep cents through worksheet line 9, halve, round half up once on line 5e. Reason: the spec rounds a form line once from raw cents. Size: under $1 of deduction, under $0.40 of tax. Research: `research/14` S9, S10, open question 3.

## 2026-12-10: 6. One New York return may itemize alone

Choice: a separate filer whose spouse has no New York return takes the larger of the New York standard and itemized deduction. Reason: Tax Law 615(b)(1) binds only spouses "both of whom are required to file". Size: up to 6.85% of (itemized minus $8,000) times the income percentage; about $820 on $20,000 itemized at 100%. Research: `research/16` S15 615(b)(1), S1 p.19, S4; `research/17` row 7.

## 2026-12-10: 7. New York pair choice minimizes New York tax

Choice: when both spouses file New York returns, both itemize or both take the standard deduction, whichever gives the lower combined `ny_tax`; tie to standard. Reason: the IT-203 instruction asks for the "greater tax benefit" on the New York return, and it keeps New York independent of New Jersey in the loop. Size: at most the New York difference; New Jersey credits back most of it. Research: `research/16` S1 p.19 line 33, S4 line 49.

## 2026-12-10: 8. 2026 New York tax table emulation for single, separate and head of household

Choice: tax at the band midpoint with the 2026 published whole-dollar schedule bases. Reason: the method reproduces every 2025 row of these columns. Size: $1 on some rows. Research: `research/16` S3, open question 1. Unresolved: the 2026 tables are not published (Open questions).

## 2026-12-10: 9. 2026 New York first worksheet uses the form's flat rate

Choice: the published 2026 worksheet (5.90% of taxable income for single, separate and head of household), not the statute's whole-dollar incremental benefit (567, 787). The joint 2026 rule made the same choice (5.40%, not 333), now confirmed by IT-2105-I (2026) in `tests/audit/parameter-audit-2026-12-10.md`. Size: $1 or less. Research: `research/16` S8, S12 (d-5), open question 2.

## 2026-12-10: 10. 2026 IT-196 itemized limitation thresholds reuse 2025

Choice: 340,700 single, 374,800 head of household, 204,400 separate, as joint reuses 408,850. Reason: the 2026 IT-196 is not published; replace when it is. Size: roughly $10 to $15 per affected itemizer if 2026 thresholds rise about 3%. Research: `research/16` S4 p.18, open question 4; `research/03` open question 3. Unresolved (Open questions).

## 2026-12-10: 11. Childcare costs and the dependent care FSA on separate returns

Choice: a field names the return the childcare costs belong to (default: the spouse claiming more children under 13, tie to the FSA spouse). When the FSA spouse claims no child under 13, the exclusion is lost and the whole FSA becomes that spouse's taxable wages (not forfeited). Reason: the money paid for real care, and the IRS example disallows the exclusion when the other spouse claims the child. Size: up to the full FSA times that spouse's federal plus New York rates, about $1,000 to $3,500. Research: `research/17` S2 Examples 6 and 7, S9, answer item 3; `research/14` S12, S25.

## 2026-12-10: 12. Allocated amounts round per spouse

Choice: each spouse's share is rounded to the cent on its own (the two may differ from the input by one cent); New Jersey line 40a = round half up of property tax / 2 on each return. Reason: giving Spouse 2 the remainder breaks the spouse-swap test. Size: one cent per amount, under $1 on any line. Research: `research/15` implementation note 6.

## 2026-12-10: 13. Unknown filing status means joint, with a warning

Choice: any other `filingStatus` value computes as joint and warns. Reason: only an unsupported year throws, and joint keeps every old input's meaning. Size: none (contract). Research: none (design).

## 2026-12-10: 14. A separate pair that does not settle

Choice: at the iteration limit, freeze both pair choices as the last pass made them, run exactly one more pass, report it, warn once. Reason: deterministic in both implementations; 8 of 16,400 generated separate households differed by $1 when one build reported pass N and the other pass N+1. Size: a few dollars at most. Research: none (design).

## 2026-12-10: 15. 2026 federal amounts from IRS draft forms are used

Choice: use them, marked provisional in `docs/sources.md` (ids ending in `D`). Reason: each matches the enacted statute or the final revenue procedure by arithmetic. Size: none if the final forms match. Research: `research/14` "2026 basis by item", open questions 2, 6 and 7. Unresolved until the final forms (Open questions).

## 2026-12-10: 16. Household New York income percentage is null for separate

Choice: `ny_income_pct` is null in the household values and shown per return. Reason: the percentage belongs to one return and a combined figure matches no form; null keeps the key present. Size: none (display). Research: none (design).

## 2026-12-10: 17. New Jersey property tax choice follows Worksheets H and I

Choice: deduction when it lowers line 43 minus line 44 by at least $50 ($25 separate), exactly as the worksheets and the joint rule; the NJ child tax credit and care credit are not counted. Reason: the form's own worksheet, and joint results do not change. Size: up to one NJ child tax credit per young child ($200 to $1,250) or a care credit band step, only just above $80,000 or a band edge; `research/22` household 2 loses $186. Research: `research/15` S1 pp.29, 34, line 65; `research/22` household 2.

## 2026-12-10: Tax year 2024 removed

Tax year 2024 removed at the owner's request; the calculator covers 2025 and 2026. Supersedes the 2026-12-09 entry that added 2024.

## 2026-12-09: Health FSA limit is per plan year

Health FSA above the annual limit is no longer clamped; it is used as entered with a warning. Reason: the section 125(i) limit applies per plan year, and a non-calendar or short plan year can legitimately put more than one limit of salary reductions into one calendar year; the W-2 reflects what was withheld. Replaces the clamp from the health FSA entry below.

## 2026-12-09: Health FSA through payroll added

New per-spouse `healthFsa` input, treated exactly like section 125 health premiums: out of box 1, Social Security / Medicare and NY wages, kept in NJ wages (TB-39(R) example 2), no effect on state payroll bases. Salary clamp order becomes HSA, health premiums, health FSA, dependent care FSA, 401(k). Adds a warning when health FSA and HSA are both entered, since a general-purpose health FSA normally blocks HSA contributions.

## 2026-12-09: New York 2026 donations without the federal floor

Default of `ny2026CharityUsesFederalFloor` changed from true to false, and a missing option means false. Reason: Tax Law 615(a) freezes NY itemized deductions at pre-2017 federal law, and IT-196 line 16 copies federal Schedule A line 11, which is before the floor (`research/05`). Both values stay supported. Still unconfirmed (see Open questions).

## 2026-12-09: New Jersey $20,000 no-tax threshold

NJ gross income of $20,000 or less owes no NJ tax, so the NY credit is 0; refundable NJ credits still apply. The property tax deduction and $50 credit require gross income above $20,000. Evidence: N.J.S.A. 54A:2-4 and the NJ-1040 eligibility list (`research/13`). Previously not modelled.

## 2026-12-09: HSA through payroll added back

Employee HSA contributions through payroll are modelled, with self-only and family limits, the age 55 catch-up, a proportional family split that never exceeds the family limit, and a legal-limit clamp that runs before the salary clamp. NJ does not exclude HSA salary reductions from wages; NY follows box 1 (`research/12`). Employer and direct contributions stay out. Replaces the 2026-12-08 decision that removed HSA entirely.

## 2026-12-09: Dependent student flag at any age

The dependent `student` flag counts at any age, because the NJ $1,000 dependent-student exemption (under 22, full-time) has no minimum age (`research/04`). Replaces "student only when age 17 or older".

## 2026-12-09: Tax year 2024 added (superseded)

Year 2024 added with values from `research/10`. Superseded on 2026-12-10, when 2024 was removed.

## 2026-12-08: Schedule 8812 line 21 rounding

Line 21 (3+ children method) is built from each spouse's Social Security and Medicare amounts rounded to the cent as a W-2 shows them, then the single total is rounded to whole dollars once, as the worksheet reads. Replaces any per-spouse whole-dollar rounding inside line 21.

## 2026-12-08: Findings of the direct source audit

From the parameter audit: (1) the NJ Tax Table for $70,000 to $80,000 follows the cumulative brackets (subtract 1,155), not the printed 1,154.50, and the whole MFJ column must match the official table; (2) NJ EITC is always 40% of the federal EIC, replacing the flat $260 / $266 no-child amount, which only applies to filers failing the federal age test; (3) Form 2441 Part II earned income uses line 1z including line 26 benefits; (4) Schedule 8812 Part II-B uses Form 8959 line 7 and subtracts Additional Medicare withheld (`research/01` sec 3).

## 2026-12-08: Wage lines round raw sums; spouse swap symmetry

Every wage form line rounds the raw cents sum; per-spouse wage keys are display only and may differ from totals by $1. Reason: deriving spouse B as total minus rounded spouse A made results change when the spouses were swapped. Replaces the earlier subtract-from-total rule and the rule that per-spouse wages add up to the total.

## 2026-12-08: Adjudication of the first engine-vs-reference comparison

Round totals once, never their parts; keep cents in the capital gain worksheet except Tax Table lookups. Dependent care FSA above qualified expenses is forfeited (Form 2441 line 14), with a warning; line 26 benefits belong to the FSA spouse. Salary clamp order defined. `donation_savings` may be negative and is reported as computed.

## 2026-12-08: Research file 09 rules adopted

Interpolated or derived stand-ins replaced by verified rules: EIC table rule and Worksheet A, IT-216 tables, IT-215, household credit, Form 6251 line 2a, IT-196 lines 5 and 41, Form 8960 line 9b, NJ property tax eligibility, Form 2441 Part III. Dependent care FSA above the statutory limit is clamped. State payroll contributions use gross salary. Spouses assumed age 25 to 64.

## 2026-12-08: Contract clarifications after comparing the implementations

Defined `fed_charity_deduction` (amount actually deducted), reporting of Schedule A amounts when not itemizing, itemize only when strictly larger, assumed withholding floored at 0 (so refundable credits show as refunds), workState "none" means no salary, and `ny_credits` as credits actually used.

## 2026-12-08: First amendment to the initial spec

HSA removed (NJ treatment then unverified; later reversed, see 2026-12-09). Options fixed to the NY 2026 charity floor flag and the NIIT allocation, defaults confirmed. `ny_income_pct` is a fraction. Withholding is "assumed" only when both spouses leave a jurisdiction blank. Added per-state income keys and the "Where your income is taxed" table. The engine may return a `detail` object.

## 2026-12-08: Initial scope

Married filing jointly, both spouses NJ residents and NY nonresidents, W-2 wages plus investment income, payroll taxes, refund or balance per jurisdiction. Follow the forms line by line with half-up whole-dollar rounding and Tax Table emulation. Two independent implementations (JavaScript engine and a Python reference written from research only) compared by differential tests and external oracles.
