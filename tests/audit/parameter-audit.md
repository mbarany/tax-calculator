# Parameter and logic audit of src/engine.js

Audited 2026-12-09 against primary sources fetched the same day (PDFs converted to text with pypdf in a scratch venv). Research notes were used only to find URLs. Line numbers refer to src/engine.js as read on 2026-12-09.

Status key: CONFIRMED = value seen in an official document fetched now. MISMATCH = code differs from the source. PROVISIONAL-2026-NY = no 2026 NY form exists yet (IT-203-I 2026 and IT-216-I 2026 return 404); value is carried from 2025 or derived, and is marked as such. SOURCE NOT REACHABLE = no official document could be fetched.

## Summary

| Status | Rows |
|---|---|
| CONFIRMED | 141 |
| MISMATCH | 1 |
| PROVISIONAL-2026-NY | 7 |
| SOURCE NOT REACHABLE | 0 |

Whole-table checks (every cell of the official table compared with the engine function at the band low end, midpoint and high end):

| Table | Source | Rows | Result |
|---|---|---|---|
| Federal Tax Table MFJ 2025 | I1040-25 pp.67-79 | 2,062 | 0 mismatches |
| Federal Tax Table MFJ 2026 | P1040-26 | 2,062 | 0 mismatches |
| Federal EIC Table MFJ 2025 (0-3 children) | I1040-25 | 1,366 rows, 5,464 cells | 0 mismatches |
| Federal EIC Table MFJ 2026 (0-3 children) | P1040-26 | 1,397 rows, 5,588 cells | 0 mismatches |
| NY Tax Table MFJ 2025 (parsed sample) | NYTT25 | 250 rows | 0 mismatches |
| NY IT-216 limitation table 2025 | IT216I-25 p.7 | 154 rows | 0 mismatches |
| NJ Tax Table MFJ 2025 | NJ1040I-25 p.54 | 2,000 rows | 100 rows off by +$1 (70,000-80,000 band) |
| NJ Tax Table MFJ 2026 | NJ1040I-26 p.54 | 2,000 rows | 100 rows off by +$1 (70,000-80,000 band) |

## Source key

| Key | URL |
|---|---|
| RP24 | https://www.irs.gov/pub/irs-drop/rp-24-40.pdf |
| RP25 | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf |
| I1040-25 | https://www.irs.gov/pub/irs-prior/i1040gi--2025.pdf (byte-identical to https://www.irs.gov/pub/irs-pdf/i1040gi.pdf) |
| I1040-26D | https://www.irs.gov/pub/irs-dft/i1040gi--dft.pdf (2026 draft) |
| P1040-26 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf (Pub 1040, Tax and EIC Tables for 2026) |
| F1040-26 | https://www.irs.gov/pub/irs-pdf/f1040.pdf (2026) |
| S8812-25 | https://www.irs.gov/pub/irs-prior/f1040s8--2025.pdf |
| S8812-26 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf (2026) |
| I8812-25 | https://www.irs.gov/pub/irs-prior/i1040s8--2025.pdf |
| F2441-25 | https://www.irs.gov/pub/irs-prior/f2441--2025.pdf |
| I2441-25 | https://www.irs.gov/pub/irs-prior/i2441--2025.pdf |
| F2441-26D / I2441-26D | https://www.irs.gov/pub/irs-dft/f2441--dft.pdf / https://www.irs.gov/pub/irs-dft/i2441--dft.pdf |
| F6251-25 / I6251-25 | https://www.irs.gov/pub/irs-prior/f6251--2025.pdf / https://www.irs.gov/pub/irs-prior/i6251--2025.pdf |
| F6251-26D / I6251-26D | https://www.irs.gov/pub/irs-dft/f6251--dft.pdf / https://www.irs.gov/pub/irs-dft/i6251--dft.pdf |
| ISA-25 | https://www.irs.gov/pub/irs-prior/i1040sca--2025.pdf |
| ISA-26D / FSA-26D | https://www.irs.gov/pub/irs-dft/i1040sca--dft.pdf / https://www.irs.gov/pub/irs-dft/f1040sa--dft.pdf |
| F8959-25 | https://www.irs.gov/pub/irs-prior/f8959--2025.pdf |
| F8960-25 / I8960-26D | https://www.irs.gov/pub/irs-prior/f8960--2025.pdf / https://www.irs.gov/pub/irs-dft/i8960--dft.pdf |
| P15-25 / P15-26 | https://www.irs.gov/pub/irs-prior/p15--2025.pdf / https://www.irs.gov/pub/irs-pdf/p15.pdf (2026) |
| N24-80 / N25-67 | https://www.irs.gov/pub/irs-drop/n-24-80.pdf / https://www.irs.gov/pub/irs-drop/n-25-67.pdf |
| USC21, 24, 32, 68, 129, 152, 164, 1411, 3101 | https://www.law.cornell.edu/uscode/text/26/<section> |
| IT203I-25 | https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf |
| IT203-25 | https://www.tax.ny.gov/pdf/2025/inc/it203_2025_fill_in.pdf |
| NYTT25 | https://www.tax.ny.gov/pit/file/tax-tables/it203i-2025.htm |
| IT196I-25 / IT196-25 | https://www.tax.ny.gov/pdf/2025/inc/it196i_2025.pdf / https://www.tax.ny.gov/pdf/2025/inc/it196_2025_fill_in.pdf |
| IT215-25 / IT215I-25 | https://www.tax.ny.gov/pdf/2025/inc/it215_2025_fill_in.pdf / https://www.tax.ny.gov/pdf/2025/inc/it215i_2025.pdf |
| IT216-25 / IT216I-25 | https://www.tax.ny.gov/pdf/2025/inc/it216_2025_fill_in.pdf / https://www.tax.ny.gov/pdf/2025/inc/it216i_2025.pdf |
| A3009C | https://legislation.nysenate.gov/pdf/bills/2025/A3009C (S.3009-C/A.3009-C, enacted as Ch. 59 L.2025) |
| NYTL601 / 606 / 614 / 615 / 616 | https://legislation.nysenate.gov/pdf/laws/TAX601/ (and TAX606, TAX614, TAX615, TAX616) |
| NYS50 | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf |
| PFL25 / PFL26 | https://paidfamilyleave.ny.gov/2025 / https://paidfamilyleave.ny.gov/2026 (read via WebFetch; curl got 403) |
| WCB | https://www.wcb.ny.gov/content/main/DisabilityBenefits/employee-disability-benefits.jsp |
| NJ1040I-25 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf |
| NJ1040I-26 | https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf (cover: "NJ-1040 2026") |
| NJCOJ-25 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/schedulenjcoj.pdf |
| NJRATE | https://www.nj.gov/labor/ea/employer-services/rate-info/ |
| NJCARE | https://www.nj.gov/treasury/taxation/depcarecred.shtml |

## Parameter table

### Federal

