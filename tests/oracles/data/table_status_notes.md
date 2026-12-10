Household credit table 3 (separate), the 8 cells above: every one is combined federal AGI 1 split 1 / 0, so Spouse 2's
return has federal AGI 0 and workState "NY". The engine puts 0 on IT-203 line 39 of that return; the draft spec (section 8,
household credit row) gives each New York return the Table 3 amount by the combined AGI, and its review log says a separate
filer has a New York return whenever workState is "NY", whatever the pay. Reproduced by hand: salaries 3,000 / 0 give line
39 = 53 / 0, salaries 3,000 / 1 give 53 / 53, salaries 0 / 3,000 give 0 / 53. No tax changes here (line 40 caps the credit
at line 38, which is 0 on that return), but line 39 does not follow the draft. Possible engine error, not explained.

Engine finding outside the tables: 2025 MS042 Spouse 2 (separate, both returns itemize New York). IT-196 line 40 is 20,580 and
line 41 is 20,581 (both rounded from the Pease worksheet), so line 42, line 49 and IT-203 line 33 come out -1, and line 34
(New York taxable income 392,001) is above federal AGI (392,000). A deduction should not be negative; the form lines suggest
line 42 is floored at 0 or line 41 is capped at line 40. Effect on tax: about $1 of base tax. Possible engine rounding error,
not explained.
