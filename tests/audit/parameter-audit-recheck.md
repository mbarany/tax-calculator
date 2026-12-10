# Parameter audit re-check: HSA limits 2025-2026, 2026 re-check and 2025 spot checks

Audited 2026-12-09. The tax year 2024 part of this audit was removed when support for 2024 was dropped (the calculator covers 2025 and 2026 only). Every number below was compared with an official document fetched in this session (PDFs converted to text with pypdf; HTML read raw). Research notes were used only to find URLs; their quotes were not trusted. Engine values were read from `src/engine.js` (`PARAMS`, lines 38-431) and, for table checks, from `require('src/engine.js').PARAMS` and `_internal`. Downloads and check scripts were kept in a local working folder outside the repository.

Status key: CONFIRMED = number seen in the official document. MISMATCH = engine differs. COULD NOT CONFIRM = no official document for that year states the number.

## Summary

Counts are table rows; a row is one key, or one key group that a single document line states (for example `amt` exemption / breakpoint / sub28). Whole tables (brackets, Tax Tables, EIC, IT-216, NJ Table B) count as one row each and are checked cell by cell below.

| Scope | Rows | CONFIRMED | MISMATCH | COULD NOT CONFIRM |
|---|---|---|---|---|
| 2025 (`hsa` + 19 spot-check rows covering 30+ constants) | 22 | 22 | 0 | 0 |
| 2026 (`hsa` + every form-dependent constant + spot checks) | 40 | 33 (14 of them from IRS 2026 drafts or NY statute) | 0 | 7 |

Whole-table checks (every cell of the official table against the engine function):