| Name in code | Line | Year | Code value | Source value | Source | Verbatim quote | Status |
|---|---|---|---|---|---|---|---|
| fed.brackets (7 rows: over/base/rate) | 42-50 | 2025 | 0/0/10%; 23,850/2,385/12%; 96,950/11,157/22%; 206,700/35,302/24%; 394,600/80,398/32%; 501,050/114,462/35%; 751,600/202,154.50/37% | same | RP24 sec 2.01 Table 1 | "Over $751,600 $202,154.50 plus 37% of the excess over $751,600" | CONFIRMED |
| fed.tcw (5 rows) | 52-58 | 2025 | 22%/10,172; 24%/14,306; 32%/45,874; 35%/60,905.50; 37%/75,937.50 at 206,700/394,600/501,050/751,600 | same | I1040-25 p.80 Section B | "Over $751,600 $ x 37% (0.37) $ $ 75,937.50" | CONFIRMED |
| fed.tableLimit | 59 | 2025 | 100,000 | 100,000 | I1040-25 p.79 | "$100,000 or over use the Tax Computation Worksheet" | CONFIRMED |
| fed.stdDeduction | 60 | 2025 | 31,500 | 31,500 | RP25 sec 2.08; I1040-25 | "$31,500 for married individuals filing a joint return" | CONFIRMED |
| fed.ctcPerChild | 62 | 2025 | 2,200 | 2,200 | S8812-25 line 5 | "Multiply line 4 by $2,200" | CONFIRMED |
| fed.ctcAgeLimit | 62 | 2025 | 17 (age < 17) | under 17 | S8812-25 line 4; USC24 | "qualifying children under age 17" | CONFIRMED |
| fed.odcPerDependent | 62 | 2025 | 500 | 500 | S8812-25 line 7 | "Multiply line 6 by $500" | CONFIRMED |
| fed.ctcPhaseoutThreshold | 63 | 2025 | 400,000 | 400,000 | S8812-25 line 9 | "Married filing jointly-$400,000" | CONFIRMED |
| fed.ctcPhaseoutStep / Rate | 63 | 2025 | 1,000 / 0.05 | 1,000 / 5% | S8812-26D line 10-11 (same text 2025) | "enter the next multiple of $1,000 ... Multiply line 10 by 5% (0.05)" | CONFIRMED |
| fed.actcMaxPerChild | 64 | 2025 | 1,700 | 1,700 | S8812-25 line 16b; RP24 sec 2.05 | "x $1,700" | CONFIRMED |
| fed.actcEarnedFloor / Rate | 64 | 2025 | 2,500 / 0.15 | 2,500 / 15% | S8812-25 lines 19-20 | "Subtract $2,500 from the amount on line 18a ... Multiply ... by 15% (0.15)" | CONFIRMED |
| fed.actcPartIIBThreshold | 64 | 2025 | 5,100 | 5,100 | S8812-25 | "On line 16b, is the amount $5,100 or more?" | CONFIRMED |
| fed.saltCap | 66 | 2025 | 40,000 | 40,000 | USC164(b)(7)(A)(i); ISA-25 line 5e worksheet | "in calendar year 2025, $40,000" | CONFIRMED |
| fed.saltThreshold | 66 | 2025 | 500,000 | 500,000 | USC164(b)(7)(B)(ii)(I) | "in calendar year 2025, $500,000" | CONFIRMED |
| fed.saltPhaseRate | 66 | 2025 | 0.30 | 30% | USC164(b)(7)(B)(i) | "reduced by 30 percent of the excess" | CONFIRMED |
| fed.saltFloor | 66 | 2025 | 10,000 | 10,000 | USC164(b)(7)(B)(iii) | "shall not result in the applicable limitation amount being less than $10,000" | CONFIRMED |
| fed.charityPctLimit | 68 | 2025 | 0.60 | 60% | ISA-25 | "subject to a 60% limitation" | CONFIRMED |
| fed.charityFloorRate | 68 | 2025 | 0 | none in 2025 | ISA-25 / F1040SA-25 lines 11-14 (no floor line) | 2025 Schedule A line 14 "Add lines 11 through 13" | CONFIRMED |
| fed.nonItemizerCharityMax | 68 | 2025 | 0 | none in 2025 | I1040-25 (line 12f absent); I1040-26D line 12f "Beginning ... 2026" | "charitable contribution deduction for cash contributions made in 2026" | CONFIRMED |
| fed.itemizedLimitation | 69 | 2025 | null | no limitation | F1040SA-25 line 17 (no worksheet) | 2025 Schedule A has no line 18 limitation | CONFIRMED |
| fed.care expenseCap1/2 | 71 | 2025 | 3,000 / 6,000 | 3,000 / 6,000 | F2441-25 line 3 | "Don't enter more than $3,000 ... or $6,000" | CONFIRMED |
| fed.care childAgeLimit | 71 | 2025 | 13 | under 13 | USC21(b)(1)(A) | "who has not attained age 13" | CONFIRMED |
| fed.care basePoints/s1Start/s1Width/s1MaxPoints | 72 | 2025 | 35 / 15,000 / 2,000 / 15 | .35 to .20 by .01 per $2,000 over 15,000 | F2441-25 line 8 table | "$0-15,000 .35 ... 43,000-No limit .20" | CONFIRMED |
| fed.dcfsaLimit | 74 | 2025 | 5,000 | 5,000 | F2441-25 line 21 | "Enter $5,000" | CONFIRMED |
| fed.eic creditPct | 76 | 2025 | .0765/.34/.40/.45 | 7.65/34/40/45 | USC32(b)(1) | "1 qualifying child 34 15.98 ... No qualifying children 7.65 7.65" | CONFIRMED |
| fed.eic phaseoutPct | 76 | 2025 | .0765/.1598/.2106/.2106 | same | USC32(b)(1) | "2 qualifying children 40 21.06" | CONFIRMED |
| fed.eic maxCredit | 77 | 2025 | 649/4,328/7,152/8,046 | same | RP24 sec 2.06 | "Maximum Amount of Credit $4,328 $7,152 $8,046 $649" | CONFIRMED |
| fed.eic earnedAmount | 77 | 2025 | 8,490/12,730/17,880/17,880 | same | RP24 sec 2.06 | "Earned Income Amount $12,730 $17,880 $17,880 $8,490" | CONFIRMED |
| fed.eic phaseoutStart (MFJ) | 78 | 2025 | 17,730/30,470/30,470/30,470 | same | RP24 sec 2.06 | "(Married Filing Jointly) $30,470 $30,470 $30,470 $17,730" | CONFIRMED |
| fed.eic phaseoutEnd (MFJ) | 78 | 2025 | 26,214/57,554/64,430/68,675 | same | RP24 sec 2.06 | "$57,554 $64,430 $68,675 $26,214" | CONFIRMED |
| fed.eic investmentLimit | 79 | 2025 | 11,950 | 11,950 | RP24 sec 2.06(2) | "investment income exceeds $11,950" | CONFIRMED |
| fed.eic band | 79 | 2025 | 50 | $50 rows | I1040-25 EIC Table (5,464 cells match) | "At least But less than" rows in $50 steps | CONFIRMED |
| fed.amt.exemption | 81 | 2025 | 137,000 | 137,000 | RP24 sec 2.11; F6251-25 line 5 | "Joint Returns or Surviving Spouses $137,000" | CONFIRMED |
| fed.amt.phaseoutStart | 81 | 2025 | 1,252,700 | 1,252,700 | RP24; I6251-25 Exemption Worksheet line 3 | "$1,252,700 if married filing jointly" | CONFIRMED |
| fed.amt.phaseoutRate | 81 | 2025 | 0.25 | 25% | I6251-25 Exemption Worksheet line 5 | "Multiply line 4 by 25% (0.25)" | CONFIRMED |
| fed.amt.breakpoint | 81 | 2025 | 239,100 | 239,100 | F6251-25 line 7 | "If line 6 is $239,100 or less" | CONFIRMED |
| fed.amt.sub28 | 81 | 2025 | 4,782 | 4,782 | F6251-25 line 7 | "multiply line 6 by 28% (0.28) and subtract $4,782" | CONFIRMED |
| amt2628 rates 0.26 / 0.28 | 400 | both | 26% / 28% | same | F6251-25 / F6251-26D line 7 | "multiply line 6 by 26% (0.26)" | CONFIRMED |
| fed.qdcgt.zeroMax | 83 | 2025 | 96,700 | 96,700 | RP24 sec 2.03; I1040-25 QDCGT line 6 | "$96,700 if married filing jointly" | CONFIRMED |
| fed.qdcgt.fifteenMax | 83 | 2025 | 600,050 | 600,050 | RP24 sec 2.03; QDCGT line 13 | "$600,050 if married filing jointly" | CONFIRMED |
| QDCGT rates 0.15 / 0.20 | 354, 972-973 | both | 15% / 20% | same | QDCGT lines 18, 21; F6251 lines 31, 34 | "Multiply line 17 by 15% (0.15)" / "Multiply line 20 by 20% (0.20)" | CONFIRMED |
| fed.niitRate / niitThreshold | 85 | 2025 | 0.038 / 250,000 | 3.8% / 250,000 | USC1411; F8960-25 line 17 | "3.8 percent ... $250,000" | CONFIRMED |
| fed.addlMedicareRate / Threshold | 87 | 2025 | 0.009 / 250,000 | 0.9% / 250,000 | USC3101(b)(2); F8959-25 lines 5, 7 | "Married filing jointly $250,000 ... Multiply line 6 by 0.9% (0.009)" | CONFIRMED |
| fed.addlMedicareWithholdThreshold | 87 | 2025 | 200,000 | 200,000 | P15-26 | "employee in excess of $200,000 in a calendar year" | CONFIRMED |
| payroll.ssRate / ssBase | 91 | 2025 | 0.062 / 176,100 | 6.2% / 176,100 | P15-25 p.2 | "The social security wage base limit is $176,100." | CONFIRMED |
| payroll.medicareRate | 91 | 2025 | 0.0145 | 1.45% | P15-25 p.2; USC3101(b)(1) | "The Medicare tax rate is 1.45% each" | CONFIRMED |
| limits.k401 | 204 | 2025 | 23,500 | 23,500 | N24-80 | "is increased from $23,000 to $23,500" | CONFIRMED |
| limits.dcfsa | 204 | 2025 | 5,000 | 5,000 | F2441-25 line 21 | "Enter $5,000" | CONFIRMED |
| fed.brackets (7 rows) | 210-218 | 2026 | 24,800/2,480/12%; 100,800/11,600/22%; 211,400/35,932/24%; 403,550/82,048/32%; 512,450/116,896/35%; 768,700/206,583.50/37% | same | RP25 sec 4.01 Table 1 | "Over $768,700 $206,583.50 plus 37% of the excess over $768,700" | CONFIRMED |
| fed.tcw (6 rows) | 220-227 | 2026 | 12%/496; 22%/10,576; 24%/14,804; 32%/47,088; 35%/62,461.50; 37%/77,835.50 | same | P1040-26 p.14 Section B | "At least $100,000 but not over $100,800 x 12% (0.12) $ 496.00" | CONFIRMED |
| fed.tableLimit | 228 | 2026 | 100,000 | 100,000 | P1040-26 | "$100,000 or over use the Tax Computation Worksheet" | CONFIRMED |
| fed.stdDeduction | 229 | 2026 | 32,200 | 32,200 | RP25 sec 4.14; F1040-26 | "Married Individuals Filing Joint Returns ... $32,200" | CONFIRMED |
| fed.ctcPerChild / ctcAgeLimit / odcPerDependent | 230 | 2026 | 2,200 / 17 / 500 | same | RP25 sec 4.05; S8812-26 lines 4-7 | "maximum amount of the credit allowed under s 24(a) is $2,200" | CONFIRMED |
| fed.ctcPhaseoutThreshold / Step / Rate | 231 | 2026 | 400,000 / 1,000 / 0.05 | same | S8812-26 lines 9-11 | "Married filing jointly-$400,000" | CONFIRMED |
| fed.actc (1,700 / 2,500 / 0.15 / 5,100) | 232 | 2026 | as listed | same | RP25 sec 4.05(2); S8812-26 lines 16b-20 | "$1,700" / "$5,100 or more" | CONFIRMED |
| fed.saltCap / saltThreshold | 233 | 2026 | 40,400 / 505,000 | same | USC164(b)(7); ISA-26D worksheet lines 1, 5 | "in calendar year 2026, $40,400" / "$505,000" | CONFIRMED |
| fed.saltPhaseRate / saltFloor | 233 | 2026 | 0.30 / 10,000 | same | ISA-26D worksheet lines 7, 9 | "Multiply line 6 by 30% (0.30)" | CONFIRMED |
| fed.charityPctLimit | 235 | 2026 | 0.60 | 60% | USC170(b)(1)(G) (cash to public charities) | 60 percent limitation | CONFIRMED |
| fed.charityFloorRate | 235 | 2026 | 0.005 | 0.5% | ISA-26D Charitable Contribution Limitation Worksheet line 6 | "Multiply line 5 by 0.5% (0.005). This is your 0.5% floor" | CONFIRMED |
| fed.nonItemizerCharityMax | 235 | 2026 | 2,000 | 2,000 | I1040-26D line 12f | "than $1,000 ($2,000 if married filing jointly)" | CONFIRMED |
| fed.itemizedLimitation.threshold | 237 | 2026 | 768,700 | 768,700 | ISA-26D Itemized Deduction Worksheet line 5 | "Enter $768,700 if married filing jointly" | CONFIRMED |
| fed.itemizedLimitation.rate | 237 | 2026 | 0.054 | 5.4% (statute 2/37) | ISA-26D line 8; USC68(a) | "Multiply line 7 by 5.4% (0.054)" | CONFIRMED |
| fed.care expenseCap1/2, childAgeLimit | 240 | 2026 | 3,000 / 6,000 / 13 | same | F2441-26D lines 3, 27 | "Don't enter more than $3,000 ... or $6,000" | CONFIRMED |
| fed.care basePoints/s1 | 241 | 2026 | 50 / 15,000 / 2,000 / 15 | .50 down to .35 at 43,000 | I2441-26D 2026 Phaseout Schedule; USC21(a)(2)(A) | "50 percent reduced (but not below 35 percent) by 1 percentage point for each $2,000" | CONFIRMED |
| fed.care s2Start/s2Width/s2MaxPoints | 242 | 2026 | 150,000 / 4,000 / 15 | joint: over 150,000, $4,000 steps, floor .20 at 206,000 | I2441-26D; USC21(a)(2)(B) | "$4,000 in the case of a joint return ... exceeds ... $150,000 in the case of a joint return" | CONFIRMED |
| fed.dcfsaLimit | 243 | 2026 | 7,500 | 7,500 | F2441-26D line 21; USC129(a)(2)(A) | "Enter $7,500" | CONFIRMED |
| fed.eic creditPct / phaseoutPct | 245 | 2026 | same as 2025 | same | USC32(b)(1) | see 2025 row | CONFIRMED |
| fed.eic maxCredit | 246 | 2026 | 664/4,427/7,316/8,231 | same | RP25 sec 4.06 | "Maximum Amount of Credit $4,427 $7,316 $8,231 $664" | CONFIRMED |
| fed.eic earnedAmount | 246 | 2026 | 8,680/13,020/18,290/18,290 | same | RP25 sec 4.06 | "Earned Income Amount $13,020 $18,290 $18,290 $8,680" | CONFIRMED |
| fed.eic phaseoutStart | 247 | 2026 | 18,140/31,160 x3 | same | RP25 sec 4.06 | "$31,160 $31,160 $31,160 $18,140" | CONFIRMED |
| fed.eic phaseoutEnd | 247 | 2026 | 26,820/58,863/65,899/70,244 | same | RP25 sec 4.06 | "$58,863 $65,899 $70,244 $26,820" | CONFIRMED |
| fed.eic investmentLimit / band | 248 | 2026 | 12,200 / 50 | same | RP25 sec 4.06(2); P1040-26 EIC table | "investment income exceeds $12,200" | CONFIRMED |
| fed.amt.exemption | 250 | 2026 | 140,200 | 140,200 | RP25 sec 4.10; F6251-26D line 5 | "1,000,000 . . . . . 140,200" | CONFIRMED |
| fed.amt.phaseoutStart | 250 | 2026 | 1,000,000 | 1,000,000 | I6251-26D worksheet line 3 | "$1,000,000 if married filing jointly" | CONFIRMED |
| fed.amt.phaseoutRate | 250 | 2026 | 0.50 | 50% | I6251-26D worksheet line 5 | "Multiply line 4 by 50% (0.50)" | CONFIRMED |
| fed.amt.breakpoint / sub28 | 250 | 2026 | 244,500 / 4,890 | same | F6251-26D line 7 | "If line 6 is $244,500 or less ... subtract $4,890" | CONFIRMED |
| fed.qdcgt zeroMax / fifteenMax | 251 | 2026 | 98,900 / 613,700 | same | RP25 sec 4.03; I1040-26D QDCGT lines 6, 13 | "$98,900 if married filing jointly" / "$613,700 if married filing jointly" | CONFIRMED |
| fed.niit / addl Medicare (0.038, 250,000, 0.009, 250,000, 200,000) | 252-253 | 2026 | as listed | same (statutory, unindexed) | USC1411; USC3101(b)(2); P15-26 | "$250,000" / "in excess of $200,000" | CONFIRMED |
| payroll.ssRate / ssBase / medicareRate | 256 | 2026 | 0.062 / 184,500 / 0.0145 | same | P15-26 p.2 | "The social security wage base limit is $184,500." | CONFIRMED |
| limits.k401 / dcfsa | 307 | 2026 | 24,500 / 7,500 | same | N25-67; USC129 | "is increased from $23,500 to $24,500" | CONFIRMED |
| EIC_CHILD_AGE_LIMIT / EIC_STUDENT_AGE_LIMIT | 315 | both | 19 / 24 | same | USC152(c)(3)(A) | "has not attained the age of 19 ... a student who has not attained the age of 24" | CONFIRMED |
| fedTableMidpoint bands 0-5, 5-15, 15-25, 25 to 3,000, 50 above | 326-332 | both | as listed | same | I1040-25 / P1040-26 table (2,062 rows each, 0 mismatches) | "0 5 0 ... 5 15 1 ... 15 25 2 ... 25 50 4" | CONFIRMED |

