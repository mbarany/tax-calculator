# Research index

The research files are the evidence: quoted official text plus URLs, fetched 2026-12-09 (files 01 to 13) and 2026-12-10 (files 14 to 21; files 22, 23 and 28 were worked by hand that day; files 24, 25 and 26 check the outside-tool differences of that day's runs; file 27 measures the federal and state loop), 2026-12-12 (files 29 to 31, the withholding helper), 2026-12-13 (file 32), 2026-12-14 (files 33 and 34) 2026-12-15 (files 35 to 37) and 2026-12-16 (files 38 and 39). They are long (about 1.2 MB in all). Find the file and heading here, then read only that section. `docs/spec.md` holds the rules as decided; the research holds why. Document ids are listed in `docs/sources.md`.

Most files cover tax years 2025 and 2026; file 34 covers 2027, used only by the W-4 helper's plan for next year. Some also quote 2024 editions; the calculator no longer covers 2024. Files 01 to 09 end with `UNVERIFIED`, `AMBIGUITIES / DECISIONS` and `TEST CASES` sections; the test cases feed `tests/vectors.test.js`.

**Files 14 to 17 and 22 back the filing status rules in `docs/spec.md`** (single, head of household, married filing separately). **Files 18 to 20, 23 and 26 to 28 back the home rules in `docs/spec.md`**: New York residents, New York City, Yonkers, the New Jersey nonresident return. File 21 covers outside checkers for both. Files 14 to 20 end with `Open questions and unverified items` and `New sources`. Files 22, 23 and 28 are hand-worked returns: test anchors, never a source for `PARAMS`. File 24 works every outside-tool difference left unexplained after the filing-status run; file 25 settles its one rule finding (the 2026 alternative minimum tax and the itemized limitation, `docs/spec.md` section 6). File 26 does the same for the New York homes run (one rule finding: the New York City school tax credit income limit). File 27 is the evidence behind the federal and state loop rule (`docs/spec.md` section 1, L1 to L8). **Files 29 to 32 back the withholding helper** (`docs/spec.md` section 16): 29 quotes the forms, employer methods and penalty rules, 30 compares designs, 31 reviews both and corrects them where they differ (31 wins), 32 settles the last checks from official text and works 13 households by hand (test anchors, never a source for `PARAMS` beyond the quotes in its section 1). **File 33 backs the optional box for extra Social Security taken out by two or more employers** (federal credit, New Jersey NJ-2450, New York has none on the return). **File 34 backs tax year 2027 and the plan for next year** (`docs/spec.md` section 18.10): every `PARAMS` figure with its 2027 status (final, unchanged by law, worked out from law, or carried over from 2026), the 2027 withholding forms, and source ids Y1 to Y60 (listed in `docs/sources.md`, section "Tax year 2027"). **File 35 backs the employer side of the plan for next year**: the 2027 employer methods (Pub 15-T Worksheet 1A, NYS-50-T Method 2, NJ-WT), which form entries shift withholding by a constant and which change the schedule, whether the 2027 change can be worked out from last year's withholding alone (it cannot, except Yonkers nonresident), the 2026 to 2027 differences at unchanged pay, and the exact increase and decrease fields on W-4, IT-2104 and NJ-W4; source ids K1 to K24. **File 36 backs the "Work it out for me" button of the plan for next year**: which entries a plain new W-4, IT-2104 and NJ-W4 may leave empty while the whole adjustment goes on the extra-amount line; source ids M1 to M11, each the same document as a K id. **File 37 backs Form W-4 Step 3 on the button's new form**: the printed Step 3 rule on the 2026 form and the 2027 draft (income condition, amount per child and per other dependent, the 2027 Credits Worksheet), the "only ONE" form of a household, who counts, and how Pub 15-T (2027) applies Step 3; source ids Q1 to Q3. **File 39 backs the state boxes of the button's new forms** (`docs/spec.md` 21.3.3 to 21.3.5): the Form IT-2104 worksheet line by line against the page's inputs, the legal limit on the allowance count, the NJ-W4 wage chart and line 4 allowances (not settled), with eight examples computed from the engine (test anchors); source ids H1 to H6, each an earlier row fetched again.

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
| `14-federal-filing-statuses.md` | 104 KB | 2025, 2026 | Federal rules for single, head of household and married filing separately next to joint: rate schedules, standard deduction (zero for a separate filer whose spouse itemizes), capital gain worksheet, SALT cap halves, child credits, care credit and FSA, earned income credit, AMT, NIIT and Additional Medicare thresholds, HSA |
| `15-new-jersey-filing-statuses.md` | 69 KB | 2025, 2026 | NJ-1040 by status: status must match federal, Table A vs Table B, $10,000 no-tax threshold for single and separate, exemptions, property tax split for separate filers, NJ-COJ, family credits, test cases |
| `16-new-york-nonresident-filing-statuses.md` | 100 KB | 2025, 2026 | IT-203 by status: which status, rate schedules and recapture worksheets, standard deduction, household credit tables, IT-216 and IT-215, income percentage, Yonkers earnings tax, MCTMT; which 2026 New York forms are still unpublished |
| `17-married-filing-separately-allocation.md` | 86 KB | 2025, 2026 | Separate returns: how each item (wages, withholding, investments, property tax, mortgage, donations, children, HSA and FSAs) is divided between spouses under federal, NJ and NY rules; "both itemize or neither"; proposal for the fewest extra questions |
| `18-new-york-resident.md` | 121 KB | 2025, 2026 | IT-201 for all statuses: line flow, deductions, rate schedules and tax table, household, Empire State child, earned income and care credits, resident credit for tax paid to New Jersey (IT-112-R), payroll by work state, worked examples |
| `19-new-york-city-and-yonkers.md` | 101 KB | 2025, 2026 | New York City resident tax (rates, tax table, household, school, earned income, care and elimination credits, MCTMT), Yonkers resident surcharge, Yonkers nonresident earnings tax (Y-203), worked checks |
| `20-new-jersey-nonresident.md` | 94 KB | 2025, 2026 | NJ-1040NR for a New York resident working in New Jersey: who files, the two columns, wage sourcing, exemptions, tax and income percentage, resident-only credits, one spouse with NJ income, payroll, withholding |
| `21-outside-checkers-for-wider-coverage.md` | 44 KB | 2025, 2026 | Which outside tools (PolicyEngine-US 2.201.4, OpenTaxSolver via tenforty, Tax-Calculator 6.9.1, TAXSIM) check which planned piece, coverage matrix, pieces no tool checks, recommendations for `tests/oracles/` |
| `22-worked-returns-filing-statuses.md` | 12 KB | 2025 | Three hand-prepared returns (single, head of household with two children, married filing separately with one child), every federal, IT-203 and NJ-1040 line; test anchors, not official figures |
| `23-worked-returns-new-york-residents.md` | 42 KB | 2025 | Four hand-prepared returns: single New York City parent; joint New York State home with one spouse working in New Jersey (IT-112-R, NJ-1040NR); head of household in Yonkers working in New York City (surcharge); joint New Jersey home with a Yonkers worker (Y-203, NJ-COJ with Yonkers). Every line; test anchors, not official figures |
| `24-outside-differences-filing-statuses.md` | 17 KB | 2025, 2026 | Each outside-tool difference left unexplained after the 2026-12-10 filing-status run, worked by hand: (A) the 2026 alternative minimum tax keeps the itemized limitation (households SG124, S47), (B) 19 tool errors with diagnoses, (C) the negative New York itemized deduction on a separate return and the household credit on a zero-pay New York return, both with no tax effect |
| `25-amt-and-the-2026-itemized-limitation.md` | 21 KB | 2026 | Does the 2026 itemized limitation count in alternative minimum taxable income: IRC 56(b)(1)(E) against the draft 2026 Form 6251, the rule for the calculator (line 3 = minus the reduction), size of the effect, what PolicyEngine-US and Tax-Calculator do, what would change the verdict |
| `26-outside-differences-new-york-homes.md` | 9 KB | 2025, 2026 | Outside-tool run for New York State, New York City and Yonkers homes and New Jersey homes with a Yonkers job: households, which tool checks which line, official tables, agree / explained / undecidable counts per home and year, the one rule found wrong (school tax credit line 69a income limit), the three 2026 items that cannot be decided, comparisons left out |
| `27-federal-state-loop.md` | 22 KB | 2025, 2026 | Why the two builds' loops differed (rounding two-cycles, a New York tax cliff, flipping pair choices), the mathematics measured, the loop rule L1 to L8 with its prototype result, and what it changes for existing households |
| `28-hand-worked-nj-resident-new-york-and-yonkers-pay.md` | 26 KB | 2025 | Hand-prepared return: New Jersey home, joint, one spouse paid in Yonkers and one elsewhere in New York State (Form 1040, IT-203, Y-203, NJ-1040 with two Schedules NJ-COJ), the same household with Yonkers pay of 28,000, and the comparison with the calculation (0 difference on 84 lines); test anchors, not official figures |
| `29-withholding-forms-and-methods.md` | 71 KB | 2025, 2026 | Form W-4 every step, Pub 15-T Worksheet 1A, supplemental wages, when a new W-4 takes effect; Pub 505 Worksheet 1-5 for a mid-year change; underpayment safe harbours (federal, New York, New Jersey); IT-2104 lines and the NYS-50-T methods (state, city, Yonkers); NJ-W4 and NJ-WT, who withholds for whom across the state line; pay periods per year; outside tools; source ids W1 to W14, N1 to N13, J1 to J7 |
| `30-w4-helper-design-options.md` | 31 KB | 2026 | Helper designs: A balance only (the Pub 505 method), B simulate the employer, C hybrid; income that changes during the year; hard cases with their official rule; two worked examples (New Jersey couple working in New York; New York City single filer after a raise); decisions for the owner |
| `31-review-of-withholding-research.md` | 28 KB | 2025, 2026 | Independent review of 29 and 30: what was wrong (New York penalty test is combined; no extra allowances), unsupported (cross-state form lines, Yonkers line 5, Step 3 wording, Additional Medicare), missing topics M1 to M6, both worked examples redone, "could not verify" items retried, which form line accepts which entry, 1,024 table cells confirmed |
| `32-hand-worked-withholding-plans.md` | 48 KB | 2025, 2026 | Official text for the last checks (penalty-form tax and payments, last due dates, 27 or 53 paydays, cents on form lines, extra above the paycheck; source ids P1 to P20) and 13 households worked by hand as fixed tests, compared with the spec's own cases |
| `33-extra-social-security-and-payroll-tax-with-two-employers.md` | 53 KB | 2025, 2026 | Credit for excess Social Security withheld by two or more employers (Schedule 3 line 11, $10,918.20 and $11,439.00, per spouse), one employer over-withholding (employer or Form 843), too little withheld (employer owes; box 12 codes A, B, M, N and Form 8919 not covered), refundable payment and Form 2210 withholding, Medicare and Form 8959; New Jersey NJ-2450 (NJ-1040 lines 59 to 61, NJ-1040NR 53 to 55, maxima); New York (nothing on the return); 17 worked examples; source ids E1 to E50 |
| `34-tax-year-2027-figures-and-forms.md` | 89 KB | 2027 | Which tax year 2027 figures and withholding forms are published (federal, New York State, New York City, Yonkers, New Jersey) and the 2027 status of every `PARAMS` value (final, unchanged by law, not published with carry-over or derivation, not verified); federal statute text (IRC 21, 24, 32, 56, 68, 223, 3101, 3102, 6654, 7503), New York 2025 and 2026 budget bills read raw, New Jersey statutes file; source ids Y1 to Y60 |
| `35-employer-withholding-methods-and-form-fields.md` | 42 KB | 2026, 2027 | Employer withholding methods for 2027 (federal Worksheet 1A and 2026 and 2027 tables, New York State, New York City and Yonkers Method 2 and 7, New Jersey rate tables), wage base (401(k), cafeteria, HSA), whether the 2027 change follows from 2026 withholding and pay alone (no; the extra facts per tax), 2026 to 2027 differences at the same pay, 3 worked examples per tax, exact W-4, IT-2104, IT-2104.1 and NJ-W4 fields to raise or lower withholding, re-check of the 2027 Step 3 ruling, correction: the 2027 IT-2104 is posted; source ids K1 to K24 |
| `36-plain-new-forms.md` | 34 KB | 2026, 2027 | Whether a plain new W-4, IT-2104 (with IT-2104.1) and NJ-W4 may check only the return's status box, leave every optional line empty (W-4 Step 2(c), 3, 4(a), 4(b); 0 allowances; no NJ-W4 line 3 letter) and put the whole adjustment on the extra-amount line: status box per return status, the "Do only one" Step 2 options, optional steps, fewer allowances, line 3 blank (Rate A or B), IT-2104.1 with none on file, New York extra amounts need the employer's agreement, when a new form takes effect, penalties (decreases only); not established points listed; source ids M1 to M11 (all K ids of file 35) |
| `37-w4-step-3-on-a-new-form.md` | 11 KB | 2026, 2027 | Form W-4 Step 3 for the dependents on the page: the printed rule on the 2026 form and 2027 draft ($200,000 / $400,000 joint income condition, $2,200 / $2,300 per child under 17, $500 per other dependent, other credits and the 2027 Credits Worksheet), Steps 3 to 4(b) on only one form (the highest paying job), who is a qualifying child or other dependent, Pub 15-T (2027) Step 3 as an annual reduction (Worksheet 1A lines 3a to 3c); source ids Q1 to Q3 |
| `38-lowering-withholding.md` | 52 KB | 2026, 2027 | Lowering withholding on a new form when the plain form takes out too much: W-4 Step 3 above the printed formula (regulation, Pub 505, the IRS Estimator), Step 4(b), Additional Medicare Tax over-withholding, IT-2104 allowances, NJ-W4 allowances and rate letters, purpose of each form; source ids V1 to V24 |
| `39-state-allowances-and-nj-rate-letter.md` | 35 KB | 2026, 2027 | Form IT-2104 worksheet count line by line against the page's inputs and its legal limit ("you may claim fewer"; "Do not claim more total allowances than you are entitled to"; more than 14 sends a copy to the state), the NJ-W4 wage chart (letters by own and other wages) and line 4 allowances (not settled); 8 examples computed from the engine; source ids H1 to H6 |
| `40-new-york-flat-percent-payroll.md` | 11 KB | 2027 | What New York says about withholding by a fixed percent of pay in place of the tables: three methods in 20 NYCRR 171.4(a), another only with the Tax Department's permission "in special situations", additional withholding only as a dollar amount on IT-2104 lines 3 to 5; nothing official names an employee-chosen percent; source ids F1 to F5 |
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

### 14-federal-filing-statuses.md
Answer; Sources and verbatim quotes; Per-topic tables (Table 1 rate schedules, 2 Tax Table and worksheet, 3 standard deduction, 4 capital gain worksheet, 5 itemized, 6 child credits, 7 care credit and FSA, 8 earned income credit, 9 AMT, 10 NIIT and Additional Medicare, 11 HSA, 2026 basis by item); Implementation notes; Open questions and unverified items; New sources

### 15-new-jersey-filing-statuses.md
Answer; Sources and verbatim quotes; Tables by topic (1 which status, 2 tax computation, 3 no-tax thresholds, 4 exemptions, 5 property tax, 6 NJ-COJ, 7 family credits, 8 income and deductions, 9 other status amounts, test cases); Implementation notes; Open questions and unverified items; New sources

### 16-new-york-nonresident-filing-statuses.md
Answer; Sources and verbatim quotes; 1. Which New York filing status; 2. Tax rate schedules, method choice, worksheets; 3. Deductions and exemptions; 4. Household credit; 5. IT-216 and IT-215; 6. Income percentage, allocation and rounding; 7. Yonkers, New York City, MCTMT; 8. Other status-dependent IT-203 items; Implementation notes; Open questions and unverified items; New sources

### 17-married-filing-separately-allocation.md
Answer (item-by-item table); Sources and verbatim quotes; Per-topic detail (1 wages and withholding, 2 investments, 3 itemized, 4 children, 5 HSA and FSAs, 6 other effects, 7 New Jersey, 8 New York); Proposal: the smallest set of extra questions; Open questions and unverified items; New sources

### 18-new-york-resident.md
Answer; Sources and verbatim quotes; 1. IT-201 line flow; 2. Deductions and exemptions; 3. Tax; 4. Credits; 5. Resident credit for tax paid to New Jersey (IT-112-R); 6. Payroll by work location; 7. Only one spouse a New York resident (out of scope); 8. Other status-dependent IT-201 amounts; Implementation notes; Worked examples; Open questions and unverified items; New sources

### 19-new-york-city-and-yonkers.md
Answer; Sources and verbatim quotes; A. New York City resident income tax (A1 rates and table, A2 credits, A3 resident credit does not reduce city tax, A4 MCTMT, A5 part-year); B. Yonkers (B1 resident surcharge, B2 nonresident earnings tax, B3 city resident working in Yonkers); C. Withholding inputs; Implementation notes; Worked checks; Open questions and unverified items; New sources

### 20-new-jersey-nonresident.md
Answer; Sources and verbatim quotes; 1. Who must file and the no-tax threshold; 2. The two columns (2a wage definition, 2b sourcing, 2c investment income); 3. Exemptions and deductions; 4. Tax computation; 5. Credits for a nonresident; 6. One spouse with New Jersey income; 7. Payroll for a New York resident working in New Jersey; 8. Withholding and reciprocity; 9. Other status-dependent items; Implementation notes (worked example); Open questions and unverified items; New sources

### 21-outside-checkers-for-wider-coverage.md
Bottom line; Environment and versions; Made-up households; 1. PolicyEngine-US 2.201.4; 2. OpenTaxSolver 2025 through tenforty; 3. PSL Tax-Calculator 6.9.1; 4. Other checkers looked at; 5. Coverage matrix (and pieces no outside tool checks); 6. Recommendations for `tests/oracles/`; Appendices A to C (probe scripts). No `New sources` section: it quotes outside tools, not official documents.

### 22-worked-returns-filing-statuses.md
Common assumptions; Household 1 (single); Household 2 (head of household); Household 3 (married filing separately: Spouse 1, Spouse 2, federal pair); Comparison with the draft's rules

### 23-worked-returns-new-york-residents.md
Households table; Common assumptions and sources; Part 1: household (a) single, New York City; household (c) head of household, Yonkers; comparison with the draft; Part 2: household (b) joint, New York State home, New Jersey worker; household (d) joint, New Jersey home, Yonkers worker; comparison with the draft; After the review's changes to the draft

### 24-outside-differences-filing-statuses.md
Row 6 (A). 2026 alternative minimum tax keeps the itemized limitation (with a 2026-12-10 correction note); Row 3 (B). Child tax credit split, Tax-Calculator; Row 4 (B). PolicyEngine New York tax, 2026; Row 5 (B). PolicyEngine New Jersey taxable income; Row 7 (B). One-dollar rows; Row 8 (B). MS127 Tax-Calculator SALT 0; Row 6, tool-only rows (B); Row 1 (C). Negative New York itemized deduction; Row 2 (C). Household credit on a separate return with no pay; Diagnoses added or changed

### 25-amt-and-the-2026-itemized-limitation.md
Verdict; Rule for the calculator (worked example, single, 2026); Evidence 1 to 7 (statute, Public Law 119-21, section 68, Form 6251 2026 draft, 2025 and 2017, draft Schedule A, JCT, CRS and IRS guidance, PolicyEngine-US and Tax-Calculator); What would change this

### 26-outside-differences-new-york-homes.md
Result; 1. Households; 2. Which tool checks which line; 3. Official tables; 4. Agree, explained, unexplained; 5. Calculator rule wrong (class A); 6. Cannot be decided (class C, 2026 only); 7. Comparisons left out on purpose

### 27-federal-state-loop.md
Answer in three lines; How this was measured; 1. The four mismatches (1a to 1d); 2. The warning on 102 households of the loop stress set; 3. The mathematics, measured; 4. Proposed rule and why it is defensible (Rule text, Prototype result); 5. What the proposal changes for existing statuses; Out of scope

### 28-hand-worked-nj-resident-new-york-and-yonkers-pay.md
Household; Sources; Part 1: the forms, worked by hand (Wages, Form 1040, Payroll, IT-203, Y-203, NJ-1040 with two Schedules NJ-COJ, Totals); Part 3: salary 28,000, Y-203 only; Part 2: comparison with the calculation (Part 1 household, Part 3); Observations

### 29-withholding-forms-and-methods.md
Answer in brief; Sources; 1. Federal Form W-4 and how the employer uses it (1a W-4 2026, 1b W-4 2025, 1c Pub 15-T Worksheet 1A, 1d supplemental wages, 1e when a new W-4 takes effect); 2. What the IRS recommends for mid-year changes (2a Pub 505 Worksheet 1-5, 2b Tax Withholding Estimator); 3. Underpayment penalty safe harbours (3a federal, 3b New York, 3c New Jersey); 4. New York (4a IT-2104, 4b IT-2104-I, 4c IT-2104.1 and nonresident withholding, 4d to 4f NYS-50-T state, city, Yonkers); 5. New Jersey (5a NJ-W4, 5b NJ-WT and tables, 5c across the state line); 6. Pay frequencies; 7. Outside tools; Claims and sources; Could not be verified

### 30-w4-helper-design-options.md
Answer in brief; What the page has today; Design A: balance only; Design B: simulate the employer; Design C: hybrid; Income that changes during the year; Hard cases, each with its official rule; Worked example 1 (New Jersey couple, both in New York, 2026); Worked example 2 (New York City single filer, mid-year raise, 2026); Recommendation; Decisions for the owner; Not verified

### 31-review-of-withholding-research.md
Result in brief; 1. Wrong (1.1 New York test combined, 1.2 no extra allowances); 2. Unsupported (2.1 NJ-W4 line 5 at a New York employer, 2.2 IT-2104 at a New Jersey employer, 2.3 Yonkers resident withholding, 2.4 Pub 505 line 6 wording, 2.5 Additional Medicare once); 3. Missing (M1 to M6); 4. Worked examples redone; 5. "Could not be verified" list retried; 6. Which form line accepts the entry; 7. Confirmed; 8. What research 30 should change

### 32-hand-worked-withholding-plans.md
1. Official text for the open checks (sources P1 to P20; CHECK 2 penalty tax and payments, CHECK 3 due dates, CHECK 6 27 or 53 paydays, CHECK 7 cents on form lines, CHECK 9 extra above the paycheck); 2. How the cases are worked; 3. The cases (1 to 13, with 10a to 10c; Coverage); 4. Comparison with the spec's own cases

### 33-extra-social-security-and-payroll-tax-with-two-employers.md
Answer in brief; 1. Sources fetched (E1 to E50, and what was not published); 2. Federal (A1 the credit, A2 one employer took too much, A3 too little and uncollected tax, A4 refundable and line flow, A5 Medicare and Form 8959, A6 Form 2210); 3. New Jersey (B1 the credit, B2 maxima, B3 refundable and penalty, B4 one employer); 4. New York (C1 not on the return, C2 disability, C3 Paid Family Leave); 5. Worked examples (F1 to F10, N1 to N6); 6. Open questions Q1 to Q11; 7. Not found; 8. What the page must say

### 34-tax-year-2027-figures-and-forms.md
Verdict; Counts; 1. Sources fetched (Y1 to Y60, tried and not usable); 2. Federal (2.1 revenue procedure, 2.2 retirement and health accounts, 2.3 statutory figures, 2.4 Social Security and Medicare, 2.5 withholding); 3. Social Security and Medicare; 4. New York State, New York City, Yonkers; 5. New Jersey; 6. Answers; 7. Every `PARAMS` figure: 2026 value, 2027 value, status; 8. Open questions; 9. Round 2 (9.1 rows whose status changed, 9.2 federal statute text, 9.3 New York, 9.4 New Jersey, 9.5 not published rows, Carried over from 2026 if built today)

### 35-employer-withholding-methods-and-form-fields.md
Answer in brief; 1. Sources (K1 to K24, tried and not usable); A. Employer methods (A1 federal Worksheet 1A, A2 New York State, New York City, Yonkers, A3 New Jersey, A4 wage base); B. Computing the change from last year's withholding (B1 federal, B2 New York State, B3 New York City, B4 Yonkers, B5 New Jersey); C. Exact form fields (C1 W-4 with the Step 3 re-check, C2 IT-2104 and IT-2104.1, C3 NJ-W4); D. Open questions and unverified items

### 36-plain-new-forms.md
Answer table; 1. Sources (M1 to M11, each a K id of file 35); 2. Federal Form W-4 (2.1 Step 1(c), 2.2 Step 2, 2.3 Steps 3, 4(a), 4(b), 2.4 when the new form applies, 2.5 penalties); 3. New York (3.1 status box, 3.2 allowances, 3.3 lines 3 to 5, 3.4 IT-2104.1, 3.5 when the new form applies, 3.6 penalty); 4. New Jersey NJ-W4 (4.1 line 2, 4.2 line 3, 4.3 lines 4 and 5, 4.4 no form, start date, penalty); 5. What this means for the planned rule; 6. Not established

### 37-w4-step-3-on-a-new-form.md
Answer table (a to d); 1. Sources (Q1 to Q3); 2. The Step 3 line; 3. Which form; 4. Who counts; 5. How the employer applies Step 3; 6. Not established

### 38-lowering-withholding.md
Answer table (questions 1 to 6); 1. Sources (V1 to V24, tried and not usable); 2. Federal Form W-4 Step 3 above the printed formula (2.1 form and instructions, 2.2 Publication 505, 2.3 the IRS Estimator, 2.4 code and regulations, 2.5 penalties, 2.6 reading); 3. Step 4(b) and the other lowering entries, Additional Medicare Tax over-withholding; 4. Additional Medicare Tax; 5. New York IT-2104 (5.1 how many allowances, 5.2 more than 14, 5.3 penalty, 5.4 effect per allowance, 5.5 asking for less); 6. New Jersey NJ-W4 (6.1 line 4, 6.2 amount per allowance, 6.3 rate letters, 6.4 asking for less); 7. Purpose of each form; 8. Each lever; 9. Open points

### 39-state-allowances-and-nj-rate-letter.md
Answer in brief; 1. Sources (H1 to H6, tried and not usable); 2. New York IT-2104 (2.1 the worksheet line by line, 2.2 the legal limit, 2.3 what one allowance does); 3. Each worksheet line against the page's inputs; 5. New Jersey NJ-W4 (5.1 form and guides, with the wage chart, 5.2 line 4 not settled, 5.3 line 3 letter, 5.4 a New York home with a New Jersey job); 9. Worked examples 1 to 8; 10. Open points Q1 to Q10; 11. Checked again

### 40-new-york-flat-percent-payroll.md
Answer in brief; 1. Sources (F1 to F5, tried and not usable); 2. What the employer must use; 3. What the employee may ask for; 4. Yonkers and New York City with a fixed State percent; 5. What this means for the page; 6. Not established

## Not here

- Tax year 2024 research was removed with 2024 support.
- No file researches the health FSA on its own; its rules and sources (`RP24-40`, `RP25-32`, `TB-39(R)`) are in 08 and 12 and in `docs/spec.md`.
