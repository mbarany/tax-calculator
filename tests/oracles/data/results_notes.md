## 5. Conclusions

### Second round (payroll HSA added; 152 households per year)

Possible engine error, class (d), one cause: **New Jersey low-income rule.** For a household whose NJ gross income
(NJ-1040 line 29) is $20,000 or less, the engine still puts the Tax Table amount on line 43. PolicyEngine puts 0
(`nj_income_tax_before_refundable_credits.py`: "N.J.S.A. 54A:2-4 imposes no tax on filers with gross income at or below
the filing threshold") and OpenTaxSolver's NJ-1040 also gives line 43 = 0 below $20,000 (probe: line 29 19,999 -> 0;
20,000 -> 252). Hit in S73-S77 (one NJ earner at $12,000, 0-4 children), every year: engine NJ total tax $52 to $140 too
high. Example S73 2025: line 29 12,000, exemptions 2,000, line 42 10,000, Tax Table 140, NJ EITC 40% x 649 = 260; engine
NJ total -120, both tools -260. The NJ-1040 instructions (2025-2026) print the $20,000 threshold only as a filing
requirement, not on line 43, and the statute text could not be fetched (law.justia.com behind a bot wall), so this rests
on two independent tools agreeing. Not a SPEC item: research files 04 and 09 use the threshold only for property tax
eligibility.

New tool findings, class (b):
- Tax-Calculator runs with `exact=0` by default, so stepped phase-downs are continuous: the 2026 childcare credit rate at
  AGI $155,000 is 33.75% instead of 33% (IRC 21(a)(2)(B), "$4,000 ... or fraction thereof"). The same flag explains the
  first round's "TC does not round the CTC phase-out excess" finding.
- Tax-Calculator's default `soi_iitax=False` moves Additional Medicare out of `iitax`; the total-tax comparison adds
  `ptax_amc` back.

New SPEC-choice rows, class (c): total federal tax differs by $1 where every component line matches (the engine adds
whole-dollar form lines, the tools add cents).

Comparison changes this round: NY EITC is now compared at IT-215 line 16 (PE's `ny_eitc` is net of the household credit
offset; line 12 matched before only because the household credit was 0 in the first round's incomes), and the household
credit (line 15) is compared too. The OTS "row below at $50 multiples" rule now explains only $1-$3 differences, so the
$56-$140 low-income differences are no longer waved through by it.

Payroll HSA (spec: Wage definitions): PE models it the way the spec does (out of box 1 and FICA wages, kept in NJ wages). In all
15 HSA households x 2 years, federal AGI, box 1, Social Security and Medicare per spouse, NJ gross income and NY figures
match PE (and TC / OTS where they apply) except for the known table / EIC formula causes. The legal-limit clamp is not
exercised (every HSA amount is inside the limit).

Not checkable by any outside tool (rests on the engine and the Python reference only): NY nonresident allocation (IT-203
lines 45-46) and the NJ-COJ box 9a input; NJ-COJ in 2026 (OTS stops at 2025, PE has no NJ-COJ); state payroll
contributions (NY SDI / PFL, NJ UI / WF / TDI / FLI); 2026 NY and NJ rules beyond PE's parameter files; the HSA limit
clamp and family split.

### First round

Engine wrong: none in the final run. The first run found the NJ Tax Table rows 70,000-80,000 $1 high (S05a, S05b,
S07b and NJ-COJ line 7); the engine was fixed during the run and every official table now matches exactly (section 1).

Contract choices that an external oracle does differently (not engine bugs, listed so they are visible):
- 2026 itemized limitation at 5.4% (IRS draft worksheet) vs the statutory 2/37: $2 to $29 of deduction in 9 scenarios.
- Form 8960 line 9b state-tax allocation (oracles use 0): NIIT $8 to $119 lower in the engine.
- Itemize only when itemized > standard (spec: Federal rules, Standard vs itemized). In 2026 S71 (wages $300k, LT gains $1M, AMT) electing to
  itemize $18,920 instead of the $32,200 standard deduction lowers regular tax + AMT from $261,815 to about $259,981
  (hand Form 6251 Part III; Tax-Calculator 259,982). The engine never makes that Schedule A line 18 election.
- Forfeited dependent care FSA treated as forfeited (PE taxes it); NJ medical deduction out of scope; per-spouse rounding of
  W-2 amounts.

Oracle bugs found (beyond the three in research file 06):
- PolicyEngine and Tax-Calculator compute the EIC by formula, not the EIC Table ($5 high; up to $11 in the phase-in);
  downstream NJ and NY EITC.
- PolicyEngine boundary errors at exact official row edges: NY worksheet 2/3 at taxable $323,200; NJ CTC at taxable $80,000
  (second round: also $40,000 and $50,000); IT-216 line 13 at NY AGI $50,000 / $65,000 / $150,000.
- PolicyEngine omits IT-196 line 41 Worksheet 2 for FAGI above $408,850.
- First-round finding withdrawn: PolicyEngine's 2026 AMT in S47 (4,393) was right to leave the 2026 itemized limitation
  out of AMT income (IRC 56(b)(1)(E), research 25). Tax-Calculator (8,962) keeps it in. The engine now follows the statute
  (4,398); the 5 dollar difference to PE is Form 6251 line 10, the regular tax, 5 higher in PE (2/37 vs 5.4%).
- Tax-Calculator does not round the CTC phase-out excess up to the next $1,000.
- OpenTaxSolver NJ computes the 70,000-80,000 table rows from the 1,154.50 rate-schedule subtraction ($1 high).
- OpenTaxSolver NY applies the IT-196 line 40 limitation from FAGI $338,850 instead of $408,850; OTS NJ-COJ keeps line 3
  unrounded and line 7 in cents.