### Payroll, state contributions

| Name in code | Line | Year | Code value | Source value | Source | Verbatim quote | Status |
|---|---|---|---|---|---|---|---|
| payroll.nyDblRate / nyDblAnnualMax | 93 | 2025 | 0.005 / 31.20 (0.60 x 52) | 0.5%, max 60 cents a week | WCB | "one half of one percent of your wages, but no more than 60 cents a week (WCL s209)" | CONFIRMED |
| payroll.nyPflRate / nyPflMax | 93 | 2025 | 0.00388 / 354.53 | same | PFL25 | "0.388% of their gross wages per pay period ... maximum annual contribution of $354.53" | CONFIRMED |
| payroll.njUiRate / njWfRate / njUiBase | 95 | 2025 | 0.003825 / 0.000425 / 43,300 | same | NJRATE (2025 Worker row; 2025 wage base) | "Worker ... 0.003825 0.0023 0.000425 0.0033 ... Taxable Wage Base (UI and WF/SWF ...): $43,300" | CONFIRMED |
| payroll.njTdiRate / njFliRate / njTdiFliBase | 96 | 2025 | 0.0023 / 0.0033 / 165,400 | same | NJRATE | "Taxable Wage Base (TDI, FLI - workers only): $165,400" | CONFIRMED |
| payroll.nyDblRate / nyDblAnnualMax | 257 | 2026 | 0.005 / 31.20 | same | WCB (statutory, unchanged) | as above | CONFIRMED |
| payroll.nyPflRate / nyPflMax | 257 | 2026 | 0.00432 / 411.91 | same | PFL26 | "0.432 % of their gross wages per pay period ... maximum annual contribution of $411.91" | CONFIRMED |
| payroll.njUiRate / njWfRate / njUiBase | 258 | 2026 | 0.003825 / 0.000425 / 44,800 | same | NJRATE | "Worker ... 0.003825 0.0019 0.000425 0.0023 ... $44,800" | CONFIRMED |
| payroll.njTdiRate / njFliRate / njTdiFliBase | 259 | 2026 | 0.0019 / 0.0023 / 171,100 | same | NJRATE | "Taxable Wage Base (TDI, FLI - workers only): $171,100" | CONFIRMED |

