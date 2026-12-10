# Research index

The research files are the evidence: quoted official text plus URLs, fetched 2026-12-09. They are long (about 450 KB in all). Find the file and heading here, then read only that section. `docs/spec.md` holds the rules as decided; the research holds why. Document ids are listed in `docs/sources.md`.

Most files cover tax years 2025 and 2026. Some also quote 2024 editions; the calculator no longer covers 2024. Files 01 to 09 end with `UNVERIFIED`, `AMBIGUITIES / DECISIONS` and `TEST CASES` sections; the test cases feed `tests/vectors.test.js`.

| File | Size | Years | Questions it answers |
|---|---|---|---|
| `01-federal-income-tax.md` | 38 KB | 2025, 2026 | Federal brackets, Tax Table vs worksheet, standard deduction, child credits, SALT cap and phase-down, 2026 itemized limit, OBBBA deductions, box 1 wages, EITC and care credit parameters, AMT, NIIT |
| `02-payroll-taxes.md` | 24 KB | 2025, 2026 | Social Security, Medicare, Additional Medicare, NJ UI/WF/TDI/FLI, NY SDI and PFL, which state's contributions apply, NJ-2450 excess credit, federal deductibility, local payroll taxes |
| `03-new-york-nonresident.md` | 48 KB | 2025, 2026 | IT-203 line flow, NY rate schedule, recapture worksheets, standard deduction, IT-196 itemized, credits a nonresident can take, NYC and Yonkers, NY-source wages and convenience rule, 2026 status (no forms yet) |
| `04-new-jersey-resident.md` | 38 KB | 2025, 2026 | NJ-1040 line flow, NJ Table B rates, exemptions, property tax deduction or credit, family credits, Schedule NJ-COJ credit for NY tax, GIT-3W examples, rounding |
| `05-charitable-donations.md` | 40 KB | 2025, 2026 | Federal donation deduction (60% limit, 2026 0.5% floor, non-itemizer deduction), NY IT-196 donations, NJ (no deduction), worked examples |
| `06-calculators-and-verification.md` | 33 KB | 2025, 2026 | Survey of public calculators, which outside tools can check what (OpenTaxSolver via tenforty, PolicyEngine-US, Tax-Calculator), official test vectors, verification plan, gaps no tool covers |
| `07-investment-income-and-amt.md` | 52 KB | 2025, 2026 | Interest, dividends, capital gains and losses, QDCGT worksheet, NIIT, AMT, how NY and NJ tax investment income, NJ-COJ with investment income |
| `08-childcare-and-open-items.md` | 38 KB | 2025, 2026 | Federal Form 2441, dependent care FSA, NY IT-216, NJ care credit, worked examples; Part 2 closes open items from 01-06 |
| `09-eitc-and-implementation-gaps.md` | 44 KB | 2025, 2026 | Federal EIC tables, NY IT-216 and IT-215 for a nonresident, state payroll wage bases, Form 6251 line 2a 2026, NJ EITC with no child, IT-196 lines, Form 8960 line 9b, NJ property tax eligibility, Form 2441 Part III |
| `11-donation-credit-laws.md` | 16 KB | 2025, 2026, 2027 | Is there a credit (not a deduction) for donating: federal scholarship credit (2027+), NJ local charitable funds, NY IT-228 credit, bills |
| `12-hsa.md` | 52 KB | 2025, 2026 (2024 also quoted) | HSA limits, federal income and payroll treatment, NJ and NY treatment, NJ-COJ, excess contributions, OBBBA eligibility changes, pre-tax clamp order |
| `13-nj-low-income-threshold.md` | 15 KB | 2025, 2026 (2024 also quoted) | NJ tax is zero when NJ gross income is $20,000 or less (MFJ), the cliff, rule for a programmer |
| `06-oracle-sample-2025.csv`, `06-oracle-sample-2026.csv` | 3 KB, 2 KB | 2025, 2026 | Sample outside-tool outputs for made-up households (no personal data) |

## Headings per file

### 01-federal-income-tax.md
Source list; 1. Ordinary income tax brackets (MFJ); 2. Standard deduction; 3. Child Tax Credit, ODC, ACTC; 4. SALT deduction cap; 5. Other itemized deduction rules; 6. New OBBBA deductions (Schedule 1-A); 7. Pre-tax payroll items and W-2 box 1; 8. EITC and Child and Dependent Care Credit; 9. Alternative Minimum Tax; 10. Net Investment Income Tax; UNVERIFIED; AMBIGUITIES; TEST CASES

