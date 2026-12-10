# Parameter audit 2026-12-10: calculator values against the new research files (married filing jointly)

Audited 2026-12-10. Read-only: no engine, reference or doc file was changed.

Compared: every 2026 married-filing-jointly value and rule the calculator uses (`PARAMS[2026]` and the related code in `src/engine.js`; `PARAMS[2026]`, `COMMON` and inline constants in `tests/reference/ref.py`) against what the research files written today establish:

- `docs/research/14-federal-filing-statuses.md` (R14)
- `docs/research/15-new-jersey-filing-statuses.md` (R15)
- `docs/research/16-new-york-nonresident-filing-statuses.md` (R16)
- `docs/research/18-new-york-resident.md` (R18)
- `docs/research/19-new-york-city-and-yonkers.md` (R19)
- `docs/research/20-new-jersey-nonresident.md` (R20)

2025 values were spot-checked wherever a new file restates a joint value.

Source numbers such as "R16 S8" mean research file 16, source 8.

Verdicts:

- **match**: engine, reference and research agree.
- **differs**: engine or reference disagrees with the research.
- **confirms**: the new source confirms a value that the 2026-12-09 audit (`tests/audit/parameter-audit-recheck.md`) listed as COULD NOT CONFIRM.
- **still unconfirmed**: no official 2026 document states the value yet.

## Result

| Scope | Rows | match | differs | confirms | still unconfirmed |
|---|---|---|---|---|---|
| 2026 federal | 23 | 23 | 0 | 0 | 0 |
| 2026 payroll (NJ, NY) | 4 | 4 | 0 | 0 | 0 |
| 2026 New Jersey | 10 | 10 | 0 | 0 | 0 |
| 2026 New York | 17 | 9 | 0 | 4 | 4 |
| 2025 spot checks | 24 | 24 | 0 | 0 | 0 |
| **Total** | **78** | **70** | **0** | **4** | **4** |