### New York

| Name in code | Line | Year | Code value | Source value | Source | Verbatim quote | Status |
|---|---|---|---|---|---|---|---|
| ny.schedule (9 rows) | 100-110 | 2025 | 4%; 17,150/686/4.5%; 23,600/976/5.25%; 27,900/1,202/5.5%; 161,550/8,553/6%; 323,200/18,252/6.85%; 2,155,350/143,754/9.65%; 5,000,000/418,263/10.3%; 25,000,000/2,478,263/10.9% | same | IT203I-25 p.40 | "25,000,000 ... 2,478,263 plus 10.9%" | CONFIRMED |
| ny.tableTiLimit | 111 | 2025 | 65,000 | 65,000 | IT203I-25 p.19 | "if line 37 is $65,000 or more, use the New York State tax rate schedule" | CONFIRMED |
| ny.worksheetAgi | 111 | 2025 | 107,650 | 107,650 | IT203I-25 p.19 | "Is line 32 ... $107,650 or less?" | CONFIRMED |
| ny.ws1 flatRate/start/stop/tiMax | 113 | 2025 | 0.055 / 107,650 / 157,650 / 161,550 | same | IT203I-25 p.41 worksheet 1 | "Multiply line 2 by 5.5% (0.055) (Stop: If the line 1 amount is $157,650 or more ...)" / "taxable income ... is $161,550 or less" | CONFIRMED |
| ny.wsHigh row 1 (161,550: rb 333, ib 807) | 115 | 2025 | 333 / 807 | same | IT203I-25 worksheet 2 | "Recapture Base amount 333 ... Incremental Benefit amount 807" | CONFIRMED |
| ny.wsHigh row 2 (323,200: 1,140 / 2,747) | 116 | 2025 | 1,140 / 2,747 | same | IT203I-25 worksheet 3 | "4 1,140 ... 5 2,747" | CONFIRMED |
| ny.wsHigh row 3 (2,155,350: 3,887 / 60,350) | 117 | 2025 | 3,887 / 60,350 | same | IT203I-25 worksheet 4 | "4 3,887 ... 5 60,350" | CONFIRMED |
| ny.wsHigh row 4 (5,000,000: 64,237 / 32,500) | 118 | 2025 | 64,237 / 32,500 | same | IT203I-25 worksheet 5 | "4 64,237 ... 5 32,500" | CONFIRMED |
| ny.phaseInWidth / ws6Agi / ws6Rate | 120 | 2025 | 50,000 / 25,000,000 / 0.109 | same | IT203I-25 worksheets 5, 6 | "Divide line 7 by $50,000" / "more than $25,000,000 ... Multiply line 1 by 10.9% (0.109)" | CONFIRMED |
| ny.stdDeduction | 121 | 2025 | 16,050 | 16,050 | IT203I-25 p.19 | "Married filing joint return ... 16,050" | CONFIRMED |
| ny.dependentExemption | 121 | 2025 | 1,000 | 1,000 | IT203I-25 line 35; NYTL616 | "The value of each New York State dependent exemption is $1,000." | CONFIRMED |
| ny.eicRate | 122 | 2025 | 0.30 | 30% | IT215-25 line 11; NYTL606(d) | "New York State earned income credit (NYS EIC) rate 30% (.30)" | CONFIRMED |
| ny.householdCredit (8 rows x 7 sizes + extra) | 126-135 | 2025 | as coded | identical | IT203I-25 p.20 table 2 | "7,000 ... 20,000 60 75 90 105 120 135 150 15" / "32,000 No credit is allowed" | CONFIRMED |
| ny.care.caps | 138 | 2025 | 3,000/6,000/7,500/8,500/9,000 | same | IT216-25 line 5; NYTL606(c)(1-b) | "3,000 if one qualifying person, 6,000 if two ... 9,000 if five or more" | CONFIRMED |
| ny.care.childAgeLimit | 138 | 2025 | 13 | 13 | IT216-25 ("13th birthday"); USC21 | qualifying person under 13 | CONFIRMED |
| ny.care.worksheet1PlanMax | 138 | 2025 | 5,000 | 5,000 (+ grace carryover) | IT216I-25 Worksheet 1 line 11 | "Enter $5,000 ... plus any amount entered on line 2" | CONFIRMED |
| ny.care.line10Table (16 rows) | 139-143 | 2025 | .35 to .20 | identical | IT216I-25 p.5 Table for line 10 | "$ - 15,000 * .35 ... 43,000 - No limit .20" | CONFIRMED |
| ny.care.limitationTable (154 rows) | 144-170 | 2025 | as coded | identical, 154/154 rows | IT216I-25 p.7 | "$ - 25,000* 1.100 ... 150,000 - No Limit 0.200" | CONFIRMED |
| ny.itemized.peaseThreshold / peaseRate / peaseMaxShare | 173 | 2025 | 408,850 / 0.03 / 0.80 | same | IT196I-25 line 40 worksheet | "Enter $408,850 if married filing jointly ... Multiply line 7 by 3% (.03) ... Multiply line 3 by 80% (.80)" | CONFIRMED |
| ny.itemized.ws3Threshold | 174 | 2025 | 200,000 | 200,000 | IT196I-25 Worksheet 3 line 2; NYTL615 | "excess of such individual's New York adjusted gross income over two hundred thousand dollars" (joint) | CONFIRMED |
| ny.itemized.charityPctLimit | 174 | 2025 | 0.60 | not used by any code path | n/a | parameter is defined but never read | CONFIRMED (unused) |
| nyItemized literals 100,000 / 475,000 / 525,000 / 1,000,000 / 10,000,000 / 0.25 / 0.50 / 50,000 | 506-514 | both | as coded | same | IT196I-25 lines 46-47, Worksheets 3-4 | "more than $525,000 but not more than $1,000,000, enter 50% (.50) of line 45 ... more than $10,000,000, enter 25% of line 19" | CONFIRMED |
| nyTableMidpoint bands 0-13, 13-25, 25-50, 50-100, then 50 | 419-425 | 2025 | as coded | same | NYTT25 ("$0 $13 ... 13 25 ... 25 50 ... 50 100 ... 100 150"); 250 parsed rows, 0 mismatches | table rows | CONFIRMED |
| ny.schedule (9 rows) | 263-273 | 2026 | 3.9%; 669/4.4%; 953/5.15%; 1,174/5.4%; 8,391/5.9%; 17,928/6.85%; 143,430/9.65%; 417,939/10.3%; 2,477,939/10.9% | same | A3009C Part B s1 (Tax Law 601(a)(1)(B)(vii)); NYTL601 | "Over $27,900 but not over $161,550 $1,174 plus 5.40% of excess over $27,900" | CONFIRMED |
| ny.worksheetAgi | 274 | 2026 | 107,650 | 107,650 | A3009C s8, 601(d-5)(1)(A) | "If New York adjusted gross income is greater than $107,650, but not over $25,000,000" | CONFIRMED |
| ny.tableTiLimit | 274 | 2026 | 65,000 | not published for 2026 | IT-203-I 2026 returns 404 | carried from 2025 | PROVISIONAL-2026-NY |
| ny.ws1 flatRate / tiMax | 276 | 2026 | 0.054 / 161,550 | 5.40% / bracket 27,900-161,550 | A3009C 601(d-5)(1)(A)(iv) | "the product of 5.40 percent and New York taxable income and the tax table computation" | PROVISIONAL-2026-NY (derived layout; see logic D) |
| ny.ws1 start / stop | 276 | 2026 | 107,650 / 157,650 | AGI minus 107,650, capped 50,000 | A3009C 601(d-5)(1)(A)(ii)-(iii) | "New York adjusted gross income minus $107,650 ... lesser of fifty thousand dollars" | CONFIRMED |
| ny.wsHigh row 1 | 278 | 2026 | 161,550: 333 / 807 | same | A3009C 601(d-5) table | "$161,550 $323,200 $333 $807" | CONFIRMED |
| ny.wsHigh row 2 | 279 | 2026 | 323,200: 1,140 / 3,071 | same | A3009C; NYTL601 | "$323,200 $2,155,350 $1,140 $3,071" | CONFIRMED |
| ny.wsHigh row 3 | 280 | 2026 | 2,155,350: 4,211 / 60,350 | same | A3009C; NYTL601 | "$2,155,350 $5,000,000 $4,211 $60,350" | CONFIRMED |
| ny.wsHigh row 4 | 281 | 2026 | 5,000,000: 64,561 / 32,500 | same | A3009C; NYTL601 | "$5,000,000 $25,000,000 $64,561 $32,500" | CONFIRMED |
| ny.phaseInWidth / ws6Agi / ws6Rate | 283 | 2026 | 50,000 / 25,000,000 / 0.109 | same | A3009C 601(d-5)(1)(A)(iii), (B) | "greater than twenty-five million dollars ... the product of 10.90 percent and New York taxable income" | CONFIRMED |
| ny.stdDeduction | 284 | 2026 | 16,050 | 2025 figure; 614(f) indexing frozen at 2013-2017 COLA | NYTL614(f); no 2026 form | "adjusted by the cost of living adjustment ... for tax years two thousand thirteen through two thousand seventeen" | PROVISIONAL-2026-NY |
| ny.dependentExemption | 284 | 2026 | 1,000 | 1,000 | NYTL616(a) | "a New York exemption of one thousand dollars for each exemption" | CONFIRMED |
| ny.eicRate | 285 | 2026 | 0.30 | 30% | NYTL606(d)(1) | "thirty percent for taxable years beginning in two thousand three and thereafter" | CONFIRMED |
| ny.householdCredit (copied from 2025) | 286, 310 | 2026 | 2025 table | no 2026 form | IT-203-I 2026 not published | carried from 2025 | PROVISIONAL-2026-NY |
| ny.care = null (no credit for nonresidents) | 287 | 2026 | none | 606(c) ends; (c-2) residents only | NYTL606(c)(1), (c-2)(2)(A) | "For taxable years beginning before January first, two thousand twenty-six" / "'Eligible taxpayer' shall mean a resident individual" | CONFIRMED |
| ny.itemized (408,850 / 0.03 / 0.80 / 200,000 / 0.60) | 289-290 | 2026 | 2025 values | no 2026 IT-196-I | IT-196-I 2026 not published | carried from 2025 | PROVISIONAL-2026-NY |
| ny.provisional flag | 291 | 2026 | true | n/a | n/a | n/a | PROVISIONAL-2026-NY |
| ny2026CharityUsesFederalFloor option default | 594 | 2026 | true | no NY guidance | none | design choice | PROVISIONAL-2026-NY |

