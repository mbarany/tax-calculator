# Decisions log

Choices behind `docs/spec.md`, newest first. Research files are under `research/`.

## Open questions

- **New York 2026 donations and the federal 0.5% floor.** Default: floor not applied (`ny2026CharityUsesFederalFloor: false`), based on Tax Law 615(a) and IT-196 line 16 copying federal Schedule A line 11. Unconfirmed: New York has published no 2026 forms (`research/05`).
- **New York 2026 in general.** Computed from enacted law and shown as provisional until the 2026 IT-203, IT-196 and IT-216 are published.
- **HSA money outside payroll.** New Jersey and New York treatment of employer HSA contributions and of contributions made directly (outside payroll) is not settled by an official source, so neither is modelled (`research/12`).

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