### 02-payroll-taxes.md
1. Social Security; 2. Medicare and Additional Medicare Tax; 3. New Jersey employee contributions; 4. New York employee contributions; 5. Which state's contributions apply; 6. NJ credit for excess UI/WF/SWF, DI, FLI (NJ-2450); 7. Federal deductibility; 8. Local payroll-type taxes; UNVERIFIED; AMBIGUITIES; TEST CASES

### 03-new-york-nonresident.md
1. IT-203 line-by-line flow; 2. NYS tax rate schedule, MFJ; 3. Tax computation worksheets (benefit recapture); 4. Standard deduction and dependent exemption; 5. NY itemized deduction (IT-196); 6. Credits available or not to a nonresident; 7. New York City and Yonkers; 8. NY-source wages: day allocation and convenience of the employer; 9. 401(k) and 414(h); 10. Inflation refund and other one-off items; UNVERIFIED; AMBIGUITIES; TEST CASES

### 04-new-jersey-resident.md
1. Line-by-line flow of the NJ-1040; 2. Tax rates (Table B); 3. Exemptions; 4. Deductions; 5. Charitable contributions; 6. Family credits; 7. Credit for taxes paid to other jurisdictions (NJ-COJ); 8. NY convenience-of-employer days; 9. Rounding; 10. Local income tax; 11. ANCHOR / Stay NJ; UNVERIFIED; AMBIGUITIES; TEST CASES

### 05-charitable-donations.md
Summary for the calculator; FEDERAL; NEW YORK (IT-203 + IT-196); NEW JERSEY; Worked federal examples ($10,000 cash gift); UNVERIFIED; AMBIGUITIES; TEST CASES

### 06-calculators-and-verification.md
Bottom line; Part A: Existing calculators; Part B: Verification oracles (B6 lists official test vectors); Part C: Verification plan; Rerun instructions; Gaps no oracle covers

### 07-investment-income-and-amt.md
Source list; FEDERAL; NEW YORK (nonresident, IT-203); NEW JERSEY (resident, NJ-1040); UNVERIFIED; AMBIGUITIES; TEST CASES

### 08-childcare-and-open-items.md
Headline findings; Source list; Part 1 Childcare: 1a federal credit (Form 2441), 1b dependent care FSA, 1c New York (IT-216), 1d New Jersey (Worksheet J), 1e worked examples; Part 2 Open items from files 01-06; UNVERIFIED; AMBIGUITIES; TEST CASES

### 09-eitc-and-implementation-gaps.md
Headline findings; Source list; 1. Federal EIC (MFJ); 2. NY IT-216 (2025); 3. NY IT-215 and household credit; 4. Wage base for state payroll contributions; 5. Form 6251 line 2a in 2026; 6. NJ EITC with no qualifying child; 7. IT-196 line 5 and line 41; 8. Form 8960 line 9b; 9. NJ property tax deduction/credit eligibility; 10. Form 2441 Part III; UNVERIFIED; TEST CASES

### 11-donation-credit-laws.md
Answer; 1. Federal scholarship tax credit (IRC 25F); 2. NJ local charitable funds (P.L.2018, c.11); 3. NJ gross income tax: any new donation credit; 4. NY credits for donations on IT-203; 5. Anything else enacted 2024 to 2026; Open questions

### 12-hsa.md
Headline findings; Source list; 1. Federal limits; 2. Federal income tax; 3. Federal payroll taxes; 4. NJ gross income tax; 5. NJ payroll contributions; 6. New York; 7. Schedule NJ-COJ; 8. Excess contributions; 9. Public Law 119-21: eligibility only; 10. Pre-tax clamp order (PROPOSAL); Table A: every numeric value per year; Table B: wage or income base by HSA type; Worked test cases; UNVERIFIED; Open questions

### 13-nj-low-income-threshold.md
Answer; Sources and verbatim quotes; Same amounts in all three years?; Rule for a programmer; Test cases; Open questions

## Not here

- Tax year 2024 research was removed with 2024 support.
- No file researches the health FSA on its own; its rules and sources (`RP24-40`, `RP25-32`, `TB-39(R)`) are in 08 and 12 and in `docs/spec.md`.