### New Jersey

| Name in code | Line | Year | Code value | Source value | Source | Verbatim quote | Status |
|---|---|---|---|---|---|---|---|
| nj.schedule Table B (8 rows) | 179-188 | 2025 | 1.4%/0; 1.75%/70; 2.45%/420; 3.5%/1,154.50; 5.525%/2,775; 6.37%/4,042.50; 8.97%/17,042.50; 10.75%/34,842.50 | same | NJ1040I-25 p.63 Table B | "$ 70,000 $ 80,000 .035 = - $ 1,154.50" | CONFIRMED |
| nj.schedule Table B | 294, 311 | 2026 | copied from 2025 | identical | NJ1040I-26 p.63 Table B | "$ 70,000 $ 80,000 .035 = - $ 1,154.50" | CONFIRMED |
| NJ tax table cells (derived: round(schedule(floor(x/50)*50+25))) | 531-533 | both | 70,100-70,150 -> 1,300 (and 99 other rows in 70,000-80,000) | 70,100-70,150 -> 1,299 | NJ1040I-25 / NJ1040I-26 p.54 tax table | "70,100 70,150 2,382 1,299" | MISMATCH |
| nj.tableLimit / tableBand | 189, 295 | both | 100,000 / 50 | same | NJ1040I-25 p.54 | "income is $100,000 or more, you must use the Tax Rate Schedules" | CONFIRMED |
| nj.personalExemption | 190, 296 | both | 1,000 | 1,000 | NJ1040I-25 / -26 line 6 | "You can claim a $1,000 exemption for yourself and your" spouse | CONFIRMED |
| nj.dependentExemption | 190, 296 | both | 1,500 | 1,500 | NJ1040I-25 / -26 lines 10-11 | "You can claim a $1,500 exemption for each child ... each other dependent" | CONFIRMED |
| nj.collegeExemption / collegeAgeLimit | 190, 296 | both | 1,000 / 22 | same | NJ1040I-25 / -26 line 12 | "additional $1,000 exemption ... Student must be under age 22 on the last day of the tax year" | CONFIRMED |
| nj.propertyTaxMax | 191, 297 | both | 15,000 | 15,000 | NJ1040I-25 / -26 Worksheet H line 2 | "Enter $15,000" | CONFIRMED |
| nj.propertyTaxCredit / propertyBenefitMin | 191, 297 | both | 50 / 50 | 50 / 50 | Worksheet H line 8 / Worksheet I line 5 | "Is the line 7 amount $50 or more" / "Line 56 $50" | CONFIRMED |
| nj.filingThreshold | 191, 297 | both | 20,000 | 20,000 | NJ1040I-25 eligibility p.25; filing threshold p.3 | "Your income on line 29 is more than the filing threshold amount" / "$20,000 Married filing jointly" | CONFIRMED |
| nj.ctcMaxAge | 193, 298 | both | 5 | age 5 or younger | NJ1040I-25 / -26 line 65 | "each dependent who is age 5 or younger on the last day of the tax year" | CONFIRMED |
| nj.ctcTiers | 194-195 | 2025 | 1,000 / 800 / 600 / 400 / 200 at 30k/40k/50k/60k/80k | same | NJ1040I-25 line 65 | "$30,000 or less $1,000 ... $60,000 $80,000 $ 200" | CONFIRMED |
| nj.ctcTiers | 300-301 | 2026 | 1,250 / 1,000 / 750 / 500 / 250 | same | NJ1040I-26 line 65 | "$30,000 or less $ 1,250 ... $60,000 $80,000 $ 250" | CONFIRMED |
| nj.eitcRate | 196, 302 | both | 0.40 | 40% | NJ1040I-25 / -26 line 58 | "The NJEITC is 40% of the federal EIC." | CONFIRMED |
| nj.eitcNoChildFlat | 197 | 2025 | 260 | 260 | NJ1040I-25 line 58 | "If so, enter $260 on line 58." | CONFIRMED (value; see logic A for when it applies) |
| nj.eitcNoChildFlat | 303 | 2026 | 266 | 266 | NJ1040I-26 line 58 | "If so, enter $266 on line 58." | CONFIRMED (value; see logic A) |
| nj.careTiers | 199-200, 312 | both | 50/40/30/20/10% at 30k/60k/90k/120k/150k | same | NJ1040I-25 / -26 Worksheet J; NJCARE | "Over $120,000 but not over $150,000 10% ... Over $150,000 not eligible" | CONFIRMED |
| nj.cojDecimals | 201, 305 | both | 7 | seven decimal places | NJ1040I-25 COJ line 3 | "Carry your results to seven decimal places, rounding up if the seventh place is 5 or more" | CONFIRMED (see logic note on percent vs decimal) |