No value differs, so no official source had to be reopened to rule out a research error, and no dollar effect from a differing value applies. Separately, the key new source was checked first-hand: the 2026 IT-2105-I (https://www.tax.ny.gov/pdf/2026/inc/it2105i_2026.pdf, HTTP 200 today, 14 pages, every page headed "IT-2105-I (2026)"). It was downloaded and its text extracted. Every New York value marked "confirms" below was read in that extracted text, not taken from the research quote.

### The seven New York 2026 values the 2026-12-09 audit could not confirm

| Value (`PARAMS[2026].ny`) | Engine | Now | Evidence |
|---|---|---|---|
| `ws1.flatRate` / `ws1.tiMax` | 0.054 / 161,550 | **Confirmed** | IT-2105-I (2026) p.3, MFJ worksheet: "your taxable income is $161,550 or less ... 3. Multiply line 2 by 5.40% (0.0540) (Stop: If the line 1 amount is $157,650 or more ...)"; line 4 is the "New York State tax on the line 2 amount from the New York State tax rates", line 6 is "the excess of line 1 over $107,650". This is exactly the engine's layout. It settles the open point "$332.60 (layout) vs $333 (statute)" in the engine's favor. |
| `stdDeduction` | 16,050 | **Confirmed** | IT-2105-I (2026) p.2: "Married filing joint return ... 16,050" (R16 S8) |
| `householdCredit` (copied from 2025) | 2025 table 2 | **Confirmed at statute level** | Tax Law 606(b)(2)(B) current text (revision 2026-10-23) gives the same amounts: $90 / 75 / 65 / 60 plus $15 per exemption over one, then $60 / 50 plus $10, then $40 / 20 plus $5, no credit over $32,000. Chapter 59 of 2026 does not amend 606(b) (R16 S16, S10; R18 line 328). The 2026 IT-203-I table itself is not published. |
| `itemized` (408,850 / 0.03 / 0.80 / 200,000) | 2025 values | **Partly confirmed** | The New York AGI bands are fixed in statute: 200,000 for joint filers in 615(f)(1)(B), and 475,000 in 615(f)(2). The 50% and 25% gift rules above 1,000,000 and 10,000,000 in 615(g) are kept for 2026 by Chapter 59 of 2026 Part C (R16 S15, S10; R18 line 326). The federal-AGI overall limitation (408,850, 3%, 80%) is still unconfirmed: no 2026 IT-196-I, and no statute derivation was found (R16 open question 4, R18 line 581). |
| `tableTiLimit` | 65,000 | **Still unconfirmed** | The 2026 tax table is not published (HTTP 404, R16 S26). IT-2105-I says only "If your NYAGI is $107,650 or less, compute your New York State tax ... using the New York State tax rates on page 10". That is estimated-tax guidance and says nothing about the return's table. |
| `giftsFollowFederalFloorOption` (default off) | option, off | **Still unconfirmed** | Chapter 59 of 2026 Part C ("retaining the deductibility of certain charitable contributions") keeps the 615(g) 50% and 25% rules and adds a rule on revoked exemptions. It does not address the federal 0.5% floor (R18 lines 326, 974). The 2026 IT-196-I is not published. |
| `provisional` | true | **Still unconfirmed, flag correct** | The 2026 IT-203-I, IT-203, IT-196-I, IT-216-I and tax table all still return 404 (R16 S26, R18 Answer 8). Keep `true`. |

Net: 3 of the 7 are now confirmed: the first-worksheet layout, the standard deduction and the household credit (that last one by statute). One more is confirmed in part: the itemized New York AGI bands. Three remain unconfirmed: the tax table threshold and method, the gift floor option, and the provisional flag.

## 2026 New York (IT-203)

| # | Item | Engine (`src/engine.js`) | Reference (`tests/reference/ref.py`) | New research (source) | Verdict |
|---|---|---|---|---|---|
| N1 | Rate schedule MFJ | 3.9%; 669 + 4.4% over 17,150; 953 + 5.15% over 23,600; 1,174 + 5.4% over 27,900; 8,391 + 5.9% over 161,550; 17,928 + 6.85% over 323,200; 143,430 + 9.65% over 2,155,350; 417,939 + 10.3% over 5,000,000; 2,477,939 + 10.9% over 25,000,000 | `ny_rates` / `ny_bases` / `NY_THRESH` identical | Same (R16 S8 p.10, S9; R18 table). Also read first-hand in IT-2105-I p.10. | match |
| N2 | Worksheet switch (NYAGI over) | `worksheetAgi` 107,650 | `ny_agi_ws_limit` 107,650 | "If your NYAGI is more than $107,650 ... use the correct tax computation worksheet" (R16 S8) | match |
| N3 | Tax table vs rate schedule threshold, table method | `tableTiLimit` 65,000; midpoint with unrounded running sums | `ny_table_limit` 65,000; same method | 2026 table not published (R16 S26). Method assumed, not verified (R16 open question 1). | still unconfirmed |
| N4 | First worksheet (WS1) flat rate and taxable income ceiling | `ws1.flatRate` 0.054, `tiMax` 161,550 | `ny_ws1_rate` 0.054; `ti <= 161550` | 5.40%, "taxable income is $161,550 or less" (R16 S8; first-hand read) | confirms |
| N5 | WS1 start, stop, phase-in width | 107,650 / 157,650 / 50,000 | 107,650 / 157,650 / 50,000 | Same (R16 S8 WS1) | match |
| N6 | Recapture worksheets 2 to 5 (base / benefit) | 333 / 807; 1,140 / 3,071; 4,211 / 60,350; 64,561 / 32,500 | `ny_ws` identical | Same, now printed on a 2026 form (R16 S8; first-hand read: "807 333", "3,071 1,140", "60,350 4,211", "32,500 64,561") | match |
| N7 | Worksheet 6 | NYAGI over 25,000,000: TI x 10.9% | same | Same (R16 S8) | match |
| N8 | Standard deduction | 16,050 | `ny_std` 16,050 | 16,050 (R16 S8 p.2; R18 S21) | confirms |
| N9 | Dependent exemption | 1,000 | `ny_dep_exemption` 1,000 | "Multiply $1,000 by the number of dependents" (R16 S8, first-hand) | match |
| N10 | IT-196 overall limitation (federal AGI over) | 408,850; 3%; 80% | `ny_pease_threshold` 408,850; 0.03; 0.80 inline | Not published for 2026 (R16 open question 4) | still unconfirmed |
| N11 | IT-196 line 46 and 47 bands | 200,000 (worksheet 3), 475,000 / 525,000, 1,000,000 (50% of gifts), 10,000,000 (25%) | same constants inline | 615(f)(1)(B) 200,000 MFJ, 615(f)(2) 475,000; 615(g) kept for 2026 by Chapter 59 of 2026 Part C (R16 S15, S10; R18 line 326) | confirms |
| N12 | Household credit table 2, size = dependents + 2 | 2025 table, `deps + 2` | `NY_HOUSEHOLD`, `len(deps) + 2` | 606(b)(2)(B) unchanged, same amounts (R16 S16, section 4) | confirms |
| N13 | IT-215 rate | 0.30 | `ny_eic_rate` 0.30 | "thirty percent for taxable years beginning in two thousand three and thereafter" (R16 S16 606(d)) | match |
| N14 | IT-215 reduction | minus smaller of household credit and Worksheet B line 5 | `min(wsb5, household_credit)` | Same (R16 section 5, implementation note 9) | match |
| N15 | IT-216 for a nonresident | `care: null` (none) | `ny_care_credit: False` | None: 606(c)(1) ends "before January first, two thousand twenty-six"; 606(c-2) is for "a resident individual" (R16 S10, S16). See note A. | match |
| N16 | NY gifts and the federal 0.5% floor | option, default off | option, default off | Not addressed by Chapter 59 of 2026 Part C; no 2026 IT-196-I (R18 open question 12) | still unconfirmed |
| N17 | `provisional` flag | true | n/a | 2026 IT-203-I, IT-196-I, IT-216-I, tax table: 404 (R16 S26) | still unconfirmed (flag correct) |

Note A. IT-2105-I (2026) line 14, read first-hand, says: "Nonresidents and part-year residents enter any estimated child and dependent care credit, household credit, and earned income credit as if you were a New York State resident." That conflicts with the statute, which limits the 2026 credit to residents. R16 (open question 5) keeps the statute. That is right for a filed return: an estimated-tax instruction cannot widen 606(c-2). Recheck when the 2026 IT-216-I is published. The dollar effect cannot be computed: the engine has no model of the new 606(c-2) credit, and the phase-down reading is itself unsettled (R18 open question 2).

Note B. The size of the table-method risk in N3 was measured with `node -e` against `src/engine.js` (no file changed). For every taxable income from 0 to 64,999, 2026 table emulation was compared with the rounded rate schedule. They differ by at most $2 on line 38, at taxable income 17,298, and differ at all on 37,849 of the 65,000 dollars. Line 46 is that amount times the New York income percentage, so the effect on New York tax is $2 or less.

## 2026 federal

| # | Item | Engine | Reference | New research (R14) | Verdict |
|---|---|---|---|---|---|
| F1 | MFJ brackets (starts) | 24,800 / 100,800 / 211,400 / 403,550 / 512,450 / 768,700; bases 2,480 / 11,600 / 35,932 / 82,048 / 116,896 / 206,583.50 | same | Table 1 (S2 Table 1); bases recomputed here | match |
| F2 | Tax computation worksheet | 12% 496.00; 22% 10,576; 24% 14,804; 32% 47,088; 35% 62,461.50; 37% 77,835.50 | same | Table 2 (S8, Pub 1040 2026 final) | match |
| F3 | Tax Table below | 100,000 | 100,000 | Table 2 | match |
| F4 | Standard deduction | 32,200 | 32,200 | Table 3 (S2 4.14, S6 final form) | match |
| F5 | Capital gain breakpoints | 98,900 / 613,700 | same | Table 4 | match |
| F6 | Child tax credit, other dependent, phase-out | 2,200; 500; 400,000; 5% per 1,000 | same | Table 6 (S11 final) | match |
| F7 | Refundable child credit | 1,700; 2,500; 15% | same | Table 6 | match |
| F8 | SALT cap, threshold, floor, rate | 40,400; 505,000; 10,000; 30% | same | Table 5 (S10 draft, S30 statute) | match |
| F9 | AMT exemption and phase-out | 140,200; over 1,000,000 at 50% | same | Table 9 | match |
| F10 | AMT 28% start and subtraction | 244,500; 4,890 | same | Table 9 | match |
| F11 | 2026 donation floor | 0.5% of AGI | 0.005 | Table 5 (S3 statute, S10 draft) | match |
| F12 | 2026 itemized limitation | over 768,700 at 5.4% | same | Table 5 | match |
| F13 | Non-itemizer gift deduction | 2,000 | 2,000 | Table 5 (S3, S6 line 12f) | match |
| F14 | Cash gift limit | 60% of AGI | 0.60 | Table 5 | match |
| F15 | Dependent care FSA limit | 7,500 | 7,500 | Table 7 (S3, S13 draft) | match |
| F16 | Form 2441 percentage | 50% minus 1 point per 2,000 over 15,000 (floor 35%), minus 1 point per 4,000 over 150,000 (floor 20%) | same | Table 7: "35% from 43,000 to 150,000; minus 1 point per 4,000 over 150,000; 20% over 206,000" | match |
| F17 | Form 2441 expense caps | 3,000 / 6,000 | same | Table 7 | match |
| F18 | EIC amounts MFJ (0 / 1 / 2 / 3+ children) | max 664 / 4,427 / 7,316 / 8,231; earned 8,680 / 13,020 / 18,290 / 18,290; start 18,140 / 31,160 x3; end 26,820 / 58,863 / 65,899 / 70,244 | same | Table 8 (S2, S22 Pub 596 2026 final) | match |
| F19 | EIC credit and phase-out rates | 7.65 / 34 / 40 / 45; 7.65 / 15.98 / 21.06 / 21.06 | same | Table 8 (S27) | match |
| F20 | EIC investment income limit | 12,200 | 12,200 | Table 8 | match |
| F21 | Net investment income tax | 3.8% over 250,000 | same | Table 10 | match |
| F22 | Additional Medicare | 0.9% over 250,000; withholding over 200,000 per employer | same | Table 10 | match |
| F23 | HSA limits | 4,400 / 8,750; catch-up 1,000 | same | Table 11 (S18) | match |

## 2026 payroll

| # | Item | Engine | Reference | New research | Verdict |
|---|---|---|---|---|---|
| P1 | NJ UI / WF worker rates, base | 0.3825% / 0.0425%; 44,800 | same | R20 S19 (NJDOL rate page), section 7 | match |
| P2 | NJ TDI / FLI worker rates, base | 0.19% / 0.23%; 171,100 | same | R20 S19; cross-check with NJ-2450 (2026) maxima 325.09 / 393.53 (R20 S20) | match |
| P3 | NY disability | 0.5%, max 31.20 a year | same | "0.5% of wages, at most $0.60 a week" (R18 section 6) | match |
| P4 | NY paid family leave | 0.432%, max 411.91 | same | R18 section 6 | match |

## 2026 New Jersey (NJ-1040)

| # | Item | Engine | Reference | New research (R15, R20) | Verdict |
|---|---|---|---|---|---|
| J1 | Rate schedule (Table B) | 1.4% / 1.75% over 20,000 / 2.45% over 50,000 / 3.5% over 70,000 / 5.525% over 80,000 / 6.37% over 150,000 / 8.97% over 500,000 / 10.75% over 1,000,000 | same | R15 table 2 (2025 = 2026) | match |
| J2 | Tax Table use and cell rule | below 100,000; $50 rows; 70,000 to 80,000 rows follow the cumulative brackets | same | R15 table 2 and C1 (Table B midpoint except the 70,000 to 80,000 rows) | match |
| J3 | Exemptions | self 1,000, spouse 1,000, dependent 1,500, student under 22 +1,000 | same | R15 table 4 | match |
| J4 | No-tax threshold | 20,000 or less | 20,000 | R15 table 3 | match |
| J5 | Property tax deduction and credit | cap 15,000; credit 50; needs line 29 over 20,000; deduction when the saving is 50 or more | same | R15 table 5, implementation note 6 | match |
| J6 | NJ child tax credit tiers | 1,250 / 1,000 / 750 / 500 / 250 at 30,000 / 40,000 / 50,000 / 60,000 / 80,000 | same | R15 table 7; P.L.2026 c.26 (R15 S11) | match |
| J7 | NJ child tax credit age and limit | age 5 or younger; taxable income 80,000 or less | `age <= 5`; 80,000 | "has not attained the age of six"; "$80,000 or less" (R15 S11) | match |
| J8 | NJ earned income credit | 40% of federal EIC | 0.40 | R15 table 7. The $266 no-child amount applies only to a filer who fails the federal age test, which the calculator's assumed ages (25 to 64) exclude. | match |
| J9 | NJ child and dependent care credit bands | 50 / 40 / 30 / 20 / 10% to 30,000 / 60,000 / 90,000 / 120,000 / 150,000 | same | R15 table 7, S12 | match |
| J10 | NJ-COJ ratio | 7 decimals | 7 | R15 table 6 | match |

## 2025 spot checks (joint values restated in the new files)

| # | Item | Engine and reference | New research | Verdict |
|---|---|---|---|---|
| S1 | Federal brackets | 23,850 / 96,950 / 206,700 / 394,600 / 501,050 / 751,600 | R14 Table 1 | match |
| S2 | Federal tax computation worksheet | 10,172 / 14,306 / 45,874 / 60,905.50 / 75,937.50 | R14 Table 2 | match |
| S3 | Federal standard deduction | 31,500 | R14 Table 3 | match |
| S4 | Capital gain breakpoints | 96,700 / 600,050 | R14 Table 4 | match |
| S5 | Child tax credit | 2,200; 400,000 | R14 Table 6 | match |
| S6 | SALT | 40,000; 500,000; floor 10,000 | R14 Table 5 | match |
| S7 | AMT | 137,000; 1,252,700 at 25%; 239,100; 4,782 | R14 Table 9 | match |
| S8 | EIC MFJ | max 649 / 4,328 / 7,152 / 8,046; end 26,214 / 57,554 / 64,430 / 68,675; investment 11,950 | R14 Table 8 | match |
| S9 | Dependent care FSA | 5,000 | R14 Table 7 | match |
| S10 | Form 2441 percentage | 35% minus 1 point per 2,000 over 15,000, floor 20% | R14 Table 7 | match |
| S11 | NY rate schedule MFJ | 4% / 686 + 4.5% / 976 + 5.25% / 1,202 + 5.5% / 8,553 + 6% / 18,252 + 6.85% / 143,754 + 9.65% / 418,263 + 10.3% / 2,478,263 + 10.9% | R18 S2; R16 section 2.2 | match |
| S12 | NY tax table method MFJ | midpoint with unrounded running sums | R16 S3: "MFJ column: midpoint with unrounded running sums ... 0 mismatches. Published base 976: 22 mismatches" | match |
| S13 | NY WS1 | 5.5%, stop 157,650 | R18 S2 | match |
| S14 | NY worksheets 2 to 5 | 333 / 807; 1,140 / 2,747; 3,887 / 60,350; 64,237 / 32,500 | R18 section 3 table | match |
| S15 | NY standard deduction | 16,050 | R16 S1 | match |
| S16 | NY dependent exemption | 1,000 | R16 S1 | match |
| S17 | NY household credit table 2 | as coded | R16 S1 (full table quoted) | match |
| S18 | IT-196 overall limitation | 408,850; 3%; 80% | R16 S4 p.18 | match |
| S19 | IT-196 worksheet 3 start | 200,000 | R16 S4 p.20 | match |
| S20 | IT-216 caps and FSA maximum | 3,000 / 6,000 / 7,500 / 8,500 / 9,000; 5,000 | R16 S6 | match |
| S21 | IT-215 | 30%; investment limit 11,950 | R16 S5 | match |
| S22 | NJ child tax credit | 1,000 / 800 / 600 / 400 / 200 | R15 table 7, S11 | match |
| S23 | NJ payroll | UI 0.3825%, WF 0.0425% on 43,300; TDI 0.23%, FLI 0.33% on 165,400 | R20 S19 | match |
| S24 | NY paid family leave | 0.388%, max 354.53 | R18 section 6 | match |

## Findings outside the value comparison

1. R18 section 3 still says 2026 worksheet constants come "from the enacted statute ... because no 2026 form exists", and calls the 2026 worksheet layout "derived by analogy". R16 S8 found the published 2026 IT-2105-I, which prints those worksheets. R18 is stale on this point. Its numbers agree, so no value is affected.
2. The engine comment on `PARAMS[2026].ny.ws1` ("mapped onto the 2025 worksheet layout (derived)") and the reference comment on `ny_ws1_rate` / `ny_ws` can now cite IT-2105-I (2026). Some docs still list seven unconfirmed New York 2026 values: `docs/verification.md` (Latest results row "Source audit", and "What no outside tool can check") and `docs/decisions.md` (Open questions). Per the table above, three of the seven are now confirmed and one is confirmed in part. `PARAMS[2026].ny.provisional` should stay `true`.
3. R19 (New York City and Yonkers) adds no value the calculator uses. A New York State nonresident owes no New York City tax on wages (R16 S22, S23). The Yonkers nonresident earnings tax is not modeled, so it was not compared.
4. R14 open question 10: some URLs in `docs/sources.md` that used to serve the 2025 IRS forms (F1040-25, F8960, P596) now serve the 2026 editions. Citations should be repointed to the irs-prior copies.
