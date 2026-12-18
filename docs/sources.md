# Official sources

Copies of these documents are not kept in the repo. Only the URL and the quoted text (in `docs/research/`) are. To check a number, open the URL and find the quote in the research file named in the "Research" column.

- Ids are the short ids used in the research files and in `src/engine.js` comments (for example `RP25-32`, `I2441-26D`). A trailing `D` means an IRS draft. "Other ids" lists other spellings of the same document used in `src/engine.js`, `tests/` or other research files.
- "Research" is the research file number (`docs/research/NN-*.md`) that quotes or cites the document.
- Fetched: research files 01 to 13 fetched their sources on 2026-12-09, files 14 to 21, 23, 24, 25 and 28 on 2026-12-10, files 29 and 31 on 2026-12-12, file 32 on 2026-12-13, files 33 and 34 on 2026-12-14, files 35, 36 and 37 on 2026-12-15, files 38 and 39 on 2026-12-16. Files 26, 27 and 30 cite documents already fetched for earlier files. Ids W1 to W14, N1 to N13 and J1 to J7 are the source ids of research file 29, P1 to P20 those of file 32, E1 to E50 those of file 33 (file 33 gives each E id its id in this table), K1 to K24 those of file 35 (own section below), M1 to M11 those of file 36 (each the same document as a K row; the K row's "Other ids" names it), Q1 to Q3 those of file 37 (Q1 and Q2 are K4 and K5; Q3 has its own row in the research 35 section). V1 to V24 are those of file 38 (twelve are K rows, listed in its own section below; the rest have rows there). H1 to H6 are those of file 39, each an earlier row fetched again (own section below). A row with both dates was fetched again for a later file.
- Some IRS `irs-pdf` URLs serve whichever edition is newest. When a newer year replaced the one a row is for, the row points at the `irs-prior` copy (for example `F1040-25`, `F8960-25`, `P596-25`).
- Tax year: the year the document is for. "current text" is a statute or rule read as in force on the fetch date. "current" is a web page without a year. "n/a" is a bill or law cited for its history, not for a number.
- Only government documents are listed. Third-party calculators surveyed in research files 06 and 21 are not sources of any number.
- Documents cited only for tax year 2024 are left out (the calculator covers 2025 and 2026, and 2027 for the plan for next year only). The 2027 documents of research 34 have their own section below; the three 2027 rows in the main table (research 29 and 31) are cited only to record that the 2027 edition had replaced the 2026 one at that URL. Some research files still quote 2024 editions next to 2025 and 2026 ones.

## Documents

| Id | Other ids | Issued by | Title | Tax year | URL | Research | Fetched |
|---|---|---|---|---|---|---|---|
| A1311 |  | NJ Legislature | NJ Assembly bill 1311 (2024 session), introduced | n/a | https://pub.njleg.gov/Bills/2024/A1500/1311_I1.HTM | 12 | 2026-12-09 |
| A2243 |  | NJ Legislature | Assembly Bill 2243 (2026 session), pre-filed; current text of N.J.S.A. 54A:4-7 | n/a | https://pub.njleg.gov/Bills/2026/A2500/2243_I1.HTM | 15 | 2026-12-10 |
| A2634 |  | NJ Legislature | Assembly Bill No. 2634 (2026 session), introduced text | n/a | https://pub.njleg.gov/Bills/2026/A3000/2634_I1.HTM | 04, 08, 12 | 2026-12-09 |
| A355 |  | NJ Legislature | Assembly bill 355 (2026 session), introduced | n/a | https://pub.njleg.gov/Bills/2026/A0500/355_I1.HTM | 11 | 2026-12-09 |
| A3723-2016 |  | NJ Legislature | Assembly bill 3723 (2016 session), Newark payroll tax | n/a | https://pub.njleg.gov/Bills/2016/A4000/3723_I1.HTM | 02 | 2026-12-09 |
| A4777 |  | NJ Legislature | Assembly bill 4777 (2026 session), introduced | n/a | https://pub.njleg.gov/bills/2026/A5000/4777_I1.HTM | 11 | 2026-12-09 |
| A5308 |  | NJ Legislature | Assembly Bill 5308 (2026 session), introduced; current text of N.J.S.A. 54A:3-1 | n/a | https://pub.njleg.gov/Bills/2026/A5500/5308_I1.HTM | 15 | 2026-12-10 |
| AMT-QA |  | IRS | Questions and answers for the Additional Medicare Tax | current | https://www.irs.gov/businesses/small-businesses-self-employed/questions-and-answers-for-the-additional-medicare-tax | 02 | 2026-12-09 |
| BLS-CPIU |  | U.S. Bureau of Labor Statistics | CPI-U, U.S. city average, all items, not seasonally adjusted (CUUR0000SA0), API | 2023 to 2025 | https://api.bls.gov/publicAPI/v1/timeseries/data/ | 19 | 2026-12-10 |
| COJ-2025 / COJ-2026 | NJCOJ-25 | NJ Division of Taxation | Schedule NJ-COJ | 2025, 2026 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/schedulenjcoj.pdf<br>https://www.nj.gov/treasury/taxation/pdf/current/schedulenjcoj.pdf | 04, 15 | 2026-12-09, 2026-12-10 |
| CONV-FAQ | NJ-CONV-FAQ | NJ Division of Taxation | Convenience of the Employer FAQ, last updated 10/30/25 | current | https://nj.gov/treasury/taxation/conveniencerulefaq.shtml | 04, 18, 20 | 2026-12-09, 2026-12-10 |
| CRS-IN12686 |  | Congressional Research Service | CRS Insight IN12686, "The 2/37ths Limitation on Itemized Deductions", April 30, 2026 (no mention of the alternative minimum tax) | 2026 | https://www.everycrsreport.com/reports/IN12686.html | 25 | 2026-12-10 |
| F-2025 / F-2026 | P10 | NJ Division of Taxation | NJ-1040 form (2025, 2026) | 2025, 2026 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040.pdf<br>https://www.nj.gov/treasury/taxation/pdf/current/1040.pdf | 04, 15, 32, 33 | 2026-12-09, 2026-12-10, 2026-12-13, 2026-12-14 |
| F1040-25 | F1040-25P, P4 | IRS | Form 1040 (2025) | 2025 | https://www.irs.gov/pub/irs-prior/f1040--2025.pdf | 05, 14, 28, 32, 33 | 2026-12-09, 2026-12-10, 2026-12-13, 2026-12-14 |
| F1040-26 |  | IRS | Form 1040 (2026), final, "Created 11/17/26" | 2026 | https://www.irs.gov/pub/irs-pdf/f1040.pdf | 14, 33 | 2026-12-10, 2026-12-14 |
| F1040-26D |  | IRS | 2026 Form 1040 DRAFT | 2026 | https://www.irs.gov/pub/irs-dft/f1040--dft.pdf | 09, 25 | 2026-12-09, 2026-12-10 |
| F2441-25 |  | IRS | Form 2441 (2025), "Created 3/18/25" | 2025 | https://www.irs.gov/pub/irs-pdf/f2441.pdf | 08, 09, 14 | 2026-12-09, 2026-12-10 |
| F2441-26D |  | IRS | Form 2441 (2026) DRAFT, "Created 4/30/26" | 2026 | https://www.irs.gov/pub/irs-dft/f2441--dft.pdf | 08, 09, 14 | 2026-12-09, 2026-12-10 |
| F6251-17 / I6251-17 |  | IRS | Form 6251 and instructions (2017), line 6 removes the old section 68 limitation (pre-2018 treatment of the same sentence) | 2017 | https://www.irs.gov/pub/irs-prior/f6251--2017.pdf<br>https://www.irs.gov/pub/irs-prior/i6251--2017.pdf | 25 | 2026-12-10 |
| F6251-25 |  | IRS | Form 6251 (2025) | 2025 | https://www.irs.gov/pub/irs-pdf/f6251.pdf | 01, 07, 14, 25, 28 | 2026-12-09, 2026-12-10 |
| F6251-26D / I6251-26D |  | IRS | Form 6251 and instructions (2026), DRAFT | 2026 | https://www.irs.gov/pub/irs-dft/f6251--dft.pdf<br>https://www.irs.gov/pub/irs-dft/i6251--dft.pdf | 01, 07, 09, 14, 24, 25 | 2026-12-09, 2026-12-10 |
| F8889-25 / F8889-26D |  | IRS | Form 8889 (2025 final, 2026 DRAFT) | 2025, 2026 | https://www.irs.gov/pub/irs-dft/f8889--dft.pdf<br>https://www.irs.gov/pub/irs-pdf/f8889.pdf | 12 | 2026-12-09 |
| F8959-25 |  | IRS | Form 8959 (2025), Additional Medicare Tax | 2025 | https://www.irs.gov/pub/irs-prior/f8959--2025.pdf (the `irs-pdf` path now serves 2026, row F8959-26) | 02, 14, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| F8959-26D |  | IRS | Form 8959 (2026) DRAFT, "Created 5/27/26" | 2026 | https://www.irs.gov/pub/irs-dft/f8959--dft.pdf | 14 | 2026-12-10 |
| F8960 | F8960-26 | IRS | Form 8960 (2026), "Created 6/1/26" | 2026 | https://www.irs.gov/pub/irs-pdf/f8960.pdf | 07, 14 | 2026-12-09, 2026-12-10 |
| F8960-25 | F8960-25P | IRS | Form 8960 (2025), prior-year copy | 2025 | https://www.irs.gov/pub/irs-prior/f8960--2025.pdf | 14 | 2026-12-10 |
| FSA-26D |  | IRS | Schedule A (2026), DRAFT | 2026 | https://www.irs.gov/pub/irs-dft/f1040sa--dft.pdf | 05, 09, 25 | 2026-12-09, 2026-12-10 |
| FSD-25 |  | IRS | Schedule D (Form 1040) 2025 | 2025 | https://www.irs.gov/pub/irs-pdf/f1040sd.pdf | 07 | 2026-12-09 |
| FSTC |  | IRS | Federal scholarship tax credit page | 2027 | https://www.irs.gov/charities-non-profits/federal-scholarship-tax-credit-fstc | 11 | 2026-12-09 |
| FSTC-STATES |  | IRS | Scholarship credit participating states | 2027 | https://www.irs.gov/government-entities/federal-state-local-governments/federal-scholarship-tax-credit-fstc-participating-states | 11 | 2026-12-09 |
| GIT-1 |  | NJ Division of Taxation | Pensions and Annuities, Rev. 12/18 | current | https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git1.pdf | 04 | 2026-12-09 |
| GIT-3W |  | NJ Division of Taxation | Credit for Income Taxes Paid to Other Jurisdictions (Wage Income), dated January 2026 | 2026 | https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git3w.pdf | 04, 06, 07, 15, 19, 20, 23, 28 | 2026-12-09, 2026-12-10 |
| GIT-4 |  | NJ Division of Taxation | GIT-4 Filing Status (January 2026; amounts for Tax Year 2025) | 2025 | https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git4.pdf | 15, 17, 20 | 2026-12-10 |
| GIT-5 |  | NJ Division of Taxation | NJ GIT-5 Nontaxable Investment Income (January 2026) | 2026 | https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git5.pdf | 07 | 2026-12-09 |
| GIT-6 |  | NJ Division of Taxation | Part-Year Residents and Nonresidents (May 2026; amounts for Tax Year 2025) | 2025 | https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git6.pdf | 20 | 2026-12-10 |
| GIT-9P |  | NJ Division of Taxation | Partnership Income (February 2026), title only | 2026 | https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git9p.pdf | 20 | 2026-12-10 |
| I-2025 | NJ1040I-25, NJI-25, NJ-I25 | NJ Division of Taxation | 2025 NJ-1040 Instructions booklet (70 pp, includes Tax Table p.54 and Tax Rate Schedules p.63) | 2025 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040i.pdf | 04, 05, 06, 07, 08, 09, 13, 15, 17, 19, 23, 28, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| I-2026 | NJ1040I-26, NJI-26, NJ-I26 | NJ Division of Taxation | 2026 NJ-1040 Instructions booklet (70 pp) | 2026 | https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf | 02, 04, 05, 06, 07, 08, 09, 12, 13, 15, 17, 19, 20, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| I1040-25 |  | IRS | Instructions for Form 1040 (2025), final, dated Feb 25, 2026 (includes 2025 Tax Table and Tax Computation Worksheet) | 2025 | https://www.irs.gov/pub/irs-pdf/i1040gi.pdf<br>https://www.irs.gov/pub/irs-prior/i1040gi--2025.pdf | 01, 05, 06, 07, 09, 12, 14, 17, 28, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| I1040-26D |  | IRS | Instructions for Form 1040 (2026), DRAFT | 2026 | https://www.irs.gov/pub/irs-dft/i1040gi--dft.pdf | 01, 05, 07, 09, 14, 17, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| I2441-25 / I2441-26D |  | IRS | Instructions for Form 2441 (2025) / (2026 DRAFT) | 2025, 2026 | https://www.irs.gov/pub/irs-pdf/i2441.pdf<br>https://www.irs.gov/pub/irs-dft/i2441--dft.pdf | 01, 08, 09, 14, 17 | 2026-12-09, 2026-12-10 |
| I5329-26 |  | IRS | Instructions for Form 5329 (2026) | 2026 | https://www.irs.gov/pub/irs-pdf/i5329.pdf | 12 | 2026-12-09 |
| I6251-25 |  | IRS | Instructions for Form 6251 (2025) | 2025 | https://www.irs.gov/pub/irs-pdf/i6251.pdf | 01, 07, 14, 17, 25, 28 | 2026-12-09, 2026-12-10 |
| I8812-25 |  | IRS | Instructions for Schedule 8812 (2025) | 2025 | https://www.irs.gov/pub/irs-prior/i1040s8--2025.pdf<br>https://www.irs.gov/pub/irs-pdf/i1040s8.pdf | 01, 08, 17, 28 | 2026-12-09, 2026-12-10 |
| I8812-26D |  | IRS | Instructions for Schedule 8812 (2026), DRAFT | 2026 | https://www.irs.gov/pub/irs-dft/i1040s8--dft.pdf | 01, 08 | 2026-12-09 |
| I8889-25 / I8889-26D |  | IRS | Instructions for Form 8889, 2025 and 2026 DRAFT | 2025, 2026 | https://www.irs.gov/pub/irs-pdf/i8889.pdf<br>https://www.irs.gov/pub/irs-dft/i8889--dft.pdf | 12, 14, 17 | 2026-12-09, 2026-12-10 |
| I8959 |  | IRS | Instructions for Form 8959 (2025) | 2025 | https://www.irs.gov/pub/irs-prior/i8959--2025.pdf (the `irs-pdf` path now serves 2026, row I8959-26) | 07, 14, 17, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| I8959-web |  | IRS | Instructions for Form 8959, web edition | 2025 | https://www.irs.gov/instructions/i8959 | 02 | 2026-12-09 |
| I8960-25 / I8960-26D |  | IRS | Instructions for Form 8960 (2025) / (2026 DRAFT) | 2025, 2026 | https://www.irs.gov/pub/irs-pdf/i8960.pdf<br>https://www.irs.gov/pub/irs-dft/i8960--dft.pdf | 01, 07, 09, 14, 17 | 2026-12-09, 2026-12-10 |
| IR-2026-76 |  | IRS | News release IR-2026-76 (June 8, 2026) | 2027 | https://www.irs.gov/newsroom/more-than-half-the-us-states-signed-up-to-participate-in-the-federal-scholarship-tax-credit-program-enacted-under-the-one-big-beautiful-bill | 11 | 2026-12-09 |
| IRB2025-07 |  | IRS | Internal Revenue Bulletin 2025-07 (Rev. Rul. 2025-4, state paid family and medical leave) | 2025 | https://www.irs.gov/irb/2025-07_IRB | 02 | 2026-12-09 |
| IRB2026-48 |  | IRS | Internal Revenue Bulletin 2026-48, scholarship credit regulations | 2027 | https://www.irs.gov/irb/2026-48_irb | 11 | 2026-12-09 |
| IRC | USC1411 and others, IRC55, IRC1211, IRC1411 | Cornell LII copy of statute or rule | 26 U.S.C. 55, 1211, 1212, 1222, 1411, 32 (Cornell LII) | current text | https://www.law.cornell.edu/uscode/text/26/1411<br>https://www.law.cornell.edu/uscode/text/26/55<br>https://www.law.cornell.edu/uscode/text/26/1211 | 07, 14, 17 | 2026-12-09, 2026-12-10 |
| IRC129 |  | Cornell LII copy of statute or rule | 26 USC 129 | current text | https://www.law.cornell.edu/uscode/text/26/129 | 08, 14, 17 | 2026-12-09, 2026-12-10 |
| IRC152 |  | Cornell LII copy of statute or rule | 26 U.S.C. 152 | current text | https://www.law.cornell.edu/uscode/text/26/152 | 09, 17 | 2026-12-09, 2026-12-10 |
| IRC163 |  | Cornell LII copy of statute or rule | 26 U.S.C. 163, interest (qualified residence interest) | current text | https://www.law.cornell.edu/uscode/text/26/163 | 14 | 2026-12-10 |
| IRC164 |  | Cornell LII copy of statute or rule | 26 USC 164 | current text | https://www.law.cornell.edu/uscode/text/26/164 | 08, 14, 17 | 2026-12-09, 2026-12-10 |
| IRC170 |  | Cornell LII copy of statute or rule | 26 USC 170, charitable contributions | current text | https://www.law.cornell.edu/uscode/text/26/170 | 05, 14, 17 | 2026-12-09, 2026-12-10 |
| IRC2 |  | Cornell LII copy of statute or rule | 26 U.S.C. 2, definitions including head of household | current text | https://www.law.cornell.edu/uscode/text/26/2 | 14 | 2026-12-10 |
| IRC21 |  | Cornell LII copy of statute or rule | 26 USC 21 (current text, with notes) | current text | https://www.law.cornell.edu/uscode/text/26/21 | 08, 14, 17 | 2026-12-09, 2026-12-10 |
| IRC223 |  | Cornell LII copy of statute or rule | 26 USC 223 | current text | https://www.law.cornell.edu/uscode/text/26/223 | 08, 12, 14, 17 | 2026-12-09, 2026-12-10 |
| IRC24 |  | Cornell LII copy of statute or rule | 26 U.S.C. 24, child tax credit | current text | https://www.law.cornell.edu/uscode/text/26/24 | 14, 17 | 2026-12-10 |
| IRC25F |  | Cornell LII copy of statute or rule | 26 USC 25F, scholarship granting organization credit | current text | https://www.law.cornell.edu/uscode/text/26/25F | 11 | 2026-12-09 |
| IRC3101 |  | Cornell LII copy of statute or rule | 26 U.S.C. 3101, employee Medicare tax including Additional Medicare Tax | current text | https://www.law.cornell.edu/uscode/text/26/3101 | 14, 17 | 2026-12-10 |
| IRC3102 |  | Cornell LII copy of statute or rule | 26 U.S.C. 3102, employer withholding (3102(f)) | current text | https://www.law.cornell.edu/uscode/text/26/3102 | 14 | 2026-12-10 |
| IRC32 |  | Cornell LII copy of statute or rule | 26 U.S.C. 32 | current text | https://www.law.cornell.edu/uscode/text/26/32 | 09, 14, 17 | 2026-12-09, 2026-12-10 |
| IRC56 |  | Cornell LII copy of statute or rule | 26 U.S.C. 56 (notes show Pub. L. 119-21 changes); 56(b)(1)(E) "Section 68 shall not apply" | current text | https://www.law.cornell.edu/uscode/text/26/56<br>https://uscode.house.gov/us/usc/t26/s56 | 09, 24, 25 | 2026-12-09, 2026-12-10 |
| IRC63 |  | Cornell LII copy of statute or rule | 26 USC 63, taxable income defined | current text | https://www.law.cornell.edu/uscode/text/26/63 | 05, 14, 17 | 2026-12-09, 2026-12-10 |
| IRC68 |  | Cornell LII copy of statute or rule | 26 USC 68, overall limitation on itemized deductions | current text | https://www.law.cornell.edu/uscode/text/26/68<br>https://uscode.house.gov/us/usc/t26/s68 | 05, 25 | 2026-12-09, 2026-12-10 |
| IRC7703 |  | Cornell LII copy of statute or rule | 26 U.S.C. 7703, determination of marital status | current text | https://www.law.cornell.edu/uscode/text/26/7703 | 14, 17 | 2026-12-10 |
| IRS-NONITEM |  | IRS | News release, non-itemizer charitable deduction | 2026 | https://www.irs.gov/newsroom/irs-reminder-permanent-charitable-contribution-deduction-begins-for-returns-filed-next-year-for-taxpayers-who-do-not-itemize | 11 | 2026-12-09 |
| IRS-TWE |  | IRS | IRS Tax Withholding Estimator (online tool) | 2026 | https://apps.irs.gov/app/tax-withholding-estimator | 06, 29 | 2026-12-09, 2026-12-12 |
| ISA-17 |  | IRS | Instructions for Schedule A (2017), Itemized Deductions Worksheet | 2017 | https://www.irs.gov/pub/irs-prior/i1040sca--2017.pdf | 25 | 2026-12-10 |
| ISA-25 |  | IRS | Instructions for Schedule A (2025) | 2025 | https://www.irs.gov/pub/irs-pdf/i1040sca.pdf | 01, 05, 07, 14, 17 | 2026-12-09, 2026-12-10 |
| ISA-26D |  | IRS | Instructions for Schedule A (2026), DRAFT | 2026 | https://www.irs.gov/pub/irs-dft/i1040sca--dft.pdf | 01, 05, 07, 09, 14, 17, 25 | 2026-12-09, 2026-12-10 |
| ISA-web |  | IRS | Instructions for Schedule A, web edition | 2025 | https://www.irs.gov/instructions/i1040sca | 02 | 2026-12-09 |
| ISD-25 |  | IRS | Instructions for Schedule D (2025), proof 11-Dec-2025 | 2025 | https://www.irs.gov/pub/irs-pdf/i1040sd.pdf | 07 | 2026-12-09 |
| ISD-26D |  | IRS | Instructions for Schedule D (2026), DRAFT | 2026 | https://www.irs.gov/pub/irs-dft/i1040sd--dft.pdf | 07 | 2026-12-09 |
| IT-196-I | IT196I-25 | NY Dept. of Taxation and Finance | IT-196 instructions (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it196i_2025.pdf | 03, 05, 08, 09, 16, 17, 18, 23, 24, 28 | 2026-12-09, 2026-12-10 |
| IT-203 | IT203-25 | NY Dept. of Taxation and Finance | NY IT-203 form (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it203_2025_fill_in.pdf | 03, 05, 07, 16, 19, 28 | 2026-12-09, 2026-12-10 |
| IT-203-I | IT203I-25 | NY Dept. of Taxation and Finance | NY IT-203 instructions (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it203i_2025.pdf | 03, 05, 07, 08, 09, 12, 16, 19, 23, 28, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| IT-216 / IT-216-I | IT216-25 / IT216I-25 | NY Dept. of Taxation and Finance | NY claim for child and dependent care credit (2025) and instructions | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it216_2025_fill_in.pdf<br>https://www.tax.ny.gov/pdf/2025/inc/it216i_2025.pdf | 03, 08, 09, 16, 17, 18, 19, 23 | 2026-12-09, 2026-12-10 |
| IT112R-25 |  | NY Dept. of Taxation and Finance | Form IT-112-R (2025), New York State resident credit | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it112r_2025_fill_in.pdf | 18, 23 | 2026-12-10 |
| IT112RI-25 |  | NY Dept. of Taxation and Finance | Instructions for Form IT-112-R (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it112ri_2025.pdf | 18, 19, 23 | 2026-12-10 |
| IT196-25 |  | NY Dept. of Taxation and Finance | Form IT-196 (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it196_2025_fill_in.pdf | 03, 05, 09, 18, 23, 24 | 2026-12-09, 2026-12-10 |
| IT2-25 |  | NY Dept. of Taxation and Finance | Form IT-2 (2025), Summary of W-2 Statements | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it2_2025_fill_in.pdf | 19 | 2026-12-10 |
| IT201-25 |  | NY Dept. of Taxation and Finance | Form IT-201 (2025), Resident Income Tax Return | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it201_2025_fill_in.pdf | 18, 19, 23 | 2026-12-10 |
| IT201I-25 |  | NY Dept. of Taxation and Finance | Instructions for Form IT-201 (2025), incl. NYC rate schedule and Yonkers worksheet | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it201i_2025.pdf<br>https://www.tax.ny.gov/pdf/current_forms/it/it201i.pdf | 17, 18, 19, 23, 26, 28, 33 | 2026-12-10, 2026-12-14 |
| IT203-cur |  | NY Dept. of Taxation and Finance | Form IT-203, current-forms path (still the 2025 form) | 2025 | https://www.tax.ny.gov/pdf/current_forms/it/it203_fill_in.pdf | 08 | 2026-12-09 |
| IT203B-25 |  | NY Dept. of Taxation and Finance | Form IT-203-B (2025), nonresident allocation and college tuition | 2025 | https://www.tax.ny.gov/pdf/current_forms/it/it203b_fill_in.pdf | 03 | 2026-12-09 |
| IT203I-25-web |  | NY Dept. of Taxation and Finance | Instructions for Form IT-203 (2025), HTML edition | 2025 | https://www.tax.ny.gov/forms/html-instructions/2025/it/it203i-2025.htm | 11 | 2026-12-09 |
| IT203I-cur |  | NY Dept. of Taxation and Finance | Instructions for Form IT-203 (2025), current-forms path | 2025 | https://www.tax.ny.gov/pdf/current_forms/it/it203i.pdf | 06, 17 | 2026-12-09, 2026-12-10 |
| IT2104I-26 | N2 | NY Dept. of Taxation and Finance | Instructions for Form IT-2104 (2026) | 2026 | https://www.tax.ny.gov/forms/html-instructions/2026/it/it2104i-2026.htm<br>https://www.tax.ny.gov/pdf/2026/inc/it2104i_2026.pdf | 06, 29, 31 | 2026-12-09, 2026-12-12 |
| IT2105I-26 | N13, P16 | NY Dept. of Taxation and Finance | Instructions for Form IT-2105 (2026), estimated tax; 2026 rate schedules, standard deductions, tax computation worksheets 1 to 16 | 2026 | https://www.tax.ny.gov/pdf/2026/inc/it2105i_2026.pdf | 16, 29, 32 | 2026-12-10, 2026-12-12, 2026-12-13 |
| IT213-25 |  | NY Dept. of Taxation and Finance | Form IT-213 (2025), Empire State child credit | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it213_2025_fill_in.pdf | 18, 23 | 2026-12-10 |
| IT213I-25 |  | NY Dept. of Taxation and Finance | Instructions for Form IT-213 (2025), Empire State child credit | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it213i_2025.pdf<br>https://www.tax.ny.gov/pdf/current_forms/it/it213i.pdf | 03, 17, 18, 23, 28 | 2026-12-09, 2026-12-10 |
| IT214I-25 |  | NY Dept. of Taxation and Finance | Instructions for Form IT-214 (2025), real property tax credit | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it214i_2025.pdf | 18 | 2026-12-10 |
| IT215-25 / IT215I-25 |  | NY Dept. of Taxation and Finance | IT-215 (2025) form and instructions | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it215_2025_fill_in.pdf<br>https://www.tax.ny.gov/pdf/2025/inc/it215i_2025.pdf | 03, 09, 16, 18, 19, 23 | 2026-12-09, 2026-12-10 |
| IT225I-25 |  | NY Dept. of Taxation and Finance | Instructions for Form IT-225 (2025), New York modifications | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it225i_2025.pdf | 18 | 2026-12-10 |
| IT228 |  | NY Dept. of Taxation and Finance | Form IT-228, current fill-in | 2025 | https://www.tax.ny.gov/pdf/current_forms/it/it228_fill_in.pdf | 11 | 2026-12-09 |
| IT228I-25 |  | NY Dept. of Taxation and Finance | Instructions for Form IT-228 (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it228i_2025.pdf | 11 | 2026-12-09 |
| IT270-25 |  | NY Dept. of Taxation and Finance | Form IT-270, NYC Income Tax Elimination Credit (2025), current-forms path and 2025 path | 2025 | https://www.tax.ny.gov/pdf/current_forms/it/it270_fill_in.pdf<br>https://www.tax.ny.gov/pdf/2025/inc/it270_2025_fill_in.pdf | 19, 23 | 2026-12-10 |
| IT270I-25 |  | NY Dept. of Taxation and Finance | Instructions for Form IT-270 (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it270i_2025.pdf | 19, 23 | 2026-12-10 |
| IW2-26 |  | IRS | General Instructions for Forms W-2 and W-3 (2026) | 2026 | https://www.irs.gov/pub/irs-pdf/iw2w3.pdf | 12, 33 | 2026-12-09, 2026-12-14 |
| JC-PAYROLL |  | City of Jersey City | Jersey City payroll tax FAQ | current | https://www.jerseycitynj.gov/cityhall/finance/taxes/payrolltaxfaq | 02 | 2026-12-09 |
| LFN-2018-15 |  | NJ Dept. of Community Affairs | NJ DCA Local Finance Notice 2018-15 (May 4, 2018), "SALT" charitable contribution law | current | https://www.nj.gov/dca/dlgs/lfns/2018/2018-15.pdf | 04 | 2026-12-09 |
| MCTMT |  | NY Dept. of Taxation and Finance | Metropolitan commuter transportation mobility tax | current | https://www.tax.ny.gov/bus/mctmt/ | 02, 16, 19 | 2026-12-09, 2026-12-10 |
| MTA-305-I |  | NY Dept. of Taxation and Finance | Instructions for Form MTA-305 | current | https://www.tax.ny.gov/forms/current-forms/mta/mta305i.htm | 02, 19 | 2026-12-09, 2026-12-10 |
| N-26-1 |  | NY Dept. of Taxation and Finance | NY notice N-26-1, decoupling from Public Law 119-21 | 2026 | https://www.tax.ny.gov/forms/n-notices/n-26-1.htm | 05, 18 | 2026-12-09, 2026-12-10 |
| N24-80 |  | IRS | Notice 2024-80 (2025 plan limits) | 2025 | https://www.irs.gov/pub/irs-drop/n-24-80.pdf | 08 | 2026-12-09 |
| N25-67 |  | IRS | Notice 2025-67 (2026 plan limits) | 2026 | https://www.irs.gov/pub/irs-drop/n-25-67.pdf | 08 | 2026-12-09 |
| N26-5 |  | IRS | Notice 2026-5 (OBBBA HSA changes) | 2026 | https://www.irs.gov/pub/irs-drop/n-26-05.pdf | 12 | 2026-12-09 |
| NJ-165 | J4 | NJ Division of Taxation | Form NJ-165, Employee's Certificate of Nonresidence in New Jersey (9-19) | current | https://www.nj.gov/treasury/taxation/pdf/current/nj165.pdf | 20, 29 | 2026-12-10, 2026-12-12 |
| NJ-2450 |  | NJ Division of Taxation | Form NJ-2450, excess UI/WF/SWF, DI, FLI contributions | 2026 | https://www.nj.gov/treasury/taxation/pdf/current/2450.pdf | 02, 20, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| NJ-2450-25 |  | NJ Division of Taxation | Form NJ-2450 (2025) | 2025 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/2450.pdf | 20, 33 | 2026-12-10, 2026-12-14 |
| NJ-CDCC | NJCARE | NJ Division of Taxation | NJ Division page "Child and Dependent Care Credit" (last updated 12/07/26) | current | https://www.nj.gov/treasury/taxation/depcarecred.shtml | 08, 15, 20 | 2026-12-09, 2026-12-10 |
| NJ-CHARFUNDS |  | NJ Division of Taxation | NJ-1040 charitable check-off funds page | current | https://www.nj.gov/treasury/taxation/1040charitablefunds.shtml | 11 | 2026-12-09 |
| NJ-CTC |  | NJ Division of Taxation | Child Tax Credit page (2026 and prior year amounts, separate filer rule), last updated 12/07/26 | current | https://www.nj.gov/treasury/taxation/individuals/childtaxcredit.shtml | 15, 20 | 2026-12-10 |
| NJ-EH |  | NJ Dept. of Labor | Employer Handbook, taxes and wages (liability section) | current | https://www.nj.gov/labor/ea/help/employer_handbook/taxes_wages.shtml?open=liability_contributions<br>https://www.nj.gov/labor/ea/help/employer_handbook/taxes_wages.shtml | 02, 09, 12, 18, 20 | 2026-12-09, 2026-12-10 |
| NJ-GIT-OVER |  | NJ Division of Taxation | Gross Income Tax overview page (filing threshold) | current | https://www.nj.gov/treasury/taxation/git_over.shtml | 13, 15 | 2026-12-09, 2026-12-10 |
| NJ-MPDAA-A2579 |  | NJ Superior Court, Appellate Division | Discover Bank v. Mullen, A-2579-22 (Dec 13, 2023, unpublished), quoting N.J.S.A. 17:16I-4 | n/a | https://njcourts.gov/system/files/court-opinions/2023/a2579-22.pdf | 17 | 2026-12-10 |
| NJ-OBBBA-CHAR |  | NJ Division of Taxation | OBBBA charitable contribution deduction and NJ Gross Income Tax | 2026 | https://www.nj.gov/treasury/taxation/cbt/obbba-charitable-contribution-deduction.shtml | 05, 11 | 2026-12-09 |
| NJ-OMBW2 |  | NJ Office of Management and Budget | NJ OMB "Important information about your 2025 W-2" (state employees) | 2025 | https://www.nj.gov/treasury/omb/payroll/pdf/w2info2025.pdf | 12 | 2026-12-09 |
| NJ-PL2021c308 |  | NJ Legislature | P.L.2021, c.308 (amends N.J.S.A. 54A:4-17), approved Dec 3, 2021 | current | https://pub.njleg.gov/bills/2020/PL21/308_.HTM | 08, 15 | 2026-12-09, 2026-12-10 |
| NJ-PTD |  | NJ Division of Taxation | Property Tax Deduction/Credit for Homeowners and Tenants page (Last Updated 12/02/26) | current | https://www.nj.gov/treasury/taxation/njit35.shtml | 15 | 2026-12-10 |
| NJ-STAT |  | NJ Legislature | New Jersey statutes, full text (STATUTES-TEXT.zip, file dated 12-10-2026): 54A:2-1.1, 2-1.2, 2-4, 3-1, 3-1.1, 3A-17, 4-4, 4-7, 4-17, 4-17.1, 5-1, 5-7, 5-8, 6-21, 8-3.1, 9-17; 43:21-19, 43:21-27 | current text | https://pub.njleg.gov/statutes/STATUTES-TEXT.zip | 20 | 2026-12-10 |
| NJ-TAXLAW |  | NJ Division of Taxation | Tax Law Summaries page (Last Updated 12/02/26) | current | https://nj.gov/treasury/taxation/newlegislation.shtml | 15 | 2026-12-10 |
| NJ-TER24 |  | NJ Division of Taxation | NJ Tax Expenditure Report 2024 (also 2023, 2025 grepped) | current | https://www.nj.gov/treasury/taxation/pdf/taxexpenditurereport2024.pdf | 12 | 2026-12-09 |
| NJ-TRUMP |  | NJ Division of Taxation | NJ Division page "NJ Gross Income Tax Treatment of Trump Accounts" (Last Updated 12/04/26) | current | https://www.nj.gov/treasury/taxation/individuals/trump-accounts.shtml | 12, 20 | 2026-12-09, 2026-12-10 |
| NJ-UCL |  | NJ Dept. of Labor | NJ Unemployment Compensation Law (DOL compilation) | current text | https://www.nj.gov/labor/myunemployment/assets/pdfs/UI_statute.pdf | 12 | 2026-12-09 |
| NJ-UPD25 |  | NJ Division of Taxation | 2025 update handout (UI/WF/SWF, DI, FLI maximums) | 2025 | https://www.nj.gov/treasury/taxation/pdf/help/2025-update-handout.pdf | 02, 33 | 2026-12-09, 2026-12-14 |
| NJ-WHATSNEW |  | NJ Division of Taxation | Division of Taxation "What's New" page | current | https://www.nj.gov/treasury/taxation/whatsnew.shtml | 11, 15 | 2026-12-09, 2026-12-10 |
| NJ-WT | J2 | NJ Division of Taxation | NJ-WT employer withholding instructions | current | https://www.nj.gov/treasury/taxation/pdf/current/njwt.pdf | 08, 12, 20, 29, 31 | 2026-12-09, 2026-12-10, 2026-12-12 |
| NJAC4.3 / NJAC4.15 |  | Cornell LII copy of statute or rule | N.J.A.C. 12:16-4.3 and 12:16-4.15 (Cornell LII) | current text | https://www.law.cornell.edu/regulations/new-jersey/N-J-A-C-12-16-4-3 | 12 | 2026-12-09 |
| NJDOL-PR26 |  | NJ Dept. of Labor | Press release, new benefit rates and wage bases for 2026 (Dec 29, 2025) | 2026 | https://www.nj.gov/labor/lwdhome/press/2025/20251229_newbenefitrates2026.shtml | 02, 33 | 2026-12-09, 2026-12-14 |
| NJDOL-RATES | NJRATE | NJ Dept. of Labor | Employer services rate information (UI, WF, TDI, FLI) | 2025, 2026, 2027 | https://www.nj.gov/labor/ea/employer-services/rate-info/ | 02, 20, 33, 34 | 2026-12-09, 2026-12-10, 2026-12-14, 2026-12-18 |
| NJIT13 | NJ-IT13 | NJ Division of Taxation | "Exemptions and Deductions" web page, last updated 12/09/26 | current | https://www.nj.gov/treasury/taxation/njit13.shtml | 04, 11, 12 | 2026-12-09 |
| NJIT14 |  | NJ Division of Taxation | Credit for taxes paid to other jurisdictions page | current | https://www.nj.gov/treasury/taxation/njit14.shtml | 06 | 2026-12-09 |
| NJIT16 |  | NJ Division of Taxation | Excess UI/WF/SWF, DI, FLI contributions page | current | https://www.nj.gov/treasury/taxation/njit16.shtml | 02, 33 | 2026-12-09, 2026-12-14 |
| NJIT24 |  | NJ Division of Taxation | "Nonresidents" page, last updated 03/18/26 | current | https://www.nj.gov/treasury/taxation/njit24.shtml | 20 | 2026-12-10 |
| NJIT25 |  | NJ Division of Taxation | "PA/NJ Reciprocal Income Tax Agreement" page, last updated 12/08/26 | current | https://www.nj.gov/treasury/taxation/njit25.shtml | 18, 20 | 2026-12-10 |
| NJIT9 |  | NJ Division of Taxation | NJ Division of Taxation "Capital Gains" page, last updated 03/31/26 | current | https://www.nj.gov/treasury/taxation/njit9.shtml | 07 | 2026-12-09 |
| NR-F25 |  | NJ Division of Taxation | 2025 Form NJ-1040NR | 2025 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040nr.pdf | 20, 23, 33 | 2026-12-10, 2026-12-14 |
| NR-F26 |  | NJ Division of Taxation | 2026 Form NJ-1040NR | 2026 | https://www.nj.gov/treasury/taxation/pdf/current/1040nr.pdf | 20, 33 | 2026-12-10, 2026-12-14 |
| NR-I25 |  | NJ Division of Taxation | 2025 NJ-1040NR instructions | 2025 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/1040nri.pdf | 20, 23, 33 | 2026-12-10, 2026-12-14 |
| NR-I26 |  | NJ Division of Taxation | 2026 NJ-1040NR instructions | 2026 | https://www.nj.gov/treasury/taxation/pdf/current/1040nri.pdf | 20, 33 | 2026-12-10, 2026-12-14 |
| NY-CDCC |  | NY Dept. of Taxation and Finance | NY Tax Dept "Child and dependent care credit" page (updated Nov 5, 2025) | 2025 | https://www.tax.ny.gov/pit/credits/child_and_dependent_care_credit.htm | 08, 18 | 2026-12-09, 2026-12-10 |
| NY-CH59-25 | A3009C | NY Senate | Chapter 59, Laws of 2025 (A3009C / S3009C), budget bill text | 2025, 2026 | https://legislation.nysenate.gov/pdf/bills/2025/A3009C | 03, 16, 18, 19 | 2026-12-09, 2026-12-10 |
| NY-CH59-26 |  | NY Senate | Chapter 59, Laws of 2026 (S.9009-C / A.10009-C), revenue budget bill; Part A child care credit, Part C charitable deduction | 2026 | https://legislation.nysenate.gov/pdf/bills/2025/A10009C | 16, 18, 19 | 2026-12-10 |
| NY-ESCC |  | NY Dept. of Taxation and Finance | Empire State child credit page (updated March 10, 2026) | 2025, 2026, 2027 | https://www.tax.ny.gov/pit/credits/empire_state_child_credit.htm | 18 | 2026-12-10 |
| NY-GOV-FY27 |  | NY Governor's Office | FY 2027 Executive Budget highlights (January 20, 2026) | 2026 | https://www.governor.ny.gov/news/governor-hochul-unveils-highlights-fiscal-year-2027-executive-budget-stronger-safer-more | 18 | 2026-12-10 |
| NY-IT228-PAGE |  | NY Dept. of Taxation and Finance | Contributions to certain funds credit page (Tax Law 606(iii)) | current | https://tax.ny.gov/pit/credits/contributions-to-certain-funds-credit.htm | 11 | 2026-12-09 |
| NY-LAW25 | NY-PITCHG-25 | NY Dept. of Taxation and Finance | Summary of 2025 personal income and corporate tax law changes | 2025, 2026 | https://www.tax.ny.gov/legal/2025/pit-corp-changes.htm | 03, 11, 19 | 2026-12-09, 2026-12-10 |
| NY-NR-FAQ |  | NY Dept. of Taxation and Finance | Nonresident and part-year resident FAQs | current | https://www.tax.ny.gov/pit/file/nonresident-faqs.htm | 19 | 2026-12-10 |
| NY-PFLTAX |  | NY Dept. of Taxation and Finance | Tax treatment of Paid Family Leave | current | https://www.tax.ny.gov/pit/file/paid_family_leave.htm | 02, 33 | 2026-12-09, 2026-12-14 |
| NY-RESCRED-WEB |  | NY Dept. of Taxation and Finance | Resident Credit (web page) | current | https://www.tax.ny.gov/pit/credits/resident_credit.htm | 19 | 2026-12-10 |
| NY-REVMEMO27 |  | NY Division of the Budget (via NY Assembly) | FY 2027 Executive Budget revenue bill memorandum in support | 2026 | https://www.nyassembly.gov/2026budget/2026_bills/executive/rev_memo.pdf | 18 | 2026-12-10 |
| NY-S9009C | NY-S9009C-STATUS | NY Senate | Bill status page, S.9009-C (signed May 28, 2026, chapter 59) | 2026 | https://www.nysenate.gov/legislation/bills/2025/S9009/amendment/C | 16, 18 | 2026-12-10 |
| NY-TER27 |  | NY Dept. of Taxation and Finance | NY Tax Dept, 2026-27 Executive Budget tax expenditure proposals | 2026 | https://www.tax.ny.gov/data/stats/ter/fiscal-year27/executive-budget-tax-expenditure-proposals.htm | 05, 08, 18 | 2026-12-09, 2026-12-10 |
| NY-TER27-PIT |  | NY Dept. of Taxation and Finance | NY tax expenditure report FY2027, personal income tax | 2026 | https://www.tax.ny.gov/data/stats/ter/fiscal-year27/personal-income-tax.htm | 05 | 2026-12-09 |
| NYBNK675 |  | NY Senate | New York Banking Law section 675, joint deposits (partial excerpts only) | current text | https://www.nysenate.gov/legislation/laws/BNK/675 | 17 | 2026-12-10 |
| NYC-CREDITS-WEB |  | NY Dept. of Taxation and Finance | New York City credits (web page) | current | https://tax.ny.gov/pit/credits/new_york_city_credits.htm | 19 | 2026-12-10 |
| NYC-ELIM-WEB |  | NY Dept. of Taxation and Finance | New York City income tax elimination credit (web page) | 2025 | https://www.tax.ny.gov/pit/credits/new-york-city-income-tax-elimination-credit.htm | 19 | 2026-12-10 |
| NYCRR132.1 / 132.18 |  | Cornell LII copy of statute or rule | 20 NYCRR 132.1, 132.18 (Cornell LII) | current text | https://www.law.cornell.edu/regulations/new-york/20-NYCRR-132.1 | 12 | 2026-12-09 |
| NYCRR357.1 / 355.9 |  | Cornell LII copy of statute or rule | 12 NYCRR 357.1 (Wages defined), 355.9 (PFL definitions) | current text | https://www.law.cornell.edu/regulations/new-york/12-NYCRR-357.1<br>https://www.law.cornell.edu/regulations/new-york/12-NYCRR-355.9 | 09 | 2026-12-09 |
| NYS50TNYC | N6 | NY Dept. of Taxation and Finance | NYS-50-T-NYC (1/26), New York City withholding tables | 2026 | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nyc.pdf | 19, 29, 31 | 2026-12-10, 2026-12-12 |
| NYS50TNYS | NYS50, NYS-50-T-NYS, N5 | NY Dept. of Taxation and Finance | NYS-50-T-NYS (1/26), New York State withholding tables | 2026 | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf | 03, 06, 18, 29, 31 | 2026-12-09, 2026-12-10, 2026-12-12 |
| NYS50TY | N7 | NY Dept. of Taxation and Finance | NYS-50-T-Y (1/26) Yonkers withholding tables, effective Jan 1 2026 | 2026 | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_y.pdf | 08, 16, 19, 29, 31 | 2026-12-09, 2026-12-10, 2026-12-12 |
| NYTL1304 |  | NY Senate | NY Tax Law 1304, city rate of tax | current text | https://www.nysenate.gov/legislation/laws/TAX/1304 | 19 | 2026-12-10 |
| NYTL1304B |  | NY Senate | NY Tax Law 1304-B, city additional tax | current text | https://www.nysenate.gov/legislation/laws/TAX/1304-B | 19 | 2026-12-10 |
| NYTL1310 |  | NY Senate | NY Tax Law 1310, city credits | current text | https://www.nysenate.gov/legislation/laws/TAX/1310 | 19 | 2026-12-10 |
| NYTL1321 |  | NY Senate | NY Tax Law 1321 and 1323, Yonkers resident surcharge and net state tax | current text | https://www.nysenate.gov/legislation/laws/TAX/1321 | 19 | 2026-12-10 |
| NYTL1340 |  | NY Senate | NY Tax Law 1340, Yonkers nonresident earnings tax | current text | https://www.nysenate.gov/legislation/laws/TAX/1340 | 19 | 2026-12-10 |
| NYTL601 | NYTL601-PDF | NY Senate | NY Tax Law section 601 (rates, recapture) | current text | https://www.nysenate.gov/legislation/laws/TAX/601<br>https://legislation.nysenate.gov/pdf/laws/TAX601/ | 03, 16, 18 | 2026-12-09, 2026-12-10 |
| NYTL606 / 612 / 615 |  | NY Senate | NY Tax Law sections, official PDF from NY Senate Open Legislation | current text | https://legislation.nysenate.gov/pdf/laws/TAX606/ | 08, 16, 18 | 2026-12-09, 2026-12-10 |
| NYTL607 |  | NY Senate | NY Tax Law section 607 (terms have federal meaning) | current text | https://www.nysenate.gov/legislation/laws/TAX/607 | 16 | 2026-12-10 |
| NYTL614 | NYTL614-PDF | NY Senate | NY Tax Law section 614 (standard deduction) | current text | https://www.nysenate.gov/legislation/laws/TAX/614<br>https://legislation.nysenate.gov/pdf/laws/TAX614/ | 03, 16, 18 | 2026-12-09, 2026-12-10 |
| NYTL615 |  | NY Senate | NY Tax Law section 615 (itemized deduction) | current text | https://www.nysenate.gov/legislation/laws/TAX/615 | 03, 05, 18 | 2026-12-09, 2026-12-10 |
| NYTL616 | NYTL616-PDF | NY Senate | NY Tax Law section 616 (dependent exemption) | current text | https://www.nysenate.gov/legislation/laws/TAX/616<br>https://legislation.nysenate.gov/pdf/laws/TAX616/ | 03, 16, 18 | 2026-12-09, 2026-12-10 |
| NYTL620 |  | NY Senate | NY Tax Law section 620 (resident credit) | current text | https://www.nysenate.gov/legislation/laws/TAX/620 | 18, 19 | 2026-12-10 |
| NYTL631 / NYTL612 |  | NY Senate | NY Tax Law 631 (latest revision 2019-04-19), 612 | current text | https://www.nysenate.gov/legislation/laws/TAX/631<br>https://www.nysenate.gov/legislation/laws/TAX/612<br>https://legislation.nysenate.gov/pdf/laws/TAX631/ | 07, 12 | 2026-12-09 |
| NYTL651 |  | NY Senate | NY Tax Law section 651, official PDF (who files; husband and wife returns) | current text | https://legislation.nysenate.gov/pdf/laws/TAX651/ | 16 | 2026-12-10 |
| NYTL802 |  | NY Senate | NY Tax Law 801 and 802, MCTMT imposition and pass-through ban | current text | https://www.nysenate.gov/legislation/laws/TAX/802 | 19 | 2026-12-10 |
| NYTT201-25 | NYCTT25 | NY Dept. of Taxation and Finance | 2025 New York State and New York City tax tables for Form IT-201 | 2025 | https://www.tax.ny.gov/pit/file/tax-tables/it201i-2025.htm | 18, 19, 23 | 2026-12-10 |
| NYTT25 |  | NY Dept. of Taxation and Finance | 2025 New York State tax table (IT-203) | 2025 | https://www.tax.ny.gov/pit/file/tax-tables/it203i-2025.htm | 03, 06, 16 | 2026-12-09, 2026-12-10 |
| NYTT25-IDX |  | NY Dept. of Taxation and Finance | 2025 tax tables index | 2025 | https://www.tax.ny.gov/pit/file/tax-tables/2025.htm | 03, 19 | 2026-12-09, 2026-12-10 |
| OSC-SFY27 |  | Office of the New York State Comptroller | Report on the SFY 2027 Executive Budget (p.13 Figure 11: 2026 child and dependent care credit, "phased down to 4 percent for incomes of $219,000 or more") | 2026 | https://www.osc.ny.gov/files/reports/pdf/sfy-2027-executive-budget-report.pdf | none (cited in `docs/spec.md` section 8B.4 and `docs/decisions.md` Homes 5) | 2026-12-10 |
| OREA-WFH |  | NJ Treasury | NJ Treasury OREA analysis "Estimating the impact on NJ GIT of other states' taxes on NJ residents working from home" | current | https://www.nj.gov/treasury/economics/documents/pdf/reports/workingfromhome.pdf | 04 | 2026-12-09 |
| P1040-26 |  | IRS | Publication 1040, 2026 Tax Table and EIC Tables (proof dated 1-Dec-2026, posted in irs-pdf) | 2026 | https://www.irs.gov/pub/irs-pdf/i1040tt.pdf | 01, 06, 09, 14 | 2026-12-09, 2026-12-10 |
| P15-25 | W6 | IRS | Publication 15 (2025), Employer's Tax Guide | 2025 | https://www.irs.gov/pub/irs-prior/p15--2025.pdf | 02, 29, 31, 33 | 2026-12-09, 2026-12-12, 2026-12-14 |
| P15-26 | W5 | IRS | Publication 15 (2026), web edition and PDF | 2026 | https://www.irs.gov/publications/p15<br>https://www.irs.gov/pub/irs-pdf/p15.pdf | 02, 29, 31, 33 | 2026-12-09, 2026-12-12, 2026-12-14 |
| P15B | P15B-26 | IRS | Publication 15-B (2026) | 2026 | https://www.irs.gov/pub/irs-pdf/p15b.pdf | 01, 08, 09, 12 | 2026-12-09 |
| P15B-25 |  | IRS | Publication 15-B for 2025 | 2025 | https://www.irs.gov/pub/irs-prior/p15b--2025.pdf | 09 | 2026-12-09 |
| P17 |  | IRS | Publication 17 (2025) | 2025 | https://www.irs.gov/pub/irs-pdf/p17.pdf | 01, 17, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| P501 | P501-25 | IRS | Publication 501 (2025), Dependents, Standard Deduction, and Filing Information | 2025 | https://www.irs.gov/pub/irs-pdf/p501.pdf | 14, 17 | 2026-12-10 |
| P503-25 |  | IRS | Publication 503 (2025), Child and Dependent Care Expenses | 2025 | https://www.irs.gov/pub/irs-pdf/p503.pdf | 14 | 2026-12-10 |
| P504 | P504-25 | IRS | Publication 504 (2025), Divorced or Separated Individuals, dated Nov 13, 2025 | 2025 | https://www.irs.gov/pub/irs-pdf/p504.pdf | 14, 17 | 2026-12-10 |
| P526 |  | IRS | Publication 526 (2025) | 2025 | https://www.irs.gov/pub/irs-pdf/p526.pdf | 05, 07 | 2026-12-09 |
| P526-26D |  | IRS | Publication 526 (2026), DRAFT | 2026 | https://www.irs.gov/pub/irs-dft/p526--dft.pdf | 05 | 2026-12-09 |
| P550 |  | IRS | Publication 550, Investment Income and Expenses | 2025 | https://www.irs.gov/pub/irs-pdf/p550.pdf | 17 | 2026-12-10 |
| P555 |  | IRS | Publication 555, Community Property (Rev. December 2024) | current | https://www.irs.gov/pub/irs-pdf/p555.pdf | 17 | 2026-12-10 |
| P596 | P596-26 | IRS | Publication 596 (2026), proof 2-Dec-2026 | 2026 | https://www.irs.gov/pub/irs-pdf/p596.pdf | 07, 14, 17 | 2026-12-09, 2026-12-10 |
| P596-25 | P596-25P | IRS | Publication 596 (2025), Earned Income Credit, prior-year copy | 2025 | https://www.irs.gov/pub/irs-prior/p596--2025.pdf | 14, 17 | 2026-12-10 |
| P936 | P936-25 | IRS | Publication 936 (2025), Home Mortgage Interest Deduction | 2025 | https://www.irs.gov/pub/irs-pdf/p936.pdf | 14, 17 | 2026-12-10 |
| P969 | P969-25 | IRS | Publication 969 (2025), HSAs and other tax-favored health plans | 2025 | https://www.irs.gov/pub/irs-pdf/p969.pdf | 01, 12, 14, 17 | 2026-12-09, 2026-12-10 |
| PFL-25 | PFL25, NY-PFL-25 | NY Paid Family Leave (WCB) | Paid Family Leave 2025 updates | 2025 | https://paidfamilyleave.ny.gov/2025 | 02, 18, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| PFL-COST / PFL-26 | PFL26, NY-PFL-26 | NY Paid Family Leave (WCB) | NY PFL Cost and Deductions; 2026 updates | 2026 | https://paidfamilyleave.ny.gov/2026<br>https://paidfamilyleave.ny.gov/cost | 02, 09, 18, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| PFL-OOS | NY-PFL-OOS | NY Paid Family Leave (WCB) | Paid Family Leave, out-of-state employers | current | https://paidfamilyleave.ny.gov/out-state-employers | 02, 18 | 2026-12-09, 2026-12-10 |
| PL119-21 |  | US Congress | Public Law 119-21 (OBBBA), enrolled text, July 4, 2025 | 2025, 2026 | https://www.congress.gov/119/plaws/publ21/PLAW-119publ21.pdf<br>https://www.congress.gov/119/plaws/publ21/PLAW-119publ21.htm | 01, 05, 14, 25 | 2026-12-09, 2026-12-10 |
| PL1996-c60 |  | NJ Legislature | P.L.1996, c.60, Property Tax Deduction Act | n/a | https://pub.njleg.gov/bills/9697/PL96/60_.htm | 15 | 2026-12-10 |
| PL2018-c11 |  | NJ Legislature | P.L.2018, c.11 (local charitable funds) | n/a | https://pub.njleg.gov/bills/2018/PL18/11_.HTM | 05, 11 | 2026-12-09 |
| PL2024-c19 |  | NJ Legislature | P.L.2024, c.19 | n/a | https://pub.njleg.gov/Bills/2024/PL24/19_.HTM | 11 | 2026-12-09 |
| PL2024-c20 |  | NJ Legislature | P.L.2024, c.20 | n/a | https://pub.njleg.gov/Bills/2024/PL24/20_.HTM | 11 | 2026-12-09 |
| PL2024-c65 |  | NJ Legislature | P.L.2024, c.65 | n/a | https://pub.njleg.gov/Bills/2024/PL24/65_.HTM | 11 | 2026-12-09 |
| PL2026-c26 |  | NJ Legislature | P.L.2026, c.26 | n/a | https://pub.njleg.gov/Bills/2026/PL26/26_.HTM | 11, 15 | 2026-12-09, 2026-12-10 |
| PUB420 |  | NY Dept. of Taxation and Finance | Publication 420, Guide to the MCTMT (with 2023 insert) | current | https://www.tax.ny.gov/pdf/publications/mctmt/pub420.pdf | 16 | 2026-12-10 |
| REF-CREDIT |  | NJ Division of Taxation | Refundable GIT credit page, last updated 04/22/25 | current | https://www.nj.gov/treasury/taxation/individuals/refundablegitcredit.shtml | 04 | 2026-12-09 |
| RP24-25 / RP25-19 |  | IRS | Rev. Proc. 2024-25 and 2025-19, HSA limits 2025 / 2026 | 2025, 2026 | https://www.irs.gov/pub/irs-drop/rp-24-25.pdf<br>https://www.irs.gov/pub/irs-drop/rp-25-19.pdf | 08, 12, 14 | 2026-12-09, 2026-12-10 |
| RP24-40 | RP24 | IRS | Rev. Proc. 2024-40 (2025 inflation adjustments, pre-OBBBA) | 2025 | https://www.irs.gov/pub/irs-drop/rp-24-40.pdf | 01, 05, 07, 08, 09, 14 | 2026-12-09, 2026-12-10 |
| RP25-32 | RP25 | IRS | Rev. Proc. 2025-32 (2026 inflation adjustments; also modifies 2025 items for OBBBA) | 2025, 2026 | https://www.irs.gov/pub/irs-drop/rp-25-32.pdf | 01, 05, 06, 07, 08, 09, 14 | 2026-12-09, 2026-12-10 |
| S172B |  | NY Senate | NY Senate bill S172B (2025), disability benefits | 2025 | https://www.nysenate.gov/legislation/bills/2025/S172B | 02 | 2026-12-09 |
| S1759 |  | NJ Legislature | Senate Bill 1759 (2026 session), pre-filed; current text of N.J.S.A. 54A:3A-20 | n/a | https://pub.njleg.gov/Bills/2026/S2000/1759_I1.HTM | 15 | 2026-12-10 |
| S1A-25 |  | IRS | Schedule 1-A (2025) | 2025 | https://www.irs.gov/pub/irs-prior/f1040s1a--2025.pdf | 01 | 2026-12-09 |
| S1A-26 |  | IRS | Schedule 1-A (2026), "Created 6/16/26" | 2026 | https://www.irs.gov/pub/irs-pdf/f1040s1a.pdf | 01, 07 | 2026-12-09 |
| S222-2020 |  | NJ Legislature | Senate Bill 222 (2020 session), introduced; earlier text of 54A:3A-17 and 3A-18 | n/a | https://pub.njleg.gov/bills/2020/S0500/222_I1.HTM | 15 | 2026-12-10 |
| S3261 |  | NJ Legislature | Senate Bill 3261 (2026 session), introduced; current text of N.J.S.A. 54A:3A-17 and 54A:3A-18 | n/a | https://pub.njleg.gov/Bills/2026/S3500/3261_I1.HTM | 15 | 2026-12-10 |
| S3311 |  | NJ Legislature | Senate bill 3311 (222nd Legislature), introduced | n/a | https://pub.njleg.gov/Bills/2026/S3500/3311_I1.HTM | 13, 15 | 2026-12-09, 2026-12-10 |
| S4121 |  | NJ Legislature | Senate bill 4121 (2026 session), introduced | n/a | https://pub.njleg.gov/Bills/2026/S4500/4121_I1.HTM | 11 | 2026-12-09 |
| S4437A |  | NY Senate | Senate bill S4437-A (2025, not enacted), quotes current Tax Law 601 | 2025 | https://legislation.nysenate.gov/pdf/bills/2025/S4437A | 03 | 2026-12-09 |
| S4930 |  | NJ Legislature | Senate bill 4930 (221st Legislature), introduced | n/a | https://pub.njleg.gov/Bills/2024/S5000/4930_I1.HTM | 13 | 2026-12-09 |
| S8812-25 |  | IRS | Schedule 8812 (2025) | 2025 | https://www.irs.gov/pub/irs-prior/f1040s8--2025.pdf | 01, 14 | 2026-12-09, 2026-12-10 |
| S8812-26 |  | IRS | Schedule 8812 (2026), "Created 8/18/26" | 2026 | https://www.irs.gov/pub/irs-pdf/f1040s8.pdf | 01, 07, 14 | 2026-12-09, 2026-12-10 |
| SCOTUS-25A538 |  | US Supreme Court | Docket 25A538 (New Jersey v. Bessent) | n/a | https://www.supremecourt.gov/docket/docketfiles/html/public/25A538.html | 11 | 2026-12-09 |
| TB-39(R) | TB-39 | NJ Division of Taxation | Cafeteria Plans, issued March 3, 2003 | current | https://nj.gov/treasury/taxation/pdf/pubs/tb/tb39r.pdf | 04, 08, 12, 20 | 2026-12-09, 2026-12-10 |
| TC560 |  | IRS | Topic 560, Additional Medicare Tax | current | https://www.irs.gov/taxtopics/tc560 | 02 | 2026-12-09 |
| TC608 |  | IRS | Topic 608, Excess Social Security and RRTA tax withheld | current | https://www.irs.gov/taxtopics/tc608 | 02, 33 | 2026-12-09, 2026-12-14 |
| TC751 |  | IRS | Topic 751, Social Security and Medicare withholding rates | 2026 | https://www.irs.gov/taxtopics/tc751 | 02, 33 | 2026-12-09, 2026-12-14 |
| TD9864 |  | Federal Register | Treasury Decision 9864, Federal Register June 13, 2019 | current | https://www.govinfo.gov/content/pkg/FR-2019-06-13/html/2019-12418.htm | 11 | 2026-12-09 |
| TREAS-2024 |  | NJ Treasury | Treasury press release, Oct 8, 2024 | current | https://www.nj.gov/treasury/news/2024/10082024.shtml | 04 | 2026-12-09 |
| TSB-A-02(4)I |  | NY Dept. of Taxation and Finance | Advisory opinion TSB-A-02(4)I (July 24, 2002), resident credit and 20 NYCRR 120.4 | current | https://www.tax.ny.gov/pdf/advisory_opinions/income/a02_4i.pdf | 18 | 2026-12-10 |
| TSB-M-06(5)I |  | NY Dept. of Taxation and Finance | Technical memorandum TSB-M-06(5)I, convenience of the employer | current | https://www.tax.ny.gov/pdf/memos/income/m06_5i.pdf | 03 | 2026-12-09 |
| TSB-M-14(4)I |  | NY Dept. of Taxation and Finance | Technical memorandum TSB-M-14(4)I, increase in the rate of the Yonkers resident income tax surcharge | 2014 onward | https://www.tax.ny.gov/pdf/memos/income/m14_4i.pdf | 19 | 2026-12-10 |
| TSB-M-99(4)I |  | NY Dept. of Taxation and Finance | Technical memorandum TSB-M-99(4)I (with 2023 insert) | current | https://www.tax.ny.gov/pdf/memos/income/m99_4i.pdf | 03, 16 | 2026-12-09, 2026-12-10 |
| TSB-M-99(6.2)I |  | NY Dept. of Taxation and Finance | Technical memorandum TSB-M-99(6.2)I | current | https://www.tax.ny.gov/pdf/memos/income/m99_6_2i.pdf | 03, 16 | 2026-12-09, 2026-12-10 |
| WCB-DBL | WCB | NY Workers' Compensation Board | WCB employee disability benefits page | current | https://www.wcb.ny.gov/content/main/DisabilityBenefits/employee-disability-benefits.jsp | 02, 09, 18, 33 | 2026-12-09, 2026-12-10, 2026-12-14 |
| Y203-25 |  | NY Dept. of Taxation and Finance | Form Y-203 (2025), Yonkers nonresident earnings tax | 2025 | https://www.tax.ny.gov/pdf/2025/inc/y203_2025_fill_in.pdf | 03, 16, 19, 23, 28 | 2026-12-09, 2026-12-10 |
| Y203I-25 |  | NY Dept. of Taxation and Finance | Instructions for Form Y-203 (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/y203i_2025.pdf | 03, 16, 19, 23, 28 | 2026-12-09, 2026-12-10 |
| YONK15-116 |  | NY Senate (Yonkers city law database) | Yonkers law section 15-116, imposition of nonresident earnings tax; exclusion | current text | https://www.nysenate.gov/legislation/laws/YTS/15-116 | 16 | 2026-12-10 |
| FW4-26 | W1, P18 | IRS | Form W-4 (2026), employee withholding certificate | 2026 | https://www.irs.gov/pub/irs-pdf/fw4.pdf<br>https://www.irs.gov/pub/irs-prior/fw4--2026.pdf | 29, 31, 32 | 2026-12-12, 2026-12-13 |
| FW4-25 | W2 | IRS | Form W-4 (2025) | 2025 | https://www.irs.gov/pub/irs-prior/fw4--2025.pdf | 29, 31 | 2026-12-12 |
| P15T-26 | W3 | IRS | Publication 15-T (2026), federal income tax withholding methods | 2026 | https://www.irs.gov/pub/irs-prior/p15t--2026.pdf | 29, 31 | 2026-12-12 |
| P15T-25 | W4 | IRS | Publication 15-T (2025) | 2025 | https://www.irs.gov/pub/irs-prior/p15t--2025.pdf | 29, 31 | 2026-12-12 |
| P15T-27 |  | IRS | Publication 15-T (2027), cited only to show the 2027 edition is posted | 2027 | https://www.irs.gov/pub/irs-pdf/p15t.pdf | 29, 31 | 2026-12-12 |
| P505-26 | W7 | IRS | Publication 505 (2026), tax withholding and estimated tax | 2026 | https://www.irs.gov/pub/irs-pdf/p505.pdf<br>https://www.irs.gov/pub/irs-prior/p505--2026.pdf | 29, 31, 33 | 2026-12-12, 2026-12-14 |
| P505-25 | W8 | IRS | Publication 505 (2025) | 2025 | https://www.irs.gov/pub/irs-prior/p505--2025.pdf | 29, 31, 33 | 2026-12-12, 2026-12-14 |
| I2210-25 | W9, P2 | IRS | Instructions for Form 2210 (2025), underpayment of estimated tax | 2025 | https://www.irs.gov/pub/irs-pdf/i2210.pdf | 29, 31, 32, 33 | 2026-12-12, 2026-12-13, 2026-12-14 |
| F2210-25 | P1 | IRS | Form 2210 (2025), underpayment of estimated tax | 2025 | https://www.irs.gov/pub/irs-pdf/f2210.pdf | 32, 33 | 2026-12-13, 2026-12-14 |
| F2210-26D | P3 | IRS | Form 2210 (2026), early release draft | 2026 | https://www.irs.gov/pub/irs-dft/f2210--dft.pdf | 32 | 2026-12-13 |
| F1040S2-25 | P5 | IRS | Schedule 2 (Form 1040) (2025) | 2025 | https://www.irs.gov/pub/irs-prior/f1040s2--2025.pdf | 32, 33 | 2026-12-13, 2026-12-14 |
| F1040ES-26 | W14, P14 | IRS | Form 1040-ES (2026), estimated tax | 2026 | https://www.irs.gov/pub/irs-pdf/f1040es.pdf | 29, 32 | 2026-12-12, 2026-12-13 |
| F1040ES-25 | P13 | IRS | Form 1040-ES (2025) | 2025 | https://www.irs.gov/pub/irs-prior/f1040es--2025.pdf | 32 | 2026-12-13 |
| IRS-TWE-PAGE | W10 | IRS | Tax Withholding Estimator page | current | https://www.irs.gov/individuals/tax-withholding-estimator | 29 | 2026-12-12 |
| IRS-TWE-FAQ | W11 | IRS | Tax Withholding Estimator FAQs | current | https://www.irs.gov/individuals/tax-withholding-estimator-faqs | 29 | 2026-12-12 |
| IRS-TWE-NEWS | W13 | IRS | News release "Tax Withholding Estimator now reflects changes under Working Families Tax Cuts" (March 18, 2026) | 2026 | https://www.irs.gov/newsroom/tax-withholding-estimator-now-reflects-changes-under-working-families-tax-cuts | 29, 31 | 2026-12-12 |
| IRS-WH-2025 | W12 | IRS | How to update withholding to account for tax law changes for 2025 | 2025 | https://www.irs.gov/forms-pubs/how-to-update-withholding-to-account-for-tax-law-changes-for-2025 | 29 | 2026-12-12 |
| IRS-ABOUT-W4 |  | IRS | About Form W-4 page | current | https://www.irs.gov/forms-pubs/about-form-w-4 | 29 | 2026-12-12 |
| IRS-ABOUT-P15T |  | IRS | About Publication 15-T page | current | https://www.irs.gov/forms-pubs/about-publication-15-t | 29 | 2026-12-12 |
| IT2104-26 | N1, P19 | NY Dept. of Taxation and Finance | Form IT-2104 (2026), employee withholding allowance certificate | 2026 | https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf | 29, 31, 32 | 2026-12-12, 2026-12-13 |
| IT2104-25 | N3 | NY Dept. of Taxation and Finance | Form IT-2104 (2025) and Instructions IT-2104-I (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it2104_2025_fill_in.pdf<br>https://www.tax.ny.gov/pdf/2025/inc/it2104i_2025.pdf | 29, 31 | 2026-12-12 |
| IT2104.1 | N4 | NY Dept. of Taxation and Finance | Form IT-2104.1 (12/24) | current | https://www.tax.ny.gov/pdf/current_forms/it/it2104_1_fill_in.pdf | 29 | 2026-12-12 |
| NYS50TNYS-25 | N8 | NY Dept. of Taxation and Finance | NYS-50-T-NYS in force in 2025 ("Effective January 1, 2022"), archived copy | 2025 | http://web.archive.org/web/20250612092540/https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf | 29, 31 | 2026-12-12 |
| NYS50TNYC-25 | N9 | NY Dept. of Taxation and Finance | NYS-50-T-NYC in force in 2025 ("(1/18) Effective January 1, 2018"), archived copy | 2025 | http://web.archive.org/web/20250612092542/https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nyc.pdf | 29, 31 | 2026-12-12 |
| NYS50TY-25 | N10 | NY Dept. of Taxation and Finance | NYS-50-T-Y in force in 2025 ("Effective January 1, 2022"), archived copy | 2025 | http://web.archive.org/web/20250612092549/https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_y.pdf | 29, 31 | 2026-12-12 |
| NYS50TNYS-27 |  | NY Dept. of Taxation and Finance | NYS-50-T-NYS (1/27) web page, cited only to show the 2027 edition is posted | 2027 | https://www.tax.ny.gov/forms/publications/wt/nys50-t-nys.htm | 29, 31 | 2026-12-12 |
| NYS-50 | N11 | NY Dept. of Taxation and Finance | NYS-50 employer's guide, web edition ("2025 Form NYS-50") | 2025 | https://www.tax.ny.gov/forms/publications/wt/nys50.htm | 29, 31 | 2026-12-12 |
| IT2105.9-25 | P11 | NY Dept. of Taxation and Finance | Form IT-2105.9 (2025), underpayment of estimated tax | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it2105_9_2025_fill_in.pdf | 31, 32 | 2026-12-12, 2026-12-13 |
| IT2105.9I-25 | N12, P12 | NY Dept. of Taxation and Finance | Instructions for Form IT-2105.9 (2025) | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it2105_9i_2025.pdf | 29, 31, 32 | 2026-12-12, 2026-12-13 |
| IT2105-25 | P15 | NY Dept. of Taxation and Finance | Form IT-2105 (2025) and Instructions IT-2105-I (2025), estimated tax | 2025 | https://www.tax.ny.gov/pdf/2025/inc/it2105_2025_fill_in.pdf<br>https://www.tax.ny.gov/pdf/2025/inc/it2105i_2025.pdf | 32 | 2026-12-13 |
| IT2105-26 | P16 | NY Dept. of Taxation and Finance | Form IT-2105 (2026), estimated tax payment voucher | 2026 | https://www.tax.ny.gov/pdf/2026/inc/it2105_2026_fill_in.pdf | 32 | 2026-12-13 |
| NJ-W4 | J1, P20 | NJ Division of Taxation | Form NJ-W4 (1-21), employee withholding allowance certificate | current | https://www.nj.gov/treasury/taxation/pdf/current/njw4.pdf | 29, 31, 32 | 2026-12-12, 2026-12-13 |
| NJ-WT-TABLES | J3 | NJ Division of Taxation | New Jersey tables for the percentage method of withholding (wages paid on and after October 1, 2020) | current | https://www.nj.gov/treasury/taxation/pdf/withholdingtables.pdf | 29, 31 | 2026-12-12 |
| NJ-WT-2024 | J7 | NJ Division of Taxation | NJ-WT edition in force before September 2025 (revision history ends February 2024), archived copy | 2025 | http://web.archive.org/web/20250526023423/https://www.nj.gov/treasury/taxation/pdf/current/njwt.pdf | 29 | 2026-12-12 |
| NJ2210-25 | J5, P6 | NJ Division of Taxation | NJ-2210 (2025) with instructions, underpayment of estimated tax | 2025 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/2210.pdf | 29, 31, 32, 33 | 2026-12-12, 2026-12-13, 2026-12-14 |
| NJ2210-26 | P7 | NJ Division of Taxation | NJ-2210 (2026) with instructions | 2026 | https://www.nj.gov/treasury/taxation/pdf/current/2210.pdf | 32, 33 | 2026-12-13, 2026-12-14 |
| NJ2210NR-25 | P8 | NJ Division of Taxation | NJ-2210NR (2025) | 2025 | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2025/2210nr.pdf | 32, 33 | 2026-12-13, 2026-12-14 |
| NJ2210NR-26 | P9 | NJ Division of Taxation | NJ-2210NR (2026) | 2026 | https://www.nj.gov/treasury/taxation/pdf/current/2210nr.pdf | 32, 33 | 2026-12-13, 2026-12-14 |
| NJ1040ES-26 | J6, P17 | NJ Division of Taxation | NJ-1040-ES (2026), estimated tax vouchers, archived copy | 2026 | http://web.archive.org/web/20260411000809/https://www.nj.gov/treasury/taxation/pdf/current/1040es.pdf | 29, 32 | 2026-12-12, 2026-12-13 |
| NJ1040ES-27 |  | NJ Division of Taxation | NJ-1040-ES (2027), cited only to show the live URL now serves 2027 | 2027 | https://www.nj.gov/treasury/taxation/pdf/current/1040es.pdf | 29 | 2026-12-12 |
| F1040S3-25 |  | IRS | Schedule 3 (Form 1040) (2025), "Created 11/17/25" | 2025 | https://www.irs.gov/pub/irs-prior/f1040s3--2025.pdf | 33 | 2026-12-14 |
| F1040S3-26 |  | IRS | Schedule 3 (Form 1040) (2026), "Created 4/27/26" | 2026 | https://www.irs.gov/pub/irs-pdf/f1040s3.pdf | 33 | 2026-12-14 |
| F1040S2-26 |  | IRS | Schedule 2 (Form 1040) (2026), "Created 4/27/26" | 2026 | https://www.irs.gov/pub/irs-pdf/f1040s2.pdf | 33 | 2026-12-14 |
| I843 |  | IRS | Instructions for Form 843 (Rev. December 2024), claim for refund | current | https://www.irs.gov/pub/irs-pdf/i843.pdf | 33 | 2026-12-14 |
| I8959-26 |  | IRS | Instructions for Form 8959 (2026) | 2026 | https://www.irs.gov/pub/irs-pdf/i8959.pdf | 33 | 2026-12-14 |
| F8959-26 |  | IRS | Form 8959 (2026), final, "Created 5/27/26" | 2026 | https://www.irs.gov/pub/irs-pdf/f8959.pdf | 33 | 2026-12-14 |
| F8919-26 |  | IRS | Form 8919 (2026), uncollected Social Security and Medicare tax on wages, "Created 5/14/26" | 2026 | https://www.irs.gov/pub/irs-pdf/f8919.pdf | 33 | 2026-12-14 |
| IW2-25 |  | IRS | General Instructions for Forms W-2 and W-3 (2025) | 2025 | https://www.irs.gov/pub/irs-prior/iw2w3--2025.pdf | 33 | 2026-12-14 |
| WCB-DBER |  | NY Workers' Compensation Board | Disability benefits, employers' rights and responsibilities (two jobs, 60 cents a week combined) | current | https://www.wcb.ny.gov/content/main/DisabilityBenefits/employers-rights-responsibilities.jsp | 33 | 2026-12-14 |
| PFL-PT |  | NY Paid Family Leave (WCB) | Information for Part-Time Employees fact sheet (multiple jobs) | current | https://www.wcb.ny.gov/content/main/forms/PFLDocs/PFL-PartTime-Employees-Fact-Sheet.pdf | 33 | 2026-12-14 |

## Tax year 2027 (research 34)

Ids Y1 to Y63 are the ids of `docs/research/34-tax-year-2027-figures-and-forms.md` (section 1), cited as `R34 Yn` in the `PARAMS[2027]` comments of `src/engine.js`. All fetched on 2026-12-14; Y44 to Y60 in the file's round 2. Some are listed only to record that no 2027 edition was posted (Y15 to Y19, Y28, Y32, Y33); `docs/spec.md` 18.10 says which figures rest on each.

| Id | Other ids | Issued by | Title | Tax year | URL | Research | Fetched |
|---|---|---|---|---|---|---|---|
| Y1 |  | IRS | Rev. Proc. 2026-35 (2027 inflation adjustments) | 2027 | https://www.irs.gov/pub/irs-drop/rp-26-35.pdf | 34 | 2026-12-14 |
| Y2 |  | IRS | IRS news release IR-2026-133 | 2027 | https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2027-taxpayers-continue-to-benefit-from-the-working-families-tax-cuts | 34 | 2026-12-14 |
| Y3 |  | IRS | Notice 2026-66 (2027 retirement plan limits) | 2027 | https://www.irs.gov/pub/irs-drop/n-26-66.pdf | 34 | 2026-12-14 |
| Y4 |  | IRS | IRS news release IR-2026-136 | 2027 | https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500 | 34 | 2026-12-14 |
| Y5 |  | IRS | Rev. Proc. 2026-24 (2027 HSA limits) | 2027 | https://www.irs.gov/pub/irs-drop/rp-26-24.pdf | 34 | 2026-12-14 |
| Y6 |  | IRS | Form W-4 (2027), early release draft | 2027 | https://www.irs.gov/pub/irs-dft/fw4--dft.pdf | 34 | 2026-12-14 |
| Y7 |  | IRS | Form W-4 (2026), final (comparison) | 2026 | https://www.irs.gov/pub/irs-pdf/fw4.pdf | 34 | 2026-12-14 |
| Y8 |  | IRS | Publication 15-T (2027), final | 2027 | https://www.irs.gov/pub/irs-pdf/p15t.pdf | 34 | 2026-12-14 |
| Y9 |  | IRS | Publication 15 (2027), early release draft | 2027 | https://www.irs.gov/pub/irs-dft/p15--dft.pdf | 34 | 2026-12-14 |
| Y10 |  | Social Security Administration (Federal Register) | SSA, "Cost-of-Living Increase and Other Determinations for 2027", 91 FR 67380, FR Doc 2026-21796 | 2027 | https://www.federalregister.gov/documents/full_text/text/2026/10/26/2026-21796.txt | 34 | 2026-12-14 |
| Y11 |  | US Congress | Public Law 119-21 (enrolled text) | n/a | https://www.congress.gov/119/plaws/publ21/PLAW-119publ21.htm | 34 | 2026-12-14 |
| Y12 |  | IRS | IRS Topic no. 559, Net investment income tax | current | https://www.irs.gov/taxtopics/tc559 | 34 | 2026-12-14 |
| Y13 |  | IRS | IRS Questions and answers on the net investment income tax | current | https://www.irs.gov/newsroom/questions-and-answers-on-the-net-investment-income-tax | 34 | 2026-12-14 |
| Y14 |  | IRS | IRS Questions and answers for the Additional Medicare Tax | current | https://www.irs.gov/businesses/small-businesses-self-employed/questions-and-answers-for-the-additional-medicare-tax | 34 | 2026-12-14 |
| Y15 |  | IRS | Form 1040-ES, current file | 2026 | https://www.irs.gov/pub/irs-pdf/f1040es.pdf | 34 | 2026-12-14 |
| Y16 |  | IRS | Form 1040-ES, draft slot | 2018 | https://www.irs.gov/pub/irs-dft/f1040es--dft.pdf | 34 | 2026-12-14 |
| Y17 |  | IRS | Form 2210, draft slot | 2026 | https://www.irs.gov/pub/irs-dft/f2210--dft.pdf | 34 | 2026-12-14 |
| Y18 |  | IRS | Publication 505, draft slot | 2026 | https://www.irs.gov/pub/irs-dft/p505--dft.pdf | 34 | 2026-12-14 |
| Y19 |  | IRS | Instructions for Forms W-2 and W-3, draft slot | 2026 | https://www.irs.gov/pub/irs-dft/iw2w3--dft.pdf | 34 | 2026-12-14 |
| Y20 |  | NY Senate (laws database) | NY Tax Law section 601 (rates, recapture) | current text | https://www.nysenate.gov/legislation/laws/TAX/601 | 34 | 2026-12-14 |
| Y21 |  | NY Senate (laws database) | NY Tax Law section 606 (credits) | current text | https://www.nysenate.gov/legislation/laws/TAX/606 | 34 | 2026-12-14 |
| Y22 |  | NY Senate (laws database) | NY Tax Law section 614 (standard deduction) | current text | https://www.nysenate.gov/legislation/laws/TAX/614 | 34 | 2026-12-14 |
| Y23 |  | NY Senate (laws database) | NY Tax Law section 616 (dependent exemption) | current text | https://www.nysenate.gov/legislation/laws/TAX/616 | 34 | 2026-12-14 |
| Y24 |  | NY Senate (laws database) | NY Tax Law section 1304 (New York City rates) | current text | https://www.nysenate.gov/legislation/laws/TAX/1304 | 34 | 2026-12-14 |
| Y25 |  | NY Senate (laws database) | NY Workers' Compensation Law section 209 | current text | https://www.nysenate.gov/legislation/laws/WKC/209 | 34 | 2026-12-14 |
| Y26 |  | NY Senate | NY Senate bill S172B (disability contribution) | n/a | https://www.nysenate.gov/legislation/bills/2025/S172B | 34 | 2026-12-14 |
| Y27 |  | NY Dept. of Taxation and Finance | NY withholding forms index | current | https://www.tax.ny.gov/forms/withholding_cur_forms.htm | 34 | 2026-12-14 |
| Y28 |  | NY Dept. of Taxation and Finance | NY IT-2104, current fill-in, and IT-2104-I web page | 2026 | https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf<br>https://www.tax.ny.gov/forms/current-forms/it/it2104i.htm | 34 | 2026-12-14 |
| Y29 |  | NY Dept. of Taxation and Finance | NYS-50-T-NYS (1/27), web edition | 2027 | https://www.tax.ny.gov/forms/publications/wt/nys50-t-nys.htm | 34 | 2026-12-14 |
| Y30 |  | NY Dept. of Taxation and Finance | NYS-50-T-NYC (1/27), web edition | 2027 | https://www.tax.ny.gov/forms/publications/wt/nys50-t-nyc.htm | 34 | 2026-12-14 |
| Y31 |  | NY Dept. of Taxation and Finance | NYS-50-T-Y (1/27), web edition | 2027 | https://www.tax.ny.gov/forms/publications/wt/nys50-t-y.htm | 34 | 2026-12-14 |
| Y32 |  | NY Dept. of Taxation and Finance | NYS-50-T PDFs (still the 1/26 editions) | 2026 | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf (also nys50_t_nyc.pdf, nys50_t_y.pdf) | 34 | 2026-12-14 |
| Y33 |  | NY Dept. of Taxation and Finance | NY IT-2105 and IT-2105-I, current files | 2026 | https://www.tax.ny.gov/pdf/current_forms/it/it2105_fill_in.pdf<br>https://www.tax.ny.gov/pdf/current_forms/it/it2105i.pdf | 34 | 2026-12-14 |
| Y34 |  | NY Dept. of Taxation and Finance | NY Tax Department, recent legislation (FY 2027 tax expenditure report) | current | https://www.tax.ny.gov/data/stats/ter/fiscal-year27/recent-legislation.htm | 34 | 2026-12-14 |
| Y35 |  | NY Dept. of Financial Services | NY DFS, Decision on PFL premium rate for coverage beginning January 1, 2027 | 2027 | https://www.dfs.ny.gov/apps-and-licensing/health-insurers/pfl-rate-decision-2027-page | 34 | 2026-12-14 |
| Y36 |  | NY Workers' Compensation Board | NY WCB, Employee Notice of PFL Deduction for 2027; WCB press release | 2027 | https://www.wcb.ny.gov/content/main/forms/PFLDocs/pfl-pay-deduction-notice-2027.pdf<br>https://www.wcb.ny.gov/content/main/PressRe/paid-family-leave-2027.jsp | 34 | 2026-12-14 |
| Y37 |  | NJ Dept. of Labor | NJ Department of Labor, Division of Employer Accounts, rate information | 2026, 2027 | https://www.nj.gov/labor/ea/employer-services/rate-info/ | 34 | 2026-12-14 |
| Y38 |  | NJ Dept. of Labor (NJ Register) | NJ Register, 58 N.J.R. 1978(a), rule proposal (2027 wage bases) | 2027 | https://nj.gov/labor/assets/PDFs/Legal%20Notices/Notices%20of%20Proposal/58%20N.J.R.%201978_a_.pdf | 34 | 2026-12-14 |
| Y39 |  | NJ Division of Taxation | NJ Division of Taxation, Tax Law Summaries | current | https://www.nj.gov/treasury/taxation/newlegislation.shtml | 34 | 2026-12-14 |
| Y40 |  | NJ Division of Taxation | NJ-1040-ES (2027) | 2027 | https://www.nj.gov/treasury/taxation/pdf/current/1040es.pdf | 34 | 2026-12-14 |
| Y41 |  | NJ Division of Taxation | NJ-W4 | current | https://www.nj.gov/treasury/taxation/pdf/current/njw4.pdf | 34 | 2026-12-14 |
| Y42 |  | NJ Division of Taxation | NJ-WT, New Jersey Income Tax Withholding Instructions | current | https://www.nj.gov/treasury/taxation/pdf/current/njwt.pdf | 34 | 2026-12-14 |
| Y43 |  | NJ Division of Taxation | NJ Division of Taxation, Child Tax Credit page; Child and Dependent Care Credit page | current | https://www.nj.gov/treasury/taxation/individuals/childtaxcredit.shtml<br>https://www.nj.gov/treasury/taxation/depcarecred.shtml | 34 | 2026-12-14 |
| Y44 |  | Office of the Law Revision Counsel (US House) | 26 U.S.C. 24 (child tax credit), Office of the Law Revision Counsel | current text | https://uscode.house.gov/us/usc/t26/s24/ | 34 | 2026-12-14 |
| Y45 |  | Office of the Law Revision Counsel (US House) | 26 U.S.C. 21 (dependent care credit) | current text | https://uscode.house.gov/us/usc/t26/s21/ | 34 | 2026-12-14 |
| Y46 |  | Office of the Law Revision Counsel (US House) | 26 U.S.C. 223 (health savings accounts) | current text | https://uscode.house.gov/us/usc/t26/s223/ | 34 | 2026-12-14 |
| Y47 |  | Office of the Law Revision Counsel (US House) | 26 U.S.C. 56 (minimum tax adjustments) and 26 U.S.C. 68 (itemized deduction limit) | current text | https://uscode.house.gov/us/usc/t26/s56/<br>https://uscode.house.gov/us/usc/t26/s68/ | 34 | 2026-12-14 |
| Y48 |  | Office of the Law Revision Counsel (US House) | 26 U.S.C. 32 (earned income credit) | current text | https://uscode.house.gov/us/usc/t26/s32/ | 34 | 2026-12-14 |
| Y49 |  | Office of the Law Revision Counsel (US House) | 26 U.S.C. 3101 and 3102 (employee Social Security and Medicare tax, withholding) | current text | https://uscode.house.gov/us/usc/t26/s3101/<br>https://uscode.house.gov/us/usc/t26/s3102/ | 34 | 2026-12-14 |
| Y50 |  | Office of the Law Revision Counsel (US House) | 26 U.S.C. 6654 (estimated tax penalty) | current text | https://uscode.house.gov/us/usc/t26/s6654/ | 34 | 2026-12-14 |
| Y51 |  | Office of the Law Revision Counsel (US House) | 26 U.S.C. 7503 (weekend and holiday rule) | current text | https://uscode.house.gov/us/usc/t26/s7503/ | 34 | 2026-12-14 |
| Y52 |  | Council of the District of Columbia | D.C. Code 28-2701 (District holidays), Council of the District of Columbia | current text | https://code.dccouncil.gov/us/dc/council/code/sections/28-2701 | 34 | 2026-12-14 |
| Y53 |  | Office of the Law Revision Counsel (US House) | 5 U.S.C. 6103 (federal legal public holidays; for comparison only, IRC 7503 refers to District of Columbia holidays) | current text | https://uscode.house.gov/us/usc/t5/s6103/ | 34 | 2026-12-14 |
| Y54 |  | NY Legislature | New York S.9009-C / A.10009-C, 2026 revenue budget bill, enacted print | n/a | https://assembly.state.ny.us/2026budget/2026_bills/enacted/A10009c.pdf<br>status https://nyassembly.gov/leg/?default_fld=&leg_video=&bn=A10009&term=2025&Actions=Y | 34 | 2026-12-14 |
| Y55 |  | NY Legislature | New York S.3009-C / A.3009-C, 2025 revenue budget bill, enacted print | n/a | https://assembly.state.ny.us/2025budget/bills2025/enacted/A3009C.pdf<br>status https://nyassembly.gov/leg/?default_fld=&leg_video=&bn=A03009&term=2025&Actions=Y | 34 | 2026-12-14 |
| Y56 |  | NY Legislature | New York S436 / A5318 (Yonkers surcharge authorization), bill page with text and actions | n/a | https://nyassembly.gov/leg/?default_fld=&leg_video=&bn=S00436&term=2025&Summary=Y&Actions=Y&Text=Y<br>text also https://legislation.nysenate.gov/pdf/bills/2025/S436 | 34 | 2026-12-14 |
| Y57 |  | NY Dept. of Taxation and Finance | NY Department of Taxation and Finance, TSB-M-14(4)I, "Increase in the Rate of the Yonkers Resident Income Tax Surcharge" | n/a | https://www.tax.ny.gov/pdf/memos/income/m14_4i.pdf | 34 | 2026-12-14 |
| Y58 |  | NJ Legislature | New Jersey Legislature, statutes in plain text (STATUTES-TEXT.zip, file STATUTES.TXT) | current text | https://pub.njleg.gov/statutes/STATUTES-TEXT.zip (directory https://pub.njleg.gov/statutes/) | 34 | 2026-12-14 |
| Y59 |  | NJ Legislature | New Jersey Legislature bill history service, S3311 and A5121 (2026 session) | n/a | https://www.njleg.state.nj.us/api/billDetail/billHistory/S3311/2026<br>https://www.njleg.state.nj.us/api/billDetail/billHistory/A5121/2026 | 34 | 2026-12-14 |
| Y60 |  | NY Senate (laws database) | nysenate.gov Tax Law 606 page, read through the page-to-text fetch tool (locator only, not quoted as law) | current | https://www.nysenate.gov/legislation/laws/TAX/606 | 34 | 2026-12-14 |
| Y61 |  | NY Paid Family Leave | "2027 Updates" (2027 rate, maximum and average weekly wage) | 2027 | https://paidfamilyleave.ny.gov/2027 | 34 | 2026-12-18 |
| Y62 |  | NY Dept. of Labor | Household Employers Guide for Unemployment Insurance (IA 318D): no employee unemployment contribution | current | https://forms.labor.ny.gov/UI/IA318D.pdf | 34 | 2026-12-18 |
| Y63 |  | NJ Dept. of Labor | Employer handbook, disability and family leave (private plan cost) | current | https://nj.gov/labor/ea/help/employer_handbook/tdi-fli.shtml | 34 | 2026-12-18 |

## Employer withholding methods and form fields (research 35)

Ids K1 to K24 are the ids of `docs/research/35-employer-withholding-methods-and-form-fields.md` (section 1). All fetched on 2026-12-15. Several are the same documents as research 34 rows, fetched again; "Other ids" names them. K16 corrects Y28: the current-forms IT-2104 is now the 2027 form. Research 36 fetched eleven of them again the same day and cites them as M1 to M11 (in "Other ids").

| Id | Other ids | Issued by | Title | Tax year | URL | Research | Fetched |
|---|---|---|---|---|---|---|---|
| K1 | Y8, M3 | IRS | Publication 15-T (2027), at the final path (carries IRS proof marks; numbers equal K2) | 2027 | https://www.irs.gov/pub/irs-pdf/p15t.pdf | 35, 36 | 2026-12-15 |
| K2 |  | IRS | Publication 15-T (2027), draft slot | 2027 | https://www.irs.gov/pub/irs-dft/p15t--dft.pdf | 35 | 2026-12-15 |
| K3 |  | IRS | Publication 15-T (2026) | 2026 | https://www.irs.gov/pub/irs-prior/p15t--2026.pdf | 35 | 2026-12-15 |
| K4 | Y6, M1, Q1, V1 | IRS | Form W-4 (2027), early release draft | 2027 | https://www.irs.gov/pub/irs-dft/fw4--dft.pdf | 35, 36, 37, 38 | 2026-12-15, 2026-12-16 |
| K5 | Y7, M2, Q2, V2 | IRS | Form W-4 (2026), final | 2026 | https://www.irs.gov/pub/irs-pdf/fw4.pdf | 35, 36, 37, 38 | 2026-12-15, 2026-12-16 |
| K6 | Y9, M4, V4 | IRS | Publication 15 (2027), early release draft | 2027 | https://www.irs.gov/pub/irs-dft/p15--dft.pdf | 35, 36, 38 | 2026-12-15, 2026-12-16 |
| K7 |  | IRS | Publication 15 (2026) | 2026 | https://www.irs.gov/pub/irs-pdf/p15.pdf | 35 | 2026-12-15 |
| K8 | Y18, M5, V3 | IRS | Publication 505 (2026), final path and draft slot (both the 2026 edition) | 2026 | https://www.irs.gov/pub/irs-pdf/p505.pdf<br>https://www.irs.gov/pub/irs-dft/p505--dft.pdf | 35, 36, 38 | 2026-12-15, 2026-12-16 |
| K9 |  | IRS | Publication 15-B (2026) | 2026 | https://www.irs.gov/pub/irs-pdf/p15b.pdf | 35 | 2026-12-15 |
| K10 |  | IRS | About Form W-4, About Publication 15-T, About Publication 505 (recent developments) | current | https://www.irs.gov/forms-pubs/about-form-w-4<br>https://www.irs.gov/forms-pubs/about-publication-15-t<br>https://www.irs.gov/forms-pubs/about-publication-505 | 35 | 2026-12-15 |
| K11 | Y29, V19 | NY Dept. of Taxation and Finance | NYS-50-T-NYS (1/27), web edition | 2027 | https://www.tax.ny.gov/forms/publications/wt/nys50-t-nys.htm | 35, 38 | 2026-12-15, 2026-12-16 |
| K12 | Y30, V20 | NY Dept. of Taxation and Finance | NYS-50-T-NYC (1/27), web edition | 2027 | https://www.tax.ny.gov/forms/publications/wt/nys50-t-nyc.htm | 35, 38 | 2026-12-15, 2026-12-16 |
| K13 | Y31, V21 | NY Dept. of Taxation and Finance | NYS-50-T-Y (1/27), web edition | 2027 | https://www.tax.ny.gov/forms/publications/wt/nys50-t-y.htm | 35, 38 | 2026-12-15, 2026-12-16 |
| K14 | Y32 | NY Dept. of Taxation and Finance | NYS-50-T PDFs (1/26 editions, comparison) | 2026 | https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf (also nys50_t_nyc.pdf, nys50_t_y.pdf) | 35 | 2026-12-15 |
| K15 | M9, V18 | NY Dept. of Taxation and Finance | NYS-50 (2026), Employer's Guide, web edition | 2026 | https://www.tax.ny.gov/forms/publications/wt/nys50.htm | 35, 36, 38 | 2026-12-15, 2026-12-16 |
| K16 | Y28, M6, V16, H1 | NY Dept. of Taxation and Finance | IT-2104 fill-in, current forms path (PDF title "Tax Year 2027") | 2027 | https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf | 35, 36, 38, 39 | 2026-12-15, 2026-12-16 |
| K17 | Y28, M7, V17, H2 | NY Dept. of Taxation and Finance | IT-2104-I web page ("2027 Form IT-2104-I") | 2027 | https://www.tax.ny.gov/forms/current-forms/it/it2104i.htm | 35, 36, 38, 39 | 2026-12-15, 2026-12-16 |
| K18 | H3 | NY Dept. of Taxation and Finance | IT-2104-I PDF, current and 2026 paths (identical, 2026 edition) | 2026 | https://www.tax.ny.gov/pdf/current_forms/it/it2104i.pdf<br>https://www.tax.ny.gov/pdf/2026/inc/it2104i_2026.pdf | 35, 39 | 2026-12-15, 2026-12-16 |
| K19 | M8 | NY Dept. of Taxation and Finance | IT-2104.1 (12/24), Certificate of Nonresidence and Allocation of Withholding Tax | current | https://www.tax.ny.gov/pdf/current_forms/it/it2104_1_fill_in.pdf | 35, 36 | 2026-12-15 |
| K20 | Y27 | NY Dept. of Taxation and Finance | NY withholding forms index | current | https://www.tax.ny.gov/forms/withholding_cur_forms.htm | 35 | 2026-12-15 |
| K21 | Y41, M10, V22, H4 | NJ Division of Taxation | NJ-W4 (1-21) | current | https://www.nj.gov/treasury/taxation/pdf/current/njw4.pdf | 35, 36, 38, 39 | 2026-12-15, 2026-12-16 |
| K22 | Y42, M11, V23, H5 | NJ Division of Taxation | NJ-WT (September 2025) | current | https://www.nj.gov/treasury/taxation/pdf/current/njwt.pdf | 35, 36, 38, 39 | 2026-12-15, 2026-12-16 |
| K23 |  | NJ Division of Taxation | New Jersey Withholding Rate Tables (on and after October 1, 2020) | current | https://www.nj.gov/treasury/taxation/pdf/withholdingtables.pdf | 35 | 2026-12-15 |
| K24 |  | NJ Division of Taxation | NJ-165, Employee's Certificate of Nonresidence in New Jersey | current | https://www.nj.gov/treasury/taxation/pdf/current/nj165.pdf | 35 | 2026-12-15 |
| Q3 | K1 (web edition) | IRS | Publication 15-T (2027), web edition ("For use in 2027"): the Form W-4 "Step 3." paragraph, Worksheet 1A lines 3a to 3c, "Electronic Substitute to Form W-4" | 2027 | https://www.irs.gov/publications/p15t | 37 | 2026-12-15 |

## Lowering withholding on a new form (research 38)

Source ids V1 to V24 of `research/38`. V1 to V4 and V16 to V23 are K rows above (their "Other ids" name the V id): V1 = K4, V2 = K5, V3 = K8, V4 = K6, V16 = K16, V17 = K17, V18 = K15, V19 = K11, V20 = K12, V21 = K13, V22 = K21, V23 = K22. The rows below are the documents first fetched for file 38. V13 and V14 are read from an unofficial mirror of the U.S. Code because the official page returned 404 to the fetch; they are cited for rules, not numbers.

| Id | Other ids | Issued by | Title | Tax year | URL | Research | Fetched |
|---|---|---|---|---|---|---|---|
| V5 |  | IRS | Instructions for Form 8959 (2026), Additional Medicare Tax | 2026 | https://www.irs.gov/pub/irs-pdf/i8959.pdf | 38 | 2026-12-16 |
| V6 |  | IRS | Questions and answers for the Additional Medicare Tax ("Page Last Reviewed or Updated: 25-Oct-2026") | current | https://www.irs.gov/businesses/small-businesses-self-employed/questions-and-answers-for-the-additional-medicare-tax | 38 | 2026-12-16 |
| V7 |  | IRS | Tax Withholding Estimator FAQs ("Page Last Reviewed or Updated: 26-Mar-2026") | current | https://www.irs.gov/individuals/tax-withholding-estimator-faqs | 38 | 2026-12-16 |
| V8 |  | IRS | Tax Withholding Estimator ("Page Last Reviewed or Updated: 27-Jun-2026") | current | https://www.irs.gov/individuals/tax-withholding-estimator | 38 | 2026-12-16 |
| V9 |  | eCFR | 26 CFR 31.3402(m)-1, withholding allowances or reductions for credits and deductions | current text | https://www.ecfr.gov/api/renderer/v1/content/enhanced/current/title-26?part=31&section=31.3402(m)-1 | 38 | 2026-12-16 |
| V10 |  | eCFR | 26 CFR 31.3402(f)(1)-1, withholding allowances | current text | https://www.ecfr.gov/api/renderer/v1/content/enhanced/current/title-26?part=31&section=31.3402(f)(1)-1 | 38 | 2026-12-16 |
| V11 |  | eCFR | 26 CFR 31.3402(f)(2)-1, withholding allowance certificates | current text | https://www.ecfr.gov/api/renderer/v1/content/enhanced/current/title-26?part=31&section=31.3402(f)(2)-1 | 38 | 2026-12-16 |
| V12 |  | eCFR | 26 CFR 31.3102-4, Additional Medicare Tax withholding | current text | https://www.ecfr.gov/api/renderer/v1/content/enhanced/current/title-26?part=31&section=31.3102-4 | 38 | 2026-12-16 |
| V13 |  | U.S. Code (Cornell LII mirror) | IRC section 3402, income tax collected at source | current text | https://www.law.cornell.edu/uscode/text/26/3402 | 38 | 2026-12-16 |
| V14 |  | U.S. Code (Cornell LII mirror) | IRC section 6682, false information with respect to withholding | current text | https://www.law.cornell.edu/uscode/text/26/6682 | 38 | 2026-12-16 |
| V15 |  | IRS | Schedule 2 (Form 1040) 2026 ("Created 4/27/26") | 2026 | https://www.irs.gov/pub/irs-pdf/f1040s2.pdf | 38 | 2026-12-16 |
| V24 | H6 | NJ Division of Taxation | Form W-4 and NJ-W-4 page ("Last Updated: Wednesday, 05/28/25") | current | https://www.nj.gov/treasury/taxation/njit29.shtml | 38, 39 | 2026-12-16 |

## State allowances on a new form (research 39)

Source ids H1 to H6 of `research/39`. Each is an earlier row fetched again on 2026-12-16 (its "Other ids" names the H id): H1 = K16, H2 = K17, H3 = K18, H4 = K21, H5 = K22, H6 = V24. No new document. The load-bearing quotes (the IT-2104 worksheet lines and "Do not claim more total allowances than you are entitled to", the IT-2104 certification, the NJ-W4 wage chart) were fetched a second time the same day and matched (`research/39` section 11).

| Id | Same as | Title | Tax year | URL | Research | Fetched |
|---|---|---|---|---|---|---|
| H1 | K16 | IT-2104 fill-in (PDF title "Tax Year 2027") | 2027 | https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf | 39 | 2026-12-16 |
| H2 | K17 | IT-2104-I web page ("2027 Form IT-2104-I", "Updated: October 7, 2026") | 2027 | https://www.tax.ny.gov/forms/current-forms/it/it2104i.htm | 39 | 2026-12-16 |
| H3 | K18 | IT-2104-I (2026) PDF | 2026 | https://www.tax.ny.gov/pdf/2026/inc/it2104i_2026.pdf | 39 | 2026-12-16 |
| H4 | K21 | NJ-W4 (1-21), with the Instruction A wage chart | current | https://www.nj.gov/treasury/taxation/pdf/current/njw4.pdf | 39 | 2026-12-16 |
| H5 | K22 | NJ-WT (September 2025) | current | https://www.nj.gov/treasury/taxation/pdf/current/njwt.pdf | 39 | 2026-12-16 |
| H6 | V24 | Form W-4 and NJ-W-4 page ("Last Updated: Wednesday, 05/28/25") | current | https://www.nj.gov/treasury/taxation/njit29.shtml | 39 | 2026-12-16 |

## New York State tax as a fixed percent of pay (research 40)

Source ids F1 to F5 of `research/40`, fetched on 2026-12-17. F1 to F4 are earlier rows fetched again (their "Same as" column); F5 is new. Nothing here is a number in code: the sources settle only what the page may say about an employee-chosen percent of pay (`docs/spec.md` 22.8 P4).

| Id | Same as | Title | Tax year | URL | Research | Fetched |
|---|---|---|---|---|---|---|
| F1 | K15, M9, V18 | NYS-50 (12/26), Employer's Guide, web edition ("Revised December 2026", "Updated: November 3, 2026"): part P "Determining withholding tax", "Additional withholding requested on Form IT-2104", "Employer's responsibility for withholding" (Tax Law 671(a)(1) quoted), the Yonkers 16.75% sentence | 2026, 2027 | https://www.tax.ny.gov/forms/publications/wt/nys50.htm | 40 | 2026-12-17 |
| F2 | K11, Y29, V19 | NYS-50-T-NYS (1/27), web edition ("Effective January 1, 2027", "Updated: November 6, 2026") | 2027 | https://www.tax.ny.gov/forms/publications/wt/nys50-t-nys.htm | 40 | 2026-12-17 |
| F3 | K17, H2 | IT-2104-I web page ("2027 Form IT-2104-I", "Updated: October 7, 2026") | 2027 | https://www.tax.ny.gov/forms/current-forms/it/it2104i.htm | 40 | 2026-12-17 |
| F4 | K16, M6, H1 | IT-2104 fill-in (PDF title "Tax Year 2027"); line 3 to 5 wording as quoted in `research/36` M6 (the text layer was not readable on 2026-12-17) | 2027 | https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf | 40 | 2026-12-17 |
| F5 |  | Department of Taxation and Finance rulemaking text (September 2021): 20 NYCRR 171.4(a) as amended (Methods I to III; "permission to use another method") and Appendix 10 replaced, for compensation paid on or after January 1, 2022 | 2022 onward | https://www.tax.ny.gov/pdf/rulemaking/sep2721/withholding/text.pdf | 40 | 2026-12-17 |

Not fetched from an official source: the codified text of 20 NYCRR Part 171 (not posted by the Department; the copies found are Cornell LII and Justia).

## Checked and not published on 2026-12-09, 2026-12-10, 2026-12-12, 2026-12-13, 2026-12-14, 2026-12-15 and 2026-12-16

These returned HTTP 404. New York 2026 values rest on statute, withholding tables and the 2025 forms until they appear (see `docs/verification.md`); so do the New York City and Yonkers 2026 values (`docs/spec.md` section 14.10).

| Expected document | URL tried | Research |
|---|---|---|
| IT-203-I (2026), New York nonresident instructions | https://www.tax.ny.gov/pdf/2026/inc/it203i_2026.pdf | 03, 06, 07 |
| New York 2026 tax tables | https://www.tax.ny.gov/pit/file/tax-tables/2026.htm | 03 |
| IT-216-I (2026), New York child care credit instructions | https://www.tax.ny.gov/pdf/2026/inc/it216i_2026.pdf | 08 |
| IT-201 (2026) | https://www.tax.ny.gov/pdf/2026/inc/it201_2026_fill_in.pdf | 18, 19 |
| IT-201-I (2026), including the New York City and Yonkers lines | https://www.tax.ny.gov/pdf/2026/inc/it201i_2026.pdf | 18, 19 |
| IT-196 (2026) | https://www.tax.ny.gov/pdf/2026/inc/it196_2026_fill_in.pdf | 18 |
| IT-196-I (2026) | https://www.tax.ny.gov/pdf/2026/inc/it196i_2026.pdf | 18 |
| IT-213 (2026), Empire State child credit | https://www.tax.ny.gov/pdf/2026/inc/it213_2026_fill_in.pdf | 18 |
| IT-213-I (2026) | https://www.tax.ny.gov/pdf/2026/inc/it213i_2026.pdf | 18 |
| IT-216 (2026) | https://www.tax.ny.gov/pdf/2026/inc/it216_2026_fill_in.pdf | 18 |
| IT-112-R (2026) | https://www.tax.ny.gov/pdf/2026/inc/it112r_2026_fill_in.pdf | 18 |
| New York State and New York City tax tables (2026) | https://www.tax.ny.gov/pit/file/tax-tables/it201i-2026.htm | 18 |
| Y-203-I (2026), Yonkers nonresident earnings tax instructions | https://www.tax.ny.gov/pdf/2026/inc/y203i_2026.pdf | 16, 19 |
| Form 2210 (2026), final | https://www.irs.gov/pub/irs-prior/f2210--2026.pdf | 32 |
| Instructions for Form 2210 (2026) | https://www.irs.gov/pub/irs-prior/i2210--2026.pdf (the draft path https://www.irs.gov/pub/irs-dft/i2210--dft.pdf still serves the 2025 instructions) | 31, 32 |
| IT-2105.9 (2026) | https://www.tax.ny.gov/pdf/2026/inc/it2105_9_2026_fill_in.pdf | 32 |
| IT-2105.9-I (2026) | https://www.tax.ny.gov/pdf/2026/inc/it2105_9i_2026.pdf | 31, 32 |
| NJ-2210 (2026) at the year path (posted instead at the `current` path, row NJ2210-26) | https://www.nj.gov/treasury/taxation/pdf/other_forms/tgi-ee/2026/2210.pdf | 31, 32 |
| Instructions for Form 1040 (2026), final | https://www.irs.gov/pub/irs-prior/i1040gi--2026.pdf (the draft I1040-26D, dated Nov 24, 2026, is used instead) | 33 |
| IT-203-I (2026) and IT-201-I (2026), checked again | https://www.tax.ny.gov/pdf/2026/inc/it203i_2026.pdf, https://www.tax.ny.gov/pdf/2026/inc/it201i_2026.pdf | 33 |
| Form 2210 (2026) and its instructions, checked again | https://www.irs.gov/pub/irs-prior/f2210--2026.pdf, https://www.irs.gov/pub/irs-prior/i2210--2026.pdf | 33 |
| Social Security Administration contribution and benefit base (HTTP 403 to the fetch tools, not 404) | https://www.ssa.gov/oact/cola/cbb.html | 33 |
| IT-2104 (2027) and IT-2104-I (2027) at the year path, and the IT-2104-I link printed on the 2027 form (the form and the web instructions are posted at the current-forms paths, rows K16, K17) | https://www.tax.ny.gov/pdf/2027/inc/it2104_2027_fill_in.pdf, https://www.tax.ny.gov/pdf/2027/inc/it2104i_2027.pdf, https://www.tax.ny.gov/r/it2104i-2027 | 35 |
| New Jersey employer withholding index pages | https://www.nj.gov/treasury/taxation/businesses/withholding/index.shtml, https://www.nj.gov/treasury/taxation/employer-withholding.shtml | 35 |
| N.J.S.A. 54A:7-1 (New Jersey withholding exemptions) at the New Jersey Legislature (the statutes app serves no section text; the statutes path returns 404) | https://lis.njleg.state.nj.us, https://www.njleg.state.nj.us/statutes | 39 |
| IRC 3402 and 6682 at the official U.S. Code site (read from the Cornell LII mirror instead, rows V13, V14); New York Tax Law 671 and 685 at nysenate.gov (HTTP 403 to the fetch, not 404) | uscode.house.gov, title 26 sections 3402 and 6682; nysenate.gov, Tax Law sections 671 and 685 (exact URLs not recorded in `research/38`) | 38 |