## Logic audit

### Federal

**Qualified Dividends and Capital Gain Tax Worksheet (lines 347-358, 945-952).** CONFIRMED. Every line matches I1040-25 p.38 and I1040-26D: line 3 "Enter the smaller of line 15 or line 16 of Schedule D. If either line 15 or line 16 is blank or a loss, enter -0-"; line 22 and 24 "If the amount ... is less than $100,000, use the Tax Table ... $100,000 or more, use the Tax Computation Worksheet"; line 25 "Enter the smaller of line 23 or line 24". Tax Table function verified cell by cell (2,062 rows per year, 0 mismatches).

**Schedule 8812 (lines 1008-1029).** CONFIRMED for Part I, Part II-A and the 3-or-more-children decision, with one discrepancy in Part II-B line 21:
- Lines 4-14, 16a-20 and the "On line 16b, is the amount $5,100 or more?" branch match S8812-25 / S8812-26 verbatim, including "If more than zero and not a multiple of $1,000, enter the next multiple of $1,000". Line 13 uses Credit Limit Worksheet A ("Enter the amount from line 18 ... Schedule 3, line 2"), which the code models as line 18 minus the Form 2441 credit. Line 24 = Form 1040 line 27a (EIC).
- **Discrepancy C (line 1022, S[21]).** Code: SS + Medicare + Additional Medicare *withheld*. I8812-25 Additional Medicare Tax and RRTA Tax Worksheet: "1. Enter the social security tax withheld ... 2. Enter the Medicare tax withheld (Form(s) W-2, box 6) ... These boxes include any Additional Medicare Tax withheld 3. Enter any amount from Form 8959, line 7 ... 5. Enter the Additional Medicare Tax withheld (Form 8959, line 22) 6. Subtract line 5 from line 4". So line 21 = SS + regular Medicare + Form 8959 line 7 (the liability), not the amount withheld. The two differ whenever one spouse is over $200,000 and joint wages differ from the $250,000 threshold pattern. Practical reach is nil: Part II-B only runs when line 20 (15% of earned income over $2,500) is below line 17, which needs very low wages, while Additional Medicare Tax needs wages over $200,000.

