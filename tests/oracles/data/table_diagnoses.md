Table history: the first run of this suite (engine md5 615e1eda...) found the engine $1 high in 100 of the 200 NJ Tax Table
rows from 70,000 to 80,000 (MFJ, both years; 5,000 of 100,000 whole-dollar amounts). Those rows equal
round_half_up(midpoint x 3.5% - 1,155), the cumulative tax of the lower brackets (280 + 525 + 490 = 1,295 at $70,000), while
the engine applied the rate schedule's subtraction of $1,154.50 (NJ-1040-I: "$70,000 $80,000 .035 - $1,154.50"), 50 cents
less. NJ-1040-I line 43 requires the Tax Table below $100,000. The engine was changed during the run (`njTax` now uses
cumulative bracket amounts for the table, md5 119a5cf2...) and the final run above shows 0 mismatches on every table.
OpenTaxSolver still has the old behaviour in that bracket (section 3, S05a).
