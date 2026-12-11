Household credit table 3 (separate), the 8 cells above: decided, not an engine error. Every cell is combined federal AGI 1
split 1 / 0, so Spouse 2's return has federal AGI 0, workState "NY" and no pay. The engine puts 0 on IT-203 line 39 of that
return because docs/spec.md section 8 (introduction and household credit row) says a New York return whose federal amount or
New York source income is 0 or less reports 0 on every line but the income lines. The official table cell is the Table 3
amount by the combined AGI. Tax effect 0: that return's New York source income is 0, so line 45 is 0 and the allocated tax
(line 46) is 0 whatever line 39 is; the credit is not refundable (line 40) and IT-215 is 0 for a separate filer (no federal
EIC). Research 24 row 2; docs/verification.md.

Engine finding outside the tables: 2025 MS042 Spouse 2 (separate, both returns itemize New York): decided, not an engine
error. IT-196 line 40 is 20,580 and line 41 is 20,581 (line 41 uses the four-decimal ratio 0.2147 the worksheet requires), so
line 42, line 49 and IT-203 line 33 come out -1 and New York taxable income is 392,001 against federal AGI 392,000. The
engine follows the form: IT-196 and its instructions print no floor at 0 on line 42. Tax effect 0, checked by running the
return both ways: IT-203 line 38 (worksheet 8) is 26,852 at taxable income 392,001 (line 10 26,852.17) and at 392,000
(26,852.10), so the allocated tax (x 0.7653) is 20,550 either way. Research 24 row 1; docs/verification.md.

NYC school tax credit rate reduction (IT-201 line 69a) at federal AGI above 500,000 with New York City taxable income 500,000
or less: the engine rule was fixed (docs/decisions.md, school credit income limit; research 26 item A) and now gives 0, as do
PolicyEngine-US and the hand line 69a. The 2025 OpenTaxSolver rows that still differ (NYC-J074, S074, H074, M074#1, H075; OTS
1,128 to 1,134) are class B, tool wrong: the 2025 IT-201 code (tenforty 2025.14 sdist, otslib/ots_amalgamation.cpp, namespace
taxsolve_NY_IT201_2025, line 104341) tests only "if (L[47] > 500000)" and never the income limit that IT-201-I 2025 line 69a
states ("or your income (see below) is more than $500,000, you do not qualify to claim this credit"; income = federal AGI,
IT-201 line 19, minus IRA distributions; research 19). OTS's values equal the line 47 rate formula exactly (for example joint
37 + 0.228% x (500,000 - 21,600) = 1,127.75).