**Form 2441 with the 2026 rate schedule (lines 369-373, 986-1004, Part III 680-698, 989-993).** CONFIRMED for the rate function (boundaries checked: AGI 43,000 gives .36 in 2026 and .21 in 2025; 43,001 gives .35 and .20; 2026 150,001 gives .34, 206,000 gives .21, 206,001 gives .20; all match I2441-26D "2026 Phaseout Schedule" and F2441-25 line 8). Part III lines 12-31 match F2441-25 page 2 line by line ("25 Excluded benefits ... enter the smaller of line 20 or line 21"; "30 ... Don't include in column (d) any benefits shown on line 28"). Lines 18-19 use box 1 wages, matching I2441-25: "for purposes of lines 18 and 19, earned income doesn't include any dependent care benefits shown on line 12".
- **Discrepancy B (lines 998-999, C[4], C[5]).** Code uses each spouse's W-2 box 1 without Form 1040 line 1e (the contract rule at the time; spec: Federal rules, Form 2441 Part II now uses line 1z including line 26). I2441-25 lines 4 and 5: "Earned income for figuring the credit generally includes ... 1. The amount shown on Form 1040, 1040-SR, or 1040-NR, line 1z". Line 1z includes line 1e (taxable dependent care benefits from Form 2441 line 26). When the FSA spouse has taxable benefits and that spouse's earned income is the smallest of lines 3-5, the code understates line 6 by up to the line 26 amount.

**Form 6251 (lines 955-982).** CONFIRMED. Line 1b "Subtract line 1a from Form 1040 ... line 11b (if less than zero, enter as a negative amount)" = AGI minus line 14 (which includes 12f in 2026, F1040-26 "14 Add lines 12e, 12f, 13a, and 13b"); line 2a "If filing Schedule A ... taxes from Schedule A, line 7; otherwise ... line 12e"; Exemption Worksheet lines 1-6 per year (25% in 2025, 50% in 2026); Part III lines 12-40 including "If lines 32 and 12 are the same, skip lines 33 through 37" and lines 35-37 skipped because line 14 (unrecaptured section 1250 gain) is zero; lines 20 and 27 = QDCGT line 5.

**2026 Schedule A charitable floor and overall itemized limitation (lines 760-763, 929-936).** CONFIRMED. ISA-26D Charitable Contribution Limitation Worksheet: "6. Multiply line 5 by 0.5% (0.005) ... 7. Subtract line 6 from line 4 ... If zero or less, enter -0-". Itemized Deduction Worksheet line 18: "4. Subtract line 3 from line 2 ... 5. Enter $768,700 ... 7. Enter the smaller of line 1 or line 6 8. Multiply line 7 by 5.4% (0.054) 9. ... Subtract line 8 from line 1". The 5.4% is the IRS rounding of the statutory 2/37 in USC68(a); the code follows the form. Note: the draft FSA-26D line 13 says "line 6 of the Charitable Contribution Limitation Worksheet" while ISA-26D says line 7; the code follows line 7 (the post-floor amount), which is the only reading consistent with "This is your 0.5% floor" on line 6. Form 8960 line 9b section 68 share (lines 1040-1046) matches I8960-26D "10. Divide line 6 by line 7 ... (rounded to at least three places) 11. Multiply line 9 by line 10 12. Subtract line 11 from line 6".

**SALT cap phase-down (lines 361-366).** CONFIRMED against ISA-25 and ISA-26D State and Local Tax Deduction Worksheet: "If ... line 5d is $10,000 ... or less, enter the amount from Schedule A, line 5d"; "7. Multiply line 6 by 30% (0.30) 8. Subtract line 7 from line 1 9. Enter the larger of the amount on line 8 or $10,000 10. ... Enter the smaller of the amount on line 9 ... or the amount from Schedule A, line 5d".

### New York

