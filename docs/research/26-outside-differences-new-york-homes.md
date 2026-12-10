# 26. Outside-tool differences for New York homes

Result: one calculator rule is wrong (New York City school tax credit, line 69a, above 500,000 of income; up to 1,134 of
city tax per return). Three 2026 differences cannot be decided until New York publishes its 2026 forms. Every other
difference between the engine and PolicyEngine-US, Tax-Calculator, OpenTaxSolver or an official table is explained with
evidence. Nothing is left unexplained. Run of 2026-12-10 against the draft the New York residents draft (since folded into `docs/spec.md`), with the
engine rerun at the end. Full tables: `tests/oracles/results.md` section H (unexplained, A and C rows first in section 0).

## 1. Households

`tests/oracles/scenarios.py` adds 1,564 households a year to the 625 New Jersey ones (2,189 a year, tax years 2025 and 2026):

- 120 per home and filing status (joint, single, head of household, separate): New York State, New York City, Yonkers.
  That is 1,440 a year.
- 124 a year with a New Jersey home and a Yonkers job.

The grid covers wages and a second job in New Jersey; children by age for the Empire State child credit; care costs (2025
IT-216 table, 2026 Tax Law 606(c-2)); low incomes for the NY and NYC earned income credits and the household, school and
elimination credits; and itemizers with property tax and gifts (resident IT-196, SALT with an NY home). Each person's job is
in New York, New Jersey, Yonkers, or none.

## 2. Which tool checks which line

Full list in results.md H1 (`tests/oracles/home_checks.py`, `COVERAGE`).

