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

NYC school tax credit, the 3 cells per status above (class A, calculator rule wrong): at federal AGI above 500,000 with New
York City taxable income 500,000 or less, the engine still gives the line 69a rate reduction (1,091 to 1,134 in these cells).
Draft section 8D (research 19 line 932) tests only "NYC taxable income (line 47) $500,000 or less". IT-201-I 2025 line 69a
(research 19): "or your income (see below) is more than $500,000, you do not qualify to claim this credit", where "Income ...
means your federal adjusted gross income from Form IT-201, line 19, minus distributions from an individual retirement
account". Correct rule: line 69a = 0 when that income is above 500,000. PolicyEngine-US applies the same test
(nyc_school_tax_credit_rate_reduction_amount_eligible.py). Research 26.