**Tax computation worksheets (recapture), 2025 (lines 429-451).** CONFIRMED for every MFJ AGI range against IT203I-25 pp.41-42: worksheet 1 (AGI over 107,650, TI 161,550 or less; 5.5% flat, stop at 157,650; "Divide line 6 by $50,000 and round the result to the fourth decimal place"; "Add lines 4 and 8"); worksheets 2-5 ("Enter the lesser of line 6 or $50,000 ... Add lines 3, 4, and 9", with the recapture base and incremental benefit pairs in the table above); worksheet 6 ("more than $25,000,000 ... Multiply line 1 by 10.9%"). Worksheet selection by TI band is correct because TI never exceeds NYAGI.

**Tax computation worksheets, 2026 (provisional).** Worksheets 2-6 CONFIRMED against 601(d-5) (A3009C s8, codified in NYTL601): same recapture base and incremental benefit by TI band, applicable amount = NYAGI minus the band floor, "phase-in fraction ... lesser of fifty thousand dollars or the applicable amount", "supplemental tax due shall equal the sum of the recapture base and the product of (i) the incremental benefit and (ii) the phase-in fraction". The 4-decimal rounding of the fraction is carried from the 2025 form (statute is silent).
- **Discrepancy D (worksheet 1, TI 27,900 to 161,550).** Statute: "Greater than $27,900 Not over $161,550 Recapture Base $0 Incremental Benefit $333". Code uses the 2025 flat-rate layout (5.4% x TI minus schedule tax, times the fraction), which equals 1,506.60 - 1,174 = $332.60 times the fraction, $0.40 less than the statute at full phase-in. Effect is at most $1 after rounding. For TI under $27,900 the code matches the statute's proviso ("the difference between the product of 5.40 percent and New York taxable income and the tax table computation ... multiplied by a fraction"). The 2025 form makes the same simplification relative to its statute, so the code may well match the 2026 form once published; stays PROVISIONAL.

**IT-203 income percentage and order of credits (lines 800-876).** CONFIRMED. IT203-25: "38 New York State tax ... 39 household credit ... 40 Subtract line 39 from line 38 ... 41 child and dependent care credit ... 42 Subtract line 41 from line 40 ... 43 earned income credit ... 44 Base tax ... 45 Income percentage ... Round result to 4 decimal places ... 46 Allocated New York State tax (multiply line 44 by the decimal on line 45)". IT203I-25 line 45: "If the amount on line 31 in either the Federal amount column or New York State amount column is zero or less, enter 0" and "the income percentage will be more than 100%" (no cap). IT-215 lines 10-16 and Worksheet B ("1 New York State tax (from ... Form IT-203, line 38)"; "16 ... subtract line 15 from line 12") and IT216-25 lines 3a-14, Worksheet 1 lines 1-16 match the code; IT216I-25 "Nonresidents: Enter the line 14 amount on Form IT-203, line 41".

**IT-196 limitation worksheets (lines 481-520).** CONFIRMED. Line 40 worksheet (IT196I-25 p.18): "4 Multiply line 3 by 80% (.80) ... 6 Enter $408,850 ... 8 Multiply line 7 by 3% (.03) 9 Enter the smaller of line 4 or line 8 10 ... Subtract line 9 from line 1". Line 41 Worksheet 2: "3 Divide line 1 by line 2 and round to the fourth decimal place 4 Amount of subtraction adjustment A ... 7 Multiply line 6 by line 3 8 Subtract line 7 from line 6". Line 41 below the threshold = adjustment A (line 5, from Schedule A line 5a: "enter the applicable amounts from federal Schedule A, lines 5a, 5b, and 5c"). Line 46 Worksheets 3 and 4 and line 47 bands match (see literal row above).

### New Jersey

**Schedule NJ-COJ and Worksheet I (lines 537-577).** CONFIRMED. NJCOJ-25: "(The amount on line 1 cannot exceed the amount on line 2.)"; "8. Allowable Credit (Multiply line 7 by line 3)"; "Credit Allowed. Enter the lesser of line 8 or box 9a. This amount cannot exceed your New Jersey tax on line 43". Worksheet I: "3. Balance of Tax Due. Subtract line 2 from line 1 in each column 4. Subtract line 3, column A from line 3, column B 5. Is the line 4 amount $50 or more". Box 9a reduction when line 1 is capped matches "If you adjusted the income on line 1 of this schedule, enter only the tax paid on the adjusted amount".
- Note (not counted as a discrepancy): NJ1040I-25 says "enter the percentage on line 3. Carry your results to seven decimal places"; the form prints a "%" box. The code rounds the fraction to 7 places (5 places of percent). The difference is below $0.01 on any realistic tax.

**NJ tax table (lines 530-533).** **Discrepancy E (MISMATCH).** The code builds table cells as round-half-up of the Table B schedule at the band midpoint. Table B's 70,000-80,000 row subtracts $1,154.50, but the official tax table for that band is built from the cumulative brackets ($1,295 + 3.5% of the excess over $70,000, i.e. a subtraction of $1,155). Result: 100 of the 200 rows from 70,000 to 79,999 (midpoint fractions .625 and .875) are $1 higher than the published table in both 2025 and 2026, for example "70,100 70,150 ... 1,299" vs engine 1,300. All 1,800 other rows match. Taxable income of $100,000 or more uses the schedule directly and is unaffected.

**NJ child tax credit tiers (lines 912-913).** CONFIRMED for both years (amounts above; "If your taxable income is $80,000 or less ... each dependent who is age 5 or younger"; line 1 = NJ-1040 line 42).

**NJ child care credit tiers (lines 910-911).** CONFIRMED. Worksheet J: "1. Enter your federal credit for child and dependent care expenses ... 3. Enter the percentage below based on the amount on line 2 ... 4. Multiply line 1 by the percentage". Code feeds the federal credit allowed (Form 2441 line 11); NJCARE: "a percentage of the taxpayer's federal child and dependent care credit".

**NJ earned income tax credit (lines 906-909).** **Discrepancy A.** Code: if federal EIC > 0 and no qualifying child, line 58 = $260 (2025) / $266 (2026). NJ1040I-25 line 58: "If you claimed and were allowed a federal earned income credit (EIC), enter 40% of your federal EIC amount." The flat amount applies only to people who did not get a federal EIC because of age: "If you were at least 18 years old, you may be eligible for an NJEITC even if you did not meet the age requirement for a federal EIC ... You met all federal EIC requirements except the age requirement ... If so, enter $260". The engine assumes spouses aged 25-64 (spec: Scope and what is not covered), so they meet the federal age test and the correct amount is 40% of the federal EIC. The code overstates the credit whenever the no-child federal EIC is below its maximum (for example federal EIC $300 gives $120, not $260).

## What could not be reached

- paidfamilyleave.ny.gov returned 403 to curl; both PFL pages were read with WebFetch instead (values confirmed).
- Not yet published (404 on tax.ny.gov): IT-203-I 2026, IT-216-I 2026, NY tax tables 2026, IT-196-I 2026. Rows depending on them are PROVISIONAL-2026-NY.
- nysenate.gov law pages returned 403; the same sections were read from legislation.nysenate.gov PDFs.
- 2026 federal Form 2441, 6251, Schedule A, 8960 and the 1040 instructions are IRS drafts (irs-dft), not final.