| Lines | Checked by |
|---|---|
| Federal lines | PE and TC (2025, 2026); OTS (2025: AGI, taxable income, regular tax, AMT, SALT, itemizing) |
| IT-201 lines 34 to 40 (deduction, exemptions, taxable income, tax, household credit) | PE; OTS 2025; official 2025 NYS tax table and household tables 1 to 3 |
| Empire State child credit, NY care credit, NY EITC | PE (EITC only on returns without an NJ-1040NR) |
| NYC lines 47, 47a, 48, 54, 69/69a, 70, care part, 70a (IT-270) | PE; OTS 2025 for 47 to 48 and 69/69a; official 2025 NYC tax table, tables 4 to 6, school credit rules |
| Yonkers resident surcharge (line 55) | PE, when PE's state tax is 0 or more and there is no NJ-1040NR |
| Y-203 line 6 (Yonkers job, any home) | PE above 30,000 of Yonkers wages; the Y-203 exclusion table by hand for every person |
| NJ-1040 lines, New Jersey home with a Yonkers job | PE, OTS 2025 (OTS box 9a fed the engine's New York plus Yonkers tax when there is one NJ-COJ schedule) |

No tool checks these:

- NJ-1040NR.
- IT-112-R and IT-201 line 41.
- The Y-203 earnings tax for a New Jersey resident and its resident-basis cap.
- Schedule NJ-COJ with Yonkers tax.

PE has none of these forms. OTS takes IT-201 lines 41, 55 and 56 and NJ-1040 box 9a as inputs (research 21 section 5). The
internal evidence is research 23 households (b) and (d), run through `computeTaxes` in `tests/oracles/check_tables.js`
section 7: 21 of 21 and 14 of 14 keys equal (results.md H7, `tests/oracles/data/home_unchecked.md`). The two-schedule
NJ-COJ branch has no worked return and no outside check.

## 3. Official tables

These checks are in `tests/oracles/check_tables.js`. The data file is `tests/oracle-data/nyc-yonkers-credit-tables-2025.json`, quoted from research 19.

| Check | Result |
|---|---|
| 2025 NYS tax table (line 39) and NYC tax table (line 47a): every row, start and end minus 1, 4 statuses | 2,604 / 2,604 each |
| `tests/oracle-data/ny-it201-tables-2025.json` against the official IT-201-I 2025 page (`tests/oracles/verify_it201_tables.py`) | 1,302 rows each table, 0 mismatches (sample of 268 rows and full) |
| NYS household credit tables 1 to 3, NYC household tables 4 to 6, every row edge | all equal |
| NYC EIC rate table, NYC care limitation table, IT-270 thresholds, Y-203 exclusion table | 126/126, 158/158, 144/144, 15/15 |
| NYC school credit lines 69 and 69a, edges including income 499,999 / 500,000 / 500,001 | 15 of 18 per status: the A item below |

## 4. Agree, explained, unexplained (engine comparisons)

Explained means class B: the tool is wrong or models something else, with the tool's source code or the official form
quoted in the diagnosis.

| Year | Home | Comparisons | Agree | Explained (B) | Calculator wrong (A) | Undecidable (C) | Unexplained |
|---|---|---|---|---|---|---|---|
| 2025 | New York State | 31,470 | 28,169 | 3,301 | 0 | 0 | 0 |
| 2025 | New York City | 40,939 | 36,623 | 4,301 | 15 | 0 | 0 |
| 2025 | Yonkers | 31,790 | 28,467 | 3,323 | 0 | 0 | 0 |
| 2025 | New Jersey, Yonkers job | 8,098 | 7,291 | 807 | 0 | 0 | 0 |
| 2026 | New York State | 24,060 | 20,582 | 3,353 | 0 | 125 | 0 |
| 2026 | New York City | 29,418 | 24,931 | 4,259 | 10 | 218 | 0 |
| 2026 | Yonkers | 24,339 | 20,702 | 3,490 | 0 | 147 | 0 |
| 2026 | New Jersey, Yonkers job | 6,565 | 5,760 | 805 | 0 | 0 | 0 |

Per tool: results.md H2. Tool-against-tool comparisons: 10,038 in total, 2,670 differ, all of them diagnosed (2,667 B and
3 C).

The largest explained groups:

- PE keeps cents on whole-dollar lines (IT-201-I "Entering whole dollar amounts").
- PE computes the IT-216 line 13 decimal and the NYC care percentage from the statute formulas. The return uses the printed
  $200-band tables.
- OTS household credits use `<` edges and its own AGI (otslib/ots_2024_NY_IT201.cpp lines 1541-1571, 1617-1637).
- OTS tests `L[19] < 250000` for the fixed school credit (line 1702).
- PE's Yonkers surcharge goes negative. These rows are excluded, 399 of them, listed in `tests/oracles/out/home_exclusions.csv`.
- PE gives the saver's credit, which is out of scope. It moves the federal child credit from the nonrefundable part to the refundable part.
- PE's NJ medical deduction.

Special attention lines:

- Empire State child credit: by age and year, only rounding differences.
- 2026 NY care credit: 1,784 of 1,784 agree.
- 2025 NY care credit: 26 rows from the printed decimal table.
- NY and NYC EITC: consequences of federal EIC table rounding.
- NYC household, school and elimination credits: explained, apart from the A item below.
- Resident itemized deductions and SALT with a New York home: agree except the 2026 C items and cents.

## 5. Calculator rule wrong (class A)

The NYC school tax credit rate reduction (IT-201 line 69a) is given when federal AGI is above 500,000. This happens when NYC
taxable income is 500,000 or less.

- Draft rule: section 8D (research 19 line 932), "Eligibility: NYC taxable income (line 47) $500,000 or less".
- Official rule: IT-201-I 2025, line 69a. "If you ... marked Yes at item C ... or your income (see below) is more than
  $500,000, you do not qualify to claim this credit. Go to line 70." Income "means your federal adjusted gross income from
  Form IT-201, line 19, minus distributions from an individual retirement account".
- Correct rule: line 69a is 0 when that income is above 500,000, as well as when line 47 is above 500,000.
- Dollar effect: city tax is too low by 1,128 to 1,134 per return (households NYC-J074, S074, H074, M074 spouse 1 and H075,
  both years). That is 15 school-credit rows (PE and the official hand rule) plus 10 `nyc_tax` rows that follow from them.
  `check_tables.js` section 6c shows 3 failing edges per status.
- PE applies the same test (`nyc_school_tax_credit_rate_reduction_amount_eligible.py`). Also recorded in
  `tests/oracles/data/table_status_notes.md`.

## 6. Cannot be decided (class C, 2026 only)

| Item | Engine | Tool | Why undecided | Rows |
|---|---|---|---|---|
| New York gifts on IT-196 | full cash gifts on line 16 (decision 2026-12-09, Tax Law 615(a)) | PE applies the federal 0.5% floor first | no 2026 IT-196 published | 65 deduction rows and the lines that follow, for example 600 of deduction, 32 of state tax |
| IT-196 line 40 threshold | published 2025 amount (draft OPEN 10) | PE uprates it by inflation | no 2026 IT-196-I | 1 (62 of deduction) |
| Federal itemized limitation | IRS draft worksheet rate 5.4% | PE and TC use 2/37 (IRC 68 as amended by P.L. 119-21 sec 70111) | draft form versus statute | 30 rows and their consequences, 1 to 4 dollars |

## 7. Comparisons left out on purpose

Each exclusion has an evidenced reason (results.md H6):

- PE EITC and state tax on returns with an NJ-1040NR. PE has no IT-112-R. 330 rows.
- PE Y-203 at 30,000 of wages or less. PE omits the line 4 exclusion. 194 rows.
- PE's negative Yonkers surcharge. 399 rows.
- The PE Yonkers surcharge with an NJ-1040NR. 109 rows.
- OTS itemizers above the IT-196 line 40 threshold. 27 rows.
- Separate-return pair choices that PE or OTS cannot be forced to follow. 96 rows.
- NJ-COJ with Yonkers tax. No tool computes it. 310 rows.