| Table | Source | Rows / cells | Result |
|---|---|---|---|
| Federal Tax Table MFJ 2025 / EIC 2025 | I1040-25 | 2,062 rows / 5,485 cells | 0 mismatches |
| Federal Tax Table MFJ 2026 / EIC 2026 | P1040-26 (final, dated 1-Dec-2026) | 2,062 rows / 5,610 cells | 0 mismatches |
| NY Tax Table 2025, IT-216 tables 2025 | NYTT25, IT216I-25 | 1,302 + 16 + 154 rows | 0 mismatches |
| NJ Tax Table MFJ 2025 / 2026 | NJ1040I-25 / NJ1040I-26 | 2,004 / 2,004 rows | 0 mismatches (the old audit's +$1 error in the 70,000-80,000 band is fixed; engine now uses `njCumulativeTax`) |

## Source key

| Key | URL |
|---|---|
| RP24-25 / RP25-19 | https://www.irs.gov/pub/irs-drop/rp-24-25.pdf / rp-25-19.pdf |
| RP24-40 / RP25-32 | https://www.irs.gov/pub/irs-drop/rp-24-40.pdf / rp-25-32.pdf |
| N24-80 / N25-67 | https://www.irs.gov/pub/irs-drop/n-24-80.pdf / n-25-67.pdf |
| SSACBB | https://web.archive.org/web/20241231044336/https://www.ssa.gov/oact/cola/cbb.html |
| IT203I-24 | https://www.tax.ny.gov/pdf/2024/inc/it203i_2024.pdf |
| IT216I-24 | https://www.tax.ny.gov/pdf/2024/inc/it216i_2024.pdf |
| NJRATE | https://www.nj.gov/labor/ea/employer-services/rate-info/ (live, read 2026-12-09) |
| NYTL601 / 606 / 614 | https://legislation.nysenate.gov/pdf/laws/TAX601/ (and TAX606, TAX614) |
| F1040-26 | https://www.irs.gov/pub/irs-pdf/f1040.pdf (final 2026) |
| S8812-26 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf (final 2026) |
| F8889-26 | https://www.irs.gov/pub/irs-pdf/f8889.pdf (final 2026, "Created 4/30/26") |
| P1040-26 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf (final Pub 1040 for 2026 returns) |
| P15-26 | https://www.irs.gov/pub/irs-pdf/p15.pdf (2026) |
| I1040-25 | https://www.irs.gov/pub/irs-pdf/i1040gi.pdf (still the 2025 edition) |
| *-26D | https://www.irs.gov/pub/irs-dft/<form>--dft.pdf (2026 drafts: f2441, i2441, f6251, i6251, f1040sa, i1040sca, f8959, f8960, i8889, i1040gi) |
| NJ1040I-25 / NJ1040I-26 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf / https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf (cover "NJ-1040 2026") |
| PFL26 | https://paidfamilyleave.ny.gov/2026 |
| IT203I-25 / IT216I-25 / IT196I-25 / IT215-25 / NYTT25 | https://www.tax.ny.gov/pdf/2025/inc/<form>_2025.pdf; https://www.tax.ny.gov/pit/file/tax-tables/it203i-2025.htm |

## 1. HSA limits 2025 and 2026

| Key | Year | Engine | Official | Source | Quote / table row | Status |
|---|---|---|---|---|---|---|
| hsa.selfOnly | 2025 | 4,300 | 4,300 | RP24-25 p.1 | "deductible health plan is $4,300." | CONFIRMED |
| hsa.family | 2025 | 8,550 | 8,550 | RP24-25 p.2 | "deductible health plan is $8,550." | CONFIRMED |
| hsa.catchUp | 2025 | 1,000 | 1,000 | IRC 223(b)(3)(B); I8889-25 (current irs-pdf edition) | "additional contribution of $1,000" | CONFIRMED |
| hsa.selfOnly | 2026 | 4,400 | 4,400 | RP25-19 p.2; F8889-26 (final) line 3 | "enter $4,400 ($8,750 for family coverage)" | CONFIRMED |
| hsa.family | 2026 | 8,750 | 8,750 | RP25-19 p.2; F8889-26 line 3 | "deductible health plan is $8,750." | CONFIRMED |
| hsa.catchUp | 2026 | 1,000 | 1,000 | I8889-26D p.5 | "you can make an additional contribution of $1,000." | CONFIRMED |

## 2. 2026 re-check: forms published since the old audit

State of publication on 2026-12-09:

| Document | Status today | Effect |
|---|---|---|
| NY IT-203-I, IT-203, IT-196(-I), IT-215(-I), IT-216(-I) 2026; NY tax tables 2026 | 404 at `tax.ny.gov/pdf/2026/inc/...` and `/pit/file/tax-tables/it203i-2026.htm`; `forms/current-forms/it/*.htm` still link to 2025 PDFs | No change; the 7 NY carry-overs stay COULD NOT CONFIRM |
| Form 1040 (2026), Schedule 8812 (2026), Schedule 1-A (2026), Form 8889 (2026), Pub 1040 Tax and EIC Tables (2026), Pub 15 (2026) | Final, on irs.gov/pub/irs-pdf | All dependent engine values match (rows below) |
| Instructions 1040, 8812, 2441, 6251, 8889, Schedule A; Forms 2441, 6251, Schedule A for 2026 | irs-pdf still serves the 2025 editions; 2026 only as irs-dft drafts | Drafts re-read; every value unchanged |
| NJ-1040 instructions 2026 | Final (cover "NJ-1040 2026") | All 2026 NJ values match |

Schedule 1-A (2026, final) has no counterpart in `PARAMS`; the engine does not model tips, overtime, car-loan interest or the senior deduction, so it changes no engine value.

### 2026 constants that depended on these documents

| Key | Year | Engine | Official | Source | Quote / table row | Status |
|---|---|---|---|---|---|---|
| fed.stdDeduction | 2026 | 32,200 | 32,200 | F1040-26 (final) p.2; RP25-32 | "$32,200" beside line 12e | CONFIRMED |
| fed.nonItemizerCharityMax | 2026 | 2,000 | 2,000 | F1040-26 line 12f; I1040-26D p.7 | "12f Charitable contribution deduction for non-itemizers"; "maximum deduction is $1,000 ($2,000 for" joint | CONFIRMED |
| fed.ctcPerChild / ctcAgeLimit / odcPerDependent | 2026 | 2,200 / 17 / 500 | same | S8812-26 (final) lines 4-7 | "5 Multiply line 4 by $2,200"; "7 Multiply line 6 by $500" | CONFIRMED |
| fed.ctcPhaseoutThreshold / Step / Rate | 2026 | 400,000 / 1,000 / 0.05 | same | S8812-26 lines 9-11 | "Married filing jointly-$400,000"; "11 Multiply line 10 by 5% (0.05)" | CONFIRMED |
| fed.actcMaxPerChild / EarnedFloor / EarnedRate / PartIIBThreshold | 2026 | 1,700 / 2,500 / 0.15 / 5,100 | same | S8812-26 lines 16b-20 | "x $1,700."; "Subtract $2,500"; "15% (0.15)"; "$5,100 or more?" | CONFIRMED |
| fed.tcw (6 rows) | 2026 | 12%/496; 22%/10,576; 24%/14,804; 32%/47,088; 35%/62,461.50; 37%/77,835.50 | same | P1040-26 (final) p.14 Section B | "At least $100,000 but not over $100,800 × 12% (0.12) $ 496.00"; "Over $768,700 × 37% (0.37) $ 77,835.50" | CONFIRMED |
| fed.brackets / tableLimit (Tax Table) | 2026 | 7 rows / 100,000 | identical | P1040-26 Tax Table, 2,062 rows | 0 mismatches | CONFIRMED |
| fed.eic (all arrays, band) | 2026 | as coded | identical | P1040-26 EIC Table, 5,610 MFJ cells | 0 mismatches | CONFIRMED |
| payroll.ssBase / ssRate / medicareRate | 2026 | 184,500 / 0.062 / 0.0145 | same | P15-26 p.2 | "base limit is $184,500."; "The Medicare tax rate is 1.45% each" | CONFIRMED |
| fed.care basePoints / s1 / s2 | 2026 | 50; 15,000/2,000/15; 150,000/4,000/15 | same | I2441-26D p.6 "2026 Phaseout Schedule"; p.2 | "$0 - $15,000 .50 ... 150,000 - 154,000 .34"; "$206,000 for joint filers" | CONFIRMED (draft) |
| fed.care expenseCap1/2 | 2026 | 3,000 / 6,000 | same | F2441-26D line 3 | "Don't enter more than $3,000 ... or $6,000" | CONFIRMED (draft) |
| fed.dcfsaLimit / limits.dcfsa | 2026 | 7,500 | 7,500 | F2441-26D line 21 | "Enter $7,500 ($3,750 if married filing separately" | CONFIRMED (draft) |
| fed.amt exemption / breakpoint / sub28 | 2026 | 140,200 / 244,500 / 4,890 | same | F6251-26D lines 5, 7; RP25-32 | "1,000,000 ..... 140,200"; "$244,500 or less ... subtract $4,890" | CONFIRMED (draft) |
| fed.amt phaseoutStart / phaseoutRate | 2026 | 1,000,000 / 0.50 | same | I6251-26D p.10 | "$1,000,000 if married"; "5. Multiply line 4 by 50% (0.50)" | CONFIRMED (draft) |
| fed.saltCap / saltThreshold | 2026 | 40,400 / 505,000 | same | ISA-26D p.9 worksheet lines 1, 5 | "Yes. Enter $40,400"; "5. Enter $505,000" | CONFIRMED (draft) |
| fed.charityFloorRate | 2026 | 0.005 | 0.5% | ISA-26D p.14 | "6. Multiply line 5 by 0.5% (0.005). This is your 0.5% floor" | CONFIRMED (draft) |
| fed.itemizedLimitation | 2026 | 768,700 / 0.054 | same | ISA-26D p.15 | "Line 18. Your itemized deductions will be reduced by 5.4%"; "$768,700 if married filing jointly" | CONFIRMED (draft) |
| fed.qdcgt zeroMax / fifteenMax | 2026 | 98,900 / 613,700 | same | I1040-26D p.42; RP25-32 p.13 | "$98,900 if married filing jointly"; "$613,700 if married filing jointly" | CONFIRMED (draft + RP) |
| fed.niitRate / addlMedicareRate / addlMedicareThreshold | 2026 | 0.038 / 0.009 / 250,000 | same | F8960-26D line 17; F8959-26D lines 5, 7 | "Multiply line 16 by 3.8% (0.038)"; "Married filing jointly ... $250,000"; "0.9% (0.009)" | CONFIRMED (draft) |
| nj.ctcTiers | 2026 | 1,250/1,000/750/500/250 | same | NJ1040I-26 p.46 | "$30,000 or less $ 1,250 ... $60,000 $80,000 $ 250" | CONFIRMED |
| nj.schedule (Table B) / table | 2026 | 2025 schedule | identical | NJ1040I-26 p.65; tax table 2,004 rows | "$ 70,000 $ 80,000 .035 ... - $ 1,154.50"; 0 table mismatches | CONFIRMED |
| nj.eitcRate / careTiers / propertyTaxMax / dependentExemption / collegeAgeLimit / cojDecimals | 2026 | 0.40 / 50-10% tiers / 15,000 / 1,500 / 22 / 7 | same | NJ1040I-26 pp.9, 31, 35, 44, 45 | "The NJEITC is 40% of the federal EIC."; "$30,000 or less 50% ... Over $150,000 not eligible"; "Enter $15,000"; "$1,500 exemption"; "under age 22"; "seven decimal places" | CONFIRMED |
| ny.schedule | 2026 | 3.9%; 669/4.4%; 953/5.15%; 1,174/5.4%; 8,391/5.9%; 17,928/6.85%; 143,430/9.65%; 417,939/10.3%; 2,477,939/10.9% | same | NYTL601(a)(1)(B)(vii) | "(vii) For taxable years beginning after two thousand twenty-five and before two thousand twenty-seven ... Over $27,900 but not over $161,550 $1,174 plus 5.40%" | CONFIRMED (statute) |
| ny.worksheetAgi / ws1.start / ws1.stop / phaseInWidth | 2026 | 107,650 / 107,650 / 157,650 / 50,000 | same | NYTL601(d-5)(1)(A) | "If New York adjusted gross income is greater than $107,650, but not over $25,000,000"; "lesser of fifty thousand dollars or the applicable amount" | CONFIRMED (statute) |
| ny.wsHigh rows 1-4 | 2026 | 333/807; 1,140/3,071; 4,211/60,350; 64,561/32,500 | same | NYTL601(d-5)(1)(A)(i) | "$323,200 $2,155,350 $1,140 $3,071 / $2,155,350 $5,000,000 $4,211 $60,350 / $5,000,000 $25,000,000 $64,561 $32,500" | CONFIRMED (statute) |
| ny.care = null | 2026 | off | no nonresident credit | NYTL606(c)(1), (c-2)(2)(A) | "For taxable years beginning before January first, two thousand twenty-six"; "'Eligible taxpayer' shall mean a resident individual" | CONFIRMED (statute) |
| payroll.nyPflRate / nyPflMax | 2026 | 0.00432 / 411.91 | same | PFL26 | "employees will contribute 0.432 % of their gross wages per pay period ... maximum annual contribution of $411.91." | CONFIRMED |
| payroll.njUiRate / njWfRate / njTdiRate / njFliRate | 2026 | 0.003825 / 0.000425 / 0.0019 / 0.0023 | same | NJRATE | "Worker U.I. D.I. W.F./S.W.F. F.L.I 0.003825 0.0019 0.000425 0.0023 January 1, 2026 to December 31, 2026" | CONFIRMED |
| payroll.njUiBase / njTdiFliBase | 2026 | 44,800 / 171,100 | same | NJRATE | "2026 Taxable Wage Base (UI and WF/SWF ...): $44,800 2026 Taxable Wage Base (TDI, FLI - workers only): $171,100" | CONFIRMED |
| limits.k401 | 2026 | 24,500 | 24,500 | N25-67 p.1 | "is increased from $23,500 to $24,500." | CONFIRMED |
| ny.tableTiLimit | 2026 | 65,000 | not published | IT-203-I 2026: 404 | carried from 2025 | COULD NOT CONFIRM |
| ny.ws1.flatRate / tiMax | 2026 | 0.054 / 161,550 | statute uses recapture base $0 / incremental benefit $333 for TI 27,900-161,550, 5.40% only below 27,900 | NYTL601(d-5)(1)(A)(i), (iv) | "$27,900 $161,550 $0 $333"; "if the New York taxable income ... is less than twenty-seven thousand nine hundred dollars ... the product of 5.40 percent" | COULD NOT CONFIRM (engine layout is derived; at full phase-in it gives $332.60, statute $333; no 2026 form shows which the Department uses) |
| ny.stdDeduction | 2026 | 16,050 | not printed for 2026 | NYTL614(b), (f) (base $15,000 indexed only for 2013-2017) | no 2026 form | COULD NOT CONFIRM |
| ny.householdCredit (copied from 2025) | 2026 | 2025 table | not published | IT-203-I 2026: 404 | carried from 2025 | COULD NOT CONFIRM |
| ny.itemized (408,850 / 0.03 / 0.80 / 200,000) | 2026 | 2025 values | not published | IT-196-I 2026: 404 | carried from 2025 | COULD NOT CONFIRM |
| ny.provisional | 2026 | true | n/a | no 2026 NY form | warning flag | COULD NOT CONFIRM (correctly still true) |
| ny.giftsFollowFederalFloorOption | 2026 | true (option) | no NY guidance | no 2026 IT-196-I | design choice | COULD NOT CONFIRM |

### 2025 spot checks (31)

| Key | Year | Engine | Official | Source | Quote / table row | Status |
|---|---|---|---|---|---|---|
| fed.brackets + tableLimit (Tax Table, 2,062 rows) | 2025 | as coded | identical | I1040-25 Tax Table | 0 mismatches | CONFIRMED |
| fed.eic (6 arrays + band, 5,485 cells) | 2025 | as coded | identical | I1040-25 EIC Table | 0 mismatches | CONFIRMED |
| fed.stdDeduction | 2025 | 31,500 | 31,500 | RP25-32 p.6; I1040-25 p.9 | "$31,500 for married individuals filing a joint return" (RP24-40 still shows the pre-OBBBA $30,000) | CONFIRMED |
| fed.amt.exemption | 2025 | 137,000 | 137,000 | RP24-40 p.10 | "Joint Returns or Surviving Spouses $137,000" | CONFIRMED |
| fed.amt.phaseoutStart | 2025 | 1,252,700 | 1,252,700 | RP24-40 p.11 | "Joint Returns or Surviving Spouses $1,252,700" | CONFIRMED |
| fed.amt.breakpoint | 2025 | 239,100 | 239,100 | RP24-40 p.10 | "All Other Taxpayers $239,100" | CONFIRMED |
| fed.qdcgt.zeroMax / fifteenMax | 2025 | 96,700 / 600,050 | same | RP24-40 p.7 | "Married Individuals Filing Joint Returns and Surviving Spouse $96,700 $600,050" | CONFIRMED |
| fed.eic.investmentLimit | 2025 | 11,950 | 11,950 | RP24-40 p.9 | "income exceeds $11,950." | CONFIRMED |
| limits.k401 | 2025 | 23,500 | 23,500 | N24-80 p.1 | "is increased from $23,000 to $23,500." | CONFIRMED |
| ny.schedule + tableTiLimit (NY Tax Table, 1,302 rows) | 2025 | as coded | identical | NYTT25 | 0 mismatches | CONFIRMED |
| ny.stdDeduction | 2025 | 16,050 | 16,050 | IT203I-25 p.19 | "Married filing joint return ... 16,050" | CONFIRMED |
| ny.itemized.peaseThreshold | 2025 | 408,850 | 408,850 | IT196I-25 p.18 | "$408,850 if married filing jointly" | CONFIRMED |
| ny.eicRate | 2025 | 0.30 | 30% | IT215-25 line 11 | "rate 30% (.30)" | CONFIRMED |
| ny.care.line10Table (16 rows) | 2025 | as coded | identical | IT216I-25 p.5 | 0 mismatches | CONFIRMED |
| ny.care.limitationTable (154 rows) | 2025 | as coded | identical | IT216I-25 p.7 | 0 mismatches | CONFIRMED |
| nj.schedule + tableLimit + tableBand (NJ Tax Table, 2,004 rows) | 2025 | as coded | identical | NJ1040I-25 | 0 mismatches | CONFIRMED |
| payroll.njUiRate / njWfRate / njTdiRate / njFliRate | 2025 | 0.003825 / 0.000425 / 0.0023 / 0.0033 | same | NJRATE | "Worker ... 0.003825 0.0023 0.000425 0.0033 January 1, 2025 to December 31, 2025" | CONFIRMED |
| payroll.njUiBase / njTdiFliBase | 2025 | 43,300 / 165,400 | same | NJRATE | "2025 Taxable Wage Base (UI and WF/SWF ...): $43,300 2025 Taxable Wage Base (TDI, FLI - workers only): $165,400" | CONFIRMED |
| payroll.ssBase | 2025 | 176,100 | 176,100 | SSACBB | "2025 176,100" | CONFIRMED |

## 3. Year switches

The engine has no `year ===` / `year <` comparison (grep of `src/engine.js`: `year` is used only to pick `PARAMS[year]` and in warning text). Every year difference is a PARAMS value or flag:

| Switch (PARAMS) | 2025 | 2026 | Law and source | Status |
|---|---|---|---|---|
| `fed.saltThreshold`/`saltPhaseRate`/`saltCap` | 40,000, phase-down over 500,000 at 30%, floor 10,000 | 40,400 / 505,000 | IRC 164(b)(7) as amended by P.L. 119-21 (ISA-25; ISA-26D) | CONFIRMED |
| `fed.charityFloorRate` | 0 | 0.005 | IRC 170(b)(1)(I), years after 2025 (ISA-26D line 6 "0.5% floor"; SA-25 has no floor) | CONFIRMED |
| `fed.nonItemizerCharityMax` | 0 | 2,000 | IRC 170(p), years after 2025 (F1040-26 line 12f) | CONFIRMED |
| `fed.itemizedLimitation` | null | 768,700 / 5.4% | IRC 68 as amended, years after 2025 (ISA-26D line 18 worksheet) | CONFIRMED |
| `fed.care` base 35 vs 50 and `s2Start` | 35, none | 50 with second step over 150,000 | IRC 21(a)(2) as amended, years after 2025 (I2441-26D 2026 Phaseout Schedule) | CONFIRMED |
| `fed.dcfsaLimit` | 5,000 | 7,500 | IRC 129(a)(2)(A) as amended, years after 2025 (F2441-26D line 21) | CONFIRMED |
| `fed.ctcPerChild` | 2,200 | 2,200 | IRC 24(h)(2) as amended (S8812-26 line 5) | CONFIRMED |
| `fed.amt.phaseoutRate`/`phaseoutStart` | 25% / 1,252,700 | 50% / 1,000,000 | IRC 55(d) as amended, years after 2025 (I6251-26D worksheet; RP24-40 for 2025) | CONFIRMED |
| `ny.schedule` | 601(a)(1)(B)(vi) rates | (vii) rates 3.9%-5.9% | NYTL601(a)(1)(B)(vi) "beginning in two thousand twenty-three" and (vii) "after two thousand twenty-five and before two thousand twenty-seven" | CONFIRMED |
| `ny.ws1.flatRate`, `ny.wsHigh` | 5.5%, 2,747/3,887/64,237 | 5.4%, 3,071/4,211/64,561 | IT203I-24 worksheets; NYTL601(d-5) "beginning on or after two thousand twenty-six and before two thousand twenty-seven" | CONFIRMED (worksheet 1 layout for 2026 is the one open item above) |
| `ny.care` object vs null | on | off (nonresidents) | NYTL606(c)(1) "before January first, two thousand twenty-six"; 606(c-2) residents only from 2026; IT216I-24 "Nonresidents: Enter the line 14 amount on Form IT-203, line 41" | CONFIRMED |
| `ny.itemized.peaseThreshold` | 408,850 | 408,850 (carried) | IT196I-25 p.18; no 2026 IT-196-I | 2025 CONFIRMED; 2026 COULD NOT CONFIRM |
| `ny.giftsFollowFederalFloorOption` | false | true | No federal floor before 2026 (SA-25); no NY 2026 guidance | 2025 CONFIRMED; 2026 COULD NOT CONFIRM |
| `ny.provisional` | false | true | Final IT-203-I 2025 exists; 2026 not published (404) | CONFIRMED (state is right today) |
| `nj.ctcTiers` | 1,000...200 | 1,250...250 | NJ1040I-25; NJ1040I-26 p.46 | CONFIRMED |
| `payroll.nyPflRate`/`nyPflMax`, `nj*Rate`/`*Base`, `ssBase` | 2025 values | 2026 values | NJRATE; SSACBB, PFL26, P15-26 | CONFIRMED |

## 4. Changes since the old audit (outside the constants)

- The old MISMATCH (NJ tax table +$1 in the 70,000-80,000 band) no longer reproduces: 2,004 rows per year for 2025 and 2026 match, so it was fixed in the engine.
- The old Discrepancy A (`nj.eitcNoChildFlat` $260/$266) is gone from PARAMS; the engine now applies only `eitcRate` (line 1102), which matches "The NJEITC is 40% of the federal EIC."
- No 2026 NY form has been published as of 2026-12-09, so no NY carry-over value changed.
